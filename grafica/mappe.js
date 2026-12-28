/* MAPPE: il borgo e gli interni delle case, visti dall'alto. Qui c'è tutto ciò che si può spostare senza toccare il codice.
   Ogni lettera è una casella di 16x16 pixel. Dopo una modifica: node grafica/strumenti/disegna-borgo.js, poi genera.js

   terreno:  . erba  , erba alta  : sentiero  f fiori  ~ acqua  o orto  # abete  b cespuglio  = staccionata
             _ assi di legno  T tappeto  M parete  (spazio) vuoto
   oggetti:  x, y sono la casella in basso a sinistra; l, a quante caselle occupano a terra. Ciò che sporge più in alto
             sta sopra a chi ci passa dietro. "aperto" non ferma chi cammina
   gente:    chi si incontra. vaga: quante caselle si allontana dal suo posto
   chiuse:   altre caselle su cui non si cammina
   azioni:   che cosa succede guardando quella casella e premendo A. dico: una chiave di TESTI.grafica.cartelli
   porte:    caselle che portano altrove appena ci si sale */
const MAPPE = {
  borgo: {
    terreno: [
      '############################',
      '############################',
      '###########.....############',
      '####.....,#.....#..,.....###',
      '###......................###',
      '##..,....................,##',
      '##......................f.##',
      '##...f....:::::::....,....##',
      '#...::::::::::::::........##',
      '#..........:::::...........#',
      '#...........:::.........,..#',
      '#.,.........:::............#',
      '#...........:::.........f..#',
      '#....:::::::::::::::::.....#',
      '#..f.:::::::::::::::::...,.#',
      '#........:::::::::::.......#',
      '##.......:::::::::::....b..#',
      '##....,....:::::......======',
      '#...........:::...,...oooo.#',
      '#.....:::::::::.......oooo.#',
      '#.....:::::::::..f....oooo.#',
      '#...........:::...~~~......#',
      '##.,....b...:::..~~~~~..,..#',
      '##..........:::..~~~~~....##',
      '####..,.....:::...~~~...####',
      '############:::#############',
      '############:::#############',
    ],
    oggetti: [
      { tipo: 'torre', x: 10, y: 6, l: 7, a: 6 },
      { tipo: 'casa', x: 3, y: 12, l: 5, a: 3, tetto: 'rosso', insegna: true },
      { tipo: 'casa', x: 19, y: 12, l: 5, a: 3, tetto: 'blu' },
      { tipo: 'casa', x: 3, y: 7, l: 5, a: 3, tetto: 'verde' },
      { tipo: 'rovina', x: 20, y: 6, l: 4, a: 2 },
      { tipo: 'pozzo', x: 9, y: 16, l: 2, a: 1 },
      { tipo: 'grandeAlbero', x: 4, y: 20, l: 2, a: 1 },
      { tipo: 'cartello', x: 9, y: 9, l: 1, a: 1 },
      { tipo: 'cartello', x: 11, y: 23, l: 1, a: 1 },
      { tipo: 'cartello', x: 19, y: 7, l: 1, a: 1 },
      { tipo: 'braciere', x: 11, y: 7, l: 1, a: 1 }, { tipo: 'braciere', x: 15, y: 7, l: 1, a: 1 },
      { tipo: 'lampione', x: 11, y: 12, l: 1, a: 1 }, { tipo: 'lampione', x: 18, y: 16, l: 1, a: 1 }, { tipo: 'lampione', x: 8, y: 21, l: 1, a: 1 },
      { tipo: 'botte', x: 8, y: 12, l: 1, a: 1 }, { tipo: 'cassa', x: 2, y: 12, l: 1, a: 1 },
      { tipo: 'ceppo', x: 24, y: 12, l: 1, a: 1 },
      { tipo: 'sasso', x: 24, y: 9, l: 1, a: 1 }, { tipo: 'sasso', x: 25, y: 22, l: 1, a: 1 },
    ],
    gente: [
      { id: 'anziano', x: 11, y: 16, verso: 'sinistra' },
      { id: 'custode', x: 7, y: 21, verso: 'giu' },
      { id: 'bambina', x: 15, y: 17, verso: 'giu', vaga: 2 },
      { id: 'contadino', x: 21, y: 19, verso: 'destra' },
    ],
    azioni: [
      { x: 4, y: 20, apri: 'albero' }, { x: 5, y: 20, apri: 'albero' },
      { x: 9, y: 16, dico: 'pozzo' }, { x: 10, y: 16, dico: 'pozzo' },
      { x: 9, y: 9, dico: 'torre' }, { x: 11, y: 23, dico: 'borgo' }, { x: 19, y: 7, dico: 'rovina' },
      { x: 21, y: 6, dico: 'sbarrata' }, { x: 22, y: 6, dico: 'sbarrata' },
      { x: 8, y: 12, dico: 'botte' }, { x: 2, y: 12, dico: 'cassa' },
    ],
    porte: [
      { x: 13, y: 6, torre: true },
      { x: 5, y: 12, verso: 'negozio', arrivo: 'porta' },
      { x: 21, y: 12, verso: 'casa', arrivo: 'porta' },
      { x: 5, y: 7, verso: 'casetta', arrivo: 'porta' },
      { x: 12, y: 26, dico: 'strada' }, { x: 13, y: 26, dico: 'strada' }, { x: 14, y: 26, dico: 'strada' },
    ],
    arrivi: { inizio: [13, 14, 'giu'], torre: [13, 8, 'giu'], negozio: [5, 13, 'giu'], casa: [21, 13, 'giu'], casetta: [5, 8, 'giu'] },
    recluta: [13, 11],                        // dove aspetta chi si unisce al gruppo
    luci: [
      { x: 13, y: 5.2, raggi: [50, 34, 0] },
      { x: 11, y: 6, raggi: [46, 30, 0], trema: true }, { x: 15, y: 6, raggi: [46, 30, 0], trema: true },
      { x: 11, y: 10.7, raggi: [48, 28, 0] }, { x: 18, y: 14.7, raggi: [48, 28, 0] }, { x: 8, y: 19.7, raggi: [48, 28, 0] },
      { x: 5, y: 11.6, raggi: [52, 34, 0] }, { x: 21, y: 11.6, raggi: [52, 34, 0] }, { x: 5, y: 6.6, raggi: [52, 34, 0] },
      { x: 4.5, y: 17.6, raggi: [58, 40, 0], tinta: 'incanto' },
    ],
    buio: '#c3c3e4', lucciole: 14,
  },

  negozio: {
    terreno: [
      'MMMMMMMMMM',
      'MMMMMMMMMM',
      '__________',
      '__________',
      '__________',
      '__________',
      '____TT____',
    ],
    oggetti: [
      { tipo: 'scaffale', x: 0, y: 2, l: 2, a: 1, merce: 'pozioni' }, { tipo: 'scaffale', x: 2, y: 2, l: 2, a: 1, merce: 'libri' },
      { tipo: 'rastrelliera', x: 7, y: 2, l: 3, a: 1 },
      { tipo: 'bancone', x: 3, y: 4, l: 4, a: 1 },
      { tipo: 'cassa', x: 0, y: 6, l: 1, a: 1 }, { tipo: 'cassa', x: 0, y: 5, l: 1, a: 1 }, { tipo: 'botte', x: 9, y: 6, l: 1, a: 1 }, { tipo: 'botte', x: 9, y: 5, l: 1, a: 1 },
    ],
    chiuse: [[3, 3], [4, 3], [6, 3]],         // dietro al bancone ci sta solo il mercante
    gente: [{ id: 'mercante', x: 5, y: 3, verso: 'giu' }],
    azioni: [
      ...[3, 4, 5, 6].map(x => ({ x, y: 4, parla: 'mercante' })),
      ...[0, 1].map(x => ({ x, y: 2, dico: 'pozioni' })), ...[2, 3].map(x => ({ x, y: 2, dico: 'libri' })), ...[7, 8, 9].map(x => ({ x, y: 2, dico: 'armi' })),
    ],
    porte: [{ x: 4, y: 6, verso: 'borgo', arrivo: 'negozio' }, { x: 5, y: 6, verso: 'borgo', arrivo: 'negozio' }],
    arrivi: { porta: [4, 5, 'su'] },
    luci: [{ x: 4.5, y: 1.2, raggi: [110, 72, 0], trema: true }],
    buio: '#c4b6c4',
  },

  casa: {
    terreno: [
      'MMMMMMMMMM',
      'MMMMMMMMMM',
      '__________',
      '___TTTT___',
      '___TTTT___',
      '__________',
      '____TT____',
    ],
    oggetti: [
      { tipo: 'letto', x: 0, y: 3, l: 1, a: 2, coperta: '#b9482f' }, { tipo: 'letto', x: 2, y: 3, l: 1, a: 2, coperta: '#b77d1e' },
      { tipo: 'camino', x: 4, y: 2, l: 2, a: 1 },
      { tipo: 'armadio', x: 7, y: 2, l: 2, a: 1 }, { tipo: 'specchio', x: 9, y: 2, l: 1, a: 1 },
      { tipo: 'tavolo', x: 7, y: 5, l: 2, a: 1 }, { tipo: 'botte', x: 0, y: 6, l: 1, a: 1 },
    ],
    gente: [],
    azioni: [
      { x: 7, y: 2, apri: 'equip' }, { x: 8, y: 2, apri: 'equip' }, { x: 9, y: 2, apri: 'eroi' },
      { x: 7, y: 5, apri: 'diario' }, { x: 8, y: 5, apri: 'diario' },
      ...[[0, 2], [0, 3], [2, 2], [2, 3]].map(([x, y]) => ({ x, y, dico: 'letto' })), { x: 4, y: 2, dico: 'camino' }, { x: 5, y: 2, dico: 'camino' },
    ],
    porte: [{ x: 4, y: 6, verso: 'borgo', arrivo: 'casa' }, { x: 5, y: 6, verso: 'borgo', arrivo: 'casa' }],
    arrivi: { porta: [4, 5, 'su'], letto: [5, 4, 'giu'] },
    luci: [{ x: 4.5, y: 1.6, raggi: [110, 72, 0], trema: true }],
    buio: '#c4b6c4',
  },

  casetta: {                                  // qui abita la bambina
    terreno: [
      'MMMMMMMMMM',
      'MMMMMMMMMM',
      '__________',
      '__________',
      '___TTT____',
      '___TTT____',
      '____TT____',
    ],
    oggetti: [
      { tipo: 'armadio', x: 0, y: 2, l: 2, a: 1 }, { tipo: 'camino', x: 3, y: 2, l: 2, a: 1 },
      { tipo: 'letto', x: 7, y: 3, l: 1, a: 2, coperta: '#e88a9a' }, { tipo: 'letto', x: 9, y: 3, l: 1, a: 2, coperta: '#8a8d9e' },
      { tipo: 'tavolo', x: 0, y: 5, l: 2, a: 1, piatti: true }, { tipo: 'cassa', x: 9, y: 6, l: 1, a: 1 },
    ],
    gente: [{ id: 'madre', x: 6, y: 4, verso: 'giu' }],
    azioni: [
      { x: 0, y: 5, dico: 'piatti' }, { x: 1, y: 5, dico: 'piatti' }, { x: 9, y: 2, dico: 'lettoVuoto' }, { x: 9, y: 3, dico: 'lettoVuoto' },
      { x: 7, y: 2, dico: 'lettoRosa' }, { x: 7, y: 3, dico: 'lettoRosa' }, { x: 3, y: 2, dico: 'camino' }, { x: 4, y: 2, dico: 'camino' },
      { x: 0, y: 2, dico: 'armadio' }, { x: 1, y: 2, dico: 'armadio' }, { x: 9, y: 6, dico: 'giochi' },
    ],
    porte: [{ x: 4, y: 6, verso: 'borgo', arrivo: 'casetta' }, { x: 5, y: 6, verso: 'borgo', arrivo: 'casetta' }],
    arrivi: { porta: [4, 5, 'su'] },
    luci: [{ x: 3.5, y: 1.6, raggi: [120, 78, 0], trema: true }],
    buio: '#c4b6c4',
  },
};

