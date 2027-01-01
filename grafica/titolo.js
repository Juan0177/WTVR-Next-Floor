/* TITOLO: ciò che si vede prima di entrare nel gioco. Di notte, John e Jane davanti alla torre, e una finestra che si accende
   un piano più su ogni volta. Party, torre e borgo seguono i progressi: che cosa cambia, e quando, è in ASPETTO.titolo.
   Ciò che sta attorno al paese è in dintorni.js. I pulsanti sono in schermate.js; misure e colori in ASPETTO.titolo e in "formati". */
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
    const { progressi, scoperte, scene } = this.scene.get('stanza').partita, noti = Dintorni.noti(progressi, scene), come = JSON.stringify([this.gruppo(), progressi.vinti, scoperte, R.livelloVillaggio(progressi), noti, progressi.gilda, R.conSede(progressi), progressi.finale]);
    if (this.formato === formato && this.come === come) return;   // è cambiata solo la lingua o la voce scelta
    Object.assign(this, { formato, come, progressi, scoperte, noti, spenta: progressi.finale === 'meta' });   // spenta: le due monete sono state ridate, e nella torre non c'è più nessuna luce
    this.costruisci();
  }
  nascondi() { this.attivo = false; this.scene.setVisible(false); }
  gruppo() { return Object.keys(D.personaggi).filter(id => !R.dellaGilda(id) && R.disponibile(this.scene.get('stanza').partita.progressi, id)); }

  metti(o, profondita) { this.pezzi.push(o.setDepth(profondita)); return o; }
  immagine(nome, x, y, profondita, ox = 0, oy = 0) { return this.metti(this.add.image(x, y, ASPETTO.titolo.fogli[nome]).setOrigin(ox, oy), profondita); }
  striscia(nome, y, profondita, tinta = 0xffffff) {   // si ripete da un lato all'altro, con i piedi in y
    const largo = this.textures.getFrame(ASPETTO.titolo.fogli[nome]).width;
    for (let x = -Math.floor(largo / 3); x < this.formato.largo; x += largo) this.immagine(nome, x, y, profondita, 0, 1).setTint(tinta);
  }

  costruisci() {
    for (const o of this.pezzi) o.destroy();
    this.pezzi = [];
    this.battito = this.prossimo = 0;
    const T = ASPETTO.titolo, { largo, alto, titolo: { terra, torre, luna, eroi, logo, borgo } } = this.formato, g = this.disegno.fondo.clear();
    const livello = R.livelloVillaggio(this.progressi), cielo = this.cielo = T.cieli[Math.min(livello, T.cieli.length) - 1];
    this.disegno.pulisci();
    this.cameras.main.setSize(largo, alto).setBackgroundColor(cielo.fondo);

    const [lx, ly] = luna;
    g.fillStyle(cielo.alone);
    for (let y = -38; y <= 38; y++) { const m = Math.floor(Math.sqrt(38 * 38 - y * y)); g.fillRect(lx - m, ly + y, m * 2, 1); }
    this.immagine('luna', lx, ly, 2, 0.5, 0.5);
    // Sempre le stesse stelle, sparse in modo regolare ma non in fila
    this.stelle = Array.from({ length: Math.floor(largo * terra / cielo.ogni) }, (_, i) => {
      const x = Math.floor(((i + 1) * 0.61803 % 1) * largo), y = Math.floor(((i + 1) * 0.75488 % 1) * (terra - 60)), lato = i % 7 ? 1 : 2;
      return this.metti(this.add.rectangle(x, y, lato, lato, cielo.stella).setOrigin(0).setVisible(Math.hypot(x - lx, y - ly) > 40), 1);
    });
    this.striscia('monti-lontani', Math.max(terra - 40, ly + 250), 2.8, cielo.lontano);   // mai davanti alla luna
    this.striscia('monti', terra - 24, 3);
    this.striscia('bosco-lontano', terra - 6, 4);
    this.striscia('bosco-vicino', terra + 4, 5);

    // La torre: il piano terra, e sopra tanti piani quanti ne servono per uscire dallo schermo
    const base = terra + 14, quanti = Math.ceil((base - 84) / 56);
    // Quando i piani scoperti sono più di quelli che stanno nello schermo, si vedono gli ultimi
    const scoperti = T.torreCapi.filter(c => this.scoperte.includes(c.regione)).length, salta = 2 * Math.ceil(Math.max(0, scoperti - quanti) / 2);
    const tutti = T.torreCapi.map(c => ({ ...c, vinto: this.progressi.vinti[c.capo] > 0 })), capi = tutti.slice(salta);
    for (let i = 0; i < quanti; i++) {
      const c = capi[i], y = base - 84 - i * 56;
      this.immagine(this.spenta ? T.spenta.piano : c && this.scoperte.includes(c.regione) && T.pianiRegione[c.regione] || 'piano', torre, y, 7, 0.5, 1);
      if (c?.vinto && c.stendardo) this.immagine(c.stendardo, torre, y - 46, 9, 0.5, 0);
    }
    this.immagine(this.spenta ? T.spenta.base : 'base', torre, base, 8, 0.5, 1);
    this.finestre = Array.from({ length: quanti * 2 }, (_, i) => {
      const piano = i >> 1, lato = (piano + i) % 2, o =
        this.immagine('finestra', torre - 56 + (lato ? 68 : 32), base - 84 - piano * 56 - 42, 9);   // una volta a sinistra e una a destra, come salendo una scala
      return { o, piano, sale: i % 2 === 0, vinto: !!capi[piano]?.vinto };
    });
    this.nubi = T.nubi.map(([x, y, scatti], i) => ({ scatti, o: this.immagine('nube', Math.floor(largo * x), Math.floor(terra * y), i ? 6 : 10) }));   // la prima passa davanti alla torre

    this.villaggio(borgo, torre, terra, tutti.filter(c => c.vinto).length, livello);
    this.striscia('prato', terra + 60, 6);
    const p = this.metti(this.add.graphics(), 6);
    p.fillStyle(T.prato).fillRect(0, terra + 60, largo, alto - terra - 60);
    for (let x = 0; x < largo; x++) {         // la strada che passa davanti alle case e porta fuori dal paese
      const y = terra + 22 + Math.round(Math.sin(x / 37) * 2 + Math.sin(x / 13));
      p.fillStyle(T.strada).fillRect(x, y + (x * 7 % 5 >> 2), 1, 8);
    }
    for (let y = base; y < alto; y++) {       // il sentiero si allarga verso chi guarda; davanti alla porta c'è luce
      const m = 20 + Math.floor((y - base) / 3) + (y * 7 % 5 >> 1), l = 17 - Math.floor((y - base) / 3);
      p.fillStyle(T.sentiero).fillRect(torre - m, y, m * 2, 1);
      if (l > 0 && !this.spenta) p.fillStyle(T.luce).fillRect(torre - l, y, l * 2, 1);
    }
    for (const id of this.gruppo()) this.eroe(id, torre + eroi[id][0], terra + eroi[id][1], eroi[id][0] < 0);
    this.attorno = new Attorno(this, this.noti);
    this.logo(...logo);
    this.scatto();
  }
  // versoDestra: guarda a destra
  eroe(id, x, y, versoDestra) {
    const a = aspettoDi(id), gira = (a.guarda === 'destra') !== versoDestra;
    this.metti(this.add.ellipse(x, y, a.fianco * 1.8, a.fianco * 0.4, 0x1f3a3a), 11);
    this.metti(this.add.sprite(x, y).setFlipX(gira).setOrigin((gira ? a.largo - a.piedi[0] : a.piedi[0]) / a.largo, a.piedi[1] / a.alto).play(chiaveAnim(id, 'fermo')), 12 + (y - this.formato.titolo.terra) / 100);
  }
  // Sono le stesse case del borgo in cui si cammina. Si accendono man mano che cadono i capi; il paese cresce insieme a quello vero
  villaggio(dove, torre, terra, caduti, livello) {
    const { borgo, paese, festoni: C } = ASPETTO.titolo, c = nome => (nome in paese ? livello >= paese[nome] : caduti >= borgo[nome]);
    this.camini = [];
    this.fumo = [];
    this.immagine(c('albero') ? 'albero-fiorito' : 'albero', torre + dove.albero, terra + 4, 6.5, 0.5, 1);
    for (const id of ['verde', 'blu', 'rosso']) {
      this.immagine(`casa-${id}${c(id) ? '-accesa' : ''}`, torre + dove[id], terra + 12, 10, 0, 1);
      if (c(id)) this.camini.push([torre + dove[id] + 45, terra - 40]);
    }
    if (c('lampioni')) for (const dx of dove.lampioni) this.immagine('lampione', torre + dx, terra + 18, 10.5, 0.5, 1);
    if (c('locanda')) { this.immagine('locanda', torre + dove.locanda, terra + 6, 9.4, 0, 1); this.camini.push([torre + dove.locanda + 45, terra - 76]); }
    if (c('turisti')) dove.turisti.forEach((dx, i) => this.immagine(`turista-${i % 3}`, torre + dx, terra + 24 + i % 2 * 3, 10.8).setOrigin(0.5, 1).setFlipX(dx > 0));
    this.flash = c('turisti') && this.metti(this.add.rectangle(torre + dove.turisti[0] + (dove.turisti[0] > 0 ? -7 : 6), terra + 13, 3, 3, 0xffffff), 10.9);
    this.fuochi = c('fuochi') ? [] : null;
    if (!c('festoni')) return;
    const g = this.metti(this.add.graphics(), 10.6);
    for (const [da, a] of dove.festoni) {     // un filo che pende, con una lampadina ogni pochi pixel
      const lungo = Math.abs(a - da), verso = Math.sign(a - da);
      for (let i = 0; i <= lungo; i++) {
        const k = i % 68 / 68, x = torre + da + i * verso, y = terra - 24 + Math.round(40 * k * (1 - k));
        g.fillStyle(C.filo).fillRect(x, y, 1, 1);
        if (i % 9 === 4) g.fillStyle(C.luci[Math.floor(i / 9) % C.luci.length]).fillRect(x - 1, y + 1, 3, 3);
      }
    }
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
  // I fuochi d'artificio della città ricca: un anello di puntini che si apre e si spegne, sempre lontano dalla torre
  scoppia(n) {
    if (!this.fuochi) return;
    const { largo, titolo: { terra, torre } } = this.formato, { luci } = ASPETTO.titolo.festoni;
    if (n % 14 === 0) {
      const k = n / 14, lato = k % 2 ? 1 : -1, x = torre + lato * (92 + k * 37 % Math.max(20, Math.min(160, (lato > 0 ? largo - torre : torre) - 110))), y = Math.floor(terra * (0.3 + k * 23 % 30 / 100));
      this.fuochi.push({ x, y, eta: 0, punti: Array.from({ length: 12 }, (_, i) => this.metti(this.add.rectangle(x, y, 2, 2, luci[(k + i % 2) % luci.length]), 3.5)) });
    }
    this.fuochi = this.fuochi.filter(f => {
      f.eta++;
      f.punti.forEach((p, i) => { const g = i * Math.PI / 6, r = [0, 8, 14, 18, 21, 23, 24][f.eta]; p.setPosition(Math.round(f.x + Math.cos(g) * r), Math.round(f.y + Math.sin(g) * r + f.eta * f.eta / 6)); });
      if (f.eta < 6) return true;
      for (const p of f.punti) { this.pezzi.splice(this.pezzi.indexOf(p), 1); p.destroy(); }
      return false;
    });
  }
  scatto() {
    const T = ASPETTO.titolo, n = this.battito++, quanti = this.finestre.length / 2, a = Math.floor(n / T.piano) % (quanti + 3);
    // Dove si è già vinto la luce resta; più su qualcuno sale, arriva in cima, si aspetta un poco e si ricomincia
    for (const f of this.finestre) f.o.setVisible(!this.spenta && (f.vinto || (f.sale && f.piano <= a)));
    if (this.flash) this.flash.setVisible(n % 34 === 0 || n % 34 === 3);   // qualcuno fotografa la torre
    if (n % 6 === 0) for (const [x, y] of this.camini) this.fumo.push({ o: this.metti(this.add.rectangle(x, y, 3, 3, T.festoni.fumo).setOrigin(0), 9.5), scatti: 14 });
    this.fumo = this.fumo.filter(f => {
      f.o.setPosition(f.o.x + f.scatti % 2, f.o.y - 2);
      if (--f.scatti > 0) return true;
      this.pezzi.splice(this.pezzi.indexOf(f.o), 1);
      f.o.destroy();
      return false;
    });
    this.scoppia(n);
    this.attorno.scatto(n);
    this.stelle.forEach((s, i) => s.setFillStyle((n + i * 13) % 47 < 5 ? this.cielo.spenta : this.cielo.stella));
    for (const { o, scatti } of this.nubi) if (n % scatti === 0) o.x = o.x > this.formato.largo ? -o.width : o.x + 1;
  }
}
