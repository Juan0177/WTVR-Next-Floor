/* =====================================================================
   ASPETTO: tutto ciò che si vede e che si può ritoccare senza toccare il codice
   ---------------------------------------------------------------------
   Per usare sprite veri: metti i PNG in grafica/asset/, cambia qui sotto
   "foglio", misure e fotogrammi, poi esegui  node grafica/strumenti/genera.js
   I numeri di gioco non stanno qui: arrivano da DATI, nel prototipo.
   ===================================================================== */

// I quattro segnaposto hanno le stesse misure: 6 colonne da 48x48, una riga per animazione.
// da: primo fotogramma, contando da 0 in alto a sinistra. colpo: fotogramma in cui l'attacco arriva.
// Se il pacchetto ha un file per animazione, si aggiunge "foglio" alla singola animazione
const SEGNAPOSTO = {
  largo: 48, alto: 48,
  piedi: [22, 45],            // dove il personaggio tocca terra, dentro al fotogramma
  testa: [13, 2, 20, 20],     // riquadro del ritratto: x, y, larghezza, altezza
  guarda: 'destra',           // da che parte guarda il disegno originale
  animazioni: {
    fermo:   { da: 0,  quanti: 4, fps: 5, ripeti: true },
    attacco: { da: 6,  quanti: 6, fps: 12, colpo: 3 },
    colpito: { da: 12, quanti: 2, fps: 9 },
    morte:   { da: 18, quanti: 6, fps: 10 },
  },
};

const ASPETTO = {
  schermo: { largo: 640, alto: 360 },

  // Le chiavi sono gli id di DATI.personaggi e DATI.nemici. modo: come attacca di solito
  unita: {
    lui:       { ...SEGNAPOSTO, foglio: 'segnaposto/john.png',      modo: 'mischia' },
    lei:       { ...SEGNAPOSTO, foglio: 'segnaposto/jane.png',      modo: 'tiro', bocca: [42, 21] },
    scheletro: { ...SEGNAPOSTO, foglio: 'segnaposto/scheletro.png', modo: 'mischia' },
    arciere:   { ...SEGNAPOSTO, foglio: 'segnaposto/arciere.png',   modo: 'tiro', bocca: [42, 21] },
  },

  // Solo le mosse che si distinguono dal modo di chi le usa. luce: una delle tinte qui sotto
  mosse: {
    affondo:       { luce: 'calda', forte: true },
    spazzata:      { modo: 'spazzata', luce: 'calda' },
    marchio:       { luce: 'rossa' },
    frecciaGelida: { luce: 'fredda', tinta: 0x9fd8ff },
  },

  posti: {                    // dove poggiano i piedi, sullo schermo da 640x360
    eroi: { lui: [232, 226], lei: [146, 210] },
    nemici: [[406, 226], [550, 210], [478, 200]],
  },

  // Tre strati: più "segue" è alto, più lo strato si sposta quando l'inquadratura si muove
  sfondo: [
    { foglio: 'segnaposto/sfondo-lontano.png', x: -20, segue: 0.4, sopra: false },
    { foglio: 'segnaposto/sfondo-medio.png',   x: -20, segue: 1,   sopra: false },
    { foglio: 'segnaposto/sfondo-vicino.png',  x: -30, segue: 1.8, sopra: true },
  ],
  inquadratura: { eroi: -6, nemici: 6 },

  // Ogni luce ha tre raggi, dal più largo al più stretto: con il buio fanno 4 fasce nette
  luci: {
    buio: '#545d98',
    buioUlti: '#23264f',
    tinte: {
      calda:  ['#9a8596', '#dcaa80', '#ffe6b4'],
      fredda: ['#5f7fb4', '#8fc4e6', '#e4fbff'],
      rossa:  ['#8d5b80', '#dc8478', '#ffe0cc'],
      ulti:   ['#c08f7a', '#ffd28a', '#fff8e0'],
      spettrale: ['#7383b5', '#97a9d2', '#c8d6f0'],
    },
    torcia:  { x: 320, y: 94, raggi: [178, 122, 66], tremolio: 5, ogni: 110 },   // tremolio in pixel, ogni in millisecondi
    eroe:    [56, 42, 27],
    nemico:  [36, 24, 0],     // un filo di luce fredda, perché si leggano anche al buio
    freccia: [44, 28, 14],
    colpo:   [84, 56, 30],
    colpoForte: [120, 84, 46],
    ulti:    [330, 230, 130],
  },

  polvere: { quanta: 46, colori: [0xb9bfe0, 0xd9cfae], braci: 7 },

  effetti: {
    fiamma:   { foglio: 'segnaposto/fiamma.png',   largo: 16,  alto: 24,  fps: 9 },
    freccia:  { foglio: 'segnaposto/freccia.png',  largo: 18,  alto: 5,   fps: 1 },
    impatto:  { foglio: 'segnaposto/impatto.png',  largo: 40,  alto: 40,  fps: 16 },
    spazzata: { foglio: 'segnaposto/spazzata.png', largo: 160, alto: 56,  fps: 14 },
    incrocio: { foglio: 'segnaposto/incrocio.png', largo: 160, alto: 120, fps: 11 },
    onda:     { foglio: 'segnaposto/onda.png',     largo: 160, alto: 60,  fps: 11 },
  },

  icone: { foglio: 'segnaposto/icone.png', largo: 13, alto: 13,
           nomi: ['mischia', 'tiro', 'carica', 'altro', 'scudo', 'marchio', 'punto', 'puntoVuoto', 'turno', 'schermo'] },

  // corpo: con questa misura ogni quadretto del disegno originale diventa un pixel esatto (1400 unità / 75)
  carattere: { file: 'lib/jersey-10-latin-400-normal.woff2', corpo: 1400 / 75, riga: 14 },

  colori: {
    fondo: 0x171926, scheda: 0x262a40, bordo: 0x4b5273, bordoVivo: 0xffe08a, spento: 0x1d2032,
    testo: 0xf4f1e6, tenue: 0xa9afca, male: 0xff8468, bene: 0x8fe08a, oro: 0xffd27a, marchio: 0xff7a5c,
    vita: 0x6cc36a, vitaBassa: 0xf0603c, vitaVuota: 0x3a2433, energia: 0x8a5a26, energiaPiena: 0xb8741f, intesa: 0x7fc4ff,
  },
};

if (typeof module !== 'undefined') module.exports = ASPETTO;
