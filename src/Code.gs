/**
 * Oma talous: budjetti ja menojen seuranta puhelimella.
 * Kaikki tiedot ovat tässä taulukossa. Sovellus näkee vain tämän taulukon.
 * @OnlyCurrentDoc
 */

var KUUT = ['Tammi', 'Helmi', 'Maalis', 'Huhti', 'Touko', 'Kesä', 'Heinä', 'Elo', 'Syys', 'Loka', 'Marras', 'Joulu'];
var TYYPIT = ['Meno', 'Tulo', 'Säästö'];
var MAKS = { Kategoriat: 60, Tilit: 20, Tavoitteet: 20, Tapahtumat: 5000 };

function doGet() {
  var sivu = HtmlService.createTemplateFromFile('Index');
  sivu.alku = JSON.stringify(haeTiedot())
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return sivu.evaluate()
    .setTitle('Oma talous')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- Lukeminen ---------- */

function haeTiedot() {
  var kirja = SpreadsheetApp.getActiveSpreadsheet();
  if (!kirja.getSheetByName('Tapahtumat')) luoPohja();
  var tanaan = new Date();
  return {
    vuosi: Number(valilehti_('Asetukset').getRange('B2').getValue()) || Number(aika_(tanaan, 'yyyy')),
    nyt: { vuosi: Number(aika_(tanaan, 'yyyy')), kuukausi: Number(aika_(tanaan, 'M')) },
    osoite: kirja.getUrl(),
    kategoriat: rivit_('Kategoriat', 15).map(function (r) {
      return { nimi: r.arvot[0], tyyppi: TYYPIT.indexOf(r.arvot[1]) < 0 ? 'Meno' : r.arvot[1], nakyy: r.arvot[2] !== false, budjetti: r.arvot.slice(3).map(luku_) };
    }),
    tilit: rivit_('Tilit', 15).map(function (r) {
      return { nimi: r.arvot[0], velka: r.arvot[1] === 'Velka', alku: luku_(r.arvot[2]), saldot: r.arvot.slice(3).map(function (x) { return x === '' ? null : luku_(x); }) };
    }),
    tavoitteet: rivit_('Tavoitteet', 4).map(function (r) {
      return { nimi: r.arvot[0], mittari: r.arvot[1], summa: luku_(r.arvot[2]), paiva: r.arvot[3] instanceof Date ? aika_(r.arvot[3], 'yyyy-MM-dd') : '' };
    }),
    tapahtumat: rivit_('Tapahtumat', 4).map(function (r) {
      return [r.rivi, Number(r.arvot[0]) || 0, r.arvot[1], luku_(r.arvot[2]), String(r.arvot[3])];
    })
  };
}

function valilehti_(nimi) {
  var v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nimi);
  if (!v) throw new Error('Välilehteä ' + nimi + ' ei löydy taulukosta.');
  return v;
}

/** Täytetyt rivit riviltä 2 alkaen: [{ rivi, arvot }]. Tapahtumissa ratkaisee kategoria, muissa nimi. */
function rivit_(nimi, sarakkeita) {
  var v = valilehti_(nimi), viimeinen = v.getLastRow(), avain = nimi === 'Tapahtumat' ? 1 : 0;
  if (viimeinen < 2) return [];
  return v.getRange(2, 1, viimeinen - 1, sarakkeita).getValues()
    .map(function (r, i) { r[avain] = String(r[avain]).trim(); return { rivi: i + 2, arvot: r }; })
    .filter(function (r) { return r.arvot[avain] !== ''; });
}

function etsi_(nimi, avain, sarakkeita) {
  var a = String(avain).trim().toLowerCase();
  return rivit_(nimi, sarakkeita).filter(function (r) { return r.arvot[0].toLowerCase() === a; })[0] || null;
}

function aika_(d, muoto) { return Utilities.formatDate(d, 'Europe/Helsinki', muoto); }

function luku_(x) {
  var n = Number(x);
  return x === '' || x == null || !isFinite(n) ? 0 : Math.round(n * 100) / 100;
}

