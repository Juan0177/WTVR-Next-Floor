/* STANZA: sfondo, personaggi, luci ed effetti. Sa far vedere le cose, non sa perché succedono. */
const PIANI = { ombre: 5, unita: 10, vicino: 400, luci: 500, sopraLuci: 600, scritte: 700, pannello: 900 };

const chiaveAnim = (tipo, anim) => `${tipo}-${anim}`;
// Dove sta un eroe: chi non ha un posto suo prende quello di un compagno che non è venuto, a partire dall'ultimo dell'elenco e ognuno il suo
function postoEroe(posti, tipo, presenti) {
  const liberi = Object.keys(posti).reverse().filter(id => !presenti.includes(id) && (id !== 'quinto' || presenti.length > 4));
  return posti[tipo] || posti[liberi[presenti.filter(id => !posti[id]).indexOf(tipo)]];
}
const aspettoDi = tipo => ASPETTO.unita[tipo] || ASPETTO.unita.scheletro;   // chi non ha ancora uno sprite ne prende uno in prestito

// Un personaggio in scena
class Attore {
  constructor(stanza, u, posto) {
    this.stanza = stanza;
    this.tipo = u.tipo;
    this.a = aspettoDi(u.tipo);
    this.eroe = u.lato === 'eroi';
    this.posto = posto;                       // { gruppo, indice }: quale posizione occupa in "posti"
    posto = stanza.puntoDi(this);
    this.casa = { x: posto[0], y: posto[1] };
    const { largo, alto, piedi, guarda } = this.a;
    this.gira = (guarda === 'destra') !== this.eroe;
    this.ombra = stanza.add.ellipse(posto[0], posto[1], this.a.fianco * 1.8, this.a.fianco * 0.4, 0x1c1e30).setDepth(PIANI.ombre);
    this.sprite = stanza.add.sprite(posto[0], posto[1]).setFlipX(this.gira);
    this.sprite.setOrigin((this.gira ? largo - piedi[0] : piedi[0]) / largo, piedi[1] / alto);
    this.luce = this.eroe ? stanza.luci.accendi(this.sprite, ASPETTO.luci.eroe, 'calda', -20)
                          : stanza.luci.accendi(this.sprite, ASPETTO.luci.nemico.map(r => Math.round(r * this.a.fianco / 17)), 'spettrale', -20);
    this.luce.soloAlBuio = true;
    this.vivo = true;
    this.sprite.on('animationcomplete', a => { if (this.vivo && !a.key.endsWith('-fermo')) this.anima('fermo'); });
    this.anima('fermo');
    this.tingi();
    if (u.faseDue) this.infuriato();
    if (u.pv <= 0) this.muori(true);
  }
  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get verso() { return this.eroe ? 1 : -1; }
  get petto() { return { x: this.x, y: this.y - Math.round(this.a.piedi[1] * 0.45) }; }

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
  infuriato() { this.furioso = true; this.luce.soloAlBuio = false; this.luce.tinta = 'rossa'; this.luce.raggi = ASPETTO.luci.infuriato; }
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
  }
  async vai(x, y, ms) {
    await this.stanza.muovi(this.sprite, { x, y }, ms);
  }
  // Chi è fermo al suo posto si sposta subito; chi sta attaccando ci torna alla fine della mossa
  spostaCasa([x, y]) {
    const fermo = !this.vivo || (this.x === this.casa.x && this.y === this.casa.y);
    this.casa = { x, y };
    if (fermo) this.sprite.setPosition(x, y);
  }
  // Lo scudo di luce dei nemici dell'Osservatorio: un cerchio d'oro attorno a chi ce l'ha
  proteggi(si) {
    if (!si) { this.cupola?.setVisible(false); return; }
    if (!this.cupola) {
      const g = this.cupola = this.stanza.add.graphics(), rx = this.a.fianco + 12, ry = Math.round(this.a.piedi[1] * 0.62);
      for (const [colore, r] of [[0x8a5a1c, 2], [0xffd45a, 1], [0xffd45a, 0], [0xfff6d0, -1]]) {
        g.fillStyle(colore);
        for (let k = 0; k < 720; k++) { const a = k * Math.PI / 360; if (r >= 0 || (k > 435 && k < 600)) g.fillRect(Math.round(Math.cos(a) * (rx + r)), Math.round(Math.sin(a) * (ry + r)), 1, 1); }
      }
    }
    this.cupola.setVisible(true);
    this.seguiCupola();
  }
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
  segui() {                                   // l'ombra e la profondità stanno dietro allo sprite
    this.ombra.setPosition(Math.round(this.x), this.y);
    this.sprite.setDepth(PIANI.unita + this.y);
    if (this.cupola?.visible) this.seguiCupola();
    if (this.faro?.visible) this.seguiFaro();
  }
  async rientra() {
    if (this.vivo && (this.x !== this.casa.x || this.y !== this.casa.y)) await this.vai(this.casa.x, this.casa.y, 170);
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
    this.stanza.luci.spegni(this.luce);
  }
  // Chi era a terra e viene curato torna in piedi
  rialza() {
    this.vivo = true;
    this.anima('fermo');
    this.ombra.setVisible(true);
    this.stanza.luci.accese.add(this.luce);
  }
  distruggi() {
    this.stanza.luci.spegni(this.luce);
    this.ombra.destroy();
    this.cupola?.destroy();
    this.faro?.destroy();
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
    this.sguardo = { x: 0 };
    this.creaTrame();

    this.strati = ASPETTO.sfondo.map(s => this.add.image(0, s.y, Object.values(s.fogli)[0]).setOrigin(0).setScrollFactor(s.segue, 1).setDepth(s.sopra ? PIANI.vicino : 0));
    // Le sagome in primo piano sono due metà: ognuna resta attaccata al suo lato dello schermo
    this.vicino = this.strati.at(-1);
    this.altroLato = this.add.image(0, this.vicino.y, this.vicino.texture.key).setOrigin(0).setScrollFactor(this.vicino.scrollFactorX, 1).setDepth(PIANI.vicino);
    this.luci = new Luci(this, PIANI.luci);
    this.creaTorcia();
    this.creaPolvere();
    this.pannello = new Pannello(this);
    this.partita = new Partita(this, this.pannello);
    this.introduzione = new Introduzione(this);
    this.parata = new Parata(this);
    this.qte = new Qte(this);
    this.inquadra();
  }

  // Cambia tra orizzontale e verticale, anche a scontro in corso
  cambiaFormato(formato) {
    if (formato === this.formato) return;
    this.formato = formato;
    this.luci.misura(formato);
    this.inquadra();
    for (const a of this.attori.values()) a.spostaCasa(this.puntoDi(a));
    this.trono?.setPosition(...formato.posti.trono);
    this.pannello.disponi();
    this.introduzione.disponi();
    this.parata.disegna();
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

  creaTrame() {
    for (const [tipo, a] of Object.entries(ASPETTO.unita))
      for (const [nome, an] of Object.entries(a.animazioni)) {
        const foglio = an.foglio || a.foglio;
        this.anims.create({
          key: chiaveAnim(tipo, nome), frameRate: an.fps, repeat: an.ripeti ? -1 : 0,
          frames: this.anims.generateFrameNumbers(foglio, { start: an.da, end: an.da + an.quanti - 1 }),
        });
      }
    for (const [nome, e] of Object.entries(ASPETTO.effetti))
      this.anims.create({ key: nome, frameRate: e.fps, repeat: e.ripeti ? -1 : 0, frames: this.anims.generateFrameNumbers(e.foglio) });
    for (const a of Object.values(ASPETTO.unita)) {
      const t = this.textures.get(a.foglio);
      if (!t.has('testa')) t.add('testa', 0, ...a.testa);
    }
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
    this.qte.scorri(passo);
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
    this.cameras.main.setScroll(vx + Math.round(this.sguardo.x) + (k ? Phaser.Math.Between(-k, k) : 0), vy + (k ? Phaser.Math.Between(-k, k) : 0));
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
    for (const a of this.attori.values()) a.distruggi();
    this.attori.clear();
    this.trono?.destroy();
    this.trono = null;
  }
  // Il trono di un boss che si fa sostituire: compare vuoto, poi ci si siede. Resta lì anche quando si rialza
  mettiTrono(tipo) {
    const a = aspettoDi(aspettoDi(tipo).trono), [x, y] = this.formato.posti.trono;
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
    const a = this.entra(u, 'capo');
    if (this.trono) a.sprite.setPosition(this.trono.x - 20, this.trono.y + 1);
    return a;
  }
  // gruppo: quale elenco di "posti" usare. Chi arriva dopo prende il primo posto libero, anche quello di un caduto
  entra(u, gruppo) {
    const occupati = [...this.attori].filter(([, a]) => a.posto.gruppo === gruppo);
    let indice = 0;
    while (occupati.some(([, a]) => a.vivo && a.posto.indice === indice)) indice++;
    for (const [id, a] of occupati) if (gruppo !== 'eroi' && a.posto.indice === indice) { a.distruggi(); this.attori.delete(id); }
    const a = new Attore(this, u, { gruppo, indice });
    this.attori.set(u.id, a);
    return a;
  }
  puntoDi({ tipo, posto: { gruppo, indice } }) {
    const p = this.formato.posti;
    if (gruppo === 'eroi') return postoEroe(p.eroi, tipo, this.partita.stato.eroi.map(e => e.id));
    if (gruppo === 'capo' || gruppo === 'trono') return p[gruppo];
    const lista = gruppo === 'coppia' ? p.coppia : gruppo === 'evocati' ? p.evocati : p.nemici[gruppo - 1];
    return lista[indice % lista.length];
  }
  // ombre: al cimitero la stanza è quella del boss, ma di notte, e i nemici hanno il colore delle ombre
  ambiente(regione, piano, ombre = false) {
    const { piani, ...r } = ASPETTO.ambienti[regione], a = { ...r, ...piani[piano], ...(ombre && ASPETTO.ambienteOmbre) };
    this.tintaNemici = ombre ? a.nemici : null;
    this.luci.buio = this.buio = a.buio;
    this.torcia.tinta = a.torcia;
    this.tintaEvoca = a.evoca;
    this.luci.giorno = this.giorno = !!a.giorno;
    this.luci.accese[this.giorno ? 'delete' : 'add'](this.torcia);
    for (const o of [this.fiamma, ...this.braci.map(b => b.o)]) o.setVisible(!this.giorno);
    const grani = a.grani || ASPETTO.polvere.colori;
    this.grani.forEach((g, i) => g.o.setFillStyle(grani[i % grani.length]));
    ASPETTO.sfondo.forEach((s, i) => this.strati[i].setTexture(s.fogli[regione]));
    this.altroLato.setTexture(this.vicino.texture.key);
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

  // Arriva accanto al bersaglio e colpisce
  async mischia(chi, b) {
    await chi.vai(b.x - chi.verso * (chi.a.fianco + b.a.fianco), b.y + 1, 200);
    await chi.attacca();
    Effetti.fai('fendente');
  }

  async tiro(chi, b, m) {
    await chi.attacca();
    Effetti.fai('freccia');
    const { largo, piedi, bocca } = chi.a, [bx, by] = bocca || [largo * 0.8, piedi[1] / 2];
    const da = { x: chi.x + (bx - piedi[0]) * chi.verso, y: chi.y - piedi[1] + by }, a = b.petto;
    const nome = chi.a.proiettile || 'freccia', tinta = m.tinta || chi.a.tinta;
    const f = this.add.sprite(da.x, da.y, ASPETTO.effetti[nome].foglio).setDepth(PIANI.sopraLuci).setFlipX(chi.verso < 0).play(nome);
    if (tinta) f.setTint(tinta);
    f.setRotation(Math.atan2((a.y - da.y) * chi.verso, Math.abs(a.x - da.x)));
    const luce = this.luci.accendi(f, ASPETTO.luci.freccia, m.luce);
    await this.muovi(f, { x: a.x - chi.verso * 6, y: a.y }, Math.abs(a.x - da.x) * 0.75, 'Linear');
    this.luci.spegni(luce);
    f.destroy();
  }

  async spazzata(chi, bersagli) {
    const cx = bersagli.reduce((t, b) => t + b.x, 0) / bersagli.length, cy = bersagli.reduce((t, b) => t + b.y, 0) / bersagli.length;
    const vicino = chi.eroe ? Math.min(...bersagli.map(b => b.x - b.a.fianco)) - 27 : Math.max(...bersagli.map(b => b.x + b.a.fianco)) + 27;
    await chi.vai(vicino, cy, 220);
    await chi.attacca();
    Effetti.fai('giro');
    this.luci.lampo(cx, cy - 20, ASPETTO.luci.colpoForte, 'calda', 420);
    this.effetto('spazzata', cx, cy - 12);
    this.scossa(3);
  }

  // La Sacerdotessa e il negromante alzano il bastone e la luce scende su chi aiutano
  async aiuto(chi, b, { luce, segno }) {
    await chi.attacca();
    Effetti.fai('luce');
    this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, luce, 520);
    if (segno) this.effetto(segno, b.x, b.y - 26);
    else if (luce === 'calda') this.effetto('impatto', b.x, b.petto.y - 14);
  }
  // Il Guardiano di pietra pianta i pugni a terra: non va da nessuna parte e non attacca
  async posa(chi, { luce, segno, scossa }) {
    Effetti.fai('posa');
    this.scossa(scossa);
    this.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, luce, 520);
    await this.effetto(segno, chi.x, chi.y - 26);
  }
  // Il fuoco sale sotto a ogni bersaglio, uno dopo l'altro
  async vampata(chi, bersagli, { luce, forte }) {
    await chi.attacca();
    Effetti.fai('fiamma');
    this.scossa(forte ? 7 : 4);
    this.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, luce, 500);
    for (const b of bersagli) {
      this.luci.lampo(b.x, b.petto.y, ASPETTO.luci[forte ? 'colpoForte' : 'colpo'], 'calda', 500);
      this.effetto('vampata', b.x, b.y - 26);
      await this.pausa(90);
    }
    await this.pausa(120);
  }
  // Il vetro, i tizzoni del Fuochista o un sacco di sabbia cadono su ogni bersaglio, uno dopo l'altro
  async schegge(chi, bersagli, { luce, forte, segno = 'schegge', suono = 'schegge' }) {
    await chi.attacca();
    Effetti.fai(suono);
    for (const b of bersagli) {
      this.luci.lampo(b.x, b.petto.y, ASPETTO.luci[forte ? 'colpoForte' : 'colpo'], luce, 450);
      this.effetto(segno, b.x, b.y - 30);
      await this.pausa(forte ? 110 : 80);
    }
    this.scossa(forte ? 6 : 2);
    await this.pausa(170);
  }
  async rete(chi, b, { luce }) {
    await chi.attacca();
    Effetti.fai('rete');
    this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, luce, 300);
    this.effetto('rete', b.x, b.y - 22);
    await this.pausa(230);
  }
  // Il verdetto: chi lo chiede alza l'arma, e la risposta degli spalti cade su tutti
  async boato(chi, bersagli, { luce }) {
    await chi.attacca();
    Effetti.fai('folla');
    this.scossa(8);
    this.petali();
    for (const b of bersagli) { this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, luce, 500); this.effetto('onda', b.x, b.y); }
    await this.pausa(160);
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
    this.effetto('onda', b.x, b.y);
    this.scossa(4);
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
  async evoca(chi) {
    Effetti.fai('evoca');
    this.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, this.tintaEvoca, 520);
    await chi.attacca();
  }

  // Il colpo che arriva, uguale per tutti: scossa, lampo di luce, scintilla
  impatto(b, { luce = 'calda', forte = false } = {}) {
    const p = b.petto;
    if (b.vivo) b.colpito();
    this.luci.lampo(p.x, p.y, ASPETTO.luci[forte ? 'colpoForte' : 'colpo'], luce, forte ? 420 : 300);
    this.effetto('impatto', p.x, p.y);
    this.scossa(forte ? 4 : 2);
  }

  /* Fuoco incrociato: la stanza si spegne, passa la fascia con il nome, John scatta mentre Jane tira,
     e i due colpi si incontrano sul bersaglio. Finisce nell'istante dell'impatto. */
  // Le ulti senza un bersaglio da scegliere: la stanza si spegne, poi la luce arriva su tutti insieme.
  // segno: l'effetto su ognuno. vicini: chi la lancia si mette schiena contro schiena
  async ultiCorale(chi, ids, bersagli, nome, { luce, scossa, segno = 'onda', vicini }) {
    const torcia = this.torcia.forza;
    this.luci.buio = ASPETTO.luci.buioUlti;
    this.luci.giorno = false;
    this.torcia.forza = 0.45;
    this.guarda('centro');
    await this.fascia(nome, ids);
    if (vicini) {
      const x = Math.round(chi.reduce((t, a) => t + a.x, 0) / chi.length), y = Math.max(...chi.map(a => a.y));
      await Promise.all(chi.map((a, i) => a.vai(x + (i ? -14 : 14), y, 200)));
    }
    await Promise.all(chi.map(a => a.attacca()));
    for (const a of chi) this.luci.lampo(a.x, a.petto.y, ASPETTO.luci.ulti, 'ulti', 900);
    if (scossa) this.scossa(scossa);
    Effetti.fai(scossa ? 'schianto' : 'luce');
    for (const b of bersagli) { this.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, luce, 700); this.effetto(segno, b.x, segno === 'onda' ? b.y : b.petto.y); }
    this.time.delayedCall(700 / this.rapidita, () => { this.luci.buio = this.buio; this.luci.giorno = this.giorno; this.torcia.forza = torcia; });
    await this.pausa(200);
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
  async fuocoIncrociato(lui, lei, b, nome) {
    const torcia = this.torcia.forza;
    this.luci.buio = ASPETTO.luci.buioUlti;
    this.luci.giorno = false;
    this.torcia.forza = 0.45;
    this.guarda('centro');
    await this.fascia(nome);
    const tira = this.tiro(lei, b, { luce: 'fredda', tinta: 0x9fd8ff });
    await lui.vai(b.x - b.a.fianco - 53, b.y + 1, 170);
    await Promise.all([lui.attacca(), tira]);
    lui.vai(b.x + 40, b.y + 1, 110);          // attraversa il bersaglio
    const p = b.petto;
    this.luci.lampo(p.x, p.y, ASPETTO.luci.ulti, 'ulti', 900);
    Effetti.fai('schianto');
    this.effetto('incrocio', p.x, p.y);
    this.effetto('onda', b.x, b.y);
    this.scossa(8);
    this.time.delayedCall(700 / this.rapidita, () => { this.luci.buio = this.buio; this.luci.giorno = this.giorno; this.torcia.forza = torcia; });
    await this.pausa(160);
  }

  // Due fasce piene che entrano dai lati, con i ritratti e il nome della mossa
  // chi: uno per metà della fascia; con un personaggio solo la fascia è tutta sua
  async fascia(nome, chi = ['lui', 'lei']) {
    Effetti.fai('ulti', { storto: 0 });
    const { largo, fascia: { y, scala, ritratto } } = this.formato, c = this.add.container(0, 0).setScrollFactor(0).setDepth(PIANI.scritte);
    const meta = (colore, id, da, yy) => {
      const g = this.add.container(da, yy);
      g.add(this.add.rectangle(0, 0, largo, 36, colore).setOrigin(0));
      g.add(this.add.rectangle(0, da < 0 ? 0 : 34, largo, 2, 0xffffff).setOrigin(0));
      if (id) g.add(this.add.image(da < 0 ? ritratto : largo - ritratto, 36, ASPETTO.unita[id].foglio, 'testa').setOrigin(0.5, 1).setScale(da < 0 ? 2 : -2, 2).setCrop(0, 0, 20, 18));
      c.add(g);
      return g;
    };
    const solo = chi.length < 2 && Phaser.Display.Color.HexStringToColor(D.personaggi[chi[0]].colore).color;
    const su = meta(solo || 0xb9482f, chi[0], -largo, y), giu = meta(solo || 0x2f5fae, chi[1], largo, y + 36);
    await Promise.all([this.muovi(su, { x: 0 }, 180), this.muovi(giu, { x: 0 }, 180)]);
    const t = this.pannello.scritta(largo / 2, y + 36, nome, 0xffffff, scala).setOrigin(0.5);
    const ombra = this.pannello.scritta(largo / 2 + scala, y + 36 + scala, nome, 0x14111c, scala).setOrigin(0.5);
    c.add([ombra, t]);
    await this.pausa(520);
    t.destroy(); ombra.destroy();
    await Promise.all([this.muovi(su, { x: largo }, 130), this.muovi(giu, { x: -largo }, 130)]);
    c.destroy();
  }
}
