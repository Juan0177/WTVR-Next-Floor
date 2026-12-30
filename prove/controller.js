// Il controller: tasti da cambiare senza perderne nessuno, cursore che va dove ci si aspetta: node --test prove/controller.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
new Function('TESTI', leggi('testi.js'))(TESTI);
const ASPETTO = require('../grafica/aspetto.js'), memoria = new Map();
const localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: k => memoria.delete(k) };
const nuovo = () => new Function('ASPETTO', 'TESTI', 'Phaser', 'localStorage', leggi('controller.js') + leggi('suggerimenti.js') + '; return { Tasti, Controller, Suggerimenti };')(ASPETTO, TESTI, { Scene: class {} }, localStorage);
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
test('accanto ai pulsanti c\'è il tasto di ciò che si sta usando, anche se è stato cambiato', () => {
  memoria.clear();
  for (const lingua of Object.keys(TESTI)) {
    const { Tasti, Controller, Suggerimenti } = nuovo();
    Controller.partita = { lingua, t: (k, v) => traduci(lingua, k, v) };
    Controller.modo = 'tasti';
    for (const [pad, tasto] of Object.values(Suggerimenti.PULSANTI)) { assert.ok(!pad || Tasti.AZIONI.includes(pad), pad); if (tasto) assert.ok(Suggerimenti.quale(pad, tasto).nome.length <= 6); }
    assert.equal(Suggerimenti.quale('conferma', 'conferma').nome, TESTI[lingua].grafica.controller.tastiera.conferma);
    Controller.modo = 'pad';
    assert.deepEqual(Suggerimenti.quale('annulla', 'Esc'), { nome: 'B' });
    assert.equal(Suggerimenti.quale(null, '1'), null);
    Tasti.assegna('annulla', 4);
    assert.deepEqual(Suggerimenti.quale('annulla', 'Esc'), { nome: 'LB' });
    Tasti.marca = 'playstation';
    assert.equal(Suggerimenti.quale('conferma').segno.length, 9);
    for (const segno of Object.values(ASPETTO.controller.segni.playstation)) assert.ok(segno.length === 9 && segno.every(r => r.length === 9));
    Tasti.marca = 'nintendo';
    assert.deepEqual(Suggerimenti.quale('conferma'), { nome: 'A' });
    memoria.clear();
  }
});
test('nello scontro ogni lettera della tastiera fa una cosa sola, e M resta alla musica', () => {
  const { mosse, ulti, azioni } = ASPETTO.controller.tastiera, usati = [...mosse, ...ulti, ...Object.keys(azioni), 'm'];
  assert.equal(new Set(usati).size, usati.length);
  for (const a of Object.values(azioni)) assert.ok(a in ASPETTO.controller.predefiniti, a);
});
test('nella scheda di un personaggio il cursore non finisce su Indietro, e i grilletti cambiano parte', () => {
  const { Controller } = nuovo(), v = (foglio, t) => ({ foglio, t, visibile: true }), indietro = v('cornice', { bottone: true }), chiusa = v('cornice', { aperta: false }), aperta = v('cornice', { aperta: true });
  assert.equal(Controller.iniziale([indietro, chiusa, aperta]), aperta);
  assert.equal(Controller.iniziale([indietro, chiusa]), indietro);
  const passi = [];
  Controller.partita = { schermate: { luogo: 'eroi', spiegazione: { aperta: null }, passaParte: n => passi.push(n) } };
  Controller.pagina('auto'); Controller.pagina('veloce');
  assert.deepEqual(passi, [1, -1]);
});
// La pagina Controller vera, sopra a un foglio che segna le scritte. Su PC il modo è "tasti" anche solo muovendo il mouse: i nomi devono restare quelli del controller
test('nella pagina Controller ogni azione ha il nome del suo tasto, con il dito, con mouse e tastiera e con il controller', () => {
  memoria.clear();
  const { schermata, Controller: finto, dentro } = require('./schermata');
  for (const [largo, alto] of [[640, 360], [1276, 636], [360, 640], [412, 747]]) for (const lingua of Object.keys(TESTI)) for (const marca of ['xbox', 'playstation', 'nintendo']) for (const modo of [null, 'tasti', 'pad']) {
    const { Tasti, Controller } = nuovo(), S = schermata(lingua, largo, alto, S => S.controlli(S.corpo, S.partita));
    Tasti.marca = marca;
    Object.assign(Controller, { partita: S.partita, modo, collegato: modo === 'pad' ? marca : null });
    Object.setPrototypeOf(finto, Controller);
    Object.assign(finto, { partita: S.partita, modo, collegato: Controller.collegato, ascolta: null });
    globalThis.Tasti = Tasti;
    S.luogo = 'controlli';
    S.rifai();
    const { scritte, schede } = S.corpo, dove = `${largo}x${alto} ${lingua} ${marca} ${modo}`, tutte = scritte.map(q => q.t).join(' ');
    assert.ok(!/grafica\.|undefined|\{/.test(tutte), `${dove}: ${tutte.match(/\S*(grafica\.|undefined|\{)\S*/)?.[0]}`);
    for (const a of Tasti.AZIONI) assert.ok(tutte.includes(Controller.nomeTasto(Tasti.tutti[a])), `${dove}: ${a}`);
    for (const q of scritte) { const sua = schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); assert.ok(sua ? dentro(q, sua) : q.x >= 0 && q.x + q.l <= largo, `${dove}: "${q.t}" esce`); }
  }
  delete globalThis.Tasti;
  Object.setPrototypeOf(finto, Object.prototype);
});
