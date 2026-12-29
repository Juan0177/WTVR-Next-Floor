// Le ulti che chiedono un bersaglio, dal tocco sul pulsante al colpo: node --test prove/mira.js
const test = require('node:test'), assert = require('node:assert/strict');
const { Partita, R, TESTI } = require('./schermata');
function scontro(energia = 60, raduno = false) {
  const p = Object.create(Partita.prototype), pr = R.nuoviProgressi();
  for (const m of [pr.completate, pr.vinti]) for (const id in m) m[id] = 1;
  const stato = R.iniziaGilda(pr, 7, 'cripta', ['juan', 'vera', 'marina']);
  stato.eroi[0].energia = energia; stato.fase = 'azione'; stato.attore = 'vera'; stato.punti = 5;
  if (raduno) for (const n of stato.nemici) n.radunato = 1;
  const fatte = [];
  Object.assign(p, { lingua: 'it', progressi: pr, stato, occupato: false, auto: false, scelta: null, anteprima: null, ultiChiesta: null, squadra: p.squadraNuova(), vista: new Map([...stato.eroi, ...stato.nemici].map(u => [u.id, u])),
    pannello: { disegna() {} }, attore: () => null, incassa: ev => ev, riproduci(ev) { if (ev) fatte.push(ev); }, ciclo() {}, detto: null });
  return { p, fatte, nemici: stato.nemici.filter(n => n.pv > 0) };
}

test('la Carica di Juan chiede chi colpire, e parte sul nemico toccato', () => {
  const { p, fatte, nemici } = scontro();
  p.toccaPropria('carica');
  assert.equal(p.scelta, 'carica'); assert.equal(p.staMirando, true); assert.equal(fatte.length, 0);
  assert.deepEqual(p.bersagli(), nemici.map(n => n.id));
  p.toccaNemico(nemici.at(-1).id);
  assert.deepEqual(fatte[0].find(e => e.tipo === 'ulti').bersagli, [nemici.at(-1).id]);
});
test('un secondo tocco la lancia su chi è già indicato, e annulla la lascia perdere', () => {
  const { p, fatte, nemici } = scontro();
  p.toccaPropria('carica');
  const chi = p.indicato();
  assert.ok(nemici.some(n => n.id === chi)); assert.ok(p.detto().includes(p.nome(chi)));
  p.toccaPropria('carica');
  assert.deepEqual(fatte[0].find(e => e.tipo === 'ulti').bersagli, [chi]);
  const altro = scontro();
  altro.p.toccaPropria('carica'); assert.ok(altro.p.daAnnullare); altro.p.annulla();
  assert.equal(altro.p.scelta, null); assert.equal(altro.p.staMirando, false); assert.equal(altro.fatte.length, 0);
});
test('con i nemici radunati prende tutti: il secondo tocco la lancia', () => {
  const { p, fatte, nemici } = scontro(60, true);
  p.toccaPropria('carica');
  assert.equal(p.staMirando, false);
  p.toccaPropria('carica');
  assert.equal(fatte[0].find(e => e.tipo === 'ulti').bersagli.length, nemici.length);
});
test('sotto al minimo dice perché, e non si sceglie', () => {
  const { p } = scontro(39);
  p.toccaPropria('carica');
  assert.equal(p.scelta, null); assert.match(p.detto(), /nergia/);
});
test('mentre si anima qualcosa resta prenotata, e poi chiede il bersaglio', () => {
  const { p } = scontro();
  p.occupato = true;
  p.toccaPropria('carica');
  assert.equal(p.ultiChiesta, 'carica');
  p.occupato = false;
  p.toccaMirata('carica');
  assert.equal(p.ultiChiesta, null);
});
test('ogni motivo per cui una mossa è bloccata ha una spiegazione', () => {
  for (const l of Object.keys(TESTI)) assert.ok(TESTI[l].motivi.riposo, l);
});
