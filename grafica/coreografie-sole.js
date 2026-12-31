/* COREOGRAFIE DELLE ULTI IN SOLITARIA: quelle di John e di Jane quando l'altro è stato rapito. Stesse regole di coreografie.js: ogni scena finisce nell'istante in cui
   il colpo arriva, e tutto è a tinte piene. In ognuna, accanto a chi la lancia, c'è il posto vuoto: la sagoma di chi manca, solo il contorno e dentro il buio.
   Quello che farebbe chi manca è vuoto anche lui, un bordo senza niente dentro. Usa i pezzi di coreografie-alternative.js e coreografie-insieme.js. */
const BUIO = 0x0a0b14, VUOTO = { lui: [0xd8432c, BUIO], lei: [0x7fc4ff, BUIO] };
const idDi = (S, a) => [...S.attori].find(([, q]) => q === a)?.[0];
const fotogramma = (id, nome, n = 0) => ASPETTO.unita[id].animazioni[nome].da + n;
// Resta in una posa precisa finché non parte un'altra animazione
const inPosa = (a, id, nome, n) => { if (a.sprite.active) a.sprite.stop().setFrame(fotogramma(id, nome, n)); };
/* Chi manca, accanto a chi c'è: quattro copie colorate fanno il contorno e una scura sopra lo svuota. Non ha ombra.
   passi: a quanti pixel può stare: il primo dove non c'è già un compagno, o il più libero. posa cambia il disegno, via lo disfa in quadretti */
const assente = (G, S, chi, id, { passi = [-32], su = 4, nome = 'fermo', n = 0 } = {}) => {
  const altri = eroiIn(S).filter(q => q !== chi), libero = p => Math.min(28, ...altri.map(q => Math.hypot(q.x - G.dentro(chi.x + p), q.y - chi.y + su))), passo = passi.reduce((m, p) => (libero(p) > libero(m) ? p : m));
  const a = ASPETTO.unita[id], x = Math.round(G.dentro(chi.x + passo)), y = Math.round(chi.y - su), fondo = chi.sprite.depth - 0.4;
  const copia = (dx, dy, colore, sopra) => { const o = S.add.sprite(x + dx, y + dy, a.foglio, fotogramma(id, nome, n)).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto).setDepth(fondo + sopra).setTint(colore).setTintMode(Phaser.TintModes.FILL); G.copie.add(o); return o; };
  const copie = [...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => copia(dx, dy, VUOTO[id][0], 0)), copia(0, 0, BUIO, 0.1)];
  let qui = true;
  return {
    x, y, petto: { x, y: y - 20 },
    posa(nome, n) { if (qui) for (const o of copie) o.setFrame(fotogramma(id, nome, n)); },
    via(verso = -90) {
      if (!qui) return;
      qui = false;
      for (const o of copie) { G.copie.delete(o); o.destroy(); }
      for (const h of [8, 22, 36]) G.sprizza(x, y - h, { quanti: 9, colori: [VUOTO[id][0], VUOTO[id][0], BUIO], forza: 60, peso: -50, verso, apertura: 110, dura: 720, misura: 3, sparsi: 9 });
    },
  };
};
// Un battito: un cerchio che si stringe addosso a qualcuno, e il tonfo
const battito = (G, S, { x, y }, colore, r = 46) => { Effetti.fai('posa'); S.scossa(2); G.metti('davanti', 190, (g, k) => Forme.anello(g, x, y, tra(r, 12, frena(k)), 4 - 2 * k, colore)); };
// Una freccia per terra, piantata di punta e un po' storta. su: da 0 a 1, quanto se ne vede
const piantata = (g, x, y, h, storta, su, [asta, penne]) => {
  const l = h * su, X = x + storta * su;
  if (l < 3) return;
  Forme.poli(g, [[x - 1, y], [x + 1, y], [X + 1, y - l], [X - 1, y - l]], asta);
  for (const lato of [-1, 1]) Forme.poli(g, [[X, y - l + 9], [X + lato * 3, y - l + 6], [X + lato * 3, y - l - 3], [X, y - l]], penne);
};

