/* MAPPE: il borgo e gli interni delle case, visti dall'alto. Qui c'è tutto ciò che si può spostare senza toccare il codice.
   Ogni lettera è una casella di 16x16 pixel. Dopo una modifica: node grafica/strumenti/disegna-borgo.js, poi genera.js

   terreno:  . erba  , erba alta  : sentiero  f fiori  ~ acqua  o orto  # abete  b cespuglio  = staccionata
             _ assi di legno  T tappeto  M parete  (spazio) vuoto
             R roccia  s pietra scavata  i binari  v filone che affiora  w acqua sotterranea
   oggetti:  x, y sono la casella in basso a sinistra; l, a quante caselle occupano a terra. Ciò che sporge più in alto
             sta sopra a chi ci passa dietro. "aperto" non ferma chi cammina
   gente:    chi si incontra. vaga: quante caselle si allontana dal suo posto
   chiuse:   altre caselle su cui non si cammina
   azioni:   che cosa succede guardando quella casella e premendo A. dico: una chiave di TESTI.grafica.cartelli
             verso e arrivo: porta altrove, come una porta. se: solo dopo quella scena di ASPETTO.borgo, prima vale "dico". tomba: di quale boss
   porte:    caselle che portano altrove appena ci si sale. varco: è un passaggio, non c'è un'anta che si apre
   cambia:   l'oggetto non è disegnato nella mappa ma sta per conto suo, perché durante la partita diventa un altro (foglio in ASPETTO.borgo.cose)
   lastricato: il sentiero è di pietra invece che di terra
   livelli:  quante volte cambia la mappa mentre il villaggio cresce. Con "da" una cosa c'è solo da quella tappa in poi,
             con "fino" solo fino a quella: vale per oggetti, gente, azioni, porte e luci.
             1 all'inizio, 2 dopo la Fucina, 3 dopo l'Arena, quando riapre il fabbro, 4 dopo il Castello di vetro: una città ricca,
             5 dopo il Teatro: è uguale, ma manca qualcuno
   risorti:  true c'è solo dopo che i boss sono usciti dalle tombe (la Stampede), false solo prima
   fase:     a che punto è la quest del becchino (becchino.js): 0 non è cominciata, 1 si cercano gli indizi, 2 la sua ombra è davanti alle due pietre, 3 riposa. Una cosa con "fase" c'è solo in quei momenti
   finoA:    un indizio che, una volta preso, non c'è più. indizio: quale si trova premendo A
   prima:    la prima volta che si guarda si legge quel cartello, poi l'azione va come sempre. Va elencata in ASPETTO.borgo.segnate
   sede:     la gilda non dipende dalla tappa: 0 non c'è ancora, 1 il cantiere, 2 costruita. Una cosa con "sede" c'è solo in quei momenti, e non può essere disegnata nella mappa
   bottega:  true c'è solo da quando ha aperto la sala d'armi (R.bottegaAperta): nemmeno lei dipende dalla tappa, e non può essere disegnata nella mappa
   carro:    true c'è solo da quando la gilda aspetta gli otto (R.ingaggiAperti), e non può essere disegnata nella mappa
   cortile:  ci sta dentro qualcuno, davanti: chi è lì si vede sopra al disegno, chi passa dietro sotto */
