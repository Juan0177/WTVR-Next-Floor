// Disegna in grafica/segnaposto/ le mappe di mappe.js e chi ci cammina. Uso: node grafica/strumenti/disegna-borgo.js
// Ogni mappa diventa due immagini: il terreno e ciò che sta sopra a chi passa dietro (tetti, chiome).
const fs = require('fs'), path = require('path'), Tela = require('./tela.js'), { incupisci, tintaDi } = require('./tinte.js'), { MAPPE, FILE_TOMBE, mappaDi, disegnoDi, tappeDi, FRUTTI, CASELLA: Q } = require('../mappe.js'), ASPETTO = require('../aspetto.js'), VESTITI = require('./vestiti.js');
const salva = (nome, tela) => fs.writeFileSync(path.join(__dirname, '../segnaposto', nome + '.png'), incupisci(nome, tela).png());
const NERO = '#14111c';
let seme = 5;
const caso = n => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return (seme >> 8) % n; };

/* --- Terreno ----------------------------------------------------------- */
const ERBA = '#5b8a5a', ERBA_SCURA = '#4a7550', ERBA_CHIARA = '#74a368', TERRA = '#b0936a', TERRA_SCURA = '#94784f', TERRA_CHIARA = '#c5aa80';
function erba(t, x, y) {
  t.rett(x, y, Q, Q, ERBA);
  for (let i = 0; i < 3; i++) { const a = x + 1 + caso(13), b = y + 2 + caso(11); t.punto(a, b, ERBA_SCURA); t.punto(a + 1, b + 1, ERBA_SCURA); t.punto(a + 2, b, ERBA_SCURA); }
}
// Roccia: colore, luce, ombra e fughe della parete; poi com'è vista da sopra, e il suo orlo. CRISTALLO: il filone della Vena
const PARETE = ['#7c7890', '#928ea6', '#605c74', '#45425a'], CIMA = ['#4c4960', '#5a566e', '#3e3b50'], ORLO = '#a8a4ba', CRISTALLO = ['#7cb8f4', '#e4f4ff', '#33508c'];
function pietra(t, x, y, uguale, lettera) {
  t.rett(x, y, Q, Q, '#8a8494');
  for (let i = 0; i < 3; i++) { const a = x + 1 + caso(12), b = y + 1 + caso(13); t.rett(a, b, 2 + caso(3), 1, i % 2 ? '#746e80' : '#9e98a8'); }
  if (lettera(0, -1) === 'R') t.rett(x, y, Q, 3, '#5e596c');     // l'ombra della parete
  const erboso = (dx, dy) => '.,fb#:'.includes(lettera(dx, dy) || 'R');
  if (erboso(0, 1)) for (let i = 0; i < Q; i++) t.rett(x + i, y + 15 - (i * 5 + x) % 3, 1, 3, ERBA);
  if (erboso(0, -1)) for (let i = 0; i < Q; i++) t.rett(x + i, y, 1, 1 + (i * 7 + x) % 3, ERBA);
  if (erboso(1, 0) && lettera(1, 0) !== ':') for (let i = 0; i < Q; i++) t.rett(x + 15 - (i * 5 + y) % 3, y + i, 3, 1, ERBA);
}
const TERRENI = {
  '.': erba,
  ',': (t, x, y) => { erba(t, x, y); for (const [a, b] of [[2, 3], [9, 8], [4, 11]]) { t.linea(x + a, y + b, x + a + 1, y + b + 3, ERBA_CHIARA); t.linea(x + a + 4, y + b, x + a + 3, y + b + 3, ERBA_CHIARA); t.linea(x + a + 2, y + b - 1, x + a + 2, y + b + 3, ERBA_SCURA); } },
  f: (t, x, y) => { erba(t, x, y); for (const [a, b, c] of [[3, 4, '#f0dcae'], [10, 3, '#e07a6a'], [6, 11, '#f0dcae'], [12, 10, '#e07a6a']]) { t.rett(x + a - 1, y + b, 3, 1, c); t.rett(x + a, y + b - 1, 1, 3, c); t.punto(x + a, y + b, '#ffd27a'); t.punto(x + a, y + b + 2, ERBA_SCURA); } },
  b: (t, x, y) => { erba(t, x, y); t.pezzo(NERO, q => { q.ellisse(x + 7.5, y + 8, 7, 6, '#3f6e4c'); q.ellisse(x + 5, y + 6, 3, 2, '#5f9660'); q.ellisse(x + 10, y + 8, 2, 2, '#5f9660'); }); },
  ':': (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, TERRA);
    for (let i = 0; i < 4; i++) { const a = x + 1 + caso(12), b = y + 1 + caso(13); t.rett(a, b, 2 + caso(2), 1, i % 2 ? TERRA_SCURA : TERRA_CHIARA); }
    const bordo = (dx, dy, f) => { if (!uguale(dx, dy)) f(); };
    // Il bordo con l'erba è mosso, non una riga dritta
    bordo(0, -1, () => { for (let i = 0; i < Q; i++) t.rett(x + i, y, 1, 1 + (i * 7 + x) % 3, ERBA); });
    bordo(0, 1, () => { for (let i = 0; i < Q; i++) t.rett(x + i, y + 15 - (i * 5 + x) % 3, 1, 3, ERBA); t.rett(x, y + Q, Q, 0, ERBA); });
    bordo(-1, 0, () => { for (let i = 0; i < Q; i++) t.rett(x, y + i, 1 + (i * 7 + y) % 3, 1, ERBA); });
    bordo(1, 0, () => { for (let i = 0; i < Q; i++) t.rett(x + 15 - (i * 5 + y) % 3, y + i, 3, 1, ERBA); });
  },
  // La strada lastricata della città ricca prende il posto della terra battuta
  lastrico: (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, '#8e8a96');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
      const da = Math.max(0, k * 8 - (r ? 4 : 0)), fino = Math.min(Q, k * 8 - (r ? 4 : 0) + 7), c = ['#c4bcb4', '#b8b0ac', '#cec7be'][caso(3)];
      if (fino > da) { t.rett(x + da, y + r * 8, fino - da, 7, c); t.rett(x + da, y + r * 8, fino - da, 1, '#dcd6cc'); }
    }
    const B = '#77727f';
    if (!uguale(0, -1)) t.rett(x, y, Q, 2, B); if (!uguale(0, 1)) t.rett(x, y + 14, Q, 2, B);
    if (!uguale(-1, 0)) t.rett(x, y, 2, Q, B); if (!uguale(1, 0)) t.rett(x + 14, y, 2, Q, B);
  },
  '~': (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, '#4b86b4');
    t.rett(x + 2 + caso(5), y + 4, 5, 1, '#8cc0de'); t.rett(x + 6 + caso(5), y + 11, 4, 1, '#8cc0de');
    if (!uguale(0, -1)) { t.rett(x, y, Q, 3, '#6d5a44'); t.rett(x, y + 3, Q, 1, '#2f5f8a'); }
    if (!uguale(0, 1)) t.rett(x, y + 14, Q, 2, ERBA_SCURA);
    if (!uguale(-1, 0)) t.rett(x, y, 2, Q, ERBA_SCURA);
    if (!uguale(1, 0)) t.rett(x + 14, y, 2, Q, ERBA_SCURA);
  },
  o: (t, x, y) => {
    t.rett(x, y, Q, Q, '#7a5a40');
    for (const b of [3, 11]) { t.rett(x, y + b, Q, 3, '#64482f'); for (const a of [3, 11]) if (caso(4)) { t.rett(x + a, y + b - 3, 1, 4, '#6f9a4c'); t.punto(x + a - 1, y + b - 3, '#9cc06a'); t.punto(x + a + 1, y + b - 2, '#9cc06a'); } }
  },
  '=': (t, x, y) => { erba(t, x, y); t.pezzo(NERO, q => { q.rett(x, y + 5, Q, 2, '#9c774f'); q.rett(x, y + 10, Q, 2, '#9c774f'); for (const a of [2, 11]) { q.rett(x + a, y + 2, 3, 12, '#b48c5e'); q.rett(x + a, y + 2, 1, 12, '#cfa878'); } }); },
  _: (t, x, y) => { t.rett(x, y, Q, Q, '#a27a52'); for (const b of [0, 8]) { t.rett(x, y + b, Q, 1, '#7f5c3c'); t.rett(x + (b ? 11 : 4), y + b, 1, 8, '#7f5c3c'); t.rett(x + 1 + caso(8), y + b + 4, 4, 1, '#b98f64'); } },
  T: (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, '#8e3a44'); t.rett(x + 6, y + 6, 4, 4, '#b8555a'); t.rett(x + 7, y + 7, 2, 2, '#f0c48a');
    if (!uguale(0, -1)) t.rett(x, y, Q, 2, '#d9a45c'); if (!uguale(0, 1)) t.rett(x, y + 14, Q, 2, '#d9a45c');
    if (!uguale(-1, 0)) t.rett(x, y, 2, Q, '#d9a45c'); if (!uguale(1, 0)) t.rett(x + 14, y, 2, Q, '#d9a45c');
  },
  M: (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, '#c9b08c');
    if (!uguale(0, -1)) t.rett(x, y, Q, 5, '#5a3f2e');
    for (let i = 0; i < 2; i++) t.rett(x + 1 + caso(11), y + 6 + caso(8), 3, 1, '#b59a74');
    if (!uguale(0, 1)) { t.rett(x, y + 11, Q, 5, '#7a5638'); t.rett(x, y + 11, Q, 1, '#96704a'); }
    if (x % 48 === 0) t.rett(x, y, 3, Q, '#6e4c34');
  },
  ' ': () => {},
  // La miniera. Una roccia con il vuoto sotto fa vedere la parete, alta due caselle; le altre si vedono da sopra
  R: (t, x, y, uguale) => {
    const [c, luce, buio, fuga] = PARETE;
    if (uguale(0, 1) && uguale(0, 2)) {
      t.rett(x, y, Q, Q, CIMA[0]);
      for (let i = 0; i < 2; i++) { const a = x + 1 + caso(10), b = y + 2 + caso(11); t.rett(a, b, 3 + caso(3), 1, CIMA[1]); t.rett(a + 1, b + 1, 2, 1, CIMA[2]); }
    } else {
      const alta = uguale(0, 1);
      t.rett(x, y, Q, Q, c);
      for (const [a, b, l, h] of [[1, 2, 6, 5], [9, 1, 6, 6], [4, 9, 7, 5], [13, 9, 3, 5]]) { const k = caso(3); t.rett(x + a, y + b, l, h, k ? c : luce); t.rett(x + a, y + b, l, 1, luce); t.rett(x + a, y + b + h, l, 1, fuga); t.rett(x + a + l, y + b, 1, h, buio); }
      if (alta) { t.rett(x, y, Q, 2, ORLO); t.rett(x, y + 2, Q, 1, fuga); } else { t.rett(x, y + 13, Q, 3, buio); t.rett(x, y + 15, Q, 1, fuga); }
    }
    if (!uguale(-1, 0)) t.rett(x, y, 2, Q, fuga);
    if (!uguale(1, 0)) t.rett(x + 14, y, 2, Q, fuga);
    if (!uguale(0, -1)) t.rett(x, y, Q, 2, ORLO);
  },
  s: pietra,
  // I binari si girano verso i vicini: traverse di legno e due rotaie
  i: (t, x, y, uguale, lettera) => {
    pietra(t, x, y, uguale, lettera);
    const su = uguale(0, -1), giu = uguale(0, 1), sx = uguale(-1, 0), dx = uguale(1, 0), [L, F, FL] = ['#6e4c34', '#7d829e', '#b9bed2'], piano = !su && !giu, dritto = !sx && !dx;
    if (piano) { for (const a of [1, 6, 11]) t.rett(x + a, y + 2, 3, 12, L); for (const b of [4, 10]) { t.rett(x, y + b, Q, 2, F); t.rett(x, y + b, Q, 1, FL); } return; }
    if (dritto) { for (const b of [1, 6, 11]) t.rett(x + 2, y + b, 12, 3, L); for (const a of [4, 10]) { t.rett(x + a, y, 2, Q, F); t.rett(x + a, y, 1, Q, FL); } return; }
    // La curva: da sopra o da sotto verso destra, a scalini
    const r = (a, b, l, h, c) => t.rett(x + a, su ? y + b : y + 16 - b - h, l, h, c);
    r(2, 1, 12, 3, L); r(4, 6, 8, 3, L); r(11, 2, 3, 12, L);
    r(4, 0, 2, 8, F); r(5, 8, 2, 2, F); r(6, 10, 10, 2, F); r(10, 0, 2, 4, F); r(12, 4, 4, 2, F);
    r(4, 0, 1, 8, FL); r(10, 0, 1, 4, FL);
  },
  // Il filone che affiora: una crepa piena di luce, su cui si cammina
  v: (t, x, y, uguale, lettera) => {
    pietra(t, x, y, uguale, lettera);
    const [C, CL, CB] = CRISTALLO, d = caso(3);
    t.pezzo(CB, q => { q.linea(x + 2, y + 3 + d, x + 7, y + 7, C, 2); q.linea(x + 7, y + 7, x + 13, y + 5 + d, C, 2); q.linea(x + 7, y + 7, x + 5, y + 13, C, 2); });
    for (const [a, b] of [[4, 5 + d], [8, 7], [11, 6 + d], [6, 11]]) t.rett(x + a, y + b, 2, 1, CL);
  },
  w: (t, x, y, uguale) => {
    t.rett(x, y, Q, Q, '#2c4a74');
    t.rett(x + 2 + caso(5), y + 5, 5, 1, '#4f7cae'); t.rett(x + 6 + caso(5), y + 11, 4, 1, '#4f7cae');
    if (!uguale(0, -1)) { t.rett(x, y, Q, 3, PARETE[2]); t.rett(x, y + 3, Q, 1, '#1c3052'); }
    if (!uguale(0, 1)) t.rett(x, y + 14, Q, 2, PARETE[3]);
    if (!uguale(-1, 0)) t.rett(x, y, 2, Q, PARETE[3]);
    if (!uguale(1, 0)) t.rett(x + 14, y, 2, Q, PARETE[3]);
  },
};
// Gli abeti sono più alti della loro casella: la punta copre chi passa dietro
function abete(t, x, y) {
  t.pezzo(NERO, q => {
    q.rett(x + 6, y + 11, 4, 4, '#6a4a34');
    [[14, 9, 8], [8, 9, 7], [2, 8, 6]].forEach(([giu, alto, m], i) => {
      q.poligono([[x + 7.5, y + giu - alto - 1], [x + 8 + m, y + giu - 1], [x + 7 - m, y + giu - 1]], i % 2 ? '#3a6a55' : '#33604e');
      q.linea(x + 7, y + giu - alto + 1, x + 9 - m, y + giu - 3, '#568a68');
    });
  });
}

