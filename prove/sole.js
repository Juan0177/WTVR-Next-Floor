// Prove delle ulti in solitaria: quelle di John o di Jane quando è in squadra senza l'altro. node --test prove/sole.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false });
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, U = DATI.ulti, STORIA = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, detto = '') => assert.ok(Math.abs(a - b) <= 2, `${detto} ${a} contro ${b}`);
const SOLE = { lui: ['fiancoVuoto', 'ancoraInPiedi', 'chiResta'], lei: ['frecciaPerDue', 'unaDopoLaltra', 'fiatoSospeso'] }, chiFa = id => U[id].di;

function progressi({ vinta = true, nodi = [] } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: [...STORIA], nodi });
  p.stampede.vinte = vinta ? 1 : 0;
  return p;
}
// Uno scontro con un protagonista solo e i nemici fermi
function scontro(ulti, { quanti = 3, chi = ['chierica'], nodi = [], buff = [] } = {}) {
  const p = progressi({ nodi }), di = chiFa(ulti);
  assert.ok(R.scegliPropria(p, di, ulti));
  const s = R.nuovaRun(7, p, false, 'cripta', 0, null, [di, ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 1, mira: di, turni: 0, attesa: 300 }));
  for (const e of s.eroi) Object.assign(e, { eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200, energia: e.energiaMassima });
  Object.assign(s, { punti: 1, fase: 'azione', attore: s.eroi[1]?.id ?? di, nodi, buff });
  return { s, n: s.nemici[0], io: s.eroi.find(e => e.id === di) };
}
const lancia = (s, id, b) => { const ev = R.lanciaUlti(s, id, b?.id ?? null); assert.ok(ev, `${id}: ${R.bloccoUlti(s, id)}`); return ev; };
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && (!id || e.id === id)).reduce((t, e) => t + e.valore, 0);