const MAPPE = {
  borgo: {
    livelli: 5,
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
      '............:::.........f..#',
      '::::::::::::::::::::::.....#',
      '::::::::::::::::::::::...,.#',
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
      { tipo: 'rovina', x: 20, y: 6, l: 4, a: 2, fino: 1 }, { tipo: 'locanda', x: 20, y: 6, l: 4, a: 2, da: 2 },
      { tipo: 'bancarella', x: 15, y: 12, l: 3, a: 1, da: 2 }, { tipo: 'panchina', x: 16, y: 18, l: 2, a: 1, da: 2 },
      { tipo: 'vaso', x: 4, y: 13, l: 1, a: 1, da: 2 }, { tipo: 'vaso', x: 6, y: 13, l: 1, a: 1, da: 2 }, { tipo: 'vaso', x: 20, y: 13, l: 1, a: 1, da: 2 }, { tipo: 'vaso', x: 22, y: 13, l: 1, a: 1, da: 2, fino: 3 },
      { tipo: 'pozzo', x: 9, y: 16, l: 2, a: 1, fino: 3 }, { tipo: 'fontana', x: 9, y: 16, l: 2, a: 1, da: 4, cambia: true },
      { tipo: 'grandeAlbero', x: 4, y: 20, l: 2, a: 1 },
      { tipo: 'alberoSecco', x: 25, y: 11, l: 1, a: 1, cambia: true },
      { tipo: 'cartello', x: 9, y: 9, l: 1, a: 1 },
      { tipo: 'cartello', x: 11, y: 23, l: 1, a: 1 },
      { tipo: 'frana', x: 0, y: 14, l: 2, a: 2, fino: 1 }, { tipo: 'cartello', x: 1, y: 15, l: 1, a: 1 }, { tipo: 'lampione', x: 0, y: 12, l: 1, a: 1 },   // il passaggio per la miniera: si libera quando le substat si aprono (DATI.substat.dopo)
      { tipo: 'cartello', x: 19, y: 7, l: 1, a: 1 },
      { tipo: 'braciere', x: 11, y: 7, l: 1, a: 1 }, { tipo: 'braciere', x: 15, y: 7, l: 1, a: 1 },
      { tipo: 'lampione', x: 11, y: 12, l: 1, a: 1 }, { tipo: 'lampione', x: 18, y: 16, l: 1, a: 1 }, { tipo: 'lampione', x: 8, y: 21, l: 1, a: 1 },
      { tipo: 'botte', x: 8, y: 12, l: 1, a: 1 }, { tipo: 'cassa', x: 2, y: 12, l: 1, a: 1 },
      { tipo: 'ceppo', x: 26, y: 13, l: 1, a: 1 },
      { tipo: 'sasso', x: 24, y: 9, l: 1, a: 1 }, { tipo: 'sasso', x: 25, y: 22, l: 1, a: 1, fino: 2 },
      { tipo: 'forgia', x: 23, y: 22, l: 3, a: 2, da: 3 },
      { tipo: 'sedeGilda', x: 6, y: 23, l: 5, a: 2, cambia: true, sede: [1, 2] },
      { tipo: 'salaArmi', x: 18, y: 19, l: 3, a: 2, cambia: true, cortile: true, bottega: true },
      { tipo: 'carro', x: 15, y: 24, l: 4, a: 1, cambia: true, carro: true },
      { tipo: 'cassettaReclami', x: 8, y: 9, l: 1, a: 1, da: 4 }, { tipo: 'sgabello', x: 24, y: 15, l: 1, a: 1, da: 4, senza: 'tamburo' },
      ...[[10, 10], [16, 10], [22, 14], [26, 14], [16, 21]].map(([x, y]) => ({ tipo: 'lampione', x, y, l: 1, a: 1, da: 4 })),
      ...[[4, 8], [6, 8], [23, 7], [8, 17], [10, 17]].map(([x, y]) => ({ tipo: 'vaso', x, y, l: 1, a: 1, da: 4 })),
      ...[[10, 10, 7], [22, 14, 5]].map(([x, y, l]) => ({ tipo: 'festone', x, y, l, a: 1, aperto: true, da: 4 })),
    ],
    gente: [
      { id: 'anziano', x: 11, y: 16, verso: 'sinistra' },
      { id: 'custode', x: 7, y: 21, verso: 'giu', sede: [0] }, { id: 'custode', x: 3, y: 21, verso: 'giu', sede: [1, 2] },
      { id: 'bambina', x: 15, y: 17, verso: 'giu', vaga: 2 },
      { id: 'contadino', x: 21, y: 19, verso: 'destra' },
      { id: 'turista', x: 17, y: 14, verso: 'sinistra', vaga: 1, da: 2 },
      { id: 'viaggiatrice', x: 16, y: 9, verso: 'su', da: 2, fino: 3 }, { id: 'viaggiatrice', x: 17, y: 9, verso: 'su', da: 4 },
      { id: 'guida', x: 23, y: 8, verso: 'giu', da: 2 },
      { id: 'becchino', x: 26, y: 11, verso: 'giu', da: 2, risorti: false },
      { id: 'fabbro', x: 25, y: 23, verso: 'giu', da: 3 },
      { id: 'ottavia', x: 19, y: 19, verso: 'giu', bottega: true },
      { id: 'liutaia', x: 23, y: 15, verso: 'giu', da: 4, fino: 4 }, { id: 'flautista', x: 25, y: 15, verso: 'giu', da: 4 },
      { id: 'signora', x: 7, y: 15, verso: 'destra', vaga: 1, da: 4 },
      { id: 'fratello', x: 17, y: 17, verso: 'sinistra', torna: 'fratello' }, { id: 'tamburina', x: 24, y: 15, verso: 'giu', torna: 'tamburo' },   // chi si riporta a casa dalla zona 10
    ],
    azioni: [
      { x: 4, y: 20, apri: 'albero' }, { x: 5, y: 20, apri: 'albero' },
      { x: 25, y: 11, verso: 'cimitero', arrivo: 'porta', se: 'cimitero', dico: 'alberoSecco', risorti: false }, { x: 25, y: 11, verso: 'cimitero', arrivo: 'porta', prima: 'sangue', risorti: true, fase: [0, 1, 2] }, { x: 25, y: 11, verso: 'cimitero', arrivo: 'porta', risorti: true, fase: [3] },
      ...[9, 10].flatMap(x => [{ x, y: 16, dico: 'pozzo', fino: 3 }, { x, y: 16, dico: 'fontana', da: 4, risorti: false }, { x, y: 16, dico: 'fontanaRotta', da: 4, risorti: true, fase: [0, 1, 2] }, { x, y: 16, dico: 'fontanaRiparata', da: 4, risorti: true, fase: [3] }]),
      { x: 8, y: 9, dico: 'reclami', da: 4 }, { x: 24, y: 15, dico: 'suonatori', da: 4, fino: 4, senza: 'tamburo' }, { x: 24, y: 15, dico: 'suonatoreSolo', da: 5, senza: 'tamburo' },
      { x: 9, y: 9, dico: 'torre' }, { x: 11, y: 23, dico: 'borgo', fino: 1 }, { x: 11, y: 23, dico: 'borgoVisitato', da: 2 },
      { x: 19, y: 7, dico: 'rovina', fino: 1 }, { x: 19, y: 7, dico: 'locanda', da: 2 },
      ...[21, 22].flatMap(x => [{ x, y: 6, dico: 'sbarrata', fino: 1 }, { x, y: 6, dico: 'completo', da: 2 }]),
      ...[15, 16, 17].map(x => ({ x, y: 12, dico: 'bancarella', da: 2 })), ...[16, 17].map(x => ({ x, y: 18, dico: 'panchina', da: 2 })),
      { x: 8, y: 12, dico: 'botte' }, { x: 2, y: 12, dico: 'cassa' },
      { x: 1, y: 15, dico: 'minieraChiusa', fino: 1 }, { x: 1, y: 15, dico: 'miniera', da: 2 }, ...[0, 1].flatMap(x => [13, 14].map(y => ({ x, y, dico: 'frana', fino: 1 }))),
      ...[23, 24].map(x => ({ x, y: 22, parla: 'fabbro', da: 3 })),
      ...[6, 7, 8, 9, 10].map(x => ({ x, y: 23, apri: 'gilda', sede: [1] })),
      ...[15, 16, 17, 18].map(x => ({ x, y: 24, apri: 'ingaggi', carro: true })),
      { x: 18, y: 19, dico: 'fantoccio', bottega: true }, { x: 19, y: 19, parla: 'ottavia', bottega: true }, { x: 20, y: 19, dico: 'salaArmi', bottega: true },
    ],
    porte: [
      { x: 13, y: 6, torre: true },
      { x: 5, y: 12, verso: 'negozio', arrivo: 'porta', fino: 1 }, { x: 5, y: 12, verso: 'emporio', arrivo: 'porta', da: 2 },
      { x: 21, y: 12, verso: 'casa', arrivo: 'porta' },
      { x: 5, y: 7, verso: 'casetta', arrivo: 'porta' },
      { x: 8, y: 23, verso: 'gilda', arrivo: 'porta', sede: [2] },
      ...[13, 14].map(y => ({ x: 0, y, verso: 'miniera', arrivo: 'porta', varco: true, da: 2 })),
      { x: 12, y: 26, dico: 'strada' }, { x: 13, y: 26, dico: 'strada' }, { x: 14, y: 26, dico: 'strada' },
    ],
    arrivi: { inizio: [13, 14, 'giu'], torre: [13, 8, 'giu'], negozio: [5, 13, 'giu'], emporio: [5, 13, 'giu'], casa: [21, 13, 'giu'], casetta: [5, 8, 'giu'], cimitero: [25, 12, 'giu'], gilda: [8, 24, 'giu'], carro: [14, 24, 'destra'], strada: [13, 21, 'giu'], miniera: [2, 14, 'destra'], passante: [9, 8, 'destra'] },
    passante: [10, 8, 'sinistra'],            // chi propone la sfida per il sesto della gilda, e la strada che fa Juan, alle spalle di chi gioca
    entraJuan: [[1, 9], [7, 9], [7, 8]],
    // Le scene del carro (carro.js), sulla strada davanti a chi è arrivato in "strada". di: accanto a chi gioca; capogilda e caporale: da dove vengono e dove si fermano; otto: i posti di chi è stato trovato, i primi due per la coppia
    ingaggi: { di: [14, 21, 'giu'], capogilda: [[8, 24], [11, 22]], caporale: [[13, 26], [13, 23]], otto: [[12, 23], [14, 23], [13, 23], [15, 22], [12, 21], [15, 21], [11, 20], [12, 20]] },
    recluta: [13, 11],                        // dove aspetta chi si unisce al gruppo
    riserve: [[11, 9, 'destra'], [15, 10, 'sinistra'], [11, 11, 'destra'], [12, 12, 'destra'], [14, 12, 'sinistra'], [11, 14, 'destra'], [9, 11, 'destra'], [19, 13, 'sinistra'], [9, 13, 'destra'], [15, 14, 'sinistra']],   // dove stanno i compagni che per questa run restano al villaggio
    luci: [
      { x: 13, y: 5.2, raggi: [50, 34, 0] },
      { x: 11, y: 6, raggi: [46, 30, 0], trema: true }, { x: 15, y: 6, raggi: [46, 30, 0], trema: true },
      { x: 11, y: 10.7, raggi: [48, 28, 0] }, { x: 18, y: 14.7, raggi: [48, 28, 0] }, { x: 8, y: 19.7, raggi: [48, 28, 0] },
      { x: 5, y: 11.6, raggi: [52, 34, 0] }, { x: 21, y: 11.6, raggi: [52, 34, 0] }, { x: 5, y: 6.6, raggi: [52, 34, 0] },
      { x: 21.5, y: 5.6, raggi: [52, 34, 0], da: 2 }, { x: 16, y: 11, raggi: [44, 28, 0], da: 2 },
      { x: 24, y: 21.4, raggi: [58, 38, 0], trema: true, da: 3 },
      { x: 8, y: 22.4, raggi: [62, 42, 0], sede: [2] },
      { x: 19, y: 17.6, raggi: [50, 34, 0], bottega: true },
      { x: 16, y: 23, raggi: [44, 28, 0], trema: true, carro: true },
      ...[[10, 8.7], [16, 8.7], [22, 12.7], [26, 12.7], [16, 19.7]].map(([x, y]) => ({ x, y, raggi: [48, 28, 0], da: 4 })),
      { x: 0, y: 10.7, raggi: [48, 28, 0] },
      { x: 4.5, y: 17.6, raggi: [58, 40, 0], tinta: 'incanto' },
    ],
    buio: '#646c9c', lucciole: 14,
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
    buio: '#8a7a94',
  },

  emporio: {                                  // il negozio dopo la seconda regione: ha preso anche la stanza accanto
    terreno: [
      'MMMMMMMMMMMMMM',
      'MMMMMMMMMMMMMM',
      '______________',
      '______________',
      '__TTTTTTTTTT__',
      '__TTTTTTTTTT__',
      '______________',
      '______TT______',
    ],
    oggetti: [
      { tipo: 'scaffale', x: 0, y: 2, l: 2, a: 1, merce: 'pozioni' }, { tipo: 'scaffale', x: 2, y: 2, l: 2, a: 1, merce: 'libri' },
      { tipo: 'rastrelliera', x: 8, y: 2, l: 3, a: 1 }, { tipo: 'rastrelliera', x: 11, y: 2, l: 3, a: 1 },
      { tipo: 'bancone', x: 4, y: 4, l: 4, a: 1 },
      { tipo: 'manichino', x: 13, y: 4, l: 1, a: 1, veste: '#8fa6c8' }, { tipo: 'manichino', x: 13, y: 6, l: 1, a: 1, veste: '#b9482f' },
      { tipo: 'scaffale', x: 0, y: 5, l: 2, a: 1, merce: 'cappelli' },
      { tipo: 'cassa', x: 0, y: 7, l: 1, a: 1 }, { tipo: 'cassa', x: 1, y: 7, l: 1, a: 1 }, { tipo: 'botte', x: 13, y: 7, l: 1, a: 1 },
    ],
    chiuse: [[4, 3], [5, 3], [7, 3]],
    gente: [{ id: 'mercante', x: 6, y: 3, verso: 'giu' }, { id: 'cliente', x: 2, y: 5, verso: 'sinistra' }],
    azioni: [
      ...[4, 5, 6, 7].map(x => ({ x, y: 4, parla: 'mercante' })),
      ...[0, 1].flatMap(x => [{ x, y: 2, dico: 'pozioni' }, { x, y: 5, dico: 'cappelli' }]), ...[2, 3].map(x => ({ x, y: 2, dico: 'libri' })),
      ...[8, 9, 10, 11, 12, 13].map(x => ({ x, y: 2, dico: 'armi' })), ...[4, 6].map(y => ({ x: 13, y, dico: 'manichino' })),
    ],
    porte: [{ x: 6, y: 7, verso: 'borgo', arrivo: 'emporio' }, { x: 7, y: 7, verso: 'borgo', arrivo: 'emporio' }],
    arrivi: { porta: [6, 6, 'su'] },
    luci: [{ x: 3.5, y: 1.2, raggi: [110, 72, 0], trema: true }, { x: 10.5, y: 1.2, raggi: [110, 72, 0], trema: true }],
    buio: '#8a7a94',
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
      { x: 7, y: 2, apri: 'eroi' }, { x: 8, y: 2, apri: 'eroi' }, { x: 9, y: 2, apri: 'eroi' },
      { x: 7, y: 5, apri: 'diario' }, { x: 8, y: 5, apri: 'diario' },
      ...[[0, 2], [0, 3], [2, 2], [2, 3]].map(([x, y]) => ({ x, y, dico: 'letto' })), { x: 4, y: 2, dico: 'camino' }, { x: 5, y: 2, dico: 'camino' },
    ],
    porte: [{ x: 4, y: 6, verso: 'borgo', arrivo: 'casa' }, { x: 5, y: 6, verso: 'borgo', arrivo: 'casa' }],
    arrivi: { porta: [4, 5, 'su'], letto: [5, 4, 'giu'] },
    luci: [{ x: 4.5, y: 1.6, raggi: [110, 72, 0], trema: true }],
    buio: '#8a7a94',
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
    buio: '#8a7a94',
  },
};

