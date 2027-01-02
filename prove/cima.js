// La cima, l'ultima zona: chi paga ogni round, il Portinaio e la Torre, i buff di qui, il salvataggio e i finali. node --test prove/cima.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ animali: true });
// Quanto è dura la cima lo dice simula-cima.js, con le substat migliori: qui si guarda come si gioca, con quelle di partenza e i nemici più leggeri
DATI.regioni.cima.torre = { vita: 0.6, danno: 0.5 };
for (const n of [DATI.nemici.portinaio, DATI.nemici.torre]) (n.regola || n).uguali *= 0.5;
const R = creaRegole(DATI), D = R.dati, ids = Object.keys(DATI.regioni), lingue = Object.keys(TESTI), COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino'], Q = DATI.generali.quote, TORRE = DATI.nemici.torre.regola, vicini = (a, b, quanto = 1, dove) => assert.ok(Math.abs(a - b) <= quanto, `${dove || ''} ${a} invece di ${b}`);
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda

// Quassù si sale in quattro: John, Jane e altri due
function progressi({ con = ['chierica', 'pietra'], forte = true } = {}) {
  const p = R.nuoviProgressi(), prima = ids.slice(0, ids.indexOf('cima'));
  for (const id of prima) p.completate[id] = 1;
  p.reclute = [...COMPAGNI];
  for (const id of con) assert.ok(R.scegliRecluta(p, id), id);
  if (forte) {
    for (const id of Object.keys(DATI.personaggi)) { p.livelli[id] = DATI.regioni.cima.livelloMassimo; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(p.livelli[id]); }
    for (const id in DATI.gear) if (D.gear[id].iniziale) p.gear[id] = R.livelloMassimo(p, id);
    p.nodi = Object.keys(DATI.nodi).filter(id => !D.nodi[id].regione || prima.includes(D.nodi[id].regione)); p.tratti = Object.keys(D.tratti);
  }
  return p;
}
const nuova = (seme = 1, p = progressi()) => R.iniziaRun(p, seme, false, 'cima');
const eroe = (s, id) => s.eroi.find(e => e.id === id), sana = s => { for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax; };
function passo(s, paga = R.pagaAutomatica) {
  if (s.fase === 'paga') return R.scegliPaga(s, paga(s));
  if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta.find(id => DATI.buff[id].regione !== 'cima') || s.offerta[0])); return []; }   // quelli di qui cambiano i conti: si provano a parte
  if (s.fase === 'riposo') { R.riposa(s, 'cura'); return []; }
  if (s.fase === 'parata') return R.risolviParata(s, 'blocco');
  const u = R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (s.fase === 'avanza') return R.avanza(s);
  const m = R.sceltaAutomatica(s);
  return R.esegui(s, m.skill, m.bersaglio);
}
// Va avanti finché serve, con la squadra sempre sana. sfianca: la vita di una barra che resta ai nemici, per fare in fretta
function finoA(s, basta, { paga, sfianca = 0, tieni = false } = {}) {
  const ev = [];
  for (let i = 0; i < 20000 && R.inCorso(s) && !basta(s); i++) {
    sana(s);
    if (sfianca) for (const n of s.nemici) if (n.pv > 0) n.pv = Math.min(n.pv, Math.round(n.pvMax * sfianca));
    if (tieni) for (const n of s.nemici) if (n.pv > 0) n.pv = n.pvMax;
    ev.push(...passo(s, paga));
  }
  assert.ok(basta(s), `fermi al piano ${s.piano}, ${s.fase}`);
  return ev;
}
const siPaga = piano => s => s.piano === piano && s.fase === 'paga';
const alPiano = (piano, seme = 1, p) => { const s = nuova(seme, p); finoA(s, siPaga(piano), { sfianca: 0.3 }); return s; };
// La Torre alla barra voluta, appena si deve scegliere chi paga
function allaTorre(barra = 1, seme = 1, p) {
  const s = alPiano(5, seme, p);
  for (let i = 0; i < 5000 && !(s.fase === 'paga' && s.nemici[0].barra === barra); i++) { const [n] = s.nemici; sana(s); n.pv = n.barra < barra ? Math.min(n.pv, Math.round(n.pvMax * 0.1)) : n.pvMax; passo(s); }
  assert.deepEqual([s.fase, s.nemici[0].barra], ['paga', barra]);
  s.nemici[0].pv = s.nemici[0].pvMax;
  return s;
}
const prossimaScelta = (s, paga) => finoA(s, x => x.fase === 'paga' && !x.quote.paga.length, { paga, tieni: true });

