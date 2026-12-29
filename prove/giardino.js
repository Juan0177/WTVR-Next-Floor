// Zona 8, il Giardino d'inverno: due squadre, due metà a ogni piano, elementi dei nemici. node --test prove/giardino.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), G = DATI.gilda, SEI = Object.keys(G.personaggi), Z = DATI.regioni.giardino;
function progressi({ gilda = SEI } = {}) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = id === 'giardino' ? 0 : 1;
  p.oro = 1e6; p.quest = 3;
  R.costruisciGilda(p);
  for (const id of gilda) assert.ok(R.arruola(p, id), id);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino']) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const id of Object.keys(p.gear)) p.gear[id] = { ...DATI.gear, ...G.gear }[id].iniziale ? 7 : 0;
  for (const id in p.livelli) p.livelli[id] = 25;
  p.oro = 0; for (const id of ['spaventapasseri', 'orso', 'giardiniera']) p.vinti[id] = 0;
  return p;
}
const nuova = (seme = 1, p = progressi()) => ({ p, s: R.iniziaRun(p, seme, false, 'giardino') });
const chi = s => s.eroi.map(e => e.id);
// Finisce lo scontro in un attimo: i nemici restano con un punto di vita e l'auto fa il resto
function vinci(s) {
  for (let i = 0; i < 400 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const n of s.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: DATI.nemici[n.tipo].barre || 1 });
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
}
function vinciPiano(s) { for (const meta of [0, 1]) { assert.equal(s.schiera.meta, meta); assert.ok(R.entraMeta(s)); vinci(s); } }
const scegli = s => { while (s.fase === 'buff') assert.ok(R.scegliBuff(s, s.offerta[0])); };