// Le luci del grande albero, contate dal centro della sua base
const FRUTTI = [[-32, -46], [-14, -52], [5, -58], [22, -46], [-6, -74], [18, -70], [33, -56], [-24, -62], [2, -84]];
const CASELLA = 16;
// Di quante caselle il disegno esce dalla sua base, di lato e in alto: serve a capire che cosa si è toccato
const SPORGE = { torre: [0, 0], casa: [0, 1], rovina: [0, 1], grandeAlbero: [1, 4], pozzo: [0, 1], scaffale: [0, 1], rastrelliera: [0, 1], camino: [0, 1], armadio: [0, 1], specchio: [0, 1] };
// Le caselle su cui non si cammina: terreno, base degli oggetti; porte e oggetti aperti restano libere
function caselleChiuse(mappa) {
  const chiuse = new Set();
  mappa.terreno.forEach((r, y) => [...r].forEach((c, x) => { if ('#~=bMo '.includes(c)) chiuse.add(x + ',' + y); }));
  for (const o of mappa.oggetti) if (!o.aperto) for (let j = 0; j < o.a; j++) for (let i = 0; i < o.l; i++) chiuse.add(o.x + i + ',' + (o.y - j));
  for (const [x, y] of mappa.chiuse || []) chiuse.add(x + ',' + y);
  for (const p of mappa.porte) chiuse.delete(p.x + ',' + p.y);
  return chiuse;
}

if (typeof module !== 'undefined') module.exports = { MAPPE, CASELLA, FRUTTI, caselleChiuse };