// Il cimitero: un viale che sale come la torre, una fila per zona dal basso. A sinistra il guardiano, a destra il boss, che ha la tomba più grande.
// Una zona nuova: la sua fila in FILE_TOMBE, cinque righe più in alto, i disegni in strumenti/disegna-borgo.js e i numeri in DATI.cimitero
const FILE_TOMBE = [['guardiano', 're', 46], ['capomastro', 'colosso', 41], ['beniamino', 'campionessa', 36], ['mastro', 'regina', 31], ['orologiaio', 'astronoma', 26], ['suggeritore', 'impresario', 21], ['avvocato', 'giudice', 16], ['spaventapasseri', 'giardiniera', 11, 'orso'], ['verricello', 'custode', 6, 'riflesso']];
const TOMBE = FILE_TOMBE.flatMap(([guardiano, boss, y, altro]) => [{ tipo: 'tomba', capo: guardiano, x: altro ? 6 : 8, y, l: 2, a: 2, cambia: true }, ...(altro ? [{ tipo: 'tomba', capo: altro, x: 9, y, l: 2, a: 2, cambia: true }] : []), { tipo: 'tomba', capo: boss, x: 17, y, l: 3, a: 2, cambia: true }]);
MAPPE.cimitero = {
  lastricato: true, tappe: [1, 4],            // finito il Castello c'è la casa della strega, in fondo al primo vialetto
  terreno: [
    '############################',
    '############################',
    '#######..............#######',
    '#####.......,...........####',
    '####....................####',
    '###..,...................###',
    '###.......................##',
    '##.....::::::::::::::.....##',
    '##..........:::......,....##',
    '###..f......:::..........###',
    '###.........:::..........###',
    '##..........:::....,......##',
    '##.....::::::::::::::.....##',
    '##..........:::...........##',
    '###.....,...:::..........###',
    '###.........:::.....f....###',
    '##..........:::...........##',
    '##.....::::::::::::::.....##',
    '###.........:::..........###',
    '##......,...:::...........##',
    '##..........:::........f..##',
    '###.........:::...,......###',
    '##.....::::::::::::::.....##',
    '###.........:::....,......##',
    '###.........:::..........###',
    '##..........:::..........###',
    '##.....,....:::...........##',
    '##.....::::::::::::::.....##',
    '##..........:::...........##',
    '###..f......:::...........##',
    '###.........:::........,.###',
    '###.........:::..........###',
    '##.....::::::::::::::......#',
    '##........,.:::...........##',
    '###.........:::.......f..###',
    '###.,.......:::...........##',
    '###.........:::..........###',
    '##.....::::::::::::::.....##',
    '##..........:::............#',
    '###..,......:::..........###',
    '###.........:::........,.###',
    '###.........:::...........##',
    '##.....::::::::::::::.....##',
    '##..........:::.,.........##',
    '###.f.......:::...........##',
    '###.........:::........f.###',
    '###.........:::..........###',
    '##.....:::::::::::::::::...#',
    '###.........:::.....,....###',
    '####........:::.........####',
    '############:::#############',
    '############:::#############',
  ],
  oggetti: [
    ...TOMBE,
    { tipo: 'alberoSecco', x: 5, y: 48, l: 1, a: 1, cambia: true },
    { tipo: 'fossaComune', x: 8, y: 48, l: 3, a: 1, cambia: true, risorti: true },
    // Gli indizi sul becchino, e ciò che resta dopo averli capiti
    { tipo: 'solchi', x: 6, y: 48, l: 2, a: 1, aperto: true, cambia: true, fase: [1] }, { tipo: 'vanga', x: 11, y: 48, l: 1, a: 1, cambia: true, fase: [1], finoA: 'vanga' }, { tipo: 'registro', x: 16, y: 41, l: 1, a: 1, cambia: true, fase: [1] },
    { tipo: 'freccia', x: 15, y: 24, l: 1, a: 1, cambia: true, fase: [1] }, { tipo: 'impronte', x: 12, y: 5, l: 3, a: 2, aperto: true, cambia: true, fase: [1] },
    { tipo: 'tombaBecchino', x: 11, y: 48, l: 1, a: 1, cambia: true, fase: [3] }, { tipo: 'fossePiccole', x: 13, y: 4, l: 1, a: 1, cambia: true, fase: [2, 3] },
    { tipo: 'cartello', x: 16, y: 48, l: 1, a: 1 },
    { tipo: 'lapidi', x: 13, y: 3, l: 1, a: 1 },
    { tipo: 'casaStrega', x: 21, y: 46, l: 4, a: 3, da: 4 },
    ...[[11, 46], [15, 41], [11, 36], [15, 31], [11, 26], [15, 21], [11, 16], [15, 11], [11, 6], [15, 48]].map(([x, y]) => ({ tipo: 'lanterna', x, y, l: 1, a: 1 })),
    ...[[4, 41], [23, 37], [4, 31], [23, 23], [4, 13], [22, 4]].map(([x, y]) => ({ tipo: 'sasso', x, y, l: 1, a: 1 })),
  ],
  gente: [{ id: 'becchino', x: 13, y: 5, verso: 'giu', ombra: true, fase: [2] }],
  azioni: [
    ...TOMBE.flatMap(t => Array.from({ length: t.l * t.a }, (_, i) => ({ x: t.x + i % t.l, y: t.y - Math.floor(i / t.l), tomba: t.capo }))),
    ...[8, 9, 10].map(x => ({ x, y: 48, apri: 'stampede', risorti: true })),
    { x: 5, y: 48, verso: 'borgo', arrivo: 'cimitero' }, { x: 16, y: 48, dico: 'cimitero' }, { x: 13, y: 3, dico: 'lapidi', fase: [0] },
    { x: 7, y: 48, indizio: 'solchi', fase: [1] }, { x: 11, y: 48, indizio: 'vanga', fase: [1], finoA: 'vanga' }, { x: 16, y: 41, indizio: 'registro', fase: [1] }, { x: 15, y: 24, indizio: 'freccia', fase: [1] }, { x: 13, y: 3, indizio: 'lapidi', fase: [1] },
    { x: 11, y: 48, indizio: 'pietra', fase: [3] }, ...[3, 4].map(y => ({ x: 13, y, dico: 'lapidiVuote', fase: [2, 3] })),
  ],
  porte: [...[12, 13, 14].map(x => ({ x, y: 51, verso: 'borgo', arrivo: 'cimitero' })), { x: 23, y: 46, verso: 'casaStrega', arrivo: 'porta', da: 4 }],
  arrivi: { porta: [6, 48, 'destra'], strega: [23, 47, 'giu'], fossa: [9, 49, 'su'], pietra: [11, 49, 'su'], becchino: [13, 6, 'su'], ...Object.fromEntries(TOMBE.map(t => [t.capo, [t.x + (t.l > 2 ? 1 : 0), t.y + 1, 'su']])) },
  luci: [
    ...[[11, 44.6], [15, 39.6], [11, 34.6], [15, 29.6], [11, 24.6], [15, 19.6], [11, 14.6], [15, 9.6], [11, 4.6], [15, 46.6]].map(([x, y]) => ({ x, y, raggi: [60, 40, 20], tinta: 'ombre' })),
    { x: 5, y: 45.5, raggi: [64, 44, 0], tinta: 'ombre' }, { x: 9, y: 47.4, raggi: [72, 48, 0], tinta: 'rossa', trema: true, risorti: true },
    { x: 16, y: 40, raggi: [44, 28, 0], trema: true, fase: [1] }, { x: 11, y: 47.4, raggi: [44, 28, 0], tinta: 'ombre', fase: [3] }, { x: 13, y: 4.4, raggi: [52, 34, 0], tinta: 'ombre', trema: true, fase: [2] },
    { x: 22.5, y: 45.6, raggi: [84, 58, 30], tinta: 'strega', da: 4 },
  ],
  buio: '#525c94', lucciole: 26,
};

