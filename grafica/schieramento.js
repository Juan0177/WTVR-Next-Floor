/* SCHIERAMENTO: la pagina prima di ogni piano con due metà. Fa vedere chi c'è in ognuna, con vita, difesa e resistenze, e lascia scegliere
   quale squadra ci va. Le regole (R.mete, R.scambiaMete, R.entraMeta) sono in prototipo/index.html. */
Object.assign(Schermate.prototype, {
  meta(chiave, valori) { return this.partita.t('grafica.schieramento.' + chiave, valori); },
  nomeSquadra(quale) { return this.partita.t(quale === 'gilda' ? 'sede.squadra' : 'sede.storia'); },
  // Con due squadre, chi sta scegliendo un buff o come riposare
  chiSceglie(f, p, chiave) { if (p.stato.schiera) f.paragrafo(this.meta(chiave, { squadra: this.nomeSquadra(p.stato.gilda ? 'gilda' : 'storia') }), ASPETTO.colori.testo, true); },
  schieramento(f, p) {
    const { stato } = p, due = R.mete(stato), { meta } = stato.schiera, qui = due[meta], puo = !meta;
    const cambia = () => { if (R.scambiaMete(stato)) { Effetti.fai('tocco'); p.incassa([]); this.rifai(); } };
    this.finestra(() => {
      f.titolo(this.meta('titolo', { piano: stato.piano }));
      f.paragrafo(this.meta(puo ? 'testo' : 'poi', { squadra: this.nomeSquadra(qui.squadra) }), undefined, true);
      f.colonne(due.map((m, i) => () => this.cartaMeta(f, p, m, i, i === meta, puo ? cambia : null)), 150);
      f.fila([puo && { testo: this.meta('scambia'), azione: cambia }, { testo: this.meta('entra'), vivo: true, azione: () => { if (R.entraMeta(stato)) { Effetti.fai('porta'); p.incassa([]); p.piano(); } } }], 36);
    });
  },
  // Una metà: la stagione, la squadra che ci va, e i nemici uno sotto all'altro
  cartaMeta(f, p, { stagione, squadra, fatta, nemici }, i, qui, azione) {
    const C = ASPETTO.colori, { x, y, largo: l } = f, A = ASPETTO.stagioni[stagione], altri = p.stato.schiera.altra.eroi, eroi = (squadra === 'gilda') === !!p.stato.gilda ? p.stato.eroi : altri, passo = Math.min(28, Math.floor((l - 16 - 26) / (eroi.length - 1)));
    const pezzi = [], scrivi = (X, Y, t, c) => pezzi.push(() => f.testo(X, Y, t, c)), dentro = l - 16;
    let Y = y + 8;
    scrivi(x + 26, Y, this.meta(`stagioni.${stagione}`), A.colore);
    if (fatta) scrivi(x + l - 8 - f.larga(this.meta('superata')), Y, this.meta('superata'), C.bene);
    Y += 16;
    for (const r of f.aCapo(this.nomeSquadra(squadra), dentro)) { scrivi(x + 8, Y, r, C.testo); Y += 14; }
    const facce = Y; Y += 32;
    for (const n of nemici) {
      const X = x + 36, su = Y, vita = `${p.breve(n.pv)}${n.barre > 1 ? ' x' + n.barre : ''}`;
      pezzi.push(() => { f.scheda(x + 7, su, 24, 24, C.spento, C.bordo); f.ritratto(x + 9, su + 2, { tipo: n.tipo, lato: 'nemici' }); });
      for (const r of f.aCapo(p.t(`nemici.${n.tipo}.nome`), l - 44)) { scrivi(X, Y, r, C.testo); Y += 14; }
      pezzi.push(((Y0) => () => { f.icona(X, Y0 - 2, 'cura'); f.testo(X + 16, Y0, vita, C.testo); if (n.difesa) { const D0 = X + 16 + f.larga(vita) + 8; f.icona(D0, Y0 - 2, 'corazza'); f.testo(D0 + 16, Y0, Math.round(n.difesa * 100) + '%', C.testo); } })(Y));
      Y += 16;
      // Prima ciò che teme, che è quello che serve per scegliere
      for (const [chiave, colore, quali] of [['teme', C.bene, e => e < 0], ['resiste', C.male, e => e > 0]]) {
        const voci = Object.entries(n.resiste).filter(([, v]) => quali(v));
        if (!voci.length) continue;
        const nome = this.meta(chiave);
        let q = x + 8;
        scrivi(q, Y, nome, colore);
        q += f.larga(nome) + 6;
        for (const [e, v] of voci) {
          const numero = Math.round(Math.abs(v) * 100) + '%', serve = 15 + f.larga(numero);
          if (q + serve > x + l - 8) { q = x + 8 + f.larga(nome) + 6; Y += 15; }
          const X0 = q, Y0 = Y;
          pezzi.push(() => { f.icona(X0, Y0 - 2, ASPETTO.elementi[e]); f.testo(X0 + 15, Y0, numero, C.testo); });
          q += serve + 7;
        }
        Y += 15;
      }
      Y += 5;
    }
    const a = Y - y + 2;
    f.scheda(x, y, l, a, fatta ? C.fatta : qui ? C.scheda : C.spento, qui ? A.colore : C.bordo, f.fondo, qui ? 2 : 1);
    f.icona(x + 8, y + 6, A.icona);
    for (const e of eroi.keys()) {
      const { tipo, pv } = eroi[e], X = x + 8 + e * passo;
      f.scheda(X, facce, 26, 26, C.spento, pv > 0 ? C.bene : C.male);
      f.fondo.fillStyle(f.colore({ tipo })); f.fondo.fillRect(X + 2, facce + 2, 22, 22);
      f.ritratto(X + 3, facce + 3, { tipo, lato: 'eroi' });
    }
    for (const fai of pezzi) fai();
    if (azione) f.tocchi.push({ x, y, l, a, azione });
    f.y += a + 6;
  },
});
