// Builds the demo: one HTML file where src/Code.gs runs in the browser against an in-memory workbook.
// dist/index.html has sample data, dist/empty.html is what a new user sees.

const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const functions = ['haeTiedot', 'aloita', 'tallenna', 'poistaKirjaus', 'tallennaVuosi', 'uusiVuosi', 'tallennaKieli', 'tallennaAuto', 'tallennaKategoria',
  'poistaKategoria', 'tallennaTili', 'poistaTili', 'tallennaTavoite', 'poistaTavoite', 'siirra', 'tallennaSaldot'];

function page({ now, sample }) {
  const server = `
(function () {
${read('demo/sheets-mock.js')}
${read('demo/sample-data.js')}
  const app = (function ({ Date, SpreadsheetApp, PropertiesService, LockService, Utilities }) {
${read('src/Code.gs')}
    return { ${functions.join(', ')} };
  })(createGoogleServices('${now}'));
  ${sample ? 'addSampleData(app);' : ''}

  // google.script.run: calls are asynchronous and values travel as copies.
  const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
  const run = (onSuccess, onFailure) => new Proxy({}, {
    get: (_, name) => {
      if (name === 'withSuccessHandler') return (handler) => run(handler, onFailure);
      if (name === 'withFailureHandler') return (handler) => run(onSuccess, handler);
      return (...args) => setTimeout(() => {
        let result;
        try { result = copy(app[name](...copy(args))); } catch (error) { onFailure(error); return; }
        onSuccess(result);
      }, 150);
    },
  });
  window.google = { script: { run: run(() => {}, () => {}) } };
  window.demoData = () => copy(app.haeTiedot());
})();`;

  return read('src/Index.html')
    .replace('<style>', () => '<title>Oma talous, demo</title>\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<style>')
    .replace('<script>', () => `<script>${server}\n</script>\n<script>`)
    .replace('<?!= alku ?>', () => 'demoData()');
}

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), page({ now: '2027-03-10T10:00:00', sample: true }));
fs.writeFileSync(path.join(root, 'dist/empty.html'), page({ now: '2027-01-15T10:00:00', sample: false }));
console.log('Open dist/index.html in a browser.');
