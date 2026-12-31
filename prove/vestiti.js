// Ogni pezzo di gear ha il suo disegno, e chi non ha ancora comprato niente resta com'è: node --test prove/vestiti.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { DATI, creaRegole } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), R = creaRegole(DATI);
const grafica = path.join(__dirname, '../grafica');

// I PNG li scrive tela.js: RGBA, righe senza filtro
function leggi(file) {
  const b = fs.readFileSync(path.join(grafica, file)), l = b.readUInt32BE(16), a = b.readUInt32BE(20), dati = [];
  for (let o = 8; o < b.length; o += 12 + b.readUInt32BE(o)) if (b.toString('latin1', o + 4, o + 8) === 'IDAT') dati.push(b.subarray(o + 8, o + 8 + b.readUInt32BE(o)));
  const righe = zlib.inflateSync(Buffer.concat(dati));
  return { l, a, punto: (x, y) => righe.readUInt32BE(y * (l * 4 + 1) + 1 + x * 4) };
}

// Chi si compra nella gilda, della storia o no, non ha il gear disegnato addosso: ogni pezzo ha la sua icona, con il suo nome
const SOLO_ICONE = ['carceriere', 'cerusico', 'macellaio', 'cartomante'];

for (const [id, g] of Object.entries(DATI.gear)) test(id, () => {
  if (SOLO_ICONE.includes(g.per)) { assert.ok(ASPETTO.icone.nomi.includes(id), 'senza icona'); assert.ok(!ASPETTO.gear[g.per]); return; }
  const suo = ASPETTO.gear[g.per], quanti = g.iniziale ? g.tappe.length + 1 : 1;   // uno per tappa, e uno per chi non lo ha ancora comprato
  for (const quali of g.slot === 'armatura' ? ['armatura', 'passi'] : ['arma']) {
    const fogli = suo[quali][id];
    assert.equal(fogli?.length, quanti, `${quali}: un disegno per tappa`);
    const { l, a } = leggi(quali === 'passi' ? ASPETTO.borgo.passi[g.per] : ASPETTO.unita[g.per].foglio), viste = new Set();
    for (const f of fogli) {
      const q = leggi(f);
      assert.deepEqual([q.l, q.a], [quali === 'passi' ? l : l * 3, a], f);
      viste.add(fs.readFileSync(path.join(grafica, f), 'latin1'));
    }
    if (quali !== 'passi') assert.equal(viste.size, quanti, 'due tappe sono uguali');
  }
});

for (const [id, { equip }] of Object.entries(DATI.personaggi).filter(([id]) => !SOLO_ICONE.includes(id)).map(([id]) => [id, R.nuoviProgressi()])) test(`${id} senza gear comprato`, () => {
  const { arma, armatura } = equip[id], suo = ASPETTO.gear[id], base = leggi(ASPETTO.unita[id].foglio), strati = [suo.armatura[armatura][0], suo.arma[arma][0]].map(leggi);
  let diversi = 0;
  for (let y = 0; y < base.a; y++) for (let x = 0; x < base.l; x++) {
    let c = 0;
    for (let i = 0; i < 3; i++) for (const s of strati) c = s.punto(i * base.l + x, y) || c;
    if (c !== base.punto(x, y)) diversi++;
  }
  assert.equal(diversi, 0);
  const [prima, dopo] = [ASPETTO.borgo.passi[id], suo.passi[armatura][0]].map(f => fs.readFileSync(path.join(grafica, f)));
  assert.ok(prima.equals(dopo), 'passi');
});

// Il ritratto è un ritaglio del disegno: con troppo vuoto sopra la testa, il viso finisce in basso e tagliato
for (const id of [...Object.keys(DATI.personaggi), ...Object.keys(DATI.gilda.personaggi)]) test(`${id}: il viso riempie il ritratto`, () => {
  const { foglio, testa: [x, y, l, a] } = ASPETTO.unita[id], disegno = leggi(foglio), riga = r => Array.from({ length: l }, (_, i) => disegno.punto(x + i, y + r) & 255).some(Boolean);
  assert.deepEqual([l, a], [20, 20], 'tutti i ritratti alla stessa grandezza');
  assert.ok([0, 1, 2, 3, 4].some(riga), 'troppo vuoto sopra la testa');
});