test('si entra solo finito il Tribunale e con la gilda al completo', () => {
  const p = progressi();
  assert.ok(R.regioneAperta(p, 'giardino'));
  p.completate.tribunale = 0;
  assert.ok(!R.regioneAperta(p, 'giardino'));
  assert.equal(nuova(1, progressi({ gilda: SEI.slice(1) })).s, null);
  assert.ok(nuova().s);
});
test('prima di ogni piano si vedono i nemici delle due metà, con vita e resistenze, e sono proprio quelli', () => {
  const { s } = nuova(5);
  assert.equal(s.fase, 'schieramento'); assert.ok(R.inCorso(s)); assert.equal(s.nemici.length, 0);
  const mete = R.mete(s);
  assert.deepEqual(mete.map(m => m.squadra), ['storia', 'gilda']);
  assert.deepEqual(mete.map(m => m.stagione), ['estate', 'inverno']);
  for (const m of mete) for (const n of m.nemici) { assert.ok(n.pv > 0); assert.ok(n.resiste && Object.values(n.resiste).some(v => v > 0) && Object.values(n.resiste).some(v => v < 0), n.tipo); }
  R.entraMeta(s);
  assert.deepEqual(s.nemici.map(n => [n.tipo, n.pvMax]), mete[0].nemici.map(n => [n.tipo, n.pv]));
  vinci(s);
  assert.equal(s.fase, 'schieramento'); assert.equal(s.schiera.meta, 1);
  R.entraMeta(s);
  assert.deepEqual(s.nemici.map(n => [n.tipo, n.pvMax]), mete[1].nemici.map(n => [n.tipo, n.pv]));
});
test('ogni squadra gioca la sua metà, e prima di entrare si possono scambiare', () => {
  const { s } = nuova(2), storia = chi(s);
  assert.ok(storia.includes('lui')); assert.equal(storia.length, 6);
  assert.ok(R.scambiaMete(s));
  assert.deepEqual(R.mete(s).map(m => m.squadra), ['gilda', 'storia']);
  R.entraMeta(s);
  assert.deepEqual(chi(s).sort(), [...SEI].sort()); assert.ok(s.gilda);
  vinci(s);
  assert.ok(!R.scambiaMete(s), 'a metà piano non si cambia più');
  R.entraMeta(s);
  assert.deepEqual(chi(s), storia); assert.ok(!s.gilda);
  assert.equal(R.puntiMassimi(s), 7);
});
test('finito il piano le due squadre si riprendono e prendono un buff a testa, ognuna i suoi', () => {
  const { s } = nuova(3), oro = s.guadagni.oroPiani;
  R.entraMeta(s);
  vinci(s);
  assert.equal(s.guadagni.oroPiani, oro, 'a metà piano ancora niente');
  assert.equal(s.buff.length, 0);
  R.entraMeta(s); vinci(s);
  assert.equal(s.guadagni.oroPiani, Z.oroPiani[0]);
  assert.equal(s.fase, 'buff'); assert.ok(!s.gilda, 'prima la storia');
  const primo = s.offerta[0];
  R.scegliBuff(s, primo);
  assert.equal(s.fase, 'buff'); assert.ok(s.gilda); assert.deepEqual(s.buff, []);
  const secondo = s.offerta[0];
  R.scegliBuff(s, secondo);
  assert.equal(s.fase, 'schieramento'); assert.equal(s.piano, 2); assert.equal(s.schiera.meta, 0);
  R.entraMeta(s); assert.deepEqual(s.buff, [primo]);
  vinci(s); R.entraMeta(s); assert.deepEqual(s.buff, [secondo]);
});
test('i nemici danno esperienza a tutte e due le squadre, e l\'incasso la porta al villaggio', () => {
  const { p, s } = nuova(4);
  vinciPiano(s);
  const [a, b] = [s.eroi, s.schiera.altra.eroi];
  assert.ok(a[0].esperienza > 0 || a[0].livello > p.livelli[a[0].id]);
  R.incassa(p, s);
  for (const e of [...a, ...b]) assert.ok(p.esperienza[e.id] > 0 || p.livelli[e.id] > 25, e.id);
  assert.equal(p.oro, s.guadagni.oroPiani + s.guadagni.oroNemici);
});
test('se una squadra cade la run è persa', () => {
  const { s } = nuova(6);
  R.entraMeta(s);
  for (const e of s.eroi) e.pv = 1;
  for (const n of s.nemici) n.attacco = 1e7;
  for (let i = 0; i < 200 && s.fase !== 'sconfitta'; i++) { if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else if (s.fase === 'parata') R.risolviParata(s, 'mancata'); else R.avanza(s); }
  assert.equal(s.fase, 'sconfitta');
});
function arriva(s, piano) {
  for (let i = 0; i < 60 && s.piano < piano; i++) {
    if (s.fase === 'schieramento') { R.entraMeta(s); vinci(s); } else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') assert.ok(R.riposa(s, 'cura'));
  }
  assert.equal(s.piano, piano);
}
test('un guardiano a testa, e poi si riparte da lì con tutte e due le squadre', () => {
  const { p, s } = nuova(7);
  arriva(s, 5);
  assert.deepEqual(R.mete(s).map(m => m.nemici.map(n => n.tipo)), [['spaventapasseri'], ['orso']]);
  vinciPiano(s);
  scegli(s);
  assert.equal(s.piano, 6);
  R.incassa(p, s);
  assert.equal(p.vinti.spaventapasseri, 1); assert.equal(p.vinti.orso, 1);
  assert.equal(p.ripartenza.piano, 6);
  const salvati = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)).progressi, di = x => [x.buff, x.schiera.altra.buff];
  assert.deepEqual(salvati.ripartenza, p.ripartenza);
  const t = R.iniziaRun(salvati, 9, true);
  assert.equal(t.regione, 'giardino'); assert.equal(t.piano, 6); assert.equal(t.fase, 'schieramento');
  assert.deepEqual(di(t), di(s.gilda ? (R.scambiaMete(s), s) : s));
});
test('al riposo sceglie prima una squadra e poi l\'altra', () => {
  const { s } = nuova(8);
  arriva(s, 9);
  assert.equal(s.fase, 'riposo'); assert.ok(!s.gilda);
  R.riposa(s, 'cura');
  assert.equal(s.fase, 'riposo'); assert.ok(s.gilda);
  R.riposa(s, 'cura');
  assert.equal(s.piano, 10); assert.equal(s.fase, 'schieramento');
});
test('la Giardiniera è una sola: estate per la prima squadra, inverno per la seconda', () => {
  const { p, s } = nuova(9);
  arriva(s, 10);
  const mete = R.mete(s);
  assert.deepEqual(mete.map(m => m.nemici.map(n => n.tipo)), [['giardiniera'], ['giardiniera']]);
  assert.notDeepEqual(mete[0].nemici[0].resiste, mete[1].nemici[0].resiste);
  const { difesa, fase2 } = DATI.nemici.giardiniera;
  assert.notEqual(difesa, fase2.difesa);
  assert.deepEqual(mete.map(m => m.nemici[0].difesa), [difesa, fase2.difesa]);
  R.entraMeta(s);
  assert.equal(s.nemici[0].faseDue, false);
  s.nemici[0].pv = Math.round(s.nemici[0].pvMax * 0.6);
  vinci(s);
  assert.equal(s.vinti.giardiniera, 0, 'a metà non è ancora battuta');
  assert.equal(s.schiera.meta, 1);
  R.entraMeta(s);
  assert.equal(s.nemici[0].faseDue, true);
  assert.equal(R.difesa(s.nemici[0]), fase2.difesa, 'cambia stagione anche la difesa');
  vinci(s);
  assert.equal(s.fase, 'vittoria'); assert.equal(s.vinti.giardiniera, 1); assert.equal(s.completate.giardino, 1); assert.ok(s.guadagni.pezzo);
  assert.equal(s.ripartenza, null);
  R.incassa(p, s);
  assert.equal(p.completate.giardino, 1);
});
test('una run si riprende in ogni momento, con tutte e due le squadre com\'erano', () => {
  const { p, s } = nuova(10), viste = new Set();
  const prova = () => {
    viste.add(s.fase + (s.schiera.meta ?? '') + !!s.gilda);
    const { run } = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
    assert.ok(run, `${s.fase} piano ${s.piano} meta ${s.schiera.meta}`);
    const { ripartenza: a, ...x } = run, { ripartenza: b, ...y } = JSON.parse(JSON.stringify(s));
    assert.deepEqual(x, y);
  };
  for (let i = 0; i < 80 && s.piano < 3; i++) {
    prova();
    if (s.fase === 'schieramento') { R.entraMeta(s); R.incassa(p, s); prova(); vinci(s); } else R.scegliBuff(s, s.offerta[0]);
    R.incassa(p, s);
  }
  assert.ok(viste.size >= 6, [...viste].join());
  const rotta = JSON.parse(R.scriviSalvataggio(p, {}, s));
  rotta.run.schiera.altra.eroi[0].id = 'nessuno';
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotta)).run, null);
});
test('nei Sotterranei e contro le ombre il Giardino si gioca con una squadra sola', () => {
  const p = progressi();
  p.completate.giardino = 1;
  for (const id of ['spaventapasseri', 'orso', 'giardiniera']) p.vinti[id] = 1;
  const s = R.iniziaOndate(p, 3, 'giardino');
  assert.ok(s && !s.schiera && s.nemici.length);
  const o = R.iniziaOmbra(p, 3, 'giardiniera');
  assert.ok(o && !o.schiera); assert.equal(o.nemici[0].faseDue, false);
  assert.equal(R.iniziaSeconda(p, 3, 'giardino'), null, 'la gilda da sola qui non entra');
  assert.ok(!R.iniziaSaggio(p, 3, 'vera').schiera);
});
test('ogni piano ha un gruppo di 2 o 3 nemici per metà, tranne capi e riposo', () => {
  assert.equal(Z.piani.length, 10);
  Z.piani.forEach((piano, i) => {
    if (piano.riposo) return assert.equal(i, 8);
    assert.equal(piano.mete.length, 2);
    for (const gruppi of piano.mete) for (const g of gruppi) assert.ok([4, 9].includes(i) ? g.nemici.length === 1 : g.nemici.length >= 2 && g.nemici.length <= 3);
  });
});
