// Il morale che crolla quando qualcuno cade: node --test prove/morale.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), G = DATI.generali, M = G.morale;

function scontro({ buff = [], ulti } = {}) {
  const p = R.nuoviProgressi();
  p.vinti.re = p.gear.zannaRe = p.completate.cripta = 1;
  assert.ok(R.accogli(p, 'chierica'));
  p.vinti.colosso = p.gear.piastra = p.completate.fucina = 1;
  assert.ok(R.accogli(p, 'pietra'));
  const s = R.nuovaRun(1, p), [lui, lei, chierica, pietra] = s.eroi, [n] = s.nemici;
  Object.assign(s, { buff, punti: 3, nemici: [n], ...(ulti && { ulti }) });
  Object.assign(n, { tipo: 'scheletro', pv: 50000, pvMax: 50000, attacco: 1, attesa: 5000 });
  for (const e of s.eroi) Object.assign(e, { attesa: 90, copertura: 0, guardia: 0 });
  return { s, n, lui, lei, chierica, pietra };
}
const tocca = (s, chi) => Object.assign(s, { fase: 'azione', attore: chi });
const usa = (s, chi, skill, b = s.nemici[0].id) => { tocca(s, chi); s.punti = 3; const ev = R.esegui(s, skill, b); assert.ok(ev, skill); return ev; };
// Il nemico fa cadere chi vuole con un colpo solo, e nessun altro si fa male
function cade({ s, n }, chi) {
  Object.assign(n, { attacco: 1000, mira: chi, attesa: 0, turni: 0 });
  Object.assign(s, { fase: 'avanza', attore: null });
  const ev = R.avanza(s);
  assert.equal(s.eroi.find(e => e.id === chi).pv, 0);
  Object.assign(n, { attacco: 1, attesa: 5000 });
  return ev;
}
const morali = s => s.eroi.map(e => e.sconforto);

test('quando uno cade gli altri perdono morale, e lo si dice una volta sola', () => {
  const x = scontro(), ev = cade(x, 'pietra').filter(e => e.tipo === 'sconforto');
  assert.deepEqual(morali(x.s), [M.turni, M.turni, M.turni, 0]);
  assert.deepEqual(ev.map(e => [e.id, e.ultimo]), [['lui', false], ['lei', false], ['chierica', true]]);
});
test('se ne cadono altri i turni si sommano, ma non superano mai il massimo', () => {
  const x = scontro();
  cade(x, 'pietra'); cade(x, 'chierica');
  assert.deepEqual(morali(x.s), [M.massimo, M.massimo, 0, 0]);
  assert.ok(M.massimo <= 3, 'al massimo 3 turni: lo ha deciso Juan');
});
test('chi è giù di morale fa meno danni con ogni suo colpo, e passa dopo i suoi turni', () => {
  const x = scontro(), { s, n } = x, colpo = (chi, skill) => { const prima = n.pv; Object.assign(n, { marchiato: 0, sbilanciato: 0 }); s.intesa = 0; usa(s, chi, skill); return prima - n.pv; };
  const pieno = { lui: colpo('lui', 'fendente'), lei: colpo('lei', 'freccia') };
  cade(x, 'pietra');
  tocca(s, 'lui');
  assert.equal(R.dannoPrevisto(s, 'fendente', n), Math.round(pieno.lui * (1 - M.danno)), 'il pulsante dice già il danno ridotto');
  for (let i = M.turni; i > 0; i--) { assert.equal(s.eroi[0].sconforto, i); assert.equal(colpo('lui', 'fendente'), Math.round(pieno.lui * (1 - M.danno))); }
  assert.equal(colpo('lui', 'fendente'), pieno.lui);
  assert.equal(s.eroi[1].sconforto, M.turni, 'ognuno conta i suoi turni');
  assert.equal(colpo('lei', 'freccia'), Math.round(pieno.lei * (1 - M.danno)));
});
test('anche la ulti insieme, i colpi fuori turno e le risposte sono più deboli', () => {
  const x = scontro(), { s, n, lui, lei } = x;
  s.energia = DATI.ulti.fuocoIncrociato.energia; n.marchiato = 1; s.fase = 'azione'; s.attore = 'lui';
  const pieno = R.dannoPrevisto(s, 'fuocoIncrociato', n);
  lui.sconforto = 1;
  const mezzo = R.dannoPrevisto(s, 'fuocoIncrociato', n);
  lei.sconforto = 1;
  assert.equal(R.dannoPrevisto(s, 'fuocoIncrociato', n), Math.round(pieno * (1 - M.danno)));
  assert.ok(mezzo < pieno && mezzo > R.dannoPrevisto(s, 'fuocoIncrociato', n), 'pesa la parte di chi è giù');
  const risposta = giu => { const y = scontro(); Object.assign(y.lei, { copertura: 1, sconforto: giu }); Object.assign(y.n, { mira: 'lui', attesa: 0, turni: 0 }); Object.assign(y.s, { fase: 'avanza', attore: null }); R.avanza(y.s); return 50000 - y.n.pv; };
  assert.ok(risposta(0) > 0);
  assert.ok(Math.abs(risposta(1) - risposta(0) * (1 - M.danno)) <= 1);
});
test('Alba che rialza qualcuno riporta su il morale di tutti, ma solo se rialza', () => {
  const x = scontro(), { s, chierica } = x, alba = () => { chierica.energia = DATI.ulti.alba.energia; tocca(s, 'chierica'); return R.lanciaUlti(s, 'alba'); };
  cade(x, 'pietra');
  const ev = alba().filter(e => e.tipo === 'sconforto');
  assert.deepEqual(morali(s), [0, 0, 0, 0]);
  assert.equal(ev.filter(e => e.ultimo).length, 1);
  cade(x, 'pietra'); alba();
  assert.deepEqual(morali(s), [M.turni, M.turni, M.turni, 0], 'la seconda volta resta a terra, e il morale pure');
});
test('chi resta in piedi con Non oggi non fa calare il morale, e a fine piano passa', () => {
  const x = scontro({ buff: ['secondaVita'] });
  Object.assign(x.n, { attacco: 1000, mira: 'pietra', attesa: 0, turni: 0 });
  Object.assign(x.s, { fase: 'avanza', attore: null });
  R.avanza(x.s);
  assert.ok(x.pietra.pv > 0);
  assert.deepEqual(morali(x.s), [0, 0, 0, 0]);
  cade(x, 'pietra');
  x.n.pv = 1; usa(x.s, 'lui', 'fendente');
  assert.equal(x.s.fase, 'buff');
  assert.deepEqual(morali(x.s), [0, 0, 0, 0]);
});
test('una run salvata prima del morale riprende', () => {
  const p = R.nuoviProgressi(), s = R.iniziaRun(p, 3, false), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  primaDeiLivelli(DATI, v).versione = 28;
  for (const e of v.run.eroi) delete e.sconforto;
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(letto.convertito);
  assert.deepEqual(letto.run, s);
});
