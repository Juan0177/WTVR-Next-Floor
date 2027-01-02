// Le armi alternative: una a testa, in negozio dopo la gilda. node --test prove/armi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { TESTI, DATI, R, schermata } = require('./schermata'), { gildaCresciuta } = require('./carica'), D = R.dati;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const ARMI = Object.keys(D.gear).filter(id => D.gear[id].dopoGilda), TUTTI = Object.keys(D.personaggi), SEI = Object.keys(DATI.gilda.personaggi), di = id => ARMI.find(a => D.gear[a].per === id);
function finita(gilda = true) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo || DATI.personaggi[id]?.comprabile);
  Object.assign(p, { oro: 1e6, quest: 3, ingaggi: [...R.capitoli] });
  for (const id in p.gear) if (D.gear[id].iniziale) p.gear[id] = D.gear[id].livelli.length;
  if (gilda) { require('./carica').sede(R, p); for (const id of SEI) assert.ok(R.arruola(p, id)); gildaCresciuta(R, p); }
  return p;
}
const conArma = (p, id) => { while (R.compra(p, di(id))); assert.ok(R.equipaggia(p, di(id))); return p; };

test('una a testa per tutti, e nessuna in negozio prima della gilda', () => {
  assert.deepEqual(ARMI.map(a => D.gear[a].per).sort(), [...TUTTI].sort());
  const prima = finita(false), dopo = finita();
  for (const id of TUTTI) {
    assert.ok(!R.inNegozio(prima, id).includes(di(id)), id);
    assert.ok(R.inNegozio(dopo, id).includes(di(id)), id);
  }
  assert.equal(R.compra(prima, 'spadone'), false);
});
test('si comprano un livello alla volta, e chi arriva nella gilda non ce l\'ha già', () => {
  const p = finita();
  for (const id of TUTTI) {
    const arma = di(id), { oro } = p, { prezzo } = R.prossimoLivello(p, arma);
    assert.equal(p.gear[arma], 0, arma);
    assert.equal(R.equipaggia(p, arma), false);
    assert.ok(R.compra(p, arma));
    assert.deepEqual([p.gear[arma], oro - p.oro], [1, prezzo]);
    for (const livello of [2, 3, 4]) { assert.ok(R.compra(p, arma)); assert.equal(p.gear[arma], livello); }
    assert.equal(R.compra(p, arma), false);
  }
});
test('ognuna è forte in una cosa e debole in un\'altra', () => {
  const prima = finita(), dopo = finita();
  for (const id of TUTTI) conArma(dopo, id);
  const run = R.runDiProva;
  // Quanta vita torna davvero a Linda con Risciacquo: il numero scritto è una percentuale intera, e la differenza può starci dentro
  const lavati = (s, e) => { e.pv = 1; Object.assign(s, { fase: 'azione', attore: 'linda', punti: 3 }); assert.ok(R.esegui(s, 'risciacquo', 'linda')); return (e.pv - 1) / e.pvMax; };
  const valori = (p, id) => {
    const s = run(p, id), d = D.personaggi[id], e = R.unita(s, id), [a, b, c] = d.skill.map(k => R.valoriSkill(s, id, k)), passiva = R.valoriPassiva(s, id, d.passiva), u = R.ultiDi(id) && R.valoriUlti(s, R.ultiDi(id));
    return { e, a, b, c, passiva, u, critico: R.criticoDi(p, id), brace: id === 'fuochista' && R.dannoBraci(s, 1), lavati: id === 'linda' && lavati(s, e) };
  };
  const cresce = (id, f) => { const [x, y] = [prima, dopo].map(p => f(valori(p, id))); assert.ok(y > x, `${id}: ${x} -> ${y}`); }, cala = (id, f) => { const [x, y] = [prima, dopo].map(p => f(valori(p, id))); assert.ok(y < x, `${id}: ${x} -> ${y}`); };
  cresce('lui', v => v.b.danno); cala('lui', v => v.e.velocita);
  cresce('lei', v => v.e.velocita); cala('lei', v => v.a.danno);
  cresce('chierica', v => v.a.danno); cala('chierica', v => v.b.cura); cala('chierica', v => v.a.cura);
  cresce('pietra', v => v.passiva.percento); cala('pietra', v => v.a.danno);
  cresce('gladiatrice', v => v.passiva.danno); cala('gladiatrice', v => v.a.danno);
  cresce('fuochista', v => v.brace); cala('fuochista', v => v.e.pvMax);
  cresce('assassino', v => v.u.tetto); cala('assassino', v => v.a.danno);
  cala('vera', v => v.a.danno);
  cresce('marina', v => v.b.scudo); cresce('marina', v => v.u.scudo); cala('marina', v => v.e.velocita);
  cresce('selva', v => v.b.percento); cresce('selva', v => v.c.percento); cala('selva', v => v.a.danno);
  cresce('tullio', v => v.e.velocita); cala('tullio', v => v.e.pvMax);
  cresce('nerina', v => v.u.danno); cala('nerina', v => v.passiva.danno);
  cresce('juan', v => v.critico.molt); 
  cresce('cesira', v => v.c.danno); cala('cesira', v => v.passiva.scudo);
  cresce('linda', v => v.e.velocita); cala('linda', v => v.lavati);
  cresce('nilo', v => v.b.corda); cala('nilo', v => v.a.danno);
  cresce('zeno', v => v.e.velocita); cala('zeno', v => v.a.danno);
  const critico = id => D.gear[id].livelli.at(-1).critico;
  assert.ok(critico('lanciaSpezzata') < critico('giostra'));
});
test('Acciarino: le reazioni di Vera fanno più danni, i suoi colpi meno', () => {
  const danno = p => {
    const s = R.iniziaGilda(p, 5, 'cripta', ['vera']), n = s.nemici[0], [vera] = s.eroi;
    s.nemici = [n];
    Object.assign(n, { traccia: 'acqua', pv: 1e9, pvMax: 1e9 });
    vera.critico = -1;
    Object.assign(s, { fase: 'azione', attore: 'vera', punti: 3 });
    const colpi = R.esegui(s, 'dardo', n.id).filter(e => e.tipo === 'danno' && e.id === n.id).map(e => e.valore);
    assert.equal(colpi.length, 2);
    return colpi;
  };
  const [[colpo, reazione], [colpoDopo, reazioneDopo]] = [finita(), conArma(finita(), 'vera')].map(danno);
  assert.ok(Math.abs(colpoDopo / colpo - 0.7) < 0.02, `${colpo} -> ${colpoDopo}`);
  assert.ok(Math.abs(reazioneDopo / reazione - 1.35) < 0.02, `${reazione} -> ${reazioneDopo}`);
});
test('le ombre del cimitero non si adeguano ai difetti di queste armi', () => {
  const misura = id => { const p = finita(), s = q => R.iniziaOmbra(q, 1, 'custode', D.personaggi[id] && SEI.includes(id) ? SEI.slice(0, DATI.gilda.massimo) : undefined).misura; return [s(p), s(conArma(p, id))]; };
  for (const id of ['selva', 'pietra', 'lei']) { const [a, b] = misura(id); assert.ok(b.vita > a.vita * 0.97, `${id}: ${a.vita} -> ${b.vita}`); }
  const [a, b] = misura('tullio');
  assert.ok(Math.abs(b.danno / a.danno - 1) < 0.01, `${a.danno} -> ${b.danno}`);
});
test('i salvataggi di prima si aprono, anche con una run in corso', () => {
  const p = finita(), s = R.iniziaRun(p, 3, false, 'tribunale'), testo = JSON.parse(R.scriviSalvataggio(p, {}, s));
  testo.versione = 34;
  for (const a of ARMI) delete testo.progressi.gear[a];
  const via = e => { for (const k of Object.keys(e)) if (/^piu[A-Z]/.test(k)) { delete e[k]; delete e.basi[k]; } };
  testo.run.eroi.forEach(via);
  const letto = R.leggiSalvataggio(JSON.stringify(testo));
  assert.ok(letto.run, 'la run si riprende');
  for (const a of ARMI) assert.equal(letto.progressi.gear[a], 0, a);
  const conTutte = finita(); for (const id of TUTTI) conArma(conTutte, id);
  const di2 = R.leggiSalvataggio(R.scriviSalvataggio(conTutte, {}, R.iniziaRun(conTutte, 4, false, 'giardino')));
  assert.ok(di2.run);
  assert.deepEqual(di2.progressi.equip, conTutte.equip);
});
for (const lingua of Object.keys(TESTI)) test(`negozio e scheda dicono che cosa fanno, senza "+-" (${lingua})`, () => {
  for (const [largo, alto] of [[1280, 720], [360, 640]]) for (const id of TUTTI) for (const pagina of ['negozio', 'eroi']) {
    const S = schermata(lingua, largo, alto, s => s[pagina](s.corpo, s.partita));
    Object.assign(S.partita.progressi, conArma(finita(), id));
    S.partita.squadra.scelta = true; S.ramo = id; S.rifai();
    const scritte = S.corpo.scritte.map(t => t.t), nome = S.partita.t('gear.' + di(id));
    assert.ok(scritte.join(' ').includes(nome), `${pagina} ${id}`);
    assert.ok(!scritte.some(t => t.includes('+-') || t.includes('undefined') || t.includes('{')), `${pagina} ${id}`);
  }
});
