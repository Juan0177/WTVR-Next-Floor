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

function braccio(t, da, a, s, davanti) {
  const g = [(da[0] + a[0]) / 2 - (davanti ? 1 : 2), (da[1] + a[1]) / 2 + 2], osso = s.ossa;
  t.pezzo(NERO, p => {
    p.linea(...da, ...g, osso ? s.pelle : davanti ? s.veste : s.vesteOmbra, osso ? 2 : s.braccia || 4);
    p.linea(...g, ...a, osso ? s.pelleOmbra : s.bracci, osso ? 2 : (s.braccia || 4) - 1);
    p.rett(a[0] - 1, a[1] - 1, 3, 3, s.pelle);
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
    if (s.corona || s.faccia === 'elmo') { q.rett(sx - 2, sy, 5, 5, s.vesteLuce); q.rett(sx - 1, sy + 1, 3, 3, s.cinta); }
  });
  testa(t, sx + 1 + p.testa[0], sy - 9 + p.testa[1], s, p.chiusi);

  if (s.arma === 'spada') { spada(t, p.mano, p.arma, s); braccio(t, spallaD, p.mano, s, true); }
  else if (s.arma === 'mazza') { asta(t, p.mano, p.arma, s); braccio(t, spallaD, p.mano, s, true); }
  else if (s.arma === 'bastone') { asta(t, p.mano, p.arma === RIPOSO.arma ? 88 : p.arma, s, p.acceso); braccio(t, spallaD, p.mano, s, true); }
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
      for (let j = 0; j < spessore; j++) t.punto(23 + c * (r - j), 26 + d * (r - j), j < 2 ? '#ffffff' : s.arma === 'artigli' ? '#8fe0dc' : s.ossa ? '#d9a67c' : '#ffd98a');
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
const MODI = { spada: conSpada, mazza: conSpada, arco: conArco, bastone: conBastone, artigli: conArtigli };

for (const [nome, s] of Object.entries(STILI)) {
  const anim = { ...MODI[s.arma](nome), colpito: colpito(nome), morte: (s.ossa ? crollo : s.fantasma ? svanisce : caduta)(nome) };
  const lato = latoDi(nome), foglio = new Tela(lato * 6, lato * 4);
  ['fermo', 'attacco', 'colpito', 'morte'].forEach((a, r) => anim[a].forEach((f, c) => foglio.incolla(f.t || f, c * lato, r * lato)));
  salva(nome, foglio);
}

/* ---------------------------------------------------------------------
   Sfondo della Cripta: tre strati, più larghi dello schermo per potersi spostare
   --------------------------------------------------------------------- */
const LARGO = 680, ALTO = 262, PAVIMENTO = 186;
const FONDO = 400;            // il pavimento scende più in basso: in verticale se ne vede di più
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
  const t = new Tela(LARGO, ALTO);
  muro(t, 0, 0, LARGO, ALTO, [['#666a80', '#777c93'], ['#5f6378', '#70758b'], ['#6d7188', '#7e839b']], '#434659');
  for (const cx of [90, 590]) {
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
  salva('sfondo-lontano', t);
}

{ // 2. Medio: pilastri, sarcofagi e pavimento, dove stanno i personaggi
  const t = new Tela(LARGO, FONDO);
  const PIETRA = [['#8a8da4', '#a3a7bd'], ['#82859c', '#9b9fb5'], ['#9194ab', '#aaaec4']];
  for (const x of [196, 440]) {
    muro(t, x + 4, 0, 36, PAVIMENTO, PIETRA, '#565970', 16, 24);
    t.rett(x + 4, 0, 6, PAVIMENTO, '#666980');
    t.rett(x + 37, 0, 3, PAVIMENTO, '#b9bdd2');
    for (const [y, m] of [[PAVIMENTO - 10, 4], [PAVIMENTO - 16, 1], [30, 4], [24, 1]]) {
      t.rett(x + 4 - m, y, 36 + m * 2, 10, '#9699b0');
      t.rett(x + 4 - m, y, 36 + m * 2, 2, '#c0c4d8');
      t.rett(x + 4 - m, y + 8, 36 + m * 2, 2, '#5f6279');
    }
  }
  // Pavimento: file di lastre sempre più alte, con le fughe verso il centro
  t.rett(0, PAVIMENTO, LARGO, FONDO - PAVIMENTO, '#474a5e');
  t.rett(0, PAVIMENTO, LARGO, 2, '#a5a9be');
  let y = PAVIMENTO + 3;
  [9, 12, 15, 18, 22, 26, 30, 34, 38].forEach((h, r) => {
    const verso = yy => 1 + (yy - PAVIMENTO) / 90;
    for (let i = -14; i < 15; i++) {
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
  const t = new Tela(LARGO + 20, ALTO), S = '#1b1d2e', L = '#2d3049';
  for (const [x, l] of [[0, 34], [LARGO - 14, 34]]) {
    t.rett(x, 0, l, ALTO, S);
    t.rett(x === 0 ? l - 3 : x, 0, 3, ALTO, L);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 48, S);
    t.rett(x === 0 ? 0 : x - 6, 214, l + 6, 2, L);
  }
  for (const [x, a] of [[78, 74], [140, 40], [566, 58], [628, 84]])
    for (let y = 0; y < a; y += 8) { t.rett(x, y, 5, 7, S); t.rett(x + 2, y + 2, 1, 3, L); t.rett(x + 2, y + 6, 1, 3, S); }
  t.poligono([[34, 262], [40, 246], [54, 240], [66, 250], [78, 252], [88, 262]], S);
  t.poligono([[606, 262], [616, 250], [634, 246], [642, 236], [666, 240], [672, 262]], S);
  t.linea(41, 246, 54, 240, L); t.linea(643, 237, 665, 241, L);
  salva('sfondo-vicino', t);
}

/* ---------------------------------------------------------------------
   Il villaggio di notte, ai piedi della torre: un disegno per formato.
   Le posizioni sono le stesse di "luoghi" in grafica/aspetto.js
   --------------------------------------------------------------------- */
function villaggio(nome, L, A, terra, cime, posti) {
  const t = new Tela(L, A);
  seme = 21;
  ['#141630', '#1a1e3e', '#222850', '#2c3362', '#394074'].forEach((c, i) => t.rett(0, Math.round(cime * i / 5), L, A, c));
  for (let i = 0; i < L * cime / 1500; i++) { const x = caso(L), y = caso(Math.round(cime * 0.8)); t.punto(x, y, caso(3) ? '#8d95c4' : '#f4f1e6'); }
  const [mx, my] = posti.luna;
  t.ellisse(mx, my, 17, 17, '#f4ecc8'); t.ellisse(mx - 5, my - 4, 3, 3, '#dccf9e'); t.ellisse(mx + 5, my + 6, 4, 3, '#dccf9e'); t.ellisse(mx + 6, my - 6, 2, 2, '#dccf9e');
  const colline = (base, alto, passo, c) => {
    for (let x = 0; x < L; x++) { const h = Math.round(alto * (0.6 + 0.25 * Math.sin(x / passo) + 0.15 * Math.sin(x / passo * 2.7 + 2))); t.rett(x, base - h, 1, h + 40, c); }
  };
  colline(terra - 24, 52, 46, '#262c54'); colline(terra - 12, 30, 31, '#1f2a45');
  for (let x = -4; x < L; x += 13 + caso(9)) {   // abeti lontani
    const h = 14 + caso(16), b = terra - 6;
    for (let k = 0; k < 3; k++) t.poligono([[x, b - h * k / 4], [x + 6, b - h * (k + 2) / 4 - 3], [x + 12, b - h * k / 4]], '#182238');
  }
  t.rett(0, terra - 8, L, A, '#2c4a40');
  t.rett(0, terra - 8, L, 2, '#4a7058');
  for (let i = 0; i < L * (A - terra) / 220; i++) { const x = caso(L), y = terra - 4 + caso(A - terra); t.rett(x, y, 1, 2, '#4a7058'); t.punto(x + 1, y + 1, '#3a5e4c'); }

  { // La torre: esce dal disegno, perché non se ne vede la cima
    const [x, y, r] = posti.torre;
    muro(t, x - r, 0, r * 2, y, [['#6a6f8c', '#8288a6'], ['#626783', '#7a809e'], ['#717695', '#8a90ae']], '#3f4360', 12, 22);
    t.rett(x - r, 0, 7, y, '#4d516e'); t.rett(x + r - 4, 0, 4, y, '#9aa0c0');
    for (let k = y - 74; k > 10; k -= 56) {
      t.rett(x - r - 5, k + 14, r * 2 + 10, 8, '#888eac'); t.rett(x - r - 5, k + 14, r * 2 + 10, 2, '#b0b5d0'); t.rett(x - r - 5, k + 20, r * 2 + 10, 2, '#4d516e');
      for (const dx of [-r / 2, r / 2]) { t.rett(x + dx - 5, k - 18, 10, 20, '#2a2c42'); t.rett(x + dx - 3, k - 16, 6, 17, '#ffb347'); t.rett(x + dx - 3, k - 16, 6, 4, '#ffe08a'); t.rett(x + dx - 1, k - 16, 1, 17, '#2a2c42'); }
    }
    arcoVuoto(t, x, y + 2, 19, 34, '#9aa0c0'); arcoVuoto(t, x, y + 2, 15, 34, '#2a2c42'); arcoVuoto(t, x, y + 2, 12, 32, '#6e4a30');
    for (const dx of [-8, -2, 4]) t.rett(x + dx, y - 42, 1, 44, '#4a3022');
    t.rett(x + 6, y - 18, 3, 3, '#ffd27a');
    t.rett(x - 24, y + 2, 48, 4, '#888eac'); t.rett(x - 30, y + 6, 60, 4, '#6a6f8c');
    for (const s of [-1, 1]) {                // due bracieri accanto alla porta
      t.rett(x + s * 30 - 2, y - 14, 4, 18, '#4a3022'); t.rett(x + s * 30 - 5, y - 18, 10, 5, '#8a8d9e');
      t.poligono([[x + s * 30 - 5, y - 18], [x + s * 30 - 2, y - 28], [x + s * 30, y - 24], [x + s * 30 + 3, y - 30], [x + s * 30 + 5, y - 18]], '#f79a3a');
      t.rett(x + s * 30 - 2, y - 22, 4, 4, '#fff0a8');
    }
  }
  const casa = (x, y, l, a, tetto, luce) => {
    t.pezzo(NERO, q => {
      q.rett(x - l / 2, y - a, l, a, '#8a6a4e');
      for (let k = 0; k < a; k += 6) q.rett(x - l / 2, y - a + k, l, 1, '#6e523c');
      for (const dx of [-l / 2, -2, l / 2 - 4]) q.rett(x + dx, y - a, 4, a, '#5a3f2e');
      q.poligono([[x - l / 2 - 7, y - a + 2], [x - l / 2 + 8, y - a - 26], [x + l / 2 - 8, y - a - 26], [x + l / 2 + 7, y - a + 2]], tetto[0]);
      for (let k = 0; k < 26; k += 6) q.linea(x - l / 2 + 8 - k * 0.55, y - a - 24 + k, x + l / 2 - 8 + k * 0.55, y - a - 24 + k, tetto[1]);
    });
    t.rett(x + l / 2 - 24, y - a + 9, 15, 13, '#2a2c42'); t.rett(x + l / 2 - 22, y - a + 11, 11, 9, luce); t.rett(x + l / 2 - 17, y - a + 11, 1, 9, '#2a2c42');
  };
  { // Negozio: bancone con la tenda a strisce e l'insegna con la moneta
    const [x, y] = posti.negozio;
    casa(x, y, 78, 42, ['#7e3a3a', '#a85a4c'], '#ffd27a');
    t.pezzo(NERO, q => { for (let i = 0; i < 6; i++) q.poligono([[x - 42 + i * 8, y - 30], [x - 34 + i * 8, y - 30], [x - 36 + i * 8 - 1, y - 18], [x - 45 + i * 8, y - 18]], i % 2 ? '#f0dcae' : '#c0483a'); });
    t.pezzo(NERO, q => { q.rett(x - 40, y - 10, 42, 11, '#a4683a'); q.rett(x - 40, y - 10, 42, 2, '#cf9458'); });
    t.rett(x - 35, y - 15, 5, 5, '#7fc4ff'); t.rett(x - 26, y - 14, 4, 4, '#8fe08a'); t.rett(x - 18, y - 16, 3, 6, '#dfe5ee'); t.rett(x - 10, y - 14, 5, 4, '#ffd27a');
    t.pezzo(NERO, q => { q.rett(x + 20, y - 62, 2, 8, '#5a3f2e'); q.ellisse(x + 21, y - 48, 7, 7, '#e0a63c'); q.ellisse(x + 21, y - 48, 4, 4, '#ffe08a'); });
  }
  { // L'albero delle abilità: ogni frutto è un po' di essenza
    const [x, y] = posti.albero;
    t.pezzo(NERO, q => {
      q.poligono([[x - 7, y], [x - 4, y - 34], [x - 18, y - 52], [x - 13, y - 54], [x, y - 40], [x + 14, y - 56], [x + 18, y - 52], [x + 5, y - 32], [x + 9, y], [x + 16, y + 3], [x - 15, y + 3]], '#6e4a30');
      q.linea(x - 2, y - 4, x, y - 34, '#93683f', 2);
    });
    t.pezzo(NERO, q => {
      for (const [dx, dy, r] of [[-24, -56, 16], [22, -58, 17], [0, -72, 21], [-12, -66, 17], [13, -74, 16]]) q.ellisse(x + dx, y + dy, r, r * 0.8, '#2f6a5c');
      for (const [dx, dy, r] of [[-27, -61, 9], [19, -64, 10], [-3, -80, 13]]) q.ellisse(x + dx, y + dy, r, r * 0.6, '#4f9478');
    });
    for (const [dx, dy] of [[-28, -52], [-12, -58], [4, -66], [20, -54], [-4, -80], [16, -76], [30, -62], [-20, -70]]) {
      t.ellisse(x + dx, y + dy, 3, 3, '#7a5fe0'); t.ellisse(x + dx, y + dy, 2, 2, '#c4b4ff'); t.punto(x + dx, y + dy - 1, '#ffffff');
    }
  }
  { // La forgia: incudine, manichino con l'armatura e rastrelliera
    const [x, y] = posti.equip;
    casa(x + 4, y, 72, 40, ['#3d4a78', '#5f70a8'], '#ff9a3c');
    t.pezzo(NERO, q => {                      // manichino
      q.rett(x - 25, y - 14, 3, 17, '#5a3f2e'); q.rett(x - 31, y + 2, 15, 2, '#5a3f2e');
      q.poligono([[x - 34, y - 28], [x - 13, y - 28], [x - 16, y - 10], [x - 31, y - 10]], '#8d93a6'); q.rett(x - 30, y - 26, 3, 14, '#dfe5ee');
      q.ellisse(x - 24, y - 33, 5, 5, '#b4bbcb'); q.rett(x - 25, y - 33, 6, 2, '#2a2c42');
    });
    t.pezzo(NERO, q => { q.rett(x + 6, y - 2, 12, 5, '#4a4e68'); q.rett(x + 9, y - 7, 6, 6, '#6a708a'); q.poligono([[x - 1, y - 11], [x + 22, y - 11], [x + 19, y - 6], [x + 5, y - 6]], '#8d93a6'); q.rett(x + 3, y - 11, 18, 1, '#dfe5ee'); });
  }
  for (const [x, y] of posti.lampioni) { t.rett(x - 1, y - 24, 2, 24, '#2a2c42'); t.rett(x - 4, y - 32, 8, 9, '#2a2c42'); t.rett(x - 2, y - 30, 4, 5, '#ffe08a'); }
  salva(nome, t);
}
villaggio('villaggio-orizzontale', 640, 360, 222, 200, { luna: [60, 66], torre: [548, 232, 46], negozio: [84, 236], albero: [236, 236], equip: [388, 236], lampioni: [[160, 240], [314, 240], [464, 240]] });
villaggio('villaggio-verticale', 360, 640, 290, 270, { luna: [56, 90], torre: [180, 282, 52], negozio: [62, 452], albero: [180, 456], equip: [296, 452], lampioni: [[96, 298], [264, 298], [122, 470], [240, 470]] });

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
  /* matita */ ['.............', '.........rr..', '........oorr.', '.......yyoor.', '......yywyo..', '.....yywyo...', '....yywyo....', '...yywyo.....', '..myyyo......', '..mmyo.......', '..kmm........', '.............', '.............'],
];
Object.assign(COLORI, { p: '#7a5fe0', l: '#c4b4ff' });
striscia('icone', 13, 13, ICONE.map(r => t => t.scritta(0, 0, r, COLORI)));
