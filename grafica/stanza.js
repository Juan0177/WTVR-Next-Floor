/* STANZA: sfondo, personaggi, luci ed effetti. Sa far vedere le cose, non sa perché succedono. */
const PIANI = { ombre: 5, unita: 10, vicino: 400, luci: 500, sopraLuci: 600, scritte: 700, pannello: 900 };

const chiaveAnim = (tipo, anim) => `${tipo}-${anim}`;
// Dove sta un eroe: chi non ha un posto suo prende quello di un compagno che non è venuto, a partire dall'ultimo dell'elenco e ognuno il suo
function postoEroe(posti, tipo, presenti) {
  const liberi = Object.keys(posti).reverse().filter(id => !presenti.includes(id) && (id !== 'quinto' || presenti.length > 4));
  return posti[tipo] || posti[liberi[presenti.filter(id => !posti[id]).indexOf(tipo)]];
}
// In sei, e nel Pozzo, ognuno sta dove lo mette la fila delle regole, da davanti a dietro: così si vede chi sta dietro a chi, quando un colpo attraversa
const inFilaPer = stato => stato.eroi.length > 5 || !!D.regioni[stato.regione]?.moneta;
function postoInFila({ eroi, sei }, tipo, stato) {
  const posti = stato.eroi.length > 5 ? sei : Object.values(eroi).sort((a, b) => b[0] - a[0]);
  return posti[R.fila(stato).findIndex(e => e.id === tipo)];
}
const aspettoDi = tipo => ASPETTO.unita[tipo] || ASPETTO.unita.scheletro;   // chi non ha ancora uno sprite ne prende uno in prestito

// Un personaggio in scena
class Attore {
  constructor(stanza, u, posto) {
    this.stanza = stanza;
    this.tipo = inScena(u);
    this.a = aspettoDi(this.tipo);
    this.eroe = u.lato === 'eroi';
    this.chi = u.chi;                         // è uno della squadra, ma sta con i nemici
    this.posto = posto;                       // { gruppo, indice }: quale posizione occupa in "posti"
    posto = stanza.puntoDi(this);
    this.casa = { x: posto[0], y: posto[1] };
    this.quota = 0;                           // quanto è staccato da terra, in un salto
    this.scarto = 0;                          // quanto lo ha spinto indietro un colpo: si vede soltanto, il suo posto non cambia
    const { guarda } = this.a;
    this.gira = (guarda === 'destra') !== this.eroe;
    this.ombra = stanza.add.ellipse(posto[0], posto[1], this.a.fianco * 1.8, this.a.fianco * 0.4, 0x1c1e30).setDepth(PIANI.ombre);
    this.sprite = stanza.add.sprite(posto[0], posto[1]).setFlipX(this.gira);
    this.poggia();
    this.luce = this.eroe ? stanza.luci.accendi(this.sprite, ASPETTO.luci.eroe, 'calda', -20)
                          : stanza.luci.accendi(this.sprite, ASPETTO.luci.nemico.map(r => Math.round(r * this.a.fianco / 17)), 'spettrale', -20);
    this.luce.soloAlBuio = true;
    this.vivo = true;
    this.nonMorto = this.eroe && !!u.nonMorto;
    this.sprite.on('animationcomplete', a => { if (this.vivo && !a.key.endsWith('-fermo')) this.anima('fermo'); });
    this.anima('fermo');
    this.tingi();
    if (furioso(u)) this.infuriato();
    if (u.pv <= 0) this.muori(true);
    if (u.preso || u.panca) this.sparisci();
  }
  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get verso() { return this.eroe ? 1 : -1; }
  get petto() { return { x: this.x, y: this.y - Math.round(this.a.piedi[1] * 0.45) }; }

  poggia() { const { largo, alto, piedi } = this.a; this.sprite.setOrigin((this.sprite.flipX ? largo - piedi[0] : piedi[0]) / largo, piedi[1] / alto); }
  // Si gira dall'altra parte per un momento
  volta(si) { if (this.sprite.active) { this.sprite.setFlipX(this.gira !== si); this.poggia(); } }

