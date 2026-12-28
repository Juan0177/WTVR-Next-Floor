// Chi si colpisce toccando dove due nemici si coprono: node --test prove/tocco.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), R = creaRegole(DATI);
const Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + leggi('pannello.js') + '; return Pannello;')(ASPETTO, DATI, DATI, R);

// La prova della strega: il Re, il Colosso e uno Scheletro evocato, che sta davanti al Re. Solo i due boss sono marchiati
function scena(scelta, { formato = ASPETTO.formati.orizzontale.disponi(640, 360), marchiati = ['re', 'colosso'] } = {}) {
  const { coppia, evocati } = formato.posti, chi = { re: coppia[0], colosso: coppia[1], scheletro: evocati[0] };
  const nemici = Object.keys(chi).map(id => ({ id, tipo: id, lato: 'nemici', pv: 100, marchiato: marchiati.includes(id) ? 1 : 0 }));
  const attori = new Map(nemici.map(({ id }) => [id, { x: chi[id][0], y: chi[id][1], a: ASPETTO.unita[id] }]));
  const targhe = new Map([...attori].map(([id, { x, y, a }]) => {
    const width = a.fianco * 2 + 40, height = a.piedi[1] + 66;
    return [id, { z: { input: { enabled: true }, getBounds: () => ({ contains: (X, Y) => X >= x - width / 2 && X <= x + width / 2 && Y >= y + 8 - height && Y <= y + 8 }) } }];
  }));
  const P = Object.assign(Object.create(Pannello.prototype), { targhe, scena: { attori }, partita: { scelta, stato: { nemici, eroi: [] } } });
  return { P, chi, tocca: (id, su, dx = 0, sopra = 'scheletro') => P.sotto({ worldX: chi[id][0] + dx, worldY: chi[id][1] - su }, sopra) };
}

test('Fuoco incrociato va al boss marchiato anche dove uno Scheletro gli sta davanti', () => {
  for (const [verso, l, a] of [['orizzontale', 640, 360], ['verticale', 360, 640]]) {
    const { tocca } = scena('fuocoIncrociato', { formato: ASPETTO.formati[verso].disponi(l, a) });
    for (const su of [5, 20, 42, 70]) assert.equal(tocca('re', su), 're', `${verso}, ${su}`);
  }
});
test('senza nessuno di valido sotto al dito resta chi si è toccato, così il gioco può dire perché no', () => {
  const { tocca } = scena('fuocoIncrociato', { marchiati: ['colosso'] });
  assert.equal(tocca('scheletro', 20), 'scheletro');
});
test('con un attacco normale conta il corpo che si tocca, e se due si coprono quello davanti', () => {
  const { tocca } = scena('fendente');
  assert.equal(tocca('re', 70), 're');
  assert.equal(tocca('scheletro', 20), 'scheletro');
  assert.equal(tocca('colosso', 40, 0, 'colosso'), 'colosso');
});
test('chi è a terra o non si vede non prende il tocco', () => {
  const { P, tocca } = scena('fendente');
  P.targhe.get('scheletro').z.input.enabled = false;
  assert.equal(tocca('scheletro', 20, 0, 're'), 're');
});
