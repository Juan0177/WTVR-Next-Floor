/* QTE: il richiamo che entra di lato quando si tocca una ulti e resta finché non parte. Un anello si chiude attorno al ritratto di chi la lancia.
   Non decide nulla: guarda quale ulti ha scelto o prenotato la partita, e se ne va quando parte o quando si annulla. */
class Qte extends Mattoni {
  constructor(stanza) {
    super(stanza, PIANI.scritte - 10);        // sopra ai personaggi, sotto alle intenzioni dei nemici e alla fascia con il nome della ulti
    this.stanza = stanza;
    this.anelli = stanza.add.graphics().setDepth(PIANI.scritte - 9.5);   // sopra alla targa, sotto a ritratti e nome
    for (const o of [this.fondo, this.pezzi, this.anelli]) o.setScrollFactor(0);
    this.mossa = null;                        // la ulti che si vede
    this.stato = null;                        // entra, resta, parte (è stata usata), esce (è stata annullata)
    this.passati = 0;
  }
  // La ulti toccata e non ancora usata
  static attesa(p) {
    if (!p.stato || !['azione', 'avanza', 'parata'].includes(p.stato.fase)) return null;
    return p.ultiChiesta || (D.ulti[p.scelta] ? p.scelta : null);
  }
  // L'evento della ulti: la partita la sta lanciando adesso
  lancia(id) { if (this.mossa === id && this.stato !== 'esce') this.passa('parte'); }
  passa(stato) { this.stato = stato; this.passati = 0; }
  togli() { this.mossa = this.stato = null; this.pulisci(); this.anelli.clear(); }

  scorri(passo) {
    const p = this.stanza.partita, attesa = Qte.attesa(p), { tempi } = ASPETTO.qte;
    if (attesa && attesa !== this.mossa) {
      this.mossa = attesa;
      this.passa('entra');
      this.scrivi();
      Effetti.fai('prenota', { storto: 0 });
    } else if (attesa && (this.stato === 'esce' || this.stato === 'parte')) this.passa('entra');
    else if (!attesa && (this.stato === 'entra' || this.stato === 'resta')) this.passa('esce');
    if (!this.mossa) return;
    this.passati += Math.min(50, passo) * (this.stato === 'parte' ? this.stanza.rapidita : 1);
    if (this.stato === 'entra' && this.passati >= tempi.entra) this.passa('resta');
    if ((this.stato === 'esce' || this.stato === 'parte') && this.passati >= tempi[this.stato]) return this.togli();
    this.muovi();
  }