  anima(nome) {
    if (!this.sprite.active) return;          // si è usciti dallo scontro a metà animazione
    this.sprite.anims.timeScale = nome === 'fermo' ? 1 : this.stanza.rapidita;
    this.sprite.play(chiaveAnim(this.tipo in ASPETTO.unita ? this.tipo : 'scheletro', nome));
  }
  // Chi viene evocato si alza da terra: la caduta al contrario
  sorgi() {
    this.sprite.anims.timeScale = this.stanza.rapidita;
    this.sprite.playReverse(chiaveAnim(this.tipo in ASPETTO.unita ? this.tipo : 'scheletro', 'morte'));
  }
  // Chi cambia faccia con la barra di vita, o con la stagione
  diventa(tipo) { this.tipo = tipo; this.a = aspettoDi(tipo); this.poggia(); this.anima('fermo'); }
  infuriato() {
    const { inverno } = this.a;
    if (inverno) return this.diventa(inverno);
    this.furioso = true; this.luce.soloAlBuio = false; this.luce.tinta = 'rossa'; this.luce.raggi = ASPETTO.luci.infuriato;
  }
  // Chi accumula calore fa luce: più forte quando è al massimo
  scalda(calore, rovente) {
    if (this.furioso || this.eroe || calore === undefined) return;
    const { nemico, caldo, rovente: massimo } = ASPETTO.luci;
    this.luce.tinta = rovente ? 'rossa' : calore ? 'calda' : 'spettrale';
    this.luce.raggi = (rovente ? massimo : calore ? caldo : nemico).map(r => Math.round(r * this.a.fianco / 17));
  }
  // Fa partire l'attacco e aspetta il fotogramma in cui il colpo arriva
  async attacca() {
    const { fps, colpo } = this.a.animazioni.attacco;
    this.anima('attacco');
    await this.stanza.pausa(colpo / fps * 1000);
  }
  tingi() {
    this.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (!this.eroe && this.stanza.tintaNemici) this.sprite.setTint(this.stanza.tintaNemici);
    if (this.oscuro) this.sprite.setTint(ASPETTO.spento);
    if (this.nonMorto) this.sprite.setTint(ASPETTO.nonMorto.tinta).setTintMode(Phaser.TintModes.SCREEN);
  }
  // Chi è stato rialzato da non morto resta di un colore più freddo, finché non torna com'era
  gelido(si) { if (this.eroe && this.nonMorto !== si) { this.nonMorto = si; this.tingi(); } }
  async vai(x, y, ms) {
    await this.stanza.muovi(this.sprite, { x, y }, ms);
  }
  // Chi è fermo al suo posto si sposta subito; chi sta attaccando ci torna alla fine della mossa
  spostaCasa([x, y]) {
    const fermo = !this.vivo || (this.x === this.casa.x && this.y === this.casa.y);
    this.casa = { x, y };
    if (fermo) this.sprite.setPosition(x, y);
  }
  // Lo scudo di luce dei nemici: un cerchio d'oro attorno a chi ce l'ha. Attorno a uno della squadra che sta con loro è viola
  // regalo: lo scudo gliel'ha dato un compagno, ed è azzurro. Quello di luce è d'oro
  proteggi(si, regalo = false) {
    if (!si) { this.cupola?.setVisible(false); return; }
    if (this.cupola && this.regalo !== regalo) { this.cupola.destroy(); this.cupola = null; }
    if (!this.cupola) {
      this.regalo = regalo;
      const g = this.cupola = this.stanza.add.graphics(), rx = this.a.fianco + 12, ry = Math.round(this.a.piedi[1] * 0.62);
      for (const [colore, r] of this.chi ? [[0x3a2470, 2], [0x9a7ae8, 1], [0x9a7ae8, 0], [0xe0d4ff, -1]] : regalo ? [[0x1c3a70, 2], [0x7fc4ff, 1], [0x7fc4ff, 0], [0xffffff, -1]] : [[0x8a5a1c, 2], [0xffd45a, 1], [0xffd45a, 0], [0xfff6d0, -1]]) {
        g.fillStyle(colore);
        for (let k = 0; k < 720; k++) { const a = k * Math.PI / 360; if (r >= 0 || (k > 435 && k < 600)) g.fillRect(Math.round(Math.cos(a) * (rx + r)), Math.round(Math.sin(a) * (ry + r)), 1, 1); }
      }
    }
    this.cupola.setVisible(true);
    this.seguiCupola();
  }
  svanisci() { this.svanito = true; for (const o of [this.sprite, this.ombra]) o.setVisible(false); }
  // Chi adesso non si può colpire, perché un altro provoca
  spento(si) { if (this.oscuro !== si && this.sprite.active) { this.oscuro = si; this.tingi(); } }
  seguiCupola() { this.cupola.setPosition(Math.round(this.x), Math.round(this.y - this.a.piedi[1] * 0.5)).setDepth(PIANI.unita + this.y + 0.5); }
  // Chi è in posa sta sotto a un riflettore: un cerchio d'oro per terra e il fascio che scende, a tinta unita
  inPosa(si) {
    if (!si) { this.faro?.setVisible(false); return; }
    if (!this.faro) {
      const g = this.faro = this.stanza.add.graphics(), rx = this.a.fianco + 13, ry = Math.round(rx * 0.34), alto = this.a.piedi[1] + 70;
      g.fillStyle(0xffe08a, 0.2); g.fillPoints([[-9, -alto], [9, -alto], [rx, 0], [-rx, 0]].map(([x, y]) => ({ x, y })), true);
      for (const [colore, r] of [[0xc8862e, 0], [0xffd45a, 1], [0xfff0b0, 3]]) for (let y = r - ry; y <= ry - r; y++) {
        const l = Math.round((rx - r) * Math.sqrt(1 - (y / (ry - r + 0.5)) ** 2));
        g.fillStyle(colore); g.fillRect(-l, y, l * 2, 1);
      }
    }
    this.faro.setVisible(true);
    this.seguiFaro();
  }
  seguiFaro() { this.faro.setPosition(Math.round(this.x), Math.round(this.y)).setDepth(PIANI.ombre - 1); }
  // Chi ha il nome nel registro del becchino: una fossa sotto ai piedi e la sua pagina piantata accanto. errori: quante volte la fossa è già scesa. Tre misure, sempre più larghe e più nere
  scritto(si, errori = 0) {
    if (!si) { this.fossa?.setVisible(false); this.pagina?.setVisible(false); return; }
    const quanto = Math.min(2, errori), { bordo, terra, fondo, pagina } = ASPETTO.registro;
    if (this.quantaFossa !== quanto) {
      this.quantaFossa = quanto;
      const g = (this.fossa ??= this.stanza.add.graphics()).clear(), p = (this.pagina ??= this.stanza.add.graphics()).clear(), rx = this.a.fianco + 9 + quanto * 3, ry = Math.round(rx * 0.36);
      const buca = (r, su, colore) => { g.fillStyle(colore); for (let y = r - ry; y <= ry - r; y++) { const l = Math.round((rx - r) * Math.sqrt(1 - (y / (ry - r + 0.5)) ** 2)); g.fillRect(-l, y + su, l * 2, 1); } };
      buca(-1, 0, bordo); buca(0, 0, terra[1]); buca(3, 0, terra[0]); buca(4, 1, fondo[quanto]);
      for (const [x, y, l] of [[-0.95, 0.5, 5], [-0.4, 0.95, 6], [0.35, 1, 5], [0.9, 0.55, 6]]) { const X = Math.round(x * rx), Y = Math.round(y * ry); g.fillStyle(bordo); g.fillRect(X - 1, Y - 3, l + 2, 5); g.fillStyle(terra[1]); g.fillRect(X, Y - 2, l, 3); g.fillStyle(terra[2]); g.fillRect(X, Y - 2, l - 2, 1); }   // le zolle sull'orlo
      const [carta, piega, riga, nome] = pagina, r = (x, y, l, a, c) => { p.fillStyle(c); p.fillRect(x, y, l, a); };
      r(-7, -18, 14, 18, bordo); r(-6, -17, 12, 16, carta); r(3, -17, 3, 3, piega); r(-4, -14, 6, 1, riga); r(-4, -11, 8, 3, nome); r(-4, -6, 8, 1, riga); r(-4, -4, 5, 1, riga);
      for (let i = 0; i <= quanto; i++) if (i) r(-6 + i * 3, -2, 2, 2, nome);   // un segno rosso per ogni volta che non si è fatto sentire
    }
    this.fossa.setVisible(true); this.pagina.setVisible(true);
    this.seguiFossa();
  }
  // La fossa resta al suo posto anche quando lui va a colpire, così si vede sempre di chi è
  seguiFossa() { const { x, y } = this.casa; this.fossa.setPosition(x, y).setDepth(PIANI.ombre - 1); this.pagina.setPosition(x - this.verso * (this.a.fianco + 5), y + 6).setDepth(PIANI.unita + y + 6); }
  segui() {                                   // l'ombra e la profondità stanno dietro allo sprite
    const terra = this.y + this.quota;
    this.ombra.setPosition(Math.round(this.x), terra);
    this.sprite.setDepth(PIANI.unita + terra);
    if (this.scarto) {                        // il colpo lo sposta di qualche pixel e subito torna
      this.scarto = Math.abs(this.scarto) < 1 ? 0 : this.scarto * 0.8;
      this.poggia();
      this.sprite.displayOriginX -= Math.round(this.scarto);
    }
    if (this.cupola?.visible) this.seguiCupola();
    if (this.faro?.visible) this.seguiFaro();
    if (this.fossa?.visible) this.seguiFossa();
  }
  async rientra() {
    if (this.vivo && (this.x !== this.casa.x || this.y !== this.casa.y)) await this.vai(this.casa.x, this.casa.y, 170);
    if (this.stanza.regia.voltati.has(this)) this.stanza.regia.volta(this, false);
  }
  colpito() {
    this.anima('colpito');
    this.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.stanza.time.delayedCall(70, () => this.sprite.active && this.tingi());
  }
  muori(subito) {
    this.vivo = false;
    this.anima('morte');
    if (subito) { this.sprite.anims.setProgress(1); this.sprite.anims.stop(); }   // già a terra: solo l'ultimo fotogramma
    this.ombra.setVisible(false);
    this.proteggi(false);
    this.inPosa(false);
    this.scritto(false);
    this.stanza.luci.spegni(this.luce);
  }
  // Chi è preso o in panchina non sta più in fila: al suo posto non c'è nessuno, finché non torna
  sparisci() { if (this.vivo) this.muori(true); this.sprite.setVisible(false); }
  // Chi era a terra e viene curato torna in piedi
  rialza() {
    this.vivo = true;
    this.sprite.setVisible(true);
    this.anima('fermo');
    this.ombra.setVisible(true);
    this.stanza.luci.accese.add(this.luce);
  }
  distruggi() {
    this.stanza.luci.spegni(this.luce);
    this.ombra.destroy();
    this.cupola?.destroy();
    this.faro?.destroy();
    this.fossa?.destroy();
    this.pagina?.destroy();
    this.sprite.destroy();
  }
}