Object.assign(FONDALI, {
  // Metà stanza corre ancora, l'altra metà è vuota e ferma. x: dove passa il taglio
  mezzaStanza(G, x) {
    const righe = correnti(40), ferme = correnti(9), y = G.orizzonte;
    return (g, ms, v) => {
      const taglio = q => tra(x + 34, x - 34, (q - v.y) / v.a), m = taglio(y);
      riempi(g, v, 0x3a121e);
      for (const [i, r] of righe.entries()) {
        const Y = Math.round(v.y + r.v * v.a), t = taglio(Y), l = r.l * v.l * 0.6, X = tra(v.destra, t - l, (r.u + r.s * ms / 900) % 1), a = Math.max(X, t);
        if (X + l > a && Y + r.h < y) { g.fillStyle([0x5e1c2a, 0x4c1724, 0x7a2834][i % 3]); g.fillRect(Math.round(a), Y, Math.round(X + l - a), r.h); }
      }
      Forme.poli(g, [[v.x, v.y], [taglio(v.y), v.y], [m, y], [v.x, y]], 0x11131f);
      g.fillStyle(0x1b1f30);
      for (const r of ferme) { const Y = Math.round(v.y + r.v * (y - v.y)), fine = Math.min(taglio(Y), v.x + (r.u + r.l) * (x - v.x)), da = v.x + r.u * (x - v.x) * 0.7; if (fine > da) g.fillRect(Math.round(da), Y, Math.round(fine - da), 2); }
      suolo(g, v, y, 0x220a12, 0xd8573c);
      Forme.poli(g, [[v.x, y], [m, y], [taglio(v.sotto), v.sotto], [v.x, v.sotto]], 0x0b0c15);
      g.fillStyle(0x3a4a70); g.fillRect(v.x, y, Math.round(m - v.x), 2);
    };
  },
  // Dopo la battaglia: un sole basso e rosso, e le armi di chi non c'è più. campo.su: da 0, quasi tramontato, a 1, quando si rialza con chi è a terra
  dopoLaBattaglia(G, campo, x) {
    const y = G.orizzonte, armi = Array.from({ length: 15 }, (_, i) => ({ u: (i + caso(0.15, 0.85)) / 15, h: caso(24, 54), s: caso(-10, 10), t: i % 3 }));
    return (g, ms, v) => {
      const su = campo.su, desto = su > 0.5, R = Math.min(78, v.a * 0.26), cy = Math.round(tra(y + R * 0.45, y - R * 0.5, su));
      riempi(g, v, desto ? 0x4a121c : 0x22101a);
      if (desto) Forme.raggi(g, x, cy, 14, ms / 3000, v.l + v.a, 0x5e1a22);
      Forme.disco(g, x, cy, R + 12, desto ? 0x9a2a2a : 0x3c1620); Forme.disco(g, x, cy, R, desto ? 0xf06a3c : 0x7a2430);
      for (const a of armi) {
        const X = v.x + a.u * v.l, p = (dx, h) => [X + dx + a.s * h / a.h, y + 3 - h];
        Forme.poli(g, [p(-2, 0), p(2, 0), p(2, a.h), p(-2, a.h)], 0x12080e);
        if (a.t === 0) Forme.poli(g, [p(-9, a.h * 0.72), p(9, a.h * 0.72), p(9, a.h * 0.72 + 4), p(-9, a.h * 0.72 + 4)], 0x12080e);                  // una spada
        else if (a.t === 1) Forme.poli(g, [p(-5, a.h - 2), p(5, a.h - 2), p(0, a.h + 12)], 0x12080e);                                              // una lancia
        else Forme.poli(g, [p(1, a.h), p(24, a.h - 4), p(15, a.h - 11), p(22, a.h - 20), p(1, a.h - 17)], 0x2c0e16);                                 // uno stendardo strappato
      }
      suolo(g, v, y, 0x160910, desto ? 0xf06a3c : 0x7a2430);
    };
  },
  // Una fila di stendardi, e uno manca: resta l'asta. x: dove. fila.vento: quando si muovono
  stendardi(G, fila, x) {
    const y = G.orizzonte, passo = 74;
    return (g, ms, v) => {
      riempi(g, v, 0x1c1a24);
      g.fillStyle(0x252230); g.fillRect(v.x, Math.round(y - 34), v.l, 36);
      const alta = Math.min(150, (y - v.y) * 0.6), cima = y - alta, primo = -Math.ceil((x - v.x) / passo), ultimo = Math.ceil((v.destra - x) / passo);
      for (let i = primo; i <= ultimo; i++) {
        const X = Math.round(x + i * passo), o = fila.vento ? Math.round(Math.sin(ms / 130 + i) * 4) : 0;
        g.fillStyle(0x0e0c14); g.fillRect(X - 2, Math.round(cima - 8), 4, Math.round(alta + 8)); g.fillRect(X - 20, Math.round(cima), 40, 3);
        if (!i) { Forme.poli(g, [[X - 17, cima + 3], [X - 9, cima + 3], [X - 11, cima + 15], [X - 15, cima + 10]], 0x3a4a70); Forme.poli(g, [[X + 12, cima + 3], [X + 17, cima + 3], [X + 15, cima + 11]], 0x3a4a70); continue; }
        const h = alta * 0.62;
        Forme.poli(g, [[X - 17, cima + 3], [X + 17, cima + 3], [X + 17 + o, cima + h], [X + o, cima + h - 13], [X - 17 + o, cima + h]], 0x5a1c26);
        Forme.poli(g, [[X - 11, cima + 3], [X - 5, cima + 3], [X - 5 + o, cima + h - 9], [X - 11 + o, cima + h - 5]], 0x7a2a30);
      }
      suolo(g, v, y, 0x121019, 0x8a5a4a);
    };
  },
  // Due finestre nella notte, una accesa e una no. casa.due: si accende anche l'altra
  finestre(G, casa) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      const l = Math.min(76, v.l * 0.15), h = Math.min(104, (y - v.y) * 0.4), su = y - (y - v.y) * 0.2 - h, scarto = l * 1.15;
      riempi(g, v, 0x0e1228);
      g.fillStyle(0x161c3a);
      for (let r = 0, Y = v.y; Y < y; Y += 18, r++) for (let X = v.x - (r % 2) * 26; X < v.destra; X += 52) g.fillRect(Math.round(X), Math.round(Y), 49, 15);     // i mattoni del muro
      for (const [i, c] of [v.cx - scarto, v.cx + scarto].entries()) {
        const accesa = i === 0 || casa.due, luce = i ? 0xff9a5c : 0xffc46a, x = Math.round(c - l / 2);
        g.fillStyle(0x07091a); g.fillRect(x - 7, Math.round(su - 7), Math.round(l + 14), Math.round(h + 14));
        g.fillStyle(accesa ? luce : 0x0b0e20); g.fillRect(x, Math.round(su), Math.round(l), Math.round(h));
        g.fillStyle(0x07091a); g.fillRect(Math.round(c - 2), Math.round(su), 4, Math.round(h)); g.fillRect(x, Math.round(su + h * 0.45), Math.round(l), 4);
        g.fillStyle(accesa ? luce : 0x2a3260); g.fillRect(x - 10, Math.round(su + h + 7), Math.round(l + 20), 4);
      }
      suolo(g, v, y, 0x090b1a, 0x4a68b0);
    };
  },
  // La pioggia fitta, dritta, su una terra piatta
  pioggia(G) {
    const y = G.orizzonte, gocce = Array.from({ length: 90 }, (_, i) => [Math.random(), Math.random(), caso(0.8, 1.5), i % 3]), pozze = Array.from({ length: 7 }, () => [Math.random(), Math.random(), caso(14, 34)]);
    return (g, ms, v) => {
      riempi(g, v, 0x182236);
      g.fillStyle(0x111828); g.fillRect(v.x, Math.round(y - 22), v.l, 24);
      for (const [u, w, s, i] of gocce) { g.fillStyle([0x2a3a58, 0x22304a, 0x3e5478][i]); g.fillRect(Math.round(v.x + u * v.l), Math.round(v.y + ((w + ms * s / 520) % 1) * (y - v.y - 22)), 2, 10 + i * 6); }
      suolo(g, v, y, 0x0c121f, 0x4a6a90);
      for (const [u, w, r] of pozze) Forme.disco(g, v.x + u * v.l, tra(y + 10, v.sotto - 8, w), r, 0x182236, 0.2);
    };
  },
  // La neve cade, finché quiete.ferma: allora resta a mezz'aria, e si vede solo un cerchio attorno a chi trattiene il fiato
  neveFerma(G, quiete, { x, y: suo }) {
    const y = G.orizzonte, fiocchi = Array.from({ length: 84 }, (_, i) => [Math.random(), Math.random(), caso(0.6, 1.4), 2 + i % 3, caso(0, 6)]);
    return (g, ms, v) => {
      if (!quiete.ferma) quiete.ms = ms;
      riempi(g, v, quiete.ferma ? 0x0b0e1c : 0x1c2844);
      suolo(g, v, y, quiete.ferma ? 0x070912 : 0x121a30, quiete.ferma ? 0x7fc4ff : 0x4a68b0);
      if (quiete.ferma) { Forme.disco(g, x, suo - 24, 96, 0x111730); Forme.disco(g, x, suo - 24, 68, 0x192248); }
      g.fillStyle(quiete.ferma ? 0xffffff : 0x9ab4dc);
      for (const [u, w, s, m, f] of fiocchi) g.fillRect(Math.round(v.x + u * v.l + Math.sin(quiete.ms / 300 + f) * 5), Math.round(v.y + ((w + quiete.ms * s / 2600) % 1) * v.a), m, m);
    };
  },
});

