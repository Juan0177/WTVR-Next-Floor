/* BRANI: la musica di ogni sezione del gioco, scritta come note. Nessun file audio: la suona musica.js.

   tempo:    quarti al minuto. misura: ottavi in ogni battuta (8 = quattro quarti, 6 = tre quarti). swing: quanto ritarda un ottavo su due
   forma:    l'ordine delle parti. Finita l'ultima si ricomincia dalla prima
   daCapo:   ricomincia sempre dall'inizio. Gli altri brani riprendono dal punto in cui si erano lasciati
   parti:    accordi, uno per battuta (due se separati da una virgola), poi una riga per ogni strumento. Le battute sono divise da |
             Una riga più corta della parte si ripete fino in fondo
             e5/2 è un Mi della quinta ottava lungo due ottavi, senza numero ne dura uno; il punto è una pausa
             I numeri sono i gradi dell'accordo di quel momento: 1 3 5, 7 la settima (o l'ottava), 8 l'ottava, 0 la terza sopra. 135/8 li suona insieme
   colpi:    le percussioni, in sedicesimi: x forte, o piano. Anche queste si ripetono
   strumenti: quale suono usa ogni riga. da: la nota più bassa da cui si costruiscono i gradi. volume: 1 è quello del suono
   varianti: lo stesso brano con qualche cambio. senza: strumenti che tacciono. trasponi: semitoni, anche per tutto il brano
   minore:   la tonica di un brano scritto in maggiore che suona in minore: terza e sesta scendono di un semitono, in melodia e accordi (sintesi.js) */
const SUONI = {
  flauto:    { onda: 'triangolo', attacco: 0.03, cala: 0.12, tiene: 0.8, lascia: 0.12, volume: 0.34, vibrato: 5, eco: 0.35 },
  violino:   { onda: 'sega', attacco: 0.09, cala: 0.2, tiene: 0.8, lascia: 0.22, volume: 0.1, filtro: 1900, vibrato: 7, eco: 0.35, lato: -0.35 },
  liuto:     { onda: 'impulso', attacco: 0.004, cala: 0.32, tiene: 0, lascia: 0.1, volume: 0.13, filtro: 2400, eco: 0.2, lato: 0.3 },
  carillon:  { onda: 'campana', attacco: 0.002, cala: 0.9, tiene: 0, lascia: 0.4, volume: 0.2, eco: 0.45, lato: 0.15 },
  gocce:     { onda: 'campana', attacco: 0.002, cala: 0.35, tiene: 0, lascia: 0.2, volume: 0.12, eco: 0.5, lato: -0.3 },
  ocarina:   { onda: 'quadra', attacco: 0.025, cala: 0.15, tiene: 0.75, lascia: 0.16, volume: 0.24, filtro: 1000, vibrato: 5, eco: 0.5 },
  pozzo:     { onda: 'triangolo', attacco: 0.012, cala: 0.4, tiene: 0.25, lascia: 0.45, volume: 0.22, filtro: 1300, eco: 0.8, lato: -0.45 },
  tappeto:   { onda: 'sega', attacco: 0.35, cala: 0.3, tiene: 0.8, lascia: 0.5, volume: 0.045, filtro: 900, doppia: 9, eco: 0.3 },
  organo:    { onda: 'organo', attacco: 0.02, cala: 0.1, tiene: 0.9, lascia: 0.12, volume: 0.1, eco: 0.3 },
  tromba:    { onda: 'sega', attacco: 0.025, cala: 0.12, tiene: 0.75, lascia: 0.09, volume: 0.24, filtro: 2300, vibrato: 4, doppia: 5, eco: 0.25 },
  corno:     { onda: 'sega', attacco: 0.05, cala: 0.2, tiene: 0.75, lascia: 0.14, volume: 0.23, filtro: 1000, doppia: 6, eco: 0.25 },
  lama:      { onda: 'impulso', attacco: 0.006, cala: 0.18, tiene: 0.6, lascia: 0.08, volume: 0.13, filtro: 4200, vibrato: 5, eco: 0.3 },
  quadra:    { onda: 'quadra', attacco: 0.005, cala: 0.12, tiene: 0.55, lascia: 0.06, volume: 0.11, filtro: 3200, vibrato: 4, eco: 0.22 },
  pizzico:   { onda: 'impulso', attacco: 0.003, cala: 0.14, tiene: 0, lascia: 0.05, volume: 0.1, filtro: 3000, eco: 0.2, lato: 0.35 },
  chitarra:  { onda: 'triangolo', attacco: 0.004, cala: 0.7, tiene: 0, lascia: 0.25, volume: 0.24, eco: 0.2, lato: 0.15 },
  basso:     { onda: 'triangolo', attacco: 0.008, cala: 0.25, tiene: 0.7, lascia: 0.07, volume: 0.25, eco: 0 },
  bassoDuro: { onda: 'sega', attacco: 0.005, cala: 0.16, tiene: 0.5, lascia: 0.05, volume: 0.2, filtro: 900, eco: 0 },
};

