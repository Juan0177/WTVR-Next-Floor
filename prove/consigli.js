// I consigli: ognuno ha i testi e ci stanno, scatta nella sua situazione e mai due volte, e non disturba chi non lo vuole: node --test prove/consigli.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, creaRegole, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
for (const f of ['testi.js', 'testi-scuola.js', 'testi-consigli.js']) new Function('TESTI', leggi(f))(TESTI);
const ASPETTO = require('../grafica/aspetto.js'), larghe = Object.fromEntries(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((n, l) => n + (larghe[l.charCodeAt(0)] ?? 0), 0);
const memoria = new Map(), localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) };
const finto = () => new Proxy({ input: {} }, { get: (o, k, io) => o[k] ?? (() => io) });
const { Partita, Guida, VOCI_CONSIGLI, Consigli, Controller, R } = new Function('ASPETTO', 'DATI', 'TESTI', 'traduci', 'creaRegole', 'Phaser', 'Effetti', 'PIANI', 'location', 'Vestiti', 'Salvataggio', 'localStorage', 'Schermate', 'Pannello', 'ETICHETTE', 'SEGNI_SCHEDA',
  ['mattoni.js', 'glossario.js'].map(leggi).join('\n') + leggi('schermate.js').match(/^class Foglio[\s\S]*?^}/m)[0] + ['elenco-quest.js', 'partita.js', 'scontro/insieme.js', 'scuola.js', 'consigli.js', 'casa.js', 'cima.js', 'finale.js', 'mezzanino.js', 'ribalta-stazione.js', 'centrale.js', 'controller.js'].map(leggi).join('\n').replace(/^/, 'const MOSSE = {};\n') + '; return { Partita, Guida, VOCI_CONSIGLI, Consigli, Controller, R };')(
  ASPETTO, DATI, TESTI, traduci, creaRegole, { Scene: class {} }, { fai() {}, tocco: f => f() }, { pannello: 0 }, { search: '' }, { aggiorna() {} }, { salva: () => true }, localStorage, class {}, class {}, [], []);
const D = R.dati, ZONE = Object.keys(DATI.regioni);