class Stanza extends Phaser.Scene {
  constructor() { super('stanza'); }

  init({ formato }) { this.formato = formato; }

  create() {
    this.rapidita = 1;
    this.fermi = matchMedia('(prefers-reduced-motion: reduce)');
    this.attori = new Map();
    this.scuote = 0;
    this.sguardo = { x: 0, y: 0 };
    this.creaTrame();

    [this.sfondo] = Object.keys(ASPETTO.sfondo[0].fogli);
    this.strati = ASPETTO.sfondo.map(s => this.add.image(0, s.y, s.fogli[this.sfondo]).setOrigin(0).setScrollFactor(s.segue, 1).setDepth(s.sopra ? PIANI.vicino : 0));
    // Le sagome in primo piano sono due metà: ognuna resta attaccata al suo lato dello schermo
    this.vicino = this.strati.at(-1);
    this.altroLato = this.add.image(0, this.vicino.y, this.vicino.texture.key).setOrigin(0).setScrollFactor(this.vicino.scrollFactorX, 1).setDepth(PIANI.vicino);
    this.luci = new Luci(this, PIANI.luci);
    this.creaTorcia();
    this.creaPolvere();
    this.pannello = new Pannello(this);
    this.partita = new Partita(this, this.pannello);
    this.regia = new Regia(this);
    this.introduzione = new Introduzione(this);
    this.epilogo = new Epilogo(this);
    this.parata = new Parata(this);
    this.carte = new Carte(this);
    this.qte = new Qte(this);
    this.inquadra();
  }