MAPPE.casaStrega = {
  terreno: [
    'MMMMMMMMMMM',
    'MMMMMMMMMMM',
    '___________',
    '___________',
    '___TTTTT___',
    '___TTTTT___',
    '____TTT____',
  ],
  oggetti: [
    { tipo: 'scaffale', x: 0, y: 2, l: 3, a: 1, merce: 'libri' }, { tipo: 'scaffale', x: 8, y: 2, l: 3, a: 1, merce: 'pozioni' },
    { tipo: 'calderone', x: 3, y: 3, l: 2, a: 1 }, { tipo: 'specchio', x: 7, y: 2, l: 1, a: 1 },
    { tipo: 'sfera', x: 9, y: 5, l: 2, a: 1 }, { tipo: 'gatto', x: 1, y: 5, l: 1, a: 1 }, { tipo: 'cassa', x: 0, y: 6, l: 1, a: 1 },
  ],
  gente: [{ id: 'strega', x: 6, y: 3, verso: 'giu' }],
  azioni: [
    ...[0, 1, 2].map(x => ({ x, y: 2, dico: 'libriStrega' })), ...[8, 9, 10].map(x => ({ x, y: 2, dico: 'barattoli' })), ...[3, 4].map(x => ({ x, y: 3, dico: 'calderone' })),
    { x: 7, y: 2, dico: 'specchioStrega' }, { x: 9, y: 5, dico: 'sfera' }, { x: 10, y: 5, dico: 'sfera' }, { x: 1, y: 5, dico: 'gatto' },
  ],
  porte: [{ x: 5, y: 6, verso: 'cimitero', arrivo: 'strega' }],
  arrivi: { porta: [5, 5, 'su'] },
  luci: [{ x: 3.5, y: 2.6, raggi: [104, 70, 34], tinta: 'zuppa', trema: true }, { x: 9.5, y: 4.4, raggi: [48, 30, 0], tinta: 'incanto' }],
  buio: '#786c9e',
};

