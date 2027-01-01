/* PANNELLO: tutto ciò che si legge e si tocca durante uno scontro. Si ridisegna per intero a ogni cambio: sono poche decine di pezzi.
   Qui ci sono solo le zone che si toccano, l'ordine in cui si disegna e ciò che serve a tutti. Il resto è in scontro/, un file per pezzo:
   posti (dove sta ogni cosa), turni, testata, etichette, squadra, comandi, intenzioni, targhe. Come si aggiunge qualcosa è scritto in cima a ognuno e nel README. */
const ALTO_TURNO = 36;                        // un ritratto della barra dei turni, con il numero sotto
const TOCCO_DOPPIO = 220;                     // millisecondi: due tocchi più vicini di così sullo stesso pulsante sono uno solo, perché il secondo colpisce
class Pannello extends Mattoni {
  constructor(scena) {
    super(scena, PIANI.pannello);
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.gettoni = scena.add.container(0, 0).setDepth(PIANI.pannello + 2).setScrollFactor(0);   // la barra dei turni: a parte, perché scorre
    this.scorre = null;                       // lo spostamento in corso sulla barra
    this.totale = new Totale(this);
    this.nota = new Nota(scena, PIANI.pannello + 10);
    this.nota.fondo.setScrollFactor(0);
    this.nota.pezzi.setScrollFactor(0);
    this.parole = [];                         // le parole sottolineate del messaggio, con il loro riquadro
    this.targhe = new Map();                  // ciò che sta sopra e sotto a ogni personaggio in scena
    this.pulsa = true;
    scena.time.addEvent({ delay: 380, loop: true, callback: () => { this.pulsa = !this.pulsa; if (this.partita?.stato && this.vivo()) this.disegna(); } });
  }
  vivo() { return !!this.guida.voce || this.partita.bersagli().length || this.partita.mioTurno || this.listaUlti().some(({ id }) => !R.bloccoUlti(this.partita.stato, id)); }

