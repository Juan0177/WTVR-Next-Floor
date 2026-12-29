/* TURNI: la barra in alto a sinistra. Un gettone per ogni azione, con quanto manca; a parte dal resto, perché scorre. */
Object.assign(Pannello.prototype, {
  // --- Barra dei turni: un gettone per ogni azione, con quanto manca ------
  postoTurno(i) { return i ? 8 + i * 29 : 0; },
  turnoIn(x) { return x < 34 ? 0 : Math.floor((x - 8) / 29); },   // il contrario: quale ritratto sta in quel punto della barra
  gettone({ id, tra }, i, bordo) {
    const C = ASPETTO.colori, u = this.partita.vista.get(id), l = i ? 26 : 32, g = this.scena.add.graphics(), c = this.scena.add.container(0, 0, [g]);
    if (this.puntato === id) bordo ??= C.testo;   // quello su cui sta il mouse, qui o in scena
    this.scheda(0, 0, l, ALTO_TURNO, this.colore(u), bordo ?? (i ? 0x14111c : C.bordoVivo), g, bordo || !i ? 2 : 1);
    g.fillStyle(0x14111c); g.fillRect(2, 21, l - 4, 11);
    g.fillStyle(u.lato === 'eroi' ? C.intesa : C.vitaBassa); g.fillRect(2, ALTO_TURNO - 4, l - 4, 2);
    const testa = this.ritratto((l - 20) / 2, 2, u), numero = this.scritta(0, 21, '', C.testo);
    this.pezzi.remove(testa);
    c.add([testa, numero]);
    if (u.lettera && u.lato !== 'eroi') this.orlata((x, y, t, colore) => c.add(this.scritta(x, y, t, colore)), l - 10, 2, u.lettera, C.testo);   // due uguali si distinguono, come accanto al nome
    if (!i) { const o = this.icona(l - 2, 10, 'turno'); this.pezzi.remove(o); c.add(o); }
    c.segna = v => { const s = String(Math.round(v)); if (numero.text !== s) numero.setText(s).setX(Math.floor((l - this.larga(s)) / 2) + 1); };
    c.segna(tra);
    this.gettoni.add(c);
    return c;
  },
  // Dove finisce un round: tra l'ultimo ritratto di quel round e il primo del prossimo. { round: quello che comincia, i: il posto del suo primo ritratto }
  finiRound(barra) { return barra.flatMap((t, i) => (i && t.round > barra[i - 1].round ? [{ round: t.round, i }] : [])); },
  // Un'asta tra i due ritratti, con il numero del round che comincia su una bandierina
  bandierina(round) {
    const C = ASPETTO.colori, g = this.scena.add.graphics(), n = String(round), l = this.larga(n) + 5, numero = this.scritta(5, -1, n, 0x14111c), c = this.scena.add.container(0, 0, [g, numero]);
    g.fillStyle(0x14111c); g.fillRect(-1, -2, 5, ALTO_TURNO + 4); g.fillRect(3, -2, l + 1, 13);
    g.fillStyle(C.oro); g.fillRect(0, -1, 3, ALTO_TURNO + 2); g.fillRect(3, -1, l, 11);
    this.gettoni.add(c);
    return c;
  },
  postoFine(i) { return this.postoTurno(i) - 3; },
  disegnaTurni() {
    const [tx, ty] = this.scena.formato.turni;
    if (this.scorre) return;                  // i gettoni si stanno muovendo: li ridisegna chi li muove
    this.gettoni.removeAll(true);
    this.partita.turni.forEach((t, i) => this.gettone(t, i).setPosition(tx + this.postoTurno(i), ty));
    for (const f of this.finiRound(this.partita.turni)) this.bandierina(f.round).setPosition(tx + this.postoFine(f.i), ty);
    if (this.gettoni.length) this.gettoni.bringToTop(this.gettoni.getAt(0));   // la sua freccia sta sopra al ritratto dopo
  },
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
  },
  muoviTurni(k) {
    const [tx, ty] = this.scena.formato.turni, onda = Math.sin(Math.PI * k);
    for (const { c, da, verso, suo, tra } of this.scorre.passi) {
      const [x, X] = [da, verso].map(i => this.postoTurno(i)), urto = suo && da === verso ? this.scorre.urto * onda : 0;   // non scavalca nessuno: una spinta e torna
      c.setPosition(tx + Math.round(x + (X - x) * k + urto), ty + (suo ? Math.round(6 * onda) : 0));
      c.segna(tra[0] + (tra[1] - tra[0]) * k);
    }
    for (const { c, da, verso } of this.scorre.fini) c.setPosition(tx + Math.round(this.postoFine(da) + (this.postoFine(verso) - this.postoFine(da)) * k), ty);
  },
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
  },
  // Se cambia la schermata a metà, la barra salta subito al suo stato finale
  interrompiTurni() {
    const { moto, fine } = this.scorre || {};
    this.scorre = null;
    moto?.remove();
    fine?.();
  },
});
