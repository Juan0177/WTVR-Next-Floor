// Il tono cupo: node --test prove/cupo.js
const fs = require('node:fs'), path = require('node:path'), test = require('node:test'), assert = require('node:assert/strict');
const ASPETTO = require('../grafica/aspetto.js'), { MAPPE } = require('../grafica/mappe.js'), { incupisci, tintaDi, spegni } = require('../grafica/strumenti/tinte.js'), Tela = require('../grafica/strumenti/tela.js');
const quanta = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

test('nessuna zona è in pieno giorno, a nessun piano', () => {
  for (const [id, { piani, ...zona }] of Object.entries(ASPETTO.ambienti)) for (const a of [zona, ...Object.values(piani).map(p => ({ ...zona, ...p }))]) {
    assert.ok(!a.giorno && quanta(a.buio) < 0.5, `${id}: ${a.buio}`);
    assert.ok(quanta(ASPETTO.luci.tinte[a.torcia][0]) > quanta(a.buio) - 0.02, `${id}: la torcia rischiara`);
  }
});
test('la Vena: una stanza per ogni scontro, l\'ultima più in fondo, e la strada per arrivarci', () => {
  const { vena } = ASPETTO.ambienti, { piani } = require('./carica')().DATI.vena, stanze = piani.map(p => vena.piani[p]?.stanza || 'vena');
  assert.equal(new Set(stanze).size, piani.length);
  assert.ok(Object.keys(vena.piani).every(p => piani.includes(Number(p))), 'solo piani che ci sono');
  const { mete, strisce } = ASPETTO.viaggio, { fogli } = ASPETTO.titolo, strada = [...strisce, ...mete.vena.strisce].map(x => x.nome).concat(Object.values(mete).flatMap(m => m.disegni.map(d => d[0]))).map(n => fogli[n] || n);
  for (const f of [...ASPETTO.sfondo.flatMap(s => stanze.map(k => s.fogli[k])), ...strada]) assert.ok(fs.existsSync(path.join(__dirname, '../grafica', String(f))), f);
  assert.ok(quanta('#' + mete.vena.fondo.toString(16).padStart(6, '0')) < 0.2);
});
test('di notte anche il borgo e il cielo del titolo', () => {
  for (const [id, m] of Object.entries(MAPPE)) assert.ok(quanta(m.buio) < 0.56, `${id}: ${m.buio}`);
  for (const c of ASPETTO.titolo.cieli) assert.ok(quanta('#' + c.fondo.toString(16).padStart(6, '0')) < 0.2);
});
test('le tinte: sfondi e mappe si spengono, i personaggi no, e un colore pieno resta pieno', () => {
  for (const n of ['sfondo-medio-arena', 'mappa-borgo-3', 'tomba-re', 'titolo-monti']) assert.ok(tintaDi(n), n);
  for (const n of ['john', 'passo-john', 're', 'icone', 'titolo-luna', 'titolo-casa-blu-accesa', 'titolo-turista-1']) assert.equal(tintaDi(n), null, n);
  const t = new Tela(3, 1); t.rett(0, 0, 2, 1, '#e4be80');
  const s = incupisci('sfondo-medio-arena', t);
  assert.deepEqual(s.px, [s.px[0], s.px[0], null]);
  assert.ok(quanta(s.px[0]) < quanta('#e4be80') && t.px[0] === '#e4be80');
  assert.match(spegni('#ffffff', tintaDi('mappa-borgo')), /^#[0-9a-f]{6}$/);
});
