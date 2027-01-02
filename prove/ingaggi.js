// Gli ingaggi: gli otto da andare a riprendere, e il cottimo del Caporale. node --test prove/ingaggi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), { gildaCresciuta, seiGilda } = require('./carica');
const R = creaRegole(DATI), I = DATI.ingaggi, OTTO = Object.values(I.capitoli).flatMap(c => c.chi || []), PRIMI = R.capitoli.slice(0, 4), copia = x => JSON.parse(JSON.stringify(x));
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const COMPAGNI = ['chierica', 'pietra', 'gladiatrice', 'fuochista', 'assassino', 'prefica'], regola = n => DATI.nemici[n.tipo ?? n].regola;

// Finito il Giardino, con i primi sei della gilda. ingaggi: i capitoli già finiti
function progressi({ ingaggi = [], rapito = null, livello = 30 } = {}) {
  const p = R.nuoviProgressi(), zone = Object.keys(DATI.regioni);
  for (const id of zone.slice(0, zone.indexOf('giardino') + 1)) p.completate[id] = p.vinti[id] = 1;
  Object.assign(p, { oro: 1e6, quest: 3, rapito });
  assert.ok(require('./carica').sede(R, p));
  for (const id of seiGilda(DATI)) assert.ok(R.arruola(p, id), id);
  for (const id in p.livelli) p.livelli[id] = livello;
  gildaCresciuta(R, p);
  for (const id of COMPAGNI) { p.reclute.push(id); R.scegliRecluta(p, id); }
  for (const g of ['spada', 'arco', 'corazza', 'mantello']) p.gear[g] = 8;
  return Object.assign(p, { ingaggi: [...ingaggi], oro: 1e6 });
}
// Vince o perde senza giocare
function finisce(p, s, fase = 'uscita') {
  if (fase === 'uscita') { s.piano = R.pianiRun(s).length; for (const n of s.nemici) n.pv = 1; for (const e of s.eroi) e.attacco = 1e9; avanti(s); } else s.fase = fase;
  assert.equal(s.fase, fase);
  R.incassa(p, s);
  return s;
}
function avanti(s) {                          // in automatico fino a fine scontro
  const { scontro } = s;
  for (let i = 0; i < 3000 && s.scontro === scontro && ['avanza', 'azione', 'parata'].includes(s.fase); i++) passo(s);
}
function passo(s) {
  if (s.fase === 'parata') return R.risolviParata(s, R.parataAutomatica(s).esito);
  const u = R.ultiAutomatica(s), ev = u && R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (ev) return ev;
  if (s.fase === 'avanza') return R.avanza(s);
  const m = R.sceltaAutomatica(s), fatto = R.esegui(s, m.skill, m.bersaglio);
  assert.ok(fatto, `${s.attore} ${m.skill} ${m.bersaglio}`);
  return fatto;
}
// Davanti a chi vuole il cottimo, con tutti che reggono e numeri tondi. barra: a quale barra di vita è lui
function davanti({ id = 'caporale', scelti, p = progressi({ ingaggi: PRIMI }), barra = 1 } = {}) {
  const s = R.iniziaIngaggio(p, 7, id, scelti);
  assert.ok(s, id);
  Object.assign(s, { piano: I.capitoli[id].piani.length - 1, fase: 'riposo', strade: [], buff: [] });
  R.riposa(s, 'cura');
  const n = s.nemici.find(x => regola(x)?.id === 'cottimo');
  for (const x of s.nemici) Object.assign(x, { pv: 1e6, pvMax: 1e6, attacco: 100 });
  for (const e of s.eroi) Object.assign(e, { pv: 1e5, pvMax: 1e5, attacco: 100, probCritico: 0 });
  Object.assign(n, { barra });
  return { p, s, n, altri: s.nemici.filter(x => x !== n) };
}
// Un turno della squadra: su di lui, o su un altro con l'attacco base
const base = s => R.mosseEroe(s.eroi.find(e => e.id === s.attore)).find(k => DATI.skill[k]?.guadagno || DATI.gilda.skill[k]?.guadagno);
const colpisce = (s, b) => { const ev = R.esegui(s, base(s), b.id); assert.ok(ev); return ev; };
// Avanti fino al prossimo turno della squadra, o alla fine del round. Restituisce gli eventi
function fino(s, basta) { const ev = []; for (let i = 0; i < 200 && s.fase === 'avanza'; i++) { ev.push(...R.avanza(s)); for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax; if (basta(ev)) break; } return ev; }
// Un round intero: le prime "quante" mosse su di lui, le altre su chi gli sta accanto. Si parte e si finisce appena aperto un round
function round(s, n, quante) {
  const ev = [];
  for (let i = 0; i < 400; i++) {
    assert.ok(['avanza', 'azione'].includes(s.fase), s.fase);
    const nuovi = s.fase === 'avanza' ? R.avanza(s) : colpisce(s, quante-- > 0 ? n : R.vivi(s.nemici).find(x => x !== n));
    ev.push(...nuovi);
    for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax;
    if (nuovi.some(e => e.tipo === 'cottimo')) return ev;
  }
  throw new Error('il round non finisce: ' + s.fase);
}
const tipi = (ev, tipo) => ev.filter(e => e.tipo === tipo);

