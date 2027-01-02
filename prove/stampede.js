// La Stampede dei boss: due squadre da quattro miste contro tutti i boss e i guardiani delle prime otto zone. node --test prove/stampede.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')({ animali: true }), R = creaRegole(DATI), { progressi, squadre, scontro } = require('./simula-stampede');
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const T = DATI.stampede, copia = x => JSON.parse(JSON.stringify(x)), gilda = id => !!DATI.gilda.personaggi[id], MISTE = squadre(R, null, 'miste');
const pronti = (tappa = 'giardino') => progressi(R, tappa);
const via = (p, l = MISTE, seme = 7) => R.iniziaStampede(p, seme, l);
// Vince lo scontro sul posto: l'ultimo colpo è di un eroe, e gli altri nemici sono già caduti
function vinci(s) {
  if (s.fase === 'schieramento') R.entraOndata(s);
  if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  for (let i = 0; i < 400 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    for (const n of s.nemici) if (n.pv > 0) Object.assign(n, { pv: 1, scudo: 0 });
    if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    else if (s.fase === 'avanza') R.avanza(s);
    else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));
    else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
  assert.ok(!['avanza', 'azione', 'parata', 'sconfitta'].includes(s.fase), s.fase);
}
function perdi(s) {
  if (s.fase === 'schieramento') R.entraOndata(s);
  if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  for (let i = 0; i < 2000 && s.fase !== 'sconfitta'; i++) {
    for (const e of s.eroi) if (e.pv > 0) Object.assign(e, { pv: 1, scudo: 0 });
    for (const n of s.nemici) if (n.pv > 0) n.pv = n.pvMax;
    if (s.fase === 'parata') R.risolviParata(s, 'fallita');
    else if (s.fase === 'avanza') R.avanza(s);
    else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));
    else { const id = R.mosseEroe(s.eroi.find(e => e.id === s.attore)).find(k => !R.blocco(s, k)); R.esegui(s, id, R.bersagliValidi(s, id)[0].id); }
  }
  assert.equal(s.fase, 'sconfitta');
}
const rilegge = (p, s, dove) => {
  assert.deepEqual(copia(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run), copia(s), dove);
};

function letta(p, s) { try { return R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run; } catch { return null; } }

