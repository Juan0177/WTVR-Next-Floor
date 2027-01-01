// Le Fondamenta di Ribalta: chi sta sotto a tutto, e le stanze in cui lo si trova. Lo chiama disegna.js, in fondo: da solo non disegna niente.
// Oltre alle quattro righe di tutti, chi tiene su il soffitto ne ha una quinta, "regge": braccia in alto e un pezzo di volta sulle mani.
module.exports = kit => {
  const { Tela, salva, dado, NERO } = kit, RAD = Math.PI / 180, { cos, sin, round } = Math;
  const foglio = (nome, l, a, righe) => { const t = new Tela(l * 6, a * righe.length); righe.forEach((r, j) => r.forEach((q, i) => t.incolla(q, i * l, j * a))); salva('ribalta-' + nome, t); };
  // Poggia un disegno a terra dopo averlo ruotato. terra: l'ultima riga che può toccare
  const posato = (t, terra, dx = 0) => { const r = new Tela(t.l, t.a), basso = Math.floor(t.px.findLastIndex(c => c) / t.l); r.incolla(t, dx, terra - basso); return r; };
  // Una curva morbida che passa da tutti i punti, un punto ogni pixel circa
  const curva = punti => {
    const p = [punti[0], ...punti, punti.at(-1)], fuori = [];
    for (let i = 1; i < p.length - 2; i++) for (let k = 0, n = Math.max(2, Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]))); k < n; k++) {
      const t = k / n, f = j => 0.5 * (2 * p[i][j] + (p[i + 1][j] - p[i - 1][j]) * t + (2 * p[i - 1][j] - 5 * p[i][j] + 4 * p[i + 1][j] - p[i + 2][j]) * t * t + (3 * p[i][j] - p[i - 1][j] - 3 * p[i + 1][j] + p[i + 2][j]) * t ** 3);
      fuori.push([f(0), f(1)]);
    }
    return [...fuori, punti.at(-1)];
  };
  // Riempie una forma di mattoni che si muovono insieme a lei. toni: [colore, luce]; ox e oy: da dove si contano le file
  const mura = (t, forma, toni, giunto, { alto = 6, largo = 12, ox = 0, oy = 0, seme = 1, contorno = NERO } = {}) => t.pezzo(contorno, q => {
    const m = new Tela(q.l, q.a); forma(m);
    m.px.forEach((c, i) => {
      if (!c) return;
      const x = i % m.l - round(ox) + 600, y = Math.floor(i / m.l) - round(oy) + 600, r = Math.floor(y / alto), X = x + (r % 2) * (largo >> 1), k = Math.floor(X / largo), [tono, luce] = toni[dado(k * 7 + seme, r) % toni.length];
      q.px[i] = y % alto === 0 || X % largo === 0 ? giunto : y % alto === 1 ? luce : tono;
    });
  });
  const LEGNO = ['#8a5c3a', '#5a3826', '#b98652', '#6e4830'], FERRO = ['#767d92', '#444a60', '#b4bace'], COTTO = [['#96584a', '#b47260'], ['#874c42', '#a46456'], ['#a06450', '#bc7e66']], MALTA = '#4a3434';
  const PIETRA = [['#a49c8c', '#c4bcaa'], ['#968e80', '#b6ae9e'], ['#b0a896', '#d0c8b4']];
  // Un pezzo di volta che pesa su due mani: la lastra, i mattoni spezzati sopra e la polvere che scende. trema: 0 o 1; cade: quanti sassolini
  const volta = (t, x, y, l, { trema = 0, cade = 0, alta = 9 } = {}) => {
    const a = x - l / 2, b = x + l / 2, Y = y - trema;
    mura(t, q => q.poligono([[a + 5, Y - alta], [a + 9, Y - alta - 6], [a + l * 0.3, Y - alta - 4], [a + l * 0.45, Y - alta - 9], [a + l * 0.66, Y - alta - 5], [b - 8, Y - alta - 8], [b - 4, Y - alta]], '#ffffff'), COTTO, MALTA, { alto: 5, largo: 10, ox: a, oy: Y, seme: 4 });
    t.pezzo(NERO, q => { q.poligono([[a, Y - alta], [b, Y - alta], [b - 3, Y], [a + 3, Y]], '#8c8474'); q.rett(a + 1, Y - alta, l - 1, 2, '#b8b09c'); q.rett(a + 3, Y - 2, l - 5, 2, '#5c564e'); });
    for (const k of [0.22, 0.55, 0.81]) { t.linea(a + l * k, Y - alta + 2, a + l * k + 3, Y - 4, '#4a443e'); t.linea(a + l * k + 3, Y - 4, a + l * k + 1, Y - 2, '#4a443e'); }
    for (const [k, giu, m] of [[0.12, 9, 2], [0.9, 15, 3], [0.06, 24, 2], [0.95, 31, 2], [0.2, 4, 1]].slice(0, cade)) t.pezzo(NERO, q => q.rett(a + l * k, Y + giu, m, m, '#b8b09c'));
  };
  const occhio = (t, x, y, l, a, chiuso, [c, luce] = ['#ffb347', '#fff0b0']) => { if (chiuso) return t.rett(x, y + (a >> 1), l, 1, NERO); t.rett(x - 1, y - 1, l + 2, a + 2, NERO); t.rett(x, y, l, a, c); t.rett(x + (l >> 1), y, Math.max(1, l >> 1), Math.max(1, a >> 1), luce); };

  /* --- Il puntello: un palo con il martinetto per piede. È lì da così tanto che ha imparato a muoversi ---------------------- */
  const puntello = ({ piega = 0, x = 0, giu = 0, su = false, mani = [[-20, -40], [22, -38]], trema = 0, cade = 0, chiusi, rotto }) => {
    const L = 108, A = 100, t = new Tela(L, A), corpo = new Tela(L, A), cx = 46 + x, T = 93, H = su ? 58 : 62 - giu, cima = T - 10 - H;
    const braccio = (q, da, a, dietro) => { const [u, v] = a, g = [(da[0] + u) / 2 + (u < da[0] ? -3 : 3), (da[1] + v) / 2 + (su ? 3 : 5)]; q.pezzo(NERO, z => { z.linea(...da, ...g, dietro ? LEGNO[1] : LEGNO[0], 6); z.linea(...g, u, v, dietro ? LEGNO[1] : LEGNO[0], 5); if (!dietro) z.linea(da[0], da[1] - 2, g[0], g[1] - 2, LEGNO[2]); }); q.pezzo(NERO, z => z.ellisse(...g, 2.6, 2.6, FERRO[0])); q.pezzo(NERO, z => { z.rett(u - 4, v - 3, 8, 7, FERRO[dietro ? 1 : 0]); z.rett(u - 4, v - 3, 8, 2, FERRO[dietro ? 0 : 2]); }); };
    const [s, d] = su ? [[-22, 10 - H], [22, 10 - H]].map(([u, v]) => [cx + u, T - 12 + v - 7]) : mani.map(([u, v]) => [cx + u, T - 10 + v]);
    braccio(corpo, [cx - 5, cima + 30], s, true);
    corpo.pezzo(NERO, q => { q.rett(cx - 9, cima, 19, H, LEGNO[0]); q.rett(cx - 9, cima, 5, H, LEGNO[1]); q.rett(cx + 7, cima, 3, H, LEGNO[2]); });
    for (const [u, v, h] of [[-3, 6, 12], [4, 32, 17], [-1, 46, 11], [2, 3, 6]]) corpo.rett(cx + u, cima + v, 1, Math.min(h, H - v), LEGNO[3]);
    for (const [v, o] of [[24, 0], [H - 9, 0]]) { corpo.pezzo(NERO, q => { q.rett(cx - 11, cima + v, 23, 5, FERRO[0]); q.rett(cx - 11, cima + v, 23, 1, FERRO[2]); q.rett(cx - 11, cima + v, 5, 5, FERRO[1]); }); corpo.rett(cx + 1, cima + v + 2, 2, 2, NERO); }
    { // la faccia: due nodi del legno e una fenditura
      const y = cima + 11; occhio(corpo, cx - 2, y, 4, 4, chiusi); occhio(corpo, cx + 5, y, 4, 4, chiusi);
      corpo.linea(cx - 3, y - 4, cx + 2, y - 2, LEGNO[1], 2); corpo.linea(cx + 9, y - 4, cx + 6, y - 2, LEGNO[1], 2);
      if (su) { corpo.rett(cx - 1, y + 7, 9, 3, NERO); for (const u of [0, 3, 6]) corpo.rett(cx + u, y + 7, 2, 2, '#e8d8b4'); } else corpo.linea(cx - 1, y + 9, cx + 8, y + 8, NERO, 2);
    }
    if (!su) corpo.pezzo(NERO, q => { q.rett(cx - 14, cima - 6, 29, 6, FERRO[0]); q.rett(cx - 14, cima - 6, 29, 2, FERRO[2]); q.rett(cx - 14, cima - 6, 6, 6, FERRO[1]); });
    else { corpo.pezzo(NERO, q => { q.rett(cx - 14, cima - 4, 29, 4, FERRO[0]); q.rett(cx - 14, cima - 4, 29, 1, FERRO[2]); }); }
    braccio(corpo, [cx + 5, cima + 31], d, false);
    if (su) volta(corpo, cx, cima - 5, 66, { trema, cade });
    // il piede: la vite e la piastra
    const piede = q => { q.pezzo(NERO, z => { z.rett(cx - 4, T - 12, 9, 8, FERRO[2]); for (let v = -11; v < -4; v += 2) z.rett(cx - 4, T + v, 9, 1, FERRO[1]); }); q.pezzo(NERO, z => { z.poligono([[cx - 9, T - 5], [cx + 10, T - 5], [cx + 17, T], [cx - 16, T]], FERRO[0]); z.rett(cx - 9, T - 5, 19, 1, FERRO[2]); z.rett(cx - 16, T - 1, 33, 2, FERRO[1]); }); };
    if (rotto) {                              // spezzato a metà, per terra
      const pezzo = new Tela(L, A); pezzo.incolla(corpo, 0, 0); for (let y = cima + 36; y < A; y++) for (let u = 0; u < L; u++) pezzo.px[y * L + u] = null;
      t.incolla(posato(pezzo.ruotata(rotto, cx, cima + 30), T + 1, rotto > 80 ? 10 : 4)); piede(t);
      t.pezzo(NERO, q => { q.poligono([[cx - 9, T - 11], [cx - 9, T - 19], [cx - 4, T - 15], [cx - 1, T - 23], [cx + 3, T - 16], [cx + 9, T - 20], [cx + 9, T - 11]], LEGNO[0]); q.poligono([[cx - 9, T - 11], [cx - 9, T - 19], [cx - 5, T - 16], [cx - 5, T - 11]], LEGNO[1]); });
      return t;
    }
    piede(corpo); t.incolla(piega ? corpo.ruotata(piega, cx, T - 2) : corpo); return t;
  };
  foglio('puntello', 108, 100, [
    [{}, { giu: 1, mani: [[-21, -39], [22, -37]] }, { giu: 2, mani: [[-21, -37], [23, -35]] }, { giu: 1, mani: [[-20, -38], [23, -37]] }].map(puntello),
    [{ piega: -8, mani: [[-22, -46], [16, -50]] }, { piega: -17, x: -2, mani: [[-20, -54], [12, -60]] }, { piega: 12, x: 2, mani: [[-14, -52], [24, -48]] }, { piega: 30, x: 3, mani: [[-16, -46], [25, -36]] }, { piega: 27, x: 3, mani: [[-16, -44], [25, -34]] }, { piega: 10, x: 1, mani: [[-19, -42], [23, -37]] }].map(puntello),
    [{ piega: -12, x: -2, chiusi: true, mani: [[-23, -50], [15, -52]] }, { piega: -5, x: -1, chiusi: true }].map(puntello),
    [{ piega: -10, chiusi: true }, { piega: -18, chiusi: true, mani: [[-22, -52], [20, -52]] }, { chiusi: true, rotto: 35 }, { chiusi: true, rotto: 70 }, { chiusi: true, rotto: 90 }, { chiusi: true, rotto: 90 }].map(puntello),
    [{ su: true }, { su: true, trema: 1, cade: 2 }, { su: true, cade: 3 }, { su: true, trema: 1, cade: 5 }].map(puntello)]);

  /* --- La radice: un nodo di radici che ha trovato la casa prima di trovare l'acqua ----------------------------------------- */
  const radice = ({ x = 0, giu = 0, sferza = [[24, 4], [34, -14], [28, -33]], dietro = [[-16, -10], [-28, -22], [-22, -38]], chiusi, secca = 0, stringe, apre = 0 }) => {
    const L = 96, A = 84, t = new Tela(L, A), cx = 44 + x, T = 77, cy = T - 26 + giu, C = secca > 1 ? '#6a6048' : '#7c6a44', O = secca > 1 ? '#443c30' : '#4c4030', S = secca > 1 ? '#8a7e60' : '#a8945c', V = '#6f8a44';
    const ramo = (punti, grosso, c = C, luce = S) => { const k = curva(punti), n = k.length; t.pezzo(NERO, q => { k.forEach(([u, v], i) => { const r = Math.max(0.8, grosso * (1 - i / n * 0.8)); q.ellisse(u, v, r, r, c); }); k.forEach(([u, v], i) => { const r = Math.max(0.8, grosso * (1 - i / n * 0.8)); if (r > 1.4 && i % 7 < 5) q.punto(u, v - r + 1, luce); }); }); };
    const da = (l, o = [cx, cy]) => l.map(([u, v]) => [o[0] + u, o[1] + v]);
    if (secca < 3) {
      ramo(da([[-6, 0], ...dietro]), 5, O, C);
      for (const p of [[[-10, 8], [-22, 14], [-36, T - cy]], [[-4, 10], [-14, 20], [-22, T - cy]], [[8, 10], [16, 18], [24, T - cy]], [[12, 6], [26, 14], [38, T - cy]], [[1, 12], [2, 20], [4, T - cy]]]) ramo(da(p), 5);
    } else for (const p of [[[0, 14], [-20, 20], [-36, T - cy]], [[0, 14], [20, 20], [38, T - cy - 1]], [[-4, 16], [-14, 14], [-26, 22]], [[6, 12], [18, 12], [30, 21]]]) ramo(da(p), 4, O, C);
    if (secca < 3) ramo(da([[9, 9], ...sferza]), 5.5);
    const k = secca > 2 ? 0.55 : 1, y = cy + (secca > 2 ? 13 : 0);
    t.pezzo(NERO, q => { q.ellisse(cx, y, 17, 15 * k, O); q.ellisse(cx + 2, y - 1, 15, 13.5 * k, C); });
    for (const [a, b, r] of [[200, 330, 13], [190, 300, 9.5], [30, 120, 12.5], [150, 190, 13]]) for (let g = a; g < b; g += 3) { const u = cx + 1 + cos(g * RAD) * r * 1.1, v = y + sin(g * RAD) * r * k; t.rett(u, v, 2, 1, O); t.punto(u, v - 1, S); }      // i fili che si avvolgono
    if (secca < 3) { // un buco tra le radici, e dentro qualcosa che guarda
      t.pezzo(NERO, q => q.ellisse(cx + 5, y - 1, 7 + apre, chiusi ? 2 : 6, '#1c1714'));
      if (!chiusi) { t.ellisse(cx + 6, y - 1, 3.4, 3.8, '#b8e06a'); t.ellisse(cx + 7, y - 1, 1.2, 2.8, NERO); t.punto(cx + 5, y - 3, '#ffffff'); }
      if (apre) for (const [u, v] of [[-4, -4], [1, -6], [6, -4], [-4, 3], [1, 5], [6, 3]]) t.linea(cx + 5 + u, y - 1 + v, cx + 5 + u * 0.5, y - 1 + v * 0.45, S);
    }
    if (secca < 2) for (const [u, v] of [[-12, -11], [-3, -15], [11, -12]]) t.pezzo(NERO, q => { q.poligono([[cx + u, y + v], [cx + u - 4, y + v - 6], [cx + u + 1, y + v - 9], [cx + u + 3, y + v - 3]], V); q.linea(cx + u, y + v, cx + u - 1, y + v - 6, '#a4c468'); });
        if (stringe) { const [u, v] = [cx + sferza.at(-1)[0], cy + sferza.at(-1)[1]]; for (const [a, b] of [[4, -6], [7, 0], [3, 6]]) t.linea(u + a, v + b, u + a + 5, v + b * 1.6, '#f4ecd0', 2); }
    return t;
  };
  foglio('radice', 96, 84, [
    [{}, { giu: 1, sferza: [[24, 4], [35, -12], [30, -31]] }, { giu: 2, sferza: [[24, 5], [36, -10], [33, -29]], dietro: [[-16, -9], [-29, -20], [-25, -35]] }, { giu: 1, sferza: [[24, 4], [35, -12], [31, -32]] }].map(radice),
    [{ x: -3, sferza: [[24, 2], [24, -20], [8, -36]] }, { x: -6, giu: 2, apre: 1, sferza: [[24, 0], [18, -26], [-6, -36]] }, { x: 2, apre: 2, sferza: [[24, 0], [34, -20], [44, -30]] }, { x: 6, giu: 1, apre: 2, stringe: true, sferza: [[24, -2], [36, 0], [41, 12]] }, { x: 6, giu: 1, apre: 1, sferza: [[24, 0], [34, 5], [37, 17]] }, { x: 2, sferza: [[24, 4], [35, -4], [36, -20]] }].map(radice),
    [{ x: -5, giu: 1, chiusi: true, sferza: [[24, 2], [26, -20], [12, -35]] }, { x: -2, chiusi: true }].map(radice),
    [{ x: -4, chiusi: true, sferza: [[24, 2], [26, -20], [12, -35]] }, { giu: 4, chiusi: true, secca: 1, sferza: [[20, 2], [30, -2], [34, -10]], dietro: [[-16, 0], [-28, -4], [-32, -12]] }, { giu: 9, chiusi: true, secca: 2, sferza: [[20, 6], [30, 10], [38, 14]], dietro: [[-16, 6], [-28, 8], [-36, 13]] }, { secca: 3, giu: 8, chiusi: true }, { secca: 3, giu: 9, chiusi: true }, { secca: 3, giu: 9, chiusi: true }].map(radice)]);

  /* --- Il muratore murato: si è chiuso dentro da solo, un mattone alla volta. Gli è rimasto fuori un braccio ----------------- */
  const muratore = ({ x = 0, giu = 0, mano = [24, -32], punta = -20, testa = [0, 0], chiusi, resta = 1, calce, piega = 0 }) => {
    const L = 96, A = 92, t = new Tela(L, A), q0 = new Tela(L, A), cx = 42 + x, T = 85, a = cx - 24, P = '#c8bca8', PO = '#8c8274', G = '#6e7488', GO = '#4a4f62';
    const alto = 34 * resta;
    if (resta < 0.5) {                        // il muro è venuto giù: restano i mattoni, e il cappello di carta
      for (const [u, v, l, h, c] of [[-26, 7, 14, 7, 0], [-10, 7, 13, 7, 1], [6, 7, 14, 7, 2], [20, 6, 12, 6, 0], [-18, 14, 13, 7, 2], [-2, 14, 14, 7, 0], [13, 13, 12, 6, 1], [-8, 21, 12, 7, 1]]) q0.pezzo(NERO, q => { q.rett(cx + u, T - v, l, h, COTTO[c][0]); q.rett(cx + u, T - v, l, 2, COTTO[c][1]); });
      q0.pezzo(NERO, q => { q.poligono([[cx - 4, T - 21], [cx + 1, T - 30], [cx + 14, T - 29], [cx + 17, T - 20]], '#e8e0cc'); q.poligono([[cx - 6, T - 20], [cx + 19, T - 19], [cx + 17, T - 24], [cx - 4, T - 25]], '#c8c0ac'); });
      q0.pezzo(NERO, q => q.linea(cx + 26, T - 2, cx + 36, T - 1, '#b4bace', 3)); return q0;
    }
    // il muro alle spalle, a denti
    mura(q0, q => { q.rett(a, T - 46 - giu * 0, 40, 46, '#ffffff'); q.rett(a + 5, T - 58, 24, 13, '#ffffff'); q.rett(a - 5, T - 30, 50, 30, '#ffffff'); }, COTTO.map(([c]) => [c === COTTO[0][0] ? '#7a463e' : '#70403a', c]), '#3a2a2c', { alto: 6, largo: 12, ox: a, oy: T });
    // il busto, la testa
    const sx = cx + 1 + testa[0] * 0.5, sy = T - 42 + giu;
    q0.pezzo(NERO, q => { q.poligono([[sx - 13, sy], [sx + 10, sy - 1], [sx + 13, sy + 6], [sx + 11, T - 18], [sx - 13, T - 18]], G); q.poligono([[sx - 13, sy], [sx - 7, sy], [sx - 7, T - 18], [sx - 13, T - 18]], GO); q.linea(sx + 9, sy + 2, sx + 10, sy + 16, '#949ab0', 2); });
    q0.pezzo(NERO, q => { q.linea(sx - 5, sy, sx - 4, sy + 20, '#8a5c3a', 3); q.linea(sx + 5, sy, sx + 5, sy + 20, '#8a5c3a', 3); });
    for (const [u, v, l] of [[-10, 9, 4], [-1, 5, 3], [0, 14, 4], [8, 12, 3]]) q0.rett(sx + u, sy + v, l, 2, '#d8d4c8');                    // schizzi di calce
    const hx = sx + 2 + testa[0], hy = sy - 11 + testa[1];
    q0.pezzo(NERO, q => { q.rett(hx - 4, hy + 6, 7, 7, PO); });
    q0.pezzo(NERO, q => { q.ellisse(hx, hy, 9, 9.5, P); q.poligono([[hx - 9, hy - 2], [hx - 4, hy - 8], [hx - 4, hy + 8], [hx - 7, hy + 6]], PO); });
    occhio(q0, hx + 1, hy - 2, 3, 3, chiusi, ['#e8f0f4', '#ffffff']); occhio(q0, hx + 6, hy - 2, 2, 3, chiusi, ['#e8f0f4', '#ffffff']);
    q0.pezzo(NERO, q => { q.poligono([[hx - 2, hy + 3], [hx + 9, hy + 2], [hx + 11, hy + 6], [hx + 5, hy + 5], [hx - 3, hy + 8]], '#d8d4c8'); });     // i baffi sono calce secca
    q0.pezzo(NERO, q => { q.poligono([[hx - 10, hy - 6], [hx - 5, hy - 17], [hx + 7, hy - 17], [hx + 11, hy - 7]], '#efe8d6'); q.poligono([[hx - 12, hy - 5], [hx - 10, hy - 11], [hx + 10, hy - 12], [hx + 13, hy - 6]], '#cfc7b2'); });      // il cappello di giornale
    for (const [u, v, l] of [[-7, -9, 6], [1, -9, 8], [-3, -14, 7]]) q0.rett(hx + u, hy + v, l, 1, '#8a8478');
    // il muro davanti, che gli arriva al petto: ha i denti dove manca l'ultimo mattone
    mura(q0, q => { q.rett(a - 7, T - alto + 8, 56, alto - 8, '#ffffff'); q.rett(a - 7, T - alto - 4, 16, 12, '#ffffff'); q.rett(a + 36, T - alto + 2, 13, 6, '#ffffff'); }, COTTO, MALTA, { alto: 6, largo: 12, ox: a - 7, oy: T, seme: 3 });
    for (const [u, v] of [[6, 10], [24, 16], [38, 7], [14, 22]]) if (v < alto - 6) { q0.rett(a + u, T - v, 5, 2, '#d8d4c8'); q0.rett(a + u + 2, T - v + 2, 1, 3, '#d8d4c8'); }
    if (resta < 1) for (const [u, v] of [[-30, 6], [30, 5]]) q0.pezzo(NERO, q => { q.rett(cx + u, T - v, 11, v, COTTO[1][0]); q.rett(cx + u, T - v, 11, 2, COTTO[1][1]); });
    { // il braccio fuori, con la cazzuola
      const da = [sx + 10, sy + 5], [u, v] = [cx + mano[0], T - 10 + mano[1] + giu], g = [(da[0] + u) / 2 - 1, (da[1] + v) / 2 + 6], r = -punta * RAD, Q = (d, f = 0) => [u + cos(r) * d - sin(r) * f, v + sin(r) * d + cos(r) * f];
      q0.pezzo(NERO, q => { q.linea(...da, ...g, G, 8); q.linea(...g, u, v, P, 5); }); q0.linea(da[0], da[1] - 3, g[0], g[1] - 3, '#949ab0');
      q0.pezzo(NERO, q => { q.linea(...Q(-2), ...Q(6), LEGNO[0], 3); q.linea(...Q(6), ...Q(9, -2), FERRO[1], 2); q.poligono([Q(8, -6), Q(23, 0), Q(8, 6)], FERRO[2]); q.poligono([Q(8, 1), Q(23, 0), Q(8, 6)], FERRO[0]); });
      if (calce) q0.pezzo(NERO, q => { const [c, d] = Q(13, -4); q.ellisse(c, d, 5, 3, '#e4e0d4'); });
      q0.pezzo(NERO, q => { q.ellisse(u, v, 4, 4, P); q.rett(u - 3, v + 1, 6, 2, PO); });
    }
    t.incolla(piega ? posato(q0.ruotata(piega, cx, T), T + 1) : q0); return t;
  };
  foglio('muratore', 96, 92, [
    [{ calce: true }, { giu: 1, mano: [24, -33], calce: true }, { giu: 1, testa: [0, 1], mano: [25, -33], calce: true }, { calce: true, mano: [25, -32] }].map(muratore),
    [{ x: -2, mano: [14, -46], punta: 60, calce: true }, { x: -4, mano: [4, -56], punta: 110, testa: [-1, 0], calce: true }, { x: 4, mano: [26, -50], punta: 20, testa: [1, 0], calce: true, piega: 3 }, { x: 8, mano: [29, -28], punta: -40, testa: [3, 1], piega: 5 }, { x: 8, mano: [28, -24], punta: -46, testa: [3, 1], piega: 4 }, { x: 3, mano: [25, -30], punta: -26 }].map(muratore),
    [{ x: -4, chiusi: true, testa: [-3, 0], mano: [20, -40], punta: 20, piega: -5 }, { x: -2, chiusi: true, testa: [-1, 1], piega: -2 }].map(muratore),
    [{ x: -4, chiusi: true, testa: [-3, 0], mano: [20, -42], punta: 30, piega: -6 }, { chiusi: true, resta: 0.8, testa: [-1, 2], giu: 4, mano: [24, -24], punta: -40 }, { chiusi: true, resta: 0.65, testa: [1, 3], giu: 10, mano: [26, -20], punta: -70 }, { resta: 0 }, { resta: 0 }, { resta: 0 }].map(muratore)]);

  /* --- La crepa: non è un buco, è qualcuno che spinge dall'altra parte ------------------------------------------------------ */
  const crepa = ({ x = 0, giu = 0, apre = 1, chiusi, mani = 0, alta = 1, denti, storta = 0 }) => {
    const L = 80, A = 96, t = new Tela(L, A), cx = 38 + x, T = 89, H = 78 * alta, Y = k => T - 2 - H * (1 - k) + giu * (1 - k), O = [['#6c667c', '#8e88a0'], ['#605a70', '#80798f']], sta = k => storta * (1 - k) * 10;
    const orlo = [[0, 0, 1], [0.08, 3, 3], [0.17, 2, 7], [0.27, 7, 6], [0.38, 10, 11], [0.5, 11, 10], [0.6, 8, 12], [0.7, 9, 8], [0.8, 4, 7], [0.9, 4, 2], [1, 1, 1]];
    const S = (m, piu = 0) => orlo.map(([k, a]) => [cx + sta(k) - a * apre * m - piu, Y(k)]), Dx = (m, piu = 0) => orlo.map(([k, , b]) => [cx + sta(k) + b * apre * m + piu, Y(k)]);
    // le scaglie di muro attorno all'orlo
    t.pezzo(NERO, q => { orlo.forEach(([k, a, b], i) => { if (!i || i > 9) return; const u = cx + sta(k), v = Y(k), h = 5 + i % 3; for (const [m, d] of [[-1, a], [1, b]]) { const [c, l] = O[(i + (m > 0)) % 2], e = u + m * (d * apre + 1), w = 5 + dado(i, m + 3) % 6; q.poligono([[e - m * 3, v - h], [e + m * w, v - h + 2], [e + m * (w - 2), v + h - 2], [e - m * 2, v + h]], c); q.linea(e - m * 2, v - h + 1, e + m * (w - 1), v - h + 2, l, 2); } }); });
    t.pezzo('#cfc8e0', q => q.poligono([...S(1), ...Dx(1).reverse()], '#0c0a14'));
    t.poligono([...S(0.55), ...Dx(0.55).reverse()], '#241c38');
    for (const [k, d, l, a] of [[0.36, 0.1, 6, 5], [0.47, -0.45, 5, 4], [0.24, -0.1, 3, 3]]) { const u = cx + sta(k) + d * 10 * apre, v = Y(k); if (apre < 0.35) continue; if (chiusi) { t.rett(u - l / 2, v, l, 1, '#a89cd0'); continue; } t.ellisse(u, v, l / 2 * Math.min(1.2, apre + 0.2), a / 2, '#f0e8ff'); t.rett(u, v - 1, 2, 2, '#5a2a8c'); }
    if (denti) for (const [k, m] of [[0.56, -1], [0.61, 1], [0.66, -1], [0.71, 1], [0.76, -1]]) { const u = cx + sta(k) + m * 9 * apre * 0.9; t.poligono([[u, Y(k) - 3], [u - m * 8, Y(k)], [u, Y(k) + 3]], '#cfc8e0'); }
    for (let i = 0; i < mani; i++) {          // le dita che si aggrappano all'orlo
      const [k, m] = [[0.44, 1], [0.56, -1]][i], a = orlo.find(o => o[0] >= k - 0.07), u = cx + sta(k) + m * (m > 0 ? a[2] : a[1]) * apre, v = Y(k);
      t.pezzo(NERO, q => { for (const d of [0, 4, 8]) { q.rett(u - (m > 0 ? 2 : 6), v + d, 9, 3, '#a89cc0'); q.rett(u + (m > 0 ? 5 : -6), v + d, 2, 3, '#e0d8f0'); } });
    }
    for (const [u, v, m] of [[-22, 3, 3], [-15, 2, 2], [17, 3, 3], [25, 2, 2], [21, 5, 2]]) t.pezzo(NERO, q => { q.rett(cx + u, T - v, m + 1, v, O[0][0]); q.rett(cx + u, T - v, m + 1, 1, O[0][1]); });
    return t;
  };
  foglio('fenditura', 80, 96, [
    [{ mani: 2 }, { apre: 1.08, mani: 2 }, { apre: 1.14, mani: 2, giu: 1 }, { apre: 1.06, mani: 2 }].map(crepa),
    [{ x: -2, apre: 0.7, mani: 2 }, { x: -4, apre: 0.45, mani: 2, storta: -0.5 }, { x: 2, apre: 1.3, mani: 2, denti: true, storta: 0.5 }, { x: 5, apre: 1.6, mani: 2, denti: true, storta: 1 }, { x: 5, apre: 1.5, mani: 2, denti: true, storta: 0.9 }, { x: 2, apre: 1.1, mani: 2 }].map(crepa),
    [{ x: -4, apre: 0.75, chiusi: true, mani: 1, storta: -0.8 }, { x: -2, apre: 0.9, chiusi: true, mani: 2 }].map(crepa),
    [{ x: -3, apre: 0.8, chiusi: true, mani: 1, storta: -0.8 }, { apre: 0.55, chiusi: true, mani: 1 }, { apre: 0.3, chiusi: true, alta: 0.85 }, { apre: 0.16, alta: 0.6 }, { apre: 0.1, alta: 0.3 }, { apre: 0.1, alta: 0.3 }].map(crepa)]);

  /* --- Il fungo di cantina: cresce dove nessuno apre la finestra, e a modo suo vuole bene a tutti --------------------------- */
  const fungo = ({ x = 0, giu = 0, gonfia = 0, inclina = 0, chiusi, spore = 0, via = 0, bocca }) => {
    const L = 84, A = 80, t = new Tela(L, A), cx = 40 + x, T = 73, G = '#dcc8b8', GO = '#a88e84', R = '#a4687c', RO = '#743f58', RL = '#cf94a0', W = '#f4e4d4';
    const piccolo = (q, u, h, r, c) => { q.pezzo(NERO, z => { z.rett(u - 2, T - h, 4, h, G); z.rett(u - 2, T - h, 1, h, GO); }); q.pezzo(NERO, z => { for (let d = -r; d <= r; d++) { const a = Math.round(Math.sqrt(Math.max(0, r * r - d * d)) * 0.9); z.rett(u + d, T - h - a, 1, a + 1, d < -r / 3 ? RO : c); } z.rett(u - 1, T - h - r + 1, 3, 2, W); }); };
    piccolo(t, cx - 24, 9 - via * 4, 6, R); piccolo(t, cx + 23, 11 - via * 5, 6, R); if (via < 0.5) piccolo(t, cx - 15, 15, 5, R);
    const q0 = new Tela(L, A), y = T - 32 + giu + via * 18, rx = 25 + gonfia, ry = 21 - gonfia * 0.3 - via * 9;
    q0.pezzo(NERO, q => { q.poligono([[cx - 8, y], [cx + 9, y], [cx + 11, T - 8], [cx + 15, T], [cx - 13, T], [cx - 10, T - 8]], G); q.poligono([[cx - 8, y], [cx - 3, y], [cx - 4, T - 6], [cx - 7, T], [cx - 13, T], [cx - 10, T - 8]], GO); });
    q0.pezzo(NERO, q => { q.poligono([[cx - 10, y + 2], [cx - 11, y + 8], [cx - 6, y + 5], [cx - 1, y + 9], [cx + 4, y + 5], [cx + 9, y + 8], [cx + 12, y + 2]], W); });      // l'anello strappato
    if (via < 0.5) { occhio(q0, cx - 1, y + 14, 3, 4, chiusi, ['#3a2430', '#3a2430']); occhio(q0, cx + 7, y + 14, 3, 4, chiusi, ['#3a2430', '#3a2430']); if (!chiusi) { q0.punto(cx, y + 14, W); q0.punto(cx + 8, y + 14, W); } if (bocca) { q0.ellisse(cx + 4, y + 22, 2.4, 2.4, '#5a2a3c'); } else q0.rett(cx + 2, y + 21, 5, 1, '#5a2a3c'); q0.rett(cx - 4, y + 19, 2, 2, RL); q0.rett(cx + 11, y + 19, 2, 2, RL); }
    q0.pezzo(NERO, q => { q.ellisse(cx, y - 1, rx - 1, 5, '#8c5a68'); for (let d = -20; d <= 20; d += 4) q.linea(cx + d * 0.4, y - 3, cx + d * 1.1, y + 3, '#c89aa0'); });
    q0.pezzo(NERO, q => { for (let d = -rx; d <= rx; d++) { const a = ry * Math.sqrt(Math.max(0, 1 - (d / rx) ** 2)), c = d < -rx * 0.55 ? RO : d > rx * 0.62 ? RL : R; q.rett(cx + d, y - 1 - a, 1, a + 1 + (Math.abs(d) % 9 < 4 ? 2 : 0), c); } });
    for (const [u, v, r] of [[-13, -9, 3], [-2, -15, 4], [10, -11, 3], [17, -4, 2], [1, -5, 2]]) { q0.ellisse(cx + u * rx / 25, y + v * ry / 21, r, r * 0.8, W); q0.rett(cx + u * rx / 25 - r + 1, y + v * ry / 21 + 1, r, 1, '#cbb0a8'); }
    t.incolla(inclina ? q0.ruotata(inclina, cx, T) : q0);
    for (const [u, v, m] of [[-24, -42, 2], [-10, -52, 3], [12, -54, 2], [26, -44, 3], [33, -34, 2], [-32, -32, 2], [2, -58, 2]].slice(0, spore)) t.pezzo('#5a7038', q => q.rett(cx + u, T + v, m, m, '#c8e084'));
    return t;
  };
  foglio('fungo', 84, 80, [
    [{}, { gonfia: 0.6, giu: 1 }, { gonfia: 1.2, giu: 1, spore: 2 }, { gonfia: 0.6, spore: 1 }].map(fungo),
    [{ giu: 3, gonfia: 1 }, { giu: 6, gonfia: 3, inclina: -6, bocca: true }, { giu: -3, gonfia: 4, bocca: true, spore: 3 }, { giu: -4, gonfia: 5, inclina: 6, bocca: true, spore: 7 }, { giu: -1, gonfia: 3, inclina: 4, bocca: true, spore: 6 }, { gonfia: 1, spore: 3 }].map(fungo),
    [{ x: -4, inclina: -10, chiusi: true }, { x: -2, inclina: -4, chiusi: true }].map(fungo),
    [{ x: -3, inclina: -9, chiusi: true }, { giu: 3, inclina: -4, chiusi: true, via: 0.3, spore: 3 }, { via: 0.6, spore: 6 }, { via: 0.85, spore: 4 }, { via: 1, spore: 1 }, { via: 1 }].map(fungo)]);

  /* --- La stalattite: ha aspettato mille anni per cadere su qualcuno ------------------------------------------------------- */
  const stalattite = ({ x = 0, su = 0, gradi = 0, chiusi, goccia = 0, rotta = 0, largo = 1 }) => {
    const L = 80, A = 100, t = new Tela(L, A), q0 = new Tela(L, A), cx = 39 + x, T = 93, y = T - 5 - su, C = '#7f98a6', O = '#546a7a', S = '#b4ccd6', H = 74;
    const pezzo = (u, v, l, h, c) => t.pezzo(NERO, q => { q.poligono([[cx + u, T], [cx + u + 2, T - h], [cx + u + l - 2, T - h + 2], [cx + u + l, T]], [C, O][c]); q.linea(cx + u + 3, T - h + 1, cx + u + l - 3, T - h + 2, S); });
    if (rotta) { for (const p of rotta > 1 ? [[-30, 0, 16, 9, 1], [14, 0, 18, 11, 0], [-16, 0, 15, 15, 0], [2, 0, 13, 8, 1], [-4, 0, 10, 20, 1]] : [[-26, 0, 14, 12, 1], [12, 0, 16, 15, 0], [-12, 0, 24, 28, 0]]) pezzo(...p); return t; }
    q0.pezzo(NERO, q => { q.poligono([[cx - 22, y - H + 3], [cx - 17, y - H - 3], [cx - 5, y - H], [cx + 6, y - H - 4], [cx + 18, y - H], [cx + 23, y - H + 5], [cx + 20, y - H + 13], [cx - 20, y - H + 12]], '#6a6660'); q.rett(cx - 16, y - H + 1, 30, 2, '#948e84'); });     // il pezzo di soffitto che si è portata dietro
    const lati = [[18 * largo, 8], [17 * largo, 20], [13 * largo, 23], [14 * largo, 34], [10 * largo, 38], [10 * largo, 50], [6, 54], [5, 65], [1, H + 4]];
    q0.pezzo(NERO, q => { q.poligono([...lati.map(([l, h]) => [cx - l, y - H + h]), ...lati.map(([l, h]) => [cx + l, y - H + h]).reverse()], C); q.poligono([...lati.map(([l, h]) => [cx - l, y - H + h]), ...lati.map(([l, h]) => [cx - l * 0.35, y - H + h]).reverse()], O); });
    for (const [u, a, b] of [[9, 11, 32], [5, 38, 52], [12, 12, 19], [2, 56, 66]]) q0.linea(cx + u * largo, y - H + a, cx + u * 0.8 * largo, y - H + b, S, u > 6 ? 2 : 1);
    for (const h of [21, 36, 52]) q0.linea(cx - 12 * (1 - h / 100), y - H + h, cx + 11 * (1 - h / 100), y - H + h - 1, O);
    for (const u of [-3, 7]) occhio(q0, cx + u, y - H + 25, 4, 5, chiusi, ['#8cf0ff', '#ffffff']);
    q0.linea(cx - 5, y - H + 20, cx + 1, y - H + 23, NERO, 2); q0.linea(cx + 12, y - H + 20, cx + 8, y - H + 23, NERO, 2);
    if (!chiusi) q0.poligono([[cx - 1, y - H + 41], [cx + 7, y - H + 40], [cx + 3, y - H + 45]], NERO);
    t.incolla(gradi ? q0.ruotata(gradi, cx, y - 35) : q0);
    if (goccia) t.pezzo(NERO, q => { const v = Math.min(T - 2, y - 2 + goccia * 2); q.rett(cx - 1, v - 1, 2, 3, '#c4ecff'); });
    if (!su && !gradi) for (const u of [-9, 8]) t.pezzo(NERO, q => { q.rett(cx + u, T - 2, 4, 2, O); });
    return t;
  };
  foglio('stalattite', 80, 100, [
    [{ su: 3 }, { su: 4, goccia: 1 }, { su: 5, goccia: 2 }, { su: 4, goccia: 3 }].map(stalattite),
    [{ su: 8, x: -1 }, { su: 14, x: -2, gradi: -6 }, { su: 12, x: 2, gradi: 10 }, { su: 2, x: 4, gradi: 24 }, { su: 1, x: 4, gradi: 20 }, { su: 4, x: 1, gradi: 6 }].map(stalattite),
    [{ su: 5, x: -4, gradi: -14, chiusi: true }, { su: 4, x: -2, gradi: -6, chiusi: true }].map(stalattite),
    [{ su: 6, x: -3, gradi: -12, chiusi: true }, { su: 2, gradi: 10, chiusi: true }, { rotta: 1 }, { rotta: 2 }, { rotta: 2 }, { rotta: 2 }].map(stalattite)]);

  /* --- Il topo: l'unico, qua sotto, che sa da che parte si esce ------------------------------------------------------------- */
  const topo = ({ x = 0, giu = 0, passo = 0, testa = [0, 0], morde, chiusi, coda = 0, via = 0 }) => {
    const L = 104, A = 64, t = new Tela(L, A), cx = 42 + x, T = 57, C = '#7c6e62', O = '#52463e', S = '#a4968a', R = '#d4948c', by = T - 16 + giu;
    if (via) { const k = new Tela(L, L); k.incolla(topo({ x, chiusi: true }), 0, 20); t.incolla(posato(k.ruotata(via, cx, by + 20), T + 1)); return t; }
    { const k = curva([[cx - 18, by + 2], [cx - 28, by + 6 - coda], [cx - 34, by - 6 - coda], [cx - 30, by - 18 - coda * 1.5]]); t.pezzo(NERO, q => k.forEach(([u, v], i) => q.rett(u, v, i < k.length * 0.6 ? 3 : 2, 2, i % 5 === 0 ? '#a46a64' : R))); }
    for (const [u, d, dietro] of [[-10, passo, 1], [14, -passo, 1]]) t.pezzo(NERO, q => { q.linea(cx + u, by + 4, cx + u + d, T - 1, O, 5); q.rett(cx + u + d - 1, T - 2, 8, 2, '#a46a64'); });
    t.pezzo(NERO, q => { q.ellisse(cx - 5, by - 2, 19, 13.5, C); q.ellisse(cx + 11, by, 13, 10, C); });
    t.pezzo(null, q => { for (let i = 0; i < 60; i++) { const u = cx - 22 + dado(i, 1) * 0.46, v = by - 14 + dado(i, 2) * 0.25, c = t.leggi(round(u), round(v)); if (c === C) { q.linea(u, v, u - 3, v + 1, v < by - 5 ? S : O); } } q.ellisse(cx - 4, by + 8, 13, 2.6, O); });
    for (const [u, v, l] of [[-14, -9, 4], [-6, -13, 5], [4, -10, 3]]) t.rett(cx + u, by + v, l, 2, '#c4bcaa');      // la polvere di calce che gli è caduta addosso
    for (const [u, d] of [[-15, -passo], [9, passo]]) t.pezzo(NERO, q => { q.linea(cx + u, by + 4, cx + u + d, T - 1, C, 6); q.rett(cx + u + d - 1, T - 2, 9, 2, R); });
    const hx = cx + 24 + testa[0], hy = by - 5 + testa[1];
    t.pezzo(NERO, q => { q.ellisse(hx - 6, hy - 9, 5.5, 6, O); q.ellisse(hx - 6, hy - 8, 3, 4, '#a46a64'); });
    t.pezzo(NERO, q => { q.ellisse(hx - 2, hy, 10, 8.5, C); q.poligono([[hx + 2, hy - 7], [hx + 19, hy + 1], [hx + 18, hy + 5], [hx + 2, hy + 7]], C); q.linea(hx + 2, hy - 6, hx + 16, hy, S, 2); });
    if (morde) t.pezzo(NERO, q => { q.poligono([[hx + 3, hy + 6], [hx + 15, hy + 8], [hx + 13, hy + 12], [hx + 2, hy + 10]], '#8a3a40'); });
    t.pezzo(NERO, q => { q.rett(hx + 13, hy + 5, 2, morde ? 5 : 4, '#f4dc9c'); q.rett(hx + 16, hy + 5, 2, morde ? 5 : 4, '#f4dc9c'); });
    t.pezzo(NERO, q => q.ellisse(hx + 18, hy + 1.5, 2.2, 2, '#e8a49c')); t.pezzo(NERO, q => { q.ellisse(hx - 1, hy - 10, 6, 6.5, C); q.ellisse(hx, hy - 9, 3.4, 4, R); });
    if (chiusi) t.rett(hx + 4, hy - 1, 5, 1, NERO); else { t.rett(hx + 4, hy - 3, 5, 5, NERO); t.rett(hx + 5, hy - 2, 3, 3, '#ff5a4a'); t.punto(hx + 7, hy - 2, '#ffffff'); }
    for (const d of [-2, 1, 4]) t.linea(hx + 12, hy + 3, hx + 24, hy + 2 + d * 1.5, '#c8beb0'); return t;
  };
  foglio('topo', 104, 64, [
    [{}, { giu: 1, coda: 1 }, { giu: 1, testa: [0, 1], coda: 2 }, { testa: [0, 1], coda: 1 }].map(topo),
    [{ x: -4, giu: 2, passo: -2 }, { x: -7, giu: 4, passo: -3, testa: [-3, 1], coda: 3 }, { x: 3, giu: -4, passo: 6, morde: true, coda: 5 }, { x: 8, giu: -1, passo: 5, testa: [3, 1], morde: true, coda: 4 }, { x: 7, passo: 3, testa: [2, 2] }, { x: 2, passo: 1 }].map(topo),
    [{ x: -5, giu: 1, testa: [-3, -2], chiusi: true, coda: 4 }, { x: -2, testa: [-1, 0], chiusi: true, coda: 2 }].map(topo),
    [{ x: -4, testa: [-3, -2], chiusi: true, coda: 4 }, { x: -2, giu: 3, chiusi: true }, { via: 36 }, { via: 156 }, { via: 176 }, { via: 176 }].map(topo)]);

  /* --- La maceria: un pezzo di soffitto che non si dà pace ------------------------------------------------------------------ */
  const SASSI = [[-26, 0, 19, 12, 0], [7, 0, 21, 13, 1], [-9, 0, 18, 11, 2], [-19, 11, 17, 12, 1], [0, 12, 19, 11, 0], [-9, 22, 18, 11, 2], [-4, 32, 11, 8, 0]];
  const maceria = ({ x = 0, su = 0, apre = 0, chiusi, sparsi = 0, gira = 0 }) => {
    const L = 80, A = 68, t = new Tela(L, A), cx = 38 + x, T = 61;
    SASSI.forEach(([u, v, l, h, c], i) => {
      const k = sparsi, giu = k ? Math.max(0, v * (1 - k)) : v + (v ? su * v / 22 : 0), lato = (u + l / 2) * (1 + k * 0.45) - l / 2 + (i % 2 ? gira : -gira) * (v / 20), y = T - giu;
      if (c === 1) { t.pezzo(NERO, q => { q.rett(cx + lato, y - h, l, h, COTTO[i % 3][0]); q.rett(cx + lato, y - h, l, 2, COTTO[i % 3][1]); q.rett(cx + lato, y - h / 2, l, 1, MALTA); q.rett(cx + lato + l / 2, y - h, 1, h / 2, MALTA); }); return; }
      t.pezzo(NERO, q => { q.poligono([[cx + lato, y - 2], [cx + lato + 2, y - h + 2], [cx + lato + 6, y - h], [cx + lato + l - 3, y - h + 1], [cx + lato + l, y - 4], [cx + lato + l - 2, y], [cx + lato + 2, y]], PIETRA[c][0]); q.linea(cx + lato + 5, y - h + 1, cx + lato + l - 4, y - h + 2, PIETRA[c][1], 2); q.linea(cx + lato + 2, y - 1, cx + lato + l - 3, y - 1, '#645e54', 2); });
    });
    if (sparsi < 0.6) { // due luci nella fessura tra un sasso e l'altro, e un ferro storto che gli esce dalla schiena
      const y = T - 22 - su, b = new Tela(L, A); b.poligono([[cx - 12, y - 3 - apre], [cx + 12, y - 4 - apre], [cx + 12, y + 3 + apre], [cx - 11, y + 4 + apre]], '#14111c'); b.px.forEach((c, i) => { if (c && (t.px[i] || Math.abs(i % L - cx) < 9)) t.px[i] = c; });
      if (!chiusi) for (const u of [-4, 6]) { t.rett(cx + u, y - 2, 4, 4, '#ff9a4a'); t.rett(cx + u + 2, y - 2, 2, 2, '#fff0b0'); } else for (const u of [-4, 6]) t.rett(cx + u, y, 4, 1, '#a45a34');
      t.pezzo(NERO, q => { q.linea(cx - 16, T - 23 - su, cx - 23, T - 36 - su, '#8a5040', 2); q.linea(cx - 23, T - 36 - su, cx - 19, T - 43 - su, '#8a5040', 2); });
    }
    return t;
  };
  foglio('maceria', 80, 68, [
    [{}, { su: 1 }, { su: 2, gira: 1 }, { su: 1 }].map(maceria),
    [{ x: -3 }, { x: -6, su: -2 }, { x: 2, su: 8, apre: 2, gira: 3 }, { x: 8, su: 4, apre: 3, gira: -3 }, { x: 8, su: 0, apre: 1 }, { x: 3, su: 1 }].map(maceria),
    [{ x: -5, su: 3, gira: -3, chiusi: true }, { x: -2, su: 1, chiusi: true }].map(maceria),
    [{ x: -4, su: 4, gira: -4, chiusi: true }, { sparsi: 0.25, chiusi: true }, { sparsi: 0.55, chiusi: true }, { sparsi: 0.85 }, { sparsi: 1 }, { sparsi: 1 }].map(maceria)]);
  require('./disegna-ribalta-fondamenta-capi.js')({ ...kit, foglio, posato, curva, mura, volta, occhio, LEGNO, FERRO, COTTO, MALTA, PIETRA });
  require('./disegna-ribalta-fondamenta-sfondi.js')({ ...kit, curva, LEGNO, FERRO });
};
