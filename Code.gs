/**
 * Oma talous: budjetti ja menojen seuranta puhelimella.
 * Kaikki tiedot ovat tässä taulukossa. Sovellus näkee vain tämän taulukon.
 * @OnlyCurrentDoc
 */

// Ohjelma käyttää sisällään suomenkielisiä perussanoja. Taulukossa ne ovat valitulla kielellä.
var KIELET = ['fi', 'en', 'sv', 'fr'];
var LOKAALIT = { fi: 'fi_FI', en: 'en_GB', sv: 'sv_SE', fr: 'fr_FR' };
var MAKS = { Kategoriat: 60, Tilit: 20, Tavoitteet: 20, Tapahtumat: 5000 };
var IKONI = 'https://raw.githubusercontent.com/ramzorrr/oma-talous/main/docs/kissaomatalous.png';
// Viimeksi haettujen tietojen muisti. Vaihda numero, jos haeTiedot palauttaa uuden muotoisia tietoja.
var MUISTI = 'tiedot1_';

var SANAT = {
  fi: {
    valilehdet: { Aloita: 'Aloita', Asetukset: 'Asetukset', Kategoriat: 'Kategoriat', Tapahtumat: 'Tapahtumat', Tilit: 'Tilit', Tavoitteet: 'Tavoitteet', Yhteenveto: 'Yhteenveto' },
    kuut: ['Tammi', 'Helmi', 'Maalis', 'Huhti', 'Touko', 'Kesä', 'Heinä', 'Elo', 'Syys', 'Loka', 'Marras', 'Joulu'],
    tyypit: ['Meno', 'Tulo', 'Säästö'], tilityypit: ['Vara', 'Velka'], mittarit: ['Nettovarallisuus', 'Säästöaste'], kylla: 'Kyllä',
    otsikot: {
      Asetukset: ['Asetus', 'Arvo'], Kategoriat: ['Nimi', 'Tyyppi', 'Näkyy'], Tapahtumat: ['Kuukausi', 'Kategoria', 'Summa', 'Selite', 'Tunnus'],
      Tankkaus: ['Litrahinta', 'Mittarilukema (km)', 'Tankki täyteen'], Tilit: ['Nimi', 'Tyyppi', 'Alkusaldo'], Tavoitteet: ['Nimi', 'Seuraa', 'Tavoite', 'Päivä'],
      Yhteenveto: ['Toteutunut', 'Tulot', 'Menot', 'Jää yli', 'Säästöön', 'Kategoriat', 'Yhteensä']
    },
    asetukset: ['Vuosi', 'Kieli', 'Auton seurannan kategoria', 'Edellinen vuosi', 'Polttoaineen keskihinta edellisenä vuonna'],
    kategoriat: ['Ruoka', 'Asuminen', 'Liikkuminen', 'Ostokset', 'Vapaa-aika', 'Laskut', 'Palkka', 'Muut tulot', 'Säästäminen'],
    tilit: ['Käyttötili', 'Säästötili'],
    ohje: ['Oma talous: käyttöönotto',
      'Tämä on oma kopiosi. Tiedot näkyvät vain sinulle, ellet itse jaa taulukkoa.',
      '1. Avaa tämä taulukko tietokoneella ja valitse ylävalikosta Laajennukset (Extensions) > Apps Script.',
      '2. Paina oikeasta yläkulmasta Ota käyttöön (Deploy) > Uusi käyttöönotto (New deployment).',
      '3. Paina hammasratasta ja valitse Verkkosovellus (Web app).',
      '4. Tarkista asetukset: suoritetaan nimellä "Minä" ja käyttöoikeus "Vain minä". Paina Ota käyttöön.',
      '5. Paina Myönnä käyttöoikeus (Authorise access) ja valitse oma Google-tilisi. Google varoittaa, ettei sovellusta ole vahvistettu, koska se on oma kopiosi. Paina Lisäasetukset (Advanced) > Siirry (Go to). Lupa koskee vain tätä taulukkoa.',
      '6. Kopioi verkkosovelluksen osoite (URL), avaa se puhelimella samalla Google-tilillä ja lisää se aloitusnäyttöön selaimen valikosta.',
      '7. Sovellus kysyy alussa kuukauden tulot ja menot ja tekee niistä budjetin. Kielen, kategoriat, tilit ja auton seurannan voi vaihtaa asetuksista.',
      'Voit muokata tietoja myös täällä taulukossa. Älä muuta välilehtien nimiä tai sarakkeiden järjestystä.',
      'Kun vuosi vaihtuu, paina sovelluksen asetuksissa Aloita uusi vuosi. Vanha vuosi jää talteen omille välilehdilleen.']
  },
  en: {
    valilehdet: { Aloita: 'Start', Asetukset: 'Settings', Kategoriat: 'Categories', Tapahtumat: 'Entries', Tilit: 'Accounts', Tavoitteet: 'Goals', Yhteenveto: 'Summary' },
    kuut: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    tyypit: ['Expense', 'Income', 'Saving'], tilityypit: ['Asset', 'Debt'], mittarit: ['Net worth', 'Savings rate'], kylla: 'Yes',
    otsikot: {
      Asetukset: ['Setting', 'Value'], Kategoriat: ['Name', 'Type', 'Shown'], Tapahtumat: ['Month', 'Category', 'Amount', 'Description', 'ID'],
      Tankkaus: ['Price per litre', 'Odometer (km)', 'Full tank'], Tilit: ['Name', 'Type', 'Opening balance'], Tavoitteet: ['Name', 'Follows', 'Target', 'Date'],
      Yhteenveto: ['Actual', 'Income', 'Expenses', 'Left over', 'To savings', 'Categories', 'Total']
    },
    asetukset: ['Year', 'Language', 'Category for car tracking', 'Previous year', 'Average fuel price in the previous year'],
    kategoriat: ['Food', 'Housing', 'Transport', 'Shopping', 'Leisure', 'Bills', 'Salary', 'Other income', 'Savings'],
    tilit: ['Current account', 'Savings account'],
    ohje: ['Oma talous: how to start',
      'This is your own copy. Only you can see the data, unless you share this spreadsheet yourself.',
      '1. Open this spreadsheet on a computer and choose Extensions > Apps Script from the menu at the top.',
      '2. In the top right corner, choose Deploy > New deployment.',
      '3. Click the gear and choose Web app.',
      '4. Check the settings: execute as "Me" and access "Only myself". Click Deploy.',
      '5. Click Authorise access and choose your own Google account. Google warns that the app is not verified, because it is your own copy. Click Advanced > Go to. The permission covers only this spreadsheet.',
      '6. Copy the web app address (URL), open it on your phone with the same Google account and add it to the home screen from the browser menu.',
      '7. The app first asks for your monthly income and expenses and makes a budget from them. You can change the language, categories, accounts and car tracking in the settings.',
      'You can also edit the data here in the spreadsheet. Do not change the sheet names or the order of the columns.',
      'When the year changes, choose Start a new year in the settings of the app. The old year is kept on its own sheets.']
  },
  sv: {
    valilehdet: { Aloita: 'Börja', Asetukset: 'Inställningar', Kategoriat: 'Kategorier', Tapahtumat: 'Händelser', Tilit: 'Konton', Tavoitteet: 'Mål', Yhteenveto: 'Sammandrag' },
    kuut: ['Jan', 'Feb', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'],
    tyypit: ['Utgift', 'Inkomst', 'Sparande'], tilityypit: ['Tillgång', 'Skuld'], mittarit: ['Nettoförmögenhet', 'Sparkvot'], kylla: 'Ja',
    otsikot: {
      Asetukset: ['Inställning', 'Värde'], Kategoriat: ['Namn', 'Typ', 'Visas'], Tapahtumat: ['Månad', 'Kategori', 'Belopp', 'Beskrivning', 'ID'],
      Tankkaus: ['Literpris', 'Mätarställning (km)', 'Full tank'], Tilit: ['Namn', 'Typ', 'Ingående saldo'], Tavoitteet: ['Namn', 'Följer', 'Mål', 'Datum'],
      Yhteenveto: ['Utfall', 'Inkomster', 'Utgifter', 'Kvar', 'Till sparande', 'Kategorier', 'Totalt']
    },
    asetukset: ['År', 'Språk', 'Kategori för biluppföljning', 'Föregående år', 'Bränslets medelpris föregående år'],
    kategoriat: ['Mat', 'Boende', 'Transport', 'Inköp', 'Fritid', 'Räkningar', 'Lön', 'Övriga inkomster', 'Eget sparande'],
    tilit: ['Brukskonto', 'Sparkonto'],
    ohje: ['Oma talous: så här börjar du',
      'Det här är din egen kopia. Bara du ser uppgifterna, om du inte själv delar kalkylarket.',
      '1. Öppna kalkylarket på en dator och välj Tillägg (Extensions) > Apps Script i menyn högst upp.',
      '2. Välj Implementera (Deploy) > Ny implementering (New deployment) uppe till höger.',
      '3. Klicka på kugghjulet och välj Webbapp (Web app).',
      '4. Kontrollera inställningarna: kör som "Jag" (Me) och åtkomst "Bara jag" (Only myself). Klicka på Implementera.',
      '5. Klicka på Auktorisera åtkomst (Authorise access) och välj ditt eget Google-konto. Google varnar för att appen inte är verifierad, eftersom den är din egen kopia. Klicka på Avancerat (Advanced) > Gå till (Go to). Behörigheten gäller bara det här kalkylarket.',
      '6. Kopiera webbappens adress (URL), öppna den på telefonen med samma Google-konto och lägg till den på startskärmen från webbläsarens meny.',
      '7. Appen frågar först efter månadens inkomster och utgifter och gör en budget av dem. Språk, kategorier, konton och biluppföljning kan ändras i inställningarna.',
      'Du kan också redigera uppgifterna här i kalkylarket. Ändra inte flikarnas namn eller kolumnernas ordning.',
      'När året byts väljer du Starta ett nytt år i appens inställningar. Det gamla året sparas på egna flikar.']
  },
  fr: {
    valilehdet: { Aloita: 'Démarrer', Asetukset: 'Réglages', Kategoriat: 'Catégories', Tapahtumat: 'Opérations', Tilit: 'Comptes', Tavoitteet: 'Objectifs', Yhteenveto: 'Synthèse' },
    kuut: ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'],
    tyypit: ['Dépense', 'Revenu', 'Épargne'], tilityypit: ['Actif', 'Dette'], mittarit: ['Patrimoine net', 'Taux d’épargne'], kylla: 'Oui',
    otsikot: {
      Asetukset: ['Réglage', 'Valeur'], Kategoriat: ['Nom', 'Type', 'Visible'], Tapahtumat: ['Mois', 'Catégorie', 'Montant', 'Description', 'ID'],
      Tankkaus: ['Prix au litre', 'Compteur (km)', 'Plein complet'], Tilit: ['Nom', 'Type', 'Solde initial'], Tavoitteet: ['Nom', 'Suit', 'Objectif', 'Date'],
      Yhteenveto: ['Réel', 'Revenus', 'Dépenses', 'Reste', 'Épargné', 'Catégories', 'Total']
    },
    asetukset: ['Année', 'Langue', 'Catégorie du suivi de la voiture', 'Année précédente', 'Prix moyen du carburant l’année précédente'],
    kategoriat: ['Alimentation', 'Logement', 'Transports', 'Achats', 'Loisirs', 'Factures', 'Salaire', 'Autres revenus', 'Mon épargne'],
    tilit: ['Compte courant', 'Compte épargne'],
    ohje: ['Oma talous : mise en route',
      'Ceci est votre propre copie. Vous seul voyez les données, sauf si vous partagez vous-même cette feuille de calcul.',
      '1. Ouvrez cette feuille de calcul sur un ordinateur et choisissez Extensions > Apps Script dans le menu du haut.',
      '2. En haut à droite, choisissez Déployer (Deploy) > Nouveau déploiement (New deployment).',
      '3. Cliquez sur la roue dentée et choisissez Application Web (Web app).',
      '4. Vérifiez les réglages : exécuter en tant que « Moi » (Me), accès « Moi uniquement » (Only myself). Cliquez sur Déployer.',
      '5. Cliquez sur Autoriser l’accès (Authorise access) et choisissez votre compte Google. Google signale que l’application n’est pas validée, car c’est votre propre copie. Cliquez sur Paramètres avancés (Advanced) > Accéder à (Go to). L’autorisation ne concerne que cette feuille de calcul.',
      '6. Copiez l’adresse de l’application Web (URL), ouvrez-la sur votre téléphone avec le même compte Google et ajoutez-la à l’écran d’accueil depuis le menu du navigateur.',
      '7. L’application demande d’abord vos revenus et dépenses du mois et en fait un budget. La langue, les catégories, les comptes et le suivi de la voiture se changent dans les réglages.',
      'Vous pouvez aussi modifier les données ici, dans la feuille de calcul. Ne changez ni le nom des onglets ni l’ordre des colonnes.',
      'Au changement d’année, choisissez Commencer une nouvelle année dans les réglages de l’application. L’ancienne année est conservée dans ses propres onglets.']
  }
};

function doGet() {
  var sivu = HtmlService.createTemplateFromFile('Index');
  sivu.alku = JSON.stringify(alkutiedot_())
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return sivu.evaluate()
    .setTitle('Oma talous')
    .setFaviconUrl(IKONI)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- Muisti ---------- */

/**
 * Sovellus avautuu viimeksi haetuilla tiedoilla, koska taulukon lukeminen kestää pari sekuntia.
 * Sivu hakee tuoreet tiedot heti avautumisen jälkeen (kenttä vanha).
 */
function alkutiedot_() {
  var tiedot = null;
  try {
    var kaikki = PropertiesService.getUserProperties().getProperties(), teksti = '';
    for (var i = 0; i < Number(kaikki[MUISTI + 'n'] || 0); i++) teksti += kaikki[MUISTI + i];
    if (teksti) tiedot = JSON.parse(teksti);
  } catch (e) {
    tiedot = null;
  }
  if (!tiedot || tiedot.id !== SpreadsheetApp.getActiveSpreadsheet().getId()) return haeTiedot();
  tiedot.nyt = nyt_();
  tiedot.vanha = true;
  return tiedot;
}

/** Yhteen ominaisuuteen mahtuu 9 kt, joten tiedot tallennetaan paloina. */
function muista_(tiedot) {
  try {
    var teksti = JSON.stringify(tiedot), palat = {}, n = 0;
    for (var i = 0; i < teksti.length; i += 3000) palat[MUISTI + n++] = teksti.slice(i, i + 3000);
    palat[MUISTI + 'n'] = String(n);
    PropertiesService.getUserProperties().setProperties(palat);
  } catch (e) {
    // Muisti vain nopeuttaa avaamista, joten virhe ei saa estää käyttöä.
  }
  return tiedot;
}

/* ---------- Lukeminen ---------- */

function haeTiedot() {
  var kirja = SpreadsheetApp.getActiveSpreadsheet();
  unohda_();
  if (!etsiValilehti_('Tapahtumat')) luoPohja();
  var a = asetukset_();
  return muista_({
    id: kirja.getId(), osoite: kirja.getUrl(), nyt: nyt_(),
    vuosi: a.vuosi, kieli: a.kieli, auto: a.auto, viime: a.viime,
    kategoriat: rivit_('Kategoriat', 15).map(function (r) {
      return { nimi: r.arvot[0], tyyppi: perussana_('tyypit', r.arvot[1]) || 'Meno', nakyy: r.arvot[2] !== false, budjetti: r.arvot.slice(3).map(luku_) };
    }),
    tilit: rivit_('Tilit', 15).map(function (r) {
      return { nimi: r.arvot[0], velka: perussana_('tilityypit', r.arvot[1]) === 'Velka', alku: luku_(r.arvot[2]), saldot: r.arvot.slice(3).map(function (x) { return x === '' ? null : luku_(x); }) };
    }),
    tavoitteet: rivit_('Tavoitteet', 4).map(function (r) {
      return { nimi: r.arvot[0], mittari: perussana_('mittarit', r.arvot[1]) || String(r.arvot[1]).trim(), summa: luku_(r.arvot[2]), paiva: r.arvot[3] instanceof Date ? aika_(r.arvot[3], 'yyyy-MM-dd') : '' };
    }),
    tapahtumat: lueTapahtumat_(valilehti_('Tapahtumat'))
  });
}

/** Tapahtuma: [rivi, kuukausi, kategoria, summa, selite, litrahinta, mittarilukema, tankki täyteen, tunnus]. */
function lueTapahtumat_(v) {
  var n = v.getLastRow();
  if (n < 2) return [];
  var arvot = v.getRange(1, 1, n, Math.min(8, v.getMaxColumns())).getValues(), tankkaukset = onTankkausotsikko_(arvot[0][5]);
  return arvot.slice(1).map(function (r, i) {
    return [i + 2, Number(r[0]) || 0, String(r[1]).trim(), luku_(r[2]), r[3] instanceof Date ? aika_(r[3], 'd.M.yyyy') : String(r[3]).trim(),
      tankkaukset ? Math.round((Number(r[5]) || 0) * 1000) / 1000 : 0, tankkaukset ? Math.round(Number(r[6]) || 0) : 0,
      tankkaukset && !!String(r[7]).trim() && !/^(ei|no|nej|non|false)$/i.test(String(r[7]).trim()), String(r[4])];
  }).filter(function (t) { return t[2] !== ''; });
}

function asetukset_() {
  var r = valilehti_('Asetukset').getRange(2, 2, 5, 1).getValues().map(function (x) { return x[0]; });
  return {
    vuosi: Number(r[0]) || nyt_().vuosi,
    kieli: KIELET.indexOf(String(r[1]).trim()) < 0 ? '' : String(r[1]).trim(),
    auto: String(r[2]).trim() || null,
    viime: Number(r[3]) && Number(r[4]) ? { vuosi: Number(r[3]), hinta: Number(r[4]) } : null
  };
}

// Välilehdet ja kieli luetaan kerran pyyntöä kohti, koska jokainen haku taulukosta vie aikaa.
var muistissa = {};
function unohda_() { muistissa = {}; }

function kieli_() {
  if (!muistissa.kieli) muistissa.kieli = asetukset_().kieli || 'fi';
  return muistissa.kieli;
}

/** Välilehden nimi voi olla millä tahansa sovelluksen kielellä. Valittu kieli etsitään ensin. */
function etsiValilehti_(avain, kieli) {
  if (!muistissa.valilehdet) {
    muistissa.valilehdet = {};
    SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (v) { muistissa.valilehdet[v.getName()] = v; });
  }
  return (kieli ? [kieli] : []).concat(KIELET).map(function (k) { return muistissa.valilehdet[SANAT[k].valilehdet[avain]]; }).filter(Boolean)[0] || null;
}

function valilehti_(avain) {
  var v = etsiValilehti_(avain, avain === 'Asetukset' ? null : kieli_());
  if (!v) virhe_('valilehti_puuttuu', avain);
  return v;
}

/** Sana taulukosta sisäiseksi perussanaksi ja takaisin. Esimerkiksi Expense = Meno. */
function perussana_(laji, sana) {
  var s = String(sana).trim(), i = -1;
  KIELET.forEach(function (k) { if (i < 0) i = SANAT[k][laji].indexOf(s); });
  return i < 0 ? null : SANAT.fi[laji][i];
}
function taulukkosana_(laji, perus, kieli) {
  var i = SANAT.fi[laji].indexOf(perus);
  return i < 0 ? perus : SANAT[kieli || kieli_()][laji][i];
}

/** Täytetyt rivit riviltä 2 alkaen: [{ rivi, arvot }]. Ensimmäinen sarake on nimi. */
function rivit_(avain, sarakkeita) {
  var v = valilehti_(avain), viimeinen = v.getLastRow();
  if (viimeinen < 2) return [];
  return v.getRange(2, 1, viimeinen - 1, sarakkeita).getValues()
    .map(function (r, i) { r[0] = String(r[0]).trim(); return { rivi: i + 2, arvot: r }; })
    .filter(function (r) { return r.arvot[0] !== ''; });
}

function etsi_(avain, nimi, sarakkeita) {
  var a = String(nimi).trim().toLowerCase();
  return rivit_(avain, sarakkeita).filter(function (r) { return r.arvot[0].toLowerCase() === a; })[0] || null;
}

function aika_(d, muoto) { return Utilities.formatDate(d, 'Europe/Helsinki', muoto); }
function nyt_() { var d = new Date(); return { vuosi: Number(aika_(d, 'yyyy')), kuukausi: Number(aika_(d, 'M')) }; }

function luku_(x) {
  var n = Number(x);
  return x === '' || x == null || !isFinite(n) ? 0 : Math.round(n * 100) / 100;
}

/* ---------- Syötteiden tarkistus ---------- */

/** Virheet lähtevät sivulle koodeina ("#koodi|arvo"), ja sivu näyttää ne käyttäjän kielellä. */
function virhe_(koodi) {
  throw new Error('#' + [].slice.call(arguments).map(function (x) { return String(x).replace(/\|/g, '/'); }).join('|'));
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

/** "1,859", "1.859" ja "1859" tarkoittavat samaa. Muuten palauttaa null. */
function lueHinta(teksti) {
  var t = String(teksti == null ? '' : teksti).replace(/[\s\u00a0\u202f]|€(\/l)?/g, '').replace(',', '.');
  if (/^[0-4]\d{3}$/.test(t)) t = t.charAt(0) + '.' + t.slice(1);
  if (!/^\d(\.\d{0,3})?$/.test(t)) return null;
  var n = Number(t);
  return n >= 0.5 && n <= 5 ? n : null;
}

/** "45210", "45 210", "45.210 km" ja "45209,9" kelpaavat. Desimaalit pyöristetään täysiksi kilometreiksi. */
function lueKm(teksti) {
  var t = String(teksti == null ? '' : teksti).replace(/km$/i, '').replace(/[\s\u00a0\u202f]/g, '');
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  if (/^\d{4,6}[.,]\d{0,2}$/.test(t)) t = String(Math.round(Number(t.replace(',', '.'))));
  return /^\d{1,6}$/.test(t) && Number(t) > 0 ? Number(t) : null;
}

function summa_(x, kentta) {
  var s = lueSumma(x);
  if (s === null) virhe_('summa_vaarin', kentta || '');
  return s;
}

function nimi_(x) {
  var n = String(x || '').replace(/\s+/g, ' ').trim();
  if (!n) virhe_('nimi_puuttuu');
  if (n.length > 40) virhe_('nimi_pitka');
  return n;
}

function kuukausi_(x) {
  var kk = Number(x);
  if (!(kk >= 1 && kk <= 12) || kk % 1) virhe_('kuukausi_puuttuu');
  return kk;
}

/** Estää tekstiä muuttumasta kaavaksi, luvuksi, päivämääräksi tai totuusarvoksi (esim. "10/12" ja "5 March"). */
function tekstina_(t) {
  return t && (/^[=+\-@']/.test(t) || /\d/.test(t) || /^(tosi|epätosi|true|false|sant|falskt|vrai|faux)$/i.test(t)) ? "'" + t : t;
}

/* ---------- Kirjaukset ---------- */

/** Yksi muutos kerrallaan. Palauttaa aina tuoreet tiedot. */
function muuta_(tee) {
  var lukko = LockService.getDocumentLock();
  if (!lukko.tryLock(15000)) virhe_('varattu');
  unohda_();
  try {
    var tulos = tee() || {};
    SpreadsheetApp.flush();
    tulos.tiedot = haeTiedot();
    return tulos;
  } finally {
    lukko.releaseLock();
  }
}

/** Uusi kirjaus, tai vanhan muutos, kun mukana on alkup (tapahtuma sellaisena kuin käyttäjä sen näki). */
function tallenna(k) {
  return muuta_(function () {
    var kk = kuukausi_(k.kuukausi), summa = summa_(k.summa), selite = String(k.selite || '').trim().slice(0, 200), a = asetukset_();
    if (summa === 0) virhe_('summa_nolla');
    var kategoria = etsi_('Kategoriat', k.kategoria, 1);
    if (!kategoria) virhe_('kategoria_poistettu', k.kategoria);
    kategoria = kategoria.arvot[0];
    var t = k.tankkaus ? tarkistaTankkaus_(k.tankkaus, kategoria, summa, a) : null;
    var v = valilehti_('Tapahtumat'), lista = lueTapahtumat_(v), vanha = null, tunnus = String(k.tunnus || '');
    var uusi = [0, kk, kategoria, summa, selite].concat(t ? [t.hinta, t.km || 0, t.taysi] : [0, 0, false]);

    if (k.alkup) {
      vanha = etsiTapahtuma_(lista, k.alkup);
      // Jos rivi on jo uuden mukainen, sama muutos tuli kahdesti, koska yhteys katkesi välissä.
      if (vanha && !samat_(vanha, k.alkup) && samat_(vanha, uusi)) return;
      if (!vanha || !samat_(vanha, k.alkup)) virhe_('muutettu_muualla');
      tunnus = vanha[8] || tunnus;
    } else if (tunnus && lista.some(function (x) { return x[8] === tunnus; })) {
      return; // Sama kirjaus ei mene kahdesti.
    }

    var rivi = vanha ? vanha[0] : Math.max(1, v.getLastRow()) + 1;
    if (rivi > MAKS.Tapahtumat) virhe_('taynna_lista', MAKS.Tapahtumat);
    if (t && t.km) lista.forEach(function (x) {
      if (!x[6] || x[0] === rivi) return;
      if (x[0] < rivi && t.km < x[6]) virhe_('km_pieni', x[6]);
      if (x[0] > rivi && t.km > x[6]) virhe_('km_suuri', x[6]);
    });

    var arvot = [kk, tekstina_(kategoria), summa, tekstina_(selite), tunnus];
    if (t) {
      luoTankkaussarakkeet_(v);
      arvot = arvot.concat([t.hinta, t.km, t.taysi ? SANAT[a.kieli || 'fi'].kylla : '']);
    } else if (vanha && vanha[5] && a.auto) {
      arvot = arvot.concat(['', '', '']);
    }
    if (rivi > v.getMaxRows()) v.insertRowsAfter(v.getMaxRows(), 200);
    v.getRange(rivi, 1, 1, arvot.length).setValues([arvot]);
  });
}

function poistaKirjaus(alkup) {
  return muuta_(function () {
    var v = valilehti_('Tapahtumat'), t = etsiTapahtuma_(lueTapahtumat_(v), alkup);
    if (!t && alkup[8]) return; // Poistettu jo.
    if (!t || !samat_(t, alkup)) virhe_('muutettu_muualla');
    v.deleteRow(t[0]);
  });
}

/** Sovelluksen kirjaus löytyy tunnuksella, vaikka rivit olisivat siirtyneet. Käsin tehty rivi löytyy rivinumerolla. */
function etsiTapahtuma_(lista, a) {
  return lista.filter(function (t) { return a[8] ? t[8] === a[8] : t[0] === a[0]; })[0] || null;
}
function samat_(x, y) { return [1, 2, 3, 4, 5, 6, 7].every(function (i) { return (x[i] || 0) === (y[i] || 0); }); }

/* ---------- Auto ---------- */

function tarkistaTankkaus_(t, kategoria, summa, a) {
  if (!a.auto || kategoria !== a.auto || summa < 0) virhe_('tankkaus_kategoria', a.auto || '');
  var hinta = lueHinta(t.hinta), teksti = String(t.km == null ? '' : t.km).trim(), km = teksti === '' ? '' : lueKm(teksti);
  if (hinta === null) virhe_('hinta_vaarin');
  if (km === null) virhe_('km_vaarin');
  return { hinta: hinta, km: km, taysi: !!t.taysi };
}

function onTankkausotsikko_(x) { return KIELET.some(function (k) { return SANAT[k].otsikot.Tankkaus[0] === String(x).trim(); }); }

/** Lisää tankkauksen sarakkeet F–H, jos niitä ei vielä ole. */
function luoTankkaussarakkeet_(v) {
  if (v.getMaxColumns() < 8) v.insertColumnsAfter(v.getMaxColumns(), 8 - v.getMaxColumns());
  if (onTankkausotsikko_(v.getRange(1, 6).getValue())) return;
  var n = Math.max(1, v.getLastRow());
  if (v.getRange(1, 6, n, 3).getValues().some(function (r) { return r.join('') !== ''; })) virhe_('sarakkeet_kaytossa');
  v.getRange(1, 6, 1, 3).setValues([SANAT[kieli_()].otsikot.Tankkaus]).setBackground('#1f4467').setFontColor('#ffffff').setFontWeight('bold');
  v.getRange(2, 6, v.getMaxRows() - 1, 1).setNumberFormat('0.000');
  v.getRange(2, 7, v.getMaxRows() - 1, 1).setNumberFormat('0');
  [110, 150, 120].forEach(function (l, i) { v.setColumnWidth(6 + i, l); });
}

/** Auton seuranta päälle (kategorian nimi) tai pois (tyhjä). */
function tallennaAuto(kategoria) { return muuta_(function () { asetaAuto_(kategoria); }); }

function asetaAuto_(kategoria) {
  var nimi = '';
  if (kategoria) {
    var k = etsi_('Kategoriat', kategoria, 2);
    if (!k) virhe_('kategoria_poistettu', kategoria);
    if ((perussana_('tyypit', k.arvot[1]) || 'Meno') !== 'Meno') virhe_('auto_meno');
    nimi = k.arvot[0];
    luoTankkaussarakkeet_(valilehti_('Tapahtumat'));
  }
  asetusrivi_(4, nimi);
}

function asetusrivi_(rivi, arvo) {
  valilehti_('Asetukset').getRange(rivi, 1, 1, 2).setValues([[SANAT[kieli_()].asetukset[rivi - 2], typeof arvo === 'string' ? tekstina_(arvo) : arvo]]);
}

/* ---------- Asetukset ---------- */

/** Ensimmäinen budjetti: { budjetit: { Ruoka: '350' }, tilit: { 'Käyttötili': '900' }, auto: 'Liikkuminen' }. Tyhjät jäävät ennalleen. */
function aloita(a) {
  return muuta_(function () {
    var budjetit = summat_('Kategoriat', a.budjetit), alut = summat_('Tilit', a.tilit);
    if (budjetit.some(function (b) { return b.summa < 0; })) virhe_('budjetti_miinus');
    var k = valilehti_('Kategoriat'), t = valilehti_('Tilit');
    budjetit.forEach(function (b) { k.getRange(b.rivi, 4, 1, 12).setValues([SANAT.fi.kuut.map(function () { return b.summa; })]); });
    alut.forEach(function (x) { t.getRange(x.rivi, 3).setValue(x.summa); });
    if (a.auto) asetaAuto_(a.auto);
  });
}

function summat_(taulu, arvot) {
  return Object.keys(arvot || {}).filter(function (n) { return String(arvot[n]).trim() !== ''; }).map(function (n) {
    var r = etsi_(taulu, n, 1);
    if (!r) virhe_('poistettu', n);
    return { rivi: r.rivi, summa: summa_(arvot[n], n) };
  });
}

function tallennaVuosi(vuosi) {
  return muuta_(function () {
    var v = Number(vuosi);
    if (!(v >= 2000 && v <= 2100) || v % 1) virhe_('vuosi_vaarin');
    asetusrivi_(2, v);
  });
}

/** Kirjoittaa rivin luetteloon ja palauttaa rivin numeron. */
function kirjoita_(taulu, vanha, nimi, arvot) {
  var v = valilehti_(taulu), rivi, samanniminen = etsi_(taulu, nimi, 1);
  if (vanha) {
    var oma = etsi_(taulu, vanha, 1);
    if (!oma) virhe_('poistettu', vanha);
    if (samanniminen && samanniminen.rivi !== oma.rivi) virhe_('nimi_kaytossa', nimi);
    rivi = oma.rivi;
  } else {
    if (samanniminen) virhe_('nimi_kaytossa', nimi);
    rivi = Math.max(1, v.getLastRow()) + 1;
    if (rivi > MAKS[taulu] + 1) virhe_('enintaan', MAKS[taulu]);
  }
  v.getRange(rivi, 1, 1, arvot.length).setValues([arvot]);
  return rivi;
}

/** Vaihtaa nimet sarakkeessa. Kartta: { vanha: uusi }. */
function vaihdaNimet_(taulu, sarake, kartta) {
  var v = valilehti_(taulu), n = v.getLastRow() - 1;
  if (n < 1) return;
  var alue = v.getRange(2, sarake, n, 1), muuttui = false;
  var arvot = alue.getValues().map(function (r) {
    var s = String(r[0]).trim(), uusi = Object.prototype.hasOwnProperty.call(kartta, s) ? kartta[s] : s;
    if (uusi !== s) muuttui = true;
    return [tekstina_(uusi)];
  });
  if (muuttui) alue.setValues(arvot);
}

function kartta_(vanha, uusi) { var k = {}; k[vanha] = uusi; return k; }

function tallennaKategoria(k) {
  return muuta_(function () {
    var nimi = nimi_(k.nimi), auto = asetukset_().auto;
    if (SANAT.fi.tyypit.indexOf(k.tyyppi) < 0) virhe_('tyyppi_puuttuu');
    if (k.vanha && k.vanha === auto && k.tyyppi !== 'Meno') virhe_('auto_kayttaa', auto);
    var budjetti = SANAT.fi.kuut.map(function (kk, i) {
      var x = (k.budjetti || [])[i], s = x === '' || x == null ? 0 : summa_(x, 'kk' + (i + 1));
      if (s < 0) virhe_('budjetti_miinus');
      return s;
    });
    kirjoita_('Kategoriat', k.vanha, nimi, [tekstina_(nimi), taulukkosana_('tyypit', k.tyyppi), k.nakyy !== false].concat(budjetti));
    if (k.vanha && k.vanha !== nimi) {
      vaihdaNimet_('Tapahtumat', 2, kartta_(k.vanha, nimi));
      if (k.vanha === auto) asetusrivi_(4, nimi);
    }
  });
}

function poistaKategoria(nimi) {
  return muuta_(function () {
    if (asetukset_().auto === nimi) virhe_('auto_kayttaa', nimi);
    var maara = lueTapahtumat_(valilehti_('Tapahtumat')).filter(function (t) { return t[2] === nimi; }).length;
    if (maara) virhe_('kategoriassa_kirjauksia', maara);
    poistaRivi_('Kategoriat', nimi);
  });
}

function tallennaTili(t) {
  return muuta_(function () {
    var nimi = nimi_(t.nimi);
    if (perussana_('mittarit', nimi)) virhe_('nimi_varattu', nimi);
    kirjoita_('Tilit', t.vanha, nimi, [tekstina_(nimi), taulukkosana_('tilityypit', t.velka ? 'Velka' : 'Vara'), t.alku === '' ? 0 : summa_(t.alku)]);
    if (t.vanha && t.vanha !== nimi) vaihdaNimet_('Tavoitteet', 2, kartta_(t.vanha, nimi));
  });
}

function poistaTili(nimi) {
  return muuta_(function () {
    var kaytossa = rivit_('Tavoitteet', 2).filter(function (r) { return String(r.arvot[1]).trim() === nimi; });
    if (kaytossa.length) virhe_('tavoite_seuraa', kaytossa[0].arvot[0]);
    poistaRivi_('Tilit', nimi);
  });
}

function tallennaTavoite(t) {
  return muuta_(function () {
    var nimi = nimi_(t.nimi), summa = summa_(t.summa), paiva = '';
    if (summa <= 0) virhe_('tavoite_nolla');
    if (SANAT.fi.mittarit.indexOf(t.mittari) < 0 && !etsi_('Tilit', t.mittari, 1)) virhe_('mittari_puuttuu');
    if (t.paiva) {
      var p = String(t.paiva).split('-').map(Number);
      paiva = new Date(p[0], p[1] - 1, p[2], 12);
      if (isNaN(paiva)) virhe_('paiva_vaarin');
    }
    kirjoita_('Tavoitteet', t.vanha, nimi, [tekstina_(nimi), tekstina_(taulukkosana_('mittarit', t.mittari)), summa, paiva]);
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
    if (['Kategoriat', 'Tilit', 'Tavoitteet'].indexOf(taulu) < 0) return;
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
    var kk = kuukausi_(s.kuukausi), edellinen = {};
    var uudet = Object.keys(s.saldot).map(function (nimi) {
      var x = s.saldot[nimi], r = etsi_('Tilit', nimi, 15);
      if (!r) virhe_('poistettu', nimi);
      edellinen[nimi] = r.arvot[2 + kk];
      return [r.rivi, x === '' || x == null ? '' : summa_(x, nimi)];
    });
    var v = valilehti_('Tilit');
    uudet.forEach(function (u) { v.getRange(u[0], 3 + kk).setValue(u[1]); });
    return { kuukausi: kk, edellinen: edellinen };
  });
}

/* ---------- Uusi vuosi ---------- */

/** Siirtää vuoden omille välilehdilleen ja aloittaa seuraavan. Budjetti, kategoriat ja tavoitteet jatkuvat. */
function uusiVuosi(nykyinen) {
  return muuta_(function () {
    var a = asetukset_(), kirja = SpreadsheetApp.getActiveSpreadsheet();
    if (Number(nykyinen) !== a.vuosi) return; // Vaihdettu jo.
    var omat = ['Tapahtumat', 'Tilit', 'Yhteenveto'].filter(function (n) { return n !== 'Yhteenveto' || etsiValilehti_(n); })
      .map(function (n) { var v = valilehti_(n); return { avain: n, v: v, nimi: v.getName() + ' ' + a.vuosi }; });
    omat.forEach(function (o) { if (kirja.getSheetByName(o.nimi)) virhe_('arkisto_on', o.nimi); });
    SpreadsheetApp.flush();
    omat.forEach(function (o) {
      var kopio = o.v.copyTo(kirja).setName(o.nimi);
      if (o.avain === 'Yhteenveto') {
        var arvot = o.v.getRange(1, 1, 67, 14).getValues().map(function (r) { r[0] = tekstina_(String(r[0])); return r; });
        kopio.getRange(1, 1, 67, 14).setValues(arvot);
      }
    });

    var tilit = omat[1].v;
    rivit_('Tilit', 15).forEach(function (r) {
      var saldo = r.arvot.slice(2).filter(function (x) { return x !== ''; }).pop();
      tilit.getRange(r.rivi, 3, 1, 13).setValues([[luku_(saldo)].concat(SANAT.fi.kuut.map(function () { return ''; }))]);
    });

    var euroa = 0, litraa = 0, v = omat[0].v;
    lueTapahtumat_(v).forEach(function (t) { if (t[5] > 0 && t[3] > 0) { euroa += t[3]; litraa += t[3] / t[5]; } });
    asetusrivi_(5, litraa ? a.vuosi : '');
    asetusrivi_(6, litraa ? Math.round(euroa / litraa * 1000) / 1000 : '');
    if (v.getLastRow() > 1) v.getRange(2, 1, v.getLastRow() - 1, Math.min(8, v.getMaxColumns())).clearContent();
    asetusrivi_(2, a.vuosi + 1);
  });
}

/* ---------- Kieli ---------- */

/** Vaihtaa sovelluksen ja taulukon kielen. Omat nimet säilyvät, mutta valmiina tulleet nimet käännetään. */
function tallennaKieli(uusi) {
  return muuta_(function () {
    if (KIELET.indexOf(uusi) < 0) virhe_('kieli_puuttuu');
    var vanha = kieli_(), s = SANAT[uusi], kirja = SpreadsheetApp.getActiveSpreadsheet(), v = {};
    Object.keys(s.valilehdet).forEach(function (n) { v[n] = etsiValilehti_(n, vanha); });
    var auto = asetukset_().auto, kategoriat = {}, tilit = {};
    var kaanna = function (taulu, kartta) {
      var omat = rivit_(taulu, 1).map(function (r) { return r.arvot[0]; }), laji = taulu.toLowerCase();
      SANAT[vanha][laji].forEach(function (n, i) { if (omat.indexOf(n) >= 0 && omat.indexOf(s[laji][i]) < 0) kartta[n] = s[laji][i]; });
      vaihdaNimet_(taulu, 1, kartta);
    };
    kaanna('Kategoriat', kategoriat); kaanna('Tilit', tilit);
    vaihdaNimet_('Tapahtumat', 2, kategoriat);
    var sanasto = function (laji, kartta) {
      KIELET.forEach(function (k) { SANAT[k][laji].forEach(function (x, i) { kartta[x] = s[laji][i]; }); });
      return kartta;
    };
    vaihdaNimet_('Tavoitteet', 2, sanasto('mittarit', tilit));
    ['Kategoriat', 'Tilit'].forEach(function (taulu) {
      tyyppivalikko_(v[taulu], null);
      vaihdaNimet_(taulu, 2, sanasto(taulu === 'Tilit' ? 'tilityypit' : 'tyypit', {}));
    });

    asetusrivi_(3, uusi);
    muistissa.kieli = uusi;
    kirja.setSpreadsheetLocale(LOKAALIT[uusi]);
    Object.keys(v).forEach(function (n) { if (v[n] && !kirja.getSheetByName(s.valilehdet[n])) v[n].setName(s.valilehdet[n]); });
    ['Kategoriat', 'Tilit'].forEach(function (n) { tyyppivalikko_(v[n], s[n === 'Tilit' ? 'tilityypit' : 'tyypit']); });
    ['Asetukset', 'Tapahtumat', 'Tavoitteet'].forEach(function (n) { v[n].getRange(1, 1, 1, s.otsikot[n].length).setValues([s.otsikot[n]]); });
    ['Kategoriat', 'Tilit'].forEach(function (n) { v[n].getRange(1, 1, 1, 15).setValues([s.otsikot[n].concat(s.kuut)]); });
    if (v.Tapahtumat.getMaxColumns() >= 8 && onTankkausotsikko_(v.Tapahtumat.getRange(1, 6).getValue())) v.Tapahtumat.getRange(1, 6, 1, 3).setValues([s.otsikot.Tankkaus]);
    v.Asetukset.getRange(2, 1, s.asetukset.length, 1).setValues(s.asetukset.map(function (x) { return [x]; }));
    if (auto && kategoriat[auto]) asetusrivi_(4, kategoriat[auto]);
    if (v.Yhteenveto) kirjoitaYhteenveto_(v.Yhteenveto, s);
  });
}

function tyyppivalikko_(v, sanat) {
  v.getRange(2, 2, v.getMaxRows() - 1, 1).setDataValidation(sanat ? SpreadsheetApp.newDataValidation().requireValueInList(sanat, true).build() : null);
}

/* ---------- Taulukon luonti ---------- */

/** Luo välilehdet ja esimerkkikategoriat. Ei koske välilehtiin, jotka ovat jo olemassa. */
function luoPohja() {
  var kirja = SpreadsheetApp.getActiveSpreadsheet(), s = SANAT.fi;
  kirja.setSpreadsheetLocale(LOKAALIT.fi);
  kirja.setSpreadsheetTimeZone('Europe/Helsinki');
  var euro = '#,##0.00 "€"', ensimmainen = kirja.getSheets()[0];

  var luo = function (avain, otsikot, leveydet) {
    if (etsiValilehti_(avain)) return null;
    var v = kirja.insertSheet(s.valilehdet[avain], kirja.getSheets().length);
    muistissa.valilehdet[s.valilehdet[avain]] = v;
    if (otsikot.length) v.getRange(1, 1, 1, otsikot.length).setValues([otsikot]).setBackground('#1f4467').setFontColor('#ffffff').setFontWeight('bold');
    v.setFrozenRows(1);
    leveydet.forEach(function (l, i) { v.setColumnWidth(i + 1, l); });
    return v;
  };
  var leveys = function (l) { return s.kuut.map(function () { return l; }); };

  var ohje = luo('Aloita', [], []);
  if (ohje) kirjoitaOhje_(ohje);

  var asetukset = luo('Asetukset', s.otsikot.Asetukset, [320, 160]);
  if (asetukset) asetukset.getRange(2, 1, 5, 2).setValues(s.asetukset.map(function (n, i) { return [n, i ? '' : vuosiAlussa_()]; }));

  var kategoriat = luo('Kategoriat', s.otsikot.Kategoriat.concat(s.kuut), [200, 90, 70].concat(leveys(90)));
  if (kategoriat) {
    kategoriat.getRange(2, 1, s.kategoriat.length, 15).setValues(s.kategoriat.map(function (n, i) {
      return [n, i < 6 ? 'Meno' : i < 8 ? 'Tulo' : 'Säästö', true].concat(s.kuut.map(function () { return 0; }));
    }));
    kategoriat.getRange(2, 4, MAKS.Kategoriat, 12).setNumberFormat(euro);
    tyyppivalikko_(kategoriat, s.tyypit);
    kategoriat.setFrozenColumns(1);
  }

  var tapahtumat = luo('Tapahtumat', s.otsikot.Tapahtumat, [90, 200, 110, 320, 60]);
  if (tapahtumat) {
    tapahtumat.getRange(2, 3, tapahtumat.getMaxRows() - 1, 1).setNumberFormat(euro);
    tapahtumat.getRange(2, 2, tapahtumat.getMaxRows() - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(valilehti_('Kategoriat').getRange(2, 1, MAKS.Kategoriat, 1), true).setAllowInvalid(true).build());
    tapahtumat.hideColumns(5);
  }

  var tilit = luo('Tilit', s.otsikot.Tilit.concat(s.kuut), [200, 90, 110].concat(leveys(100)));
  if (tilit) {
    tilit.getRange(2, 1, 2, 3).setValues(s.tilit.map(function (n) { return [n, 'Vara', 0]; }));
    tilit.getRange(2, 3, MAKS.Tilit, 13).setNumberFormat(euro);
    tyyppivalikko_(tilit, s.tilityypit);
    tilit.setFrozenColumns(1);
  }

  var tavoitteet = luo('Tavoitteet', s.otsikot.Tavoitteet, [220, 200, 120, 120]);
  if (tavoitteet) {
    tavoitteet.getRange(2, 3, MAKS.Tavoitteet, 1).setNumberFormat('#,##0.00');
    tavoitteet.getRange(2, 4, MAKS.Tavoitteet, 1).setNumberFormat('d.m.yyyy');
  }

  var yhteenveto = luo('Yhteenveto', [], [200].concat(leveys(95), [110]));
  if (yhteenveto) {
    kirjoitaYhteenveto_(yhteenveto, s);
    yhteenveto.setFrozenColumns(1);
  }

  var omat = KIELET.reduce(function (l, k) { return l.concat(Object.keys(SANAT[k].valilehdet).map(function (n) { return SANAT[k].valilehdet[n]; })); }, []);
  if (omat.indexOf(ensimmainen.getName()) < 0 && ensimmainen.getLastRow() === 0) kirja.deleteSheet(ensimmainen);
  kirja.setActiveSheet(etsiValilehti_('Aloita'));
}

/** Käyttöönotto-ohje neljällä kielellä, koska kieli valitaan vasta sovelluksessa. */
function kirjoitaOhje_(v) {
  var rivit = [], otsikot = [], alut = { en: 'In English: row ', sv: 'På svenska: rad ', fr: 'En français : ligne ' };
  KIELET.forEach(function (k) {
    if (rivit.length) rivit.push('');
    otsikot.push(rivit.length + 1);
    rivit = rivit.concat(SANAT[k].ohje);
    if (k === 'fi') rivit.splice(1, 0, '');
  });
  rivit[1] = ['en', 'sv', 'fr'].map(function (k, i) { return alut[k] + otsikot[i + 1]; }).join('. ') + '.';
  v.clear();
  v.setColumnWidth(1, 760);
  v.getRange(1, 1, rivit.length, 1).setValues(rivit.map(function (r) { return [r]; })).setWrap(true).setVerticalAlignment('top');
  otsikot.forEach(function (r) { v.getRange(r, 1).setBackground('#1f4467').setFontColor('#ffffff').setFontWeight('bold'); });
}

/** Toteutuneet luvut kaavoilla. Sovellus ei lue tätä välilehteä. */
function kirjoitaYhteenveto_(v, s) {
  var euro = '#,##0.00 "€"', o = s.otsikot.Yhteenveto, k = "'" + s.valilehdet.Kategoriat + "'!", t = "'" + s.valilehdet.Tapahtumat + "'!";
  var sarake = function (i) { return String.fromCharCode(66 + i); };
  var tyypeittain = function (i) { return s.kuut.map(function (x, m) { return '=SUMIF(INDIRECT("' + k + 'B2:B61");"' + s.tyypit[i] + '";' + sarake(m) + '8:' + sarake(m) + '67)'; }); };
  var kaavat = [
    [o[1]].concat(tyypeittain(1)), [o[2]].concat(tyypeittain(0)),
    [o[3]].concat(s.kuut.map(function (x, m) { return '=' + sarake(m) + '2-' + sarake(m) + '3'; })), [o[4]].concat(tyypeittain(2))
  ];
  kaavat.forEach(function (r, i) { r.push('=SUM(B' + (i + 2) + ':M' + (i + 2) + ')'); });
  var rivikaavat = [];
  for (var n = 0; n < MAKS.Kategoriat; n++) {
    var rivi = n + 8, nimi = 'INDIRECT("' + k + 'A' + (n + 2) + '")';
    rivikaavat.push(['=IF(' + nimi + '="";"";' + nimi + ')'].concat(
      s.kuut.map(function (x, m) { return '=IF($A' + rivi + '="";"";SUMIFS(' + t + '$C:$C;' + t + '$A:$A;' + (m + 1) + ';' + t + '$B:$B;$A' + rivi + '))'; }),
      ['=IF($A' + rivi + '="";"";SUM(B' + rivi + ':M' + rivi + '))']));
  }
  v.getRange(1, 1, 1, 14).setValues([[o[0]].concat(s.kuut, [o[6]])]).setBackground('#1f4467').setFontColor('#ffffff').setFontWeight('bold');
  v.getRange(2, 1, 4, 14).setValues(kaavat);
  v.getRange(7, 1, 1, 14).setValues([[o[5]].concat(s.kuut, [o[6]])]).setBackground('#dde6f2').setFontWeight('bold');
  v.getRange(8, 1, MAKS.Kategoriat, 14).setValues(rivikaavat);
  v.getRange(2, 2, 66, 13).setNumberFormat(euro);
  v.getRange(4, 1, 1, 14).setFontWeight('bold');
}

/** Joulukuussa aloitettaessa budjetti tehdään yleensä jo seuraavalle vuodelle. */
function vuosiAlussa_() {
  var d = nyt_();
  return d.vuosi + (d.kuukausi === 12 ? 1 : 0);
}
