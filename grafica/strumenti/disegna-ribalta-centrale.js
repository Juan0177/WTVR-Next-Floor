// La Centrale di Ribalta: chi ci lavora, le macchine che hanno imparato a muoversi, il Trasformatore e la Dinamo. Lo chiama disegna.js: da solo non disegna niente.
module.exports = kit => {
  const { Tela, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, NERO } = kit, RAD = Math.PI / 180, C = g => Math.cos(g * RAD), S = g => Math.sin(g * RAD);
  // Le tinte di tutta la zona: pieno, ombra, luce. VIVA è la corrente, e sta solo dove passa davvero
  const FERRO = ['#5c6278', '#383c50', '#9aa2b8'], RAME = ['#c07a2a', '#7c4618', '#f0b45a'], OTTONE = ['#d0a83c', '#8a6420', '#fff0a8'], VERDE = ['#4f7f6a', '#2f5247', '#8cbca0'], COCCIO = ['#dfe3e0', '#9aa4a8', '#ffffff'], VIVA = '#8fe8ff', ACCESO = '#ffe08a', SPENTO = '#4a4438', GOMMA = ['#3a3446', '#241f30', '#645a78'], CARNE = '#c89a80';
  const foglio = (nome, l, a, righe, via = 0) => { const t = new Tela(l * 6, (a - via) * righe.length); righe.forEach((r, j) => r.forEach((f, i) => { const o = new Tela(l, a - via); o.incolla(f.t || f, 0, -via); t.incolla(o, i * l, j * (a - via)); })); salva('ribalta-' + nome, t); };
  // Una tela pende in avanti (q > 0) o indietro: ogni riga scorre di lato, e i piedi non si muovono
  const pende = (t, q, terra, x = 0) => { const o = new Tela(t.l, t.a); for (let y = 0; y < t.a; y++) for (let u = 0; u < t.l; u++) { const c = t.px[y * t.l + u]; if (c) o.punto(u + x + Math.round(Math.max(0, terra - y) * q), y, c); } return o; };
  const steso = (t, gradi, cx, cy, terra, dx = 0) => { const r = t.ruotata(gradi, cx, cy, dx); let fondo = 0; r.px.forEach((c, i) => { if (c) fondo = Math.floor(i / r.l); }); const o = new Tela(t.l, t.a); o.incolla(r, 0, terra - fondo); return o; };
  // Una scintilla a zig-zag: azzurra fuori, bianca dentro
  const arco = (t, punti, s = 1) => { punti.forEach((p, i) => i && t.linea(...punti[i - 1], ...p, VIVA, s + 2)); punti.forEach((p, i) => i && t.linea(...punti[i - 1], ...p, '#ffffff', s)); };
  const scintille = (t, cx, cy, r, n, giro = 0) => { for (let i = 0; i < n; i++) { const g = giro + i * 360 / n, k = i % 2 ? 0.75 : 1; arco(t, [[cx + C(g) * r, cy + S(g) * r], [cx + C(g + 9) * (r + 5 * k), cy + S(g + 9) * (r + 5 * k)], [cx + C(g - 5) * (r + 11 * k), cy + S(g - 5) * (r + 11 * k)]]); } };
  // Un cavo di gomma lungo una spezzata, con un filo di luce sopra
  const cavo = (t, punti, s = 6, [c, , luce] = GOMMA) => { t.pezzo(NERO, q => punti.forEach((p, i) => i && q.linea(...punti[i - 1], ...p, c, s))); punti.forEach((p, i) => i && t.linea(punti[i - 1][0], punti[i - 1][1] - s / 2 + 1, p[0], p[1] - s / 2 + 1, luce)); };
  const curva = (a, b, c, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, h = 1 - k; return [0, 1].map(j => h * h * a[j] + 2 * h * k * b[j] + k * k * c[j]); });
  const bulbo = (t, x, y, r, acceso, c = ACCESO) => { t.pezzo(NERO, q => { q.rett(x - r * 0.5, y + r * 0.6, r, r * 0.9, FERRO[0]); q.ellisse(x, y, r, r, acceso ? c : SPENTO); }); t.rett(Math.round(x - r * 0.4), Math.round(y - r * 0.5), Math.max(1, Math.round(r / 3)), Math.max(1, Math.round(r / 3)), acceso ? '#ffffff' : '#8a8270'); };
  const omino = (t, x, y, passo, c = '#14111c') => { t.rett(x - 1, y - 9, 3, 3, c); t.rett(x - 1, y - 6, 3, 4, c); t.linea(x, y - 3, x - 2 + passo, y, c); t.linea(x, y - 3, x + 2 - passo, y, c); t.linea(x + 1, y - 5, x + 3, y - 6 + passo % 2, c); };

  /* --- Turbina: una ruota in una gabbia di ferro. Dentro c'è qualcuno che cammina, e non può smettere ------------------------------- */
  {
    const L = 104, T = 96, turbina = ({ giro = 0, acceso, passo = 0, ferma, crepa }) => {
      const t = new Tela(L, 104), cx = 51, cy = 52;
      t.pezzo(NERO, q => { q.poligono([[20, T], [30, 62], [38, 62], [34, T]], FERRO[1]); q.poligono([[84, T], [74, 62], [66, 62], [70, T]], FERRO[1]); });
      t.pezzo(NERO, q => { q.ellisse(cx, cy, 41, 41, FERRO[0]); });
      t.ellisse(cx, cy, 38, 38, '#3f6a78'); t.ellisse(cx, cy, 30, 30, acceso ? '#2c5a70' : '#1c2c3a');
      for (let i = 0; i < 12; i++) { const g = giro + i * 30; t.poligono([[cx + C(g) * 29, cy + S(g) * 29], [cx + C(g + 11) * 38, cy + S(g + 11) * 38], [cx + C(g + 22) * 38, cy + S(g + 22) * 38], [cx + C(g + 8) * 29, cy + S(g + 8) * 29]], i % 2 ? '#7ab0bc' : '#a8d4d8'); }
      for (let i = 0; i < 6; i++) { const g = giro + i * 60; t.linea(cx + C(g) * 8, cy + S(g) * 8, cx + C(g) * 29, cy + S(g) * 29, FERRO[0], 2); }
      // chi la fa girare: i piedi sul bordo, le mani sulla sbarra
      t.pezzo(NERO, q => { const y = cy + 28 - (passo % 2); q.ellisse(cx + 2, y - 23, 4, 4, CARNE); q.poligono([[cx - 4, y - 19], [cx + 4, y - 19], [cx + 3, y - 9], [cx - 4, y - 9]], '#8a6a5c'); q.linea(cx + 2, y - 16, cx + 11, y - 18, CARNE, 2); q.linea(cx - 1, y - 9, cx - 5 + passo * 2, y - 1, '#4a3c48', 3); q.linea(cx + 1, y - 9, cx + 5 - passo * 2, y - 1, '#4a3c48', 3); });
      t.rett(cx + 4, cy + 4 - (passo % 2), 1, 1, NERO);
      t.pezzo(NERO, q => { q.rett(cx - 33, cy - 1, 66, 4, FERRO[0]); q.rett(cx - 33, cy - 1, 66, 1, FERRO[2]); q.ellisse(cx, cy, 8, 8, RAME[0]); }); t.ellisse(cx, cy, 5, 5, ferma ? SPENTO : acceso ? '#ffffff' : ACCESO); if (!ferma) t.rett(cx + 1, cy - 2, 2, 4, NERO);
      for (let g = 200; g < 290; g += 2) t.punto(cx + C(g) * 40, cy + S(g) * 40, FERRO[2]);
      t.pezzo(NERO, q => { q.rett(12, T, 80, 6, FERRO[0]); q.rett(12, T, 80, 1, FERRO[2]); q.rett(12, T + 4, 80, 2, FERRO[1]); }); for (const x of [18, 50, 84]) t.rett(x, T + 2, 2, 2, FERRO[2]);
      if (crepa) for (const [a, b, c, d] of [[30, 26, 42, 38], [42, 38, 36, 50], [74, 34, 64, 44]]) t.linea(a, b, c, d, NERO, 2);
      if (acceso) scintille(t, cx, cy, 40, 7, giro);
      return t;
    };
    const rotta = (k, via) => { const t = new Tela(L, 104), r = turbina({ ferma: true, crepa: true, giro: 15 }); const ruota = new Tela(L, 104); ruota.incolla(r); t.incolla(steso(ruota, k, 50, 90, 101)); if (via) { omino(t, 80 + via * 5, 101, via % 2, CARNE); } return t; };
    foglio('turbina', L, 104, [
      [0, 1, 2, 1].map((p, i) => turbina({ giro: i * 7.5, passo: p })),
      [pende(turbina({ giro: 0, passo: 1 }), -0.08, T), pende(turbina({ giro: -12, passo: 2 }), -0.13, T, -2), pende(turbina({ giro: 20, acceso: true }), 0.05, T, 3), pende(turbina({ giro: 48, acceso: true, passo: 2 }), 0.17, T, 5), pende(turbina({ giro: 60, acceso: true, passo: 1 }), 0.12, T, 4), pende(turbina({ giro: 75, passo: 1 }), 0.04, T, 1)],
      [pende(turbina({ giro: 8, ferma: true }), -0.12, T, -3), pende(turbina({ giro: 4 }), -0.05, T, -1)],
      [pende(turbina({ ferma: true, giro: 8 }), -0.1, T, -2), turbina({ ferma: true, crepa: true, giro: 15 }), rotta(8, 0), rotta(14, 1), rotta(14, 2), rotta(14, 0)],
    ]);
  }

  /* --- Cavo scoperto: si è staccato dal muro e sta su da solo. La punta è di rame spelato ------------------------------------------- */
  {
    const L = 84, T = 82, cavoVivo = ({ punta = [58, 24], ondata = 0, acceso, chiuso, morto }) => {
      const t = new Tela(L, 88), [x, y] = punta, punti = [[10, T - 3], [24, T - 2], [38, T - 3], [41, T - 12], ...curva([41, T - 12], [24 + ondata, 46], [x - 12, y + 4], 12)];
      for (const [a, b] of [[4, 0], [12, -2]]) t.pezzo(NERO, q => q.ellisse(26 + a, T - 3 + b, 20 - a, 5, GOMMA[1]));
      t.pezzo(NERO, q => punti.forEach((p, i) => i && q.linea(...punti[i - 1], ...p, '#8f4f9a', 9)));
      punti.forEach((p, i) => { if (!i) return; const [a, b] = punti[i - 1]; t.linea(a - 2, b - 3, p[0] - 2, p[1] - 3, '#c48ccc', 2); if (i % 3 === 0) t.linea(p[0] - 3, p[1] + 3, p[0] + 3, p[1] + 3, '#5c2e68', 2); });
      // la guaina strappata, come una bocca, e i fili che ne escono
      t.pezzo(NERO, q => { q.poligono([[x - 15, y - 5], [x - 3, y - 9], [x + 4, y - 7], [x - 1, y - 1], [x + 5, y + 5], [x - 3, y + 9], [x - 15, y + 8]], '#8f4f9a'); }); t.linea(x - 12, y - 5, x - 2, y - 7, '#c48ccc');
      const apri = acceso ? 1.6 : morto ? 0.3 : 1;
      t.pezzo(NERO, q => { for (const [v, l] of [[-7, 13], [-2, 17], [3, 15], [8, 10]]) { q.linea(x - 3, y + v * 0.3, x + 6, y + v * 0.7 * apri, RAME[0], 2); q.linea(x + 6, y + v * 0.7 * apri, x + l, y + v * 1.2 * apri, RAME[2], 2); } });
      if (!chiuso) { t.pezzo(NERO, q => q.ellisse(x - 9, y - 2, 3, 3, acceso ? '#ffffff' : ACCESO)); t.rett(x - 8, y - 3, 1, 3, NERO); } else t.linea(x - 11, y - 2, x - 7, y - 1, NERO, 2);
      if (!morto) arco(t, acceso ? [[x + 14, y - 12], [x + 19, y - 4], [x + 13, y + 1], [x + 21, y + 9]] : ondata > 0 ? [[x + 15, y - 5], [x + 19, y], [x + 15, y + 4]] : [[x + 12, y + 8], [x + 17, y + 11], [x + 14, y + 15]]);
      if (acceso) for (const [a, b] of [[24, -9], [26, 4], [18, 16]]) t.rett(x + a, y + b, 2, 2, '#ffffff');
      return t;
    };
    const c = cavoVivo;
    foglio('cavo-scoperto', L, 88, [
      [c({}), c({ punta: [59, 25], ondata: 3 }), c({ punta: [60, 27], ondata: 5 }), c({ punta: [59, 25], ondata: 2 })],
      [c({ punta: [48, 22], ondata: -6 }), c({ punta: [40, 18], ondata: -14, acceso: true }), c({ punta: [52, 20], ondata: 8, acceso: true }), c({ punta: [60, 44], ondata: 26, acceso: true }), c({ punta: [60, 46], ondata: 28, acceso: true }), c({ punta: [59, 32], ondata: 10 })],
      [c({ punta: [44, 26], ondata: -12, chiuso: true }), c({ punta: [52, 26], ondata: -4, chiuso: true })],
      [c({ punta: [44, 26], ondata: -12, chiuso: true }), c({ punta: [56, 44], ondata: 10, chiuso: true }), c({ punta: [62, 64], ondata: 16, chiuso: true, morto: true }), c({ punta: [64, 76], ondata: 20, chiuso: true, morto: true }), c({ punta: [64, 77], ondata: 22, chiuso: true, morto: true }), c({ punta: [64, 77], ondata: 22, chiuso: true, morto: true })],
    ]);
  }

  /* --- Lampadina: vetro, zoccolo a vite e due fili per gambe. Il filamento ha la forma di qualcuno rannicchiato ------------------------ */
  {
    const L = 68, T = 74, luce = ({ su = 0, acceso = 1, gambe = [0, 0], chiuso, rotta = 0, mani = 0 }) => {
      const t = new Tela(L, 80), cx = 33, cy = 28 - su, b = cy + 24;
      if (acceso > 1) for (let i = 0; i < 12; i++) { const g = i * 30 + 15, k = i % 2 ? 29 : 32; t.linea(cx + C(g) * 24, cy + S(g) * 24, cx + C(g) * k, cy + S(g) * k, i % 2 ? ACCESO : '#ffffff', 2); }
      t.pezzo(NERO, q => { for (const [d, v] of [[-4, gambe[0]], [4, gambe[1]]]) { q.linea(cx + d, b + 10, cx + d * 2 + v, b + 17, RAME[0], 2); q.linea(cx + d * 2 + v, b + 17, cx + d * 1.6 + v, T - 1, RAME[0], 2); q.rett(cx + d * 1.6 + v - 1, T - 2, 6, 3, FERRO[1]); } });
      t.pezzo(NERO, q => { q.rett(cx - 8, b - 1, 16, 12, FERRO[0]); q.rett(cx - 6, b + 11, 12, 3, FERRO[1]); }); for (let y = 0; y < 12; y += 4) { t.linea(cx - 8, b + y, cx + 7, b + y + 2, FERRO[2]); t.linea(cx - 8, b + y + 2, cx + 7, b + y + 4, FERRO[1]); }
      const [v, o] = acceso ? [acceso > 1 ? '#fff6d0' : ACCESO, acceso > 1 ? ACCESO : '#d0a83c'] : ['#8c8a78', '#5f5d54'];
      t.pezzo(NERO, q => { q.ellisse(cx, cy, 21, 21, o); q.poligono([[cx - 17, cy + 12], [cx + 17, cy + 12], [cx + 8, b + 2], [cx - 8, b + 2]], o); }); t.ellisse(cx + 1, cy - 1, 18, 18, v); t.poligono([[cx - 12, cy + 12], [cx + 13, cy + 12], [cx + 7, b - 1], [cx - 6, b - 1]], v);
      // il filamento: una schiena curva, la testa tra le ginocchia, le mani sul vetro
      const F = acceso ? '#a85a1c' : '#2c2830'; t.linea(cx - 5, b - 2, cx - 6, cy + 12, F); t.linea(cx + 5, b - 2, cx + 6, cy + 12, F);
      t.ellisse(cx + 3, cy - 1, 4, 4, F); t.linea(cx - 1, cy + 1, cx - 6, cy + 6, F, 3); t.linea(cx - 6, cy + 6, cx - 5, cy + 11, F, 3); t.linea(cx - 5, cy + 11, cx + 4, cy + 4, F, 3); t.linea(cx + 4, cy + 4, cx + 6, cy + 12, F, 3);
      if (mani) { t.linea(cx, cy + 3, cx + 11, cy - 4, F, 2); t.rett(cx + 11, cy - 8, 4, 5, F); } if (!chiuso) t.rett(cx + 4, cy - 2, 2, 1, acceso ? '#ffffff' : '#8c8a78');
      for (const [x, y, l, h] of [[-13, -11, 3, 6], [-10, -14, 5, 2]]) t.rett(cx + x, cy + y, l, h, '#ffffff');
      if (rotta) { for (const p of [[[-20, -4], [-9, 0], [-12, 8]], [[12, -17], [8, -8], [16, -3], [10, 6]]]) p.forEach((a, i) => i && t.linea(cx + p[i - 1][0], cy + p[i - 1][1], cx + a[0], cy + a[1], NERO, 2)); }
      return t;
    };
    const pezzi = k => { const t = new Tela(L, 80); t.pezzo(NERO, q => { q.rett(28, T - 7 - (k ? 0 : 6), 16, 8, FERRO[0]); q.rett(44, T - 6 - (k ? 0 : 6), 3, 6, FERRO[1]); }); for (const x of [30, 34, 38, 42]) t.rett(x, T - 7 - (k ? 0 : 6), 1, 8, FERRO[2]); for (const [x, y, m] of [[12, 0, 5], [20, 2, 4], [52, 0, 5], [58, 3, 3], [24, 0, 3], [47, 1, 4]]) { const Y = k ? T : T - 14 - y * 6; t.pezzo(NERO, q => q.poligono([[x - m, Y], [x, Y - m - 2], [x + m, Y]], k ? '#8c8a78' : '#fff6d0')); } return t; };
    const l = luce;
    foglio('lampadina', L, 80, [
      [l({}), l({ su: 1, gambe: [0, 1] }), l({ su: 2, gambe: [-1, 1] }), l({ su: 1 })],
      [l({ su: -2, acceso: 0, gambe: [-2, 2] }), l({ su: -3, acceso: 0, gambe: [-3, 3], mani: 1 }), l({ su: 2, mani: 1 }), l({ su: 4, acceso: 2, mani: 1, gambe: [-3, 3] }), l({ su: 3, acceso: 2, mani: 1, gambe: [-2, 2] }), l({ su: 1 })],
      [pende(l({ chiuso: true, acceso: 0 }), -0.14, T, -2), pende(l({ chiuso: true }), -0.05, T)],
      [pende(l({ chiuso: true }), -0.12, T, -2), l({ chiuso: true, acceso: 0, rotta: 1, su: -2 }), pende(l({ chiuso: true, acceso: 2, rotta: 1, su: -3 }), 0.1, T), pezzi(0), pezzi(1), pezzi(1)],
    ]);
  }

  /* --- Condensatore: un vaso di vetro foderato di metallo, con un elettrodo in testa. Tiene tutto dentro, finché può -------------------- */
  {
    const L = 120, T = 90, vaso = ({ carico = 1, chiuso, crepa, sale = 0 }) => {
      const t = new Tela(L, 96), cx = 57, y = 34;
      t.pezzo(NERO, q => { q.rett(cx - 2, 14, 5, 22, OTTONE[0]); q.ellisse(cx, 11, 8, 8, OTTONE[0]); }); t.rett(cx - 2, 16, 1, 18, OTTONE[1]); t.ellisse(cx + 2, 9, 4, 4, OTTONE[2]);
      for (const d of [-1, 1]) cavo(t, curva([cx + d * 24, 56], [cx + d * 40, 60], [cx + d * (34 + sale), 80 - sale * 3], 6), 5);
      for (const d of [-1, 1]) t.pezzo(NERO, q => { const X = cx + d * (34 + sale), Y = 80 - sale * 3; q.rett(X - 4, Y - 2, 9, 9, RAME[0]); q.rett(X - 4, Y + 5, 3, 5, RAME[2]); q.rett(X + 2, Y + 5, 3, 5, RAME[2]); });
      t.pezzo(NERO, q => { q.rett(cx - 21, T - 4, 12, 7, FERRO[1]); q.rett(cx + 9, T - 4, 12, 7, FERRO[1]); });
      t.pezzo(NERO, q => { q.poligono([[cx - 17, y], [cx + 17, y], [cx + 26, y + 11], [cx + 26, T - 2], [cx - 26, T - 2], [cx - 26, y + 11]], '#4a5a8a'); });
      t.poligono([[cx - 15, y + 2], [cx + 15, y + 2], [cx + 23, y + 12], [cx + 23, y + 22], [cx - 23, y + 22], [cx - 23, y + 12]], '#22304c');          // il vetro, e quanto è già salito
      const h = [0, 6, 12, 19][carico]; if (h) { t.rett(cx - 22, y + 23 - h, 45, h, carico > 2 ? '#d8f8ff' : VIVA); t.rett(cx - 22, y + 23 - h, 45, 2, '#ffffff'); }
      t.rett(cx - 23, y + 24, 47, 30, '#5c70a4'); t.rett(cx - 23, y + 24, 6, 30, '#34426c'); t.rett(cx - 23, y + 24, 47, 2, '#9cb0dc'); for (const k of [33, 45]) t.rett(cx - 23, y + k, 47, 1, '#34426c');
      t.pezzo(NERO, q => { q.rett(cx - 19, y - 4, 38, 7, GOMMA[0]); q.rett(cx - 19, y - 4, 38, 2, GOMMA[2]); });
      if (chiuso) for (const d of [-4, 11]) t.rett(cx + d, y + 35, 6, 2, NERO); else for (const d of [-4, 11]) { t.rett(cx + d - 1, y + 31, 8, 8, NERO); t.rett(cx + d, y + 32, 6, 6, carico > 2 ? '#ffffff' : ACCESO); t.rett(cx + d + 3, y + 34, 2, 3, NERO); }
      if (crepa) { t.linea(cx - 18, y + 8, cx - 6, y + 20, '#ffffff'); t.linea(cx - 6, y + 20, cx - 12, y + 34, NERO, 2); t.linea(cx + 20, y + 10, cx + 10, y + 26, '#ffffff'); }
      if (carico > 2) scintille(t, cx, 11, 11, 5, 180); else if (carico > 1) arco(t, [[cx - 9, 6], [cx - 15, 10], [cx - 12, 15]]);
      return t;
    };
    const v = vaso, giu = k => steso(v({ carico: 0, chiuso: true, crepa: true }), k, 57, 80, 93, -k / 5);
    foglio('condensatore', L, 96, [
      [v({}), v({ carico: 2 }), v({ carico: 2 }), v({})],
      [pende(v({ carico: 2, sale: 1 }), -0.05, T), pende(v({ carico: 3, sale: 2 }), -0.1, T, -2), pende(v({ carico: 3, sale: 4 }), 0.04, T, 1), pende(v({ carico: 3, sale: 6 }), 0.14, T, 3), pende(v({ carico: 1, sale: 5 }), 0.1, T, 3), v({ sale: 2 })],
      [pende(v({ chiuso: true, sale: 3 }), -0.13, T, -2), pende(v({ chiuso: true }), -0.05, T)],
      [pende(v({ chiuso: true, sale: 3 }), -0.13, T, -2), pende(v({ chiuso: true, crepa: true, carico: 3, sale: 4 }), -0.05, T), giu(-25), giu(-60), giu(-88), giu(-88)],
    ]);
  }

  /* --- Isolatore: campane di coccio infilate su un perno di ferro. Dove c'è lui non passa niente --------------------------------------- */
  {
    const L = 104, T = 88, pila = ({ su = 0, chiuso, apre = 0, crepa }) => {
      const t = new Tela(L, 94), cx = 50;
      t.pezzo(NERO, q => { q.rett(cx - 2, 8 - su, 5, 12, FERRO[0]); q.rett(cx - 6, 6 - su, 13, 4, FERRO[1]); });
      for (const d of [-1, 1]) { const X = cx + d * (29 + apre), Y = 60 - apre * 2.4; t.pezzo(NERO, q => { q.linea(cx + d * 18, 50, X, Y - 8, FERRO[0], 4); q.linea(X, Y - 8, X, Y, FERRO[0], 4); }); t.pezzo(NERO, q => q.poligono([[X - 5, Y], [X + 5, Y], [X + 9, Y + 11], [X - 9, Y + 11]], '#7cc4b0')); t.rett(X - 4, Y + 1, 2, 9, '#d4fff0'); t.rett(X - 9, Y + 10, 19, 2, '#3f8474'); }
      t.pezzo(NERO, q => { q.rett(cx - 12, T - 6, 25, 5, FERRO[1]); q.rett(cx - 17, T - 2, 35, 6, FERRO[0]); q.rett(cx - 17, T - 2, 35, 1, FERRO[2]); });
      [[74, 21, 12], [60, 24, 14], [43, 25, 17], [24, 20, 19]].forEach(([y, r, h], i) => { const Y = y - su * (i + 1) / 4; t.pezzo(NERO, q => { q.poligono([[cx - r * 0.45, Y - h * 0.45], [cx + r * 0.45, Y - h * 0.45], [cx + r, Y + h * 0.35], [cx + r, Y + h * 0.6], [cx - r, Y + h * 0.6], [cx - r, Y + h * 0.35]], COCCIO[0]); }); t.poligono([[cx - r * 0.45, Y - h * 0.4], [cx - r * 0.1, Y - h * 0.4], [cx - r * 0.5, Y + h * 0.55], [cx - r + 1, Y + h * 0.55], [cx - r + 1, Y + h * 0.35]], COCCIO[1]); t.linea(cx + r * 0.45, Y - h * 0.3, cx + r - 3, Y + h * 0.3, COCCIO[2], 2); t.rett(cx - r + 1, Y + h * 0.6 - 1, r * 2 - 1, 1, '#6c767e'); });
      const y = 22 - su; if (chiuso) for (const d of [0, 9]) t.rett(cx + d, y + 6, 5, 2, NERO); else for (const d of [0, 9]) { t.rett(cx + d, y + 3, 5, 6, NERO); t.rett(cx + d + 2, y + 5, 2, 3, '#7cc4b0'); }
      if (crepa) { t.linea(cx - 14, 40, cx - 4, 50, NERO, 2); t.linea(cx - 4, 50, cx - 10, 60, NERO, 2); t.linea(cx + 14, 20, cx + 7, 32, NERO, 2); }
      return t;
    };
    const p = pila, cocci = n => { const t = new Tela(L, 94); [[50, 82, 21], [35, 86, 15], [67, 86, 17]].slice(0, n).forEach(([x, y, r]) => { t.pezzo(NERO, q => q.poligono([[x - r * 0.5, y - 9], [x + 2, y - 12], [x + r * 0.6, y - 4], [x + r, y + 5], [x - r, y + 5]], COCCIO[0])); t.poligono([[x - r * 0.4, y - 7], [x - 1, y - 6], [x - r * 0.4, y + 4], [x - r + 2, y + 4]], COCCIO[1]); }); for (const [x, y] of [[21, 90], [81, 89], [57, 91]]) t.pezzo(NERO, q => q.poligono([[x - 4, y], [x, y - 5], [x + 4, y]], COCCIO[0])); return t; };
    foglio('isolatore', L, 94, [
      [p({}), p({ su: 1 }), p({ su: 2, apre: 1 }), p({ su: 1 })],
      [pende(p({ su: 2, apre: 2 }), -0.07, T), pende(p({ su: 4, apre: 5 }), -0.12, T, -1), pende(p({ su: 2, apre: 8 }), 0.05, T, 2), pende(p({ apre: 6 }), 0.17, T, 4), pende(p({ apre: 4 }), 0.12, T, 3), p({ su: 1, apre: 1 })],
      [pende(p({ chiuso: true, su: -1 }), -0.13, T, -1), pende(p({ chiuso: true }), -0.05, T)],
      [pende(p({ chiuso: true }), -0.13, T, -1), p({ chiuso: true, crepa: true, su: -2 }), steso(p({ chiuso: true, crepa: true }), -28, 50, 84, 91), cocci(2), cocci(3), cocci(3)],
    ]);
  }

  /* --- Chi lavora: l'Operaio ha la spina nella schiena, il Manutentore ha il nastro. Nessuno dei due ha mai visto finire un turno ------- */
  ADDOSSO.testa.lampadaElmetto = (t, x, y, [c, ombra, luce], chiusi) => {
    t.pezzo(NERO, q => { q.ellisse(x - 0.5, y - 5.4, 8, 6, c); q.rett(x - 8, y - 5.4, 16, 2, c); q.rett(x - 8, y - 4, 17, 1.4, ombra); });
    t.pezzo(null, q => { q.rett(x - 5, y - 10, 4, 1, luce); q.rett(x - 6, y - 9, 1, 3, luce); });
    t.pezzo(NERO, q => q.ellisse(x + 5.4, y - 7.4, 2.4, 2.4, chiusi ? SPENTO : ACCESO)); if (!chiusi) t.pezzo(null, q => q.rett(x + 5, y - 8.4, 1.4, 1.4, '#ffffff'));
  };
  ADDOSSO.testa.sfinito = (t, x, y, [c], chiusi) => { t.pezzo(null, q => { q.rett(x + 1, y + 2, 1.6, 0.9, c); q.rett(x + 4, y + 2, 1.6, 0.9, c); q.rett(x + 2, y + 5, 3, 0.8, '#5c3a34'); }); };
  ADDOSSO.dietro.spina = (t, { sx, sy, m, p }, [c, luce, rame]) => {
    if (p.cade) return; const v = [0, 1, 1, 0][p.onda || 0];
    t.pezzo(NERO, q => { const P = [[sx - m, sy + 5], [sx - m - 7, sy + 3 + v], [sx - m - 10, sy + 11], [sx - m - 8, sy + 20], [2, 44]]; P.forEach((a, i) => i && q.linea(...P[i - 1], ...a, c, 2.4)); });
    t.pezzo(NERO, q => { q.rett(sx - m - 4, sy + 2, 4, 6, rame); q.rett(sx - m - 4, sy + 2, 4, 1.4, luce); });
  };
  // La chiave inglese: manico lungo, due ganasce, e la ghiera rossa che si stringe
  ARMI.inglese = (t, P, s) => {
    t.pezzo(NERO, q => { q.linea(...P(-6), ...P(13), s.ferro, 3); q.poligono([P(12, -3.4), P(16, -5), P(23, -4.6), P(23, -1.4), P(18, -1), P(18, 2), P(23, 2.4), P(22, 5.6), P(15, 5.4), P(12, 3)], s.ferro); });
    t.pezzo(null, q => { q.linea(...P(-5, -1), ...P(12, -1), s.ferroLuce); q.linea(...P(16, -4), ...P(22, -3.8), s.ferroLuce); q.linea(...P(13.4, -2.6), ...P(13.4, 3), s.legno, 1.6); });
  };
  Object.assign(STILI, {
    operaioNotte: {
      k: 1.3, lato: 80, dx: 8, dy: 12, largo: 6, braccia: 5, pelle: '#c8957a', pelleOmbra: '#8e5c50', capelli: '#3a2c30', capelliLuce: '#5a464a', veste: '#a8692f', vesteOmbra: '#6c401e', vesteLuce: '#d8985a', bracci: '#5a4650', gambe: '#6c401e', stivali: '#2a2430', cinta: '#3a3446',
      bretelle: '#3a3446', numero: ['#f0e6cc', '#a8323a'], lampadaElmetto: ['#d0a83c', '#8a6420', '#fff0a8'], sfinito: ['#7a4a58'], spina: ['#3a3446', '#fff0a8', '#c07a2a'], arma: 'inglese', legno: '#a8323a', ferro: '#9aa2b8', ferroLuce: '#ffffff', scia: '#ffe08a',
    },
    manutentoreNotte: {
      k: 1.05, lato: 66, dx: 8, dy: 10, largo: 4, braccia: 4, pelle: '#d8b098', pelleOmbra: '#a07868', capelli: '#8a8690', capelliLuce: '#c4c0c8', veste: '#5a7a4a', vesteOmbra: '#3a5234', vesteLuce: '#8cae74', bracci: '#5a7a4a', gambe: '#3a5234', stivali: '#2a2430', cinta: '#8a5a34',
      tracolla: ['#8a5a34', '#b8824c'], bisaccia: ['#8a5a34', '#5c3a24', '#d0a83c', '#3a3446'], sfinito: ['#7a5468'], arma: 'bende', bende: ['#3a3a50', '#8a88a8'], globo: '#8cf0a4', globoLuce: '#ffffff', coppola: ['#5a7a4a', '#3a5234', '#d0a83c'],
    },
  });
  {
    const c = 'operaioNotte', q = p => figura(c, p);
    foglio('operaio', 80, 80, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [1, i === 2 ? 2 : 1], mano: [35, 32 + g], dietro: [14, 32 + g], arma: 66, onda: i })),
      [q({ x: -1, busto: -2, mano: [18, 29], dietro: [28, 29], piedi: [15, 26], arma: 128 }), q({ x: -2, giu: 1, busto: -3, mano: [16, 26], dietro: [28, 28], piedi: [14, 27], arma: 142 }), q({ x: 2, giu: 1, busto: 3, mano: [31, 24], dietro: [14, 29], piedi: [15, 30], arma: 66, scia: [40, 130, 24] }), q({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 32], dietro: [12, 30], piedi: [14, 32], arma: -14, scia: [-40, 75, 24] }), q({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 33], dietro: [12, 31], piedi: [14, 32], arma: -20 }), q({ x: 1, giu: 1, busto: 1, mano: [34, 32], piedi: [16, 28], arma: 30 })],
      colpito(c), caduta(c),
    ]);
  }
  {
    const c = 'manutentoreNotte', q = p => figura(c, p);
    foglio('manutentore', 66, 66, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [1, i === 2 ? 2 : 1], mano: [34, 28 + g], dietro: [15, 32 + g], arma: 40 })),
      [q({ x: -1, busto: -1, mano: [32, 25], dietro: [14, 30], arma: 40 }), q({ x: -1, busto: -2, testa: [-1, 0], mano: [33, 21], dietro: [28, 26], arma: 40, acceso: true }), q({ x: -1, giu: 1, busto: -2, testa: [-1, 0], mano: [33, 20], dietro: [28, 25], arma: 40, acceso: true }), q({ x: 1, giu: 1, busto: 2, mano: [33, 25], dietro: [12, 28], piedi: [16, 29], arma: 40, acceso: true }), q({ x: 1, giu: 1, busto: 2, mano: [33, 26], dietro: [12, 29], piedi: [16, 29], arma: 40, acceso: true }), q({ mano: [33, 27], dietro: [14, 31], arma: 40 })],
      colpito(c), caduta(c),
    ]);
  }

  // Un braccio di macchina: due tubi e un giunto, da spalla a mano
  const braccio = (t, a, b, g, [c, ombra, luce], s = 9) => { t.pezzo(NERO, q => { q.linea(...a, ...g, c, s); q.linea(...g, ...b, c, s - 2); }); t.linea(a[0], a[1] - s / 2 + 2, g[0], g[1] - s / 2 + 2, luce); t.linea(g[0], g[1] + s / 2 - 2, b[0], b[1] + s / 2 - 2, ombra, 2); t.pezzo(NERO, q => q.ellisse(...g, s * 0.62, s * 0.62, FERRO[0])); t.rett(g[0] - 1, g[1] - 2, 2, 2, FERRO[2]); };

  /* --- Il Trasformatore: una cassa d'olio con le alette, tre colonne di coccio in testa e un amperometro per occhio ---------------------- */
  {
    const L = 148, T = 134, cassa = ({ destra = [112, 102], sinistra = [18, 104], giu = 0, ago = 0, acceso, chiuso, crepa, spento }) => {
      const t = new Tela(L, 142), cx = 66, y = 52 + giu;
      const mazza = (x, Y) => { t.pezzo(NERO, q => { q.rett(x - 11, Y - 10, 23, 21, FERRO[0]); q.rett(x - 11, Y - 10, 23, 3, FERRO[2]); q.rett(x - 11, Y + 6, 23, 5, FERRO[1]); q.rett(x - 7, Y - 14, 14, 5, RAME[0]); }); for (const d of [-8, 7]) t.rett(x + d, Y - 4, 2, 2, FERRO[2]); t.rett(x - 3, Y - 4, 6, 6, '#a8323a'); };
      braccio(t, [cx - 30, y + 20], [sinistra[0], sinistra[1] - 12], [cx - 48, y + 26], RAME); mazza(...sinistra);
      t.pezzo(NERO, q => { for (const d of [-30, 12]) { q.rett(cx + d, T - 16, 18, 14, FERRO[1]); q.rett(cx + d - 4, T - 5, 26, 7, FERRO[0]); } }); for (const d of [-34, 8]) t.rett(cx + d, T - 5, 26, 1, FERRO[2]);
      // le tre colonne di coccio, con i fili della città che partono da lì
      for (const [d, h] of [[-24, 24], [0, 30], [24, 24]]) { const X = cx + d; t.pezzo(NERO, q => { q.rett(X - 3, y - h - 8, 6, 10, OTTONE[0]); for (let k = 0; k < 4; k++) { const Y = y - 4 - k * h / 4; q.poligono([[X - 4, Y - 5], [X + 4, Y - 5], [X + 9 - k, Y + 1], [X - 9 + k, Y + 1]], COCCIO[0]); q.rett(X - 9 + k, Y, 18 - k * 2, 2, COCCIO[1]); } }); if (!spento) bulbo(t, X, y - h - 11, 4, true, acceso ? '#ffffff' : ACCESO); }
      t.pezzo(NERO, q => { q.rett(cx - 42, y + 8, 84, 54, VERDE[1]); }); for (let k = 0; k < 4; k++) for (const d of [-42 + k * 4, 27 + k * 4]) { t.rett(cx + d, y + 8, 2, 54, VERDE[0]); t.rett(cx + d, y + 8, 1, 54, VERDE[2]); }
      t.pezzo(NERO, q => { q.rett(cx - 27, y, 54, 70, VERDE[0]); q.rett(cx - 31, y - 2, 62, 7, VERDE[0]); }); t.rett(cx - 31, y - 2, 62, 2, VERDE[2]); t.rett(cx - 27, y + 5, 5, 64, VERDE[1]); t.rett(cx + 25, y + 6, 2, 62, VERDE[2]);
      for (const [a, b] of [[-24, 9], [21, 9], [-24, 63], [21, 63]]) t.rett(cx + a, y + b, 3, 3, VERDE[2]);
      t.pezzo(NERO, q => q.ellisse(cx + 3, y + 25, 17, 17, OTTONE[0])); t.ellisse(cx + 3, y + 25, 14, 14, spento ? '#6a6a60' : '#f0e6cc');       // l'occhio: un quadrante
      for (let g = 200; g <= 340; g += 28) { const [a, b] = [cx + 3 + C(g) * 11, y + 29 + S(g) * 13]; t.rett(a, b, 2, 2, g > 290 ? '#c8323c' : NERO); }
      if (chiuso) t.rett(cx - 8, y + 26, 22, 3, NERO); else { const g = 205 + ago * 45; t.linea(cx + 3, y + 32, cx + 3 + C(g) * 15, y + 32 + S(g) * 15, '#c8323c', 2); t.ellisse(cx + 3, y + 32, 3, 3, NERO); }
      t.pezzo(NERO, q => q.rett(cx - 15, y + 47, 36, 15, '#1c2420')); for (let k = 0; k < 6; k++) t.rett(cx - 12 + k * 6, y + 49, 3, 11, spento ? '#3a4440' : acceso ? VIVA : RAME[0]);                // la grata, come denti
      if (crepa) { t.linea(cx - 20, y + 10, cx - 8, y + 20, NERO, 2); t.linea(cx - 8, y + 20, cx - 16, y + 40, NERO, 2); for (const [a, b, h] of [[-18, 44, 18], [-12, 60, 9]]) t.rett(cx + a, y + b, 4, h, '#2a2018'); }
      braccio(t, [cx + 30, y + 18], [destra[0], destra[1] - 12], [(cx + 30 + destra[0]) / 2 + 8, (y + 18 + destra[1] - 12) / 2 - 2], RAME); mazza(...destra);
      if (acceso) { arco(t, [[cx - 24, y - 38], [cx - 15, y - 46], [cx - 9, y - 40], [cx, y - 45]], 2); arco(t, [[cx, y - 45], [cx + 9, y - 39], [cx + 15, y - 47], [cx + 24, y - 38]], 2); }
      return t;
    };
    const c = cassa, giu = (k, a) => steso(c({ spento: true, chiuso: true, crepa: true, destra: a, sinistra: [26, 110] }), k, 66, 120, 139);
    foglio('trasformatore', L, 142, [
      [c({}), c({ giu: 1, ago: 1, destra: [112, 103], sinistra: [18, 105] }), c({ giu: 2, ago: 1.4, destra: [112, 104], sinistra: [18, 106] }), c({ giu: 1, ago: 0.6, destra: [112, 103], sinistra: [18, 105] })],
      [pende(c({ destra: [108, 74], ago: 2 }), -0.05, T), pende(c({ destra: [98, 38], ago: 3, acceso: true }), -0.1, T, -3), pende(c({ destra: [118, 44], ago: 3, acceso: true }), 0.06, T, 2), pende(c({ destra: [122, 122], giu: 3, ago: 3, acceso: true }), 0.1, T, 3), pende(c({ destra: [122, 122], giu: 3, ago: 2 }), 0.09, T, 3), pende(c({ destra: [116, 108], giu: 1, ago: 1 }), 0.03, T, 1)],
      [pende(c({ chiuso: true, destra: [108, 90], sinistra: [14, 94] }), -0.1, T, -3), pende(c({ chiuso: true }), -0.04, T, -1)],
      [pende(c({ chiuso: true, destra: [108, 90], sinistra: [14, 94] }), -0.1, T, -3), c({ chiuso: true, crepa: true, acceso: true, giu: 2, destra: [108, 116], sinistra: [22, 116] }), c({ chiuso: true, crepa: true, spento: true, giu: 5, destra: [106, 122], sinistra: [24, 122] }), giu(8, [104, 118]), giu(13, [104, 118]), giu(13, [104, 118])],
      [c({ ago: 1 }), c({ ago: 2, destra: [116, 76], sinistra: [12, 78] }), c({ ago: 3, acceso: true, destra: [120, 52], sinistra: [10, 54], giu: -1 }), c({ ago: 3.2, acceso: true, destra: [120, 50], sinistra: [10, 52], giu: -1 }), c({ ago: 3, acceso: true, destra: [118, 66], sinistra: [12, 68] }), c({ ago: 1, giu: 1 })],
    ]);
  }

  /* La Dinamo è pensata alta 181 punti, e sullo schermo sopra a 133 la sua vita finirebbe sotto ai comandi. Questa tela riceve le misure grandi e disegna già in piccolo: così i contorni restano di un punto e niente si sfoca */
  const ridotta = (t, k) => {
    const n = v => v * k, spessa = s => Math.max(1, Math.round(s * (k + 0.1)));
    return { rett: (x, y, l, a, c) => t.rett(Math.round(n(x)), Math.round(n(y)), Math.max(1, Math.round(n(l))), Math.max(1, Math.round(n(a))), c), ellisse: (x, y, a, b, c) => t.ellisse(Math.round(n(x)), Math.round(n(y)), n(a), n(b), c),
      linea: (a, b, c, d, tinta, s = 1) => t.linea(n(a), n(b), n(c), n(d), tinta, spessa(s)), poligono: (punti, c) => t.poligono(punti.map(p => p.map(n)), c), punto: (x, y, c) => t.punto(Math.round(n(x)), Math.round(n(y)), c), pezzo: (bordo, fa) => t.pezzo(bordo, q => fa(ridotta(q, k))), intera: t, k };
  };
  /* --- La Dinamo: la regina della Centrale. Una corona di lampade, una maschera d'ottone, e al posto del cuore la ruota di chi cammina ------ */
  {
    const K = 0.735, L = 156, A = 137, T = 131, dinamo = ({ destra = [162, 128], sinistra = [22, 132], su = 0, giro = 0, accese = 4, acceso, chiusi, crepa, testa = [0, 0], passo = 0, apre = 0 }) => {
      const vera = new Tela(L, A), t = ridotta(vera, K), T = 178, CX = 92, cy = 112 - su, buia = accese === 0;
      // i cavi che le escono dalla schiena: vanno tutti di sopra, ma passano da terra
      for (const [a, b, c] of [[[CX - 30, cy - 30], [18, cy - 64], [10, T - 2]], [[CX - 34, cy - 14], [30, cy - 40], [26, T]], [[CX + 26, cy - 34], [CX + 78, cy - 50], [CX + 84, T - 1]]]) { const P = curva(a, b, c, 14); cavo(t, P, 7); if (!buia) for (const k of acceso ? [3, 7, 11] : [(giro / 10 | 0) % 4 + 4]) { const [x, y] = P[k]; t.rett(x - 1, y - 1, 4, 4, acceso ? '#ffffff' : ACCESO); } }
      const mano = ([x, Y], v) => { t.pezzo(NERO, q => { q.ellisse(x, Y, 9, 8, FERRO[0]); for (const [d, e] of [[-7, 2], [0, 5], [7, 2]]) { const k = d * (1 + apre * 0.5); q.linea(x + d, Y + 4, x + k, Y + 13 + e, RAME[0], 4); q.linea(x + k, Y + 13 + e, x + k + v * 2, Y + 18 + e, '#2a2434', 4); } }); t.rett(x - 4, Y - 5, 5, 2, FERRO[2]); if (acceso) arco(t, [[x - 9, Y + 20], [x - 3, Y + 25], [x + 2, Y + 20], [x + 9, Y + 26]]); };
      braccio(t, [CX - 42, cy - 30], [sinistra[0], sinistra[1] - 6], [CX - 64, (cy - 30 + sinistra[1]) / 2 - 10], RAME, 12); mano(sinistra, -1);
      // il basamento, imbullonato a niente
      t.pezzo(NERO, q => { q.poligono([[CX - 58, T], [CX - 46, T - 22], [CX + 46, T - 22], [CX + 58, T]], FERRO[1]); q.rett(CX - 64, T - 4, 128, 8, FERRO[0]); q.rett(CX - 64, T - 4, 128, 2, FERRO[2]); }); for (const d of [-58, -36, 36, 56]) t.rett(CX + d, T, 2, 2, FERRO[2]);
      // la corona di bobine
      t.pezzo(NERO, q => q.ellisse(CX, cy, 54, 54, FERRO[0])); t.ellisse(CX, cy, 51, 51, FERRO[1]);
      for (let i = 0; i < 12; i++) { const g = i * 30 + 15, P = (r, k) => [CX + C(g + k) * r, cy + S(g + k) * r]; t.poligono([P(36, -11), P(50, -11), P(50, 11), P(36, 11)], RAME[0]); for (const k of [-7, -1, 5]) t.linea(...P(37, k), ...P(50, k), RAME[1], 1); t.linea(...P(50, -9), ...P(50, 9), acceso ? VIVA : RAME[2], 2); }
      t.pezzo(NERO, q => q.ellisse(CX, cy, 35, 35, OTTONE[0])); t.ellisse(CX, cy, 32, 32, buia ? '#14111c' : acceso ? '#3c5c74' : '#2a2030');
      for (let i = 0; i < 8; i++) { const g = giro + i * 45; t.linea(CX + C(g) * 7, cy + S(g) * 7, CX + C(g) * 31, cy + S(g) * 31, OTTONE[1], 2); }
      for (const [d, k] of [[-15, 0], [0, 1], [15, 2]]) { const y = cy + Math.sqrt(Math.max(0, 31 * 31 - d * d)) | 0; vera.pezzo(NERO, q => omino(q, Math.round((CX + d) * K), Math.round(y * K), (passo + k) % 3, buia ? '#6a5a58' : '#f0d8b0')); }
      t.pezzo(NERO, q => q.ellisse(CX, cy, 8, 8, OTTONE[0])); t.ellisse(CX, cy, 5, 5, buia ? SPENTO : acceso ? '#ffffff' : ACCESO);
      if (crepa) for (const [a, b, c, d] of [[-44, -22, -30, -12], [-30, -12, -34, 4], [30, 30, 42, 20], [18, -48, 26, -30]]) t.linea(CX + a, cy + b, CX + c, cy + d, NERO, 3);
      // le spalle, il collo e la maschera
      const hx = CX + 4 + testa[0], hy = cy - 68 + testa[1];
      t.pezzo(NERO, q => { q.poligono([[CX - 46, cy - 24], [CX - 36, cy - 44], [CX - 10, cy - 50], [CX + 16, cy - 50], [CX + 40, cy - 42], [CX + 48, cy - 24], [CX + 30, cy - 34], [CX - 28, cy - 34]], OTTONE[0]); }); t.linea(CX - 36, cy - 42, CX - 10, cy - 48, OTTONE[2], 2); t.linea(CX + 16, cy - 48, CX + 38, cy - 41, OTTONE[2], 2); for (const d of [-32, -18, 24, 36]) t.rett(CX + d, cy - 39, 3, 3, OTTONE[1]);
      t.pezzo(NERO, q => { q.rett(hx - 7, hy + 10, 13, 12, FERRO[0]); }); for (const k of [12, 16]) t.rett(hx - 7, hy + k, 13, 1, FERRO[1]);
      t.pezzo(NERO, q => { for (let i = 0; i < 5; i++) { const g = 200 + i * 35; q.linea(hx, hy - 4, hx + C(g) * 24, hy - 4 + S(g) * 22, OTTONE[1], 3); } });
      t.pezzo(NERO, q => q.poligono([[hx - 13, hy - 10], [hx - 6, hy - 15], [hx + 7, hy - 15], [hx + 14, hy - 9], [hx + 14, hy + 2], [hx + 8, hy + 12], [hx, hy + 15], [hx - 8, hy + 11], [hx - 13, hy + 2]], OTTONE[0]));
      t.poligono([[hx - 12, hy - 9], [hx - 6, hy - 13], [hx - 4, hy], [hx - 5, hy + 11], [hx - 12, hy + 2]], OTTONE[1]); t.linea(hx + 2, hy - 13, hx + 12, hy - 8, OTTONE[2], 2); t.linea(hx + 5, hy - 2, hx + 7, hy + 4, OTTONE[1]); t.rett(hx + 3, hy + 4, 5, 1, OTTONE[1]);
      for (const d of [-2, 8]) { t.rett(hx + d, hy - 5, 6, chiusi ? 2 : 4, NERO); if (!chiusi && !buia) t.rett(hx + d + 1, hy - 4, 4, 2, acceso ? '#ffffff' : VIVA); } t.rett(hx + 1, hy + 8, 8, 2, '#5c2c1c'); for (const [a, b] of [[-1, 0], [9, 0]]) t.rett(hx + a, hy + b, 2, 3, '#c0603a');
      for (let i = 0; i < 5; i++) { const g = 200 + i * 35; bulbo(t, hx + C(g) * 27, hy - 5 + S(g) * 25, 6, i < accese + (accese > 3 ? 1 : 0), acceso ? '#ffffff' : ACCESO); }
      braccio(t, [CX + 42, cy - 30], [destra[0], destra[1] - 6], [(CX + 42 + destra[0]) / 2 + 12, (cy - 30 + destra[1]) / 2 - 12], RAME, 12); mano(destra, 1);
      if (acceso) { arco(t, [[hx - 25, hy - 16], [hx - 20, hy - 30], [hx - 9, hy - 28], [hx, hy - 36]], 2); arco(t, [[hx, hy - 36], [hx + 12, hy - 27], [hx + 20, hy - 30], [hx + 25, hy - 14]], 2); }
      return vera;
    };
    const d = dinamo, rovina = (k, v) => { const t = steso(d({ accese: 0, chiusi: true, crepa: true, destra: [150, 150], sinistra: [36, 150], testa: [4, 10] }), k, 68, 110, 135); if (v) for (const [i, x] of [[0, 112], [1, 124], [2, 136]]) t.pezzo(NERO, q => omino(q, x + v * 4, 134, (v + i) % 3, '#f0d8b0')); return t; };
    foglio('dinamo', L, A, [
      [0, 1, 2, 1].map((k, i) => d({ su: k, giro: i * 11.25, passo: i % 3, testa: [0, -(k > 1)], destra: [162, 128 - k], sinistra: [22, 132 - k] })),
      [pende(d({ giro: 10, destra: [152, 92], testa: [-1, 0], passo: 1 }), -0.05, T), pende(d({ giro: 30, destra: [136, 48], testa: [-3, 1], acceso: true, apre: 1, passo: 2 }), -0.08, T, -3), pende(d({ giro: 60, destra: [172, 66], testa: [1, 0], acceso: true, apre: 1 }), 0.05, T, 2), pende(d({ giro: 90, destra: [180, 146], testa: [4, 3], acceso: true, apre: 1.4, su: -2, passo: 1 }), 0.09, T, 4), pende(d({ giro: 110, destra: [180, 148], testa: [4, 3], su: -2, passo: 2 }), 0.08, T, 4), pende(d({ giro: 125, destra: [170, 136], testa: [1, 1] }), 0.03, T, 1)],
      [pende(d({ chiusi: true, accese: 2, testa: [-4, 2], destra: [152, 112], sinistra: [22, 116] }), -0.07, T, 1), pende(d({ chiusi: true, accese: 3, testa: [-2, 1] }), -0.04, T, -1)],
      [pende(d({ chiusi: true, accese: 2, testa: [-4, 2], destra: [152, 112], sinistra: [22, 116] }), -0.07, T, 1), d({ crepa: true, acceso: true, accese: 4, testa: [0, -2], destra: [168, 84], sinistra: [20, 88], giro: 20 }), d({ crepa: true, chiusi: true, accese: 1, testa: [3, 6], destra: [152, 148], sinistra: [32, 148], su: -3 }), rovina(6, 0), rovina(10, 1), rovina(10, 2)],
      // chiama: alza le due mani e si riempie. Serve per la carica, il ronzio e la scena d'ingresso
      [d({ giro: 8 }), d({ giro: 24, destra: [172, 96], sinistra: [14, 98], testa: [0, -1], passo: 1 }), d({ giro: 50, destra: [174, 52], sinistra: [16, 56], testa: [0, -3], acceso: true, apre: 1, passo: 2, su: 2 }), d({ giro: 80, destra: [174, 48], sinistra: [16, 52], testa: [0, -4], acceso: true, apre: 1.5, su: 3 }), d({ giro: 110, destra: [172, 70], sinistra: [16, 74], testa: [0, -2], acceso: true, apre: 1, passo: 1, su: 1 }), d({ giro: 130, destra: [166, 110], sinistra: [18, 114], passo: 2 })],
      // sispegne: il circuito si è chiuso. Le lampade se ne vanno, la ruota si ferma, poi qualcuno riprende a camminare
      [d({ accese: 2, chiusi: true, testa: [0, 2] }), d({ accese: 0, chiusi: true, testa: [3, 7], su: -3, destra: [156, 146], sinistra: [28, 146] }), d({ accese: 0, chiusi: true, testa: [4, 8], su: -3, destra: [156, 148], sinistra: [28, 148] }), d({ accese: 0, chiusi: true, testa: [4, 8], su: -3, destra: [156, 148], sinistra: [28, 148], passo: 1 }), d({ accese: 1, testa: [2, 4], su: -1, destra: [160, 138], sinistra: [24, 140], giro: 10 }), d({ accese: 3, giro: 20, passo: 1 })],
    ]);
  }
  require('./disegna-ribalta-centrale-sfondi.js')(kit);
};
