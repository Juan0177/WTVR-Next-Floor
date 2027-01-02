// I quattro che arrivano in gilda dopo il Giardino d'inverno: Cesira, Linda, Nilo e Zeno. Mosse, passive, ulti, nodi, acquisto, squadra scelta tra dieci, salvataggio. node --test prove/gilda-nuovi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')();
const R = creaRegole(DATI), D = R.dati, G = DATI.gilda, { reazioni: REA, risonanza: RISO } = DATI.elementi, S = G.skill, P = G.passive, U = G.ulti;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const DIECI = Object.keys(G.personaggi), NUOVI = DIECI.filter(id => G.personaggi[id].dopo), VECCHI = DIECI.filter(id => !NUOVI.includes(id));
const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} contro ${b}`), copia = x => JSON.parse(JSON.stringify(x));
function progressi({ nodi = [], proprie = {} } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  return Object.assign(p, { nodi, proprie, ultiComprate: [...R.ultiInVendita] });   // le ulti in due si comprano nella sala d'armi: qui le hanno già
}
// I quattro nuovi più altri due, contro nemici fermi e forti. Niente critici, attacco 100 e vita 1000: i numeri sono quelli dei dati
function scontro(quanti = 3, { con = ['vera', 'tullio'], nodi, proprie } = {}) {
  const s = R.iniziaGilda(progressi({ nodi, proprie }), 7, 'cripta', [...NUOVI, ...con]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 100, mira: 'cesira', attesa: 50 }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, pv: 1000, pvMax: 1000, attacco: 100, tuono: 0 });
  return { s, n: s.nemici[0], n2: s.nemici[1], n3: s.nemici[2], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 3; };
function usa(s, chi, skill, b) { tocca(s, chi); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill} non si può usare`); return ev; }
const reazioni = ev => ev.filter(e => e.tipo === 'reazione').map(e => e.reazione), danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id), somma = (ev, id) => danni(ev, id).reduce((t, e) => t + e.valore, 0);
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const colpisce = (s, n, chi) => { n.mira = chi; return agisce(s, n); };   // uno scheletro dopo ogni attacco cambia bersaglio
const lancia = (s, id, b) => { for (const chi of [U[id].di, U[id].con]) if (chi) s.eroi.find(e => e.id === chi).energia = 1000; tocca(s, 'vera'); const ev = R.lanciaUlti(s, id, b?.id ?? null); assert.ok(ev, `${id}: ${R.bloccoUlti(s, id)}`); return ev; };
const dopoTesto = (l, dove, v) => { const t = traduci(l, dove, v); assert.doesNotMatch(t, /undefined|NaN|\{/, `${l} ${dove}`); return t; };

test('quattro in più, ognuno con il suo ruolo, tre ulti, una in due, quattro nodi grandi e il suo gear', () => {
  assert.deepEqual(NUOVI, ['cesira', 'linda', 'nilo', 'zeno']);
  assert.equal(G.massimo, 6, 'in squadra ne vanno sempre sei');
  assert.deepEqual(NUOVI.map(id => G.personaggi[id].ruolo), ['tank', 'healer', 'assalto', 'supporto']);
  for (const id of NUOVI) {
    assert.equal(G.personaggi[id].skill.length, 3); assert.equal(R.ultiPer(id).length, 3, id);
    assert.equal(Object.values(U).filter(u => u.con && [u.di, u.con].includes(id)).length, 1, id);
    assert.equal(Object.values(G.nodi).filter(n => n.ramo === id && n.ritocca).length, 4, id);
    const suoi = Object.values(G.gear).filter(g => g.per === id);
    assert.deepEqual(['iniziale', 'dopoGilda', 'ulti', 'inDue'].map(k => suoi.filter(g => g[k]).length), [2, 1, 3, 1], id);
    assert.ok(G.prova[id].length, id);
  }
});

// --- Cesira ---
test('Cesira, Crosta: attira, subisce meno, e chi la colpisce si prende la traccia di fuoco e un rogo', () => {
  const { s, n, n2, cesira } = scontro(2);
  usa(s, 'cesira', 'crosta', cesira);
  assert.ok(cesira.provoca && cesira.crosta);
  const nuda = scontro(2), prima = cesira.pv; colpisce(nuda.s, nuda.n, 'cesira');
  colpisce(s, n, 'cesira');
  vicino((prima - cesira.pv) / (1000 - nuda.cesira.pv) * 100, 100 * (1 - S.crosta.riduce));
  assert.equal(n.traccia, 'fuoco');
  vicino(n.rogo, 100 * S.crosta.brucia); assert.equal(n.rogoTurni, S.crosta.turni);
  assert.equal(n2.rogo, 0);
  assert.ok(somma(agisce(s, n), n.id) > 0, 'brucia al suo turno');
  const immune = scontro(1); usa(immune.s, 'cesira', 'crosta', immune.cesira); immune.n.immune = 'fuoco'; colpisce(immune.s, immune.n, 'cesira');
  assert.deepEqual([immune.n.traccia, immune.n.rogo], ['', 0], 'chi è immune al fuoco non sente niente');
});
test('Cesira, Forno acceso: colpisce tutti e per un loro turno fanno meno danni, come dice la previsione', () => {
  const pieno = (() => { const { s, n, cesira } = scontro(1); colpisce(s, n, 'cesira'); return 1000 - cesira.pv; })(), { s, n, cesira } = scontro(1);
  usa(s, 'cesira', 'forno');
  assert.equal(n.afa, S.forno.afa);
  for (const x of [...s.eroi, n]) x.attesa = 500; n.attesa = 1;
  const { danno } = R.previsioni(s)[n.id];
  agisce(s, n);
  assert.equal(1000 - cesira.pv, danno); vicino(danno, pieno * (1 - S.forno.smorza)); assert.equal(n.afa, 0);
  const resta = cesira.pv; colpisce(s, n, 'cesira'); assert.equal(resta - cesira.pv, pieno, 'poi torna come prima');
});
test('Cesira, Lievito: ogni tre colpi presi uno scudo a tutti', () => {
  const { s, n, cesira } = scontro(1);
  for (let i = 1; i <= P.lievito.colpi; i++) {
    assert.ok(s.eroi.every(e => !e.scudo)); assert.equal(cesira.lievito, i - 1);
    const ev = colpisce(s, n, 'cesira');
    assert.equal(ev.some(e => e.tipo === 'lievito'), i === P.lievito.colpi);
  }
  assert.equal(cesira.lievito, 0);
  for (const e of s.eroi) vicino(e.scudo, 1000 * P.lievito.scuda, e.id);
});
test('Cesira, le ulti: Infornata brucia, Pane per tutti cura e protegge, Crosta dura risponde a quattro colpi', () => {
  let x = scontro(2);
  const ev = lancia(x.s, 'infornata');
  for (const n of x.s.nemici) { vicino(danni(ev, n.id)[0].valore, 100 * U.infornata.molt); vicino(n.rogo, 100 * U.infornata.rogo.molt); assert.equal(n.rogoTurni, U.infornata.rogo.turni); assert.equal(n.traccia, 'fuoco'); }
  x = scontro(1, { proprie: { cesira: 'panePerTutti' } });
  for (const e of x.s.eroi) e.pv = 500;
  lancia(x.s, 'panePerTutti');
  for (const e of x.s.eroi) { vicino(e.scudo, 1000 * U.panePerTutti.scuda); vicino(e.pv, 500 + 1000 * U.panePerTutti.risana); }
  x = scontro(1, { proprie: { cesira: 'crostaDura' } });
  x.cesira.pv = x.cesira.pvMax = 1e6;
  lancia(x.s, 'crostaDura');
  assert.ok(x.cesira.provoca); assert.equal(x.cesira.crostaDura, U.crostaDura.crostaDura);
  for (let i = U.crostaDura.crostaDura; i > 0; i--) {
    const colpo = colpisce(x.s, x.n, 'cesira'), r = colpo.find(e => e.tipo === 'risposta');
    assert.deepEqual([r.id, r.risposta, r.bersagli], ['cesira', 'crostaDura', [x.n.id]]);
    vicino(danni(colpo, x.n.id).at(-1).valore, 100 * U.crostaDura.risponde); assert.equal(x.cesira.crostaDura, i - 1);
  }
  assert.ok(!colpisce(x.s, x.n, 'cesira').some(e => e.tipo === 'risposta'));
});

// --- Linda ---
test('Linda, Risciacquo e Ammollo: curano, lavano via i malanni ma non i reati, e un Ammollo ne ferma uno', () => {
  const { s, linda, vera } = scontro(1), sporca = e => Object.assign(e, { pv: 300, lento: 2, scotta: 2, sconforto: 1, cerone: 0, reati: 1 });
  sporca(vera);
  const ev = usa(s, 'linda', 'risciacquo');
  vicino(vera.pv, 300 + 1000 * S.risciacquo.rimargina);
  assert.deepEqual([vera.lento, vera.scotta, vera.sconforto, vera.reati], [0, 0, 0, 1]);
  assert.equal(ev.find(e => e.tipo === 'lavato').tolti, 3);
  tocca(s, 'linda'); vera.pv = 300;
  const previsto = R.previstoAlleati(s, 'ammollo').find(x => x.id === 'vera').cura;
  usa(s, 'linda', 'ammollo', vera);
  assert.equal(vera.pv, 300 + previsto); vicino(previsto, 1000 * S.ammollo.rimargina); assert.equal(vera.ammollo, S.ammollo.ammolla);
  assert.equal(linda.ammollo, 0);
});
test('Linda, Ammollo: il malanno del colpo scivola via, il danno no, e la volta dopo si attacca', () => {
  const brutta = Object.entries(DATI.azioniNemici).find(([, a]) => a.tipo === 'colpo' && a.lento && !a.tutti)?.[0], schema = R.dati.nemici.scheletro.schema;
  assert.ok(brutta);
  try {
    R.dati.nemici.scheletro.schema = [brutta];
    const { s, n, vera } = scontro(1); n.mira = 'vera'; vera.ammollo = 1; vera.pv = vera.pvMax = 1e5;
    const ev = colpisce(s, n, 'vera');
    assert.ok(vera.pv < 1e5); assert.deepEqual([vera.lento, vera.ammollo], [0, 0]); assert.ok(ev.some(e => e.tipo === 'respinto' && e.id === 'vera'));
    colpisce(s, n, 'vera'); assert.ok(vera.lento > 0);
  } finally { R.dati.nemici.scheletro.schema = schema; }
});
test('Linda, Acqua corrente: ogni reazione, di chiunque sia, cura chi sta peggio, e l\'anteprima lo sa', () => {
  const { s, n, tullio, nilo } = scontro(1);
  nilo.pv = 400; tullio.pv = 600; n.traccia = 'acqua'; tocca(s, 'vera');
  const [r] = R.reazioniPreviste(s, 'dardo', [n]);
  assert.deepEqual(r.cura, [{ id: 'nilo', cura: 1000 * P.acquaCorrente.cura }]);
  R.esegui(s, 'dardo', n.id);
  assert.deepEqual([nilo.pv, tullio.pv], [400 + 1000 * P.acquaCorrente.cura, 600]);
});
test('Linda, le ulti: Gran piena rialza e lava, Panni sporchi cresce con le macchie, Liscivia corrode', () => {
  let x = scontro(2);
  x.vera.pv = 100; x.vera.scotta = 2; x.nilo.pv = 0; x.n.traccia = 'fuoco';
  assert.deepEqual(reazioni(lancia(x.s, 'granPiena')), []);
  vicino(x.vera.pv, 100 + 1000 * U.granPiena.curaParte); vicino(x.nilo.pv, 1000 * U.granPiena.rialza); assert.equal(x.vera.scotta, 0);
  assert.deepEqual([x.n.traccia, x.n2.traccia], ['fuoco', 'acqua']);
  const con = macchie => { const y = scontro(1, { proprie: { linda: 'panniSporchi' } }); y.s.eroi.slice(0, macchie).forEach(e => { e.lento = 1; }); const d = somma(lancia(y.s, 'panniSporchi'), y.n.id); assert.ok(y.s.eroi.every(e => !e.lento)); return d; }, { molt, perMacchia } = U.panniSporchi;
  vicino(con(0), 100 * molt); vicino(con(4), 100 * (molt + 4 * perMacchia));
  x = scontro(2, { proprie: { linda: 'liscivia' } }); lancia(x.s, 'liscivia');
  assert.ok(x.s.nemici.every(n => n.corroso === U.liscivia.corrode));
});

// --- Nilo ---
test('Nilo, All\'amo e Strappo: la corda tira alle mosse degli altri, uno alla volta, e Strappo la stacca con più danni', () => {
  const { s, n, n2 } = scontro(2), pesca = 1 + P.pescaGrossa.grossa;
  usa(s, 'nilo', 'allAmo', n);
  assert.equal(n.arpionato, S.allAmo.arpiona);
  const ev = usa(s, 'zeno', 'girandola'), r = ev.find(e => e.tipo === 'risposta');
  assert.deepEqual([r.id, r.risposta, r.bersagli], ['nilo', 'corda', [n.id]]);
  vicino(danni(ev, n.id).at(-1).valore, 100 * S.allAmo.tira * pesca); assert.equal(n.arpionato, S.allAmo.arpiona - 1);
  assert.ok(!usa(s, 'nilo', 'fiocina', n).some(e => e.risposta === 'corda'), 'non risponde a sé stesso');
  usa(s, 'nilo', 'allAmo', n2);
  assert.deepEqual([n.arpionato, n2.arpionato], [0, S.allAmo.arpiona], 'ne tiene uno solo');
  n2.traccia = 'acqua'; tocca(s, 'nilo');
  const atteso = 100 * (S.strappo.molt + S.strappo.strappa) * pesca;
  vicino(R.dannoPrevisto(s, 'strappo', n2), atteso);
  vicino(danni(R.esegui(s, 'strappo', n2.id), n2.id)[0].valore, atteso); assert.equal(n2.arpionato, 0);
  vicino(danni(usa(s, 'nilo', 'strappo', n2), n2.id)[0].valore, 100 * S.strappo.molt * pesca);
});
test('Nilo, Pesca grossa: più danni finché la barra è sopra la metà; se cade la corda si molla', () => {
  const { s, n, nilo } = scontro(1), con = pv => { n.pv = pv; n.traccia = 'acqua'; tocca(s, 'nilo'); return R.dannoPrevisto(s, 'fiocina', n); };
  vicino(con(1e6), 100 * DATI.gilda.skill.fiocina.molt * (1 + P.pescaGrossa.grossa)); vicino(con(1e6 * P.pescaGrossa.sopra), 100 * DATI.gilda.skill.fiocina.molt);
  usa(s, 'nilo', 'allAmo', n); nilo.pv = 0;
  assert.ok(!usa(s, 'zeno', 'petardo', n).some(e => e.risposta === 'corda'));
});
test('Nilo, le ulti: la Balena bianca su uno, la Rete fa perdere turno a tutti, Mare grosso colpisce tutti', () => {
  let x = scontro(2); const pesca = 1 + P.pescaGrossa.grossa;
  const uno = lancia(x.s, 'balena', x.n); vicino(somma(uno, x.n.id), 100 * U.balena.molt * pesca); assert.equal(somma(uno, x.n2.id), 0);
  x = scontro(2, { proprie: { nilo: 'retata' } }); const prima = x.s.nemici.map(n => n.attesa); lancia(x.s, 'retata');
  assert.ok(x.s.nemici.every((n, i) => n.attesa > prima[i]));
  x = scontro(3, { proprie: { nilo: 'mareGrosso' } }); const ev = lancia(x.s, 'mareGrosso');
  for (const n of x.s.nemici) vicino(somma(ev, n.id), 100 * U.mareGrosso.molt * pesca);
});

// --- Zeno ---
test('Zeno, Miccia lunga: le prossime due mosse di un altro fanno più danni, e non si può dare a sé stesso', () => {
  const { s, n, tullio } = scontro(1);
  tocca(s, 'zeno');
  assert.ok(!R.bersagliValidi(s, 'micciaLunga').some(e => e.id === 'zeno'));
  R.esegui(s, 'micciaLunga', 'tullio');
  assert.equal(tullio.acceso, S.micciaLunga.accende);
  for (let i = S.micciaLunga.accende; i > 0; i--) { n.traccia = 'fulmine'; vicino(danni(usa(s, 'tullio', 'scarica', n), n.id)[0].valore, 100 * S.scarica.molt * (1 + S.micciaLunga.piu)); assert.equal(tullio.acceso, i - 1); }
  n.traccia = 'fulmine';
  vicino(danni(usa(s, 'tullio', 'scarica', n), n.id)[0].valore, 100 * S.scarica.molt);
});
test('Zeno, Girandola: colpisce tutti e fa salire la Risonanza, mai oltre il massimo', () => {
  const { s } = scontro(2), ev = usa(s, 'zeno', 'girandola');
  assert.equal(s.risonanza, S.girandola.risuona);
  assert.equal(ev.find(e => e.tipo === 'risonanza').risonanza, S.girandola.risuona);
  s.risonanza = RISO.massimo; usa(s, 'zeno', 'girandola'); assert.equal(s.risonanza, RISO.massimo);
});
test('Zeno, Colori: ogni reazione dà energia a tutti, fino a tre volte per turno suo', () => {
  const { s, n, zeno, cesira } = scontro(1);
  for (let i = 1; i <= P.colori.volte + 1; i++) {
    for (const e of s.eroi) e.energia = 0; n.traccia = 'acqua'; usa(s, 'vera', 'dardo', n);
    assert.equal(cesira.energia, i <= P.colori.volte ? P.colori.energia : 0, i + 'a');
  }
  agisce(s, zeno); assert.equal(zeno.colori, P.colori.volte);
});
test('Zeno, le ulti: Gran finale accende tutti, Salva reale spara quattro volte, Razzo dà energia agli altri', () => {
  let x = scontro(2); lancia(x.s, 'fuochiArtificio');
  assert.ok(x.s.eroi.every(e => e.acceso === U.fuochiArtificio.accende));
  x = scontro(2, { proprie: { zeno: 'salvaReale' } }); const ev = lancia(x.s, 'salvaReale');
  for (const n of x.s.nemici) { assert.equal(danni(ev, n.id).length, U.salvaReale.salve); vicino(somma(ev, n.id), 100 * U.salvaReale.molt * U.salvaReale.salve); }
  x = scontro(1, { proprie: { zeno: 'razzo' } }); for (const e of x.s.eroi) e.energia = 0; lancia(x.s, 'razzo');
  for (const e of x.s.eroi) if (e !== x.zeno) assert.equal(e.energia, U.razzo.regalaEnergia, e.id);
});

// --- In due ---
test('le ulti in due chiedono metà energia a testa: Bucato bollente lava, cura e fa vapore; Fuochi sull\'acqua accende tutti', () => {
  let { s, n, linda, cesira, vera } = scontro(2);
  Object.assign(vera, { pv: 200, scotta: 2 });
  linda.energia = Math.ceil(R.valoriUlti(s, 'bucatoBollente').serveUno); cesira.energia = Math.ceil(R.valoriUlti(s, 'bucatoBollente').serveDue); tocca(s, 'vera');
  assert.equal(R.bloccoUlti(s, 'bucatoBollente'), null);
  const ev = R.lanciaUlti(s, 'bucatoBollente');
  assert.deepEqual(reazioni(ev), ['vapore']); assert.equal(vera.scotta, 0); assert.ok(vera.pv >= 200 + 1000 * U.bucatoBollente.risana); assert.ok(n.traccia);
  ({ s } = scontro(2)); const due = lancia(s, 'fuochiSullAcqua');
  assert.deepEqual(reazioni(due), ['vapore']); assert.ok(s.eroi.every(e => e.acceso === U.fuochiSullAcqua.accende));
});

// --- Nodi, gear e testi ---
test('ogni nodo grande cambia il numero della sua mossa, e la descrizione dice prima e dopo', () => {
  const s = scontro().s;
  for (const [id, n] of Object.entries(G.nodi)) if (NUOVI.includes(n.ramo) && n.ritocca) {
    const { mossa, ...nuovi } = n.ritocca, con = { ...s, nodi: [id] };
    for (const k in nuovi) { const vecchio = (S[mossa] || P[mossa] || U[mossa])[k]; assert.notDeepEqual(nuovi[k], vecchio, `${id} ${k}`); assert.deepEqual(R.comeUlti(con, mossa)[k], nuovi[k], id); }
    for (const l of Object.keys(TESTI)) assert.ok(TESTI[l].gilda.nodi[id].nome, `${l} ${id}`);
  }
});
test('descrizioni complete nelle due lingue, senza buchi, per ogni mossa, passiva e ulti', () => {
  const s = scontro().s;
  for (const l of Object.keys(TESTI)) for (const chi of NUOVI) {
    const { skill, passiva } = G.personaggi[chi];
    for (const id of skill) dopoTesto(l, `gilda.skill.${id}.testo`, R.valoriSkill(s, chi, id));
    dopoTesto(l, `gilda.passive.${passiva}.testo`, R.valoriPassiva(s, chi, passiva));
    for (const [id, u] of Object.entries(U)) if (u.di === chi) dopoTesto(l, `gilda.ulti.${id}.testo`, R.valoriUlti(s, id));
  }
});
test('i pezzi per le ulti cambiano la ulti giusta', () => {
  for (const [id, g] of Object.entries(G.gear)) if (NUOVI.includes(g.per) && g.ulti) {
    assert.equal(U[g.ulti].di, g.per, id);
    for (const k in g.piu) assert.ok(k in U[g.ulti], `${id} ${k}`);
  }
});

// --- Anteprime ---
test('danni previsti e danni veri sono gli stessi per ogni mossa e ulti, con qualunque cosa addosso', () => {
  let conta = 0;
  for (const [chi, id] of [...NUOVI.flatMap(c => G.personaggi[c].skill.map(k => [c, k])), ...Object.entries(U).filter(([, u]) => NUOVI.includes(u.di)).map(([k, u]) => [u.di, k])]) {
    if (!(S[id] || U[id]).molt) continue;
    for (let caso = 0; caso < 12; caso++) {
      const { s, n, ...e } = scontro(3, { proprie: U[id] && !U[id].con ? { [chi]: id } : {} });
      Object.assign(n, { arpionato: caso % 3 ? 0 : 2, traccia: ['', 'fuoco', 'acqua', 'natura'][caso % 4], pv: caso % 2 ? 1e6 : 3e5, corroso: caso % 5 ? 0 : 2 }); e[chi].acceso = caso % 2; if (caso === 7) e.vera.lento = 1;
      if (U[id]) { for (const x of s.eroi) x.energia = 1000; tocca(s, 'vera'); } else tocca(s, chi);
      const atteso = R.dannoPrevisto(s, id, n), r = R.reazioniPreviste(s, id, R.colpitiCon(s, id, n)), ev = U[id] ? R.lanciaUlti(s, id, n.id) : R.esegui(s, id, n.id), k = U[id] || S[id];
      const colpi = danni(ev, n.id).filter(x => !x.reazione), quanti = k.salve || (k.con ? 2 : 1);
      vicino(colpi.slice(0, quanti).reduce((t, x) => t + x.valore, 0), atteso, `${id} caso ${caso}`);
      assert.deepEqual(reazioni(ev), r.map(x => x.reazione), `${id} caso ${caso}`); conta++;
    }
  }
  assert.ok(conta > 100);
});
test('le cure e gli scudi previsti sono quelli veri', () => {
  for (const [chi, id] of [['linda', 'risciacquo'], ['linda', 'ammollo'], ['linda', 'granPiena'], ['cesira', 'panePerTutti']]) {
    const { s, vera } = scontro(1, { proprie: U[id] ? { [chi]: id } : {} });
    s.eroi.forEach((e, i) => { e.pv = 300 + 130 * i; }); if (U[id]) { for (const x of s.eroi) x.energia = 1000; } tocca(s, chi);
    const previsto = R.previstoAlleati(s, id), prima = copia(s.eroi); U[id] ? R.lanciaUlti(s, id) : R.esegui(s, id, id === 'ammollo' ? vera.id : null);
    for (const x of previsto) if (id !== 'ammollo' || x.id === 'vera') { const e = s.eroi.find(y => y.id === x.id), p = prima.find(y => y.id === x.id); assert.equal(e.pv - p.pv, x.cura, `${id} ${x.id}`); assert.equal(e.scudo - p.scudo, x.scudo || 0, `${id} ${x.id}`); }
  }
});

// --- Più di uno dello stesso ruolo ---
test('due tank, due healer e due di fuoco insieme non si confondono', () => {
  const s = R.iniziaGilda(progressi(), 7, 'cripta', ['cesira', 'marina', 'linda', 'selva', 'vera', 'zeno']), e = Object.fromEntries(s.eroi.map(x => [x.id, x]));
  for (const x of s.eroi) Object.assign(x, { critico: -1, pv: 1000, pvMax: 1000, attacco: 100 });
  Object.assign(s.nemici[0], { pv: 1e6, pvMax: 1e6, attacco: 100, mira: 'vera' }); const n = s.nemici[0];
  usa(s, 'marina', 'richiamo', e.marina); usa(s, 'cesira', 'crosta', e.cesira);
  agisce(s, n);
  assert.equal(e.vera.pv, 1000, 'chi provoca prende il colpo');
  assert.equal([e.marina, e.cesira].filter(x => x.pv < 1000 || x.scudo).length >= 1, true);
  if (e.marina.pv < 1000) assert.equal(n.rogo, 0); else assert.ok(n.rogo > 0, 'brucia solo chi colpisce la Crosta');
  e.vera.pv = 100; usa(s, 'selva', 'linfaViva', e.vera); vicino(e.vera.pv, 100 + 1000 * S.linfaViva.rimargina);
  e.vera.pv = 100; usa(s, 'linda', 'ammollo', e.vera); vicino(e.vera.pv, 100 + 1000 * S.ammollo.rimargina);
  n.traccia = ''; usa(s, 'zeno', 'petardo', n); assert.deepEqual(reazioni(usa(s, 'vera', 'dardo', n)), [], 'fuoco su fuoco non reagisce');
});

// --- Interfaccia ---
test('gli stati nuovi hanno la loro icona, ognuna diversa, e la legenda dice da dove viene lo scudo di Cesira', () => {
  const leggi = f => require('fs').readFileSync(require('path').join(__dirname, '../grafica', f), 'utf8'), ASPETTO = require('../grafica/aspetto.js');
  const Stati = new Function('D', 'R', leggi('stati.js') + '; return Stati;')(D, R), nemico = u => Stati.nemico({ tipo: 'scheletro', ...u }, new Map()).map(([id, n]) => `${id} ${n}`);
  assert.ok(['arpionato 3', 'afa '].every(x => nemico({ arpionato: 3, afa: 1 }).includes(x)));
  assert.deepEqual(Stati.eroe({ crosta: 1, crostaDura: 4, ammollo: 1, acceso: 2, lievito: 2, colori: 3 }, false, new Map()).map(x => x.join(' ')), ['crosta 1', 'crostaDura 4', 'ammollo 1', 'acceso 2', 'lievito 2', 'colori 3']);
  for (const id of ['arpionato', 'afa']) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.stati.nemici[id].icona), id);
  for (const id of ['crosta', 'crostaDura', 'ammollo', 'acceso', 'lievito', 'colori']) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.stati.eroi[id].icona), id);
  for (const id of [...NUOVI.flatMap(c => G.personaggi[c].skill), ...Object.keys(U).filter(k => NUOVI.includes(U[k].di))]) assert.ok(ASPETTO.icone.nomi.includes(ASPETTO.mosse[id]?.icona), id);
  const { s } = scontro(1, { proprie: { cesira: 'panePerTutti' } });
  assert.deepEqual(Stati.fontiScudo(s).find(([id]) => id === 'cesira'), ['cesira', ['lievito', 'panePerTutti']]);
});

