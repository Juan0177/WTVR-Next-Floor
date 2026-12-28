/* COREOGRAFIE DELLA GILDA: le ulti e le skill dei sei che si comprano, montate con i pezzi di regia.js e con le stesse regole di coreografie.js e mosse.js.
   Ogni elemento ha la sua materia: Vera il sole, Marina il mare, Selva il prato, Tullio le saette, Nerina le spore, Dario la corrente. */

// Una saetta: una riga spezzata, ogni volta diversa, che si assottiglia verso la fine
const spezzata = (x0, y0, x1, y1, scarto = 13) => {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(3, Math.round(l / 26)), nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
  return Array.from({ length: n + 1 }, (_, i) => { const s = i % n ? caso(-scarto, scarto) : 0; return [tra(x0, x1, i / n) + nx * s, tra(y0, y1, i / n) + ny * s]; });
};
const saetta = (g, punti, largo, colori) => colori.forEach((c, i) => {
  const w = k => Math.max(0.6, largo * (1 - i / colori.length) / 2 * (1 - k / punti.length * 0.5));
  if (largo * (1 - i / colori.length) >= 1) for (let k = 0; k < punti.length - 1; k++) {
    const [[ax, ay], [bx, by]] = [punti[k], punti[k + 1]], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, a = w(k), b = w(k + 1);
    Forme.poli(g, [[ax + nx * a, ay + ny * a], [bx + nx * b, by + ny * b], [bx - nx * b, by - ny * b], [ax - nx * a, ay - ny * a]], c);
  }
});
// Cambia forma a metà, come un fulmine vero
const folgora = (G, x0, y0, x1, y1, { largo = 11, dura = 200, dopo = 0, scarto } = {}) => {
  const forme = [spezzata(x0, y0, x1, y1, scarto), spezzata(x0, y0, x1, y1, scarto)];
  return G.metti('davanti', dura, (g, k) => saetta(g, forme[k < 0.35 ? 0 : 1], largo * (k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65), C.fulmine), dopo);
};
// Un fungo: gambo e cappello. su: da 0 a 1, quanto è cresciuto
const fungo = (g, x, y, alto, su, [cappello, ombra, gambo, macchia]) => {
  const h = alto * su, r = alto * 0.42 * Math.min(1, su * 1.3);
  if (h < 3) return;
  Forme.poli(g, [[x - r * 0.28, y], [x - r * 0.18, y - h], [x + r * 0.18, y - h], [x + r * 0.28, y]], gambo);
  Forme.disco(g, x, y - h, r, ombra, 0.42);
  Forme.nastro(g, cappello, 12, k => [x - Math.cos(k * Math.PI) * r, y - h - Math.sin(k * Math.PI) * r * 0.8], () => [x, y - h]);
  if (r > 5) for (const [dx, dy, m] of [[-0.45, 0.24, 0.13], [0.08, 0.5, 0.16], [0.5, 0.2, 0.1]]) Forme.disco(g, x + dx * r, y - h - dy * r, Math.max(1, m * r), macchia);
};
// Un fiore visto di tre quarti
const fiore = (g, x, y, r, [petalo, cuore], ruota = 0, schiaccia = 1) => {
  if (r < 1) return;
  for (let i = 0; i < 5; i++) { const a = ruota + i * giro / 5; Forme.disco(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62 * schiaccia, r * 0.46, petalo, schiaccia); }
  Forme.disco(g, x, y, r * 0.36, cuore, schiaccia);
};
const FIORI = [[0xffb4d0, 0xffe08a], [0xffffff, 0xffd45a], [0xffd45a, 0xe8902c], [0xd86a9a, 0xffe08a]];
const inPiedi = S => [...S.attori.values()].filter(a => a.vivo);

