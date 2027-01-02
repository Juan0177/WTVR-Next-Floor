// Le scene del primo ingresso in una zona: node --test prove/introduzioni.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), personaggi = { ...DATI.personaggi, ...DATI.gilda.personaggi };   // a Ribalta parla la gilda
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);

for (const [regione, { voci, sagoma }] of Object.entries(ASPETTO.introduzioni)) test(`introduzione: ${regione}`, () => {
  const { capo } = DATI.regioni[regione];
  assert.ok(sagoma.prima < voci.length && ASPETTO.unita[capo].animazioni[sagoma.mossa]);
  for (const [lingua, { grafica }] of Object.entries(TESTI)) {
    assert.equal(grafica.introduzioni[regione].length, voci.length, `${lingua}: una frase per ogni voce`);
    for (const v of voci) assert.ok(DATI.personaggi[v] || DATI.gilda.personaggi[v] || grafica.cose[v], `${lingua}: manca il nome di ${v}`);
  }
});

// Con i nomi più lunghi, da scontro a schermo più piccolo: le stesse misure di Introduzione.disponi
test('ogni frase sta nel suo riquadro, in orizzontale e in verticale', () => {
  const avanza = new Map(JSON.parse(fs.readFileSync(path.join(__dirname, '../grafica/lib/carattere.json'), 'utf8'))), larga = t => [...t].reduce((k, c) => k + (avanza.get(c.charCodeAt(0)) || 0), 0);
  const { Mattoni } = new Function('Phaser', 'ASPETTO', fs.readFileSync(path.join(__dirname, '../grafica/mattoni.js'), 'utf8') + '; return { Mattoni };')({}, ASPETTO), fuori = [];
  for (const [lingua, { grafica }] of Object.entries(TESTI)) for (const [regione, { voci }] of Object.entries(ASPETTO.introduzioni)) voci.forEach((v, i) => {
    for (const frase of [grafica.introduzioni[regione][i], grafica.introduzioniSenza[regione]?.[i]]) for (const [largo, righe] of [[640, 3], [360, 4]]) if (frase) {
      const scritte = Mattoni.prototype.aCapo.call({ larga }, frase.replace(/\{lui\}|\{lei\}/g, 'Bartolomeo'), Math.min(largo - 12, 520) - 28 - (DATI.personaggi[v] || DATI.gilda.personaggi[v] ? 62 : 0));
      if (scritte.length > righe) fuori.push(`${lingua} ${regione} ${i} a ${largo}: ${scritte.length} righe`);
    }
  });
  assert.deepEqual(fuori, []);
});
