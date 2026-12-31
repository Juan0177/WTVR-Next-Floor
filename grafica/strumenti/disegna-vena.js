// Gli sfondi della Vena: una galleria di miniera sotto al villaggio, con i puntelli, i binari e il filone di rune nella roccia. Lo chiama disegna.js, in fondo.
// Due stanze: "vena" è il primo scontro, con le lanterne e un filo di rune; "vena-fondo" è l'ultimo, dove il filone è largo quanto la parete. Lontano e vicino sono gli stessi
module.exports = ({ Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA }) => {
  const DESTRA = SINISTRA + TUTTA, LEGNO = ['#94684a', '#bc8c60', '#5e3e30', '#7a5440'], FERRO = ['#7c849c', '#b4bcd0', '#4a5068'], RUNA = ['#2c62ac', '#5cacff', '#c4e6ff'];
  // I segni nel filone: cinque pixel per sette
  const SEGNI = ['w.w.w/w.w.w/.www./..w../..w../..w../..w..', '..w../.www./w.w.w/..w../..w../..w../..w..', 'w..../ww.../w.w../w..w./w.w../ww.../w....', '..ww./..w.w/..w../..w../w.w../.ww../..w..', '..w../.w.w./w...w/.w.w./..w../.w.w./w...w', '...w./..w../.w.../..w../...w./..w../.w...'].map(s => s.split('/'));
  const segno = (t, x, y, n, c, s = 1) => SEGNI[n % SEGNI.length].forEach((r, j) => [...r].forEach((k, i) => { if (k === 'w') t.rett(x + i * s, y + j * s, s, s, c); }));
  // La roccia: massi irregolari, ognuno di un colore pieno, con la luce sul bordo in alto e l'ombra tra uno e l'altro. dentro: dove non c'è si salta
  const roccia = (t, da, su, a, giu, L, H, toni, luce, crepa, seme, dentro = () => true) => {
    const punti = new Map(), giro = (v, n) => (v % n + n) % n;      // i massi si ripetono ogni otto di lato e ogni sei in alto: non si nota, e il disegno pesa meno della metà
    const centro = (i, j) => { const k = i + ',' + j, I = giro(i, 8), J = giro(j, 6); if (!punti.has(k)) punti.set(k, [(i + 0.15 + dado(I + 900, J * 3 + seme) / 145) * L, (j + 0.15 + dado(I * 5 + 77, J + 900 + seme) / 145) * H, dado(I * 3 + 500, J * 7 + 300 + seme) % toni.length]); return punti.get(k); };
    for (let y = su; y < giu; y++) for (let x = da; x < a; x++) {
      if (!dentro(x, y)) continue;
      const i = Math.floor(x / L), j = Math.floor(y / H); let uno = Infinity, due = Infinity, suo = null;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const p = centro(i + u, j + v), d = Math.hypot((x - p[0]) / L, (y - p[1]) / H); if (d < uno) { due = uno; uno = d; suo = p; } else if (d < due) due = d; }
      const orlo = (due - uno) * Math.min(L, H), alto = y < suo[1] && Math.abs(x - suo[0]) < L * 0.42;
      t.punto(x, y, orlo < 1.3 ? crepa : orlo < 3 && alto ? luce : toni[suo[2]]);
    }
  };
  const travi = (t, x, y, l, a, dritta) => {      // un legno: pieno, un lato in luce, uno in ombra, e le venature
    t.pezzo(NERO, q => { q.rett(x, y, l, a, LEGNO[0]); if (dritta) { q.rett(x, y, 3, a, LEGNO[1]); q.rett(x + l - 3, y, 3, a, LEGNO[2]); } else { q.rett(x, y, l, 2, LEGNO[1]); q.rett(x, y + a - 3, l, 3, LEGNO[2]); } });
    for (let k = 9, n = 0; k < (dritta ? a : l) - 12; k += 23, n++) { const s = 4 + dado(n + x + 400, y + 50) % (Math.max(2, (dritta ? l : a) - 8)); if (dritta) t.rett(x + s, y + k, 1, 11, LEGNO[3]); else t.rett(x + k, y + s, 11, 1, LEGNO[3]); }
  };
  // Un puntello: due pali, la trave e le staffe di ferro
  const puntello = (t, da, a, su, giu, m = 14) => {
    for (const x of [da, a - m]) { travi(t, x, su + 6, m, giu - su - 6, true); t.pezzo(NERO, q => { q.rett(x - 3, giu - 9, m + 6, 9, FERRO[2]); q.rett(x - 3, giu - 9, m + 6, 2, FERRO[0]); }); }
    travi(t, da - 10, su, a - da + 20, m + 1);
    for (const x of [da, a - m]) { t.pezzo(NERO, q => { q.rett(x - 1, su - 1, m + 2, m + 3, FERRO[0]); q.rett(x - 1, su - 1, m + 2, 2, FERRO[1]); }); for (const d of [2, m - 4]) t.rett(x + d, su + 5, 2, 2, FERRO[2]); }
    for (const [x, v] of [[da + m, 1], [a - m - 1, -1]]) t.pezzo(NERO, q => q.linea(x, su + 36, x + v * 20, su + m + 2, LEGNO[3], 5));
  };
  const lanterna = (t, x, y, su, accesa = true) => {
    t.rett(x, su, 1, y - su, NERO);
    t.pezzo(NERO, q => { q.rett(x - 3, y, 7, 2, FERRO[0]); q.rett(x - 5, y + 2, 11, 3, FERRO[2]); q.rett(x - 4, y + 5, 9, 10, accesa ? '#ffc04a' : '#38344a'); q.rett(x - 5, y + 15, 11, 3, FERRO[2]); });
    if (accesa) t.rett(x - 1, y + 7, 3, 7, '#fff4c0'); t.rett(x - 4, y + 9, 9, 1, FERRO[2]);
  };
  // Il carrello, con ciò che ne avanza
  const carrello = (t, x, y, pieno) => {
    if (pieno) for (const [dx, a, n] of [[6, 7, 0], [15, 11, 1], [26, 8, 0], [34, 5, 1]]) t.pezzo(NERO, q => { q.poligono([[x + dx, y - 30], [x + dx + 3, y - 30 - a], [x + dx + 9, y - 28 - a], [x + dx + 12, y - 30]], n ? RUNA[1] : '#7c7690'); if (n) q.rett(x + dx + 4, y - 27 - a, 2, a - 3, RUNA[2]); });
    t.pezzo(NERO, q => { q.poligono([[x, y - 31], [x + 48, y - 31], [x + 42, y - 9], [x + 6, y - 9]], FERRO[0]); q.poligono([[x + 38, y - 31], [x + 48, y - 31], [x + 42, y - 9], [x + 35, y - 9]], FERRO[2]); q.rett(x - 2, y - 33, 52, 4, FERRO[1]); });
    for (const d of [13, 29]) t.rett(x + d, y - 28, 2, 18, FERRO[2]);
    for (const d of [13, 35]) { t.pezzo(NERO, q => q.ellisse(x + d, y - 5, 5, 5, FERRO[2])); t.ellisse(x + d, y - 5, 2, 2, FERRO[1]); }
  };
  // I filoni di una stanza: spezzate [punti, grosso, seme] con un orlo scuro, il pieno e qualche scheggia più chiara. Si disegnano uno strato alla volta, così dove si incontrano diventano uno solo.
  // grosso: metà della larghezza, che cambia di punto in punto
  const filoni = (t, quali) => {
    const pronti = quali.map(([punti, grosso, seme]) => {
      const passi = []; punti.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = punti[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7); for (let k = 0; k < n; k++) passi.push([x0 + (x1 - x0) * k / n + dado(passi.length, seme) % 7 - 3, y0 + (y1 - y0) * k / n + dado(passi.length + 200, seme) % 7 - 3]); }); passi.push(punti.at(-1));
      return { passi, seme, largo: i => Math.max(1, Math.round(grosso * (0.65 + dado(i + 40, seme + 9) / 160) * Math.min(1, (passi.length - 1 - i) / 4 + 0.3, i / 4 + 0.3))) };
    });
    for (const [piu, c, scala] of [[3, NERO, 1], [2, RUNA[0], 1], [0, RUNA[1], 1], [0, RUNA[2], 0.3]]) for (const { passi, seme, largo } of pronti) passi.slice(1).forEach(([x, y], i) => {
      if (scala < 1 && (dado(i + 70, seme) > 55 || i % 5 > 2)) return;
      t.linea(...passi[i], x, y, c, Math.max(1, Math.round(largo(i) * 2 * scala)) + piu * 2 - (scala < 1 ? 0 : 1));
    });
  };
  const cristalli = (t, x, y, quanti, alti, seme) => { for (let i = 0; i < quanti; i++) { const dx = (i - (quanti - 1) / 2) * 8, a = alti * (0.55 + dado(i + 30, seme) / 200) * (1 - Math.abs(dx) / (quanti * 9)), p = dx * 0.55; t.pezzo(NERO, q => { q.poligono([[x + dx - 4, y], [x + dx + p - 4, y - a + 6], [x + dx + p, y - a], [x + dx + p + 4, y - a + 7], [x + dx + 4, y]], RUNA[1]); q.poligono([[x + dx + 1, y], [x + dx + p + 1, y - a + 3], [x + dx + p + 4, y - a + 7], [x + dx + 4, y]], RUNA[0]); q.linea(x + dx - 2, y - 2, x + dx + p - 2, y - a + 7, RUNA[2]); }); } };

  const VARCO = { da: 248, a: 432, su: 50 };
  { // 1. Lontano: la galleria che scende, un puntello dietro l'altro, e in fondo la luce del filone
    const t = new Scena(LARGO, ALTO), B = '#12121e', V = [340, 122], q0 = 0.74, tinta = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(B.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
    roccia(t, SINISTRA, -SOPRA, DESTRA, ALTO, 58, 34, ['#2c2a3c', '#282638', '#312e42'], '#3a364c', '#1a1926', 11);
    for (let i = 0; i < 7; i++) {
      const s = q0 ** i, d = q0 ** (i + 1), k = 0.18 + i * 0.09, c = x => tinta(x, k), P = (u, v, z) => [V[0] + u * z, V[1] + v * z];
      t.poligono([P(-142, -96, s), P(-104, -112, s), P(104, -112, s), P(142, -96, s), P(142, 70, s), P(-142, 70, s)], c('#4c465a'));
      t.poligono([P(-104, -112, s), P(104, -112, s), P(104, -112, d), P(-104, -112, d)], c('#3a3548'));                    // la volta
      t.poligono([P(142, -96, s), P(142, 70, s), P(142, 70, d), P(142, -96, d)], c('#5a5368'));
      t.poligono([P(-142, 70, s), P(142, 70, s), P(142, 70, d), P(-142, 70, d)], c('#544a56'));                             // per terra
      for (const u of [-44, 44]) t.poligono([P(u - 4, 70, s), P(u + 4, 70, s), P(u + 4, 70, d), P(u - 4, 70, d)], c(FERRO[0]));
      for (const f of [0.15, 0.55]) { const z = s + (d - s) * f, [x, y] = P(-62, 70, z); t.rett(x, y - 1, 124 * z, Math.max(1, 5 * z), c(LEGNO[2])); }
      for (const [u, v, r] of [[-132, -30, 0.3], [134, 8, 0.6], [-134, 34, 0.7], [133, -56, 0.2]]) { const [x, y] = P(u, v, s + (d - s) * r); t.rett(x, y, Math.max(2, 9 * d), Math.max(1, 3 * d), c('#322e40')); }
      const [x0, y0] = P(-142, -8 - i * 5, s), [x1, y1] = P(-142, -13 - i * 5, d), m = Math.max(1, Math.round((4 + i) * d)); t.linea(x0, y0, x1, y1, tinta(RUNA[0], k * 0.5), m + 2); t.linea(x0, y0, x1, y1, tinta(RUNA[1], k * 0.4), m);
      const f = Math.max(2, Math.round(15 * d)), [a, b] = P(-142, -104, d), [e, g] = P(142, 70, d);
      t.rett(a, b, f, g - b, c(LEGNO[0])); t.rett(a + f - Math.max(1, f / 4), b, Math.max(1, f / 4), g - b, c(LEGNO[1])); t.rett(e - f, b, f, g - b, c(LEGNO[3])); t.rett(a - f / 2, b, e - a + f, f, c(LEGNO[0])); t.rett(a - f / 2, b + f - 1, e - a + f, 1, c(LEGNO[2]));
    }
    { const d = q0 ** 7, l = 142 * d - 2, [x, y] = [V[0] - l, V[1] - 90 * d], a = 160 * d; t.rett(x, y, l * 2, a, RUNA[0]); t.rett(x + 4, y + 4, l * 2 - 8, a - 4, RUNA[1]); t.rett(x + 10, y + 9, l * 2 - 20, a - 9, RUNA[2]); }
    { const z = q0 ** 3; const [x, y] = [V[0], V[1] + 70 * z]; t.pezzo(NERO, q => { q.poligono([[x - 22, y - 24], [x + 22, y - 24], [x + 18, y - 4], [x - 18, y - 4]], '#4a4e66'); q.rett(x - 24, y - 26, 48, 3, '#70768e'); q.rett(x - 18, y - 5, 5, 6, '#2e3044'); q.rett(x + 14, y - 5, 5, 6, '#2e3044'); }); }   // un carrello lasciato lì
    salva('sfondo-lontano-vena', t);
  }
  for (const fondo of [false, true]) { // 2. Medio: la parete, il varco della galleria, i puntelli e il pavimento con i binari
    const t = new Scena(LARGO, FONDO), { da, a, su } = VARCO, orlo = (x, v) => (dado(Math.floor(v / 9) + 60, x) % 9);
    const buchi = [[da, a, su], [-196, -72, 70], [752, 876, 70]], vuoto = (x, y) => y < PAVIMENTO && buchi.some(([d, f, s]) => x >= d - orlo(3, y) && x < f + orlo(5, y) && y >= s - orlo(7, x) && y > s + 26 - Math.min(26, x - d + 6, f - x + 6));
    roccia(t, SINISTRA, -SOPRA, DESTRA, PAVIMENTO, 46, 28, ['#6c667c', '#645e74', '#746e86', '#6a6278'], '#908aa4', '#3c384c', 3, (x, y) => !vuoto(x, y));
    // il filone, che gira attorno al varco
    if (!fondo) {
      filoni(t, [
        [[[-400, 84], [-300, 104], [-230, 40], [-60, 34], [20, 92], [96, 62], [168, 98], [214, 30], [330, 22], [452, 34], [506, 92], [580, 74], [640, 112], [724, 40], [890, 44], [960, 110], [1080, 88]], 4, 21],
        [[[96, 62], [116, 20], [84, -60], [130, -150], [100, -260], [150, -408]], 3, 23],
        [[[506, 92], [540, 132], [526, 188]], 3, 25],
        [[[580, 74], [604, 10], [570, -90], [620, -220], [600, -408]], 3, 26],
      ]);
      for (const [x, y, n] of [[36, 108, 0], [144, 108, 3], [532, 60, 1], [612, 120, 4], [-30, 70, 2], [700, 90, 5]]) { t.rett(x - 3, y - 3, 11, 13, '#3c384c'); segno(t, x, y, n, RUNA[1]); }
    } else {
      filoni(t, [
        [[[-400, 96], [-280, 70], [-220, 22], [-50, 28], [30, 84], [110, 70], [178, 104], [212, 26], [340, 12], [462, 28], [500, 100], [576, 70], [650, 100], [726, 26], [890, 30], [980, 96], [1080, 76]], 13, 31],
        [[[110, 70], [130, 0], [80, -90], [140, -200], [90, -408]], 9, 33],
        [[[576, 70], [600, -20], [550, -120], [620, -240], [590, -408]], 9, 36],
        [[[340, 12], [320, -80], [370, -190], [340, -408]], 7, 37],
        [[[30, 84], [14, 140], [30, 188]], 6, 34],
        [[[650, 100], [664, 150], [650, 188]], 6, 35],
        [[[500, 100], [522, 150], [510, 188]], 4, 38],
      ]);
      for (const [x, y, n] of [[62, 104, 0], [146, 112, 3], [536, 104, 1], [584, 104, 4], [-120, 40, 2], [820, 40, 5], [212, -40, 2], [440, -50, 5]]) { t.pezzo(NERO, q => q.rett(x - 4, y - 4, 18, 22, '#4a4660')); segno(t, x, y, n, RUNA[2], 2); }
    }
    for (const [d, f] of [[-206, -62], [742, 886]]) { puntello(t, d, f, 66, PAVIMENTO); for (const [y, v] of [[104, 5], [132, -6], [160, 4]]) t.pezzo(NERO, q => q.linea(d + 6, y, f - 6, y + v, LEGNO[3], 9)); }   // due gallerie chiuse con le assi
    // il terreno: più piatto e più scuro della parete, così chi combatte si stacca
    roccia(t, SINISTRA, PAVIMENTO, DESTRA, FONDO, 64, 15, ['#565062', '#5a5466', '#524c5e'], '#655f72', '#443f50', 8);
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 1, NERO); t.rett(SINISTRA, PAVIMENTO + 1, TUTTA, 2, '#88829a');
    const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90);
    for (let y = PAVIMENTO + 5, p = 11; y < FONDO; y += p, p *= 1.09) t.rett(X(-62, y), y, X(62, y) - X(-62, y), Math.max(3, Math.round(p * 0.35)), '#4c3a36');
    for (const u of [-44, 44]) for (let y = PAVIMENTO; y < FONDO; y++) { const l = Math.round(4 * (1 + (y - PAVIMENTO) / 110)), x = Math.round(X(u, y) - l / 2); t.rett(x - 1, y, l + 2, 1, '#3a3646'); t.rett(x, y, l, 1, '#6e748a'); t.rett(x, y, Math.ceil(l / 3), 1, '#949cb2'); }
    // il filone esce dalla parete e passa per terra, sottile
    const terra = (punti, g, s) => { const passi = []; punti.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = punti[i]; for (let k = 0; k < 6; k++) passi.push([x0 + (x1 - x0) * k / 6 + dado(i * 6 + k, s) % 9 - 4, y0 + (y1 - y0) * k / 6 + dado(i * 6 + k, s + 1) % 3 - 1]); }); for (const [m, c] of [[g + 2, '#34405e'], [g, '#4a86cc']]) passi.slice(1).forEach(([x, y], i) => t.linea(...passi[i], x, y, c, m)); };
    terra([[526, 188], [500, 200], [560, 252], [520, 300], [600, 380], [570, 450]], fondo ? 3 : 1, 41); if (fondo) { terra([[30, 188], [60, 214], [10, 250], [70, 310], [30, 450]], 3, 43); terra([[650, 188], [690, 230], [640, 290], [720, 450]], 3, 45); }
    // il varco
    puntello(t, da - 10, a + 10, su - 12, PAVIMENTO + 3, 16);
    if (!fondo) {
      for (const [d, f] of [[-392, -262], [16, 208], [472, 664], [942, 1072]]) puntello(t, d, f, 14, PAVIMENTO + 2, 12);
      for (const x of [112, 568, -330, 1006]) lanterna(t, x, 42, 28);
    } else {
      travi(t, 58, 22, 13, PAVIMENTO - 20, true); t.pezzo(NERO, q => q.linea(66, 26, 176, 66, LEGNO[0], 11)); travi(t, 612, 60, 13, PAVIMENTO - 58, true);                // da queste parti i puntelli hanno ceduto
      for (const [x, n, h, s] of [[148, 5, 44, 1], [540, 6, 50, 2], [-20, 7, 62, 3], [700, 7, 62, 4], [-300, 8, 74, 5], [980, 8, 74, 6]]) cristalli(t, x, PAVIMENTO + 3, n, h, s);
    }
    for (const [x, pieno] of [[-134, true], [796, false]]) carrello(t, x, PAVIMENTO + 12, pieno);
    // sopra: due travi maestre, per gli schermi alti
    for (const y of [-96, -246, -380]) { travi(t, SINISTRA, y, TUTTA, 15); for (const x of [-300, -60, 200, 470, 740, 980]) t.pezzo(NERO, q => { q.rett(x, y - 3, 10, 21, FERRO[0]); q.rett(x, y - 3, 10, 2, FERRO[1]); }); }
    // per terra, dove non sta nessuno: sassi caduti, un piccone
    for (const [x, y, m] of [[8, 196, 7], [22, 193, 4], [226, 194, 5], [456, 193, 5], [668, 198, 8], [-240, 198, 9], [910, 198, 9], [150, 300, 8], [560, 330, 9]]) t.pezzo(NERO, q => { q.poligono([[x - m, y], [x - m + 2, y - m], [x + 2, y - m - 2], [x + m, y - 3], [x + m, y]], '#7a748c'); q.rett(x - m + 3, y - m, m, 1, '#a09ab4'); });
    if (!fondo) t.pezzo(NERO, q => { q.linea(222, 184, 234, 138, LEGNO[0], 3); q.linea(222, 142, 234, 137, FERRO[1], 3); q.linea(234, 137, 247, 146, FERRO[1], 3); });
    salva('sfondo-medio-vena' + (fondo ? '-fondo' : ''), t);
  }
  { // 3. Vicino: puntelli e roccia in controluce, con una lanterna spenta e una corda
    const t = new Scena(LARGO + 20, ALTO, 0), Q = '#1c1a28', L = '#38344a', S = '#100f18', F = LARGO + 19;
    for (const [x, v] of [[0, 1], [F, -1]]) {
      const P = (d, y) => [x + v * d, y], X = d => (v > 0 ? d : F - d);
      t.poligono([P(0, -SOPRA), P(30, -SOPRA), P(22, -300), P(40, -230), P(26, -120), P(34, -60), P(18, 20), P(24, 90), P(12, 160), P(26, 214), P(60, 238), P(74, 262), P(0, 262)], Q);
      for (const [a, b] of [[[30, -408], [22, -300]], [[40, -230], [26, -120]], [[34, -60], [18, 20]], [[24, 90], [12, 160]], [[26, 214], [60, 238]]]) t.linea(...P(...a), ...P(...b), L, 2);
      for (const y of [-330, -160, 8]) t.poligono([P(0, y - 14), P(66, y - 8), P(66, y + 4), P(0, y)], S);
      for (const [d, y, l] of [[46, 4, 30], [58, 4, 18], [44, -164, 40]]) { t.poligono([P(d - 5, y - 3), P(d + 5, y - 3), P(d, y + l)], Q); t.linea(...P(d - 3, y), ...P(d, y + l - 6), L); }
      if (v > 0) { t.rett(X(62), 4, 2, 42, S); t.pezzo(S, q => { q.rett(54, 46, 17, 4, Q); q.rett(56, 50, 13, 17, Q); q.rett(54, 67, 17, 4, Q); q.rett(54, 46, 17, 1, L); }); t.rett(60, 53, 5, 11, S); }
      else for (let y = 4; y < 86; y += 6) { t.rett(X(56), y, 4, 5, S); t.rett(X(55), y + 1, 2, 2, L); }
    }
    salva('sfondo-vicino-vena', t);
  }
};
