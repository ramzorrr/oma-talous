// Tests for src/Code.gs. Google's services are replaced with the in-memory workbook.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { beforeEach, describe, it } = require('node:test');
const { createGoogleServices } = require('../demo/sheets-mock.js');

const source = fs.readFileSync(path.join(__dirname, '../src/Code.gs'), 'utf8');

function start(now = '2027-01-15T10:00:00') {
  const services = createGoogleServices(now);
  const app = new Function(...Object.keys(services), `${source}
    return { haeTiedot, alkutiedot_, aloita, tallenna, poistaKirjaus, tallennaVuosi, uusiVuosi, tallennaKieli, tallennaAuto, tallennaKategoria,
      poistaKategoria, tallennaTili, poistaTili, tallennaTavoite, poistaTavoite, siirra, tallennaSaldot, luoPohja, lueSumma, lueHinta, lueKm, SANAT, KIELET };`)(...Object.values(services));
  app.haeTiedot();
  return { ...app, workbook: services.SpreadsheetApp.getActiveSpreadsheet() };
}

let app;
beforeEach(() => { app = start(); });

let id = 0;
const fuel = (changes, price = '1,859', km = '45210', full = true) =>
  entry({ kategoria: 'Liikkuminen', summa: '50', tankkaus: { hinta: price, km, taysi: full }, ...changes });
const names = (list) => list.map((item) => item.nimi);
const category = (changes) => ({ vanha: null, nimi: 'Koira', tyyppi: 'Meno', nakyy: true, budjetti: [], ...changes });
const entry = (changes) => ({ kuukausi: 1, kategoria: 'Ruoka', summa: '12,50', selite: '', tunnus: `t${++id}`, alkup: null, ...changes });
const account = (changes) => ({ vanha: null, nimi: 'Laina', velka: false, alku: '', ...changes });
const goal = (changes) => ({ vanha: null, nimi: 'Puskuri', mittari: 'Säästötili', summa: '5000', paiva: '', ...changes });

describe('first start', () => {
  it('creates the sheets and removes the empty default sheet', () => {
    assert.deepEqual(app.workbook.getSheets().map((sheet) => sheet.getName()),
      ['Aloita', 'Asetukset', 'Kategoriat', 'Tapahtumat', 'Tilit', 'Tavoitteet', 'Yhteenveto']);
  });

  it('does not touch existing sheets when run again', () => {
    app.tallenna(entry());
    app.luoPohja();
    assert.equal(app.workbook.getSheets().length, 7);
    assert.equal(app.haeTiedot().tapahtumat.length, 1);
  });

  it('starts from the next year in December', () => {
    assert.equal(start('2026-12-26T18:00:00').haeTiedot().vuosi, 2027);
    assert.equal(start('2027-03-02T10:00:00').haeTiedot().vuosi, 2027);
  });
});

describe('amounts', () => {
  for (const [text, expected] of [['12,50', 12.5], ['12.50', 12.5], ['1 094,30', 1094.3], ['1.094,30 €', 1094.3], ['1,094.30', 1094.3], ['−5', -5]]) {
    it(`reads "${text}"`, () => assert.equal(app.lueSumma(text), expected));
  }
  for (const text of ['', 'abc', '1,2,3', '12,345']) {
    it(`rejects "${text}"`, () => assert.equal(app.lueSumma(text), null));
  }
});