/* --- Oggetti: (x, y) è l'angolo in basso a sinistra, l e a le caselle a terra ------------- */
const muroSassi = (t, x, y, l, a, colori, fuga) => {
  t.rett(x, y, l, a, fuga);
  for (let r = 0; r * 8 < a; r++) for (let i = -1; i * 14 < l + 14; i++) {
    const da = Math.max(0, i * 14 + (r % 2) * 7 + 1), fine = Math.min(l, i * 14 + (r % 2) * 7 + 14), c = colori[caso(colori.length)];
    if (fine > da) { t.rett(x + da, y + r * 8 + 1, fine - da, Math.min(7, a - r * 8 - 1), c); t.rett(x + da, y + r * 8 + 1, fine - da, 1, '#a9aec6'); }
  }
};
const TETTI = { rosso: ['#a8483e', '#7c312f', '#cf6e58'], blu: ['#49609c', '#324474', '#7089c4'], verde: ['#5a7a4a', '#3f5a36', '#86a868'] };
const OGGETTI = {
  torre(t, x, y, l, a) {
    const L = l * Q;
    t.pezzo(NERO, q => {
      muroSassi(q, x + 6, y - a * Q - 40, L - 12, a * Q + 40, ['#7d829e', '#747995', '#868ba7'], '#4d516b');
      q.rett(x + 6, y - 200, 6, 200, '#5d617c'); q.rett(x + L - 10, y - 200, 4, 200, '#b3b8d0');
      for (const h of [4, 58]) { q.rett(x, y - h - 10, L, 10, '#8e93ae'); q.rett(x, y - h - 10, L, 2, '#c0c5db'); q.rett(x, y - h - 2, L, 2, '#5d617c'); }
      q.rett(x - 1, y - 6, L + 2, 6, '#6a6e89');
    });
    for (const dx of [24, L - 36]) { t.pezzo(NERO, q => { q.rett(x + dx, y - 92, 12, 20, '#ffb347'); q.rett(x + dx, y - 92, 12, 4, '#ffe08a'); }); t.rett(x + dx + 5, y - 92, 2, 20, NERO); t.rett(x + dx, y - 83, 12, 1, NERO); }
    for (const dx of [24, L - 36]) { t.pezzo(NERO, q => q.rett(x + dx, y - 46, 12, 18, '#2a2d44')); for (const k of [3, 8]) t.rett(x + dx + k, y - 46, 1, 18, '#8e93ae'); }
    const c = x + L / 2;
    t.pezzo(NERO, q => { q.ellisse(c - 0.5, y - 26, 18, 18, '#c0c5db'); q.rett(c - 18, y - 26, 36, 26, '#c0c5db'); });
    t.ellisse(c - 0.5, y - 25, 13, 14, '#171929'); t.rett(c - 13, y - 25, 26, 25, '#171929');
    t.rett(c - 13, y - 5, 26, 2, '#4d516b'); t.rett(c - 11, y - 10, 22, 2, '#34384f'); t.rett(c - 9, y - 14, 18, 1, '#2a2d44');
    t.ellisse(c - 0.5, y - 43, 4, 4, '#e0482a'); t.ellisse(c - 0.5, y - 43, 2, 2, '#ffd27a');
  },
  casa(t, x, y, l, a, { tetto, insegna }, livello) {
    const L = l * Q, c = TETTI[tetto], cy = y - 26, alto = a * Q + 6;
    t.pezzo(NERO, q => {
      q.rett(x + 2, cy, L - 4, 26, '#c9b08c');
      for (const dx of [2, L - 6, L / 2 - 14, L / 2 + 10]) q.rett(x + dx, cy, 4, 26, '#7a5638');
      q.rett(x + 2, y - 4, L - 4, 4, '#8a8d9e');
    });
    t.pezzo(NERO, q => {                      // il tetto a file di tegole, con qualcuna che manca finché il borgo è povero
      q.poligono([[x + 8, y - alto - 8], [x + L - 9, y - alto - 8], [x + L + 2, cy + 6], [x - 3, cy + 6]], c[0]);
      const r = cy + 6 - (y - alto - 8);
      for (let k = 6; k < r; k += 6) { const s = Math.round(11 * k / r); q.rett(x + 8 - s, y - alto - 8 + k, L - 17 + s * 2, 1, c[1]); for (let i = k % 12 ? 4 : 0; i < L; i += 8) if (i > 9 - s && i < L - 10 + s) q.rett(x + i, y - alto - 8 + k - 5, 1, 5, c[1]); }
      q.rett(x + 8, y - alto - 8, L - 17, 2, c[2]);
      if (livello < 2) { q.rett(x + 14, y - alto + 12, 7, 5, c[1]); q.rett(x + L - 26, y - alto + 24, 7, 5, c[1]); }
    });
    t.pezzo(NERO, q => { q.rett(x + L - 24, y - alto - 16, 9, 18, '#8a8d9e'); q.rett(x + L - 24, y - alto - 16, 9, 3, '#b3b8c8'); });
    const p = x + Math.floor(l / 2) * Q;
    t.pezzo(NERO, q => { q.rett(p + 1, y - 21, 14, 21, '#6e4630'); q.rett(p + 1, y - 21, 14, 2, '#93683f'); q.rett(p + 7, y - 19, 1, 19, '#54331f'); q.rett(p + 11, y - 11, 2, 2, '#ffd27a'); });
    for (const dx of [9, L - 23]) { t.pezzo(NERO, q => q.rett(x + dx, y - 20, 13, 11, '#ffc766')); t.rett(x + dx + 6, y - 20, 1, 11, NERO); t.rett(x + dx, y - 15, 13, 1, NERO); t.rett(x + dx, y - 20, 13, 2, '#fff0a8'); }
    if (insegna) t.pezzo(NERO, q => { q.rett(p - 6, y - 38, 28, 13, '#a4774a'); q.rett(p - 6, y - 38, 28, 2, '#cfa06a'); q.ellisse(p + 7.5, y - 31, 4, 4, '#ffd27a'); q.rett(p + 7, y - 33, 1, 5, '#b8861f'); });
  },
  // La casa che nessuno ricorda, rimessa a posto per i visitatori
  locanda(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => {
      q.rett(x + 2, y - 26, L - 4, 26, '#d8c4a0');
      for (const dx of [2, L - 6, 14, 34]) q.rett(x + dx, y - 26, 4, 26, '#7a5638');
      q.rett(x + 2, y - 4, L - 4, 4, '#8a8d9e');
    });
    t.pezzo(NERO, q => {
      q.poligono([[x + 7, y - 48], [x + L - 8, y - 48], [x + L + 2, y - 20], [x - 3, y - 20]], '#8a5a94');
      for (let k = 6; k < 28; k += 6) { const s = Math.round(10 * k / 28); q.rett(x + 7 - s, y - 48 + k, L - 15 + s * 2, 1, '#63406e'); for (let i = k % 12 ? 4 : 0; i < L; i += 8) if (i > 8 - s && i < L - 9 + s) q.rett(x + i, y - 48 + k - 5, 1, 5, '#63406e'); }
      q.rett(x + 7, y - 48, L - 15, 2, '#b482be');
    });
    t.pezzo(NERO, q => { q.rett(x + L - 20, y - 56, 8, 16, '#8a8d9e'); q.rett(x + L - 20, y - 56, 8, 3, '#b3b8c8'); });
    t.pezzo(NERO, q => { q.rett(x + 19, y - 19, 14, 19, '#6e4630'); q.rett(x + 19, y - 19, 14, 2, '#93683f'); q.rett(x + 25, y - 17, 1, 17, '#54331f'); q.rett(x + 29, y - 10, 2, 2, '#ffd27a'); });
    t.pezzo(NERO, q => q.rett(x + 42, y - 18, 13, 10, '#ffc766')); t.rett(x + 48, y - 18, 1, 10, NERO); t.rett(x + 42, y - 18, 13, 2, '#fff0a8');
    t.pezzo(NERO, q => { q.rett(x + 41, y - 7, 15, 3, '#a4774a'); });
    for (const [dx, c] of [[42, '#e07a6a'], [46, '#f0dcae'], [50, '#e07a6a'], [53, '#f0dcae']]) t.rett(x + dx, y - 9, 2, 2, c);
    t.pezzo(NERO, q => { q.rett(x + 4, y - 19, 9, 11, '#a4774a'); q.rett(x + 4, y - 19, 9, 1, '#cfa06a'); }); t.rett(x + 6, y - 14, 5, 3, '#f0e6cc'); t.rett(x + 6, y - 15, 2, 2, '#ffffff');   // l'insegna: un letto
  },
  // Una tettoia aperta sul davanti, così si vedono il fuoco e l'incudine
  forgia(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { muroSassi(q, x + 2, y - 26, L - 4, 25, ['#7d829e', '#747995', '#868ba7'], '#4d516b'); });
    t.pezzo(NERO, q => { q.rett(x + 5, y - 20, 16, 19, '#1c1420'); q.rett(x + 3, y - 4, 20, 3, '#5d617c'); });
    t.poligono([[x + 7, y - 5], [x + 8, y - 13], [x + 11, y - 9], [x + 13, y - 17], [x + 16, y - 10], [x + 18, y - 13], [x + 19, y - 5]], '#e0482a');
    t.poligono([[x + 9, y - 5], [x + 10, y - 9], [x + 13, y - 12], [x + 16, y - 8], [x + 17, y - 5]], '#ffb347');
    t.rett(x + 11, y - 7, 4, 2, '#fff0a8');
    t.pezzo(NERO, q => { q.rett(x + 28, y - 6, 8, 5, '#7a5638'); q.rett(x + 25, y - 11, 14, 4, '#8e93ae'); q.rett(x + 25, y - 11, 14, 1, '#dfe5ee'); q.rett(x + 29, y - 7, 6, 2, '#5d617c'); });   // l'incudine
    for (const [dx, h] of [[27, 7], [32, 5], [37, 7]]) t.pezzo(NERO, q => { q.rett(x + dx, y - 21, 1, h, '#a4774a'); q.rett(x + dx - 1, y - 21, 3, 3, '#c0c5db'); });
    t.pezzo(NERO, q => { q.rett(x + L - 5, y - 26, 3, 25, '#7a5638'); q.rett(x + 1, y - 26, 3, 25, '#7a5638'); });
    t.pezzo(NERO, q => {
      q.poligono([[x + 5, y - 44], [x + L - 6, y - 44], [x + L + 1, y - 24], [x - 2, y - 24]], '#6a5a7a');
      for (let k = 5; k < 20; k += 5) { const s = Math.round(7 * k / 20); q.rett(x + 5 - s, y - 44 + k, L - 11 + s * 2, 1, '#473b56'); for (let i = k % 10 ? 3 : 7; i < L; i += 8) if (i > 6 - s && i < L - 7 + s) q.rett(x + i, y - 44 + k - 4, 1, 4, '#473b56'); }
      q.rett(x + 5, y - 44, L - 11, 2, '#9484a8');
    });
    t.pezzo(NERO, q => { q.rett(x + 8, y - 54, 10, 18, '#8a8d9e'); q.rett(x + 8, y - 54, 10, 3, '#b3b8c8'); });
  },
  bancarella(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 2, y - 30, 2, 28, '#7a5638'); q.rett(x + L - 4, y - 30, 2, 28, '#7a5638'); q.rett(x + 1, y - 13, L - 2, 12, '#a4774a'); q.rett(x + 1, y - 13, L - 2, 2, '#d8b484'); for (let i = 9; i < L - 4; i += 10) q.rett(x + i, y - 10, 1, 8, '#7a5638'); });
    for (const dx of [7, 17, 27, 37]) t.pezzo(NERO, q => { q.rett(x + dx, y - 20, 4, 7, '#8e93ae'); q.rett(x + dx - 1, y - 21, 6, 2, '#c0c5db'); q.rett(x + dx + 1, y - 16, 2, 3, '#171929'); });   // piccole torri
    t.pezzo(NERO, q => { for (let i = 0; i < L; i += 8) { const c = (i / 8) % 2 ? '#f0e6cc' : '#b9482f'; q.rett(x + i, y - 36, 8, 9, c); q.rett(x + i + 1, y - 27, 6, 2, c); } q.rett(x, y - 36, L, 1, '#ffffff'); });
  },
  panchina(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { for (const dx of [3, L - 6]) q.rett(x + dx, y - 13, 3, 12, '#4a4e68'); q.rett(x + 1, y - 14, L - 2, 4, '#b48c5e'); q.rett(x + 1, y - 8, L - 2, 4, '#c9a06c'); }); t.rett(x + 13, y - 13, 6, 2, '#ffd27a'); },
  vaso(t, x, y) { t.pezzo(NERO, q => { q.ellisse(x + 7.5, y - 10, 5, 4, '#4f8a58'); q.poligono([[x + 3, y - 7], [x + 12, y - 7], [x + 11, y - 1], [x + 4, y - 1]], '#b8653f'); q.rett(x + 3, y - 7, 10, 2, '#d98a5e'); }); for (const [a, b, c] of [[4, 11, '#e07a6a'], [8, 13, '#f0dcae'], [11, 10, '#e07a6a']]) t.rett(x + a, y - b, 2, 2, c); },
  manichino(t, x, y, l, a, { veste }) { t.pezzo(NERO, q => { q.rett(x + 7, y - 10, 2, 9, '#7a5638'); q.rett(x + 4, y - 2, 8, 2, '#7a5638'); q.ellisse(x + 7.5, y - 25, 3, 3, '#d8b484'); q.poligono([[x + 2, y - 21], [x + 13, y - 21], [x + 11, y - 9], [x + 4, y - 9]], veste); }); t.rett(x + 4, y - 20, 2, 9, '#ffffff'); t.rett(x + 5, y - 12, 6, 1, '#e0b050'); },
  rovina(t, x, y, l) {                        // la casa che nessuno ricorda
    const L = l * Q;
    t.pezzo(NERO, q => {
      q.rett(x + 2, y - 24, L - 4, 24, '#8f8578');
      for (const dx of [2, L - 6, 24]) q.rett(x + dx, y - 24, 4, 24, '#5a4738');
      q.rett(x + 2, y - 3, L - 4, 3, '#6a6e7c');
    });
    t.pezzo(NERO, q => { q.poligono([[x + 6, y - 46], [x + 26, y - 46], [x + 30, y - 36], [x + 38, y - 40], [x + 44, y - 30], [x + L - 4, y - 34], [x + L + 2, y - 20], [x - 3, y - 20]], '#5e5560'); for (const k of [40, 33, 26]) q.rett(x + 2, y - k, k > 34 ? 24 : L - 6, 1, '#443d4a'); });
    t.rett(x + 22, y - 38, 9, 8, '#1a1826'); t.rett(x + 46, y - 28, 8, 6, '#1a1826');
    t.pezzo(NERO, q => q.rett(x + 18, y - 20, 14, 20, '#2a2432'));
    for (const [y0, y1] of [[17, 12], [9, 11]]) t.pezzo(NERO, q => q.linea(x + 14, y - y0, x + 35, y - y1, '#a4774a', 3));
    t.rett(x + 41, y - 17, 12, 9, '#1a1826'); t.linea(x + 41, y - 16, x + 52, y - 9, '#a4774a', 2);
    t.rett(x + 3, y - 8, 3, 6, '#4f7a55'); t.rett(x + 6, y - 5, 4, 4, '#4f7a55'); t.rett(x + 56, y - 11, 3, 9, '#4f7a55');
  },
  pozzo(t, x, y) {
    t.pezzo(NERO, q => { q.rett(x + 3, y - 30, 3, 24, '#7a5638'); q.rett(x + 26, y - 30, 3, 24, '#7a5638'); });
    t.pezzo(NERO, q => { q.poligono([[x + 4, y - 38], [x + 27, y - 38], [x + 33, y - 28], [x - 2, y - 28]], '#8a5a3c'); q.rett(x + 4, y - 38, 24, 2, '#b07a50'); q.rett(x + 1, y - 33, 30, 1, '#64402a'); });
    t.pezzo(NERO, q => { q.ellisse(x + 15.5, y - 10, 13, 5, '#a9aec6'); q.rett(x + 3, y - 10, 26, 7, '#7d829e'); q.ellisse(x + 15.5, y - 3, 13, 2, '#7d829e'); });
    t.ellisse(x + 15.5, y - 10, 9, 3, '#1c2438');
    for (const [a, b] of [[6, 6], [14, 5], [22, 6], [10, 3], [18, 2]]) t.rett(x + a, y - b, 5, 1, '#5d617c');
    t.rett(x + 15, y - 28, 1, 16, '#e8dcc0'); t.rett(x + 13, y - 15, 5, 4, '#7a5638');
  },
  // Al posto del pozzo: i due protagonisti di pietra, con l'acqua ai piedi
  fontana(t, x, y, teste) {
    const c = x + 15.5, P = '#b8bdd0', O = '#8a90a8';
    t.pezzo(NERO, q => { q.ellisse(c, y - 8, 17, 7, '#c4c9da'); q.rett(x - 1, y - 8, 34, 5, '#9298b0'); q.ellisse(c, y - 3, 17, 3, '#9298b0'); });
    t.ellisse(c, y - 8, 14, 5, '#4b86b4');
    for (const [a, b] of [[4, 8], [22, 9], [9, 5], [20, 5]]) t.rett(x + a, y - b, 5, 1, '#c4e6f4');
    t.pezzo(NERO, q => { q.rett(x + 6, y - 20, 20, 12, O); q.rett(x + 5, y - 21, 22, 3, '#d4d8e6'); });
    t.pezzo(NERO, q => { q.rett(x + 5, y - 46, 2, 17, '#eef1f8'); q.rett(x + 3, y - 32, 6, 1, '#e0b050'); });            // la spada di John
    t.pezzo(NERO, q => { q.linea(x + 26, y - 40, x + 29, y - 33, '#e0b050', 1); q.linea(x + 29, y - 33, x + 26, y - 26, '#e0b050', 1); });   // l'arco di Jane
    for (const [dx, lunghi] of [[8, false], [18, true]]) {
      t.pezzo(NERO, q => { q.rett(x + dx + 1, y - 26, 2, 5, O); q.rett(x + dx + 4, y - 26, 2, 5, O); q.rett(x + dx - 1, y - 33, 9, 7, P); q.rett(x + dx - 1, y - 33, 2, 7, O); q.rett(x + dx, y - 28, 7, 1, O); });
      if (!teste) {                           // il collo, spezzato di netto, e quello che ne è colato
        t.pezzo(NERO, q => { q.rett(x + dx + 1, y - 35, 5, 2, '#d4d8e6'); q.rett(x + dx + 1, y - 36, 1, 1, '#d4d8e6'); q.rett(x + dx + 4, y - 36, 1, 1, '#d4d8e6'); });
        t.rett(x + dx + 2, y - 34, 3, 1, '#8a1c26'); t.rett(x + dx + 3, y - 33, 1, 6, '#8a1c26');
        continue;
      }
      t.pezzo(NERO, q => { q.rett(x + dx, y - 42, 7, 8, '#d4d8e6'); q.rett(x + dx, y - 42, 7, 2, O); q.rett(x + dx, y - 42, 1, lunghi ? 10 : 5, O); if (lunghi) q.rett(x + dx + 6, y - 42, 1, 10, O); });
      t.rett(x + dx + 2, y - 38, 1, 2, NERO); t.rett(x + dx + 5, y - 38, 1, 2, NERO);
    }
    t.rett(x + 11, y - 16, 10, 5, '#e0b050'); t.rett(x + 12, y - 15, 8, 1, '#8a6428');
    for (const dx of [2, 28]) { t.rett(x + dx, y - 16, 2, 9, '#c4e6f4'); t.rett(x + dx, y - 18, 2, 2, '#ffffff'); }
  },
  sgabello(t, x, y) { t.pezzo(NERO, q => { for (const dx of [4, 10]) q.rett(x + dx, y - 6, 2, 5, '#7a5638'); q.ellisse(x + 7.5, y - 7, 5, 2, '#b48c5e'); }); t.linea(x + 4, y - 8, x + 10, y - 7, '#f0e6cc'); t.linea(x + 5, y - 6, x + 11, y - 9, '#f0e6cc'); },
  cassettaReclami(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 8, 3, 8, '#7a5638'); q.rett(x + 2, y - 19, 12, 12, '#3f7aa8'); q.rett(x + 1, y - 21, 14, 3, '#6aa4cc'); }); t.rett(x + 4, y - 15, 8, 2, '#4f8ab8'); t.rett(x + 5, y - 11, 6, 1, '#dfe5ee'); },
  // Un filo di bandierine da un lampione all'altro
  festone(t, x, y, l) {
    const da = x + 8, lungo = (l - 1) * Q, Y = i => y - 33 + Math.round(9 * 4 * (i / lungo) * (1 - i / lungo));
    for (let i = 0; i <= lungo; i++) t.rett(da + i, Y(i), 1, 1, NERO);
    for (let i = 5, k = 0; i < lungo - 4; i += 10, k++) t.pezzo(NERO, q => q.poligono([[da + i - 3, Y(i) + 1], [da + i + 3, Y(i) + 1], [da + i, Y(i) + 7]], ['#d8583f', '#ffd27a', '#3fa0b0', '#f4f1e6', '#7a5fe0'][k % 5]));
  },
  grandeAlbero(t, x, y) {
    const c = x + 15.5;
    t.pezzo(NERO, q => {
      q.poligono([[c - 9, y - 2], [c - 6, y - 26], [c - 20, y - 42], [c - 14, y - 44], [c, y - 32], [c + 14, y - 46], [c + 20, y - 42], [c + 7, y - 24], [c + 10, y - 2]], '#7a5038');
      q.poligono([[c - 16, y], [c - 8, y - 8], [c + 9, y - 8], [c + 17, y]], '#7a5038');
      q.linea(c - 3, y - 4, c - 1, y - 28, '#a4704a', 3);
    });
    t.pezzo(NERO, q => { for (const [dx, dy, r] of [[-26, -50, 16], [25, -52, 17], [0, -66, 24], [-15, -62, 19], [16, -68, 19]]) q.ellisse(c + dx, y + dy, r, r * 0.8, '#3a7a68'); });
    for (const [dx, dy, r] of [[-28, -56, 9], [22, -60, 10], [-6, -76, 13], [14, -78, 8]]) t.ellisse(c + dx, y + dy, r, r * 0.55, '#5fa688');
    for (const [dx, dy] of FRUTTI) { t.ellisse(c + dx, y + dy, 3, 3, '#7a5fe0'); t.ellisse(c + dx, y + dy, 2, 2, '#c4b4ff'); t.punto(c + dx, y + dy - 1, '#ffffff'); }
  },
  cartello(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 7, 3, 7, '#7a5638'); q.rett(x + 1, y - 15, 14, 9, '#b48c5e'); q.rett(x + 1, y - 15, 14, 1, '#d8b484'); }); t.rett(x + 3, y - 12, 10, 1, '#5a3f2e'); t.rett(x + 3, y - 9, 7, 1, '#5a3f2e'); },
  braciere(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 6, y - 9, 4, 8, '#5d617c'); q.rett(x + 4, y - 2, 8, 2, '#5d617c'); q.poligono([[x + 1, y - 14], [x + 14, y - 14], [x + 11, y - 8], [x + 4, y - 8]], '#8e93ae'); }); t.rett(x + 3, y - 14, 10, 2, '#ffb347'); },
  lampione(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 24, 2, 23, '#4a4e68'); q.rett(x + 5, y - 2, 6, 2, '#4a4e68'); q.rett(x + 4, y - 32, 8, 9, '#ffd27a'); q.rett(x + 3, y - 34, 10, 2, '#4a4e68'); }); t.rett(x + 6, y - 30, 4, 5, '#fff6c8'); },
  botte(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 3, y - 14, 10, 13, '#a4704a'); q.rett(x + 2, y - 11, 12, 7, '#a4704a'); q.rett(x + 2, y - 11, 12, 1, '#6a6e89'); q.rett(x + 2, y - 5, 12, 1, '#6a6e89'); q.ellisse(x + 7.5, y - 14, 4, 1, '#c98f62'); }); },
  cassa(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 2, y - 14, 12, 13, '#b48c5e'); q.rett(x + 2, y - 14, 12, 3, '#d8b484'); q.rett(x + 2, y - 7, 12, 1, '#8a6640'); q.rett(x + 7, y - 11, 2, 10, '#8a6640'); }); },
  ceppo(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 3, y - 8, 10, 7, '#8a6040'); q.ellisse(x + 7.5, y - 8, 5, 3, '#d8b484'); }); t.ellisse(x + 7.5, y - 8, 2, 1, '#a4774a'); t.pezzo(NERO, q => { q.linea(x + 8, y - 9, x + 13, y - 16, '#7a5638', 1); q.rett(x + 6, y - 12, 4, 4, '#b4bbcb'); }); },
  lanterna(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 20, 2, 19, '#3d4058'); q.rett(x + 4, y - 2, 8, 2, '#3d4058'); q.rett(x + 4, y - 28, 8, 9, '#a9c8ff'); q.rett(x + 3, y - 30, 10, 2, '#3d4058'); q.rett(x + 3, y - 19, 10, 1, '#3d4058'); }); t.rett(x + 6, y - 26, 4, 5, '#eef5ff'); },
  // Due pietre piccole, senza nome
  lapidi(t, x, y) { for (const [dx, h] of [[0, 11], [9, 9]]) { t.pezzo(NERO, q => { q.rett(x + dx, y - h, 7, h - 1, '#8a8fa8'); q.rett(x + dx + 1, y - h - 1, 5, 1, '#8a8fa8'); q.rett(x + dx, y - h, 1, h - 1, '#b9bed2'); }); t.rett(x + dx + 2, y - h + 3, 3, 1, '#737890'); } for (const [a, b, c] of [[1, 2, '#f0dcae'], [4, 1, '#e07a6a'], [10, 2, '#e07a6a'], [13, 1, '#f0dcae']]) t.rett(x + a, y - b, 2, 2, c); },
  // --- La miniera ---
  // La vecchia strada, chiusa finché i nani non la liberano
  frana(t, x, y) {
    for (const [dx, dy, k] of [[1, 17, 1], [17, 18, 0], [9, 10, 1], [0, 1, 0], [18, 2, 1]]) t.pezzo(NERO, q => { const X = x + dx, Y = y - dy; q.poligono([[X, Y], [X + 2, Y - 8 - k * 2], [X + 8, Y - 12 - k], [X + 13, Y - 6], [X + 14, Y]], k ? '#8a8fa8' : '#737890'); q.linea(X + 4, Y - 8, X + 8, Y - 10, '#b9bed2', 2); });
    t.pezzo(NERO, q => { q.linea(x + 3, y - 4, x + 29, y - 21, '#8a6040', 3); q.linea(x + 5, y - 22, x + 27, y - 7, '#a4774a', 3); });
  },
  // La bocca: due pali, un architrave, il buio e in fondo un filo di luce fredda
  bocca(t, x, y, l) {
    const L = l * Q, [W, WL, WS] = ['#7a5638', '#a4774a', '#54331f'];
    t.pezzo(NERO, q => { q.ellisse(x + L / 2 - 0.5, y - 26, 20, 16, '#12101c'); q.rett(x + 4, y - 26, L - 8, 26, '#12101c'); });
    for (const [b, c] of [[4, '#6e6a80'], [9, '#4e4a60'], [14, '#34314a']]) t.rett(x + 10 + b / 3, y - b, L - 20 - 2 * Math.floor(b / 3), 3, c);
    t.rett(x + 20, y - 24, 8, 3, CRISTALLO[2]); t.rett(x + 22, y - 23, 4, 1, CRISTALLO[0]);
    t.pezzo(NERO, q => { for (const dx of [1, L - 7]) { q.rett(x + dx, y - 36, 6, 36, W); q.rett(x + dx, y - 36, 2, 36, WL); } });
    t.pezzo(NERO, q => { q.rett(x - 3, y - 43, L + 6, 8, W); q.rett(x - 3, y - 43, L + 6, 2, WL); q.rett(x - 3, y - 37, L + 6, 2, WS); });
    t.pezzo(NERO, q => { q.linea(x + 8, y - 26, x + 15, y - 34, WL, 2); q.linea(x + L - 10, y - 26, x + L - 17, y - 34, WL, 2); });
    t.pezzo(NERO, q => { q.linea(x + 18, y - 48, x + 29, y - 38, '#c98f62', 2); q.linea(x + 29, y - 48, x + 18, y - 38, '#c98f62', 2); q.poligono([[x + 13, y - 45], [x + 18, y - 50], [x + 22, y - 49], [x + 16, y - 44]], '#b4bbcb'); q.poligono([[x + 34, y - 45], [x + 29, y - 50], [x + 25, y - 49], [x + 31, y - 44]], '#b4bbcb'); });   // due picconi incrociati
  },
  carrello(t, x, y, l) {
    const L = l * Q;
    for (const dx of [8, L - 9]) t.pezzo(NERO, q => { q.ellisse(x + dx, y - 3, 3, 3, '#5d617c'); q.rett(x + dx, y - 3, 1, 1, '#b9bed2'); });
    for (const [dx, h] of [[7, 5], [13, 8], [19, 6], [24, 4]]) t.pezzo(NERO, q => { q.poligono([[x + dx - 4, y - 16], [x + dx - 1, y - 16 - h], [x + dx + 3, y - 16]], CRISTALLO[0]); q.linea(x + dx - 1, y - 15 - h, x + dx - 1, y - 17, CRISTALLO[1]); });
    t.pezzo(NERO, q => { q.poligono([[x + 1, y - 17], [x + L - 2, y - 17], [x + L - 6, y - 5], [x + 5, y - 5]], '#6e738c'); q.rett(x + 1, y - 18, L - 2, 3, '#9a9fb8'); q.rett(x + 6, y - 9, L - 12, 1, '#4d516b'); });
  },
  cumulo(t, x, y, l) {
    const L = l * Q;
    for (const [dx, dy, k] of [[2, 1, 0], [15, 1, 1], [8, 6, 1]]) t.pezzo(NERO, q => { const X = x + dx, Y = y - dy; q.poligono([[X, Y], [X + 2, Y - 7], [X + 8, Y - 9 - k], [X + 13, Y - 4], [X + 14, Y]], k ? '#7c7890' : '#605c74'); q.linea(X + 4, Y - 6, X + 8, Y - 8, '#a8a4ba', 1); });
    for (const [dx, h] of [[13, 6], [L - 7, 5]]) t.pezzo(CRISTALLO[2], q => q.poligono([[x + dx - 2, y - 3], [x + dx, y - 3 - h], [x + dx + 3, y - 3]], CRISTALLO[0]));
  },
  cristalli(t, x, y) { for (const [dx, h, m] of [[3, 7, 2], [8, 13, 3], [12, 9, 2]]) t.pezzo(CRISTALLO[2], q => { q.poligono([[x + dx - m, y - 1], [x + dx - m, y - h + 3], [x + dx, y - h], [x + dx + m, y - h + 3], [x + dx + m, y - 1]], CRISTALLO[0]); q.linea(x + dx - 1, y - h + 3, x + dx - 1, y - 3, CRISTALLO[1]); }); },
  // L'entrata della Vena: una spaccatura nella parete, con i cristalli attorno e la luce che viene da dentro
  filone(t, x, y, l) {
    const L = l * Q, c = x + L / 2, [C, CL, CB] = CRISTALLO;
    t.pezzo(CB, q => q.poligono([[c - 15, y - 2], [c - 18, y - 18], [c - 9, y - 40], [c - 1, y - 48], [c + 8, y - 38], [c + 17, y - 20], [c + 14, y - 2]], '#3e64a8'));
    t.poligono([[c - 11, y - 2], [c - 13, y - 17], [c - 6, y - 35], [c, y - 42], [c + 6, y - 33], [c + 12, y - 18], [c + 10, y - 2]], C);
    t.poligono([[c - 6, y - 2], [c - 8, y - 16], [c - 2, y - 32], [c + 4, y - 27], [c + 7, y - 14], [c + 5, y - 2]], CL);
    const punta = (X, h, m, piega) => t.pezzo(CB, q => { q.poligono([[X - m, y - 1], [X - m + piega, y - h + 5], [X + piega, y - h], [X + m + piega, y - h + 5], [X + m, y - 1]], C); q.poligono([[X - m, y - 1], [X - m + piega, y - h + 5], [X + piega, y - h], [X, y - 1]], '#a8d4fc'); q.linea(X - m + piega + 1, y - h + 6, X - m + 1, y - 4, CL); });
    for (const [dx, h, m, p] of [[-24, 20, 4, -3], [22, 24, 4, 3], [-17, 30, 4, -2], [28, 13, 3, 2], [-29, 11, 3, -2], [17, 15, 3, 1], [-12, 13, 3, 0]]) punta(c + dx, h, m, p);
    for (const [dx, dy] of [[-22, 38], [20, 40], [26, 32], [-27, 30]]) { t.rett(c + dx, y - dy, 3, 2, C); t.rett(c + dx, y - dy, 1, 1, CL); }
  },
  // Sette ganci, sei elmetti
  ganci(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 1, y - 27, L - 2, 5, '#7a5638'); q.rett(x + 1, y - 27, L - 2, 1, '#a4774a'); });
    for (let i = 0; i < 7; i++) {
      const X = x + 3 + i * 6;
      t.rett(X + 1, y - 23, 1, 4, '#dfe5ee'); t.punto(X + 2, y - 20, '#dfe5ee');
      if (i !== 4) t.pezzo(NERO, q => { q.rett(X, y - 19, 4, 4, ['#d8a83c', '#c8503c', '#d8a83c', '#6a94b8', '', '#d8a83c', '#5a9a5a'][i]); q.rett(X, y - 19, 4, 1, '#fff0a8'); });
    }
  },
  // Due pali e una trave, con la lanterna in mezzo: ci si passa sotto
  armatura(t, x, y, l) {
    const L = l * Q;
    for (const dx of [5, L - 11]) t.pezzo(NERO, q => { q.rett(x + dx, y - 50, 6, 49, '#7a5638'); q.rett(x + dx, y - 50, 2, 49, '#a4774a'); q.rett(x + dx - 1, y - 3, 8, 2, '#54331f'); });
    t.pezzo(NERO, q => { q.rett(x, y - 56, L, 7, '#8a6040'); q.rett(x, y - 56, L, 2, '#b48c5e'); q.linea(x + 11, y - 42, x + 18, y - 49, '#a4774a', 2); q.linea(x + L - 13, y - 42, x + L - 20, y - 49, '#a4774a', 2); });
    t.rett(x + L / 2, y - 49, 1, 3, NERO); t.pezzo(NERO, q => { q.rett(x + L / 2 - 3, y - 46, 7, 6, '#ffd27a'); q.rett(x + L / 2 - 3, y - 47, 7, 1, '#4a4e68'); }); t.rett(x + L / 2 - 1, y - 45, 3, 4, '#fff6c8');
  },
  // La merce dei nani: rune incise nella pietra, una diversa dall'altra
  scaffaleRune(t, x, y, l) {
    const L = l * Q, segni = [[[2, 1, 1, 6], [3, 2, 2, 1]], [[2, 1, 1, 6], [4, 1, 1, 6], [3, 3, 1, 1]], [[3, 1, 1, 6], [2, 2, 3, 1]], [[2, 1, 3, 1], [4, 2, 1, 5]], [[2, 2, 1, 4], [3, 1, 2, 1], [3, 6, 2, 1]]];
    t.pezzo(NERO, q => { q.rett(x + 1, y - 32, L - 2, 31, '#6a4a34'); q.rett(x + 1, y - 32, L - 2, 2, '#a4774a'); });
    for (const [k, h] of [[0, 28], [2, 14]]) {
      t.rett(x + 3, y - h, L - 6, 11, '#2c1f22');
      for (let i = 0; i < 5; i++) { const X = x + 4 + i * 8, viva = (i + k) % 3 === 0; t.pezzo(NERO, q => { q.rett(X, y - h + 2, 7, 9, '#8a86a0'); q.rett(X, y - h + 2, 7, 1, '#b9b5cc'); }); for (const [a, b, w, z] of segni[(i + k) % 5]) t.rett(X + a, y - h + 2 + b, w, z, viva ? CRISTALLO[1] : CRISTALLO[2]); }
    }
  },
  picconi(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 2, y - 9, L - 4, 4, '#7a5638'); q.rett(x + 2, y - 22, L - 4, 3, '#a4774a'); for (const dx of [2, L - 5]) q.rett(x + dx, y - 22, 3, 21, '#7a5638'); });
    for (let dx = 9; dx < L - 6; dx += 12) t.pezzo(NERO, q => { q.rett(x + dx, y - 27, 2, 23, '#c98f62'); q.poligono([[x + dx - 6, y - 24], [x + dx - 2, y - 29], [x + dx + 3, y - 29], [x + dx + 7, y - 24], [x + dx + 2, y - 26], [x + dx - 1, y - 26]], '#b4bbcb'); });
  },
  sasso(t, x, y) { t.pezzo(NERO, q => { q.poligono([[x + 1, y - 1], [x + 3, y - 9], [x + 9, y - 11], [x + 14, y - 6], [x + 15, y - 1]], '#8a8fa8'); q.linea(x + 5, y - 8, x + 9, y - 10, '#b9bed2', 2); }); },

  // Il tetto è un cappello a punta, piegato in cima
  casaStrega(t, x, y, l) {
    const L = l * Q, cy = y - 26, T = '#5d4390', S = '#422e6c', C = '#8566bc';
    t.pezzo(NERO, q => { q.rett(x + 8, y - 60, 9, 30, '#7d829e'); q.rett(x + 7, y - 61, 11, 3, '#b3b8c8'); });
    t.pezzo(NERO, q => {
      q.rett(x + 5, cy, L - 10, 26, '#8a7f98');
      for (const dx of [5, L - 9, 26, 46]) q.rett(x + dx, cy, 4, 26, '#4a3a58');
      q.rett(x + 5, y - 4, L - 10, 4, '#6a6e89');
      for (const [dx, h] of [[13, 3], [21, 5], [54, 4]]) q.rett(x + dx, y - h, 4, h, '#4f7a55');
    });
    t.pezzo(NERO, q => {
      q.poligono([[x - 4, cy + 7], [x + 8, cy - 3], [x + 17, cy - 22], [x + 25, cy - 44], [x + 36, cy - 55], [x + 52, cy - 56], [x + 57, cy - 49], [x + 47, cy - 48], [x + 44, cy - 38], [x + 49, cy - 18], [x + 56, cy - 3], [x + L + 3, cy + 7]], T);
      q.poligono([[x + 40, cy - 40], [x + 44, cy - 38], [x + 49, cy - 18], [x + 56, cy - 3], [x + L + 3, cy + 7], [x + 48, cy + 7], [x + 44, cy - 16]], S);
      q.linea(x + 10, cy - 4, x + 18, cy - 22, C, 2); q.linea(x + 18, cy - 23, x + 26, cy - 43, C, 2); q.linea(x + 27, cy - 45, x + 36, cy - 53, C, 2);
      q.rett(x + 11, cy - 5, 45, 4, '#e0b050'); q.rett(x + 11, cy - 5, 45, 1, '#ffe08a');          // la fascia del cappello
      q.rett(x + 29, cy - 7, 9, 8, '#b8861f'); q.rett(x + 31, cy - 5, 5, 4, S);
      for (const [dx, dy] of [[4, 3], [20, 2], [44, 3], [58, 4], [22, -14], [38, -12], [29, -34]]) q.rett(x + dx, cy + dy, 5, 1, S);
    });
    t.pezzo(NERO, q => q.ellisse(x + 33, cy - 24, 5, 5, '#b8ec6a')); t.rett(x + 33, cy - 28, 1, 10, NERO); t.rett(x + 29, cy - 24, 10, 1, NERO); t.rett(x + 30, cy - 27, 3, 2, '#eaffb8');
    const p = x + 2 * Q;
    t.pezzo(NERO, q => { q.ellisse(p + 7.5, y - 17, 6, 5, '#3f6a58'); q.rett(p + 1, y - 17, 14, 17, '#3f6a58'); q.rett(p + 7, y - 21, 1, 21, '#2a4a3e'); q.rett(p + 11, y - 10, 2, 2, '#ffd27a'); });
    for (const dx of [11, 51]) { t.pezzo(NERO, q => q.rett(x + dx, y - 19, dx < 20 ? 13 : 7, 10, '#b8ec6a')); t.rett(x + dx + (dx < 20 ? 6 : 3), y - 19, 1, 10, NERO); t.rett(x + dx, y - 19, dx < 20 ? 13 : 7, 2, '#eaffb8'); }
    for (const [dx, g] of [[-2, 1], [3, 0], [L - 3, 1]]) t.pezzo(NERO, q => { q.rett(x + dx + 2, y - 5, 2, 4, '#f0e6cc'); q.rett(x + dx, y - 8 - g, 6, 4, '#c8506a'); q.rett(x + dx + 1, y - 7 - g, 1, 1, '#ffffff'); q.rett(x + dx + 4, y - 6 - g, 1, 1, '#ffffff'); });   // funghi
  },
  calderone(t, x, y) {
    for (const [dx, h] of [[5, 5], [11, 8], [18, 6], [24, 4]]) t.rett(x + dx, y - h, 3, h, '#e0702a');
    for (const dx of [8, 15, 21]) t.rett(x + dx, y - 4, 3, 4, '#ffc04a');
    t.pezzo(NERO, q => { q.ellisse(x + 15.5, y - 13, 13, 9, '#4d516b'); q.ellisse(x + 15.5, y - 20, 14, 4, '#7d829e'); q.rett(x + 5, y - 15, 2, 6, '#7d829e'); });
    t.ellisse(x + 15.5, y - 20, 11, 3, '#8ed84a'); t.rett(x + 9, y - 21, 5, 1, '#dcf8a0'); t.rett(x + 18, y - 19, 4, 1, '#dcf8a0');
    for (const [dx, dy, r] of [[10, 25, 2], [20, 28, 3], [15, 33, 1]]) t.pezzo(NERO, q => { q.ellisse(x + dx, y - dy, r, r, '#b8ec6a'); q.punto(x + dx - 1, y - dy - 1, '#ffffff'); });
    t.pezzo(NERO, q => q.linea(x + 21, y - 20, x + 27, y - 34, '#a4774a', 2));   // il mestolo
  },
  sfera(t, x, y, l) {
    const L = l * Q, c = x + L / 2 - 0.5;
    t.pezzo(NERO, q => { q.rett(x + 2, y - 15, L - 4, 14, '#6a3f9a'); q.rett(x + 1, y - 15, L - 2, 3, '#8a5fc0'); for (let i = 4; i < L - 4; i += 6) q.rett(x + i, y - 3, 3, 2, '#ffd27a'); });
    t.pezzo(NERO, q => { q.rett(c - 4, y - 18, 9, 3, '#e0b050'); q.ellisse(c, y - 23, 6, 6, '#a9c8ff'); }); t.ellisse(c + 1, y - 22, 4, 4, '#86a8f4'); t.rett(c - 3, y - 27, 3, 2, '#ffffff');
    t.rett(x + 4, y - 17, 5, 2, '#f0e6cc'); t.rett(x + L - 9, y - 18, 4, 3, '#c8506a');
  },
  gatto(t, x, y) {
    t.pezzo('#5a5270', q => { q.linea(x + 13, y - 3, x + 14, y - 10, '#1c1826', 2); q.ellisse(x + 8, y - 4, 5, 3, '#1c1826'); q.rett(x + 4, y - 8, 7, 7, '#1c1826'); q.rett(x + 3, y - 14, 9, 7, '#1c1826'); q.rett(x + 3, y - 16, 2, 2, '#1c1826'); q.rett(x + 10, y - 16, 2, 2, '#1c1826'); });
    for (const dx of [5, 9]) t.rett(x + dx, y - 12, 2, 2, '#c8f06a');
    t.rett(x + 7, y - 9, 1, 1, '#e88aa8');
  },

  scaffale(t, x, y, l, a, { merce }) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 1, y - 30, L - 2, 29, '#7a5638'); q.rett(x + 1, y - 30, L - 2, 2, '#a4774a'); });
    for (const h of [27, 14]) {
      t.rett(x + 3, y - h, L - 6, 11, '#3d2a20');
      for (let i = 0; i < L / 7 - 1; i++) {
        const c = ['#e0605a', '#7fc4ff', '#8fe08a', '#ffd27a', '#b48cf0'][caso(5)], X = x + 4 + i * 7;
        if (merce === 'libri') t.rett(X, y - h + 2 + caso(2), 5, 9, c);
        else if (merce === 'cappelli') { if (i % 2) continue; t.rett(X, y - h + 9, 10, 2, c); t.rett(X + 2, y - h + 5, 6, 4, c); t.rett(X + 2, y - h + 8, 6, 1, '#3a2c2a'); }
        else { t.rett(X + 1, y - h + 5, 4, 6, c); t.rett(X + 2, y - h + 3, 2, 2, '#e8e4d8'); t.punto(X + 1, y - h + 6, '#ffffff'); }
      }
    }
  },
  rastrelliera(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 2, y - 8, L - 4, 5, '#7a5638'); q.rett(x + 2, y - 24, L - 4, 3, '#a4774a'); q.rett(x + 3, y - 24, 3, 23, '#7a5638'); q.rett(x + L - 6, y - 24, 3, 23, '#7a5638'); });
    for (const X of [x + 11, x + 19]) t.pezzo(NERO, q => { q.rett(X, y - 28, 2, 16, '#dfe5ee'); q.rett(X - 2, y - 13, 6, 2, '#e0b050'); q.rett(X, y - 11, 2, 5, '#6b4428'); });
    t.pezzo(NERO, q => { for (let j = -9; j <= 9; j++) q.rett(x + 31 - Math.round(4 * (1 - (j / 9) ** 2)), y - 17 + j, 2, 1, '#c08a50'); });
    t.pezzo(NERO, q => { q.ellisse(x + 39.5, y - 15, 5, 6, '#6c82ae'); q.ellisse(x + 39.5, y - 15, 2, 2, '#e0b050'); });
  },
  bancone(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x, y - 18, L, 17, '#8a6040'); q.rett(x, y - 18, L, 6, '#c98f62'); q.rett(x, y - 18, L, 1, '#e8b88a'); for (let i = 8; i < L; i += 12) q.rett(x + i, y - 11, 1, 9, '#64402a'); }); t.rett(x + 6, y - 20, 6, 4, '#ffd27a'); t.rett(x + 7, y - 21, 4, 1, '#fff0a8'); t.rett(x + L - 14, y - 19, 9, 5, '#f0e6cc'); t.rett(x + L - 12, y - 17, 5, 1, '#8a8d9e'); },
  letto(t, x, y, l, a, { coperta }) { t.pezzo(NERO, q => { q.rett(x + 1, y - 31, 14, 30, '#7a5638'); q.rett(x + 2, y - 28, 12, 25, '#f0e6cc'); q.rett(x + 2, y - 19, 12, 16, coperta); q.rett(x + 2, y - 19, 12, 2, '#f0dcae'); }); t.rett(x + 4, y - 26, 8, 5, '#ffffff'); },
  bacheca(t, x, y, l) {
    const L = l * Q;
    t.pezzo(NERO, q => { q.rett(x + 1, y - 32, L - 2, 23, '#8a6040'); q.rett(x + 3, y - 30, L - 6, 19, '#c9a06c'); });
    for (const [dx, dy, a, b, c] of [[5, 28, 7, 8, '#f0e6cc'], [14, 27, 6, 6, '#ffffff'], [22, 28, 6, 9, '#f0dcae'], [6, 18, 8, 5, '#ffffff'], [16, 19, 5, 6, '#f0e6cc']]) { t.rett(x + dx, y - dy, a, b, c); t.rett(x + dx + 1, y - dy + 2, a - 2, 1, '#8a8d9e'); t.punto(x + dx + Math.floor(a / 2), y - dy, '#c0392b'); }
  },
  camino(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => muroSassi(q, x, y - 44, L, 43, ['#8e93ae', '#80859f'], '#5d617c')); t.pezzo(NERO, q => { q.rett(x - 1, y - 30, L + 2, 4, '#8a6040'); q.rett(x + 6, y - 20, L - 12, 19, '#1c1420'); }); t.poligono([[x + 9, y - 2], [x + 11, y - 12], [x + 14, y - 8], [x + 16, y - 16], [x + 20, y - 8], [x + 22, y - 2]], '#f07a3a'); t.poligono([[x + 12, y - 2], [x + 15, y - 9], [x + 19, y - 2]], '#ffe08a'); },
  armadio(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x + 2, y - 36, L - 4, 35, '#8a5a3c'); q.rett(x + 1, y - 38, L - 2, 4, '#b07a50'); q.rett(x + L / 2, y - 34, 1, 33, NERO); }); for (const dx of [5, L / 2 + 3]) t.rett(x + dx, y - 31, L / 2 - 8, 25, '#9c6a48'); t.rett(x + L / 2 - 3, y - 18, 2, 3, '#ffd27a'); t.rett(x + L / 2 + 2, y - 18, 2, 3, '#ffd27a'); },
  specchio(t, x, y) { t.pezzo(NERO, q => { q.ellisse(x + 7.5, y - 20, 6, 11, '#d9a45c'); q.rett(x + 6, y - 9, 4, 8, '#7a5638'); q.rett(x + 3, y - 2, 10, 2, '#7a5638'); }); t.ellisse(x + 7.5, y - 20, 4, 9, '#9cc8e0'); t.linea(x + 6, y - 22, x + 9, y - 26, '#ffffff', 1); },
  tavolo(t, x, y, l, a, { piatti }) { const L = l * Q; t.pezzo(NERO, q => { for (const dx of [3, L - 6]) q.rett(x + dx, y - 8, 3, 8, '#64402a'); q.rett(x + 1, y - 17, L - 2, 11, '#a4704a'); q.rett(x + 1, y - 17, L - 2, 1, '#d8a878'); }); if (piatti) { for (const dx of [8, 23]) { t.pezzo(NERO, q => q.ellisse(x + dx, y - 12, 4, 2, '#f4f1e6')); t.rett(x + dx - 1, y - 12, 3, 1, '#c8742e'); } return; } t.pezzo(NERO, q => { q.rett(x + 8, y - 16, 13, 8, '#f0e6cc'); q.rett(x + 14, y - 16, 1, 8, '#b59a74'); }); for (const dx of [10, 16]) t.rett(x + dx, y - 14, 3, 1, '#8a8d9e'); t.rett(x + 24, y - 19, 1, 6, '#ffffff'); t.rett(x + 23, y - 14, 3, 3, '#3a3d59'); },
};