// --- Chi si può comprare e quando ---
test('gli otto si aspettano solo a Giardino finito e sede costruita, e si comprano capitolo per capitolo', () => {
  const p = progressi();
  assert.deepEqual([R.capitoli, OTTO.length, new Set(OTTO).size], [['galera', 'banco', 'bucato', 'botti', 'caporale'], 8, 8]);
  assert.deepEqual(R.inAttesa(p), OTTO);
  for (const manca of [{ gilda: null }, { completate: { ...p.completate, giardino: 0 } }]) {
    const x = { ...copia(p), ...manca };
    assert.ok(!R.ingaggiAperti(x) && !R.inAttesa(x).length && R.capitoli.every(id => !R.capitoloAperto(x, id) && R.iniziaIngaggio(x, 1, id) === null));
  }
  for (const id of OTTO) { assert.ok(!R.inVendita(p).includes(id) && !R.arruola(p, id), id); assert.equal(R.iniziaSaggio(p, 1, id), null, id); }
  assert.ok(OTTO.every(id => !R.inVetrina(p).includes(id)));
  for (const id of PRIMI) {
    const { chi } = I.capitoli[id], { oro } = p;
    assert.ok(R.capitoloAperto(p, id));
    assert.ok(!R.capitoloAperto(p, 'caporale') && R.iniziaIngaggio(p, 1, 'caporale') === null, 'l\'ultimo aspetta gli altri');
    finisce(p, R.iniziaIngaggio(p, 1, id));
    assert.deepEqual([p.oro, R.capitoloDi(chi[0])], [oro, id]);
    for (const x of chi) { assert.ok(R.inVendita(p).includes(x) && R.iniziaSaggio(p, 1, x), x); assert.ok(R.arruola(p, x), x); }
    assert.equal(p.oro, oro - 2 * DATI.gilda.prezzo);
  }
  assert.deepEqual(R.inAttesa(p), []);
  assert.ok(R.capitoloAperto(p, 'caporale') && !R.capitoloAperto(p, 'altro'));
});
test('chi si era già comprato resta, anche con il suo capitolo da finire', () => {
  const p = progressi({ ingaggi: ['bucato', 'galera'] });
  for (const id of ['cesira', 'cerusico']) assert.ok(R.arruola(p, id));
  p.ingaggi = [];
  assert.deepEqual(R.inAttesa(p), OTTO.filter(id => !['cesira', 'cerusico'].includes(id)));
  assert.ok(R.inVendita(p).includes('cesira') && R.inVetrina(p).includes('cesira') && !R.inVendita(p).includes('linda'));
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p));
  assert.deepEqual([letto.progressi.gilda, letto.progressi.reclute, letto.progressi.ingaggi], [p.gilda, p.reclute, []]);
});

