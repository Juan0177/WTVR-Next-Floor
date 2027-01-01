/* MOSSE: come attacca chi non sta lanciando una ulti, con i pezzi di regia.js. Si resta nella stanza, e nessuna scena si fa aspettare.
   MOSSE: una scena per id di DATI, solo per chi ne ha una sua. MODI: le scene di tutti gli altri, una per "modo" di ASPETTO: una mossa nuova funziona anche solo con quello.
   Ogni funzione riceve { G: la regia, S: la stanza, chi, b: il primo bersaglio, bersagli, m: la voce di ASPETTO.mosse, tinte } e finisce nell'istante in cui il colpo arriva. */
// I colori di chi colpisce: quelli della mossa, i suoi, o quelli della luce della mossa
const tinteDi = (chi, m) => C[m.scia || chi.a.scia || { rossa: 'rosso', fredda: 'ghiaccio', verde: 'verde' }[m.luce]] || C.neutro;
const lampo = (S, b, luce, forte, dura = 420) => S.luci.lampo(b.x, b.petto.y, ASPETTO.luci[forte ? 'colpoForte' : 'colpo'], luce, dura);
// Dove si ferma chi colpisce da vicino. spazio: quanto lontano in più
const accanto = (chi, b, spazio = 0) => [b.x - chi.verso * (chi.a.fianco + b.a.fianco + spazio), b.y + 1];
const avanti = chi => chi.verso > 0 ? 0 : 180;                                       // il verso delle scintille, in gradi
// Il fendente di un'arma: un arco davanti a chi colpisce, dall'alto in basso oppure al contrario
const fendi = (G, chi, tinte, { r = 34, spesso = 13, su = false, dura = 210, dopo = 0, x = 12 } = {}) => {
  const angoli = chi.verso > 0 ? [-2.1, 1] : [-1.04, -4.14], [da, a] = su ? [angoli[1], angoli[0]] : angoli;
  return G.falce(chi.x + chi.verso * x, chi.petto.y, r * 1.15, r, da, a, spesso, tinte, { dura, dopo });
};
const schizzi = (G, chi, b, tinte, forte) => G.sprizza(b.petto.x, b.petto.y, { quanti: forte ? 16 : 8, colori: tinte, forza: forte ? 270 : 180, verso: avanti(chi) - chi.verso * 20, apertura: 80, dura: forte ? 560 : 400, misura: forte ? 4 : 3, suolo: b.y });
// Si scatta e intanto parte il colpo: arriva quando arriva la lama
const scatta = async (G, chi, [x, y], ms, tinte, ogni = 24) => { chi.anima('attacco'); await G.corri(chi, x, y, ms, tinte, ogni); };

/* Qualcosa che vola dall'arma al bersaglio lasciando una scia. Il disegno è quello di chi tira */
const bocca = chi => { const { largo, piedi, bocca: p } = chi.a, [bx, by] = p || [largo * 0.8, piedi[1] / 2]; return { x: chi.x + (bx - piedi[0]) * chi.verso, y: chi.y - piedi[1] + by }; };
async function vola({ G, S, chi, m, tinte }, b, { largo = 5, lungo = 60, veloce = 1, grande = 1 } = {}) {
  const da = bocca(chi), a = b.petto, nome = m.proiettile || chi.a.proiettile || 'freccia', tinta = m.tinta || chi.a.tinta, x1 = a.x - chi.verso * 6, ms = Math.max(110, Math.hypot(a.x - da.x, a.y - da.y) * 0.62 / veloce);
  const f = S.add.sprite(da.x, da.y, ASPETTO.effetti[nome].foglio).setDepth(PIANI.sopraLuci).setFlipX(chi.verso < 0).play(nome), luce = S.luci.accendi(f, ASPETTO.luci.freccia, m.luce);
  if (tinta) f.setTint(tinta);
  f.setRotation(Math.atan2((a.y - da.y) * chi.verso, Math.abs(a.x - da.x))).setScale(grande);
  const scia = { via: 0 };
  G.bagliore(da.x, da.y, 14 * grande, tinte, { dura: 150 });
  G.metti('davanti', ms + 130, g => {
    const viva = f.active, x = viva ? f.x : x1, y = viva ? f.y : a.y, d = Math.hypot(x - da.x, y - da.y) || 1, l = Math.min(d, lungo);
    if (!viva) scia.via = Math.min(1, scia.via + 0.16);
    Forme.lama(g, x - (x - da.x) / d * l * (1 - scia.via), y - (y - da.y) / d * l * (1 - scia.via), x, y, largo * (1 - scia.via), tinte);
  });
  await G.vale(S.muovi(f, { x: x1, y: a.y }, ms, 'Linear').then(() => { S.luci.spegni(luce); f.destroy(); }));
}
// Una lingua di fuoco che nasce da terra, sta e si spegne
const rogo = (G, x, y, alta, larga, { dura = 560, dopo = 0, tinte = C.fuoco } = {}) => { const seme = caso(0, 9); return G.metti('davanti', dura, (g, k, ms) => Forme.fiamma(g, x, y, alta * (k < 0.2 ? frena(k / 0.2) : 1 - (k - 0.2) / 0.8), larga, ms, seme, tinte), dopo); };
// Qualcosa che cade dall'alto di traverso e scoppia dove tocca
const cade = (G, x, y, tinte, { dopo = 0, stella = false, largo = 7, ms: scende = 130 } = {}) => {
  const alto = 150, piega = caso(20, 60);
  G.metti('davanti', scende, (g, k) => { const X = x - piega * (1 - k), Y = y - alto * (1 - k); Forme.lama(g, X - piega * 0.32, Y - alto * 0.32, X, Y, largo, tinte); if (stella) Forme.stella(g, X, Y, 9, tinte, k * 3, 5); }, dopo);
  G.sprizza(x, y, { quanti: 5, colori: tinte, forza: 150, dura: 360, suolo: y + 4, dopo: dopo + scende });
};

