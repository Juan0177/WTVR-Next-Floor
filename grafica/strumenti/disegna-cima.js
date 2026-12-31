// La cima: i nemici, gli sfondi e i quadri dei finali. Lo chiama disegna.js, che gli passa il manichino e gli attrezzi: da solo non disegna niente.
module.exports = ({ Tela, Scena, STILI, figura, salva, salvaFoglio, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA, LATO_STANZA }) => {
  const DESTRA = LARGO + LATO_STANZA, C = Math.cos, S = Math.sin, RAD = Math.PI / 180;
  // Poggia un disegno a terra, dopo averlo ruotato. terra: l'ultima riga che può toccare
  const posato = (t, terra, dx = 0) => { const r = new Tela(t.l, t.a), basso = Math.floor(t.px.findLastIndex(c => c) / t.l); r.incolla(t, dx, terra - basso); return r; };
  // Riempie una forma di mattoni che si muovono insieme a lei. toni: [colore, luce]; ox e oy: da dove si contano le file
  const mura = (t, forma, toni, giunto, { alto = 6, largo = 12, ox = 0, oy = 0, contorno = NERO, seme = 1 } = {}) => t.pezzo(contorno, q => {
    const m = new Tela(q.l, q.a); forma(m);
    m.px.forEach((c, i) => {
      if (!c) return;
      const x = i % m.l - ox + 600, y = Math.floor(i / m.l) - oy + 600, r = Math.floor(y / alto), X = x + (r % 2) * (largo >> 1), k = Math.floor(X / largo), [tono, luce] = toni[dado(k * 7 + seme, r) % toni.length];
      q.px[i] = y % alto === 0 || X % largo === 0 ? giunto : y % alto === 1 ? luce : tono;      // a mano, perché negli sfondi punto() sposta l'origine
    });
  });

  /* --- Stivali Vuoti: un paio che cammina da solo, con ancora attaccato il cartellino della capogilda ------------------ */
  const stivale = dietro => {
    const t = new Tela(64, 64), [P, O, L] = dietro ? ['#5e3826', '#3e2420', '#7a4c32'] : ['#8a5434', '#58321f', '#b87c4c'], x = 28, y = 45;
    t.pezzo(NERO, q => {
      q.poligono([[x - 5, y - 27], [x + 6, y - 27], [x + 4, y - 9], [x + 10, y - 6], [x + 13, y - 3], [x + 13, y - 2], [x - 5, y - 2]], P);
      q.poligono([[x - 5, y - 27], [x - 2, y - 27], [x - 3, y - 10], [x - 2, y - 3], [x - 5, y - 3]], O); q.linea(x + 4, y - 24, x + 2, y - 11, L); q.linea(x + 5, y - 8, x + 11, y - 5, L);
      q.rett(x - 6, y - 2, 20, 2, '#2a1c22'); q.rett(x - 6, y - 1, 6, 2, '#2a1c22');
    });
    t.pezzo(NERO, q => { q.rett(x - 7, y - 31, 15, 6, L); q.rett(x - 7, y - 27, 15, 2, P); });
    t.ellisse(x + 0.5, y - 31, 6, 2, '#0c0a14');                // dentro non c'è nessuno
    t.pezzo(NERO, q => { q.rett(x - 5, y - 12, 11, 2, O); q.rett(x, y - 13, 4, 4, '#e0b050'); }); t.rett(x + 1, y - 12, 2, 2, O);
    return t;
  };
  const STIVALI = [stivale(true), stivale(false)];
  const stivali = ({ a = [0, 0, 0], b = [0, 0, 0], polvere = 0, colpo, giu }) => {
    const t = new Tela(64, 64), metti = (quale, [dx, dy, g], x0) => { const r = STIVALI[quale].ruotata(g, 28, 16); t.incolla(giu ? posato(r, 46, x0 + dx) : r, giu ? 0 : x0 + dx, giu ? 0 : dy); };
    if (giu) { metti(0, b, -7); metti(1, a, 5); }
    else {
      metti(0, b, -7);
      { const [u, v] = [8 + b[0], b[1]]; t.linea(u + 8, 16 + v, u + 4, 21 + v, '#d8c8a0'); t.pezzo(NERO, q => { q.poligono([[u + 2, 21 + v], [u + 6, 21 + v], [u + 7, 29 + v], [u + 1, 29 + v]], '#fbf4e4'); q.rett(u + 3, 24 + v, 3, 1, '#a8323a'); q.rett(u + 3, 26 + v, 2, 1, '#6a708a'); }); }
      metti(1, a, 5);
    }
    if (polvere) for (const [u, v, r] of [[12, 44, 2], [17, 42, 3], [9, 40, 1]].slice(0, polvere)) t.ellisse(u, v, r, r * 0.8, '#8f96ac');
    if (colpo) for (const [u, v] of [[-2, -9], [1, -4], [1, 4], [-2, 10]]) t.linea(58 + u, 12 + v, 60 + u, 12 + v * 1.5, '#ffffff', 2);
    return t;
  };
  salvaFoglio('stivali-vuoti', 64, {
    fermo: [{}, { b: [0, -2, -4] }, { b: [1, -4, -8] }, { a: [0, -2, -4] }].map(stivali),
    attacco: [{ a: [-3, 0, 6], b: [-2, 0, 0] }, { a: [-5, -3, 34], b: [-2, 0, 4], polvere: 2 }, { a: [2, -4, -42], b: [0, -2, 0], polvere: 3 }, { a: [-2, -5, -80], b: [-3, -3, -6], colpo: true }, { a: [-2, -3, -74], b: [-3, 0, -4], colpo: true }, { a: [1, -2, -20] }].map(stivali),
    colpito: [{ a: [-4, -3, -18], b: [-1, -1, -26] }, { a: [-2, -1, -8], b: [-1, 0, -12] }].map(stivali),
    morte: [{ a: [-3, -2, -20], b: [-1, 0, -26] }, { a: [-1, 0, 24], b: [0, 0, -40] }, { giu: true, a: [-2, 0, 56], b: [-2, 0, -56] }, { giu: true, a: [-5, 0, 90], b: [11, 0, -90], polvere: 2 }, { giu: true, a: [-5, 0, 90], b: [11, 0, -90] }, { giu: true, a: [-5, 0, 90], b: [11, 0, -90] }].map(stivali),
  });

  /* --- Cappotto Vuoto: il cappello, la sciarpa attorno a niente, e le maniche che cercano qualcuno ---------------------- */
  // sx e dx: dove finiscono le maniche. apre: quanto si spalanca, e si vede la fodera. alto: da 1 a 0, quanto è ancora in piedi. capo: dove sta il cappello rispetto al suo posto
  const cappotto = ({ x = 0, giu = 0, onda = 0, sx = [14, 54], dx = [58, 52], apre = 0, alto = 1, capo = [0, 0], via }) => {
    const t = new Tela(96, 96), a = 44 + x, Y = y => 90 - (78 - y - giu) * alto, P = '#565c7c', O = '#363a56', L = '#8890b4', F = '#7a2f52', FL = '#a84a70', B = '#0c0a14';
    const manica = (da, [mu, mv], c, luce) => { const [u, v] = [mu + 6, mv + 12], g = [(da[0] + u) / 2 + (u < a ? -5 : 1), (da[1] + v) / 2 + 3]; t.pezzo(NERO, q => { q.linea(...da, ...g, c, 9); q.linea(...g, u, v, c, 9); if (luce) q.linea(da[0], da[1] - 3, g[0], g[1] - 3, luce); });
      const r = Math.atan2(v - g[1], u - g[0]); t.pezzo(NERO, q => q.ellisse(u + C(r) * 4, v + S(r) * 4, 4.6, 4.6, L)); t.ellisse(u + C(r) * 5, v + S(r) * 5, 3, 3, B); };
    const cappello = (u, v) => { t.pezzo(NERO, q => { q.poligono([[u - 9, v], [u - 8, v - 10], [u - 3, v - 12], [u + 1, v - 10], [u + 5, v - 12], [u + 9, v - 9], [u + 10, v]], '#4c4666'); q.poligono([[u - 9, v], [u - 8, v - 10], [u - 5, v - 11], [u - 4, v]], '#332e48'); q.rett(u - 9, v - 3, 19, 3, '#a8323a'); }); t.pezzo(NERO, q => { q.ellisse(u + 1, v + 1, 17, 3, '#4c4666'); q.rett(u - 12, v - 1, 22, 1, '#7a7298'); q.rett(u - 12, v + 3, 26, 1, '#231f34'); }); };
    if (via) {                                  // un mucchio di stoffa, e il cappello sopra
      t.pezzo(NERO, q => { q.poligono([[14, 91], [18, 84], [28, 81], [36, 75], [48, 74], [58, 79], [68, 82], [78, 87], [82, 91]], P); q.poligono([[14, 91], [18, 84], [28, 81], [32, 85], [42, 91]], O); q.linea(38, 77, 50, 84, L); q.linea(56, 80, 64, 88, O, 2); q.poligono([[46, 91], [52, 83], [62, 91]], F); });
      t.pezzo(NERO, q => { q.linea(22, 89, 10, 90, O, 7); }); t.ellisse(9, 89, 2, 3, B); t.pezzo(NERO, q => q.linea(32, 82, 46, 88, '#a8323a', 4));
      cappello(via[0] + 6, via[1] + 12); return t;
    }
    manica([a - 12, Y(32)], sx, O);
    t.pezzo(NERO, q => {                        // il dietro, più scuro: si vede l'orlo dentro
      q.poligono([[a - 15, Y(30)], [a + 14, Y(30)], [a + 22 + apre * 5 + onda, Y(76)], [a - 22 - apre * 3 + onda, Y(76)]], B);
    });
    t.pezzo(NERO, q => {                        // la falda di sinistra e quella di destra, con l'orlo a brandelli
      const m = apre * 9;
      q.poligono([[a - 14, Y(25)], [a - 3, Y(24)], [a + 1 - m, Y(44)], [a + 2 - m * 1.3 + onda, Y(75)], [a - 5 + onda, Y(71)], [a - 9 + onda, Y(77)], [a - 15 + onda, Y(72)], [a - 21 + onda, Y(78)], [a - 25 + onda - apre * 2, Y(74)], [a - 17, Y(44)]], P);
      q.poligono([[a - 14, Y(25)], [a - 9, Y(26)], [a - 11, Y(44)], [a - 15 + onda, Y(72)], [a - 21 + onda, Y(78)], [a - 25 + onda - apre * 2, Y(74)], [a - 17, Y(44)]], O);
      q.poligono([[a + 13, Y(25)], [a + 5, Y(24)], [a + 2 + m, Y(44)], [a + 4 + m * 1.6 + onda, Y(76)], [a + 11 + onda, Y(72)], [a + 15 + onda, Y(78)], [a + 21 + onda + m / 2, Y(73)], [a + 16, Y(44)]], P);
      q.linea(a + 12, Y(28), a + 15, Y(46), L); q.linea(a + 15, Y(46), a + 19 + onda + m / 2, Y(70), L);
      q.linea(a + 1 - m, Y(44), a + 2 - m * 1.3 + onda, Y(74), apre ? F : O, apre ? 3 : 1); if (apre) { q.linea(a + 2 + m, Y(44), a + 4 + m * 1.6 + onda, Y(75), F, 3); q.linea(a + 4 + m, Y(46), a + 6 + m * 1.6 + onda, Y(72), FL); }
    });
    t.pezzo(NERO, q => {                        // il bavero alzato, e in mezzo il buio
      q.poligono([[a - 14, Y(27)], [a - 11, Y(17)], [a - 5, Y(20)], [a - 1, Y(34)], [a - 6, Y(38)]], L); q.poligono([[a + 14, Y(27)], [a + 12, Y(17)], [a + 6, Y(20)], [a + 2, Y(34)], [a + 7, Y(38)]], L);
      q.poligono([[a - 14, Y(27)], [a - 11, Y(17)], [a - 9, Y(19)], [a - 8, Y(36)]], P);
    });
    t.ellisse(a + 0.5, Y(22), 6, 4 * alto, B); if (alto > 0.6) t.poligono([[a - 4, Y(24)], [a + 5, Y(24)], [a + 1, Y(33)]], B);
    if (!apre) for (const y of [45, 53, 61]) t.pezzo(NERO, q => q.rett(a + 4 + onda * (y - 45) / 16, Y(y), 3, 3, '#d8a848'));
    // la sciarpa gira attorno a un collo che non c'è
    t.pezzo(NERO, q => { q.linea(a - 8, Y(18), a - 2, Y(22), '#a8323a', 3); q.linea(a - 2, Y(22), a + 9, Y(19), '#a8323a', 3); q.linea(a - 6, Y(21), a - 14 - onda * 2, Y(33), '#a8323a', 4); q.linea(a - 14 - onda * 2, Y(33), a - 17 - onda * 3, Y(42), '#74202c', 4); }); t.linea(a - 1, Y(21), a + 8, Y(18), '#e0605c');
    manica([a + 11, Y(31)], dx, P, L);
    cappello(a + 1 + capo[0], Y(10) + capo[1]);
    return t;
  };
  salvaFoglio('cappotto', 96, {
    fermo: [{}, { giu: 1, onda: 1, dx: [59, 53], sx: [13, 55], capo: [0, -1] }, { giu: 2, onda: 2, dx: [59, 54], sx: [12, 55], capo: [0, -2] }, { giu: 1, onda: 1, dx: [58, 53], sx: [13, 55], capo: [0, -1] }].map(cappotto),
    attacco: [{ x: -2, onda: -1, sx: [8, 44], dx: [52, 50] }, { x: -4, onda: -2, apre: 0.6, sx: [6, 24], dx: [62, 22], capo: [-1, -2] }, { x: 0, onda: -3, apre: 1, sx: [8, 18], dx: [70, 26], capo: [1, -3] }, { x: 6, onda: -5, apre: 0.8, sx: [66, 58], dx: [73, 36], capo: [4, 0] }, { x: 6, onda: -4, apre: 0.6, sx: [64, 56], dx: [72, 42], capo: [3, 0] }, { x: 2, onda: -1, dx: [62, 48], capo: [1, 0] }].map(cappotto),
    colpito: [{ x: -5, giu: 1, onda: 4, dx: [52, 40], sx: [8, 40], capo: [-5, -5] }, { x: -2, onda: 2, dx: [56, 46], sx: [11, 48], capo: [-2, -2] }].map(cappotto),
    morte: [{ x: -4, onda: 3, dx: [54, 40], sx: [8, 40], capo: [-4, -6] }, { x: -3, onda: 2, alto: 0.75, dx: [56, 62], sx: [10, 62], capo: [-1, -14] }, { x: -2, alto: 0.45, dx: [58, 70], sx: [12, 70], capo: [3, -18] }, { via: [44, 50] }, { via: [46, 60] }, { via: [46, 60] }].map(cappotto),
  });

  /* --- Valigia: due serrature per occhi, e i denti lungo tutto il bordo. apre: gradi del coperchio ------------------------ */
  const valigia = ({ x = 0, su = 0, apre = 8, schiaccia = 0, lingua = 0, chiusi, resa }) => {
    const t = new Tela(104, 104), a = 20 + x, b = 94 - su, P = '#96603a', O = '#64402a', L = '#c08a54', M = '#e0b050', D = '#fbf4e4', h = 25 - schiaccia, sopra = new Tela(104, 104);
    // il coperchio, disegnato chiuso e poi ruotato sul cardine
    sopra.pezzo(NERO, q => { for (let i = 0; i < 6; i++) q.poligono([[a + 15 + i * 8, b - h - 1], [a + 22 + i * 8, b - h - 1], [a + 19 + i * 8, b - h + 6]], D); });
    sopra.pezzo(NERO, q => { q.rett(a, b - h - 18, 62, 18, P); q.rett(a, b - h - 18, 62, 2, L); q.rett(a, b - h - 3, 62, 3, O); q.rett(a, b - h - 18, 5, 18, O); });
    sopra.pezzo(NERO, q => { q.rett(a + 22, b - h - 24, 3, 6, O); q.rett(a + 38, b - h - 24, 3, 6, O); q.rett(a + 22, b - h - 25, 19, 4, L); });
    for (const u of [0, 56]) sopra.pezzo(NERO, q => q.rett(a + u, b - h - 18, 6, 6, M));
    for (const u of [31, 47]) sopra.pezzo(NERO, q => { q.rett(a + u, b - h - 14, 9, 9, M); if (chiusi) q.rett(a + u + 1, b - h - 10, 7, 2, NERO); else { q.rett(a + u + 2, b - h - 12, 5, 6, NERO); q.rett(a + u + 4, b - h - 11, 2, 3, '#ff6a3c'); } });
    for (const [u, c, s] of [[10, '#4f78c0', '#d4e4ff'], [20, '#a8283a', '#ffe08a']]) { sopra.rett(a + u, b - h - 13, 8, 7, c); sopra.rett(a + u + 2, b - h - 11, 4, 3, s); }        // le etichette delle altre zone
    const g = -apre, k = sopra.ruotata(g, a + 3, b - h - 2);
    t.pezzo(NERO, q => { for (const u of [6, 48]) q.rett(a + u, b - 2, 8, 4, M); });
    if (apre > 2) t.pezzo(NERO, q => { const X = a + 3 + C(apre * RAD) * 56, Y = b - h - 2 - S(apre * RAD) * 56; q.poligono([[a + 4, b - h], [a + 60, b - h], [X, Y], [a + 6, b - h - 4]], '#4a1426'); q.poligono([[a + 4, b - h], [a + 46, b - h], [a + 6 + (X - a - 6) * 0.6, Y + (b - h - Y) * 0.4]], '#26101c'); });
    if (resa) t.pezzo(NERO, q => { q.poligono([[a + 8, b - h + 2], [a + 14, b - h - 10], [a + 26, b - h - 7], [a + 36, b - h - 12], [a + 50, b - h - 6], [a + 58, b - h + 2]], '#7a8fb4'); q.poligono([[a + 30, b - h + 2], [a + 36, b - h - 12], [a + 50, b - h - 6], [a + 58, b - h + 2]], '#c87a5c'); q.linea(a + 16, b - h - 7, a + 22, b - h, '#52658a', 2); });
    if (lingua) t.pezzo(NERO, q => { const l = [[a + 26, b - h], [a + 46 + lingua / 2, b - h - 3 - S(apre * RAD) * 14], [a + 60 + lingua, b - h + 3]]; q.linea(...l[0], ...l[1], '#c03c50', 6); q.linea(...l[1], ...l[2], '#c03c50', 6); for (let i = 1; i < 8; i++) { const v = i / 8, [p, r] = v < 0.5 ? [l[0], l[1]] : [l[1], l[2]], w = v < 0.5 ? v * 2 : v * 2 - 1; if (i % 2) q.rett(p[0] + (r[0] - p[0]) * w - 1, p[1] + (r[1] - p[1]) * w - 3, 3, 6, '#f4e4d0'); } });      // un calzino a righe
    if (!resa || apre < 90) t.incolla(k);
    t.pezzo(NERO, q => { for (let i = 0; i < 6; i++) q.poligono([[a + 11 + i * 8, b - h + 1], [a + 18 + i * 8, b - h + 1], [a + 14.5 + i * 8, b - h - 6]], D); });
    t.pezzo(NERO, q => { q.rett(a, b - h, 62, h, P); q.rett(a, b - h, 62, 2, L); q.rett(a, b - 4, 62, 4, O); q.rett(a, b - h, 5, h, O); q.rett(a + 58, b - h + 2, 2, h - 6, L); });
    for (const u of [14, 42]) t.pezzo(NERO, q => { q.rett(a + u, b - h, 6, h, O); q.rett(a + u, b - h + 9, 6, 5, M); q.rett(a + u + 2, b - h + 11, 2, 1, NERO); });
    for (const [u, v] of [[0, 0], [56, 0], [0, h - 6], [56, h - 6]]) t.pezzo(NERO, q => q.rett(a + u, b - h + v, 6, 6, M));
    t.pezzo(NERO, q => { q.poligono([[a + 24, b - h + 7], [a + 38, b - h + 5], [a + 39, b - h + 15], [a + 25, b - h + 17]], '#fbf4e4'); q.linea(a + 27, b - h + 10, a + 35, b - h + 9, '#a8323a'); q.linea(a + 27, b - h + 13, a + 33, b - h + 12, '#6a708a'); });
    if (resa && apre >= 90) t.incolla(k);
    return t;
  };
  salvaFoglio('valigia', 104, {
    fermo: [{}, { apre: 10, schiaccia: 1 }, { apre: 13, schiaccia: 1 }, { apre: 10 }].map(valigia),
    attacco: [{ x: -2, apre: 3, schiaccia: 5 }, { x: -5, apre: 30, schiaccia: 2, lingua: 1 }, { x: 0, su: 13, apre: 48, lingua: 6 }, { x: 8, su: 2, apre: 4, schiaccia: 3 }, { x: 8, apre: 2, schiaccia: 5 }, { x: 3, apre: 10, schiaccia: 1 }].map(valigia),
    colpito: [{ x: -6, apre: 22, chiusi: true }, { x: -3, apre: 13, chiusi: true }].map(valigia),
    morte: [{ x: -5, apre: 26, chiusi: true }, { x: -3, apre: 50, chiusi: true, lingua: 4 }, { x: 4, apre: 78, chiusi: true, resa: true }, { x: 12, apre: 108, chiusi: true, resa: true, schiaccia: 4 }, { x: 14, apre: 114, chiusi: true, resa: true, schiaccia: 5 }, { x: 14, apre: 114, chiusi: true, resa: true, schiaccia: 5 }].map(valigia),
  });

  /* --- Il Portinaio: la livrea, il registro sotto al braccio e un mazzo di chiavi grande quanto lui ------------------------ */
  STILI.portinaio = {
    k: 1.75, lato: 128, dx: 18, dy: 26, largo: 7, braccia: 5, pelle: '#d0b4a0', pelleOmbra: '#8c7064', capelli: '#c8c4cc', capelliLuce: '#ffffff', veste: '#3a6650', vesteOmbra: '#20403a', vesteLuce: '#74a07c', gambe: '#2a2c40', stivali: '#17141f', bracci: '#3a6650', cinta: '#e0b050',
    coppola: ['#3a6650', '#20403a', '#e0b050'], baffoni: '#e8e4ea', alamari: '#e0b050', spalla: ['#e0b050', '#94641f', '#fff0b0', 3], polsini: '#e0b050', manto: '#20403a', mantoOmbra: '#142a2a', bordoManto: '#e0b050', orloManto: '#e0b050', arma: 'chiavi', scia: '#ffe08a',
  };
  const portinaio = posa => {
    const f = figura('portinaio', posa), t = f.t, p = { mano: [34, 28], dietro: [15, 31], arma: -80, ...posa }, px = ([u, v]) => [u * 1.75 + 18, v * 1.75 + 26], [mx, my] = px(p.mano), [rx, ry] = px(p.dietro);
    t.pezzo(NERO, q => { q.poligono([[rx - 13, ry - 16], [rx + 7, ry - 18], [rx + 9, ry + 12], [rx - 11, ry + 14]], '#8e2c40'); q.poligono([[rx - 13, ry - 16], [rx - 9, ry - 16], [rx - 7, ry + 14], [rx - 11, ry + 14]], '#5c1a2c'); q.linea(rx + 8, ry - 15, rx + 10, ry + 11, '#fbf4e4', 2); q.poligono([[rx - 5, ry - 10], [rx + 4, ry - 11], [rx + 4, ry - 5], [rx - 4, ry - 4]], '#e0b050'); q.rett(rx - 3, ry - 8, 6, 1, '#5c1a2c'); });        // il registro
    t.pezzo(NERO, q => { q.rett(rx - 1, ry, 9, 4, '#d0b4a0'); q.rett(rx - 1, ry + 3, 9, 1, '#8c7064'); });
    const A = p.arma * RAD, cx = mx + C(A) * 11, cy = my - S(A) * 11;
    for (const [d, l, c, luce] of [[-52, 23, '#8a90a8', '#d8dcea'], [40, 22, '#b07c2c', '#ffe08a'], [-26, 28, '#e0b050', '#fff0b0'], [16, 27, '#a8aebe', '#ffffff'], [-5, 32, '#e0b050', '#fff0b0']]) t.pezzo(NERO, q => {          // cinque chiavi, ognuna di una porta diversa
      const r = A + d * RAD * (p.stretto || 0.8), u = C(r), v = -S(r), P = (k, j = 0) => [cx + u * k - v * j, cy + v * k + u * j];
      q.linea(...P(8), ...P(l), c, 3); q.linea(...P(9, -1), ...P(l - 1, -1), luce); q.linea(...P(l - 1), ...P(l - 1, 6), c, 3); q.linea(...P(l - 6), ...P(l - 6, 5), c, 2);
    });
    t.pezzo(NERO, q => { for (let g = 0; g < 360; g += 5) q.rett(cx + C(g * RAD) * 10 - 1, cy + S(g * RAD) * 10 - 1, 3, 3, g > 190 && g < 290 ? '#fff0b0' : '#c08a34'); });
    t.pezzo(NERO, q => { q.rett(mx - 4, my - 4, 8, 8, '#d0b4a0'); q.rett(mx - 4, my + 1, 8, 3, '#8c7064'); });
    return f;
  };
  {
    const p = portinaio, chiuso = { mano: [30, 28], dietro: [13, 28], arma: -60, chiusi: true, cade: true, testa: [-1, 1] }, base = p(chiuso);
    salvaFoglio('portinaio', 128, {
      fermo: [0, 1, 1, 0].map((g, i) => p({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [36, 20 + g], dietro: [14, 31 + g], arma: -84 + [0, 5, 9, 5][i] })),
      attacco: [
        p({ x: -1, busto: -2, mano: [20, 22], dietro: [15, 31], piedi: [15, 26], arma: 130, stretto: 0.6 }),
        p({ x: -2, giu: 1, busto: -3, mano: [18, 17], dietro: [14, 31], piedi: [14, 27], arma: 150, stretto: 0.6 }),
        p({ x: 2, giu: 1, busto: 3, mano: [31, 16], dietro: [14, 30], piedi: [15, 30], arma: 60, scia: [40, 120, 25], stretto: 0.5 }),
        p({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 31], dietro: [13, 32], piedi: [14, 32], arma: -14, scia: [-30, 75, 26], stretto: 0.6 }),
        p({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 32], dietro: [13, 32], piedi: [14, 32], arma: -20, stretto: 0.6 }),
        p({ x: 1, giu: 1, busto: 1, mano: [36, 23], dietro: [14, 32], piedi: [16, 28], arma: -58, stretto: 0.7 })],
      colpito: [p({ x: -3, busto: -3, testa: [-2, 1], mano: [31, 24], dietro: [12, 27], piedi: [16, 25], arma: -40, chiusi: true }), p({ x: -1, busto: -1, testa: [-1, 1], mano: [33, 26], dietro: [13, 30], piedi: [17, 26], arma: -66, chiusi: true })],
      morte: [p({ x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [12, 27], arma: -50, chiusi: true }), p({ giu: 5, busto: -2, testa: [-1, 2], mano: [32, 33], dietro: [14, 36], piedi: [14, 28], arma: -20, chiusi: true, stretto: 0.6 }),
        ...[[-35, 6], [-65, 11], [-90, 14], [-90, 14]].map(([g, dx]) => posato(base.ruotata(g, 22, 45, dx, -6).t, 105))],
    });
  }
  const stilePortinaio = STILI.portinaio;       // serve anche al Mezzanino: la sagoma dell'Entità è la sua
  delete STILI.portinaio;

  /* --- La Torre: mattoni sotto a un mantello. barra: quale barra di vita, e quante finestre si sono già spente ------------- */
  const PIETRA = [['#737aa8', '#8f96c2'], ['#6a709c', '#858cb8'], ['#7d84b2', '#9aa1cc']], GIUNTO = '#3e4264', ORO = ['#e0b050', '#94641f', '#fff0b0'], STOFFA = ['#6a2e54', '#401a38', '#9a4c78'];
  const ALTA = 152, SU = 7;                   // quanto è alto un suo disegno, e quante righe vuote se ne tolgono in cima al foglio: in orizzontale tra lei e i pulsanti ci devono stare il nome e la vita
  const torre = barra => ({ x = 0, giu = 0, mano = [146, 106], palmo = true, dietro = [30, 108], capo = [0, 0], chiusi, onda = 0, spenta, pugno }) => {
    const L = 184, t = new Tela(L, L), a = 84 + x, y0 = giu, T = ALTA - 14, luce = n => !spenta && n <= [0, 9, 4, 0][barra];
    const vetro = (q, u, v, l, h, acceso, occhio) => {
      q.pezzo(NERO, z => { z.rett(u - 2, v - 1, l + 4, h + 3, '#a9b0d6'); z.ellisse(u + l / 2 - 0.5, v, l / 2 + 2, 4, '#a9b0d6'); });
      const [c, su] = acceso ? ['#ffb347', '#ffe08a'] : ['#1a1c34', '#262a45']; q.rett(u, v, l, h, c); q.ellisse(u + l / 2 - 0.5, v, l / 2 - 0.5, 3, su); q.rett(u, v, l, 3, su);
      if (!occhio) { q.rett(u + (l >> 1), v - 2, 1, h + 2, NERO); q.rett(u, v + (h >> 1), l, 1, NERO); }
      q.rett(u - 3, v + h, l + 6, 2, '#a9b0d6');
    };
    const braccio = (da, a1, davanti) => {
      const g = [(da[0] + a1[0]) / 2 + (davanti ? 2 : -7), (da[1] + a1[1]) / 2 + 9], toni = davanti ? PIETRA : PIETRA.map(([c]) => ['#565b84', c]);
      mura(t, q => { q.linea(...da, ...g, '#ffffff', 17); q.linea(...g, ...a1, '#ffffff', 15); }, toni, GIUNTO, { ox: a1[0], oy: a1[1], alto: 6, largo: 10, seme: 5 });
      const [u, v] = a1;
      if (davanti && palmo) {                   // la mano aperta, che aspetta di essere pagata
        mura(t, q => q.poligono([[u - 6, v - 6], [u + 20, v - 3], [u + 20, v + 6], [u - 4, v + 9]], '#ffffff'), toni, GIUNTO, { ox: u, oy: v, alto: 7, largo: 12 });
        for (const [d, h] of [[19, 11], [12, 8]]) t.pezzo(NERO, q => { q.rett(u + d, v - h, 6, h + 3, toni[0][0]); q.rett(u + d, v - h, 6, 2, toni[0][1]); q.rett(u + d, v - h, 1, h + 2, GIUNTO); });
        t.pezzo(NERO, q => { q.rett(u - 7, v - 13, 7, 12, toni[2][0]); q.rett(u - 7, v - 13, 7, 2, toni[2][1]); });
      } else {
        const r = pugno && davanti ? 13 : 10;
        mura(t, q => q.poligono([[u - r, v - r + 3], [u - r + 3, v - r], [u + r - 2, v - r], [u + r, v - r + 4], [u + r, v + r - 3], [u + r - 3, v + r], [u - r + 3, v + r], [u - r, v + r - 4]], '#ffffff'), toni, GIUNTO, { ox: u - r, oy: v - r, alto: 7, largo: 11 });
        for (let i = 1; i < 4; i++) t.rett(u + r - 5, v - r + i * r / 2, 5, 1, NERO);
      }
    };
    // il mantello, dietro a tutto
    t.pezzo(NERO, q => {
      const z = T, o = onda, strappi = barra > 2 ? 7 : barra > 1 ? 5 : 3, orlo = []; for (let i = 0; i <= 14; i++) orlo.push([a + 62 - i * 9 + o * (1 - Math.abs(i - 7) / 9), z - (i % 2 ? strappi + dado(i, 1) % 4 : 0)]);
      q.poligono([[a - 36, 66 + y0], [a - 28, 34 + y0], [a - 16, 20 + y0], [a + 16, 20 + y0], [a + 29, 34 + y0], [a + 36, 66 + y0], [a + 50, 92 + y0], ...orlo, [a - 50, 92 + y0]], STOFFA[1]);
      q.linea(a - 30, 74 + y0, a - 46 + o, T - 14, STOFFA[0], 3); q.linea(a + 34, 74 + y0, a + 48 + o, T - 14, STOFFA[0], 3);
      for (let i = 0; i < orlo.length - 1; i++) q.linea(orlo[i][0], orlo[i][1] - 2, orlo[i + 1][0], orlo[i + 1][1] - 2, ORO[0], 2);
    });
    braccio([a - 28, 78 + y0], dietro, false);
    // il corpo: una torre che si allarga verso terra
    mura(t, q => q.poligono([[a - 27, 58 + y0], [a + 27, 58 + y0], [a + 33, T], [a - 33, T]], '#ffffff'), PIETRA, GIUNTO, { ox: a, oy: y0, alto: 7, largo: 14 });
    for (let y = 60 + y0; y < T; y++) { const m = 27 + (y - 58 - y0) * 6 / (T - 58 - y0); for (let k = 0; k < 6; k++) if (t.leggi(a - m + k, y) !== GIUNTO) t.punto(a - m + k, y, '#525780'); for (let k = 0; k < 3; k++) t.punto(a + m - k, y, '#a9b0d6'); }
    t.pezzo(NERO, q => { q.rett(a - 31, 100 + y0, 62, 6, '#8f96c2'); q.rett(a - 31, 100 + y0, 62, 2, '#b4bbe0'); q.rett(a - 31, 104 + y0, 62, 2, '#525780'); });
    [[-19, 74], [9, 74], [-19, 88], [9, 88]].forEach(([u, v], i) => vetro(t, a + u, v + y0, 10, 9, luce([2, 1, 3, 5][i])));
    // la porta, con i gradini che scendono come una lingua
    t.pezzo(NERO, q => { q.ellisse(a - 0.5, 118 + y0, 16, 13, '#a9b0d6'); q.rett(a - 16, 118 + y0, 32, T - 118 - y0, '#a9b0d6'); });
    t.pezzo(NERO, q => { q.ellisse(a - 0.5, 119 + y0, 12, 10, '#5c3a30'); q.rett(a - 12, 119 + y0, 24, T - 119 - y0, '#5c3a30'); for (const d of [-7, -1, 5]) q.rett(a + d, 111 + y0, 1, T - 111 - y0, '#38221f'); q.rett(a - 12, 116 + y0, 24, 2, '#a8aebe'); q.ellisse(a + 7, 122 + y0, 2, 2, ORO[0]); });
    [[14, 5, 4], [18, 10, 4], [22, 14, 4]].forEach(([m, su], i) => t.pezzo(NERO, q => { q.rett(a - m, T - 10 + i * 4, m * 2, 4, '#8f96c2'); q.rett(a - m, T - 10 + i * 4, m * 2, 1, '#cdd2f0'); }));
    // la testa: finestre per occhi, una grata per bocca, e la corona di merli
    const h = a + capo[0], k = y0 + capo[1];
    mura(t, q => q.poligono([[h - 23, 30 + k], [h + 23, 30 + k], [h + 21, 62 + k], [h - 21, 62 + k]], '#ffffff'), PIETRA, GIUNTO, { ox: h, oy: k, alto: 6, largo: 12, seme: 3 });
    for (let y = 31 + k; y < 62 + k; y++) for (let j = 0; j < 5; j++) if (t.leggi(h - 22 + j, y) !== GIUNTO && t.leggi(h - 22 + j, y) !== NERO) t.punto(h - 22 + j, y, '#525780');
    for (const u of [-14, 5]) { vetro(t, h + u, 39 + k, 10, 10, !spenta && !chiusi, true); if (!spenta && !chiusi) { t.rett(h + u + 5, 40 + k, 3, 6, '#a83a1c'); t.rett(h + u + 6, 41 + k, 1, 2, '#fff6d0'); } }
    t.pezzo(NERO, q => { q.poligono([[h - 17, 33 + k], [h - 3, 37 + k], [h - 3, 40 + k], [h - 17, 37 + k]], '#525780'); q.poligono([[h + 18, 33 + k], [h + 4, 37 + k], [h + 4, 40 + k], [h + 18, 37 + k]], '#525780'); });       // l'architrave aggrottato
    t.pezzo(NERO, q => { q.rett(h - 12, 54 + k, 25, 7, '#14111c'); for (let i = 0; i < 6; i++) { q.rett(h - 11 + i * 4, 54 + k, 2, 5, '#c4c8d8'); q.rett(h - 11 + i * 4, 59 + k, 1, 1, '#c4c8d8'); } });
    t.pezzo(NERO, q => { q.rett(h - 27, 24 + k, 54, 8, '#8f96c2'); q.rett(h - 27, 24 + k, 54, 2, '#cdd2f0'); q.rett(h - 27, 30 + k, 54, 2, '#525780'); for (const d of [-20, -7, 6, 19]) q.rett(h + d - 1, 26 + k, 3, 3, ORO[0]); });
    [[-27, 10], [-14, 12], [-5, 15], [6, 12], [18, 10]].forEach(([u, su], i) => {
      const rotto = barra > 2 ? [6, 0, 2, 7, 3][i] : barra > 1 ? [0, 0, 0, 7, 0][i] : 0, H = su - rotto; if (H < 3) return;
      mura(t, q => q.poligono([[h + u, 24 + k], [h + u, 24 + k - H], [h + u + 9, 24 + k - H + (rotto ? 3 : 0)], [h + u + 9, 24 + k]], '#ffffff'), PIETRA, GIUNTO, { ox: h + u, oy: 24 + k, alto: 6, largo: 10 }); if (!rotto) t.rett(h + u, 24 + k - H, 10, 2, '#cdd2f0');
    });
    // il cappuccio e le falde davanti, chiuse da due monete
    t.pezzo(NERO, q => {
      q.poligono([[a - 26, 36 + y0], [a - 36, 66 + y0], [a - 52, 96 + y0], [a - 60 + onda, T - 6], [a - 40 + onda, T - 2], [a - 32, 98 + y0], [a - 22, 70 + y0], [a - 5, 68 + y0], [a - 20, 58 + y0]], STOFFA[0]);
      q.poligono([[a - 26, 36 + y0], [a - 36, 66 + y0], [a - 52, 96 + y0], [a - 60 + onda, T - 6], [a - 52 + onda, T - 4], [a - 42, 96 + y0], [a - 30, 68 + y0]], STOFFA[1]); q.linea(a - 24, 62 + y0, a - 33, 94 + y0, STOFFA[2]); q.linea(a - 33, 94 + y0, a - 41 + onda, T - 6, STOFFA[2]);
      q.poligono([[a + 26, 36 + y0], [a + 36, 66 + y0], [a + 44, 84 + y0], [a + 30, 92 + y0], [a + 22, 70 + y0], [a + 5, 68 + y0], [a + 20, 58 + y0]], STOFFA[0]); q.linea(a + 27, 42 + y0, a + 35, 66 + y0, STOFFA[2]); q.linea(a + 31, 90 + y0, a + 43, 83 + y0, ORO[0], 2);
      q.linea(a - 5, 67 + y0, a - 22, 69 + y0, ORO[0]); q.linea(a + 5, 67 + y0, a + 22, 69 + y0, ORO[0]);
    });
    for (const d of [-5, 6]) t.pezzo(NERO, q => { q.ellisse(a + d, 68 + y0, 5, 5, ORO[1]); q.ellisse(a + d - 0.5, 67.5 + y0, 4, 4, ORO[0]); q.rett(a + d - 3, 65 + y0, 3, 1, ORO[2]); q.rett(a + d - 1, 66 + y0, 2, 4, ORO[1]); });
    if (barra > 1) { t.linea(a - 8, 84 + y0, a - 2, 92 + y0, NERO, 2); t.linea(a - 2, 92 + y0, a - 6, 100 + y0, NERO, 2); t.linea(a - 6, 100 + y0, a, 108 + y0, NERO); t.linea(h + 14, 50 + k, h + 20, 58 + k, NERO); }
    if (barra > 2) { t.linea(a + 6, 102 + y0, a + 20, 110 + y0, NERO, 2); t.linea(a + 20, 110 + y0, a + 24, 122 + y0, NERO, 2); t.linea(a - 24, 104 + y0, a - 19, 117 + y0, NERO, 2); t.linea(h - 3, 32 + k, h + 2, 40 + k, NERO, 2); t.linea(h + 2, 40 + k, h - 1, 52 + k, NERO); t.pezzo(NERO, q => q.rett(a - 26, 122 + y0, 7, 6, '#1a1c34')); }
    braccio([a + 32, 80 + y0], mano, true);
    if (pugno === 2) for (const [u, v, l] of [[-22, 4, 8], [16, 2, 9], [-15, -5, 5], [22, -7, 5]]) { t.pezzo(NERO, q => { q.rett(mano[0] + u, Math.min(T - 7, mano[1] + 12 + v), l, 6, PIETRA[0][0]); q.rett(mano[0] + u, Math.min(T - 7, mano[1] + 12 + v), l, 1, PIETRA[0][1]); }); }
    return t;
  };
  // Cade come cadono le torri: si spezza a metà, poi resta un mucchio, con il mantello sopra e la porta ancora in piedi
  const macerie = resta => {
    const t = new Tela(184, 184), T = ALTA - 14, sasso = (u, v, l, h, c) => t.pezzo(NERO, q => { q.rett(u, v, l, h, PIETRA[c % 3][0]); q.rett(u, v, l, 2, PIETRA[c % 3][1]); q.rett(u, v + h - 2, l, 2, '#525780'); });
    if (resta) { const g = torre(3)({ spenta: true, giu: 24, capo: [-6, 8], mano: [136, 122], palmo: false, dietro: [28, 122] }); t.incolla(posato(g.ruotata(-10, 84, T), T, -8)); }
    else {
      t.pezzo(NERO, q => { q.poligono([[14, T], [24, T - 12], [44, T - 20], [62, T - 34], [88, T - 38], [112, T - 26], [136, T - 16], [152, T]], '#525780'); });
      for (const [u, v, l, h] of [[18, 10, 18, 9], [38, 18, 16, 9], [58, 30, 18, 9], [122, 14, 18, 9], [104, 24, 16, 9], [136, 7, 14, 7], [28, 5, 16, 5], [60, 20, 14, 9]]) sasso(u, T - v, l, h, u);
      t.pezzo(NERO, q => { q.poligono([[78, T], [78, T - 42], [84, T - 52], [98, T - 52], [104, T - 42], [104, T]], '#a9b0d6'); q.poligono([[82, T], [82, T - 40], [87, T - 47], [95, T - 47], [100, T - 40], [100, T]], '#14111c'); });
      t.pezzo(NERO, q => { q.poligono([[20, T], [30, T - 13], [46, T - 24], [62, T - 38], [78, T - 30], [76, T - 14], [64, T - 6], [52, T]], STOFFA[0]); q.poligono([[20, T], [30, T - 13], [46, T - 24], [50, T - 12], [40, T]], STOFFA[1]); q.linea(62, T - 36, 70, T - 12, STOFFA[2]); q.linea(20, T - 1, 52, T - 1, ORO[0], 2); });
      for (const [u, v] of [[112, 2], [122, 3]]) t.pezzo(NERO, q => { q.ellisse(u, T - v, 5, 2.4, ORO[1]); q.ellisse(u, T - v - 1, 5, 2.4, ORO[0]); q.rett(u - 2, T - v - 2, 4, 1, ORO[2]); });
    }
    return t;
  };
  const polvere = (t, n) => { for (const [u, v, r] of [[30, 132, 12], [150, 130, 13], [60, 124, 10], [124, 122, 11], [92, 134, 14], [16, 136, 7], [168, 136, 7]].slice(0, n)) { t.ellisse(u, v, r, r * 0.7, '#8f96ac'); t.ellisse(u - 2, v - 2, r * 0.6, r * 0.4, '#b4bbcb'); } return t; };
  for (const barra of [1, 2, 3]) {
    const f = torre(barra), male = { chiusi: true, mano: [132, 92], palmo: false, dietro: [24, 98] };
    const pose = {
      fermo: [{}, { giu: 1, onda: 1, mano: [146, 107] }, { giu: 2, onda: 2, mano: [146, 109], capo: [0, 1], dietro: [30, 110] }, { giu: 1, onda: 1, mano: [146, 108] }].map(f),
      attacco: [{ x: -3, onda: 2, palmo: false, mano: [128, 84], dietro: [26, 104] }, { x: -6, giu: 1, onda: 3, palmo: false, pugno: 1, mano: [110, 34], dietro: [22, 100], capo: [-3, 0] }, { x: 0, onda: -2, palmo: false, pugno: 1, mano: [142, 40], dietro: [28, 102], capo: [3, 0] },
        { x: 6, giu: 5, onda: -5, palmo: false, pugno: 2, mano: [156, 118], dietro: [34, 107], capo: [5, 3] }, { x: 6, giu: 5, onda: -4, palmo: false, pugno: 2, mano: [156, 120], dietro: [34, 108], capo: [5, 3] }, { x: 2, giu: 2, palmo: false, mano: [148, 114], dietro: [31, 107] }].map(f),
      colpito: [{ x: -5, onda: 4, capo: [-4, 1], ...male }, { x: -2, onda: 2, capo: [-2, 0], ...male, mano: [138, 98] }].map(f),
      morte: [f({ x: -4, spenta: true, capo: [-3, 1], ...male }), polvere(f({ x: -2, giu: 8, spenta: true, capo: [-7, 4], mano: [134, 114], palmo: false, dietro: [26, 114] }), 3), polvere(macerie(true), 5), polvere(macerie(false), 7), polvere(macerie(false), 2), macerie(false)],
    }, foglio = new Tela(184 * 6, (ALTA - SU) * 4);
    Object.values(pose).forEach((fila, r) => fila.forEach((q, c) => { for (let y = SU; y < ALTA; y++) for (let x = 0; x < 184; x++) { const k = q.leggi(x, y); if (k) foglio.punto(c * 184 + x, r * (ALTA - SU) + y - SU, k); } }));      // largo più che alto: sopra ai merli non resta vuoto, e il nome ci sta
    salva('torre' + ['', '', '-2', '-3'][barra], foglio);
  }

  require('./disegna-cima-sfondi.js')({ Tela, Scena, STILI, figura, salva, dado, mura, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, DESTRA, TUTTA, LATO_STANZA });
  return { mura, posato, portinaio, stilePortinaio };
};
