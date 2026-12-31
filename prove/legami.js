// Zone 8 e 9: immunità che ruotano nella prima metà, link nella seconda, e boss che prendono alleati, si curano e chiamano rinforzi. node --test prove/legami.js
const test = require('node:test');
const assert = require('node:assert/strict');
const carica = require('./carica');
const { primaDeiLivelli } = require('./gear-vecchio');
const { DATI, TESTI, creaRegole } = carica(), R = creaRegole(DATI), G = DATI.generali;
const ZONE = ['giardino', 'pozzo'];
const GUARDIANI = ['spaventapasseri', 'orso', 'verricello', 'riflesso'], BOSS = ['giardiniera', 'custode'];
const azioni = (tipo, fase = null) => { const d = DATI.nemici[tipo]; return fase === null ? [...(d.atti ? d.atti.flat() : d.schema), ...(d.fase2?.schema || [])] : d.atti ? d.atti[fase] : fase ? d.fase2.schema : d.schema; };
const di = id => DATI.azioniNemici[id];

function pronti(zona) {
  const p = R.nuoviProgressi(), id = Object.keys(DATI.regioni);
  for (const r of id.slice(0, id.indexOf(zona))) p.completate[r] = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(k => DATI.personaggi[k].arrivo);
  for (const r of p.reclute.filter(k => !['assassino', 'prefica'].includes(k))) R.scegliRecluta(p, r);
  Object.assign(p, { oro: 1e7, quest: 3 });
  R.costruisciGilda(p);
  p.ingaggi = [...R.capitoli];
  for (const k of Object.keys(DATI.gilda.personaggi)) R.arruola(p, k);
  return p;
}
function dentro(zona, piano, meta, prima = 'storia', gruppo = 0) {
  const s = R.iniziaRun(pronti(zona), 7, false, zona), due = DATI.regioni[zona].piani[piano - 1].mete;
  s.piano = piano;
  s.schiera.prima = prima;
  s.schiera.gruppi = due.map((_, i) => due.slice(0, i).flat().length);
  s.schiera.gruppi[meta] += gruppo;
  s.schiera.meta = meta;
  R.entraMeta(s);
  return s;
}
const tocca = (s, id, punti = 5) => Object.assign(s, { fase: 'azione', attore: id, punti });
const nudi = s => s.nemici.forEach(n => { n.scudo = 0; });
// Fa agire adesso quell'unità
function subito(s, u) { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 50; u.attesa = 0; s.fase = 'avanza'; s.attore = null; return R.avanza(s); }
const piano = (zona, k) => DATI.regioni[zona].piani.findIndex(p => (k === 'raro' ? p.raro : p === DATI.regioni[zona].piani.at(-1))) + 1;

