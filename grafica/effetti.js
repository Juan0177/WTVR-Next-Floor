/* EFFETTI: tutti i rumori del gioco, descritti a numeri. Nessun file audio: li calcola sintesi.js, dove è spiegato che cosa vuol dire ogni voce.
   PERCUSSIONI: quelle dei brani. RUMORI: gli effetti. EVENTI: quale effetto fa ogni evento dello scontro, quando ne basta uno sempre uguale */
const PERCUSSIONI = {
  cassa:      { strati: [{ hz: [130, 42], scende: 0.09, dura: 0.26, volume: 0.42 }, { rumore: [1800, 700], dura: 0.02, volume: 0.12 }] },
  tamburo:    { strati: [{ hz: [190, 105], scende: 0.06, dura: 0.28, volume: 0.32 }, { rumore: [900], dura: 0.06, volume: 0.1 }] },
  rullante:   { strati: [{ hz: [210, 160], scende: 0.04, dura: 0.1, volume: 0.13 }, { rumore: [2600], dura: 0.17, volume: 0.17 }] },
  mani:       { strati: [0, 0.012, 0.026].map((a, i) => ({ rumore: [1500], dura: i > 1 ? 0.13 : 0.03, volume: 0.17, a })) },
  piatto:     { lato: 0.25, strati: [{ rumore: [5500], alto: true, dura: 0.06, volume: 0.07 }] },
  ticchettio: { lato: -0.3, strati: [{ metallo: [2350, 3700], dura: 0.035, volume: 0.06 }] },
  incudine:   { lato: 0.25, strati: [{ metallo: [1180, 1870, 3160, 4380], dura: 0.45, volume: 0.045 }, { rumore: [4000], dura: 0.02, volume: 0.08 }] },
  martelletto: { lato: 0.1, strati: [{ hz: [620, 390], scende: 0.02, dura: 0.09, volume: 0.24 }, { metallo: [1130, 1710], dura: 0.035, volume: 0.06 }, { rumore: [2200, 900], dura: 0.025, volume: 0.2 }] },
  goccia:     { lato: -0.4, strati: [{ hz: [520, 1350], scende: 0.05, dura: 0.09, volume: 0.13 }, { hz: [760, 1700], scende: 0.04, dura: 0.06, volume: 0.05, a: 0.08 }] },
  moneta:     { lato: 0.4, strati: [{ metallo: [3150, 4870, 7300], dura: 0.22, volume: 0.05 }, { metallo: [3150, 4870], dura: 0.12, volume: 0.03, a: 0.06 }] },
};

// Un colpo di martelletto sul legno, da solo o dentro a un effetto più lungo
const martelletto = (a, volume) => [{ hz: [560, 340], scende: 0.02, dura: 0.1, volume, a }, { metallo: [1020, 1540], dura: 0.035, volume: volume / 5, a }, { rumore: [1900, 800], dura: 0.03, volume: volume * 0.7, a }];

// Una bolla che sale: si sente quando qualcosa entra nell'acqua
const bolla = (a, hz, volume) => ({ hz: [hz, hz * 2.4], scende: 0.06, dura: 0.11, volume, a });

