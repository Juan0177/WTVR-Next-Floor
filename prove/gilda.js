// Selva, Tullio, Nerina, il gear della gilda e la squadra da sei. Elementi, reazioni, Vera e Marina stanno in elementi.js, Juan in juan.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, traduci, creaRegole } = require('./carica')();
const R = creaRegole(DATI), G = DATI.gilda, { reazioni: REA } = DATI.elementi, TUTTI = require('./carica').seiGilda(DATI);   // i sei di prima. Gli altri quattro stanno in gilda-nuovi.js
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
  const { s, vera, nerina, n, n2 } = scontro(2);
  vera.pv = 100; nerina.pv = 0; n.traccia = 'fuoco';
  const ev = lancia(s, 'selva');
  vicino(vera.pv, 100 + 1000 * G.ulti.primavera.curaParte);
  vicino(nerina.pv, 1000 * G.ulti.primavera.rialza);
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

// Quanto toglie un colpo di quel nemico, previsto e vero. cambia: che cosa ha addosso. Per le braci c'è anche Brando, come in una squadra mista della Stampede
function colpoDi(cambia, azione) {
  const { s, n, vera } = scontro(1), dati = R.dati.nemici.scheletro, prima = dati.schema;
  s.eroi.push(Object.assign(copia(R.nuovaRun(7, Object.assign(progressi(), { reclute: ['fuochista'] }), false, 'cripta', 0, null, ['lui', 'lei', 'fuochista']).eroi.find(e => e.id === 'fuochista')), { critico: -1, attacco: 100 }));
  Object.assign(n, { pv: 1e6, attacco: 300 }, cambia); n.mira = 'vera';
  for (const e of s.eroi) Object.assign(e, { pv: 1e5, pvMax: 1e5 });
  if (azione) dati.schema = [azione];
  try {
    for (const u of [...s.eroi, n]) u.attesa = 500; n.attesa = 1;
    const previsto = R.previsioni(s)[n.id].danno, resta = vera.pv;
    s.fase = 'avanza'; s.attore = null; const ev = R.avanza(s);
    return { previsto, vero: resta - s.eroi.find(e => e.id === 'vera').pv, ev, n };
  } finally { dati.schema = prima; }
}
const B = DATI.generali.braci;
test('Nerina, Spore vive: chi le ha addosso colpisce più piano, come con le braci, e il colpo previsto è quello vero', () => {
  const pieno = colpoDi({}).vero, uno = B.fiacca * P.sporeVive.fiacca;
  assert.ok(pieno > 100);
  for (const spore of [1, 2, 4, 6]) {        // una si stacca prima che colpisca
    const { previsto, vero, n } = colpoDi({ spore });
    assert.equal(previsto, vero, `${spore} spore`); assert.equal(n.spore, spore - 1);
    vicino(vero, pieno * (1 - (spore - 1) * uno), `${spore} spore`);
  }
  vicino(colpoDi({ spore: 4 }).vero, colpoDi({ braci: 4 }).vero, 'tre spore come tre braci');
});
test('Nerina, Spore vive: con otto spore contano le prime sei', () => {
  const pieno = colpoDi({}).vero, massimo = P.sporeVive.fiaccaMassimo, dieci = colpoDi({ spore: massimo + 3 }), otto = colpoDi({ spore: massimo + 1 });
  assert.equal(massimo, 6);
  for (const x of [dieci, otto]) assert.equal(x.previsto, x.vero);
  assert.equal(dieci.vero, otto.vero);
  vicino(otto.vero, pieno * (1 - massimo * B.fiacca * P.sporeVive.fiacca));
});
test('spore e braci insieme si moltiplicano, non si sommano', () => {
  const pieno = colpoDi({}).vero, tutte = { spore: 5, braci: 5 }, { previsto, vero } = colpoDi(tutte), resta = 1 - 4 * B.fiacca;
  assert.equal(previsto, vero);
  vicino(vero, pieno * resta * (1 - 4 * B.fiacca * P.sporeVive.fiacca));
  assert.ok(vero > pieno * (1 - 4 * B.fiacca * (1 + P.sporeVive.fiacca)) + 1);
});
test('spore: i colpi contro tutti e quelli forti hanno le loro percentuali, come con le braci', () => {
  const A = Object.entries(R.dati.azioniNemici), tutti = 'vampata' in R.dati.azioniNemici && R.dati.azioniNemici.vampata.tutti ? 'vampata' : A.find(([, a]) => a.tipo === 'colpo' && a.tutti)[0], forte = A.find(([, a]) => a.tipo === 'colpo' && !a.tutti && !a.perfora && a.molt >= B.colpoForte)[0];
  for (const azione of [tutti, forte]) {
    const a = colpoDi({ spore: 5 }, azione), b = colpoDi({ braci: 5 }, azione);
    assert.equal(a.previsto, a.vero, azione); vicino(a.vero, b.vero, azione);
  }
  const senza = colpoDi({}, forte).vero; assert.equal(colpoDi({ spore: 5 }, forte).vero, senza, 'con Marina in piedi i colpi forti restano interi');
});
test('i testi delle spore dicono quanto indeboliscono, con i numeri dei dati', () => {
  const v = R.valoriPassiva(scontro().s, 'nerina', 'sporeVive'), cento = x => Math.round(x * P.sporeVive.fiacca * 100);
  assert.deepEqual([v.conta, v.fiacca, v.fiaccaTutti, v.fiaccaForti], [P.sporeVive.fiaccaMassimo, cento(B.fiacca), cento(B.fiaccaTutti), cento(B.fiaccaForti)]);
  for (const l of ['it', 'en']) assert.match(traduci(l, 'gilda.passive.sporeVive.testo', v), new RegExp(`${v.conta}\\b.*${v.fiacca}%`));
});
test('Tullio, Catena: solo il bersaglio perde turno, non chi prende il salto; con Raduno tutti', () => {
  for (const raduno of [false, true]) {
    const { s, n, n2, n3 } = scontro(3);
    if (raduno) usa(s, 'juan', 'raduno');
    n3.traccia = 'natura';
    tocca(s, 'tullio');
    const tutti = [n, n2, n3], prima = tutti.map(x => x.attesa), visti = R.spostamentiPrevisti(s, 'catena').map(x => x.id);
    assert.ok(visti.includes(n.id));
    const ev = R.esegui(s, 'catena', n.id), mossi = tutti.map((x, i) => x.attesa - prima[i]);
    assert.ok(danni(ev, n3.id).length);
    assert.deepEqual(mossi.map(x => x > 0), [true, raduno, raduno]);
    assert.deepEqual(ev.filter(e => e.tipo === 'ritardo').map(e => e.id), raduno ? tutti.map(x => x.id) : [n.id]);
    assert.deepEqual(tutti.map(x => x.tenacia), [1, +raduno, +raduno], 'chi non perde turno non diventa più tenace');
  }
  const { s } = scontro(1), v = R.valoriSkill(s, 'tullio', 'catena');
  for (const l of ['it', 'en']) assert.match(traduci(l, 'gilda.skill.catena.testo', v), new RegExp(`${Math.round(S.catena.stordisce * 100)}%`));
});
test('Puntualità vieta ogni mossa che sposta i turni, anche quelle che fanno perdere turno', () => {
  const { s, n } = scontro(2);
  s.leggi = { attive: ['puntualita'], prossime: [], infranta: false, serie: 0, pulito: false, conta: {}, ultimi: [], appelli: 0 };
  for (const [chi, id, vietata] of [['tullio', 'catena', true], ['tullio', 'scarica', false], ['juan', 'sfondamento', true], ['juan', 'raduno', false], ['nerina', 'nube', false]]) {
    tocca(s, chi);
    assert.deepEqual(R.infrante(s, id, n), vietata ? ['puntualita'] : [], id);
  }
  s.nodi = ['radunoStretto'];
  tocca(s, 'juan');
  assert.deepEqual(R.infrante(s, 'raduno', n), ['puntualita'], 'con il nodo Raduno fa perdere turno');
  s.nodi = [];
  tocca(s, 'tullio');
  assert.notEqual(R.sceltaAutomatica(s).skill, 'catena', 'Auto non si fa condannare se ha di meglio');
});
test('Catena dopo Raduno: se il primo cade, gli altri prendono comunque il colpo pieno promesso', () => {
  const { s, n, n2 } = scontro(2);
  n.pv = 1; n.radunato = 1; n2.radunato = 0;
  tocca(s, 'tullio');
  const atteso = R.dannoPrevisto(s, 'catena', n2), ev = R.esegui(s, 'catena', n.id);
  assert.equal(n.pv, 0);
  assert.equal(danni(ev, n2.id)[0].valore, atteso);
  assert.ok(ev.some(e => e.tipo === 'ritardo' && e.id === n2.id));
});