  // Quando la squadra cresce a metà scontro ognuno prende il suo posto nella fila nuova
  riordinaEroi() { for (const a of this.attori.values()) if (a.posto.gruppo === 'eroi') a.spostaCasa(this.puntoDi(a)); }

  // Cambia tra orizzontale e verticale, anche a scontro in corso
  cambiaFormato(formato) {
    if (formato === this.formato) return;
    this.formato = formato;
    this.luci.misura(formato);
    this.inquadra();
    for (const a of this.attori.values()) a.spostaCasa(this.puntoDi(a));
    this.trono?.setPosition(...this.postoTrono());
    this.pannello.disponi();
    this.introduzione.disponi();
    if (this.epilogo.attivo) this.epilogo.molla();   // le sue misure sono quelle di prima: si passa alla pagina
    this.parata.disegna();
    this.carte.disegna();
    if (this.qte.mossa) this.qte.scrivi();
  }
  // Gli strati restano allineati al centro della stanza, qualunque sia l'inquadratura
  inquadra() {
    const { inquadra: [x], largo, alto } = this.formato, { vicino, altroLato } = this, meta = vicino.width / 2;
    ASPETTO.sfondo.forEach((s, i) => { this.strati[i].x = Math.round(s.x + x * (s.segue - 1)); });
    const lato = Math.max(0, Math.floor((largo - 640) / 2));
    altroLato.x = vicino.x + lato;
    vicino.x -= lato;
    vicino.setCrop(0, 0, meta, vicino.height);
    altroLato.setCrop(meta, 0, meta, vicino.height);
    for (const v of [vicino, altroLato]) v.setVisible(largo > alto);   // in verticale starebbero in mezzo alla stanza
  }

  // I fogli che non sono ancora arrivati si saltano: quando arrivano disegni.js ripassa di qui
  creaTrame() {
    const { textures, anims } = this, nuova = (key, foglio, fps, ripeti, quali) => {
      if (textures.exists(foglio) && !anims.exists(key)) anims.create({ key, frameRate: fps, repeat: ripeti ? -1 : 0, frames: anims.generateFrameNumbers(foglio, quali) });
    };
    for (const [tipo, a] of Object.entries(ASPETTO.unita)) {
      for (const [nome, an] of Object.entries(a.animazioni)) nuova(chiaveAnim(tipo, nome), an.foglio || a.foglio, an.fps, an.ripeti, { start: an.da, end: an.da + an.quanti - 1 });
      const t = textures.exists(a.foglio) && textures.get(a.foglio);
      if (t && !t.has('testa')) t.add('testa', 0, ...a.testa);
    }
    for (const [nome, e] of Object.entries(ASPETTO.effetti)) nuova(nome, e.foglio, e.fps, e.ripeti);
  }
  // Ci sono tutti i disegni: gli strati, finora vuoti, prendono il loro e la loro misura
  arrivati() { this.creaTrame(); this.mettiSfondo(this.sfondo); this.inquadra(); }
  mettiSfondo(quale) {
    this.sfondo = quale;
    ASPETTO.sfondo.forEach((s, i) => this.strati[i].setTexture(s.fogli[quale]));
    this.altroLato.setTexture(this.vicino.texture.key);
  }

  creaTorcia() {
    const t = ASPETTO.luci.torcia;
    this.fiamma = this.add.sprite(t.x, t.y, ASPETTO.effetti.fiamma.foglio).setDepth(PIANI.sopraLuci).play('fiamma');
    this.torcia = this.luci.accendi({ x: t.x, y: t.y }, t.raggi);
    // Tremola a scatti interi, con passo irregolare, come una fiamma vera
    const tremola = () => {
      if (!this.fermi.matches) this.torcia.giu = -Phaser.Math.Between(0, t.tremolio);
      this.time.delayedCall(t.ogni * Phaser.Math.FloatBetween(0.6, 1.6), tremola);
    };
    tremola();
  }

