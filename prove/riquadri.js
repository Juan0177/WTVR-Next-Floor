// Nome e vita restano dentro la scheda di ogni personaggio, e i suoi stati nelle strisce sopra di lui, in tutti i formati: node --test prove/riquadri.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const { Pannello, postiScontro, POSTI } = new Function('ASPETTO', 'DATI', 'D', 'R', leggi('mattoni.js') + leggi('stati.js') + require('./pannello') + '; return { Pannello, postiScontro, POSTI };')(ASPETTO, DATI, DATI, { ricarica: () => 0.99 }), { Partita } = require('./schermata');
new Function('TESTI', leggi('testi.js'))(TESTI);

// Un pannello che invece di disegnare segna dove finirebbe ogni pezzo
function pannello(lingua, aiuto) {
  const pezzi = [], niente = () => {};
  return Object.assign(Object.create(Pannello.prototype), {
    pezziSegnati: pezzi, fondo: { fillStyle: niente, fillRect: niente }, scheda: niente, icona: niente, barra: niente, ritratto: niente, colore: niente, sfidato: () => false,
    larga: testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0),
    testo(x, y, t) { if (t) pezzi.push({ x, y, l: this.larga(t), t }); },
    partita: { diTurno: null, previsioni: {}, breve: Partita.prototype.breve, cifra: Partita.prototype.cifra, lingua, inPericolo: new Set(), vitaNascosta: () => false, aiuti: () => new Map(aiuto ? [['lui', aiuto]] : []), nome: () => 'Maddalena', nomeBreve: () => 'Maddalena', t: (k, v) => traduci(lingua, k, v) },
  });
}
const AIUTI = lingua => [null, { testo: traduci(lingua, 'ui.curaScudo', { cura: 248, scudo: 128 }), breve: '+248 +128' }, { testo: traduci(lingua, 'ui.benedice', { percento: 50 }), breve: '+50%' }];

for (const [formato, misure] of [['orizzontale', [[640, 360], [720, 400], [851, 424], [1440, 760]]], ['verticale', [[360, 640], [412, 915], [1080, 1080]]]])
  for (const [largo, alto] of misure) test(`schede ${largo}x${alto}`, () => {
    const F = ASPETTO.formati[formato].disponi(largo, alto);
    for (let quanti = 2; quanti <= 6; quanti++) {
      const [, , l, alta] = postiScontro(F, quanti, []).schede[0], a = alta - POSTI.ulti;
      for (const lingua of Object.keys(TESTI)) for (const aiuto of AIUTI(lingua)) for (const scudo of [0, 92, 1320]) for (const arriva of [0, 224, 13413]) for (const [pv, preso] of [[0, 0], [0, 1], [570, 0], [3490, 0], [12001, 0]]) {
        const P = pannello(lingua, aiuto), caso = `${l}x${a} ${lingua} ${pv} +${scudo} −${arriva} ${aiuto?.testo ?? ''}`;
        if (arriva) P.partita.previsioni = { n1: { tipo: 'colpo', colpi: [{ id: 'lui', danno: arriva }] } };
        P.partita.stato = { eroi: [{ pvMax: Math.max(pv, 1) }] };
        P.disegnaEroe({ id: 'lui', tipo: 'lui', pv, pvMax: Math.max(pv, 1), scudo, preso }, 0, 0, l, a);
        const testi = P.pezziSegnati.map(q => q.t);
        if (pv) { assert.ok(testi.some(t => t.startsWith(P.partita.breve(pv).slice(0, 2))), `${caso}: la vita si legge sempre`); if (arriva && !aiuto) assert.ok(testi.some(t => t.startsWith('−')), `${caso}: manca il danno in arrivo`); }
        else assert.ok(testi.length, caso);
        for (const q of P.pezziSegnati) {
          assert.ok(q.x >= (q.y < 24 ? 22 : 3) && q.x + q.l <= l && q.y + 11 <= a + 2, `${caso}: "${q.t}" va da ${q.x} a ${q.x + q.l}, ${q.y}`);
          for (const k of P.pezziSegnati) if (k !== q && Math.abs(k.y - q.y) < 11) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
        }
      }
    }
  });

// Le strisce sopra ai personaggi, disegnate dalla posizione dei piedi
const chi = Object.keys(ASPETTO.stati.eroi).filter(id => id !== 'sfidato');
function strisce(F, X, stati, sfidato = false) {
  const schede = [], pezzi = [], posti = [], niente = () => {}, P = pannello('it');
  Object.assign(P, { scheda: (x, y, l, a) => schede.push({ x: X + x, y, l, a }), sfidato: () => sfidato, angoli: niente,
    scena: { formato: F, add: { image: (x, y, foglio, n) => { assert.ok(n >= 0); const o = { x: X + x, y, l: 13, a: 13, setOrigin: () => o }; return o; } } } });
  Object.assign(P.partita, { spinta: stati.spinta, stato: { eroi: [1, 2, 3, 4, 5] }, spostamenti: () => new Map(), vista: new Map() });
  P.targaEroe({ id: 'lui', pv: 1, ...stati }, { g: {}, pezzi: { add: o => pezzi.push(o) } }, (x, y, t) => { if (t) pezzi.push({ x: X + x, y, l: P.larga(t), a: 11, testo: t }); }, 47, X, posti);
  assert.deepEqual(posti, schede.map(s => [s.x, s.y, s.l, s.a]), 'le intenzioni sanno dove sono');
  return { schede, pezzi, bordi: P.bordi() };
}
for (const [formato, largo, alto] of [['orizzontale', 640, 360], ['orizzontale', 1440, 760], ['verticale', 360, 640], ['verticale', 412, 915]]) test(`stati sopra ai personaggi ${largo}x${alto}`, () => {
  const F = ASPETTO.formati[formato].disponi(largo, alto), { eroi } = F.posti;
  for (const [X] of Object.values(eroi)) for (let quanti = 0; quanti <= chi.length; quanti++) {
    const { schede, pezzi, bordi: [da, fino] } = strisce(F, X, Object.fromEntries(chi.slice(0, quanti).map((id, i) => [id, id === 'unione' ? { con: 'lei', turni: 1 + i % 3 } : 1 + i % 3])));
    // In verticale sopra ci sono i nemici: due strisce e basta, e chi non ci sta è contato dal "+3"
    const icone = pezzi.filter(q => q.a === 13).length, conto = +(pezzi.map(q => /^\+(\d+)$/.exec(q.testo)).find(Boolean)?.[1] || 0);
    assert.equal(icone + conto, quanti, 'ogni stato ha la sua icona, o è contato');
    if (formato === 'orizzontale') assert.equal(conto, 0); else assert.ok(schede.length <= 2, `${schede.length} strisce`);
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