test('ci sono tutti i boss e i guardiani delle prime otto zone, una volta sola, e ogni scontro ha un boss e almeno un guardiano', () => {
  const p = pronti(), viste = new Set();
  for (let seme = 1; seme <= 40; seme++) {
    const { coppie } = via(p, MISTE, seme).stampede, chi = coppie.flat();
    assert.equal(chi.length, 17); assert.deepEqual([...chi].sort(), [...R.capiStampede].sort());
    for (const [b, ...g] of coppie) { assert.ok(DATI.nemici[b].capo && g.length); viste.add(b + '+' + g[0]); if (g.length > 1) assert.ok(T.conTre.includes(b)); }
  }
  assert.ok(viste.size > 50, 'le coppie cambiano ogni volta');
});
test('le squadre sono due da quattro con chi si vuole, storia e gilda insieme; tutto il resto non va', () => {
  const p = pronti(), [a, b] = MISTE;
  assert.ok(R.squadreValide(p, MISTE)); assert.ok(R.squadreValide(p, R.squadreProposte(p)));
  assert.ok(a.some(gilda) && a.some(id => !gilda(id)));
  for (const no of [[a.slice(1), b], [a, a], [a], [[...a.slice(1), 'nessuno'], b], null]) { assert.ok(!R.squadreValide(p, no)); assert.equal(R.iniziaStampede(p, 1, no), null); }
  via(p);
  assert.deepEqual(R.squadreProposte(p).map(l => [...l].sort()), MISTE.map(l => [...l].sort()), 'si ricorda le ultime');
});
test('prima di ogni scontro la gilda offre tre buff, e quello scelto vale solo lì, già potenziato', () => {
  const p = pronti(), s = via(p), usati = [];
  while (R.inCorso(s)) {
    assert.equal(s.fase, 'schieramento'); assert.equal(s.buff.length, 0);
    const { ondata, meta, prima } = s.stampede;
    assert.ok(R.entraOndata(s)); assert.equal(s.offerta.length, T.buff); assert.equal(new Set(s.offerta).size, T.buff);
    const id = s.offerta[1], capi = s.stampede.coppie[ondata * 2 + meta];
    R.scegliBuff(s, id); usati.push(id);
    assert.deepEqual(s.buff, [id]); assert.deepEqual(s.potenziati, DATI.buff[id]?.potenziato || DATI.gilda.buff[id]?.potenziato ? [id] : []);
    assert.deepEqual(s.nemici.map(n => n.tipo), capi);
    assert.equal(s.stampede.squadra, meta ? 1 - prima : prima);
    vinci(s);
  }
  assert.equal(usati.length, 8); assert.equal(s.fase, 'uscita');
});
test('le squadre si scambiano solo prima del primo scontro di un\'ondata', () => {
  const s = via(pronti()), [a, b] = R.ondataStampede(s).map(x => x.squadra);
  assert.ok(R.scambiaOndata(s)); assert.deepEqual(R.ondataStampede(s).map(x => x.squadra), [b, a]);
  vinci(s);
  assert.equal(s.stampede.meta, 1); assert.ok(!R.scambiaOndata(s)); assert.ok(R.ondataStampede(s)[0].fatta);
});
test('quello che si legge dei nemici prima di uno scontro è quello che si trova', () => {
  const s = via(pronti());
  for (let i = 0; i < 8; i++) {
    const letti = R.ondataStampede(s)[s.stampede.meta].nemici.map(n => [n.tipo, n.pv, n.attacco]);
    R.entraOndata(s); s.offerta[0] = 'tempra'; R.scegliBuff(s, 'tempra');
    assert.deepEqual(s.nemici.map(n => [n.tipo, n.pvMax, Math.round(n.attacco)]), letti);
    vinci(s);
  }
});
test('il salvataggio si rilegge uguale a ogni passo, con squadre miste, divise e a caso', () => {
  for (const [i, come] of ['miste', 'divise', 'acaso'].entries()) {
    const p = pronti(i % 2 ? 'casa' : 'giardino'), s = via(p, squadre(R, p, come), 11 + i);
    if (i % 2) R.scambiaOndata(s);
    for (let k = 0; R.inCorso(s); k++) {
      rilegge(p, s, `${come} ${k} ${s.fase}`);
      R.entraOndata(s); rilegge(p, s, `${come} ${k} buff`);
      R.scegliBuff(s, s.offerta[0]); rilegge(p, s, `${come} ${k} scontro`);
      for (let j = 0; j < 8 && ['avanza', 'azione', 'parata'].includes(s.fase); j++) {
        for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
        if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else if (s.fase === 'avanza') R.avanza(s); else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
        rilegge(p, s, `${come} ${k} mossa ${j}`);
      }
      vinci(s);
    }
  }
});
test('un salvataggio truccato non passa', () => {
  const p = pronti(), s = via(p);
  for (const [cosa, f] of Object.entries({
    'due volte lo stesso boss': x => { x.stampede.coppie[0][0] = x.stampede.coppie[1][0]; }, 'ondata che non c\'è': x => { x.stampede.ondata = 9; }, 'stampede già vinta': x => { x.stampede.vinte = 3; },
    'un buff in tasca': x => { x.buff = ['tempra']; }, 'uno in tutte e due le squadre': x => { x.stampede.altra.eroi[0].id = x.eroi[0].id; },
  })) { const t = copia(s); f(t); assert.ok(!letta(p, t), cosa); }
});
test('finito il Giardino per la prima volta il Pozzo aspetta la Stampede; vinta quella si apre, e l\'essenza arriva', () => {
  const p = pronti(); p.completate.giardino = 0;
  const g = R.iniziaRun(p, 3, false, 'giardino'); g.completate.giardino = 1; g.fase = 'vittoria'; R.incassa(p, g);
  assert.ok(R.stampedeAperta(p)); assert.ok(p.stampede.blocca); assert.ok(!R.regioneAperta(p, 'pozzo'));
  const s = via(p), essenza = p.essenza;
  while (R.inCorso(s)) vinci(s);
  R.incassa(p, s);
  assert.equal(p.stampede.vinte, 1); assert.ok(R.regioneAperta(p, 'pozzo')); assert.ok(p.essenza >= essenza + R.premioStampede(0));
  assert.ok(R.stampedeAperta(p), 'si può rifare'); assert.ok(R.premioStampede(1) < R.premioStampede(0));
});
test('persa con una squadra, il Giardino riparte dal guardiano al piano 5 con i buff di prima, e ribattuto il boss si riapre', () => {
  for (const tante of [0, 1, 3]) {
    const p = pronti(); Object.assign(p.stampede, { blocca: true, buff: { storia: ['tempra', 'piuPunti'], gilda: ['tempra'] } });
    const s = via(p);
    for (let i = 0; i < tante; i++) vinci(s);
    perdi(s); R.incassa(p, s);
    assert.ok(p.stampede.persa); assert.ok(!R.stampedeAperta(p)); assert.equal(via(p), null); assert.ok(!R.regioneAperta(p, 'pozzo')); assert.ok(R.stampedeArrivata(p));
    assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi.stampede.persa);
    const g = R.iniziaRun(p, 5, false, 'giardino');
    assert.equal(g.piano, 5); assert.equal(g.regione, 'giardino'); assert.deepEqual(g.buff, ['tempra', 'piuPunti']); assert.deepEqual(g.schiera.altra.buff, ['tempra']);
    rilegge(p, g, 'ripartenza');
    g.completate.giardino++; g.fase = 'vittoria'; R.incassa(p, g);
    assert.ok(R.stampedeAperta(p)); assert.ok(!p.stampede.persa);
  }
});
test('andarsene a metà è come perdere, e senza buff ricordati se ne ricevono quattro a squadra', () => {
  const p = pronti(); via(p); R.lasciaStampede(p);
  assert.ok(!R.stampedeAperta(p));
  const g = R.iniziaRun(p, 5, false, 'giardino');
  assert.equal(g.piano, 5); assert.equal(g.buff.length, T.restano); assert.equal(g.schiera.altra.buff.length, T.restano);
});
test('chi aveva già il Pozzo aperto lo tiene, e la Stampede lo aspetta', () => {
  const p = pronti('casa'), v = JSON.parse(R.scriviSalvataggio(p));
  assert.ok(v.progressi.stampede); delete v.progressi.stampede; v.versione = 41;
  const q = R.leggiSalvataggio(JSON.stringify(v)).progressi;
  assert.ok(R.regioneAperta(q, 'pozzo')); assert.ok(R.regioneAperta(q, 'casa')); assert.ok(R.stampedeAperta(q));
  const s = via(q); perdi(s); R.incassa(q, s);
  assert.ok(R.regioneAperta(q, 'pozzo'), 'anche se la perde');
});
test('con ogni coppia possibile Auto arriva in fondo allo scontro senza mosse rifiutate', () => {
  const p = pronti();
  for (let k = 0; k < 24; k++) {
    const s = via(p, squadre(R, p, k % 2 ? 'acaso' : 'miste'), 100 + k);
    Object.assign(s.stampede, { ondata: k % 4 });
    R.entraOndata(s); R.scegliBuff(s, s.offerta[k % 3]);
    scontro(R, s, 'auto');
    assert.ok(['schieramento', 'sconfitta', 'uscita'].includes(s.fase), s.stampede.coppie[s.stampede.ondata * 2] + ' ' + s.fase);
  }
});