  // La polvere sta sotto alla mappa delle luci: si vede davvero solo dove c'è luce. Le braci salgono dalla torcia
  creaPolvere() {
    const p = ASPETTO.polvere, { x, y } = ASPETTO.luci.torcia;
    this.grani = Array.from({ length: p.quanta }, (_, i) => ({
      o: this.add.rectangle(Math.random() * 640, Math.random() * 360, i % 6 ? 1 : 2, i % 6 ? 1 : 2, p.colori[i % p.colori.length]).setOrigin(0).setDepth(PIANI.unita + 220),
      vx: Phaser.Math.FloatBetween(-5, 3), vy: Phaser.Math.FloatBetween(-3, 4), fase: Math.random() * 7,
    }));
    this.braci = Array.from({ length: p.braci }, () => ({ o: this.add.rectangle(0, 0, 1, 1, 0xffa04a).setOrigin(0).setDepth(PIANI.sopraLuci), eta: Math.random() * 1.6, dx: 0 }));
    this.nasceBrace = b => { b.eta = 0; b.x = x + Phaser.Math.Between(-4, 4); b.y = y - 6; b.dx = Phaser.Math.FloatBetween(-7, 7); };
    this.braci.forEach(this.nasceBrace);
    this.braci.forEach((b, i) => { b.eta = i * 0.22; });
  }

  update(tempo, passo) {
    this.parata.scorri(passo);
    this.carte.scorri(passo);
    this.qte.scorri(passo);
    this.regia.scorri(passo);
    const s = Math.min(passo, 50) / 1000;
    const { inquadra: [vx, vy], largo, cima, scena } = this.formato;
    if (!this.fermi.matches) {
      for (const g of this.grani) {
        g.o.x += (g.vx + Math.sin(tempo / 1700 + g.fase) * 4) * s;
        g.o.y += g.vy * s;
        g.o.x = Phaser.Math.Wrap(g.o.x, vx - 10, vx + largo + 10);      // chi esce dallo schermo rientra dall'altro lato
        g.o.y = Phaser.Math.Wrap(g.o.y, vy + cima, vy + scena);
      }
      for (const b of this.braci) {
        b.eta += s; b.y -= 22 * s; b.x += (b.dx + Math.sin(b.eta * 6) * 9) * s;
        if (b.eta > 1.6) this.nasceBrace(b);
        b.o.setPosition(Math.round(b.x), Math.round(b.y)).setFillStyle(b.eta < 0.5 ? 0xffe08a : b.eta < 1.1 ? 0xffa04a : 0xc0472a);
      }
    }
    for (const a of this.attori.values()) a.segui();
    this.scuote = Math.max(0, this.scuote - s * 22);
    const k = Math.round(this.scuote);
    this.cameras.main.setScroll(vx + Math.round(this.sguardo.x) + (k ? Phaser.Math.Between(-k, k) : 0), vy + Math.round(this.sguardo.y) + (k ? Phaser.Math.Between(-k, k) : 0));
    this.luci.disegna();
    this.pannello.segui();
  }

  // --- Tempo -----------------------------------------------------------
  pausa(ms) { return new Promise(r => this.time.delayedCall(ms / this.rapidita, r)); }
  muovi(targets, verso, ms, ease = 'Quad.easeOut') {
    return new Promise(r => this.tweens.add({ targets, ...verso, duration: ms / this.rapidita, ease, onComplete: r }));
  }
  scossa(quanto) { if (!this.fermi.matches) this.scuote = Math.max(this.scuote, quanto); }
  guarda(lato) { this.muovi(this.sguardo, { x: this.fermi.matches ? 0 : ASPETTO.inquadratura[lato] || 0 }, 380); }

