/* LEGENDA: che cosa vogliono dire le icone degli stati. Un pulsante in un angolo la apre e la chiude, e la scelta resta anche dopo aver chiuso il gioco.
   Mostra solo quelli che si vedono in quel momento: prima i nemici, poi i personaggi, poi il resto. Se non ce ne sono, resta soltanto il pulsante. */
class Legenda extends Mattoni {
  constructor(pannello) {
    super(pannello.scena, PIANI.pannello + 6);
    this.pannello = pannello;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.pagina = 0;                          // quella scelta: se per un momento ce ne sono di meno si vede l'ultima, poi si torna qui
    this.pagine = [];
    this.voluta = Legenda.leggi();
    this.tasto = pannello.zona(0, 0, 10, 10, () => Effetti.tocco(() => this.cambia()));
    this.foglio = pannello.zona(0, 0, 10, 10, () => this.pagine.length > 1 && Effetti.tocco(() => this.gira())).setDepth(PIANI.pannello + 7);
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
  get mostrata() { return Math.min(this.pagina, this.pagine.length - 1); }
  // Un tocco sul foglio: la pagina dopo, e dopo l'ultima di nuovo la prima. Il pulsante invece apre e chiude soltanto
  gira() {
    this.pagina = (this.mostrata + 1) % this.pagine.length;
    this.pannello.disegna();
  }
  // Il suo tasto, da tastiera o controller: la apre, poi le pagine una alla volta, poi la chiude
  avanti() {
    if (this.aperta && this.occupata) return;
    if (!this.aperta || this.mostrata >= this.pagine.length - 1) return this.cambia();
    this.gira();
  }

  static icona([gruppo, id]) { return ASPETTO.stati[gruppo][id]?.icona ?? ASPETTO.leggi[id]; }
  // Ciò che c'è in scena, ognuno una volta sola: [gruppo, stato]
  presenti() {
    const { partita: p } = this.pannello, visti = new Map(), segna = (gruppo, id) => { const chiave = gruppo + Legenda.icona([gruppo, id]); if (!visti.has(chiave)) visti.set(chiave, [gruppo, id]); };
    for (const gruppo of ['nemici', 'eroi']) for (const u of p.vista.values())
      if (u.pv > 0 && (u.lato === 'eroi') === (gruppo === 'eroi')) for (const [id] of gruppo === 'eroi' ? Stati.eroe(u, this.pannello.sfidato(u.id), p.vista) : Stati.nemico(u, p.vista)) segna(gruppo, id);
    for (const id of Stati.scena(p)) segna('scena', id);
    return [...visti.values()];
  }
  // Una voce: l'icona e le sue righe. La prima comincia con il nome
  voce([gruppo, id], largo) {
    const { partita: p } = this.pannello, legge = gruppo === 'scena' && ASPETTO.leggi[id], nome = p.t(legge ? `leggi.${id}.nome` : `grafica.legenda.${gruppo}.${id}.0`) + ':';
    const testo = legge ? Glossario.minuscola(p.t(`leggi.${id}.testo`)) + '.' : p.t(`grafica.legenda.${gruppo}.${id}.1`, Glossario.valori(p));
    return { icona: Legenda.icona([gruppo, id]), nome, righe: this.aCapo(`${nome} ${testo}`, largo) };
  }
  // Le voci divise in pagine che stanno nello spazio che c'è
  impagina(voci, alto) {
    const pagine = [[]], misura = v => v.reduce((t, { righe }) => t + ASPETTO.legenda.voce(righe.length), 0);
    for (const v of voci) { if (pagine.at(-1).length && misura([...pagine.at(-1), v]) > alto) pagine.push([]); pagine.at(-1).push(v); }
    return pagine.map(v => ({ voci: v, alto: misura(v) }));
  }
  disegna() {
    this.pulisci();
    this.riquadro = null;                     // quanto spazio prende il foglio: le intenzioni dei nemici si scansano
    const { partita: p } = this.pannello, C = ASPETTO.colori, F = this.scena.formato, A = ASPETTO.legenda, L = F.legenda, [x, y] = L.tasto, { aperta } = this;
    const presenti = aperta && !this.occupata ? this.presenti() : [], [px, py, largo, alto] = L.foglio, dentro = largo - A.bordo * 2 - A.icona;
    this.pagine = this.impagina(presenti.map(s => this.voce(s, dentro)), alto - A.bordo * 2);
    // Accanto al pulsante ci sono il favore del pubblico, le leggi o la moneta del Pozzo: lì il nome non ci sta, resta l'icona
    const nome = R.conPubblico(p.stato) || p.leggi || p.pozzo || p.bivio ? '' : p.t('grafica.legenda.nome'), l = nome ? this.larga(nome) + 27 : A.tasto;
    this.scheda(x, y, l, A.tasto, C.scheda, aperta ? C.oro : C.bordo);
    this.icona(x + 5, y + Math.floor((A.tasto - 13) / 2), 'legenda');
    this.testo(x + 22, y + 6, nome, aperta ? C.oro : C.testo);
    this.tasto.setPosition(x - 3, y - 3).setSize(l + 6, A.tasto + 6);
    this.foglio.input.enabled = presenti.length > 0;
    if (!presenti.length) return;
    const { voci, alto: pieno } = this.pagine[this.mostrata], tante = this.pagine.length > 1, a = pieno + A.bordo * 2;
    const lf = Math.max(...voci.flatMap(v => v.righe.map(r => this.larga(r)))) + A.bordo * 2 + A.icona;
    this.scheda(px, py, lf, a, C.fondo, C.bordo);
    const conto = `${this.mostrata + 1}/${this.pagine.length}`, giro = Math.max(A.giro, this.larga(conto) + 8);
    this.foglio.setPosition(px, py).setSize(lf + (tante ? giro : 0), a);   // dove toccare per la pagina dopo: il foglio e la sua colonna
    if (tante) {                              // a che pagina si è, e una freccia
      const gx = px + lf - 1, su = py + Math.floor((a - 23) / 2);
      this.scheda(gx, py, giro, a, C.scheda, C.oro);
      this.testo(gx + Math.floor((giro - this.larga(conto)) / 2), su, conto, C.oro);
      this.fondo.fillStyle(C.oro);
      for (let i = 0; i < 5; i++) this.fondo.fillRect(gx + Math.floor(giro / 2) - 2 + i, su + 14 + i, 1, 9 - i * 2);
    }
    this.riquadro = [px, py, lf + (tante ? giro : 0), a];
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