// Note una dopo l'altra
const inScala = (onda, note, passo, dura, volume) => note.map((hz, i) => ({ onda, hz: [hz], dura, volume, a: i * passo }));
const RUMORI = {
  // Pulsanti, compere, borgo
  tocco:     [{ onda: 'quadra', hz: [620, 840], dura: 0.05, volume: 0.11 }],
  no:        [{ onda: 'quadra', hz: [190, 150], dura: 0.12, volume: 0.13 }],
  compra:    [{ onda: 'quadra', hz: [988], dura: 0.09, volume: 0.14 }, { onda: 'quadra', hz: [1319], dura: 0.32, volume: 0.14, a: 0.075 }],
  sblocca:   inScala('triangolo', [523, 659, 784, 1047, 1319], 0.06, 0.4, 0.2),
  buff:      inScala('triangolo', [659, 988, 1319], 0.07, 0.35, 0.2),
  porta:     [{ rumore: [500, 260], dura: 0.16, volume: 0.35 }, { hz: [150, 95], dura: 0.12, volume: 0.25, a: 0.05 }],
  erba:      [{ rumore: [2600, 1700], dura: 0.05, volume: 0.05 }],
  pietra:    [{ rumore: [900, 600], dura: 0.035, volume: 0.09 }],
  legno:     [{ hz: [170, 120], dura: 0.05, volume: 0.09 }, { rumore: [700], dura: 0.03, volume: 0.05 }],
  lettera:   [{ onda: 'quadra', hz: [440], dura: 0.035, volume: 0.045 }],

  // La Stazione di Ribalta: le palette del tabellone, il fischietto, il treno che non ferma, una valigia che si apre
  palette:   [0, 0.05, 0.1, 0.16, 0.21, 0.27, 0.34, 0.42].map(a => ({ rumore: [3200, 1400], dura: 0.03, volume: 0.13, a })),
  fischietto: [{ onda: 'quadra', hz: [2093, 2217], dura: 0.16, volume: 0.07 }, { onda: 'quadra', hz: [2093, 2349], dura: 0.34, volume: 0.07, a: 0.2 }],
  treno:     [{ onda: 'sega', hz: [233, 220], dura: 0.9, volume: 0.13 }, { onda: 'sega', hz: [277, 262], dura: 0.9, volume: 0.1 }, { rumore: [300, 1500], dura: 1.3, volume: 0.42, attacco: 0.35 }, ...[0.3, 0.42, 0.66, 0.78, 1.02, 1.14].map(a => ({ hz: [120, 52], scende: 0.06, dura: 0.12, volume: 0.34, a }))],
  serratura: [{ metallo: [1480, 2210], dura: 0.05, volume: 0.1 }, { metallo: [1180, 1870], dura: 0.08, volume: 0.1, a: 0.09 }, { rumore: [900, 400], dura: 0.16, volume: 0.25, a: 0.16 }],

  // Come si attacca
  fendente:  [{ rumore: [900, 3600], dura: 0.13, volume: 0.3, attacco: 0.03 }],
  freccia:   [{ rumore: [4200, 1500], dura: 0.12, volume: 0.22 }, { onda: 'triangolo', hz: [720, 260], dura: 0.09, volume: 0.16 }],
  giro:      [{ rumore: [500, 3200], dura: 0.26, volume: 0.32, attacco: 0.1 }],
  luce:      inScala('seno', [784, 1175, 1568], 0.045, 0.35, 0.11),
  posa:      [{ hz: [110, 48], dura: 0.35, volume: 0.45 }, { rumore: [420, 160], dura: 0.25, volume: 0.35 }],
  fiamma:    [{ rumore: [380, 1500], dura: 0.55, volume: 0.42, attacco: 0.09 }, { hz: [90, 60], dura: 0.4, volume: 0.25 }],
  schegge:   [2900, 3700, 2500, 4300].map((hz, i) => ({ metallo: [hz, hz * 1.47], dura: 0.14, volume: 0.05, a: i * 0.05 })),
  soffio:    [{ rumore: [2200, 700], dura: 0.35, volume: 0.2, attacco: 0.08 }],
  inchino:   [...inScala('quadra', [523, 659, 784], 0.08, 0.14, 0.09), { rumore: [1500], dura: 0.05, volume: 0.15, a: 0.24 }],
  rete:      [{ rumore: [1600, 500], dura: 0.22, volume: 0.28, attacco: 0.05 }],
  evoca:     [{ onda: 'sega', hz: [70, 160], dura: 0.6, volume: 0.13, attacco: 0.15 }, { hz: [330, 233], dura: 0.6, volume: 0.13, attacco: 0.1 }],
  carica:    [{ onda: 'sega', hz: [80, 330], dura: 0.55, volume: 0.13, attacco: 0.3, tiene: true }],
  prenota:   [...inScala('quadra', [587, 880], 0.06, 0.12, 0.09), { rumore: [600, 3200], dura: 0.18, volume: 0.14, attacco: 0.08 }],
  ulti:      [{ onda: 'sega', hz: [110, 440], dura: 0.5, volume: 0.12, attacco: 0.2, tiene: true }, { rumore: [400, 4500], dura: 0.55, volume: 0.22, attacco: 0.35, tiene: true }, ...inScala('quadra', [587, 880, 1175], 0, 0.7, 0.06).map(s => ({ ...s, a: 0.4 }))],
  schianto:  [{ hz: [150, 36], dura: 0.7, volume: 0.6 }, { rumore: [2600, 200], dura: 0.6, volume: 0.45 }],

  // Che cosa succede a chi viene colpito
  colpo:     [{ hz: [210, 65], scende: 0.07, dura: 0.15, volume: 0.42 }, { rumore: [1300, 500], dura: 0.1, volume: 0.32 }],
  colpoForte: [{ hz: [190, 42], scende: 0.12, dura: 0.3, volume: 0.55 }, { rumore: [2000, 350], dura: 0.2, volume: 0.45 }],
  critico:   [{ hz: [240, 50], scende: 0.1, dura: 0.28, volume: 0.5 }, { rumore: [2800, 500], dura: 0.18, volume: 0.42 }, { metallo: [1760, 2637, 3520], dura: 0.35, volume: 0.06 }],
  parato:    [{ metallo: [620, 930, 1480], dura: 0.16, volume: 0.1 }, { hz: [160, 110], dura: 0.1, volume: 0.25 }],
  brucia:    [{ rumore: [1800, 700], dura: 0.2, volume: 0.28 }, { rumore: [4200], dura: 0.03, volume: 0.2, a: 0.07 }],
  cura:      inScala('triangolo', [523, 659, 784, 1047], 0.055, 0.32, 0.17),
  scudo:     [{ hz: [330, 520], dura: 0.35, volume: 0.2 }, { metallo: [1040, 1560], dura: 0.4, volume: 0.05, a: 0.05 }],
  vetro:     [3100, 4200, 2600, 5200, 3600, 4700].map((hz, i) => ({ metallo: [hz, hz * 1.31], dura: 0.22, volume: 0.055, a: i * 0.028 })).concat({ rumore: [5000, 3500], alto: true, dura: 0.12, volume: 0.25 }),
  scudoRotto: [2100, 3100, 4200, 2600, 5200].map((hz, i) => ({ metallo: [hz, hz * 1.31], dura: 0.3, volume: 0.055, a: i * 0.035 })).concat({ hz: [200, 45], dura: 0.4, volume: 0.5 }, { rumore: [3000, 600], dura: 0.25, volume: 0.35 }),
  regge:     [{ metallo: [440, 663, 990], dura: 0.5, volume: 0.11 }, { hz: [120, 90], dura: 0.15, volume: 0.3 }],
  esplode:   [{ rumore: [1500, 110], dura: 0.6, volume: 0.65 }, { hz: [120, 32], dura: 0.5, volume: 0.55 }],
  muore:     [{ onda: 'quadra', hz: [330, 48], dura: 0.38, volume: 0.13 }, { rumore: [1500, 250], dura: 0.35, volume: 0.25 }],
  cade:      [{ onda: 'triangolo', hz: [440, 98], dura: 0.7, volume: 0.32 }, { hz: [110, 45], dura: 0.25, volume: 0.45, a: 0.45 }],
  ritardo:   inScala('quadra', [440, 330], 0.07, 0.12, 0.1),
  anticipo:  inScala('quadra', [440, 660], 0.07, 0.12, 0.1),
  combo:     inScala('quadra', [784, 988, 1175], 0.05, 0.16, 0.1),
  rabbia:    [{ onda: 'sega', hz: [75, 46], dura: 0.8, volume: 0.3, attacco: 0.06 }, { onda: 'sega', hz: [79, 49], dura: 0.8, volume: 0.25, attacco: 0.06 }, { rumore: [300, 120], dura: 0.8, volume: 0.45, attacco: 0.06 }],
  maledici:  [...inScala('triangolo', [466, 440, 311], 0.09, 0.4, 0.2), { onda: 'sega', hz: [98, 62], dura: 0.6, volume: 0.13, attacco: 0.1 }],
  // Il Tribunale. La legge batte a ogni round, quindi è corta e piano; nell'assoluzione le voci partono dalla stessa nota e si aprono in un accordo
  legge:     martelletto(0, 0.24),
  condanna:  [...martelletto(0, 0.34), ...martelletto(0.15, 0.38), { hz: [98, 41], scende: 0.3, dura: 0.6, volume: 0.32, a: 0.16 }, { onda: 'sega', hz: [65, 49], dura: 0.5, volume: 0.1, a: 0.16 }],
  assoluzione: [[523, 262], [523, 392], [523, 659], [523, 784]].map(hz => ({ onda: 'triangolo', hz, scende: 0.14, dura: 0.65, volume: 0.13, attacco: 0.03 })).concat({ onda: 'triangolo', hz: [1047], dura: 0.5, volume: 0.09, a: 0.16 }),
  // Il Pozzo. La moneta tintinna in aria e poi cade nell'acqua; il debito sono le stesse monete, contate una sull'altra, e un peso che arriva in fondo
  moneta:    [{ metallo: [2637, 4080, 6300], dura: 0.32, volume: 0.075 }, { metallo: [3136, 4850], dura: 0.2, volume: 0.05, a: 0.09 }, { rumore: [2400, 700], dura: 0.16, volume: 0.24, a: 0.32 }, bolla(0.34, 420, 0.3), bolla(0.45, 640, 0.16), bolla(0.56, 860, 0.08)],
  debito:    [...[[0, 2400], [0.1, 2140], [0.2, 1800]].map(([a, hz]) => ({ metallo: [hz, hz * 1.55], dura: 0.14, volume: 0.075, a })), { hz: [150, 48], scende: 0.2, dura: 0.5, volume: 0.42, a: 0.3 }, { onda: 'triangolo', hz: [233, 175], scende: 0.25, dura: 0.45, volume: 0.16, a: 0.3 }, { rumore: [600, 200], dura: 0.2, volume: 0.25, a: 0.3 }],
  lento:     [{ onda: 'triangolo', hz: [494, 165], dura: 0.6, volume: 0.24, attacco: 0.03 }, { onda: 'triangolo', hz: [508, 159], dura: 0.6, volume: 0.16, attacco: 0.03 }, { rumore: [900, 220], dura: 0.55, volume: 0.22, attacco: 0.12 }],
  scotta:    [{ metallo: [1900, 2950], dura: 0.12, volume: 0.06 }, { rumore: [5200, 3000], alto: true, dura: 0.42, volume: 0.24, attacco: 0.02 }, ...[0.07, 0.15, 0.26].map(a => ({ rumore: [3600], dura: 0.025, volume: 0.2, a }))],
  // Il becchino. scritto: la penna che gratta la carta e la terra che si apre; affonda: una palata, e il fondo che scende
  scritto:   [0, 0.07, 0.13, 0.22].map((a, i) => ({ rumore: [3200 + i % 2 * 900, 2400], q: 1.4, dura: 0.055, volume: 0.17, a })).concat({ hz: [140, 52], scende: 0.2, dura: 0.45, volume: 0.42, a: 0.32 }, { rumore: [600, 180], dura: 0.35, volume: 0.32, a: 0.32 }),
  strappo:   [{ rumore: [1900, 4600], dura: 0.17, volume: 0.28, attacco: 0.02 }, { onda: 'triangolo', hz: [784], dura: 0.25, volume: 0.13, a: 0.13 }, { onda: 'triangolo', hz: [1175], dura: 0.35, volume: 0.13, a: 0.2 }],
  palata:    [{ rumore: [2600, 900], dura: 0.09, volume: 0.3 }, { metallo: [830, 1270], dura: 0.1, volume: 0.05 }, { rumore: [900, 260], dura: 0.3, volume: 0.34, a: 0.12 }],
  affonda:   [{ rumore: [2400, 800], dura: 0.08, volume: 0.28 }, { hz: [120, 34], scende: 0.35, dura: 0.7, volume: 0.55, a: 0.1 }, { rumore: [700, 120], dura: 0.55, volume: 0.36, a: 0.1 }],
  // Gli otto che si comprano finito il Giardino. catenaccio: anelli di ferro uno sull'altro; stilla: due gocce dense; bucato: acqua e un panno strizzato; cresce: l'impasto che si gonfia; aggancio: la corda che si tende di colpo
  catenaccio: [[0, 760], [0.05, 640], [0.1, 820]].map(([a, hz]) => ({ metallo: [hz, hz * 1.47], dura: 0.12, volume: 0.07, a })).concat({ hz: [150, 80], dura: 0.14, volume: 0.24, a: 0.1 }),
  stilla:    [bolla(0, 230, 0.2), bolla(0.08, 180, 0.18)],
  bucato:    [bolla(0, 440, 0.13), bolla(0.06, 620, 0.12), bolla(0.13, 880, 0.1), { rumore: [1600, 4200], dura: 0.24, volume: 0.16, attacco: 0.05 }],
  cresce:    [{ onda: 'triangolo', hz: [262, 523], dura: 0.35, volume: 0.24, attacco: 0.06 }, { onda: 'triangolo', hz: [330, 659], dura: 0.4, volume: 0.15, attacco: 0.06, a: 0.08 }],
  aggancio:  [{ rumore: [3000, 1200], dura: 0.07, volume: 0.24 }, { onda: 'triangolo', hz: [196, 294], scende: 0.05, dura: 0.3, volume: 0.28, a: 0.04 }],
  // La Centrale. lampadina: il clic dell'interruttore e il vetro che canta; corto: la scarica e il colpo; spento: il ronzio che scende, e poi niente
  lampadina: [{ rumore: [3200], dura: 0.02, volume: 0.16 }, { metallo: [1568, 2349], dura: 0.3, volume: 0.06, a: 0.02 }, { onda: 'triangolo', hz: [784], dura: 0.22, volume: 0.12, a: 0.02 }],
  corto:     [{ rumore: [5200, 2400], alto: true, dura: 0.3, volume: 0.3 }, ...[0, 0.06, 0.15].map(a => ({ onda: 'sega', hz: [120, 60], dura: 0.07, volume: 0.22, a })), { hz: [170, 38], scende: 0.12, dura: 0.5, volume: 0.5, a: 0.18 }],
  spento:    [{ onda: 'sega', hz: [196, 33], dura: 0.9, volume: 0.2, tiene: true }, { onda: 'sega', hz: [199, 34], dura: 0.9, volume: 0.16, tiene: true }, { hz: [90, 30], dura: 0.6, volume: 0.5, a: 0.45 }, { rumore: [2200, 200], dura: 0.5, volume: 0.24 }],
  scioglie:  [bolla(0, 520, 0.15), bolla(0.08, 780, 0.12)],
  livello:   inScala('quadra', [523, 659, 784, 1047], 0.09, 0.3, 0.11),
  folla:     [{ rumore: [700, 1300], q: 0.6, dura: 1.3, volume: 0.24, attacco: 0.35, tiene: true }],
  fischi:    [{ rumore: [500, 320], q: 0.6, dura: 0.8, volume: 0.24, attacco: 0.15, tiene: true }],

  // La parata
  attento:   inScala('quadra', [880, 880], 0.09, 0.07, 0.12),
  perfetta:  [{ metallo: [1568, 2349, 3136, 4699], dura: 0.7, volume: 0.085 }, { rumore: [5000], alto: true, dura: 0.05, volume: 0.3 }],
  blocco:    [{ metallo: [523, 784, 1210], dura: 0.25, volume: 0.13 }, { rumore: [1800], dura: 0.05, volume: 0.25 }],
  fallita:   [{ onda: 'quadra', hz: [220, 110], dura: 0.25, volume: 0.14 }],
};

