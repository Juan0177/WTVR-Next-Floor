// I numeri grandi si accorciano, e l'oro dei Sotterranei sta nel suo riquadro: node --test prove/numeri.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), lingue = Object.keys(TESTI), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + require('./pannello') + '; return Pannello;')(ASPETTO, DATI, DATI, R);

const partita = lingua => schermata(lingua, 640, 360, () => {}).partita, piatto = t => t.replaceAll('\u00a0', ' ');

test('da diecimila in su si accorcia, e per difetto', () => {
  const casi = [[0, '0'], [845, '845'], [9999, '9999'], [10000, '10 K'], [22528, '22.5 K'], [22599, '22.5 K'], [999999, '999.9 K'], [1000000, '1 M'], [2883584, '2.8 M']];
  for (const [n, atteso] of casi) assert.equal(piatto(partita('en').breve(n)), atteso);
  assert.equal(piatto(partita('it').breve(22528)), '22,5 K');
});

test('scritto per intero ha le migliaia separate da diecimila in su, con uno spazio fisso in inglese e un punto in italiano', () => {
  const casi = [[0, '0'], [9999, '9999'], [10000, '10_000'], [100000, '100_000'], [1000000, '1_000_000'], [-12345, '-12_345'], [2.5, '2.5'], [12345.678, '12_345.68']];
  for (const [n, atteso] of casi) { assert.equal(partita('en').cifra(n), atteso.replaceAll('_', '\u00a0')); assert.equal(partita('it').cifra(n), atteso.replace('.', ',').replaceAll('_', '.')); }
  assert.ok(partita('it').t('grafica.scontro.danno', { danno: 1000000 }).includes('1.000.000'), 'vale per ogni frase');
});

test('il numero e la sua lettera non vanno mai a capo separati', () => assert.ok(!partita('en').breve(22528).includes(' ')));

test('il bottino scritto a parole usa i numeri corti', () => {
  assert.equal(piatto(partita('en').testoBottino({ oro: 22528, medaglie: 1024, pergamene: 12000 })), '22.5 K gold, 1024 medals and 12 K scrolls');
  assert.equal(piatto(partita('it').testoBottino({ oro: 22528 })), '22,5 K oro');
});

// Il riquadro in alto, con il bottino di ogni ondata fino a oltre il milione
for (const [largo, alto] of [[640, 360], [360, 640]]) for (const lingua of lingue) test(`oro nel riquadro ${largo}x${alto} ${lingua}`, () => {
  const p = partita(lingua), formato = ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto), [x, y, l, a] = formato.buff, avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
  for (const regione of Object.keys(DATI.regioni)) for (let ondata = 1; ondata <= 18; ondata++) {
    const pezzi = [], niente = () => {}, P = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato }, scheda: niente, icona: (X, Y, t) => pezzi.push({ x: X, y: Y, l: 13, a: 13, t }),
      larga: t => [...t].reduce((s, c) => s + (avanza.get(c.charCodeAt(0)) || 0), 0), testo(X, Y, t) { pezzi.push({ x: X, y: Y, l: this.larga(t), a: 11, t }); } });
    P.TASTI ??= [{ x: 0 }];
    Object.assign(p, { turni: [], stato: { regione, ondata, piano: 1, buff: [], fase: 'giocatore', guadagni: {} } });
    P.disegnaPiano();
    const oro = R.bottino(p.stato).oro, [icona, numero] = pezzi.slice(-2);
    assert.equal(icona.t, 'oro');
    assert.equal(numero.t, p.breve(oro));
    for (const q of [icona, numero]) assert.ok(dentro(q, { x: x + 2, y, l: l - 4, a }), `"${q.t}" esce dal riquadro`);
  }
});