// --- Le squadre ---
test('sempre in quattro: i protagonisti che ci sono, gli ospiti e, se manca uno dei due, un compagno', () => {
  for (const rapito of [null, 'lui', 'lei']) {
    const p = progressi({ ingaggi: PRIMI, rapito }), ci = ['lui', 'lei'].filter(id => id !== rapito);
    for (const id of R.capitoli) {
      const chi = R.squadraIngaggio(p, id), s = R.iniziaIngaggio(p, 3, id), { chi: suoi } = I.capitoli[id];
      assert.deepEqual([chi.length, new Set(chi).size, chi.slice(0, ci.length)], [4, 4, ci]);
      assert.deepEqual(s.eroi.map(e => e.id), chi);
      if (suoi) assert.ok(suoi.every(x => chi.includes(x)) && chi.filter(x => COMPAGNI.includes(x)).length === (rapito ? 1 : 0), chi.join());
      else assert.deepEqual([chi.filter(x => OTTO.includes(x)).length, R.postiIngaggio(p)], [rapito ? 3 : 2, rapito ? 3 : 2]);
      assert.deepEqual([s.ingaggio, s.regione, !!s.gilda, s.clausole.length], [id, I.capitoli[id].regione, chi.some(R.dellaGilda), 0]);
    }
  }
});
test('all\'ultimo capitolo si sceglie chi viene, e una scelta che non va bene non parte', () => {
  const p = progressi({ ingaggi: PRIMI });
  assert.deepEqual(R.squadraIngaggio(p, 'caporale', ['zeno', 'macellaio']), ['lui', 'lei', 'macellaio', 'zeno']);
  for (const male of [[], ['zeno'], ['zeno', 'zeno'], ['zeno', 'vera'], ['zeno', 'chierica'], ['zeno', 'nilo', 'linda'], null]) assert.equal(R.iniziaIngaggio(p, 1, 'caporale', male), null, String(male));
  assert.ok(R.arruola(p, 'zeno') && R.ospitiScelti(p).length === 2 && R.ospitiScelti(progressi({ ingaggi: PRIMI, rapito: 'lei' })).length === 3);
  assert.deepEqual(R.squadraIngaggio(p, 'galera', ['zeno', 'nilo']), ['lui', 'lei', 'carceriere', 'cerusico'], 'nei primi quattro vengono sempre i loro');
});
test('gli ospiti sono al passo di John e Jane e senza skill tree, chi si ha già viene com\'è se è più forte', () => {
  const p = progressi(), prima = copia(p), di = (x, id) => R.iniziaIngaggio(x, 1, id).eroi;
  for (const id of PRIMI) for (const e of di(p, id).filter(e => OTTO.includes(e.id))) {
    assert.equal(e.livello, p.livelli.lui);
    const pezzi = Object.keys(R.dati.gear).filter(g => R.dati.gear[g].per === e.id && R.dati.gear[g].iniziale);
    assert.deepEqual(pezzi.map(g => p.gear[g] || 0), [0, 0], 'quello vero non è cambiato');
  }
  assert.deepEqual(p, prima);
  const debole = progressi({ livello: 5 }), forti = di(p, 'bucato').find(e => e.id === 'cesira'), piano = di(debole, 'bucato').find(e => e.id === 'cesira');
  assert.ok(piano.livello === 5 && piano.attacco < forti.attacco);
  for (const x of [p, debole]) x.ingaggi = ['bucato'];
  assert.ok(R.arruola(p, 'cesira') && R.arruola(debole, 'cesira'));
  assert.equal(di(p, 'bucato').find(e => e.id === 'cesira').attacco, forti.attacco, 'appena comprata è più debole: viene quella in prestito');
  debole.livelli.cesira = 30; for (const g of ['palaDiFerro', 'grembiulone']) debole.gear[g] = 9; debole.nodi = Object.keys(DATI.nodi).filter(n => DATI.nodi[n].ramo === 'coppia');
  assert.equal(di(debole, 'bucato').find(e => e.id === 'cesira').livello, 30);
});
test('perdere non costa niente, vincere si conta una volta sola, e i 10.000 arrivano solo la prima volta', () => {
  const p = progressi({ ingaggi: PRIMI.slice(1) }), prima = copia(p);
  finisce(p, R.iniziaIngaggio(p, 1, 'galera'), 'sconfitta');
  assert.deepEqual(p, prima);
  const s = finisce(p, R.iniziaIngaggio(p, 1, 'galera'));
  R.incassa(p, s);
  assert.deepEqual(p, { ...prima, ingaggi: [...PRIMI.slice(1), 'galera'] });
  for (const oro of [I.premio, 0]) {
    const adesso = p.oro, f = finisce(p, R.iniziaIngaggio(p, 2, 'caporale'));
    R.incassa(p, f);
    assert.deepEqual([f.guadagni.oroIngaggio, R.totaleGuadagni(f).oro, p.oro - adesso], [oro, oro, oro]);
  }
  assert.deepEqual(p.ingaggi.filter(id => id === 'caporale'), ['caporale']);
});
test('tra un piano e l\'altro si sceglie un buff, e niente entra nel bestiario, nell\'esperienza o nella ripartenza', () => {
  for (const id of R.capitoli) {
    const p = progressi({ ingaggi: PRIMI }), prima = copia(p), s = R.iniziaIngaggio(p, 4, id), tanti = I.capitoli[id].piani.length;
    for (let piano = 1; piano <= tanti; piano++) {
      assert.deepEqual([s.piano, s.nemici.map(n => n.tipo)], [piano, I.capitoli[id].piani[piano - 1].gruppi[0].nemici]);
      assert.ok(s.nemici.every(n => n.pv > 0 && n.attacco > 0 && Number.isFinite(n.pv + n.attacco) && !n.guscio && !n.immune));
      for (const e of s.eroi) Object.assign(e, { attacco: 1e9, pv: e.pvMax });
      avanti(s);
      if (piano === tanti) break;
      assert.equal(s.fase, 'buff');
      assert.ok(s.offerta.length === 3 && s.offerta.every(b => !R.dati.buff[b].regione));
      R.scegliBuff(s, s.offerta[0]);
    }
    assert.equal(s.fase, 'uscita');
    R.incassa(p, s);
    assert.deepEqual({ ...p, oro: 0 }, { ...prima, oro: 0, ingaggi: [...new Set([...PRIMI, id])] });
    assert.equal(JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaIngaggio(p, 1, id))).run, null, 'a metà non si salva');
  }
});

