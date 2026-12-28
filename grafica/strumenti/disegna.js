// Disegna i segnaposto in grafica/segnaposto/. Uso: node grafica/strumenti/disegna.js
// Serve solo a chi vuole cambiare i segnaposto: per usare sprite veri basta grafica/aspetto.js.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js');
const cartella = path.join(__dirname, '../segnaposto');
const salva = (nome, tela) => fs.writeFileSync(path.join(cartella, nome + '.png'), tela.png());
const LATO = 48, TERRA = 45, NERO = '#14111c';

// Lo stesso manichino più grande: si ingrandiscono le misure, non i pixel, così contorni e dettagli restano fini
class Scala {
  constructor(t, k, dx = 0) { this.t = t; this.k = k; this.dx = dx; }
  punto(x, y, c) { this.rett(x, y, 1, 1, c); }
  rett(x, y, l, a, c) {
    const { k, dx } = this, X = Math.round(x * k) + dx, Y = Math.round(y * k);
    this.t.rett(X, Y, Math.max(1, Math.round((x + l) * k) + dx - X), Math.max(1, Math.round((y + a) * k) - Y), c);
  }
  ellisse(x, y, rx, ry, c) { const { k, dx } = this; this.t.ellisse(x * k + dx, y * k, rx * k, ry * k, c); }
  linea(x0, y0, x1, y1, c, s = 1) { const { k, dx } = this; this.t.linea(x0 * k + dx, y0 * k, x1 * k + dx, y1 * k, c, Math.max(1, Math.round(s * k))); }
  poligono(punti, c) { this.t.poligono(punti.map(([x, y]) => [x * this.k + this.dx, y * this.k]), c); }
  pezzo(contorno, disegna) { this.t.pezzo(contorno, q => disegna(new Scala(q, this.k, this.dx))); }
  ruotata(gradi, cx, cy, dx, dy) { const { k } = this; return new Scala(this.t.ruotata(gradi, cx * k + this.dx, cy * k, dx * k, dy * k), k, this.dx); }
}
const latoDi = nome => STILI[nome].lato || LATO;
const foglioVuoto = nome => { const t = new Tela(latoDi(nome), latoDi(nome)), { k, dx } = STILI[nome]; return k ? new Scala(t, k, dx) : t; };

/* ---------------------------------------------------------------------
   Personaggi: un manichino con le stesse articolazioni, vestito in modi diversi.
   Ogni posa sposta solo ciò che cambia rispetto a quella ferma.
   --------------------------------------------------------------------- */
const RIPOSO = { x: 0, giu: 0, busto: 0, testa: [0, 0], mano: [31, 31], dietro: [15, 31], piedi: [18, 26], arma: 60, corda: 0, freccia: false, scia: 0 };

const STILI = {
  john: {
    pelle: '#e2aa7c', pelleOmbra: '#b5764f', capelli: '#5b3423', capelliLuce: '#85502f', veste: '#b9482f', vesteOmbra: '#7e2c27', vesteLuce: '#dd7048',
    gambe: '#3b3a50', stivali: '#5a3a2a', bracci: '#8d93a6', cinta: '#e0b050', arma: 'spada', lama: '#dfe5ee', lamaOmbra: '#8d93a6',
  },
  jane: {
    pelle: '#edbb92', pelleOmbra: '#c08560', capelli: '#8e3b2c', capelliLuce: '#c05c39', veste: '#b77d1e', vesteOmbra: '#73480f', vesteLuce: '#e2ae45',
    gambe: '#4a3c55', stivali: '#6a432b', bracci: '#6a432b', cinta: '#f0dcae', arma: 'arco', legno: '#a4683a', lunghi: true, snella: true,
  },
  scheletro: {
    ossa: true, pelle: '#ddd9c3', pelleOmbra: '#97937f', veste: '#5d4a44', vesteOmbra: '#3f3233', vesteLuce: '#7d6657', occhi: '#ff6a3c',
    arma: 'spada', lama: '#b08a68', lamaOmbra: '#76523e', scudo: true,
  },
  arciere: {
    ossa: true, pelle: '#d3d6bd', pelleOmbra: '#8b9079', veste: '#4f7a5b', vesteOmbra: '#30503f', vesteLuce: '#79a575', occhi: '#b8f06a',
    arma: 'arco', legno: '#7b6a58', cappuccio: true, snella: true,
  },
  chierica: {
    pelle: '#f0c49c', pelleOmbra: '#c48e66', capelli: '#d9a94e', capelliLuce: '#f3d486', veste: '#3f8a80', vesteOmbra: '#27574f', vesteLuce: '#79c4b2',
    gambe: '#33474a', stivali: '#5d4836', bracci: '#e9e4d2', cinta: '#f4ecd2', arma: 'bastone', legno: '#b98a4e', globo: '#fff2b0', globoLuce: '#ffffff',
    lunghi: true, snella: true, tunica: true, fascia: '#f4ecd2',
  },
  // Una statua che si è alzata: testa squadrata con il muschio sopra, crepe e pugni larghi. Una corda le fa da cintura
  pietra: {
    k: 1.2, lato: 70, dx: 6, largo: 7, braccia: 7, pelle: '#a7acb8', pelleOmbra: '#6b7080', veste: '#868c9b', vesteOmbra: '#575c6c', vesteLuce: '#b9beca',
    gambe: '#6f7585', stivali: '#8a90a0', bracci: '#969cab', cinta: '#c9a56a', occhi: '#ffd27a', muschio: '#6f8f4a', muschioLuce: '#9dbd62', faccia: 'pietra', arma: 'pugni',
  },
  bruto: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#9aa57e', pelleOmbra: '#68734f', veste: '#7a4a70', vesteOmbra: '#4f2e4c', vesteLuce: '#a06a94',
    gambe: '#4b3a45', stivali: '#3a2c30', bracci: '#8a9570', cinta: '#c79a5a', occhi: '#ffb347', faccia: 'bruta', arma: 'mazza', legno: '#7a5236', ferro: '#8a8d9e', ferroLuce: '#c3c7d6',
  },
  spettro: {
    pelle: '#8fe0dc', pelleOmbra: '#3f9a9c', veste: '#2f7f86', vesteOmbra: '#1d5560', vesteLuce: '#6ec6c4', bracci: '#5cb4b4', occhi: '#f2ffe8',
    faccia: 'vuota', snella: true, fantasma: true, arma: 'artigli',
  },
  negromante: {
    pelle: '#d8d2c0', pelleOmbra: '#99927f', veste: '#6b4fa3', vesteOmbra: '#432f6c', vesteLuce: '#9a7fd0', bracci: '#543c86', cinta: '#c9a24e', occhi: '#8cf07a',
    faccia: 'vuota', tunica: true, arma: 'bastone', legno: '#5d4a44', globo: '#8cf07a', globoLuce: '#e4ffd4',
  },
  guardiano: {
    k: 1.75, lato: 98, dx: 7, largo: 7, braccia: 6, pelle: '#7f94bd', pelleOmbra: '#4d608a', veste: '#3f629c', vesteOmbra: '#28406c', vesteLuce: '#7fa0d4',
    gambe: '#34486f', stivali: '#5c7099', bracci: '#6c82ae', cinta: '#d6a94c', occhi: '#8ff0ff', faccia: 'elmo', arma: 'mazza', legno: '#5a4636', ferro: '#6f7690', ferroLuce: '#b6bfd8', scudoAlto: true,
  },
  re: {
    k: 1.85, lato: 104, dx: 8, largo: 6, pelle: '#e3dcc2', pelleOmbra: '#9d957c', veste: '#8c2f4b', vesteOmbra: '#571b33', vesteLuce: '#c25670',
    gambe: '#3a2436', stivali: '#6e5a3a', bracci: '#c79a3e', cinta: '#f0c454', occhi: '#ff5a3c', teschio: true, corona: '#f4c64a', manto: '#6a1f3a', mantoOmbra: '#431229',
    arma: 'spada', lama: '#e6dcc6', lamaOmbra: '#a07c6a',
  },
};

// La Fucina: automi di ferro con il fuoco nella pancia. macchina: testa a scatola e grata accesa sul petto
Object.assign(STILI, {
  automa: {
    pelle: '#b98a52', pelleOmbra: '#7a5636', veste: '#8a6f5c', vesteOmbra: '#57443c', vesteLuce: '#b99b80', gambe: '#4a4550', stivali: '#6e6672', bracci: '#7d7580',
    cinta: '#d19a48', occhi: '#ffb347', brace: '#ff8a3c', faccia: 'macchina', arma: 'artigli', camino: true,
  },
  martello: {
    k: 1.3, lato: 76, dx: 6, largo: 7, braccia: 6, pelle: '#a4a9bd', pelleOmbra: '#676c84', veste: '#646b8c', vesteOmbra: '#3f4460', vesteLuce: '#949cc0', gambe: '#3b3d50', stivali: '#555a72',
    bracci: '#7f86a4', cinta: '#d19a48', occhi: '#ff6a3c', brace: '#ff8a3c', faccia: 'macchina', arma: 'mazza', legno: '#6b4a34', ferro: '#8a5a44', ferroLuce: '#ff9a4a',
  },
  capomastro: {
    k: 1.75, lato: 98, dx: 7, largo: 8, braccia: 7, pelle: '#c98a5c', pelleOmbra: '#8a5638', veste: '#96631f', vesteOmbra: '#5e3b14', vesteLuce: '#cf9440', gambe: '#3c3440', stivali: '#4d3a30',
    bracci: '#a5714a', cinta: '#5a5f78', occhi: '#ffcf5a', brace: '#ff8a3c', faccia: 'saldatore', arma: 'mazza', legno: '#5a4030', ferro: '#7b8198', ferroLuce: '#ffb050',
  },
  colosso: {
    k: 1.85, lato: 104, dx: 8, largo: 8, braccia: 8, pelle: '#8d7a7c', pelleOmbra: '#5c4b52', veste: '#7f3d38', vesteOmbra: '#4f2429', vesteLuce: '#b8655a', gambe: '#3d3038', stivali: '#66505a',
    bracci: '#7d6a70', cinta: '#d19a48', occhi: '#ffe08a', brace: '#ffb347', faccia: 'macchina', arma: 'mazza', legno: '#4a3a3a', ferro: '#6a6478', ferroLuce: '#ff8a3c', camino: true, corna: true,
  },
});