Object.assign(FONDALI, {
  // Il sole sale fino in cima. sole.su: da 0 a 1; sole.forte: quando è mezzogiorno
  meriggio(G, sole) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      const f = sole.forte ? 2 : sole.su > 0.55 ? 1 : 0, cy = Math.round(tra(y - 24, v.y + v.a * 0.24, sole.su)), R = Math.round(tra(26, 46, sole.su) * (sole.forte ? 1.35 : 1));
      riempi(g, v, [0x5a1c22, 0xa23a20, 0xe8782c][f]);
      Forme.raggi(g, v.cx, cy, 18, ms / (sole.forte ? 900 : 3200), v.l + v.a, [0x742824, 0xbc4c24, 0xf59a3a][f]);
      Forme.disco(g, v.cx, cy, R + 22, [0x9a3824, 0xe0702c, 0xffc45a][f]);
      Forme.disco(g, v.cx, cy, R + 9, [0xd8602c, 0xffa83c, 0xffe89a][f]);
      Forme.disco(g, v.cx, cy, R, [0xff9a3c, 0xffe08a, 0xffffff][f]);
      suolo(g, v, y, [0x32100f, 0x541c12, 0x7c3216][f], [0xd8602c, 0xffa83c, 0xfff2c0][f]);
    };
  },
  // Tre file di onde, le più vicine corrono di più
  mare(G) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      riempi(g, v, 0x0e2440);
      Forme.disco(g, v.x + v.l * 0.74, v.y + v.a * 0.2, 24, 0x9fc4e0); Forme.disco(g, v.x + v.l * 0.74 - 9, v.y + v.a * 0.2 - 5, 21, 0x0e2440);
      [[-46, 0x163a5e, 0x2f6a94, 9, 1900, 70], [-24, 0x12304e, 0x3f88b0, 8, -1300, 54], [0, 0x0a1e34, 0x4fc3e0, 5, 900, 62]].forEach(([su, corpo, cresta, alta, passo, lungo]) => {
        for (let x = v.x; x < v.destra; x += 6) { const Y = Math.round(y + su - alta * Math.abs(Math.sin(x / lungo + ms / passo))); g.fillStyle(corpo); g.fillRect(x, Y, 6, v.sotto - Y); g.fillStyle(cresta); g.fillRect(x, Y, 6, 2); }
      });
    };
  },
  // Dall'inverno alla primavera. prato.su: da 0 a 1
  prato(G, prato) {
    const y = G.orizzonte, steli = Array.from({ length: 24 }, (_, i) => ({ u: (i + caso(0.2, 0.8)) / 24, h: caso(34, 104), da: caso(0, 0.4), r: caso(8, 15), f: FIORI[i % FIORI.length], p: caso(0, 6) }));
    return (g, ms, v) => {
      const f = prato.su < 0.25 ? 0 : prato.su < 0.7 ? 1 : 2;
      riempi(g, v, [0x26343e, 0x24584a, 0x4f9a5c][f]);
      Forme.raggi(g, v.cx, y, 18, ms / 5200, v.l + v.a, [0x2c3e48, 0x2c6a54, 0x66b066][f]);
      for (const s of steli) {
        const k = frena(Math.max(0, Math.min(1, (prato.su - s.da) / 0.6))), x = v.x + s.u * v.l, X = x + Math.sin(ms / 500 + s.p) * 4 * k, h = s.h * k;
        if (h < 3) continue;
        Forme.poli(g, [[x - 2, y + 2], [X - 1, y - h], [X + 1, y - h], [x + 2, y + 2]], 0x1c5434);
        Forme.lama(g, x, y - h * 0.3, x + 15 * k, y - h * 0.52, 7, [0x1c5434]); Forme.lama(g, x, y - h * 0.45, x - 14 * k, y - h * 0.66, 7, [0x1c5434]);
        fiore(g, X, y - h, s.r * Math.max(0, (k - 0.5) * 2), s.f, s.p);
      }
      suolo(g, v, y, [0x161f24, 0x16402c, 0x2a6a3a][f], [0x4a5c64, 0x5aa860, 0xc4ec8a][f]);
    };
  },
  // Nuvole basse e pioggia. cielo.lampo: il cielo si accende
  burrasca(G, cielo) {
    const y = G.orizzonte, gocce = Array.from({ length: 46 }, () => [Math.random(), Math.random(), caso(0.7, 1.4)]), nuvole = Array.from({ length: 22 }, (_, i) => [(i % 11 + caso(0.1, 0.9)) / 11, i < 11 ? 0 : 1, caso(26, 44)]);
    return (g, ms, v) => {
      const l = cielo.lampo;
      riempi(g, v, l ? 0x6a70b8 : 0x1a1c3a);
      g.fillStyle(l ? 0x9aa0e0 : 0x343864);
      for (const [u, w, s] of gocce) { const Y = v.y + ((w + ms * s / 620) % 1) * (y - v.y - 12); g.fillRect(Math.round(v.x + u * v.l), Math.round(Y), 2, 12); }
      for (const [u, fila, r] of nuvole) Forme.disco(g, v.x + ((u + ms / (fila ? 26000 : 40000)) % 1) * v.l, v.y + (fila ? 10 : 30), r * (fila ? 1 : 0.9), fila ? (l ? 0x3c4080 : 0x0e1024) : l ? 0x4c5298 : 0x262a50, 0.62);
      suolo(g, v, y, l ? 0x3a3e74 : 0x0e1022, l ? 0xfff07a : 0x5a5f9a);
    };
  },
  // Un sottobosco di funghi alti quanto la stanza
  sottobosco(G) {
    const y = G.orizzonte, funghi = Array.from({ length: 9 }, (_, i) => ({ u: (i + caso(0.2, 0.8)) / 9, h: caso(70, 175), p: caso(0, 6), f: i % 2 })), spore = Array.from({ length: 34 }, () => [Math.random(), Math.random(), caso(0.5, 1.3), caso(0, 6)]);
    return (g, ms, v) => {
      riempi(g, v, 0x1c1a2c);
      for (const f of funghi) fungo(g, v.x + f.u * v.l + Math.sin(ms / 700 + f.p) * 2, y + 3, f.h, 1, f.f ? [0x4a3a66, 0x2c2444, 0x2f3a34, 0x8aa84a] : [0x3a4a34, 0x242f28, 0x2a2840, 0xa8c84a]);
      for (const [u, w, s, p] of spore) { g.fillStyle(p > 3 ? 0xa8c84a : 0x6a8a3a); g.fillRect(Math.round(v.x + u * v.l + Math.sin(ms / 400 + p) * 6), Math.round(y - ((w + ms * s / 3600) % 1) * (y - v.y)), 3, 3); }
      suolo(g, v, y, 0x12101e, 0x8aa84a);
    };
  },
  // Un vortice visto dall'alto, sotto ai nemici. acqua.gira: quanto ha girato, in giri; acqua.apre: da 0 a 1
  vortice(G, acqua, x, y) {
    return (g, ms, v) => {
      const R = Math.max(v.l * 0.95, v.a * 1.5), bracci = 5;
      riempi(g, v, 0x0f3a4c);
      for (let i = 0; i < bracci; i++) for (const [c, sposta, largo] of [[0x1a5a6c, 0, 0.62], [0x4fb8b8, 0.02, 0.07]]) {
        const p = extra => k => { const r = tra(18, R, k * k), a = (i / bracci + sposta + acqua.gira + extra * (0.35 + k * 0.3)) * giro - k * 5.2; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.46]; };
        Forme.nastro(g, c, 30, p(0), p(largo / bracci * 1.6));
      }
      Forme.disco(g, x, y, 16 + 62 * acqua.apre, 0x4fb8b8, 0.46); Forme.disco(g, x, y, 12 + 60 * acqua.apre, 0x071c28, 0.46);
    };
  },
});

