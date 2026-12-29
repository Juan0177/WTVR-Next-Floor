// Il riepilogo a fine scontro: la tabella sta nel riquadro con sei personaggi dai nomi lunghi, il migliore è segnato, e si va dove si sarebbe andati. node --test prove/resoconto.js
const test = require('node:test'), assert = require('node:assert/strict');
const { TESTI, R, schermata } = require('./schermata'), D = R.dati, SEI = ['lui', 'lei', 'chierica', 'pietra', 'fuochista', 'assassino'], nomi = Object.fromEntries(SEI.map(id => [id, 'Maddalenaa']));
const eroi = grande => Object.fromEntries(SEI.map((id, i) => [id, { danni: grande / (i + 1), cure: id === 'chierica' ? grande / 7 : 0, subiti: grande / (6 - i) }]));
function apri(lingua, largo, alto, conto, poi = () => {}) {
  const S = schermata(lingua, largo, alto, S => S.luogo && S[S.luogo](S.corpo, S.partita), nomi);
  Object.assign(S, { taglia() {}, vai(luogo) { this.luogo = luogo; this.rifai(); } });
  Object.assign(S.partita, { stato: { eroi: SEI.map(id => ({ id })) }, pannello: { totale: { togli() {} } } });
  S.dopoScontro(conto, poi);
  return S;
}
for (const [largo, alto] of [[640, 360], [851, 424], [360, 640]]) for (const lingua of Object.keys(TESTI)) test(`${largo}x${alto} ${lingua}: niente si copre e niente esce`, () => {
  for (const grande of [80, 99999, 9.99e8, 9.99e12]) for (const forte of [null, { totale: grande, tipo: 'mossa', da: ['lui', 'lei'], id: 'fuocoIncrociato' }, { totale: grande, tipo: 'tempo', da: SEI.slice(2, 5), id: null }, { totale: grande, tipo: 'risposta', da: ['lui'], id: 'schiena' }]) {
    const { corpo: f } = apri(lingua, largo, alto, { eroi: eroi(grande), forte });
    for (const q of f.scritte) {
      assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `"${q.t}" esce`);
      assert.ok(!/undefined|NaN|grafica\\./.test(q.t), q.t);
      assert.ok(!f.scritte.some(o => o !== q && o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `"${q.t}" è coperta`);
    }
    assert.ok(f.y + 24 <= alto, `${f.y}: non ci sta senza scorrere`);
  }
});
test('si va avanti dove si sarebbe andati, e senza un conto non si apre', () => {
  let andati = 0;
  const S = apri('it', 640, 360, { eroi: eroi(100), forte: null }, () => andati++);
  assert.equal(S.luogo, 'resoconto');
  S.indietro();
  assert.equal(andati, 1);
  apri('it', 640, 360, undefined, () => andati++);
  apri('it', 640, 360, { eroi: {}, forte: null }, () => andati++);
  assert.equal(andati, 3);
});
test('ogni risposta e ogni tipo di attacco ha un nome', () => {
  for (const lingua of Object.keys(TESTI)) {
    const S = apri(lingua, 640, 360, { eroi: eroi(1), forte: null });
    for (const tipo of ['tempo', 'riflesso', 'parata']) assert.ok(TESTI[lingua].grafica.resoconto[tipo], tipo);
    for (const id of Object.keys(D.ulti)) assert.ok(S.nomeAttacco({ tipo: 'mossa', id }));
  }
});