// --- La scelta ---
test('ogni round ci si ferma finché la squadra non ha scelto chi paga', () => {
  const s = nuova(3);
  assert.equal(s.quote !== null, true);
  const ev = finoA(s, x => x.fase === 'paga'), apre = ev.find(e => e.tipo === 'quote');
  assert.deepEqual({ round: apre.round, quanti: apre.quanti, imposto: apre.imposto }, { round: 1, quanti: 1, imposto: false });
  assert.deepEqual(apre.possono, s.eroi.map(e => e.id));
  const fermo = JSON.stringify(s); assert.deepEqual(R.avanza(s), []); assert.equal(JSON.stringify(s), fermo, 'senza scelta non si va avanti');
  for (const no of [[], ['lui', 'lei'], ['nessuno'], ['lui', 'lui'], null, 'lui']) assert.equal(R.scegliPaga(s, no), null, JSON.stringify(no));
  const paga = R.scegliPaga(s, ['lei']);
  assert.deepEqual(paga[0], { tipo: 'paga', ids: ['lei'], avanzo: 0, serie: 1, conti: { ...Object.fromEntries(s.eroi.map(e => [e.id, 0])), lei: 1 }, imposto: false });
  assert.equal(s.fase, 'avanza'); assert.deepEqual(s.quote.paga, ['lei']);
  assert.equal(R.scegliPaga(s, ['lui']), null, 'una volta scelto non si cambia');
  prossimaScelta(s);
  assert.equal(s.quote.conti.lei, 1);
});
test('l\'avanzo è quante volte in più si è pagato rispetto a chi ha pagato meno', () => {
  const s = nuova(3); finoA(s, x => x.fase === 'paga');
  Object.assign(s.quote.conti, { lui: 3, lei: 1, chierica: 2, pietra: 5 });
  assert.deepEqual(Object.fromEntries(s.eroi.map(e => [e.id, R.avanzoDi(s, e.id)])), { lui: 2, lei: 0, chierica: 1, pietra: 4 });
  const [paga] = R.scegliPaga(s, ['chierica']);
  assert.equal(paga.avanzo, 1); assert.equal(paga.serie, 0);
});
test('tutti i colpi a bersaglio singolo vanno a chi paga, anche se qualcuno provoca', () => {
  let colpi = 0;
  for (const seme of [1, 2, 3, 4]) {
    const s = nuova(seme);
    for (let i = 0; i < 700 && R.inCorso(s) && s.piano < 4; i++) {
      sana(s);
      const chi = s.quote?.paga || [], ev = passo(s);
      if (ev.some(e => e.tipo === 'paga')) continue;
      for (const e of ev) if (e.tipo === 'azioneNemico' && e.bersagli.length && !D.azioniNemici[e.azione].tutti && !e.alPostoDi && !ev.some(x => x.tipo === 'parata' || x.tipo === 'morte')) { assert.deepEqual(e.bersagli, chi, e.azione); colpi++; }
    }
  }
  assert.ok(colpi > 30, colpi);
});

// --- Quanto costa e quanto rende ---
test('chi paga fuori turno prende colpi più pesanti, fino a un tetto, e i colpi su tutti non cambiano', () => {
  const s = allaTorre(), danno = (n, avanzo) => { const x = structuredClone(s); for (const e of x.eroi) Object.assign(e, { guardia: 0, copertura: 0, granito: 0, provoca: 0, scudo: 0, pv: 1e7, pvMax: 1e7 }); x.quote.errori = 5; x.quote.conti.chierica = avanzo; const [c] = R.previsioniPaga(x, ['chierica'])[x.nemici[0].id].colpi; return c.danno; };
  const solo = danno(0, 0);
  for (const k of [1, 2, 3, TORRE.tetto, TORRE.tetto + 4]) vicini(danno(0, k) / solo, 1 + TORRE.cresce * Math.min(TORRE.tetto, k), 0.001, `avanzo ${k}`);
  const tutti = structuredClone(s); tutti.nemici[0].turni = 1; tutti.quote.errori = 5;
  const peso = k => { const x = structuredClone(tutti); x.quote.conti.chierica = k; return R.previsioniPaga(x, ['chierica'])[x.nemici[0].id].colpi.map(c => c.danno + c.assorbito); };
  assert.deepEqual(peso(0), peso(4));
  const piano = alPiano(1), n = piano.nemici.find(n => n.tipo === 'stivaliVuoti'), colpo = k => { const x = structuredClone(piano); for (const e of x.eroi) Object.assign(e, { guardia: 0, copertura: 0, scudo: 0, pv: 1e7, pvMax: 1e7 }); x.quote.errori = 5; x.quote.conti.chierica = k; return R.previsioniPaga(x, ['chierica'])[n.id].colpi[0].danno; };
  vicini(colpo(2) / colpo(0), 1 + 2 * Q.cresce, 0.001); vicini(colpo(9) / colpo(0), 1 + Q.tetto * Q.cresce, 0.001);
});
test('la penalità ha un tetto ragionevole, e il Portinaio chiede meno della Torre', () => {
  const P = DATI.nemici.portinaio.regola;
  assert.ok(P.cresce < TORRE.cresce && P.tetto <= TORRE.tetto && P.premio.parte < TORRE.premio.parte && Q.cresce < P.cresce && Q.tetto <= P.tetto);
  for (const k of [TORRE, P]) assert.ok(k.premio.parte * k.massimo <= 0.35, 'da solo il premio non chiude una barra');
});
test('pagando chi deve la Torre perde un pezzo di barra, che cresce di round in round fino a un massimo, e mai la barra intera', () => {
  const s = allaTorre(), n = s.nemici[0], tolto = [];
  s.quote.serie = 0;
  for (let i = 0; i < 5; i++) {
    n.pv = n.pvMax;
    const ev = R.scegliPaga(s, [s.eroi.map(e => e.id).sort((a, b) => R.avanzoDi(s, a) - R.avanzoDi(s, b))[0]]), k = ev.findIndex(e => e.tipo === 'premioRegola');
    assert.equal(ev[k].regola, 'quote');
    tolto.push(ev[k + 1].valore); prossimaScelta(s, x => [x.quote.possono.find(id => !R.avanzoDi(x, id))]);
    s.quote.serie = i + 1;
  }
  tolto.forEach((x, i) => vicini(x, n.pvMax * TORRE.premio.parte * Math.min(TORRE.massimo, i + 1), 1, `round ${i + 1}`));
  s.quote.serie = 9; n.pv = 1000;
  R.scegliPaga(s, [s.quote.possono.find(id => !R.avanzoDi(s, id))]);
  assert.equal(n.pv, 1); assert.equal(n.barra, 1);
});
test('un errore azzera la serie e non dà premio', () => {
  const s = allaTorre(); s.quote.serie = 4; s.quote.conti.pietra = 9;
  const ev = R.scegliPaga(s, ['pietra']);
  assert.equal(s.quote.serie, 0); assert.ok(!ev.some(e => e.tipo === 'premioRegola')); assert.equal(s.quote.errori > 0, true);
});
test('contro i nemici normali non c\'è premio', () => {
  const s = alPiano(1);
  assert.ok(!R.scegliPaga(s, [s.quote.possono.find(id => !R.avanzoDi(s, id))]).some(e => e.tipo === 'premioRegola'));
});
test('il primo errore di ogni scontro non fa cadere nessuno, il secondo sì', () => {
  const s = allaTorre();
  Object.assign(s.quote, { errori: 0 }); s.quote.conti.chierica = 5;
  for (const e of s.eroi) Object.assign(e, { guardia: 0, copertura: 0, granito: 0, provoca: 0, scudo: 0 });
  s.eroi.find(e => e.id === 'chierica').pv = 10; s.secondaVitaUsata = true;
  const prova = errori => { const x = structuredClone(s); x.quote.errori = errori; x.nemici[0].attesa = 0; for (const e of x.eroi) e.attesa = 99; const previsto = R.previsioniPaga(x, ['chierica'])[x.nemici[0].id].colpi[0]; R.scegliPaga(x, ['chierica']); const grazia = x.quote.grazia; R.avanza(x); return { cade: previsto.cade, grazia, vivo: eroe(x, 'chierica').pv > 0 }; };
  assert.deepEqual(prova(0), { cade: false, grazia: true, vivo: true });
  assert.deepEqual(prova(1), { cade: true, grazia: false, vivo: false });
});

