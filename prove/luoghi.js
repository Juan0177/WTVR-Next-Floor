// I luoghi della mappa che si apre con M: quali ci sono e dove, dove si è, e la camminata fino a quello scelto. È in grafica/luoghi.js: node --test prove/luoghi.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, Valute, Quest } = require('./schermata'), D = R.dati, ZONE = Object.keys(D.regioni);
const leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8'), PASSO_VALUTE = eval(`(${leggi('valute.js').match(/const PASSO_VALUTE = (\{.*?\});/)[1]})`);

// Un borgo che non si vede, come in segui-quest.js, ma in cui si cammina davvero
const sprite = () => { const o = { visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const comando = { verso: null }, nomi = ['ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Quest', 'Valute', 'PASSO_VALUTE', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', 'document', 'schermoIntero'];
const Phaser = { Scene: class {}, Input: { Keyboard: { KeyCodes: {} } } };
const { Borgo, MAPPE, Luoghi } = new Function(...nomi, ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js', 'carro.js', 'segui-quest.js', 'luoghi.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, Luoghi };')(ASPETTO, DATI, D, R, TESTI, Quest, Valute, PASSO_VALUTE, Phaser, { fai() {}, passo() {}, tocco: f => f() }, comando, finto, finto, { fullscreenEnabled: true, documentElement: {} }, () => {});

const INDIZI = Object.keys(ASPETTO.borgo.indizi), DOPO = ['pista', 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra', ...INDIZI], TUTTE = [...Object.keys(ASPETTO.borgo.scene), ...ASPETTO.borgo.segnate].filter(s => !DOPO.includes(s));
const finite = n => p => { for (const id of ZONE.slice(0, n)) { p.completate[id] = 1; for (const c of Quest.capiDi(id)) { p.vinti[c] = 1; p.bestiario.volte[c] = 1; } } };
function villaggio(n = 0, scene = [], altro = () => {}, nome = 'borgo', dove = 'inizio') {
  const p = Object.assign(Object.create(Partita.prototype), { lingua: 'it', progressi: R.nuoviProgressi(), scene: [...scene], lezioni: [], quest: Quest.nuovo(), stato: null, salva() {}, aperte: [] });
  p.squadra = p.squadraNuova();
  finite(n)(p.progressi); altro(p.progressi, p);
  const b = Object.assign(Object.create(Borgo.prototype), { partita: p, mondo: [], gente: [], gruppo: [], tasti: [], tremano: [], cose: new Map(), dette: {}, bloccato: 0, attivo: true, dialogo: null, schermo: finto, luci: finto, vita: finto, cameras: finto, input: {}, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite, image: sprite, rectangle: sprite, graphics: sprite }, inquadra() {}, disponi() {}, disegnaComandi() {}, disegnaDialogo() {}, scrivi() {}, segnala() {}, segnaMeta() {}, segnaMappina() {}, vaga() {}, async racconta() {}, async passa(cambia) { await 0; cambia(); }, async dice() {} });
  p.schermate = { tasto: null, vai: x => { p.aperte.push(x); if (x === 'villaggio') b.mostra(); else b.nascondi(); }, apriQuest: () => p.aperte.push('quest') };
  p.borgo = b;
  b.arriva(nome, MAPPE[nome].arrivi[dove] ? dove : Object.keys(MAPPE[nome].arrivi)[0]);
  return b;
}
// Passa il tempo finché non ci si ferma, o si apre una pagina. ferma(b, i): per fare qualcosa a metà strada
async function cammina(b, ferma = () => {}, massimo = 4000) {
  for (let i = 0, quieto = 0; i < massimo && quieto < 5; i++) {
    ferma(b, i);
    b.update(i * 50, 50);
    await new Promise(setImmediate);
    quieto = !b.attivo || (b.capo.fermo && !b.strada && !b.destinazione && !b.bloccato) ? quieto + 1 : 0;
    assert.ok(i < massimo - 1, 'non ci si ferma più');
  }
}
const tutti = b => b.areeNote().flatMap(a => b.luoghiDi(a)), ids = b => tutti(b).map(l => l.area + '/' + l.id), GILDA = Object.keys(DATI.gilda.personaggi);
const MOMENTI = [
  ...Array.from({ length: ZONE.length + 1 }, (_, n) => [`${n} zone`, n]), ...Array.from({ length: ZONE.length + 1 }, (_, n) => [`${n} zone, tutte le scene`, n, TUTTE]),
  ['con la gilda', 9, TUTTE, p => { p.gilda = [...GILDA]; }], ['l\'ombra del becchino', 9, [...TUTTE, 'pista', ...INDIZI, 'sepolti'], p => { p.stampede.vinte = 1; p.gilda = [...GILDA]; }], ['il becchino riposa', 11, [...TUTTE, ...DOPO], p => { p.stampede.vinte = 1; p.gilda = [...GILDA]; p.liberato = 'lui'; }],
];

test('ogni luogo ha il suo posto dentro la mappa, e ci si arriva, in ogni momento', () => {
  const visti = new Set();
  for (const [quando, ...come] of MOMENTI) {
    const b = villaggio(...come);
    for (const l of tutti(b)) {
      const { terreno } = b.vistaDi(l.area), caso = `${quando}: ${l.area}/${l.id}`;
      visti.add(l.area + '/' + l.id.split(':')[0]);
      assert.ok(ASPETTO.icone.nomi.includes(l.icona), caso);
      assert.ok(l.x > 0 && l.y > 0 && l.x < terreno[0].length * 16 && l.y < terreno.length * 16, caso);
      assert.equal(new Set(b.luoghiDi(l.area).map(o => o.x + ',' + o.y)).size, b.luoghiDi(l.area).length, `${caso}: due nello stesso punto`);
      const qui = villaggio(come[0], come[1], come[2], l.area, l.area === 'borgo' ? 'inizio' : 'porta');
      qui.destinazione = { area: l.area, id: l.id, tentativi: 0 }; qui.riprende();
      assert.ok(qui.strada, `${caso}: non ci si arriva`);
    }
  }
  assert.deepEqual([...visti].sort(), Luoghi.AREE.flatMap(a => Object.keys(Luoghi.VOCI[a]).map(id => a + '/' + id)).sort(), 'si sono provati tutti');
});
test('un posto non ancora aperto non compare', () => {
  assert.deepEqual(ids(villaggio()), ['borgo/torre', 'borgo/negozio', 'borgo/casa', 'borgo/albero']);
  assert.ok(!ids(villaggio(3)).some(x => x.includes('cimitero')), 'prima di averne parlato con il becchino');
  const b = villaggio(3, ['cimitero']);
  assert.deepEqual(b.areeNote(), ['borgo', 'cimitero', 'miniera', 'vena']);
  assert.ok(ids(b).includes('borgo/cimitero') && !ids(b).includes('cimitero/strega') && !ids(b).includes('cimitero/fossa'));
  const tombe = b.luoghiDi('cimitero').filter(l => l.tomba).map(l => l.tomba);
  assert.ok(tombe.length); for (const id of tombe) assert.ok(b.partita.progressi.vinti[id] > 0, id);
  assert.ok(!tombe.includes('regina'));
});
test('le aree si conoscono anche stando altrove, e in casa si è alla sua porta', () => {
  const p = [6, TUTTE, () => {}];
  assert.deepEqual(villaggio(...p, 'casaStrega').areeNote(), ['borgo', 'cimitero', 'miniera', 'vena']);
  const s = villaggio(...p, 'casaStrega').doveSiete(), strega = villaggio(...p).luoghiDi('cimitero').find(l => l.id === 'strega');
  assert.equal(s.area, 'cimitero'); assert.equal(s.x, strega.x); assert.ok(s.y > strega.y);
  assert.deepEqual(villaggio(...p, 'casa').doveSiete(), { area: 'borgo', x: 21.5 * 16, y: 13 * 16 - 2 });
  const b = villaggio(...p); assert.deepEqual(b.doveSiete(), { area: 'borgo', x: b.capo.px, y: b.capo.py });
});
test('la quest seguita, vista da ogni area', () => {
  const b = villaggio(6, TUTTE);
  b.partita.quest.segue = 'negozio';
  assert.equal(b.metaQuest('borgo').luogo, 'negozio'); assert.equal(b.metaQuest('cimitero').luogo, 'borgo');
  b.partita.quest.segue = 'strega';
  assert.equal(b.metaQuest('borgo').luogo, 'cimitero'); assert.equal(b.metaQuest('cimitero').luogo, 'strega');
  b.partita.quest.segue = false; assert.equal(b.metaQuest('borgo'), null);
  const prima = villaggio(4); prima.partita.quest.segue = 'cimitero';
  assert.equal(prima.metaQuest('borgo').luogo, null, 'è una persona, non un luogo'); assert.ok(prima.metaQuest('borgo').x > 0);
});

test('si cammina fino al luogo scelto e lo si usa, anche passando da un\'area all\'altra o uscendo da una casa', async () => {
  const p = [9, TUTTE, p => { p.gilda = [...GILDA]; }];
  for (const [da, area, id, arrivo, pagina] of [['borgo', 'borgo', 'albero', 'borgo', 'albero'], ['borgo', 'borgo', 'casa', 'casa'], ['casa', 'borgo', 'negozio', 'emporio'], ['casaStrega', 'borgo', 'gilda', 'gilda'], ['gilda', 'cimitero', 'strega', 'casaStrega'], ['cimitero', 'borgo', 'casa', 'casa'], ['borgo', 'cimitero', 'fossa', 'cimitero', 'stampede']]) {
    const b = villaggio(...p, da);
    b.partita.schermate.vai('mappa'); b.vaiAlLuogo(area, id);
    if (pagina === 'stampede') b.allaFossa = () => b.partita.schermate.vai('stampede');
    await cammina(b);
    assert.equal(b.nome, arrivo, `${da} -> ${id}`); assert.equal(b.destinazione, null);
    if (pagina) assert.equal(b.partita.aperte.at(-1), pagina);
  }
});
test('chi passeggia e si mette in mezzo non ferma la camminata', async () => {
  // Uno arriva sulla prossima casella mentre si cammina: ci si gira intorno. L'altro sta per un po' davanti alla porta: si aspetta che si sposti
  const p = [9, TUTTE, p => { p.gilda = [...GILDA]; }], b = villaggio(...p), libera = b.libera; let muro = null;
  b.libera = function (x, y) { return !(muro && muro[0] === x && muro[1] === y) && libera.call(this, x, y); };
  b.vaiAlLuogo('borgo', 'negozio');
  await cammina(b, (b, i) => { if (!muro && i > 5 && b.strada?.passi.length > 2) { const [dx, dy] = { su: [0, -1], giu: [0, 1], sinistra: [-1, 0], destra: [1, 0] }[b.strada.passi[0] || b.capo.verso]; muro = [b.capo.x + dx, b.capo.y + dy]; } });
  assert.ok(muro); assert.equal(b.nome, 'emporio');
  b.arriva('borgo', 'inizio'); await cammina(b); muro = [5, 13];
  b.vaiAlLuogo('borgo', 'negozio');
  await cammina(b, (b, i) => { if (i === 90) muro = null; });
  assert.equal(b.nome, 'emporio');
});
test('una scena che aspettava viene prima, poi si va', async () => {
  const b = villaggio(6, TUTTE);
  let finita = null;
  b.racconta = () => new Promise(fine => { finita = fine; });
  b.vaiAlLuogo('borgo', 'casa');
  await new Promise(setImmediate); b.update(0, 50); assert.ok(!b.strada && b.destinazione);
  finita(); await cammina(b); assert.equal(b.nome, 'casa');
});
test('un luogo che non c\'è, o senza strada, non fa niente', async () => {
  const b = villaggio();
  b.vaiAlLuogo('borgo', 'fabbro'); assert.equal(b.destinazione, null); await cammina(b); assert.equal(b.nome, 'borgo');
  b.vaiAlLuogo('borgo', 'casa'); b.libera = () => false; await cammina(b); assert.equal(b.destinazione, null); assert.equal(b.nome, 'borgo');
});

// Il controller vero, solo per ciò che fa nel borgo
const Vero = new Function('ASPETTO', 'Phaser', leggi('controller.js') + '; return Controller;')(ASPETTO, Phaser);
// I comandi veri di creaComandi, con un ingresso finto
function comandi(b) {
  const suo = {}, tasti = {};
  Object.assign(b, { comandi: { tocca: () => null }, nota: { aperta: null }, premuto: null });
  Object.defineProperties(b, { misure: { value: { croce: [0, 0, 0], a: [0, 0, 0], vista: [0, 0, 640, 360] } }, croceVisibile: { value: false } });
  b.add.zone = () => finto;
  b.input = { addPointer() {}, on: (n, f) => { suo[n] = f; }, keyboard: { addKey: () => ({ isDown: false }), on: (n, f) => { tasti[n] = f; } } };
  b.creaComandi(); b.tasti = [];
  return { dito: (n, p) => suo[n]({ id: 1, x: 300, y: 200, ...p }), tasto: (key, altro) => tasti.keydown({ key, ...altro }) };
}
test('ogni comando ferma la camminata: muoversi, toccare, A', async () => {
  for (const come of ['muove', 'tocca', 'usa', 'controller']) {
    const b = villaggio(6, TUTTE, () => {}, 'cimitero', 'strega'), { dito, tasto } = comandi(b);
    b.vaiAlLuogo('borgo', 'casa');
    await cammina(b, (b, i) => {
      if (i === 12) { assert.ok(b.destinazione && b.strada, come); if (come === 'muove') comando.verso = 'giu'; if (come === 'tocca') dito('pointerdown'); if (come === 'usa') tasto(' '); if (come === 'controller') Vero.nelBorgo('annulla', b); if (come === 'tocca') b.strada = null; }
      if (i === 14) comando.verso = null;
    });
    assert.equal(b.nome, 'cimitero', come); assert.equal(b.destinazione, null, come);
  }
});
test('M apre la mappa, ma non durante una scena o un dialogo, né con altri tasti premuti', () => {
  const b = villaggio(), { tasto } = comandi(b), { aperte } = b.partita;
  b.nascondi = () => {};
  tasto('m'); tasto('M'); assert.deepEqual(aperte.splice(0), ['mappa', 'mappa']);
  tasto('m', { ctrlKey: true }); tasto('m', { repeat: true }); b.bloccato = 1; tasto('m'); b.bloccato = 0; b.dialogo = {}; tasto('m'); b.allaMappa();
  assert.deepEqual(aperte, []);
  b.dialogo = null; Vero.nelBorgo('spiega', b); assert.deepEqual(aperte, ['mappa']);
});
test('0 spegne e riaccende il suono, M non più', () => {
  const ascolti = [], prima = global.addEventListener, vecchio = global.document;
  global.addEventListener = (n, f) => { if (n === 'keydown') ascolti.push(f); }; global.document = { addEventListener() {} };
  const { Suono } = require('../grafica/musica.js'), preme = (key, altro) => { for (const f of ascolti) f({ key, target: { tagName: 'BODY' }, ...altro }); };
  let volte = 0; Suono.commuta = () => { volte++; }; Suono.sveglia = () => {};
  try { Suono.avvia(); preme('m'); preme('0', { ctrlKey: true }); preme('0', { target: { tagName: 'INPUT' } }); assert.equal(volte, 0); preme('0'); assert.equal(volte, 1); } finally { global.addEventListener = prima; global.document = vecchio; }
  for (const l of Object.keys(TESTI)) assert.match(TESTI[l].grafica.suono.tasto, /\b0\b/);
});
