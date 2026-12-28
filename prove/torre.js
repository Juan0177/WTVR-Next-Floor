// La torre con cui si sceglie la zona: node --test prove/torre.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), grafica = path.join(__dirname, '../grafica');
new Function('TESTI', fs.readFileSync(path.join(grafica, 'testi.js'), 'utf8'))(TESTI);
const PASSI = new Function(fs.readFileSync(path.join(grafica, 'generati/immagini.js'), 'utf8') + '; return PASSI;')(), larga = t => [...t].reduce((n, l) => n + PASSI.find(([c]) => c === l.charCodeAt(0))[1], 0);
const { fogli, torreCapi, pianiRegione } = ASPETTO.titolo, { torre } = ASPETTO, regioni = Object.keys(DATI.regioni);

for (const [i, id] of regioni.entries()) test(`torre: il piano di ${id}`, () => {
  for (const [lingua, t] of Object.entries(TESTI)) assert.ok(larga(t.regioni[id].breve) <= torre.targa - 6, `${lingua}: il nome breve non sta sulla targa`);
  const stendardo = torreCapi.find(c => c.regione === id && c.stendardo)?.stendardo;
  for (const foglio of [stendardo, ...(i ? [pianiRegione[id]] : [])]) assert.ok(fs.existsSync(path.join(grafica, fogli[foglio])), `${id}: manca ${foglio}`);
});
test('torre: davanti alla porta c\'è posto per tutta la squadra', () => {
  for (const id of Object.keys(DATI.personaggi)) assert.ok(ASPETTO.borgo.passi[id], id);
  assert.ok((DATI.generali.partyMassimo - 1) * torre.fila + 16 <= torre.largo.verticale);
  for (const t of Object.values(TESTI)) assert.match(t.grafica.entraTorre, /\{piano\}/);
});