function braccio(t, da, a, s, davanti) {
  const g = [(da[0] + a[0]) / 2 - (davanti ? 1 : 2), (da[1] + a[1]) / 2 + 2], osso = s.ossa;
  t.pezzo(NERO, p => {
    p.linea(...da, ...g, osso ? s.pelle : davanti ? s.veste : s.vesteOmbra, osso ? 2 : s.braccia || 4);
    p.linea(...g, ...a, osso ? s.pelleOmbra : s.bracci, osso ? 2 : (s.braccia || 4) - 1);
    if (s.arma === 'pugni') { p.rett(a[0] - 3, a[1] - 3, 8, 7, s.pelle); p.rett(a[0] - 3, a[1] + 2, 8, 2, s.pelleOmbra); p.rett(a[0] - 2, a[1] - 3, 6, 1, s.vesteLuce); p.rett(a[0] + 2, a[1], 1, 2, s.pelleOmbra); }
    else p.rett(a[0] - 1, a[1] - 1, 3, 3, s.pelle);
  });
}

function gamba(t, anca, piede, s, davanti) {
  const gin = [(anca[0] + piede) / 2 + 1, (anca[1] + TERRA) / 2];
  t.pezzo(NERO, p => {
    if (s.ossa) {
      p.linea(...anca, ...gin, davanti ? s.pelle : s.pelleOmbra, 2);
      p.linea(...gin, piede, TERRA - 1, davanti ? s.pelle : s.pelleOmbra, 2);
      p.rett(piede - 1, TERRA - 1, 5, 2, davanti ? s.pelle : s.pelleOmbra);
      return;
    }
    p.linea(...anca, ...gin, s.gambe, 4);
    p.linea(...gin, piede, TERRA - 3, s.stivali, 4);
    p.rett(piede - 2, TERRA - 2, 7, 3, s.stivali);
  });
}

function spada(t, mano, gradi, s) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), [x, y] = mano, lunga = 16;
  t.pezzo(NERO, p => {
    p.linea(x - dx * 3, y - dy * 3, x, y, '#6b4428', 2);
    p.linea(x + dx * 3, y + dy * 3, x + dx * lunga, y + dy * lunga, s.lama, 3);
    p.linea(x + dx * 3 - dy, y + dy * 3 + dx, x + dx * (lunga - 2) - dy, y + dy * (lunga - 2) + dx, s.lamaOmbra, 1);
    p.linea(x + dx * 2 - dy * 3, y + dy * 2 + dx * 3, x + dx * 2 + dy * 3, y + dy * 2 - dx * 3, s.cinta || s.lamaOmbra, 2);
  });
}

// Un'asta tenuta a metà, con in cima una testa di ferro oppure un globo che si accende quando lancia
function asta(t, mano, gradi, s, acceso) {
  const r = gradi * Math.PI / 180, dx = Math.cos(r), dy = -Math.sin(r), [x, y] = mano, mazza = s.arma === 'mazza', cima = mazza ? 13 : 15;
  const P = (d, f = 0) => [x + dx * d - dy * f, y + dy * d + dx * f];
  t.pezzo(NERO, p => {
    p.linea(...P(mazza ? -4 : -13), ...P(cima), s.legno, mazza ? 3 : 2);
    if (mazza) {
      p.poligono([P(8, -4), P(16, -5), P(18, 0), P(16, 5), P(8, 4)], s.ferro);
      p.linea(...P(9, -3), ...P(15, -4), s.ferroLuce, 1);
      p.linea(...P(12, -5), ...P(12, 5), s.ferroLuce, 1);
    } else {
      p.linea(...P(12, -3), ...P(12, 3), s.cinta, 1);
      p.ellisse(...P(cima + 2), acceso ? 5 : 3, acceso ? 5 : 3, s.globo);
      p.ellisse(...P(cima + 2), acceso ? 3 : 1, acceso ? 3 : 1, s.globoLuce);
    }
  });
}

function arco(t, mano, corda, conFreccia, s) {
  const [x, y] = mano, a = 11, tira = x - 3 - corda;
  t.pezzo(NERO, p => {
    for (let j = -a; j <= a; j++) {
      const curva = Math.round(5 * (1 - (j / a) ** 2)) - 3 - Math.round(corda / 5 * Math.abs(j) / a);
      p.rett(x + curva, y + j, 2, 1, s.legno);
    }
  });
  const punta = x - 3 - Math.round(corda / 5);
  t.linea(punta, y - a, tira, y, '#e8e4d8');
  t.linea(tira, y, punta, y + a, '#e8e4d8');
  if (conFreccia) {
    t.linea(tira, y, x + 7, y, '#f2e6c4');
    t.rett(x + 7, y - 1, 2, 3, '#ffffff');
  }
}

function testa(t, x, y, s, chiusi) {
  if (s.faccia === 'vuota') {                 // un cappuccio con dentro solo due occhi
    t.pezzo(NERO, p => {
      p.poligono([[x - 8, y + 8], [x - 8, y - 3], [x - 4, y - 9], [x + 3, y - 9], [x + 8, y - 3], [x + 7, y + 5], [x + 2, y + 8]], s.veste);
      p.linea(x - 7, y + 7, x - 7, y - 2, s.vesteOmbra, 2);
      p.linea(x - 3, y - 8, x + 3, y - 8, s.vesteLuce);
      p.ellisse(x + 2, y, 5, 6, '#171527');
      if (!chiusi) { p.rett(x + 1, y - 1, 2, 3, s.occhi); p.rett(x + 5, y - 1, 2, 3, s.occhi); }
      else { p.rett(x + 1, y + 1, 2, 1, s.occhi); p.rett(x + 5, y + 1, 2, 1, s.occhi); }
    });
    return;
  }
  if (s.faccia === 'pietra') {
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 8, y - 4], [x - 5, y - 8], [x + 5, y - 8], [x + 7, y - 4], [x + 7, y + 6]], s.pelle);
      p.rett(x - 7, y - 3, 3, 9, s.pelleOmbra);
      p.rett(x - 2, y - 3, 9, 2, s.pelleOmbra);         // la fronte sporge sugli occhi
      if (chiusi) p.rett(x, y, 6, 1, NERO);
      else { p.rett(x, y - 1, 2, 3, s.occhi); p.rett(x + 4, y - 1, 2, 3, s.occhi); }
      p.rett(x + 1, y + 4, 5, 1, s.pelleOmbra);
      p.linea(x - 4, y - 5, x - 2, y + 1, s.vesteOmbra);  // una crepa
      p.poligono([[x - 8, y - 4], [x - 6, y - 9], [x + 3, y - 10], [x + 5, y - 7], [x + 1, y - 6], [x - 3, y - 7], [x - 5, y - 2]], s.muschio);
      p.rett(x - 5, y - 9, 6, 1, s.muschioLuce);
    });
    return;
  }
  if (s.faccia === 'macchina') {
    t.pezzo(NERO, p => {
      if (s.camino) for (const [a, h] of [[-6, 4], [-1, 2]]) { p.rett(x + a, y - 7 - h, 3, h, s.pelleOmbra); p.rett(x + a - 1, y - 8 - h, 5, 2, s.pelle); }
      p.rett(x - 7, y - 7, 14, 13, s.veste);
      p.rett(x - 7, y - 7, 4, 13, s.vesteOmbra);
      p.rett(x - 7, y - 7, 14, 2, s.vesteLuce);
      p.rett(x - 2, y - 3, 9, 4, '#241318');
      if (!chiusi) { p.rett(x - 1, y - 2, 3, 2, s.occhi); p.rett(x + 4, y - 2, 3, 2, s.occhi); }
      p.rett(x - 2, y + 3, 9, 1, s.vesteOmbra);
      p.rett(x - 5, y - 1, 2, 2, s.cinta);
      if (s.corna) { p.poligono([[x - 7, y - 3], [x - 12, y - 8], [x - 11, y - 12], [x - 6, y - 7]], s.pelle); p.poligono([[x + 5, y - 6], [x + 10, y - 11], [x + 8, y - 13], [x + 3, y - 8]], s.pelle); }
    });
    return;
  }
  if (s.faccia === 'saldatore') {            // un uomo grosso, con la maschera di ferro e la barba di brace
    t.pezzo(NERO, p => {
      p.ellisse(x, y, 7, 7, s.pelle);
      p.rett(x - 7, y - 3, 4, 7, s.pelleOmbra);
      p.rett(x - 7, y - 7, 13, 4, s.cinta);
      p.rett(x - 2, y - 5, 9, 8, s.cinta);
      p.rett(x - 2, y - 5, 9, 1, s.ferro);
      p.rett(x, y - 2, 7, 3, '#241318');
      if (!chiusi) p.rett(x + 1, y - 1, 5, 1, s.occhi);
      p.poligono([[x - 4, y + 3], [x + 7, y + 3], [x + 6, y + 8], [x + 2, y + 12], [x - 2, y + 8]], '#b8481f');
      p.linea(x + 1, y + 4, x + 2, y + 10, '#ff9a4a', 2);
    });
    return;
  }
  if (s.faccia === 'elmo') {
    t.pezzo(NERO, p => {
      p.poligono([[x - 7, y + 6], [x - 7, y - 4], [x - 3, y - 8], [x + 4, y - 8], [x + 7, y - 4], [x + 7, y + 6]], s.veste);
      p.rett(x - 7, y - 3, 3, 9, s.vesteOmbra);
      p.linea(x - 3, y - 7, x + 4, y - 7, s.vesteLuce);
      p.rett(x - 1, y - 1, 8, 3, '#141526');
      p.rett(x + 2, y - 5, 2, 11, s.cinta);
      if (!chiusi) { p.rett(x, y, 2, 1, s.occhi); p.rett(x + 5, y, 2, 1, s.occhi); }
      p.poligono([[x - 6, y - 5], [x - 11, y - 9], [x - 10, y - 13], [x - 4, y - 8]], '#d8d2c0');
      p.poligono([[x + 5, y - 6], [x + 9, y - 10], [x + 8, y - 13], [x + 3, y - 8]], '#d8d2c0');
    });
    return;
  }
  if (s.faccia === 'bruta') {
    t.pezzo(NERO, p => {
      p.ellisse(x + 1, y + 1, 6, 6, s.pelle);
      p.rett(x - 2, y + 3, 9, 4, s.pelle);
      p.rett(x - 5, y - 2, 3, 6, s.pelleOmbra);
      p.rett(x - 1, y - 2, 8, 2, s.pelleOmbra);
      if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO);
      else { p.rett(x + 1, y, 2, 2, s.occhi); p.rett(x + 5, y, 2, 2, s.occhi); }
      p.rett(x, y + 5, 7, 1, NERO);
      p.rett(x + 1, y + 3, 1, 2, '#f2ecd8'); p.rett(x + 5, y + 3, 1, 2, '#f2ecd8');
      p.rett(x - 3, y - 6, 6, 2, s.veste);
    });
    return;
  }
  if (s.ossa || s.teschio) {
    t.pezzo(NERO, p => {
      p.ellisse(x, y - 1, 6, 6, s.pelle);
      p.rett(x - 3, y + 3, 8, 4, s.pelle);
      p.rett(x - 6, y - 2, 2, 4, s.pelleOmbra);
      p.rett(x - 3, y + 5, 7, 1, s.pelleOmbra);
      for (let i = -2; i < 5; i += 2) p.punto(x + i, y + 5, NERO);
      p.rett(x, y - 1, 2, 3, NERO); p.rett(x + 4, y - 1, 2, 3, NERO);
      p.punto(x + 1, y, s.occhi); p.punto(x + 4, y, s.occhi);
      p.punto(x + 3, y + 2, NERO);
    });
    if (s.cappuccio) t.pezzo(NERO, p => {
      p.poligono([[x - 8, y + 8], [x - 8, y - 4], [x - 3, y - 9], [x + 4, y - 8], [x + 7, y - 4], [x + 2, y - 5], [x - 2, y - 2], [x - 3, y + 8]], s.veste);
      p.linea(x - 7, y + 7, x - 7, y - 3, s.vesteOmbra, 2);
      p.linea(x - 2, y - 7, x + 5, y - 6, s.vesteLuce);
    });
    if (s.corona) t.pezzo(NERO, p => {
      p.poligono([[x - 7, y - 4], [x - 8, y - 11], [x - 4, y - 7], [x, y - 12], [x + 4, y - 7], [x + 8, y - 11], [x + 7, y - 4]], s.corona);
      p.rett(x - 6, y - 5, 13, 1, '#b8861f');
      p.rett(x - 1, y - 7, 2, 2, '#e0482a');
    });
    return;
  }
  if (s.lunghi) t.pezzo(NERO, p => {
    p.poligono([[x - 6, y - 4], [x - 2, y - 4], [x - 2, y + 9], [x - 6, y + 13], [x - 9, y + 10]], s.capelli);
    p.linea(x - 7, y + 1, x - 7, y + 9, s.capelliLuce);
  });
  t.pezzo(NERO, p => {
    p.ellisse(x, y, 6, 6, s.pelle);
    p.rett(x - 3, y + 4, 7, 2, s.pelleOmbra);
    p.rett(x - 6, y - 6, 12, 5, s.capelli);
    p.rett(x - 4, y - 7, 9, 2, s.capelli);
    p.rett(x - 6, y - 2, 4, 5, s.capelli);
    p.rett(x + 4, y - 3, 2, 2, s.capelli);
    p.rett(x - 2, y - 6, 6, 1, s.capelliLuce);
    if (!s.lunghi) { p.punto(x - 5, y - 8, s.capelli); p.punto(x + 2, y - 8, s.capelli); p.rett(x + 4, y - 7, 2, 2, s.capelli); }
    if (s.fascia) { p.rett(x - 6, y - 4, 12, 2, s.fascia); p.punto(x + 3, y - 4, '#5fd0c0'); }
    if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO);
    else { p.rett(x + 1, y, 1, 3, NERO); p.rett(x + 4, y, 1, 3, NERO); }
  });
}