// --- Chi può pagare ---
test('chi è caduto non paga e non conta', () => {
  const s = nuova(5); finoA(s, x => x.fase === 'paga');
  Object.assign(s.quote.conti, { lui: 2, lei: 2, chierica: 3, pietra: 0 });
  R.scegliPaga(s, ['lui']); eroe(s, 'pietra').pv = 0;
  finoA(s, x => x.fase === 'paga', { tieni: true });
  assert.ok(!s.quote.possono.includes('pietra'));
  assert.equal(R.scegliPaga(s, ['pietra']), null);
  assert.equal(R.avanzoDi(s, 'lei'), 0); assert.equal(R.avanzoDi(s, 'chierica'), 1);
});
test('se può pagare uno solo la scelta è imposta: niente premio, niente aumento, e non conta', () => {
  const s = allaTorre(); R.scegliPaga(s, ['lui']);
  for (const e of s.eroi) if (e.id !== 'pietra') e.pv = 0;
  s.quote.conti.pietra = 4; s.quote.serie = 2;
  let ev = [];
  for (let i = 0; i < 200 && !ev.some(e => e.tipo === 'paga'); i++) { sana(s); s.nemici[0].pv = s.nemici[0].pvMax; assert.notEqual(s.fase, 'paga'); ev = passo(s); }
  const apre = ev.find(e => e.tipo === 'quote'), paga = ev.find(e => e.tipo === 'paga');
  assert.ok(apre.imposto && paga.imposto); assert.deepEqual(paga.ids, ['pietra']); assert.equal(paga.avanzo, 0);
  assert.equal(s.quote.conti.pietra, 4); assert.equal(s.quote.serie, 2); assert.ok(!ev.some(e => e.tipo === 'premioRegola'));
});
test('alla seconda barra della Torre pagano in due, e ogni colpo ne prende due', () => {
  const s = allaTorre(2), n = s.nemici[0];
  assert.equal(s.quote.quanti, 2); assert.equal(R.regolaAttiva(s, n).quanti, 2);
  assert.equal(R.scegliPaga(s, ['lui']), null);
  Object.assign(s.quote.conti, { lui: 1, lei: 3, chierica: 0, pietra: 0 }); s.quote.errori = 3;
  assert.equal(R.avanzoCon(s, ['chierica', 'pietra']), 0); assert.equal(R.avanzoCon(s, ['chierica', 'lui']), 1); assert.equal(R.avanzoCon(s, ['lui', 'lei']), 4);
  assert.equal(R.avanzoDi(s, 'lui'), 1, 'con chi ha pagato meno');
  Object.assign(n, { turni: 0, maledetto: 0, braci: 0 }); s.buff = []; for (const e of s.eroi) Object.assign(e, { agguato: 0, guardia: 0, copertura: 0, granito: 0, provoca: 0, scudo: 0, pv: 1e7, pvMax: 1e7 });
  const { colpi } = R.previsioniPaga(s, ['chierica', 'pietra'])[n.id];
  assert.deepEqual(colpi.map(c => c.id).sort(), ['chierica', 'pietra']);
  const intero = 1e7 * TORRE.uguali * TORRE.barre[1].parti;
  for (const c of colpi) vicini(c.danno / intero, 1 - R.unita(s, c.id).para - R.unita(s, c.id).difesaPiu, 0.001, c.id);   // la difesa di Rocco toglie la sua parte, e le sue substat la loro
  assert.ok(R.unita(s, 'pietra').para > 0 && R.unita(s, 'chierica').para === 0);
});
test('all\'ultima barra possono pagare solo John e Jane, e se cadono tutti e due tocca agli altri', () => {
  const s = allaTorre(3);
  assert.deepEqual(s.quote.possono, ['lui', 'lei']); assert.equal(s.quote.quanti, 1); assert.ok(R.regolaAttiva(s, s.nemici[0]).soli);
  assert.equal(R.scegliPaga(s, ['pietra']), null); assert.equal(R.avanzoDi(s, 'pietra'), 0);
  R.scegliPaga(s, ['lui']); eroe(s, 'lui').pv = 0; eroe(s, 'lei').pv = 0;
  for (const e of s.eroi) e.attesa += 1000;   // Clara non fa in tempo a rialzarli
  while (s.fase !== 'paga') { sana(s); if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else R.avanza(s); }
  assert.ok(s.quote.possono.length > 1 && !s.quote.possono.some(id => ['lui', 'lei'].includes(id)));
});

