// Disegna i segnaposto in grafica/segnaposto/. Uso: node grafica/strumenti/disegna.js
// Serve solo a chi vuole cambiare i segnaposto: per usare sprite veri basta grafica/aspetto.js.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js');
const cartella = path.join(__dirname, '../segnaposto');
const salva = (nome, tela) => fs.writeFileSync(path.join(cartella, nome + '.png'), tela.png());
const LATO = 48, TERRA = 45, NERO = '#14111c';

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
};

function braccio(t, da, a, s, davanti) {
  const g = [(da[0] + a[0]) / 2 - (davanti ? 1 : 2), (da[1] + a[1]) / 2 + 2], osso = s.ossa;
  t.pezzo(NERO, p => {
    p.linea(...da, ...g, osso ? s.pelle : davanti ? s.veste : s.vesteOmbra, osso ? 2 : 4);
    p.linea(...g, ...a, osso ? s.pelleOmbra : s.bracci, osso ? 2 : 3);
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
  if (s.ossa) {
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
    if (chiusi) p.rett(x + 1, y + 1, 5, 1, NERO);
    else { p.rett(x + 1, y, 1, 3, NERO); p.rett(x + 4, y, 1, 3, NERO); }
  });
}

function figura(nome, posa) {
  const s = STILI[nome], p = { ...RIPOSO, ...posa }, t = new Tela(LATO, LATO);
  const bx = 22 + p.x, by = 34 + p.giu, sx = bx + p.busto, sy = 22 + p.giu, m = s.snella ? 4 : 5;
  const spallaD = [sx + m - 1, sy + 1], spallaS = [sx - m, sy + 1];

  braccio(t, spallaS, p.dietro, s, false);
  if (s.scudo) t.pezzo(NERO, q => {
    q.ellisse(p.dietro[0], p.dietro[1], 6, 6, '#6e5140');
    q.ellisse(p.dietro[0], p.dietro[1], 4, 4, '#8f6d50');
    q.rett(p.dietro[0] - 1, p.dietro[1] - 1, 3, 3, '#b3b0a4');
  });
  gamba(t, [bx - 2, by], p.piedi[0], s, false);
  gamba(t, [bx + 2, by], p.piedi[1], s, true);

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
    q.rett(bx - m + 1, by - 1, m * 2 - 1, 2, s.cinta);
  });
  testa(t, sx + 1 + p.testa[0], sy - 9 + p.testa[1], s, p.chiusi);

  if (s.arma === 'spada') { spada(t, p.mano, p.arma, s); braccio(t, spallaD, p.mano, s, true); }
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
      for (let j = 0; j < spessore; j++) t.punto(23 + c * (r - j), 26 + d * (r - j), j < 2 ? '#ffffff' : s.ossa ? '#d9a67c' : '#ffd98a');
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

for (const [nome, s] of Object.entries(STILI)) {
  const anim = { ...(s.arma === 'spada' ? conSpada : conArco)(nome), colpito: colpito(nome), morte: (s.ossa ? crollo : caduta)(nome) };
  const foglio = new Tela(LATO * 6, LATO * 4);
  ['fermo', 'attacco', 'colpito', 'morte'].forEach((a, r) => anim[a].forEach((f, c) => foglio.incolla(f, c * LATO, r * LATO)));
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
];
striscia('icone', 13, 13, ICONE.map(r => t => t.scritta(0, 0, r, COLORI)));
