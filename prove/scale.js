// Chi colpisce in base alla vita o alla difesa invece che all'attacco: quanto fa male, che cosa gli serve, la sua difesa e i salvataggi della 63. node --test prove/scale.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { gildaCresciuta } = require('./carica'), { DATI, creaRegole } = require('./carica')({ difese: false }), R = creaRegole(DATI), D = R.dati, SB = DATI.substat, ALTO = SB.gradi.length - 1;
const TUTTI = Object.keys(D.personaggi), CHI = TUTTI.filter(id => D.personaggi[id].scala), ALTRI = TUTTI.filter(id => !CHI.includes(id)), scala = id => D.personaggi[id].scala, ZONE = Object.keys(DATI.regioni);
const { primaDegliSlot, primaDeiLivelli, diPartenza, speseAllora } = require('./gear-vecchio');
const copia = x => JSON.parse(JSON.stringify(x)), pezzi = (id, slot) => Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].slot === slot), iniziale = (id, slot) => pezzi(id, slot).find(g => D.gear[g].iniziale), LIVELLI = D.gear.spada.livelli.map((_, i) => i + 1), MASSIMO = DATI.generali.livelli.costi.length + 1;
// Le stesse regole, ma con tutti che colpiscono in base all'attacco: è la tabella da cui vengono le rese
const daAttacco = (() => {
  const pagina = fs.readFileSync(path.join(__dirname, '../prototipo/index.html'), 'utf8'), script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map(m => m[1]).join('\n').replace(/ scala: '(vita|difesa)',/g, '');
  const x = new Function(script + '\nreturn { DATI, creaRegole };')(), R2 = x.creaRegole(x.DATI);
  assert.ok(TUTTI.every(id => !R2.dati.personaggi[id].scala));
  return R2;
})();
// Un personaggio nudo di substat e nodi, con quei pezzi a quel livello
function con(id, { arma = iniziale(id, 'arma'), armatura = iniziale(id, 'armatura'), gear = 1, corazza = gear, livello = 1, righe = null, refine = {}, nodi = [] }, regole = R) {
  const p = regole.nuoviProgressi();
  p.equip[id] = { arma, armatura }; p.gear[arma] = gear; p.gear[armatura] = corazza; p.nodi = nodi; p.refine = refine;
  p.substat = righe && { [arma]: { righe, rune: 0 }, [armatura]: { righe: [], rune: 0 } };
  return regole.statistiche(p, id, livello);
}
// Chi ha finito tutto, con la gilda al completo
function finita(livello = MASSIMO) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo || DATI.personaggi[id]?.comprabile);
  Object.assign(p, { healer: 'chierica', tank: 'pietra', spalla: 'gladiatrice', dot: 'fuochista', oro: 1e7, quest: 3, ingaggi: [...R.capitoli] });
  for (const id in p.livelli) p.livelli[id] = livello;
  for (const id in p.gear) if (D.gear[id].iniziale) p.gear[id] = D.gear[id].livelli.length;
  R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) assert.ok(R.arruola(p, id), id);
  return gildaCresciuta(R, p);
}
const eroiDi = s => [...R.tutti(s), ...(s.stampede?.altra.eroi || []), ...s.dimenticati.map(x => x.eroe).filter(Boolean)];

