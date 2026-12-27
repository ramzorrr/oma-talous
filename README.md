# oma-talous

A personal budget app for the phone. The data stays in the user's own Google Sheet, and the app itself
runs on Google Apps Script. There is no server to pay for, and a free Google account is enough.

The interface is in Finnish ("oma talous" means "my finances"), and so are the names in the code.

![Four views of the app: adding an entry, the month against the budget, assets and goals, and the settings](docs/screenshots.png)

The numbers in the pictures are invented.

## What it does

| View | What it is for |
| --- | --- |
| Kirjaa | Add, change or delete an entry. Shows how much of the budget is left before saving |
| Kuukausi | The month against the budget, by category, with the entries behind each sum |
| Vuosi | Income, spending and savings rate for the year, month by month |
| Varat | Account balances, net worth with a forecast from the budget, and savings goals |
| Asetukset | Name, add, hide, sort and delete categories and accounts. Set budgets and goals |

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

The app creates the sheets it needs the first time it opens. The first sheet has the same instructions in
Finnish.

## How it works

```mermaid
flowchart LR
    P[Phone<br>src/Index.html] -- google.script.run --> C[Apps Script<br>src/Code.gs]
    C --> S[(The user's own<br>Google Sheet)]
    P -. question copied by the user .-> G[Gemini]
```

Every change returns the fresh contents of the sheet, and all sums are calculated on the phone. The sheet
can also be edited by hand.

A few details that are easy to get wrong:

- **Sheets rewrites text.** The description `10/12` becomes a date and `=SUM(A1)` a formula. The app marks
  such values as text before saving.
- **A bad connection must not double an expense.** Each entry carries an id, so an entry that is sent again
  is saved only once.
- **Rows move.** Before changing or deleting an entry, the app checks that the row still holds what the user
  saw. If not, it refuses and loads the data again.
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

- One spreadsheet holds one calendar year.
- Each user makes their own copy and deployment. Later changes to the code do not reach existing copies.
- Google shows a banner above the app saying that it was made by an Apps Script user.

## Made with AI

Claude, an AI assistant by Anthropic, wrote the code, tests and documentation at my request.