// --- Il cottimo ---
test('il numero giusto: a fine round lui perde il premio e la squadra guadagna un punto', () => {
  const { s, n } = davanti({ id: 'galera' });
  assert.deepEqual([R.regolaCottimo(s).quota, R.regolaCottimo(s).fatti, R.regolaCottimo(s).prossima], [2, 0, null]);
  const [apre] = tipi(fino(s, ev => tipi(ev, 'cottimo').length), 'cottimo');
  assert.deepEqual([apre.id, apre.round, apre.quota], [n.id, 1, 2]);
  s.punti = 0;
  const ev = round(s, n, 2), [ok] = tipi(ev, 'consegnato'), colpo = ev.slice(ev.indexOf(ok)).find(e => e.tipo === 'danno' && e.id === n.id);
  assert.deepEqual([ok.id, ok.premio, colpo.valore], [n.id, Math.round(n.pvMax * regola(n).premio.parte), ok.premio]);
  assert.ok(ev.slice(ev.indexOf(ok)).some(e => e.tipo === 'punti') || s.punti === R.puntiMassimi(s));
  assert.deepEqual([tipi(ev, 'cottimoSbagliato').length, n.errori || 0, tipi(ev, 'cottimo').at(-1).round], [0, 0, 2]);
  n.pv = 10; s.cottimo.fatti = 2;
  assert.ok(tipi(round(s, n, 0), 'consegnato').length);
  assert.equal(n.pv, 1, 'il premio non lo finisce mai');
});
test('una mossa di troppo è un errore subito, e così ognuna che segue, fino al tetto', () => {
  const { s, n } = davanti({ id: 'galera' }), { massimo } = regola(n).pena;
  fino(s, ev => tipi(ev, 'cottimo').length);
  let fatte = 0, errori = 0;
  for (let i = 0; i < 60 && fatte < 4; i++) {
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    if (R.regolaCottimo(s).fatti !== fatte) break;   // un altro round
    const ev = colpisce(s, n), sbaglia = tipi(ev, 'cottimoSbagliato');
    fatte++;
    assert.equal(sbaglia.length, fatte > 2 ? 1 : 0);
    for (const e of sbaglia) { errori++; assert.deepEqual([e.id, e.troppi, e.cambi.errori], [n.id, true, errori]); }
  }
  assert.ok(errori > 0);
  for (let i = 0; i < 6; i++) round(s, n, 9);
  assert.deepEqual([R.regolaCottimo(s).errori, n.errori, R.regolaAttiva(s, n).errori], [massimo, massimo, massimo]);
});
test('troppo poche: un errore solo, a fine round, e resta fino alla fine anche se poi il numero è giusto', () => {
  const { s, n } = davanti({ id: 'banco' });
  fino(s, ev => tipi(ev, 'cottimo').length);
  const ev = round(s, n, 0), pochi = tipi(ev, 'cottimoSbagliato');
  assert.deepEqual([pochi.length, pochi[0].troppi, n.errori, tipi(ev, 'consegnato').length], [1, false, 1, 0]);
  assert.ok(ev.indexOf(pochi[0]) < ev.indexOf(tipi(ev, 'cottimo')[0]));
  assert.ok(tipi(round(s, n, 2), 'consegnato').length && n.errori === 1);
});
test('chi non ha avuto abbastanza turni non ha sbagliato, e il numero non supera mai quelli che ha', () => {
  const { s, n } = davanti({});
  for (const e of s.eroi.slice(1)) e.pv = 0;
  s.cottimo.giro = 1;                         // vorrebbe tre mosse
  assert.equal(tipi(fino(s, ev => tipi(ev, 'cottimo').length), 'cottimo')[0].quota, 1);
  Object.assign(s.cottimo, { quota: 2, fatti: 0, turni: 0 });
  s.eroi[0].attesa = 250; s.fase = 'avanza'; s.attore = null;
  const ev = fino(s, l => tipi(l, 'cottimo').length);
  assert.ok(!tipi(ev, 'cottimoSbagliato').length && !n.errori);
});
test('ogni errore fa più male, il primo da solo non fa cadere, e nessun colpo della squadra va a zero', () => {
  for (const id of ['galera', 'caporale']) {
    const { s, n } = davanti({ id }), [e] = s.eroi, { pena } = regola(n);
    fino(s, ev => tipi(ev, 'cottimo').length);
    Object.assign(s, { fase: 'avanza', attore: null });
    Object.assign(n, { turni: 0, mira: e.id });
    for (const x of s.eroi) Object.assign(x, { scudo: 0, ceppi: 0, granito: 0, guardia: 0, copertura: 0, provoca: 0 });
    const timbro = quanti => { n.errori = quanti; return R.previsioni(s)[n.id]; };
    const danni = [0, 1, 2, 3, 9].map(q => timbro(q).colpi.reduce((t, c) => t + c.danno + c.assorbito, 0)), piu = danni[1] - danni[0];
    assert.ok(Math.abs(piu - e.pvMax * pena.parte) <= 1 && Math.abs(danni[2] - danni[0] - 2 * piu) <= 1 && danni[3] > danni[2] && danni[4] === danni[3], danni.join());
    for (const x of s.eroi) x.pv = Math.round(x.pvMax * pena.parte * 0.8);
    assert.deepEqual([timbro(1).cade, timbro(2).cade], [false, true], id);
    const mossa = base(Object.assign(s, { fase: 'azione', attore: 'lui' }));
    n.errori = 0; const sano = R.dannoPrevisto(s, mossa, n); n.errori = 3;
    assert.ok(sano > 0 && R.dannoPrevisto(s, mossa, n) === sano);
  }
});
test('contano le skill e le ulti che arrivano su di lui, una volta sola anche se prendono tutti; risposte e danni nel tempo no', () => {
  const { s, n, altri } = davanti({ scelti: ['nilo', 'zeno'] });
  fino(s, ev => tipi(ev, 'cottimo').length);
  s.cottimo.quota = 99;
  const usa = (chi, id, b) => { Object.assign(s, { fase: 'azione', attore: chi, punti: 5 }); const prima = s.cottimo.fatti, vale = R.vaSulCapo(s, id, b), ev = R.esegui(s, id, b.id); assert.ok(ev, id); assert.equal(s.cottimo.fatti - prima, +vale, id); return s.cottimo.fatti - prima; };
  assert.deepEqual([usa('lui', 'fendente', n), usa('lui', 'fendente', altri[0]), usa('lui', 'spazzata', n), usa('lei', 'frecciaGelida', n)], [1, 0, 1, 1]);
  for (const id of ['nilo', 'zeno']) for (const k of DATI.gilda.personaggi[id].skill) for (const b of [n, altri[0]]) {
    Object.assign(s, { fase: 'azione', attore: id, punti: 5 });
    if (!R.blocco(s, k) && R.bersagliValidi(s, k).includes(b)) usa(id, k, b);
  }
  const prima = s.cottimo.fatti;
  Object.assign(s, { fase: 'azione', attore: 'lui', ulti: 'fuocoIncrociato', energia: 999 });
  n.marchiato = altri[0].marchiato = 1;
  assert.ok(R.vaSulCapo(s, s.ulti, n) && !R.vaSulCapo(s, s.ulti, altri[0]) && R.lanciaUlti(s, s.ulti, n.id));
  assert.equal(s.cottimo.fatti, prima + 1);
  Object.assign(s.eroi.find(e => e.id === 'nilo'), { energia: 999 });
  const ulti = s.eroi.find(e => e.id === 'nilo').ulti, vale = R.vaSulCapo(s, ulti, n);
  assert.ok(R.lanciaUlti(s, ulti, n.id));
  assert.equal(s.cottimo.fatti, prima + 1 + vale);
  const adesso = s.cottimo.fatti;
  Object.assign(n, { fuoco: 2, ferita: 50, attesa: 0.5 }); Object.assign(s, { fase: 'avanza', attore: null });
  assert.ok(R.avanza(s).some(e => e.tipo === 'danno' && e.id === n.id) && s.cottimo.fatti === adesso);
});
test('i numeri: il caposquadra vuole sempre 2, il Caporale 2 e 3 e poi 1, 3, 2, e dalla seconda barra dice anche il prossimo', () => {
  const numeri = (d, quanti, barra) => { const { s, n } = davanti({ ...d, barra }), visti = [fino(s, ev => tipi(ev, 'cottimo').length)].map(ev => [tipi(ev, 'cottimo')[0].quota, R.regolaCottimo(s).prossima]); while (visti.length < quanti) { const ev = round(s, n, 0); Object.assign(n, { pv: 1e6 }); visti.push([tipi(ev, 'cottimo')[0].quota, R.regolaCottimo(s).prossima]); } return visti; };
  assert.deepEqual(numeri({ id: 'bucato' }, 3, 1).map(x => x[0]), [2, 2, 2]);
  assert.deepEqual(numeri({}, 5, 1), [[2, null], [3, null], [2, null], [3, null], [2, null]]);
  assert.deepEqual(numeri({}, 5, 2), [[1, 3], [3, 2], [2, 1], [1, 3], [3, 2]]);
  const { s, n } = davanti({});               // finita una barra, dal round dopo valgono i numeri nuovi
  fino(s, ev => tipi(ev, 'cottimo').length);
  while (s.fase === 'avanza') R.avanza(s);
  n.pv = 1; colpisce(s, n);
  assert.deepEqual([n.barra, s.cottimo.quota, R.regolaCottimo(s).prossima], [2, 2, 1]);
  assert.equal(tipi(round(s, n, 1), 'cottimo')[0].quota, 1);
});
test('non resta mai solo: ne assume un altro, e quando cade lui chi era stato assunto se ne va', () => {
  const { s, n, altri } = davanti({ id: 'banco' });
  fino(s, ev => tipi(ev, 'cottimo').length);
  while (s.fase === 'avanza') R.avanza(s);
  for (const x of altri.slice(1)) x.pv = 0;
  Object.assign(altri[0], { pv: 1, barra: DATI.nemici[altri[0].tipo].barre || 1 });
  const ev = colpisce(s, altri[0]), arrivo = [...ev, ...(s.fase === 'avanza' && !tipi(ev, 'evocato').length ? R.avanza(s) : [])].find(e => e.tipo === 'evocato');
  assert.deepEqual([arrivo.assunto, arrivo.unita.tipo, R.vivi(s.nemici).length], [true, 'avventizio', 2]);
  assert.ok(arrivo.unita.pv > 0 && arrivo.unita.pv < 1e9);
  while (s.fase === 'avanza') { R.avanza(s); for (const e of s.eroi) e.pv = e.pvMax; }
  n.pv = 1;
  const fine = colpisce(s, n), via = tipi(fine, 'morte').find(e => e.licenziato);
  assert.ok(via && via.id === arrivo.id && s.fase === 'uscita' && s.cottimo === null && R.regolaCottimo(s) === null);
});
test('fuori dagli ingaggi il cottimo non esiste', () => {
  const p = progressi(), s = R.iniziaRun(p, 1, false, 'cripta');
  assert.deepEqual([s.ingaggio, s.cottimo, R.regolaCottimo(s), R.vaSulCapo(s, 'fendente', s.nemici[0])], [null, null, null, false]);
});

