// Gli sfondi della cima e i quadri dei finali. Lo chiama disegna-cima.js
module.exports = ({ Tela, Scena, STILI, figura, salva, dado, mura, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, DESTRA, TUTTA }) => {
  const LUCE = ['#ffb347', '#ffe08a', '#c8702c'], PIETRA = [['#626a92', '#7c84ac'], ['#5a6188', '#737ba2'], ['#6b739c', '#868eb6']], GIUNTO = '#343a5c';
  // Una rampa che sale verso lato (1 a destra, -1 a sinistra), vista di fianco: n gradini larghi l e alti h, dal basso. Sotto non c'è niente
  const rampa = (t, x, y, n, lato, l, h, [c, su, giu], contorno = NERO) => t.pezzo(contorno, q => { for (let i = 0; i < n; i++) { const X = lato > 0 ? x + i * l : x - (i + 1) * l, Y = y - (i + 1) * h; q.rett(X, Y, l + 1, h * 2, c); q.rett(X, Y, l + 1, Math.max(1, h >> 2), su); q.rett(X, Y + h * 2 - Math.max(1, h >> 2), l + 1, Math.max(1, h >> 2), giu); } });
  const catena = (t, x, da, a, [c, s], m = 3) => { for (let y = da; y < a; y += m * 2 + 1) { t.rett(x - (m >> 1), y, m, m + 1, c); t.rett(x, y + m + 1, 1, m, s); } };
  const stelle = (t, quante, fino, toni, seme) => { for (let k = 0; k < quante; k++) { const m = 1 + (k % 9 === 0); t.rett(SINISTRA + dado(k, seme) / 100 * TUTTA + dado(k, seme + 1) / 7, -SOPRA + dado(k, seme + 2) / 100 * (SOPRA + fino) + dado(k, seme + 3) / 20, m, m, toni[k % 3 ? 1 : 0]); } };
  const colli = (t, c, base, alto, passo, n, fino) => { for (let x = SINISTRA; x < DESTRA; x++) { const y = Math.round(base - alto * (0.5 + 0.5 * Math.sin(x / passo + n)) - alto * 0.3 * Math.sin(x / passo * 2.3 + n * 2)); t.rett(x, y, 1, fino - y, c); } };
  const nube = (t, x, y, l, c) => { t.rett(x, y, l, 5, c); t.rett(x + 12, y - 4, l - 40, 4, c); t.rett(x + 9, y + 5, l - 30, 3, c); };
  // Il villaggio, piccolissimo: due file di tetti, la fontana, il cimitero di lato. accese: quante finestre
  const paese = (t, cx, y, accese) => {
    t.ellisse(cx, y + 6, 74, 14, '#2b3560'); t.linea(cx - 96, y + 18, cx + 104, y + 1, '#3a4470', 2); t.linea(cx - 4, y + 17, cx + 12, y - 8, '#3a4470', 2);
    [[-52, 1], [-40, -4], [-29, 5], [-19, -3], [-9, 8], [4, -5], [16, 4], [27, -3], [37, 6], [49, 0], [-36, 12], [23, 12]].forEach(([u, v], i) => {
      const X = cx + u, Y = y + v; t.rett(X, Y, 8, 6, '#4a5078'); t.poligono([[X - 1, Y], [X + 2, Y - 4], [X + 6, Y - 4], [X + 8, Y]], ['#74404e', '#3e4a7e', '#4a6450'][i % 3]); t.rett(X + 2, Y + 2, 2, 2, i % 12 < accese || (accese > 5 && i % 2) ? '#ffd45a' : '#23284a'); if (accese > 5 && i % 3 === 0) t.rett(X + 5, Y + 2, 2, 2, '#ffb347');
    });
    for (const [u, v] of [[-66, 3], [-61, 7], [-70, 9], [61, 6], [66, 2], [70, 9], [57, 12]]) t.poligono([[cx + u, y + v - 7], [cx + u + 3, y + v], [cx + u - 3, y + v]], '#1f2a4c');
    t.rett(cx - 1, y + 2, 4, 3, '#7f93c4');
  };
  // Una porta da sola, senza muro. apre: quanto è aperta, e da lì esce la luce
  const porta = (t, x, y, l, h, { apre = 0, legno = ['#6e4a34', '#4c3228', '#8a6244'], stipite = ['#8088b0', '#a9b0d6', '#525a84'], luce = LUCE } = {}) => {
    t.pezzo(NERO, q => { q.rett(x - 4, y - h - 3, l + 8, h + 3, stipite[0]); q.ellisse(x + l / 2 - 0.5, y - h, l / 2 + 4, l / 3, stipite[0]); q.rett(x - 4, y - h, 2, h, stipite[1]); q.rett(x + l + 2, y - h, 2, h, stipite[2]); });
    t.ellisse(x + l / 2 - 0.5, y - h + 1, l / 2, l / 3 - 2, apre ? luce[0] : legno[0]); t.rett(x, y - h, l, h, apre ? luce[0] : legno[0]);
    if (apre) { t.rett(x + 3, y - h + 2, l - 6, h - 2, luce[1]); const m = Math.round(l * (1 - apre)); t.pezzo(NERO, q => q.poligono([[x, y - h - l / 6], [x + m, y - h + 2], [x + m, y - 3], [x, y]], legno[0])); t.linea(x + m - 2, y - h + 5, x + m - 2, y - 6, legno[2]); }
    else { for (let d = 4; d < l; d += 5) t.rett(x + d, y - h - 1, 1, h, legno[1]); for (const k of [0.25, 0.7]) t.rett(x, y - h + h * k, l, 2, '#7c839c'); t.rett(x + l - 5, y - h / 2, 2, 3, '#e0b050'); }
  };
  const lanterna = (t, x, y, accesa = true) => t.pezzo(NERO, q => { q.rett(x - 5, y - 12, 10, 12, accesa ? LUCE[0] : '#262a45'); if (accesa) q.rett(x - 2, y - 9, 4, 7, LUCE[1]); q.poligono([[x - 7, y - 12], [x, y - 18], [x + 7, y - 12]], '#4a5078'); q.rett(x - 6, y, 12, 2, '#4a5078'); });
  const paioDiStivali = (t, x, y, c = ['#6e4630', '#4a2e24', '#94643f'], giu) => { if (giu) return t.pezzo(NERO, q => { q.rett(x, y - 6, 15, 5, c[0]); q.rett(x, y - 6, 15, 1, c[2]); q.rett(x + 12, y - 11, 5, 11, c[0]); q.rett(x - 1, y - 6, 2, 5, c[1]); }); for (const d of [0, 9]) t.pezzo(NERO, q => { q.rett(x + d, y - 14, 6, 13, c[0]); q.rett(x + d, y - 14, 2, 13, c[1]); q.rett(x + d - 1, y - 15, 8, 3, c[2]); q.rett(x + d, y - 5, 9, 4, c[0]); q.rett(x + d, y - 1, 9, 1, NERO); }); };
  const bagaglio = (t, x, y, l, h, c) => t.pezzo(NERO, q => { q.rett(x, y - h, l, h, c[0]); q.rett(x, y - h, l, 2, c[2]); q.rett(x, y - 3, l, 3, c[1]); q.rett(x + 4, y - h, 3, h, c[1]); q.rett(x + l - 7, y - h, 3, h, c[1]); q.rett(x + l / 2 - 4, y - h - 3, 8, 3, c[1]); });
  // Il pavimento: file di lastre sempre più alte, con le fughe verso il centro
  const lastre = (t, toni, giunto, orlo) => {
    t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, giunto); t.rett(SINISTRA, PAVIMENTO, TUTTA, 3, orlo);
    let y = PAVIMENTO + 4; const verso = v => 1 + (v - PAVIMENTO) / 90;
    [9, 12, 15, 18, 22, 26, 30, 34, 38, 42, 46].forEach((h, r) => { for (let i = -20; i < 21; i++) { const a = i * 40 + (r % 2 ? 20 : 0), b = a + 38, [c, su] = toni[dado(i + 40, r) % toni.length], u = 340 + a * verso(y), l = (b - a) * verso(y); if (u > DESTRA || u + l * 1.6 < SINISTRA) continue; t.poligono([[u, y], [340 + b * verso(y), y], [340 + b * verso(y + h - 1), y + h - 1], [340 + a * verso(y + h - 1), y + h - 1]], c); t.rett(Math.round(u), y, Math.floor(l), 1, su); if (dado(i, r + 50) < 14) { t.linea(u + l * 0.3, y + 2, u + l * 0.5, y + h * 0.6, giunto); t.linea(u + l * 0.5, y + h * 0.6, u + l * 0.45, y + h - 2, giunto); } } y += h; });
  };

  for (const fondo of [false, true]) {
    const nome = fondo ? '-cima-fondo' : '-cima', CIELO = fondo ? '#2a1c40' : '#1d2350', VELO = fondo ? '#3a2850' : '#262e62';
    { // 1. Lontano: la notte, le rampe appese al niente, e in fondo alla valle il villaggio
      const t = new Scena(LARGO, ALTO);
      t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, CIELO);
      stelle(t, 150, 90, fondo ? ['#d8b8c8', '#6e5080'] : ['#dfe6ff', '#6472ac'], 11);
      for (const [x, y, l] of [[-330, -60, 130], [-90, -190, 150], [110, 26, 120], [420, -20, 160], [700, -120, 130], [860, 40, 140], [180, -330, 140], [560, -290, 120], [-260, 50, 110]]) nube(t, x, y, l, VELO);
      const [A, B, D] = fondo ? ['#241736', '#1c132e', '#2c1e42'] : ['#1a2048', '#171c40', '#222a56'];
      colli(t, A, 112, 40, 90, 1, ALTO); colli(t, B, 128, 22, 54, 4, ALTO); t.rett(SINISTRA, 126, TUTTA, ALTO - 126, B);
      for (let x = SINISTRA; x < DESTRA; x += 3) { const v = dado(x, 21); if (v < 60) t.rett(x, 128 + v % 40, 4 + v % 7, 1, D); }
      if (fondo) paese(t, 226, 136, 2); else paese(t, 326, 148, 9);
      const FAR = fondo ? ['#3c2c58', '#523c70', '#2c2044'] : ['#2f3870', '#434e8c', '#232a58'], MED = fondo ? ['#54406e', '#705888', '#3a2a52'] : ['#465088', '#5e6aa4', '#30386a'], CH = fondo ? ['#6a5484', '#3a2a52'] : ['#56629a', '#30386a'];
      // le rampe più lontane, piccole e scure, e quelle in mezzo, con le catene che le reggono da non si sa dove
      for (const [x, y, n, v] of [[-300, 88, 9, 1], [-120, -30, 8, -1], [150, -100, 9, 1], [470, 70, 7, 1], [620, -40, 9, -1], [900, 60, 9, -1], [760, -180, 8, 1], [-200, -230, 9, 1], [330, -250, 8, -1], [540, -350, 8, 1], [30, -340, 8, 1], [960, -300, 9, -1]]) { rampa(t, x, y, n, v, 7, 4, FAR, CIELO); catena(t, x + v * n * 7 - v * 4, -SOPRA, y - n * 4, [FAR[1], FAR[0]], 2); t.rett(x + v * n * 7 - (v > 0 ? 0 : 16), y - n * 4, 17, 5, FAR[0]); t.rett(x + v * n * 7 - (v > 0 ? 0 : 16), y - n * 4, 17, 1, FAR[1]); }
      for (const [x, y, n, v] of [[-240, 10, 9, 1], [60, 98, 8, -1], [612, 104, 9, 1], [820, -60, 9, -1], [240, -170, 9, -1], [430, -130, 9, 1], [-60, -300, 9, 1], [680, -320, 9, -1]]) {
        const X = x + v * n * 11, Y = y - n * 7;
        catena(t, X + v * 12, -SOPRA, Y, CH); catena(t, x + v * 8, -SOPRA, y - 12, CH); rampa(t, x, y, n, v, 11, 7, MED); t.pezzo(NERO, q => { q.rett(v > 0 ? X : X - 34, Y, 34, 8, MED[0]); q.rett(v > 0 ? X : X - 34, Y, 34, 2, MED[1]); q.rett(v > 0 ? X : X - 34, Y + 6, 34, 2, MED[2]); });
        if (dado(x + 500, 3) < 55) porta(t, (v > 0 ? X + 10 : X - 24), Y, 14, 24, { stipite: [MED[0], MED[1], MED[2]], legno: [MED[2], CIELO, MED[1]] });
      }
      if (!fondo) {                             // la porta in cima: l'unica con la luce, e l'ultima rampa per arrivarci
        rampa(t, 226, 128, 8, 1, 10, 6, ['#5a659c', '#7883bc', '#3c4678']); catena(t, 306, -SOPRA, 80, ['#6c78b0', '#3c4678']); catena(t, 372, -SOPRA, 80, ['#6c78b0', '#3c4678']);
        t.pezzo(NERO, q => { q.rett(304, 80, 72, 10, '#5a659c'); q.rett(304, 80, 72, 2, '#8b96cc'); q.rett(304, 87, 72, 3, '#3c4678'); q.poligono([[316, 90], [364, 90], [350, 99], [338, 104], [328, 98]], '#3c4678'); });
        porta(t, 328, 80, 24, 34, { apre: 0.45 }); t.poligono([[332, 80], [352, 80], [358, 83], [326, 83]], LUCE[1]);
      } else for (const [x, y, l, a] of [[250, 30, 14, 9], [276, 66, 9, 6], [420, 52, 12, 8], [400, 12, 8, 6], [214, 84, 8, 5], [452, 96, 9, 6], [300, -20, 12, 8], [380, -60, 14, 8]]) t.pezzo(NERO, q => { q.rett(x, y, l, a, MED[0]); q.rett(x, y, l, 2, MED[1]); });      // pezzi di scala che stanno ancora cadendo
      salva('sfondo-lontano' + nome, t);
    }
    { // 2. Medio
      const t = new Scena(LARGO, FONDO);
      if (!fondo) {                             // il pianerottolo: il parapetto rotto in mezzo, due rampe che salgono ai lati, e ciò che hanno lasciato gli altri
        const M = ['#666e98', '#858db6', '#454c74'];
        for (const [x, v] of [[-84, -1], [764, 1]]) rampa(t, x, PAVIMENTO + 2, 26, v, 17, 13, M);
        for (const [da, a] of [[-60, 214], [466, 740]]) {
          for (let x = da + 14; x < a - 8; x += 17) t.pezzo(NERO, q => { q.rett(x, 162, 6, 22, M[0]); q.rett(x, 162, 2, 22, M[2]); q.rett(x - 2, 170, 10, 6, M[0]); q.rett(x - 2, 170, 10, 1, M[1]); });
          t.pezzo(NERO, q => { q.rett(da, 154, a - da, 8, M[0]); q.rett(da, 154, a - da, 2, M[1]); q.rett(da, 160, a - da, 2, M[2]); q.rett(da, 180, a - da, 8, M[0]); q.rett(da, 180, a - da, 1, M[1]); });
        }
        // dove si è rotto, i ferri e i pezzi per terra
        for (const [x, y, l, a] of [[218, 178, 16, 9], [238, 182, 9, 6], [448, 179, 14, 8], [432, 183, 9, 5]]) t.pezzo(NERO, q => { q.rett(x, y, l, a, M[0]); q.rett(x, y, l, 2, M[1]); });
        for (const x of [-150, 60, 590, 800]) { t.pezzo(NERO, q => { q.rett(x - 10, 146, 20, 42, M[0]); q.rett(x - 10, 146, 5, 42, M[2]); q.rett(x + 7, 146, 3, 42, M[1]); q.rett(x - 13, 140, 26, 7, M[0]); q.rett(x - 13, 140, 26, 2, M[1]); }); lanterna(t, x, 138); }
        lastre(t, PIETRA, GIUNTO, '#a9b0d6');
        // i pilastri rotti in alto, con le catene: reggono il pianerottolo dal cielo
        for (const x of [-250, 6, 654, 930]) { catena(t, x, -SOPRA, 160, ['#8088b0', '#454c74'], 5); t.pezzo(NERO, q => { q.ellisse(x, 160, 5, 5, M[1]); q.ellisse(x, 160, 2, 2, GIUNTO); }); }
        // paia di stivali sul parapetto, uno per ognuno che è salito. E le valigie di chi pensava di restare
        for (const [x, giu] of [[86, 0], [112, 0], [140, 1], [170, 0], [488, 0], [516, 0], [546, 1], [620, 0], [646, 0], [676, 0], [706, 0], [-40, 0], [-14, 0], [22, 0], [-190, 0]]) paioDiStivali(t, x, x === -190 ? 186 : 154, [['#6e4630', '#4a2e24', '#94643f'], ['#4a4a5c', '#30303f', '#6c6c84'], ['#6a3038', '#451e28', '#94505a']][dado(x + 300, 5) % 3], giu);
        bagaglio(t, -132, 194, 34, 22, ['#7a5236', '#52362a', '#a07048']); bagaglio(t, -124, 172, 24, 14, ['#4a5a86', '#303c60', '#6c7cac']); bagaglio(t, 832, 194, 36, 20, ['#74404e', '#4c2834', '#9c5c68']);
      } else {                                  // l'ultimo piano: la terrazza sopra a tutto, con i merli grandi come case, e la porta spalancata sul niente
        const M = ['#6a6490', '#8a84ae', '#48426a'], T = M => [[M[0], M[1]], ['#625c86', '#7e78a2'], ['#736d9a', '#928cb6']];
        for (let x = -390, k = 0; x < DESTRA; x += 118, k++) {
          if (x > 190 && x < 420) continue;                      // qui non c'è muro: si vede quanto è lontano il paese
          const su = [88, 78, 96, 84][k % 4], rotto = k % 5 === 2;
          mura(t, q => q.poligono([[x + 400, su + 408 + (rotto ? 26 : 0)], [x + 440, su + 408 + (rotto ? 12 : 0)], [x + 476, su + 408], [x + 476, 596], [x + 400, 596]], '#ffffff'), T(M), '#38325a', { alto: 14, largo: 26, ox: x + 400, oy: 400 });
          t.rett(x, su + (rotto ? 30 : 2), 6, 184 - su - (rotto ? 30 : 0), M[2]); if (!rotto) t.pezzo(NERO, q => { q.rett(x - 4, su - 5, 84, 8, M[0]); q.rett(x - 4, su - 5, 84, 2, M[1]); });
        }
        t.pezzo(NERO, q => { q.rett(SINISTRA, 158, 612, 30, M[0]); q.rett(SINISTRA, 158, 612, 3, M[1]); q.rett(468, 158, 612, 30, M[0]); q.rett(468, 158, 612, 3, M[1]); }); for (let x = SINISTRA; x < DESTRA; x += 29) if (x < 200 || x > 470) { t.rett(x, 162, 1, 12, '#38325a'); t.rett(x + 14, 175, 1, 11, '#38325a'); } for (const a of [SINISTRA, 468]) t.rett(a, 174, 612, 1, '#38325a');
        lastre(t, T(M), '#38325a', '#b0a8cc');
        // la porta: dietro si vede solo buio, e sopra ci sono due posti vuoti, larghi come una moneta
        mura(t, q => { q.rett(340 - 56 + 400, 40 + 408, 112, 148, '#ffffff'); q.ellisse(740, 448, 56, 26, '#ffffff'); }, T(M), '#38325a', { alto: 12, largo: 24, ox: 684, oy: 400 });
        t.pezzo(NERO, q => { q.ellisse(339.5, 78, 32, 24, '#b0a8cc'); q.rett(308, 78, 64, 110, '#b0a8cc'); }); t.ellisse(339.5, 80, 26, 20, '#0b0814'); t.rett(314, 80, 52, 108, '#0b0814');
        for (const y of [92, 116, 140, 164]) for (const x of [308, 366]) t.rett(x, y, 6, 1, '#6a6490');
        for (const x of [322, 344]) t.pezzo(NERO, q => { q.ellisse(x + 5, 36, 7, 7, '#48426a'); q.ellisse(x + 5, 36, 5, 5, '#1c1430'); });
        t.pezzo(NERO, q => { q.poligono([[372, 78], [402, 70], [402, 192], [372, 188]], '#6e4a34'); q.poligono([[372, 78], [378, 76], [378, 189], [372, 188]], '#4c3228'); for (const y of [96, 150]) q.poligono([[372, y], [402, y - 4], [402, y], [372, y + 4]], '#8088b0'); q.rett(394, 128, 4, 6, '#e0b050'); });        // il battente spalancato
        [[34, 0], [40, 6], [46, 12]].forEach(([m, y]) => t.pezzo(NERO, q => { q.rett(340 - m, 186 + y, m * 2, 7, M[0]); q.rett(340 - m, 186 + y, m * 2, 2, '#b0a8cc'); q.rett(340 - m, 191 + y, m * 2, 2, M[2]); }));
        for (const x of [-150, 60, 590, 800]) { t.pezzo(NERO, q => { q.rett(x - 3, 146, 6, 42, '#4a4668'); q.poligono([[x - 12, 142], [x + 12, 142], [x + 7, 152], [x - 7, 152]], '#5c5880'); q.rett(x - 9, 184, 18, 5, '#4a4668'); }); t.pezzo('#8e2f14', q => { q.poligono([[x - 9, 142], [x - 7, 132], [x - 3, 136], [x, 124], [x + 4, 134], [x + 8, 130], [x + 9, 142]], '#d9542b'); q.poligono([[x - 5, 142], [x - 2, 137], [x, 131], [x + 3, 138], [x + 5, 142]], '#ffb347'); }); }
        for (const [x, y, l, a] of [[214, 180, 18, 10], [440, 181, 16, 9], [-20, 196, 22, 11], [686, 198, 20, 10], [156, 200, 12, 7]]) t.pezzo(NERO, q => { q.rett(x, y, l, a, M[0]); q.rett(x, y, l, 2, M[1]); q.rett(x, y + a - 2, l, 2, M[2]); });
      }
      salva('sfondo-medio' + nome, t);
    }
    { // 3. Vicino: a sinistra catene e una lanterna spenta, a destra lo spigolo di una rampa
      const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = fondo ? ['#1f1530', '#37284c', '#140d22'] : ['#191d3a', '#2e3560', '#101329'], F = LARGO + 19;
      if (!fondo) {
        for (const [x, a] of [[12, 262], [46, 30]]) for (let y = -SOPRA; y < a; y += 17) { t.pezzo(QS, q => { q.rett(x - 4, y, 9, 11, Q); q.rett(x - 4, y, 9, 2, QL); }); t.rett(x - 1, y + 3, 3, 5, QS); t.rett(x - 1, y + 11, 3, 6, QL); }
        t.pezzo(QS, q => { q.poligono([[34, 36], [46, 26], [58, 36]], Q); q.rett(37, 36, 18, 20, Q); q.rett(34, 56, 24, 4, Q); q.rett(41, 40, 10, 12, QS); q.linea(34, 36, 46, 26, QL); });
        t.poligono([[0, 262], [0, 226], [30, 226], [30, 236], [54, 236], [54, 247], [78, 247], [78, 262]], Q); for (const [x, y] of [[0, 226], [30, 236], [54, 247]]) t.rett(x, y, x ? 24 : 30, 2, QL);
        for (let i = 0; i < 9; i++) { t.rett(F - 26 + 0, -SOPRA + i * 80, 27, 72, Q); t.rett(F - 26, -SOPRA + i * 80, 2, 72, QL); t.rett(F - 30, -SOPRA + i * 80 + 72, 31, 8, Q); t.rett(F - 30, -SOPRA + i * 80 + 72, 31, 2, QL); }
        t.poligono([[F, 262], [F, 220], [F - 34, 220], [F - 34, 234], [F - 62, 234], [F - 62, 248], [F - 88, 248], [F - 88, 262]], Q); for (const [x, y, l] of [[34, 220, 34], [62, 234, 28], [88, 248, 26]]) t.rett(F - x, y, l, 2, QL);
      } else {
        t.rett(0, -SOPRA, 30, ALTO + SOPRA, Q); t.rett(28, -SOPRA, 2, ALTO + SOPRA, QL); for (let y = -SOPRA, r = 0; y < ALTO; y += 16, r++) { t.rett(0, y, 28, 1, QS); t.rett(r % 2 ? 10 : 20, y, 1, 16, QS); }
        t.poligono([[30, 262], [30, 210], [44, 206], [58, 214], [58, 262]], Q); t.linea(30, 210, 44, 206, QL); t.linea(44, 206, 58, 214, QL); t.poligono([[58, 262], [62, 246], [82, 242], [92, 262]], Q); t.linea(62, 246, 82, 242, QL);
        t.rett(F - 24, -SOPRA, 25, ALTO + SOPRA, Q); t.rett(F - 24, -SOPRA, 2, ALTO + SOPRA, QL); for (let y = -SOPRA, r = 0; y < ALTO; y += 16, r++) { t.rett(F - 22, y, 23, 1, QS); t.rett(F - (r % 2 ? 8 : 16), y, 1, 16, QS); }
        // un lembo del mantello che pende dall'alto, con l'orlo d'oro
        t.poligono([[F - 24, -SOPRA], [F - 96, -SOPRA], [F - 80, -120], [F - 62, -30], [F - 50, 18], [F - 40, 4], [F - 32, 30], [F - 24, 12]], '#2c1430'); t.linea(F - 62, -30, F - 50, 18, '#7c5a2c', 2); t.linea(F - 50, 18, F - 40, 4, '#7c5a2c', 2); t.linea(F - 40, 4, F - 32, 30, '#7c5a2c', 2); t.linea(F - 32, 30, F - 24, 12, '#7c5a2c', 2); t.linea(F - 84, -SOPRA, F - 56, -20, '#4a2448', 2);
      }
      salva('sfondo-vicino' + nome, t);
    }
  }

  /* --- I quadri dei finali: 1480x858 come uno sfondo. Ciò che conta sta entro 170 pixel dal centro (x 340) e sopra a y 176; sotto si scrive. Non passano da tinte.js, quindi i colori sono già cupi --- */
  const quadro = () => new Scena(LARGO, FONDO);
  const assi = (t, y0, y1, [c, su, giunto], passo = 13) => { t.rett(SINISTRA, y0, TUTTA, y1 - y0, c); for (let y = y0, r = 0, h = passo; y < y1; y += h, h += 2, r++) { t.rett(SINISTRA, y, TUTTA, 1, giunto); t.rett(SINISTRA, y + 1, TUTTA, 1, su); for (let x = SINISTRA + dado(r, 7) * 2 - 200; x < DESTRA; x += 150 + dado(r, 9)) t.rett(x, y, 1, h, giunto); } };

  { // pagoIo: chi è tornato, a tavola da solo. Un piatto, un cucchiaio, una candela. chi: null, la sedia vuota; jane, John è rimasto su; john, il contrario
    const VISI = { john: { ...STILI.john, arma: 'niente' }, jane: { ...STILI.jane, arma: 'niente' } }, foglio = { k: 2, lato: 96, dx: 0, dy: 0 };
    for (const [nome, chi] of [['', null], ['-lui', 'jane'], ['-lei', 'john']]) {
      const t = quadro(), MURO = '#28233a', MUROL = '#322c48', TRAVE = '#1c1726', TRAVEL = '#382c34';
      t.rett(SINISTRA, -SOPRA, TUTTA, SOPRA + PAVIMENTO, MURO);
      for (let k = 0; k < 130; k++) { const x = SINISTRA + dado(k, 61) * 14.8 + dado(k, 62) / 9, y = -SOPRA + dado(k, 63) * 5.8; t.rett(x, y, 7 + k % 6, 1, MUROL); t.rett(x + 3, y + 3, 5, 1, MUROL); }
      for (let x = SINISTRA + 40; x < DESTRA; x += 200) { t.rett(x, -SOPRA, 13, SOPRA + PAVIMENTO, TRAVE); t.rett(x, -SOPRA, 2, SOPRA + PAVIMENTO, TRAVEL); }
      for (const y of [-330, -190, -58]) { t.rett(SINISTRA, y, TUTTA, 12, TRAVE); t.rett(SINISTRA, y, TUTTA, 2, TRAVEL); }
      t.rett(SINISTRA, 122, TUTTA, 56, '#201b2c'); t.rett(SINISTRA, 120, TUTTA, 4, '#3c3040'); for (let x = SINISTRA; x < DESTRA; x += 22) t.rett(x, 124, 1, 52, '#17131f');
      assi(t, 178, FONDO, ['#241c26', '#30242c', '#15101a']);
      // la finestra: fuori è notte e, lontana, c'è la torre con una finestra accesa
      t.pezzo(NERO, q => { q.rett(202, -34, 74, 92, '#4a3632'); q.rett(202, -34, 74, 2, '#6a4c40'); q.rett(196, 56, 86, 6, '#5a4038'); q.rett(196, 56, 86, 1, '#7a5848'); });
      t.rett(207, -29, 64, 82, '#141833'); for (const [x, y] of [[214, -20], [226, -8], [262, -22], [219, 14], [266, 6], [256, -4], [212, -2]]) t.punto(x, y, '#8e98c4');
      t.poligono([[207, 53], [207, 38], [224, 34], [240, 39], [258, 33], [271, 37], [271, 53]], '#0e1126');
      t.rett(238, -4, 13, 42, '#252a4a'); t.rett(238, -4, 2, 42, '#363c62'); for (const x of [236, 242, 248]) t.rett(x, -9, 4, 6, '#252a4a'); t.rett(236, -4, 16, 2, '#363c62'); t.rett(243, 4, 3, 5, '#ffb347');
      t.rett(238 - 2, -29, 4, 82, '#4a3632'); t.rett(207, 12, 64, 4, '#4a3632');
      // i due pioli: su uno c'è un mantello, l'altro è libero
      t.pezzo(NERO, q => { q.rett(410, 6, 74, 6, '#5a4038'); q.rett(410, 6, 74, 1, '#7a5848'); for (const x of [424, 464]) q.rett(x, 10, 5, 7, '#8a6248'); });
      if (chi) { const [c, o, l] = chi === 'jane' ? ['#7a5418', '#4c340f', '#9c7430'] : ['#7a3024', '#4c1c1c', '#9c4a34']; t.pezzo(NERO, q => { q.poligono([[422, 15], [431, 15], [440, 30], [444, 78], [436, 74], [428, 80], [419, 75], [409, 78], [413, 30]], c); q.linea(420, 24, 416, 74, o, 3); q.linea(434, 28, 437, 72, o, 2); q.linea(427, 20, 427, 72, l); }); }
      // la credenza, con le ciotole: sono due, e una è rimasta girata
      t.pezzo(NERO, q => { q.rett(478, 92, 96, 86, '#3e2c2c'); q.rett(474, 86, 104, 8, '#5a4038'); q.rett(474, 86, 104, 1, '#7a5848'); q.rett(484, 102, 39, 68, '#4a3432'); q.rett(529, 102, 39, 68, '#4a3432'); q.rett(517, 132, 3, 5, '#8a7a5a'); q.rett(532, 132, 3, 5, '#8a7a5a'); });
      t.pezzo(NERO, q => { q.poligono([[490, 86], [494, 77], [508, 77], [512, 86]], '#6a6274'); q.rett(497, 75, 8, 2, '#6a6274'); q.rett(494, 78, 3, 7, '#8a8296'); });
      // il camino spento, a sinistra
      t.pezzo(NERO, q => { q.rett(24, 70, 128, 108, '#4a4658'); q.rett(14, 60, 148, 12, '#5c586c'); q.rett(14, 60, 148, 2, '#78748a'); q.rett(36, -SOPRA, 104, SOPRA + 60, '#3a3648'); }); t.pezzo(NERO, q => q.rett(48, 96, 80, 82, '#120e18')); for (let y = 80; y < 176; y += 14) for (const x of [26, 132]) t.rett(x + (y / 14 & 1) * 5, y, 14, 1, '#33304a'); t.rett(56, 172, 60, 5, '#3a3440'); t.pezzo(NERO, q => { q.rett(62, 164, 40, 7, '#33262a'); q.rett(74, 158, 34, 7, '#2a2024'); });
      // la sedia, con lo schienale alto. Quella dell'altro è contro la parete, girata
      const sedia = (x, y, l, a) => t.pezzo(NERO, q => { q.rett(x, y, 6, a, '#5e4032'); q.rett(x + l - 6, y, 6, a, '#5e4032'); q.rett(x, y, 2, a, '#7e5842'); q.rett(x - 2, y - 4, l + 4, 9, '#6e4c3a'); q.rett(x - 2, y - 4, l + 4, 2, '#8e664c'); for (const d of [18, 32]) q.rett(x + 4, y + d, l - 8, 6, '#5e4032'); });
      sedia(311, 62, 58, 100);
      if (chi) {
        STILI.commensale = { ...VISI[chi], ...foglio }; const f = figura('commensale', { x: 1, mano: [35, 31], dietro: [28, 32], testa: [1, 1], piedi: [18, 26] }).t; delete STILI.commensale;
        for (let y = 0; y < 78; y++) for (let x = 0; x < 96; x++) { const c = f.px[y * f.l + x]; if (c) t.punto(340 - 46 + x, 52 + y, c); }
      }
      // la tavola: apparecchiata da un lato solo
      const L = ['#6e4a38', '#94684a', '#4a3028', '#3a2622'];
      t.pezzo(NERO, q => { q.rett(232, 142, 12, 52, L[2]); q.rett(436, 142, 12, 52, L[2]); q.rett(232, 142, 3, 52, L[0]); q.rett(436, 142, 3, 52, L[0]); });
      t.pezzo(NERO, q => { q.poligono([[232, 118], [448, 118], [462, 134], [218, 134]], L[0]); q.rett(218, 134, 245, 9, L[2]); q.rett(218, 134, 245, 1, L[1]); }); for (const [a, b] of [[230, 121], [226, 126], [222, 130]]) t.rett(a, b, 680 - a * 2, 1, '#5c3e30');
      t.pezzo(NERO, q => { q.ellisse(340, 126, 17, 4, '#a49cac'); q.ellisse(340, 125, 11, 2, '#6a6274'); }); t.pezzo(NERO, q => { q.rett(362, 126, 14, 2, '#a49cac'); q.ellisse(377, 126, 3, 1, '#a49cac'); });
      t.pezzo(NERO, q => { q.rett(300, 114, 10, 12, '#6e6478'); q.rett(300, 114, 2, 12, '#8e8498'); q.rett(311, 117, 3, 6, '#6e6478'); }); t.rett(301, 114, 8, 1, '#2a2230');
      t.pezzo(NERO, q => { q.ellisse(268, 127, 10, 3, '#8a7a4a'); q.rett(264, 100, 7, 26, '#d8ccb0'); q.rett(264, 100, 2, 26, '#f4ead0'); q.rett(270, 108, 3, 9, '#d8ccb0'); q.rett(262, 124, 11, 2, '#b8a878'); }); t.rett(267, 96, 1, 4, NERO);
      t.pezzo('#7a3018', q => q.poligono([[267, 80], [271, 89], [270, 95], [265, 95], [263, 90]], '#ffb347')); t.rett(266, 89, 3, 6, '#fff0b0');
      t.pezzo(NERO, q => { q.ellisse(412, 127, 5, 2, '#d8a03c'); q.rett(409, 126, 5, 1, '#ffe08a'); });      // il resto: una moneta sola
      // dove arriva la candela: solo gli orli rivolti verso di lei si accendono
      t.rett(286, 120, 12, 1, '#e0a860'); t.rett(240, 119, 20, 1, '#e0a860'); t.rett(300, 114, 1, 11, '#f0b870'); t.rett(311, 63, 2, 52, '#c08850'); t.rett(309, 58, 34, 1, '#d89c5c'); t.rett(325, 122, 8, 1, '#f4d8a0');
      salva('finale-pagoIo' + nome, t);
    }
  }

  { // tetto: la casa blu ha il tetto nuovo, e piove. Sulla strada, lontano, qualcuno con una lanterna sale verso la torre
    const t = quadro(), CIELO = '#171c38', C2 = '#1e2446', TERRA = '#1c2a30';
    t.rett(SINISTRA, -SOPRA, TUTTA, SOPRA + FONDO, CIELO);
    for (const [x, y, l, a] of [[-400, -408, 1480, 60], [-330, -348, 520, 26], [420, -348, 600, 34], [-120, -300, 300, 18], [560, -250, 420, 22], [-380, -210, 300, 20], [40, -150, 260, 16], [660, -130, 330, 20], [-200, -90, 240, 14], [380, -190, 170, 14]]) { t.rett(x, y, l, a, C2); t.rett(x + 24, y + a, Math.max(0, l - 60), 7, C2); if (y > -400) t.rett(x + 40, y - 7, Math.max(0, l - 90), 7, C2); }
    colli(t, '#141931', 84, 34, 80, 2.4, FONDO); colli(t, '#11162b', 112, 18, 46, 1, FONDO);
    // la torre, in cima al colle di destra
    { const x = 468, y = 86, T = ['#2c3254', '#3e4570', '#1f2440'];
      t.poligono([[380, 122], [420, 104], [452, 86], [500, 84], [540, 98], [600, 124]], '#141a30');
      t.pezzo('#0d1022', q => { q.poligono([[x - 13, y], [x - 10, y - 116], [x + 10, y - 116], [x + 13, y]], T[0]); q.poligono([[x + 5, y], [x + 4, y - 116], [x + 10, y - 116], [x + 13, y]], T[2]); q.rett(x - 14, y - 124, 28, 9, T[0]); q.rett(x - 14, y - 124, 28, 1, T[1]); for (const d of [-14, -5, 4, 10]) q.rett(x + d, y - 130, 5, 7, T[0]); });
      for (let v = 12; v < 112; v += 9) t.rett(x - 10 + v % 5, y - v, 7, 1, T[2]);
      for (const [d, v] of [[-6, 104], [2, 104], [-5, 78], [1, 52], [-6, 34]]) t.rett(x + d, y - v, 3, 5, d === -6 && v === 34 ? '#1f2440' : '#ffb347'); t.rett(x - 3, y - 9, 6, 9, '#ffb347'); t.rett(x - 1, y - 7, 2, 7, '#ffe08a'); }
    t.rett(SINISTRA, 122, TUTTA, FONDO - 122, TERRA); for (let k = 0; k < 420; k++) { const x = SINISTRA + dado(k, 71) * 14.8 + dado(k, 72) / 8, y = 125 + dado(k, 73) * 3.2; t.rett(x, y, 3 + k % 4, 1, k % 3 ? '#263a3c' : '#141f28'); }
    // la strada: larga davanti alla casa, un filo in cima
    t.poligono([[250, 450], [470, 450], [404, 220], [398, 176], [414, 150], [430, 132], [440, 118], [448, 104], [460, 88], [465, 88], [455, 104], [450, 118], [446, 133], [440, 152], [440, 176], [474, 220], [640, 450]], '#3a3c4c');
    for (let k = 0; k < 90; k++) { const y = 184 + dado(k, 81) * 2.6, x = 420 + (dado(k, 82) - 50) * (y - 130) / 110 + (y - 176) * -0.05; t.rett(x, y, 6 + (y - 180) / 24, 2, k % 2 ? '#4a4c60' : '#2c2e3c'); }
    for (const [x, y, l] of [[418, 200, 26], [398, 246, 40], [440, 300, 60], [360, 380, 70], [120, 206, 34], [560, 230, 50], [60, 300, 70], [-120, 240, 60], [760, 280, 80]]) { t.ellisse(x, y, l / 2, 3, '#2a3558'); t.rett(x - l / 4, y - 1, l / 3, 1, '#5a6a98'); }
    // chi sale: di spalle, con la lanterna
    t.pezzo(NERO, q => { q.poligono([[425, 131], [432, 131], [435, 146], [422, 146]], '#5a3040'); q.rett(426, 126, 5, 5, '#3e2834'); q.rett(424, 146, 3, 5, '#2a2430'); q.rett(430, 146, 3, 4, '#2a2430'); q.rett(433, 134, 6, 2, '#5a3040'); }); t.rett(438, 136, 1, 3, NERO); t.pezzo(NERO, q => q.rett(436, 139, 6, 7, '#ffb347')); t.rett(438, 141, 2, 4, '#fff0b0'); t.rett(433, 133, 1, 12, '#c07850'); t.rett(436, 150, 9, 1, '#a07848');
    // la casa blu. Muri vecchi, tetto nuovo: le tegole sono ancora tutte uguali
    const M = ['#33507c', '#416294', '#263c62'], TR = '#2c2430';
    t.pezzo(NERO, q => { q.rett(196, 96, 150, 82, M[0]); q.rett(196, 96, 10, 82, M[2]); q.rett(196, 172, 150, 6, '#4a4a5c'); q.rett(196, 172, 150, 1, '#64647a'); });
    for (let k = 0; k < 34; k++) t.rett(208 + dado(k, 91) * 1.3, 100 + dado(k, 92) * 0.7, 6, 1, k % 2 ? M[1] : M[2]);
    for (const x of [196, 268, 340]) { t.rett(x, 97, 6, 75, TR); t.rett(x, 97, 1, 75, '#44384a'); } t.rett(196, 130, 150, 4, TR);
    t.pezzo(NERO, q => { q.rett(300, 18, 16, 34, '#5a5468'); q.rett(297, 14, 22, 6, '#6c667a'); q.rett(300, 20, 3, 30, '#746e84'); });
    t.pezzo(NERO, q => q.poligono([[180, 100], [214, 36], [328, 36], [362, 100]], '#8a4c34'));
    for (let r = 0; r < 8; r++) { const y = 37 + r * 8, m = 34 * (y - 36) / 64; t.rett(Math.round(214 - m), y + 7, Math.round(114 + m * 2), 1, '#5c2e26'); for (let x = 214 - m + (r % 2 ? 5 : 0); x < 328 + m - 8; x += 10) { t.rett(x, y, 1, 7, '#5c2e26'); t.rett(x + 1, y, 8, 1, dado(x, r) < 30 ? '#c47c54' : '#a86244'); } }
    t.pezzo(NERO, q => { q.rett(212, 32, 118, 6, '#a86244'); q.rett(212, 32, 118, 1, '#cc8a60'); q.rett(178, 98, 186, 5, '#4a3630'); q.rett(178, 98, 186, 1, '#6c5044'); });
    for (const [x, y, luce] of [[218, 106, 0], [302, 106, 0], [218, 142, 1]]) { t.pezzo(NERO, q => q.rett(x, y, 24, 20, '#4a3630')); t.rett(x + 3, y + 3, 18, 14, luce ? '#ffb347' : '#141833'); if (luce) t.rett(x + 3, y + 3, 18, 3, '#ffe08a'); t.rett(x + 11, y + 3, 2, 14, '#4a3630'); t.rett(x + 3, y + 9, 18, 1, '#4a3630'); }
    t.pezzo(NERO, q => { q.rett(292, 138, 28, 38, '#6e4a34'); q.rett(292, 138, 28, 2, '#8a6244'); q.rett(314, 156, 3, 4, '#d8a03c'); }); for (const x of [299, 306, 313]) t.rett(x, 141, 1, 35, '#4c3228');
    // la scala a pioli ancora appoggiata, le tegole avanzate e il martello
    t.pezzo(NERO, q => { q.linea(150, 176, 194, 82, '#8a6a44', 3); q.linea(166, 178, 208, 86, '#8a6a44', 3); for (let i = 1; i < 9; i++) q.linea(150 + i * 4.9, 176 - i * 10.4, 166 + i * 4.7, 178 - i * 10.2, '#a4845a', 2); });
    for (const [x, y] of [[354, 172], [366, 172], [358, 166], [370, 166], [362, 160]]) t.pezzo(NERO, q => { q.rett(x, y, 12, 5, '#8a4c34'); q.rett(x, y, 12, 1, '#c47c54'); });
    for (const [x, w, h] of [[90, 70, 70], [-60, 90, 84], [-220, 80, 74], [620, 90, 80], [780, 80, 66], [930, 90, 86]]) { t.pezzo('#0d1022', q => { q.rett(x, 178 - h * 0.55, w, h * 0.55, '#23284a'); q.poligono([[x - 9, 178 - h * 0.52], [x + 12, 178 - h], [x + w - 12, 178 - h], [x + w + 9, 178 - h * 0.52]], '#2c2440'); }); t.rett(x + 14, 178 - h * 0.4, 11, 12, '#12152a'); t.rett(x + w - 28, 178 - h * 0.4, 11, 12, x === -60 || x === 780 ? '#c88438' : '#12152a'); }
    // la pioggia. Sulle tegole e per terra rimbalza
    for (let k = 0; k < 1500; k++) { const x = SINISTRA + dado(k, 101) * 14.9 + dado(k, 102) / 6, y = -SOPRA + dado(k, 103) * 8.6 + dado(k, 104) / 11, l = 6 + k % 5; if (y + l > 446) continue; t.linea(x, y, x - 2, y + l, k % 4 ? '#3c4a78' : '#6c7cae'); }
    for (let k = 0; k < 26; k++) { const x = 216 + k * 4.4 + dado(k, 111) / 40; t.punto(x, 29 - k % 3, '#8c9ccc'); t.punto(x + 2, 30, '#8c9ccc'); }
    for (let k = 0; k < 120; k++) { const x = SINISTRA + dado(k, 121) * 14.8, y = 186 + dado(k, 122) * 2.5; t.rett(x, y, 5, 1, '#5a6a98'); t.punto(x - 1, y - 2, '#8c9ccc'); t.punto(x + 5, y - 2, '#8c9ccc'); }
    salva('finale-tetto', t);
  }

  { // meta: la mattina, senza sole. La torre è spenta. Sul bordo del pozzo ci sono due monete, una a testa
    const t = quadro();
    t.rett(SINISTRA, -SOPRA, TUTTA, SOPRA + FONDO, '#23284a');
    const strato = (y, c, n) => { for (let x = SINISTRA; x < DESTRA; x += 4) t.rett(x, y + Math.round(5 * Math.sin(x / 61 + n) + 3 * Math.sin(x / 23 + n * 3)), 4, FONDO, c); };
    strato(-150, '#343659', 1); strato(-24, '#4a4466', 2); strato(58, '#6a5a70', 5);
    for (const [x, y] of [[-300, -350], [-180, -280], [-60, -380], [70, -300], [190, -350], [290, -270], [400, -390], [520, -310], [640, -360], [780, -290], [900, -350], [240, -200], [560, -210], [100, -190]]) t.rett(x, y, 2, 2, '#6a7098');
    for (const [x, y, l] of [[-280, -90, 220], [110, -110, 150], [560, -80, 240], [-100, 10, 200], [500, 24, 160], [760, 40, 220]]) nube(t, x, y, l, y > 0 ? '#5a5070' : '#3c3c60');
    colli(t, '#3a3854', 104, 30, 84, 0.4, FONDO); colli(t, '#2c2e46', 128, 16, 50, 3, FONDO);
    // la torre: nessuna finestra accesa, il mantello è caduto, i merli non sono più una corona
    const T = ['#3a3e5c', '#484d6e', '#2a2d47'];
    mura(t, q => q.poligono([[768, 540], [774, 364], [762, 364], [762, 346], [858, 346], [858, 364], [846, 364], [852, 540]], '#ffffff'), [[T[0], T[1]], ['#363a56', '#44496a'], ['#404564', '#4e5476']], T[2], { alto: 9, largo: 18, ox: 768, oy: 346, contorno: '#181a2c' });
    { const o = x => x - 400, v = y => y - 408;
      for (const [x, a] of [[762, 14], [783, 14], [804, 6], [824, 14], [844, 9]]) t.pezzo('#181a2c', q => { q.rett(o(x), v(347 - a), 14, a, T[0]); q.rett(o(x), v(347 - a), 14, 1, '#5a6084'); });
      t.poligono([[o(836), v(366)], [o(846), v(366)], [o(851), v(538)], [o(840), v(538)]], T[2]);
      for (const [x, y] of [[784, 380], [820, 380], [783, 426], [821, 426]]) { t.pezzo('#181a2c', q => { q.rett(o(x), v(y), 14, 22, '#12131f'); q.ellisse(o(x) + 6.5, v(y), 7, 5, '#12131f'); }); t.rett(o(x) - 2, v(y) + 23, 18, 2, '#5a6084'); t.rett(o(x) + 6, v(y) - 4, 1, 26, T[2]); }
      t.pezzo('#181a2c', q => { q.ellisse(o(810), v(490), 17, 14, '#565b7c'); q.rett(o(793), v(490), 35, 48, '#565b7c'); }); t.ellisse(o(810), v(492), 12, 10, '#12131f'); t.rett(o(798), v(492), 25, 46, '#12131f');      // la porta è aperta, e dentro non c'è niente
      for (const p of [[[806, 348], [812, 372], [805, 396], [812, 424]], [[776, 456], [786, 470], [781, 492]], [[846, 380], [838, 402], [844, 430]]]) for (let i = 1; i < p.length; i++) t.linea(o(p[i - 1][0]), v(p[i - 1][1]), o(p[i][0]), v(p[i][1]), '#181a2c');
    }
    t.rett(SINISTRA, 130, TUTTA, FONDO - 130, '#2a3038'); for (let k = 0; k < 420; k++) { const x = SINISTRA + dado(k, 131) * 14.8 + dado(k, 132) / 8, y = 133 + dado(k, 133) * 3.1; t.rett(x, y, 3 + k % 4, 1, k % 3 ? '#363e44' : '#1f242e'); }
    // le case basse del borgo. Da un camino esce fumo: qualcuno si è alzato
    for (const [x, w, h, fumo] of [[150, 74, 66], [500, 72, 60, 1], [596, 88, 74], [-10, 92, 80], [-170, 86, 70], [-330, 90, 84], [740, 80, 66], [880, 96, 82]]) {
      const y = 146; t.pezzo('#181a2c', q => { if (fumo) q.rett(x + w - 26, y - h - 9, 10, 18, '#4a4560'); q.rett(x, y - h * 0.55, w, h * 0.55, '#474662'); q.rett(x, y - h * 0.55, 6, h * 0.55, '#36354e'); q.poligono([[x - 9, y - h * 0.52], [x + 12, y - h], [x + w - 12, y - h], [x + w + 9, y - h * 0.52]], '#523a4a'); q.linea(x + 12, y - h + 1, x + w - 12, y - h + 1, '#6e5060'); });
      for (const d of [14, w - 25]) t.rett(x + d, y - h * 0.4, 11, 12, '#1c1e30');
      if (fumo) for (const [u, v, r] of [[-20, 16, 4], [-17, 26, 5], [-22, 38, 6], [-15, 51, 5], [-19, 63, 4]]) t.ellisse(x + w + u, y - h - v, r, r - 1, '#8a8098');
    }
    // il pozzo, vicino. Il secchio è a terra e la corda pende
    const P = ['#5c6078', '#7a7f9a', '#3e4158'];
    t.pezzo(NERO, q => { q.rett(196, 44, 9, 100, '#5a4038'); q.rett(196, 44, 3, 100, '#7a5848'); q.rett(332, 44, 9, 100, '#5a4038'); q.rett(332, 44, 3, 100, '#7a5848'); q.rett(186, 38, 164, 9, '#64483c'); q.rett(186, 38, 164, 2, '#86624e'); q.ellisse(268, 43, 8, 8, '#4a3630'); q.ellisse(268, 43, 3, 3, '#86624e'); });
    t.linea(272, 52, 273, 92, '#9a8a68', 2);
    t.pezzo(NERO, q => { q.ellisse(268, 122, 86, 15, P[1]); }); t.ellisse(268, 121, 70, 10, '#0f1120'); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.1; t.linea(268 + Math.cos(a) * 71, 121 + Math.sin(a) * 10.5, 268 + Math.cos(a) * 85, 122 + Math.sin(a) * 14.5, P[2]); }
    { const q0 = new Set(); t.pezzo(NERO, q => { for (let x = 183; x <= 353; x++) { const y = 124 + Math.round(Math.sqrt(Math.max(0, 1 - ((x - 268) / 86) ** 2)) * 13); q.rett(x, y, 1, 176 + Math.round(Math.sqrt(Math.max(0, 1 - ((x - 268) / 86) ** 2)) * 13) - y, P[0]); } });
      for (let r = 0; r < 5; r++) for (let x = 183; x <= 353; x++) { const u = (x - 268) / 86, y = 135 + r * 11 + Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 13) - 11, g = Math.asin(Math.max(-1, Math.min(1, u))) * 6 + (r % 2) * 0.5; if (r) t.punto(x, y, P[2]); const s = Math.floor(g); if (!q0.has(r + ':' + s)) { q0.add(r + ':' + s); t.rett(x, y + (r ? 0 : 2), 1, r === 4 ? 9 : 11, P[2]); } else if (r) t.punto(x, y + 1, '#6c7190'); }
    }
    for (const [x, y, l, a] of [[200, 146, 16, 6], [320, 150, 20, 8], [246, 172, 24, 5]]) { t.rett(x, y, l, a, '#46584c'); t.rett(x, y, l, 1, '#5e7460'); t.rett(x + 3, y + a, l - 7, 3, '#46584c'); }
    // le due monete, affiancate
    for (const x of [286, 306]) t.pezzo(NERO, q => { q.ellisse(x, 134 - (x > 300 ? 1 : 0), 9, 4, '#a86a24'); q.ellisse(x, 131 - (x > 300 ? 1 : 0), 9, 4, '#e0a83c'); q.ellisse(x, 131 - (x > 300 ? 1 : 0), 6, 2, '#ffd45a'); q.rett(x - 5, 129 - (x > 300 ? 1 : 0), 5, 1, '#fff0b0'); });
    t.pezzo(NERO, q => { q.poligono([[372, 158], [396, 158], [392, 184], [376, 184]], '#6a4a38'); q.rett(372, 162, 24, 2, '#7c839c'); q.rett(374, 176, 20, 2, '#7c839c'); q.ellisse(384, 158, 12, 3, '#3a2822'); q.rett(374, 165, 3, 10, '#86624e'); });
    salva('finale-meta', t);
  }
};