// --- Quello che si vede prima ---
test('prima di scegliere non si sa dove cadono i colpi, e provando una scelta sì', () => {
  const s = allaTorre(), n = s.nemici[0], i = R.previsioni(s)[n.id];
  assert.equal(i.tipo, 'quota'); assert.ok(D.azioniNemici[i.azione]);
  const prima = JSON.stringify(s);
  for (const e of s.eroi) { const p = R.previsioniPaga(s, [e.id])[n.id]; assert.notEqual(p.tipo, 'quota'); assert.deepEqual(R.conPaga(s, [e.id]).quote.paga, [e.id]); }
  assert.equal(JSON.stringify(s), prima, 'provare non cambia niente');
  const dopo = R.previsioniPaga(s, ['lei'])[n.id]; R.scegliPaga(s, ['lei']);
  assert.deepEqual(R.previsioni(s)[n.id], dopo);
});
test('le previsioni sono uguali a quello che poi succede', () => {
  let giusti = 0;
  for (const seme of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const con of [['chierica', 'pietra'], ['fuochista', 'gladiatrice']]) {
    const s = nuova(seme, progressi({ con }));
    for (let i = 0; i < 900 && R.inCorso(s); i++) {
      if (s.fase !== 'avanza') { passo(s); if (i % 3 === 0) sana(s); continue; }
      const previste = R.previsioni(s), ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
      if (k < 0 || ev.slice(0, k).some(e => ['quote', 'danno', 'morte', 'furia'].includes(e.tipo)) || s.fase === 'parata' || ev.some(e => ['parata', 'contro'].includes(e.tipo))) continue;
      const via = previste[ev[k].id], fine = ev.findIndex((e, j) => j > k && ['azioneNemico', 'turno'].includes(e.tipo)), suoi = ev.slice(k, fine < 0 ? undefined : fine);
      if (via.tipo !== 'colpo' || via.quota) continue;
      for (const c of via.colpi) { const d = suoi.find(e => e.tipo === 'danno' && e.id === c.id); assert.equal(d?.valore ?? 0, c.danno, `${ev[k].azione} su ${c.id}`); giusti++; }
    }
  }
  assert.ok(giusti > 100, giusti);
});
test('mentre si carica si vede già chi prenderà il colpo nello stesso round: tutti e due se si paga in due, e John al posto di Jane', () => {
  const visti = { due: 0, guardia: 0, solo: 0 };
  for (const seme of [1, 2, 3]) for (const parte of [alPiano(3, seme), allaTorre(1, seme), allaTorre(2, seme), allaTorre(3, seme)]) for (const giro of [0, 1, 2, 3, 4, 5, 6, 7, 8]) for (const guardia of [0, 1]) {
    const s = structuredClone(parte), n = s.nemici[0], due = s.quote.quanti > 1;
    n.turni = giro; s.quote.errori = 3;
    R.scegliPaga(s, due ? ['lei', 'chierica'] : ['lei']);
    for (const e of s.eroi) Object.assign(e, { attesa: 1000, protetto: 0, guardia: e.id === 'lui' ? guardia : 0, granito: 0, provoca: 0, scudo: 0, pv: 1e7, pvMax: 1e7 });
    for (let i = 0; i < 6 && s.fase === 'avanza'; i++) {
      const i1 = R.previsioni(s)[n.id], ora = R.avanza(s).find(e => e.tipo === 'azioneNemico');
      if (i1.tipo !== 'carica' || i1.quota || ora?.azione !== 'carica' || i1.tutti) continue;
      const para = eroe(s, 'lui').guardia > 0, ev = R.avanza(s); if (s.fase === 'parata') ev.push(...R.risolviParata(s, 'fallita'));
      const presi = ev.filter(e => e.tipo === 'danno' && s.eroi.some(b => b.id === e.id));
      assert.deepEqual(i1.colpi.map(c => [c.id, c.danno]).sort(), presi.map(e => [e.id, e.valore]).sort(), `piano ${s.piano} barra ${n.barra} guardia ${guardia}`);
      assert.equal(i1.alPostoDi ?? null, para ? 'lei' : null);
      visti[due ? 'due' : 'solo']++; if (para) visti.guardia++;
      break;
    }
  }
  assert.ok(visti.due > 2 && visti.solo > 5 && visti.guardia > 3, JSON.stringify(visti));
});
test('il conto di chi paga è quello che succede davvero in tutto il round, se gli eroi non fanno niente', () => {
  let conti = 0, pieni = 0, guardie = 0, cadute = 0;
  for (const seme of [1, 2, 3]) for (const dove of [alPiano(1, seme), alPiano(2, seme), alPiano(3, seme), allaTorre(1, seme), allaTorre(2, seme), allaTorre(3, seme)]) for (const vita of [1, 0.4]) {
    const s = structuredClone(dove), { possono, quanti } = s.quote;
    for (const e of s.eroi) if (e.pv > 0) e.pv = Math.round(e.pvMax * vita);
    for (const ids of quanti === 1 ? possono.map(id => [id]) : possono.flatMap((a, i) => possono.slice(i + 1).map(b => [a, b]))) {
      const prima = JSON.stringify(s), conto = R.contoPaga(s, ids); assert.equal(JSON.stringify(s), prima, 'chiedere non cambia niente');
      const x = structuredClone(s), vero = {}, mosse = R.azioniRound(s); R.scegliPaga(x, ids); for (const e of x.eroi) e.attesa += 150;
      for (let ev = []; !ev.some(e => e.tipo === 'quote') && ['avanza', 'parata'].includes(x.fase);) {
        ev = x.fase === 'parata' ? R.risolviParata(x, 'fallita') : R.avanza(x);
        for (const e of ev) if (e.tipo === 'danno' && s.eroi.some(b => b.id === e.id)) { const c = vero[e.id] ??= { danno: 0, assorbito: 0, colpi: 0, cade: false }; c.danno += e.valore; c.assorbito += e.assorbito; c.colpi++; }
        assert.ok(!ev.some(e => e.tipo === 'turno' && s.eroi.some(b => b.id === e.id)));
      }
      for (const id in vero) vero[id].cade = eroe(x, id).pv <= 0;
      assert.deepEqual(conto, vero, `piano ${s.piano} ${ids}`);
      conti++; if (conto[ids[0]]?.colpi > 1) pieni++; if (ids.includes('lei') && !ids.includes('lui') && conto.lui) guardie++; if (Object.values(conto).some(c => c.cade)) cadute++;
      if (s.piano === 5 && vita === 1 && Object.values(mosse).flat().some(a => a.tipo === 'colpo')) assert.ok(Object.keys(conto).length, 'se nel round c\'è un colpo, qualcuno lo prende');
    }
  }
  assert.ok(conti > 100 && pieni > 20 && guardie > 5 && cadute > 5, [conti, pieni, guardie, cadute].join());
  const s = allaTorre(); assert.deepEqual(R.contoPaga(s, ['nessuno']), {}); R.scegliPaga(s, ['lui']); assert.deepEqual(R.contoPaga(s, ['lui']), {});
});
test('quando la Furia fa crollare tutto non si sceglie chi paga per un round che non ci sarà', () => {
  const s = allaTorre(); let ultima = 0;
  for (let i = 0; i < 60000 && R.inCorso(s); i++) {
    sana(s); s.nemici[0].pv = s.nemici[0].pvMax = 1e13;
    const ev = passo(s), crollo = ev.find(e => e.tipo === 'crollo');
    for (const e of ev) if (e.tipo === 'quote') ultima = e.round;   // anche quando resta uno solo in piedi, e non c'è da scegliere
    if (crollo) assert.equal(ultima, crollo.fine);
  }
  assert.equal(s.fase, 'sconfitta'); assert.ok(ultima > 5);
});
test('si sa che cosa farà ogni nemico in tutto il round, anche chi agisce più volte', () => {
  const s = allaTorre(), n = s.nemici[0], attese = R.azioniRound(s)[n.id].map(a => a.id);
  assert.ok(attese.length >= 2 && attese.length <= 4, attese.join());
  R.scegliPaga(s, ['lei']); for (const e of s.eroi) e.attesa += 1000;   // nessuno la ritarda
  const fatte = [];
  for (let i = 0; i < 50 && s.fase === 'avanza'; i++) { sana(s); fatte.push(...R.avanza(s).filter(e => e.tipo === 'azioneNemico').map(e => e.azione)); if (s.fase === 'parata') R.risolviParata(s, 'blocco'); }
  assert.deepEqual(fatte.slice(0, attese.length), attese);
});
test('la regola si legge da fuori: conti, serie, costo e premio', () => {
  const s = allaTorre(); s.quote.serie = 1; s.quote.errori = 0;
  const r = R.regolaAttiva(s, s.nemici[0]);
  assert.equal(r.id, 'quote'); assert.deepEqual(r.conti, s.quote.conti); assert.deepEqual(r.possono, s.quote.possono);
  assert.deepEqual([r.serie, r.tetto, r.grazia, r.quanti], [1, TORRE.tetto, true, 1]);
  vicini(r.premio.parte, 100 * TORRE.premio.parte * 2, 0.01); vicini(r.premio.massimo, 100 * TORRE.premio.parte * TORRE.massimo, 0.01); vicini(r.costa, 100 * TORRE.cresce, 0.01);
  const g = R.regolaPaga(alPiano(1)); assert.equal(g.tetto, Q.tetto); vicini(g.costa(1), Q.cresce, 1e-9); vicini(g.costa(99), Q.cresce * Q.tetto, 1e-9);
  assert.equal(R.regolaPaga(R.iniziaRun(progressi(), 1, false, 'cripta')), null);
});