test('tre a testa, con i testi nelle due lingue', () => {
  for (const id in SOLE) assert.deepEqual(R.ultiSole(id), SOLE[id]);
  for (const T of Object.values(TESTI)) for (const id of Object.values(SOLE).flat()) assert.ok(T.ulti[id].nome && T.ulti[id].testo, id);
});
test('si aprono vincendo la prima Stampede, tutte insieme, e se ne sceglie una', () => {
  const prima = progressi({ vinta: false }), p = progressi();
  for (const id in SOLE) {
    assert.deepEqual(R.ultiAperteDi(prima, id), []);
    assert.equal(R.scegliPropria(prima, id, SOLE[id][1]), false);
    assert.deepEqual(R.ultiAperteDi(p, id), SOLE[id]);
    assert.equal(R.solaDi(p, id), SOLE[id][0], 'senza scegliere è la prima');
    assert.ok(R.scegliPropria(p, id, SOLE[id][2]));
    assert.equal(R.solaDi(p, id), SOLE[id][2]);
    assert.equal(R.propriaDi(p, id), '');
  }
  assert.equal(R.scegliPropria(p, 'lui', 'fiatoSospeso'), false, 'non quella dell\'altra');
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p)).progressi, p, 'la scelta si salva');
});
test('con tutti e due in squadra non ci sono, e la ulti insieme resta com\'era', () => {
  const p = progressi(), s = R.nuovaRun(3, p);
  for (const e of s.eroi.filter(e => e.id in SOLE)) assert.deepEqual([e.ulti, e.energiaMassima], ['', 0]);
  Object.assign(s, { fase: 'azione', attore: 'lui', energia: 1000 });
  for (const id of Object.values(SOLE).flat()) assert.ok(R.bloccoUlti(s, id), id);
  assert.equal(R.solitario(s), null);
});
test('da soli prima della Stampede non cambia niente', () => {
  const s = R.nuovaRun(3, progressi({ vinta: false }), false, 'cripta', 0, null, ['lui', 'chierica']);
  assert.equal(s.eroi[0].ulti, '');
  assert.equal(R.solitario(s), null);
});
test('Il fianco vuoto colpisce e marchia tutti', () => {
  const { s, io } = scontro('fiancoVuoto'), ev = lancia(s, 'fiancoVuoto');
  for (const n of s.nemici) { vicino(danni(ev, n.id), 100 * U.fiancoVuoto.molt); assert.ok(n.marchiato > 0); }
  assert.equal(io.energia, 0);
});
test('Ancora in piedi cresce con la vita che gli manca, e la descrizione dice quanto', () => {
  const con = pv => { const { s, n, io } = scontro('ancoraInPiedi'); io.pv = pv; return danni(lancia(s, 'ancoraInPiedi', n), 'p0'); }, { molt, ferito } = U.ancoraInPiedi;
  vicino(con(1000), 100 * molt); vicino(con(500), 100 * (molt + ferito / 2));
  const { s } = scontro('ancoraInPiedi'), v = R.valoriUlti(s, 'ancoraInPiedi');
  vicino(v.danno, 100 * molt); vicino(v.pieno, 100 * (molt + ferito));
});
test('Chi resta dà uno scudo a tutti e attira i colpi singoli', () => {
  const { s, io } = scontro('chiResta');
  lancia(s, 'chiResta');
  for (const e of s.eroi) assert.ok(e.scudo >= 1000 * U.chiResta.scudoParte, e.id);
  assert.equal(io.attira, U.chiResta.attira);
  io.energia = io.energiaMassima;
  assert.equal(R.bloccoUlti(s, 'chiResta'), 'attivo');
  const n = s.nemici[0]; n.mira = 'chierica';
  for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500;
  n.attesa = 1; s.fase = 'avanza'; s.attore = null;
  const ev = R.avanza(s);
  assert.ok(danni(ev, 'lui') > 0 || ev.some(e => e.tipo === 'danno' && e.id === 'lui'), 'colpisce lui');
  assert.equal(io.attira, U.chiResta.attira - 1);
});
test('Chi resta e un nemico che carica: la previsione sa chi prenderà il colpo', () => {
  const carica = a => DATI.azioniNemici[a]?.tipo === 'carica', caricano = Object.keys(DATI.nemici).filter(id => DATI.nemici[id].schema?.some(carica));
  assert.ok(caricano.length);
  for (const tipo of caricano) {
    const { s, io } = scontro('chiResta', { quanti: 1 });
    io.attira = 3;
    Object.assign(s.nemici[0], { tipo, turni: DATI.nemici[tipo].schema.findIndex(carica), attesa: 1 });
    assert.equal(R.previsioni(s).p0.bersaglio, 'lui', tipo);
  }
});
test('anche senza un healer in squadra', () => {
  for (const id of Object.values(SOLE).flat()) for (const chi of [[], ['pietra', 'gladiatrice']]) {
    const { s, n, io } = scontro(id, { chi });
    lancia(s, id, U[id].bersaglio === 'nemico' ? n : null);
    if (id === 'chiResta') assert.equal(io.scudo, 1000 * U.chiResta.scudoParte);
  }
});
test('Una freccia per due fa il doppio su un marchiato e consuma il marchio', () => {
  const con = marchiato => { const { s, n } = scontro('frecciaPerDue'); n.marchiato = marchiato; const previsto = R.dannoPrevisto(s, 'frecciaPerDue', n), d = danni(lancia(s, 'frecciaPerDue', n), 'p0'); vicino(d, previsto); assert.equal(n.marchiato, Math.max(0, marchiato - 1)); return d; };
  vicino(con(1), con(0) * U.frecciaPerDue.suMarchiati);
});
test('Una dopo l\'altra continua finché ne cade uno, sul più debole, e si ferma al massimo', () => {
  let { s, n } = scontro('unaDopoLaltra', { quanti: 3 });
  assert.equal(lancia(s, 'unaDopoLaltra', n).filter(e => e.tipo === 'danno').length, 1, 'nessuno cade: una freccia');
  ({ s, n } = scontro('unaDopoLaltra', { quanti: 3 }));
  s.nemici[0].pv = s.nemici[2].pv = 5;
  const ev = lancia(s, 'unaDopoLaltra', n);
  assert.deepEqual(ev.filter(e => e.tipo === 'danno').map(e => e.id), ['p0', 'p2', 'p1']);
  ({ s, n } = scontro('unaDopoLaltra', { quanti: 7 }));
  for (const x of s.nemici) x.pv = 5;
  assert.equal(lancia(s, 'unaDopoLaltra', n).filter(e => e.tipo === 'danno').length, 1 + U.unaDopoLaltra.prosegue);
});
test('Una dopo l\'altra continua anche quando finisce una barra di vita', () => {
  const { s, n } = scontro('unaDopoLaltra', { quanti: 1 });
  Object.assign(n, { tipo: 'secchio', barra: 1, pv: 5 });
  const ev = lancia(s, 'unaDopoLaltra', n);
  assert.ok(ev.filter(e => e.tipo === 'danno').length > 1);
  assert.equal(n.barra, 2);
});
test('Fiato sospeso: tocca subito a lei, con critico sicuro e punti in più', () => {
  const { s, io } = scontro('fiatoSospeso');
  lancia(s, 'fiatoSospeso');
  assert.deepEqual([io.attesa, io.certo, s.punti], [0, 1 + U.fiatoSospeso.forte, 1 + U.fiatoSospeso.punti]);
});
test('Fiato sospeso: il colpo dopo fa più danni, e solo quello', () => {
  const [skill] = DATI.personaggi.lei.skill, colpo = certo => {
    const { s, n, io } = scontro('fiatoSospeso');
    Object.assign(s, { attore: 'lei' }); io.certo = certo;
    const ev = R.esegui(s, skill, n.id);
    assert.equal(io.certo, 0);
    return danni(ev, n.id);
  };
  vicino(colpo(1 + U.fiatoSospeso.forte), colpo(1) * (1 + U.fiatoSospeso.forte));
});
test('si carica da sola come quella dei compagni, e ciò che dà energia ai due va a chi è rimasto', () => {
  const { s, n, io } = scontro('ancoraInPiedi', { buff: ['ultiEco'] }), P = DATI.generali.energiaPropria;
  io.energia = 0; s.attore = 'lui';
  R.esegui(s, 'fendente', n.id);
  assert.equal(io.energia, P.base + io.energiaBase);
  assert.equal(s.energia, 0);
  const x = scontro('ancoraInPiedi', { buff: ['ultiEco'] });
  x.n.pv = 5;
  lancia(x.s, 'ancoraInPiedi', x.n);
  assert.equal(x.io.energia, DATI.buff.ultiEco.energia, 'Eco vale anche qui');
});
test('i nodi della ulti di John e Jane valgono anche da soli', () => {
  const { s } = scontro('fiancoVuoto', { nodi: ['ultiFuoco', 'ultiCritica', 'ultiForte'] }), ev = lancia(s, 'fiancoVuoto');
  assert.ok(ev.some(e => e.tipo === 'bigBang'));
  assert.ok(ev.filter(e => e.tipo === 'danno').some(e => e.critico));
  assert.ok(s.nemici.every(n => n.fuoco > 0 && n.esposto > 0));
});
test('una partita a metà si salva e si riprende', () => {
  const p = progressi();
  R.scegliPropria(p, 'lui', 'chiResta');
  assert.deepEqual(R.runSola(p, 'lui').eroi.filter(e => e.id in SOLE).map(e => [e.id, e.ulti]), [['lui', 'chiResta']]);
  assert.equal(R.runSola(p, 'lei').eroi.some(e => e.id === 'lui'), false);
});
test('il gear per queste ulti si vende solo quando si aprono, e fa effetto solo da soli', () => {
  const p = progressi({ vinta: false }), suoi = id => R.inBottega(p, id).filter(g => U[D.gear[g].ulti]?.sola);
  assert.deepEqual([suoi('lui'), suoi('lei')], [[], []]);
  p.stampede.vinte = 1;
  assert.deepEqual([suoi('lui').length, suoi('lei').length], [3, 3]);
  assert.equal(R.serveAdesso(p, 'lamaPostoVuoto'), false, 'con tutti e due in squadra non serve');
});
test('Auto le usa tutte e sei', () => {
  for (const id of Object.values(SOLE).flat()) {
    const p = progressi({ nodi: Object.keys(DATI.nodi) }), di = chiFa(id);
    R.scegliPropria(p, di, id);
    let usate = 0;
    for (let seme = 1; seme <= 12 && !usate; seme++) {
      const s = R.nuovaRun(seme, p, false, 'cripta', 0, null, [di, 'chierica', 'pietra']);
      for (const e of s.eroi) Object.assign(e, { pv: 9000, pvMax: 9000 });
      for (const n of s.nemici) Object.assign(n, { pv: n.pv * 30, pvMax: n.pvMax * 30 });
      for (let i = 0; i < 600 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
        const u = s.fase !== 'parata' && R.ultiAutomatica(s);
        if (u) { usate += u.ulti === id; assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
        if (s.fase === 'avanza') R.avanza(s); else { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio)); }
      }
    }
    assert.ok(usate, id);
  }
});
