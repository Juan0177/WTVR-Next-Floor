/* STATI: che cosa ha addosso ognuno durante uno scontro. Lo leggono le targhette sotto ai nemici, quelle sopra ai personaggi e la legenda,
   così un'icona vuol dire la stessa cosa dappertutto. Icone e colori sono in ASPETTO.stati, le parole in grafica.legenda di TESTI. */
// Alla seconda fase di solito ci si infuria; chi cambia stagione invece no: è solo l'altra stagione
const furioso = u => !!u.faseDue && !Object.values(D.regioni).some(z => z.stagioni && z.capo === u.tipo);
// Com'è fatto un nemico, e resta così per tutto lo scontro: sotto ai suoi piedi cede il posto a ciò che cambia
const FISSI = ['oscuro', 'sacro', 'difesa', 'tenace', 'barra', 'fase2', 'rinasce', 'dirige', 'duro', 'scorta', 'nascosto', 'acaso', 'scoppia'];
const Stati = {
  ruolo: id => /^ruolo/.test(id),             // sta sulla barra della vita (scontro/targhe.js): sotto ai piedi non si ripete
  fisso: id => FISSI.includes(id) || /^(resiste|teme)/.test(id),
  // Per quanti turni ancora: il morale può finire con un pezzo di turno, e se ne legge un decimale solo
  turni: (n = 0) => (n > 0 ? Math.max(0.1, Math.round(n * 10) / 10) : 0),
  // Oscuri e sacri contano solo per Blood Curse: senza nessuno che la porta sarebbe un'icona in più da leggere per niente
  indole(u, vista) { return [...vista.values()].some(v => v.lato === 'eroi' && v.ulti === 'bloodCurse') ? R.indole(u) : ''; },
  // [stato, numero accanto all'icona]. vista: tutti quelli in scena, per sapere se il boss ha ancora chi lo protegge
  nemico(u, vista) {
    const gilda = [...vista.values()].some(v => D.personaggi[v.tipo]?.elemento), { rinasce, rubaTurni, riduzioneConEvocati, mira, estrae, scoppia, ruolo } = D.nemici[u.tipo], { regola } = u, tetto = R.parteColpo(u), barre = R.barreDi(u) > 1 ? R.barreDi(u) : 0, tiene = u.chi && vista.get(u.da)?.regola, percento = x => Math.round(Math.abs(x) * 100) + '%', difesa = R.difesa(u), fuoco = R.resisteFuoco(u), ritardo = R.resisteRitardo(u), piu = n => (n > 1 ? String(n) : ''), rovente = u.calore && R.rovente(u), indole = this.indole(u, vista);
    return [
      ['provoca', u.provoca, ''], ['chiusa', u.chiusa, percento(D.nemici[u.tipo].chiusa || 0)], ['regola', regola, regola?.tetto ? `${regola.errori}/${regola.tetto}` : ''], ['toga', regola?.id === 'leggi' && tetto, percento(tetto / (u.volte || 1))], ['togaGiu', regola?.assolti, ''], ['radici', tiene?.id === 'presi', `${tiene?.costa}%`],
      ['accumulo', u.carico && D.nemici[u.tipo].accumula, `+${Math.round((u.carico || 0) * (D.nemici[u.tipo].accumula || 0) * 100)}%`],   // la corrente presa dalle reazioni ripetute (centrale.js)
      ['preso', u.chi, ''], ['guscio', u.guscio, ''], ...D.generali.immunita.giro.map(e => ['immune' + e[0].toUpperCase() + e.slice(1), u.immune === e, '']), ['legame', u.legame, u.legame],   // cambiano durante lo scontro: per primi
      ['difesa', difesa > 0, percento(difesa)], ['resisteFuoco', fuoco > 0, percento(fuoco)], ['temeFuoco', fuoco < 0, percento(fuoco)], ['tenace', ritardo > 0, percento(ritardo)],
      ['marchiato', u.marchiato, piu(u.marchiato)], ['sbilanciato', u.sbilanciato, piu(u.sbilanciato)], ['fuoco', u.fuoco, u.fuoco], ['braci', u.braci, u.braci],
      ['incandescente', rovente, ''], ['calore', u.calore && !rovente, u.calore], ['vetro', u.lastre, u.lastre], ['cupola', !u.dono && u.scudo, u.scudo], ['dono', u.dono && u.scudo, u.scudo], ['esposto', u.esposto, ''], ['posa', u.posa, ''],
      ['regge', u.regge, ''],   // le Fondamenta
      ['ferita', u.ferita, u.ferita], ['sangue', u.sangue?.[0], u.sangue?.[0]], ['maledetto', u.maledetto, u.maledetto], ['radunato', u.radunato, ''], ['carico', u.inCarica, ''], ['barra', barre, `${u.barra}/${barre}`], ['fase2', furioso(u) && !barre, ''],
      ['rinasce', rinasce && R.rinasceAncora(u), percento(R.sogliaRinascita(u))], ['dirige', rubaTurni, ''], ['duro', regola?.id !== 'leggi' && tetto, percento(tetto / (u.volte || 1))], ['rende', R.restituisceOra(u), ''],
      ['scorta', riduzioneConEvocati && [...vista.values()].some(v => v.evocato && v.pv > 0), 'x' + riduzioneConEvocati],
      ...['fuoco', 'acqua', 'fulmine', 'natura'].map(e => ['traccia' + e[0].toUpperCase() + e.slice(1), u.traccia === e, '']),   // solo con la squadra della gilda, come quelli qui sotto
      ...['acqua', 'fulmine', 'natura'].map(e => [e[0].toUpperCase() + e.slice(1), gilda ? R.resiste(u, e) : 0]).flatMap(([E, n]) => [['resiste' + E, n > 0, percento(n)], ['teme' + E, n < 0, percento(n)]]),
      ['rogo', u.rogo, u.rogoTurni], ['spore', u.spore, u.spore], ['corroso', u.corroso, u.corroso], ['arpionato', u.arpionato, u.arpionato], ['afa', u.afa, ''],
      ['spaccato', u.spaccato, u.spaccato], ['oscuro', indole === 'oscuro', ''], ['sacro', indole === 'sacro', ''],
      ['nascosto', mira === 'nascosta', ''], ['acaso', estrae, ''],   // gli animali
      ['inciso', u.inciso, u.inciso], ['iella', u.iella, u.iella], ['debole', u.debole, u.debole], ['frolla', u.frolla, u.frolla],   // chi si compra
      ['scoppia', scoppia, ''], ...(ruolo ? [['ruolo' + ruolo[0].toUpperCase() + ruolo.slice(1), true, '']] : []),
    ].filter(([, c]) => c).map(([id, , numero]) => [id, String(numero)]);
  },
  // Ciò che si vede altrove sullo schermo e non addosso a qualcuno: le schede, la barra del pubblico, la targa delle leggi. Sta solo nella legenda
  scena(p) {
    return [...['attive', 'prossime'].flatMap(k => p.leggi?.[k] || []), p.quote && 'paga', p.apertura?.bersaglio && !p.apertura.fatta && 'apertura' + (p.apertura.come === 'forte' ? 'Forte' : 'Leggera'), p.nascosti?.length && 'carte', R.conPubblico(p.stato) && 'pubblico', [...p.vista.values()].some(u => u.lato === 'eroi' && u.pv > 0 && u.scudo > 0) && 'scudo'].filter(Boolean);
  },
  // Chi può aver dato gli scudi alla squadra, e con che cosa: [id, [nodo, 'grazia' o una mossa]]. Con certi pezzi li dà anche una ulti che da sola non lo farebbe, compresa quella di John e Jane insieme: vale chi li indossa
  fontiScudo(s) {
    const insieme = R.coppia(s).length > 1 ? s.ulti : null;
    return s.eroi.map(e => {
      const { passiva, skill } = D.personaggi[e.id], ulti = R.ultiScelta(e), grazia = passiva === 'grazia', scuda = id => { const k = D.skill[id] || D.ulti[id] || D.passive[id]; return k?.scuda || k?.scudoParte; };
      const daGear = [ulti, insieme].filter(u => u && !scuda(u) && e.perUlti.some(g => D.gear[g].ulti === u && D.gear[g].piu?.scudoParte));
      return [e.id, [...(grazia && s.nodi.includes('scudoIniziale') ? ['scudoIniziale'] : []), ...(grazia ? ['grazia'] : []), ...[...skill, passiva, ulti].filter(scuda), ...daGear]];
    }).filter(([, come]) => come.length);
  },
  // [stato, quante volte]. Per primi quelli che contano di più: il cerone fa male, il morale basso toglie danni, e chi è già stato rialzato non si rialza più
  // vista: tutti quelli in scena, per sapere quanta vita manca alla squadra
  // Guardia e Copertura valgono solo tra John e Jane: per chi è in campo senza l'altro sarebbero icone che non fanno niente
  // spinta: quanta energia in più danno a John e Jane le loro ferite, con Promessa da bambini
  eroe(u, sfidato, vista, spinta = 0) {
    const solo = D.personaggi[u.id]?.ruolo === 'protagonista' && vista.has(u.id) && ![...vista.values()].some(v => v.id !== u.id && D.personaggi[v.id]?.ruolo === 'protagonista');
    return [...['conto', 'cerone', 'reati', 'sconforto', 'demoralizzato', 'nonMorto', 'pallore', 'maleficio', 'rialzato', 'intoccabile', 'guardia', 'copertura', 'assolto', 'benedetto', 'provoca', 'granito', 'protetto', 'filo', 'schiena', 'ancora', 'certo', 'resto', 'fuoriTurno', 'agguato', 'raffica', 'vigila', 'cova', 'attira', 'germogli', 'tuono', 'sovraccarico', 'impeto', 'crosta', 'crostaDura', 'ammollo', 'acceso', 'lievito', 'colori', 'ceppi', 'affilato', 'fortuna', 'tagli', 'ispirato'].map(id => [id, id === 'sconforto' ? this.turni(u[id]) : u[id]]), ['unione', u.unione?.turni], ['spinta', D.personaggi[u.id]?.ruolo === 'protagonista' && u.pv > 0 ? spinta : 0], ['sfidato', sfidato ? 1 : 0], ['votiva', u.votiva ? Math.round(R.ricarica([...vista.values()].filter(v => v.lato === 'eroi'), u) * 100) : 0], ['lento', u.lento], ['scotta', u.scotta], ['trafitto', u.trafitto]].filter(([id, n]) => n && !(solo && ['guardia', 'copertura'].includes(id)));
  },
};
