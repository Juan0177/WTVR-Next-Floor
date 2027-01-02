// I disegni di Ribalta, la seconda città: li usa disegna-borgo.js, che li salva. Solo colori pieni, pochi e uguali tra le case, così i fogli restano leggeri.
// Tutto ciò che si salva ha "ribalta" nel nome: si scarica dopo il titolo. La fermata no, perché sta nel borgo.
module.exports = ({ Q, NERO, caso, Tela, OGGETTI }) => {
  const LASTRA = ['#5c6078', '#666a84', '#545870'], FUGA = '#434660', FERRO = '#3a3d52', FERRO_CHIARO = '#5d617c', LUME = '#ffd27a', LUME_VIVO = '#fff0b8', SPENTA = '#23263c', OTTONE = '#c99a48', LEGNO = '#6e4c34', LEGNO_CHIARO = '#a4774a';
  const MURI = [['#54485c', '#3c3346', '#75667c', '#2c2636'], ['#48566c', '#333e52', '#667690', '#262e40'], ['#64484a', '#483236', '#86645e', '#33252a']];   // muro, ombra, cornice, tetto

  const TERRENI = {
    q: (t, x, y, uguale) => {
      t.rett(x, y, Q, Q, FUGA);
      for (const [a, b, l, h] of [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 7], [6, 8, 10, 7]]) { const c = LASTRA[caso(3)]; t.rett(x + a, y + b, l, h, c); }
      if (!caso(7)) t.rett(x + 3, y + 10, 6, 2, '#7a84a4');   // una pozza: è appena piovuto
      if (!uguale(0, -1)) t.rett(x, y, Q, 3, '#33364c');
    },
    N: (t, x, y) => { t.rett(x, y, Q, Q, '#1c1e30'); if (!caso(5)) t.rett(x + 2, y + 6, 12, 1, '#262940'); if (!caso(9)) t.rett(x + 5, y + 9, 3, 3, '#3a3d5c'); },
    H: (t, x, y) => { const p = (x / Q + y / Q) % 2; t.rett(x, y, Q, Q, p ? '#4a4660' : '#8a86a0'); t.rett(x, y, Q, 1, p ? '#565270' : '#9a96b0'); if (!caso(4)) t.rett(x + 3, y + 5, 5, 1, p ? '#5c5876' : '#a8a4bc'); },
    F: (t, x, y) => { t.rett(x, y, Q, Q, '#5a5866'); t.rett(x, y, Q, 1, '#42404e'); t.rett(x, y, 1, Q, '#42404e'); for (const [a, b] of [[3, 3], [12, 3], [3, 12], [12, 12]]) t.rett(x + a, y + b, 2, 2, '#787688'); if (!caso(5)) t.rett(x + 5, y + 7, 6, 2, '#4c4a58'); },
  };

  // --- Le case -------------------------------------------------------------
  const finestra = (q, x, y, accesa, l = 8, h = 11) => { q.rett(x - 1, y - 1, l + 2, h + 2, NERO); q.rett(x, y, l, h, accesa ? LUME : SPENTA); if (accesa) q.rett(x, y, l, 2, LUME_VIVO); q.rett(x + Math.floor(l / 2), y, 1, h, NERO); q.rett(x, y + Math.floor(h / 2), l, 1, NERO); };
  // Una facciata: muro, cornici, finestre a file e tetto spiovente. terra: quanto resta libero in basso per vetrine e porte
  function facciata(q, x, y, l, alto, [muro, ombra, cornice, tetto], { terra = 26, tettoAlto = 20, passo = 15, accese = 3 } = {}) {
    const L = l * Q, cima = y - alto;
    q.poligono([[x, cima], [x + 6, cima - tettoAlto], [x + L - 7, cima - tettoAlto], [x + L - 1, cima]], tetto);
    q.rett(x + 6, cima - tettoAlto, L - 12, 2, cornice);
    q.rett(x, cima, L, alto, muro);
    q.rett(x + L - 4, cima, 4, alto, ombra);
    q.rett(x, cima, L, 3, cornice);
    for (let b = cima + 9; b + 14 < y - terra; b += 20) {
      q.rett(x, b + 14, L, 1, ombra);
      const quante = Math.floor((L - 8) / passo), da = x + Math.floor((L - quante * passo) / 2) + 3;
      for (let i = 0; i < quante; i++) finestra(q, da + i * passo, b, caso(5) < accese);
    }
    for (let i = 0; i < Math.floor(L / 34); i++) finestra(q, x + 15 + i * 34, cima - tettoAlto + 7, caso(3) < 1, 6, 8);   // gli abbaini
    q.rett(x, y - terra, L, 2, cornice);
  }
  const porta = (q, x, y, l = 14, h = 21, c = LEGNO) => { q.rett(x - 2, y - h - 2, l + 4, h + 2, OTTONE); q.rett(x, y - h, l, h, c); q.rett(x + Math.floor(l / 2), y - h, 1, h, NERO); q.rett(x + 2, y - h + 3, l - 4, 6, LUME); q.rett(x + Math.floor(l / 2), y - h + 3, 1, 6, NERO); };
  const camino = (q, x, y) => { q.rett(x, y, 8, 12, '#3c3346'); q.rett(x - 1, y - 2, 10, 3, '#75667c'); };
  const insegna = (q, x, y, l, c, righe = 2) => { q.rett(x, y, l, 9, NERO); q.rett(x + 1, y + 1, l - 2, 7, c); for (let i = 4; i < l - 6; i += 6) q.rett(x + i, y + 3, 4, righe, LUME_VIVO); };
  // La roba in vetrina: cappelli, stivali, ombrelli, un vestito
  const roba = {
    ombrello(q, x, y) { q.rett(x + 3, y - 10, 1, 9, LEGNO_CHIARO); q.poligono([[x, y - 8], [x + 3, y - 13], [x + 7, y - 8]], '#b9482f'); },
    stivali(q, x, y) { for (const a of [0, 5]) { q.rett(x + a, y - 8, 3, 7, '#7a5638'); q.rett(x + a, y - 2, 5, 2, '#5a3f2e'); } },
    cappello(q, x, y) { q.rett(x + 2, y - 8, 6, 4, '#3a3d52'); q.rett(x, y - 4, 10, 2, '#3a3d52'); q.rett(x + 2, y - 5, 6, 1, '#b9482f'); q.rett(x + 4, y - 2, 2, 2, OTTONE); },
    vestito(q, x, y) { q.rett(x + 3, y - 15, 3, 3, '#d8b484'); q.poligono([[x + 2, y - 12], [x + 7, y - 12], [x + 9, y - 2], [x, y - 2]], '#7a4f9a'); },
  };
  const vetrina = (q, x, y, l, cose) => { q.rett(x - 1, y - 22, l + 2, 22, NERO); q.rett(x, y - 21, l, 19, '#e0a850'); q.rett(x, y - 21, l, 3, LUME_VIVO); q.rett(x, y - 2, l, 2, LEGNO); cose.forEach((c, i) => roba[c](q, x + 4 + i * Math.floor((l - 4) / cose.length), y - 2)); };

  const nuovi = {
    palazzo(t, x, y, l, a, { piani = 5, tinta = 0 }) {
      t.pezzo(NERO, q => { camino(q, x + 8, y - piani * 20 - 34); facciata(q, x, y, l, piani * 20 + 6, MURI[tinta]); porta(q, x + Math.floor(l * Q / 2) - 6, y, 12, 19, '#4a3a44'); for (const s of [6, l * Q - 15]) finestra(q, x + s, y - 20, !caso(3), 9, 12); });
    },
    magazzini(t, x, y, l) {
      const L = l * Q;
      t.pezzo(NERO, q => {
        facciata(q, x, y, l, 104, ['#6c4a5a', '#4c3344', OTTONE, '#322636'], { terra: 40, accese: 4, tettoAlto: 16 });
        insegna(q, x + 22, y - 39, L - 44, '#8e2c34', 3);
        vetrina(q, x + 6, y, 24, ['ombrello', 'cappello']); vetrina(q, x + 36, y, 24, ['vestito', 'vestito']);
        vetrina(q, x + 100, y, 24, ['stivali', 'stivali']); vetrina(q, x + 130, y, 24, ['cappello', 'ombrello']);
        porta(q, x + 65, y, 28, 24, '#5c2a34');
        for (let i = 0; i < 10; i++) q.rett(x + 62 + i * 4, y - 31, 4, 6, i % 2 ? '#d8d0bc' : '#8e2c34');   // la tenda a righe
      });
      t.pezzo(NERO, q => { q.ellisse(x + L / 2 - 0.5, y - 114, 9, 9, '#e8dcc0'); q.rett(x + L / 2 - 1, y - 120, 1, 6, NERO); q.rett(x + L / 2 - 1, y - 114, 5, 1, NERO); });   // l'orologio, fermo alle tre
    },
    accademia(t, x, y, l) {
      const L = l * Q;
      t.pezzo(NERO, q => {
        facciata(q, x, y, l, 84, ['#5c6474', '#434a5a', '#98a0b0', '#2c3444'], { terra: 62, tettoAlto: 0, accese: 5 });
        q.poligono([[x - 2, y - 84], [x + L / 2, y - 112], [x + L + 1, y - 84]], '#98a0b0'); q.poligono([[x + 8, y - 86], [x + L / 2, y - 107], [x + L - 9, y - 86]], '#434a5a');
        q.ellisse(x + L / 2 - 0.5, y - 93, 6, 6, '#8fe0c8'); q.rett(x + L / 2 - 1, y - 97, 2, 9, '#434a5a');   // l'albero nel tondo
        for (const s of [6, 24, 42, L - 50, L - 32, L - 14]) { q.rett(x + s, y - 60, 8, 54, '#a8b0c0'); q.rett(x + s, y - 60, 2, 54, '#ccd4e0'); q.rett(x + s - 2, y - 62, 12, 4, '#ccd4e0'); q.rett(x + s - 2, y - 7, 12, 4, '#98a0b0'); }
        porta(q, x + L / 2 - 1, y - 2, 18, 30, '#2c4a4a');
        q.rett(x, y - 3, L, 3, '#98a0b0');
      });
    },
    sedeRibalta(t, x, y, l) {
      t.pezzo(NERO, q => {
        camino(q, x + 100, y - 118);
        facciata(q, x, y, l, 88, ['#4a5a5c', '#344244', '#8a9a94', '#243032'], { terra: 40, accese: 2, tettoAlto: 18 });
        porta(q, x + 65, y, 14, 24, '#2f6a72');
        for (const s of [12, 34, 94]) finestra(q, x + s, y - 24, s !== 34, 14, 15);
        insegna(q, x + 48, y - 40, 48, '#2f6a72');
      });
      // Lo stivale appeso, e accanto un gancio libero
      t.pezzo(NERO, q => { q.rett(x + 84, y - 31, 9, 2, FERRO_CHIARO); q.rett(x + 88, y - 29, 1, 4, FERRO_CHIARO); q.rett(x + 86, y - 25, 4, 8, '#7a5638'); q.rett(x + 86, y - 18, 7, 3, '#5a3f2e'); });
    },
    officina(t, x, y, l) {
      const L = l * Q;
      t.pezzo(NERO, q => {
        q.rett(x + 96, y - 122, 14, 60, '#5a3f3c'); q.rett(x + 94, y - 124, 18, 5, '#7a5650');
        for (let i = 0; i < 4; i++) q.poligono([[x + i * 32, y - 72], [x + i * 32, y - 90], [x + 31 + i * 32, y - 72]], '#3a3444');   // il tetto a denti di sega
        for (let i = 0; i < 4; i++) q.rett(x + 1 + i * 32, y - 86, 3, 12, LUME);
        q.rett(x, y - 72, L, 72, '#64484a'); q.rett(x + L - 4, y - 72, 4, 72, '#483236'); q.rett(x, y - 72, L, 3, '#86645e');
        for (let b = 0; b < 8; b++) for (let i = 0; i < 9; i++) if (caso(3)) q.rett(x + 3 + i * 14 + (b % 2) * 6, y - 64 + b * 8, 5, 1, '#75565a');
        for (const s of [10, 34, 92]) { q.rett(x + s - 1, y - 54, 18, 22, NERO); q.rett(x + s, y - 53, 16, 20, '#e8883c'); q.rett(x + s, y - 53, 16, 4, LUME); for (const g of [5, 10]) q.rett(x + s + g, y - 53, 1, 20, NERO); q.rett(x + s, y - 44, 16, 1, NERO); }
        q.rett(x + 56, y - 30, 32, 30, NERO); q.rett(x + 58, y - 28, 28, 28, '#8a3a24'); q.rett(x + 58, y - 28, 28, 5, '#e8883c');
        porta(q, x + 65, y, 14, 21, '#4a3a34');
        insegna(q, x + 12, y - 24, 36, '#3a3444');
      });
    },
    palestra(t, x, y, l) {
      t.pezzo(NERO, q => {
        facciata(q, x, y, l, 66, ['#5c5248', '#433a34', '#8a7c68', '#302a2c'], { terra: 34, accese: 2, tettoAlto: 12 });
        porta(q, x + 65, y, 14, 22, '#5a3a2e');
        for (const s of [14, 38, 96, 120]) finestra(q, x + s, y - 22, s > 30 && s < 110, 12, 12);
        insegna(q, x + 46, y - 36, 52, '#5a4a3a');
      });
      t.pezzo(NERO, q => { q.rett(x + 100, y - 34, 12, 2, FERRO_CHIARO); for (const a of [98, 110]) q.rett(x + a, y - 37, 3, 8, '#8a8fa8'); });
    },
    stazione(t, x, y, l) {
      const L = l * Q;
      t.pezzo(NERO, q => {
        facciata(q, x, y, l, 62, ['#48566c', '#333e52', '#8a98b0', '#262e40'], { terra: 40, accese: 5, tettoAlto: 14 });
        for (const s of [6, 34, 62]) { q.rett(x + s - 1, y - 31, 24, 31, NERO); q.rett(x + s, y - 30, 22, 30, '#e0a850'); q.rett(x + s, y - 30, 22, 4, LUME_VIVO); q.rett(x + s + 11, y - 30, 1, 30, NERO); q.rett(x + s, y - 12, 22, 1, NERO); }
        q.rett(x + 104, y - 28, 46, 28, NERO); q.rett(x + 106, y - 26, 42, 16, LUME); for (let i = 0; i < 7; i++) q.rett(x + 109 + i * 6, y - 26, 1, 16, FERRO); q.rett(x + 104, y - 10, 46, 10, LEGNO); q.rett(x + 104, y - 10, 46, 2, LEGNO_CHIARO);
        insegna(q, x + 20, y - 42, 76, '#2c4a84');
      });
      t.pezzo(NERO, q => { q.rett(x + L - 26, y - 86, 16, 26, '#48566c'); q.poligono([[x + L - 28, y - 86], [x + L - 18, y - 98], [x + L - 9, y - 86]], '#262e40'); q.ellisse(x + L - 18.5, y - 76, 6, 6, '#fbf4e4'); q.rett(x + L - 19, y - 80, 1, 4, NERO); q.rett(x + L - 19, y - 76, 4, 1, NERO); });
    },
    lampioneAlto(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 38, 2, 37, FERRO); q.rett(x + 5, y - 3, 6, 3, FERRO); q.rett(x + 6, y - 14, 4, 2, FERRO_CHIARO); q.rett(x + 4, y - 46, 8, 9, LUME); q.rett(x + 3, y - 48, 10, 2, FERRO); q.rett(x + 6, y - 50, 4, 2, FERRO); q.rett(x + 4, y - 37, 8, 1, FERRO); }); t.rett(x + 6, y - 44, 4, 5, LUME_VIVO); },
    leggio(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 6, y - 10, 4, 9, LEGNO); q.rett(x + 3, y - 2, 10, 2, LEGNO); q.poligono([[x, y - 12], [x + 2, y - 18], [x + 13, y - 18], [x + 15, y - 12]], '#f0e6cc'); q.rett(x, y - 12, 16, 2, LEGNO_CHIARO); }); t.rett(x + 7, y - 18, 1, 6, '#a89c84'); for (const a of [3, 9]) for (const b of [16, 14]) t.rett(x + a, y - b, 3, 1, a > 5 && b === 14 ? '#b9482f' : '#6a5a5a'); },
    tubo(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 6, y - 17, 4, 17, OTTONE); q.rett(x + 5, y - 3, 6, 3, '#94701c'); q.rett(x + 6, y - 19, 7, 4, OTTONE); q.ellisse(x + 12.5, y - 17.5, 3, 4, '#ffd27a'); }); t.ellisse(x + 13, y - 17.5, 1.5, 2.5, NERO); },
    ombrelli(t, x, y, l) {
      const L = l * Q, C = ['#b9482f', '#2f6f9f', '#4f8a58', '#7a4f9a', '#3a3d52', '#d19a35'];
      t.pezzo(NERO, q => { for (let i = 0; i * 7 < L - 8; i++) { q.rett(x + 5 + i * 7, y - 22, 1, 8, LEGNO_CHIARO); q.rett(x + 4 + i * 7, y - 23, 2, 2, LEGNO_CHIARO); q.poligono([[x + 3 + i * 7, y - 17], [x + 8 + i * 7, y - 17], [x + 6 + i * 7, y - 6], [x + 5 + i * 7, y - 6]], C[i % 6]); } });
      t.pezzo(NERO, q => { q.rett(x + 1, y - 10, L - 2, 9, LEGNO_CHIARO); q.rett(x + 1, y - 10, L - 2, 2, '#c98f62'); q.rett(x + 1, y - 4, L - 2, 1, LEGNO); });
    },
    stivali(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x + 1, y - 6, L - 2, 5, LEGNO_CHIARO); for (let i = 0; i * 12 < L - 10; i++) for (const a of [0, 5]) { q.rett(x + 3 + i * 12 + a, y - 16, 3, 9, i % 2 ? '#5a3f2e' : '#3a3d52'); q.rett(x + 3 + i * 12 + a, y - 8, 4, 2, NERO); } }); },
    corriera(t, x, y, l) {
      const L = l * Q;
      t.pezzo(NERO, q => {
        q.rett(x, y - 34, L, 27, '#2f6a72'); q.rett(x, y - 34, L, 3, '#8fb8b4'); q.rett(x + 3, y - 38, L - 20, 4, '#1f4a52'); q.rett(x, y - 14, L, 3, OTTONE); q.rett(x, y - 11, L, 4, '#1f4a52');
        for (let i = 0; i < 5; i++) { q.rett(x + 6 + i * 16, y - 29, 12, 12, NERO); q.rett(x + 7 + i * 16, y - 28, 10, 10, i === 3 ? SPENTA : LUME); }
        q.rett(x + L - 24, y - 30, 11, 22, NERO); q.rett(x + L - 23, y - 29, 9, 20, '#1f4a52'); q.rett(x + L - 22, y - 28, 7, 8, LUME);
        q.rett(x + L - 10, y - 29, 8, 12, NERO); q.rett(x + L - 9, y - 28, 7, 10, LUME); q.rett(x + L - 1, y - 14, 3, 4, LUME_VIVO);
        for (const [a, c] of [[8, '#7a5638'], [22, '#8e2c34'], [38, '#a4774a'], [56, '#3a3d52']]) { q.rett(x + a, y - 44 - a % 3, 12, 6 + a % 3, c); q.rett(x + a + 5, y - 46 - a % 3, 3, 2, OTTONE); }   // i bagagli sul tetto: nessuno li reclama
        for (const a of [12, 30, L - 42, L - 20]) { q.ellisse(x + a, y - 5, 5, 5, '#2a2c3c'); q.ellisse(x + a, y - 5, 2, 2, '#8a8fa8'); }
      });
    },
    panchinaFerro(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { for (const a of [3, L - 5]) q.rett(x + a, y - 12, 2, 11, FERRO_CHIARO); q.rett(x + 1, y - 14, L - 2, 3, FERRO_CHIARO); q.rett(x + 1, y - 8, L - 2, 3, '#7a7f9c'); }); },
    valigie(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 2, y - 10, 15, 9, '#7a5638'); q.rett(x + 8, y - 12, 4, 2, OTTONE); }); t.pezzo(NERO, q => { q.rett(x + 19, y - 15, 11, 14, '#8e2c34'); q.rett(x + 22, y - 17, 5, 2, OTTONE); q.rett(x + 19, y - 9, 11, 1, OTTONE); }); t.pezzo(NERO, q => { q.rett(x + 4, y - 17, 11, 7, '#3f6a5c'); q.rett(x + 8, y - 19, 3, 2, OTTONE); }); },
    // --- Dentro
    lavagna(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x + 1, y - 34, L - 2, 24, LEGNO); q.rett(x + 3, y - 32, L - 6, 20, '#2c4a44'); for (const a of [4, L - 7]) q.rett(x + a, y - 10, 3, 9, LEGNO); }); for (const [a, b, s] of [[6, 28, 12], [6, 24, 8], [6, 20, 15], [22, 24, 4]]) t.rett(x + a, y - b, s, 1, '#c8d4cc'); },
    campana(t, x, y, l) {
      const L = l * Q, c = x + L / 2;
      t.pezzo(NERO, q => { q.rett(x + 4, y - 10, L - 8, 9, LEGNO); q.rett(x + 2, y - 12, L - 4, 3, OTTONE); });
      t.pezzo('#9fd8e8', q => { q.ellisse(c - 0.5, y - 36, 18, 18, '#28384c'); q.rett(c - 18, y - 36, 36, 23, '#28384c'); });
      t.pezzo(NERO, q => { q.rett(c - 2, y - 30, 4, 17, LEGNO_CHIARO); q.linea(c, y - 28, c - 9, y - 37, LEGNO_CHIARO, 2); q.linea(c, y - 26, c + 9, y - 34, LEGNO_CHIARO, 2); q.ellisse(c - 9, y - 40, 5, 4, '#7a5fc0'); q.ellisse(c + 9, y - 38, 5, 4, '#7a5fc0'); q.ellisse(c, y - 43, 6, 5, '#9a7be0'); });
      for (const [a, b] of [[-9, 41], [8, 39], [0, 45], [3, 41]]) t.rett(c + a, y - b, 2, 2, '#fff0ff');
      t.rett(c - 14, y - 44, 2, 12, '#9fd8e8'); t.rett(c - 2, y - 57, 4, 3, OTTONE);
    },
    banchi(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x + 1, y - 13, L - 2, 5, LEGNO_CHIARO); for (const a of [3, L - 6]) q.rett(x + a, y - 8, 3, 7, LEGNO); }); t.rett(x + 8, y - 12, 7, 3, '#f0e6cc'); t.rett(x + 30, y - 12, 7, 3, '#f0e6cc'); },
    fornace(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { q.rett(x + 14, y - 62, 20, 30, '#4c3a3e'); q.rett(x, y - 36, L, 35, '#6b5256'); q.rett(x, y - 36, L, 4, '#8a6c6e'); q.rett(x + 10, y - 24, L - 20, 22, NERO); q.rett(x + 12, y - 20, L - 24, 18, '#d85a24'); q.rett(x + 15, y - 12, L - 30, 10, '#ff9a3c'); q.rett(x + 19, y - 7, L - 38, 5, '#ffe08a'); }); },
    incudine(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 9, y - 7, 14, 6, LEGNO); q.rett(x + 12, y - 11, 8, 4, FERRO_CHIARO); q.rett(x + 5, y - 17, 22, 6, '#8a8fa8'); q.rett(x + 2, y - 16, 4, 3, '#8a8fa8'); q.rett(x + 5, y - 17, 22, 1, '#c8cedc'); }); t.rett(x + 12, y - 19, 9, 2, '#ff9a3c'); },
    rotaie(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { for (const b of [4, 8, 12]) { q.rett(x + 1 + b / 2, y - b, L - 2 - b, 3, '#7a7f9c'); q.rett(x + 1 + b / 2, y - b, L - 2 - b, 1, '#b9bed2'); } }); },
    bilanciere(t, x, y, l) { const L = l * Q; t.pezzo(NERO, q => { for (const a of [14, L - 17]) q.rett(x + a, y - 18, 3, 17, FERRO_CHIARO); q.rett(x + 2, y - 20, L - 4, 2, '#b9bed2'); for (const a of [3, 7, L - 10, L - 6]) q.rett(x + a, y - 27, 3, 16, FERRO); }); },
    sacco(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 7, y - 44, 2, 12, '#8a8fa8'); q.rett(x + 3, y - 32, 10, 24, '#8a3a34'); q.rett(x + 3, y - 22, 10, 2, '#5a2428'); q.rett(x + 3, y - 32, 2, 24, '#b05a4c'); }); },
    palo(t, x, y) { t.pezzo(NERO, q => { q.rett(x + 6, y - 22, 4, 21, '#b9482f'); q.rett(x + 5, y - 24, 6, 3, OTTONE); q.rett(x + 4, y - 2, 8, 2, FERRO); }); },
    // Sei ganci con le mantelle dei suoi, e uno vuoto: sul muro è rimasta la sagoma di chi ci appendeva la sua. Quattro gambe
    sagoma(t, x, y, l) {
      const L = l * Q;
      t.rett(x + 2, y - 36, L - 4, 3, LEGNO);
      ['#8e2c26', '#2f6f9f', '#4f8a3a', '#d8b02c', '#7a5a8a'].forEach((c, i) => t.pezzo(NERO, q => { q.rett(x + 3 + i * 5, y - 33, 4, 12 - i % 2 * 2, c); q.rett(x + 4 + i * 5, y - 35, 1, 2, OTTONE); }));
      const X = x + 30;
      t.rett(X + 6, y - 35, 2, 3, OTTONE);
      for (const [a, b, s, h] of [[4, 31, 4, 4], [3, 27, 6, 6], [3, 22, 13, 6], [3, 16, 2, 7], [6, 16, 2, 7], [11, 16, 2, 7], [14, 16, 2, 7], [15, 21, 2, 4]]) t.rett(X + a, y - b, s, h, '#a48c6c');
    },
  };
  Object.assign(nuovi, { panchina: OGGETTI.panchina });

  // --- Ciò che cambia: il buco e poi le macerie, il montacarichi, la fermata nel borgo ---
  function balaustra(t, aperta, rotta) {
    const L = t.l, A = t.a, palo = (x, y) => t.pezzo(NERO, q => { q.rett(x, y - 14, 4, 13, '#8a8fa8'); q.rett(x, y - 14, 1, 13, '#b9bed2'); q.ellisse(x + 1.5, y - 16, 2, 2, OTTONE); });
    const tratto = (x0, x1, y, rotto = false) => { for (let x = x0; x <= x1; x += 12) if (!rotto || x % 5) palo(x, y); if (!rotto) t.pezzo(NERO, q => { q.rett(x0, y - 12, x1 - x0 + 4, 2, '#b9bed2'); q.rett(x0, y - 6, x1 - x0 + 4, 1, FERRO_CHIARO); }); };
    return { tratto, palo, L, A };
  }
  function buco() {
    const t = new Tela(160, 108), { tratto } = balaustra(t), y = 107;
    // Le pareti del pozzo scendono a gradoni, sempre più scure
    [['#4a4660', 0], ['#3a3750', 8], ['#2a283e', 16], ['#1c1b2c', 24], ['#100f1a', 32]].forEach(([c, r]) => t.rett(8 + r, 22 + r * 0.7, 144 - r * 2, 78 - r * 1.1, c));
    for (let i = 0; i < 26; i++) t.rett(12 + caso(130), 26 + caso(14), 5, 1, '#5c5876');
    for (const [a, b] of [[20, 40], [136, 52], [26, 66], [130, 34]]) { t.rett(a, b, 3, 4, LUME); t.rett(a - 1, b - 1, 5, 1, NERO); }   // lumi giù per la parete
    tratto(4, 148, 24);
    for (const x of [4, 152]) for (let b = 36; b <= y - 12; b += 14) t.pezzo(NERO, q => { q.rett(x, b - 12, 4, 13, '#8a8fa8'); q.rett(x, b - 12, 1, 13, '#b9bed2'); });
    for (const x of [5, 153]) t.rett(x, 16, 2, y - 18, '#b9bed2');
    // Le scale: larghe due caselle, ogni gradino più stretto e più buio
    ['#9a96b0', '#8a86a0', '#77738e', '#646078', '#524e66', '#403d54', '#302e44', '#222134'].forEach((c, i) => { const m = i * 2; t.rett(64 + m, y - 6 - i * 6, 32 - m * 2, 6, c); t.rett(64 + m, y - 6 - i * 6, 32 - m * 2, 1, i < 4 ? '#c0bcd0' : '#5c5876'); });
    tratto(4, 52, y); tratto(100, 148, y);
    for (const x of [58, 98]) t.pezzo(NERO, q => { q.rett(x, y - 22, 4, 21, FERRO); q.rett(x - 1, y - 30, 6, 8, LUME); q.rett(x - 2, y - 32, 8, 2, FERRO); });
    return t;
  }
  function macerie() {
    const t = new Tela(160, 108), { tratto } = balaustra(t), y = 107, M = ['#6c6884', '#5a566e', '#7c7894', '#4a465c', '#86646a'];
    t.rett(8, 24, 144, 78, '#2a283e');
    for (let r = 0; r < 7; r++) for (let i = 0; i < 11; i++) {
      const x = 8 + i * 13 + caso(6) - (r % 2) * 5, b = 36 + r * 10 + caso(4), l = 9 + caso(8), h = 6 + caso(6), c = M[caso(5)];
      if (x > 6 && x + l < 154) t.pezzo('#1c1b2c', q => { q.poligono([[x, b], [x + 3, b - h], [x + l - 2, b - h + 2], [x + l, b]], c); q.rett(x + 3, b - h, Math.max(1, l - 6), 1, '#a29eb8'); });
    }
    for (const [x0, y0, x1, y1] of [[24, 88, 58, 52], [118, 92, 96, 46], [70, 40, 112, 58]]) t.pezzo(NERO, q => { q.linea(x0, y0, x1, y1, LEGNO, 4); q.linea(x0, y0 - 1, x1, y1 - 1, LEGNO_CHIARO, 1); });   // i puntelli
    // In mezzo ai sassi, una luce accesa
    t.rett(58, 66, 12, 7, '#100f1a'); t.rett(60, 67, 8, 5, '#e8883c'); t.rett(62, 68, 4, 3, LUME_VIVO);
    for (const [a, b] of [[54, 69], [72, 65], [64, 62], [67, 76]]) t.rett(a, b, 2, 1, '#e8883c');
    tratto(4, 52, 24); tratto(112, 148, 24);
    for (const x of [4, 152]) for (let b = 36; b <= y - 12; b += 14) if (b !== 64) t.pezzo(NERO, q => { q.rett(x, b - 12, 4, 13, '#8a8fa8'); q.rett(x, b - 12, 1, 13, '#b9bed2'); });
    // Davanti la balaustra è caduta: al suo posto, assi inchiodate e una corda
    tratto(4, 28, y); tratto(124, 148, y);
    t.pezzo(NERO, q => { for (const b of [6, 14]) q.rett(34, y - b - 3, 90, 4, b > 10 ? LEGNO_CHIARO : '#8a6040'); for (const x of [40, 78, 114]) q.rett(x, y - 20, 4, 20, LEGNO); });
    for (const x of [41, 79, 115]) for (const b of [15, 7]) t.punto(x + 1, y - b, '#d8dee8');
    return t;
  }
  function montacarichi() {
    const t = new Tela(36, 52), y = 51;
    t.pezzo(NERO, q => { q.rett(3, y - 48, 3, 48, FERRO_CHIARO); q.rett(30, y - 48, 3, 48, FERRO_CHIARO); q.rett(2, y - 50, 32, 4, '#8a8fa8'); q.ellisse(17.5, y - 45, 4, 4, OTTONE); q.rett(17, y - 41, 1, 16, '#b9bed2'); });
    t.pezzo(NERO, q => { q.rett(8, y - 25, 20, 24, '#2a283e'); q.rett(8, y - 25, 20, 3, LEGNO_CHIARO); q.rett(8, y - 4, 20, 3, LEGNO_CHIARO); for (const x of [8, 26]) q.rett(x, y - 25, 2, 24, LEGNO_CHIARO); });
    t.rett(16, y - 20, 4, 5, LUME); t.rett(17, y - 19, 2, 3, LUME_VIVO);
    return t;
  }
  function fermata() {
    const t = new Tela(18, 40), y = 39;
    t.pezzo(NERO, q => { q.rett(8, y - 30, 2, 30, FERRO); q.rett(5, y - 2, 8, 2, FERRO); q.ellisse(8.5, y - 31, 6, 6, '#2f6a72'); q.rett(3, y - 22, 12, 7, '#f0e6cc'); });
    t.rett(5, y - 33, 7, 4, '#f0e6cc'); t.rett(6, y - 29, 2, 1, '#f0e6cc'); t.rett(10, y - 29, 1, 1, '#f0e6cc'); for (const b of [20, 18]) t.rett(5, y - b, 8, 1, '#6a5a5a');
    return t;
  }
  // Per la strada (viaggio.js) e per la scelta dell'area (ribalta.js)
  function skyline() {   // la striscia della città in fondo alla strada: si ripete
    const t = new Tela(160, 74), base = 74;
    [[0, 30, 40], [28, 24, 58], [50, 34, 34], [82, 20, 66], [100, 32, 46], [130, 30, 54]].forEach(([x, l, h], i) => {
      t.rett(x, base - h, l, h, i % 2 ? '#1c2036' : '#171a2c'); t.poligono([[x, base - h], [x + 4, base - h - 7], [x + l - 5, base - h - 7], [x + l - 1, base - h]], '#12141f');
      for (let b = base - h + 5; b < base - 6; b += 8) for (let a = x + 4; a < x + l - 4; a += 6) if (caso(5) < 2) t.rett(a, b, 2, 3, '#c89a4c');
    });
    return t;
  }
  function ingresso() {   // com'è la bocca del buco vista di lato
    const t = new Tela(72, 44), y = 43;
    t.pezzo(NERO, q => { q.rett(0, y - 4, 72, 5, '#5c6078'); for (let x = 4; x < 70; x += 10) q.rett(x, y - 18, 3, 14, '#8a8fa8'); q.rett(2, y - 19, 68, 2, '#b9bed2'); });
    t.rett(28, y - 17, 17, 17, '#100f1a');
    t.pezzo(NERO, q => { for (const x of [24, 45]) { q.rett(x, y - 30, 3, 30, FERRO); q.rett(x - 2, y - 38, 7, 8, LUME); q.rett(x - 3, y - 40, 9, 2, FERRO); } });
    return t;
  }
  function casa() { const t = new Tela(68, 96); t.pezzo(NERO, q => facciata(q, 2, 95, 4, 66, MURI[1], { terra: 24 })); t.pezzo(NERO, q => porta(q, 28, 95, 12, 19, '#4a3a44')); return t; }

  return {
    TERRENI, OGGETTI: nuovi,
    cose: () => ({ 'ribalta-buco': buco(), 'ribalta-macerie': macerie(), 'ribalta-montacarichi': montacarichi(), 'fermata-corriera': fermata(), 'ribalta-skyline': skyline(), 'ribalta-ingresso': ingresso(), 'ribalta-casa': casa() }),
    GENTE: {
      autista:     { pelle: '#c98a5e', capelli: '#3a2c2a', luce: '#5a4640', veste: '#2f4a5a', ombra: '#1e323e', gambe: '#1e2a38', cinta: '#c99a48', baffi: '#3a2c2a', berretto: '#1e323e' },
      registrar:   { pelle: '#d8c4b4', capelli: '#8a8d9e', luce: '#b3b8c8', veste: '#3a3d52', ombra: '#26283a', gambe: '#26283a', cinta: '#c99a48', secca: true, calvo: true, petto: ['#f0e6cc', '#a89c84'] },
      strillone:   { piccola: true, pelle: '#e2aa7c', capelli: '#8a5a34', luce: '#b07a48', veste: '#7a6a5a', ombra: '#54483e', gambe: '#3a3444', cinta: '#f0e6cc', berretto: '#54483e' },
      lampionaio:  { pelle: '#b87a56', capelli: '#2c2430', luce: '#4c4054', veste: '#5a5a48', ombra: '#3c3c30', gambe: '#33303f', cinta: '#ffd27a', barba: '#4c4054', cappello: '#3c3c30' },
      vedova:      { pelle: '#edd0b8', capelli: '#5a3a34', luce: '#7a564c', veste: '#2c2636', ombra: '#1c1824', gambe: '#1c1824', cinta: '#7a688c', lunghi: true, gonna: true, cappello: '#2c2636' },
      arganista:   { pelle: '#a8704a', capelli: '#1f1a24', luce: '#3c3444', veste: '#8a5a34', ombra: '#5e3c24', gambe: '#33424e', cinta: '#d8b878', scarpe: '#3a2a24', corda: ['#d8b878', '#8c6a3c'], baffi: '#1f1a24' },
      ombrellaia:  { pelle: '#d99e74', capelli: '#c8c4dc', luce: '#f0eeff', veste: '#7a3a4a', ombra: '#542634', gambe: '#542634', cinta: '#d8c49a', lunghi: true, gonna: true, grembiule: '#d8c49a' },
      valigiaio:   { pelle: '#e0b08c', capelli: '#a89c84', luce: '#ccc0a8', veste: '#8e3a34', ombra: '#602826', gambe: '#3a2c34', cinta: '#c99a48', berretto: '#8e3a34', barba: '#a89c84' },
      commessa:    { pelle: '#f0c8a4', capelli: '#3c2430', luce: '#6a4454', veste: '#3c3a54', ombra: '#28263a', gambe: '#28263a', cinta: '#d85a6a', lunghi: true, gonna: true, petto: ['#f0e6cc', '#a89c84'] },
      rettrice:    { pelle: '#8a5a3e', capelli: '#d8d8dc', luce: '#ffffff', veste: '#2c5a54', ombra: '#1c3c38', gambe: '#1c3c38', cinta: '#c99a48', gonna: true, crocchia: '#c99a48' },
      fabbra:      { pelle: '#c98a5e', capelli: '#b04a2c', luce: '#dc7a4c', veste: '#5a5a6a', ombra: '#3c3c4a', gambe: '#33303f', cinta: '#4a342a', lunghi: true, fascia: '#8a8fa8', grembiule: '#4a342a' },
      maestra:     { pelle: '#9a6444', capelli: '#1f1a24', luce: '#3c3444', veste: '#b8a888', ombra: '#8a7c62', gambe: '#3a3444', cinta: '#8e2c34', secca: true, crocchia: '#8e2c34' },
    },
  };
};
