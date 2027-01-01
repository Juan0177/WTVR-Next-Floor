// Gli sfondi delle Fondamenta: archi sotto ad altri archi, pali messi di fretta, radici, e muratori rimasti dentro ai muri. Sopra c'è tutta la città, e si vede quanto pesa.
// Il "fondo" è la sala della Cariatide: le sue sorelle sono già andate, ne restano i piedi sui piedistalli. Lo chiama disegna-ribalta-fondamenta.js
module.exports = ({ Tela, Scena: Lenta, salva, dado, curva, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LEGNO, FERRO }) => {
  const DESTRA = SINISTRA + TUTTA;
  // Come Scena, ma di un pezzo guarda solo i punti toccati: qui i pezzi sono centinaia, su una tela enorme
  class Scena extends Lenta {
    pezzo(contorno, disegna) {
      const { l, a } = this, px = new Map(), q = Object.assign(Object.create(this), { punto: (x, y, c) => { const u = Math.round(x) + this.lato, v = Math.round(y) + SOPRA; if (u >= 0 && v >= 0 && u < l && v < a) px.set(v * l + u, c); } });
      disegna(q);
      for (const [i, c] of px) if (c) { this.px[i] = c; for (const [k, si] of [[i - 1, i % l], [i + 1, (i + 1) % l], [i - l, i >= l], [i + l, i + l < l * a]]) if (si && !px.get(k)) this.px[k] = contorno; }
    }
  }
  // Un muro di blocchi dentro a un rettangolo: file sfalsate, ognuno con la luce sopra e l'ombra sotto. vale: dove non va disegnato
  const blocchi = (t, x0, y0, x1, y1, [toni, luce, fuga], l, h, seme, vale = () => true) => {
    for (let y = y0, r = 0; y < y1; y += h, r++) for (let x = x0 - (r % 2) * (l / 2), i = 0; x < x1; x += l, i++) {
      const c = toni[dado(i + Math.round(x) + 900, r + seme) % toni.length], a = Math.max(x, x0), b = Math.min(x + l, x1), f = Math.min(y + h, y1);
      if (b <= a || !vale((a + b) / 2, (y + f) / 2)) continue;
      t.rett(a, y, b - a, f - y, fuga); t.rett(a, y, b - a - 1, f - y - 1, c); t.rett(a, y, b - a - 1, 1, luce);
    }
  };
  const radice = (t, punti, grossa, [c, o, l]) => { const k = curva(punti).filter(([, y]) => y > -10), n = k.length; t.pezzo(NERO, q => k.forEach(([x, y], i) => q.ellisse(x, y, Math.max(1, grossa * (1 - i / n * 0.8)), Math.max(1, grossa * (1 - i / n * 0.8)), c))); k.forEach(([x, y], i) => { const r = Math.max(1, grossa * (1 - i / n * 0.8)); if (r > 1.6) { t.rett(x - r + 1, y, 1, 1, l); t.rett(x + r - 1, y, 1, 1, o); } }); };
  // Un palo col suo cuneo sotto e la tavola sopra. storto: di quanto pende
  const palo = (t, x, su, giu, storto = 0, n = 0) => {
    const [a, o, l, s] = LEGNO; t.pezzo(NERO, q => { q.poligono([[x - 5 + storto, su + 5], [x + 5 + storto, su + 5], [x + 5, giu - 4], [x - 5, giu - 4]], a); q.poligono([[x + 2 + storto, su + 5], [x + 5 + storto, su + 5], [x + 5, giu - 4], [x + 2, giu - 4]], o); q.linea(x - 3 + storto, su + 6, x - 3, giu - 5, l, 1); });
    t.pezzo(NERO, q => { q.rett(x - 15 + storto, su, 31, 6, l); q.rett(x - 15 + storto, su + 4, 31, 2, o); }); t.pezzo(NERO, q => { q.poligono([[x - 12, giu], [x - 9, giu - 5], [x + 10, giu - 5], [x + 13, giu]], a); q.linea(x - 8, giu - 4, x + 9, giu - 4, l, 1); });
    for (let y = su + 24 + n * 7; y < giu - 14; y += 47) t.pezzo(NERO, q => { const k = x + storto * (giu - y) / (giu - su); q.rett(k - 6, y, 13, 4, FERRO[0]); q.rett(k - 6, y, 13, 1, FERRO[2] || FERRO[1]); });
    for (const d of [0.3, 0.62]) { const y = su + (giu - su) * d, k = x + storto * (1 - d); t.rett(k - 1, y, 1, 11, s || o); }
  };
  // Un arco: dentro è vuoto o murato. ghiera: i cunei attorno
  const arco = (t, x, giu, rx, piedritto, [c, l, o], spesso = 12) => {
    const y = giu - piedritto, N = Math.round(rx / 7) | 1;
    t.pezzo(NERO, q => { q.rett(x - rx - spesso, y, spesso, piedritto, c); q.rett(x + rx, y, spesso, piedritto, c); q.rett(x - rx - spesso, y, 2, piedritto, l); q.rett(x + rx + spesso - 3, y, 3, piedritto, o); q.rett(x - rx - 3, y, 3, piedritto, o); q.rett(x + rx, y, 2, piedritto, l);
      for (let g = 0; g <= 180; g += 24 / rx) for (let r = rx; r < rx + spesso; r += 0.5) { const a = g * Math.PI / 180; q.rett(x + Math.cos(a) * r, y - Math.sin(a) * r, 1, 1, r > rx + spesso - 2 ? l : r < rx + 2 ? o : c); } });
    for (let i = 1; i < N; i++) { const a = i / N * Math.PI; t.linea(x + Math.cos(a) * rx, y - Math.sin(a) * rx, x + Math.cos(a) * (rx + spesso - 1), y - Math.sin(a) * (rx + spesso - 1), o); }
    for (let v = y + 14; v < giu; v += 15) { t.rett(x - rx - spesso, v, spesso, 1, o); t.rett(x + rx, v, spesso, 1, o); }
    t.pezzo(NERO, q => { q.poligono([[x - 7, y - rx - spesso - 3], [x + 8, y - rx - spesso - 3], [x + 5, y - rx + 2], [x - 4, y - rx + 2]], l); });
  };
  const dentroArco = (x, giu, rx, piedritto) => (u, v) => Math.abs(u - x) < rx && v < giu && (v > giu - piedritto || (u - x) ** 2 + (v - giu + piedritto) ** 2 < rx * rx);
  // Chi è rimasto nel muro: le mani, un cappello, mezza faccia. Il muro gli è stato chiuso intorno, e qualcuno tiene ancora la cazzuola
  const murato = (t, x, y, come, M) => {
    const P = '#b0907c', PO = '#70564e';
    if (come === 'faccia') { t.pezzo(NERO, q => { q.rett(x - 13, y - 10, 27, 23, '#1a1620'); q.ellisse(x, y + 2, 9, 9, P); q.rett(x - 9, y - 1, 4, 10, PO); q.rett(x - 11, y - 8, 23, 4, M[2]); q.ellisse(x, y - 8, 8, 5, M[2]); }); t.rett(x - 13, y + 8, 27, 6, M[0]); t.rett(x - 13, y + 8, 27, 1, M[1]); t.rett(x - 1, y + 1, 3, 1, NERO); t.rett(x + 5, y + 1, 3, 1, NERO); t.rett(x + 2, y + 2, 2, 3, PO); }
    else { const v = come === 'mano' ? 1 : -1; t.pezzo(NERO, q => { q.rett(x - 7, y - 5, 15, 11, '#1a1620'); q.rett(x - 4, y - 2, 8, 11, '#54586c'); q.rett(x - 4, y + 8, 8, 7, P); for (const d of [-4, -1, 2]) q.rett(x + d, y + 14, 2, 5, P); }); t.rett(x - 4, y - 2, 2, 11, '#3c4054');
      if (come === 'cazzuola') { t.pezzo(NERO, q => { q.rett(x - 1, y + 15, 3, 8, LEGNO[0]); q.poligono([[x - 6, y + 23], [x + 7, y + 23], [x + 1, y + 37]], FERRO[0]); q.linea(x - 4, y + 24, x, y + 34, FERRO[2] || FERRO[1]); }); } }
  };
  const lanterna = (t, x, y, su) => { t.rett(x, su, 1, y - su, NERO); t.pezzo(NERO, q => { q.rett(x - 6, y, 13, 3, FERRO[0]); q.rett(x - 5, y + 3, 11, 12, '#ffd27a'); q.rett(x - 6, y + 15, 13, 3, FERRO[0]); q.rett(x - 2, y - 3, 5, 3, FERRO[0]); }); t.rett(x - 1, y + 5, 3, 8, '#fff6d0'); t.rett(x - 5, y + 3, 1, 12, FERRO[0]); t.rett(x + 5, y + 3, 1, 12, FERRO[0]); };
  // La pancia della città, sopra al soffitto: selciato, cantine, tubi, e le fondamenta di case che nessuno ha mai visto da qui
  const citta = (t, G, seme) => {
    const [TER, TERL, TERO, MUR, MURL, MURO] = G;
    t.rett(SINISTRA, -SOPRA, TUTTA, SOPRA, TER);
    for (let i = 0; i < 420; i++) { const x = SINISTRA + dado(i, seme) * 14.8 + dado(i, 5) / 7, y = -SOPRA + dado(i, seme + 2) * 4 + dado(i, 9) / 25, l = 3 + dado(i, 3) % 9; t.rett(x, y, l, 2 + l / 4, i % 3 ? TERO : TERL); }
    for (let x = SINISTRA - 20, i = 0; x < DESTRA; i++) {           // le cantine: muri, una finestrella, scaffali, e il pavimento che si incurva
      const l = 110 + dado(i, seme + 4), h = 86 + dado(i, seme + 5) % 50, y = -330 + dado(i, seme + 6) % 40, giu = y + h;
      t.pezzo(NERO, q => q.rett(x, y, l, h, MUR)); blocchi(t, x + 1, y + 1, x + l - 1, giu - 1, [[MUR, MUR, MURO], MURL, MURO], 17, 9, seme + i);
      t.pezzo(NERO, q => q.rett(x + 12, y + 12, l - 24, h - 24, '#16121c')); const acceso = i % 4 === 1;
      if (acceso) { t.rett(x + l / 2 - 1, y + 13, 1, 14, '#5c5040'); t.rett(x + l / 2 - 3, y + 27, 6, 6, '#ffd27a'); t.rett(x + l / 2 - 1, y + 28, 2, 4, '#fff6d0'); }
      for (const v of [0.45, 0.72]) { t.rett(x + 16, y + h * v, l - 32, 3, acceso ? LEGNO[0] : LEGNO[1]); for (let u = x + 20; u < x + l - 24; u += 9) if (dado(Math.round(u) + 900, Math.round(v * 10)) % 3) { const k = 5 + dado(Math.round(u) + 900, 2) % 7; t.rett(u, y + h * v - k, 5, k, acceso ? ['#7a8a6a', '#8a5a48', '#9a8a70'][Math.round(u) % 3 & 3] || '#8a5a48' : '#3a3444'); } }
      for (const u of [x + 8, x + l - 18]) { t.pezzo(NERO, q => q.rett(u, giu, 10, 46 + dado(i, 8) % 30, MUR)); t.rett(u, giu + 1, 2, 44, MURL); }
      x += l + 14 + dado(i, seme + 7) % 30;
    }
    for (const [y, c, l, o] of [[-186, '#6a7468', '#94a08c', '#444c48'], [-160, '#7c5444', '#a87860', '#50342e']]) { t.pezzo(NERO, q => { q.rett(SINISTRA, y, TUTTA, 11, c); q.rett(SINISTRA, y + 2, TUTTA, 2, l); q.rett(SINISTRA, y + 8, TUTTA, 3, o); }); for (let x = SINISTRA + 34 + y % 50; x < DESTRA; x += 124) { t.pezzo(NERO, q => { q.rett(x, y - 2, 9, 15, c); q.rett(x, y - 2, 2, 15, l); }); t.rett(x + 3, y + 13, 2, 5, '#7c98a8'); } }
    for (let y = -142, r = 0; y < -8; y += 22, r++) for (let x = SINISTRA - (r % 2) * 35, i = 0; x < DESTRA; x += 70, i++) { const n = dado(i, r + seme + 20), c = [MUR, MURO, MUR][n % 3]; t.rett(x, y, 70, 22, MURO); t.rett(x, y, 69, 21, c); t.rett(x, y, 69, 1, MURL); if (n % 6 === 0) { t.linea(x + 20, y + 2, x + 30, y + 12, TERO); t.linea(x + 30, y + 12, x + 27, y + 20, TERO); } }
  };

  for (const fondo of [false, true]) {
    const nome = '-ribalta-fondamenta' + (fondo ? '-fondo' : '');
    // mattoni: i toni, la luce, la fuga. pietra: piena, in luce, in ombra
    const M = fondo ? [['#6a6276', '#625a6e', '#706a7e'], '#8a829a', '#3c3648'] : [['#8a5646', '#7e4c40', '#94604c'], '#b07a60', '#4a2e30'], Q = fondo ? ['#98907c', '#c0b8a0', '#5c5650'] : ['#8c8476', '#b4ac98', '#565048'], R = ['#6a4a3a', '#3e2c28', '#94694e'], B = fondo ? '#0e0c14' : '#141016';
    { // 1. Lontano: archi sotto ad archi, finché la luce non basta più
      const t = new Scena(LARGO, ALTO); t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, B);
      const mesc = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(B.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
      for (const [k, passo, rx, giu, su, dx] of [[0.74, 74, 27, 150, 46, 20], [0.52, 118, 44, 166, 20, 51], [0.24, 186, 70, 190, -22, 340 % 186]]) {
        const P = [mesc(Q[0], k), mesc(Q[1], k), mesc(Q[2], k)], mm = [M[0].map(c => mesc(c, k)), mesc(M[1], k + 0.1), mesc(M[2], k)], larga = passo - rx * 2, tutti = []; for (let x = SINISTRA - passo + dx; x < DESTRA + passo; x += passo) tutti.push(x);
        const pieno = (u, v) => !tutti.some(x => Math.abs(u - x) < rx + 4 && (v > giu - 62 - rx * 0.2 || (u - x) ** 2 + (v - giu + 62 + rx * 0.2) ** 2 < (rx + 3) ** 2));
        blocchi(t, SINISTRA, su - rx, DESTRA, giu, mm, k > 0.6 ? 12 : k > 0.4 ? 18 : 26, k > 0.6 ? 5 : k > 0.4 ? 7 : 11, 3, pieno);
        for (const x of tutti) { const y = giu - 62 - rx * 0.2, s = k > 0.6 ? 4 : k > 0.4 ? 7 : 11; for (let g = 0; g <= 180; g += 24 / rx) for (let r = rx; r < rx + s; r += 0.5) { const a = g * Math.PI / 180; t.rett(x + Math.cos(a) * r, y - Math.sin(a) * r, 1, 1, r > rx + s - 1.6 ? P[1] : P[0]); } for (let i = 1; i < 11; i++) { const a = i / 11 * Math.PI; t.linea(x + Math.cos(a) * rx, y - Math.sin(a) * rx, x + Math.cos(a) * (rx + s - 1), y - Math.sin(a) * (rx + s - 1), P[2]); }
          t.rett(x + rx, y, larga, giu - y, P[0]); t.rett(x + rx, y, 2, giu - y, P[1]); t.rett(x + rx + larga - 3, y, 3, giu - y, P[2]); t.rett(x + rx - 4, y - 4, larga + 8, 6, P[1]); t.rett(x + rx - 4, y + 1, larga + 8, 2, P[2]); for (let v = y + 12; v < giu; v += s * 2) t.rett(x + rx, v, larga, 1, P[2]);
          const n = dado(Math.round(x) + 900, Math.round(k * 10)); if (n % 4 === 1) { t.rett(x + rx * 0.4, giu - 22, 3, 5, '#ffd27a'); t.rett(x + rx * 0.4 + 1, giu - 21, 1, 3, '#fff6d0'); }
          if (n % 3 === 0 && k < 0.6) { const w = [mesc(LEGNO[0], k), mesc(LEGNO[1], k), mesc(LEGNO[2], k)]; t.rett(x - 3, y - rx + 1, 7, giu - y + rx, w[0]); t.rett(x - 3, y - rx + 1, 2, giu - y + rx, w[2]); t.rett(x - 12, y - rx + 2, 25, 4, w[1]); } }
        t.rett(SINISTRA, giu, TUTTA, ALTO - giu, mesc('#5a4c48', k)); t.rett(SINISTRA, giu, TUTTA, 2, mesc('#8a7868', k));
      }
      for (let y = -SOPRA, r = 0; y < -92; y += 15, r++) for (let x = SINISTRA - (r % 2) * 20, i = 0; x < DESTRA; x += 40, i++) { const c = mesc(M[0][dado(i, r + 3) % 3], 0.5); t.rett(x, y, 39, 14, c); t.rett(x, y, 39, 1, mesc(M[1], 0.6)); }
      if (fondo) { // dietro di lei, la fila delle sorelle: piedistalli, e sopra più niente
        for (const [x, h] of [[262, 9], [302, 22], [378, 14], [420, 6]]) { const P = Q.map(c => mesc(c, 0.3)); t.pezzo(NERO, q => { q.rett(x - 15, 168, 30, 22, P[0]); q.rett(x - 15, 168, 30, 2, P[1]); q.rett(x + 9, 168, 6, 22, P[2]); q.poligono([[x - 11, 168], [x - 9, 168 - h], [x - 3, 172 - h - 7], [x + 2, 168 - h], [x + 7, 165 - h], [x + 11, 168]], P[0]); }); for (const u of [-6, -1, 4]) t.rett(x + u, 170 - h, 1, h - 3, P[2]); }
      }
      salva('sfondo-lontano' + nome, t);
    }
    { // 2. Medio: il muro con gli archi chiusi in fretta, i pali, le radici, il varco in mezzo
      const t = new Scena(LARGO, FONDO), [VA, VB] = fondo ? [236, 444] : [206, 474], cx = 340, rx = (VB - VA) / 2, vuoto = dentroArco(cx, PAVIMENTO, rx, fondo ? 66 : 42);
      citta(t, fondo ? ['#383040', '#4a4052', '#2a2432', '#544c60', '#6e667c', '#342e3e'] : ['#4c3a36', '#604a42', '#382a2a', '#6a4a42', '#8a6656', '#42302e'], fondo ? 41 : 11);
      blocchi(t, SINISTRA, 0, DESTRA, PAVIMENTO, M, fondo ? 30 : 20, fondo ? 14 : 9, 5);
      // gli archi laterali, murati con mattoni di un altro colore, e chi c'è rimasto dentro
      const posti = fondo ? [[-320, 50], [-176, 50], [-32, 50], [112, 50], [568, 50], [712, 50], [856, 50], [1000, 50]] : [[-330, 46], [-196, 46], [-62, 46], [72, 46], [608, 46], [742, 46], [876, 46], [1010, 46]];
      posti.forEach(([x, r], i) => {
        const dentro = dentroArco(x, PAVIMENTO, r, 74), chiuso = i % 3 !== 2 || (fondo && i !== 3 && i !== 4), T = fondo ? [['#7e7886', '#767080', '#868090'], '#9c96a8', '#46404e'] : [['#a08870', '#947c66', '#aa9078'], '#c4ac90', '#5a483e'];
        t.pezzo(NERO, q => { for (let y = PAVIMENTO - 74 - r; y < PAVIMENTO; y++) for (let u = -r; u <= r; u++) if (dentro(x + u, y)) q.punto(x + u, y, '#16121a'); });
        if (chiuso) { const alto = PAVIMENTO - (i % 4 === 1 ? 92 : 130); blocchi(t, x - r, alto, x + r, PAVIMENTO, T, 15, 7, i + 30, (u, v) => (dentro(u - 3, v) || dentro(u + 3, v)) && (v > alto + 9 || dado(Math.round(u) + 900, i) > 45));
          const come = ['faccia', 'mano', 'cazzuola'][(i + (fondo ? 1 : 0)) % 3]; murato(t, x + (i % 2 ? 9 : -10), PAVIMENTO - (come === 'faccia' ? 62 : 70), come, [T[0][0], T[1], '#5c5040']); if (i % 3 === 0) murato(t, x + 20, PAVIMENTO - 46, 'mano', [T[0][0], T[1], '#5c5040']); }
        else { t.rett(x - r + 6, PAVIMENTO - 3, r * 2 - 12, 3, '#3a3034'); for (const u of [-16, 10]) { t.rett(x + u, PAVIMENTO - 46, 3, 2, '#ffd27a'); t.rett(x + u + 6, PAVIMENTO - 46, 3, 2, '#ffd27a'); } }
        arco(t, x, PAVIMENTO, r, 74, Q, 10);
      });
      // le lesene tra un arco e l'altro
      for (const x of (fondo ? [-248, -104, 40, 640, 784, 928] : [-263, -129, 5, 675, 809, 943])) { t.pezzo(NERO, q => { q.rett(x - 9, 26, 18, 160, Q[0]); q.rett(x - 9, 26, 3, 160, Q[1]); q.rett(x + 5, 26, 4, 160, Q[2]); q.rett(x - 14, 24, 28, 8, Q[1]); q.rett(x - 14, 30, 28, 2, Q[2]); q.rett(x - 13, 176, 26, 10, Q[0]); q.rett(x - 13, 176, 26, 2, Q[1]); }); for (let y = 46; y < 176; y += 18) t.rett(x - 9, y, 18, 1, Q[2]); }
      // il varco: niente di disegnato, così si vede lo strato dietro
      arco(t, cx, PAVIMENTO, rx, fondo ? 66 : 42, Q, 15);
      const L = t.lato; for (let y = -10; y < PAVIMENTO; y++) for (let x = VA; x < VB; x++) if (vuoto(x, y) && (y > PAVIMENTO - (fondo ? 66 : 42) || (x - cx) ** 2 + (y - PAVIMENTO + (fondo ? 66 : 42)) ** 2 < (rx - 1) ** 2)) t.px[(y + SOPRA) * t.l + x + L] = null;
      // le radici, che sono scese a vedere chi tira i fili dell'acqua
      for (const [p, g] of (fondo ? [[[[150, -60], [146, 4], [164, 60], [150, 110], [160, 148]], 7], [[[530, -70], [536, 6], [520, 50], [534, 96]], 6], [[[-60, -50], [-70, 30], [-50, 80], [-66, 130]], 7], [[[760, -60], [750, 20], [772, 90], [756, 150]], 7]]
        : [[[[20, -90], [28, -10], [8, 40], [26, 90], [10, 140], [20, 186], [-20, 196]], 10], [[[250, -60], [240, -14], [262, 14], [248, 44]], 5], [[[420, -70], [432, -12], [414, 20], [430, 62]], 6], [[[650, -80], [640, 0], [662, 50], [640, 104], [660, 160], [690, 192]], 9], [[[-230, -60], [-220, 20], [-242, 70], [-226, 120]], 7], [[[900, -70], [912, 10], [894, 70], [910, 140]], 8]])) { radice(t, p, g, R); const [x, y] = p[2], v = x % 2 ? 1 : -1; radice(t, [[x, y], [x + v * 14, y + 16], [x + v * 20, y + 40]], g * 0.5, R); radice(t, [[p[1][0], p[1][1] + 14], [p[1][0] - v * 18, p[1][1] + 30], [p[1][0] - v * 22, p[1][1] + 54]], g * 0.4, R); }
      // il soffitto: lastroni che hanno ceduto ognuno per conto suo
      for (let x = SINISTRA - 10, i = 0; x < DESTRA; i++) { const l = 58 + dado(i, 71) % 40, giu = Math.abs(x + l / 2 - cx) < rx ? 0 : dado(i, 72) % 9, v = (dado(i, 73) % 7) - 3; t.pezzo(NERO, q => { q.poligono([[x, -14], [x + l, -14], [x + l - 1, 8 + giu + v], [x, 8 + giu - v]], Q[0]); q.poligono([[x, 3 + giu - v], [x + l - 1, 3 + giu + v], [x + l - 1, 8 + giu + v], [x, 8 + giu - v]], Q[2]); q.linea(x + 1, -13, x + l - 2, -13, Q[1], 2); }); if (i % 2) { t.linea(x + l * 0.4, -10, x + l * 0.52, -2, Q[2]); t.linea(x + l * 0.52, -2, x + l * 0.45, 6 + giu, Q[2]); } x += l; }
      // il pavimento: terra battuta, tavole per non affondare
      t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, fondo ? '#4e4854' : '#5e4a42'); t.rett(SINISTRA, PAVIMENTO, TUTTA, 2, fondo ? '#8a8490' : '#94785f');
      if (fondo) for (let r = 0, y = PAVIMENTO + 3; y < FONDO; r++) { const h = 12 + r * 4; for (let i = -14; i < 15; i++) { const z = 1 + (y - PAVIMENTO) / 90, z2 = 1 + (y + h - PAVIMENTO) / 90, d = r % 2 * 34, a = cx + (i * 68 + d) * z, b = cx + ((i + 1) * 68 + d) * z, a2 = cx + (i * 68 + d) * z2, b2 = cx + ((i + 1) * 68 + d) * z2, n = dado(i + 40, r + 90); t.poligono([[a, y], [b - 2, y], [b2 - 2, y + h - 2], [a2, y + h - 2]], ['#6e6872', '#66606a', '#767079'][n % 3]); t.linea(a, y, b - 2, y, '#8a8490'); if (n % 5 === 0) t.linea(a + 20 * z, y, a2 + 30 * z2, y + h - 3, '#3c3642'); } y += h; }
      else { for (let i = 0; i < 620; i++) { const y = PAVIMENTO + 4 + dado(i, 81) * 2.6, x = SINISTRA + dado(i, 82) * 14.8 + dado(i, 83) / 7, l = 2 + dado(i, 84) % 4 + (y - PAVIMENTO) / 40; t.rett(x, y, l * 2, l * 0.6, i % 3 ? '#4c3a36' : '#7a6252'); }
        for (const [x, y, l, v] of [[-300, 200, 130, 4], [-90, 226, 150, -5], [96, 204, 120, 3], [300, 236, 170, -3], [508, 206, 130, 5], [690, 232, 140, -4], [890, 204, 130, 3], [180, 300, 220, 8], [520, 330, 230, -9], [-180, 320, 220, 7], [820, 310, 220, 6]]) { const h = 9 + (y - PAVIMENTO) / 12; t.pezzo(NERO, q => { q.poligono([[x, y], [x + l, y + v], [x + l + 4, y + v + h], [x + 3, y + h]], LEGNO[1]); q.linea(x + 1, y, x + l - 1, y + v, LEGNO[0], 2); q.linea(x + 8, y + h * 0.6, x + l - 10, y + v + h * 0.6, LEGNO[3] || LEGNO[1]); }); for (const u of [8, l - 8]) t.rett(x + u, y + v * u / l + 3, 2, 2, FERRO[0]); } }
      // i pali: pochi, e ognuno regge più di quanto dovrebbe
      for (const [x, su, storto] of (fondo ? [[-248, 20, 6], [176, 14, -5], [504, 14, 6], [930, 18, -6]] : [[-380, 14, 5], [-263, 18, -4], [-120, 16, 6], [140, 14, 7], [184, 14, -3], [500, 14, 5], [546, 14, -7], [690, 18, 4], [822, 16, -6], [950, 16, 5]])) palo(t, x, su, PAVIMENTO + 5, storto, dado(x + 500, 2) % 4);
      if (!fondo) for (const [a, b] of [[140, 184], [500, 546]]) t.pezzo(NERO, q => { q.linea(a + 3, 84, b - 2, 130, LEGNO[0], 6); q.linea(a + 3, 82, b - 2, 128, LEGNO[2], 1); });
      if (fondo) for (const [x, h] of [[200, 12], [480, 26], [-176, 18], [856, 16]]) { // i piedistalli delle sorelle: qualcuna ha lasciato i piedi, qualcuna l'orlo della veste
        const y = PAVIMENTO + 6; t.pezzo(NERO, q => { q.rett(x - 21, y - 26, 42, 26, Q[0]); q.rett(x - 24, y - 29, 48, 5, Q[1]); q.rett(x - 24, y - 4, 48, 5, Q[0]); q.rett(x + 13, y - 24, 8, 20, Q[2]); }); t.pezzo(NERO, q => { q.poligono([[x - 16, y - 29], [x - 14, y - 29 - h], [x - 8, y - 33 - h], [x - 3, y - 26 - h], [x + 4, y - 31 - h], [x + 9, y - 22 - h], [x + 15, y - 29]], Q[1]); }); for (const u of [-11, -6, -1, 4, 9]) t.rett(x + u, y - 28 - h * 0.7, 2, h * 0.7 - 1, Q[2]); t.rett(x - 10, y - 18, 16, 2, Q[2]); }
      // macerie ai piedi dei muri, e il filo a piombo che nessuno ha più guardato
      for (let i = 0; i < 46; i++) { const x = SINISTRA + 10 + dado(i, 91) * 14.6, m = 4 + dado(i, 92) % 8; if (x > VA + 20 && x < VB - 20) continue; const y = PAVIMENTO + 3 + dado(i, 93) % 9; t.pezzo(NERO, q => { q.poligono([[x, y], [x + 1, y - m * 0.7], [x + m, y - m * 0.8], [x + m * 1.4, y - 1], [x + m * 1.3, y]], i % 3 ? M[0][i % 2] : Q[0]); q.linea(x + 2, y - m * 0.7, x + m - 1, y - m * 0.8, i % 3 ? M[1] : Q[1]); }); }
      for (const x of (fondo ? [60, 620] : [-20, 560, 850])) { t.rett(x, 8, 1, 92, '#d8ccb0'); t.pezzo(NERO, q => q.poligono([[x - 4, 100], [x + 5, 100], [x + 4, 108], [x + 1, 116], [x - 3, 108]], FERRO[0])); t.rett(x - 2, 101, 2, 6, FERRO[2] || FERRO[1]); }
      for (const x of [-130, 110, 570, 790]) lanterna(t, x, fondo ? 50 : 42, 6);
      salva('sfondo-medio' + nome, t);
    }
    { // 3. Vicino: un palo, un pezzo d'arco e le radici, così vicini da essere solo sagome
      const t = new Scena(LARGO + 20, ALTO, 0), [C, CL, CS] = fondo ? ['#1e1a24', '#3a3444', '#121016'] : ['#221a1c', '#443430', '#140f13'], F = LARGO + 19;
      t.pezzo(CS, q => { q.poligono([[14, -SOPRA], [34, -SOPRA], [26, 262], [6, 262]], C); }); t.linea(16, -SOPRA, 8, 262, CL); for (const y of [-300, -190, -70, 60, 176]) t.pezzo(CS, q => { q.rett(5 + (176 - y) / 30, y, 27, 8, C); q.rett(5 + (176 - y) / 30, y, 27, 1, CL); });
      t.pezzo(CS, q => { q.poligono([[0, 262], [0, 236], [18, 228], [40, 236], [52, 250], [74, 252], [82, 262]], C); }); t.linea(18, 229, 40, 237, CL); t.linea(52, 251, 74, 253, CL);
      t.pezzo(CS, q => { for (let g = 0; g <= 90; g += 0.5) for (let r = 96; r < 122; r += 0.8) { const a = g * Math.PI / 180; q.rett(F - 118 + Math.sin(a) * r, 64 - Math.cos(a) * r, 1, 1, r > 120 ? CL : C); } q.rett(F - 22, 62, 26, 200, C); q.rett(F - 22, 62, 1, 200, CL); });
      for (let i = 1; i < 9; i++) { const a = i / 9 * Math.PI / 2; t.linea(F - 118 + Math.sin(a) * 97, 64 - Math.cos(a) * 97, F - 118 + Math.sin(a) * 120, 64 - Math.cos(a) * 120, CS); } for (let y = 84; y < 262; y += 24) t.rett(F - 22, y, 24, 2, CS);
      for (const [p, g] of [[[[70, -SOPRA], [62, -200], [78, -60], [60, 10], [74, 52], [66, 78]], 6], [[[92, -SOPRA], [100, -100], [90, -20], [96, 16]], 4], [[[F - 70, -SOPRA], [F - 60, -210], [F - 76, -110], [F - 64, -40]], 6], [[[F - 40, -60], [F - 52, 10], [F - 36, 60], [F - 46, 104]], 5]]) { const k = curva(p); t.pezzo(CS, q => k.forEach(([x, y], i) => q.ellisse(x, y, Math.max(1, g * (1 - i / k.length * 0.8)), Math.max(1, g * (1 - i / k.length * 0.8)), C))); k.forEach(([x, y], i) => i % 3 || t.rett(x - g * (1 - i / k.length * 0.8) + 1, y, 1, 2, CL)); }
      if (fondo) { t.pezzo(CS, q => { q.rett(F - 92, 236, 54, 26, C); q.rett(F - 92, 236, 54, 1, CL); q.poligono([[F - 84, 236], [F - 80, 214], [F - 70, 220], [F - 62, 208], [F - 52, 222], [F - 46, 236]], C); }); t.linea(F - 80, 215, F - 70, 221, CL); }
      salva('sfondo-vicino' + nome, t);
    }
  }
  // Il piano della torre e lo stendardo. Le finestre stanno allo stesso posto delle altre, perché titolo.js ci accende sopra le sue
  {
    const t = new Tela(112, 56), [Q, QL, QO] = ['#8c8476', '#b4ac98', '#565048'], [a, o, l] = LEGNO; t.rett(6, 0, 100, 56, '#4a2e30');
    for (let r = 0; r < 7; r++) for (let x = 6 - r % 2 * 7, i = 0; x < 106; x += 14, i++) { const da = Math.max(6, x), fine = Math.min(106, x + 13); if (fine > da) { t.rett(da, r * 7, fine - da, 6, ['#8a5646', '#7e4c40', '#94604c'][dado(i, r) % 3]); t.rett(da, r * 7, fine - da, 1, '#b07a60'); } }
    for (const x of [32, 68]) { t.pezzo(NERO, q => { q.ellisse(x + 5.5, 15, 9, 8, Q); q.rett(x - 3, 15, 18, 21, Q); q.rett(x - 3, 15, 2, 21, QL); q.rett(x + 13, 15, 2, 21, QO); }); t.rett(x, 14, 12, 20, '#262a45'); t.rett(x + 5, 14, 2, 20, NERO); t.rett(x, 23, 12, 1, NERO); }
    for (const [x, d] of [[18, 3], [56, 0], [94, -3]]) { t.pezzo(NERO, q => { q.poligono([[x - 3 + d, 6], [x + 3 + d, 6], [x + 3, 45], [x - 3, 45]], a); q.linea(x + 3 + d, 6, x + 3, 44, o); q.linea(x - 2 + d, 6, x - 2, 44, l); q.rett(x - 9 + d, 2, 19, 5, l); q.rett(x - 9 + d, 5, 19, 2, o); }); t.pezzo(NERO, q => q.rett(x - 4, 24, 9, 3, FERRO[0])); }
    t.pezzo(NERO, q => { q.linea(104, 0, 99, 14, '#6a4a3a', 4); q.linea(99, 14, 103, 27, '#6a4a3a', 3); q.linea(99, 14, 93, 23, '#6a4a3a', 2); });
    t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO); t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, Q); q.rett(1, 46, 110, 2, QL); q.rett(1, 53, 110, 2, QO); }); for (const x of [22, 47, 78, 97]) t.rett(x, 48, 1, 5, QO);
    salva('titolo-piano-ribalta-fondamenta', t);
    const s = new Tela(18, 32); s.pezzo(NERO, q => { q.poligono([[3, 4], [14, 4], [14, 29], [9, 24], [8, 24], [3, 29]], '#8c8068'); q.rett(3, 4, 2, 23, '#5c5444'); }); s.pezzo(NERO, q => q.rett(1, 2, 16, 2, '#d8b484')); s.scritta(6, 11, ['hhhhh', 'h.h.h', '.hhh.', '..h..', '.hhh.'], { h: '#ffe08a' });
    salva('titolo-stendardo-ribalta-fondamenta', s);
  }
};