Object.assign(ULTI, {
  /* Mezzogiorno di fuoco: il sole sale e le ombre si accorciano fino a sparire. Un attimo di silenzio, poi il sole scende su ogni nemico */
  mezzogiorno: {
    fondale: (G, scena) => FONDALI.meriggio(G, scena.sole = { su: 0, forte: false }),
    async scena({ G, S, chi, bersagli, sole }) {
      const v = G.vista, tutti = inPiedi(S);
      Effetti.fai('carica');
      chi.anima('attacco');
      G.bagliore(chi.x + 18, chi.y - 40, 34, C.fuoco, { dura: 520, punte: 6 });
      G.pulviscolo(chi.x, chi.y, { colori: C.fuoco, quanti: 14, alto: 70, dura: 620 });
      // Le ombre lunghe del mattino si ritirano sotto ai piedi
      G.metti('terra', 620, (g, k) => { const l = 150 * (1 - frena(k)); if (l > 3) for (const a of tutti) { const f = a.a.fianco * 0.7; Forme.poli(g, [[a.x - f, a.y], [a.x + f, a.y], [a.x + f * 0.4 - l * 0.8, a.y + l * 0.2], [a.x - f * 0.8 - l * 0.8, a.y + l * 0.2]], 0x1c0808); } });
      await G.metti('davanti', 620, (_, k) => { sole.su = frena(k); });
      sole.su = 1; sole.forte = true;
      Effetti.fai('attento');
      G.onda(v.cx, v.y + v.a * 0.24, v.l * 0.6, [0xffffff, 0xffe08a], { dura: 480, spesso: 12, schiaccia: 1 });
      await G.fermo(150);
      Effetti.fai('fiamma'); Effetti.fai('luce');
      bersagli.forEach((b, i) => {
        G.colonna(b.x, b.casa.y + 2, 68, [0xff8a2c, 0xffe08a, 0xffffff], { dura: 620, dopo: i * 55, strato: 'davanti' });
        G.metti('davanti', 760, (g, k, ms) => { for (let n = -2; n <= 2; n++) Forme.fiamma(g, b.x + n * 13, b.casa.y + 4 - Math.abs(n) * 2, (74 - Math.abs(n) * 16) * Math.min(1, k * 6) * (1 - k * k), 26, ms, n + i * 5, C.fuoco); }, i * 55 + 90);
        G.vale(S.pausa(i * 55 + 110)).then(() => { b.colpito(); S.scossa(5); G.sprizza(b.x, b.petto.y, { quanti: 14, colori: C.fuoco, forza: 240, peso: -60, dura: 760, misura: 4 }); });
      });
      await G.pausa(bersagli.length * 55 + 150);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffe08a, 0x5a1c22, 110);
      S.scossa(12);
      const m = centro(bersagli);
      G.crepe(m.x, m.terra + 3, v.l * 0.4, { quante: 8, dura: 1000, colori: [0x32100f, 0xffa83c] });
      G.onda(m.x, m.terra, 210, [0xffffff, 0xffa83c], { dura: 520, spesso: 14 });
      G.sprizza(m.x, m.terra - 20, { quanti: 44, colori: C.fuoco, forza: 280, peso: -90, verso: -90, apertura: 140, dura: 1100, misura: 4, sparsi: 90 });
      await G.fermo(90);
      await G.pausa(80);
    },
  },
  /* Mareggiata: l'acqua si ritira, poi un'onda alta quanto la stanza la attraversa tutta. A chi sta con Marina resta attorno una bolla */
  mareggiata: {
    fondale: G => FONDALI.mare(G),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, amici = inPiedi(S).filter(a => a.eroe), H = Math.min(v.sotto - v.y - 20, v.sotto - G.orizzonte + 150), corre = 620;
      Effetti.fai('evoca');
      chi.anima('attacco');
      // Prima il mare si tira indietro, verso di lei
      const righe = Array.from({ length: 16 }, () => [caso(0.3, 1), caso(0, 1), caso(30, 80)]);
      G.metti('terra', 380, (g, k) => { for (const [u, w, l] of righe) { const x = tra(v.x + u * v.l, v.x, spinge(k)), y = Math.round(tra(G.orizzonte + 8, v.sotto - 16, w)); g.fillStyle(0x4fc3e0); g.fillRect(Math.round(x), y, Math.round(l * (1 - k)), 3); } });
      G.pulviscolo(chi.x, chi.y, { colori: C.acqua, quanti: 12, alto: 60, dura: 420 });
      await G.pausa(380);
      Effetti.fai('soffio'); Effetti.fai('ulti', { storto: 0 });
      S.scossa(5);
      // L'onda: ripida davanti, con il ricciolo che cade in avanti, e lunga dietro
      const profilo = d => (d < 0 ? 0 : d < 46 ? H * Math.sqrt(d / 46) : H * Math.max(0, 1 - (d - 46) / (v.l * 0.5)));
      G.metti('davanti', corre + 240, (g, k, ms) => {
        const f = v.x + ms / corre * v.l;
        for (let x = v.x; x < v.destra; x += 6) {
          const h = profilo(f - x) * (1 + 0.04 * Math.sin(x / 17 + ms / 60));
          if (h < 4) continue;
          const y = Math.round(v.sotto - h);
          for (const [c, parte] of [[0x1f6f9c, 1], [0x2f94b8, 0.42], [0x4fc3e0, 0.16]]) { g.fillStyle(c); g.fillRect(x, y, 6, Math.max(2, Math.round(h * parte))); }
          g.fillStyle(0xffffff); g.fillRect(x, y, 6, 5);
        }
        const cima = v.sotto - H;
        if (f < v.destra + 60) { Forme.falce(g, f - 30, cima + 30, 40, 32, -2.2, 0.9, 20, C.acqua); for (const [dx, dy, r] of [[8, 6, 9], [14, 24, 7], [-10, -4, 8]]) Forme.disco(g, f + dx, cima + dy + Math.sin(ms / 50 + dx) * 3, r, 0xffffff); }
      });
      const arriva = b => Math.max(0, (b.x - v.x) / v.l * corre);
      for (const b of bersagli) G.vale(S.pausa(arriva(b))).then(() => { b.colpito(); S.scossa(6); Effetti.fai('colpoForte'); G.sprizza(b.x, b.petto.y, { quanti: 18, colori: C.acqua, forza: 300, verso: -50, apertura: 90, dura: 760, misura: 5, suolo: b.y }); });
      await G.pausa(corre);
      Effetti.fai('schianto');
      G.negativo(0x9fe0f0, 0x0e2440, 90);
      S.scossa(11);
      const m = centro(bersagli);
      G.onda(m.x, m.terra, 200, [0xffffff, 0x4fc3e0], { dura: 520, spesso: 13 });
      G.sprizza(m.x, m.terra - 30, { quanti: 46, colori: C.acqua, forza: 330, verso: -90, apertura: 130, dura: 950, misura: 5, sparsi: 80, suolo: m.terra + 8 });
      await G.fermo(80);
      // Le bolle
      Effetti.fai('scudo');
      amici.forEach((a, i) => G.metti('davanti', 620, (g, k) => {
        const r = 32 * frena(Math.min(1, k / 0.3)), s = k > 0.7 ? 3 * (1 - (k - 0.7) / 0.3) : 3, { x, y } = a.petto;
        Forme.anello(g, x, y, r, s, 0x4fc3e0); Forme.anello(g, x, y, r - 3, Math.max(0, s - 1), 0xffffff);
        if (k < 0.8) Forme.falce(g, x, y, r - 7, r - 7, -2.7, -1.7, 5, [0xffffff]);
      }, i * 35));
      await G.pausa(230);
    },
  },
  /* Primavera: un cerchio d'erba parte da Selva e, dove passa, sboccia. Sotto a ognuno si apre un fiore, e chi era a terra si rialza lì in mezzo */
  primavera: {
    fondale: (G, scena) => FONDALI.prato(G, scena.prato = { su: 0 }),
    async scena({ G, S, chi, bersagli, prato }) {
      const v = G.vista;
      Effetti.fai('evoca');
      chi.anima('attacco');
      G.bagliore(chi.x + 18, chi.y - 34, 28, C.verde, { dura: 420, punte: 6 });
      await G.pausa(160);
      Effetti.fai('erba'); Effetti.fai('erba');
      S.scossa(3);
      G.onda(chi.x, chi.y, v.l * 0.9, [0xc4ec8a, 0x5aa860], { dura: 720, spesso: 16, strato: 'terra' });
      // I ciuffi d'erba spuntano quando il cerchio li raggiunge
      const ciuffi = Array.from({ length: 40 }, () => ({ x: caso(v.x, v.destra), y: caso(G.orizzonte + 10, v.sotto - 14), h: caso(8, 20) }));
      G.metti('terra', 1500, (g, k, ms) => { for (const c of ciuffi) { const s = frena(Math.max(0, Math.min(1, (ms - Math.hypot(c.x - chi.x, (c.y - chi.y) * 2.6) * 1.1) / 200))) * (k > 0.85 ? (1 - k) / 0.15 : 1); if (s > 0.05) for (const d of [-7, 0, 7]) Forme.lama(g, c.x + d * 0.4, c.y, c.x + d, c.y - c.h * s, 5, [d ? 0x5aa860 : 0xa8d86a]); } });
      G.metti('davanti', 640, (_, k) => { prato.su = frena(k); }).then(() => { prato.su = 1; });
      const lontano = b => 140 + Math.hypot(b.x - chi.x, (b.casa.y - chi.y) * 2.6) * 0.9;
      bersagli.forEach((b, i) => {
        const f = FIORI[i % FIORI.length], y = b.casa.y + 3, dopo = Math.min(560, lontano(b));
        G.metti('terra', 1150, (g, k) => { const r = 48 * frena(Math.min(1, k / 0.25)) * (k > 0.85 ? (1 - k) / 0.15 : 1); for (let n = 0; n < 6; n++) { const a = n * giro / 6 + 0.3; Forme.lama(g, b.x, y, b.x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 0.46, 13, [0x2f7a44, 0x5aa860]); } fiore(g, b.x, y, r, f, k * 0.8, 0.36); }, dopo);
        // Due tralci si alzano ai lati e si aprono in cima
        G.metti('davanti', 900, (g, k) => { const s = frena(Math.min(1, k / 0.35)), via = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; for (const lato of [-1, 1]) { const X = b.x + lato * 26, h = 62 * s; Forme.falce(g, X, y - h / 2, 12 * lato, h / 2 + 1, 1.57, -1.57, 5 * via, [0x3f9a5c, 0x8fe08a]); fiore(g, X, y - h, 8 * via * Math.max(0, s * 2 - 1), f, k * 3); } }, dopo);
        G.pulviscolo(b.x, b.casa.y, { colori: [0xffffff, 0x8fe08a, f[0]], quanti: 12, alto: 66, dura: 1100, segno: i % 2 ? 'punto' : 'croce' });
        G.vale(S.pausa(dopo)).then(() => { Effetti.fai('cura'); G.bagliore(b.petto.x, b.petto.y, 26, C.verde, { dura: 300 }); });
      });
      await G.pausa(700);
      Effetti.fai('sblocca');
      const petali = Array.from({ length: 34 }, (_, i) => ({ x: caso(v.x, v.destra), da: caso(0, 0.4), f: caso(0, 6), c: FIORI[i % 4][0] }));
      G.metti('davanti', 1300, (g, k, ms) => { for (const p of petali) { const q = (k - p.da) / 0.6; if (q > 0 && q < 1) Forme.disco(g, p.x + Math.sin(ms / 240 + p.f) * 16, tra(v.y, v.sotto, q), 4, p.c, 0.35 + 0.6 * Math.abs(Math.sin(ms / 160 + p.f))); } });
      await G.pausa(420);
    },
  },
  /* Temporale: Tullio batte il diapason e il cielo risponde. Le saette saltano da un nemico all'altro, buio, poi cadono tutte insieme */
  temporale: {
    fondale: (G, scena) => FONDALI.burrasca(G, scena.cielo = { lampo: false }),
    async scena({ G, S, chi, bersagli, cielo }) {
      const v = G.vista, lampo = async (ms = 60) => { if (G.fermi) return; cielo.lampo = true; await G.pausa(ms); cielo.lampo = false; };
      Effetti.fai('carica');
      chi.anima('attacco');
      const punta = { x: chi.x + 18, y: chi.y - 36 };
      for (let i = 0; i < 3; i++) G.onda(punta.x, punta.y, 74, [0xfff07a, 0xffffff], { dura: 420, spesso: 5, schiaccia: 1, dopo: i * 100 });
      await G.pausa(330);
      folgora(G, punta.x, punta.y, punta.x + 14, v.y, { largo: 13, dura: 220 });
      Effetti.fai('parato');
      S.scossa(4);
      await lampo();
      // Una per volta: dal cielo al nemico, e da quello di prima al prossimo
      const passi = Math.max(4, bersagli.length + 1);
      for (let i = 0; i < passi; i++) {
        const b = bersagli[i % bersagli.length], prima = bersagli[(i + bersagli.length - 1) % bersagli.length], p = b.petto;
        folgora(G, p.x + caso(-50, 50), v.y, p.x, b.y, { largo: 14, dura: 210, scarto: 18 });
        if (i && prima !== b) folgora(G, prima.petto.x, prima.petto.y, p.x, p.y, { largo: 8, dura: 200 });
        Effetti.fai('fendente');
        b.colpito();
        S.scossa(4);
        G.bagliore(p.x, p.y, 30, C.fulmine, { dura: 170 });
        G.sprizza(p.x, b.y - 4, { quanti: 7, colori: C.fulmine, forza: 190, verso: -90, apertura: 150, dura: 360, suolo: b.y });
        lampo(35);
        await G.pausa(Math.max(55, 105 - i * 12));
      }
      await G.pausa(190);                       // il buio prima del tuono
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xfff6b0, 0x1a1c3a, 120);
      S.scossa(14);
      for (const [i, b] of bersagli.entries()) {
        const p = b.petto;
        for (const s of [-1, 1]) folgora(G, p.x + s * caso(26, 70), v.y, p.x, b.y, { largo: 22, dura: 420, scarto: 20 });
        for (const altro of bersagli.slice(i + 1)) folgora(G, p.x, p.y, altro.petto.x, altro.petto.y, { largo: 10, dura: 380 });
        G.onda(b.x, b.y, 100, [0xffffff, 0xfff07a], { dura: 440, spesso: 10 });
        G.crepe(b.x, b.y + 2, 90, { quante: 5, dura: 900, colori: [0x0e1022, 0xfff07a] });
        G.sprizza(p.x, p.y, { quanti: 20, colori: C.fulmine, forza: 320, dura: 680, misura: 4, suolo: b.y });
      }
      await G.fermo(110);
      // L'ultima torna a lui: i Tuoni sono di nuovo carichi
      folgora(G, chi.x + 30, v.y, chi.x, chi.petto.y, { largo: 12, dura: 260 });
      G.bagliore(chi.x, chi.petto.y, 40, C.fulmine, { dura: 320, punte: 6 });
      Effetti.fai('anticipo');
      await G.pausa(170);
    },
  },
  /* Epidemia: Nerina lancia un'ampolla. La nube passa da un nemico all'altro, i funghi gli crescono addosso, e scoppiano tutti insieme */
  epidemia: {
    fondale: G => FONDALI.sottobosco(G),
    async scena({ G, S, chi, bersagli }) {
      const primo = bersagli[0], da = { x: chi.x + 16, y: chi.y - 30 }, p = { ...primo.petto }, alto = Math.max(70, Math.abs(da.y - p.y) * 0.4 + 60);
      await G.attacca(chi);
      Effetti.fai('freccia');
      await G.metti('davanti', 330, (g, k) => {
        for (const [i, r] of [[2, 3], [1, 4], [0, 8]]) {
          const q = Math.max(0, k - i * 0.07), x = tra(da.x, p.x, q), y = tra(da.y, p.y, q) - 4 * alto * q * (1 - q);
          if (i) { Forme.disco(g, x, y, r, 0x8aa84a); continue; }
          Forme.disco(g, x, y, r, 0xf0f5b0); Forme.disco(g, x, y + 1, r - 2, 0x8aa84a); g.fillStyle(0xf0f5b0); g.fillRect(Math.round(x) - 2, Math.round(y) - r - 5, 4, 6);
        }
      });
      Effetti.fai('vetro');
      S.scossa(4);
      G.sprizza(p.x, p.y, { quanti: 14, colori: [0xf0f5b0, 0xffffff, 0xa8c84a], forza: 230, dura: 460, suolo: primo.y });
      // La nube: tanti dischi che si gonfiano, un nemico dopo l'altro. Su ognuno crescono i funghi
      const passo = 105, scoppia = bersagli.length * passo + 330, TINTE = [[0xa84a7a, 0x6a2a50, 0xe8dcc0, 0xffffff], [0x8a5ab0, 0x54347a, 0xe8dcc0, 0xf0f5b0]];
      bersagli.forEach((b, i) => {
        const sbuffi = Array.from({ length: 11 }, () => ({ x: caso(-30, 30), y: caso(-34, 6), r: caso(9, 19), da: caso(0, 0.25) })), dura = scoppia - i * passo;
        G.metti('davanti', dura, (g, k) => { for (const c of [0x4a6a2a, 0x8aa84a]) for (const s of sbuffi) { const q = Math.max(0, Math.min(1, (k - s.da) / 0.3)), via = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; Forme.disco(g, b.petto.x + s.x * (0.4 + 0.6 * q), b.petto.y + s.y - k * 14, (s.r - (c === 0x8aa84a ? 4 : 0)) * q * via, c, 0.8); } }, i * passo);
        G.metti('davanti', dura - 70, (g, k, ms) => { [[-20, 2, 30], [18, 3, 36], [2, 6, 24], [-7, -22, 20], [10, -30, 16]].forEach(([dx, dy, h], n) => fungo(g, b.x + dx, b.y + dy, h * (k > 0.8 ? 1 + 0.14 * Math.sin(ms / 22) : 1), frena(Math.max(0, Math.min(1, (k - 0.1 - n * 0.06) / 0.35))), TINTE[n % 2])); }, i * passo + 70);
        G.vale(S.pausa(i * passo)).then(() => { Effetti.fai('soffio'); b.colpito(); });
      });
      await G.pausa(scoppia);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xc4dc7a, 0x1c1a2c, 100);
      S.scossa(11);
      for (const b of bersagli) {
        G.bagliore(b.petto.x, b.petto.y, 54, C.spore, { dura: 340, punte: 8 });
        G.onda(b.x, b.petto.y, 84, [0xf0f5b0, 0x8aa84a], { dura: 440, spesso: 11, schiaccia: 0.8 });
        G.sprizza(b.petto.x, b.petto.y, { quanti: 24, colori: [...C.spore, 0xa84a7a], forza: 260, peso: 120, dura: 950, misura: 5, suolo: b.y });
        G.pulviscolo(b.x, b.y, { colori: C.spore, quanti: 16, largo: 40, alto: 76, dura: 1100 });
      }
      await G.fermo(80);
      await G.pausa(120);
    },
  },
  /* Gorgo: Dario corre in cerchio attorno ai nemici e l'acqua gira con lui, sempre più stretta. Il vortice si apre, e lui lo attraversa con una stoccata */
  gorgo: {
    fondale: (G, scena) => { const m = centro(scena.bersagli); return FONDALI.vortice(G, scena.acqua = { gira: 0, apre: 0 }, m.x, m.terra - 4); },
    async scena({ G, S, chi, bersagli, acqua }) {
      const v = G.vista, m = centro(bersagli), largo = Math.max(66, ...bersagli.map(b => Math.abs(b.x - m.x) + b.a.fianco + 24)), alto = Math.max(22, ...bersagli.map(b => Math.abs(b.casa.y - m.terra) + 14)), giri = 9;
      Effetti.fai('giro');
      G.metti('davanti', 1500, (_, __, ms) => { acqua.gira = (ms / 1000) ** 2 * 1.1; });
      for (let i = 0; i <= giri; i++) {
        const a = Math.PI + i / giri * giro * 1.5, stretto = 1 - i / giri * 0.25, x = G.dentro(m.x + Math.cos(a) * largo * stretto), y = m.terra + Math.sin(a) * alto;
        chi.volta(x < chi.x);
        await G.corri(chi, x, y, i ? 58 : 130, C.acqua, 15);
        if (i % 3 === 1) { const b = bersagli[Math.floor(i / 3) % bersagli.length]; chi.anima('attacco'); Effetti.fai('fendente'); b.colpito(); S.scossa(3); G.sfregio(b.petto.x, b.petto.y, [20, -36, 52][Math.floor(i / 3) % 3], 120, 9, C.acqua, { dura: 220 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 8, colori: C.acqua, forza: 190, dura: 420, suolo: b.y }); }
        if (i % 2) G.falce(m.x, m.terra - 8, largo * 1.25, alto * 1.5 + 14, a - 1.9, a + 0.3, 13, C.acqua, { dura: 300 });
      }
      // Il fondo si apre
      Effetti.fai('evoca');
      const lato = m.x - largo - 20 > v.x + 40 ? -1 : 1;
      chi.volta(lato > 0);
      G.corri(chi, G.dentro(m.x + lato * (largo + 26)), m.terra + 2, 110, C.acqua, 15);
      await G.metti('davanti', 200, (_, k) => { acqua.apre = frena(k); });
      acqua.apre = 1;
      chi.anima('attacco');
      G.bagliore(chi.x - lato * 20, chi.petto.y, 26, C.acqua, { dura: 200 });
      await G.pausa(110);
      Effetti.fai('giro');
      G.taglio(chi.x, m.y, m.x - lato * (largo + 120), m.y, 22, C.acqua, { dura: 400 });
      await G.corri(chi, G.dentro(m.x - lato * (largo + 26)), m.terra + 3, 100, C.acqua, 13);
      Effetti.fai('schianto');
      G.negativo(0x9fe8e0, 0x0f3a4c, 110);
      S.scossa(12);
      for (const [i, b] of bersagli.entries()) {
        // L'acqua sale in una tromba attorno a ognuno
        G.metti('davanti', 620, (g, k, ms) => { const h = 116 * frena(Math.min(1, k / 0.22)), via = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; for (let n = 0; n < 7; n++) { const q = n / 6, y = b.y - q * h, r = (13 + q * 26) * via, a = ms / 60 + n * 1.1; Forme.falce(g, b.x, y, r, r * 0.4, a, a + 4.2, 9 * via, C.acqua); } }, i * 45);
        G.onda(b.x, b.y, 90, [0xffffff, 0x4fc3e0], { dura: 440, spesso: 9, dopo: i * 45 });
        G.sprizza(b.petto.x, b.petto.y, { quanti: 18, colori: C.acqua, forza: 300, verso: -90, apertura: 130, dura: 800, misura: 4, suolo: b.y, dopo: i * 45 });
      }
      await G.fermo(100);
      await G.pausa(140);
    },
  },
});