describe('entries', () => {
  it('saves an entry', () => {
    const { tiedot } = app.tallenna(entry({ selite: 'lidl', tunnus: 'a1' }));
    assert.deepEqual(tiedot.tapahtumat, [[2, 1, 'Ruoka', 12.5, 'lidl', 0, 0, false, 'a1']]);
  });

  it('keeps descriptions that look like a date, a number or a formula as text', () => {
    const descriptions = ['10/12', '123', '=SUM(A1)', '-60 alepa', '5 March', 'TRUE', "'quoted'"];
    for (const description of descriptions) app.tallenna(entry({ selite: description }));
    assert.deepEqual(app.haeTiedot().tapahtumat.map((row) => row[4]), descriptions);
  });

  it('does not save the same entry twice when the phone sends it again', () => {
    app.tallenna(entry({ tunnus: 'a1' }));
    const { tiedot } = app.tallenna(entry({ tunnus: 'a1' }));
    assert.equal(tiedot.tapahtumat.length, 1);
  });

  it('changes and deletes an entry', () => {
    const [row] = app.tallenna(entry()).tiedot.tapahtumat;
    const [changed] = app.tallenna(entry({ kuukausi: 3, kategoria: 'Asuminen', summa: '20', alkup: row })).tiedot.tapahtumat;
    assert.deepEqual(changed.slice(0, 5), [2, 3, 'Asuminen', 20, '']);
    assert.deepEqual(app.poistaKirjaus(changed).tiedot.tapahtumat, []);
  });

  it('refuses to change or delete a row that was changed elsewhere', () => {
    const [row] = app.tallenna(entry()).tiedot.tapahtumat;
    app.tallenna(entry({ summa: '20', alkup: row }));
    assert.throws(() => app.tallenna(entry({ summa: '30', alkup: row })), /muualla/);
    assert.throws(() => app.poistaKirjaus(row), /muualla/);
  });

  it('finds an entry by its id after rows have moved', () => {
    const [first, second] = [app.tallenna(entry()), app.tallenna(entry({ summa: '7' }))].map((r) => r.tiedot.tapahtumat.at(-1));
    app.poistaKirjaus(first);
    const { tiedot } = app.tallenna(entry({ summa: '8', alkup: second }));
    assert.deepEqual(tiedot.tapahtumat.map((row) => [row[0], row[3]]), [[2, 8]]);
  });

  it('accepts a change or a deletion that arrives twice', () => {
    const [row] = app.tallenna(entry()).tiedot.tapahtumat;
    const change = entry({ summa: '20', alkup: row });
    app.tallenna(change);
    const [changed] = app.tallenna(change).tiedot.tapahtumat;
    assert.equal(changed[3], 20);
    app.poistaKirjaus(changed);
    assert.deepEqual(app.poistaKirjaus(changed).tiedot.tapahtumat, []);
  });

  it('changes and deletes an entry written by hand in the sheet', () => {
    app.workbook.getSheetByName('Tapahtumat').getRange(2, 1, 1, 4).setValues([[2, 'Ruoka', 30, 'käsin']]);
    const [row] = app.haeTiedot().tapahtumat;
    assert.equal(row[8], '');
    const [changed] = app.tallenna(entry({ kuukausi: 2, summa: '31', selite: 'käsin', alkup: row })).tiedot.tapahtumat;
    assert.ok(changed[8]);
    assert.throws(() => app.poistaKirjaus(row), /#muutettu_muualla/);
    assert.deepEqual(app.poistaKirjaus(changed).tiedot.tapahtumat, []);
  });

  it('continues after the first thousand rows', () => {
    const sheet = app.workbook.getSheetByName('Tapahtumat');
    sheet.getRange(2, 1, 999, 4).setValues(Array(999).fill([1, 'Ruoka', 1, '']));
    const { tiedot } = app.tallenna(entry());
    assert.equal(tiedot.tapahtumat.length, 1000);
    assert.equal(tiedot.tapahtumat.at(-1)[0], 1001);
  });

  it('rejects bad input', () => {
    assert.throws(() => app.tallenna(entry({ summa: '0' })), /#summa_nolla/);
    assert.throws(() => app.tallenna(entry({ summa: '1,2,3' })), /#summa_vaarin/);
    assert.throws(() => app.tallenna(entry({ kuukausi: 13 })), /#kuukausi_puuttuu/);
    assert.throws(() => app.tallenna(entry({ kategoria: 'Vene' })), /#kategoria_poistettu\|Vene/);
  });
});

describe('categories', () => {
  it('renames a category in its entries too', () => {
    app.tallenna(entry());
    app.tallenna(entry({ kategoria: 'Asuminen' }));
    const { tiedot } = app.tallennaKategoria(category({ vanha: 'Ruoka', nimi: ' Ruoka  ja koti ', budjetti: Array(12).fill('380') }));
    assert.deepEqual(tiedot.tapahtumat.map((row) => row[2]), ['Ruoka ja koti', 'Asuminen']);
    assert.deepEqual(tiedot.kategoriat[0].budjetti, Array(12).fill(380));
  });

  it('accepts a name that is a number', () => {
    app.tallennaKategoria(category({ nimi: '2027' }));
    assert.equal(app.tallenna(entry({ kategoria: '2027' })).tiedot.tapahtumat[0][2], '2027');
  });

  it('rejects a duplicate name, whatever the case', () => {
    assert.throws(() => app.tallennaKategoria(category({ nimi: 'RUOKA' })), /#nimi_kaytossa/);
    assert.throws(() => app.tallennaKategoria(category({ vanha: 'Laskut', nimi: 'ruoka' })), /#nimi_kaytossa/);
    assert.equal(app.tallennaKategoria(category({ vanha: 'Laskut', nimi: 'LASKUT' })).tiedot.kategoriat[5].nimi, 'LASKUT');
  });

  it('rejects a missing or too long name and a bad budget', () => {
    assert.throws(() => app.tallennaKategoria(category({ nimi: ' ' })), /#nimi_puuttuu/);
    assert.throws(() => app.tallennaKategoria(category({ nimi: 'x'.repeat(41) })), /#nimi_pitka/);
    assert.throws(() => app.tallennaKategoria(category({ budjetti: ['-1'] })), /#budjetti_miinus/);
    assert.throws(() => app.tallennaKategoria(category({ budjetti: ['', 'abc'] })), /#summa_vaarin\|kk2/);
  });

  it('does not delete a category that has entries', () => {
    app.tallenna(entry());
    assert.throws(() => app.poistaKategoria('Ruoka'), /#kategoriassa_kirjauksia\|1/);
  });

  it('deletes and moves categories with their budgets', () => {
    app.tallennaKategoria(category({ budjetti: ['60'] }));
    app.poistaKategoria('Liikkuminen');
    const { kategoriat } = app.siirra('Kategoriat', 'Koira', -1).tiedot;
    assert.deepEqual(names(kategoriat).slice(-2), ['Koira', 'Säästäminen']);
    assert.equal(kategoriat.at(-2).budjetti[0], 60);
    assert.equal(app.siirra('Kategoriat', 'Ruoka', -1).tiedot.kategoriat[0].nimi, 'Ruoka');
  });

  it('stops at the maximum number', () => {
    for (let i = app.haeTiedot().kategoriat.length; i < 60; i++) app.tallennaKategoria(category({ nimi: `k${i}` }));
    assert.throws(() => app.tallennaKategoria(category()), /#enintaan\|60/);
  });
});

describe('accounts and goals', () => {
  it('saves month-end balances and returns the old ones for undo', () => {
    app.tallennaTili(account({ velka: true, alku: '5 000' }));
    const saved = app.tallennaSaldot({ kuukausi: 1, saldot: { Käyttötili: '1 250,40', Säästötili: '', Laina: '0' } });
    assert.deepEqual(saved.tiedot.tilit.map((item) => item.saldot[0]), [1250.4, null, 0]);
    const undone = app.tallennaSaldot({ kuukausi: 1, saldot: saved.edellinen });
    assert.deepEqual(undone.tiedot.tilit.map((item) => item.saldot[0]), [null, null, null]);
  });

  it('saves no balance when one of them is wrong', () => {
    assert.throws(() => app.tallennaSaldot({ kuukausi: 1, saldot: { Käyttötili: '5', Säästötili: 'x' } }), /#summa_vaarin\|Säästötili/);
    assert.equal(app.haeTiedot().tilit[0].saldot[0], null);
  });

  it('renames an account in its goals and keeps the balances', () => {
    app.tallennaTavoite(goal({ paiva: '2027-09-01' }));
    app.tallennaSaldot({ kuukausi: 2, saldot: { Säästötili: 7 } });
    const { tiedot } = app.tallennaTili(account({ vanha: 'Säästötili', nimi: 'Puskuritili' }));
    assert.deepEqual(tiedot.tavoitteet, [{ nimi: 'Puskuri', mittari: 'Puskuritili', summa: 5000, paiva: '2027-09-01' }]);
    assert.equal(tiedot.tilit[1].saldot[1], 7);
  });

  it('does not delete an account that a goal follows', () => {
    app.tallennaTavoite(goal());
    assert.throws(() => app.poistaTili('Säästötili'), /#tavoite_seuraa\|Puskuri/);
    app.poistaTavoite('Puskuri');
    assert.deepEqual(names(app.poistaTili('Säästötili').tiedot.tilit), ['Käyttötili']);
  });

  it('rejects reserved names, empty goals and unknown measures', () => {
    assert.throws(() => app.tallennaTili(account({ nimi: 'Säästöaste' })), /#nimi_varattu/);
    assert.throws(() => app.tallennaTavoite(goal({ summa: '0' })), /#tavoite_nolla/);
    assert.throws(() => app.tallennaTavoite(goal({ mittari: 'Vene' })), /#mittari_puuttuu/);
  });
});

describe('car', () => {
  beforeEach(() => app.tallennaAuto('Liikkuminen'));

  it('reads prices and odometers the way people write them', () => {
    for (const text of ['1,859', '1.859', '1859', '1,859 €/l']) assert.equal(app.lueHinta(text), 1.859);
    for (const text of ['', '18,59', 'abc', '0,2']) assert.equal(app.lueHinta(text), null);
    for (const text of ['45210', '45 210', '45.210 km', '45209,9', '45209.6']) assert.equal(app.lueKm(text), 45210);
    for (const text of ['', '0', 'abc', '1234567']) assert.equal(app.lueKm(text), null);
  });

  it('saves a fill-up in its own columns', () => {
    const { tiedot } = app.tallenna(fuel({ selite: 'neste', tunnus: 'f1' }));
    assert.equal(tiedot.auto, 'Liikkuminen');
    assert.deepEqual(tiedot.tapahtumat, [[2, 1, 'Liikkuminen', 50, 'neste', 1.859, 45210, true, 'f1']]);
    const sheet = app.workbook.getSheetByName('Tapahtumat');
    assert.deepEqual(sheet.getRange(1, 6, 2, 3).getValues(), [['Litrahinta', 'Mittarilukema (km)', 'Tankki täyteen'], [1.859, 45210, 'Kyllä']]);
  });

  it('accepts a fill-up without the odometer and checks the order of readings', () => {
    app.tallenna(fuel());
    app.tallenna(fuel({}, '1,8', ''));
    assert.throws(() => app.tallenna(fuel({}, '1,8', '45000')), /#km_pieni\|45210/);
    const rows = app.tallenna(fuel({}, '1,8', '45900')).tiedot.tapahtumat;
    assert.throws(() => app.tallenna(fuel({ alkup: rows[0] }, '1,8', '46000')), /#km_suuri\|45900/);
    assert.equal(app.tallenna(fuel({ alkup: rows[0] }, '1,8', '45300')).tiedot.tapahtumat[0][6], 45300);
  });

  it('changes a fill-up into another cost', () => {
    const [row] = app.tallenna(fuel()).tiedot.tapahtumat;
    const [changed] = app.tallenna(entry({ kategoria: 'Liikkuminen', summa: '18', selite: 'pesu', alkup: row })).tiedot.tapahtumat;
    assert.deepEqual(changed.slice(3, 8), [18, 'pesu', 0, 0, false]);
  });

  it('rejects a bad price, a bad odometer and the wrong category', () => {
    assert.throws(() => app.tallenna(fuel({}, '18')), /#hinta_vaarin/);
    assert.throws(() => app.tallenna(fuel({}, '1,8', 'abc')), /#km_vaarin/);
    assert.throws(() => app.tallenna(fuel({ kategoria: 'Ruoka' })), /#tankkaus_kategoria/);
    assert.throws(() => app.tallenna(fuel({ summa: '-5' })), /#tankkaus_kategoria/);
    assert.throws(() => app.tallennaAuto('Palkka'), /#auto_meno/);
  });

  it('follows a renamed category and protects it', () => {
    app.tallenna(fuel());
    const { tiedot } = app.tallennaKategoria(category({ vanha: 'Liikkuminen', nimi: 'Auto' }));
    assert.deepEqual([tiedot.auto, tiedot.tapahtumat[0][2]], ['Auto', 'Auto']);
    assert.throws(() => app.poistaKategoria('Auto'), /#auto_kayttaa/);
    assert.throws(() => app.tallennaKategoria(category({ vanha: 'Auto', nimi: 'Auto', tyyppi: 'Tulo' })), /#auto_kayttaa/);
  });

  it('keeps old fill-ups when tracking is turned off', () => {
    const [row] = app.tallenna(fuel()).tiedot.tapahtumat;
    assert.equal(app.tallennaAuto('').tiedot.auto, null);
    const [changed] = app.tallenna(entry({ kategoria: 'Liikkuminen', summa: '51', alkup: row })).tiedot.tapahtumat;
    assert.deepEqual(changed.slice(3, 7), [51, '', 1.859, 45210]);
  });

  it('does not write over other data in the same columns', () => {
    const other = start();
    other.workbook.getSheetByName('Tapahtumat').getRange(5, 7).setValue('oma');
    assert.throws(() => other.tallennaAuto('Liikkuminen'), /#sarakkeet_kaytossa/);
    assert.equal(other.haeTiedot().auto, null);
  });
});

describe('languages', () => {
  const fill = () => {
    app.tallennaAuto('Liikkuminen');
    app.tallennaKategoria(category({ budjetti: Array(12).fill('60') }));
    app.tallennaTili(account({ velka: true, alku: '5000' }));
    app.tallennaTavoite(goal());
    app.tallennaTavoite(goal({ nimi: 'Netto', mittari: 'Nettovarallisuus' }));
    app.tallenna(entry({ selite: 'lidl' }));
    app.tallenna(entry({ kategoria: 'Koira' }));
    app.tallenna(entry({ kategoria: 'Palkka', summa: '2000' }));
    app.tallenna(fuel());
    app.tallennaSaldot({ kuukausi: 1, saldot: { Käyttötili: '100', Laina: '4900' } });
    return app.haeTiedot();
  };

  it('has every word in every language', () => {
    const shape = (x) => (Array.isArray(x) ? x.length : typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
    for (const language of app.KIELET) assert.deepEqual(shape(app.SANAT[language]), shape(app.SANAT.fi), language);
    const all = app.KIELET.flatMap((language) => [...new Set(Object.values(app.SANAT[language].valilehdet))]);
    for (const language of app.KIELET) assert.equal(new Set(Object.values(app.SANAT[language].valilehdet)).size, 7);
    assert.ok(all.length >= 28);
  });

  for (const language of ['en', 'sv', 'fr']) {
    it(`changes the spreadsheet to ${language} and back without losing anything`, () => {
      const before = fill(), words = app.SANAT[language];
      const { tiedot } = app.tallennaKieli(language);
      assert.deepEqual(app.workbook.getSheets().map((sheet) => sheet.getName()), Object.values(words.valilehdet));
      assert.deepEqual([tiedot.kieli, tiedot.auto], [language, words.kategoriat[2]]);
      assert.deepEqual(names(tiedot.kategoriat), [...words.kategoriat, 'Koira']);
      assert.deepEqual(tiedot.kategoriat.map((k) => [k.tyyppi, k.budjetti]), before.kategoriat.map((k) => [k.tyyppi, k.budjetti]));
      assert.deepEqual(tiedot.tilit.map((a) => [a.nimi, a.velka, a.saldot[0]]), [[words.tilit[0], false, 100], [words.tilit[1], false, null], ['Laina', true, 4900]]);
      assert.deepEqual(tiedot.tavoitteet.map((g) => g.mittari), [words.tilit[1], 'Nettovarallisuus']);
      assert.deepEqual(tiedot.tapahtumat.map((row) => row[2]), [words.kategoriat[0], 'Koira', words.kategoriat[6], words.kategoriat[2]]);
      const categories = app.workbook.getSheetByName(words.valilehdet.Kategoriat);
      assert.deepEqual(categories.getRange(1, 1, 2, 4).getValues(), [[...words.otsikot.Kategoriat, words.kuut[0]], [words.kategoriat[0], words.tyypit[0], true, 0]]);

      // everything still works in the new language
      const [first] = tiedot.tapahtumat;
      app.tallenna(entry({ kategoria: words.kategoriat[1], alkup: first }));
      app.tallenna(fuel({ kategoria: words.kategoriat[2] }, '1,7', '45999'));
      app.tallennaKategoria(category({ nimi: 'Extra', tyyppi: 'Säästö' }));
      assert.equal(app.haeTiedot().kategoriat.at(-1).tyyppi, 'Säästö');
      assert.throws(() => app.tallennaTili(account({ nimi: words.mittarit[0] })), /#nimi_varattu/);
      app.poistaKategoria('Extra');
      app.poistaKirjaus(app.haeTiedot().tapahtumat.at(-1));
      app.tallenna(entry({ kategoria: words.kategoriat[0], selite: 'lidl', alkup: app.haeTiedot().tapahtumat[0] }));

      const after = app.tallennaKieli('fi').tiedot;
      assert.deepEqual({ ...after, kieli: '' }, before);
      assert.deepEqual(app.workbook.getSheets().map((sheet) => sheet.getName()), Object.values(app.SANAT.fi.valilehdet));
    });
  }

  it('keeps a default name when the user already has the translated one', () => {
    app.tallennaKategoria(category({ nimi: 'Food' }));
    const list = names(app.tallennaKieli('en').tiedot.kategoriat);
    assert.ok(list.includes('Ruoka') && list.includes('Food') && list.includes('Housing'));
  });
});

describe('quick start and new year', () => {
  it('saves the first budget in one go', () => {
    const { tiedot } = app.aloita({ budjetit: { Palkka: '2 150', Ruoka: '350', Asuminen: '' }, tilit: { Käyttötili: '900', Säästötili: '' }, auto: 'Liikkuminen' });
    assert.deepEqual(tiedot.kategoriat.filter((k) => k.budjetti[11]).map((k) => [k.nimi, k.budjetti[0]]), [['Ruoka', 350], ['Palkka', 2150]]);
    assert.deepEqual([tiedot.tilit[0].alku, tiedot.auto], [900, 'Liikkuminen']);
  });

  it('saves nothing when one amount is wrong', () => {
    assert.throws(() => app.aloita({ budjetit: { Palkka: '2150', Ruoka: 'abc' }, tilit: {} }), /#summa_vaarin\|Ruoka/);
    assert.ok(app.haeTiedot().kategoriat.every((k) => k.budjetti[0] === 0));
  });

  for (const language of ['fi', 'fr']) {
    it(`moves the year to its own sheets (${language})`, () => {
      if (language !== 'fi') app.tallennaKieli(language);
      const words = app.SANAT[language], [current, savings] = words.tilit;
      app.tallennaAuto(words.kategoriat[2]);
      app.tallennaKategoria(category({ vanha: words.kategoriat[0], nimi: words.kategoriat[0], budjetti: Array(12).fill('350') }));
      app.tallenna(entry({ kategoria: words.kategoriat[0] }));
      app.tallenna(fuel({ kategoria: words.kategoriat[2], summa: '36' }, '1,8', '45000'));
      app.tallenna(fuel({ kategoria: words.kategoriat[2], summa: '40' }, '2,0', '45500'));
      app.tallennaSaldot({ kuukausi: 11, saldot: { [savings]: '3000' } });
      app.tallennaSaldot({ kuukausi: 12, saldot: { [current]: '1250,40' } });
      const { tiedot } = app.uusiVuosi(2027);
      assert.equal(tiedot.vuosi, 2028);
      assert.deepEqual(tiedot.tapahtumat, []);
      assert.deepEqual(tiedot.tilit.map((a) => [a.alku, a.saldot.every((x) => x === null)]), [[1250.4, true], [3000, true]]);
      assert.equal(tiedot.kategoriat[0].budjetti[0], 350);
      assert.deepEqual(tiedot.viime, { vuosi: 2027, hinta: 1.9 });
      const archive = app.workbook.getSheetByName(`${words.valilehdet.Tapahtumat} 2027`);
      assert.equal(archive.getLastRow(), 4);
      assert.equal(app.uusiVuosi(2027).tiedot.vuosi, 2028); // sent twice
      app.tallenna(entry({ kategoria: words.kategoriat[0] }));
      assert.equal(app.haeTiedot().tapahtumat.length, 1);
      assert.equal(app.tallennaKieli('en').tiedot.tapahtumat.length, 1);
      assert.ok(app.workbook.getSheetByName(`${words.valilehdet.Tapahtumat} 2027`));
    });
  }

  it('does not write over an old archive', () => {
    app.workbook.insertSheet('Tilit 2027', 0);
    assert.throws(() => app.uusiVuosi(2027), /#arkisto_on\|Tilit 2027/);
    assert.equal(app.haeTiedot().vuosi, 2027);
  });
});

describe('fast opening', () => {
  it('opens with the latest data and marks it as old', () => {
    app.tallenna(entry());
    const data = app.alkutiedot_();
    assert.equal(data.vanha, true);
    assert.equal(data.tapahtumat.length, 1);
  });

  it('does not use the memory of another spreadsheet', () => {
    app.tallenna(entry());
    app.workbook.getId = () => 'copy';
    assert.equal(app.alkutiedot_().vanha, undefined);
  });
});

it('works with a copy made from the first version of the template', () => {
  const old = start(), settings = old.workbook.getSheetByName('Asetukset');
  settings.getRange(3, 1, 4, 2).clearContent();
  old.workbook.getSheetByName('Tapahtumat').getRange(2, 1, 1, 5).setValues([[1, 'Ruoka', 10, 'vanha', 'abc']]);
  assert.deepEqual([old.haeTiedot().kieli, old.haeTiedot().auto, old.haeTiedot().viime], ['', null, null]);
  old.tallennaAuto('Liikkuminen');
  const { tiedot } = old.tallennaKieli('en');
  assert.deepEqual([tiedot.auto, tiedot.tapahtumat[0][2]], ['Transport', 'Food']);
  assert.deepEqual(settings.getRange(2, 1, 3, 1).getValues().flat(), old.SANAT.en.asetukset.slice(0, 3));
});

it('changes the year', () => {
  assert.equal(app.tallennaVuosi('2028').tiedot.vuosi, 2028);
  assert.throws(() => app.tallennaVuosi('28'), /#vuosi_vaarin/);
});
