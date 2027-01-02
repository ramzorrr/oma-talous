# oma-talous

A personal budget app for the phone. The data stays in the user's own Google Sheet, and the app itself
runs on Google Apps Script. There is no server to pay for, and a free Google account is enough.

The app speaks Finnish, English, Swedish and French. "Oma talous" is Finnish for "my finances", and the names
in the code are in Finnish too. [Ohjeet suomeksi](#suomeksi)

![Four views of the app: recording a fill-up, the month against the budget, fuel price and consumption, and net worth with goals](docs/screenshots.png)

The numbers in the pictures are invented.

## What it does

| View | What it is for |
| --- | --- |
| Add | Add, change or delete an entry. Shows how much of the budget is left before saving, and offers the entries that repeat every month |
| Month | The month against the budget, by category, with the entries behind each sum |
| Year | Income, spending and savings rate for the year, month by month |
| Car | Fuel price, consumption and the cost of 100 km. Can be turned off |
| Balances | Account balances, net worth with a forecast from the budget, and savings goals |
| Settings | Categories, accounts, budgets, goals, car tracking, language and the change of year |

On the first start the app asks for the monthly income and expenses and makes a budget from them.

## Try the demo

The demo runs the real code in your browser with invented data. It needs only
[Node.js](https://nodejs.org) 22 or newer, not a Google account:

```bash
node demo/build.js
```

Then open `dist/index.html`. `dist/empty.html` shows what a new user sees.

## Take it into use

1. Create an empty Google Sheet and open **Extensions > Apps Script**.
2. Replace the contents of `Code.gs` with [src/Code.gs](src/Code.gs). Add an HTML file called `Index` and
   paste [src/Index.html](src/Index.html) into it. Save both.
3. Choose **Deploy > New deployment > Web app**. Run it as yourself and give access only to yourself.
4. Allow access when Google asks. Google warns that the app is not verified, because you made it yourself.
   The permission covers only this one spreadsheet.
5. Open the link on your phone and add it to the home screen.

The app creates the sheets it needs the first time it opens. The first sheet has the same instructions in all
four languages.

## How it works

```mermaid
flowchart LR
    P[Phone<br>src/Index.html] -- google.script.run --> C[Apps Script<br>src/Code.gs]
    C --> S[(The user's own<br>Google Sheet)]
    P -. question copied by the user .-> G[Gemini]
```

The app opens with the data from the last visit and reads the sheet in the background. Entries appear at once
and are saved one by one in the background, also later if there is no connection. Every change returns the fresh
contents of the sheet, and all sums are calculated on the phone. The sheet can also be edited by hand.

A few details that are easy to get wrong:

- **Sheets rewrites text.** The description `10/12` becomes a date and `=SUM(A1)` a formula. The app marks
  such values as text before saving.
- **A bad connection must not double an expense.** Each entry carries an id, so an entry that is sent again
  is saved only once.
- **Rows move.** The app finds an entry by its id, and checks that the row still holds what the user saw. If
  not, it refuses and loads the data again.
- **The tank is never empty.** Exact consumption is counted from one full tank to the next. Before that the app
  shows an estimate that counts half of the first and the last fill-up, and only after 500 km.
- **Languages also live in the sheet.** Changing the language renames the sheets, headings, types and the
  categories that came with the app, and rewrites the summary formulas. Names the user has chosen stay.
- **Names are used in many places.** Renaming a category also changes its entries, and renaming an account
  changes the goals that follow it. A category that has entries can be hidden but not deleted.
- **Amounts are typed in many ways.** `1 094,30`, `1.094,30 €` and `12.50` all work. `12,345` is rejected
  instead of guessed.
- **Formulas depend on the language of the sheet.** The Finnish setting needs semicolons between arguments.

### Why Gemini is not built in

The app can help the user ask Gemini how to record something. It copies the question and opens Gemini, and
the user pastes it there. Google's terms do not allow the free Gemini API in apps offered to users in the
European Economic Area, and a copied question also needs no API key. The question includes only category
names, unless the user chooses to add their own numbers.

## Development

```bash
npm install
npm test                          # src/Code.gs against an in-memory workbook
npx playwright install chromium
npm run test:ui                   # the demo in a phone-sized browser
```

`demo/sheets-mock.js` replaces the parts of Google Sheets that the app uses, including the way Sheets turns
text into numbers and dates. It does not calculate formulas, so the summary sheet has to be checked in a
real spreadsheet. GitHub Actions runs both sets of tests.

## Limits

- The app shows one calendar year at a time. Starting a new year moves the old one to its own sheets.
- Amounts are in euros.
- The icon on the home screen is loaded from this repository.
- Each user makes their own copy and deployment. Later changes to the code do not reach existing copies.
- Google shows a banner above the app saying that it was made by an Apps Script user.

## Suomeksi

Oma talous on puhelimella käytettävä budjettisovellus. Tiedot ovat omassa Google-taulukossasi, eikä kukaan muu
näe niitä. Tarvitset Google-tilin ja käyttöönottoon tietokoneen. Jos sait valmiin taulukon kopiointilinkin,
tee kopio ja aloita kohdasta 3.

1. Luo tyhjä Google-taulukko ja avaa **Laajennukset > Apps Script**.
2. Korvaa tiedoston `Code.gs` sisältö tiedostolla [src/Code.gs](src/Code.gs). Lisää HTML-tiedosto nimeltä `Index`
   ja liitä siihen [src/Index.html](src/Index.html). Tallenna molemmat.
3. Avaa taulukossa **Laajennukset > Apps Script**, jos se ei ole jo auki. Valitse
   **Ota käyttöön > Uusi käyttöönotto > Verkkosovellus**. Suorita nimellä "Minä" ja anna käyttöoikeus "Vain minä".
4. Myönnä käyttöoikeus. Google varoittaa, ettei sovellusta ole vahvistettu, koska se on oma kopiosi. Valitse
   **Lisäasetukset > Siirry**. Lupa koskee vain tätä yhtä taulukkoa.
5. Avaa verkkosovelluksen osoite puhelimella samalla Google-tilillä ja lisää se aloitusnäyttöön.
6. Sovellus kysyy kuukauden tulot ja menot ja tekee niistä budjetin. Kielen, kategoriat ja auton seurannan voi
   vaihtaa asetuksista.

## Made with AI

Claude, an AI assistant by Anthropic, wrote the code, tests and documentation at my request.