function figura(nome, posa) {
  const s = STILI[nome], p = { ...RIPOSO, ...posa }, t = foglioVuoto(nome);
  const bx = 22 + p.x, by = 34 + p.giu, sx = bx + p.busto, sy = 22 + p.giu, m = s.largo || (s.snella ? 4 : 5);
  const spallaD = [sx + m - 1, sy + 1], spallaS = [sx - m, sy + 1];

  if (s.manto) t.pezzo(NERO, q => {
    q.poligono([[sx - m - 2, sy - 3], [sx + m, sy - 3], [bx + 2, TERRA - 3], [bx - m - 10, TERRA]], s.manto);
    q.linea(sx - m, sy, bx - m - 6, TERRA - 2, s.mantoOmbra, 2);
    q.rett(sx - m - 2, sy - 3, m * 2 + 3, 3, '#f0ead8');
  });
  braccio(t, spallaS, p.dietro, s, false);
  if (s.scudoAlto) t.pezzo(NERO, q => {
    const [a, b] = p.dietro;
    q.poligono([[a - 6, b - 11], [a + 6, b - 11], [a + 6, b + 4], [a, b + 11], [a - 6, b + 4]], s.vesteLuce);
    q.poligono([[a - 4, b - 9], [a + 4, b - 9], [a + 4, b + 3], [a, b + 8], [a - 4, b + 3]], s.vesteOmbra);
    q.rett(a - 1, b - 8, 2, 14, s.cinta); q.rett(a - 4, b - 3, 8, 2, s.cinta);
  });
  if (s.scudo) t.pezzo(NERO, q => {
    q.ellisse(p.dietro[0], p.dietro[1], 6, 6, '#6e5140');
    q.ellisse(p.dietro[0], p.dietro[1], 4, 4, '#8f6d50');
    q.rett(p.dietro[0] - 1, p.dietro[1] - 1, 3, 3, '#b3b0a4');
  });
  if (s.tunica) t.pezzo(NERO, q => {
    const [d, a] = p.piedi;
    q.poligono([[bx - m, by], [bx + m, by], [a + 3, TERRA + 1], [d - 5, TERRA + 1]], s.veste);
    q.linea(bx - m + 1, by + 2, d - 3, TERRA, s.vesteOmbra, 3);
    q.linea(bx + m - 1, by + 2, a + 1, TERRA - 1, s.vesteLuce);
    q.rett(d - 4, TERRA - 1, a - d + 7, 1, s.cinta);
  });
  else if (s.fantasma) t.pezzo(NERO, q => {   // la veste finisce in brandelli che non toccano terra
    const o = p.piedi[0] - 18;
    q.poligono([[bx - m - 1, by - 2], [bx + m, by - 2], [bx + 5, 40], [bx + 1 + o, 37], [bx - 2 + o, 43], [bx - 5 + o, 38], [bx - 10 + o, 42], [bx - 7, 36]], s.veste);
    q.linea(bx - m, by, bx - 7 + o, 39, s.vesteOmbra, 2);
    q.linea(bx + m - 1, by, bx + 4, 38, s.vesteLuce);
  });
  else {
    gamba(t, [bx - 2, by], p.piedi[0], s, false);
    gamba(t, [bx + 2, by], p.piedi[1], s, true);
  }

  t.pezzo(NERO, q => {                        // busto
    if (s.ossa) {
      q.linea(sx, sy - 2, bx, by, s.pelleOmbra, 2);
      for (let i = 0; i < 4; i++) q.rett(Math.round(sx - 4 + i / 2), sy + i * 3, 9 - i, 2, i % 2 ? s.pelleOmbra : s.pelle);
      q.rett(bx - 4, by - 1, 9, 5, s.veste);
      q.rett(bx - 4, by + 3, 3, 3, s.vesteOmbra);
      q.rett(bx + 2, by + 3, 3, 2, s.veste);
      if (s.cappuccio) q.poligono([[sx - 6, sy - 3], [sx + 5, sy - 3], [sx + 4, sy + 4], [sx - 3, sy + 7], [sx - 8, by + 2]], s.vesteOmbra);
      return;
    }
    q.poligono([[sx - m - 1, sy - 2], [sx + m, sy - 2], [bx + m - 1, by], [bx + m + 1, by + 5], [bx - m - 1, by + 5], [bx - m + 1, by]], s.veste);
    q.linea(sx - m, sy, bx - m + 1, by + 4, s.vesteOmbra, 3);
    q.linea(sx + m - 1, sy - 1, bx + m - 1, by - 2, s.vesteLuce);
    if (s.cinta) q.rett(bx - m + 1, by - 1, m * 2 - 1, 2, s.cinta);
    if (s.faccia === 'macchina') {            // la grata con il fuoco dentro
      q.rett(sx - 3, sy, 7, 7, '#241318');
      for (let i = 0; i < 3; i++) q.rett(sx - 2 + i * 2, sy + 1, 1, 5, s.brace);
    }
    if (s.faccia === 'saldatore') { q.rett(sx - 2, sy + 2, 7, 11, '#5a4030'); q.rett(sx - 2, sy + 2, 7, 1, '#8a6a4a'); }   // grembiule di cuoio
    if (s.muschio) {                          // crepe sul petto e muschio su una spalla
      q.linea(sx + 1, sy, sx + 3, sy + 4, s.vesteOmbra); q.linea(sx + 3, sy + 4, sx, sy + 8, s.vesteOmbra);
      q.rett(sx - m - 1, sy - 2, 6, 3, s.muschio); q.rett(sx - m, sy - 2, 3, 1, s.muschioLuce);
    }
    if (s.corona || s.faccia === 'elmo') { q.rett(sx - 2, sy, 5, 5, s.vesteLuce); q.rett(sx - 1, sy + 1, 3, 3, s.cinta); }
  });
  testa(t, sx + 1 + p.testa[0], sy - 9 + p.testa[1], s, p.chiusi);

  if (s.arma === 'spada') { spada(t, p.mano, p.arma, s); braccio(t, spallaD, p.mano, s, true); }
  else if (s.arma === 'mazza') { asta(t, p.mano, p.arma, s); braccio(t, spallaD, p.mano, s, true); }
  else if (s.arma === 'bastone') { asta(t, p.mano, p.arma === RIPOSO.arma ? 88 : p.arma, s, p.acceso); braccio(t, spallaD, p.mano, s, true); }
  else if (s.arma === 'pugni') braccio(t, spallaD, p.mano, s, true);
  else if (s.arma === 'artigli') {
    braccio(t, spallaD, p.mano, s, true);
    for (const [a, b] of [p.dietro, p.mano]) for (const j of [-2, 0, 2]) t.linea(a + 1, b + j, a + 5, b + j + 1, j ? s.pelle : '#ffffff');
  }
  else {
    arco(t, p.mano, p.corda, p.freccia, s);
    braccio(t, spallaD, p.mano, s, true);
    if (p.corda > 2) braccio(t, [sx - 1, sy + 1], [p.mano[0] - 3 - p.corda, p.mano[1]], s, true);
  }
  if (p.scia) {                               // la scia della lama: due archi pieni, chiaro e scuro
    const [da, a, r] = p.scia;
    for (let g = da; g <= a; g += 1) {
      const c = Math.cos(g * Math.PI / 180), d = -Math.sin(g * Math.PI / 180), k = (g - da) / (a - da);
      const spessore = Math.round(5 * Math.sin(k * Math.PI));
      for (let j = 0; j < spessore; j++) t.punto(23 + c * (r - j), 26 + d * (r - j), j < 2 ? '#ffffff' : s.fantasma ? '#8fe0dc' : s.ossa ? '#d9a67c' : '#ffd98a');
    }
  }
  return t;
}

