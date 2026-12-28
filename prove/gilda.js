// Selva, Tullio, Nerina e Dario, il gear della gilda e la squadra da sei. Elementi, reazioni, Vera e Marina stanno in elementi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')();
const R = creaRegole(DATI), G = DATI.gilda, { reazioni: REA } = DATI.elementi, TUTTI = Object.keys(G.personaggi);
const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} contro ${b}`), copia = x => JSON.parse(JSON.stringify(x));
function progressi() {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  return p;
}
function scontro(quanti = 3, ids = TUTTI) {
  const s = R.iniziaGilda(progressi(), 7, 'cripta', ids), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 100, mira: ids[0], attesa: 50 }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, pv: 1000, pvMax: 1000, attacco: 100 });
  return { s, n: s.nemici[0], n2: s.nemici[1], n3: s.nemici[2], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 3; };
function usa(s, chi, skill, b) { tocca(s, chi); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill} non si può usare`); return ev; }
const reazioni = ev => ev.filter(e => e.tipo === 'reazione').map(e => e.reazione), danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id);
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const lancia = (s, chi) => { s.eroi.find(e => e.id === chi).energia = 1000; tocca(s, 'vera'); const ev = R.lanciaUlti(s, R.ultiDi(chi)); assert.ok(ev); return ev; };
const S = G.skill, P = G.passive;

test('sei personaggi, tutti i ruoli, i quattro elementi, una ulti a testa', () => {
  assert.equal(TUTTI.length, G.massimo);
  assert.equal(new Set(TUTTI.map(id => G.personaggi[id].ruolo)).size, 6);
  assert.deepEqual([...new Set(TUTTI.map(id => G.personaggi[id].elemento))].sort(), [...new Set(Object.values(REA).flatMap(k => k.tra))].sort());
  for (const id of TUTTI) { assert.ok(R.ultiDi(id), id); assert.equal(G.personaggi[id].skill.length, 3); }
  assert.equal(R.puntiMassimi(scontro().s), 7);
});

test('Selva, Germogli: cura tutti a ogni loro turno, per i turni scritti', () => {
  const { s, vera } = scontro(1), quanto = 1000 * S.germogli.parte;
  usa(s, 'selva', 'germogli');
  vera.pv = 100;
  for (let i = 1; i <= S.germogli.rigenera; i++) { agisce(s, vera); vicino(vera.pv, 100 + quanto * i); }
  agisce(s, vera);
  vicino(vera.pv, 100 + quanto * S.germogli.rigenera);
});

test('Selva, Linfa viva: cura uno solo di una parte della sua vita, senza scudi', () => {
  const { s, vera, marina } = scontro(1);
  vera.pv = marina.pv = 100;
  tocca(s, 'selva');
  assert.equal(R.previstoAlleati(s, 'linfaViva').find(x => x.id === 'vera').cura, 1000 * S.linfaViva.rimargina);
  R.esegui(s, 'linfaViva', 'vera');
  assert.deepEqual([vera.pv, marina.pv], [100 + 1000 * S.linfaViva.rimargina, 100]);
  vera.pv = 1000;
  usa(s, 'selva', 'linfaViva', vera);
  assert.equal(vera.scudo, 0);
});

test('Selva, Radici profonde: la Fioritura di chiunque cura di più, finché lei è in piedi', () => {
  const cura = viva => { const { s, n, vera, marina, selva } = scontro(1); n.traccia = 'natura'; vera.pv = 1; if (!viva) selva.pv = 0; usa(s, 'marina', 'onda', n); assert.ok(marina); return vera.pv - 1; };
  vicino(cura(false), 1000 * REA.fioritura.cura);
  vicino(cura(true), 1000 * REA.fioritura.cura * (1 + P.radici.fioritura));
});

test('Selva, Primavera: cura, rialza chi è caduto e lascia la traccia a chi non ne ha', () => {
  const { s, vera, dario, n, n2 } = scontro(2);
  vera.pv = 100; dario.pv = 0; n.traccia = 'fuoco';
  const ev = lancia(s, 'selva');
  vicino(vera.pv, 100 + 1000 * G.ulti.primavera.curaParte);
  vicino(dario.pv, 1000 * G.ulti.primavera.rialza);
  assert.deepEqual([n.traccia, n2.traccia], ['fuoco', 'natura']);
  assert.deepEqual(reazioni(ev), []);
});

test('Tullio, Tuono: colpisce subito dopo la reazione di un altro, con il suo elemento, e si ricarica al suo turno', () => {
  const { s, n, tullio } = scontro(1);
  n.traccia = 'acqua';
  const ev = usa(s, 'vera', 'dardo', n), risposta = ev.find(e => e.tipo === 'risposta');
  assert.deepEqual([risposta.id, risposta.risposta, risposta.bersagli], ['tullio', 'tuono', [n.id]]);
  vicino(danni(ev, n.id).at(-1).valore, 100 * P.tuono.molt);
  assert.equal(n.traccia, 'fulmine');
  assert.equal(tullio.tuono, P.tuono.colpi - 1);
  agisce(s, tullio);
  assert.equal(tullio.tuono, P.tuono.colpi);
});

