/* STATI: che cosa ha addosso ognuno durante uno scontro. Lo leggono le targhette sotto ai nemici, quelle sopra ai personaggi e la legenda,
   così un'icona vuol dire la stessa cosa dappertutto. Icone e colori sono in ASPETTO.stati, le parole in grafica.legenda di TESTI. */
// Alla seconda fase di solito ci si infuria; chi cambia stagione invece no: è solo l'altra stagione
const furioso = u => !!u.faseDue && !Object.values(D.regioni).some(z => z.stagioni && z.capo === u.tipo);
// Com'è fatto un nemico, e resta così per tutto lo scontro: sotto ai suoi piedi cede il posto a ciò che cambia
const FISSI = ['difesa', 'tenace', 'barra', 'fase2', 'rinasce', 'dirige', 'duro', 'scorta'];
const Stati = {
  fisso: id => FISSI.includes(id) || /^(resiste|teme)/.test(id),
  // [stato, numero accanto all'icona]. vista: tutti quelli in scena, per sapere se il boss ha ancora chi lo protegge
  nemico(u, vista) {
    const gilda = [...vista.values()].some(v => D.personaggi[v.tipo]?.elemento), { barre, rinasce, rubaTurni, tettoColpo, riduzioneConEvocati } = D.nemici[u.tipo], percento = x => Math.round(Math.abs(x) * 100) + '%', difesa = R.difesa(u), fuoco = R.resisteFuoco(u), ritardo = R.resisteRitardo(u), piu = n => (n > 1 ? String(n) : ''), rovente = u.calore && R.rovente(u);
    return [
      ['preso', u.chi, ''], ['guscio', u.guscio, ''], ...D.generali.immunita.giro.map(e => ['immune' + e[0].toUpperCase() + e.slice(1), u.immune === e, '']), ['legame', u.legame, u.legame],   // cambiano durante lo scontro: per primi
      ['difesa', difesa > 0, percento(difesa)], ['resisteFuoco', fuoco > 0, percento(fuoco)], ['temeFuoco', fuoco < 0, percento(fuoco)], ['tenace', ritardo > 0, percento(ritardo)],
      ['marchiato', u.marchiato, piu(u.marchiato)], ['sbilanciato', u.sbilanciato, piu(u.sbilanciato)], ['fuoco', u.fuoco, u.fuoco], ['braci', u.braci, u.braci],
      ['incandescente', rovente, ''], ['calore', u.calore && !rovente, u.calore], ['vetro', u.lastre, u.lastre], ['cupola', u.scudo, u.scudo], ['esposto', u.esposto, ''], ['posa', u.posa, ''],
      ['ferita', u.ferita, u.ferita], ['maledetto', u.maledetto, u.maledetto], ['carico', u.inCarica, ''], ['barra', barre, `${u.barra}/${barre}`], ['fase2', furioso(u) && !barre, ''],
      ['rinasce', rinasce && R.rinasceAncora(u), Math.round(D.generali.rinascita.sotto * 100) + '%'], ['dirige', rubaTurni, ''], ['duro', tettoColpo, percento(tettoColpo)], ['rende', R.restituisceOra(u), ''],
      ['scorta', riduzioneConEvocati && [...vista.values()].some(v => v.evocato && v.pv > 0), 'x' + riduzioneConEvocati],
      ...['fuoco', 'acqua', 'fulmine', 'natura'].map(e => ['traccia' + e[0].toUpperCase() + e.slice(1), u.traccia === e, '']),   // solo con la squadra della gilda, come quelli qui sotto
      ...['acqua', 'fulmine', 'natura'].map(e => [e[0].toUpperCase() + e.slice(1), gilda ? R.resiste(u, e) : 0]).flatMap(([E, n]) => [['resiste' + E, n > 0, percento(n)], ['teme' + E, n < 0, percento(n)]]),
      ['rogo', u.rogo, u.rogoTurni], ['spore', u.spore, u.spore], ['corroso', u.corroso, u.corroso],
      ['radunato', u.radunato, ''], ['spaccato', u.spaccato, u.spaccato],
    ].filter(([, c]) => c).map(([id, , numero]) => [id, String(numero)]);
  },
  // Ciò che si vede altrove sullo schermo e non addosso a qualcuno: le schede, la barra del pubblico, la targa delle leggi. Sta solo nella legenda
  scena(p) {
    return [...['attive', 'prossime'].flatMap(k => p.leggi?.[k] || []), p.nascosti?.length && 'carte', R.conPubblico(p.stato) && 'pubblico', [...p.vista.values()].some(u => u.lato === 'eroi' && u.pv > 0 && u.scudo > 0) && 'scudo'].filter(Boolean);
  },
  // Chi può aver dato gli scudi alla squadra, e con che cosa: [id, [nodo, 'grazia' o una mossa]]
  fontiScudo(s) {
    return s.eroi.map(e => {
      const { passiva, skill } = D.personaggi[e.id], ulti = R.ultiScelta(e), grazia = passiva === 'grazia';
      return [e.id, [...(grazia && s.nodi.includes('scudoIniziale') ? ['scudoIniziale'] : []), ...(grazia ? ['grazia'] : []), ...[...skill, ulti].filter(id => { const k = D.skill[id] || D.ulti[id]; return k?.scuda || k?.scudoParte; })]];
    }).filter(([, come]) => come.length);
  },
  // [stato, quante volte]. Per primi quelli che contano di più: il cerone fa male, il morale basso toglie danni, e chi è già stato rialzato non si rialza più
  // vista: tutti quelli in scena, per sapere quanta vita manca alla squadra
  // spinta: quanta energia in più danno a John e Jane le loro ferite, con Promessa da bambini
  eroe(u, sfidato, vista, spinta = 0) {
    return [...['conto', 'cerone', 'reati', 'sconforto', 'rialzato', 'guardia', 'copertura', 'assolto', 'benedetto', 'provoca', 'granito', 'protetto', 'filo', 'schiena', 'ancora', 'certo', 'fuoriTurno', 'agguato', 'raffica', 'vigila', 'cova', 'attira', 'germogli', 'tuono', 'sovraccarico', 'impeto'].map(id => [id, u[id]]), ['unione', u.unione?.turni], ['spinta', D.personaggi[u.id]?.ruolo === 'protagonista' && u.pv > 0 ? spinta : 0], ['sfidato', sfidato ? 1 : 0], ['votiva', u.votiva ? Math.round(R.ricarica([...vista.values()].filter(v => v.lato === 'eroi'), u) * 100) : 0], ['lento', u.lento], ['scotta', u.scotta], ['trafitto', u.trafitto]].filter(([, n]) => n);
  },
};
