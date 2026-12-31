// Le barre dei volumi: salvataggio, trascinamento, controller. node --test prove/volumi.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { Controller, ASPETTO, TESTI, schermata } = require('./schermata'), memoria = new Map();
global.localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) };
global.addEventListener = () => {};
global.window = {};
global.document = { addEventListener() {} };
global.Musica = { ferma() {} };
const suono = salvato => {
  const file = require.resolve('../grafica/musica.js');
  delete require.cache[file];
  memoria.clear();
  const { Suono } = require(file);
  if (salvato !== undefined) memoria.set(Suono.CHIAVE, typeof salvato === 'string' ? salvato : JSON.stringify(salvato));
  Suono.avvia();
  return global.Suono = Suono;
};
const riletto = S => suono(memoria.get(S.CHIAVE));

test('i volumi restano, e chi aveva scelto uno dei quattro livelli ritrova lo stesso', () => {
  assert.deepEqual(suono().livelli, { musica: 60, effetti: 60 });
  assert.deepEqual(suono({ musica: 1, effetti: 3, muto: false }).livelli, { musica: 30, effetti: 100 });
  assert.deepEqual(suono({ musica: 0, effetti: 2 }).livelli, { musica: 0, effetti: 60 });
  const S = suono();
  S.volume('musica', 35);
  assert.deepEqual(riletto(S).livelli, { musica: 35, effetti: 60 });
  for (const rotto of ['{', 'null', '3', '{"volumi":3}', '{"volumi":{"musica":"x"}}', '{"musica":9}']) assert.deepEqual(suono(rotto).livelli, { musica: 60, effetti: 60 }, rotto);
  assert.deepEqual(suono({ volumi: { musica: 400, effetti: -3 } }).livelli, { musica: 100, effetti: 0 });
});
test('spento tutto, le barre stanno a zero; riacceso tornano dov\'erano', () => {
  const S = suono({ volumi: { musica: 45, effetti: 80 }, muto: false });
  S.commuta(); assert.deepEqual([S.livello('musica'), S.livello('effetti'), riletto(S).muto], [0, 0, true]);
  Suono.commuta(); assert.deepEqual([Suono.livello('musica'), Suono.livello('effetti')], [45, 80]);
});

// Le due barre in una pagina, con le dita e il mouse finti
function pagina(largo = 640, alto = 360) {
  const S = schermata('it', largo, alto, S => S.volumi(S.corpo, S.partita)), ascolta = {}, zona = { setOrigin: () => zona, setInteractive: () => zona, on: (e, f) => { ascolta[e] = f; } };
  const input = { on() {}, pointer1: { id: 1 }, pointer2: { id: 2 } };
  Object.assign(S, { add: { ...S.add, zone: () => zona }, input, scorsa: 0, vaiA() { this.scorsa++; }, nellAlbero: () => false });
  Object.assign(S.taglio, { x: 0, y: 0, width: largo, height: alto });
  S.creaTocchi();
  S.rifai();
  const mouse = { id: 0 }, barre = () => S.corpo.tocchi.filter(t => t.regola);
  const fa = (e, p, x, y) => { Object.assign(p, { x, y, time: 0, wasTouch: p !== mouse, isDown: e !== 'pointerup', event: {} }); ascolta[e](p); if (S.daRifare) { S.daRifare = false; S.rifai(); } };
  const a = (i, v) => { const t = barre()[i], pl = ASPETTO.regolatore.pomello[0]; return [t.x + pl / 2 + (t.l - pl) * v / 100, t.y + t.a / 2]; };
  return { S, barre, fa, a, mouse, dito: input.pointer1, altro: input.pointer2 };
}
global.Effetti = { fai() {}, tocco: f => f() };
const vale = () => [Suono.livello('musica'), Suono.livello('effetti')];

