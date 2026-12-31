// L'ufficio del Caporale: pareti di cartellini, l'orologio marcatempo, la scrivania e chi aspetta ancora il suo turno. Lo chiama disegna-quest.js
module.exports = ({ Tela, Scena, salva, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA }) => {
  const DESTRA = SINISTRA + TUTTA, W = ['#7e5638', '#b08050', '#4c3226', '#966a44'], V = ['#4c6656', '#6a8872', '#34483e'], MURO = ['#a09466', '#94885c', '#b4a878'], OTTONE = ['#d0a040', '#ffe08a', '#7a5a24'], CARTA = ['#f6ecd0', '#c0ae8c', '#b8323c', '#8a7c6c'];
  const CIFRE = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001'], cifra = (t, x, y, n, c, s = 1) => [...CIFRE[n]].forEach((p, j) => { if (p === '1') t.rett(x + j % 3 * s, y + Math.floor(j / 3) * s, s, s, c); });
  // Una rastrelliera: ogni tasca ha il suo cartellino. Quelli timbrati di rosso non escono più; ogni tanto una tasca è vuota, e non per molto
  const rastrelliera = (t, x, y, col, rig, da = 0) => {
    t.rett(x - 5, y - 5, col * 13 + 9, rig * 18 + 9, NERO); t.rett(x - 4, y - 4, col * 13 + 7, rig * 18 + 7, W[0]); t.rett(x - 4, y - 4, col * 13 + 7, 1, W[1]); t.rett(x - 1, y - 1, col * 13 + 1, rig * 18 + 1, W[2]);
    for (let j = 0; j < rig; j++) for (let i = 0; i < col; i++) {
      const X = x + i * 13, Y = y + j * 18, n = (i + j * 3 + da) % 8;
      if (n !== 5) { t.rett(X + 1, Y + 1, 10, 13, CARTA[0]); t.rett(X + 1, Y + 1, 10, 1, '#ffffff'); t.rett(X + 3, Y + 4, 6, 1, CARTA[3]); if (n % 3 === 0) t.rett(X + 3, Y + 6, 6, 3, CARTA[2]); else t.rett(X + 3, Y + 7, 4, 1, CARTA[3]); }
      t.rett(X, Y + 11, 12, 6, V[0]); t.rett(X, Y + 11, 12, 1, V[1]); t.rett(X, Y + 16, 12, 1, V[2]);
    }
  };
  const lampada = (t, x, y) => { t.rett(x, 8, 1, y - 18, NERO); t.pezzo(NERO, q => { q.rett(x - 2, y - 12, 5, 5, OTTONE[2]); q.poligono([[x - 7, y - 7], [x + 8, y - 7], [x + 17, y + 2], [x - 16, y + 2]], '#3f7a5c'); q.poligono([[x - 7, y - 7], [x - 3, y - 7], [x - 9, y + 2], [x - 16, y + 2]], '#2a5640'); q.rett(x - 16, y + 2, 34, 1, OTTONE[0]); }); t.pezzo(NERO, q => q.rett(x - 6, y + 4, 13, 3, '#ffe08a')); t.rett(x - 4, y + 5, 9, 1, '#fff6d0'); };
  const sedia = (q, x) => { q.rett(x - 9, 134, 3, 52, W[0]); q.rett(x + 6, 134, 3, 52, W[0]); q.rett(x - 9, 134, 18, 4, W[1]); q.rett(x - 9, 143, 18, 3, W[3]); q.rett(x - 9, 150, 18, 3, W[3]); q.rett(x - 10, 163, 21, 4, W[1]); q.rett(x - 10, 167, 21, 2, W[2]); q.rett(x - 6, 176, 13, 2, W[2]); };
  // Chi aspetta. Il primo ha il numero dopo quello esposto, e ci è quasi
  const OSSO = ['#e4dec8', '#a8a08c'], GENTE = {
    scheletro(t, x, n) {
      t.pezzo(NERO, q => { q.rett(x - 6, 146, 13, 18, '#5c4c68'); q.rett(x - 6, 146, 3, 18, '#40344c'); q.rett(x + 1, 146, 3, 9, OSSO[0]); for (const y of [148, 151, 154]) q.rett(x + 1, y, 4, 1, '#40344c'); });
      t.pezzo(NERO, q => { for (const d of [-4, 3]) { q.rett(x + d, 163, 7, 3, d < 0 ? '#40344c' : '#5c4c68'); q.rett(x + d + 4, 166, 3, 10, '#5c4c68'); q.rett(x + d + 5, 176, 2, 7, OSSO[1]); q.rett(x + d + 4, 182, 6, 3, '#3a2c28'); } });
      t.pezzo(NERO, q => { q.ellisse(x + 1, 138, 6, 6, OSSO[0]); q.rett(x - 2, 142, 8, 4, OSSO[0]); q.rett(x - 5, 136, 2, 4, OSSO[1]); q.rett(x + 1, 137, 2, 3, NERO); q.rett(x + 5, 137, 2, 3, NERO); for (const d of [0, 2, 4]) q.rett(x + d, 144, 1, 2, NERO); });
      t.pezzo(NERO, q => { q.rett(x - 4, 127, 9, 5, '#4a3c50'); q.rett(x - 4, 130, 9, 2, '#8a6a48'); q.rett(x - 8, 132, 17, 2, '#4a3c50'); });
      if (n) { t.pezzo(NERO, q => { q.linea(x - 4, 150, x + 6, 160, '#5c4c68', 3); q.rett(x + 7, 151, 9, 10, CARTA[0]); q.rett(x + 6, 159, 4, 3, OSSO[0]); }); cifra(t, x + 10, 153, n, CARTA[2]); }
      for (const [a, b, c, d] of [[-9, 135, -4, 133], [-9, 141, -5, 138], [-9, 147, -5, 143], [-8, 134, -6, 146]]) t.linea(x + a, b, x + c, d, '#c8c4d0');       // la ragnatela tra lui e lo schienale
    },
    vecchio(t, x) {                              // si è addormentato: la barba è arrivata a terra
      t.pezzo(NERO, q => { q.rett(x - 7, 147, 14, 17, '#6a5a44'); q.rett(x - 7, 147, 4, 17, '#4a3e30'); for (const d of [-5, 3]) { q.rett(x + d, 163, 7, 4, '#4a3e30'); q.rett(x + d + 3, 167, 4, 16, '#4a3e30'); q.rett(x + d + 2, 182, 7, 3, '#2a2224'); } });
      t.pezzo(NERO, q => { q.ellisse(x + 2, 142, 6, 6, '#d8a888'); q.rett(x - 4, 139, 3, 6, '#dcdce4'); q.rett(x + 4, 142, 3, 1, NERO); q.rett(x + 0, 142, 3, 1, NERO); });
      t.pezzo(NERO, q => { q.poligono([[x - 3, 145], [x + 8, 145], [x + 8, 160], [x + 6, 176], [x + 9, 185], [x - 1, 185], [x, 174], [x - 3, 160]], '#dcdce4'); q.linea(x, 150, x + 2, 180, '#a8a8b8'); q.linea(x + 5, 149, x + 4, 172, '#a8a8b8'); });
    },
    vestiti(t, x) {                              // di questo sono rimasti il cappello, la giacca e le scarpe
      t.pezzo(NERO, q => { q.poligono([[x - 7, 152], [x + 6, 150], [x + 9, 165], [x + 4, 172], [x - 8, 166]], '#8a4a3c'); q.poligono([[x - 7, 152], [x - 3, 151], [x - 3, 168], [x - 8, 166]], '#5c2e2a'); q.rett(x - 6, 146, 11, 5, '#b8a078'); q.rett(x - 9, 151, 17, 2, '#b8a078'); q.rett(x - 6, 149, 11, 2, '#5c2e2a'); }); t.pezzo(NERO, q => { q.rett(x - 7, 181, 6, 4, '#3a2c28'); q.rett(x + 2, 181, 6, 4, '#3a2c28'); });
    },
    valigia(t, x) { t.pezzo(NERO, q => { q.rett(x + 13, 170, 18, 15, '#8a5a38'); q.rett(x + 13, 170, 18, 3, '#b07c4c'); q.rett(x + 19, 167, 6, 2, '#5c3a24'); q.rett(x + 16, 170, 2, 15, '#5c3a24'); q.rett(x + 26, 170, 2, 15, '#5c3a24'); }); },
  };

  { // 1. Lontano: oltre il vetro, altre scrivanie. In fondo ce ne sono altre, e a ognuna qualcuno che scrive
    const t = new Scena(LARGO, ALTO); t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, '#1c2826');
    for (let r = 0; r < 6; r++) {                // dalla più lontana alla più vicina
      const z = 0.34 + r * 0.15, base = 74 + r * r * 2.6 + r * 7, passo = Math.round(74 * z), c = ['#26322e', '#2c3a34', '#34443c', '#3c4e44', '#46594c', '#506456'][r], b = ['#1c2624', '#202c28', '#24302c', '#283630', '#2c3c34', '#304238'][r];
      t.rett(60, base, 560, 90, b);
      for (let x = 340 - passo * (5 + Math.floor(3 / z)) + (r % 2 ? passo / 2 : 0); x < 640; x += passo) {
        if (x < 40) continue; const X = Math.round(x);
        t.ellisse(X, base - 13 * z, 5 * z, 5 * z, c); t.poligono([[X - 9 * z, base], [X - 6 * z, base - 9 * z], [X + 6 * z, base - 9 * z], [X + 9 * z, base]], c);
        t.rett(X - 15 * z, base, 30 * z, Math.max(1, 3 * z), ['#4a4434', '#544c38', '#5e543c', '#685c40', '#746648', '#80704e'][r]); t.rett(X - 13 * z, base + 3 * z, 26 * z, 14 * z, b);
        t.rett(X + 8 * z, base - 7 * z, Math.max(2, 5 * z), Math.max(1, 3 * z), ['#a8904c', '#b89c50', '#c8a854', '#d8b45a', '#e8c464', '#f4d470'][r]);
      }
    }
    for (let y = 8, z = 0.5; y < 60; y += 12, z += 0.24) for (let x = 340 - 76 * 4; x < 640; x += 76) t.rett(x + (z * 40 % 38), 66 - y, 16 * z, 1, '#8a8456');      // le file di luci sul soffitto
    salva('sfondo-lontano-ufficio', t);
  }
  { // 2. Medio: la parete dei cartellini, il vetro in mezzo, il marcatempo, la scrivania e la fila delle sedie
    const t = new Scena(LARGO, FONDO), [VA, VB, VY] = [262, 418, 46];
    for (let x = SINISTRA; x < DESTRA; x += 16) { t.rett(x, 12, 16, PAVIMENTO - 12, MURO[x / 16 & 1]); t.rett(x, 12, 1, PAVIMENTO - 12, MURO[2]); }
    t.rett(SINISTRA, 126, TUTTA, 60, V[0]); t.rett(SINISTRA, 125, TUTTA, 1, NERO); t.rett(SINISTRA, 126, TUTTA, 3, V[1]); t.rett(SINISTRA, 129, TUTTA, 1, V[2]); t.rett(SINISTRA, 178, TUTTA, 8, V[2]); t.rett(SINISTRA, 178, TUTTA, 1, V[1]);      // lo smalto verde degli uffici, fino ad altezza di spalla
    for (const [x, c] of [[-392, 15], [-184, 14], [14, 15], [474, 15], [682, 14], [878, 15]]) rastrelliera(t, x, 27, c, 5);
    // più su, dove arriva solo la scala: altri cartellini, a perdita d'occhio
    for (let y = -SOPRA; y < 0; y += 102) { t.rett(SINISTRA, y, TUTTA, 102, W[2]); for (let x = SINISTRA + 8; x < DESTRA - 30; x += 148) rastrelliera(t, x, y + 7, 11, 5); }
    t.pezzo(NERO, q => { q.rett(SINISTRA, 0, TUTTA, 12, W[0]); q.rett(SINISTRA, 0, TUTTA, 2, W[1]); q.rett(SINISTRA, 9, TUTTA, 3, W[2]); });
    for (const x of [150, 520]) t.pezzo(NERO, q => { for (const d of [0, 26]) { q.rett(x + d, -SOPRA, 4, SOPRA, W[3]); q.rett(x + d, -SOPRA, 1, SOPRA, W[1]); } for (let y = -SOPRA + 8; y < 0; y += 17) q.rett(x + 3, y, 24, 3, W[1]); });
    // il vetro: dentro non si disegna niente, così si vede lo strato dietro
    t.pezzo(NERO, q => { q.rett(VA - 10, VY - 10, VB - VA + 20, 142, W[0]); q.rett(VA - 10, VY - 10, VB - VA + 20, 2, W[1]); q.rett(VA - 10, VY - 10, 2, 142, W[1]); q.rett(VB + 7, VY - 10, 3, 142, W[2]); });
    for (let y = VY; y < PAVIMENTO; y++) for (let x = VA; x < VB; x++) if ((x - VA) % 52 < 49 || x > VB - 5) t.px[(y + SOPRA) * t.l + x + t.lato] = null;
    for (const x of [VA + 49, VA + 101]) { t.rett(x - 1, VY, 1, 140, NERO); t.rett(x, VY, 3, 140, W[3]); t.rett(x + 3, VY, 1, 140, NERO); }
    // il numero che si sta servendo
    t.rett(330, 12, 1, 8, NERO); t.rett(350, 12, 1, 8, NERO); t.pezzo(NERO, q => { q.rett(322, 18, 37, 25, V[2]); q.rett(322, 18, 37, 2, V[1]); q.rett(326, 22, 29, 18, '#1a1420'); }); cifra(t, 337, 24, 3, '#ff6a5a', 3);
    // il marcatempo: la cassa di legno, il quadrante, la fessura e la leva. Segna sempre l'ora di cominciare
    t.pezzo(NERO, q => { q.rett(212, 40, 42, 146, W[0]); q.rett(212, 40, 3, 146, W[1]); q.rett(250, 40, 4, 146, W[2]); q.poligono([[208, 40], [213, 30], [252, 30], [258, 40]], W[3]); q.rett(208, 38, 50, 3, W[1]); q.rett(209, 176, 48, 10, W[3]); q.rett(218, 134, 30, 36, W[2]); });
    t.pezzo(NERO, q => q.ellisse(232.5, 62, 17, 17, OTTONE[0])); t.ellisse(232.5, 62, 14, 14, '#fbf4e4'); for (let k = 0; k < 12; k++) t.rett(232.5 + Math.cos(k * Math.PI / 6) * 12 - 0.5, 62 + Math.sin(k * Math.PI / 6) * 12 - 0.5, k % 3 ? 1 : 2, k % 3 ? 1 : 2, NERO); t.linea(232, 62, 225, 58, NERO, 2); t.linea(232, 62, 232, 52, NERO, 2); t.rett(231, 61, 3, 3, CARTA[2]);
    t.pezzo(NERO, q => { q.rett(219, 88, 28, 36, OTTONE[0]); q.rett(219, 88, 28, 2, OTTONE[1]); q.rett(219, 122, 28, 2, OTTONE[2]); }); t.rett(223, 95, 20, 4, NERO); t.rett(227, 90, 11, 8, CARTA[0]); t.rett(229, 92, 7, 1, CARTA[3]); t.rett(229, 94, 4, 2, CARTA[2]); cifra(t, 225, 106, 0, NERO, 2); cifra(t, 234, 106, 1, NERO, 2);
    t.pezzo(NERO, q => { q.linea(248, 108, 262, 92, '#a8b0c4', 3); q.ellisse(263, 90, 4, 4, CARTA[2]); }); t.rett(261, 88, 2, 2, '#ff9a90'); for (const y of [142, 151, 160]) t.rett(222, y, 22, 2, W[0]);
    // la bacheca del buon esempio: il lavoratore del mese è sempre lui
    t.pezzo(NERO, q => { q.rett(431, 52, 30, 38, OTTONE[0]); q.rett(431, 52, 30, 2, OTTONE[1]); q.rett(434, 56, 24, 30, '#5c7a6c'); q.poligono([[435, 86], [438, 77], [455, 77], [457, 86]], '#b08a48'); }); t.pezzo(NERO, q => { q.ellisse(446, 71, 5, 5, '#d8a080'); q.rett(441, 62, 11, 5, '#3a2c34'); q.rett(438, 66, 17, 2, '#3a2c34'); }); t.rett(442, 73, 9, 2, '#2c2228'); t.rett(444, 76, 5, 1, '#ffffff'); t.pezzo(NERO, q => { q.rett(438, 93, 16, 5, OTTONE[1]); });
    t.pezzo(NERO, q => { q.rett(445, 104, 3, 80, W[0]); q.rett(438, 183, 17, 3, W[2]); for (const d of [-9, 6]) { q.linea(446, 112, 446 + d, 104, W[1], 2); } q.poligono([[434, 112], [440, 108], [444, 114], [443, 150], [434, 150]], '#6a4a58'); q.poligono([[449, 108], [458, 112], [457, 142], [450, 142]], '#5a6a50'); });      // l'appendiabiti: due cappotti che nessuno è tornato a riprendere
    // le sedie, e chi ci è rimasto
    const SEDIE = [...[-376, -200, 526, 702, 878].flatMap(x => [[x, 'scheletro'], [x + 36, 'vestiti'], [x + 72], [x + 108, 'vecchio']]), [-28], [32, 'vestiti'], [68], [104, 'vecchio'], [140, 'valigia'], [184, 'scheletro', 4], [490]];
    t.pezzo(NERO, q => { for (const [x] of SEDIE) sedia(q, x); }); for (const [x, chi, n] of SEDIE) if (chi) GENTE[chi](t, x, n);
    // il pavimento: linoleum a scacchi, con la striscia gialla che non si deve passare
    { const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90), L = ['#8c8a72', '#6a7262']; let y0 = PAVIMENTO;
      for (let r = 0; y0 < FONDO; r++) { const y1 = Math.min(FONDO, y0 + 7 + r * 3); for (let y = y0; y < y1; y++) for (let i = -18; i < 18; i++) { const a = Math.max(SINISTRA, 2 * Math.round(X(i * 48, y & ~1) / 2)), b = Math.min(DESTRA, 2 * Math.round(X((i + 1) * 48, y & ~1) / 2)); if (b > a) t.rett(a, y, b - a, 1, y === y0 ? '#4a5046' : L[(i + r) & 1]); } y0 = y1; }
      for (let y = 206; y < 212; y++) { t.rett(SINISTRA, y, TUTTA, 1, y === 206 || y === 211 ? '#6a5a30' : '#c8a040'); } for (const [x, l] of [[-290, 26], [20, 18], [176, 30], [330, 22], [512, 34], [640, 12], [890, 28]]) t.rett(x, 207, l, 4, '#8c8a72'); }
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, '#3a4038');
    // la scrivania: massiccia, con le pile di contratti, il timbro piccolo, il calamaio e la lampada
    t.pezzo(NERO, q => { q.rett(276, 156, 128, 36, W[0]); q.rett(276, 156, 128, 2, W[2]); q.rett(270, 148, 140, 8, W[1]); q.rett(270, 154, 140, 2, W[3]); q.rett(276, 188, 128, 4, W[2]); for (const x of [282, 366]) { q.rett(x, 162, 32, 11, W[3]); q.rett(x, 175, 32, 11, W[3]); } q.rett(318, 162, 44, 24, W[2]); });
    for (const x of [282, 366]) for (const y of [162, 175]) { t.rett(x, y + 11, 32, 1, NERO); t.rett(x + 13, y + 4, 6, 3, OTTONE[0]); t.rett(x + 13, y + 4, 6, 1, OTTONE[1]); }
    t.pezzo(NERO, q => { q.rett(278, 124, 23, 24, CARTA[0]); q.rett(276, 134, 24, 3, CARTA[1]); q.rett(304, 134, 22, 14, CARTA[0]); }); for (let y = 126; y < 148; y += 3) t.rett(278, y, 23, 1, y % 2 ? CARTA[1] : '#ffffff'); for (let y = 136; y < 148; y += 3) t.rett(304, y, 22, 1, CARTA[1]); t.rett(284, 121, 9, 3, CARTA[2]);
    t.pezzo(NERO, q => { q.poligono([[332, 146], [350, 146], [352, 148], [330, 148]], CARTA[0]); q.rett(356, 141, 13, 7, W[1]); q.rett(356, 146, 13, 2, CARTA[2]); q.rett(360, 135, 5, 6, '#5c1c26'); q.ellisse(362, 132, 4, 4, '#8e2c34'); }); t.rett(360, 130, 2, 1, '#ffffff');
    t.pezzo(NERO, q => { q.rett(386, 145, 13, 3, OTTONE[0]); q.rett(392, 130, 2, 15, OTTONE[2]); q.poligono([[384, 131], [387, 122], [400, 122], [403, 131]], '#3f7a5c'); q.rett(386, 131, 15, 2, '#ffe08a'); });
    for (const x of [-120, 100, 580, 800]) lampada(t, x, 96);
    // per terra: numeretti caduti, e un'impronta di timbro venuta male
    for (const [x, y] of [[60, 222], [214, 238], [470, 218], [606, 240], [-110, 226], [812, 232], [380, 262]]) { t.pezzo(NERO, q => q.poligono([[x, y], [x + 11, y - 2], [x + 13, y + 4], [x + 2, y + 6]], CARTA[0])); t.linea(x + 3, y + 3, x + 9, y + 2, CARTA[2]); }
    salva('sfondo-medio-ufficio', t);
  }
  { // 3. Vicino: uno spillone con i contratti infilzati, i cartellini che pendono e lo schedario con un cassetto rimasto aperto
    const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = ['#1c2220', '#3c4a42', '#101412'], F = LARGO + 19;
    const cartello = (x, y) => { t.rett(x + 7, -SOPRA, 1, y + SOPRA, QS); t.pezzo(QS, q => { q.poligono([[x, y + 4], [x + 4, y], [x + 12, y], [x + 16, y + 4], [x + 16, y + 26], [x, y + 26]], Q); q.linea(x + 1, y + 4, x + 4, y + 1, QL); }); t.rett(x + 7, y + 3, 2, 2, QS); t.rett(x + 3, y + 10, 10, 2, QL); t.rett(x + 3, y + 15, 7, 2, QL); };
    cartello(8, 20); cartello(30, -12); cartello(52, 34); cartello(F - 84, 6); cartello(F - 60, 30);
    t.rett(0, 238, 72, 24, Q); t.rett(0, 238, 72, 2, QL); t.rett(33, 178, 2, 60, Q); t.rett(33, 178, 1, 60, QL); t.poligono([[33, 178], [34, 170], [35, 178]], QL);
    t.pezzo(QS, q => { for (const [y, a, l] of [[198, 16, 38], [204, 20, 32], [210, 14, 40], [216, 18, 34], [222, 15, 40], [228, 19, 32]]) { q.rett(a, y, l, 5, Q); q.rett(a, y, l, 1, QL); } });
    t.pezzo(QS, q => { q.rett(F - 44, 214, 45, 48, Q); q.rett(F - 44, 214, 45, 2, QL); q.rett(F - 44, 214, 2, 48, QL); q.rett(F - 70, 228, 30, 26, Q); q.rett(F - 70, 228, 30, 2, QL); for (let i = 0; i < 5; i++) q.rett(F - 67 + i * 5, 220 - i % 2 * 3, 4, 9, Q); });      // basso: chi sta in fondo alla fila dei nemici deve restare visibile
    for (const y of [214, 236]) { t.rett(F - 28, y + 8, 14, 3, QL); t.rett(F - 42, y + 21, 42, 1, QS); } t.rett(F - 62, 238, 14, 3, QL);
    salva('sfondo-vicino-ufficio', t);
  }
};