// Cadere: la figura si inclina a scatti e resta distesa
const caduta = nome => {
  const base = figura(nome, { mano: [30, 28], dietro: [13, 28], arma: -30, chiusi: true, testa: [-1, 1] });
  const ginocchio = figura(nome, { giu: 5, busto: -2, testa: [-1, 2], mano: [29, 36], dietro: [13, 36], piedi: [14, 28], arma: -20, chiusi: true });
  return [figura(nome, { x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [11, 25], arma: 40, chiusi: true }), ginocchio,
    base.ruotata(-35, 22, 45, 6, 0), base.ruotata(-65, 22, 45, 14, -2), base.ruotata(-90, 22, 45, 19, -5), base.ruotata(-90, 22, 45, 19, -5)];
};

// Gli scheletri si smontano: cade prima il corpo, poi il cranio
const crollo = nome => {
  const s = STILI[nome], mucchio = quanto => {
    const t = new Tela(LATO, LATO);
    t.pezzo(NERO, p => {
      for (const [x0, y0, x1, y1] of [[10, 43, 20, 44], [17, 40, 27, 44], [26, 43, 37, 42], [22, 38, 33, 41]].slice(0, quanto)) {
        p.linea(x0, y0, x1, y1, s.pelle, 2);
        p.rett(x0 - 1, y0 - 1, 3, 3, s.pelleOmbra);
      }
      p.rett(16, 41, 10, 4, s.veste);
      p.rett(16, 44, 10, 1, s.vesteOmbra);
    });
    return t;
  };
  const f = [figura(nome, { x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [11, 25], arma: 20 }),
    figura(nome, { giu: 5, busto: 2, testa: [2, 1], mano: [30, 38], dietro: [13, 38], piedi: [13, 30], arma: -10 })];
  for (const [y, q] of [[27, 2], [35, 3], [32, 4], [38, 4]]) {
    const t = mucchio(q);
    testa(t, y === 32 ? 32 : 31, y, { ...s, cappuccio: false, occhi: y === 38 ? NERO : s.occhi });
    f.push(t);
  }
  return f;
};

const colpito = nome => [
  figura(nome, { x: -3, busto: -3, testa: [-2, 1], mano: [30, 24], dietro: [10, 25], piedi: [16, 25], arma: 100, chiusi: true }),
  figura(nome, { x: -1, busto: -1, testa: [-1, 1], mano: [30, 28], dietro: [13, 29], piedi: [17, 26], arma: 80, chiusi: true })];

// Gli spettri si disfano a pezzi, salendo
const svanisce = nome => [0, 1, 2, 3, 4, 5].map(i => {
  const f = figura(nome, { giu: -i, busto: -2, mano: [30, 24 - i], dietro: [11, 24 - i], arma: 40, chiusi: i > 1 }), l = f.l;
  f.px.forEach((c, n) => { const x = n % l, y = Math.floor(n / l); if ((x * 7 + y * 13 + (x >> 1) * 5 + (y >> 1) * 3) % 11 < i * 2.4 - 1) f.px[n] = null; });
  return f;
});
const conSpada = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [31, 31 + g], dietro: [15, 31 + g], arma: 58 + g * 4 })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [16, 21], dietro: [28, 29], piedi: [15, 26], arma: 130 }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [13, 19], dietro: [28, 27], piedi: [14, 27], arma: 150 }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [31, 18], dietro: [14, 29], piedi: [15, 30], arma: 50, scia: [40, 140, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 34], dietro: [12, 30], piedi: [14, 32], arma: -20, scia: [-40, 75, 24] }),
    figura(nome, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [33, 36], dietro: [12, 31], piedi: [14, 32], arma: -32 }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [32, 33], piedi: [16, 28], arma: 20 })],
});
const conArco = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 30 + g], dietro: [16, 32 + g] })),
  attacco: [
    figura(nome, { mano: [33, 23], corda: 3, freccia: true, dietro: [28, 25] }),
    figura(nome, { x: -1, busto: -1, mano: [35, 21], corda: 7, freccia: true, dietro: [26, 23], piedi: [15, 27] }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [36, 21], corda: 12, freccia: true, dietro: [22, 23], piedi: [14, 28] }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [37, 21], corda: 0, dietro: [11, 24], piedi: [14, 28] }),
    figura(nome, { x: -1, busto: -1, mano: [36, 22], corda: 0, dietro: [11, 26], piedi: [15, 27] }),
    figura(nome, { mano: [34, 26], dietro: [14, 30] })],
});

const conBastone = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 31 + g], dietro: [15, 32 + g] })),
  attacco: [
    figura(nome, { x: -1, busto: -1, mano: [30, 27], dietro: [14, 29], arma: 95 }),
    figura(nome, { x: -1, busto: -2, mano: [28, 21], dietro: [28, 26], arma: 100, acceso: true }),
    figura(nome, { x: -1, giu: 1, busto: -2, mano: [28, 20], dietro: [28, 25], arma: 105, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 26], dietro: [12, 28], piedi: [16, 29], arma: 48, acceso: true }),
    figura(nome, { x: 1, giu: 1, busto: 2, mano: [33, 27], dietro: [12, 29], piedi: [16, 29], arma: 44, acceso: true }),
    figura(nome, { mano: [32, 30], dietro: [14, 31], arma: 75 })],
});
// Il pugno parte da dietro e arriva dritto davanti
const conPugni = nome => ({
  fermo: [0, 1, 1, 0].map((g, i) => figura(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 33 + g], dietro: [12, 33 + g] })),
  attacco: [
    figura(nome, { x: -1, busto: -2, mano: [17, 27], dietro: [28, 27], piedi: [15, 26] }),
    figura(nome, { x: -2, giu: 1, busto: -3, mano: [12, 25], dietro: [28, 25], piedi: [14, 27] }),
    figura(nome, { x: 2, giu: 1, busto: 3, mano: [33, 24], dietro: [14, 29], piedi: [15, 30] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [41, 25], dietro: [13, 30], piedi: [14, 32] }),
    figura(nome, { x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [40, 26], dietro: [13, 31], piedi: [14, 32] }),
    figura(nome, { x: 1, giu: 1, busto: 1, mano: [34, 30], dietro: [13, 32], piedi: [16, 28] })],
});
// Lo spettro ondeggia sospeso e graffia con tutte e due le mani
const conArtigli = nome => ({
  fermo: [0, -1, -2, -1].map((g, i) => figura(nome, { giu: g - 2, mano: [32, 27 + g], dietro: [26, 30 + g], piedi: [[18, 17, 16, 17][i], 26] })),
  attacco: [
    figura(nome, { x: -2, giu: -3, busto: -3, mano: [20, 16], dietro: [16, 18], piedi: [20, 26] }),
    figura(nome, { x: -3, giu: -4, busto: -4, mano: [16, 13], dietro: [13, 16], piedi: [21, 26] }),
    figura(nome, { x: 2, giu: -2, busto: 3, mano: [34, 20], dietro: [30, 17], piedi: [15, 26], scia: [40, 130, 23] }),
    figura(nome, { x: 4, giu: -1, busto: 4, mano: [36, 32], dietro: [33, 29], piedi: [12, 26], scia: [-40, 70, 23] }),
    figura(nome, { x: 3, giu: -1, busto: 3, mano: [35, 33], dietro: [31, 31], piedi: [13, 26] }),
    figura(nome, { x: 1, giu: -2, busto: 1, mano: [33, 29], dietro: [27, 30], piedi: [16, 26] })],
});
/* Le macchine senza braccia: disegnate a parte, con una posa più semplice.
   apre: da 0 a 2, quanto si apre la bocca di fuoco. chiusi: spenta */
