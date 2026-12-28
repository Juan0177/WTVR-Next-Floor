// Lo skill tree dei sei della gilda: node --test prove/nodi-gilda.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), R = creaRegole(DATI), G = DATI.gilda, TUTTI = Object.keys(G.personaggi), grandi = Object.keys(G.nodi).filter(id => !G.nodi[id].piccolo);
const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} contro ${b}`), copia = x => JSON.parse(JSON.stringify(x)), base = id => G.skill[id] || G.ulti[id] || G.passive[id];
function scontro(nodi = [], quanti = 3) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  p.nodi = nodi;
  const s = R.iniziaGilda(p, 7, 'cripta', TUTTI), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 100, mira: 'vera', attesa: 50 }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, pv: 1000, pvMax: 1000, attacco: 100 });
  return { s, n: s.nemici[0], n2: s.nemici[1], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const usa = (s, chi, skill, b) => { Object.assign(s, { fase: 'azione', attore: chi, punti: 3 }); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, skill); return ev; };
const lancia = (s, chi) => { s.eroi.find(e => e.id === chi).energia = 1000; Object.assign(s, { fase: 'azione', attore: 'vera', punti: 3 }); const ev = R.lanciaUlti(s, R.ultiDi(chi)); assert.ok(ev, chi); return ev; };
const danno = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id).reduce((t, e) => t + e.valore, 0);
// La stessa cosa senza e con il nodo
const due = (nodo, fai) => [fai(scontro()), fai(scontro([nodo]))], di = id => G.nodi[id].ritocca;

test('quattro nodi grandi a testa, che ritoccano una mossa sua, più quelli piccoli di statistiche', () => {
  for (const id of TUTTI) {
    const suoi = grandi.filter(n => G.nodi[n].ramo === id), { skill, passiva } = G.personaggi[id];
    assert.equal(suoi.length, 4, id);
    assert.equal(new Set(suoi.map(n => di(n).mossa)).size, 4, id);
    for (const n of suoi) assert.ok([...skill, passiva, R.ultiDi(id)].includes(di(n).mossa), n);
    assert.ok(Object.values(G.nodi).some(n => n.ramo === id && n.piccolo), id);
  }
  for (const [id, n] of Object.entries(G.nodi)) { assert.ok(!DATI.nodi[id], id); assert.ok(n.dopo === null || G.nodi[n.dopo].ramo === n.ramo, id); }
});
test('la storia non li conosce: né rami, né nodi da comprare, né effetti nelle sue run', () => {
  const p = R.nuoviProgressi();
  p.essenza = 1e6;
  assert.ok(!R.rami(p).some(r => TUTTI.includes(r)));
  for (const id of grandi) assert.ok(!R.sbloccabile(p, id), id);
  p.nodi = [...grandi];
  assert.deepEqual(R.iniziaRun(p, 1, false).nodi, []);
});
test('i nodi piccoli alzano le statistiche di chi li ha', () => {
  const p = R.nuoviProgressi(), prima = R.statistiche(p, 'vera', 1).attacco;
  p.nodi = Object.keys(G.nodi).filter(id => G.nodi[id].ramo === 'vera' && G.nodi[id].stat?.attacco);
  assert.ok(p.nodi.length > 0 && R.statistiche(p, 'vera', 1).attacco > prima);
});
test('testi in inglese e in italiano, con i numeri di prima e di dopo', () => {
  for (const lingua of ['en', 'it']) for (const id of Object.keys(G.nodi)) {
    const { nome, testo } = TESTI[lingua].gilda.nodi[id] || {}, scritto = testo && traduci(lingua, `gilda.nodi.${id}.testo`, R.valoriNodo(id));
    assert.ok(nome && scritto, `${lingua}: ${id}`);
    assert.doesNotMatch(scritto, /undefined|NaN|[{}]/, `${lingua}: ${id}`);
  }
});
test('la descrizione di una mossa conta i nodi', () => {
  const { s } = scontro(grandi), v = scontro().s;
  assert.ok(R.valoriSkill(s, 'vera', 'vampata').danno > R.valoriSkill(v, 'vera', 'vampata').danno);
  assert.ok(R.valoriSkill(s, 'marina', 'marea').scudo > R.valoriSkill(v, 'marina', 'marea').scudo);
  assert.equal(R.valoriSkill(s, 'selva', 'germogli').rigenera, di('germogliLunghi').rigenera);
  assert.equal(R.valoriPassiva(s, 'tullio', 'tuono').colpi, di('quartoTuono').colpi);
  assert.equal(R.valoriPassiva(s, 'nerina', 'sporeVive').massimo, di('sporeTante').massimo);
  assert.equal(R.valoriPassiva(s, 'vera', 'miccia').percento, di('micciaRapida').danno * 100);
  assert.equal(R.valoriUlti(s, 'primavera').percentoRialza, di('primaveraPiena').rialza * 100);
  assert.equal(R.qualeTesto(s, 'marea'), 'testo');
});

for (const [nodo, chi] of [['vampataLarga', 'vera'], ['innescoForte', 'vera'], ['ondaPesante', 'marina'], ['risaccaPiena', 'dario']]) test(`${nodo}: la mossa fa più danni`, () => {
  const [prima, dopo] = due(nodo, ({ s, n }) => danno(usa(s, chi, di(nodo).mossa, n), 'p0'));
  vicino(dopo, prima * di(nodo).molt / base(di(nodo).mossa).molt);
});
test('micciaRapida: reazioni di Vera più forti', () => {
  const [prima, dopo] = due('micciaRapida', ({ s, n }) => { n.traccia = 'acqua'; return usa(s, 'vera', 'dardo', n).filter(e => e.tipo === 'danno' && e.reazione).reduce((t, e) => t + e.valore, 0); });
  assert.ok(prima > 0);
  vicino(dopo, prima * (1 + di('micciaRapida').danno) / (1 + G.passive.miccia.danno));
});
for (const [nodo, chi] of [['soleFermo', 'vera'], ['temporaleFermo', 'tullio']]) test(`${nodo}: la traccia resta dopo la reazione della ulti`, () => {
  const traccia = ({ s, n, tullio }) => { if (chi !== 'tullio') tullio.tuono = 0; for (const x of s.nemici) x.traccia = 'acqua'; lancia(s, chi); return n.traccia; };
  assert.deepEqual(due(nodo, traccia), ['', G.personaggi[chi].elemento]);
});
test('stoccataFerma: la traccia di Dario resta dopo la reazione', () => {
  assert.deepEqual(due('stoccataFerma', ({ s, n, tullio }) => { tullio.tuono = 0; n.traccia = 'fuoco'; usa(s, 'dario', 'stoccata', n); return n.traccia; }), ['', 'acqua']);
});
for (const nodo of ['mareaAlta', 'mareggiataPiena']) test(`${nodo}: scudo più grande`, () => {
  const [prima, dopo] = due(nodo, x => { nodo === 'mareaAlta' ? usa(x.s, 'marina', 'marea') : lancia(x.s, 'marina'); return x.vera.scudo; });
  vicino(dopo, prima * di(nodo).scuda / base(di(nodo).mossa).scuda);
});
test('richiamoUmido: lascia Acqua a chi non ha tracce', () => {
  assert.deepEqual(due('richiamoUmido', ({ s, n, n2, marina }) => { n2.traccia = 'fuoco'; usa(s, 'marina', 'richiamo', marina); return n.traccia + n2.traccia; }), ['fuoco', 'acquafuoco']);
});
test('i nodi di Selva: più turni, più cure, Fioritura più forte, caduti rialzati con più vita', () => {
  assert.deepEqual(due('germogliLunghi', x => { usa(x.s, 'selva', 'germogli'); return x.vera.germogli; }), [G.skill.germogli.rigenera, di('germogliLunghi').rigenera]);
  assert.deepEqual(due('linfaDoppia', x => { x.vera.pv = 100; usa(x.s, 'selva', 'linfaViva', x.vera); return x.vera.pv - 100; }), [G.skill.linfaViva.rimargina * 1000, di('linfaDoppia').rimargina * 1000]);
  const [prima, dopo] = due('radiciLarghe', x => { x.vera.pv = 100; x.n.traccia = 'acqua'; usa(x.s, 'selva', 'spina', x.n); return x.vera.pv - 100; });
  vicino(dopo, prima * (1 + di('radiciLarghe').fioritura) / (1 + G.passive.radici.fioritura));
  assert.deepEqual(due('primaveraPiena', x => { x.dario.pv = 0; lancia(x.s, 'selva'); return x.dario.pv; }), [G.ulti.primavera.rialza * 1000, di('primaveraPiena').rialza * 1000]);
});
test('i nodi di Tullio: un Tuono in più, Catena più forte sugli altri, Sovraccarico più lungo', () => {
  assert.deepEqual(due('quartoTuono', x => { lancia(x.s, 'tullio'); return x.tullio.tuono; }), [G.passive.tuono.colpi, di('quartoTuono').colpi]);
  assert.equal(scontro(['quartoTuono']).tullio.tuono, di('quartoTuono').colpi);
  const [prima, dopo] = due('catenaLunga', ({ s, n, n2 }) => { n2.traccia = 'fulmine'; return danno(usa(s, 'tullio', 'catena', n), 'p1'); });
  vicino(dopo, prima * di('catenaLunga').salta / G.skill.catena.salta);
  assert.deepEqual(due('sovraccaricoLungo', x => { usa(x.s, 'tullio', 'sovraccarico', x.tullio); return x.tullio.sovraccarico; }), [G.skill.sovraccarico.sovraccarica, di('sovraccaricoLungo').sovraccarica]);
});
test('i nodi di Nerina: più spore, un massimo più alto, e il Raccolto ne lascia', () => {
  assert.deepEqual(due('nubeFitta', x => { usa(x.s, 'nerina', 'nube'); return x.n.spore; }), [G.skill.nube.spore, di('nubeFitta').spore]);
  assert.deepEqual(due('epidemiaPiena', x => { lancia(x.s, 'nerina'); return x.n.spore; }), [G.ulti.epidemia.spore, di('epidemiaPiena').spore]);
  assert.deepEqual(due('sporeTante', x => { for (let i = 0; i < 6; i++) usa(x.s, 'nerina', 'nube'); return x.n.spore; }), [G.passive.sporeVive.massimo, di('sporeTante').massimo]);
  assert.deepEqual(due('raccoltoParco', x => { x.n.spore = 5; usa(x.s, 'nerina', 'raccolto', x.n); return x.n.spore; }), [0, di('raccoltoParco').lascia]);
  const x = scontro(['raccoltoParco']); x.n.spore = 1; usa(x.s, 'nerina', 'raccolto', x.n); assert.equal(x.n.spore, 1, 'non ne aggiunge');
});
test('i nodi di Dario: verde più largo, e il Gorgo rende un punto', () => {
  const verde = x => { x.vera.protetto = 1; for (const u of [...x.s.eroi, ...x.s.nemici]) u.attesa = 500; Object.assign(x.n, { attesa: 1, mira: 'vera' }); Object.assign(x.s, { fase: 'avanza', attore: null }); R.avanza(x.s); assert.ok(x.s.parata, 'si para'); return x.s.parata; };
  const [prima, dopo] = due('occhioAcqua', verde), larghezza = p => p.centro ?? p.verde;
  assert.ok(larghezza(dopo) > larghezza(prima), JSON.stringify([prima, dopo]));
  assert.deepEqual(due('gorgoRende', x => { x.s.eroi.find(e => e.id === 'dario').energia = 1000; Object.assign(x.s, { fase: 'azione', attore: 'vera', punti: 2 }); R.lanciaUlti(x.s, 'gorgo'); return x.s.punti; }), [2, 2 + di('gorgoRende').rende]);
});