// La cava a sinistra del borgo: dal passaggio alla bocca della miniera sono pochi passi
MAPPE.miniera = {
  terreno: [
    'RRRRRRRRRRRRRR####',
    'RRRRRRRRRRRRRRR###',
    'RRRRRRRRRRRRRRR.##',
    'RRRRRRRRRRRRRR..,#',
    'RRssssissssR..,.##',
    'RRssssisssssss..f#',
    'RRssssissssss:::::',
    'RRssssiiiiiis:::::',
    'RRsssssssssss...,#',
    'RRRssssssss......#',
    '#RRRssss....b..,##',
    '####,.......f..###',
    '##################',
  ],
  oggetti: [
    { tipo: 'bocca', x: 5, y: 3, l: 3, a: 2 },
    { tipo: 'braciere', x: 4, y: 4, l: 1, a: 1 }, { tipo: 'braciere', x: 8, y: 4, l: 1, a: 1 },
    { tipo: 'carrello', x: 11, y: 7, l: 2, a: 1 }, { tipo: 'cumulo', x: 2, y: 8, l: 2, a: 1 }, { tipo: 'cartello', x: 13, y: 5, l: 1, a: 1 },
    { tipo: 'cassa', x: 2, y: 4, l: 1, a: 1 }, { tipo: 'cassa', x: 3, y: 4, l: 1, a: 1 }, { tipo: 'botte', x: 10, y: 4, l: 1, a: 1 }, { tipo: 'lampione', x: 14, y: 8, l: 1, a: 1 },
    { tipo: 'sasso', x: 5, y: 10, l: 1, a: 1 }, { tipo: 'sasso', x: 15, y: 3, l: 1, a: 1 },
  ],
  gente: [{ id: 'carrettiere', x: 10, y: 8, verso: 'destra' }],
  azioni: [
    ...[11, 12].map(x => ({ x, y: 7, dico: 'carrello' })), ...[2, 3].flatMap(x => [{ x, y: 8, dico: 'cumulo' }, { x, y: 4, dico: 'casseMiniera' }]),
    { x: 13, y: 5, dico: 'cava' }, { x: 10, y: 4, dico: 'botteNani' },
  ],
  porte: [{ x: 6, y: 3, verso: 'vena', arrivo: 'porta' }, ...[6, 7].map(y => ({ x: 17, y, verso: 'borgo', arrivo: 'miniera', varco: true }))],
  arrivi: { porta: [16, 6, 'sinistra'], vena: [6, 4, 'giu'] },
  luci: [
    { x: 4, y: 3, raggi: [46, 30, 0], trema: true }, { x: 8, y: 3, raggi: [46, 30, 0], trema: true }, { x: 6, y: 2.4, raggi: [30, 18, 0], tinta: 'ombre' },
    { x: 14, y: 6.7, raggi: [48, 28, 0] }, { x: 2.6, y: 7.4, raggi: [30, 18, 0], tinta: 'ombre' },
  ],
  buio: '#646c9c', lucciole: 8,
};