Object.assign(ULTI, {
  /* Il fianco vuoto: John si volta, e lei non c'è. Fa il suo giro tra i nemici; dal posto vuoto partono frecce vuote, che si fermano a un passo da loro.
     Allora torna indietro e colpisce lui anche lì, dove avrebbe colpito lei: i segni li lascia da solo */
  fiancoVuoto: {
    fondale: (G, { chi }) => FONDALI.mezzaStanza(G, chi.x - 14),
    async scena({ G, S, chi, bersagli }) {
      const fila = [...bersagli].sort((a, b) => a.x - b.x), passo = Math.min(92, 270 / fila.length), lei = assente(G, S, chi, 'lei', { passi: [-42, -32] }), casa = { x: chi.x, y: chi.y };
      const dove = b => ({ x: b.petto.x - 6, y: b.petto.y - 4 }), frecce = { k: 0, n: 0 };
      Effetti.fai('soffio');
      G.volta(chi, true);
      await G.pausa(290);
      G.volta(chi, false);
      G.bagliore(chi.x + 16, chi.petto.y, 22, C.rosso, { dura: 200 });
      for (const b of fila) {                 // la sua parte
        chi.anima('attacco');
        await G.corri(chi, G.dentro(b.x + b.a.fianco + 14), b.casa.y + 2, passo * 0.75, C.rosso, 14);
        Effetti.fai('fendente');
        b.colpito();
        G.sfregio(b.petto.x, b.petto.y, -32, 120, 13, C.rosso, { dura: 250 });
        S.scossa(3);
        await G.pausa(passo * 0.25);
      }
      // La parte di lei: solo il bordo delle frecce. Non toccano nessuno
      lei.posa('attacco', 2);
      Effetti.fai('soffio');
      G.metti('davanti', 1200, g => {
        for (const b of fila.slice(0, fila.length - frecce.n)) {
          const p = dove(b), da = { x: lei.x + 18, y: lei.y - 22 }, l = Math.hypot(p.x - da.x, p.y - da.y) || 1, ux = (p.x - da.x) / l, uy = (p.y - da.y) / l, fin = (l - b.a.fianco - 8) * frecce.k, X = da.x + ux * fin, Y = da.y + uy * fin, lunga = Math.min(74, fin);
          if (fin < 8) continue;
          Forme.lama(g, X - ux * lunga, Y - uy * lunga, X - ux * 6, Y - uy * 6, 9, VUOTO.lei);
          for (const [c, q] of [[VUOTO.lei[0], 0], [BUIO, 3]]) Forme.poli(g, [[X - ux * q * 1.6, Y - uy * q * 1.6], [X - ux * (17 - q) - uy * (8 - q), Y - uy * (17 - q) + ux * (8 - q)], [X - ux * (17 - q) + uy * (8 - q), Y - uy * (17 - q) - ux * (8 - q)]], c);   // la punta
          Forme.anello(g, b.petto.x, b.petto.y, b.a.fianco + 8, 2, VUOTO.lei[0]);
        }
      });
      await G.muovi(frecce, { k: 1 }, 130, 'Quad.easeOut');
      await G.pausa(160);                     // non succede niente
      chi.volta(true);
      for (const b of [...fila].reverse()) {
        chi.anima('attacco');
        await G.corri(chi, G.dentro(b.x - b.a.fianco - 14), b.casa.y + 2, passo * 0.75, C.rosso, 14);
        frecce.n++;
        Effetti.fai('colpoForte');
        b.colpito();
        G.sfregio(b.petto.x, b.petto.y, 32, 150, 17, C.sangue, { dura: 300 });
        G.sprizza(dove(b).x, dove(b).y, { quanti: 9, colori: [...C.rosso, VUOTO.lei[0]], forza: 210, dura: 440, suolo: b.casa.y });
        S.scossa(4);
        await G.pausa(passo * 0.25);
      }
      chi.volta(false);
      lei.via();
      G.corri(chi, casa.x, casa.y, 150, C.rosso, 26);
      for (const b of fila) G.mirino(b, [0xe03a3c, 0xffffff], { dura: 760, da: 78, a: b.a.fianco + 6 });
      await G.pausa(170);
      Effetti.fai('schianto');
      G.negativo(0xe03a3c, 0x11131f, 100);
      S.scossa(10);
      for (const b of fila) { G.sfregio(b.petto.x, b.petto.y, -38, 170, 18, C.rosso, { dura: 380 }); G.sfregio(b.petto.x, b.petto.y, 38, 170, 18, C.sangue, { dura: 380 }); G.onda(b.x, b.casa.y, 80, [0xffffff, 0xe03a3c], { dura: 400, spesso: 8 }); }
      await G.fermo(80);
      await G.pausa(60);
    },
  },
  /* Ancora in piedi: John è in ginocchio sulla spada, accanto a lui il posto vuoto. Due battiti, e si rialza da solo. Poi un colpo, uno: più vita ha perso, più è grande */
  ancoraInPiedi: {
    fondale: (G, scena) => FONDALI.dopoLaBattaglia(G, scena.campo = { su: 0 }, scena.b.x),
    async scena({ G, S, chi, b, campo }) {
      const v = G.vista, p = b.petto, u = S.partita?.vista.get(idDi(S, chi)), persa = u ? 1 - Math.max(0, Math.min(1, u.pv / u.pvMax)) : 0.6, grande = 0.45 + 0.55 * persa, lei = assente(G, S, chi, 'lei', { passi: [-30, -24] });
      inPosa(chi, 'lui', 'morte', 1);
      await G.pausa(170);
      for (let i = 0; i < 2; i++) { battito(G, S, { x: chi.x, y: chi.y - 16 }, 0xe03a3c, 54); await G.pausa(200); }
      // Si alza, e il sole con lui. Lei non c'era
      lei.via();
      inPosa(chi, 'lui', 'morte', 0);
      Effetti.fai('carica');
      G.crepe(chi.x, chi.y + 3, 90, { quante: 7, dura: 900, colori: [0x080308, 0xf06a3c] });
      G.pulviscolo(chi.x, chi.y, { colori: C.fuoco, quanti: Math.round(8 + 22 * persa), largo: 30, alto: 74, dura: 640 });
      await G.muovi(campo, { su: 1 }, 190, 'Quad.easeOut');
      campo.su = 1;
      chi.anima('fermo');
      Effetti.fai('regge');
      S.scossa(5);
      G.onda(chi.x, chi.y, 100, [0xffffff, 0xf06a3c], { dura: 400, spesso: 9 });
      await G.pausa(190);
      // Un colpo solo
      inPosa(chi, 'lui', 'attacco', 1);
      G.bagliore(chi.x - 18, chi.y - 34, 20 + 22 * grande, C.rosso, { dura: 260, punte: 6 });
      Effetti.fai('attento');
      await G.pausa(170);
      const di = { x: chi.x, y: chi.petto.y };
      chi.anima('attacco');
      Effetti.fai('giro');
      await G.corri(chi, G.dentro(b.x - b.a.fianco - 20), b.casa.y + 2, 120, C.rosso, 13);
      G.taglio(di.x, di.y, p.x, p.y, 10, C.rosso, { dura: 240 });
      await G.pausa(50);
      Effetti.fai('schianto'); Effetti.fai('critico');
      G.negativo(0xf06a3c, 0x160910, 130);
      S.scossa(Math.round(7 + 9 * persa));
      const R = 62 + 72 * grande;
      G.falce(p.x - 16, p.y, R * 1.1, R, -2.1, 1.15, 22 + 34 * grande, C.rosso, { dura: 420 });
      G.sfregio(p.x, p.y, 58, Math.min(v.l, v.a) * (0.7 + grande), 16 + 40 * grande, C.rosso, { dura: 480 });
      G.crepe(b.x, b.casa.y + 3, 90 + v.l * 0.3 * grande, { quante: 8, dura: 1000, colori: [0x080308, 0xf06a3c] });
      G.onda(b.x, b.casa.y, 90 + 130 * grande, [0xffffff, 0xff9a3c], { dura: 520, spesso: 7 + 9 * grande });
      G.sprizza(p.x, p.y, { quanti: Math.round(18 + 34 * persa), colori: [...C.rosso, ...C.fuoco], forza: 380, verso: -35, apertura: 100, dura: 900, misura: 5, suolo: b.casa.y + 4 });
      await G.fermo(130);
      await G.pausa(70);
    },
  },
  /* Chi resta: John passa davanti a tutti e pianta i piedi. Dietro di lui si chiude uno scudo su ognuno, tranne che sul posto vuoto. Le lance che andavano agli altri girano tutte verso di lui */
  chiResta: {
    fondale: (G, scena) => FONDALI.stendardi(G, scena.fila = { vento: 0 }, scena.chi.x - 32),
    async scena({ G, S, chi, bersagli, fila, k: { attira: colpi } }) {
      const v = G.vista, m = centro(bersagli), contro = nemiciIn(S), n = contro.length ? centro(contro) : { x: v.destra - 60, y: m.y, terra: m.terra }, alti = Math.abs(n.terra - m.terra) > 60;   // sul telefono in piedi i nemici stanno sopra
      const lei = assente(G, S, chi, 'lei', { passi: [-32, -26] });
      const X = alti ? m.x : Math.min(Math.max(...bersagli.map(b => b.casa.x)) + 34, ...contro.map(b => b.x - b.a.fianco - 34)), Y = alti ? Math.min(...bersagli.map(b => b.casa.y)) - 42 : m.terra + 8;
      const altri = bersagli.filter(b => b !== chi), mire = altri.length ? altri : [chi];
      Effetti.fai('soffio');
      await G.pausa(150);
      await G.corri(chi, G.dentro(X), Y, 300, C.rosso, 60);
      inPosa(chi, 'lui', 'attacco', 4);
      fila.vento = 1;
      Effetti.fai('posa'); Effetti.fai('regge');
      S.scossa(6);
      G.crepe(chi.x, chi.y + 3, 80, { quante: 7, dura: 1000, colori: [0x07060c, 0xd8573c] });
      G.polvere(chi.x, chi.y, 40, C.polvere, { dura: 440 });
      // Il muro: un arco tra lui e i nemici, tre strati netti
      const verso = alti ? -Math.PI / 2 : 0, rx = alti ? 100 : 44, ry = alti ? 36 : 62, cx = chi.x + (alti ? 0 : 2), cy = alti ? chi.y - 14 : chi.y - 34;
      const muro = colpi * 125 + 640;
      G.metti('davanti', muro, (g, k, ms) => { const su = frena(Math.min(1, ms / 170)), via = ms > muro - 200 ? (muro - ms) / 200 : 1, a = 1.25 * su; Forme.falce(g, cx, cy, rx, ry, verso - a, verso + a, 17 * via, [0x8a2a24, 0xff9a3c, 0xffffff]); });
      await G.pausa(170);
      // Ogni lancia parte per un altro, piega e finisce contro di lui
      for (let i = 0; i < colpi; i++) {
        const b = mire[i % mire.length], q = contro[i % Math.max(1, contro.length)], da = q ? { x: q.x - q.a.fianco, y: q.petto.y - 26 } : { x: v.destra - 30, y: n.y - 26 }, mezzo = { x: tra(da.x, b.petto.x, 0.45), y: tra(da.y, b.petto.y, 0.45) - 46 }, a = (i / Math.max(1, colpi - 1) - 0.5) * 1.3 + verso, fine = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
        const punto = t => ({ x: tra(tra(da.x, mezzo.x, t), tra(mezzo.x, fine.x, t), t), y: tra(tra(da.y, mezzo.y, t), tra(mezzo.y, fine.y, t), t) });
        G.metti('davanti', 230, (g, k) => { const t = spinge(k), z = punto(t), c = punto(Math.max(0, t - 0.42)); Forme.lama(g, c.x, c.y, z.x, z.y, 14, [0x8a1a2a, 0xe03a3c, 0xffffff]); }, i * 125);
        poi(G, S, i * 125 + 230, () => { Effetti.fai('parato'); S.scossa(4); chi.colpito(); inPosa(chi, 'lui', 'attacco', 4); G.bagliore(fine.x, fine.y, 26, C.rosso, { dura: 200 }); G.sprizza(fine.x, fine.y, { quanti: 8, colori: C.oro, forza: 180, dura: 360 }); });
      }
      await G.pausa(colpi * 125 + 130);
      // Lo scudo addosso a tutti. Sul posto vuoto si chiude sul niente
      Effetti.fai('scudo');
      lei.via();
      bersagli.forEach((b, i) => {
        G.metti('davanti', 460, (g, k) => scudone(g, b.petto.x, b.petto.y - 2, 24 * comparsa(k, 0.25, 0.7)), i * 35);
        G.onda(b.x, b.y, 42, [0xffffff, 0xff9a3c], { dura: 340, spesso: 6, dopo: i * 35 });
      });
      await G.pausa(bersagli.length * 35 + 280);
      chi.anima('fermo');
    },
  },
  /* Una freccia per due: da sola l'arco non si tende fino in fondo. La mano che manca si chiude sulla corda, vuota, e la freccia diventa lunga il doppio. Se il nemico è marchiato, sul segno si apre due volte */
  frecciaPerDue: {
    fondale: (G, scena) => FONDALI.finestre(G, scena.casa = { due: 0 }),
    async scena({ G, S, chi, b, casa }) {
      const v = G.vista, p = b.petto, marchiato = S.partita?.vista.get(idDi(S, b))?.marchiato > 0, tesa = { k: 0, due: 0, via: 0 };
      const da = { x: chi.x + 16, y: chi.y - 24 }, l = Math.hypot(p.x - da.x, p.y - da.y) || 1, ux = (p.x - da.x) / l, uy = (p.y - da.y) / l;
      inPosa(chi, 'lei', 'attacco', 2);
      // La freccia incoccata: da sola è corta; in due ha il bordo rosso di lui attorno a quella blu di lei
      G.metti('davanti', 1500, (g, k, ms) => {
        if (tesa.via) return;
        const trema = tesa.due ? 0 : Math.round(Math.sin(ms / 16)), indietro = 5 + 11 * tesa.k, avanti = 20 + 30 * tesa.due, A = [da.x - ux * indietro, da.y - uy * indietro + trema], B = [da.x + ux * avanti, da.y + uy * avanti + trema];
        if (tesa.due) Forme.lama(g, A[0] - ux * 16 * tesa.due, A[1] - uy * 16 * tesa.due, B[0] + ux * 10, B[1] + uy * 10, 19 * tesa.due, VUOTO.lui);
        Forme.lama(g, ...A, ...B, 8, C.blu);
      });
      Effetti.fai('carica');
      await G.muovi(tesa, { k: 0.45 }, 230, 'Quad.easeOut');
      await G.pausa(170);                     // non basta
      const lui = assente(G, S, chi, 'lui', { passi: [-17], su: 3, nome: 'attacco', n: 0 });
      Effetti.fai('soffio');
      // La mano di lui, sulla corda accanto a quella di lei
      G.metti('davanti', 760, (g, k, ms) => {
        if (tesa.via) return;
        const x = da.x - ux * (5 + 11 * tesa.k) - 3, y = da.y - uy * 8 + 3, s = frena(Math.min(1, ms / 150));
        for (const [c, q] of [[VUOTO.lui[0], 1.5], [BUIO, 0]]) { Forme.poli(g, [[x - 15 * s, y + 5 - q], [x, y - 3 - q], [x, y + 4 + q], [x - 15 * s, y + 12 + q]], c); Forme.disco(g, x, y, 5 * s + q, c); }
        for (const h of [-2, 1]) { g.fillStyle(VUOTO.lui[0]); g.fillRect(Math.round(x), Math.round(y + h), 4, 1); }
      });
      await G.pausa(250);
      Effetti.fai('carica');
      await G.muovi(tesa, { k: 1, due: 1 }, 210, 'Quad.easeInOut');
      G.mirino(b, [marchiato ? 0xe03a3c : 0x7fc4ff, 0xffffff], { dura: 300, da: 80, a: b.a.fianco + 6 });
      S.scossa(2);
      await G.pausa(230);
      // Parte, e dietro restano due scie: quella di lei piena, quella di lui vuota
      tesa.via = 1;
      inPosa(chi, 'lei', 'attacco', 3);
      Effetti.fai('freccia'); Effetti.fai('giro');
      const oltre = Math.min(150, Math.abs(v.destra - p.x));
      G.taglio(da.x, da.y, p.x + ux * oltre, p.y + uy * oltre, 34, VUOTO.lui, { dura: 460 });
      G.taglio(da.x, da.y, p.x + ux * oltre, p.y + uy * oltre, 15, C.blu, { dura: 420 });
      await G.pausa(80);
      lui.via();
      casa.due = 1;
      Effetti.fai('schianto');
      G.negativo(0x7fc4ff, 0x0e1228, 100);
      S.scossa(10);
      b.colpito();
      G.bagliore(p.x, p.y, 58, C.blu, { dura: 340, punte: 6 });
      G.onda(b.x, b.casa.y, 130, [0xffffff, 0x7fc4ff], { dura: 460, spesso: 11 });
      G.sprizza(p.x, p.y, { quanti: 26, colori: [...C.blu, VUOTO.lui[0]], forza: 320, verso: -20, apertura: 100, dura: 760, misura: 4, suolo: b.casa.y });
      await G.fermo(80);
      if (marchiato) {                        // il secondo colpo, quello di lui
        await G.pausa(40);
        Effetti.fai('schianto'); Effetti.fai('critico');
        S.scossa(14);
        G.sfregio(p.x, p.y, -34, v.l * 0.8, 30, C.rosso, { dura: 440 }); G.sfregio(p.x, p.y, 34, v.l * 0.8, 30, C.blu, { dura: 440 });
        G.bagliore(p.x, p.y, 84, C.rosso, { dura: 380, punte: 8 });
        G.onda(b.x, b.casa.y, 200, [0xffffff, 0xff9a3c], { dura: 520, spesso: 14 });
        await G.fermo(100);
      }
      chi.anima('fermo');
      await G.pausa(70);
    },
  },
  /* Una dopo l'altra: sotto alla pioggia, accanto al posto vuoto di lui, Jane pianta per terra le frecce che ha, una alla volta, poi prende la prima. Le altre, se servono, sono MOSSE.prosegue */
  unaDopoLaltra: {
    fondale: G => FONDALI.pioggia(G),
    async scena({ G, S, chi, b, k: { prosegue } }) {
      const p = b.petto, v = G.vista, quante = prosegue + 1, da = { x: chi.x + 18, y: chi.y - 24 }, messe = { n: 0, presa: 0, via: 0 }, lui = assente(G, S, chi, 'lui', { passi: [78, 70, -34, -28], su: -4 }), passo = Math.min(80, 420 / quante);
      const storte = Array.from({ length: quante }, () => caso(-4, 4));
      G.metti('davanti', 1700, (g, k, ms) => { for (let i = messe.presa; i < messe.n; i++) piantata(g, chi.x + 14 + i * 10, chi.y + 6 + i % 2 * 5, 27, storte[i], 1 - messe.via, [0xc4dcf4, 0x5a94dc]); });
      Effetti.fai('soffio');
      await G.pausa(150);
      for (let i = 0; i < quante; i++) { messe.n = i + 1; Effetti.fai('legno'); G.sprizza(chi.x + 14 + i * 10, chi.y + 6 + i % 2 * 5, { quanti: 4, colori: [0x4a6a90, 0x9fd8ff], forza: 60, verso: -90, apertura: 120, dura: 240 }); await G.pausa(passo); }
      await G.pausa(110);
      // La prima: la prende, tende, e il posto accanto sparisce
      messe.presa = 1;
      inPosa(chi, 'lei', 'attacco', 2);
      Effetti.fai('carica');
      G.metti('davanti', 330, (g, k) => { const l = Math.hypot(p.x - da.x, p.y - da.y) || 1, ux = (p.x - da.x) / l, uy = (p.y - da.y) / l, t = 12 * frena(Math.min(1, k * 2)); Forme.lama(g, da.x - ux * t, da.y - uy * t, da.x + ux * (34 - t), da.y + uy * (34 - t), 7, C.blu); });
      await G.pausa(200);
      lui.via(180);
      await G.pausa(130);
      inPosa(chi, 'lei', 'attacco', 3);
      Effetti.fai('freccia');
      G.bagliore(da.x, da.y, 26, C.blu, { dura: 180 });
      G.taglio(da.x, da.y, tra(da.x, p.x, 1.12), tra(da.y, p.y, 1.12), 17, C.blu, { dura: 340 });
      G.muovi(messe, { via: 1 }, 700, 'Quad.easeIn');
      await G.pausa(80);
      Effetti.fai('schianto');
      G.negativo(0xc4dcf4, 0x111828, 80);
      S.scossa(8);
      b.colpito();
      G.bagliore(p.x, p.y, 50, C.blu, { dura: 300, punte: 6 });
      G.onda(b.x, b.casa.y, 110, [0xffffff, 0x7fc4ff], { dura: 420, spesso: 9 });
      G.sprizza(p.x, p.y, { quanti: 24, colori: C.blu, forza: 300, verso: -25, apertura: 100, dura: 640, misura: 4, suolo: b.casa.y });
      await G.fermo(80);
      chi.anima('fermo');
      await G.pausa(50);
    },
  },
  /* Fiato sospeso: la neve cade. Jane prende fiato e tutto si ferma, i fiocchi, i nemici, i compagni. Nel silenzio accanto a lei si vede chi manca. Un battito, la mira si chiude, e quando lascia andare il fiato lui non c'è più */
  fiatoSospeso: {
    fondale: (G, scena) => FONDALI.neveFerma(G, scena.quiete = { ferma: false, ms: 0 }, scena.chi.casa),
    async scena({ G, S, chi, quiete, k: { punti } }) {
      const labbra = { x: chi.x + 9, y: chi.y - 31 }, altri = [...S.attori.values()].filter(a => a !== chi && a.vivo);
      Effetti.fai('soffio');
      // Inspira: l'aria le va incontro
      const aria = Array.from({ length: 16 }, () => ({ a: caso(-1.1, 1.1), r: caso(46, 92), da: caso(0, 0.4) }));
      await G.metti('davanti', 330, (g, k) => { for (const q of aria) { const t = (k - q.da) / 0.6; if (t <= 0 || t >= 1) continue; const r = q.r * (1 - spinge(t)), c = Math.cos(q.a), d = Math.sin(q.a); Forme.lama(g, labbra.x + c * (r + 13), labbra.y + d * (r + 13), labbra.x + c * r, labbra.y + d * r, 4, [0x9fd8ff, 0xffffff]); } });
      quiete.ferma = true;
      inPosa(chi, 'lei', 'attacco', 1);
      for (const a of altri) { a.sprite.setTint(0x2a3358).setTintMode(Phaser.TintModes.FILL); a.sprite.anims?.pause(); }
      Effetti.fai('regge');
      const lui = assente(G, S, chi, 'lui', { passi: [-36, -28], su: -2 });
      await G.pausa(330);                     // niente
      battito(G, S, chi.petto, 0x7fc4ff, 60);
      inPosa(chi, 'lei', 'attacco', 2);
      await G.pausa(230);
      // La mira, sulla punta della freccia, e i punti che arrivano
      const punta = { petto: { x: chi.x + 34, y: chi.y - 24 } };
      G.mirino(punta, [0xffd45a, 0xffffff], { dura: 520, da: 62, a: 12 });
      G.metti('davanti', 520, g => Forme.lama(g, chi.x + 4, chi.y - 24, chi.x + 34, chi.y - 24, 6, C.blu));
      for (let i = 0; i < punti; i++) {
        const x = chi.x + (i - (punti - 1) / 2) * 24, y = chi.y - 66;
        G.metti('davanti', 760 - i * 80, (g, k) => rombo(g, x, y, 8 * comparsa(k, 0.2, 0.8)), i * 80 + 60);
        poi(G, S, i * 80 + 60, () => { Effetti.fai('parato'); G.bagliore(x, y, 22, C.oro, { dura: 200 }); });
      }
      await G.pausa(400);
      // Lascia andare il fiato, e tutto riparte
      Effetti.fai('soffio'); Effetti.fai('anticipo');
      quiete.ferma = false;
      lui.via(0);
      for (const a of altri) if (a.sprite.active) { a.tingi(); a.sprite.anims?.resume(); }
      const fiati = Array.from({ length: 7 }, (_, i) => ({ da: i * 0.06, r: caso(5, 11), su: caso(-10, 10), l: caso(30, 74) }));
      G.metti('davanti', 560, (g, k) => { for (const c of [0x9fd8ff, 0xffffff]) for (const f of fiati) { const t = (k - f.da) / 0.6; if (t > 0 && t < 1) Forme.disco(g, labbra.x + 4 + f.l * frena(t), labbra.y + f.su * t, (c === 0xffffff ? f.r - 3 : f.r) * (t < 0.3 ? 0.4 + t * 2 : 1 - (t - 0.3) / 0.7), c); } });
      G.onda(chi.x, chi.y, 90, [0xffffff, 0x7fc4ff], { dura: 400, spesso: 8 });
      G.metti('davanti', 420, (g, k) => { for (let i = 0; i < 3; i++) { const q = Math.min(1, Math.max(0, k * 3 - i * 0.35)), X = chi.x - 20 + i * 13, Y = chi.y + 14; if (q > 0) Forme.poli(g, [[X, Y - 7 * q], [X + 10, Y], [X, Y + 7 * q], [X + 4, Y]], k * 6 % 1 > 0.5 ? 0xffffff : 0x7fc4ff); } });
      chi.anima('fermo');
      await G.pausa(260);
    },
  },
});

// Le frecce dopo la prima, in Una dopo l'altra: già incoccate, partono una sull'altra. Se il fondale c'è ancora, resta
MOSSE.prosegue = async tavola => {
  const { G, S, chi, b } = tavola;
  G.resta(ASPETTO.regia.dopo);
  chi.anima('attacco');
  await G.pausa(70);
  Effetti.fai('freccia');
  await vola({ ...tavola, tinte: C.blu }, b, { largo: 9, lungo: 130, veloce: 2.2, grande: 1.2 });
  G.bagliore(b.petto.x, b.petto.y, 34, C.blu, { dura: 220 });
  G.sfregio(b.petto.x, b.petto.y, caso(-14, 14), 110, 9, C.blu, { dura: 240 });
  G.resta(ASPETTO.regia.dopo);
  S.scossa(3);
};
