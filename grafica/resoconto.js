/* RESOCONTO: a fine scontro, chi ha fatto e preso più danno, chi ha curato di più e il colpo più forte. I numeri li tiene R.conta, in stato.conto.
   Una colonna nuova è una voce di COLONNE, con lo stesso nome che ha nel conto e in grafica.resoconto. */
const COLONNE = [{ id: 'danni', icona: 'mischia' }, { id: 'cure', icona: 'cura' }, { id: 'subiti', icona: 'scudo' }];
Object.assign(Schermate.prototype, {
  // Si apre prima della pagina che verrebbe comunque. poi: come si va avanti
  dopoScontro(conto, poi) {
    if (!conto || !Object.keys(conto.eroi).length) return poi();
    this.partita.pannello.totale.togli();
    Object.assign(this, { contoAperto: conto, seguito: poi });
    this.vai('resoconto');
  },
  nomeAttacco({ tipo, id }) {
    const { partita: p } = this;
    return tipo === 'mossa' ? p.nomeMossa(id) : tipo === 'risposta' ? p.t('risposte.' + id) : p.t('grafica.resoconto.' + tipo);
  },
  resoconto(f, p) {
    const C = ASPETTO.colori, t = k => p.t('grafica.resoconto.' + k), { eroi, forte } = this.contoAperto, avanti = () => { this.indietro = null; this.seguito(); };
    const chi = p.stato.eroi.map(e => e.id), voce = (id, k) => Math.round(eroi[id]?.[k] || 0), cima = Object.fromEntries(COLONNE.map(({ id }) => [id, Math.max(...chi.map(c => voce(c, id)))]));
    this.finestra(() => {
      f.titolo(t('titolo'));
      const largo = Math.min(f.largo, 420), x = f.x + Math.floor((f.largo - largo) / 2), nomi = Math.max(76, Math.floor(largo * 0.28)), passo = Math.floor((largo - nomi) / COLONNE.length), destra = i => x + nomi + passo * (i + 1) - 6;
      const icone = COLONNE.every(({ id }) => passo > f.larga(t(id)) + 26);
      COLONNE.forEach(({ id, icona }, i) => {
        const parola = t(id);
        f.testo(destra(i) - f.larga(parola), f.y + 2, parola, C.tenue);
        if (icone) f.icona(destra(i) - f.larga(parola) - 17, f.y + 1, icona);
      });
      f.y += 17;
      chi.forEach((id, riga) => {
        if (riga % 2 === 0) { f.fondo.fillStyle(C.scheda); f.fondo.fillRect(x, f.y, largo, 22); }
        f.ritratto(x + 1, f.y + 1, { id, tipo: id });
        const nome = p.nomeEroe(id);
        f.testo(x + 26, f.y + 6, f.larga(nome) <= nomi - 28 ? nome : f.aCapo([...nome].join(' '), nomi - 34)[0].replaceAll(' ', '') + '.', C.testo);
        COLONNE.forEach(({ id: k }, i) => {
          const n = voce(id, k), primo = n > 0 && n === cima[k], scritto = n ? p.breve(n) : '0', X = destra(i) - f.larga(scritto);
          if (primo) { f.fondo.fillStyle(C.scelta); f.fondo.fillRect(X - 5, f.y + 2, f.larga(scritto) + 9, 18); }
          f.testo(X, f.y + 6, scritto, primo ? C.oro : n ? C.testo : C.tenue);
        });
        f.y += 22;
      });
      f.y += 8;
      if (forte) {
        const di = forte.da.map(id => p.nomeEroe(id)).join(' + ');
        f.paragrafo(`${t('forte')}: ${p.cifra(Math.round(forte.totale))}`, C.oro, true);
        f.paragrafo(`${this.nomeAttacco(forte)}${di ? ', ' + di : ''}`, C.testo, true);
      }
      f.y += 4;
      f.fila([{ testo: t('avanti'), vivo: true, azione: avanti }], 34);
    });
    this.indietro = avanti;
  },
});