// Lì sotto: a destra i nani con la loro bottega, a sinistra il filone, da cui si entra nella Vena
MAPPE.vena = {
  terreno: [
    'RRRRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRRRR',
    'RRssssRRRRssssssRR',
    'RssvvssssssssssssR',
    'RssvsssssssssssssR',
    'RssvssssiiiiiiiisR',
    'RwwsssssissssssssR',
    'RwwwssssissssssssR',
    'RwwwwsssisssssssRR',
    'RRwwssssisssssRRRR',
    'RRRRRRRRiRRRRRRRRR',
  ],
  oggetti: [
    { tipo: 'filone', x: 2, y: 5, l: 4, a: 1 },
    { tipo: 'ganci', x: 7, y: 5, l: 3, a: 1 }, { tipo: 'armatura', x: 6, y: 6, l: 5, a: 1, aperto: true },
    { tipo: 'scaffaleRune', x: 11, y: 5, l: 3, a: 1 }, { tipo: 'picconi', x: 14, y: 5, l: 2, a: 1 },
    { tipo: 'bancone', x: 11, y: 7, l: 3, a: 1 },
    { tipo: 'carrello', x: 14, y: 8, l: 2, a: 1 },
    { tipo: 'braciere', x: 13, y: 11, l: 1, a: 1 }, { tipo: 'cassa', x: 15, y: 11, l: 1, a: 1 }, { tipo: 'botte', x: 11, y: 12, l: 1, a: 1 },
    { tipo: 'cumulo', x: 5, y: 12, l: 2, a: 1 }, { tipo: 'cristalli', x: 1, y: 8, l: 1, a: 1 },
  ],
  chiuse: [[6, 6], [10, 6], [11, 6], [13, 6]],     // i due pali dell'armatura, e il posto di Betta dietro al bancone
  gente: [{ id: 'minatrice', x: 12, y: 6, verso: 'giu' }, { id: 'capocava', x: 12, y: 11, verso: 'destra' }, { id: 'scavatore', x: 16, y: 10, verso: 'destra' }],
  azioni: [
    ...[2, 3, 4, 5].map(x => ({ x, y: 5, apri: 'vena' })), { x: 1, y: 8, dico: 'cristalli' },
    ...[11, 12, 13].map(x => ({ x, y: 7, parla: 'minatrice' })),
    ...[7, 8, 9].map(x => ({ x, y: 5, dico: 'ganci' })), ...[14, 15].map(x => ({ x, y: 8, dico: 'carrelloPieno' })), ...[14, 15].map(x => ({ x, y: 5, dico: 'picconi' })),
    ...[5, 6].map(x => ({ x, y: 12, dico: 'cumulo' })), { x: 15, y: 11, dico: 'casseMiniera' }, { x: 11, y: 12, dico: 'botteNani' }, { x: 2, y: 9, dico: 'acquaVena' },
  ],
  porte: [{ x: 8, y: 13, verso: 'miniera', arrivo: 'vena', varco: true }],
  arrivi: { porta: [8, 12, 'su'], filone: [4, 6, 'su'] },
  luci: [
    { x: 3.5, y: 4.6, raggi: [84, 58, 32], tinta: 'ombre' }, { x: 2.8, y: 7.4, raggi: [44, 26, 0], tinta: 'ombre' },
    { x: 8, y: 4.6, raggi: [70, 46, 0], trema: true }, { x: 12, y: 5.4, raggi: [72, 50, 24] }, { x: 13, y: 10, raggi: [56, 36, 0], trema: true }, { x: 8, y: 12.6, raggi: [44, 28, 0] },
  ],
  buio: '#5c5a80',
};

