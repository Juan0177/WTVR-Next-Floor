/* TORRE: il disegno accanto alla scelta della zona. Un piano per ogni zona aperta, dal basso; sopra la torre continua, buia.
   I pezzi sono quelli della schermata del titolo, le misure in ASPETTO.torre. Qui si disegna soltanto: chi sceglie è schermate.js. */
class QuadroTorre extends Mattoni {
  // piani: dal basso, { id, nome, foglio, stendardo, scelto }. gruppo: chi aspetta davanti alla porta.
  // Restituisce i riquadri da toccare, contati dall'angolo del disegno: { id, x, y, l, a }
  mostra(inquadra, largo, alto, piani, gruppo, livello) {
    this.pulisci();
    const T = ASPETTO.titolo, M = ASPETTO.torre, C = ASPETTO.colori, cielo = T.cieli[Math.min(livello, T.cieli.length) - 1];
    const centro = Math.floor(largo / 2), base = alto - M.suolo, primo = base - M.terra, cima = i => primo - (i + 1) * M.piano;
    // Se i piani aperti sono più di quelli che ci stanno, si inquadra quello scelto: così si vedono sempre anche i due accanto
    const scelto = piani.findIndex(p => p.scelto), sfora = Math.min(0, cima(piani.length - 1)), su = Math.max(sfora < -M.margine ? sfora : 0, Math.min(0, cima(scelto) + Math.floor((M.piano - alto) / 2)));
    inquadra.setBackgroundColor(cielo.fondo).setScroll(0, su);

    this.cielo(cielo, largo, alto, su);
    for (const [nome, giu] of [['monti', -18], ['bosco-lontano', -4], ['bosco-vicino', 4]]) this.striscia(nome, largo, base + giu, 1);
    this.striscia('prato', largo, base - 6, 0);
    const suolo = this.tela();
    for (let y = base; y < alto; y++) { const m = 20 + Math.floor((y - base) / 3) + (y * 7 % 5 >> 1); suolo.fillStyle(T.sentiero).fillRect(centro - m, y, m * 2, 1); }

    for (let i = 0; i === 0 || cima(i - 1) > su; i++) {
      const p = piani[i];
      this.pezzo(p?.foglio || 'piano', centro, cima(i), 0.5);
      if (p?.stendardo) this.pezzo(p.stendardo, centro, cima(i) + 3, 0.5);
      if (p?.stendardo || p?.scelto) for (const dx of M.finestre) this.pezzo('finestra', centro + dx, cima(i) + 14);
    }
    this.pezzo('base', centro, primo, 0.5);
    gruppo.forEach((id, i) => {
      const x = centro + Math.round((i - (gruppo.length - 1) / 2) * M.fila);
      this.pezzi.add(this.scena.add.image(x, alto - 3 - i % 2 * 3, ASPETTO.borgo.passi[id], 3).setOrigin(0.5, 1));   // di spalle: guardano la torre
    });

    const g = this.tela(), l = M.targa;
    piani.forEach(({ nome, scelto }, i) => {
      const x = centro - Math.floor(l / 2), y = cima(i) + 38;
      if (scelto) for (const [bordo, colore] of [[0, 0x14111c], [1, C.bordoVivo]]) {
        const X = centro - 57 + bordo, Y = cima(i) - 1 + bordo, L = 114 - bordo * 2, A = M.piano + 1 - bordo * 2, s = bordo ? 2 : 1;
        g.fillStyle(colore).fillRect(X, Y, L, s).fillRect(X, Y + A - s, L, s).fillRect(X, Y, s, A).fillRect(X + L - s, Y, s, A);
      }
      this.scheda(x, y, l, 16, scelto ? C.scelta : C.scheda, scelto ? C.bordoVivo : 0x8a93bd, g);
      this.testo(centro - Math.floor(this.larga(nome) / 2), y + 3, nome, scelto ? C.oro : C.testo);
    });
    return piani.map(({ id }, i) => ({ id, x: centro - 56, y: cima(i) - su, l: 112, a: M.piano }));
  }
  tela() { const g = this.scena.add.graphics(); this.pezzi.add(g); return g; }
  pezzo(nome, x, y, ox = 0) { const o = this.scena.add.image(x, y, ASPETTO.titolo.fogli[nome]).setOrigin(ox, 0); this.pezzi.add(o); return o; }
  striscia(nome, largo, y, oy) {              // si ripete da un lato all'altro
    const { width: l, height: a } = this.scena.textures.getFrame(ASPETTO.titolo.fogli[nome]);
    for (let x = -Math.floor(l / 3); x < largo; x += l) this.pezzo(nome, x, y - a * oy);
  }
  cielo({ alone, stella, ogni }, largo, alto, su) {
    const { luna: [x, y], nubi } = ASPETTO.torre, g = this.tela().fillStyle(alone);
    for (let r = -38; r <= 38; r++) { const m = Math.floor(Math.sqrt(38 * 38 - r * r)); g.fillRect(x - m, su + y + r, m * 2, 1); }
    this.pezzo('luna', x - 26, su + y - 26);
    g.fillStyle(stella);
    for (let i = 1; i * ogni < largo * alto; i++) {
      const X = Math.floor(i * 0.61803 % 1 * largo), Y = Math.floor(i * 0.75488 % 1 * alto), lato = i % 7 ? 1 : 2;
      if (Math.hypot(X - x, Y - y) > 40) g.fillRect(X, su + Y, lato, lato);
    }
    for (const [dx, dy] of nubi) this.pezzo('nube', Math.floor(largo * dx), su + Math.floor(alto * dy));
  }
}
