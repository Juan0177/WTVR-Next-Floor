// Le tab dei personaggi: stanno nello schermo con il nome intero e, quante che siano, si raggiungono tutte: node --test prove/tab.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = new Map(JSON.parse(leggi('lib/carattere.json')));
const Schermate = new Function('ASPETTO', 'DATI', 'D', 'Phaser', 'Effetti', leggi('mattoni.js') + leggi('schermate.js') + '; return Schermate;')(ASPETTO, DATI, DATI, { Scene: class {} }, { tocco: f => f() });

// Una schermata che invece di disegnare segna dove finirebbe ogni pezzo
function schermata(lingua, largo, alto, rami) {
  const niente = () => {}, S = Object.create(Schermate.prototype), immagine = { type: 'Image', setFlipX() { return this; }, setAlpha() { return this; } };
  const larga = testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0);
  const c = { larga, tocchi: [], scritte: [], fondo: { fillStyle: niente, fillRect: niente }, pezzi: { getAll: () => [immagine] }, scheda: niente, ritratto: niente, colore: niente,
    testo(x, y, t) { this.scritte.push({ x, l: larga(t), t }); }, centrata(x, y, l, t) { this.testo(x + Math.floor((l - larga(t)) / 2), y, t); },
    bottone(x, y, l, a, t, azione, { spento }) { if (!spento) this.tocchi.push({ x, l, azione, freccia: true }); } };
  const tab = ASPETTO.albero.tab[alto > largo ? 'verticale' : 'orizzontale'];
  return Object.assign(S, { cornice: c, aperta: rami[0], partita: { stanza: { formato: { largo, alto } }, borgo: { tocca: true }, t: (k, v) => traduci(lingua, k, v) },
    rifai() { c.tocchi = []; c.scritte = []; this.disegnaTab(rami, tab, { aperta: this.aperta, segno: 0, pronta: () => false, scegli: r => { this.aperta = r; } }); } });
}
const eroi = Object.keys(DATI.personaggi), tutti = [...eroi, 'coppia'];

for (const [largo, alto] of [[640, 360], [851, 424], [360, 640], [412, 915]]) for (const lingua of Object.keys(TESTI))
  for (const [caso, rami] of [['due', eroi.slice(0, 2)], ['tutti', tutti], ['il doppio', [...eroi.map(r => new String(r)), ...tutti]]]) test(`tab ${largo}x${alto} ${lingua}, ${caso}`, () => {
    const S = schermata(lingua, largo, alto, rami), visti = [];
    S.rifai();
    for (;;) {
      visti.push(S.aperta);
      let fine = 0;
      const { tocchi, scritte } = S.cornice, tab = tocchi.filter(t => !t.freccia);
      for (const t of [...tocchi].sort((a, b) => a.x - b.x)) { assert.ok(t.x > fine, 'due riquadri si toccano'); fine = t.x + t.l; }
      assert.ok(fine <= largo - 3, `si arriva a ${fine} su ${largo}`);
      assert.equal(scritte.length, tab.length);
      scritte.forEach((q, i) => assert.ok(q.x > tab[i].x && q.x + q.l <= tab[i].x + tab[i].l, `"${q.t}" esce dalla sua tab`));
      const prima = S.aperta;
      S.cambiaTab(1);
      if (S.aperta === prima) break;
    }
    assert.deepEqual(visti, rami);
    if (rami.length > tutti.length) assert.ok(S.cornice.tocchi.some(t => t.freccia), 'mancano le frecce');
    for (let i = rami.length; i--;) S.cambiaTab(-1);
    assert.equal(S.aperta, rami[0]);
  });