// --- Immunità ---
test('nella prima metà di ogni piano normale ogni nemico è immune a un tipo di colpo, ognuno al suo, e nella seconda no', () => {
  for (const zona of ZONE) for (const n of [1, 3, 8]) {
    const s = dentro(zona, n, 0), giro = G.immunita.giro;
    assert.ok(s.nemici.every((x, i) => x.immune === giro[i % giro.length]), s.nemici.map(x => x.immune).join());
    assert.ok(dentro(zona, n, 1).nemici.every(x => !x.immune));
  }
  for (const zona of ZONE) for (const k of ['raro', 'ultimo']) assert.ok(dentro(zona, piano(zona, k), 0).nemici.every(x => !x.immune), 'i boss no');
});
test('l\'immunità passa alla prossima a ogni round', () => {
  const s = dentro('giardino', 1, 0), giro = G.immunita.giro, prima = s.nemici.map(n => n.immune);
  for (const u of [...s.eroi, ...s.nemici]) { u.attesa = 100; }
  s.tempo = 99; s.eroi[0].attesa = 5; s.fase = 'avanza';
  R.avanza(s);
  assert.deepEqual(s.nemici.map(n => n.immune), prima.map(x => giro[(giro.indexOf(x) + 1) % giro.length]));
});
test('a un colpo del tipo a cui è immune un nemico non perde niente, né vita né scudo, e la luce non torna', () => {
  const s = dentro('giardino', 1, 0), n = s.nemici[0];
  tocca(s, 'lui');
  n.immune = 'fisico';
  const prima = [n.pv, n.scudo, ...s.eroi.map(e => e.pv + e.scudo)];
  assert.equal(R.dannoPrevisto(s, 'affondo', n), 0);
  assert.equal(R.esitoColpo(s, 'affondo', n), 'immune');
  assert.deepEqual(R.riverberoPrevisto(s, 'affondo', [n]), []);
  const ev = R.esegui(s, 'affondo', n.id);
  assert.deepEqual([n.pv, n.scudo, ...s.eroi.map(e => e.pv + e.scudo)], prima);
  assert.ok(ev.some(e => e.tipo === 'immune' && e.id === n.id));
});
test('la gilda si ferma sul suo elemento e passa con un altro', () => {
  const s = dentro('giardino', 1, 0, 'gilda'), n = s.nemici[0];
  const eroe = s.eroi.find(e => R.dati.personaggi[e.id].elemento === 'acqua'), mossa = R.dati.personaggi[eroe.id].skill[0];
  tocca(s, eroe.id);
  n.immune = 'acqua';
  assert.equal(R.dannoPrevisto(s, mossa, n), 0);
  n.immune = 'natura';
  assert.ok(R.dannoPrevisto(s, mossa, n) > 0);
});
test('una reazione non fa danni a chi è immune a uno dei suoi due elementi, e il fuoco non brucia chi è immune al fuoco', () => {
  const s = dentro('giardino', 1, 0), n = s.nemici[0];
  nudi(s);
  Object.assign(n, { immune: 'fuoco', fuoco: 3 });
  const prima = n.pv;
  subito(s, n);
  assert.equal(n.pv, prima);
  assert.equal(R.resiste(n, 'fuoco'), 1);
});
test('l\'auto non spreca i colpi su chi è immune se può colpire un altro', () => {
  const s = dentro('giardino', 1, 0);
  s.nemici.forEach((n, i) => { n.immune = i ? 'acqua' : 'fisico'; });
  nudi(s);
  s.nemici[0].pv = 5;
  tocca(s, 'lui', 0);
  assert.notEqual(R.sceltaAutomatica(s).bersaglio, s.nemici[0].id);
});