test('Nerina, Raccolto: consuma le spore, e ognuna vale danno in più', () => {
  const { s, n } = scontro(1);
  n.spore = 4; tocca(s, 'nerina');
  const atteso = 100 * (S.raccolto.molt + 4 * S.raccolto.raccoglie);
  vicino(R.dannoPrevisto(s, 'raccolto', n), atteso);
  vicino(danni(R.esegui(s, 'raccolto', n.id), n.id)[0].valore, atteso);
  assert.equal(n.spore, 0);
});

test('a inizio scontro non resta niente di quello precedente', () => {
  const { s, vera, tullio } = scontro(1);
  Object.assign(vera, { germogli: 2 }); Object.assign(tullio, { sovraccarico: 2, tuono: 0 });
  s.fase = 'buff'; s.offerta = ['piuPunti'];
  R.scegliBuff(s, 'piuPunti');
  assert.deepEqual([vera.germogli, tullio.sovraccarico, tullio.tuono], [0, 0, P.tuono.colpi]);
});

test('il gear della gilda: due pezzi a testa, e arrivano senza nessun livello comprato', () => {
  for (const id of TUTTI) assert.deepEqual(Object.values(G.gear).filter(g => g.per === id && g.iniziale).map(g => g.slot).sort(), ['arma', 'armatura'], id);
  const p = R.nuoviProgressi();
  p.completate.cripta = 1;
  for (const id of TUTTI) assert.deepEqual(['attacco', 'vita'].map(k => R.statistiche(p, id)[k]), [G.personaggi[id].attacco, G.personaggi[id].vita], id);
  assert.ok(!Object.keys(p.gear).some(id => id in G.gear), 'il negozio non lo vende ancora');
});

