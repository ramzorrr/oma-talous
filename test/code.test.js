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
    return { haeTiedot, tallenna, poistaKirjaus, tallennaVuosi, tallennaKategoria, poistaKategoria, tallennaTili, poistaTili,
      tallennaTavoite, poistaTavoite, siirra, tallennaSaldot, luoPohja, lueSumma };`)(...Object.values(services));
  app.haeTiedot();
  return { ...app, workbook: services.SpreadsheetApp.getActiveSpreadsheet() };
}

let app;
beforeEach(() => { app = start(); });

const names = (list) => list.map((item) => item.nimi);
const category = (changes) => ({ vanha: null, nimi: 'Koira', tyyppi: 'Meno', nakyy: true, budjetti: [], ...changes });
const entry = (changes) => ({ kuukausi: 1, kategoria: 'Ruoka', summa: '12,50', selite: '', tunnus: '', alkup: null, ...changes });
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
    const { tiedot } = app.tallenna(entry({ selite: 'lidl' }));
    assert.deepEqual(tiedot.tapahtumat, [[2, 1, 'Ruoka', 12.5, 'lidl']]);
  });

  it('keeps descriptions that look like a date, a number or a formula as text', () => {
    for (const description of ['10/12', '123', '=SUM(A1)', '-60 alepa']) app.tallenna(entry({ selite: description }));
    assert.deepEqual(app.haeTiedot().tapahtumat.map((row) => row[4]), ['10/12', '123', '=SUM(A1)', '-60 alepa']);
  });

  it('does not save the same entry twice when the phone sends it again', () => {
    app.tallenna(entry({ tunnus: 'a1' }));
    const { tiedot } = app.tallenna(entry({ tunnus: 'a1' }));
    assert.equal(tiedot.tapahtumat.length, 1);
  });

  it('changes and deletes an entry', () => {
    const [row] = app.tallenna(entry()).tiedot.tapahtumat;
    const [changed] = app.tallenna(entry({ kuukausi: 3, kategoria: 'Asuminen', summa: '20', alkup: row })).tiedot.tapahtumat;
    assert.deepEqual(changed, [2, 3, 'Asuminen', 20, '']);
    assert.deepEqual(app.poistaKirjaus(changed).tiedot.tapahtumat, []);
  });

  it('refuses to change or delete a row that was changed elsewhere', () => {
    const [row] = app.tallenna(entry()).tiedot.tapahtumat;
    app.tallenna(entry({ summa: '20', alkup: row }));
    assert.throws(() => app.tallenna(entry({ summa: '30', alkup: row })), /muualla/);
    assert.throws(() => app.poistaKirjaus(row), /muualla/);
  });

  it('rejects bad input', () => {
    assert.throws(() => app.tallenna(entry({ summa: '0' })), /nolla/);
    assert.throws(() => app.tallenna(entry({ summa: '1,2,3' })), /Tarkista summa/);
    assert.throws(() => app.tallenna(entry({ kuukausi: 13 })), /Kuukausi/);
    assert.throws(() => app.tallenna(entry({ kategoria: 'Vene' })), /ei enää ole/);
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
    assert.throws(() => app.tallennaKategoria(category({ nimi: 'RUOKA' })), /jo käytössä/);
    assert.throws(() => app.tallennaKategoria(category({ vanha: 'Laskut', nimi: 'ruoka' })), /jo käytössä/);
    assert.equal(app.tallennaKategoria(category({ vanha: 'Laskut', nimi: 'LASKUT' })).tiedot.kategoriat[5].nimi, 'LASKUT');
  });

  it('rejects a missing or too long name and a bad budget', () => {
    assert.throws(() => app.tallennaKategoria(category({ nimi: ' ' })), /Anna nimi/);
    assert.throws(() => app.tallennaKategoria(category({ nimi: 'x'.repeat(41) })), /40/);
    assert.throws(() => app.tallennaKategoria(category({ budjetti: ['-1'] })), /miinusta/);
    assert.throws(() => app.tallennaKategoria(category({ budjetti: ['', 'abc'] })), /helmikuu/);
  });

  it('does not delete a category that has entries', () => {
    app.tallenna(entry());
    assert.throws(() => app.poistaKategoria('Ruoka'), /1 kpl/);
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
    assert.throws(() => app.tallennaKategoria(category()), /Enempää/);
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
    assert.throws(() => app.tallennaSaldot({ kuukausi: 1, saldot: { Käyttötili: '5', Säästötili: 'x' } }), /Säästötili/);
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
    assert.throws(() => app.poistaTili('Säästötili'), /Puskuri/);
    app.poistaTavoite('Puskuri');
    assert.deepEqual(names(app.poistaTili('Säästötili').tiedot.tilit), ['Käyttötili']);
  });

  it('rejects reserved names, empty goals and unknown measures', () => {
    assert.throws(() => app.tallennaTili(account({ nimi: 'Säästöaste' })), /varattu/);
    assert.throws(() => app.tallennaTavoite(goal({ summa: '0' })), /suurempi/);
    assert.throws(() => app.tallennaTavoite(goal({ mittari: 'Vene' })), /seuraa/);
  });
});

it('changes the year', () => {
  assert.equal(app.tallennaVuosi('2028').tiedot.vuosi, 2028);
  assert.throws(() => app.tallennaVuosi('28'), /vuosi/);
});