// citta: Ribalta, che si disegna per ultima (disegna-ribalta.js): così i disegni del borgo restano identici
function disegnaMappa(nome, livello) {
  const m = mappaDi(nome, livello);
  const L = m.terreno[0].length * Q, A = m.terreno.length * Q, sotto = new Tela(L, A), sopra = new Tela(L, A);
  seme = 9;
  const lettera = (x, y) => m.terreno[y]?.[x];
  m.terreno.forEach((r, y) => [...r].forEach((c, x) => {
    const base = c === '#' ? '.' : c;
    TERRENI[base === ':' && (livello > 3 || m.lastricato) ? 'lastrico' : base](sotto, x * Q, y * Q, (dx, dy) => { const v = lettera(x + dx, y + dy); return v === undefined || v === c; }, (dx, dy) => lettera(x + dx, y + dy));
  }));
  // Dall'alto in basso, così chi sta più vicino copre chi sta dietro
  const cose = m.oggetti.filter(o => !o.cambia).map(o => ({ riga: o.y, x: o.x, primo: o.y - o.a + 1, l: o.l, disegna: t => OGGETTI[o.tipo](t, o.x * Q, (o.y + 1) * Q, o.l, o.a, o, livello) }));
  m.terreno.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') cose.push({ riga: y, x, primo: y, l: 1, disegna: t => abete(t, x * Q, y * Q) }); }));
  for (const o of cose.sort((a, b) => a.riga - b.riga || a.x - b.x)) {
    const t = new Tela(L, A);
    o.disegna(t);
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      const c = t.px[y * L + x];
      if (!c) continue;
      sotto.px[y * L + x] = c;
      if (y < o.primo * Q) sopra.px[y * L + x] = c; else sopra.px[y * L + x] = null;
    }
  }
  salva(disegnoDi(nome, livello), sotto);
  salva(disegnoDi(nome, livello) + '-sopra', sopra);
}
for (const nome of Object.keys(MAPPE).filter(nome => !MAPPE[nome].citta)) for (const livello of tappeDi(nome)) disegnaMappa(nome, livello);

