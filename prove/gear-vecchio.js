// Il gear dei salvataggi fino alla versione 60: ogni pezzo aveva un livello per ogni riga della sua tabella, niente upgrade, refine e oro da riavere.
// Serve alle prove che costruiscono un salvataggio di allora, o che vogliono un pezzo alla fine di una tappa
const assert = require('node:assert/strict');
const pezzo = (DATI, id) => DATI.gear[id] ?? DATI.gilda.gear[id];
// Il livello di adesso che vale quanto quello di allora: tappa(DATI, 'spada', 3) è 5
const tappa = (DATI, id, allora) => (allora ? pezzo(DATI, id).prime[allora - 1] : 0);
// Il livello di allora più vicino a quello di adesso, senza superarlo. Chi ha il pezzo ne ha almeno uno
const allora = (DATI, id, livello) => (livello ? Math.max(1, pezzo(DATI, id).prime.filter(n => n <= livello).length) : 0);
const upgrade = livello => Math.floor(Math.min(livello, 25) / 5), senzaUpgrade = substat => Object.fromEntries(Object.entries(substat).map(([id, { righe, mancati }]) => [id, { righe: righe.map(([stat, grado]) => [stat, grado]), mancati }]));
const spesa = (DATI, id, livello) => pezzo(DATI, id).livelli.slice(1, livello).reduce((t, l) => t + l.prezzo, 0);
// Quello che ha pagato davvero chi viene da un salvataggio di allora: un pezzo di un boss arrivava già alla fine della sua prima tappa
const speso = (DATI, id, livello) => spesa(DATI, id, livello) - (pezzo(DATI, id).unico ? spesa(DATI, id, pezzo(DATI, id).prime[0]) : 0);
// Riporta un salvataggio scritto adesso a com'era nella versione 60. Cambia quello che riceve, già letto con JSON.parse, e lo restituisce
function primaDeiLivelli(DATI, v) {
  const { progressi: p, run } = v;
  if (p) {
    for (const id of Object.keys(p.gear)) p.gear[id] = allora(DATI, id, p.gear[id]);
    if (p.substat) p.substat = senzaUpgrade(p.substat);
    delete p.refine; delete p.spesa;
  }
  if (run) for (const eroi of [run.eroi, run.schiera?.altra.eroi, run.stampede?.altra.eroi, (run.dimenticati || []).map(x => x.eroe)]) for (const e of eroi || []) if (e) delete e.refineUlti;
  v.versione = 60;
  return v;
}
// "letti" sono i progressi "prima" passati da un salvataggio di allora: ogni pezzo alla fine della sua tappa, gli upgrade che gli spettano, l'oro dei livelli da riavere in parte, e il resto uguale
function stessiProgressi(DATI, letti, prima) {
  const gear = Object.fromEntries(Object.entries(prima.gear).map(([id, n]) => [id, tappa(DATI, id, allora(DATI, id, n))])), suoi = Object.keys(gear).filter(id => gear[id] > 0);
  assert.deepEqual(letti.gear, gear);
  assert.deepEqual(letti.spesa, Object.fromEntries(suoi.map(id => [id, speso(DATI, id, gear[id])]).filter(([, n]) => n)));
  assert.deepEqual(letti.refine, {});
  for (const id of suoi) assert.equal((letti.substat[id]?.righe || []).reduce((t, r) => t + r.length - 2, 0), upgrade(gear[id]), `upgrade di ${id}`);
  // le righe che c'erano già non cambiano: chi non le aveva nel salvataggio ha quelle di partenza
  for (const [id, x] of Object.entries(senzaUpgrade(prima.substat))) assert.deepEqual(senzaUpgrade(letti.substat)[id], x, id);
  const resto = ({ gear, spesa, refine, substat, ...altro }) => altro;
  assert.deepEqual(resto(letti), resto(prima));
}
// Il livello alla fine della tappa prima di quella a cui è: "metà" nei simulatori, che di un pezzo hanno la tappa di prima
const tappaPrima = (DATI, id, livello) => pezzo(DATI, id).prime.filter(n => n < livello).at(-1) ?? 0;
module.exports = { tappaPrima, tappa, allora, upgrade, spesa, speso, primaDeiLivelli, stessiProgressi };
