/* TRIONFI delle zone dalla settima in su, e delle sezioni in mezzo. Stesse regole di trionfi.js.
   I colori dei pezzi che stanno nello strato "dietro" sono quelli già spenti degli sfondi, così ciò che si muove sembra staccarsi dal disegno. Le coordinate degli elementi dello sfondo sono punti della stanza. */
const ORLO_ALTI = 0x110f18;                  // il contorno degli sfondi
const tassello = (g, x, y, l, a, colore) => { if (l > 0 && a > 0) { g.fillStyle(colore); g.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(a)); } };
// Una striscia dello stesso luogo in un altro momento, messa sopra allo sfondo. La si chiama con quanta se ne vede, da terra in su: da 0 a 1
function scorcioDi(S, stanza, x, largo) {
  const v = S.regia.vista, strati = [0, 1].map(i => {
    const sotto = S.strati[i], o = S.add.image(sotto.x, sotto.y, ASPETTO.sfondo[i].fogli[stanza]).setOrigin(0).setScrollFactor(sotto.scrollFactorX, 1).setDepth(1 + i / 10).setVisible(false);
    S.regia.copie.add(o);
    return o;
  });
  return k => strati.forEach((o, i) => { const su = Math.round(tra(v.sotto, v.y, k)) - ASPETTO.sfondo[i].y; o.setVisible(k > 0).setCrop(Math.round(x - ASPETTO.sfondo[i].x), su, largo, Math.max(0, o.height - su)); });
}
// Lo sfondo intero diventa un altro, e gli scorci non servono più
function cambiaSfondo(S, stanza) { [0, 1].forEach(i => S.strati[i].setTexture(ASPETTO.sfondo[i].fogli[stanza])); }
// Le strisce che si alzano una dopo l'altra a partire da un punto. passo: millisecondi per ogni pixel di distanza; filo: il colore del bordo che sale
async function stendi(S, stanza, da, { passo = 1.4, dura = 380, larga = 14, filo }) {
  const G = S.regia, v = G.vista;
  if (G.fermi) return cambiaSfondo(S, stanza);
  const strisce = Array.from({ length: Math.ceil(v.l / larga) }, (_, i) => { const x = Math.round(v.x) + i * larga; return { x, dopo: Math.abs(x + larga / 2 - da) * passo + caso(0, 70), mostra: scorcioDi(S, stanza, x, larga) }; });
  await G.metti('dietro', Math.max(...strisce.map(s => s.dopo)) + dura, (g, _, ms) => { for (const s of strisce) { const k = frena(Math.max(0, Math.min(1, (ms - s.dopo) / dura))); if (k > 0 && !s.fatto) s.mostra(k); s.fatto = k >= 1; if (k > 0 && k < 1) tassello(g, s.x, tra(v.sotto, v.y, k) - 2, larga, 3, filo); } });
  cambiaSfondo(S, stanza);
}

