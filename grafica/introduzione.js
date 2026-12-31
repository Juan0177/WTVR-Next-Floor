/* INTRODUZIONE: la prima volta che si entra in una zona. La stanza è ancora vuota, il party parla, si legge un indizio e per un
   attimo si vede la sagoma del boss. Chi parla e quando compare la sagoma lo dice ASPETTO.introduzioni, le frasi sono in testi.js.
   Con lo stesso riquadro si raccontano l'ultimo pianerottolo e i finali (finale.js): ognuno dice che cosa leggere e, se c'è, quale quadro mettere dietro. */
class Introduzione extends Foglio {
  constructor(stanza) {
    super(stanza, PIANI.pannello + 30);
    this.stanza = stanza;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.velo = stanza.add.zone(0, 0, 10, 10).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 32).setInteractive();   // copre i comandi dello scontro
    this.velo.on('pointerdown', p => { const t = this.tocca(p.x, p.y); if (t) t.azione(); else this.avanti(); });
    this.velo.input.enabled = false;
    stanza.input.keyboard?.on('keydown', e => {
      if (!this.regione || e.repeat) return;
      if (e.key === 'Escape') this.salta(); else if (['Enter', ' ', 'z', 'Z', 'e', 'E'].includes(e.key)) this.avanti();
    });
    stanza.time.addEvent({ delay: ASPETTO.borgo.lettera, loop: true, callback: () => this.scrivi() });
  }

  // Finisce quando si è letto tutto o si è saltata. chiave: dove sono le frasi; titolo: la targa in alto; quadro: il disegno a tutto schermo, che arriva con la prima frase detta da nessuno; nomi: chi c'è dietro a una voce che non è un personaggio
  // Una voce può essere [chi, chiave]: la frase sta lì e non al suo posto nell'elenco, e le altre non cambiano numero
  async mostra(regione, partita, { voci, sagoma = {}, chiave = 'grafica.introduzioni.' + regione, titolo = () => partita.nomeRegione(regione), quadro = null, nomi = {} } = ASPETTO.introduzioni[regione]) {
    let detta = 0;
    const frasi = voci.map(v => (Array.isArray(v) ? v : [v, `${chiave}.${detta++}`]));
    Object.assign(this, { regione, partita, frasi, targa: titolo, quadro: null, nomi, battuta: null, saltata: false });
    this.velo.input.enabled = true;
    this.disponi();
    await this.attesa(700);
    for (let i = 0; i < frasi.length && !this.saltata; i++) {
      if (quadro && frasi[i][0] === 'narra') this.quadro = quadro;
      if (i === sagoma.prima) await this.compare(sagoma);
      if (this.saltata) break;
      await new Promise(fine => { this.battuta = { i, chi: this.chiParla(frasi[i][0]), lettere: 0, fine }; this.disponi(); });
      this.battuta = null;
    }
    this.sparisce();
    this.regione = null;
    this.velo.input.enabled = false;
    this.pulisci();
    this.dipinto?.destroy();
    this.dipinto = null;
  }
  attesa(ms) { return new Promise(fine => { this.interrompi = fine; this.stanza.time.delayedCall(ms, fine); }); }
  // Una scritta sul muro non ha un volto. Se una recluta non è nel party, la sua battuta la dice Jane: con parole sue, se quelle di prima non vanno bene per tutti
  chiParla(voce) {
    const id = this.nomi[voce] ?? voce;
    if (typeof id === 'function') return { nome: id };
    const eroe = D.personaggi[id] && (['lui', 'lei'].includes(id) || this.partita.stato.eroi.some(e => e.id === id) ? id : 'lei');   // John e Jane ci sono sempre, anche quando la run è finita
    return { eroe, manca: !!eroe && eroe !== id, nome: () => (eroe ? this.partita.nomeEroe(eroe) : this.partita.t('grafica.cose.' + id)) };
  }
  avanti() {
    const b = this.battuta;
    if (!b) return;
    if (!b.finita) { b.lettere = 1e4; return this.scrivi(); }
    b.fine();
  }
  salta() {
    this.saltata = true;
    this.interrompi?.();
    this.battuta?.fine();
  }

  // --- La sagoma del boss: tutta nera, con una luce alle spalle ---
  async compare({ mossa, contrario, luce, scossa, petali, vero }) {   // vero: non una sagoma, proprio lui, con quel disegno
    const { stanza } = this, tipo = vero || D.regioni[this.regione].capo, a = ASPETTO.unita[tipo], gira = a.guarda === 'destra', [x, y] = stanza.formato.posti.capo;
    this.capo = stanza.add.sprite(x, y, a.foglio).setFlipX(gira).setOrigin((gira ? a.largo - a.piedi[0] : a.piedi[0]) / a.largo, a.piedi[1] / a.alto).setDepth(PIANI.unita + y);
    if (!vero) this.capo.setTint(0x14111c).setTintMode(Phaser.TintModes.FILL);
    this.capo[contrario ? 'playReverse' : 'play'](chiaveAnim(tipo, mossa)).once('animationcomplete', () => this.capo?.play(chiaveAnim(tipo, 'fermo')));
    this.luce = stanza.luci.accendi(this.capo, ASPETTO.luci.colpoForte, luce, -Math.round(a.piedi[1] / 2));
    stanza.scossa(scossa);
    if (petali) stanza.petali();
    await this.attesa(1100);
  }
  sparisce() {
    this.capo?.destroy();
    this.stanza.luci.spegni(this.luce);
    this.capo = this.luce = null;
  }

  // --- Disegno ---------------------------------------------------------
  disponi() {                                 // anche quando cambia il formato, a scena in corso
    if (!this.regione) return;
    const F = this.stanza.formato, C = ASPETTO.colori, p = this.partita, b = this.battuta;
    this.velo.setSize(F.largo, F.alto);
    this.capo?.setPosition(...F.posti.capo);
    this.ripulisci(0, 0, F.largo);
    this.dipingi(F);
    if (!this.dipinto) {
      const su = this.quadro ? 0 : F.scena;   // un quadro che ancora non c'è è tutto scuro
      this.fondo.fillStyle(C.fondo); this.fondo.fillRect(0, su, F.largo, F.alto - su);
      if (su) { this.fondo.fillStyle(C.bordo); this.fondo.fillRect(0, su, F.largo, 1); }
    }
    const nome = this.targa()?.toUpperCase() ?? '', w = this.larga(nome) * 2 + 36, X = Math.floor((F.largo - w) / 2), Y = F.largo > F.alto ? 10 : 46;
    if (nome) { this.scheda(X, Y, w, 40, C.fondo, C.bordoVivo, this.fondo, 2); this.testo(X + 18, Y + 9, nome, C.oro, 2); }
    const salta = p.t('grafica.salta'), ls = this.larga(salta) + 28;
    this.bottone(F.largo - ls - 4, 4, ls, 32, salta, () => this.salta(), { tasto: 'menu' });
    if (!b) return;

    const righe = F.largo > F.alto ? 3 : 4, l = Math.min(F.largo - 12, 520), a = righe * 15 + 34, x = Math.floor((F.largo - l) / 2), y = this.quadro ? F.alto - a - 10 : F.scena + 12, lato = b.chi.eroe ? 62 : 0;
    this.scheda(x, y, l, a, C.scheda, C.testo, this.fondo, 2);
    if (lato) {
      const Y = y + Math.floor((a - 48) / 2);
      this.scheda(x + 10, Y, 48, 48, C.prato, C.oro, this.fondo, 2);
      this.ritratto(x + 10, Y, { tipo: b.chi.eroe, lato: 'eroi' }, 48).setScale(2);
    }
    const chi = b.chi.nome(), giu = chi ? 27 : 18;   // quando non parla nessuno le righe salgono
    if (chi) this.testo(x + 14 + lato, y + 9, chi, lato ? C.oro : C.tenue);
    const altra = b.chi.manca && TESTI[p.lingua].grafica.introduzioniSenza[this.regione]?.[b.i];
    b.righe = this.aCapo(p.t(altra ? `grafica.introduzioniSenza.${this.regione}.${b.i}` : this.frasi[b.i][1]), l - 28 - lato);
    b.scritte = b.righe.map((r, i) => this.testo(x + 14 + lato, y + giu + i * 15, '', C.testo));
    b.segno = [x + l - 18, y + a - 12];
    b.finita = false;
    this.scrivi(0);
  }
  // Il quadro copre tutto lo schermo a pixel interi: il suo fuoco sta al centro e ciò che avanza esce dai bordi
  dipingi(F) {
    this.dipinto?.destroy();
    this.dipinto = null;
    if (!this.quadro || !this.stanza.textures.exists(this.quadro)) return;
    const { largo, alto, fuoco: [x, y] } = ASPETTO.finali, scala = Math.max(1, Math.ceil(Math.max(F.largo / largo, F.alto / alto))), qui = (schermo, lato, punto) => Math.max(schermo - lato * scala, Math.min(0, Math.round(schermo / 2 - punto * scala)));
    this.dipinto = this.stanza.add.image(qui(F.largo, largo, x), qui(F.alto, alto, y), this.quadro).setOrigin(0).setScale(scala).setScrollFactor(0).setDepth(PIANI.pannello + 29);
  }
  scrivi(quante = 1) {
    const b = this.battuta;
    if (!b || b.finita) return;
    let n = b.lettere += quante;
    if (quante === 1 && n % 3 === 0) Effetti.parla(b.chi.eroe || undefined);   // una lettera su tre
    b.righe.forEach((r, i) => { b.scritte[i].setText(r.slice(0, Math.max(0, n))); n -= r.length; });
    b.finita = n >= 0;
    if (!b.finita) return;
    this.fondo.fillStyle(ASPETTO.colori.oro); // il triangolino: si può andare avanti
    for (let i = 0; i < 4; i++) this.fondo.fillRect(b.segno[0] + i, b.segno[1] + i, 8 - i * 2, 1);
  }
}
