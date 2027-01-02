/* GLOSSARIO: le parole che hanno bisogno di una spiegazione si vedono sottolineate, e toccandole si legge.
   Parole e spiegazioni sono in TESTI.grafica.glossario; i numeri arrivano da DATI, le mosse si descrivono da sole.
   "Energia" e "ulti" parlano di chi si sta leggendo: segna riceve chi (un personaggio, 'coppia' o una ulti, oppure { energia, ulti } se sono diversi) e la voce diventa "energia@pietra" oppure "energia@scossa". */
const SEGNO = '\u0002', FINE_SEGNO = '\u0003', BASE_SEGNO = 0xE000, SPAZIO_FERMO = '\u00A0';

const DI_CHI = ['energia', 'ulti'];          // le voci che cambiano con il personaggio di cui si legge
// Le parole che, davanti a un boss con quella regola, spiegano la sua
const DI_REGOLA = { favore: 'pubblico', leggi: 'leggi', debito: 'debiti', vetro: 'vetro', posa: 'posa', scudoLuce: 'luce', presi: 'presi', calore: 'calore', quote: 'quote', aperture: 'aperture', cottimo: 'cottimo', coincidenza: 'coincidenza', corrente: 'corrente', regge: 'regge' };
const BUFF_DI_TUTTI = ['cambioGuardia', 'chiavePesante', 'conduttore'];   // i buff che danno energia a chiunque; tutti gli altri la danno a John e Jane

