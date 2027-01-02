/* PARTITA: collega le REGOLE del prototipo alla stanza, al pannello e alle schermate. Passa i comandi alle
   regole e mostra gli eventi uno alla volta; non decide nulla del gioco. */
// Una regione che nel prototipo c'è già ma qui non ha ancora i disegni resta chiusa: i progressi fatti lì non si perdono
for (const id of Object.keys(DATI.regioni)) if (!ASPETTO.sfondo.every(x => x.fogli[id])) DATI.regioni[id].dopo = 'daDisegnare';
const R = creaRegole(DATI), D = R.dati;       // D: con anche ciò che è della gilda, che in DATI sta per conto suo
// Lo stesso per i testi, così un personaggio della gilda si legge come tutti gli altri
for (const t of Object.values(TESTI)) {
  for (const [k, voci] of Object.entries(t.gilda)) if (t[k]) Object.assign(t[k], voci);
  for (const [id, { nome }] of Object.entries(t.gilda.personaggi)) t.rami[id] = nome;
}
const mossaDi = id => D.skill[id] || D.ulti[id];
const parametri = new URLSearchParams(location.search);   // ?seme=5 ripete la stessa run, ?lingua=it parte in italiano

const segno = n => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : '0');

// Un nemico che ne chiama più di due per volta: i suoi aiutanti hanno bisogno di più posti
const chiamaTanti = d => [d.schema, d.fase2?.schema, ...(d.atti || [])].flat().some(a => D.azioniNemici[a]?.quanti > 2);
class Partita {
  constructor(stanza, pannello) {
    Object.assign(this, { stanza, pannello, stato: null, vista: new Map(), scelta: null, anteprima: null, ultiChiesta: null,
                          occupato: false, auto: false, veloce: false, giro: 0, turni: [], previsioni: {}, inPericolo: new Set(), pozzo: null, monetaChiesta: false, detto: () => '' });
    this.lingua = LINGUA_INIZIALE;
    this.progressi = R.nuoviProgressi();
    this.squadra = this.squadraNuova();
    this.scoperte = [];                       // le regioni in cui si è entrati almeno una volta
    this.lezioni = [];                        // quelle finite al piano terra
    this.consigliVisti = [];                  // i loro id: ognuno si vede una volta (consigli.js)
    this.riserve = [];                        // chi della gilda, per scelta, resta nella sede
    this.quest = Quest.nuovo();               // quale si segue e quali si sono già lette (elenco-quest.js)
    this.villaggio = 'borgo';                 // in quale dei due si è: 'borgo' o 'ribalta'
    this.scene = [];                          // quelle già viste: chiavi di ASPETTO.borgo.scene, di ASPETTO.introduzioni per le zone, o una di ASPETTO.borgo.segnate
    pannello.collega(this);
  }

  // Scelte fatte prima della partita; un nome vuoto vale quello predefinito. scelta: ha già detto chi vuole essere
  // Chi si è scelto di essere: lo devono sapere anche le regole, perché Promessa da bambini va a lui
  // Mentre l'altro è rapito non si cambia: resta chi c'è, anche se il salvataggio dicesse altro
  guida(id) {
    this.squadra.protagonista = R.scegliGuida(this.progressi, id) ? id : this.progressi.guida;
    R.scegliGuida(this.stato, this.squadra.protagonista);
  }
  // Chi manca, con il nome che ha
  get rapito() { const { rapito } = this.progressi; return rapito && this.nomeEroe(rapito); }
  squadraNuova() { return { protagonista: 'lui', scelta: false, nomi: Object.fromEntries(Object.keys(D.personaggi).map(id => [id, ''])) }; }

  avvia(schermate) {
    this.schermate = schermate;
    this.borgo = schermate.scene.get('borgo');
    const { letto, avviso, nota } = Salvataggio.carica();
    if (letto) this.applica(letto);
    this.autosave = new Autosave(this);
    if (TESTI[parametri.get('lingua')]) this.lingua = parametri.get('lingua');
    schermate.avviso = avviso || null;
    if (nota) this.salva();
    if (Prova.attiva) {
      Object.assign(this, { progressi: Prova.progressi(), scene: Prova.scene() });
      this.squadra.scelta = true;
      return Prova.fossa ? schermate.vai('stampede') : Prova.ingaggi ? schermate.vai('villaggio') : Prova.becchino ? (Prova.ombra && this.borgo.arriva('cimitero', R.BECCHINO), schermate.vai('villaggio')) : this.entra(false, 'castello');
    }
    schermate.vai('titolo', nota ? { chiave: nota } : null);
  }

  // --- Dalla schermata del titolo ----------------------------------------
  // C'è qualcosa da continuare, e quindi da perdere cominciando da capo
  get cominciata() {
    return R.inCorso(this.stato) || this.scene.length > 0 || JSON.stringify([this.progressi, this.squadra]) !== JSON.stringify([R.nuoviProgressi(), this.squadraNuova()]);
  }
  continua() { if (R.inCorso(this.stato)) this.parti(); else this.schermate.vai('villaggio'); }
  nuova() {
    this.autosave.scollega();                 // prima di salvare: quello su Drive non si copre
    Object.assign(this, { progressi: R.nuoviProgressi(), stato: null, squadra: this.squadraNuova(), scene: [], scoperte: [], riserve: [], lezioni: [], consigliVisti: [], quest: Quest.nuovo(), villaggio: 'borgo' });
    this.schermate.avviso = null;
    this.salva();
    this.borgo.ricomincia();
    this.schermate.vai('villaggio');
  }

  // --- Progressi e salvataggio -----------------------------------------
  testoSalvataggio() { return R.scriviSalvataggio(this.progressi, { lingua: this.lingua, squadra: this.squadra, scene: this.scene, scoperte: this.scoperte, riserve: this.riserve, lezioni: this.lezioni, consigli: this.consigliVisti, quest: this.quest, villaggio: this.villaggio }, this.stato); }
  // Il gear addosso si vede sui personaggi, ovunque siano
  vesti() { Vestiti.aggiorna(this.stanza.textures, this.progressi); }
  salva() {
    this.vesti();
    const riuscito = Salvataggio.salva(this.testoSalvataggio());
    if (!riuscito) this.schermate.avviso = 'villaggio.nonSalva';
    else if (this.schermate.avviso === 'villaggio.nonSalva') this.schermate.avviso = null;
    this.autosave.programma();
  }
  // Usa un salvataggio già letto e controllato, dal browser o da un file
  applica(letto) {
    const q = letto.altro.squadra;
    this.progressi = letto.progressi;
    this.stato = letto.run;
    if (Object.hasOwn(TESTI, letto.altro.lingua)) this.lingua = letto.altro.lingua;
    if (D.personaggi[q?.protagonista]?.ruolo === 'protagonista') this.squadra.protagonista = q.protagonista;
    // I salvataggi di prima non dicono dove si è entrati: lo si capisce da chi è già caduto e dalla run in corso
    const { scoperte } = letto.altro, vinta = id => ASPETTO.titolo.torreCapi.some(c => c.regione === id && this.progressi.vinti[c.capo] > 0);
    this.scoperte = Object.keys(D.regioni).filter(id => (Array.isArray(scoperte) && scoperte.includes(id) && (!letto.tornato || this.progressi.completate[id] > 0)) || this.stato?.regione === id || vinta(id));
    const { riserve } = letto.altro, { gilda } = this.progressi;
    this.riserve = Array.isArray(riserve) && gilda?.some(id => !riserve.includes(id)) ? gilda.filter(id => riserve.includes(id)) : [];   // almeno uno viene
    this.scene = Array.isArray(letto.altro.scene) ? letto.altro.scene.filter(s => s in ASPETTO.borgo.scene || s in ASPETTO.introduzioni || ASPETTO.borgo.segnate.includes(s) || (s.startsWith('ingresso:') && s.slice(9) in ASPETTO.ingressi)) : [];
    if (letto.tornato) this.scene = this.scene.filter(s => ASPETTO.borgo.primaDellaGilda.includes(s));
    // Fino al 29 dicembre 2026 "moneta" si perdeva a ogni ricarica: chi ha già assunto Juan il lancio l'ha visto
    if (gilda?.includes(DATI.gilda.quest.chi) && !this.scene.includes('moneta')) this.scene.push('moneta');
    this.lezioni = Array.isArray(letto.altro.lezioni) ? R.lezioni.filter(id => letto.altro.lezioni.includes(id) && (!letto.tornato || R.lezioneAperta(this.progressi, id))) : [];
    this.quest = letto.tornato ? Quest.nuovo() : Quest.letto(letto.altro.quest);
    this.villaggio = letto.altro.villaggio === 'ribalta' && this.ciSiVa && this.scene.includes('ribalta') ? 'ribalta' : 'borgo';   // i salvataggi di prima non lo dicono: erano tutti a casa
    this.consigliVisti = letto.altro.consigli ? Consigli.letti(letto.altro.consigli) : [];
    this.squadra.scelta = !!q?.scelta;
    this.guida(this.squadra.protagonista);
    for (const id of Object.keys(this.squadra.nomi)) this.squadra.nomi[id] = String(q?.nomi?.[id] ?? '').slice(0, 10);
    this.vesti();
  }
  // I guadagni si salvano prima delle animazioni: chiudere la pagina a metà non li perde
  incassa(eventi) {
    if (!eventi) return eventi;
    if (this.stato && Array.isArray(eventi)) R.conta(this.stato, eventi);
    if (this.stato?.scuola) { R.seguiLezione(this.stato, eventi); return eventi; }   // qui non si guadagna e non si salva niente
    R.incassa(this.progressi, this.stato);
    if (this.stato?.tomba === R.BECCHINO && this.stato.fase === 'uscita' && !this.scene.includes('battuto')) this.scene.push('battuto');   // nello stesso salvataggio del premio: così lo si prende una volta sola
    this.salva();
    return eventi;
  }

