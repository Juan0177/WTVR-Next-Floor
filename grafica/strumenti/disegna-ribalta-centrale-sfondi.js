// Gli sfondi della Centrale: una sala macchine sotto alla città, di notte. Lo chiama disegna-ribalta-centrale.js
module.exports = ({ Tela, Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA }) => {
  const DESTRA = SINISTRA + TUTTA, RAD = Math.PI / 180, C = g => Math.cos(g * RAD), S = g => Math.sin(g * RAD);
  const FERRO = ['#5c6278', '#3a3e54', '#8a92aa'], RAME = ['#c07a2a', '#7c4618', '#f0b45a'], OTTONE = ['#d0a83c', '#8a6420', '#fff0a8'], LUCE = '#ffe08a', GOMMA = ['#3c3648', '#2a2434', '#6c6280'], COCCIO = ['#dfe3e0', '#9aa4a8'];
  const pende = (a, b, giu, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + giu * 4 * k * (1 - k)]; });
  const cavo = (t, P, s, [c, , l] = GOMMA, orlo = NERO) => { for (const [k, g, d] of [[orlo, s + 2, 0], [c, s, 0], [l, 1, -s / 2 + 1]]) if (k) P.forEach((p, i) => i && t.linea(P[i - 1][0], P[i - 1][1] + d, p[0], p[1] + d, k, g)); };
  const bulbo = (t, x, y, r, acceso = true) => { t.pezzo(NERO, q => { q.rett(x - 2, y - r - 4, 5, 5, FERRO[0]); q.ellisse(x, y, r, r + 1, acceso ? LUCE : '#5a5448'); }); t.rett(x - r / 2, y - r / 2, Math.max(1, r / 3), Math.max(1, r / 2), acceso ? '#ffffff' : '#8a8270'); };
  const omino = (t, x, y, s, passo, c) => { t.rett(x - s, y - s * 9, s * 3, s * 3, c); t.rett(x - s, y - s * 6, s * 3, s * 4, c); t.linea(x, y - s * 3, x - s * 2 + passo * s, y, c, s); t.linea(x, y - s * 3, x + s * 2 - passo * s, y, c, s); };
  // Una ruota con dentro chi la fa girare
  const ruota = (t, x, y, r, [orlo, corpo, buco, raggi, gente], giro, n = 1) => {
    t.ellisse(x, y, r, r, orlo); t.ellisse(x, y, r - Math.max(1, r * 0.07), r - Math.max(1, r * 0.07), corpo); t.ellisse(x, y, r * 0.78, r * 0.78, buco);
    for (let i = 0; i < 8; i++) { const g = giro + i * 45; t.linea(x, y, x + C(g) * r * 0.78, y + S(g) * r * 0.78, raggi, Math.max(1, Math.round(r / 22))); }
    for (let i = 0; i < 16; i++) { const g = giro + i * 22.5; t.linea(x + C(g) * r * 0.8, y + S(g) * r * 0.8, x + C(g + 9) * r * 0.93, y + S(g + 9) * r * 0.93, raggi, Math.max(1, Math.round(r / 16))); }
    const s = Math.max(1, Math.round(r / 22)); for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * r * 0.36; omino(t, x + d, y + Math.sqrt((r * 0.77) ** 2 - d * d), s, i % 3, gente); }
    t.ellisse(x, y, r * 0.16, r * 0.16, orlo); t.ellisse(x, y, r * 0.09, r * 0.09, LUCE);
  };
  // Un quadro: lancette, interruttori e spie. n decide che cosa c'è sopra
  const quadro = (t, x, y, l, h, n, [c, o, v]) => {
    t.pezzo(NERO, q => { q.rett(x, y, l, h, c); q.rett(x, y, l, 2, v); q.rett(x, y, 2, h, v); q.rett(x + l - 2, y, 2, h, o); q.rett(x, y + h - 2, l, 2, o); }); for (const [a, b] of [[4, 4], [l - 6, 4], [4, h - 6], [l - 6, h - 6]]) t.rett(x + a, y + b, 2, 2, v);
    for (let i = 0; i * 24 + 20 < l; i++) { const a = x + 16 + i * 24; t.pezzo(NERO, q => q.ellisse(a, y + 18, 9, 9, OTTONE[0])); t.ellisse(a, y + 18, 7, 7, '#f0e6cc'); const g = 210 + dado(x + i * 7 + 600, n) % 120; t.linea(a, y + 20, a + C(g) * 6, y + 20 + S(g) * 6, '#b03440'); t.rett(a + 3, y + 14, 2, 1, '#b03440'); t.rett(a, y + 20, 1, 1, NERO); }
    for (let r = 0; 34 + r * 20 + 16 < h; r++) for (let i = 0; i * 13 + 14 < l; i++) {
      const a = x + 9 + i * 13, b = y + 34 + r * 20, k = dado(a + 600, r + n) % 5;
      if (r % 2) { t.rett(a - 1, b, 7, 13, o); t.rett(a, b + (k > 2 ? 1 : 7), 5, 5, k > 2 ? RAME[2] : FERRO[2]); t.rett(a + 2, b + (k > 2 ? 6 : 2), 1, 5, NERO); }
      else { t.pezzo(NERO, q => q.rett(a, b + 2, 5, 5, k === 0 ? '#c8323c' : k < 3 ? LUCE : '#4a4438')); t.rett(a, b + 11, 5, 2, '#cfc6b0'); }
    }
  };
  // Le cose di chi è di turno: giacche, elmetti, e sotto le scarpe. Sono più dei posti di lavoro
  const appesi = (t, x, n, seme) => {
    t.pezzo(NERO, q => { q.rett(x, 92, n * 15 + 4, 5, '#7a5240'); q.rett(x, 92, n * 15 + 4, 1, '#a87a58'); });
    for (let i = 0; i < n; i++) { const a = x + 9 + i * 15, k = dado(a + 600, seme), c = ['#6a5a50', '#54627a', '#6c5468', '#5c6a52'][k % 4], o = ['#463a34', '#384258', '#483846', '#3e4a38'][k % 4];
      if (k % 7) t.pezzo(NERO, q => { q.poligono([[a - 3, 97], [a + 3, 97], [a + 6, 102], [a + 6, 126 + k % 5], [a - 6, 126 + k % 5], [a - 6, 102]], c); q.linea(a, 99, a, 125, o); q.rett(a - 6, 102, 2, 23, o); });
      if (k % 3 === 0) t.pezzo(NERO, q => { q.ellisse(a, 94, 6, 5, OTTONE[0]); q.rett(a - 7, 95, 15, 2, OTTONE[1]); });
      t.pezzo(NERO, q => { for (const d of [-5, 1]) { q.rett(a + d, 178, 4, 8, '#4a3a38'); q.rett(a + d, 184, 6, 3, '#342826'); } }); }
  };
  // Il pavimento: lastre di ferro a rilievo, e sotto alle grate passa della luce
  const lastre = (t, [a, b, giunto, riga, orlo]) => {
    const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90), file = []; for (let y = PAVIMENTO, h = 14; y < FONDO; y += h, h = Math.round(h * 1.28)) file.push([y, h]);
    t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, a);
    file.forEach(([da, h], r) => { for (let y = da; y < Math.min(FONDO, da + h); y++) for (let i = -14; i < 15; i++) {
      const x0 = Math.round(X(i * 54 + (r % 2) * 27, y)), x1 = Math.round(X((i + 1) * 54 + (r % 2) * 27, y)); if (x1 < SINISTRA || x0 > DESTRA) continue;
      const grata = dado(i + 40, r + 3) % 6 === 0; t.rett(x0, y, x1 - x0, 1, y === da ? riga : dado(i + 40, r) % 2 ? a : b); if (grata && y > da + 2 && y < da + h - 2) for (let x = x0 + 4; x < x1 - 3; x += 6) t.rett(x, y, 3, 1, '#2a2030');
      else if ((y - da) % 6 === 3) for (let x = x0 + 5 + ((y - da) % 12 > 5 ? 4 : 0); x < x1 - 4; x += 9) t.rett(x, y, 4, 1, riga);
      t.rett(x0, y, 1, 1, giunto); } if (da > PAVIMENTO) t.rett(SINISTRA, da + h - 1, TUTTA, 1, giunto); });
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 3, orlo);
  };

  for (const fondo of [false, true]) {
    const nome = fondo ? '-ribalta-centrale-fondo' : '-ribalta-centrale';
    { // 1. Lontano: la sala delle ruote. In fondo i cavi salgono nel pozzo, e in cima al pozzo c'è la città accesa
      const t = new Scena(LARGO, ALTO), B = fondo ? '#1c1526' : '#1a2430', M = fondo ? '#34263c' : '#2a3a4a';
      t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, B);
      // il pozzo da cui passa tutto: pareti più chiare, e la città in cima
      t.poligono([[252, -SOPRA], [428, -SOPRA], [400, 120], [280, 120]], M); for (let y = -SOPRA; y < 110; y += 26) { const k = (y + SOPRA) / (SOPRA + 120), a = 252 + 28 * k, b = 428 - 28 * k; t.rett(a, y, b - a, 2, B); }
      for (let i = 0; i < 9; i++) { const x = 284 + i * 14; t.linea(x, -SOPRA, 292 + i * 12, 130, fondo ? '#5c4630' : '#4a4658', 3); t.linea(x - 1, -SOPRA, 291 + i * 12, 130, fondo ? RAME[0] : '#6c6a84'); }
      for (let i = 0; i < 26; i++) { const x = 262 + dado(i, 4) % 156, h = 10 + dado(i, 5) % 30; t.rett(x, -SOPRA, 9, h, '#0e1018'); for (let y = -SOPRA + 3; y < -SOPRA + h - 2; y += 5) t.rett(x + 2 + (y & 3), y, 2, 2, LUCE); }
      for (let y = 8; y < 30; y += 8) for (let x = 296; x < 388; x += 9) if (dado(x, y) % 3) t.rett(x, y, 2, 3, LUCE);
      // le ruote, in file che si allontanano
      const gente = '#f0d8b0';
      for (const [y, r, passo, da, toni] of [[74, 15, 42, SINISTRA, ['#4a5a70', '#2e3e52', B, '#3c4c62', gente]], [104, 27, 72, SINISTRA + 20, ['#5c7088', '#3a4e64', '#16202a', '#4c6078', gente]]]) { t.rett(SINISTRA, y + r, TUTTA, 4, '#3a4458'); t.rett(SINISTRA, y + r, TUTTA, 1, '#6c7c94'); for (let x = da, i = 0; x < DESTRA; x += passo, i++) ruota(t, x, y, r, toni, i * 13, 1); }
      for (let x = SINISTRA + 8; x < DESTRA; x += 36) t.rett(x, 135, 3, 40, '#3a4458');
      if (fondo) { t.pezzo(NERO, q => { for (const r of [92, 80]) { q.ellisse(340, 120, r, r, r > 85 ? RAME[1] : B); } }); for (let i = 0; i < 24; i++) { const g = i * 15; t.linea(340 + C(g) * 81, 120 + S(g) * 81, 340 + C(g) * 91, 120 + S(g) * 91, RAME[i % 2 ? 0 : 2], 3); } for (let x = 316; x < 370; x += 12) omino(t, x, 186, 2, (x / 12 | 0) % 3, '#0e0c14'); }
      else { ruota(t, 340, 122, 54, ['#7c90a8', '#4a6078', '#121a22', '#5c7490', gente], 8, 3); t.rett(SINISTRA, 176, TUTTA, 86, '#222e3a'); t.rett(SINISTRA, 176, TUTTA, 2, '#5c7088'); }
      // e lampade, lampade, lampade
      for (let x = SINISTRA + 14, i = 0; x < DESTRA; x += 38, i++) if (x < 256 || x > 424) { t.rett(x, -SOPRA, 1, SOPRA + 40 + i % 3 * 6, '#3a4458'); t.rett(x - 2, 40 + i % 3 * 6, 5, 6, LUCE); t.rett(x - 1, 41 + i % 3 * 6, 2, 3, '#ffffff'); }
      salva('sfondo-lontano' + nome, t);
    }
    { // 2. Medio: il muro dei quadri, i cavi sul soffitto, le giacche di chi è di turno, e il varco in mezzo
      const t = new Scena(LARGO, FONDO), [VA, VB, VY] = fondo ? [204, 476, 40] : [232, 448, 46], MURO = fondo ? ['#5a4660', '#6a5470', '#3c2e44', '#7c6484'] : ['#4c6074', '#587086', '#34465a', '#7088a0'], Q = fondo ? ['#6c5468', '#46344a', '#94788c'] : ['#5c7a72', '#3a524e', '#8cb0a4'];
      // mattoni grandi fino in cima, e ogni tanto una trave di ferro con i suoi rivetti
      for (let y = -SOPRA, r = 0; y < PAVIMENTO; y += 15, r++) for (let x = SINISTRA - (r % 2) * 18, i = 0; x < DESTRA; x += 36, i++) { const n = dado(i, r + 9); t.rett(x, y, 36, 15, MURO[n % 5 ? 0 : 1]); t.rett(x, y, 36, 1, MURO[3]); t.rett(x, y + 14, 36, 1, MURO[2]); t.rett(x, y, 1, 15, MURO[2]); }
      for (const x of [-340, -176, 8, 196 - (fondo ? 30 : 0), 470 + (fondo ? 30 : 0), 664, 848, 1012]) { t.pezzo(NERO, q => { q.rett(x, -SOPRA, 16, SOPRA + PAVIMENTO, FERRO[0]); q.rett(x, -SOPRA, 3, SOPRA + PAVIMENTO, FERRO[2]); q.rett(x + 13, -SOPRA, 3, SOPRA + PAVIMENTO, FERRO[1]); }); for (let y = -SOPRA + 6; y < PAVIMENTO; y += 18) t.rett(x + 7, y, 2, 2, FERRO[2]); }
      const libero = (a, b) => b < VA - 26 || a > VB + 26;
      if (!fondo) {
        for (const [x, l, h, n] of [[-318, 86, 92, 1], [-150, 74, 92, 3], [34, 86, 92, 2], [494, 80, 92, 7], [690, 88, 92, 5], [874, 76, 92, 9]]) if (libero(x, x + l)) quadro(t, x, 66, l, h, n, Q);
        for (const [x, n] of [[-228, 3], [-66, 4], [128, 4], [584, 5], [786, 4], [958, 3]]) appesi(t, x, n, x + 700);
      } else {                                  // dalla Dinamo: bobine alte come il muro, e file di lampade che guardano lei
        for (const x of [-290, -110, 70, 560, 740, 920]) { t.pezzo(NERO, q => { q.rett(x, 40, 76, 146, RAME[0]); q.rett(x - 6, 34, 88, 9, FERRO[0]); q.rett(x - 6, 177, 88, 9, FERRO[0]); }); for (let y = 46; y < 176; y += 7) { t.rett(x, y, 76, 2, RAME[1]); t.rett(x + 8, y + 2, 16, 2, RAME[2]); } t.rett(x + 64, 43, 12, 134, RAME[1]); t.rett(x - 6, 34, 88, 2, FERRO[2]); }
        for (let x = SINISTRA + 12; x < DESTRA; x += 24) if (libero(x - 6, x + 6) && !(((x + 400) / 24 | 0) % 7 === 3)) bulbo(t, x, 24, 5);
      }
      // i cavi: uno per ogni casa di sopra
      for (let i = 0; i < 7; i++) { const y = -18 - i * 9 - (i % 2) * 3; for (let x = SINISTRA, k = 0; x < DESTRA; x += 164, k++) cavo(t, pende([x, y], [x + 164, y], 5 + (dado(k, i) % 9)), 4, i === 2 ? ['#a8323a', '', '#d8605c'] : i === 5 ? RAME : GOMMA); }
      for (let x = SINISTRA + 8; x < DESTRA; x += 164) t.pezzo(NERO, q => { q.rett(x - 8, -84, 16, 74, FERRO[0]); q.rett(x - 8, -84, 3, 74, FERRO[2]); });
      for (const y of [-150, -270, -360]) { t.pezzo(NERO, q => { q.rett(SINISTRA, y, TUTTA, 20, FERRO[1]); q.rett(SINISTRA, y, TUTTA, 3, FERRO[2]); }); for (let x = SINISTRA + 10; x < DESTRA; x += 20) { t.rett(x, y - 22, 2, 22, FERRO[0]); } t.rett(SINISTRA, y - 24, TUTTA, 2, FERRO[2]); for (let x = SINISTRA + 50; x < DESTRA; x += 110) bulbo(t, x, y + 32, 6, dado(x + 500, y + 400) % 4 > 0); }
      for (const [x, h] of [[-250, 60], [60, 44], [610, 52], [930, 40]]) for (const d of [0, 9, 18]) { cavo(t, [[x + d, -60], [x + d, h - d]], 4, d === 9 ? RAME : GOMMA); }
      // il varco: un arco di ferro imbullonato, con la riga gialla di chi dovrebbe fermarsi
      t.pezzo(NERO, q => { q.rett(VA - 22, VY - 20, VB - VA + 44, 22, FERRO[0]); q.rett(VA - 22, VY - 20, VB - VA + 44, 3, FERRO[2]); for (const x of [VA - 22, VB]) { q.rett(x, VY, 22, PAVIMENTO - VY, FERRO[0]); q.rett(x, VY, 4, PAVIMENTO - VY, FERRO[2]); q.rett(x + 18, VY, 4, PAVIMENTO - VY, FERRO[1]); } });
      for (let x = VA - 20; x < VB + 18; x += 16) t.poligono([[x + 6, VY - 8], [x + 14, VY - 8], [x + 8, VY - 1], [x, VY - 1]], OTTONE[0]); for (const x of [VA - 12, VB + 10]) for (let y = VY + 8; y < PAVIMENTO; y += 16) t.rett(x, y, 3, 3, FERRO[2]);
      for (let y = VY; y < PAVIMENTO; y++) for (let x = VA; x < VB; x++) t.px[(y + SOPRA) * t.l + x + t.lato] = null;
      if (fondo) for (let i = 0; i < 5; i++) bulbo(t, 340 + (i - 2) * 24, 12 - (2 - Math.abs(i - 2)) * 5, 8);         // la sua corona, anche sul muro
      else { t.pezzo(NERO, q => { q.rett(316, 4, 48, 24, '#f0e6cc'); q.rett(316, 26, 48, 2, '#b8a88c'); }); t.poligono([[342, 6], [332, 17], [339, 17], [336, 26], [348, 14], [341, 14]], '#b03440'); }
      lastre(t, fondo ? ['#54465c', '#5c4c64', '#342a3c', '#70607a', '#a89038'] : ['#485666', '#505f70', '#2e3946', '#64748a', '#a89038']);
      // cavi per terra, che vanno tutti verso il varco
      for (const [x0, y0, x1] of [[-120, 300, 262], [90, 250, 290], [600, 262, 400], [820, 310, 424]]) cavo(t, pende([x0, y0], [x1, PAVIMENTO + 4], 6), 4, GOMMA);
      for (const x of fondo ? [20, 660] : [-94, 22, 660, 772]) { t.rett(x, -60, 1, 118, NERO); t.pezzo(NERO, q => q.poligono([[x - 4, 56], [x + 5, 56], [x + 15, 66], [x - 14, 66]], FERRO[0])); bulbo(t, x, 70, 5); }
      salva('sfondo-medio' + nome, t);
    }
    { // 3. Vicino: cavi che pendono davanti a tutto, una ruota di valvola, la ringhiera
      const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = fondo ? ['#1e1626', '#3e2e4a', '#120d18'] : ['#18202a', '#344250', '#0e141b'], F = LARGO + 19, toni = [Q, , QL];
      cavo(t, pende([0, -40], [120, -SOPRA], 20), 6, toni, QS); cavo(t, pende([0, 16], [70, -SOPRA], 10), 9, toni, QS); cavo(t, pende([F, 30], [F - 80, -SOPRA], 14), 9, toni, QS); cavo(t, pende([F, -30], [F - 150, -SOPRA], 24), 6, toni, QS);
      t.pezzo(QS, q => { q.rett(0, 206, 72, 5, Q); q.rett(0, 228, 72, 4, Q); for (const x of [8, 66]) q.rett(x, 206, 5, 56, Q); }); t.rett(0, 206, 72, 1, QL);
      t.pezzo(QS, q => { q.ellisse(F - 24, 226, 22, 22, Q); }); t.ellisse(F - 24, 226, 16, 16, null); t.pezzo(QS, q => { for (let g = 20; g < 380; g += 60) q.linea(F - 24, 226, F - 24 + C(g) * 18, 226 + S(g) * 18, Q, 4); q.ellisse(F - 24, 226, 5, 5, Q); q.rett(F - 27, 246, 7, 16, Q); }); for (let g = 190; g < 290; g += 2) t.punto(F - 24 + C(g) * 21, 226 + S(g) * 21, QL);
      salva('sfondo-vicino' + nome, t);
    }
  }

  // Il piano della torre e lo stendardo. Le finestre stanno allo stesso posto delle altre, perché titolo.js ci accende sopra le sue
  {
    const t = new Tela(112, 56); t.rett(6, 0, 100, 56, '#4c6074'); for (let r = 0; r < 6; r++) for (let x = 6 + r % 2 * 9; x < 106; x += 18) { t.rett(x, r * 8, 1, 8, '#34465a'); t.rett(6, r * 8, 100, 1, '#34465a'); }
    t.pezzo(NERO, q => { q.rett(5, 2, 102, 5, RAME[0]); q.rett(5, 2, 102, 1, RAME[2]); }); for (let x = 12; x < 106; x += 8) t.rett(x, 3, 1, 4, RAME[1]);
    for (const x of [32, 68]) { t.pezzo(NERO, q => q.rett(x - 2, 12, 16, 24, FERRO[0])); t.rett(x, 14, 12, 20, '#262a45'); t.rett(x + 5, 14, 2, 20, NERO); t.rett(x, 23, 12, 1, NERO); }
    t.pezzo(NERO, q => q.ellisse(56, 25, 9, 9, FERRO[2])); t.ellisse(56, 25, 6, 6, '#1c2c3a'); for (let g = 0; g < 180; g += 45) t.linea(56 - C(g) * 6, 25 - S(g) * 6, 56 + C(g) * 6, 25 + S(g) * 6, FERRO[0]); t.rett(55, 24, 3, 3, LUCE);
    for (const x of [14, 92]) { t.pezzo(NERO, q => { q.rett(x, 12, 9, 28, '#5c7a72'); }); for (let y = 15; y < 38; y += 6) { t.rett(x + 2, y, 2, 3, LUCE); t.rett(x + 5, y, 2, 3, '#c8323c'); } }
    t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO); t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, FERRO[0]); q.rett(1, 46, 110, 2, FERRO[2]); q.rett(1, 53, 110, 2, FERRO[1]); }); for (let x = 6; x < 106; x += 10) t.rett(x, 50, 2, 2, FERRO[2]);
    salva('titolo-piano-ribalta-centrale', t);
    const s = new Tela(18, 32); s.pezzo(NERO, q => { q.poligono([[3, 4], [14, 4], [14, 29], [9, 24], [8, 24], [3, 29]], '#c07a2a'); q.rett(3, 4, 2, 23, '#7c4618'); }); s.pezzo(NERO, q => q.rett(1, 2, 16, 2, '#d8b484')); s.scritta(6, 11, ['..hh.', '.hh..', 'hhhhh', '..hh.', '.hh..'], { h: '#ffe08a' });
    salva('titolo-stendardo-ribalta-centrale', s);
  }
};
