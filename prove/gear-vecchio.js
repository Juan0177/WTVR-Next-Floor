// Il gear dei salvataggi di prima. Fino alla versione 64 ogni pezzo aveva cinque substat da subito, una runa era un tiro e l'oro dei livelli si poteva riavere.
// Fino alla 60 ogni pezzo aveva un livello per ogni riga della sua tabella, niente upgrade e refine.
// Serve alle prove che costruiscono un salvataggio di allora, o che vogliono un pezzo alla fine di una tappa
const assert = require('node:assert/strict');
const pezzo = (DATI, id) => DATI.gear[id] ?? DATI.gilda.gear[id];
// Il livello di adesso che vale quanto quello di allora: tappa(DATI, 'spada', 3) è 5
const tappa = (DATI, id, allora) => (allora ? pezzo(DATI, id).prime[allora - 1] : 0);
// Il livello di allora più vicino a quello di adesso, senza superarlo. Chi ha il pezzo ne ha almeno uno
const allora = (DATI, id, livello) => (livello ? Math.max(1, pezzo(DATI, id).prime.filter(n => n <= livello).length) : 0);
const upgrade = livello => Math.floor(Math.min(livello, 25) / 5), nuda = ([stat, grado]) => [stat, grado];
const spesa = (DATI, id, livello) => pezzo(DATI, id).livelli.slice(1, livello).reduce((t, l) => t + l.prezzo, 0);
// Quante rune di adesso vale una di allora
const RUNE = 5;
// Le cinque substat che ogni pezzo aveva da subito, tutte basse. Chi scala su vita o difesa al posto dell'attacco ha la sua statistica
function diPartenza(DATI, id) {
  const { per, slot } = pezzo(DATI, id), { ruolo, scala } = DATI.personaggi[per] ?? DATI.gilda.personaggi[per], stat = [...(DATI.substat.base[ruolo] ?? DATI.substat.base.altri)[slot]];
  const fissa = { vita: 'vitaFissa', difesa: 'difesaFissa' }[scala], cambia = (da, a) => { const nuova = a.find(k => !stat.includes(k)); if (stat.includes(da) && nuova) stat[stat.indexOf(da)] = nuova; };
  if (scala) { cambia('attacco', [scala, fissa]); cambia('attaccoFisso', [fissa, scala]); }
  return stat.map(k => [k, 0]);
}
const intere = x => x?.righe.length === 5 && x.righe.every(([stat]) => stat);
// Quante rune risultano spese su un pezzo che arriva da allora: cinque per ogni substat cambiata, o una se ci sono solo tiri andati a vuoto
function speseAllora(DATI, id, righe, mancati = 0) {
  const base = diPartenza(DATI, id).map(([k]) => k), cambiate = righe.filter(([stat, grado]) => grado > 0 || !base.includes(stat)).length;
  return cambiate * RUNE || (mancati > 0 ? 1 : 0);
}
// Riporta un salvataggio scritto adesso a com'era nella versione 64: i pezzi con qualche slot vuoto tornano alle cinque di partenza, con gli upgrade che i loro slot hanno preso. Cambia quello che riceve, già letto con JSON.parse, e lo restituisce
function primaDegliSlot(DATI, v) {
  const p = v.progressi;
  if (p) {
    if (p.substat) p.substat = Object.fromEntries(Object.entries(p.substat).map(([id, x]) => [id, { righe: intere(x) ? x.righe : diPartenza(DATI, id).map((r, i) => [...r, ...x.righe[i].slice(2)]), mancati: 0 }]));
    p.rune = Math.floor(p.rune / RUNE); Object.assign(p, { tiro: null, spesa: {} });
    delete p.runeUsate;
  }
  v.versione = 64;
  return v;
}
// Riporta un salvataggio scritto adesso a com'era nella versione 60. Cambia quello che riceve, già letto con JSON.parse, e lo restituisce
function primaDeiLivelli(DATI, v) {
  const { progressi: p, run } = primaDegliSlot(DATI, v);
  if (p) {
    for (const id of Object.keys(p.gear)) p.gear[id] = allora(DATI, id, p.gear[id]);
    for (const x of Object.values(p.substat || {})) x.righe = x.righe.map(nuda);
    delete p.refine; delete p.spesa;
  }
  if (run) for (const eroi of [run.eroi, run.schiera?.altra.eroi, run.stampede?.altra.eroi, (run.dimenticati || []).map(x => x.eroe)]) for (const e of eroi || []) if (e) delete e.refineUlti;
  v.versione = 60;
  return v;
}
// "letti" sono i progressi "prima" passati da un salvataggio di allora: ogni pezzo alla fine della sua tappa, le sue cinque substat con gli upgrade che gli spettano, le rune per cinque, e il resto uguale
function stessiProgressi(DATI, letti, prima) {
  const gear = Object.fromEntries(Object.entries(prima.gear).map(([id, n]) => [id, tappa(DATI, id, allora(DATI, id, n))])), suoi = Object.keys(gear).filter(id => gear[id] > 0), perStat = righe => righe.map(nuda).sort(([a], [b]) => (a < b ? -1 : 1));
  assert.deepEqual(letti.gear, gear);
  assert.deepEqual(letti.refine, {});
  assert.deepEqual(Object.keys(letti.substat).sort(), [...suoi].sort());
  for (const id of suoi) {
    const { righe, rune } = letti.substat[id], sue = intere(prima.substat[id]) ? prima.substat[id].righe : diPartenza(DATI, id), quanti = righe.map(r => r.length - 2);
    assert.deepEqual(perStat(righe), perStat(sue), id);
    assert.equal(quanti.reduce((a, b) => a + b), upgrade(gear[id]), `upgrade di ${id}`); assert.deepEqual(quanti, [...quanti].sort((a, b) => b - a), `${id}: prima quelle con più upgrade`);
    assert.equal(rune, speseAllora(DATI, id, sue), `rune spese su ${id}`);
  }
  assert.equal(letti.rune, Math.floor(prima.rune / RUNE) * RUNE); assert.equal(letti.runeUsate, suoi.reduce((t, id) => t + letti.substat[id].rune, 0));
  const resto = ({ gear, refine, substat, rune, runeUsate, ...altro }) => altro;
  assert.deepEqual(resto(letti), resto(prima));
}
// Il livello alla fine della tappa prima di quella a cui è: "metà" nei simulatori, che di un pezzo hanno la tappa di prima
const tappaPrima = (DATI, id, livello) => pezzo(DATI, id).prime.filter(n => n < livello).at(-1) ?? 0;
module.exports = { RUNE, tappaPrima, tappa, allora, upgrade, spesa, diPartenza, speseAllora, primaDegliSlot, primaDeiLivelli, stessiProgressi };
