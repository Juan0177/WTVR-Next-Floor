// Le scene del primo ingresso in una zona: node --test prove/introduzioni.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js');
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);

for (const [regione, { voci, sagoma }] of Object.entries(ASPETTO.introduzioni)) test(`introduzione: ${regione}`, () => {
  const { capo } = DATI.regioni[regione];
  assert.ok(sagoma.prima < voci.length && ASPETTO.unita[capo].animazioni[sagoma.mossa]);
  for (const [lingua, { grafica }] of Object.entries(TESTI)) {
    assert.equal(grafica.introduzioni[regione].length, voci.length, `${lingua}: una frase per ogni voce`);
    for (const v of voci) assert.ok(DATI.personaggi[v] || grafica.cose[v], `${lingua}: manca il nome di ${v}`);
  }
});