Object.assign(TRIONFI, {
  // Il martelletto batte tre volte da solo: le sentenze volano per la sala, gli stendardi vengono giù. Le finestre e le ombre restano com'erano
  tribunale: {
    tinte: [0x232a40, 0x353f5e, 0x141826, 0xe0555a],
    async scena({ G, S, v }) {
      const banco = 97, batte = [330, 780, 1180], colpi = { a: -0.95 }, fogli = [], suolo = v.y + 206 + Math.max(0, v.a - 277);
      const lancia = (x, y, quanti, forza) => { for (let i = 0; i < quanti; i++) fogli.push({ x: x + caso(-10, 10), y, vx: caso(-1, 1) * forza, vy: -caso(0.45, 1) * forza * 1.15, f: caso(0, 7), giri: caso(3, 7), m: 5 + i % 4, c: i % 3, ferma: caso(194, Math.min(v.sotto - 38, 300)), t: 0 }); };
      // Il martelletto: il manico gira attorno al fondo, la testa cade sul registro aperto
      G.aggiungi('davanti', Infinity, g => {
        const px = 366, py = banco - 5, c = Math.cos(colpi.a), s = Math.sin(colpi.a), p = (u, w) => [px - u * c + w * s, py + u * s + w * c], pezzo = (u0, u1, w0, w1, colore) => Forme.poli(g, [p(u0, w0), p(u1, w0), p(u1, w1), p(u0, w1)], colore);
        tassello(g, 303, banco - 1, 38, 8, ORLO_ALTI); tassello(g, 304, banco, 36, 6, 0x6a4428); tassello(g, 304, banco, 36, 2, 0x9c6a3c);
        pezzo(-3, 40, -4, 3, ORLO_ALTI); pezzo(-2, 40, -3, 2, 0x8a5426); pezzo(-2, 40, -3, -1, 0xc8863c);
        pezzo(32, 55, -22, 5, ORLO_ALTI); pezzo(34, 53, -20, 3, 0xa8642c); pezzo(34, 39, -20, 3, 0x7a441e); pezzo(47, 53, -20, 3, 0xd8944a);
        for (const w of [-18, -2]) pezzo(33, 54, w, w + 4, 0xffd45a);
      });
      G.aggiungi('davanti', Infinity, (g, _, ms) => {
        const passo = Math.min(0.05, (ms - (fogli.ora || ms)) / 1000);
        fogli.ora = ms;
        for (const f of fogli) {
          if (f.y < f.ferma || f.vy < 0) { f.t += passo; f.vy = Math.min(105, f.vy + 430 * passo); f.vx *= 1 - 1.1 * passo; f.x += (f.vx + (f.vy > 60 ? Math.sin(f.t * 5 + f.f) * 46 : 0)) * passo; f.y += f.vy * passo; } else f.giu = true;
          const l = f.giu ? f.m + 3 : Math.max(2, Math.round((f.m + 2) * Math.abs(Math.cos(f.t * f.giri + f.f)))), a = f.giu ? 4 : f.m + 4, dietro = !f.giu && Math.cos(f.t * f.giri + f.f) < 0;
          tassello(g, f.x - l / 2 - 1, f.y - 1, l + 2, a + 2, 0x2a2c3e); tassello(g, f.x - l / 2, f.y, l, a, dietro ? 0xb0b4c8 : [0xf0ead8, 0xe0dccc, 0xd4d8e4][f.c]);
          if (l > 5) { tassello(g, f.x - l / 2 + 1, f.y + 2, l - 3, 1, 0x8a8a9c); if (!f.giu) tassello(g, f.x - l / 2 + 1, f.y + 5, l - 4, 1, 0xb03440); }
        }
      });
      // Gli stendardi: sotto c'è il pilastro, e si vede quando cadono
      const teli = [-286, -178, -70, 38, 146, 254, 362, 470, 578, 686, 794, 902].map(x => ({ x, dopo: Math.abs(x + 12 - 320) * 0.5 + caso(0, 60) })), stacca = () => G.aggiungi('dietro', Infinity, (g, _, ms) => {
        for (const { x, dopo } of teli) {
          const t = G.fermi ? 1 : Math.max(0, (ms - dopo) / 1000), giu = 620 * t * t, su = -70 + giu, fondo = Math.min(184, 40 + giu);
          if (!t) continue;
          tassello(g, x, -70, 25, 123, 0x747c9a); tassello(g, x, -70, 3, 123, 0xdcdcf3); tassello(g, x + 3, -70, 17, 123, 0xacb3d1); tassello(g, x + 20, -70, 4, 123, 0x848caa);
          if (su < 172) { tassello(g, x - 1, su, 27, fondo - su, ORLO_ALTI); tassello(g, x, su, 25, fondo - su, 0x802938); tassello(g, x, su, 4, fondo - su, 0x5c1c2c); if (fondo < 184) Forme.poli(g, [[x, fondo], [x + 25, fondo], [x + 12, fondo + 13]], 0x802938); tassello(g, x, su, 25, 2, 0xad9266); }
          const m = Math.min(1, Math.max(0, (giu - 134) / 90));      // il mucchio di stoffa per terra
          if (m > 0) {
            const pieghe = [[-12, 188], [-10, 181], [-3, 176], [3, 180], [10, 172], [17, 178], [24, 175], [33, 182], [37, 188]].map(([d, y]) => [x + d, 188 - (188 - y) * m]);
            Forme.poli(g, [...pieghe.map(([a, b], i) => [a + (i < 4 ? -1 : 1), b - (i % 8 ? 1 : 0)]), [x + 38, 189], [x - 13, 189]], ORLO_ALTI); Forme.poli(g, pieghe, 0x802938);
            for (const [i, l, c] of [[2, 5, 0x5c1c2c], [4, 4, 0xa84452], [6, 6, 0x5c1c2c]]) Forme.poli(g, [pieghe[i], [pieghe[i][0] + l, 188], [pieghe[i][0] - 2, 188]], c);
            tassello(g, x - 11, 186, 47, 2, 0xad9266);
          }
        }
      });
      if (G.fermi) { colpi.a = 0; lancia(320, banco, 30, 1); fogli.forEach(f => { f.x = caso(v.x + 20, v.destra - 20); f.y = f.ferma; f.vy = 0; }); Effetti.fai('condanna'); stacca(); return G.pausa(1700); }
      let ora = 0;
      for (const [i, quando] of batte.entries()) {
        await G.pausa(quando - ora - 90);
        await G.muovi(colpi, { a: 0 }, 90, 'Quad.easeIn');
        ora = quando;
        Effetti.fai(i < 2 ? 'legge' : 'condanna'); S.scossa(i < 2 ? 5 : 10);
        S.luci.lampo(320, 90, ASPETTO.luci[i < 2 ? 'colpoForte' : 'ulti'], 'calda', 420);
        G.onda(320, banco + 2, 60 + i * 40, [0xffffff, 0xffd45a], { dura: 320, spesso: 6 });
        G.sprizza(320, banco, { quanti: 10, colori: C.oro, forza: 170, verso: -90, apertura: 150, dura: 380 });
        lancia(320, banco - 4, 14 + i * 4, 230 + i * 50);
        if (i) for (const x of [60, 130, 210, 420, 500, 580]) lancia(x, 138, i * 4, 190 + i * 30);
        if (i === 2) { stacca(); G.pausa(560).then(() => { Effetti.fai('posa'); S.scossa(4); for (const { x } of teli) if (x > v.x && x < v.destra) G.polvere(x + 12, 188, 30, C.roccia.slice(1), { quanti: 6, misura: 0.7 }); }); }
        else await G.muovi(colpi, { a: i ? -1.25 : -1.05 }, 190), ora += 190;
      }
      await G.pausa(1130);
    },
  },

  // L'inverno passa un'ultima volta, poi si scioglie da dove è caduta lei: la serra torna verde a strisce, e anche dal pavimento crescono i fiori
  giardino: {
    tinte: [0x1c3026, 0x2c4a36, 0x101c18, 0xff8f9c],
    async scena({ G, S, capo, v }) {
      const neve = Array.from({ length: Math.round(v.l * v.a / 1500) }, () => ({ x: caso(v.x, v.destra), y: caso(v.y - 60, v.sotto), v: caso(120, 240), s: caso(1, 4) })), gelo = { k: 1 };
      if (!G.fermi) G.aggiungi('davanti', 1500, (g, _, ms) => { for (const [i, q] of neve.entries()) { if (i / neve.length > gelo.k) continue; const l = (v.l + 40), x = v.x + (((q.x - v.x - q.v * 1.6 * ms / 1000) % l) + l) % l, y = v.y + ((q.y - v.y + q.v * ms / 1000) % v.a + v.a) % v.a; tassello(g, x, y, q.s, q.s, i % 3 ? 0xffffff : 0xbfe0f4); } });
      Effetti.fai('soffio');
      S.luci.buio = '#5a6c98';
      for (const l of S.fisse) l.tinta = 'fredda';
      S.torcia.tinta = 'fredda';
      if (S.strati[1].texture.key !== ASPETTO.sfondo[1].fogli.giardinoInverno) await stendi(S, 'giardinoInverno', capo.x, { passo: 0.35, dura: 200, larga: 20, filo: 0xffffff });
      else await G.pausa(320);
      await G.pausa(60);
      // Rifiorisce
      Effetti.fai('cresce');
      schiarisci(S, ['#646a84', '#746c80', '#84787c'], 300);
      G.muovi(gelo, { k: 0 }, 700, 'Linear');
      G.pausa(380).then(() => { for (const l of S.fisse) l.tinta = 'calda'; S.torcia.tinta = 'calda'; Effetti.fai('cura'); });
      G.sprizza(capo.x, capo.y, { quanti: 26, colori: C.verde, forza: 220, verso: -90, apertura: 150, dura: 700, suolo: capo.y + 3 });
      const petali = [0xd8574a, 0xffd45a, 0xffffff, 0xff9aa2], fiori = [];
      for (let y = 196; y < v.sotto - 30; y += v.sotto > 300 ? 22 : 13) for (let x = v.x + caso(0, 26); x < v.destra; x += caso(20, 40)) { const X = Math.round(x); fiori.push({ x: X, y: Math.round(y + caso(-4, 4)), h: Math.round(caso(12, 24)), c: petali[Math.floor(caso(0, 4))], lato: Math.random() < 0.5 ? 1 : -1, dopo: 200 + Math.abs(X - capo.x) * 1.7 + caso(0, 220) }); }
      fiori.sort((a, b) => a.y - b.y);
      G.aggiungi('terra', Infinity, (g, _, ms) => {
        for (const f of fiori) {
          const k = G.fermi ? 1 : Math.max(0, Math.min(1, (ms - f.dopo) / 360)), h = Math.round(f.h * frena(Math.min(1, k * 1.4))), y = f.y - h;
          if (h < 2) continue;
          tassello(g, f.x - 1, y, 3, h, ORLO_ALTI); tassello(g, f.x, y, 1, h, 0x5a9a50);
          if (h > 6) { tassello(g, f.lato > 0 ? f.x + 1 : f.x - 4, f.y - 6, 4, 3, ORLO_ALTI); tassello(g, f.lato > 0 ? f.x + 1 : f.x - 3, f.y - 5, 3, 1, 0x7ac468); }
          if (k > 0.55) { const r = k > 0.8 ? 3 : 2; tassello(g, f.x - r, y - r - 1, r * 2 + 1, r * 2 + 3, ORLO_ALTI); tassello(g, f.x - r - 1, y - r, r * 2 + 3, r * 2 + 1, ORLO_ALTI); tassello(g, f.x - r + 1, y - r, r * 2 - 1, r * 2 + 1, f.c); tassello(g, f.x - r, y - r + 1, r * 2 + 1, r * 2 - 1, f.c); tassello(g, f.x, y, 1, 1, f.c === 0xffd45a ? 0x8a4a1c : 0xe8902c); }
        }
      });
      G.pausa(420).then(() => { S.petali(); });
      await Promise.all([stendi(S, 'giardino', capo.x, { passo: 1.5, dura: 420, larga: 12, filo: 0x8fe08a }), G.pausa(G.fermi ? 1300 : 1480)]);
    },
  },

  // Tutte le monete risalgono in una volta sola, ricadono, e l'ultima fa un cerchio da sola. Poi le candele si spengono, e non parla più nessuno
  pozzo: {
    tinte: [0x10283a, 0x1b4058, 0x0a1824, 0x5fd0dc],
    async scena({ G, S, v }) {
      const fondo = S.strati[1].texture.key === ASPETTO.sfondo[1].fogli.pozzoFondo, x = 320, acqua = fondo ? 222 : 143, { bordo, oro } = ASPETTO.borgo.moneta.colori, peso = 560, cade = [];
      const disco = (g, X, Y, r, giro) => {
        const m = Math.max(1, Math.round(r * Math.abs(Math.cos(giro)))), tondo = (l, a, c) => { for (const [stretto, alto] of [[3, a], [2, a - 1], [1, a - 2], [0, a - 3]]) { const w = Math.max(1, l - (l > 3 ? stretto : 0)); if (alto > 0) tassello(g, X - w, Y - alto, w * 2, alto * 2, c); } };
        tondo(m + 1, r + 1, 0x3a2410); tondo(m, r, bordo);
        if (m > 2) { tondo(m - 1, r - 1, oro); tassello(g, X - m + 1, Y - 2, 1, 3, 0xfff6d0); if (m > 3) tassello(g, X, Y - 2, 1, 4, bordo); }
      };
      Effetti.fai('debito');
      S.luci.lampo(x, acqua, ASPETTO.luci.ulti, 'fredda', 1500);
      const alta = Math.min(158, acqua - v.y - 44), monete = G.fermi ? [] : Array.from({ length: 110 }, () => { const h = alta * caso(0.3, 1), su = Math.sqrt(2 * peso * h); return { su, vx: (Math.random() < 0.5 ? -1 : 1) * caso(4, 125), dura: su * 2 / peso, dopo: caso(0, 0.42), r: Math.random() < 0.3 ? 6 : 5, f: caso(0, 7), giri: caso(7, 15) }; });
      S.scossa(6);
      if (!G.fermi) {
        G.metti(fondo ? 'terra' : 'dietro', 900, (g, k) => { const h = alta * 0.62 * (k < 0.25 ? frena(k * 4) : 1 - (k - 0.25) / 0.75); C.acqua.forEach((c, i) => Forme.poli(g, [[x - 24 + i * 7, acqua], [x - 9 + i * 3, acqua - h + i * 9], [x, acqua - h - 7 + i * 9], [x + 9 - i * 3, acqua - h + i * 9], [x + 24 - i * 7, acqua]], c)); });
        for (let i = 0; i < 3; i++) G.onda(x, acqua, 120 + i * 40, C.acqua.slice(1), { dura: 760, dopo: i * 150, schiaccia: fondo ? 0.28 : 0.07, strato: fondo ? 'terra' : 'dietro' });
      }
      G.aggiungi('davanti', 2300, (g, _, ms) => {
        const t = ms / 1000;
        for (const m of monete) { const q = t - m.dopo; if (q < 0) continue; if (q >= m.dura) { if (!m.giu) { m.giu = true; cade.push({ x: x + m.vx * m.dura, y: acqua + (fondo ? caso(-14, 16) : 0), t }); } continue; } disco(g, x + m.vx * q, Math.round(acqua - m.su * q + peso * q * q / 2), m.r, q * m.giri + m.f); }
        for (const c of cade) { const k = (t - c.t) / 0.22; if (k < 1) { tassello(g, c.x - 5 * k - 1, c.y - 9 * frena(k) * (1.6 - k), 2, 2, 0xffffff); tassello(g, c.x + 5 * k, c.y - 7 * frena(k) * (1.6 - k), 2, 2, 0x4fc3e0); tassello(g, c.x - 4 - 5 * k, c.y, 8 + 10 * k, 1, 0xffffff); } }
      });
      for (const [i, dopo] of [500, 1000, 1350].entries()) G.pausa(dopo).then(() => Effetti.fai(i < 2 ? 'moneta' : 'bucato'));
      await G.pausa(G.fermi ? 300 : 1080);
      // Le candele, una alla volta: resta lo stoppino, e un filo di fumo
      const candele = fondo ? [] : [[78, 65, 5], [91, 69, 5], [547, 68, 5], [558, 64, 5], [566, 70, 5]], spente = [];
      if (!fondo) G.aggiungi('dietro', Infinity, (g, _, ms) => candele.forEach(([X, y, h], i) => {
        const t = G.fermi ? 1e4 : ms - i * 150;
        if (t < 0) return;
        tassello(g, X - 1, y, 3, h, X > 85 ? 0x1e2b37 : 0x2d3d48); tassello(g, X, y + h - 1, 1, 2, ORLO_ALTI);
        for (let s = 0; s < 6; s++) { const q = t / 26 - s * 4; if (q > 0 && q < 30) tassello(g, X + Math.round(Math.sin(q / 4) * 2), y + 3 - q, q > 18 ? 1 : 2, 2, 0x8a94a8); }
      }));
      schiarisci(S, fondo ? ['#50659a', '#465888', '#3e4e7a'] : ['#5e6488', '#525878', '#484e6e'], 260);
      [...S.fisse].forEach((l, i) => { if (fondo) [0.8, 0.62, 0.46].forEach((f, k) => G.pausa(k * 260).then(() => { l.forza = f; })); else G.pausa(280 + i * 320).then(() => { S.luci.spegni(l); }); });
      // La luce in mezzo si stringe: al posto della torcia, che è di tutte le stanze, ce n'è una solo di questa
      const mezzo = S.luci.accendi({ x: S.torcia.dove.x, y: S.torcia.dove.y }, S.torcia.raggi, S.torcia.tinta);
      S.luci.spegni(S.torcia); S.fisse.push(mezzo);
      [0.82, 0.66].forEach((f, k) => G.pausa(420 + k * 300).then(() => { mezzo.forza = f; }));
      // L'ultima moneta, da sola
      await G.pausa(260);
      if (!G.fermi) await G.metti('davanti', 430, (g, k) => disco(g, x, Math.round(tra(v.y + 30, acqua, k * k)), 7, k * 9));
      Effetti.fai('moneta');
      const cerchio = { strato: fondo ? 'terra' : 'dietro', schiaccia: fondo ? 0.28 : 0.07 };
      G.sprizza(x, acqua - 2, { quanti: 8, colori: C.acqua, forza: 110, apertura: 80, dura: 420, suolo: acqua });
      S.luci.lampo(x, acqua, ASPETTO.luci.colpoForte, 'fredda', 700);
      G.onda(x, acqua, 90, C.acqua.slice(1), { dura: 700, spesso: 4, ...cerchio }); G.onda(x, acqua, 170, C.acqua.slice(1, 2), { dura: 760, spesso: 3, dopo: 120, ...cerchio });
      await G.pausa(720);
    },
  },

  // Tremano tutte le chiavi e tutti i tagliandi, poi vengono giù. Le lampade si spengono e resta accesa una luce sola, sul gancio di chi è tornato
  mezzanino: {
    tinte: [0x2a2234, 0x43364e, 0x17121e, 0xd9a860],
    async scena({ G, S, v }) {
      const numero = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 100; };   // lo stesso conto di chi ha disegnato la parete: dice che cosa c'è su ogni gancio
      const appesi = [], CHIAVI = [[0xb4996e, 0x745937], [0x9498b4, 0x555a74], [0x997361, 0x5c4038]];
      for (const [y, passo, seme] of [[24, 21, 3], [64, 23, 5], [104, 21, 7], [144, 25, 9]]) for (const [da, a] of [[-400, 248], [432, 1080]]) for (let x = da + passo / 2; x < a; x += passo) {
        const X = Math.round(x), n = numero(X + 500, seme);
        if (n % 11 !== 5 && X - 20 > v.x - 10 && X - 20 < v.destra + 10) appesi.push({ x: X - 20, y: y + 11, n, chiave: [0, 2].includes(n % 5), dopo: 420 + Math.max(0, 330 - Math.abs(X - 340)) * 1.5 + caso(0, 260), terra: Math.round(caso(190, Math.min(v.sotto - 34, 300))), vx: caso(-14, 14), f: caso(0, 7) });
      }
      const lato = S.partita.stato?.corrotto === 'lei' ? 336 : 292, alto = v.y < 6, gx = alto ? lato : 435, gy = alto ? 36 : 113;   // sul telefono più basso i due ganci grandi non si vedono: ne basta uno della parete
      const cosa = (g, { x, y, n, chiave }, storto = 0) => {
        const X = Math.round(x), Y = Math.round(y);
        if (!chiave) { tassello(g, X - 5, Y + 1, 11, 14, ORLO_ALTI); tassello(g, X - 4, Y + 2, 9, 11, 0xccc7cb); tassello(g, X - 4, Y + 13, 9, 1, 0x9b928f); tassello(g, X - 3, Y + 6, 3, 5, 0x913040); tassello(g, X + 1, Y + 6, 3, 5, 0x913040); tassello(g, X - 2, Y + 7, 1, 1, 0xccc7cb); tassello(g, X + 2, Y + 8, 1, 2, 0xccc7cb); return; }
        const [c, s] = CHIAVI[n % 3], l = 9 + n % 5;
        tassello(g, X - 4, Y + 1, 9, 8, ORLO_ALTI); tassello(g, X - 1, Y + 8, 4, l + 1, ORLO_ALTI); tassello(g, X + 2, Y + l + 2, 4, 5, ORLO_ALTI);
        tassello(g, X - 3, Y + 2, 7, 6, c); tassello(g, X - 3, Y + 3, 1, 4, s); tassello(g, X - 1, Y + 4, 3, 2, ORLO_ALTI); tassello(g, X, Y + 8, 2, l, c); tassello(g, X + 2, Y + l + 3, 2, 1, c); tassello(g, X + 2, Y + l + 5, 3, 1, c);
      };
      const parete = (g, x, y, l, a) => {      // la carta da parati, o lo zoccolo di legno, dietro a ciò che pendeva
        for (let c = Math.round(x); c < x + l; c++) { const u = c + 20, legno = y >= 148; tassello(g, c, y, 1, a, legno ? 0x56455a : (u % 12 + 12) % 12 ? (Math.floor(u / 12) & 1 ? 0x5d5a7d : 0x555174) : 0x79769c); if (!legno && y + a > 121) { tassello(g, c, 121, 1, 3, 0x796580); tassello(g, c, 124, 1, y + a - 124, 0x56455a); } }
      };
      const tagliando = { via: 0, k: 0 };
      G.aggiungi('dietro', Infinity, (g, _, ms) => {
        for (const o of appesi) { parete(g, o.x - 6, o.y, 13, 27); o.passati = G.fermi ? 1e4 : ms - o.dopo; if (o.passati < 0) cosa(g, { ...o, x: o.x + Math.round(Math.sin(ms / 21 + o.f) * Math.min(1.4, ms / 160)), y: o.y + (Math.sin(ms / 27 + o.f) > 0.6 ? -1 : 0) }); }
        if (!alto) return;
        // Il tagliando grande: dietro c'è l'architrave, e sotto il buio del varco
        tassello(g, gx - 7, 32, 16, 9, 0x69576f); tassello(g, gx - 7, 41, 16, 3, 0x372a3d); tassello(g, gx - 7, 44, 16, 11, 0x19141e); tassello(g, gx - 2, 28, 10, 3, 0xb4996e); tassello(g, gx - 2, 31, 10, 1, ORLO_ALTI);
      });
      G.aggiungi('terra', Infinity, g => {
        for (const o of appesi) {
          if (o.passati < 0) continue;
          const t = o.passati / 1000, y = o.y + 330 * t * t, base = o.terra - (o.chiave ? 5 : 6);
          if (y < base) cosa(g, { ...o, x: o.x + o.vx * t, y });
          else {                               // per terra: sdraiato
            if (!o.giu) { o.giu = true; o.quando = o.passati; }
            const q = Math.min(1, (o.passati - o.quando) / 170), X = Math.round(o.x + o.vx * Math.min(t, 0.8)), Y = o.terra - Math.round(Math.sin(q * Math.PI) * 7), [c, s] = CHIAVI[o.n % 3];
            if (o.chiave) { tassello(g, X - 9, Y - 3, 19, 6, ORLO_ALTI); tassello(g, X - 8, Y - 2, 6, 4, c); tassello(g, X - 6, Y - 1, 2, 2, ORLO_ALTI); tassello(g, X - 2, Y - 1, 11, 2, c); tassello(g, X + 5, Y + 1, 3, 1, s); }
            else { Forme.poli(g, [[X - 8, Y - 3], [X + 7, Y - 5], [X + 9, Y + 3], [X - 6, Y + 5]], ORLO_ALTI); Forme.poli(g, [[X - 7, Y - 2], [X + 6, Y - 4], [X + 8, Y + 2], [X - 5, Y + 4]], 0xccc7cb); tassello(g, X - 3, Y, 7, 1, 0x913040); }
          }
        }
      });
      // Il tagliando di chi è tornato resta su per ultimo, poi cade come una foglia
      const grande = (g, x, y, piega) => { const m = Math.max(2, Math.round(7 * Math.abs(Math.cos(piega)))); tassello(g, x - m, y - 1, m * 2 + 1, 19, ORLO_ALTI); tassello(g, x - m + 1, y, m * 2 - 1, 17, 0xf0e6cc); tassello(g, x - m + 1, y + 15, m * 2 - 1, 2, 0xb8a88c); if (m > 5) { if (lato === 336) { tassello(g, x - 3, y + 4, 6, 2, 0xb03440); tassello(g, x + 1, y + 4, 2, 5, 0xb03440); tassello(g, x - 3, y + 7, 6, 2, 0xb03440); tassello(g, x - 3, y + 7, 2, 5, 0xb03440); tassello(g, x - 3, y + 12, 6, 2, 0xb03440); } else { tassello(g, x - 1, y + 4, 2, 8, 0xb03440); tassello(g, x - 3, y + 6, 2, 2, 0xb03440); tassello(g, x - 3, y + 12, 6, 2, 0xb03440); } } };
      const atterra = Math.min(v.sotto - 50, 214), carta = G.aggiungi('davanti', Infinity, g => { const k = tagliando.k, y = tra(gy, atterra, k); if (k < 1) grande(g, Math.round(gx + Math.sin(k * 11) * 20 * Math.min(1, k * 4)), Math.round(y), k * 7); else { Forme.poli(g, [[gx - 24, atterra - 1], [gx - 5, atterra - 4], [gx - 2, atterra + 5], [gx - 21, atterra + 8]], ORLO_ALTI); Forme.poli(g, [[gx - 23, atterra], [gx - 6, atterra - 3], [gx - 3, atterra + 4], [gx - 20, atterra + 7]], 0xf0e6cc); tassello(g, gx - 16, atterra + 1, 7, 2, 0xb03440); } });
      if (G.fermi) tagliando.k = 1;
      Effetti.fai('catenaccio'); S.scossa(3);
      G.pausa(260).then(() => { Effetti.fai('catenaccio'); S.scossa(3); });
      for (const dopo of [620, 800, 980]) G.pausa(dopo).then(() => { Effetti.fai(dopo === 800 ? 'vetro' : 'schegge'); S.scossa(4); });
      // Il buio
      schiarisci(S, ['#5c5a80', '#4a4870', '#3c3a5e', '#302e4e'], 230);
      const luci = [...S.fisse, S.torcia].sort((a, b) => Math.abs(b.dove.x - gx) - Math.abs(a.dove.x - gx));
      luci.forEach((l, i) => G.pausa(300 + i * 160).then(() => S.luci.spegni(l)));
      await G.pausa(1180);
      Effetti.fai('luce');
      S.fisse.push(S.luci.accendi({ x: gx + 1, y: gy }, [46, 33, 21], 'ulti'));
      await G.pausa(120);
      if (!G.fermi) await G.muovi(tagliando, { k: 1 }, 720, 'Sine.easeIn');
      Effetti.fai('lettera');
      await G.pausa(400);
    },
  },

  // Tutto spento: poi una casa e un lampione alla volta. Per ultima si apre una porta, e qualcuno è sulla soglia
  casa: {
    tinte: [0x1d2142, 0x33304e, 0x12132a, 0xffb04a],
    async scena({ G, S, v }) {
      const abitate = [[-420, 156], [-264, 104], [-160, 104], [-56, 112], [56, 110], [166, 98], [264, 109], [373, 104], [477, 105], [582, 106], [688, 104], [792, 104], [896, 164]].filter(([x, l]) => x + l > v.x && x < v.destra), lampioni = [-404, -196, 12, 216, 424, 628, 836, 1044].filter(x => x > v.x - 20 && x < v.destra + 20).map(x => ({ x, acceso: false }));
      const mia = 264, porta = { k: 0 }, chi = { k: 0 };
      // I vetri dei lampioni spenti, e la porta che si apre dietro alla tavola
      G.aggiungi('dietro', Infinity, g => {
        for (const { x, acceso } of lampioni) if (!acceso) { tassello(g, x - 9, 76, 19, 4, 0x262a42); tassello(g, x - 8, 80, 17, 6, 0x262a42); tassello(g, x - 7, 86, 15, 7, 0x262a42); tassello(g, x - 6, 93, 13, 3, 0x262a42); tassello(g, x - 2, 80, 4, 13, 0x3a4060); }
        const l = Math.round(16 * porta.k);
        if (!l) return;
        tassello(g, 293, 130, l, 22, 0xcaa654); tassello(g, 293, 130, l, 8, 0xe8c878); tassello(g, 293, 152, 1, 6, 0xcaa654); if (l > 5) tassello(g, 298, 152, l - 5, 6, 0xcaa654);
        if (l < 16) tassello(g, 293 + l, 130, 1, 28, ORLO_ALTI);
        if (chi.k) { const h = Math.round(tra(0, 1, chi.k)) ? 0 : 1; tassello(g, 299, 137 + h, 6, 6, 0x2a1c22); tassello(g, 300, 136 + h, 4, 1, 0x2a1c22); tassello(g, 298, 143 + h, 8, 9, 0x2a1c22); tassello(g, 299, 152, 3, 6, 0x2a1c22); tassello(g, 303, 152, 3, 6, 0x2a1c22); }
      });
      // Il buio di colpo
      Effetti.fai('posa');
      S.luci.buio = '#3c4068';
      for (const l of [...S.fisse, S.torcia]) S.luci.spegni(l);
      const mostra = new Map(abitate.map(([x, l]) => [x, scorcioDi(S, 'casa', x, l)]));
      await G.pausa(340);
      // Dai lati verso quella che è sempre rimasta accesa
      const ordine = [...abitate.map(([x, l]) => ({ x: x + l / 2, casa: x })), ...lampioni.map(l => ({ x: l.x, lampione: l }))].filter(o => o.casa !== mia).sort((a, b) => Math.abs(b.x - 318) - Math.abs(a.x - 318)), passo = Math.min(130, 950 / ordine.length);
      for (const [i, o] of ordine.entries()) {
        if (o.lampione) { o.lampione.acceso = true; S.fisse.push(S.luci.accendi({ x: o.x, y: 86 }, [84, 58, 32])); Effetti.fai('tocco', { alto: 0.55 + i * 0.03 }); }
        else { mostra.get(o.casa)(1); S.fisse.push(S.luci.accendi({ x: o.x, y: 96 }, [62, 50, 0], 'sera')); Effetti.fai('luce', { alto: 0.7 + i * 0.04 }); }
        S.luci.buio = ['#3c4068', '#4c4c76', '#5a5882', '#6a6890'][Math.floor(i / ordine.length * 4)];
        await G.pausa(passo);
      }
      cambiaSfondo(S, 'casa');
      await G.pausa(120);
      Effetti.fai('porta');
      S.fisse.push(S.luci.accendi({ x: 319, y: 96 }, [62, 50, 0], 'sera'), S.luci.accendi({ x: 301, y: 142 }, [52, 36, 20], 'ulti'));
      if (G.fermi) porta.k = 1; else await G.muovi(porta, { k: 1 }, 260);
      chi.k = 0.1;
      await G.pausa(90);
      chi.k = 1;
      Effetti.fai('cura');
      await G.pausa(540);
    },
  },

  // La torre trema da cima a fondo e tutto si spegne. Poi il cielo si apre, e scende una luce sola: tocca a loro chiedere
  cima: {
    tinte: [0x282050, 0x40357c, 0x140f2c, 0xe4d8ff],
    async scena({ G, S, eroi, v }) {
      const cx = Math.round(Math.max(v.x + 100, Math.min(v.destra - 100, medio(eroi.map(a => a.x))))), base = Math.round(medio(eroi.map(a => a.y))) + 4, cielo = v.y, orlo = v.y + 14 + ASPETTO.epilogo.banda;   // orlo: dove finisce la banda nera, e comincia il cielo che si vede
      const sassi = G.fermi ? [] : Array.from({ length: Math.round(v.l / 26) }, () => ({ x: caso(v.x, v.destra), dopo: caso(0, 850), m: Math.round(caso(3, 11)), terra: caso(196, v.sotto - 34), v: caso(120, 260) })), fili = G.fermi ? [] : Array.from({ length: Math.round(v.l / 11) }, () => ({ x: Math.round(caso(v.x, v.destra)), dopo: caso(0, 700), l: Math.round(caso(2, 6)), a: caso(50, 130), v: caso(260, 420) }));
      Effetti.fai('rabbia'); S.scossa(12);
      for (let i = 1; i < 6; i++) G.pausa(i * 170).then(() => { S.scossa(12 - i); if (i === 3) Effetti.fai('schianto'); });
      G.metti('davanti', 1700, (g, _, ms) => {
        for (const f of fili) for (let k = 0; k < 9; k++) { const y = v.y - k * f.a / 9 + f.v * (ms - f.dopo) / 1000 * (1 - k * 0.03); if (y > v.y && y < 206) tassello(g, f.x + (k * 7 + f.l) % 5 - 2, y, k % 3 ? 1 : 2, 2 + k % 3, k % 2 ? 0x8a84ae : 0x5e5880); }
        for (const s of sassi) {
          const t = (ms - s.dopo) / 1000, y = v.y - 10 + s.v * t + 300 * t * t;
          if (t < 0) continue;
          if (y >= s.terra && !s.giu) { s.giu = true; G.polvere(s.x, s.terra + 2, s.m + 8, [0x6a6490, 0x9a94b4], { quanti: 5, misura: 0.5, dura: 380 }); }
          const Y = Math.min(y, s.terra) - s.m; if (s.giu && t > 1.5) continue;
          tassello(g, s.x - 1, Y - 1, s.m + 5, s.m + 2, ORLO_ALTI); tassello(g, s.x, Y, s.m + 3, s.m, 0x5e5880); tassello(g, s.x, Y, s.m + 3, 2, 0x8a84ae);
        }
      });
      G.crepe(320, 206, 170, { quante: 9, dura: 2600, colori: [0x1c1430, 0x48426a] });
      // I bracieri se ne vanno, uno per parte
      schiarisci(S, ['#5a4e7e', '#4a4070', '#3a3260'], 260);
      [...S.fisse, S.torcia].forEach((l, i) => G.pausa(380 + i * 90).then(() => S.luci.spegni(l)));
      await G.pausa(980);
      // Il cielo si apre
      const apre = { k: 0 }, scende = { k: 0 }, raggio = [];
      G.aggiungi('dietro', Infinity, g => {
        [0x6a58b0, 0xa89ae0, 0xe4d8ff, 0xffffff].forEach((c, i) => {
          const l = (74 - i * 15) * apre.k, q = (d, h) => [cx + l * d, orlo + Math.max(0, h * (1 - i * 0.2) - i)];
          if (l >= 1) Forme.poli(g, [[cx - l, cielo], [cx + l, cielo], q(1, 4), q(0.72, 5), q(0.6, 13), q(0.34, 10), q(0.2, 21), q(-0.08, 14), q(-0.3, 26), q(-0.46, 11), q(-0.74, 15), q(-0.8, 5), q(-1, 3)], c);
        });
        // Fili di luce dentro al raggio
        for (const [d, da, a] of [[-0.66, 0.05, 0.5], [-0.3, 0.2, 0.86], [0.08, 0, 0.62], [0.36, 0.3, 0.92], [0.7, 0.08, 0.56]]) if (scende.k > da) { const y = u => tra(orlo + 16, base - 14, u), X = u => cx + d * tra(16, 56, u), fine = Math.min(a, scende.k); Forme.poli(g, [[X(da), y(da)], [X(da) + 1, y(da)], [X(fine) + 1, y(fine)], [X(fine) - 1, y(fine)]], 0x8a7ac0); }
      });
      Effetti.fai('ulti', { storto: 0 });
      const fino = base - 6, passi = Math.ceil((fino - cielo) / 11);
      for (let i = 0; i <= passi; i++) { const u = i / passi, l = S.luci.accendi({ x: cx, y: Math.round(tra(cielo, fino, u)) }, [tra(30, 92, u), tra(22, 74, u), tra(14, 56, u)].map(Math.round), 'ulti'); l.forza = 0; raggio.push(l); S.fisse.push(l); }
      const luce = () => raggio.forEach((l, i) => { l.forza = i / passi <= scende.k ? 1 : 0; });
      if (G.fermi) { apre.k = scende.k = 1; luce(); } else {
        await G.muovi(apre, { k: 1 }, 170);
        await G.muovi(scende, { k: 1, onUpdate: luce }, 200, 'Quad.easeIn');
      }
      scende.k = 1; luce();
      Effetti.fai('assoluzione'); S.scossa(3);
      G.onda(cx, base, 130, [0xffffff, 0xa89ae0], { dura: 520, spesso: 6, strato: 'terra' });
      G.pulviscolo(cx, base, { quanti: 34, largo: 62, alto: Math.min(170, base - cielo), colori: [0xffffff, 0xffe08a, 0xe4d8ff], dura: 1500, giu: true });
      // Si stringono sotto alla luce
      const fila = [...eroi].sort((a, b) => a.x - b.x), stretto = Math.min(34, 150 / fila.length);
      if (!G.fermi) fila.forEach((a, i) => G.vai(a, Math.round(tra(a.x, cx + (i - (fila.length - 1) / 2) * stretto, 0.8)), a.y, 420));
      await G.pausa(760);
      // La torre ha sentito: un colpo solo, da sotto
      Effetti.fai('affonda'); S.scossa(5);
      await G.pausa(320);
    },
  },
});