// --- Link ---
test('nella seconda metà la vita che un nemico perde dà +5% di attacco e di difesa a tutti gli altri, e si somma', () => {
  assert.deepEqual([G.link.attacco, G.link.difesa], [0.05, 0.05]);
  for (const zona of ZONE) {
    const s = dentro(zona, 3, 1), [n, ...altri] = s.nemici;
    nudi(s);
    assert.ok(altri.length);
    const difesa = altri.map(x => R.difesa(x)), danno = x => R.dannoNemico(s, x, { molt: 1 }, s.eroi[0], false, s.tempo), prima = altri.map(danno);
    R.ferisci(s, n, n.pvMax * G.link.parte * 2.01, [], { vero: true });
    assert.ok(!n.legame, 'non a sé stesso');
    altri.forEach((x, i) => {
      assert.equal(x.legame, 2);
      assert.ok(Math.abs(danno(x) / prima[i] - 1.1) < 0.01);
      assert.ok(Math.abs(R.difesa(x) - Math.min(G.link.tetto, difesa[i] + 0.1)) < 1e-9);
    });
  }
});
test('il danno che ferma lo scudo non rinforza nessuno, quello di più colpi si accumula, e c\'è un massimo', () => {
  const s = dentro('pozzo', 3, 1), [n, x] = s.nemici, colpo = n.pvMax * G.link.parte * 0.6 / (1 - R.difesa(n));
  n.scudo = 1e9;
  R.ferisci(s, n, colpo, []);
  assert.ok(!x.legame);
  nudi(s);
  const quarto = () => R.ferisci(s, n, n.pvMax * G.link.parte * 0.6, [], { vero: true });
  quarto(); assert.ok(!x.legame);
  quarto(); assert.equal(x.legame, 1);
  for (let i = 0; i < 40; i++) { n.pv = n.pvMax; quarto(); }
  assert.equal(x.legame, G.link.massimo);
});
// Tanto attacco quanto basta a togliere quella parte della vita a n con Fendente, senza critici
const picchia = (s, n, parte) => { const e = s.eroi.find(x => x.id === 'lui'); n.scudo = 0; e.critico = -9; e.attacco = n.pvMax * parte / R.dati.skill.fendente.molt / (1 - R.difesa(n)); tocca(s, 'lui'); return R.esegui(s, 'fendente', n.id); };
test('ogni link dato brucia chi ha attaccato: uno per ogni nemico rinforzato, e si somma', () => {
  const s = dentro('giardino', 3, 1, 'gilda'), [n, ...altri] = s.nemici, lui = s.eroi.find(e => e.id === 'lui');
  nudi(s);
  const ev = picchia(s, n, 0.3);
  assert.ok(altri.every(x => x.legame === 1));
  assert.equal(lui.scotta, altri.length * G.link.scotta);
  assert.deepEqual(ev.filter(x => x.tipo === 'debuff').map(x => [x.id, x.link, x.scotta]), [['lui', true, altri.length]]);
  assert.ok(s.eroi.every(e => e === lui || !e.scotta), 'solo chi ha attaccato');
  assert.ok(!ev.some(x => x.scotta === true), 'brucia dalla mossa dopo');
  altri.forEach(x => { x.scudo = 0; });
  const vita = lui.pv + lui.scudo, dopo = picchia(s, n, 0.3);
  assert.ok(dopo.some(x => x.tipo === 'danno' && x.id === 'lui' && x.scotta) && lui.pv + lui.scudo < vita);
  assert.equal(lui.scotta, altri.length * 2 - 1, 'un turno è passato, e i link nuovi si aggiungono');
});
test('la bruciatura dei link ha un massimo, una cura la toglie, e senza link non c\'è', () => {
  const s = dentro('giardino', 3, 1, 'gilda'), lui = s.eroi.find(e => e.id === 'lui');
  nudi(s);
  lui.scotta = G.link.scottaMassimo;
  picchia(s, s.nemici[0], 0.6);
  assert.equal(lui.scotta, G.link.scottaMassimo);
  tocca(s, 'chierica'); lui.pv -= 1;
  R.esegui(s, 'cura', 'lui');
  assert.equal(lui.scotta, 0);
  const altra = dentro('giardino', 3, 0);
  nudi(altra); altra.nemici.forEach(n => { n.immune = 'fuoco'; });
  picchia(altra, altra.nemici[0], 0.9);
  assert.equal(altra.eroi.find(e => e.id === 'lui').scotta, 0);
});
test('una ulti di John e Jane brucia tutti e due', () => {
  const s = dentro('giardino', 3, 1, 'gilda'), due = s.eroi.filter(e => ['lui', 'lei'].includes(e.id));
  nudi(s); s.energia = 1e6; s.fase = 'avanza';
  s.nemici.forEach(n => { n.marchiato = 1; n.pvMax = 1000; n.pv = 1000; });
  const id = s.ulti, b = R.bersagliValidi(s, id)[0];
  s.eroi.forEach(e => { e.critico = -9; });
  s.nemici.forEach(n => { n.pvMax = n.pv = Math.round(R.dannoPrevisto(s, id, b) * 2.5); });
  assert.ok(R.lanciaUlti(s, id, b.id).some(x => x.tipo === 'link'));
  assert.ok(R.vivi(s.nemici).length && due.every(e => e.scotta > 0));
});
test('nella prima metà niente link', () => {
  const s = dentro('pozzo', 3, 0), [n, x] = s.nemici;
  nudi(s);
  R.ferisci(s, n, n.pvMax * 0.7, [], { vero: true });
  assert.ok(!x.legame);
});

