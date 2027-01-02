/* CONSIGLI: la prima volta che una meccanica compare davvero in uno scontro, un foglio la spiega in due o tre righe e accende ciò di cui parla. Il foglio è la Guida di scuola.js, i testi sono in testi-consigli.js.
   Da non confondere con Suggerimenti, che sono i tasti accanto ai pulsanti.
   Compaiono quando tocca scegliere a chi gioca: uno per round e due per scontro al massimo, mai in una lezione, con Auto o a carte coperte. L'ordine dell'elenco è quello di importanza.
   Un consiglio nuovo è una voce qui e una in testi-consigli.js:
   c(p): quando capita. Restituisce di chi si parla (un nemico, un personaggio, quello che serve alle altre tre) o niente.
   mostra(chi, p): che cosa accendere, con le parole di Guida.posto. valori(chi, p): ciò che il testo dice tra graffe oltre a Glossario.valori. quale(chi, p): quale variante del testo, se non è "testo".
   zona: chi l'ha già finita queste cose le sa. Quelli di base hanno la Cripta. lezione: chi l'ha già fatta non ne ha bisogno; se è aperta e non ancora fatta, il foglio lo dice. */
const VOCI_CONSIGLI = (() => {
  const posto = (p, n) => p.stato.nemici.indexOf(n), nemico = (p, f) => p.stato.nemici.find(n => n.pv > 0 && f(n)), eroe = (p, f) => p.stato.eroi.find(e => e.pv > 0 && f(e)), attivo = (p, id) => !!eroe(p, e => e.id === id);
  const stati = (n, p) => `stati:${posto(p, n)}`, sopra = (n, p) => `intenzione:${posto(p, n)}`, scheda = e => `scheda:${e.id}`, ilNemico = (n, p) => ({ nemico: p.nome(n.id) }), ilSuo = (e, p) => ({ chi: p.nome(e.id) });
  // Il nemico la cui prossima mossa è così
  const prossima = (p, f) => nemico(p, n => p.previsioni[n.id] && f(p.previsioni[n.id])), puo = (p, id) => R.blocco(p.stato, id) === null, in2 = p => attivo(p, 'lui') && attivo(p, 'lei');
  const minaccia = (n, p) => p.previsioni[n.id].colpi.find(c => c.cade).id, tocca = (p, id) => p.stato.attore === id;
  const conRegola = (p, n) => R.regolaAttiva(p.stato, n), TARGHE = { pubblico: 'favore', leggi: 'leggi', debiti: 'moneta', cottimo: 'cottimo', corrente: 'corrente' };   // dove si legge la regola di un boss: le altre hanno una targa loro
  return [
    { id: 'turnoInDue', c: p => R.cambioAttore(p.stato), mostra: id => ['cambio', 'scheda:' + id] },
    { id: 'aperture', zona: 'mezzanino', c: p => { const a = p.apertura; return a?.bersaglio && !a.fatta && a.chi.includes(p.stato.attore) && nemico(p, n => n.id === a.bersaglio); }, mostra: (n, p) => ['apertura', 'nemico:' + posto(p, n), 'mosse'], valori: (n, p) => ({ ...ilNemico(n, p), chi: p.nome(p.stato.attore) }), quale: (_, p) => (p.apertura.come === 'forte' ? 'testo' : 'leggera') },
    { id: 'regola', c: p => nemico(p, n => conRegola(p, n)), mostra: (n, p) => [TARGHE[conRegola(p, n).id] || 'regola', stati(n, p)], valori: (n, p) => ({ ...ilNemico(n, p), regola: p.t(`grafica.regole.${conRegola(p, n).id}.nome`) }) },
    { id: 'circuito', zona: 'centrale', c: p => nemico(p, n => conRegola(p, n)?.serie?.length), mostra: () => 'corrente', valori: (n, p) => ({ ...ilNemico(n, p), reazione: p.t(`gilda.reazioni.${n.serie.at(-1)}.nome`) }) },
    { id: 'accumulo', zona: 'centrale', c: p => nemico(p, n => n.carico > 0), mostra: (n, p) => [stati(n, p), sopra(n, p)], valori: (n, p) => ({ ...ilNemico(n, p), percento: Math.round(D.nemici[n.tipo].accumula * n.carico * 100) }) },
    { id: 'pericolo', zona: 'cripta', lezione: 'basi', c: p => prossima(p, i => i.colpi?.some(c => c.cade)), mostra: (n, p) => [sopra(n, p), 'scheda:' + minaccia(n, p)], valori: (n, p) => ({ ...ilNemico(n, p), chi: p.nome(minaccia(n, p)) }),
      quale: (n, p) => (attivo(p, 'lei') && R.ritardabile(n) ? 'testo' : 'senza') },
    { id: 'ulti', zona: 'cripta', lezione: 'ulti', c: p => R.coppia(p.stato).length > 1 && in2(p) && (b => b === null || (b === 'marchio' && p.energia >= D.ulti[p.stato.ulti].energia))(R.bloccoUlti(p.stato, p.stato.ulti)), mostra: (_, p) => 'ulti:' + p.stato.ulti,
      quale: (_, p) => (R.bloccoUlti(p.stato, p.stato.ulti) ? 'marchio' : 'testo') },
    { id: 'marchiato', zona: 'cripta', lezione: 'combo', c: p => in2(p) && tocca(p, 'lui') && puo(p, 'affondo') && nemico(p, n => n.marchiato), mostra: (n, p) => ['mossa:affondo', stati(n, p)], valori: ilNemico },
    { id: 'sbilanciato', zona: 'cripta', lezione: 'combo', c: p => in2(p) && tocca(p, 'lei') && nemico(p, n => n.sbilanciato), mostra: (n, p) => ['mosse', stati(n, p)], valori: ilNemico },
    { id: 'puntiPersi', zona: 'cripta', lezione: 'basi', c: p => p.punti >= R.puntiMassimi(p.stato) && p.pannello.mosse().some(id => R.costoDi(p.stato, id) > 0 && puo(p, id)), mostra: () => ['punti', 'mosse'], valori: (_, p) => ({ punti: p.punti }) },
    { id: 'carica', zona: 'cripta', c: p => nemico(p, n => n.inCarica && p.previsioni[n.id]?.colpi), mostra: sopra, valori: ilNemico },
    { id: 'inDue', zona: 'osservatorio', lezione: 'inDue', c: p => coppiePronte(p)[0], mostra: () => 'insieme', valori: (id, p) => ({ uno: p.nomeEroe(D.ulti[id].di), due: p.nomeEroe(D.ulti[id].con), quale: p.nomeMossa(id), ...Glossario.serveInDue(p.stato, id) }) },
    { id: 'ultiSola', c: p => R.solitario(p.stato), mostra: e => ['ulti:' + e.ulti, scheda(e)], valori: (e, p) => ({ ...ilSuo(e, p), altro: p.nomeEroe(Glossario.altro(e.id)), quale: p.nomeMossa(e.ulti) }) },
    { id: 'ultiPropria', zona: 'fucina', lezione: 'chierica', c: p => eroe(p, e => R.ultiScelta(e) && !R.bloccoUlti(p.stato, R.ultiScelta(e))), mostra: e => ['ulti:' + R.ultiScelta(e), scheda(e)], valori: (e, p) => ({ ...ilSuo(e, p), quale: p.nomeMossa(R.ultiScelta(e)) }) },
    { id: 'parata', zona: 'tribunale', lezione: 'parata', c: p => prossima(p, i => i.para), mostra: (n, p) => [sopra(n, p), 'scheda:' + p.previsioni[n.id].para], valori: (n, p) => ({ ...ilNemico(n, p), chi: p.nome(p.previsioni[n.id].para) }) },
    { id: 'provoca', c: p => R.chiProvoca(p.stato), mostra: (n, p) => ['nemico:' + posto(p, n), stati(n, p)], valori: ilNemico },
    { id: 'polveriera', c: p => R.vivi(p.stato.nemici).length > 1 && nemico(p, n => D.nemici[n.tipo].scoppia), mostra: (n, p) => ['nemico:' + posto(p, n), sopra(n, p)], valori: ilNemico },
    { id: 'guaritori', c: p => R.vivi(p.stato.nemici).length > 1 && nemico(p, n => D.nemici[n.tipo].ruolo === 'healer' && !D.nemici[n.tipo].capo), mostra: (n, p) => ['nemico:' + posto(p, n), sopra(n, p)], valori: ilNemico },
    { id: 'morale', c: p => eroe(p, e => e.sconforto > 0), mostra: scheda },
    { id: 'furia', c: p => { const { stato: s } = p, manca = tempo => R.furia(s, s.tempo + tempo * D.generali.durataRound); return !s.stampede && manca(0) <= 1 && [1, 2, 3].find(n => manca(n) > 1); }, mostra: () => 'turni',
      valori: (n, p) => ({ roundFuria: R.round(p.stato) + n, moltFuria: R.furia(p.stato, p.stato.tempo + n * D.generali.durataRound) }) },
    { id: 'coincidenza', zona: 'stazione', c: p => p.orario?.reazione && !p.orario.fatta && nemico(p, n => n.id === p.orario.id), mostra: (n, p) => ['regola', stati(n, p)], valori: (n, p) => p.valoriOrario() },
    { id: 'valigia', zona: 'stazione', c: p => nemico(p, n => n.chiusa), mostra: stati, valori: ilNemico },
    { id: 'posa', zona: 'teatro', lezione: 'teatro', c: p => nemico(p, n => n.posa && !conRegola(p, n)), mostra: stati, valori: ilNemico },
    { id: 'regge', zona: 'fondamenta', c: p => nemico(p, n => n.regge), mostra: (n, p) => ['nemico:' + posto(p, n), stati(n, p)], valori: ilNemico },
    { id: 'scudoLuce', zona: 'osservatorio', lezione: 'scudi', c: p => nemico(p, n => n.scudo > 0 && !n.dono && !n.immune && !n.guscio), mostra: stati },
    { id: 'vetro', zona: 'castello', lezione: 'vetro', c: p => nemico(p, n => n.lastre > 0), mostra: stati },
    { id: 'leggi', zona: 'tribunale', lezione: 'leggi', c: p => p.leggi?.attive.length > 0, mostra: () => 'leggi' },
    { id: 'favoreGiu', zona: 'arena', lezione: 'pubblico', c: p => R.conPubblico(p.stato) && p.favore < 0, mostra: () => 'favore' },
    { id: 'ovazione', zona: 'arena', lezione: 'pubblico', c: p => R.conPubblico(p.stato) && p.favore === D.generali.favore.massimo - 1, mostra: () => 'favore' },
    { id: 'guscio', zona: 'giardino', lezione: 'gusci', c: p => nemico(p, n => n.guscio), mostra: stati, quale: (_, p) => (p.stato.gilda ? 'testo' : 'senza') },
    { id: 'immuni', zona: 'giardino', lezione: 'gusci', c: p => nemico(p, n => n.immune), mostra: stati },
    { id: 'legame', zona: 'giardino', lezione: 'link', c: p => nemico(p, n => n.legame > 0), mostra: stati },
    { id: 'perfora', zona: 'pozzo', lezione: 'perforanti', c: p => prossima(p, i => i.perfora), mostra: sopra, valori: (n, p) => ({ ...ilNemico(n, p), assassino: p.nomeEroe('assassino') }), quale: (_, p) => (R.parante(p.stato)?.id === 'assassino' ? 'para' : 'testo') },
    { id: 'moneta', zona: 'pozzo', c: p => p.pozzo && !p.pozzo.usata, mostra: () => 'moneta' },
    { id: 'quote', zona: 'cima', c: p => p.quote?.paga[0], mostra: id => ['quote', 'scheda:' + id], valori: (_, p) => ({ chi: p.insiemeDi(p.quote.paga) }) },
    { id: 'cerone', zona: 'teatro', lezione: 'teatro', c: p => eroe(p, e => e.cerone > 1), mostra: scheda, valori: (e, p) => ({ ...ilSuo(e, p), strati: e.cerone }), quale: (_, p) => (attivo(p, 'chierica') ? 'testo' : 'senza') },
    { id: 'barre', zona: 'teatro', lezione: 'teatro', c: p => nemico(p, n => R.barreDi(n) > 1 && n.barra < R.barreDi(n)), mostra: stati, valori: ilNemico },
    { id: 'tracce', zona: 'giardino', lezione: 'elementi', c: p => p.stato.gilda && nemico(p, n => n.traccia), mostra: stati, valori: ilNemico },
    { id: 'calore', zona: 'fucina', lezione: 'calore', c: p => attivo(p, 'lei') && nemico(p, n => n.calore > 2 && !conRegola(p, n)), mostra: stati, valori: ilNemico },
    { id: 'braci', zona: 'castello', lezione: 'braci', c: p => attivo(p, 'fuochista') && nemico(p, n => n.braci > 0), mostra: stati, valori: ilNemico },
    { id: 'scudo', zona: 'fucina', lezione: 'chierica', c: p => attivo(p, 'chierica') && eroe(p, e => e.scudo > 0), mostra: scheda, valori: ilSuo },
    { id: 'gazza', c: p => p.punti > 0 && nemico(p, n => n.tipo === 'gazza'), mostra: (n, p) => [sopra(n, p), 'punti'] },
    { id: 'caprone', c: p => nemico(p, n => n.tipo === 'caprone'), mostra: (n, p) => ['nemico:' + posto(p, n), sopra(n, p)] },
    { id: 'randagio', c: p => nemico(p, n => n.tipo === 'randagio'), mostra: (n, p) => ['nemico:' + posto(p, n), sopra(n, p)], quale: (_, p) => (attivo(p, 'pietra') ? 'pietra' : 'testo') },
  ];
})();