/* ---------------------------------------------------------------------
   Le skill. Quelle che non sono qui usano il loro modo, con i colori di chi le lancia
   --------------------------------------------------------------------- */
const verdeCheSale = (G, b, dopo = 0) => G.metti('davanti', 460, (g, k) => { const s = frena(Math.min(1, k / 0.35)), via = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1; for (const lato of [-1, 1]) Forme.falce(g, b.x + lato * 22, b.casa.y - 20 * s, 9 * lato, 20 * s + 1, 1.57, -1.57, 5 * via, C.verde); fiore(g, b.x, b.casa.y - 52 * s, 7 * s * via, FIORI[0], k * 3); }, dopo);

Object.assign(MOSSE, {
  // Innesco: un globo di fuoco lento e pesante, che lascia un rogo dove cade
  async innesco(tavola) {
    const { G, S, chi, b, tinte } = tavola;
    G.metti('davanti', 220, (g, k) => Forme.anello(g, bocca(chi).x, bocca(chi).y, 34 * (1 - k), 3, tinte[1]));
    await G.attacca(chi);
    Effetti.fai('fiamma');
    await vola(tavola, b, { largo: 12, lungo: 90, grande: 1.7 });
    Effetti.fai('esplode');
    S.scossa(5);
    for (const [dx, h, dopo] of [[-15, 48, 30], [15, 44, 50], [0, 82, 0]]) rogo(G, b.x + dx, b.y + 4, h, 26, { dopo });
    G.onda(b.x, b.y, 62, tinte.slice(1), { dura: 320 });
    schizzi(G, chi, b, tinte, true);
    await G.fermo(50);
  },
  // Onda: l'acqua corre sul pavimento e si alza addosso al bersaglio
  async onda({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('soffio');
    const da = { x: chi.x + chi.verso * 18, y: chi.y }, ms = 210;
    G.metti('davanti', ms + 60, (g, k, t) => { const q = Math.min(1, t / ms), x = tra(da.x, b.x, q), y = tra(da.y, b.y, q), h = 12 + 34 * q; for (const [i, c] of tinte.entries()) { const m = 1 - i * 0.28; Forme.poli(g, [[x - chi.verso * 46 * m, y + 2], [x - chi.verso * 4, y - h * m], [x + chi.verso * 12 * m, y - h * 0.8 * m], [x + chi.verso * 6 * m, y + 2]], c); } });
    await G.pausa(ms);
    Effetti.fai('colpo');
    G.sprizza(b.x, b.petto.y, { quanti: 14, colori: tinte, forza: 220, verso: -90, apertura: 110, dura: 520, misura: 4, suolo: b.y });
    G.onda(b.x, b.y, 48, tinte.slice(1), { dura: 280 });
    S.scossa(2);
  },
  // Marea: l'acqua sale piano sotto a tutti e si chiude in una bolla attorno a ognuno
  async marea({ G, S, chi, bersagli, tinte }) {
    await G.attacca(chi);
    Effetti.fai('luce');
    G.onda(chi.x, chi.y, 190, tinte.slice(1), { dura: 420, spesso: 10, strato: 'terra' });
    bersagli.forEach((a, i) => G.metti('davanti', 520, (g, k) => { const r = 30 * frena(Math.min(1, k / 0.35)), s = k > 0.7 ? 3 * (1 - (k - 0.7) / 0.3) : 3, { x, y } = a.petto; Forme.anello(g, x, y, r, s, tinte[1]); if (k < 0.8) Forme.falce(g, x, y, r - 6, r - 6, -2.7, -1.7, 5, [0xffffff]); }, i * 40));
    await G.pausa(bersagli.length * 40 + 60);
    Effetti.fai('scudo');
    S.scossa(2);
  },
  // Spina: dal terreno, sotto ai piedi del bersaglio
  async spina({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('erba');
    const da = { x: chi.x + chi.verso * 16, y: chi.y + 2 }, ms = 190;
    G.metti('terra', ms + 260, (g, k, t) => { const q = Math.min(1, t / ms), via = t > ms ? 1 - (t - ms) / 260 : 1; for (let i = 0; i < 9; i++) if (i / 9 <= q) { const x = tra(da.x, b.x, i / 9), y = tra(da.y, b.y, i / 9); Forme.lama(g, x, y, x + (i % 2 ? 7 : -5), y - 15 * via, 6, tinte); } });
    await G.pausa(ms);
    Effetti.fai('fendente');
    G.punte(b.x, b.y, { quante: 5, largo: 40, alte: 50, dura: 420, colori: [0x2f6a34, 0x5aa860, 0xc4ec8a] });
    schizzi(G, chi, b, tinte);
    S.scossa(2);
  },
  // Germogli: l'erba spunta sotto a tutta la squadra
  async germogli({ G, chi, bersagli, tinte }) {
    await G.attacca(chi);
    Effetti.fai('erba');
    G.onda(chi.x, chi.y, 190, tinte.slice(1), { dura: 420, spesso: 9, strato: 'terra' });
    bersagli.forEach((b, i) => { verdeCheSale(G, b, i * 45); G.pulviscolo(b.x, b.y, { colori: tinte, quanti: 6, dura: 620 }); });
    await G.pausa(bersagli.length * 45 + 90);
    Effetti.fai('cura');
  },
  // Scarica: una saetta sola, dal diapason al bersaglio
  async scarica({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    Effetti.fai('parato');
    const da = bocca(chi), a = b.petto;
    folgora(G, da.x, da.y, a.x, a.y, { largo: 10, dura: 220 });
    G.bagliore(da.x, da.y, 18, tinte, { dura: 160 });
    G.bagliore(a.x, a.y, 26, tinte, { dura: 200 });
    schizzi(G, chi, b, tinte);
    S.scossa(2);
    await G.pausa(50);
  },
  // Catena: la saetta arriva al primo e da lì salta su chi ha una traccia, uno alla volta
  async catena({ G, S, chi, bersagli, tinte }) {
    G.metti('davanti', 200, (g, k) => Forme.anello(g, bocca(chi).x, bocca(chi).y, 36 * (1 - k), 3, tinte[1]));
    await G.attacca(chi);
    let da = bocca(chi);
    for (const b of bersagli) {
      const a = b.petto;
      Effetti.fai('fendente');
      folgora(G, da.x, da.y, a.x, a.y, { largo: 15, dura: 300, scarto: 16 });
      G.bagliore(a.x, a.y, 32, tinte, { dura: 220, punte: 6 });
      schizzi(G, chi, b, tinte, true);
      S.scossa(4);
      da = a;
      await G.pausa(80);
    }
    await G.fermo(40);
  },
  // Sovraccarico: le saette gli corrono addosso
  async sovraccarico({ G, S, chi, tinte }) {
    Effetti.fai('carica');
    const { x, y } = chi.petto;
    for (let i = 0; i < 5; i++) { const a = i * giro / 5 + 0.5; folgora(G, x + Math.cos(a) * 54, y + Math.sin(a) * 40, x, y, { largo: 7, dura: 190, dopo: i * 50, scarto: 9 }); }
    await G.pausa(250);
    Effetti.fai('anticipo');
    G.bagliore(x, y, 46, tinte, { dura: 300, punte: 8 });
    G.onda(chi.x, chi.y, 62, tinte.slice(1), { dura: 340 });
    S.scossa(3);
    await G.pausa(110);
  },
  // Nube: un'ampolla a testa, e uno sbuffo di spore che resta attorno a ognuno
  async nube({ G, chi, bersagli, tinte }) {
    await G.attacca(chi);
    Effetti.fai('soffio');
    const da = bocca(chi), ms = 200;
    G.metti('davanti', ms, (g, k) => { for (const b of bersagli) { const x = tra(da.x, b.petto.x, k), y = tra(da.y, b.petto.y, k) - Math.sin(k * Math.PI) * 44; Forme.disco(g, x, y, 5, tinte[2]); Forme.disco(g, x, y, 3, tinte[0]); } });
    await G.pausa(ms);
    for (const b of bersagli) {
      const sbuffi = Array.from({ length: 8 }, () => [caso(-24, 24), caso(-28, 8), caso(8, 15)]);
      G.metti('davanti', 520, (g, k) => { const q = frena(Math.min(1, k / 0.3)) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1); for (const [c, meno] of [[tinte[0], 0], [tinte[1], 4]]) for (const [dx, dy, r] of sbuffi) Forme.disco(g, b.petto.x + dx, b.petto.y + dy - k * 10, (r - meno) * q, c, 0.8); });
      G.pulviscolo(b.x, b.y, { colori: tinte, quanti: 8, dura: 640 });
    }
    await G.pausa(140);
  },
  // Raccolto: le spore si staccano dal nemico tutte insieme e tornano a lei
  async raccolto({ G, S, chi, b, tinte }) {
    await G.attacca(chi);
    const p = { ...b.petto }, a = bocca(chi), grani = Array.from({ length: 16 }, () => [caso(-24, 24), caso(-26, 18), caso(0, 0.35)]);
    Effetti.fai('evoca');
    G.metti('davanti', 180, (g, k) => Forme.anello(g, p.x, p.y, 48 * (1 - k), 4, tinte[1]));
    await G.pausa(180);
    Effetti.fai('esplode');
    S.scossa(5);
    G.bagliore(p.x, p.y, 46, tinte, { dura: 280, punte: 8 });
    schizzi(G, chi, b, tinte, true);
    G.metti('davanti', 480, (g, k) => { for (const [dx, dy, d] of grani) { const q = spinge(Math.max(0, Math.min(1, (k - d) / 0.65))); if (q < 1) Forme.disco(g, tra(p.x + dx, a.x, q), tra(p.y + dy, a.y, q), 3, tinte[1]); } });
    await G.fermo(50);
  },
});