const MACCHINE = {
  // Un drone rotondo che gira sospeso, con due eliche e un becco che sputa scintille
  scintilla: { disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 26 + giu;
    t.pezzo(NERO, p => {
      for (const d of [-9, 9]) { p.rett(a + d - 1, b - 10, 2, 7, '#7d6a5a'); p.rett(a + d - (gira ? 6 : 3), b - 12, gira ? 12 : 6, 2, gira ? '#d8d2c0' : '#a59a8c'); }
      p.rett(a - 11, b - 4, 22, 4, '#6b4a3a');
    });
    t.pezzo(NERO, p => {
      p.ellisse(a, b, 9, 9, '#b0561c');
      p.poligono([[a - 9, b], [a - 6, b + 7], [a, b + 9], [a + 2, b + 5], [a - 4, b - 2]], '#6e3018');
      p.rett(a - 4, b - 8, 8, 2, '#e88a3c');
      p.rett(a - 9, b + 1, 18, 2, '#d19a48');
    });
    t.pezzo(NERO, p => { p.ellisse(a + 4, b - 1, 4, 4, '#241318'); if (!chiusi) { p.ellisse(a + 4, b - 1, 2 + apre / 2, 2 + apre / 2, '#ffb347'); p.rett(a + 4, b - 2, 2, 2, '#fff0a8'); } });
    t.pezzo(NERO, p => { p.rett(a + 8, b + 3, 5 + apre, 3, '#7d8198'); if (apre) p.rett(a + 13 + apre, b + 2 - apre / 2, 2 + apre, 4 + apre, apre > 1 ? '#fff0a8' : '#ffb347'); });
    t.pezzo(NERO, p => { p.poligono([[a - 4, b + 9], [a + 3, b + 9], [a, b + 14 + (gira ? 1 : 0)]], chiusi ? '#4a3a3a' : '#ff8a3c'); });
  } },
  // Un grande mantice con le ruote: si gonfia e si schiaccia
  mantice: { disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 20 + x, alto = 14 - apre * 4 + gira, cima = 38 + giu - alto - 6;
    t.pezzo(NERO, p => { p.rett(a - 14, 37, 26, 4, '#6b4a34'); p.rett(a - 14, 37, 26, 1, '#97704e'); });
    for (const d of [-9, 8]) t.pezzo(NERO, p => { p.ellisse(a + d, 41, 4, 4, '#555a72'); p.rett(a + d - 1, 40, 3, 3, '#a4a9bd'); });
    t.pezzo(NERO, p => {                     // il cuoio a pieghe
      p.rett(a - 12, cima + 5, 20, alto + 1, '#7d3f30');
      for (let y = cima + 6; y < cima + alto + 5; y += 4) { p.rett(a - 14, y, 24, 2, '#a85a40'); p.rett(a - 14, y + 2, 24, 1, '#54281f'); }
    });
    t.pezzo(NERO, p => { p.rett(a - 15, cima, 26, 5, '#97704e'); p.rett(a - 15, cima, 26, 1, '#c79a6a'); p.rett(a - 15, cima + 4, 26, 1, '#5a3d2a'); p.rett(a - 17, cima - 5, 3, 9, '#a4a9bd'); });
    t.pezzo(NERO, p => { p.rett(a - 3, cima - 1, 9, 5, '#241318'); if (!chiusi) { p.rett(a - 2, cima + 1, 2, 2, '#ffb347'); p.rett(a + 3, cima + 1, 2, 2, '#ffb347'); } });
    t.pezzo(NERO, p => {
      p.poligono([[a + 11, 31], [a + 19, 33], [a + 19, 37], [a + 11, 39]], '#7d8198'); p.linea(a + 12, 32, a + 18, 34, '#b6bfd8');
      if (apre) { p.poligono([[a + 20, 33], [a + 23 + apre, 31 - apre], [a + 23 + apre, 39 + apre], [a + 20, 37]], '#ff8a3c'); p.rett(a + 20, 34, 2 + apre, 3, '#fff0a8'); }
    });
  } },
  // Una stufa che cammina: quattro gambe di ferro e lo sportello che si spalanca
  fornace: { k: 1.3, lato: 76, dx: 6, disegna(t, { x = 0, giu = 0, apre = 0, chiusi, gira = 0 }) {
    const a = 22 + x, b = 26 + giu;
    for (const [d, c] of [[-11, '#3b3440'], [6, '#3b3440'], [-7, '#5a4f5c'], [10, '#5a4f5c']]) t.pezzo(NERO, p => { p.linea(a + d, b + 9, a + d + (d > 0 ? 2 : -2), 42, c, 4); p.rett(a + d + (d > 0 ? 0 : -4), 42, 6, 3, c); });
    t.pezzo(NERO, p => { p.rett(a - 9, b - 23, 6, 12, '#5a4f5c'); p.rett(a - 11, b - 25, 10, 3, '#8a7c88'); if (!chiusi) p.rett(a - 8, b - 28 - gira, 4, 3 + gira, '#ff8a3c'); });
    t.pezzo(NERO, p => {
      p.poligono([[a - 12, b - 9], [a - 8, b - 13], [a + 9, b - 13], [a + 13, b - 9], [a + 13, b + 10], [a - 12, b + 10]], '#8c3a26');
      p.rett(a - 12, b - 8, 4, 18, '#57231d'); p.rett(a - 7, b - 12, 16, 2, '#c0603c');
      p.rett(a - 12, b + 7, 25, 2, '#d19a48'); p.rett(a - 12, b - 9, 25, 1, '#d19a48');
      for (const d of [-9, 10]) p.rett(a + d, b - 7, 2, 2, '#d19a48');
    });
    t.pezzo(NERO, p => {                     // due occhi sopra allo sportello
      p.rett(a - 3, b - 7, 5, 3, '#241318'); p.rett(a + 5, b - 7, 5, 3, '#241318');
      if (!chiusi) { p.rett(a - 1, b - 7, 3, 2, '#ffe08a'); p.rett(a + 7, b - 7, 3, 2, '#ffe08a'); }
    });
    t.pezzo(NERO, p => {
      const h = 4 + apre * 2;
      p.rett(a - 5, b, 16, h, '#241318');
      if (!chiusi) { p.rett(a - 4, b + 1, 14, h - 2, '#ff8a3c'); if (apre) p.rett(a - 2, b + 2, 10, h - 4, '#fff0a8'); }
      for (let i = 0; i < 4; i++) p.rett(a - 3 + i * 4, b, 1, h, '#57231d');
    });
  } },
};
const sbuffa = nome => {
  const m = MACCHINE[nome], f = posa => { const t = new Tela(m.lato || LATO, m.lato || LATO); m.disegna(m.k ? new Scala(t, m.k, m.dx) : t, posa); return t; }, vola = nome === 'scintilla';
  const sfascio = [[0, 0], [-20, 3], [-55, 6], [-80, 9]].map(([g, giu], i) => f({ x: -i, chiusi: i > 0, giu: vola ? giu + i * 2 : 0 }).ruotata(g, 22 * (m.k || 1) + (m.dx || 0), 42 * (m.k || 1), i * (vola ? 1 : 3), vola ? 0 : -i));
  // alla fine resta un mucchio di rottami
  const rottami = brace => { const t = new Tela(m.lato || LATO, m.lato || LATO), k = m.k || 1, q = m.k ? new Scala(t, k, m.dx) : t;
    q.pezzo(NERO, p => { p.poligono([[8, 45], [11, 39], [18, 41], [22, 36], [28, 40], [34, 41], [37, 45]], '#5a4f5c'); p.linea(12, 40, 20, 44, '#8a7c88', 2); p.linea(24, 38, 33, 43, '#8c3a26', 3); if (brace) { p.rett(17, 42, 3, 2, '#ff8a3c'); p.rett(27, 43, 3, 1, '#ffb347'); } });
    return t; };
  return {
    fermo: [0, 1, 2, 1].map((g, i) => f({ giu: vola ? g : 0, gira: vola ? i % 2 : g > 0 ? 1 : 0 })),
    attacco: [f({ x: -2, gira: 1 }), f({ x: -4, giu: vola ? -2 : 0 }), f({ x: 0, apre: 1, gira: 1 }), f({ x: 3, apre: 2 }), f({ x: 2, apre: 2, gira: 1 }), f({ x: 1, apre: 1 })],
    colpito: [f({ x: -3, chiusi: true }), f({ x: -1, chiusi: true, gira: 1 })],
    morte: [...sfascio, rottami(true), rottami(false)],
  };
};

const MODI = { spada: conSpada, mazza: conSpada, arco: conArco, bastone: conBastone, artigli: conArtigli, pugni: conPugni };

function salvaFoglio(nome, lato, anim) {
  const foglio = new Tela(lato * 6, lato * 4);
  ['fermo', 'attacco', 'colpito', 'morte'].forEach((a, r) => anim[a].forEach((f, c) => foglio.incolla(f.t || f, c * lato, r * lato)));
  salva(nome, foglio);
}
for (const nome in MACCHINE) salvaFoglio(nome, MACCHINE[nome].lato || LATO, sbuffa(nome));
for (const [nome, s] of Object.entries(STILI)) {
  salvaFoglio(nome, latoDi(nome), { ...MODI[s.arma](nome), colpito: colpito(nome), morte: (s.ossa ? crollo : s.fantasma ? svanisce : caduta)(nome) });
}

/* ---------------------------------------------------------------------
   Sfondo della Cripta: tre strati, più larghi dello schermo per potersi spostare
   --------------------------------------------------------------------- */
const LARGO = 680, ALTO = 262, PAVIMENTO = 186;
const FONDO = 450;            // il pavimento scende più in basso: in verticale se ne vede di più
/* La stanza continua oltre le misure base, perché sugli schermi più lunghi se ne vede un pezzo in più:
   SOPRA pixel di parete in alto e LATO per parte. Le coordinate dei disegni restano quelle della stanza. */
const SOPRA = 408, LATO_STANZA = 400, SINISTRA = -LATO_STANZA, TUTTA = LARGO + LATO_STANZA * 2;
class Parete extends Tela {
  constructor(l, a, lato = LATO_STANZA) { super(l + lato * 2, a + SOPRA); this.lato = lato; }
  punto(x, y, c) { super.punto(Math.round(x) + this.lato, Math.round(y) + SOPRA, c); }
}
let seme = 7;
const caso = n => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return (seme >> 8) % n; };

function muro(t, x, y, l, a, colori, giunto, alto = 12, largo = 26) {
  t.rett(x, y, l, a, giunto);
  for (let r = 0; r * alto < a; r++)
    for (let i = -1; i * largo < l + largo; i++) {
      const bx = i * largo + (r % 2 ? largo / 2 : 0) + 1, by = r * alto + 1, c = colori[caso(colori.length)];
      const da = Math.max(0, bx), fin = Math.min(l, bx + largo - 2), h = Math.min(alto - 2, a - by);
      if (fin <= da) continue;
      t.rett(x + da, y + by, fin - da, h, c[0]);
      t.rett(x + da, y + by, fin - da, 1, c[1]);
      if (!caso(5)) t.rett(x + da + caso(Math.max(1, fin - da - 4)), y + by + 3, 3, 2, giunto);
    }
}
function arcoVuoto(t, cx, base, r, alto, c) {
  t.rett(cx - r, base - alto, r * 2, alto, c);
  t.ellisse(cx - 0.5, base - alto, r, r, c);
}

