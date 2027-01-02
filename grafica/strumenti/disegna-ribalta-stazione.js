// Ribalta, la Stazione: chi lavora ancora dove non scende più nessuno. Lo chiama disegna.js, in fondo: da solo non disegna niente.
// Gli sfondi sono in disegna-ribalta-stazione-sfondi.js. Ogni file che ne esce ha "ribalta" nel nome, e si scarica quando il titolo c'è già.
module.exports = kit => {
  const { Tela, STILI, ARMI, ADDOSSO, figura, colpito, caduta, salva, NERO } = kit;
  const RAD = Math.PI / 180, CARTA = ['#f6ecd0', '#b8a486', '#b03038'], OTTONE = ['#d8a848', '#8a6024', '#ffe8a0'], FERRO = ['#8a90a8', '#50566e', '#ccd2e4'];
  // Le stoffe dei bagagli: [colore, ombra, luce]
  const CUOIO = ['#a8663a', '#6e3e26', '#d89a60'], VERDE = ['#4a7a66', '#2e4e46', '#7cb094'], BLU = ['#4c6490', '#2e3e62', '#8098c4'], ROSSO = ['#a03e42', '#66262e', '#d0706a'];
  // Sei fotogrammi per riga. via: le righe vuote da togliere in cima, perché il nome sopra ai nemici sta alto quanto il fotogramma
  const foglio = (nome, l, a, righe, via = 0) => { const t = new Tela(l * 6, (a - via) * righe.length); righe.forEach((r, j) => r.forEach((q, i) => { const o = new Tela(l, a - via); o.incolla(q.t || q, 0, -via); t.incolla(o, i * l, j * (a - via)); })); salva('ribalta-' + nome, t); };
  // Una figura distesa si riappoggia per terra
  const posato = (f, terra, sposta = 0) => { const t = f.t || f; let giu = 0; for (let y = 0; y < t.a; y++) for (let x = 0; x < t.l; x++) if (t.leggi(x, y)) giu = y; const q = new Tela(t.l, t.a); q.incolla(t, sposta, terra - giu); return q; };
  // Ciò che vola via da una valigia che si apre: calzini, lettere, un pettine. k: quanto è lontano, da 0 a 1
  const volano = (t, x, y, k, r = 26) => [[-60, 1, 'carta'], [-20, 0.8, 'calza'], [20, 1.1, 'carta'], [62, 0.9, 'calza'], [100, 1.15, 'carta'], [140, 0.95, 'guanto'], [180, 0.8, 'carta']].forEach(([g, d, cosa]) => {
    const X = Math.round(x + Math.cos(g * RAD) * r * d * k), Y = Math.round(y - Math.sin(g * RAD) * r * d * k + k * k * 9);
    t.pezzo(NERO, q => { if (cosa === 'carta') { q.rett(X - 3, Y - 2, 7, 5, CARTA[0]); q.rett(X - 3, Y + 2, 7, 1, CARTA[1]); } else if (cosa === 'calza') { q.rett(X - 1, Y - 3, 3, 5, '#c8505a'); q.rett(X - 1, Y + 2, 5, 3, '#c8505a'); q.rett(X - 1, Y - 2, 3, 1, '#f6ecd0'); } else { q.rett(X - 2, Y - 1, 5, 4, '#6a7ca8'); q.rett(X - 2, Y - 4, 1, 3, '#6a7ca8'); q.rett(X, Y - 4, 1, 3, '#6a7ca8'); } });
    if (cosa === 'carta') t.rett(X - 1, Y, 3, 1, CARTA[2]);
  });

  /* --- Ciò che tengono in mano e addosso --------------------------------------------------------------------------------------------- */
  Object.assign(ARMI, {
    // Una valigia presa per il manico. bagaglio: [stoffa, quanto è grande]. vuota: si è aperta, e una manica penzola fuori
    valigetta(t, P, s, p) {
      const [[c, ombra, luce], z] = s.bagaglio, v = s.vuota;
      t.pezzo(NERO, q => { q.linea(...P(-1, -3 * z), ...P(-1, 3 * z), OTTONE[1], 2); q.linea(...P(-1, -3 * z), ...P(3 * z, -3 * z), OTTONE[1]); q.linea(...P(-1, 3 * z), ...P(3 * z, 3 * z), OTTONE[1]); });
      if (v) {                                   // le due metà, spalancate attorno alla cerniera, con la fodera
        t.pezzo(NERO, q => { q.poligono([P(3 * z, -9 * z), P(3 * z, -1), P(13 * z, -1), P(15 * z, -11 * z)], c); q.poligono([P(3 * z, 9 * z), P(3 * z, 1), P(13 * z, 1), P(15 * z, 11 * z)], c); });
        t.pezzo(null, q => { q.poligono([P(5 * z, -8 * z), P(5 * z, -2), P(12 * z, -2), P(13 * z, -9 * z)], '#e0b0a0'); q.poligono([P(5 * z, 8 * z), P(5 * z, 2), P(12 * z, 2), P(13 * z, 9 * z)], '#b87a78'); });
        t.pezzo(NERO, q => { q.linea(...P(8 * z, 4 * z), ...P(14 * z, 6 * z), '#f6ecd0', 3); q.linea(...P(13.4 * z, 6 * z), ...P(14.6 * z, 7 * z), '#c8505a', 3); });
        return;
      }
      t.pezzo(NERO, q => { q.poligono([P(2.5 * z, -9 * z), P(2.5 * z, 9 * z), P(14 * z, 9 * z), P(14 * z, -9 * z)], c); q.poligono([P(11.5 * z, -9 * z), P(11.5 * z, 9 * z), P(14 * z, 9 * z), P(14 * z, -9 * z)], ombra); q.linea(...P(3 * z, -8 * z), ...P(3 * z, 8 * z), luce); for (const f of [-5.4, 5.4]) q.linea(...P(3 * z, f * z), ...P(13.6 * z, f * z), OTTONE[1], 2); });
      t.pezzo(null, q => { for (const f of [-5.4, 5.4]) { const [a, b] = P(5 * z, f * z); q.rett(a - 1, b - 1, 2, 2, OTTONE[2]); } const [a, b] = P(8.5 * z, 0); q.rett(a - 1.5 * z, b - 1.5 * z, 3 * z, 3 * z, CARTA[0]); q.rett(a - 0.8 * z, b - 0.3 * z, 1.8 * z, 0.9, CARTA[2]); });
      if (p.acceso) t.pezzo(null, q => { for (const f of [-11, 0, 11]) q.linea(...P(17 * z, f * z), ...P(21 * z, f * 1.25 * z), '#ffffff', 1.5); });
    },
    // La lanterna del segnalatore, appesa per l'anello. acceso: il verde parte davvero
    lanterna(t, P, s, p) {
      const [c, chiaro] = s.vetro2;
      if (p.acceso) t.pezzo(null, q => { const [a, b] = P(9); for (let i = 0; i < 8; i++) { const g = i * 45 * RAD + 0.2; q.linea(a + Math.cos(g) * 9, b + Math.sin(g) * 9, a + Math.cos(g) * (i % 2 ? 12 : 15), b + Math.sin(g) * (i % 2 ? 12 : 15), i % 2 ? chiaro : c, 2); } });
      t.pezzo(NERO, q => { q.linea(...P(0), ...P(3, -3), FERRO[0]); q.linea(...P(0), ...P(3, 3), FERRO[0]); q.poligono([P(2.5, -2), P(2.5, 2), P(5, 4), P(5, -4)], FERRO[0]); q.poligono([P(5, -4.4), P(5, 4.4), P(13, 4.4), P(13, -4.4)], FERRO[1]); q.poligono([P(13, -5), P(13, 5), P(15, 5), P(15, -5)], FERRO[0]); });
      t.pezzo(null, q => { const [a, b] = P(9); q.ellisse(a, b, 3.6, 3.6, c); q.ellisse(a - 0.4, b - 0.4, p.acceso ? 2.4 : 1.6, p.acceso ? 2.4 : 1.6, chiaro); });
    },
    // La pinza che fora i biglietti, cresciuta fino a essere una tenaglia. morde: chiusa su qualcosa
    punzone(t, P, s, p) {
      const a = p.acceso ? 1.5 : 6.5, h = p.acceso ? 2 : 5;
      t.pezzo(NERO, q => { q.linea(...P(-8, -h), ...P(8, 0.5), s.legno, 3); q.linea(...P(-8, h), ...P(8, -0.5), s.legno, 3); });
      t.pezzo(NERO, q => { q.poligono([P(7, -2.5), P(9, -5 - a * 0.5), P(16, -a - 4.6), P(20, -a - 3.6), P(21, -a + 1), P(17, -a + 1.6), P(12, -0.5)], s.ferro); q.poligono([P(7, 2.5), P(9, 5 + a * 0.5), P(16, a + 4.6), P(20, a + 3.6), P(21, a - 1), P(17, a - 1.6), P(12, 0.5)], s.ferro); q.ellisse(...P(8), 3, 3, OTTONE[0]); });
      t.pezzo(null, q => { q.linea(...P(11, -5 - a * 0.5), ...P(18, -a - 3.4), s.ferroLuce); q.linea(...P(13, 2), ...P(19, a), s.ferroLuce); q.ellisse(...P(8), 1, 1, NERO); });
      t.pezzo(NERO, q => { q.poligono([P(17, -a + 1), P(20, -a + 1), P(18.5, -a + 4)], OTTONE[2]); });
      if (p.acceso) t.pezzo(NERO, q => { for (const [d, f] of [[28, -7], [31, 0], [28, 7], [25, -12], [25, 12]]) q.ellisse(...P(d, f), 1.5, 1.5, CARTA[0]); });
    },
    // La paletta del capostazione: un palo da passaggio a livello con il disco in cima. acceso: dalla parte verde, si parte
    paletta2(t, P, s, p) {
      const z = s.disco, [c, ombra, luce] = p.acceso ? ['#3f9a68', '#266044', '#8ee0a8'] : ['#c83a40', '#7c2230', '#ff8a7c'], [a, b] = P(24 * z);
      t.pezzo(NERO, q => { q.linea(...P(-11 * z), ...P(18 * z), s.legno, 3); q.linea(...P(-11 * z), ...P(-9 * z), OTTONE[0], 4); q.linea(...P(13 * z), ...P(16 * z), OTTONE[0], 4); });
      t.pezzo(null, q => q.linea(...P(-7 * z, -0.7), ...P(12 * z, -0.7), s.ferroLuce));
      t.pezzo(NERO, q => { q.ellisse(a, b, 8.4 * z, 8.4 * z, '#f6ecd0'); });
      t.pezzo(null, q => { q.ellisse(a, b, 6.8 * z, 6.8 * z, c); q.ellisse(a + 0.8, b + 1, 5 * z, 4.8 * z, ombra); q.ellisse(a, b, 5 * z, 4.8 * z, c); q.ellisse(a, b, 2.4 * z, 2.4 * z, '#f6ecd0'); q.linea(a - 4.4 * z, b - 3 * z, a - 2 * z, b - 5 * z, luce); });
    },
  });
  const { terra } = ADDOSSO;
  // Le valigie legate sulla schiena del facchino, una sopra all'altra. Con la prima aperta, dalla cima penzola tutto
  const pila = (q, x, y, aperta) => {
    const una = (a, b, l, h, [c, ombra, luce]) => { q.pezzo(NERO, r => { r.rett(a, b, l, h, c); r.rett(a, b + h - 2.4, l, 2.4, ombra); r.rett(a, b, l, 0.8, luce); for (const d of [0.2, 0.72]) r.rett(a + l * d, b, 1.6, h, OTTONE[1]); }); q.pezzo(null, r => { for (const d of [0.2, 0.72]) r.rett(a + l * d, b + 2, 1.6, 1.4, OTTONE[2]); r.rett(a + l * 0.42, b + h * 0.36, l * 0.2, h * 0.3, CARTA[0]); }); };
    una(x - 17, y - 11, 18, 11, CUOIO); una(x - 15, y - 21, 16, 10, BLU);
    if (!aperta) una(x - 16, y - 29, 15, 8, VERDE);
    else {
      q.pezzo(NERO, r => { r.poligono([[x - 16, y - 21], [x - 22, y - 31], [x - 19, y - 32], [x - 13, y - 22]], VERDE[1]); r.rett(x - 16, y - 24, 15, 3, VERDE[0]); });
      q.pezzo(NERO, r => { r.linea(x - 12, y - 24, x - 20, y - 15, '#f6ecd0', 3); r.rett(x - 22, y - 15, 3, 3, '#c8505a'); r.linea(x - 5, y - 24, x - 3, y - 17, '#c8505a', 2); r.poligono([[x - 12, y - 24], [x - 10, y - 28], [x - 4, y - 27], [x - 2, y - 24]], '#8a78b0'); });
    }
    if (!aperta) q.pezzo(NERO, r => r.rett(x - 10.5, y - 31, 4, 2, OTTONE[1]));
  };
  ADDOSSO.dietro.pila = (t, { sx, by, p }, c, s) => { pila(t, sx - 3 - p.busto * 0.3, by + 2, c === 'aperta'); };
  terra.pila = (t, c) => pila(t, 20, 45, c === 'aperta');
  // Il berretto con la visiera: [stoffa, ombra, luce, fascia, fregio]. alto: quanto sale il piatto
  ADDOSSO.testa.visiera = (t, x, y, [c, ombra, luce, fascia, fregio, alto = 4]) => {
    t.pezzo(NERO, q => { q.poligono([[x - 6, y - 4], [x - 8.5, y - 7 - alto], [x - 5, y - 9 - alto], [x + 6, y - 9 - alto], [x + 8.5, y - 7 - alto], [x + 6, y - 4]], c); q.poligono([[x - 6, y - 4], [x - 8.5, y - 7 - alto], [x - 5, y - 9 - alto], [x - 3, y - 4]], ombra); q.rett(x - 6, y - 6, 12.6, 2.4, fascia); });
    t.pezzo(NERO, q => q.poligono([[x + 1, y - 4], [x + 7, y - 4], [x + 11, y - 1.6], [x + 7, y - 2.2], [x + 1, y - 2.6]], '#1e1a28'));
    t.pezzo(null, q => { q.linea(x - 4, y - 8 - alto, x + 5, y - 8 - alto, luce); q.rett(x + 1, y - 7.6, 3, 3, fregio); q.rett(x + 2, y - 8.6, 1, 5, fregio); });
  };
  // Il tamburello del facchino, con il sottogola
  ADDOSSO.testa.tamburello = (t, x, y, [c, ombra, luce, oro], chiusi) => {
    t.pezzo(NERO, q => { q.rett(x - 5, y - 11, 11, 6, c); q.rett(x - 5, y - 11, 3, 6, ombra); q.rett(x - 5, y - 6.4, 11, 1.4, oro); q.rett(x - 4, y - 11, 9, 0.8, luce); });
    t.pezzo(null, q => { q.linea(x - 5, y - 4, x - 1, y + 6, oro); q.rett(x + 1, y - 10, 2.4, 2.4, oro); if (!chiusi) { q.rett(x, y - 2, 2, 1, NERO); q.rett(x + 4, y - 2, 2, 1, NERO); } q.rett(x + 1, y + 4, 4, 1, '#7a4c40'); });
  };
  // Nessuna faccia: tra la sciarpa e il cappello c'è l'ombra, con due occhi che cercano il cartello di una fermata
  ADDOSSO.testa.smarrito = (t, x, y, [sciarpa, sciarpaOmbra, occhi], chiusi) => {
    t.pezzo(NERO, q => q.ellisse(x + 0.5, y - 0.5, 6, 6, '#241f30')); t.pezzo(null, q => { if (chiusi) q.rett(x + 1, y, 5, 1, occhi); else { q.rett(x + 1, y - 1, 1.6, 2, occhi); q.rett(x + 4.6, y - 1, 1.6, 2, occhi); } });
    t.pezzo(NERO, q => { q.poligono([[x - 7, y + 3], [x + 6, y + 2], [x + 7, y + 6], [x + 2, y + 8], [x - 7, y + 8]], sciarpa); q.poligono([[x - 6, y + 6], [x - 3, y + 6], [x - 6, y + 17], [x - 10, y + 16]], sciarpa); }); t.pezzo(null, q => { q.linea(x - 6, y + 7, x + 3, y + 7, sciarpaOmbra); q.linea(x - 7, y + 13, x - 5, y + 14, sciarpaOmbra, 1.6); });
  };
  ADDOSSO.testa.bombetta2 = (t, x, y, [c, ombra, luce, nastro]) => { t.pezzo(NERO, q => { q.ellisse(x, y - 7, 6, 5, c); q.rett(x - 6, y - 7, 12.6, 3, c); q.rett(x - 6, y - 8, 2.6, 4, ombra); q.rett(x - 6, y - 6, 12.6, 1.6, nastro); q.rett(x - 9, y - 4.6, 18.6, 1.8, c); }); t.pezzo(null, q => { q.linea(x - 1, y - 11, x + 3, y - 10.6, luce); q.linea(x - 8, y - 4.4, x + 8, y - 4.4, luce, 0.8); }); };
  // Il giornale di ieri, sotto al braccio dietro
  ADDOSSO.mano.giornale = (t, { sx, sy, m }) => { t.pezzo(NERO, q => { q.poligono([[sx - m - 7, sy + 7], [sx - m + 4, sy + 5], [sx - m + 5, sy + 9], [sx - m - 6, sy + 11]], CARTA[0]); }); t.pezzo(null, q => { q.linea(sx - m - 5, sy + 8.6, sx - m + 2, sy + 7.2, '#6a5a50'); q.linea(sx - m - 5, sy + 10.2, sx - m + 2, sy + 8.8, CARTA[1]); }); };
  // Il soprabito fino al ginocchio, aperto dietro
  ADDOSSO.davanti.soprabito = (t, { sx, sy, bx, by, m, p }, [c, ombra, luce, bottoni, z = 38]) => {
    const v = p.busto * 0.5; t.pezzo(NERO, q => { q.poligono([[sx - m - 1, sy - 1], [sx + m, sy - 1], [bx + m, by], [bx + m + 2, z], [bx - m - 3 - v, z + 1], [bx - m, by]], c); q.poligono([[sx - m - 1, sy - 1], [sx - m + 2, sy - 1], [bx - m + 2, by], [bx - m + 1 - v, z], [bx - m - 3 - v, z + 1], [bx - m, by]], ombra); });
    t.pezzo(null, q => { q.linea(sx + 1.5, sy + 1, bx + 1.5, z - 1, ombra); q.linea(sx + m - 1, sy, bx + m - 1, by, luce); q.linea(bx + m - 1, by, bx + m + 1, z - 2, luce); for (const h of [3, 7, 11]) q.rett(sx + 3 - (sx - bx) * h / 14, sy + h, 1.3, 1.3, bottoni); });
  };
  // Il rotolo dei biglietti alla cinta della Bigliettaia, e gli occhialini
  ADDOSSO.davanti.rotolo2 = (t, { bx, by, m }) => { t.pezzo(NERO, q => { q.ellisse(bx - m + 1, by + 3, 5, 5, CARTA[0]); }); t.pezzo(null, q => { q.ellisse(bx - m + 1, by + 3, 3.2, 3.2, CARTA[1]); q.ellisse(bx - m + 1, by + 3, 2.4, 2.4, CARTA[0]); q.ellisse(bx - m + 1, by + 3, 1.2, 1.2, NERO); }); };
  ADDOSSO.testa.severa = (t, x, y, [cappello, ombra, oro], chiusi) => {
    t.pezzo(NERO, q => { q.poligono([[x - 5, y - 5], [x - 4, y - 11], [x + 5, y - 11], [x + 5, y - 5]], cappello); q.rett(x - 4.6, y - 11, 2.6, 6, ombra); q.rett(x - 5, y - 6, 10.4, 1.6, oro); });
    t.pezzo(null, q => { for (const d of [0.4, 4.2]) { q.ellisse(x + d + 0.8, y + 0.6, 1.9, 1.9, OTTONE[0]); q.ellisse(x + d + 0.8, y + 0.6, 1.2, 1.2, chiusi ? '#7a4c40' : '#eaf6ff'); } if (!chiusi) { q.rett(x + 1.4, y + 0.2, 0.8, 1, NERO); q.rett(x + 5.2, y + 0.2, 0.8, 1, NERO); q.linea(x - 0.6, y - 2.4, x + 2, y - 1.6, '#4a2430'); q.linea(x + 6, y - 2.4, x + 4.4, y - 1.6, '#4a2430'); } q.rett(x + 1.6, y + 4.2, 3.4, 0.9, '#8e2436'); });
  };
  // Al Capostazione la faccia gliel'hanno tolta per metterci l'orologio della stazione: i buchi della carica sono gli occhi, le lancette i baffi.
  // rotto: il vetro è andato, e dai buchi esce rosso. ora: di quanto girano le lancette
  ADDOSSO.testa.quadrante = (t, x, y, rotto, chiusi, s) => {
    const r = 8.6, ora = s.ora || 0, L = rotto ? '#8c1f2a' : '#1e1a28';
    t.pezzo(NERO, q => { q.ellisse(x + 0.5, y, r + 1.4, r + 1.4, OTTONE[0]); });
    t.pezzo(null, q => {
      q.ellisse(x + 0.5, y, r + 0.6, r + 0.6, OTTONE[1]); q.ellisse(x + 0.5, y, r - 0.3, r - 0.3, rotto ? '#e0cca8' : '#f8f0d8'); q.linea(x - 5.4, y - 6.4, x - 7.4, y - 3, OTTONE[2], 1.2);
      for (let i = 0; i < 12; i++) { const g = i * 30 * RAD, d = r - 1.6; q.rett(x + 0.5 + Math.cos(g) * d - 0.5, y + Math.sin(g) * d - 0.5, i % 3 ? 0.9 : 1.5, i % 3 ? 0.9 : 1.5, '#4a4050'); }
      for (const d of [-2.2, 3.4]) { if (chiusi) q.rett(x + d - 1, y - 2.2, 2.4, 0.8, NERO); else { q.ellisse(x + d, y - 2.2, 1.5, 1.5, NERO); if (rotto) q.rett(x + d - 0.4, y - 2.6, 1, 1, '#ff5a4a'); } }
    });
    t.pezzo(null, q => { for (const [g, l, z] of [[186 + ora, 6, 1.7], [-8 + ora * 1.7, 7, 1.3]]) q.linea(x + 0.5, y + 1.6, x + 0.5 + Math.cos(g * RAD) * l, y + 1.6 - Math.sin(g * RAD) * l, L, z); q.ellisse(x + 0.5, y + 1.6, 1.3, 1.3, OTTONE[1]); });
    if (rotto) t.pezzo(null, q => { q.linea(x + 3, y - 8, x + 1, y - 4, NERO); q.linea(x + 1, y - 4, x + 5.6, y + 0.6, NERO); q.linea(x + 1, y - 4, x - 5, y - 4.4, NERO); q.linea(x + 5.6, y + 0.6, x + 4, y + 6.4, NERO); q.poligono([[x + 5, y + 3], [x + 8, y + 2], [x + 6, y + 6]], '#241318'); });
  };
  // Il pastrano del Capostazione: doppiopetto, spalline con la frangia, catena da un taschino all'altro. strappato: l'orlo della seconda barra
  ADDOSSO.davanti.pastrano = (t, { sx, sy, bx, by, m, p }, [c, ombra, luce, fodera, strappato]) => {
    const z = 43, v = p.busto * 0.4, a = bx - m - 5 - v, b = bx + m + 3;
    t.pezzo(NERO, q => {
      q.poligono([[sx - m - 2, sy - 2], [sx + m + 1, sy - 2], [bx + m + 0.5, by], [b, z], ...(strappato ? [[b - 3, z - 4], [b - 5, z], [bx + 1, z - 5], [bx - 2, z], [bx - 5, z - 3], [a + 3, z + 1]] : []), [a, z], [bx - m - 0.5, by]], c);
      q.poligono([[sx - m - 2, sy - 2], [sx - m + 2, sy - 2], [bx - m + 2, by], [a + 4, z - (strappato ? 3 : 0)], [a, z], [bx - m - 0.5, by]], ombra);
      q.poligono([[bx + 1, by + 1], [bx + 3, by + 1], [bx + 5, z - 1], [bx + 1, z - 1]], fodera);
    });
    t.pezzo(null, q => {
      q.linea(sx + m - 0.4, sy, bx + m - 0.5, by, luce); q.linea(bx + m - 0.5, by, b - 1, z - 2, luce); q.linea(bx + 0.4, by + 1, bx + 0.4, z - 2, ombra); q.linea(sx + 1.6, sy, bx + 1.2, by, ombra, 0.8);
      for (const h of [2, 5.4, 8.8]) for (const d of [-1.6, 3.6]) q.rett(sx + d - (sx - bx) * h / 12, sy + h, 1.4, 1.4, OTTONE[2]);
      q.rett(bx - m + 0.4, by - 1, m * 2 - 0.4, 2, '#2a2030'); q.rett(bx + 0.4, by - 1, 2.4, 2, OTTONE[0]);
      q.linea(bx - 3, by - 3.4, bx + 1, by - 1.6, OTTONE[0], 0.8); q.linea(bx + 1, by - 1.6, bx + 5, by - 3.4, OTTONE[0], 0.8);
      if (!strappato) q.rett(a + 1, z - 1.6, b - a - 1, 1, OTTONE[1]);
    });
    for (const d of [-m - 1, m - 2.6]) t.pezzo(NERO, q => { q.rett(sx + d - 1.4, sy - 3.4, 5.4, 2, OTTONE[0]); for (let i = 0; i < 4; i++) q.rett(sx + d - 1.2 + i * 1.4, sy - 1.4, 0.8, 2.2, OTTONE[2]); });
  };
  // Il fischietto d'ottone: appeso, o dove avrebbe la bocca quando chiama
  ADDOSSO.testa.fischio2 = (t, x, y, [cordino], chiusi, s) => {
    const b = s.soffia, [u, v] = b ? [x + 7, y + 5] : [x + 1, y + 16];
    t.pezzo(null, q => { q.linea(x - 3, y + 9, u, v, cordino); q.linea(x + 4, y + 9, u + 1, v, cordino); }); t.pezzo(NERO, q => { q.rett(u, v - 1, 5, 2.2, OTTONE[0]); q.ellisse(u + 1, v + 1, 2.2, 2.2, OTTONE[0]); }); t.pezzo(null, q => q.rett(u, v - 0.8, 4, 0.7, OTTONE[2]));
    if (b) t.pezzo(null, q => { for (const [a, c, d, e] of [[7, -4, 11, -7], [8, 0, 13, 0], [7, 4, 11, 7]]) q.linea(u + a, v + c, u + d, v + e, '#ffffff', 1.4); });
  };
  // Il vapore di un treno che non si vede, dalle spalle. fase: a che punto è
  ADDOSSO.dietro.vapore2 = (t, { sx, sy, m, p }, [c, ombra]) => { const k = (p.onda || 0) % 4; t.pezzo(NERO, q => { for (const [a, b, r] of [[-m - 4, 2, 4], [-m - 8, -4 - k, 4.6 - k * 0.3], [-m - 5, -11 - k, 3.6], [-m - 10, -17 - k, 2.6]]) { q.ellisse(sx + a, sy + b, r, r, c); } }); t.pezzo(null, q => { for (const [a, b, r] of [[-m - 4, 3.6, 2.6], [-m - 8, -2 - k, 3]]) q.ellisse(sx + a, sy + b, r, r * 0.6, ombra); }); };

  Object.assign(STILI, {
    facchino: {
      k: 1.4, lato: 104, dx: 20, dy: 32, largo: 7, braccia: 6, pelle: '#c89a84', pelleOmbra: '#8c6458', capelli: '#3a2c30', capelliLuce: '#5c4850', veste: '#a8403c', vesteOmbra: '#6c2630', vesteLuce: '#d87460', bracci: '#a8403c', polsini: '#e0b050', gambe: '#352c40', stivali: '#1e1a28', cinta: '#e0b050', guanti: '#f0e8d8',
      alamari: '#e0b050', pila: 'chiusa', tamburello: ['#a8403c', '#6c2630', '#d87460', '#e0b050'], arma: 'valigetta', bagaglio: [CUOIO, 1.15], scia: '#ffd0a8',
    },
    pendolare: {
      k: 1, lato: 72, dx: 12, dy: 14, pelle: '#241f30', pelleOmbra: '#14111c', capelli: '#241f30', capelliLuce: '#241f30', veste: '#5f6a7c', vesteOmbra: '#3c4454', vesteLuce: '#94a0b4', bracci: '#5f6a7c', gambe: '#3a3644', stivali: '#1e1a28', cinta: '#3c4454', guanti: '#8a6a50',
      soprabito: ['#5f6a7c', '#3c4454', '#94a0b4', '#c8ccd8'], smarrito: ['#b06a3c', '#74422c', '#ffe08a'], bombetta2: ['#3a3644', '#241f30', '#6c6880', '#8a3a40'], giornale: true, arma: 'valigetta', bagaglio: [['#6e4a34', '#44302a', '#a87a54'], 0.85], scia: '#d8dce8',
    },
    lanternista: {
      k: 1.1, lato: 76, dx: 10, dy: 20, pelle: '#d8b8a0', pelleOmbra: '#9c7c6c', capelli: '#c8c8c4', capelliLuce: '#ffffff', veste: '#3f7a58', vesteOmbra: '#28503e', vesteLuce: '#74b088', bracci: '#3f7a58', gambe: '#2e3440', stivali: '#1e1a28', cinta: '#d8a848', polsini: '#d8a848',
      soprabito: ['#3f7a58', '#28503e', '#74b088', '#ffe8a0', 37], visiera: ['#3f7a58', '#28503e', '#74b088', '#28303c', '#ffe8a0', 2], baffoni: '#e8e8e4', arma: 'lanterna', vetro2: ['#58d088', '#e0ffe8'], scia: '#a8f0c0',
    },
    bigliettaia: {
      k: 1.85, lato: 144, dx: 15, dy: 38, largo: 5, braccia: 4, pelle: '#e8cdb8', pelleOmbra: '#a88c80', capelli: '#8a8494', capelliLuce: '#c4c0d0', veste: '#a03b4a', vesteOmbra: '#661f34', vesteLuce: '#d87078', bracci: '#a03b4a', polsini: '#f6ecd0', gambe: '#3a2436', stivali: '#1e1a28', cinta: '#d8a848',
      tunica: true, balza: ['#661f34', '#d8a848'], alamari: '#ffe8a0', crocchia: '#6c6678', severa: ['#7c2438', '#52182a', '#d8a848'], pergamena: [CARTA[0], CARTA[1], CARTA[2], CARTA[2]], rotolo2: true, arma: 'punzone', legno: '#7c2438', ferro: '#a4a9bd', ferroLuce: '#ffffff', scia: '#ffc8c0',
    },
    capostazione: {
      k: 2.1, lato: 184, dx: 30, dy: 74, alto: 9, largo: 8, braccia: 6, pelata: true, pelle: '#2a2030', pelleOmbra: '#14111c', capelli: '#2a2030', capelliLuce: '#2a2030', veste: '#34487c', vesteOmbra: '#1f2b50', vesteLuce: '#6c88c8', bracci: '#34487c', polsini: '#d8a848', gambe: '#242438', stivali: '#14111c', cinta: '#d8a848', guanti: '#f0e8d8',
      pastrano: ['#34487c', '#1f2b50', '#6c88c8', '#8c2434'], quadrante: 'sano', visiera: ['#c03440', '#7c1e30', '#ff8a7c', '#1f2b50', '#ffe8a0', 6], fischio2: ['#c03440'], arma: 'paletta2', disco: 1, legno: '#e8dcc0', ferroLuce: '#ffffff', scia: '#ffb0a0',
    },
  });
  STILI.facchinoAperta = { ...STILI.facchino, pila: 'aperta', vuota: true };
  STILI.pendolareAperta = { ...STILI.pendolare, vuota: true };
  STILI.capostazioneDue = { ...STILI.capostazione, quadrante: 'rotto', vapore2: ['#c8ccdc', '#8a90a8'], pastrano: ['#34487c', '#1f2b50', '#6c88c8', '#d84a3c', true] };
  const quadrante = ADDOSSO.testa.quadrante; ADDOSSO.testa.quadrante = (t, x, y, come, chiusi, s) => quadrante(t, x, y, come === 'rotto', chiusi, s);

  { const { visiera, fischio2 } = ADDOSSO.testa; delete ADDOSSO.testa.visiera; delete ADDOSSO.testa.fischio2; Object.assign(ADDOSSO.testa, { visiera, fischio2 }); }      // il berretto va sopra all'orologio

  /* --- Il Facchino: porta le valigie di tutti, e di chi fossero non se lo ricorda ------------------------------------------------------ */
  // Chi ha una valigia in mano la fa girare da dietro. apre: lo sforzo, lo scatto, e tutto quanto per aria
  const conValigia = (nome, aperta, giu) => {
    const c = aperta ? nome + 'Aperta' : nome, q = p => figura(c, p), v = p => figura(nome + 'Aperta', p), M = [31, 29];
    const esplode = (p, k) => { const f = v(p), t = f.t || f, s = STILI[nome], K = s.k || 1; volano(t, (p.mano[0] + 2) * K + s.dx, (p.mano[1] + 2) * K + s.dy, k, 24 * K); return f; };
    return [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [M[0], M[1] + g], dietro: [14, 31 + g], arma: -90 + [0, 2, 5, 2][i] })),
      [
        q({ x: -1, busto: -1, mano: [24, 30], dietro: [13, 30], piedi: [16, 27], arma: -112 }),
        q({ x: -2, giu: 1, busto: -3, mano: [14, 28], dietro: [16, 28], piedi: [14, 27], arma: -152 }),
        q({ x: 1, giu: 1, busto: 2, mano: [28, 30], dietro: [13, 27], piedi: [15, 30], arma: -62, scia: [-120, -50, 25] }),
        q({ x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [37, 26], dietro: [12, 29], piedi: [14, 32], arma: 8, scia: [-60, 20, 27], acceso: true }),
        q({ x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [36, 25], dietro: [12, 30], piedi: [14, 32], arma: 16 }),
        q({ x: 1, giu: 1, busto: 1, mano: [33, 29], dietro: [14, 31], piedi: [16, 28], arma: -64 })],
      [q({ x: -3, busto: -3, testa: [-2, 1], mano: [30, 25], dietro: [10, 25], piedi: [16, 25], arma: -60, chiusi: true }), q({ x: -1, busto: -1, testa: [-1, 1], mano: [30, 28], dietro: [13, 29], piedi: [17, 26], arma: -78, chiusi: true })],
      caduta(c),
      aperta ? [0, 0, 0, 0, 0, 0].map(() => q({ mano: M, dietro: [14, 31], arma: -90 })) : [
        q({ giu: 1, busto: 1, mano: [32, 31], dietro: [24, 32], arma: -84 }), q({ x: 1, giu: 1, busto: 1, testa: [0, 1], mano: [33, 30], dietro: [25, 31], arma: -98 }),
        esplode({ x: -2, busto: -3, testa: [-2, 0], mano: [32, 27], dietro: [10, 24], piedi: [15, 26], arma: -70, chiusi: true }, 0.45), esplode({ x: -2, busto: -3, testa: [-2, 0], mano: [32, 28], dietro: [10, 25], piedi: [15, 26], arma: -80, chiusi: true }, 0.8),
        esplode({ x: -1, busto: -1, testa: [0, 1], mano: [31, 29], dietro: [13, 29], piedi: [16, 26], arma: -88 }, 1.1), v({ testa: [1, 2], mano: M, dietro: [14, 31], arma: -90 })],
    ];
  };
  for (const [nome, l, via] of [['facchino', 104, 8], ['pendolare', 72, 10]]) for (const aperta of [false, true]) foglio(nome + (aperta ? '-aperta' : ''), l, l, conValigia(nome, aperta).slice(0, aperta ? 4 : 5), via);

  /* --- Il Baule: in piedi, come viaggiavano quelli che partivano per sempre. Si apre come un armadio, e dentro c'è la fame ----------------- */
  const baule = ({ x = 0, su = 0, giu = 0, apre = 0, chiuso, rotto, g = 0, vola = 0 }) => {
    const t = new Tela(112, 112), a = 54 + x, b = 105 - su, h = 74 - giu, y = b - h, o = apre + (rotto ? 5 : 0), M = CUOIO, L = '#3e2018', l = 24;
    for (const d of [-l - o, l + o - 9]) t.pezzo(NERO, q => { q.rett(a + d, b - 3, 9, 4, OTTONE[1]); });
    if (o) {                                     // dentro: buio, le grucce, i denti, e una cravatta al posto della lingua
      t.pezzo(NERO, q => q.rett(a - o - 1, y + 3, o * 2 + 2, h - 8, '#1c0c16'));
      if (o > 8) { t.rett(a - o, y + 11, o * 2, 2, OTTONE[0]); for (let u = a - o + 5; u < a + o - 3; u += 8) { t.linea(u, y + 12, u - 3, y + 17, FERRO[0]); t.linea(u, y + 12, u + 3, y + 17, FERRO[0]); t.poligono([[u - 3, y + 17], [u + 3, y + 17], [u + 3, y + 30], [u - 3, y + 28]], u % 16 > 7 ? '#5c3a58' : '#3c3a5c'); } }
      t.pezzo(NERO, q => { for (let v = y + 8; v < b - 10; v += 9) { q.poligono([[a - o, v], [a - o + Math.min(7, o * 0.8), v + 3.5], [a - o, v + 7]], '#f6ecd0'); q.poligono([[a + o, v + 4], [a + o - Math.min(7, o * 0.8), v + 7.5], [a + o, v + 11]], '#f6ecd0'); } });
      if (o > 4) t.pezzo(NERO, q => { const u = o > 12 ? 14 : 5; q.poligono([[a - 2, b - 26], [a + 3, b - 26], [a + 5 + u, b - 6], [a + u, b - 2], [a + u - 3, b - 8]], '#c03448'); q.linea(a, b - 20, a + u, b - 6, '#f0788a'); });
    }
    for (const v of [-1, 1]) {                   // le due metà, con cantonali, doghe e borchie
      const da = v < 0 ? a - l - o : a + o, fa = da + l;
      t.pezzo(NERO, q => { q.rett(da, y, l, h, M[0]); q.rett(da, y, l, 3, M[2]); q.rett(da, b - 8, l, 8, M[1]); q.rett(v < 0 ? da : fa - 5, y + 3, 5, h - 6, M[v < 0 ? 1 : 0]); for (const k of [0.3, 0.66]) { q.rett(da, y + h * k, l, 5, L); q.rett(da, y + h * k, l, 1, '#7a4430'); } });
      for (const k of [y, b - 8]) { t.rett(v < 0 ? da : fa - 8, k, 8, 8, OTTONE[0]); t.rett(v < 0 ? da : fa - 8, k, 8, 1, OTTONE[2]); t.rett(v < 0 ? da + 7 : fa - 8, k, 1, 8, OTTONE[1]); t.rett((v < 0 ? da : fa - 8) + 3, k + 3, 2, 2, NERO); }
      for (const k of [0.3, 0.66]) for (const d of [5, l - 7]) t.rett(da + d, y + h * k + 2, 2, 2, OTTONE[2]);
    }
    // le etichette dei posti: nessuna parla del ritorno
    const s = a - l - o, d = a + o; t.pezzo(NERO, q => { q.ellisse(s + 12, y + 15, 5, 5, '#c8505a'); q.poligono([[d + 5, y + h * 0.66 + 9], [d + 16, y + h * 0.66 + 7], [d + 17, y + h * 0.66 + 13], [d + 6, y + h * 0.66 + 15]], CARTA[0]); q.rett(s + 7, y + h * 0.3 + 10, 10, 8, '#7cb094'); });
    t.rett(s + 9, y + 14, 6, 2, '#f6ecd0'); t.rett(s + 9, y + h * 0.3 + 12, 6, 1, '#f6ecd0'); t.rett(s + 9, y + h * 0.3 + 15, 4, 1, '#f6ecd0'); t.linea(d + 7, y + h * 0.66 + 11, d + 14, y + h * 0.66 + 10, CARTA[2]);
    // la serratura: un occhio solo. Aperto il baule resta sulla metà di destra
    const ex = o > 3 ? d + 8 : a, ey = y + 21; t.pezzo(NERO, q => { q.ellisse(ex, ey, 9, 10, OTTONE[0]); q.ellisse(ex, ey, 7, 8, OTTONE[1]); }); t.ellisse(ex, ey, 6, 6.5, '#1c0c16');
    if (chiuso) t.rett(ex - 4, ey, 9, 2, '#ffd45a'); else { t.ellisse(ex + 1, ey, 3.6, 4.4, '#ffd45a'); t.rett(ex + 1, ey - 3, 2, 6, '#1c0c16'); }
    if (o < 2) for (const k of [0.66]) { t.pezzo(NERO, q => q.rett(a - 5, y + h * k - 1, 10, 7, OTTONE[0])); t.rett(a - 1, y + h * k + 1, 2, 3, NERO); }
    if (rotto) { t.pezzo(NERO, q => { q.poligono([[s + l - 2, y + h * 0.5], [s + l + 4, y + h * 0.5], [s + l + 1, y + h * 0.5 + 19], [s + l - 5, y + h * 0.5 + 18]], '#f6ecd0'); q.rett(s + l - 5, y + h * 0.5 + 17, 6, 3, '#6a7ca8'); }); }
    if (vola) volano(t, a, y + 24, vola, 40);
    return g ? posato(t.ruotata(g, a, b - 30, 8, -14), 105) : t;
  };
  for (const rotto of [false, true]) foglio('baule' + (rotto ? '-aperta' : ''), 112, 112, [
    [{}, { giu: 1 }, { giu: 2, apre: 1 }, { giu: 1 }].map(p => baule({ ...p, rotto })),
    [{ x: -4, giu: 4 }, { x: -5, su: 3, apre: 7 }, { x: 4, su: 8, apre: 16 }, { x: 10, giu: 2, apre: 19 }, { x: 10, giu: 4, apre: 2, chiuso: true }, { x: 4, giu: 2 }].map(p => baule({ ...p, rotto })),
    [{ x: -5, giu: 3, apre: 3, chiuso: true }, { x: -2, giu: 1, apre: 1, chiuso: true }].map(p => baule({ ...p, rotto })),
    [{ x: -4, giu: 2, apre: 4, chiuso: true }, { x: -3, giu: 4, apre: 9, chiuso: true }, { g: -24, apre: 6, chiuso: true }, { g: -62, apre: 8, chiuso: true }, { g: -90, apre: 8, chiuso: true }, { g: -90, apre: 8, chiuso: true }].map(p => baule({ ...p, rotto })),
    ...(rotto ? [] : [[baule({ giu: 3 }), baule({ giu: 6, apre: 1, chiuso: true }), baule({ su: 4, apre: 15, chiuso: true, vola: 0.5 }), baule({ giu: 1, apre: 11, vola: 0.85 }), baule({ giu: 2, apre: 3, vola: 1.1, rotto: true }), baule({ rotto: true })]]),
  ], 14);

  /* --- La Talpa: la galleria l'ha scavata lei, molto prima dei binari. Ha degli occhiali da fuochista, e non le servono --------------------- */
  const talpa = ({ x = 0, su = 0, giu = 0, testa: [tx, ty] = [0, 0], davanti = [0, 0], dietro = [0, 0], bocca = 0, chiusi, g = 0, scia }) => {
    const t = new Tela(84, 72), a = 34 + x, b = 66 - su, y = b - 20 + giu, [c, ombra, luce] = ['#6e5650', '#443438', '#a08078'], [R, RO] = ['#f0a0a0', '#b0646c'];
    const zampa = (u, v, lontana) => { t.pezzo(NERO, q => { q.ellisse(u, v, 7, 6, lontana ? RO : R); for (const [d, e] of [[4, -6], [7, -2], [8, 2], [5, 5]]) { q.linea(u + d * 0.6, v + e * 0.7, u + d + 4, v + e + 2, '#f6ecd0', 2); } }); if (!lontana) t.rett(u - 4, v - 3, 5, 1, '#ffd0c8'); };
    t.pezzo(NERO, q => { q.linea(a - 19, y + 9, a - 27, y + 5, RO, 3); });
    zampa(a + 11 + dietro[0], b - 5 + dietro[1], true);
    t.pezzo(NERO, q => { q.rett(a - 15, b - 5, 13, 5, RO); });
    t.pezzo(NERO, q => { q.ellisse(a - 3, y + 2, 20, 17 - giu / 2, c); });
    t.pezzo(null, q => { q.ellisse(a - 8, y + 8, 13, 9, ombra); q.ellisse(a - 5, y + 3, 14, 10, c); q.linea(a - 14, y - 9, a, y - 13, luce, 2); for (const [u, v] of [[-16, -2], [-9, -6], [-2, -3], [-12, 4]]) q.rett(a + u, y + v, 3, 1, luce); });
    const hx = a + 15 + tx, hy = y - 3 + ty;
    t.pezzo(NERO, q => { q.ellisse(hx, hy, 11, 10, c); q.poligono([[hx + 5, hy - 6], [hx + 19, hy + 1], [hx + 19, hy + 5], [hx + 5, hy + 8]], c); });
    if (bocca) { t.pezzo(NERO, q => q.poligono([[hx + 6, hy + 6], [hx + 17, hy + 5], [hx + 13, hy + 7 + bocca], [hx + 7, hy + 8 + bocca / 2]], '#8e2436')); t.rett(hx + 13, hy + 5, 2, 3, '#ffffff'); t.rett(hx + 9, hy + 6, 2, 3, '#ffffff'); }
    t.pezzo(NERO, q => { for (const [u, v] of [[0, -4], [4, -2], [4, 3], [0, 5], [-2, 1]]) q.rett(hx + 18 + u, hy + 2 + v, 3, 3, R); q.rett(hx + 18, hy, 5, 6, R); });       // il naso a stella
    t.rett(hx + 20, hy + 1, 2, 2, '#ffe0dc');
    t.linea(hx - 9, hy - 5, hx + 9, hy - 5, '#3a2c30', 3); for (const d of [-1, 7]) { t.pezzo(NERO, q => q.ellisse(hx + d, hy - 5, 4, 4, OTTONE[0])); t.ellisse(hx + d, hy - 5, 2.4, 2.4, chiusi ? '#5a4030' : '#8ee0d8'); if (!chiusi) t.rett(hx + d - 1, hy - 6, 1, 1, '#ffffff'); }
    zampa(a + 4 + davanti[0], b - 5 + davanti[1]);
    if (scia) for (const d of [0, 6, 12]) { t.linea(a + 32 + d / 3, y - 18 + d, a + 40 - d / 2, y + 8 + d, '#ffffff', 2); }
    return g ? posato(t.ruotata(g, a, b - 12, 6, -18), 66) : t;
  };
  foglio('talpa', 84, 72, [
    [{}, { giu: 1 }, { giu: 2, testa: [0, 1] }, { giu: 1, testa: [1, 0] }].map(talpa),
    [{ x: -3, giu: 3, testa: [-3, 2] }, { x: -5, giu: 4, testa: [-4, 2], davanti: [-3, -3] }, { x: 3, su: 8, davanti: [14, -20], dietro: [12, -16], bocca: 3, testa: [1, -2] }, { x: 9, su: 1, davanti: [20, -6], dietro: [13, -3], bocca: 5, testa: [2, 1], scia: true }, { x: 8, davanti: [17, 0], dietro: [11, 0], testa: [1, 2] }, { x: 3, giu: 1 }].map(talpa),
    [{ x: -5, giu: 1, testa: [-3, -3], bocca: 3, chiusi: true, davanti: [2, -5] }, { x: -2, testa: [-1, -1], chiusi: true }].map(talpa),
    [{ x: -4, testa: [-3, -4], bocca: 3, chiusi: true }, { x: -3, giu: 4, testa: [0, 4], chiusi: true }, { g: -50, chiusi: true }, { g: -120, chiusi: true }, { g: -176, chiusi: true }, { g: -176, chiusi: true }].map(talpa),
  ], 8);

  /* --- I Piccioni: tre, e si dividono tutto tranne le briciole ------------------------------------------------------------------------------ */
  // Uno solo, visto di lato. ali: null se sono chiuse, altrimenti da -1 (giù) a 1 (su)
  const piccione = (t, x, y, { ali = null, c = ['#8a90a4', '#565c74', '#bcc2d4'], becco = 0, testa: [tx, ty] = [0, 0], biglietto, chiusi, zampe = true, capovolto }) => {
    const v = capovolto ? -1 : 1, Y = d => y + d * v;
    if (ali !== null) t.pezzo(NERO, q => q.poligono([[x - 4, Y(-3)], [x + 4, Y(-3)], [x - 3, Y(-3 - ali * 14)], [x - 11, Y(-4 - ali * 15)]], c[1]));
    t.pezzo(NERO, q => { q.poligono([[x - 8, Y(-1)], [x - 17, Y(1)], [x - 16, Y(5)], [x - 6, Y(4)]], c[1]); if (zampe) { q.linea(x - 1, Y(6), x - 1, Y(11), '#e07a5c'); q.linea(x + 3, Y(6), x + 3, Y(11), '#e07a5c'); q.rett(x - 1, Y(11), 3, 1, '#e07a5c'); q.rett(x + 3, Y(11), 3, 1, '#e07a5c'); } });
    t.pezzo(NERO, q => { q.ellisse(x, y, 9, 7, c[0]); q.poligono([[x + 3, Y(-4)], [x + 5 + tx, Y(-11 + ty)], [x + 11 + tx, Y(-9 + ty)], [x + 9, Y(1)]], '#5c9a88'); q.ellisse(x + 8 + tx, Y(-11) + ty, 4, 4, c[0]); q.poligono([[x + 11 + tx, Y(-12) + ty], [x + 16 + tx, Y(-10) + ty], [x + 11 + tx, Y(-9) + ty]], '#e8c070'); if (becco) q.poligono([[x + 11 + tx, Y(-9) + ty], [x + 15 + tx, Y(-7) + ty + becco], [x + 11 + tx, Y(-7) + ty]], '#c89a4c'); });
    t.linea(x + 4, Y(-3), x + 9, Y(-4), '#a070b0', 2); t.rett(x - 4, Y(4), 8, 1, c[1]);
    if (chiusi) t.rett(x + 8 + tx, Y(-12) + ty, 2, 1, NERO); else { t.rett(x + 8 + tx, Y(-13) + ty, 2, 2, '#ff8a4a'); t.rett(x + 9 + tx, Y(-13) + ty, 1, 1, NERO); }
    if (ali === null) { t.pezzo(NERO, q => q.poligono([[x - 11, Y(1)], [x - 5, Y(-5)], [x + 3, Y(-3)], [x + 2, Y(3)], [x - 5, Y(4)]], c[2])); t.linea(x - 8, Y(1), x + 1, Y(1), c[1], 2); }
    else { t.pezzo(NERO, q => q.poligono([[x - 6, Y(-2)], [x + 5, Y(-2)], [x + 2, Y(-5 - ali * 12)], [x - 5, Y(-6 - ali * 19)], [x - 12, Y(-4 - ali * 17)], [x - 9, Y(-3 - ali * 8)]], c[2])); t.linea(x - 8, Y(-3 - ali * 8), x + 2, Y(-3 - ali * 6), c[1], 2); }
    if (biglietto) { t.pezzo(NERO, q => q.rett(x + 14 + tx, Y(-11) + ty, 8, 5, CARTA[0])); t.rett(x + 16 + tx, Y(-9) + ty, 4, 1, CARTA[2]); }
  };
  const SCURO = ['#5c6078', '#3c4058', '#8a90ac'], BIANCO = ['#d8d4cc', '#9c98a0', '#ffffff'];
  // Due in aria e uno per terra, che è quello che decide. Ognuno: [x, y, come]
  const stormo = (uno, due, tre) => { const t = new Tela(92, 84); piccione(t, 24, 30, { c: SCURO, zampe: false, ...due[2], ...0 }); const o = new Tela(92, 84); t.px.fill(null); piccione(o, due[0], due[1], { c: SCURO, zampe: false, ...due[2] }); piccione(o, tre[0], tre[1], { c: BIANCO, zampe: false, ...tre[2] }); piccione(o, uno[0], uno[1], { ...uno[2] }); return o; };
  foglio('piccioni', 92, 84, [
    [0, 1, 2, 3].map(i => stormo([44, 66, { testa: [[0, 0], [1, 0], [2, 1], [1, 0]][i] }], [24, 40 + [0, -1, -2, -1][i], { ali: [1, 0.2, -0.7, 0.2][i] }], [58, 32 + [-1, 0, 1, 0][i], { ali: [-0.6, 0.3, 1, 0.3][i], biglietto: true }])),
    [
      stormo([42, 66, { testa: [-2, 1] }], [22, 38, { ali: 0.3 }], [54, 30, { ali: 1, biglietto: true }]), stormo([40, 64, { testa: [-3, 1], ali: 0.6 }], [20, 36, { ali: 1 }], [50, 26, { ali: 0.6, biglietto: true }]),
      stormo([48, 58, { ali: 1, becco: 2, zampe: false }], [30, 38, { ali: -0.6, becco: 2 }], [60, 30, { ali: -0.5 }]), stormo([62, 58, { ali: -0.5, becco: 3, zampe: false }], [42, 42, { ali: 0.8, becco: 3 }], [68, 36, { ali: 1, becco: 3 }]),
      stormo([60, 60, { ali: 0.6, zampe: false }], [38, 40, { ali: -0.5 }], [66, 34, { ali: 0.2 }]), stormo([50, 65, {}], [28, 40, { ali: 0.5 }], [60, 32, { ali: -0.4, biglietto: true }])],
    [stormo([39, 66, { testa: [-3, -1], chiusi: true, becco: 2, ali: 0.5 }], [18, 36, { ali: 1, chiusi: true }], [52, 28, { ali: 1, chiusi: true }]), stormo([42, 66, { testa: [-1, 0], chiusi: true }], [22, 39, { ali: 0.4, chiusi: true }], [56, 31, { ali: 0.4, biglietto: true }])],
    [
      stormo([40, 66, { testa: [-3, -1], chiusi: true, ali: 0.5 }], [18, 38, { ali: 1, chiusi: true }], [54, 30, { ali: 1, chiusi: true }]), stormo([42, 66, { testa: [0, 4], chiusi: true }], [20, 50, { ali: -0.6, chiusi: true }], [60, 44, { ali: 0.9, chiusi: true }]),
      stormo([42, 68, { chiusi: true, capovolto: true, ali: -0.2 }], [20, 62, { ali: 0.9, chiusi: true }], [66, 58, { ali: 0.9, chiusi: true }]), ...[0, 1, 2].map(() => stormo([42, 66, { chiusi: true, capovolto: true }], [20, 67, { chiusi: true, capovolto: true }], [68, 67, { chiusi: true, capovolto: true }]))],
  ], 6);

  /* --- L'Altoparlante: annuncia ritardi da prima che ci fossero i treni --------------------------------------------------------------------- */
  const altoparlante = ({ g = 0, x = 0, giu = 0, onde = 0, bocca = 0, spento, cade }) => {
    const t = new Tela(104, 104), a = 42, b = 98, y = 40 + giu, [c, ombra, luce] = ['#b8904c', '#74542c', '#f0d08c'];
    const base = q => { q.poligono([[a - 15, b], [a - 12, b - 5], [a + 12, b - 5], [a + 15, b]], FERRO[1]); q.rett(a - 12, b - 5, 24, 1, FERRO[0]); };
    t.pezzo(NERO, q => { q.linea(a - 2, b - 8, a - 16, b - 3, '#2a2636', 2); q.linea(a - 16, b - 3, a - 28, b - 1, '#2a2636', 2); q.rett(a - 31, b - 3, 4, 4, CARTA[2]); });
    t.pezzo(NERO, base); t.pezzo(NERO, q => { q.rett(a - 3, y + 8, 6, b - y - 12, FERRO[0]); q.rett(a - 3, y + 8, 2, b - y - 12, FERRO[1]); for (const v of [30, 46]) q.rett(a - 4, y + v, 8, 3, OTTONE[0]); });
    const su = new Tela(104, 104), m = a + x;
    // la tromba piccola, dietro: guarda in su e non dice mai la stessa cosa dell'altra
    su.pezzo(NERO, q => { q.poligono([[m - 5, y - 3], [m - 1, y - 9], [m - 11, y - 29], [m - 27, y - 15]], ombra); }); su.pezzo(NERO, q => q.poligono([[m - 29, y - 14], [m - 11, y - 32], [m - 8, y - 29], [m - 26, y - 11]], c)); su.linea(m - 26, y - 15, m - 11, y - 30, '#1c1420', 2);
    su.pezzo(NERO, q => { q.rett(m - 11, y - 8, 22, 18, '#4a4458'); q.rett(m - 11, y - 8, 22, 2, '#7a7490'); q.rett(m - 11, y + 7, 22, 3, '#2e2a3c'); });
    const B = 15 + bocca; su.pezzo(NERO, q => { q.poligono([[m + 6, y - 5], [m + 6, y + 5], [m + 30, y + B], [m + 30, y - B]], c); q.poligono([[m + 6, y + 1], [m + 6, y + 5], [m + 30, y + B], [m + 30, y + B * 0.45]], ombra); q.linea(m + 8, y - 5, m + 28, y - B + 2, luce, 2); });
    su.pezzo(NERO, q => q.ellisse(m + 31, y, 6, B + 2, c)); su.ellisse(m + 32, y, 4, B - 1, '#1c1420'); su.pezzo(NERO, q => q.ellisse(m + 31, y, 2.4, 4, OTTONE[1])); for (const v of [-0.62, 0.5]) su.rett(m + 31, y + B * v, 3, 1, '#5c3a48');
    su.pezzo(NERO, q => q.ellisse(m - 4, y - 1, 3, 3, spento ? '#5a3038' : '#ff6a4a')); if (!spento) su.rett(m - 5, y - 2, 2, 1, '#ffd0c0'); for (const v of [-3, 0, 3]) su.rett(m + 2, y + v, 4, 1, '#1c1420');
    t.incolla(g ? su.ruotata(g, a, y + 8) : su);
    for (let i = 0; i < onde; i++) for (let k = -38; k <= 38; k += 2) { const r = 44 + i * 8, q = (k + g) * RAD; t.rett(m + Math.cos(q) * r - 1, y + Math.sin(q) * r * 0.9 - 1, 2, 2, i % 2 ? '#ffffff' : '#ffe08a'); }
    return cade ? posato(t.ruotata(cade, a, b - 20, 6, 0), 98) : t;
  };
  foglio('altoparlante', 104, 104, [
    [{}, { g: 1 }, { g: 2, giu: 1 }, { g: 1 }].map(altoparlante),
    [{ g: -8, bocca: -2 }, { g: -18, bocca: -4, giu: 1 }, { g: -4, bocca: 2, onde: 1 }, { g: 6, bocca: 5, onde: 2 }, { g: 5, bocca: 4, onde: 3 }, { g: 2, bocca: 1 }].map(altoparlante),
    [{ g: -14, x: -2, spento: true }, { g: -6, x: -1, spento: true }].map(altoparlante),
    [{ g: -16, x: -2, spento: true }, { g: 24, giu: 2, spento: true }, { g: 50, giu: 6, spento: true }, { g: 64, giu: 8, spento: true, cade: -40 }, { g: 64, giu: 8, spento: true, cade: -84 }, { g: 64, giu: 8, spento: true, cade: -84 }].map(altoparlante),
  ], 2);

  /* --- Il Lanternista: dà la via libera a chi non dovrebbe partire --------------------------------------------------------------------------- */
  {
    const q = p => figura('lanternista', p), M = [35, 24];
    foglio('lanternista', 76, 76, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [M[0], M[1] + g], dietro: [15, 32 + g], arma: -90 + [0, 5, 9, 5][i] })),
      [
        q({ x: -1, busto: -1, mano: [32, 21], dietro: [14, 30], arma: -70 }), q({ x: -1, busto: -2, testa: [-1, 0], mano: [30, 17], dietro: [12, 28], piedi: [16, 27], arma: -110 }),
        q({ x: -1, giu: 1, busto: -2, testa: [-1, 0], mano: [31, 16], dietro: [12, 27], piedi: [15, 27], arma: -96, acceso: true }), q({ x: 2, giu: 1, busto: 3, testa: [1, 1], mano: [37, 24], dietro: [12, 27], piedi: [15, 30], arma: -40, acceso: true }),
        q({ x: 2, giu: 1, busto: 3, testa: [1, 1], mano: [37, 25], dietro: [12, 28], piedi: [15, 30], arma: -62, acceso: true }), q({ mano: [36, 25], dietro: [14, 31], arma: -84 })],
      [q({ x: -3, busto: -3, testa: [-2, 1], mano: [31, 24], dietro: [10, 25], piedi: [16, 25], arma: -60, chiusi: true }), q({ x: -1, busto: -1, testa: [-1, 1], mano: [33, 25], dietro: [13, 29], piedi: [17, 26], arma: -76, chiusi: true })],
      caduta('lanternista'),
    ], 4);
  }

  /* --- La Bigliettaia: il biglietto lo vuole vedere anche da chi è già arrivato ---------------------------------------------------------------- */
  {
    const q = p => figura('bigliettaia', p);
    foglio('bigliettaia', 136, 128, [
      [0, 1, 1, 0].map((g, i) => q({ giu: g, testa: [0, i === 2 ? 1 : 0], mano: [32, 29 + g], dietro: [14, 28 + g], arma: 62 + [0, 1, 3, 1][i] })),
      [
        q({ x: -1, busto: -1, mano: [26, 23], dietro: [13, 28], arma: 96 }), q({ x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [18, 19], dietro: [12, 27], piedi: [15, 27], arma: 128 }),
        q({ x: 2, giu: 1, busto: 3, mano: [31, 20], dietro: [13, 28], piedi: [15, 30], arma: 56, scia: [30, 130, 27] }), q({ x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [34, 28], dietro: [12, 29], piedi: [15, 31], arma: -4, scia: [-20, 70, 27], acceso: true }),
        q({ x: 3, giu: 2, busto: 4, testa: [1, 1], mano: [34, 28], dietro: [12, 29], piedi: [15, 31], arma: -6, acceso: true }), q({ x: 1, giu: 1, busto: 1, mano: [33, 29], dietro: [13, 29], arma: 40 })],
      colpito('bigliettaia'), caduta('bigliettaia').map((t, i) => (i > 1 ? posato(t, 124) : t)),
    ], 10);
  }

  /* --- Il Capostazione: l'orologio al posto della faccia. Alla seconda barra il vetro si rompe, e i treni passano lo stesso ------------------- */
  {
    const capo = nome => {
      const s = STILI[nome], f = ({ giu = 0, mano = [31, 31], dietro = [15, 31], ora = 0, soffia = false, ...p }) => { const h = s.alto; Object.assign(s, { ora, soffia }); const r = figura(nome, { giu: giu - h, mano: [mano[0], mano[1] - h], dietro: [dietro[0], dietro[1] - h], ...p }); Object.assign(s, { ora: 0, soffia: false }); return r; };
      const steso = (g, dx, dy) => { s.arma = 'nessuna'; const r = f({ mano: [30, 34], dietro: [13, 30], chiusi: true, cade: true, testa: [-1, 1], ora: 90 }).ruotata(g, 22, 45, dx, dy); s.arma = 'paletta2'; return r; };
      const palo = (r, x, y, g) => { const c = Math.cos(g * RAD), d = Math.sin(g * RAD); ARMI.paletta2(r, (a, b = 0) => [x - c * a + d * b, y + d * a + c * b], s, {}); return r; };
      const preso = f({ x: -3, busto: -3, testa: [-2, 1], mano: [34, 27], dietro: [8, 25], piedi: [16, 25], arma: 80, chiusi: true, ora: 40 }), V = s.quadrante === 'rotto' ? 24 : 0;
      const fermo = [0, 1, 1, 0].map((g, i) => f({ giu: g, testa: [0, i === 2 ? 1 : 0], onda: i, mano: [38, 32 + g], dietro: [9, 32 + g], arma: 80, ora: V ? V * (i - 1.5) : [0, 0, 3, 3][i] }));
      return [
        fermo,
        [
          f({ x: -1, busto: -2, mano: [22, 24], dietro: [10, 30], piedi: [15, 26], arma: 116, onda: 1, ora: 10 }), f({ x: -2, giu: 1, busto: -3, testa: [-1, 0], mano: [17, 21], dietro: [9, 29], piedi: [14, 27], arma: 136, onda: 2, ora: 20 }),
          f({ x: 2, giu: 1, busto: 3, mano: [31, 20], dietro: [11, 28], piedi: [15, 30], arma: 62, scia: [40, 130, 28], onda: 3, ora: -20 }), f({ x: 3, giu: 4, busto: 4, testa: [1, 1], mano: [35, 33], dietro: [8, 28], piedi: [14, 32], arma: -2, scia: [-20, 75, 29], onda: 1, ora: -30 }),
          f({ x: 3, giu: 4, busto: 4, testa: [1, 1], mano: [35, 34], dietro: [8, 28], piedi: [14, 32], arma: -6, onda: 2, ora: -20 }), f({ x: 1, giu: 1, busto: 1, mano: [37, 32], dietro: [9, 30], piedi: [16, 28], arma: 48, onda: 3 })],
        [preso, f({ x: -1, busto: -1, testa: [-1, 1], mano: [37, 30], dietro: [9, 28], piedi: [17, 26], arma: 78, chiusi: true, ora: 20 })],
        [preso, f({ giu: 7, busto: -2, testa: [-1, 2], mano: [33, 35], dietro: [10, 35], piedi: [14, 28], arma: 80, chiusi: true, ora: 60 }), palo(steso(-35, 6, 0), 48, 10, -34), palo(steso(-65, 15, -6), 51, 16, -18), ...[0, 1].map(() => posato(palo(steso(-90, 21, -13), 52, 21, 4), 169))],
        // chiama: fischia, e al binario arriva qualcuno
        [fermo[0], f({ busto: -2, testa: [0, -1], mano: [37, 31], dietro: [24, 24], arma: 82, onda: 1 }), ...[2, 3, 1].map(i => f({ busto: 1, testa: [1, 0], mano: [43, 34], dietro: [29, 24], arma: 78 + i, onda: i, soffia: true, ora: i * 8 })), fermo[3]],
        // alza: la paletta gira dalla parte verde, sopra a tutti. Poi si parte
        [f({ giu: 1, mano: [36, 31], dietro: [10, 31], arma: 76 }), f({ busto: -1, mano: [30, 20], dietro: [10, 30], arma: 84, onda: 1 }), ...[2, 3, 2, 3].map((i, k) => f({ giu: -1, mano: [29, 13], dietro: [9, 29], arma: 88, acceso: true, onda: i, ora: k * 40 }))],
      ];
    };
    foglio('capostazione', 184, 184, capo('capostazione'), 6); foglio('capostazione-due', 184, 184, capo('capostazioneDue'), 6);
  }
  for (const c of ['facchino', 'facchinoAperta', 'pendolare', 'pendolareAperta', 'lanternista', 'bigliettaia', 'capostazione', 'capostazioneDue']) delete STILI[c];
  delete terra.pila;
  require('./disegna-ribalta-stazione-sfondi.js')(kit);
};
