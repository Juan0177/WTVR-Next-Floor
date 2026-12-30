/* INSIEME: le ulti di due compagni. Quando hanno tutti e due l'energia che serve (lo dice R.bloccoUlti, e può bastare meno di quella della propria) compare la loro targa, sotto alle altre: i due volti e il nome.
   Se sono tante restano solo i volti. I tasti e il controller le trovano in listaUlti, dopo quelle di ognuno. */
const coppiePronte = p => (p.auto || !p.stato ? [] : R.ultiInsieme(p.stato).filter(id => !R.bloccoUlti(p.stato, id)));
ETICHETTE.push({ id: 'insieme', c: p => coppiePronte(p).length > 0, tocca: null, disegna: q => q.disegnaCoppie(), parole: [] });   // non si tocca lei: si toccano le sue
Object.assign(Pannello.prototype, {
  // { id, di, con, posto, nome }: una accanto all'altra, con i nomi se ci stanno tutti
  coppiePronte() {
    const p = this.partita, ids = coppiePronte(p);
    if (!ids.length) return [];
    const F = this.scena.formato, [x, su] = F.favore, y = su + ETICHETTE.filter(e => e.id !== 'insieme' && e.c(p)).length * PASSO_ETICHETTE, spazio = (F.cima ? F.largo - 4 : Math.floor(F.largo / 2) - 14) - x;
    const tasto = Controller.modo ? 15 : 0, larga = nome => 42 + tasto + (nome ? this.larga(nome) + 9 : 0), tutte = nomi => nomi.reduce((t, n) => t + larga(n) + 4, -4);
    const nomi = [ids.map(id => p.nomeMossa(id)), ids.map(() => '')].find(n => tutte(n) <= spazio) || ids.map(() => '');
    let X = x;
    return ids.map((id, i) => { const l = larga(nomi[i]), posto = [X, y, l, ALTA_ETICHETTA]; X += l + 4; return { id, di: D.ulti[id].di, con: D.ulti[id].con, nome: nomi[i], posto }; });
  },
  disegnaCoppie() {
    const p = this.partita, C = ASPETTO.colori, tutte = this.coppiePronte();
    for (const { id, di, con, nome, posto: [x, y, l, a] } of tutte) {
      this.scheda(x, y, l, a, C.energiaPiena, this.bordoUlti(id, p.scelta === id || p.ultiChiesta === id, true), this.fondo, 2);
      [di, con].forEach((chi, i) => {
        const u = p.vista.get(chi);
        this.fondo.fillStyle(this.colore(u)); this.fondo.fillRect(x + 2 + i * 19, y + 2, 19, a - 4);
        this.ritratto(x + 1 + i * 19, y + 1, u);
      });
      if (nome) this.testo(x + 46, y + 5, nome);
    }
    const [x, , l] = tutte.at(-1).posto;
    return x + l - tutte[0].posto[0];
  },
});