// La sede della gilda. posti: dove stanno quelli che si sono assunti, in ordine
MAPPE.gilda = {
  terreno: [
    'MMMMMMMMMMMMM',
    'MMMMMMMMMMMMM',
    '_____________',
    '_____________',
    '_____________',
    '____TTTTT____',
    '____TTTTT____',
    '____TTTTT____',
    '_____TTT_____',
  ],
  oggetti: [
    { tipo: 'bacheca', x: 1, y: 2, l: 2, a: 1 }, { tipo: 'scaffale', x: 3, y: 2, l: 2, a: 1, merce: 'libri' }, { tipo: 'rastrelliera', x: 8, y: 2, l: 3, a: 1 },
    { tipo: 'bancone', x: 5, y: 4, l: 3, a: 1 },
    { tipo: 'botte', x: 12, y: 2, l: 1, a: 1 }, { tipo: 'cassa', x: 0, y: 8, l: 1, a: 1 }, { tipo: 'vaso', x: 12, y: 8, l: 1, a: 1 },
  ],
  chiuse: [[5, 3], [7, 3]],
  gente: [{ id: 'capogilda', x: 6, y: 3, verso: 'giu' }, { id: 'scalzo', x: 8, y: 6, verso: 'su', torna: 'stivali' }],
  posti: [[2, 5, 'destra'], [10, 5, 'sinistra'], [2, 7, 'destra'], [10, 7, 'sinistra'], [1, 4, 'giu'], [11, 4, 'giu'], [3, 6, 'destra'], [11, 6, 'sinistra'], [0, 6, 'destra'], [12, 5, 'sinistra']],
  azioni: [
    ...[5, 6, 7].map(x => ({ x, y: 4, parla: 'capogilda' })), ...[1, 2].map(x => ({ x, y: 2, dico: 'bacheca' })), ...[3, 4].map(x => ({ x, y: 2, dico: 'libriGilda' })), ...[8, 9, 10].map(x => ({ x, y: 2, dico: 'armiGilda' })),
  ],
  porte: [{ x: 6, y: 8, verso: 'borgo', arrivo: 'gilda' }],
  arrivi: { porta: [6, 7, 'su'] },
  luci: [{ x: 6, y: 1.6, raggi: [96, 66, 30] }, { x: 1.5, y: 4.5, raggi: [60, 40, 0] }, { x: 10.5, y: 4.5, raggi: [60, 40, 0] }],
  buio: '#8c80a0',
};