// Una run vera in quella zona, con le zone prima già finite, e tocca a chi si vuole
function comincia(regione, squadra = [], attore = 'lui', gilda = false) {
  let q = require('./carica').tutteLeUlti(R, R.nuoviProgressi());
  for (const z of ZONE.slice(0, ZONE.indexOf(regione))) { q.completate[z] = 1; q.vinti[DATI.regioni[z].capo] = 1; }
  if (['giardino', 'pozzo'].includes(regione)) q = R.tuttaLaGilda(q);
  if (regione === 'mezzanino') { Object.assign(q, { guida: attore }); q.stampede.vinte = 1; R.rapisci?.(q); }   // ci si va solo quando ne manca uno
  for (const id of squadra) { if (!q.reclute.includes(id)) q.reclute.push(id); R.scegliRecluta(q, id); }
  const s = gilda && R.rovescia(regione) ? R.iniziaSeconda(R.tuttaLaGilda(q), 5, regione, require('./carica').seiGilda(DATI).slice(0, 4)) : gilda ? R.iniziaOndate(R.tuttaLaGilda(Object.assign(q, { vinti: { ...q.vinti, [D.ondate.dopo]: 1 } })), 5, 'cripta', require('./carica').seiGilda(DATI)) : R.iniziaRun(q, 5, false, regione);
  if (s.fase === 'schieramento') { R.entraMeta(s); q.lezioni = []; }
  Object.assign(s, { fase: 'azione', attore: s.eroi.some(e => e.id === attore) ? attore : s.eroi[0].id, energia: 0, punti: 1 });
  for (const n of s.nemici) Object.assign(n, { immune: 0, guscio: false, legame: 0, scudo: 0, lastre: 0 });
  return { q, s };
}
// SITUAZIONI: per ogni consiglio [zona, compagni, chi agisce, che cosa succede, con la gilda]. Il resto è una run vera
const SITUAZIONI = {
  regola: ['cripta', [], 'lui', s => { s.nemici[0].tipo = 'guardiano'; }],
  pericolo: ['cripta', [], 'lui', s => s.eroi.forEach(e => { e.pv = 1; })],
  ulti: ['cripta', [], 'lui', s => { s.energia = 999; }],
  marchiato: ['cripta', [], 'lui', s => { s.nemici[0].marchiato = 1; }],
  sbilanciato: ['cripta', [], 'lei', s => { s.nemici[0].sbilanciato = 1; }],
  puntiPersi: ['cripta', [], 'lui', s => { s.punti = R.puntiMassimi(s); }],
  carica: ['cripta', [], 'lui', (s, D) => { const n = s.nemici[0]; n.tipo = 'bruto'; n.turni = D.nemici.bruto.schema.indexOf('carica') + 1; n.inCarica = true; }],
  inDue: ['castello', ['pietra', 'chierica'], 'lui', s => s.eroi.forEach(e => { e.energia = 999; })],
  ultiSola: ['cripta', ['chierica'], 'lui', s => { s.eroi = s.eroi.filter(e => e.id !== 'lei'); for (const n of s.nemici) n.mira = 'lui'; Object.assign(s.eroi[0], { ulti: 'chiResta', energiaMassima: 90 }); }],
  ultiPropria: ['fucina', ['chierica'], 'lui', s => { s.eroi.find(e => e.id === 'chierica').energia = 999; }],
  parata: ['teatro', ['assassino'], 'lui', s => s.eroi.forEach(e => { e.protetto = 1; })],
  provoca: ['cripta', [], 'lui', s => { s.nemici[0].provoca = 1; }],
  polveriera: ['cripta', [], 'lui', s => { s.nemici[0].tipo = 'polveriera'; }],
  guaritori: ['cripta', [], 'lui', s => { s.nemici[0].tipo = 'negromante'; }],
  morale: ['fucina', ['chierica'], 'lui', s => { s.eroi[0].sconforto = 3; }],
  furia: ['fucina', ['chierica'], 'lui', (s, D) => { s.tempo = (D.generali.furia.round - 2) * D.generali.durataRound; }],
  posa: ['teatro', [], 'lui', s => { s.nemici[0].posa = 1; }],
  scudoLuce: ['osservatorio', [], 'lui', s => { s.nemici[0].scudo = 500; }],
  vetro: ['castello', [], 'lui', s => { s.nemici[0].lastre = 2; }],
  leggi: ['tribunale', [], 'lui', (s, D) => { s.leggi.attive = Object.keys(D.generali.leggi.elenco).slice(0, 1); }],
  favoreGiu: ['arena', [], 'lui', s => { s.favore = -1; }],
  ovazione: ['arena', [], 'lui', (s, D) => { s.favore = D.generali.favore.massimo - 1; }],
  guscio: ['castello', [], 'lui', s => { s.nemici[0].guscio = true; }],
  immuni: ['castello', [], 'lui', s => { s.nemici[0].immune = 'fuoco'; }],
  legame: ['castello', [], 'lui', s => { s.nemici[0].legame = 2; }],
  perfora: ['pozzo', [], 'lui', (s, D) => { const n = s.nemici[0], a = Object.keys(D.azioniNemici).find(a => D.azioniNemici[a].perfora && !D.azioniNemici[a].tutti && Object.values(D.nemici).some(x => x.schema.includes(a))); n.tipo = Object.keys(D.nemici).find(t => D.nemici[t].schema.includes(a)); n.turni = D.nemici[n.tipo].schema.indexOf(a); }],
  moneta: ['pozzo', [], 'lui', () => {}],
  quote: ['cima', [], 'lui', s => { s.quote.paga = ['lui']; }],
  aperture: ['mezzanino', [], 'lui', s => { const n = s.nemici[0]; Object.assign(n, { tipo: 'guardarobiera', barra: 1 }); s.apertura = { bersaglio: n.id, come: 'forte', da: n.id, fatta: false, turno: false, fino: 99, serie: 0, errori: 0, lasciate: 0, grazia: false, giro: 1 }; }],
  regge: ['castello', [], 'lui', s => { Object.assign(s.nemici[0], { tipo: 'puntello', regge: 1 }); }],
  cerone: ['teatro', [], 'lui', s => { s.eroi[0].cerone = 2; }],
  barre: ['teatro', [], 'lui', s => { s.nemici[0].tipo = 'maschera'; }],
  tracce: ['cripta', [], '', s => { s.nemici[0].traccia = 'fuoco'; }, true],
  calore: ['fucina', [], 'lui', s => { s.nemici[0].calore = 3; }],
  braci: ['arena', ['fuochista'], 'lui', s => { s.nemici[0].braci = 2; }],
  scudo: ['fucina', ['chierica'], 'lui', s => { s.eroi[0].scudo = 20; }],
  gazza: ['castello', [], 'lui', s => { s.nemici[0].tipo = 'gazza'; }],
  caprone: ['castello', [], 'lui', s => { s.nemici[0].tipo = 'caprone'; }],
  randagio: ['castello', [], 'lui', s => { s.nemici[0].tipo = 'randagio'; }],
  coincidenza: ['stazione', [], '', s => { s.nemici[0].tipo = 'bigliettaia'; s.tabellone = { reazione: 'vapore', dopo: 'rogo', fatta: false, turni: 0, fino: s.tempo + 200 }; }, true],
  valigia: ['stazione', [], '', s => { s.nemici[0].chiusa = true; }, true],
  circuito: ['centrale', [], '', s => { Object.assign(s.nemici[0], { tipo: 'dinamo', barra: 1, serie: ['vapore', 'rogo'] }); }, true],
  accumulo: ['centrale', [], '', s => { Object.assign(s.nemici[0], { tipo: 'operaio', carico: 2 }); }, true],
  turnoInDue: ['cripta', [], 'lui', s => { s.turnoUnico = { attesa: 0, lento: 0, chi: ['lui', 'lei'], passo: { lui: 100, lei: 110 } }; }],
};
// fine delle situazioni

