/* COREOGRAFIE: la scena di ogni ulti e di ogni mossa, montata con i pezzi di regia.js.
   FONDALI: che cosa si vede al posto della stanza durante una ulti. ULTI e MOSSE: una funzione per id di DATI. Chi non ce l'ha usa la scena comune:
   quella di stanza.js per le mosse, "comune" per le ulti, con luce e segno presi da ASPETTO.mosse. Una mossa nuova quindi funziona anche senza una voce qui.
   Ogni funzione riceve { G: la regia, S: la stanza, chi, tutti: chi la lancia, uno o due, b: il primo bersaglio, bersagli, m: la voce di ASPETTO.mosse }
   e finisce nell'istante in cui il colpo arriva: i numeri dei danni partono da lì. */
const C = ASPETTO.regia.colori;
const medio = lista => lista.reduce((t, v) => t + v, 0) / lista.length;
const centro = chi => ({ x: medio(chi.map(a => a.x)), y: medio(chi.map(a => a.petto.y)), terra: medio(chi.map(a => a.casa.y)) });

// Righe che corrono sullo sfondo: sempre le stesse per tutta la scena
const correnti = quante => Array.from({ length: quante }, () => ({ u: Math.random(), v: Math.random(), l: caso(0.1, 0.42), s: caso(0.5, 1.7), h: Math.round(caso(1, 5)) }));
const scorre = (g, ms, v, righe, colori, verso = -1, fino = v.y + v.a) => righe.forEach((r, i) => {
  const l = r.l * v.l, x = v.x - l + (((r.u + verso * r.s * ms / 900) % 1 + 1) % 1) * (v.l + l), y = v.y + r.v * v.a;
  if (y + r.h > fino) return;
  g.fillStyle(colori[i % colori.length]); g.fillRect(Math.round(x), Math.round(y), Math.round(l), r.h);
});
const riempi = (g, v, colore) => { g.fillStyle(colore); g.fillRect(v.x, v.y, v.l, v.a); };
const suolo = (g, v, y, colore, riga) => { g.fillStyle(colore); g.fillRect(v.x, Math.round(y), v.l, Math.round(v.sotto - y)); g.fillStyle(riga); g.fillRect(v.x, Math.round(y), v.l, 2); };

