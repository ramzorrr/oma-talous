// Uses the demo pages in a phone-sized browser. Run with: npm run test:ui

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { after, afterEach, before, beforeEach, describe, it } = require('node:test');
const { chromium } = require('playwright');

const url = (file) => pathToFileURL(path.join(__dirname, '../dist', file)).href;

let browser, context, page, errors;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH }); });
after(() => browser.close());

async function start(locale = 'fi-FI') {
  context = await browser.newContext({
    viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, locale, permissions: ['clipboard-read', 'clipboard-write'],
  });
  // Fonts and Gemini are outside this app, so the tests never contact them.
  await context.route(/^https?:/, (route) => route.fulfill({ body: '' }));
  page = await context.newPage();
  page.setDefaultTimeout(8000);
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
}
beforeEach(() => start());
afterEach(async () => { await context.close(); assert.deepEqual(errors, []); });

const open = (view) => page.click(`[data-n=${view}]`);
const message = (text) => page.locator('#viesti', { hasText: text }).waitFor();
const settings = () => page.locator('#n-asetukset');

async function save(amount, category, description = '') {
  await page.fill('#summa', amount);
  await page.locator('#kategoriat button', { hasText: category }).click();
  await page.fill('#selite', description);
  await page.click('#tallenna');
  await message('Tallennettu');
}

describe('a new user', () => {
  beforeEach(() => page.goto(url('empty.html')));
  const skip = () => page.locator('#n-alku button', { hasText: 'Ohita' }).click();

  it('makes the first budget from a few numbers', async () => {
    const field = (name) => page.locator('#n-alku label', { hasText: name }).locator('input');
    await field('Palkka').fill('2 100');
    await field('Asuminen').fill('800');
    await field('Ruoka').fill('1500');
    assert.match(await page.innerText('#n-alku .laskelma'), /Menot ovat 200,00/);
    await field('Ruoka').fill('350');
    await field('Säästäminen').fill('200');
    assert.match(await page.innerText('#n-alku .laskelma'), /Jää yli 950,00.*säästöön 200,00/);
    await field('Käyttötili').fill('900');
    await page.check('#n-alku .ruutu input');
    await page.locator('#n-alku .iso').click();
    await message('Budjetti on valmis');
    assert.ok(await page.isVisible('nav [data-n=auto]'));
    await page.locator('#kategoriat button', { hasText: 'Ruoka' }).click();
    assert.match(await page.innerText('#budjetti'), /Jäljellä 350,00/);
    await open('varat');
    assert.match(await page.innerText('.netto'), /900,00/);
  });

  it('keeps the numbers when one of them is wrong', async () => {
    const field = page.locator('#n-alku input').first();
    await field.fill('abc');
    await page.locator('#n-alku .iso').click();
    await page.locator('#n-alku .virhe', { hasText: 'Palkka' }).waitFor();
    assert.equal(await field.inputValue(), 'abc');
  });

  it('can skip the budget and make it later', async () => {
    await skip();
    assert.ok(await page.isVisible('#alku'));
    await page.click('#alkuun');
    assert.equal(await page.innerText('h1'), 'Tervetuloa');
    await skip();
    await save('12,50', 'Ruoka');
    assert.ok(!(await page.isVisible('#alku')));
  });

  it('has no car view until tracking is turned on', async () => {
    await skip();
    assert.ok(!(await page.isVisible('nav [data-n=auto]')));
    await open('asetukset');
    await page.locator('#n-asetukset label', { hasText: 'Seuraan tankkauksia' }).click();
    await page.locator('#n-asetukset form', { hasText: 'Seuraan tankkauksia' }).locator('.iso').click();
    await settings().locator('.viesti', { hasText: 'päällä' }).waitFor();
    await open('auto');
    assert.equal(await page.innerText('h1'), 'Auto 2027');
  });

  it('renames a category and sees it when adding an entry', async () => {
    await skip();
    await open('asetukset');
    await settings().locator('.rivi', { hasText: 'Ostokset' }).click();
    const form = settings().locator('.editori').first();
    await form.locator('input').first().fill('Lemmikit');
    await form.locator('input[inputmode]').first().fill('45,50');
    await form.locator('.iso').click();
    await settings().locator('.viesti', { hasText: 'tallennettu' }).waitFor();
    await open('kirjaa');
    await page.fill('#summa', '12,50');
    await page.locator('#kategoriat button', { hasText: 'Lemmikit' }).click();
    assert.match(await page.innerText('#budjetti'), /Jäljellä 33,00/);
  });

  it('keeps the typed name when saving fails', async () => {
    await skip();
    await open('asetukset');
    await settings().locator('.rivi', { hasText: 'Laskut' }).click();
    const form = settings().locator('.editori').first();
    await form.locator('input').first().fill('Ruoka');
    await form.locator('.iso').click();
    assert.match(await form.locator('.virhe').innerText(), /jo käytössä/);
    assert.equal(await form.locator('input').first().inputValue(), 'Ruoka');
  });

  it('changes and deletes an entry', async () => {
    await skip();
    await save('12,50', 'Ruoka', 'lidl');
    await page.locator('#lista .rivi').first().click();
    assert.equal(await page.inputValue('#summa'), '12,50');
    await page.fill('#summa', '20');
    await page.click('#tallenna');
    await message('Muutettu');
    assert.match(await page.innerText('#lista'), /20,00/);
    await page.locator('#lista .rivi').first().click();
    await page.click('#m-poista button');
    await page.click('#m-poista button');
    await message('poistettu');
    assert.match(await page.innerText('#lista'), /Ensimmäinen kirjauksesi/);
  });
});

