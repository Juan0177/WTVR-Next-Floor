/* COREOGRAFIE DEI QUATTRO NUOVI DELLA GILDA: le ulti e le skill di Cesira, Linda, Nilo e Zeno, e le loro ulti in due. Stesse regole di coreografie.js e mosse.js.
   Cesira ha il forno e il pane, Linda l'acqua e i panni, Nilo la corda e il mare, Zeno i botti. Usa i pezzi di coreografie-gilda.js e coreografie-alternative.js. */
const PANE = [0x8a4a1c, 0xd8923c, 0xffdc94], PASTA = [0xc4a078, 0xf0dcb8, 0xfffaf0], SPORCO = [0x4a4438, 0x9c8c6c, 0x6e6048], LINO = [0x7ca0b8, 0xffffff, 0xc8dce8], RANNO = [0x6a7a3a, 0xc8dc8a, 0xf8fce0], SPAGO = [0x7a5a34, 0xe8d0a0], MARE = [0x12405e, 0x1f6f9c, 0x4fc3e0];
const BOTTI = [[0xe8483c, 0xffb09a, 0xffffff], [0xa04ce0, 0xe0b0ff, 0xffffff], [0xf0a83c, 0xffe08a, 0xffffff], [0x2fa0bc, 0xb4f0fa, 0xffffff], [0x3f9a5c, 0xb8f08a, 0xffffff]];
const sale = (ms, da, dura) => frena(Math.max(0, Math.min(1, (ms - da) / dura)));

// Una pagnotta. tagli: quanti ne ha sopra; aperti: quanto sono larghi
const pagnotta = (g, x, y, r, [scuro, crosta, mollica] = PANE, tagli = 3, aperti = 0.12) => {
  if (r < 2) return;
  Forme.disco(g, x, y, r + 1 + r * 0.04, 0x3c1c12, 0.68); Forme.disco(g, x, y, r, scuro, 0.66); Forme.disco(g, x, y - r * 0.06, r * 0.93, crosta, 0.58);
  for (let i = 0; i < tagli; i++) { const X = x + (i - (tagli - 1) / 2) * r * 1.3 / Math.max(3, tagli), h = r * 0.34; Forme.lama(g, X - r * 0.1, y + h * 0.7, X + r * 0.1, y - h * 1.2, r * (0.1 + aperti), [scuro, mollica]); }
};
// L'impasto che cresce sopra alla testa di Cesira, e scoppia in farina
const lievita = (G, { x, y, a: { piedi } }) => G.metti('davanti', 520, (g, k) => pagnotta(g, x, y - piedi[1] - 6, 19 * comparsa(k, 0.6, 0.85), PASTA, 1, 0.02));
// La bocca di un forno, a colonne: l'arco è più basso ai lati. da e a: tra -1 e 1, da dove a dove
const volta = (g, { x, y, l, h }, colore, da = -1, a = 1, piu = 0) => {
  g.fillStyle(colore);
  for (let X = -l - piu; X < l + piu; X += 6) { const u = (X + 3) / (l + piu); if (u >= da && u <= a) { const H = Math.round((h + piu) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - u * u)))); g.fillRect(Math.round(x + X), Math.round(y - H), 6, H); } }
};
// Le due ante di ferro. chiuse: da 0 a 1; caldo: si vede il fuoco dalle feritoie
const ante = (g, f, chiuse, caldo, ms) => {
  if (chiuse < 0.03) return;
  for (const s of [-1, 1]) {
    const u = 1 - chiuse, a = s < 0 ? [-1, -u] : [u, 1], X = f.x + s * f.l * (u + chiuse * 0.5), w = f.l * chiuse;
    volta(g, f, 0x3a3440, ...a);
    g.fillStyle(0x5c5468); for (const q of [0.12, 0.62]) g.fillRect(Math.round(X - w / 2), Math.round(f.y - f.h * q - 8), Math.round(w), 7);
    g.fillStyle(caldo ? [0xff8a2c, 0xffe08a][Math.floor(ms / 60) % 2] : 0x1c1420);
    for (const q of [-0.3, -0.1, 0.1, 0.3]) g.fillRect(Math.round(X + q * w - 4), Math.round(f.y - f.h * 0.54), 8, Math.round(f.h * 0.34));
    g.fillStyle(0xb8a88c); g.fillRect(Math.round(f.x + s * (f.l * u + 8) - 3), Math.round(f.y - f.h * 0.36), 6, 16);
  }
};
const vano = (G, chi, y, h) => { const m = centro(chi), v = G.vista; return { x: m.x, y: y ?? m.terra + 14, l: Math.round(Math.min(v.l * 0.42, Math.max(74, ...chi.map(b => Math.abs(b.x - m.x) + b.a.fianco + 24)))), h: h ?? Math.min(168, m.terra - v.y - 22), aperto: 0 }; };
// Una distesa d'acqua fino in fondo alla scena. alto(x): dove arriva
const distesa = (g, v, alto, tinte = MARE, da = v.x, a = v.destra) => {
  for (let x = da; x < a; x += 6) { const y = Math.round(alto(x)), h = v.sotto - y; if (h < 3) continue; tinte.forEach((c, i) => { g.fillStyle(c); g.fillRect(Math.round(x), y, 6, Math.max(2, Math.round(h * [1, 0.5, 0.14][i]))); }); g.fillStyle(0xffffff); g.fillRect(Math.round(x), y, 6, 3); }
};
// Un panno steso, appeso per l'orlo di sopra. macchie: se è ancora da lavare
const panno = (g, x, y, l, h, onda, [orlo, tela, piega], macchie) => {
  if (l < 4 || h < 4) return;
  const forma = m => [[x - l / 2 - m, y - m], [x + l / 2 + m, y - m], [x + l / 2 + m + onda, y + h + m], [x + l * 0.2 + onda, y + h - 5 + m], [x - l * 0.15 + onda, y + h + 2 + m], [x - l / 2 - m + onda, y + h - 3 + m]];
  Forme.poli(g, forma(2), orlo); Forme.poli(g, forma(0), tela);
  for (const u of [-0.22, 0.2]) Forme.poli(g, [[x + u * l, y], [x + u * l + 4, y], [x + u * l + 6 + onda, y + h - 5], [x + u * l + onda, y + h - 5]], piega);
  if (macchie) for (const [u, w, r] of [[-0.24, 0.3, 0.15], [0.22, 0.55, 0.19], [-0.06, 0.78, 0.11]]) Forme.disco(g, x + u * l + onda * w, y + w * h, r * l, 0x5a3a2c, 0.8);
};
// Bolle di sapone che salgono
const bolle = (G, x, y, { quante = 8, largo = 24, alto = 60, dura = 760, dopo = 0, tinte = [0x4fc3e0, 0xffffff] } = {}) => {
  const b = Array.from({ length: quante }, () => [caso(-largo, largo), caso(0, 0.4), caso(3, 8), caso(0, 6)]);
  return G.metti('davanti', dura, (g, k, ms) => { for (const [dx, da, r, f] of b) { const q = (k - da) / 0.6; if (q <= 0 || q >= 1) continue; const X = x + dx + Math.sin(ms / 170 + f) * 4, Y = y - alto * q, R = r * Math.min(1, q * 4); Forme.anello(g, X, Y, R + 1, 2, tinte[0], 1); g.fillStyle(tinte[1]); g.fillRect(Math.round(X - R * 0.4), Math.round(Y - R * 0.5), 2, 2); } }, dopo);
};
// Un fuoco d'artificio che si apre: due corone di scie che rallentano e cadono
const botto = (G, x, y, r, tinte, { dura = 640, dopo = 0, n = 14, schiaccia = 1, strato = 'davanti' } = {}) => {
  const f = caso(0, giro);
  return G.metti(strato, dura, (g, k) => {
    const q = frena(Math.min(1, k / 0.55)), via = k > 0.4 ? 1 - (k - 0.4) / 0.6 : 1;
    if (k < 0.22) Forme.disco(g, x, y, r * 0.34 * (1 - k / 0.3), tinte[1], schiaccia);
    for (const [m, sfasa] of [[1, 0], [0.55, 0.5]]) for (let i = 0; i < n; i++) {
      const a = f + (i + sfasa) * giro / n, p = z => [x + Math.cos(a) * r * m * z, y + (Math.sin(a) * r * m * z + r * 0.34 * k * k) * schiaccia], c = m < 1 ? [tinte[1], tinte[2]] : tinte, [X, Y] = p(q);
      Forme.lama(g, ...p(q * (0.35 + 0.5 * k)), X, Y, 6 * via, c); Forme.disco(g, X, Y, 3 * via, tinte[2], 1);
    }
  }, dopo);
};
// Un razzo che parte, con la sua scia
const parte = (G, da, a, tinte, { ms = 260, dopo = 0, alto = 0 } = {}) => {
  G.sprizza(da.x, da.y, { quanti: 6, colori: C.fuoco, forza: 130, verso: 90, apertura: 90, dura: 300, dopo });
  return G.metti('davanti', ms, (g, k) => { const q = frena(k), p = curva(da, a, alto, q), c = curva(da, a, alto, Math.max(0, q - 0.3)); Forme.lama(g, c.x, c.y, p.x, p.y, 8, C.fuoco); Forme.stella(g, p.x, p.y, 8, tinte, k * 9); }, dopo);
};
// Un mastello di doghe visto di fronte, solo la metà davanti
const mastello = (g, x, y, l, h) => {
  if (h < 4) return;
  Forme.poli(g, [[x - l - 2, y - h - 2], [x + l + 2, y - h - 2], [x + l * 0.9 + 2, y + 2], [x - l * 0.9 - 2, y + 2]], 0x2a1810);
  const n = Math.max(6, Math.round(l / 8));
  for (let i = 0; i < n; i++) { const p = (q, m) => x + (q / n * 2 - 1) * l * m; Forme.poli(g, [[p(i, 1), y - h], [p(i + 1, 1) - 1, y - h], [p(i + 1, 0.9) - 1, y], [p(i, 0.9), y]], [0x9a6434, 0xb8804c, 0x7a4a26][i % 3]); }
  g.fillStyle(0x7c8ca4); for (const q of [0.2, 0.74]) g.fillRect(Math.round(x - l * (0.9 + q * 0.1)), Math.round(y - h * q - 2), Math.round(l * (1.8 + q * 0.2)), Math.max(2, Math.round(h * 0.09)));
};
// La corda di Nilo, tesa da un punto a un altro
const corda = (g, a, b, trema = 0) => { const n = 8, p = s => Array.from({ length: n + 1 }, (_, i) => [tra(a.x, b.x, i / n), tra(a.y, b.y, i / n) + s + (i % n ? Math.sin(i * 2 + trema) * (trema ? 2 : 0) : 0)]); saetta(g, p(1), 4, [SPAGO[0]]); saetta(g, p(0), 3, [SPAGO[1]]); };
// La balena bianca, di fianco, girata verso dove va
const balena = (g, x, y, s, a) => {
  const c = Math.cos(a), d = Math.sin(a), p = l => l.map(([u, w]) => [x + (u * c - w * d) * s, y + (u * d + w * c) * s]);
  const corpo = [[0.5, 0], [0.47, -0.11], [0.34, -0.18], [0.1, -0.2], [-0.16, -0.14], [-0.36, -0.05], [-0.47, -0.03], [-0.62, -0.2], [-0.57, -0.01], [-0.63, 0.15], [-0.46, 0.04], [-0.3, 0.08], [-0.04, 0.15], [0.24, 0.17], [0.43, 0.12]];
  Forme.poli(g, p(corpo.map(([u, w]) => [u * 1.03 + Math.sign(u) * 0.006, w * 1.1])), 0x0e2440);
  Forme.poli(g, p(corpo), 0xf0f4fa);
  Forme.poli(g, p([[0.45, 0.07], [0.43, 0.12], [0.24, 0.17], [-0.04, 0.15], [-0.3, 0.08], [0.1, 0.06]]), 0xa8c0d8);
  for (const w of [0.085, 0.115]) Forme.poli(g, p([[0.42, w], [0.02, w + 0.012], [0.02, w + 0.022], [0.42, w + 0.01]]), 0x6888a8);
  Forme.poli(g, p([[0.48, 0.035], [0.27, 0.055], [0.2, 0.03], [0.27, 0.07], [0.48, 0.05]]), 0x0e2440);
  Forme.poli(g, p([[0.12, 0.08], [-0.02, 0.09], [-0.14, 0.27], [0.02, 0.21]]), 0x0e2440); Forme.poli(g, p([[0.1, 0.09], [0, 0.1], [-0.1, 0.24], [0.01, 0.19]]), 0xc8d8e8);
  Forme.disco(g, ...p([[0.27, 0]])[0], s * 0.018 + 1, 0x0e2440);
  for (const [u, w] of [[0.05, -0.1], [-0.08, -0.07], [0.18, -0.12]]) Forme.poli(g, p([[u, w], [u + 0.07, w - 0.05], [u + 0.08, w - 0.04], [u + 0.01, w + 0.012]]), 0x8aa0b8);   // le vecchie cicatrici
};
// Una rete a campana. stretta: da 0, aperta, a 1, chiusa in fondo
const campanaDiRete = (g, x, cima, base, l, stretta) => {
  const largo = t => l * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) * (1 - stretta * 0.6 * Math.max(0, (t - 0.35) / 0.65)), p = (u, t) => [x + u * largo(t), tra(cima, base, t) - (1 - u * u) * -6 * t], n = 8;
  for (const [c, w] of [[SPAGO[0], 4], [SPAGO[1], 2.4]]) {
    for (const u of [-1, 1]) saetta(g, Array.from({ length: n + 1 }, (_, i) => p(u, i / n)), w, [c]);
    for (const s of [-1, 1]) for (let j = -8; j <= 8; j++) { const l = Array.from({ length: n + 1 }, (_, i) => [j / 4 + s * i / n, i / n]).filter(([u]) => Math.abs(u) < 1.01); if (l.length > 1) saetta(g, l.map(q => p(...q)), w * 0.8, [c]); }
    saetta(g, Array.from({ length: 9 }, (_, j) => p(j / 4 - 1, 1)), w * 1.7, [c]);
  }
  for (let j = -3; j <= 3; j++) Forme.disco(g, ...p(j / 3, 1), 4, j % 2 ? 0xc8483c : 0x8a96b0);
};