/** "12,50", "12.50", "1 094,30" ja "1.094,30 €" ovat kaikki kelvollisia. Muuten palauttaa null. */
function lueSumma(teksti) {
  if (typeof teksti === 'number') return isFinite(teksti) ? Math.round(teksti * 100) / 100 : null;
  var t = String(teksti == null ? '' : teksti).replace(/[\s\u00a0\u202f€]/g, '').replace(/\u2212/g, '-');
  if (/^-?\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  else if (/^-?\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t)) t = t.replace(/,/g, '');
  t = t.replace(',', '.');
  if (!/^-?\d{1,8}(\.\d{0,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100) / 100;
}

/* ---------- Tallentaminen ---------- */

/** Yksi muutos kerrallaan. Palauttaa aina tuoreet tiedot. */
function muuta_(tee) {
  var lukko = LockService.getDocumentLock();
  if (!lukko.tryLock(15000)) throw new Error('Taulukko on varattu. Yritä hetken päästä uudelleen.');
  try {
    var tulos = tee() || {};
    SpreadsheetApp.flush();
    tulos.tiedot = haeTiedot();
    return tulos;
  } finally {
    lukko.releaseLock();
  }
}

function summa_(x, kentta) {
  var s = lueSumma(x);
  if (s === null) throw new Error('Tarkista ' + kentta + '. Kirjoita summa esimerkiksi näin: 12,50.');
  return s;
}

function nimi_(x) {
  var n = String(x || '').replace(/\s+/g, ' ').trim();
  if (!n) throw new Error('Anna nimi.');
  if (n.length > 40) throw new Error('Nimi on liian pitkä. Enintään 40 merkkiä.');
  return n;
}

/** Estää tekstiä muuttumasta kaavaksi, luvuksi tai päivämääräksi (esim. "10/12"). */
function tekstina_(t) {
  return t && (/^[=+\-@']/.test(t) || /^[\d.,\/:\-\s]+$/.test(t)) ? "'" + t : t;
}

/** Uusi kirjaus, tai vanhan muutos, kun mukana on alkup (rivi sellaisena kuin käyttäjä sen näki). */
function tallenna(k) {
  return muuta_(function () {
    var kk = Number(k.kuukausi), summa = summa_(k.summa, 'summa'), kategoria = etsi_('Kategoriat', k.kategoria, 1);
    if (!(kk >= 1 && kk <= 12) || kk % 1) throw new Error('Kuukausi puuttuu.');
    if (summa === 0) throw new Error('Summa ei voi olla nolla.');
    if (!kategoria) throw new Error('Kategoriaa "' + k.kategoria + '" ei enää ole. Valitse toinen.');
    var v = valilehti_('Tapahtumat'), selite = String(k.selite || '').trim().slice(0, 200), rivi;
    if (k.alkup) {
      rivi = tarkistaRivi_(v, k.alkup);
    } else {
      // Jos yhteys katkesi tallennuksen jälkeen, sama kirjaus ei mene kahdesti.
      var viimeinen = v.getLastRow(), alku = Math.max(2, viimeinen - 20);
      if (k.tunnus && viimeinen >= 2) {
        var i = v.getRange(alku, 5, viimeinen - alku + 1, 1).getValues().map(function (r) { return r[0]; }).indexOf(k.tunnus);
        if (i >= 0) return { rivi: alku + i };
      }
      rivi = viimeinen + 1;
      if (rivi > MAKS.Tapahtumat) throw new Error('Tapahtumat-välilehti on täynnä.');
      v.getRange(rivi, 5).setValue(k.tunnus || '');
    }
    v.getRange(rivi, 1, 1, 4).setValues([[kk, tekstina_(kategoria.arvot[0]), summa, tekstina_(selite)]]);
    return { rivi: rivi };
  });
}

function poistaKirjaus(alkup) {
  return muuta_(function () {
    var v = valilehti_('Tapahtumat');
    v.deleteRow(tarkistaRivi_(v, alkup));
  });
}

function tarkistaRivi_(v, a) {
  var r = a[0] >= 2 && a[0] <= v.getLastRow() ? v.getRange(a[0], 1, 1, 4).getValues()[0] : [];
  if (Number(r[0]) !== a[1] || String(r[1]).trim() !== a[2] || luku_(r[2]) !== a[3] || String(r[3]) !== a[4]) {
    throw new Error('Kirjausta on muutettu muualla. Tiedot päivitettiin, yritä uudelleen.');
  }
  return a[0];
}

/* ---------- Asetukset ---------- */

function tallennaVuosi(vuosi) {
  return muuta_(function () {
    var v = Number(vuosi);
    if (!(v >= 2000 && v <= 2100) || v % 1) throw new Error('Tarkista vuosi.');
    valilehti_('Asetukset').getRange('B2').setValue(v);
  });
}

/** Kirjoittaa rivin luetteloon. Jos nimi vaihtuu, muutos tehdään myös sinne, missä nimeä käytetään. */
function kirjoita_(taulu, vanha, nimi, arvot) {
  var v = valilehti_(taulu), rivi, samanniminen = etsi_(taulu, nimi, 1);
  if (vanha) {
    var oma = etsi_(taulu, vanha, 1);
    if (!oma) throw new Error('"' + vanha + '" on poistettu tai nimetty uudelleen muualla.');
    if (samanniminen && samanniminen.rivi !== oma.rivi) throw new Error('Nimi "' + nimi + '" on jo käytössä.');
    rivi = oma.rivi;
  } else {
    if (samanniminen) throw new Error('Nimi "' + nimi + '" on jo käytössä.');
    rivi = Math.max(1, v.getLastRow()) + 1;
    if (rivi > MAKS[taulu] + 1) throw new Error('Enempää ei voi lisätä. Enimmäismäärä on ' + MAKS[taulu] + '.');
  }
  v.getRange(rivi, 1, 1, arvot.length).setValues([arvot]);
  return rivi;
}

function vaihdaNimi_(taulu, sarake, vanha, uusi) {
  var v = valilehti_(taulu), n = v.getLastRow() - 1;
  if (n < 1 || vanha === uusi) return;
  var alue = v.getRange(2, sarake, n, 1), muuttui = false;
  var arvot = alue.getValues().map(function (r) {
    if (String(r[0]).trim() !== vanha) return [tekstina_(String(r[0]))];
    muuttui = true;
    return [tekstina_(uusi)];
  });
  if (muuttui) alue.setValues(arvot);
}

function tallennaKategoria(k) {
  return muuta_(function () {
    var nimi = nimi_(k.nimi);
    if (TYYPIT.indexOf(k.tyyppi) < 0) throw new Error('Valitse tyyppi.');
    var budjetti = KUUT.map(function (kk, i) {
      var x = (k.budjetti || [])[i];
      var s = x === '' || x == null ? 0 : summa_(x, 'budjetti (' + kk.toLowerCase() + 'kuu)');
      if (s < 0) throw new Error('Budjetti ei voi olla miinusta.');
      return s;
    });
    kirjoita_('Kategoriat', k.vanha, nimi, [tekstina_(nimi), k.tyyppi, k.nakyy !== false].concat(budjetti));
    if (k.vanha) vaihdaNimi_('Tapahtumat', 2, k.vanha, nimi);
  });
}

function poistaKategoria(nimi) {
  return muuta_(function () {
    var maara = rivit_('Tapahtumat', 2).filter(function (r) { return r.arvot[1] === nimi; }).length;
    if (maara) throw new Error('Kategoriassa on kirjauksia (' + maara + ' kpl). Piilota se, niin kirjaukset säilyvät.');
    poistaRivi_('Kategoriat', nimi);
  });
}

function tallennaTili(t) {
  return muuta_(function () {
    var nimi = nimi_(t.nimi);
    if (['Nettovarallisuus', 'Säästöaste'].indexOf(nimi) >= 0) throw new Error('Nimi "' + nimi + '" on varattu. Valitse toinen.');
    kirjoita_('Tilit', t.vanha, nimi, [tekstina_(nimi), t.velka ? 'Velka' : 'Vara', t.alku === '' ? 0 : summa_(t.alku, 'alkusaldo')]);
    if (t.vanha) vaihdaNimi_('Tavoitteet', 2, t.vanha, nimi);
  });
}

function poistaTili(nimi) {
  return muuta_(function () {
    var kaytossa = rivit_('Tavoitteet', 2).filter(function (r) { return r.arvot[1] === nimi; });
    if (kaytossa.length) throw new Error('Tavoite "' + kaytossa[0].arvot[0] + '" seuraa tätä tiliä. Poista tai muuta tavoite ensin.');
    poistaRivi_('Tilit', nimi);
  });
}

function tallennaTavoite(t) {
  return muuta_(function () {
    var nimi = nimi_(t.nimi), summa = summa_(t.summa, 'tavoite'), paiva = '';
    if (summa <= 0) throw new Error('Tavoitteen pitää olla suurempi kuin nolla.');
    if (['Nettovarallisuus', 'Säästöaste'].indexOf(t.mittari) < 0 && !etsi_('Tilit', t.mittari, 1)) throw new Error('Valitse, mitä tavoite seuraa.');
    if (t.paiva) {
      var p = String(t.paiva).split('-').map(Number);
      paiva = new Date(p[0], p[1] - 1, p[2], 12);
      if (isNaN(paiva)) throw new Error('Tarkista päivämäärä.');
    }
    kirjoita_('Tavoitteet', t.vanha, nimi, [tekstina_(nimi), tekstina_(t.mittari), summa, paiva]);
  });
}

function poistaTavoite(nimi) { return muuta_(function () { poistaRivi_('Tavoitteet', nimi); }); }

/** Poistaa rivin luettelosta ja nostaa seuraavat ylös. Solujen muotoilut pysyvät paikallaan. */
function poistaRivi_(taulu, nimi) {
  var r = etsi_(taulu, nimi, 1), v = valilehti_(taulu), leveys = taulu === 'Tavoitteet' ? 4 : 15;
  if (!r) return;
  var loput = v.getRange(r.rivi + 1, 1, Math.max(1, v.getLastRow() - r.rivi), leveys).getValues();
  if (v.getLastRow() > r.rivi) v.getRange(r.rivi, 1, loput.length, leveys).setValues(loput.map(function (x) { return suojaa_(taulu, x); }));
  v.getRange(v.getLastRow(), 1, 1, leveys).clearContent();
}

function suojaa_(taulu, r) {
  r[0] = tekstina_(String(r[0]));
  if (taulu === 'Tavoitteet') r[1] = tekstina_(String(r[1]));
  return r;
}

/** Vaihtaa rivin paikkaa yläpuolella (-1) tai alapuolella (1) olevan kanssa. */
function siirra(taulu, nimi, suunta) {
  return muuta_(function () {
    if (['Kategoriat', 'Tilit', 'Tavoitteet'].indexOf(taulu) < 0) throw new Error('Tuntematon luettelo.');
    var lista = rivit_(taulu, 1), i = lista.map(function (r) { return r.arvot[0]; }).indexOf(nimi), j = i + (suunta < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= lista.length) return;
    var v = valilehti_(taulu), leveys = taulu === 'Tavoitteet' ? 4 : 15;
    var a = v.getRange(lista[i].rivi, 1, 1, leveys), b = v.getRange(lista[j].rivi, 1, 1, leveys), x = a.getValues(), y = b.getValues();
    a.setValues([suojaa_(taulu, y[0])]); b.setValues([suojaa_(taulu, x[0])]);
  });
}

/** Kuun lopun saldot: { kuukausi, saldot: { 'Käyttötili': '1250,40' } }. Tyhjä kenttä tyhjentää saldon. */
function tallennaSaldot(s) {
  return muuta_(function () {
    var kk = Number(s.kuukausi), edellinen = {};
    if (!(kk >= 1 && kk <= 12) || kk % 1) throw new Error('Kuukausi puuttuu.');
    var uudet = Object.keys(s.saldot).map(function (nimi) {
      var x = s.saldot[nimi], r = etsi_('Tilit', nimi, 15);
      if (!r) throw new Error('Tiliä "' + nimi + '" ei enää ole.');
      edellinen[nimi] = r.arvot[2 + kk];
      return [r.rivi, x === '' || x == null ? '' : summa_(x, 'kenttä ' + nimi)];
    });
    var v = valilehti_('Tilit');
    uudet.forEach(function (u) { v.getRange(u[0], 3 + kk).setValue(u[1]); });
    return { kuukausi: kk, edellinen: edellinen };
  });
}

/* ---------- Taulukon luonti ---------- */

/** Luo välilehdet ja esimerkkikategoriat. Ei koske välilehtiin, jotka ovat jo olemassa. */
function luoPohja() {
  var kirja = SpreadsheetApp.getActiveSpreadsheet();
  kirja.setSpreadsheetLocale('fi_FI');
  kirja.setSpreadsheetTimeZone('Europe/Helsinki');
  var euro = '#,##0.00 "€"', ensimmainen = kirja.getSheets()[0];

  var luo = function (nimi, otsikot, leveydet) {
    if (kirja.getSheetByName(nimi)) return null;
    var v = kirja.insertSheet(nimi, kirja.getSheets().length);
    v.getRange(1, 1, 1, otsikot.length).setValues([otsikot]).setBackground('#1f4467').setFontColor('#ffffff').setFontWeight('bold');
    v.setFrozenRows(1);
    leveydet.forEach(function (l, i) { v.setColumnWidth(i + 1, l); });
    return v;
  };

  var ohje = luo('Aloita', ['Oma talous: käyttöönotto'], [760]);
  if (ohje) {
    var rivit = [
      'Tämä on oma kopiosi. Tiedot näkyvät vain sinulle, ellet itse jaa taulukkoa.',
      '',
      '1. Avaa tämä taulukko tietokoneella ja valitse ylävalikosta Laajennukset (Extensions) > Apps Script.',
      '2. Paina oikeasta yläkulmasta Ota käyttöön (Deploy) > Uusi käyttöönotto (New deployment).',
      '3. Paina hammasratasta ja valitse Verkkosovellus (Web app).',
      '4. Tarkista asetukset: suoritetaan nimellä "Minä" ja käyttöoikeus "Vain minä". Paina Ota käyttöön.',
      '5. Paina Myönnä käyttöoikeus (Authorise access) ja valitse oma Google-tilisi.',
      '    Google varoittaa, ettei sovellusta ole vahvistettu. Paina Lisäasetukset (Advanced) > Siirry (Go to). Lupa koskee vain tätä taulukkoa.',
      '6. Kopioi verkkosovelluksen osoite (URL), avaa se puhelimella ja lisää se aloitusnäyttöön selaimen valikosta.',
      '7. Avaa sovelluksessa Asetukset. Nimeä kategoriat ja tilit omiksesi ja lisää budjetti.',
      '',
      'Hyvä tietää',
      'Voit muokata tietoja myös täällä taulukossa. Älä muuta välilehtien nimiä tai sarakkeiden järjestystä.',
      'Kun vuosi vaihtuu, tee taulukosta uusi kopio ja ota sovellus käyttöön samoin. Tyhjennä kirjaukset ja saldot, päivitä alkusaldot ja vaihda vuosi.'
    ];
    ohje.getRange(2, 1, rivit.length, 1).setValues(rivit.map(function (r) { return [r]; })).setWrap(true).setVerticalAlignment('top');
    ohje.getRange(13, 1).setFontWeight('bold');
  }

  var asetukset = luo('Asetukset', ['Asetus', 'Arvo'], [220, 160]);
  if (asetukset) asetukset.getRange(2, 1, 1, 2).setValues([['Vuosi', vuosiAlussa_()]]);

  var kategoriat = luo('Kategoriat', ['Nimi', 'Tyyppi', 'Näkyy'].concat(KUUT), [200, 90, 70].concat(KUUT.map(function () { return 90; })));
  if (kategoriat) {
    var alku = [['Ruoka', 'Meno'], ['Asuminen', 'Meno'], ['Liikkuminen', 'Meno'], ['Ostokset', 'Meno'], ['Vapaa-aika', 'Meno'], ['Laskut', 'Meno'],
                ['Palkka', 'Tulo'], ['Muut tulot', 'Tulo'], ['Säästäminen', 'Säästö']];
    kategoriat.getRange(2, 1, alku.length, 15).setValues(alku.map(function (r) { return r.concat([true], KUUT.map(function () { return 0; })); }));
    kategoriat.getRange(2, 4, MAKS.Kategoriat, 12).setNumberFormat(euro);
    kategoriat.getRange(2, 2, MAKS.Kategoriat, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(TYYPIT, true).build());
    kategoriat.setFrozenColumns(1);
  }

  var tapahtumat = luo('Tapahtumat', ['Kuukausi', 'Kategoria', 'Summa', 'Selite', 'Tunnus'], [90, 200, 110, 320, 60]);
  if (tapahtumat) {
    tapahtumat.getRange(2, 3, tapahtumat.getMaxRows() - 1, 1).setNumberFormat(euro);
    tapahtumat.getRange(2, 2, tapahtumat.getMaxRows() - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(kirja.getSheetByName('Kategoriat').getRange(2, 1, MAKS.Kategoriat, 1), true).setAllowInvalid(true).build());
    tapahtumat.hideColumns(5);
  }

  var tilit = luo('Tilit', ['Nimi', 'Tyyppi', 'Alkusaldo'].concat(KUUT), [200, 90, 110].concat(KUUT.map(function () { return 100; })));
  if (tilit) {
    tilit.getRange(2, 1, 2, 3).setValues([['Käyttötili', 'Vara', 0], ['Säästötili', 'Vara', 0]]);
    tilit.getRange(2, 3, MAKS.Tilit, 13).setNumberFormat(euro);
    tilit.getRange(2, 2, MAKS.Tilit, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Vara', 'Velka'], true).build());
    tilit.setFrozenColumns(1);
  }

  var tavoitteet = luo('Tavoitteet', ['Nimi', 'Seuraa', 'Tavoite', 'Päivä'], [220, 200, 120, 120]);
  if (tavoitteet) {
    tavoitteet.getRange(2, 3, MAKS.Tavoitteet, 1).setNumberFormat('#,##0.00');
    tavoitteet.getRange(2, 4, MAKS.Tavoitteet, 1).setNumberFormat('d.m.yyyy');
  }

  var yhteenveto = luo('Yhteenveto', ['Toteutunut'].concat(KUUT, ['Yhteensä']), [200].concat(KUUT.map(function () { return 95; }), [110]));
  if (yhteenveto) {
    var sarake = function (i) { return String.fromCharCode(66 + i); };
    var tyypeittain = function (tyyppi) {
      return KUUT.map(function (k, i) { return '=SUMIF(INDIRECT("Kategoriat!B2:B61");"' + tyyppi + '";' + sarake(i) + '8:' + sarake(i) + '67)'; });
    };
    var kaavat = [
      ['Tulot'].concat(tyypeittain('Tulo')), ['Menot'].concat(tyypeittain('Meno')),
      ['Jää yli'].concat(KUUT.map(function (k, i) { return '=' + sarake(i) + '2-' + sarake(i) + '3'; })), ['Säästöön'].concat(tyypeittain('Säästö'))
    ];
    kaavat.forEach(function (r, i) { r.push('=SUM(B' + (i + 2) + ':M' + (i + 2) + ')'); });
    yhteenveto.getRange(2, 1, 4, 14).setValues(kaavat);
    yhteenveto.getRange(7, 1, 1, 14).setValues([['Kategoriat'].concat(KUUT, ['Yhteensä'])]).setBackground('#dde6f2').setFontWeight('bold');
    var rivikaavat = [];
    for (var n = 0; n < MAKS.Kategoriat; n++) {
      var rivi = n + 8, nimi = 'INDIRECT("Kategoriat!A' + (n + 2) + '")';
      rivikaavat.push(['=IF(' + nimi + '="";"";' + nimi + ')'].concat(
        KUUT.map(function (k, i) { return '=IF($A' + rivi + '="";"";SUMIFS(Tapahtumat!$C:$C;Tapahtumat!$A:$A;' + (i + 1) + ';Tapahtumat!$B:$B;$A' + rivi + '))'; }),
        ['=IF($A' + rivi + '="";"";SUM(B' + rivi + ':M' + rivi + '))']));
    }
    yhteenveto.getRange(8, 1, MAKS.Kategoriat, 14).setValues(rivikaavat);
    yhteenveto.getRange(2, 2, 66, 13).setNumberFormat(euro);
    yhteenveto.getRange(4, 1, 1, 14).setFontWeight('bold');
    yhteenveto.setFrozenColumns(1);
  }

  if (['Aloita', 'Asetukset', 'Kategoriat', 'Tapahtumat', 'Tilit', 'Tavoitteet', 'Yhteenveto'].indexOf(ensimmainen.getName()) < 0 && ensimmainen.getLastRow() === 0) kirja.deleteSheet(ensimmainen);
  kirja.setActiveSheet(kirja.getSheetByName('Aloita'));
}

/** Joulukuussa aloitettaessa budjetti tehdään yleensä jo seuraavalle vuodelle. */
function vuosiAlussa_() {
  var d = new Date();
  return Number(aika_(d, 'yyyy')) + (Number(aika_(d, 'M')) === 12 ? 1 : 0);
}