// --- I buff di qui ---
const conBuff = (id, s = allaTorre(), potenziato = false) => { s.buff.push(id); if (potenziato) s.potenziati.push(id); return s; };
test('i quattro buff della cima fanno quello che dicono', () => {
  const [spicci, offro, resto, mancia] = ['spiccioliContati', 'offroIo', 'restoGiusto', 'mancia'].map(id => DATI.buff[id]);
  for (const b of [spicci, offro, resto, mancia]) assert.equal(b.regione, 'cima');
  const s = conBuff('spiccioliContati'); vicini(R.regolaPaga(s).costa(1), TORRE.cresce * spicci.molt, 1e-9);
  const o = conBuff('offroIo'); eroe(o, 'lei').scudo = 0; R.scegliPaga(o, ['lei']); vicini(eroe(o, 'lei').scudo, eroe(o, 'lei').pvMax * offro.parte);
  const r = conBuff('restoGiusto'), base = structuredClone(r); R.scegliPaga(r, ['lui']); R.scegliPaga(base, ['lei']);
  const atteso = x => { x.attore = 'lui'; return R.dannoPrevisto(x, 'fendente', x.nemici[0]); };
  vicini(atteso(r) / atteso(base), 1 + resto.bonus, 0.02);
  const m = conBuff('mancia'); m.energia = 0; for (const e of m.eroi) e.energia = 0;
  R.scegliPaga(m, [m.quote.possono.find(id => !R.avanzoDi(m, id))]); assert.ok(m.energia >= mancia.energia && eroe(m, 'chierica').energia >= mancia.energia);
  const male = conBuff('mancia'); male.energia = 0; male.quote.conti.pietra = 9; R.scegliPaga(male, ['pietra']); assert.equal(male.energia, 0);
});
test('il Resto giusto vale per un attacco solo', () => {
  const s = conBuff('restoGiusto'); R.scegliPaga(s, ['lui']);
  assert.equal(eroe(s, 'lui').resto, 1);
  for (let i = 0; i < 60 && s.attore !== 'lui'; i++) { sana(s); s.nemici[0].pv = s.nemici[0].pvMax; if (s.fase === 'paga') { R.scegliPaga(s, ['lei']); } else if (s.fase === 'azione' && s.attore !== 'lui') R.esegui(s, D.personaggi[s.attore].skill[0], s.nemici[0].id) || passo(s); else if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else if (s.fase === 'avanza') R.avanza(s); }
  assert.equal(s.attore, 'lui'); R.esegui(s, 'fendente', s.nemici[0].id);
  assert.equal(eroe(s, 'lui').resto, 0);
});

