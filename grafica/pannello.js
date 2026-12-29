/* PANNELLO: tutto ciò che si legge e si tocca. Si ridisegna per intero a ogni cambio: sono poche decine di pezzi. */
const ESITI = { rompe: 'scudoRompe', critico: 'scudoCritico', regge: 'scudoRegge', cade: 'cadeColpo', rinasce: 'siCurera', immune: 'immune' };   // come si dice R.esitoColpo
const BARRA_NEMICO = 13;                      // altezza della barra dei nemici: ci sta dentro il numero
const ALTO_TURNO = 36;                        // un ritratto della barra dei turni, con il numero sotto
class Pannello extends Mattoni {
  constructor(scena) {
    super(scena, PIANI.pannello);
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.gettoni = scena.add.container(0, 0).setDepth(PIANI.pannello + 2).setScrollFactor(0);   // la barra dei turni: a parte, perché scorre
    this.scorre = null;                       // lo spostamento in corso sulla barra
    this.nota = new Nota(scena, PIANI.pannello + 10);
    this.nota.fondo.setScrollFactor(0);
    this.nota.pezzi.setScrollFactor(0);
    this.parole = [];                         // le parole sottolineate del messaggio, con il loro riquadro
    this.targhe = new Map();                  // ciò che sta sopra e sotto a ogni personaggio in scena
    this.pulsa = true;
    scena.time.addEvent({ delay: 380, loop: true, callback: () => { this.pulsa = !this.pulsa; if (this.partita?.stato && this.vivo()) this.disegna(); } });
  }
  vivo() { return this.partita.bersagli().length || this.ultiPronta() || this.compagni().some(e => !R.bloccoUlti(this.partita.stato, R.ultiScelta(e))) || this.partita.mioTurno; }
  // Chi ha una ulti sua, e dove stanno i pulsanti: quelli piccoli tolgono spazio a quello di John e Jane, di lato se è largo e sotto se è alto
  compagni() { return this.partita.stato?.eroi.filter(e => R.ultiScelta(e)) || []; }
  postiUlti() {
    const [x, y, l, a] = this.comandi().ulti, n = this.compagni().length, largo = n > 3 ? 52 : 62, alto = 28;
    if (!this.insieme()) {                   // la seconda squadra non ha una ulti insieme: i riquadri prendono tutto il posto
      const colonne = l > a * 3 ? n : Math.min(n, 3), righe = Math.ceil(n / (colonne || 1)), uno = Math.floor((l - (colonne - 1) * 4) / colonne), alta = Math.floor((a - (righe - 1) * 4) / righe);
      return { grande: null, piccoli: Array.from({ length: n }, (_, i) => [x + (i % colonne) * (uno + 4), y + Math.floor(i / colonne) * (alta + 4), uno, alta]) };
    }
    if (!n) return { grande: [x, y, l, a], piccoli: [] };
    if (l > a * 3) return { grande: [x, y, l - n * (largo + 4), a], piccoli: Array.from({ length: n }, (_, i) => [x + l - (n - i) * (largo + 4) + 4, y, largo, a]) };
    const mezzo = Math.floor((l - (n - 1) * 4) / n);
    return { grande: [x, y, l, a - alto - 4], piccoli: Array.from({ length: n }, (_, i) => [x + i * (mezzo + 4), y + a - alto, mezzo, alto]) };
  }
  insieme() { return !this.partita.stato || R.coppia(this.partita.stato).length > 0; }   // ci sono John e Jane
  // Le ulti che si possono toccare, nell'ordine dei tasti
  listaUlti() { return [...(this.insieme() ? [{ id: this.partita.ulti, zona: this.zonaUlti }] : []), ...this.compagni().map((e, i) => ({ id: R.ultiScelta(e), zona: this.zoneProprie[i] }))]; }
  ultiPronta() { return this.insieme() && this.partita.energia >= D.ulti[this.partita.ulti].energia; }