  // --- Personaggi ------------------------------------------------------
  svuota() {
    this.regia.togli();
    for (const a of this.attori.values()) a.distruggi();
    this.attori.clear();
    this.trono?.destroy();
    this.trono = null;
  }
  // Nella Stampede sta tra i due che escono dalle tombe
  postoTrono() { const { posti } = this.formato; return this.partita.stato?.stampede ? posti.stampede[2] : posti.trono; }
  // Il trono di un boss che si fa sostituire: compare vuoto, poi ci si siede. Resta lì anche quando si rialza
  mettiTrono(tipo) {
    const a = aspettoDi(aspettoDi(tipo).trono), [x, y] = this.postoTrono();
    this.trono ??= this.add.image(x, y, a.foglio, a.animazioni.morte.da + 1).setFlipX(true).setOrigin((a.largo - a.piedi[0]) / a.largo, a.piedi[1] / a.alto).setDepth(PIANI.unita + y - 1);
    return { x, y };
  }
  siedi(u) {
    this.mettiTrono(u.tipo);
    this.attori.get(u.id)?.distruggi();
    this.trono.setVisible(false);
    this.attori.set(u.id, new Attore(this, { ...u, tipo: aspettoDi(u.tipo).trono, pv: 1, faseDue: false }, { gruppo: 'trono', indice: 0 }));
  }
  alza(u) {
    this.attori.get(u.id)?.distruggi();
    this.attori.delete(u.id);
    this.trono?.setVisible(true);
    const a = this.entra(u, this.partita.stato.stampede ? 'stampede' : 'capo');
    if (this.trono) a.sprite.setPosition(this.trono.x - 20, this.trono.y + 1);
    return a;
  }
  // gruppo: quale elenco di "posti" usare. Chi arriva dopo prende il primo posto libero, anche quello di un caduto
  // al: il posto di chi è caduto, se chi entra è lui che torna in piedi
  entra(u, gruppo, al = null) {
    const sposta = (a, posto) => { a.posto = posto; a.spostaCasa(this.puntoDi(a)); };
    // Un guardiano richiamato da un boss: il boss gli fa posto, e stanno come due capi
    if (gruppo === 'richiamato') {
      for (const a of this.attori.values()) if (a.posto.gruppo === 'capo') sposta(a, { gruppo: 'coppia', indice: 0 });
      [...this.attori.values()].filter(a => a.chi && a.vivo).forEach((a, indice) => sposta(a, { gruppo: 'traCapi', indice }));
      gruppo = 'coppia';
    }
    const occupati = [...this.attori].filter(([, a]) => a.posto.gruppo === gruppo);
    let indice = al ?? 0;
    while (al === null && occupati.some(([, a]) => a.vivo && a.posto.indice === indice)) indice++;
    // Attorno a un guardiano chi è preso sta davanti, dove niente lo copre: se c'è già qualcuno, gli fa posto
    if (u.chi && gruppo === 'branco') {
      const li = occupati.find(([, a]) => a.vivo && a.posto.indice === 2);
      if (li) sposta(li[1], { gruppo, indice });
      indice = 2;
    }
    for (const [id, a] of occupati) if (gruppo !== 'eroi' && a.posto.indice === indice) { a.distruggi(); this.attori.delete(id); }
    const a = new Attore(this, u, { gruppo, indice });
    this.attori.set(u.id, a);
    return a;
  }
  inCoppia() { return [...this.attori.values()].some(a => a.posto.gruppo === 'coppia'); }
  presoDi(id) { return [...this.attori.values()].find(a => a.chi === id && a.vivo) || [...this.attori.values()].reverse().find(a => a.chi === id); }
  puntoDi({ tipo, posto: { gruppo, indice } }) {
    const p = this.formato.posti;
    if (gruppo === 'eroi') { const stato = this.comparsa || this.partita.stato; return inFilaPer(stato) ? postoInFila(p, tipo, stato) : postoEroe(p.eroi, tipo, stato.eroi.map(e => e.id)); }
    if (gruppo === 'trono') return this.postoTrono();
    if (gruppo === 'capo') return p.capo;
    const lista = p[gruppo] || p.nemici[gruppo - 1];   // coppia, evocati, branco, traCapi
    return lista[indice % lista.length];
  }
  // ombre: al cimitero la stanza è quella del boss, ma di notte, e i nemici hanno il colore delle ombre
  ambiente(regione, piano, ombre = false) {
    const { piani, ...r } = ASPETTO.ambienti[regione], a = { ...r, ...piani[piano], ...(ombre && ASPETTO.ambienteOmbre) };
    this.tintaNemici = a.nemici ?? null;
    this.luci.buio = this.buio = a.buio;
    this.torcia.tinta = a.torcia;
    this.tintaEvoca = a.evoca;
    this.luci.giorno = this.giorno = !!a.giorno;
    this.luci.accese[this.giorno ? 'delete' : 'add'](this.torcia);
    for (const o of [this.fiamma, ...this.braci.map(b => b.o)]) o.setVisible(!this.giorno && !a.senzaFiamma);
    const grani = a.grani || ASPETTO.polvere.colori;
    this.grani.forEach((g, i) => g.o.setFillStyle(grani[i % grani.length]));
    this.mettiSfondo(a.stanza || regione);
    this.fisse?.forEach(l => this.luci.spegni(l));
    this.fisse = (a.luci || []).map(([x, y, raggi]) => this.luci.accendi({ x, y }, raggi, a.torcia));
  }
  rientrano() { return Promise.all([...this.attori.values()].map(a => a.rientra())); }

  // --- Effetti ---------------------------------------------------------
  effetto(nome, x, y) {
    const e = this.add.sprite(Math.round(x), Math.round(y), ASPETTO.effetti[nome].foglio).setDepth(PIANI.sopraLuci);
    e.anims.timeScale = this.rapidita;
    return new Promise(r => e.play(nome).once('animationcomplete', () => { e.destroy(); r(); }));
  }