/* --- Ciò che cambia durante la partita: disegni a parte, prima e dopo. La base sta in fondo, al centro ------ */
// Secco finché non si parla con il becchino, poi del colore delle ombre
// sangue: come lo si ritrova quando il becchino non c'è più
function alberoSecco(fiorito, sangue) {
  const t = new Tela(64, 72), c = 31.5, y = 71, [scuro, medio, chiaro] = fiorito ? ['#4f6fc4', '#86a8f4', '#d4e4ff'] : ['#574c4a', '#6f625c', '#857870'], legno = fiorito ? '#8d95bc' : '#6a5f66', luce = fiorito ? '#c4cdf0' : '#8a7e84';
  t.pezzo(NERO, q => {
    q.poligono([[c - 5, y - 1], [c - 3, y - 22], [c - 15, y - 38], [c - 11, y - 40], [c, y - 28], [c + 12, y - 42], [c + 16, y - 39], [c + 4, y - 20], [c + 6, y - 1]], legno);
    q.poligono([[c - 9, y], [c - 4, y - 5], [c + 5, y - 5], [c + 10, y]], legno);
    q.linea(c - 2, y - 3, c - 1, y - 24, luce, 2);
  });
  for (const [dx, dy, r] of [[-17, -42, 10], [17, -44, 11], [0, -53, 14], [-10, -52, 11], [11, -55, 11]]) t.pezzo(NERO, q => q.ellisse(c + dx, y + dy, r, r * 0.75, scuro));
  for (const [dx, dy, r] of [[-17, -42, 10], [17, -44, 11], [0, -53, 14], [-10, -52, 11], [11, -55, 11]]) t.ellisse(c + dx, y + dy, r - 1, r * 0.75 - 1, scuro);
  for (const [dx, dy, r] of [[-18, -45, 6], [16, -48, 7], [-4, -59, 9], [10, -60, 5]]) t.ellisse(c + dx, y + dy, r, r * 0.55, medio);
  for (const [dx, dy] of [[-22, -46], [-15, -49], [-8, -62], [1, -60], [13, -51], [21, -47], [-2, -47], [9, -44], [-12, -38], [18, -38]]) t.rett(c + dx, y + dy, fiorito ? 3 : 2, 2, chiaro);
  if (fiorito) for (const [dx, dy] of [[-14, -2], [12, -1], [-20, 0], [18, -3]]) t.rett(c + dx, y + dy, 2, 1, chiaro);
  if (sangue) {                               // una mano sul tronco, che scivola giù, e la pozza ai piedi
    const [R, RS] = ['#b01c28', '#6e101c'];
    t.rett(c - 3, y - 19, 6, 5, R); for (const [dx, h] of [[-4, 3], [-2, 5], [0, 5], [2, 4]]) t.rett(c + dx, y - 19 - h, 1, h, R);
    for (const [dx, da, h] of [[-3, 14, 8], [-1, 14, 11], [1, 14, 6], [2, 14, 12]]) t.rett(c + dx, y - da, 1, h, R);
    t.rett(c - 1, y - 17, 3, 2, RS);
    t.ellisse(c + 2, y - 1, 12, 2, RS); t.ellisse(c + 1, y - 1, 8, 1, R);
    for (const [dx, dy] of [[-14, -1], [16, -2], [-8, -4], [12, -5]]) t.rett(c + dx, y + dy, 2, 1, R);
  }
  return t;
}
// All'ingresso del cimitero, quando le tombe si aprono da sole: una buca troppo grande per una persona, e gli attrezzi del becchino lasciati lì
function fossaAperta(vanga = true) {
  const t = new Tela(64, 48), c = 32, y = 47, [T, TL, TS] = ['#6a4e40', '#8a6a54', '#46322c'];
  t.pezzo(NERO, q => { q.ellisse(c, y - 10, 29, 9, T); for (let k = 0; k < 18; k++) { const a = k * 0.349; q.ellisse(c + Math.cos(a) * 26, y - 10 + Math.sin(a) * 7, 4 + k % 3, 2 + k % 2, k % 3 ? T : TL); } });
  t.ellisse(c, y - 11, 21, 6, TS); t.ellisse(c, y - 10, 19, 4.5, '#0a0b16');
  for (const [dx, dy] of [[-12, -11], [-5, -9], [3, -12], [10, -10]]) { t.rett(c + dx, y + dy, 2, 1, '#dce8ff'); t.rett(c + dx + 3, y + dy, 2, 1, '#dce8ff'); }   // qualcuno guarda in su
  if (vanga) {
    t.pezzo(NERO, q => { q.linea(c + 20, y - 42, c + 23, y - 16, '#a4774a', 2); q.rett(c + 16, y - 44, 9, 3, '#c98f62'); q.poligono([[c + 19, y - 18], [c + 28, y - 19], [c + 28, y - 11], [c + 24, y - 7], [c + 20, y - 10]], '#b4bbcb'); });
    t.rett(c + 22, y - 16, 4, 3, '#b01c28'); t.rett(c + 24, y - 13, 1, 3, '#b01c28');
  }
  t.pezzo(NERO, q => { q.rett(c - 29, y - 9, 10, 4, '#4a4458'); q.rett(c - 27, y - 13, 7, 5, '#4a4458'); q.rett(c - 27, y - 10, 7, 1, '#7a6a86'); });   // il suo cappello
  return t;
}
// La gilda: prima il cantiere, poi la sede. Cinque caselle di fronte, la porta in mezzo
function cantiereGilda(sterrato = true) {
  const t = new Tela(96, 80), x = 8, y = 79;
  if (sterrato) t.rett(x, y - 28, 80, 28, '#94784f');
  for (let i = 0; sterrato && i < 26; i++) t.rett(x + (i * 29) % 76, y - 2 - (i * 11) % 25, 3, 1, i % 2 ? '#b0936a' : '#7a5f3e');
  t.pezzo(NERO, q => { muroSassi(q, x + 8, y - 24, 64, 14, ['#8e93ae', '#7d829e', '#a9aec6'], '#5d617c'); });                    // le fondamenta, con il vano della porta
  t.rett(x + 32, y - 25, 16, 16, '#5a4636');
  for (const dx of [10, 26, 52, 68]) t.pezzo(NERO, q => { q.rett(x + dx, y - 54, 3, 34, '#b48c5e'); q.rett(x + dx, y - 54, 1, 34, '#d8b484'); });   // i pali del ponteggio
  t.pezzo(NERO, q => { q.rett(x + 6, y - 44, 26, 3, '#c9a06c'); q.rett(x + 49, y - 36, 26, 3, '#c9a06c'); q.linea(x + 12, y - 25, x + 26, y - 42, '#a4774a', 2); });
  t.pezzo(NERO, q => { q.rett(x + 38, y - 76, 4, 52, '#8a6040'); q.rett(x + 26, y - 74, 40, 4, '#a4774a'); q.linea(x + 42, y - 60, x + 54, y - 71, '#8a6040', 2); });   // la gru
  t.rett(x + 62, y - 70, 1, 16, '#f0e6cc'); t.pezzo(NERO, q => { q.rett(x + 57, y - 54, 11, 8, '#8e93ae'); q.rett(x + 57, y - 54, 11, 2, '#c0c5db'); });
  t.pezzo(NERO, q => { for (let i = 0; i < 3; i++) q.rett(x + 2 + i * 2, y - 5 - i * 4, 24 - i * 4, 4, i % 2 ? '#c9a06c' : '#b48c5e'); });   // assi
  t.pezzo(NERO, q => { for (const [dx, h] of [[60, 5], [68, 5], [64, 10]]) q.rett(x + dx, y - h, 8, 5, '#a9aec6'); });       // pietre squadrate
  t.pezzo(NERO, q => { q.rett(x + 39, y - 10, 3, 10, '#7a5638'); q.rett(x + 31, y - 19, 19, 11, '#f0e6cc'); });
  t.rett(x + 34, y - 16, 13, 1, '#3f7aa8'); t.rett(x + 34, y - 13, 9, 1, '#3f7aa8'); t.rett(x + 44, y - 13, 3, 3, '#d8583f');
  return t;
}
function sedeGilda() {
  const t = new Tela(96, 80), x = 8, y = 79, c = x + 40, V = '#2f6a72', O = '#1f4a52', L = '#5aa0a4';
  t.pezzo(NERO, q => {
    muroSassi(q, x + 2, y - 32, 76, 31, ['#c4bcb4', '#b8b0ac', '#cec7be'], '#8e8a96');
    for (const dx of [2, 74]) q.rett(x + dx, y - 32, 4, 31, '#7a5638');
    q.rett(x + 2, y - 4, 76, 4, '#6a6e89');
  });
  t.pezzo(NERO, q => {                        // il tetto, e il frontone sopra alla porta
    q.poligono([[x + 9, y - 58], [x + 70, y - 58], [x + 82, y - 30], [x - 3, y - 30]], V);
    for (let k = 7; k < 28; k += 7) { const s = Math.round(12 * k / 28); q.rett(x + 9 - s, y - 58 + k, 62 + s * 2, 1, O); for (let i = k % 14 ? 4 : 0; i < 84; i += 8) if (i > 10 - s && i < 70 + s) q.rett(x + i, y - 58 + k - 6, 1, 6, O); }
    q.rett(x + 9, y - 58, 62, 2, L);
  });
  t.pezzo(NERO, q => { q.poligono([[c - 21, y - 32], [c - 1, y - 54], [c, y - 54], [c + 20, y - 32]], '#d8c4a0'); q.rett(c - 18, y - 33, 36, 12, '#d8c4a0'); });
  t.pezzo(NERO, q => { q.linea(c - 23, y - 31, c - 1, y - 56, L, 3); q.linea(c + 22, y - 31, c, y - 56, L, 3); });
  // Lo stemma: quattro elementi in uno scudo
  t.pezzo(NERO, q => { q.rett(c - 7, y - 45, 14, 9, '#f0e6cc'); q.poligono([[c - 7, y - 37], [c + 6, y - 37], [c, y - 30], [c - 1, y - 30]], '#f0e6cc'); });
  t.rett(c - 6, y - 44, 6, 5, '#ff8a2c'); t.rett(c, y - 44, 6, 5, '#4b9ad8'); t.rett(c - 6, y - 39, 6, 4, '#6fbf4a'); t.rett(c, y - 39, 6, 4, '#ffd45a'); t.rett(c - 3, y - 35, 3, 2, '#6fbf4a'); t.rett(c, y - 35, 3, 2, '#ffd45a');
  t.pezzo(NERO, q => { q.rett(c - 8, y - 22, 16, 22, '#6e4630'); q.rett(c - 8, y - 22, 16, 2, '#93683f'); q.rett(c, y - 20, 1, 20, '#54331f'); q.rett(c - 3, y - 11, 2, 2, '#ffd27a'); q.rett(c + 2, y - 11, 2, 2, '#ffd27a'); });
  for (const dx of [10, 57]) { t.pezzo(NERO, q => q.rett(x + dx, y - 22, 13, 12, '#ffc766')); t.rett(x + dx + 6, y - 22, 1, 12, NERO); t.rett(x + dx, y - 16, 13, 1, NERO); t.rett(x + dx, y - 22, 13, 2, '#fff0a8'); }
  // Uno stendardo per lato
  for (const [dx, chiaro, scuro] of [[1, '#d8583f', '#98372a'], [73, '#3f7aa8', '#24506c']]) {
    t.pezzo(NERO, q => { q.rett(x + dx + 2, y - 76, 2, 46, '#a4774a'); q.rett(x + dx + 1, y - 78, 4, 3, '#ffd27a'); });
    t.pezzo(NERO, q => { q.poligono([[x + dx - 2, y - 73], [x + dx + 8, y - 73], [x + dx + 8, y - 54], [x + dx + 3, y - 58], [x + dx - 2, y - 54]], chiaro); q.rett(x + dx - 2, y - 73, 11, 2, scuro); });
    t.rett(x + dx + 1, y - 67, 5, 5, '#ffe08a');
  }
  return t;
}
salva('cantiere-gilda', cantiereGilda());
salva('sede-gilda', sedeGilda());
// Le stesse case, viste dal titolo: lì hanno le luci accese
salva('titolo-cantiere', cantiereGilda(false));
salva('titolo-gilda-accesa', sedeGilda());
{ const t = new Tela(84, 92); OGGETTI.casaStrega(t, 10, 91, 4); salva('titolo-strega-accesa', t); }
// Sulle lapidi c'è chi vi è sepolto; pietra: colore, ombra e luce, uno stile per zona
const PIETRE = { cripta: ['#8e93b4', '#646988', '#c0c5e0'], fucina: ['#6b5a62', '#47393f', '#a4848a'], arena: ['#c8a874', '#94784c', '#ecd6a4'], castello: ['#8fc4d4', '#5a8ea6', '#d8f4fa'], osservatorio: ['#5a68a8', '#3a4478', '#9aacec'], teatro: ['#a83a4a', '#741f30', '#f08a94'], tribunale: ['#4e485e', '#2e2a3a', '#fbf4e4'], giardino: ['#6f9a68', '#46704a', '#b4d89a'], pozzo: ['#4a7a9a', '#2c4e6c', '#9cd4e8'] };
const STEMMI = {
  guardiano(q, x, y) { q.rett(x - 4, y - 4, 9, 6, '#eee8d4'); q.rett(x - 3, y - 5, 7, 1, '#eee8d4'); q.rett(x - 2, y + 2, 5, 2, '#eee8d4'); q.rett(x - 3, y - 2, 2, 2, NERO); q.rett(x + 2, y - 2, 2, 2, NERO); q.rett(x, y + 2, 1, 2, NERO); },
  re(q, x, y) { q.rett(x - 6, y + 1, 13, 3, '#ffd27a'); for (const [dx, h] of [[-6, 6], [-1, 8], [4, 6]]) q.rett(x + dx, y + 1 - h, 3, h, '#ffd27a'); q.rett(x, y + 2, 1, 1, '#c0392b'); q.rett(x - 4, y + 2, 1, 1, '#c0392b'); q.rett(x + 4, y + 2, 1, 1, '#c0392b'); },
  capomastro(q, x, y) { q.rett(x, y - 2, 2, 8, '#c98f62'); q.rett(x - 4, y - 5, 10, 4, '#d4d8e6'); },
  colosso(q, x, y) { for (const [a, b] of [[-1, -7], [-1, 5], [-7, -1], [5, -1], [-5, -5], [3, -5], [-5, 3], [3, 3]]) q.rett(x + a, y + b, 3, 3, '#f08a3c'); q.ellisse(x, y, 5, 5, '#f08a3c'); q.ellisse(x, y, 2, 2, '#ffe08a'); },
  beniamino(q, x, y) { q.ellisse(x, y - 1, 4, 3, '#c0392b'); q.rett(x - 3, y - 3, 2, 1, '#f0a090'); q.rett(x, y + 2, 1, 4, '#4f8a58'); q.rett(x + 1, y + 3, 3, 2, '#4f8a58'); },
  campionessa(q, x, y) { q.rett(x - 4, y - 6, 9, 6, '#ffe08a'); q.rett(x - 6, y - 5, 2, 3, '#ffe08a'); q.rett(x + 5, y - 5, 2, 3, '#ffe08a'); q.rett(x - 2, y, 5, 2, '#ffe08a'); q.rett(x, y + 2, 1, 2, '#ffe08a'); q.rett(x - 3, y + 4, 7, 2, '#ffe08a'); q.rett(x - 2, y - 5, 1, 4, '#ffffff'); },
  mastro(q, x, y) { q.rett(x - 1, y - 6, 3, 4, '#f4fdff'); q.ellisse(x, y + 1, 4, 4, '#f4fdff'); q.ellisse(x, y + 2, 3, 2, '#e88aa8'); },
  regina(q, x, y) { q.poligono([[x, y - 8], [x + 4, y - 2], [x, y + 6], [x - 4, y - 2]], '#f4a6c4'); q.poligono([[x - 7, y - 3], [x - 5, y], [x - 7, y + 4], [x - 9, y]], '#ffffff'); q.poligono([[x + 7, y - 3], [x + 9, y], [x + 7, y + 4], [x + 5, y]], '#ffffff'); q.rett(x - 1, y - 5, 1, 6, '#ffffff'); },
  orologiaio(q, x, y) { q.ellisse(x, y, 5, 5, '#ffe08a'); q.ellisse(x, y, 4, 4, '#fff8e0'); q.rett(x, y - 3, 1, 4, NERO); q.rett(x, y, 3, 1, NERO); },
  astronoma(q, x, y) { q.poligono([[x, y - 8], [x + 2, y - 2], [x + 8, y], [x + 2, y + 2], [x, y + 8], [x - 2, y + 2], [x - 8, y], [x - 2, y - 2]], '#ffd45a'); q.rett(x - 1, y - 1, 3, 3, '#ffffff'); },
  suggeritore(q, x, y) { q.ellisse(x, y, 6, 5, '#ffe08a'); q.rett(x - 6, y + 1, 13, 5, '#ffe08a'); q.ellisse(x, y + 2, 3, 3, NERO); q.rett(x - 3, y + 2, 7, 4, NERO); },
  impresario(q, x, y) { q.rett(x - 4, y - 7, 9, 9, '#f6ecdc'); q.rett(x - 4, y - 1, 9, 2, '#ffe08a'); q.rett(x - 7, y + 2, 15, 2, '#f6ecdc'); q.rett(x - 3, y + 5, 7, 1, '#ffe08a'); },
  avvocato(q, x, y) { q.rett(x - 5, y - 5, 10, 2, '#fbf4e4'); q.poligono([[x - 4, y - 3], [x - 1, y - 3], [x - 2, y + 5], [x - 6, y + 5]], '#fbf4e4'); q.poligono([[x + 1, y - 3], [x + 4, y - 3], [x + 6, y + 5], [x + 2, y + 5]], '#fbf4e4'); q.rett(x - 1, y - 4, 2, 2, '#c8323c'); },
  giudice(q, x, y) { q.linea(x - 1, y - 1, x + 7, y + 7, '#c98f62', 2); q.poligono([[x - 8, y - 1], [x, y - 9], [x + 4, y - 5], [x - 4, y + 3]], '#ffd27a'); q.linea(x - 8, y - 1, x - 4, y + 3, '#fff6d0', 2); q.linea(x, y - 9, x + 4, y - 5, '#fff6d0', 2); q.rett(x - 7, y + 7, 10, 2, '#fbf4e4'); },
  spaventapasseri(q, x, y) { q.rett(x - 7, y - 2, 15, 2, '#c98f62'); q.rett(x, y, 2, 7, '#c98f62'); q.ellisse(x + 0.5, y - 3, 3, 3, '#e8c890'); q.rett(x - 4, y - 6, 10, 1, '#ffd24a'); q.rett(x - 2, y - 9, 6, 3, '#ffd24a'); q.rett(x - 1, y - 3, 1, 1, NERO); q.rett(x + 2, y - 3, 1, 1, NERO); },
  orso(q, x, y) { q.ellisse(x, y + 2, 4, 3, '#ffffff'); for (const [a, b] of [[-6, -2], [-3, -5], [2, -5], [5, -2]]) q.rett(x + a, y + b, 3, 3, '#ffffff'); },
  giardiniera(q, x, y) { q.linea(x - 6, y - 8, x + 3, y + 2, '#ffd24a', 2); q.linea(x + 6, y - 8, x - 3, y + 2, '#bfe8fa', 2); q.ellisse(x - 4, y + 5, 3, 3, '#bfe8fa'); q.ellisse(x + 4, y + 5, 3, 3, '#ffd24a'); q.rett(x - 5, y + 4, 2, 2, NERO); q.rett(x + 4, y + 4, 2, 2, NERO); },
  verricello(q, x, y) { q.ellisse(x, y - 3, 5, 5, '#c98f62'); q.ellisse(x, y - 3, 3, 3, NERO); q.rett(x - 2, y - 4, 2, 2, '#ffd24a'); q.rett(x + 1, y - 4, 2, 2, '#ffd24a'); q.rett(x + 5, y - 3, 2, 7, '#d4e0f0'); q.rett(x + 2, y + 5, 4, 2, '#d4e0f0'); q.rett(x + 1, y + 3, 2, 3, '#d4e0f0'); },
  riflesso(q, x, y) { q.ellisse(x, y - 7, 2, 2, '#ffffff'); q.rett(x - 3, y - 4, 7, 3, '#ffffff'); q.ellisse(x, y + 7, 2, 2, '#9cd4e8'); q.rett(x - 3, y + 2, 7, 3, '#9cd4e8'); for (const [a, l] of [[-8, 4], [-3, 7], [5, 4]]) q.rett(x + a, y, l, 1, '#eafcff'); },
  custode(q, x, y) { q.poligono([[x - 9, y - 3], [x, y - 11], [x + 1, y - 11], [x + 10, y - 3]], '#e08a64'); q.rett(x - 7, y - 2, 2, 7, '#c98f62'); q.rett(x + 6, y - 2, 2, 7, '#c98f62'); q.ellisse(x, y + 1, 3, 3, '#ffd24a'); q.rett(x, y - 1, 1, 4, '#a8691c'); q.rett(x - 8, y + 5, 17, 3, '#d8e4ec'); },
};
// capo: di chi è; senza, è una tomba chiusa. Quella dei boss è più grande
function tomba(boss, capo, regione) {
  const l = boss ? 48 : 32, t = new Tela(l + 8, boss ? 64 : 52), x = 4, y = t.a - 1, c = t.l / 2, [pietra, ombra, luce] = capo ? PIETRE[regione] : ['#6c7089', '#4d516b', '#8a8fa8'];
  const m = boss ? 15 : 11, cima = boss ? 60 : 47, base = 25;   // mezza larghezza della lapide, dove finisce e dove poggia
  t.pezzo(NERO, q => {
    q.ellisse(c - 0.5, y - cima + m * 0.8, m, m * 0.8, pietra); q.rett(c - m, y - cima + m * 0.8, m * 2, cima - m * 0.8 - base, pietra);
    q.rett(c - m, y - cima + m * 0.8, 2, cima - m * 0.8 - base, luce); q.rett(c + m - 3, y - cima + m * 0.8, 3, cima - m * 0.8 - base, ombra);
  });
  if (boss) for (const s of [-1, 1]) { const X = s < 0 ? x + 1 : x + l - 7; t.pezzo(NERO, q => { q.rett(X, y - 44, 6, 21, pietra); q.rett(X, y - 44, 1, 21, luce); q.rett(X - 1, y - 47, 8, 4, luce); }); }   // due colonne
  t.pezzo(NERO, q => { q.rett(x, y - 25, l, 24, ombra); q.rett(x, y - 25, l, 2, luce); });   // il bordo della fossa
  if (capo) {
    t.rett(x + 4, y - 21, l - 8, 17, '#0e1020');
    t.rett(x + 4, y - 9, l - 8, 5, '#3f5fae'); t.rett(x + 7, y - 7, l - 14, 3, '#86b0ff');
    for (const [dx, h] of [[8, 5], [l / 2 - 1, 8], [l - 11, 4]]) { t.rett(x + dx, y - 9 - h, 2, h, '#86b0ff'); t.rett(x + dx, y - 11 - h, 2, 1, '#dce8ff'); }
    t.pezzo(NERO, q => { q.poligono([[x + l - 9, y - 23], [x + l + 2, y - 20], [x + l + 2, y - 3], [x + l - 9, y - 6]], pietra); q.linea(x + l - 9, y - 23, x + l + 1, y - 20, luce); });   // il coperchio scostato
    t.pezzo(NERO, q => STEMMI[capo](q, Math.floor(c), y - cima + (boss ? 18 : 12)));
  } else {
    t.pezzo(NERO, q => { q.rett(x + 3, y - 22, l - 6, 19, pietra); q.rett(x + 3, y - 22, l - 6, 1, luce); q.rett(x + 3, y - 5, l - 6, 2, ombra); });
    const catena = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 3); for (let i = 0; i <= n; i++) t.rett(x0 + (x1 - x0) * i / n - 1, y0 + (y1 - y0) * i / n - 1, 3, 2, i % 2 ? '#3a3d52' : '#a9aec6'); };
    catena(x + 4, y - 20, x + l - 5, y - 5); catena(x + l - 5, y - 20, x + 4, y - 5);
    t.pezzo(NERO, q => { q.rett(c - 3, y - 17, 6, 3, '#a9aec6'); q.rett(c - 4, y - 14, 8, 7, '#b8893c'); }); t.rett(c - 1, y - 12, 2, 3, NERO);
    t.rett(c - 5, y - cima + 16, 10, 2, ombra); t.rett(c - 4, y - cima + 20, 8, 1, ombra);   // il nome non c'è ancora
    for (const [dx, h] of [[1, 5], [3, 3], [l - 4, 5], [l - 2, 3]]) t.rett(x + dx, y - h, 1, h, '#4f7a55');
  }
  return t;
}
salva('albero-secco', alberoSecco(false));
salva('albero-ombre', alberoSecco(true));
salva('albero-sangue', alberoSecco(true, true));
salva('fossa-aperta', fossaAperta());
salva('tomba-chiusa', tomba(false));
salva('tomba-chiusa-boss', tomba(true));
FILE_TOMBE.forEach(([guardiano, boss, , altro], i) => { const regione = Object.keys(PIETRE)[i]; for (const id of [guardiano, altro]) if (id) salva('tomba-' + id, tomba(false, id, regione)); salva('tomba-' + boss, tomba(true, boss, regione)); });