const Consigli = {
  CHIAVE: 'wtvr-next-floor-grafica-consigli',   // come la legenda: resta in questo browser, fuori dal salvataggio
  PAGINE: ['albero', 'squadraTorre'],           // quelle che non si spiegano già da sole
  scelti: null,                                 // vale anche dove il browser non fa salvare
  get accesi() { try { return (this.scelti ?? localStorage.getItem(this.CHIAVE)) !== 'no'; } catch { return true; } },
  accendi(si) {
    this.scelti = si ? 'si' : 'no';
    try { localStorage.setItem(this.CHIAVE, this.scelti); } catch { /* vale finché la pagina è aperta */ }
  },
  // Dal salvataggio: solo quelli che esistono
  letti(ids) { return Array.isArray(ids) ? [...VOCI_CONSIGLI.map(v => v.id), ...this.PAGINE.map(l => 'pagina.' + l)].filter(id => ids.includes(id)) : []; },
  daDare({ zona, lezione, id }, p) { return !p.consigliVisti?.includes(id) && !(zona && p.progressi.completate[zona] > 0) && !(lezione && p.lezioni?.includes(lezione)); },
  // Il più importante tra quelli che servono adesso: { v, chi }, o niente
  adesso(p) {
    for (const v of VOCI_CONSIGLI) { const chi = this.daDare(v, p) && v.c(p); if (chi) return { v, chi }; }
    return null;
  },
  testo(p, id, quale = 'testo', valori = {}) { return p.t(`grafica.consigli.voci.${id}.${quale}`, { ...Glossario.valori(p), ...valori }); },
  aperta: (p, lezione) => !!lezione && R.lezioni.includes(lezione) && R.lezioneAperta(p.progressi, lezione),
  // La voce per la Guida. Chi e quale variante si decidono adesso; le parole ogni volta, perché dalla pausa si può cambiare lingua
  voce(p, { v, chi }) {
    const quale = v.quale?.(chi, p), t = (k, x) => p.t('grafica.consigli.' + k, x);
    return { id: v.id, ferma: true, mostra: v.mostra(chi, p), quiete: ASPETTO.consigli.quiete,
      get titolo() { return t('titolo', { nome: t(`voci.${v.id}.nome`) }); }, get testo() { return Consigli.testo(p, v.id, quale, v.valori?.(chi, p)); }, get coda() { return Consigli.aperta(p, v.lezione) ? t('lezione') : ''; },
      tasti: [{ get testo() { return t('avanti'); }, azione: g => g.togli() }, { get testo() { return t('basta'); }, tasto: 'N', azione: g => { Consigli.accendi(false); g.togli(); } }] };
  },
};

