/* LEGENDA: che cosa vogliono dire le icone degli stati. Un pulsante in un angolo la apre e la chiude, e la scelta resta anche dopo aver chiuso il gioco.
   Mostra solo quelli che si vedono in quel momento: prima lo scudo della squadra, che si vede sulle schede senza un'icona, poi i nemici, i personaggi e il resto. Se non ce ne sono, resta soltanto il pulsante.
   Quando si tocca qualcuno, o ci si ferma sopra con il mouse, lo stesso foglio parla solo di lui: la vita, che cosa farà, la sua ulti e tutti i suoi stati. Anche se la legenda è chiusa. */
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
    this.foglio = pannello.zona(0, 0, 10, 10, () => Effetti.tocco(() => this.tocca())).setDepth(PIANI.pannello + 7);
    this.foglio.input.enabled = false;
  }
  static get CHIAVE() { return 'wtvr-next-floor-grafica-legenda'; }   // come i volumi: resta in questo browser, fuori dal salvataggio
  static leggi() { try { return { si: true, no: false }[localStorage.getItem(this.CHIAVE)]; } catch { return undefined; } }
  // Finché non si sceglie è aperta, tranne dove coprirebbe le schede dei personaggi
  get aperta() { return this.voluta ?? !this.scena.formato.legenda.inBasso; }
  // Lo stesso posto serve al richiamo delle ulti e alla loro scena: finché ci sono, il foglio si toglie e poi torna
  get occupata() { return !!this.pannello.guida?.riquadro || !this.scena.formato.legenda.inBasso && !!(Qte.attesa(this.pannello.partita) || this.scena.qte?.mossa || this.scena.regia?.cinema); }
  cambia() {
    this.voluta = !this.aperta;
    this.pagina = 0;
    try { localStorage.setItem(Legenda.CHIAVE, this.voluta ? 'si' : 'no'); } catch { /* vale finché la pagina è aperta */ }
    this.pannello.disegna();
    const { partita: p } = this.pannello;
    if (this.senzaPosto && !p.scelta && !p.occupato) p.dico(() => p.t('grafica.legenda.senzaPosto'));   // aperta, ma non si vede: si dice perché, senza togliere la descrizione di una mossa scelta
  }
  get mostrata() { return Math.min(this.pagina, this.pagine.length - 1); }
  // Un tocco sul foglio: la pagina dopo, e dopo l'ultima di nuovo la prima. Il pulsante invece apre e chiude soltanto
  gira() {
    this.pagina = (this.mostrata + 1) % this.pagine.length;
    this.pannello.disegna();
  }
  // Il foglio di uno solo, dopo l'ultima pagina, si chiude
  tocca() {
    const { partita: p } = this.pannello;
    if (p.dettagli && this.mostrata >= this.pagine.length - 1) { this.pagina = 0; p.annulla(); } else if (this.pagine.length > 1) this.gira();
  }
  // Il suo tasto, da tastiera o controller: la apre, poi le pagine una alla volta, poi la chiude
  avanti() {
    if (this.pannello.partita.dettagli) return this.tocca();
    if (this.aperta && this.occupata) return;
    if (!this.aperta || this.mostrata >= this.pagine.length - 1) return this.cambia();
    this.gira();
  }

  static icona([gruppo, id]) { return ASPETTO.stati[gruppo][id]?.icona ?? ASPETTO.leggi[id]; }
  // Ciò che c'è in scena, ognuno una volta sola: [gruppo, stato]
  presenti() {
    const { partita: p } = this.pannello, visti = new Map(), segna = (gruppo, id) => { const chiave = gruppo + Legenda.icona([gruppo, id]); if (!visti.has(chiave)) visti.set(chiave, [gruppo, id]); };
    const scena = Stati.scena(p);
    if ([...p.vista.values()].some(u => u.pv > 0 && u.regola)) segna('nemici', 'regola');   // la regola del boss è la prima cosa da sapere
    if (scena.includes('scudo')) segna('scena', 'scudo');   // in fondo finiva sull'ultima pagina, e non lo trovava nessuno
    for (const gruppo of ['nemici', 'eroi']) for (const u of p.vista.values())
      if (u.pv > 0 && (u.lato === 'eroi') === (gruppo === 'eroi')) for (const [id] of gruppo === 'eroi' ? Stati.eroe(u, this.pannello.sfidato(u.id), p.vista, p.spinta) : Stati.nemico(u, p.vista)) segna(gruppo, id);
    for (const id of scena) segna('scena', id);
    return [...visti.values()];
  }
  // Da dove viene lo scudo: chi lo può dare, e come
  daChi() {
    const { partita: p } = this.pannello, T = (k, v) => p.t('grafica.scontro.scudo.' + k, v);
    return Stati.fontiScudo(p.stato).map(([id, come]) => ' ' + T('da', { chi: p.nomeEroe(id), come: come.map(c => (c === 'grazia' ? T(c) : D.nodi[c] ? T('nodo', { nodo: p.t(`nodi.${c}.nome`) }) : p.nomeMossa(c))).join(', ') })).join('');
  }
  // Una voce: l'icona e le sue righe. La prima comincia con il nome
  voce([gruppo, id], largo, numero = '') {
    const { partita: p } = this.pannello, legge = gruppo === 'scena' && ASPETTO.leggi[id], nome = p.t(legge ? `leggi.${id}.nome` : `grafica.legenda.${gruppo}.${id}.0`) + (numero && ' ' + numero) + ':';
    const suo = id === 'regola' && Glossario.chiHaRegola(p, 'regola');
    const testo = legge ? Glossario.minuscola(p.t(`leggi.${id}.testo`)) + '.' : suo ? Glossario.regola(suo, p, 'breve') : p.t(`grafica.legenda.${gruppo}.${id}.1`, Glossario.valori(p)) + (gruppo === 'scena' && id === 'scudo' ? this.daChi() : '');
    return { icona: Legenda.icona([gruppo, id]), nome, righe: this.aCapo(`${nome} ${testo}`, largo) };
  }
  // Tutto su uno solo: [icona, nome, testo] per ogni voce
  vociDi(u, largo) {
    const { pannello: q } = this, { partita: p } = q, eroe = u.lato === 'eroi', T = k => p.t('grafica.scontro.foglio.' + k), voci = [];
    voci.push(['cura', p.nome(u.id), p.vitaNascosta(u.id) ? p.t('ui.vitaNascosta') : `${p.cifra(u.pv)}/${p.cifra(u.pvMax)}`]);
    const scudo = eroe && u.scudo > 0 ? [this.voce(['scena', 'scudo'], largo, '+' + p.cifra(u.scudo))] : [];   // subito dopo la vita
    if (eroe) {
      const e = p.stato.eroi.find(x => x.id === u.id), id = e && (q.ultiDi(e) || (q.insieme() && R.coppia(p.stato).includes(e) && p.ulti)), { passiva } = D.personaggi[u.id];
      const arriva = q.inArrivo(u.id);
      if (arriva) voci.push(['mischia', T('arriva'), '−' + p.cifra(arriva)]);
      const con = e && R.altroDi(p.stato, e);
      if (con) voci.push(['turno', T('turnoInDue'), p.schermate.turnoInDue(u.id)]);
      if (id) voci.push([ASPETTO.mosse[id].icona, p.nomeMossa(id), p.testoMossa(id)]);
      if (passiva) voci.push(['stella', TESTI[p.lingua].passive[passiva].nome, Glossario.spiega('passive.' + passiva, p).testo]);
    } else if (!p.occupato) for (const { i, coperta } of p.intenti(u.id)) voci.push([coperta ? 'altro' : q.iconaIntento(i, u), T('fara'), coperta ? '?' : q.righeIntento(i, p.stato.nemici.find(n => n.id === u.id), false).map(r => r[0]).join(', ')]);
    if (u.regola) voci.push(['regola', Glossario.regola(u, p, 'nome'), `${Glossario.regola(u, p, 'breve')} ${Glossario.puntoRegola(u, p)}`]);
    const scritte = voci.map(([icona, nome, testo]) => ({ icona, nome: nome + ':', righe: this.aCapo(`${nome}: ${testo}`, largo) }));
    const suoi = eroe ? Stati.eroe(u, q.sfidato(u.id), p.vista, p.spinta) : Stati.nemico(u, p.vista).filter(([id]) => id !== 'regola');   // la sua regola è già scritta qui sopra, per intero
    // Il numero accanto al nome, come sotto ai suoi piedi
    return [scritte[0], ...scudo, ...scritte.slice(1), ...suoi.map(([id, n]) => this.voce([eroe ? 'eroi' : 'nemici', id], largo, eroe && !(n > 1 || n % 1 || ASPETTO.stati.eroi[id].conta) ? '' : /^[\d.]+$/.test(n) ? p.cifra(+n) : String(n)))];
  }
  // Una voce più alta dello spazio continua nella pagina dopo, con la stessa icona
  spezza(voce, alto) {
    let n = voce.righe.length;
    while (n > 1 && ASPETTO.legenda.voce(n) > alto) n--;
    return Array.from({ length: Math.ceil(voce.righe.length / n) }, (_, i) => ({ icona: voce.icona, nome: i ? '' : voce.nome, righe: voce.righe.slice(i * n, i * n + n) }));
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
    const uno = !this.occupata && this.pannello.daLeggere?.(), [px, cimaFoglio, largo, tutto] = L.foglio, targhe = this.pannello.inVista?.().length || 0, giu = L.inBasso || targhe < 2 ? 0 : (targhe - 1) * PASSO_ETICHETTE, py = cimaFoglio + giu, dentro = largo - A.bordo * 2 - A.icona;
    // In orizzontale finisce prima di ciò che c'è sopra ai personaggi. Il foglio di uno solo no: resta finché si guarda lui, e ha voci più lunghe
    const alto = Math.min(tutto - giu, uno || F.cima ? Infinity : this.pannello.cimaEroi() - py) - A.bordo * 2, apre = !uno && aperta && !this.occupata;
    this.senzaPosto = apre && alto < A.voce(1);   // nemmeno una riga: resta il pulsante, e di ognuno si legge toccandolo
    const presenti = uno ? [uno] : apre && !this.senzaPosto ? this.presenti() : [];
    if (this.uno !== uno?.id) { this.uno = uno?.id; if (uno) this.pagina = 0; }
    const tutte = uno ? this.vociDi(uno, dentro) : presenti.flatMap(s => this.spezza(this.voce(s, dentro), alto));
    this.pagine = this.impagina(tutte, Math.max(alto, ...tutte.map(v => A.voce(v.righe.length))));   // una voce più lunga di una pagina la allunga: capita solo nel foglio di uno solo
    // Accanto al pulsante ci sono il favore del pubblico, le leggi, la moneta del Pozzo o le ulti di due compagni: lì il nome non ci sta, resta l'icona. Con due targhe una sotto all'altra il foglio scende
    const nome = R.conPubblico(p.stato) || p.leggi || p.pozzo || p.bivio || p.quote || targhe ? '' : p.t('grafica.legenda.nome'), l = nome ? this.larga(nome) + 27 : A.tasto;
    this.scheda(x, y, l, A.tasto, C.scheda, aperta ? C.oro : C.bordo);
    this.icona(x + 5, y + Math.floor((A.tasto - 13) / 2), 'legenda');
    this.testo(x + 22, y + 6, nome, aperta ? C.oro : C.testo);
    this.tasto.setPosition(x - 3, y - 3).setSize(l + 6, A.tasto + 6);
    this.foglio.input.enabled = presenti.length > 0;
    if (!presenti.length) return;
    const { voci, alto: pieno } = this.pagine[this.mostrata], tante = this.pagine.length > 1, a = pieno + A.bordo * 2;
    const lf = Math.max(...voci.flatMap(v => v.righe.map(r => this.larga(r)))) + A.bordo * 2 + A.icona;
    this.scheda(px, py, lf, a, C.fondo, uno ? C.bordoVivo : C.bordo);
    const conto = `${this.mostrata + 1}/${this.pagine.length}`, lc = this.larga(conto), basso = !F.cima && a < 26, giro = Math.max(A.giro, lc + (basso ? 17 : 8));   // basso: con una riga sola la freccia sta accanto al numero, non sotto
    this.foglio.setPosition(px, py).setSize(lf + (tante ? giro : 0), a);   // dove toccare per la pagina dopo: il foglio e la sua colonna
    if (tante) {                              // a che pagina si è, e una freccia
      const gx = px + lf - 1, su = py + Math.floor((a - (basso ? 11 : 23)) / 2), cx = gx + Math.floor((giro - lc - (basso ? 9 : 0)) / 2), [fx, fy] = basso ? [cx + lc + 4, su + 1] : [gx + Math.floor(giro / 2) - 2, su + 14];
      this.scheda(gx, py, giro, a, C.scheda, C.oro);
      this.testo(cx, su, conto, C.oro);
      this.fondo.fillStyle(C.oro);
      for (let i = 0; i < 5; i++) this.fondo.fillRect(fx + i, fy + i, 1, 9 - i * 2);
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