  // --- Disegno: la targa si disegna una volta e scorre; l'anello cambia a scatti ---
  chi() { const { di } = D.ulti[this.mossa]; return di ? [di] : ['lui', 'lei']; }
  misure() {
    const A = ASPETTO.qte, { qte: [x, , massimo] } = this.stanza.formato, y = this.y ?? this.stanza.formato.qte[1], p = this.stanza.partita;
    const centri = this.chi().map((_, i) => x + A.raggio + A.gioco + i * A.passo), testo = centri.at(-1) + A.raggio + 8, largo = nome => testo + this.larga(nome) + 10 - x;
    // Se il nome non ci sta si usa quello breve, e senza nemmeno quello bastano i ritratti: il nome è anche nel messaggio
    const nome = [p.nomeMossa(this.mossa), TESTI[p.lingua].ulti[this.mossa].breve].find(n => n && largo(n) <= massimo) || '';
    return { x, y, nome, centri, testo, largo: largo(nome), mezzo: y + A.alta / 2 };
  }
  // Una riga alla volta, a pixel interi: nessun bordo sfumato
  disco(g, cx, cy, r, colore) {
    g.fillStyle(colore);
    for (let y = -r; y <= r; y++) { const l = Math.round(Math.sqrt((r + 0.4) ** 2 - y * y)); g.fillRect(cx - l, cy + y, l * 2 + 1, 1); }
  }
  anello(g, cx, cy, r, spesso, colore) {
    g.fillStyle(colore);
    const mezza = (raggio, y) => (Math.abs(y) > raggio ? -1 : Math.round(Math.sqrt((raggio + 0.4) ** 2 - y * y)));
    for (let y = -r; y <= r; y++) {
      const fuori = mezza(r, y), dentro = mezza(r - spesso, y);
      if (dentro < 0) g.fillRect(cx - fuori, cy + y, fuori * 2 + 1, 1);
      else for (const x of [cx - fuori, cx + dentro + 1]) g.fillRect(x, cy + y, fuori - dentro, 1);
    }
  }
  scrivi() {
    this.pulisci();
    const { qte: [, su], scena } = this.stanza.formato, { alta } = ASPETTO.qte, legenda = this.stanza.partita.pannello?.legenda.sotto;
    this.y = legenda ? Math.max(su, Math.min(scena - alta - 10, legenda + 10)) : su;   // sotto alla legenda, se è aperta
    const p = this.stanza.partita, A = ASPETTO.qte, C = ASPETTO.colori, g = this.fondo, { x, y, nome, centri, testo, largo, mezzo } = this.misure(), chi = this.chi();
    this.lingua = p.lingua;
    // La punta a destra: ogni riga un po' più corta, più ci si allontana dal centro
    const riga = (i, colore, m) => { g.fillStyle(colore); g.fillRect(x, y + i, largo - Math.floor(Math.abs(i - A.alta / 2 + 0.5) / 2) - m, 1); };
    for (let i = 0; i < A.alta; i++) {
      const bordo = i < 2 || i >= A.alta - 2;
      riga(i, C.bordoVivo, 0);
      if (!bordo) riga(i, this.colore({ tipo: chi[Math.floor(i * chi.length / A.alta)] }), 3);   // John sopra e Jane sotto, come nella fascia
    }
    chi.forEach((tipo, i) => {
      this.disco(g, centri[i], mezzo, A.raggio, C.fondo);
      this.ritratto(centri[i] - 10, mezzo - 10, { tipo, lato: 'eroi' }).setScale(A.scala);
    });
    if (!nome) return;
    this.testo(testo + 1, mezzo - 5, nome, 0x14111c);
    this.testo(testo, mezzo - 6, nome);
  }
  muovi() {
    const p = this.stanza.partita, A = ASPETTO.qte, C = ASPETTO.colori, g = this.anelli, { stato, passati } = this, { tempi } = A;
    if (this.lingua !== p.lingua) this.scrivi();
    const { x, largo, centri, mezzo } = this.misure(), fermo = this.stanza.fermi.matches;
    // Entra e se ne va di lato; quando la ulti parte resta un attimo, lampeggia e corre via
    const fuori = stato === 'entra' ? (1 - passati / tempi.entra) ** 2 : stato === 'esce' ? passati / tempi.esce : stato === 'parte' ? Math.max(0, passati / tempi.parte * 2 - 1) : 0;
    const dx = fermo ? 0 : -Math.round((x + largo) * Math.min(1, fuori));
    for (const o of [this.fondo, this.pezzi, g]) o.x = dx;
    g.clear();
    if (stato === 'parte') {
      const r = A.raggio + 2 + Math.round(Math.min(1, passati / tempi.parte * 2) * 22);
      for (const cx of centri) this.anello(g, cx, mezzo, r, 3, C.testo);
      return;
    }
    // Il giro dell'anello: si stringe a scatti fino al ritratto, poi lo accende per un momento
    const scatto = Math.floor(this.stanza.time.now / tempi.scatto) % (A.scatti + A.acceso), chiuso = fermo || scatto >= A.scatti;
    for (const cx of centri) {
      this.anello(g, cx, mezzo, A.raggio + 1, 2, chiuso ? C.testo : C.bordoVivo);
      if (!chiuso) this.anello(g, cx, mezzo, A.raggio + 2 + (A.scatti - scatto) * A.stringe, 2, C.testo);
    }
  }
}