// Una Partita senza schermo, con la Guida e il ciclo veri
function gioca(q, s, altro = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua: 'it', vista: new Map(), turni: [], previsioni: {}, inPericolo: new Set(), giro: 0, occupato: false, auto: false, lezioni: [], consigliVisti: [], scene: [], scoperte: [], riserve: [], progressi: q, stato: s, salvati: 0, detto: () => '',
    salva() { this.salvati++; }, autosave: { sincronizzato: true }, stanza: { attori: new Map(), pausa: async () => {}, parata: { chiudi() {} }, carte: { chiudi() {} }, qte: { togli() {} }, regia: { togli() {} } }, schermate: { luogo: null, vai() {}, rifai() {}, spiegazione: { apri(...x) { this.aperte = [...(this.aperte || []), x]; } } } });
  p.squadra = p.squadraNuova();
  p.pannello = { partita: p, disegna() {}, interrompiTurni() {}, totale: { togli() {} }, mosse: () => R.mosseEroe(s.eroi.find(e => e.id === s.attore)) };
  const g = p.pannello.guida = Object.assign(Object.create(Guida.prototype), { pannello: p.pannello, velo: finto(), consiglio: null, scelto: 0 });
  Object.assign(p, { orario: p.vistaOrario() }, altro);
  return { p, g, async aspetta() { p.ciclo(); await new Promise(f => setImmediate(f)); return g.consiglio?.id ?? null; }, async letto() { g.togli(); await new Promise(f => setImmediate(f)); } };
}
const prepara = (id, altro) => { const [zona, squadra, chi, cambia, gilda] = SITUAZIONI[id], { q, s } = comincia(zona, squadra, chi, gilda); cambia(s, D); return gioca(q, s, altro); };
// Gli altri che potrebbero scattare insieme e sono più importanti: qui si guarda uno alla volta
const tranne = id => VOCI_CONSIGLI.map(v => v.id).filter(x => x !== id);
test.beforeEach(() => { memoria.clear(); Consigli.scelti = null; });