// --- Guardiani e boss ---
test('guardiani e boss hanno scudo e link, si curano dal 20% al 40% e possono prendere un alleato', () => {
  assert.deepEqual(G.rinascita, { sotto: 0.2, a: 0.4 });
  for (const id of [...GUARDIANI, ...BOSS]) {
    const d = DATI.nemici[id];
    assert.ok(d.cupola && d.link && d.rinasce === 'una', id);
    assert.ok(azioni(id).some(a => di(a).tipo === 'prende'), id);
  }
});
test('il boss ne prende uno nella prima fase e due nella seconda, il guardiano sempre uno', () => {
  const quanti = (id, fase) => azioni(id, fase).filter(a => di(a).tipo === 'prende').map(a => di(a).quanti);
  assert.deepEqual([quanti('giardiniera', 0), quanti('giardiniera', 1)], [[1], [2]]);
  assert.deepEqual([0, 1, 2, 3].map(b => quanti('custode', b)), [[1], [1], [2], [2]]);
  for (const id of GUARDIANI) assert.deepEqual([quanti(id, 0), quanti(id, 1)], [[1], [1]], id);
});
test('nella seconda fase il guardiano chiama quattro leonesse, il boss un guardiano', () => {
  const chiama = (id, fase) => azioni(id, fase).map(di).filter(a => a.unaVolta);
  for (const id of GUARDIANI) { const [a] = chiama(id, 1); assert.deepEqual([a.chi, a.quanti], ['leonessa', 4], id); assert.equal(chiama(id, 0).length, 0); }
  assert.ok(GUARDIANI.includes(chiama('giardiniera', 1)[0].chi) && !chiama('giardiniera', 0).length);
  assert.deepEqual([2, 3].map(b => GUARDIANI.includes(chiama('custode', b)[0].chi)), [true, true]);
});
function conAzione(zona, k, meta, voluta, barra = 2) {
  const s = dentro(zona, piano(zona, k), meta), n = s.nemici[0], d = DATI.nemici[n.tipo];
  if (k === 'raro') n.barra = barra;
  const schema = d.atti ? d.atti[n.barra - 1] : n.faseDue ? d.fase2.schema : d.schema;
  n.turni = schema.findIndex(a => voluta(di(a)));
  assert.ok(n.turni >= 0);
  return { s, n };
}
test('quattro leonesse arrivano insieme, con lo scudo, una volta sola', () => {
  for (const zona of ZONE) {
    const { s, n } = conAzione(zona, 'raro', 0, a => a.unaVolta), turni = n.turni;
    subito(s, n);
    const loro = s.nemici.filter(x => x.tipo === 'leonessa');
    assert.equal(loro.length, 4);
    for (const x of loro) { assert.ok(x.scudo > 0 && x.evocato && x.pv > 1000); assert.equal(x.scudo, R.scudoMassimo(s, x)); }
    assert.equal(new Set(loro.map(x => x.lettera)).size, 4);
    for (const x of loro) x.pv = 0;
    n.turni = turni;
    subito(s, n);
    if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    assert.equal(R.vivi(s.nemici).length, 1);
  }
});
test('il boss richiama il guardiano, più debole e con una barra sola', () => {
  for (const [zona, meta] of [['giardino', 1], ['pozzo', 2], ['pozzo', 3]]) {
    const { s, n } = conAzione(zona, 'ultimo', meta, a => a.unaVolta);
    subito(s, n);
    const g = s.nemici.find(x => GUARDIANI.includes(x.tipo));
    assert.ok(g && g.scudo > 0 && g.evocato && g.pvMax < n.pvMax);
    assert.equal(g.scudo, R.scudoMassimo(s, g));
    g.scudo = 0;
    R.ferisci(s, g, g.pvMax * 50, []);
    assert.equal(g.pv, 0);
  }
});
const inMano = s => s.nemici.filter(n => n.chi && n.pv > 0);
const conPreso = () => { const x = conAzione('giardino', 'raro', 0, a => a.tipo === 'prende'); x.ev = subito(x.s, x.n); [x.u] = inMano(x.s); x.e = x.s.eroi.find(e => e.id === x.u.chi); return x; };
test('chi è preso passa tra i nemici, con una vita sua, e resta lì a colpire la squadra', () => {
  const { s, n } = conAzione('giardino', 'raro', 0, a => a.tipo === 'prende'), previsto = R.previsioni(s)[n.id], quanti = s.nemici.length;
  assert.equal(previsto.tipo, 'prende');
  const ev = subito(s, n), presi = s.eroi.filter(e => e.preso), [u] = inMano(s);
  assert.deepEqual(presi.map(e => e.id), previsto.presi);
  assert.equal(presi.length, 1);
  assert.notEqual(R.dati.personaggi[presi[0].id].ruolo, 'healer', 'chi cura non si prende');
  assert.equal(s.nemici.length, quanti + 1);
  assert.equal(u.chi, presi[0].id);
  assert.equal(presi[0].pv, 0);
  assert.equal(u.pvMax, Math.round(n.pvMax * G.presi.vita));
  assert.ok(!u.scudo && Math.abs(u.attacco - n.attacco * G.presi.attacco) < 1);
  assert.deepEqual(ev.filter(e => e.tipo === 'preso').map(e => [e.id, e.da, e.unita.id]), [[u.chi, n.id, u.id]]);
  const altri = s.eroi.filter(x => !x.preso), somma = () => altri.reduce((t, x) => t + x.pv + x.scudo, 0);
  for (let i = 0; i < 4; i++) {
    const prima = somma();
    altri.forEach(e => { e.pv = e.pvMax; });
    const piene = somma();
    subito(s, u);
    assert.ok(somma() < piene, `turno ${i}, ${prima}`);
    assert.ok(u.pv > 0 && presi[0].preso, 'non torna da solo');
  }
});
test('battuto, torna in squadra con metà vita, e aspetta il suo turno', () => {
  const { s, u, e } = conPreso(), ev = [];
  R.ferisci(s, u, u.pvMax * 50, ev);
  assert.equal(inMano(s).length, 0);
  assert.equal(e.preso, 0);
  assert.equal(e.pv, Math.round(e.pvMax * G.presi.torna));
  assert.equal(G.presi.torna, 0.5);
  assert.ok(e.attesa > 0);
  assert.deepEqual(ev.filter(x => ['morte', 'liberato'].includes(x.tipo)).map(x => [x.tipo, x.id]), [['morte', u.id], ['liberato', e.id]]);
  assert.ok(s.nemici.some(n => n.pv > 0) && R.inCorso(s), 'lo scontro continua');
});
test('chi è preso non si cura, non agisce con la squadra e non lancia ulti', () => {
  const { s, e } = conPreso();
  s.energia = 1e6;
  tocca(s, 'chierica');
  for (const k of Object.keys(R.dati.skill)) assert.ok(!R.bersagliValidi(s, k).some(x => x.id === e.id), k);
  s.eroi.forEach(x => { x.pv = Math.min(x.pv, 1e9); });
  if (['lui', 'lei'].includes(e.id)) assert.equal(R.bloccoUlti(s, s.ulti), 'preso');
  e.attesa = 0; s.fase = 'avanza'; s.attore = null;
  R.avanza(s);
  assert.notEqual(s.attore, e.id);
  assert.ok(e.preso && e.pv === 0);
});
test('nessuno passa danni in rinforzo a chi è preso, e i suoi non rinforzano gli altri', () => {
  const { s, n, u } = conPreso();
  n.scudo = 0;
  R.ferisci(s, u, u.pvMax * 0.6, []);
  assert.ok(!n.legame);
  R.ferisci(s, n, n.pvMax * 0.3, []);
  assert.ok(!u.legame);
});
test('caduto chi li ha presi, tornano, e nello scontro dopo nessuno è preso', () => {
  const { s, n, u, e } = conPreso(), ev = [];
  n.scudo = 0; n.barra = 2; n.pv = 1;
  R.ferisci(s, n, 1e9, ev);
  assert.equal(u.pv, 0);
  assert.equal(e.pv, Math.round(e.pvMax * G.presi.torna));
  assert.ok(s.eroi.every(x => !x.preso));
});
test('ne tiene al massimo quanti dice la sua azione', () => {
  const { s, n } = conPreso();
  assert.notEqual(R.previsioni(s)[n.id].tipo, 'prende');
  for (let i = 0; i < 6 && s.fase !== 'persa'; i++) { s.eroi.forEach(e => { if (!e.preso) e.pv = e.pvMax; }); subito(s, n); }
  assert.equal(inMano(s).length, 1);
});
test('con uno preso si salva e si riprende uguale; da prima della versione 40 la run con la gilda si chiude', () => {
  const { s } = conPreso(), p = pronti('giardino'), testo = R.scriviSalvataggio(p, {}, s);
  const letto = R.leggiSalvataggio(testo);
  assert.ok(letto.run);
  assert.deepEqual(letto.run.nemici, JSON.parse(JSON.stringify(s.nemici)));
  const rotto = JSON.parse(testo);
  rotto.run.nemici.find(n => n.chi).chi = 'nessuno';
  assert.ok(!R.leggiSalvataggio(JSON.stringify(rotto))?.run);
  const vecchia = dentro('giardino', piano('giardino', 'raro'), 0);
  vecchia.eroi[0].preso = 2;
  const v = JSON.parse(R.scriviSalvataggio(p, {}, vecchia));
  primaDeiLivelli(DATI, v).versione = 36;
  const dopo = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(dopo.convertito && dopo.run === null, 'la gilda riparte da zero');
});
test('il boss non prende nessuno se così resterebbero in meno di due', () => {
  const { s, n } = conAzione('giardino', 'raro', 0, a => a.tipo === 'prende');
  s.eroi.slice(2).forEach(e => { e.pv = 0; });
  assert.notEqual(R.previsioni(s)[n.id].tipo, 'prende');
});
test('un guardiano sotto al 20% si cura fino al 40%, una volta per barra', () => {
  const s = dentro('pozzo', piano('pozzo', 'raro'), 0), n = s.nemici[0], ferito = () => { n.scudo = 0; n.pv = Math.round(n.pvMax * 0.25); tocca(s, 'lui'); s.eroi.find(e => e.id === 'lui').attacco = n.pvMax * 0.1 / R.dati.skill.fendente.molt / (1 - R.difesa(n)); s.eroi.forEach(e => { e.critico = -9; }); R.esegui(s, 'fendente', n.id); };
  ferito();
  assert.equal(n.pv, Math.round(n.pvMax * 0.4));
  ferito();
  assert.ok(n.pv < n.pvMax * 0.2, 'la seconda volta no');
});
test('la pagina prima del piano dice la regola di ogni metà', () => {
  for (const zona of ZONE) {
    const s = R.iniziaRun(pronti(zona), 7, false, zona);
    assert.deepEqual(R.mete(s).map(m => m.regola), ['immuni', 'link']);
  }
});
test('i testi nuovi ci sono in tutte e due le lingue', () => {
  for (const l of ['en', 'it']) {
    for (const id of [...GUARDIANI, ...BOSS]) for (const a of azioni(id)) assert.ok(TESTI[l].azioniNemici[a], `${l} ${a}`);
    assert.ok(TESTI[l].nemici.preso.nome);
    for (const zona of ZONE) assert.match(TESTI[l].regioni[zona].testo, l === 'en' ? /immun/i : /immun/i);
  }
});
