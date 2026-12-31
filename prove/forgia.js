// Prove della forgia: node --test prove/forgia.js
const test = require('node:test'), assert = require('node:assert');
const { DATI, TESTI, creaRegole } = require('./carica')();
const { primaDeiLivelli } = require('./gear-vecchio');
const R = creaRegole(DATI), { livelli, dopo } = DATI.forgia, G = DATI.generali;

const aperta = (oro = 0) => { const p = R.nuoviProgressi(); for (const id of Object.keys(p.completate)) p.completate[id] = 1; return Object.assign(p, { oro, reclute: ['chierica', 'pietra'], healer: 'chierica', tank: 'pietra' }); };
const temprato = (livello, chi = Object.keys(DATI.personaggi)) => { const p = aperta(); for (const e of chi) p.tempra[e] = livello; return p; };
// n volte lo stesso colpo su un nemico pieno di vita: gli eventi del danno. buff: presi e già potenziati
function colpi(p, chi, skill, n = 3000, buff = []) {
  const s = R.nuovaRun(7, p, false, 'cripta');
  s.buff.push(...buff);
  s.potenziati.push(...buff);
  const danni = [];
  while (danni.length < n) {
    for (const e of s.eroi) e.pv = e.pvMax;
    for (const x of s.nemici) Object.assign(x, { pv: 1e6, pvMax: 1e6, marchiato: 0, sbilanciato: 0 });
    Object.assign(s, { fase: 'azione', attore: chi, punti: 3 });
    const ev = R.esegui(s, skill, s.nemici[0].id), d = ev.find(e => e.tipo === 'danno' && e.id === s.nemici[0].id);
    danni.push(d);
  }
  return danni;
}
const quota = danni => danni.filter(d => d.critico).length / danni.length;

test('il fabbro riapre solo dopo la regione scelta nei DATI, e prima non vende niente', () => {
  const p = aperta(999);
  p.completate[dopo] = 0;
  assert.equal(R.forgiaAperta(p), false);
  assert.equal(R.tempra(p, 'lui'), false);
  assert.equal(p.oro, 999);
  p.completate[dopo] = 1;
  assert.equal(R.forgiaAperta(p), true);
  assert.equal(R.tempra(p, 'lui'), true);
});

test('la tempra si compra un livello alla volta, per un personaggio alla volta, e finisce', () => {
  const totale = livelli.reduce((t, l) => t + l.prezzo, 0), p = aperta(totale + 1);
  livelli.forEach((l, i) => {
    assert.equal(R.prossimaTempra(p, 'lei').prezzo, l.prezzo);
    assert.ok(R.tempra(p, 'lei'));
    assert.equal(p.tempra.lei, i + 1);
  });
  assert.equal(p.oro, 1);
  assert.equal(R.prossimaTempra(p, 'lei'), null);
  assert.equal(R.tempra(p, 'lei'), false);
  assert.equal(p.tempra.lui, 0);
});

test('senza oro o senza il personaggio non si tempra', () => {
  const p = aperta(livelli[0].prezzo - 1);
  assert.equal(R.tempra(p, 'lui'), false);
  p.oro = 999;
  p.reclute = []; p.healer = p.tank = null;
  assert.equal(R.tempra(p, 'chierica'), false);
  assert.equal(p.oro, 999);
});

test('con la tempra al massimo il critico arriva al 70% senza nodi né buff', () => {
  assert.deepEqual(R.criticoDi(aperta(), 'lui'), { percento: 10, molt: 1.5 });
  for (const e of Object.keys(DATI.personaggi)) assert.deepEqual(R.criticoDi(temprato(livelli.length), e), { percento: 70, molt: 2 });
});

test('in combattimento i critici escono quanto dice il fabbro, e solo per chi è temprato', () => {
  const p = temprato(livelli.length, ['lui']);
  const lui = quota(colpi(p, 'lui', 'fendente')), lei = quota(colpi(p, 'lei', 'freccia'));
  assert.ok(Math.abs(lui - 0.7) < 0.04, 'John: ' + lui);
  assert.ok(Math.abs(lei - 0.1) < 0.03, 'Jane: ' + lei);
});

