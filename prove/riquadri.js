// Nome, stati e vita restano dentro la scheda di ogni personaggio, in tutti i formati: node --test prove/riquadri.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const Pannello = new Function('ASPETTO', 'DATI', 'D', leggi('mattoni.js') + leggi('stati.js') + leggi('pannello.js') + '; return Pannello;')(ASPETTO, DATI, DATI);

// Un pannello che invece di disegnare segna dove finirebbe ogni pezzo
function pannello(lingua, aiuto) {
  const pezzi = [], niente = () => {};
  return Object.assign(Object.create(Pannello.prototype), {
    pezziSegnati: pezzi, fondo: { fillStyle: niente, fillRect: niente }, scheda: niente, barra: niente, ritratto: niente, colore: niente, sfidato: () => true,
    larga: testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0),
    testo(x, y, t) { if (t) pezzi.push({ x, y, l: this.larga(t), t }); },
    icona(x, y, t) { pezzi.push({ x, y, l: 13, t }); },
    partita: { diTurno: null, inPericolo: new Set(), aiuti: () => new Map(aiuto ? [['lui', aiuto]] : []), nome: () => 'Maddalena', t: (k, v) => traduci(lingua, k, v) },
  });
}
const STATI = { nessuno: {}, uno: { guardia: 2 }, tre: { guardia: 2, benedetto: 3, fuoriTurno: 2 }, tanti: { guardia: 2, benedetto: 3, fuoriTurno: 2, ancora: 1, filo: 4, agguato: 2, raffica: 3 } };
const AIUTI = lingua => [null, { testo: traduci(lingua, 'ui.curaScudo', { cura: 248, scudo: 128 }), breve: '+248 +128' }, { testo: traduci(lingua, 'ui.benedice', { percento: 50 }), breve: '+50%' }];

for (const [formato, misure] of [['orizzontale', [[640, 360], [720, 400], [851, 424], [1440, 760]]], ['verticale', [[360, 640], [412, 915], [1080, 1080]]]])
  for (const [largo, alto] of misure) test(`schede ${largo}x${alto}`, () => {
    for (const { largo: l, alto: a } of Object.values(ASPETTO.formati[formato].disponi(largo, alto).eroi))
      for (const lingua of Object.keys(TESTI)) for (const aiuto of AIUTI(lingua)) for (const [stati, dati] of Object.entries(STATI)) for (const scudo of [0, 32, 320]) for (const pv of [570, 1101]) {
        const P = pannello(lingua, aiuto), caso = `${l}x${a} ${lingua} ${stati} ${pv} +${scudo} ${aiuto?.testo ?? ''}`;
        P.disegnaEroe({ id: 'lui', tipo: 'lui', pv, pvMax: pv, scudo, ...dati }, 0, 0, l, a);
        for (const q of P.pezziSegnati) {
          assert.ok(q.x >= 24 && q.x + q.l <= l - 1, `${caso}: "${q.t}" va da ${q.x} a ${q.x + q.l}`);
          for (const k of P.pezziSegnati) if (k !== q && Math.abs(k.y - q.y) < 9) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
        }
      }
  });