test('Tullio, Tuono: può reagire a sua volta, ma non risponde a sé stesso; a colpi finiti sta fermo', () => {
  const { s, n, tullio } = scontro(1);
  n.traccia = 'acqua';
  const ev = usa(s, 'vera', 'innesco', n);    // la traccia di Fuoco resta: Tullio ci fa la Detonazione
  assert.deepEqual(reazioni(ev), ['vapore', 'detonazione']);
  assert.equal(ev.filter(e => e.risposta === 'tuono').length, 1);
  assert.equal(s.risonanza, 2);
  tullio.tuono = 0; n.traccia = 'acqua';
  assert.equal(usa(s, 'vera', 'dardo', n).filter(e => e.tipo === 'risposta').length, 0);
});

test('Tullio, Catena: colpisce anche chi ha una traccia, con meno forza, e l\'anteprima lo sa', () => {
  const { s, n, n2, n3 } = scontro(3);
  n3.traccia = 'natura';
  tocca(s, 'tullio');
  assert.deepEqual(R.colpitiCon(s, 'catena', n).map(x => x.id), [n.id, n3.id]);
  const ev = R.esegui(s, 'catena', n.id);
  vicino(danni(ev, n.id)[0].valore, 100 * S.catena.molt);
  vicino(danni(ev, n3.id)[0].valore, 100 * S.catena.molt * S.catena.salta);
  assert.deepEqual(danni(ev, n2.id), []);
  assert.deepEqual(reazioni(ev), ['corrosione']);
});

test('Tullio, Sovraccarico: i prossimi Tuoni fanno più danni', () => {
  const { s, n, tullio } = scontro(1);
  usa(s, 'tullio', 'sovraccarico', tullio);
  assert.equal(tullio.sovraccarico, S.sovraccarico.sovraccarica);
  n.traccia = 'acqua';
  vicino(danni(usa(s, 'vera', 'dardo', n), n.id).at(-1).valore, 100 * P.tuono.molt * (1 + S.sovraccarico.piu));
  assert.equal(tullio.sovraccarico, S.sovraccarico.sovraccarica - 1);
});

test('Tullio, Temporale: colpisce tutti e ricarica i Tuoni', () => {
  const { s, n2, tullio } = scontro(2);
  tullio.tuono = 0;
  lancia(s, 'tullio');
  assert.equal(tullio.tuono, P.tuono.colpi);
  assert.equal(n2.traccia, 'fulmine');
});

test('Nerina: le spore si sommano fino al massimo, fanno danno a ogni turno, calano di una e lasciano la traccia', () => {
  const { s, n, n2 } = scontro(2);
  usa(s, 'nerina', 'nube');
  assert.deepEqual([n.spore, n2.spore, n.traccia], [S.nube.spore, S.nube.spore, '']);
  for (let i = 0; i < 6; i++) usa(s, 'nerina', 'nube');
  assert.equal(n.spore, P.sporeVive.massimo);
  const ev = agisce(s, n);
  vicino(danni(ev, n.id)[0].valore, 100 * P.sporeVive.molt * P.sporeVive.massimo);
  assert.equal(n.spore, P.sporeVive.massimo - 1);
  assert.equal(n.traccia, 'natura');
  n.traccia = 'fuoco';
  assert.deepEqual(reazioni(agisce(s, n)), [], 'da sole non consumano le tracce degli altri');
  assert.equal(n.traccia, 'fuoco');
});

test('chi cade per le spore non colpisce, e la previsione lo sa', () => {
  const { s, n, vera } = scontro(2);
  Object.assign(n, { spore: 3, pv: 10 }); vera.pv = 5;
  assert.equal(R.previsioni(s)[n.id].cade, false);
  agisce(s, n);
  assert.deepEqual([n.pv, vera.pv], [0, 5]);
});

test('Nerina, Raccolto: consuma le spore, e ognuna vale danno in più', () => {
  const { s, n } = scontro(1);
  n.spore = 4; tocca(s, 'nerina');
  const atteso = 100 * (S.raccolto.molt + 4 * S.raccolto.raccoglie);
  vicino(R.dannoPrevisto(s, 'raccolto', n), atteso);
  vicino(danni(R.esegui(s, 'raccolto', n.id), n.id)[0].valore, atteso);
  assert.equal(n.spore, 0);
});

test('Dario: una parata perfetta lascia la traccia a tutti, un blocco solo a chi ha colpito', () => {
  for (const [esito, tracce] of [['perfetta', ['acqua', 'fuoco', 'acqua']], ['blocco', ['acqua', 'fuoco', '']], ['fallita', ['', 'fuoco', '']]]) {
    const { s, n, n2, vera, dario } = scontro(3);
    n2.traccia = 'fuoco';
    usa(s, 'dario', 'finta', vera);
    agisce(s, n);
    assert.equal(s.fase, 'parata');
    R.risolviParata(s, esito);
    assert.deepEqual(s.nemici.map(x => x.traccia), tracce, esito);
    assert.equal(dario.filo, 0);
  }
});

