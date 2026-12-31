// Il Mezzanino: l'Entità, chi è stato rapito, i nemici del guardaroba e il segno delle mosse da finire. Lo chiama disegna.js, dopo la cima: da solo non disegna niente.
module.exports = kit => {
  const { Tela, STILI, figura, salva, striscia, dado, NERO, cima: { posato, portinaio, stilePortinaio } } = kit;
  const { spegni } = require('./tinte.js'), C = Math.cos, S = Math.sin, RAD = Math.PI / 180;
  // Il nero dell'Entità è uno solo, ovunque arrivi: piatto, con un orlo netto. PALLIDO è l'unica luce che ha
  const BUIO = '#0e0c16', ORLO = '#6c6694', PALLIDO = '#dcd8ec', CARTA = ['#f0e6cc', '#b8a88c', '#a8323a'];
  // Un foglio con quante righe si vuole, sei fotogrammi per riga. via: le righe vuote da togliere in cima, perché il nome sopra ai nemici sta alto quanto il fotogramma
  const foglio = (nome, l, a, righe, via = 0) => { const t = new Tela(l * 6, (a - via) * righe.length); righe.forEach((r, j) => r.forEach((f, i) => t.incolla(f.t || f, i * l, j * (a - via) - via))); salva(nome, t); };
  // Un pezzo del suo nero: niente contorno scuro, ma il suo orlo
  const nero = (t, disegna) => t.pezzo(ORLO, disegna);
  // Una catena lungo una spezzata: anelli di fronte e di taglio, uno sì e uno no
  const catena = (t, punti, [c, s] = ['#8a8ca4', '#4c4e66'], salta = 0) => {
    let n = 0;
    for (let i = 0; i + 1 < punti.length; i++) {
      const [[x0, y0], [x1, y1]] = [punti[i], punti[i + 1]], d = Math.hypot(x1 - x0, y1 - y0), quanti = Math.max(1, Math.round(d / 3));
      for (let k = 0; k < quanti; k++, n++) { if (salta && n % salta === 0) continue; const x = Math.round(x0 + (x1 - x0) * k / quanti), y = Math.round(y0 + (y1 - y0) * k / quanti); t.rett(x - 2, y - 2, 5, 5, NERO); t.rett(x - 1, y - 1, 3, 3, n % 2 ? s : c); if (n % 2 === 0) t.rett(x, y, 1, 1, NERO); }
    }
  };

  /* --- L'Entità: la figura del Portinaio, senza colori e senza volto, più alta del dovuto. Si vedono solo le chiavi e il registro ----- */
  const LE = 200, AE = 140, FIANCO = 84, TIRA = 2.15, SUOLO = 129;
  const GIU = y => (y <= FIANCO ? y : FIANCO + (y - FIANCO) * TIRA);       // dalla vita in giù si allunga
  const SENZA_VOLTO = { ...stilePortinaio, baffoni: undefined };
  const sagoma = ({ braccio, largo = 1, via, scia, senzaChiavi, ...posa }) => {
    STILI.portinaio = SENZA_VOLTO;
    const tutto = portinaio(posa).t, nuda = figura('portinaio', posa).t, t = new Tela(LE, AE), corpo = new Tela(LE, AE), cose = new Tela(LE, AE), L = tutto.l, X = x => Math.round(57 + (x - 57) * largo) + 6;
    delete STILI.portinaio;
    const PELLE = ['#d0b4a0', '#8c7064'], CHIARI = ['#ffffff', '#fff0b0', '#ffe08a', '#d8dcea'], [mx, my] = [posa.mano[0] * 1.75 + 18, posa.mano[1] * 1.75 + 26];
    for (let y = 0; y < AE; y++) for (let x = 0; x < L; x++) {      // il corpo si allunga e, quando serve, si gira di taglio come un foglio
      const da = y <= FIANCO ? y : Math.round(FIANCO + (y - FIANCO) / TIRA); if (da < L && nuda.leggi(x, da)) for (let k = X(x); k <= X(x + 1) - (largo >= 1 ? 1 : 0); k++) corpo.punto(k, y, BUIO);
    }
    const GHIERA = { '#8e2c40': '#38344e', '#5c1a2c': '#262338', '#fbf4e4': '#6c668c' };
    tutto.px.forEach((c, i) => {
      if (!c || c === nuda.px[i]) return;
      const x = i % L, y = Math.floor(i / L); if (PELLE.includes(c)) { corpo.punto(X(x), y, BUIO); return; }
      const registro = Math.hypot(x - (posa.dietro[0] * 1.75 + 18 - 2), (y - (posa.dietro[1] * 1.75 + 24)) * 0.8) < 17 && Math.hypot(x - mx, y - my) > 14;
      if (senzaChiavi && !registro) return;
      cose.punto(X(x), y, c === NERO ? BUIO : GHIERA[c] || (registro ? '#5c5678' : CHIARI.includes(c) ? '#a49ec4' : '#6c668c'));
    });
    if (braccio) corpo.pezzo(BUIO, q => braccio(q));
    t.incolla(corpo); t.incolla(cose);
    if (braccio) { const sopra = new Tela(LE, AE); braccio(sopra); sopra.px.forEach((c, i) => { if (c) t.px[i] = c; }); }
    t.contorno(ORLO);
    if (scia) { const [da, a, r] = scia; for (let g = da; g <= a; g++) { const k = (g - da) / (a - da), n = Math.round(9 * S(k * Math.PI)); for (let j = 0; j < n; j++) t.rett(Math.round(66 + C(g * RAD) * (r - j)), Math.round(72 - S(g * RAD) * (r - j)), 1, 2, j < 3 ? PALLIDO : ORLO); } }
    return t;
  };
  // Il braccio che si allunga: nero e piatto, con dita troppo lunghe. pugno: si è chiuso su qualcuno
  const allungato = (u, v, { spalla = [74, 60], gomito, pugno, apre = 1 } = {}) => q => {
    const g = gomito || [(spalla[0] + u) / 2, (spalla[1] + v) / 2 + 7]; q.linea(...spalla, ...g, BUIO, 9); q.linea(...g, u, v, BUIO, 7);
    if (pugno) { q.ellisse(u + 5, v, 8, 7, BUIO); for (const d of [-4, 0, 4]) q.linea(u + 5, v + d, u + 11, v + d + 2, BUIO, 3); }
    else for (const [a, l] of [[-52, 15], [-24, 20], [2, 21], [27, 18], [70, 11]]) { const r = a * apre * RAD, m = [u + 3 + C(r) * l * 0.55, v + S(r) * l * 0.55]; q.linea(u, v, ...m, BUIO, 5); q.linea(...m, m[0] + C(r + 0.35) * l * 0.5, m[1] + S(r + 0.35) * l * 0.5, BUIO, 3); }
  };
  {
    const s = sagoma, male = { mano: [31, 24], dietro: [12, 27], arma: -40 };
    // Se ne va di taglio, come un foglio girato: resta una riga, poi una chiave per terra
    const taglio = (l, chiave) => { const t = new Tela(LE, AE); if (l) nero(t, q => q.poligono([[63 - l, 26], [63 + l, 22], [63 + l, SUOLO], [63 - l, SUOLO]], BUIO)); if (chiave) { const y = SUOLO - 3; t.pezzo(NERO, q => { q.ellisse(84, y - 2, 6, 5, '#a49ec4'); q.rett(90, y - 3, 16, 3, '#a49ec4'); q.rett(99, y, 3, 4, '#a49ec4'); q.rett(104, y, 3, 3, '#a49ec4'); }); t.ellisse(84, y - 2, 3, 2, BUIO); } return t; };
    foglio('entita', LE, AE, [
      [0, 1, 1, 0].map((g, i) => s({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [36, 20 + g], dietro: [14, 31 + g], arma: -84 + [0, 5, 9, 5][i] })),
      [
        s({ x: -1, busto: -2, mano: [20, 22], dietro: [15, 31], piedi: [15, 26], arma: 130, stretto: 0.6 }),
        s({ x: -2, giu: 1, busto: -3, mano: [18, 17], dietro: [14, 31], piedi: [14, 27], arma: 150, stretto: 0.6 }),
        s({ x: 2, giu: 1, busto: 3, mano: [31, 16], dietro: [14, 30], piedi: [15, 30], arma: 60, scia: [40, 125, 56], stretto: 0.5 }),
        s({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 31], dietro: [13, 32], piedi: [14, 32], arma: -14, scia: [-32, 78, 58], stretto: 0.6 }),
        s({ x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [36, 32], dietro: [13, 32], piedi: [14, 32], arma: -20, stretto: 0.6 }),
        s({ x: 1, giu: 1, busto: 1, mano: [36, 23], dietro: [14, 32], piedi: [16, 28], arma: -58, stretto: 0.7 })],
      [s({ x: -3, busto: -3, testa: [-2, 1], ...male, piedi: [16, 25] }), s({ x: -1, busto: -1, testa: [-1, 1], mano: [33, 26], dietro: [13, 30], piedi: [17, 26], arma: -66 })],
      [s({ x: -2, busto: -3, testa: [-2, 0], ...male, arma: -50 }), s({ x: -2, busto: -3, testa: [-2, 0], ...male, arma: -60, largo: 0.62 }), s({ x: -2, busto: -3, ...male, arma: -70, largo: 0.28, senzaChiavi: true }), taglio(3), taglio(1, true), taglio(0, true)],
      // prende: apre il braccio, lo allunga fino in fondo alla stanza, chiude la mano e torna con qualcuno
      [
        s({ x: -1, busto: -1, testa: [0, 1], mano: [30, 24], dietro: [14, 30], arma: -80, senzaChiavi: true }),
        s({ x: -1, busto: -2, mano: [28, 20], dietro: [14, 30], piedi: [15, 26], arma: 90, senzaChiavi: true, braccio: allungato(96, 44, { apre: 0.6 }) }),
        s({ x: 2, busto: 3, mano: [30, 22], dietro: [14, 30], piedi: [15, 30], arma: 0, senzaChiavi: true, braccio: allungato(136, 66, { spalla: [80, 62] }) }),
        s({ x: 3, giu: 1, busto: 4, testa: [1, 1], mano: [31, 24], dietro: [13, 31], piedi: [14, 32], arma: 0, senzaChiavi: true, braccio: allungato(168, 84, { spalla: [84, 64], apre: 1.1 }) }),
        s({ x: 3, giu: 1, busto: 4, testa: [1, 1], mano: [31, 24], dietro: [13, 31], piedi: [14, 32], arma: 0, senzaChiavi: true, braccio: allungato(168, 84, { spalla: [84, 64], pugno: true }) }),
        s({ x: 0, busto: 0, mano: [31, 25], dietro: [14, 31], arma: 0, senzaChiavi: true, braccio: allungato(100, 78, { pugno: true, gomito: [92, 84] }) })],
    ]);
  }

  /* --- Chi è stato rapito: John e Jane come sono sempre stati, con meno colore. Un braccio, o mezzo viso, non è più loro --------------- */
  const smorza = s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'string' && v[0] === '#' ? spegni(v, { sat: 0.6, luce: 1.16, tinta: [0.97, 0.97, 1.08], rosso: 0.8 }) : v]));
  const K = 1, LC = 64, DX = 8, DY = 0, ARIA = { k: K, lato: LC, dx: DX, dy: DY }, SCIA = { scia: '#8a84b8' };
  STILI.corrottoLui = { ...smorza(STILI.john), ...ARIA, ...SCIA }; STILI.corrottoLei = { ...smorza(STILI.jane), ...ARIA };
  const rapito = lei => ({ libero = 0, spezzata = 0, catena: fili, ...posa }) => {
    // libero: da 0 a 1, quanto se n'è già andato il nero. spezzata: la catena si è aperta, e gli anelli volano
    const f = figura(libero >= 1 ? 'liberoOra' : lei ? 'corrottoLei' : 'corrottoLui', posa), t = f.t;
    if (libero >= 1) return f;
    const p = { x: 0, giu: 0, busto: 0, testa: [0, 0], mano: [31, 31], dietro: [15, 31], ...posa }, m = lei ? 4 : 5, sx = 22 + p.x + p.busto, sy = 22 + p.giu, P = (u, v) => [u * K + DX, v * K + DY], [hx, hy] = P(sx + 1 + p.testa[0], sy - 9 + p.testa[1]), [nx, ny] = P(sx, sy), [ax, ay] = P(...p.mano), [bx, by] = P(...p.dietro);
    if (!lei && libero < 0.7) {                 // il braccio della spada, dalla spalla fino alle dita, e una lingua di nero che sale sul collo
      const da = P(sx + m - 1, sy + 1), g = [(da[0] + ax) / 2 - 1, (da[1] + ay) / 2 + 2], a = libero ? [(g[0] + ax) / 2, (g[1] + ay) / 2] : [ax, ay];
      nero(t, q => { if (!libero) q.linea(...da, ...g, BUIO, 6); q.linea(...g, ...a, BUIO, 5); q.linea(...(libero ? a : g), ax, ay, BUIO, 4); q.rett(ax - 2, ay - 2, 5, 5, BUIO); for (const [u, v] of [[3, -2], [4, 0], [3, 2]]) q.linea(ax + 1, ay + v, ax + u, ay + v + 1, BUIO); });
      if (!libero) { t.poligono([[da[0] - 5, da[1] - 4], [da[0] + 3, da[1] - 4], [da[0] + 2, da[1] + 4], [da[0] - 1, da[1] + 1], [da[0] - 3, da[1] + 6], [da[0] - 4, da[1]]], BUIO); t.linea(da[0] - 5, da[1] - 4, da[0] - 5, da[1], ORLO); t.linea(da[0] - 3, da[1] + 6, da[0] - 1, da[1] + 2, ORLO); }
    }
    if (libero < 0.7) {                         // un occhio: una macchia piatta, con dentro un punto chiaro che non guarda nessuno
      if (lei) { t.poligono([[hx + 2, hy - 6], [hx + 7, hy - 5], [hx + 7, hy + 5], [hx + 4, hy + 7], [hx + 3, hy + 3], [hx + 1, hy + 1], [hx + 3, hy - 2]], BUIO); t.linea(hx + 3, hy + 3, hx + 4, hy + 6, ORLO); t.linea(hx + 1, hy + 1, hx + 3, hy - 2, ORLO); t.rett(hx + 4, hy, 2, p.chiusi ? 1 : 2, PALLIDO); }
      else { t.rett(hx + 3, hy - 2, 4, 5, BUIO); t.rett(hx + 4, hy + 3, 2, 2, BUIO); t.rett(hx + 4, hy, 2, p.chiusi ? 1 : 2, PALLIDO); }
    }
    if (lei && libero < 0.4) {                  // a lei il nero esce dalla manica dell'arco
      const da = P(sx + m - 1, sy + 1), g = [(da[0] + ax) / 2 - 1, (da[1] + ay) / 2 + 2]; nero(t, q => { q.linea(...g, ax, ay, BUIO, 4); q.rett(ax - 2, ay - 2, 5, 5, BUIO); });
    }
    // il collare, la catena che torna da chi la tiene, e il tagliando con il suo numero
    const terra = 46, giri = fili || [[nx - m, ny], [nx - m - 5, ny + 9], [nx - m - 9, terra - 8], [nx - m - 11, terra - 1], [2, terra - 1]];
    if (!spezzata) catena(t, giri);
    t.pezzo(NERO, q => { q.rett(nx - m, ny - 3, m * 2, 3, '#8a8ca4'); q.rett(nx - m, ny - 1, m * 2, 1, '#4c4e66'); });
    if (spezzata < 2) { const [tx, ty] = [nx + (lei ? 0 : -1), ny + 2]; t.linea(tx + 2, ny - 1, tx + 2, ty + 1, CARTA[1]); t.pezzo(NERO, q => { q.rett(tx, ty + 1, 5, 7, CARTA[0]); q.rett(tx, ty + 8, 5, 1, CARTA[1]); }); t.rett(tx + 2, ty + 1, 1, 1, NERO); if (lei) { t.rett(tx + 1, ty + 3, 3, 1, CARTA[2]); t.rett(tx + 1, ty + 4, 1, 1, CARTA[2]); t.rett(tx + 2, ty + 5, 1, 1, CARTA[2]); t.rett(tx + 1, ty + 6, 3, 1, CARTA[2]); } else { t.rett(tx + 2, ty + 3, 1, 4, CARTA[2]); t.rett(tx + 3, ty + 4, 1, 1, CARTA[2]); } }
    if (spezzata) for (const [u, v, k] of [[-16, 3, 1], [-12, -8, 0], [-20, -3, 0], [-9, 12, 1], [-22, 9, 1], [12, -9, 0], [15, 2, 1]]) { const d = spezzata === 1 ? 0.75 : 1.3, X = Math.max(2, Math.round(nx + u * d)), Y = Math.min(terra - 1, Math.round(ny + v * d + (spezzata - 1) * 12)); t.rett(X - 2, Y - 2, 5, 5, NERO); t.rett(X - 1, Y - 1, 3, 3, k ? '#4c4e66' : '#b4b8d0'); if (!k) t.rett(X, Y, 1, 1, NERO); }
    if (spezzata === 1) for (const [u, v] of [[-9, -5], [-11, 2], [-6, -9]]) t.linea(nx - 6 + u / 3, ny + v / 3, nx - 6 + u, ny + v, '#ffffff');
    if (libero < 0.4) t.contorno(ORLO);         // finché è suo ha addosso il suo stesso orlo: contro il muro di notte si vede, e si capisce di chi è
    return f;
  };
  const inGinocchio = { giu: 9, piedi: [9, 14] };
  for (const lei of [false, true]) {
    const r = rapito(lei); STILI.liberoOra = { ...(lei ? STILI.jane : STILI.john), ...ARIA };
    const fermo = [0, 1, 1, 0].map((g, i) => r({ giu: g, testa: [0, i === 2 ? 2 : 1], ...(lei ? { mano: [32, 30 + g], dietro: [16, 32 + g] } : { mano: [31, 32 + g], dietro: [15, 32 + g], arma: 30 - g * 4 }) }));
    const colpi = lei ? [{ mano: [33, 23], corda: 3, freccia: true, dietro: [28, 25] }, { x: -1, busto: -1, mano: [35, 21], corda: 7, freccia: true, dietro: [26, 23], piedi: [15, 27] }, { x: -1, giu: 1, busto: -2, mano: [36, 21], corda: 12, freccia: true, dietro: [22, 23], piedi: [14, 28] }, { x: -1, giu: 1, busto: -2, mano: [37, 21], corda: 0, dietro: [11, 24], piedi: [14, 28] }, { x: -1, busto: -1, mano: [36, 22], corda: 0, dietro: [11, 26], piedi: [15, 27] }, { mano: [34, 26], dietro: [14, 30] }]
      : [{ x: -1, busto: -2, mano: [16, 21], dietro: [28, 29], piedi: [15, 26], arma: 130 }, { x: -2, giu: 1, busto: -3, mano: [13, 19], dietro: [28, 27], piedi: [14, 27], arma: 150 }, { x: 2, giu: 1, busto: 3, mano: [31, 18], dietro: [14, 29], piedi: [15, 30], arma: 50, scia: [40, 140, 24] }, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [34, 34], dietro: [12, 30], piedi: [14, 32], arma: -20, scia: [-40, 75, 24] }, { x: 3, giu: 3, busto: 4, testa: [1, 1], mano: [33, 36], dietro: [12, 31], piedi: [14, 32], arma: -32 }, { x: 1, giu: 1, busto: 1, mano: [32, 33], piedi: [16, 28], arma: 20 }];
    const chino = (g, altro = {}) => r({ ...inGinocchio, busto: 2, testa: [2, 2 + g], mano: [31, 40], dietro: [17, 41], arma: lei ? 60 : -8, chiusi: true, ...altro });
    foglio(lei ? 'corrotto-lei' : 'corrotto-lui', LC, LC, [
      fermo, colpi.map(r),
      [r({ x: -3, busto: -3, testa: [-2, 1], mano: [30, 24], dietro: [10, 25], piedi: [16, 25], arma: 100, chiusi: true }), r({ x: -1, busto: -1, testa: [-1, 1], mano: [30, 28], dietro: [13, 29], piedi: [17, 26], arma: 80, chiusi: true })],
      [r({ x: -2, busto: -3, testa: [-2, 0], mano: [31, 25], dietro: [11, 25], arma: 40, chiusi: true }), r({ giu: 5, busto: -2, testa: [-1, 2], mano: [29, 36], dietro: [13, 36], piedi: [14, 28], arma: -20, chiusi: true }), chino(1), chino(2, { busto: 4, testa: [4, 4] }), chino(2, { busto: 5, testa: [5, 5] }), chino(2, { busto: 5, testa: [5, 5] })],
      // inginocchia (0-3) e poi inGinocchio, che si ripete (3-5)
      [r({ x: -1, giu: 3, busto: -2, testa: [-1, 2], mano: [30, 32], dietro: [13, 34], piedi: [15, 27], arma: 10, chiusi: true }), r({ giu: 7, piedi: [11, 20], busto: 1, testa: [1, 2], mano: [31, 38], dietro: [15, 39], arma: -8, chiusi: true }), chino(0), chino(0), chino(1), chino(0)],
      // siRialza: punta la mano e torna su
      [chino(0), r({ giu: 7, piedi: [11, 24], busto: 3, testa: [2, 1], mano: [33, 38], dietro: [17, 39], arma: lei ? 60 : 4 }), r({ giu: 3, busto: 1, testa: [0, 1], mano: [32, 33], dietro: [15, 34], piedi: [15, 28], arma: 24 }), fermo[0]],
      // spezza: tira, tira ancora, la catena salta, il nero si stacca, e sotto c'è chi conosci
      [chino(0, { chiusi: true }), r({ giu: 4, busto: 3, testa: [2, 0], mano: [33, 28], dietro: [18, 29], piedi: [13, 29], arma: lei ? 60 : 60, chiusi: true, catena: [[25, 26], [14, 26], [2, 28]] }), r({ giu: 1, busto: -2, testa: [-1, -1], mano: [35, 18], dietro: [8, 20], piedi: [14, 30], arma: lei ? 60 : 80, spezzata: 1, libero: 0.2 }), r({ busto: -1, testa: [0, 0], mano: [34, 24], dietro: [11, 26], piedi: [15, 28], arma: 66, spezzata: 2, libero: 0.5 }), r({ giu: 1, testa: [0, 1], mano: [32, 31], dietro: [15, 32], libero: 1, chiusi: true }), r({ mano: lei ? [32, 30] : [31, 31], dietro: lei ? [16, 32] : [15, 31], arma: 58, libero: 1 })],
      // apre: comincia la mossa di sempre e si ferma lì, con la mano tesa, ad aspettare che qualcuno la finisca
      lei ? [{ mano: [33, 24], dietro: [20, 26] }, { busto: -1, mano: [35, 20], corda: 6, freccia: true, dietro: [26, 23] }, { busto: 0, mano: [34, 15], corda: 9, freccia: true, dietro: [24, 19], testa: [0, -1] }, { busto: 1, testa: [1, 0], mano: [30, 30], dietro: [14, 30] }, { busto: 2, testa: [1, 0], mano: [38, 24], dietro: [13, 31], piedi: [16, 28] }, { busto: 2, testa: [1, 1], mano: [38, 25], dietro: [13, 32], piedi: [16, 28] }].map(r)
        : [{ busto: -2, mano: [18, 26], dietro: [24, 30], arma: 170, piedi: [15, 27] }, { x: 1, busto: 2, giu: 2, mano: [28, 34], arma: 200, dietro: [14, 28], piedi: [14, 30] }, { x: 2, busto: 3, giu: 2, mano: [35, 31], arma: 10, dietro: [12, 29], piedi: [14, 31], scia: [-60, 40, 22] }, { x: 1, busto: 2, giu: 1, mano: [33, 33], arma: -30, dietro: [13, 31], piedi: [15, 30] }, { x: 1, busto: 1, giu: 1, testa: [1, 0], mano: [30, 36], arma: -60, dietro: [33, 25], piedi: [16, 29] }, { x: 1, busto: 1, giu: 1, testa: [1, 1], mano: [30, 36], arma: -60, dietro: [34, 26], piedi: [16, 29] }].map(r),
    ]);
    delete STILI.liberoOra;
  }
  delete STILI.corrottoLui; delete STILI.corrottoLei;

  /* --- Lucchetto: ottone e ruggine, chiuso su qualcosa. Nel buco della chiave c'è chi guarda ------------------------------------------ */
  const lucchetto = ({ x = 0, su = 0, giu = 0, apre = 0, gira = 0, occhio = 0, chiuso, g = 0, terra = 108 }) => {
    const t = new Tela(96, 116), a = 46 + x, b = terra - su, h = 41 - giu, l = 25 + giu / 3, y = b - 5 - h, [M, O, L, F] = ['#b4823a', '#74502a', '#ecc468', ['#7c86a0', '#4c546e', '#b8c2d8']];
    for (const [u, v] of [[-16, 0], [8, 0]]) t.pezzo(NERO, q => { q.rett(a + u, b - 7, 11, 7, F[1]); q.rett(a + u, b - 7, 11, 2, F[0]); });
    const arco = new Tela(96, 116);              // l'arco: si solleva, e girando si apre su un lato
    arco.pezzo(NERO, q => { for (let k = 0; k <= 180; k += 2) { const r = k * RAD; q.rett(a - 0.5 + C(r) * 15 - 3.5, y - 13 - apre - S(r) * 16 - 3.5, 7, 7, F[0]); } q.rett(a - 19, y - 13 - apre, 7, 16 + apre * (gira ? 0.2 : 1), F[0]); q.rett(a + 11, y - 13 - apre, 7, 16 + apre, F[0]); });
    for (let k = 0; k <= 180; k += 2) { const r = k * RAD; arco.rett(a - 1 + C(r) * 17 - 1, y - 14 - apre - S(r) * 18 - 1, 2, 2, k > 60 ? F[2] : F[0]); arco.rett(a - 0.5 + C(r) * 13 - 1, y - 12 - apre - S(r) * 14, 2, 2, F[1]); } arco.rett(a - 19, y - 13 - apre, 2, 12, F[2]); arco.rett(a - 14, y - 13 - apre, 2, 12, F[1]); arco.rett(a + 16, y - 13 - apre, 2, 13 + apre, F[1]);
    t.incolla(gira ? arco.ruotata(gira, a + 14, y) : arco);
    t.pezzo(NERO, q => { q.poligono([[a - l, y + 5], [a - l + 5, y], [a + l - 5, y], [a + l, y + 5], [a + l, y + h - 6], [a + l - 6, y + h], [a - l + 6, y + h], [a - l, y + h - 6]], M);
      q.poligono([[a - l, y + 5], [a - l + 5, y], [a - l + 9, y], [a - l + 6, y + h], [a - l, y + h - 6]], O); q.rett(a - l + 6, y, l * 2 - 11, 3, L); q.rett(a - l + 7, y + h - 4, l * 2 - 13, 4, O); q.rett(a + l - 3, y + 6, 2, h - 14, L); });
    for (const [u, v] of [[-l + 10, 6], [l - 9, 6], [-l + 10, h - 10], [l - 9, h - 10]]) { t.rett(a + u - 1, y + v, 4, 4, O); t.rett(a + u - 1, y + v, 3, 3, L); }
    for (const [u, v, m] of [[-13, h - 16, 5], [12, 11, 4], [15, h - 18, 3]]) { t.rett(a + u, y + v, m, 2, '#8e4a2c'); t.rett(a + u + 1, y + v + 2, m - 2, 1, '#8e4a2c'); }        // la ruggine
    const cx = a + 2, cy = y + h * 0.42; t.pezzo(NERO, q => { q.ellisse(cx, cy + 3, 13, 14 - giu / 3, F[1]); q.ellisse(cx, cy + 2, 11, 12 - giu / 3, F[0]); });
    t.ellisse(cx, cy - 2, 6, 6, BUIO); t.poligono([[cx - 3, cy + 1], [cx + 3, cy + 1], [cx + 5, cy + 11 - giu / 3], [cx - 5, cy + 11 - giu / 3]], BUIO);
    if (chiuso) t.rett(cx - 3, cy - 2, 7, 2, '#ffd45a'); else { t.rett(cx - 1 + occhio, cy - 5, 4, 6, '#ffd45a'); t.rett(cx + 1 + occhio, cy - 4, 2, 3, '#fff6d0'); }
    return g ? posato(t.ruotata(g, a, b - 20, 9, -12), terra - 1) : t;
  };
  foglio('lucchetto', 96, 116, [
    [{}, { giu: 1 }, { giu: 2, occhio: -1 }, { giu: 1 }].map(lucchetto),
    [{ x: -3, giu: 6 }, { x: -4, giu: 2, su: 4, apre: 9, gira: -14 }, { x: 4, su: 8, apre: 8, gira: -24 }, { x: 12, giu: 10, apre: 0, chiuso: true }, { x: 12, giu: 7, chiuso: true }, { x: 5, giu: 2 }].map((p, i) => { const t = lucchetto(p); if (i === 3) for (const [u, v] of [[32, -8], [37, -2], [-32, -8], [-37, -2]]) t.linea(56 + u, 106 + v, 56 + u * 1.12, 106 + v * 1.7, '#ffffff', 2); return t; }),
    [{ x: -5, giu: 3, chiuso: true, apre: 3 }, { x: -2, giu: 1, chiuso: true }].map(lucchetto),
    [{ x: -4, giu: 2, chiuso: true, apre: 4 }, { x: -3, su: 4, apre: 12, gira: -22, chiuso: true }, { x: 0, apre: 14, gira: -40, g: -28, chiuso: true }, { x: 2, apre: 12, gira: -58, g: -66, chiuso: true }, { x: 2, apre: 10, gira: -64, g: -88, chiuso: true }, { x: 2, apre: 10, gira: -64, g: -88, chiuso: true }].map(lucchetto),
  ], 18);

  /* --- Spazzola: cammina sulle setole, tiene su il manico come un collo di cigno, e nel buco per appenderla ha l'occhio ------------------ */
  const spazzola = ({ x = 0, su = 0, giu = 0, collo = [0, 0], setole = 0, chiuso, polvere = 0, luce }) => {
    const t = new Tela(72, 72), a = 26 + x, b = 60 - su, y = b - 14 + giu, [M, O, L] = ['#96503a', '#5e2e2a', '#cc7e54'], [hx, hy] = [a + 27 + collo[0], y - 31 + collo[1]];
    t.pezzo(NERO, q => { for (let i = 0; i < 19; i++) { const u = a - 17 + i * 2, s = Math.round(setole * (0.4 + i / 20) + (i % 3) - 1); q.linea(u, y + 2, u + s, b - (i % 2), i % 4 === 0 ? '#a89878' : i % 2 ? '#f0e6cc' : '#d8caa8', 2); } });
    t.pezzo(NERO, q => { q.linea(hx + 2, hy + 6, hx + 6, hy + 12, '#c03c48', 2); q.linea(hx + 6, hy + 12, hx + 3, hy + 18, '#c03c48', 2); });      // il laccio per appenderla
    const n = [[a + 10, y - 4], [a + 19, y - 9], [hx - 5, hy + 13], [hx - 1, hy + 4]];                // il manico, curvo come un collo
    t.pezzo(NERO, q => { for (let k = 0; k <= 24; k++) { const v = k / 24, w = 1 - v, P = i => w ** 3 * n[0][i] + 3 * w * w * v * n[1][i] + 3 * w * v * v * n[2][i] + v ** 3 * n[3][i], m = 3.6 - v * 1.2; q.ellisse(P(0), P(1), m, m, M); } });
    for (let k = 3; k <= 22; k++) { const v = k / 24, w = 1 - v, P = i => w ** 3 * n[0][i] + 3 * w * w * v * n[1][i] + 3 * w * v * v * n[2][i] + v ** 3 * n[3][i]; t.rett(P(0) - 2, P(1) - 1, 1, 2, L); t.rett(P(0) + 1, P(1) + 1, 1, 1, O); }
    t.pezzo(NERO, q => { q.poligono([[a - 20, y], [a - 17, y - 7], [a - 7, y - 10], [a + 8, y - 9], [a + 19, y - 4], [a + 20, y + 1], [a + 16, y + 4], [a - 16, y + 4]], M); q.linea(a - 15, y - 6, a + 8, y - 8, L, 2); q.rett(a - 17, y + 2, 34, 3, O); });
    t.pezzo(NERO, q => { q.ellisse(hx + 1, hy, 8, 7, M); q.linea(hx - 5, hy - 3, hx, hy - 6, L, 2); q.rett(hx - 3, hy + 5, 8, 1, O); }); t.ellisse(hx + 2, hy, 4, 4, BUIO); if (chiuso) t.rett(hx, hy, 5, 1, '#ffd45a'); else { t.rett(hx + 2, hy - 2, 3, 4, luce ? '#ffffff' : '#ffd45a'); t.rett(hx + 3, hy - 1, 1, 2, '#fff6d0'); }
    for (const u of [-10, 1]) { t.rett(a + u, y - 4, 4, 3, '#e0b050'); t.rett(a + u + 1, y - 3, 1, 1, O); }        // due viti
    if (polvere) for (const [u, v, r] of [[60, 55, 3], [65, 49, 3], [57, 46, 2], [67, 57, 2], [62, 41, 2]].slice(0, polvere)) { t.poligono([[u, v - r - 1], [u + r, v], [u, v + r + 1], [u - r, v]], '#fff0b0'); t.rett(u - 1, v - 1, 2, 2, '#ffffff'); }
    return t;
  };
  const stesa = (g, dx) => posato(spazzola({ chiuso: true }).ruotata(g, 32, 42, dx, g > -60 ? 3 : 0), 60);
  foglio('spazzola', 72, 72, [
    [{}, { giu: 1, setole: 1 }, { giu: 1, setole: 2, collo: [0, 1] }, { setole: 1 }].map(spazzola),
    [{ x: -3, giu: 2, collo: [-7, 1], setole: -3 }, { x: -4, giu: 1, collo: [-12, 2], setole: -5, luce: true }, { x: 1, su: 3, collo: [2, 1], setole: 3, luce: true, polvere: 1 }, { x: 5, giu: 2, collo: [5, 8], setole: 6, luce: true, polvere: 3 }, { x: 5, giu: 2, collo: [4, 7], setole: 4, polvere: 5 }, { x: 2, collo: [1, 2], setole: 2, polvere: 2 }].map(spazzola),
    [{ x: -4, giu: 1, collo: [-9, 4], setole: -4, chiuso: true }, { x: -2, collo: [-4, 2], setole: -2, chiuso: true }].map(spazzola),
    [spazzola({ x: -4, collo: [-10, 5], setole: -4, chiuso: true }), spazzola({ x: -3, giu: 3, collo: [-2, 9], setole: 6, chiuso: true }), stesa(-50, 3), stesa(-110, 11), stesa(-172, 6), stesa(-172, 6)],
  ]);

  /* --- Ombrello: dimenticato aperto. Sotto alla cupola è sempre buio, e da lì guarda. apre: da 0, chiuso, a 1 ------------------------------ */
  const ombrello = ({ x = 0, su = 0, g = 0, apre = 1, chiuso, onda = 0, via }) => {
    const t = new Tela(108, 108), a = 52, b = 99, [P, O, L] = ['#7a3a68', '#4a2246', '#b4689c'], m = 7 + 30 * apre, alto = 26 + (1 - apre) * 14, orlo = 47 + (1 - apre) * 14, su0 = orlo - alto;
    const occhi = [], bastone = q => { q.linea(a, su0 + 6, a, b - 9, '#8a6a44', 3); for (let k = 0; k <= 180; k += 6) q.rett(a + 6 - C(k * RAD) * 7 - 1.5, b - 9 + S(k * RAD) * 7 - 1.5, 4, 4, k > 120 ? '#e0b050' : '#8a6a44'); q.rett(a - 1, su0 + 10, 1, 48, '#c4985e'); };
    if (apre > 0.5) { t.pezzo(NERO, q => q.ellisse(a, orlo + 1, m - 2, 9 * apre + 1, '#1c1226')); if (!chiuso) for (const u of [4, 14]) occhi.push([a + u, orlo + 2, 5, 4, '#ffe08a'], [a + u + 3, orlo + 3, 2, 3, '#ffffff']); else for (const u of [4, 14]) occhi.push([a + u, orlo + 4, 5, 1, '#ffe08a']); }
    t.pezzo(NERO, bastone);
    // la cupola: quattro spicchi con l'orlo smerlato, uno strappato
    const n = 4, cupola = q => {
      const giro = []; for (let i = 0; i <= 12; i++) { const k = Math.PI * i / 12; giro.push([a - C(k) * m, orlo - S(k) ** 0.8 * alto]); }
      const smerlo = []; for (let i = n; i > 0; i--) { const d = a - m + m * 2 * i / n, e = a - m + m * 2 * (i - 1) / n; smerlo.push([d, orlo + 2], [d - (d - e) * 0.25, orlo - 3 * apre + onda], [d - (d - e) * 0.75, orlo - 3 * apre + onda]); }
      q.poligono([...giro, ...smerlo], P);
      q.poligono([...giro.slice(0, 7), [a - m * 0.1, su0], [a - m * 0.5, orlo - 1], [a - m, orlo]], O);
      q.poligono([[a, su0], [a + m * 0.45, orlo - alto * 0.55], [a + m * 0.52, orlo - 2], [a + m * 0.05, orlo - 3]], L);
      for (const u of [-0.5, 0, 0.5]) q.linea(a, su0, a + m * u, orlo, u < 0 ? '#2e1430' : O);
    };
    t.pezzo(NERO, cupola); for (const o of occhi) t.rett(...o);
    if (apre > 0.5) { t.poligono([[a + m * 0.62, orlo - 9], [a + m * 0.8, orlo - 5], [a + m * 0.72, orlo + 1], [a + m * 0.6, orlo]], '#1c1226'); t.linea(a + m * 0.5, orlo - 3, a + m * 0.92, orlo + 7, NERO, 3); t.linea(a + m * 0.5, orlo - 3, a + m * 0.92, orlo + 7, '#a8aebe'); }       // la stecca rotta
    t.pezzo(NERO, q => { q.rett(a - 1, su0 - 8, 3, 9, '#a8aebe'); q.rett(a - 1, su0 - 8, 1, 9, '#e4e8f4'); });
    if (apre < 0.5) { t.pezzo(NERO, q => q.rett(a - m - 0.5, orlo - 12, m * 2 + 1, 3, '#e0b050')); if (!chiuso) t.rett(a + 2, orlo - 20, 4, 3, '#ffe08a'); }
    const r = g ? t.ruotata(g, a, 64, x, -su) : t.ruotata(0, a, 64, x, -su); return via ? posato(r, 99) : r;
  };
  foglio('ombrello', 108, 108, [
    [{}, { su: 1, onda: 1 }, { su: 2, onda: 2, g: 2 }, { su: 1, onda: 1 }].map(ombrello),
    [{ x: -4, su: 1, g: -10 }, { x: -6, su: 2, g: 34, apre: 0.25 }, { x: 0, su: 4, g: 74, apre: 0.05 }, { x: 10, su: 2, g: 84, apre: 0.1 }, { x: 4, su: 2, g: 50, apre: 0.8 }, { x: 1, g: 14 }].map(ombrello),
    [{ x: -6, g: -16, chiuso: true, onda: 3 }, { x: -2, g: -7, chiuso: true, onda: 1 }].map(ombrello),
    [{ x: -6, g: -18, chiuso: true, onda: 3 }, { x: -4, su: 6, g: -40, chiuso: true, apre: 0.8 }, { x: -2, g: -80, apre: 0.7, chiuso: true, via: true }, { x: 0, g: -112, chiuso: true, via: true, apre: 0.9 }, { x: 0, g: -118, chiuso: true, via: true, apre: 0.9 }, { x: 0, g: -118, chiuso: true, via: true, apre: 0.9 }].map(ombrello),
  ]);

  /* --- Chiave Smarrita: vola di punta, e si gira a ogni rumore di porta. Il nastro ha ancora il suo cartellino ------------------------------ */
  const chiave = ({ x = 0, y = 0, g = 16, coda = 0, chiuso, scia, terra }) => {
    const k = new Tela(64, 64), t = new Tela(64, 64), [M, O, L] = ['#7eb0b4', '#44707c', '#dcf6f2'], b = 26;
    k.pezzo(NERO, q => { q.rett(26, b - 2, 30, 4, M); q.rett(26, b - 2, 30, 1, L); q.rett(26, b + 1, 30, 1, O); q.rett(28, b - 4, 4, 8, M); q.rett(28, b - 4, 1, 8, L); });
    k.pezzo(NERO, q => { q.rett(44, b + 1, 4, 9, M); q.rett(50, b + 1, 5, 11, M); q.rett(44, b + 1, 1, 9, L); q.rett(50, b + 1, 1, 11, L); q.rett(46, b + 8, 2, 2, O); q.rett(53, b + 4, 2, 3, BUIO); });
    k.pezzo(NERO, q => { for (const [u, v] of [[-7, 0], [2, -7], [2, 7]]) q.ellisse(17 + u, b + v, 6, 6, M); q.ellisse(18, b, 8, 8, M); });
    for (const [u, v] of [[-8, -3], [0, -10], [0, 4]]) k.rett(17 + u, b + v, 4, 1, L); k.ellisse(18, b, 5, 5, BUIO);
    if (chiuso) k.rett(16, b, 6, 1, '#ffb0c0'); else { k.rett(18, b - 2, 3, 4, '#ff7a94'); k.rett(19, b - 1, 1, 2, '#ffffff'); }
    const fine = k.ruotata(g, 30, b, x, y); if (terra) return posato(fine, 45);
    const r = g * RAD, [u, v] = [30 + x - C(r) * 20, b + y - S(r) * 20];
    t.pezzo(NERO, q => { q.linea(u, v, u - 5, v + 7 + coda, '#d8b04a', 2); q.linea(u - 5, v + 7 + coda, u - 3, v + 13 + coda, '#d8b04a', 2); }); t.pezzo(NERO, q => { q.rett(u - 6, v + 13 + coda, 7, 8, CARTA[0]); q.rett(u - 4, v + 16 + coda, 3, 1, CARTA[2]); q.rett(u - 4, v + 18 + coda, 3, 1, '#8a8098'); });
    if (scia) for (const [d, l] of [[-7, 14], [0, 20], [7, 12]]) t.linea(4, b + y + d, 4 + l, b + y + d, d ? '#7eb0b4' : '#ffffff');
    t.incolla(fine); return t;
  };
  foglio('chiave-smarrita', 64, 64, [
    [{}, { y: -2, g: 12, coda: 1 }, { y: -3, g: 8, coda: 2 }, { y: -1, g: 12, coda: 1 }].map(chiave),
    [{ x: -3, y: -3, g: -30, coda: 2 }, { x: -4, y: -4, g: -62, coda: 3 }, { x: 0, y: 0, g: 4, coda: -2, scia: true }, { x: 6, y: 2, g: 0, coda: -4, scia: true }, { x: 4, y: 0, g: 30, coda: -2 }, { x: 1, y: -1, g: 20 }].map(chiave),
    [{ x: -4, y: -2, g: -46, chiuso: true, coda: 3 }, { x: -2, y: -1, g: -18, chiuso: true, coda: 1 }].map(chiave),
    [{ x: -4, y: -4, g: -60, chiuso: true, coda: 3 }, { x: -3, y: -6, g: -150, chiuso: true }, { x: -1, y: 4, g: -250, chiuso: true }, { g: -340, terra: true, chiuso: true }, { g: 0, terra: true, chiuso: true }, { g: 0, terra: true, chiuso: true }].map(chiave),
  ]);

  /* --- Manichino: il busto del sarto, con le braccia di legno e un ferro da stiro. Sopra al collo non c'è mai stato niente --------------------- */
  const manichino = ({ x = 0, giu = 0, busto = 0, dx: destra = [84, 70], sx: sinistra = [22, 70], ferro = 0, caldo, capo = 0, crolla }) => {
    const t = new Tela(120, 120), a = 48 + x, s = a + busto, y = 34 + giu, [dx, sx] = [destra, sinistra].map(([u, v]) => [u, Math.min(88, v + 10)]), T = 107, [P, O, L] = ['#b48c80', '#785660', '#dcbca8'], [W, WO, WL] = ['#8a5838', '#56342a', '#c08a58'];
    const palla = (q, u, v, r) => { q.ellisse(u, v, r, r, W); q.rett(u - r + 2, v - r + 1, r, 1, WL); };
    const arto = (da, a1, piega, dietro) => { const g = [(da[0] + a1[0]) / 2 + piega[0], (da[1] + a1[1]) / 2 + piega[1]]; for (const [p, q1] of [[da, g], [g, a1]]) t.pezzo(NERO, q => { q.linea(...p, ...q1, dietro ? WO : W, 7); if (!dietro) q.linea(p[0], p[1] - 2, q1[0], q1[1] - 2, WL); }); for (const p of [da, g]) t.pezzo(NERO, q => palla(q, ...p, 4.5)); t.pezzo(NERO, q => { palla(q, ...a1, 5); }); };
    // il piede di ghisa e l'asta
    t.pezzo(NERO, q => { for (const u of [-20, 20]) { q.linea(a, T - 14, a + u * 0.6, T - 8, '#4c546e', 4); q.linea(a + u * 0.6, T - 8, a + u, T - 3, '#4c546e', 4); q.ellisse(a + u, T - 2, 3, 3, '#7c86a0'); } q.linea(a, T - 14, a, T - 4, '#4c546e', 4); q.ellisse(a, T - 2, 3, 3, '#7c86a0'); });
    t.pezzo(NERO, q => { q.rett(a - 3, y + 50, 6, T - 14 - y - 50, W); q.rett(a - 3, y + 50, 1, T - 14 - y - 50, WL); q.rett(a - 6, T - 22, 12, 4, W); });
    arto([s - 14, y + 14], sx, [-6, 2], true);
    t.pezzo(NERO, q => {                        // il busto, di tela
      q.poligono([[s - 8, y + 2], [s + 8, y + 2], [s + 18, y + 9], [s + 19, y + 20], [a + 11, y + 34], [a + 17, y + 46], [a + 14, y + 53], [a - 15, y + 53], [a - 18, y + 46], [a - 11, y + 34], [s - 18, y + 20], [s - 18, y + 9]], P);
      q.poligono([[s - 8, y + 2], [s - 18, y + 9], [s - 18, y + 20], [a - 11, y + 34], [a - 18, y + 46], [a - 15, y + 53], [a - 7, y + 53], [a - 4, y + 34], [s - 9, y + 20], [s - 8, y + 8]], O);
      q.linea(s + 14, y + 9, s + 16, y + 19, L, 2); q.linea(a + 9, y + 35, a + 14, y + 47, L, 2);
    });
    for (let i = 0; i < 9; i++) t.rett(s + 4 + (a - s) * i / 9 + (i > 3 ? -1 : 0), y + 6 + i * 5, 1, 3, '#4c3844');       // la cucitura in mezzo
    for (const [u, v] of [[-6, 18], [9, 14], [11, 24]]) { t.linea(s + u, y + v, s + u + 4, y + v - 4, '#e4e8f4'); t.rett(s + u + 4, y + v - 6, 2, 2, '#d8463c'); }             // gli spilli
    t.pezzo(NERO, q => q.rett(a - 15, y + 52, 30, 4, W)); t.rett(a - 14, y + 52, 26, 1, WL);
    t.pezzo(NERO, q => { q.rett(s - 6 + capo / 2, y - 4, 13, 7, O); q.rett(s - 5 + capo / 2, y - 7, 11, 4, W); q.rett(s - 1 + capo, y - 12, 4, 6, W); palla(q, s + 1 + capo, y - 14, 4.5); });         // il pomo di legno al posto della testa
    t.pezzo(NERO, q => { q.linea(s - 7, y + 3, s - 11, y + 13, '#e8c040', 4); q.linea(s - 11, y + 13, s - 9 + busto / 2, y + 38, '#e8c040', 4); q.linea(s + 8, y + 3, s + 11, y + 12, '#e8c040', 4); q.linea(s + 11, y + 12, s + 10, y + 27, '#e8c040', 4); }); for (let i = 0; i < 7; i++) t.rett(s - 12 + i / 3, y + 14 + i * 3, 2, 1, '#6a4a20'); for (let i = 0; i < 4; i++) t.rett(s + 10, y + 13 + i * 3, 2, 1, '#6a4a20');       // il metro
    if (crolla) return t;
    { const [u, v] = dx, r = new Tela(120, 120), [F, FO, FL] = caldo ? ['#e0602c', '#a83a24', '#ffc05a'] : ['#6c7690', '#434b64', '#b8c2d8'];      // il ferro: quando carica diventa rosso
      r.pezzo(NERO, q => { q.poligono([[u - 9, v + 8], [u + 13, v + 8], [u + 22, v + 17], [u - 11, v + 17]], F); q.rett(u - 11, v + 15, 33, 3, FO); q.linea(u - 7, v + 9, u + 12, v + 9, FL, 2); }); r.pezzo(NERO, q => { q.rett(u - 6, v, 3, 9, WO); q.rett(u + 7, v, 3, 9, WO); q.rett(u - 8, v - 2, 20, 4, W); q.rett(u - 8, v - 2, 20, 1, WL); });
      t.incolla(ferro ? r.ruotata(ferro, u, v) : r); }
    arto([s + 15, y + 14], dx, [3, 5]);
    return t;
  };
  const smontato = (g, dx) => posato(manichino({ crolla: true, sx: [34, 78] }).ruotata(g, 48, 90, dx, g > -60 ? -14 : -24), 106);
  foglio('manichino', 120, 120, [
    [{}, { giu: 1, dx: [84, 71], sx: [22, 71] }, { giu: 1, dx: [83, 72], sx: [21, 72], capo: 1 }, { dx: [84, 71], sx: [22, 71] }].map(manichino),
    [{ busto: -3, dx: [70, 44], sx: [20, 60], ferro: -20, caldo: true, capo: -1 }, { busto: -6, dx: [54, 18], sx: [18, 52], ferro: -46, caldo: true, capo: -2 }, { x: 3, busto: 4, dx: [84, 24], sx: [24, 60], ferro: 10, caldo: true }, { x: 6, busto: 9, giu: 5, dx: [90, 86], sx: [22, 54], caldo: true, capo: 2 }, { x: 6, busto: 9, giu: 5, dx: [90, 86], sx: [22, 56], capo: 2 }, { x: 2, busto: 3, giu: 2, dx: [86, 76], sx: [22, 66] }].map((p, i) => { const t = manichino(p); if (i === 3) for (const [u, v] of [[-14, -3], [23, -5], [-17, -9], [20, -11]]) t.linea(90 + u, 104 + v, 90 + u * 1.2, 104 + v * 1.6, '#ffffff', 2); return t; }),
    [{ x: -3, busto: -7, dx: [78, 54], sx: [16, 52], capo: -3, ferro: 24 }, { x: -1, busto: -3, dx: [82, 64], sx: [20, 62], capo: -1 }].map(manichino),
    [manichino({ x: -3, busto: -8, dx: [76, 52], sx: [14, 50], capo: -4, ferro: 30 }), manichino({ x: -2, busto: -5, giu: 4, dx: [80, 88], sx: [18, 84], capo: -4 }), smontato(-34, 14), smontato(-66, 34), smontato(-90, 42), smontato(-90, 42)],
  ], 14);

  /* --- Tagliando: la bocca è la riga dove si strappa. morde: quanto si apre ------------------------------------------------------------------ */
  const tagliando = ({ x = 0, su = 0, giu = 0, morde = 0, piega = 0, passo = 0, chiuso, g = 0, terra }) => {
    const t = new Tela(64, 80), a = 30 + x, b = 70 - su, [P, O, R, RS] = ['#f0e6cc', '#b8a88c', '#b03440', '#6e1c2c'], y = b - 45 + giu, m = 13, Z = y + 20;
    t.pezzo(NERO, q => { for (const [u, v] of [[-10, -passo], [4, passo]]) q.poligono([[a + u - 1, b - 6], [a + u + 7, b - 6], [a + u + 9 + v, b], [a + u + v, b]], O); });
    if (morde) t.pezzo(NERO, q => q.poligono([[a - m, Z + 1], [a - m + 1, Z - 1 - morde], [a + m + 1, Z - morde * 0.4], [a + m, Z + 2]], RS));
    const orlo = (Y, v) => Array.from({ length: m + 1 }, (_, i) => [a + m - i * 2, Y + (i % 2 ? v : 0)]);          // i denti della riga strappata
    t.pezzo(NERO, q => { q.poligono([[a - m, Z + 2], ...orlo(Z + 1, -3).reverse(), [a + m, Z + 2], [a + m + piega, b - 5], [a - m + piega, b - 5]], P); q.poligono([[a - m, Z + 3], [a - m + 3, Z + 3], [a - m + 3 + piega, b - 5], [a - m + piega, b - 5]], O); });
    const s = new Tela(64, 80);
    s.pezzo(NERO, q => { q.linea(a + 2, y + 2, a - 2, y - 7, '#a8703c', 2); q.linea(a - 2, y - 7, a - 10, y - 8 + piega / 2, '#a8703c', 2); q.linea(a - 10, y - 8 + piega / 2, a - 13, y - 2 + piega / 2, '#a8703c', 2); });       // lo spago nel buco: gli fa da ciuffo
    s.pezzo(NERO, q => { q.poligono([[a - m, y + 4], [a - m + 4, y], [a + m - 4, y], [a + m, y + 4], ...orlo(Z - 2, 3)], P); q.rett(a - m, y + 4, 3, 14, O); q.rett(a - m + 4, y, 18, 2, R); });
    s.ellisse(a + 3, y + 10, 6, 6, R); s.ellisse(a + 3, y + 10, 5, 5, NERO); if (chiuso) s.rett(a, y + 10, 7, 1, '#ffb0c0'); else { s.rett(a + 3, y + 7, 4, 6, '#ff7a94'); s.rett(a + 5, y + 8, 2, 3, '#ffffff'); }        // il buco dello spago è l'occhio
    t.incolla(morde ? s.ruotata(-morde * 2.6, a - m, Z - 1, 0, -morde / 5) : s);
    { const u = a - 6 + piega / 2, v = Z + 7; for (const k of [0, 7]) for (const [i, j, l, h] of [[0, 0, 2, 11], [4, 0, 2, 11], [0, 0, 6, 2], [0, 5, 6, 2], [0, 9, 6, 2]]) t.rett(u + k + i, v + j, l, h, R); }      // il numero: 88, che si legge anche allo specchio. Nella stanza i nemici sono girati, nel bestiario no
    const r = g ? t.ruotata(g, a, b - 20) : t; return terra ? posato(r, 69) : r;
  };
  foglio('tagliando', 64, 80, [
    [{}, { giu: 1, piega: 1 }, { giu: 1, piega: 2, morde: 1 }, { piega: 1 }].map(tagliando),
    [{ x: -3, giu: 3, piega: -2 }, { x: -4, piega: -4, morde: 8, g: -8 }, { x: 4, su: 5, piega: -3, morde: 15, g: 10, passo: 3 }, { x: 11, giu: 2, piega: -5, morde: 1, passo: 3 }, { x: 11, giu: 2, piega: -4, morde: 0, passo: 3 }, { x: 4, piega: -1, passo: 1 }].map(tagliando),
    [{ x: -4, piega: 5, g: -14, chiuso: true }, { x: -2, piega: 2, g: -5, chiuso: true }].map(tagliando),
    [{ x: -4, piega: 5, g: -14, chiuso: true }, { x: -3, su: 6, piega: 6, g: -40, chiuso: true }, { x: -4, su: 9, piega: -5, g: 14, chiuso: true }, { x: 0, g: 58, piega: 4, chiuso: true, terra: true }, { g: 90, chiuso: true, terra: true, morde: 3 }, { g: 90, chiuso: true, terra: true, morde: 3 }].map(tagliando),
  ]);

  /* --- La Guardarobiera: dietro alla testa ha le grucce, a raggiera come l'aureola di una santa. In mano l'asta per arrivare ai ganci alti ------- */
  STILI.guardarobiera = {
    k: 1.75, lato: 136, dx: 24, dy: 36, largo: 5, braccia: 4, pelle: '#e8c8b0', pelleOmbra: '#a88070', capelli: '#dcd6e0', capelliLuce: '#ffffff', veste: '#2f5a78', vesteOmbra: '#1c3850', vesteLuce: '#6c9cbc', bracci: '#f0e8d8', cinta: '#e0b050', tunica: true,
    balza: ['#f0e8d8', '#e0b050'], grembiule: ['#f0e8d8', '#ffffff'], crocchia: '#e0b050', tavole: null, arma: 'nessuna', scia: '#ffe08a',
  };
  const guardarobiera = posa => {
    const f = figura('guardarobiera', posa), L = 136, t = new Tela(L, L), p = { x: 0, giu: 0, busto: 0, testa: [0, 0], arma: 78, ...posa }, px = (u, v) => [u * 1.75 + 24, v * 1.75 + 36], [mx, my] = px(...p.mano), [rx, ry] = px(...p.dietro), [hx, hy] = px(23 + p.x + p.busto + p.testa[0], 13 + p.giu + p.testa[1]);
    const storta = p.storta || 0;
    for (const g of [-186, -150, -114, -78, -42, -6]) {        // le grucce: la punta e il gancio stanno in fuori, come raggi
      const r = (g - 6 + storta * ((g + 200) % 5 - 2) * 0.7) * RAD, u = C(r), v = S(r), Q = (k, j) => [hx - 1 + u * k - v * j, hy - 2 + v * k + u * j];
      t.pezzo(NERO, q => { q.poligono([Q(13, -8), Q(26, -1), Q(26, 1), Q(13, 8)], '#94641f'); for (const j of [-1, 1]) q.linea(...Q(13, 8 * j), ...Q(26, j), '#e8bc5c', 2); q.linea(...Q(26, 0), ...Q(31, 0), '#e8bc5c', 2); q.linea(...Q(31, 0), ...Q(34, 4), '#e8bc5c', 2); });
      t.linea(...Q(15, -7), ...Q(25, -1), '#fff0b0');
    }
    t.incolla(f.t);
    t.pezzo(NERO, q => { for (const d of [3, 9]) q.ellisse(hx + d - 1, hy + 1, 3.4, 3.4, '#e0b050'); q.rett(hx - 8, hy, 7, 1, '#e0b050'); }); for (const d of [3, 9]) { t.ellisse(hx + d - 1, hy + 1, 2, 2, '#e8f4ff'); if (p.chiusi) t.rett(hx + d - 3, hy + 1, 4, 1, NERO); else t.rett(hx + d - 1, hy, 2, 3, '#1c3850'); }        // gli occhiali
    { const [bx, by] = px(22 + p.x + p.busto / 2, 30 + p.giu); for (const [u, v, n] of [[-1, 3, 0], [6, 7, 1], [1, 13, 2]]) { t.pezzo(NERO, q => q.rett(bx + u, by + v, 5, 6, n === 1 ? '#f4c8b8' : '#fff6dc')); t.rett(bx + u + 1, by + v + 2, 3, 1, CARTA[2]); } }      // i numeri appuntati sul grembiule
    if (p.numero) {                             // il tagliando che chiama: lo tiene in alto, e si vede da tutta la sala
      t.pezzo(NERO, q => { q.rett(rx - 9, ry - 22, 17, 20, '#fff6dc'); q.rett(rx - 9, ry - 22, 17, 3, CARTA[2]); q.rett(rx - 9, ry - 5, 17, 2, '#c8b898'); }); for (const [i, j, l, h] of [[-5, -16, 2, 5], [-5, -12, 5, 2], [-2, -16, 2, 9], [2, -16, 5, 2], [5, -15, 2, 4], [4, -11, 2, 4]]) t.rett(rx + 1 - i - l, ry + j, l, h, CARTA[2]);
      if (p.numero > 1) for (const [u, v] of [[-13, -25], [12, -25], [-15, -13], [14, -13], [0, -29]]) t.linea(rx + u, ry + v, rx + u * 1.35, ry + (v + 12) * 1.35 - 12, '#fff0b0', 2);
      t.pezzo(NERO, q => q.rett(rx - 3, ry - 5, 7, 7, '#e8c8b0'));
    }
    if (!p.senzaAsta) {
      const A = p.arma * RAD, Q = (k, j = 0) => [mx + C(A) * k - S(A) * j, my - S(A) * k - C(A) * j];
      t.pezzo(NERO, q => { q.linea(...Q(-30), ...Q(44), '#7a4e34', 3); }); t.linea(...Q(-28, 1), ...Q(42, 1), '#b8845c');
      t.pezzo(NERO, q => { q.linea(...Q(44), ...Q(50), '#e0b050', 4); q.linea(...Q(50), ...Q(55, 5), '#e0b050', 3); q.linea(...Q(55, 5), ...Q(53, 11), '#e0b050', 3); q.linea(...Q(53, 11), ...Q(47, 12), '#e0b050', 3); q.linea(...Q(40, -2), ...Q(40, 2), '#e0b050', 3); }); t.linea(...Q(51, 1), ...Q(55, 5), '#fff0b0');
      t.pezzo(NERO, q => { q.rett(mx - 3, my - 3, 7, 7, '#e8c8b0'); q.rett(mx - 3, my + 2, 7, 2, '#a88070'); });
    }
    return t;
  };
  {
    const p = guardarobiera, base = p({ mano: [30, 28], dietro: [14, 28], arma: 60, chiusi: true, cade: true, testa: [-1, 1], storta: 14 });
    foglio('guardarobiera', 136, 136, [
      [0, 1, 1, 0].map((g, i) => p({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 29 + g], dietro: [15, 32 + g], arma: 80 - [0, 1, 2, 1][i] })),
      [p({ x: -1, busto: -2, mano: [22, 22], dietro: [27, 28], arma: 118 }), p({ x: -2, giu: 1, busto: -3, mano: [19, 20], dietro: [27, 27], arma: 142 }), p({ x: 1, giu: 1, busto: 3, mano: [30, 19], dietro: [14, 30], arma: 58, scia: [40, 130, 26] }), p({ x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [32, 31], dietro: [13, 31], arma: 4, scia: [-20, 75, 28] }), p({ x: 2, giu: 2, busto: 4, testa: [1, 1], mano: [32, 32], dietro: [13, 31], arma: 0 }), p({ busto: 1, mano: [32, 30], dietro: [14, 32], arma: 46 })],
      [p({ x: -3, busto: -3, testa: [-2, 1], mano: [30, 25], dietro: [11, 26], arma: 96, chiusi: true, storta: 5 }), p({ x: -1, busto: -1, testa: [-1, 1], mano: [31, 28], dietro: [13, 30], arma: 86, chiusi: true, storta: 2 })],
      [p({ x: -2, busto: -3, testa: [-2, 0], mano: [30, 25], dietro: [11, 26], arma: 98, chiusi: true, storta: 8 }), p({ giu: 5, busto: -2, testa: [-1, 2], mano: [30, 35], dietro: [13, 36], arma: 56, chiusi: true, storta: 12 }), ...[[-35, 14], [-65, 34], [-90, 46], [-90, 46]].map(([g, dx]) => posato(base.ruotata(g, 62, 115, dx, -14), 116))],
      // chiama: alza un tagliando sopra a tutti e aspetta. Il fotogramma del segno è il terzo
      [p({ busto: -1, mano: [31, 30], dietro: [16, 29], arma: 82 }), p({ busto: -1, testa: [0, -1], mano: [31, 30], dietro: [13, 20], arma: 82, numero: 1 }), p({ busto: -1, testa: [0, -2], mano: [31, 29], dietro: [10, 11], arma: 84, numero: 2 }), p({ busto: -1, testa: [0, -2], mano: [31, 29], dietro: [10, 10], arma: 84, numero: 2 }), p({ busto: -1, testa: [0, -1], mano: [31, 29], dietro: [10, 11], arma: 84, numero: 1 }), p({ mano: [32, 30], dietro: [13, 24], arma: 81, numero: 1 })],
    ]);
  }
  delete STILI.guardarobiera;

  /* --- La mossa da finire. Due forme che non si confondono: forte è un cuneo pieno e pesante, con i denti, che pesta; leggera è un cerchio vuoto e sottile, con una piuma -- */
  const forte = (t, i) => {
    const y = [0, 1, 3, 1][i], R = '#d8432c', RL = '#ff9a3c', B = '#ffffff';
    t.pezzo(NERO, q => { q.poligono([[3, 3 + y], [9, 6 + y], [14, 1 + y], [19, 6 + y], [25, 3 + y], [24, 14 + y], [14, 26 + y], [4, 14 + y]], R); });
    t.poligono([[8, 10 + y], [20, 10 + y], [14, 21 + y]], RL); t.rett(13, 8 + y, 3, 7, B); t.rett(13, 17 + y, 3, 3, B);
    if (i === 2) for (const [u, v] of [[2, 24], [6, 28], [22, 28], [26, 24]]) t.rett(u - 1, v, 3, 2, RL);
  };
  const leggera = (t, i) => {
    const g0 = i * 30, A = '#7fc4ff', B = '#ffffff';
    for (let g = 0; g < 360; g += 2) { const n = (g + g0) % 120; if (n > 88) continue; const u = C(g * RAD), v = S(g * RAD); t.rett(Math.round(13.5 + u * 11.5) - 1, Math.round(15.5 + v * 11.5) - 1, 4, 4, NERO); }
    for (let g = 0; g < 360; g += 2) { const n = (g + g0) % 120; if (n > 88) continue; const u = C(g * RAD), v = S(g * RAD); t.rett(Math.round(13.5 + u * 11.5), Math.round(15.5 + v * 11.5), 2, 2, A); }
    t.pezzo(NERO, q => { q.linea(9, 21, 18, 10, B); q.poligono([[11, 17], [13, 11], [19, 8], [18, 14], [13, 18]], B); }); t.linea(11, 19, 17, 11, A);
  };
  striscia('apertura-forte', 28, 32, [0, 1, 2, 3].map(i => t => forte(t, i)));
  striscia('apertura-leggera', 28, 32, [0, 1, 2, 3].map(i => t => leggera(t, i)));
  // Gli stessi due segni grandi come un'icona, 13x13: forte, leggera, e la mossa lasciata aperta
  const TINTE = { w: '#ffffff', r: '#d8432c', o: '#ff9a3c', b: '#7fc4ff', d: '#6a708a', g: '#b4bbcb' };
  striscia('aperture-icone', 13, 13, [
    ['rr....r....rr', 'rrr..rrr..rrr', 'rrrrrrrrrrrrr', '.rrooowooorr.', '.rrooowooorr.', '.rrrooworrrr.', '..rroowoorr..', '...rroworr...', '...rrooorr...', '....rrwrr....', '.....rrr.....', '......r......', '.............'],
    ['....bbbbb....', '..bb.....bb..', '.b.......w.b.', '.b.....www.b.', 'b.....www...b', 'b....wwww...b', '.....www....b', 'b...www......', 'b...ww......b', '.b.w.......b.', '.bw........b.', '..bb.....bb..', '....bbbbb....'],
    ['....ddd......', '..dd.........', '.d.........d.', '.d.........d.', 'd....g.g....d', 'd.....g.....d', '.....g.g....d', 'd............', 'd...........d', '.d..........d', '.d.........d.', '..dd.....d...', '....ddd......'],
  ].map(r => t => t.scritta(0, 0, r, TINTE)));

  require('./disegna-mezzanino-sfondi.js')(kit);
};