const BRANI = {
  // --- Fuori dalla torre ---------------------------------------------------
  // Le quattro note che salgono all'inizio sono il tema della torre: tornano alla sua porta e contro i boss
  titolo: { tempo: 72, misura: 8, forma: 'I A B', daCapo: true,
    strumenti: { voce: { suono: 'flauto' }, arpa: { suono: 'gocce', da: 'a3' }, archi: { suono: 'tappeto', da: 'a3' }, basso: { suono: 'basso', da: 'e2', volume: 0.8 } },
    parti: {
      I: { accordi: 'Dm | Bb | Gm | A', arpa: '1 5 8 0 8 5 8 5', archi: '135/8', basso: '1/8' },
      A: { accordi: 'Dm | Bb | F | C | Dm | Bb | Gm | A', arpa: '1 5 8 0 8 5 8 5', archi: '135/8', basso: '1/6 5/2',
        voce: 'a4/2 d5/2 e5/2 f5/2 | f5/3 e5 d5/4 | c5/2 f5/2 g5/2 a5/2 | g5/3 f5 e5/4 | a4/2 d5/2 e5/2 f5/2 | bb5/3 a5 f5/4 | g5/2 f5/2 e5/2 d5/2 | c#5/4 e5/4' },
      B: { accordi: 'F | C | Gm | Dm | Bb | C | A | A', arpa: '1 5 8 0 8 5 8 5', archi: '135/8', basso: '1/4 5/2 8/2',
        voce: 'a5/3 g5 f5/2 c5/2 | e5/3 f5 g5/4 | bb5/3 a5 g5/2 d5/2 | f5/3 e5 d5/4 | d5/2 f5/2 bb5/2 a5/2 | g5/3 a5 g5/2 e5/2 | a5/6 g5 f5 | e5/4 c#5/4' },
    } },

  // Come dice il documento di design, perde uno strumento ogni due regioni: prima il violino, poi il tamburo, poi il liuto.
  // La parte C si apre con il tamburo da solo: quando manca, lì resta un vuoto
  borgo: { tempo: 80, minore: 'g', trasponi: -2, misura: 8, forma: 'A B C',
    strumenti: { flauto: { suono: 'flauto' }, violino: { suono: 'violino' }, liuto: { suono: 'liuto', da: 'g3' }, basso: { suono: 'basso', da: 'e2', volume: 0.75 } },
    parti: {
      A: { accordi: 'G | D | Em | C | G | Am | D | G', liuto: '1 5 8 5 0 5 8 5', basso: '1/3 5 1/2 5/2', colpi: { tamburo: 'x.....o.x...o...' },
        flauto: 'd5/2 b4 d5 g5/3 f#5 | f#5/2 e5 d5 a4/4 | b4/2 e5 f#5 g5/2 b4/2 | c5/2 e5/2 d5 c5 b4 a4 | b4/2 d5 g5 b5/3 a5 | a5/2 g5 e5 c5/4 | d5 e5 f#5/2 a5/2 f#5/2 | g5/6 ./2',
        violino: 'g4/8 | f#4/4 a4/4 | g4/8 | e4/4 g4/4 | g4/4 d5/4 | c5/4 a4/4 | a4/4 c5/4 | b4/8' },
      B: { accordi: 'Em | Bm | C | G | Am | Em | C | D', liuto: '1 5 8 5 0 5 8 5', basso: '1/3 5 1/2 5/2', colpi: { tamburo: 'x.....o.x..oo...' },
        flauto: 'g5/3 f#5 e5/2 b4/2 | d5/3 e5 f#5/4 | e5/2 c5 d5 e5/2 g5/2 | d5/6 b4/2 | c5/2 a4 b4 c5/2 e5/2 | b4/3 g4 e5/4 | e5/2 f#5/2 g5/2 a5/2 | a5/4 f#5/2 d5/2',
        violino: 'b4/8 | f#4/8 | g4/8 | g4/4 b4/4 | e4/8 | g4/8 | g4/4 c5/4 | f#4/4 a4/4' },
      C: { accordi: 'G | C | G | D', liuto: './8 | 1 5 8 5 0 5 8 5 | 1 5 8 5 0 5 8 5 | 1 5 8 5 0 8 5 3', basso: './8 | 1/4 5/4 | 1/4 5/4 | 1/8', colpi: { tamburo: 'x..ox.x.x.xxx.x.x.....o.x...o...x.....o.x...o...x.....o.x.x.x.x.' },
        violino: './8 | e4/4 g4/4 | d4/4 g4/4 | f#4/8' },
    },
    varianti: { 2: { tempo: 84, senza: ['violino'] }, 3: { tempo: 84, senza: ['violino', 'tamburo'] }, 4: { tempo: 76, senza: ['violino', 'tamburo', 'liuto'] },
      '3t': { tempo: 84, senza: ['violino'] }, '4t': { tempo: 80, senza: ['violino', 'liuto'] } } },   // t: la suonatrice di tamburo è tornata a casa

  casa: { tempo: 66, minore: 'c', misura: 6, forma: 'A B',
    strumenti: { voce: { suono: 'carillon' }, chitarra: { suono: 'chitarra', da: 'g2', volume: 0.7 }, archi: { suono: 'tappeto', da: 'g3', volume: 0.7 } },
    parti: {
      A: { accordi: 'C | G | Am | F | C | F | G | C', chitarra: '1/2 5 8 0 8', archi: '135/6',
        voce: 'e5/2 g5/2 c6/2 | b5/3 a5 g5/2 | a5/2 e5/2 c5/2 | f5/3 g5 a5/2 | g5/2 e5/2 c5/2 | a4/2 c5/2 f5/2 | e5/2 d5/2 b4/2 | c5/6' },
      B: { accordi: 'Am | Em | F | C | Dm | Am | F | G', chitarra: '1/2 5 8 0 8', archi: '135/6',
        voce: 'c6/3 b5 a5/2 | g5/2 e5/2 b4/2 | a4/2 c5/2 f5/2 | e5/4 g5/2 | f5/3 e5 d5/2 | c5/2 e5/2 a5/2 | a5/2 g5/2 f5/2 | d5/4 g5/2' },
    } },

  // Il cimitero: un valzer lento, un po' storto, come di qualcuno che balla da solo
  cimitero: { tempo: 80, misura: 6, forma: 'A A B',
    strumenti: { voce: { suono: 'carillon' }, sotto: { suono: 'pizzico', da: 'a3', volume: 0.7 }, archi: { suono: 'tappeto', da: 'a3' }, basso: { suono: 'basso', da: 'e2', volume: 0.7 } },
    parti: {
      A: { accordi: 'Am | Dm | Am | E | Am | F | E | Am', sotto: './2 35/2 35/2', archi: '135/6', basso: '1/6',
        voce: 'e5/2 c5/2 a4/2 | d5/2 f5/2 a5/2 | c6/2 b5 a5 e5/2 | g#5/4 ./2 | a5/2 e5/2 c5/2 | f5/3 e5 d5/2 | b4/2 e5/2 g#5/2 | a5/4 ./2' },
      B: { accordi: 'F | C | Dm | Am | F | C | E | E', sotto: './2 35/2 35/2', archi: '135/6', basso: '1/4 5/2',
        voce: 'a5/2 c6/2 a5/2 | g5/2 e5/2 c5/2 | f5/2 a5/2 d5/2 | e5/4 c5/2 | a5/2 f5/2 c5/2 | e5/3 f5 g5/2 | g#5/2 b5/2 e5/2 | e5/4 ./2' },
    } },

  // Dalla strega: passi in punta di piedi, e ogni tanto una nota dove non te l'aspetti
  strega: { tempo: 104, misura: 8, swing: 0.22, forma: 'A A B',
    strumenti: { voce: { suono: 'pizzico', volume: 1.5 }, eco2: { suono: 'gocce', da: 'e4', volume: 0.6 }, archi: { suono: 'tappeto', da: 'g3', volume: 0.6 }, basso: { suono: 'basso', da: 'e2', volume: 0.8 } },
    parti: {
      A: { accordi: 'Em | Em | C | B | Em | Am | B | Em', eco2: './6 8 0', archi: '135/8', basso: '1 . 5 . 1 . 5 .',
        voce: 'e5 . g5 . b5 a#5 b5 . | g5 . e5 . d#5/2 e5/2 | c5 . e5 . g5 f#5 g5 . | f#5 . d#5 . b4/2 ./2 | e5 . g5 . b5 a#5 b5 . | c6 . a5 . e5/2 c5/2 | b4 d#5 f#5 a5 g5 f#5 d#5 . | e5/2 b4/2 e5 ./3' },
      B: { accordi: 'Am | Em | F | C | Am | Em | F | B', eco2: './2 5 8 ./2 0 8', archi: '135/8', basso: '1/3 5 1/2 5/2',
        voce: 'a5/3 g5 e5/2 c5/2 | b4/3 e5 g5/4 | a5/2 f5/2 c5/2 a4/2 | g5/3 e5 c5/4 | e5/2 a5/2 c6/2 b5/2 | g5/3 f#5 e5/2 b4/2 | f5/2 a5/2 c6 a5 f5/2 | d#5/2 f#5/2 b5/2 ./2' },
    } },

  // La casa della bambina: una filastrocca
  casetta: { tempo: 90, minore: 'f', misura: 8, forma: 'A B',
    strumenti: { voce: { suono: 'gocce', volume: 1.7 }, sotto: { suono: 'pizzico', da: 'c3' } },
    parti: {
      A: { accordi: 'F | C | Dm | Bb | F | C | Bb,C | F', sotto: '1/2 35/2 5/2 35/2',
        voce: 'c5 f5 a5 f5 c6/2 a5/2 | g5 e5 c5 e5 g5/4 | f5 d5 a4 d5 f5/2 a5/2 | g5 f5 d5 f5 bb5/4 | a5 f5 c5 f5 a5/2 c6/2 | bb5 a5 g5 e5 c5/4 | d5 f5 bb5 f5 e5 g5 bb5 g5 | f5/2 a5/2 f5/4' },
      B: { accordi: 'Dm | Am | Bb | F | Gm | Dm | Bb | C', sotto: '1/2 35/2 5/2 35/2',
        voce: 'f5/2 e5 d5 a5/4 | c5/2 e5/2 a5/4 | bb5 a5 g5 f5 d5/4 | c5/2 f5/2 a5/4 | g5 a5 bb5 g5 d5/4 | f5/2 a5/2 d5/4 | d5 f5 bb5/2 a5/2 g5/2 | g5/2 e5/2 c5/4' },
    } },

  negozio: { tempo: 106, minore: 'c', trasponi: -2, misura: 8, swing: 0.3, forma: 'A B A',
    strumenti: { voce: { suono: 'quadra' }, accordi2: { suono: 'pizzico', da: 'g3', volume: 0.75 }, basso: { suono: 'basso', da: 'g2', volume: 0.8 } },
    parti: {
      A: { accordi: 'C | A7 | Dm7 | G7 | C | A7 | Dm7,G7 | C', accordi2: './2 357/1 ./3 357/1 .', basso: '1/2 3/2 5/2 3/2', colpi: { piatto: 'x...o...x...o...', rullante: '....o.......o...' },
        voce: 'e5 . g5 e5 . c5 d5 e5 | c#5 . e5 g5 . a5/2 g5 | f5 . a5 f5 . d5 e5 f5 | b4 . d5 f5 . g5/2 f5 | e5 . g5 c6 . b5 a5 g5 | a5 . g5 e5 . c#5/2 . | d5 f5 a5 c6 b5 a5 g5 f5 | e5 . c5 . c5/2 ./2' },
      B: { accordi: 'F | Fm | C | A7 | Dm7 | G7 | C,A7 | Dm7,G7', accordi2: './2 135/1 ./3 135/1 .', basso: '1/2 3/2 5/2 3/2', colpi: { piatto: 'x...o...x...o...', rullante: '....o.......o.o.' },
        voce: 'a5/2 . a5 c6/2 a5/2 | ab5/2 . ab5 c6/2 ab5/2 | g5/2 e5 g5 . c6 g5/2 | e5 g5 a5 g5 c#5/4 | d5 f5 . a5 . f5 d5/2 | b4 d5 . f5 . d5 b4/2 | c5 e5 g5 e5 c#5 e5 a5 g5 | f5 d5 a4 d5 b4 d5 g5/2' },
    } },

  fabbro: { tempo: 86, misura: 8, forma: 'A B',
    strumenti: { voce: { suono: 'corno' }, basso: { suono: 'bassoDuro', da: 'c2' }, liuto: { suono: 'liuto', da: 'd3', volume: 0.8 } },
    parti: {
      A: { accordi: 'Dm | Dm | C | Dm | F | C | G | Dm', basso: '1/2 1 5 1/2 5/2', liuto: './2 135/2 ./2 135/2', colpi: { incudine: 'x.....o.x.......', cassa: 'x.......x.......' },
        voce: 'd4/3 e4 f4/2 a4/2 | g4/2 f4 e4 d4/4 | e4/3 f4 g4/2 c5/2 | a4/6 ./2 | c5/3 b4 a4/2 f4/2 | g4/3 a4 g4/2 e4/2 | b4/2 a4/2 g4/2 b4/2 | a4/4 . a4 g4 e4' },
      B: { accordi: 'Am | G | F | C | Dm | G | Am | Am', basso: '1/2 1 5 1/2 5/2', liuto: './2 135/2 ./2 135/2', colpi: { incudine: 'x.....o.x...o...', cassa: 'x.......x.......' },
        voce: 'c5/2 . c5 b4 a4 e4/2 | b4/2 . b4 a4 g4 d4/2 | a4/2 . a4 g4 f4 c4/2 | g4/4 e4/2 c4/2 | f4/2 a4/2 d5/4 | b4/2 d5/2 g4/4 | a4/2 c5/2 e5/2 c5/2 | a4/4 g4/2 e4/2' },
    } },

  // Il grande albero, dove si aprono le skill
  albero: { tempo: 74, minore: 'e', misura: 6, forma: 'A B',
    strumenti: { voce: { suono: 'carillon' }, arpa: { suono: 'gocce', da: 'e4', volume: 0.7 }, archi: { suono: 'tappeto', da: 'e3' }, basso: { suono: 'basso', da: 'e2', volume: 0.5 } },
    parti: {
      A: { accordi: 'Emaj7 | F# | Emaj7 | C#m | Amaj7 | B | C#m | B', arpa: '1 5 7 0 7 5', archi: '1357/6', basso: '1/6',
        voce: 'b5/4 g#5/2 | a#5/6 | b5/2 a#5/2 g#5/2 | e5/6 | c#6/4 a5/2 | b5/4 f#5/2 | g#5/2 e5/2 c#5/2 | d#5/6' },
      B: { accordi: 'Amaj7 | B | G#m | C#m | Amaj7 | F#m | B | B', arpa: '1 5 7 0 7 5', archi: '1357/6', basso: '1/6',
        voce: 'c#6/2 b5/2 a5/2 | f#5/6 | d#6/2 b5/2 g#5/2 | e5/6 | a5/2 g#5/2 c#5/2 | f#5/4 a5/2 | b5/6 | ./6' },
    } },

  // Alla porta della torre, mentre si sceglie la zona
  porta: { tempo: 66, misura: 8, forma: 'A C',
    strumenti: { voce: { suono: 'corno', volume: 0.8 }, alto: { suono: 'gocce', da: 'd4' }, archi: { suono: 'tappeto', da: 'a3', volume: 1.2 }, basso: { suono: 'basso', da: 'd2' } },
    parti: {
      A: { accordi: 'Dm | Dm | Bb | Gm | Dm | C | Bb | A', archi: '135/8', basso: '1 . 1 . 1 . 1 1', colpi: { cassa: 'x...............' },
        voce: 'a3/2 d4/2 e4/2 f4/2 | d4/6 ./2 | d4/2 f4/2 g4/2 bb4/2 | a4/2 g4/2 d4/4 | a3/2 d4/2 f4/2 a4/2 | g4/4 e4/4 | f4/2 e4/2 d4/2 bb3/2 | c#4/4 e4/4' },
      C: { accordi: 'Dm | Dm | Bb | Gm | Dm | C | Bb | A', archi: '135/8', basso: '1 . 1 . 1 . 1 1', alto: '1 3 5 8 5 3 5 3', colpi: { cassa: 'x.......x.....o.', rullante: '............o.oo' },
        voce: 'a4/2 d5/2 e5/2 f5/2 | d5/6 ./2 | d5/2 f5/2 g5/2 bb5/2 | a5/2 g5/2 d5/4 | a4/2 d5/2 f5/2 a5/2 | g5/4 e5/4 | f5/2 e5/2 d5/2 bb4/2 | c#5/4 e5/4' },
    } },

  // --- Dentro la torre -------------------------------------------------------
  // Il primo ingresso in una zona
  introduzione: { tempo: 66, misura: 8, forma: 'A', daCapo: true,
    strumenti: { voce: { suono: 'carillon' }, archi: { suono: 'tappeto', da: 'a2', volume: 1.5 }, basso: { suono: 'basso', da: 'd2', volume: 0.7 } },
    parti: { A: { accordi: 'Dm | Ebmaj7 | Dm | Gm | Bb | Ebmaj7 | Dm | A', archi: '135/8', basso: '1/8', colpi: { cassa: 'x..o............' },
      voce: './4 d5/4 | ./2 g5/2 f5/4 | ./4 a4/4 | bb4/2 d5/2 g4/4 | f5/4 d5/4 | eb5/2 d5/2 bb4/4 | a4/8 | c#5/6 ./2' } } },

  cripta: { tempo: 132, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'lama' }, clave: { suono: 'pizzico', da: 'e3' }, archi: { suono: 'tappeto', da: 'g3' }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'Em | Em | C | B7 | Em | G | Am | B7', clave: '1 5 8 5 0 5 8 5', archi: '135/8', basso: '1 . 1 1 5 . 1 .', colpi: { cassa: 'x.......x.x.....', rullante: '....x.......x...', piatto: 'o.o.o.o.o.o.o.o.' },
        voce: 'e5/2 g5 f#5 e5 b4 e5/2 | g5 a5 b5/2 a5 g5 f#5 e5 | c6/2 b5 a5 g5/2 e5/2 | f#5/2 d#5/2 b4/4 | e5/2 g5 f#5 e5 b4 e5/2 | b5/2 d6 b5 g5/2 d5/2 | c6 b5 a5 g5 e5/2 a5/2 | b5/3 a5 f#5/2 d#5/2' },
      B: { accordi: 'C | D | Em | Em | C | D | B7 | B7', clave: '1 3 5 8 5 3 5 3', archi: '135/8', basso: '1/2 1 1 5/2 1/2', colpi: { cassa: 'x.....x.x.......', rullante: '....x.......x..o', piatto: 'o.o.o.o.o.o.o.o.' },
        voce: 'g5/4 e5/2 c5/2 | a5/4 f#5/2 d5/2 | b5/3 a5 g5 f#5 e5/2 | b4/2 e5/2 g5/2 b5/2 | c6/4 g5/2 e5/2 | d6/4 a5/2 f#5/2 | b5/2 a5/2 f#5/2 d#5/2 | b4 d#5 f#5 a5 b5/4' },
    } },

  fucina: { tempo: 140, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'quadra', volume: 1.1 }, ottoni: { suono: 'corno', da: 'e3', volume: 0.45 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Am | Am | Bb | Am | Am | Dm | E7 | E7', ottoni: '15/3 ./1 15/2 ./2', basso: '1 1 8 1 1 8 1 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x...', incudine: 'x.....x.....x...' },
        voce: 'a4 a4 c5 a4 e5/2 d5 c5 | b4 c5 a4/2 . a4 c5 e5 | f5/2 d5 f5 bb5/2 a5 f5 | e5/3 d5 c5/2 a4/2 | a4 a4 c5 a4 e5/2 g5 e5 | f5/2 a5/2 d5 e5 f5 a5 | g#5/2 e5 g#5 b5/2 g#5 e5 | e5/2 d5 c5 b4/2 g#4/2' },
      B: { accordi: 'F | G | Am | Am | F | G | E7 | E7', ottoni: '135/6 ./2', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x.oo', incudine: 'x.......x.o.....', piatto: '..o...o...o...o.' },
        voce: 'c6/3 a5 f5/2 a5/2 | b5/3 g5 d5/2 g5/2 | c6/2 b5 a5 e5/4 | a5 g5 e5 c5 e5/4 | a5/2 c6 a5 f5/2 c5/2 | b5/2 d6 b5 g5/2 d5/2 | e5 g#5 b5 g#5 d6/2 b5/2 | g#5/4 e5/4' },
    } },

  arena: { tempo: 126, minore: 'd', trasponi: -2, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'corno', volume: 1.1 }, archi: { suono: 'tappeto', da: 'a3' }, chitarra: { suono: 'liuto', da: 'a3', volume: 0.55 }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'D | C | G | D | D | C | G,A | D', chitarra: '135/2 135 135 . 135 135/2', basso: '1/2 5/2 1/2 5/2', archi: '135/8', colpi: { cassa: 'x.....x.x.......', rullante: 'o.o.x.oxo.o.x.oo', mani: '....x.......x...' },
        voce: 'd5/2 a4 d5 f#5/2 a5/2 | g5 g5 e5 c5 g5/4 | b5/2 a5 g5 d5/2 g5/2 | f#5 e5 d5/2 a4/4 | d5/2 a4 d5 f#5/2 a5/2 | c6/2 b5 a5 g5/2 e5/2 | b5 a5 g5 b5 a5 g5 e5 c#5 | d5/2 f#5 a5 d6/4' },
      B: { accordi: 'Bm | G | A | F#m | Bm | G | Em | A', chitarra: '135/2 135 135 . 135 135/2', basso: '1/2 5/2 1/2 5 5', archi: '135/8', colpi: { cassa: 'x.......x.x.....', rullante: 'o.o.x.o.o.o.x.xx', mani: '....x..x....x...' },
        voce: 'b5/2 f#5 b5 d6/2 b5/2 | g5/3 a5 b5/4 | a5/2 e5 a5 c#6/2 a5/2 | f#5/3 g#5 a5/4 | b5 a5 f#5 d5 f#5/2 b5/2 | d6/3 b5 g5/4 | e5/2 g5/2 b5/2 g5/2 | a5/2 c#6/2 e6/4' },
    } },

  castello: { tempo: 152, misura: 6, forma: 'A B A2 B2',
    strumenti: { voce: { suono: 'carillon', volume: 1.15 }, vetri: { suono: 'gocce', da: 'c#5', volume: 0.7 }, archi: { suono: 'violino', da: 'c#4', volume: 0.5 }, contro: { suono: 'violino' }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'F#m | D | A | E | F#m | D | Bm | C#7', archi: './2 35 . 35 .', basso: '1/2 ./4', colpi: { cassa: 'x...........', piatto: '....o...o...' },
        voce: 'c#6/3 b5 a5/2 | f#5/4 a5/2 | c#6/3 d6 e6/2 | b5/6 | a5/3 g#5 f#5/2 | d5/4 f#5/2 | b5/2 d6/2 b5/2 | g#5/4 f5/2' },
      B: { accordi: 'D | E | C#m | F#m | D | E | C#7 | C#7', archi: './2 35 . 35 .', basso: '1/2 ./2 5/2', colpi: { cassa: 'x...........', piatto: '....o...o...' },
        voce: 'a5/2 d6/2 f#6/2 | e6/4 b5/2 | g#5/2 c#6/2 e6/2 | c#6/4 a5/2 | f#5/2 a5/2 d6/2 | b5/4 g#5/2 | c#6/2 b5/2 g#5/2 | f5/4 g#5/2' },
      A2: { accordi: 'F#m | D | A | E | F#m | D | Bm | C#7', vetri: '1 3 5 8 5 3', archi: './2 35 . 35 .', basso: '1/2 5/2 5/2', colpi: { cassa: 'x.......o...', rullante: '....o...o.o.', piatto: 'o.o.o.o.o.o.' },
        contro: 'f#4/6 | a4/6 | e4/4 a4/2 | g#4/6 | c#5/6 | a4/6 | f#4/4 b4/2 | g#4/6',
        voce: 'c#6/3 b5 a5/2 | f#5/4 a5/2 | c#6/3 d6 e6/2 | b5/6 | a5/3 g#5 f#5/2 | d5/4 f#5/2 | b5/2 d6/2 b5/2 | g#5/4 f5/2' },
      B2: { accordi: 'D | E | C#m | F#m | D | E | C#7 | C#7', vetri: '1 3 5 8 5 3', archi: './2 35 . 35 .', basso: '1/2 5/2 5/2', colpi: { cassa: 'x.......o...', rullante: '....o...o.oo', piatto: 'o.o.o.o.o.o.' },
        contro: 'f#4/6 | g#4/6 | g#4/4 c#5/2 | a4/6 | d5/6 | b4/6 | g#4/6 | f4/4 b4/2',
        voce: 'a5/2 d6/2 f#6/2 | e6/4 b5/2 | g#5/2 c#6/2 e6/2 | c#6/4 a5/2 | f#5/2 a5/2 d6/2 | b5/4 g#5/2 | c#6/2 b5/2 g#5/2 | f5/4 g#5/2' },
    } },

  osservatorio: { tempo: 126, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'lama', volume: 0.9 }, ruote: { suono: 'gocce', da: 'g4', volume: 0.8 }, archi: { suono: 'tappeto', da: 'g3', volume: 1.2 }, basso: { suono: 'basso', da: 'eb2' } },
    parti: {
      A: { accordi: 'Gm | Eb | Bb | F | Gm | Eb | Cm | D7', ruote: '1 5 3 5 8 5 3 5', archi: '135/8', basso: '1 . . 1 5 . 1 .', colpi: { cassa: 'x.....x...x.....', rullante: '....o.......x...', ticchettio: 'x.o.x.o.x.o.x.o.' },
        voce: 'd5 g5 a5 bb5 . a5 g5/2 | bb5 g5 eb5 g5 . f5 eb5/2 | d5 f5 bb5 d6 . c6 bb5/2 | a5/2 c6 a5 f5/4 | d5 g5 a5 bb5 . d6 bb5/2 | g5 bb5 eb6 d6 . bb5 g5/2 | eb6/2 d6 c6 g5/2 eb5/2 | f#5/2 a5/2 d5/4' },
      B: { accordi: 'Eb | F | Dm | Gm | Eb | F | D7 | D7', ruote: '1 5 3 5 8 5 3 5', archi: '135/8', basso: '1/2 1 1 5/2 1/2', colpi: { cassa: 'x.......x.......', rullante: '....x.......x.o.', ticchettio: 'x.o.x.o.x.o.x.oo' },
        voce: 'g5/4 bb5/2 eb6/2 | c6/4 a5/2 f5/2 | d6/3 a5 f5/2 a5/2 | bb5/6 g5/2 | eb6/2 d6 bb5 g5/2 bb5/2 | c6/2 a5 c6 f5/4 | f#5 a5 c6 a5 d6/2 c6/2 | a5/4 f#5/4' },
    } },

  // Un galop da avanspettacolo: allegro, anzi troppo. Gli applausi arrivano sempre nello stesso punto
  teatro: { tempo: 150, minore: 'f', trasponi: -2, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'tromba', volume: 0.9 }, pianino: { suono: 'pizzico', da: 'a3', volume: 1.1 }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'F | F | C | C7 | Gm | C7 | F,C | F', pianino: '. 135 . 135 . 135 . 135', basso: '1/2 5/2 1/2 5/2', colpi: { cassa: 'x.......x.......', rullante: '..o...o...o.x.o.', mani: '............x.x.' },
        voce: 'f5 a5 c6 a5 f5/2 c5/2 | f5 a5 c6 d6 c6/2 a5/2 | e5 g5 bb5 g5 e5/2 c5/2 | e5 g5 c6 bb5 g5/4 | bb5 a5 bb5 d6 g5/2 bb5/2 | c6 bb5 g5 e5 c5/4 | a5 c6 f6 c6 bb5 g5 e5 g5 | f5/2 a5/2 f6/4' },
      B: { accordi: 'Bb | F | C7 | Dm | Bb | F | G7 | C7', pianino: '. 135 . 135 . 135 . 135', basso: '1 . 5 . 1 . 5 3', colpi: { cassa: 'x.......x.......', rullante: 'o.oxo.oxo.oxo.oo', piatto: 'x...............' },
        voce: 'd6/3 bb5 f5/2 bb5/2 | c6/3 a5 f5/4 | g5 a5 bb5 c6 e6/2 c6/2 | d6/2 a5/2 f5/4 | d6 d6 f6 d6 bb5/2 d6/2 | c6 c6 f6 c6 a5/4 | b5/2 d6/2 g5/2 b5/2 | c6/2 bb5/2 g5/2 e5/2' },
    } },

  // Il corteo che entra in aula: passo lento, ottoni e tamburo. Al secondo giro i corni si uniscono alla tromba
  tribunale: { tempo: 96, misura: 8, forma: 'A A2 B',
    strumenti: { voce: { suono: 'tromba', volume: 0.95 }, contro: { suono: 'corno', volume: 0.75 }, ottoni: { suono: 'corno', da: 'e3', volume: 0.4 }, basso: { suono: 'bassoDuro', da: 'c2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Cm | Fm | Cm | G | Ab | Fm | Ddim | G7', ottoni: '135/2 . 135 135/2 135/2', basso: '1/3 1 5/2 1/2', colpi: { cassa: 'x.......x.......', tamburo: 'x.....o.x...o...', rullante: '....x.oo....xooo' },
        voce: 'g4/3 c5 eb5/3 d5 | c5/2 ab4/2 f5/4 | eb5/3 d5 c5/2 g4/2 | b4/2 d5/2 g4/4 | c5/3 eb5 ab5/3 g5 | f5/2 c5/2 ab5/4 | f5/3 ab5 d5/2 f5/2 | g5/3 f5 d5/2 b4/2' },
      A2: { accordi: 'Cm | Fm | Cm | G | Ab | Fm | Ddim | G7', ottoni: '135/2 . 135 135/2 135/2', basso: '1/3 1 5/2 1/2', colpi: { cassa: 'x.......x.......', tamburo: 'x.....o.x...o...', rullante: 'o.oox.oo....xooo' },
        contro: 'eb4/4 g4/4 | f4/4 ab4/4 | g4/4 eb4/4 | d4/4 b3/4 | ab4/4 c5/4 | ab4/4 c5/4 | f4/4 ab4/4 | g4/4 f4/4',
        voce: 'g4/3 c5 eb5/3 d5 | c5/2 ab4/2 f5/4 | eb5/3 d5 c5/2 g4/2 | b4/2 d5/2 g4/4 | c5/3 eb5 ab5/3 g5 | f5/2 c5/2 ab5/4 | f5/3 ab5 d5/2 f5/2 | g5/3 f5 d5/2 b4/2' },
      B: { accordi: 'Ab | Bb | Eb | Cm | Fm | Cm | Db | G7', ottoni: '135/3 135 135/4', basso: '1/2 1 1 5/2 1/2', colpi: { cassa: 'x.......x.....x.', tamburo: 'x...o...x...o...', rullante: '....x.oo....xoxo', piatto: 'x.......o.......' },
        contro: 'c5/4 eb5/4 | d5/4 bb4/4 | bb4/4 bb4/4 | c5/4 g4/4 | ab4/4 c5/4 | g4/4 g4/4 | ab4/4 f5/4 | d5/4 b4/4',
        voce: 'eb5/3 ab5 c6/3 bb5 | bb5/2 f5/2 d5/4 | g5/3 bb5 eb5/2 g5/2 | g5/3 f5 eb5/2 c5/2 | c5/3 f5 ab5/2 c6/2 | c6/2 g5/2 eb5/4 | f5/3 ab5 db6/3 c6 | b5/4 g5/2 d5/2' },
    } },

  // La serra: d'estate un flauto in maggiore, poi la stessa melodia gela, in minore e su un carillon
  giardino: { tempo: 100, minore: 'g', misura: 6, forma: 'A A2 B B2',
    strumenti: { voce: { suono: 'flauto' }, gelo: { suono: 'carillon', volume: 1.1 }, contro: { suono: 'violino', volume: 0.8 }, liuto: { suono: 'liuto', da: 'g3' }, gocce: { suono: 'gocce', da: 'g4', volume: 0.9 }, archi: { suono: 'tappeto', da: 'g3', volume: 0.8 }, basso: { suono: 'basso', da: 'e2', volume: 0.85 } },
    parti: {
      A: { accordi: 'G | C | Am | D | G | Em | C | D', liuto: '1 5 8 0 8 5', basso: '1/4 5/2', colpi: { tamburo: 'x...o...o...', rullante: '....o...o.oo' },
        voce: 'd5/2 g5/2 b5/2 | c6/3 b5 g5/2 | a5/2 e5/2 c5/2 | f#5/4 a5/2 | b5/3 a5 g5/2 | e5/2 g5/2 b5/2 | c6/2 b5/2 a5/2 | f#5/3 e5 d5/2' },
      A2: { accordi: 'G | C | Am | D | G | Em | Am,D | G', liuto: '1 5 8 0 8 5', basso: '1/4 5/2', colpi: { tamburo: 'x...o...o...', rullante: '....o...o.oo' },
        contro: 'b4/6 | e5/6 | c5/6 | a4/6 | d5/6 | g4/4 b4/2 | c5/3 d5/3 | b4/6',
        voce: 'd5/2 g5/2 b5/2 | c6/3 b5 g5/2 | a5/2 e5/2 c5/2 | f#5/4 a5/2 | b5/3 a5 g5/2 | e5/2 g5/2 b5/2 | c6 b5 a5 f#5 e5 d5 | g5/6' },
      B: { accordi: 'Gm | Cm | Am | D | Gm | Eb | Cm | D', gocce: '1 5 8 0 8 5', archi: '135/6', basso: '1/6', colpi: { ticchettio: 'x...o...o...' },
        gelo: 'd5/2 g5/2 bb5/2 | c6/3 bb5 g5/2 | a5/2 e5/2 c5/2 | f#5/4 a5/2 | bb5/3 a5 g5/2 | eb5/2 g5/2 bb5/2 | c6/2 bb5/2 a5/2 | f#5/3 eb5 d5/2' },
      B2: { accordi: 'Gm | Cm | F | Bb | Eb | Cm | D | D7', gocce: '1 5 8 0 8 5', archi: '135/6', basso: '1/4 5/2', colpi: { ticchettio: 'x...o...o...', tamburo: 'x...........' },
        contro: 'g4/6 | eb5/6 | c5/6 | d5/6 | bb4/6 | c5/6 | a4/6 | f#4/4 a4/2',
        gelo: 'g5/4 bb5/2 | eb6/3 d6 c6/2 | a5/2 c6/2 f6/2 | d6/4 bb5/2 | g5/2 bb5/2 eb6/2 | c6/3 bb5 g5/2 | f#5/2 a5/2 d6/2 | c6/2 a5/2 f#5/2' },
    } },

  // Il pozzo: un'ocarina ci canta dentro e l'acqua risponde. La moneta salta di un'ottava e poi scende, un gradino più giù ogni due battute.
  // A è l'orlo, con le corde e il secchio; B il fondo, dove l'eco ripete ogni frase più in basso
  pozzo: { tempo: 128, misura: 8, forma: 'A A2 B B2',
    strumenti: { voce: { suono: 'ocarina' }, eco2: { suono: 'pozzo', volume: 1.2 }, contro: { suono: 'violino', volume: 0.9 }, corda: { suono: 'liuto', da: 'f3', volume: 0.9 }, gocce: { suono: 'gocce', da: 'f4' }, archi: { suono: 'tappeto', da: 'f3' }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'Bbm | Ebm | Ab | Db | Gb | Cdim | F7 | Bbm', corda: '8 5 3 8 5 3 8 5', basso: '1/3 5/3 1/2', colpi: { cassa: 'x.....x.....x...', rullante: '....x.......x..o', moneta: '..x.............................', goccia: '........................x...o...' },
        voce: 'f5 f6/3 db6/2 bb5/2 | gb5/3 bb5/3 ./2 | eb5 eb6/3 c6/2 ab5/2 | f5/3 ab5/3 ./2 | db5 db6/3 bb5/2 gb5/2 | eb5/3 gb5/3 ./2 | c5 c6/3 a5/2 eb5/2 | db5/2 c5/2 bb4/4',
        eco2: './8 | ./4 gb4/2 bb4/2 | ./8 | ./4 f4/2 ab4/2 | ./8 | ./4 eb4/2 gb4/2 | ./8 | ./4 f4/2 bb3/2' },
      A2: { accordi: 'Bbm | Ebm | Ab | Db | Gb | Cdim | F7 | Bbm', corda: '8 5 3 8 5 3 8 5', archi: '135/8', basso: '1/3 5/3 1 5', colpi: { cassa: 'x.....x.....x...', rullante: '....x..o....x.oo', piatto: 'x.o.o.o.x.o.o.o.', moneta: '..x.............................', goccia: '........................x...o...' },
        contro: 'db5/8 | bb4/8 | c5/8 | ab4/8 | bb4/8 | gb4/8 | a4/4 c5/4 | bb4/8',
        voce: 'f5 f6/3 db6/2 bb5/2 | gb5/3 bb5 eb6/2 bb5/2 | eb5 eb6/3 c6/2 ab5/2 | f5/3 ab5 db6/2 ab5/2 | db5 db6/3 bb5/2 gb5/2 | eb5 gb5 c6/2 eb6/2 c6/2 | a5 c6 eb6 c6 a5/2 f5/2 | bb5/6 ./2',
        eco2: './8 | ./8 | ./8 | ./8 | ./8 | ./8 | ./8 | ./4 f4/2 bb3/2' },
      B: { accordi: 'Gb | Ab | Fm | Bbm | Ebm | Bbm | Cdim | F7', gocce: '0 . . 8 . . 5 .', archi: '135/8', basso: '1/3 1/3 5/2', colpi: { cassa: 'x.....x.........', ticchettio: '....x.......x...', goccia: 'x.........o.....' },
        voce: 'bb5 db6 bb5/2 ./4 | ab5 c6 ab5/2 ./4 | c6 ab5 f5/2 ./4 | db6 bb5 f5/2 ./4 | gb5/3 bb5 eb6/4 | db6/3 bb5 f5/4 | eb5/2 gb5/2 c6/4 | a5/2 c6/2 f5/4',
        eco2: './4 bb4 db5 bb4/2 | ./4 ab4 c5 ab4/2 | ./4 c5 ab4 f4/2 | ./4 db5 bb4 f4/2 | ./8 | ./4 f4/2 bb4/2 | ./8 | ./4 a4/2 c5/2' },
      B2: { accordi: 'Gb | Ab | Fm | Bbm | Ebm | Bbm | C7 | F7', gocce: '0 . . 8 . . 5 .', corda: '1 5 8 1 5 8 1 5', archi: '135/8', basso: '1/3 1/3 5 1', colpi: { cassa: 'x.....x...x.....', rullante: '....x.......x.oo', piatto: 'o...o...o...o...', goccia: 'x.........o.....' },
        contro: './8 | ./8 | ./8 | ./8 | bb4/8 | db5/8 | c5/4 bb4/4 | a4/4 c5/4',
        voce: 'bb5 db6 bb5/2 ./4 | ab5 c6 ab5/2 ./4 | c6 ab5 f5/2 ./4 | db6 bb5 f5/2 ./4 | gb5 bb5 eb6 gb6 eb6/4 | f6/3 db6 bb5/4 | e5 g5 bb5/2 c6/2 g5/2 | a5/2 c6/2 eb6/4',
        eco2: './4 bb4 db5 bb4/2 | ./4 ab4 c5 ab4/2 | ./4 c5 ab4 f4/2 | ./4 db5 bb4 f4/2 | ./8 | ./8 | ./8 | ./4 c5 a4 f4/2' },
    } },

  // Il tema dei guardiani è uno solo: ogni zona lo suona a modo suo
  guardiano: { tempo: 150, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'lama', volume: 1.1 }, sotto: { suono: 'corno', da: 'g3', volume: 0.5 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Cm | Cm | Ab | G | Cm | Eb | Fm | G', sotto: '15/1 ./2 15/1 ./2 15/2', basso: '1 1 1 5 1 1 8 5', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x...', piatto: 'x.o.o.o.o.o.o.o.' },
        voce: 'c5 c5 eb5 c5 g5/2 f5 eb5 | d5 eb5 c5/2 . c5 d5 eb5 | c5 eb5 ab5/2 g5 f5 eb5/2 | d5/2 b4/2 g4/4 | c5 c5 eb5 c5 g5/2 c6 bb5 | bb5/2 g5 eb5 g5/2 bb5/2 | ab5 g5 f5 eb5 f5/2 ab5/2 | g5/3 f5 d5/2 b4/2' },
      B: { accordi: 'Ab | Bb | Gm | Cm | Fm | Cm | D7 | G7', sotto: '135/6 ./2', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x.xx', piatto: 'x.o.o.o.o.o.o.o.' },
        voce: 'c6/3 ab5 eb5/4 | d6/3 bb5 f5/4 | bb5/2 g5/2 d5/2 g5/2 | eb5/2 g5/2 c6/4 | ab5 g5 f5 c5 f5/4 | g5 f5 eb5 c5 eb5/4 | f#5/2 a5/2 c6/2 a5/2 | b5/4 g5/2 f5/2' },
    },
    varianti: {
      fucina: { trasponi: -3, tempo: 144, strumenti: { voce: { suono: 'corno', volume: 1.2 } }, colpi: { incudine: 'x...o.x...x.o...' } },
      arena: { trasponi: 2, tempo: 156, strumenti: { voce: { suono: 'tromba' } }, colpi: { mani: '....x..x....x...' } },
      castello: { trasponi: 1, strumenti: { voce: { suono: 'carillon', volume: 1.4 }, sotto: { suono: 'violino', da: 'g4', volume: 0.7 } } },
      osservatorio: { trasponi: -2, strumenti: { voce: { suono: 'quadra', volume: 1.1 }, sotto: { suono: 'gocce', da: 'g4', volume: 1 } }, colpi: { ticchettio: 'x.o.x.o.x.o.x.o.' } },
      teatro: { trasponi: 3, tempo: 158, strumenti: { voce: { suono: 'corno', volume: 1.1 }, sotto: { suono: 'pizzico', da: 'g3', volume: 1 } }, colpi: { mani: '....x.......x...' } },
      tribunale: { trasponi: -5, tempo: 136, strumenti: { voce: { suono: 'tromba', volume: 1 }, sotto: { suono: 'organo', da: 'g3', volume: 0.9 } }, colpi: { martelletto: 'x...........x...' } },
      giardino: { trasponi: 4, tempo: 146, strumenti: { voce: { suono: 'lama', volume: 1 }, sotto: { suono: 'liuto', da: 'g3', volume: 1.1 } }, colpi: { tamburo: 'x.....x.x...o...' } },
      pozzo: { trasponi: -1, tempo: 148, strumenti: { voce: { suono: 'ocarina', volume: 1.1 }, sotto: { suono: 'pozzo', da: 'g3', volume: 0.9 } }, colpi: { goccia: '......x.......o.', moneta: 'x...............' } },
      stazione: { trasponi: -7, tempo: 150, strumenti: { voce: { suono: 'tromba', volume: 0.9 }, sotto: { suono: 'corno', da: 'd3', volume: 0.5 } }, colpi: { tamburo: 'x.o.....x.o.....', ticchettio: 'x...x...x...x...' } },
      casa: { trasponi: -4, tempo: 140, strumenti: { voce: { suono: 'carillon', volume: 1.4 } }, colpi: { tamburo: 'x.....o.x...o...' } },
      cima: { trasponi: -6, tempo: 132, strumenti: { voce: { suono: 'organo', volume: 1.15 }, sotto: { suono: 'corno', da: 'd3', volume: 0.45 } }, colpi: { moneta: 'x...............' } },
      centrale: { trasponi: -2, tempo: 138, strumenti: { voce: { suono: 'corno', volume: 1.2 }, sotto: { suono: 'organo', da: 'g3', volume: 0.9 } }, colpi: { ticchettio: 'x.o.x.o.x.o.x.o.' } },
      mezzanino: { trasponi: 5, tempo: 142, strumenti: { voce: { suono: 'ocarina', volume: 1.1 }, sotto: { suono: 'pizzico', da: 'g3', volume: 1 } }, colpi: { ticchettio: 'x.o.x.o.x.o.x.o.' } },
      fondamenta: { trasponi: -7, tempo: 134, strumenti: { voce: { suono: 'corno', volume: 1.15 }, sotto: { suono: 'organo', da: 'c3', volume: 0.5 } }, colpi: { incudine: 'x.......o...x...' } },
    } },

  bossCripta: { tempo: 156, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'organo', volume: 1.5 }, archi: { suono: 'organo', da: 'a3', volume: 0.42 }, clave: { suono: 'pizzico', da: 'd4', volume: 0.8 }, basso: { suono: 'bassoDuro', da: 'd2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Dm | Bb | Gm | A | Dm | F | Gm | A', archi: '135/8', clave: '1 5 3 5 8 5 3 5', basso: '1 1 8 1 1 8 1 5', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', piatto: 'x.o.o.o.o.o.o.o.' },
        voce: 'a4 d5 e5 f5 a5/2 f5/2 | g5 f5 d5 bb4 d5/4 | bb4 d5 g5 a5 bb5/2 g5/2 | a5 g5 e5 c#5 e5/4 | a4 d5 e5 f5 a5/2 d6/2 | c6/2 a5 c6 f5/4 | bb5 a5 g5 f5 g5/2 bb5/2 | a5/4 c#6/2 e5/2' },
      B: { accordi: 'Bb | C | Am | Dm | Gm | Dm | E7 | A7', archi: '135/8', clave: '8 5 3 5 8 5 3 5', basso: '1/2 1 1 5/2 8/2', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x.xx', piatto: 'x...o...o...o...' },
        voce: 'd6/4 bb5/2 f5/2 | e6/3 c6 g5/4 | c6/2 a5 c6 e5/4 | f5/2 a5/2 d6/4 | bb5 a5 g5 d5 g5/4 | a5 g5 f5 d5 f5/4 | g#5/2 b5/2 e5/2 g#5/2 | a5/2 c#6/2 e6/2 c#6/2' },
    } },

  bossFucina: { tempo: 116, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'corno', volume: 1.25 }, sega: { suono: 'quadra', da: 'e3', volume: 0.55 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.25 } },
    parti: {
      A: { accordi: 'Em | Em | F | Em | Em | G | F#dim | B7', sega: '1 1 5 1 1 5 1 1', basso: '1/2 1/1 1/1 1/2 5/2', colpi: { cassa: 'x..x..x.x..x..x.', rullante: '........x.......', incudine: 'x...x...x...x.o.', piatto: 'o.ooo.ooo.ooo.oo' },
        voce: 'e4 . e4 . g4/2 f4/2 | e4/3 b3 e4/4 | f4 . f4 . a4/2 c5/2 | b4/3 a4 g4/4 | b3 e4 f#4 g4 b4/2 e5/2 | d5/3 b4 g4/4 | c5/2 a4/2 f#4/2 a4/2 | b4/2 d#5/2 f#5/4' },
      B: { accordi: 'Am | Em | C | B7 | Am | Em | F | B7', sega: '1 5 8 5 1 5 8 5', basso: '1 1 1 1 5 5 1 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x.oo', incudine: 'x.......x.......', piatto: 'o.ooo.ooo.ooo.oo' },
        voce: 'c5/2 e5 c5 a4/4 | b4/2 e5 b4 g4/4 | e5/2 g5 e5 c5/4 | d#5/2 f#5/2 b4/4 | a5/2 g5 e5 c5/2 e5/2 | g5/2 f#5 e5 b4/4 | a4 c5 f5 a5 c6/2 a5/2 | b5/4 a5/2 f#5/2' },
    } },

  bossArena: { tempo: 160, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'tromba', volume: 1.1 }, chitarra: { suono: 'liuto', da: 'e3', volume: 0.55 }, basso: { suono: 'basso', da: 'e2' } },
    parti: {
      A: { accordi: 'E | F | G | F | E | Am | F | E', chitarra: '135 135 . 135 135 . 135 135', basso: '1/3 1/3 5/2', colpi: { cassa: 'x.....x.....x...', rullante: 'o.o.o.x.o.o.x.oo', mani: 'x.....x.....x.x.' },
        voce: 'e5 f5 g#5 a5 b5/2 g#5/2 | a5 g5 f5 e5 c5/4 | b5/2 d6 b5 g5/2 b5/2 | c6 b5 a5 g5 f5/4 | e5 f5 g#5 b5 e6/2 b5/2 | c6/2 e6 c6 a5/4 | a5 g5 f5 a5 c6/2 a5/2 | g#5/3 f5 e5/4' },
      B: { accordi: 'Am | G | F | E | Am | G | F | E', chitarra: '135/2 135 135 135/2 135 135', basso: '1 1 5 1 1 5 1 5', colpi: { cassa: 'x...x...x...x...', rullante: '....x..x....x.xx', mani: '..x...x...x...x.' },
        voce: 'e5 a5 b5 c6 e6/4 | d6 b5 a5 b5 g5/4 | c6 a5 g5 a5 f5/4 | b5 g#5 f5 g#5 e5/4 | e5 a5 b5 c6 e6/2 c6/2 | b5/2 d6/2 g5/4 | a5/2 c6/2 f5/2 a5/2 | g#5/2 b5/2 e6/4' },
    } },

  bossCastello: { tempo: 176, misura: 6, forma: 'A B A2 B2', daCapo: true,
    strumenti: { voce: { suono: 'carillon', volume: 1.2 }, doppio: { suono: 'violino', volume: 1.3 }, vetri: { suono: 'gocce', da: 'g#4', volume: 0.8 }, archi: { suono: 'violino', da: 'g#3', volume: 0.6 }, basso: { suono: 'bassoDuro', da: 'e2' } },
    parti: {
      A: { accordi: 'C#m | A | F#m | G#7 | C#m | E | F#m | G#7', archi: './2 135 . 135 .', basso: '1/2 5 . 5 .', vetri: '1 5 3 5 8 5', colpi: { cassa: 'x...........', rullante: '....o...o...' },
        voce: 'g#5/2 c#6 d#6 e6/2 | c#6/2 a5/2 e5/2 | c#6/2 f#5 g#5 a5/2 | g#5/2 d#5/2 c5/2 | g#5/2 c#6 d#6 e6/2 | b5/2 e6/2 g#5/2 | a5/2 c#6/2 f#6/2 | d#6/4 c6/2' },
      B: { accordi: 'A | B | G#m | C#m | F#m | D#dim | G#7 | G#7', archi: './2 135 . 135 .', basso: '1/2 5 . 5 .', vetri: '8 5 3 5 8 5', colpi: { cassa: 'x.....x.....', rullante: '....o...o.o.' },
        voce: 'c#6/3 b5 a5/2 | d#6/3 c#6 b5/2 | b5/2 d#6/2 g#5/2 | c#6/2 e6/2 g#5/2 | a5/2 g#5 f#5 c#5/2 | f#5/2 a5/2 d#6/2 | c6/2 d#6/2 g#5/2 | f#5/2 d#5/2 c5/2' },
      A2: { accordi: 'C#m | A | F#m | G#7 | C#m | E | F#m | G#7', archi: './2 135 . 135 .', basso: '1 1 5 1 5 1', vetri: '1 5 3 5 8 5', colpi: { cassa: 'x.....x.....', rullante: '....x...x...', piatto: 'x.o.o.o.o.o.' },
        doppio: 'g#4/2 c#5 d#5 e5/2 | c#5/2 a4/2 e4/2 | c#5/2 f#4 g#4 a4/2 | g#4/2 d#4/2 c4/2 | g#4/2 c#5 d#5 e5/2 | b4/2 e5/2 g#4/2 | a4/2 c#5/2 f#5/2 | d#5/4 c5/2',
        voce: 'g#5/2 c#6 d#6 e6/2 | c#6/2 a5/2 e5/2 | c#6/2 f#5 g#5 a5/2 | g#5/2 d#5/2 c5/2 | g#5/2 c#6 d#6 e6/2 | b5/2 e6/2 g#5/2 | a5/2 c#6/2 f#6/2 | d#6/4 c6/2' },
      B2: { accordi: 'A | B | G#m | C#m | F#m | D#dim | G#7 | G#7', archi: './2 135 . 135 .', basso: '1 1 5 1 5 1', vetri: '8 5 3 5 8 5', colpi: { cassa: 'x.....x.....', rullante: '....x...x.xx', piatto: 'x.o.o.o.o.o.' },
        doppio: 'c#5/3 b4 a4/2 | d#5/3 c#5 b4/2 | b4/2 d#5/2 g#4/2 | c#5/2 e5/2 g#4/2 | a4/2 g#4 f#4 c#4/2 | f#4/2 a4/2 d#5/2 | c5/2 d#5/2 g#4/2 | f#4/2 d#4/2 c4/2',
        voce: 'c#6/3 b5 a5/2 | d#6/3 c#6 b5/2 | b5/2 d#6/2 g#5/2 | c#6/2 e6/2 g#5/2 | a5/2 g#5 f#5 c#5/2 | f#5/2 a5/2 d#6/2 | c6/2 d#6/2 g#5/2 | f#5/2 d#5/2 c5/2' },
    } },

  bossOsservatorio: { tempo: 148, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'lama', volume: 1.15 }, stelle: { suono: 'gocce', da: 'f4' }, archi: { suono: 'tappeto', da: 'f3', volume: 1.6 }, basso: { suono: 'bassoDuro', da: 'eb2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Fm | Db | Ab | Eb | Fm | Db | Bbm | C7', stelle: '8 5 3 5 8 5 3 5', archi: '135/8', basso: '1 1 8 1 1 8 1 1', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x...', ticchettio: 'x.o.x.o.x.o.x.o.' },
        voce: 'c5 f5 g5 ab5 c6/4 | db6/2 c6 ab5 f5/4 | eb5 ab5 bb5 c6 eb6/4 | db6/2 bb5 g5 eb5/4 | c5 f5 g5 ab5 c6/2 f6/2 | f6/2 db6 ab5 f5/4 | db6 c6 bb5 f5 bb5/2 db6/2 | c6/4 g5/2 e5/2' },
      B: { accordi: 'Db | Eb | Cm | Fm | Db | Eb | C7 | C7', stelle: '1 3 5 8 5 3 5 8', archi: '135/8', basso: '1/2 1 1 5/2 8/2', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x.xx', piatto: 'x.......o.......', ticchettio: 'x.o.x.o.x.o.x.o.' },
        voce: 'f5/2 ab5/2 db6/4 | g5/2 bb5/2 eb6/4 | eb6/2 c6 g5 eb5/4 | c6/2 ab5 f5 c5/4 | ab5 db6 f6 db6 ab5/4 | bb5 eb6 db6 bb5 g5/4 | e5 g5 bb5 g5 c6/2 bb5/2 | g5/2 e5/2 c5/4' },
    } },

  // Un tango: due passi avanti, uno indietro, e chi conduce è lui
  bossTeatro: { tempo: 132, misura: 8, forma: 'A A B', daCapo: true,
    strumenti: { voce: { suono: 'violino', volume: 2.1 }, mantice: { suono: 'organo', da: 'e3', volume: 0.6 }, pianino: { suono: 'pizzico', da: 'a4', volume: 0.8 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Am | Am | Dm | Am | F | Dm | B7 | E7', mantice: '135/3 135 135/2 135/2', pianino: './2 8 5 . 3 5 .', basso: '1/3 1 5/2 1/2', colpi: { cassa: 'x.....x.x...x...', rullante: '..............xx', mani: '........x.......' },
        voce: 'a5/3 g#5 a5 b5 c6/2 | e5/2 c6 b5 a5/4 | d6/3 c6 b5 a5 f5/2 | e5/2 a5/2 c6/4 | c6/3 b5 a5 f5 c5/2 | d5 f5 a5 d6 f6/2 d6/2 | d#6/2 b5/2 a5/2 f#5/2 | g#5 b5 d6 b5 e6/4' },
      B: { accordi: 'F | G | Em | Am | Dm | Am | B7 | E7', mantice: '135/2 135/2 135/2 135/2', pianino: '8 5 3 5 8 5 3 5', basso: '1 1 5 1 8 1 5 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x.xx', piatto: 'x.o.o.o.x.o.o.o.' },
        voce: 'a5/2 c6/2 f6/4 | d6/3 b5 g5/4 | g5 b5 e6 b5 g5/4 | c6/2 b5 a5 e5/4 | f5 a5 d6 a5 f5/2 d6/2 | e6/2 c6/2 a5/4 | f#5 a5 b5 d#6 f#6/2 d#6/2 | e6/4 d6/2 b5/2' },
    } },

  // La sentenza: il martelletto batte dalla prima all'ultima battuta, e a ogni parte si aggiunge qualcuno.
  // Il motivo del Giudice sale di una quinta e ricade storto (eb bb a gb): lo dice il corno da solo, poi la tromba, poi tutti
  bossTribunale: { tempo: 120, misura: 8, forma: 'A B A2 C', daCapo: true,
    strumenti: { cupa: { suono: 'corno', volume: 1.05 }, voce: { suono: 'tromba' }, canne: { suono: 'organo', da: 'eb3', volume: 0.45 }, ottoni: { suono: 'corno', da: 'eb3', volume: 0.45 }, basso: { suono: 'bassoDuro', da: 'eb2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Ebm | Ebm | Cb | Bb7 | Ebm | Abm | F7 | Bb7', canne: '135/8', basso: '1/3 1 1/2 5/2', colpi: { martelletto: 'x.......x.......', cassa: 'x.......x.......' },
        cupa: 'eb4/3 bb4 a4/2 gb4/2 | f4/3 gb4 eb4/4 | eb4/3 b4 bb4/2 gb4/2 | f4/3 ab4 d4/4 | eb4/3 bb4 a4/2 gb4/2 | ab4/3 b4 eb5/4 | eb5/3 c5 a4/2 f4/2 | bb4/4 d5/2 f5/2' },
      B: { accordi: 'Abm | Db7 | Gb | Cb | Abm | Ebm | F7 | Bb7', canne: '135/8', ottoni: '135/4 135/4', basso: '1/2 1 1 5/2 1/2', colpi: { martelletto: 'x.......x.......', cassa: 'x.....x.x.......', rullante: '....o.......x.oo' },
        voce: 'eb5/3 ab5 b5/2 ab5/2 | ab5/2 f5/2 db5/4 | db5/3 gb5 bb5/2 gb5/2 | gb5/2 eb5/2 b4/4 | ab4/2 b4/2 eb5/2 ab5/2 | gb5/3 f5 eb5/2 bb4/2 | a4/2 c5/2 eb5/2 a5/2 | ab5/3 f5 d5/2 bb4/2' },
      A2: { accordi: 'Ebm | Ebm | Cb | Bb7 | Ebm | Abm | F7 | Bb7', canne: '135/8', ottoni: '135/2 . 135 135/2 135/2', basso: '1 1 1 1 5 1 1 5', colpi: { martelletto: 'x.......x.......', cassa: 'x...x...x...x...', rullante: '....x.oo....x.oo', piatto: 'x...o...o...o...' },
        cupa: 'gb4/4 eb4/4 | bb4/4 gb4/4 | gb4/4 eb4/4 | d4/4 ab4/4 | gb4/4 eb4/4 | ab4/4 b4/4 | a4/4 c5/4 | bb4/4 ab4/4',
        voce: 'eb5/3 bb5 a5/2 gb5/2 | f5/3 gb5 eb5/4 | eb5/3 b5 bb5/2 gb5/2 | f5/3 ab5 d5/4 | eb5/3 bb5 a5/2 bb5/2 | b5/3 ab5 eb6/4 | eb6/3 c6 a5/2 f5/2 | bb5/4 d6/2 f6/2' },
      C: { accordi: 'Cb | Db | Ebm | Ebm | Abm | E | Bb7 | Bb7', canne: '135/8', ottoni: '135 135 . 135 135/2 135/2', basso: '1 1 8 1 1 8 5 1', colpi: { martelletto: 'x.......x...x...', cassa: 'x...x...x...x...', rullante: 'o.oox.ooo.oox.xx', piatto: 'x.o.o.o.x.o.o.o.' },
        cupa: 'eb4/4 gb4/4 | f4/4 ab4/4 | gb4/4 bb4/4 | gb4/4 eb4/4 | eb4/4 ab4/4 | e4/4 ab4/4 | f4/4 ab4/4 | ab4/4 ab4/4',
        voce: 'gb5/3 b5 eb6/2 b5/2 | f5/3 ab5 db6/2 f6/2 | eb6/3 bb5 a5/2 gb5/2 | eb5/3 bb5 a5/2 gb5/2 | ab5/3 b5 eb6/2 b5/2 | ab5/3 b5 e6/4 | d6/3 bb5 ab5/2 f5/2 | bb5/3 ab5 f5/2 d5/2' },
    } },

  // I Sotterranei: a ogni ondata un po' più veloce e più in alto, come la posta
  ondate: { tempo: 134, misura: 8, forma: 'A A B',
    strumenti: { voce: { suono: 'quadra', volume: 1.1 }, eco2: { suono: 'gocce', da: 'b3', volume: 0.7 }, basso: { suono: 'bassoDuro', da: 'e2' } },
    parti: {
      A: { accordi: 'Bm | Bm | G | A | Bm | D | Em | F#7', eco2: './1 8 . 5 . 8 . 5', basso: '1 8 1 8 1 8 5 8', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x...', ticchettio: 'x.x.x.x.x.x.x.x.' },
        voce: 'b4 b4 d5 f#5 e5/2 d5 c#5 | b4 . f#4 b4 d5/2 b4/2 | g4 b4 d5 g5 f#5/2 d5/2 | e5 c#5 a4 c#5 e5/4 | b4 b4 d5 f#5 e5/2 f#5 g5 | a5/2 f#5 d5 a5/4 | g5 f#5 e5 d5 e5/2 g5/2 | f#5/4 a#4/2 c#5/2' },
      B: { accordi: 'G | A | F#m | Bm | Em | G | F#7 | F#7', eco2: '1 3 5 8 5 3 5 8', basso: '1 1 8 1 1 8 1 5', colpi: { cassa: 'x..x..x.x..x..x.', rullante: '....x.......x.xx', piatto: 'x.o.o.o.o.o.o.o.' },
        voce: 'b5/3 a5 g5/2 d5/2 | c#6/3 b5 a5/2 e5/2 | a5 f#5 c#5 f#5 a5/4 | b5/2 a5 f#5 d5/4 | e5 g5 b5 g5 e5/4 | d5 g5 b5 d6 b5/4 | a#5/2 c#6/2 f#5/2 a#5/2 | c#6/4 a#5/2 f#5/2' },
    },
    varianti: { 2: { tempo: 140, trasponi: 1 }, 3: { tempo: 146, trasponi: 2 }, 4: { tempo: 152, trasponi: 3 }, 5: { tempo: 160, trasponi: 5 } } },

  // Il piano senza nemici: un falò
  riposo: { tempo: 64, minore: 'f', misura: 8, forma: 'A B',
    strumenti: { voce: { suono: 'flauto', volume: 0.9 }, chitarra: { suono: 'chitarra', da: 'e2' }, archi: { suono: 'tappeto', da: 'f3', volume: 0.7 } },
    parti: {
      A: { accordi: 'F | C | Dm | Bb | F | C | Bb | C', chitarra: '1 5 8 0 8 5 8 5', archi: '135/8',
        voce: './2 c5/2 f5/2 g5/2 | e5/6 c5/2 | ./2 d5/2 f5/2 a5/2 | g5/2 f5/2 d5/4 | ./2 c5/2 f5/2 a5/2 | g5/6 e5/2 | f5/2 d5/2 bb4/2 d5/2 | c5/8' },
      B: { accordi: 'Dm | Am | Bb | F | Gm | Dm | Bb | C', chitarra: '1 5 8 0 8 5 8 5', archi: '135/8',
        voce: 'a5/4 f5/2 d5/2 | c5/4 e5/4 | d5/2 f5/2 bb5/4 | a5/6 f5/2 | g5/2 bb5/2 d5/4 | f5/4 a5/4 | bb5/2 a5/2 g5/2 f5/2 | g5/8' },
    } },

  // La Giardiniera: A è l'estate, veloce e in maggiore a metà; B l'inverno, con la melodia che rallenta sul carillon; C le due stagioni insieme
  bossGiardino: { tempo: 144, misura: 8, forma: 'A A2 B C', daCapo: true,
    strumenti: { voce: { suono: 'violino', volume: 1.9 }, gelo: { suono: 'carillon', volume: 1.3 }, liuto: { suono: 'liuto', da: 'g3', volume: 1.1 }, archi: { suono: 'organo', da: 'g3', volume: 0.4 }, corni: { suono: 'corno', da: 'g3', volume: 0.45 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
    parti: {
      A: { accordi: 'Em | Em | C | D | Em | G | Am | B7', liuto: '1 5 8 5 0 5 8 5', basso: '1 1 8 1 1 8 1 5', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', piatto: 'x.o.o.o.o.o.o.o.' },
        voce: 'e5 g5 b5/2 a5 g5 f#5/2 | g5/3 f#5 e5/4 | c5 e5 g5/2 c6/2 b5/2 | a5/3 g5 f#5/4 | e5 g5 b5/2 e6/2 d6/2 | b5/3 a5 g5/2 d5/2 | c6/2 a5/2 e5/2 a5/2 | b5/2 a5/2 f#5/2 d#5/2' },
      A2: { accordi: 'Em | Em | C | D | G | D | C | B7', liuto: '1 5 8 5 0 5 8 5', corni: '135/2 . 135 135/2 135/2', basso: '1 1 8 1 1 8 1 5', colpi: { cassa: 'x...x...x...x...', rullante: '....x..o....x.oo', piatto: 'x.o.o.o.x.o.o.o.' },
        voce: 'e5 g5 b5/2 a5 g5 f#5/2 | g5/3 f#5 e5/4 | c5 e5 g5/2 c6/2 b5/2 | a5/3 g5 f#5/4 | b5/2 d6/2 g5/2 b5/2 | a5/3 f#5 d5/2 a5/2 | g5/2 e5/2 c6/2 b5/2 | b5/4 d#5/4' },
      B: { accordi: 'Em | C | Am | Em | F | C | F#dim | B7', archi: '135/8', basso: '1/4 5/4', colpi: { cassa: 'x.......x.......', ticchettio: 'x...o...x...o...', rullante: '............o...' },
        gelo: 'b5/4 g5/4 | e6/4 d6/2 c6/2 | c6/2 b5/2 a5/4 | g5/4 e5/4 | a5/4 c6/4 | g5/2 c6/2 e6/4 | c6/2 a5/2 f#5/4 | a5/2 f#5/2 d#5/4' },
      C: { accordi: 'Em | C | Am | B7 | Em | C | F | B7', liuto: '1 5 8 5 0 5 8 5', corni: '135/4 135/4', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x...x...x.x.x...', rullante: '....x..o....x.xx', piatto: 'x.o.o.o.o.o.o.o.' },
        gelo: 'b5/4 e6/4 | g5/4 c6/4 | e5/4 a5/4 | f#5/4 d#5/4 | b5/4 e6/4 | e6/4 c6/4 | c6/4 a5/4 | f#5/4 b5/4',
        voce: 'g5/2 b5/2 e6/2 b5/2 | e5/2 g5/2 c6/2 g5/2 | c5/2 e5/2 a5/2 c6/2 | b5/3 a5 f#5/2 d#5/2 | g5/2 b5/2 e6/3 d6 | c6/3 b5 g5/2 e5/2 | f5/2 a5/2 c6/2 f6/2 | d#6/2 b5/2 a5/2 f#5/2' },
    } },

  // La Custode conta: una moneta a battuta nella prima parte, poi due, tre, quattro, come le sue barre di vita.
  // A e A2 sono l'acqua, tre note uguali e poi la frase; B e B2 la pietra, una nota lunga e la catena che scende. In B2 si sentono insieme
  bossPozzo: { tempo: 152, misura: 8, forma: 'A B A2 B2', daCapo: true,
    strumenti: { voce: { suono: 'ocarina', volume: 1.1 }, pietra: { suono: 'corno', volume: 2.1 }, eco2: { suono: 'pozzo' }, contro: { suono: 'violino' }, gocce: { suono: 'gocce', da: 'd#4' }, canne: { suono: 'organo', da: 'd#3', volume: 0.7 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
    parti: {
      A: { accordi: 'G#m | E | B | F# | C#m | G#m | A#dim | D#7', gocce: '8 5 3 8 5 3 8 5', basso: '1/2 8 1 5/2 1/2', colpi: { cassa: 'x.....x.x.......', rullante: '....x.......x...', goccia: '..........x...o.', moneta: 'x...............' },
        voce: 'd#5 d#5 d#5/2 g#5/3 a#5 | b5/3 g#5 e5/4 | d#5 d#5 d#5/2 f#5/3 g#5 | a#5/3 f#5 c#5/4 | e5 e5 e5/2 g#5/2 c#6/2 | b5/3 a#5 g#5/2 d#5/2 | e5 e5 e5/2 a#5/2 c#6/2 | a#5/2 g5/2 d#5/4',
        eco2: './8 | ./4 b4 g#4 e4/2 | ./8 | ./4 a#4 f#4 c#4/2 | ./8 | ./4 b4 g#4 d#4/2 | ./8 | ./4 a#4 g4 d#4/2' },
      B: { accordi: 'G#m | G#m | E | D#7 | C#m | G#m | A | D#7', canne: '135/2 . 135/2 . 135/2', basso: '1 1 8 1 1 1 5 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', tamburo: 'x.....x.....x...', moneta: 'x.......x.......' },
        pietra: 'd#5/4 b4 a#4 g#4/2 | d#4 g#4 a#4 b4 g#4/4 | e5/4 c#5 b4 g#4/2 | a#4 g4 a#4 c#5 d#5/4 | e5/4 e5 c#5 g#4/2 | d#5 b4 g#4 b4 d#5/4 | c#5/4 c#5 a4 e4/2 | d#4 g4 a#4 c#5 d#5/4' },
      A2: { accordi: 'G#m | E | B | F# | C#m | G#m | A#dim | D#7', gocce: '8 5 3 8 5 3 8 5', canne: '135/8', basso: '1 1 8 1 5/2 1 5', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x..o....x.oo', piatto: 'x.o.o.o.x.o.o.o.', moneta: 'x...x...x.......' },
        contro: 'b4/8 | b4/8 | f#4/8 | a#4/8 | g#4/8 | b4/8 | c#5/8 | a#4/4 g4/4',
        voce: 'd#5 d#5 d#5/2 g#5/2 b5/2 | e6/3 b5 g#5/4 | d#5 d#5 d#5/2 f#5/2 b5/2 | c#6/3 a#5 f#5/4 | e5 e5 e5/2 g#5/2 c#6/2 | d#6/3 b5 g#5/2 d#5/2 | e5 e5 e5/2 a#5/2 e6/2 | d#6/2 a#5/2 g5/4' },
      B2: { accordi: 'G#m | G#m | E | D#7 | C#m | G#m | A | D#7', canne: '135/2 . 135/2 . 135/2', gocce: '8 . 5 . 3 . 5 .', basso: '1 1 8 1 1 1 5 1', colpi: { cassa: 'x...x...x...x...', rullante: '....x..o....x.xx', tamburo: 'x.....x.....x...', piatto: 'x.o.o.o.x.o.o.o.', moneta: 'x...x...x...x...' },
        pietra: 'd#5/4 b4 a#4 g#4/2 | d#4 g#4 a#4 b4 g#4/4 | e5/4 c#5 b4 g#4/2 | a#4 g4 a#4 c#5 d#5/4 | e5/4 e5 c#5 g#4/2 | d#5 b4 g#4 b4 d#5/4 | c#5/4 c#5 a4 e4/2 | d#4 g4 a#4 c#5 d#5/4',
        voce: 'g#5 g#5 g#5/2 d#6/4 | d#5/3 g#5 b5/4 | g#5 g#5 g#5/2 e6/4 | a#5/3 g5 d#5/4 | g#5 g#5 g#5/2 e6/2 c#6/2 | b5/3 g#5 d#6/4 | a5 a5 a5/2 c#6/2 e6/2 | d#6/2 c#6 a#5 g5/4' },
    } },

  vittoria: { tempo: 116, misura: 8, forma: 'A B', daCapo: true,
    strumenti: { voce: { suono: 'tromba' }, dolce: { suono: 'flauto', volume: 0.7 }, liuto: { suono: 'liuto', da: 'a3', volume: 0.7 }, archi: { suono: 'tappeto', da: 'a3' }, basso: { suono: 'basso', da: 'e2', volume: 0.7 } },
    parti: {
      A: { accordi: 'D | G | A | D | Bm | G | A | D', archi: '135/8', liuto: '1 5 8 5 0 5 8 5', basso: '1/3 1 5/2 1/2', colpi: { cassa: 'x.......x.......', rullante: '....o.oox...o.oo' },
        voce: 'a4 a4 d5/2 f#5/2 a5/2 | b5/3 a5 g5/4 | a5 b5 c#6/2 a5/2 e5/2 | f#5/4 d5/4 | d6/3 c#6 b5/2 f#5/2 | g5/2 b5/2 d6/4 | c#6/2 b5/2 a5/2 e5/2 | d5/8' },
      B: { accordi: 'G | D | Em | Bm | G | D | Em | A', archi: '135/8', liuto: '1 5 8 5 0 5 8 5', basso: '1/4 5/4',
        dolce: 'b5/3 a5 g5/2 d5/2 | f#5/3 g5 a5/4 | g5/3 f#5 e5/2 b4/2 | d5/4 f#5/4 | g5/2 a5/2 b5/2 d6/2 | a5/4 f#5/4 | g5/2 e5/2 b5/2 g5/2 | a5/4 e5/4' },
    } },

  sconfitta: { tempo: 66, misura: 8, forma: 'A', daCapo: true,
    strumenti: { voce: { suono: 'violino', volume: 1.5 }, arpa: { suono: 'gocce', da: 'd4', volume: 0.8 }, archi: { suono: 'tappeto', da: 'g3' }, basso: { suono: 'basso', da: 'd2', volume: 0.6 } },
    parti: { A: { accordi: 'Dm | Bb | Gm | A | Dm | F | Gm,A | Dm', archi: '135/4 135/4', basso: '1/4 1/4', arpa: '8 . 5 . 3 . 5 .',
      voce: 'f5/2 e5/2 d5/2 a4/2 | bb4/4 d5/4 | g4/2 bb4/2 a4/2 g4/2 | a4/8 | f5/2 e5/2 d5/2 a4/2 | c5/4 f5/4 | d5/2 bb4/2 c#5/2 e5/2 | d5/8' } } },
};

/* Che brano va in ogni sezione. luoghi: le mappe del borgo; pagine: le schermate che hanno una musica loro (le altre tengono quella di dove si è).
   zone: scontri, e boss dell'ultimo piano. Una zona nuova vuole qui la sua voce; il guardiano la suona come dice "varianti", se c'è */
// Il villaggio vuoto suona la musica del villaggio com'era all'inizio, con tutti gli strumenti, ma la voce è un carillon.
// A ogni cosa dimenticata se ne perde uno: prima il violino, poi il tamburo, poi il liuto
BRANI.vuoto = { ...BRANI.borgo, tempo: 92, trasponi: -4,
  strumenti: { ...BRANI.borgo.strumenti, flauto: { suono: 'carillon', volume: 1.2 } },
  varianti: { 1: { tempo: 90, senza: ['violino'] }, 2: { tempo: 88, senza: ['violino', 'tamburo'] }, 3: { tempo: 84, senza: ['violino', 'tamburo', 'liuto'] } } };
// La Padrona se li ricorda tutti: la stessa musica di corsa, e in mezzo (T) le quattro note della torre
BRANI.bossVuoto = { tempo: 158, minore: 'g', trasponi: -4, misura: 8, forma: 'A T B T', daCapo: true,
  strumenti: { flauto: { suono: 'carillon', volume: 1.3 }, violino: { suono: 'violino', volume: 1.2 }, voce: { suono: 'corno', volume: 0.9 }, liuto: { suono: 'liuto', da: 'g3' }, canne: { suono: 'organo', da: 'd#3', volume: 0.7 }, basso: { suono: 'bassoDuro', da: 'e2' } },
  parti: {
    ...Object.fromEntries(['A', 'B'].map(parte => [parte, { ...BRANI.borgo.parti[parte], canne: '135/8', basso: '1 1 8 1 5/2 1 5',
      colpi: { cassa: 'x.....x.x.......', rullante: '....x.......x..o', tamburo: 'x.....o.x...o...' } }])),
    T: { accordi: 'G | Em | C | G | G | Em | Am | D', canne: '135/2 . 135/2 . 135/2', liuto: '1 5 8 5 0 5 8 5', basso: '1 1 8 1 1 1 5 1',
      colpi: { cassa: 'x...x...x...x...', rullante: '....x..o....x.xx', piatto: 'x.o.o.o.x.o.o.o.' },
      voce: 'd5/2 g5/2 a5/2 b5/2 | b5/3 a5 g5/4 | c5/2 e5/2 g5/2 c6/2 | b5/3 a5 g5/4 | d5/2 g5/2 a5/2 b5/2 | e6/3 d6 b5/4 | c6/2 b5/2 a5/2 g5/2 | f#5/4 a5/4' },
  } };

// La cima. Le voci sono due e si danno il cambio, una battuta per uno, come chi paga: lei sale con le quattro note della torre, lui le riporta giù.
// Solo in B suonano insieme
BRANI.cima = { tempo: 104, misura: 8, forma: 'A A B',
  strumenti: { lei: { suono: 'flauto', volume: 1.1 }, lui: { suono: 'corno', volume: 0.6 }, scale: { suono: 'gocce', da: 'd4', volume: 1.1 }, archi: { suono: 'tappeto', da: 'a3', volume: 0.9 }, basso: { suono: 'basso', da: 'd2', volume: 0.9 } },
  parti: {
    A: { accordi: 'Dm | Dm | Bb | A | Gm | Dm | Edim | A', scale: '1 . 3 . 5 . 8 .', archi: '135/8', basso: '1/3 1 5/2 1/2', colpi: { tamburo: 'x...o...x...o.o.', moneta: 'x...............................' },
      lei: 'a4/2 d5/2 e5/2 f5/2 | ./8 | f5/2 e5/2 d5/2 bb4/2 | ./8 | g4/2 bb4/2 d5/2 g5/2 | ./8 | bb5/2 g5/2 e5/4 | ./4 c#5/2 e5/2',
      lui: './8 | a4/2 f4/2 e4/2 d4/2 | ./8 | c#4/2 e4/2 a4/4 | ./8 | f4/2 e4/2 d4/2 a3/2 | ./8 | a4/3 g4 e4/2 c#4/2' },
    B: { accordi: 'F | C | Gm | Dm | Bb | F | Gm | A', scale: '1 3 5 8 5 3 1 3', archi: '135/8', basso: '1/3 1 5/2 8/2', colpi: { tamburo: 'x..oo...x..oo.o.' },
      lei: 'a5/4 g5/2 f5/2 | g5/3 f5 e5/4 | d5/2 g5/2 bb5/2 a5/2 | f5/6 ./2 | d5/2 f5/2 bb5/4 | a5/3 g5 f5/2 c5/2 | bb4/2 d5/2 g5/2 f5/2 | e5/4 c#5/4',
      lui: 'f4/4 e4/2 d4/2 | e4/3 d4 c4/4 | bb3/2 d4/2 g4/2 f4/2 | d4/6 ./2 | bb3/2 d4/2 f4/4 | f4/3 e4 d4/2 a3/2 | g3/2 bb3/2 d4/2 bb3/2 | c#4/4 e4/4' },
  } };
// La Torre. In T presenta il conto con il suo tema, tutto d'organo. In A i due si passano il turno, in B le rispondono insieme
BRANI.bossCima = { tempo: 152, misura: 8, forma: 'T A A B', daCapo: true,
  strumenti: { torre: { suono: 'organo', volume: 1.3 }, lei: { suono: 'violino', volume: 1.5 }, lui: { suono: 'corno', volume: 0.95 }, canne: { suono: 'organo', da: 'd3', volume: 0.45 }, clave: { suono: 'pizzico', da: 'd4', volume: 0.7 }, basso: { suono: 'bassoDuro', da: 'd2', volume: 1.1 } },
  parti: {
    T: { accordi: 'Dm | Bb | Gm | A | Dm | F | Edim | A', canne: '135/6 ./2', basso: '1/2 1 1 1/2 5/2', colpi: { cassa: 'x.......x.......', rullante: '............x.xx', piatto: 'x...............', moneta: '........x.......' },
      torre: 'a4/2 d5/2 e5/2 f5/2 | f5/3 e5 d5/4 | bb4/2 d5/2 e5/2 g5/2 | g5/3 f5 e5/4 | a4/2 d5/2 e5/2 f5/2 | c6/3 a5 f5/4 | bb5/2 a5/2 g5/2 e5/2 | c#5/4 a5/4' },
    A: { accordi: 'Dm | Dm | Gm | Edim | Dm | F | Gm | A', clave: '1 5 3 5 8 5 3 5', canne: '135/1 ./3 135/1 ./3', basso: '1 1 8 1 1 5 1 8', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', piatto: 'x.o.o.o.o.o.o.o.' },
      lei: 'd5 e5 f5 a5 d6/2 a5/2 | ./8 | bb5 a5 g5 f5 g5/2 d5/2 | ./8 | d5 f5 a5 d6 c6/2 a5/2 | ./8 | g5 a5 bb5 d6 bb5/2 g5/2 | a5/4 e5/4',
      lui: './8 | f4 e4 d4 a3 d4/2 f4/2 | ./8 | e4 g4 bb4 a4 g4/2 e4/2 | ./8 | c5 a4 f4 c4 f4/2 a4/2 | ./8 | c#4/2 e4/2 a4/4' },
    B: { accordi: 'Bb | F | Gm | Dm | Eb | Bb | Edim | A7', clave: '8 5 3 5 8 5 3 5', canne: '135/8', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x.xx', piatto: 'x.o.o.o.x.o.o.o.' },
      lei: 'd6/4 f5/2 bb5/2 | c6/3 a5 f5/4 | bb5 a5 g5 d5 g5/4 | a5 f5 d5 a4 d5/4 | g5/2 bb5/2 eb6/4 | d6/2 bb5/2 f5/4 | e5 g5 bb5 d6 bb5/2 g5/2 | a5/2 c#6/2 e6/2 c#6/2',
      lui: 'bb4/4 d4/2 f4/2 | a4/3 f4 c4/4 | g4 f4 d4 bb3 d4/4 | f4 d4 a3 f3 a3/4 | eb4/2 g4/2 bb4/4 | bb4/2 f4/2 d4/4 | g4/2 e4/2 bb3/2 d4/2 | c#4/2 e4/2 a4/4' },
  } };
// Il Mezzanino. Il giro delle chiavi: due note vicine che tremano, un salto, e poi mezzo gradino troppo in basso. Non arriva mai al piano di sopra
BRANI.mezzanino = { tempo: 112, misura: 6, forma: 'A A B',
  strumenti: { voce: { suono: 'ocarina', volume: 1.1 }, chiavi: { suono: 'gocce', da: 'g4', volume: 1.2 }, ganci: { suono: 'pizzico', da: 'g3', volume: 0.9 }, archi: { suono: 'tappeto', da: 'g3', volume: 0.9 }, basso: { suono: 'basso', da: 'd2', volume: 0.95 } },
  parti: {
    A: { accordi: 'Gm | Gm | Eb | D | Gm | Cm | Adim | D', chiavi: './4 8 5 | . 8 5 8 ./2', ganci: '1 . 5 . 5 .', archi: '135/6', basso: '1/4 5/2', colpi: { ticchettio: 'x...o...o...', tamburo: 'x.......o...x.....o.....', moneta: 'x.......................' },
      voce: 'd5 eb5 d5/2 g5/2 | f#5/2 g5/2 d5/2 | c5 d5 c5/2 g5/2 | f#5/4 ./2 | d5 eb5 d5/2 bb5/2 | a5/2 g5/2 eb5/2 | c5 d5 c5/2 a5/2 | f#5/2 d5/4' },
    B: { accordi: 'Cm | Gm | Ab | Eb | Cm | Gm | A7 | D', chiavi: '1 5 8 5 8 5', ganci: '1 . 5 . 5 .', archi: '135/6', basso: '1/2 5/2 8/2', colpi: { ticchettio: 'x...o...o...', tamburo: 'x...o...o.o.' },
      voce: 'g5/3 f5 eb5/2 | d5/2 bb4/2 g4/2 | ab5/3 g5 f5/2 | eb5/2 g5/2 bb5/2 | c6/3 bb5 g5/2 | bb5/2 a5 g5 d5/2 | c#5 d5 c#5/2 a5/2 | f#5/4 ./2' },
  } };
// L'Entità. In T si presenta con il giro delle chiavi, basso. In A c'è il tema a due voci della cima, ma ne è rimasta una sola: dove l'altra dovrebbe rispondere si ferma tutto,
// e si sente solo la catena. In C ci riprova più in alto, e ancora non risponde nessuno
BRANI.bossMezzanino = { tempo: 140, misura: 8, forma: 'T A B C', daCapo: true,
  strumenti: { sola: { suono: 'violino', volume: 1.7 }, entita: { suono: 'corno', volume: 0.95 }, canne: { suono: 'organo', da: 'd3', volume: 0.45 }, clave: { suono: 'pizzico', da: 'd4', volume: 0.7 }, basso: { suono: 'bassoDuro', da: 'd2', volume: 1.1 } },
  parti: {
    T: { accordi: 'Dm | Dm | Eb | A | Dm | Bb | Edim | A', canne: '135/6 ./2', basso: '1/2 1 1 1/2 5/2', colpi: { cassa: 'x.......x.......', rullante: '............x.xx', piatto: 'x...............', ticchettio: 'x.o.x.o.x.o.x.o.' },
      entita: 'a3 bb3 a3/2 d4/4 | a3 bb3 a3/2 f4/4 | g3 ab3 g3/2 eb4/4 | c#4/4 e4/2 c#4/2 | a3 bb3 a3/2 d4/4 | d4 eb4 d4/2 bb4/4 | g4/2 e4/2 bb3/2 g3/2 | a3/4 c#4/4' },
    A: { accordi: 'Dm | Dm | Bb | A | Gm | Dm | Edim | A', canne: '135/1 ./3 135/1 ./3 | ./8', clave: '1 5 3 5 8 5 3 5 | ./8', basso: '1 1 8 1 1 5 1 8 | 1/2 ./6',
      colpi: { cassa: 'x...x...x...x...x...............', rullante: '....x.......x..o................', piatto: 'x.o.o.o.o.o.o.o.x...............', incudine: '....................x.o.....x.o.' },
      sola: 'a4/2 d5/2 e5/2 f5/2 | ./8 | f5/2 e5/2 d5/2 bb4/2 | ./8 | g4/2 bb4/2 d5/2 g5/2 | ./8 | bb5/2 g5/2 e5/4 | ./8' },
    B: { accordi: 'Bb | C | Gm | Dm | Bb | F | Edim | A', canne: '135/8', clave: '8 5 3 5 8 5 3 5', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x.xx', piatto: 'x.o.o.o.x.o.o.o.' },
      sola: 'd5/2 f5/2 bb5/4 | g5/3 a5 g5/2 e5/2 | d5/2 g5/2 bb5/2 a5/2 | f5/6 ./2 | d5/2 f5/2 bb5/2 d6/2 | c6/3 a5 f5/4 | g5/2 bb5/2 e5/4 | c#5/4 e5/4',
      entita: './4 f4 eb4 d4/2 | ./4 g4 f#4 e4/2 | ./4 d4 c#4 d4/2 | a3 bb3 a3/2 d4/4 | ./4 f4 eb4 d4/2 | ./4 c4 b3 c4/2 | bb3/2 g3/2 e4/4 | a3 bb3 a3/2 c#4/4' },
    C: { accordi: 'Dm | Dm | Bb | A | Gm | Dm | Edim | A', canne: '135/1 ./3 135/1 ./3 | ./8', clave: '8 5 3 5 8 5 3 5 | ./8', basso: '1 1 8 1 1 5 1 8 | 1/2 ./6',
      colpi: { cassa: 'x...x...x...x...x...............', rullante: '....x.......x.xx................', piatto: 'x.o.x.o.x.o.x.o.x...............', incudine: '....................x.o.....x.o.' },
      sola: 'a4 d5 e5 f5 a5/2 d6/2 | ./8 | f6/2 e6/2 d6/2 bb5/2 | ./8 | g5/2 bb5/2 d6/2 g5/2 | ./8 | bb5/2 g5/2 e5/2 bb5/2 | a5/6 ./2' },
  } };
// I finali: un carillon e una chitarra. Il tema della torre si ferma sempre alla terza nota, e trova la quarta solo in fondo
BRANI.finale = { tempo: 58, misura: 8, forma: 'A B', daCapo: true,
  strumenti: { voce: { suono: 'carillon', volume: 0.75 }, chitarra: { suono: 'chitarra', da: 'd3', volume: 0.5 }, archi: { suono: 'tappeto', da: 'a3', volume: 0.45 } },
  parti: {
    A: { accordi: 'Dm | Bb | Gm | A | Dm | F | Gm | A', chitarra: '1/2 5/2 8/2 5/2', archi: '135/8',
      voce: 'a4/2 d5/2 e5/4 | ./8 | g4/2 bb4/2 d5/4 | c#5/6 ./2 | a4/2 d5/2 e5/4 | c5/4 a4/4 | bb4/3 a4 g4/4 | e4/6 ./2' },
    B: { accordi: 'Bb | F | Gm | A | Dm | Dm', chitarra: '1/2 5/2 8/2 5/2 | 1/2 5/2 8/2 5/2 | 1/2 5/2 8/2 5/2 | 1/2 5/2 8/2 5/2 | 1/2 5/2 8/2 5/2 | 1/8', archi: '135/8',
      voce: 'd5/4 f5/4 | c5/6 ./2 | bb4/2 d5/2 g4/4 | a4/4 c#5/4 | a4/2 d5/2 e5/2 f5/2 | d5/8' },
  } };
// Il becchino balla lo stesso valzer del suo cimitero, ma adesso è l'organo a tenere il tempo, e in mezzo (V) si sente solo la vanga
BRANI.bossCimitero = { tempo: 176, misura: 6, forma: 'A V B A V B', daCapo: true,
  strumenti: { voce: { suono: 'carillon', volume: 1.5 }, tema: { suono: 'corno', volume: 0.8 }, archi: { suono: 'organo', da: 'a3', volume: 0.5 }, sotto: { suono: 'pizzico', da: 'a3', volume: 0.8 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
  parti: {
    ...Object.fromEntries(['A', 'B'].map(parte => [parte, { ...BRANI.cimitero.parti[parte], basso: '1/2 5/2 5/2', colpi: { cassa: 'x.......x...', rullante: '....x...x..o', piatto: 'x...o...o...' } }])),
    V: { accordi: 'Am | Am | F | E | Am | Am | Dm | E', archi: '135/6', basso: '1 1 8 1 5 1', sotto: '1 3 5 8 5 3', colpi: { cassa: 'x.....x.....', incudine: 'x...........', rullante: '....x.....xx' },
      tema: 'a4/4 c5/2 | e5/4 d5/2 | c5/3 a4 f4/2 | g#4/6 | a4/4 c5/2 | e5/4 a5/2 | f5/2 d5/2 a4/2 | g#4/4 b4/2' },
  } };

// La miniera della Vena: un piccone lontano, che batte sempre un po' fuori tempo, e l'acqua. In B risponde il filone, e nell'ultima battuta restano solo il piccone e l'acqua
BRANI.vena = { tempo: 60, misura: 8, forma: 'A B',
  strumenti: { voce: { suono: 'corno', volume: 0.7 }, filone: { suono: 'carillon', volume: 0.9 }, eco2: { suono: 'pozzo', da: 'g3', volume: 0.6 }, archi: { suono: 'tappeto', da: 'c3', volume: 1.3 }, basso: { suono: 'basso', da: 'c2', volume: 0.9 } },
  parti: {
    A: { accordi: 'Cm | Cm | Ab | Fm | Cm | Eb | Db | G', archi: '135/8', basso: '1/8', eco2: './5 8 5 . | ./3 5 . 8 ./2', colpi: { incudine: 'o.....o.........................', goccia: '...........x....' },
      voce: 'c4/4 eb4/2 d4/2 | c4/6 ./2 | ab3/4 c4/2 eb4/2 | f4/4 c4/4 | g4/4 eb4/2 c4/2 | bb3/4 g3/4 | ab3/4 f4/4 | d4/4 b3/2 ./2' },
    B: { accordi: 'Ab | Eb | Fm | Cm | Ab | Bb | G | G', archi: '135/8 | 135/8 | 135/8 | 135/8 | 135/8 | 135/8 | 135/8 | ./8', basso: '1/8 | 1/8 | 1/8 | 1/8 | 1/8 | 1/8 | 1/8 | ./8', colpi: { incudine: '......o.........', goccia: '..x.............' },
      filone: 'eb5/2 c5/2 ab4/4 | g4/6 bb4/2 | c5/2 ab4/2 f4/4 | eb4/6 ./2 | c5/2 eb5/2 g5/4 | f5/4 d5/4 | b4/2 d5/2 g4/4 | ./8' },
  } };

// Ribalta: una città che non dorme e non sa perché. La fisarmonica non c'è, resta l'organo che tiene, sotto cammina un pizzicato, e in alto un carillon suona una canzone di cui nessuno ricorda le parole. In B si sente la corriera che parte
BRANI.ribalta = { tempo: 84, misura: 8, forma: 'A B A',
  strumenti: { voce: { suono: 'carillon', volume: 0.95 }, corno: { suono: 'corno', volume: 0.55 }, archi: { suono: 'tappeto', da: 'f3', volume: 0.55 }, sotto: { suono: 'pizzico', da: 'f3', volume: 0.7 }, basso: { suono: 'basso', da: 'f2', volume: 1 } },
  parti: {
    A: { accordi: 'Fm | Fm | Db | C | Fm | Bbm | C | Fm', archi: '135/8', basso: '1/3 5 1/2 5/2', sotto: './2 3 5 ./2 5 3', colpi: { goccia: '............x...' },
      voce: 'f4/3 ab4 c5/4 | bb4/2 ab4/2 g4/2 ab4/2 | db5/3 c5 ab4/4 | g4/6 ./2 | c5/3 db5 c5/2 ab4/2 | bb4/3 ab4 f4/4 | g4/2 bb4/2 e4/4 | f4/6 ./2' },
    B: { accordi: 'Db | Ab | Bbm | C | Db | Ab | C | C', archi: '135/8', basso: '1/2 5/2 1/2 5/2 | 1/2 5/2 1/2 5/2 | 1/2 5/2 1/2 5/2 | 1/2 5/2 1/2 5/2 | 1/2 5/2 1/2 5/2 | 1/2 5/2 1/2 5/2 | 1/4 5/4 | 1/8', sotto: './2 3 5 ./2 5 3', colpi: { rullante: '..o...o...o...o.' },
      corno: 'f4/4 ab4/4 | c5/6 ab4/2 | bb4/4 db5/4 | c5/8 | ab4/4 f4/4 | eb4/6 ab4/2 | g4/4 e4/4 | c4/8' },
  } };
// La Stazione di Ribalta. Il tamburo sono le ruote sulle giunture, due colpi e una pausa. Il carillon è il segnale degli annunci: quattro note che chiedono attenzione, e poi l'annuncio non arriva.
// In B il treno si allontana, e la melodia la finisce il corno, da un altro binario
BRANI.stazione = { tempo: 88, misura: 8, forma: 'A A B',
  strumenti: { segnale: { suono: 'carillon', volume: 0.95 }, voce: { suono: 'violino', volume: 1 }, lontano: { suono: 'corno', volume: 0.55 }, pioggia: { suono: 'gocce', da: 'e4', volume: 0.8 }, archi: { suono: 'tappeto', da: 'g3', volume: 1 }, basso: { suono: 'basso', da: 'e2', volume: 0.95 } },
  parti: {
    A: { accordi: 'Em | Em | C | B | Am | Em | F#dim | B', pioggia: '. 5 . 8 . 5 . 3', archi: '135/8', basso: '1/3 1 5/2 1/2', colpi: { tamburo: 'x.o.....x.o.....', ticchettio: 'x...o...x...o...' },
      segnale: 'b5/2 g5/2 e5/2 b4/2 | ./8 | ./8 | ./8 | c6/2 a5/2 e5/2 c5/2 | ./8 | ./8 | ./8',
      voce: './8 | e4/3 f#4 g4/4 | e5/3 d5 c5/2 g4/2 | f#4/6 ./2 | ./8 | g4/3 a4 b4/4 | c5/3 b4 a4/2 f#4/2 | d#5/4 b4/2 ./2' },
    B: { accordi: 'C | G | Am | Em | C | Am | F#dim | B', pioggia: '8 5 3 5 8 5 3 5', archi: '135/8', basso: '1/2 1 5 8/2 5/2', colpi: { tamburo: 'x.o...x.o...x.o.', ticchettio: 'x...o...x...o...' },
      voce: 'g5/3 f#5 e5/4 | d5/3 b4 g4/4 | c5/2 e5/2 a5/2 g5/2 | b4/6 ./2 | ./8 | ./8 | ./8 | ./8',
      lontano: './8 | ./8 | ./8 | ./8 | e4/3 d4 c4/2 g3/2 | c4/2 e4/2 a4/2 g4/2 | f#4/3 e4 c4/2 a3/2 | b3/4 d#4/4' },
  } };
// Il Capostazione. La cassa è una locomotiva che non rallenta mai. T: il fischio, tre volte, e il segnale degli annunci suonato dall'organo. In B tutto corre di mezzo tono più in alto, come un treno che arriva
BRANI.bossStazione = { tempo: 164, misura: 8, forma: 'T A A B', daCapo: true,
  strumenti: { fischio: { suono: 'quadra', volume: 0.9 }, voce: { suono: 'tromba', volume: 1 }, ottoni: { suono: 'corno', da: 'e3', volume: 0.55 }, clave: { suono: 'pizzico', da: 'e4', volume: 0.75 }, canne: { suono: 'organo', volume: 1.1 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.15 } },
  parti: {
    T: { accordi: 'Em | Em | C | B | Em | Em | F#dim | B', ottoni: '135/1 ./3 135/1 ./3', basso: '1 1 . 1 1 1 . 5', colpi: { cassa: 'x.x.....x.x.....', rullante: '............x.xx', ticchettio: 'x.o.x.o.x.o.x.o.' },
      fischio: 'b5/1 ./1 b5/4 ./2 | ./8 | ./8 | ./8 | c6/1 ./1 c6/4 ./2 | ./8 | ./8 | b5/6 ./2', canne: './8 | b4/2 g4/2 e4/2 b3/2 | ./8 | d#4/2 f#4/2 b4/4 | ./8 | b4/2 g4/2 e4/2 b3/2 | c5/2 a4/2 f#4/2 c4/2 | d#4/4 b4/4' },
    A: { accordi: 'Em | G | Am | B | Em | C | F#dim | B', clave: '1 5 3 5 8 5 3 5', ottoni: '135/1 ./3 135/1 ./3', basso: '1 1 8 1 1 5 1 8', colpi: { cassa: 'x.x...x.x.x...x.', rullante: '....x.......x..o', piatto: 'x.o.o.o.x.o.o.o.' },
      voce: 'e5 f#5 g5 b5 e5/2 b4/2 | d5/2 g5/2 b5/4 | c6 b5 a5 e5 c5/2 e5/2 | d#5/4 f#5/4 | e5 f#5 g5 b5 e6/2 b5/2 | c6/3 b5 g5/4 | a5 c6 a5 f#5 c5/2 f#5/2 | b5/2 a5 f#5 d#5/4' },
    B: { accordi: 'Fm | Fm | Db | C | Bbm | Fm | Gdim | C', clave: '8 5 3 5 8 5 3 5', ottoni: '135/6 ./2', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x.x.x.x.x.x.x.x.', rullante: '....x.......x.xx', piatto: 'x.o.x.o.x.o.x.o.' },
      voce: 'f5/2 ab5/2 c6/4 | ab5/3 g5 f5/4 | db6/2 c6 ab5 f5/2 db5/2 | e5/4 g5/4 | bb5/2 db6/2 f6/4 | c6/3 ab5 f5/4 | g5 bb5 db6 bb5 g5/2 bb5/2 | c6/4 e6/2 c6/2', fischio: './8 | ./8 | ./8 | c6/1 ./1 c6/4 ./2 | ./8 | ./8 | ./8 | ./8' },
  } };
// La Centrale. Il ronzio è un si bemolle, e non si ferma mai: gli cammina sopra un basso sempre uguale, quello di chi gira dentro alle ruote
BRANI.centrale = { tempo: 104, misura: 8, forma: 'A A B',
  strumenti: { voce: { suono: 'corno', volume: 0.85 }, scintille: { suono: 'gocce', da: 'bb4', volume: 1 }, ronzio: { suono: 'organo', da: 'f3', volume: 0.4 }, archi: { suono: 'tappeto', da: 'bb3', volume: 0.9 }, basso: { suono: 'basso', da: 'e2' } },
  parti: {
    A: { accordi: 'Bbm | Bbm | Gb | F | Bbm | Ebm | Gb | F7', ronzio: '15/8', archi: '135/8', scintille: '. 8 . 5 ./4 | ./2 . 8 . 5 ./2', basso: '1 1 1 1 1 1 1 5', colpi: { ticchettio: 'x...o...x...o...', incudine: '............x...................', cassa: 'x.......x.......' },
      voce: 'bb4/3 c5 db5/4 | f5/2 db5/2 bb4/4 | db5/3 c5 bb4/2 gb4/2 | a4/4 c5/4 | bb4/3 c5 db5/2 f5/2 | gb5/3 f5 eb5/4 | db5/2 bb4/2 gb4/4 | f4/2 a4/2 c5/4' },
    B: { accordi: 'Gb | Db | Ebm | Bbm | Gb | Ab | Cdim | F', ronzio: '15/8', archi: '135/8', scintille: '1 5 8 5 0 5 8 5', basso: '1 1 1 1 5 5 8 5', colpi: { ticchettio: 'x.o.x.o.x.o.x.o.', incudine: 'x...............', cassa: 'x.......x.....x.' },
      voce: 'db5/4 bb4/4 | f5/3 eb5 db5/4 | gb5/2 eb5/2 bb4/4 | db5/6 ./2 | bb5/3 ab5 gb5/4 | eb5/2 c5/2 ab4/4 | gb5/2 eb5/2 c5/4 | a4/6 ./2' },
  } };
// La Dinamo. In T le quattro note della torre, nella tonalità del ronzio; in A e in B ogni battuta cambia accordo e non ripete mai quella prima. In C il circuito si chiude: una battuta sì e una di buio, dove restano solo i passi
BRANI.bossCentrale = { tempo: 150, misura: 8, forma: 'T A B C', daCapo: true,
  strumenti: { dinamo: { suono: 'organo', volume: 1.3 }, voce: { suono: 'tromba', volume: 1 }, canne: { suono: 'organo', da: 'f3', volume: 0.45 }, clave: { suono: 'pizzico', da: 'f4', volume: 0.75 }, basso: { suono: 'bassoDuro', da: 'e2', volume: 1.1 } },
  parti: {
    T: { accordi: 'Bbm | Gb | Ebm | F | Bbm | Db | Cdim | F', canne: '135/6 ./2', basso: '1/2 1 1 1/2 5/2', colpi: { cassa: 'x.......x.......', rullante: '............x.xx', piatto: 'x...............', ticchettio: 'x.o.x.o.x.o.x.o.' },
      dinamo: 'f4/2 bb4/2 c5/2 db5/2 | db5/3 c5 bb4/4 | gb4/2 bb4/2 c5/2 eb5/2 | eb5/3 db5 c5/4 | f4/2 bb4/2 c5/2 db5/2 | ab5/3 f5 db5/4 | gb5/2 f5/2 eb5/2 c5/2 | a4/4 f5/4' },
    A: { accordi: 'Bbm | Gb | Ebm | F | Bbm | Gb | Cdim | F', canne: '135/1 ./3 135/1 ./3', clave: '1 5 3 5 8 5 3 5', basso: '1 1 8 1 1 5 1 8', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', piatto: 'x.o.o.o.o.o.o.o.' },
      voce: 'bb4 c5 db5 f5 bb5/2 f5/2 | gb5 f5 db5 bb4 db5/4 | gb5 f5 eb5 bb4 eb5/2 gb5/2 | f5 eb5 c5 a4 c5/4 | bb4 db5 f5 bb5 ab5/2 f5/2 | gb5 f5 db5 bb4 gb4/4 | eb5 gb5 bb5 gb5 eb5/2 c5/2 | f5/4 a5/4' },
    B: { accordi: 'Gb | Ab | Fm | Bbm | Ebm | Bbm | C7 | F7', canne: '135/8', clave: '8 5 3 5 8 5 3 5', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x.xx', piatto: 'x.o.o.o.x.o.o.o.', incudine: 'x.......x.......' },
      voce: 'bb5/4 gb5/2 db5/2 | c6/3 bb5 ab5/4 | ab5 f5 c5 ab4 f5/4 | db6/2 bb5/2 f5/4 | gb5/2 bb5/2 eb5/4 | f5/2 db5/2 bb4/4 | e5 g5 bb5 g5 c6/2 bb5/2 | a5/2 c6/2 f5/4',
      dinamo: './4 db5/2 bb4/2 | ./4 eb5/2 c5/2 | ./4 c5/2 ab4/2 | f4/4 db5/4 | ./4 bb4/2 gb4/2 | ./4 f4/2 db4/2 | g4/4 e4/4 | f4/4 a4/4' },
    C: { accordi: 'Bbm | Bbm | Gb | F', canne: '135/1 ./3 135/1 ./3 | ./8', basso: '1 1 8 1 1 5 1 8 | 1/2 ./6', colpi: { cassa: 'x...x...x...x...x...............', rullante: '....x.......x.xx................', ticchettio: '................x...o...x...o...' },
      dinamo: 'f4/2 bb4/2 c5/2 db5/2 | ./8 | gb5/2 f5/2 db5/2 bb4/2 | ./8' },
  } };
// Ribalta: Le Fondamenta. Un passo pesante e lento, in Do minore: il peso sta sempre sul primo tempo, e la voce prova a salire di un gradino e torna giù. Sotto qualcuno batte sulla pietra, da dentro al muro
BRANI.fondamenta = { tempo: 84, misura: 8, forma: 'A A B',
  strumenti: { voce: { suono: 'corno', volume: 0.8 }, muro: { suono: 'pozzo', da: 'c4', volume: 0.9 }, archi: { suono: 'tappeto', da: 'g3', volume: 1 }, basso: { suono: 'basso', da: 'c2', volume: 1.1 } },
  parti: {
    A: { accordi: 'Cm | Cm | Ab | G | Cm | Fm | Ddim | G', muro: './2 5 3 ./4 | ./6 5 3', archi: '135/8', basso: '1/3 1 1/4', colpi: { tamburo: 'x.......o.......', incudine: '......o.......o.........o.......', goccia: '..................x.............' },
      voce: 'c4/3 d4 eb4/4 | d4/2 c4/2 g3/4 | c4/3 d4 eb4/2 f4/2 | d4/6 ./2 | eb4/3 f4 g4/4 | ab4/2 g4/2 f4/4 | d4/3 eb4 f4/2 ab4/2 | g4/4 b3/2 ./2' },
    B: { accordi: 'Ab | Eb | Fm | Cm | Db | Ab | Ddim | G', muro: '8 5 3 5 8 5 3 .', archi: '135/8', basso: '1/3 1 5/2 1/2', colpi: { tamburo: 'x...o...x.....o.', incudine: 'o...............' },
      voce: 'eb4/3 f4 ab4/4 | g4/3 f4 eb4/4 | f4/2 ab4/2 c5/4 | bb4/2 g4/2 eb4/4 | f4/3 ab4 db5/4 | c5/3 bb4 ab4/4 | f4/2 d4/2 ab4/2 f4/2 | g4/6 ./2' },
  } };
// La Cariatide. In T tira su il soffitto: le quattro note della torre, una per battuta, sempre più in alto. In A regge: sotto si corre e lei tiene una nota lunga sola. In B posa, e si sente il fiato
BRANI.bossFondamenta = { tempo: 138, misura: 8, forma: 'T A A B', daCapo: true,
  strumenti: { lei: { suono: 'organo', volume: 1.35 }, sotto: { suono: 'violino', volume: 1.5 }, canne: { suono: 'organo', da: 'c3', volume: 0.45 }, clave: { suono: 'pizzico', da: 'c4', volume: 0.75 }, basso: { suono: 'bassoDuro', da: 'c2', volume: 1.15 } },
  parti: {
    T: { accordi: 'Cm | Cm | Ab | G | Cm | Fm | Ddim | G', canne: '135/6 ./2', basso: '1/2 1 1 1/2 1/2', colpi: { cassa: 'x.......x.......', rullante: '............x.xx', piatto: 'x...............', incudine: 'x...............' },
      lei: 'g3/2 c4/2 c4/4 | g3/2 c4/2 d4/4 | ab3/2 c4/2 eb4/4 | b3/2 d4/2 g4/4 | g4/2 c5/2 c5/4 | ab4/2 c5/2 f5/4 | d5/2 f5/2 ab5/4 | g5/8' },
    A: { accordi: 'Cm | Cm | Ab | Ab | Fm | Cm | Ddim | G', canne: '135/1 ./3 135/1 ./3', clave: '1 5 3 5 8 5 3 5', basso: '1 1 8 1 1 5 1 8', colpi: { cassa: 'x...x...x...x...', rullante: '....x.......x..o', piatto: 'x.o.o.o.o.o.o.o.' },
      lei: 'g4/8 | ./8 | ab4/8 | ./8 | c5/8 | ./8 | ab4/8 | g4/4 b4/4',
      sotto: './2 eb5 d5 c5/2 g4/2 | c5 d5 eb5 g5 eb5/2 d5/2 | ./2 c5 bb4 ab4/2 eb5/2 | c5 eb5 f5 ab5 g5/2 eb5/2 | ./2 ab5 g5 f5/2 c5/2 | eb5 d5 c5 g4 c5/2 eb5/2 | f5 ab5 g5 f5 d5/2 f5/2 | d5/4 g5/4' },
    B: { accordi: 'Ab | Eb | Fm | Cm | Db | Ab | Ddim | G7', canne: '135/8', clave: '8 5 3 5 8 5 3 5', basso: '1 1 8 1 5 1 8 1', colpi: { cassa: 'x.....x.x.....x.', rullante: '....x.......x.xx', piatto: 'x.o.o.o.x.o.o.o.' },
      lei: 'eb5/4 c5/4 | bb4/3 ab4 g4/4 | ab4/2 c5/2 f5/4 | eb5/3 d5 c5/4 | db5/4 f5/4 | eb5/3 db5 c5/4 | d5/2 f5/2 ab5/2 f5/2 | g5/2 d5/2 b4/4',
      sotto: './4 ab5/2 eb5/2 | ./4 g5/2 eb5/2 | ./4 c6/2 ab5/2 | ./4 g5/2 eb5/2 | ./4 ab5/2 f5/2 | ./4 ab5/2 eb5/2 | f5 d5 ab4 d5 f5/2 ab5/2 | b5/2 g5/2 f5/2 d5/2' },
  } };

const SCALETTA = {
  luoghi: { borgo: 'borgo', negozio: 'negozio', emporio: 'negozio', casa: 'casa', casetta: 'casetta', cimitero: 'cimitero', casaStrega: 'strega', gilda: 'negozio', miniera: 'vena', vena: 'vena',
    ...Object.fromEntries(['ribalta', 'ribaltaMagazzini', 'ribaltaAccademia', 'ribaltaOfficina', 'ribaltaPalestra', 'ribaltaSede'].map(nome => [nome, 'ribalta'])) },
  pagine: { titolo: 'titolo', nuova: 'titolo', negozio: 'negozio', bottega: 'negozio', fabbro: 'fabbro', strega: 'strega', gilda: 'negozio', albero: 'albero', torre: 'porta', daUno: 'porta', vena: 'vena', nani: 'vena', riposo: 'riposo', potenzia: 'riposo', finale: 'finale', titoli: 'finale' },
  zone: {
    cripta: { scontro: 'cripta', boss: 'bossCripta' }, fucina: { scontro: 'fucina', boss: 'bossFucina' }, arena: { scontro: 'arena', boss: 'bossArena' },
    castello: { scontro: 'castello', boss: 'bossCastello' }, osservatorio: { scontro: 'osservatorio', boss: 'bossOsservatorio' },
    teatro: { scontro: 'teatro', boss: 'bossTeatro' }, tribunale: { scontro: 'tribunale', boss: 'bossTribunale' },
    giardino: { scontro: 'giardino', boss: 'bossGiardino' },
    pozzo: { scontro: 'pozzo', boss: 'bossPozzo' },
    mezzanino: { scontro: 'mezzanino', boss: 'bossMezzanino' },
    casa: { scontro: 'vuoto', boss: 'bossVuoto' },
    cima: { scontro: 'cima', boss: 'bossCima' },
    stazione: { scontro: 'stazione', boss: 'bossStazione' },
    centrale: { scontro: 'centrale', boss: 'bossCentrale' },
    fondamenta: { scontro: 'fondamenta', boss: 'bossFondamenta' },
  },
  tombe: { becchino: 'bossCimitero' },       // le ombre suonano la musica della loro zona, tranne chi una zona non ce l'ha
  ondate: 'ondate',                          // i Sotterranei, da qualunque zona arrivino i nemici
  vena: 'ondate',                            // gli scontri della Vena, che è lì sotto anche lei: a ogni scontro un po' più veloce
  ingaggi: { scontro: 'tribunale', boss: 'bossTribunale' },   // l'ufficio del Caporale. Gli altri capitoli suonano la musica della loro zona
  attutite: ['schieramento', 'buff', 'percorso', 'camerino', 'buffPresi', 'pausa', 'bivio', 'dimentica', 'dimenticaChi'],          // si sente ancora lo scontro, come da dietro una porta
  sopra: ['lato', 'paga'],                   // si apre a ogni round: la musica non si muove
};

if (typeof module !== 'undefined') module.exports = { SUONI, BRANI, SCALETTA };
