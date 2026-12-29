/* COREOGRAFIE DELLE ULTI A SCELTA: quelle che si sbloccano dopo, dei compagni, della gilda e di John e Jane. Stesse regole di coreografie.js: ogni scena finisce
   nell'istante in cui il colpo arriva, e tutto è a tinte piene. */
// Fa succedere una cosa più avanti nella scena, senza fermarla
const poi = (G, S, ms, cosa) => { G.vale(S.pausa(ms)).then(cosa); };
const eroiIn = S => inPiedi(S).filter(a => a.eroe);
// Quanto è cresciuta una cosa che compare, resta e se ne va. su e giu: dove finisce di arrivare e dove comincia ad andarsene
const comparsa = (k, su = 0.25, giu = 0.8) => frena(Math.min(1, k / su)) * (k > giu ? Math.max(0, (1 - k) / (1 - giu)) : 1);
// Un rombo, il segno dei punti abilità
const rombo = (g, x, y, r) => [[r + 2, 0x8a4a14], [r, 0xffd45a], [r * 0.45, 0xffffff]].forEach(([m, c]) => Forme.poli(g, [[x, y - m], [x + m, y], [x, y + m], [x - m, y]], c));
// Un cuore fatto di due dischi e una punta
const cuore = (g, x, y, r, sinistra, destra) => {
  if (r < 2) return;
  Forme.disco(g, x - r * 0.48, y - r * 0.3, r * 0.56, sinistra); Forme.disco(g, x + r * 0.48, y - r * 0.3, r * 0.56, destra);
  Forme.poli(g, [[x - r * 0.98, y - r * 0.08], [x, y - r * 0.3], [x, y + r]], sinistra); Forme.poli(g, [[x + r * 0.98, y - r * 0.08], [x, y - r * 0.3], [x, y + r]], destra);
};
// Una curva da un punto a un altro, alta "alto" in mezzo: dà il punto a k
const curva = (a, b, alto, k) => ({ x: tra(a.x, b.x, k), y: tra(a.y, b.y, k) - 4 * alto * k * (1 - k) });
// Un cordone che cresce lungo una curva, con qualcosa da disegnare a ogni nodo
const cordone = (g, a, b, alto, fino, largo, colori, nodo) => {
  const n = 14;
  colori.forEach((c, i) => {
    const w = largo * (1 - i / colori.length) / 2;
    for (let k = 0; k < n * fino - 0.01; k++) { const p = curva(a, b, alto, k / n), q = curva(a, b, alto, Math.min(fino, (k + 1) / n)), l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l * w, ny = (q.x - p.x) / l * w; Forme.poli(g, [[p.x + nx, p.y + ny], [q.x + nx, q.y + ny], [q.x - nx, q.y - ny], [p.x - nx, p.y - ny]], c); }
  });
  if (nodo) for (let k = 1; k < n * fino; k += 2) nodo(curva(a, b, alto, k / n), k);
};

Object.assign(FONDALI, {
  // Il camposanto di Fosca: una luna d'osso, i cipressi, le croci storte. notte.tocco: millisecondi dall'ultimo rintocco, quando la luna fa un cerchio
  camposanto(G, notte) {
    const y = G.orizzonte, croci = Array.from({ length: 13 }, (_, i) => ({ u: (i + caso(0.15, 0.85)) / 13, h: caso(16, 34), s: caso(-0.16, 0.16), croce: i % 3 !== 1 })), alberi = [0.03, 0.12, 0.3, 0.74, 0.9, 0.98].map(u => ({ u, h: caso(70, 128) }));
    return (g, ms, v) => {
      const cx = v.x + v.l * 0.62, cy = v.y + v.a * 0.3, R = Math.min(52, v.a * 0.15), eco = Math.max(0, 1 - (ms - notte.tocco) / 420);
      riempi(g, v, 0x4a2844);
      if (eco > 0) Forme.disco(g, cx, cy, R + 14 + 60 * (1 - eco), 0x5e3456);
      Forme.disco(g, cx, cy, R + 14, 0x6a3c60); Forme.disco(g, cx, cy, R, 0xe4d6c0);
      for (const [dx, dy, r] of [[-0.3, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.12]]) Forme.disco(g, cx + dx * R, cy + dy * R, r * R, 0xc4b2a0);
      for (const a of alberi) { const x = v.x + a.u * v.l; Forme.poli(g, [[x - 13, y + 2], [x - 10, y - a.h * 0.4], [x, y - a.h], [x + 10, y - a.h * 0.4], [x + 13, y + 2]], 0x2c1428); }
      for (const c of croci) {
        const x = v.x + c.u * v.l, p = (a, b) => [x + a - c.s * b, y + 2 + b];
        if (c.croce) { Forme.poli(g, [p(-2, 0), p(2, 0), p(2, -c.h), p(-2, -c.h)], 0x1e0e1c); Forme.poli(g, [p(-8, -c.h * 0.6), p(8, -c.h * 0.6), p(8, -c.h * 0.6 - 4), p(-8, -c.h * 0.6 - 4)], 0x1e0e1c); }
        else { Forme.poli(g, [p(-9, 0), p(9, 0), p(9, -c.h * 0.7), p(5, -c.h * 0.9), p(-5, -c.h * 0.9), p(-9, -c.h * 0.7)], 0x1e0e1c); }
      }
      suolo(g, v, y, 0x2e1a2c, 0xa04a78);
      g.fillStyle(0x3a2238);
      for (let i = 0; i < 7; i++) { const l = v.l * 0.34; g.fillRect(Math.round(v.x - l + (((i * 0.37 + ms / 14000 * (1 + i % 3)) % 1) * (v.l + l))), Math.round(tra(y + 12, v.sotto - 8, i / 6)), Math.round(l), 4); }   // la nebbia bassa
    };
  },
  // La luna si copre, e il cielo cola. eclissi.su: da 0, intera, a 1
  eclissi(G, eclissi) {
    const y = G.orizzonte, colate = Array.from({ length: 20 }, (_, i) => ({ u: (i + caso(0.1, 0.9)) / 20, h: caso(0.12, 0.5), l: Math.round(caso(3, 8)), da: caso(0, 0.4) }));
    return (g, ms, v) => {
      const cx = v.cx, cy = v.y + v.a * 0.27, R = Math.min(50, v.a * 0.15), su = eclissi.su, piena = su >= 1;
      riempi(g, v, piena ? 0x5a1020 : 0x3a0c1a);
      if (piena) Forme.raggi(g, cx, cy, 16, ms / 3000, v.l + v.a, 0x6c1626);
      for (const c of colate) { const h = c.h * (y - v.y) * frena(Math.max(0, Math.min(1, (su - c.da) / 0.6))) + (piena ? Math.min(26, (ms - eclissi.da) / 40) : 0), x = Math.round(v.x + c.u * v.l); if (h < 3) continue; g.fillStyle(0x8a1428); g.fillRect(x - c.l / 2, v.y, c.l, Math.round(h)); Forme.disco(g, x, v.y + h, c.l * 0.8 + 1, 0x8a1428, 1.2); }
      Forme.disco(g, cx, cy, R + 16, piena ? 0xa81c30 : 0x561226); Forme.disco(g, cx, cy, R + 5, piena ? 0xff8468 : 0x8a1428);
      Forme.disco(g, cx, cy, R, 0xe4d6c0);
      Forme.disco(g, cx + (1 - su) * R * 2.1, cy - (1 - su) * R * 0.5, R + (piena ? 1 : 0), piena ? 0x12050a : 0x3a0c1a);
      suolo(g, v, y, 0x22080f, 0xc02038);
    };
  },
  // Il villaggio dove sono cresciuti, di notte: i tetti neri, poche finestre accese e le stelle. cielo.buio spegne tutto, cielo.alba lo fa svegliare: il sole, i raggi e una luce in ogni casa
  villaggio(G, cielo = {}) {
    const y = G.orizzonte, stelle = Array.from({ length: 40 }, () => [Math.random(), Math.random(), caso(0, 6)]), case_ = Array.from({ length: 11 }, (_, i) => ({ u: i / 10, l: caso(34, 58), h: caso(26, 54), t: caso(16, 30), luce: i % 3 === 1 }));
    return (g, ms, v) => {
      const { alba, buio } = cielo, muro = alba ? 0x5a2440 : 0x0a0d20;
      riempi(g, v, alba ? 0xffb052 : buio ? 0x080a18 : 0x141a38);
      if (alba) { Forme.raggi(g, v.cx, y, 18, ms / 2600, v.l + v.a, 0xffd07a); Forme.disco(g, v.cx, y, v.a * 0.3, 0xffe9b0); }
      else if (!buio) stelle.forEach(([u, w, f]) => { const m = Math.sin(ms / 420 + f) > 0.4 ? 3 : 2; g.fillStyle(0xb8c4f0); g.fillRect(Math.round(v.x + u * v.l), Math.round(v.y + w * (y - v.y - 60)), m, m); });
      for (const c of case_) {
        const x = v.x + c.u * v.l, cima = y - c.h;
        g.fillStyle(muro); g.fillRect(Math.round(x - c.l / 2), Math.round(cima), Math.round(c.l), Math.round(c.h) + 2);
        Forme.poli(g, [[x - c.l / 2 - 6, cima], [x, cima - c.t], [x + c.l / 2 + 6, cima]], muro);
        if ((c.luce || alba) && !buio) { g.fillStyle(alba ? 0xffffff : 0xffc46a); g.fillRect(Math.round(x - 5), Math.round(cima + 10), 10, 12); g.fillStyle(muro); g.fillRect(Math.round(x - 1), Math.round(cima + 10), 2, 12); }
      }
      suolo(g, v, y, alba ? 0x3a1830 : 0x10142c, alba ? 0xffd45a : 0x34407c);
    };
  },
  // La navata: colonne nere e un rosone che gira piano. navata.acceso: da 0 a 1
  navata(G, navata, [base, vetro, chiaro, terra, riga]) {
    const y = G.orizzonte;
    return (g, ms, v) => {
      const R = Math.min(v.l * 0.24, v.a * 0.29), cy = v.y + v.a * 0.43, n = 12, spicchi = Math.round(n * navata.acceso);
      riempi(g, v, base);
      Forme.disco(g, v.cx, cy, R + 8, 0x07060e);
      for (let i = 0; i < n; i++) { const a = i * giro / n + ms / 9000, b = a + giro / n * 0.8; Forme.poli(g, [[v.cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3], [v.cx + Math.cos(a) * R, cy + Math.sin(a) * R], [v.cx + Math.cos(b) * R, cy + Math.sin(b) * R], [v.cx + Math.cos(b) * R * 0.3, cy + Math.sin(b) * R * 0.3]], i < spicchi ? (i % 2 ? vetro : chiaro) : 0x1a1a2c); }
      Forme.disco(g, v.cx, cy, R * 0.2, navata.acceso > 0.9 ? 0xffffff : 0x2a2a40);
      for (const u of [0.04, 0.2, 0.8, 0.96]) { g.fillStyle(0x07060e); g.fillRect(Math.round(v.x + u * v.l - 13), v.y, 26, Math.round(y - v.y)); g.fillStyle(terra); g.fillRect(Math.round(v.x + u * v.l - 13), v.y, 3, Math.round(y - v.y)); }
      suolo(g, v, y, terra, riga);
    };
  },
  // Gli spalti pieni di gente, e in cielo un pollice. gesto.giu: da 0, di lato, a 1, verso il basso
  spalti(G, gesto) {
    const y = G.orizzonte, gente = Array.from({ length: 90 }, (_, i) => ({ u: (i % 30 + caso(0.1, 0.9)) / 30, fila: Math.floor(i / 30), f: caso(0, 6) }));
    return (g, ms, v) => {
      const rosso = gesto.giu >= 1;
      riempi(g, v, rosso ? 0x4a1018 : 0x2a1a2c);
      if (rosso) Forme.raggi(g, v.cx, v.y + v.a * 0.36, 16, ms / 2400, v.l + v.a, 0x5e1620);
      for (let f = 0; f < 3; f++) { g.fillStyle([0x1e1020, 0x180c1a, 0x120814][f]); g.fillRect(v.x, Math.round(y - 66 + f * 22), v.l, 70); for (const p of gente) if (p.fila === f) Forme.disco(g, v.x + p.u * v.l, y - 68 + f * 22 - Math.abs(Math.sin(ms / 110 + p.f)) * 5, 6, [0x1e1020, 0x180c1a, 0x120814][f]); }
      const a = Math.PI / 2 * gesto.giu, c = Math.cos(a), d = Math.sin(a), R = Math.min(58, v.a * 0.17), cx = v.cx, cy = v.y + v.a * 0.36, p = (x, q) => [cx + (x * c - q * d) * R, cy + (x * d + q * c) * R], k = rosso ? 0xe03a3c : 0xc4a07c, o = rosso ? 0x8a1a2a : 0x7a5a48;
      Forme.poli(g, [p(-0.62, -0.62), p(0.5, -0.62), p(0.5, 0.62), p(-0.62, 0.62)], o); Forme.poli(g, [p(-0.54, -0.54), p(0.42, -0.54), p(0.42, 0.54), p(-0.54, 0.54)], k);
      Forme.poli(g, [p(0.3, -0.6), p(1.3, -0.5), p(1.38, -0.22), p(1.26, 0.02), p(0.3, 0.06)], o); Forme.poli(g, [p(0.2, -0.52), p(1.24, -0.42), p(1.28, -0.22), p(1.2, -0.06), p(0.2, -0.02)], k);
      for (const q of [-0.2, 0.08, 0.34]) Forme.poli(g, [p(-0.5, q), p(0.02, q), p(0.02, q + 0.06), p(-0.5, q + 0.06)], o);
      suolo(g, v, y, rosso ? 0x24080e : 0x3a2620, rosso ? 0xe03a3c : 0x9a6a48);
    };
  },
});