const FONDALI = {
  // Metà di John e metà di Jane, divise di traverso
  incrocio(G) {
    const righe = correnti(34), y = G.orizzonte;
    return (g, ms, v) => {
      riempi(g, v, 0x451424);
      Forme.poli(g, [[v.cx + 90, v.y], [v.destra, v.y], [v.destra, v.sotto], [v.cx - 90, v.sotto]], 0x14264e);
      const taglio = q => tra(v.cx + 90, v.cx - 90, (q - v.y) / v.a);
      righe.forEach((r, i) => {
        const Y = Math.round(v.y + r.v * v.a), m = taglio(Y), l = r.l * v.l * 0.6, k = ((r.u + r.s * ms / 800) % 1), rosso = i % 2;
        const x = rosso ? tra(v.x - l, m, k) : tra(v.destra, m - l, k), a = rosso ? x : Math.max(x, m), b = rosso ? Math.min(x + l, m) : x + l;
        if (b > a) { g.fillStyle(rosso ? [0x6e1e30, 0x5a1a2a][i % 4 >> 1] : [0x20407c, 0x1a3364][i % 4 >> 1]); g.fillRect(Math.round(a), Y, Math.round(b - a), r.h); }
      });
      const m = taglio(y);
      g.fillStyle(0x2c0c18); g.fillRect(v.x, y, Math.round(m - v.x), v.sotto - y); g.fillStyle(0x0c1732); g.fillRect(Math.round(m), y, Math.round(v.destra - m), v.sotto - y);
      Forme.poli(g, [[taglio(y), y], [taglio(v.sotto), v.sotto], [m, v.sotto]], 0x0c1732);
      g.fillStyle(0xd8573c); g.fillRect(v.x, y, Math.round(m - v.x), 2); g.fillStyle(0x5fa8f0); g.fillRect(Math.round(m), y, Math.round(v.destra - m), 2);
    };
  },
  vento(G, [base, chiaro, medio, terra, riga], verso = -1) {
    const righe = correnti(46), y = G.orizzonte;
    return (g, ms, v) => { riempi(g, v, base); scorre(g, ms, v, righe, [medio, chiaro, medio], verso, y); suolo(g, v, y, terra, riga); };
  },
  raggi(G, [base, chiaro, terra, riga], x, su = 60, quanti = 14) {
    const y = G.orizzonte;
    return (g, ms, v) => { riempi(g, v, base); Forme.raggi(g, x, y - su, quanti, ms / 2600, v.l + v.a, chiaro); suolo(g, v, y, terra, riga); };
  },
  // Un orologio grande quanto la stanza. stato.ora: dove sono le lancette, in giri
  orologio(G, stato) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      const R = Math.min(v.l * 0.42, v.a * 0.62), cx = v.cx, cy = v.y + v.a * 0.46, fermo = stato.fermo;
      riempi(g, v, fermo ? 0x3a2c12 : 0x1c1a3a);
      if (fermo) Forme.raggi(g, cx, cy, 16, ms / 2400, v.l + v.a, 0x54401a);
      suolo(g, v, y, fermo ? 0x261c0c : 0x121028, fermo ? 0xffd45a : 0x6a62b8);
      Forme.disco(g, cx, cy, R + 7, fermo ? 0xffd45a : 0x6a62b8); Forme.disco(g, cx, cy, R + 2, fermo ? 0x4c3a18 : 0x26234c);
      for (let k = 0; k < 12; k++) {
        const a = k * giro / 12, l = k % 3 ? 8 : 18, s = k % 3 ? 2 : 4, c = Math.cos(a), d = Math.sin(a);
        Forme.poli(g, [[cx + c * (R - 5) - d * s, cy + d * (R - 5) + c * s], [cx + c * (R - 5) + d * s, cy + d * (R - 5) - c * s], [cx + c * (R - 5 - l) + d * s, cy + d * (R - 5 - l) - c * s], [cx + c * (R - 5 - l) - d * s, cy + d * (R - 5 - l) + c * s]], fermo ? 0xffe9a0 : 0x8f88d8);
      }
      const lancetta = (giri, l, s, colore) => { const a = giri * giro - Math.PI / 2, c = Math.cos(a), d = Math.sin(a); Forme.poli(g, [[cx - c * 14 - d * s, cy - d * 14 + c * s], [cx + c * l, cy + d * l], [cx - c * 14 + d * s, cy - d * 14 - c * s]], colore); };
      lancetta(stato.ora / 12, R * 0.55, 9, fermo ? 0xffd45a : 0xb8b2f0); lancetta(stato.ora, R * 0.86, 6, 0xffffff);
      Forme.disco(g, cx, cy, 8, fermo ? 0xffd45a : 0xb8b2f0);
    };
  },
  // Il sole che sorge. stato.su: da 0 a 1
  alba(G, stato, x) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      const k = stato.su, fase = k < 0.3 ? 0 : k < 0.75 ? 1 : 2, cy = Math.round(tra(y + 70, y - 62, k)), R = 58;
      riempi(g, v, [0x1f2352, 0x7c3a5a, 0xe8894a][fase]);
      Forme.raggi(g, x, cy, 16, ms / 3000, v.l + v.a, [0x272c62, 0x9a4a5c, 0xf5a85a][fase]);
      Forme.disco(g, x, cy, R + 26, [0x3a3470, 0xc4624e, 0xffc46a][fase]);
      Forme.disco(g, x, cy, R + 11, [0x5c4478, 0xe88a4c, 0xffe08a][fase]);
      Forme.disco(g, x, cy, R, [0xc4624e, 0xffc46a, 0xfffbe6][fase]);
      suolo(g, v, y, [0x14163a, 0x46203c, 0x8c4632][fase], [0x5c4478, 0xffb46a, 0xfff2c0][fase]);
    };
  },
  // La sala buia, con un cono di luce su chi sta per colpire
  riflettore(G, [base, cono, terra, riga], x, y) {
    const o = G.orizzonte;
    return (g, ms, v) => {
      riempi(g, v, base); suolo(g, v, o, terra, riga);
      Forme.poli(g, [[x - 16, v.y], [x + 16, v.y], [x + 74, y], [x - 74, y]], cono); Forme.disco(g, x, y, 74, cono, 0.24);
    };
  },
  fuoco(G) {
    const y = G.orizzonte, semi = Array.from({ length: 26 }, () => [Math.random(), Math.random()]);
    return (g, ms, v) => {
      riempi(g, v, 0x2c0a14);
      semi.forEach(([u, s], i) => Forme.fiamma(g, v.x + (i + 0.5) / semi.length * v.l, y + 2, (58 + s * 62) * (0.9 + 0.1 * Math.sin(ms / 120 + u * 9)), v.l / semi.length * 2.1, ms, u * 6, [0x4c1018, 0x6e1a1c]));
      suolo(g, v, y, 0x1c060e, 0xe0562b);
    };
  },
  notte(G) { const y = G.orizzonte; return (g, ms, v) => { riempi(g, v, 0x0a0a12); suolo(g, v, y, 0x14141f, 0x34344a); }; },
};

/* ---------------------------------------------------------------------
   Le ulti. Prima di queste c'è già stata la presentazione, e il fondale è aperto
   --------------------------------------------------------------------- */
