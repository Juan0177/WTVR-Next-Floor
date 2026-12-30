/* ETICHETTE: le targhe sotto alla barra dei turni, accanto alla legenda: il pubblico, le leggi, la Risonanza della gilda, la moneta del Pozzo.
   Una nuova è una voce di ETICHETTE: si mettono da sole una sotto all'altra, le intenzioni dei nemici si scansano e il controller le trova.
   c: quando c'è; disegna(q, x, y, spazio): la disegna alta 22 e dice quanto è larga; tocca: che cosa fa (null: non si tocca); parole: le voci del glossario che spiega;
   azione e lettera: il tasto che la usa (il controller ne ha uno per tutte, "desiderio"). Una zona ne può avere di sue: ETICHETTE.push({ ... }) dal suo file. */
const ETICHETTE = [
  { id: 'regola', c: p => !!p.regolaDi?.(true), disegna: (q, ...posto) => q.disegnaRegola(...posto), tocca: q => q.spiega('regola'), parole: ['regola'] },
  { id: 'favore', c: p => R.conPubblico(p.stato), disegna: (q, ...posto) => q.disegnaFavore(...posto), tocca: q => q.spiega('favore'), parole: ['favore'] },
  { id: 'leggi', c: p => !!p.leggi, disegna: (q, ...posto) => q.disegnaLeggi(...posto), tocca: q => q.spiega('leggi'), parole: ['leggi'] },
  { id: 'risonanza', c: p => !!R.risonanzaDi(p.stato), disegna: (q, ...posto) => q.disegnaRisonanza(...posto), tocca: q => q.spiega('risonanza'), parole: ['risonanza'] },
  { id: 'moneta', c: p => !!(p.pozzo && R.monetaDi(p.stato)), disegna: (q, ...posto) => q.disegnaMoneta(...posto), tocca: q => q.partita.apriMoneta(), parole: ['desiderio', 'debito'], azione: 'desiderio', lettera: 'D' },
];
const ALTA_ETICHETTA = 22, PASSO_ETICHETTE = 25;
Object.assign(Pannello.prototype, {
  creaEtichette() {
    this.etichette = ETICHETTE.map(e => ({ ...e, posto: null, zona: this.zona(0, 0, 10, 10, () => {}).on('pointerup', () => e.tocca?.(this)) }));   // al rilascio: qualcuna apre una pagina, e lo stesso tocco non deve premerla
  },
  disegnaEtichette() {
    const F = this.scena.formato, [x, y] = F.favore;
    let i = 0;
    for (const e of this.etichette) {
      e.posto = null;
      if (e.c(this.partita)) { const su = y + i++ * PASSO_ETICHETTE; e.posto = [x, su, e.disegna(this, x, su, F.largo - 4 - x), ALTA_ETICHETTA]; }
      this.metti(e.zona, e.posto && e.tocca !== null && [x, e.posto[1] - 3, e.posto[2], ALTA_ETICHETTA + 6]);
    }
  },
  // La regola del boss, o del suo guardiano: come si chiama, una tacca per ogni errore e quanto costa il prossimo. Rossa finché si sbaglia, verde quando c'è il premio. Pubblico, leggi e debiti la dicono nelle loro targhe
  disegnaRegola(x, y, spazio) {
    const p = this.partita, C = ASPETTO.colori, u = p.regolaDi(true), { regola: r } = u, sbaglia = r.pulito === undefined ? r.errori > 0 : !r.pulito, tinta = sbaglia ? C.male : u.esposto ? C.bene : C.testo, passo = 6;
    const nome = p.t(`grafica.regole.${r.id}.nome`), costo = Glossario.regola(u, p, 'costo'), largo = v => 22 + v.reduce((t, s) => t + (s ? this.larga(s) + 6 : 0), 0) + r.tetto * passo + 5;
    const [n, c] = [[nome, costo], [nome, ''], ['', costo]].find(v => largo(v) <= spazio) || ['', ''], l = largo([n, c]);
    this.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, sbaglia ? C.male : u.esposto ? C.bene : C.bordo, this.fondo, sbaglia ? 2 : 1);
    this.icona(x + 5, y + 4, 'regola');
    let X = x + 22;
    if (n) { this.testo(X, y + 5, n, tinta); X += this.larga(n) + 6; }
    for (let i = 0; i < r.tetto; i++) {
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(X + i * passo, y + 6, 5, 10);
      this.fondo.fillStyle(i < r.errori ? C.male : C.spento); this.fondo.fillRect(X + 1 + i * passo, y + 7, 3, 8);
    }
    if (c) this.testo(X + r.tetto * passo + 5, y + 5, c, r.errori ? C.male : C.tenue);
    return l;
  },
  inVista() { return (this.etichette || []).filter(e => e.posto); },
  // Da che parte sta il pubblico: tacche da −3 a +3, che si riempiono dal centro
  disegnaFavore(x, y, spazio = Infinity) {
    const p = this.partita, C = ASPETTO.colori, { massimo, danno, nemici } = D.generali.favore, f = p.favore;
    const nome = p.t('ui.favore', { favore: segno(f) }), tinta = f > 0 ? C.bene : f < 0 ? C.male : C.testo, suo = Glossario.chiHaRegola(p, 'favore');   // suo: davanti a chi ne fa la sua regola conta di più quello che passa dei colpi, e quanto costa sbagliare
    const suoi = suo ? [suo.regola.passa < 100 && Glossario.regola(suo, p, 'quanto'), f < 0 && Glossario.regola(suo, p, 'ora')].filter(Boolean) : [], ciSta = t => 28 + this.larga(nome) + (massimo * 2 + 1) * 9 + 3 + this.larga(t) + 6 <= spazio;
    const effetto = suoi.length ? [suoi.join(', '), suoi.at(-1)].find(ciSta) ?? '' : f ? p.t(f > 0 ? 'ui.favoreParty' : 'ui.favoreNemici', { percento: Math.round(Math.abs(f) * (f > 0 ? danno : nemici) * 100) }) : '';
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
    return l;
  },
  // La targa del Tribunale: le leggi di questo round, quelle del prossimo e i round puliti di fila. Se non ci sta tutto si tolgono prima i titoli e poi i nomi: le icone restano sempre
  disegnaLeggi(x, y) {
    const p = this.partita, C = ASPETTO.colori, F = this.scena.formato, L = p.leggi;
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
    return l;
  },
  // La gilda: quante reazioni diverse di fila mancano a quella che vale di più. Se non ci sta tutto si toglie il nome: restano l'icona, le tacche e quante ne mancano
  disegnaRisonanza(x, y, spazio) {
    const p = this.partita, C = ASPETTO.colori, { massimo, molt } = R.risonanzaDi(p.stato), livello = p.risonanza ?? p.stato.risonanza, piena = livello >= massimo;
    const testo = chiave => p.t('grafica.scontro.risonanza.' + chiave, { numero: massimo - livello, molt }), effetto = testo(piena ? 'piena' : 'mancano');
    const larghezza = nome => 22 + (nome ? this.larga(nome) + 6 : 0) + massimo * 6 + 5 + this.larga(effetto) + 6, nome = [testo('nome'), ''].find(n => larghezza(n) <= spazio) ?? '', l = larghezza(nome), X = x + 22 + (nome ? this.larga(nome) + 6 : 0);
    this.scheda(x, y, l, ALTA_ETICHETTA, C.fondo, piena ? C.oro : C.bordo);
    this.icona(x + 5, y + 4, 'musica');
    if (nome) this.testo(x + 22, y + 5, nome);
    this.tacche(X, y + 6, livello, massimo);
    this.testo(X + massimo * 6 + 5, y + 5, effetto, piena ? C.oro : C.tenue);
    return l;
  },
  // Il Pozzo: la moneta di questo round, chi pagherebbe un desiderio e quanti debiti ha ogni squadra. In rosso, quello che si sta già pagando
  disegnaMoneta(x, y, spazio) {
    const p = this.partita, C = ASPETTO.colori, z = p.pozzo, m = R.monetaDi(p.stato), a = ALTA_ETICHETTA;
    const libera = !z.usata && !p.auto, tacca = 6, passo = 5, nome = `${p.t('grafica.pozzo.tasto')} ${z.usata ? 0 : 1}/1`;
    const squadre = Object.keys(z.debiti).map(k => ({ k, paga: z.paga === k, nome: p.t('grafica.pozzo.' + k), debiti: z.debiti[k] }));
    const suo = Glossario.chiHaRegola(p, 'debito'), pesi = suo ? [Glossario.regola(suo, p, suo.regola.errori ? 'ora' : 'quanto'), `${p.pesoDebiti(z.pagati) > 0 ? '+' : '−'}${Math.abs(p.pesoDebiti(z.pagati))}%`] : [z.pagati ? `+${p.pesoDebiti(z.pagati)}%` : ''];   // suo: con la Custode si legge anche che cosa vale non avere debiti
    // Se non ci sta tutto si toglie prima la parola accanto a chi paga: resta il nome dorato
    let [peso] = pesi;
    const larghezza = parola => 24 + this.larga(nome) + squadre.reduce((t, q) => t + 10 + (parola && q.paga ? this.larga(p.t('grafica.pozzo.paga')) + 4 : 0) + this.larga(q.nome) + 4 + m.massimo * tacca, 0) + (peso ? 10 + 15 + this.larga(peso) : 0) + passo;
    if (larghezza(false) > spazio) peso = pesi.at(-1);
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
    if (peso) { filo(); this.icona(X - 1, y + 4, 'mischia'); this.testo(X + 15, y + 5, peso, z.pagati ? C.male : C.bene); }
    return l;
  },
  sfidato(id) { return [...this.partita.vista.values()].some(n => n.sfida && n.pv > 0 && n.mira === id); },
});
