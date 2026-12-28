// Il ventaglio dello skill tree: in ogni formato i nodi stanno nel loro spazio e non si toccano mai. node --test prove/albero.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI } = require('./carica')(), ASPETTO = require('../grafica/aspetto.js'), { ventaglio, vicini, sotto, lato, tab, statistiche, icone } = ASPETTO.albero;
const rami = [...new Set(Object.values(DATI.nodi).map(n => n.ramo))], anelli = Math.max(...Object.values(DATI.nodi).map(n => n.posto[0])) + 1;
const nodi = (ramo, quanti) => Object.values(DATI.nodi).filter(n => n.ramo === ramo && n.posto[0] < quanti).map(n => ({ anello: n.posto[0], casella: n.posto[1], piccolo: !!n.piccolo }));
// Lo spazio dell'albero negli schermi più comuni, come lo calcola la schermata. avviso: con le due righe del rimborso
const area = (l, a, avviso) => (a > l ? [l, a - 41 - tab.verticale - sotto - 34 - avviso] : [l - lato, a - 41 - tab.orizzontale - avviso]);
const schermi = [[360, 640], [360, 780], [412, 915], [640, 360], [844, 390], [720, 450], [851, 424], [1080, 1080], [1440, 760]];

test('i nodi non si toccano, non escono dai lati e in basso c\'è sempre il primo anello', () => {
  for (const [l, a] of schermi) for (const avviso of [0, 36]) for (const ramo of rami) for (let quanti = 2; quanti <= anelli; quanti++) {
    const [largo, alto] = area(l, a, avviso), forma = ventaglio(largo, alto, nodi(ramo, quanti)), dove = `${l}x${a} ${ramo} ${quanti}`;
    const cerchi = nodi(ramo, quanti).map(n => ({ ...n, ...forma.punto(n.anello, n.casella), r: n.piccolo ? forma.piccolo : forma.grande }));
    cerchi.forEach((p, i) => {
      assert.ok(p.x - p.r >= 4 && p.x + p.r <= largo - 4, `${dove}: esce di lato`);
      assert.ok(p.y - p.r >= 4 && p.y + p.r <= forma.alto - 4, `${dove}: esce in altezza`);
      cerchi.slice(i + 1).forEach(q => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= p.r + q.r + vicini, `${dove}: due nodi si toccano`));
    });
    assert.ok(forma.alto - alto <= 48, `${dove}: si scorre troppo`);
    assert.ok(forma.grande > forma.piccolo);
  }
});
test('ogni nodo ha la sua icona', () => {
  for (const [id, n] of Object.entries(DATI.nodi)) assert.ok(ASPETTO.icone.nomi.includes(icone[id] || statistiche[Object.keys(n.stat || {})[0]]), id);
  for (const id of Object.keys(icone)) assert.ok(DATI.nodi[id], `${id} non c'è più`);
});