// --- La zona ---
test('si sale in cinque, come ovunque da quando è tornato chi era stato rapito, e nei primi due piani ci sono sempre tre o quattro nemici e uno che cura', () => {
  const Z = DATI.regioni.cima; assert.equal(Z.posti, DATI.generali.ritrovati.storia); assert.equal(Z.posti, 5);
  for (const x of Z.piani.slice(0, 2)) for (const { nemici } of x.gruppi) { assert.ok([3, 4].includes(nemici.length), nemici.join()); assert.ok(nemici.some(t => DATI.nemici[t].schema.some(a => DATI.azioniNemici[a].tipo === 'cura')), nemici.join()); }
  const s = alPiano(1), c = s.nemici.find(n => n.tipo === 'cappotto'), altro = s.nemici.find(n => n !== c);
  R.scegliPaga(s, ['lui']); c.turni = DATI.nemici.cappotto.schema.indexOf('rammenda'); for (const u of [...s.eroi, ...s.nemici]) u.attesa = 90; c.attesa = 1;
  for (const n of s.nemici) n.pv = n.pvMax;
  assert.equal(R.previsioni(s)[c.id].azione, DATI.azioniNemici.rammenda.riserva, 'se nessuno è ferito colpisce');
  altro.pv = 1; const ev = R.avanza(s).find(e => e.tipo === 'azioneNemico'); assert.deepEqual([ev.azione, ev.curato], ['rammenda', altro.id]);
  vicini(altro.pv, 1 + altro.pvMax * DATI.azioniNemici.rammenda.parte);
});
test('i colpi di chi non è un boss seguono il "danno" del gruppo, e il bestiario sa che parte della vita tolgono', () => {
  const s = alPiano(1), n = s.nemici.find(n => n.tipo === 'stivaliVuoti'), { parteVita } = R.misureDi('stivaliVuoti'), { uguali, attacco } = DATI.nemici.stivaliVuoti;
  const danni = DATI.regioni.cima.piani.flatMap(x => x.gruppi || []).filter(g => g.nemici.includes('stivaliVuoti')).map(g => g.danno * DATI.regioni.cima.torre.danno);
  vicini(parteVita[0], uguali * Math.min(...danni), 0.001); vicini(parteVita[1], uguali * Math.max(...danni), 0.001);
  R.scegliPaga(s, ['chierica']); for (const e of s.eroi) Object.assign(e, { scudo: 0, pv: 1e7, pvMax: 1e7 });
  const colpo = molt => { const x = structuredClone(s), m = x.nemici.find(y => y.id === n.id); m.attacco = attacco * molt; return R.previsioni(x)[n.id].colpi[0].danno; };
  vicini(colpo(1.5) / colpo(1), 1.5, 0.001);
  assert.deepEqual(R.misureDi('torre').parteVita, [TORRE.uguali, TORRE.uguali]); assert.ok(!('parteVita' in R.misureDi('scheletro')));
});
test('cinque piani: due scontri, il Portinaio, il riposo e la Torre, e dopo ogni scontro due buff', () => {
  const Z = DATI.regioni.cima, s = nuova(8), visti = [];
  assert.equal(Z.piani.length, 5); assert.ok(Z.piani[2].raro && Z.piani[3].riposo); assert.equal(Z.capo, 'torre'); assert.equal(Z.dopo, 'casa');
  for (let i = 0; i < 20000 && R.inCorso(s); i++) {
    sana(s); for (const n of s.nemici) if (n.pv > 0) n.pv = Math.min(n.pv, Math.round(n.pvMax * 0.2));
    if (s.fase === 'buff') visti.push([s.piano, s.offerta.length, s.offerta.every(id => DATI.buff[id].raro)]);
    passo(s);
  }
  assert.equal(s.fase, 'vittoria');
  assert.deepEqual(visti.map(([piano]) => piano), [1, 1, 2, 2, 3, 3]); assert.ok(visti.every(([, quanti]) => quanti === 3));
  assert.deepEqual(visti.map(([, , raro]) => raro), [false, false, false, false, true, false], 'dal Portinaio uno raro e uno normale');
  assert.equal(new Set(s.buff).size, 6);
});
test('dopo il Portinaio si può ripartire dal pianerottolo, con i buff già scelti', () => {
  const p = progressi(), s = nuova(8, p);
  finoA(s, x => x.fase === 'riposo', { sfianca: 0.2 }); R.incassa(p, s);
  assert.equal(p.ripartenza.regione, 'cima');
  const r = R.iniziaRun(p, 4, true, 'cima');
  assert.equal(r.piano, 4); assert.equal(r.fase, 'riposo'); assert.equal(r.buff.length, 6);
  R.riposa(r, 'cura'); finoA(r, siPaga(5)); assert.equal(r.nemici[0].tipo, 'torre');
});
test('la cima è fuori da animali, gilda, Sotterranei, clausole, cimitero e Stampede', () => {
  const p = progressi();
  p.gilda = Object.keys(DATI.gilda.personaggi);
  for (const id of ids) p.completate[id] = 1; for (const id in p.vinti) p.vinti[id] = 1;
  assert.equal(R.iniziaGilda(p, 1, 'cima', Object.keys(DATI.gilda.personaggi)), null);
  assert.notEqual(R.regioneOndate(p), 'cima');
  for (let seme = 0; seme < 40; seme++) { const s = R.iniziaRun(p, seme, false, 'cima'); assert.deepEqual(s.clausole, []); for (const n of s.nemici) assert.ok(DATI.nemici[n.tipo].uguali, `${n.tipo} è un animale`); }
  p.clausole = Object.keys(DATI.clausole.lista).slice(0, 2);
  assert.deepEqual(R.iniziaRun(p, 1, false, 'cima').clausole, []);
  assert.ok(!R.tombaAperta(p, 'torre') && !R.tombaAperta(p, 'portinaio')); assert.equal(R.iniziaOmbra(p, 1, 'torre'), null);
  assert.ok(!Object.keys(DATI.stampede.capi || {}).includes('torre'));
  for (let seme = 0; seme < 30; seme++) { const s = R.iniziaOndate(p, seme); if (s) for (const n of s.nemici) assert.ok(!['stivaliVuoti', 'cappotto', 'valigia', 'portinaio', 'torre'].includes(n.tipo), n.tipo); }
  assert.equal(DATI.stampede.chiude === 'cima', false);
});
test('fuori dalla cima non c\'è niente da pagare', () => {
  for (const id of ids.filter(id => id !== 'cima' && id !== 'casa')) { const s = R.iniziaRun(progressi(), 1, false, id); if (!s) continue; assert.equal(s.quote, null, id); assert.equal(R.pagaAutomatica(s), null); assert.equal(R.scegliPaga(s, ['lui']), null); }
});
test('Auto finisce una run da solo, e rispetta i turni quasi sempre', () => {
  let vinte = 0, giusti = 0, tutti = 0;
  for (const seme of [11, 12, 13, 14, 15, 16]) {
    const s = nuova(seme);
    for (let i = 0; i < 20000 && R.inCorso(s); i++) for (const e of (s.fase === 'parata' ? R.risolviParata(s, R.parataAutomatica(s).esito) : passo(s))) if (e.tipo === 'paga' && !e.imposto) { tutti++; if (!e.avanzo) giusti++; }
    assert.ok(!R.inCorso(s)); if (s.fase === 'vittoria') vinte++;
  }
  assert.ok(vinte >= 3, `${vinte} vinte su 6`); assert.ok(giusti / tutti > 0.75, `${giusti} su ${tutti}`);
});

