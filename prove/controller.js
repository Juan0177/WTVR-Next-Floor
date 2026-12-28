// Il controller: tasti da cambiare senza perderne nessuno, cursore che va dove ci si aspetta: node --test prove/controller.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const ASPETTO = require('../grafica/aspetto.js'), memoria = new Map();
const localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: k => memoria.delete(k) };
const nuovo = () => new Function('ASPETTO', 'TESTI', 'Phaser', 'localStorage', leggi('controller.js') + '; return { Tasti, Controller };')(ASPETTO, TESTI, { Scene: class {} }, localStorage);
const interi = t => { const usati = Object.values(t); assert.deepEqual(Object.keys(t).sort(), Object.keys(ASPETTO.controller.predefiniti).sort()); assert.equal(new Set(usati).size, usati.length, 'due azioni sullo stesso tasto'); };

test('i tasti di partenza sono tutti diversi, per ogni marca', () => { const { Tasti } = nuovo(); for (const m of ['xbox', 'playstation', 'nintendo']) interi(Tasti.predefiniti(m)); });
test('un tasto già occupato si scambia, e la scelta resta dopo aver chiuso la pagina', () => {
  memoria.clear();
  const { Tasti } = nuovo();
  Tasti.assegna('conferma', 1);
  assert.equal(Tasti.tutti.conferma, 1); assert.equal(Tasti.tutti.annulla, 0);
  Tasti.assegna('auto', 10);                  // libero: non tocca gli altri
  Tasti.assegna('auto', 10);                  // due volte lo stesso
  assert.equal(Tasti.tutti.auto, 10); interi(Tasti.tutti);
  const dopo = nuovo().Tasti;
  dopo.carica();
  assert.deepEqual(dopo.tutti, Tasti.tutti);
  dopo.ripristina();
  assert.equal(dopo.tutti.conferma, 0); assert.equal(memoria.size, 0);
});
test('una scelta salvata male o a metà non lascia azioni senza tasto', () => {
  for (const scritto of ['{', 'null', '3', '[]', '{}', '{"xbox":3}', ...['{"conferma":1}', '{"conferma":1,"annulla":1}', '{"conferma":16,"menu":-1}', '{"conferma":"x","ulti":0}', '{"conferma":9,"annulla":8,"inventata":2}'].map(x => `{"xbox":${x}}`)]) {
    memoria.set('wtvr-next-floor-grafica-controller', scritto);
    const { Tasti } = nuovo();
    Tasti.carica();
    interi(Tasti.tutti);
  }
  memoria.clear();
});
test('ogni marca ha i suoi tasti, e un pulsante che non c\'è non toglie la conferma', () => {
  memoria.clear();
  const { Tasti } = nuovo();
  Tasti.assegna('conferma', 20);              // un pulsante in più, che altri controller non hanno
  Tasti.pulsanti = 24; assert.equal(Tasti.tutti.conferma, 20);
  Tasti.pulsanti = 17; assert.equal(Tasti.tutti.conferma, 0);
  Tasti.marca = 'nintendo'; assert.equal(Tasti.cambiati, false); assert.equal(Tasti.tutti.conferma, 1);
});
test('la marca si riconosce dal nome', () => {
  const { Tasti } = nuovo();
  for (const [id, marca] of [['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'xbox'], ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'], ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'playstation'], ['DualSense Wireless Controller', 'playstation'], ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'nintendo'], ['Generic USB Joystick', 'xbox']]) assert.equal(Tasti.marcaDi(id), marca, id);
});
test('ogni azione e ogni tasto hanno un nome, in tutte le lingue', () => {
  for (const lingua of Object.keys(TESTI)) {
    const { Tasti, Controller } = nuovo(), t = TESTI[lingua].grafica.controller;
    Controller.partita = { lingua, t: (k, v) => traduci(lingua, k, v) };
    assert.deepEqual(Object.keys(t.azioni), Tasti.AZIONI);
    for (Tasti.marca of ['xbox', 'playstation', 'nintendo']) { const nomi = [...Array(16).keys(), 20].map(n => Controller.nomeTasto(n)); assert.ok(nomi.every(n => n && !/undefined|\{/.test(n))); assert.equal(new Set(nomi).size, nomi.length, `${lingua}: due tasti con lo stesso nome`); }
  }
});
test('il cursore va al vicino allineato, poi a quello di sbieco, e non torna indietro', () => {
  const { Tasti } = nuovo(), q = (n, x, y, l = 90, a = 40) => ({ n, x, y, l, a }), griglia = [q('a', 0, 0), q('b', 100, 0), q('c', 0, 50), q('d', 100, 50), q('largo', 40, 120, 120)];
  const va = (da, verso) => { const v = griglia.find(x => x.n === da); return Tasti.vicino(v, griglia.filter(x => x !== v), verso)?.n ?? null; };
  assert.deepEqual(['destra', 'giu', 'su', 'sinistra'].map(v => va('a', v)), ['b', 'c', null, null]);
  assert.equal(va('d', 'giu'), 'largo'); assert.equal(va('c', 'giu'), 'largo'); assert.equal(va('d', 'sinistra'), 'c');
  assert.ok(['c', 'd'].includes(va('largo', 'su')));
  assert.equal(Tasti.vicino(q('x', 300, 200), [q('y', 0, 0)], 'su', true), null);
});
