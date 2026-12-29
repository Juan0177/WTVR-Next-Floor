/* COREOGRAFIE DELLE ULTI IN DUE: quelle che due compagni lanciano insieme quando sono carichi tutti e due. Stesse regole di coreografie.js: ogni scena finisce
   nell'istante in cui il colpo arriva, e tutto è a tinte piene. In ognuna si vede il gesto di uno, poi quello dell'altro, e infine che cosa diventano insieme.
   tutti: i due, nell'ordine di "di" e "con" nei DATI. Usa i pezzi di coreografie-gilda.js e coreografie-alternative.js. */
const nemiciIn = S => inPiedi(S).filter(a => !a.eroe);
const nelPetto = (b, i, n, r = 10) => ({ x: b.petto.x + Math.cos(i * giro / n) * r, y: b.petto.y + Math.sin(i * giro / n) * r });
// Un uccello di fuoco ad ali aperte. ali: da -1, giù, a 1, su
const fenice = (g, x, y, s, ali, colori) => colori.forEach((c, i) => {
  const m = s * (1 - i * 0.26), a = -ali * 0.75;
  for (const lato of [-1, 1]) {
    const p = (dx, dy) => [x + lato * dx * m, y + dy * m];
    Forme.poli(g, [p(0.05, -0.1), p(0.6, -0.34 + a * 0.5), p(1.35, -0.2 + a), p(1.08, 0.02 + a * 0.8), p(0.98, 0.16 + a * 0.6), p(0.76, 0.14 + a * 0.45), p(0.62, 0.3 + a * 0.3), p(0.42, 0.22), p(0.05, 0.3)], c);
    Forme.poli(g, [p(0, 0.2), p(0.12, 0.3), p(0.3, 0.98), p(0.12, 0.72), p(0, 1.12)], c);
  }
  Forme.poli(g, [[x - 0.13 * m, y + 0.2 * m], [x - 0.1 * m, y - 0.32 * m], [x, y - 0.56 * m], [x + 0.1 * m, y - 0.32 * m], [x + 0.13 * m, y + 0.2 * m]], c);
});
// Uno scudo di pietra visto di fronte, con una gemma in mezzo
const scudone = (g, x, y, s) => {
  if (s < 2) return;
  const q = m => [[x - 0.62 * m, y - 0.75 * m], [x + 0.62 * m, y - 0.75 * m], [x + 0.62 * m, y + 0.2 * m], [x, y + m], [x - 0.62 * m, y + 0.2 * m]];
  Forme.poli(g, q(s), 0x2c3040); Forme.poli(g, q(s * 0.86), 0x7c84a0); Forme.poli(g, [[x, y - 0.64 * s], [x + 0.53 * s, y - 0.64 * s], [x + 0.53 * s, y + 0.17 * s], [x, y + 0.86 * s]], 0x5a6078);
  Forme.poli(g, [[x, y - 0.3 * s], [x + 0.2 * s, y], [x, y + 0.3 * s], [x - 0.2 * s, y]], 0xd0c2ff);
};
// Un barile legato, con la miccia. miccia: da 1, intera, a 0
const barile = (g, x, y, s, miccia, ms) => {
  g.fillStyle(0x2a1810); g.fillRect(Math.round(x - 13 * s), Math.round(y - 32 * s), Math.round(26 * s), Math.round(32 * s));
  Forme.poli(g, [[x - 13 * s, y - 32 * s], [x - 17 * s, y - 16 * s], [x - 13 * s, y]], 0x2a1810); Forme.poli(g, [[x + 13 * s, y - 32 * s], [x + 17 * s, y - 16 * s], [x + 13 * s, y]], 0x2a1810);
  g.fillStyle(0x7a4a26); g.fillRect(Math.round(x - 11 * s), Math.round(y - 30 * s), Math.round(22 * s), Math.round(28 * s));
  g.fillStyle(0x9a6434); g.fillRect(Math.round(x - 7 * s), Math.round(y - 30 * s), Math.round(5 * s), Math.round(28 * s));
  g.fillStyle(0xa8c84a); for (const h of [25, 9]) g.fillRect(Math.round(x - 14 * s), Math.round(y - h * s), Math.round(28 * s), Math.max(2, Math.round(3 * s)));
  const n = Math.round(8 * miccia);
  g.fillStyle(0xe8dcc0); for (let i = 0; i < n; i++) g.fillRect(Math.round(x + Math.sin(i * 0.7) * 4 * s), Math.round(y - (34 + i * 3) * s), 3, 3);
  if (miccia > 0) Forme.stella(g, x + Math.sin(n * 0.7) * 4 * s, y - (35 + n * 3) * s, 9 + Math.sin(ms / 20) * 3, C.fuoco, ms / 60);
};

Object.assign(FONDALI, {
  // Un funerale sotto la pioggia: due drappi ai lati e una fila di ombrelli in fondo. pianto.buio spegne tutto
  pianto(G, pianto) {
    const y = G.orizzonte, gocce = Array.from({ length: 54 }, () => [Math.random(), Math.random(), caso(0.7, 1.4)]), gente = Array.from({ length: 12 }, (_, i) => ({ u: (i + caso(0.2, 0.8)) / 12, h: caso(26, 40), l: caso(15, 21) }));
    return (g, ms, v) => {
      const b = pianto.buio;
      riempi(g, v, b ? 0x0c060c : 0x54384e);
      if (!b) {
        for (const p of gente) { const x = v.x + p.u * v.l, cima = y - p.h; g.fillStyle(0x3a2236); g.fillRect(Math.round(x - 5), Math.round(cima + 12), 10, Math.round(p.h - 10)); Forme.disco(g, x, cima + 9, 5, 0x3a2236); g.fillRect(Math.round(x + 6), Math.round(cima - 6), 2, 24); Forme.poli(g, [[x + 7 - p.l, cima], [x + 7 - p.l * 0.7, cima - 9], [x + 7, cima - 15], [x + 7 + p.l * 0.7, cima - 9], [x + 7 + p.l, cima]], 0x3a2236); }
        g.fillStyle(0x7a586e);
        for (const [u, w, s] of gocce) g.fillRect(Math.round(v.x + u * v.l), Math.round(v.y + ((w + ms * s / 700) % 1) * (y - v.y - 14)), 2, 13);
      }
      for (const lato of [0, 1]) for (let i = 0; i < 4; i++) { const l = v.l * 0.045, x = lato ? v.destra - (i + 1) * l : v.x + i * l, h = (y - v.y) * (1.02 - i * 0.16); g.fillStyle(b ? [0x1c0e1a, 0x140a14][i % 2] : [0x2e1629, 0x3e1e36][i % 2]); g.fillRect(Math.round(x), v.y, Math.ceil(l) + 1, Math.round(h)); Forme.disco(g, x + l / 2, v.y + h, l / 2, b ? [0x1c0e1a, 0x140a14][i % 2] : [0x2e1629, 0x3e1e36][i % 2], 0.7); }
      suolo(g, v, y, b ? 0x140a14 : 0x32202e, b ? 0x5a2a48 : 0xc4a8a8);
    };
  },
  // Metà di uno e metà dell'altro, divise di traverso come quella di John e Jane. Ognuna: base, riga scura, riga chiara, terra, bordo
  diviso(G, uno, due) {
    const righe = correnti(30), y = G.orizzonte;
    return (g, ms, v) => {
      const taglio = q => tra(v.cx + 90, v.cx - 90, (q - v.y) / v.a), m = taglio(y);
      riempi(g, v, uno[0]);
      Forme.poli(g, [[taglio(v.y), v.y], [v.destra, v.y], [v.destra, v.sotto], [taglio(v.sotto), v.sotto]], due[0]);
      righe.forEach((r, i) => {
        const Y = Math.round(v.y + r.v * v.a), t = taglio(Y), l = r.l * v.l * 0.6, k = (r.u + r.s * ms / 900) % 1, suo = i % 2, x = suo ? tra(v.x - l, t, k) : tra(v.destra, t - l, k), a = suo ? x : Math.max(x, t), b = suo ? Math.min(x + l, t) : x + l;
        if (b > a && Y + r.h < y) { g.fillStyle((suo ? uno : due)[1 + (i % 4 >> 1)]); g.fillRect(Math.round(a), Y, Math.round(b - a), r.h); }
      });
      g.fillStyle(uno[3]); g.fillRect(v.x, y, Math.round(m - v.x), v.sotto - y); g.fillStyle(due[3]); g.fillRect(Math.round(m), y, Math.round(v.destra - m), v.sotto - y);
      Forme.poli(g, [[m, y], [taglio(v.sotto), v.sotto], [m, v.sotto]], due[3]);
      g.fillStyle(uno[4]); g.fillRect(v.x, y, Math.round(m - v.x), 2); g.fillStyle(due[4]); g.fillRect(Math.round(m), y, Math.round(v.destra - m), 2);
    };
  },
});