// Il treno: una locomotiva e i vagoni, tutti accesi e tutti vuoti. x: il muso; verso: da che parte va; salito: in fondo all'ultimo vagone c'è qualcuno
function disegnaTreno(g, x, verso, vagoni, ms, salito = false) {
  const { binario: [su, giu], vagone, treno: T } = ASPETTO.stazione, r = (da, l, y, a, c) => { g.fillStyle(c); g.fillRect(Math.round(verso > 0 ? x - da - l : x + da), y, l, a); };
  const scossa = Math.floor(ms / 70) % 2;
  for (let i = vagoni; i >= 0; i--) {
    const da = i * (vagone + 6), y = su + (i % 2 ? scossa : 1 - scossa), alto = giu - 12 - su;
    if (i) r(da - 8, 10, giu - 24, 5, T.orlo);              // il gancio
    r(da, vagone, y, alto + 2, T.orlo);
    r(da + 2, vagone - 4, y + 2, alto - 2, T.corpo); r(da + 2, vagone - 4, y + 2, 7, T.tetto);
    r(da + 2, vagone - 4, y + alto - 18, 5, T.fascia);
    if (!i) { r(da, 8, y, 14, T.orlo); r(da + 8, 34, y + 14, 22, T.orlo); r(da + 10, 30, y + 16, 18, T.vetro); r(da, 9, y + alto - 30, 11, T.orlo); r(da + 1, 7, y + alto - 29, 9, T.faro); }
    for (let n = i ? 0 : 2; n < 5; n++) { const X = da + 9 + n * 31; r(X, 26, y + 14, 24, T.orlo); r(X + 2, 22, y + 16, 20, T.vetro); r(X + 5, 7, y + 26, 10, T.sedile); r(X + 15, 7, y + 26, 10, T.sedile); }   // i sedili si vedono, e sopra non c'è nessuno
    if (salito && i === vagoni) { const X = da + 9 + 4 * 31; r(X + 8, 9, y + 27, 9, T.orlo); r(X + 9, 7, y + 20, 7, T.orlo); r(X + 6, 13, y + 19, 2, T.orlo); }
    for (const X of [14, 34, vagone - 48, vagone - 28]) { r(da + X, 16, giu - 14, 14, T.orlo); r(da + X + 3, 10, giu - 11, 8, T.ferro); r(da + X + (scossa ? 4 : 9), 3, giu - 8, 2, T.faro); }
  }
}
Object.assign(TRIONFI, {
  // L'orologio del Capostazione si ferma. I globi si spengono da fuori verso il centro, i piccioni se ne vanno, e parte l'ultimo treno. Nell'ultimo vagone, stavolta, c'è qualcuno
  stazione: {
    tinte: [0x1c2340, 0x2e3a60, 0x10131f, 0xffd27a],
    async scena({ G, S, capo, eroi, v }) {
      const { binario: [su, giu], vagone } = ASPETTO.stazione, { fermi } = G, cx = Math.round(medio(eroi.map(a => a.x))), suolo = Math.round(medio(eroi.map(a => a.y)));
      Effetti.fai('giro'); S.scossa(3);
      // Il quadrante: gira all'indietro, sempre più piano, e si ferma a mezzanotte
      const qx = Math.round(capo.x), qy = Math.round(capo.y - 78);
      G.metti('davanti', 1500, (g, k) => {
        const a = fermi ? -Math.PI / 2 : -Math.PI / 2 - (1 - frena(Math.min(1, k / 0.75))) * 22, r = 20;
        Forme.disco(g, qx, qy, r + 3, 0x14111c); Forme.disco(g, qx, qy, r + 1, 0xb5762c); Forme.disco(g, qx, qy, r - 2, 0xf0e4d0);
        for (let i = 0; i < 12; i++) tassello(g, qx + Math.cos(i * giro / 12) * (r - 6) - 1, qy + Math.sin(i * giro / 12) * (r - 6) - 1, 2, 2, 0x14111c);
        for (const [q, l, w] of [[a, r - 8, 4], [-Math.PI / 2 + (a + Math.PI / 2) / 12, r - 14, 5]]) Forme.lama(g, qx, qy, qx + Math.cos(q) * l, qy + Math.sin(q) * l, w, [0x14111c]);
        tassello(g, qx - 1, qy - 1, 3, 3, 0xa03b4a);
      });
      schiarisci(S, ['#565a84', '#4c5078', '#464a72'], 300);
      [...(S.fisse || [])].sort((a, b) => Math.abs(b.dove.x - 320) - Math.abs(a.dove.x - 320)).slice(0, -2).forEach((l, i) => G.pausa(260 + i * 240).then(() => { Effetti.fai('lettera'); S.luci.spegni(l); }));
      // I piccioni
      const stormo = fermi ? [] : Array.from({ length: 11 }, (_, i) => ({ x: caso(v.x + 40, v.destra - 60), y: caso(196, 226), vx: caso(-60, 60), dopo: 300 + i * 50, f: caso(0, 6) }));
      G.metti('davanti', 2400, (g, _, ms) => { for (const p of stormo) { const t = (ms - p.dopo) / 1000; if (t < 0) continue; const x = p.x + p.vx * t, y = p.y - 150 * t - 30 * t * t, batte = Math.round(Math.sin(t * 26 + p.f) * 4); if (y > v.y - 10) { tassello(g, x - 4, y, 9, 4, 0x14111c); tassello(g, x - 3, y + 1, 7, 2, 0x8a90a8); Forme.poli(g, [[x - 1, y + 1], [x - 7, y - batte - 2], [x + 2, y]], 0x6a708a); Forme.poli(g, [[x + 1, y + 1], [x + 7, y - batte - 2], [x - 1, y]], 0xb4bbcb); } } });
      await G.pausa(620);
      // L'ultimo treno: parte da dietro di loro, e prende velocità
      Effetti.fai('fischietto');
      await G.pausa(260);
      Effetti.fai('treno'); S.scossa(5);
      const lungo = 3 * (vagone + 6), strada = v.l + lungo + 60;
      if (fermi) G.aggiungi('dietro', Infinity, g => disegnaTreno(g, v.x + 30, -1, 2, 0, true)); else G.metti('dietro', 1560, (g, k, ms) => disegnaTreno(g, v.destra + 20 - strada * (0.25 * k + 0.75 * k * k), -1, 2, ms, true));
      S.luci.lampo(cx, su + 40, ASPETTO.luci.ulti, 'calda', 1500);
      // Il vento si porta via i biglietti
      const fogli = fermi ? [] : Array.from({ length: 30 }, () => ({ x: caso(v.x, v.destra + 120), y: caso(suolo - 60, suolo + 16), l: caso(0.6, 1.5), dopo: caso(250, 900), f: caso(0, 7) }));
      G.metti('davanti', 1560, (g, _, ms) => { for (const f of fogli) { const t = (ms - f.dopo) / 1000; if (t < 0) continue; const x = f.x - 330 * f.l * t, y = f.y - 26 * Math.sin(t * 6 + f.f) - 20 * t, l = Math.max(2, Math.round(7 * Math.abs(Math.cos(t * 9 + f.f)))); tassello(g, x - 1, y - 1, l + 2, 6, 0x2a2c3e); tassello(g, x, y, l, 4, 0xf0e4d0); if (l > 4) tassello(g, x + 1, y + 1, 2, 1, 0xa03b4a); } });
      await G.pausa(1500);
    },
  },
});
// La Centrale di Ribalta. La Dinamo si ferma: le lampade muoiono dai lati verso di lei, ne resta accesa una. Poi da dentro alla bobina esce chi girava le ruote, ognuno con la sua lanterna
Object.assign(TRIONFI, {
  centrale: {
    tinte: [0x2a2034, 0x44324c, 0x16101e, 0xffe08a],
    async scena({ G, S, capo, v }) {
      const { fermi } = G, cx = 320, lampade = [];     // cx: il centro della bobina. lampade: [x, y, raggio], dove le disegna strumenti/disegna-ribalta-centrale-sfondi.js
      for (let i = 0; i < 62; i++) { const x = -388 + i * 24; if ((x < 172 || x > 508) && i % 7 !== 3) lampade.push([x - 20, 24, 5]); }
      for (const y of [-118, -238, -328]) for (let x = -350; x < 1080; x += 110) lampade.push([x - 20, y, 6]);
      for (let i = 0; i < 5; i++) if (i !== 2) lampade.push([cx + (i - 2) * 24, 12 - (2 - Math.abs(i - 2)) * 5, 8]);
      lampade.push([0, 70, 5], [640, 70, 5]);
      const fine = 860, lontana = Math.max(cx - v.x, v.destra - cx), viste = lampade.filter(([x, y]) => x > v.x - 10 && x < v.destra + 10 && y > v.y - 10).map(([x, y, r]) => ({ x, y, r, dopo: fermi ? 0 : 120 + (1 - Math.min(1, Math.abs(x - cx) / lontana)) * (fine - 120) + caso(-40, 40) }));
      Effetti.fai('corto'); S.scossa(7);
      S.luci.lampo(capo.x, capo.petto.y, ASPETTO.luci.ulti, 'fredda', 380);
      G.sprizza(capo.x, capo.petto.y, { quanti: 22, colori: [0xffffff, 0x8fe8ff, 0xffe08a], forza: 210, verso: -90, apertura: 220, dura: 460 });
      G.aggiungi('dietro', Infinity, (g, _, ms) => { for (const { x, y, r, dopo } of viste) {
        const t = ms - dopo;
        if (!fermi && (t < 0 || (t > 60 && t < 120))) continue;      // prima di spegnersi ci ripensa un attimo
        const o = (k, c) => Forme.poli(g, [[x - k, y - k * 0.5], [x - k * 0.5, y - k], [x + k * 0.5, y - k], [x + k, y - k * 0.5], [x + k, y + k * 0.5], [x + k * 0.5, y + k], [x - k * 0.5, y + k], [x - k, y + k * 0.5]], c);
        o(r + 1, 0x4c4949); tassello(g, x - r / 2, y - r / 2, 2, 3, 0x757071);
      } });
      poi(G, S, 120, () => Effetti.fai('spento'));
      for (let i = 0; i < 4; i++) if (!fermi) poi(G, S, 260 + i * 170, () => Effetti.fai('tocco', { alto: 0.8 - i * 0.12 }));
      const luci = [...S.fisse];
      luci.forEach((l, i) => poi(G, S, 160 + i * 620 / luci.length, () => S.luci.spegni(l)));
      schiarisci(S, fermi ? ['#4a4262'] : ['#564860', '#443a54', '#342c46', '#262038'], 220);
      // Quella in cima alla bobina resta
      S.fisse.push(S.luci.accendi({ x: cx, y: 4 }, [58, 38, 18], 'calda'));
      if (!fermi) await G.pausa(fine + 220);

      // Chi girava le ruote: dalla bobina verso i lati, e si ferma lungo il muro
      const quanti = Math.max(4, Math.min(13, Math.round(v.l / 62))), largo = (v.l - 60) / quanti, giacche = [[0x5a4c50, 0x3c3240], [0x47526c, 0x2f364c], [0x5a465c, 0x3c2c3e], [0x4e5648, 0x343a34]];
      const gente = Array.from({ length: quanti }, (_, i) => { const x = Math.round(v.x + 30 + largo * (i + 0.5) + caso(-8, 8)); return { x, y: 190 + i * 5 % 3 * 3, alta: 15 + i * 7 % 4, c: giacche[i % 4], pelle: [0xc89878, 0x94664c, 0xd8ac8c][i % 3], elmetto: i % 3 === 1, lato: x < cx ? -1 : 1, luce: { x: cx, y: 9999 } }; }).sort((a, b) => Math.abs(b.x - cx) - Math.abs(a.x - cx));
      gente.forEach((u, i) => { u.dopo = i * 420 / quanti; S.fisse.push(S.luci.accendi(u.luce, [44, 30, 14], 'calda')); });
      const dura = 900;
      G.aggiungi('dietro', Infinity, (g, _, ms) => { for (const u of [...gente].sort((a, b) => a.y - b.y)) {
        const k = fermi ? 1 : Math.min(1, (ms - u.dopo) / dura);
        if (k <= 0) continue;
        const q = 1 - (1 - k) ** 2, x = Math.round(tra(cx + u.lato * 14, u.x, q)), y = Math.round(tra(186, u.y, q)), cammina = k < 0.94, p = cammina ? Math.floor((ms - u.dopo) / 90) % 4 : 1, apre = [4, 1, -4, -1][p], su = cammina && p % 2 ? 1 : 0, l = u.lato, b = y - 13 - su, t = b - u.alta;   // b: il fondo della giacca; t: le spalle
        const alza = fermi ? 1 : Math.max(0, Math.min(1, (ms - u.dopo - dura - 120) / 180)), mx = x + l * 10, my = Math.round(tra(t + 11, t - 3, alza));
        for (const [d, c] of [[1, ORLO_ALTI], [0, 0x34283a]]) { tassello(g, x - 4 + apre - d, b - 2, 4 + d * 2, 13 + d, c); tassello(g, x + 1 - apre - d, b - 2, 4 + d * 2, 13 + d, c); }
        for (const a of [apre - 4, 1 - apre]) tassello(g, x + a - (l < 0 ? 2 : 0), b + 10, 6, 3, 0x241a28);
        for (const [d, c] of [[1, ORLO_ALTI], [0, u.c[0]]]) Forme.poli(g, [[x - 5 - d, t - d], [x + 5 + d, t - d], [x + 7 + d, b + d], [x - 7 - d, b + d]], c);
        Forme.poli(g, [[x - l * 5, t], [x - l * 2, t], [x - l * 3, b], [x - l * 7, b]], u.c[1]);
        tassello(g, x - 5, t - 10, 10, 10, ORLO_ALTI); tassello(g, x - 4, t - 9, 8, 9, u.pelle); tassello(g, x - (l > 0 ? 4 : -2), t - 9, 2, 9, 0x6a4640);
        tassello(g, x + l * 2 - 1, t - 5 - alza, 2, 2, ORLO_ALTI);
        if (u.elmetto) { tassello(g, x - 6, t - 13, 12, 6, ORLO_ALTI); tassello(g, x - 5, t - 12, 10, 4, 0xad9266); tassello(g, x + (l > 0 ? 3 : -8), t - 9, 5, 2, 0x7c6444); } else tassello(g, x - 5, t - 11, 10, 4, u.c[1]);
        for (const [s, c] of [[5, ORLO_ALTI], [3, u.c[1]]]) Forme.poli(g, [[x + l * 3, t + 3 - s / 2], [mx, my - s / 2], [mx, my + s / 2], [x + l * 3, t + 3 + s / 2]], c);
        tassello(g, mx - 4, my + 2, 9, 11, ORLO_ALTI); tassello(g, mx - 3, my + 3, 7, 9, 0xad9266); tassello(g, mx - 2, my + 5, 5, 6, 0xffe08a); tassello(g, mx - 1, my + 6, 3, 3, 0xffffff);
        u.luce.x = mx; u.luce.y = my + 7;
      } });
      poi(G, S, 0, () => Effetti.fai('porta'));
      for (let i = 0; i < 4; i++) poi(G, S, 260 + i * 190, () => Effetti.fai('lampadina', { alto: 0.8 + i * 0.08 }));
      if (!fermi) schiarisci(S, ['#2c2440', '#342c4a', '#3e3656', '#4a4262'], 260);
      await G.pausa(1430);
    },
  },
});
// --- Ribalta: Le Fondamenta. Caduta la Cariatide ---
// Non regge più nessuno. Il soffitto viene giù tutto, le scale si chiudono e la squadra si butta dalla parte della porta. Poi silenzio, e sotto alle macerie una luce piccola. Non la commenta nessuno
TRIONFI.fondamenta = {
  tinte: [0x241e2a, 0x3a3038, 0x14101a, 0xe0a050],
  async scena({ G, S, eroi, capo, v }) {
    const { fermi } = G, { polvere } = ASPETTO.soffitto, fila = [...eroi].sort((a, b) => a.x - b.x), passo = Math.min(30, (v.l * 0.42 - 56) / Math.max(1, fila.length - 1)), da = Math.round(v.x + 56 + passo * (fila.length - 1) + 44);
    const terra = Math.round(Math.max(capo.y + 14, ...eroi.map(a => a.y + 6))), lume = { x: Math.round(Math.max(da + 76, Math.min(v.destra - 70, capo.x - 20))), y: terra - 46 };
    // Ogni masso ha tre tinte: piena, in luce e in ombra. Quando si fa buio restano quelle spente, e chi è vicino al lume prende le sue
    const PIETRE = [[0x6c665e, 0x8c8476, 0x443e3c], [0x7c7468, 0xa09684, 0x4e4842], [0x74493f, 0x96644f, 0x45292a], [0x565050, 0x706862, 0x383232]], SPENTE = [[0x3a3640, 0x4a4550, 0x28242e], [0x423d46, 0x544e58, 0x2c2832], [0x46323a, 0x583f44, 0x2e222a], [0x322e38, 0x403b46, 0x221f28]], ACCESE = [[0xb07038, 0xe8a850, 0x6a3c24], [0x6e4a38, 0x8e6242, 0x44302e]];
    const massi = [], file = Math.ceil((terra - v.y + 10) / 19);
    for (let r = 0; r < file; r++) for (let x = da + r * r * 1.3 + r * 9 + caso(-8, 14), i = r; x < v.destra + 24; i++) {
      const m = caso(13, 24) * (r % 3 ? 1 : 1.15), n = 5 + i % 3, gira = caso(0, 6), y = terra - r * 19 - m * 0.55 + caso(-5, 5), punti = Array.from({ length: n }, (_, k) => { const a = gira + (k + caso(-0.25, 0.25)) * Math.PI * 2 / n, q = m * caso(0.85, 1.12); return [Math.cos(a) * q * 1.2, Math.sin(a) * q * 0.8]; });
      massi.push({ x, y, m, punti, c: (i * 7 + r * 3) % 4, vicino: Math.hypot(x - lume.x, (y - lume.y) * 1.2), dopo: 430 + r * 1000 / file + caso(0, 200) }); x += m * 1.55;
    }
    massi.sort((a, b) => b.y - a.y || a.x - b.x);
    // Qualche trave di traverso
    for (let i = 0; i < 4; i++) { const n = Math.round(massi.length * (0.2 + i * 0.2)), { x, y } = massi[n]; if (massi[n].vicino > 75) massi.splice(n + 4, 0, { trave: true, x: Math.max(da + 20, x), y, a: [-0.5, 0.35, -0.2, 0.7][i], l: 62, vicino: 999, dopo: 760 + i * 220 }); }
    const luce = { k: 0 }, masso = (g, o, y) => {
      const [c, l, s] = !luce.k ? PIETRE[o.c] : o.vicino < 27 ? ACCESE[0] : o.vicino < 46 ? ACCESE[1] : SPENTE[o.c], f = (q, dx = 0, dy = 0) => o.punti.map(([X, Y]) => [o.x + X * q + dx, y + Y * q + dy]);
      Forme.poli(g, f(1 + 1.6 / o.m), ORLO_ALTI); Forme.poli(g, f(1), s); Forme.poli(g, f(0.86, -1, -1.5), c); Forme.poli(g, f(0.5, -o.m * 0.12, -o.m * 0.22), l);
    }, trave = (g, o, y) => { const q = girati(o.x, y, 1, o.a); for (const [e, c] of [[1, ORLO_ALTI], [0, luce.k ? 0x2e2428 : 0x5a3e2c]]) Forme.poli(g, q([[-o.l / 2 - e, -4 - e], [o.l / 2 + e, -4 - e], [o.l / 2 + e, 4 + e], [-o.l / 2 - e, 4 + e]]), c); Forme.poli(g, q([[-o.l / 2, -4], [o.l / 2, -4], [o.l / 2, -2], [-o.l / 2, -2]]), luce.k ? 0x3e3236 : 0x7c583c); };
    Effetti.fai('pietra'); S.scossa(6);
    G.crepe(capo.x, terra - 6, 150, { quante: 8, dura: 1500, colori: [0x14101a, 0x4a4048] });
    schiarisci(S, fermi ? ['#3a3852'] : ['#6a6486', '#545074', '#44415e', '#3a3852'], 420);
    [...S.fisse, S.torcia].forEach((l, i) => G.pausa(fermi ? 0 : 320 + i * 210).then(() => S.luci.spegni(l)));
    if (!fermi) {
      for (let i = 1; i < 8; i++) G.pausa(240 + i * 170).then(() => { S.scossa(i < 6 ? 6 + i : 4); if (i % 2) Effetti.fai(i > 4 ? 'schianto' : 'posa'); });
      for (let i = 0; i < 9; i++) G.pausa(560 + i * 110).then(() => { const m = massi[Math.round((0.05 + i * 0.1) * massi.length)]; G.polvere(m.x, m.y + 6, 42, polvere, { quanti: 9, misura: 1.1, dura: 620 }); });
      fila.forEach((a, i) => G.pausa(120 + (fila.length - i) * 35).then(() => G.vai(a, Math.round(v.x + 56 + i * passo), a.y, 460)));
    }
    G.aggiungi('davanti', Infinity, (g, _, ms) => {
      for (const m of massi) {
        const k = (fermi ? 1e4 : ms - m.dopo) / 300;
        if (k > 0) (m.trave ? trave : masso)(g, m, k < 1 ? Math.round(tra(v.y - 24, m.y, k * k)) : Math.round(m.y));
      }
      // La fessura tra i massi, e la luce che c'è dentro
      if (luce.k) { const { x, y } = lume, d = ms % 300 < 150 ? 0 : 1; for (const [l, a, c] of [[11, 8, ORLO_ALTI], [9, 6, 0x8a4a20], [6, 5, 0xe08a34], [3, 3, 0xffe9a0]]) Forme.poli(g, [[x - l, y + 2], [x - l * 0.4, y - a - (c === 0xe08a34 ? d : 0)], [x + l * 0.6, y - a * 0.8], [x + l, y + 1], [x + l * 0.5, y + a * 0.7], [x - l * 0.6, y + a * 0.8]], c); }
    });
    await G.pausa(1960);
    // Una sola, in tutta la sala
    const l = S.luci.accendi({ x: lume.x, y: lume.y + 2 }, [44, 30, 18], 'calda');
    S.fisse.push(l);
    luce.k = 1;
    Effetti.fai('brucia', { alto: 1 });
    await G.pausa(600);
  },
};