// --- Gilda ---
test('si vedono e si comprano solo finiti il Giardino e il loro capitolo, al prezzo di tutti gli altri', () => {
  const p = R.nuoviProgressi(); p.oro = 1e6; p.gilda = [];
  for (const id of ['cripta', 'fucina', 'castello', 'osservatorio', 'teatro', 'tribunale']) if (id in p.completate) p.completate[id] = 1;
  for (const id of NUOVI) { assert.equal(R.nellaGilda(p, id), false, id); assert.ok(!R.arruola(p, id), id); }
  p.completate.giardino = 1;
  for (const id of NUOVI) { assert.equal(R.nellaGilda(p, id), false, id); assert.ok(!R.arruola(p, id) && !R.inVetrina(p).includes(id), `${id}: il suo capitolo è da finire`); }
  Object.assign(p, { completate: { ...p.completate, giardino: 0 }, ingaggi: ['bucato', 'botti'] });
  for (const id of NUOVI) assert.ok(!R.nellaGilda(p, id) && !R.arruola(p, id), `${id}: il Giardino serve comunque`);
  p.completate.giardino = 1;
  for (const id of NUOVI) { assert.equal(R.nellaGilda(p, id), true, id); assert.equal(R.prezzoGilda(p, id), G.prezzo, id); const { oro } = p; assert.ok(R.arruola(p, id), id); assert.equal(oro - p.oro, G.prezzo); assert.ok(p.gilda.includes(id)); assert.equal(p.livelli[id], 1); }
  assert.deepEqual(R.primiGilda, VECCHI.filter(id => id !== G.quest.chi));
  assert.deepEqual(R.inVetrina(p), DIECI);
  p.completate.giardino = 0; assert.deepEqual(R.inVetrina(p), VECCHI, 'prima non si vedono nemmeno: nella sede restano i sei');
});
test('la Stampede e le scelte della pagina: con dieci in gilda le squadre proposte sono piene e senza doppioni', () => {
  const p = progressi(); p.gilda = [...DIECI]; p.reclute = Object.keys(DATI.personaggi).filter(id => !['lui', 'lei'].includes(id));
  const due = R.squadreProposte(p);
  assert.deepEqual(due.map(l => l.length), Array(2).fill(DATI.stampede.quanti)); assert.equal(new Set(due.flat()).size, due.flat().length);
});
test('la squadra si sceglie tra dieci: mai più di sei in campo, e chi non sceglie ha un ruolo per ognuno', () => {
  const p = progressi(); p.oro = 1e7; p.gilda = [...DIECI];
  assert.equal(R.iniziaGilda(p, 3, 'cripta', DIECI), null, 'dieci non entrano');
  const proposta = R.propostaGilda(p);
  assert.equal(proposta.length, G.massimo); assert.equal(new Set(proposta.map(id => G.personaggi[id].ruolo)).size, G.massimo);
  assert.deepEqual(R.propostaGilda(p, NUOVI), NUOVI);
  assert.equal(R.propostaGilda(p, DIECI).length, G.massimo);
  const scelti = ['cesira', 'linda', 'nilo', 'zeno', 'vera', 'juan'], s = R.iniziaGilda(p, 3, 'cripta', scelti);
  assert.deepEqual(s.eroi.map(e => e.id).sort(), [...scelti].sort());
});
test('nelle zone a due squadre la seconda è al massimo di sei, e si può scegliere', () => {
  const p = progressi(); p.gilda = [...DIECI]; p.reclute = Object.keys(DATI.personaggi).filter(id => !['lui', 'lei'].includes(id));
  for (const regione of Object.keys(DATI.regioni).filter(id => DATI.regioni[id].schiere || DATI.regioni[id].dueSquadre || ['pozzo', 'casa'].includes(id))) {
    const s = R.iniziaRun(p, 5, false, regione), scelta = R.iniziaRun(p, 5, false, regione, ['cesira', 'linda', 'nilo', 'zeno']);
    for (const x of [s, scelta]) if (x) { const altra = x.gilda ? x.eroi : x.schiera?.altra.eroi || []; assert.ok(altra.length <= G.massimo, `${regione} ${altra.length}`); }
  }
});