const Glossario = {
  // Le parole di una lingua, dalla più lunga: "Freccia gelida" prima di "Freccia". mosse: anche i nomi delle mosse
  // dialogo: chi parla usa certe parole nel loro senso di tutti i giorni, come la difesa in un processo. Quelle voci hanno nonNeiDialoghi
  voci(lingua, mosse, dialogo = false) {
    const T = TESTI[lingua], voci = Object.entries(T.grafica.glossario).flatMap(([id, v]) => (dialogo && v.nonNeiDialoghi ? [] : v.parole.map(p => [p, id])));
    if (mosse) for (const g of ['skill', 'passive', 'ulti']) for (const id in T[g]) if (!D.ulti[id]?.sola) voci.push([T[g][id].nome, `${g}.${id}`]);   // quelle di chi è rimasto solo no: nessun testo le nomina, e "Chi resta" si dice anche per altro
    return voci.sort((a, b) => b[0].length - a[0].length);
  },
  // Le stesse, con la ricerca che le trova. Si preparano una volta sola: ogni scritta di ogni pagina passa di qui
  fatte: new Map(),
  pronte(lingua, mosse, dialogo) {
    const chiave = [lingua, !!mosse, !!dialogo].join();
    if (!this.fatte.has(chiave)) {
      const voci = this.voci(lingua, mosse, dialogo), protetto = p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      this.fatte.set(chiave, { parole: new Map([...voci].reverse()), cerca: new RegExp(`(?<![\\p{L}])(${voci.map(([p]) => protetto(p)).join('|')})(?![\\p{L}])`, 'gu') });   // a parità di parola vale la prima voce
    }
    return this.fatte.get(chiave);
  },
  // Mette un segno invisibile intorno alla prima volta che ogni parola compare. tranne: il titolo, che si spiega già da solo
  segna(testo, lingua, { mosse = false, dialogo = false, tranne = '', visti = new Set(), chi = null } = {}) {
    const di = id => DI_CHI.includes(id) && (chi && typeof chi === 'object' ? chi[id] : chi);
    const { parole, cerca } = this.pronte(lingua, mosse, dialogo), quale = p => { const id = parole.get(p); return di(id) ? `${id}@${di(id)}` : id; }, ids = [];
    if (parole.has(tranne)) visti.add(quale(tranne));
    return { ids, testo: testo.replace(cerca, parola => {
      const id = quale(parola);
      if (visti.has(id)) return parola;
      visti.add(id);
      return SEGNO + String.fromCharCode(BASE_SEGNO + ids.push(id) - 1) + parola.replaceAll(' ', SPAZIO_FERMO) + FINE_SEGNO;
    }) };
  },
  // Toglie i segni da una riga già andata a capo e dice dove stavano: { pulita, parole: [{ id, prima, parola }] }
  leggi(riga, ids) {
    const parole = [];
    let pulita = '';
    for (let i = 0; i < riga.length; i++) {
      if (riga[i] !== SEGNO) { pulita += riga[i]; continue; }
      const fine = riga.indexOf(FINE_SEGNO, i), parola = riga.slice(i + 2, fine);
      parole.push({ id: ids[riga.charCodeAt(i + 1) - BASE_SEGNO], prima: pulita, parola });
      pulita += parola;
      i = fine;
    }
    return { pulita, parole };
  },
  // Quanto vale una brace: nella run in corso se il Fuochista c'è, altrimenti con il gear che ha adesso
  braci(p) {
    const s = R.inCorso(p.stato) && p.stato.eroi.some(e => e.id === 'fuochista') ? p.stato : R.runDiProva(p.progressi, 'fuochista'), { dannoBrace, massimoBraci, percentoTutti } = R.valoriBraci(s);
    return { dannoBrace, massimoBraci, fiaccaTutti: percentoTutti, ...Object.fromEntries(['fiacca', 'fiaccaForti'].map(k => [k, Math.round(D.generali.braci[k] * 100)])) };
  },
  // Come si divide un colpo con una parata, e quanto Filo può avere l'Assassino con i nodi che ha
  parata(p) {
    const { rimanda, blocco, lui, protetto, solo } = R.valoriParata(), { massimo } = R.valoriPassiva(R.runDiProva(p.progressi, 'assassino'), 'assassino', 'sangueFreddo');
    return { percentoRimanda: rimanda, percentoBlocco: blocco, percentoLui: lui, percentoProtetto: protetto, percentoSolo: solo, massimoFilo: massimo };
  },
  // I massimi della squadra che c'è, quante volte risponde la Gladiatrice, Granito e Provocazione, quanto durano le maledizioni della Prefica e quando arriva la Furia
  dellaSquadra(p) {
    const s = R.inCorso(p.stato) ? p.stato : R.nuovaRun(0, p.progressi), { round, crescita, fine } = D.generali.furia, di = chi => R.runDiProva(p.progressi, chi), pietra = di('pietra'), granito = R.valoriSkill(pietra, 'pietra', 'granito');
    return { massimoPunti: R.puntiMassimi(s), intesaMassima: R.intesaMassima(s), volteFuori: R.valoriPassiva(di('gladiatrice'), 'gladiatrice', 'fuoriTurno').colpi, colpiGranito: granito.colpi, percentoGranito: granito.percento, percentoProvoca: R.valoriSkill(pietra, 'pietra', 'provocazione').percentoRiduce,
             turniFossa: R.valoriSkill(di('prefica'), 'prefica', 'fossa').turni, roundFuria: round, moltFuria: 1 + crescita, fineFuria: fine };
  },
  // Le leggi del Tribunale: quanto costa infrangerle e quando si è assolti, con i buff e i nodi che ci sono
  delTribunale(p) {
    const { percento, energia, reati, serie, percentoAssolto } = R.valoriLeggi(R.inCorso(p.stato) ? p.stato : R.nuovaRun(0, p.progressi));
    return { percentoCondanna: percento, energiaCondanna: energia, massimoReati: reati, serieAssolta: serie, percentoAssolto };
  },
  // Il Pozzo: la moneta, i colpi che attraversano, chi rallenta e chi scotta
  delPozzo() {
    const percento = x => Math.round(x * 100), { danno, massimo } = D.regioni.pozzo.moneta, { lento, scotta } = D.generali.debuff;
    return { percentoDebito: percento(danno), massimoDebiti: massimo, percentoLento: percento(lento), percentoScotta: percento(scotta.parte), massimoScotta: percento(scotta.massimo), percentoPerfora: percento(D.azioniNemici.arpione.perfora),
             percentoGuscio: percento(D.generali.guscio.ignora), percentoLink: percento(D.generali.link.attacco), percentoLinkParte: percento(D.generali.link.parte), massimoLink: D.generali.link.massimo, massimoScottaLink: D.generali.link.scottaMassimo, tornaPreso: percento(D.generali.presi.torna) };
  },
  // La Prefica: che cosa le costa rialzare, quanto dura il morale con i suoi non morti, e Blood Curse. percentoBenedetto: quanto vale adesso una benedizione, che dipende da chi c'è in squadra
  dellaPrefica(p) {
    const percento = x => Math.round(x * 100), { cordoglio } = D.passive, { morale, rivali } = D.generali, { parte, dura } = D.ulti.bloodCurse.sangue, luce = percento(D.skill.benedizione.benedice), nero = percento(cordoglio.benedice);
    const ci = R.inCorso(p.stato) ? p.stato.eroi.map(e => e.id) : [];
    return { percentoLuce: luce, percentoNero: nero, percentoBenedetto: ci.includes('prefica') && !ci.includes('chierica') ? nero : luce, percentoTolta: percento(D.ulti.requiem.nonMorto), percentoFiacca: percento(cordoglio.fiacca),
             turniMorale: morale.turni, percentoLungo: percento(morale.nonMorto), strati: rivali.strati, percentoSangue: percento(parte), turniSangue: dura };
  },
  // La gilda e la crescita di tutti: Risonanza, Tuoni, spore, livelli. Tuoni e spore contano i nodi che ci sono già
  dellaGilda(p) {
    const percento = x => Math.round(x * 100), { risonanza } = R.dati.elementi, { livelli, livelliSkill } = D.generali, passiva = (chi, id) => R.valoriPassiva(R.runDiProva(p.progressi, chi), chi, id), spore = passiva('nerina', 'sporeVive');
    return { tullio: p.nomeEroe('tullio'), nilo: p.nomeEroe('nilo'), cesira: p.nomeEroe('cesira'), linda: p.nomeEroe('linda'), colpiCorda: R.dati.skill.allAmo.arpiona, turniCrosta: R.dati.skill.crosta.turni, massimoRisonanza: risonanza.massimo, moltRisonanza: risonanza.molt, colpiTuono: passiva('tullio', 'tuono').colpi, massimoSpore: spore.massimo, contaSpore: spore.conta, fiaccaSpore: spore.fiacca, fiaccaSporeTutti: spore.fiaccaTutti, fiaccaSporeForti: spore.fiaccaForti,
             percentoPara: percento(D.scale.para), percentoCureScala: percento(D.scale.cure), percentoLivello: percento(livelli.crescita), percentoSkill: percento(livelliSkill.crescita), ogniSkill: livelliSkill.ogni };
  },
  // Il favore che cambia da solo e con i colpi forti, la luce che torna dagli scudi, gli animali
  delleZone() {
    const percento = x => Math.round(x * 100), { favore } = D.generali, { azioniNemici: A, nemici: N } = D, cariche = Object.values(N).map(n => n.accumula).filter(Boolean);
    return { massimoCarica: R.dati.elementi.carico, percentoCarica: percento(Math.min(...cariche)), percentoCaricaMax: percento(Math.max(...cariche)),
             favoreCaduta: -favore.caduta, restaFavore: favore.ovazione.resta, percentoBordata: percento(A.bordata.pubblico), percentoVerdetto: percento(A.verdetto.pubblico), percentoLuceTorna: percento(N.apprendista.riverbero), percentoValigia: percento(N.facchino.chiusa), turniTreno: N.capostazione.regola.servono, percentoAstronoma: percento(N.astronoma.regola.errore.da), massimoAstronoma: percento(N.astronoma.regola.errore.tetto), massimoOrologiaio: percento(N.orologiaio.regola.errore.tetto), percentoRegina: percento(N.regina.regola.errore.da), massimoRegina: percento(N.regina.regola.errore.tetto), percentoGuardiani: percento(N.verricello.regola.danno), percentoCustode: percento(N.custode.regola.danno),
             curaVeglia: D.skill.veglia.strati, percentoCarezza: percento(A.carezza.perfora), percentoBruca: percento(A.bruca.curaSe), puntiGazza: A.luccichio.regala, percentoScoppia: percento(Math.max(...Object.values(N).map(n => n.scoppia || 0))) };
  },
  // Chi si compra per la storia: Buona sorte, Malaugurio e i tagli del macellaio, con i nodi e il livello delle skill che hanno
  deiComprati(p) {
    const skill = (chi, id) => R.valoriSkill(R.runDiProva(p.progressi, chi), chi, id);
    return { percentoFortuna: skill('cartomante', 'buonaSorte').percento, percentoIella: skill('cartomante', 'malaugurio').percento, percentoTaglio: R.valoriPassiva(R.runDiProva(p.progressi, 'macellaio'), 'macellaio', 'alChilo').percento };
  },
  // Tutti i numeri che una spiegazione può nominare
  valori(p) {
    const T = TESTI[p.lingua], G = D.generali, percento = x => Math.round(x * 100), x = R.inCorso(p.stato) ? p.stato : p.progressi, ulti = D.ulti[x.ulti].torna ?? x.ulti, volte = x.volte || 1;   // volte: un'ombra affrontata più volte insieme ha più vita, e la stessa soglia ne è una parte più piccola
    return { ...G, fuocoDanno: R.fuocoDanno(R.inCorso(p.stato) ? p.stato : { ...R.nuovaRun(0, p.progressi), adatta: null }), fuoco: T.ulti.fuocoIncrociato.nome, ulti: T.ulti[ulti].nome, costoUlti: D.ulti[ulti].energia, quandoUlti: p.t('grafica.promessa.' + (D.ulti[ulti].suoTurno ? 'quando' : 'sempre'), { chi: p.nomeEroe(x.guida) }), guadagno: D.skill.fendente.guadagno,
        moltMarchiato: D.skill.affondo.moltMarchiato, moltSoffia: D.skill.fiammata.soffia, percentoGrave: percento(D.skill.cura.soglia), massimoScudo: D.passive.grazia.massimo, energiaColpo: G.energiaPropria.colpo, percentoAgguato: percento(D.skill.agguato.smorza), usiAgguato: D.skill.agguato.apposta, percentoIntesa: percento(G.intesaDanno), percentoUlti: percento(G.intesaUlti), percentoCritico: percento(G.critProbabilita), percentoCalore: percento(G.caloreDanno), raffredda: D.skill.frecciaGelida.raffredda,
        ...this.delTribunale(p), ...this.delPozzo(), ...this.dellaPrefica(p), ...this.dellaGilda(p), ...this.dellaSquadra(p), ...this.delleZone(), ...this.deiComprati(p),
        percentoQuota: percento(G.quote.cresce), percentoTenacia: percento(1 - G.tenacia.resta), percentoMorale: percento(G.morale.danno), massimoCerone: G.cerone.massimo, percentoCerone: percento(G.cerone.parte), curaCerone: G.cerone.cura, percentoContro: percento(G.contrattacco.blocco), ...this.braci(p), ...this.parata(p), massimoFavore: G.favore.massimo, percentoFavore: percento(G.favore.danno), percentoFavoreNemici: percento(G.favore.nemici), puntiOvazione: G.favore.ovazione.punti, energiaOvazione: G.favore.ovazione.energia, turniSfida: D.azioniNemici.sfida.turni, percentoVetro: percento(G.corazza.subiti), percentoSchegge: percento(G.corazza.rimbalzo), moltEsposto: G.corazza.esposto, massimoRisonanza: D.elementi.risonanza.massimo, moltRisonanza: D.elementi.risonanza.molt, percentoSotto: percento(G.rinascita.sotto / volte), percentoFino: percento(G.rinascita.a / volte), percentoMaledetto: R.valoriTratto('pattoSangue').difesa, percentoSchiena: percento(1 - D.ulti.schiena.parte), turniMaledetto: D.tratti.pattoSangue.turni };
  },
  // Che cosa passare a segna per il testo di una mossa o di un buff. La ulti nominata da una skill di solito è quella di un altro, tranne per chi con le skill carica la sua
  diMossa(id, eroe) { return D.ulti[id] ? id : { energia: eroe, ulti: D.skill[id]?.carica ? eroe : null }; },
  delBuff(id, lingua) { return { energia: BUFF_DI_TUTTI.includes(id) ? null : 'coppia', ulti: TESTI[lingua].buff[id].testo?.includes('{lui}') ? 'coppia' : null }; },
  altro(id) { return Object.keys(D.personaggi).find(x => x !== id && D.personaggi[x].ruolo === 'protagonista'); },   // di John è Jane, e viceversa
  // Di chi è l'energia: 'coppia' per John e Jane, altrimenti ogni compagno che paga. chi: un personaggio, 'coppia' o una ulti. Restituisce { chi, ulti }: ulti c'è solo se si sta leggendo proprio quella.
  // Se in campo c'è uno solo dei due con la sua ulti, tutto ciò che è dei due è suo
  diChi(chi, p) {
    const k = D.ulti[chi], solo = R.inCorso(p.stato) && R.solitario(p.stato);
    if (!k) return [{ chi: D.personaggi[chi] && D.personaggi[chi].ruolo !== 'protagonista' ? chi : solo ? solo.id : 'coppia' }];
    return k.con ? [k.di, k.con].map(x => ({ chi: x })) : [{ chi: k.di || 'coppia', ulti: chi }];
  },
  // Quanta energia deve avere ognuno dei due per una ulti insieme, e la stessa cosa scritta
  serveInDue(stato, id) { const { serveUno, serveDue } = R.valoriUlti(stato, id); return { serveUno, serveDue }; },
  energieInDue(stato, id, p, altro) { return p.t(altro ? 'grafica.ultiInDue' : 'grafica.scheda.inDueServe', { ...altro, uno: p.nomeEroe(D.ulti[id].di), due: p.nomeEroe(D.ulti[id].con), ...this.serveInDue(stato, id) }); },
  // La run in cui leggere i numeri di qualcuno: quella in corso se c'è, altrimenti una di prova con ciò che ha adesso
  runDi(chi, p) {
    const corrente = R.inCorso(p.stato) && (chi === 'coppia' ? R.coppia(p.stato).length > 1 : p.stato.eroi.some(e => e.id === chi)) ? p.stato : null;
    return corrente || (chi === 'coppia' ? R.runInsieme(p.progressi) : R.runDiProva(p.progressi, chi));
  },
  // Lo stesso per una ulti di John o di Jane da soli: in campo con l'altro non c'è
  runSola(ulti, p) { const { di } = D.ulti[ulti]; return R.inCorso(p.stato) && R.solitario(p.stato)?.id === di ? p.stato : R.runSola(p.progressi, di); },
  // "energia" e "ulti" di uno solo: la sua ulti, quanta energia serve e che cosa gliela dà
  comeSiCarica(id, { chi, ulti }, p) {
    const T = TESTI[p.lingua], s = D.ulti[ulti]?.sola ? this.runSola(ulti, p) : this.runDi(chi, p), v = R.valoriEnergia(s, ulti || (chi === 'coppia' ? s.ulti : R.ultiScelta(R.unita(s, chi)))), k = D.ulti[v.ulti], dice = (che, altro) => p.t('grafica.glossario.energia.' + che, { ...v, ...altro });
    const due = v.come === 'coppia', guida = p.nomeEroe(s.guida ?? p.progressi.guida ?? 'lei'), nomi = { chi: due ? '' : p.nomeEroe(chi), ulti: T.ulti[v.ulti].nome };
    const base = !due ? v.base : v.base.lui === v.base.lei ? v.base.lui : dice('divisa', { perLui: v.base.lui, perLei: v.base.lei });
    const frasi = [dice(v.come, { ...nomi, base, mosse: v.forti?.map(x => T.skill[x].nome).join(dice('oppure')) })];
    if (v.come === 'conto') frasi.push(dice(v.massimo ? 'cresce' : 'senzaTetto', nomi)); else if (v.massimo) frasi.push(dice('cresce', nomi));
    if (v.ferite) frasi.push(dice('ferite'));
    if (v.votiva) frasi.push(dice('votiva'));
    if (id === 'ulti') frasi.unshift(p.t('grafica.glossario.ulti.' + (due ? 'coppia' : 'sua'), { ...nomi, quando: p.t('grafica.promessa.' + (k.suoTurno ? 'quando' : 'sempre'), { chi: guida }) }));
    return frasi.join(' ');
  },
  // La regola di un boss o del suo guardiano. u: chi ce l'ha, in vista: in "regola" c'è a che punto è (R.regolaAttiva). di: quali parti del testo valgono per lui
  // primo: quanto costa il primo errore, passo: quanto in più ogni altro
  // colpi: quelli che peggiorano con i reati, e reato: di quanto
  valoriRegola(u, p) {
    const { regola: r } = u, { regola: k, riduzioneConEvocati } = D.nemici[u.tipo], cento = x => Math.round((x || 0) * 100), colpi = [D.nemici[u.tipo].schema, ...(D.nemici[u.tipo].atti || [])].flat().filter((a, i, l) => D.azioniNemici[a].parteReato && l.indexOf(a) === i), passo = Math.round((k.premio?.parte || 0) * 1000) / 10 / (u.volte || 1);
    const reazione = id => (id ? p.t(`gilda.reazioni.${id}.nome`) : '');   // quella che annuncia il tabellone
    return { ...r, ...(r.reazione !== undefined && { reazione: reazione(r.reazione), dopo: reazione(r.dopo) }), guida: p.stato?.guida ? p.nomeEroe(p.stato.guida) : '', primo: cento(k.pena?.parte ?? k.errore?.da ?? k.linfa), primoTutti: cento(k.pena?.tutti), passo: cento(k.errore?.passo), adesso: cento(k.pena?.parte) * r.errori, premio: r.premio.parte, cura: r.premio.cura, passoPremio: passo, massimoPremio: r.premio.massimo,
             moltEsposto: D.generali.corazza.esposto, coperto: cento(riduzioneConEvocati), scorza: cento(k.scorza), passaPoco: cento(k.passa?.[0]), passaTanto: cento(k.passa?.at(-1)), toga: cento(k.toga), colpi: colpi.map(a => p.t(`azioniNemici.${a}`)).join(p.t('grafica.regole.e')), reato: cento(D.azioniNemici[colpi[0]]?.parteReato), condanna: r.costa, energiaCondanna: D.generali.leggi.condanna.energia, perDebito: cento(k.danno), ognuno: cento(k.interessi), calma: cento(k.calma), percentoVetro: cento(D.generali.corazza.subiti) };
  },
  // Chi ha le leggi ma non la toga certe parole le dice in un altro modo
  voceRegola(tipo, id, quale, lingua) { return `grafica.regole.${id}.${quale + (!D.nemici[tipo].regola.toga && TESTI[lingua].grafica.regole[id][quale + 'SenzaToga'] ? 'SenzaToga' : '')}`; },
  regola(u, p, quale, altro) { return p.t(this.voceRegola(u.tipo, u.regola.id, quale, p.lingua), { chi: p.nome(u.id), ...this.valoriRegola(u, p), ...altro }); },
  // Tutta la regola, e a che punto è: per la targa in alto e per la parola che la riguarda
  dellaRegola(u, p) {
    const { regola: r } = u, { regola: k } = D.nemici[u.tipo], in2 = r.premio.esposto > 0;
    const parti = { esposto: in2, aiuto: r.id === 'regge' && k.aiuto, scorza: k.scorza, passa: k.passa, cura: r.premio.cura > 0, apre: k.apre, comanda: r.comanda, toga: k.toga, senzaToga: !k.toga, ultima: r.dopo === false, dopo: r.dopo, suLui: k.suLui, adesso: r.reazione }, T = TESTI[p.lingua].grafica.regole[r.id];
    return { nome: p.t('grafica.regole.titolo', { chi: p.nome(u.id), nome: this.regola(u, p, 'nome') }), testo: ['testo', ...Object.keys(parti).filter(x => parti[x] && T[x])].map(x => this.regola(u, p, x)).join(' ') + '\n' + this.puntoRegola(u, p) };
  },
  puntoRegola(u, p) { return p.t('grafica.regole.punto', { ...u.regola, conto: this.regola(u, p, 'conto'), costo: this.regola(u, p, 'costo') }); },
  // Chi ha in scena la regola di cui parla quella parola: davanti a lui valgono i suoi numeri
  chiHaRegola(p, parola) { return [...(p.vista?.values() || [])].find(u => u.regola && (parola === 'regola' || DI_REGOLA[parola] === u.regola.id)); },
  minuscola(frase) { return frase[0].toLowerCase() + frase.slice(1).replace(/\.$/, ''); },
  // { nome, testo } di una parola
  spiega(voce, p) {
    const [id, chiLegge] = voce.split('@'), [gruppo, mossa] = id.split('.'), T = TESTI[p.lingua];
    if (chiLegge) return { nome: T.grafica.glossario[id].nome, testo: this.diChi(chiLegge, p).map(u => this.comeSiCarica(id, u, p)).join('\n') + (id === 'energia' ? ' ' + p.t('grafica.glossario.energia.resta') : '') };
    if (!mossa) {
      const chi = this.chiHaRegola(p, id), sua = chi && this.dellaRegola((id === 'regola' && p.regolaDi?.(true)) || chi, p);
      if (sua && id !== 'leggi') return sua;
      const adesso = id === 'leggi' && p.leggi ? [['leggeAdesso', p.leggi.attive], ['leggeDopo', p.leggi.prossime]].map(([k, l]) => `${p.t('ui.' + k)}: ${l.map(x => `${p.t(`leggi.${x}.nome`)} (${this.minuscola(p.t(`leggi.${x}.testo`))})`).join(', ') || p.t('ui.nessunaLegge')}\n`).join('') : '';   // davanti alla targa, prima quelle in vigore
      if (sua) return { nome: sua.nome, testo: adesso + sua.testo };
      return { nome: T.grafica.glossario[id].nome, testo: adesso + ['testo', ...(T.grafica.glossario[id].conPrefica && p.progressi.reclute.includes('prefica') ? ['conPrefica'] : []), ...(T.grafica.glossario[id].conCasa && R.regioneAperta(p.progressi, 'casa') ? ['conCasa'] : []), ...(T.grafica.glossario[id].conSole && R.soleAperte(p.progressi) ? ['conSole'] : []), ...(T.grafica.glossario[id].conInDue && (R.inCorso(p.stato) ? R.inUno(p.stato).length : p.progressi.liberato) ? ['conInDue'] : [])].map(k => p.t(`grafica.glossario.${id}.${k}`, this.valori(p))).join(' ') };   // conPrefica: quello che si legge solo da quando lei c'è. conCasa: da quando si può entrare in Casa. conSole: da quando ci sono le ulti di chi resta solo. conInDue: quando John e Jane dividono il turno
    }
    const chi = D.ulti[mossa]?.di ?? Object.keys(D.personaggi).find(e => D.personaggi[e].skill.includes(mossa) || D.personaggi[e].passiva === mossa);
    const nome = T[gruppo][mossa].nome, corrente = R.inCorso(p.stato) ? p.stato : null;
    const con = D.ulti[mossa]?.con, tutti = [chi, con].filter(Boolean);
    const stato = D.ulti[mossa]?.sola ? this.runSola(mossa, p) : corrente && tutti.every(x => corrente.eroi.some(e => e.id === x)) ? corrente : con ? R.runInDue(p.progressi, mossa) : chi ? R.runDiProva(p.progressi, chi) : R.runInsieme(p.progressi);
    const valori = gruppo === 'skill' ? R.valoriSkill(stato, chi, mossa) : gruppo === 'passive' ? R.valoriPassiva(stato, chi, mossa) : R.valoriUlti(stato, mossa);
    return { nome: chi ? `${nome} (${tutti.map(x => p.nomeEroe(x)).join(' + ')})` : nome, testo: p.descrivi(stato, gruppo, mossa, valori) + (con ? '\n' + this.energieInDue(stato, mossa, p) : '') };
  },
};