/* --- Chi cammina: 16x24, tre righe (giù, su, di lato verso destra) per tre passi (fermo, un piede, l'altro) --- */
const GENTE = {
  john:      { pelle: '#e2aa7c', capelli: '#5b3423', luce: '#85502f', veste: '#b9482f', ombra: '#7e2c27', gambe: '#3b3a50', cinta: '#e0b050' },
  jane:      { pelle: '#edbb92', capelli: '#8e3b2c', luce: '#c05c39', veste: '#d19a35', ombra: '#8a5a18', gambe: '#4a3c55', cinta: '#f0dcae', lunghi: true },
  chierica:  { pelle: '#f0c49c', capelli: '#d9a94e', luce: '#f3d486', veste: '#3f8a80', ombra: '#27574f', gambe: '#33474a', cinta: '#f4ecd2', lunghi: true, gonna: true, fascia: '#f4ecd2' },
  pietra:    { pelle: '#a7acb8', capelli: '#6f8f4a', luce: '#9dbd62', veste: '#868c9b', ombra: '#575c6c', gambe: '#6f7585', cinta: '#c9a56a', scarpe: '#575c6c', occhi: '#ffd27a', statua: true },
  gladiatrice: { pelle: '#c98a5e', capelli: '#2a2444', luce: '#5a4c86', veste: '#7a4f9a', ombra: '#4f3068', gambe: '#5a3a2e', cinta: '#e8bd62', scarpe: '#8a5a34', lunghi: true, fascia: '#d8463c' },
  fuochista: { pelle: '#d39a72', capelli: '#8c3a22', luce: '#c8623a', veste: '#d07a2a', ombra: '#8a4a14', gambe: '#41394a', cinta: '#3a2c2a', scarpe: '#2f2830', barba: '#d0582e', fascia: '#c8a050', grembiule: '#5a4238' },
  assassino: { pelle: '#d8a884', capelli: '#1f2438', luce: '#46527a', veste: '#34507f', ombra: '#1e3052', gambe: '#262c42', cinta: '#c9a04c', scarpe: '#1c2032', cappuccio: '#34507f', barba: '#a83a44' },   // barba: il bavaglio
  prefica:   { pelle: '#eae2ea', capelli: '#b9b0c4', luce: '#f0eaf6', veste: '#5a2a4a', ombra: '#2e1630', gambe: '#2e1630', cinta: '#a8527e', scarpe: '#1c1424', gonna: true, velo: ['#30283c', '#1e1828', '#7a688c', '#a8527e'], fiore: '#f0e4ec' },   // velo: da lutto, fino ai fianchi
  // La gilda
  vera:   { pelle: '#d89a70', capelli: '#e0562b', luce: '#ffb35c', veste: '#8e2c26', ombra: '#5c1a1e', gambe: '#33242e', cinta: '#ffb347', scarpe: '#5a3230', lunghi: true, fascia: '#d19a48' },
  marina: { pelle: '#b87a56', capelli: '#173a5c', luce: '#4a8ab8', veste: '#2f6f9f', ombra: '#1c466c', gambe: '#24405c', cinta: '#f0d8a8', scarpe: '#8ca4bc', lunghi: true, fascia: '#f0d8a8', spalla: ['#f0d8c4', '#b88a80', '#ffffff'] },
  selva:  { pelle: '#8a5a3e', capelli: '#2f2420', luce: '#6a4a38', veste: '#4f8a3a', ombra: '#305a28', gambe: '#305a28', cinta: '#c9a56a', lunghi: true, gonna: true, fascia: '#8fbf4a', balza: ['#7a5a3a'] },
  tullio: { pelle: '#ecc09a', capelli: '#ece4f4', luce: '#ffffff', veste: '#d8b02c', ombra: '#94721c', gambe: '#3a3a58', cinta: '#3a3a58', scarpe: '#2a2a40', barba: '#ece4f4', cappello: '#d8b02c' },
  nerina: { pelle: '#d8c4b4', capelli: '#5a3a6c', luce: '#9a6cb0', veste: '#7a5a8a', ombra: '#4e365c', gambe: '#4e365c', cinta: '#8fae4a', gonna: true, cappuccio: '#7a5a8a', barba: '#8fae4a' },   // barba: il fazzoletto sulla bocca
  juan:   { pelle: '#c98a5e', capelli: '#2f2024', luce: '#6a4638', veste: '#ece4d4', ombra: '#a89c94', gambe: '#a0522d', cinta: '#d8a83c', scarpe: '#2f2024', baffi: '#2f2024', petto: ['#d8a83c', '#94701c'], fascia: '#3a4a8c', cavallo: ['#a0522d', '#6a3420', '#c97a48', '#2f2024', '#f0e4d0', '#3a4a8c'] },
  mercante:  { pelle: '#d99e74', capelli: '#3a2c2a', luce: '#5a4640', veste: '#6a7f4a', ombra: '#475a30', gambe: '#4a3a30', cinta: '#f0e6cc', baffi: '#3a2c2a', grembiule: '#f0e6cc' },
  anziano:   { pelle: '#dba884', capelli: '#d8d8dc', luce: '#ffffff', veste: '#6a5a7a', ombra: '#473b56', gambe: '#3a3444', cinta: '#a4774a', barba: '#e8e8ec', calvo: true },
  custode:   { pelle: '#c98f6a', capelli: '#e8e4d8', luce: '#ffffff', veste: '#6b4fa3', ombra: '#432f6c', gambe: '#3a3050', cinta: '#c4b4ff', gonna: true, cappuccio: '#7a5fc0' },
  bambina:   { pelle: '#f0c49c', capelli: '#c8742e', luce: '#e89a50', veste: '#e88a9a', ombra: '#b05a70', gambe: '#6a432b', cinta: '#ffffff', piccola: true, codini: true },
  madre:     { pelle: '#edbb92', capelli: '#a85c28', luce: '#cf8444', veste: '#5f7f8c', ombra: '#41596a', gambe: '#41596a', cinta: '#f0e6cc', lunghi: true, gonna: true, grembiule: '#f0e6cc' },
  contadino: { pelle: '#c98a5e', capelli: '#6a4a2e', luce: '#8a6540', veste: '#7a8fb4', ombra: '#52658a', gambe: '#5a4636', cinta: '#5a4636', cappello: '#e0c070' },
  // Chi viene da fuori: colori vivi, che in paese non si vedono
  turista:      { pelle: '#e8b48c', capelli: '#4a3a34', luce: '#6a564c', veste: '#e8c84a', ombra: '#a88a24', gambe: '#c9b48c', cinta: '#d8583f', cappello: '#f4f1e6' },
  viaggiatrice: { pelle: '#a8704a', capelli: '#2c2430', luce: '#4c4054', veste: '#3fa0b0', ombra: '#24707e', gambe: '#24707e', cinta: '#f4a05a', lunghi: true, gonna: true, fascia: '#f4a05a' },
  guida:        { pelle: '#edbb92', capelli: '#c8a05a', luce: '#e8c884', veste: '#d8583f', ombra: '#98372a', gambe: '#3b3a50', cinta: '#ffffff', berretto: '#d8583f' },
  cliente:      { pelle: '#d99e74', capelli: '#8a8d9e', luce: '#b3b8c8', veste: '#7a4a9a', ombra: '#54306e', gambe: '#3a3444', cinta: '#e0b050', baffi: '#8a8d9e', cappello: '#54306e' },
  // Riapre dopo l'Arena
  fabbro:       { pelle: '#8a5a3c', capelli: '#2c2430', luce: '#4c4054', veste: '#c4b49a', ombra: '#94846a', gambe: '#3b3a50', cinta: '#6b4428', barba: '#6e5f66', calvo: true, grembiule: '#6b4428' },
  // Arrivano con la città ricca. liuto e flauto si vedono solo da davanti
  liutaia:      { pelle: '#c98a5e', capelli: '#2c2430', luce: '#54466a', veste: '#7a5fe0', ombra: '#4e3a9a', gambe: '#4e3a9a', cinta: '#ffd27a', lunghi: true, gonna: true, strumento: 'liuto' },
  flautista:    { pelle: '#f0c49c', capelli: '#b8742e', luce: '#dca050', veste: '#3f8a58', ombra: '#285c3a', gambe: '#3b3a50', cinta: '#ffd27a', cappello: '#3f8a58', strumento: 'flauto' },
  // Chi si riporta a casa dalla zona 10. bacchette e tamburo si vedono solo da davanti
  fratello:     { pelle: '#f0c49c', capelli: '#c8742e', luce: '#e89a50', veste: '#5f8ac0', ombra: '#3c5f8c', gambe: '#4a3a30', cinta: '#e0c070' },
  tamburina:    { pelle: '#a8704a', capelli: '#2c2430', luce: '#4c4054', veste: '#c04a4a', ombra: '#84303a', gambe: '#3b3a50', cinta: '#ffd27a', lunghi: true, fascia: '#ffd27a', strumento: 'tamburo' },
  scalzo:       { pelle: '#d8a884', capelli: '#8a8d9e', luce: '#b3b8c8', veste: '#2f6a72', ombra: '#1f4a52', gambe: '#d8a884', cinta: '#ffd27a', scarpe: '#d8a884', barba: '#8a8d9e' },
  // I nani della miniera. elmo: l'elmetto con il lume, che si calca fino agli occhi
  minatrice:    { piccola: true, pelle: '#d99e74', capelli: '#c8602e', luce: '#ee8c50', veste: '#5a7a8c', ombra: '#3a5464', gambe: '#4a3a30', cinta: '#e0b050', lunghi: true, codini: true, grembiule: '#8a6040', elmo: ['#d8a83c', '#94701c', '#fff0a8'] },
  carrettiere:  { piccola: true, pelle: '#c98a5e', capelli: '#3a2c34', luce: '#5c4854', veste: '#8c4a3a', ombra: '#5e2c28', gambe: '#3b3a50', cinta: '#e0b050', barba: '#3a2c34', elmo: ['#c8503c', '#84302a', '#fff0a8'] },
  scavatore:    { piccola: true, pelle: '#e2aa7c', capelli: '#c8a05a', luce: '#e8c884', veste: '#5a7a4a', ombra: '#3a5432', gambe: '#4a3a30', cinta: '#6b4428', barba: '#d8b060', elmo: ['#5a9a5a', '#35623a', '#fff0a8'], strumento: 'piccone' },
  capocava:     { piccola: true, pelle: '#dba884', capelli: '#d8d8dc', luce: '#ffffff', veste: '#4e5a88', ombra: '#333c60', gambe: '#3a3444', cinta: '#a4774a', barba: '#e8e8ec', elmo: ['#6a94b8', '#44647e', '#fff0a8'] },
  // Ha scavato una tomba per ogni boss
  becchino:     { pelle: '#d8c4b4', capelli: '#8a8d9e', luce: '#b3b8c8', veste: '#4a4660', ombra: '#312e44', gambe: '#2c2a3a', cinta: '#a4774a', baffi: '#8a8d9e', cappello: '#38344a', strumento: 'pala' },
  // Abita in fondo al cimitero
  strega:       { pelle: '#cdb89c', capelli: '#c8c4dc', luce: '#f0eeff', veste: '#5d4390', ombra: '#3c2a62', gambe: '#3c2a62', cinta: '#e0b050', lunghi: true, gonna: true, piccola: true, punta: ['#5d4390', '#8566bc', '#e0b050'] },
  // Tiene i registri della gilda
  capogilda:    { pelle: '#8a5a3e', capelli: '#c0c5db', luce: '#f0f2fa', veste: '#2f6a72', ombra: '#1f4a52', gambe: '#33303f', cinta: '#ffd27a', lunghi: true, fascia: '#ffd27a', spalla: ['#ffd27a', '#b8861f', '#fff0a8'] },
  // Propone la sfida per il sesto della gilda: sotto al cappuccio non si vede niente
  passante:     { pelle: '#241f30', capelli: '#241f30', luce: '#241f30', veste: '#4a3a5c', ombra: '#33273f', gambe: '#33273f', cinta: '#ffd45a', occhi: '#ffd45a', gonna: true, cappuccio: '#5a4870' },
  // Gli otto che si comprano dopo il Giardino d'inverno. Ciò che hanno di loro lo disegna ROBA
  carceriere: { pelle: '#c08a68', capelli: '#4c5064', luce: '#6c7288', veste: '#4c5064', ombra: '#2f3244', gambe: '#3a3038', cinta: '#a8502c', scarpe: '#5c4a44', spalla: ['#a8502c', '#6e3020', '#e89058'], elmetto: ['#7c8298', '#4c5064', '#c8cedc', '#b0582e'], mazzo: ['#d8a04c', '#c8cedc'] },
  cerusico:   { pelle: '#8e2c34', capelli: '#7a7480', luce: '#a8a2ae', veste: '#d8d0bc', ombra: '#a89c8c', gambe: '#5c4238', cinta: '#5c4238', gonna: true, becco: ['#e8dcbc', '#a89878', '#c23a3c', '#4a3630'], calotta: ['#8e2c34', '#c85450'], sciarpa: ['#b8343c', '#fbf6e8'], borsello: ['#6e4630', '#452a20'] },
  macellaio:  { pelle: '#d89a78', capelli: '#2c2226', luce: '#5a4648', veste: '#d8c8ac', ombra: '#9c8a74', gambe: '#3c3440', cinta: '#5c1622', scarpe: '#2a2028', calvo: true, grembiule: '#8a2430', mustacchi: '#2c2226', macchia: '#d85a50' },
  cartomante: { pelle: '#b87a58', capelli: '#2a1c2c', luce: '#5c3c58', veste: '#3a2a5c', ombra: '#241a40', gambe: '#241a40', cinta: '#f0b83c', lunghi: true, gonna: true, balza: ['#d8a03c'], turbante: ['#2c44a0', '#1a2868', '#f0b83c', '#ff6a5c'], sciallone: ['#2c44a0', '#1a2868', '#f0b83c', '#ffe08a'] },
  cesira:     { pelle: '#e8b08a', capelli: '#8a4422', luce: '#c87038', veste: '#c8602c', ombra: '#8a3a1c', gambe: '#5a3a30', cinta: '#f4e8d0', scarpe: '#3c2a28', grembiule: '#f0e2c8', guance: '#f0583c', cuffione: ['#f4e8d0', '#b8a48c', '#ffffff'], forno: ['#8a5a4a', '#553430', '#b88468', '#2a1618', '#ff8a2c', '#ffe08a'] },
  linda:      { pelle: '#ecbc98', capelli: '#7a4a30', luce: '#b07848', veste: '#7ea4c0', ombra: '#4c708e', gambe: '#4c708e', cinta: '#4c708e', lunghi: true, gonna: true, grembiule: '#e4ecee', balza: ['#5c86a8'], fazzoletto: ['#e8f0f4', '#94acbc', '#4c84b4'], secchio: ['#a87444', '#7c8ca4', '#b4ecfa'], asse: ['#b8804c', '#c8d4e0', '#7c8ca4'] },
  nilo:       { pelle: '#b88460', capelli: '#5c5450', luce: '#8c827a', veste: '#2f6a5c', ombra: '#1c443c', gambe: '#2a3a3c', cinta: '#c8a468', scarpe: '#4a3a34', barba: '#5c5450', corda: ['#d8b878', '#8c6a3c'], suovest: ['#2f6a5c', '#1c443c', '#7cc4a8'] },
  zeno:       { pelle: '#e4b494', capelli: '#3a2a48', luce: '#7a5c98', veste: '#c0343c', ombra: '#6a2c88', gambe: '#4a2c64', cinta: '#ffc84a', scarpe: '#241c2c', razzi: [['#e8483c', '#ffe08a'], ['#8a4cc8', '#ffffff'], ['#f0a83c', '#e8483c']], cilindrone: ['#3c3048', '#6c5880', '#c0343c', '#ff9a3c'] },
  // Il Caporale quando viene di persona a riscuotere: il mazzo dei cartellini e la bombetta li mette ROBA
  caporale:   { pelle: '#d8a080', capelli: '#2c2228', luce: '#5a4650', veste: '#b08a48', ombra: '#745628', gambe: '#3a3038', cinta: '#745628', scarpe: '#2a2028', gonna: true, calvo: true, spalla: ['#5c3c30', '#3c2620', '#8a6048'], assunti: ['#f6ecd0', '#b03038'], baffo: '#2c2228', bombetta: ['#3a2c34', '#6a5460', '#a83038', '#f6ecd0'] },
  signora:      { pelle: '#edbb92', capelli: '#d8d8dc', luce: '#ffffff', veste: '#c84a7a', ombra: '#8c2e54', gambe: '#8c2e54', cinta: '#ffe08a', lunghi: true, gonna: true, cappello: '#ffe08a' },
  // Insegna le ulti in due nella sala d'armi. secca: spalle strette; crocchia: i capelli raccolti, con lo spillone
  ottavia:      { pelle: '#c08a68', capelli: '#b4b8c4', luce: '#e4e8f0', veste: '#7a3038', ombra: '#4e1e2a', gambe: '#2f2c3c', cinta: '#d8c49a', scarpe: '#1f1c28', petto: ['#a8894e', '#745a30'], secca: true, crocchia: '#d8a83c', strumento: 'legno' },
};
// Ciò che hanno di loro gli otto comprati per ultimi. h: la cima della testa, b: le spalle. prima: va dietro al corpo
// Con un copricapo il viso si restringe: qui torna libero, con gli occhi che si vedono
const visoLibero = (t, { h, fianco, dietro, s }, da = 4) => { if (fianco || dietro) return; t.rett(4, h + da, 8, 8 - da, s.pelle); for (const x of [5, 10]) t.rett(x, h + 5, 1, 3, NERO); };
const ROBA = {
  prima: {
    razzi(t, { b, fianco, dietro }, tre) { if (!dietro) tre.forEach(([c, punta], i) => t.pezzo(NERO, q => { const x = fianco ? 1 + i * 2 : 1 + i * 6, y = b - (fianco ? 2 + i * 2 : 1); if (!fianco && i === 1) return; q.rett(x, y, 2, 6, c); q.rett(x, y - 2, 2, 2, punta); })); },
    forno(t, { b, fianco, dietro }, [c, , luce]) { if (!dietro && !fianco) t.pezzo(NERO, q => { q.rett(1, b - 1, 14, 9, c); q.rett(1, b + 7, 14, 1, luce); }); },
  },
  dopo: {
    elmo(t, { h, fianco, dietro }, [c, ombra, lume]) { t.pezzo(NERO, q => { q.rett(5, h - 2, 6, 2, c); q.rett(3, h, 10, 3, c); q.rett(3, h, 2, 3, ombra); q.rett(2, h + 3, 12, 1, ombra); }); if (!dietro) t.pezzo(NERO, q => q.rett(fianco ? 11 : 6, h, fianco ? 2 : 4, 2, lume)); },
    elmetto(t, dove, [c, ombra, luce, ruggine]) { const { h, fianco, dietro } = dove; t.pezzo(NERO, q => { q.rett(4, h - 2, 8, 2, c); q.rett(3, h - 1, 10, 4, c); q.rett(3, h - 1, 2, 4, ombra); q.rett(6, h - 1, 4, 1, luce); q.rett(2, h + 3, 12, 1, luce); q.rett(9, h, 2, 2, ruggine); if (dietro) q.rett(3, h + 4, 10, 7, ombra); else if (fianco) q.rett(3, h + 4, 5, 7, ombra); else { q.rett(3, h + 4, 1, 7, ombra); q.rett(12, h + 4, 1, 7, ombra); } }); visoLibero(t, dove, 5); if (!fianco && !dietro) t.rett(7, h + 4, 2, 3, c); },
    mazzo(t, { b, fianco, dietro }, [c, chiave]) { if (!dietro) t.pezzo(NERO, q => { const x = fianco ? 6 : 8; q.rett(x, b + 5, 4, 3, c); q.rett(x + 1, b + 6, 2, 1, NERO); q.rett(x, b + 8, 1, 2, chiave); q.rett(x + 3, b + 8, 1, 2, chiave); }); },
    calotta(t, { h }, [c, luce]) { t.pezzo(NERO, q => { q.rett(4, h - 1, 8, 3, c); q.rett(3, h + 1, 10, 2, c); q.rett(6, h - 1, 4, 1, luce); }); },
    becco(t, { h, fianco, dietro }, [c, ombra, lente, cinghia]) {
      if (dietro) return void t.rett(3, h + 5, 10, 1, cinghia);
      if (fianco) return t.pezzo(NERO, q => { q.rett(7, h + 3, 5, 7, c); q.rett(11, h + 6, 3, 3, c); q.rett(13, h + 8, 2, 2, c); q.rett(7, h + 9, 7, 1, ombra); q.rett(9, h + 4, 2, 3, cinghia); q.rett(9, h + 5, 2, 1, lente); });
      t.pezzo(NERO, q => { q.rett(4, h + 3, 8, 7, c); q.rett(4, h + 9, 8, 1, ombra); for (const x of [4, 9]) { q.rett(x, h + 4, 3, 3, cinghia); q.rett(x + 1, h + 5, 1, 1, lente); } });
      t.pezzo(NERO, q => { q.rett(7, h + 7, 2, 6, c); q.rett(7, h + 11, 2, 2, ombra); });
    },
    sciarpa(t, { b, fianco }, [c, d]) { for (let x = fianco ? 5 : 4; x < (fianco ? 11 : 12); x++) t.rett(x, b, 1, 2, (x >> 1) % 2 ? c : d); },
    borsello(t, { b, fianco, dietro }, [c, ombra]) { t.pezzo(NERO, q => { const x = fianco ? 3 : dietro ? 10 : 2; q.rett(x, b + 6, 4, 4, c); q.rett(x, b + 6, 4, 1, ombra); q.rett(x + 1, b + 4, 1, 2, '#d8dee8'); }); },
    mustacchi(t, { h, fianco, dietro }, c) { if (!dietro) t.pezzo(NERO, q => { if (fianco) { q.rett(8, h + 9, 5, 2, c); q.rett(12, h + 8, 2, 1, c); } else { q.rett(4, h + 9, 8, 2, c); q.rett(3, h + 8, 1, 2, c); q.rett(12, h + 8, 1, 2, c); } }); },
    macchia(t, { b, fianco, dietro }, c) { if (!dietro) { t.rett(fianco ? 8 : 6, b + 3, 2, 1, c); t.rett(fianco ? 9 : 9, b + 4, 1, 2, c); } },
    turbante(t, { h, fianco, dietro }, [c, ombra, oro, gemma]) { t.pezzo(NERO, q => { q.rett(4, h - 2, 8, 2, c); q.rett(2, h - 1, 12, 4, c); q.rett(2, h - 1, 3, 4, ombra); q.linea(4, h + 2, 11, h - 2, oro); q.rett(3, h + 3, 10, 1, oro); if (!dietro) q.rett(fianco ? 10 : 7, h, 2, 2, gemma); if (fianco) q.rett(1, h + 3, 3, 4, ombra); }); },
    sciallone(t, { b, fianco, dietro }, [c, ombra, frangia, stella]) { t.pezzo(NERO, q => {
      if (dietro) { q.poligono([[2, b], [13, b], [12, b + 5], [8, b + 10], [7, b + 10], [3, b + 5]], c); q.linea(3, b + 5, 7, b + 10, frangia); q.linea(12, b + 5, 8, b + 10, frangia); for (const [x, y] of [[6, 2], [10, 3], [7, 6]]) q.punto(x, b + y, stella); }
      else if (fianco) { q.rett(4, b, 7, 4, c); q.poligono([[4, b], [7, b], [5, b + 8], [2, b + 8]], ombra); q.rett(2, b + 8, 4, 1, frangia); q.punto(8, b + 2, stella); }
      else { q.rett(2, b, 12, 3, c); q.rett(4, b + 3, 8, 1, c); q.rett(6, b + 4, 4, 1, c); q.rett(2, b + 3, 2, 1, frangia); q.rett(12, b + 3, 2, 1, frangia); q.rett(7, b + 5, 2, 1, frangia); q.punto(4, b + 1, stella); q.punto(11, b + 1, stella); }
    }); },
    assunti(t, { b, fianco, dietro }, [c, timbro]) { if (!dietro) for (const [x, y] of fianco ? [[4, 4], [8, 5]] : [[3, 4], [10, 4], [6, 5]]) { t.pezzo(NERO, q => q.rett(x, b + y, 3, 4, c)); t.rett(x + 1, b + y + 2, 1, 1, timbro); } },
    bombetta(t, { h, fianco, dietro }, [c, luce, nastro, carta]) { t.pezzo(NERO, q => { q.rett(5, h - 1, 6, 1, c); q.rett(4, h, 8, 3, c); q.rett(4, h + 2, 8, 1, nastro); q.rett(2, h + 3, 12, 1, c); q.rett(6, h - 1, 3, 1, luce); if (!dietro) q.rett(fianco ? 9 : 8, h - 1, 3, 4, carta); }); if (!dietro) t.rett(fianco ? 10 : 9, h + 1, 1, 1, nastro); },
    baffo(t, { h, fianco, dietro }, c) { if (dietro) return; const x = fianco ? 9 : 5, l = fianco ? 4 : 6; t.rett(x, h + 8, l, 2, c); t.rett(x + l, h + 7, 1, 2, c); if (!fianco) t.rett(x - 1, h + 7, 1, 2, c); t.rett(x + 1, h + 10, l - 2, 1, '#ffffff'); },
    guance(t, { h, fianco, dietro }, c) { if (!dietro) for (const x of fianco ? [9] : [4, 10]) t.rett(x, h + 8, 2, 1, c); },
    cuffione(t, { h, dietro }, [c, ombra, luce]) { t.pezzo(NERO, q => { q.rett(3, h - 2, 10, 4, c); q.rett(3, h - 2, 3, 4, ombra); q.rett(6, h - 2, 4, 1, luce); q.rett(3, h + 2, 10, 2, luce); if (dietro) q.rett(3, h + 3, 10, 1, ombra); }); },
    forno(t, { b, fianco, dietro }, [c, ombra, luce, buio, brace, viva]) {
      if (!dietro && !fianco) return;
      t.pezzo(NERO, q => { q.rett(fianco ? 2 : 10, b - 4, 2, 4, ombra); q.rett(fianco ? 1 : 9, b - 5, 4, 1, luce); });
      t.pezzo(NERO, q => { const x = fianco ? 1 : 2, l = fianco ? 6 : 12; q.rett(x + 1, b - 1, l - 2, 1, c); q.rett(x, b, l, 8, c); q.rett(x, b + 8, l, 1, luce); q.rett(x + (fianco ? 1 : 3), b + 3, fianco ? 3 : 6, 5, buio); q.rett(x + (fianco ? 1 : 3), b + 6, fianco ? 3 : 6, 2, brace); q.rett(x + (fianco ? 2 : 5), b + 7, 2, 1, viva); });
    },
    fazzoletto(t, dove, [c, ombra, punti]) { const { h, fianco, dietro } = dove; t.pezzo(NERO, q => { q.rett(4, h - 1, 8, 2, c); q.rett(3, h, 10, 4, c); if (dietro) { q.rett(3, h + 3, 10, 4, c); q.rett(6, h + 7, 4, 3, ombra); } else if (fianco) { q.rett(3, h + 3, 3, 5, ombra); q.rett(1, h + 6, 3, 3, c); } else { q.rett(3, h + 3, 1, 5, ombra); q.rett(12, h + 3, 1, 5, ombra); } for (const [x, y] of [[5, 1], [8, 0], [10, 2], [7, 3]]) q.punto(x, h + y, punti); }); visoLibero(t, dove, 5); },
    secchio(t, { b, fianco, dietro }, [c, ferro, acqua]) { t.pezzo(NERO, q => { const x = fianco ? 10 : dietro ? 0 : 11; q.rett(x, b + 6, 5, 5, c); q.rett(x, b + 6, 5, 1, acqua); q.rett(x, b + 8, 5, 1, ferro); }); },
    asse(t, { b, fianco, dietro }, [legno, latta, solco]) { if (dietro) t.pezzo(NERO, q => { q.rett(5, b, 6, 9, legno); q.rett(6, b + 2, 4, 5, latta); for (const y of [3, 5]) q.rett(6, b + y, 4, 1, solco); }); else if (fianco) t.pezzo(NERO, q => { q.rett(2, b, 3, 9, legno); q.rett(3, b + 2, 1, 5, latta); }); },
    corda(t, { b, fianco, dietro }, [c, ombra]) { t.pezzo(NERO, q => { if (fianco) { q.linea(5, b, 10, b + 5, c, 2); q.punto(7, b + 2, ombra); q.punto(9, b + 4, ombra); } else { q.linea(dietro ? 11 : 4, b, dietro ? 4 : 11, b + 6, c, 2); for (const i of [1, 3, 5]) q.punto((dietro ? 11 : 4) + (dietro ? -i : i), b + i, ombra); } }); },
    suovest(t, dove, [c, ombra, luce]) { const { h, fianco, dietro } = dove; t.pezzo(NERO, q => { q.rett(5, h - 3, 6, 2, c); q.rett(4, h - 1, 8, 3, c); q.rett(4, h - 2, 2, 4, ombra); q.rett(7, h - 3, 3, 1, luce); if (fianco) { q.rett(3, h + 2, 12, 1, luce); q.rett(1, h + 3, 5, 2, c); q.rett(0, h + 5, 4, 3, c); } else { q.rett(1, h + 2, 14, 2, c); q.rett(1, h + 2, 14, 1, luce); if (dietro) { q.rett(2, h + 4, 12, 4, c); q.rett(3, h + 8, 10, 1, ombra); } } }); visoLibero(t, dove, 5); },
    razzi(t, { b, dietro }, tre) { if (dietro) tre.forEach(([c, punta], i) => t.pezzo(NERO, q => { q.rett(4 + i * 3, b, 2, 7, c); q.rett(4 + i * 3, b - 2, 2, 2, punta); })); },
    cilindrone(t, dove, [c, luce, nastro, brace]) { const { h } = dove; t.pezzo(NERO, q => { q.rett(4, h - 5, 8, 7, c); q.punto(6, h - 5, null); q.punto(9, h - 5, null); q.rett(9, h - 3, 1, 3, luce); q.rett(4, h, 8, 2, nastro); q.rett(1, h + 2, 14, 2, c); q.rett(2, h + 2, 12, 1, luce); for (const x of [5, 7, 10]) q.punto(x, h - 4, brace); }); visoLibero(t, dove, 5); },
  },
};
function passante(s, lato, passo) {
  const t = new Tela(16, 24), giu = (passo ? 1 : 0) + (s.piccola ? 4 : 0), alto = s.piccola ? 5 : 7, y0 = 2 + giu, b = y0 + 11, fine = 23;
  const fianco = lato === 2, dietro = lato === 1;
  const roba = quando => { for (const k in ROBA[quando]) if (s[k]) ROBA[quando][k](t, { h: y0, b, fianco, dietro, s }, s[k]); };
  roba('prima');
  t.pezzo(NERO, q => {                        // gambe
    const scarpe = s.scarpe || '#3a2a24';
    if (s.gonna) { q.poligono(fianco ? [[5, b + 4], [10, b + 4], [11 + (passo ? 1 : 0), fine], [4, fine]] : [[4, b + 4], [11, b + 4], [12, fine], [3, fine]], s.veste); q.rett(passo === 1 ? 5 : passo === 2 ? 9 : 5, fine - 1, 2, 1, scarpe); return; }
    if (fianco) for (const x of passo ? [4, 9] : [6]) { q.rett(x, b + alto - 2, passo ? 3 : 4, 4, s.gambe); q.rett(x, fine - 2, passo ? 3 : 5, 2, scarpe); }
    else for (const [x, su] of [[4, passo === 1], [9, passo === 2]]) { q.rett(x, b + alto - 2, 3, fine - (b + alto - 2) - (su ? 2 : 0), s.gambe); q.rett(x, fine - 2 - (su ? 2 : 0), 3, 2, scarpe); }
  });
  t.pezzo(NERO, q => {                        // busto e braccia
    if (fianco) { q.rett(5, b, 6, alto, s.veste); q.rett(5, b, 2, alto, s.ombra); }
    else { q.rett(4, b, 8, alto, s.veste); q.rett(4, b, 2, alto, s.ombra); if (s.grembiule && !dietro) q.rett(5, b + 1, 6, alto - 1, s.grembiule); }
    q.rett(fianco ? 5 : 4, b + alto - 2, fianco ? 6 : 8, 1, s.cinta);
  });
  t.pezzo(NERO, q => {
    if (fianco) { const x = passo === 1 ? 9 : passo === 2 ? 5 : 7; q.rett(x, b + 1, 2, alto - 3, s.ombra); q.rett(x, b + alto - 2, 2, 1, s.pelle); }
    else for (const [x, su] of [[2, passo === 2], [12, passo === 1]]) { q.rett(x, b + 1 - (su ? 1 : 0), 2, alto - 3, s.ombra); q.rett(x, b + alto - 2 - (su ? 1 : 0), 2, 1, s.pelle); }
  });
  if (s.petto && !dietro) { t.rett(fianco ? 7 : 5, b, fianco ? 3 : 6, 4, s.petto[0]); t.rett(fianco ? 7 : 5, b + 3, fianco ? 3 : 6, 1, s.petto[1]); }
  if (s.stola && !dietro) t.rett(fianco ? 8 : 7, b + 1, 2, 9, s.stola[0]);
  if (s.gemma && !dietro) t.rett(fianco ? 8 : 7, b + 1, 2, 2, s.gemma);
  if (s.balza) t.rett(4, fine - 2, 8, 2, s.balza[0]);
  if (s.risacca && s.gonna) for (const x of [4, 7, 10]) t.rett(x, fine - 3, 2, 1, s.risacca[1]);
  if (s.vera) t.pezzo(NERO, q => { const [c, ombra, luce, muschio] = s.vera, x = fianco ? 4 : 3, l = fianco ? 8 : 10; q.rett(x, b + 4, l, 4, c); q.rett(x, b + 4, l, 1, luce); q.rett(x, b + 6, l, 1, ombra); q.rett(x + 3, b + 5, 1, 1, ombra); q.rett(x + 6, b + 5, 1, 1, ombra); q.rett(x, b + 4, 2, 1, muschio); q.rett(x + l - 2, b + 4, 2, 2, muschio); });   // il bordo del pozzo, attorno alla vita
  if (s.mantello) {                           // da davanti se ne vedono i lembi, da dietro copre la schiena
    const [c, ombra, bordo, lungo] = s.mantello, a = Math.round(11 * lungo);
    if (dietro) t.pezzo(NERO, q => { q.rett(3, b, 10, a, c); q.rett(3, b, 2, a, ombra); q.rett(3, b + a - 1, 10, 1, bordo); });
    else if (fianco) t.pezzo(NERO, q => { q.poligono([[4, b], [6, b], [5, b + a], [2, b + a]], c); q.rett(2, b + a - 1, 3, 1, bordo); });
    if (s.risacca && (dietro || fianco)) for (const x of dietro ? [3, 6, 9, 11] : [2, 4]) { t.rett(x, b + a - 1, 2, 1, s.risacca[1]); t.rett(x, b + a, 2, 1, s.risacca[0]); }
    t.rett(fianco ? 5 : 4, b, fianco ? 6 : 8, 1, bordo);
  }
  if (s.spalla) for (const x of fianco ? [7] : [2, 12]) { t.rett(x, b, 2, 2, s.spalla[0]); t.rett(x, b, 2, 1, s.spalla[2]); }
  const h = y0;
  if (s.lunghi && !fianco) t.pezzo(NERO, q => { if (!dietro) { q.rett(2, h + 4, 2, 9, s.capelli); q.rett(12, h + 4, 2, 9, s.capelli); } });
  t.pezzo(NERO, q => {                        // testa
    q.rett(3, h + 1, 10, 10, s.pelle); q.rett(4, h, 8, 12, s.pelle);
    const C = s.capelli;
    if (dietro) { q.rett(3, h + 1, 10, s.calvo ? 10 : s.statua ? 4 : 9, C); q.rett(4, h, 8, s.statua ? 7 : 10, C); q.rett(5, h + 1, 5, 1, s.luce); if (s.calvo) q.rett(4, h, 8, 5, s.pelle); if (s.lunghi) { q.rett(3, h + 8, 10, 6, C); q.rett(5, h + 9, 1, 4, s.luce); } }
    else if (fianco) {
      if (!s.calvo) { q.rett(4, h, 8, 4, C); q.rett(3, h + 1, 5, 8, C); q.rett(5, h + 1, 5, 1, s.luce); } else q.rett(3, h + 5, 3, 4, C);
      if (s.lunghi) q.rett(2, h + 5, 4, 9, C);
      q.rett(10, h + 5, 1, 3, s.occhi || NERO); q.rett(7, h + 6, 1, 2, s.calvo ? s.pelle : C);
    } else {
      if (!s.calvo) { q.rett(4, h, 8, 4, C); q.rett(3, h + 1, 10, 3, C); q.rett(3, h + 3, 2, 4, C); q.rett(11, h + 3, 2, 4, C); q.rett(5, h + 1, 5, 1, s.luce); } else { q.rett(3, h + 5, 1, 4, C); q.rett(12, h + 5, 1, 4, C); }
      for (const x of s.statua ? [5, 9] : [5, 10]) q.rett(x, h + 5, s.statua ? 2 : 1, 3, s.occhi || NERO);
      if (s.statua) { q.rett(4, h + 4, 8, 1, s.ombra); q.rett(6, h + 10, 4, 1, s.ombra); }
      else { q.punto(4, h + 8, '#e08a70'); q.punto(11, h + 8, '#e08a70'); }
    }
    if (s.fascia) q.rett(3, h + 3, 10, 1, s.fascia);
    if (!dietro && s.barba) fianco ? q.rett(6, h + 8, 6, 5, s.barba) : (q.rett(4, h + 8, 8, 4, s.barba), q.rett(5, h + 12, 6, 2, s.barba));
    if (!dietro && s.baffi) q.rett(fianco ? 8 : 5, h + 8, fianco ? 4 : 6, 1, s.baffi);
  });
  if (s.codini) t.pezzo(NERO, q => { if (fianco) q.rett(1, h + 4, 3, 5, s.capelli); else { q.rett(1, h + 3, 2, 5, s.capelli); q.rett(13, h + 3, 2, 5, s.capelli); } });
  if (s.cappello) t.pezzo(NERO, q => { q.rett(4, h - 2, 8, 4, s.cappello); q.rett(1, h + 2, 14, 2, s.cappello); q.rett(4, h + 1, 8, 1, '#b8553a'); });
  if (s.punta) t.pezzo(NERO, q => { const [c, luce, fascia] = s.punta; q.rett(5, h - 2, 6, 4, c); q.rett(6, h - 4, 4, 2, c); q.rett(fianco ? 5 : 8, h - 5, 3, 2, c); q.rett(5, h - 1, 1, 2, luce); q.rett(0, h + 2, 16, 2, c); q.rett(1, h + 2, 5, 1, luce); q.rett(4, h + 1, 8, 1, fascia); });
  if (s.cappuccio) t.pezzo(NERO, q => { q.rett(4, h - 1, 8, 3, s.cappuccio); q.rett(2, h + 1, fianco ? 5 : 2, 10, s.cappuccio); if (!fianco) q.rett(12, h + 1, 2, 10, s.cappuccio); if (dietro) q.rett(3, h, 10, 11, s.cappuccio); });
  if (s.velo) t.pezzo(NERO, q => {
    const [c, ombra, luce, orlo] = s.velo;
    q.rett(4, h - 1, 8, 3, c); q.rett(5, h - 1, 5, 1, luce);
    if (dietro) { q.rett(3, h, 10, 15, c); q.rett(2, h + 6, 12, 9, c); q.rett(2, h + 6, 2, 9, ombra); q.rett(6, h + 2, 1, 11, luce); q.rett(2, h + 15, 12, 1, orlo); }
    else if (fianco) { q.rett(2, h + 1, 5, 7, c); q.rett(1, h + 7, 5, 8, c); q.rett(1, h + 7, 1, 8, ombra); q.rett(6, h + 2, 1, 6, orlo); q.rett(1, h + 15, 5, 1, orlo); }
    else { for (const x of [2, 12]) { q.rett(x, h + 1, 2, 13, c); q.rett(x, h + 13, 2, 1, orlo); } q.rett(4, h + 2, 8, 1, orlo); }
  });
  if (s.velo && !fianco && !dietro) { t.rett(4, h + 5, 8, 4, s.pelle); for (const x of [6, 9]) { t.rett(x, h + 5, 1, 3, NERO); t.rett(x, h + 8, 1, 2, s.ombra); } }   // il velo stringe il viso: gli occhi si avvicinano, con il trucco colato
  if (s.fiore) t.rett(fianco ? 4 : dietro ? 10 : 3, h, 3, 3, s.fiore);
  if (s.strumento === 'liuto' && !dietro) t.pezzo(NERO, q => { q.ellisse(7, b + 4, 3, 2, '#c98f4a'); q.rett(10, b + 1, 4, 1, '#7a5638'); });
  if (s.strumento === 'flauto' && !dietro) t.pezzo(NERO, q => q.rett(fianco ? 11 : 8, h + 9, fianco ? 4 : 7, 1, '#e8dcc0'));
  if (s.strumento === 'tamburo' && !dietro) t.pezzo(NERO, q => { q.rett(5, b + 2, 7, 5, '#a83a30'); q.rett(5, b + 1, 7, 2, '#f0e6cc'); q.rett(5, b + 6, 7, 1, '#ffd27a'); });
  if (s.strumento === 'pala') t.pezzo(NERO, q => { const x = fianco ? 12 : dietro ? 1 : 13; q.rett(x, h + 6, 1, 13, '#a4774a'); q.rett(x - 1, h + 18, 3, 4, '#b4bbcb'); });
  if (s.strumento === 'piccone') t.pezzo(NERO, q => { const x = dietro ? 1 : 13; q.rett(x, h + 5, 1, 13, '#c98f62'); q.rett(x - 2, h + 4, 5, 1, '#b4bbcb'); q.punto(x - 2, h + 5, '#b4bbcb'); q.punto(x + 2, h + 5, '#b4bbcb'); });
  if (s.crocchia) t.pezzo(NERO, q => { const x = fianco ? 2 : 6; q.rett(x, h - 2, 4, 3, s.capelli); q.rett(x + 1, h - 2, 2, 1, s.luce); q.rett(x - 2, h - 1, 2, 1, s.crocchia); q.rett(x + 4, h - 1, 1, 1, s.crocchia); });
  if (s.secca) { for (const x of fianco ? [8] : [4, 11]) t.rett(x, h + 7, 1, 2, '#9a6a50'); if (!dietro && !fianco) t.rett(7, h + 9, 2, 1, '#8a4a40'); }   // guance scavate, bocca stretta
  if (s.strumento === 'legno') t.pezzo(NERO, q => { const x = fianco || !dietro ? 13 : 1; q.rett(x, h + 5, 2, 10, '#c9a06c'); q.rett(x, h + 5, 1, 10, '#e4c490'); q.rett(x - 1, h + 14, 4, 1, '#7a5638'); q.rett(x, h + 15, 2, 3, '#7a5638'); });   // la spada da allenamento
  if (s.berretto) t.pezzo(NERO, q => { q.rett(4, h - 1, 8, 4, s.berretto); q.rett(5, h - 1, 5, 1, '#ff9a80'); if (!dietro) q.rett(fianco ? 9 : 3, h + 3, fianco ? 6 : 10, 1, '#ffffff'); });
  roba('dopo');
  return t;
}
/* Chi ha quattro zampe: caselle di 32x28. Sopra è uno come gli altri, tagliato alla vita, e sotto c'è il cavallo */
function conQuattroZampe(s, lato, passo) {
  const [P, O, L, C, B, drappo] = s.cavallo, foglio = new Tela(32, 32), t = new Tela(32, 28), fianco = lato === 2, dietro = lato === 1, giu = passo ? 1 : 0, busto = new Tela(32, 32);
  const zampa = (x, y, su, c) => t.pezzo(NERO, q => { q.rett(x, y, 3, 27 - y - su, c); q.rett(x, 24 - su, 3, 1, B); q.rett(x, 25 - su, 3, 2, C); });
  const sopra = passante({ ...s, gambe: P, scarpe: P }, lato, 0), alza = 1 - giu, dx = fianco ? 13 : 8;
  for (let y = 0; y < 17; y++) for (let x = 0; x < 16; x++) { const c = sopra.leggi(x, y); if (c) busto.punto(x + dx, y - alza + 1, c); }
  if (fianco) {
    t.pezzo(NERO, q => { q.poligono([[5, 14 + giu], [2, 16 + giu], [2, 22 + giu], [4, 22 + giu], [6, 17 + giu]], C); });
    zampa(passo === 1 ? 10 : 8, 19, 0, O); zampa(passo === 1 ? 20 : 22, 19, passo === 2 ? 1 : 0, O);
    t.pezzo(NERO, q => { q.rett(5, 14 + giu, 20, 7, P); q.rett(6, 13 + giu, 18, 9, P); q.rett(6, 14 + giu, 5, 1, L); q.rett(7, 21 + giu, 15, 1, O); q.rett(11, 13 + giu, 6, 8, drappo); q.rett(11, 20 + giu, 6, 1, s.cinta); });
    zampa(passo === 1 ? 5 : passo === 2 ? 9 : 6, 19, passo === 2 ? 1 : 0, P); zampa(passo === 1 ? 24 : passo === 2 ? 20 : 22, 19, passo === 1 ? 1 : 0, P);
  } else if (dietro) {
    for (const [x, su] of [[10, passo === 1], [19, passo === 2]]) zampa(x, 20, su ? 2 : 0, P);
  } else {
    for (const [x, su] of [[11, passo === 1], [18, passo === 2]]) zampa(x, 20, su ? 2 : 0, P);
    t.pezzo(NERO, q => { q.rett(9, 15 + giu, 14, 6, drappo); q.rett(9, 20 + giu, 14, 1, s.cinta); });
    t.pezzo(NERO, q => { q.rett(11, 14 + giu, 10, 9, P); q.rett(12, 15 + giu, 3, 5, L); q.rett(11, 22 + giu, 10, 1, O); });
  }
  foglio.incolla(t, 0, 4); foglio.incolla(busto);
  if (dietro) {                               // la groppa sta davanti alla schiena
    foglio.pezzo(NERO, q => { q.rett(9, 19 + giu, 14, 8, P); q.rett(10, 18 + giu, 12, 10, P); q.rett(10, 18 + giu, 12, 2, drappo); q.rett(10, 20 + giu, 12, 1, s.cinta); q.rett(11, 22 + giu, 3, 2, L); });
    foglio.pezzo(NERO, q => { q.rett(14, 21 + giu, 4, 7, C); q.rett(15, 28 + giu, 2, 1, C); });
  }
  return foglio;
}
function foglioPassi(s) {
  const [l, a, disegna] = s.cavallo ? [32, 32, conQuattroZampe] : [16, 24, passante], foglio = new Tela(l * 3, a * 3);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) foglio.incolla(disegna(s, r, c), c * l, r * a);
  return foglio;
}
for (const [nome, s] of Object.entries(GENTE)) salva(`passo-${nome}`, foglioPassi(s));