describe('with sample data', () => {
  beforeEach(() => page.goto(url('index.html')));

  it('compares the month with the budget', async () => {
    await open('kuukausi');
    const row = page.locator('#n-kuukausi li', { hasText: 'Ruoka' });
    assert.match(await row.innerText(), /88,40.*Budjetti 350,00.*Jäljellä 261,60/s);
  });

  it('saves month-end balances and undoes them', async () => {
    await open('varat');
    const before = await page.innerText('.netto');
    await page.click('#avaaSaldot');
    await page.locator('#s-kentat input').first().fill('9 999');
    await page.click('#s-tallenna');
    await page.locator('#s-viesti', { hasText: 'tallennettu' }).waitFor();
    assert.notEqual(await page.innerText('.netto'), before);
    await page.click('#s-kumoa');
    await page.locator('#s-viesti', { hasText: 'kumottu' }).waitFor();
    assert.equal(await page.innerText('.netto'), before);
  });

  it('adds own numbers to the Gemini question only when asked', async () => {
    const ask = async (question) => {
      await page.fill('#g-kysymys', question);
      await Promise.all([context.waitForEvent('page'), page.click('#gemini .iso')]);
      await page.bringToFront();
      return page.evaluate(() => navigator.clipboard.readText());
    };
    await page.click('#kysy summary');
    assert.doesNotMatch(await ask('Kaveri maksoi lounaan'), /\d/);
    await page.check('#g-luvut');
    assert.match(await ask('Mistä voisin säästää?'), /Ruoka \(meno\)\. Budjetti: 350,00 joka kuukausi/);
  });

  it('records a fill-up and shows the consumption', async () => {
    await open('auto');
    await page.locator('#n-auto .iso').click();
    await page.fill('#summa', '60');
    assert.equal(await page.innerText('#tallenna'), 'Kirjoita litrahinta');
    await page.fill('#t-hinta', '1,699');
    await page.fill('#t-km', '50000');
    assert.equal(await page.innerText('#tallenna'), 'Tarkista mittarilukema');
    await page.fill('#t-km', '50700,4');
    await page.check('#t-taysi');
    const result = await page.innerText('#t-tulos');
    assert.match(result, /halvempi kuin keskihintasi/);
    assert.match(result, /35,31 litraa/);
    assert.match(result, /580 km/);
    await page.click('#tallenna');
    await message('Keskikulutus 5,9');
    await open('auto');
    const row = page.locator('#n-auto .lista li').first();
    assert.match(await row.innerText(), /1,699\s€\/l.*60,00.*50\s700 km, täyteen.*6,1 l\/100 km/s);
    await row.locator('button').click();
    assert.equal(await page.inputValue('#t-km'), '50700');
    assert.equal(await page.inputValue('#selite'), '');
    await page.fill('#t-hinta', '1,799');
    await page.click('#tallenna');
    await message('Muutettu');
  });

  it('shows an entry at once and saves it when the connection returns', async () => {
    await context.setOffline(true);
    await page.fill('#summa', '9,90');
    await page.locator('#kategoriat button', { hasText: 'Ruoka' }).click();
    await page.click('#tallenna');
    const row = page.locator('#lista li').first();
    assert.match(await row.innerText(), /Ruoka.*9,90.*Ei yhteyttä/s);
    assert.ok((await page.evaluate(() => JSON.stringify({ ...localStorage }))).includes('9.9'));
    await context.setOffline(false);
    await message('Tallennettu');
    assert.doesNotMatch(await row.innerText(), /yhteyttä/);
  });

  it('lets the user fix an entry that the spreadsheet refuses', async () => {
    await page.evaluate(() => {
      const run = window.google.script.run;
      let failed = false;
      window.google.script.run = new Proxy(run, { get: (target, name) => (name !== 'withSuccessHandler' ? target[name] : (ok) => ({
        withFailureHandler: (fail) => new Proxy({}, { get: (_, fn) => (...args) => {
          if (fn === 'tallenna' && !failed) { failed = true; setTimeout(() => fail(new Error('#kategoria_poistettu|Ruoka')), 50); return; }
          target.withSuccessHandler(ok).withFailureHandler(fail)[fn](...args);
        } }),
      })) });
    });
    await page.fill('#summa', '9,90');
    await page.locator('#kategoriat button', { hasText: 'Ruoka' }).click();
    await page.fill('#selite', 'leipä');
    await page.click('#tallenna');
    await page.locator('#lista li', { hasText: 'ei enää ole' }).locator('button', { hasText: 'Korjaa' }).click();
    assert.deepEqual([await page.inputValue('#summa'), await page.inputValue('#selite')], ['9,90', 'leipä']);
    await page.locator('#kategoriat button', { hasText: 'Ostokset' }).click();
    await page.click('#tallenna');
    await message('Tallennettu: Ostokset');
  });

  it('offers the entries that repeat every month', async () => {
    const list = page.locator('#toistuvat');
    assert.deepEqual(await list.locator('li b:first-child').allInnerTexts(), ['Palkka', 'Laskut', 'Rahastot']);
    await list.locator('li', { hasText: 'Laskut' }).click();
    assert.deepEqual([await page.inputValue('#summa'), await page.inputValue('#selite')], ['19,90', 'puhelin']);
    await page.click('#tallenna');
    await message('Tallennettu: Laskut');
    await list.locator('.lisaa').click();
    assert.match(await list.locator('.lisaa').innerText(), /uudelleen/);
    await list.locator('.lisaa').click();
    await message('Tallennettu: Rahastot');
    assert.equal(await list.innerText(), '');
  });

  it('starts a new year and keeps the budget', async () => {
    assert.ok(!(await page.isVisible('#vuosiosa + form')));
    await page.evaluate(() => { palvelin.nyt = { vuosi: 2028, kuukausi: 1 }; nayta(); });
    await page.locator('#ilmoitus button').click();
    const button = page.locator('#vuosiosa + form .iso');
    await button.click();
    await button.click();
    await settings().locator('.viesti', { hasText: 'Vuosi 2028 on alkanut' }).waitFor();
    await open('kuukausi');
    assert.match(await page.innerText('#n-kuukausi'), /Menot\s+0,00/);
    assert.match(await page.innerText('#n-kuukausi'), /Budjetti 350,00/);
    await open('auto');
    assert.match(await page.innerText('#n-auto'), /Keskihinta 2027/);
  });

  for (const [language, words] of Object.entries({ en: ['Settings', 'Add', /Expense/, 'Food'], sv: ['Inställningar', 'Lägg till', /Utgift/, 'Mat'], fr: ['Réglages', 'Ajouter', /Dépense/, 'Alimentation'] })) {
    it(`speaks ${language} and fits small screens`, async () => {
      await open('asetukset');
      await page.locator('#n-asetukset select').last().selectOption(language);
      await page.locator('h1', { hasText: words[0] }).waitFor();
      assert.match(await page.innerText('#n-asetukset'), words[2]);
      assert.equal(await page.innerText('nav [data-n=kirjaa]'), words[1]);
      assert.equal(await page.evaluate(() => document.documentElement.lang), language);
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 700 });
        for (const view of ['kirjaa', 'kuukausi', 'vuosi', 'auto', 'varat', 'asetukset']) {
          await open(view);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, `${view} ${width}`);
          const text = await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('[placeholder],[aria-label]')].map((e) => `${e.placeholder || ''} ${e.getAttribute('aria-label') || ''}`).join(' '));
          assert.doesNotMatch(text, /undefined|\{\d\}|Meno|Tulo|Säästö|Kuukausi|Budjetti|Jäljellä|Tallenna|kulutus|Nettovarallisuus|Asetukset/, `${view} ${width}`);
        }
      }
      await open('kirjaa');
      await page.fill('#summa', '12.50');
      await page.locator('#kategoriat button', { hasText: words[3] }).click();
      await page.click('#tallenna');
      await page.locator('#lista li', { hasText: words[3] }).first().waitFor();
      await page.reload();
    });
  }

  for (const width of [320, 390]) {
    it(`fits a ${width} px wide screen`, async () => {
      await page.setViewportSize({ width, height: 700 });
      for (const view of ['kirjaa', 'kuukausi', 'vuosi', 'auto', 'varat', 'asetukset']) {
        await open(view);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, view);
      }
      await open('kirjaa');
      await page.locator('#kategoriat button', { hasText: 'Auto' }).click();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, 'fuel');
    });
  }
});

describe('the language of the phone', () => {
  for (const [locale, title, category] of [['sv-FI', 'Välkommen', 'Mat'], ['fr-FR', 'Bienvenue', 'Alimentation'], ['de-DE', 'Welcome', 'Food'], ['fi-FI', 'Tervetuloa', 'Ruoka']]) {
    it(`is used from the first start (${locale})`, async () => {
      await context.close();
      await start(locale);
      await page.goto(url('empty.html'));
      await page.locator('#n-alku label', { hasText: category }).first().waitFor();
      assert.equal(await page.innerText('h1'), title);
    });
  }

  it('is also used when the first start was interrupted', async () => {
    await context.close();
    await start('en-GB');
    await page.route('**/empty.html', async (route) => {
      const html = require('node:fs').readFileSync(path.join(__dirname, '../dist/empty.html'), 'utf8');
      await route.fulfill({ body: html.replace('var palvelin = demoData()', 'var palvelin = Object.assign(demoData(), { vanha: true })'), contentType: 'text/html' });
    });
    await page.goto(url('empty.html'));
    await page.locator('#n-alku label', { hasText: 'Food' }).waitFor();
  });
});