// Le luci del grande albero, contate dal centro della sua base
const FRUTTI = [[-32, -46], [-14, -52], [5, -58], [22, -46], [-6, -74], [18, -70], [33, -56], [-24, -62], [2, -84]];
const CASELLA = 16;
// Di quante caselle il disegno esce dalla sua base, di lato e in alto: serve a capire che cosa si è toccato
const SPORGE = { bocca: [0, 1], filone: [0, 1], ganci: [0, 1], scaffaleRune: [0, 1], picconi: [0, 1], cristalli: [0, 0], torre: [0, 0], casa: [0, 1], rovina: [0, 1], locanda: [0, 1], forgia: [0, 1], sedeGilda: [0, 1], salaArmi: [0, 1], carro: [0, 1], bancarella: [0, 1], manichino: [0, 1], grandeAlbero: [1, 4], pozzo: [0, 1], fontana: [0, 2], fossaComune: [0, 1], vanga: [0, 1], registro: [0, 1], freccia: [0, 1], tombaBecchino: [0, 1], scaffale: [0, 1], rastrelliera: [0, 1], camino: [0, 1], armadio: [0, 1], specchio: [0, 1], alberoSecco: [1, 3], tomba: [0, 1], lapidi: [0, 0], casaStrega: [0, 2], calderone: [0, 1], sfera: [0, 1], gatto: [0, 0] };
// La mappa com'è quando il villaggio è a quel livello. livelli: cambia a ognuno, fino a quello. tappe: cambia solo a quelli elencati
// indagine: a che punto è la quest del becchino, e quali indizi si sono già trovati
// tornati: chi si è riportato a casa. torna: c'è solo con quella persona; senza: c'è finché non torna
// bottega: se ha aperto la sala d'armi. carro: se è arrivato quello degli otto
function mappaDi(nome, livello, sede = 0, tornati = [], risorti = false, { fase, trovati } = { fase: 0, trovati: [] }, bottega = false, carro = false) {
  const m = MAPPE[nome], n = m.tappe ? Math.max(...m.tappe.filter(t => t <= livello)) : Math.min(livello, m.livelli || 1), ora = v => v.filter(o => (o.da || 1) <= n && n <= (o.fino || Infinity) && (!o.sede || o.sede.includes(sede)) && (!o.bottega || bottega) && (!o.carro || carro) && (!o.torna || tornati.includes(o.torna)) && (o.risorti ?? risorti) === risorti && !tornati.includes(o.senza) && (!o.fase || o.fase.includes(fase)) && !trovati.includes(o.finoA));
  return { ...m, livello: n, oggetti: ora(m.oggetti), gente: ora(m.gente), azioni: ora(m.azioni), porte: ora(m.porte), luci: ora(m.luci) };
}
// Il nome dei disegni: mappa-borgo, poi mappa-borgo-2...
const disegnoDi = (nome, livello) => 'mappa-' + nome + (livello > 1 ? '-' + livello : '');
const tappeDi = nome => MAPPE[nome].tappe || Array.from({ length: MAPPE[nome].livelli || 1 }, (_, i) => i + 1);
// Le caselle su cui non si cammina: terreno, base degli oggetti; porte e oggetti aperti restano libere
function caselleChiuse(mappa) {
  const chiuse = new Set();
  mappa.terreno.forEach((r, y) => [...r].forEach((c, x) => { if ('#~=bMo Rw'.includes(c)) chiuse.add(x + ',' + y); }));
  for (const o of mappa.oggetti) if (!o.aperto) for (let j = 0; j < o.a; j++) for (let i = 0; i < o.l; i++) chiuse.add(o.x + i + ',' + (o.y - j));
  for (const [x, y] of mappa.chiuse || []) chiuse.add(x + ',' + y);
  for (const p of mappa.porte) chiuse.delete(p.x + ',' + p.y);
  return chiuse;
}

if (typeof module !== 'undefined') module.exports = { TOMBE, FILE_TOMBE, MAPPE, mappaDi, disegnoDi, tappeDi, CASELLA, FRUTTI, caselleChiuse };