Object.assign(FONDALI, {
  // Il muro di mattoni con il forno grande. forno: la bocca (vano) e quanto è aperta
  fornace(G, forno) {
    const y = G.orizzonte, mattoni = Array.from({ length: 60 }, () => [Math.random(), Math.random(), caso(0, 3) | 0]);
    return (g, ms, v) => {
      const acceso = forno.aperto > 0.5;
      riempi(g, v, acceso ? 0x4a2018 : 0x2c1618);
      for (const [u, w, t] of mattoni) { const Y = Math.floor(w * (y - v.y) / 12) * 12; g.fillStyle((acceso ? [0x5c2a1e, 0x6a3222, 0x3e1a16] : [0x381c1c, 0x422220, 0x241214])[t]); g.fillRect(Math.round(v.x + Math.floor(u * v.l / 26) * 26 + (Y / 12 % 2) * 13), v.y + Y, 24, 10); }
      suolo(g, v, y, acceso ? 0x341610 : 0x1c0e10, acceso ? 0xff8a2c : 0x6a3222);
      volta(g, forno, 0x1c0c0c, -1, 1, 20); volta(g, forno, 0x9a5a44, -1, 1, 16); volta(g, forno, 0x6a3a30, -1, 1, 6); volta(g, forno, 0x240a0c);
      if (forno.aperto > 0.1) { const n = Math.round(forno.l / 15); for (const [c, q] of [[0xc93a22, 1], [0xff8a2c, 0.66]]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1; Forme.fiamma(g, forno.x + u * forno.l * 0.93, forno.y, forno.h * q * (0.62 + 0.14 * Math.sin(i * 2.1)) * (1 - u * u * 0.4) * forno.aperto, 44, ms, i * 1.7, [c]); } }
      ante(g, forno, 1 - forno.aperto);
    };
  },
  // Il lavatoio: due corde di panni stesi al vento. Colori: base, chiaro, terra, bordo; poi quelli dei panni
  lavatoio(G, [base, chiaro, terra, riga], panni, sporchi) {
    const y = G.orizzonte, stesi = Array.from({ length: 13 }, (_, i) => ({ fila: i < 6 ? 0 : 1, u: ((i < 6 ? i / 6 : (i - 6) / 7) + caso(0.03, 0.08)), l: caso(34, 58), h: caso(34, 60), f: caso(0, 6) }));
    return (g, ms, v) => {
      riempi(g, v, base);
      for (let i = 0; i < 6; i++) { g.fillStyle(chiaro); g.fillRect(v.x, Math.round(v.y + 14 + i * i * 6), v.l, 4 + i * 2); }
      for (const fila of [0, 1]) {
        const Y = v.y + (y - v.y) * (fila ? 0.44 : 0.12);
        g.fillStyle(0xd8c8a0); g.fillRect(v.x, Math.round(Y) - 2, v.l, 2);
        for (const p of stesi) if (p.fila === fila) panno(g, v.x + (p.u + 0.05) * v.l, Y, p.l, p.h * (fila ? 1 : 0.8), Math.sin(ms / 260 + p.f) * 6 + 5, fila ? panni[0] : panni[1], sporchi);
      }
      suolo(g, v, y, terra, riga);
    };
  },
  // Sott'acqua: la luce che scende, i banchi di pesci e le alghe
  abisso(G) {
    const y = G.orizzonte, pesci = Array.from({ length: 26 }, () => [Math.random(), Math.random(), caso(0.5, 1.4), caso(0, 6)]), alghe = Array.from({ length: 15 }, (_, i) => [(i + caso(0, 1)) / 15, caso(30, 86), caso(0, 6)]);
    return (g, ms, v) => {
      riempi(g, v, 0x103c44);
      for (let i = 0; i < 5; i++) { const x = v.x + v.l * (0.1 + i * 0.22) + Math.sin(ms / 900 + i) * 12; Forme.poli(g, [[x, v.y], [x + 26, v.y], [x - 30, y], [x - 96, y]], 0x185058); }
      for (const [u, h, f] of alghe) for (const s of [0, 9]) Forme.lama(g, v.x + u * v.l + s, y + 3, v.x + u * v.l + s + Math.sin(ms / 420 + f + s) * 12, y - h * (s ? 0.7 : 1), 11, [0x0c2c30, 0x2a6a4c]);
      for (const [u, w, s, f] of pesci) { const x = v.x - 20 + ((u + ms * s / 5200) % 1) * (v.l + 40), Y = v.y + 14 + w * (y - v.y - 30) + Math.sin(ms / 300 + f) * 4; Forme.poli(g, [[x + 8, Y], [x, Y - 4], [x - 6, Y], [x - 11, Y - 4], [x - 11, Y + 4], [x - 6, Y], [x, Y + 4]], s > 1 ? 0x7cc4a8 : 0x3c8478); }
      suolo(g, v, y, 0x0c2a30, 0x7cc4a8);
    };
  },
  // La notte della festa: le lanterne e la gente con il naso in su. cielo.tinta: il colore del botto che lo illumina
  festa(G, cielo) {
    const y = G.orizzonte, stelle = Array.from({ length: 34 }, () => [Math.random(), Math.random()]), gente = Array.from({ length: 26 }, (_, i) => [(i + caso(0.1, 0.9)) / 26, caso(12, 24), caso(5, 7), caso(0, 6)]);
    return (g, ms, v) => {
      const [notte, alone, sagoma] = cielo.tinta || [0x1c1230, 0x2a1c44, 0x0e0918];
      riempi(g, v, notte);
      if (cielo.tinta) Forme.raggi(g, cielo.x ?? v.cx, cielo.y ?? v.y + 60, 16, ms / 2400, v.l + v.a, alone);
      else stelle.forEach(([u, w]) => { g.fillStyle(0x9a8cc8); g.fillRect(Math.round(v.x + u * v.l), Math.round(v.y + w * (y - v.y - 40)), 2, 2); });
      for (const [u, h, r, f] of gente) { const x = v.x + u * v.l, Y = y - h - Math.abs(Math.sin(ms / 160 + f)) * (cielo.tinta ? 4 : 0); g.fillStyle(sagoma); g.fillRect(Math.round(x - r - 1), Math.round(Y + r), Math.round(r * 2 + 2), Math.round(y - Y)); Forme.disco(g, x, Y, r, sagoma, 1); }
      suolo(g, v, y, cielo.tinta ? sagoma : 0x140c20, cielo.tinta ? 0xffe08a : 0x5a3f7a);
    };
  },
});
const CIELI = [[0x5a1c2c, 0x742838, 0x240a14], [0x3c1c64, 0x502a80, 0x180a2c], [0x6a3c14, 0x86501c, 0x2a1608], [0x12404e, 0x1a5464, 0x081c24], [0x1c4a30, 0x26603e, 0x0a1e14]];
// Il cielo prende il colore di un botto, e dopo un po' torna buio
const illumina = (G, S, cielo, i, x, y, ms = 170) => { if (G.fermi) return; Object.assign(cielo, { tinta: CIELI[i % CIELI.length], x, y }); const t = cielo.volta = (cielo.volta || 0) + 1; poi(G, S, ms, () => { if (cielo.volta === t) cielo.tinta = null; }); };

