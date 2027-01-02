// An in-memory stand-in for the parts of Google Sheets that src/Code.gs uses.
// Used by the tests in Node and by the demo page in the browser.

function createGoogleServices(now) {
  const COLUMNS = 26;
  const ROWS = 1000;

  // Code.gs reads the clock with new Date(), so the clock is replaced here.
  class FixedDate extends Date {
    constructor(...args) {
      if (args.length) super(...args);
      else super(now);
    }
    static [Symbol.hasInstance](value) {
      return Object.prototype.toString.call(value) === '[object Date]';
    }
  }

  // Sheets turns typed text into numbers, dates and formulas unless it starts with an apostrophe.
  function coerce(value) {
    if (value === null || value === undefined) return '';
    if (typeof value !== 'string') return value;
    if (value[0] === "'") return value.slice(1);
    if (value[0] === '=') return { formula: value };
    if (/^-?\d+(,\d+)?$/.test(value)) return Number(value.replace(',', '.'));
    const date = /^(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4})?)?$/.exec(value);
    if (date) return new Date(Number(date[3] || 2000), date[2] - 1, date[1]);
    return value;
  }
  const show = (cell) => (cell && cell.formula ? '#FORMULA' : cell);

  function createSheet(name) {
    const emptyRow = () => Array(COLUMNS).fill('');
    let cells = Array.from({ length: ROWS }, emptyRow);

    function getRange(row, column, rows = 1, columns = 1) {
      if (typeof row === 'string') {
        const [, letter, number] = /^([A-Z])(\d+)$/.exec(row);
        [row, column] = [Number(number), letter.charCodeAt(0) - 64];
      }
      if (rows < 1 || columns < 1) throw new Error('A range must have at least one row and column.');
      if (row + rows - 1 > cells.length || column + columns - 1 > COLUMNS) throw new Error('The range is outside the dimensions of the sheet.');

      const range = {
        getValues: () => cells.slice(row - 1, row - 1 + rows).map((r) => r.slice(column - 1, column - 1 + columns).map(show)),
        getValue: () => show(cells[row - 1][column - 1]),
        setValue: (value) => range.setValues([[value]]),
        setValues(values) {
          if (values.length !== rows || values.some((r) => r.length !== columns)) {
            throw new Error(`Range ${name} is ${rows} x ${columns}, data is ${values.length} x ${values[0].length}.`);
          }
          values.forEach((r, i) => r.forEach((value, j) => { cells[row - 1 + i][column - 1 + j] = coerce(value); }));
          return range;
        },
        clearContent: () => range.setValues(Array.from({ length: rows }, () => Array(columns).fill(''))),
      };
      for (const method of ['setBackground', 'setFontColor', 'setFontWeight', 'setWrap', 'setVerticalAlignment', 'setNumberFormat', 'setDataValidation']) {
        range[method] = () => range;
      }
      return range;
    }

    const sheet = {
      getName: () => name,
      setName(newName) {
        if (sheets.some((other) => other !== sheet && other.getName() === newName)) throw new Error(`A sheet named ${newName} already exists.`);
        name = newName;
        return sheet;
      },
      copyTo(target) { const copy = target.insertSheet(`Copy of ${name}`, sheets.length); copy.paste(cells); return copy; },
      paste(source) { cells = source.map((r) => r.slice()); },
      getMaxColumns: () => COLUMNS,
      insertRowsAfter(row, count) { cells.splice(row, 0, ...Array.from({ length: count }, emptyRow)); },
      clear() { cells = Array.from({ length: cells.length }, emptyRow); },
      getMaxRows: () => cells.length,
      getLastRow: () => cells.findLastIndex((r) => r.some((cell) => cell !== '')) + 1,
      deleteRow: (row) => { cells.splice(row - 1, 1); },
      getRange,
      setFrozenRows() {}, setFrozenColumns() {}, setColumnWidth() {}, hideColumns() {},
    };
    return sheet;
  }

  const sheets = [];
  sheets.push(createSheet('Sheet1'));
  const properties = {};
  const workbook = {
    getId: () => 'demo',
    getUrl: () => 'https://docs.google.com/spreadsheets/',
    getSheets: () => sheets,
    getSheetByName: (name) => sheets.find((sheet) => sheet.getName() === name) || null,
    insertSheet(name, index) { sheets.splice(index, 0, createSheet(name)); return sheets[index]; },
    deleteSheet(sheet) { sheets.splice(sheets.indexOf(sheet), 1); },
    setActiveSheet() {}, setSpreadsheetLocale() {}, setSpreadsheetTimeZone() {},
  };

  const rule = {};
  for (const method of ['requireValueInList', 'requireValueInRange', 'setAllowInvalid', 'build']) rule[method] = () => rule;

  const two = (number) => String(number).padStart(2, '0');
  return {
    Date: FixedDate,
    SpreadsheetApp: { getActiveSpreadsheet: () => workbook, newDataValidation: () => rule, flush() {} },
    PropertiesService: { getUserProperties: () => ({ getProperties: () => ({ ...properties }), setProperties: (values) => { Object.assign(properties, values); } }) },
    LockService: { getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: {
      formatDate(date, timeZone, format) {
        const [year, month, day] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
        return { yyyy: String(year), M: String(month), 'd.M.yyyy': `${day}.${month}.${year}`, 'yyyy-MM-dd': `${year}-${two(month)}-${two(day)}` }[format];
      },
    },
  };
}

if (typeof module !== 'undefined') module.exports = { createGoogleServices };