// Gli stessi con l'armatura addosso: di vestiti.js si vede solo ciò che sta in pochi pixel
for (const [id, { passi }] of Object.entries(ASPETTO.gear)) for (const [pezzo, fogli] of Object.entries(passi)) fogli.forEach((foglio, livello) => {
  const nome = path.basename(ASPETTO.borgo.passi[id], '.png').slice(6), base = GENTE[nome], v = VESTITI[nome][pezzo][livello], cotta = v.veste && { veste: v.veste, ombra: v.vesteOmbra };
  salva(foglio.replace(/^segnaposto\/|\.png$/g, ''), foglioPassi({ ...base, ...cotta, spalla: v.spalla, petto: v.petto, gemma: v.gemma || v.grata || v.orologio?.[0] || v.medaglia?.[0], vera: v.vera, risacca: v.risacca, balza: v.balza, stola: v.stola,
    ...(v.grembiule && { grembiule: v.grembiule[0] }), ...(v.cinta && { cinta: v.cinta }), ...(v.velo && { velo: v.velo }), ...(v.crisantemo && { fiore: v.crisantemo[0] }), ...(v.gonna && { gambe: v.gonna }), ...(v.pelle && { pelle: v.pelle }),
    mantello: v.manto && [v.manto, v.mantoOmbra, v.bordoManto, v.mantoLungo || 1], ...(!v.manto && v.bordoManto && { mantello: [base.ombra, base.gambe, v.bordoManto, 1] }) }));
});

