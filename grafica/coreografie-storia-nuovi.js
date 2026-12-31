/* COREOGRAFIE DEI QUATTRO CHE SI COMPRANO PER LA STORIA: Gualtiero (ferro e serrature), Ettore (tagli, filo e ampolle), Ivo (mannaia e ceppo), Zaira (i tarocchi). Prima gli attrezzi, poi le ulti e le skill.
   Stesse regole di coreografie.js e mosse.js. Usa i pezzi di tutti gli altri file di coreografie. In fondo c'è la corda di Nilo quando risponde a un compagno. */
{
const FERRO = [0x5a6078, 0xc8d0e0], LEGNO = [0x4a2c1c, 0x8a5a34, 0xd8a868];
// Mette dei punti al loro posto: s la misura, a l'angolo
const messi = (x, y, s, a = 0) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; return punti => punti.map(([u, v]) => [x + u * c - v * d, y + u * d + v * c]); };
const quadro = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const bordato = (g, punti, colore) => { for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) Forme.poli(g, punti.map(([x, y]) => [x + dx, y + dy]), BUIO); Forme.poli(g, punti, colore); };
const tondo = (g, x, y, r, colore) => { Forme.disco(g, x, y, r + 2, BUIO); Forme.disco(g, x, y, r, colore); };
// Una chiave con la punta in x, y
const chiave = (g, x, y, s, a) => {
  const P = messi(x, y, s, a), [[ax, ay]] = P([[0.84, 0]]);
  for (const f of [quadro(0, -0.06, 0.68, 0.06), [[0.03, 0.05], [0.03, 0.28], [0.12, 0.28], [0.12, 0.17], [0.2, 0.17], [0.2, 0.28], [0.29, 0.28], [0.29, 0.05]]]) bordato(g, P(f), FERRO[1]);
  Forme.anello(g, ax, ay, s * 0.2 + 2, s * 0.11 + 4, BUIO, 1); Forme.anello(g, ax, ay, s * 0.2, s * 0.11, 0xe89058, 1);
};
// Un lucchetto. su: quanto è alzato l'arco
const lucchetto = (g, x, y, s, su) => {
  if (s < 3) return;
  for (const [c, m] of [[BUIO, 2], [FERRO[1], 0]]) Forme.nastro(g, c, 10, t => [x - Math.cos(t * Math.PI) * (s * 0.62 + m), y - su * s * 0.5 - Math.sin(t * Math.PI) * (s + m)], t => [x - Math.cos(t * Math.PI) * (s * 0.36 - m), y - su * s * 0.5 - Math.sin(t * Math.PI) * (s * 0.7 - m)]);
  bordato(g, quadro(x - s * 0.8, y - s * 0.1, x + s * 0.8, y + s), 0xb0642e); Forme.poli(g, quadro(x - s * 0.8, y - s * 0.1, x + s * 0.8, y + s * 0.1), 0xe89058);
  Forme.disco(g, x, y + s * 0.4, s * 0.18, BUIO); Forme.poli(g, quadro(x - s * 0.08, y + s * 0.4, x + s * 0.08, y + s * 0.78), BUIO);
};
// Una mannaia: x, y è il filo, il manico sta dalla parte di chi la tiene
const mannaia = (g, x, y, s, a = 0) => {
  const P = messi(x, y, s, a);
  bordato(g, P(quadro(-1.1, -0.56, -0.45, -0.4)), LEGNO[1]); bordato(g, P([[-0.5, -0.66], [0.5, -0.6], [0.56, 0], [-0.5, 0]]), 0x8a96b0);
  Forme.poli(g, P([[-0.5, -0.16], [0.54, -0.16], [0.56, 0], [-0.5, 0]]), 0xffffff); Forme.disco(g, ...P([[0.36, -0.45]])[0], s * 0.06, BUIO);
};
// Metà di un anello attorno a qualcuno, quella davanti: ceppi e bende
const cinge = (g, x, y, r, h, colore) => { if (h < 1) return; const p = giu => t => [x - Math.cos(t * Math.PI) * r, y + Math.sin(t * Math.PI) * r * 0.32 + giu]; Forme.nastro(g, BUIO, 12, p(-2), p(h + 2)); Forme.nastro(g, colore, 12, p(0), p(h)); };
// I ceppi si chiudono alle caviglie
const serra = (G, S, b, dopo = 0, dura = 520) => {
  G.metti('davanti', dura, (g, k) => { const chiuso = frena(Math.min(1, k * 4)), r = (b.a.fianco * 0.8) * (2.2 - 1.2 * chiuso), via = k > 0.85 ? (1 - k) / 0.15 : 1; cinge(g, b.x, b.y - 9, r, 6 * via, FERRO[1]); if (chiuso === 1) lucchetto(g, b.x, b.y - 2, 6 * via, 0); }, dopo);
  poi(G, S, dopo + dura / 4, () => { Effetti.fai('catenaccio'); S.scossa(2); G.sprizza(b.x, b.y - 6, { quanti: 6, colori: C.ruggine, forza: 120, dura: 300, suolo: b.y + 3 }); });
};
const palla = (g, x, y, r) => { tondo(g, x, y, r, FERRO[0]); Forme.disco(g, x - r * 0.3, y - r * 0.3, r * 0.34, FERRO[1]); };
// Una riga di gesso a tratti: dove si taglia
const tratti = (G, x0, y0, x1, y1, { dura = 300, dopo = 0, colore = 0xfbf6e8, n = 7 } = {}) => G.metti('davanti', dura, (g, k) => { for (let i = 0; i < n * Math.min(1, k * 2.5); i++) Forme.lama(g, tra(x0, x1, i / n), tra(y0, y1, i / n), tra(x0, x1, (i + 0.65) / n), tra(y0, y1, (i + 0.65) / n), 7, [BUIO, colore, colore]); }, dopo);
const sfregia = (G, b, gradi, lungo, largo, tinte = C.sangue) => { b.colpito(); G.sfregio(b.petto.x, b.petto.y, gradi, lungo, largo, tinte, { dura: 340 }); };
const risana = (G, a, dopo) => { G.pulviscolo(a.casa.x, a.casa.y, { colori: C.verde, quanti: 10, alto: 60, dura: 760, segno: 'croce' }); if (dopo) G.onda(a.casa.x, a.casa.y, 42, dopo, { dura: 380, spesso: 6 }); };

// I volti dei tarocchi: ognuno riceve il centro e quanto è grande
const VOLTI = {
  sole(g, x, y, r) { Forme.raggi(g, x, y, 8, 0, r, 0xe8902c); Forme.disco(g, x, y, r * 0.6, 0xffc43a); },
  stella(g, x, y, r) { Forme.stella(g, x, y, r * 1.2, [0x2c44a0, 0x7fc4ff], 0.39, 8); },
  luna(g, x, y, r) { Forme.disco(g, x, y, r * 0.9, 0x5a3fb0); Forme.disco(g, x + r * 0.42, y - r * 0.2, r * 0.75, 0xfbf0d8); },
  ruota(g, x, y, r) { Forme.anello(g, x, y, r, r * 0.3, 0xc83a34, 1); Forme.raggi(g, x, y, 6, 0.2, r * 0.8, 0xc83a34, 0.3); },
  fiore(g, x, y, r) { for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) Forme.disco(g, x + u * r * 0.42, y + v * r * 0.42, r * 0.46, 0x3f9a5c); Forme.lama(g, x, y, x + r * 0.5, y + r * 1.3, r * 0.3, [0x3f9a5c]); },
  occhio(g, x, y, r) { Forme.lama(g, x - r * 1.3, y, x + r * 1.1, y, r * 1.7, [BUIO]); Forme.disco(g, x, y, r * 0.55, 0xc83a34); Forme.disco(g, x, y, r * 0.24, BUIO); },
  torre(g, x, y, r) { Forme.poli(g, [[x - r * 0.5, y + r], [x - r * 0.4, y - r * 0.7], [x + r * 0.4, y - r * 0.7], [x + r * 0.5, y + r]], 0x5a3fb0); Forme.lama(g, x + r, y - r * 1.4, x - r * 0.2, y + r * 0.2, r * 0.5, [0xe8a02c]); },
  appeso(g, x, y, r) { Forme.poli(g, quadro(x - r, y - r * 1.2, x + r, y - r), LEGNO[1]); Forme.poli(g, quadro(x - r * 0.1, y - r, x + r * 0.1, y - r * 0.4), LEGNO[1]); Forme.poli(g, [[x, y - r * 0.6], [x + r * 0.45, y + r * 0.4], [x - r * 0.45, y + r * 0.4]], 0x2c44a0); Forme.disco(g, x, y + r * 0.75, r * 0.34, 0xe8902c); },
  mannaia(g, x, y, r) { mannaia(g, x + r * 0.25, y + r * 0.5, r * 1.2, -0.3); },
};
// Un tarocco. s: mezza altezza; volta: da 0, il dorso, a 1, il volto
const tarocco = (g, x, y, s, volta, volto, a = 0) => {
  const m = Math.abs(Math.cos(volta * Math.PI)), P = messi(x, y, s, a), f = q => P(quadro(-0.6 * m * q, -1 + (1 - q) * 0.6, 0.6 * m * q, 1 - (1 - q) * 0.6)), scoperta = volta > 0.5;
  if (s < 3) return;
  bordato(g, f(1), scoperta ? 0xfbf0d8 : 0xffd45a);
  if (scoperta) { if (m > 0.5) VOLTI[volto](g, x, y, s * 0.46 * m); return; }
  Forme.poli(g, f(0.8), 0x2c44a0); Forme.poli(g, P([[0, -0.45], [0.32 * m, 0], [0, 0.45], [-0.32 * m, 0]]), 0xffd45a);
};
// La carta esce dalla mano di Zaira, si ferma sopra a qualcuno e si gira
const pesca = (G, S, chi, b, volto, tinte, { s = 17, dopo = 0, vola = 200, resta = 420 } = {}) => {
  const da = bocca(chi), a = { x: b.casa.x, y: Math.max(G.vista.y + s + 18, b.casa.y - Math.min(b.a.piedi[1], 90) - s - 2) }, dura = vola + 150 + resta;
  G.metti('davanti', dura, (g, k, ms) => { const q = Math.min(1, ms / vola), p = curva(da, a, 26, frena(q)); tarocco(g, p.x, p.y, s * (0.4 + 0.6 * q) * (ms > dura - 90 ? (dura - ms) / 90 : 1), Math.max(0, Math.min(1, (ms - vola) / 150)), volto, (1 - q) * 5); }, dopo);
  poi(G, S, dopo + vola + 110, () => { Effetti.fai('ritardo'); G.bagliore(a.x, a.y, s * 2.2, tinte, { dura: 260, punte: 8 }); });
};