test('Dario si carica come gli altri, non con le ferite della squadra', () => {
  const { s, n, dario } = scontro(1);
  agisce(s, n);
  assert.equal(dario.energia, 0);
  usa(s, 'dario', 'stoccata', n);
  assert.equal(dario.energia, DATI.generali.energiaPropria.base);
});

test('Dario, Gorgo: colpisce tutti e poi protegge il più ferito', () => {
  const { s, selva, n } = scontro(2);
  selva.pv = 200;
  lancia(s, 'dario');
  assert.equal(selva.protetto, 1);
  assert.equal(n.traccia, 'acqua');
});

test('a inizio scontro non resta niente di quello precedente', () => {
  const { s, vera, tullio } = scontro(1);
  Object.assign(vera, { germogli: 2 }); Object.assign(tullio, { sovraccarico: 2, tuono: 0 });
  s.fase = 'buff'; s.offerta = ['piuPunti'];
  R.scegliBuff(s, 'piuPunti');
  assert.deepEqual([vera.germogli, tullio.sovraccarico, tullio.tuono], [0, 0, P.tuono.colpi]);
});

test('il gear della gilda: due pezzi a testa, e arrivano con quelli dell\'ultima zona finita', () => {
  for (const id of TUTTI) assert.deepEqual(Object.values(G.gear).filter(g => g.per === id).map(g => g.slot).sort(), ['arma', 'armatura'], id);
  const p = R.nuoviProgressi(), attacco = () => R.statistiche(p, 'vera', 1).attacco, [arma] = Object.values(G.gear).filter(g => g.per === 'vera' && g.slot === 'arma');
  assert.equal(attacco(), G.personaggi.vera.attacco + arma.livelli.filter(l => !l.dopo).at(-1).attacco);
  p.completate.cripta = 1;
  assert.equal(attacco(), G.personaggi.vera.attacco + arma.livelli.find(l => l.dopo === 'cripta').attacco);
  assert.ok(!Object.keys(p.gear).some(id => id in G.gear), 'il negozio non lo vende ancora');
});

test('la squadra da sei finisce run intere in automatico in ogni zona', () => {
  for (const regione of Object.keys(DATI.regioni)) for (let seme = 1; seme <= 3; seme++) {
    const s = R.iniziaGilda(progressi(), seme, regione, TUTTI);
    for (const e of s.eroi) Object.assign(e, { pv: e.pvMax * 4, pvMax: e.pvMax * 4, attacco: e.attacco * 3 });
    let mosse = 0;
    while (R.inCorso(s) && mosse++ < 4000) {
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
      if (u) assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio));
      else if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), `${m.skill} ${m.bersaglio}`); }
      else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
      else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else R.riposa(s, 'cura');
      assert.doesNotMatch(JSON.stringify([s.eroi, s.nemici]), /"(pv|attacco|scudo|attesa|energia|rogo|spore|germogli)":null/, `${regione} ${seme}`);
    }
    assert.ok(['vittoria', 'sconfitta'].includes(s.fase), `${regione} ${seme}: ${s.fase}`);
  }
});

test('ognuno ha il suo aspetto nello scontro e nel borgo, e ogni mossa la sua icona', () => {
  const ASPETTO = require('../grafica/aspetto.js'), fs = require('fs'), path = require('path'), c = f => fs.existsSync(path.join(__dirname, '../grafica', f)), volti = new Set();
  for (const id of TUTTI) {
    const u = ASPETTO.unita[id];
    assert.ok(u && c(u.foglio) && c(ASPETTO.borgo.passi[id]), id);
    volti.add(u.foglio);
    assert.ok(!u.icona || ASPETTO.icone.nomi.includes(u.icona), id);
  }
  assert.equal(volti.size, TUTTI.length);
  for (const id of [...Object.keys(G.skill), ...Object.keys(G.ulti)]) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.mosse[id]?.icona), id);
});

test('tracce, spore e gli altri stati della gilda si vedono sotto alle icone', () => {
  const leggi = f => require('fs').readFileSync(require('path').join(__dirname, '../grafica', f), 'utf8');
  const Stati = new Function('D', 'R', leggi('stati.js') + '; return Stati;')(DATI, R), nomi = (u, chi) => Stati[chi](u, chi === 'nemico' && new Map()).map(([id, n]) => `${id} ${n}`);
  const base = { tipo: 'scheletro' }, con = u => nomi({ ...base, ...u }, 'nemico').filter(n => !nomi(base, 'nemico').includes(n));
  for (const [e, id] of Object.entries({ fuoco: 'tracciaFuoco', acqua: 'tracciaAcqua', fulmine: 'tracciaFulmine', natura: 'tracciaNatura' })) assert.deepEqual(con({ traccia: e }), [id + ' ']);
  assert.deepEqual(con({ rogo: 40, rogoTurni: 2, spore: 3 }), ['rogo 2', 'spore 3']);
  assert.ok(con({ corroso: 2 }).includes('corroso 2'));
  assert.deepEqual(nomi({ germogli: 2, tuono: 3, sovraccarico: 1 }, 'eroe'), ['germogli 2', 'tuono 3', 'sovraccarico 1']);
});
