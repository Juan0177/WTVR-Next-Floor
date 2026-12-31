// "Cercasi personale": il Caporale, il caposquadra, l'avventizio e l'ufficio dove si firma. Lo chiama disegna.js, per ultimo: da solo non disegna niente.
module.exports = kit => {
  const { Tela, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, NERO } = kit;
  const CARTA = ['#f6ecd0', '#b8a486', '#b03038'], RAD = Math.PI / 180;
  // Un cartellino appeso per il foro in (x, y): due righe di scrittura e, se è già timbrato, il segno rosso. alto: quanto è lungo
  const cartellino = (q, x, y, l = 5, alto = 7, c = CARTA[0]) => { q.poligono([[x - l / 2, y + 1.6], [x - l / 4, y], [x + l / 4, y], [x + l / 2, y + 1.6], [x + l / 2, y + alto], [x - l / 2, y + alto]], c); q.rett(x - l / 2, y + alto - 0.6, l, 0.6, CARTA[1]); };
  const scritto = (q, x, y, l = 5, timbrato) => { q.rett(x - 0.3, y + 1, 0.6, 0.6, NERO); q.rett(x - l / 2 + 1, y + 2.8, l - 2, 0.6, '#6a5a50'); if (timbrato) q.rett(x - l / 2 + 1, y + 4.2, l - 2, 1.6, CARTA[2]); else q.rett(x - l / 2 + 1, y + 4.4, l - 3, 0.6, '#6a5a50'); };

  // Sei fotogrammi per riga. via: le righe vuote da togliere in cima, perché il nome sopra ai nemici sta alto quanto il fotogramma
  const foglio = (nome, l, a, righe, via = 0) => { const t = new Tela(l * 6, (a - via) * righe.length); righe.forEach((r, j) => r.forEach((q, i) => { const o = new Tela(l, a - via); o.incolla(q.t || q, 0, -via); t.incolla(o, i * l, j * (a - via)); })); salva(nome, t); };

  Object.assign(ARMI, {
    // Un timbro da ufficio grande come una mazza: il pomello di sopra, la gomma rossa dalla parte che colpisce. acceso: ha appena timbrato
    timbro(t, P, s, p) {
      const z = s.timbro;                        // quanto è grande
      t.pezzo(NERO, q => { q.linea(...P(-9 * z), ...P(15 * z), s.legno, 3); });
      t.pezzo(null, q => { q.linea(...P(-8 * z, -0.8), ...P(14 * z, -0.8), s.ferroLuce); });
      t.pezzo(NERO, q => { q.ellisse(...P(18.5 * z, -8.5 * z), 3.6 * z, 3.6 * z, s.pomo[0]); q.linea(...P(18.5 * z, -6 * z), ...P(18.5 * z, -2 * z), s.pomo[1], Math.round(3 * z)); });
      t.pezzo(NERO, q => {
        q.poligono([P(13.5 * z, -3 * z), P(23.5 * z, -3 * z), P(25 * z, 4 * z), P(12 * z, 4 * z)], s.ferro); q.poligono([P(12 * z, 4 * z), P(25 * z, 4 * z), P(25 * z, 7 * z), P(12 * z, 7 * z)], s.gomma[0]);
        q.linea(...P(14.5 * z, -2.4 * z), ...P(13.5 * z, 3 * z), s.ferroLuce); q.linea(...P(12 * z, 3.6 * z), ...P(25 * z, 3.6 * z), s.pomo[1]);
      });
      t.pezzo(null, q => { q.linea(...P(13 * z, 6.6 * z), ...P(24 * z, 6.6 * z), s.gomma[1]); const [a, b] = P(18 * z, -9.6 * z); q.rett(a - 1, b - 1, 2, 1, '#ffffff'); });
      if (p.acceso) t.pezzo(NERO, q => { for (const [d, f, r] of [[9, 9, 2], [28, 8, 2.4], [6, 5, 1.4], [31, 3, 1.4], [27, 12, 1.2]]) q.ellisse(...P(d * z, f * z), r, r, s.gomma[0]); });
    },
    // La cartellina rigida del caposquadra: molla in cima, il foglio delle presenze e la penna legata. La usa di piatto
    cartellina(t, P, s, p) {
      t.pezzo(NERO, q => { q.poligono([P(-1, -6), P(15, -6), P(15, 6), P(-1, 6)], s.legno); q.poligono([P(1, -4.6), P(12.6, -4.6), P(12.6, 4.6), P(1, 4.6)], CARTA[0]); q.poligono([P(12, -2.6), P(16, -2), P(16, 2), P(12, 2.6)], s.ferro); });
      t.pezzo(null, q => { for (const [d, l] of [[10.4, 3.4], [8.4, 1.6], [6.4, 3.4], [4.4, 0.4]]) q.linea(...P(d, -3.4), ...P(d, l), '#6a5a50'); for (const d of [10.4, 6.4]) q.rett(...P(d, 3.4), 1.4, 1.4, CARTA[2]); q.linea(...P(13, -1), ...P(15, -1), s.ferroLuce); });
      if (p.acceso) t.pezzo(null, q => { for (const [d, f, e, g] of [[16, -8, 18, -12], [17, 8, 19, 12], [11, 8, 11, 12]]) q.linea(...P(d, f), ...P(e, g), '#ffffff', 1.4); });
    },
    // La scopa che gli hanno dato: più alta di lui, con le setole consumate da una parte
    ramazza(t, P, s) {
      t.pezzo(NERO, q => q.linea(...P(-14), ...P(13), s.legno, 2)); t.pezzo(null, q => q.linea(...P(-13, -0.6), ...P(12, -0.6), '#c89a68'));
      t.pezzo(NERO, q => { q.poligono([P(12, -3), P(14, -5), P(21, -6), P(24, -2), P(22, 2), P(23, 6), P(14, 5), P(12, 3)], s.ferro); q.linea(...P(13.4, -4), ...P(13.4, 4), CARTA[2], 2); });
      t.pezzo(null, q => { for (const f of [-3, 0, 3]) q.linea(...P(16, f), ...P(20, f * 1.2), s.ferroOmbra); });
    },
  });
  // Il cappotto fino alle caviglie, aperto sul panciotto: spalle larghe, bavero di pelo, due file di bottoni
  ADDOSSO.davanti.cappottone = (t, { sx, sy, bx, by, m, p }, [c, ombra, luce, pelo, fodera]) => {
    const z = 43.4, v = p.busto * 0.4, a = bx - m - 4 - v, b = bx + m + 3;
    t.pezzo(NERO, q => {
      q.poligono([[sx - m - 2, sy - 2], [sx + m + 1, sy - 2], [bx + m, by], [b, z], [a, z], [bx - m, by]], c);
      q.poligono([[sx - m - 2, sy - 2], [sx - m + 2, sy - 2], [bx - m + 2, by], [a + 4, z], [a, z], [bx - m, by]], ombra);
      q.poligono([[sx + 2, sy + 2], [sx + 7, sy + 2], [bx + 4, by], [bx + 5, z], [bx + 1, z], [bx + 1, by]], fodera);
    });
    t.pezzo(null, q => { q.linea(sx + m - 0.4, sy, bx + m - 1, by, luce); q.linea(bx + m - 1, by, b - 1, z - 2, luce); q.linea(sx + 1.6, sy + 5, bx + 0.6, by, ombra); q.linea(bx + 0.6, by, bx + 0.6, z - 1, ombra); q.linea(a, z - 0.8, b, z - 0.8, ombra); for (const h of [4, 8, 12]) q.rett(sx + 3.6 - (sx - bx) * h / 21, sy + h, 1.2, 1.2, '#e8c060'); });
    t.pezzo(NERO, q => { q.poligono([[sx - m - 1, sy + 1], [sx - 6, sy - 4.6], [sx + 6, sy - 4.6], [sx + m, sy], [sx + m - 2, sy + 2], [sx + 5, sy], [sx + 2, sy + 5], [sx - 3, sy + 1.6], [sx - m + 1, sy + 3]], pelo[0]); });
    t.pezzo(null, q => { for (const [u, h] of [[-m + 1, 0.4], [-m + 3, -2], [-3, -0.6], [m - 4, -2], [m - 3, 0], [0, 1.6]]) q.rett(sx + u, sy + h, 1.8, 0.8, pelo[1]); });
  };
  // Gli assunti: una corda di traverso sul petto con i cartellini in fila, e il mazzo che pende dal suo anello, in vita
  const TINTE = ['#f6ecd0', '#e8d29c', '#f2dcc8', '#dccfae'];
  ADDOSSO.davanti.cartellini = (t, { bx, by, m, p }) => {
    const v = (p.onda || 0) % 2 * 0.5 - p.busto * 0.4, x = bx - m + 3, y = by;
    for (const [d, h, i, k] of [[-4.6, 0, 1, 0], [5, 1, 3, 1], [-2.2, 2.4, 2, 1], [2, 3, 0, 1]]) { t.pezzo(NERO, q => cartellino(q, x + d + v, y + h, 4.4, 7, TINTE[i])); t.pezzo(null, q => scritto(q, x + d + v, y + h, 4.4, k)); }
    t.pezzo(NERO, q => { q.ellisse(x, y - 0.4, 2.2, 2.2, '#c8ccd8'); q.ellisse(x, y - 0.4, 0.9, 0.9, NERO); });
  };
  ADDOSSO.davanti.cordata = (t, { sx, sy, m, p }) => {
    const v = (p.onda || 0) % 2 * 0.5, giu = i => sy + 5.6 + i * 1.9, A = i => sx - m + 1.4 + i * 4.4;
    t.pezzo(NERO, q => q.linea(sx - m - 1, sy + 3.6, sx + m - 0.5, sy + 10.6, '#8a5a34'));
    for (const i of [0, 1, 2, 3]) { t.pezzo(NERO, q => cartellino(q, A(i) + v, giu(i), 3.4, 5.6, TINTE[i])); t.pezzo(null, q => scritto(q, A(i) + v, giu(i), 3.4, i % 2)); }
  };
  // Il cronometro, appeso alla catena: corre sempre, anche quando sta fermo lui. mostra: lo alza davanti a tutti
  ADDOSSO.mano.cronometro = (t, { p }, [oro, luce, quadrante]) => {
    if (p.chiusi) return; const [x, y] = [p.dietro[0] - 0.5 - p.busto * 0.3, p.dietro[1] + (p.mostra ? -6 : 9)], g = -90 + [0, 90, 180, 270][p.ora || p.onda || 0], r = p.mostra ? 6 : 5;
    t.pezzo(NERO, q => { if (!p.mostra) q.linea(p.dietro[0], p.dietro[1], x, y - r, luce); q.rett(x - 1.2, y - r - 1.8, 2.4, 2, luce); q.rett(x + r * 0.6, y - r * 0.9, 1.6, 1.6, luce); q.ellisse(x, y, r, r, oro); });
    t.pezzo(null, q => { q.ellisse(x, y, r - 1.2, r - 1.2, quadrante); for (const k of [0, 90, 180, 270]) q.rett(x + Math.cos(k * RAD) * (r - 1.8) - 0.3, y + Math.sin(k * RAD) * (r - 1.8) - 0.3, 0.6, 0.6, '#6a5a50'); q.linea(x, y, x + Math.cos(g * RAD) * (r - 1.8), y + Math.sin(g * RAD) * (r - 1.8), CARTA[2], 0.8); q.rett(x - 0.4, y - 0.4, 0.8, 0.8, NERO); });
  };
  // La bombetta, troppo piccola per quella testa, con un cartellino infilato nel nastro
  ADDOSSO.testa.bombetta = (t, x, y, [c, ombra, luce, nastro]) => {
    t.pezzo(NERO, q => { q.ellisse(x - 0.5, y - 8, 5.6, 4.6, c); q.rett(x - 6, y - 8, 11, 3, c); q.rett(x - 6, y - 8, 3, 3, ombra); q.rett(x - 6, y - 7.4, 11, 1.8, nastro); q.poligono([[x - 9, y - 6.6], [x + 8, y - 6.6], [x + 9, y - 5.4], [x + 7, y - 4.6], [x - 8, y - 4.6], [x - 10, y - 5.4]], c); });
    t.pezzo(null, q => { q.linea(x - 8, y - 6.2, x + 7, y - 6.2, luce, 0.8); q.rett(x - 1, y - 12, 3.4, 0.8, luce); });
    t.pezzo(NERO, q => q.poligono([[x + 1.4, y - 11.6], [x + 5.4, y - 10.6], [x + 4.4, y - 6], [x + 0.6, y - 6.6]], CARTA[0])); t.pezzo(null, q => { q.linea(x + 2.2, y - 9.8, x + 4, y - 9.4, CARTA[2], 0.8); q.linea(x + 2, y - 8, x + 3.6, y - 7.6, '#6a5a50', 0.6); });
  };
  // Baffi a manubrio e un sorriso che non arriva mai agli occhi
  ADDOSSO.testa.manubrio = (t, x, y, [c, luce], chiusi) => {
    t.pezzo(null, q => { q.rett(x - 0.4, y - 2, 2.6, 0.9, c); q.rett(x + 3.6, y - 2, 2.6, 0.9, c); q.rett(x, y + 4.4, 5, chiusi ? 0.8 : 1.4, chiusi ? '#5c3a34' : '#ffffff'); });
    t.pezzo(NERO, q => { q.poligono([[x - 2.6, y + 1.6], [x - 1.4, y + 2.6], [x + 2.6, y + 2], [x + 6.4, y + 2.6], [x + 8, y + 1.2], [x + 7.6, y + 3.6], [x + 5.4, y + 4.4], [x + 2.6, y + 3.4], [x - 0.4, y + 4.4], [x - 2.8, y + 3.4]], c); q.linea(x + 0.4, y + 3, x + 2, y + 2.6, luce, 0.6); });
  };
  // Il fischietto sul suo cordino: appeso al collo, o tra i denti quando chiama. soffia: i tre segni del fischio
  ADDOSSO.testa.fischietto = (t, x, y, [cordino, latta, luce], chiusi, s) => {
    const b = s.soffia, [u, v] = b ? [x + 7, y + 3] : [x + 1.6, y + 14];
    t.pezzo(null, q => { q.linea(x - 3, y + 7, u - 1, v, cordino); q.linea(x + 4, y + 7, u + (b ? -1 : 1), v, cordino); });
    t.pezzo(NERO, q => { q.rett(u, v - 1, 4, 2, latta); q.ellisse(u + 0.6, v + 0.8, 1.8, 1.8, latta); }); t.rett(u, v - 1, 3, 0.8, luce);
    if (b) t.pezzo(null, q => { for (const [a, c, d, e] of [[6, -4, 8, -6], [7, -1, 10, -1], [6, 2, 8, 4]]) q.linea(u + a, v + c, u + d, v + e, '#ffffff'); });
  };
  // La giacca corta di chi comanda poco: le falde a metà coscia, con lo spacco dietro
  ADDOSSO.davanti.giacchetta = (t, { bx, by, m, p }, [c, ombra, luce]) => {
    const v = p.busto * 0.5; t.pezzo(NERO, q => { q.poligono([[bx - m, by], [bx + m, by], [bx + m + 1.6, by + 6], [bx + 2, by + 6], [bx + 1, by + 3], [bx, by + 6], [bx - m - 3 - v, by + 7]], c); q.poligono([[bx - m, by], [bx - m + 3, by], [bx - m + 1 - v, by + 6.6], [bx - m - 3 - v, by + 7]], ombra); });
    t.pezzo(null, q => { q.linea(bx + m - 0.4, by + 1, bx + m + 0.8, by + 5, luce); q.rett(bx - m + 1, by - 1, m * 2 - 1, 2, '#5c3c30'); q.rett(bx + 1, by - 1, 2, 2, '#e8c060'); });
  };
  // La tuta di uno più grande: spalle che cadono, cavallo alle ginocchia, orli arrotolati. Sul petto il numero, e basta
  ADDOSSO.davanti.tutona = (t, { sx, sy, bx, p }, [c, ombra, luce, risvolto]) => {
    const [d, a] = p.piedi, y = sy + 6;
    t.pezzo(NERO, q => {
      q.poligono([[sx - 5, sy], [sx - 2, sy - 2], [sx + 2, sy - 2], [sx + 4, sy], [bx + 6, 35], [a + 4, 42], [a - 2, 42], [bx + 1, 39], [d + 3, 42], [d - 4, 42], [bx - 7, 35]], c); q.poligono([[sx - 5, sy], [sx - 3, sy - 1], [bx - 4, 34], [d - 1, 42], [d - 4, 42], [bx - 7, 35]], ombra);
      q.rett(d - 4, 40, 7, 3, risvolto); q.rett(a - 2, 40, 7, 3, risvolto);
    });
    t.pezzo(null, q => { q.linea(sx + 3, sy + 1, bx + 5, 34, luce); q.linea(bx - 1, 36, bx + 3, 37, ombra); });
    t.pezzo(NERO, q => q.rett(Math.round(bx - 6 + p.busto / 2), y, 9, 7, CARTA[0])); ['xxx.xxx', 'x.x.x.x', 'xxx.xxx', 'x.x.x.x', 'xxx.xxx'].forEach((r, j) => [...r].forEach((k, i) => k === 'x' && t.punto(Math.round(bx - 5 + p.busto / 2) + i, y + 1 + j, CARTA[2])));
  };
  // Occhiaie, naso rosso e i capelli tagliati da qualcun altro
  ADDOSSO.testa.stanco = (t, x, y, [ciuffo, occhiaie], chiusi) => { t.pezzo(null, q => { q.rett(x + 1, y + 2, 1, 1, occhiaie); q.rett(x + 4, y + 2, 1, 1, occhiaie); q.rett(x + 1, y - 2, 2, 1, NERO); q.rett(x + 4, y - 1, 2, 1, NERO); q.rett(x + 2, y + 4, 3, 1, '#7a4c40'); }); t.pezzo(NERO, q => { q.rett(x - 2, y - 9, 1, 3, ciuffo); q.rett(x + 1, y - 10, 1, 4, ciuffo); }); };

  const LEGNO = { legno: '#7a4a2c', ferro: '#b8743c', ferroLuce: '#e8b070', pomo: ['#8e2c34', '#5c1c26'], gomma: ['#c8323c', '#ff8a80'] };
  const CAPPOTTO = { pelle: '#d8a080', pelleOmbra: '#9c6650', capelli: '#2c2228', capelliLuce: '#5a4650', veste: '#b08a48', vesteOmbra: '#745628', vesteLuce: '#dcb870', bracci: '#b08a48', gambe: '#3a3038', stivali: '#2a2028', cinta: '#e8c060', scia: '#ff9a8c' };
  Object.assign(STILI, {
    caporale: {
      k: 2, lato: 152, dx: 17, dy: 42, alto: 6, pelata: true, largo: 8, braccia: 6, ...CAPPOTTO, ...LEGNO, guanti: '#3a3038', polsini: '#745628', arma: 'timbro', timbro: 1,
      cappottone: ['#b08a48', '#745628', '#dcb870', ['#5c3c30', '#8a6048'], '#6a2430'], cordata: true, cartellini: 5, cronometro: ['#c89a34', '#fff0a8', '#fbf4e4'], bombetta: ['#3a2c34', '#241a22', '#6a5460', '#a83038'], manubrio: ['#2c2228', '#6a5460'],
    },
    caposquadra: {
      k: 1.35, lato: 84, dx: 8, dy: 11, largo: 6, braccia: 5, ...CAPPOTTO, capelli: '#8a4a2c', capelliLuce: '#c07848', guanti: null, polsini: '#745628', arma: 'cartellina', legno: '#7a4a2c', ferro: '#a4a9bd', ferroLuce: '#ffffff',
      giacchetta: ['#b08a48', '#745628', '#dcb870'], bavero: ['#5c3c30', '#8a6048'], alamari: '#e8c060', coppola: ['#3a2c34', '#241a22', '#a83038'], fischietto: ['#c8323c', '#c8ccd8', '#ffffff'], baffetti: '#5c2c1c', scia: '#fbf0d4',
    },
    avventizio: {
      k: 1, lato: 64, dx: 8, dy: 8, largo: 4, braccia: 4, pelle: '#e0c0a8', pelleOmbra: '#a88874', capelli: '#8a7460', capelliLuce: '#a89078', veste: '#6f8c98', vesteOmbra: '#465e6c', vesteLuce: '#a4c0c8', bracci: '#6f8c98', gambe: '#465e6c', stivali: '#4a3a38', cinta: '#465e6c',
      tutona: ['#6f8c98', '#465e6c', '#a4c0c8', '#8ca8b0'], stanco: ['#8a7460', '#94708a'], arma: 'ramazza', legno: '#8a5a38', ferro: '#d8b468', ferroOmbra: '#94743c', scia: '#e8e4d8',
    },
  });
  // alto: di quanto sta più su delle spalle di tutti; le gambe si allungano sotto al cappotto
  const f = (nome, { giu = 0, mano = [31, 31], dietro = [15, 31], ...p }) => { const h = STILI[nome].alto || 0; return figura(nome, { giu: giu - h, mano: [mano[0], mano[1] - h], dietro: [dietro[0], dietro[1] - h], ...p }); };
  // Il timbro si alza sopra a tutti, scende e lascia il segno. chiama: alza il cronometro, e il tempo di qualcuno comincia. Quando cade, il timbro cade su di lui
  const capo = nome => {
    const s = STILI[nome], steso = (g, dx, dy) => { s.arma = 'nessuna'; const r = f(nome, { mano: [30, 34], dietro: [13, 30], chiusi: true, cade: true, testa: [-1, 1] }).ruotata(g, 22, 45, dx, dy); s.arma = 'timbro'; return r; };
    const timbro = (r, x, y, g) => { const c = Math.cos(g * RAD), d = Math.sin(g * RAD); ARMI.timbro(r, (a, b = 0) => [x - c * a + d * b, y + d * a + c * b], s, {}); return r; };
    const preso = f(nome, { x: -3, busto: -3, testa: [-2, 1], mano: [34, 27], dietro: [8, 25], piedi: [16, 25], arma: 76, chiusi: true }), giu = steso(-90, 19, -5);
    const fermo = [0, 1, 1, 0].map((g, i) => f(nome, { giu: g, testa: [0, i === 2 ? 1 : 0], onda: i, mano: [39, 34 + g], dietro: [6, 26 + g], arma: 66 }));
    return [
      fermo,
      [
        f(nome, { x: -1, busto: -2, mano: [19, 24], dietro: [8, 29], piedi: [15, 26], arma: 122, onda: 1 }),
        f(nome, { x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [17, 20], dietro: [7, 28], piedi: [14, 27], arma: 142, onda: 1 }),
        f(nome, { x: 2, giu: 1, busto: 3, mano: [31, 22], dietro: [9, 28], piedi: [15, 30], arma: 66, scia: [40, 130, 27], onda: 2 }),
        f(nome, { x: 3, giu: 4, busto: 4, testa: [1, 1], mano: [35, 36], dietro: [6, 26], piedi: [14, 32], arma: -8, scia: [-20, 75, 27], onda: 3, acceso: true }),
        f(nome, { x: 3, giu: 4, busto: 4, testa: [1, 1], mano: [35, 36], dietro: [6, 26], piedi: [14, 32], arma: -8, onda: 3, acceso: true }),
        f(nome, { x: 1, giu: 1, busto: 1, mano: [37, 33], dietro: [6, 27], piedi: [16, 28], arma: 44, onda: 1 })],
      [preso, f(nome, { x: -1, busto: -1, testa: [-1, 1], mano: [37, 31], dietro: [8, 28], piedi: [17, 26], arma: 70, chiusi: true })],
      [preso, f(nome, { giu: 7, busto: -2, testa: [-1, 2], mano: [33, 34], dietro: [10, 34], piedi: [14, 28], arma: 70, chiusi: true }),
        timbro(steso(-35, 6, 0), 47, 13, -32), timbro(steso(-65, 14, -2), 50, 17, -18), timbro(giu, 50, 27, 8), giu],
      [fermo[0], ...[1, 2, 3, 1].map(ora => f(nome, { giu: -1, mano: [39, 33], dietro: [6, 14], mostra: true, arma: 66, ora })), fermo[0]],
    ];
  };
  foglio('caporale', 152, 152, capo('caporale'), 24);

  /* --- Il caposquadra: la giacca corta del capo, il berretto, il fischietto e la cartellina delle presenze. Comanda, e soprattutto fischia ------ */
  {
    const c = 'caposquadra', q = p => figura(c, p), fischia = (t, p) => { STILI[c].soffia = t; const r = q(p); STILI[c].soffia = false; return r; };
    foglio(c, 84, 84, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [33, 29 + g], dietro: [14, 32 + g], arma: 62 - g * 3 })),
      [
        fischia(true, { busto: -1, testa: [0, -1], mano: [27, 31], dietro: [13, 31], arma: 60 }),
        fischia(true, { x: -2, giu: 1, busto: -3, mano: [16, 23], dietro: [24, 24], piedi: [14, 27], arma: 138 }),
        q({ x: 2, giu: 1, busto: 3, mano: [31, 20], dietro: [13, 28], piedi: [15, 30], arma: 60, scia: [40, 130, 22] }),
        q({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 30], dietro: [12, 29], piedi: [14, 32], arma: -6, scia: [-20, 75, 22], acceso: true }),
        q({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 31], dietro: [12, 30], piedi: [14, 32], arma: -10 }),
        q({ x: 1, giu: 1, busto: 1, mano: [34, 30], piedi: [16, 28], arma: 36 })],
      colpito(c), caduta(c),
    ]);
  }

  /* --- L'avventizio: non ha ancora un nome, ha un numero. La tuta era di quello di prima ------ */
  {
    const c = 'avventizio', q = p => figura(c, p);
    foglio(c, 64, 64, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [1, i === 2 ? 1 : 0], mano: [35, 27 + g], dietro: [12, 34 + g], arma: 76 })),
      [
        q({ x: -1, busto: -1, mano: [27, 28], dietro: [19, 31], piedi: [16, 27], arma: 112 }),
        q({ x: -2, giu: 1, busto: -3, mano: [20, 24], dietro: [13, 30], piedi: [14, 27], arma: 132 }),
        q({ x: 1, giu: 1, busto: 2, mano: [30, 23], dietro: [21, 28], piedi: [15, 30], arma: 60, scia: [40, 130, 20] }),
        q({ x: 2, giu: 3, busto: 4, testa: [1, 1], mano: [33, 31], dietro: [24, 33], piedi: [14, 32], arma: -14, scia: [-30, 75, 20] }),
        q({ x: 2, giu: 3, busto: 4, testa: [2, 2], mano: [33, 32], dietro: [24, 34], piedi: [14, 32], arma: -20 }),
        q({ x: 1, giu: 1, busto: 1, testa: [1, 1], mano: [32, 30], dietro: [16, 32], piedi: [16, 28], arma: 40 })],
      colpito(c), caduta(c),
    ]);
  }
  for (const c of ['caporale', 'caposquadra', 'avventizio']) delete STILI[c];
  require('./disegna-quest-sfondi.js')(kit);
};