test('ogni consiglio ha una situazione, una zona e una lezione che esistono', () => {
  assert.deepEqual(Object.keys(SITUAZIONI).sort(), VOCI_CONSIGLI.map(v => v.id).sort());
  for (const v of VOCI_CONSIGLI) {
    assert.ok(!v.zona || DATI.regioni[v.zona], v.id);
    assert.ok(!v.lezione || v.lezione in DATI.scuola.lezioni, v.id);
  }
});
for (const lingua of ['en', 'it']) test('i testi ci sono, non hanno buchi e stanno in quattro righe: ' + lingua, () => {
  const T = TESTI[lingua].grafica.consigli;
  assert.deepEqual(Object.keys(T.voci).sort(), VOCI_CONSIGLI.map(v => v.id).sort());
  assert.deepEqual(Object.keys(T.pagine).sort(), [...Consigli.PAGINE].sort());
  const { p } = prepara('ulti', { lingua });
  for (const { id } of VOCI_CONSIGLI) {
    assert.ok(T.voci[id].nome && T.voci[id].testo, id);
    assert.deepEqual(Object.keys(T.voci[id]), Object.keys(TESTI.en.grafica.consigli.voci[id]), id);
    for (const quale of Object.keys(T.voci[id]).slice(1)) {
      const suoi = { chi: 'Fosca', altro: 'Clara', uno: 'Clara', due: 'Rocco', serveUno: 100, serveDue: 100, nemico: 'Guardastelle B', quale: 'Benedizione', strati: 3, punti: 5, regola: 'Una volta per parte', roundFuria: 15, moltFuria: 2, reazione: 'Conduzione', percento: 90 };
      const testo = Consigli.testo(p, id, quale, suoi), righe = [''];
      assert.doesNotMatch(testo, /[{}]|undefined/, id);
      assert.doesNotMatch(T.voci[id][quale], /[—→]|\btocca (il|la|lo|i|un)\b|\btap\b/i, id);
      assert.doesNotMatch(T.voci[id][quale].replace(/\{\w+\}/g, ''), /[02-9]/, id + ': i numeri vanno tra graffe');
      for (const w of testo.split(' ')) { const prova = righe.at(-1) ? righe.at(-1) + ' ' + w : w; if (larga(prova) > 288 && righe.at(-1)) righe.push(w); else righe[righe.length - 1] = prova; }
      assert.ok(righe.length <= 4, `${id}.${quale}: ${righe.length} righe, ${testo}`);
    }
  }
  for (const id of Consigli.PAGINE) assert.doesNotMatch(p.t(`grafica.consigli.pagine.${id}.testo`), /[{}—→]/);
  assert.ok([T.avanti, T.basta].reduce((t, x) => t + larga(x) + 24, 6) <= 288, 'i due pulsanti stanno su una riga');
});
for (const { id } of VOCI_CONSIGLI) test(`${id}: scatta nella sua situazione, si salva, e mai due volte`, async () => {
  const x = prepara(id, { consigliVisti: tranne(id) }), { p, g } = x;
  assert.equal(await x.aspetta(), id);
  assert.ok(g.attende && p.occupato && p.salvati && p.consigliVisti.includes(id));
  assert.match(g.voce.testo, /^.{40,}$/); assert.doesNotMatch(g.voce.testo + g.voce.titolo, /[{}]|undefined|null/);
  assert.ok([g.voce.mostra].flat().every(m => /^(punti|turni|mosse|favore|leggi|moneta|quote|corrente|apertura|regola|insieme|cambio|(mossa|ulti|scheda|nemico|intenzione|stati):\w+)$/.test(m)), [g.voce.mostra].join());
  await x.letto();
  assert.ok(!p.occupato && !g.attende);
  p.consigliQui = { round: 0, quanti: 0 };
  assert.equal(await x.aspetta(), null, 'la seconda volta no');
});
test('senza la situazione non scattano', async () => {
  for (const v of VOCI_CONSIGLI.filter(v => !['leggi', 'moneta', 'perfora', 'valigia'].includes(v.id))) {
    const [zona, squadra, chi, , gilda] = SITUAZIONI[v.id], { q, s } = comincia(zona, squadra, chi, gilda), x = gioca(q, s, { consigliVisti: tranne(v.id) });
    assert.equal(await x.aspetta(), null, v.id);
  }
});
test('le varianti: senza chi serve il testo cambia', async () => {
  const quale = async (id, cambia, altro) => { const x = prepara(id, { consigliVisti: tranne(id), ...altro }); cambia(x.p.stato); await x.aspetta(); return x.g.voce?.testo; };
  assert.match(await quale('pericolo', () => {}), /Freccia gelida/);
  assert.doesNotMatch(await quale('pericolo', s => { s.eroi.find(e => e.id === 'lei').pv = 0; }), /Freccia gelida/);
  assert.doesNotMatch(await quale('cerone', () => {}), /Cura/);
  assert.doesNotMatch(await quale('randagio', () => {}), /Provocazione/);
  assert.match(await quale('ulti', s => { s.ulti = 'fuocoIncrociato'; }), /marchiato/);
  assert.doesNotMatch(await quale('ulti', s => { s.ulti = 'fuocoIncrociato'; s.nemici[0].marchiato = 1; }), /marchiato/);
});
test('uno per round e due per scontro, i più importanti prima', async () => {
  const x = prepara('puntiPersi'), { p } = x, { stato: s } = p, dati = [];
  s.energia = 999; s.tempo = D.generali.durataRound / 2; s.nemici[0].marchiato = 1;
  for (const e of s.eroi) e.pv = 1;
  for (let i = 0; i < 5; i++) {
    dati.push(await x.aspetta()); await x.letto();
    assert.equal(await x.aspetta(), null, 'nello stesso round basta');
    s.tempo += D.generali.durataRound;
  }
  assert.deepEqual(dati, ['pericolo', 'ulti', null, null, null]);
  p.consigliQui = { round: 0, quanti: 0 };    // lo scontro dopo
  assert.equal(await x.aspetta(), 'marchiato');
});
test('mai in una lezione, con Auto, o da spenti', async () => {
  const x = prepara('ulti');
  Consigli.accendi(false);
  assert.equal(await x.aspetta(), null); assert.deepEqual(x.p.consigliVisti, []);
  Consigli.scelti = null;                     // la pagina ricaricata: la scelta è nel browser
  assert.equal(Consigli.accesi, false);
  Consigli.accendi(true);
  x.p.auto = true;
  assert.equal(await x.p.consiglia(), undefined); assert.equal(x.g.attende, false);
  const { q } = comincia('cripta'), s = R.iniziaLezione(q, 'basi'), y = gioca(q, s);
  while (s.fase === 'avanza' || R.passoLezione(s)?.leggi) { if (R.passoLezione(s)?.leggi) R.avantiLezione(s); else R.seguiLezione(s, R.avanza(s)); }
  s.energia = 999; for (const e of s.eroi) e.pv = 1;
  assert.equal(await y.aspetta(), null);
  assert.equal(await x.p.consiglia.call(Object.assign(x.p, { auto: false, pannello: {} })), undefined, 'senza Guida non si rompe');
});
test('chi ha finito la zona o fatto la lezione non li vede', async () => {
  for (const id of ['pericolo', 'ulti', 'marchiato', 'sbilanciato', 'puntiPersi']) {
    const x = prepara(id, { consigliVisti: tranne(id) });
    x.p.progressi.completate.cripta = 1;
    assert.equal(await x.aspetta(), null, id + ': sono di base');
    const y = prepara(id, { consigliVisti: tranne(id), lezioni: [VOCI_CONSIGLI.find(v => v.id === id).lezione] });
    assert.equal(await y.aspetta(), null, id + ': lezione fatta');
  }
});
test('la riga sulla lezione c\'è solo se è aperta', async () => {
  const x = prepara('puntiPersi', { consigliVisti: tranne('puntiPersi') }), y = prepara('carica', { consigliVisti: tranne('carica') });
  await x.aspetta(); await y.aspetta();
  assert.equal(x.g.voce.coda, TESTI.it.grafica.consigli.lezione); assert.equal(y.g.voce.coda, '');
  assert.equal(Consigli.aperta(x.p, 'nonEsiste'), false);
});
test('chi esce con il foglio aperto non resta fermo, e lo scontro di prima non va avanti', async () => {
  const x = prepara('ulti'), { p, g } = x;
  await x.aspetta();
  p.ferma();
  await new Promise(f => setImmediate(f));
  assert.ok(!g.attende && !g.consiglio && !p.occupato);
});
test('i due pulsanti: controller e tastiera', async () => {
  const x = prepara('ulti'), { p, g } = x, C = Object.assign(Object.create(Controller), { partita: p, cambiaModo() {} }), attimo = () => new Promise(f => setImmediate(f));
  Object.assign(p.stanza, { pannello: p.pannello, introduzione: {} });
  await x.aspetta();
  assert.equal(C.dove(), 'guida');
  C.premi('conferma');
  assert.ok(g.attende, 'appena comparso non si chiude per sbaglio');
  g.da = -9999;
  C.premi('sinistra'); assert.equal(g.scelto, 0);
  C.premi('destra'); C.premi('destra'); assert.equal(g.scelto, 1);
  C.premi('sinistra'); C.premi('conferma');
  await attimo();
  assert.ok(!g.attende && Consigli.accesi);
  for (const via of [() => { C.premi('destra'); C.premi('conferma'); }, () => g.premi(g.tasti.find(t => t.tasto === 'N'))]) {
    Consigli.accendi(true);
    const y = prepara('ulti');
    C.partita = y.p; Object.assign(y.p.stanza, { pannello: y.p.pannello, introduzione: {} });
    await y.aspetta();
    y.g.da = -9999;
    if (via.toString().includes('g.premi')) y.g.premi(y.g.tasti.find(t => t.tasto === 'N')); else via();
    await attimo();
    assert.ok(!y.g.attende && !Consigli.accesi);
  }
});
test('inDue: scatta anche a metà energia, se la mossa si può lanciare, e dice quanta ne chiede a testa', async () => {
  const id = 'santuario', prima = D.ulti[id].quota, [zona, squadra] = SITUAZIONI.inDue;
  try {
    for (const quota of [0.5, undefined]) for (const manca of [1, 0]) {
      D.ulti[id].quota = quota;
      const { q, s } = comincia(zona, squadra), due = [D.ulti[id].di, D.ulti[id].con].map(x => s.eroi.find(e => e.id === x)), { serveUno, serveDue } = R.valoriUlti(s, id);
      due.forEach((e, i) => { e.energia = [serveUno, serveDue][i] - manca; });
      const x = gioca(q, s, { consigliVisti: tranne('inDue') });
      assert.equal(await x.aspetta(), manca ? null : 'inDue', `quota ${quota}, manca ${manca}`);
      if (!manca) for (const n of [serveUno, serveDue]) assert.match(x.g.consiglio.testo, new RegExp(`\\b${n}\\b`));
    }
  } finally { if (prima === undefined) delete D.ulti[id].quota; else D.ulti[id].quota = prima; }
});
test('annulla va avanti e non li spegne; dalla pausa si spengono e il foglio si toglie', async () => {
  const x = prepara('ulti'), { p, g } = x, C = Object.assign(Object.create(Controller), { partita: p, cambiaModo() {} });
  Object.assign(p.stanza, { pannello: p.pannello, introduzione: {} });
  await x.aspetta();
  g.da = -9999; g.scelto = 1;
  C.premi('annulla');
  assert.ok(!g.attende && Consigli.accesi);
  const y = prepara('ulti');
  await y.aspetta();
  y.p.cambiaConsigli();
  assert.ok(!Consigli.accesi && !y.g.attende);
  y.p.cambiaConsigli();
  assert.ok(Consigli.accesi);
});
test('si ritrovano nel salvataggio, e nella partita nuova si ricomincia', () => {
  const { p } = prepara('ulti', { consigliVisti: ['ulti', 'pagina.albero'] });
  p.vesti = () => {};
  const letto = JSON.parse(p.testoSalvataggio());
  assert.deepEqual(letto.consigli, ['ulti', 'pagina.albero']);
  assert.deepEqual(Consigli.letti(['ulti', 'inventato', 3, 'pagina.albero', 'ulti']), ['ulti', 'pagina.albero']);
  for (const x of [null, undefined, 3, 'ulti', {}]) assert.deepEqual(Consigli.letti(x), []);
  const vero = R.leggiSalvataggio(p.testoSalvataggio());
  p.applica(vero);
  assert.deepEqual(p.consigliVisti, ['ulti', 'pagina.albero']);
  p.applica({ ...vero, altro: {} });          // uno di prima
  assert.deepEqual(p.consigliVisti, []);
  p.consigliVisti = ['ulti'];
  Object.assign(p, { autosave: { scollega() {} }, borgo: { ricomincia() {} } });
  p.nuova();
  assert.deepEqual(p.consigliVisti, []);
});
test('le pagine: una volta sola, e solo quelle che non si spiegano da sole', () => {
  const { p } = prepara('ulti'), { spiegazione } = p.schermate;
  p.consigliaPagina('fabbro', spiegazione); assert.equal(spiegazione.aperte, undefined);
  p.consigliaPagina('albero', spiegazione); p.consigliaPagina('albero', spiegazione);
  assert.equal(spiegazione.aperte.length, 1); assert.ok(spiegazione.aperte[0][2].testo.length > 100);
  Consigli.accendi(false);
  p.consigliaPagina('squadraTorre', spiegazione);
  assert.equal(spiegazione.aperte.length, 1);
});