const EVENTI = {
  cura: 'cura', scudo: 'scudo', vetroRotto: 'vetro', infranto: 'scudoRotto', scudoRotto: 'scudoRotto', scudoRegge: 'regge', scudoRialzato: 'scudo', riverbero: 'fiamma', rinasce: 'cura', nuovaBarra: 'rabbia', siSiede: 'posa',
  siRialza: 'rabbia', rimbalzo: 'schegge', vetroSaldato: 'scudo', furia: 'rabbia', crollo: 'schianto', esplosione: 'esplode', fase2: 'rabbia', parata: 'attento', contro: 'attento', turnoRubato: 'fischi', rabbia: 'rabbia', evocato: 'posa',
  ritardo: 'ritardo', anticipo: 'anticipo', ovazione: 'folla', combo: 'combo', maledetto: 'maledici', perTutti: 'livello',
  legge: 'legge', condanna: 'condanna', assoluzione: 'assoluzione',
  desiderio: 'moneta', debito: 'debito',
  lato: 'giro', buffPorta: 'buff', ricordi: 'rabbia', ritrovato: 'cura',
  immune: 'regge', link: 'rabbia', premioRegola: 'sblocca', scritto: 'scritto', preso: 'maledici', liberato: 'scioglie', nonMorto: 'maledici', tornaVivo: 'cura',
  tabellone: 'palette', inCoincidenza: 'fischietto', treno: 'treno', valigiaAperta: 'serratura',
  ceppi: 'catenaccio', incisione: 'stilla', lavato: 'bucato', respinto: 'bucato', lievito: 'cresce', arpionato: 'aggancio', risonanza: 'combo',
};

if (typeof module !== 'undefined') module.exports = { PERCUSSIONI, RUMORI, EVENTI };