// Una strada a tratti dritti: quanto è lunga, dove sta ogni punto e dove si è dopo un tot
const strada = punti => {
  const tappe = [0];
  for (let i = 1; i < punti.length; i++) tappe.push(tappe[i - 1] + (Math.hypot(punti[i][0] - punti[i - 1][0], punti[i][1] - punti[i - 1][1]) || 1));
  const dove = l => { const i = Math.max(1, Math.min(punti.length - 1, tappe.findIndex(t => t >= l) === -1 ? punti.length - 1 : tappe.findIndex(t => t >= l))), k = Math.max(0, Math.min(1, (l - tappe[i - 1]) / (tappe[i] - tappe[i - 1]))), [a, b] = [punti[i - 1], punti[i]]; return { x: tra(a[0], b[0], k), y: tra(a[1], b[1], k), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  return { tappe, lunga: tappe.at(-1), dove };
};
// Che cosa si allunga lungo la strada, da un punto all'altro. da e a: quanto è già passato e fin dove arriva la punta
const FILI = {
  lingua(g, s, da, a) {
    const p = s.dove(a);
    for (const [c, l] of [[0x5a1428, 5], [0xd84a6c, 4], [0xff9ab0, 1.5]]) { for (let x = da; x < a; x += 3) { const q = s.dove(x); Forme.disco(g, q.x, q.y + (l < 2 ? -1 : 0), l, c); } Forme.disco(g, p.x, p.y, l + 3, c); }
  },
  catena(g, s, da, a) {
    for (let x = a - 8, i = 0; x > da; x -= 7, i++) { const q = s.dove(x), c = Math.cos(q.a), d = Math.sin(q.a), l = i % 2 ? 4.5 : 3.5, w = i % 2 ? 1.5 : 3; for (const [col, m] of [[0x14111c, 1.5], [i % 2 ? 0x8a96b0 : 0xc4d0e4, 0]]) Forme.poli(g, [[-l - m, -w - m], [l + m, -w - m], [l + m, w + m], [-l - m, w + m]].map(([u, v]) => [q.x + u * c - v * d, q.y + u * d + v * c]), col); }
    const p = s.dove(a), c = Math.cos(p.a), d = Math.sin(p.a), verso = c < 0 ? -1 : 1;
    for (const [col, m] of [[0x14111c, 2], [0xc4d0e4, 0], [0xffffff, -1.6]]) for (const forma of [[[-10, -3 - m], [8, -3 - m], [14 + m, 3], [10, 10 + m], [2 - m, 11 + m], [6, 6 - m], [7, 2 + m], [-10, 2 + m]]]) Forme.poli(g, forma.map(([u, v]) => [p.x + u * c - v * verso * d, p.y + u * d + v * verso * c]), col);   // il gancio
  },
  // La Dinamo: una saetta che passa da uno all'altro e non si stacca più
  arco(g, s, da, a) {
    const seme = Math.floor(a / 9), punti = []; for (let x = da, i = 0; x < a; x += 15, i++) { const q = s.dove(x), d = i ? Math.sin(i * 12.9 + seme * 4.1) * 11 : 0; punti.push([q.x - Math.sin(q.a) * d, q.y + Math.cos(q.a) * d]); }
    const p = s.dove(a); punti.push([p.x, p.y]);
    for (const [c, l] of [[0x14111c, 11], [0x3f88c8, 8], [0x8fe8ff, 5], [0xffffff, 2]]) punti.forEach((q, i) => i && Forme.lama(g, punti[i - 1][0], punti[i - 1][1], q[0], q[1], l, [c]));
  },
  arpione(g, s, da, a) {
    for (let x = da; x < a - 40; x += 4) { const q = s.dove(x), y = q.y + Math.sin(x / 13) * 3; g.fillStyle(0x7a5a34); g.fillRect(Math.round(q.x), Math.round(y) + 1, 4, 2); g.fillStyle(0xe8d0a0); g.fillRect(Math.round(q.x), Math.round(y), 4, 1); }     // la corda, molle
    const p = s.dove(a), c = Math.cos(p.a), d = Math.sin(p.a), gira = f => f.map(([u, v]) => [p.x + u * c - v * d, p.y + u * d + v * c]);
    for (const [col, m] of [[0x14111c, 1.5], [0xc8924c, 0]]) Forme.poli(g, gira([[-44 - m, -1.5 - m], [0, -1.5 - m], [0, 1.5 + m], [-44 - m, 1.5 + m]]), col);
    for (const [col, m] of [[0x14111c, 2], [0x8ab4cc, 0], [0xffffff, -2.5]]) { Forme.poli(g, gira([[16 + m * 1.6, 0], [0, -7 - m], [-6 - m, -10 - m], [-1, 0]]), col); Forme.poli(g, gira([[16 + m * 1.6, 0], [0, 7 + m], [-6 - m, 10 + m], [-1, 0]]), col); }
  },
};
// I tre colori dell'acqua di una pozza che gira
const mulinello = (G, x, y, r, { dura = 560, dopo = 0 } = {}) => G.metti('terra', dura, (g, k, ms) => {
  const R = r * (k < 0.3 ? frena(k / 0.3) : k > 0.8 ? (1 - k) / 0.2 : 1);
  [C.acqua[0], 0x174f74, 0x0f3350].forEach((c, i) => Forme.disco(g, x, y, R * (1 - i * 0.28), c, 0.36));
  for (let i = 0; i < 3; i++) { const a = -ms / 90 + i * giro / 3, m = R * (0.92 - i * 0.2); if (m > 4) Forme.falce(g, x, y, m, m * 0.36, a, a + 2.2, 5, [C.acqua[1], C.acqua[2]]); }
}, dopo);

/* Le cose di Fosca, usate anche dalle sue ulti. Sono nere, e le stanze sono buie: il bordo prugna o osso è quello che le fa leggere */
// Una campana appesa per la cima. s: quanto è alta; piega: di quanto oscilla, in radianti; il batacchio resta indietro
const campana = (g, x, y, s, piega, [scuro, medio, chiaro] = C.lutto) => {
  if (s < 4) return;
  const c = Math.cos(piega), d = Math.sin(piega), p = (u, v) => [x + (u * c - v * d) * s, y + (u * d + v * c) * s], m = 2 / s;
  const forma = q => [p(-0.1 - q, -q), p(0.1 + q, -q), p(0.27 + q, 0.14), p(0.33 + q, 0.56), p(0.5 + q, 0.86), p(0.5 + q, 0.96 + q), p(-0.5 - q, 0.96 + q), p(-0.5 - q, 0.86), p(-0.33 - q, 0.56), p(-0.27 - q, 0.14)];
  const [bx, by] = [x - Math.sin(piega * 0.3) * s * 1.04, y + Math.cos(piega * 0.3) * s * 1.04];
  Forme.disco(g, bx, by, s * 0.13 + 2, chiaro); Forme.disco(g, bx, by, s * 0.13, medio);
  Forme.poli(g, forma(m), chiaro); Forme.poli(g, forma(0), scuro);
  Forme.poli(g, [p(-0.46, 0.8), p(0.46, 0.8), p(0.5, 0.9), p(-0.5, 0.9)], medio);
  Forme.poli(g, [p(-0.18, 0.12), p(-0.08, 0.12), p(-0.12, 0.7), p(-0.26, 0.7)], medio);
};
// Una mano che esce da terra. h: quanto è alta tutta; piega: quanto si inclina di lato, in pixel; chiusa: da 0 a 1
const mano = (g, x, y, h, piega, [scuro, medio] = C.lutto, chiusa = 0) => {
  if (h < 5) return;
  const px = x + piega * 0.7, py = y - h * 0.6;
  for (const [c, m] of [[medio, 1.5], [scuro, 0]]) {
    Forme.poli(g, [[x - h * 0.1 - m, y], [px - h * 0.07 - m, py], [px + h * 0.07 + m, py], [x + h * 0.1 + m, y]], c);
    for (let i = 0; i < 5; i++) {               // ogni dito ha due falangi, e la seconda si piega quando la mano si chiude
      const a = -Math.PI / 2 + piega / h * 0.5 + (i - 2) * 0.42, l = h * (i === 0 || i === 4 ? 0.17 : 0.23), w = h * 0.045 + m, b = a + (i < 2 ? 1 : i > 2 ? -1 : piega < 0 ? -1 : 1) * chiusa * 1.5;
      const q = [px + Math.cos(a) * l, py + Math.sin(a) * l], r = [q[0] + Math.cos(b) * l * 0.9, q[1] + Math.sin(b) * l * 0.9], nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      Forme.poli(g, [[px + nx, py + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [px - nx, py - ny]], c);
      Forme.poli(g, [[q[0] + nx, q[1] + ny], r, [q[0] - nx, q[1] - ny]], c);
    }
    Forme.disco(g, px, py, h * 0.13 + m, c);
  }
};
// Una candela nera con la fiamma pallida. alta: la cera; accesa: da 0 a 1
const candela = (g, x, y, alta, accesa, ms, seme = 0) => {
  const [scuro, medio, chiaro] = C.lutto, h = Math.round(alta), X = Math.round(x), Y = Math.round(y);
  if (h < 2) return;
  Forme.disco(g, X, Y, 8, medio, 0.4); Forme.disco(g, X, Y, 6, scuro, 0.4);
  g.fillStyle(medio); g.fillRect(X - 4, Y - h - 1, 8, h + 1);
  g.fillStyle(scuro); g.fillRect(X - 3, Y - h, 6, h);
  g.fillStyle(medio); g.fillRect(X - 1, Y - h, 2, Math.round(h * 0.5));      // la cera che cola
  if (accesa > 0.05) Forme.fiamma(g, X, Y - h - 1, 20 * accesa, 12, ms, seme, [medio, chiaro, 0xffffff]);
};
// Un filo che parte da un punto, corre lungo una curva e si raccoglie dove arriva
const filo = (G, a, b, alto, { dura = 340, dopo = 0, largo = 5, tinte = C.lutto } = {}) => G.metti('davanti', dura, (g, k) => {
  const testa = frena(Math.min(1, k / 0.6)), coda = k < 0.4 ? 0 : (k - 0.4) / 0.6, n = 14, p = q => ({ x: tra(a.x, b.x, q), y: tra(a.y, b.y, q) - 4 * alto * q * (1 - q) });
  tinte.forEach((c, i) => {
    const w = largo * (1 - i * 0.32) / 2;
    for (let j = 0; j < n; j++) { const q = p(tra(coda, testa, j / n)), r = p(tra(coda, testa, (j + 1) / n)), l = Math.hypot(r.x - q.x, r.y - q.y) || 1, nx = -(r.y - q.y) / l * w, ny = (r.x - q.x) / l * w; Forme.poli(g, [[q.x + nx, q.y + ny], [r.x + nx, r.y + ny], [r.x - nx, r.y - ny], [q.x - nx, q.y - ny]], c); }
  });
  const { x, y } = p(testa);
  Forme.disco(g, x, y, largo * 1.1, tinte[1]); Forme.disco(g, x, y, largo * 0.7, tinte[2]);
}, dopo);
// Chi ha meno vita in proporzione, come lo sceglie la cura: solo per sapere dove mandare il filo
const piuFerito = S => [...S.attori].filter(([, a]) => a.vivo && a.eroe).map(([id, a]) => ({ a, u: S.partita?.vista.get(id) })).filter(({ u }) => u && u.pv < u.pvMax).sort((p, q) => p.u.pv / p.u.pvMax - q.u.pv / q.u.pvMax)[0]?.a;

const MODI = {
  // Arriva accanto al bersaglio e colpisce. Chi è grosso fa tremare il pavimento
  async mischia({ G, S, chi, b, m, tinte }) {
    const grosso = chi.a.fianco >= 24, forte = m.forte || grosso;
    if (m.forte) { G.bagliore(chi.x + chi.verso * 14, chi.y - chi.a.piedi[1] * 0.75, 24, tinte, { dura: 240 }); await G.pausa(70); }
    await G.corri(chi, ...accanto(chi, b), 180, [tinte[1], tinte[0]], forte ? 34 : 60);
    await G.attacca(chi);
    Effetti.fai('fendente');
    fendi(G, chi, tinte, { r: chi.a.fianco * (forte ? 2.1 : 1.8), spesso: forte ? 20 : 12 });
    schizzi(G, chi, b, tinte, forte);
    if (!forte) return;
    G.polvere(b.x, b.y + 2, 34, C.polvere, { misura: 0.7, dura: 420, quanti: 7 });
    if (grosso) G.crepe(b.x, b.y + 2, 60, { quante: 5, dura: 520, colori: [0x14111c, tinte[1]] });
    if (m.forte) { G.onda(b.x, b.y, 74, [0xffffff, tinte[1]], { dura: 340 }); S.scossa(5); await G.fermo(50); }
  },
  async tiro(tavola) {
    const { G, chi, b, m, tinte } = tavola;
    await G.attacca(chi);
    Effetti.fai('freccia');
    await vola(tavola, b, m.forte ? { largo: 9, lungo: 110, grande: 1.5 } : {});
    schizzi(G, chi, b, tinte, m.forte);
  },
  // Un giro solo che li prende tutti
  async spazzata({ G, S, chi, bersagli, m, tinte }) {
    const c = centro(bersagli), v = chi.verso, da = Math.min(...bersagli.map(b => b.x - b.a.fianco)), a = Math.max(...bersagli.map(b => b.x + b.a.fianco)), forte = m.forte;
    await G.corri(chi, v > 0 ? da - 27 : a + 27, c.terra, 200, [tinte[1], tinte[0]], 40);
    await G.attacca(chi);
    Effetti.fai('giro');
    lampo(S, { x: c.x, petto: { y: c.terra - 20 } }, m.luce, true);
    const rx = (a - da) / 2 + 40, archi = v > 0 ? [Math.PI * 1.05, -0.35] : [-0.05, Math.PI + 0.35];
    G.falce(c.x, c.terra - 20, rx, 36, ...archi, forte ? 34 : 26, tinte, { dura: 340 });
    G.falce(c.x, c.terra - 20, rx * 0.86, 26, archi[1], archi[1] - v * 2.6, 13, [tinte[1], tinte[2]], { dura: 240, dopo: 70, strato: 'terra' });
    G.polvere(c.x, c.terra + 6, rx, C.polvere, { misura: 0.7, dura: 400, quanti: 14, misura: 0.6 });
    for (const b of bersagli) schizzi(G, chi, b, tinte, forte);
    S.scossa(forte ? 6 : 3);
    if (forte) await G.fermo(50);
  },
  // Alza il bastone e la luce scende su chi aiuta
  async aiuto({ G, S, chi, b, m, tinte }) {
    await G.attacca(chi);
    Effetti.fai('luce');
    lampo(S, b, m.luce, true, 520);
    G.colonna(b.x, b.casa.y + 2, 34, tinte, { dura: 420 });
    G.pulviscolo(b.x, b.y, { colori: tinte, quanti: 10 });
    if (m.segno) S.effetto(m.segno, b.x, b.y - 26);
  },
  // Resta al suo posto e si prepara
  async posa({ G, S, chi, m, tinte }) {
    Effetti.fai('posa');
    S.scossa(m.scossa || 0);
    lampo(S, chi, m.luce, true, 520);
    G.onda(chi.x, chi.y, 60, tinte.slice(1), { dura: 340 });
    await G.vale(S.effetto(m.segno, chi.x, chi.y - 26));
  },
  // Il fuoco sale sotto a ogni bersaglio, uno dopo l'altro
  async vampata({ G, S, chi, bersagli, m }) {
    const { forte } = m;
    G.pulviscolo(chi.x, chi.y, { colori: C.fuoco, quanti: 10, largo: 26, alto: 50, dura: 380 });
    await G.attacca(chi);
    Effetti.fai('fiamma');
    S.scossa(forte ? 7 : 4);
    lampo(S, chi, m.luce, true, 500);
    G.bagliore(chi.x + chi.verso * 20, chi.petto.y, 30, C.fuoco, { dura: 240, punte: 6 });
    for (const b of bersagli) {
      lampo(S, b, 'calda', forte, 500);
      G.onda(b.x, b.y, 44, C.fuoco.slice(1), { dura: 300 });
      for (const [dx, h, l, dopo] of [[-14, 46, 22, 40], [14, 40, 20, 70], [0, forte ? 96 : 72, 32, 0]]) rogo(G, b.x + dx, b.y + 4, h, l, { dopo });
      G.sprizza(b.x, b.y - 10, { quanti: forte ? 14 : 8, colori: C.fuoco, forza: 170, peso: -90, apertura: 90, dura: 640, sparsi: 10 });
      await G.pausa(90);
    }
    await G.pausa(110);
  },
  // Il vetro, le stelle, la cipria o un sacco di sabbia cadono su ogni bersaglio, uno dopo l'altro
  async schegge({ G, S, chi, bersagli, m }) {
    const { forte, segno = 'schegge', suono = 'schegge' } = m, stella = segno === 'stelle', tinte = stella ? C.oro : segno === 'tizzoni' || segno === 'monete' ? C.fuoco : segno === 'spine' ? C.verde : C.ghiaccio;
    G.bagliore(bocca(chi).x, bocca(chi).y, 24, tinte, { dura: 340, punte: stella ? 5 : 4 });
    await G.attacca(chi);
    Effetti.fai(suono);
    for (const b of bersagli) {
      lampo(S, b, m.luce, forte, 450);
      S.effetto(segno, b.x, b.y - 30);
      if (segno === 'cipria') G.polvere(b.x, b.petto.y + 10, 24, [0xe88a9c, 0xffd8dc], { quanti: 6 });
      else if (segno === 'sacco') G.polvere(b.x, b.y + 2, 40, C.polvere, { quanti: 9 });
      else if (segno === 'spine') G.polvere(b.x, b.y + 2, 28, C.polvere, { quanti: 6 });
      else for (let i = 0; i < (forte ? 5 : 3); i++) cade(G, b.x + caso(-18, 18), b.y - caso(0, 22), tinte, { dopo: i * 34, stella: stella && i % 2 === 0 });
      await G.pausa(forte ? 110 : 80);
    }
    S.scossa(forte ? 6 : 2);
    await G.pausa(170);
  },
  /* Passa da parte a parte e prosegue su chi sta dietro: bersagli è in fila, da davanti a dietro, e ognuno ne prende meno di quello prima.
     Va oltre l'ultimo, a meno che qualcuno non lo abbia parato: allora si pianta lì */
  async infila({ G, S, chi, bersagli, m, tinte }) {
    const corsa = !FILI[m.filo], v = chi.verso, inizio = corsa ? { x: chi.x, y: chi.y } : bocca(chi), quota = b => corsa ? b.y + 1 : b.petto.y, ultimo = bersagli.at(-1), prima = bersagli.at(-2) || inizio;
    const lato = Math.sign(ultimo.x - prima.x) || v, oltre = m.ferma ? -lato * (corsa ? chi.a.fianco + ultimo.a.fianco - 8 : 14) : lato * (corsa ? 26 : 44);
    const punti = [[inizio.x, inizio.y], ...bersagli.slice(0, m.ferma ? -1 : undefined).map(b => [b.x, quota(b)]), [G.dentro(ultimo.x + oltre), quota(ultimo)]], s = strada(punti), ms = Math.max(200, Math.min(480, s.lunga * 1.15));
    const buca = (b, i) => {                  // l'anello di chi viene attraversato: sempre più piccolo
      const q = Math.max(0.5, 1 - i * 0.18), { x, y } = b.petto, dopo = s.tappe[i + 1] / s.lunga * ms, di = s.dove(s.tappe[i + 1]).a * 180 / Math.PI;
      G.bagliore(x, y, 34 * q, tinte, { dura: 240, dopo, punte: 6 });
      G.metti('davanti', 300, (g, k) => tinte.slice(1).forEach((c, n) => { const r = 34 * q * frena(Math.max(0, k - n * 0.12)); Forme.anello(g, x + v * 10 * k, y, r * 0.5, 5 * (1 - k) + 1, c, 2); }), dopo);
      G.sprizza(x, y, { quanti: Math.round(14 * q), colori: tinte, forza: 280 * q, verso: di, apertura: 50, dura: 460, misura: 4, suolo: b.y + 2, dopo });
      G.vale(S.pausa(dopo)).then(() => { Effetti.fai('fendente'); lampo(S, b, m.luce, m.forte && !i, 320); if (b.vivo) b.scarto = v * 7 * q; S.scossa(i ? 1 : 3); });
    };
    G.bagliore(inizio.x, corsa ? chi.petto.y : inizio.y, 26, tinte, { dura: 220 });
    if (corsa) { G.polvere(chi.x, chi.y, 24, [tinte[0], tinte[1]], { misura: 0.7, dura: 320, quanti: 6 }); await G.vai(chi, chi.x - v * 12, chi.y, 100); chi.anima('attacco'); } else await G.attacca(chi);
    Effetti.fai(m.filo === 'catena' ? 'giro' : 'freccia');
    bersagli.forEach((b, i) => { if (!m.ferma || i < bersagli.length - 1) buca(b, i); });
    if (corsa) {                              // ci passa lui, con tutto il corpo
      G.metti('davanti', ms + 160, (g, k, t) => { const a = Math.min(1, t / ms) * s.lunga, coda = Math.max(0, a - 90, (t - ms) / 160 * s.lunga); for (let i = 1; i < 6; i++) { const [p, q] = [s.dove(tra(coda, a, (i - 1) / 5)), s.dove(tra(coda, a, i / 5))]; if (a - coda > 6) Forme.lama(g, p.x, p.y - 20, q.x, q.y - 20, 3 + i * 1.6, tinte); } });
      for (let i = 1; i < punti.length; i++) await G.corri(chi, ...punti[i], (s.tappe[i] - s.tappe[i - 1]) / s.lunga * ms, [tinte[1], tinte[0]], 40);
    } else {                                  // si allunga fino in fondo, e poi torna indietro
      const torna = m.filo === 'arpione' ? 260 : 200;
      G.metti('davanti', ms + torna, (g, k, t) => FILI[m.filo](g, s, 0, t < ms ? s.lunga * t / ms : s.lunga * (1 - spinge((t - ms) / torna))));
      await G.pausa(ms);
    }
    if (m.ferma) { Effetti.fai('parato'); G.bagliore(...[ultimo.x - lato * 14, ultimo.petto.y], 32, C.blu, { dura: 260, punte: 6 }); S.scossa(3); }
    if (m.forte) await G.fermo(40);
  },
  // La corrente che esce da una macchina: chi la dà resta dov'è, e una saetta arriva a ognuno
  async scarica({ G, S, chi, bersagli, m }) {
    const da = chi.petto;
    if (chi.a.animazioni.chiama) chi.anima('chiama'); else chi.anima('attacco');
    await G.pausa(260);
    Effetti.fai('carica');
    G.bagliore(da.x, da.y, m.forte ? 70 : 40, C.fulmine, { dura: 300, punte: 8 });
    for (const [i, b] of bersagli.entries()) for (let n = 0; n < (m.forte ? 2 : 1); n++) folgora(G, da.x, da.y, b.petto.x, b.petto.y, { largo: m.forte ? 13 : 6, dura: 230, dopo: i * 40 + n * 90 });
    await G.pausa(120);
    for (const b of bersagli) { lampo(S, b, m.luce, m.forte, 420); G.sprizza(b.petto.x, b.petto.y, { quanti: m.forte ? 12 : 5, colori: C.fulmine, forza: 190, dura: 420, suolo: b.y + 2 }); }
    await G.pausa(150);
  },
  async rete({ G, S, chi, b, m }) {
    await G.attacca(chi);
    Effetti.fai('rete');
    const da = bocca(chi), a = b.petto;
    // La rete si apre in volo
    await G.metti('davanti', 150, (g, k) => { const x = tra(da.x, a.x, k), y = tra(da.y, a.y, k) - Math.sin(k * Math.PI) * 26, r = 6 + 16 * k; for (let i = 0; i < 6; i++) { const t = i * giro / 6 + k * 3; Forme.lama(g, x, y, x + Math.cos(t) * r, y + Math.sin(t) * r * 0.7, 3, C.neutro); } Forme.anello(g, x, y, r, 2, C.neutro[0], 0.7); });
    lampo(S, b, m.luce, false, 300);
    S.effetto('rete', b.x, b.y - 22);
    G.onda(b.x, b.y, 40, C.neutro, { dura: 260, spesso: 4 });
    await G.pausa(150);
  },
  // Il verdetto, il rintocco, la scena madre: chi lo chiama alza l'arma, e la risposta cade su tutti
  async boato({ G, S, chi, bersagli, m }) {
    const tinte = m.luce === 'rossa' ? C.rosso : C.oro, c = centro(bersagli);
    G.pulviscolo(chi.x, chi.y, { colori: tinte, quanti: 14, largo: 34, alto: 70, dura: 460 });
    await G.attacca(chi);
    Effetti.fai('folla');
    S.scossa(8);
    S.petali();
    G.bagliore(chi.x, chi.y - chi.a.piedi[1] * 0.8, 60, tinte, { dura: 360, punte: 8 });
    for (let i = 0; i < 3; i++) G.onda(chi.x, chi.petto.y, Math.abs(chi.x - c.x) + 170, [tinte[1]], { dura: 620, spesso: 9 - i * 2, schiaccia: 0.8, dopo: i * 80 });
    for (const [i, b] of bersagli.entries()) { lampo(S, b, m.luce, true, 500); G.onda(b.x, b.y, 62, [0xffffff, tinte[1]], { dopo: 90 + i * 25 }); G.colonna(b.x, b.casa.y + 2, 26, tinte, { dura: 340, dopo: 60 + i * 25 }); }
    await G.pausa(190);
  },
};

// La palata del becchino: pianta la vanga e tira terra addosso a tutti. Ogni zolla lascia un mucchietto dove cade
const terraAddosso = async ({ G, S, chi, bersagli }) => {
  const da = { x: chi.x + chi.verso * 30, y: chi.y - 8 }, ms = 330;
  Effetti.fai('palata');
  G.sprizza(da.x, da.y, { quanti: 8, colori: C.terra, forza: 120, peso: 420, verso: -90, apertura: 90, dura: 380, misura: 3, suolo: da.y + 4 });
  await G.attacca(chi);
  fendi(G, chi, C.terra, { r: chi.a.fianco * 1.7, spesso: 16, su: true });
  for (const [n, b] of bersagli.entries()) {
    for (let i = 0; i < 6; i++) {
      const x = b.x + caso(-18, 18), y = (i < 3 ? b.petto.y + caso(-10, 8) : b.y + caso(-3, 4)), alto = caso(46, 88), R = caso(4, 8), dopo = n * 45 + i * 22, a = b.petto.y - 20, lati = Array.from({ length: 6 }, () => caso(0.65, 1.15)), gira = caso(-9, 9);
      G.metti('davanti', ms, (g, k) => { const X = tra(da.x, x, k), Y = tra(a, y, k) - Math.sin(k * Math.PI) * alto + (da.y - a) * (1 - k) * (1 - k); const zolla = (r, su, c) => Forme.poli(g, lati.map((q, j) => { const z = gira * k + j * giro / 6; return [X + Math.cos(z) * q * r, Y + su + Math.sin(z) * q * r]; }), c); zolla(R + 1.5, 0, 0x14111c); zolla(R, 0, C.terra[0]); zolla(R * 0.7, -1, C.terra[1]); }, dopo);
      G.sprizza(x, y, { quanti: 4, colori: C.terra, forza: 110, peso: 420, dura: 380, suolo: b.y + 4, dopo: dopo + ms });
    }
    G.metti('terra', 620, (g, k) => { const s = k < 0.2 ? frena(k / 0.2) : k > 0.75 ? (1 - k) / 0.25 : 1; Forme.disco(g, b.x, b.y + 3, 24 * s, 0x14111c, 0.36); Forme.disco(g, b.x, b.y + 2, 22 * s, C.terra[0], 0.36); Forme.disco(g, b.x - 3, b.y, 15 * s, C.terra[1], 0.36); }, n * 45 + ms);
  }
  await G.pausa(ms + 40);
  Effetti.fai('posa');
  S.scossa(4);
};
const MOSSE = {
  // --- John ---
  // Affondo: si piega indietro, parte, e la lama passa da parte a parte
  async affondo({ G, S, chi, b, m }) {
    const v = chi.verso;
    G.bagliore(chi.x + v * 16, chi.petto.y - 8, 26, C.rosso, { dura: 240 });
    await G.vai(chi, chi.x - v * 14, chi.y, 110);
    G.polvere(chi.x - v * 6, chi.y, 20, C.polvere, { misura: 0.7, dura: 300, quanti: 5 });
    await scatta(G, chi, accanto(chi, b, -6), 150, C.rosso, 16);
    await G.pausa(50);
    Effetti.fai('fendente');
    const y = b.petto.y;
    G.taglio(chi.x - v * 30, y, b.x + v * 130, y, 24, C.rosso, { dura: 340 });
    G.bagliore(b.x, y, 46, C.rosso, { dura: 260, punte: 6 });
    G.metti('davanti', 300, (g, k) => { for (const i of [0, 1, 2]) Forme.anello(g, b.x + v * (14 + i * 26 * frena(k) + 30 * frena(k)), y, (22 - i * 5) * (1 - k * 0.6), 4 * (1 - k) + 1, C.rosso[i % 2 + 1], 1.7); });
    G.sprizza(b.x, y, { quanti: 20, colori: C.rosso, forza: 340, verso: avanti(chi), apertura: 44, peso: 160, dura: 520, misura: 4, suolo: b.y });
    lampo(S, b, m.luce, true);
    S.scossa(6);
    await G.fermo(70);
  },
  spazzata: t => MODI.spazzata({ ...t, tinte: C.rosso }),

  // --- Jane ---
  // Marchio: il mirino si chiude mentre la freccia è in volo, e resta addosso
  async marchio(tavola) {
    const { G, S, b, chi } = tavola;
    G.mirino(b, [0xe03a3c, 0xffffff], { dura: 760, da: 74, a: b.a.fianco + 4 });
    await G.attacca(chi);
    Effetti.fai('freccia');
    await vola({ ...tavola, tinte: C.sangue }, b, { largo: 7, lungo: 90 });
    G.bagliore(b.petto.x, b.petto.y, 30, C.sangue, { dura: 240 });
    G.onda(b.petto.x, b.petto.y, 46, [0xffffff, 0xe03a3c], { schiaccia: 1, dura: 300, spesso: 5 });
    S.scossa(2);
  },
  // Freccia gelida: una scia di brina, e il ghiaccio che cresce sotto a chi viene colpito
  async frecciaGelida(tavola) {
    const { G, S, chi, b } = tavola, da = bocca(chi);
    G.metti('davanti', 250, (g, k) => { for (let i = 0; i < 6; i++) { const a = i * giro / 6 + k * 2, r = 30 * (1 - k); Forme.stella(g, da.x + Math.cos(a) * r, da.y + Math.sin(a) * r, 4 + 3 * k, C.ghiaccio); } });
    await G.attacca(chi);
    Effetti.fai('freccia');
    const p = b.petto;
    for (let i = 0; i < 7; i++) G.sprizza(tra(da.x, p.x, i / 7), tra(da.y, p.y, i / 7), { quanti: 3, colori: C.ghiaccio, forza: 34, peso: 60, dura: 620, dopo: 20 + i * 24 });
    await vola(tavola, b, { largo: 9, lungo: 120, grande: 1.3 });
    Effetti.fai('schegge');
    lampo(S, b, 'fredda', true);
    G.bagliore(p.x, p.y, 44, C.ghiaccio, { dura: 300, punte: 6 });
    G.onda(b.x, b.y, 66, [0xffffff, 0x9fd8ff], { dura: 380 });
    G.punte(b.x, b.y, { quante: 7, largo: b.a.fianco * 2.8, alte: 44, dura: 720, colori: C.ghiaccio });
    G.sprizza(b.x, b.y - 18, { quanti: 14, colori: C.ghiaccio, forza: 200, dura: 560, suolo: b.y + 3, sparsi: 14, dopo: 600 });
    G.pulviscolo(b.x, b.y, { colori: [0xffffff, 0x9fd8ff], quanti: 12, largo: 30, alto: 60, dura: 900, giu: true });
    S.scossa(3);
    await G.fermo(40);
  },

  // --- Clara ---
  async cura({ G, S, chi, bersagli }) {
    G.pulviscolo(chi.x, chi.y, { colori: C.verde, quanti: 7, dura: 460 });
    await G.attacca(chi);
    Effetti.fai('luce');
    for (const b of bersagli) {               // di solito uno: qualche nemico cura tutti i suoi insieme
      const y = b.casa.y + 2;
      lampo(S, b, 'verde', true, 620);
      G.colonna(b.x, y, 42, C.verde, { dura: 620 });
      for (let i = 0; i < 3; i++) G.onda(b.x, y, 46, [C.verde[1]], { dura: 420, spesso: 4, dopo: i * 120, strato: 'terra' });
      G.pulviscolo(b.x, y, { colori: [0xffffff, 0x8fe08a], quanti: bersagli.length > 1 ? 8 : 14, alto: 64, dura: 900, segno: 'croce' });
    }
    await G.pausa(120);
  },
  // Benedizione: un'aureola scende sulla testa, con i raggi dietro
  async benedizione({ G, S, chi, b }) {
    G.pulviscolo(chi.x, chi.y, { colori: C.oro, quanti: 7, dura: 460 });
    await G.attacca(chi);
    Effetti.fai('luce');
    lampo(S, b, 'calda', true, 620);
    const x = b.x, y = b.petto.y, testa = b.y - b.a.piedi[1] - 2;
    G.metti('terra', 640, (g, k) => { const r = 58 * (k < 0.2 ? frena(k / 0.2) : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1); Forme.raggi(g, x, y, 10, k * 1.2, r, 0xffd45a, 0.45); Forme.disco(g, x, y, r * 0.5, 0xffe9a0); });
    G.metti('davanti', 640, (g, k) => { const Y = tra(testa - 60, testa, frena(Math.min(1, k / 0.35))), s = k > 0.8 ? (1 - k) / 0.2 : 1; Forme.anello(g, x, Y, 15, 5 * s, 0xe8902c, 0.36); Forme.anello(g, x, Y - 1, 15, 3 * s, 0xffe9a0, 0.36); });
    G.pulviscolo(x, b.y, { colori: C.oro, quanti: 14, alto: 80, dura: 800, giu: true });
    await G.pausa(230);
    G.bagliore(x, testa, 24, C.oro, { dura: 260, punte: 6 });
    G.onda(x, b.y, 52, [0xffffff, 0xffd45a], { dura: 360, spesso: 5 });
  },

  // --- Fosca ---
  // Rintocco: un tocco solo. L'onda nera va dritta sul bersaglio, e un filo riporta indietro ciò che gli ha tolto. Un nemico ha una mossa con lo stesso nome: la sua resta il boato
  async rintocco(tavola) {
    const { G, S, chi, b, m } = tavola;
    if (!chi.eroe) return MODI.boato(tavola);
    await G.attacca(chi);
    Effetti.fai('regge');
    const da = bocca(chi), p = { ...b.petto }, lontano = Math.hypot(p.x - da.x, p.y - da.y), a = Math.atan2(p.y - da.y, p.x - da.x), ms = 190;
    G.onda(da.x, da.y, 34, [C.lutto[1], C.lutto[2]], { dura: 260, spesso: 4, schiaccia: 1 });
    G.metti('davanti', ms + 90, (g, k, t) => { for (let i = 0; i < 3; i++) { const q = (t - i * 45) / ms; if (q <= 0.05 || q >= 1) continue; const r = lontano * q, l = Math.min(1.1, (30 + 14 * q) / r); Forme.falce(g, da.x, da.y, r, r, a - l, a + l, 26 - i * 5, C.lutto); } });
    await G.pausa(ms);
    Effetti.fai('ritardo');
    lampo(S, b, m.luce, false);
    // La campana dà il suo colpo addosso al bersaglio: più in alto la coprirebbe il suo nome
    G.metti('davanti', 400, (g, k) => campana(g, p.x, p.y - 26, 46 * (k < 0.15 ? frena(k / 0.15) : k > 0.8 ? (1 - k) / 0.2 : 1), Math.sin(k * 11) * 0.5 * (1 - k)));
    G.onda(p.x, p.y, 48, [C.lutto[2], C.lutto[1]], { dura: 320, spesso: 7, schiaccia: 1 });
    G.sprizza(p.x, p.y, { quanti: 9, colori: C.lutto.slice(1), forza: 180, verso: a * 180 / Math.PI, apertura: 90, dura: 400, suolo: b.y });
    S.scossa(2);
    await G.pausa(70);
    const chiCura = piuFerito(S) || chi;
    filo(G, p, chiCura.petto, 34, { dura: 380 });
    G.onda(chiCura.x, chiCura.casa.y, 30, [C.lutto[1], C.lutto[2]], { dura: 260, spesso: 4, dopo: 230 });
    await G.pausa(130);
  },
  // Veglia nera: due candele a testa si alzano da terra e si accendono una dopo l'altra. Dalla fiamma sale quello che cura, e il colore se ne va con lui
  async veglia({ G, S, chi, bersagli, m }) {
    G.pulviscolo(chi.x, chi.y, { colori: C.lutto.slice(1), quanti: 8, dura: 420 });
    await G.attacca(chi);
    Effetti.fai('evoca');
    const passo = Math.min(45, 220 / bersagli.length);
    bersagli.forEach((b, i) => {
      const { x } = b, y = b.casa.y, dopo = i * passo, l = b.a.fianco + 5;
      G.metti('terra', 640, (g, k) => { const s = k < 0.25 ? frena(k / 0.25) : k > 0.75 ? (1 - k) / 0.25 : 1; Forme.disco(g, x, y + 1, (l + 14) * s, C.lutto[1], 0.34); Forme.disco(g, x, y + 1, (l + 11) * s, C.lutto[0], 0.34); }, dopo);
      G.metti('davanti', 640, (g, k, ms) => { const s = k < 0.2 ? frena(k / 0.2) : k > 0.82 ? (1 - k) / 0.18 : 1; for (const [n, lato] of [-1, 1].entries()) candela(g, x + lato * l, y + 3, 28 * s, Math.min(1, Math.max(0, (ms - 130 - n * 60) / 70)) * s, ms, i * 2 + n); }, dopo);
      G.vale(S.pausa(dopo + 150)).then(() => { G.pulviscolo(x, y - 14, { colori: [C.lutto[2]], quanti: 6, largo: 14, alto: 56, dura: 640, segno: 'croce' }); Effetti.fai('brucia'); lampo(S, b, m.luce, false, 520); });
    });
    await G.pausa(bersagli.length * passo + 210);
    for (const b of bersagli) G.onda(b.x, b.casa.y, 40, [C.lutto[2], C.lutto[1]], { dura: 300, spesso: 5 });
    await G.pausa(90);
  },
  /* Fossa comune: il Raduno di chi sta sotto terra. Al posto delle corde di luce ci sono le radici, si stringono allo stesso modo, e in mezzo la terra è aperta */
  async fossa({ G, S, chi, bersagli, m }) {
    const c = centro(bersagli), y = c.terra + 4, largo = Math.max(60, ...bersagli.map(b => Math.abs(b.x - c.x) + b.a.fianco + 18)), R = Math.min(largo * 0.62, 78), orlo = Array.from({ length: 18 }, () => caso(0.84, 1.12)), [scuro, medio, osso] = C.lutto;
    await G.attacca(chi);
    Effetti.fai('regge'); Effetti.fai('posa');
    S.scossa(3);
    const buca = (g, s, m2, colore) => Forme.poli(g, orlo.map((q, i) => { const a = i * giro / orlo.length; return [c.x + Math.cos(a) * (R * q * s + m2), y + Math.sin(a) * (R * q * s * 0.36 + m2 * 0.6)]; }), colore);
    G.crepe(c.x, y, largo * 1.2, { quante: 8, dura: 620, colori: [scuro, medio] });
    G.metti('terra', 760, (g, k) => { const s = k < 0.18 ? frena(k / 0.18) : k > 0.8 ? (1 - k) / 0.2 : 1; if (s < 0.05) return; buca(g, s, 5, osso); buca(g, s, 3, medio); buca(g, s, 0, 0x0a040a); });
    G.sprizza(c.x, y, { quanti: 14, colori: [0x5a4650, medio, 0x8a7a68], forza: 190, peso: 460, verso: -90, apertura: 100, dura: 520, misura: 4, suolo: y + 6, sparsi: R * 0.5 });
    await G.pausa(110);
    Effetti.fai('erba'); Effetti.fai('evoca');
    // Le radici escono dalla fossa e girano attorno a tutti, sempre più strette
    G.metti('davanti', 420, (g, k, ms) => {
      const r = tra(largo * 1.4, largo * 0.62, frena(Math.min(1, k / 0.7))), s = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      for (const [alto, da] of [[10, 0], [30, 2]]) {
        Forme.anello(g, c.x, y - alto, r + 1, 9 * s, medio, 0.34); Forme.anello(g, c.x, y - alto, r - 1, 5 * s, scuro, 0.34);
        for (let i = 0; i < 7; i++) { const a = da + i * giro / 7 - ms / 150, X = c.x + Math.cos(a) * r, Y = y - alto + Math.sin(a) * r * 0.34; Forme.poli(g, [[X - 4 * s, Y], [X + Math.cos(a) * 3, Y - 11 * s], [X + 4 * s, Y]], osso); }   // le spine
      }
    });
    // Due mani a testa: afferrano le caviglie e tirano verso la buca
    bersagli.forEach((b, i) => {
      const verso = Math.sign(Math.round(c.x - b.x)), f = b.a.fianco * 0.8;
      G.metti('davanti', 470, (g, k) => {
        const su = k < 0.25 ? frena(k / 0.25) : k > 0.78 ? (1 - k) / 0.22 : 1, tira = spinge(Math.max(0, Math.min(1, (k - 0.25) / 0.45))) * 16 * verso;
        for (const lato of [-1, 1]) mano(g, b.casa.x + lato * f + tira, b.casa.y + 5, 38 * su, -lato * 7 + tira * 0.5, C.lutto, Math.max(0, Math.min(1, (k - 0.2) * 4)));
        if (b.vivo && verso && k > 0.25 && k < 0.8) b.scarto = tira;
      }, i * 20);
      if (verso) G.metti('terra', 400, (g, k) => { for (let n = 0; n < 3; n++) { const q = (k + n / 3) % 1; Forme.lama(g, b.x - verso * 40 * (1 - q), b.y, b.x - verso * (40 * (1 - q) - 18), b.y, 6 * (1 - k), [medio, osso]); } });
    });
    await G.pausa(310);
    Effetti.fai('parato');
    S.scossa(5);
    for (const b of bersagli) { b.colpito(); lampo(S, b, m.luce, false, 420); }
    G.onda(c.x, y, largo, [osso, medio], { dura: 300, spesso: 9 });
    await G.fermo(50);
  },

  // --- Rocco ---
  async pugno({ G, S, chi, b, tinte }) {
    await G.corri(chi, ...accanto(chi, b), 190, [tinte[1], tinte[0]], 60);
    await G.attacca(chi);
    Effetti.fai('fendente');
    const x = b.x - chi.verso * b.a.fianco * 0.5, y = b.petto.y;
    G.bagliore(x, y, 34, [0x7c839c, 0xffd27a, 0xffffff], { dura: 220, punte: 5 });
    G.onda(x, y, 44, [0xffffff, 0xb4bbcb], { schiaccia: 1, dura: 280, spesso: 6 });
    schizzi(G, chi, b, C.roccia, true);
    G.polvere(b.x, b.y + 2, 28, C.polvere, { misura: 0.7, dura: 380, quanti: 6 });
    S.scossa(3);
  },
  // Provocazione: batte i pugni, e l'urlo arriva a tutti i nemici
  async provocazione({ G, S, chi }) {
    const v = chi.verso, y = chi.petto.y, nemici = [...S.attori.values()].filter(a => a.vivo && a.eroe !== chi.eroe), c = centro(nemici.length ? nemici : [chi]), sopra = Math.abs(c.y - y) > Math.abs(c.x - chi.x) * 0.7,   // sul telefono in piedi i nemici stanno sopra
      fino = Math.max(120, ...nemici.map(n => Math.hypot(n.x - chi.x, n.petto.y - y)));
    await G.attacca(chi);
    Effetti.fai('posa');
    S.scossa(5);
    lampo(S, chi, 'rossa', true, 520);
    G.bagliore(chi.x + v * 14, y, 40, C.rosso, { dura: 300, punte: 8 });
    G.onda(chi.x, chi.y, 90, C.rosso.slice(1), { dura: 420 });
    G.metti('davanti', 460, (g, k) => { for (let i = 0; i < 3; i++) { const q = k * 1.3 - i * 0.16; if (q <= 0 || q >= 1) continue; const r = tra(26, fino, frena(q)), a = sopra ? Math.atan2(c.y - y, c.x - chi.x) : v > 0 ? 0 : Math.PI; Forme.falce(g, chi.x, y, r, sopra ? r : Math.min(r * 0.62, 90), a - 0.62, a + 0.62, 10 * (1 - q) + 2, C.rosso); } });
    for (const n of nemici) {
      const x = n.x - v * (n.a.fianco + 8), su = n.petto.y, dopo = 90 + Math.hypot(n.x - chi.x, n.petto.y - y) * 0.5;
      G.metti('davanti', 560, (g, k) => { const h = Math.round(16 * (k < 0.2 ? frena(k / 0.2) * 1.2 : 1)), Y = Math.round(su - Math.sin(Math.min(1, k * 4) * Math.PI) * 6); if (k > 0.8 && Math.floor(k * 40) % 2) return; for (const [c, o] of [[0x2a0a10, 2], [0xff5a3c, 0]]) { g.fillStyle(c); g.fillRect(x - 3 - o, Y - h - o, 6 + o * 2, h - 5 + o * 2); g.fillRect(x - 3 - o, Y - 3 - o, 6 + o * 2, 5 + o * 2); } }, dopo);
    }
    await G.pausa(300);
  },
  // Granito: le pietre si staccano da terra, gli girano attorno e gli si chiudono addosso
  async scoppio({ G, S, chi, bersagli }) {
    const lontano = b => Math.hypot(b.x - chi.x, b.y - chi.y), vicino = bersagli.reduce((a, b) => (lontano(b) < lontano(a) ? b : a));
    Effetti.fai('carica');
    await G.corri(chi, ...accanto(chi, vicino, 8), 320, [C.fuoco[1], C.fuoco[0]], 40);   // corre addosso alla squadra
    S.scoppia(chi);
    chi.svanisci();                           // di lei non resta niente: cade davvero con l'evento che segue
    for (const b of bersagli) rogo(G, b.x, b.y + 3, 40, 20, { dura: 420, dopo: 60 });
    await G.pausa(180);
  },
  async granito({ G, S, chi }) {
    const x = chi.x, y = chi.y, sassi = Array.from({ length: 7 }, (_, i) => ({ a: i * giro / 7, r: caso(5, 9), h: caso(-6, 8), f: caso(0, 6) })), dura = 520;
    Effetti.fai('posa');
    S.scossa(3);
    G.crepe(x, y + 2, 54, { quante: 6, dura: 640, colori: [0x14111c, 0x7c839c] });
    G.polvere(x, y, 34, C.polvere, { misura: 0.7, dura: 420, quanti: 7 });
    const orbita = davanti => (g, k) => { for (const s of sassi) {
      const a = s.a + k * 5, su = frena(Math.min(1, k / 0.35)), chiude = k > 0.72 ? spinge((k - 0.72) / 0.28) : 0, r = 40 * su * (1 - chiude * 0.62), X = x + Math.cos(a) * r, Y = y - 24 * su + s.h * su + Math.sin(a) * r * 0.32, t = s.f + k * 4;
      if ((Math.sin(a) > 0) !== davanti) continue;
      C.roccia.forEach((c, i) => Forme.poli(g, [0, 1, 2, 3, 4].map(n => [X - i + Math.cos(t + n * giro / 5) * s.r * (1 - i * 0.3), Y - i + Math.sin(t + n * giro / 5) * s.r * (1 - i * 0.3)]), c));
    } };
    G.metti('terra', dura, orbita(false));
    await G.metti('davanti', dura, orbita(true));
    Effetti.fai('regge');
    lampo(S, chi, 'fredda', true, 420);
    G.onda(x, y, 58, [0xffffff, 0xb4bbcb], { dura: 340, spesso: 6 });
    G.bagliore(x, chi.petto.y, 32, C.roccia, { dura: 240, punte: 6 });
    G.sprizza(x, chi.petto.y, { quanti: 12, colori: C.roccia, forza: 170, peso: 460, dura: 520, misura: 4, suolo: y + 2 });
    S.scossa(3);
  },

  // --- Livia ---
  async doppiaLama({ G, chi, b }) {
    await G.corri(chi, ...accanto(chi, b), 180, C.viola, 45);
    await G.attacca(chi);
    for (const su of [false, true]) { Effetti.fai('fendente'); fendi(G, chi, C.viola, { r: 30, spesso: 10, su, dura: 180 }); if (!su) { schizzi(G, chi, b, C.viola); await G.pausa(80); } }
    schizzi(G, chi, b, C.viola);
  },
  // Uno-due: una lama scende, l'altra sale, e i due tagli si incrociano sul bersaglio
  async unoDue({ G, S, chi, b, m }) {
    await scatta(G, chi, accanto(chi, b, -4), 170, C.viola, 18);
    await G.pausa(70);
    const { x, y } = b.petto, v = chi.verso;
    Effetti.fai('fendente');
    fendi(G, chi, C.viola, { r: 40, spesso: 16 });
    G.sfregio(x, y, 40 * v, 150, 14, C.viola, { dura: 380 });
    schizzi(G, chi, b, C.viola);
    b.scarto = v * 5;
    await G.pausa(110);
    chi.anima('attacco');
    Effetti.fai('fendente');
    fendi(G, chi, C.viola, { r: 44, spesso: 18, su: true });
    G.sfregio(x, y, -40 * v, 190, 18, C.viola, { dura: 380 });
    G.bagliore(x, y, 40, C.viola, { dura: 260 });
    schizzi(G, chi, b, C.viola, true);
    lampo(S, b, m.luce, true);
    S.scossa(5);
    await G.fermo(60);
  },
  // Agguato: sparisce nel fumo, e dal fumo escono solo le due lame
  async agguato({ G, S, chi }) {
    const { x, y } = chi, p = chi.petto;
    Effetti.fai('soffio');
    G.polvere(x, y, 38, [0x2a1c52, 0x5a3fb0], { dura: 760, quanti: 13 });
    G.polvere(x, y - 18, 26, [0x3c2a72, 0x5a3fb0], { dura: 640, quanti: 9 });
    lampo(S, chi, 'fredda', false, 520);
    chi.sprite.setTint(0x1e1238).setTintMode(Phaser.TintModes.FILL);
    await G.pausa(190);
    for (const s of [-1, 1]) { G.taglio(x - s * 4, p.y + 8, x + s * 30, p.y - 18, 8, C.viola, { dura: 420 }); G.bagliore(x + s * 28, p.y - 16, 12, C.viola, { dura: 260, dopo: 140 }); }
    Effetti.fai('parato');
    await G.pausa(260);
    if (chi.sprite.active) chi.tingi();
    G.onda(x, y, 46, [0xffffff, 0xb09aff], { dura: 280, spesso: 4 });
  },
  // Entra quando non è il suo turno: uno scatto solo, senza rallentare
  async fuoriTurno({ G, S, chi, b, tinte }) {
    await scatta(G, chi, accanto(chi, b, -4), 150, tinte, 16);
    await G.pausa(80);
    Effetti.fai('fendente');
    G.sfregio(b.petto.x, b.petto.y, caso(-50, 50), 140, 12, tinte, { dura: 300 });
    fendi(G, chi, tinte, { r: 34, spesso: 14, su: Math.random() < 0.5 });
    schizzi(G, chi, b, tinte);
    S.scossa(2);
  },

  // --- Il becchino ---
  // Badilata: carica la vanga dietro alla schiena e la porta giù di piatto. La terra salta e il pavimento si apre
  async badilata({ G, S, chi, b }) {
    await G.corri(chi, ...accanto(chi, b, -6), 210, [C.terra[1], C.terra[0]], 40);
    await G.attacca(chi);
    Effetti.fai('palata');
    fendi(G, chi, C.terra, { r: chi.a.fianco * 1.7, spesso: 20 });
    G.crepe(b.x, b.y + 2, 64, { quante: 6, dura: 620, colori: [0x14111c, C.terra[0]] });
    G.onda(b.x, b.y, 70, [C.terra[2], C.terra[1]], { dura: 320 });
    G.sprizza(b.x, b.y, { quanti: 18, colori: C.terra, forza: 240, peso: 460, verso: -90, apertura: 130, dura: 560, misura: 4, suolo: b.y + 4 });
    S.scossa(5);
    await G.fermo(50);
  },
  // Scrive: il registro si apre davanti a tutti, e la penna ci passa sopra. Chi c'è finito dentro lo dice l'evento che segue
  async scrive({ G, chi, m }) {
    const x = chi.x + chi.verso * 62, y = chi.y - 62, ms = 520 + m.righe * 160, [cuoio, piega, carta] = C.carta;
    G.onda(chi.x, chi.y, 44, [piega, cuoio], { dura: 360, spesso: 5 });
    G.metti('davanti', ms + 160, (g, k, t) => {
      const a = t < 130 ? frena(t / 130) : t > ms ? 1 - (t - ms) / 160 : 1, l = 27 * a, r = (X, Y, L, A, c) => { g.fillStyle(c); g.fillRect(Math.round(X), Math.round(Y), Math.max(0, Math.round(L)), A); };
      if (l < 2) return;
      r(x - l - 3, y - 19, l * 2 + 6, 38, 0x14111c); r(x - l - 2, y - 18, l * 2 + 4, 36, cuoio); r(x - l, y - 16, l * 2, 32, carta); r(x - 2, y - 18, 4, 36, piega); r(x - 0.5, y - 18, 1, 36, 0x14111c);
      for (let i = 0; i < 6; i++) r(x - l + 4, y - 12 + i * 4, (l - 9) * (i % 3 ? 1 : 0.7), 1, piega);          // i nomi di prima
      const scrive = Math.max(0, Math.min(1, (t - 150) / (ms - 230))) * m.righe, qui = Math.min(m.righe - 1, Math.floor(scrive));
      for (let i = 0; i < m.righe; i++) r(x + 5, y - 10 + i * 10, (l - 9) * Math.max(0, Math.min(1, scrive - i)), 3, 0xc83a34);
      if (a < 1) return;
      const px = x + 5 + (l - 9) * Math.min(1, scrive - qui), py = y - 8 + qui * 10 + Math.sin(t / 26) * 1.5;
      Forme.poli(g, [[px - 1, py + 1], [px + 5, py - 10], [px + 15, py - 23], [px + 17, py - 13], [px + 8, py - 5]], 0x14111c); Forme.poli(g, [[px, py], [px + 6, py - 9], [px + 14, py - 20], [px + 15, py - 14], [px + 7, py - 6]], 0xffffff); g.fillStyle(0xc83a34); g.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
    });
    Effetti.fai('carica');
    await G.pausa(ms);
  },
  scriveDue(tavola) { return MOSSE.scrive(tavola); },

  // --- Brando ---
  // Il becchino ha una mossa con lo stesso nome
  async palata(tavola) {
    const { G, S, chi, b } = tavola;
    if (!chi.eroe) return terraAddosso(tavola);
    await G.corri(chi, ...accanto(chi, b), 190, [0xff8a2c, 0xc93a22], 60);
    await G.attacca(chi);
    Effetti.fai('fendente');
    fendi(G, chi, C.fuoco, { r: 36, spesso: 15 });
    G.sprizza(b.petto.x, b.petto.y, { quanti: 14, colori: C.fuoco, forza: 180, peso: 220, verso: avanti(chi) - chi.verso * 50, apertura: 100, dura: 640, suolo: b.y + 2 });
    rogo(G, b.x, b.y + 3, 26, 18, { dura: 420 });
    S.scossa(2);
  },
  // Spargi braci: una palata di tizzoni in aria, che ricadono su tutti
  async spargiBraci({ G, S, chi, bersagli }) {
    const da = bocca(chi), vola = 300;
    await G.attacca(chi);
    Effetti.fai('fiamma');
    fendi(G, chi, C.fuoco, { r: 36, spesso: 14, su: true });
    G.sprizza(da.x, da.y, { quanti: 14, colori: C.fuoco, forza: 170, dura: 460 });
    for (const [n, b] of bersagli.entries()) for (let i = 0; i < 4; i++) {
      const x = b.x + caso(-20, 20), y = b.y + caso(-3, 5), alto = caso(60, 100), dopo = n * 55 + i * 28, dove = k => [tra(da.x, x, k), tra(da.y, y, k) - Math.sin(k * Math.PI) * alto];
      G.metti('davanti', vola, (g, k) => { for (let c = 4; c >= 0; c--) { const q = k - c * 0.055; if (q > 0) { const [X, Y] = dove(q); Forme.disco(g, X, Y, 5 - c * 0.8, C.fuoco[c > 2 ? 0 : c ? 1 : 2]); } } }, dopo);
      rogo(G, x, y, caso(18, 30), 13, { dopo: dopo + vola, dura: 520 });
      if (i === 1) { G.sprizza(x, y, { quanti: 6, colori: C.fuoco, forza: 130, dura: 380, suolo: y + 3, dopo: dopo + vola }); G.vale(S.pausa(dopo + vola)).then(() => lampo(S, b, 'rossa', false, 450)); }
    }
    await G.pausa(vola + bersagli.length * 55 + 40);
    S.scossa(3);
  },
  // Fiammata: una lingua di fuoco corre per terra e scoppia sotto al bersaglio
  async fiammata({ G, S, chi, b }) {
    const v = chi.verso, x0 = chi.x + v * 24, y0 = chi.y + 2, d = Math.hypot(b.x - x0, b.y - y0), n = Math.max(3, Math.round(d / 14)), corre = Math.min(260, d * 0.9);
    G.metti('davanti', 250, (g, k) => Forme.anello(g, chi.x + v * 8, chi.petto.y, 40 * (1 - k), 4, 0xff8a2c));
    await G.attacca(chi);
    Effetti.fai('fiamma');
    lampo(S, chi, 'rossa', true, 400);
    for (let i = 0; i < n; i++) rogo(G, tra(x0, b.x, i / n), tra(y0, b.y, i / n) + 2, caso(26, 44), 20, { dopo: i / n * corre, dura: 380 });
    await G.pausa(corre);
    Effetti.fai('esplode');
    lampo(S, b, 'calda', true, 520);
    for (const [dx, h, l] of [[-22, 58, 26], [22, 54, 26], [-9, 92, 30], [9, 100, 32], [0, 128, 36]]) rogo(G, b.x + dx, b.y + 4, h, l, { dopo: Math.abs(dx) * 2, dura: 640 });
    G.onda(b.x, b.y, 84, C.fuoco.slice(1).reverse(), { dura: 420, spesso: 9 });
    G.sprizza(b.x, b.y - 20, { quanti: 26, colori: C.fuoco, forza: 230, peso: -60, apertura: 150, dura: 760, misura: 4, sparsi: 14 });
    S.scossa(7);
    await G.fermo(60);
  },

  // --- Elio ---
  async stiletto({ G, chi, b }) {
    await scatta(G, chi, accanto(chi, b, -2), 170, [0x9fd8ff, 0x34507f], 26);
    await G.pausa(80);
    Effetti.fai('fendente');
    const y = b.petto.y, v = chi.verso;
    G.taglio(b.x - v * 40, y + 5, b.x + v * 54, y - 5, 9, C.ghiaccio, { dura: 220 });
    G.bagliore(b.x, y, 20, C.ghiaccio, { dura: 180 });
    schizzi(G, chi, b, C.ghiaccio);
  },
  // Parata: uno scudo di luce si pianta davanti a chi viene protetto
  async parata({ G, S, chi, b }) {
    await G.attacca(chi);
    Effetti.fai('scudo');
    lampo(S, b, 'fredda', true, 560);
    if (b !== chi) G.taglio(chi.x, chi.petto.y, b.x, b.petto.y, 5, C.blu, { dura: 240 });
    const x = b.x + b.verso * 22, y = b.petto.y;
    G.metti('davanti', 640, (g, k) => {
      const s = k < 0.16 ? 1.5 - frena(k / 0.16) * 0.5 : k > 0.8 ? (1 - k) / 0.2 : 1, forma = r => [[-15, -22], [0, -27], [15, -22], [14, 6], [0, 25], [-14, 6]].map(([a, c]) => [x + a * s * r, y + c * r * (k > 0.8 ? 1 : s)]);
      Forme.poli(g, forma(1.12), 0xffffff); Forme.poli(g, forma(1), 0x3a6fd0); Forme.poli(g, forma(0.74), 0x7fc4ff);
      if (s >= 1) Forme.poli(g, [[x - 2, y - 17], [x + 2, y - 17], [x + 2, y + 14], [x - 2, y + 14]], 0xffffff);
      const l = (k - 0.22) / 0.3;                                    // un riflesso ci passa sopra
      if (l > 0 && l < 1) { const X = x - 12 + 20 * l; Forme.poli(g, [[X, y - 18], [X + 4, y - 18], [X, y + 8], [X - 4, y + 8]], 0xffffff); }
    });
    G.onda(x, b.y, 40, [0xffffff, 0x7fc4ff], { dura: 320, spesso: 5, dopo: 90 });
    G.bagliore(x, y - 24, 16, C.blu, { dura: 260, dopo: 100 });
    S.scossa(1);
    await G.pausa(180);
  },
  // Colpo di grazia: sparisce, ricompare alle spalle, e il taglio si vede solo dopo
  async colpoDiGrazia({ G, S, chi, b }) {
    const v = chi.verso, dietro = G.dentro(b.x + v * (chi.a.fianco + b.a.fianco)), { x, y } = b.petto;
    G.bagliore(chi.x + v * 12, chi.petto.y, 20, C.ghiaccio, { dura: 180 });
    await G.pausa(110);
    G.sagoma(chi, [0x8ab0f0, 0x34507f, 0x1a2946], 260);
    G.polvere(chi.x, chi.y, 22, [0x1a2946, 0x34507f], { dura: 300, quanti: 6 });
    Effetti.fai('soffio');
    chi.sprite.setAlpha(0); chi.ombra.setAlpha(0);
    await G.pausa(130);
    chi.sprite.setPosition(dietro, b.y + 1).setAlpha(1); chi.ombra.setAlpha(1);
    G.volta(chi, true);
    G.polvere(chi.x, chi.y, 18, [0x1a2946, 0x34507f], { dura: 260, quanti: 5 });
    chi.anima('attacco');
    await G.pausa(170);
    Effetti.fai('fendente');
    G.taglio(x + v * 16, y - 74, x - v * 16, b.y + 16, 5, C.neutro, { dura: 170 });
    await G.pausa(110);
    G.taglio(x + v * 22, y - 100, x - v * 22, b.y + 24, 26, C.sangue, { dura: 380 });
    G.bagliore(x, y, 48, C.sangue, { dura: 280 });
    G.sprizza(x, y, { quanti: 22, colori: C.sangue, forza: 280, dura: 620, misura: 4, suolo: b.y + 2 });
    lampo(S, b, 'rossa', true);
    S.scossa(7);
    await G.fermo(90);
  },
};
Object.assign(MOSSE, {
  // --- Il Pozzo ---
  // Spruzzo: un getto d'acqua ad arco per ognuno
  async spruzzo({ G, S, chi, bersagli, m }) {
    await G.attacca(chi);
    Effetti.fai('soffio');
    const da = bocca(chi), vola = 250;
    for (const [n, b] of bersagli.entries()) {
      const a = b.petto, alto = 44 + n * 8, dopo = n * 45, dove = k => [tra(da.x, a.x, k), tra(da.y, a.y, k) - Math.sin(k * Math.PI) * alto];
      G.metti('davanti', vola + 110, (g, k, ms) => { const testa = Math.min(1, ms / vola), coda = Math.max(0, ms / vola - 0.5); C.acqua.forEach((c, i) => { for (let q = coda; q <= testa; q += 0.025) { const [x, y] = dove(q); Forme.disco(g, x, y, (3 + 5 * (q - coda) / 0.5) * (1 - i * 0.32), c); } }); }, dopo);
      G.sprizza(a.x, a.y, { quanti: 10, colori: C.acqua, forza: 150, dura: 460, suolo: b.y + 3, dopo: dopo + vola });
      G.vale(S.pausa(dopo + vola)).then(() => { S.effetto('spruzzo', b.x, b.y - 26); lampo(S, b, m.luce, false, 320); });
    }
    await G.pausa(vola + (bersagli.length - 1) * 45 + 60);
    S.scossa(2);
  },
  // Stretta: ci si avvolge attorno, un giro sopra all'altro, e tira
  async stretta({ G, S, chi, b, m }) {
    await G.corri(chi, ...accanto(chi, b), 180, [0xd8b078, 0x8a6238], 60);
    await G.attacca(chi);
    Effetti.fai('rete');
    const { x } = b, r = b.a.fianco, giri = [6, 17, 28, 39];
    const cappio = davanti => (g, k) => giri.forEach((h, i) => {
      const q = Math.max(0, Math.min(1, (k - i * 0.07) / 0.2)), R = tra(r * 2.2, r * (k > 0.45 && k < 0.6 ? 0.82 : 1), frena(q)), y = b.y - h, [da, a] = davanti ? [0, Math.PI] : [Math.PI, giro];
      if (!q || k > 0.9 - i * 0.03) return;
      for (const [c, s, w] of [[0x3a2414, 0, 4], [0xc89a5c, 0, 2.6], [0xf0d49a, -1, 1]]) for (let t = da; t <= a; t += 0.16) Forme.disco(g, x + Math.cos(t) * R, y + Math.sin(t) * R * 0.3 + s, w, c);
    });
    G.metti('terra', 620, cappio(false)); G.metti('davanti', 620, cappio(true));
    await G.pausa(270);
    Effetti.fai('posa');
    lampo(S, b, m.luce, true, 400);
    G.onda(x, b.petto.y, 40, [0xffffff, 0xd8b078], { dura: 260, spesso: 5, schiaccia: 0.7 });
    G.polvere(x, b.y + 2, 24, C.polvere, { misura: 0.7, dura: 340, quanti: 5 });
    S.scossa(3);
  },
  // Gorgo: l'acqua gira sotto ai piedi di tutti e tira giù
  async gorgo({ G, S, chi, bersagli, m }) {
    G.pulviscolo(chi.x, chi.y, { colori: C.acqua, quanti: 12, largo: 34, alto: 60, dura: 420 });
    await G.attacca(chi);
    Effetti.fai('giro');
    for (const [i, b] of bersagli.entries()) {
      mulinello(G, b.x, b.y + 2, b.a.fianco * 2, { dura: 700, dopo: i * 40 });
      G.metti('davanti', 460, (g, k) => { for (let n = 0; n < 7; n++) { const a = n * giro / 7 + k * 7, R = b.a.fianco * 2 * (1 - k * 0.7); if (Math.sin(a) > -0.2) Forme.disco(g, b.x + Math.cos(a) * R, b.y - 4 - Math.sin(k * Math.PI) * 22 + Math.sin(a) * R * 0.36, 3.5 * (1 - k * 0.5), C.acqua[1 + n % 2]); } }, 60 + i * 40);
      lampo(S, b, m.luce, false, 480);
    }
    await G.pausa(330 + bersagli.length * 20);
    Effetti.fai('soffio');
    S.scossa(4);
    for (const b of bersagli) G.sprizza(b.x, b.y, { quanti: 8, colori: C.acqua, forza: 170, dura: 460, suolo: b.y + 3, apertura: 120 });
  },
  // Strattone: la catena passa rasoterra dietro alle gambe di tutti, si tende e li tira
  async strattone({ G, S, chi, bersagli, m }) {
    await G.attacca(chi);
    Effetti.fai('giro');
    const da = bocca(chi), fila = [...bersagli].sort((p, q) => Math.hypot(p.x - da.x, p.y - da.y) - Math.hypot(q.x - da.x, q.y - da.y)), s = strada([[da.x, da.y], ...fila.map((b, i) => [b.x, b.y - 8 + i % 2 * 6])]), va = Math.max(200, Math.min(380, s.lunga)), tende = 90, torna = 240;
    G.metti('davanti', va + tende + torna, (g, k, t) => FILI.catena(g, s, 0, t < va ? s.lunga * t / va : t < va + tende ? s.lunga : s.lunga * (1 - spinge((t - va - tende) / torna))));
    await G.pausa(va + tende);
    Effetti.fai('parato');
    S.scossa(m.forte ? 7 : 5);
    for (const b of bersagli) {
      if (b.vivo) b.scarto = -chi.verso * 11;
      lampo(S, b, m.luce, false, 340);
      G.polvere(b.x, b.y + 2, 26, C.polvere, { misura: 0.7, dura: 380, quanti: 6 });
      G.sprizza(b.x, b.y - 6, { quanti: 7, colori: C.acciaio, forza: 180, verso: avanti(chi) + 180, apertura: 60, dura: 360, suolo: b.y + 2 });
    }
    await G.fermo(40);
  },
  // Riverbero: l'acqua fa specchio, e la luce che torna indietro scotta
  async riverbero({ G, S, chi, bersagli, m }) {
    const da = chi.petto, lontano = Math.max(...bersagli.map(b => Math.hypot(b.x - da.x, b.petto.y - da.y)));
    G.onda(chi.x, chi.y, 70, C.acqua.slice(1), { dura: 380 });
    await G.attacca(chi);
    Effetti.fai('luce');
    lampo(S, chi, m.luce, true, 500);
    G.bagliore(da.x, da.y, 48, [C.acqua[1], C.oro[1], 0xffffff], { dura: 340, punte: 8 });
    for (let i = 0; i < 3; i++) G.onda(da.x, da.y, lontano + 60, [C.acqua[1], ...(i === 1 ? [C.oro[1]] : [])], { dura: 560, spesso: 8 - i * 2, schiaccia: 0.7, dopo: i * 70 });
    for (const [i, b] of bersagli.entries()) {
      const { x, y } = b.petto, dopo = 110 + i * 35;
      G.taglio(da.x, da.y, x, y, 7, C.oro, { dura: 260, dopo });
      G.metti('davanti', 340, (g, k) => { const w = 15 * Math.abs(Math.cos(k * 5)) + 1, h = 25 * (k > 0.8 ? (1 - k) / 0.2 : 1); for (const [c, r] of [[C.acqua[0], 1.16], [0xffffff, 1], [C.acqua[1], 0.78]]) Forme.poli(g, [[x, y - h * r], [x + w * r, y - h * 0.4 * r], [x + w * r, y + h * 0.4 * r], [x, y + h * r], [x - w * r, y + h * 0.4 * r], [x - w * r, y - h * 0.4 * r]], c); }, dopo);   // uno specchio che gira
      G.sprizza(x, y, { quanti: 8, colori: C.fuoco, forza: 150, peso: -60, dura: 480, dopo: dopo + 180 });
      G.vale(S.pausa(dopo + 150)).then(() => lampo(S, b, m.luce, false, 380));
    }
    await G.pausa(300 + bersagli.length * 35);
    S.scossa(3);
  },
  // La piena: tutta l'acqua del pozzo in un'onda sola, più alta di chi ci sta davanti
  async piena({ G, S, chi, bersagli }) {
    const v = chi.verso, su = Math.min(...bersagli.map(b => b.y)) - 8, giu = Math.max(...bersagli.map(b => b.y)) + 12, righe = [0, 1, 2, 3].map(i => tra(su, giu, i / 3)), da = v < 0 ? Math.max(chi.x - 20, ...bersagli.map(b => b.x + 40)) : Math.min(chi.x + 20, ...bersagli.map(b => b.x - 40)), fino = v < 0 ? G.vista.x - 90 : G.vista.destra + 90, corre = 520;
    G.bagliore(chi.x, chi.petto.y, 54, C.acqua, { dura: 300, punte: 8 });
    G.onda(chi.x, chi.y, 110, C.acqua.slice(1), { dura: 460 });
    S.scossa(4);
    await G.attacca(chi);
    Effetti.fai('schianto');
    lampo(S, chi, 'fredda', true, 700);
    const testa = k => tra(da, fino, k);
    G.metti('davanti', corre, (g, k, ms) => righe.forEach((y, n) => {
      const x = testa(k) - v * n * 9, h = (66 - Math.abs(n - 1.5) * 5) * Math.min(1, k / 0.18), l = 150;
      for (const [c, q] of [[C.acqua[0], 1], [0x2f94bc, 0.76], [C.acqua[1], 0.5]]) Forme.poli(g, [[x - v * l * q, y + 4], [x - v * l * 0.55 * q, y - h * 0.42 * q], [x - v * 34 * q, y - h * 0.86 * q], [x - v * 8, y - h * q], [x + v * 14 * q, y - h * 0.84 * q], [x + v * 2, y - h * 0.6 * q], [x - v * 5, y - h * 0.3 * q], [x + v * 4, y + 4]], c);
      for (let i = 0; i < 6; i++) Forme.disco(g, x + v * (12 - i * 9), y - h * (0.86 + 0.14 * Math.sin(i + ms / 60)) + i * 3, 6 - i * 0.6, i % 2 ? 0xffffff : 0xd4f2fa);
      for (let i = 0; i < 4; i++) Forme.disco(g, x + v * 4 - v * i * 11, y + 3, 5 - i, 0xffffff, 0.6);
    }));
    for (const b of bersagli) {
      const dopo = Math.max(0, (b.x - da) / (fino - da)) * corre;
      G.sprizza(b.x, b.petto.y, { quanti: 16, colori: C.acqua, forza: 260, verso: avanti(chi) - v * 45, apertura: 90, dura: 620, misura: 4, suolo: b.y + 3, dopo });
      G.vale(S.pausa(dopo)).then(() => { if (b.vivo) b.scarto = v * 12; lampo(S, b, 'fredda', true, 420); S.effetto('spruzzo', b.x, b.y - 26); S.scossa(5); });
    }
    await G.pausa(corre - 40);
    await G.fermo(50);
  },
});
// Le risposte di Livia sono lo stesso scatto, qualunque cosa le faccia partire
Object.assign(MOSSE, { raffica: MOSSE.fuoriTurno, insieme: MOSSE.fuoriTurno });
