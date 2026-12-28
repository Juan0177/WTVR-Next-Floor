// La gilda nel borgo e il sesto posto: costruirla, comprare i personaggi, provarli, salvare. node --test prove/gilda-borgo.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, traduci, creaRegole } = require('./carica')();
// Qui si apre finito il Teatro, qualunque sia la zona che la apre nel gioco
const DATI = { ...VERI, generali: { ...VERI.generali, squadraPiena: { ...VERI.generali.squadraPiena, dopo: 'teatro' } }, gilda: { ...VERI.gilda, dopo: 'teatro' } };
const R = creaRegole(DATI), G = DATI.gilda, SEI = Object.keys(G.personaggi);
function progressi({ finita = true, costruita = true, comprati = [], oro = 0 } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = id === 'teatro' && !finita ? 0 : 1;
  for (const id of ['lui', 'lei']) p.livelli[id] = id === 'lui' ? 14 : 12;
  p.oro = 1e6;
  p.quest = 3;   // si vede anche Juan
  if (costruita) assert.ok(R.costruisciGilda(p));
  for (const id of comprati) assert.ok(R.arruola(p, id), id);
  p.oro = oro;
  return p;
}
const salvaELeggi = (p, run = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run));

test('si costruisce solo finita la sua zona e pagando tutto', () => {
  const prima = progressi({ finita: false, costruita: false, oro: G.costo });
  assert.ok(!R.gildaAperta(prima) && !R.costruisciGilda(prima));
  assert.equal(prima.oro, G.costo);
  const p = progressi({ costruita: false, oro: G.costo - 1 });
  assert.ok(R.gildaAperta(p) && !R.costruisciGilda(p));
  p.oro = G.costo + 5;
  assert.ok(R.costruisciGilda(p));
  assert.deepEqual([p.oro, p.gilda], [5, []]);
  p.oro = 1e6;
  assert.ok(!R.costruisciGilda(p), 'una volta sola');
  assert.equal(p.oro, 1e6);
});
test('i prezzi decisi da Juan: 35.000 la gilda, 10.000 a personaggio', () => {
  assert.equal(G.costo, 35000);
  assert.equal(G.prezzo, 10000);
});
test('un personaggio si compra solo a gilda costruita, una volta, con tutto l\'oro', () => {
  const senza = progressi({ costruita: false, oro: 1e6 });
  assert.ok(!R.arruola(senza, 'vera'));
  const p = progressi({ oro: G.prezzo - 1 });
  assert.ok(!R.arruola(p, 'vera') && !R.disponibile(p, 'vera'));
  p.oro = 2 * G.prezzo + 3;
  assert.ok(R.arruola(p, 'vera') && !R.arruola(p, 'vera') && !R.arruola(p, 'chierica'));
  assert.deepEqual([p.oro, p.gilda], [G.prezzo + 3, ['vera']]);
  assert.ok(R.disponibile(p, 'vera') && !R.disponibile(p, 'marina'));
});
test('arriva al livello più basso tra John e Jane, con il gear e la tempra di chi è già lì', () => {
  const p = progressi({ comprati: ['vera'] });
  assert.equal(p.livelli.vera, 12);
  for (const id of ['torcia', 'pastrano']) assert.equal(p.gear[id], R.livelloMassimo(p, id));
  assert.equal(p.tempra.vera, DATI.forgia.livelli.length);
  assert.deepEqual(p.equip.vera, { arma: 'torcia', armatura: 'pastrano' });
  assert.equal(R.statistiche(p, 'vera').vita > 0, true);
});
test('chi è comprato cresce come gli altri: gear, tempra, livelli, skill tree', () => {
  const p = progressi({ comprati: ['vera'], oro: 1e5 });
  Object.assign(p, { essenza: 1e4, materiali: { medaglie: 999, pergamene: 999 } });
  p.gear.torcia = 1; p.tempra.vera = 0;
  assert.ok(R.compra(p, 'torcia') && R.tempra(p, 'vera') && R.alzaEroe(p, 'vera') && R.alzaSkill(p, 'vera', 'dardo'));
  assert.ok(R.rami(p).includes('vera') && !R.rami(p).includes('marina'));
  const primo = Object.keys(G.nodi).find(id => G.nodi[id].ramo === 'vera' && !G.nodi[id].dopo);
  assert.ok(R.sblocca(p, primo));
  assert.ok(R.iniziaSeconda(p, 1, 'cripta').nodi.includes(primo) && !R.iniziaRun(p, 1).nodi.includes(primo));
  assert.ok(!R.lacrimePer(p, DATI.strega.coppia).includes('vera'), 'la strega non la conosce');
});
test('il sesto posto arriva con la zona, anche senza la gilda', () => {
  const p = progressi({ costruita: false });
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute) R.scegliRecluta(p, id);
  assert.equal(R.squadra(p).length, 6);
  assert.equal(p.reclute.length, 5, 'uno resta fuori');
  assert.equal(R.puntiMassimi(R.iniziaRun(p, 1)), 7);
  p.completate.teatro = 0;
  assert.equal(R.postiCompagni(p), 3);
});
test('la seconda squadra gioca nelle zone già finite, con chi si ha', () => {
  const p = progressi({ comprati: ['vera', 'marina'] });
  const s = R.iniziaSeconda(p, 1, 'arena');
  assert.deepEqual(s.eroi.map(e => e.id), ['vera', 'marina']);
  p.completate.arena = 0;
  assert.equal(R.iniziaSeconda(p, 1, 'arena'), null);
  assert.equal(R.iniziaSeconda(progressi(), 1, 'arena'), null, 'senza nessuno');
});
test('ciò che guadagna la seconda squadra resta, e la ripartenza di John e Jane non si tocca', () => {
  const p = progressi({ comprati: SEI });
  p.ripartenza = { regione: 'cripta', piano: 6, ulti: 'fuocoIncrociato', compagni: [], buff: [], energia: 0, energie: {}, roundPrecedenti: 0 };
  const prima = JSON.stringify(p.ripartenza), s = R.iniziaSeconda(p, 1, 'teatro');
  s.guadagni.oroNemici = 70; s.guadagni.esperienza = 3;
  R.incassa(p, s);
  assert.equal(p.oro, 70);
  assert.ok(p.esperienza.vera > 0 || p.livelli.vera > 12);
  assert.equal(p.esperienza.lui, 0);
  assert.equal(JSON.stringify(p.ripartenza), prima);
});
test('salvataggio: la gilda, chi c\'è e come è cresciuto tornano uguali', () => {
  for (const p of [progressi({ costruita: false }), progressi(), progressi({ comprati: SEI, oro: 7 })]) assert.deepEqual(salvaELeggi(p).progressi, p);
  const p = progressi({ comprati: ['vera'] });
  p.livelliSkill.dardo = 2; p.effetti.vera = Object.keys(DATI.effettiCritici.lista)[0]; p.sovratempra = ['vera'];
  assert.deepEqual(salvaELeggi(p).progressi, p);
});
test('salvataggio: chi non è stato comprato o non esiste non entra', () => {
  for (const guasta of [p => { p.gilda = ['nessuno']; }, p => { p.gilda = ['lui']; }, p => { p.gilda = 'vera'; }, p => { p.sovratempra = ['marina']; }]) {
    const p = progressi({ comprati: ['vera'] });
    guasta(p);
    assert.equal(salvaELeggi(p), null);
  }
});
test('salvataggio: da una versione di prima la gilda è da costruire', () => {
  const v = JSON.parse(R.scriviSalvataggio(progressi({ costruita: false })));
  delete v.progressi.gilda;
  const letto = R.leggiSalvataggio(JSON.stringify({ ...v, versione: DATI.versioneSalvataggio - 1 }));
  assert.equal(letto.progressi.gilda, null);
});
test('una run della seconda squadra si riprende da dov\'era', () => {
  const p = progressi({ comprati: ['vera', 'marina', 'tullio'] }), s = R.iniziaSeconda(p, 3, 'arena');
  for (let i = 0; i < 25 && R.inCorso(s); i++) if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); } else break;
  assert.ok(R.inCorso(s));
  const { run } = salvaELeggi(p, s);
  assert.ok(run);
  assert.deepEqual(run.eroi, JSON.parse(JSON.stringify(s.eroi)));
  assert.deepEqual([run.gilda, run.risonanza, run.nemici.map(n => n.traccia)], [true, s.risonanza, s.nemici.map(n => n.traccia)]);
  p.gilda = ['vera', 'marina'];
  assert.equal(salvaELeggi(p, s).run, null, 'Tullio non c\'è più');
});
test('anche una run in sei si riprende', () => {
  const p = progressi();
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of p.reclute) R.scegliRecluta(p, id);
  assert.equal(salvaELeggi(p, R.iniziaRun(p, 2, false, 'arena')).run?.eroi.length, 6);
});
test('la prova: uno scontro solo con chi si vuole comprare, che non dà e non toglie niente', () => {
  for (const id of SEI) {
    const p = progressi(), prima = JSON.stringify(p), s = R.iniziaSaggio(p, 5, id);
    assert.equal(s.eroi[0].id, id);
    assert.equal(s.eroi.length, 3);
    assert.equal(new Set(s.eroi.map(e => G.personaggi[e.id].elemento)).size, 3, 'tre elementi diversi: si vedono le reazioni');
    assert.equal(s.eroi[0].livello, 12);
    assert.equal(s.leggi, null, 'per provare le mosse nessuna deve essere vietata');
    for (const n of s.nemici) n.pv = 1;
    for (let i = 0; i < 400 && R.inCorso(s); i++) if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'parata') R.risolviParata(s, 'perfetta'); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    assert.equal(s.fase, 'uscita');
    R.incassa(p, s);
    assert.equal(JSON.stringify(p), prima);
  }
  assert.equal(R.iniziaSaggio(progressi({ costruita: false }), 5, 'vera'), null);
  assert.equal(R.iniziaSaggio(progressi(), 5, 'lui'), null);
});
test('una prova lasciata a metà non si riprende', () => {
  const p = progressi();
  assert.equal(salvaELeggi(p, R.iniziaSaggio(p, 5, 'vera')).run, null);
});
test('i numeri dei kit si leggono anche prima di comprare', () => {
  const p = progressi();
  for (const id of SEI) {
    const s = R.runDiProva(p, id), k = G.personaggi[id];
    for (const skill of k.skill) assert.ok(R.valoriSkill(s, id, skill));
    assert.ok(R.valoriPassiva(s, id, k.passiva) && R.valoriUlti(s, R.ultiDi(id)));
  }
});
test('testi della gilda in inglese e in italiano', () => {
  const chiavi = o => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? chiavi(v).map(x => k + '.' + x) : [k])).sort();
  assert.ok(chiavi(TESTI.en.sede).length > 5);
  assert.deepEqual(chiavi(TESTI.en.sede), chiavi(TESTI.it.sede));
});