  zona(x, y, l, a, tocca, sopra) {
    const z = this.scena.add.zone(x, y, l, a).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 5).setInteractive({ useHandCursor: true });
    z.on('pointerdown', tocca);
    if (sopra) {
      z.on('pointerover', p => { if (!p.wasTouch) sopra(true); });
      z.on('pointerout', p => { if (!p.wasTouch) sopra(false); });
    }
    return z;
  }
  // Una zona su un riquadro, o spenta se non c'è
  metti(z, posto) {
    z.input.enabled = !!posto;
    if (posto) z.setPosition(posto[0], posto[1]).setSize(posto[2], posto[3]);
  }
  // Il secondo tocco su una mossa già scelta la usa: un doppio clic scappato non deve bastare
  unTocco(che) {
    const ora = performance.now(), troppo = this.toccato?.che === che && ora - this.toccato.ora < TOCCO_DOPPIO;
    this.toccato = { che, ora };
    return !troppo;
  }

  // --- Zone che si toccano: restano ferme, cambia solo il disegno --------
  collega(partita) {
    const p = this.partita = partita, sei = [0, 1, 2, 3, 4, 5];
    this.zoneSkill = sei.map(i => {
      const id = () => this.mosse()[i];
      return this.zona(0, 0, 10, 10, () => id() && this.unTocco('mossa ' + i) && p.toccaPosto(i, id()), dentro => p.mioTurno && p.guardaSkill(dentro ? id() : null));
    });
    this.zoneEroi = sei.map(i => this.zona(0, 0, 10, 10, () => p.stato?.eroi[i] && p.toccaEroe(p.stato.eroi[i].id), dentro => this.punta(dentro ? p.stato?.eroi[i]?.id : null)));
    this.zoneUlti = Array.from({ length: 13 }, (_, i) => {   // John e Jane, una a testa e quelle in due
      const id = () => this.listaUlti()[i]?.id;
      return this.zona(0, 0, 10, 10, () => id() && this.unTocco('ulti ' + i) && p.toccaPropria(id()), dentro => p.guardaUlti(dentro ? id() : null));
    });
    this.zonaCambio = this.zona(0, 0, 10, 10, () => this.unTocco('cambio') && p.cambia());
    this.zonaBuff = this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => p.apriBuff());
    this.zonaPausa = this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => p.apriPausa());
    this.zonaAnnulla = this.zona(0, 0, 10, 10, () => Effetti.tocco(() => p.annulla()));
    this.zonaMessaggio = this.zona(0, 0, 10, 10, t => {
      const w = this.parole.find(w => t.x >= w.x && t.x < w.x + w.l && t.y >= w.y && t.y < w.y + w.a);
      if (w) this.spiega(w.id);
    });
    this.zonaTurni = this.zona(0, 0, 10, 10, () => p.turni.length && this.spiega('turni')).on('pointerout', () => this.punta(null));
    for (const mossa of ['pointerover', 'pointermove']) this.zonaTurni.on(mossa, t => { if (!t.wasTouch) this.punta(p.turni[this.turnoIn(t.x - this.zonaTurni.x)]?.id); });
    this.velo = this.zona(0, 0, 10, 10, () => this.chiudiNota()).setDepth(PIANI.pannello + 20);   // con una spiegazione aperta, un tocco ovunque la chiude
    this.velo.input.enabled = false;
    this.legenda = new Legenda(this);
    this.postiIntento = new Map();            // dove si leggono le intenzioni, in punti della stanza: li mette intenzioni.js, li usa la Guida
    this.postiStati = new Map();             // lo stesso per le strisce di stati sotto ai nemici: le mette targhe.js
    this.guida = new Guida(this);
    this.creaTasti();
    this.creaEtichette();
    this.disponi();
  }
  // Mette le zone dove le vuole il formato attuale
  disponi() {
    const F = this.scena.formato, M = F.messaggio, { skill: { posti, largo, alto }, schede } = this.comandi(), ulti = this.listaUlti();
    this.chiudiNota();
    this.interrompiTurni();
    this.velo.setSize(F.largo, F.alto);
    this.metti(this.zonaTurni, [...F.turni, this.postoTurno(D.generali.azioniInBarra + 1) - 3, ALTO_TURNO]);
    this.metti(this.zonaMessaggio, [M.x, M.y - 3, M.largo, M.righe * 14 + 6]);
    this.disponiMosse();
    this.disponiUlti(ulti);
    this.zoneEroi.forEach((z, i) => this.metti(z, schede[i] && [schede[i][0], schede[i][1] - 3, schede[i][2], schede[i][3] - POSTI.ulti]));
    this.disponiTasti();
    this.disegna();
  }
  disponiMosse() { if (!this.partita.stato) return; const { posti, largo, alto } = this.comandi().skill, quante = this.mosse().length; this.zoneSkill?.forEach((z, i) => this.metti(z, i < quante && posti[i] && [...posti[i], largo, alto])); if (this.zonaCambio) this.metti(this.zonaCambio, this.comandi().cambio); }   // a ogni disegno: con Promessa da bambini sono sei, e il pulsante per far agire l'altro va e viene
  disponiUlti(ulti = this.listaUlti()) { this.zoneUlti?.forEach((z, i) => this.metti(z, ulti[i] && (ulti[i].con ? ulti[i].posto : largaPerIlDito(ulti[i].posto)))); }   // a ogni disegno: quelle in due vanno e vengono
  // Durante l'introduzione di una zona c'è solo la stanza
  nascondi(si) {
    for (const o of [this.fondo, this.pezzi, this.gettoni]) o.setVisible(!si);
    this.legenda.nascondi(si);
    if (si) this.guida.pulisci();
    this.totale.togli();
    if (si) for (const { c, z } of this.targhe.values()) { c.setVisible(false); z.input.enabled = false; }
  }
  spiega(id) { this.nota.apri(id, this.partita); this.velo.input.enabled = true; }
  chiudiNota() { this.nota.chiudi(); this.velo.input.enabled = false; }

  // Su chi sta il mouse, in scena, sulla barra dei turni o sulle schede: si accende dappertutto, e dopo un attimo il foglio della legenda parla di lui
  punta(id = null) {
    if ((this.puntato || null) === (id || null)) return;
    this.puntato = id || null;
    this.attesa?.remove();
    this.letto = null;
    if (id) {
      this.partita.indica(id);
      this.attesa = this.scena.time.delayedCall(ASPETTO.legenda.attesa, () => { if (this.puntato === id && !this.scena.formato.legenda.inBasso) { this.letto = id; this.disegna(); } });
    }
    this.disegna();
  }
  // Di chi parla il foglio: chi è stato toccato, o chi ha il mouse sopra
  daLeggere() {
    const id = this.partita.dettagli || this.letto, u = id && this.partita.vista.get(id);
    return u && u.pv > 0 ? u : null;
  }

  // I posti di John e Jane, che hanno una ulti in due. Uno solo in campo non ce l'ha: la sua, se si è aperta, sta nella sua scheda come quella dei compagni
  coppia() {
    const { stato } = this.partita, due = stato && R.coppia(stato);
    return !due ? [0, 1] : due.length < 2 ? [] : due.map(e => stato.eroi.indexOf(e));
  }
  insieme() { return this.coppia().length > 0; }   // ci sono tutti e due
  comandi() { return postiScontro(this.scena.formato, this.partita.stato?.eroi.length || 2, this.coppia(), this.partita.stato ? this.mosse().length : 3, !!this.altroInTurno()); }
  // Con il turno in due, chi potrebbe agire al posto di chi si vede sui pulsanti. Resta anche dopo la mossa, così i pulsanti non si allargano e si stringono di continuo
  altroInTurno() { const { stato } = this.partita; return stato && R.altroDi(stato, this.chiMostra()); }
  // Di chi sono le mosse sui pulsanti: chi è di turno, o l'ultimo che ha agito, che può essere rimasto al villaggio
  chiMostra() {
    const { stato } = this.partita, id = stato.fase === 'azione' ? stato.attore : this.ultimoEroe, { eroi } = stato;
    const ci = eroi.filter(e => e.pv > 0 || e.panca), chi = ci.find(e => e.id === id) || ci.find(e => e.id === 'lei') || ci[0] || eroi[0];   // non chi è a terra
    return (chi.panca && eroi.find(e => e.unione)) || chi;   // chi è in panchina ha dato le sue mosse alla guida
  }
  mosse() {
    const { mazzo } = this.partita;
    if (mazzo) return this.partita.mescolate ? mazzo.ordine : mazzo.prima;   // coperte o no, ognuna al suo posto
    return R.mosseEroe(this.chiMostra());
  }

  // --- Disegno ---------------------------------------------------------
  disegna() {
    const p = this.partita, C = ASPETTO.colori, g = this.fondo, F = this.scena.formato;
    if (!p.stato?.eroi.every(e => p.vista.has(e.id))) return;   // una run caricata ma non ancora in scena
    if (p.stato.fase === 'azione') this.ultimoEroe = p.stato.attore;
    document.documentElement.lang = p.lingua;
    this.pulisci();
    if (F.cima) { g.fillStyle(C.fondo); g.fillRect(0, 0, F.largo, F.cima); g.fillStyle(C.bordo); g.fillRect(0, F.cima, F.largo, 1); }
    this.disegnaTurni();
    this.disponiTasti();                      // a ogni disegno: cambiando lingua cambiano larghezza
    this.disegnaPiano();
    this.disegnaPausa();
    this.disegnaTasti();
    this.disegnaEtichette();
    this.partita.appendeTabellone?.();        // a Ribalta, nella Stazione
    this.disponiMosse();
    this.disponiUlti();

    g.fillStyle(C.fondo); g.fillRect(0, F.scena + 1, F.largo, F.alto - F.scena - 1);
    g.fillStyle(C.bordo); g.fillRect(0, F.scena, F.largo, 1);
    this.disegnaMessaggio();
    this.disegnaSquadra();
    this.disegnaPunti();
    this.disegnaSkill();
    this.disegnaCambio();
    this.disegnaAnnulla();
    this.guida.disegna();
    this.legenda.disegna();
    this.disegnaTarghe();
    this.totale?.scansa();
    this.guida.cornici();
  }
  sfidato(id) { return [...this.partita.vista.values()].some(n => n.sfida && n.pv > 0 && n.mira === id); }
  // Una scritta con un bordo scuro attorno, per quando passa sopra a una barra
  orlata(su, x, y, testo, colore) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) su(x + dx, y + dy, testo, 0x14111c);
    su(x, y, testo, colore);
  }

  // Numeri che saltano fuori a ogni colpo
  numero(a, testo, colore, grande, giu = 0) {
    const scala = grande ? 3 : 2, bordo = Math.ceil(this.larga(testo) * scala / 2) + 3, sx = this.scena.formato.inquadra[0] + bordo, x = Math.round(Math.max(sx, Math.min(sx + this.scena.formato.largo - bordo * 2, a.x))), y = Math.round(a.y - a.a.piedi[1] - (a.eroe ? 14 : 48)) + giu;
    const libera = a.eroe ? -Infinity : this.liberaDa(a, x, y, bordo, scala), ora = this.scena.time.now;
    if (y >= libera) return this.scriviNumero(x, y, testo, colore, scala);
    // In orizzontale sta a sinistra del danno totale, che compare nello stesso momento; se così si allontana troppo da chi è stato colpito resta su di lui, sotto a quella targa
    const F = this.scena.formato, T = !F.cima && this.totale;
    let sotto = ora < this.abbassata?.fino ? this.abbassata.y : libera, da = Infinity;                   // due scritte spinte giù insieme vanno una sotto all'altra
    if (T) {
      const su = T.posto(0, 49)[1] + F.inquadra[1];
      if (sotto - 16 + 7 * scala > su) da = Math.min(T.sinistra(F, 0), T.dove?.[0] ?? Infinity) + F.inquadra[0] - bordo;   // con un altro nome in mezzo la targa sta più in basso, e sopra c'è posto
      if (x - da > 44) { da = Infinity; sotto = Math.max(sotto, su + 49 + 3 + 16 + 7 * scala); }
    }
    this.abbassata = { y: sotto + 11 * scala, fino: ora + 560 };
    this.scriviNumero(Math.max(sx, Math.min(x, da)), sotto, testo, colore, scala);
  }
  // Sopra ai nemici alti non c'è posto: in verticale c'è il foglio della Legenda, in orizzontale la testata. Una scritta che ci finirebbe dietro parte più in basso: sotto al foglio, o sotto alla vita. 16: quanto sale
  liberaDa({ x: suo }, x, y, mezzo, scala) {
    const { cima, tasti, legenda, inquadra: [ix, iy] = [0, 0] } = this.scena.formato, mezza = 16 + 7 * scala;
    if (!cima) {
      if (y - mezza >= iy + tasti + 28) return -Infinity;
      const targa = (this.nomiAdesso || []).filter(([X, Y, l]) => suo >= X && suo <= X + l).sort((a, b) => a[1] - b[1])[0];
      return targa ? targa[1] + targa[3] + 3 + mezza : -Infinity;
    }
    const r = !legenda?.inBasso && this.legenda?.riquadro;
    return r && x - mezzo - ix < r[0] + r[2] ? r[1] + r[3] + iy + mezza : -Infinity;
  }
  scriviNumero(x, y, testo, colore, scala) {
    const c = this.scena.add.container(x, y).setDepth(PIANI.scritte + 5);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) c.add(this.scritta(dx * scala, dy * scala, testo, 0x14111c, scala).setOrigin(0.5));
    c.add(this.scritta(0, 0, testo, colore, scala).setOrigin(0.5));
    this.scena.muovi(c, { y: y - 16 }, 260).then(() => this.scena.pausa(300)).then(() => c.destroy());
  }
}