test('un critico temprato fa il doppio del danno, non una volta e mezza', () => {
  for (const [livello, molt] of [[0, G.critMoltiplicatore], [1, G.critMoltiplicatore + livelli[0].danno]]) {
    const danni = colpi(temprato(livello), 'lui', 'fendente', 400), medio = l => l.reduce((t, d) => t + d.valore, 0) / l.length;
    const rapporto = medio(danni.filter(d => d.critico)) / medio(danni.filter(d => !d.critico));
    assert.ok(Math.abs(rapporto - molt) < 0.12, `livello ${livello}: x${rapporto}`);
  }
});

test('con la tempra al massimo e il buff del critico potenziato ogni colpo è un critico', () => {
  assert.equal(quota(colpi(temprato(livelli.length), 'lui', 'fendente', 500, ['piuCritico'])), 1);
});

test('le ulti: quella di John e Jane usa la media dei due, quella di Rocco la sua tempra', () => {
  const p = temprato(livelli.length, ['lui', 'pietra']);
  const lancia = (id, n) => {
    let critici = 0, tutti = 0;
    for (let i = 0; i < n; i++) {
      const s = R.iniziaRun(p, i, false, 'arena');
      for (const x of s.nemici) Object.assign(x, { pv: 1e6, pvMax: 1e6, marchiato: 1 });
      s.energia = DATI.ulti.fuocoIncrociato.energia;
      for (const e of s.eroi) e.energia = e.energiaMassima;
      const danni = R.lanciaUlti(s, id, s.nemici[0].id).filter(e => e.tipo === 'danno' && e.id !== 'pietra');
      critici += danni.filter(d => d.critico).length; tutti += danni.length;
    }
    return critici / tutti;
  };
  assert.ok(Math.abs(lancia('fuocoIncrociato', 1500) - 0.4) < 0.05);
  assert.ok(Math.abs(lancia('frana', 1000) - 0.7) < 0.05);
});

test('la tempra entra nella run, anche salendo di livello, e resta cambiando arma', () => {
  const p = temprato(2);
  p.gear.cannone = 1;
  R.equipaggia(p, 'cannone');
  p.livelli.lui = 5;
  const s = R.iniziaRun(p, 5, false, 'arena'), lui = s.eroi.find(e => e.id === 'lui');
  assert.equal(lui.critico, livelli[1].critico);
  assert.equal(lui.critDanno, livelli[1].danno);
});

test('salvataggio: la tempra resta, un livello impossibile si rifiuta', () => {
  const p = temprato(3, ['lui']), testo = R.scriviSalvataggio(p, {}, R.iniziaRun(p, 9, false, 'arena')), letto = R.leggiSalvataggio(testo);
  assert.deepEqual(letto.progressi.tempra, p.tempra);
  assert.equal(letto.run.eroi.find(e => e.id === 'lui').critico, livelli[2].critico);
  const rotto = JSON.parse(testo);
  rotto.progressi.tempra.lui = livelli.length + 1;
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotto)), null);
});

test('salvataggio della versione 7: nessuna tempra, e la run in corso riprende', () => {
  const p = aperta(77), vecchio = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 9, false, 'arena')));
  primaDeiLivelli(DATI, vecchio).versione = 7;
  delete vecchio.progressi.tempra;
  for (const e of vecchio.run.eroi) { delete e.critico; delete e.critDanno; delete e.basi.critico; delete e.basi.critDanno; }
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto.convertito && letto.run);
  assert.equal(letto.progressi.oro, 77);
  assert.deepEqual(letto.progressi.tempra, R.nuoviProgressi().tempra);
  assert.ok(letto.run.eroi.every(e => e.critico === 0 && e.basi.critDanno === 0));
});

