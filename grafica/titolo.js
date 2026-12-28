/* TITOLO: ciò che si vede prima di entrare nel gioco. Di notte, John e Jane davanti alla torre, e una finestra che si accende
   un piano più su ogni volta. I pulsanti sono in schermate.js; misure e colori in ASPETTO.titolo e in "formati". */
class Titolo extends Phaser.Scene {
  constructor() { super('titolo'); }

  create() {
    this.disegno = new Mattoni(this, 0);
    this.pezzi = [];
    this.nascondi();
  }
  mostra(formato) {
    this.attivo = true;
    this.scene.setVisible(true);
    this.scene.get('stanza').scene.setVisible(false);   // coperta del tutto: inutile disegnarla
    const chi = this.gruppo().join();
    if (this.formato === formato && this.chi === chi) return;   // è cambiata solo la lingua o la voce scelta
    Object.assign(this, { formato, chi });
    this.costruisci();
  }
  nascondi() { this.attivo = false; this.scene.setVisible(false); }
  gruppo() { return Object.keys(D.personaggi).filter(id => R.disponibile(this.scene.get('stanza').partita.progressi, id)); }

  metti(o, profondita) { this.pezzi.push(o.setDepth(profondita)); return o; }
  immagine(nome, x, y, profondita, ox = 0, oy = 0) { return this.metti(this.add.image(x, y, ASPETTO.titolo.fogli[nome]).setOrigin(ox, oy), profondita); }
  striscia(nome, y, profondita) {             // si ripete da un lato all'altro, con i piedi in y
    const largo = this.textures.getFrame(ASPETTO.titolo.fogli[nome]).width;
    for (let x = -Math.floor(largo / 3); x < this.formato.largo; x += largo) this.immagine(nome, x, y, profondita, 0, 1);
  }

  costruisci() {
    for (const o of this.pezzi) o.destroy();
    this.pezzi = [];
    this.battito = this.prossimo = 0;
    const T = ASPETTO.titolo, { largo, alto, titolo: { terra, torre, luna, eroi, logo } } = this.formato, g = this.disegno.fondo.clear();
    this.disegno.pulisci();
    this.cameras.main.setSize(largo, alto).setBackgroundColor(T.cielo);

    const [lx, ly] = luna;
    g.fillStyle(T.alone);
    for (let y = -38; y <= 38; y++) { const m = Math.floor(Math.sqrt(38 * 38 - y * y)); g.fillRect(lx - m, ly + y, m * 2, 1); }
    this.immagine('luna', lx, ly, 2, 0.5, 0.5);
    // Sempre le stesse stelle, sparse in modo regolare ma non in fila
    this.stelle = Array.from({ length: Math.floor(largo * terra / T.stelle) }, (_, i) => {
      const x = Math.floor(((i + 1) * 0.61803 % 1) * largo), y = Math.floor(((i + 1) * 0.75488 % 1) * (terra - 60)), lato = i % 7 ? 1 : 2;
      return this.metti(this.add.rectangle(x, y, lato, lato, T.stella).setOrigin(0).setVisible(Math.hypot(x - lx, y - ly) > 40), 1);
    });
    this.striscia('monti', terra - 24, 3);
    this.striscia('bosco-lontano', terra - 6, 4);
    this.striscia('bosco-vicino', terra + 4, 5);

    // La torre: il piano terra, e sopra tanti piani quanti ne servono per uscire dallo schermo
    const base = terra + 14, quanti = Math.ceil((base - 84) / 56);
    for (let i = 0; i < quanti; i++) this.immagine('piano', torre, base - 84 - i * 56, 7, 0.5, 1);
    this.immagine('base', torre, base, 8, 0.5, 1);
    this.finestre = Array.from({ length: quanti * 2 }, (_, i) => {
      const piano = i >> 1, lato = (piano + i) % 2;   // una volta a sinistra e una a destra, come salendo una scala
      return this.immagine('finestra', torre - 56 + (lato ? 68 : 32), base - 84 - piano * 56 - 42, 9);
    });
    this.nubi = T.nubi.map(([x, y, scatti], i) => ({ scatti, o: this.immagine('nube', Math.floor(largo * x), Math.floor(terra * y), i ? 6 : 10) }));   // la prima passa davanti alla torre

    this.striscia('prato', terra + 60, 6);
    const p = this.metti(this.add.graphics(), 6);
    p.fillStyle(T.prato).fillRect(0, terra + 60, largo, alto - terra - 60);
    for (let y = base; y < alto; y++) {       // il sentiero si allarga verso chi guarda; davanti alla porta c'è luce
      const m = 20 + Math.floor((y - base) / 3) + (y * 7 % 5 >> 1), l = 17 - Math.floor((y - base) / 3);
      p.fillStyle(T.sentiero).fillRect(torre - m, y, m * 2, 1);
      if (l > 0) p.fillStyle(T.luce).fillRect(torre - l, y, l * 2, 1);
    }
    for (const id of this.gruppo()) {
      const a = aspettoDi(id), [dx, dy] = eroi[id], x = torre + dx, y = terra + dy, gira = (a.guarda === 'destra') !== (dx < 0);
      this.metti(this.add.ellipse(x, y, a.fianco * 1.8, a.fianco * 0.4, 0x1f3a3a), 11);
      this.metti(this.add.sprite(x, y).setFlipX(gira).setOrigin((gira ? a.largo - a.piedi[0] : a.piedi[0]) / a.largo, a.piedi[1] / a.alto).play(chiaveAnim(id, 'fermo')), 12 + dy / 100);
    }
    this.logo(...logo);
    this.scatto();
  }
  // Lettere spesse: contorno scuro, lato pieno sotto, faccia chiara
  logo(cx, y) {
    const { scala, spesso, contorno: c, colore, lato } = ASPETTO.titolo.logo;
    TESTI[this.scene.get('stanza').partita.lingua].grafica.iniziale.logo.forEach((parola, i) => {
      const x = cx - Math.floor(this.disegno.larga(parola) * scala / 2), Y = y + i * (scala * 11 + 4);
      const lettere = (dx, dy, tinta, profondita) => this.metti(this.disegno.scritta(x + dx, Y + dy, parola, tinta, scala), profondita);
      for (const dy of [-c, 0, spesso, spesso + c]) for (const dx of [-c, 0, c]) lettere(dx, dy, 0x14111c, 20);
      for (let k = 1; k <= spesso; k++) lettere(0, k, lato, 21);
      lettere(0, 0, colore, 22);
    });
  }

  update(ora) {
    if (!this.attivo || ora < this.prossimo) return;
    this.prossimo = ora + ASPETTO.titolo.ogni;
    this.scatto();
  }
  scatto() {
    const T = ASPETTO.titolo, n = this.battito++, quanti = this.finestre.length / 2, a = Math.floor(n / T.piano) % (quanti + 3);
    this.finestre.forEach((f, i) => f.setVisible(i % 2 === 0 && i >> 1 <= a));   // arrivati in cima si aspetta un poco e si ricomincia
    this.stelle.forEach((s, i) => s.setFillStyle((n + i * 13) % 47 < 5 ? T.stellaSpenta : T.stella));
    for (const { o, scatti } of this.nubi) if (n % scatti === 0) o.x = o.x > this.formato.largo ? -o.width : o.x + 1;
  }
}