test('con il mouse si clicca e si trascina, e fuori dalla barra ci si ferma agli estremi', () => {
  suono();
  const { fa, a, mouse } = pagina(), [, y] = a(0, 0);
  fa('pointerdown', mouse, ...a(0, 31)); assert.deepEqual(vale(), [30, 60]);
  fa('pointermove', mouse, a(0, 72)[0], y + 80); assert.deepEqual(vale(), [70, 60]);
  fa('pointermove', mouse, 5000, y); assert.deepEqual(vale(), [100, 60]);
  fa('pointermove', mouse, -5000, y); assert.deepEqual(vale(), [0, 60]);
  fa('pointerup', mouse, ...a(0, 15)); assert.deepEqual(vale(), [15, 60]);
  fa('pointerdown', mouse, ...a(1, 90)); fa('pointerup', mouse, ...a(1, 90)); assert.deepEqual(vale(), [15, 90]);
});
test('con il dito di lato si regola, in su e in giù si scorre, e un tocco basta', () => {
  suono();
  const { S, fa, a, dito } = pagina(), [x, y] = a(0, 60);
  fa('pointerdown', dito, x, y); fa('pointermove', dito, x + 1, y - 30); fa('pointermove', dito, x + 60, y - 40); fa('pointerup', dito, x + 60, y - 40);
  assert.deepEqual(vale(), [60, 60]); assert.ok(S.scorsa > 0);
  S.scorsa = 0;
  fa('pointerdown', dito, x, y); fa('pointermove', dito, a(0, 40)[0], y + 2); fa('pointerup', dito, a(0, 20)[0], y + 30);
  assert.deepEqual(vale(), [20, 60]); assert.equal(S.scorsa, 0);
  fa('pointerdown', dito, ...a(1, 85)); assert.deepEqual(vale(), [20, 60]); fa('pointerup', dito, ...a(1, 85)); assert.deepEqual(vale(), [20, 85]);
});
test('un secondo dito non porta via la barra al primo, e non la muove se la tocca per secondo', () => {
  suono();
  const { S, fa, a, dito, altro } = pagina();
  fa('pointerdown', dito, ...a(0, 60)); fa('pointermove', dito, ...a(0, 40));
  fa('pointerdown', altro, ...a(1, 10)); fa('pointermove', altro, ...a(1, 20)); fa('pointerup', altro, ...a(1, 20));
  assert.deepEqual(vale(), [40, 60]); assert.equal(S.scorsa, 0);
  fa('pointermove', dito, ...a(0, 25)); fa('pointerup', dito, ...a(0, 25)); assert.deepEqual(vale(), [25, 60]);
  fa('pointerdown', dito, 2, 300); fa('pointerdown', altro, ...a(1, 10)); fa('pointerup', dito, 2, 300); fa('pointerup', altro, ...a(1, 10));
  assert.deepEqual(vale(), [25, 60]);
});
test('con il controller sinistra e destra cambiano la barra, su e giù passano all\'altra', () => {
  suono();
  const { S, barre } = pagina(), io = new Function('ASPETTO', 'TESTI', 'Phaser', 'Effetti', fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8') + '; return Controller;')(ASPETTO, TESTI, { Scene: class {} }, Effetti);
  io.partita = Object.assign(S.partita, { schermate: S });
  const premi = verso => { io.pagina(verso); if (S.daRifare) { S.daRifare = false; S.rifai(); } };
  io.vaiSu(io.voci().find(v => v.t === barre()[0]));
  premi('destra'); premi('destra'); premi('sinistra'); assert.deepEqual(vale(), [65, 60]);
  premi('giu'); premi('sinistra'); assert.deepEqual(vale(), [65, 55]);
  for (let i = 0; i < 20; i++) premi('sinistra');
  assert.deepEqual(vale(), [65, 0]);
  premi('su'); premi('destra'); assert.deepEqual(vale(), [70, 0]);
});
test('scritte e barre stanno nella pagina, senza coprirsi', () => {
  suono();
  for (const [largo, alto] of [[360, 640], [640, 360]]) for (const lingua of Object.keys(TESTI)) {
    const S = schermata(lingua, largo, alto, S => S.volumi(S.corpo, S.partita));
    S.rifai();
    const barre = S.corpo.tocchi.filter(t => t.regola), tutto = [...barre, ...S.corpo.scritte];
    assert.equal(barre.length, 2);
    for (const q of tutto) { assert.ok(q.x >= 0 && q.x + q.l <= largo); for (const r of tutto) if (q !== r) assert.ok(q.x + q.l <= r.x || r.x + r.l <= q.x || q.y + q.a <= r.y || r.y + r.a <= q.y, JSON.stringify([q.t, r.t])); }
  }
});
