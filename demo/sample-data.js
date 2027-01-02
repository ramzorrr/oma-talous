// Invented numbers for the demo: a person with a dog, a loan and three months of entries.

function addSampleData(app) {
  app.haeTiedot(); // creates the sheets
  const everyMonth = (amount) => Array(12).fill(amount);
  const budget = (name, type, amounts, oldName = name) =>
    app.tallennaKategoria({ vanha: oldName, nimi: name, tyyppi: type, nakyy: true, budjetti: amounts });

  budget('Ruoka', 'Meno', everyMonth('350'));
  budget('Asuminen', 'Meno', everyMonth('720'));
  budget('Auto', 'Meno', everyMonth('140'), 'Liikkuminen');
  app.tallennaAuto('Auto');
  budget('Ostokset', 'Meno', everyMonth('120'));
  budget('Vapaa-aika', 'Meno', everyMonth('80'));
  budget('Laskut', 'Meno', Array.from({ length: 12 }, (_, month) => (month % 3 === 2 ? '95' : '20')));
  budget('Palkka', 'Tulo', everyMonth('2150'));
  budget('Rahastot', 'Säästö', everyMonth('300'), 'Säästäminen');
  budget('Koira', 'Meno', everyMonth('60'), null);

  app.tallennaTili({ vanha: 'Käyttötili', nimi: 'Käyttötili', velka: false, alku: '900' });
  app.tallennaTili({ vanha: 'Säästötili', nimi: 'Puskuri', velka: false, alku: '2500' });
  app.tallennaTili({ vanha: null, nimi: 'Rahastot', velka: false, alku: '1800' });
  app.tallennaTili({ vanha: null, nimi: 'Opintolaina', velka: true, alku: '6200' });

  app.tallennaTavoite({ vanha: null, nimi: 'Puskuri täyteen', mittari: 'Puskuri', summa: '4000', paiva: '2027-12-31' });
  app.tallennaTavoite({ vanha: null, nimi: 'Varat yli velkojen', mittari: 'Nettovarallisuus', summa: '5000', paiva: '' });
  app.tallennaTavoite({ vanha: null, nimi: 'Kolmasosa talteen', mittari: 'Säästöaste', summa: '30', paiva: '' });

  const entries = [
    [1, 'Palkka', '2150', ''], [1, 'Asuminen', '720', 'vuokra'], [1, 'Ruoka', '188,40', 'viikko-ostokset'], [1, 'Ruoka', '112,35', 'lähikauppa'],
    [1, 'Ostokset', '64', 'kengät'], [1, 'Koira', '41', 'ruokaa'], [1, 'Laskut', '19,90', 'puhelin'], [1, 'Rahastot', '300', 'kuukausisäästö'],
    [2, 'Palkka', '2150', ''], [2, 'Asuminen', '720', 'vuokra'], [2, 'Ruoka', '204,15', 'viikko-ostokset'], [2, 'Ostokset', '-19,90', 'paidan palautus'],
    [2, 'Koira', '92,50', 'eläinlääkäri'], [2, 'Vapaa-aika', '36', 'elokuvat'], [2, 'Laskut', '19,90', 'puhelin'], [2, 'Rahastot', '300', 'kuukausisäästö'],
    [3, 'Asuminen', '720', 'vuokra'], [3, 'Ruoka', '88,40', 'viikko-ostokset'], [3, 'Auto', '18', 'pesu'], [3, 'Koira', '41', 'ruokaa'],
  ];
  entries.forEach(([month, category, amount, description], i) =>
    app.tallenna({ kuukausi: month, kategoria: category, summa: amount, selite: description, tunnus: `demo-${i}`, alkup: null }));

  const fuel = [
    [1, '61,20', '1,799', '48210', true], [1, '40,00', '1,849', '48655', false], [2, '58,10', '1,759', '49190', true],
    [2, '35,00', '1,829', '', false], [3, '66,40', '1,719', '50120', true],
  ];
  fuel.forEach(([month, amount, price, km, full], i) =>
    app.tallenna({ kuukausi: month, kategoria: 'Auto', summa: amount, selite: 'huoltoasema', tunnus: `fuel-${i}`, tankkaus: { hinta: price, km, taysi: full }, alkup: null }));

  app.tallennaSaldot({ kuukausi: 1, saldot: { Käyttötili: '1320,50', Puskuri: '2700', Rahastot: '2110', Opintolaina: '6100' } });
  app.tallennaSaldot({ kuukausi: 2, saldot: { Käyttötili: '1475', Puskuri: '2950', Rahastot: '2432,10', Opintolaina: '6000' } });
}

if (typeof module !== 'undefined') module.exports = { addSampleData };