// La fontana con John e Jane di pietra. Poi, una mattina, senza teste: quelle non si trovano
function fontana(teste) { const t = new Tela(40, 56); OGGETTI.fontana(t, 4, 56, teste); return t; }
salva('fontana-coppia', fontana(true));
salva('fontana-senza-teste', fontana(false));

// La sala d'armi: un cortile di terra battuta con la tettoia, l'insegna delle due lame, le armi appese, i manichini e il cartello. In mezzo, davanti, sta Ottavia.
// Tre caselle per due: la base è la riga davanti
function salaArmi() {
  const t = new Tela(56, 72), x = 4, y = 71, r = y - 16, L = '#7a5638', LL = '#a4774a', P = '#c8a860', PO = '#94783c', PL = '#e4cc8c';
  for (let j = 0; j < 31; j++) { const s = [3, 2, 2, 1][Math.min(j, 30 - j, 3)] + (j * 5) % 2, d = (j * 7) % 3; t.rett(x + s, y - j, 48 - s - d, 1, TERRA); }
  for (let i = 0; i < 22; i++) t.rett(x + 4 + (i * 17) % 38, y - 2 - (i * 11) % 26, 2 + i % 2, 1, i % 2 ? TERRA_SCURA : TERRA_CHIARA);
  for (const [dx, dy] of [[17, 4], [27, 6], [19, 1]]) t.rett(x + dx, y - dy, 5, 1, TERRA_SCURA);          // dove si piantano i piedi, sempre negli stessi due punti
  t.pezzo(NERO, q => { q.rett(x + 3, r - 35, 42, 24, '#4c3c42'); for (const dy of [29, 22, 15]) q.rett(x + 3, r - dy, 42, 1, '#3a2c36'); });   // il fondo della tettoia
  t.pezzo(NERO, q => { for (let i = 0; i < 7; i++) q.rett(x + 4 + i * 6, r - 13 - i % 2, 5, 13 + i % 2, i % 3 ? '#8a6446' : '#7a5638'); q.rett(x + 4, r - 9, 41, 2, '#5f442e'); });   // la palizzata
  for (const dx of [1, 44]) t.pezzo(NERO, q => { q.rett(x + dx, r - 36, 3, 36, L); q.rett(x + dx, r - 36, 1, 36, LL); });
  // Il tetto di paglia
  t.pezzo(NERO, q => {
    q.poligono([[x + 4, r - 47], [x + 43, r - 47], [x + 50, r - 35], [x - 3, r - 35]], P);
    for (let i = 0; i < 53; i += 3) { q.rett(x - 2 + i, r - 38 + i % 2, 1, 3, PO); if (i > 7 && i < 45) q.rett(x - 2 + i, r - 44 + i % 2, 1, 3, PO); }
    q.rett(x + 5, r - 47, 38, 1, PL);
  });
  // La rastrelliera: due spade appese a testa in giù
  for (const [dx, h] of [[7, 13], [12, 11]]) t.pezzo(NERO, q => { q.rett(x + dx, r - 33, 2, 3, '#a4774a'); q.rett(x + dx - 1, r - 30, 4, 1, '#e0b050'); q.rett(x + dx, r - 29, 2, h, '#b4bbcb'); q.rett(x + dx, r - 29, 1, h, '#f0f2fa'); });
  // L'insegna: due lame incrociate
  t.pezzo(NERO, q => { q.rett(x + 17, r - 34, 14, 15, '#3c4a6c'); q.rett(x + 17, r - 34, 14, 1, '#6a7ca8'); q.rett(x + 19, r - 19, 10, 2, '#3c4a6c'); });
  t.linea(x + 19, r - 32, x + 27, r - 22, '#f0f2fa'); t.linea(x + 28, r - 32, x + 20, r - 22, '#f0f2fa');
  for (const [dx, dy] of [[19, 22], [18, 24], [27, 22], [29, 24], [21, 21], [27, 21]]) t.rett(x + dx, r - dy, 1, 1, '#ffd27a');
  const manichino = (X, Y) => {
    t.pezzo(NERO, q => { q.rett(X + 7, Y - 9, 2, 9, L); q.rett(X + 4, Y - 2, 8, 2, L); });
    t.pezzo(NERO, q => { q.rett(X + 1, Y - 19, 14, 3, LL); q.rett(X, Y - 20, 2, 5, P); q.rett(X + 14, Y - 20, 2, 5, P); });
    t.pezzo(NERO, q => { q.rett(X + 4, Y - 20, 8, 12, P); q.rett(X + 4, Y - 20, 2, 12, PO); q.rett(X + 4, Y - 10, 8, 1, '#5f442e'); q.rett(X + 5, Y - 27, 6, 7, '#d8c4a0'); q.rett(X + 5, Y - 27, 6, 1, '#f0e6cc'); q.rett(X + 5, Y - 21, 6, 1, '#5f442e'); });
    t.rett(X + 6, Y - 25, 1, 1, NERO); t.rett(X + 9, Y - 25, 1, 1, NERO); t.rett(X + 6, Y - 23, 4, 1, '#8a4a40');
    t.linea(X + 6, Y - 18, X + 8, Y - 15, '#c0392b'); t.linea(X + 11, Y - 15, X + 9, Y - 12, '#c0392b');   // due colpi, uno per parte
  };
  manichino(x + 31, r); manichino(x, y);
  OGGETTI.cartello(t, x + 32, y + 1);
  return t;
}
salva('sede-armi', salaArmi());

