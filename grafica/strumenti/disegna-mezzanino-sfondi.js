// Gli sfondi del Mezzanino: un guardaroba senza fine tra due piani, con il soffitto basso. Lo chiama disegna-mezzanino.js
module.exports = ({ Tela, Scena, salva, dado, NERO, LARGO, ALTO, FONDO, PAVIMENTO, SOPRA, SINISTRA, TUTTA }) => {
  const DESTRA = SINISTRA + TUTTA, CARTA = ['#f0e6cc', '#b8a88c', '#b03440'], CHIAVI = [['#e0b050', '#94641f'], ['#a8b0c4', '#5c6480'], ['#c48050', '#7a4630']];
  // Le cifre dei tagliandi e delle targhe, tre pixel per cinque
  const CIFRE = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  const numero = (t, x, y, n, c, s = 1) => [...String(n)].forEach((k, i) => [...CIFRE[k]].forEach((p, j) => { if (p === '1') t.rett(x + (i * 4 + j % 3) * s, y + Math.floor(j / 3) * s, s, s, c); }));
  // Ciò che pende da un gancio in (x, y). Tutto sta nello stesso pezzo, così il contorno si fa una volta sola
  const appeso = (q, x, y, cosa, n) => {
    if (cosa === 'chiave') { const [c, s] = CHIAVI[n % 3], l = 9 + n % 5; q.rett(x, y, 1, 4, s); q.ellisse(x, y + 7, 3.4, 3.4, c); q.rett(x, y + 10, 2, l, c); q.rett(x + 2, y + 8 + l, 3, 2, c); q.rett(x + 2, y + 5 + l, 2, 2, c); q.rett(x - 3, y + 6, 1, 3, s); }
    else if (cosa === 'tagliando') { q.rett(x, y, 1, 4, CARTA[1]); q.rett(x - 4, y + 4, 9, 12, CARTA[0]); q.rett(x - 4, y + 15, 9, 1, CARTA[1]); }
    else if (cosa === 'gabbia') { q.rett(x, y, 1, 4, '#7c839c'); q.ellisse(x, y + 11, 8, 7, '#7c839c'); q.rett(x - 8, y + 11, 17, 11, '#7c839c'); }
    else if (cosa === 'violino') { q.rett(x - 1, y, 2, 12, '#5c3830'); q.ellisse(x, y + 16, 5, 4.4, '#a85c38'); q.ellisse(x, y + 24, 6.4, 5.4, '#a85c38'); }
    else if (cosa === 'campanella') { q.rett(x, y, 1, 4, '#94641f'); q.poligono([[x - 2, y + 4], [x + 3, y + 4], [x + 6, y + 13], [x - 5, y + 13]], '#e0b050'); }
    else if (cosa === 'guanti') for (const d of [-3, 3]) { q.rett(x + d - 2, y + 2, 5, 7, '#74506c'); q.rett(x + d - 2, y + 9, 1, 4, '#74506c'); q.rett(x + d, y + 9, 1, 5, '#74506c'); q.rett(x + d + 2, y + 9, 1, 4, '#74506c'); q.rett(x + d - 2, y + 2, 5, 2, '#b088a4'); }
  };
  const ritocca = (t, x, y, cosa, n) => {        // le luci e i buchi, sopra al pezzo già contornato
    if (cosa === 'chiave') t.ellisse(x, y + 7, 1.4, 1.4, NERO);
    else if (cosa === 'tagliando') { t.rett(x, y + 5, 1, 1, NERO); numero(t, x - 3, y + 8, 10 + n % 90, CARTA[2]); }
    else if (cosa === 'gabbia') { for (const d of [-6, -3, 0, 3, 6]) t.rett(x + d - (d > 0 ? 1 : 0), y + 9, 2, 11, '#201c30'); t.rett(x - 8, y + 14, 17, 1, '#a8b0c4'); }
    else if (cosa === 'violino') { t.rett(x, y + 12, 1, 15, '#f0e6cc'); t.rett(x - 3, y + 20, 2, 1, NERO); t.rett(x + 2, y + 20, 2, 1, NERO); t.rett(x - 4, y + 14, 2, 1, '#d89060'); }
    else if (cosa === 'campanella') t.rett(x - 2, y + 6, 1, 6, '#fff0b0');
  };
  const COSE = ['chiave', 'tagliando', 'chiave', 'chiave', 'tagliando', 'gabbia', 'chiave', 'tagliando', 'violino', 'chiave', 'campanella', 'tagliando', 'chiave', 'guanti'];
  // Una fila di ganci tra da e a, all'altezza y. libero: dove non si mette niente
  const ganci = (t, da, a, y, passo, seme, [asta, luce, ombra], { solo, libero = () => false } = {}) => {
    const posti = []; for (let x = da + passo / 2, i = 0; x < a; x += passo, i++) { const n = dado(Math.round(x) + 500, seme); posti.push([Math.round(x), solo ? solo[n % solo.length] : COSE[n % COSE.length], n, libero(x) || n % 11 === 5]); }
    t.pezzo(NERO, q => { q.rett(da, y, a - da, 6, asta); q.rett(da, y, a - da, 1, luce); q.rett(da, y + 5, a - da, 1, ombra); });
    t.pezzo(NERO, q => { for (const [x, cosa, n, vuoto] of posti) if (!vuoto) appeso(q, x, y + 9, cosa, n); });
    for (const [x, cosa, n, vuoto] of posti) { if (!vuoto) ritocca(t, x, y + 9, cosa, n); t.rett(x - 1, y + 2, 3, 7, NERO); t.rett(x, y + 2, 1, 6, '#e0b050'); t.rett(x + 1, y + 8, 3, 2, NERO); t.rett(x + 1, y + 8, 2, 1, '#e0b050'); }
  };
  // Il pavimento: assi lunghe che corrono verso il fondo
  const assi = (t, toni, giunto, orlo) => {
    t.rett(SINISTRA, PAVIMENTO, TUTTA, FONDO - PAVIMENTO, giunto); const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90);
    for (let y = PAVIMENTO; y < FONDO; y++) for (let i = -30; i < 31; i++) {
      const da = Math.round(X(i * 26, y)), a = Math.round(X((i + 1) * 26, y)) - 1; if (a < SINISTRA || da > DESTRA) continue;
      const lunga = 40 + (y - PAVIMENTO) * 0.35, taglio = (y - PAVIMENTO + dado(i + 60, 2) * 1.3) / lunga, k = Math.floor(taglio), [c, l] = toni[dado(i + 60, k) % toni.length];
      if ((y - PAVIMENTO + dado(i + 60, 2) * 1.3) % lunga < 1) continue; t.rett(da, y, a - da, 1, c); t.rett(da, y, 1 + (y > 260), 1, l);
    }
    t.rett(SINISTRA, PAVIMENTO, TUTTA, 3, orlo);
  };
  // La passatoia, consumata nel mezzo da chi non ha mai trovato l'uscita
  const passatoia = (t, [c, bordo, luce, trama]) => { const X = (u, y) => 340 + u * (1 + (y - PAVIMENTO) / 90); for (let y = PAVIMENTO + 3; y < FONDO; y++) { for (const [u, k] of [[96, luce], [93, bordo], [84, trama], [81, c]]) { const a = Math.round(X(-u, y)), b = Math.round(X(u, y)); t.rett(a, y, b - a, 1, k); } } for (let r = 0, y = PAVIMENTO + 14; y < FONDO - 8; r++, y += 14 + r * 5) { const h = 3 + r; for (const u of [-54, -18, 18, 54]) { const x = X(u + (r % 2 ? 18 : 0), y); if (u < 54 || r % 2 === 0) t.poligono([[x - h * 2.4, y], [x, y - h], [x + h * 2.4, y], [x, y + h]], trama); } } };
  const lampada = (t, x, y, su) => { t.rett(x, su, 1, y - su - 8, NERO); t.pezzo(NERO, q => { q.rett(x - 2, y - 12, 5, 5, '#94641f'); q.poligono([[x - 4, y - 7], [x + 5, y - 7], [x + 14, y + 3], [x - 13, y + 3]], '#e0b050'); q.poligono([[x - 4, y - 7], [x - 1, y - 7], [x - 6, y + 3], [x - 13, y + 3]], '#94641f'); }); t.pezzo(NERO, q => q.ellisse(x, y + 5, 5, 4, '#ffe08a')); t.rett(x - 2, y + 4, 4, 3, '#fff6d0'); };
  const porticina = (t, x, n, { apre, W }) => {     // più bassa di chi dovrebbe passarci
    const l = 36, h = 47, y = PAVIMENTO;
    t.pezzo(NERO, q => { q.rett(x - 4, y - h - 3, l + 8, h + 3, W[3]); q.ellisse(x + l / 2 - 0.5, y - h, l / 2 + 4, 13, W[3]); }); t.rett(x - 4, y - h, 2, h, W[1]);
    t.ellisse(x + l / 2 - 0.5, y - h + 1, l / 2, 10, apre ? '#0c0a14' : W[0]); t.rett(x, y - h, l, h, apre ? '#0c0a14' : W[0]);
    if (apre) { t.pezzo(NERO, q => { q.poligono([[x, y - h - 4], [x + 13, y - h + 6], [x + 13, y - 1], [x, y]], W[0]); }); if (apre > 1) for (const d of [19, 26]) t.rett(x + d, y - 26, 3, 2, '#ffe08a'); }
    else { for (let d = 8; d < l; d += 9) t.rett(x + d, y - h - (d > 6 && d < 30 ? 6 : 0), 1, h + 6, W[2]); for (const k of [10, 34]) t.rett(x, y - k, l, 3, '#5c6480'); t.rett(x + l - 8, y - 25, 4, 6, NERO); t.rett(x + l - 7, y - 24, 2, 2, '#e0b050'); }
    t.pezzo(NERO, q => q.rett(x + l / 2 - 9, y - h - 23, 18, 9, '#e0b050')); numero(t, x + l / 2 - (n > 99 ? 5 : 3), y - h - 21, n, '#5c3a18');
  };
  // Le caselle del registro: buste, chiavi, e qualche casella murata
  const caselle = (t, x, y, col, rig, W, seme) => { const l = 17, h = 13; t.pezzo(NERO, q => { q.rett(x, y, col * l + 3, rig * h + 3, W[0]); q.rett(x, y, col * l + 3, 2, W[1]); }); for (let i = 0; i < col; i++) for (let j = 0; j < rig; j++) { const X = x + 3 + i * l, Y = y + 3 + j * h, n = dado(i * 7 + x + 500, j + seme); t.rett(X, Y, l - 3, h - 3, '#1c1826'); if (n % 5 === 0) t.rett(X, Y, l - 3, h - 3, W[2]); else if (n % 5 < 3) { t.rett(X + 2, Y + 3, 8, 7, CARTA[0]); t.rett(X + 2, Y + 3, 8, 1, CARTA[1]); if (n % 2) t.rett(X + 5, Y + 6, 2, 2, CARTA[2]); } else if (n % 5 === 3) { t.rett(X + 3, Y + 7, 8, 2, '#e0b050'); t.rett(X + 3, Y + 5, 3, 5, '#e0b050'); } } };

  for (const fondo of [false, true]) {
    const nome = fondo ? '-mezzanino-fondo' : '-mezzanino';
    // legno: pieno, in luce, in ombra, stipiti. carta: la tappezzeria, a righe
    const W = fondo ? ['#6a4c62', '#94708a', '#442e44', '#806078'] : ['#8a5a3e', '#b8845a', '#5a382e', '#a06c48'], T = fondo ? ['#6c6690', '#625c86', '#8c86b0'] : ['#527a66', '#48705e', '#7ca488'], OTTONE = ['#c08a34', '#ffe08a', '#7a5020'];
    { // 1. Lontano: il corridoio che non finisce. Un portale dentro l'altro, sempre più piccoli, con le stesse file di ganci
      const t = new Scena(LARGO, ALTO), B = fondo ? '#0c0a14' : '#101a1c'; t.rett(SINISTRA, -SOPRA, TUTTA, ALTO + SOPRA, B);
      const V = [340, 116], passi = fondo ? 5 : 8, q0 = 0.76, tinta = (c, k) => '#' + [1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(B.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
      for (let i = 0; i < passi; i++) {
        const s = q0 ** i, d = q0 ** (i + 1), k = Math.min(0.9, (fondo ? 0.42 : 0.12) + i * (fondo ? 0.13 : 0.1)), P = (u, v, z) => [V[0] + u * z, V[1] + v * z], c = x => tinta(x, k);
        t.poligono([P(-150, -112, s), P(150, -112, s), P(150, -112, d), P(-150, -112, d)], c(W[2]));                                     // il soffitto, le pareti, le assi
        t.poligono([P(-150, 76, s), P(150, 76, s), P(150, 76, d), P(-150, 76, d)], c(fondo ? '#54405c' : '#7a5240')); t.poligono([P(-62, 76, s), P(62, 76, s), P(62, 76, d), P(-62, 76, d)], c(fondo ? '#4a2848' : '#8a3a48'));
        for (const v of [-1, 1]) {
          t.poligono([P(150 * v, -112, s), P(150 * v, 76, s), P(150 * v, 76, d), P(150 * v, -112, d)], c(T[v < 0 ? 1 : 0])); t.poligono([P(150 * v, 20, s), P(150 * v, 76, s), P(150 * v, 76, d), P(150 * v, 20, d)], c(W[v < 0 ? 2 : 0]));
          const m = (s + d) / 2, [x0, y0] = P(150 * v, -58, s), [x1, y1] = P(150 * v, -58, d); t.linea(x0, y0, x1, y1, c(OTTONE[0]), Math.max(1, Math.round(4 * m)));
          for (const f of [0.2, 0.45, 0.7, 0.92]) { const z = s + (d - s) * f, [x, y] = P(150 * v, -58, z), n = dado(i * 9 + f * 100, v + 3); if (n % 7 === 0) continue; if (n % 2) { t.rett(x - 2 * z, y + 4 * z, Math.max(1, 5 * z), Math.max(2, 13 * z), c(CARTA[0])); t.rett(x - z, y + 9 * z, Math.max(1, 3 * z), Math.max(1, 3 * z), c(CARTA[2])); } else { t.rett(x, y + 3 * z, Math.max(1, 2 * z), Math.max(3, 19 * z), c('#e0b050')); t.rett(x - 2 * z, y + 4 * z, Math.max(1, 6 * z), Math.max(1, 6 * z), c('#e0b050')); t.rett(x + z, y + 18 * z, Math.max(1, 4 * z), Math.max(1, 3 * z), c('#e0b050')); } }
        }
        const f = Math.max(2, Math.round(12 * d)), [a, y0] = P(-150, -112, d), [b, y1] = P(150, 76, d); t.rett(a, y0, b - a, f, c(W[0])); t.rett(a, y0 + f, b - a, 1, c(W[2])); t.rett(a, y0, f, y1 - y0, c(W[0])); t.rett(b - f, y0, f, y1 - y0, c(W[1]));        // il portale dopo
        if (!fondo && i % 2 === 0) { const z = d, [x, y] = P(0, -84, z); t.rett(x, y - 20 * z, 1, 20 * z, c('#2a2030')); t.poligono([[x - 12 * z, y + 8 * z], [x + 12 * z, y + 8 * z], [x + 5 * z, y], [x - 5 * z, y]], c('#e0b050')); t.rett(x - 4 * z, y + 8 * z, 8 * z, Math.max(1, 5 * z), tinta('#ffe08a', k * 0.5)); }
      }
      { const d = q0 ** passi; t.rett(V[0] - 138 * d, V[1] - 100 * d, 276 * d, 176 * d, B); if (!fondo) { t.rett(V[0] - 2, V[1] + 2, 5, 8, '#ffe08a'); t.rett(V[0] - 1, V[1] + 3, 3, 7, '#fff6d0'); } }
      if (fondo) for (const [x, a] of [[252, 96], [276, 60], [306, 40], [372, 34], [404, 70], [430, 104]]) { for (let y = -10; y < a; y += 7) { t.rett(x - 2, y, 4, 5, '#5c5678'); t.rett(x - 1, y + 1, 2, 3, B); t.rett(x, y + 5, 1, 2, '#3c3654'); } t.rett(x - 5, a, 11, 15, '#8a84a4'); t.rett(x - 3, a + 4, 7, 2, '#7a3448'); t.rett(x - 3, a + 8, 5, 1, '#5c5678'); }
      salva('sfondo-lontano' + nome, t);
    }
    { // 2. Medio: la parete con le porte basse, i ganci, le caselle, e il varco in mezzo
      const t = new Scena(LARGO, FONDO), [VA, VB, VY] = fondo ? [262, 418, 44] : [214, 466, 40], dentro = x => x > VA - 22 && x < VB + 22;
      for (let x = SINISTRA; x < DESTRA; x += 12) { t.rett(x, 14, 12, PAVIMENTO - 14, T[(x / 12 & 1)]); t.rett(x, 14, 1, PAVIMENTO - 14, T[2]); }
      for (let x = SINISTRA + 6, i = 0; x < DESTRA; x += 24, i++) for (let y = 26 + (i % 2) * 11; y < 122; y += 22) { t.rett(x - 1, y - 2, 2, 5, OTTONE[2]); t.rett(x - 3, y, 6, 1, OTTONE[2]); }        // un fiorellino a chiave
      // lo zoccolo di legno
      t.pezzo(NERO, q => { q.rett(SINISTRA, 122, TUTTA, 66, W[0]); q.rett(SINISTRA, 122, TUTTA, 2, W[1]); q.rett(SINISTRA, 128, TUTTA, 1, W[2]); q.rett(SINISTRA, 180, TUTTA, 8, W[3]); q.rett(SINISTRA, 180, TUTTA, 1, W[1]); }); for (let x = SINISTRA + 20; x < DESTRA; x += 38) { t.rett(x, 129, 1, 51, W[2]); t.rett(x + 1, 129, 1, 51, W[1]); }
      if (!fondo) {
        for (const [x, n, apre] of [[-372, 88], [-262, 91, 1], [-110, 46], [16, 47], [104, 48, 2], [540, 112], [638, 113, 1], [780, 113], [892, 114], [1010, 9]]) porticina(t, x, n, { apre, W });
        caselle(t, -206, 118, 4, 5, W, 3); caselle(t, 706, 118, 3, 5, W, 4); caselle(t, 956, 122, 2, 4, W, 6);
        ganci(t, SINISTRA, VA - 14, 34, 25, 3, OTTONE); ganci(t, VB + 14, DESTRA, 34, 25, 8, OTTONE);
      } else {                                  // la parete dei conti: file e file di ganci, e quasi tutti hanno già qualcosa
        for (const [y, passo, seme] of [[24, 21, 3], [64, 23, 5], [104, 21, 7], [144, 25, 9]]) for (const [da, a] of [[SINISTRA, VA - 14], [VB + 14, DESTRA]]) ganci(t, da, a, y, passo, seme, [W[0], W[1], W[2]], { solo: ['chiave', 'tagliando', 'chiave', 'tagliando', 'tagliando'] });
      }
      // il soffitto: una trave bassa, con le teste dei travicelli
      t.pezzo(NERO, q => { q.rett(SINISTRA, 0, TUTTA, 16, W[0]); q.rett(SINISTRA, 0, TUTTA, 2, W[1]); q.rett(SINISTRA, 13, TUTTA, 3, W[2]); }); for (let x = SINISTRA + 10; x < DESTRA; x += 46) { t.pezzo(NERO, q => { q.rett(x, -6, 16, 14, W[3]); q.rett(x, -6, 16, 2, W[1]); }); t.rett(x + 5, -2, 6, 6, W[2]); t.rett(x + 7, 0, 2, 2, W[0]); }
      // sopra al soffitto, dove si vede solo sugli schermi alti: lo spessore tra due piani, assi, chiodi e i gradini della scala vista da sotto
      for (let y = -SOPRA, r = 0; y < -8; y += 20, r++) for (let x = SINISTRA - (r % 2) * 60, i = 0; x < DESTRA; x += 120, i++) { const n = dado(i, r + 40), c = fondo ? ['#4a3650', '#543e5a', '#423048'][n % 3] : ['#5c4036', '#664840', '#523830'][n % 3]; t.rett(x, y, 120, 20, c); t.rett(x, y, 120, 1, fondo ? '#6c5070' : '#86604c'); t.rett(x, y + 18, 120, 2, '#241a24'); t.rett(x, y, 1, 20, '#241a24'); t.rett(x + 5, y + 8, 2, 2, '#a8b0c4'); t.rett(x + 113, y + 8, 2, 2, '#a8b0c4'); if (n % 4 === 0) t.ellisse(x + 40 + n % 30, y + 10, 5, 2, '#33242c'); }
      for (const [x, v] of [[60, 1], [620, -1], [-260, 1], [940, -1]]) t.pezzo(NERO, q => { for (let i = 0; i < 13; i++) { const X = x + v * i * 26, Y = -40 - i * 26; q.rett(X - 14, Y, 40, 9, W[0]); q.rett(X - 14, Y, 40, 2, W[1]); q.rett(X - 14 + (v > 0 ? 34 : 0), Y - 24, 6, 26, W[2]); } });
      t.pezzo(NERO, q => { q.rett(SINISTRA, -30, TUTTA, 14, W[3]); q.rett(SINISTRA, -30, TUTTA, 2, W[1]); q.rett(SINISTRA, -19, TUTTA, 3, W[2]); });
      ganci(t, SINISTRA, DESTRA, -112, 31, 14, OTTONE); ganci(t, SINISTRA, DESTRA, -226, 29, 17, OTTONE);
      // il varco: dentro non si disegna niente, così si vede lo strato dietro
      if (!fondo) t.pezzo(NERO, q => { q.rett(VA - 14, 22, VB - VA + 28, 18, W[0]); q.rett(VA - 14, 22, VB - VA + 28, 2, W[1]); q.rett(VA - 14, 37, VB - VA + 28, 3, W[2]); for (const x of [VA - 14, VB]) { q.rett(x, 36, 14, 152, W[0]); q.rett(x, 36, 3, 152, W[1]); q.rett(x + 11, 36, 3, 152, W[2]); q.rett(x - 3, 178, 20, 10, W[3]); } });
      else t.pezzo(NERO, q => { q.rett(VA - 16, 18, VB - VA + 32, 26, W[3]); q.rett(VA - 16, 18, VB - VA + 32, 2, W[1]); q.rett(VA - 16, 41, VB - VA + 32, 3, W[2]); for (const x of [VA - 16, VB]) { q.rett(x, 40, 16, 148, W[3]); q.rett(x, 40, 3, 148, W[1]); q.rett(x + 13, 40, 3, 148, W[2]); q.rett(x - 4, 176, 24, 12, W[0]); } });
      const L = t.lato; for (let y = VY; y < PAVIMENTO; y++) for (let x = VA; x < VB; x++) t.px[(y + SOPRA) * t.l + x + L] = null;
      if (!fondo) { t.pezzo(NERO, q => { q.rett(316, 20, 48, 23, '#e0b050'); q.rett(316, 20, 48, 2, '#fff0b0'); q.rett(316, 41, 48, 2, '#94641f'); }); numero(t, 326, 25, 9, '#4c2e18', 3); numero(t, 341, 24, 1, '#4c2e18', 2); t.linea(343, 39, 354, 25, '#4c2e18'); numero(t, 350, 33, 2, '#4c2e18'); }        // la targa: 9 ½
      else for (const [x, n] of [[312, 1], [356, 2]]) { t.pezzo(NERO, q => { q.rett(x - 2, 20, 5, 10, '#e0b050'); q.rett(x - 2, 28, 10, 4, '#e0b050'); q.rett(x + 5, 24, 3, 6, '#e0b050'); }); t.pezzo(NERO, q => { q.rett(x - 6, 36, 13, 17, CARTA[0]); q.rett(x - 6, 51, 13, 2, CARTA[1]); }); numero(t, x - 3, 40, n, CARTA[2], 2); t.rett(x, 31, 1, 5, '#8a5a38'); }       // due ganci più grandi degli altri, uno accanto all'altro
      assi(t, fondo ? [['#624a62', '#785c76'], ['#5a4259', '#70546e'], ['#6a506a', '#80647e']] : [['#7e5642', '#98705a'], ['#744e3c', '#8e6650'], ['#886048', '#a27860']], fondo ? '#38283c' : '#4a3028', W[1]);
      passatoia(t, fondo ? ['#54304e', '#a88a48', '#33203a', '#6c4264'] : ['#8a3a48', '#d8a848', '#54242e', '#a85460']);
      if (fondo) {                              // il leggio con il registro aperto, e le catene che scendono dal soffitto fino a terra
        for (const [x, a] of [[232, 184], [448, 184], [-60, 100], [90, 60], [610, 74], [760, 130]]) for (let y = 16; y < a; y += 10) { t.rett(x - 3, y, 7, 8, NERO); t.rett(x - 2, y + 1, 5, 6, '#9a94b4'); t.rett(x - 1, y + 2, 3, 4, NERO); t.rett(x - 1, y + 7, 3, 4, NERO); t.rett(x, y + 7, 1, 4, '#6c668c'); }
      }
      for (const x of [-130, 110, 560, 790]) lampada(t, x, fondo ? 66 : 80, 14);
      if (!fondo) {                             // per terra: tagliandi caduti, e una chiave che nessuno è tornato a prendere
        for (const [x, y, n] of [[34, 206, 12], [186, 240, 47], [486, 200, 48], [596, 226, 13], [-90, 214, 71], [820, 220, 26]]) { t.pezzo(NERO, q => q.poligono([[x, y], [x + 13, y - 2], [x + 15, y + 5], [x + 2, y + 7]], CARTA[0])); t.linea(x + 4, y + 3, x + 11, y + 2, CARTA[2]); }
        t.pezzo(NERO, q => { q.ellisse(516, 238, 5, 3, '#e0b050'); q.rett(521, 237, 14, 2, '#e0b050'); q.rett(530, 239, 2, 3, '#e0b050'); }); t.rett(514, 238, 3, 1, NERO);
      } else for (const [x, y] of [[40, 206], [150, 232], [500, 204], [610, 236], [250, 214], [440, 246], [-80, 220], [700, 212]]) { t.pezzo(NERO, q => q.poligono([[x, y], [x + 13, y - 2], [x + 15, y + 5], [x + 2, y + 7]], CARTA[0])); t.linea(x + 4, y + 3, x + 11, y + 2, CARTA[2]); }
      salva('sfondo-medio' + nome, t);
    }
    { // 3. Vicino: chiavi e tagliandi appesi davanti a tutto, il banco con il campanello, e un appendiabiti nudo
      const t = new Scena(LARGO + 20, ALTO, 0), [Q, QL, QS] = fondo ? ['#1e1628', '#3c2e4c', '#120d1a'] : ['#1c1c20', '#3c3a38', '#100f14'], F = LARGO + 19;
      const chiavona = (x, y, l) => { t.rett(x, -SOPRA, 2, y + SOPRA, QS); t.pezzo(QS, q => { q.ellisse(x + 1, y + 8, 9, 9, Q); q.rett(x - 1, y + 16, 5, l, Q); q.rett(x + 4, y + 12 + l, 8, 4, Q); q.rett(x + 4, y + 5 + l, 6, 3, Q); }); t.ellisse(x + 1, y + 8, 4, 4, QS); t.linea(x - 6, y + 4, x - 2, y, QL); t.rett(x - 1, y + 17, 1, l - 2, QL); };
      const cartello = (x, y) => { t.rett(x + 8, -SOPRA, 1, y + SOPRA, QS); t.pezzo(QS, q => { q.rett(x, y, 18, 24, Q); q.rett(x, y, 18, 2, QL); }); t.rett(x + 8, y + 4, 2, 2, QS); t.rett(x + 4, y + 11, 10, 2, QL); t.rett(x + 4, y + 16, 7, 2, QL); };
      chiavona(14, 28, 30); cartello(32, 4); chiavona(62, -30, 24);
      t.poligono([[0, 262], [0, 218], [64, 218], [68, 224], [68, 262]], Q); t.rett(0, 218, 64, 2, QL); t.rett(0, 226, 66, 1, QS); t.pezzo(QS, q => { q.ellisse(34, 217, 10, 9, Q); q.rett(22, 215, 25, 3, Q); q.rett(32, 204, 4, 5, Q); }); t.linea(27, 212, 32, 209, QL);      // il campanello del banco
      t.rett(F - 26, -SOPRA, 9, ALTO + SOPRA, Q); t.rett(F - 26, -SOPRA, 1, ALTO + SOPRA, QL);
      for (const y of [-340, -250, -160, -70, 26]) { t.pezzo(QS, q => { q.linea(F - 22, y + 18, F - 44, y + 10, Q, 5); q.linea(F - 44, y + 10, F - 50, y, Q, 5); q.ellisse(F - 50, y - 2, 4, 4, Q); q.linea(F - 20, y + 30, F - 2, y + 22, Q, 5); }); t.linea(F - 42, y + 8, F - 48, y, QL); }
      t.poligono([[F - 26, 262], [F - 26, 220], [F - 40, 246], [F - 62, 254], [F - 62, 262]], Q); t.linea(F - 26, 220, F - 40, 246, QL);
      cartello(F - 58, 48); if (fondo) { for (const [x, a] of [[88, 40], [F - 84, 10]]) for (let y = -SOPRA; y < a; y += 17) { t.pezzo(QS, q => { q.rett(x - 4, y, 9, 11, Q); q.rett(x - 4, y, 9, 2, QL); }); t.rett(x - 1, y + 3, 3, 5, QS); t.rett(x - 1, y + 11, 3, 6, QL); } }
      salva('sfondo-vicino' + nome, t);
    }
  }
};