{ // 1. Lontano: la parete di fondo, con le navate che si perdono nel buio
  const t = new Parete(LARGO, ALTO);
  muro(t, SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, [['#666a80', '#777c93'], ['#5f6378', '#70758b'], ['#6d7188', '#7e839b']], '#434659');
  for (const cx of [-148, 90, 590, 828]) {
    arcoVuoto(t, cx, PAVIMENTO, 56, 78, '#868ba6');
    arcoVuoto(t, cx, PAVIMENTO, 50, 78, '#20233a');
    arcoVuoto(t, cx, PAVIMENTO, 34, 58, '#2c3050');
    arcoVuoto(t, cx, PAVIMENTO, 30, 58, '#171929');
    for (const dx of [-13, 5]) {              // finestre sbarrate: l'unica luce fredda
      t.rett(cx + dx, PAVIMENTO - 78, 8, 26, '#7f93c4');
      t.rett(cx + dx + 1, PAVIMENTO - 80, 6, 2, '#7f93c4');
      t.rett(cx + dx, PAVIMENTO - 66, 8, 1, '#171929');
      t.rett(cx + dx + 3, PAVIMENTO - 80, 2, 28, '#171929');
    }
  }
  for (const y of [-34, -214, -394]) {        // più in alto: una cornice di pietra e una fila di finestre sbarrate, a ogni piano
    t.rett(SINISTRA, y, TUTTA, 12, '#868ba6'); t.rett(SINISTRA, y, TUTTA, 2, '#a5a9c0'); t.rett(SINISTRA, y + 10, TUTTA, 2, '#434659');
    for (const cx of [-148, -20, 90, 218, 340, 462, 590, 718, 828]) {
      arcoVuoto(t, cx, y - 34, 19, 58, '#868ba6'); arcoVuoto(t, cx, y - 34, 14, 58, '#20233a'); arcoVuoto(t, cx, y - 38, 9, 50, '#7f93c4');
      t.rett(cx - 23, y - 34, 46, 5, '#868ba6');
      for (const dx of [-5, 3]) t.rett(cx + dx, y - 100, 2, 62, '#20233a');
      t.rett(cx - 9, y - 66, 18, 2, '#20233a');
    }
  }
  salva('sfondo-lontano', t);
}

{ // 2. Medio: pilastri, sarcofagi e pavimento, dove stanno i personaggi
  const t = new Parete(LARGO, FONDO);
  const PIETRA = [['#8a8da4', '#a3a7bd'], ['#82859c', '#9b9fb5'], ['#9194ab', '#aaaec4']];
  for (const x of [-48, 196, 440, 684]) {
    muro(t, x + 4, -416, 36, PAVIMENTO + 416, PIETRA, '#565970', 16, 24);
    t.rett(x + 4, -SOPRA, 6, PAVIMENTO + SOPRA, '#666980');
    t.rett(x + 37, -SOPRA, 3, PAVIMENTO + SOPRA, '#b9bdd2');
    for (const [y, m] of [[PAVIMENTO - 10, 4], [PAVIMENTO - 16, 1], [30, 4], [24, 1], [-150, 4], [-156, 1], [-330, 4], [-336, 1]]) {
      t.rett(x + 4 - m, y, 36 + m * 2, 10, '#9699b0');
      t.rett(x + 4 - m, y, 36 + m * 2, 2, '#c0c4d8');
      t.rett(x + 4 - m, y + 8, 36 + m * 2, 2, '#5f6279');
    }
  }
  // Pavimento: file di lastre sempre più alte, con le fughe verso il centro
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#474a5e');
  t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#a5a9be');
  let y = PAVIMENTO + 3;
  [9, 12, 15, 18, 22, 26, 30, 34, 38, 42, 46].forEach((h, r) => {
    const verso = yy => 1 + (yy - PAVIMENTO) / 90;
    for (let i = -18; i < 19; i++) {
      const passo = 48, sf = r % 2 ? passo / 2 : 0, c = [['#7b7d92', '#8f92a8'], ['#737589', '#878a9f'], ['#828499', '#969ab0']][caso(3)];
      const a = i * passo + sf, b = a + passo - 2;
      t.poligono([[340 + a * verso(y), y], [340 + b * verso(y), y], [340 + b * verso(y + h - 1), y + h - 1], [340 + a * verso(y + h - 1), y + h - 1]], c[0]);
      t.rett(Math.round(340 + a * verso(y)), y, Math.floor((b - a) * verso(y)), 1, c[1]);
      if (!caso(4)) t.linea(340 + (a + 14) * verso(y), y + 2, 340 + (a + 20) * verso(y), y + h - 3, '#474a5e');
    }
    y += h;
  });
  for (const x of [22, 556]) {                // sarcofagi
    t.rett(x, PAVIMENTO - 22, 100, 26, '#575c7e');
    t.rett(x + 4, PAVIMENTO - 16, 92, 16, '#484c6b');
    for (let i = 0; i < 5; i++) { t.rett(x + 10 + i * 17, PAVIMENTO - 14, 11, 12, '#5d6285'); t.rett(x + 14 + i * 17, PAVIMENTO - 12, 3, 8, '#3a3d59'); }
    t.rett(x - 4, PAVIMENTO - 30, 108, 9, '#7a80a5');
    t.rett(x - 4, PAVIMENTO - 30, 108, 2, '#9ba1c5');
    t.rett(x - 4, PAVIMENTO - 23, 108, 2, '#41455f');
    t.rett(x, PAVIMENTO + 4, 100, 3, '#2a2c42');
  }
  const osso = { b: '#d6d2bd', o: '#8f8b7c', n: '#1b1928' };
  const cranio = ['.bbbb.', 'bbbbbb', 'bnbbnb', 'bbnbbo', '.bobo.'];
  for (const [x, yy] of [[60, PAVIMENTO - 35], [68, PAVIMENTO - 35], [64, PAVIMENTO - 40], [620, PAVIMENTO - 35], [262, PAVIMENTO + 2]]) t.scritta(x, yy, cranio, osso);
  for (const x of [272, 392]) {               // stendardi strappati
    t.rett(x - 2, 40, 26, 2, '#8a6a46');
    t.poligono([[x, 42], [x + 21, 42], [x + 21, 104], [x + 15, 96], [x + 10, 110], [x + 5, 98], [x, 106]], '#7a3a4c');
    t.rett(x, 42, 3, 58, '#58293c');
    t.poligono([[x + 11, 56], [x + 16, 64], [x + 11, 72], [x + 6, 64]], '#c79a5a');
  }
  t.rett(336, 122, 8, 4, '#a8794a');          // il braccio della torcia
  t.rett(338, 104, 4, 20, '#6e4a30');
  t.rett(335, 102, 10, 4, '#b58a55');
  salva('sfondo-medio', t);
}

{ // 3. Vicino: sagome scure in primo piano, davanti a tutti
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#1b1d2e', L = '#2d3049';
  for (const [x, l] of [[0, 34], [LARGO - 14, 34]]) {
    t.rett(x, -SOPRA, l, ALTO + SOPRA, S);
    t.rett(x === 0 ? l - 3 : x, -SOPRA, 3, ALTO + SOPRA, L);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 48, S);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 2, L);
  }
  for (const [x, a] of [[78, 74], [140, 40], [566, 58], [628, 84]])
    for (let y = -SOPRA; y < a; y += 8) { t.rett(x, y, 5, 7, S); t.rett(x + 2, y + 2, 1, 3, L); t.rett(x + 2, y + 6, 1, 3, S); }
  t.poligono([[34, 262], [40, 246], [54, 240], [66, 250], [78, 252], [88, 262]], S);
  t.poligono([[606, 262], [616, 250], [634, 246], [642, 236], [666, 240], [672, 262]], S);
  t.linea(41, 246, 54, 240, L); t.linea(643, 237, 665, 241, L);
  salva('sfondo-vicino', t);
}

/* ---------------------------------------------------------------------
   Sfondo della Fucina: stessi tre strati, stesse misure, stesso punto per la fiamma (qui è la bocca del forno)
   --------------------------------------------------------------------- */
