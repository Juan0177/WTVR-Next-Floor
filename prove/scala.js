// La scala dell'interfaccia: quali misure si possono scegliere su ogni schermo: node --test prove/scala.js
const test = require('node:test'), assert = require('node:assert/strict'), Scala = require('../grafica/scala.js'), { formati } = require('../grafica/aspetto.js');
const misura = (l, a, scelta = 0) => { const s = Object.assign(Object.create(Scala), { scelta }), forma = formati[a > l ? 'verticale' : 'orizzontale']; return { n: s.misura(l, a, forma), possibili: s.possibili, piena: s.piena, forma }; };
const SCHERMI = [[640, 360], [1280, 720], [1920, 950], [1920, 1080], [2552, 1271], [2560, 1440], [3440, 1440], [3840, 2160], [7680, 4320], [1080, 1959], [1080, 2376], [2376, 1080], [360, 640]];

test('di suo è la più grande che ci sta', () => {
  assert.deepEqual([misura(2552, 1271).n, misura(2560, 1440).n, misura(1080, 1959).n], [3, 4, 3]);
});
test('sugli schermi di Juan si può scegliere', () => {
  assert.deepEqual([misura(2552, 1271).possibili, misura(2560, 1440).possibili, misura(1080, 1959).possibili], [[2, 3], [2, 3, 4], [2, 3]]);
});
test('ogni misura fa stare tutto e riempie lo schermo', () => {
  for (const [l, a] of SCHERMI) {
    const { possibili, forma: { minimo, massimo } } = misura(l, a);
    assert.ok(possibili.length, `${l}x${a}`);
    for (const n of possibili) [l, a].forEach((v, i) => {
      assert.ok(Math.ceil((v + 2) / n) >= minimo[i], `${l}x${a} a ${n}x: non ci sta`);
      if (possibili.length > 1) assert.ok(Math.ceil(v / n) <= massimo[i], `${l}x${a} a ${n}x: restano i bordi`);
    });
  }
});
test('una scelta che qui non ci sta si adatta, e torna quando lo schermo cambia', () => {
  assert.equal(misura(2552, 1271, 4).n, 3);
  assert.equal(misura(2560, 1440, 4).n, 4);
  assert.equal(misura(3840, 2160, 2).n, 3);
});