// --- Sovratempra: il critico oltre il 100% diventa danno critico ---
const { sovratempra } = DATI.forgia, vicino = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} invece di ${b}`);

test('sovratempra: solo con la tempra al massimo, una volta a testa, pagando', () => {
  const p = temprato(livelli.length - 1, ['lui']);
  p.oro = sovratempra.prezzo * 2 - 1;
  assert.equal(R.bloccoSovratempra(p, 'lui'), 'tempra');
  assert.equal(R.sovratempra(p, 'lui'), false);
  p.tempra.lui = p.tempra.lei = p.tempra.gladiatrice = livelli.length;
  assert.equal(R.bloccoSovratempra(p, 'gladiatrice'), 'chiusa');   // non è ancora nella squadra del villaggio
  assert.ok(R.sovratempra(p, 'lui'));
  assert.deepEqual([p.sovratempra, p.oro], [['lui'], sovratempra.prezzo - 1]);
  assert.equal(R.bloccoSovratempra(p, 'lui'), 'presa');
  assert.equal(R.bloccoSovratempra(p, 'lei'), 'oro');
  assert.equal(R.sovratempra(p, 'lui') || R.sovratempra(p, 'lei'), false);
  assert.equal(p.oro, sovratempra.prezzo - 1);
  p.completate[dopo] = 0; p.oro = 9999;
  assert.equal(R.bloccoSovratempra(p, 'lei'), 'chiusa');
});

// Quanto vale in media un critico rispetto a un colpo normale: i nemici non sono marchiati
const moltiplicatore = (p, chi, skill, buff) => {
  const media = l => l.reduce((t, d) => t + d.valore, 0) / l.length, conta = q => media(colpi(q, chi, skill, 40, buff).filter(d => d.critico));
  const senza = { ...p, sovratempra: [] };
  return conta(p) / conta(senza);
};

test('sovratempra: oltre il 100% il critico fa più danno, sotto non cambia niente, e vale solo per chi ce l\'ha', () => {
  const p = temprato(livelli.length), piu = DATI.buff.piuCritico.potenziato.probabilita, prob = G.critProbabilita + livelli.at(-1).critico + piu, molt = G.critMoltiplicatore + livelli.at(-1).danno;
  p.livelli.lui = p.livelli.lei = 10;   // numeri grandi: gli arrotondamenti non contano
  p.sovratempra = ['lui'];
  assert.ok(prob > 1);
  const atteso = (molt + (prob - 1) * sovratempra.cambio) / molt;
  assert.ok(Math.abs(moltiplicatore(p, 'lui', 'fendente', ['piuCritico']) - atteso) < 0.01);
  assert.equal(moltiplicatore(p, 'lei', 'freccia', ['piuCritico']), 1);
  assert.equal(moltiplicatore(p, 'lui', 'fendente', []), 1);
});

test('sovratempra: la scheda e il fabbro contano il critico fisso oltre il 100%', () => {
  const p = temprato(livelli.length);
  assert.equal(R.criticoDi({ ...p, sovratempra: ['lui'] }, 'lui').molt, R.criticoDi(p, 'lui').molt);   // al 70% non avanza niente
  const troppo = creaRegole({ ...DATI, generali: { ...G, critProbabilita: 0.6 } });
  vicino(troppo.criticoDi({ ...p, sovratempra: ['lui'] }, 'lui').molt - troppo.criticoDi(p, 'lui').molt, 0.2 * sovratempra.cambio);
  assert.equal(troppo.criticoDi({ ...p, sovratempra: ['lui'] }, 'lui').percento, 100);
  const nodi = Object.keys(DATI.nodi);
  for (const e of Object.keys(DATI.personaggi)) assert.ok(String(R.criticoDi({ ...p, nodi }, e).molt).length <= 4);   // niente x2.4000000000000004
});

test('sovratempra: il testo dice quanto danno critico dà ogni 1% in più', () => {
  assert.equal(TESTI.it.villaggio.sovratempraTesto.replace('{percento}', R.valoriSovratempra().percento).slice(0, 60), `Ogni 1% di critico oltre il 100% diventa +${sovratempra.cambio}% di danno critico`.slice(0, 60));
});

test('sovratempra: entra nella run, resta nel salvataggio, e i salvataggi della versione 26 si leggono', () => {
  const p = Object.assign(temprato(livelli.length), { sovratempra: ['lui'] }), run = R.iniziaRun(p, 9, false, 'arena');
  assert.deepEqual(run.eroi.map(e => e.eccesso), run.eroi.map(e => (e.id === 'lui' ? sovratempra.cambio : 0)));
  const testo = R.scriviSalvataggio(p, {}, run), letto = R.leggiSalvataggio(testo);
  assert.deepEqual(letto.progressi.sovratempra, ['lui']);
  assert.equal(letto.run.eroi[0].eccesso, run.eroi[0].eccesso);
  const rotto = JSON.parse(testo); rotto.progressi.sovratempra = ['nessuno'];
  assert.equal(R.leggiSalvataggio(JSON.stringify(rotto)), null);
  const vecchio = JSON.parse(testo); primaDeiLivelli(DATI, vecchio).versione = 26; delete vecchio.progressi.sovratempra;
  for (const e of vecchio.run.eroi) { delete e.eccesso; delete e.basi.eccesso; }
  const nuovo = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(nuovo.convertito && nuovo.run);
  assert.deepEqual(nuovo.progressi.sovratempra, []);
  assert.ok(nuovo.run.eroi.every(e => e.eccesso === 0 && e.basi.eccesso === 0));
});

// --- Tempra votiva: la Sacerdotessa si carica più in fretta quando la squadra è ferita ---
const { votiva } = DATI.forgia, conVoto = (preso = true) => Object.assign(temprato(0), { reclute: ['chierica', 'pietra'], healer: 'chierica', tank: 'pietra', votiva: preso });
// Quanta energia guadagna con la sua prossima mossa, con ognuno a quella parte di vita
function guadagna(p, parti, skill = 'luce', chi = 'chierica') {
  const s = R.iniziaRun(p, 5, false, 'arena'), eroe = s.eroi.find(e => e.id === chi);
  s.eroi.forEach((e, i) => { e.pv = Math.round(e.pvMax * parti[i]); });
  Object.assign(s, { fase: 'azione', attore: chi, punti: 3 });
  const atteso = R.ricarica(s.eroi, eroe), ev = R.esegui(s, skill, R.bersagliValidi(s, skill)[0].id);
  return { atteso, energia: ev.find(e => e.tipo === 'energiaPropria' && e.id === chi).cambi.energia };
}

test('tempra votiva: si compra una volta, con il fabbro aperto, la Sacerdotessa e l\'oro', () => {
  const p = conVoto(false);
  p.oro = votiva.prezzo - 1;
  assert.equal(R.bloccoVotiva(p), 'oro'); assert.equal(R.votiva(p), false);
  p.oro = votiva.prezzo + 5;
  assert.equal(R.bloccoVotiva({ ...p, reclute: [], healer: null }), 'chiusa');
  assert.equal(R.bloccoVotiva({ ...p, completate: { ...p.completate, [dopo]: 0 } }), 'chiusa');
  assert.ok(R.votiva(p));
  assert.deepEqual([p.votiva, p.oro, R.bloccoVotiva(p), R.votiva(p), p.oro], [true, 5, 'presa', false, 5]);
});

test('tempra votiva: conta la vita che manca a tutta la squadra, e chi è a terra per intero', () => {
  const base = G.energiaPropria.base, sana = guadagna(conVoto(), [1, 1, 1, 1]), ferita = guadagna(conVoto(), [0.5, 0.5, 0.5, 0.5]), aTerra = guadagna(conVoto(), [0, 1, 1, 1]);
  assert.deepEqual([sana.atteso, sana.energia], [0, base]);
  assert.ok(Math.abs(ferita.atteso - 0.5 * votiva.ricarica) < 0.01);
  assert.equal(ferita.energia, Math.round(base * (1 + ferita.atteso)));
  assert.ok(aTerra.atteso > 0.1); assert.equal(aTerra.energia, Math.round(base * (1 + aTerra.atteso)));
  assert.equal(guadagna(conVoto(false), [0.5, 0.5, 0.5, 0.5]).energia, base, 'senza comprarla non cambia niente');
  assert.equal(guadagna(conVoto(), [0.5, 0.5, 0.5, 0.5], 'pugno', 'pietra').energia, base, 'vale solo per lei');
});

test('tempra votiva: resta nel salvataggio e nella run, e i salvataggi della versione 31 si leggono', () => {
  const p = conVoto(), run = R.iniziaRun(p, 9, false, 'arena'), testo = R.scriviSalvataggio(p, {}, run), letto = R.leggiSalvataggio(testo);
  assert.equal(letto.progressi.votiva, true);
  assert.deepEqual(letto.run.eroi.map(e => e.votiva), run.eroi.map(e => (e.id === votiva.per ? votiva.ricarica : 0)));
  const vecchio = JSON.parse(testo); primaDeiLivelli(DATI, vecchio).versione = 31; delete vecchio.progressi.votiva;
  for (const e of vecchio.run.eroi) { delete e.votiva; delete e.basi.votiva; }
  const nuovo = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(nuovo.convertito && nuovo.run);
  assert.equal(nuovo.progressi.votiva, false);
  assert.ok(nuovo.run.eroi.every(e => e.votiva === 0 && e.basi.votiva === 0));
});

test('i testi del fabbro ci sono in tutte e due le lingue', () => {
  for (const lingua of ['en', 'it']) for (const k of ['fabbro', 'fabbroTesto', 'tempra', 'critico', 'fabbroNota', 'fabbroAperto', 'sovratempra', 'sovratempraTesto', 'sovratempraPrima', 'votiva', 'votivaTesto', 'inRosso', 'inRossoTesto']) assert.ok(TESTI[lingua].villaggio[k], lingua + ' ' + k);
});

// --- Conto in rosso: per Il conto la difesa dei nemici va sotto zero ---
const { inRosso } = DATI.forgia, conElio = (preso = true, gear = {}) => { const p = Object.assign(temprato(0), { reclute: ['chierica', 'assassino'], healer: 'chierica', tank: null, parata: 'assassino', inRosso: preso }); Object.assign(p.gear, gear); return p; };
// Il conto lanciato con quell'energia: che cosa dice prima, e quanta vita toglie a ogni nemico
function salda(p, energia = 150, prepara = () => {}) {
  const s = R.iniziaRun(p, 5, false, 'castello'), elio = R.unita(s, 'assassino');
  for (const n of s.nemici) Object.assign(n, { pv: 1e7, pvMax: 1e7 });
  prepara(s);
  Object.assign(elio, { energia }); Object.assign(s, { fase: 'azione', attore: 'assassino', punti: 3 });
  const blocco = R.bloccoUlti(s, 'ilConto'), previsti = s.nemici.map(n => R.dannoPrevisto(s, 'ilConto', n)), valori = R.valoriUlti(s, 'ilConto'), chi = [...s.nemici], ev = R.lanciaUlti(s, 'ilConto');
  return { s, blocco, previsti, valori, tolti: ev && chi.map(n => 1e7 - n.pv) };
}

test('conto in rosso: si compra una volta, con il fabbro aperto, l\'Assassino e 1,69 milioni di oro', () => {
  const p = conElio(false);
  assert.equal(inRosso.prezzo, 1690000);
  p.oro = inRosso.prezzo - 1;
  assert.equal(R.bloccoInRosso(p), 'oro'); assert.equal(R.inRosso(p), false);
  p.oro = inRosso.prezzo + 5;
  assert.equal(R.bloccoInRosso({ ...p, reclute: ['chierica'], parata: null }), 'chiusa');
  assert.equal(R.bloccoInRosso({ ...p, completate: { ...p.completate, [dopo]: 0 } }), 'chiusa');
  assert.ok(R.inRosso(p));
  assert.deepEqual([p.inRosso, p.oro, R.bloccoInRosso(p), R.inRosso(p), p.oro], [true, 5, 'presa', false, 5]);
});

test('conto in rosso: Il conto fa il 60% in più a ogni nemico, qualunque difesa abbia, e l\'anteprima lo dice', () => {
  const difese = s => s.nemici.forEach((n, i) => Object.assign(n, i ? { maledetto: 1 } : { sbilanciato: 1 }));
  for (const prepara of [undefined, difese]) {
    const senza = salda(conElio(false), 150, prepara), con = salda(conElio(), 150, prepara);
    assert.ok(senza.tolti.length > 1 && senza.tolti.every(x => x === 1500), senza.tolti.join());
    assert.deepEqual(con.tolti, senza.tolti.map(x => x * (1 + inRosso.difesa)));
    assert.deepEqual(con.previsti, con.tolti);
    assert.equal(con.valori.danno, con.tolti[0]);
  }
  assert.equal(inRosso.difesa, 0.6);
});

test('conto in rosso: la carica per lanciarlo resta quella, con ogni arma', () => {
  const { conto, minimo } = DATI.ulti.ilConto, serve = minimo / conto;
  for (let l = 1; l <= DATI.gear.stiletti.livelli.length; l++) {
    const p = conElio(true, { stiletti: l });
    assert.equal(salda(p, serve - 1).blocco, 'conto', `livello ${l}`);
    assert.equal(salda(p, serve).blocco, null, `livello ${l}`);
  }
});

test('conto in rosso: la vita persa conta il doppio, e la descrizione lo dice', () => {
  const conta = (preso, nodi = []) => {
    const s = R.iniziaRun(Object.assign(conElio(preso), { nodi }), 5, false, 'castello'), elio = R.unita(s, 'assassino'), ev = [];
    for (const [id, parte] of [['lui', 0.25], ['assassino', 0.1]]) { const e = R.unita(s, id); Object.assign(e, { pvMax: 1000, pv: 1000, scudo: 0 }); R.ferisci(s, e, 1000 * parte, ev, { vero: true }); }
    const presa = elio.energia;
    for (let i = 0; i < 40; i++) { const e = R.unita(s, 'lui'); e.pv = 1000; R.ferisci(s, e, 500, ev, { vero: true }); }
    return { presa, piena: elio.energia, massima: elio.energiaMassima, perPunto: R.valoriUlti(s, 'ilConto').perPunto };
  };
  const senza = conta(false), con = conta(true), aperto = conta(true, ['contoAperto']);
  assert.equal(inRosso.conta, 2);
  assert.deepEqual([senza.presa, con.presa], [35, 35 * inRosso.conta]);
  assert.equal(con.perPunto, senza.perPunto * inRosso.conta * (1 + inRosso.difesa));
  assert.deepEqual([con.piena, con.massima], [senza.massima, senza.massima], 'il massimo resta quello');
  assert.equal(aperto.piena, 70 + 40 * 50 * inRosso.conta, 'con Conto aperto non si ferma');
});

test('conto in rosso: vale solo per Il conto, e la difesa degli altri colpi resta quella', () => {
  const colpo = preso => { const s = R.iniziaRun(conElio(preso), 5, false, 'castello'); Object.assign(s, { fase: 'azione', attore: 'assassino', punti: 3 }); return R.dannoPrevisto(s, 'stiletto', s.nemici[0]); };
  assert.equal(colpo(true), colpo(false));
});

test('conto in rosso: resta nel salvataggio e nella run, e i salvataggi di prima si leggono', () => {
  const p = conElio(), run = R.iniziaRun(p, 9, false, 'castello'), testo = R.scriviSalvataggio(p, {}, run), letto = R.leggiSalvataggio(testo);
  assert.equal(letto.progressi.inRosso, true);
  assert.deepEqual(letto.run.eroi.map(e => e.inRosso), run.eroi.map(e => (e.id === inRosso.per ? inRosso.difesa : 0)));
  const vecchio = JSON.parse(testo); primaDeiLivelli(DATI, vecchio).versione = 47; delete vecchio.progressi.inRosso;
  for (const e of vecchio.run.eroi) { delete e.inRosso; delete e.basi.inRosso; }
  const nuovo = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(nuovo.convertito && nuovo.run);
  assert.equal(nuovo.progressi.inRosso, false);
  assert.ok(nuovo.run.eroi.every(e => e.inRosso === 0 && e.basi.inRosso === 0));
});
