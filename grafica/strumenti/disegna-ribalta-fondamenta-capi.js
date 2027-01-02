// I due capi delle Fondamenta: il Puntellatore, che tiene su il soffitto per mestiere, e la Cariatide, che lo tiene su e basta. Lo chiama disegna-ribalta-fondamenta.js
module.exports = ({ Tela, dado, NERO, foglio, posato, curva, mura, volta, occhio, LEGNO, FERRO, COTTO, MALTA }) => {
  const RAD = Math.PI / 180, { cos, sin } = Math;

  /* --- Il Puntellatore: elmetto con la candela, grembiule di cuoio, una fascina di pali sulla schiena e una mazza ------------ */
  // mano e dietro: dove stanno le mani, contando dalle spalle. mazza: i gradi del manico. regge: tutte e due in alto, e la mazza resta a terra
  const puntellatore = ({ x = 0, giu = 0, busto = 0, testa = [0, 0], mano = [26, 20], dietro = [-24, 26], mazza = 62, piedi = [-15, 15], regge, trema = 0, cade = 0, chiusi, scia }) => {
    const L = 160, A = 140, t = new Tela(L, A), T = 131, cx = 66 + x, by = T - 36 + giu, sx = cx + busto, sy = by - 38, P = '#c89070', PO = '#8e5c4a', V = '#a05a2f', VO = '#6c3a24', VL = '#cc8450', C = '#6a4632', CO = '#48302a', B = '#b8aca0', BO = '#80766e';
    const arto = (da, g, a, grossi, [c, o, l], pelle) => { t.pezzo(NERO, q => { q.linea(...da, ...g, c, grossi); q.linea(...g, ...a, pelle ? P : c, grossi - 2); }); t.linea(da[0] + 1, da[1] - grossi / 2 + 1, g[0] + 1, g[1] - grossi / 2 + 1, l, 2); t.linea(da[0] - 2, da[1] + grossi / 2 - 2, g[0] - 2, g[1] + grossi / 2 - 2, o, 2); };
    const pugno = ([u, v], palmo) => { t.pezzo(NERO, q => { q.ellisse(u, v, 7, 6.5, P); q.rett(u - 6, v + 3, 11, 3, PO); }); if (!palmo) for (const d of [-3, 0, 3]) t.rett(u + 2, v + d, 4, 1, PO); };
    const gomito = (da, a, verso) => [(da[0] + a[0]) / 2 + verso, (da[1] + a[1]) / 2 + (regge ? 4 : 6)];
    // la fascina di pali
    for (const [u, g, l, c] of [[-20, -16, 78, 0], [-14, -11, 88, 1], [-7, -6, 82, 0], [-1, -3, 90, 1]]) {
      const r = g * RAD, a = [sx + u + 2, by + 8], b = [a[0] + sin(r) * l, a[1] - cos(r) * l * (regge ? 0.74 : 1)];
      t.pezzo(NERO, q => { q.linea(...a, ...b, LEGNO[c], 7); q.linea(a[0] + 2, a[1], b[0] + 2, b[1], LEGNO[c ? 3 : 2], 2); }); t.pezzo(NERO, q => { q.ellisse(b[0], b[1], 4, 2.5, '#d8b080'); q.ellisse(b[0], b[1], 1.6, 1, LEGNO[3]); });
    }
    const spD = [sx + 17, sy + 5], spS = [sx - 17, sy + 5], su = [[sx - 33, sy - 27 - trema], [sx + 33, sy - 27 - trema]], mS = regge ? su[0] : [spS[0] + dietro[0] + 10, spS[1] + dietro[1]], mD = regge ? su[1] : [spD[0] + mano[0] - 10, spD[1] + mano[1]];
    arto(spS, gomito(spS, mS, regge ? -9 : -7), mS, 12, [VO, '#4c2a20', V], true); pugno(mS, regge);
    for (const [d, c] of [[piedi[0], 0], [piedi[1], 1]]) { // gambe e scarponi
      const a = [cx + (c ? 9 : -9), by + 4], b = [cx + d, T - 7], g = [(a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2]; t.pezzo(NERO, q => { q.linea(...a, ...g, c ? '#565a72' : '#3c4056', 14); q.linea(...g, ...b, c ? '#565a72' : '#3c4056', 12); });
      t.pezzo(NERO, q => { q.poligono([[b[0] - 8, T - 9], [b[0] + 6, T - 9], [b[0] + 15, T - 4], [b[0] + 15, T], [b[0] - 9, T]], c ? '#6a4630' : '#4a3226'); q.rett(b[0] - 9, T - 2, 25, 3, '#2a1e1e'); });
    }
    t.pezzo(NERO, q => { q.poligono([[sx - 23, sy + 2], [sx - 14, sy - 4], [sx + 14, sy - 4], [sx + 23, sy + 2], [cx + 20, by + 6], [cx - 20, by + 6]], V); q.poligono([[sx - 23, sy + 2], [sx - 14, sy - 4], [sx - 11, sy + 2], [cx - 10, by + 6], [cx - 20, by + 6]], VO); q.linea(sx + 20, sy + 4, cx + 18, by, VL, 3); });
    t.pezzo(NERO, q => { q.poligono([[sx - 9, sy + 8], [sx + 14, sy + 8], [cx + 17, by - 4], [cx + 19, T - 18], [cx - 13, T - 16], [cx - 13, by - 4]], C); q.poligono([[sx - 9, sy + 8], [sx - 5, sy + 8], [cx - 8, by - 4], [cx - 8, T - 16], [cx - 13, T - 16], [cx - 13, by - 4]], CO); });      // il grembiule
    t.linea(sx - 9, sy + 8, sx - 14, sy - 2, CO, 3); t.linea(sx + 14, sy + 8, sx + 13, sy - 2, CO, 3);
    t.pezzo(NERO, q => { q.rett(cx - 20, by - 5, 41, 6, '#3a2824'); q.rett(cx + 1, by - 6, 9, 8, '#e0b050'); }); t.rett(cx + 4, by - 3, 3, 2, NERO);
    for (const [u, c] of [[-10, FERRO[2]], [14, LEGNO[2]]]) t.pezzo(NERO, q => { q.rett(cx + u, by, 4, 11, c); });       // un punteruolo e il metro
    t.linea(cx - 3, by + 14, cx + 7, by + 20, '#8c6044', 1);
    // la testa: barba di calce, elmetto ammaccato e la candela accesa
    const hx = sx + 5 + testa[0], hy = sy - 11 + testa[1] + (regge ? 3 : 0);
    t.pezzo(NERO, q => { q.ellisse(hx, hy, 12, 12, P); q.poligono([[hx - 12, hy - 4], [hx - 5, hy - 6], [hx - 5, hy + 8], [hx - 9, hy + 8]], PO); });
    t.pezzo(NERO, q => { q.ellisse(hx + 12, hy + 1, 4, 3.4, '#d89c7c'); });
    t.pezzo(NERO, q => { q.poligono([[hx - 11, hy], [hx - 5, hy + 4], [hx + 3, hy + 4], [hx + 13, hy + 4], [hx + 15, hy + 9], [hx + 9, hy + 18], [hx + 2, hy + 22], [hx - 5, hy + 17], [hx - 11, hy + 9]], B); q.poligono([[hx - 11, hy], [hx - 7, hy + 3], [hx - 5, hy + 17], [hx - 11, hy + 9]], BO); });
    for (const u of [-2, 3, 8]) t.linea(hx + u, hy + 9, hx + u - 1, hy + 16, BO); if (regge || scia) { t.rett(hx + 3, hy + 6, 9, 3, NERO); t.rett(hx + 4, hy + 6, 7, 2, '#f4e8d0'); }
    occhio(t, hx + 2, hy - 2, 3, 4, chiusi, ['#ffd27a', '#ffffff']); occhio(t, hx + 9, hy - 2, 2, 4, chiusi, ['#ffd27a', '#ffffff']); t.linea(hx, hy - 6, hx + 5, hy - 4, B, 2); t.linea(hx + 12, hy - 6, hx + 9, hy - 4, B, 2);
    t.pezzo(NERO, q => { q.ellisse(hx, hy - 7, 13, 9, FERRO[0]); for (let v = -6; v < 4; v++) q.rett(hx - 14, hy + v, 30, 1, null); q.poligono([[hx - 15, hy - 7], [hx + 18, hy - 7], [hx + 18, hy - 5], [hx - 15, hy - 5]], FERRO[2]); q.poligono([[hx - 13, hy - 8], [hx - 9, hy - 14], [hx - 5, hy - 15], [hx - 6, hy - 8]], FERRO[1]); });
    t.pezzo(NERO, q => { q.rett(hx + 7, hy - 20, 5, 9, '#f0e6cc'); q.rett(hx + 5, hy - 12, 9, 3, FERRO[1]); });
    if (!chiusi) t.pezzo('#a84a1c', q => { q.poligono([[hx + 9, hy - 28 + trema], [hx + 12, hy - 23], [hx + 10, hy - 20], [hx + 7, hy - 23]], '#ffb347'); q.rett(hx + 9, hy - 23, 2, 2, '#fff0b0'); });
    if (regge) { // una trave di traverso sulle mani, e sopra il soffitto
      t.pezzo(NERO, q => { q.rett(sx - 52, su[0][1] - 13, 105, 8, LEGNO[0]); q.rett(sx - 52, su[0][1] - 13, 105, 2, LEGNO[2]); q.rett(sx - 52, su[0][1] - 7, 105, 2, LEGNO[1]); }); for (const u of [-40, -12, 20, 44]) t.rett(sx + u, su[0][1] - 10, 9, 1, LEGNO[3]);
      volta(t, sx, su[0][1] - 14, 116, { cade, alta: 10 });
    }
    { const da = spD, a = mD; const g = gomito(da, a, regge ? 9 : 3);
      if (!regge) { const r = -mazza * RAD, Q = (d, f = 0) => [a[0] + cos(r) * d - sin(r) * f, a[1] + sin(r) * d + cos(r) * f];
        if (scia) for (const [d, z] of [[44, 3], [38, 2]]) for (let k = 0; k < 24; k++) { const w = (-mazza - 4 - k * 3) * RAD; t.rett(a[0] + cos(w) * d, a[1] + sin(w) * d, z, z, '#f4e4c4'); }
        t.pezzo(NERO, q => { q.linea(...Q(-16), ...Q(34), LEGNO[2], 4); q.linea(...Q(-15, 1), ...Q(33, 1), LEGNO[3], 2); }); t.pezzo(NERO, q => { q.poligono([Q(28, -14), Q(43, -14), Q(43, 14), Q(28, 14)], LEGNO[0]); q.poligono([Q(28, 4), Q(43, 4), Q(43, 14), Q(28, 14)], LEGNO[1]); }); for (const f of [-11, 9]) t.pezzo(NERO, q => q.poligono([Q(27, f), Q(44, f), Q(44, f + 3), Q(27, f + 3)], FERRO[0])); }
      else t.pezzo(NERO, q => { q.linea(cx + 46, T - 3, cx + 46, T - 36, LEGNO[2], 4); q.rett(cx + 33, T - 13, 27, 13, LEGNO[0]); q.rett(cx + 33, T - 13, 27, 2, LEGNO[2]); q.rett(cx + 36, T - 13, 4, 13, FERRO[0]); q.rett(cx + 53, T - 13, 4, 13, FERRO[0]); });
      arto(da, g, a, 13, [V, VO, VL], true); pugno(a, regge); }
    return t;
  };
  const steso = (o, g, sin = 3) => { // ruotato su una tela grande e poi appoggiato a terra, così non si taglia niente
    const W = 300, H = 300, k = new Tela(W, H); k.incolla(puntellatore(o), 70, 90); const g2 = k.ruotata(g, 136, 200); let x0 = W, y1 = 0; g2.px.forEach((c, i) => { if (c) { x0 = Math.min(x0, i % W); y1 = Math.max(y1, Math.floor(i / W)); } });
    const r = new Tela(160, 140); r.incolla(g2, sin - x0, 131 - y1); return r;
  };
  foglio('puntellatore', 160, 140, [
    [{}, { giu: 1, testa: [0, 1] }, { giu: 2, testa: [0, 1], mazza: 60 }, { giu: 1, mazza: 61 }].map(puntellatore),
    [{ x: -3, busto: -3, mano: [12, 4], dietro: [2, 8], mazza: 105 }, { x: -6, giu: 2, busto: -6, mano: [4, -12], dietro: [16, -8], mazza: 136, piedi: [-19, 15] }, { x: 3, busto: 4, mano: [22, -14], dietro: [30, -8], mazza: 74, piedi: [-17, 18], scia: true }, { x: 8, giu: 5, busto: 8, testa: [3, 2], mano: [30, 18], dietro: [30, 22], mazza: -12, piedi: [-20, 20], scia: true }, { x: 8, giu: 5, busto: 8, testa: [3, 2], mano: [30, 20], dietro: [30, 24], mazza: -16, piedi: [-20, 20] }, { x: 3, giu: 2, busto: 3, mano: [28, 16], dietro: [0, 20], mazza: 30 }].map(puntellatore),
    [{ x: -6, busto: -7, testa: [-4, 1], mano: [28, 8], dietro: [-22, 14], mazza: 80, chiusi: true }, { x: -3, busto: -3, testa: [-2, 1], mano: [27, 14], mazza: 70, chiusi: true }].map(puntellatore),
    [puntellatore({ x: -6, busto: -7, testa: [-4, 1], mano: [28, 8], dietro: [-22, 14], mazza: 80, chiusi: true }), puntellatore({ giu: 10, busto: 2, testa: [2, 4], mano: [26, 26], dietro: [-14, 30], mazza: -20, piedi: [-22, 16], chiusi: true }), steso({ chiusi: true, mano: [20, 24], mazza: 50 }, -40, 14), steso({ chiusi: true, mano: [18, 26], mazza: 60 }, -75, 6), steso({ chiusi: true, mano: [18, 26], mazza: 70 }, -90, 4), steso({ chiusi: true, mano: [18, 26], mazza: 70 }, -90, 4)],
    [{ regge: true, giu: 3 }, { regge: true, giu: 3, trema: 1, cade: 2 }, { regge: true, giu: 4, cade: 3, testa: [0, 1] }, { regge: true, giu: 4, trema: 1, cade: 5, testa: [0, 1] }].map(puntellatore)]);

  /* --- La Cariatide: una donna di pietra alta quanto un piano. La veste ha le pieghe di una colonna e sulla testa c'è ancora il capitello --- */
  const C = '#b8ad98', O = '#7e7566', S = '#dcd2bc', OO = '#575046', MUSCO = '#6c8048', ORO = '#f0d48a';
  const cariatide = ({ x = 0, giu = 0, busto = 0, testa = [0, 0], mano = [34, 40], dietro = [-26, 42], regge, trema = 0, cade = 0, chiusi, crepe = 1, pugno, piove = 0, onda = 0, senzaBase }) => {
    const L = 176, A = 148, t = new Tela(L, A), T = 140, cx = 76 + x, by = 80 + giu, sx = cx + busto, sy = by - 31, hx = sx + 3 + testa[0], hy = sy - 17 + testa[1];
    const spS = [sx - 17, sy + 4], spD = [sx + 18, sy + 4], alte = [[sx - 42, sy - 26 + trema], [sx + 46, sy - 26 + trema]], mS = regge ? alte[0] : [spS[0] + dietro[0], spS[1] + dietro[1]], mD = regge ? alte[1] : [spD[0] + mano[0], spD[1] + mano[1]];
    const braccio = (da, a, dav) => {
      const g = regge ? [da[0] + (dav ? 23 : -20), da[1] + 2] : [(da[0] + a[0]) / 2 + (dav ? 1 : -6), (da[1] + a[1]) / 2 + 5], [c, o, l] = dav ? [C, O, S] : ['#9a9080', OO, C];
      t.pezzo(NERO, q => { q.linea(...da, ...g, c, 13); q.linea(...g, ...a, c, 10); }); t.linea(da[0], da[1] + 4, g[0], g[1] + 4, o, 3); t.linea(da[0] + 1, da[1] - 5, g[0] + 1, g[1] - 5, l, 2); t.linea(g[0] + 3, g[1], a[0] + 3, a[1], l, 2); t.linea(g[0] - 3, g[1], a[0] - 3, a[1], o, 2);
      const k = 0.4, u = g[0] + (a[0] - g[0]) * k, v = g[1] + (a[1] - g[1]) * k; t.pezzo(NERO, q => { q.ellisse(u, v, 6.5, 3.4, ORO); q.ellisse(u, v + 1, 6, 1.6, '#a88844'); });       // un bracciale che qualcuno le aveva regalato
      if (regge) t.pezzo(NERO, q => { q.rett(a[0] - 8, a[1] - 5, 17, 6, c); q.rett(a[0] - 8, a[1] - 5, 17, 2, l); q.rett(a[0] - (dav ? 10 : -6), a[1] - 2, 5, 8, c); });       // i palmi, piatti contro la pietra
      else if (pugno && dav) { t.pezzo(NERO, q => { q.ellisse(a[0], a[1], 9, 8.5, c); q.rett(a[0] - 7, a[1] + 4, 13, 3, o); }); for (const d of [-4, 0, 4]) t.rett(a[0] + 3, a[1] + d, 5, 1, o); }
      else { t.pezzo(NERO, q => { q.ellisse(a[0], a[1] + 1, 6.5, 6, c); for (const d of [-4, 0, 4]) q.linea(a[0] + d, a[1] + 4, a[0] + d + (dav ? 3 : 0), a[1] + 11, c, 3); }); t.linea(a[0] + 4, a[1] - 3, a[0] + 6, a[1] + 4, l); }
    };
    // le trecce dietro alla schiena
    for (const [u, e] of [[-11, -5], [-6, -2]]) { const k = curva([[hx + u, hy - 2], [hx + u - 6, hy + 14], [sx - 17 + e, sy + 22], [sx - 19 + e + onda, sy + 42]]); t.pezzo(NERO, q => k.forEach(([a, b], i) => q.ellisse(a, b, 4 - (i % 7 > 4 ? 1 : 0), 3, i % 7 > 4 ? OO : O))); }
    braccio(spS, mS, false);
    if (!senzaBase) { // il pezzo di pavimento che si è portata via
      t.pezzo(NERO, q => { q.poligono([[cx - 36, T - 9], [cx + 36, T - 9], [cx + 40, T], [cx - 41, T]], '#8c8474'); q.rett(cx - 36, T - 9, 73, 2, '#b8b09c'); q.rett(cx - 40, T - 2, 80, 2, OO); });
      for (const [u, v] of [[-22, 3], [5, 2], [24, 4]]) t.linea(cx + u, T - 8, cx + u + v, T - 1, OO);
    }
    // la veste: pieghe dritte come le scanalature di una colonna
    const Y0 = by - 4, Y1 = T - 9, larga = v => 17 + (v - Y0) / (Y1 - Y0) * 15;
    t.pezzo(NERO, q => {
      for (let v = Math.round(Y0); v <= Y1; v++) { const w = larga(v); for (let u = -Math.round(w); u <= w; u++) { const k = (u + w) / (2 * w) * 9, f = k - Math.floor(k), spinta = Math.sin((v - Y0) / 26 + Math.floor(k)) * 0.06; q.punto(cx + u + busto * (1 - (v - Y0) / (Y1 - Y0)), v, k < 1.4 ? (f < 0.4 ? OO : O) : f + spinta < 0.3 ? O : f + spinta > 0.74 && k > 3 ? S : C); } }
      for (let i = 0; i < 9; i++) q.ellisse(cx - 29 + i * 7.3, Y1, 4, 2.4, i < 2 ? O : C);
    });
    { const k = [14, 20, 13, 22, 15, 21, 13]; t.pezzo(NERO, q => { q.poligono([[sx - 20, sy + 20], [sx + 20, sy + 20], [cx + 22, by + 4], ...k.map((h, i) => [cx + 24 - i * 8, by + h - (i % 2 ? 0 : 4)]), [cx - 22, by + 4]], C); q.poligono([[sx - 20, sy + 20], [sx - 12, sy + 20], [cx - 15, by + 12], [cx - 24, by + 8], [cx - 22, by + 2]], O); }); for (const [u, h] of [[-10, 15], [-2, 10], [6, 15], [14, 11]]) { t.linea(cx + u + busto * 0.6, sy + 27, cx + u * 1.15, by + h, O, 2); t.linea(cx + u + 3 + busto * 0.6, sy + 28, cx + u * 1.15 + 3, by + h - 2, S); } }
    // il busto, la cintura e le spille sulle spalle
    t.pezzo(NERO, q => { q.poligono([[sx - 23, sy + 3], [sx - 14, sy - 4], [sx + 15, sy - 4], [sx + 23, sy + 3], [sx + 17, sy + 15], [cx + 15, by - 6], [cx - 15, by - 6], [sx - 18, sy + 15]], C); q.poligono([[sx - 23, sy + 3], [sx - 14, sy - 4], [sx - 10, sy + 6], [cx - 8, by - 6], [cx - 15, by - 6], [sx - 18, sy + 15]], O); });
    t.pezzo(null, q => { for (const [u, v, r] of [[-5, 14, 7], [10, 14, 7]]) { for (let g = 20; g < 165; g += 5) q.rett(sx + u + cos(g * RAD) * r, sy + v - 4 + sin(g * RAD) * r * 0.8, 2, 1, O); q.linea(sx + u - 2, sy + v - 9, sx + u + 4, sy + v - 9, S, 2); } for (const u of [-11, -3, 6, 15]) q.linea(sx + u * 0.9, sy - 1, sx + 2 + u * 0.35, sy + 10, O); });
    t.pezzo(NERO, q => { q.rett(cx - 15 + busto * 0.3, by - 9, 31, 5, '#a88844'); q.rett(cx - 15 + busto * 0.3, by - 9, 31, 2, ORO); }); for (const u of [-16, 17]) t.pezzo(NERO, q => q.ellisse(sx + u, sy, 4, 4, ORO));
    // collo, testa, capelli a corona
    t.pezzo(NERO, q => { q.rett(hx - 7, hy + 8, 13, sy - hy - 8, C); q.rett(hx - 7, hy + 8, 5, sy - hy - 8, O); });
    t.pezzo(NERO, q => { q.ellisse(hx - 1, hy - 2, 15, 14, O); });
    t.pezzo(NERO, q => { q.poligono([[hx - 10, hy - 8], [hx + 11, hy - 8], [hx + 12, hy + 2], [hx + 9, hy + 9], [hx + 3, hy + 13], [hx - 4, hy + 11], [hx - 9, hy + 4]], C); q.poligono([[hx - 10, hy - 8], [hx - 5, hy - 8], [hx - 5, hy + 4], [hx - 2, hy + 11], [hx - 4, hy + 11], [hx - 9, hy + 4]], O); });
    { const y = hy - 1; t.linea(hx - 3, y - 4, hx + 2, y - 3, OO); t.linea(hx + 11, y - 4, hx + 7, y - 3, OO); occhio(t, hx - 2, y - 1, 4, 3, chiusi, [ORO, '#ffffff']); occhio(t, hx + 7, y - 1, 3, 3, chiusi, [ORO, '#ffffff']);
      t.linea(hx + 5, y, hx + 6, y + 5, O); t.rett(hx + 4, y + 5, 3, 1, OO); t.rett(hx + 2, y + 8, 6, 2, '#7a5450'); t.rett(hx + 3, y + 8, 4, 1, regge ? NERO : '#7a5450');
      if (crepe) { t.linea(hx, y + 3, hx - 1, y + 8, OO); t.linea(hx + 8, y + 3, hx + 9, y + 7, OO); } }       // due righe scure sotto agli occhi: l'acqua che cola da sempre
    t.pezzo(NERO, q => { for (let i = 0; i < 8; i++) q.ellisse(hx - 12 + i * 3.4, hy - 9 - sin((i + 0.5) / 8 * Math.PI) * 4, 3.4, 3.4, i < 3 ? OO : i > 5 ? C : O); });
    for (let i = 0; i < 8; i++) t.rett(hx - 13 + i * 3.4, hy - 11 - sin((i + 0.5) / 8 * Math.PI) * 4, 2, 1, i < 3 ? O : S);
    // il capitello
    t.pezzo(NERO, q => { q.poligono([[hx - 11, hy - 16], [hx + 12, hy - 16], [hx + 18, hy - 23], [hx - 17, hy - 23]], C); q.poligono([[hx - 11, hy - 16], [hx - 5, hy - 16], [hx - 8, hy - 23], [hx - 17, hy - 23]], O); q.rett(hx - 20, hy - 28, 42, 5, C); q.rett(hx - 20, hy - 28, 42, 2, S); q.rett(hx - 20, hy - 28, 9, 5, O); });
    for (const u of [-7, 1, 9]) t.pezzo(null, q => { q.ellisse(hx + u, hy - 20, 2.4, 2.4, O); q.punto(hx + u, hy - 20, S); });
    // muschio e radici, e le crepe di chi non si è mai spostata
    for (const [u, v, l] of [[-21, 1, 9], [-12, -3, 6]]) { t.rett(sx + u, sy + v, l, 3, MUSCO); t.rett(sx + u + 1, sy + v, l - 3, 1, '#94ac60'); } for (const [u, v, l] of [[-28, 10, 12], [14, 9, 10], [-12, 8, 5]]) { t.rett(cx + u, Y1 - v + 8, l, 3, MUSCO); t.rett(cx + u + 2, Y1 - v + 7, l - 4, 1, '#94ac60'); }
    for (const [a, b, c, d] of [[2, 30, 8, 42], [8, 42, 4, 52], [-14, 54, -8, 62], [16, 50, 20, 60]].slice(0, 2 + crepe)) t.linea(sx + a, sy + b, sx + c, sy + d, OO);
    if (regge) {
      volta(t, sx + 2, alte[0][1] - 5, 128, { cade, alta: 10 });
      t.pezzo(NERO, q => { q.rett(hx - 20, hy - 28, 42, 4, C); q.rett(hx - 20, hy - 28, 42, 1, S); });
    }
    braccio(spD, mD, true);
    for (const [u, v, m] of [[40, -8, 4], [52, 4, 5], [46, 18, 3], [58, -16, 3], [34, -20, 3]].slice(0, piove)) t.pezzo(NERO, q => { q.rett(mD[0] - 44 + u, mD[1] + v, m, m, C); q.rett(mD[0] - 44 + u, mD[1] + v, m, 1, S); });
    return t;
  };
  // Quando cade va giù come una casa: si inginocchia, si spezza in vita, e resta in piedi solo la mano
  const crolla = n => {
    const L = 176, t = new Tela(L, 148), T = 140, cx = 76, masso = (u, v, l, h, c = C) => t.pezzo(NERO, q => { q.poligono([[cx + u, T - v], [cx + u + 2, T - v - h], [cx + u + l - 3, T - v - h + 2], [cx + u + l, T - v - 3], [cx + u + l - 2, T - v]], c); q.linea(cx + u + 3, T - v - h + 1, cx + u + l - 4, T - v - h + 2, c === C ? S : C, 2); q.linea(cx + u + 1, T - v - 1, cx + u + l - 3, T - v - 1, OO, 2); });
    if (n < 2) { const p = cariatide({ chiusi: true, busto: n ? -4 : -8, giu: n ? 14 : 4, testa: n ? [2, 6] : [-3, 1], mano: n ? [22, 40] : [30, 20], dietro: n ? [-18, 40] : [-28, 18] }); t.incolla(p); return t; }
    if (n === 2) { const p = cariatide({ chiusi: true, giu: 20, busto: 6, testa: [5, 9], mano: [18, 34], dietro: [-10, 36], senzaBase: true }); t.incolla(posato(p.ruotata(16, cx, T), T + 1)); masso(-50, 0, 20, 14); masso(36, 0, 24, 12, O); return t; }
    for (const m of [[-58, 0, 24, 13, O], [-36, 0, 28, 20, C], [-10, 0, 30, 16, O], [18, 0, 26, 22, C], [42, 0, 24, 12, O], [-24, 18, 26, 15, C], [2, 15, 20, 12, O]]) masso(...m);
    for (let i = 0; i < 5; i++) { t.linea(cx - 32 + i * 5, T - 18, cx - 33 + i * 5, T - 3, O, 2); }                       // un pezzo della veste, con le sue pieghe
    { // la testa, con gli occhi chiusi, appoggiata di lato
      const p = new Tela(L, 148), v = cariatide({ chiusi: true }); for (let y = 12; y < 47; y++) for (let u = 52; u < 104; u++) { const c = v.px[y * L + u]; if (c) p.px[y * L + u] = c; }
      t.incolla(posato(p.ruotata(n === 3 ? 40 : 62, 79, 32), T + 1, 32)); }
    t.pezzo(NERO, q => { q.linea(cx - 44, T - 10, cx - 50, T - 36, C, 9); q.ellisse(cx - 51, T - 41, 6.5, 6, C); for (const d of [-5, -1, 3]) q.linea(cx - 51 + d, T - 44, cx - 53 + d * 1.5, T - 53, C, 3); }); t.linea(cx - 41, T - 12, cx - 47, T - 34, S, 2); t.pezzo(NERO, q => { q.ellisse(cx - 48, T - 27, 6, 3, ORO); });
    if (n === 3) for (const [u, v, m] of [[-40, 52, 4], [-6, 46, 5], [30, 40, 4], [58, 30, 3], [12, 58, 3], [-64, 26, 3]]) t.pezzo(NERO, q => q.rett(cx + u, T - v, m, m, C));
    return t;
  };
  foglio('cariatide', 176, 148, [
    [{}, { giu: 1, onda: 1 }, { giu: 1, testa: [0, 1], onda: 2, mano: [34, 41] }, { onda: 1, mano: [34, 41] }].map(cariatide),
    [{ x: -4, busto: -4, mano: [18, 4], pugno: true }, { x: -7, busto: -8, giu: 2, mano: [2, -26], dietro: [-22, 34], pugno: true, testa: [-1, 0] }, { x: 3, busto: 4, mano: [30, -18], dietro: [-28, 26], pugno: true }, { x: 9, busto: 11, giu: 5, testa: [2, 2], mano: [36, 38], dietro: [-28, 20], pugno: true, piove: 5 }, { x: 9, busto: 11, giu: 5, testa: [2, 2], mano: [35, 42], dietro: [-28, 24], pugno: true, piove: 2 }, { x: 3, busto: 4, giu: 2, mano: [34, 38], dietro: [-26, 36] }].map(cariatide),
    [{ x: -6, busto: -8, giu: 2, testa: [-4, 1], mano: [32, 22], dietro: [-28, 20], chiusi: true }, { x: -3, busto: -3, testa: [-2, 1], mano: [33, 34], dietro: [-27, 36], chiusi: true }].map(cariatide),
    [0, 1, 2, 3, 4, 4].map(crolla),
    [{ regge: true, giu: 6, testa: [0, 1] }, { regge: true, giu: 6, trema: 1, cade: 2, testa: [0, 1] }, { regge: true, giu: 7, cade: 3, testa: [0, 1], onda: 1 }, { regge: true, giu: 7, trema: 1, cade: 5, testa: [0, 2], onda: 1 }].map(cariatide)]);
};