  // Una mossa: la sua scena, o quella del modo di chi la usa
  mossa(id, chi, bersagli, m) {
    const modo = m.modo || chi.a.modo;
    return (MOSSE[id] || MODI[modo === 'mischia' && bersagli.length > 1 ? 'spazzata' : modo] || MODI.mischia)({ G: this.regia, S: this, chi, b: bersagli[0], bersagli, m, tinte: tinteDi(chi, m) });
  }
  // Chi si fa acclamare resta al suo posto: gli spalti gli lanciano i petali
  async acclama(chi) {
    await chi.attacca();
    Effetti.fai('folla');
    this.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, 'calda', 500);
    this.petali(chi);
  }
  async sfida(chi, b) {
    await chi.attacca();
    Effetti.fai('carica');
    this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'rossa', 600);
    this.regia.taglio(chi.x, chi.petto.y, b.x, b.petto.y, 9, C.sangue, { dura: 420 });
    this.regia.onda(b.x, b.y, 70, [0xffffff, 0xe03a3c], { dura: 420 });
    this.regia.mirino(b, [0xe03a3c, 0xffffff], { dura: 620, a: b.a.fianco + 6 });
    this.scossa(4);
  }
  // Una moneta cade nel pozzo, tra le due file: gira, tocca il fondo e fa un cerchio nell'acqua
  async moneta() {
    const { inquadra: [vx], largo, cima, posti } = this.formato, x = vx + Math.floor(largo / 2), y = cima ? Math.round((posti.capo[1] + posti.eroi.lei[1]) / 2) : posti.capo[1] + 8;
    if (!this.fermi.matches) await this.regia.moneta(x, y - 130, y - 6);
    this.regia.onda(x, y, 54, C.acqua, { dura: 620 });
    this.regia.sprizza(x, y - 4, { quanti: 16, colori: C.acqua, forza: 120, apertura: 100, dura: 560, suolo: y + 4 });
    this.luci.lampo(x, y - 20, ASPETTO.luci.colpo, 'fredda', 420);
  }
  // Una manciata di petali: addosso a qualcuno, oppure su tutta la pista
  petali(chi) {
    if (this.fermi.matches) return;
    const { quanti, colori } = ASPETTO.petali, { inquadra: [vx, vy], largo, cima, scena } = this.formato;
    for (let i = 0; i < (chi ? quanti / 4 : quanti); i++) {
      const x = chi ? chi.x + Phaser.Math.Between(-46, 46) : vx + Phaser.Math.Between(0, largo), giu = chi ? chi.y + Phaser.Math.Between(-6, 8) : vy + scena - Phaser.Math.Between(4, 60);
      const p = this.add.rectangle(x, Math.max(vy + cima, giu - 170 - Phaser.Math.Between(0, 60)), 2 + i % 2, 2, colori[i % colori.length]).setDepth(PIANI.sopraLuci);
      this.muovi(p, { y: giu, x: x + Phaser.Math.Between(-18, 18) }, Phaser.Math.Between(700, 1500), 'Linear').then(() => this.pausa(250)).then(() => p.destroy());
    }
  }
  segni(nome, b) { this.effetto(nome, b.x, b.y - 26); }
  // Chi sta con i nemici esplode: la fiammata, il pavimento che si spacca e i pezzi che volano
  scoppia(b) {
    const G = this.regia, { x, y } = b, [scuro, medio, chiaro] = C.fuoco;
    Effetti.fai('esplode');
    this.luci.lampo(x, b.petto.y, ASPETTO.luci.ulti, 'rossa', 620);
    this.scossa(9);
    G.crepe(x, y + 2, 74, { quante: 9, dura: 900, colori: [0x14111c, medio] });
    G.onda(x, y, 130, [0xffffff, chiaro, scuro], { dura: 460, spesso: 10 });
    G.onda(x, b.petto.y, 58, [chiaro, scuro], { dura: 300, spesso: 8, schiaccia: 1 });
    G.bagliore(x, b.petto.y, 60, C.fuoco, { dura: 320, punte: 8 });
    G.sprizza(x, b.petto.y, { quanti: 26, colori: C.fuoco, forza: 300, dura: 760, misura: 4, suolo: y + 4 });
    G.polvere(x, y + 2, 56, C.polvere, { quanti: 10 });
  }
  // La vita tolta a uno torna ai suoi: un filo rosso da chi l'ha presa a chi la riceve
  async succhia(da, a) {
    filo(this.regia, da.petto, a.petto, 34, { dura: 420, tinte: C.sangue });
    await this.pausa(260);
    this.luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpo, 'verde', 420);
  }
  async evoca(chi) {
    Effetti.fai('evoca');
    this.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, this.tintaEvoca, 520);
    await chi.attacca();
  }

  /* Il colpo che arriva, uguale per tutti: scossa, lampo di luce, scintille che volano dalla parte opposta a chi colpisce e un passo indietro.
     spinge: no per i danni che non vengono da un colpo, come il fuoco o le ferite. critico: tutto si ferma per un attimo */
  impatto(b, { luce = 'calda', forte = false, critico = false, spinge = true } = {}) {
    const p = b.petto, G = this.regia, R = ASPETTO.regia.impatto, via = -b.verso, colori = C[R.colori[luce] || 'neutro'];
    if (b.vivo) b.colpito();
    this.luci.lampo(p.x, p.y, ASPETTO.luci[forte ? 'colpoForte' : 'colpo'], luce, forte ? 420 : 300);
    this.effetto('impatto', p.x, p.y);
    this.scossa(forte ? 4 : 2);
    if (!spinge) return;
    if (b.vivo && !this.fermi.matches) b.scarto = via * R.scarto[forte ? 1 : 0];
    G.sprizza(p.x, p.y, { quanti: forte ? 14 : 7, colori, forza: forte ? 260 : 170, verso: via > 0 ? -25 : -155, apertura: 100, dura: forte ? 520 : 380, misura: forte ? 4 : 3, suolo: b.y });
    if (!critico) return;
    G.onda(p.x, p.y, 52, [0xffd45a], { schiaccia: 1, dura: 300, spesso: 5 });
    G.pausa(R.prima).then(() => G.fermo(R.fermo));   // non subito: prima si deve vedere la lama
  }
  // Chi cade: i nemici si sfaldano, un boss si porta dietro tutta la stanza
  cade(a) {
    const G = this.regia, R = ASPETTO.regia.caduta, p = a.petto, capo = !a.eroe && ['capo', 'coppia', 'stampede', 'stampedeTre'].includes(a.posto.gruppo), colori = a.eroe ? C.neutro : R.colori;
    a.muori();
    G.sprizza(p.x, p.y, { quanti: capo ? 60 : a.eroe ? 8 : 22, colori, forza: capo ? 260 : 130, peso: -40, dura: capo ? 1200 : 800, misura: capo ? 5 : 3, sparsi: a.a.fianco });
    G.pausa(ASPETTO.regia.caduta.terra).then(() => G.polvere(a.x, a.y + 2, a.a.fianco * 1.8, C.polvere, { misura: capo ? 1.2 : 0.7, dura: 440, quanti: 8 }));
    if (!capo) return;
    this.scossa(12);
    G.bagliore(p.x, p.y, 110, C.oro, { dura: 520, punte: 8 });
    for (let i = 0; i < 3; i++) G.onda(a.x, a.y, 190, [0xffffff, 0xffd45a], { dura: 620, spesso: 12 - i * 3, dopo: i * 130 });
    G.pausa(110).then(() => G.fermo(R.fermo));
  }

  /* Una ulti: chi la lancia si presenta a tutto schermo, la stanza lascia il posto a un fondale e la scena è quella di coreografie.js.
     Finisce nell'istante del colpo; il fondale resta ancora un momento, così i danni si vedono lì sopra */
  async ulti(id, tutti, ids, bersagli, nome, m) {
    const G = this.regia, { fondale, scena } = ULTI[id] || ULTI.comune, tavola = { G, S: this, chi: tutti[0], tutti, b: bersagli[0], bersagli, m, k: R.comeUlti(this.partita.stato, id) };   // k: i suoi numeri, con il gear di chi c'è
    this.guarda('centro');
    G.muto = true;
    await G.presenta(nome, ids, () => fondale(G, tavola));
    const ospiti = tutti.filter(a => !a.vivo);   // Promessa mantenuta: chi è in panchina torna in campo solo per la scena
    for (const a of ospiti) { a.rialza(); a.sprite.setPosition(a.casa.x, a.casa.y); G.colonna(a.x, a.y + 2, 26, C.oro, { dura: 300 }); }
    await scena(tavola);
    for (const a of ospiti) { G.bagliore(a.x, a.petto.y, 24, C.oro, { dura: 300, punte: 6 }); a.sparisci(); }
    G.muto = false;
    G.resta(ASPETTO.regia.dopo);
  }
  // Il cuore di Promessa da bambini batte una volta sopra alla guida
  promessa(b) {
    const { x, y } = b.petto, G = this.regia;
    Effetti.fai('sblocca');
    G.metti('davanti', 760, (g, k) => cuore(g, x, y - 30, 17 * comparsa(k, 0.16, 0.8) * (1 + 0.12 * Math.sin(k * 24)), 0xd8432c, 0x3a6fd0));
    G.onda(b.x, b.y, 70, [0xffffff, 0xffd45a], { dura: 460, spesso: 7 });
    G.pulviscolo(b.x, b.y, { colori: [...C.rosso, ...C.blu], quanti: 12, alto: 60, dura: 800 });
  }
  // Big Bang: un punto di luce in mezzo ai nemici, un attimo di silenzio, poi tre anelli pieni che si allargano su tutti
  async bigBang(bersagli) {
    const { bigBang: B } = ASPETTO, x = Math.round(bersagli.reduce((t, b) => t + b.x, 0) / bersagli.length), y = Math.round(bersagli.reduce((t, b) => t + b.petto.y, 0) / bersagli.length);
    const seme = this.add.rectangle(x, y, 6, 6, B.colori[0]).setDepth(PIANI.sopraLuci);
    await this.muovi(seme, { scale: 2 }, B.attesa);
    seme.destroy();
    Effetti.fai('schianto'); Effetti.fai('esplode');
    this.scossa(B.scossa);
    this.luci.lampo(x, y, ASPETTO.luci.ulti, 'ulti', 1000);
    this.regia.bagliore(x, y, 130, C.oro, { dura: 460, punte: 8 });
    this.regia.sprizza(x, y, { quanti: 40, colori: B.colori, forza: 360, dura: 900, misura: 5 });
    this.regia.pausa(110).then(() => this.regia.fermo(90));
    const anelli = this.add.graphics().setDepth(PIANI.sopraLuci), stato = { r: 0 };
    const disegna = () => {
      anelli.clear();
      B.colori.forEach((c, i) => {
        const r = Math.round((stato.r - i * B.distanza) / 2) * 2;
        if (r > 0) anelli.lineStyle(B.spesso - i * 2, c, 1).strokeEllipse(x, y, r * 2, r * 1.3, 20);
      });
    };
    this.muovi(stato, { r: B.raggio, onUpdate: disegna }, B.dura, 'Cubic.easeOut').then(() => anelli.destroy());
    for (const b of bersagli) { this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'calda', 700); this.effetto('vampata', b.x, b.y - 26); this.effetto('onda', b.x, b.y); }
    await this.pausa(260);
  }
}
