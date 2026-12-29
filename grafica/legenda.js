/* LEGENDA: che cosa vogliono dire le icone degli stati. Un pulsante in un angolo la apre e la chiude, e la scelta resta anche dopo aver chiuso il gioco.
   Mostra solo gli stati che qualcuno ha addosso in quel momento, prima quelli dei nemici: se non ce ne sono, resta soltanto il pulsante. */
class Legenda extends Mattoni {
  constructor(pannello) {
    super(pannello.scena, PIANI.pannello + 6);
    this.pannello = pannello;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.pagina = 0;
    this.voluta = Legenda.leggi();
    this.tasto = pannello.zona(0, 0, 10, 10, () => Effetti.tocco(() => this.cambia()));
    this.foglio = pannello.zona(0, 0, 10, 10, () => Effetti.tocco(() => this.avanti())).setDepth(PIANI.pannello + 7);
    this.foglio.input.enabled = false;
  }
  static get CHIAVE() { return 'wtvr-next-floor-grafica-legenda'; }   // come i volumi: resta in questo browser, fuori dal salvataggio
  static leggi() { try { return { si: true, no: false }[localStorage.getItem(this.CHIAVE)]; } catch { return undefined; } }
  // Finché non si sceglie è aperta, tranne dove coprirebbe le schede dei personaggi
  get aperta() { return this.voluta ?? !this.scena.formato.legenda.inBasso; }
  // Lo stesso posto serve al richiamo delle ulti e alla loro scena: finché ci sono, il foglio si toglie e poi torna
  get occupata() { return !this.scena.formato.legenda.inBasso && !!(Qte.attesa(this.pannello.partita) || this.scena.qte?.mossa || this.scena.regia?.cinema); }
  cambia() {
    this.voluta = !this.aperta;
    this.pagina = 0;
    try { localStorage.setItem(Legenda.CHIAVE, this.voluta ? 'si' : 'no'); } catch { /* vale finché la pagina è aperta */ }
    this.pannello.disegna();
  }
  // Un tocco sulla legenda, o il suo tasto: la apre, poi le pagine una alla volta, poi la chiude
  avanti() {
    if (this.aperta && this.occupata) return;
    if (!this.aperta || this.pagina >= this.pagine.length - 1) return this.cambia();
    this.pagina++;
    this.pannello.disegna();
  }

  // Gli stati in scena, ognuno una volta sola: [gruppo, stato]
  presenti() {
    const { partita: p } = this.pannello, visti = new Map(), segna = (gruppo, id) => { const { icona } = ASPETTO.stati[gruppo][id]; const chiave = gruppo + icona; if (!visti.has(chiave)) visti.set(chiave, [gruppo, id]); };
    for (const gruppo of ['nemici', 'eroi']) for (const u of p.vista.values())
      if (u.pv > 0 && (u.lato === 'eroi') === (gruppo === 'eroi')) for (const [id] of gruppo === 'eroi' ? Stati.eroe(u, this.pannello.sfidato(u.id), p.vista) : Stati.nemico(u, p.vista)) segna(gruppo, id);
    return [...visti.values()];
  }
  // Una voce: l'icona e le sue righe. La prima comincia con il nome
  voce([gruppo, id], largo) {
    const { partita: p } = this.pannello, nome = p.t(`grafica.legenda.${gruppo}.${id}.0`) + ':', testo = p.t(`grafica.legenda.${gruppo}.${id}.1`, Glossario.valori(p));
    return { icona: ASPETTO.stati[gruppo][id].icona, nome, righe: this.aCapo(`${nome} ${testo}`, largo) };
  }
  // Le voci divise in pagine che stanno nello spazio che c'è
  impagina(voci, alto) {
    const pagine = [[]], misura = v => v.reduce((t, { righe }) => t + ASPETTO.legenda.voce(righe.length), 0);
    for (const v of voci) { if (pagine.at(-1).length && misura([...pagine.at(-1), v]) > alto) pagine.push([]); pagine.at(-1).push(v); }
    return pagine.map(v => ({ voci: v, alto: misura(v) }));
  }
  disegna() {
    this.pulisci();
    const { partita: p } = this.pannello, C = ASPETTO.colori, F = this.scena.formato, A = ASPETTO.legenda, L = F.legenda, [x, y] = L.tasto, { aperta } = this;
    const presenti = aperta && !this.occupata ? this.presenti() : [], [px, py, largo, alto] = L.foglio, dentro = largo - A.bordo * 2 - A.icona;
    this.pagine = this.impagina(presenti.map(s => this.voce(s, dentro)), alto - A.bordo * 2);
    this.pagina = Math.min(this.pagina, this.pagine.length - 1);
    // Accanto al pulsante c'è il favore del pubblico, o la moneta del Pozzo: lì il nome non ci sta, resta l'icona. Con più pagine il pulsante dice a quale si è
    const tante = this.pagine.length > 1 ? `${this.pagina + 1}/${this.pagine.length}` : '', nome = R.conPubblico(p.stato) || p.leggi || p.pozzo ? '' : [p.t('grafica.legenda.nome'), tante].filter(Boolean).join(' '), l = nome ? this.larga(nome) + 27 : A.tasto;
    this.scheda(x, y, l, A.tasto, C.scheda, aperta ? C.oro : C.bordo);
    this.icona(x + 5, y + Math.floor((A.tasto - 13) / 2), 'legenda');
    this.testo(x + 22, y + 6, nome, aperta ? C.oro : C.testo);
    this.tasto.setPosition(x - 3, y - 3).setSize(l + 6, A.tasto + 6);
    this.foglio.input.enabled = presenti.length > 0;
    if (!presenti.length) return;
    const { voci, alto: pieno } = this.pagine[this.pagina], a = pieno + A.bordo * 2;
    const lf = Math.max(...voci.flatMap(v => v.righe.map(r => this.larga(r)))) + A.bordo * 2 + A.icona;
    this.scheda(px, py, lf, a, C.fondo, C.bordo);
    this.foglio.setPosition(px, py).setSize(lf, a);
    let yy = py + A.bordo;
    for (const { icona, nome: n, righe } of voci) {
      const h = A.voce(righe.length);
      this.icona(px + A.bordo, yy + 1, icona);
      righe.forEach((r, i) => {
        const X = px + A.bordo + A.icona, prima = i ? '' : n;
        if (prima) this.testo(X, yy + 2, prima, C.oro);
        this.testo(X + this.larga(prima), yy + 2 + i * A.riga, r.slice(prima.length), C.testo);
      });
      yy += h;
    }
  }
  nascondi(si) {
    for (const o of [this.fondo, this.pezzi]) o.setVisible(!si);
    this.tasto.input.enabled = !si;
    if (si) this.foglio.input.enabled = false;
  }
}