const LAVA = ['#d9542b', '#f79a3a', '#ffe08a'];
{ // 1. Lontano: mattoni scuri, tubi e due colate di metallo fuso
  const t = new Parete(LARGO, ALTO);
  muro(t, SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, [['#6f5f62', '#807074'], ['#665659', '#776669'], ['#77676a', '#89787c']], '#463a40');
  for (const cx of [-148, 90, 590, 828]) {
    t.rett(cx - 48, 40, 96, PAVIMENTO - 40, '#8a7a80');
    t.rett(cx - 43, 45, 86, PAVIMENTO - 45, '#241a22');
    t.rett(cx - 14, 45, 28, 14, '#7d7580'); t.rett(cx - 18, 56, 36, 6, '#a59aa4');
    t.rett(cx - 9, 62, 18, PAVIMENTO - 62, LAVA[0]); t.rett(cx - 6, 62, 12, PAVIMENTO - 62, LAVA[1]); t.rett(cx - 2, 62, 4, PAVIMENTO - 62, LAVA[2]);
    t.rett(cx - 34, PAVIMENTO - 14, 68, 14, LAVA[0]); t.rett(cx - 28, PAVIMENTO - 14, 56, 4, LAVA[1]);
    for (const dx of [-36, 28]) t.rett(cx + dx, 45, 8, PAVIMENTO - 59, '#3a2c36');
  }
  for (const [y, a] of [[14, 12], [30, 7], [-170, 12], [-350, 12]]) {
    t.rett(SINISTRA, y, TUTTA, a, '#8a6f5c'); t.rett(SINISTRA, y, TUTTA, 2, '#b99b80'); t.rett(SINISTRA, y + a - 2, TUTTA, 2, '#57443c');
    for (let x = 30 + y - 440; x < LARGO + LATO_STANZA; x += 88) { t.rett(x, y - 2, 6, a + 4, '#a58a74'); t.rett(x + 5, y - 2, 1, a + 4, '#57443c'); }
  }
  for (const y of [-60, -240])                // più in alto: grate da cui si vede il fuoco dei piani di sopra
    for (const cx of [-148, 90, 218, 462, 590, 828]) {
      t.rett(cx - 30, y - 46, 60, 46, '#8a7a80'); t.rett(cx - 26, y - 42, 52, 38, '#241a22');
      t.rett(cx - 26, y - 14, 52, 10, LAVA[0]); t.rett(cx - 26, y - 8, 52, 4, LAVA[1]);
      for (let x = cx - 22; x < cx + 24; x += 10) t.rett(x, y - 42, 4, 38, '#5a4f5c');
    }
  salva('sfondo-lontano-fucina', t);
}
{ // 2. Medio: colonne di ferro, il grande forno al centro, incudini, pavimento di piastre
  const t = new Parete(LARGO, FONDO);
  for (const x of [-48, 196, 440, 684]) {
    t.rett(x + 4, -SOPRA, 36, PAVIMENTO + SOPRA, '#77707e'); t.rett(x + 4, -SOPRA, 7, PAVIMENTO + SOPRA, '#544e5c'); t.rett(x + 36, -SOPRA, 4, PAVIMENTO + SOPRA, '#a59eae');
    for (let y = 12 - 34 * 12; y < PAVIMENTO; y += 34) { t.rett(x, y, 44, 7, '#8f8796'); t.rett(x, y, 44, 1, '#b6aebe'); for (const d of [5, 20, 35]) t.rett(x + d, y + 3, 2, 2, '#4a4452'); }
    t.rett(x - 4, PAVIMENTO - 10, 52, 10, '#8f8796'); t.rett(x - 4, PAVIMENTO - 10, 52, 2, '#b6aebe');
  }
  // il forno: la fiamma animata sta dentro alla bocca
  t.poligono([[286, PAVIMENTO], [286, 66], [308, 40], [372, 40], [394, 66], [394, PAVIMENTO]], '#6a4a48');
  t.rett(286, 66, 8, PAVIMENTO - 66, '#4a3236'); t.rett(388, 66, 6, PAVIMENTO - 66, '#97706a');
  t.rett(322, -SOPRA, 36, 40 + SOPRA, '#5a4f5c'); t.rett(322, -SOPRA, 6, 40 + SOPRA, '#443b48'); t.rett(354, -SOPRA, 4, 40 + SOPRA, '#8a7c88');
  for (const y of [-40, -180, -320]) { t.rett(318, y, 44, 7, '#8f8796'); t.rett(318, y, 44, 1, '#b6aebe'); }
  arcoVuoto(t, 340, 126, 27, 22, '#a58a74'); arcoVuoto(t, 340, 126, 23, 22, '#2a1418');
  t.poligono([[319, 126], [323, 116], [329, 120], [334, 112], [341, 118], [348, 111], [353, 119], [358, 115], [361, 126]], LAVA[0]);
  t.poligono([[325, 126], [331, 120], [340, 122], [349, 118], [355, 126]], LAVA[1]);
  for (const y of [66, 126]) { t.rett(282, y, 116, 7, '#8f8796'); t.rett(282, y, 116, 1, '#b6aebe'); for (let x = 288; x < 396; x += 14) t.rett(x, y + 3, 2, 2, '#4a4452'); }
  t.rett(306, 144, 68, 20, '#2a1418'); for (let x = 310; x < 372; x += 8) { t.rett(x, 146, 5, 16, LAVA[0]); t.rett(x, 154, 5, 8, LAVA[1]); }

  const LASTRA = ['#75707c', '#6d6874', '#7e7885'];
  t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#3f3a46');
  let y = PAVIMENTO + 2, r = 0;
  while (y < FONDO) {                         // piastre di ferro in prospettiva, con i bulloni; alcune fughe sono di metallo fuso
    const h = 8 + r * 4, l = 62 + r * 14, k = r % 2 ? 0.5 : 0;
    for (let i = -13; i <= 13; i++) {
      const g = v => 340 + (v + k) * l, s = v => 340 + (v + k) * (l + 14);
      t.poligono([[g(i) + 1, y], [g(i + 1) - 1, y], [s(i + 1) - 1, y + h - 2], [s(i) + 1, y + h - 2]], LASTRA[caso(3)]);
      t.linea(g(i) + 1, y, g(i + 1) - 1, y, '#938c9a');
      if (r > 1) for (const d of [6, l - 8]) t.rett(g(i) + d, y + 3, 2, 2, '#4a4452');
    }
    if (r === 0 || r === 5) { t.rett(SINISTRA, y + h - 2, TUTTA, 2, LAVA[0]); for (let x = SINISTRA + caso(30); x < LARGO + LATO_STANZA; x += 24 + caso(40)) t.rett(x, y + h - 2, 10 + caso(12), 1, LAVA[2]); }
    y += h; r++;
  }
  for (const x of [40, 566]) {                // incudini su un ceppo
    t.rett(x + 14, PAVIMENTO - 14, 36, 20, '#5a4030'); t.rett(x + 14, PAVIMENTO - 14, 36, 2, '#8a6a4a'); t.rett(x + 14, PAVIMENTO - 3, 36, 2, '#8f8796');
    t.poligono([[x, PAVIMENTO - 32], [x + 60, PAVIMENTO - 32], [x + 60, PAVIMENTO - 25], [x + 42, PAVIMENTO - 23], [x + 46, PAVIMENTO - 14], [x + 18, PAVIMENTO - 14], [x + 22, PAVIMENTO - 23], [x + 12, PAVIMENTO - 25]], '#6a6478');
    t.rett(x + 2, PAVIMENTO - 32, 58, 2, '#a59eae');
    t.rett(x + 26, PAVIMENTO - 35, 18, 3, LAVA[1]);
  }
  for (const x of [262, 404]) {               // catene con il gancio
    for (let q = -406; q < 70; q += 7) { t.rett(x, q, 4, 6, '#8a7c88'); t.rett(x + 1, q + 2, 2, 2, '#3a2c36'); }
    t.poligono([[x - 3, 70], [x + 6, 70], [x + 8, 80], [x + 3, 85], [x - 4, 81], [x, 80], [x + 3, 80], [x + 3, 75], [x - 3, 74]], '#a59eae');
  }
  salva('sfondo-medio-fucina', t);
}
{ // 3. Vicino: sagome di tubi, ingranaggi e catene
  const t = new Parete(LARGO + 20, ALTO, 0), S = '#241a24', L = '#4a3036';
  const ruota = (cx, cy, r) => {
    for (let g = 0; g < 360; g += 30) { const c = Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180); t.linea(cx + c * r, cy + d * r, cx + c * (r + 6), cy + d * (r + 6), S, 8); }
    t.ellisse(cx, cy, r, r, S); t.ellisse(cx, cy, r - 7, r - 7, L); t.ellisse(cx, cy, r - 9, r - 9, S); t.ellisse(cx, cy, 5, 5, L);
  };
  for (const [x, l] of [[0, 30], [LARGO - 10, 30]]) { t.rett(x, -SOPRA, l, ALTO + SOPRA, S); t.rett(x ? x : l - 3, -SOPRA, 3, ALTO + SOPRA, L); for (let y = 200; y > -SOPRA; y -= 80) t.rett(x ? x - 4 : 0, y, l + 4, 10, S); }
  ruota(26, 246, 30); ruota(676, 240, 34); ruota(70, 262, 18); ruota(628, 262, 16);
  for (const [x, a] of [[92, 66], [150, 36], [560, 48], [612, 78]]) for (let y = -SOPRA; y < a; y += 8) { t.rett(x, y, 5, 7, S); t.rett(x + 2, y + 2, 1, 3, L); }
  salva('sfondo-vicino-fucina', t);
}

/* ---------------------------------------------------------------------
   Effetti
   --------------------------------------------------------------------- */
