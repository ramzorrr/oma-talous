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

beforeEach(async () => {
  context = await browser.newContext({
    viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, locale: 'fi-FI', permissions: ['clipboard-read', 'clipboard-write'],
  });
  // Fonts and Gemini are outside this app, so the tests never contact them.
  await context.route(/^https?:/, (route) => route.fulfill({ body: '' }));
  page = await context.newPage();
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
});
afterEach(async () => { await context.close(); assert.deepEqual(errors, []); });

const open = (view) => page.click(`nav [data-n=${view}]`);
const settings = () => page.locator('#n-asetukset');

async function save(amount, category, description = '') {
  await page.fill('#summa', amount);
  await page.locator('#kategoriat button', { hasText: category }).click();
  await page.fill('#selite', description);
  await page.click('#tallenna');
  await page.locator('#viesti', { hasText: 'Tallennettu' }).waitFor();
}

describe('a new user', () => {
  beforeEach(() => page.goto(url('empty.html')));

  it('is guided to the settings until there is something to show', async () => {
    assert.ok(await page.isVisible('#alku'));
    await page.click('#alkuun');
    assert.equal(await page.innerText('h1'), 'Asetukset');
    await open('kirjaa');
    await save('12,50', 'Ruoka');
    assert.ok(!(await page.isVisible('#alku')));
  });

  it('renames a category and sees it when adding an entry', async () => {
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
    await open('asetukset');
    await settings().locator('.rivi', { hasText: 'Laskut' }).click();
    const form = settings().locator('.editori').first();
    await form.locator('input').first().fill('Ruoka');
    await form.locator('.iso').click();
    assert.match(await form.locator('.virhe').innerText(), /jo käytössä/);
    assert.equal(await form.locator('input').first().inputValue(), 'Ruoka');
  });

  it('changes and deletes an entry', async () => {
    await save('12,50', 'Ruoka', 'lidl');
    await page.locator('#lista .rivi').first().click();
    assert.equal(await page.inputValue('#summa'), '12,50');
    await page.fill('#summa', '20');
    await page.click('#tallenna');
    await page.locator('#viesti', { hasText: 'Muutettu' }).waitFor();
    assert.match(await page.innerText('#lista'), /20,00/);
    await page.locator('#lista .rivi').first().click();
    await page.click('#m-poista button');
    await page.click('#m-poista button');
    await page.locator('#viesti', { hasText: 'poistettu' }).waitFor();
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

  for (const width of [320, 390]) {
    it(`fits a ${width} px wide screen`, async () => {
      await page.setViewportSize({ width, height: 700 });
      for (const view of ['kirjaa', 'kuukausi', 'vuosi', 'varat', 'asetukset']) {
        await open(view);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, view);
      }
    });
  }
});
