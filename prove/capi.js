// Guardiani e boss che si misurano sulla squadra: node --test prove/capi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')();
const R = creaRegole(DATI), { capi } = DATI.misuraCapi, REGIONI = Object.keys(DATI.regioni);
const CAPI = REGIONI.flatMap(regione => DATI.regioni[regione].piani.flatMap((x, i) => (x.gruppi || []).filter(g => capi[g.nemici[0]]).map(g => ({ regione, piano: i + 1, tipo: g.nemici[0], g }))));

// Tutto finito fino a prima di "fino". forte: anche gear, livelli, tempra, nodi e tratti al massimo
function progressi(fino, forte) {
  const p = R.nuoviProgressi();
  for (const id of REGIONI.slice(0, REGIONI.indexOf(fino))) p.completate[id] = 1;
  p.reclute = ['chierica', 'pietra'];
  p.healer = 'chierica'; p.tank = 'pietra';
  if (!forte) return p;
  for (const id of Object.keys(DATI.gear)) if (DATI.gear[id].iniziale) p.gear[id] = DATI.gear[id].livelli.length;
  p.nodi = Object.keys(DATI.nodi);
  p.tratti = Object.keys(DATI.tratti);
  p.esperienza = 1000;
  for (const id of Object.keys(p.tempra)) p.tempra[id] = 3;
  return p;
}
const incontra = (p, { regione, piano, g }) => {
  const s = R.nuovaRun(1, p, false, regione);
  Object.assign(s, { piano, gruppo: 0, nemici: [] });
  return { s, m: R.misuraCapo(s, g) };
};

test('ogni capo in elenco esiste ed è il primo del suo piano', () => {
  assert.deepEqual(CAPI.map(c => c.tipo).sort(), Object.keys(capi).sort());
});
test('chi è debole trova il capo di sempre, mai uno più debole', () => {
  for (const c of CAPI) {
    const { m } = incontra(progressi('cripta', false), c);
    assert.ok(m.vita >= c.g.vita && m.danno >= c.g.danno, c.tipo);
    if (c.regione !== 'cripta') assert.equal(m.vita, c.g.vita, c.tipo);
  }
});
test('chi ha tutto trova capi più forti, dalla Cripta al Castello', () => {
  for (const c of CAPI.filter(c => REGIONI.indexOf(c.regione) < 4)) {
    const { m } = incontra(progressi('teatro', true), c);
    assert.ok(m.vita > c.g.vita && m.danno > c.g.danno && m.cresce > 1, c.tipo);
  }
});
test('gear, nodi e tratti contano uno per uno; buff della run e benedizioni no', () => {
  const c = CAPI.find(c => c.tipo === 're'), base = progressi('teatro', true), { s, m } = incontra(base, c);
  for (const [cosa, cambia] of Object.entries({ gear: p => { p.gear.spada = 2; }, nodi: p => { p.nodi = []; }, tratti: p => { p.tratti = []; } })) {
    const p = structuredClone(base); cambia(p);
    assert.ok(incontra(p, c).m.vita < m.vita, cosa);
  }
  s.buff.push('piuCritico');
  for (const e of s.eroi) e.benedetto = 1;
  assert.deepEqual(R.misuraCapo(s, c.g), m);
});
test('entrando nel piano il capo ha già la forza misurata, e il salvataggio la conserva', () => {
  const p = progressi('teatro', true), s = R.iniziaRun(p, 3, false, 'cripta');
  while (s.piano < 5) { s.fase = 'buff'; s.offerta = [Object.keys(DATI.buff).find(id => !s.buff.includes(id) && !DATI.buff[id].raro && !DATI.buff[id].per && !DATI.buff[id].regione)]; assert.ok(R.scegliBuff(s, s.offerta[0])); }
  const [n] = s.nemici, m = R.misuraCapo(s, DATI.regioni.cripta.piani[4].gruppi[0]);
  assert.equal(n.tipo, 'guardiano');
  assert.equal(n.pvMax, Math.round(DATI.nemici.guardiano.vita * m.vita));
  assert.equal(n.attacco, DATI.nemici.guardiano.attacco * m.danno);
});
test('i piani normali non cambiano con la squadra', () => {
  const pv = forte => R.iniziaRun(progressi('teatro', forte), 7, false, 'cripta').nemici.map(n => n.pvMax);
  assert.deepEqual(pv(true), pv(false));
});
test('capiCresciuti dice dove si sale contro capi più forti', () => {
  assert.equal(R.capiCresciuti(R.nuoviProgressi(), 'cripta'), false);
  for (const id of REGIONI.slice(0, 4)) assert.equal(R.capiCresciuti(progressi('teatro', true), id), true, id);
});