/* --- Il becchino scomparso: gli indizi nel cimitero --------------------- */
// Prendono la tinta spenta delle mappe, qualunque sia il loro nome
const salvaIndizio = (nome, t) => salva(nome, tintaDi(nome) ? t : incupisci('mappa-', t));
const SUOLO = '#6a4e40', SUOLO_CHIARO = '#8a6a54', SUOLO_SCURO = '#46322c', SANGUE = '#b01c28', SANGUE_SCURO = '#6e101c', MARMO = '#f4f4fa';
const LAMA = '#b4bbcb', LAMA_CHIARA = '#e2e6f0', MANICO = '#a4774a', MANICO_CHIARO = '#c98f62', CAPPELLO = '#4a4458', NASTRO = '#7a6a86';
salva('fossa-senza-vanga', fossaAperta(false));

// Due tacchi trascinati da sinistra a destra. I bordi combaciano: più solchi in fila fanno una scia sola
function solchi() {
  const t = new Tela(32, 16), onda = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, -1, -1, -1, -1, -1, -1, -1, 0, 0, 0, 0, 0, 0];
  for (const [y, sposta] of [[4, 0], [11, 5]]) for (let x = 0; x < 32; x++) {
    const b = y + onda[(x + sposta) % 32], k = (x + sposta) % 32;
    t.rett(x, b - 1, 1, 4, SUOLO); t.rett(x, b, 1, 2, SUOLO_SCURO);
    if ((k > 2 && k < 9) || (k > 17 && k < 22)) t.punto(x, b - 2, SUOLO_CHIARO);   // la terra spinta sul bordo
    if ((k > 10 && k < 16) || (k > 25 && k < 30)) t.punto(x, b + 3, SUOLO);
  }
  for (const [x, y, l] of [[1, 8, 2], [19, 8, 2], [13, 1, 2], [27, 1, 2]]) { t.rett(x, y, l, 1, SUOLO); t.punto(x, y - 1, SUOLO_CHIARO); }   // zolle
  for (const [x, y, l, a] of [[7, 7, 3, 2], [11, 8, 1, 1], [24, 7, 4, 2], [29, 8, 1, 1], [14, 12, 3, 1], [17, 4, 2, 1]]) t.rett(x, y, l, a, SANGUE);
  t.rett(8, 8, 2, 1, SANGUE_SCURO); t.rett(25, 8, 3, 1, SANGUE_SCURO);
  return t;
}

// Il registro delle sepolture, lasciato aperto con la candela ancora accesa
function registro() {
  const t = new Tela(24, 32);
  t.pezzo(NERO, q => { q.rett(1, 16, 22, 15, '#7a5638'); q.rett(1, 16, 22, 7, '#b48c5e'); q.rett(1, 16, 22, 1, '#d8b484'); });
  t.rett(1, 23, 22, 1, NERO); t.rett(1, 27, 22, 1, '#5a3f2e'); for (const x of [1, 20]) { t.rett(x, 24, 3, 7, '#b48c5e'); t.rett(x + 1, 25, 1, 1, '#5a3f2e'); t.rett(x + 1, 29, 1, 1, '#5a3f2e'); }
  t.pezzo(NERO, q => { q.rett(2, 10, 15, 11, SANGUE_SCURO); q.rett(3, 9, 6, 11, '#f0e6cc'); q.rett(10, 9, 6, 11, '#f0e6cc'); q.rett(9, 10, 1, 11, '#a8987c'); });
  for (const [x, larghe] of [[4, [4, 3, 4, 4]], [11, [4, 4, 2, 0]]]) larghe.forEach((l, k) => t.rett(x, 11 + k * 2, l, 1, '#5a4a48'));
  t.pezzo(NERO, q => { q.rett(18, 19, 5, 1, '#8a8fa8'); q.rett(19, 13, 3, 6, '#f0e6cc'); });
  t.rett(21, 14, 1, 5, '#c8b894'); t.rett(19, 13, 1, 3, '#ffffff');
  t.pezzo(NERO, q => { q.rett(19, 9, 3, 3, '#ff9a3c'); q.rett(20, 7, 1, 2, '#ff9a3c'); }); t.rett(20, 10, 1, 2, '#fff6c8');
  return t;
}

// La vanga del becchino, piantata: sangue sulla lama e polvere di marmo attorno
function vangaPiantata() {
  const t = new Tela(24, 48);
  for (const [x, y, l] of [[2, 41, 6], [1, 42, 4], [0, 43, 7], [2, 44, 10], [5, 45, 13], [4, 46, 4], [11, 46, 5], [17, 42, 5], [17, 43, 7], [15, 44, 7], [1, 39, 2], [21, 40, 2], [20, 46, 2], [1, 46, 1], [19, 38, 1]]) t.rett(x, y, l, 1, MARMO);
  t.pezzo(NERO, q => { q.rett(7, 1, 10, 3, MANICO_CHIARO); q.rett(10, 4, 3, 24, MANICO); q.rett(10, 4, 1, 24, MANICO_CHIARO); });
  t.pezzo(NERO, q => { q.rett(5, 27, 13, 14, LAMA); q.rett(5, 27, 2, 14, LAMA_CHIARA); q.rett(16, 27, 2, 14, '#7f869c'); q.rett(10, 23, 3, 5, '#7f869c'); });
  for (const [x, y, a] of [[5, 31, 5], [6, 30, 8], [7, 30, 5], [8, 29, 5], [9, 29, 9], [10, 29, 11], [11, 30, 5], [12, 30, 4], [13, 31, 7], [14, 31, 3], [16, 30, 2], [15, 37, 2], [7, 38, 1]]) t.rett(x, y, 1, a, SANGUE);   // uno schizzo che cola
  t.rett(8, 31, 4, 2, SANGUE_SCURO); t.rett(10, 33, 1, 6, SANGUE_SCURO);
  t.pezzo(NERO, q => { q.ellisse(11.5, 42, 8, 2, SUOLO); });
  t.rett(5, 41, 4, 1, SUOLO_CHIARO); t.rett(13, 41, 3, 1, SUOLO_CHIARO); t.rett(8, 43, 7, 1, SUOLO_SCURO);
  for (const [x, y, l] of [[6, 42, 2], [11, 42, 2], [16, 42, 2]]) t.rett(x, y, l, 1, MARMO);
  return t;
}

// Assi storte e due chiodi: la freccia manda su per il viale
function cartelloFreccia() {
  const t = new Tela(24, 32);
  t.pezzo(NERO, q => { q.rett(10, 2, 4, 29, '#7a5638'); q.rett(10, 2, 1, 29, '#9a7048'); });
  t.pezzo(NERO, q => { q.poligono([[1, 7], [21, 4], [22, 21], [3, 23]], '#b48c5e'); q.linea(1, 7, 21, 4, '#d8b484'); });
  for (const [x, y] of [[4, 11], [4, 14], [5, 17]]) { t.rett(x, y, 3, 1, '#5a3f2e'); t.rett(x + 3, y - 1, x === 5 ? 1 : 3, 1, '#5a3f2e'); }
  const F = '#3a1c1c'; t.rett(15, 8, 1, 1, F); t.rett(14, 9, 3, 1, F); t.rett(13, 10, 5, 1, F); t.rett(12, 11, 7, 1, F); t.rett(14, 12, 3, 7, F);
  for (const [x, y] of [[10, 8], [12, 19]]) { t.rett(x, y, 2, 2, LAMA); t.punto(x + 1, y + 1, NERO); }
  t.pezzo(NERO, q => { q.rett(8, 29, 8, 2, SUOLO); }); t.rett(9, 29, 3, 1, SUOLO_CHIARO);
  return t;
}

// Un piede, un blocco di pietra, una scarpa. Vanno tutti in su, e in cima si fermano
function impronte() {
  const t = new Tela(48, 32), tav = { x: SUOLO_SCURO, o: SUOLO, l: SUOLO_CHIARO };
  const piede = ['.xx.x.x.', '.xx.x.xx', '......xx', '.xxxxx..', 'oxxxxxx.', 'oxxxxxx.', '.oxxxxx.', '.oxxxx..', '..oxxx..', '..xxxx..', '.oxxxx..', '.oxxxx..', '..llll..'];
  const blocco = ['xxxxxxxx', 'xxxxxxxx', 'xxooxxxx', 'xxxxxxxx', 'xxxxxoxx', 'xxxxxxxx', 'llllllll'];
  const scarpa = ['..xxx.', '.xxxxx', 'xxxxxx', 'xoooox', 'xxxxxx', 'xoooox', '.xxxxx', '......', '.xxxx.', '.xxxx.', '.xxxx.', '.llll.'];
  const specchia = r => r.map(q => [...q].reverse().join(''));
  t.scritta(0, 18, specchia(piede), tav); t.scritta(8, 2, piede, tav);
  t.scritta(17, 24, blocco, tav); t.scritta(24, 13, blocco, tav); t.scritta(17, 2, blocco, tav);
  t.scritta(34, 18, scarpa, tav); t.scritta(34, 2, scarpa, tav); t.scritta(41, 2, scarpa, tav);
  for (const [x, y, a, b] of [[2, 11, 5, 6], [4, 13, 7, 8], [11, 29, 14, 24], [13, 30, 15, 26], [27, 8, 31, 3], [29, 9, 32, 5], [28, 29, 31, 24], [42, 28, 45, 20], [44, 29, 47, 21]]) t.linea(x, y, a, b, SUOLO);   // terra graffiata
  return t;
}

// Davanti alle due lapidi piccole, larghe quanto loro
function fossePiccole() {
  const t = new Tela(16, 16);
  for (const x of [0, 9]) {
    t.rett(x + 1, 0, 5, 11, SUOLO); t.rett(x, 1, 7, 9, SUOLO); t.rett(x + 1, 0, 5, 1, SUOLO_CHIARO); t.rett(x, 1, 1, 7, SUOLO_CHIARO);
    t.rett(x + 1, 1, 5, 9, '#0a0b16'); t.rett(x + 1, 1, 5, 2, SUOLO_SCURO);
  }
  t.pezzo(NERO, q => { q.rett(4, 13, 8, 2, SUOLO); q.rett(6, 11, 4, 2, SUOLO); q.rett(5, 12, 6, 1, SUOLO); }); t.rett(6, 11, 2, 1, SUOLO_CHIARO); t.rett(5, 12, 2, 1, SUOLO_CHIARO); t.rett(8, 14, 3, 1, SUOLO_SCURO);
  return t;
}

// Per chi ha scavato tutte le altre: una pietra sola, il nome graffiato a mano, la sua vanga e il suo cappello
function tombaBecchino() {
  const t = new Tela(24, 40), S = '#3d4058';
  t.pezzo(NERO, q => { q.rett(2, 13, 14, 25, '#8a8fa8'); q.rett(3, 11, 12, 2, '#8a8fa8'); q.rett(2, 13, 2, 25, '#b9bed2'); q.rett(14, 13, 2, 25, '#646988'); });
  t.scritta(4, 17, ['x....x...x', 'xx.x.x.x.x', 'x.xx..xx..', 'x..x.x..x.', '.x..x...x.'], { x: S });   // il nome non si legge
  t.linea(4, 25, 12, 24, S); t.linea(5, 28, 9, 28, S); t.linea(11, 27, 12, 29, S);
  t.pezzo(NERO, q => { q.rett(1, 9, 16, 3, CAPPELLO); q.rett(4, 3, 10, 7, CAPPELLO); q.rett(4, 7, 10, 2, NASTRO); }); t.rett(5, 3, 7, 1, '#625a74');
  t.pezzo(NERO, q => { q.linea(18, 14, 20, 29, MANICO, 2); q.rett(15, 12, 6, 2, MANICO_CHIARO); });
  t.pezzo(NERO, q => { q.rett(17, 28, 6, 8, LAMA); q.rett(18, 36, 4, 2, LAMA); q.rett(17, 28, 1, 8, LAMA_CHIARA); q.rett(22, 28, 1, 8, '#7f869c'); });
  t.rett(19, 31, 2, 5, SANGUE_SCURO);
  t.pezzo(NERO, q => { q.rett(1, 36, 16, 3, SUOLO); }); t.rett(2, 36, 5, 1, SUOLO_CHIARO); t.rett(10, 36, 3, 1, SUOLO_CHIARO); t.rett(4, 38, 9, 1, SUOLO_SCURO);
  return t;
}
// Il carro della gilda: dovevano scenderne in otto. Sopra c'è solo il registro delle consegne, aperto. pieno: quando sono arrivati tutti, con il pane, il sapone e i cartelloni
function carro(pieno) {
  const t = new Tela(64, 48), [L, LC, LS] = ['#a4774a', '#d0a068', '#6e4a30'], C = ['#f0e6cc', '#a8987c', '#5a4a48'];
  const ruota = x => { t.pezzo(NERO, q => { q.ellisse(x, 38, 8, 8, LS); q.ellisse(x, 38, 6, 6, null); }); t.pezzo(null, q => { for (const [a, b] of [[6, 0], [0, 6], [4, 4], [4, -4]]) q.linea(x - a, 38 - b, x + a, 38 + b, L); q.ellisse(x, 38, 2, 2, '#8a8fa8'); q.rett(x - 4, 31, 5, 1, LC); }); };
  t.pezzo(NERO, q => { q.linea(48, 30, 61, 44, LS, 2); q.linea(59, 45, 62, 43, LS, 2); });                      // le stanghe a terra: non c'è nessuno che lo tiri
  t.pezzo(NERO, q => { for (const x of [3, 24, 46]) q.rett(x, 18, 3, 10, LS); q.rett(2, 18, 48, 3, L); q.rett(2, 18, 48, 1, LC); });     // la sponda di dietro
  if (pieno) {
    t.pezzo(NERO, q => { for (const [x, h, c] of [[33, 3, '#c8565a'], [37, 0, '#6a94b8'], [41, 5, '#d8a848']]) { q.rett(x, h, 4, 27 - h, C[0]); q.rett(x, h + 4, 4, 5, c); q.rett(x + 3, h, 1, 27 - h, C[1]); } });       // i cartelloni arrotolati
    for (const [x, y] of [[8, 9], [4, 12], [12, 12]]) { t.pezzo(NERO, q => q.ellisse(x + 3, y + 1, 4, 3, '#d88a3c')); t.rett(x + 1, y - 1, 4, 1, '#ffcc7c'); for (const d of [1, 4]) t.rett(x + d, y, 1, 2, '#8a4a24'); } t.pezzo(NERO, q => { q.rett(3, 14, 16, 13, L); q.rett(3, 14, 16, 1, LC); q.rett(3, 20, 16, 1, LS); });   // il pane
    t.pezzo(NERO, q => { for (const [x, y, c] of [[21, 13, '#a8d8c8'], [27, 13, '#f0c0cc'], [24, 9, '#f4f4e4']]) { q.rett(x, y, 5, 4, c); q.rett(x, y, 5, 1, '#ffffff'); } }); t.pezzo(NERO, q => { q.rett(20, 17, 13, 10, '#8c97a8'); q.rett(20, 17, 13, 1, '#c8d4e0'); q.rett(20, 22, 13, 1, '#5e6878'); });     // il sapone
    t.pezzo(NERO, q => { q.rett(43, 9, 9, 18, C[0]); q.rett(43, 26, 9, 1, C[1]); }); t.rett(45, 11, 5, 5, '#c8565a'); for (const [a, b] of [[45, 11], [49, 11], [47, 13], [45, 15], [49, 15], [46, 12], [48, 12], [46, 14], [48, 14]]) t.rett(a, b, 1, 1, '#ffe08a'); for (const y of [18, 20, 22]) t.rett(45, y, y === 22 ? 3 : 5, 1, C[2]);                                           // e uno già srotolato
  } else {
    t.pezzo(NERO, q => { q.poligono([[15, 25], [18, 18], [27, 20], [36, 18], [39, 25]], SANGUE_SCURO); q.poligono([[16, 24], [19, 16], [26, 18], [26, 25]], C[0]); q.poligono([[28, 25], [28, 18], [35, 16], [38, 24]], C[0]); q.rett(27, 18, 1, 8, C[1]); });      // quattro pagine, due nomi a pagina
    for (const [x, y] of [[20, 19], [19, 22], [30, 19], [30, 22]]) { t.rett(x, y, 5, 1, C[2]); t.rett(x, y + 1, 3, 1, '#c8323c'); } t.rett(36, 25, 2, 5, '#c8323c');
    t.pezzo(NERO, q => { q.linea(8, 21, 6, 32, '#c8a468'); q.rett(5, 31, 3, 2, '#c8a468'); q.linea(44, 21, 47, 31, '#c8a468'); });     // due corde slacciate
  }
  t.pezzo(NERO, q => { q.rett(1, 27, 51, 6, L); q.rett(1, 27, 51, 1, LC); q.rett(1, 32, 51, 1, LS); }); for (const x of [13, 26, 39]) t.rett(x, 28, 1, 4, LS); for (const x of [3, 49]) t.rett(x, 29, 1, 2, '#c8ccd8');
  ruota(12); ruota(40);
  return t;
}
for (const [nome, t] of [['carro', carro()], ['carro-pieno', carro(true)], ['solchi', solchi()], ['registro', registro()], ['vanga', vangaPiantata()], ['cartello-freccia', cartelloFreccia()], ['impronte', impronte()], ['fosse-piccole', fossePiccole()], ['tomba-becchino', tombaBecchino()]]) salvaIndizio(nome, t);

/* --- Ribalta: terreni, oggetti, gente e cose che cambiano sono in disegna-ribalta.js --- */
const RIBALTA = require('./disegna-ribalta.js')({ Q, NERO, caso, Tela, OGGETTI });
Object.assign(TERRENI, RIBALTA.TERRENI);
Object.assign(OGGETTI, RIBALTA.OGGETTI);
for (const nome of Object.keys(MAPPE).filter(nome => MAPPE[nome].citta)) disegnaMappa(nome, 1);   // la città è la stessa a ogni tappa: cambia solo il buco, che è una cosa a parte
for (const [nome, t] of Object.entries(RIBALTA.cose())) salva(nome, tintaDi(nome) ? t : incupisci('mappa-', t));
for (const [nome, s] of Object.entries(RIBALTA.GENTE)) salva(`passo-ribalta-${nome}`, foglioPassi(s));