Object.assign(ULTI, {
  /* Infornata: il forno si apre dietro ai nemici, la pala gli scivola sotto ai piedi, e le ante si chiudono. Si cuoce. Poi salta tutto */
  infornata: {
    fondale: (G, scena) => FONDALI.fornace(G, scena.forno = vano(G, scena.bersagli)),
    async scena({ G, S, chi, bersagli, forno }) {
      const m = centro(bersagli), v = G.vista, y = m.terra + 4, da = chi.x + 26;
      Effetti.fai('porta'); Effetti.fai('fiamma');
      G.bagliore(chi.x + 30, chi.y - 36, 26, C.fuoco, { dura: 300 });
      await G.muovi(forno, { aperto: 1 }, 270, 'Quad.easeOut');
      S.scossa(5);
      await G.pausa(110);
      chi.anima('attacco');
      Effetti.fai('legno'); Effetti.fai('giro');
      G.metti('terra', 760, (g, k, ms) => {
        const q = sale(ms, 0, 210), X = tra(da, m.x, q), Y = tra(chi.y - 8, y, q), L = forno.l * 0.8 * q;
        for (const [c, w] of [[0x4a2c18, 6], [0xc8924c, 3.5]]) Forme.poli(g, [[da, chi.y - 8 - w], [X, Y - w], [X, Y + w], [da, chi.y - 8 + w]], c);
        for (const [c, meno] of [[0x4a2c18, 0], [0xc8924c, 4], [0xe0b070, 12]]) Forme.disco(g, X, Y, L - meno, c, 0.17);
      });
      await G.pausa(210);
      for (const b of bersagli) { b.colpito(); G.polvere(b.x, b.y, 20, [0xd8c8a8, 0xfff8e8], { dura: 380, quanti: 5 }); }
      // Le ante davanti a tutti: dentro si vede solo il fuoco
      const porte = { chiuse: 0, caldo: false };
      G.metti('davanti', 1200, (g, k, ms) => ante(g, forno, porte.chiuse, porte.caldo, ms));
      await G.muovi(porte, { chiuse: 1 }, 150, 'Quad.easeIn');
      Effetti.fai('porta'); Effetti.fai('schianto');
      S.scossa(8);
      porte.caldo = true;
      G.polvere(m.x, forno.y, forno.l, C.polvere, { dura: 420 });
      for (let i = 0; i < 3; i++) { await G.pausa(105); Effetti.fai('brucia'); S.scossa(4 + i * 2); G.sprizza(m.x, forno.y - forno.h * 0.4, { quanti: 10, colori: C.fuoco, forza: 170, peso: -60, dura: 420, sparsi: forno.l * 0.5 }); }
      await G.pausa(60);
      porte.chiuse = 0;
      Effetti.fai('esplode'); Effetti.fai('schianto');
      G.negativo(0xffe08a, 0x4a2018, 120);
      S.scossa(14);
      bersagli.forEach((b, i) => { b.colpito(); G.metti('davanti', 760, (g, k, ms) => { for (let n = -2; n <= 2; n++) Forme.fiamma(g, b.x + n * 13, b.casa.y + 4 - Math.abs(n) * 2, (92 - Math.abs(n) * 18) * Math.min(1, k * 7) * (1 - k * k), 27, ms, n + i * 5, C.fuoco); }); });
      G.sprizza(m.x, forno.y - forno.h * 0.5, { quanti: 40, colori: [0x3a3440, 0x5c5468, 0xff8a2c, 0xffe08a], forza: 380, peso: 420, dura: 900, misura: 7, sparsi: forno.l * 0.5, suolo: forno.y + 6 });
      G.onda(m.x, m.terra, 230, [0xffffff, 0xffa83c], { dura: 540, spesso: 15 });
      await G.fermo(100);
      await G.pausa(90);
    },
  },
  /* Pane per tutti: dal forno esce una pagnotta a testa. Si mangia, e la crosta resta addosso */
  panePerTutti: {
    fondale: (G, scena) => FONDALI.fornace(G, scena.forno = { ...vano(G, [scena.chi], G.orizzonte + 6, Math.min(120, G.orizzonte - G.vista.y - 24)), x: centro(scena.bersagli).x }),
    async scena({ G, S, chi, bersagli, forno }) {
      const bocca_ = { x: forno.x, y: forno.y - 34 };
      Effetti.fai('porta');
      await G.muovi(forno, { aperto: 1 }, 240, 'Quad.easeOut');
      chi.anima('attacco');
      Effetti.fai('fiamma');
      const passo = Math.min(75, 420 / bersagli.length), ms = 330, resta = bersagli.length * passo + ms + 160, giu = [];
      bersagli.forEach((b, i) => {
        const a = { x: b.casa.x, y: b.casa.y - b.a.piedi[1] - 16 }, dopo = i * passo;
        G.metti('davanti', resta - dopo, (g, k, t) => {
          const p = t < ms ? curva(bocca_, a, 46, frena(t / ms)) : { x: a.x, y: a.y + Math.sin(t / 90) * 2 }, r = t < ms ? 7 + 11 * t / ms : 18;
          if (giu[0]) return;
          if (t > ms) Forme.raggi(g, p.x, p.y, 8, t / 500, 30, 0xffb04a, 0.4);
          pagnotta(g, p.x, p.y, r);
          for (const s of [-6, 6]) { const Y = (t / 26 + s * 3) % 18; g.fillStyle(0xffffff); g.fillRect(Math.round(p.x + s + Math.sin(t / 80 + s) * 2), Math.round(p.y - 14 - Y), 2, 5); }
        }, dopo);
        poi(G, S, dopo, () => { Effetti.fai('prenota'); G.sprizza(bocca_.x, bocca_.y, { quanti: 5, colori: C.fuoco, forza: 150, dura: 340 }); });
      });
      await G.pausa(resta - 20);
      giu[0] = true;
      Effetti.fai('cura'); Effetti.fai('scudo');
      S.scossa(4);
      for (const b of bersagli) {
        const { x, y } = b.petto;
        G.sprizza(x, b.casa.y - b.a.piedi[1] - 10, { quanti: 14, colori: PANE, forza: 150, dura: 520, suolo: b.casa.y });
        G.pulviscolo(b.casa.x, b.casa.y, { colori: [0xffdc94, 0xffffff], quanti: 9, alto: 64, dura: 800, segno: 'croce' });
        // La crosta: due gusci che si chiudono
        G.metti('davanti', 560, (g, k) => { const q = frena(Math.min(1, k / 0.3)), via = k > 0.7 ? (1 - k) / 0.3 : 1, X = tra(24, 0, q); for (const s of [-1, 1]) Forme.falce(g, x + s * X, y, 33, 35, s < 0 ? 1.7 : -1.45, s < 0 ? 4.6 : 1.45, 12 * via, PANE); });
        G.onda(b.casa.x, b.casa.y, 46, [0xffffff, 0xd8923c], { dura: 380, spesso: 6 });
      }
      await G.pausa(210);
    },
  },
  /* Crosta dura: l'impasto si gonfia e la inghiotte, cuoce, e la crosta si spacca un taglio per ogni colpo a cui risponderà */
  crostaDura: {
    fondale: (G, { chi }) => FONDALI.raggi(G, [0x3c1a10, 0x52261a, 0x24100a, 0xd8923c], chi.x, 40, 14),
    async scena({ G, S, chi, k: { crostaDura: colpi } }) {
      const x = chi.x, y = chi.casa.y - 28, pane = { r: 6, tagli: 0, tinte: PASTA, via: false };
      Effetti.fai('cresce');
      chi.anima('attacco');
      G.polvere(x, chi.casa.y, 46, [0xd8c8a8, 0xfff8e8], { dura: 520 });
      G.metti('davanti', 1700, (g, k, ms) => { if (!pane.via) pagnotta(g, x, y, pane.r * (1 + 0.03 * Math.sin(ms / 45)), pane.tinte, pane.tagli, 0.09); });
      await G.muovi(pane, { r: 40 }, 230, 'Quad.easeOut');
      Effetti.fai('cresce');
      await G.muovi(pane, { r: 66 }, 200, 'Back.easeOut');
      // Cuoce
      Effetti.fai('fiamma');
      G.metti('terra', 620, (g, k, ms) => { for (let n = -4; n <= 4; n++) Forme.fiamma(g, x + n * 17, chi.casa.y + 10, (66 - Math.abs(n) * 5) * comparsa(k, 0.2, 0.7) * 1.4, 30, ms, n * 1.7, C.fuoco); });
      await G.pausa(110); pane.tinte = PANE;
      await G.pausa(110); pane.tinte = [0x5a2c14, 0xb0642a, 0xffe08a];
      const passo = Math.min(85, 400 / colpi);
      for (let i = 1; i <= colpi; i++) { pane.tagli = i; Effetti.fai('regge'); S.scossa(2 + i); G.sprizza(x, y - 20, { quanti: 6, colori: C.fuoco, forza: 170, verso: -90, apertura: 120, dura: 360, sparsi: 40 }); await G.pausa(passo); }
      pane.via = true;
      Effetti.fai('schianto'); Effetti.fai('scudo');
      G.negativo(0xffdc94, 0x3c1a10, 100);
      S.scossa(11);
      chi.anima('attacco');
      G.sprizza(x, y, { quanti: 30, colori: [0x5a2c14, 0xb0642a, 0xffdc94], forza: 300, peso: 380, dura: 760, misura: 6, sparsi: 30, suolo: chi.casa.y + 6 });
      G.crepe(x, chi.casa.y + 2, 120, { quante: 8, dura: 900, colori: [0x24100a, 0xff8a2c] });
      G.onda(x, chi.casa.y, 130, [0xffffff, 0xd8923c], { dura: 480, spesso: 11 });
      // Le scaglie che restano: una per risposta
      G.metti('davanti', 760, (g, k, ms) => { const s = comparsa(k, 0.2, 0.75); for (let i = 0; i < colpi; i++) { const a = -Math.PI / 2 + i * giro / colpi + ms / 900; Forme.falce(g, x, y + 4, 50 * s + 4, 42 * s + 4, a - 0.42, a + 0.42, 13 * s, [0x5a2c14, 0xd8923c, 0xffdc94]); } });
      await G.fermo(80);
      await G.pausa(200);
    },
  },
  /* Piena: il secchio si rovescia e non finisce più. L'acqua sale fino al petto, porta via lo sporco e tira su chi era a terra */
  granPiena: {
    fondale: G => FONDALI.lavatoio(G, [0x24506c, 0x2e5f7e, 0x163448, 0xb4ecfa], [LINO, [0x5c86a8, 0xc8dce8, 0x9cbccc]]),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, fondo = Math.max(...bersagli.map(b => b.casa.y)), acqua = { su: 0 }, da = bocca(chi), pelo = (x, ms) => v.sotto - acqua.su * (v.sotto - fondo + 19 + 5 * Math.sin(x / 34 + ms / 150) + 3 * Math.sin(x / 13 - ms / 100)), relitti = Array.from({ length: 7 }, (_, i) => [(i + caso(0.1, 0.9)) / 7, i % 3, caso(0, 6)]);
      await G.attacca(chi);
      Effetti.fai('bucato'); Effetti.fai('soffio');
      G.metti('davanti', 620, (g, k, ms) => { const q = Math.min(1, ms / 160), w = k > 0.7 ? (1 - k) / 0.3 : 1; C.acqua.forEach((c, i) => { const l = (1 - i * 0.3) * w; Forme.poli(g, [[da.x - 8 * l, da.y - 5], [da.x + 10 * l, da.y - 8 * l], [da.x + 34 + 12 * l, tra(da.y, v.sotto, q)], [da.x + 20 - 26 * l, tra(da.y, v.sotto, q)]], c); }); });
      G.sprizza(da.x + 24, chi.y, { quanti: 24, colori: C.acqua, forza: 230, verso: -80, apertura: 130, dura: 700, misura: 4, dopo: 140 });
      await G.pausa(150);
      G.metti('davanti', 1500, (g, k, ms) => {
        if (acqua.su < 0.03) return;
        for (const [u, cosa, f] of relitti) {   // calze, lenzuola e un mastello alla deriva
          const x = v.x - 40 + ((u + ms / 2600) % 1) * (v.l + 80), y = pelo(x, ms) + 5;
          if (cosa === 1) mastello(g, x, y + 8, 17, 20); else panno(g, x, y - 13, 30, 24, Math.sin(ms / 130 + f) * 5, cosa ? [0xa8505c, 0xf0a0a8, 0xd07880] : LINO);
        }
        distesa(g, v, x => pelo(x, ms));
      });
      await G.muovi(acqua, { su: 1 }, 420, 'Quad.easeOut');
      S.scossa(5);
      Effetti.fai('bucato');
      for (const b of bersagli) { bolle(G, b.casa.x, b.casa.y - 22, { quante: 9, dura: 900 }); G.sprizza(b.casa.x, b.casa.y - 26, { quanti: 8, colori: C.acqua, forza: 170, verso: -90, apertura: 90, dura: 520, misura: 4 }); }
      await G.pausa(300);
      Effetti.fai('cura'); Effetti.fai('luce');
      bersagli.forEach((b, i) => { G.colonna(b.casa.x, b.casa.y + 2, 40, C.acqua, { dura: 560, dopo: i * 35 }); G.pulviscolo(b.casa.x, b.casa.y - 10, { colori: [0xffffff, 0xb4ecfa], quanti: 12, alto: 76, dura: 900, segno: 'croce' }); });
      await G.pausa(130);
      G.muovi(acqua, { su: 0 }, 330, 'Quad.easeIn');
      for (const b of bersagli) G.bagliore(b.casa.x + 16, b.casa.y - 40, 18, C.ghiaccio, { dura: 340, dopo: 260 });
      await G.pausa(320);
    },
  },
  /* Panni sporchi: un lenzuolo lercio a testa si avvolge attorno ai nemici. Si strizza, sempre più stretto, e lo schiocco lo lascia bianco */
  panniSporchi: {
    fondale: G => FONDALI.lavatoio(G, [0x2c3440, 0x353e4c, 0x1a2028, 0xb8a888], [SPORCO, [0x3a3630, 0x7c705c, 0x5c5444]], true),
    async scena({ G, S, chi, bersagli }) {
      const da = { x: chi.x, y: chi.y - 50 }, passo = Math.min(70, 280 / bersagli.length), stato = { stretto: 0, avvolto: false, via: false }, m = centro(bersagli);
      chi.anima('attacco');
      Effetti.fai('giro');
      bersagli.forEach((b, i) => {
        const alto = b.casa.y - b.a.piedi[1] - 8, a = { x: b.x, y: alto }, h = b.casa.y - alto + 4, l = b.a.fianco * 2 + 26, dopo = i * passo;
        G.metti('davanti', 1700, (g, k, ms) => {
          if (stato.via) return;
          const q = Math.min(1, ms / 240), p = curva(da, a, 40, frena(q));
          if (!stato.avvolto) return panno(g, p.x, p.y, tra(18, l, q), tra(14, h, q), Math.sin(ms / 60) * 7 * (1.3 - q), SPORCO, true);
          // Strizzato: una fune di stoffa, con le pieghe che girano
          const n = 9, w = j => (tra(l / 2, 10, stato.stretto) * (1 + 0.5 * stato.stretto * Math.abs(j / n * 2 - 1) ** 3)), su = 14 * stato.stretto;
          for (let j = 0; j < n; j++) { const Y = z => tra(alto - su, b.casa.y + 4, z / n), z = Math.floor(ms / 50) + j; Forme.poli(g, [[b.x - w(j) - 2, Y(j)], [b.x + w(j) + 2, Y(j) - 8], [b.x + w(j + 1) + 2, Y(j + 1) - 7], [b.x - w(j + 1) - 2, Y(j + 1) + 1]], SPORCO[0]); Forme.poli(g, [[b.x - w(j), Y(j) + 1], [b.x + w(j), Y(j) - 6], [b.x + w(j + 1), Y(j + 1) - 9], [b.x - w(j + 1), Y(j + 1) - 1]], z % 3 ? SPORCO[1] : 0x5a3a2c); }
        }, dopo);
        poi(G, S, dopo + 230, () => { Effetti.fai('colpo'); b.colpito(); });
      });
      await G.pausa(bersagli.length * passo + 250);
      stato.avvolto = true;
      for (let i = 1; i <= 3; i++) {
        Effetti.fai('bucato');
        S.scossa(2 + i * 2);
        for (const b of bersagli) for (const s of [-1, 1]) G.sprizza(b.x + s * 12, b.petto.y, { quanti: 9, colori: i < 3 ? [0x5a4a34, 0x8a7a58, 0x4fc3e0] : C.acqua, forza: 270, verso: s > 0 ? -15 : -165, apertura: 60, dura: 520, misura: 4, suolo: b.casa.y + 4 });
        await G.muovi(stato, { stretto: i / 3 }, 130, 'Quad.easeOut');
      }
      await G.pausa(90);
      stato.via = true;
      Effetti.fai('schianto'); Effetti.fai('strappo');
      G.negativo(0xffffff, 0x2c3440, 110);
      S.scossa(12);
      for (const b of bersagli) {
        b.colpito();
        G.sfregio(b.petto.x, b.petto.y, -76, 170, 24, [0x7ca0b8, 0xc8dce8, 0xffffff], { dura: 320 });
        G.metti('davanti', 620, (g, k, ms) => panno(g, b.x + 60 * k, b.casa.y - b.a.piedi[1] - 10 - 100 * frena(k), 50 * (1 - k), 48 * (1 - k * 0.8), Math.sin(ms / 50) * 12, LINO));
        G.sprizza(b.petto.x, b.petto.y, { quanti: 22, colori: C.acqua, forza: 330, dura: 720, misura: 5, suolo: b.casa.y + 4 });
      }
      G.onda(m.x, m.terra, 200, [0xffffff, 0x9fd8ff], { dura: 500, spesso: 13 });
      await G.fermo(90);
      await G.pausa(90);
    },
  },
  /* Liscivia: il calderone passa sopra alla fila e versa. Dove cade fa la schiuma, e la schiuma mangia */
  liscivia: {
    fondale: G => FONDALI.lavatoio(G, [0x2a3428, 0x344030, 0x161c14, 0xc8dc8a], [[0x4a5a3c, 0xb4bc98, 0x8a9474], [0x3a4830, 0x7c8868, 0x5c684c]]),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, m = centro(bersagli), xs = bersagli.map(b => b.x), da = Math.min(...xs) - 34, a = Math.max(...xs) + 34, y = Math.max(v.y + 64, m.terra - 158), pentola = { x: v.cx, y: v.y - 40, piega: 0 }, corre = 420, base = m.terra + 8;
      let versa = false;
      chi.anima('attacco');
      Effetti.fai('catenaccio');
      G.metti('davanti', 1500, (g, k, ms) => {
        const { x, y: Y, piega: q } = pentola, c = Math.cos(q), d = Math.sin(q), p = l => l.map(([u, w]) => [x + u * c - w * d, Y + u * d + w * c]);
        if (versa) {
          const labbro = p([[30, -14]])[0];
          RANNO.forEach((t, i) => { const w = (17 - i * 5) * (1 + 0.12 * Math.sin(ms / 30 + i)); Forme.poli(g, [[labbro[0] - w * 0.6, labbro[1]], [labbro[0] + w * 0.6, labbro[1] + 2], [labbro[0] + 4 + w, base], [labbro[0] + 4 - w, base]], t); });
        }
        g.fillStyle(0x14111c); g.fillRect(Math.round(x) - 2, v.y, 4, Math.max(0, Math.round(Y - 30 - v.y)));
        Forme.anello(g, x, Y - 16, 32, 4, 0x5c5468, 0.9);
        Forme.poli(g, p([[-34, -17], [34, -17], [36, -8], [31, 14], [17, 27], [-17, 27], [-31, 14], [-36, -8]]), 0x14111c); Forme.poli(g, p([[-31, -14], [31, -14], [28, 12], [15, 23], [-15, 23], [-28, 12]]), 0x3a3440); Forme.poli(g, p([[-27, -8], [-18, -8], [-15, 17], [-24, 9]]), 0x6c6480); Forme.poli(g, p([[-29, -19], [29, -19], [31, -13], [-31, -13]]), RANNO[1]);
      });
      await G.muovi(pentola, { x: da - 26, y }, 260, 'Quad.easeOut');
      Effetti.fai('legno');
      await G.muovi(pentola, { piega: 0.95 }, 130, 'Quad.easeIn');
      versa = true;
      Effetti.fai('scotta'); Effetti.fai('soffio');
      G.metti('terra', 1300, (g, k, ms) => { const f = Math.min(1, ms / corre), l = (a - da) / 2 * f + 14, via = k > 0.85 ? (1 - k) / 0.15 : 1; RANNO.forEach((c, i) => Forme.disco(g, da + l - 8, m.terra + 6, (l + 8 - i * 9) * via, c, 26 / (l + 20))); });
      bersagli.forEach(b => {
        const fiocchi = Array.from({ length: 17 }, (_, i) => [caso(-b.a.fianco - 8, b.a.fianco + 8), caso(-b.a.piedi[1] * 0.85, 4), caso(6, 13), caso(0, 6), i % 3]);
        const dopo = (b.x - da) / (a - da) * corre;
        poi(G, S, dopo, () => {
          b.colpito(); Effetti.fai('scotta'); S.scossa(4);
          G.sprizza(b.x, b.petto.y - 14, { quanti: 14, colori: RANNO, forza: 230, verso: -90, apertura: 140, dura: 560, misura: 4, suolo: b.casa.y });
          G.metti('davanti', 900 - dopo + 200, (g, k, ms) => { for (const [dx, dy, r, f, c] of fiocchi) { const q = frena(Math.min(1, k * 4)) * (k > 0.7 ? (1 - k) / 0.3 : 1) * (0.8 + 0.25 * Math.sin(ms / 45 + f)); Forme.disco(g, b.x + dx, b.casa.y + dy, r * q + 1.5, RANNO[0], 0.9); Forme.disco(g, b.x + dx, b.casa.y + dy, r * q, RANNO[c ? 2 : 1], 0.9); } });
          bolle(G, b.x, b.petto.y, { quante: 7, tinte: RANNO.slice(1), dura: 800 });
        });
      });
      await G.muovi(pentola, { x: a - 26 }, corre, 'Linear');
      versa = false;
      G.muovi(pentola, { y: v.y - 60, piega: 0 }, 260, 'Quad.easeIn');
      await G.pausa(170);
      Effetti.fai('scioglie'); Effetti.fai('schianto');
      G.negativo(0xf8fce0, 0x2a3428, 100);
      S.scossa(9);
      for (const b of bersagli) { b.colpito(); G.sprizza(b.petto.x, b.petto.y, { quanti: 22, colori: RANNO, forza: 270, dura: 760, misura: 5, suolo: b.casa.y + 4 }); G.crepe(b.x, b.casa.y + 3, 70, { quante: 6, dura: 800, colori: [0x161c14, 0xc8dc8a] }); }
      await G.fermo(70);
      await G.pausa(110);
    },
  },
  /* Balena bianca: Nilo tira la fiocina in mare, la corda si tende e qualcosa tira più forte di lui. Poi salta fuori, e cade addosso al nemico */
  balena: {
    fondale: G => FONDALI.mare(G),
    async scena({ G, S, chi, b }) {
      const v = G.vista, da = bocca(chi), tuffo = { x: tra(chi.x, b.x, 0.45), y: v.sotto - 12 }, s = strada([[da.x, da.y], [tuffo.x, tuffo.y]]), base = Math.max(b.casa.y, chi.casa.y) + 12, onda = { gobba: 0 }, bestia = { q: -1 }, p = { ...b.petto }, lunga = Math.min(210, v.l * 0.36);
      const inizio = { x: tuffo.x - 30, y: v.sotto + lunga * 0.45 }, alto = Math.max(90, (inizio.y + p.y) / 2 - (v.y + lunga * 0.42)), dove = q => curva(inizio, { x: p.x + 6, y: p.y }, alto, q);
      await G.attacca(chi);
      Effetti.fai('freccia');
      const stato = { tesa: false };
      G.metti('davanti', 1750, (g, k, ms) => {
        const { q } = bestia, w = dove(q), d = dove(q + 0.02), a = Math.atan2(d.y - w.y, d.x - w.x);
        if (q < 0) { if (!stato.tesa) FILI.arpione(g, s, 0, s.lunga * Math.min(1, ms / 170)); else corda(g, da, tuffo, ms / 18); }
        else if (q < 1.35) { if (q < 0.9) corda(g, da, { x: w.x - Math.cos(a) * lunga * 0.1, y: w.y - Math.sin(a) * lunga * 0.1 }, ms / 18); balena(g, w.x, w.y, lunga, a); }
        distesa(g, v, x => base + 4 * Math.sin(x / 24 + ms / 130) - onda.gobba * 46 * Math.exp(-(((x - tuffo.x) / 62) ** 2)));
      });
      await G.pausa(180);
      Effetti.fai('stilla'); Effetti.fai('aggancio');
      G.sprizza(tuffo.x, base, { quanti: 14, colori: C.acqua, forza: 200, verso: -90, apertura: 70, dura: 500, misura: 4 });
      stato.tesa = true;
      // La corda lo trascina in avanti
      G.vai(chi, G.dentro(chi.x + 16), chi.y, 260);
      G.polvere(chi.x, chi.y, 22, C.acqua, { dura: 340, quanti: 6 });
      G.muovi(onda, { gobba: 1 }, 400, 'Quad.easeIn');
      for (const f of [3, 5, 7]) { S.scossa(f); await G.pausa(130); }
      Effetti.fai('ulti', { storto: 0 }); Effetti.fai('soffio');
      bestia.q = 0;
      G.muovi(onda, { gobba: 0 }, 300, 'Quad.easeOut');
      G.sprizza(tuffo.x, base - 20, { quanti: 44, colori: C.acqua, forza: 420, verso: -80, apertura: 70, dura: 900, misura: 6, sparsi: 34 });
      G.onda(tuffo.x, base, 150, [0xffffff, 0x4fc3e0], { dura: 460, spesso: 12 });
      S.scossa(9);
      await G.muovi(bestia, { q: 0.56 }, 330, 'Sine.easeOut');
      await G.muovi(bestia, { q: 1 }, 220, 'Quad.easeIn');
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xe8f4fc, 0x0e2440, 130);
      S.scossa(16);
      b.colpito();
      G.muovi(bestia, { q: 1.4 }, 330, 'Linear');
      for (const l of [-1, 1]) G.sprizza(b.x, base, { quanti: 34, colori: C.acqua, forza: 440, verso: -90 + l * 32, apertura: 50, dura: 1000, misura: 7, sparsi: 40 });
      G.colonna(b.x, b.casa.y + 6, 90, C.acqua, { dura: 420, strato: 'davanti' });
      G.onda(b.x, b.casa.y, 240, [0xffffff, 0x4fc3e0], { dura: 600, spesso: 17 });
      await G.fermo(120);
      await G.pausa(80);
    },
  },
  /* Retata: la rete vola chiusa, si apre sopra a tutti e scende. Poi Nilo tira, e si chiude come un sacco */
  retata: {
    fondale: G => FONDALI.abisso(G),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, m = centro(bersagli), l = Math.max(64, ...bersagli.map(b => Math.abs(b.x - m.x) + b.a.fianco + 20)), alta = Math.max(...bersagli.map(b => b.a.piedi[1])), da = bocca(chi), base = Math.max(...bersagli.map(b => b.casa.y)) + 8, cima = Math.max(v.y + 24, m.terra - alta - 48), r = { l: 0, su: 60, stretta: 0, scatto: 0 };
      await G.attacca(chi);
      Effetti.fai('rete');
      const dove = { x: m.x, y: cima };
      await G.metti('davanti', 210, (g, k, ms) => { const p = curva(da, dove, 34, k), R = 8 + 10 * k; corda(g, da, p); for (let i = 0; i < 6; i++) { const a = i * giro / 6 + ms / 40; Forme.lama(g, p.x, p.y, p.x + Math.cos(a) * R * 1.4, p.y + Math.sin(a) * R, 5, SPAGO); } Forme.disco(g, p.x, p.y, R * 0.7, SPAGO[0]); Forme.anello(g, p.x, p.y, R * 0.7, 3, SPAGO[1], 1); });
      Effetti.fai('soffio');
      G.metti('davanti', 1500, (g, k, ms) => {
        const X = m.x - r.scatto * 10, via = r.via || 0;
        campanaDiRete(g, X, cima - r.scatto * 8, base - r.su - via, Math.max(6, r.l), r.stretta);
        corda(g, da, { x: X, y: cima - r.scatto * 8 }, r.stretta ? ms / 16 : 0);
      });
      G.muovi(r, { l }, 200, 'Quad.easeOut');
      await G.pausa(110);
      await G.muovi(r, { su: 0 }, 180, 'Quad.easeIn');
      Effetti.fai('posa');
      S.scossa(5);
      for (const b of bersagli) b.colpito();
      G.polvere(m.x, base, l, [0x1c4a50, 0x7cc4a8], { dura: 480, quanti: 12 });
      await G.pausa(120);
      // Tre strattoni
      for (let i = 1; i <= 3; i++) {
        chi.anima('attacco');
        Effetti.fai(i < 3 ? 'legno' : 'aggancio');
        S.scossa(3 + i * 2);
        G.vai(chi, G.dentro(chi.x - 7), chi.y, 80);
        for (const b of bersagli) b.colpito();
        bolle(G, m.x, base - 20, { quante: 7, largo: l * 0.8, alto: 90, tinte: [0x7cc4a8, 0xffffff] });
        await G.muovi(r, { stretta: i / 3, scatto: i / 3 }, 105, 'Quad.easeOut');
        await G.pausa(35);
      }
      Effetti.fai('schianto'); Effetti.fai('ritardo');
      G.negativo(0xb4f0d8, 0x0c2a30, 100);
      S.scossa(11);
      for (const b of bersagli) { G.sfregio(b.petto.x, b.petto.y, 38, 110, 12, C.acqua, { dura: 320 }); G.sfregio(b.petto.x, b.petto.y, -38, 110, 12, C.acqua, { dura: 320 }); }
      const pesci = Array.from({ length: 9 }, () => [caso(-l, l), caso(-60, 60), caso(60, 110), caso(0, 6)]);
      G.metti('davanti', 760, (g, k) => { for (const [dx, vx, h, f] of pesci) { const x = m.x + dx + vx * k, y = base - 4 * h * k * (1 - k), a = f + k * 9, q = l => l.map(([u, w]) => [x + u * Math.cos(a) - w * Math.sin(a), y + u * Math.sin(a) + w * Math.cos(a)]); Forme.poli(g, q([[9, 0], [2, -5], [-5, 0], [-11, -5], [-11, 5], [-5, 0], [2, 5]]), 0xd8f0f4); Forme.disco(g, ...q([[5, -1]])[0], 1.2, 0x0c2a30); } });
      G.onda(m.x, m.terra, 190, [0xffffff, 0x7cc4a8], { dura: 500, spesso: 12 });
      await G.fermo(80);
      await G.pausa(110);
    },
  },
  /* Mare grosso: tre onde, una più alta dell'altra. Sulla terza c'è Nilo in barca, e ci finisce addosso con tutta la prua */
  mareGrosso: {
    fondale: (G, scena) => FONDALI.burrasca(G, scena.cielo = { lampo: false }),
    async scena({ G, S, chi, bersagli, cielo }) {
      const v = G.vista, m = centro(bersagli), base = m.terra + 16, onda = { x: v.x - 90, h: 0, largo: 60 }, mare = { su: 0 }, fine = G.dentro(Math.min(...bersagli.map(b => b.x - b.a.fianco)) - 26), H = Math.min(104, base - v.y - 90), barca = { si: false };
      const pelo = (x, ms) => base + 22 - mare.su * (24 + 4 * Math.sin(x / 27 + ms / 110)) - onda.h * Math.exp(-(((x - onda.x) / (x > onda.x ? onda.largo * 0.62 : onda.largo * 1.5)) ** 2));
      chi.anima('attacco');
      Effetti.fai('evoca');
      const parte = chi.x;
      G.metti('davanti', 1950, (g, k, ms) => {
        if (barca.si && chi.sprite.active) {
          const x = Math.min(fine, Math.max(parte, onda.x)), y = pelo(x, ms) - 6, a = Math.max(-0.4, Math.min(0.5, (pelo(x + 14, ms) - pelo(x - 14, ms)) / 40)), p = l => l.map(([u, w]) => [x + u * Math.cos(a) - w * Math.sin(a), y + u * Math.sin(a) + w * Math.cos(a)]);
          chi.quota = Math.max(0, chi.casa.y - y); chi.sprite.setPosition(x, y);
          Forme.poli(g, p([[-40, -13], [46, -17], [32, 13], [-30, 13]]), 0x14111c); Forme.poli(g, p([[-36, -10], [40, -13], [29, 10], [-27, 10]]), 0x9a6434); Forme.poli(g, p([[-37, -10], [41, -13], [38, -6], [-35, -4]]), 0xd8c088); Forme.poli(g, p([[-32, 2], [34, 0], [32, 4], [-30, 6]]), 0x7a4a26);
        }
        distesa(g, v, x => pelo(x, ms));
        if (onda.h > 24) { const y = pelo(onda.x, ms); Forme.falce(g, onda.x + 6, y + 15, 24, 19, -2.4, 0.7, 12, C.acqua); for (const [dx, dy, r] of [[22, 4, 6], [28, 16, 5], [8, -3, 5]]) Forme.disco(g, onda.x + dx, y + dy + Math.sin(ms / 50 + dx) * 3, r, 0xffffff); }
      });
      await G.muovi(mare, { su: 1 }, 200, 'Quad.easeOut');
      const arriva = Math.max(...bersagli.map(b => b.x)) + 60;
      for (let i = 0; i < 3; i++) {
        const ultima = i === 2, ms = [330, 330, 460][i];
        Object.assign(onda, { x: ultima ? parte : v.x + v.l * 0.2, h: 6, largo: 46 + i * 14 });
        if (ultima) { barca.si = true; if (!G.fermi) { cielo.lampo = true; poi(G, S, 80, () => { cielo.lampo = false; }); } folgora(G, chi.x + 80, v.y, chi.x + 130, base - 20, { largo: 13, dura: 220 }); }
        Effetti.fai('soffio');
        G.muovi(onda, { h: H * [0.55, 0.8, 1][i] }, ms * 0.55, 'Quad.easeOut');
        for (const b of bersagli) poi(G, S, Math.max(0, (b.x - onda.x) / (arriva - onda.x)) * ms * 0.96, () => { b.colpito(); Effetti.fai('colpo'); S.scossa(4 + i * 2); G.sprizza(b.x, b.petto.y, { quanti: 12, colori: C.acqua, forza: 260 + i * 40, verso: -60, apertura: 90, dura: 600, misura: 5 }); });
        if (ultima) chi.anima('attacco');
        await G.muovi(onda, { x: ultima ? m.x : arriva }, ms, 'Sine.easeIn');
      }
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0x9fe0f0, 0x1a1c3a, 120);
      S.scossa(15);
      G.muovi(onda, { h: 0, largo: 150 }, 260, 'Quad.easeOut');
      G.sprizza(m.x, base - 30, { quanti: 56, colori: C.acqua, forza: 400, verso: -90, apertura: 140, dura: 1000, misura: 6, sparsi: 90 });
      G.onda(m.x, m.terra, 230, [0xffffff, 0x4fc3e0], { dura: 560, spesso: 16 });
      G.muovi(mare, { su: 0 }, 420, 'Quad.easeIn');
      await G.fermo(100);
      await G.pausa(110);
    },
  },
  /* Fuochi d'artificio: cinque razzi, cinque colori, e il cielo che cambia a ogni botto. Le scintille piovono sui nemici, e ai suoi resta la miccia accesa */
  fuochiArtificio: {
    fondale: (G, scena) => FONDALI.festa(G, scena.cielo = {}),
    async scena({ G, S, chi, bersagli, cielo }) {
      const v = G.vista, m = centro(bersagli), amici = eroiIn(S), da = { x: chi.x + 18, y: chi.y - 30 }, alto = G.orizzonte - v.y, n = 5;
      chi.anima('attacco');
      Effetti.fai('fiamma');
      G.bagliore(da.x, da.y, 30, BOTTI[1], { dura: 260, punte: 6 });
      await G.pausa(110);
      for (let i = 0; i < n; i++) {
        const a = { x: v.x + v.l * [0.3, 0.72, 0.46, 0.88, 0.62][i], y: v.y + alto * [0.4, 0.3, 0.62, 0.52, 0.36][i] };
        parte(G, da, a, BOTTI[i], { ms: 250, dopo: i * 115 });
        poi(G, S, i * 115, () => Effetti.fai('freccia'));
        poi(G, S, i * 115 + 245, () => { Effetti.fai('esplode'); S.scossa(4 + i); illumina(G, S, cielo, i, a.x, a.y, 150); botto(G, a.x, a.y, alto * (0.42 + i * 0.05), BOTTI[i], { dura: 900 }); });
      }
      await G.pausa(n * 115 + 250);
      // Il gran finale cade: una pioggia d'oro sulla fila
      const pioggia = Array.from({ length: 34 }, () => [caso(-0.5, 0.5), caso(0, 0.45), BOTTI[Math.floor(caso(0, 5))], caso(-20, 20)]), largo = Math.max(120, ...bersagli.map(b => Math.abs(b.x - m.x) * 2 + 90));
      G.metti('davanti', 420, (g, k) => { for (const [u, d, t, s] of pioggia) { const q = (k - d) / 0.55; if (q <= 0 || q >= 1) continue; const y = tra(v.y + 20, m.terra, spinge(q)), x = m.x + u * largo - s * (1 - q); Forme.lama(g, x - s * 0.5, y - 34, x, y, 6, t); } });
      await G.pausa(300);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffe08a, 0x3c1c64, 120);
      S.scossa(13);
      cielo.tinta = CIELI[2]; cielo.volta = 99; cielo.x = m.x; cielo.y = m.y;
      bersagli.forEach((b, i) => { b.colpito(); botto(G, b.petto.x, b.petto.y, 74, BOTTI[i % 5], { dura: 760 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 18, colori: BOTTI.flat(), forza: 300, dura: 900, misura: 5, suolo: b.casa.y + 4, dopo: i * 30 }); });
      G.onda(m.x, m.terra, 220, [0xffffff, 0xffc84a], { dura: 540, spesso: 14 });
      await G.fermo(100);
      Effetti.fai('buff');
      for (const [i, a] of amici.entries()) { rogo(G, a.casa.x, a.casa.y - a.a.piedi[1] + 4, 26, 13, { dura: 520, dopo: i * 25 }); G.pulviscolo(a.casa.x, a.casa.y, { colori: BOTTI[i % 5], quanti: 9, alto: 60, dura: 700 }); }
      await G.pausa(200);
    },
  },
  /* Salva reale: un mortaio per salva, in fila. Sparano uno alla volta su tutti, e l'ultimo disegna una corona in cielo */
  salvaReale: {
    fondale: (G, scena) => FONDALI.festa(G, scena.cielo = {}),
    async scena({ G, S, chi, bersagli, cielo, k: { salve } }) {
      const v = G.vista, m = centro(bersagli), y = chi.casa.y + 8, passo = 22, X = i => chi.x + 34 + i * passo, molla = Array(salve).fill(-999), stato = { su: 0 };
      let ora = 0;
      chi.anima('attacco');
      Effetti.fai('catenaccio');
      G.metti('davanti', 2100, (g, k, ms) => {
        ora = ms;
        for (let i = 0; i < salve; i++) {
          const su = sale(ms, i * 30, 130), via = stato.via ? Math.max(0, 1 - (ms - stato.via) / 160) : 1, botta = Math.max(0, 1 - (ms - molla[i]) / 150), h = 36 * su * via * (1 - 0.35 * botta), x = X(i) - 5 * botta;
          if (h < 3) continue;
          Forme.poli(g, [[x - 9, y + 2], [x - 5, y - h - 2], [x + 17, y - h + 4], [x + 11, y + 2]], 0x14111c); Forme.poli(g, [[x - 7, y], [x - 3, y - h], [x + 14, y - h + 5], [x + 9, y]], BOTTI[i % 5][0]); Forme.poli(g, [[x - 6, y - h * 0.4], [x - 5, y - h * 0.62], [x + 12, y - h * 0.55], [x + 11, y - h * 0.33]], 0xffe08a);
        }
      });
      await G.pausa(230);
      const ogni = Math.min(270, 1130 / salve);
      for (let i = 0; i < salve; i++) {
        const t = BOTTI[i % 5], da = { x: X(i) + 9, y: y - 36 }, vola_ = Math.min(170, ogni - 40);
        molla[i] = ora;
        Effetti.fai('schianto'); Effetti.fai('fiamma');
        S.scossa(4 + i);
        G.bagliore(da.x, da.y, 26, C.fuoco, { dura: 180, punte: 6 });
        G.polvere(da.x, da.y, 14, [0x5a4a6a, 0x9a8cb0], { dura: 380, quanti: 5, misura: 0.8 });
        for (const b of bersagli) parte(G, da, nelPetto(b, i, salve, 12), t, { ms: vola_, alto: 34 + i * 6 });
        poi(G, S, vola_, () => { Effetti.fai('esplode'); illumina(G, S, cielo, i, m.x, m.y, 90); for (const b of bersagli) { const p = nelPetto(b, i, salve, 12); b.colpito(); botto(G, p.x, p.y, 40 + i * 5, t, { dura: 420, n: 10 }); } });
        await G.pausa(ogni);
      }
      // La corona: cinque punte di scintille sopra a tutti
      Effetti.fai('perfetta');
      const cx = m.x, cy = tra(v.y, G.orizzonte, 0.42), r = Math.min(76, v.l * 0.2), forma = [[-1, 0.5], [-1.1, -0.45], [-0.5, 0.05], [0, -0.75], [0.5, 0.05], [1.1, -0.45], [1, 0.5], [-1, 0.5]].map(([a, b]) => [cx + a * r, cy + b * r * 0.7]);
      stato.via = ora;
      cielo.volta = 99; Object.assign(cielo, { tinta: CIELI[1], x: cx, y: cy });
      G.negativo(0xffe08a, 0x3c1c64, 90);
      S.scossa(12);
      G.metti('davanti', 800, (g, k, ms) => { const s = strada(forma), fino = Math.min(1, k * 5), w = k > 0.6 ? (1 - k) / 0.4 : 1; for (let i = 0; i < 44 * fino; i++) { const p = s.dove(i / 44 * s.lunga), a = (i + Math.floor(ms / 45)) % 3; Forme.stella(g, p.x, p.y + 26 * k * k, (a ? 7 : 10) * w, BOTTI[2]); } for (const i of [1, 3, 5]) Forme.disco(g, forma[i][0], forma[i][1] - 6 + 26 * k * k, 7 * w * fino, BOTTI[0][0]); });
      G.onda(m.x, m.terra, 200, [0xffffff, 0xe0b0ff], { dura: 480, spesso: 13 });
      await G.fermo(70);
      await G.pausa(120);
    },
  },
  /* Razzo di segnalazione: uno solo, dritto in su, nel buio. Si ferma, si apre, e la sua luce scende su ognuno dei suoi */
  razzo: {
    fondale: (G, scena) => FONDALI.festa(G, scena.cielo = {}),
    async scena({ G, S, chi, bersagli, cielo }) {
      const v = G.vista, da = { x: chi.x + 18, y: chi.y - 34 }, stella = { x: tra(da.x, v.cx, 0.6), y: v.y + (G.orizzonte - v.y) * 0.3, r: 0 }, altri = bersagli.filter(b => b !== chi);
      Effetti.fai('scotta');
      G.metti('davanti', 260, (g, k, ms) => Forme.stella(g, da.x, da.y, 9 + Math.sin(ms / 20) * 4, C.fuoco, ms / 60));
      await G.pausa(240);
      chi.anima('attacco');
      Effetti.fai('freccia'); Effetti.fai('soffio');
      S.scossa(4);
      G.polvere(chi.x + 10, chi.y, 34, [0x5a4a6a, 0x9a8cb0], { dura: 620 });
      const scia = G.metti('davanti', 460, (g, k) => { const q = frena(k), a = curva(da, stella, 16, q); cordone(g, da, stella, 16, q, 9 * (1 - k * 0.5), [0x5a4a6a, 0xc8b8dc]); Forme.stella(g, a.x, a.y, 12, BOTTI[0], k * 8); });
      await scia;
      await G.pausa(150);                       // sembra spento
      Effetti.fai('esplode'); Effetti.fai('sblocca');
      cielo.tinta = CIELI[0]; cielo.x = stella.x; cielo.y = stella.y;
      G.negativo(0xff8a78, 0x240a14, 100);
      S.scossa(8);
      botto(G, stella.x, stella.y, 96, BOTTI[0], { dura: 820, n: 18 });
      G.onda(stella.x, stella.y, 170, [0xffffff, 0xff8a78], { dura: 520, spesso: 11, schiaccia: 1 });
      G.metti('davanti', 1200, (g, k, ms) => { const s = comparsa(k, 0.12, 0.8), y = stella.y + 22 * k; Forme.stella(g, stella.x, y, 48 * s + 3 * Math.sin(ms / 30), [0xe8483c, 0xffb09a, 0xffffff], ms / 700, 6); Forme.disco(g, stella.x, y, 13 * s, 0xffffff, 1); });
      await G.pausa(170);
      altri.forEach((b, i) => {
        const p = { ...b.petto };
        filo(G, stella, p, 20 + i * 6, { dura: 420, dopo: i * 45, largo: 8, tinte: C.oro });
        poi(G, S, i * 45 + 250, () => { Effetti.fai('prenota'); G.bagliore(p.x, p.y, 34, C.oro, { dura: 340, punte: 6 }); G.onda(b.casa.x, b.casa.y, 42, [0xffffff, 0xffd45a], { dura: 340, spesso: 6 }); G.pulviscolo(b.casa.x, b.casa.y, { colori: C.oro, quanti: 10, alto: 64, dura: 700 }); });
      });
      await G.pausa(altri.length * 45 + 330);
    },
  },
  /* Bucato bollente: un mastello attorno a tutti, Linda lo riempie, Cesira ci accende il fuoco sotto. Bolle, trabocca, e il vapore porta via tutto. Ai loro, un asciugamano pulito */
  bucatoBollente: {
    fondale: G => FONDALI.diviso(G, [0x1c3c54, 0x28506c, 0x326080, 0x10222e, 0xb4ecfa], [0x4a2018, 0x642e20, 0x7c3c26, 0x240e0a, 0xff8a2c]),
    async scena({ G, S, tutti: [linda, cesira], bersagli }) {
      const v = G.vista, m = centro(bersagli), amici = eroiIn(S), base = Math.max(...bersagli.map(b => b.casa.y)) + 14, l = Math.max(60, ...bersagli.map(b => Math.abs(b.x - m.x) + b.a.fianco + 16)), tino = { h: 0, acqua: 0, caldo: 0 }, da = bocca(linda), orlo = { x: m.x - l * 0.5, y: base - 40 };
      const schiuma = Array.from({ length: 26 }, (_, i) => [(i + 0.5) / 13 % 2 - 1, caso(7, 13), caso(0, 6)]);
      G.metti('davanti', 1500, (g, k, ms) => {
        if (tino.via) return;
        const bolle_ = tino.caldo ? 5 : 2;
        if (tino.acqua) schiuma.forEach(([u, r, f], i) => { const X = m.x + u * l * 0.94, Y = base - tino.h * 0.94 - tino.acqua * 6 - Math.abs(Math.sin(ms / (tino.caldo ? 60 : 160) + f)) * bolle_; Forme.disco(g, X, Y, r * tino.acqua + 1.5, 0x4c84a8, 0.9); Forme.disco(g, X, Y, r * tino.acqua, i % 3 ? 0xffffff : 0xc8e8f4, 0.9); });
        mastello(g, m.x, base, l, tino.h);
        if (tino.caldo) for (let n = 0; n < l / 8; n++) Forme.fiamma(g, m.x - l * 0.88 + n * 14.2, base + 8, (22 + 9 * Math.sin(n * 2.3)) * tino.caldo, 22, ms, n * 1.9, C.fuoco);
      });
      Effetti.fai('legno');
      await G.muovi(tino, { h: 42 }, 170, 'Back.easeOut');
      S.scossa(5);
      await G.attacca(linda);
      Effetti.fai('bucato'); Effetti.fai('soffio');
      G.metti('davanti', 380, (g, k) => { const fino = Math.min(1, k * 2.4), w = k > 0.7 ? (1 - k) / 0.3 : 1; C.acqua.forEach((c, i) => { for (let j = 0; j < 110 * fino; j++) { const p = curva(da, orlo, 58, j / 110); Forme.disco(g, p.x, p.y, 11 * w * (1 - i * 0.3), c, 1); } }); });
      poi(G, S, 160, () => { for (const b of bersagli) b.colpito(); G.sprizza(orlo.x, orlo.y, { quanti: 20, colori: C.acqua, forza: 220, verso: -90, apertura: 120, dura: 560, misura: 4 }); });
      G.muovi(tino, { acqua: 1 }, 360, 'Quad.easeOut');
      await G.pausa(300);
      cesira.anima('attacco');
      Effetti.fai('fiamma');
      G.taglio(cesira.x + 30, cesira.y - 8, m.x + l, base + 4, 15, C.fuoco, { dura: 300 });
      G.sprizza(cesira.x + 30, cesira.y - 8, { quanti: 14, colori: C.fuoco, forza: 260, verso: 0, apertura: 40, dura: 460 });
      G.muovi(tino, { caldo: 1 }, 170, 'Quad.easeOut');
      for (let i = 1; i <= 3; i++) { await G.pausa(105); Effetti.fai('scioglie'); S.scossa(2 + i * 2); bolle(G, m.x, base - 46, { quante: 7 + i * 2, largo: l, alto: 90, dura: 600 }); }
      await G.pausa(60);
      tino.via = true;
      Effetti.fai('esplode'); Effetti.fai('scotta');
      G.negativo(0xffffff, 0x1c3c54, 120);
      S.scossa(14);
      const vapore = Array.from({ length: 34 }, (_, i) => [caso(-1, 1), caso(0, 0.25), caso(16, 36), caso(60, 170), [0xffffff, 0xdcecf0, 0xb4d0d8][i % 3]]);
      G.metti('davanti', 900, (g, k) => { for (const [u, d, r, su, c] of vapore) { const q = (k - d) / 0.72; if (q > 0 && q < 1) Forme.disco(g, m.x + u * l * (1 + q * 0.4), base - 14 - su * frena(q), r * (q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8), c, 0.85); } });
      G.sprizza(m.x, base - 24, { quanti: 34, colori: [0x9a6434, 0xb8804c, 0x7c8ca4, 0x4fc3e0, 0xff8a2c], forza: 390, peso: 420, verso: -90, apertura: 170, dura: 900, misura: 7, sparsi: l * 0.6, suolo: base + 4 });
      for (const b of bersagli) { b.colpito(); G.colonna(b.x, b.casa.y + 2, 40, [0x7ab8c8, 0xdcecf0, 0xffffff], { dura: 420, strato: 'davanti' }); }
      G.onda(m.x, m.terra, 230, [0xffffff, 0x9fe0f0], { dura: 540, spesso: 15 });
      await G.fermo(90);
      Effetti.fai('cura');
      amici.forEach((a, i) => { const cima = a.casa.y - a.a.piedi[1]; G.metti('davanti', 720, (g, k, ms) => { const q = frena(Math.min(1, k / 0.4)), via = k > 0.75 ? (1 - k) / 0.25 : 1; panno(g, a.casa.x, tra(cima - 70, cima - 6, q), 32 * via, 20, Math.sin(ms / 90 + i) * 6 * (1 - q), LINO); }, i * 25); G.pulviscolo(a.casa.x, a.casa.y, { colori: [0xffffff, 0x9fe0f0], quanti: 9, alto: 60, dura: 800, segno: 'croce' }); });
      await G.pausa(210);
    },
  },
  /* Fuochi sull'acqua: Nilo aggancia una chiatta e la tira dietro ai nemici, Zeno le dà fuoco. Parte tutto insieme, e si vede due volte: in cielo e nell'acqua */
  fuochiSullAcqua: {
    fondale: G => FONDALI.mare(G),
    async scena({ G, S, tutti: [nilo, zeno], bersagli }) {
      const v = G.vista, m = centro(bersagli), amici = eroiIn(S), y = G.orizzonte + 6, chiatta = { x: v.destra + 90 }, da = bocca(nilo), n = 5, fine = m.x, canne = i => chiatta.x - 46 + i * 23;
      let accesa = 0, vuota = false;
      G.metti('terra', 2000, (g, k, ms) => {
        const X = chiatta.x, Y = y + 3 * Math.sin(ms / 170);
        for (let i = 0; i < n; i++) { const x = canne(i); g.fillStyle(0x14111c); g.fillRect(Math.round(x - 7), Math.round(Y - 40), 14, 32); g.fillStyle(BOTTI[i][0]); g.fillRect(Math.round(x - 5), Math.round(Y - 38), 10, 30); g.fillStyle(BOTTI[i][1]); g.fillRect(Math.round(x - 5), Math.round(Y - 28), 10, 5); if (!vuota) Forme.poli(g, [[x - 7, Y - 39], [x, Y - 50], [x + 7, Y - 39]], BOTTI[i][1]); if (accesa > i) Forme.stella(g, x, Y - 48, 9 + 3 * Math.sin(ms / 20 + i), C.fuoco, ms / 70); }
        Forme.poli(g, [[X - 70, Y - 11], [X + 70, Y - 11], [X + 58, Y + 9], [X - 58, Y + 9]], 0x14111c); Forme.poli(g, [[X - 66, Y - 8], [X + 66, Y - 8], [X + 56, Y + 6], [X - 56, Y + 6]], 0x9a6434); g.fillStyle(0xd8c088); g.fillRect(Math.round(X - 66), Math.round(Y - 8), 132, 4);
        g.fillStyle(0x4fc3e0); g.fillRect(Math.round(X - 84), Math.round(Y + 8), 168, 3);
      });
      await G.attacca(nilo);
      Effetti.fai('freccia');
      const s = strada([[da.x, da.y], [v.destra - 20, y - 14]]), tiro = { tesa: false };
      G.metti('davanti', 740, (g, k, ms) => { if (tiro.via) return; if (tiro.tesa) corda(g, bocca(nilo), { x: Math.min(v.destra, chiatta.x - 66), y: y - 4 }, ms / 18); else FILI.arpione(g, s, 0, s.lunga * Math.min(1, ms / 150)); });
      await G.pausa(160);
      tiro.tesa = true;
      Effetti.fai('aggancio');
      S.scossa(3);
      nilo.anima('attacco');
      G.vai(nilo, G.dentro(nilo.x - 14), nilo.y, 300);
      G.sprizza(v.destra - 40, y, { quanti: 14, colori: C.acqua, forza: 200, verso: -120, apertura: 60, dura: 560, misura: 4 });
      await G.muovi(chiatta, { x: fine }, 390, 'Cubic.easeOut');
      tiro.via = true;
      zeno.anima('attacco');
      Effetti.fai('fiamma');
      const mano_ = bocca(zeno);
      await G.metti('davanti', 190, (g, k, ms) => { const p = curva(mano_, { x: canne(0), y: y - 48 }, 40, k), q = curva(mano_, { x: canne(0), y: y - 48 }, 40, Math.max(0, k - 0.2)); Forme.lama(g, q.x, q.y, p.x, p.y, 8, C.fuoco); Forme.stella(g, p.x, p.y, 11, C.fuoco, ms / 40); });
      for (let i = 1; i <= n; i++) { accesa = i; Effetti.fai('prenota'); await G.pausa(38); }
      vuota = true; accesa = 0;
      Effetti.fai('freccia'); Effetti.fai('soffio');
      S.scossa(8);
      const alto = y - v.y, su = Array.from({ length: n }, (_, i) => ({ x: G.dentro(fine + (i - 2) * Math.min(74, v.l * 0.12)), y: v.y + alto * [0.5, 0.3, 0.42, 0.26, 0.48][i] }));
      su.forEach((a, i) => parte(G, { x: canne(i), y: y - 44 }, a, BOTTI[i], { ms: 210, dopo: i * 22 }));
      await G.pausa(270);
      Effetti.fai('esplode'); Effetti.fai('schianto');
      G.negativo(0xffe08a, 0x0e2440, 110);
      S.scossa(14);
      su.forEach((a, i) => { botto(G, a.x, a.y, 62, BOTTI[i], { dura: 900, dopo: i * 28 }); botto(G, a.x, y + 26 + i % 2 * 12, 62, [BOTTI[i][0], BOTTI[i][0], BOTTI[i][1]], { dura: 900, dopo: i * 28, schiaccia: 0.26, strato: 'terra' }); });
      bersagli.forEach((b, i) => { b.colpito(); G.polvere(b.x, b.casa.y, 34, [0x9fd0dc, 0xffffff], { dura: 640, misura: 1.2 }); botto(G, b.petto.x, b.petto.y, 44, BOTTI[(i + 2) % 5], { dura: 560, n: 10, dopo: i * 30 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 18, colori: [...BOTTI[i % 5], ...C.acqua], forza: 320, dura: 820, misura: 5, suolo: b.casa.y + 4 }); });
      G.onda(m.x, m.terra, 230, [0xffffff, 0x4fc3e0], { dura: 560, spesso: 15 });
      await G.fermo(100);
      Effetti.fai('buff');
      for (const [i, a] of amici.entries()) rogo(G, a.casa.x, a.casa.y - a.a.piedi[1] + 4, 26, 13, { dura: 460, dopo: i * 20 });
      await G.pausa(160);
    },
  },
});