// --- Il salvataggio ---
const rilegge = (p, s) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
test('la run si salva in ogni fase, anche mentre si sceglie chi paga, e riprende uguale', () => {
  const p = progressi(), s = nuova(21, p), fasi = new Set();
  for (let i = 0; i < 20000 && R.inCorso(s); i++) {
    sana(s); R.incassa(p, s);
    const letto = rilegge(p, s);
    assert.deepEqual(letto.run, s, `piano ${s.piano}, ${s.fase}`); fasi.add(s.fase);
    if (s.fase === 'paga') { const ids = R.pagaAutomatica(s), copia = structuredClone(letto.run); assert.deepEqual(R.scegliPaga(copia, ids), R.scegliPaga(s, ids)); assert.deepEqual(copia, s); } else passo(s);
  }
  for (const f of ['paga', 'avanza', 'azione', 'buff', 'riposo']) assert.ok(fasi.has(f), f);
});
test('una run con i conti sbagliati non si legge', () => {
  const p = progressi(), s = allaTorre(1, 1, p);
  assert.ok(rilegge(p, s).run);
  for (const guasta of [x => { x.quote = null; }, x => { x.quote.conti.lui = -1; }, x => { delete x.quote.conti.lei; }, x => { x.quote.possono = ['nessuno']; }, x => { x.quote.paga = ['lui']; }, x => { x.quote.quanti = 3; }, x => { x.restano = 0; }]) { const x = structuredClone(s); guasta(x); assert.equal(rilegge(p, x)?.run ?? null, null, String(guasta)); }
});
test('un salvataggio di prima della cima si legge, con o senza una run in corso', () => {
  assert.ok(DATI.versioneSalvataggio >= 55);
  const p = progressi(), s = R.iniziaRun(p, 5, false, 'cripta'); for (let i = 0; i < 12; i++) passo(s);
  const vecchio = JSON.parse(R.scriviSalvataggio(p, {}, s));
  vecchio.versione = 56;
  for (const k of ['finali', 'finale', 'finaleAperto']) delete vecchio.progressi[k];
  for (const x of [vecchio.progressi.completate, vecchio.run.completate]) delete x.cima;
  for (const x of [vecchio.progressi, vecchio.run]) { for (const t of ['portinaio', 'torre']) { delete x.vinti[t]; delete x.ombre?.[t]; } if (x.scalati) delete x.scalati.cima; }
  delete vecchio.run.quote; delete vecchio.run.restano; for (const e of vecchio.run.eroi) delete e.resto;
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.deepEqual([letto.progressi.finali, letto.progressi.finale, letto.progressi.finaleAperto], [[], null, false]);
  assert.equal(letto.progressi.completate.cima, 0); assert.deepEqual(letto.progressi.completate.casa, 1);
  assert.deepEqual(letto.run, s);
});