test('salvataggio: chi aveva già la gilda non perde niente, e una run a metà si riprende', () => {
  const assunti = ids => { const p = progressi(); Object.assign(p, { oro: 1e6, gilda: [], quest: 3, ingaggi: ['bucato', 'botti'] }); for (const id of ids) assert.ok(R.arruola(p, id), id); return p; }, p = assunti(VECCHI); for (const id of VECCHI) { p.livelli[id] = 30; p.esperienza[id] = 5; }
  const s = R.iniziaGilda(p, 3, 'cripta', VECCHI), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  v.versione = 52;
  for (const e of v.run.eroi) for (const k of ['lievito', 'crosta', 'crostaDura', 'ammollo', 'acceso', 'colori']) delete e[k];
  for (const n of v.run.nemici) for (const k of ['arpionato', 'afa']) delete n[k];
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.deepEqual(letto.progressi.gilda, VECCHI);
  for (const id of VECCHI) assert.equal(letto.progressi.livelli[id], 30, id);
  const ultiComprate = require('./carica').ultiDiPrima(R, p); assert.ok(!ultiComprate.some(u => U[u]?.con && NUOVI.includes(U[u].di)), 'le ulti in due dei nuovi non si regalano');
  assert.deepEqual(letto.run, { ...s, ultiComprate });
  const q = assunti(DIECI), t = R.iniziaGilda(q, 3, 'cripta', [...NUOVI, 'vera', 'juan']);
  const giro = R.leggiSalvataggio(R.scriviSalvataggio(q, {}, t)); assert.deepEqual([giro.progressi, giro.run], [q, t]);
});