// --- Le intenzioni e Auto ---
test('scontri interi, con chi rispetta e chi ignora: le intenzioni sono esatte anche a cavallo di un round, e Auto sa contare', () => {
  let provate = 0, dopo = 0, conto = { giusti: 0, sbagliati: 0 };
  for (const rapito of [null, 'lei']) for (const id of R.capitoli) for (let seme = 0; seme < 3; seme++) for (const ignora of [false, true]) {
    const p = progressi({ ingaggi: PRIMI, rapito }), s = R.iniziaIngaggio(p, seme, id);
    Object.assign(s, { piano: I.capitoli[id].piani.length - 1, fase: 'riposo', strade: [] }); R.riposa(s, 'cura');
    for (const n of s.nemici) { n.pvMax = n.pv = n.pv * 6; n.attacco /= 6; }
    const vede = () => (ignora ? { ...s, cottimo: null } : s);
    for (let i = 0; i < 900 && R.inCorso(s); i++) {
      if (s.fase === 'parata') { R.risolviParata(s, R.parataAutomatica(s).esito); continue; }
      const u = R.ultiAutomatica(vede());
      let ev = u && R.lanciaUlti(s, u.ulti, u.bersaglio);
      if (!ev && s.fase === 'azione') { const m = R.sceltaAutomatica(vede()); ev = R.esegui(s, m.skill, m.bersaglio); assert.ok(ev, `${id} ${s.attore} ${m.skill}`); }
      if (!ev) {
        const previste = R.previsioni(s);
        for (let apre = false; s.fase === 'avanza';) {   // finché tocca ai nemici valgono quelle viste adesso
          ev = R.avanza(s);
          if (tipi(ev, 'cottimo').length && !apre) { apre = true; if (tipi(ev, 'consegnato').length) conto.giusti += !ignora; else if (tipi(ev, 'cottimoSbagliato').length) conto.sbagliati += !ignora; continue; }
          const k = ev.findIndex(e => e.tipo === 'azioneNemico'), a = ev[k], x = a && previste[a.id];
          if (!x) break;
          assert.equal(x.azione, a.azione);
          if (x.tipo === 'colpo' && !x.para) for (const c of x.colpi) assert.deepEqual([c.danno, c.assorbito], ['valore', 'assorbito'].map(q => tipi(ev.slice(k), 'danno').filter(e => e.id === c.id).reduce((t, e) => t + e[q], 0)), `${id} ${seme} ${a.azione} ${c.id} ${apre}`);   // anche quello che Gualtiero prende per gli altri
          provate++; dopo += apre;
          break;
        }
      }
    }
  }
  assert.ok(provate > 500 && dopo > 20, `${provate} ${dopo}`);
  assert.ok(conto.giusti > conto.sbagliati * 4, JSON.stringify(conto));
});

