// Chi si colpisce toccando dove due nemici si coprono: node --test prove/tocco.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), R = creaRegole(DATI);
const Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + require('./pannello') + '; return Pannello;')(ASPETTO, DATI, DATI, R);

// Il Re, il Colosso e uno Scheletro proprio davanti al Re. Solo i due boss sono marchiati
function scena(scelta, { formato = ASPETTO.formati.orizzontale.disponi(640, 360), marchiati = ['re', 'colosso'] } = {}) {
  const { coppia: [re, colosso] } = formato.posti, chi = { re, colosso, scheletro: [re[0] - 16, re[1] + 10] };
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
test('nella prova della strega chi viene evocato non copre i boss, né con il corpo né con la barra della vita', () => {
  const U = ASPETTO.unita, separati = (p, q) => p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[3] <= q[1] || q[1] + q[3] <= p[1];
  for (const [verso, l, a] of [['orizzontale', 640, 360], ['verticale', 360, 640]]) {
    const { posti: { coppia, traCapi }, inquadra: [da] } = ASPETTO.formati[verso].disponi(l, a);
    const pezzi = ([x, y], tipo) => { const { fianco, piedi: [, alta] } = U[tipo]; return [[x - fianco, y - alta, fianco * 2, alta], [x - 37, y - alta - 40, 74, 40]]; };   // corpo, poi nome e vita
    for (const evocato of ['scheletro', 'negromante', 'automa']) {
      const tutti = [pezzi(coppia[0], 're'), pezzi(coppia[1], 'colosso'), ...traCapi.map(p => pezzi(p, evocato))];
      tutti.forEach((p, i) => tutti.slice(i + 1).forEach((q, k) => { for (const x of p) for (const y of q) assert.ok(separati(x, y), `${verso}, ${evocato}: ${i} e ${i + 1 + k}`); }));
      for (const [corpo, scritte] of tutti) assert.ok(Math.min(corpo[0], scritte[0]) >= da && Math.max(corpo[0] + corpo[2], scritte[0] + scritte[2]) <= da + l, verso);
    }
  }
});
test('con quattro aiutanti attorno a un boss ogni barra della vita si legge, e nessuno esce dallo schermo', () => {
  const U = ASPETTO.unita, separati = (p, q) => p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[3] <= q[1] || q[1] + q[3] <= p[1];
  for (const [verso, l, a] of [['orizzontale', 640, 360], ['verticale', 360, 640]]) {
    const { posti: { branco, capo }, inquadra: [da] } = ASPETTO.formati[verso].disponi(l, a), alta = tipo => U[tipo].piedi[1];
    assert.equal(branco.length, 5, verso);
    const barra = ([x, y], tipo) => [x - 36, y - alta(tipo) - 22, 72, 11];
    for (const id of ['orso', 'spaventapasseri', 'verricello', 'riflesso']) {
      const barre = [barra(capo, id), ...branco.map(p => barra(p, 'leonessa'))];
      barre.forEach((p, i) => barre.slice(i + 1).forEach((q, k) => assert.ok(separati(p, q), `${verso}, ${id}: ${i} e ${i + 1 + k}`)));
    }
    for (const [x] of branco) assert.ok(x - U.leonessa.fianco >= da && x + U.leonessa.fianco <= da + l, verso);
  }
});
test('chi è preso ha un posto suo tra i nemici, e la sua vita si legge con attorno tutti gli altri', () => {
  const U = ASPETTO.unita, separati = (p, q) => p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[3] <= q[1] || q[1] + q[3] <= p[1];
  for (const [verso, l, a] of [['orizzontale', 640, 360], ['verticale', 360, 640]]) {
    const { posti: { branco, capo, coppia, evocati, traCapi } } = ASPETTO.formati[verso].disponi(l, a);
    const barra = ([x, y], tipo) => [x - 36, y - U[tipo].piedi[1] - 22, 72, 11];
    for (const eroe of [...Object.keys(DATI.personaggi), ...Object.keys(DATI.gilda.personaggi)]) {
      const casi = [...['orso', 'spaventapasseri', 'verricello', 'riflesso'].flatMap(id => [[[capo, id], ...branco.map((q, k) => [q, k === 2 ? eroe : 'leonessa'])]]),
        [[capo, 'giardiniera'], [evocati[0], 'rovo'], [evocati[1], eroe], [evocati[2], eroe]], [[capo, 'custode'], [evocati[0], 'monetine'], [evocati[1], eroe], [evocati[2], eroe]],
        [[coppia[0], 'giardiniera'], [coppia[1], 'spaventapasseri'], [traCapi[0], eroe], [traCapi[1], eroe]], [[coppia[0], 'custode'], [coppia[1], 'verricello'], [traCapi[0], eroe], [traCapi[1], eroe]]];
      for (const caso of casi) caso.map(([p, id]) => barra(p, id)).forEach((p, i, barre) => barre.slice(i + 1).forEach((q, k) => assert.ok(separati(p, q), `${verso}, ${caso.map(c => c[1])}: ${i} ${p} e ${i + 1 + k} ${q}`)));
    }
  }
});
test('le onde ricevono sempre un elenco di colori: con uno solo lo scontro si fermerebbe', () => {
  for (const f of ['partita', 'stanza', 'mosse', 'regia']) {
    const testo = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'grafica', f + '.js'), 'utf8');
    for (const [riga] of testo.matchAll(/\.onda\([^{}\n]*?, 0x/g)) assert.ok(riga.includes('['), `${f}: ${riga}`);
  }
});