test('sono nove, e le loro armi non danno attacco ma la resa della loro statistica', () => {
  assert.deepEqual([...CHI].sort(), ['carceriere', 'cesira', 'chierica', 'gladiatrice', 'linda', 'macellaio', 'marina', 'pietra', 'selva']);
  for (const id of CHI) {
    for (const g of pezzi(id, 'arma')) for (const l of D.gear[g].livelli) { assert.ok(!('attacco' in l) && l[R.principale(g)] > 0, g); assert.equal(R.principale(g), { vita: 'resaVita', difesa: 'resaDifesa' }[scala(id)]); }
    for (const g of pezzi(id, 'armatura')) for (const l of D.gear[g].livelli) assert.equal(l.difesa > 0, scala(id) === 'difesa', g);
  }
  for (const id of ALTRI) for (const g of pezzi(id, 'arma')) assert.ok(D.gear[g].livelli.every(l => !('resaVita' in l) && !('resaDifesa' in l)), g);
});
test('con il gear di partenza alla pari chi scala sulla difesa colpisce come direbbe la tabella d\'attacco, entro il 3% o un punto; chi scala sulla vita ci arriva con lo skill tree', () => {
  // Ai primi tre livelli la tabella d'attacco cresce meno dell'armatura: lì la resa non scende, e chi scala può solo guadagnarci, mai più del 10%
  for (const id of CHI) if ((D.personaggi[id].peso ?? 1) === 1) for (const livello of [1, 10, MASSIMO]) for (const gear of LIVELLI) {
    const sua = scala(id) === 'difesa', nodi = sua ? [] : Object.keys(D.nodi).filter(n => D.nodi[n].ramo === id && !D.nodi[n].su);
    const suo = con(id, { gear, livello, nodi }).attacco, tabella = con(id, { gear, livello, nodi }, daAttacco).attacco, dove = `${id}, gear ${gear}, livello ${livello}: ${suo} e ${tabella}`;
    assert.ok(suo >= tabella * 0.97 - 1, dove);
    if (sua) assert.ok(suo <= tabella * (gear < 4 ? 1.1 : 1.03) + 1, dove);
    else if (gear === D.gear[iniziale(id, 'arma')].livelli.length) assert.ok(suo <= tabella * 1.15, dove);
    if (!sua) assert.ok(con(id, { gear, livello }).attacco >= con(id, { gear, livello }, daAttacco).attacco * 0.6 - 1, `senza albero, ${dove}`);
  }
});
test('la vita o la difesa in percento alza i danni di chi scala su quella, l\'attacco no; per gli altri il contrario', () => {
  for (const id of TUTTI) {
    const attacco = (...righe) => con(id, { gear: 15, livello: MASSIMO, righe }).attacco, niente = attacco(), sua = scala(id) || 'attacco', fisse = { attacco: 'attaccoFisso', vita: 'vitaFissa', difesa: 'difesaFissa' };
    for (const stat of ['attacco', 'vita', 'difesa']) {
      const piu = attacco([stat, ALTO]) / niente - 1;
      if (stat === sua) assert.ok(Math.abs(piu - SB.voci[stat][ALTO] / 100) < 0.01, `${id} ${stat}: ${piu}`); else   // la statistica è un numero intero: a chi ne ha poca un punto pesa quasi l'1%
        assert.equal(piu, 0, `${id} ${stat}`);
      const fissa = attacco([fisse[stat], ALTO]);
      assert.equal(fissa > niente, stat === sua, `${id} ${fisse[stat]}`);
    }
  }
});
test('la resa non scende mai salendo di livello, con ogni arma e ogni refine; un\'armatura più grande alza i danni solo a chi scala', () => {
  for (const id of CHI) {
    for (const arma of pezzi(id, 'arma')) for (const refine of [0, 3, 8]) LIVELLI.slice(1).forEach(gear => {
      const [prima, dopo] = [gear - 1, gear].map(gear => con(id, { arma, gear, corazza: 1, refine: { [arma]: refine } }));
      assert.ok(dopo.resa > prima.resa && dopo.attacco >= prima.attacco, `${arma} ${gear}, refine ${refine}: ${prima.resa} -> ${dopo.resa}`);
    });
    for (const armatura of pezzi(id, 'armatura')) for (const corazza of LIVELLI.slice(1)) assert.ok(con(id, { armatura, gear: 15, corazza }).attacco > con(id, { armatura, gear: 15, corazza: corazza - 1 }).attacco, `${armatura} ${corazza}`);
  }
  for (const id of ALTRI) assert.equal(con(id, { gear: 15, corazza: 20 }).attacco, con(id, { gear: 15, corazza: 1 }).attacco, id);
});
test('la difesa toglie davvero la sua parte da ogni colpo, e la previsione è quello che succede', () => {
  const p = finita();
  for (const id of TUTTI) {
    const colpo = para => {
      const s = R.runDiProva({ ...p, nodi: [], substat: null }, id), n = s.nemici[0], e = R.unita(s, id);
      Object.assign(s, { nemici: [n], buff: [], adatta: null });
      assert.equal(e.para, scala(id) === 'difesa' ? DATI.scale.para : 0, id);
      if (para !== undefined) e.para = para;
      for (const x of s.eroi) Object.assign(x, { attesa: 90, guardia: 0, copertura: 0, protetto: 0, scudo: 0 });
      Object.assign(e, { pv: 1e6, pvMax: 1e6 });
      Object.assign(n, { tipo: 'scheletro', attacco: 1000, mira: id, attesa: 1, turni: 0, pv: 1e9, pvMax: 1e9 });
      Object.assign(s, { fase: 'avanza', attore: null });
      const prevista = R.previsioni(s)[n.id], ev = R.avanza(s);
      if (s.fase === 'parata') ev.push(...R.risolviParata(s, 'fallita'));
      const preso = ev.find(x => x.tipo === 'danno' && x.id === id).valore;
      assert.equal(prevista.colpi.find(c => c.id === id).danno, preso, id);
      return preso;
    };
    if (scala(id) === 'difesa') { const pieno = colpo(0); assert.ok(pieno > 100); assert.equal(colpo(), Math.round(pieno * (1 - DATI.scale.para)), id); } else colpo();
  }
  const piu = con('pietra', { righe: [['difesa', ALTO]] }).para;
  assert.ok(Math.abs(piu - DATI.scale.para * (1 + SB.voci.difesa[ALTO] / 100)) < 1e-9, 'cresce con la difesa in percento');
});
test('salire di livello in una run alza anche l\'attacco di chi scala', () => {
  const p = R.nuoviProgressi();
  p.completate.cripta = p.completate.fucina = p.vinti.re = p.vinti.colosso = p.gear.zannaRe = p.gear.piastra = 1;
  for (const id of ['chierica', 'pietra']) { if (!p.reclute.includes(id)) p.reclute.push(id); R.scegliRecluta(p, id); }
  const soglia = DATI.generali.livelli.soglie[0];
  for (const id of ['chierica', 'pietra']) p.esperienza[id] = soglia - 1;
  const s = R.nuovaRun(1, p, false, 'arena'), prima = copia(s.eroi);
  for (let i = 0; i < 500 && !s.saliti.length && R.inCorso(s); i++) {
    for (const n of s.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: D.nemici[n.tipo].barre || 1 });
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
  for (const id of ['chierica', 'pietra']) {
    const e = R.unita(s, id), era = prima.find(x => x.id === id), atteso = R.statistiche(p, id, e.livello);
    assert.ok(e.livello > era.livello && e.attacco > era.attacco, `${id}: ${era.attacco} -> ${e.attacco}`);
    assert.deepEqual([e.attacco, e.difesa, e.para, e.resa], [atteso.attacco, atteso.difesa, atteso.para, atteso.resa], id);
  }
});