test('tra uno scontro e l\'altro, senza nemici in campo, le schede dei personaggi si leggono ancora', () => {
  for (const mossa of ['schieramento', 'buff']) for (const quale of [0, 1]) {
    const p = pronti(), s = R.iniziaStampede(p, 5, R.squadreProposte(p));
    if (quale) R.scambiaOndata(s);
    if (mossa === 'buff') R.entraOndata(s);
    s.nemici = [];
    for (const e of s.eroi) {
      assert.doesNotThrow(() => R.valoriPassiva(s, e.id, R.dati.personaggi[e.id].passiva), `${mossa} ${e.id}`);
      for (const id of R.mosseEroe(e)) assert.doesNotThrow(() => R.valoriSkill(s, e.id, id), `${mossa} ${e.id} ${id}`);
    }
  }
});

test('la gilda non offre buff contro ciò che quei nemici non fanno, né Fiducia cieca a chi non ha John e Jane insieme', () => {
  const contro = regione => Object.keys(R.dati.buff).filter(id => R.dati.buff[id].regione === regione), visti = new Set();
  let conOrologiaio = 0;
  for (let seme = 0; seme < 400; seme++) {
    const p = pronti(), s = R.iniziaStampede(p, seme, R.squadreProposte(p)), [boss, ...altri] = s.stampede.coppie[0];
    R.entraOndata(s);
    for (const id of s.offerta) visti.add(id);
    if (altri.includes('orologiaio') && boss !== 'astronoma' && s.offerta.some(id => contro('osservatorio').includes(id))) conOrologiaio++;
    if (![boss, ...altri].some(x => ['orologiaio', 'astronoma'].includes(x))) assert.ok(!s.offerta.some(id => contro('osservatorio').includes(id)), s.offerta.join());
    if (altri.includes('suggeritore') && boss !== 'impresario') assert.ok(!s.offerta.some(id => contro('teatro').includes(id)), s.offerta.join());
  }
  assert.ok(contro('osservatorio').some(id => visti.has(id)), 'con l\'Astronoma escono ancora');
  assert.ok(conOrologiaio > 0, 'anche l\'Orologiaio da solo ha lo scudo: contro di lui i buff degli scudi servono');
});