// Il riquadro della spiegazione: sta sopra a tutto e si chiude con un tocco qualsiasi
class Nota extends Mattoni {
  apri(id, partita, voce = Glossario.spiega(id, partita)) {   // voce: { nome, testo }, se non è una parola del glossario
    this.chiudi();
    this.aperta = id;
    const F = partita.stanza.formato, C = ASPETTO.colori, { nome, testo } = voce, l = Math.min(F.largo - 32, testo.length > 420 && F.largo > F.alto ? 430 : 330);   // le più lunghe si allargano: in orizzontale lo spazio in altezza è poco
    const righe = this.aCapo(testo, l - 28), a = righe.length * 15 + 56, x = Math.floor((F.largo - l) / 2), y = Math.floor((F.scena - a) / 2);
    this.scheda(x, y, l, a, C.scheda, C.intesa, this.fondo, 2);
    this.testo(x + 14, y + 11, nome, C.intesa);
    righe.forEach((r, i) => this.testo(x + 14, y + 29 + i * 15, r, C.testo));
    const chiudi = Controller.modo ? partita.t('grafica.controller.chiudi', { tasto: Controller.nome('annulla') }) : partita.t('grafica.toccaPerChiudere');
    this.testo(x + l - 14 - this.larga(chiudi), y + a - 19, chiudi, C.tenue);
  }
  chiudi() { this.aperta = null; this.pulisci(); }
}
