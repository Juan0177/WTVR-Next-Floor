// Nome e vita restano dentro la scheda di ogni personaggio, e i suoi stati nelle strisce sopra di lui, in tutti i formati: node --test prove/riquadri.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const Pannello = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + leggi('stati.js') + leggi('pannello.js') + '; return Pannello;')(ASPETTO, DATI, DATI, { ricarica: () => 0.99 });

// Un pannello che invece di disegnare segna dove finirebbe ogni pezzo
function pannello(lingua, aiuto) {
  const pezzi = [], niente = () => {};
  return Object.assign(Object.create(Pannello.prototype), {
    pezziSegnati: pezzi, fondo: { fillStyle: niente, fillRect: niente }, scheda: niente, barra: niente, ritratto: niente, colore: niente, sfidato: () => false,
    larga: testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0),
    testo(x, y, t) { if (t) pezzi.push({ x, y, l: this.larga(t), t }); },
    partita: { diTurno: null, inPericolo: new Set(), vitaNascosta: () => false, aiuti: () => new Map(aiuto ? [['lui', aiuto]] : []), nome: () => 'Maddalena', t: (k, v) => traduci(lingua, k, v) },
  });
}
const AIUTI = lingua => [null, { testo: traduci(lingua, 'ui.curaScudo', { cura: 248, scudo: 128 }), breve: '+248 +128' }, { testo: traduci(lingua, 'ui.benedice', { percento: 50 }), breve: '+50%' }];

for (const [formato, misure] of [['orizzontale', [[640, 360], [720, 400], [851, 424], [1440, 760]]], ['verticale', [[360, 640], [412, 915], [1080, 1080]]]])
  for (const [largo, alto] of misure) test(`schede ${largo}x${alto}`, () => {
    for (const { largo: l, alto: a } of Object.values(ASPETTO.formati[formato].disponi(largo, alto).eroi))
      for (const lingua of Object.keys(TESTI)) for (const aiuto of AIUTI(lingua)) for (const scudo of [0, 32, 320]) for (const pv of [570, 1101]) {
        const P = pannello(lingua, aiuto), caso = `${l}x${a} ${lingua} ${pv} +${scudo} ${aiuto?.testo ?? ''}`;
        P.disegnaEroe({ id: 'lui', tipo: 'lui', pv, pvMax: pv, scudo }, 0, 0, l, a);
        for (const q of P.pezziSegnati) {
          assert.ok(q.x >= 24 && q.x + q.l <= l - 1, `${caso}: "${q.t}" va da ${q.x} a ${q.x + q.l}`);
          for (const k of P.pezziSegnati) if (k !== q && Math.abs(k.y - q.y) < 9) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
        }
      }
  });

// Le strisce sopra ai personaggi, disegnate dalla posizione dei piedi
const chi = Object.keys(ASPETTO.stati.eroi).filter(id => id !== 'sfidato');
function strisce(F, X, stati, sfidato = false) {
  const schede = [], pezzi = [], niente = () => {}, P = pannello('it');
  Object.assign(P, { scheda: (x, y, l, a) => schede.push({ x: X + x, y, l, a }), sfidato: () => sfidato, angoli: niente,
    scena: { formato: F, add: { image: (x, y, foglio, n) => { assert.ok(n >= 0); const o = { x: X + x, y, l: 13, a: 13, setOrigin: () => o }; return o; } } } });
  Object.assign(P.partita, { stato: { eroi: [1, 2, 3, 4, 5] }, spostamenti: () => new Map(), vista: new Map() });
  P.targaEroe({ id: 'lui', ...stati }, { g: {}, pezzi: { add: o => pezzi.push(o) } }, (x, y, t) => { if (t) pezzi.push({ x: X + x, y, l: P.larga(t), a: 11 }); }, 47, X);
  return { schede, pezzi, bordi: P.bordi() };
}
for (const [formato, largo, alto] of [['orizzontale', 640, 360], ['orizzontale', 1440, 760], ['verticale', 360, 640], ['verticale', 412, 915]]) test(`stati sopra ai personaggi ${largo}x${alto}`, () => {
  const F = ASPETTO.formati[formato].disponi(largo, alto), { eroi } = F.posti;
  for (const [X] of Object.values(eroi)) for (let quanti = 0; quanti <= chi.length; quanti++) {
    const { schede, pezzi, bordi: [da, fino] } = strisce(F, X, Object.fromEntries(chi.slice(0, quanti).map((id, i) => [id, 1 + i % 3])));
    assert.equal(pezzi.filter(q => q.a === 13).length, quanti, 'ogni stato ha la sua icona');
    for (const s of schede) assert.ok(s.x >= da && s.x + s.l <= fino && s.l <= ASPETTO.strisciaStati && s.y + s.a < -47, JSON.stringify(s));
    for (const q of pezzi) assert.ok(schede.some(s => q.x > s.x && q.x + q.l < s.x + s.l && q.y > s.y && q.y + q.a < s.y + s.a), 'un\'icona esce dalla sua striscia');
  }
  assert.equal(strisce(F, eroi.lui[0], {}, true).pezzi.length, 1, 'chi è in sfida ha la sua icona');
  // Vicini: le strisce più larghe non si toccano. Con la legenda aperta la prima fila resta in vista
  const posti = Object.values(eroi).sort((a, b) => a[0] - b[0]), [fx, fy, fl, fa] = F.legenda.foglio, [ix, iy] = F.inquadra;
  posti.slice(1).forEach(([x], i) => assert.ok(x - posti[i][0] >= ASPETTO.strisciaStati));
  if (F.legenda.inBasso) assert.ok(fy >= F.scena, 'la legenda copre gli stati');
  if (formato === 'orizzontale') for (const [id, [x, y]] of Object.entries(eroi)) {
    const su = y - iy - (ASPETTO.unita[id] || ASPETTO.unita.assassino).piedi[1] - 21;
    assert.ok(x - ix - ASPETTO.strisciaStati / 2 >= fx + fl + ASPETTO.legenda.giro || su >= fy + fa, `la legenda copre gli stati di ${id}: ${su}`);
  }
});