  zona(x, y, l, a, tocca, sopra) {
    const z = this.scena.add.zone(x, y, l, a).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 5).setInteractive({ useHandCursor: true });
    z.on('pointerdown', tocca);
    if (sopra) {
      z.on('pointerover', p => { if (!p.wasTouch) sopra(true); });
      z.on('pointerout', p => { if (!p.wasTouch) sopra(false); });
    }
    return z;
  }

  // --- Zone che si toccano: restano ferme, cambia solo il disegno --------
  collega(partita) {
    const p = this.partita = partita;
    this.zoneSkill = [0, 1, 2].map(i => {
      const id = () => this.mosse()[i];
      return this.zona(0, 0, 10, 10, () => id() && p.toccaPosto(i, id()), dentro => p.mioTurno && p.guardaSkill(dentro ? id() : null));
    });
    this.zonaUlti = this.zona(0, 0, 10, 10, () => p.toccaUlti());
    this.zoneProprie = [0, 1, 2, 3, 4, 5].map(i => this.zona(0, 0, 10, 10, () => { const e = this.compagni()[i]; if (e) p.toccaPropria(R.ultiScelta(e)); }));
    this.zonaBuff = this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => p.apriBuff());
    this.zonaPausa = this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => p.apriPausa());
    this.zoneEroi = [0, 1, 2, 3, 4, 5].map(i => this.zona(0, 0, 10, 10, () => p.stato?.eroi[i] && p.toccaEroe(p.stato.eroi[i].id)));
    this.zonaMessaggio = this.zona(0, 0, 10, 10, t => {
      const w = this.parole.find(w => t.x >= w.x && t.x < w.x + w.l && t.y >= w.y && t.y < w.y + w.a);
      if (!w) return;
      this.nota.apri(w.id, p);
      this.velo.input.enabled = true;
    });
    this.zonaFavore = this.zona(0, 0, 10, 10, () => { this.nota.apri('favore', p); this.velo.input.enabled = true; });
    this.zonaLeggi = this.zona(0, 0, 10, 10, () => { this.nota.apri('leggi', p); this.velo.input.enabled = true; });
    this.zonaMoneta = this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => p.apriMoneta());
    this.zonaTurni = this.zona(0, 0, 10, 10, () => { if (!p.turni.length) return; this.nota.apri('turni', p); this.velo.input.enabled = true; });
    this.velo = this.zona(0, 0, 10, 10, () => this.chiudiNota()).setDepth(PIANI.pannello + 20);   // con una spiegazione aperta, un tocco ovunque la chiude
    this.velo.input.enabled = false;
    this.legenda = new Legenda(this);
    this.TASTI = [
      { nome: () => TESTI[p.lingua].sigla, tocca: () => p.cambiaLingua() },
      { nome: () => 'x' + D.tempi.moltiplicatoreVeloce, acceso: () => p.veloce, tocca: () => p.cambiaVeloce() },
      { nome: () => p.t('ui.auto'), acceso: () => p.auto, tocca: () => p.cambiaAuto() },
    ];
    if (document.fullscreenEnabled) this.TASTI.push({ icona: 'schermo', tocca: () => {} });
    this.TASTI.forEach(t => {
      const z = t.zona = this.zona(0, 0, 44, 36, () => Effetti.tocco(t.tocca));
      // Il browser concede lo schermo intero solo al rilascio del dito
      if (t.icona) z.on('pointerup', schermoIntero);
    });
    this.disponi();
  }
  // Mette le zone dove le vuole il formato attuale
  disponi() {
    const F = this.scena.formato, { skill: { posti, largo, alto } } = this.comandi(), { grande, piccoli } = this.postiUlti(), M = F.messaggio;
    this.chiudiNota();
    this.interrompiTurni();
    this.velo.setSize(F.largo, F.alto);
    this.zonaTurni.setPosition(...F.turni).setSize(this.postoTurno(D.generali.azioniInBarra + 1) - 3, ALTO_TURNO);
    this.zonaMessaggio.setPosition(M.x, M.y - 3).setSize(M.largo, M.righe * 14 + 6);
    this.zoneSkill.forEach((z, i) => z.setPosition(...posti[i]).setSize(largo, alto));
    this.zonaUlti.input.enabled = !!grande;
    if (grande) this.zonaUlti.setPosition(grande[0], grande[1]).setSize(grande[2], grande[3]);
    this.zoneProprie.forEach((z, i) => { z.input.enabled = !!piccoli[i]; if (piccoli[i]) z.setPosition(piccoli[i][0], piccoli[i][1]).setSize(piccoli[i][2], piccoli[i][3]); });
    this.TASTI.forEach((t, i) => { t.x = F.largo - (this.TASTI.length - i) * 44; t.zona.setPosition(t.x - 2, F.tasti - 4); });
    this.zonaBuff.setPosition(F.buff[0], F.buff[1]).setSize(F.buff[2], F.buff[3]);
    this.zonaPausa.setPosition(F.pausa[0] - 2, F.pausa[1] - 4).setSize(44, 36);
    const E = this.schedeEroi();
    this.zoneEroi.forEach((z, i) => { z.input.enabled = !!E.posti[i]; if (E.posti[i]) z.setPosition(...E.posti[i]).setSize(E.largo, E.alto); });
    this.disegna();
  }
  // Durante l'introduzione di una zona c'è solo la stanza
  nascondi(si) {
    for (const o of [this.fondo, this.pezzi, this.gettoni]) o.setVisible(!si);
    this.legenda.nascondi(si);
    if (si) for (const { c, z } of this.targhe.values()) { c.setVisible(false); z.input.enabled = false; }
  }
  chiudiNota() { this.nota.chiudi(); this.velo.input.enabled = false; }
  schedeEroi() { return this.scena.formato.eroi['in' + (this.partita.stato?.eroi.length || 2)]; }
  comandi() { return { ...this.scena.formato, ...this.schedeEroi().comandi }; }   // punti, mosse e ulti: in quattro e in cinque si spostano
  mosse() {
    const { stato, mazzo } = this.partita;
    if (mazzo) return this.partita.mescolate ? mazzo.ordine : mazzo.prima;   // coperte o no, ognuna al suo posto
    const id = stato.fase === 'azione' ? stato.attore : this.ultimoEroe;
    return D.personaggi[stato.eroi.some(e => e.id === id) ? id : stato.eroi.some(e => e.id === 'lei') ? 'lei' : stato.eroi[0].id].skill;   // l'ultimo che ha agito può essere rimasto al villaggio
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
    this.disegnaPiano();
    this.disegnaPausa();
    this.disegnaFavore();
    this.disegnaLeggi();
    this.disegnaMoneta();
    for (const t of this.TASTI) {
      const acceso = t.acceso?.();
      this.scheda(t.x, F.tasti, 40, 28, acceso ? C.oro : C.scheda, acceso ? C.testo : C.bordo);
      if (t.icona) this.icona(t.x + 13, F.tasti + 7, t.icona);
      else this.testo(t.x + 20 - Math.floor(this.larga(t.nome()) / 2), F.tasti + 8, t.nome(), acceso ? 0x14111c : C.testo);
    }

    g.fillStyle(C.fondo); g.fillRect(0, F.scena + 1, F.largo, F.alto - F.scena - 1);
    g.fillStyle(C.bordo); g.fillRect(0, F.scena, F.largo, 1);
    this.disegnaMessaggio();
    const E = this.schedeEroi();
    p.stato.eroi.forEach((e, i) => this.disegnaEroe(p.vista.get(e.id), ...E.posti[i], E.largo, E.alto));
    this.disegnaPunti();
    this.disegnaSkill();
    this.disegnaUlti();
    this.legenda.disegna();
    this.disegnaTarghe();
  }

  // --- Barra dei turni: un gettone per ogni azione, con quanto manca ------
  postoTurno(i) { return i ? 8 + i * 29 : 0; }
  gettone({ id, tra }, i, bordo) {
    const C = ASPETTO.colori, u = this.partita.vista.get(id), l = i ? 26 : 32, g = this.scena.add.graphics(), c = this.scena.add.container(0, 0, [g]);
    this.scheda(0, 0, l, ALTO_TURNO, this.colore(u), bordo ?? (i ? 0x14111c : C.bordoVivo), g, bordo || !i ? 2 : 1);
    g.fillStyle(0x14111c); g.fillRect(2, 21, l - 4, 11);
    g.fillStyle(u.lato === 'eroi' ? C.intesa : C.vitaBassa); g.fillRect(2, ALTO_TURNO - 4, l - 4, 2);
    const testa = this.ritratto((l - 20) / 2, 2, u), numero = this.scritta(0, 21, '', C.testo);
    this.pezzi.remove(testa);
    c.add([testa, numero]);
    if (!i) { const o = this.icona(l - 2, 10, 'turno'); this.pezzi.remove(o); c.add(o); }
    c.segna = v => { const s = String(Math.round(v)); if (numero.text !== s) numero.setText(s).setX(Math.floor((l - this.larga(s)) / 2) + 1); };
    c.segna(tra);
    this.gettoni.add(c);
    return c;
  }
  // Dove finisce un round: tra l'ultimo ritratto di quel round e il primo del prossimo. { round: quello che comincia, i: il posto del suo primo ritratto }
  finiRound(barra) { return barra.flatMap((t, i) => (i && t.round > barra[i - 1].round ? [{ round: t.round, i }] : [])); }
  // Un'asta tra i due ritratti, con il numero del round che comincia su una bandierina
  bandierina(round) {
    const C = ASPETTO.colori, g = this.scena.add.graphics(), n = String(round), l = this.larga(n) + 5, numero = this.scritta(5, -1, n, 0x14111c), c = this.scena.add.container(0, 0, [g, numero]);
    g.fillStyle(0x14111c); g.fillRect(-1, -2, 5, ALTO_TURNO + 4); g.fillRect(3, -2, l + 1, 13);
    g.fillStyle(C.oro); g.fillRect(0, -1, 3, ALTO_TURNO + 2); g.fillRect(3, -1, l, 11);
    this.gettoni.add(c);
    return c;
  }
  postoFine(i) { return this.postoTurno(i) - 3; }
  disegnaTurni() {
    const [tx, ty] = this.scena.formato.turni;
    if (this.scorre) return;                  // i gettoni si stanno muovendo: li ridisegna chi li muove
    this.gettoni.removeAll(true);
    this.partita.turni.forEach((t, i) => this.gettone(t, i).setPosition(tx + this.postoTurno(i), ty));
    for (const f of this.finiRound(this.partita.turni)) this.bandierina(f.round).setPosition(tx + this.postoFine(f.i), ty);
    if (this.gettoni.length) this.gettoni.bringToTop(this.gettoni.getAt(0));   // la sua freccia sta sopra al ritratto dopo
  }
  /* Da una barra all'altra. La seconda azione di qualcuno resta la sua seconda azione: ogni gettone va dal posto vecchio al nuovo.
     Chi ha cambiato turno passa sopra agli altri. Gli altri che escono o entrano in fondo restano fermi sotto, finché li copre o li scopre chi scorre. */
  preparaTurni(prima, { id, tipo, turni }) {
    const conta = barra => { const n = {}; return barra.map(t => ({ ...t, chiave: `${t.id} ${n[t.id] = (n[t.id] || 0) + 1}` })); };
    const vecchi = conta(prima), nuovi = conta(turni), fuori = turni.length, bordo = ASPETTO.colori[tipo === 'ritardo' ? 'male' : 'bene'];
    const chi = nuovi.filter(t => t.id === id).map(t => t.tra - vecchi.find(v => v.chiave === t.chiave)?.tra), salto = chi.find(d => d) || 0;   // di quanto si è spostato, per chi entra o esce dalla barra
    const passi = [...new Set([...vecchi, ...nuovi].map(t => t.chiave))].map(chiave => {
      const a = vecchi.findIndex(t => t.chiave === chiave), b = nuovi.findIndex(t => t.chiave === chiave), v = vecchi[a], n = nuovi[b], suo = (v || n).id === id;
      const da = v ? a : suo ? fuori : b, verso = n ? b : suo ? fuori : a;
      return { t: v || n, da, verso, suo: suo && (da !== verso || v?.tra !== n?.tra), resta: !!(v && n), tra: [v ? v.tra : n.tra - (suo ? salto : 0), n ? n.tra : v.tra + (suo ? salto : 0)] };
    });
    this.interrompiTurni();
    this.gettoni.removeAll(true);
    passi.sort((x, y) => x.suo - y.suo || !x.verso - !y.verso || x.resta - y.resta);
    for (const p of passi) p.c = this.gettone(p.t, p.verso, p.suo ? bordo : undefined);
    const [finiva, finisce] = [prima, turni].map(b => this.finiRound(b));   // anche la fine del round si sposta, se qualcuno la scavalca
    const fini = finisce.map(({ round, i }) => ({ c: this.bandierina(round), da: finiva.find(f => f.round === round)?.i ?? i, verso: i }));
    this.scorre = { passi, fini, urto: tipo === 'ritardo' ? 8 : -8 };
    this.muoviTurni(0);
  }
  muoviTurni(k) {
    const [tx, ty] = this.scena.formato.turni, onda = Math.sin(Math.PI * k);
    for (const { c, da, verso, suo, tra } of this.scorre.passi) {
      const [x, X] = [da, verso].map(i => this.postoTurno(i)), urto = suo && da === verso ? this.scorre.urto * onda : 0;   // non scavalca nessuno: una spinta e torna
      c.setPosition(tx + Math.round(x + (X - x) * k + urto), ty + (suo ? Math.round(6 * onda) : 0));
      c.segna(tra[0] + (tra[1] - tra[0]) * k);
    }
    for (const { c, da, verso } of this.scorre.fini) c.setPosition(tx + Math.round(this.postoFine(da) + (this.postoFine(verso) - this.postoFine(da)) * k), ty);
  }
  async scorriTurni() {
    const mio = this.scorre;
    if (!mio) return;
    await new Promise(fine => {
      mio.fine = fine;
      mio.moto = this.scena.tweens.addCounter({ from: 0, to: 1, duration: D.tempi.spostamento / this.scena.rapidita, ease: 'Sine.easeInOut', onUpdate: m => this.scorre === mio && this.muoviTurni(m.getValue()), onComplete: fine });
    });
    if (this.scorre !== mio) return;
    this.scorre = null;
    this.disegnaTurni();
  }
  // Se cambia la schermata a metà, la barra salta subito al suo stato finale
  interrompiTurni() {
    const { moto, fine } = this.scorre || {};
    this.scorre = null;
    moto?.remove();
    fine?.();
  }
  disegnaPiano() {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, [x, y] = F.round, { piano, buff } = p.stato;
    const { regione, ondata, tomba } = p.stato, piani = R.pianiRun(p.stato).length, testi = [[tomba ? p.tOmbra(tomba, 'breve') : ondata ? p.t('ondate.ondata', { ondata }) : `${p.stato.sfida ? p.t('grafica.quest.breve') : p.t(`regioni.${regione}.breve`)} ${piano}/${piani}`, C.testo]];
    if (p.turni.length) testi.push(p.furia > 1 ? [`${p.round}: ${p.t('ui.furiaBreve', { molt: p.furia })}`, C.male] : [p.t('ui.round', { round: p.round }), C.tenue]);
    // Non deve finire sotto ai pulsanti: se su una riga non ci sta va su due, dove c'è posto, e se non basta si toglie il nome della zona
    const accanto = F.pausa[1] < y + 20, dopo = accanto ? F.pausa[0] : this.TASTI[0].x, fila = () => testi.reduce((t, [s]) => t + this.larga(s) + 8, 4), colonna = () => Math.max(...testi.map(([s]) => this.larga(s))) + 12;
    const ciSta = l => x + l <= dopo - 2, due = () => !ciSta(fila()) && accanto && testi.length > 1;
    if (!ondata && !tomba && !ciSta(due() ? colonna() : fila())) testi[0][0] = `${piano}/${piani}`;
    if (due()) {
      this.scheda(x, F.turni[1], colonna(), ALTO_TURNO, C.fondo, C.bordo);
      testi.forEach(([s, c], i) => this.testo(x + 6, F.turni[1] + 5 + i * 15, s, c));
    } else {
      this.scheda(x, y, fila(), 20, C.fondo, C.bordo);
      testi.reduce((xx, [s, c]) => { this.testo(xx, y + 4, s, c); return xx + this.larga(s) + 8; }, x + 6);
    }
    const [bx, by, bl, ba] = F.buff, nome = tomba === R.PROVA ? p.tOmbra(tomba, 'inPalio') : tomba ? `+${p.stato.guadagni.essenzaOmbre || R.premioOmbra(p.progressi, tomba)}` : ondata ? p.breve(R.bottino(p.stato).oro) : p.t('ui.buff', { numero: buff.length }), l = this.larga(nome) + 18;
    this.scheda(bx, by, bl, ba, C.scheda, C.bordo);
    this.icona(bx + Math.floor((bl - l) / 2), by + 7, tomba === R.PROVA ? 'stella' : tomba ? 'essenza' : ondata ? 'oro' : 'buff');
    this.testo(bx + Math.floor((bl - l) / 2) + 18, by + 8, nome);
  }

  disegnaPausa() {
    const C = ASPETTO.colori, [x, y, l, a] = this.scena.formato.pausa, nome = this.partita.t('grafica.menu');
    this.scheda(x, y, l, a, C.scheda, C.bordo);
    this.testo(x + Math.floor((l - this.larga(nome)) / 2), y + 8, nome);
  }

  // Da che parte sta il pubblico: tacche da −3 a +3, che si riempiono dal centro
  disegnaFavore() {
    const p = this.partita, C = ASPETTO.colori, [x, y] = this.scena.formato.favore, c = R.conPubblico(p.stato), { massimo, danno, nemici } = D.generali.favore, f = p.favore;
    this.zonaFavore.input.enabled = c;
    if (!c) return;
    const nome = p.t('ui.favore', { favore: segno(f) }), tinta = f > 0 ? C.bene : f < 0 ? C.male : C.testo;
    const effetto = f ? p.t(f > 0 ? 'ui.favoreParty' : 'ui.favoreNemici', { percento: Math.round(Math.abs(f) * (f > 0 ? danno : nemici) * 100) }) : '';
    const tacche = x + 28 + this.larga(nome), fine = tacche + (massimo * 2 + 1) * 9 + 3, l = fine - x + (effetto ? this.larga(effetto) + 6 : 0);
    this.scheda(x, y, l, 22, C.fondo, f ? tinta : C.bordo);
    this.icona(x + 5, y + 4, 'pubblico');
    this.testo(x + 22, y + 5, nome, tinta);
    for (let i = -massimo; i <= massimo; i++) {
      const X = tacche + (i + massimo) * 9, piena = i * f > 0 && Math.abs(i) <= Math.abs(f), alta = i ? 12 : 16;
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(X, y + 11 - alta / 2, 7, alta);
      this.fondo.fillStyle(!i ? C.tenue : piena ? tinta : C.spento); this.fondo.fillRect(X + 1, y + 12 - alta / 2, 5, alta - 2);
    }
    if (effetto) this.testo(fine + 1, y + 5, effetto, tinta);
    this.zonaFavore.setPosition(x, y - 3).setSize(l, 28);
  }
  // La targa del Tribunale: le leggi di questo round, quelle del prossimo e i round puliti di fila. Se non ci sta tutto si tolgono prima i titoli e poi i nomi: le icone restano sempre
  disegnaLeggi() {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, L = p.leggi, [x, su] = F.favore, y = su + (R.conPubblico(p.stato) ? 25 : 0);
    this.zonaLeggi.input.enabled = !!L;
    this.occupa = null;
    if (!L) return;
    const mossa = p.mioTurno && p.mostrata, rotte = mossa ? R.vietata(p.stato, mossa) : [], serve = R.serieAssolta(p.stato), spazio = (F.cima ? F.largo - 4 : Math.floor(F.largo / 2) - 14) - x;
    const nome = l => p.t(`leggi.${l}.nome`), gruppo = (titolo, leggi, nomi, tinta) => [...(titolo ? [{ testo: titolo, tinta: C.tenue }] : []), ...(leggi.length ? leggi.map(l => ({ icona: ASPETTO.leggi[l], testo: nomi ? nome(l) : '', tinta: rotte.includes(l) && tinta === C.oro ? C.male : tinta })) : [{ testo: titolo && nomi ? p.t('ui.nessunaLegge') : '−', tinta }])];
    const versioni = [[1, 1, 1, 1], [1, 1, 1, 0], [0, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0, 0]].map(([t, n, t2, n2]) => [gruppo(t && p.t('ui.leggeAdesso'), L.attive, n, C.oro), gruppo(t2 && p.t('ui.leggeDopo'), L.prossime, n2, C.tenue)]);
    const larga = pezzi => pezzi.reduce((t, q) => t + (q.icona ? 15 : 0) + (q.testo ? this.larga(q.testo) + 5 : 0), 0), tutta = v => 6 + larga(v[0]) + 11 + larga(v[1]) + 5 + serve * 8 + 3;
    const v = versioni.find(v => tutta(v) <= spazio) || versioni.at(-1), l = tutta(v);
    this.scheda(x, y, l, 22, C.fondo, rotte.length ? C.male : C.bordo, this.fondo, rotte.length ? 2 : 1);
    let X = x + 6;
    v.forEach((pezzi, i) => {
      if (i) { this.fondo.fillStyle(C.bordo); this.fondo.fillRect(X + 2, y + 1, 1, 20); X += 11; }
      for (const { icona, testo, tinta } of pezzi) {
        if (icona) { const o = this.icona(X, y + 4, icona); if (i) o.setAlpha(0.6); X += 15; }
        if (testo) { this.testo(X, y + 5, testo, tinta); X += this.larga(testo) + 5; }
      }
    });
    for (let i = 0; i < serve; i++) {         // una tacca per ogni round pulito che serve
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(X + 5 + i * 8, y + 6, 6, 10);
      this.fondo.fillStyle(i < L.serie ? C.bene : C.spento); this.fondo.fillRect(X + 6 + i * 8, y + 7, 4, 8);
    }
    this.occupa = F.cima ? null : [x, y, l, 22];   // in orizzontale un'intenzione potrebbe finirci sopra
    this.zonaLeggi.setPosition(x, y - 3).setSize(l, 28);
  }
  // Il Pozzo: la moneta di questo round, chi pagherebbe un desiderio e quanti debiti ha ogni squadra. In rosso, quello che si sta già pagando
  disegnaMoneta() {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, z = p.pozzo, [x, y] = F.favore, m = z && R.monetaDi(p.stato), a = 22;
    this.zonaMoneta.input.enabled = !!m;
    if (!m) return;
    const libera = !z.usata && !p.auto, tacca = 6, spazio = F.largo - 4 - x, passo = 5, nome = `${p.t('grafica.pozzo.tasto')} ${z.usata ? 0 : 1}/1`;
    const squadre = Object.keys(z.debiti).map(k => ({ k, paga: z.paga === k, nome: p.t('grafica.pozzo.' + k), debiti: z.debiti[k] }));
    const peso = z.pagati ? `+${p.pesoDebiti(z.pagati)}%` : '';
    // Se non ci sta tutto si toglie prima la parola accanto a chi paga: resta il nome dorato
    const larghezza = parola => 24 + this.larga(nome) + squadre.reduce((t, q) => t + 10 + (parola && q.paga ? this.larga(p.t('grafica.pozzo.paga')) + 4 : 0) + this.larga(q.nome) + 4 + m.massimo * tacca, 0) + (peso ? 10 + 15 + this.larga(peso) : 0) + passo;
    const parola = larghezza(true) <= spazio, l = larghezza(parola), g = this.fondo;
    this.scheda(x, y, l, a, C.fondo, p.monetaChiesta || (p.mioTurno && libera) ? C.bordoVivo : C.bordo, g, p.monetaChiesta ? 2 : 1);
    const o = this.icona(x + 5, y + 4, 'moneta');
    if (!libera) o.setAlpha(0.45);
    this.testo(x + 22, y + 5, nome, libera ? C.testo : C.tenue);
    let X = x + 24 + this.larga(nome);
    const filo = () => { g.fillStyle(C.bordo); g.fillRect(X + 4, y + 1, 1, a - 2); X += 10; };
    for (const q of squadre) {
      filo();
      if (parola && q.paga) { this.testo(X, y + 5, p.t('grafica.pozzo.paga'), C.tenue); X += this.larga(p.t('grafica.pozzo.paga')) + 4; }
      this.testo(X, y + 5, q.nome, q.paga ? C.oro : C.tenue);
      X += this.larga(q.nome) + 4;
      this.tacche(X, y + 6, q.debiti, m.massimo);
      X += m.massimo * tacca;
    }
    if (peso) { filo(); this.icona(X - 1, y + 4, 'mischia'); this.testo(X + 15, y + 5, peso, C.male); }
    if (!F.cima) this.occupa = [x, y, l, a];
    this.zonaMoneta.setPosition(x, y - 3).setSize(l, 28);
  }
  sfidato(id) { return [...this.partita.vista.values()].some(n => n.sfida && n.pv > 0 && n.mira === id); }

  disegnaMessaggio() {
    const p = this.partita, C = ASPETTO.colori, M = this.scena.formato.messaggio;
    const testo = p.anteprima && p.mioTurno && p.anteprima !== p.scelta ? `${p.nomeMossa(p.anteprima)}\n${p.testoMossa(p.anteprima)}` : p.detto();
    const mossa = p.mostrata || p.anteprima, tranne = mossa ? p.nomeMossa(mossa) : '';
    const segnato = Glossario.segna(testo, p.lingua, { tranne });
    const righe = this.aCapo(segnato.testo, M.largo).slice(0, M.righe), y = M.y + Math.floor((M.righe - righe.length) * 6);
    this.parole = [];
    righe.forEach((r, i) => {
      const { pulita, parole } = Glossario.leggi(r, segnato.ids);
      this.testo(M.x, y + i * 14, pulita, i || !p.mostrata ? C.testo : C.oro);
      this.sottolinea(M.x, y + i * 14, parole, (zona, id) => this.parole.push({ ...zona, id }));
    });
  }

  // Tre disposizioni: larga (in due), bassa (in tre in orizzontale, in quattro in verticale, in cinque) e stretta (le altre)
  disegnaEroe(u, x, y, l, a) {
    const p = this.partita, C = ASPETTO.colori, attivo = p.diTurno === u.id, parte = u.pv / u.pvMax, rischia = u.pv > 0 && !p.vitaNascosta(u.id) && p.inPericolo.has(u.id), nascosta = p.vitaNascosta(u.id) && u.pv > 0;
    const aiuto = p.aiuti().get(u.id), bassa = a < 30, stretta = l < 140 && !bassa, piccola = bassa || stretta;
    const bordo = aiuto?.mirabile && this.pulsa ? C.bene : rischia && this.pulsa ? C.male : attivo ? C.bordoVivo : C.bordo;
    this.scheda(x, y, l, a, u.pv > 0 ? C.scheda : C.spento, bordo, this.fondo, rischia || aiuto?.mirabile ? 2 : 1);
    const lato = piccola ? 20 : 28, dentro = piccola ? 2 : 4;
    this.fondo.fillStyle(this.colore(u)); this.fondo.fillRect(x + dentro, y + dentro, lato, lato);
    this.ritratto(x + dentro + (lato - 20) / 2, y + dentro + (piccola ? 0 : 5), u);

    const X = x + (piccola ? 26 : 38), destra = x + l - 5, colore = nascosta || parte > 0.3 ? C.testo : C.male;
    // La vita dalla scritta più completa alla più corta: si usa la prima che ci sta. Il massimo lo dice già la barra
    const scudo = u.scudo ? ` +${u.scudo}` : '', pv = aiuto?.testo ? [aiuto.testo, aiuto.breve || aiuto.testo] : nascosta ? [p.t('ui.vitaNascosta')] : u.preso ? [p.t('grafica.legenda.nemici.preso.0')] : u.pv <= 0 ? (u.rialzato ? [p.t('stati.nonSiRialza'), p.t('stati.nonSiRialzaBreve')] : [p.t('stati.aTerra')]) : [`${u.pv}/${u.pvMax}${scudo}`, `${u.pv}${scudo}`, ...(bassa && l < 140 ? [String(u.pv)] : [])];   // nelle schede più strette lo scudo si legge sulla barra
    const cheSta = largo => pv.find(t => this.larga(t) <= largo) ?? pv.at(-1);
    const nome = largo => { let n = p.nome(u.id); while (this.larga(n) > largo && n.length > 2) n = n.slice(0, -2) + '.'; return this.larga(n) > largo ? '' : n; };   // senza posto nemmeno per l'iniziale resta il ritratto
    const vita = (bx, by, bl, ba) => {
      if (nascosta) return this.barra(this.fondo, bx, by, bl, ba, 1, ASPETTO.carte.dorso.fondo);   // piena per tutti: non dice niente
      this.barra(this.fondo, bx, by, bl, ba, parte, parte > 0.3 ? C.vita : C.vitaBassa);
      if (u.scudo) { this.fondo.fillStyle(C.scudo); this.fondo.fillRect(bx, by, Math.min(bl, Math.round(bl * u.scudo / u.pvMax)), Math.ceil(ba / 2)); }
    };
    if (stretta) {
      this.testo(X, y + 4, nome(destra + 2 - X), attivo ? C.oro : C.testo);
      this.testo(X, y + 17, cheSta(destra + 2 - X), aiuto?.testo ? (aiuto.male ? C.male : C.bene) : colore);
      vita(x + 4, y + a - 6, l - 8, 3);
    } else {
      const scritta = cheSta(destra - 6 - X - this.larga(p.nome(u.id))), lpv = this.larga(scritta);   // nome e vita stanno sulla stessa riga
      this.testo(destra - lpv, y + (bassa ? 3 : 5), scritta, aiuto?.testo ? (aiuto.male ? C.male : C.bene) : colore);
      this.testo(X, y + (bassa ? 3 : 5), nome(destra - lpv - 6 - X), attivo ? C.oro : C.testo);
      if (bassa) vita(X, y + 18, destra - X, 3); else vita(X, y + 23, destra - X, 7);
    }
  }

  disegnaPunti() {
    const p = this.partita, C = ASPETTO.colori, max = R.puntiMassimi(p.stato), maxIntesa = R.intesaMassima(p.stato);
    const F = this.comandi(), y = F.punti[1];
    let x = F.punti[0];
    const punti = p.t('ui.punti', { punti: p.punti, massimo: max }), intesa = p.t('ui.intesa', { livello: p.intesa, massimo: maxIntesa });
    this.testo(x, y, punti);
    x += this.larga(punti) + 5;
    // Con i buff che alzano i massimi, e poco posto, prima si stringono i punti e poi le tacche dell'Intesa
    const misura = tacca => { const fine = F.intesa - maxIntesa * tacca; return { tacca, fine, passo: Math.min(14, Math.floor((fine - this.larga(intesa) - 9 - x) / max)) }; };
    const { tacca, fine, passo } = [9, 7, 5].map(misura).find(m => m.passo >= 9) || misura(5);
    for (let i = 0; i < max; i++) this.icona(x + i * passo, y - 2, i < p.punti ? 'punto' : 'puntoVuoto');
    if (!this.insieme()) return;              // l'Intesa è di John e Jane
    x = fine;
    for (let i = 0; i < maxIntesa; i++) {
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(x + i * tacca, y - 1, tacca - (tacca > 5 ? 2 : 1), 12);
      this.fondo.fillStyle(i < p.intesa ? C.intesa : C.spento); this.fondo.fillRect(x + i * tacca + 1, y, tacca - (tacca > 5 ? 4 : 3), 10);
    }
    this.testo(x - this.larga(intesa) - 5, y, intesa);
  }

  disegnaSkill() {
    const p = this.partita, C = ASPETTO.colori;
    const { posti, largo, alto } = this.comandi().skill;
    this.mosse().slice(0, posti.length).forEach((id, i) => {
      const r = { x: posti[i][0], y: posti[i][1], l: largo, a: alto }, k = D.skill[id], libera = p.mioTurno && !R.blocco(p.stato, id), scelta = p.mioTurno && p.scelta === id, vietata = libera && R.vietata(p.stato, id).length > 0;
      this.scheda(r.x, r.y, r.l, r.a, scelta ? 0x5a4020 : libera ? C.scheda : C.spento, vietata ? C.male : scelta ? C.bordoVivo : libera ? 0x8a93bd : C.bordo, this.fondo, scelta ? 2 : 1);
      if (p.copertaIn(i)) return this.dorso(r.x, r.y, r.l, r.a, R.coperte(p.stato) && p.mioTurno);
      const tinta = libera ? C.testo : C.tenue;
      const nome = p.nomeMossa(id), righe = this.larga(nome) <= r.l - 6 ? [nome] : this.aCapo(nome, r.l - 6), avviso = r.y + (righe.length > 1 ? 24 : 21);   // un nome lungo va su due righe
      righe.forEach((t, i) => this.testo(r.x + Math.min(8, Math.floor((r.l - this.larga(t)) / 2)), r.y + (righe.length > 1 ? 3 + i * 11 : 8), t, scelta ? C.oro : tinta));
      if (vietata) this.testo(r.x + 8, avviso, p.t('grafica.vietata'), C.male);
      else if (p.mioTurno && R.annoia(p.stato, id)) this.testo(r.x + 8, avviso, p.t('grafica.annoia', { favore: segno(D.generali.favore.ripete) }), C.male);
      const costo = k.guadagno ? `+${k.guadagno}` : `−${R.costoDi(p.stato, id)}`, poco = !k.guadagno && R.costoDi(p.stato, id) > p.punti;
      this.testo(r.x + 8, r.y + 35, costo, poco ? C.male : k.guadagno ? C.bene : tinta);
      this.icona(r.x + 9 + this.larga(costo), r.y + 33, poco ? 'puntoVuoto' : 'punto');
      const eroe = p.stato.eroi.find(e => D.personaggi[e.id].skill.includes(id)).id, v = R.valoriSkill(p.stato, eroe, id);
      const danno = k.benedice ? `+${v.percento}%` : k.molt ? String(v.danno) : k.para || k.apposta ? `x${v.colpi}` : k.provoca || k.copre ? '' : k.braci ? `x${v.accende}` : v.cura ? `+${v.cura}` : v.scudo ? `+${v.scudo}` : '';
      this.testo(r.x + r.l - 8 - this.larga(danno), r.y + 35, danno, tinta);
      this.icona(r.x + r.l - 24 - this.larga(danno), r.y + 33, iconaSkill(eroe, id));
    });
  }

  // Rosso quando una legge la vieta: lampeggia lo stesso, perché si può usare
  bordoUlti(id, scelta, pronta) {
    const C = ASPETTO.colori, vietata = pronta && R.vietata(this.partita.stato, id).length > 0;
    return vietata ? (scelta || this.pulsa ? C.male : C.pericolo) : scelta || (pronta && this.pulsa) ? C.bordoVivo : C.bordo;
  }
  disegnaUlti() {
    if (this.insieme()) this.disegnaInsieme();
    const { piccoli } = this.postiUlti();
    this.compagni().forEach((e, i) => this.disegnaPropria(e.id, ...piccoli[i]));
  }
  disegnaInsieme() {
    const p = this.partita, C = ASPETTO.colori, id = p.ulti, serve = D.ulti[id].energia, piena = this.ultiPronta(), pronta = !R.bloccoUlti(p.stato, id);
    const scelta = p.scelta === id || p.ultiChiesta === id, { grande: [x, y, l, a] } = this.postiUlti(), basso = a < 60;
    this.scheda(x, y, l, a, C.spento, this.bordoUlti(id, scelta, pronta), this.fondo, scelta || pronta ? 2 : 1);
    // Il tasto alto si riempie dal basso, quello largo da sinistra
    const danno = String(R.valoriUlti(p.stato, id).danno || ''), carica = piena ? p.t('ui.ultiPronta') : `${p.energia}/${serve}`;   // Ora o mai più non colpisce nessuno
    const intero = p.nomeMossa(id), corto = TESTI[p.lingua].ulti[id].breve || intero, stretto = l < 240, bordo = stretto ? 6 : 10, accanto = l - 2 * bordo - 26 - this.larga(danno) - this.larga(carica);
    const parte = Math.min(1, p.energia / serve), disteso = l > a * 3 && l > 180 && this.larga(corto) <= accanto, alta = Math.round((a - 4) * parte);   // su una riga sola se ci sta tutto
    this.fondo.fillStyle(piena ? C.energiaPiena : C.energia);
    if (disteso) this.fondo.fillRect(x + 2, y + 2, Math.round((l - 4) * parte), a - 4);
    else this.fondo.fillRect(x + 2, y + a - 2 - alta, l - 4, alta);
    const nome = this.larga(intero) <= (disteso ? accanto : l - 2 * bordo) ? intero : corto;
    const centro = (t, yy) => this.testo(x + Math.floor((l - this.larga(t)) / 2), yy, t);
    if (disteso) { this.testo(x + bordo, y + 15, nome); this.testo(x + l - bordo - this.larga(carica), y + 15, carica); }
    else { centro(nome, y + (basso ? 6 : 9)); if (!basso) centro(carica, y + 53); }
    const [mx, my] = disteso ? [x + bordo + this.larga(nome) + (stretto ? 4 : 16), y + 13] : [x + (basso ? 10 : 38), y + (basso ? 23 : 29)];
    const mira = this.icona(mx, my, ASPETTO.mosse[id].icona);
    if (piena) mira.setTint(C.testo).setTintMode(Phaser.TintModes.FILL);
    this.testo(mx + 18, my + 2, danno);
    if (basso && !disteso) this.testo(x + l - 8 - this.larga(carica), my + 2, carica);
  }
  // Il volto dice di chi è; il riquadro si riempie con la sua energia
  disegnaPropria(chi, x, y, l, a) {
    const p = this.partita, C = ASPETTO.colori, id = R.ultiScelta(R.unita(p.stato, chi)), u = p.vista.get(chi), { parte, danno, minimo } = R.caricaPropria(u, p.stato.nodi), piena = parte >= (minimo || 1), pronta = !R.bloccoUlti(p.stato, id);
    const scelta = p.scelta === id || p.ultiChiesta === id, su = y + Math.floor((a - 20) / 2), solo = l < 40, vx = solo ? x + Math.floor((l - 20) / 2) : x + 4;   // solo: c'è posto soltanto per il volto
    this.scheda(x, y, l, a, C.spento, this.bordoUlti(id, scelta, pronta), this.fondo, scelta || pronta ? 2 : 1);
    this.fondo.fillStyle(piena ? C.energiaPiena : C.energia); this.fondo.fillRect(x + 2, y + 2, Math.round((l - 4) * parte), a - 4);
    if (minimo) { this.fondo.fillStyle(C.bordoVivo); this.fondo.fillRect(x + 2 + Math.round((l - 4) * minimo), y + 1, 2, 5); }   // da qui si può lanciare: una tacca in cima, lontana dal numero
    const sotto = solo && a >= 44 && (!piena || minimo), alza = sotto ? -7 : 0;      // alto e stretto: il numero va sotto al volto
    this.fondo.fillStyle(this.colore(u)); this.fondo.fillRect(vx, su + alza, 20, 20);
    this.ritratto(vx, su + alza, u);
    if (piena && !minimo && solo) return;
    if (piena && !minimo) return this.icona(x + 24 + Math.floor((l - 36) / 2), y + Math.floor(a / 2) - 6, ASPETTO.mosse[id].icona);
    const numero = String(minimo ? danno : u.energia), tinta = minimo && piena ? C.oro : C.testo, largo = this.larga(numero);   // con un minimo, i danni che farebbe adesso
    if (largo <= l - 26) return this.testo(x + 24 + Math.floor((l - 26 - largo) / 2), y + Math.floor(a / 2) - 5, numero, tinta);
    const nx = x + Math.floor((l - largo) / 2), ny = sotto ? su + 16 : y + a - 13;      // accanto al volto non ci sta: gli passa sopra, con un bordo scuro
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.testo(nx + dx, ny + dy, numero, 0x14111c);
    this.testo(nx, ny, numero, tinta);
  }

  // --- Targhe: intenzione, vita e stati, attaccati allo sprite ----------
  targa(id) {
    if (this.targhe.has(id)) return this.targhe.get(id);
    const g = this.scena.add.graphics(), pezzi = this.scena.add.container(0, 0);
    const c = this.scena.add.container(0, 0, [g, pezzi]).setDepth(PIANI.scritte);
    const z = this.scena.add.zone(0, 0, 100, 122).setOrigin(0.5, 1).setDepth(PIANI.scritte).setInteractive({ useHandCursor: true });
    z.on('pointerdown', dito => this.partita.toccaUnita(this.sotto(dito, id)));
    const t = { c, g, pezzi, z };
    this.targhe.set(id, t);
    return t;
  }
  // Chi si voleva toccare dove più personaggi si coprono: prima chi può ricevere la mossa scelta, poi il corpo più vicino al dito, poi chi sta davanti. sopra: chi ha preso il tocco
  sotto({ worldX: x, worldY: y }, sopra) {
    const { scelta, stato } = this.partita, validi = new Set(scelta ? R.bersagliValidi(stato, scelta).map(u => u.id) : []);
    const lontano = ({ x: ax, y: ay, a }) => Math.max(0, Math.abs(x - ax) - a.fianco) + Math.max(0, y - ay, ay - a.piedi[1] - y);
    const presi = [...this.targhe].filter(([id, { z }]) => z.input?.enabled && this.scena.attori.has(id) && z.getBounds().contains(x, y)).map(([id]) => ({ id, attore: this.scena.attori.get(id) }));
    presi.sort((p, q) => validi.has(q.id) - validi.has(p.id) || lontano(p.attore) - lontano(q.attore) || q.attore.y - p.attore.y);
    return presi[0]?.id ?? sopra;
  }
  disegnaTarghe() {
    const p = this.partita, inGioco = ['avanza', 'azione', 'parata'].includes(p.stato.fase), posti = [], presi = [], mirando = !!p.mostrata && (p.mioTurno || p.staMirando);
    for (const n of [...p.stato.nemici, ...p.stato.eroi]) {
      const u = p.vista.get(n.id), attore = this.scena.attori.get(n.id), t = this.targa(n.id), visibile = !!attore && u.pv > 0 && inGioco;
      t.c.setVisible(visibile);
      t.z.setActive(visibile).setVisible(visibile);
      if (t.z.input) t.z.input.enabled = visibile;
      t.g.clear();
      t.pezzi.removeAll(true);
      attore?.proteggi(visibile && !attore.eroe && (u.scudo > 0 || !!u.chi));
      attore?.inPosa(visibile && !attore.eroe && u.posa > 0);
      if (!visibile) continue;
      const su = (x, y, testo, colore) => { const o = this.scritta(x, y, testo, colore); t.pezzi.add(o); return o; };
      const alta = attore.a.piedi[1];
      t.z.setSize(attore.a.fianco * 2 + 40, alta + (attore.eroe ? 20 : 54 + BARRA_NEMICO));
      if (attore.eroe) { const scritte = this.targaEroe(u, t, su, alta, attore.casa.x); if (p.pozzo) presi.push(...scritte.map(([x, y, l, a]) => [x, attore.casa.y + y, l, a])); }
      else posti.push({ n, u, t, su, attore, alta });
    }
    // Prima vita e stati di tutti, poi le intenzioni: ognuna cerca un posto libero sopra al suo nemico, i boss per primi perché le loro sono le più grandi, cominciando da quello contro il bordo
    presi.push(...posti.map(q => this.targaNemico(q, mirando)));
    for (const r of [this.occupa, !this.scena.formato.legenda.inBasso && this.legenda.riquadro]) if (r) { const [x, y, l, a] = r, [ix, iy] = this.scena.formato.inquadra, { nemici } = ASPETTO.inquadratura; presi.push([x + ix + nemici, y + iy, l, a]); }
    const lunga = q => p.previsioni[q.n.id]?.perfora && p.previsioni[q.n.id].colpi.length > 3;   // un colpo che ne attraversa tanti è il più largo da scrivere: sceglie per primo
    if (!p.occupato) for (const q of posti.sort((a, b) => !!lunga(b) - !!lunga(a) || !!D.nemici[b.u.tipo].capo - !!D.nemici[a.u.tipo].capo || (D.nemici[a.u.tipo].capo ? b.attore.casa.x - a.attore.casa.x : b.attore.casa.y - a.attore.casa.y))) if (q.n.pv > 0) this.intento(q, presi);
    for (const [id, t] of this.targhe) if (!R.unita(p.stato, id)) { t.c.setVisible(false); t.z.setActive(false).setVisible(false); if (t.z.input) t.z.input.enabled = false; }   // chi si è seduto a guardare
    for (const id of [...this.targhe.keys()]) if (!p.vista.has(id)) {
      const t = this.targhe.get(id);
      t.c.destroy(); t.z.destroy();
      this.targhe.delete(id);
    }
  }
  angoli(g, alta, largo) {                    // quattro angoli attorno a chi si può scegliere
    const m = largo + (this.pulsa ? 7 : 9);
    g.fillStyle(ASPETTO.colori.bordoVivo);
    for (const sx of [-1, 1]) for (const [yy, d] of [[-alta - 5, 1], [4, -1]]) {
      g.fillRect(sx < 0 ? -m : m - 8, yy, 8, 2);
      g.fillRect(sx < 0 ? -m : m - 2, d > 0 ? yy : yy - 6, 2, 8);
    }
  }
  // Una freccia con il numero di posti: verso destra chi indietreggia sulla barra dei turni, verso sinistra chi avanza
  largaFreccia({ posti }) { return 12 + this.larga(String(posti)); }
  freccia(g, su, x, y, { verso, posti }) {
    const C = ASPETTO.colori, colore = !posti ? C.tenue : verso > 0 ? C.male : C.bene;
    g.fillStyle(colore);
    for (const [dx, dy, l, a] of [[0, 3, 5, 3], [5, 0, 1, 9], [6, 1, 1, 7], [7, 2, 1, 5], [8, 3, 1, 3], [9, 4, 1, 1]]) g.fillRect(verso > 0 ? x + dx : x + 10 - dx - l, y + dy, l, a);
    su(x + 12, y, String(posti), colore);
  }
  targaEroe(u, { g, pezzi }, su, alta, X) {   // X: dove sta, perché la targa non esca dallo schermo
    const p = this.partita, C = ASPETTO.colori, aiuto = p.aiuti().get(u.id), mosso = p.spostamenti().get(u.id), [da, fino] = this.bordi();
    if (aiuto?.mirabile) this.angoli(g, alta, 17);
    // Gli stati sopra alla testa, in strisce non più larghe dello spazio fino al vicino. Il numero solo se è più di uno
    const righe = [[]], larga = r => r.reduce((t, i) => t + i.l, 4);
    for (const [id, n] of Stati.eroe(u, this.sfidato(u.id), p.vista)) {
      if (id === 'trafitto' && this.scena.formato.cima && (aiuto || p.inPericolo.has(u.id))) continue;   // in verticale lo spazio sopra alla testa è poco: basta sapere che può cadere, o che cosa cambia la mossa scelta
      const { icona, conta } = ASPETTO.stati.eroi[id], i = { icona, numero: n > 1 || conta ? String(n) : '' };
      i.l = 14 + (i.numero ? this.larga(i.numero) + 1 : 0);
      if (righe.at(-1).length && larga([...righe.at(-1), i]) > ASPETTO.strisciaStati) righe.push([]);
      righe.at(-1).push(i);
    }
    const strisce = righe[0].length ? righe : [];
    strisce.forEach((r, k) => {               // la prima in alto, l'ultima attaccata alla testa
      const l = larga(r), y = -alta - 4 - (strisce.length - k) * 17;
      let x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X;
      this.scheda(x, y, l, 17, C.fondo, C.bordo, g);
      for (const { icona, numero, l: li } of r) { pezzi.add(this.scena.add.image(x + 2, y + 2, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0)); su(x + 16, y + 4, numero, C.testo); x += li; }
    });
    const cima = -alta - 6 - strisce.length * 17;   // dove finisce la targa con ciò che sta per succedergli
    const testo = (p.stato.eroi.length > 4 && aiuto?.breve) || aiuto?.testo || (mosso ? '' : p.inPericolo.has(u.id) && !p.occupato ? p.t('stati.rischio') : '');
    if (!testo && !mosso) return [];
    const lt = testo ? this.larga(testo) : 0, stacco = testo && mosso ? 5 : 0, l = lt + stacco + (mosso ? this.largaFreccia(mosso) : 0) + 10, x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X, buono = mosso || (aiuto && !aiuto.male);
    this.scheda(x, cima - 16, l, 16, buono ? C.fatta : C.pericolo, buono ? C.bene : C.male, g);
    if (testo) su(x + 5, cima - 13, testo, buono ? C.bene : C.testo);
    if (mosso) this.freccia(g, su, x + 5 + lt + stacco, cima - 13, mosso);
    return [[X + x, cima - 16, l, 16]];       // dove sta la scritta, contando dai piedi: nel Pozzo, in verticale, le intenzioni la lasciano libera
  }
  // Attorno a un boss con quattro aiutanti non c'è posto per tutti i riquadri: chi colpisce uno solo lo dice al posto del nome
  inBreve(n) {
    const p = this.partita, i = p.previsioni[n.id];
    return this.affollato(n) && i?.tipo === 'colpo' && !i.tutti && !i.nascosta && !i.perfora ? { testo: `${n.lettera || ''} −${i.danno} ${p.nome(i.bersaglio)}`.trim(), cade: i.cade && !p.vitaNascosta(i.bersaglio) } : null;
  }
  affollato(n) { return R.vivi(this.partita.stato.nemici).length > 4 && !D.nemici[n.tipo].capo; }
  // Restituisce il riquadro occupato da nome e vita, in punti della stanza
  targaNemico({ n, u, t: { c, g, pezzi }, su, attore, alta }, mirando) {
    const p = this.partita, C = ASPETTO.colori, mirato = p.bersagli().includes(n.id), esito = mirato && R.esitoColpo(p.stato, p.mostrata, n);
    const previsto = !mirato ? 0 : R[esito ? 'dannoIntero' : 'dannoPrevisto'](p.stato, p.mostrata, n), passa = esito ? R.passaSotto(p.stato, p.mostrata, n) : 0, perde = passa || (['regge', 'critico'].includes(esito) ? 0 : previsto - (n.scudo || 0));   // contro uno scudo conta tutta la mossa, o quello che ci passa sotto
    const { barre, rinasce } = D.nemici[u.tipo], stretti = R.vivi(p.stato.nemici).length > 3;   // in quattro le scritte sopra alla vita sono più corte
    let y = -alta - 11 - BARRA_NEMICO;
    this.barra(g, -36, y, 72, BARRA_NEMICO, u.pv / u.pvMax, furioso(u) ? C.vitaBassa : C.vita);
    if (mirato) {                             // la parte di vita che si perderebbe
      const dopo = Math.max(0, u.pv - perde) / u.pvMax, da = Math.round(72 * dopo), a = Math.round(72 * u.pv / u.pvMax);
      g.fillStyle(this.pulsa ? C.testo : C.vitaBassa); g.fillRect(-36 + da, y, a - da, BARRA_NEMICO);
    }
    if (rinasce && R.rinasceAncora(u)) { g.fillStyle(C.oro); g.fillRect(-36 + Math.round(72 * D.generali.rinascita.sotto), y - 1, 1, BARRA_NEMICO + 2); }   // sotto a questa tacca si cura
    if (barre > u.barra) { y -= 4; this.barra(g, -36, y, 72, 2, 1, C.vita); }   // ce n'è un'altra dopo questa
    const suBarra = barre > u.barra ? y + 4 : y, pv = String(u.pv), xp = -Math.floor(this.larga(pv) / 2);   // la vita si legge sulla barra, con un bordo scuro che la stacca da ogni colore
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) su(xp + dx, suBarra + 2 + dy, pv, 0x14111c);
    su(xp, suBarra + 2, pv, C.testo);
    const breve = !mirato && !p.occupato && p.maledira !== n.id && this.inBreve(n);
    const vita = mirato && !mossaDi(p.mostrata).molt && !mossaDi(p.mostrata).conto ? p.t('stati.braci', { braci: R.braciDopo(p.stato, p.mostrata, n) }) : passa && esito === 'regge' ? p.t('ui.scudoPassa', { passa }) : esito ? p.t(`ui.${ESITI[esito]}${stretti && TESTI[p.lingua].ui[ESITI[esito] + 'Breve'] ? 'Breve' : ''}`, { danno: previsto, scudo: n.scudo }) : mirato ? p.t(R.rimbalzo(p.stato, p.mostrata, [n]).length ? 'grafica.subiraSchegge' : 'ui.subira', { danno: previsto }) : p.maledira === n.id ? p.t('ui.saraMaledetto') : breve ? breve.testo : p.nome(n.id), mosso = p.spostamenti().get(n.id), lt = this.larga(vita) + 8, lv = lt + (mosso ? this.largaFreccia(mosso) + 3 : 0), [da, fino] = this.bordi();
    const infrange = mirato && p.infrange(p.mostrata, n.id).length > 0;   // colpire proprio lui è vietato
    const xv = Math.max(da, Math.min(fino - lv, attore.casa.x - Math.ceil(lv / 2))) - attore.casa.x;   // il nome non esce mai dallo schermo
    y -= 16;
    g.fillStyle(infrange || breve?.cade ? C.pericolo : C.fondo); g.fillRect(xv, y, lv, 14);
    su(xv + 4, y + 2, vita, ['regge', 'rinasce', 'immune'].includes(esito) ? C.male : mirato || p.maledira === n.id ? C.oro : breve && !breve.cade ? C.male : C.testo);
    if (mosso) this.freccia(g, su, xv + lt, y + 2, mosso);
    if (mirato) this.angoli(g, alta, attore.a.fianco);
    c.setAlpha(mirando && !mirato && p.maledira !== n.id ? 0.45 : 1);

    // Stati, sotto ai piedi: un'icona e il suo numero, su più righe se sono tanti. Che cosa vogliono dire si legge nella legenda
    const vivi = R.vivi(p.stato.nemici), capi = vivi.filter(x => D.nemici[x.tipo].capo).length, inAlto = this.scena.formato.cima, scritto = x => (inAlto ? x.replace('%', '') : x).replace('.', TESTI[p.lingua].decimale);   // in verticale senza il segno di percento: una fila in più finirebbe sugli stati dei personaggi
    const folla = this.affollato(n);
    const stati = Stati.nemico(u, p.vista).map(([id, x]) => [id, folla && /^\d{4,}$/.test(x) ? p.breve(+x).replace(' ', '') : scritto(x)]).map(([id, numero]) => ({ ...ASPETTO.stati.nemici[id], numero, l: 17 + (numero ? this.larga(numero) + 4 : 0) }));
    const massimo = folla && !inAlto ? 56 : vivi.length > 3 || (vivi.length > 2 && capi > 1) ? (inAlto ? 100 : 78) : vivi.length > 2 ? (inAlto && !capi ? 132 : 104) : inAlto || capi > 1 ? 132 : D.nemici[u.tipo].capo ? 250 : 116;   // in tanti, solo lo spazio fino al vicino: di più in verticale, dove sono sfalsati e una fila in meno lascia posto agli stati dei personaggi
    const righe = [[]], somma = r => r.reduce((k, s) => k + s.l + 2, -2);
    for (const s of stati) { if (righe.at(-1).length && somma([...righe.at(-1), s]) > massimo) righe.push([]); righe.at(-1).push(s); }
    const { inquadra: [, iy], scena } = this.scena.formato, giu = Math.min(8, iy + scena - 1 - attore.casa.y - (stati.length ? righe.length * 18 : 0));   // gli stati non finiscono sotto al messaggio
    righe.forEach((r, i) => {
      const lr = somma(r);
      let x = Math.max(da, Math.min(fino - lr, attore.casa.x - Math.floor(lr / 2))) - attore.casa.x;   // come il nome, non escono mai dallo schermo
      for (const { icona, colore, numero, l } of r) {
        this.scheda(x, giu + i * 18, l, 17, C.fondo, colore, g);
        pezzi.add(this.scena.add.image(x + 2, giu + 2 + i * 18, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0));
        su(x + 17, giu + 4 + i * 18, numero, C.testo);
        x += l + 2;
      }
    });
    const x = Math.min(xv, -38);
    return [attore.casa.x + x, attore.casa.y + y, Math.max(xv + lv, 38) - x, 18 + BARRA_NEMICO];
  }
  // Da dove a dove si può scrivere nella stanza, anche quando l'inquadratura si sposta verso chi agisce
  bordi() {
    const { inquadra: [x], largo } = this.scena.formato, { eroi, nemici } = ASPETTO.inquadratura;
    return [x + nemici + 3, x + largo + eroi - 3];
  }
  // Un colpo che attraversa si legge uno per uno, da chi lo prende per primo a chi sta in fondo. Dove c'è poco posto, o in tanti, due per riga
  righeColpi({ colpi }, stretti) {
    const { partita: p } = this, fila = R.fila(p.stato).map(e => e.id), per = stretti || colpi.length > 3 ? 2 : 1, voci = [...colpi].sort((a, b) => fila.indexOf(a.id) - fila.indexOf(b.id)).map(c => `−${c.danno} ${p.nome(c.id)}`);
    return Array.from({ length: Math.ceil(voci.length / per) }, (_, r) => voci.slice(r * per, r * per + per).join(', ') + (r * per + per < voci.length ? ' >' : ''));
  }
  // Le righe di un'intenzione: [testo, colore, spostamento sulla barra dei turni]
  righeIntento(i, n, stretti) {
    const p = this.partita, C = ASPETTO.colori;
    const danni = (i.colpi || []).map(c => c.danno), minimo = Math.min(...danni), massimo = Math.max(...danni);
    const a = chi => p.t('ui.aChi', { chi: p.nome(chi) }), righe = [[p.nomeAzione(i.azione, i.chi, i.tipo === 'cura' && i.bersaglio) + (i.perfora && i.colpi.length > 1 ? ', ' + p.t('grafica.pozzo.attraversa') : ''), C.testo]];
    if (i.perfora) righe.push(...this.righeColpi(i, stretti).map(t => [t, C.male]));
    else if (i.tipo === 'colpo') righe.push([i.nascosta ? `−${massimo} ${p.t('ui.aChissa')}` : i.tutti ? `−${minimo === massimo ? massimo : `${minimo}/${massimo}`} ${p.t('ui.aTutti')}`   // dal colpo più leggero al più forte
      : `−${i.danno} ${a(i.bersaglio)}${i.assorbito && !stretti ? ' ' + p.t('ui.scudo', { assorbito: i.assorbito }) : ''}`, C.male]);
    else if (i.tipo === 'carica') righe.push([`${p.t('ui.poi')} −${i.dannoDopo} ${i.tutti ? p.t('ui.aTutti') : a(i.bersaglio)}`, C.male]);
    else if (i.tipo === 'scalda') righe.push([p.t('ui.calorePiu', { livelli: i.scalda }), C.calore]);
    else if (i.tipo === 'salda') righe.push(i.cupola ? [p.t(i.tutti ? 'ui.alzaTutti' : 'ui.alzaSe'), C.oro] : [p.t(i.tutti ? 'ui.saldaTutti' : 'ui.saldaSe', { lastre: i.lastre }), C.scudo]);
    else if (i.tipo === 'cura') righe.push([`+${i.cura}`, C.bene]);
    else if (i.tipo === 'ozia') righe.push(i.regala ? [p.t('ui.punto', { punti: i.regala }), C.bene] : [i.cura ? `+${i.cura}` : p.t('ui.innocuo'), C.bene]);
    else if (i.tipo === 'acclama') righe.push([p.t('ui.favoreMeno', { favore: segno(i.favore) }), C.calore]);
    else if (i.tipo === 'sfida') righe.push([a(i.bersaglio), C.male]);
    else if (i.tipo === 'prende') righe.push([p.t('grafica.presi.chi', { chi: i.presi.map(id => p.nome(id)).join(', ') }), C.male]);
    else if (i.tipo === 'riscrive' && !stretti) righe.push([p.t('ui.riscrive'), C.oro]);
    else if (i.tipo === 'posa' && !stretti) righe.push([p.t('ui.simettePosa'), C.oro]);
    if (i.trucca && !stretti) righe.push([p.t('ui.trucca', { strati: i.trucca }), C.trucco]);
    if (i.perStrato) righe.push([p.t('ui.perStrato'), C.trucco]);
    if (i.accusa) righe.push([p.t('ui.accusa', { reati: i.accusa }), C.male]);
    if (i.perReato && !stretti) righe.push([p.t('ui.perReato'), C.male]);
    if (i.ritarda) {                          // con più bersagli, il più spostato
      const posti = (i.colpi || []).map(c => c.posti).filter(x => x !== undefined);
      righe.push([p.t('ui.ritarda'), C.scudo, posti.length && { verso: 1, posti: Math.max(...posti) }]);
    }
    if (i.pubblico) righe.push([p.t('ui.pubblicoDecide'), C.calore]);
    if (i.rotte) righe.push([p.t('ui.rotteDecidono'), C.scudo]);
    if (i.scaldaSe) righe.push([p.t('ui.calorePiu', { livelli: i.scaldaSe }), C.calore]);
    if (i.sfoga) righe.push([p.t('ui.sfoga'), C.calore]);
    if (i.riflesso && !stretti) righe.push([p.t('grafica.riflette', { danno: i.riflesso }), C.scudo]);
    if (i.lento) righe.push([p.t('grafica.pozzo.lento', { turni: i.lento }), C.scudo]);
    if (i.scotta) righe.push([p.t('grafica.pozzo.scotta', { turni: i.scotta }), C.marchio]);
    if (i.para) righe.push([p.t('ui.para', { chi: p.nome(R.parante(p.stato).id) }) + (i.perfora ? ', ' + p.t('grafica.pozzo.salva', { numero: p.salverebbe(i.para) }) : ''), C.intesa]);
    if (i.alPostoDi && !stretti && !(i.perfora && i.colpi.length > 3)) righe.push([p.t('ui.protegge', { chi: p.nome(i.alPostoDi) }), C.tenue]);
    return righe;
  }
  // Che cosa farà al suo turno. Lo stato delle regole è già avanti mentre si anima: si mostra solo quando sono allineati
  intento({ n, t: { g, pezzi }, su, attore, alta }, presi) {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, i = p.previsioni[n.id];
    if (!i || this.inBreve(n)) return;
    const vivi = R.vivi(p.stato.nemici), stretti = vivi.length > 3 || (vivi.length > 2 && F.largo < 380) || vivi.filter(x => D.nemici[x.tipo].capo).length > 1 || (vivi.length > 2 && vivi.some(x => p.previsioni[x.id]?.perfora && p.previsioni[x.id].colpi.length > 3));   // con quattro nemici, tre su uno schermo stretto o insieme a un colpo che ne attraversa tanti, o due boss, solo l'essenziale: altrimenti un'intenzione copre l'altra
    const righe = this.righeIntento(i, n, stretti);
    const l = Math.max(...righe.map(r => this.larga(r[0]) + (r[2] ? this.largaFreccia(r[2]) + 5 : 0))) + 28, h = righe.length * 13 + 5;

    const [sinistra, destra] = this.bordi(), { x: cx, y: cy } = attore.casa, cima = F.inquadra[1] + F.cima + (F.cima ? 4 + (R.conPubblico(p.stato) ? 26 : 0) + (p.stato.leggi || p.pozzo ? 26 : 0) : 38);
    const libero = (r, m) => presi.every(q => r[0] + r[2] + m <= q[0] || q[0] + q[2] + m <= r[0] || r[1] + r[3] + m <= q[1] || q[1] + q[3] + m <= r[1]);
    const base = cy - alta - 27 - BARRA_NEMICO - h - 3;
    let posto = null;
    const vicino = [0, -14, 14, -28, 28, -42, 42, -60, 60, -80, 80], lontano = [100, 125, 150, 175, 200, 225, 250].flatMap(d => [-d, d]);
    // Più lontano solo se accanto non c'è proprio posto, e attaccati agli altri solo se non ce n'è nemmeno lì
    for (const [scarti, passo, margine] of [[vicino, 4, 2], [lontano, 4, 2], [[...vicino, ...lontano], 1, 0]]) for (let su2 = 0; !posto && (!su2 || base - su2 >= cima); su2 += passo)
      for (const dx of scarti) {
        const r = [Math.max(sinistra, Math.min(destra - l, Math.round(cx - l / 2 + dx))), Math.max(cima, base - su2), l, h];   // se sopra non ci sta, si mette di fianco
        if (libero(r, margine)) { posto = r; break; }
      }
    // Un capo altissimo, con il nome già in cima: si mette al suo fianco, tra lui e la squadra, dove non copre nessuno
    const { fianco } = attore.a;
    for (let y = Math.max(cima, base); !posto && y + h < cy - 20; y += 4) for (const x of [cx - fianco - l - 4, cx + fianco + 4, cx - fianco - l - 24, cx + fianco + 24]) {
      const r = [Math.round(x), y, l, h];
      if (x >= sinistra && x + l <= destra && libero(r, 1)) { posto = r; break; }
    }
    posto ??= [Math.max(sinistra, Math.min(destra - l, Math.round(cx - l / 2))), Math.max(cima, base), l, h];
    presi.push(posto);
    const x = posto[0] - cx, y = posto[1] - cy, sotto = -alta - 27 - BARRA_NEMICO;
    if (sotto - (y + h) > 4) { g.fillStyle(C.bordo); g.fillRect(Math.max(x + 4, Math.min(x + l - 6, 0)), y + h, 2, sotto - y - h); }   // filo che lo lega al nemico
    const cade = i.cade && (i.tutti ? !p.nascosti.length : !p.vitaNascosta(i.bersaglio));
    this.scheda(x, y, l, h, C.scheda, cade ? C.male : C.bordo, g, cade ? 2 : 1);
    const icona = i.tipo === 'prende' ? 'preso' : i.perfora ? 'perfora' : i.tipo === 'scalda' || i.sfoga ? 'calore' : i.tipo === 'colpo' ? aspettoDi(inScena(n)).icona || aspettoDi(inScena(n)).modo : i.tipo === 'cura' ? 'cura' : i.tipo === 'carica' ? 'carica' : i.tipo === 'acclama' ? 'pubblico' : i.tipo === 'sfida' ? 'sfida' : i.tipo === 'posa' ? 'posa' : i.tipo === 'riscrive' ? 'legge' : i.tipo === 'ozia' ? (i.regala ? 'punto' : 'cura') : i.tipo === 'salda' ? (i.cupola ? 'cupola' : 'vetro') : 'altro';
    pezzi.add(this.scena.add.image(x + 5, y + Math.floor(h / 2) - 6, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0));
    righe.forEach(([testo, colore, mosso], k) => {
      su(x + 22, y + 4 + k * 13, testo, colore);
      if (mosso) this.freccia(g, su, x + 27 + this.larga(testo), y + 4 + k * 13, mosso);
    });
  }
  segui() {
    for (const [id, t] of this.targhe) {
      const a = this.scena.attori.get(id);
      if (!a) continue;
      t.c.setPosition(Math.round(a.x), Math.round(a.y + a.quota)).setAlpha(this.scena.regia.muto ? 0 : 1);   // durante la scena di una ulti nomi e barre si tolgono
      t.z.setPosition(a.x, a.y + 8);
    }
  }

  // Numeri che saltano fuori a ogni colpo
  numero(a, testo, colore, grande, giu = 0) {
    const scala = grande ? 3 : 2, x = Math.round(a.x), y = Math.round(a.y - a.a.piedi[1] - (a.eroe ? 14 : 48)) + giu;
    const c = this.scena.add.container(x, y).setDepth(PIANI.scritte + 5);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) c.add(this.scritta(dx * scala, dy * scala, testo, 0x14111c, scala).setOrigin(0.5));
    c.add(this.scritta(0, 0, testo, colore, scala).setOrigin(0.5));
    this.scena.muovi(c, { y: y - 16 }, 260).then(() => this.scena.pausa(300)).then(() => c.destroy());
  }
}