// --- In ogni tipo di run ---
const strada = (s, dove) => {
  for (let i = 0; i < 20000 && R.inCorso(s) && !dove(s); i++) {
    for (const n of s.nemici) if (n.pv > 1) Object.assign(n, { pv: 1, scudo: 0, lastre: 0, barra: D.nemici[n.tipo].barre || 1 });
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else if (s.fase === 'riposo') R.riposa(s, 'cura'); else if (s.fase === 'percorso') R.scegliStrada(s, 0); else if (s.fase === 'schieramento') (s.stampede ? R.entraOndata : R.entraMeta)(s);
    else if (s.fase === 'lato') R.scegliLato(s, 0); else if (s.fase === 'bivio') R.esciOndate(s); else if (s.fase === 'dimentica') R.dimentica(s, R.daDimenticare(s)[0], 'pietra'); else if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
  assert.ok(dove(s), `ferma al piano ${s.piano}, ${s.fase}`); return s;
};
const forme = p => ({
  torre: R.iniziaRun(p, 2, false, 'arena'), 'due squadre': R.iniziaRun(p, 2, false, 'giardino'), gilda: R.iniziaGilda(p, 2, 'cripta', ['marina', 'selva', 'cesira', 'linda']), ombra: R.iniziaOmbra(p, 2, 're'), ondate: R.iniziaOndate(p, 2),
  Stampede: R.iniziaStampede(p, 2, R.squadreProposte(p)), mercenari: R.iniziaRun({ ...p, healer: 'chierica', tank: 'carceriere', assalto: 'macellaio', spalla: null, dot: null }, 2, false, 'arena'),
  Casa: strada(R.iniziaRun(p, 2, false, 'casa'), s => s.dimenticati.some(x => x.eroe) && s.fase === 'avanza'),
});
test('in ogni tipo di run, a scuola e in prova, chi scala ha tutti i suoi numeri', () => {
  const p = finita(), runs = { ...forme(p), ...Object.fromEntries(R.lezioni.map(id => ['scuola ' + id, R.iniziaLezione(p, id)]).filter(([, s]) => s)), ...Object.fromEntries(TUTTI.map(id => ['prova di ' + id, R.runDiProva(p, id)])) }, visti = new Set();
  assert.ok(Object.keys(runs).some(k => k.startsWith('scuola')));
  for (const [nome, s] of Object.entries(runs)) { assert.ok(s, nome); for (const e of eroiDi(s)) {
    visti.add(e.id);
    for (const x of [e, e.basi]) { assert.equal(x.scala, scala(e.id) || null, `${nome} ${e.id}`); for (const k of ['resa', 'difesa', 'para', 'attacco']) assert.ok(Number.isFinite(x[k]), `${nome} ${e.id} ${k}: ${x[k]}`); assert.equal(x.resa > 0, !!scala(e.id)); assert.equal(x.para > 0, scala(e.id) === 'difesa'); assert.equal(x.difesa > 0, scala(e.id) === 'difesa'); }
    assert.ok(e.attacco > 0, `${nome} ${e.id}`);
  } }
  assert.deepEqual(CHI.filter(id => !visti.has(id)), []);
});

// --- Salvataggi della 63 ---
const della63 = (p, s = null, cambia = () => {}) => {
  const v = primaDegliSlot(DATI, JSON.parse(R.scriviSalvataggio(p, {}, s)));
  if (v.run) for (const eroi of [v.run.eroi, v.run.schiera?.altra.eroi, v.run.stampede?.altra.eroi, v.run.dimenticati.map(x => x.eroe)]) for (const e of eroi || []) if (e) for (const x of [e, e.basi]) { for (const k of ['scala', 'resa', 'difesa', 'para']) delete x[k]; if (x === e.basi) x.attacco = e.attacco; }
  cambia(v.progressi); v.versione = 63;
  return R.leggiSalvataggio(JSON.stringify(v));
};
test('versione 63: le substat d\'attacco di chi scala passano alla sua statistica, senza righe doppie e senza perdere gradi e upgrade', () => {
  const p = finita(), perUpgrade = righe => [...righe].sort((a, b) => b.length - a.length), gradi = righe => righe.map(r => r.slice(1));   // la 65 mette prima quelle con più upgrade, e a parità resta l'ordine
  for (const id of TUTTI) for (const slot of ['arma', 'armatura']) for (const righe of [
    [['attacco', 2, 1, 0], ['critico', 0], ['attaccoFisso', 1, 2], ['velocita', 0], ['cure', 1]],
    [['critico', 1], ['attacco', 1, 2], ['vita', 2], ['difesa', 0], ['cure', 0]],
    [['attaccoFisso', 2, 2, 1], ['vitaFissa', 1], ['difesaFissa', 1], ['cure', 0], ['critico', 0]],
    [['attacco', 1], ['vita', 2, 0], ['vitaFissa', 1], ['difesa', 2], ['difesaFissa', 0]],
  ].map(perUpgrade)) {
    const g = iniziale(id, slot), letto = della63(p, null, v => { v.substat = { [g]: { righe, mancati: 3 } }; }).progressi.substat[g], stat = letto.righe.map(r => r[0]), sue = { vita: ['vita', 'vitaFissa'], difesa: ['difesa', 'difesaFissa'] }[scala(id)], prima = righe.map(r => r[0]);
    assert.deepEqual(gradi(letto.righe), gradi(righe), g); assert.equal(letto.rune, speseAllora(DATI, g, letto.righe, 3), `rune spese su ${g}`);
    assert.equal(new Set(stat).size, stat.length, g);
    if (!sue) { assert.deepEqual(letto.righe, righe); continue; }
    prima.forEach((k, i) => { if (!['attacco', 'attaccoFisso'].includes(k)) assert.equal(stat[i], k); else assert.ok(sue.includes(stat[i]) || (stat[i] === k && sue.every(x => prima.includes(x))), `${g}: ${k} -> ${stat[i]}`); });
  }
  // Quelle da tre righe, di prima della 60: la riga d'attacco passa subito, prima che le nuove di partenza le prendano il posto
  const v = primaDeiLivelli(DATI, JSON.parse(R.scriviSalvataggio(p))); v.versione = 59; v.progressi.substat = { bastone: { righe: [['attacco', ALTO], ['critDanno', 1], ['vita', 0]], mancati: 0 } };
  const { righe } = R.leggiSalvataggio(JSON.stringify(v)).progressi.substat.bastone;
  assert.deepEqual([['vitaFissa', ALTO], ['critDanno', 1], ['vita', 0]].filter(([k, grado]) => !righe.some(r => r[0] === k && r[1] === grado)), []); assert.equal(new Set(righe.map(r => r[0])).size, 5); assert.ok(!righe.some(([k]) => k === 'attacco'));
  // Righe rovinate non fermano i progressi: quel pezzo torna alle substat di partenza, o agli slot vuoti se le sue non si capiscono
  const base = { righe: diPartenza(DATI, 'bastone'), rune: 0 };
  for (const [righe, attese] of [[[null, null], base], ['x', base], [[1, 2], base], [base.righe.with(0, ['boh', 0]), undefined], [base.righe.with(0, base.righe[1]), undefined]]) { const letto = della63(p, null, v => { v.substat = { bastone: { righe, mancati: 0 } }; }); assert.ok(letto); assert.deepEqual(letto.progressi.substat.bastone, attese, JSON.stringify(righe)); }
});
test('versione 63: una run in corso si riprende con i numeri che aveva, in ogni forma, e si gioca', () => {
  const p = finita();
  for (const [nome, s] of Object.entries(forme(p))) {
    const { run } = della63(nome === 'mercenari' ? { ...p, assalto: 'macellaio', tank: 'carceriere', spalla: null, dot: null } : p, s);
    assert.ok(run, nome);
    const prima = eroiDi(s);
    eroiDi(run).forEach((e, i) => { assert.deepEqual([e.id, e.attacco, e.pvMax, e.resa, e.difesa, e.para], [prima[i].id, prima[i].attacco, prima[i].pvMax, 0, 0, 0], nome); assert.equal(e.basi.resa, 0); });
    assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run, `${nome}: anche di adesso`);
    assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run)).run, `${nome}: si risalva`);
    let passi = 0; strada(run, () => ++passi > 60 || !R.inCorso(run));   // e va avanti
    for (const e of eroiDi(run)) assert.ok([e.attacco, e.pvMax, e.pv].every(Number.isFinite), `${nome} ${e.id}`);
  }
});
