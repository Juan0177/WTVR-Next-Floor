// Gli sfondi della Stazione di Ribalta: una banchina in fondo a un pozzo di gallerie, il binario, e dall'altra parte i treni fermi con i bagagli al finestrino. Lo chiama disegna-ribalta-stazione.js
module.exports = ({ Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA }) => {
  const DESTRA = SINISTRA + TUTTA, RAD = Math.PI / 180, GHISA = ['#3f6a5c', '#28463e', '#6e9a88'], OTTONE = ['#d8a848', '#8a6024', '#ffe8a0'], FERRO = ['#8a90a8', '#50566e', '#ccd2e4'], LUCE = ['#ffe08a', '#fff6d0'];
  const STOFFE = [['#a8663a', '#6e3e26', '#d89a60'], ['#4a7a66', '#2e4e46', '#7cb094'], ['#4c6490', '#2e3e62', '#8098c4'], ['#a03e42', '#66262e', '#d0706a'], ['#8a7a5c', '#584c3a', '#b8a884'], ['#6a4a70', '#422c48', '#987aa0']];
  const LETTERE = { R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'], I: ['111', '.1.', '.1.', '.1.', '.1.', '.1.', '111'], B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'], A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'], L: ['1....', '1....', '1....', '1....', '1....', '1....', '11111'], T: ['11111', '..1..', '..1..', '..1..', '..1..', '..1..', '..1..'] };
  const scrivi = (t, x, y, parola, c, z = 1) => { for (const l of parola) { LETTERE[l].forEach((r, j) => [...r].forEach((p, i) => { if (p === '1') t.rett(x + i * z, y + j * z, z, z, c); })); x += (LETTERE[l][0].length + 1) * z; } };
  // Una valigia appoggiata, l larga e a alta, con il piede in y
  const valigia = (t, x, y, l, a, [c, ombra, luce], n = 0) => {
    t.pezzo(NERO, q => { q.rett(x + l / 2 - 4, y - a - 3, 8, 3, ombra); q.rett(x, y - a, l, a, c); q.rett(x, y - 3, l, 3, ombra); q.rett(x, y - a, l, 1, luce); });
    for (const d of [0.18, 0.74]) { t.rett(x + Math.round(l * d), y - a, 2, a, OTTONE[1]); t.rett(x + Math.round(l * d), y - a + 3, 2, 2, OTTONE[0]); }
    if (n % 3 === 0) t.rett(x + Math.round(l * 0.4), y - a + 4, 6, 4, '#f6ecd0');
  };
  // Un mucchio: file sempre più corte, ognuna appoggiata a quella sotto
  const mucchio = (t, x, y, largo, file, seme) => { for (let r = 0; r < file; r++) { let u = x + r * 7 + dado(r, seme) % 5; const fine = x + largo - r * 8; let h = 0; const su = y; for (let i = 0; u < fine - 10; i++) { const n = dado(i + r * 13, seme), l = Math.min(fine - u, 17 + n % 15), a = 10 + n % 3; valigia(t, u, su, l, a, STOFFE[n % STOFFE.length], n); u += l + 2; h = Math.max(h, 10); } y -= h + 2; } };
  // Un orologio appeso. Segnano tutti la stessa ora: tre minuti a mezzanotte
  const orologio = (t, x, y, r) => {
    t.pezzo(NERO, q => { q.ellisse(x, y, r + 4, r + 4, OTTONE[0]); }); t.ellisse(x, y, r + 1.5, r + 1.5, OTTONE[1]); t.ellisse(x, y, r, r, '#f0e8d0');
    for (let i = 0; i < 12; i++) { const g = i * 30 * RAD, d = r - 3; t.rett(Math.round(x + Math.cos(g) * d - (i % 3 ? 0 : 1)), Math.round(y + Math.sin(g) * d - (i % 3 ? 0 : 1)), i % 3 ? 1 : 3, i % 3 ? 1 : 3, '#3a3448'); }
    t.linea(x, y, x - r * 0.05, y - r * 0.52, '#3a3448', r > 20 ? 4 : 2); t.linea(x, y, x - r * 0.26, y - r * 0.74, '#3a3448', r > 20 ? 2 : 1); t.ellisse(x, y, r > 20 ? 3 : 1.5, r > 20 ? 3 : 1.5, '#a83038');
  };
  const mattoni = (t, x, y, l, a, [c, chiaro, fuga], w = 18, h = 9) => { t.rett(x, y, l, a, fuga); for (let v = y, r = 0; v < y + a; v += h, r++) for (let u = x - (r % 2 ? w / 2 : 0), i = 0; u < x + l; u += w, i++) { const s = Math.max(x, u), e = Math.min(x + l, u + w - 1); if (e > s) { t.rett(s, v, e - s, Math.min(h - 1, y + a - v), dado(i + 90, r + 40) % 7 === 0 ? chiaro : c); } } };

  { // 1. Lontano: l'altro binario, con un treno pronto da sempre. Ai finestrini ci sono solo bagagli
    const t = new Scena(LARGO, ALTO); t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, '#141826');
    for (let x = SINISTRA - 20; x < DESTRA; x += 74) { t.rett(x, -SOPRA, 10, ALTO + SOPRA, '#222a3e'); t.rett(x, -SOPRA, 2, ALTO + SOPRA, '#34405a'); for (let y = -390; y < 50; y += 46) t.rett(x + 4, y, 3, 3, '#4a5876'); }
    for (const y of [-300, -190, -80, 26]) { t.rett(SINISTRA, y, TUTTA, 7, '#2a3450'); t.rett(SINISTRA, y, TUTTA, 1, '#48587c'); }
    for (let x = SINISTRA + 30; x < DESTRA; x += 148) for (const y of [-60, 46]) { t.rett(x - 1, y - 12, 2, 10, '#48587c'); t.poligono([[x - 7, y - 2], [x + 7, y - 2], [x + 3, y - 7], [x - 3, y - 7]], '#48587c'); t.rett(x - 4, y - 2, 8, 3, LUCE[0]); t.rett(x - 2, y - 2, 4, 2, LUCE[1]); }
    // le carrozze
    for (let x = SINISTRA - 60, n = 0; x < DESTRA; x += 236, n++) {
      const c = n % 3 === 1 ? ['#5a3a48', '#3c2634', '#8a5c6c'] : ['#3c4c70', '#28344e', '#6478a4'];
      t.pezzo('#0c0e18', q => { q.poligono([[x + 8, 66], [x + 218, 66], [x + 226, 74], [x, 74]], c[1]); q.rett(x, 73, 226, 64, c[0]); q.rett(x, 73, 226, 2, c[2]); q.rett(x, 112, 226, 3, OTTONE[1]); q.rett(x, 128, 226, 9, c[1]); });
      for (let w = 0; w < 7; w++) { const X = x + 9 + w * 31, k = dado(w, n + 7); t.rett(X - 1, 81, 25, 26, '#0c0e18'); t.rett(X, 82, 23, 24, k % 6 === 0 ? '#1c2234' : LUCE[0]); if (k % 6) { t.rett(X, 82, 23, 3, LUCE[1]); for (let r = 0, y = 106; r < 1 + k % 3; r++, y -= 7) for (let u = X + r * 2, i = 0; u < X + 20 - r; u += 9, i++) { const s = STOFFE[dado(i + w, r + n) % STOFFE.length]; t.rett(u, y - 6, Math.min(8, X + 23 - u), 6, s[1]); t.rett(u + 2, y - 7, 3, 1, s[1]); } } }
      for (const d of [24, 62, 164, 200]) { t.ellisse(x + d, 141, 7, 7, '#0c0e18'); t.ellisse(x + d, 141, 4, 4, '#48587c'); }
      t.rett(x + 226, 124, 10, 4, '#0c0e18');
    }
    t.rett(SINISTRA, 148, TUTTA, 4, '#48587c'); t.rett(SINISTRA, 152, TUTTA, 110, '#1a2030');
    salva('sfondo-lontano-ribalta-stazione', t);
  }

  { // 2. Medio: la parete piastrellata con le arcate, il marciapiede di là, il binario, e la nostra banchina
    const t = new Scena(LARGO, FONDO), BIANCA = ['#9db4ac', '#b4c8be', '#7c948e'], ROSSA = ['#7c4c48', '#945f58', '#543436'], ARCATE = [[-368, 128], [-208, 110], [44, 128], [508, 128], [778, 110], [920, 128]];
    // Sopra: il pozzo. Una galleria sull'altra, ognuna con la sua ringhiera e i bagagli che nessuno è sceso a prendere
    mattoni(t, SINISTRA, -SOPRA, TUTTA, SOPRA + 20, ROSSA);
    for (const [y, seme] of [[-292, 3], [-172, 5], [-52, 9]]) {
      for (let x = SINISTRA + 14, i = 0; x < DESTRA; x += 92, i++) {
        const n = dado(i + 30, seme), acceso = n % 3 === 0;
        t.pezzo(NERO, q => { q.ellisse(x + 32, y - 46, 32, 24, GHISA[0]); q.rett(x, y - 46, 65, 46, GHISA[0]); }); t.ellisse(x + 32, y - 46, 27, 20, '#151a28'); t.rett(x + 5, y - 46, 55, 46, '#151a28');
        if (acceso) { t.rett(x + 26, y - 42, 13, 20, LUCE[0]); t.rett(x + 26, y - 42, 13, 3, LUCE[1]); t.rett(x + 32, y - 42, 1, 20, '#3a3448'); t.rett(x + 26, y - 33, 13, 1, '#3a3448'); }
        if (n % 2) mucchio(t, x + 9, y - 2, 46, 1 + n % 3, seme + i);
      }
      t.pezzo(NERO, q => { q.rett(SINISTRA, y, TUTTA, 12, GHISA[0]); q.rett(SINISTRA, y, TUTTA, 2, GHISA[2]); q.rett(SINISTRA, y + 9, TUTTA, 3, GHISA[1]); });
      for (let x = SINISTRA; x < DESTRA; x += 9) t.rett(x, y - 15, 1, 15, FERRO[1]); t.rett(SINISTRA, y - 17, TUTTA, 2, FERRO[0]);
    }
    // La parete del binario
    mattoni(t, SINISTRA, -34, TUTTA, 186, [BIANCA[0], BIANCA[1], BIANCA[2]], 14, 8);
    t.pezzo(NERO, q => { q.rett(SINISTRA, 6, TUTTA, 24, '#2f4468'); q.rett(SINISTRA, 6, TUTTA, 2, OTTONE[0]); q.rett(SINISTRA, 28, TUTTA, 2, OTTONE[0]); });
    for (const x of [-296, 90, 554, 966]) scrivi(t, x - 20, 11, 'RIBALTA', '#f0e8d0', 2);
    const L = t.lato, buca = [];
    for (const [x, l] of ARCATE) {
      t.pezzo(NERO, q => { q.ellisse(x + l / 2 - 0.5, 82, l / 2 + 7, 42, GHISA[0]); q.rett(x - 7, 82, l + 14, 70, GHISA[0]); }); for (let g = 200; g <= 340; g += 20) { const X = x + l / 2 + Math.cos(g * RAD) * (l / 2 + 3), Y = 82 + Math.sin(g * RAD) * 39; t.rett(X - 1, Y - 1, 3, 3, GHISA[2]); }
      t.rett(x - 7, 84, 2, 66, GHISA[2]); t.rett(x + l + 4, 84, 2, 66, GHISA[1]); buca.push([x, l]);
    }
    for (const [x, l] of buca) for (let y = 40; y < 150; y++) for (let u = x; u < x + l; u++) if (y > 82 || ((u - x - l / 2 + 0.5) / (l / 2)) ** 2 + ((y - 82) / 35) ** 2 <= 1) t.px[(y + SOPRA) * t.l + u + L] = null;
    // i manifesti: partenze, nessun arrivo
    for (const [x, c] of [[-72, 0], [10, 2], [238, 3], [410, 1], [686, 5], [734, 2]]) { const s = STOFFE[c]; t.pezzo(NERO, q => { q.rett(x, 46, 30, 42, '#e8dcc0'); }); t.rett(x + 2, 48, 26, 25, s[0]); t.poligono([[x + 2, 72], [x + 14, 58], [x + 27, 72]], s[1]); t.ellisse(x + 21, 55, 3, 3, LUCE[0]); t.rett(x + 4, 77, 22, 2, '#3a3448'); t.rett(x + 4, 82, 14, 2, '#3a3448'); }
    orologio(t, 340, 86, 30); t.pezzo(NERO, q => { q.rett(337, 30, 6, 22, GHISA[0]); q.rett(326, 30, 28, 4, GHISA[0]); });
    // il marciapiede di là, con ciò che aspetta
    for (const [x, l, f, s] of [[-180, 76, 3, 11], [-60, 60, 2, 12], [186, 44, 2, 14], [392, 62, 3, 15], [652, 70, 3, 18], [826, 56, 2, 21]]) mucchio(t, x, 152, l, f, s);
    for (const x of [292, 742]) { t.pezzo(NERO, q => { q.rett(x, 138, 44, 4, '#8a5a3c'); q.rett(x, 128, 44, 4, '#a8704a'); q.rett(x + 3, 142, 3, 10, GHISA[1]); q.rett(x + 38, 142, 3, 10, GHISA[1]); }); }
    t.pezzo(NERO, q => { q.rett(SINISTRA, 152, TUTTA, 7, '#8a8494'); q.rett(SINISTRA, 152, TUTTA, 2, '#b8b0bc'); });
    // il binario, in fondo alla sua fossa
    t.rett(SINISTRA, 160, TUTTA, 27, '#2c2a38'); for (let x = SINISTRA, i = 0; x < DESTRA; x += 5, i++) { const n = dado(i, 77); t.rett(x, 162 + n % 20, 3, 2, n % 2 ? '#4a4656' : '#3a3646'); }
    for (let x = SINISTRA; x < DESTRA; x += 22) { t.rett(x, 166, 13, 13, '#4c3834'); t.rett(x, 166, 13, 2, '#6e5048'); }
    for (const y of [165, 176]) { t.rett(SINISTRA, y + 2, TUTTA, 2, NERO); t.rett(SINISTRA, y, TUTTA, 2, FERRO[0]); t.rett(SINISTRA, y, TUTTA, 1, FERRO[2]); }
    for (const [x, c] of [[-20, '#e0483c'], [678, '#58d088']]) { t.pezzo(NERO, q => { q.rett(x, 120, 4, 42, GHISA[1]); q.rett(x - 5, 104, 14, 24, '#2a2636'); }); t.ellisse(x + 1.5, 110, 4, 4, c === '#e0483c' ? c : '#5a3038'); t.ellisse(x + 1.5, 121, 4, 4, c === '#e0483c' ? '#2e4e46' : c); }
    // la banchina: il ciglio, la linea gialla che nessuno deve superare, le lastre
    const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90); t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, '#4a4658');
    for (let y = PAVIMENTO + 20, r = 0, h = 11; y < FONDO; y += h, h += 5, r++) for (let i = -26; i < 27; i++) { const n = dado(i + 50, r + 20), c = (i + r) % 2 ? '#7c7688' : n % 9 === 0 ? '#625c70' : '#6c667a'; t.poligono([[X(i * 34, y) + 1, y], [X((i + 1) * 34, y) - 1, y], [X((i + 1) * 34, y + h - 2) - 1, y + h - 2], [X(i * 34, y + h - 2) + 1, y + h - 2]], c); if (n % 13 === 0) { const a = X(i * 34 + 10, y + 4); t.linea(a, y + 2, a + 9, y + h - 4, '#4a4658'); } }
    t.pezzo(NERO, q => { q.rett(SINISTRA, PAVIMENTO, TUTTA, 7, '#a8a0ac'); q.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#d0c8cc'); }); for (let x = SINISTRA; x < DESTRA; x += 48) t.rett(x, PAVIMENTO + 2, 1, 5, '#6c667a');
    t.rett(SINISTRA, 194, TUTTA, 12, '#6c667a'); t.rett(SINISTRA, 197, TUTTA, 5, '#d8a848'); for (let x = SINISTRA; x < DESTRA; x += 8) t.rett(x, 198, 4, 2, '#ffe08a');
    // le colonne, con i globi accesi
    for (const x of [-130, 200, 480, 810]) {
      t.pezzo(NERO, q => { q.rett(x - 6, -SOPRA, 12, SOPRA + 196, GHISA[0]); q.rett(x - 6, -SOPRA, 3, SOPRA + 196, GHISA[2]); q.rett(x + 3, -SOPRA, 3, SOPRA + 196, GHISA[1]); for (const y of [-290, -170, -50, 34]) { q.rett(x - 10, y, 20, 5, GHISA[0]); q.rett(x - 10, y, 20, 1, GHISA[2]); } q.rett(x - 9, 178, 18, 6, GHISA[0]); q.rett(x - 12, 184, 24, 14, GHISA[0]); q.rett(x - 12, 184, 24, 2, GHISA[2]); q.rett(x - 12, 194, 24, 4, GHISA[1]); });
      for (const v of [-1, 1]) { t.pezzo(NERO, q => { q.linea(x + v * 5, 66, x + v * 18, 60, GHISA[1], 3); q.linea(x + v * 18, 60, x + v * 20, 70, GHISA[1], 2); }); t.pezzo(NERO, q => q.ellisse(x + v * 20, 77, 7, 7, LUCE[0])); t.ellisse(x + v * 20 - 1, 75, 3.5, 3.5, LUCE[1]); }
    }
    // per terra: biglietti di sola andata, un guanto, una valigia lasciata a tre passi dal treno
    for (const [x, y] of [[40, 222], [146, 236], [262, 214], [420, 240], [566, 218], [640, 244], [-90, 226], [880, 232], [330, 300], [520, 330], [120, 320]]) { t.pezzo(NERO, q => q.poligono([[x, y], [x + 13, y - 2], [x + 15, y + 5], [x + 2, y + 7]], '#f0e6cc')); t.linea(x + 4, y + 3, x + 11, y + 2, '#b03440'); }
    valigia(t, 330, 216, 26, 15, STOFFE[3], 0); valigia(t, -250, 224, 30, 18, STOFFE[2], 1); valigia(t, 930, 226, 28, 17, STOFFE[1], 0);
    salva('sfondo-medio-ribalta-stazione', t);
  }

  { // 3. Vicino: il carrello dei bagagli davanti a tutto, il cartello che manda sempre di là, e un gancio con la sua catena
    const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = ['#1a2024', '#3a4a4c', '#0f1216'], F = LARGO + 19;
    t.pezzo(QS, q => { q.rett(0, 232, 74, 6, Q); q.rett(66, 168, 5, 66, Q); q.rett(60, 166, 14, 4, Q); q.ellisse(14, 250, 11, 11, Q); q.ellisse(54, 250, 11, 11, Q); }); t.rett(0, 232, 66, 1, QL); t.rett(66, 172, 1, 58, QL); for (const x of [14, 54]) { t.ellisse(x, 250, 5, 5, QS); t.linea(x - 8, 245, x - 4, 241, QL); }
    for (const [x, y, l, a] of [[0, 231, 34, 17], [37, 231, 25, 14], [4, 213, 28, 13], [34, 216, 22, 11], [8, 199, 18, 10]]) { t.pezzo(QS, q => { q.rett(x, y - a, l, a, Q); q.rett(x + l / 2 - 4, y - a - 3, 8, 3, Q); }); t.rett(x, y - a, l, 1, QL); for (const d of [0.2, 0.74]) t.rett(x + Math.round(l * d), y - a + 1, 2, a - 1, QS); }
    for (const x of [F - 70, F - 16]) for (let y = -SOPRA; y < 22; y += 6) t.rett(x, y, 2, 4, QL);
    t.pezzo(QS, q => { q.rett(F - 84, 22, 82, 25, Q); q.rett(F - 84, 22, 82, 2, QL); }); t.poligono([[F - 78, 34], [F - 68, 27], [F - 68, 41]], QL); t.rett(F - 68, 32, 14, 4, QL); t.rett(F - 46, 30, 36, 3, QL); t.rett(F - 46, 37, 24, 3, QL);
    t.rett(F - 9, -SOPRA, 10, ALTO + SOPRA, Q); t.rett(F - 9, -SOPRA, 1, ALTO + SOPRA, QL); for (let y = -380; y < 262; y += 44) { t.rett(F - 13, y, 14, 6, Q); t.rett(F - 13, y, 14, 1, QL); }
    for (let y = -SOPRA, i = 0; y < 50; y += 7, i++) { t.pezzo(QS, q => q.rett(22 + (i % 2), y, i % 2 ? 2 : 5, 8, Q)); } t.pezzo(QS, q => { for (let g = -60; g <= 180; g += 8) q.rett(24 + Math.cos(g * RAD) * 8 - 2, 62 + Math.sin(g * RAD) * 8 - 2, 5, 5, Q); }); t.linea(18, 66, 24, 70, QL);
    salva('sfondo-vicino-ribalta-stazione', t);
  }
};