// --- I finali ---
test('battere la Torre apre un finale, e sceglierlo lo chiude fino alla prossima volta', () => {
  const p = progressi(); assert.equal(R.finaleAperto(p), false); assert.equal(R.scegliFinale(p, 'meta'), false);
  const vinci = seme => { const s = nuova(seme, p); finoA(s, x => !R.inCorso(x) || x.fase === 'vittoria', { sfianca: 0.1 }); assert.equal(s.fase, 'vittoria'); R.incassa(p, s); R.incassa(p, s); };
  vinci(31); assert.equal(p.completate.cima, 1); assert.equal(R.finaleAperto(p), true);
  assert.equal(rilegge(p, null).progressi.finaleAperto, true, 'resta aperto finché non si sceglie');
  assert.equal(R.scegliFinale(p, 'altro'), false); assert.equal(R.scegliFinale(p, 'tetto'), true); assert.equal(R.finaleAperto(p), false); assert.equal(R.scegliFinale(p, 'meta'), false);
  assert.deepEqual([p.finali, p.finale], [['tetto'], 'tetto']);
  vinci(32); assert.equal(R.finaleAperto(p), true); R.scegliFinale(p, 'meta');
  vinci(33); R.scegliFinale(p, 'tetto');
  assert.deepEqual([p.finali, p.finale], [['tetto', 'meta'], 'tetto']);
  const letto = rilegge(p, null).progressi; assert.deepEqual([letto.finali, letto.finale, letto.finaleAperto], [['tetto', 'meta'], 'tetto', false]);
});
test('un finale tolto dai dati sparisce, e il gioco va avanti', () => {
  const p = progressi(); p.completate.cima = 1; Object.assign(p, { finali: ['pagoIo', 'tetto'], finale: 'pagoIo', finaleAperto: true });
  const testo = R.scriviSalvataggio(p), altro = structuredClone(DATI); altro.finali = ['tetto', 'meta'];
  const A = creaRegole(altro), letto = A.leggiSalvataggio(testo).progressi;
  assert.deepEqual([letto.finali, letto.finale], [['tetto'], null]); assert.ok(A.finaleAperto(letto)); assert.equal(A.scegliFinale(letto, 'pagoIo'), false);
  altro.finali = []; assert.ok(!creaRegole(altro).finaleAperto(letto));
});

// --- I testi ---
test('ogni cosa nuova ha il suo nome in tutte le lingue', () => {
  const nemici = ['stivaliVuoti', 'cappotto', 'valigia', 'portinaio', 'torre'], mosse = new Set(nemici.flatMap(id => [...DATI.nemici[id].schema, ...(DATI.nemici[id].atti || []).flat()]));
  for (const lingua of lingue) {
    const T = TESTI[lingua];
    for (const id of nemici) assert.ok(T.nemici[id].nome && T.nemici[id].breve, id);
    for (const id of mosse) assert.ok(T.azioniNemici[id], id);
    for (const id of ['spiccioliContati', 'offroIo', 'restoGiusto', 'mancia']) for (const forte of [false, true]) { const s = nuova(1), testo = T.buff[id].testo.replace(/\{(\w+)\}/g, (_, k) => { const v = R.valoriBuff(s, id, forte)[k]; assert.ok(v > 0, `${id} ${k}`); return v; }); assert.doesNotMatch(testo, /\{|undefined/); }
    for (const id of DATI.finali) assert.ok(T.finali[id].nome && T.finali[id].testo, id);
    assert.deepEqual(Object.keys(T.quote), Object.keys(TESTI.en.quote));
    assert.doesNotMatch(JSON.stringify([T.regioni.cima, T.quote, T.finali]), /—|–/);
  }
});
