/* TRIONFI: che cosa succede nella stanza quando si finisce una zona, prima della foto di gruppo (epilogo.js). Una voce per regione; chi non ce l'ha usa "comune".
   tinte: i quattro colori della foto di gruppo: fondo, raggi, pavimento, riga. scena riceve
     G: la regia, con i pezzi di regia.js e coreografie*.js; S: la stanza; eroi: chi c'è, già in piedi; capo: { x, y, petto, attore } del boss caduto (attore può mancare); v: la parte di stanza che si vede
   e finisce entro 2600 ms. Stesse regole delle coreografie: tinte piene, niente trasparenze, coordinate della stanza. Chi ha chiesto meno movimento (G.fermi) vede la stessa cosa senza niente che corre */
const TRIONFI = {
  comune: {
    tinte: [0x241a30, 0x3a2844, 0x140e1e, 0xffd45a],
    async scena({ G, S, capo }) {
      schiarisci(S, ['#6a6494', '#8c84b0']);
      S.luci.lampo(capo.x, capo.petto.y, ASPETTO.luci.ulti, 'calda', 900);
      G.colonna(capo.x, capo.y + 2, 70, C.oro, { dura: 1300 });
      await G.pausa(1100);
    },
  },
  // Il Re va in polvere e resta la corona; le candele si accendono da lì in poi, lungo tutto il muro, e le anime salgono da terra e se ne vanno
  cripta: {
    tinte: [0x1c2c30, 0x2c4448, 0x0e181c, 0x8ff0cc],
    async scena({ G, S, capo, v }) {
      const { fermi } = G, ferro = [0x14141f, 0x5a5a78], a = capo.attore;
      Effetti.fai('soffio');
      schiarisci(S, fermi ? ['#5c5480'] : ['#34305c', '#2a2a54', '#2a2a54', '#38345e', '#484270', '#5c5480']);
      S.fisse.push(S.luci.accendi({ x: capo.x, y: capo.y - 8 }, [84, 58, 34], 'verde'));
      // Il Re si sfalda dall'alto in basso, e il vento porta via i grani
      if (a?.sprite.active) {
        const s = a.sprite, { largo, alto, piedi } = a.a, da = Math.max(0, piedi[1] - 46), cala = k => { if (s.active) s.setCrop(0, Math.round(tra(da, alto, k)), largo, alto); };
        const grani = Array.from({ length: 90 }, (_, i) => { const q = Math.random(); return { t: q * 520, x: capo.x + caso(-34, 34), y: tra(capo.y - 44, capo.y + 2, q), vx: caso(-70, -14), vy: caso(-70, -18), vive: caso(380, 760), m: 1 + i % 3, c: [0x6a6480, 0xb4acc4, 0x8a3a4a, 0xf0e4d0][i % 4] }; });
        if (fermi) cala(1);
        else G.metti('davanti', 1300, (g, _, ms) => {
          cala(Math.min(1, ms / 560));
          for (const p of grani) { const t = ms - p.t; if (t > 0 && t < p.vive) { g.fillStyle(p.c); g.fillRect(Math.round(p.x + p.vx * t / 1000 * (1 + t / 400)), Math.round(p.y + p.vy * t / 1000), p.m, p.m); } }
        });
      }
      posato(G, 'terra', (g, ms) => {
        const x = Math.round(capo.x) + 4, y = Math.round(capo.y - 9 * (1 - Math.min(1, ms / 160)));
        Forme.poli(g, [[x - 9, y + 1], [x - 10, y - 10], [x - 4, y - 5], [x, y - 12], [x + 4, y - 5], [x + 10, y - 10], [x + 9, y + 1]], 0x14111c);
        Forme.poli(g, [[x - 8, y], [x - 8, y - 7], [x - 4, y - 3], [x, y - 10], [x + 4, y - 3], [x + 8, y - 7], [x + 8, y]], 0xffd45a);
        g.fillStyle(0xe8902c); g.fillRect(x - 8, y - 2, 16, 2); g.fillStyle(0xe03a3c); g.fillRect(x - 1, y - 5, 2, 2);
      }, 480);
      // Le candele: sui pilastri e sul muro, sugli altari delle nicchie, e sulla cornice in alto quando la si vede
      const posti = [];
      for (let n = -3; n <= 3; n++) for (const x of [200, 236, 288, 352, 404]) posti.push([x + n * 488, 128], [x + 244 + n * 488, 128]);
      const muro = posti.filter(([x]) => (x > 130 && x < 510) || x < -60 || x > 700), candele = [...muro, ...[8, 30, 84, 98, 544, 562, 580, 622].map(x => [x, 155, 1]), ...Array.from({ length: 40 }, (_, i) => [-480 + i * 41, -34, 1])]
        .filter(([x, y]) => x > v.x + 8 && x < v.destra - 8 && y > v.y + 40).sort((p, q) => Math.abs(p[0] - capo.x) - Math.abs(q[0] - capo.x));
      const passo = Math.min(75, 900 / candele.length);
      candele.forEach(([x, y, ritta], i) => {
        const dopo = fermi ? 0 : 420 + i * passo, larga = 40 + i * 7 % 3 * 6;
        poi(G, S, dopo, () => S.fisse.push(S.luci.accendi({ x, y: y - 14 }, [larga, larga - 16, 13], 'calda')));
        if (!fermi && !(i % 3)) poi(G, S, dopo, () => Effetti.fai('brucia', { alto: 1 + i * 0.03 }));
        posato(G, 'dietro', (g, ms) => {
          const r = (X, Y, l, h, c) => { g.fillStyle(c); g.fillRect(x + X, y + Y, l, h); };
          if (!ritta) { r(-6, 0, 12, 4, ferro[0]); r(-5, 0, 10, 2, ferro[1]); r(-2, 4, 4, 6, ferro[0]); }
          r(-3, -10, 6, 10, ferro[0]); r(-2, -9, 4, 9, 0xe8dcc0); r(-2, -9, 1, 5, 0xffffff); r(1, -9, 1, 9, 0xb49c80);
          const k = frena(Math.min(1, ms / 160));
          Forme.fiamma(g, x, y - 9, (ms < 160 ? 22 * k : 14) , 8, fermi ? 0 : ms, i, C.fuoco);
        }, dopo);
      });
      // Le anime: una per tomba, più quella del Re, che è la più grande
      const quante = Math.max(7, Math.round(v.l / 80)), anime = Array.from({ length: quante }, (_, i) => ({ x: v.x + 30 + (v.l - 60) * (i + caso(0.2, 0.8)) / quante, y: caso(196, Math.max(204, capo.y + 6)), t: 620 + i * 5 % quante * 90, dura: caso(1050, 1300), s: caso(6, 8), f: caso(0, 7) }));
      anime.push({ x: capo.x, y: capo.y - 4, t: 700, dura: 1500, s: 11, f: 1 });
      for (const p of anime) p.luce = { x: p.x, y: 9999 };
      for (const p of anime.filter((_, i) => i % 2 || i === quante)) S.fisse.push(S.luci.accendi(p.luce, [p.s * 6, p.s * 4, p.s * 2], 'verde'));
      poi(G, S, 600, () => Effetti.fai('evoca')); poi(G, S, 1250, () => Effetti.fai('luce'));
      G.aggiungi('davanti', 3400, (g, _, ms) => { for (const p of anime) {
        const k = fermi ? 0.42 : (ms - p.t) / p.dura;
        if (k <= 0 || k > 1.2) continue;
        const x = Math.round(p.x + Math.sin(k * 5 + p.f) * 10), y = Math.round(tra(p.y, Math.min(v.y, -10) - 40, k < 0.3 ? k * 0.55 : 0.165 + (k - 0.3) * 1.2));
        p.luce.x = x; p.luce.y = y;
        animella(g, x, y, p.s * Math.min(1, k / 0.12), fermi ? 0 : ms, p.f);
      } });
      await G.pausa(2350);
    },
  },
  // La forgia esplode: una colata esce dalla bocca del forno e corre nella canaletta, il metallo sprizza a fontana, poi tutto si raffredda e resta il vapore
  fucina: {
    tinte: [0x3c1410, 0x5e2214, 0x1c0a0a, 0xff8a2c],
    async scena({ G, S, v }) {
      const { fermi } = G, X = 320, bocca = 127, via = 320;
      const CALDI = [C.fuoco, C.fuoco, [0xa83020, 0xe8642c, 0xffb04a], [0x742420, 0xb84424, 0xe87a34], [0x4a2024, 0x7c2c24, 0xb84424]], calore = ms => CALDI[Math.max(0, Math.min(4, Math.floor((ms - 780) / 230)))];
      Effetti.fai('carica');
      S.scossa(4);
      if (!fermi) await G.metti('dietro', via, (g, k, ms) => { Forme.fiamma(g, X, bocca, tra(20, 44, k), 44, ms, 1, C.fuoco); });
      const luci = [[X, 150, [260, 180, 104]], [70, 150, [150, 104, 60]], [570, 150, [150, 104, 60]]].map(([x, y, r]) => S.luci.accendi({ x, y }, r, 'ulti'));
      S.fisse.push(...luci);
      [780, 1010, 1240, 1470].forEach((ms, i) => poi(G, S, fermi ? 0 : ms, () => { for (const l of luci) Object.assign(l, { forza: [0.85, 0.7, 0.58, 0.48][i], tinta: i > 1 ? 'rossa' : i ? 'calda' : 'ulti' }); }));
      Effetti.fai('esplode'); Effetti.fai('fiamma');
      if (!fermi) { S.scossa(12); G.bagliore(X, 104, 120, [0xc93a22, 0xff8a2c, 0xffe08a, 0xffffff], { dura: 420, punte: 9 }); }
      G.onda(X, 190, 260, [0xffe08a, 0xff8a2c, 0xc93a22], { dura: 620, spesso: 14, schiaccia: 0.2, strato: 'terra' });
      // La canaletta si riempie dal forno e dalle vasche, la colata scende dalla bocca e fa una pozza
      posato(G, 'dietro', (g, ms) => {
        const T = calore(ms), corre = 60 + ms * 0.62, onda = i => fermi ? 0 : Math.round(Math.sin(ms / 90 + i) * 1.5), freddo = T === CALDI[4];
        for (const [i, c] of T.entries()) for (const x of [X, 70, 570, -168, 808]) { const l = Math.round(corre * (x === X ? 1 : 0.6) - i * 7); g.fillStyle(c); g.fillRect(x - l, 188 + i * 2, l * 2, 9 - i * 4 || 1); }
        T.forEach((c, i) => {
          const m = 27 - i * 8, giu = Math.min(1, ms / 150), y = tra(bocca, 190, giu), p = [];
          for (let k = 0; k <= 5; k++) p.push([X - m - onda(k) - (k === 5 ? 6 : 0), tra(bocca - 4, y, k / 5)]);
          for (let k = 5; k >= 0; k--) p.push([X + m + onda(k + 2) + (k === 5 ? 6 : 0), tra(bocca - 4, y, k / 5)]);
          Forme.poli(g, p, c);
          if (giu === 1) Forme.disco(g, X, 193, Math.min(1, (ms - 150) / 400) * (84 - i * 22), c, 0.11);
        });
        if (freddo) { g.fillStyle(0x2a1820); for (const [x, y, l] of [[-18, 136, 12], [4, 150, 16], [-12, 166, 14], [-52, 191, 22], [20, 194, 30]]) g.fillRect(X + x, y, l, 3); }
        Forme.fiamma(g, X, bocca, ms < 780 ? 46 : Math.max(16, 46 - (ms - 780) / 18), ms < 780 ? 46 : 34, fermi ? 0 : ms, 1, ms < 1240 ? C.fuoco : C.fuoco.slice(0, 2));
      });
      // Le fontane: la bocca del forno, le vasche di lato, e più bassa la canaletta
      const getti = [[X, 112, 470, 130, 0, 150], [70, 164, 380, 70, 60, 90], [570, 164, 380, 70, 60, 90], [-168, 164, 380, 70, 60, 60], [808, 164, 380, 70, 60, 60], [196, 190, 300, 46, 260, 60], [444, 190, 300, 46, 260, 60]].filter(([x]) => x > v.x - 40 && x < v.destra + 40);
      if (fermi) for (const [x, y, f] of getti) G.sprizza(x, y, { quanti: 30, colori: C.fuoco, forza: f * 0.6, apertura: 60, dura: 900 });
      else {
        const gocce = getti.flatMap(([x, y, forza, largo, dopo, n]) => Array.from({ length: n }, (_, i) => { const t = dopo + i / n * 640; return { x: x + caso(-6, 6), y, t, vx: caso(-1, 1) * largo * 1.3, vy: -forza * caso(0.55, 1) * (t > 520 ? 0.7 : 1), giu: caso(190, 232), m: Math.round(caso(2, 4.4)), c: [0xffffff, 0xffe08a, 0xffe08a, 0xff8a2c, 0xc93a22][i % 5] }; }));
        G.aggiungi('davanti', 2400, (g, _, ms) => { for (const p of gocce) {
          const t = (ms - p.t) / 1000;
          if (t < 0) continue;
          const y = p.y + p.vy * t + 340 * t * t, vy = p.vy + 680 * t;
          if (y >= p.giu && vy > 0) { p.fine ??= { x: Math.round(p.x + p.vx * t), t: ms }; if (ms - p.fine.t < 260) { g.fillStyle(ms - p.fine.t < 120 ? 0xff8a2c : 0xc93a22); g.fillRect(p.fine.x - 1, Math.round(p.giu), p.m + 2, 2); } continue; }
          const x = Math.round(p.x + p.vx * t);
          g.fillStyle(p.c); g.fillRect(x, Math.round(y), p.m, p.m + Math.min(5, Math.round(Math.abs(vy) / 70)));
        } });
        for (const [ms, forte] of [[260, 6], [560, 5]]) poi(G, S, ms, () => { S.scossa(forte); Effetti.fai('fiamma'); });
      }
      // Il vapore: il fuoco si è calmato
      const sbuffi = [[X, 184, 74], [X, 120, 20], [196, 190, 40], [444, 190, 40], [70, 172, 40], [570, 172, 40]].flatMap(([x, y, l], i) => Array.from({ length: i ? 5 : 9 }, (_, k) => ({ x: x + caso(-l, l), y, r: caso(9, 20), su: caso(46, 96), t: caso(0, 420), f: caso(0, 7) })));
      poi(G, S, fermi ? 0 : 1180, () => Effetti.fai('scotta'));
      G.aggiungi('davanti', 2300, (g, _, ms) => { for (const [c, m] of [[0x6c6272, 0], [0x8a8090, 4]]) for (const p of sbuffi) { const k = fermi ? 0.45 : (ms - p.t) / 900; if (k > 0 && k < 1) Forme.disco(g, p.x + Math.sin(k * 4 + p.f) * 8, p.y - p.su * frena(k) - m, p.r * (k < 0.35 ? 0.4 + k / 0.35 * 0.6 : 1 - (k - 0.35) / 0.65) - m, c, 0.86); } }, fermi ? 0 : 1180);
      await G.pausa(fermi ? 1500 : 1980);
    },
  },
  // La folla fa la ola, il cancello si alza e lascia entrare la luce, dagli spalti piovono petali e monete e la squadra salta di gioia
  arena: {
    tinte: [0x50321a, 0x744c24, 0x26180c, 0xffc23c],
    async scena({ G, S, eroi, v }) {
      const { fermi } = G, su = [0xe03a3c, 0xffd45a, 0x7fc4ff, 0xffffff];
      Effetti.fai('folla');
      schiarisci(S, fermi ? ['#8e7488'] : ['#78688c', '#8e7488'], 180);
      // Chi sta sugli spalti: niente gente sulla scala, sui pilastri e sulla loggia sopra al cancello
      const gente = [];
      for (let r = 0; r < 10; r++) for (let x = Math.floor(v.x / 14) * 14; x < v.destra; x += 14) {
        const y = 106 - r * 14, X = x + (r % 2 ? 7 : 0), n = Math.abs(Math.sin(X * 12.9 + r * 78.2) * 43758.5) % 1;
        if (n < 0.42 || y < v.y || ((X - 180) % 244 + 244) % 244 < 34 || (X > 256 && X < 384 && y > 44) || (X > 52 && X < 88) || (X > 554 && X < 590)) continue;
        gente.push({ x: X, y, r, n, c: [0x6462a0, 0xb0625e, 0x7c7cbc, 0xc8945c][Math.floor(n * 97) % 4], porta: n > 0.74 ? su[Math.floor(n * 991) % 4] : null });
      }
      gente.reverse();
      posato(G, 'dietro', (g, ms) => { for (const p of gente) tifoso(g, p, fermi ? 0 : Math.max(0, Math.sin(ms / 105 - p.x / 34 + p.n)) * Math.min(1, ms / 200) * 9, fermi || Math.sin(ms / 105 - p.x / 34 + p.n) > 0.1); });
      // Il cancello: la volta resta piena di luce e la grata sale a strappi
      const X = 320, volta = x => 114 + Math.max(0, Math.abs(x - X) - 14) ** 2 * 0.09;
      posato(G, 'dietro', (g, ms) => {
        const k = Math.min(1, Math.floor(ms / 70) * 70 / 620), giu = Math.round(tra(181, 126, k)), bordo = [];
        for (let x = X - 27; x <= X + 27; x += 6) bordo.push([x, volta(x)]);
        Forme.poli(g, [[X - 27, 182], ...bordo, [X + 27, 182]], 0xffd88a);
        Forme.poli(g, [[X - 17, 182], [X - 17, 134], [X - 8, 124], [X + 8, 124], [X + 17, 134], [X + 17, 182]], 0xfff6d8);
        g.fillStyle(0x4a4058);
        for (let x = X - 26; x <= X + 24; x += 10) { const y = Math.round(volta(x)); if (giu > y) { g.fillRect(x, y, 4, giu - y); Forme.poli(g, [[x, giu], [x + 4, giu], [x + 2, giu + 5]], 0x4a4058); } }
        for (let y = giu - 5; y > 118; y -= 11) { const l = 27 - Math.max(0, Math.ceil((130 - y) * 0.7)); g.fillRect(X - l, y, l * 2, 3); }
      }, 260);
      posato(G, 'terra', (g, ms) => { const k = frena(Math.min(1, ms / 500)), y = Math.min(v.sotto, 330), l = tra(27, 27 + (y - 184) * 0.75, k), Y = tra(184, y, k); Forme.poli(g, [[X - 27, 184], [X + 27, 184], [X + l, Y], [X - l, Y]], 0xf4d49c); }, 420);
      poi(G, S, fermi ? 0 : 260, () => { Effetti.fai('catenaccio'); S.fisse.push(S.luci.accendi({ x: X, y: 160 }, [120, 84, 52], 'ulti')); });
      // Le monete rimbalzano e restano sulla sabbia
      const terra = Math.min(v.sotto - 30, Math.max(...eroi.map(a => a.y), 226) + 8), monete = Array.from({ length: Math.round(v.l / 11) }, (_, i) => ({ x: v.x + Math.random() * v.l, da: caso(30, 96), giu: caso(188, terra), t: i % 9 * 130 + caso(0, 160), vx: caso(-22, 22), f: caso(0, 3) }));
      G.aggiungi('davanti', 3600, (g, _, ms) => { for (const p of monete) {
        const t = fermi ? 9 : (ms - 200 - p.t) / 1000, cade = 0.62, b = 0.3;
        if (t < 0) continue;
        const a = t < cade ? 0 : (t - cade) / b, y = t < cade ? tra(p.da - 60 * Math.sin(t / cade * Math.PI) * 0.4, p.giu, (t / cade) ** 2) : p.giu - (a < 1 ? 14 * 4 * a * (1 - a) : 0), ferma = a >= 1, l = ferma ? 3 : Math.max(1, Math.round(3 * Math.abs(Math.cos(t * 16 + p.f)))), x = Math.round(p.x + p.vx * Math.min(t, cade + b)), q = ferma ? G.penne.terra : g, h = ferma ? 2 : 3;
        q.fillStyle(0x7c4a14); q.fillRect(x - l - 1, Math.round(y) - h, l * 2 + 2, h * 2); q.fillStyle(0xffd45a); q.fillRect(x - l, Math.round(y) - h + 1, l * 2, h * 2 - 2); q.fillStyle(0xfff6c8); q.fillRect(x - l, Math.round(y) - h + 1, 1, 1);
      } });
      for (const ms of [0, 620, 1240]) poi(G, S, ms, () => S.petali());
      for (const ms of [500, 900, 1300]) poi(G, S, ms, () => Effetti.fai('moneta', { alto: caso(0.9, 1.15) }));
      poi(G, S, 1050, () => Effetti.fai('folla'));
      if (!fermi) for (const giro of [0, 1]) eroi.forEach((a, i) => poi(G, S, 380 + giro * 940 + i * 150, async () => {
        if (!a.sprite.active) return;
        if (giro) a.anima('attacco');
        await G.salta(a, a.casa.x, a.casa.y, giro ? 34 : 22, giro ? 420 : 340);
        G.polvere(a.x, a.y + 2, 16, C.polvere, { misura: 0.6, dura: 260, quanti: 5 });
      }));
      await G.pausa(fermi ? 1500 : 2450);
    },
  },
  // Le crepe partono dal trono e corrono su tutta la parete; poi il castello va in frantumi e dietro c'è l'alba
  castello: {
    tinte: [0x1e4664, 0x2e6488, 0x0e2638, 0xbff0ff],
    async scena({ G, S, v }) {
      const { fermi } = G, cx = 320, cy = 104, base = 181, scoppio = 760, CIELO = 0xf4cfa0, n = 26;
      // La ragnatela: raggi storti e anelli che si allargano. Le crepe la disegnano, poi i pezzi si staccano proprio lì
      const lontano = Math.hypot(Math.max(cx - v.x, v.destra - cx), Math.max(cy - v.y, 80)) + 40, raggi = [0, 24];
      while (raggi.at(-1) < lontano) raggi.push(raggi.at(-1) * 1.34 + 14);
      const angoli = Array.from({ length: n }, (_, i) => (i + caso(-0.3, 0.3)) * giro / n), nodi = angoli.map(a => raggi.map((r, j) => {
        const b = a + (j ? caso(-0.07, 0.07) : 0), m = j && j < raggi.length - 1 ? r * caso(0.9, 1.1) : r, s = Math.sin(b), q = s > 0 ? Math.min(m, (base - cy) / s) : m;
        return [cx + Math.cos(b) * q, cy + s * q];
      }));
      const pezzi = [], vetro = [0x8fb8dc, 0xc4dcf0, 0x6890bc, 0xe4f4fc, 0xa8cce4];
      for (let i = 0; i < n; i++) for (let j = 1; j < raggi.length; j++) {
        const [a, b, c, d] = [nodi[i][j - 1], nodi[i][j], nodi[(i + 1) % n][j], nodi[(i + 1) % n][j - 1]];
        for (const t of [[a, b, c], [a, c, d]]) {
          const area = Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2, x = medio(t.map(p => p[0])), y = medio(t.map(p => p[1]));
          if (area < 12 || x < v.x - 50 || x > v.destra + 50 || y < v.y - 50) continue;
          const r = Math.hypot(x - cx, y - cy) || 1;
          pezzi.push({ t, x, y, q: t.map(p => [p[0] - x, p[1] - y]), dopo: r / lontano * 340 + caso(0, 60), vx: (x - cx) / r * caso(30, 130) + caso(-20, 20), vy: (y - cy) / r * 70 - caso(10, 90), gira: caso(-5, 5), c: vetro[pezzi.length * 7 % 5], giu: caso(188, Math.min(v.sotto, 330)), m: 0.24 + Math.random() * 0.2 });
        }
      }
      const linea = (g, [x0, y0], [x1, y1], w, c) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, dx = -(y1 - y0) / l * w, dy = (x1 - x0) / l * w; if (l > 1.5) Forme.poli(g, [[x0 - dx, y0 - dy], [x1 - dx, y1 - dy], [x1 + dx, y1 + dy], [x0 + dx, y0 + dy]], c); };
      const fin = ms => lontano * (ms < 260 ? 0.2 * frena(ms / 260) : ms < 500 ? 0.2 + 0.25 * frena((ms - 260) / 240) : 0.45 + 0.6 * frena(Math.min(1, (ms - 500) / 220)));
      if (!fermi) {
        G.metti('dietro', scoppio, (g, _, ms) => { const R = fin(ms); for (const [c, w, s] of [[0x2c4870, 1.6, 1], [0xffffff, 0.8, 0]]) nodi.forEach((p, i) => { for (let j = 1; j < raggi.length && raggi[j - 1] < R; j++) {
          const k = Math.min(1, (R - raggi[j - 1]) / (raggi[j] - raggi[j - 1])), a = [p[j - 1][0] + s, p[j - 1][1] + s];
          linea(g, a, [tra(a[0], p[j][0] + s, k), tra(a[1], p[j][1] + s, k)], w + (j < 4 ? 0.7 : 0), c);
          if (k === 1 && (i * 5 + j * 3) % 4) { const q = nodi[(i + 1) % n][j]; linea(g, [p[j][0] + s, p[j][1] + s], [q[0] + s, q[1] + s], w * 0.8, c); }
        } }); });
        [[0, 3], [260, 4], [500, 6]].forEach(([ms, forte], i) => poi(G, S, ms, () => { Effetti.fai('schegge', { alto: 1.2 - i * 0.15 }); S.scossa(forte); G.sprizza(cx, cy, { quanti: 10 + i * 6, colori: C.ghiaccio, forza: 120 + i * 60, dura: 460, suolo: 190 }); }));
        await G.pausa(scoppio);
        S.scossa(12);
        G.bagliore(cx, cy, 190, [0x9fd8ff, 0xffffff, 0xffffff], { dura: 320, punte: 8 });
      }
      Effetti.fai('vetro'); Effetti.fai('schianto');
      // Entra la luce: è giorno, e le lampade non servono più
      S.luci.giorno = true;
      for (const l of [...S.fisse, S.torcia]) S.luci.spegni(l);
      schiarisci(S, fermi ? ['#e4dcec'] : ['#a8a4d0', '#c8c0dc', '#e4dcec'], 160);
      const pieno = 470;
      posato(G, 'dietro', (g, ms) => {
        if (ms < pieno) for (const p of pezzi) { if (ms > p.dopo) Forme.poli(g, p.t, CIELO); }
        else {
          g.fillStyle(CIELO); g.fillRect(v.x, v.y, v.l, base + 1 - v.y);
          const sole = 136 - Math.round(16 * frena(Math.min(1, (ms - pieno) / 900)));
          for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + 0.25) / 9), b = a + Math.PI / 18; Forme.poli(g, [[cx, sole], [cx + Math.cos(a) * 1300, sole + Math.sin(a) * 1300], [cx + Math.cos(b) * 1300, sole + Math.sin(b) * 1300]], 0xfbe2bc); }
          Forme.disco(g, cx, sole, 46, 0xfff6e0); Forme.disco(g, cx, sole, 34, 0xffffff);
          for (const [c, y, a, p, s] of [[0x8a6a88, 142, 26, 92, 0], [0x54486c, 162, 18, 64, 30]]) for (let x = Math.floor((v.x - 100) / p) * p + s; x < v.destra + p; x += p) { const h = a * (0.6 + Math.abs(Math.sin(x * 1.7)) * 0.7); Forme.poli(g, [[x - p * 0.8, base + 1], [x - p * 0.55, y + 10], [x, y - h + 10], [x + p * 0.5, y + 8], [x + p * 0.8, base + 1]], c); }
        }
        // I denti di vetro rimasti nella cornice
        if (ms >= pieno) for (let i = Math.floor(v.x / 19); i * 19 < v.destra; i++) {
          const q = Math.abs(Math.sin(i * 12.9) * 437.5) % 1, x = i * 19 + Math.round(q * 8), h = 4 + q * q * 40, l = 7 + q * 12, punta = x + l * (i % 3 ? 0.15 : 0.95);
          if (q < 0.22) continue;
          Forme.poli(g, [[x, base + 1], [punta, base - h], [x + l, base + 1]], 0x5f86b4); Forme.poli(g, [[x, base + 1], [punta, base - h], [x + l * 0.45, base + 1]], 0xdceefa);
        }
        pezzi.forEach((p, i) => {
          const t = (ms - p.dopo) / 1000;
          if (fermi) { if (i % 3 === 0) scaglia(g, p.x, p.giu, p.q, 1, p.m, p.c); return; }
          if (t < 0) return;
          const x = p.x + p.vx * t, y = p.y + p.vy * t + 520 * t * t;
          if (y < p.giu) return scaglia(g, x, y, p.q, p.gira * t, Math.max(p.m, 0.94 - t * 0.6), p.c);
          if (i % 3 === 0) scaglia(g, p.x + p.vx * 0.5, p.giu, p.q, 1, p.m * 0.8, p.c, 0.35);
        });
      });
      if (!fermi) { poi(G, S, 260, () => { S.scossa(6); Effetti.fai('scudoRotto'); }); poi(G, S, 640, () => Effetti.fai('assoluzione')); }
      await G.pausa(fermi ? 1700 : 1760);
    },
  },
  // La notte scende dietro agli archi, le lampade si spengono, si accendono le stelle e la costellazione della Torre, e una cometa passa e rischiara la sala
  osservatorio: {
    tinte: [0x161c50, 0x262e74, 0x0a0d28, 0xfff07a],
    async scena({ G, S, v }) {
      const { fermi } = G, cielo = S.strati[0], notte = [0x9a5c8c, 0x5a4c98, 0x34429a], terra = 139;
      // Una penna in più, tra il cielo e la sala: quello che si disegna qui si vede solo dagli archi
      cielo.setDepth(-2);
      G.penne.cielo ??= S.add.graphics().setDepth(-1);
      Effetti.fai('soffio');
      schiarisci(S, fermi ? ['#5c64a0'] : ['#705888', '#645890', '#5c5e9a', '#5c64a0'], 200);
      [...S.fisse, S.torcia].forEach((l, i) => poi(G, S, fermi ? 0 : 120 + i * 130, () => S.luci.spegni(l)));
      const comincia = 700, cometa = 1250, dura = 860, archi = [];
      for (let n = -8; n < 9; n++) { const x = 212 + n * 122; if (x + 91 > v.x && x < v.destra) archi.push(x); }
      const lontana = (x, y) => { const k = Math.max(0, Math.min(1, ((x - 268) * 132 + (y - 165) * -165) / 44649)); return Math.hypot(x - 268 - 132 * k, y - 165 + 165 * k) > 32; };   // il telescopio non si copre
      const stelle = archi.flatMap(X => Array.from({ length: 15 }, (_, i) => ({ x: Math.round(X + 7 + (i * 0.618 + Math.random() * 0.1) % 1 * 77), y: Math.round(caso(0, 124)), t: comincia + caso(0, 700), f: caso(0, 7), g: i % 4 === 0 }))).filter(s => lontana(s.x, s.y) && ![[48, 40, 26], [597, 46, 34], [537, 24, 14]].some(([x, y, q]) => Math.hypot(s.x - x, s.y - y) < q) && s.y > -8 + Math.max(0, Math.abs(s.x - archi.find(X => s.x > X && s.x < X + 91) - 45) - 26) * 1.2);
      // Sugli schermi alti si vede anche il tetto di vetro: qualche stella in ogni lastra
      for (let X = Math.floor(v.x / 80) * 80; X < v.destra; X += 80) for (const [su, giu] of [[-362, -300], [-282, -218], [-202, -160]]) if (giu > v.y) for (let i = 0; i < 3; i++) stelle.push({ x: Math.round(caso(X + 12, X + 72)), y: Math.round(caso(su, giu)), t: comincia + caso(0, 700), f: caso(0, 7), g: !i });
      posato(G, 'cielo', (g, ms) => {
        notte.forEach((c, i) => { const giu = tra(v.y - 60, terra + 2, spinge(Math.max(0, Math.min(1, (ms - i * 130) / 560)))); if (giu > v.y) { g.fillStyle(c); g.fillRect(v.x - 10, v.y, v.l + 20, Math.round(giu - v.y)); } });
        if (ms < 300) return;
        g.fillStyle(0x222a68); g.fillRect(v.x - 10, terra, v.l + 20, 60);
        for (const n of [-1, 0, 1]) Forme.poli(g, [[389 + n * 488, terra], [450 + n * 488, 66], [511 + n * 488, terra]], 0x222a68);
      });
      posato(G, 'davanti', (g, ms) => { for (const s of stelle) {
        const t = ms - s.t;
        if (t < 0) continue;
        const nasce = t < 130, viva = !fermi && Math.sin(ms / 160 + s.f) > 0.55;
        g.fillStyle(s.g ? 0xfff0b0 : 0xd4dcff); g.fillRect(s.x, s.y, s.g ? 2 : 1, s.g ? 2 : 1);
        if (nasce || (s.g && !viva)) { const m = nasce ? 3 : 2; g.fillRect(s.x - m, s.y, m * 2 + 2, s.g ? 2 : 1); g.fillRect(s.x, s.y - m, s.g ? 2 : 1, m * 2 + 2); }
      } });
      // La costellazione sta dove c'era il sole: base, muri, merli e guglia
      const p = [[236, 118], [240, 72], [230, 66], [230, 46], [246, 54], [255, 28], [264, 54], [280, 46], [280, 66], [270, 72], [274, 118]], righe = [...p.slice(1).map((_, i) => [i, i + 1]), [10, 0], [1, 9]];
      posato(G, 'davanti', (g, ms) => {
        righe.forEach(([a, b], i) => { const k = Math.min(1, (ms - i * 62) / 110); if (k > 0) Forme.lama(g, ...p[a], tra(p[a][0], p[b][0], k), tra(p[a][1], p[b][1], k), 4, [0x9ab0ff, 0xe4ecff]); });
        p.forEach(([x, y], i) => { const t = ms - i * 62; if (t > 0) Forme.stella(g, x, y, t < 140 ? 13 : i === 5 ? 12 : 8, [0xffe08a, 0xffffff]); });
      }, comincia + 60);
      poi(G, S, fermi ? 0 : comincia, () => { Effetti.fai('luce'); S.fisse.push(S.luci.accendi({ x: 255, y: 80 }, [96, 66, 40], 'fredda')); });
      poi(G, S, comincia + 640, () => Effetti.fai('luce', { alto: 1.3 }));
      // La cometa: passa dietro alle colonne, e la sua luce attraversa la sala
      if (!fermi) {
        const dove = { x: v.destra + 80, y: 30 };
        S.fisse.push(S.luci.accendi(dove, [170, 116, 66], 'fredda'));
        poi(G, S, cometa, () => Effetti.fai('giro'));
        G.aggiungi('cielo', dura, (g, k) => {
          const x = tra(v.destra + 60, v.x - 270, k), y = 34 + 46 * k + 10 * Math.sin(k * 3);
          Object.assign(dove, { x, y });
          [[20, 0x6f9cff], [12, 0xbfe0ff], [6, 0xffffff]].forEach(([w, c], i) => Forme.poli(g, [[x, y - w / 2], [x + 260 - i * 60, y - 34 + i * 8], [x + 190 - i * 50, y - 12 + i * 2], [x, y + w / 2]], c));
          Forme.stella(g, x, y, 26, [0xbfe0ff, 0xffffff], k * 9); Forme.disco(g, x, y, 11, 0xbfe0ff); Forme.disco(g, x, y, 8, 0xffffff);
        }, cometa).allaFine = () => { dove.y = 9999; };
      }
      await G.pausa(fermi ? 1500 : 2350);
    },
  },
  // Si spengono le luci di sala, due riflettori cercano la squadra, dalla platea volano le rose, ognuno fa l'inchino e il sipario cala su tutto
  teatro: {
    tinte: [0x4c0e22, 0x721a34, 0x24060f, 0xff7a9a],
    async scena({ G, S, eroi, v }) {
      const { fermi } = G, chi = eroi.length ? eroi : [{ x: v.cx, y: 226 }], xs = chi.map(a => a.x), x0 = Math.min(...xs), x1 = Math.max(...xs), mezzo = { x: (x0 + x1) / 2, y: medio(chi.map(a => a.y)) }, largo = (x1 - x0) / 2 + 34;
      Effetti.fai('posa');
      schiarisci(S, fermi ? ['#54304c'] : ['#54304c', '#40243e'], 160);
      S.fisse.forEach(l => S.luci.spegni(l)); S.luci.spegni(S.torcia);
      // I riflettori: due fasci che partono da lontano e si fermano sulla squadra
      const fari = [-1, 1].map(l => ({ l, da: v.cx + l * v.l * 0.44, x: v.cx - l * v.l * 0.3 }));
      for (const f of fari) S.fisse.push(S.luci.accendi(f, [100, 72, 46].map(r => Math.round(r * Math.max(1, largo / 120))), 'calda'));
      posato(G, 'dietro', (g, ms) => { for (const f of fari) {
        const k = Math.min(1, ms / 560), r = largo * 0.62;
        f.x = tra(v.cx - f.l * v.l * 0.34, mezzo.x + f.l * largo * 0.4, k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2); f.y = mezzo.y - 20;
        const Y = mezzo.y - 2;
        Forme.poli(g, [[f.da - 9, v.y], [f.da + 9, v.y], [f.x + r, Y], [f.x - r, Y]], 0xffe4c4);
      } for (const f of fari) { Forme.disco(g, f.x, mezzo.y - 2, largo * 0.62 + 3, 0xe8a85c, 0.26); Forme.disco(g, f.x, mezzo.y - 2, largo * 0.62, 0xffe6ac, 0.26); } });
      // Le rose: partono dalle poltrone e finiscono ai loro piedi
      const rose = Array.from({ length: Math.round(v.l / 24) }, (_, i) => { const a = chi[i % chi.length]; return { a: { x: caso(v.x + 20, v.destra - 20), y: caso(84, 150) }, b: { x: Math.max(v.x + 24, Math.min(v.destra - 24, a.x + caso(-40, 40))), y: a.y + caso(-12, 12) }, alto: caso(40, 80), t: 260 + i * 900 / (v.l / 24), g: caso(5, 11) * (i % 2 ? 1 : -1), f: caso(0, 6) }; });
      G.aggiungi('davanti', 3600, (g, _, ms) => { for (const r of rose) {
        const k = fermi ? 1 : (ms - r.t) / 520;
        if (k <= 0) continue;
        const { x, y } = curva(r.a, r.b, r.alto, Math.min(1, k));
        rosa(k >= 1 ? G.penne.terra : g, x, y, k >= 1 ? (r.f > 3 ? 0.35 : 2.8) : r.f + r.g * k, k >= 1 ? 1 : 0.7 + 0.5 * k);
      } });
      Effetti.fai('folla');
      for (const ms of [120, 700]) poi(G, S, ms, () => S.petali());
      poi(G, S, fermi ? 0 : 640, () => Effetti.fai('inchino'));
      if (!fermi) eroi.forEach((a, i) => poi(G, S, 640 + i * 70, async () => {
        if (!a.sprite.active) return;
        await G.muovi(a.sprite, { angle: 24 }, 200);
        await G.pausa(260);
        await G.muovi(a.sprite, { angle: 0 }, 180);
      }));
      // Il sipario: pieghe a tre rossi, frangia d'oro, un rimbalzo quando tocca
      const orlo = v.sotto - 14 - ASPETTO.epilogo.banda - 9, cala = fermi ? 700 : 1400, tempo = 460, piega = 32;
      poi(G, S, cala, () => posato(G, 'davanti', (g, ms) => {
        const k = Math.min(1, ms / tempo), balzo = ms > tempo && ms < tempo + 200 ? Math.sin((ms - tempo) / 200 * Math.PI) * 9 : 0, giu = Math.round(tra(v.y - 20, orlo, spinge(k)) - balzo);
        for (let x = v.cx - Math.ceil(v.l / 2 / piega) * piega, i = 0; x < v.destra; x += piega, i++) {
          const X = Math.round(x), su = i % 2 ? 0 : 3, r = (dx, l, c, s = 0) => { g.fillStyle(c); g.fillRect(X + dx, v.y, l, Math.max(0, giu - su - s - v.y)); };
          r(0, piega, 0xa81c34); r(0, 7, 0x5a0c20); r(7, 5, 0x841428); r(16, 7, 0xd03048); r(18, 2, 0xf06070); r(27, 5, 0x841428);
          const y = giu - su;
          g.fillStyle(0x5a3010); g.fillRect(X, y - 15, piega, 17); g.fillStyle(0xe8a83c); g.fillRect(X, y - 14, piega, 6); g.fillStyle(0xfff0a8); g.fillRect(X + 14, y - 14, 9, 2);
          for (let q = 1; q < piega; q += 4) { g.fillStyle(q % 8 > 3 ? 0xc87c24 : 0xffd45a); g.fillRect(X + q, y - 7, 3, 9); }
        }
      }));
      poi(G, S, cala, () => Effetti.fai('soffio'));
      poi(G, S, cala + tempo, () => { Effetti.fai('schianto'); S.scossa(6); G.polvere(v.cx, orlo + 4, v.l / 2, C.polvere, { quanti: 17, misura: 0.9, dura: 460 }); });
      await G.pausa(cala + tempo + 420);
    },
  },
};
// La stanza si fa più chiara, o più scura, a scatti: ogni colore è il buio della mappa delle luci. Torna com'era quando si rifà la stanza
function schiarisci(S, colori, ogni = 260) { colori.forEach((c, i) => S.regia.pausa(i * ogni).then(() => { S.luci.buio = c; })); }
// Un pezzo che resta fino alla foto. disegna riceve i millisecondi passati; con meno movimento è già alla fine
const posato = (G, strato, disegna, dopo = 0) => G.aggiungi(strato, 3600, (g, _, ms) => disegna(g, G.fermi ? 3600 : ms), G.fermi ? 0 : dopo);
// Un'anima che se ne va: un globo chiaro con la coda e due occhi
const animella = (g, x, y, s, ms, f) => { for (const [m, c] of [[s + 2, 0x24504c], [s, 0x8ff0cc], [s * 0.72, 0xf0fff8]]) { const o = Math.round(Math.sin(ms / 110 + f) * s * 0.35); Forme.poli(g, [[x - m, y], [x - m * 0.6 + o * 0.5, y + m * 1.5], [x + o, y + m * 2.7], [x + m * 0.6 + o * 0.4, y + m * 1.4], [x + m, y]], c); Forme.disco(g, x, y, m, c); } if (s > 5) { g.fillStyle(0x24504c); g.fillRect(x - 3, y - 1, 2, 3); g.fillRect(x + 2, y - 1, 2, 3); } };
// Uno del pubblico: salta sul posto con le braccia alzate, e chi ha un fazzoletto lo sventola
const tifoso = (g, { x, y, c, porta }, salto, alzate) => { const Y = Math.round(y - salto); g.fillStyle(c); g.fillRect(x - 4, Y - 7, 9, 9 + Math.round(salto)); g.fillRect(x - 2, Y - 12, 5, 5); if (alzate) { g.fillRect(x - 6, Y - 14, 2, 9); g.fillRect(x + 5, Y - 14, 2, 9); if (porta) { g.fillStyle(porta); g.fillRect(x + 5, Y - 18, 6, 4); } } };
// Dai punti di una forma ai punti della stanza: spostata in x, y, girata di a e grande s
const girati = (x, y, s, a) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; return punti => punti.map(([u, w]) => [x + u * c - w * d, y + u * d + w * c]); };
// Una scheggia: il pezzo di parete, girato e rimpicciolito, con il lato in luce
const scaglia = (g, x, y, punti, a, s, c, piatta = 1) => { const m = girati(x, y, s, a), q = m(punti).map(([X, Y]) => [X, y + (Y - y) * piatta]); Forme.poli(g, q, c); Forme.poli(g, [q[0], q[1], [medio(q.map(p => p[0])), medio(q.map(p => p[1]))]], 0xf4fcff); };
// Una rosa: gambo, foglie e fiore a tre rossi. a: da che parte punta il gambo
const rosa = (g, x, y, a, s) => {
  const m = girati(Math.round(x), Math.round(y), s, a), fiore = (l, c) => Forme.poli(g, m([[l * 0.8, -l * 0.7], [l * 0.95, 0], [l * 0.8, l * 0.7], [0, l], [-l, l * 0.85], [-l * 0.7, l * 0.3], [-l * 1.15, 0], [-l * 0.7, -l * 0.3], [-l, -l * 0.85], [0, -l]]), c);
  Forme.poli(g, m([[4, -2], [21, -2], [21, 2], [4, 2]]), 0x14111c); Forme.poli(g, m([[4, -1], [20, -1], [20, 1], [4, 1]]), 0x4f9a4c);
  Forme.poli(g, m([[10, 0], [14, -6], [17, -5], [15, 0]]), 0x4f9a4c); Forme.poli(g, m([[8, 0], [11, 5], [14, 5], [13, 0]]), 0x2f6a3c);
  fiore(7.5, 0x14111c); fiore(6, 0xb01c34); fiore(3.8, 0xe84058); fiore(1.6, 0xffa0a8);
};