/* ---------------------------------------------------------------------
   Le skill
   --------------------------------------------------------------------- */
// La fiocina di Nilo è già dentro: tira la corda, e il nemico viene in avanti. stacca: la fiocina torna indietro con un pezzo di lui
const strattone = async ({ G, S, chi, b, tinte }, stacca) => {
  const v = chi.verso, p = { ...b.petto }, s = strada([[...Object.values(bocca(chi))], [p.x, p.y]]), via = stacca ? 230 : 120, tesa = stacca ? 230 : 120;
  Effetti.fai('aggancio');
  G.metti('davanti', tesa + via, (g, k, ms) => { if (ms < tesa) { corda(g, bocca(chi), b.petto, ms / 14); Forme.stella(g, b.petto.x, b.petto.y, 8, C.acqua, ms / 90); } else if (stacca) FILI.arpione(g, s, 0, s.lunga * (1 - spinge((ms - tesa) / via))); else corda(g, bocca(chi), { x: tra(p.x, chi.x, (ms - tesa) / via), y: p.y }); });
  chi.anima('attacco');
  G.polvere(chi.x + v * 8, chi.y, 20, C.polvere, { misura: 0.7, dura: 320, quanti: 5 });
  G.vai(chi, G.dentro(chi.x - v * (stacca ? 18 : 8)), chi.y, tesa);
  await G.pausa(tesa);
  if (b.vivo) b.scarto = -v * (stacca ? 13 : 8);
  Effetti.fai(stacca ? 'strappo' : 'fendente');
  G.sprizza(p.x, p.y, { quanti: stacca ? 22 : 9, colori: tinte, forza: stacca ? 330 : 200, verso: avanti(chi) + 180, apertura: 70, dura: 540, misura: 4, suolo: b.y });
  G.taglio(p.x + v * 26, p.y - 4, p.x - v * (stacca ? 90 : 50), p.y + 2, stacca ? 17 : 9, tinte, { dura: 260 });
  S.scossa(stacca ? 6 : 2);
  if (!stacca) return;
  G.bagliore(p.x, p.y, 44, tinte, { dura: 260, punte: 6 });
  await G.fermo(60);
};
Object.assign(MOSSE, {
  // Pala calda: la pala arriva di piatto e lascia il segno, ancora rovente
  async palaCalda({ G, S, chi, b, tinte }) {
    await G.corri(chi, ...accanto(chi, b, 10), 170, [tinte[1], tinte[0]], 60);
    await G.attacca(chi);
    Effetti.fai('colpo'); Effetti.fai('brucia');
    const p = { ...b.petto };
    G.metti('davanti', 380, (g, k) => { const r = 17 * (k > 0.6 ? (1 - k) / 0.4 : 1); tinte.forEach((c, i) => Forme.disco(g, p.x, p.y, r * (1 - i * 0.24), c, 1)); for (const s of [-5, 0, 5]) Forme.lama(g, p.x + s - 3, p.y + r * 0.5, p.x + s + 3, p.y - r * 0.5, 3 * (1 - k), [0x5a1c14]); });
    G.onda(p.x, p.y, 34, tinte.slice(1), { dura: 260, schiaccia: 1, spesso: 5 });
    schizzi(G, chi, b, tinte);
    S.scossa(3);
  },
  crostaDura: tavola => MOSSE.palaCalda(tavola),
  // Crosta: una pagnotta grande come lei le si gonfia alle spalle, e le resta addosso
  async crosta({ G, S, chi }) {
    const x = chi.x, y = chi.y - 24;
    Effetti.fai('cresce');
    G.polvere(x, chi.y, 34, [0xd8c8a8, 0xfff8e8], { dura: 420, quanti: 7 });
    G.metti('terra', 760, (g, k) => pagnotta(g, x, y, 50 * comparsa(k, 0.3, 0.82) * (1 + 0.1 * Math.sin(Math.min(1, k / 0.4) * Math.PI)), k < 0.24 ? PASTA : k < 0.36 ? PANE : [0x5a2c14, 0xc4742c, 0xffe08a], 0));
    await G.pausa(290);
    Effetti.fai('regge');
    S.scossa(3);
    G.metti('davanti', 440, (g, k) => { const s = comparsa(k, 0.15, 0.6); for (const l of [-1, 1]) { Forme.falce(g, x, y + 2, 47, 33, l < 0 ? 2 : -1.2, l < 0 ? 4.3 : 1.2, 13 * s, PANE); for (const q of [-9, 5]) Forme.lama(g, x + l * 46, y + q, x + l * 36, y + q + 8, 5 * s, [0x5a2c14, 0xffe08a]); } });
    G.onda(x, chi.y, 62, [0xffffff, 0xd8923c], { dura: 340 });
    G.sprizza(x, chi.y, { quanti: 10, colori: C.fuoco, forza: 150, peso: -60, verso: -90, apertura: 130, dura: 480 });
    await G.pausa(150);
  },
  // Forno aperto: lo sportello si apre e il caldo corre per terra fino in fondo alla fila
  async forno({ G, S, chi, bersagli }) {
    const v = chi.verso, f = { x: chi.x + v * 34, y: chi.y + 4, l: 25, h: 44 }, corre = 210;
    Effetti.fai('porta');
    G.metti('davanti', 520, (g, k, ms) => { const s = comparsa(k, 0.18, 0.75), q = { ...f, l: f.l * s, h: f.h * s }; if (s < 0.2) return; volta(g, q, 0x2a1210, -1, 1, 7); volta(g, q, 0x9a5a44, -1, 1, 4); volta(g, q, 0xff8a2c); for (const n of [-1, 0, 1]) Forme.fiamma(g, q.x + n * 12, q.y, q.h * 0.8, 17, ms, n * 2, [0xc93a22, 0xffe08a]); ante(g, q, Math.max(0, 1 - ms / 160)); });
    await G.attacca(chi);
    Effetti.fai('fiamma'); Effetti.fai('soffio');
    S.scossa(4);
    for (const b of bersagli) for (let i = 0; i < 6; i++) { const q = (i + 0.3) / 6; rogo(G, tra(f.x, b.x, q), tra(f.y, b.y, q) + 4, 30 + i % 3 * 9, 24, { dopo: q * corre, dura: 360 }); }
    for (const b of bersagli) {
      const dopo = corre * 0.95;
      poi(G, S, dopo, () => { if (b.vivo) b.colpito(); Effetti.fai('brucia'); rogo(G, b.x, b.y + 4, 66, 34); G.sprizza(b.x, b.y - 10, { quanti: 8, colori: C.fuoco, forza: 170, peso: -90, apertura: 90, dura: 560 }); });
      // L'afa: tre righe che tremano sopra alla testa
      G.metti('davanti', 460, (g, k, ms) => { for (const n of [-1, 0, 1]) saetta(g, Array.from({ length: 6 }, (_, i) => [b.x + n * 12 + Math.sin(i * 1.5 + ms / 60) * 4, b.y - b.a.piedi[1] * 0.7 - i * 6 - 18 * k]), 5 * comparsa(k), [0xffb04a]); }, dopo + 60);
    }
    await G.pausa(corre + 60);
  },
  // Secchiata: tutta l'acqua in una volta
  async secchiata({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('soffio');
    const da = bocca(chi), a = { ...b.petto }, lungo = Math.hypot(a.x - da.x, a.y - da.y), ms = Math.max(130, lungo * 0.5), code = Array.from({ length: 15 }, (_, n) => [caso(-1, 1) * (4 + n * 0.5), caso(0.75, 1.1) * (14 - n * 0.8)]);
    G.metti('davanti', ms + 90, (g, k, t) => { tinte.forEach((c, i) => code.forEach(([d, r], n) => { const q = t / ms - n * 6 / lungo; if (q <= 0 || q > 1) return; const p = curva(da, a, 30, q); Forme.disco(g, p.x, p.y + d, r * (1 - i * 0.32), c, 0.9); })); });
    await G.pausa(ms);
    Effetti.fai('stilla'); Effetti.fai('colpo');
    G.sprizza(a.x, a.y, { quanti: 18, colori: tinte, forza: 240, verso: -90, apertura: 170, dura: 540, misura: 4, suolo: b.y });
    G.metti('davanti', 260, (g, k) => { for (const d of [-60, -25, 15, 50]) { const r = d * Math.PI / 180, v = chi.verso; Forme.lama(g, a.x, a.y, a.x + Math.cos(r) * v * 46 * frena(k), a.y + Math.sin(r) * 40 * frena(k), 15 * (1 - k), tinte); } });
    G.onda(b.x, b.y, 42, tinte.slice(1), { dura: 280 });
    S.scossa(2);
  },
  // Risciacquo: un'onda bassa di schiuma passa sotto a tutti, e un velo d'acqua scende su ognuno
  async risciacquo({ G, chi, bersagli, tinte }) {
    await G.attacca(chi);
    Effetti.fai('bucato');
    G.onda(chi.x, chi.y, 200, tinte.slice(1), { dura: 460, spesso: 11, strato: 'terra' });
    bersagli.forEach((b, i) => {
      const cima = b.casa.y - b.a.piedi[1] - 20;
      G.metti('davanti', 460, (g, k) => { const giu = frena(Math.min(1, k / 0.4)), via = k > 0.45 ? spinge((k - 0.45) / 0.55) : 0, y0 = tra(cima, b.casa.y, via), y1 = tra(cima, b.casa.y + 3, giu); for (const [dx, l, c] of [[-15, 5, tinte[0]], [-7, 4, tinte[1]], [1, 6, tinte[2]], [9, 4, tinte[1]], [16, 5, tinte[0]]]) { g.fillStyle(c); g.fillRect(Math.round(b.x + dx - l / 2), Math.round(y0), l, Math.max(0, Math.round(y1 - y0 - Math.abs(dx) / 3))); } }, i * 40);
      bolle(G, b.x, b.casa.y - 4, { quante: 7, dura: 700, dopo: 90 + i * 40 });
      G.bagliore(b.x + 14, b.casa.y - 38, 15, C.ghiaccio, { dura: 300, dopo: 260 + i * 40 });
    });
    await G.pausa(bersagli.length * 40 + 180);
    Effetti.fai('cura');
  },
  // Ammollo: un mastello di schiuma attorno a chi ne ha bisogno
  async ammollo({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('bucato');
    const fiocchi = Array.from({ length: 9 }, (_, i) => [i / 8 * 2 - 1, caso(6, 10), caso(0, 6)]), y = b.casa.y + 6;
    G.metti('davanti', 760, (g, k, ms) => { const s = comparsa(k, 0.2, 0.82), h = 23 * s; if (s < 0.1) return; for (const [u, r, f] of fiocchi) { const Y = y - h - 3 - Math.abs(Math.sin(ms / 140 + f)) * 4; Forme.disco(g, b.x + u * 27, Y, r * s + 1, tinte[1], 0.9); Forme.disco(g, b.x + u * 27, Y, r * s, 0xffffff, 0.9); } mastello(g, b.x, y, 31, h); });
    G.sprizza(b.x, y - 20, { quanti: 12, colori: tinte, forza: 170, verso: -90, apertura: 110, dura: 480, misura: 4, dopo: 70 });
    bolle(G, b.x, y - 22, { quante: 10, largo: 28, dura: 900, dopo: 100 });
    S.scossa(2);
    await G.pausa(260);
    Effetti.fai('cura');
    G.pulviscolo(b.x, b.casa.y, { colori: [0xffffff, 0x9fe0f0], quanti: 9, alto: 62, dura: 700, segno: 'croce' });
  },
  // Fiocina: un affondo solo, con tre punte
  async fiocina({ G, S, chi, b, tinte }) {
    const v = chi.verso;
    await G.corri(chi, ...accanto(chi, b, 12), 170, [tinte[1], tinte[0]], 60);
    await G.attacca(chi);
    Effetti.fai('fendente'); Effetti.fai('stilla');
    const p = { ...b.petto };
    for (const [dy, l] of [[-9, 46], [0, 66], [9, 46]]) G.taglio(p.x - v * 44, p.y + dy, p.x + v * l, p.y + dy * 0.6, dy ? 7 : 11, tinte, { dura: 230 });
    schizzi(G, chi, b, tinte);
    S.scossa(2);
  },
  // All'amo: la fiocina con la corda parte, entra, e la corda si tende
  async allAmo({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('freccia');
    const da = bocca(chi), p = { ...b.petto }, s = strada([[da.x, da.y], [p.x, p.y]]), ms = Math.max(120, Math.min(210, s.lunga * 0.6));
    G.metti('davanti', ms + 330, (g, k, t) => { if (t < ms) return FILI.arpione(g, s, 0, s.lunga * t / ms); const q = (t - ms) / 330; if (q < 0.75) corda(g, bocca(chi), b.petto, t / 14); Forme.anello(g, b.petto.x, b.petto.y, 15 * (1 - q) + 4, 4, SPAGO[1], 1); });
    await G.pausa(ms);
    Effetti.fai('aggancio');
    if (b.vivo) b.colpito();
    G.bagliore(p.x, p.y, 36, tinte, { dura: 260, punte: 6 });
    G.onda(b.x, b.y, 46, [SPAGO[1], SPAGO[0]], { dura: 320 });
    schizzi(G, chi, b, tinte, true);
    S.scossa(4);
    await G.fermo(50);
    if (b.vivo) b.scarto = -chi.verso * 9;
    G.vai(chi, G.dentro(chi.x - chi.verso * 8), chi.y, 120);
    await G.pausa(130);
  },
  strappo: tavola => strattone(tavola, true),
  corda: tavola => strattone(tavola, false),
  // Petardo: rimbalza una volta, poi tre botti di fila
  async petardo({ G, S, chi, b }) {
    await G.attacca(chi);
    Effetti.fai('freccia');
    const da = bocca(chi), a = { x: b.x - chi.verso * 8, y: b.petto.y + 4 }, ms = 230;
    await G.metti('davanti', ms, (g, k, t) => { const p = curva(da, a, 42, k), r = t / 45, c = Math.cos(r), d = Math.sin(r), q = l => l.map(([u, w]) => [p.x + u * c - w * d, p.y + u * d + w * c]); Forme.poli(g, q([[-9, -5], [9, -5], [9, 5], [-9, 5]]), 0x14111c); Forme.poli(g, q([[-7, -3], [7, -3], [7, 3], [-7, 3]]), 0xe8483c); Forme.poli(g, q([[-2, -3], [2, -3], [2, 3], [-2, 3]]), 0xffe08a); Forme.stella(g, ...q([[12, 0]])[0], 8, C.fuoco, r); });
    [[0, 0, 40], [-15, -14, 28], [14, -20, 30]].forEach(([dx, dy, r], i) => poi(G, S, i * 60 + 1, () => { Effetti.fai('colpo'); S.scossa(3); botto(G, a.x + dx, a.y + dy, r, BOTTI[[2, 0, 1][i]], { dura: 380, n: 9 }); }));
    G.sprizza(a.x, a.y, { quanti: 9, colori: C.fuoco, forza: 210, dura: 460, suolo: b.y });
    await G.pausa(70);
  },
  // Miccia lunga: la miccia è già per terra, la fiammella corre fino all'alleato e lo accende
  async micciaLunga({ G, S, chi, b, tinte }) {
    const a = { x: b.casa.x, y: b.casa.y + 2 }, da = { x: chi.x + 10, y: chi.y + 2 }, ms = 300;
    chi.anima('attacco');
    Effetti.fai('scotta');
    G.metti('davanti', ms + 120, (g, k, t) => { const q = Math.max(0, Math.min(1, (t - 120) / ms)); cordone(g, a, da, -9, Math.max(0.02, 1 - q), 6, [0x5a4632, 0xf0e0c0]); if (t > 120) { const p = curva(a, da, -9, 1 - q); Forme.stella(g, p.x, p.y, 13 + 3 * Math.sin(t / 15), C.fuoco, t / 50); } });
    for (let i = 0; i < 4; i++) { const p = curva(a, da, -9, 1 - (i + 0.5) / 4); G.sprizza(p.x, p.y, { quanti: 5, colori: C.fuoco, forza: 110, verso: -90, apertura: 120, dura: 320, dopo: 120 + ms * (i + 0.5) / 4 }); }
    await G.pausa(120 + ms);
    Effetti.fai('fiamma'); Effetti.fai('buff');
    S.scossa(2);
    lampo(S, b, 'calda', true, 520);
    for (const [dx, h] of [[-15, 40], [15, 40], [0, 68]]) rogo(G, a.x + dx, a.y + 3, h, 24, { dura: 460 });
    G.onda(a.x, a.y, 52, [0xffffff, tinte[1]], { dura: 340 });
    G.pulviscolo(a.x, a.y, { colori: BOTTI[2], quanti: 12, alto: 70, dura: 760 });
    await G.pausa(120);
  },
  // Girandola: vola in mezzo alla fila e gira, spruzzando colori addosso a tutti
  async girandola({ G, S, chi, bersagli }) {
    await G.attacca(chi);
    Effetti.fai('giro');
    const da = bocca(chi), m = centro(bersagli), c = { x: m.x, y: m.y - 16 }, vola_ = 180, gira = 330, lontano = Math.max(60, ...bersagli.map(b => Math.hypot(b.petto.x - c.x, b.petto.y - c.y) + 26));
    G.metti('davanti', vola_ + gira + 110, (g, k, t) => {
      const p = curva(da, c, 26, Math.min(1, t / vola_)), a = t / 48, q = (t - vola_) / gira, s = q > 1 ? Math.max(0, 1 - (q - 1) * gira / 110) : 1;
      if (q > 0) for (let i = 0; i < 4; i++) for (let n = 1; n < 22; n++) { const r = n / 22 * lontano * Math.min(1, q * 3), z = a + i * giro / 4 - n * 0.14; Forme.disco(g, p.x + Math.cos(z) * r, p.y + Math.sin(z) * r * 0.62, (6 - n * 0.16) * s, BOTTI[i][n % 3 ? 0 : 1], 1); }
      for (let i = 0; i < 4; i++) { const z = a + i * giro / 4, u = w => [p.x + Math.cos(z + w) * 19 * s, p.y + Math.sin(z + w) * 19 * s]; Forme.poli(g, [[p.x, p.y], u(0), u(0.75)], BOTTI[i][0]); Forme.poli(g, [[p.x, p.y], u(0), u(0.3)], BOTTI[i][1]); }
      Forme.disco(g, p.x, p.y, 4 * s, 0xffffff, 1);
    });
    await G.pausa(vola_ + 60);
    for (const [i, b] of bersagli.entries()) { Effetti.fai('colpo'); if (b.vivo) b.colpito(); S.scossa(2); G.sprizza(b.petto.x, b.petto.y, { quanti: 9, colori: BOTTI.flat(), forza: 210, dura: 480, suolo: b.y }); G.bagliore(b.petto.x, b.petto.y, 26, BOTTI[i % 5], { dura: 240, punte: 6 }); await G.pausa(Math.min(55, 200 / bersagli.length)); }
    await G.pausa(60);
  },
});