// --- Dati, testi e salvataggio ---
test('dati e testi: ogni capitolo ha i suoi, in due lingue', () => {
  for (const id of ['caporale', 'caposquadra', 'avventizio']) for (const l of ['en', 'it']) {
    const n = DATI.nemici[id], T = TESTI[l];
    assert.ok(T.nemici[id].nome && T.nemici[id].breve);
    for (const a of new Set([...n.schema, ...(n.atti || []).flat()])) assert.ok(DATI.azioniNemici[a] && T.azioniNemici[a], a);
  }
  for (const l of ['en', 'it']) {
    const T = TESTI[l].ingaggi;
    assert.deepEqual(Object.keys(T.capitoli), R.capitoli);
    for (const c of Object.values(T.capitoli)) assert.ok(c.nome && c.testo);
    for (const k of ['nome', 'testo', 'premio', 'pena', 'quota', 'prossima', 'consegnato', 'troppi', 'pochi', 'assume']) assert.ok(T.regola[k], k);
  }
  assert.deepEqual(Object.keys(TESTI.en.ingaggi.regola), Object.keys(TESTI.it.ingaggi.regola));
  for (const [id, { chi, regione, piani, ambiente }] of Object.entries(I.capitoli)) {
    assert.ok(DATI.regioni[regione]);
    assert.deepEqual([piani.length, !!ambiente], chi ? [3, false] : [2, true], id);
    assert.ok(piani.at(-1).gruppi[0].nemici.includes(chi ? 'caposquadra' : 'caporale') && piani.at(-1).gruppi[0].capo);
    assert.ok(!piani.flatMap(x => x.gruppi[0].nemici).some(t => DATI.nemici[t].ruolo === 'tank'), 'chi provoca toglierebbe la scelta');
  }
  assert.deepEqual([R.rango('caporale'), R.rango('caposquadra'), R.rango('avventizio')], ['boss', 'guardiano', null]);
});
test('il salvataggio della 59: chi aveva tutti e due di un capitolo lo trova finito, gli altri no, e una run a metà si riprende', () => {
  const p = progressi({ ingaggi: PRIMI });
  for (const id of ['carceriere', 'cerusico', 'macellaio', 'nilo', 'zeno']) assert.ok(R.arruola(p, id), id);
  const s = R.iniziaRun(p, 5, false, 'cripta');
  for (let i = 0; i < 12; i++) passo(s);
  const vecchio = JSON.parse(R.scriviSalvataggio(p, { lingua: 'it' }, s));
  vecchio.versione = 59; delete vecchio.progressi.ingaggi; delete vecchio.run.ingaggio; delete vecchio.run.cottimo; delete vecchio.run.guadagni.oroIngaggio;
  const letto = R.leggiSalvataggio(JSON.stringify(vecchio));
  assert.ok(letto?.convertito && letto.run);
  assert.deepEqual([letto.progressi.ingaggi, R.inAttesa(letto.progressi)], [['galera', 'botti'], ['cartomante', 'cesira', 'linda']]);
  assert.deepEqual([letto.progressi.reclute, letto.progressi.gilda], [p.reclute, p.gilda]);
  assert.deepEqual([letto.run.ingaggio, letto.run.cottimo, letto.run.guadagni.oroIngaggio, letto.run.scontro], [null, null, 0, s.scontro]);
  assert.deepEqual(R.previsioni(letto.run), R.previsioni(s));
  assert.ok(R.inVendita(letto.progressi).includes('macellaio'));
  const nuovo = R.leggiSalvataggio(R.scriviSalvataggio(p));
  assert.ok(!nuovo.convertito && DATI.versioneSalvataggio >= 62);
  assert.deepEqual(nuovo.progressi.ingaggi, PRIMI);
  for (const male of [['altro'], ['galera', 'galera'], 'galera']) assert.equal(R.leggiSalvataggio(JSON.stringify({ ...JSON.parse(R.scriviSalvataggio(p)), progressi: { ...p, ingaggi: male } })), null);
});