// Il muro a mattoni, o a piastrelle. via: mezza larghezza del varco che si apre in mezzo
const mattoni = (g, v, y, [malta, mattone], via = 0, l = 52, h = 18) => {
  for (const lato of [-1, 1]) { g.fillStyle(malta); g.fillRect(Math.round(lato < 0 ? v.x : v.cx + via), v.y, Math.max(0, Math.ceil(v.l / 2 - via)), Math.round(y - v.y)); }
  g.fillStyle(mattone);
  for (let r = 0, Y = v.y; Y < y; Y += h, r++) for (let X = v.x - (r % 2) * l / 2; X < v.destra; X += l) if (!via || Math.abs(X + l / 2 - v.cx) > via + l / 2) g.fillRect(Math.round(X), Math.round(Y), l - 3, h - 3);
};
// Una finestrella con le sbarre
const grata = (g, x, y, cielo) => { bordato(g, quadro(x - 24, y - 18, x + 24, y + 18), cielo); for (let i = -1; i < 2; i++) bordato(g, quadro(x + i * 13 - 1, y - 18, x + i * 13 + 1, y + 18), FERRO[0]); };
Object.assign(FONDALI, {
  muro(G, colori, sopra, l, h) { const y = G.orizzonte; return (g, ms, v) => { mattoni(g, v, y, colori, 0, l, h); sopra?.(g, ms, v, y); suolo(g, v, y, colori[2], colori[3]); }; },
});
const CELLA = [0x1a1c2a, 0x282b3e, 0x10111c, 0x8a4a2c], MACELLO = [0x34121a, 0x4c1a24, 0x220a10, 0xd4dcea];