Object.assign(ULTI, {
  /* Santuario: Rocco batte i pugni e attorno alla squadra si alzano le colonne. Clara accende il rosone, e la luce scende su ognuno e lo lascia di pietra */
  santuario: {
    fondale: (G, scena) => FONDALI.navata(G, scena.navata = { acceso: 0 }, [0x14182a, 0x4a9a8c, 0xffe08a, 0x20283a, 0xffd45a]),
    async scena({ G, S, tutti: [clara, rocco], bersagli, navata }) {
      const v = G.vista, da = Math.min(...bersagli.map(a => a.casa.x)) - 34, a = Math.max(...bersagli.map(q => q.casa.x)) + 34, base = Math.max(...bersagli.map(q => q.casa.y)) + 10, H = Math.min(150, base - v.y - 26);
      Effetti.fai('anticipo');
      await G.salta(rocco, rocco.x, rocco.y, 40, 230);
      rocco.anima('attacco');
      Effetti.fai('schianto');
      S.scossa(8);
      G.crepe(rocco.x, rocco.y + 2, 150, { quante: 8, dura: 1200, colori: [0x0c0f1c, 0xb4bccb] });
      G.polvere(rocco.x, rocco.y, 60, C.polvere);
      // Quattro colonne e sopra l'arco, un concio alla volta
      G.metti('davanti', 1260, (g, k, ms) => {
        const giu = ms > 1040 ? spinge((ms - 1040) / 220) : 0;
        for (let i = 0; i < 4; i++) {
          const su = frena(Math.max(0, Math.min(1, (ms - i * 55) / 240))) * (1 - giu), x = Math.round(tra(da, a, i / 3)), h = Math.round(H * su);
          if (h < 4) continue;
          g.fillStyle(0x2c3040); g.fillRect(x - 9, base - h, 18, h); g.fillStyle(0x7c84a0); g.fillRect(x - 7, base - h, 14, h); g.fillStyle(0xb4bccb); g.fillRect(x - 7, base - h, 4, h);
          g.fillStyle(0x2c3040); g.fillRect(x - 13, base - h - 6, 26, 9); g.fillRect(x - 13, base - 6, 26, 8); g.fillStyle(0xb4bccb); g.fillRect(x - 11, base - h - 4, 22, 3);
        }
        if (ms > 330 && !giu) {
          const n = 13, q = Math.min(n, (ms - 330) / 230 * n), cx = (da + a) / 2, p = (t, r, su) => [cx - Math.cos(t * Math.PI) * r, base - H - 2 - Math.sin(t * Math.PI) * su], l = (a - da) / 2;
          for (let i = 0; i < Math.floor(q); i++) { const s = 0.006, x = i / n, y = (i + 1) / n; Forme.poli(g, [p(x, l - 9, 24), p(x, l + 13, 48), p(y, l + 13, 48), p(y, l - 9, 24)], 0x2c3040); Forme.poli(g, [p(x + s, l - 6, 27), p(x + s, l + 10, 45), p(y - s, l + 10, 45), p(y - s, l - 6, 27)], i === 6 ? 0xffd45a : i % 2 ? 0x7c84a0 : 0x949cb4); }
        }
      });
      await G.pausa(360);
      clara.anima('attacco');
      Effetti.fai('evoca');
      G.bagliore(clara.x + 18, clara.y - 34, 30, C.verde, { dura: 380, punte: 6 });
      await G.metti('davanti', 300, (_, k) => { navata.acceso = k; });
      navata.acceso = 1;
      Effetti.fai('luce'); Effetti.fai('cura');
      G.negativo(0xffe9b0, 0x1c4038, 90);
      S.scossa(4);
      bersagli.forEach((b, i) => {
        G.colonna(b.casa.x, b.casa.y + 2, 46, [0x4a9a8c, 0xffe08a, 0xffffff], { dura: 620, dopo: i * 40 });
        G.pulviscolo(b.casa.x, b.casa.y, { colori: C.verde, quanti: 11, alto: 62, dura: 760, segno: 'croce' });
        poi(G, S, 190 + i * 40, () => { Effetti.fai('scudo'); G.metti('davanti', 420, (g, k) => scudone(g, b.petto.x, b.petto.y - 2, 25 * comparsa(k, 0.25, 0.7))); G.onda(b.casa.x, b.casa.y, 44, [0xffffff, 0xb4bccb], { dura: 340, spesso: 6 }); });
      });
      await G.pausa(bersagli.length * 40 + 430);
    },
  },
  /* Fuoco sacro: Brando apre una fornace, Clara ci mette dentro la luce, e ne esce una fenice che attraversa la stanza */
  fuocoSacro: {
    fondale: G => FONDALI.fuoco(G),
    async scena({ G, S, tutti: [brando, clara], bersagli }) {
      const v = G.vista, m = centro(bersagli), x = (brando.x + clara.x) / 2, y = Math.min(brando.y, clara.y) - 12, amici = eroiIn(S), nido = { n: 0 };
      brando.anima('attacco');
      Effetti.fai('fiamma');
      G.metti('davanti', 760, (g, k, ms) => { for (let n = -2; n <= 2; n++) Forme.fiamma(g, x + n * 12, y + 8, (58 - Math.abs(n) * 12) * Math.min(1, k * 5) * (k > 0.8 ? (1 - k) / 0.2 : 1), 25, ms, n * 1.7, nido.n ? C.oro : C.fuoco); });
      await G.pausa(260);
      clara.anima('attacco');
      Effetti.fai('luce');
      G.colonna(x, y + 8, 40, [0xffd45a, 0xfff2c0, 0xffffff], { dura: 480, strato: 'davanti' });
      nido.n = 1;
      S.scossa(4);
      await G.pausa(260);
      // Sale battendo le ali, si ferma, poi si butta
      const volo = { x, y: y - 20, s: 12, ali: 0 }, cima = { x: v.cx - v.l * 0.08, y: v.y + v.a * 0.3 };
      let giu = false;
      G.metti('davanti', 1240, (g, k, ms) => { volo.ali = giu ? 0.5 : Math.sin(ms / 62); if (volo.s > 2) fenice(g, volo.x, volo.y, volo.s, volo.ali, [0xc9401c, 0xff9a2c, 0xffe08a]); });
      Effetti.fai('soffio'); Effetti.fai('ulti', { storto: 0 });
      await G.muovi(volo, { ...cima, s: 74 }, 400, 'Sine.easeOut');
      G.onda(cima.x, cima.y, 130, [0xffffff, 0xffd45a], { dura: 420, spesso: 10, schiaccia: 1 });
      G.sprizza(cima.x, cima.y, { quanti: 26, colori: C.oro, forza: 220, peso: 60, dura: 760, misura: 4 });
      await G.pausa(110);
      giu = true;
      Effetti.fai('freccia');
      for (const b of bersagli) poi(G, S, 90 + Math.max(0, b.x - m.x + 60) * 0.5, () => { b.colpito(); Effetti.fai('fiamma'); G.sprizza(b.x, b.petto.y, { quanti: 14, colori: C.fuoco, forza: 260, peso: -40, dura: 640, misura: 4 }); });
      await G.muovi(volo, { x: m.x, y: m.terra - 34, s: 96 }, 210, 'Quad.easeIn');
      volo.s = 0;
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffe08a, 0x4c1018, 120);
      S.scossa(13);
      bersagli.forEach((b, i) => G.metti('davanti', 760, (g, k, ms) => { for (let n = -2; n <= 2; n++) Forme.fiamma(g, b.x + n * 13, b.casa.y + 4 - Math.abs(n) * 2, (96 - Math.abs(n) * 20) * Math.min(1, k * 7) * (1 - k * k), 28, ms, n + i * 4, n % 2 ? C.oro : C.fuoco); }));
      G.onda(m.x, m.terra, 230, [0xffffff, 0xffa83c], { dura: 560, spesso: 16 });
      G.sprizza(m.x, m.terra - 20, { quanti: 46, colori: [...C.fuoco, 0xffffff], forza: 320, peso: -90, verso: -90, apertura: 150, dura: 1100, misura: 4, sparsi: 80 });
      // Le piume che cadono sulla squadra curano
      for (const a of amici) G.pulviscolo(a.casa.x, a.casa.y, { colori: C.oro, quanti: 10, alto: 74, dura: 900, giu: true });
      Effetti.fai('cura');
      await G.fermo(110);
      await G.pausa(110);
    },
  },
  /* Testuggine: gli scudi si chiudono uno accanto all'altro, le lame escono in mezzo, e tutto il muro avanza e schiaccia */
  testuggine: {
    fondale: G => FONDALI.diviso(G, [0x20242e, 0x2c3240, 0x363d4e, 0x12151c, 0xb4bccb], [0x241c44, 0x32285c, 0x3e3272, 0x140f28, 0xb09aff]),
    async scena({ G, S, tutti: [rocco, livia], bersagli }) {
      const v = G.vista, m = centro(bersagli), base = m.terra + 14, n = 4, passo = Math.max(24, (m.terra - G.orizzonte + 60) / n), muro = { x: rocco.x + 34, su: 0, lame: 0 }, fine = G.dentro(Math.min(...bersagli.map(b => b.x - b.a.fianco)) - 6);
      const fila = i => base - 26 - (n - 1 - i) * passo * 0.62;
      const largo = i => (n - 1 - i) * 9;
      rocco.anima('attacco');
      Effetti.fai('posa');
      G.metti('davanti', 1180, (g, k, ms) => {
        const s = ms > 1010 ? 1 - (ms - 1010) / 170 : 1;
        for (let i = 0; i < n; i++) {
          const q = frena(Math.max(0, Math.min(1, muro.su * n - i))) * s, X = muro.x + largo(i), Y = fila(i) + 40 * (1 - q);
          if (q < 0.05) continue;
          if (muro.lame) Forme.lama(g, X + 6, Y - 4, X + 6 + 78 * muro.lame * q, Y - 8, 11, C.viola);
          scudone(g, X, Y, 32 * q);
        }
      });
      for (let i = 1; i <= n; i++) { await G.pausa(80); muro.su = i / n; Effetti.fai('regge'); S.scossa(2 + i); }
      await G.pausa(70);
      livia.anima('attacco');
      Effetti.fai('fendente');
      await G.muovi(muro, { lame: 1 }, 110, 'Quad.easeOut');
      G.bagliore(muro.x + 70, fila(1) - 8, 34, C.viola, { dura: 240 });
      await G.pausa(110);
      // Due passi pesanti, poi la carica
      const x0 = muro.x;
      for (const q of [0.14, 0.3]) { await G.muovi(muro, { x: tra(x0, fine, q) }, 90, 'Quad.easeOut'); Effetti.fai('posa'); S.scossa(5); G.polvere(muro.x, base, 40, C.polvere, { dura: 380 }); await G.pausa(60); }
      Effetti.fai('carica');
      G.vai(rocco, G.dentro(fine - 44), base - 6, 190); G.vai(livia, G.dentro(fine - 70), base - 22, 190);
      await G.muovi(muro, { x: fine }, 190, 'Quad.easeIn');
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xd0c2ff, 0x12151c, 110);
      S.scossa(14);
      for (const b of bersagli) { b.colpito(); G.sfregio(b.petto.x, b.petto.y, -8, 180, 20, C.viola, { dura: 340 }); G.sprizza(b.x, b.petto.y, { quanti: 16, colori: [...C.roccia, 0xb09aff], forza: 340, verso: -25, apertura: 90, dura: 700, misura: 5, suolo: b.y }); }
      G.crepe(m.x, m.terra + 3, v.l * 0.42, { quante: 9, dura: 1000, colori: [0x0a0c12, 0xb4bccb] });
      G.onda(fine, base, 220, [0xffffff, 0xb4bccb], { dura: 520, spesso: 15 });
      await G.fermo(110);
      await G.pausa(90);
    },
  },
  /* Fumo e cenere: Brando soffoca il fuoco e il fumo copre tutto. Dentro si vedono solo le braci, e il filo delle lame di Elio che passa */
  fumoECenere: {
    fondale: G => FONDALI.vento(G, [0x16141c, 0x2c2832, 0x221f28, 0x0e0c12, 0xe0562b], 1),
    async scena({ G, S, tutti: [brando, elio], bersagli }) {
      const v = G.vista, m = centro(bersagli), y = G.orizzonte, nuvole = Array.from({ length: 30 }, (_, i) => ({ x: tra(v.x + v.l * 0.3, v.destra + 20, (i % 10 + caso(0, 1)) / 10), y: tra(y - 70, v.sotto + 6, (Math.floor(i / 10) + caso(0.1, 0.9)) / 3), r: caso(34, 58), f: caso(0, 6) }));
      brando.anima('attacco');
      Effetti.fai('fiamma');
      for (const b of bersagli) G.metti('davanti', 300, (g, k, ms) => { for (let n = -1; n <= 1; n++) Forme.fiamma(g, b.x + n * 13, b.casa.y + 4, 40 * (1 - k), 22, ms, n * 2, C.fuoco); });
      await G.pausa(210);
      Effetti.fai('soffio');
      G.metti('davanti', 1190, (g, k, ms) => {
        const copre = i => frena(Math.max(0, Math.min(1, (ms - i * 9) / 230))), via = ms > 960 ? spinge((ms - 960) / 230) : 0;
        nuvole.forEach((n, i) => Forme.disco(g, n.x + Math.sin(ms / 400 + n.f) * 8 + via * v.l * 0.7, n.y, n.r * copre(i) * (1 - via * 0.5), [0x1c1a22, 0x26232d, 0x302c38][i % 3], 0.75));
        // Gli occhi delle braci, a coppie attorno a ogni nemico
        if (ms > 260 && !via) for (const b of bersagli) for (let i = 0; i < 6; i++) { const a = i * giro / 6 + ms / 700, X = b.petto.x + Math.cos(a) * 30, Y = b.petto.y + Math.sin(a) * 17, s = 3 + 2 * Math.sin(ms / 90 + i * 2); Forme.disco(g, X, Y, s + 2, 0xc93a22); Forme.disco(g, X, Y, s, 0xff8a2c); }
      });
      await G.pausa(290);
      elio.sprite.setAlpha(0);
      // Tre passate nel fumo: di lui si vede solo la lama
      const passate = [[-0.5, -16, 0.5, 8], [0.5, -22, -0.5, 12], [-0.5, 14, 0.5, -20]];
      for (const [i, [a, su, b, giu]] of passate.entries()) {
        Effetti.fai('fendente');
        const l = v.l * 0.62;
        G.taglio(m.x + a * l, m.y + su, m.x + b * l, m.y + giu, 9, i % 2 ? C.acciaio : C.ghiaccio, { dura: 250 });
        for (const q of bersagli) { q.colpito(); G.sprizza(q.petto.x, q.petto.y, { quanti: 5, colori: C.fuoco, forza: 170, dura: 380 }); }
        S.scossa(3 + i);
        await G.pausa(130);
      }
      await G.pausa(60);
      elio.sprite.setAlpha(1);
      Effetti.fai('schianto'); Effetti.fai('ritardo');
      G.negativo(0xff8a2c, 0x16141c, 90);
      S.scossa(9);
      for (const b of bersagli) { G.crepe(b.x, b.casa.y + 3, 80, { quante: 6, dura: 800, colori: [0x0e0c12, 0xff8a2c] }); G.sprizza(b.x, b.casa.y, { quanti: 14, colori: C.fuoco, forza: 200, peso: -90, verso: -90, apertura: 100, dura: 900, misura: 4 }); }
      G.bagliore(elio.x + 16, elio.y - 26, 34, C.ghiaccio, { dura: 360 });
      await G.fermo(70);
      await G.pausa(190);
    },
  },
  /* Danza di lame: Livia da una parte ed Elio dall'altra, si passano davanti a ogni colpo, sempre più in fretta. Alla fine si girano le spalle, e solo allora si aprono i tagli */
  danzaDiLame: {
    fondale: G => FONDALI.diviso(G, [0x241c44, 0x32285c, 0x3e3272, 0x140f28, 0xb09aff], [0x10203a, 0x182e52, 0x203a66, 0x0a1426, 0x9fd8ff]),
    async scena({ G, S, tutti: [livia, elio], bersagli }) {
      const colpi = D.ulti.danzaDiLame.colpi, segni = [], m = centro(bersagli);
      for (let i = 0; i < colpi; i++) {
        const b = bersagli[i % bersagli.length], chi = i % 2 ? elio : livia, tinta = i % 2 ? C.ghiaccio : C.viola, lato = (i >> 1) % 2 ? 1 : -1, x = G.dentro(b.x + lato * (i % 2 ? -1 : 1) * (b.a.fianco + 26)), ms = Math.max(38, 88 - i * 6), gradi = [32, -36, 68, -12, 8, -62, 50, -28, 78, -4][i % 10];
        chi.volta(x > b.x); chi.anima('attacco');
        await G.corri(chi, x, b.casa.y + (i % 2 ? 6 : -4), ms, tinta, 13);
        Effetti.fai(i % 3 === 2 ? 'giro' : 'fendente');
        if (i % 3 === 2) G.falce(b.petto.x, b.petto.y, 52, 26, i % 2 ? 0 : Math.PI, i % 2 ? 5.4 : -2.2, 13, tinta, { dura: 200 });
        G.sfregio(b.petto.x, b.petto.y, gradi, 116, 9, tinta, { dura: 170 });
        segni.push({ b, gradi, tinta });
        b.colpito();
        S.scossa(2 + i * 0.4);
        await G.pausa(Math.max(12, 34 - i * 3));
      }
      // Di spalle, uno di qua e una di là
      const da = Math.min(...bersagli.map(b => b.x)) - 58, a = Math.max(...bersagli.map(b => b.x)) + 52;
      livia.volta(true); elio.volta(false);
      G.corri(livia, G.dentro(da), m.terra, 110, C.viola, 20);
      await G.corri(elio, G.dentro(a), m.terra, 110, C.ghiaccio, 20);
      Effetti.fai('parato');
      G.bagliore(livia.x, livia.petto.y, 22, C.viola, { dura: 260 }); G.bagliore(elio.x, elio.petto.y, 22, C.ghiaccio, { dura: 260 });
      await G.pausa(190);
      Effetti.fai('critico'); Effetti.fai('schianto');
      G.negativo(0xffffff, 0x140f28, 100);
      S.scossa(12);
      for (const { b, gradi, tinta } of segni) G.sfregio(b.petto.x, b.petto.y, gradi, 210, 13, tinta, { dura: 420 });
      for (const b of bersagli) { G.onda(b.x, b.casa.y, 90, [0xffffff, 0xb09aff], { dura: 420, spesso: 9 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 22, colori: [...C.viola, ...C.ghiaccio], forza: 330, dura: 760, misura: 4, suolo: b.casa.y }); }
      await G.fermo(100);
      livia.volta(false);
      await G.pausa(80);
    },
  },
  /* Banco di nebbia: Marina alza un muro d'acqua, Vera ci butta dentro il sole. Fischia, diventa bianco, e dal bianco escono i getti */
  bancoDiNebbia: {
    fondale: G => FONDALI.mare(G),
    async scena({ G, S, tutti: [marina, vera], bersagli }) {
      const v = G.vista, m = centro(bersagli), da = Math.min(...bersagli.map(b => b.x)) - 50, a = Math.max(...bersagli.map(b => b.x)) + 50, H = Math.min(130, m.terra - v.y - 30), muro = { su: 0, caldo: 0 };
      marina.anima('attacco');
      Effetti.fai('evoca'); Effetti.fai('soffio');
      G.metti('davanti', 760, (g, k, ms) => {
        if (muro.via) return;   // più basso ai lati, così non finisce di netto
        for (let x = da; x < a; x += 6) { const bordo = Math.min(1, (x - da) / 34, (a - x) / 34), h = H * muro.su * Math.sqrt(Math.max(0, bordo)) * (0.86 + 0.14 * Math.sin(x / 19 + ms / 90)), y = Math.round(m.terra + 10 - h); if (h < 3) continue; for (const [c, q] of [[muro.caldo ? 0x7ab8c8 : 0x1f6f9c, 1], [muro.caldo ? 0xa8d8e0 : 0x2f94b8, 0.5], [muro.caldo ? 0xffffff : 0x4fc3e0, 0.18]]) { g.fillStyle(c); g.fillRect(Math.round(x), y, 6, Math.max(2, Math.round(h * q))); } g.fillStyle(0xffffff); g.fillRect(Math.round(x), y, 6, 4); }
      });
      await G.muovi(muro, { su: 1 }, 260, 'Quad.easeOut');
      for (const b of bersagli) b.colpito();
      S.scossa(5);
      // Una sfera di sole, che cresce e cade nell'acqua
      vera.anima('attacco');
      Effetti.fai('carica');
      const sole = { x: vera.x + 16, y: vera.y - 60, r: 6 };
      G.metti('davanti', 470, (g, k, ms) => { Forme.raggi(g, sole.x, sole.y, 10, ms / 200, sole.r * 1.7, 0xff8a2c); C.fuoco.forEach((c, i) => Forme.disco(g, sole.x, sole.y, sole.r * (1 - i * 0.25), c)); });
      await G.muovi(sole, { r: 26, y: vera.y - 82 }, 190, 'Quad.easeOut');
      Effetti.fai('fiamma');
      await G.muovi(sole, { x: m.x, y: m.terra - H * 0.6 }, 170, 'Quad.easeIn');
      sole.r = 0; muro.caldo = 1;
      Effetti.fai('soffio'); Effetti.fai('esplode');
      G.negativo(0xffffff, 0x1f6f9c, 120);
      S.scossa(10);
      await G.fermo(70);
      muro.via = true;
      const vapore = Array.from({ length: 40 }, (_, i) => ({ x: tra(da - 30, a + 30, Math.random()), da: caso(0, 0.3), r: caso(16, 40), su: caso(60, 170), c: [0xffffff, 0xdcecf0, 0xb4d0d8][i % 3] }));
      G.metti('davanti', 900, (g, k) => { for (const p of vapore) { const q = (k - p.da) / 0.7; if (q > 0 && q < 1) Forme.disco(g, p.x + (p.x - m.x) * q * 0.5, m.terra - 10 - p.su * frena(q), p.r * (q < 0.25 ? q / 0.25 : 1 - (q - 0.25) / 0.75), p.c, 0.85); } });
      bersagli.forEach((b, i) => { G.colonna(b.x, b.casa.y + 2, 44, [0x7ab8c8, 0xdcecf0, 0xffffff], { dura: 420, dopo: i * 40, strato: 'davanti' }); poi(G, S, i * 40 + 40, () => { b.colpito(); Effetti.fai('soffio'); G.sprizza(b.x, b.casa.y, { quanti: 16, colori: [0xffffff, 0x9fe0f0, 0xff8a2c], forza: 330, peso: 60, verso: -90, apertura: 50, dura: 700, misura: 5 }); }); });
      G.onda(m.x, m.terra, 220, [0xffffff, 0x9fe0f0], { dura: 560, spesso: 15 });
      await G.pausa(260);
    },
  },
  /* Sottoterra: Selva semina, Nerina avvelena. Le radici corrono sotto al pavimento, e sotto ai nemici esplodono funghi più alti di loro */
  sottoterra: {
    fondale: G => FONDALI.sottobosco(G),
    async scena({ G, S, tutti: [nerina, selva], bersagli }) {
      const v = G.vista, amici = eroiIn(S), m = centro(bersagli), corre = 420;
      selva.anima('attacco'); nerina.anima('attacco');
      Effetti.fai('evoca'); Effetti.fai('erba');
      G.bagliore(selva.x + 16, selva.y - 32, 26, C.verde, { dura: 340, punte: 6 }); G.bagliore(nerina.x + 16, nerina.y - 32, 26, C.spore, { dura: 340, punte: 6 });
      await G.pausa(150);
      // Una radice per nemico da ognuno dei due: si intrecciano
      for (const [n, chi] of [selva, nerina].entries()) for (const b of bersagli) G.metti('terra', 1300, (g, k, ms) => {
        const fino = Math.min(1, ms / corre), via = k > 0.8 ? (1 - k) / 0.2 : 1, N = 18, colori = n ? [0x4a3a66, 0xa8c84a] : [0x1c5434, 0x8fe08a];
        colori.forEach((c, i) => { for (let j = 0; j < N * fino; j++) { const p = q => ({ x: tra(chi.casa.x, b.casa.x, q), y: tra(chi.casa.y + 4, b.casa.y + 4, q) + Math.sin(q * 9 + n * Math.PI) * 9 }), a = p(j / N), z = p((j + 1) / N), w = (i ? 2 : 5) * via; Forme.poli(g, [[a.x, a.y - w], [z.x, z.y - w], [z.x, z.y + w], [a.x, a.y + w]], c); } });
      });
      for (let i = 0; i < 4; i++) poi(G, S, i * 95, () => { Effetti.fai('posa'); S.scossa(2 + i); });
      await G.pausa(corre);
      Effetti.fai('erba'); Effetti.fai('soffio');
      bersagli.forEach((b, i) => {
        const alti = [[-26, 62], [24, 78], [0, 108], [-44, 40], [44, 46]];
        G.metti('davanti', 860, (g, k, ms) => { alti.forEach(([dx, h], n) => { const q = Math.max(0, Math.min(1, (ms - n * 28) / 150)), su = frena(q) * (1 + 0.12 * Math.sin(Math.min(1, q) * Math.PI)) * (k > 0.82 ? (1 - k) / 0.18 : 1); fungo(g, b.x + dx, b.casa.y + 5, h, su, n % 2 ? [0x8a6ab0, 0x4a3a66, 0xd8c8b0, 0xecf57f] : [0xa8c84a, 0x5a7a2a, 0xe8dcc0, 0xffffff]); }); }, i * 45);
        poi(G, S, i * 45 + 70, () => { b.colpito(); Effetti.fai('colpoForte'); S.scossa(6); G.sprizza(b.x, b.casa.y - 60, { quanti: 24, colori: C.spore, forza: 200, peso: 40, dura: 1000, misura: 4, sparsi: 30 }); });
      });
      await G.pausa(bersagli.length * 45 + 150);
      Effetti.fai('schianto');
      G.negativo(0xa8c84a, 0x1c1a2c, 90);
      S.scossa(10);
      G.crepe(m.x, m.terra + 3, v.l * 0.4, { quante: 8, dura: 900, colori: [0x12101e, 0xa8c84a] });
      // E sotto alla squadra spuntano i germogli
      for (const a of amici) { G.metti('davanti', 620, (g, k) => { const s = comparsa(k, 0.3, 0.75); for (const d of [-14, 14]) { Forme.lama(g, a.casa.x + d, a.casa.y + 3, a.casa.x + d * 1.5, a.casa.y - 20 * s, 7, C.verde); } fiore(g, a.casa.x + 20, a.casa.y - 20 * s, 6 * s, FIORI[1], k * 2); }); G.pulviscolo(a.casa.x, a.casa.y, { colori: C.verde, quanti: 8, alto: 50, dura: 700, segno: 'croce' }); }
      Effetti.fai('cura');
      await G.fermo(80);
      await G.pausa(170);
    },
  },
  /* Carica del tuono: Tullio chiama una saetta, e la saetta cade su Juan. Lui parte con il fulmine addosso, e passa sopra a tutti */
  caricaDelTuono: {
    fondale: (G, scena) => FONDALI.lizza(G, scena.pista = { corre: 0, lampo: false }),
    async scena({ G, S, tutti: [tullio, juan], bersagli, pista }) {
      const v = G.vista, m = centro(bersagli), fine = G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 40), lampo = ms => { if (G.fermi) return; pista.lampo = true; poi(G, S, ms, () => { pista.lampo = false; }); };
      let prima = 0;
      tullio.anima('attacco');
      Effetti.fai('carica');
      const punta = { x: tullio.x + 18, y: tullio.y - 36 };
      for (let i = 0; i < 2; i++) G.onda(punta.x, punta.y, 60, [0xfff07a, 0xffffff], { dura: 340, spesso: 5, schiaccia: 1, dopo: i * 90 });
      folgora(G, punta.x, punta.y, punta.x + 24, v.y, { largo: 11, dura: 220, dopo: 120 });
      await G.pausa(270);
      Effetti.fai('schianto');
      folgora(G, juan.x + 30, v.y, juan.x, juan.y - 20, { largo: 22, dura: 260 });
      lampo(70);
      S.scossa(8);
      juan.anima('attacco');
      G.onda(juan.x, juan.y, 90, [0xffffff, 0xfff07a], { dura: 380, spesso: 9 });
      G.sprizza(juan.x, juan.petto.y, { quanti: 18, colori: C.fulmine, forza: 260, dura: 480 });
      G.metti('davanti', 900, (_, k, ms) => { const passo = Math.min(50, ms - prima); prima = ms; pista.corre += passo * 1.2; });
      // Le scariche che ha addosso, per tutta la corsa
      let forma = [], ora = -99;
      G.metti('davanti', 560, (g, k, ms) => { if (ms - ora > 45) { ora = ms; forma = Array.from({ length: 4 }, () => { const a = caso(0, giro), { x, y } = juan.petto; return spezzata(x - juan.x, y - juan.y, x - juan.x + Math.cos(a) * 40, y - juan.y + Math.sin(a) * 30, 6); }); } for (const f of forma) saetta(g, f.map(([x, y]) => [x + juan.x, y + juan.y]), 5, C.fulmine); });
      await G.pausa(150);
      Effetti.fai('ulti', { storto: 0 });
      const parte = juan.x;
      G.metti('davanti', 460, (g, k) => { const w = 34 * (k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6); Forme.lama(g, parte, juan.petto.y, juan.x + 20, juan.petto.y, w, C.fulmine); });
      for (const b of bersagli) poi(G, S, Math.max(0, (b.x - parte) / Math.max(1, fine - parte)) * 230, () => { b.colpito(); Effetti.fai('colpoForte'); S.scossa(7); G.bagliore(b.petto.x, b.petto.y, 44, C.fulmine, { dura: 240 }); G.sprizza(b.x, b.petto.y, { quanti: 14, colori: C.fulmine, forza: 340, verso: -30, apertura: 100, dura: 560, misura: 4 }); });
      await G.corri(juan, fine, m.terra + 4, 230, C.fulmine, 14);
      await G.pausa(100);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      lampo(90);
      bersagli.forEach((b, i) => folgora(G, b.x + (i % 2 ? 40 : -40), v.y, b.x, b.casa.y, { largo: 20, dura: 300 }));
      G.negativo(0xfff07a, 0x221a34, 110);
      S.scossa(14);
      G.crepe(m.x, m.terra + 3, v.l * 0.45, { quante: 9, dura: 1000, colori: [0x140f1e, 0xfff07a] });
      G.onda(m.x, m.terra, 220, [0xffffff, 0xffd45a], { dura: 520, spesso: 14 });
      await G.fermo(110);
      await G.pausa(90);
    },
  },
  /* Mare in tempesta: Marina allaga la stanza, Tullio mette il diapason nell'acqua. La corrente corre sul pelo dell'onda e la fa esplodere sotto a ognuno */
  mareInTempesta: {
    fondale: (G, scena) => FONDALI.burrasca(G, scena.cielo = { lampo: false }),
    async scena({ G, S, tutti: [marina, tullio], bersagli, cielo }) {
      const v = G.vista, m = centro(bersagli), amici = eroiIn(S), acqua = { su: 0 }, pelo = (x, ms) => m.terra + 12 - acqua.su * (34 + 9 * Math.sin(x / 38 + ms / 130) + 5 * Math.sin(x / 15 - ms / 90));
      let adesso = 0;
      marina.anima('attacco');
      Effetti.fai('evoca');
      G.metti('davanti', 1330, (g, k, ms) => { adesso = ms; if (acqua.su < 0.02) return; for (let x = v.x; x < v.destra; x += 6) { const y = Math.round(pelo(x, ms)), h = v.sotto - y; for (const [c, q] of [[0x12405e, 1], [0x1f6f9c, 0.5], [0x4fc3e0, 0.12]]) { g.fillStyle(c); g.fillRect(x, y, 6, Math.max(2, Math.round(h * q))); } g.fillStyle(0xffffff); g.fillRect(x, y, 6, 3); } });
      await G.muovi(acqua, { su: 1 }, 330, 'Quad.easeOut');
      for (const b of bersagli) { b.colpito(); G.sprizza(b.x, b.petto.y, { quanti: 12, colori: C.acqua, forza: 240, verso: -90, apertura: 100, dura: 560, misura: 4 }); }
      S.scossa(5);
      tullio.anima('attacco');
      Effetti.fai('carica');
      const da = { x: tullio.x + 18, y: tullio.y - 30 };
      folgora(G, da.x + 40, v.y, da.x, da.y, { largo: 14, dura: 240 });
      if (!G.fermi) { cielo.lampo = true; poi(G, S, 70, () => { cielo.lampo = false; }); }
      await G.pausa(180);
      // La scarica corre sul pelo dell'acqua, da lui fino in fondo
      const corre = 270, fine = v.destra;
      Effetti.fai('freccia');
      G.metti('davanti', corre + 160, (g, k, ms) => { const f = Math.min(1, ms / corre), testa = tra(da.x, fine, f), coda = tra(da.x, fine, Math.max(0, f - 0.55 + (ms > corre ? (ms - corre) / 160 * -0.4 : 0))), n = 15; if (testa - coda < 8) return; saetta(g, Array.from({ length: n + 1 }, (_, i) => { const x = tra(testa, coda, i / n); return [x, pelo(x, adesso) - 2 + caso(-9, 9)]; }), 13, C.fulmine); });
      for (const b of bersagli) poi(G, S, Math.max(0, (b.x - da.x) / (fine - da.x)) * corre, () => {
        b.colpito(); Effetti.fai('colpoForte'); S.scossa(6);
        G.colonna(b.x, b.casa.y + 4, 46, [0x1f6f9c, 0x9fe0f0, 0xffffff], { dura: 420, strato: 'davanti' });
        for (let i = 0; i < 3; i++) { const q = nelPetto(b, i, 3, 46); folgora(G, b.petto.x, b.petto.y, q.x, q.y, { largo: 8, dura: 260, dopo: i * 50, scarto: 8 }); }
        G.sprizza(b.x, b.petto.y, { quanti: 18, colori: [...C.acqua, ...C.fulmine], forza: 330, verso: -90, apertura: 80, dura: 760, misura: 5 });
      });
      await G.pausa(corre + 60);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xfff07a, 0x0e2440, 110);
      S.scossa(13);
      G.onda(m.x, m.terra, 230, [0xffffff, 0x4fc3e0], { dura: 540, spesso: 15 });
      await G.fermo(100);
      G.muovi(acqua, { su: 0 }, 260, 'Quad.easeIn');
      Effetti.fai('scudo');
      for (const a of amici) G.metti('davanti', 420, (g, k) => { const r = 32 * frena(Math.min(1, k / 0.3)), s = k > 0.7 ? 3 * (1 - (k - 0.7) / 0.3) : 3, { x, y } = a.petto; Forme.anello(g, x, y, r, s, 0x4fc3e0); Forme.anello(g, x, y, r - 3, Math.max(0, s - 1), 0xffffff); });
      await G.pausa(190);
    },
  },
  /* Polveriera: Nerina fa rotolare un barile di spore a testa, Vera schiocca le dita. La miccia si consuma, un attimo di niente, e poi via tutto */
  polveriera: {
    fondale: G => FONDALI.diviso(G, [0x22301c, 0x2c4024, 0x36502c, 0x121a0e, 0xa8c84a], [0x4a1a16, 0x642420, 0x7c3024, 0x260c0a, 0xff8a2c]),
    async scena({ G, S, tutti: [nerina, vera], bersagli }) {
      const v = G.vista, m = centro(bersagli), miccia = { n: 1 }, botti = bersagli.map(b => ({ x: nerina.x + 14, y: b.casa.y + 9, X: b.x - b.a.fianco * 0.5 - 6, giri: 0 }));
      nerina.anima('attacco');
      Effetti.fai('posa');
      let pronti = false, via = false;
      G.metti('davanti', 1100, (g, k, ms) => { if (via) return; for (const q of botti) { const f = pronti ? 1 : Math.min(1, ms / 330), x = tra(q.x, q.X, frena(f)), su = Math.abs(Math.sin(f * Math.PI * 3)) * 16 * (1 - f); barile(g, x, q.y - su, 1.05, pronti ? miccia.n : 1, ms); } });
      G.sprizza(nerina.x + 14, nerina.y - 14, { quanti: 14, colori: C.spore, forza: 150, peso: -20, dura: 600 });
      await G.pausa(340);
      pronti = true;
      S.scossa(3);
      vera.anima('attacco');
      Effetti.fai('fiamma');
      G.bagliore(vera.x + 18, vera.y - 34, 30, C.fuoco, { dura: 260 });
      for (const q of botti) G.taglio(vera.x + 18, vera.y - 34, q.X, q.y - 56, 6, C.fuoco, { dura: 200 });
      await G.muovi(miccia, { n: 0.05 }, 360, 'Linear');
      Effetti.fai('attento');
      await G.fermo(130);
      via = true;
      for (const [i, b] of bersagli.entries()) {
        Effetti.fai('esplode');
        S.scossa(9 + i * 2);
        b.colpito();
        const { x } = b, y = b.casa.y;
        // Una palla di fuoco e fumo verde, che si apre in due tempi
        G.metti('davanti', 640, (g, k) => { const r = 74 * frena(Math.min(1, k / 0.3)), q = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65; for (let n = 0; n < 8; n++) { const a = n * giro / 8; Forme.disco(g, x + Math.cos(a) * r * 0.62, y - 34 + Math.sin(a) * r * 0.46 - k * 30, r * 0.44 * q, n % 2 ? 0x6a8a3a : 0xc93a22); } Forme.disco(g, x, y - 34 - k * 20, r * 0.62 * q, 0xff8a2c); Forme.disco(g, x, y - 34 - k * 14, r * 0.38 * q * q, 0xffe08a); });
        G.sprizza(x, y - 24, { quanti: 26, colori: [...C.fuoco, 0xa8c84a, 0x7a4a26], forza: 380, peso: 300, verso: -90, apertura: 170, dura: 900, misura: 5, suolo: y + 6 });
        G.onda(x, y, 110, [0xffffff, 0xffa83c], { dura: 420, spesso: 11 });
        await G.pausa(85);
      }
      Effetti.fai('schianto');
      G.negativo(0xffe08a, 0x260c0a, 120);
      S.scossa(15);
      G.crepe(m.x, m.terra + 3, v.l * 0.46, { quante: 10, dura: 1000, colori: [0x120806, 0xff8a2c] });
      G.onda(m.x, m.terra, 240, [0xffffff, 0xa8c84a], { dura: 560, spesso: 16 });
      await G.fermo(100);
      await G.pausa(110);
    },
  },
  /* Zoccoli e radici: Selva fa crescere una strada d'erba, Juan ci galoppa sopra, e a ogni zoccolo spunta un rovo che resta lì */
  zoccoliERadici: {
    fondale: (G, scena) => FONDALI.prato(G, scena.prato = { su: 0.3 }),
    async scena({ G, S, tutti: [selva, juan], bersagli, prato }) {
      const v = G.vista, m = centro(bersagli), amici = eroiIn(S), y = m.terra + 6, fine = G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 40), da = juan.x;
      selva.anima('attacco');
      Effetti.fai('erba'); Effetti.fai('evoca');
      G.bagliore(selva.x + 16, selva.y - 32, 28, C.verde, { dura: 360, punte: 6 });
      const ciuffi = Array.from({ length: 34 }, (_, i) => ({ u: i / 33, dy: caso(-9, 9), h: caso(9, 22) }));
      G.metti('terra', 1400, (g, k, ms) => { const via = k > 0.85 ? (1 - k) / 0.15 : 1; for (const c of ciuffi) { const s = frena(Math.max(0, Math.min(1, (ms - c.u * 260) / 140))) * via, x = tra(da, fine, c.u), Y = tra(juan.casa.y, y, c.u) + c.dy; if (s > 0.05) for (const d of [-7, 0, 7]) Forme.lama(g, x + d * 0.4, Y, x + d, Y - c.h * s, 6, [0x1c5434, 0x8fe08a]); } });
      G.metti('davanti', 700, (_, k) => { prato.su = 0.3 + 0.7 * frena(k); }).then(() => { prato.su = 1; });
      await G.pausa(260);
      Effetti.fai('carica');
      G.polvere(juan.x, juan.y, 32, C.polvere);
      await G.salta(juan, juan.x - 8, juan.y, 22, 170);
      juan.anima('attacco');
      const corsa = 330, passi = 9;
      for (let i = 0; i < passi; i++) poi(G, S, i / passi * corsa, () => {
        const x = tra(da, fine, (i + 0.4) / passi), Y = tra(juan.casa.y, y, (i + 0.4) / passi) + (i % 2 ? 7 : -5);
        Effetti.fai('posa'); S.scossa(4);
        G.punte(x, Y, { quante: 3, largo: 26, alte: 34 + i * 2, dura: 760, colori: [0x143a24, 0x3f9a5c, 0xc4ec8a] });
        G.sprizza(x, Y, { quanti: 6, colori: [0x8fe08a, 0xffd45a, 0x7a5638], forza: 180, verso: -110, apertura: 70, dura: 420 });
      });
      for (const b of bersagli) poi(G, S, Math.max(0, (b.x - da) / Math.max(1, fine - da)) * corsa, () => { b.colpito(); Effetti.fai('colpoForte'); G.bagliore(b.petto.x, b.petto.y, 36, C.fulmine, { dura: 230 }); folgora(G, b.petto.x - 50, b.petto.y - 20, b.petto.x + 50, b.petto.y + 14, { largo: 10, dura: 220 }); });
      await G.corri(juan, fine, y, corsa, C.fulmine, 22);
      await G.pausa(80);
      // I rovi si chiudono sui nemici tutti insieme
      Effetti.fai('erba'); Effetti.fai('schianto');
      G.negativo(0xc4ec8a, 0x143a24, 100);
      S.scossa(12);
      for (const b of bersagli) {
        G.punte(b.x, b.casa.y + 4, { quante: 7, largo: 74, alte: 88, dura: 760, colori: [0x143a24, 0x3f9a5c, 0xc4ec8a] });
        for (const s of [-1, 1]) G.metti('davanti', 640, (g, k) => cordone(g, { x: b.x + s * 44, y: b.casa.y + 6 }, { x: b.petto.x - s * 12, y: b.petto.y - 16 }, 34, Math.min(1, k * 5), 9 * (k > 0.75 ? (1 - k) / 0.25 : 1) + 1, [0x143a24, 0x5aa860], (p, i) => Forme.poli(g, [[p.x - 4, p.y], [p.x, p.y - 9], [p.x + 4, p.y]], i % 4 ? 0xffd45a : 0xc4ec8a)));
        G.sprizza(b.x, b.petto.y, { quanti: 16, colori: [0x8fe08a, 0xffb4d0, 0xffd45a], forza: 260, dura: 760, misura: 4, suolo: b.casa.y });
      }
      G.onda(m.x, m.terra, 210, [0xffffff, 0x8fe08a], { dura: 520, spesso: 14 });
      for (const a of amici) G.pulviscolo(a.casa.x, a.casa.y, { colori: C.verde, quanti: 9, alto: 58, dura: 800, segno: 'croce' });
      Effetti.fai('cura');
      await G.fermo(100);
      await G.pausa(140);
    },
  },
  /* Ultimo saluto: Fosca piange e suona, e il pianto arriva su tutti. Poi non si vede più niente. Nel buio passa Elio, un colpo a testa; al secondo rintocco si aprono */
  ultimoSaluto: {
    fondale: (G, scena) => FONDALI.pianto(G, scena.pianto = { buio: false }),
    async scena({ G, S, tutti: [fosca, elio], bersagli, pianto }) {
      const v = G.vista, m = centro(bersagli), [, medio, osso] = C.lutto, amici = eroiIn(S), da = bocca(fosca), lontano = Math.max(...bersagli.map(b => Math.hypot(b.petto.x - da.x, b.petto.y - da.y)));
      // Le lacrime cadono dal velo e fanno un cerchio per terra
      for (let i = 0; i < 4; i++) {
        const x = fosca.x + 3 + (i % 2) * 7, su = fosca.y - fosca.a.piedi[1] + 20, giu = fosca.casa.y + 2;
        G.metti('davanti', 200, (g, k) => { const Y = tra(su, giu, spinge(k)); for (const [c, r] of [[0x2a1424, 5], [osso, 3.4]]) { Forme.disco(g, x, Y, r, c); Forme.poli(g, [[x - r * 0.9, Y - r * 0.3], [x, Y - r * 2.6], [x + r * 0.9, Y - r * 0.3]], c); } }, i * 75);
        G.onda(x, giu, 20, [osso], { dura: 240, spesso: 3, dopo: 200 + i * 75 });
      }
      await G.pausa(150);
      await G.attacca(fosca);
      Effetti.fai('regge'); Effetti.fai('evoca');
      S.scossa(3);
      const corre = 240;
      G.metti('davanti', 520, (g, k) => campana(g, da.x, da.y - 44, 40 * comparsa(k, 0.15, 0.8), Math.sin(k * 10) * 0.5));
      for (let i = 0; i < 3; i++) G.onda(da.x, da.y, lontano + 70, i === 1 ? [osso, medio] : [medio, 0x1a0c18], { dura: 460, spesso: 13 - i * 3, schiaccia: 0.8, dopo: i * 70 });
      for (const b of bersagli) poi(G, S, Math.hypot(b.petto.x - da.x, b.petto.y - da.y) / lontano * corre, () => { b.colpito(); Effetti.fai('colpo'); G.bagliore(b.petto.x, b.petto.y, 38, C.lutto, { dura: 260, punte: 6 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 10, colori: [osso, medio], forza: 200, dura: 480, suolo: b.y }); });
      await G.pausa(corre + 110);
      // Il buio: restano le sagome
      Effetti.fai('soffio');
      pianto.buio = true;
      const sagome = [...S.attori.values()].filter(a => a !== elio && a.vivo);
      for (const a of sagome) a.sprite.setTint(a.eroe ? 0x3a2236 : 0x7a3c60).setTintMode(Phaser.TintModes.FILL);
      G.polvere(elio.x, elio.y, 26, [0x2a1828, 0x5a3450], { dura: 320, quanti: 7 });
      elio.sprite.setAlpha(0); elio.ombra.setAlpha(0);
      await G.pausa(150);
      const passo = Math.min(130, 420 / bersagli.length), segni = [];
      for (const [i, b] of bersagli.entries()) {
        const lato = i % 2 ? 1 : -1, gradi = [-34, 28, -18, 44][i % 4], p = { ...b.petto }, r = gradi * Math.PI / 180, l = 74;
        elio.sprite.setPosition(G.dentro(b.x + lato * (b.a.fianco + 22)), b.casa.y + 2); elio.volta(lato > 0); elio.anima('attacco');
        G.sagoma(elio, [osso, 0x9fd8ff, medio, 0x3a2236], 260);
        Effetti.fai('fendente');
        G.sfregio(p.x, p.y, gradi, 210, 9, C.ghiaccio, { dura: 200 });
        segni.push([p.x - Math.cos(r) * l, p.y - Math.sin(r) * l, p.x + Math.cos(r) * l, p.y + Math.sin(r) * l]);
        await G.pausa(passo);
      }
      // Torna, di spalle, dietro a tutti. I tagli sono già lì, chiusi
      const fili = { via: false };
      G.metti('davanti', 700, g => { if (!fili.via) for (const s of segni) Forme.lama(g, ...s, 4, [0xe8f0ff]); });
      elio.volta(false);
      elio.sprite.setPosition(G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 34), m.terra + 2).setAlpha(1); elio.ombra.setAlpha(1);
      elio.anima('fermo');
      fosca.anima('attacco');
      await G.pausa(210);
      fili.via = true; pianto.buio = false;
      for (const a of sagome) if (a.sprite.active) a.tingi();
      Effetti.fai('regge'); Effetti.fai('schianto'); Effetti.fai('critico');
      G.negativo(0xc02038, 0x12050a, 130);
      S.scossa(14);
      for (const s of segni) G.taglio(...s.map((q, i) => q + (q - (i % 2 ? (s[1] + s[3]) : (s[0] + s[2])) / 2) * 0.9), 26, C.maleficio, { dura: 460 });
      for (const b of bersagli) { b.colpito(); G.onda(b.x, b.casa.y, 92, [osso, 0xc02038], { dura: 460, spesso: 10 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 20, colori: [...C.maleficio.slice(1), osso], forza: 320, dura: 760, misura: 4, suolo: b.casa.y }); }
      for (const a of amici) G.pulviscolo(a.casa.x, a.casa.y, { colori: [osso, medio], quanti: 9, alto: 60, dura: 760, segno: 'croce' });
      await G.fermo(110);
      await G.pausa(100);
    },
  },
});