function striscia(nome, l, a, disegni) {
  const t = new Tela(l * disegni.length, a);
  disegni.forEach((f, i) => { const q = new Tela(l, a); f(q, i); t.incolla(q, i * l, 0); });
  salva(nome, t);
}
striscia('fiamma', 16, 24, [[0, 0], [1, -2], [-1, 1], [1, 1]].map(([dx, dy]) => t => {
  t.poligono([[3, 18], [2, 12], [6 + dx, 6], [8 + dx, 2 + dy + 2], [11 + dx, 8], [13, 13], [12, 18], [9, 22], [6, 22]], '#d9542b');
  t.poligono([[5, 18], [5, 13], [8 + dx, 8 + dy], [11, 14], [10, 18], [8, 21]], '#f79a3a');
  t.poligono([[7, 19], [6, 15], [8, 12 - dy], [9, 15], [9, 19]], '#fff0a8');
}));
striscia('freccia', 18, 5, [t => { t.rett(2, 2, 13, 1, '#f2e6c4'); t.rett(0, 1, 3, 1, '#e8e4d8'); t.rett(0, 3, 3, 1, '#e8e4d8'); t.poligono([[13, 0], [17, 2], [13, 5]], '#ffffff'); }]);
striscia('globo', 14, 14, [3, 4].map(r => t => { t.ellisse(6.5, 6.5, r + 2, r + 2, '#8c93b8'); t.ellisse(6.5, 6.5, r + 1, r + 1, '#d6dcf4'); t.ellisse(6.5, 6.5, r - 1, r - 1, '#ffffff'); }));
// Cura e scudo: segni che salgono attorno a chi li riceve
const salgono = (nome, disegna) => striscia(nome, 48, 56, [0, 1, 2, 3, 4].map(i => t => {
  for (const [x, y, da] of [[10, 48, 0], [36, 44, 0], [22, 52, 1], [30, 30, 1], [14, 26, 2]]) if (i >= da && i < da + 4) disegna(t, x, y - (i - da) * 7, i - da);
}));
salgono('cura', (t, x, y, i) => { const m = i === 3 ? 1 : 2; t.rett(x - m - 1, y - 1, m * 2 + 3, 3, '#3f9a5a'); t.rett(x - 1, y - m - 1, 3, m * 2 + 3, '#3f9a5a'); t.rett(x - m, y, m * 2 + 1, 1, '#d6ffd0'); t.rett(x, y - m, 1, m * 2 + 1, '#d6ffd0'); });
salgono('scudo', (t, x, y, i) => { const r = i === 3 ? 2 : 3; t.poligono([[x, y - r - 1], [x + r + 1, y], [x, y + r + 2], [x - r - 1, y]], '#3a6fd0'); t.poligono([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#bfe4ff'); });
// Vampata: una colonna di fuoco che sale sotto a ogni bersaglio
striscia('vampata', 48, 64, [18, 38, 56, 50, 30].map((h, i) => t => {
  for (const [c, r, k] of [['#d9542b', 18, 1], ['#f79a3a', 13, 0.8], ['#fff0a8', 7, 0.55]]) {
    const a = h * k, s = i % 2 ? 3 : -3, base = i === 4 ? 40 : 62;
    t.poligono([[24 - r, base], [24 - r - 1, base - a * 0.45], [24 - r * 0.5 + s, base - a * 0.6], [24 - r * 0.3, base - a * 0.95], [24 + s * 0.6, base - a * 0.7], [24 + r * 0.45, base - a], [24 + r * 0.6 + s, base - a * 0.5], [24 + r, base - a * 0.55], [24 + r, base]], c);
  }
}));
striscia('impatto', 40, 40, [6, 14, 18, 19].map((r, i) => t => {
  for (let k = 0; k < 8; k++) {
    const g = k * Math.PI / 4 + 0.2, lungo = k % 2 ? r * 0.7 : r, da = [0, 3, 9, 15][i];
    if (da < lungo) t.linea(20 + Math.cos(g) * da, 20 + Math.sin(g) * da, 20 + Math.cos(g) * lungo, 20 + Math.sin(g) * lungo, i < 2 ? '#ffffff' : '#ffd27a', i < 3 ? 2 : 1);
  }
  if (i < 2) t.ellisse(20, 20, 5 - i, 5 - i, '#ffffff');
}));
// Spazzata: un grande arco basso che attraversa i nemici
striscia('spazzata', 160, 56, [0.35, 0.7, 1, 1].map((k, i) => t => {
  for (let g = 0; g <= 180 * k; g += 0.4) {
    const c = -Math.cos(g * Math.PI / 180), d = Math.sin(g * Math.PI / 180), s = Math.round((i === 3 ? 4 : 11) * d);
    for (let j = 0; j < s; j++) t.punto(80 + c * (78 - j), 6 + d * (46 - j), j < 3 ? '#ffffff' : j < 7 ? '#ffd98a' : '#e07a3c');
  }
}));
// Fuoco incrociato: due tagli pieni che si incontrano, poi si aprono
striscia('incrocio', 160, 120, [[0, 0.5, 5], [0, 1, 9], [0, 1, 13], [0.1, 1, 9], [0.45, 1, 4]].map(([da, a, s], i) => t => {
  const taglio = (x0, y0, x1, y1, colori) => {
    const nx = -(y1 - y0) / 200, ny = (x1 - x0) / 200, P = (k, w) => [x0 + (x1 - x0) * k + nx * w, y0 + (y1 - y0) * k + ny * w];
    colori.forEach((c, n) => {
      const w = s - n * Math.max(2, s / 3);
      if (w <= 0) return;
      const m = (da + a) / 2;
      t.poligono([P(da, 0), P(m, w), P(a, 0), P(m, -w)], c);
    });
  };
  taglio(6, 8, 154, 112, ['#e0482a', '#ff9a3c', '#ffffff']);
  taglio(154, 8, 6, 112, ['#3a6fd0', '#7fc4ff', '#ffffff']);
  if (i > 0 && i < 4) t.ellisse(80, 60, [0, 12, 17, 8][i], [0, 12, 17, 8][i], '#ffffff');
}));
striscia('onda', 160, 60, [30, 48, 64, 76].map((r, i) => t => {
  const s = [8, 6, 4, 2][i];
  t.ellisse(80, 30, r, r * 0.36, i < 2 ? '#ffffff' : '#ffd27a');
  for (let y = 0; y < 60; y++) for (let x = 0; x < 160; x++)
    if (((x - 80) / (r - s)) ** 2 + ((y - 30) / (r * 0.36 - s * 0.45)) ** 2 <= 1) t.px[y * 160 + x] = null;
}));

/* ---------------------------------------------------------------------
   Icone 13x13 dell'interfaccia, nell'ordine usato in grafica/aspetto.js
   --------------------------------------------------------------------- */
const COLORI = { w: '#ffffff', g: '#b4bbcb', d: '#6a708a', r: '#f0603c', o: '#ffb347', y: '#ffe08a', b: '#7fc4ff', c: '#3a6fd0', m: '#a4683a', v: '#8fe08a', k: NERO };
const ICONE = [
  /* spada */ ['...........ww', '..........wwg', '.........wwg.', '........wwg..', '.......wwg...', '......wwg....', '.o...wwg.....', '.oo.wwg......', '..oowg.......', '...oo........', '..mooo.......', '.mm..oo......', 'mm...........'],
  /* arco */ ['....mmm......', '...w..mm.....', '...w...mm....', '...w....m....', '...w....mm...', '...w.....m.w.', 'yyyyyyyyyyyww', '...w.....m.w.', '...w....mm...', '...w....m....', '...w...mm....', '...w..mm.....', '....mmm......'],
  /* carica */ ['......r......', '.....rr......', '.....rrr.....', '..r.rrrr..r..', '..rrroorrrr..', '.rrrooorrrr..', '.rroooooorr..', '.rrooyyoorr..', '.rrooyyyorr..', '.rrooyyyorr..', '..rrooyorr...', '...rrrrrr....', '.............'],
  /* altro */ ['.....www.....', '...wwwwwww...', '..www...www..', '..ww.....ww..', '.........ww..', '.......www...', '......www....', '......ww.....', '......ww.....', '.............', '......ww.....', '......ww.....', '.............'],
  /* scudo */ ['.............', '.ggggwwwwwww.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '.gccccbbbbbw.', '..gcccbbbbw..', '..gcccbbbbw..', '...gccbbbw...', '....gcbbw....', '.....gbw.....', '......g......'],
  /* marchio */ ['......r......', '......r......', '...rrrrrrr...', '..rr..r..rr..', '..r...r...r..', '..r.......r..', 'rrrrr.o.rrrrr', '..r.......r..', '..r...r...r..', '..rr..r..rr..', '...rrrrrrr...', '......r......', '......r......'],
  /* punto pieno */ ['.............', '......y......', '.....yyy.....', '....yyyyy....', '...ywwyyyy...', '..ywwyyyyyo..', '.yyyyyyyyyoo.', '..yyyyyyyoo..', '...yyyyyoo...', '....yyyoo....', '.....yoo.....', '......o......', '.............'],
  /* punto vuoto */ ['.............', '......d......', '.....d.d.....', '....d...d....', '...d.....d...', '..d.......d..', '.d.........d.', '..d.......d..', '...d.....d...', '....d...d....', '.....d.d.....', '......d......', '.............'],
  /* freccia a destra */ ['.............', '....w........', '....ww.......', '....www......', '....wwww.....', '....wwwww....', '....wwwwww...', '....wwwww....', '....wwww.....', '....www......', '....ww.......', '....w........', '.............'],
  /* schermo intero */ ['.............', '.wwww...wwww.', '.w.........w.', '.w.........w.', '.w.........w.', '.............', '.............', '.............', '.w.........w.', '.w.........w.', '.w.........w.', '.wwww...wwww.', '.............'],
  /* moneta */ ['.............', '....yyyyy....', '...yywwyyo...', '..yywyyyyoo..', '..ywyyoyyoo..', '..yyyoyyyoo..', '..yyyoyyyoo..', '..yyyoyyyoo..', '..yyyyoyyoo..', '..yyyyyyyoo..', '...yyyyyoo...', '....ooooo....', '.............'],
  /* essenza */ ['......l......', '.....lpp.....', '.....lpp.....', '....lwppp....', '....lwppp....', '...lwppppp...', '...lwppppp...', '...llppppp...', '....lpppp....', '....lpppp....', '.....ppp.....', '......p......', '.............'],
  /* cura */ ['.............', '....vvvv.....', '....vwwv.....', '....vwwv.....', '.vvvvwwvvvv..', '.vwwwwwwwwv..', '.vwwwwwwwwv..', '.vvvvwwvvvv..', '....vwwv.....', '....vwwv.....', '....vvvv.....', '.............', '.............'],
  /* benedizione */ ['......y......', '......y......', '..y...w...y..', '...y..w..y...', '....ywwwy....', '.....www.....', 'yywwwwwwwwwyy', '.....www.....', '....ywwwy....', '...y..w..y...', '..y...w...y..', '......y......', '......y......'],
  /* stella dei buff */ ['.............', '......y......', '.....yyy.....', '.....yyy.....', '.yyyyyyyyyyy.', '..yyywwyyyo..', '...yywyyyo...', '...yyyyyyo...', '..yyyyoyyyo..', '..yyoo.oyyo..', '..oo.....oo..', '.............', '.............'],
  /* calore */ ['.....www.....', '....w...w....', '....w...w.dd.', '....w.r.w....', '....w.r.w.dd.', '....w.r.w....', '....w.r.w.dd.', '...ww.r.ww...', '..w..rrr..w..', '..w.rrorr.w..', '..w..rrr..w..', '...ww...ww...', '.....www.....'],
  /* matita */ ['.............', '.........rr..', '........oorr.', '.......yyoor.', '......yywyo..', '.....yywyo...', '....yywyo....', '...yywyo.....', '..myyyo......', '..mmyo.......', '..kmm........', '.............', '.............'],
  /* provoca: guardate me */ ['.............', '.r...rrr...r.', '..r..rrr..r..', '.....rrr.....', '.....rrr.....', '.rr..rrr..rr.', '.....rrr.....', '......r......', '..r.......r..', '.r...rrr...r.', '.....rrr.....', '.....rrr.....', '.............'],
  /* granito: un masso */ ['.............', '.............', '....wwwww....', '...wgggggd...', '..wggggdggd..', '.wgggggdgggd.', '.wggggdggggd.', '.gggggdggggd.', '.ggdggggggdd.', '.gggdgggggdd.', '..ddddddddd..', '.............', '.............'],
];
Object.assign(COLORI, { p: '#7a5fe0', l: '#c4b4ff' });
striscia('icone', 13, 13, ICONE.map(r => t => t.scritta(0, 0, r, COLORI)));