test('la squadra da sei finisce run intere in automatico in ogni zona', () => {
  for (const regione of Object.keys(DATI.regioni).filter(id => !R.conMete(id) && !R.soloStoria(id))) for (let seme = 1; seme <= 3; seme++) {
    const s = R.iniziaGilda(progressi(), seme, regione, TUTTI);
    for (const e of s.eroi) Object.assign(e, { pv: e.pvMax * 4, pvMax: e.pvMax * 4, attacco: e.attacco * 3 });
    let mosse = 0;
    while (R.inCorso(s) && mosse++ < 4000) {
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
      if (u) assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio));
      else if (s.fase === 'avanza') R.avanza(s);
      else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), `${m.skill} ${m.bersaglio}`); }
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

test('ogni risposta fuori turno ha il suo nome in tutte le lingue', () => {
  const codice = require('fs').readFileSync(require('path').join(__dirname, '../prototipo/index.html'), 'utf8'), ids = new Set([...codice.matchAll(/risposta: '(\w+)'/g)].map(m => m[1]));
  assert.ok(ids.has('tuono') && ids.size > 4);
  const { TESTI } = require('./carica')();
  for (const lingua of Object.keys(TESTI)) for (const id of ids) assert.ok(TESTI[lingua].risposte[id], `${lingua} ${id}`);
});