test('Auto finisce run intere con i nuovi in ogni zona, e usa ogni loro mossa e ulti', () => {
  const usate = new Set(), zone = Object.keys(DATI.regioni).filter(id => !R.conMete(id) && !R.soloStoria(id));
  for (const regione of zone) for (let seme = 1; seme <= 3; seme++) for (const squadra of [NUOVI, [...NUOVI, 'juan', 'nerina']]) {
    const proprie = Object.fromEntries(NUOVI.map(id => [id, R.ultiPer(id)[seme % 3]])), s = R.iniziaGilda(progressi({ proprie }), seme, regione, squadra);
    for (const e of s.eroi) Object.assign(e, { pv: e.pvMax * (seme % 3 ? 4 : 2), pvMax: e.pvMax * (seme % 3 ? 4 : 2), attacco: e.attacco * 3 });   // più fragili quando Linda porta Gran piena: Auto la tiene per chi sta male
    let mosse = 0;
    while (R.inCorso(s) && mosse++ < 5000) {
      const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
      if (u) { usate.add(u.ulti); assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); }
      else if (s.fase === 'avanza') { for (const x of Object.values(R.previsioni(s))) if ('danno' in x) assert.ok(Number.isFinite(x.danno)); R.avanza(s); }
      else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); const m = R.sceltaAutomatica(s); usate.add(m.skill); assert.ok(R.esegui(s, m.skill, m.bersaglio), `${m.skill} ${m.bersaglio}`); }
      else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
      else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'percorso') R.scegliStrada(s, 0);
      else R.riposa(s, 'cura');
      assert.doesNotMatch(JSON.stringify([s.eroi, s.nemici]), /"(pv|attacco|scudo|attesa|energia|rogo|lievito|crosta|ammollo|acceso|colori|arpionato|afa)":null/, `${regione} ${seme}`);
    }
    assert.ok(['vittoria', 'sconfitta'].includes(s.fase), `${regione} ${seme}: ${s.fase}`);
  }
  assert.deepEqual([...NUOVI.flatMap(c => G.personaggi[c].skill), ...Object.keys(U).filter(k => NUOVI.includes(U[k].di))].filter(id => !usate.has(id)), [], 'Auto non le usa mai');
});