Object.assign(Partita.prototype, {
  // Restituisce true se nel frattempo è cominciata un'altra partita
  async consiglia() {
    const { stato, giro } = this, guida = this.pannello?.guida, round = R.round(stato), qui = this.consigliQui ??= { round: 0, quanti: 0 };
    if (!guida || stato.scuola || this.auto || this.monetaChiesta || !Consigli.accesi || R.coperte(stato) || qui.quanti >= ASPETTO.consigli.perScontro || qui.round === round) return;
    const trovato = Consigli.adesso(this);
    if (!trovato) return;
    Object.assign(qui, { round, quanti: qui.quanti + 1 });
    this.vistoConsiglio(trovato.v.id);
    this.invita();
    guida.consiglio = Consigli.voce(this, trovato);
    await guida.aspetta();
    return giro !== this.giro;
  },
  vistoConsiglio(id) { this.consigliVisti = [...(this.consigliVisti || []), id]; this.salva(); },
  // La prima volta che si apre una pagina: il riquadro delle spiegazioni, che si chiude con un tocco qualsiasi
  consigliaPagina(luogo, nota) {
    const id = 'pagina.' + luogo;
    if (!nota?.apri || !Consigli.accesi || !Consigli.PAGINE.includes(luogo) || (luogo === 'squadraTorre' && this.aRibalta) || this.consigliVisti?.includes(id)) return;
    this.vistoConsiglio(id);
    const di = 'grafica.consigli.pagine.' + luogo;
    nota.apri(id, this, { nome: this.t(di + '.nome'), testo: this.t(di + '.testo') });
  },
  cambiaConsigli() {
    Consigli.accendi(!Consigli.accesi);
    const { guida } = this.pannello;
    if (!Consigli.accesi && guida.consiglio) guida.togli();   // dalla pausa, con un foglio aperto
    this.schermate.rifai();
  },
});