Object.assign(ULTI, {
  /* Porta chiusa: la grata scorre davanti a tutta la squadra e sbatte. Due mandate, e i Ceppi si chiudono: adesso dentro sono loro, e nessuno entra */
  portaChiusa: {
    fondale: G => FONDALI.muro(G, CELLA, (g, ms, v, y) => { for (const u of [0.3, 0.7]) grata(g, v.x + v.l * u, tra(v.y, y, 0.42), 0x4a68b0); }),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, xs = bersagli.map(b => b.casa.x), da = Math.min(...xs) - 34, a = Math.min(v.destra - 74, Math.max(...xs) + 40), giu = Math.max(...bersagli.map(b => b.casa.y)) + 14, su = Math.max(v.y + 16, Math.min(...bersagli.map(b => b.casa.y)) - 76), my = (su + giu) / 2, p = { via: 1, k: 0, a: 0, su: 1, fine: 1 };
      G.metti('davanti', 2000, g => {
        const X = -p.via * (a - v.x + 20), n = Math.round((a - da) / 24), H = (giu - su) * p.fine;
        if (!p.fine) return;
        for (let i = 0; i <= n; i++) { const x = tra(da, a, i / n) + X; bordato(g, quadro(x - 2, giu - H, x + 2, giu), FERRO[0]); Forme.poli(g, quadro(x - 2, giu - H, x - 1, giu), FERRO[1]); }
        for (const y of [giu - H, giu - 8]) bordato(g, quadro(da + X - 5, y, a + X + 5, y + 7), FERRO[0]);
        lucchetto(g, a + X, my, 22 * p.fine, p.su);
        if (p.k) chiave(g, a + 6 + 50 * (1 - p.k), my + 10, 62 * p.fine, p.a);
      });
      chi.anima('attacco');
      Effetti.fai('giro');
      await G.muovi(p, { via: 0 }, 330, 'Quad.easeIn');
      Effetti.fai('schianto'); Effetti.fai('porta');
      S.scossa(9);
      G.sprizza(a, giu, { quanti: 20, colori: C.ruggine, forza: 260, dura: 520, suolo: giu + 4 });
      G.polvere((da + a) / 2, giu, (a - da) / 2, C.polvere, { quanti: 14 });
      p.su = 0;
      await G.pausa(110);
      await G.muovi(p, { k: 1 }, 130, 'Quad.easeIn');
      for (const giri of [1, 2]) { await G.pausa(50); await G.muovi(p, { a: giri * Math.PI }, 120, 'Quad.easeIn'); Effetti.fai('catenaccio'); S.scossa(3 + giri * 2); G.bagliore(a, my + 8, 26 + giri * 14, C.ruggine, { dura: 240, punte: 6 }); }
      G.negativo(FERRO[1], 0x10111c, 90);
      bersagli.forEach((b, i) => { serra(G, S, b, i * 40, 640); G.onda(b.casa.x, b.casa.y, 46, [0xffffff, 0xe89058], { dura: 420, spesso: 7, dopo: i * 40 }); });
      Effetti.fai('scudo');
      await G.pausa(bersagli.length * 40 + 260);
      await G.muovi(p, { fine: 0 }, 130, 'Quad.easeIn');
    },
  },
  /* Ora d'aria: una mandata, il muro si apre in due e fuori c'è il sole. Passano perfino gli uccelli */
  oraAria: {
    fondale(G, scena) {
      const y = G.orizzonte, varco = scena.varco = { k: 0 };
      return (g, ms, v) => {
        const cy = v.y + v.a * 0.27;
        riempi(g, v, 0x5aa8dc); Forme.raggi(g, v.cx, cy, 16, ms / 2400, v.l + v.a, 0x7cc0e8); Forme.disco(g, v.cx, cy, 42, 0xffe08a); Forme.disco(g, v.cx, cy, 33, 0xfffbe6);
        for (let i = 0; i < 7; i++) { const x = v.x + (i * 0.17 + ms / 2600) % 1 * v.l, Y = cy + Math.sin(i * 2.4) * 44, ala = Math.sin(ms / 60 + i) * 6; for (const l of [-1, 1]) Forme.lama(g, x, Y, x + l * 12, Y - 3 - ala, 5, [0x1c2844]); }
        g.fillStyle(0x4f7a46); g.fillRect(v.x, y - 16, v.l, 18);
        if (varco.k < 1) mattoni(g, v, y, CELLA, v.l / 2 * varco.k);
        suolo(g, v, y, varco.k ? 0x8a7050 : CELLA[2], varco.k ? 0xffe08a : CELLA[3]);
      };
    },
    async scena({ G, S, chi, bersagli, varco }) {
      const v = G.vista, y = G.orizzonte - 70, p = { k: 0, a: 0 };
      G.metti('davanti', 480, g => { if (!varco.k) { lucchetto(g, v.cx, y, 30, p.a > 1 ? 1 : 0); chiave(g, v.cx + 60 * (1 - p.k), y + 14, 84, p.a); } });
      Effetti.fai('soffio');
      await G.muovi(p, { k: 1 }, 170, 'Quad.easeIn');
      chi.anima('attacco');
      await G.muovi(p, { a: Math.PI / 2 }, 160, 'Quad.easeIn');
      Effetti.fai('catenaccio');
      S.scossa(4);
      await G.pausa(110);
      Effetti.fai('porta'); Effetti.fai('palata');
      S.scossa(6);
      for (const l of [-1, 1]) G.polvere(v.cx + l * 60, G.orizzonte, 70, C.polvere, { quanti: 8 });
      await G.muovi(varco, { k: 1 }, 380, 'Quad.easeInOut');
      Effetti.fai('luce'); Effetti.fai('cura');
      bersagli.forEach((b, i) => { G.colonna(b.casa.x, b.casa.y + 2, 44, [0xe8902c, 0xffe08a, 0xffffff], { dura: 620, dopo: i * 45 }); poi(G, S, i * 45 + 90, () => { G.salta(b, b.x, b.y, 12, 220); risana(G, b, [0xffffff, 0xffd45a]); }); });
      await G.pausa(bersagli.length * 45 + 420);
    },
  },
  /* Palla al piede: la fa girare sopra alla testa, la lascia andare, e dove cade ce n'è una per caviglia. La torre di guardia non stacca il faro */
  pallaPiede: {
    fondale: G => FONDALI.muro(G, CELLA, (g, ms, v, y) => { const x = v.cx + v.l * (0.16 + 0.1 * Math.sin(ms / 500)); Forme.poli(g, [[v.x + v.l * 0.1, v.y], [v.x + v.l * 0.14, v.y], [x + 90, y], [x - 90, y]], 0x4c4a48); }),
    async scena({ G, S, chi, bersagli }) {
      const m = centro(bersagli), p = { x: chi.x, y: chi.y, r: 13, a: 2.4, giro: 1 }, mano = { x: chi.x + 8, y: chi.y - 34 };
      chi.anima('attacco');
      const gira = () => { if (p.giro) Object.assign(p, { x: mano.x + Math.cos(p.a) * 66, y: mano.y - 42 + Math.sin(p.a) * 20 }); };
      G.metti('davanti', 900, g => { gira(); if (p.r) { FILI.catena(g, strada([[mano.x, mano.y], [p.x, p.y]]), p.giro ? 0 : 1e-3 + Math.hypot(p.x - mano.x, p.y - mano.y) * 0.4, Math.hypot(p.x - mano.x, p.y - mano.y)); palla(g, p.x, p.y, p.r); } });
      poi(G, S, 200, () => Effetti.fai('giro'));
      Effetti.fai('giro');
      await G.muovi(p, { a: 2.4 + giro * 2.4 }, 460, 'Quad.easeIn');
      p.giro = 0;
      Effetti.fai('soffio');
      const da = { x: p.x, y: p.y }, volo = { k: 0 };
      await G.muovi(volo, { k: 1, onUpdate: () => { const q = curva(da, { x: m.x, y: m.terra - 24 }, 60, volo.k); Object.assign(p, q, { r: 13 + 21 * volo.k }); } }, 260, 'Quad.easeIn');
      Effetti.fai('schianto');
      G.negativo(0xe89058, 0x10111c, 110);
      S.scossa(13);
      G.crepe(m.x, m.terra + 3, 190, { quante: 9, colori: [0x06060c, 0xe89058] });
      G.onda(m.x, m.terra, 200, [0xffffff, FERRO[1]], { dura: 520, spesso: 14 });
      G.sprizza(m.x, m.terra, { quanti: 30, colori: [...C.roccia, ...C.ruggine], forza: 320, verso: -90, apertura: 150, dura: 800, misura: 5, suolo: m.terra + 6 });
      for (const b of bersagli) b.colpito();
      await G.fermo(90);
      p.r = 0;
      bersagli.forEach((b, i) => {
        const x = b.x - b.a.fianco - 16, y = b.y + 2, dopo = i * 50;
        G.metti('davanti', 900, (g, k, ms) => { const q = Math.min(1, ms / 150), Y = y - 90 * (1 - q * q) - (ms > 150 && ms < 270 ? 8 * Math.sin((ms - 150) / 120 * Math.PI) : 0); for (let j = 1; j < 5; j++) tondo(g, tra(x, b.x - b.a.fianco * 0.6, j / 5), tra(Y, y - 4, j / 5) + 2, 2, FERRO[1]); palla(g, x, Y - 8, 10); }, dopo);
        poi(G, S, dopo + 150, () => { Effetti.fai('posa'); S.scossa(4); });
        serra(G, S, b, dopo + 40, 860);
      });
      await G.pausa(bersagli.length * 50 + 400);
    },
  },

  /* A cuore aperto: una riga di gesso da un lato all'altro della stanza, il bisturi la segue, e la stanza si apre. Dentro c'è un cuore: a ogni battito un taglio ai nemici e un filo ai compagni */
  cuoreAperto: {
    fondale(G, scena) {
      const p = scena.taglio = { k: 0, r: 0 };
      return FONDALI.muro(G, [0x24343a, 0x2e444a, 0x162226, 0xe8dcbc], (g, ms, v, y) => {
        const cy = tra(v.y, y, 0.5), w = (y - v.y) * 0.95 * p.k;
        if (w < 2) return;
        Forme.lama(g, v.x - 60, cy, v.destra + 40, cy, w, [0xfbf6e8, 0xc83a4a, 0x8a1a2a, 0x5a0f1c, 0x5a0f1c, 0x5a0f1c, 0x5a0f1c]);
        cuore(g, v.cx, cy, (y - v.y) * 0.2 * p.k * (1 + p.r * 0.3), 0xe03a3c, 0xb02838);
      }, 26, 26);
    },
    async scena({ G, S, chi, bersagli, taglio: p }) {
      const v = G.vista, y = tra(v.y, G.orizzonte, 0.5), amici = eroiIn(S), lama = { x: v.x };
      tratti(G, v.x, y, v.destra, y, { dura: 620, n: 24 });
      await G.pausa(220);
      chi.anima('attacco');
      Effetti.fai('fendente'); Effetti.fai('strappo');
      G.metti('davanti', 270, g => { const P = messi(lama.x, y, 90, -0.9); bordato(g, P([[0, 0], [0.12, -0.12], [0.6, -0.1], [0.6, 0.02]]), 0xffffff); bordato(g, P(quadro(0.6, -0.1, 1.2, 0)), FERRO[0]); });
      await G.muovi(lama, { x: v.destra }, 250, 'Quad.easeIn');
      G.negativo(0xfbf6e8, 0x5a0f1c, 80);
      await G.muovi(p, { k: 1 }, 160, 'Quad.easeOut');
      for (let i = 0; i < 2; i++) {
        Effetti.fai('posa'); Effetti.fai('fendente');
        S.scossa(5 + i * 3);
        G.muovi(p, { r: 1 }, 60).then(() => G.muovi(p, { r: 0 }, 160));
        G.onda(v.cx, y, 190, [0xffffff, 0xe03a3c], { dura: 420, spesso: 10, schiaccia: 0.7, strato: 'terra' });
        for (const b of bersagli) { sfregia(G, b, i ? 38 : -38, 150, 13); G.sprizza(b.petto.x, b.petto.y, { quanti: 9, colori: C.sangue, forza: 200, dura: 460, suolo: b.y }); }
        await G.pausa(230);
      }
      Effetti.fai('cura'); Effetti.fai('stilla');
      amici.forEach((a, i) => { filo(G, { x: v.cx, y }, a.petto, 26, { dura: 420, dopo: i * 30, tinte: C.sangue }); poi(G, S, 160 + i * 30, () => risana(G, a, [0xffffff, 0xe03a3c])); });
      await G.pausa(360);
    },
  },
  /* Scossa al petto: sullo sfondo la riga è piatta. Due punte d'ottone, una scintilla, e il salto lo fanno tutti: la riga riparte */
  scossaPetto: {
    fondale(G, scena) {
      const y = G.orizzonte, p = scena.polso = { vivo: 0 };
      return (g, ms, v) => {
        const cy = tra(v.y, y, 0.55), H = (y - v.y) * 0.4;
        riempi(g, v, 0x0c1a1c); g.fillStyle(0x16302e);
        for (let x = v.x; x < v.destra; x += 24) g.fillRect(x, v.y, 1, y - v.y);
        for (let q = v.y; q < y; q += 24) g.fillRect(v.x, q, v.l, 1);
        const alto = x => { const t = ((x - v.x - ms / 3) / 170 % 1 + 1) % 1; return p.vivo * H * (t < 0.1 ? t * 2 : t < 0.2 ? 0.2 - (t - 0.1) * 12 : t < 0.3 ? -1 + (t - 0.2) * 16 : t < 0.4 ? 0.6 - (t - 0.3) * 6 : 0); };
        for (let x = v.x; x < v.destra; x += 8) { const a = alto(x), b = alto(x + 8); for (const [c, w] of [[0x2a7050, 5], [0x8fe08a, 2]]) Forme.poli(g, [[x, cy + a - w], [x + 8, cy + b - w], [x + 8, cy + b + w], [x, cy + a + w]], c); }
        suolo(g, v, y, 0x081214, 0x8fe08a);
      };
    },
    async scena({ G, S, chi, bersagli, polso }) {
      const p = { d: 34 }, y = chi.y - 68, x = chi.x + 4;
      G.metti('davanti', 760, (g, k) => { for (const l of [-1, 1]) { const X = x + l * p.d; bordato(g, quadro(X - 3, y, X + 3, y + 26), LEGNO[1]); tondo(g, X, y, 7, 0xffd45a); Forme.disco(g, X - 2, y - 2, 2, 0xffffff); } });
      Effetti.fai('regge');
      await G.pausa(260);
      Effetti.fai('carica');
      for (let i = 0; i < 4; i++) { folgora(G, x - p.d, y, x + p.d, y, { largo: 5 + i * 2, dura: 100, scarto: 9 }); await G.muovi(p, { d: 30 - i * 5 }, 85); }
      chi.anima('attacco');
      Effetti.fai('schianto'); Effetti.fai('critico');
      G.negativo(0xfff07a, 0x0c1a1c, 100);
      S.scossa(10);
      polso.vivo = 1;
      G.bagliore(x, y, 60, C.fulmine, { dura: 320, punte: 8 });
      bersagli.forEach((b, i) => {
        const { x: X, y: Y } = b.casa;
        folgora(G, x, y, X, Y - 20, { largo: 12, dura: 260, dopo: i * 25 });
        G.onda(X, Y, 48, [0xffffff, 0xfff07a], { dura: 380, spesso: 7, dopo: i * 25 });
        if (b.vivo) G.salta(b, b.x, b.y, 24, 300);
        poi(G, S, 260 + i * 40, () => { Effetti.fai('posa'); risana(G, b); G.metti('davanti', 460, (g, k) => { const r = 11 * comparsa(k, 0.2, 0.75) * (1 + 0.2 * Math.sin(k * 20)); cuore(g, X, Y - 62, r + 2, BUIO, BUIO); cuore(g, X, Y - 62, r, 0xe03a3c, 0xff7a6a); }); });
      });
      await G.fermo(70);
      await G.pausa(bersagli.length * 40 + 420);
    },
  },
  /* Trasfusione: un'ampolla a testa, piena quanto la sua vita. Si aprono i rubinetti e il livello diventa uno solo. Poi sale per tutti */
  trasfusione: {
    fondale: G => FONDALI.muro(G, [0x24343a, 0x2e444a, 0x162226, 0xe8dcbc], null, 26, 26),
    async scena({ G, S, chi, bersagli, k: { curaParte } }) {
      const v = G.vista, fila = [...bersagli].sort((a, b) => a.casa.x - b.casa.x), n = fila.length, passo = Math.min(58, (v.l - 90) / n), cx = Math.max(v.x + 40 + passo * n / 2, Math.min(v.destra - 40 - passo * n / 2, centro(fila).x)), su = Math.max(v.y + 74, Math.min(G.orizzonte - 16, Math.min(...fila.map(b => b.casa.y)) - 104));
      const parti = fila.map((b, i) => { const u = S.partita?.vista.get(idDi(S, b)); return u ? Math.max(0, u.pv / u.pvMax) : 0.2 + i * 0.37 % 0.8; }), media = medio(parti), p = { giu: 0, tubo: 0, pari: 0, piu: 0 };
      G.metti('davanti', 1700, (g, k, ms) => {
        const via = k > 0.92 ? (1 - k) / 0.08 : 1, y = su - 150 * (1 - p.giu * via), posto = i => cx + (i - (n - 1) / 2) * passo;
        Forme.poli(g, quadro(posto(0), y + 8, posto(n - 1), y + 14), BUIO); if (p.pari) Forme.poli(g, quadro(posto(0), y + 10, posto(n - 1), y + 12), 0xe03a3c);
        fila.forEach((b, i) => {
          const x = posto(i), h = 50 * Math.min(1, tra(parti[i], media, p.pari) + curaParte * p.piu);
          if (p.tubo) cordone(g, { x, y: y + 10 }, { x: b.casa.x, y: b.casa.y - 22 }, -8, p.tubo * via, 7, p.piu ? [BUIO, 0xe03a3c, 0xff9a8a] : [BUIO, 0x9ab4b8]);
          bordato(g, quadro(x - 5, y - 62, x + 5, y - 50), LEGNO[2]); bordato(g, quadro(x - 14, y - 50, x + 14, y + 4), 0x4c686c); Forme.poli(g, quadro(x - 14, y + 4 - h, x + 14, y + 4), 0xc8303a); if (h > 3) Forme.poli(g, quadro(x - 14, y + 4 - h, x + 14, y + 7 - h + Math.sin(ms / 60 + i)), 0xff8a7a); Forme.poli(g, quadro(x - 11, y - 46, x - 8, y - 4), 0xdcf0ec);
        });
      });
      Effetti.fai('schegge');
      await G.muovi(p, { giu: 1 }, 240, 'Back.easeOut');
      await G.muovi(p, { tubo: 1 }, 220);
      chi.anima('attacco');
      await G.pausa(110);
      Effetti.fai('stilla'); Effetti.fai('bucato');
      await G.muovi(p, { pari: 1 }, 340, 'Quad.easeInOut');
      S.scossa(3);
      await G.pausa(90);
      Effetti.fai('cresce'); Effetti.fai('cura');
      for (const b of fila) risana(G, b, [0xffffff, 0xe03a3c]);
      await G.muovi(p, { piu: 1 }, 260, 'Quad.easeOut');
      await G.pausa(230);
    },
  },

  /* Mattanza: sotto al nemico sale il ceppo. Il gesso segna i tagli, tre colpi li seguono uno a uno, e il quarto lo dà la mannaia grande quanto la stanza */
  mattanza: {
    fondale: G => FONDALI.muro(G, MACELLO, (g, ms, v) => {
      const Y = v.y + 34;
      Forme.poli(g, quadro(v.x, Y, v.destra, Y + 6), BUIO);
      for (let x = v.x + 30, i = 0; x < v.destra; x += 78, i++) { const o = Math.sin(ms / 340 + i) * 7, h = 34 + i % 3 * 16; Forme.poli(g, [[x - 2, Y], [x + 2, Y], [x + 2 + o, Y + h], [x - 2 + o, Y + h]], 0x8a96b0); Forme.falce(g, x + o - 8, Y + h, 10, 14, 0, Math.PI, 6, [0xd4dcea]); }
    }, 26, 26),
    async scena({ G, S, chi, b }) {
      const { x, y } = b.casa, p = b.petto, v = G.vista, r = b.a.fianco + 18, su = { k: 0 }, s = Math.min(190, v.a * 0.5), lama = { y: v.y - 40 }, segni = [[-52, 0], [48, 6], [-8, -4]];
      G.metti('terra', 1900, g => { const h = 26 * su.k; if (h < 2) return; Forme.poli(g, quadro(x - r, y, x + r, y + h), LEGNO[0]); Forme.disco(g, x, y + h, r, LEGNO[0], 0.28); for (let i = -2; i < 3; i++) Forme.poli(g, quadro(x + i * r * 0.36 - 1, y, x + i * r * 0.36 + 2, y + h + r * 0.2), 0x301a10); Forme.disco(g, x, y, r, LEGNO[1], 0.28); Forme.anello(g, x, y, r * 0.75, 3, LEGNO[2], 0.28); Forme.anello(g, x, y, r * 0.4, 3, LEGNO[2], 0.28); });
      Effetti.fai('legno'); Effetti.fai('posa');
      S.scossa(3);
      await G.muovi(su, { k: 1 }, 150, 'Back.easeOut');
      segni.forEach(([a, dy], i) => { const c = Math.cos(a * Math.PI / 180) * 46, d = Math.sin(a * Math.PI / 180) * 46; tratti(G, p.x - c, p.y + dy - d, p.x + c, p.y + dy + d, { dura: 460 + i * 130, dopo: i * 50, n: 6 }); });
      await G.pausa(200);
      await G.corri(chi, ...accanto(chi, b, 4), 150, C.sangue, 24);
      for (const [i, [a]] of segni.entries()) {
        chi.anima('attacco');
        await G.pausa(70);
        Effetti.fai('colpoForte');
        fendi(G, chi, C.sangue, { r: 44, spesso: 20, su: i % 2 > 0 });
        sfregia(G, b, a, 170, 15 + i * 3);
        G.sprizza(p.x, y, { quanti: 9, colori: LEGNO, forza: 220, dura: 480, suolo: y + 8 });
        S.scossa(4 + i * 2);
        await G.pausa(65);
      }
      G.vai(chi, G.dentro(chi.x - 40), chi.y, 150);
      Effetti.fai('attento');
      G.metti('davanti', 700, (g, k) => { if (lama.y > v.y - 30) mannaia(g, p.x, lama.y, s * (k > 0.86 ? (1 - k) / 0.14 : 1)); });
      await G.pausa(120);
      Effetti.fai('giro');
      await G.muovi(lama, { y: y + 6 }, 130, 'Quad.easeIn');
      Effetti.fai('schianto'); Effetti.fai('critico');
      G.negativo(0xe03a3c, 0x220a10, 120);
      S.scossa(15);
      b.colpito();
      G.crepe(x, y + 6, 210, { quante: 9, colori: [0x100408, 0xd4dcea] });
      G.onda(x, y, 210, [0xffffff, 0xe03a3c], { dura: 520, spesso: 15 });
      G.sprizza(x, y, { quanti: 34, colori: [...LEGNO, ...C.sangue], forza: 380, verso: -90, apertura: 150, dura: 900, misura: 5, suolo: y + 10 });
      await G.fermo(120);
      await G.pausa(150);
    },
  },
  /* Quarti di bue: sul muro c'è la tavola del macellaio. Tre colpi lungo le righe, sulla tavola e addosso a tutti, poi i quarti si staccano */
  quartiBue: {
    fondale(G, scena) {
      const p = scena.bue = { n: 0, k: 0 }, QUARTI = [[[-1, -0.42], [-0.5, -0.5], [-0.5, 0.22], [-0.62, 0.3], [-0.64, 0.75], [-0.8, 0.75], [-0.86, 0.2], [-0.98, 0.1], [-1.06, 0.4], [-1.1, 0.38]], [[-0.5, -0.5], [0, -0.46], [0, 0.26], [-0.5, 0.22]], [[0, -0.46], [0.5, -0.56], [0.55, 0.1], [0.42, 0.26], [0.4, 0.75], [0.24, 0.75], [0.2, 0.28], [0, 0.26]], [[0.5, -0.56], [0.72, -0.62], [0.66, -0.84], [0.82, -0.68], [0.95, -0.6], [1.15, -0.3], [1.08, -0.16], [0.85, -0.16], [0.55, 0.1]]];
      return FONDALI.muro(G, MACELLO, (g, ms, v, y) => {
        const s = Math.min(v.l * 0.24, (y - v.y) * 0.5), cy = tra(v.y, y, 0.55);
        bordato(g, quadro(v.cx - s * 1.6, cy - s, v.cx + s * 1.6, cy + s * 0.92), 0xe8d8b0);
        QUARTI.forEach((q, i) => Forme.poli(g, messi(v.cx + (i - 1.5) * s * 0.17 * p.k, cy + (i % 2 ? -1 : 1) * s * 0.07 * p.k, s)(q), p.n > i || p.n > 2 ? [0xc83a34, 0x8a2430][i % 2] : 0x6e3a30));
        for (let i = p.n; i < 3; i++) for (let j = 0; j < 6; j++) Forme.poli(g, messi(v.cx + (i - 1) * s * 0.5, cy - s * 0.6 + j * s * 0.17, s)(quadro(-0.015, 0, 0.015, 0.1)), 0xe8d8b0);
      }, 26, 26);
    },
    async scena({ G, S, chi, bersagli, bue }) {
      const v = G.vista, y = G.orizzonte, s = Math.min(v.l * 0.24, (y - v.y) * 0.5), cy = tra(v.y, y, 0.55), m = centro(bersagli), lama = { x: 0, y: 0, via: 1 };
      G.corri(chi, G.dentro(Math.min(...bersagli.map(b => b.x - b.a.fianco)) - 30), m.terra, 220, C.sangue, 26);
      await G.pausa(240);
      G.metti('davanti', 780, g => { if (!lama.via) mannaia(g, lama.x + s * 0.1, lama.y, s * 0.8); });
      for (let i = 0; i < 3; i++) {
        chi.anima('attacco');
        Object.assign(lama, { x: v.cx + (i - 1) * s * 0.5, y: v.y, via: 0 });
        await G.muovi(lama, { y: cy + s * 0.3 }, 105, 'Quad.easeIn');
        bue.n = i + 1;
        Effetti.fai('colpoForte'); Effetti.fai('legno');
        S.scossa(5 + i * 2);
        G.taglio(lama.x, cy - s * 1.1, lama.x, cy + s, 12, C.neutro, { dura: 240 });
        fendi(G, chi, C.sangue, { r: 46, spesso: 20, su: i % 2 > 0 });
        for (const b of bersagli) { sfregia(G, b, [90, -30, 30][i], 130, 13); G.sprizza(b.petto.x, b.petto.y, { quanti: 6, colori: C.sangue, forza: 200, dura: 400, suolo: b.y }); }
        await G.pausa(105);
      }
      lama.via = 1;
      await G.pausa(80);
      Effetti.fai('schianto');
      G.negativo(0xe8d8b0, 0x34121a, 110);
      S.scossa(12);
      G.muovi(bue, { k: 1 }, 170, 'Back.easeOut');
      G.taglio(v.x, m.y + 8, v.destra, m.y - 8, 24, C.sangue, { dura: 440 });
      for (const b of bersagli) { b.colpito(); G.onda(b.x, b.casa.y, 90, [0xffffff, 0xe03a3c], { dura: 420, spesso: 9 }); }
      await G.fermo(90);
      await G.pausa(210);
    },
  },
  /* Frollatura: un taglio, un gancio, il sale. Poi si aspetta: dalla grata passano i giorni, e lui li segna sul muro. Uno per turno di ferita */
  frollatura: {
    fondale(G, scena) {
      const p = scena.giorni = { n: 0 };
      return FONDALI.muro(G, [0x142234, 0x1e3248, 0x0c1622, 0x9fd8ff], (g, ms, v, y) => {
        const cx = v.cx - v.l * 0.1, cy = tra(v.y, y, 0.42), R = Math.min(54, (y - v.y) * 0.3), sole = Math.floor(p.n) % 2, t = p.n % 1;
        bordato(g, quadro(cx - R * 1.3, cy - R, cx + R * 1.3, cy + R), sole ? 0xe89a5a : 0x2a3a70);
        const X = cx + (t - 0.5) * R * 1.8, Y = cy + Math.abs(t - 0.5) * R * 0.8; Forme.disco(g, X, Y, R * 0.36, sole ? 0xfff2c0 : 0xdcecf0); if (!sole) Forme.disco(g, X + R * 0.16, Y - R * 0.08, R * 0.3, 0x2a3a70);
        for (let i = -1; i < 2; i++) bordato(g, quadro(cx + i * R * 0.66 - 3, cy - R, cx + i * R * 0.66 + 3, cy + R), 0x5a6078);
        for (let i = 0; i < Math.floor(p.n); i++) Forme.lama(g, cx - R * 2 - 34 + i * 13, cy - 20, cx - R * 2 - 38 + i * 13, cy + 20, 7, [0xe4f4fa]);
      });
    },
    async scena({ G, S, chi, b, giorni, k: { turni } }) {
      const p = b.petto, v = G.vista, gancio = { k: 0 }, alto = Math.max(v.y + 60, b.y - Math.min(110, b.a.piedi[1]) + 4), s = strada([[p.x + 6, v.y - 10], [p.x + 6, alto]]);
      await G.corri(chi, ...accanto(chi, b), 170, C.sangue, 26);
      chi.anima('attacco');
      await G.pausa(110);
      Effetti.fai('fendente');
      fendi(G, chi, C.sangue, { r: 42, spesso: 18 });
      sfregia(G, b, -35, 150, 16);
      S.scossa(5);
      G.metti('davanti', 1500, (g, k) => FILI.catena(g, s, 0, Math.max(9, s.lunga * gancio.k * (k > 0.9 ? (1 - k) / 0.1 : 1))));
      await G.muovi(gancio, { k: 1 }, 190, 'Quad.easeIn');
      Effetti.fai('aggancio'); Effetti.fai('catenaccio');
      S.scossa(4);
      G.vai(chi, G.dentro(chi.x - 34), chi.y, 160);
      G.pulviscolo(b.x, b.y, { colori: [0xffffff, 0xdcecf0], quanti: 34, largo: b.a.fianco + 12, alto: 110, dura: 900, giu: true });
      const ms = Math.min(210, 640 / turni);
      for (let i = 0; i < turni; i++) { await G.muovi(giorni, { n: i + 0.99 }, ms, 'Linear'); giorni.n = i + 1; Effetti.fai('ritardo'); G.onda(b.x, b.casa.y, 54, [0x9fd8ff, 0x2a3a70], { dura: 260, spesso: 5 }); }
      Effetti.fai('schianto');
      G.negativo(0x9fd8ff, 0x0c1622, 90);
      S.scossa(8);
      sfregia(G, b, 40, 190, 22); G.sfregio(p.x, p.y, -40, 190, 22, C.sangue, { dura: 420 });
      G.onda(b.x, b.casa.y, 120, [0xffffff, 0xe03a3c], { dura: 460, spesso: 10 });
      await G.fermo(80);
      await G.pausa(120);
    },
  },

  /* Gli Arcani: una carta a testa, coperta. Zaira le gira una alla volta, e guarda caso sono tutte buone */
  arcani: {
    fondale(G) {
      const y = G.orizzonte, stelle = Array.from({ length: 46 }, () => [Math.random(), Math.random(), caso(0, 6)]);
      return (g, ms, v) => {
        const cy = tra(v.y, y, 0.6), R = Math.min(v.l * 0.36, (y - v.y) * 0.62);
        riempi(g, v, 0x121a46);
        g.fillStyle(0x9ab4f0); for (const [u, w, f] of stelle) { const m = Math.sin(ms / 300 + f) > 0.3 ? 3 : 2; g.fillRect(Math.round(v.x + u * v.l), Math.round(tra(v.y, y, w)), m, m); }
        Forme.disco(g, v.cx, cy, R, 0x1c2864); Forme.anello(g, v.cx, cy, R, 4, 0xffd45a, 1); Forme.anello(g, v.cx, cy, R * 0.7, 2, 0xe8902c, 1);
        for (let i = 0; i < 12; i++) { const a = i * giro / 12 + ms / 2600; Forme.stella(g, v.cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85, i % 3 ? 6 : 13, [0xffd45a, 0xffffff], a); }
        VOLTI.sole(g, v.cx, cy, R * 0.34); suolo(g, v, y, 0x0a1030, 0xffd45a);
      };
    },
    async scena({ G, S, chi, bersagli }) {
      const volti = ['sole', 'stella', 'ruota', 'luna', 'fiore'], n = bersagli.length, passo = Math.min(90, 420 / n);
      chi.anima('attacco');
      Effetti.fai('evoca'); Effetti.fai('soffio');
      const x = chi.x + 10, y = chi.y - 40;
      G.metti('davanti', 330, (g, k) => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32 * frena(Math.min(1, k * 2)); tarocco(g, x + Math.cos(a) * 44, y + Math.sin(a) * 44, 19 * (k > 0.8 ? (1 - k) / 0.2 : 1), 0, '', a + Math.PI / 2); } });
      await G.pausa(300);
      bersagli.forEach((b, i) => {
        pesca(G, S, chi, b, volti[i % 5], C.oro, { s: 21, dopo: i * passo, vola: 230, resta: 330 + (n - i) * passo });
        poi(G, S, i * passo + 340, () => { S.scossa(2); G.colonna(b.casa.x, b.casa.y + 2, 40, [0x2c44a0, 0xffd45a, 0xffffff], { dura: 520 }); });
      });
      await G.pausa(n * passo + 380);
      Effetti.fai('livello');
      G.negativo(0xffd45a, 0x121a46, 80);
      for (const b of bersagli) { G.onda(b.casa.x, b.casa.y, 56, [0xffffff, 0xffd45a], { dura: 440, spesso: 8 }); G.pulviscolo(b.casa.x, b.casa.y, { colori: C.oro, quanti: 12, alto: 74 }); }
      await G.pausa(260);
    },
  },
  /* La Torre: esce la carta che nessuno vuole, e la torre viene su davvero, dietro ai nemici. Un fulmine, salta la corona, e la metà di sopra gli cade addosso */
  laTorre: {
    fondale: G => FONDALI.vento(G, [0x1e1638, 0x46347a, 0x2c2150, 0x100a20, 0xb09aff]),
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, m = centro(bersagli), giu = G.orizzonte + 6, H = Math.min(220, (giu - v.y - 34) / 1.18), l = H * 0.2, x = Math.min(v.destra - l - 60, m.x + 10), p = { su: 0, a: 0, k: 0 }, meta = giu - H * 0.5;
      const da = { x: v.cx, y: tra(v.y, giu, 0.45) }, carta = { k: 0 };
      G.metti('davanti', 520, g => tarocco(g, da.x, da.y, Math.min(62, H * 0.32) * Math.min(1, carta.k * 3) * (carta.k > 0.8 ? (1 - carta.k) * 5 : 1), Math.max(0, Math.min(1, carta.k * 2.4 - 0.7)), 'torre'));
      chi.anima('attacco');
      Effetti.fai('soffio');
      await G.muovi(carta, { k: 0.8 }, 340, 'Linear');
      G.metti('terra', 1700, (g, k) => {
        const via = k > 0.88 ? (k - 0.88) / 0.12 : 0, sale = H * (1 - p.su) + via * H * 0.55;
        // La metà di sotto, con il bordo rotto, e quella di sopra che ruota sullo spigolo
        const sotto = messi(x, giu + sale, 1), sopra = messi(x - l + p.k * -30, meta + sale + p.k * H * 0.36, 1, p.a);
        bordato(g, sotto([[-l * 1.15, 0], [-l, -H * 0.5], [-l * 0.4, -H * 0.44], [0, -H * 0.53], [l * 0.5, -H * 0.45], [l, -H * 0.5], [l * 1.15, 0]]), 0x6a5a9a);
        for (const h of [0.1, 0.27]) Forme.poli(g, sotto(quadro(-l * 0.8, -H * h - 5, l * 0.1, -H * h)), 0x4a3c74);
        if (p.k < 1) {
          bordato(g, sopra([[0, 4], [0, -H * 0.38], [-l * 0.2, -H * 0.38], [-l * 0.2, -H * 0.5], [l * 0.3, -H * 0.5], [l * 0.3, -H * 0.44], [l * 0.75, -H * 0.44], [l * 0.75, -H * 0.5], [l * 1.25, -H * 0.5], [l * 1.25, -H * 0.44], [l * 1.7, -H * 0.44], [l * 1.7, -H * 0.5], [l * 2.2, -H * 0.5], [l * 2.2, -H * 0.38], [l * 2, -H * 0.38], [l * 2, 4]]), 0x6a5a9a);
          for (const u of [0.5, 1.2]) Forme.poli(g, sopra(quadro(l * u, -H * 0.28, l * (u + 0.35), -H * 0.12)), 0xffc46a);
          if (!p.a) bordato(g, sopra([[l * 0.4, -H * 0.5], [l * 0.3, -H * 0.62], [l * 0.7, -H * 0.56], [l, -H * 0.66], [l * 1.3, -H * 0.56], [l * 1.7, -H * 0.62], [l * 1.6, -H * 0.5]]), 0xffd45a);
        }
      });
      Effetti.fai('posa'); Effetti.fai('palata');
      S.scossa(6);
      G.muovi(carta, { k: 1 }, 120);
      G.polvere(x, giu, l * 2.4, C.polvere, { dura: 600 });
      await G.muovi(p, { su: 1 }, 240, 'Back.easeOut');
      await G.pausa(110);
      Effetti.fai('critico'); Effetti.fai('esplode');
      G.negativo(0xfff07a, 0x1e1638, 100);
      folgora(G, x - 50, v.y - 10, x, giu - H * 0.9, { largo: 22, dura: 320 });
      S.scossa(9);
      p.a = -0.02;
      const corona = { x, y: giu - H };
      G.metti('davanti', 700, (g, k) => { const q = curva(corona, { x: x + 90, y: giu + 10 }, 70, k), P = messi(q.x, q.y, l, k * 9); bordato(g, P([[-0.6, 0.3], [-0.7, -0.3], [-0.3, 0], [0, -0.5], [0.3, 0], [0.7, -0.3], [0.6, 0.3]]), 0xffd45a); });
      G.sprizza(x, giu - H * 0.5, { quanti: 24, colori: C.fulmine, forza: 280, dura: 600, misura: 4 });
      await G.fermo(60);
      Effetti.fai('cade');
      G.muovi(p, { k: 0.99 }, 280, 'Quad.easeIn');
      await G.muovi(p, { a: -1.5 }, 280, 'Quad.easeIn');
      p.k = 1;
      Effetti.fai('schianto');
      S.scossa(14);
      bersagli.forEach(b => { b.colpito(); G.sprizza(b.x, b.petto.y, { quanti: 16, colori: [0x6a5a9a, 0x4a3c74, 0xb09aff], forza: 300, verso: -90, apertura: 170, dura: 760, misura: 7, suolo: b.y + 3 }); G.crepe(b.x, b.y + 3, 80, { quante: 6, dura: 800, colori: [0x08050f, 0xb09aff] }); });
      G.polvere(m.x, m.terra, 120, C.polvere, { quanti: 14, misura: 1.6, dura: 640 });
      await G.fermo(90);
      await G.pausa(180);
    },
  },
  /* L'Appeso: la carta si gira, dalla trave scendono le corde, e i nemici restano a testa in giù a ripensarci. Con l'aureola, come vuole il mazzo */
  appeso: {
    fondale(G) {
      const y = G.orizzonte;
      return (g, ms, v) => {
        riempi(g, v, 0x2c1e54); Forme.raggi(g, v.cx, tra(v.y, y, 0.6), 14, ms / 3000, v.l + v.a, 0x382868);
        for (const u of [0.05, 0.95]) bordato(g, quadro(v.x + v.l * u - 9, v.y, v.x + v.l * u + 9, y), LEGNO[0]);
        bordato(g, quadro(v.x, v.y + 18, v.destra, v.y + 34), LEGNO[1]); Forme.poli(g, quadro(v.x, v.y + 18, v.destra, v.y + 22), LEGNO[2]);
        for (let i = 0; i < 12; i++) { const x = v.x + (i + 0.5) / 12 * v.l; Forme.lama(g, x, v.y + 34, x + 12 * (i % 2 ? 1 : -1), v.y + 50 + i % 3 * 5, 9, [0x3f7a4c]); }
        suolo(g, v, y, 0x180f32, 0xb09aff);
      };
    },
    async scena({ G, S, chi, bersagli }) {
      const v = G.vista, cima = v.y + 30, passo = Math.min(50, 200 / bersagli.length), p = { giu: 0, su: 0 }, capo = { casa: { x: v.cx, y: G.orizzonte - 10 }, a: { piedi: [0, 20] } };
      chi.anima('attacco');
      Effetti.fai('soffio');
      pesca(G, S, chi, capo, 'appeso', C.viola, { s: 42, vola: 180, resta: 260 });
      await G.pausa(520);
      const copie = bersagli.map(b => { const s = b.sprite, o = S.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setFlipX(s.flipX).setOrigin(s.originX, s.originY).setDepth(s.depth).setAlpha(0); G.copie.add(o); return o; });
      const su = b => Math.max(cima + 26, b.casa.y - Math.min(130, b.a.piedi[1]) - 24);
      G.metti('davanti', 1500, (g, k, ms) => bersagli.forEach((b, i) => {
        const o = copie[i], piede = tra(b.casa.y - 4, su(b), p.su), dondola = Math.sin(ms / 170 + i * 1.7) * 0.13 * p.su, y = tra(cima, piede, p.giu), x = b.casa.x + dondola * 30;
        if (y > cima + 2) { Forme.lama(g, b.casa.x - 1, cima - 30, x, y + 26 * p.su, 1, [BUIO]); for (const [c, w] of [[BUIO, 3.5], [LEGNO[2], 1.5]]) Forme.poli(g, [[b.casa.x - w, cima], [b.casa.x + w, cima], [x + w, y], [x - w, y]], c); Forme.anello(g, x, y + 2, 8, 3, LEGNO[2], 0.6); }
        if (!o.active) return;
        o.setPosition(x, y).setRotation(Math.PI * Math.min(1, p.su * 1.4) + dondola);
        const t = Math.min(130, b.a.piedi[1]) * 0.8; if (p.su > 0.95) Forme.anello(g, x - Math.sin(dondola) * t, y + t, 15, 3, 0xffd45a, 0.9);
      }));
      Effetti.fai('freccia');
      await G.muovi(p, { giu: 1 }, 170, 'Quad.easeIn');
      Effetti.fai('aggancio');
      S.scossa(4);
      bersagli.forEach((b, i) => { b.sprite.setAlpha(0); copie[i].setAlpha(1); G.polvere(b.casa.x, b.casa.y, 22, C.polvere, { quanti: 6, dura: 380 }); });
      await G.muovi(p, { su: 1 }, 260, 'Back.easeOut');
      Effetti.fai('maledici');
      await G.pausa(460);
      Effetti.fai('fendente');
      await G.muovi(p, { su: 0 }, 120, 'Quad.easeIn');
      p.giu = 0;
      Effetti.fai('schianto');
      S.scossa(7);
      bersagli.forEach((b, i) => { b.sprite.setAlpha(1); G.copie.delete(copie[i]); copie[i].destroy(); b.colpito(); G.onda(b.casa.x, b.casa.y, 70, [0xffffff, 0xb09aff], { dura: 420, spesso: 8 }); G.pulviscolo(b.casa.x, b.casa.y, { colori: C.viola, quanti: 12, alto: 60 }); });
      await G.pausa(150);
    },
  },

  /* Infermeria: quella del carcere. Ettore fascia tutti, Gualtiero alle bende ci mette il lucchetto: così non scappano prima di essere guariti */
  infermeria: {
    fondale: G => FONDALI.muro(G, [0x7a9a98, 0x90b0aa, 0x46605e, 0xfbf6e8], (g, ms, v, y) => { for (const u of [0.18, 0.5, 0.82]) grata(g, v.x + v.l * u, tra(v.y, y, 0.38), 0xd8f0f4); }, 26, 26),
    async scena({ G, S, tutti: [ettore, gualtiero], bersagli }) {
      const n = bersagli.length, passo = Math.min(70, 340 / n), p = { via: 1 };
      ettore.anima('attacco');
      Effetti.fai('giro'); Effetti.fai('bucato');
      bersagli.forEach((b, i) => {
        const dopo = i * passo, { x, y } = b.casa;
        filo(G, i ? bersagli[i - 1].petto : bocca(ettore), b.petto, 22, { dura: 260, dopo, largo: 9, tinte: [BUIO, 0xfbf6e8, 0xffffff] });
        G.metti('davanti', 1900 - dopo, (g, k, ms) => { [34, 23, 12].forEach((h, j) => { const q = Math.min(1, Math.max(0, (ms - 60 - j * 60) / 130)); if (q) cinge(g, x, y - h, tra(40, 15, frena(q)), 6 * p.via, j % 2 ? 0xe8dcc8 : 0xfbf6e8); }); }, dopo);
        poi(G, S, dopo + 250, () => { Effetti.fai('cura'); risana(G, b, [0xffffff, 0x3f9a5c]); });
      });
      await G.pausa(n * passo + 330);
      gualtiero.anima('attacco');
      Effetti.fai('soffio');
      bersagli.forEach((b, i) => {
        const dopo = i * 45, { x, y } = b.casa;
        G.metti('davanti', 640, (g, k, ms) => { const q = Math.min(1, ms / 140); lucchetto(g, x, y - 24 - 70 * (1 - q * q), 12 * p.via, ms > 190 ? 0 : 1); }, dopo);
        poi(G, S, dopo + 190, () => { Effetti.fai('catenaccio'); S.scossa(3); G.bagliore(x, y - 20, 30, C.ruggine, { dura: 240, punte: 6 }); G.onda(x, y, 46, [0xffffff, FERRO[1]], { dura: 380, spesso: 7 }); });
      });
      await G.pausa(n * 45 + 270);
      Effetti.fai('scudo');
      G.negativo(0xfbf6e8, 0x46605e, 80);
      await G.pausa(170);
      await G.muovi(p, { via: 0 }, 110);
    },
  },
  /* Carta da macello: Zaira tira una carta alta come la stanza, Ivo la taglia in due con chi c'è davanti. Dal taglio escono tutte le altre */
  cartaMacello: {
    fondale: G => FONDALI.diviso(G, [0x34121a, 0x4c1a24, 0x5e2430, 0x220a10, 0xd4dcea], [0x141c4a, 0x1c2860, 0x263478, 0x0a1030, 0xffd45a]),
    async scena({ G, S, tutti: [ivo, zaira], bersagli }) {
      const v = G.vista, m = centro(bersagli), s = Math.min(112, (m.terra - v.y) * 0.44), da = bocca(zaira), a = { x: Math.min(m.x, v.destra - s * 0.8), y: m.terra - s * 0.86 }, p = { k: 0, volta: 0, apre: 0 };
      zaira.anima('attacco');
      Effetti.fai('freccia');
      G.metti('terra', 1500, (g, k) => {
        const q = curva(da, a, 30, p.k), via = k > 0.9 ? (1 - k) / 0.1 : 1;
        if (!p.apre) return tarocco(g, q.x, q.y, tra(8, s, p.k), p.volta, 'mannaia', (1 - p.k) * 6);
        for (const l of [-1, 1]) { const P = messi(a.x + l * p.apre * 34, a.y + p.apre * 16, s * via, l * p.apre * 0.3); bordato(g, P([[0.1 * l, -1], [0.6 * l, -1], [0.6 * l, 1], [-0.1 * l, 1]]), 0xfbf0d8); Forme.poli(g, P([[0.12 * l, -0.2], [0.42 * l, -0.24], [0.44 * l, 0.12], [0.04 * l, 0.12]]), 0x8a96b0); }
      });
      await G.muovi(p, { k: 1 }, 260, 'Quad.easeOut');
      Effetti.fai('posa');
      S.scossa(4);
      await G.muovi(p, { volta: 1 }, 200);
      G.bagliore(a.x, a.y, s, C.oro, { dura: 260, punte: 8 });
      G.salta(ivo, G.dentro(a.x - 24), m.terra + 2, 100, 380);
      Effetti.fai('soffio');
      await G.pausa(250);
      ivo.anima('attacco');
      await G.pausa(130);
      Effetti.fai('schianto'); Effetti.fai('strappo');
      G.negativo(0xffd45a, 0x34121a, 110);
      S.scossa(13);
      p.apre = 0.01;
      G.taglio(a.x + 14, v.y - 10, a.x - 14, m.terra + 20, 34, C.sangue, { dura: 460 });
      G.muovi(p, { apre: 1 }, 260, 'Quad.easeOut');
      for (const b of bersagli) { sfregia(G, b, -40, 150, 16); G.onda(b.x, b.casa.y, 80, [0xffffff, 0xe03a3c], { dura: 420, spesso: 8 }); }
      const mazzo = Array.from({ length: 16 }, (_, i) => ({ x: caso(-1, 1), su: caso(40, 120), da: caso(0, 0.25), g: caso(-6, 6), v: Object.keys(VOLTI)[i % 7] }));
      G.metti('davanti', 760, (g, k) => { for (const c of mazzo) { const t = (k - c.da) / 0.75; if (t > 0 && t < 1) tarocco(g, a.x + c.x * 170 * frena(t), a.y - c.su * Math.sin(t * Math.PI) + 70 * t * t, 12, t < 0.3 ? 0 : 1, c.v, c.g * t); } });
      await G.fermo(100);
      await G.pausa(120);
      Effetti.fai('maledici');
      for (const b of bersagli) G.pulviscolo(b.casa.x, b.casa.y, { colori: C.viola, quanti: 12, alto: 60 });
      await G.pausa(200);
    },
  },
});

