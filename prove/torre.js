// La torre con cui si sceglie la zona: node --test prove/torre.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), grafica = path.join(__dirname, '../grafica');
new Function('TESTI', fs.readFileSync(path.join(grafica, 'testi.js'), 'utf8'))(TESTI);
const PASSI = new Function(fs.readFileSync(path.join(grafica, 'generati/immagini.js'), 'utf8') + '; return PASSI;')(), larga = t => [...t].reduce((n, l) => n + PASSI.find(([c]) => c === l.charCodeAt(0))[1], 0);
const { fogli, torreCapi, pianiRegione } = ASPETTO.titolo, { torre } = ASPETTO, regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio);

for (const [i, id] of regioni.entries()) test(`torre: il piano di ${id}`, () => {
  for (const [lingua, t] of Object.entries(TESTI)) assert.ok(larga(t.regioni[id].breve) <= torre.targa - 6, `${lingua}: il nome breve non sta sulla targa`);
  const stendardo = torreCapi.find(c => c.regione === id && c.stendardo)?.stendardo;
  for (const foglio of [stendardo, ...(i ? [pianiRegione[id]] : [])]) assert.ok(fs.existsSync(path.join(grafica, fogli[foglio])), `${id}: manca ${foglio}`);
});
test('torre: davanti alla porta c\'è posto per tutta la squadra', () => {
  for (const id of Object.keys(DATI.personaggi)) assert.ok(ASPETTO.borgo.passi[id], id);
  assert.ok((DATI.generali.squadraGrande.massimo - 1) * torre.fila + 16 <= torre.largo.verticale);
  for (const t of Object.values(TESTI)) assert.match(t.grafica.entraTorre, /\{piano\}/);
});

// La torre cresce a ogni zona: i Sotterranei devono restare in vista anche quando non ci sta tutta
const QuadroTorre = new Function('ASPETTO', 'Mattoni', fs.readFileSync(path.join(grafica, 'torre.js'), 'utf8') + '; return QuadroTorre;')(ASPETTO, class {});
test('torre: i Sotterranei e il piano scelto si vedono sempre, con ogni schermo e ogni numero di zone', () => {
  for (const alto of [323, 344, 387, 436, 599, 603, 709]) for (let n = 1; n <= 7; n++) for (let scelto = -1; scelto < n; scelto++) {
    const piani = Array.from({ length: n }, (_, i) => ({ id: 'zona' + i, scelto: i === scelto })), caso = `alto ${alto}, ${n} zone, scelta ${scelto}`;
    const { su, posti } = QuadroTorre.misura(alto, piani, { id: 'ondate', scelto: scelto < 0 }), cantina = posti.at(-1);
    assert.equal(cantina.da - su, alto - torre.sotto.alto, caso);
    if (scelto >= 0) { const p = posti[scelto]; assert.ok(p.da - su >= -torre.margine && p.da + p.a <= cantina.da, caso); }
  }
});

// Le frecce per salire e scendere: tutte dentro al disegno, mai sopra ai piani che si toccano
test('torre: le frecce non escono dal disegno e non coprono i piani', () => {
  for (const [largo, alto] of [[132, 603], [132, 709], [224, 323], [288, 436], [400, 599]]) for (let n = 1; n <= 7; n++) for (const sotto of [null, { id: 'ondate' }]) for (let scelto = 0; scelto < n; scelto++) {
    const misure = QuadroTorre.misura(alto, Array.from({ length: n }, (_, i) => ({ id: 'zona' + i, scelto: i === scelto })), sotto), centro = Math.floor(largo / 2), caso = `${largo}x${alto}, ${n} zone, scelta ${scelto}`;
    const [su, giu] = QuadroTorre.frecce(largo, misure, n);
    assert.ok(su.passo === 1 && giu.passo === -1 && (giu.y >= su.y + su.a || giu.x >= su.x + su.l), caso);
    for (const f of [su, giu]) {
      assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.l <= largo && f.y + f.a <= misure.fondo, caso);
      for (const p of misure.posti) assert.ok(f.x >= centro + 57 || f.y + f.a <= p.da - misure.su, caso);
    }
  }
});