const ULTI = {
  /* Fuoco incrociato: il mirino si chiude, Jane salta e tende l'arco, John sparisce. I due colpi si incontrano sul bersaglio */
  fuocoIncrociato: {
    fondale: G => FONDALI.incrocio(G),
    async scena({ G, S, tutti: [lui, lei], b }) {
      const p = b.petto, lungo = G.vista.l;
      Effetti.fai('carica');
      G.mirino(b, [0xffd27a, 0xffffff], { dura: 560, da: 90, a: b.a.fianco + 6 });
      const pronto = G.corri(lui, lui.x - 26, lui.y + 4, 130, C.rosso);
      await G.salta(lei, lei.x + 10, lei.y, 74, 300, 0, 0.5);
      lei.anima('attacco');
      const da = { x: lei.x + 20, y: lei.y - 24 };
      G.metti('davanti', 230, (g, k) => { Forme.stella(g, da.x, da.y, 8 + k * 24, C.blu, k * 2); Forme.anello(g, da.x, da.y, 46 * (1 - k), 2, 0xffffff); });
      await pronto;
      lui.anima('attacco');
      G.bagliore(lui.x + 18, lui.y - 22, 22, C.rosso, { dura: 200 });
      await G.pausa(230);
      // Partono insieme
      Effetti.fai('freccia'); Effetti.fai('giro');
      G.taglio(da.x, da.y, p.x + (p.x - da.x) * 0.5, p.y + (p.y - da.y) * 0.5, 17, C.blu, { dura: 420 });
      const parte = { x: lui.x, y: lui.y };
      G.taglio(parte.x, p.y, b.x + 120, p.y, 15, C.rosso, { dura: 380 });
      await G.corri(lui, G.dentro(b.x + b.a.fianco + 44), b.y + 1, 120, C.rosso, 13);
      Effetti.fai('schianto');
      S.scossa(6);
      G.negativo(0xffffff, 0x14111c, 110);
      await G.fermo(110);
      // La croce, larga quanto la stanza
      S.scossa(11);
      G.sfregio(p.x, p.y, 34, lungo * 1.1, 34, C.rosso, { dura: 460 });
      G.sfregio(p.x, p.y, -34, lungo * 1.1, 34, C.blu, { dura: 460 });
      G.bagliore(p.x, p.y, 76, C.oro, { dura: 380, punte: 6 });
      G.onda(b.x, b.y, 170, [0xffffff, 0xffd27a], { dura: 460, spesso: 12 });
      G.sprizza(p.x, p.y, { quanti: 24, colori: C.rosso, forza: 300, verso: -30, apertura: 110, dura: 700, misura: 4, suolo: b.y });
      G.sprizza(p.x, p.y, { quanti: 24, colori: C.blu, forza: 300, verso: -150, apertura: 110, dura: 700, misura: 4, suolo: b.y });
      G.salta(lei, lei.casa.x, lei.casa.y, 74, 300, 0.5, 1);
      await G.pausa(110);
    },
  },
  /* Tempesta d'acciaio: Jane riempie il cielo di frecce, John passa attraverso tutti. Un attimo di silenzio, poi si aprono i tagli */
  tempesta: {
    fondale: G => FONDALI.vento(G, [0x1c2740, 0x4a6288, 0x2c3c5e, 0x111828, 0x9fc4e8]),
    async scena({ G, S, tutti: [lui, lei], bersagli }) {
      const m = centro(bersagli), l = Math.max(150, ...bersagli.map(b => Math.abs(b.x - m.x) * 2 + 130)), passaggi = Math.max(5, bersagli.length + 2), tagli = [];
      lei.anima('attacco');
      Effetti.fai('freccia');
      for (let i = 0; i < 3; i++) G.taglio(lei.x + 14, lei.y - 24, lei.x + 90 + i * 26, G.vista.y - 10, 5, C.blu, { dura: 220, dopo: i * 50 });
      G.bagliore(lui.x + 16, lui.y - 22, 20, C.acciaio);
      await G.pausa(220);
      // La pioggia: ogni freccia cade di traverso e resta piantata
      const frecce = Array.from({ length: 54 }, (_, i) => ({ x: m.x + caso(-0.5, 0.5) * l, y: m.terra + caso(-14, 16), dopo: i * 13 + caso(0, 30) })), cima = G.vista.y - 20;
      G.metti('davanti', 1150, (g, k, ms) => { for (const f of frecce) {
        const q = (ms - f.dopo) / 120;
        if (q <= 0) continue;
        const y = Math.min(f.y, tra(cima, f.y, q)), x = f.x - (f.y - y) * 0.45, giu = q >= 1;
        if (giu && ms > 960) continue;
        Forme.lama(g, x - (giu ? 8 : 32), y - (giu ? 17 : 70), x, y, giu ? 3 : 6, giu ? [0x7fc4ff, 0xffffff] : C.blu);
        if (giu && q < 2) Forme.anello(g, f.x, f.y, (q - 1) * 12, 2, 0xffffff, 0.34);
      } });
      Effetti.fai('giro');
      for (let i = 0; i < passaggi; i++) {
        const b = bersagli[i % bersagli.length], verso = i % 2 ? -1 : 1, x = G.dentro(b.x + verso * (b.a.fianco + 34)), y = b.casa.y + (i % 3 - 1) * 5, gradi = [18, -32, 44, -12, 62, -50][i % 6];
        lui.volta(verso < 0); lui.anima('attacco');
        const p = b.petto;
        G.taglio(lui.x, lui.y - 20, x, y - 20, 9, C.acciaio, { dura: 260 });
        await G.corri(lui, x, y, 74, C.rosso, 13);
        Effetti.fai('fendente');
        tagli.push([p.x, p.y, gradi]);
        G.sprizza(p.x, p.y, { quanti: 7, colori: C.acciaio, forza: 190, verso: verso > 0 ? -30 : -150, apertura: 70, dura: 380 });
        S.scossa(3);
      }
      lui.volta(false);
      const fine = G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 26);
      await G.corri(lui, fine, m.terra + 2, 80, C.rosso, 13);
      // Silenzio: restano solo le righe sottili dei tagli
      const v = G.vista;
      G.metti('davanti', 230, g => { for (const [x, y, a] of tagli) { const r = a * Math.PI / 180; Forme.lama(g, x - Math.cos(r) * 80, y - Math.sin(r) * 80, x + Math.cos(r) * 80, y + Math.sin(r) * 80, 2, [0xffffff]); } });
      await G.pausa(230);
      Effetti.fai('schianto');
      G.negativo(0xdcecff, 0x1c2740, 100);
      S.scossa(11);
      for (const [x, y, a] of tagli) G.sfregio(x, y, a, 380, 26, C.acciaio, { dura: 460 });
      G.taglio(v.x, m.y + 22, v.destra, m.y - 22, 16, C.acciaio, { dura: 420 });
      for (const b of bersagli) { G.bagliore(b.petto.x, b.petto.y, 44, C.acciaio, { dura: 320 }); G.onda(b.x, b.y, 90, [0xffffff, 0x9fd8ff], { dura: 420, spesso: 8 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 16, colori: C.acciaio, forza: 280, dura: 640, misura: 4, suolo: b.y }); G.mirino(b, [0xff7a5c, 0xffffff], { dura: 620, da: 60, a: b.a.fianco }); }
      await G.fermo(70);
    },
  },
  /* Schiena contro schiena: si trovano in mezzo alla squadra, si voltano le spalle, e le lame attorno a loro si chiudono in una cupola */
  schiena: {
    fondale: (G, { tutti }) => FONDALI.raggi(G, [0x16284c, 0x20396a, 0x0e1a34, 0x7fc4ff], medio(tutti.map(a => a.x)), 26),
    async scena({ G, S, tutti: [lui, lei], bersagli }) {
      const x = Math.round((lui.x + lei.x) / 2), y = Math.max(lui.y, lei.y);
      Effetti.fai('giro');
      await Promise.all([G.corri(lui, x + 13, y, 190, C.rosso, 20), G.corri(lei, x - 13, y, 190, C.blu, 20)]);
      G.volta(lei, true);
      S.scossa(3);
      G.onda(x, y, 70, [0xffffff], { dura: 260, spesso: 5 });
      lui.anima('attacco'); lei.anima('attacco');
      // Otto lame girano, si allargano fino a contenere tutti e si fermano con la punta in su
      const lx = Math.max(76, ...bersagli.map(b => Math.abs(b.x - x) + 34)), cy = y - 20;
      Effetti.fai('scudo');
      await G.metti('davanti', 560, (g, k) => {
        const r = tra(24, lx, frena(k)), ruota = (1 - (1 - k) ** 2) * 1.5 * giro;
        for (let i = 0; i < 8; i++) {
          const a = ruota + i * giro / 8, X = x + Math.cos(a) * r, Y = cy + 16 + Math.sin(a) * r * 0.3, c = i % 2 ? C.rosso : C.blu, t = a + Math.PI / 2, piega = (1 - k) * 15;
          Forme.lama(g, X - Math.cos(t) * piega, Y + 14, X + Math.cos(t) * piega, Y - 24, 7, c);
        }
      });
      Effetti.fai('regge');
      S.scossa(6);
      const R = lx + 8, alta = 92;
      G.metti('davanti', 620, (g, k) => {
        const n = 9, su = Math.min(1, k / 0.16), via = k > 0.7 ? (k - 0.7) / 0.3 : 0, orlo = Math.max(1, Math.round(6 * (1 - via)));
        Forme.nastro(g, k < 0.12 ? 0xffffff : 0x7fc4ff, 30, q => [x - Math.cos(q * Math.PI) * R, y + 4 - Math.sin(q * Math.PI) * alta * su], q => [x - Math.cos(q * Math.PI) * (R - orlo), y + 4 - Math.sin(q * Math.PI) * (alta - orlo) * su]);
        for (let i = 1; i < n; i++) { const q = i / n * Math.PI, X = x - Math.cos(q) * (R - 3), Y = y + 4 - Math.sin(q) * (alta - 3) * su; if (via < i / n) Forme.stella(g, X, Y, 9, i % 2 ? C.blu : C.rosso); }
        Forme.anello(g, x, y + 4, R, orlo - 1, 0xffffff, 0.2);
      });
      for (const b of bersagli) { G.bagliore(b.petto.x, b.petto.y, 24, C.blu, { dura: 260 }); G.pulviscolo(b.x, b.y, { colori: C.blu, quanti: 8, dura: 620 }); }
      G.sprizza(x, y - alta, { quanti: 20, colori: [...C.blu, ...C.rosso], forza: 170, dura: 600 });
      await G.fermo(60);
      await G.pausa(330);
    },
  },
  /* Ora o mai più: le lancette corrono all'indietro, si fermano di colpo, e nel tempo fermo si muovono solo loro due */
  adesso: {
    fondale: (G, scena) => FONDALI.orologio(G, scena.orologio = { ora: 3, fermo: false }),
    async scena({ G, S, tutti: [lui, lei], orologio }) {
      Effetti.fai('carica');
      let scatto = 0;
      await G.metti('davanti', 560, (_, k) => { orologio.ora = 3 - 3 * frena(k); const q = Math.floor(k * 9); if (q !== scatto) { scatto = q; Effetti.fai('ritardo'); } });
      orologio.ora = 0; orologio.fermo = true;
      Effetti.fai('regge'); Effetti.fai('schianto');
      S.scossa(8);
      const altri = [...S.attori.values()].filter(a => a !== lui && a !== lei && a.vivo);
      for (const a of altri) a.sprite.setTint(0x6a5a34).setTintMode(Phaser.TintModes.FILL);
      const v = G.vista;
      G.onda(v.cx, v.cy, v.l * 0.7, [0xffffff, 0xffd45a], { dura: 420, spesso: 14, schiaccia: 1 });
      await G.fermo(90);
      for (const [a, c, x] of [[lui, C.rosso, 34], [lei, C.blu, 34]]) { G.corri(a, a.x + x, a.y, 170, c, 20); G.onda(a.x + x, a.y, 60, [0xffffff, c[0]], { dura: 380, dopo: 170 }); G.sprizza(a.x + x, a.y, { quanti: 14, colori: [...c, 0xffd45a], forza: 190, peso: -60, dura: 620, sparsi: 14, dopo: 170 }); }
      Effetti.fai('anticipo');
      await G.pausa(180);
      lui.anima('attacco'); lei.anima('attacco');
      // Le frecce in avanti, sopra a tutti e due
      for (const [a, c] of [[lui, C.rosso], [lei, C.blu]]) G.metti('davanti', 480, (g, k) => { for (let i = 0; i < 3; i++) { const q = Math.min(1, Math.max(0, k * 3 - i * 0.35)), X = a.x - 20 + i * 13, Y = a.y - 62; if (q > 0) Forme.poli(g, [[X, Y - 9 * q], [X + 11, Y], [X, Y + 9 * q], [X + 4, Y]], k * 6 % 1 > 0.5 ? 0xffffff : c[1]); } });
      await G.pausa(330);
      for (const a of altri) if (a.sprite.active) a.tingi();
    },
  },
  /* Alba: Clara alza il bastone e il sole sorge dietro a tutti. Una colonna di luce per ognuno, e chi era a terra si rialza lì dentro */
  alba: {
    fondale: (G, scena) => FONDALI.alba(G, scena.sole = { su: 0 }, medio(scena.bersagli.map(b => b.x))),
    async scena({ G, S, chi, bersagli, sole }) {
      Effetti.fai('evoca');
      chi.anima('attacco');
      G.bagliore(chi.x + 22, chi.y - 32, 30, C.oro, { dura: 520, punte: 6 });
      G.pulviscolo(chi.x, chi.y, { colori: C.oro, quanti: 12, dura: 700 });
      await G.metti('davanti', 560, (_, k) => { sole.su = 1 - (1 - k) ** 2; });
      sole.su = 1;
      Effetti.fai('sblocca'); Effetti.fai('luce');
      S.scossa(4);
      const v = G.vista, x = medio(bersagli.map(b => b.x));
      G.onda(x, G.orizzonte - 62, v.l * 0.6, [0xffffff, 0xffe08a], { dura: 560, spesso: 12, schiaccia: 1, strato: 'terra' });
      bersagli.forEach((b, i) => {
        G.colonna(b.x, b.casa.y + 2, 46, [0xffc46a, 0xffe9a0, 0xffffff], { dura: 760, dopo: i * 60 });
        G.pulviscolo(b.x, b.casa.y, { colori: [0xffffff, 0xffe08a, 0x8fe08a], quanti: 14, alto: 70, dura: 1000, segno: i % 2 ? 'croce' : 'punto' });
      });
      // Piume di luce che scendono su tutta la stanza
      const piume = Array.from({ length: 26 }, () => ({ x: caso(v.x, v.destra), da: caso(-0.3, 0.5), f: caso(0, 6), m: caso(2, 5) }));
      G.metti('davanti', 1300, (g, k, ms) => { for (const p of piume) { const q = k * 1.3 - p.da * 0.8; if (q > 0 && q < 1) Forme.stella(g, p.x + Math.sin(ms / 260 + p.f) * 12, tra(v.y, v.sotto, q), q > 0.85 ? 2 : p.m, [0xffe08a, 0xffffff]); } });
      await G.pausa(420);
    },
  },
  /* Frana: Rocco salta fuori dallo schermo, la sua ombra si allarga, e cade in mezzo ai nemici. La terra si spacca sotto a tutti */
  frana: {
    fondale: G => FONDALI.vento(G, [0x2a2430, 0x5a4e58, 0x3e3642, 0x1a161e, 0xb8a084], 0),
    async scena({ G, S, chi, bersagli }) {
      const m = centro(bersagli), x = m.x - (bersagli.length > 1 ? 0 : bersagli[0].a.fianco + 24), y = m.terra + 4, alto = chi.y - G.vista.y + 90;
      chi.anima('attacco');
      G.polvere(chi.x, chi.y, 40, C.polvere);
      Effetti.fai('posa');
      S.scossa(4);
      await G.salta(chi, tra(chi.x, x, 0.5), tra(chi.y, y, 0.5), alto, 260, 0, 0.5);
      // Sta in aria: si vede solo dove cadrà
      Effetti.fai('carica');
      await G.metti('terra', 340, (g, k) => { Forme.disco(g, x, y, 10 + 62 * k, 0x0c0a10, 0.3); Forme.anello(g, x, y, 96 - 34 * k, 3, k * 9 % 1 > 0.5 ? 0xffffff : 0xffb45a, 0.3); });
      chi.sprite.setPosition(tra(chi.x, x, 1), y - alto); chi.quota = alto;
      chi.anima('attacco');
      G.taglio(x, G.vista.y, x, y, 34, C.roccia, { dura: 220 });
      await G.salta(chi, x, y, alto, 110, 0.5, 1);
      chi.quota = 0;
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffe9c4, 0x2a2430, 100);
      S.scossa(14);
      G.crepe(x, y + 2, G.vista.l * 0.55, { quante: 9, dura: 1300, colori: [0x0c0a10, 0xffb45a] });
      G.onda(x, y, 230, [0xffffff, 0xc4b49a], { dura: 560, spesso: 16 });
      await G.fermo(110);
      for (const [i, b] of bersagli.entries()) {
        G.punte(b.x, b.y, { quante: 7, largo: b.a.fianco * 3, alte: 74, dura: 760, colori: C.roccia, dopo: i * 50 });
        G.polvere(b.x, b.y, 46, C.polvere, { dura: 700 });
        G.sprizza(b.x, b.y, { quanti: 18, colori: C.roccia, forza: 330, peso: 620, verso: -90, apertura: 90, dura: 900, misura: 6, suolo: b.y + 4, sparsi: 18, dopo: i * 50 });
      }
      G.sprizza(x, y, { quanti: 24, colori: [...C.roccia, ...C.polvere], forza: 380, peso: 620, verso: -90, apertura: 140, dura: 1000, misura: 7, suolo: y + 8 });
      await G.pausa(120);
    },
  },
  /* Tocca a me: un riflettore su Livia, quattro colpi nel vuoto, e quattro lame che restano sospese sopra di lei: una per ogni volta che entrerà */
  toccaAMe: {
    fondale: (G, { chi }) => FONDALI.riflettore(G, [0x1e1238, 0x4a2e78, 0x120a24, 0xb09aff], chi.x, chi.y),
    async scena({ G, S, chi }) {
      const p = chi.petto, quante = D.ulti.toccaAMe.raffica, posto = i => { const a = (-150 + 120 * (quante > 1 ? i / (quante - 1) : 0.5)) * Math.PI / 180; return [chi.x + Math.cos(a) * 58, p.y + Math.sin(a) * 58, a]; };
      const lame = { n: 0, via: 0 };
      G.metti('davanti', 1300, (g, k, ms) => {
        for (let i = 0; i < lame.n; i++) {
          const [x, y, a] = posto(i), c = Math.cos(a), d = Math.sin(a), dentro = lame.via, su = Math.round(Math.sin(ms / 120 + i) * 2);
          Forme.lama(g, tra(x - c * 16, chi.x, dentro), tra(y - d * 16 + su, p.y, dentro), tra(x + c * 26, chi.x + c * 30, dentro), tra(y + d * 26 + su, p.y + d * 30, dentro), 10, C.viola);
        }
      });
      for (let i = 0; i < quante; i++) {
        chi.anima('attacco');
        chi.volta(i % 2 === 1);
        const dx = i % 2 ? -1 : 1;
        G.falce(chi.x + dx * 8, p.y, 46, 30 - i * 3, dx > 0 ? -1.9 : -1.24, dx > 0 ? 1.4 : -4.5, 16, C.viola, { dura: 200 });
        G.sprizza(chi.x + dx * 40, p.y, { quanti: 5, colori: C.viola, forza: 150, verso: dx > 0 ? 0 : 180, apertura: 60, dura: 300 });
        Effetti.fai('fendente');
        await G.pausa(85);
        lame.n = i + 1;
        const [x, y] = posto(i);
        G.bagliore(x, y, 20, C.viola, { dura: 180 });
        Effetti.fai('parato');
        S.scossa(2);
        await G.pausa(40);
      }
      chi.volta(false);
      await G.pausa(170);
      Effetti.fai('schianto');
      await G.metti('davanti', 110, (_, k) => { lame.via = spinge(k); });
      lame.n = 0;
      G.negativo(0xb09aff, 0x1e1238, 80);
      S.scossa(8);
      G.bagliore(chi.x, p.y, 80, C.viola, { dura: 380, punte: 8 });
      G.onda(chi.x, chi.y, 130, [0xffffff, 0xb09aff], { dura: 460, spesso: 11 });
      G.sprizza(chi.x, p.y, { quanti: 26, colori: C.viola, forza: 260, dura: 640, misura: 4, suolo: chi.y });
      await G.fermo(80);
      await G.pausa(160);
    },
  },
  /* Divampa: Brando batte la pala a terra e un muro di fuoco attraversa la stanza, da lui fino all'ultimo nemico */
  divampa: {
    fondale: G => FONDALI.fuoco(G),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, y = Math.max(...bersagli.map(b => b.y)) + 5, primo = Math.min(...bersagli.map(b => b.x - b.a.fianco)), lontano = primo < chi.x + 30, passo = 13;
      const da = lontano ? Math.max(v.x, primo - 60) : chi.x + 26, colonne = Math.ceil((v.destra - da) / passo);
      Effetti.fai('carica');
      G.pulviscolo(chi.x, chi.y, { colori: C.fuoco, quanti: 16, largo: 34, alto: 60, dura: 420 });
      G.metti('davanti', 340, (g, k) => Forme.anello(g, chi.x + 8, chi.y - 14, 70 * (1 - k), 4, 0xff8a2c));
      await G.pausa(260);
      await G.attacca(chi);
      S.scossa(7);
      G.bagliore(chi.x + 24, chi.y - 4, 40, C.fuoco, { dura: 240, punte: 6 });
      if (lontano) G.taglio(chi.x, chi.y - 16, da, y - 10, 22, C.fuoco, { dura: 260 });   // sul telefono in piedi i nemici stanno sopra: il fuoco comincia da loro
      Effetti.fai('fiamma'); Effetti.fai('esplode');
      // Ogni colonna si alza quando il fronte la raggiunge, resta bassa e poi si rialza tutta insieme
      const corre = 380, dura = 1250, picchi = Array.from({ length: colonne }, () => caso(0.7, 1.15));
      G.metti('davanti', dura, (g, k, ms) => {
        const fronte = ms / corre * colonne, scoppio = ms > corre + 70;
        for (let i = 0; i < Math.min(colonne, fronte); i++) {
          const eta = ms - i / colonne * corre, cresta = Math.max(0, 1 - eta / 170), alto = scoppio ? 118 * Math.max(0, 1 - (ms - corre - 70) / 620) + 16 : 34 + 74 * cresta;
          if (ms > dura - 240 && i % 3 === Math.floor(ms / 60) % 3) continue;
          Forme.fiamma(g, da + i * passo, y, alto * picchi[i] * Math.min(1, eta / 60), passo * 2.3, ms, i * 1.7, C.fuoco);
        }
      });
      for (const b of bersagli) G.vale(S.pausa((b.x - da) / (v.destra - da) * corre)).then(() => { b.colpito(); G.sprizza(b.x, b.petto.y, { quanti: 10, colori: C.fuoco, forza: 200, peso: -80, dura: 700 }); });
      await G.pausa(corre + 70);
      Effetti.fai('schianto');
      G.negativo(0xff8a2c, 0x2c0a14, 90);
      S.scossa(12);
      G.sprizza(medio(bersagli.map(b => b.x)), y - 20, { quanti: 60, colori: C.fuoco, forza: 240, peso: -120, verso: -90, apertura: 120, dura: 1200, misura: 4, sparsi: 130 });
      await G.fermo(80);
      await G.pausa(90);
    },
  },
  /* Il conto: Elio sparisce. Righe sottili attraversano il buio, una moneta cade, e solo allora i tagli si aprono */
  ilConto: {
    fondale: G => FONDALI.notte(G),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, m = centro(bersagli), fine = G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 34);
      const gradi = [-24, 12, -58, 38, -8, 64, -36], tagli = gradi.map((a, i) => { const b = bersagli[i % bersagli.length], r = a * Math.PI / 180, l = v.l * 0.6; return [b.petto.x - Math.cos(r) * l, b.petto.y - Math.sin(r) * l, b.petto.x + Math.cos(r) * l, b.petto.y + Math.sin(r) * l]; });
      const sagome = [...S.attori.values()].filter(a => a !== chi && a.vivo);
      Effetti.fai('attento');
      G.bagliore(chi.x + 14, chi.petto.y, 34, C.ghiaccio, { dura: 260 });
      await G.pausa(240);
      // Sparisce
      for (const a of sagome) a.sprite.setTint(0x3a3a52).setTintMode(Phaser.TintModes.FILL);
      G.sagoma(chi, [0x8ab0f0, 0x34507f, 0x1a2946], 300);
      G.polvere(chi.x, chi.y, 24, [0x1a2946, 0x34507f], { dura: 320, quanti: 6 });
      chi.sprite.setAlpha(0); chi.ombra.setAlpha(0);
      Effetti.fai('soffio');
      const fatti = { n: 0, aperti: 0 };
      G.metti('davanti', 1150, g => { if (!fatti.aperti) for (let i = 0; i < fatti.n; i++) Forme.lama(g, ...tagli[i], 3, [0xe8f0ff]); });
      for (let i = 0; i < tagli.length; i++) {
        G.taglio(...(i % 2 ? [tagli[i][2], tagli[i][3], tagli[i][0], tagli[i][1]] : tagli[i]), 7, C.ghiaccio, { dura: 130 });
        Effetti.fai('fendente');
        await G.pausa(Math.max(34, 90 - i * 12));
        fatti.n = i + 1;
      }
      // Ricompare dietro a tutti, di spalle, e la moneta tocca terra
      chi.sprite.setPosition(fine, m.terra + 2).setAlpha(1); chi.ombra.setAlpha(1);
      chi.anima('fermo');
      const X = fine + 16;
      await G.metti('davanti', 360, (g, k) => { const y = chi.y - Math.abs(4 * 58 * k * (1 - k)) - 6 * (1 - k), l = Math.abs(Math.round(Math.cos(k * 22) * 4)) + 1; g.fillStyle(0xe8902c); g.fillRect(X - l, Math.round(y) - 4, l * 2, 8); g.fillStyle(0xffe08a); g.fillRect(X - l + 1, Math.round(y) - 3, Math.max(1, l * 2 - 2), 6); });
      Effetti.fai('compra');
      G.onda(X, chi.y, 22, [0xffe08a], { dura: 200, spesso: 3 });
      await G.pausa(90);
      fatti.aperti = 1;
      Effetti.fai('schianto'); Effetti.fai('critico');
      for (const a of sagome) if (a.sprite.active) a.tingi();
      G.negativo(0xc01828, 0x0a0a12, 130);
      S.scossa(14);
      for (const [i, t] of tagli.entries()) G.taglio(...t, i % 3 ? 16 : 30, C.sangue, { dura: 460 });
      for (const b of bersagli) { G.bagliore(b.petto.x, b.petto.y, 56, C.sangue, { dura: 360, punte: 6 }); G.onda(b.x, b.y, 100, [0xffffff, 0xe03a3c], { dura: 460, spesso: 9 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 20, colori: [0xe8902c, 0xffd45a, 0xffe08a], forza: 300, peso: 560, dura: 900, misura: 4, suolo: b.y + 3 }); }
      await G.fermo(120);
      await G.pausa(60);
    },
  },
  // Qualunque ulti senza una scena sua
  comune: {
    fondale: (G, { tutti, m }) => FONDALI.vento(G, ASPETTO.regia.venti[m.luce] || ASPETTO.regia.venti.calda),
    async scena({ G, S, tutti, bersagli, m }) {
      await Promise.all(tutti.map(a => G.attacca(a)));
      const { scossa = 0, segno = 'onda', luce } = m, colori = C[{ rossa: 'rosso', fredda: 'blu', verde: 'verde', incanto: 'viola' }[luce]] || C.oro;
      Effetti.fai(scossa ? 'schianto' : 'luce');
      S.scossa(scossa);
      for (const b of bersagli) { S.effetto(segno, b.x, segno === 'onda' ? b.y : b.petto.y); G.bagliore(b.petto.x, b.petto.y, 44, colori, { dura: 340 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 14, colori, forza: 220, suolo: b.y }); }
      if (scossa) await G.fermo(70);
      await G.pausa(150);
    },
  },
};

const MOSSE = {};