Object.assign(ULTI, {
  /* Botta e risposta: una spada e una freccia, a turno, sempre più in fretta. L'ultimo colpo lo danno insieme */
  bottaERisposta: {
    fondale: G => FONDALI.incrocio(G),
    async scena({ G, S, tutti: [lui, lei], bersagli }) {
      const colpi = D.ulti.bottaERisposta.colpi, da = { x: lei.x + 16, y: lei.y - 24 };
      for (let i = 0; i < colpi; i++) {
        const b = bersagli[i % bersagli.length], p = b.petto, ms = Math.max(46, 100 - i * 11), lato = i % 4 ? 1 : -1;
        if (i % 2) {
          lei.anima('attacco');
          Effetti.fai('freccia');
          G.bagliore(da.x, da.y, 18, C.blu, { dura: 130 });
          G.taglio(da.x, da.y, p.x + (p.x - da.x) * 0.2, p.y + (p.y - da.y) * 0.2, 11, C.blu, { dura: 260 });
          await G.pausa(ms);
        } else {
          const x = G.dentro(b.x + lato * (b.a.fianco + 24));
          lui.volta(lato > 0); lui.anima('attacco');
          G.taglio(lui.x, lui.y - 20, x, b.y - 18, 9, C.rosso, { dura: 240 });
          await G.corri(lui, x, b.y + 1, ms, C.rosso, 14);
          Effetti.fai('fendente');
        }
        b.colpito();
        G.sfregio(p.x, p.y, [35, -40, 70, -15, 10, -65][i % 6], 130, 14, i % 2 ? C.blu : C.rosso, { dura: 260 });
        G.sprizza(p.x, p.y, { quanti: 9, colori: i % 2 ? C.blu : C.rosso, forza: 220, dura: 420, suolo: b.y });
        S.scossa(3 + i * 0.6);
        await G.pausa(Math.max(18, 52 - i * 7));
      }
      lui.volta(false);
      const m = centro(bersagli);
      await G.pausa(80);
      Effetti.fai('schianto');
      G.negativo(0xffffff, 0x14111c, 100);
      S.scossa(11);
      G.sfregio(m.x, m.y, 28, G.vista.l, 26, C.rosso, { dura: 420 }); G.sfregio(m.x, m.y, -28, G.vista.l, 26, C.blu, { dura: 420 });
      for (const b of bersagli) { G.bagliore(b.petto.x, b.petto.y, 44, C.oro, { dura: 300 }); G.onda(b.x, b.y, 84, [0xffffff, 0xffd27a], { dura: 400, spesso: 8 }); }
      await G.fermo(80);
      await G.pausa(50);
    },
  },
  /* Tutto o niente: ogni punto abilità gira attorno ai due, entra nella lama una alla volta, e la lama diventa alta quanto la stanza */
  tuttoONiente: {
    fondale: (G, { b }) => FONDALI.raggi(G, [0x2c1c0c, 0x4a3010, 0x180e06, 0xffd45a], b.x, 40, 18),
    async scena({ G, S, tutti: [lui, lei], b }) {
      const p = b.petto, v = G.vista, x = Math.round((lui.x + lei.x) / 2), y = Math.min(lui.y, lei.y) - 54, punti = 5, lama = { n: 0, giu: 0 };
      Effetti.fai('carica');
      lui.anima('attacco'); lei.anima('attacco');
      const punta = () => v.y + 6 + (1 - lama.n / punti) * 60;
      G.metti('davanti', 900, (g, k, ms) => {
        const dentro = ms / 520 * punti;
        for (let i = 0; i < punti; i++) { const q = Math.max(0, Math.min(1, dentro - i)); if (q >= 1) continue; const a = i * giro / punti + ms / 190, r = 46 * (1 - q); rombo(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, 7); }
        if (lama.n && !lama.giu) Forme.lama(g, x, y + 30, x, Math.max(v.y - 10, y - lama.n * 26), 8 + lama.n * 4, C.oro);
      });
      for (let i = 1; i <= punti; i++) { await G.pausa(104); lama.n = i; Effetti.fai('parato'); S.scossa(2 + i); G.onda(x, y, 30 + i * 9, [0xffffff, 0xffd45a], { dura: 240, spesso: 4, schiaccia: 1 }); }
      await G.pausa(120);
      lama.giu = 1;
      // Per un attimo non succede niente
      G.mirino(b, [0xffd45a, 0xffffff], { dura: 230, da: 80, a: b.a.fianco + 4 });
      await G.pausa(230);
      G.metti('davanti', 460, (g, k) => { const w = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7, l = Math.max(2, 74 * w); C.oro.forEach((c, i) => { const m = l * (1 - i * 0.32) / 2; Forme.poli(g, [[p.x - m, v.y - 4], [p.x + m, v.y - 4], [p.x + m, b.y - 24], [p.x, b.y + 8], [p.x - m, b.y - 24]], c); }); });
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffe08a, 0x2c1c0c, 130);
      S.scossa(15);
      G.crepe(b.x, b.y + 2, v.l * 0.5, { quante: 9, dura: 1100, colori: [0x180e06, 0xffd45a] });
      G.onda(b.x, b.y, 230, [0xffffff, 0xffd45a], { dura: 560, spesso: 16 });
      G.sprizza(p.x, b.y - 10, { quanti: 46, colori: C.oro, forza: 420, peso: 520, verso: -90, apertura: 130, dura: 1000, misura: 5, suolo: b.y + 6 });
      await G.fermo(130);
      await G.pausa(70);
    },
  },
  /* Promessa da bambini: la notte del villaggio. L'altro corre dalla guida, si danno la mano, e metà della sua luce passa in lei: restano in piedi tutti e due */
  promessa: {
    fondale: G => FONDALI.villaggio(G),
    async scena({ G, S, tutti: due, bersagli: [guida] }) {
      const altro = due.find(a => a !== guida), rosso = due[0] === guida, sua = rosso ? C.rosso : C.blu, altrui = rosso ? C.blu : C.rosso, X = guida.x - 26;
      Effetti.fai('luce');
      G.bagliore(altro.x, altro.petto.y, 26, altrui, { dura: 320 }); G.bagliore(guida.x, guida.petto.y, 26, sua, { dura: 320 });
      await G.pausa(160);
      await G.corri(altro, X, guida.y, 230, altrui, 18);
      altro.volta(false); guida.volta(true);
      const mano = { x: (X + guida.x) / 2, y: guida.petto.y };
      Effetti.fai('parato');
      G.bagliore(mano.x, mano.y, 30, C.oro, { dura: 300, punte: 6 });
      // Il filo che li lega gira attorno a tutti e due, poi il cuore si chiude sopra
      G.metti('davanti', 900, (g, k) => { for (const [colori, f] of [[C.rosso, 0], [C.blu, Math.PI]]) { const q = Math.min(1, k * 2.2), n = 22, via = k > 0.8 ? (1 - k) / 0.2 : 1; for (let i = 0; i < n * q; i++) { const a = f + i / n * giro * 1.5 + k * 5, h = i / n; Forme.disco(g, mano.x + Math.cos(a) * 34, guida.y - h * 62, (3.5 + Math.sin(a) * 1.5) * via, colori[Math.sin(a) > 0 ? 1 : 0]); } } });
      G.metti('davanti', 860, (g, k) => cuore(g, mano.x, mano.y - 52, 22 * comparsa(k, 0.18, 0.82) * (1 + 0.12 * Math.sin(k * 24)), 0xd8432c, 0x3a6fd0), 120);
      await G.pausa(330);
      // Metà della sua luce passa nella guida, dai piedi alla testa
      Effetti.fai('evoca');
      const p = { ...altro.petto }, luci = Array.from({ length: 22 }, (_, i) => ({ x: p.x + caso(-12, 12), y: guida.y - i / 22 * 46, da: i / 22 * 0.55, alto: caso(18, 60), s: caso(3, 6), c: altrui[i % 3] }));
      G.colonna(X, guida.y + 2, 30, altrui, { dura: 420 });
      await G.metti('davanti', 500, (g, k) => { for (const l of luci) { const q = (k - l.da) / 0.45; if (q <= 0 || q >= 1) continue; const s = spinge(q); Forme.stella(g, tra(l.x, guida.x, s), tra(l.y, guida.petto.y, s) - Math.sin(q * Math.PI) * l.alto, l.s * 1.6, [l.c, 0xffffff], q * 6); } });
      Effetti.fai('schianto'); Effetti.fai('sblocca');
      G.negativo(0xffe08a, 0x14163a, 100);
      S.scossa(9);
      guida.volta(false); guida.anima('attacco');
      G.onda(guida.x, guida.y, 150, [0xffffff, sua[1]], { dura: 520, spesso: 12 }); G.onda(guida.x, guida.y, 100, [0xffffff, altrui[1]], { dura: 520, spesso: 10, dopo: 90 });
      G.sprizza(guida.x, guida.petto.y, { quanti: 34, colori: [...sua, ...altrui, 0xffd45a], forza: 300, dura: 900, misura: 4 });
      // I colpi che attirerà: una punta a testa, in cerchio attorno a lei
      const punte = D.ulti.promessa.attira;
      for (let i = 0; i < punte; i++) G.metti('davanti', 620, (g, k) => { const s = comparsa(k, 0.2, 0.8), a = -Math.PI / 2 + i * giro / punte, x = guida.x + Math.cos(a) * 46, y = guida.petto.y + Math.sin(a) * 36; Forme.lama(g, x, y, x + Math.cos(a) * 20 * s, y + Math.sin(a) * 20 * s, 9 * s, C.oro); }, i * 50);
      await G.fermo(90);
      G.corri(altro, altro.casa.x, altro.casa.y, 240, altrui, 22);
      await G.pausa(290);
    },
  },
  /* Promessa mantenuta: la stessa notte, tanti anni dopo. Mano nella mano saltano fino in cielo, una scia rossa e una blu che si intrecciano; lassù diventano una stella sola.
     Un attimo di buio, poi cade: una lancia di due colori, larga quanto la stanza, e il villaggio si sveglia all'alba */
  mantenuta: {
    fondale: (G, scena) => FONDALI.villaggio(G, scena.cielo = { alba: 0, buio: 0 }),
    async scena({ G, S, tutti: [lui, lei], b, cielo }) {
      const v = G.vista, p = b.petto, X = Math.round((lui.x + lei.x) / 2), Y = Math.round((lui.y + lei.y) / 2), su = Y - v.y + 90, stella = { x: p.x, y: v.y + Math.min(120, v.a * 0.3) };
      Effetti.fai('luce');
      await Promise.all([G.corri(lui, X + 13, Y, 150, C.rosso, 18), G.corri(lei, X - 13, Y, 150, C.blu, 18)]);
      lui.volta(true);
      G.bagliore(X, Y - 20, 34, C.oro, { dura: 300, punte: 6 });
      G.metti('davanti', 380, (g, k) => cuore(g, X, Y - 74, 26 * comparsa(k, 0.25, 0.8) * (1 + 0.14 * Math.sin(k * 20)), 0xd8432c, 0x3a6fd0));
      Effetti.fai('sblocca');
      await G.pausa(190);
      lui.volta(false);
      // Le due scie salgono intrecciate, poi si piegano verso la stella
      Effetti.fai('carica');
      S.scossa(5);
      G.onda(X, Y, 120, [0xffffff, 0xffd45a], { dura: 380, spesso: 10 });
      G.polvere(X, Y + 2, 60, C.polvere, { dura: 420 });
      const punto = (u, f) => { const w = Math.min(1, u / 0.55), z = Math.max(0, (u - 0.55) / 0.45), a = u * 15 + f, r = 30 * (1 - z * 0.8) * Math.min(1, u * 6); return { x: tra(X, stella.x, spinge(z)) + Math.sin(a) * r, y: tra(tra(Y - 10, stella.y + 6, frena(w)), stella.y, z), d: Math.cos(a) }; };
      G.metti('davanti', 600, (g, k) => {
        const testa = Math.min(1, k * 1.25), coda = Math.max(0, testa - 0.5), n = 46;
        for (const davanti of [false, true]) for (const [colori, f] of [[C.rosso, 0], [C.blu, Math.PI]]) for (let i = 0; i < n; i++) {
          const u = tra(coda, testa, i / n), q = punto(u, f);
          if (q.d > 0 === davanti) { Forme.disco(g, q.x, q.y, 2 + 8 * i / n, colori[0]); Forme.disco(g, q.x, q.y, 1 + 5 * i / n, colori[i > n * 0.8 ? 2 : 1]); }
        }
      });
      lui.anima('attacco'); lei.anima('attacco');
      await Promise.all([G.salta(lui, X + 13, Y, su, 260, 0, 0.5), G.salta(lei, X - 13, Y, su, 260, 0, 0.5)]);
      await G.pausa(190);
      // La stella: ogni scia che ci entra la fa più grande
      Effetti.fai('evoca');
      G.mirino(b, [0xffd45a, 0xffffff], { dura: 430, da: 120, a: b.a.fianco + 6 });
      const grande = Math.min(74, v.a * 0.22);
      for (let i = 0; i < 3; i++) G.onda(stella.x, stella.y, grande * 2.2, [0xffffff, [0xff7a4a, 0x7ab8ff, 0xffd45a][i]], { dura: 300, spesso: 7, schiaccia: 1, dopo: i * 90 });
      await G.metti('davanti', 400, (g, k) => {
        const r = grande * frena(k) * (1 + 0.08 * Math.sin(k * 40));
        Forme.stella(g, stella.x, stella.y, r * 1.5, [0xd8432c, 0xff7a4a], k * 3, 6); Forme.stella(g, stella.x, stella.y, r * 1.35, [0x3a6fd0, 0x7ab8ff], k * 3 + 0.52, 6);
        Forme.disco(g, stella.x, stella.y, r * 0.52, 0xffd45a); Forme.disco(g, stella.x, stella.y, r * 0.36, 0xffffff);
      });
      // Si chiude in un punto, e si spengono anche le finestre
      cielo.buio = 1;
      await G.metti('davanti', 150, (g, k) => Forme.stella(g, stella.x, stella.y, 4 + grande * (1 - spinge(Math.min(1, k * 1.6))), [0xffffff], 0, 4));
      // Cade
      const mezza = Math.min(64, v.l * 0.11), lancia = (g, w, punta) => {
        Forme.poli(g, [[p.x - w, v.y - 6], [p.x, v.y - 6], [p.x, punta], [p.x - w * 0.5, punta - w]], 0xd8432c); Forme.poli(g, [[p.x, v.y - 6], [p.x + w, v.y - 6], [p.x + w * 0.5, punta - w], [p.x, punta]], 0x3a6fd0);
        Forme.poli(g, [[p.x - w * 0.56, v.y - 6], [p.x + w * 0.56, v.y - 6], [p.x + w * 0.28, punta - w * 0.6], [p.x, punta], [p.x - w * 0.28, punta - w * 0.6]], 0xffd45a); Forme.poli(g, [[p.x - w * 0.3, v.y - 6], [p.x + w * 0.3, v.y - 6], [p.x, punta - 4]], 0xffffff);
      };
      Effetti.fai('giro');
      const lato = b.a.fianco + 34;
      G.salta(lui, G.dentro(b.x + lato), b.y + 1, su, 170, 0.5, 1); G.salta(lei, G.dentro(b.x - lato), b.y + 1, su, 170, 0.5, 1);
      await G.metti('davanti', 100, (g, k) => lancia(g, mezza * 0.5, tra(v.y + 10, b.y, spinge(k))));
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xffffff, 0x14111c, 150);
      S.scossa(16);
      Object.assign(cielo, { alba: 1, buio: 0 });
      G.metti('davanti', 560, (g, k) => { const w = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65; if (w > 0.03) lancia(g, mezza * w * (1 + 0.08 * Math.sin(k * 60)), b.y + 2); });
      await G.fermo(170);
      // Lo schianto: la terra si apre, il cuore si allarga su tutta la stanza e due tagli lo passano da parte a parte
      Effetti.fai('schianto');
      S.scossa(22);
      G.crepe(b.x, b.y + 2, v.l * 0.62, { quante: 13, dura: 1200, colori: [0x2a1020, 0xffd45a] });
      G.metti('terra', 520, (g, k) => { const r = v.a * 0.62 * frena(Math.min(1, k * 1.5)), via = k > 0.55 ? (k - 0.55) / 0.45 : 0; cuore(g, p.x, p.y - 10, r, 0xd8432c, 0x3a6fd0); if (via) cuore(g, p.x, p.y - 10, r * Math.min(1, via * 1.15), 0xffe9b0, 0xffe9b0); });
      for (let i = 0; i < 4; i++) G.onda(b.x, b.y, v.l * (0.34 + i * 0.1), [0xffffff, [0xffd45a, 0xff7a4a, 0x7ab8ff, 0xffd45a][i]], { dura: 620, spesso: 18 - i * 3, dopo: i * 70 });
      G.sfregio(p.x, p.y, 30, v.l * 1.2, 40, C.rosso, { dura: 520 }); G.sfregio(p.x, p.y, -30, v.l * 1.2, 40, C.blu, { dura: 520 });
      G.bagliore(p.x, p.y, 110, C.oro, { dura: 460, punte: 8 });
      for (const [colori, verso] of [[C.rosso, -45], [C.blu, -135], [C.oro, -90]]) G.sprizza(p.x, b.y - 12, { quanti: 30, colori, forza: 460, peso: 520, verso, apertura: 80, dura: 1100, misura: 5, suolo: b.y + 6 });
      await G.pausa(170);
    },
  },
  /* Vespro: il rosone si accende uno spicchio alla volta, la campana suona, e davanti a ognuno si chiude un disco di luna */
  vespro: {
    fondale: (G, scena) => FONDALI.navata(G, scena.navata = { acceso: 0 }, [0x12142c, 0x3f5fb0, 0x9fb8f0, 0x1a1e3e, 0x9fb8f0]),
    async scena({ G, S, chi, bersagli, navata }) {
      chi.anima('attacco');
      Effetti.fai('evoca');
      G.bagliore(chi.x + 20, chi.y - 32, 26, C.ghiaccio, { dura: 460, punte: 6 });
      await G.metti('davanti', 460, (_, k) => { navata.acceso = k; });
      navata.acceso = 1;
      const v = G.vista, cy = v.y + v.a * 0.43;
      for (let i = 0; i < 3; i++) G.onda(v.cx, cy, v.l * 0.55, [0xffffff, 0x9fb8f0], { dura: 620, spesso: 9 - i * 2, schiaccia: 1, dopo: i * 130 });
      Effetti.fai('luce'); S.scossa(4);
      await G.pausa(200);
      Effetti.fai('scudo');
      bersagli.forEach((b, i) => {
        const { x, y } = b.petto;
        G.colonna(b.x, b.casa.y + 2, 30, [0x3f5fb0, 0x9fb8f0, 0xffffff], { dura: 520, dopo: i * 50 });
        G.metti('davanti', 700, (g, k) => { const r = 31 * comparsa(k, 0.25, 0.78); Forme.anello(g, x, y, r, 4, 0x3f5fb0); Forme.anello(g, x, y, r - 2, 2, 0xffffff); Forme.falce(g, x, y, r - 5, r - 5, -1.2, 1.2 + Math.PI * 0.35, 9 * Math.min(1, k * 4), [0x9fb8f0, 0xffffff]); }, i * 50 + 60);
        G.pulviscolo(b.x, b.y, { colori: C.ghiaccio, quanti: 7, alto: 56, dura: 800 });
      });
      await G.pausa(bersagli.length * 50 + 330);
    },
  },
  /* Litania: una candela dopo l'altra si accende sopra a ognuno, e quando ardono tutte la navata si riempie d'oro */
  litania: {
    fondale: (G, scena) => FONDALI.navata(G, scena.navata = { acceso: 0 }, [0x241608, 0xc4782c, 0xffd45a, 0x2e1c0c, 0xffd45a]),
    async scena({ G, S, chi, bersagli, navata }) {
      chi.anima('attacco');
      Effetti.fai('evoca');
      const passo = Math.min(110, 560 / bersagli.length), totale = passo * bersagli.length + 620;
      bersagli.forEach((b, i) => {
        const x = b.x, y = b.petto.y - 40;
        G.metti('davanti', totale - i * passo, (g, k, ms) => { const s = comparsa(k, 0.14, 0.88); g.fillStyle(0xf4e8cc); g.fillRect(Math.round(x - 3), Math.round(y - 4), 6, Math.round(16 * s)); g.fillStyle(0xb89a6a); g.fillRect(Math.round(x + 1), Math.round(y - 4), 2, Math.round(16 * s)); Forme.fiamma(g, x, y - 4, 20 * s, 11, ms, i * 2, C.fuoco); Forme.anello(g, x, y - 10, 19 * s, 2, 0xffd45a); }, i * passo);
        poi(G, S, i * passo, () => { Effetti.fai('parato'); navata.acceso = (i + 1) / bersagli.length; G.pulviscolo(b.x, b.y, { colori: C.oro, quanti: 8, alto: 62, dura: 760, segno: 'croce' }); });
      });
      await G.pausa(passo * bersagli.length + 120);
      navata.acceso = 1;
      Effetti.fai('sblocca'); Effetti.fai('luce');
      S.scossa(4);
      const v = G.vista;
      G.onda(v.cx, v.y + v.a * 0.43, v.l * 0.6, [0xffffff, 0xffd45a], { dura: 560, spesso: 13, schiaccia: 1 });
      for (const b of bersagli) { G.colonna(b.x, b.casa.y + 2, 40, C.oro, { dura: 560 }); G.bagliore(b.petto.x, b.petto.y, 28, C.oro, { dura: 320, punte: 6 }); }
      await G.pausa(380);
    },
  },
  /* Pelle di pietra: Rocco batte i pugni a terra, le lastre escono attorno a ognuno e gli si chiudono addosso con un colpo solo */
  pelleDiPietra: {
    fondale: G => FONDALI.vento(G, [0x2a2430, 0x4a424e, 0x3a323e, 0x1a161e, 0xb4bbcb], 0),
    async scena({ G, S, chi, bersagli }) {
      chi.anima('attacco');
      Effetti.fai('posa');
      await G.salta(chi, chi.x, chi.y, 30, 200);
      Effetti.fai('schianto');
      S.scossa(8);
      G.crepe(chi.x, chi.y + 2, G.vista.l * 0.5, { quante: 8, dura: 1000, colori: [0x0c0a10, 0xb4bbcb] });
      G.onda(chi.x, chi.y, 200, [0xffffff, 0x7c839c], { dura: 480, spesso: 12 });
      // Quattro lastre a testa: salgono, girano attorno e si stringono
      const chiude = 520;
      bersagli.forEach((b, i) => {
        const { x, y } = b.petto;
        G.punte(b.x, b.y, { quante: 5, largo: 62, alte: 40, dura: 380, colori: C.roccia, dopo: i * 35 });
        G.metti('davanti', chiude + 300 - i * 35, (g, k, ms) => {
          const q = Math.min(1, ms / (chiude - i * 35)), r = tra(44, 13, spinge(q)), via = ms > chiude - i * 35 + 160 ? 0.6 : 1;
          for (let n = 0; n < 4; n++) { const a = n * giro / 4 + (1 - q) * 2.6 + 0.78, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.9 + 6 * (1 - q), m = 11 * via; Forme.poli(g, [[X - m, Y - m * 0.7], [X + m * 0.6, Y - m], [X + m, Y + m * 0.5], [X - m * 0.5, Y + m]], 0x4a4f66); Forme.poli(g, [[X - m * 0.7, Y - m * 0.5], [X + m * 0.45, Y - m * 0.7], [X + m * 0.6, Y + m * 0.2], [X - m * 0.4, Y + m * 0.6]], n % 2 ? 0x7c839c : 0xb4bbcb); }
        }, i * 35);
      });
      await G.pausa(chiude);
      Effetti.fai('regge'); Effetti.fai('scudo');
      S.scossa(9);
      for (const b of bersagli) { G.bagliore(b.petto.x, b.petto.y, 34, C.roccia, { dura: 280 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 12, colori: C.roccia, forza: 200, peso: 520, dura: 620, misura: 5, suolo: b.y + 2 }); G.polvere(b.x, b.y, 28, C.polvere); }
      await G.fermo(70);
      await G.pausa(230);
    },
  },
  /* Scossa: tre colpi di tallone, ognuno più forte. Il pavimento fa un'onda, e chi ci sta sopra perde l'equilibrio */
  scossa: {
    fondale: G => FONDALI.vento(G, [0x241e2a, 0x3c3444, 0x302838, 0x16121a, 0xffb45a], 0),
    async scena({ G, S, chi, bersagli }) {
      const m = centro(bersagli), v = G.vista, y = m.terra + 4;
      for (let i = 0; i < 3; i++) {
        chi.anima('attacco');
        await G.salta(chi, chi.x, chi.y, 16 + i * 12, 150 + i * 30);
        Effetti.fai(i < 2 ? 'colpoForte' : 'schianto');
        S.scossa(4 + i * 4);
        G.onda(chi.x, chi.y, 130 + i * 90, [0xffffff, 0xffb45a], { dura: 420, spesso: 7 + i * 4, strato: 'terra' });
        G.polvere(chi.x, chi.y, 30 + i * 14, C.polvere);
      }
      // L'onda di lastre corre da lui a loro
      const lastre = 22, corre = 300, verso = m.x > chi.x ? 1 : -1, lungo = Math.max(120, Math.abs(m.x - chi.x) + 130);
      G.metti('davanti', corre + 260, (g, k, ms) => { for (let i = 0; i < lastre; i++) { const q = (ms - i / lastre * corre) / 230; if (q <= 0 || q >= 1) continue; const u = i / (lastre - 1), X = chi.x + verso * (20 + u * lungo), Y = tra(chi.y, y, Math.min(1, u * 1.15)) + 4, h = 52 * Math.sin(q * Math.PI) * (0.5 + u * 0.6); if (X < v.x || X > v.destra) continue; Forme.poli(g, [[X - 9, Y], [X - 7, Y - h], [X + 6, Y - h - 6], [X + 10, Y]], 0x4a4f66); Forme.poli(g, [[X - 5, Y], [X - 5, Y - h + 3], [X + 2, Y - h], [X + 2, Y]], 0xb4bbcb); } });
      await G.pausa(corre);
      Effetti.fai('esplode'); Effetti.fai('ritardo');
      G.negativo(0xffe9c4, 0x241e2a, 90);
      S.scossa(13);
      for (const b of bersagli) {
        b.colpito();
        G.crepe(b.x, b.y + 2, 90, { quante: 5, dura: 900, colori: [0x0c0a10, 0xffb45a] });
        G.sprizza(b.x, b.y, { quanti: 18, colori: C.roccia, forza: 330, peso: 640, verso: -90, apertura: 80, dura: 820, misura: 5, suolo: b.y + 4, sparsi: 16 });
        G.metti('davanti', 900, (g, k) => { for (let n = 0; n < 4; n++) { const a = n * giro / 4 + k * 11; Forme.stella(g, b.x + Math.cos(a) * 20, b.petto.y - 30 + Math.sin(a) * 6, k > 0.85 ? 3 : 7, C.oro); } });
      }
      await G.fermo(90);
      await G.pausa(100);
    },
  },
  /* Pollice verso: gli spalti aspettano, il pollice gira, e Livia cade sul condannato con tutte e due le lame */
  polliceVerso: {
    fondale: (G, scena) => FONDALI.spalti(G, scena.gesto = { giu: 0 }),
    async scena({ G, S, chi, b, gesto }) {
      Effetti.fai('attento');
      chi.anima('attacco');
      await G.pausa(190);
      const trema = 170;
      await G.metti('davanti', trema, (_, k) => { gesto.giu = -0.14 * Math.sin(k * 14) * (1 - k); });
      await G.metti('davanti', 170, (_, k) => { gesto.giu = Math.min(0.99, spinge(k)); });
      gesto.giu = 1;
      Effetti.fai('schianto');
      S.scossa(7);
      await G.fermo(80);
      const p = { ...b.petto }, alto = chi.y - G.vista.y + 60, x = G.dentro(b.x - b.a.fianco - 14);
      await G.salta(chi, tra(chi.x, x, 0.5), tra(chi.y, b.y, 0.5), alto, 200, 0, 0.5);
      G.metti('terra', 170, (g, k) => Forme.anello(g, b.x, b.y, 74 * (1 - k) + 14, 4, 0xe03a3c, 0.34));
      await G.pausa(150);
      chi.anima('attacco');
      for (const s of [-1, 1]) G.taglio(p.x + s * 46, G.vista.y, p.x - s * 10, b.y + 4, 24, C.sangue, { dura: 380 });
      await G.salta(chi, x, b.y + 1, alto, 110, 0.5, 1);
      chi.quota = 0;
      Effetti.fai('critico'); Effetti.fai('colpoForte');
      G.negativo(0xe03a3c, 0x1c060c, 110);
      S.scossa(12);
      G.sfregio(p.x, p.y, 62, 300, 26, C.sangue, { dura: 420 }); G.sfregio(p.x, p.y, -62, 300, 26, C.sangue, { dura: 420 });
      G.onda(b.x, b.y, 140, [0xffffff, 0xe03a3c], { dura: 460, spesso: 11 });
      G.sprizza(p.x, p.y, { quanti: 34, colori: C.sangue, forza: 320, dura: 760, misura: 4, suolo: b.y });
      await G.fermo(110);
      await G.pausa(60);
    },
  },
  /* Nessuno passa: Livia pianta una lama per terra. Una riga di luce taglia la stanza, e davanti alla squadra cade una grata */
  nessunoPassa: {
    fondale: (G, { chi }) => FONDALI.riflettore(G, [0x14182c, 0x2c3a68, 0x0c0f1e, 0xb09aff], chi.x, chi.y),
    async scena({ G, S, chi }) {
      const v = G.vista, amici = eroiIn(S), quante = D.ulti.nessunoPassa.vigila, da = Math.min(...amici.map(a => a.x)) - 24, a = Math.min(v.destra - 24, Math.max(...amici.map(q => q.x)) + 44), base = Math.max(...amici.map(q => q.y)) + 8, H = Math.min(120, base - v.y - 30), n = Math.max(6, Math.round((a - da) / 22));
      await G.salta(chi, chi.x, chi.y, 34, 220);
      chi.anima('attacco');
      G.taglio(chi.x + 18, v.y, chi.x + 18, chi.y + 2, 14, C.viola, { dura: 260 });
      Effetti.fai('parato');
      S.scossa(5);
      G.taglio(v.x, base + 2, v.destra, base + 2, 9, C.viola, { dura: 700, strato: 'terra' });
      G.onda(chi.x, chi.y, 110, [0xffffff, 0xb09aff], { dura: 420, spesso: 8 });
      await G.pausa(170);
      // Le sbarre cadono una dopo l'altra, poi le due traverse
      const cade = 330;
      G.metti('davanti', 1050, (g, k, ms) => {
        const via = ms > 830 ? (ms - 830) / 220 : 0;
        for (let i = 0; i < n; i++) { const q = Math.min(1, Math.max(0, (ms - i / n * 190) / 140)); if (!q || i / n < via) continue; const x = tra(da, a, i / (n - 1)), y = tra(v.y - H, base, spinge(q)); g.fillStyle(0x2a2f48); g.fillRect(Math.round(x) - 3, Math.round(y - H), 7, Math.round(H)); g.fillStyle(0xb4bbcb); g.fillRect(Math.round(x) - 2, Math.round(y - H), 3, Math.round(H)); Forme.poli(g, [[x - 5, y - H], [x, y - H - 12], [x + 6, y - H]], 0xb09aff); }
        if (ms > cade) for (const h of [0.28, 0.74]) { const l = tra(da - 8, a + 8, via); g.fillStyle(0x2a2f48); g.fillRect(Math.round(l), Math.round(base - H * h) - 4, Math.round(a + 8 - l), 8); g.fillStyle(0x8a90a8); g.fillRect(Math.round(l), Math.round(base - H * h) - 3, Math.round(a + 8 - l), 3); }
      });
      await G.pausa(cade);
      Effetti.fai('regge'); Effetti.fai('schianto');
      S.scossa(9);
      G.polvere((da + a) / 2, base, (a - da) / 2, C.polvere, { quanti: 13 });
      for (let i = 0; i < quante; i++) { const X = chi.x + (i - (quante - 1) / 2) * 24; G.metti('davanti', 560, (g, k) => { const s = comparsa(k, 0.2, 0.8); Forme.lama(g, X, chi.petto.y - 34, X, chi.petto.y - 34 - 34 * s, 9 * s, C.viola); }, 60 + i * 60); }
      await G.fermo(70);
      await G.pausa(340);
    },
  },
  /* Catasta: le braci si staccano da tutti e corrono verso uno solo. I ceppi si accatastano, e bruciano in un colpo */
  catasta: {
    fondale: G => FONDALI.fuoco(G),
    async scena({ G, S, chi, b }) {
      const nemici = inPiedi(S).filter(a => !a.eroe), v = G.vista, p = { ...b.petto };
      await G.attacca(chi);
      Effetti.fai('soffio');
      nemici.forEach((n, i) => { for (let k = 0; k < 6; k++) { const da = { x: n.petto.x + caso(-14, 14), y: n.petto.y + caso(-14, 14) }, a = { x: p.x + caso(-20, 20), y: b.y - 6 }, alto = caso(30, 90); G.metti('davanti', 380, (g, q) => { const { x, y } = curva(da, a, alto, spinge(q)); Forme.disco(g, x, y, 6, 0xc93a22); Forme.disco(g, x, y, 3, 0xffe08a); }, k * 26 + i * 20); } });
      // I ceppi, incrociati a due a due
      G.metti('davanti', 760, (g, k) => { const file = Math.min(5, Math.floor(k * 9)); for (let f = 0; f < file; f++) for (const s of [-1, 1]) { const y = b.y + 4 - f * 9; if (f % 2) { Forme.disco(g, b.x + s * 22, y - 4, 6, 0x5a3218); Forme.disco(g, b.x + s * 22, y - 4, 4, 0xc08a4c); } else { g.fillStyle(0x3a1e10); g.fillRect(Math.round(b.x) - 34, y - 8, 68, 8); g.fillStyle(0x7a4a24); g.fillRect(Math.round(b.x) - 34, y - 8, 68, 3); } } });
      for (let i = 0; i < 4; i++) { poi(G, S, 90 + i * 95, () => { Effetti.fai('posa'); S.scossa(2); }); }
      await G.pausa(560);
      Effetti.fai('fiamma');
      await G.fermo(90);
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xff8a2c, 0x2c0a14, 120);
      S.scossa(13);
      const alta = Math.max(150, b.y - v.y + 10);
      G.metti('davanti', 760, (g, k, ms) => { const s = Math.min(1, k * 7) * (1 - k * k); for (let n = -3; n <= 3; n++) Forme.fiamma(g, b.x + n * 14, b.y + 6 - Math.abs(n), (alta - Math.abs(n) * alta * 0.2) * s, 40, ms, n * 1.9, C.fuoco); });
      G.onda(b.x, b.y, 170, [0xffffff, 0xff8a2c], { dura: 520, spesso: 14 });
      G.sprizza(b.x, b.y - 20, { quanti: 54, colori: C.fuoco, forza: 330, peso: -120, verso: -90, apertura: 100, dura: 1150, misura: 4, sparsi: 26 });
      await G.pausa(150);
    },
  },
  /* Terra bruciata: Brando trascina la pala da una parte all'altra. Dove passa il pavimento si apre, e sotto è tutto acceso */
  terraBruciata: {
    fondale: G => FONDALI.vento(G, [0x1e0c10, 0x3a1416, 0x2c0f12, 0x140608, 0xe0562b], 0),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, m = centro(bersagli), y = m.terra + 6, x0 = G.dentro(Math.min(...bersagli.map(b => b.x)) - 70), x1 = G.dentro(Math.max(...bersagli.map(b => b.x)) + 60), corre = 360, solco = [];
      Effetti.fai('carica');
      await G.corri(chi, x0, y, 170, C.fuoco, 24);
      chi.anima('attacco');
      Effetti.fai('fiamma');
      G.metti('davanti', 1350, (g, k, ms) => { solco.forEach((s, i) => { const e = ms - s.t; if (e > 0) Forme.fiamma(g, s.x, y + 5, s.h * Math.min(1, e / 90) * (ms > 1100 ? Math.max(0, (1350 - ms) / 250) : 1), 24, ms, i * 1.3, C.fuoco); }); });
      for (let i = 0; i < 24; i++) solco.push({ x: tra(x0, x1, i / 23), t: i / 23 * corre, h: caso(20, 44) });
      for (const b of bersagli) poi(G, S, Math.max(0, (b.x - x0) / Math.max(1, x1 - x0) * corre), () => { b.colpito(); S.scossa(3); G.sprizza(b.x, b.y, { quanti: 10, colori: C.fuoco, forza: 230, verso: -90, apertura: 90, dura: 520 }); });
      await G.corri(chi, x1, y, corre, C.fuoco, 20);
      Effetti.fai('schianto');
      S.scossa(10);
      G.negativo(0xe0562b, 0x140608, 90);
      for (const b of bersagli) {
        G.crepe(b.x, b.y + 3, 110, { quante: 7, dura: 1200, colori: [0x140608, 0xff8a2c] });
        // Le braci che restano: un cerchio basso attorno ai piedi
        G.metti('davanti', 900, (g, k, ms) => { const s = comparsa(k, 0.15, 0.85); for (let n = 0; n < 7; n++) { const a = n * giro / 7 + ms / 900; Forme.disco(g, b.x + Math.cos(a) * 28, b.y + 2 + Math.sin(a) * 9, 6 * s, 0xc93a22); Forme.disco(g, b.x + Math.cos(a) * 28, b.y + 1 + Math.sin(a) * 9, 3 * s, 0xffe08a); } });
      }
      G.sprizza(m.x, y, { quanti: 40, colori: C.fuoco, forza: 170, peso: -90, verso: -90, apertura: 120, dura: 1150, misura: 4, sparsi: 120 });
      await G.fermo(80);
      await G.pausa(260);
    },
  },
  /* Lama nel buio: si spegne tutto. Due occhi, un filo bianco sottile, e quando torna la luce il colpo c'è già stato */
  lamaNelBuio: {
    fondale: G => FONDALI.notte(G),
    async scena({ G, S, chi, b }) {
      const p = { ...b.petto }, v = G.vista, gradi = -28, r = gradi * Math.PI / 180, altri = inPiedi(S).filter(a => a !== chi);
      Effetti.fai('soffio');
      for (const a of altri) a.sprite.setTint(0x1c1c2a).setTintMode(Phaser.TintModes.FILL);
      G.sagoma(chi, [0x34507f, 0x1a2946], 220);
      chi.sprite.setAlpha(0); chi.ombra.setAlpha(0);
      await G.pausa(260);
      const X = b.x + b.a.fianco + 22, Y = p.y - 26;
      Effetti.fai('attento');
      await G.metti('davanti', 330, (g, k) => { const h = k < 0.2 ? k * 5 : k > 0.7 && k < 0.8 ? 0.1 : 1; for (const s of [-5, 5]) { Forme.poli(g, [[X + s - 4, Y], [X + s, Y - 3 * h], [X + s + 4, Y], [X + s, Y + 3 * h]], 0xc4dcf4); g.fillStyle(0xe03a3c); g.fillRect(X + s - 1, Y - 1, 2, 2); } });
      // Il taglio: una riga sola, da un lato all'altro
      const l = v.l * 0.62;
      Effetti.fai('fendente');
      G.metti('davanti', 330, g => Forme.lama(g, p.x - Math.cos(r) * l, p.y - Math.sin(r) * l, p.x + Math.cos(r) * l, p.y + Math.sin(r) * l, 3, [0xffffff]));
      chi.sprite.setPosition(G.dentro(b.x - b.a.fianco - 40), b.casa.y + 2);
      await G.pausa(330);
      chi.sprite.setAlpha(1); chi.ombra.setAlpha(1);
      chi.anima('fermo');
      for (const a of altri) if (a.sprite.active) a.tingi();
      Effetti.fai('critico'); Effetti.fai('schianto');
      G.negativo(0xe8f0ff, 0x0a0a12, 120);
      S.scossa(12);
      G.sfregio(p.x, p.y, gradi, l * 2, 32, C.sangue, { dura: 480 });
      G.bagliore(p.x, p.y, 64, C.ghiaccio, { dura: 340, punte: 6 });
      G.sprizza(p.x, p.y, { quanti: 40, colori: C.sangue, forza: 380, verso: gradi, apertura: 60, dura: 720, misura: 4, suolo: b.y });
      await G.fermo(130);
      await G.pausa(60);
    },
  },
  /* Mano lesta: Elio fa girare lo stiletto tra le dita, ogni giro una mano in più, e quando si ferma è già il suo turno */
  manoLesta: {
    fondale: (G, { chi }) => FONDALI.riflettore(G, [0x0e1626, 0x20345a, 0x0a0f1c, 0x9fd8ff], chi.x, chi.y),
    async scena({ G, S, chi }) {
      const p = { ...chi.petto }, x0 = chi.x, giri = 6;
      Effetti.fai('giro');
      G.metti('davanti', 640, (g, k) => { const r = tra(16, 46, frena(k)), n = 1 + Math.floor(k * giri); for (let i = 0; i < n; i++) { const a = i * giro / n + k * 16; Forme.lama(g, p.x + Math.cos(a) * r * 0.4, p.y + Math.sin(a) * r * 0.4, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 8, C.ghiaccio); } });
      for (let i = 0; i < 4; i++) {
        const dx = [18, -18, 12, 0][i];
        chi.anima('attacco');
        await G.corri(chi, x0 + dx, chi.casa.y, 90, C.ghiaccio, 18);
        Effetti.fai('fendente');
        G.falce(p.x + dx, p.y, 40, 26, i % 2 ? -1.04 : -2.1, i % 2 ? -4.14 : 1, 9, C.ghiaccio, { dura: 170 });
        await G.pausa(62);
      }
      Effetti.fai('parato'); Effetti.fai('anticipo');
      G.negativo(0xc4dcf4, 0x0e1626, 70);
      S.scossa(5);
      // Il filo: una riga di luce che corre lungo la lama, dal basso in alto
      G.metti('davanti', 520, (g, k) => { const h = 74, y = p.y + 14, s = comparsa(k, 0.15, 0.8), q = Math.min(1, k * 2.2); Forme.lama(g, p.x + 22, y, p.x + 22, y - h * s, 12 * s, C.acciaio); Forme.stella(g, p.x + 22, y - h * q, 12 * s, C.ghiaccio); });
      G.onda(chi.x, chi.y, 90, [0xffffff, 0x9fd8ff], { dura: 420, spesso: 8 });
      G.sprizza(p.x, p.y, { quanti: 18, colori: C.ghiaccio, forza: 230, dura: 500 });
      await G.pausa(360);
    },
  },

  // --- La gilda -----------------------------------------------------------
  /* Tramonto: il sole scende dietro al bersaglio, le ombre si allungano, e l'ultimo raggio diventa una freccia */
  tramonto: {
    fondale: (G, scena) => FONDALI.meriggio(G, scena.sole = { su: 1, forte: false }),
    async scena({ G, S, chi, b, sole }) {
      const tutti = inPiedi(S), p = { ...b.petto }, da = { x: chi.x + 20, y: chi.y - 34 };
      Effetti.fai('carica');
      chi.anima('attacco');
      G.metti('terra', 800, (g, k) => { const l = 150 * k; for (const a of tutti) { const f = a.a.fianco * 0.7; Forme.poli(g, [[a.x - f, a.y], [a.x + f, a.y], [a.x + f * 0.4 + l * 0.8, a.y + l * 0.2], [a.x - f * 0.8 + l * 0.8, a.y + l * 0.2]], 0x1c0808); } });
      G.metti('davanti', 620, (g, k) => { for (let i = 0; i < 9; i++) { const a = i * giro / 9 + k * 2, r = 66 * (1 - k) + 5; Forme.lama(g, da.x + Math.cos(a) * r * 1.5, da.y + Math.sin(a) * r * 1.5, da.x + Math.cos(a) * r, da.y + Math.sin(a) * r, 6, C.fuoco); } Forme.disco(g, da.x, da.y, 4 + 11 * k, 0xff9a3c); Forme.disco(g, da.x, da.y, 2 + 7 * k, 0xfff2c0); });
      await G.metti('davanti', 620, (_, k) => { sole.su = 1 - frena(k); });
      sole.su = 0;
      await G.fermo(80);
      chi.anima('attacco');
      Effetti.fai('freccia'); Effetti.fai('fiamma');
      G.taglio(da.x, da.y, p.x, p.y, 26, C.fuoco, { dura: 340 });
      await G.metti('davanti', 130, (g, k) => { const x = tra(da.x, p.x, k), y = tra(da.y, p.y, k); Forme.disco(g, x, y, 17, 0xd8602c); Forme.disco(g, x, y, 12, 0xff9a3c); Forme.disco(g, x, y, 7, 0xfff2c0); });
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xff9a3c, 0x32100f, 120);
      S.scossa(13);
      // Il sole che scoppia sul bersaglio, a cerchi pieni
      G.metti('davanti', 420, (g, k) => { const r = 78 * comparsa(k, 0.3, 0.45); for (const [c, m] of [[0xc93a22, 1], [0xff9a3c, 0.74], [0xfff2c0, 0.44]]) Forme.disco(g, p.x, p.y, r * m, c); });
      G.onda(b.x, b.y, 190, [0xffffff, 0xff9a3c], { dura: 520, spesso: 14 });
      G.sprizza(p.x, p.y, { quanti: 44, colori: C.fuoco, forza: 360, peso: 60, dura: 950, misura: 5, suolo: b.y });
      await G.fermo(110);
      await G.pausa(90);
    },
  },
  /* Fuoco greco: un'anfora si rompe in mezzo ai nemici, e la fiamma verde cammina sul pavimento da uno all'altro */
  fuocoGreco: {
    fondale: G => FONDALI.vento(G, [0x0c2420, 0x18463a, 0x12362e, 0x081814, 0x8fe08a], 0),
    async scena({ G, S, chi, bersagli }) {
      const VERDE = [0x1f8a5c, 0x8fe08a, 0xf0f5b0], m = centro(bersagli), da = { x: chi.x + 16, y: chi.y - 30 }, a = { x: m.x, y: m.terra };
      await G.attacca(chi);
      Effetti.fai('freccia');
      await G.metti('davanti', 340, (g, k) => { const { x, y } = curva(da, a, 90, k), r = k * 9, c = Math.cos(r), d = Math.sin(r), q = (X, Y) => [x + X * c - Y * d, y + X * d + Y * c]; Forme.poli(g, [q(-7, -6), q(-3, -13), q(3, -13), q(7, -6), q(5, 7), q(0, 12), q(-5, 7)], 0x8a4a24); Forme.poli(g, [q(-6, -2), q(6, -2), q(5, 3), q(-5, 3)], 0xe8a45c); });
      Effetti.fai('vetro'); Effetti.fai('fiamma');
      S.scossa(6);
      G.sprizza(a.x, a.y - 4, { quanti: 16, colori: [0x8a4a24, 0xe8a45c, 0x8fe08a], forza: 240, peso: 480, verso: -90, apertura: 140, dura: 600, suolo: a.y + 4 });
      // La macchia si allarga e su ogni punto si alza la fiamma
      const R = Math.max(80, ...bersagli.map(b => Math.abs(b.x - a.x) + 44)), lingue = Array.from({ length: 34 }, () => { const u = caso(-1, 1); return { u, y: caso(-10, 10), h: caso(26, 62), f: caso(0, 7) }; }).sort((p, q) => p.y - q.y);
      G.metti('terra', 1300, (g, k) => { const r = R * frena(Math.min(1, k / 0.3)) * (k > 0.85 ? (1 - k) / 0.15 : 1); Forme.disco(g, a.x, a.y + 4, r + 8, 0x0f5a40, 0.2); Forme.disco(g, a.x, a.y + 4, r, 0x1f8a5c, 0.17); });
      G.metti('davanti', 1200, (g, k, ms) => { for (const l of lingue) { const e = ms - Math.abs(l.u) * 330; if (e > 0) Forme.fiamma(g, a.x + l.u * R, a.y + 6 + l.y, l.h * Math.min(1, e / 90) * (k > 0.75 ? (1 - k) / 0.25 : 1), 23, ms, l.f, VERDE); } });
      for (const b of bersagli) poi(G, S, Math.abs(b.x - a.x) / R * 330, () => { b.colpito(); S.scossa(4); G.bagliore(b.petto.x, b.petto.y, 34, VERDE, { dura: 260 }); });
      await G.pausa(420);
      Effetti.fai('esplode');
      G.negativo(0x8fe08a, 0x081814, 90);
      S.scossa(9);
      for (const b of bersagli) G.sprizza(b.x, b.petto.y, { quanti: 16, colori: VERDE, forza: 240, peso: -90, dura: 900, misura: 4 });
      await G.fermo(70);
      await G.pausa(130);
    },
  },
  /* Bonaccia: le onde si abbassano fino a diventare una riga. Nessun rumore. Poi cade una goccia, e il mare spinge giù tutti */
  bonaccia: {
    fondale: (G, scena) => {
      const y = G.orizzonte, mare = scena.mare = { mosso: 1, fondo: 0 };
      return (g, ms, v) => { riempi(g, v, mare.fondo ? 0x0a1626 : 0x14304c); Forme.disco(g, v.cx, v.y + v.a * 0.38, 28, 0xc4dcf4); for (let i = 0; i < 3; i++) { const c = [0x1c4468, 0x163652, 0x10283e][i], Y = y - 40 + i * 20; for (let x = v.x; x < v.destra; x += 6) { const h = 13 * mare.mosso * Math.sin(x / 40 + ms / 300 * (i % 2 ? 1 : -1) + i); g.fillStyle(c); g.fillRect(x, Math.round(Y + h), 6, Math.round(v.sotto - Y - h)); g.fillStyle(0x4fc3e0); g.fillRect(x, Math.round(Y + h), 6, 2); } } suolo(g, v, y, 0x0c1e30, 0x4fc3e0); };
    },
    async scena({ G, S, chi, bersagli, mare }) {
      const m = centro(bersagli), v = G.vista;
      chi.anima('attacco');
      Effetti.fai('soffio');
      G.bagliore(chi.x + 18, chi.y - 30, 24, C.acqua, { dura: 420 });
      await G.metti('davanti', 520, (_, k) => { mare.mosso = 1 - frena(k); });
      mare.mosso = 0; mare.fondo = 1;
      await G.pausa(150);
      const y = m.terra;
      await G.metti('davanti', 200, (g, k) => { const Y = tra(v.y, y, spinge(k)); Forme.disco(g, m.x, Y, 6, 0x4fc3e0); Forme.poli(g, [[m.x - 4, Y - 3], [m.x, Y - 16], [m.x + 4, Y - 3]], 0x4fc3e0); Forme.disco(g, m.x - 1, Y - 1, 2, 0xffffff); });
      Effetti.fai('ritardo'); Effetti.fai('schianto');
      G.negativo(0xbfeaf6, 0x0a1626, 100);
      S.scossa(9);
      for (let i = 0; i < 4; i++) G.onda(m.x, y, 260, [0xffffff, 0x4fc3e0], { dura: 760, spesso: 10 - i * 2, dopo: i * 90, strato: 'terra' });
      for (const b of bersagli) {
        b.colpito();
        // L'acqua gli arriva alle ginocchia e lo tiene lì
        G.metti('davanti', 860, (g, k) => { const s = comparsa(k, 0.2, 0.8), r = b.a.fianco + 18; for (const [d, c, q] of [[0, 0x1f6f9c, 1], [4, 0x4fc3e0, 0.7]]) Forme.anello(g, b.x, b.y - d - 6 * s, r * q * s + 4, 6 * s, c, 0.36); Forme.anello(g, b.x, b.petto.y - 4, r * 0.8 * s, 3 * s, 0xffffff, 0.3); });
        G.sprizza(b.x, b.y, { quanti: 14, colori: C.acqua, forza: 220, verso: -90, apertura: 80, dura: 700, suolo: b.y + 2 });
      }
      await G.fermo(80);
      await G.pausa(220);
    },
  },
  /* Alta marea: l'acqua sale dal pavimento fino al petto di tutti, l'àncora cade davanti a Marina, e resta una bolla a testa */
  altaMarea: {
    fondale: G => FONDALI.mare(G),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, sale = 620, cima = Math.min(...bersagli.map(b => b.petto.y)) - 6;
      chi.anima('attacco');
      Effetti.fai('evoca'); Effetti.fai('soffio');
      G.metti('davanti', sale + 420, (g, k, ms) => {
        const su = ms < sale ? frena(ms / sale) : 1 - (ms - sale) / 420, Y = tra(v.sotto, cima, su);
        for (let x = v.x; x < v.destra; x += 6) { const y = Math.round(Y + 5 * Math.sin(x / 26 + ms / 130) + 3 * Math.sin(x / 11 - ms / 90)); if (y >= v.sotto) continue; g.fillStyle(0xffffff); g.fillRect(x, y, 6, 3); g.fillStyle(0x4fc3e0); g.fillRect(x, y + 3, 6, 6); g.fillStyle(0x1f6f9c); g.fillRect(x, y + 9, 6, 4); }
        // Sotto il pelo dell'acqua solo correnti sparse: chi c'è dentro si deve vedere
        for (let f = 1, y = Y + 24; y < v.sotto; f++, y += 13) for (let x = v.x - 60 + (f * 37 + ms / 9 * (f % 2 ? 1 : -1)) % 60; x < v.destra; x += 60) { g.fillStyle(f % 2 ? 0x1f6f9c : 0x4fc3e0); g.fillRect(Math.round(x), Math.round(y), f % 2 ? 24 : 14, 2); }
      });
      for (const b of bersagli) G.pulviscolo(b.x, b.y, { colori: [0xffffff, 0x9fe0f0], quanti: 10, alto: 60, dura: sale });
      await G.pausa(sale - 140);
      // L'àncora
      const X = G.dentro(chi.x + 30), forma = (g, y) => { g.fillStyle(0x4a4f66); g.fillRect(X - 3, Math.round(y - 52), 6, 50); g.fillRect(X - 13, Math.round(y - 42), 26, 5); Forme.anello(g, X, y - 57, 8, 3, 0xb4bbcb); Forme.falce(g, X, y - 18, 24, 20, 0.1, Math.PI - 0.1, 9, [0x4a4f66, 0xb4bbcb]); };
      await G.metti('davanti', 140, (g, k) => forma(g, tra(v.y, chi.y + 4, spinge(k))));
      G.metti('davanti', 620, g => forma(g, chi.y + 4));
      Effetti.fai('schianto'); Effetti.fai('scudo');
      S.scossa(9);
      G.onda(X, chi.y, 170, [0xffffff, 0x4fc3e0], { dura: 520, spesso: 12 });
      G.sprizza(X, chi.y, { quanti: 28, colori: C.acqua, forza: 330, verso: -90, apertura: 110, dura: 820, misura: 4, suolo: chi.y + 6 });
      bersagli.forEach((a, i) => G.metti('davanti', 640, (g, k) => { const r = 32 * comparsa(k, 0.3, 0.85), { x, y } = a.petto; Forme.anello(g, x, y, r, 3, 0x4fc3e0); Forme.anello(g, x, y, r - 3, 2, 0xffffff); if (r > 12) Forme.falce(g, x, y, r - 7, r - 7, -2.7, -1.7, 5, [0xffffff]); }, i * 30));
      await G.fermo(60);
      await G.pausa(340);
    },
  },
  /* Rovi: due tralci pieni di spine corrono lungo il pavimento, si alzano attorno a ogni nemico e stringono */
  rovi: {
    fondale: G => FONDALI.vento(G, [0x101c18, 0x1e3a2c, 0x182c22, 0x0a120e, 0x5aa860], 0),
    async scena({ G, S, chi, bersagli }) {
      const LEGNO = [0x1c3a24, 0x3f7a3c, 0x7fb04a], spina = (g, p, k) => Forme.poli(g, [[p.x - 3, p.y], [p.x + (k % 4 === 1 ? 5 : -5), p.y - 9], [p.x + 3, p.y]], 0xd86a9a);
      chi.anima('attacco');
      Effetti.fai('evoca'); Effetti.fai('erba');
      const da = { x: chi.x + 10, y: chi.y }, corre = 380;
      bersagli.forEach((b, i) => { for (const s of [-1, 1]) G.metti('davanti', 1150, (g, k, ms) => cordone(g, da, { x: b.x + s * 18, y: b.y + 3 + s * 2 }, 10 + s * 12 + i * 5, Math.min(1, ms / corre), 9 * (k > 0.82 ? (1 - k) / 0.18 : 1) + 1, LEGNO, (p, n) => spina(g, p, n))); });
      await G.pausa(corre);
      // Si avvolgono: quattro giri dal basso in alto, prima larghi e poi stretti
      const stringe = 420;
      bersagli.forEach((b, i) => {
        Effetti.fai('erba');
        G.metti('davanti', 780, (g, k, ms) => { const q = Math.min(1, ms / stringe), r = (b.a.fianco + 18) * (ms > stringe ? 0.72 : 1.1 - q * 0.1), via = k > 0.85 ? (1 - k) / 0.15 : 1; for (let n = 0; n < 4 * q; n++) { const y = b.y - 4 - n * 13; Forme.falce(g, b.x, y, r, 8, Math.PI * 1.02, -0.06, 8 * via, LEGNO); Forme.falce(g, b.x, y, r, 8, 0, Math.PI, 8 * via, LEGNO); for (const u of [0.3, 1.2, 2.1, 2.9]) spina(g, { x: b.x + Math.cos(u) * r, y: y + Math.sin(u) * 8 }, Math.round(u * 3)); } });
      });
      await G.pausa(stringe);
      Effetti.fai('schianto');
      G.negativo(0x8fe08a, 0x101c18, 90);
      S.scossa(9);
      for (const b of bersagli) { b.colpito(); for (let i = 0; i < 3; i++) G.sfregio(b.petto.x, b.petto.y - 14 + i * 14, [-18, 14, -10][i], 90, 9, [0xa84a7a, 0xffb4d0, 0xffffff], { dura: 320 }); G.sprizza(b.petto.x, b.petto.y, { quanti: 20, colori: [...LEGNO, 0xd86a9a], forza: 260, dura: 760, misura: 4, suolo: b.y }); }
      await G.fermo(80);
      await G.pausa(130);
    },
  },
  /* Sottobosco: le felci crescono attorno a ognuno, le foglie cadono piano, e il verde sale dai piedi */
  sottobosco: {
    fondale: (G, scena) => FONDALI.prato(G, scena.prato = { su: 0.3 }),
    async scena({ G, S, chi, bersagli, prato }) {
      const v = G.vista;
      chi.anima('attacco');
      Effetti.fai('evoca');
      G.metti('davanti', 700, (_, k) => { prato.su = 0.3 + 0.38 * k; });
      G.onda(chi.x, chi.y, v.l * 0.7, [0x8fe08a, 0x2f7a44], { dura: 640, spesso: 13, strato: 'terra' });
      bersagli.forEach((b, i) => {
        const y = b.casa.y + 4;
        G.metti('davanti', 1150 - i * 50, (g, k, ms) => { const s = comparsa(k, 0.32, 0.86); for (const lato of [-1, 1]) for (let n = 0; n < 3; n++) { const X = b.x + lato * (12 + n * 9), h = (34 - n * 7) * s, piega = lato * (8 + n * 5) * s + Math.sin(ms / 260 + n) * 2; Forme.lama(g, X, y, X + piega, y - h, 6, [0x1c5434, 0x3f9a5c]); for (let q = 1; q < 4; q++) { const x = X + piega * q / 4, Y = y - h * q / 4; Forme.lama(g, x, Y, x + 9 * s, Y - 5, 4, [0x5aa860]); Forme.lama(g, x, Y, x - 9 * s, Y - 5, 4, [0x5aa860]); } } }, i * 50);
        poi(G, S, i * 50 + 220, () => { Effetti.fai('erba'); G.pulviscolo(b.x, y, { colori: [0x8fe08a, 0xffffff, 0x5aa860], quanti: 14, alto: 72, dura: 900, segno: 'croce' }); G.bagliore(b.petto.x, b.petto.y, 26, C.verde, { dura: 300 }); });
      });
      const foglie = Array.from({ length: 30 }, () => ({ x: caso(v.x, v.destra), da: caso(0, 0.45), f: caso(0, 6), c: [0x5aa860, 0x8fe08a, 0xc4ec8a][Math.floor(caso(0, 3))] }));
      G.metti('davanti', 1400, (g, k, ms) => { for (const p of foglie) { const q = (k - p.da) / 0.55; if (q <= 0 || q >= 1) continue; const x = p.x + Math.sin(ms / 210 + p.f) * 18, y = tra(v.y, v.sotto, q), a = Math.sin(ms / 210 + p.f) * 6; Forme.lama(g, x - 6, y - a / 2, x + 6, y + a / 2, 6, [p.c]); } });
      await G.pausa(560);
      Effetti.fai('cura'); Effetti.fai('sblocca');
      S.scossa(2);
      await G.pausa(360);
    },
  },
  /* Fulmine a ciel sereno: una notte senza neanche una nuvola. Tullio fischietta, e le saette cadono dal nulla, una per volta */
  cieloSereno: {
    fondale: (G, scena) => {
      const cielo = scena.cielo = { lampo: false }, y = G.orizzonte, stelle = Array.from({ length: 46 }, () => [Math.random(), Math.random(), Math.random() < 0.2 ? 3 : 2]);
      return (g, ms, v) => {
        const { lampo } = cielo, mx = v.x + v.l * 0.5, my = v.y + v.a * 0.38;
        riempi(g, v, lampo ? 0xffffff : 0x1a2c5c);
        if (!lampo) for (const [u, w, m] of stelle) { g.fillStyle(0xc4d4f4); g.fillRect(Math.round(v.x + u * v.l), Math.round(v.y + w * (y - v.y - 40)), m, m); }
        Forme.disco(g, mx, my, 26, lampo ? 0xfff07a : 0xf4e8b0); if (!lampo) for (const [dx, dy, r] of [[-8, -6, 5], [7, 3, 7], [-5, 10, 4]]) Forme.disco(g, mx + dx, my + dy, r, 0xd8c88a);
        for (let i = 0; i < 6; i++) Forme.disco(g, v.x + (i + 0.5) / 6 * v.l, y + 8, 60, lampo ? 0xb0b8d8 : 0x14304a, 0.42);
        suolo(g, v, y, lampo ? 0x8a90a8 : 0x10243a, lampo ? 0xfff07a : 0x4f7ab0);
      };
    },
    async scena({ G, S, chi, bersagli, cielo }) {
      const v = G.vista, colpi = D.ulti.cieloSereno.colpi;
      chi.anima('attacco');
      Effetti.fai('attento');
      G.onda(chi.x + 18, chi.y - 36, 40, [0xffffff], { dura: 420, spesso: 3, schiaccia: 1 });
      await G.pausa(330);
      for (let i = 0; i < colpi; i++) {
        const b = bersagli[i % bersagli.length], p = b.petto, ultimo = i === colpi - 1;
        if (!G.fermi) { cielo.lampo = true; poi(G, S, 45, () => { cielo.lampo = false; }); }
        folgora(G, p.x + caso(-24, 24), v.y, p.x, b.y, { largo: ultimo ? 30 : 17 + i * 2, dura: ultimo ? 420 : 240, scarto: 16 });
        Effetti.fai(ultimo ? 'schianto' : 'colpoForte');
        b.colpito();
        S.scossa(ultimo ? 12 : 5);
        G.crepe(b.x, b.y + 2, 60, { quante: 4, dura: 700, colori: [0x14241c, 0xfff07a] });
        G.bagliore(p.x, p.y, 36, C.fulmine, { dura: 220 });
        G.sprizza(p.x, b.y - 4, { quanti: 11, colori: C.fulmine, forza: 260, verso: -90, apertura: 140, dura: 460, suolo: b.y });
        if (!ultimo) await G.pausa(170 - i * 20);
      }
      G.negativo(0xfff07a, 0x1a1c3a, 100);
      await G.fermo(90);
      await G.pausa(110);
    },
  },
  /* Alta tensione: Tullio si carica. Cinque sfere gli girano attorno, le saette passano dall'una all'altra, poi gli entrano addosso */
  altaTensione: {
    fondale: (G, scena) => FONDALI.burrasca(G, scena.cielo = { lampo: false }),
    async scena({ G, S, chi, cielo }) {
      const p = { ...chi.petto }, v = G.vista, n = D.ulti.altaTensione.tuoni, stato = { r: 0, quante: 0 }, posto = (i, ms) => { const a = i * giro / n + ms / 330; return [p.x + Math.cos(a) * stato.r, p.y + Math.sin(a) * stato.r * 0.62]; };
      chi.anima('attacco');
      Effetti.fai('carica');
      let forme = null, cambia = 0;
      G.metti('davanti', 1100, (g, k, ms) => {
        if (!stato.quante) return;
        if (ms > cambia) { cambia = ms + 70; forme = Array.from({ length: stato.quante }, (_, i) => spezzata(...posto(i, ms), ...posto((i + 1) % stato.quante, ms), 7)); }
        for (const f of forme || []) saetta(g, f, 5, [0xe8a02c, 0xfff07a]);
        for (let i = 0; i < stato.quante; i++) { const [x, y] = posto(i, ms); Forme.disco(g, x, y, 9, 0xe8a02c); Forme.disco(g, x, y, 6, 0xfff07a); Forme.disco(g, x, y, 3, 0xffffff); }
      });
      stato.r = 52;
      for (let i = 1; i <= n; i++) { stato.quante = i; Effetti.fai('parato'); folgora(G, p.x + caso(-90, 90), v.y, p.x, p.y - 8, { largo: 8 + i * 2, dura: 170 }); S.scossa(2 + i); if (!G.fermi) { cielo.lampo = true; poi(G, S, 40, () => { cielo.lampo = false; }); } await G.pausa(108); }
      await G.metti('davanti', 170, (_, k) => { stato.r = 52 * (1 - spinge(k)); });
      stato.quante = 0;
      Effetti.fai('schianto'); Effetti.fai('anticipo');
      G.negativo(0xfff6b0, 0x1a1c3a, 90);
      S.scossa(9);
      G.bagliore(p.x, p.y, 72, C.fulmine, { dura: 380, punte: 8 });
      G.onda(chi.x, chi.y, 130, [0xffffff, 0xfff07a], { dura: 460, spesso: 10 });
      for (let i = 0; i < 6; i++) { const a = i * giro / 6 + 0.3; folgora(G, p.x, p.y, p.x + Math.cos(a) * 74, p.y + Math.sin(a) * 60, { largo: 9, dura: 300 }); }
      await G.fermo(70);
      await G.pausa(260);
    },
  },
  /* Vendemmia: una luna rossa, una falce più grande di lei, e un solo giro che passa per tutti. Le spore cadono come acini */
  vendemmia: {
    fondale: G => { const y = G.orizzonte, viti = Array.from({ length: 13 }, (_, i) => [(i + 0.5) / 13, caso(26, 44)]); return (g, ms, v) => { riempi(g, v, 0x24122c); Forme.disco(g, v.cx, v.y + v.a * 0.42, 56, 0x8a2a48); Forme.disco(g, v.cx, v.y + v.a * 0.42, 48, 0xe0705a); for (const [u, h] of viti) { const x = v.x + u * v.l; g.fillStyle(0x120818); g.fillRect(Math.round(x) - 2, Math.round(y - h), 4, Math.round(h) + 2); for (const [dx, dy] of [[-9, 0], [0, -6], [9, 1], [-4, 9], [6, 11]]) Forme.disco(g, x + dx, y - h + dy, 8, 0x120818); } suolo(g, v, y, 0x180c1e, 0x8a5ab0); }; },
    async scena({ G, S, chi, bersagli }) {
      const m = centro(bersagli), v = G.vista, R = Math.max(110, ...bersagli.map(b => Math.abs(b.x - m.x) + 60)), UVA = [0x54347a, 0xa84ab0, 0xe8b0f0];
      Effetti.fai('carica');
      chi.anima('attacco');
      // La falce si alza dietro a tutti
      G.metti('davanti', 420, (g, k) => { const s = frena(k), x = chi.x + 6, y = chi.y - 24; Forme.lama(g, x, y + 26, x + 12, y - 66 * s, 6, [0x5a3218, 0xa4683a]); Forme.falce(g, x - 14, y - 58 * s, 38 * s, 30 * s, -0.5, -2.9, 15 * s, C.acciaio); });
      await G.pausa(420);
      await G.corri(chi, G.dentro(m.x - R * 0.7), m.terra + 4, 120, UVA, 18);
      Effetti.fai('giro'); Effetti.fai('fendente');
      chi.anima('attacco');
      G.falce(m.x, m.y + 6, R, R * 0.42, Math.PI * 0.95, Math.PI * 0.95 - giro * 0.98, 34, C.acciaio, { dura: 460 });
      G.falce(m.x, m.y + 10, R * 0.86, R * 0.34, Math.PI * 0.9, Math.PI * 0.9 - giro * 0.94, 18, UVA, { dura: 460, dopo: 40 });
      [...bersagli].sort((a, b) => b.x - a.x).forEach((b, i) => poi(G, S, 40 + i * 45, () => { b.colpito(); S.scossa(4); G.sfregio(b.petto.x, b.petto.y, -12, 130, 12, C.acciaio, { dura: 260 }); }));
      await G.pausa(250);
      Effetti.fai('schianto');
      G.negativo(0xe8b0f0, 0x24122c, 100);
      S.scossa(11);
      for (const b of bersagli) {
        const acini = Array.from({ length: 9 }, (_, i) => ({ vx: caso(-80, 80), vy: caso(-230, -90), r: caso(4, 7), c: UVA[i % 2] }));
        G.metti('davanti', 760, (g, k, ms) => { const t = ms / 1000; for (const a of acini) { const x = b.petto.x + a.vx * t, y = Math.min(b.y + 3, b.petto.y + a.vy * t + 380 * t * t), r = k > 0.85 ? a.r * 0.5 : a.r; Forme.disco(g, x, y, r, a.c); Forme.disco(g, x - 1, y - 1, r * 0.35, 0xffffff); } });
        G.onda(b.x, b.y, 80, [0xffffff, 0xa84ab0], { dura: 420, spesso: 8 });
      }
      G.taglio(v.x, m.y + 14, v.destra, m.y - 14, 12, C.acciaio, { dura: 380 });
      await G.fermo(100);
      await G.pausa(90);
    },
  },
  /* Linfa rubata: Nerina pianta gli aghi. La linfa esce dai nemici a gocce, corre nei tralci e arriva a chi sta con lei */
  linfaRubata: {
    fondale: G => FONDALI.sottobosco(G),
    async scena({ G, S, chi, bersagli }) {
      const amici = eroiIn(S), nodo = { x: chi.x + 14, y: chi.petto.y - 30 }, LINFA = [0x2f7a44, 0x8fe08a, 0xf0f5b0], beve = 520;
      await G.attacca(chi);
      Effetti.fai('freccia');
      bersagli.forEach((b, i) => {
        G.taglio(chi.x + 14, chi.petto.y, b.petto.x, b.petto.y, 6, C.spore, { dura: 220, dopo: i * 30 });
        poi(G, S, 100 + i * 30, () => { b.colpito(); G.bagliore(b.petto.x, b.petto.y, 22, C.spore, { dura: 200 }); });
        // I tralci portano la linfa fino a lei
        const p = { ...b.petto }, alto = 26 + i * 12;
        G.metti('davanti', beve + 340, (g, k, ms) => { const e = ms - 120; if (e < 0) return; cordone(g, p, nodo, alto, Math.min(1, e / 160), 6 * (k > 0.8 ? (1 - k) / 0.2 : 1) + 1, [0x1c5434, 0x3f9a5c]); for (let n = 0; n < 5; n++) { const q = (e - 130 - n * 70) / 260; if (q > 0 && q < 1) { const c = curva(p, nodo, alto, q); Forme.disco(g, c.x, c.y, 7, 0x8fe08a); Forme.disco(g, c.x - 1, c.y - 1, 3, 0xf0f5b0); } } }, i * 30);
      });
      Effetti.fai('soffio');
      G.metti('davanti', beve + 200, (g, k) => { const r = 5 + 15 * k; Forme.disco(g, nodo.x, nodo.y, r + 2, 0x2f7a44); Forme.disco(g, nodo.x, nodo.y, r, 0x8fe08a); Forme.disco(g, nodo.x - r * 0.3, nodo.y - r * 0.3, r * 0.3, 0xffffff); });
      await G.pausa(beve + 200);
      Effetti.fai('schianto'); Effetti.fai('cura');
      G.negativo(0x8fe08a, 0x1c1a2c, 90);
      S.scossa(7);
      G.sprizza(nodo.x, nodo.y, { quanti: 22, colori: LINFA, forza: 240, dura: 620 });
      for (const b of bersagli) { b.colpito(); G.sprizza(b.petto.x, b.petto.y, { quanti: 14, colori: [...C.spore, 0xa84a7a], forza: 230, dura: 620, suolo: b.y }); }
      amici.forEach((a, i) => { const p = { ...a.petto }; G.metti('davanti', 230, (g, k) => { const c = curva(nodo, p, 34, k); Forme.disco(g, c.x, c.y, 8, 0x3f9a5c); Forme.disco(g, c.x, c.y, 5, 0xc4ec8a); }, i * 25); poi(G, S, 230 + i * 25, () => { G.bagliore(p.x, p.y, 24, C.verde, { dura: 260 }); G.pulviscolo(a.x, a.y, { colori: LINFA, quanti: 8, alto: 60, dura: 640, segno: 'croce' }); }); });
      await G.fermo(60);
      await G.pausa(260);
    },
  },
  /* Mandria: Juan parte, e dietro di lui non è solo. Le ombre degli altri cavalli attraversano tutta la lizza */
  mandria: {
    fondale: (G, scena) => FONDALI.lizza(G, scena.pista = { corre: 0, lampo: false }),
    async scena({ G, S, chi, bersagli, pista }) {
      const v = G.vista, m = centro(bersagli), fine = G.dentro(Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 40), via = 640;
      let galoppo = 0;
      chi.anima('attacco');
      Effetti.fai('posa');
      G.polvere(chi.x, chi.y, 34, C.polvere);
      await G.salta(chi, chi.x - 10, chi.y, 20, 230);
      G.metti('davanti', 1000, (_, k, ms) => { const passo = Math.min(50, ms - galoppo); galoppo = ms; pista.corre += passo * 0.9 * Math.min(1, ms / 200); });
      // Un cavallo in corsa, fatto di poche forme. f: a che punto è la falcata
      const cavallo = (g, x, y, s, f, colore, criniera) => {
        const q = (dx, dy) => [x + dx * s, y + dy * s], z = Math.sin(f), w = Math.cos(f);
        for (const [dx, l] of [[-15, z], [-10, -z], [11, w], [15, -w]]) Forme.poli(g, [q(dx - 2, -14), q(dx + 3, -14), q(dx + 2 + l * 11, 0), q(dx - 1 + l * 11, 0)], colore);
        Forme.poli(g, [q(-20, -26), q(-6, -29), q(14, -28), q(20, -20), q(12, -12), q(-14, -12), q(-21, -17)], colore);
        Forme.poli(g, [q(11, -27), q(21, -43), q(27, -44), q(36, -35), q(33, -31), q(25, -33), q(19, -17)], colore);
        Forme.poli(g, [q(9, -28), q(20, -46), q(23, -42), q(15, -26)], criniera); Forme.poli(g, [q(-19, -25), q(-36, -28 + z * 4), q(-32, -18 + z * 4), q(-19, -20)], criniera);
      };
      const branco = Array.from({ length: 11 }, (_, i) => ({ da: caso(0, 0.3) * via, y: tra(m.terra - 26, m.terra + 22, i / 10), s: 0.95 + i * 0.05, f: caso(0, 6), viola: i % 2 }));
      Effetti.fai('carica');
      G.metti('davanti', via + 330, (g, k, ms) => { for (const c of branco) { const x = v.x - 60 + (ms - c.da) / via * (v.l + 120) * 1.15; if (x > v.x - 60 && x < v.destra + 60) cavallo(g, x, c.y, c.s * 1.15, ms / 52 + c.f, c.viola ? 0x3a2c5c : 0x4c3a78, c.viola ? 0xffd45a : 0xfff07a); } });
      for (let i = 0; i < 6; i++) poi(G, S, i * 100, () => { Effetti.fai('posa'); S.scossa(4 + i); G.polvere(tra(v.x + 40, v.destra - 40, (i + 0.5) / 6), m.terra + 8, 46, C.polvere, { dura: 480 }); });
      const corsa = G.corri(chi, fine, m.terra + 4, 380, C.fulmine, 24);
      for (const b of bersagli) poi(G, S, 150 + Math.max(0, (b.x - v.x) / v.l) * 330, () => { b.colpito(); Effetti.fai('colpoForte'); G.bagliore(b.petto.x, b.petto.y, 34, C.oro, { dura: 220 }); G.sprizza(b.x, b.petto.y, { quanti: 14, colori: [...C.polvere, 0xffd45a], forza: 330, verso: -30, apertura: 80, dura: 600, suolo: b.y }); });
      await corsa;
      await G.pausa(190);
      pista.lampo = true; poi(G, S, 90, () => { pista.lampo = false; });
      Effetti.fai('schianto'); Effetti.fai('esplode');
      G.negativo(0xfff07a, 0x221a34, 110);
      S.scossa(14);
      G.crepe(m.x, m.terra + 3, v.l * 0.45, { quante: 9, dura: 1000, colori: [0x140f1e, 0xffd45a] });
      for (const b of bersagli) G.onda(b.x, b.y, 100, [0xffffff, 0xffd45a], { dura: 440, spesso: 10 });
      await G.fermo(100);
      await G.pausa(90);
    },
  },
  /* Nitrito: Juan si impenna e grida. La voce si vede: archi pieni che spingono indietro i nemici, e uno stendardo si alza su ognuno dei suoi */
  nitrito: {
    fondale: (G, scena) => FONDALI.lizza(G, scena.pista = { corre: 0, lampo: false }),
    async scena({ G, S, chi, bersagli, pista }) {
      const v = G.vista, amici = eroiIn(S), m = centro(bersagli);
      Effetti.fai('attento');
      G.polvere(chi.x, chi.y, 30, C.polvere);
      await G.salta(chi, chi.x, chi.y, 34, 260, 0, 0.5);
      chi.anima('attacco');
      const bocca_ = { x: chi.x + 26, y: chi.petto.y - 18 }, a = Math.atan2(m.y - bocca_.y, m.x - bocca_.x), lungo = Math.hypot(m.x - bocca_.x, m.y - bocca_.y) + 110;
      Effetti.fai('soffio'); Effetti.fai('ulti', { storto: 0 });
      if (!G.fermi) { pista.lampo = true; poi(G, S, 70, () => { pista.lampo = false; }); }
      for (let i = 0; i < 5; i++) G.metti('davanti', 480, (g, k) => { const r = 18 + lungo * frena(k); Forme.falce(g, bocca_.x, bocca_.y, r, r, a - 0.6, a + 0.6, 15 * (1 - k) + 3, i % 2 ? [0xe8902c, 0xffd45a] : [0xffd45a, 0xffffff]); }, i * 85);
      for (const b of bersagli) for (let i = 0; i < 3; i++) poi(G, S, 130 + i * 140, () => { b.colpito(); S.scossa(4 + i * 2); G.sprizza(b.x, b.y, { quanti: 6, colori: C.polvere, forza: 200, verso: a * 180 / Math.PI, apertura: 60, dura: 420, suolo: b.y + 2 }); });
      await G.pausa(440);
      await G.salta(chi, chi.casa.x, chi.casa.y, 34, 140, 0.5, 1);
      chi.quota = 0;
      Effetti.fai('schianto'); Effetti.fai('ritardo');
      S.scossa(10);
      G.crepe(chi.x, chi.y + 2, 130, { quante: 7, dura: 900, colori: [0x140f1e, 0xffd45a] });
      G.onda(chi.x, chi.y, 210, [0xffffff, 0xffd45a], { dura: 520, spesso: 13 });
      amici.forEach((q, i) => {
        const X = q.x - 12, base = q.y - 4, H = 66;
        G.metti('davanti', 640, (g, k, ms) => { const s = comparsa(k, 0.25, 0.85), y = base - H * s, onda = Math.sin(ms / 80 + i) * 3; g.fillStyle(0x3a2418); g.fillRect(Math.round(X) - 1, Math.round(y), 3, Math.round(H * s)); if (s > 0.3) { Forme.poli(g, [[X + 2, y], [X + 32 * s, y + 6 + onda], [X + 23 * s, y + 12 + onda], [X + 32 * s, y + 19 + onda], [X + 2, y + 24]], 0x9a2f3c); Forme.poli(g, [[X + 2, y + 9], [X + 20 * s, y + 11 + onda], [X + 20 * s, y + 15 + onda], [X + 2, y + 15]], 0xffe08a); } }, i * 35);
        poi(G, S, i * 35 + 120, () => G.pulviscolo(q.x, q.y, { colori: C.oro, quanti: 7, alto: 54, dura: 560 }));
      });
      Effetti.fai('buff');
      await G.fermo(70);
      await G.pausa(340);
    },
  },
  /* Requiem: la campana a morto dà tre colpi. Al primo escono le lapidi, al secondo si aprono le fosse e ne sale di che curare i vivi,
     al terzo chi era a terra è di nuovo in piedi, pallido, e i nemici hanno sentito anche loro */
  requiem: {
    fondale: (G, scena) => FONDALI.camposanto(G, scena.notte = { tocco: -999 }),
    async scena({ G, S, chi, bersagli, notte }) {
      const v = G.vista, nemici = nemiciIn(S), [scuro, medio, osso] = C.lutto, passo = Math.min(45, 220 / bersagli.length), H = Math.min(78, v.a * 0.24), mezzo = 330, x0 = v.x + v.l * 0.36, inizio = [...G.pezzi].find(p => p === G.sfondo);
      const tocca = forte => {
        Effetti.fai('regge'); Effetti.fai('posa');
        S.scossa(forte);
        notte.tocco = inizio?.passati ?? 0;
        G.onda(x0, v.y + H + 34, v.l * 0.6, [osso, medio], { dura: 460, spesso: 9, schiaccia: 1 });
      };
      chi.anima('attacco');
      // La campana, appesa in cima: a ogni mezzo giro un colpo
      G.metti('davanti', 1420, (g, k, ms) => { const giu = Math.min(1, ms / 150), via = ms > 1240 ? (ms - 1240) / 180 : 0, y = v.y + 40 - (H + 60) * (1 - frena(giu)) - (H + 60) * spinge(via); g.fillStyle(medio); g.fillRect(Math.round(x0) - 2, v.y, 4, Math.max(0, Math.round(y - v.y) + 2)); campana(g, x0, y, H, Math.sin((ms - 165) / mezzo * Math.PI + Math.PI / 2) * 0.42 * giu); });
      await G.pausa(165);
      tocca(3);
      // Le lapidi salgono dietro a ognuno, storte
      bersagli.forEach((b, i) => {
        const storta = (i % 2 ? 1 : -1) * 0.1, X = b.casa.x - 9, Y = b.casa.y - 3;
        G.metti('terra', 1250, (g, k) => {
          const h = 62 * (k < 0.14 ? frena(k / 0.14) : k > 0.88 ? (1 - k) / 0.12 : 1), p = (a, q) => [X + a - storta * q, Y + Math.min(0, q + 62 - h)], forma = m => [p(-19 - m, 0), p(19 + m, 0), p(19 + m, -46 - m), p(11 + m, -58 - m), p(-11 - m, -58 - m), p(-19 - m, -46 - m)];
          if (h < 4) return;
          Forme.poli(g, forma(2), scuro); Forme.poli(g, forma(0), 0x8a7488); Forme.poli(g, [p(8, 0), p(19, 0), p(19, -46), p(11, -58), p(8, -58)], 0x64506a);
          if (h > 50) { Forme.poli(g, [p(-6, -30), p(-2, -30), p(-2, -52), p(-6, -52)], scuro); Forme.poli(g, [p(-12, -41), p(4, -41), p(4, -45), p(-12, -45)], scuro); }
        }, i * passo);
        G.polvere(b.casa.x, b.casa.y, 26, [0x4a3448, 0x7a5a74], { quanti: 6, misura: 0.7, dura: 380 });
      });
      await G.pausa(mezzo);
      tocca(5);
      Effetti.fai('evoca');
      bersagli.forEach((b, i) => {
        const { x, y } = b.casa, dopo = i * passo, giace = !b.vivo && b.sprite.visible;
        G.metti('terra', 800, (g, k) => { const s = k < 0.2 ? frena(k / 0.2) : k > 0.85 ? (1 - k) / 0.15 : 1; Forme.disco(g, x, y + 2, 35 * s, osso, 0.36); Forme.disco(g, x, y + 2, 32 * s, medio, 0.36); Forme.disco(g, x, y + 2, 28 * s, 0x0a040a, 0.36); }, dopo);
        // Le anime: una testa tonda e una coda che ondeggia, girano attorno e salgono
        G.metti('davanti', 760, (g, k, ms) => { for (let n = 0; n < 3; n++) { const q = k * 1.35 - n * 0.16; if (q <= 0 || q >= 1) continue; const dove = u => { const a = u * 7 + n * giro / 3; return [x + Math.cos(a) * 25, y - 72 * u + Math.sin(a) * 6]; }, r = 5 * Math.min(1, (1 - q) * 4); for (let j = 6; j >= 0; j--) { const [X, Y] = dove(Math.max(0, q - j * 0.03)); Forme.disco(g, X, Y, r * (1 - j / 8) + 1, medio); } for (let j = 5; j >= 0; j--) { const [X, Y] = dove(Math.max(0, q - j * 0.03)); Forme.disco(g, X, Y, r * (1 - j / 7), j ? osso : 0xffffff); } } }, dopo + 60);
        if (giace) {                          // chi era a terra: prima le mani, poi si alza al contrario di come è caduto
          for (const lato of [-1, 1]) G.metti('davanti', 620, (g, k) => mano(g, x + lato * 24, y + 6, 40 * comparsa(k, 0.25, 0.75), -lato * 6, C.lutto, k), dopo);
          poi(G, S, dopo + 130, () => { b.gelido?.(true); b.sprite.setTint(osso).setTintMode(Phaser.TintModes.FILL); b.sorgi(); });
        }
      });
      await G.pausa(mezzo);
      Effetti.fai('soffio');
      await G.pausa(mezzo - 40);
      tocca(9);
      Effetti.fai('schianto'); Effetti.fai('cura');
      G.negativo(osso, 0x2e1a2c, 110);
      G.onda(chi.x, chi.casa.y, v.l * 0.9, [osso, medio], { dura: 620, spesso: 16 });
      for (const b of bersagli) G.pulviscolo(b.casa.x, b.casa.y, { colori: [osso, medio], quanti: 10, alto: 64, dura: 760, segno: 'croce' });
      // Su ogni nemico cade un velo
      nemici.forEach(n => {
        n.colpito();
        const { x, y } = n.casa, l = n.a.fianco + 12, alto = n.a.piedi[1] + 16;
        G.metti('davanti', 460, (g, k) => { const giu = frena(Math.min(1, k / 0.35)), via = spinge(Math.max(0, (k - 0.5) / 0.5)), cima = y - alto * (1 - via); for (let i = 0; i < 5; i++) { const X = x + (i - 2) * l * 0.42, h = alto * giu * (1 - via) * (i % 2 ? 0.84 : 1), w = l * 0.24; if (h < 3) continue; for (const [c, m] of [[medio, 1.5], [scuro, 0]]) Forme.poli(g, [[X - w * 0.7 - m, cima - m], [X + w * 0.7 + m, cima - m], [X + w + m, cima + h], [X, cima + h + 7 + m], [X - w - m, cima + h]], c); } });
        G.onda(x, y, 54, [osso, medio], { dura: 420, spesso: 7 });
      });
      await G.fermo(90);
      await G.pausa(260);
      for (const b of bersagli) if (!b.vivo && b.sprite.active) b.tingi();
    },
  },
  /* Blood Curse: la luna si copre. Dalla campana cade il sangue, per terra si chiude un cerchio, e su ognuno dei suoi scende un segno: gli entra nell'arma, e da lì cola */
  bloodCurse: {
    fondale: (G, scena) => FONDALI.eclissi(G, scena.eclissi = { su: 0, da: 0 }),
    async scena({ G, S, chi, bersagli, eclissi }) {
      const v = G.vista, m = centro(bersagli), [scuro, medio, chiaro] = C.maleficio, R = Math.min(v.l * 0.45, Math.max(96, ...bersagli.map(b => Math.abs(b.casa.x - m.x) + 40))), passo = Math.min(70, 300 / bersagli.length), da = bocca(chi), y = m.terra + 4, sfondo = G.sfondo;
      Effetti.fai('evoca'); Effetti.fai('regge');
      chi.anima('attacco');
      G.metti('davanti', 520, (_, k) => { eclissi.su = Math.min(0.99, k); }).then(() => { eclissi.da = sfondo?.passati ?? 0; eclissi.su = 1; });
      // Tre gocce, una dopo l'altra
      for (let i = 0; i < 3; i++) {
        G.metti('davanti', 150, (g, k) => { const Y = tra(da.y, chi.casa.y, spinge(k)); for (const [c, r] of [[scuro, 7], [medio, 5]]) { Forme.disco(g, da.x, Y, r, c); Forme.poli(g, [[da.x - r * 0.9, Y - r * 0.4], [da.x, Y - r * 2.6], [da.x + r * 0.9, Y - r * 0.4]], c); } }, 120 + i * 100);
        G.onda(da.x, chi.casa.y, 26 + i * 10, [chiaro, medio], { dura: 260, spesso: 4, dopo: 270 + i * 100 });
        poi(G, S, 270 + i * 100, () => Effetti.fai('ritardo'));
      }
      await G.pausa(420);
      // Il cerchio: si allarga, e dentro si tira una stella a sette punte, una riga alla volta
      Effetti.fai('fiamma');
      S.scossa(4);
      const dura = 760 + bersagli.length * passo, nodo = i => { const a = i * giro / 7 - 1.2; return [m.x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.88 * 0.32]; };
      G.metti('terra', dura, (g, k, ms) => {
        const s = frena(Math.min(1, ms / 260)), via = k > 0.86 ? (1 - k) / 0.14 : 1;
        Forme.disco(g, m.x, y, R * s, scuro, 0.32);
        Forme.anello(g, m.x, y, R * s, 9 * via, medio, 0.32); Forme.anello(g, m.x, y, R * s - 3, 3 * via, chiaro, 0.32);
        const righe = Math.max(0, (ms - 140) / 45);
        for (let i = 0; i < Math.min(7, righe); i++) { const [x0, y0] = nodo(i * 3 % 7), [x1, y1] = nodo((i * 3 + 3) % 7), q = Math.min(1, righe - i), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * 2 * via, ny = (x1 - x0) / l * 2 * via; Forme.poli(g, [[x0 + nx, y0 + ny], [tra(x0, x1, q) + nx, tra(y0, y1, q) + ny], [tra(x0, x1, q) - nx, tra(y0, y1, q) - ny], [x0 - nx, y0 - ny]], medio); }
      });
      await G.pausa(230);
      // Il segno: una goccia con un occhio chiuso. Cade, si ferma sopra alla testa, e va nell'arma
      const goccia = (g, x, Y, r) => { if (r < 2) return; for (const [c, n] of [[0x12050a, r + 3], [medio, r], [scuro, r * 0.62]]) { Forme.disco(g, x, Y, n, c); Forme.poli(g, [[x - n * 0.94, Y - n * 0.34], [x, Y - n * 2.3], [x + n * 0.94, Y - n * 0.34]], c); } Forme.lama(g, x - r * 0.55, Y, x + r * 0.55, Y, r * 0.5, [chiaro]); };
      bersagli.forEach((b, i) => {
        const testa = b.casa.y - b.a.piedi[1] - 16, x = b.casa.x, arma = bocca(b), dopo = i * passo;
        G.metti('davanti', 400, (g, k) => {
          const giu = Math.min(1, k / 0.35), entra = spinge(Math.max(0, (k - 0.68) / 0.32)), X = tra(x, arma.x, entra), Y = tra(tra(v.y + v.a * 0.27, testa, frena(giu)), arma.y, entra);
          if (giu < 1) Forme.lama(g, x, Math.max(v.y, Y - 90), x, Y, 9, C.maleficio);
          goccia(g, X, Y, 11 * (1 - entra * 0.6));
        }, dopo);
        poi(G, S, dopo + 400, () => {
          Effetti.fai('maledici'); b.colpito(); S.scossa(3);
          G.bagliore(arma.x, arma.y, 32, C.maleficio, { dura: 300, punte: 6 });
          G.taglio(arma.x, arma.y - 14, arma.x, b.casa.y + 2, 7, C.maleficio, { dura: 360 });
          G.sprizza(arma.x, arma.y, { quanti: 9, colori: [medio, chiaro, medio], forza: 110, peso: 520, dura: 620, misura: 4, suolo: b.casa.y + 3 });
        });
      });
      await G.pausa(bersagli.length * passo + 390);
      Effetti.fai('schianto'); Effetti.fai('rabbia');
      G.negativo(0xc02038, 0x12050a, 120);
      S.scossa(11);
      G.onda(m.x, y, R * 1.5, [chiaro, medio], { dura: 520, spesso: 15 });
      for (let i = 0; i < 7; i++) { const [x, Y] = nodo(i); G.punte(x, Y, { quante: 3, largo: 16, alte: 40, dura: 460, colori: [scuro, medio, chiaro] }); }
      G.sprizza(m.x, y, { quanti: 34, colori: [medio, chiaro, 0x8a1428], forza: 280, peso: -60, verso: -90, apertura: 120, dura: 900, misura: 5, sparsi: R * 0.8 });
      await G.fermo(100);
      await G.pausa(150);
    },
  },
});
