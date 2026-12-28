// Il richiamo di lato quando si tocca una ulti: node --test prove/qte.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const suoni = [], Qte = new Function('ASPETTO', 'DATI', 'D', 'R', 'PIANI', 'Effetti', 'TESTI', leggi('mattoni.js') + leggi('qte.js') + '; return Qte;')(ASPETTO, DATI, DATI, creaRegole(DATI), {}, { fai: s => suoni.push(s) }, TESTI);

function richiamo(lingua = 'it', formato = ASPETTO.formati.orizzontale.disponi(640, 360)) {
  const niente = () => {}, tela = () => ({ x: 0, fillStyle: niente, fillRect: niente, clear: niente, removeAll: niente });
  const partita = { lingua, stato: { fase: 'azione' }, scelta: null, ultiChiesta: null, nomeMossa: id => traduci(lingua, `ulti.${id}.nome`) };
  const q = Object.assign(Object.create(Qte.prototype), { mossa: null, stato: null, passati: 0, fondo: tela(), pezzi: tela(), anelli: tela(), testo: niente, colore: () => 0, ritratto: () => ({ setScale: niente }),
    larga: testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0), stanza: { partita, formato, rapidita: 1, fermi: { matches: false }, time: { now: 0 } } });
  return { q, partita, passa: ms => { for (let t = 0; t < ms; t += 16) { q.stanza.time.now += 16; q.scorri(16); } } };
}

test('senza toccare la ulti non c\'è, nemmeno se è carica o se si sceglie una mossa', () => {
  const { q, partita, passa } = richiamo();
  partita.energia = 999; partita.scelta = 'affondo';
  passa(300);
  assert.equal(q.mossa, null);
});
test('resta finché la ulti non parte', () => {
  const { q, partita, passa } = richiamo();
  suoni.length = 0;
  partita.ultiChiesta = 'fuocoIncrociato';                                   // toccata durante un'animazione
  passa(5000);
  partita.stato.fase = 'parata'; passa(1000);
  Object.assign(partita, { ultiChiesta: null, scelta: 'fuocoIncrociato' });  // ora si sceglie il bersaglio
  partita.stato.fase = 'avanza'; passa(5000);
  assert.deepEqual([q.mossa, q.stato], ['fuocoIncrociato', 'resta']);
  assert.ok(q.fondo.x === 0, 'è ferma al suo posto');
  assert.deepEqual(suoni, ['prenota'], 'entra una volta sola');
  partita.scelta = null; q.lancia('fuocoIncrociato');
  assert.equal(q.stato, 'parte');
  passa(600);
  assert.equal(q.mossa, null);
});
test('se si annulla esce, se se ne tocca un\'altra cambia', () => {
  const { q, partita, passa } = richiamo();
  partita.scelta = 'frana'; passa(400);
  partita.scelta = null; partita.ultiChiesta = 'alba'; passa(400);
  assert.deepEqual([q.mossa, q.stato], ['alba', 'resta']);
  partita.ultiChiesta = null; passa(16);
  assert.equal(q.stato, 'esce');
  passa(400);
  assert.equal(q.mossa, null);
});
test('se lo scontro finisce prima, se ne va', () => {
  const { q, partita, passa } = richiamo();
  partita.ultiChiesta = 'frana'; passa(400);
  partita.stato.fase = 'buff'; passa(400);
  assert.equal(q.mossa, null);
});
test('una ulti lanciata da Auto non lo fa comparire', () => {
  const { q, passa } = richiamo();
  q.lancia('frana'); passa(100);
  assert.equal(q.mossa, null);
});
for (const [formato, misure] of [['orizzontale', [[640, 360], [851, 424], [1440, 760]]], ['verticale', [[360, 640], [412, 915], [1080, 1080]]]])
  for (const [largo, alto] of misure) test(`sta nella stanza ${largo}x${alto}`, () => {
    const F = ASPETTO.formati[formato].disponi(largo, alto);
    for (const lingua of Object.keys(TESTI)) for (const id of Object.keys(DATI.ulti)) {
      const { q } = richiamo(lingua, F);
      q.mossa = id;
      const m = q.misure();
      assert.ok(m.largo <= F.qte[2] && m.x + m.largo <= F.posti.capo[0] - F.inquadra[0] - 30 && m.y > F.cima && m.y + ASPETTO.qte.alta < F.scena, `${lingua} ${id}: ${m.x + m.largo}`);
      assert.ok(m.y >= F.favore[1] + 22, 'sotto al favore del pubblico');
      for (const [x, y] of Object.values(F.posti.eroi)) assert.ok(y - F.inquadra[1] - 48 >= m.y + ASPETTO.qte.alta || x - F.inquadra[0] - 24 > m.largo, `${id}: copre un eroe`);
    }
  });