Object.assign(MOSSE, {
  // Il mazzo di chiavi arriva di peso, e qualche chiave si stacca
  async mazzaChiavi({ G, S, chi, b, tinte }) {
    await G.corri(chi, ...accanto(chi, b), 180, [tinte[1], tinte[0]], 50);
    await G.attacca(chi);
    Effetti.fai('catenaccio'); Effetti.fai('fendente');
    fendi(G, chi, tinte, { r: 42, spesso: 17 });
    schizzi(G, chi, b, C.acciaio);
    const p = b.petto;
    G.metti('davanti', 420, (g, k) => { for (let i = -1; i < 2; i++) { const q = curva(p, { x: p.x + chi.verso * (30 + i * 22), y: b.y }, 26 + i * 8, k); chiave(g, q.x, q.y, 15, k * 9 + i); } });
    S.scossa(3);
  },
  // Una catena sola passa alle caviglie di tutti, e su ognuno si chiude un ceppo
  async ceppi({ G, S, chi, bersagli, m }) {
    const altri = bersagli.filter(b => b !== chi).sort((a, b) => Math.hypot(a.x - chi.x, a.y - chi.y) - Math.hypot(b.x - chi.x, b.y - chi.y)), s = strada([[chi.x, chi.y - 4], ...altri.map(b => [b.x, b.casa.y - 4]), [chi.x, chi.y - 4]]), corre = 260;
    chi.anima('attacco');
    Effetti.fai('giro');
    G.metti('terra', 780, (g, k, ms) => FILI.catena(g, s, ms > 640 ? s.lunga * (ms - 640) / 140 : 0, Math.max(9, s.lunga * Math.min(1, ms / corre))));
    [...altri, chi].forEach((b, i) => { const dopo = corre * (i + 1) / (altri.length + 1); serra(G, S, b, dopo, 480); poi(G, S, dopo, () => lampo(S, b, m.luce, false, 420)); });
    await G.pausa(corre + 260);
    G.onda(chi.x, chi.y, 66, [0xffffff, 0xe89058], { dura: 340 });
  },
  // Infila la chiave, e la gira. Il nemico fa clac
  async giroChiave({ G, S, chi, b, m, tinte }) {
    const p = b.petto, v = chi.verso, q = { k: 0, a: 0 }, dritta = v > 0 ? Math.PI : 0;
    await scatta(G, chi, accanto(chi, b, 16), 180, tinte, 30);
    G.metti('davanti', 520, (g, k) => { const s = k > 0.8 ? (1 - k) / 0.2 : 1; tondo(g, p.x, p.y, 13 * s, 0xb0642e); chiave(g, p.x - v * 26 * (1 - q.k), p.y, 50 * s, dritta + q.a); });
    await G.muovi(q, { k: 1 }, 110, 'Quad.easeIn');
    Effetti.fai('parato');
    await G.pausa(40);
    await G.muovi(q, { a: v * Math.PI * 0.75 }, 130, 'Quad.easeIn');
    Effetti.fai('catenaccio');
    lampo(S, b, m.luce, true);
    S.scossa(5);
    G.bagliore(p.x, p.y, 40, tinte, { dura: 260, punte: 6 });
    G.metti('davanti', 340, (g, k) => { for (const h of [2, -12]) cinge(g, b.x, p.y + h, b.a.fianco * (1.5 - 0.5 * frena(Math.min(1, k * 3))), 5 * (k > 0.7 ? (1 - k) / 0.3 : 1), FERRO[1]); });
    schizzi(G, chi, b, C.acciaio, true);
  },
  // Un taglio sottile, e una goccia di quello che toglie va a chi sta peggio
  async bisturi({ G, S, chi, b }) {
    await scatta(G, chi, accanto(chi, b, -2), 170, C.sangue, 30);
    await G.pausa(80);
    Effetti.fai('fendente');
    G.sfregio(b.petto.x, b.petto.y, -24, 104, 7, C.neutro, { dura: 220 }); G.sfregio(b.petto.x, b.petto.y + 5, -24, 80, 5, C.sangue, { dura: 280, dopo: 60 });
    schizzi(G, chi, b, C.sangue);
    const a = piuFerito(S);
    if (a) { filo(G, b.petto, a.petto, 34, { dura: 340, tinte: C.sangue }); poi(G, S, 240, () => risana(G, a)); }
  },
  // Prima il gesso, poi la lama lungo la riga. Il taglio resta aperto, con i punti già segnati ai lati
  async incisione({ G, S, chi, b, m }) {
    const p = b.petto, d = 24;
    tratti(G, p.x - d, p.y - d, p.x + d, p.y + d, { dura: 480, n: 5 });
    await scatta(G, chi, accanto(chi, b, 2), 190, C.sangue, 30);
    await G.pausa(150);
    Effetti.fai('fendente'); Effetti.fai('stilla');
    G.taglio(p.x - d * 2, p.y - d * 2, p.x + d * 2, p.y + d * 2, 6, C.neutro, { dura: 200 });
    G.metti('davanti', 620, (g, k) => { const w = comparsa(k, 0.2, 0.7); Forme.lama(g, p.x - d, p.y - d, p.x + d, p.y + d, 22 * w, [0xfbf6e8, 0xe03a3c, 0x5a0f1c]); for (const t of [-0.5, 0, 0.5]) Forme.lama(g, p.x + d * t - 10 * w, p.y + d * t + 10 * w, p.x + d * t + 10 * w, p.y + d * t - 10 * w, 5, [BUIO, 0xfbf6e8, 0xfbf6e8]); });
    lampo(S, b, m.luce, true);
    schizzi(G, chi, b, C.sangue, true);
    S.scossa(3);
  },
  // L'ago passa di qua e di là, il filo si tira, e la ferita non c'è più
  async sutura({ G, S, chi, b, m }) {
    const { x } = b, y = b.petto.y - 16, n = 6, s = strada(Array.from({ length: n + 1 }, (_, i) => [x + (i % 2 ? 13 : -13), y + i * 6]));
    chi.anima('attacco');
    Effetti.fai('soffio');
    G.metti('davanti', 700, (g, k, ms) => {
      const q = Math.min(1, ms / 360), stretto = ms > 400 ? Math.max(0, 1 - (ms - 400) / 140) : 1;
      if (!stretto) return;
      Forme.lama(g, x, y - 8, x, y + n * 6 + 8, 13 * stretto, [0xe03a3c, 0x8a1a2a]);
      for (let i = 0; i < n * q; i++) { const P = s.dove(s.tappe[i]), Q = s.dove(Math.min(s.lunga * q, s.tappe[i + 1])), X = u => x + (u - x) * stretto; Forme.lama(g, X(P.x), P.y, X(Q.x), Q.y, 7, [BUIO, 0xffffff, 0xffffff]); }
      if (q < 1) { const P = s.dove(s.lunga * q), c = Math.cos(P.a) * 17, d = Math.sin(P.a) * 17; Forme.lama(g, P.x - c, P.y - d, P.x + c, P.y + d, 7, [BUIO, 0xc4dcf4]); }
    });
    await G.pausa(400);
    Effetti.fai('cura');
    lampo(S, b, m.luce, true, 520);
    await G.pausa(130);
    risana(G, b, [0xffffff, 0x8fe08a]);
  },
  // Dall'alto in basso, senza giri di parole
  async trancio({ G, S, chi, b, tinte }) {
    await G.corri(chi, ...accanto(chi, b), 180, [tinte[1], tinte[0]], 50);
    await G.attacca(chi);
    Effetti.fai('fendente'); Effetti.fai('legno');
    fendi(G, chi, tinte, { r: 42, spesso: 19 });
    G.taglio(b.petto.x + 6, b.petto.y - 46, b.petto.x - 6, b.y + 4, 13, C.acciaio, { dura: 240 });
    schizzi(G, chi, b, tinte);
    S.scossa(3);
  },
  // Guarda, segna il pezzo buono, e taglia solo quello
  async taglioScelto({ G, S, chi, b, tinte }) {
    const p = b.petto, r = b.a.fianco + 6, [x0, x1, y0, y1] = [p.x - r, p.x + r, p.y - r, p.y + r * 0.8];
    for (const [i, q] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].entries()) tratti(G, ...q, { dura: 420, dopo: i * 35, n: 4 });
    await G.corri(chi, ...accanto(chi, b), 210, [tinte[1], tinte[0]], 40);
    await G.attacca(chi);
    Effetti.fai('colpoForte');
    fendi(G, chi, tinte, { r: 48, spesso: 24 });
    G.metti('davanti', 230, (g, k) => mannaia(g, p.x, p.y + 14, 58 * (k > 0.6 ? (1 - k) / 0.4 : 1), 0.25));
    G.taglio(x1 + 14, y0 - 14, x0 - 14, y1 + 14, 20, C.sangue, { dura: 340 });
    schizzi(G, chi, b, tinte, true);
    S.scossa(6);
    await G.fermo(60);
  },
  // Due passate sull'acciarino, e il filo ride
  async affilare({ G, S, chi, m }) {
    const x = chi.x + chi.verso * 18, y = chi.y - 62, p = { k: -1 };
    G.metti('davanti', 760, (g, k) => { const s = 34 * comparsa(k, 0.12, 0.88); bordato(g, messi(x + 14, y + 4, s, -1.1)([[-0.7, -0.05], [0.9, -0.03], [0.9, 0.03], [-0.7, 0.05]]), 0x8a96b0); mannaia(g, x + 4 + p.k * 9, y + p.k * 12, s, -0.35); });
    await G.pausa(90);
    for (const k of [1, -1]) { Effetti.fai('schegge'); G.sprizza(x + 14, y, { quanti: 12, colori: C.fuoco, forza: 190, verso: k > 0 ? 40 : -60, apertura: 70, dura: 380 }); await G.muovi(p, { k }, 140, 'Quad.easeIn'); await G.pausa(40); }
    Effetti.fai('perfetta');
    lampo(S, chi, m.luce, true, 520);
    G.bagliore(x + 8, y - 8, 38, C.acciaio, { dura: 300 });
    G.onda(chi.x, chi.y, 50, [0xffffff, 0xe03a3c], { dura: 340 });
    await G.pausa(130);
  },
  // La carta vola di taglio, passa e lascia la riga
  async cartaTagliente(tavola) {
    const { G, chi, b, tinte } = tavola, p = b.petto;
    await MODI.tiro(tavola);
    G.sfregio(p.x, p.y, -14 * chi.verso, 112, 8, tinte, { dura: 260 });
    G.metti('davanti', 340, (g, k) => tarocco(g, p.x + chi.verso * 74 * frena(k), p.y - 18 * k + 40 * k * k, 9 * (1 - k * 0.4), k * 3 % 1, 'occhio', k * 7));
  },
  async buonaSorte({ G, S, chi, b, m }) {
    chi.anima('attacco');
    Effetti.fai('soffio');
    pesca(G, S, chi, b, 'fiore', C.oro, { s: 20 });
    await G.pausa(330);
    Effetti.fai('buff');
    lampo(S, b, m.luce, true, 520);
    G.colonna(b.x, b.casa.y + 2, 34, C.oro, { dura: 420 });
    G.pulviscolo(b.x, b.y, { colori: [0x3f9a5c, 0x8fe08a, 0xffd45a], quanti: 14, alto: 62 });
    await G.pausa(130);
  },
  // La stessa carta, girata dalla parte sbagliata: l'occhio guarda in giù
  async malaugurio({ G, S, chi, b, m }) {
    chi.anima('attacco');
    Effetti.fai('soffio');
    pesca(G, S, chi, b, 'occhio', C.viola, { s: 20, resta: 380 });
    await G.pausa(340);
    Effetti.fai('maledici');
    lampo(S, b, m.luce, true, 520);
    G.colonna(b.x, b.casa.y + 2, 38, [BUIO, 0x5a3fb0, 0xb09aff], { dura: 420 });
    G.pulviscolo(b.x, b.y, { colori: C.viola, quanti: 14, alto: 66, giu: true });
    S.scossa(3);
    await G.pausa(110);
  },
  // Nilo risponde: la corda è già attaccata, basta tirare
  async corda({ G, S, chi, b, m }) {
    const da = { x: chi.x + chi.verso * 14, y: chi.y - 24 }, s = strada([[da.x, da.y], [b.petto.x, b.petto.y]]);
    G.metti('davanti', 460, (g, k) => FILI.arpione(g, s, k > 0.8 ? s.lunga * (k - 0.8) * 4 : 0, s.lunga));
    await G.pausa(80);
    chi.anima('attacco');
    await G.pausa(110);
    Effetti.fai('aggancio');
    if (b.vivo) b.scarto = -chi.verso * 13;
    lampo(S, b, m.luce, false, 340);
    G.taglio(b.petto.x, b.petto.y, tra(b.petto.x, da.x, 0.4), tra(b.petto.y, da.y, 0.4), 9, C.acqua, { dura: 240 });
    G.polvere(b.x, b.y + 2, 24, C.polvere, { misura: 0.7, dura: 340, quanti: 5 });
    S.scossa(2);
  },
});
}