  // --- Dentro e fuori dalla torre --------------------------------------
  // Chi della gilda va in squadra: tutti quelli assunti, meno chi si è lasciato nella sede. Se sono più dei posti le regole ne propongono sei, e gli altri aspettano lì
  get squadraGilda() { return R.propostaGilda(this.progressi, (this.progressi.gilda || []).filter(id => !this.riserve.includes(id))); }
  get nellaSede() { const ci = this.squadraGilda; return (this.progressi.gilda || []).filter(id => !ci.includes(id)); }
  // In quale dei due villaggi si è: 'borgo' o 'ribalta'. Lo segna il borgo quando cambia mappa
  get aRibalta() { return this.villaggio === 'ribalta'; }
  // La corriera parte: è arrivata la lettera, e ci sono tutti e due
  get ciSiVa() { return R.ribaltaAperta(this.progressi) && !this.progressi.rapito; }
  // Quante delle tre aree sono finite: a Ribalta la città e la gente cambiano con loro
  get areeFatte() { const { completate } = this.progressi; return Object.keys(D.regioni).filter(id => R.rovescia(id) && completate[id] > 0).length; }
  // Ci si è già stati, e i suoi disegni sono arrivati
  get ribaltaVista() { return this.ciSiVa && this.scene.includes('ribalta') && (typeof Disegni === 'undefined' || Disegni.pronti); }
  // Di chi, o di quale ramo, ci si occupa qui. Finché la gilda è in trasferta sta solo a Ribalta, e a Ribalta c'è solo lei
  quiCe(id) { const { progressi: pr } = this; return !pr.gilda || R.conSede(pr) || R.dellaGilda(id) === this.aRibalta; }
  // Le zone in cui si entra da questo villaggio: quelle della torre che scende si aprono solo da Ribalta
  zoneQui() { return R.regioniAperte(this.progressi).filter(id => R.rovescia(id) === this.aRibalta); }
  // La run è nella torre che scende: la gioca la gilda, e si torna a Ribalta
  giu(s = this.stato) { return !!s && R.rovescia(s.regione) && !['tomba', 'vena', 'ondata', 'ingaggio', 'saggio', 'sfida', 'scuola'].some(k => s[k]); }
  // Si va dove porta la run, e all'arrivo comincia il piano. Il viaggio che si vede lo aggiunge viaggio.js
  parti(dopo = () => this.piano()) { dopo(); }
  // seconda: va la squadra della gilda, che non tocca la run salvata al guardiano
  entra(daGuardiano, regione, seconda = false) {
    const seme = parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31);
    const nuovo = seconda ? R.iniziaSeconda(this.progressi, seme, regione, this.squadraGilda) : R.iniziaRun(this.progressi, seme, daGuardiano, regione);
    if (!nuovo) return;                       // lì non si può entrare
    this.stato = nuovo;
    if (!this.scoperte.includes(this.stato.regione)) this.scoperte.push(this.stato.regione);
    this.salva();
    const zona = this.stato.regione;
    this.parti(() => { if (!daGuardiano && zona in ASPETTO.introduzioni && !this.scene.includes(zona)) this.introduce(zona); else this.piano(); });
  }
  // Nei Sotterranei: i nemici vengono dall'ultima zona finita
  get sotterranei() { return R.regioneOndate(this.progressi); }
  scendi(seconda = false) {
    this.stato = R.iniziaOndate(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), this.sotterranei, seconda ? this.squadraGilda : null);
    this.salva();
    this.parti();
  }
  // Nella Vena: pochi scontri di fila, e in fondo le rune per le substat
  entraVena(seconda = false) {
    const nuovo = R.iniziaVena(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), seconda ? this.squadraGilda : null);
    if (!nuovo) return;
    this.stato = nuovo;
    this.salva();
    this.parti();
  }
  // Quale scontro della Vena è, da 1, e quanti sono
  numeroVena(s = this.stato) { return { scontro: D.vena.piani.indexOf(s.piano) + 1, scontri: D.vena.piani.length }; }
  tVena(k, s) { return this.t('grafica.vena.' + k, { rune: D.vena.rune, scontri: D.vena.piani.length, costo: D.substat.costo, ritira: D.substat.ritira, ...(s && this.numeroVena(s)) }); }
  // Al cimitero: l'ombra di un boss già battuto. volte: quante volte insieme
  sfida(tipo, seconda = false, volte = 1) {
    this.stato = R.iniziaOmbra(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), tipo, seconda ? this.squadraGilda : null, volte);
    this.salva();
    this.parti();
  }
  // Alla gilda: uno scontro con chi non si è ancora assunto. Non si salva, e chi se ne va lo lascia lì
  saggia(id) {
    this.stato = R.iniziaSaggio(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31), id);
    this.parti();
  }
  // La sfida del passante: John e Jane da soli, su piani tutti suoi. Come sopra, non si salva
  sfidaPassante() {
    this.stato = R.iniziaSfida(this.progressi, parametri.has('seme') ? Number(parametri.get('seme')) : Math.floor(Math.random() * 2 ** 31));
    this.parti();
  }
  testoSaliti(saliti) { return this.t('materiali.saliti', { elenco: saliti.map(({ id, livello }) => this.t('materiali.salito', { chi: this.nomeEroe(id), livello })).join(', ') }); }
  testoBottino(b = R.bottino(this.stato)) { return this.t(b.medaglie === 1 && b.pergamene === 1 ? 'ondate.oroUno' : b.medaglie ? 'ondate.oroMateriali' : 'ondate.oro', Object.fromEntries(['oro', ...R.MATERIALI].map(k => [k, this.breve(b[k] || 0)]))); }
  // La prima volta in una zona: la stanza senza nemici e una breve scena, poi il piano comincia
  async introduce(regione) {
    this.ferma();
    this.occupato = true;
    const { stato, stanza, pannello, giro } = this;
    this.schermate.chiudi();
    this.vista.clear();
    stanza.svuota();
    stanza.ambiente(regione, stato.piano);
    for (const u of stato.eroi) stanza.entra(u, 'eroi');
    pannello.nascondi(true);
    await stanza.introduzione.mostra(regione, this);
    pannello.nascondi(false);
    if (giro !== this.giro) return;
    this.scene.push(regione);                 // chi chiude la pagina a metà la rivede la volta dopo
    this.salva();
    this.piano();
  }
  esci() {                                    // la run resta salvata: si riprende dalla porta della torre
    this.ferma();
    if (this.stato?.saggio) {
      this.schermate.ramo = this.stato.saggio;
      this.stato = null;
      if (this.aRibalta) { this.borgo.arriva('ribaltaPalestra', 'porta'); return this.schermate.vai('palestra'); }
      this.borgo.arriva('gilda', 'porta');
      return this.schermate.vai('assumi');
    }
    if (this.stato?.scuola) {
      this.stato = null;
      this.schermate.regioneScelta = 'scuola';
      this.borgo.arriva('borgo', 'torre');
      return this.schermate.vai('torre');
    }
    if (this.stato?.sfida) {
      this.stato = null;
      this.borgo.arriva('borgo', 'passante');
      return this.schermate.vai('villaggio');
    }
    if (this.stato?.ingaggio) return this.esciIngaggio();
    if (this.stato?.vena) {                   // si torna davanti al filone; la bottega si riapre solo se si veniva da lì
      this.borgo.arriva('vena', 'filone');
      return this.schermate.venaDa === 'nani' ? this.schermate.apriSubstat() : this.schermate.vai('villaggio');
    }
    if (this.giu()) { if (this.stato.fase === 'sconfitta') this.borgo.arriva('ribaltaSede', 'letto'); else this.borgo.arriva('ribalta', 'buco'); }   // chi è caduto lo riportano su, in branda
    else if (this.stato?.stampede && this.stato.fase !== 'sconfitta') this.borgo.arriva('cimitero', 'fossa');
    else if (this.stato?.tomba && !this.stato.stampede) this.stato.tomba === R.PROVA ? this.borgo.arriva('casaStrega', 'porta') : this.borgo.arriva('cimitero', this.stato.tomba);
    else if (this.stato?.fase === 'sconfitta') this.borgo.arriva('casa', 'letto'); else this.borgo.arriva('borgo', 'torre');
    this.schermate.vai('villaggio');
  }
  ferma() {
    this.giro++;                              // chi aspettava nello scontro di prima si ferma
    this.pannello.interrompiTurni();
    this.pannello.guida?.togli();
    this.stanza.parata.chiudi();
    this.stanza.carte.chiudi();
    this.vistoMazzo = null;
    this.stanza.qte.togli();
    this.stanza.epilogo?.togli();
    this.stanza.regia.togli();
    this.scelta = this.anteprima = this.lettura = this.diTurno = null;   // anche ciò che si leggeva sotto al mouse: chi arriva può essere un'altra squadra
    this.ultiChiesta = null; this.monetaChiesta = this.occupato = false;
  }
  // Dove conta solo la bravura Auto non c'è. Nella torre, finché la zona non è stata finita una volta, c'è solo per chi ha sincronizzato con Drive
  get senzaAuto() { return !!this.stato && (!!this.stato.conti || !!this.stato.scuola || (!this.autosave?.sincronizzato && R.primoGiro(this.stato))); }
  // La stanza del piano. Dove ci sono due stagioni, è quella della metà in cui si è
  arreda() {
    const { stato } = this;
    if (stato.stampede) return this.stanza.ambiente('cimitero', stato.piano);   // non sono ombre: sono proprio loro
    if (stato.tomba === R.BECCHINO) return this.stanza.ambiente('cimitero', 'becchino');   // lui sì, e non ha mai lasciato il suo posto
    if (stato.vena) return this.stanza.ambiente('vena', stato.piano);   // i nemici vengono da una zona, ma il posto è uno solo
    if (stato.ingaggio) return this.stanza.ambiente(DATI.ingaggi.capitoli[stato.ingaggio].ambiente || ASPETTO.stanzeIngaggi[stato.ingaggio] || stato.regione, stato.piano);
    const altra = ASPETTO.stagioni[R.stagioneDi(stato)]?.stanza?.[stato.regione];
    // Se dimenticando si spengono le case, lo sfondo è quello con quante cose si sono già dimenticate
    const spente = stato.dimenticati?.length && stato.regione + stato.dimenticati.length;
    this.stanza.ambiente(altra || (ASPETTO.ambienti[spente] ? spente : stato.regione), stato.piano, !!stato.tomba);
  }
  // Mette in scena il piano attuale, dall'inizio o dal punto in cui la run era stata salvata
  piano() {
    if (this.daRaccontare('portinaio') || this.entraCapo?.()) return;
    this.ferma();
    this.schermate.chiudi();
    this.prepara();
    const { stato } = this;
    if (stato.regione === 'arena' && !stato.tomba && !stato.vena && !stato.ingaggio && !this.scene.includes('bimbo')) this.saluta(); else this.ciclo();
  }
  // La stanza con chi c'è adesso, ferma
  prepara() {
    const { stato, stanza } = this;
    this.vista.clear();
    if (this.senzaAuto) this.auto = false;
    this.inScena = stato.piano;
    this.consigliQui = { round: 0, quanti: 0 };   // i consigli già dati in questo scontro
    stanza.svuota();
    this.arreda();
    for (const u of [...stato.eroi, ...stato.nemici]) this.vista.set(u.id, { ...u });
    for (const u of stato.eroi) stanza.entra(u, 'eroi');
    if (stato.trono) { this.vista.set(stato.trono.id, { ...stato.trono, pv: 0 }); stanza.siedi(stato.trono); }
    const primi = stato.nemici.filter(n => !n.evocato);
    for (const n of stato.nemici) if (n.pv > 0 || n.ginocchio || n.libero) stanza.entra(n, this.gruppoDi(n, primi));
    this.detto = () => '';
    this.daAvvertire = R.rivali(stato.eroi.map(e => e.id));   // si dice una volta, quando lo scontro comincia
    this.allinea(true);
    this.pannello.disponi();
  }
  // La prima volta nell'Arena un bambino li chiama dalla prima fila
  async saluta() {
    const { giro } = this;
    this.occupato = true;
    this.scene.push('bimbo');
    this.salva();
    this.dico(() => `${this.t('grafica.cose.bimbo')}\n${this.t('grafica.scene.bimbo.0')}`);
    await this.stanza.pausa(3600);
    if (giro !== this.giro) return;
    this.occupato = false;
    this.ciclo();
  }
  // primi: chi c'è dall'inizio. Accanto a un miniboss gli altri nemici stanno dove di solito stanno gli evocati
  gruppoDi(n, primi = []) {
    if (this.stato.stampede) return !D.nemici[n.tipo].capo ? 'risorti' : R.nemiciOndata(this.stato).length > 2 ? 'stampedeTre' : 'stampede';
    const capi = primi.filter(x => D.nemici[x.tipo].capo).length;
    if (n.evocato && !capi && this.stato.nemici.some(x => x.rianimato)) return primi.length || this.stato.nemici.filter(x => !x.evocato).length;   // chi è tornato in piedi sta in fila con gli altri, anche riprendendo una partita salvata
    if (n.evocato && this.stato.tomba === R.PROVA) return 'traCapi';
    if (D.nemici[n.tipo].capo) return n.evocato ? 'richiamato' : capi > 1 ? 'coppia' : 'capo';
    if (!n.evocato && !capi) return primi.length;
    if (n.chi && this.stanza.inCoppia()) return 'traCapi';
    return this.stato.nemici.some(x => !x.evocato && chiamaTanti(D.nemici[x.tipo])) ? 'branco' : 'evocati';
  }

  // --- Testi -----------------------------------------------------------
  nomeEroe(id) { return this.squadra.nomi[id].trim() || TESTI[this.lingua].personaggi[id].nome; }
  t(chiave, valori) {
    return traduci(this.lingua, chiave, () => ({ ...Object.fromEntries(Object.keys(D.personaggi).map(id => [id, this.nomeEroe(id)])), ...valori }));
  }
  // Da diecimila in su un numero si scrive corto: 22528 diventa 22.5 K. Per difetto, così non promette mai più di quello che c'è. Lo spazio è fisso: a capo ci va tutto intero
  cifra(n) { return traduci(this.lingua, 'numero', { n: Math.round(n * 100) / 100 }); }   // scritto per intero, con le migliaia separate: ogni numero che può passare diecimila va scritto così, o con t()
  breve(n) {
    const [quanto, lettera] = n >= 1e6 ? [1e6, 'M'] : [1e3, 'K'];
    return n < 1e4 ? String(n) : (Math.floor(n / quanto * 10) / 10).toLocaleString(this.lingua, { useGrouping: false }) + '\u00a0' + lettera;
  }
  // Una scritta per ogni valuta. come: 'valute' ("Oro 12") o 'quante' ("12 oro")
  elencoValute(quante, come) { return Object.entries(quante).map(([k, n]) => this.t(`grafica.${come}.${k}`, { numero: this.breve(n) })); }
  // Oro ed essenza si dicono sempre, medaglie e pergamene solo se se ne sono trovate
  finora() {
    const { oro, essenza, ...altre } = R.totaleGuadagni(this.stato), trovate = R.MATERIALI.filter(k => altre[k] > 0);
    return this.t('grafica.finora', { elenco: this.elencoValute({ oro, essenza, ...Object.fromEntries(trovate.map(k => [k, altre[k]])) }, 'quante').join(', ') });
  }
  // Il nome con cui lo chiamano gli amici, per dove quello intero non ci sta (breve, in "personaggi"). Se chi gioca gliel'ha cambiato, il suo
  nomeBreve(id) { const { nome, breve } = TESTI[this.lingua].personaggi[id] || {}, detto = this.nome(id); return breve && detto === nome ? breve : detto; }
  nome(id) {
    const u = this.vista.get(id);
    return u.lato === 'eroi' ? this.nomeEroe(u.tipo) : u.chi ? this.nomeEroe(u.chi) : this.t(`nemici.${u.tipo}.nome`) + (u.lettera ? ' ' + u.lettera : '');
  }
  nomeCapo(id) { if (id === R.STAMPEDE) return this.t('stampede.nome'); const [primo, secondo] = D.strega.prova.capi; return id === R.PROVA ? this.t('strega.prova.capi', { primo: this.nomeCapo(primo), secondo: this.nomeCapo(secondo) }) : this.t(`nemici.${id}.nome`); }
  // Le scritte dello scontro, di una tomba o della prova della strega: quella che si sta facendo, o la prossima
  tProva(k, x, livello = R.numeroProva(this.progressi, this.stato)) { const { livelli } = D.strega.prova; return this.t('strega.prova.' + k, { livello, totale: livelli.length, quale: this.t('strega.prova.quali.' + livello), zona: livelli[livello - 1].regione, ...x }); }
  tOmbra(tomba, k, x) { return tomba === R.STAMPEDE ? this.t('stampede.' + k, { piano: R.pianoMiniboss, ...x }) : tomba === R.PROVA ? this.tProva(k, x) : this.t((tomba === R.BECCHINO && k in TESTI[this.lingua].grafica.becchino.tomba ? 'grafica.becchino.tomba.' : 'cimitero.') + k, x); }
  // Chi si affronta al cimitero, e quante volte insieme se sono più di una: di una run, o di un salvataggio
  nomeSfidato({ tomba, volte }) { return this.nomeCapo(tomba) + this.perVolte(volte); }
  perVolte(volte) { return volte > 1 ? ' x' + volte : ''; }
  // Dove servono due squadre: in quante persone, che cambia da quando è tornato chi era stato rapito
  testoRegione(id) { return this.t(`regioni.${id}.testo`, R.conMete(id) && { quante: this.t(`regioni.${id}.${this.progressi.liberato ? 'dopo' : 'prima'}`) }); }
  nomeRegione(id = this.stato.regione) { return this.t(`regioni.${id}.nome`); }
  nomeMossa(id) { return this.t(`${D.ulti[id] ? 'ulti' : D.passive[id] && !D.skill[id] ? 'passive' : 'skill'}.${id}.nome`); }
  nomeAzione(azione, chi, curato) {
    return this.t(`azioniNemici.${azione}`, { chi: curato ? this.nome(curato) : chi && this.t(`nemici.${chi}.nome`) });
  }
  // La descrizione cambia se è sbloccato un nodo dello skill tree che la modifica
  descrivi(stato, gruppo, id, valori) { return this.t(`${gruppo}.${id}.${R.qualeTesto(stato, id)}`, { ...valori, ...(valori?.compagno && { compagno: this.nomeEroe(valori.compagno) }) }); }
  testoMossa(id) {
    return D.ulti[id] ? this.descrivi(this.stato, 'ulti', id, R.valoriUlti(this.stato, id))
                      : this.descrivi(this.stato, 'skill', id, R.valoriSkill(this.stato, this.stato.attore, id));
  }
  motivo(m, ulti) {
    const { di, con } = D.ulti[ulti] || {}, manca = e => (m === 'preso' ? e.preso : e.pv <= 0);
    const caduto = di ? [di, con].filter(Boolean).map(id => R.unita(this.stato, id)).find((e, i, l) => l.length < 2 || (e && manca(e))) : R.coppia(this.stato).find(e => (m === 'preso' ? e.preso : e.pv <= 0 && !e.panca));
    return this.t(`motivi.${m}`, { chi: ['suoTurno', 'prossimo'].includes(m) ? this.nomeEroe(this.stato.guida) : caduto && this.nome(caduto.id) });
  }
  // Il messaggio si conserva come funzione, così si può ridire in un'altra lingua
  dico(testo) { this.detto = testo; this.pannello.disegna(); }

  // --- Comandi ---------------------------------------------------------
  suUnAlleato(id) { return mossaDi(id).bersaglio === 'alleato'; }   // si sceglie un personaggio e non un nemico
  get mioTurno() { return this.stato.fase === 'azione' && !this.occupato && !this.auto; }
  // Quella di John e Jane in questa run; i compagni hanno la loro (R.ultiScelta). Promessa mantenuta prende il posto di Promessa da bambini quando finisce la scena, non prima
  get ulti() { return this.ultiVista && this.occupato ? this.ultiVista : this.stato.ulti; }
  // Quanta energia in più, in percento, danno adesso le ferite di John e Jane
  get spinta() { return this.stato && R.coppia(this.stato).length > 1 ? Math.round(R.ricaricaCoppia({ ulti: this.stato.ulti, eroi: [...this.vista.values()].filter(u => u.lato === 'eroi') }) * 100) : 0; }
  conMira(id) { return R.suUno(this.stato, id); }   // Fuoco incrociato e la Carica di Juan chiedono un bersaglio
  get staMirando() { return !this.occupato && !this.auto && this.conMira(this.scelta); }
  get mostrata() { return this.anteprima && !R.blocco(this.stato, this.anteprima) ? this.anteprima : this.scelta; }
  bersagli() {
    return (this.mioTurno || this.staMirando) && this.mostrata ? R.bersagliValidi(this.stato, this.mostrata).map(n => n.id) : [];
  }

  // Nel turno in due: agisce l'altro al posto di chi si vede adesso. Si può andare avanti e indietro finché non si usa una mossa
  cambia() {
    if (!this.mioTurno || !this.pannello.altroInTurno()) return;
    const eventi = this.incassa(R.cambiaAttore(this.stato));
    if (!eventi) { Effetti.fai('no', { storto: 0 }); return this.dico(() => this.t('grafica.scontro.cambio.no', { chi: this.nome(this.stato.attore) })); }
    Effetti.fai('tocco', { storto: 0 });
    this.dettagli = null;
    return this.riproduci(eventi);
  }
  // Toccare l'altro in scena o nella sua scheda fa lo stesso, tranne quando la mossa scelta si usa su un alleato
  siCambia(id) { return this.mioTurno && R.cambioAttore(this.stato) === id && !(this.scelta && (mossaDi(this.scelta).bersaglio === 'party' || this.suUnAlleato(this.scelta))); }

  // Chi si può colpire o aiutare con la mossa scelta, da sinistra a destra. Vuoto se non c'è da scegliere nessuno
  mirabili() {
    if (!this.scelta || !(this.mioTurno || this.staMirando) || mossaDi(this.scelta).soloSe || (D.ulti[this.scelta] && !this.conMira(this.scelta))) return [];
    return this.daSinistra(R.bersagliValidi(this.stato, this.scelta).map(n => n.id));
  }
  daSinistra(ids) { const x = id => this.attore(id)?.casa.x ?? 0; return ids.sort((a, b) => x(a) - x(b)); }
  // Chi prende la mossa se la si sceglie di nuovo: l'ultimo indicato o colpito, e se non c'è più quello a cui manca meno per cadere. Mai, se si può, uno immune o che una legge vieta di colpire
  indicato(ids = this.mirabili(), mossa = this.scelta) {
    if (ids.length < 2 || ids.includes(this.mirato)) return ids.includes(this.mirato) ? this.mirato : ids[0];
    const costa = id => { const u = this.vista.get(id); return (this.infrange(mossa, id).length || (u.lato !== 'eroi' && R.esitoColpo(this.stato, mossa, R.unita(this.stato, id)) === 'immune') ? 1e9 : 0) + (this.vitaNascosta(id) ? 0 : u.lato === 'eroi' ? u.pv / u.pvMax : u.pv + (u.scudo || 0)); };
    return ids.reduce((a, b) => (costa(b) < costa(a) ? b : a));
  }
  indica(id) { if (this.mirabili().includes(id)) this.mirato = id; }
  // Che cosa farà un nemico al suo turno. Di solito una cosa sola: chi ne ha di più ne mette più d'una (scontro/intenzioni.js)
  intenti(id) { const i = this.previsioni[id]; return i ? [{ i }] : []; }

  // Patto di sangue: chi verrebbe maledetto dalla mossa scelta
  get maledira() { const mossa = this.mioTurno && this.mostrata; return mossa && R.costoVita(this.stato, mossa) ? R.daMaledire(this.stato)?.id : null; }

  // Di quanti posti la mossa scelta sposterebbe ognuno sulla barra dei turni: id -> { verso, posti }. Una mossa che salta su altri sposta solo il bersaglio: si vede solo su chi è indicato
  spostamenti() {
    const mossa = (this.mioTurno || this.staMirando) && this.mostrata;
    const tutti = mossa ? R.spostamentiPrevisti(this.stato, mossa) : [], uno = tutti.length && D.skill[mossa]?.salta && !this.prendeTutti(mossa) && this.indicato(this.daSinistra(this.bersagli()), mossa);
    return new Map(tutti.filter(x => !uno || x.id === uno).map(x => [x.id, x]));
  }
  // Che cosa darebbe la mossa scelta a ogni alleato: id -> { testo, mirabile }
  aiuti() {
    const mossa = (this.mioTurno || this.staMirando) && this.mostrata;
    if (!mossa) return new Map();
    const pena = R.vietata(this.stato, mossa).length ? this.pena(mossa) : [];   // una mossa vietata costa vita a chi la fa: si vede prima di ogni altra cosa
    if (pena.length) return new Map([...R.previstoAlleati(this.stato, mossa).map(x => [x.id, { mirabile: mossaDi(mossa).bersaglio === 'alleato', testo: '' }]), ...pena.map(x => [x.id, { mirabile: false, male: true, testo: this.t('ui.pena', x), breve: '−' + this.cifra(x.danno) }])]);
    const mirabile = this.suUnAlleato(mossa), validi = R.bersagliValidi(this.stato, mossa), schegge = [...R.rimbalzo(this.stato, mossa, validi), ...R.riverberoPrevisto(this.stato, mossa, validi)], paga = R.costoVita(this.stato, mossa);
    if (schegge.length) return new Map(schegge.map(x => [x.id, { mirabile: false, male: true, testo: this.t('ui.schegge', x) }]));   // il vetro le rimanda a chi colpisce, uno scudo di luce a tutti
    const scotta = !validi.some(n => n.lato === 'nemici' && R.restituisceOra(n)) && 'grafica.pozzo.brucia';   // quel che torna viene solo dalla bruciatura
    const contro = R.controPrevisto(this.stato, mossa, validi), torna = R.ritornoPrevisto(this.stato, mossa, validi);   // chi è in posa risponde a chi lo colpisce; una mossa troppo forte torna in parte indietro
    if (contro.length + torna.length) {                // tutte e due insieme: un numero solo, quanto si rischia in tutto
      const tutto = new Map([...torna.map(x => [x.id, { ...x, voce: scotta || 'ui.ritorno' }]), ...contro.map(x => [x.id, { ...x, danno: x.danno + (torna.find(y => y.id === x.id)?.danno || 0), voce: 'ui.controPrevisto' }])]);
      return new Map([...tutto].map(([id, x]) => [id, { mirabile: false, male: true, testo: this.t(x.voce, x), breve: '−' + this.cifra(x.danno) }]));
    }
    return new Map([...(paga ? [[this.stato.attore, { mirabile: false, male: true, testo: this.t('ui.schegge', { danno: paga }) }]] : []), ...R.previstoAlleati(this.stato, mossa).map(x => [x.id, { mirabile,
      testo: mossaDi(mossa).copre && this.salverebbe(x.id) ? this.t('grafica.pozzo.salva', { numero: this.salverebbe(x.id) }) : x.percento ? this.t('ui.benedice', x) : this.vitaNascosta(x.id) ? '' : x.cura || x.scudo ? this.t(!x.scudo ? 'ui.soloCura' : x.cura ? 'ui.curaScudo' : 'ui.soloScudo', x) : '',
      breve: x.percento ? `+${x.percento}%` : this.vitaNascosta(x.id) ? '' : x.cura && x.scudo ? `+${this.cifra(x.cura)} +${this.cifra(x.scudo)}` : '' }])]);   // per le schede strette: il testo intero è sopra al personaggio
  }

  // Il Pozzo. Come si vedono adesso la moneta e i debiti: durante un'animazione le regole sono già oltre
  vistaPozzo() {
    const { stato } = this;
    if (!R.monetaDi(stato)) return null;
    const { debiti, pagati, lancio } = stato.schiera;
    return { debiti: { ...debiti }, pagati, usata: lancio === R.round(stato), paga: R.chiPaga(stato) };
  }
  // Di quanto salgono i nemici con quei debiti addosso a una squadra, in percentuale. patti: i conti di dove si pagano, se non è qui
  pesoDebiti(debiti, squadra, patti) { return Math.round((R.conDebiti(this.stato, debiti, squadra, patti) - 1) * 100); }
  chiRiscuote() { const u = [...this.vista.values()].find(x => x.regola?.id === 'debiti'); return u ? this.nome(u.id) : ''; }
  // Quanto fanno in tutto a uno i prossimi colpi che attraversano la fila
  trafitto(id) { return Object.values(this.previsioni).filter(i => i.perfora).flatMap(i => i.colpi).reduce((t, c) => t + (c.id === id ? c.danno : 0), 0); }
  // Quanti ne salverebbe una parata davanti a lui da un colpo che attraversa: lui e chi gli sta dietro, se è sulla linea del colpo
  salverebbe(id) {
    const fila = R.fila(this.stato).filter(e => e.pv > 0).map(e => e.id), posto = x => fila.indexOf(x), elio = R.parante(this.stato)?.id;
    return Math.max(0, ...Object.values(this.previsioni).filter(i => i.perfora).map(({ colpi, para, alPostoDi }) => {
      const inizio = alPostoDi ? posto(alPostoDi) : Math.min(...colpi.map(c => c.id).filter(x => !para || x !== elio || para === elio).map(posto));   // con una parata in vista Elio è tra i colpiti anche se sta davanti
      const da = alPostoDi && id === 'lui' ? inizio : posto(id);
      return da >= inizio ? fila.length - da : 0;
    }));
  }
  apriMoneta() {
    if (this.bivio) return this.apriLato();   // lo stesso tasto: nella Casa apre i due lati
    if (this.quote) return this.apriPaga();
    if (!this.pozzo || !['avanza', 'azione', 'parata'].includes(this.stato.fase)) return;
    Effetti.fai(this.auto ? 'no' : 'tocco', { storto: 0 });
    if (this.auto) return this.dico(() => this.t('grafica.pozzo.auto'));
    if (!this.occupato) return this.schermate.vai('desiderio');
    this.monetaChiesta = !this.monetaChiesta;   // durante una mossa resta prenotata; un secondo tocco ci ripensa
    this.dico(() => this.t(this.monetaChiesta ? 'grafica.pozzo.prenotata' : 'grafica.pozzo.ripensata'));
  }
  desidera(quale) {
    const eventi = this.incassa(R.desidera(this.stato, quale));
    if (!eventi) return Effetti.fai('no', { storto: 0 });
    this.schermate.chiudi();
    this.riproduci(eventi);
  }

  // Le leggi che la mossa infrange su quel bersaglio, e che cosa toccherebbe a chi la fa
  infrange(mossa, id) { return R.infrante(this.stato, mossa, id ? R.unita(this.stato, id) : null); }
  chiFa(mossa) { const { di, con } = D.ulti[mossa] || {}; return di ? [di, con].filter(Boolean).map(id => R.unita(this.stato, id)) : D.ulti[mossa] ? R.coppia(this.stato) : [R.unita(this.stato, this.stato.attore)]; }
  pena(mossa) { return R.condannaPrevista(this.stato, this.chiFa(mossa)); }
  // Clara e Fosca nella stessa squadra. quale: 'rivaliPrima' quando si può ancora cambiare idea, 'rivali' a scontro cominciato
  testoRivali(quale) {
    const { rivali: { tra: [uno, due], strati }, morale } = D.generali;
    return this.t('ui.' + quale, { uno: this.nomeEroe(uno), due: this.nomeEroe(due), strati, percento: Math.round((1 - (1 - morale.danno) ** strati) * 100) });
  }
  nomiLeggi(leggi) { return leggi.map(l => this.t(`leggi.${l}.nome`)).join(', '); }
  testoVietata(mossa, leggi) {
    const danno = this.pena(mossa).reduce((t, x) => t + x.danno, 0), { energia } = D.generali.leggi.condanna;
    return this.t(this.stato.leggi.appelli ? 'ui.vietataAppello' : 'ui.vietataPrima', { mossa: this.nomeMossa(mossa), leggi: this.nomiLeggi(leggi), danno, energia });
  }
  // Una mossa vietata si fa solo dopo averne letto le conseguenze: la prima volta avvisa e basta. Dice se si può andare avanti
  confermata(mossa, id) {
    const leggi = this.infrange(mossa, id), questa = `${mossa} ${id} ${this.stato.tempo}`;
    if (!leggi.length || this.avvisata === questa) { this.avvisata = null; return true; }
    this.avvisata = questa;
    Effetti.fai('no', { storto: 0 });
    this.dico(() => this.testoVietata(mossa, leggi));
    return false;
  }

  // --- Carte coperte ---
  get mazzo() { return (this.stato?.fase === 'azione' && this.stato.carte?.mazzo) || null; }
  vitaNascosta(id) { return !!this.nascosti?.includes(id); }   // nascosti: come si vede adesso, che durante un'animazione è prima di come sta nelle regole
  get mescolate() { return !!this.mazzo && this.vistoMazzo === this.mazzo; }   // si sono già viste girare
  copertaIn(posto) { return this.mescolate && !this.mazzo.aperte.includes(posto); }
  // Una carta coperta si gira; se quella mossa si può usare è la scelta di questo turno
  toccaPosto(posto, id) {
    if (!this.mioTurno || !R.coperte(this.stato) || this.scelta === id) return this.toccaSkill(id);
    const ev = this.incassa(R.giraCarta(this.stato, posto));
    if (!ev) return Effetti.fai('no', { storto: 0 });
    const [{ skill, buona }] = ev;
    if (buona) return this.toccaSkill(skill);
    Effetti.fai('no', { storto: 0 });
    this.dico(() => this.t('ui.cartaCara', { mossa: this.nomeMossa(skill) }));
  }
  async mescola() {
    const { giro, mazzo } = this;
    this.dico(() => this.t('ui.mescola'));
    await this.stanza.carte.gioca(mazzo, this);
    if (giro !== this.giro) return true;
    this.vistoMazzo = mazzo;
    this.pannello.disegna();
  }

  invita() {
    const id = this.stato.attore;
    this.dico(() => this.t(R.coperte(this.stato) ? 'ui.scegliCarta' : 'ui.scegliMossa', { chi: this.nome(id) }));
  }
  toccaSkill(id) {
    if (!this.mioTurno) return;
    const motivo = R.blocco(this.stato, id);
    Effetti.fai(motivo ? 'no' : 'tocco', { storto: 0 });
    if (motivo) return this.dico(() => this.t('ui.bloccata', { mossa: this.nomeMossa(id), motivo: this.motivo(motivo) }));
    this.anteprima = this.dettagli = null;
    // Il secondo tocco la usa: su chi la fa, o su chi è già indicato
    if (this.scelta === id) return mossaDi(id).soloSe ? this.usa(id, this.stato.attore) : this.toccaUnita(this.indicato());
    this.scelta = id;
    this.dico(this.invito(id));
  }
  prendeTutti(id) { return !!D.skill[id] && R.colpisceTutti(this.stato, id); }
  // Che cosa fare dopo aver scelto una mossa: si rilegge a ogni disegno, perché chi è indicato può cambiare
  invito(id) {
    const attore = this.stato.attore, { soloSe } = mossaDi(id), alleato = this.suUnAlleato(id);
    const chi = () => (this.scelta === id ? this.indicato() : null), breve = () => (chi() && this.provocato(id) ? this.t('grafica.scontro.ruoli.soloLuiBreve', { chi: this.nome(chi()) }) : !soloSe && chi() && !this.prendeTutti(id) ? this.t('grafica.scontro.ancora.breve' + (alleato ? 'Alleato' : '') + (this.mirabili().length > 1 ? 'Altri' : ''), { chi: this.nome(chi()) }) : '');
    return Object.assign(() => {
      const ids = this.scelta === id ? this.mirabili() : [], chi = soloSe ? attore : this.indicato(ids), quanti = ids.length > 1 ? 'Altri' : '';
      const frase = soloSe ? 'grafica.soloSe' : chi && this.provocato(id) ? 'grafica.scontro.ruoli.soloLui' : !chi ? (alleato ? 'ui.scegliAlleato' : 'ui.scegliBersaglio') : this.prendeTutti(id) ? 'grafica.scontro.ancora.tutti' : 'grafica.scontro.ancora.' + (alleato ? 'alleato' : 'nemico') + quanti;
      return this.t(frase, { mossa: this.nomeMossa(id), chi: chi && this.nome(chi) }) + '\n' + this.testoMossa(id);
    }, { breve });                            // breve: dove il messaggio non ci sta tutto
  }
  guardaSkill(id) {
    if (this.mazzo && id !== this.mazzo.scelta) id = null;   // passarci sopra non dice che carta è
    if (this.anteprima === id) return;
    this.anteprima = id;
    this.pannello.disegna();
  }
  // Che cosa fa una ulti, con il mouse sopra alla sua striscia
  guardaUlti(id) {
    if ((this.lettura || null) === (id || null)) return;
    this.lettura = id || null;
    this.pannello.disegna();
  }
  // Tutto su uno solo, nel foglio della legenda. Un secondo tocco lo chiude
  esamina(id) {
    this.dettagli = this.dettagli === id ? null : id;
    this.pannello.legenda && (this.pannello.legenda.pagina = 0);
    Effetti.fai('tocco', { storto: 0 });
    this.pannello.disegna();
  }
  toccaUnita(id) { return this.vista.get(id).lato === 'eroi' ? this.toccaEroe(id) : this.toccaNemico(id); }
  toccaEroe(id) {
    if (this.siCambia(id)) return this.cambia();
    if (!this.scelta) return this.esamina(id);
    if (!(this.mioTurno || this.staMirando) || (mossaDi(this.scelta).bersaglio !== 'party' && !this.suUnAlleato(this.scelta))) return;
    this.usa(this.scelta, id, 'ui.nonAlleato');
  }
  // Chi costringe questa mossa su di sé, perché provoca. Niente se la mossa non se ne cura o se non c'è nessun altro da colpire
  provocato(mossa) {
    const chi = D.skill[mossa] && R.chiProvoca(this.stato), validi = chi && R.vivi(this.stato.nemici).length > 1 ? R.bersagliValidi(this.stato, mossa) : [];
    return validi.length === 1 && validi[0].id === chi.id && !this.prendeTutti(mossa) ? chi : null;
  }
  toccaNemico(id) {
    if (!this.scelta) { if (this.mioTurno) this.dico(() => this.t('ui.primaMossa')); return this.esamina(id); }
    if (!this.mioTurno && !this.staMirando) return;
    const provoca = this.provocato(this.scelta);
    if (provoca && provoca.id !== id) return this.dico(() => this.t('grafica.scontro.ruoli.altri', { chi: this.nome(provoca.id) }));
    this.usa(this.scelta, id, ['alleato', 'party', 'coppia'].includes(mossaDi(this.scelta).bersaglio) ? 'ui.nonNemico' : 'ui.nonMarchiato');
  }
  usa(mossa, id, rifiuto) {
    if (!R.bersagliValidi(this.stato, mossa).some(n => n.id === id)) return this.dico(() => this.t(rifiuto, { mossa: this.nomeMossa(mossa) }));
    if (!this.confermata(mossa, id)) return;
    if (id !== this.stato.attore) this.mirato = id;
    this.dettagli = null;
    this.riproduci(this.incassa(D.ulti[mossa] ? R.lanciaUlti(this.stato, mossa, id) : R.esegui(this.stato, mossa, id)));
  }
  toccaUlti() { this.toccaPropria(this.ulti); }
  // Perché una ulti non si può usare. di: di quale si parla, così toccando "energia" si legge come si carica quella
  nonAncora(id, motivo) { return Object.assign(() => `${this.t('ui.bloccata', { mossa: this.nomeMossa(id), motivo: this.motivo(motivo, id) })}\n${this.testoMossa(id)}`, { di: id }); }
  // Le ulti si possono toccare sempre: durante un'animazione restano prenotate. Queste chiedono un bersaglio: un secondo tocco colpisce chi è già indicato, o toglie la prenotazione
  toccaMirata(id) {
    if (this.scelta === id || this.ultiChiesta === id) {
      if (this.staMirando) return this.toccaUnita(this.indicato());
      this.ultiChiesta = null;
      return this.pannello.disegna();
    }
    const motivo = R.bloccoUlti(this.stato, id);
    if (motivo) return this.dico(this.nonAncora(id, motivo));
    if (this.occupato) { this.ultiChiesta = id; return this.pannello.disegna(); }
    this.miraUlti(id);
  }
  // Quelle senza bersaglio: il primo tocco dice cosa fa, il secondo la lancia
  toccaPropria(id) {
    if (this.stato.fase !== 'azione' && this.stato.fase !== 'avanza') return;
    Effetti.fai(this.auto || R.bloccoUlti(this.stato, id) ? 'no' : 'tocco', { storto: 0 });
    if (this.auto) return this.dico(() => this.t('ui.ultiAuto'));
    if (this.conMira(id)) return this.toccaMirata(id);
    if (this.ultiChiesta === id) { this.ultiChiesta = null; this.dico(() => ''); return; }
    const motivo = R.bloccoUlti(this.stato, id);
    if (motivo) return this.dico(this.nonAncora(id, motivo));
    if (this.occupato) {
      this.ultiChiesta = id;
      return this.dico(Object.assign(() => this.t('ui.ultiPrenotata', { mossa: this.nomeMossa(id) }) + '\n' + this.testoMossa(id), { di: id }));
    }
    if (this.scelta === id) return this.lanciaPropria(id);
    this.scelta = id;
    const invito = () => this.t('grafica.ultiPropria', { mossa: this.nomeMossa(id) });
    if (!D.ulti[id].con) return this.dico(() => invito() + '\n' + this.testoMossa(id));
    this.dico(Object.assign(() => Glossario.energieInDue(this.stato, id, this, { mossa: this.nomeMossa(id) }) + '\n' + this.testoMossa(id), { breve: invito }));   // in due si legge anche quanta energia serve a testa, se ci sta
  }
  // Lascia perdere la mossa scelta o la ulti prenotata
  get daAnnullare() { return this.staMirando || !!this.ultiChiesta || !!(this.mioTurno && this.scelta) || !!this.dettagli; }
  annulla() {
    if (this.dettagli) { this.dettagli = null; return this.pannello.disegna(); }
    if (this.staMirando) { this.scelta = this.ultiChiesta = null; return this.ciclo(); }
    if (this.ultiChiesta) { this.ultiChiesta = null; return this.dico(() => ''); }
    if (this.mioTurno && this.scelta) { this.scelta = null; this.invita(); }
  }
  lanciaPropria(id) {
    if (!this.confermata(id, null)) { this.scelta = id; return this.pannello.disegna(); }
    this.riproduci(this.incassa(R.lanciaUlti(this.stato, id)));
  }
  miraUlti(id) {
    this.scelta = id;
    this.dettagli = null;
    this.dico(this.invito(id));
  }
  // Senza dire quale, la prossima
  cambiaLingua(lingua) {
    const lingue = Object.keys(TESTI);
    this.lingua = lingua || lingue[(lingue.indexOf(this.lingua) + 1) % lingue.length];
    this.salva();
    this.pannello.disegna();
    this.schermate.rifai();
  }
  cambiaVeloce() {
    this.veloce = !this.veloce;
    this.stanza.rapidita = this.veloce ? D.tempi.moltiplicatoreVeloce : 1;
    this.pannello.disegna();
  }
  cambiaAuto() {
    if (this.senzaAuto) { Effetti.fai('no', { storto: 0 }); return this.dico(() => this.t(this.stato.scuola ? 'grafica.scuola.senzaAuto' : this.stato.conti ? 'grafica.casa.senzaAuto' : this.autosave?.drive ? 'grafica.primoGiro.conDrive' : 'grafica.primoGiro.senzaDrive')); }
    this.auto = !this.auto;
    this.monetaChiesta = false;
    this.pannello.disegna();
    if (!this.occupato && ['azione', 'avanza', 'paga'].includes(this.stato.fase)) this.ciclo();
  }

  apriBuff() { if (R.inCorso(this.stato)) { Effetti.fai('tocco'); this.schermate.vai('buffPresi'); } }
  apriPausa() { if (R.inCorso(this.stato)) { Effetti.fai('tocco'); this.schermate.vai('pausa'); } }

  // --- Ciclo di gioco --------------------------------------------------
  async riproduci(eventi) {
    if (!eventi) return;
    this.occupato = true;
    this.scelta = this.anteprima = null;
    if (await this.mostra(eventi)) return;
    this.occupato = false;
    this.ciclo();
  }

  // Un piano nuovo che comincia senza passare da nessuna pagina, come il guardiano della Casa e il secondo scontro della Vena: la stanza va rifatta.
  // Può cominciare anche dentro a un turno, quando l'ultimo nemico cade da solo: chi arriva non ha ancora nessuno in scena
  altraStanza() { return !!this.inScena && this.inScena !== this.stato.piano && this.stato.nemici.length > 0; }
  async rifaiStanza() {
    const { stanza, stato, giro } = this;
    this.occupato = true;
    await stanza.pausa(700);
    if (giro === this.giro) this.schermate.dopoScontro(stato.contoPrima, () => { this.schermate.chiudi(); this.piano(); });
  }

  async ciclo() {
    if (this.occupato) return;
    const { stanza, stato, giro } = this;
    if (this.altraStanza()) return this.rifaiStanza();
    this.occupato = true;
    this.scelta = null;
    this.allinea();
    if (this.daAvvertire && ['avanza', 'azione'].includes(stato.fase)) {
      this.daAvvertire = false;
      this.dico(() => this.testoRivali('rivali'));
      Effetti.fai('no', { storto: 0 });
      await stanza.pausa(D.tempi.azione * 5);
      if (giro !== this.giro) return;
    }
    if (stato.fase === 'lato') { this.occupato = false; return this.schermate.vai('lato'); }   // il round comincia da lì
    if (stato.fase === 'paga') return this.chiedePaga();
    while (['avanza', 'azione', 'parata'].includes(stato.fase)) {
      if (this.mazzo && !this.mescolate) {    // anche quando si riprende una partita salvata a metà. Chi ne ha già girata una le ritrova com'erano
        if (this.mazzo.aperte.length) this.vistoMazzo = this.mazzo; else if (await this.mescola()) return;
      }
      if (stato.scuola) { if (await this.insegna()) return; if (stato.fase === 'uscita') break; }
      if (stato.fase === 'parata') {
        if (await this.para()) return;
        if (this.altraStanza()) return this.rifaiStanza();
        this.allinea();
        continue;
      }
      if (this.ultiChiesta) {
        const chiesta = this.ultiChiesta;
        this.ultiChiesta = null;
        if (!this.auto && !R.bloccoUlti(stato, chiesta)) { this.occupato = false; return this.conMira(chiesta) ? this.miraUlti(chiesta) : this.lanciaPropria(chiesta); }
      }
      const u = this.auto && R.ultiAutomatica(stato);
      if (this.auto && (u || stato.fase === 'azione')) {
        await stanza.pausa(D.tempi.autoPausa);
        if (giro !== this.giro) return;
        if (!this.auto) continue;             // può essere stato spento durante la pausa
        const quale = R.desiderioAutomatico(stato);
        if (quale) { this.occupato = false; return this.riproduci(this.incassa(R.desidera(stato, quale))); }
        if (!u && R.coperte(stato)) {
          const [{ skill }] = this.incassa(R.giraCarta(stato, R.cartaAutomatica(stato)));
          this.dico(() => this.nomeMossa(skill));
          continue;
        }
        const c = u || R.sceltaAutomatica(stato);
        this.occupato = false;
        return this.riproduci(this.incassa(u ? R.lanciaUlti(stato, c.ulti, c.bersaglio) : R.esegui(stato, c.skill, c.bersaglio)));
      }
      if (stato.fase === 'azione') { if (await this.consiglia?.()) return; break; }
      if (await this.mostra(this.incassa(R.avanza(stato)))) return;
      if (this.altraStanza()) return this.rifaiStanza();
      this.allinea();
    }
    this.occupato = false;
    if (stato.fase === 'azione') {
      this.invita();
      if (this.monetaChiesta) { this.monetaChiesta = false; this.schermate.vai('desiderio'); }
      return;
    }
    if (stato.fase === 'paga') { this.occupato = true; return this.chiedePaga(); }
    if (stato.fase !== 'lato') await stanza.pausa(stato.fase === 'riposo' ? 300 : 700);
    if (giro !== this.giro) return;
    this.dico(() => '');
    const dove = ['schieramento', 'buff', 'percorso', 'riposo', 'bivio', 'lato', 'dimentica'].includes(stato.fase) ? stato.fase : 'riepilogo';
    if (dove === 'lato') return this.schermate.vai(dove);
    if (stato.scuola) { this.segnaLezione(); return this.schermate.vai(dove); }
    if (dove === 'riepilogo') {               // la zona è finita, o la squadra è caduta: prima si guarda, poi si legge
      await stanza.epilogo?.racconta(this);
      if (giro !== this.giro) return;
    }
    this.schermate.dopoScontro(stato.conto, () => this.schermate.vai(dove));
  }

  // Il nemico è fermo a metà del colpo finché non si sa com'è andata la parata. Restituisce true se nel frattempo è cominciata un'altra partita
  async para() {
    const { stato, giro } = this, barra = stato.parata, auto = this.auto ? R.parataAutomatica(stato) : null;
    const ms = await this.stanza.parata.gioca(barra, this, auto);
    if (giro !== this.giro) return true;
    return this.mostra(this.incassa(R.risolviParata(stato, auto ? auto.esito : R.esitoParata(barra, ms))));
  }

  // Ciò che si vede torna uguale allo stato delle regole
  allinea(muto) {
    for (const u of [...this.stato.eroi, ...this.stato.nemici]) this.vista.set(u.id, { ...u });
    this.ultiVista = this.stato.ulti;
    this.passoVisto = this.stato.scuola?.passo;
    this.punti = this.stato.punti; this.energia = this.stato.energia; this.intesa = this.stato.intesa; this.favore = this.stato.favore; this.leggi = this.stato.leggi && { ...this.stato.leggi, prossime: R.leggiProssime(this.stato) };
    this.risonanza = this.stato.risonanza;
    this.pozzo = this.vistaPozzo();
    this.bivio = this.vistaBivio();
    this.quote = this.vistaQuote();
    this.apertura = this.vistaApertura?.() ?? null;
    this.cottimo = this.vistaCottimo?.() ?? null;
    this.orario = this.vistaOrario?.() ?? null;
    for (const e of this.stato.conti ? this.stato.eroi : []) Object.assign(this.vista.get(e.id), { certo: +R.saraCritico(this.stato, e), conto: R.saraCritico(this.stato, e) ? 0 : R.contoCritico(this.stato, e) });
    this.nascosti = this.stato.eroi.filter(e => R.vitaNascosta(this.stato, e.id)).map(e => e.id);   // di chi non si legge la vita, finché le carte sono coperte
    // Mentre si anima un'azione le regole sono già oltre: la barra dei turni resta quella di prima
    const { fase } = this.stato;
    this.turni = ['azione', 'avanza', 'parata', 'paga'].includes(fase) ? this.nellaBarra(R.barraTurni(this.stato)) : [];
    this.round = R.round(this.stato);
    this.furia = R.furia(this.stato);
    this.previsioni = ['azione', 'avanza', 'paga'].includes(fase) ? R.previsioni(this.stato) : {};
    this.inPericolo = new Set(R.inPericolo(this.previsioni));
    for (const e of this.stato.eroi) { this.vista.get(e.id).trafitto = this.trafitto(e.id); this.attore(e.id)?.gelido(!!e.nonMorto); }
    for (const n of this.stato.nemici) this.vista.get(n.id).regola = this.contoRegola(R.regolaAttiva(this.stato, n));
    this.scaldano();
    if (!muto) this.pannello.disegna();
  }

  // Con il turno in due la voce è sempre quella della guida, chiunque dei due agisca
  nellaBarra(turni) { return turni.map(t => ({ ...t, id: R.inBarra(this.stato, t.id) })); }

  // La luce attorno ai nemici segue il loro calore
  scaldano() {
    for (const u of this.vista.values()) if (u.lato === 'nemici') this.attore(u.id)?.scalda(u.calore, R.rovente(u));
  }

  // --- Eventi ----------------------------------------------------------
  // Restituisce true se nel frattempo è cominciata un'altra partita
  async mostra(eventi) {
    const giro = this.giro;
    this.colpo = {};
    this.mancano = 0;                         // quanti bersagli di una ulti devono ancora vedere il loro danno: fino ad allora si corre, e il fondale resta
    for (const ev of eventi) {
      if (this.mancano > 0) this.stanza.regia.resta(ASPETTO.regia.dopo);
      if (ev.cambi) this.segnaErrore(ev, this.vista.get(ev.id));
      if (ev.cambi) Object.assign(this.vista.get(ev.id), ev.cambi);
      if (this.vista.get(ev.id)?.regola) this.vista.get(ev.id).regola = this.contoRegola(R.regolaAttiva(this.stato, this.vista.get(ev.id)));
      Effetti.evento(ev, { colpo: this.colpo, lato: this.vista.get(ev.id)?.lato });
      const scena = this['ev_' + ev.tipo];    // un evento sconosciuto non ferma il gioco: lo stato si riallinea dopo
      if (scena) await scena.call(this, ev);
      if (giro !== this.giro) return true;
    }
    await this.stanza.rientrano();
    return giro !== this.giro;
  }
  attore(id) { return this.stanza.attori.get(id); }
  // Un errore in più contro la regola di un boss, o una radice: si vede su di lui, prima di ciò che costa
  segnaErrore({ id, cambi }, u) {
    const quanti = cambi.radici ?? cambi.errori, prima = (cambi.radici === undefined ? u?.errori : u?.radici) || 0;
    if (!u?.regola || !(quanti > prima) || quanti > u.regola.tetto) return;
    Effetti.fai('fallita');
    this.pannello.numero(this.attore(id), this.t(cambi.radici === undefined ? 'grafica.regole.errore' : 'grafica.regole.radice', { errori: quanti, tetto: u.regola.tetto }), ASPETTO.colori.male, false, -24);
  }
  // Chi ha la regola da leggere nella targa: chi è indicato, se ne ha una, altrimenti il primo. targa: solo quelle che non ne hanno già una loro
  regolaDi(targa) {
    const chi = [...this.vista.values()].filter(u => u.regola && u.pv > 0 && !(targa && ['pubblico', 'leggi', 'debiti', 'cottimo', 'corrente'].includes(u.regola.id)));
    return chi.find(u => u.id === this.pannello?.puntato) || chi[0];
  }
  // La regola è rispettata: oro pieno addosso a lui, e ciò che gli costa arriva subito dopo
  ev_premioRegola(ev) {
    const b = this.attore(ev.id), { regia } = this.stanza, fredda = ['calore', 'vetro'].includes(ev.regola);
    const { tipo } = this.vista.get(ev.id);
    this.dico(() => this.t(Glossario.voceRegola(tipo, ev.regola, 'premio', this.lingua), { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'calda', 800);
    regia.onda(b.x, b.y, 70, ASPETTO.regia.colori.oro, { dura: 520, spesso: 10 });
    regia.bagliore(b.x, b.petto.y, 60, ASPETTO.regia.colori.oro, { dura: 420, punte: 8 });
    if (fredda) { regia.crepe(b.x, b.y + 2, 60, { quante: 8, dura: 900, colori: [0x14111c, 0xc4e6f4] }); this.stanza.effetto('frantumi', b.x, b.petto.y); }   // il metallo e il vetro si incrinano
    if (D.nemici[tipo].regola.toga) regia.pulviscolo(b.x, b.y, { colori: [0x2f2a4a, 0x6a708a, 0xffffff], quanti: 18, largo: 34, alto: 60, dura: 900, giu: true });   // la toga che cade
    this.stanza.scossa(4);
    this.pannello.numero(b, this.t('grafica.regole.premio'), ASPETTO.colori.oro, true, -30);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.5);
  }
  elenco(ids) { return ids.map(id => this.nome(id)).join(', '); }

  // Chi attacca, come e con che luce: lo decide ASPETTO
  // altro: ciò che la scena deve sapere oltre alla voce di ASPETTO
  assalto(id, bersagli, mossa, altro) {
    const chi = this.vista.get(id), voce = ASPETTO.mosse[mossa];   // diChi: di un nemico che ha una mossa con lo stesso nome di una skill
    this.colpo = { luce: 'calda', ...voce, ...voce?.diChi?.[chi?.tipo], ...altro };
    return this.stanza.mossa(mossa, this.attore(id), bersagli.map(b => this.attore(b)), this.colpo);
  }

  ev_turno(ev) {
    this.diTurno = ev.id;
    const passato = this.turni[0]?.tra || 0;  // il tempo arriva al suo turno: tutti gli altri si avvicinano
    this.turni = this.turni.map(t => ({ ...t, tra: t.tra - passato }));
    this.round = this.turni[0]?.round ?? this.round;   // il numero in alto cambia appena si passa la bandierina
    this.stanza.guarda(this.vista.get(ev.id).lato);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.turno);
  }
  // Il turno in due passa all'altro: perché lo si è scelto, perché lo vuole Auto o perché chi agiva è caduto. Il turno resta quello, e la barra non si muove
  ev_cambiaAttore(ev) {
    this.diTurno = this.pannello.ultimoEroe = ev.id;
    const a = this.attore(ev.id), caduto = !(this.vista.get(ev.da)?.pv > 0), daSe = caduto || this.auto;
    if (a?.vivo) this.stanza.regia.onda(a.x, a.y, 30, ASPETTO.regia.colori.oro, { dura: 300 });
    if (daSe) this.dico(() => this.t('grafica.scontro.cambio.' + (caduto ? 'caduto' : 'adesso'), { chi: this.nome(ev.id), da: this.nome(ev.da) })); else this.pannello.disegna();
    return daSe ? this.stanza.pausa(D.tempi.turno * (caduto ? 2 : 1)) : undefined;
  }
  ev_azione(ev) {
    this.dico(() => this.t(D.skill[ev.skill].soloSe ? 'ui.azione' : 'ui.azioneSu', { chi: this.nome(ev.id), mossa: this.nomeMossa(ev.skill), bersagli: this.elenco(ev.bersagli) }));
    return this.assalto(ev.id, ev.bersagli, ev.skill);
  }
  async ev_azioneNemico(ev) {
    const difeso = ev.para && this.difeso;    // chi para si mette davanti a chi protegge
    if (difeso && difeso !== ev.para) { const altro = this.attore(difeso); await this.attore(ev.para).vai(altro.x + 26, altro.y + 1, 140); }
    if (ev.alPostoDi) {
      this.dico(() => this.t('ui.siMetteDavanti', { chi: this.nome(ev.bersagli[0]), altro: this.nome(ev.alPostoDi) }));
      const altro = this.attore(ev.alPostoDi);
      await this.attore(ev.bersagli[0]).vai(altro.x + 32, altro.y + 1, 200);
    } else if (D.azioniNemici[ev.azione].perfora && ev.bersagli.length > 1) {   // attraversa la fila: i nomi stanno nell'ordine in cui li colpisce
      this.dico(() => this.t('grafica.pozzo.passa', { chi: this.nome(ev.id), mossa: this.nomeAzione(ev.azione), bersagli: ev.bersagli.map(id => this.nome(id)).join(' > ') }));
    } else this.dico(() => this.t(ev.bersagli.length && D.azioniNemici[ev.azione].tipo !== 'prende' ? 'ui.azioneSu' : 'ui.azione',
      { chi: this.nome(ev.id), mossa: this.nomeAzione(ev.azione, ev.chi, ev.curato), bersagli: this.elenco(ev.bersagli) }));
    if (ev.curato) {
      if (ev.curati) this.dico(() => this.t('grafica.scontro.ruoli.cura', { chi: this.nome(ev.id), mossa: this.nomeAzione(ev.azione) }));
      return this.assalto(ev.id, ev.curati || [ev.curato], 'cura');
    }
    if (ev.segue) {                           // subito dietro al colpo di un compagno: un lampo dice da chi arriva
      const chi = this.attore(ev.id);
      this.dico(() => this.t('grafica.scontro.ruoli.segue', { chi: this.nome(ev.id), bersagli: this.elenco(ev.bersagli) }));
      this.stanza.regia.bagliore(chi.x, chi.petto.y, 30, [0xc0661c, 0xffb347, 0xffffff], { dura: 220, punte: 4 });
      Effetti.fai('prenota');
      await this.attore(ev.segue)?.rientra();   // chi ha colpito per primo gli lascia il posto
      return this.assalto(ev.id, ev.bersagli, ev.azione);
    }
    if (ev.sfidato) {
      this.dico(() => this.t('ui.siSfida', { chi: this.nome(ev.id), bersaglio: this.nome(ev.sfidato) }));
      await this.stanza.sfida(this.attore(ev.id), this.attore(ev.sfidato));
      return this.stanza.pausa(D.tempi.azione * 1.5);
    }
    if (D.azioniNemici[ev.azione].tipo === 'acclama') {
      await this.stanza.acclama(this.attore(ev.id));
      return this.stanza.pausa(D.tempi.azione);
    }
    const { tipo } = D.azioniNemici[ev.azione];
    if (tipo === 'provoca') {
      this.dico(() => this.t('grafica.scontro.ruoli.provoca', { chi: this.nome(ev.id) }));
      await this.assalto(ev.id, [ev.id], 'provocazione');
      return this.stanza.pausa(D.tempi.stato);
    }
    if (tipo === 'scuda') {                   // gli scudi arrivano con gli eventi che seguono, uno per ognuno
      this.dico(() => this.t('grafica.scontro.ruoli.scuda', { chi: this.nome(ev.id) }));
      await this.attore(ev.id).attacca();
      return this.stanza.pausa(D.tempi.stato);
    }
    if (tipo === 'mescola') return this.attore(ev.id).attacca();   // il resto lo dice l'evento delle carte
    if (tipo === 'evoca' || tipo === 'rianima') return this.stanza.evoca(this.attore(ev.id));
    if (D.azioniNemici[ev.azione].tipo === 'scalda') {   // il mantice soffia sugli altri nemici
      const altri = R.vivi(this.stato.nemici).filter(n => n.id !== ev.id).map(n => this.attore(n.id)).filter(a => a?.vivo);
      await this.attore(ev.id).attacca();
      for (const a of altri) { this.stanza.luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpo, 'rossa', 450); this.stanza.effetto('vampata', a.x, a.y - 26); }
      return this.stanza.pausa(D.tempi.azione);
    }
    if (D.azioniNemici[ev.azione].tipo === 'salda') {    // il vetro, o lo scudo, torna: dove, lo dicono gli eventi che seguono
      await this.attore(ev.id).attacca();
      return this.stanza.pausa(D.tempi.stato);
    }
    if (D.azioniNemici[ev.azione].tipo === 'ozia') {     // si fa i fatti suoi: se cura o regala un punto, lo dicono gli eventi che seguono
      const chi = this.attore(ev.id);
      Effetti.fai('posa');
      this.stanza.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpo, D.azioniNemici[ev.azione].regala ? 'calda' : 'verde', 450);
      return this.stanza.pausa(D.tempi.azione);
    }
    if (D.azioniNemici[ev.azione].tipo === 'posa') {     // si mette in posa sotto al riflettore
      const chi = this.attore(ev.id);
      Effetti.fai('inchino');
      this.stanza.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, 'calda', 600);
      this.stanza.effetto('fischio', chi.x, chi.petto.y);
      return this.stanza.pausa(D.tempi.azione * 1.5);
    }
    if (D.azioniNemici[ev.azione].tipo === 'scrive') return this.assalto(ev.id, ev.bersagli, ev.azione);   // chi ha scritto, e che cosa cambia, lo dicono gli eventi che seguono
    if (!ev.bersagli.length) {                // si carica: un lampo rosso e la stanza trema
      Effetti.fai('carica');
      const chi = this.attore(ev.id);
      this.stanza.luci.lampo(chi.x, chi.petto.y, ASPETTO.luci.colpoForte, 'rossa', 600);
      this.stanza.scossa(2);
      return this.stanza.pausa(D.tempi.azione * 1.5);
    }
    return this.assalto(ev.id, ev.bersagli, ev.azione, { ferma: !!ev.para && ev.bersagli.at(-1) === this.difeso });   // una parata riuscita ferma lì il colpo che attraversa
  }
  ev_risposta(ev) {
    this.dico(() => this.t('ui.risponde', { chi: this.nome(ev.id), mossa: this.t(`risposte.${ev.risposta}`), bersagli: this.elenco(ev.bersagli) }));
    return this.assalto(ev.id, ev.bersagli, ev.risposta);
  }
  ev_ulti(ev) {
    this.stanza.qte.lancia(ev.ulti);
    const { con } = D.ulti[ev.ulti], chi = ev.id ? [ev.id, con].filter(Boolean) : ['lui', 'lei'], mossa = this.nomeMossa(ev.ulti);   // di un compagno solo, di due, o di John e Jane
    const suUno = D.ulti[ev.ulti].bersaglio === 'nemico';
    this.dico(() => ev.id && suUno ? this.t('ui.azioneSu', { chi: this.nome(ev.id), mossa: this.nomeMossa(ev.ulti), bersagli: this.elenco(ev.bersagli) }) : suUno ? this.t('ui.ulti', { mossa: this.nomeMossa(ev.ulti), bersagli: this.elenco(ev.bersagli) })
      : con ? this.t('ui.ultiInDue', { uno: this.nome(ev.id), due: this.nome(con), mossa: this.nomeMossa(ev.ulti) }) : ev.id ? this.t('ui.azione', { chi: this.nome(ev.id), mossa: this.nomeMossa(ev.ulti) }) : this.t('ui.ultiInsieme', { mossa: this.nomeMossa(ev.ulti) }));
    this.colpo = { ...(suUno && { luce: 'ulti', forte: true }), ...ASPETTO.mosse[ev.ulti] };
    const k = R.comeUlti(this.stato, ev.ulti);   // con il gear: può dare altri colpi
    if (k.bersaglio !== 'coppia') this.mancano = k.colpi || ev.bersagli.length * (con && k.molt ? 2 : 1);
    return this.stanza.ulti(ev.ulti, chi.map(id => this.attore(id)), chi, ev.bersagli.map(b => this.attore(b)), mossa.toUpperCase(), this.colpo);
  }
  ev_danno(ev) {
    const b = this.attore(ev.id), c = ASPETTO.colori;
    this.vista.get(ev.id).trafitto = 0;       // quel colpo è arrivato
    if (ev.riflesso || ev.schegge) this.colpo = { luce: 'fredda' };
    if (ev.cerone) { this.colpo = { luce: 'rossa' }; this.stanza.effetto('cipria', b.x, b.y - 30); }
    if (ev.condanna) this.colpo = { luce: 'rossa', forte: true };
    if (ev.sangue) this.stanza.segni('maledizione', b);
    if (ev.frolla) { this.stanza.regia.sfregio(b.petto.x, b.petto.y, 40, 74, 9, C.sangue, { dura: 320 }); this.stanza.regia.pulviscolo(b.x, b.y, { colori: [0xffffff, 0xdcecf0], quanti: 9, alto: 60, giu: true }); }   // la ferita della Frollatura: il taglio si riapre, e ci cade il sale
    if (ev.ferita || ev.eco || ev.sangue) this.colpo = { luce: ev.eco ? 'fredda' : 'rossa' };
    if (ev.scotta) this.dico(() => this.t('grafica.pozzo.bruciato', { chi: this.nome(ev.id) }));
    if (ev.premio) this.colpo = { luce: 'calda', forte: true };
    if (ev.radici || ev.conto) { this.colpo = { luce: ev.radici ? 'verde' : 'rossa' }; this.dico(() => this.t(ev.radici ? 'grafica.regole.stringono' : 'grafica.regole.riscuote', { chi: this.chiRiscuote() })); }
    if (ev.fuoco || ev.scotta) { this.colpo = { luce: 'rossa' }; this.stanza.effetto('fiammella', b.x, b.y - 18); }
    this.stanza.impatto(b, { ...this.colpo, forte: this.colpo.forte || ev.critico, critico: ev.critico && !this.mancano,
      spinge: !(ev.radici || ev.conto || ev.fuoco || ev.scotta || ev.ferita || ev.sangue || ev.eco || ev.cerone) });
    if (ev.assorbito && !ev.valore) this.pannello.numero(b, this.t('ui.scudoPerso', ev), c.scudo);
    else this.pannello.numero(b, `−${this.cifra(ev.valore)}${ev.critico ? '!' : ''}`, ev.critico ? c.oro : ev.premio ? c.bene : ev.radici || ev.conto ? c.marchio : ev.sangue ? c.marchio : ev.vero ? c.intesa : ev.riflesso || ev.eco ? c.scudo : ev.fuoco || ev.scotta || ev.esplosione || ev.ferita || ev.cerone || ev.condanna ? c.marchio : c.testo, ev.critico || this.colpo.forte);
    if (ev.somma) this.pannello.totale.segna(ev.somma);
    this.pannello.disegna();
    if (this.mancano > 0) this.mancano--;
    return this.stanza.pausa(D.tempi.danno * this.fretta);
  }
  get fretta() { return this.mancano > 0 ? 0.35 : 1; }   // una ulti contro tutti arriva quasi nello stesso momento
  // Promessa da bambini: l'altro va in panchina, la guida ha addosso anche la sua forza, e dal suo turno dopo c'è una ulti nuova
  ev_panchina(ev) {
    const a = this.attore(ev.id);
    a.sparisci();
    a.sprite.setAlpha(1);                     // la scena l'ha fatto svanire
    this.turni = this.turni.filter(t => t.id !== ev.id);
    this.pannello.disegna();
  }
  async ev_rientra(ev) {
    const a = this.attore(ev.id);
    a.rialza();
    a.sprite.setPosition(a.casa.x - 60, a.casa.y);
    this.pannello.disegna();
    await a.vai(a.casa.x, a.casa.y, this.stanza.fermi.matches ? 1 : 320);
    this.stanza.regia.onda(a.casa.x, a.casa.y, 38, ASPETTO.regia.colori.oro, { dura: 420 });
    return this.sposta(ev, 'grafica.promessa.rientra');
  }
  ev_unione(ev) {
    const a = this.attore(ev.id), k = R.comeUlti(this.stato, 'promessa');
    this.stanza.promessa(a);
    this.pannello.numero(a, `+${Math.round(k.somma * 100)}%`, ASPETTO.colori.oro);
    this.dico(() => this.t('grafica.promessa.unione', { chi: this.nome(ev.id), altro: this.nome(ev.con), turni: k.unisce }));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_divisi(ev) {
    const a = this.attore(ev.id);
    this.dico(() => this.t('grafica.promessa.divisi', { chi: this.nome(ev.id) }));
    if (a.vivo) this.stanza.regia.onda(a.x, a.y, 38, ASPETTO.regia.colori.oro, { dura: 420 });
    this.pannello.disegna();
  }
  ev_cambiaUlti(ev) {
    this.ultiVista = ev.ulti;
    if (D.ulti[ev.ulti].torna) Effetti.fai('sblocca');
    this.pannello.disegna();
  }
  ev_cura(ev) {
    const b = this.attore(ev.id);
    if (!b.vivo) b.rialza();
    this.stanza.segni('cura', b);
    this.pannello.numero(b, '+' + this.cifra(ev.valore), ASPETTO.colori.bene);
    this.pannello.disegna();
    if (this.mancano > 0) this.mancano--;
    return this.stanza.pausa(D.tempi.stato);
  }
  // La Prefica. Chi si rialza grazie a lei lo fa da non morto: freddo, e con meno vita massima
  ev_nonMorto(ev) {
    const b = this.attore(ev.id);
    b.gelido(true);
    this.stanza.regia.onda(b.x, b.y, 38, ASPETTO.nonMorto.onda, { dura: 560 });
    this.dico(() => this.t('ui.nonMorto', { chi: this.nome(ev.id), tolta: ev.tolta }));
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  // Una sua cura toglie un po' di vita massima: capita di continuo, quindi un numero spento sotto a quello della cura e nessuna attesa
  ev_pallore(ev) {
    this.pannello.numero(this.attore(ev.id), this.t('grafica.scontro.tolta', { tolta: ev.tolta }), ASPETTO.colori.tenue, false, 24);
    this.pannello.disegna();
  }
  ev_tornaVivo(ev) { this.attore(ev.id).gelido(false); this.pannello.disegna(); }
  ev_scudo(ev) {
    const b = this.attore(ev.id);
    this.stanza.segni('scudo', b);
    this.pannello.numero(b, this.t('ui.scudoPreso', { scudo: ev.valore }), ASPETTO.colori.scudo);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * 2);
  }
  ev_vetroRotto(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t(ev.cambi.lastre ? 'ui.siRompe' : 'ui.siEspone', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci[ev.cambi.lastre ? 'colpo' : 'colpoForte'], 'fredda', 420);
    this.stanza.effetto('frantumi', b.x, b.petto.y);
    if (!ev.cambi.lastre) this.stanza.scossa(4);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  // Gli scudi di luce: reggono, si rompono, tornano su. Se reggono a un colpo forte, la luce brucia tutto il party
  ev_scudoRegge(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.reggeScudo', { chi: this.nome(ev.id) }));
    this.stanza.effetto('scudoSu', b.x, b.petto.y);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * 1.5);
  }
  ev_scudoRotto(ev) {
    const b = this.attore(ev.id);
    if (ev.dono) {                            // era in prestito: si rompe e basta, non lascia nessuno scoperto
      const p = b.petto, G = this.stanza.regia;
      this.dico(() => this.t('grafica.scontro.ruoli.donoRotto', { chi: this.nome(ev.id) }));
      G.onda(p.x, p.y, b.a.fianco + 18, [0xffffff, 0x7fc4ff], { schiaccia: 1, dura: 260, spesso: 5 });
      G.sprizza(p.x, p.y, { quanti: 14, colori: C.ghiaccio, forza: 190, apertura: 360, dura: 520, misura: 4, suolo: b.y + 2 });
      this.pannello.disegna();
      return this.stanza.pausa(D.tempi.stato);
    }
    this.dico(() => this.t('ui.rompeScudo', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'calda', 500);
    this.stanza.effetto('scudoRotto', b.x, b.petto.y);
    this.stanza.scossa(6);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_scudoRialzato(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t(ev.dono ? 'grafica.scontro.ruoli.dono' : 'ui.rialzaScudo', { chi: this.nome(ev.id) }));
    if (ev.dono) {
      this.stanza.regia.colonna(b.x, b.casa.y + 2, 38, C.ghiaccio, { dura: 380 });
      this.stanza.regia.onda(b.x, b.y, 46, [0xffffff, 0x7fc4ff], { dura: 340, spesso: 5 });
      this.pannello.numero(b, '+' + this.breve(ev.cambi.scudo), ASPETTO.colori.scudo);   // corto: spesso ne arrivano tanti insieme
      this.pannello.disegna();
      return this.stanza.pausa(D.tempi.stato);
    }
    this.stanza.effetto('scudoSu', b.x, b.petto.y);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  }
  // L'Impresario restituisce una parte del colpo: un taglio rosso da lui a chi lo ha dato
  async ev_restituito(ev) {
    const n = this.attore(ev.id);
    this.dico(() => this.t('ui.restituito', { chi: this.nome(ev.id) }));
    await this.stanza.rientrano();
    this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.colpoForte, 'rossa', 500);
    this.stanza.effetto('fischio', n.x, n.petto.y);
    await this.stanza.pausa(D.tempi.stato);
    for (const id of ev.chi) { const b = this.attore(id); this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'rossa', 500); fendi(this.stanza.regia, b, C.rosso, { r: 34, spesso: 12 }); }
    this.stanza.scossa(5);
  }
  ev_carte(ev) {
    const n = this.attore(ev.id);
    this.nascosti = ev.nascosti;
    this.dico(() => this.t('ui.carte', { chi: this.nome(ev.id), nomi: this.elenco(ev.nascosti), turni: ev.turni }));
    this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.ulti, 'rossa', 900);
    this.stanza.effetto('fischio', n.x, n.petto.y);
    return this.stanza.pausa(D.tempi.azione * 2.5);
  }
  ev_carteFinite() { this.nascosti = []; this.dico(() => this.t('ui.carteFinite')); return this.stanza.pausa(D.tempi.azione * 1.5); }
  ev_riverbero(ev) {
    this.dico(() => this.t('ui.tornaLuce', { chi: this.elenco(ev.bersagli) }));
    for (const id of ev.bersagli) { const b = this.attore(id); this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'calda', 500); this.stanza.effetto('scudoRotto', b.x, b.petto.y); }
    this.stanza.scossa(5);
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_rinasce(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.rinasce', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'calda', 700);
    this.stanza.effetto('scudoSu', b.x, b.petto.y);
    this.stanza.segni('cura', b);
    this.pannello.numero(b, '+' + this.cifra(ev.valore), ASPETTO.colori.bene, true);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 2.5);
  }
  // Un'altra barra di vita: subito, oppure dopo essersi fatti sostituire dal guardiano
  ev_nuovaBarra(ev) { this.riparte(ev, 'ui.nuovaBarra'); return this.stanza.pausa(D.tempi.azione * 2); }
  riparte(ev, testo) {
    const b = this.attore(ev.id), u = this.vista.get(ev.id);
    this.dico(() => this.t(testo, { chi: this.nome(ev.id) }));
    if (aspettoDi(u.tipo).pietra || aspettoDi(u.tipo).barre) b.diventa(inScena(u));
    if (furioso(u)) b.infuriato();
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'rossa', 900);
    this.stanza.effetto('onda', b.x, b.y);
    this.stanza.scossa(8);
    this.pannello.disegna();
  }
  async ev_siSiede(ev) {
    const u = this.vista.get(ev.id), b = this.attore(ev.id);
    this.dico(() => this.t('ui.siSiede', { chi: this.nome(ev.id) }));
    const { x, y } = this.stanza.mettiTrono(u.tipo);
    this.stanza.luci.lampo(x, y - 40, ASPETTO.luci.ulti, 'calda', 800);
    this.stanza.effetto('onda', x, y);
    this.stanza.scossa(4);
    await this.stanza.pausa(D.tempi.azione);
    await b.vai(x - 20, y + 1, 420);
    this.stanza.siedi(u);
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  async ev_siRialza(ev) {
    this.stanza.alza(this.vista.get(ev.id));
    await this.stanza.pausa(D.tempi.stato);
    await this.attore(ev.id).rientra();
    this.riparte(ev, 'ui.siRialza');
    return this.stanza.pausa(D.tempi.azione * 2.5);
  }
  ev_rimbalzo(ev) {
    this.dico(() => this.t('ui.tornano', { chi: this.elenco(ev.bersagli) }));
    for (const id of ev.bersagli) { const b = this.attore(id); this.stanza.effetto('frantumi', b.x, b.petto.y); }
    return this.stanza.pausa(D.tempi.azione);
  }
  // Malocchio: l'aiuto della Sacerdotessa arriva a tutti
  ev_perTutti(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.perTutti', { mossa: this.nomeMossa(ev.skill) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'calda', 600);
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_maledetto(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.maledice', { chi: this.nome(ev.id), difesa: R.valoriTratto('pattoSangue').difesa, turni: ev.cambi.maledetto }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, 'incanto', 450);
    this.stanza.segni('maledizione', b);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_vetroSaldato(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.siSalda', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpo, 'calda', 450);
    this.stanza.segni('scudo', b);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_furia(ev) { this.furia = ev.molt; this.round = R.round(this.stato); this.stanza.scossa(5); this.dico(() => this.t('ui.furia', { ...ev, regione: this.nomeRegione() })); return this.stanza.pausa(D.tempi.azione * 4); }
  ev_crollo(ev) { this.stanza.scossa(9); this.dico(() => this.t('ui.crollo', { ...ev, regione: this.nomeRegione() })); return this.stanza.pausa(D.tempi.azione * 4); }
  // Punto di rottura: il nemico si incrina tutto e resta esposto
  ev_infranto(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.infranto', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'fredda', 600);
    this.stanza.effetto('incrocio', b.x, b.petto.y);
    for (const [dx, dy] of [[0, 0], [-12, -10], [12, 8]]) this.stanza.effetto('frantumi', b.x + dx, b.petto.y + dy);
    this.stanza.scossa(6);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_bigBang(ev) {
    this.dico(() => this.t('ui.bigBang'));
    this.colpo = { luce: 'calda', forte: true };
    return this.stanza.bigBang(ev.bersagli.map(id => this.attore(id)));
  }
  // Chi cura i suoi con ciò che toglie: la cura vera è l'evento che segue
  ev_succhia(ev) {
    this.dico(() => this.t('grafica.scontro.ruoli.succhia', { chi: this.nome(ev.id), altro: this.nome(ev.curato) }));
    return this.stanza.succhia(this.attore(ev.id), this.attore(ev.curato));
  }
  // I Ceppi: chi li ha messi si prende una parte dei colpi degli altri. Capita a ogni colpo: due anelli, il nome sotto al numero e nessuna attesa in più
  ev_ceppi(ev) {
    const a = this.attore(ev.id);
    this.dico(() => this.t('grafica.scontro.nuovi.ceppi', { chi: this.nome(ev.id), altri: this.elenco(ev.da) }));
    for (const id of [...ev.da, ev.id]) { const b = this.attore(id); this.stanza.regia.onda(b.x, b.y, 28, [0xc8d0e0, 0x3c4054], { dura: 360 }); }
    this.pannello.numero(a, this.nomeMossa('ceppi'), ASPETTO.colori.scudo, false, 24);
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  // Chi colpisce un nemico inciso si cura: le cure vere sono gli eventi che seguono
  ev_incisione(ev) {
    this.dico(() => this.t('grafica.scontro.nuovi.incisione', { chi: this.elenco(ev.chi) }));
    for (const id of ev.chi) { const b = this.attore(id); this.stanza.regia.onda(b.x, b.y, 24, [0xe87078, 0x8e2c34], { dura: 360 }); }
  }
  // Linda porta via gli effetti negativi, e l'Ammollo ne ferma uno prima che arrivi
  ev_lavato(ev) { return this.sciacqua(ev, 'lavato'); }
  ev_respinto(ev) { return this.sciacqua(ev, 'respinto'); }
  sciacqua(ev, come) {
    const b = this.attore(ev.id);
    this.dico(() => this.t(`grafica.scontro.nuovi.${come}`, { chi: this.nome(ev.id) }));
    this.stanza.regia.onda(b.x, b.y, 34, C.acqua, { dura: 420 });
    bolle(this.stanza.regia, b.x, b.y - 6, { quante: come === 'lavato' ? 9 : 5 });
    this.pannello.numero(b, this.t(`grafica.scontro.nuovi.${come}Breve`), ASPETTO.colori.scudo, false, 24);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  // Il Lievito di Cesira è cresciuto: gli scudi a tutti arrivano subito dopo, da soli
  ev_lievito(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('grafica.scontro.nuovi.lievito', { chi: this.nome(ev.id) }));
    this.stanza.regia.onda(b.x, b.y, 60, [0xfff0c8, 0xe0a04a], { dura: 480 });
    lievita(this.stanza.regia, b);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  ev_arpionato(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('grafica.scontro.nuovi.arpionato', { chi: this.nome(ev.id) }));
    this.stanza.regia.onda(b.x, b.y, 34, [0xd8c088, 0x7a5a34], { dura: 420 });
    this.pannello.numero(b, this.t('grafica.scontro.nuovi.arpionatoBreve'), ASPETTO.colori.scudo, false, 24);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  // La Risonanza sale senza una reazione
  ev_risonanza(ev) {
    const a = this.attore(ev.id);
    this.risonanza = ev.risonanza;
    this.stanza.regia.onda(a.x, a.y, 34, [0xffffff, ASPETTO.colori.essenza], { dura: 360 });
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  ev_esplosione(ev) {
    const b = this.attore(ev.id);
    if (D.nemici[this.vista.get(ev.id).tipo]?.scoppia) {   // abbattuta prima: la botta la prendono i suoi
      this.dico(() => this.t('grafica.scontro.ruoli.esplode', { chi: this.nome(ev.id) }));
      this.stanza.scoppia(b);
      return this.stanza.pausa(D.tempi.azione * 1.4);
    }
    this.dico(() => this.t('ui.esplode', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'calda', 500);
    this.stanza.effetto('onda', b.x, b.y);
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_fase2(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.fase2', { chi: this.nome(ev.id) }));
    b.infuriato();
    this.arreda();
    b.colpito();
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.ulti, 'rossa', 900);
    this.stanza.effetto('onda', b.x, b.y);
    this.stanza.scossa(8);
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  ev_parata(ev) {
    this.difeso = ev.chi;
    if (ev.mano) {                            // nessuno lo copre: si difende chi sta per essere colpito
      this.dico(() => this.t('grafica.casa.difenditi', { chi: this.nome(ev.contro), bersagli: this.elenco(ev.mano) }));
      return this.stanza.pausa(D.tempi.azione);
    }
    this.dico(() => this.t(ev.chi === ev.id ? 'grafica.parata.punta' : 'ui.siPara', { chi: this.nome(ev.contro), altro: this.nome(ev.chi) }));
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_esitoParata(ev) {
    const e = this.attore(ev.id), n = this.attore(ev.contro);
    this.dico(() => this.t(ev.riparo ? `ui.${ev.esito}Tutti` : { perfetta: 'ui.perfetta', blocco: 'ui.bloccoParata', fallita: 'ui.fallita' }[ev.esito], { chi: this.nome(ev.id) }));
    if (ev.esito === 'fallita') return this.stanza.pausa(D.tempi.stato);
    this.stanza.luci.lampo(e.x + 12, e.petto.y, ASPETTO.luci[ev.esito === 'perfetta' ? 'colpoForte' : 'colpo'], 'fredda', 420);
    this.stanza.effetto(ev.esito === 'perfetta' ? 'scintille' : 'scudo', ev.esito === 'perfetta' ? e.x + 18 : e.x, ev.esito === 'perfetta' ? e.petto.y : e.y - 26);
    if (ev.esito === 'perfetta') this.stanza.effetto('incrocio', n.x, n.petto.y);
    this.colpo = { luce: 'fredda', forte: ev.esito === 'perfetta' };
    return this.stanza.pausa(D.tempi.stato);
  }
  // Chi era in posa risponde: scatta verso chi l'ha colpito e lì si ferma, finché non si sa com'è andata la barra
  async ev_contro(ev) {
    this.dico(() => this.t('ui.contro', { chi: this.elenco(ev.da), altro: this.elenco(ev.chi) }));
    const difeso = this.attore(ev.chi[0]);
    await this.stanza.rientrano();
    await Promise.all(ev.da.map((id, i) => {
      const n = this.attore(id);
      this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.colpoForte, 'rossa', 500);
      this.stanza.effetto('fischio', n.x, n.petto.y);
      return n.vai(difeso.x + difeso.a.fianco + n.a.fianco + 14 + i * 26, difeso.y + 1 + i * 6, 260);
    }));
    return this.stanza.pausa(D.tempi.stato);
  }
  async ev_esitoContro(ev) {
    this.dico(() => this.t({ perfetta: 'ui.controPerfetta', blocco: 'ui.controBlocco', fallita: 'ui.controFallita' }[ev.esito]));
    this.colpo = { ...ASPETTO.mosse.contro, forte: ev.esito === 'fallita' };
    await Promise.all(ev.da.map(id => this.attore(id).attacca()));
    Effetti.fai('fendente');
    for (const id of ev.da) fendi(this.stanza.regia, this.attore(id), C.rosso, { r: 40, spesso: 16 });
    for (const id of ev.esito === 'fallita' ? [] : ev.chi) {
      const e = this.attore(id), perfetta = ev.esito === 'perfetta';
      this.stanza.luci.lampo(e.x + 12, e.petto.y, ASPETTO.luci[perfetta ? 'colpoForte' : 'colpo'], 'fredda', 420);
      this.stanza.effetto(perfetta ? 'scintille' : 'scudo', perfetta ? e.x + 18 : e.x, perfetta ? e.petto.y : e.y - 26);
    }
    if (ev.esito === 'fallita') this.stanza.scossa(6);
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_rabbia(ev) {
    const b = this.attore(ev.id);
    this.dico(() => this.t('ui.rabbia', { chi: this.nome(ev.id) }));
    this.stanza.luci.lampo(b.x, b.petto.y, ASPETTO.luci.colpoForte, 'rossa', 600);
    this.stanza.effetto('vampata', b.x, b.y - 26);
    this.stanza.regia.onda(b.x, b.y, 130, C.rosso.slice(1), { dura: 520, spesso: 10 });
    this.stanza.regia.bagliore(b.x, b.petto.y, 70, C.rosso, { dura: 420, punte: 8 });
    this.stanza.scossa(4);
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_evocato(ev) {
    this.vista.set(ev.id, { ...ev.unita });
    const caduto = ev.rialza && this.attore(ev.rialza)?.posto, a = caduto ? this.stanza.entra(ev.unita, caduto.gruppo, caduto.indice) : this.stanza.entra(ev.unita, this.gruppoDi(ev.unita));   // chi torna in piedi si rialza dov'era caduto
    if (ev.rialza) {
      this.dico(() => this.t('grafica.scontro.ruoli.torna', { chi: this.nome(ev.id) }));
      this.stanza.regia.colonna(a.x, a.casa.y + 2, 42, C.verde, { dura: 620 });
    }
    if (ev.assunto && !this.arrivaMaceria?.()) { this.chiamaCapo(); this.dico(() => this.tCottimo('eventi.assunto', { chi: this.nome(this.capoCottimo().id) })); }
    a.sorgi();
    this.stanza.regia.crepe(a.x, a.y + 2, 46, { quante: 6, dura: 700, colori: [0x14111c, 0x7c839c] });
    this.stanza.regia.pulviscolo(a.x, a.y, { colori: C.viola, quanti: 12, alto: 56, dura: 760 });
    this.stanza.luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpo, this.stanza.tintaEvoca, 500);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 1.4);
  }
  ev_morte(ev) {
    this.stanza.cade(this.attore(ev.id));
    if (this.vista.get(ev.id).lato === 'eroi') { this.ultimoCaduto = ev.id; this.dico(() => this.t('ui.cade', { chi: this.nome(ev.id) })); }
    if (ev.licenziato && !this.cadeMaceria?.()) this.dico(() => this.tCottimo('eventi.licenziato'));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.morte * 1.6);
  }
  // --- Il Pozzo
  async ev_desiderio(ev) {
    const { paga, gratis, squadra } = ev, prima = this.pozzo, { debiti, pagati } = prima;
    this.pozzo = { ...prima, usata: true, debiti: { ...debiti, ...(paga && !gratis && { [paga]: debiti[paga] + 1 }) }, pagati: pagati + (!paga && !gratis ? 1 : 0) };
    this.pagava = this.pesoDebiti(pagati, squadra);
    this.dico(() => gratis ? this.t('grafica.pozzo.cadeGratis') : paga ? this.t('grafica.pozzo.cade', { squadra: this.schermate.nomeSquadra(paga) }) : this.t('grafica.pozzo.cadeSubito'));
    await this.stanza.moneta();
    return this.stanza.pausa(D.tempi.azione);
  }
  // Il conto che arriva subito: uno per nemico, ma si dice una volta
  ev_debito(ev) {
    const n = this.attore(ev.id), percento = this.pesoDebiti(this.pozzo.pagati);
    this.dico(() => this.t('grafica.pozzo.conto', { percento }));
    this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.colpoForte, 'rossa', 500);
    this.pannello.numero(n, `+${percento - this.pagava}%`, ASPETTO.colori.male);
    return this.stanza.pausa(D.tempi.stato * 2);
  }
  // Rallentati e scottati. Una cura toglie tutto
  ev_debuff(ev) {
    const b = this.attore(ev.id), c = ASPETTO.colori, stati = [['lento', c.scudo], ['scotta', c.marchio]].filter(([k]) => ev[k]), nome = k => this.t('grafica.pozzo.preso' + k[0].toUpperCase() + k.slice(1));
    this.dico(() => ev.via ? this.t('grafica.pozzo.via', { chi: this.nome(ev.id) }) : ev.link ? this.t('grafica.presi.brucia', { chi: this.nome(ev.id), turni: ev.cambi.scotta }) : this.t('grafica.pozzo.turni', { chi: this.nome(ev.id), stato: stati.map(([k]) => nome(k).toLowerCase()).join(', '), turni: Math.max(...stati.map(([k]) => ev.cambi[k])) }));
    if (!ev.via) {
      if (ev.scotta) this.stanza.effetto('fiammella', b.x, b.y - 18);
      if (ev.lento) this.stanza.regia.onda(b.x, b.y, 34, C.acqua, { dura: 480 });
      this.pannello.numero(b, nome(stati[0][0]), stati[0][1], false, 24);   // sotto al numero del colpo, che sta ancora salendo
    }
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato * (ev.via || ev.link ? 1 : 2));
  }
  // Immunità, link, e chi viene preso da un boss
  ev_immune(ev) {
    this.pannello.numero(this.attore(ev.id), this.t('ui.immune'), ASPETTO.colori.scudo);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.danno * this.fretta);
  }
  // Chi si è rialzato prima del guardiano: la prima mossa che lo colpisce non gli fa niente
  ev_intoccato(ev) {
    const a = this.attore(ev.id);
    this.stanza.regia.onda(a.x, a.y, 34, [ASPETTO.colori.scudo, 0x3a6ea5], { dura: 420 });
    return this.ev_immune(ev);
  }
  ev_link(ev) {
    this.dico(() => this.t('grafica.presi.link', { chi: this.nome(ev.id) }));
    for (const id of ev.bersagli) { const a = this.attore(id); this.stanza.regia.onda(a.x, a.y, 30, [0xe0902a, 0x8a4a1a], { dura: 420 }); }
    return this.stanza.pausa(D.tempi.stato);
  }
  // Passa dall'altra parte: dal suo posto in fila cammina fino a quello tra i nemici
  async ev_preso(ev) {
    const b = this.attore(ev.id), { x, y, petto } = b;
    this.dico(() => this.t('grafica.presi.preso', { chi: this.nome(ev.id), da: this.nome(ev.da) }));
    this.stanza.luci.lampo(x, petto.y, ASPETTO.luci.colpoForte, 'rossa', 600);
    this.stanza.regia.onda(x, y, 38, [0x9a7ae8, 0x4a3a7a], { dura: 560 });
    await this.stanza.pausa(D.tempi.azione);
    b.sparisci();
    this.vista.set(ev.unita.id, { ...ev.unita });
    const a = this.stanza.entra(ev.unita, this.gruppoDi(ev.unita));
    a.sprite.setPosition(x, y);
    a.proteggi(true);
    this.pannello.disegna();
    await a.vai(a.casa.x, a.casa.y, this.stanza.fermi.matches ? 1 : 620);
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.stato);
  }
  async ev_liberato(ev) {
    const a = this.attore(ev.id), di = this.stanza.presoDi(ev.id), { x, y } = di || a;
    di?.sparisci();
    a.rialza();
    a.sprite.setPosition(x, y);
    this.stanza.regia.onda(x, y, 38, [0x9a7ae8, 0x4a3a7a], { dura: 420 });
    this.pannello.disegna();
    await a.vai(a.casa.x, a.casa.y, this.stanza.fermi.matches ? 1 : 620);
    this.stanza.segni('cura', a);
    return this.sposta(ev, 'grafica.presi.libero');
  }
  ev_stato() { this.scaldano(); this.pannello.disegna(); return this.stanza.pausa(D.tempi.stato * this.fretta); }
  // Il morale cambia per tutti insieme: si dice una volta sola. Quando cala di un turno si aggiorna solo l'icona
  ev_sconforto(ev) {
    if (!ev.ultimo) return;
    const turni = Stati.turni(ev.cambi.sconforto), lungo = turni > D.generali.morale.massimo;   // oltre il massimo ci arriva solo per i non morti in piedi: si dice quanto
    this.dico(() => this.t(turni ? 'ui.sconforto' : 'ui.ripresa', { percento: Math.round(D.generali.morale.danno * 100) }) + (lungo ? ' ' + this.t('grafica.scontro.moraleLungo', { turni }) : ''));
    this.pannello.disegna();
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  ev_rialzato(ev) { return this.sposta(ev, this.vista.get(ev.id).nonMorto ? '' : 'ui.rialzato'); }   // un non morto può rialzarsi ancora: resta il messaggio di prima, che dice quanto gli è costato
  ev_ritardo(ev) { return this.sposta(ev, 'ui.ritardato'); }
  ev_anticipo(ev) { return this.sposta(ev, 'ui.anticipato'); }
  // Un turno anticipato dal party se lo prende chi dirige lo spettacolo
  async ev_turnoRubato(ev) {
    const n = this.attore(ev.id);
    this.stanza.luci.lampo(n.x, n.petto.y, ASPETTO.luci.colpoForte, 'rossa', 700);
    this.stanza.effetto('fischio', n.x, n.petto.y);
    await this.sposta(ev, 'ui.turnoRubato');
    return this.stanza.pausa(D.tempi.azione);
  }
  // Il ritratto scorre lungo la barra fino al posto nuovo
  async sposta(ev, testo) {
    const prima = this.turni, id = R.inBarra(this.stato, ev.id), turni = this.nellaBarra(ev.turni);   // chi divide il turno sposta la voce della guida
    this.turni = turni;
    this.pannello.preparaTurni(prima, { ...ev, id, turni });
    if (testo) this.dico(() => this.t(testo, { chi: this.nome(ev.id) }));
    await this.pannello.scorriTurni();
    return this.stanza.pausa(D.tempi.stato);
  }
  ev_punti(ev) { this.punti = ev.punti; this.pannello.disegna(); }
  ev_energia(ev) { this.energia = ev.energia; this.pannello.disegna(); }
  ev_energiaPropria() { this.pannello.disegna(); }
  ev_intesa(ev) { this.intesa = ev.intesa; this.pannello.disegna(); }
  ev_livello(ev) { Effetti.fai('livello'); this.dico(() => this.testoSaliti(ev.saliti)); this.pannello.disegna(); return this.stanza.pausa(D.tempi.azione * 3); }
  ev_favore(ev) {
    this.favore = ev.favore;
    this.dico(() => this.t(ev.su ? 'ui.favoreSu' : 'ui.favoreGiu', { favore: segno(ev.favore) }));
    return this.stanza.pausa(D.tempi.azione);
  }
  ev_ovazione(ev) {
    this.favore = ev.favore;
    this.dico(() => this.t('ui.ovazione', ev));
    this.stanza.petali();
    this.stanza.scossa(3);
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  // --- Leggi del Tribunale
  ev_legge(ev) {
    this.leggi = { ...this.leggi, attive: ev.attive, prossime: ev.prossime };
    this.dico(() => this.t('ui.legge', { leggi: this.nomiLeggi(ev.attive) }));
    return this.stanza.pausa(D.tempi.azione * 1.5);
  }
  ev_annuncioLegge(ev) { this.leggi = { ...this.leggi, attive: ev.attive, prossime: ev.prossime }; this.pannello.disegna(); }
  // Il becchino ha scritto un nome: la pagina gli vola accanto, e sotto ai piedi si apre la fossa
  async ev_scritto(ev) {
    const n = this.attore(ev.id), { regia, luci } = this.stanza, { terra, carta } = ASPETTO.regia.colori, ms = 300, da = { x: n.x + n.verso * 62, y: n.y - 62 };   // dove il registro è rimasto aperto
    this.dico(() => this.t('grafica.registro.scritto', { chi: this.nome(ev.id), eroi: this.elenco(ev.chi) }));
    for (const id of ev.chi) {
      const b = this.attore(id), x = b.casa.x - b.verso * (b.a.fianco + 5), y = b.casa.y - 6;
      regia.metti('davanti', ms, (g, k) => { const X = Math.round(tra(da.x, x, k)), Y = Math.round(tra(da.y, y, k) - Math.sin(k * Math.PI) * 40), l = Math.max(2, Math.round(Math.abs(Math.cos(k * 9)) * 12)); g.fillStyle(0x14111c); g.fillRect(X - l / 2 - 1, Y - 9, l + 2, 18); g.fillStyle(carta[2]); g.fillRect(X - l / 2, Y - 8, l, 16); g.fillStyle(0xc83a34); g.fillRect(X - l / 2 + 1, Y - 2, Math.max(0, l - 2), 3); });
    }
    await this.stanza.pausa(ms);
    this.pannello.disegna();
    for (const id of ev.chi) {
      const { x, y } = this.attore(id).casa;
      luci.lampo(x, this.attore(id).petto.y, ASPETTO.luci.colpoForte, 'rossa', 500);
      regia.sprizza(x, y, { quanti: 14, colori: terra, forza: 190, peso: 460, verso: -90, apertura: 120, dura: 520, misura: 4, suolo: y + 6, sparsi: 16 });
      regia.polvere(x, y + 2, 30, ASPETTO.regia.colori.polvere, { misura: 0.7, dura: 380, quanti: 6 });
    }
    this.stanza.scossa(3);
    return this.stanza.pausa(D.tempi.azione * 1.5);
  }
  // Chi era nel registro ha mosso. giusto: si è fatto sentire, e la pagina si strappa; altrimenti la fossa scende ancora, e solo dopo il nome se ne va
  async ev_cancellato(ev) {
    const b = this.attore(ev.chi), { regia, luci } = this.stanza, { terra, carta } = ASPETTO.regia.colori, { x, y } = b.casa, px = x - b.verso * (b.a.fianco + 5);
    this.dico(() => this.t('grafica.registro.' + (ev.giusto ? 'cancellato' : 'affonda'), { chi: this.nome(ev.chi) }));
    Effetti.fai(ev.giusto ? 'strappo' : 'affonda');
    if (ev.giusto) {
      regia.taglio(px - 14, y + 8, px + 14, y - 18, 6, [0xffd45a, 0xffffff], { dura: 260 });
      regia.sprizza(px, y - 6, { quanti: 12, colori: [carta[2], carta[1]], forza: 170, peso: 240, verso: -90, apertura: 120, dura: 620, misura: 4, suolo: y + 6 });
      luci.lampo(x, b.petto.y, ASPETTO.luci.colpo, 'calda', 420);
      this.pannello.disegna();
      return this.stanza.pausa(D.tempi.azione);
    }
    if (b.vivo) b.scritto(true, this.vista.get(ev.id)?.errori);
    luci.lampo(x, b.petto.y, ASPETTO.luci.colpoForte, 'rossa', 500);
    regia.onda(x, y, 52, [terra[1], terra[0]], { dura: 420 });
    regia.sprizza(x, y, { quanti: 16, colori: terra, forza: 200, peso: 460, verso: -90, apertura: 130, dura: 560, misura: 4, suolo: y + 6, sparsi: 20 });
    this.stanza.scossa(4);
    await this.stanza.pausa(D.tempi.azione * 1.5);
    this.pannello.disegna();
  }
  ev_condanna(ev) {
    this.leggi = { ...this.leggi, serie: 0 };
    this.dico(() => this.t('ui.condanna', { chi: this.elenco(ev.chi), leggi: this.nomiLeggi(ev.leggi) }));
    for (const id of ev.chi) { const a = this.attore(id); this.stanza.effetto('sigillo', a.x, a.petto.y); this.stanza.luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpoForte, 'rossa', 700); }
    this.stanza.scossa(4);
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  ev_appello() { this.dico(() => this.t('ui.appello')); return this.stanza.pausa(D.tempi.azione * 2); }
  ev_assoluzione(ev) {
    this.leggi = { ...this.leggi, serie: 0 };
    this.dico(() => this.t('ui.assoluzione', { percento: R.valoriLeggi(this.stato).percentoAssolto }));
    for (const id of ev.chi) { const a = this.attore(id); if (a.vivo) this.stanza.luci.lampo(a.x, a.petto.y, ASPETTO.luci.colpoForte, 'calda', 700); }
    return this.stanza.pausa(D.tempi.azione * 2);
  }
  // Il nome della reazione: nel messaggio, e su chi la subisce (o su chi cura, per la Fioritura) sotto al numero del colpo. I danni arrivano subito dopo, da soli
  ev_reazione(ev) {
    this.risonanza = ev.risonanza;
    const reazione = this.t(`gilda.reazioni.${ev.reazione}.nome`), { molt } = R.risonanzaDi(this.stato), a = this.attore(ev.bersagli[0] ?? ev.id);
    this.dico(() => this.t('grafica.scontro.risonanza.' + (ev.doppia ? 'doppia' : 'scatta'), { chi: this.nome(ev.id), reazione, molt }));
    this.pannello.numero(a, ev.doppia ? `${reazione} x${molt}` : reazione, ASPETTO.colori[ev.doppia ? 'oro' : 'essenza'], false, 24);
    return this.stanza.pausa(D.tempi.stato * this.fretta);
  }
  ev_combo(ev) {
    this.intesa = ev.intesa;
    const percento = Math.round(ev.intesa * D.generali.intesaDanno * 100);
    this.dico(() => this.t('ui.combo', { livello: ev.intesa, percento }));
    return this.stanza.pausa(D.tempi.azione);
  }
}
Partita.prototype.villaggio = 'borgo';        // finché non lo dice il salvataggio
