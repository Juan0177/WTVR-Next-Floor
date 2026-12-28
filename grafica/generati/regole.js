// File generato da prototipo/index.html: non modificarlo a mano. Si rifà con: node grafica/strumenti/genera.js
/* ID client OAuth di Google, per l'autosave su Drive. È pubblico, non è una password.
   Finché è vuoto il gioco non mostra nulla di Drive e non contatta Google. */
const GOOGLE_ID_CLIENT = '799569989546-po338cprpd7bfbbmo4qp0e6ufbi4jr2f.apps.googleusercontent.com';

/* =====================================================================
   1. DATI: i numeri da ritoccare sono tutti qui
   ===================================================================== */
const DATI = {

  generali: {
    puntiIniziali: 2,          // punti abilità all'inizio di ogni scontro
    puntiMassimi: 3,
    puntiMassimiInTre: 4,      // con un healer nel party
    energiaMassima: 100,       // l'energia serve per la ulti, è condivisa e resta tra un piano e l'altro
    energiaBase: 10,           // guadagno per ogni attacco base di John e Jane: chi si unisce dopo non carica la ulti
    energiaSkill: 15,          // guadagno per ogni skill di John e Jane
    energiaColpoSubito: 5,     // guadagno per ogni colpo subito da John o da Jane
    // Intesa: +1 ogni volta che uno sfrutta ciò che ha preparato l'altro (combo). Riparte da 0 a ogni scontro
    intesaMassima: 5,
    intesaDanno: 0.06,         // danno in più di John e Jane per ogni livello
    intesaUlti: 0.15,          // danno in più della ulti per ogni livello, al posto di intesaDanno. La ulti la azzera
    energiaCombo: 5,           // energia in più a ogni combo
    moltSbilanciato: 1.5,      // colpo di Jane su un nemico sbilanciato da John
    fuocoDanno: 10,            // danno a inizio turno di chi è in fiamme
    fuocoDurata: 2,            // in turni del nemico
    critProbabilita: 0.10,     // solo John e Jane fanno critici: il danno previsto dei nemici è esatto
    critMoltiplicatore: 1.5,
    recuperoTraPiani: 0.25,    // parte della vita massima recuperata dopo ogni scontro
    ritornoCaduti: 0.25,       // vita con cui torna chi era caduto
    buffOfferti: 3,
    curaRiposo: 0.6,           // parte della vita massima recuperata scegliendo la cura al piano di riposo
    azioniInBarra: 6,
    durataRound: 100,          // chi ha velocità 100 agisce una volta per round
    // Furia: solo con un healer nel party, perché le cure non rendano immortali. Da "round" il danno dei nemici
    // cresce a ogni round (x2, x3...); passato il round "fine" cadono tutti
    furia: { round: 15, crescita: 1, fine: 20 },
  },

  // Il danno di ogni colpo è: attacco x molt.
  // ruolo 'protagonista': sempre nel party; Intesa, combo e ulti sono solo loro. ruolo 'healer': uno alla volta.
  // L'id chierica è la Sacerdotessa: resta com'era perché è scritto nei salvataggi.
  // arrivo: il nemico da battere perché si unisca. scena: chi dice ogni battuta di TESTI.scene
  personaggi: {
    lui: { ruolo: 'protagonista', vita: 120, attacco: 20, velocita: 100, colore: '#b9482f',
           skill: ['fendente', 'affondo', 'spazzata'], passiva: 'guardia' },
    lei: { ruolo: 'protagonista', vita: 80,  attacco: 16, velocita: 120, colore: '#99640c',
           skill: ['freccia', 'marchio', 'frecciaGelida'], passiva: 'copertura' },
    chierica: { ruolo: 'healer', vita: 75, attacco: 10, velocita: 105, colore: '#3d7a72',
                skill: ['luce', 'cura', 'benedizione'], passiva: 'grazia',
                arrivo: 're', scena: ['chierica', 'lui', 'chierica', 'lei', 'chierica', 'lui', 'chierica'] },
  },

  // skill: la prima è l'attacco base. bersaglio: 'nemico' o 'alleato' (se ne sceglie uno) oppure 'tutti'
  skill: {
    fendente:  { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    affondo:   { costo: 1, bersaglio: 'nemico', molt: 1.7, moltMarchiato: 2, consumaMarchio: true },
    spazzata:  { costo: 1, bersaglio: 'tutti', molt: 1.0, sbilancia: true },

    freccia:       { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    marchio:       { costo: 1, bersaglio: 'nemico', molt: 0.5, marchia: true },
    frecciaGelida: { costo: 1, bersaglio: 'nemico', molt: 1.25, ritardo: 40 },   // ritardo: 100 = un round intero

    luce:        { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.6, cura: 3 },              // cura chi ha meno vita in proporzione
    cura:        { costo: 1, bersaglio: 'alleato', cura: 18, soglia: 0.3, curaGrave: 28 },        // curaGrave: a chi è sotto la soglia di vita
    benedizione: { costo: 1, bersaglio: 'alleato', altrui: true, benedice: 0.5 },                 // altrui: non su di sé
  },

  // Guardia e Copertura scattano da sole una volta, poi si ricaricano all'inizio del turno di chi le possiede.
  // Grazia vale sempre: le cure della Sacerdotessa oltre la vita massima diventano scudo, che dura fino a fine scontro
  passive: {
    guardia:   {},
    copertura: { molt: 0.6 },
    grazia:    { massimo: 12 },
  },

  // Si lanciano in qualsiasi momento, anche tra i turni nemici, e non consumano il turno.
  // Il danno usa la somma degli attacchi di John e Jane
  ulti: {
    fuocoIncrociato: { energia: 100, bersaglio: 'nemico', combinata: true, molt: 3.2,
                       soloMarchiati: true, consumaMarchio: true },
  },

  // schema: azioni ripetute in ordine, una per turno. mira: 'caso' oppure l'id di un personaggio
  nemici: {
    scheletro: { vita: 60, attacco: 13, velocita: 90, mira: 'caso', colore: '#77786c',
                 schema: ['attacco'] },
    arciere:   { vita: 42, attacco: 12, velocita: 110, mira: 'lei', colore: '#4f7a5b',
                 schema: ['tiro'] },
    bruto:     { vita: 110, attacco: 18, velocita: 75, mira: 'caso', colore: '#7a4a70',
                 schema: ['carica', 'colpoCaricato'] },
    spettro:   { vita: 48, attacco: 10, velocita: 105, mira: 'caso', colore: '#2f7f86',
                 schema: ['furto'] },
    negromante: { vita: 55, attacco: 10, velocita: 80, mira: 'caso', colore: '#6b4fa3',
                 schema: ['cura', 'attacco'] },
    guardiano: { vita: 480, attacco: 34, velocita: 85, mira: 'caso', colore: '#3f629c',
                 schema: ['mazzata', 'mazzata', 'evoca'], capo: true, riduzioneConEvocati: 0.5 },
    // fase2: sotto la soglia di vita cambia schema e velocità
    re:        { vita: 900, attacco: 34, velocita: 90, mira: 'caso', colore: '#8c2f4b',
                 schema: ['mazzata', 'evoca', 'mazzata'], capo: true, riduzioneConEvocati: 0.5,
                 fase2: { soglia: 0.5, velocita: 100, schema: ['evocaNegromante', 'carica', 'colpoCaricato', 'mazzata'] } },
  },

  azioniNemici: {
    attacco:       { tipo: 'colpo', molt: 1.0 },
    tiro:          { tipo: 'colpo', molt: 1.0 },
    carica:        { tipo: 'carica' },
    colpoCaricato: { tipo: 'colpo', molt: 2.4 },
    mazzata:       { tipo: 'colpo', molt: 1.0 },
    furto:         { tipo: 'colpo', molt: 1.0, rubaPunti: 1 },
    // riserva: azione usata quando quella prevista non serve (nessun ferito da curare, troppi evocati in campo)
    cura:          { tipo: 'cura', cura: 25, riserva: 'attacco' },
    evoca:         { tipo: 'evoca', chi: 'scheletro', massimo: 2, riserva: 'mazzata' },
    evocaNegromante: { tipo: 'evoca', chi: 'negromante', massimo: 2, riserva: 'mazzata' },
  },

  // A ogni piano esce a caso uno dei gruppi (massimo 3 nemici).
  // vita e danno moltiplicano i valori base di tutti i nemici del gruppo
  piani: [
    { gruppi: [
      { nemici: ['scheletro', 'scheletro'],            vita: 1.3, danno: 1.0 },
      { nemici: ['scheletro', 'arciere'],              vita: 1.4, danno: 1.0 },
      { nemici: ['arciere', 'arciere'],                vita: 1.6, danno: 0.8 },
      { nemici: ['bruto'],                             vita: 2.2, danno: 0.8 },
      { nemici: ['spettro', 'scheletro'],              vita: 1.4, danno: 1.0 },
    ] },
    { gruppi: [
      { nemici: ['scheletro', 'scheletro', 'arciere'], vita: 1.2, danno: 1.0 },
      { nemici: ['scheletro', 'scheletro', 'scheletro'], vita: 1.2, danno: 1.0 },
      { nemici: ['bruto', 'scheletro'],                vita: 1.6, danno: 1.0 },
      { nemici: ['arciere', 'scheletro', 'arciere'],   vita: 1.2, danno: 0.8 },
      { nemici: ['scheletro', 'scheletro', 'negromante'], vita: 1.1, danno: 1.0 },
      { nemici: ['spettro', 'arciere', 'spettro'],     vita: 1.2, danno: 0.7 },
    ] },
    { gruppi: [
      { nemici: ['bruto', 'arciere'],                  vita: 1.7, danno: 1.3 },
      { nemici: ['bruto', 'bruto'],                    vita: 1.6, danno: 1.0 },
      { nemici: ['scheletro', 'scheletro', 'scheletro'], vita: 1.4, danno: 1.1 },
      { nemici: ['arciere', 'bruto', 'arciere'],       vita: 1.3, danno: 1.0 },
      { nemici: ['bruto', 'negromante'],               vita: 2.0, danno: 1.3 },
      { nemici: ['spettro', 'spettro', 'spettro'],     vita: 1.2, danno: 0.9 },
    ] },
    { gruppi: [
      { nemici: ['scheletro', 'bruto', 'arciere'],     vita: 1.2, danno: 1.0 },
      { nemici: ['bruto', 'scheletro', 'bruto'],       vita: 1.0, danno: 1.0 },
      { nemici: ['scheletro', 'bruto', 'scheletro'],   vita: 1.2, danno: 1.0 },
      { nemici: ['bruto', 'bruto', 'arciere'],         vita: 1.0, danno: 1.0 },
      { nemici: ['bruto', 'spettro', 'negromante'],    vita: 1.2, danno: 1.1 },
      { nemici: ['scheletro', 'arciere', 'negromante'], vita: 1.4, danno: 1.1 },
    ] },
    // raro: la ricompensa è un buff raro e da qui in poi si riparte dal piano 6.
    // recupero: parte della vita ripresa a fine piano, anche da chi è caduto (al posto dei valori in "generali")
    { raro: true, recupero: 1, gruppi: [
      { nemici: ['guardiano'],                         vita: 0.95, danno: 1.0 },
    ] },
    { gruppi: [
      { nemici: ['scheletro', 'negromante', 'scheletro'], vita: 1.9, danno: 1.3 },
      { nemici: ['bruto', 'scheletro', 'arciere'],     vita: 1.6, danno: 1.2 },
      { nemici: ['spettro', 'bruto', 'spettro'],       vita: 1.6, danno: 1.2 },
      { nemici: ['arciere', 'arciere', 'negromante'],  vita: 2.0, danno: 1.3 },
    ] },
    { gruppi: [
      { nemici: ['bruto', 'bruto', 'spettro'],         vita: 1.6, danno: 1.2 },
      { nemici: ['bruto', 'negromante', 'arciere'],    vita: 1.9, danno: 1.3 },
      { nemici: ['scheletro', 'scheletro', 'scheletro'], vita: 2.1, danno: 1.4 },
      { nemici: ['spettro', 'negromante', 'spettro'],  vita: 2.1, danno: 1.3 },
    ] },
    { gruppi: [
      { nemici: ['bruto', 'negromante', 'bruto'],      vita: 1.7, danno: 1.3 },
      { nemici: ['bruto', 'bruto', 'bruto'],           vita: 1.5, danno: 1.1 },
      { nemici: ['spettro', 'bruto', 'arciere'],       vita: 2.0, danno: 1.4 },
      { nemici: ['scheletro', 'negromante', 'spettro'], vita: 2.3, danno: 1.5 },
    ] },
    { riposo: true },
    { gruppi: [
      { nemici: ['re'],                                vita: 1.0, danno: 1.0 },
    ] },
  ],

  // potenziato: valori dopo il potenziamento al piano di riposo (chi non lo ha non si può potenziare).
  // raro: esce solo dopo il guardiano.
  // richiede: il buff esce solo se si ha già almeno uno di quelli indicati.
  // per: il buff esce solo se quel personaggio è nel party
  buff: {
    incendio:       {},
    esplosione:     { danno: 25, potenziato: { danno: 45 }, richiede: ['incendio', 'frecceFuoco'] },
    doppioMarchio:  {},
    puntoMarchiato: { punti: 1, potenziato: { punti: 2 } },
    baseTotale:     {},
    geloCarica:     { molt: 2, potenziato: { molt: 3.5 } },
    contrattacco:   { molt: 1.0, potenziato: { molt: 2 } },
    curaCombinata:  { cura: 25, potenziato: { cura: 45 } },
    piuCritico:     { probabilita: 0.20, potenziato: { probabilita: 0.35 } },
    piuPunti:       { punti: 1, potenziato: { punti: 2 } },
    baluardo:       { molt: 0.5, potenziato: { molt: 0.25 } },
    frecceFuoco:    {},
    spazzataForte:  { molt: 1.75, potenziato: { molt: 2.5 } },
    criticoEnergia: { energia: 8, potenziato: { energia: 15 } },
    ultiEco:        { energia: 40, potenziato: { energia: 70 } },
    cenere:         { cura: 8, potenziato: { cura: 16 }, richiede: ['incendio', 'frecceFuoco'] },
    intesaIniziale: { livelli: 2, potenziato: { livelli: 4 } },
    comboCura:      { cura: 6, potenziato: { cura: 11 } },
    scudoSpine:     { per: 'chierica', danno: 10, potenziato: { danno: 18 } },
    scudoForza:     { per: 'chierica', bonus: 0.2, potenziato: { bonus: 0.35 } },
    benedizioneEnergia: { per: 'chierica', energia: 12, potenziato: { energia: 20 } },

    ultiTotale:     { raro: true, molt: 0.5, potenziato: { molt: 1 } },
    vetro:          { raro: true, inflitti: 1.5, subiti: 1.5, potenziato: { inflitti: 1.8 } },
    intesaAlta:     { raro: true, massimo: 8, potenziato: { massimo: 10 } },
    intesaResta:    { raro: true, livelli: 3, potenziato: { livelli: 5 } },
    secondaVita:    { raro: true, vita: 0.4, potenziato: { vita: 0.8 } },
  },

  // --- Progressione permanente -----------------------------------------
  // L'oro serve per il gear, l'essenza per lo skill tree. Restano sempre, anche morendo
  guadagni: {
    oroNemici: { scheletro: 2, arciere: 2, spettro: 3, negromante: 3, bruto: 4, guardiano: 15, re: 30 },   // gli evocati non ne danno
    oroPiani: [4, 5, 6, 7, 12, 8, 9, 10, 0, 25],     // a fine piano, dal piano 1 al 10
    essenzaCapi: { guardiano: 40, re: 60 },          // alla prima vittoria
    parteRipetuta: 0.2,                              // parte dell'essenza dalla seconda vittoria in poi
    essenzaBuff: { normale: 2, raro: 6 },            // vendita automatica, solo battendo il Re
    oroSenzaUnici: 60,                               // dal Re, quando i pezzi unici sono finiti
  },

  // per: chi lo può usare. iniziale: si possiede già al livello 0, senza bonus.
  // unico: non è in vendita, lo dà il Re. livelli: ogni voce sostituisce la precedente, non si somma.
  // Effetti: attacco e vita si sommano ai valori di base, moltAttacco e moltVita li moltiplicano,
  // energiaBase è energia in più a ogni attacco base, intesaIniziale è l'Intesa a inizio scontro,
  // curaLuce si somma alla cura di Luce, scudoMassimo al massimo di Grazia
  gear: {
    spada:      { slot: 'arma',     per: 'lui', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }] },
    corazza:    { slot: 'armatura', per: 'lui', iniziale: true, livelli: [{ prezzo: 50, vita: 12 }, { prezzo: 110, vita: 30 }] },
    arco:       { slot: 'arma',     per: 'lei', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 3 }] },
    mantello:   { slot: 'armatura', per: 'lei', iniziale: true, livelli: [{ prezzo: 50, vita: 8 }, { prezzo: 110, vita: 20 }] },
    bastone:    { slot: 'arma',     per: 'chierica', iniziale: true, livelli: [{ prezzo: 60, attacco: 2, curaLuce: 1 }, { prezzo: 130, attacco: 3, curaLuce: 3 }] },
    veste:      { slot: 'armatura', per: 'chierica', iniziale: true, livelli: [{ prezzo: 50, vita: 8, scudoMassimo: 4 }, { prezzo: 110, vita: 20, scudoMassimo: 8 }] },
    cannone:    { slot: 'arma',     per: 'lui', livelli: [{ prezzo: 140, moltAttacco: 2, moltVita: 0.6 }] },
    zannaRe:    { slot: 'arma',     per: 'lui', unico: true, livelli: [{ attacco: 4, energiaBase: 6 }] },
    veloRe:     { slot: 'armatura', per: 'lei', unico: true, livelli: [{ vita: 20, intesaIniziale: 1 }] },
  },

  // Ogni nodo richiede il precedente del suo ramo. cambia: la mossa o la passiva di cui modifica la descrizione
  nodi: {
    affondoLetale:   { ramo: 'lui', costo: 14, cambia: 'affondo', punti: 1 },
    guardiaDoppia:   { ramo: 'lui', costo: 20, cambia: 'guardia', colpi: 2 },
    spazzataDoppia:  { ramo: 'lui', costo: 28, cambia: 'spazzata', colpi: 2 },
    marchioDoppio:   { ramo: 'lei', costo: 14, cambia: 'marchio', usi: 2 },
    frecciaPunto:    { ramo: 'lei', costo: 20, cambia: 'freccia', punti: 1 },
    coperturaDoppia: { ramo: 'lei', costo: 28, cambia: 'copertura', colpi: 2 },
    curaPunto:         { ramo: 'chierica', costo: 14, cambia: 'cura', punti: 1 },
    luceDoppia:        { ramo: 'chierica', costo: 20, cambia: 'luce', alleati: 2 },
    benedizioneDoppia: { ramo: 'chierica', costo: 28, cambia: 'benedizione', colpi: 2 },
    intesaEnergia:   { ramo: 'coppia', costo: 18, energia: 10 },
    ultiIntesa:      { ramo: 'coppia', costo: 28, cambia: 'fuocoIncrociato', danno: 0.5 },
  },

  // Da alzare quando cambia la forma del salvataggio, aggiungendo il passaggio in "conversioni" (nelle REGOLE)
  versioneSalvataggio: 2,

  // Tempi delle animazioni in millisecondi (con x2 si dimezzano)
  tempi: { turno: 260, azione: 420, danno: 380, stato: 200, morte: 320, autoPausa: 350, moltiplicatoreVeloce: 2 },
};

/* =====================================================================
   2. TESTI: tutto ciò che si legge nel gioco, in ogni lingua
   ---------------------------------------------------------------------
   Le parole tra graffe vengono sostituite con i numeri dei DATI. Per
   aggiungere una lingua basta copiare un blocco e tradurlo.
   ===================================================================== */
const LINGUA_INIZIALE = 'en';
const TESTI = {
  en: {
    sigla: 'EN', decimale: '.',
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' }, chierica: { nome: 'Clara', classe: 'Priestess' } },
    skill: {
      fendente:      { nome: 'Slash', testo: '{danno} damage.' },
      affondo:       { nome: 'Lunge', testo: '{danno} damage, x{moltMarchiato} if marked. Uses 1 mark.',
                       testoNodo: '{danno} damage, x{moltMarchiato} using 1 mark. Kill: points +{punti}.' },
      spazzata:      { nome: 'Sweep', testo: '{danno} damage to all enemies and staggers them: {lei}\'s next hit on each deals x{moltSbilanciato}.',
                       testoNodo: '{danno} damage to all. {lei}\'s next {colpi} hits on each deal x{moltSbilanciato}.' },
      freccia:       { nome: 'Arrow', testo: '{danno} damage.', testoNodo: '{danno} damage. If staggered: points +{punti}.' },
      marchio:       { nome: 'Mark', testo: '{danno} damage and marks the target.', testoNodo: '{danno} damage and marks the target {usi} times.' },
      frecciaGelida: { nome: 'Frost Arrow', testo: '{danno} damage and delays its turn.' },
      luce:          { nome: 'Light', testo: '{danno} damage. Heals the most wounded ally for {cura}.',
                       testoNodo: '{danno} damage. Heals the {alleati} most wounded allies for {cura}.' },
      cura:          { nome: 'Heal', testo: 'Heals an ally for {cura}, or {curaGrave} below {percentoSoglia}% health.',
                       testoNodo: 'Heals an ally for {cura}. Below {percentoSoglia}%: {curaGrave} and points +{punti}.' },
      benedizione:   { nome: 'Blessing', testo: 'An ally\'s next move or ultimate deals +{percento}% damage.',
                       testoNodo: 'An ally\'s next {colpi} moves or ultimates deal +{percento}% damage.' },
    },
    passive: {
      guardia:   { nome: 'Guard', testo: 'Takes the first hit aimed at {lei}. Recharges on his turn.',
                   testoNodo: 'Takes the first {colpi} hits aimed at {lei}. Recharges on his turn.' },
      copertura: { nome: 'Cover', testo: 'Once per turn, answers a hit on {lui} for {danno} damage.',
                   testoNodo: 'Up to {colpi} times per turn, answers a hit on {lui} for {danno} damage.' },
      grazia:    { nome: 'Grace', testo: 'Her healing beyond full health becomes a shield, up to {massimo}.' },
    },
    ulti: { fuocoIncrociato: { nome: 'Crossfire', testo: '{danno} damage to a marked enemy, at any time. Uses 1 mark and all Sync.',
                               testoNodo: '{danno} damage to a marked enemy (+{percento}% at full Sync), anytime. Uses 1 mark and all Sync.' } },
    nemici: {                                 // breve: nome nella barra dei turni sugli schermi stretti
      scheletro: { nome: 'Skeleton', breve: 'Skel.' },
      arciere:   { nome: 'Archer', breve: 'Archer' },
      bruto:     { nome: 'Brute', breve: 'Brute' },
      spettro:   { nome: 'Wraith', breve: 'Wraith' },
      negromante: { nome: 'Necromancer', breve: 'Necro.' },
      guardiano: { nome: 'Crypt Guardian', breve: 'Guard.' },
      re:        { nome: 'Crypt King', breve: 'King' },
    },
    azioniNemici: { attacco: 'Attack', tiro: 'Shot', carica: 'Charges up', colpoCaricato: 'Crushing blow',
                    mazzata: 'Smash', evoca: 'Summons {chi}', evocaNegromante: 'Summons {chi}', furto: 'Steals 1 point', cura: 'Heals {chi}' },
    risposte: { contrattacco: 'Counterattack', copertura: 'Cover' },
    buff: {
      incendio:       { nome: 'Spark', testo: 'Critical hits ignite the target: {fuocoDanno} damage at the start of its turn, for {fuocoDurata} turns.' },
      esplosione:     { nome: 'Pyre', testo: 'Burning enemies explode when they die: {danno} damage to all the others.' },
      doppioMarchio:  { nome: 'Double Mark', testo: 'Mark also hits a second enemy.' },
      puntoMarchiato: { nome: 'Easy Prey', testo: 'Killing a marked enemy gives back skill points: {punti}.' },
      baseTotale:     { nome: 'Empty Hands', testo: 'If you end a turn with 0 points, the next basic attack hits everyone.' },
      geloCarica:     { nome: 'Shattering Frost', testo: 'Frost Arrow deals x{molt} damage to charging enemies.' },
      contrattacco:   { nome: 'Shield and Blade', testo: 'When {lui} protects {lei}, he strikes back for x{molt} attack.' },
      curaCombinata:  { nome: 'Healing Fire', testo: 'Crossfire heals {lui} and {lei} for {cura}.' },
      piuCritico:     { nome: 'Keen Eye', testo: '+{percento}% critical hit chance.' },
      piuPunti:       { nome: 'Reserve', testo: 'Maximum skill points +{punti}.' },
      baluardo:       { nome: 'Bulwark', testo: 'When {lui} protects {lei}, he takes x{molt} damage.' },
      frecceFuoco:    { nome: 'Fire Arrows', testo: 'Cover arrows ignite the target: {fuocoDanno} damage at the start of its turn, for {fuocoDurata} turns.' },
      spazzataForte:  { nome: 'Harvest', testo: 'Sweep deals x{molt} damage to marked enemies, without using up the mark.' },
      criticoEnergia: { nome: 'Adrenaline', testo: 'Critical hits give {energia} energy.' },
      ultiEco:        { nome: 'Echo', testo: 'If Crossfire kills, you get {energia} energy back.' },
      cenere:         { nome: 'Warm Ashes', testo: 'When a burning enemy dies, {lui} and {lei} heal for {cura}.' },
      intesaIniziale: { nome: 'In Step', testo: 'Every fight starts with {livelli} Sync.' },
      comboCura:      { nome: 'Side by Side', testo: 'Each combo heals {lui} and {lei} for {cura}.' },
      scudoSpine:     { nome: 'Mirror Light', testo: 'When a shield absorbs a hit, the attacker takes {danno} damage.' },
      scudoForza:     { nome: 'Unshaken', testo: 'Allies with a shield deal +{percentoBonus}% damage with their moves.' },
      benedizioneEnergia: { nome: 'Answered Prayer', testo: 'Every blessed move or Crossfire gives {energia} energy.' },
      ultiTotale:     { nome: 'Rain of Fire', testo: 'Crossfire also hits all the other enemies for x{molt} damage.' },
      vetro:          { nome: 'Glass Soul', testo: '{lui} and {lei} deal x{inflitti} damage and take x{subiti}.' },
      intesaAlta:     { nome: 'Perfect Sync', testo: 'Maximum Sync goes up to {massimo}.' },
      intesaResta:    { nome: 'Unbroken', testo: 'After Crossfire {lui} and {lei} keep up to {livelli} Sync.' },
      secondaVita:    { nome: 'Not Today', testo: 'Once per floor, whoever would fall stays up with {percentoVita}% health.' },
    },
    slot: { arma: 'Weapon', armatura: 'Armor' },
    rami: { lui: '{lui}', lei: '{lei}', chierica: '{chierica}', coppia: 'Together' },
    effettiGear: { attacco: '+{valore} attack', vita: '+{valore} health', moltAttacco: 'attack x{valore}', moltVita: 'health x{valore}',
                   curaLuce: '+{valore} healing with Light', scudoMassimo: '+{valore} maximum shield', 
                   energiaBase: '+{valore} energy on every basic attack', intesaIniziale: '+{valore} Sync at the start of every fight', nessuno: 'no bonus' },
    gear: { spada: 'Sword', corazza: 'Breastplate', arco: 'Bow', mantello: 'Cloak', bastone: 'Staff', veste: 'Vestment', cannone: 'Glass Cannon', zannaRe: 'King\'s Fang', veloRe: 'King\'s Veil' },
    nodi: {
      affondoLetale:   { nome: 'Clean Kill', testo: 'If Lunge kills, it gives back skill points: {punti}.' },
      guardiaDoppia:   { nome: 'Double Guard', testo: 'Guard stops {colpi} hits before it needs to recharge.' },
      spazzataDoppia:  { nome: 'Off Balance', testo: 'Sweep staggers for {colpi} hits.' },
      marchioDoppio:   { nome: 'Deep Mark', testo: 'Mark can be used {usi} times.' },
      frecciaPunto:    { nome: 'Opening', testo: 'Hitting a staggered enemy with Arrow gives extra skill points: {punti}.' },
      coperturaDoppia: { nome: 'Double Cover', testo: 'Cover answers {colpi} times before it needs to recharge.' },
      curaPunto:         { nome: 'First Aid', testo: 'Heal on an ally below {percentoSoglia}% health gives back skill points: {punti}.' },
      luceDoppia:        { nome: 'Wide Light', testo: 'Light heals the {alleati} most wounded allies.' },
      benedizioneDoppia: { nome: 'Lasting Blessing', testo: 'Blessing lasts for {colpi} moves.' },
      intesaEnergia:   { nome: 'On a Roll', testo: 'Combos made at full Sync give {energia} extra energy.' },
      ultiIntesa:      { nome: 'As One', testo: 'Crossfire cast at full Sync deals +{percento}% damage.' },
    },
    scene: {
      titolo: 'Someone is waiting at the gate', avanti: 'Continue', nota: '{chierica} the Priestess joins the party. Gear and skills are in the village.',
      chierica: [
        'You came out of the Crypt. Nobody comes out of the Crypt.',
        'We took the stairs. Very underrated.',
        'And you bled on every single one of them.',
        'That was mostly him.',
        'Next time I\'m coming with you. I\'m tired of waiting down here with clean bandages.',
        'Can you fight?',
        'Not really. But I can make sure you still can.',
      ],
      fine: 'Welcome {chierica}',
    },
    villaggio: {
      titolo: 'The village', valute: 'Gold {oro}, Essence {essenza}', negozio: 'Shop', negozioTesto: 'Spend gold on weapons and armor.',
      albero: 'Skill tree', alberoTesto: 'Spend essence to change your moves.', equip: 'Equipment', equipTesto: 'Choose what everyone wears.',
      torre: 'Enter the tower', torreTesto: 'Start from floor 1.', torreScelta: 'Start from floor {piano} or from floor 1.',
      personaggi: 'Characters', azzera: 'Reset progress', indietro: 'Back to the village', annulla: 'Cancel', conferma: 'Confirm',
      chiSeiFatto: 'Enter the tower as {chi}', chiSeiSalva: 'Save',
      daDove: 'Where do you start?', daGuardiano: 'Floor {piano}', daGuardianoTesto: 'With the buffs you saved: {elenco}.', daGuardianoOfferta: 'You still have to choose your rare buff.', daUno: 'Floor 1', daUnoTesto: 'Start over with no buffs.',
      perdiBuff: 'Start over from floor 1?', perdiBuffTesto: 'You lose these saved buffs for good: {elenco}. Gold, essence, gear and skills stay.', perdiBuffSi: 'Start from floor 1',
      azzeraTitolo: 'Reset all progress?', azzeraTesto: 'You lose gold, essence, gear, skill tree and saved buffs for good. Names and language stay.', azzeraSi: 'Erase everything',
      nessuno: 'none',
      livello: 'Level {livello}/{massimo}', ora: 'Now: {effetti}', prossimo: 'Next: {effetti}', risultato: '{chi}: {prima} → {dopo}',
      compra: 'Buy for {prezzo} gold', manca: '{prezzo} gold, you need {manca} more', preso: 'Complete', posseduto: 'Owned', daMettere: 'Replaces the {base}. Put it on under Equipment.',
      unici: 'The Crypt King drops {numero} unique pieces that are not for sale. Found: {trovati}/{numero}.',
      breve: 'health {vita}, attack {attacco}', attributi: 'Health {vita}, attack {attacco}, speed {velocita}', indossato: 'Equipped', lvBreve: 'lv. {livello}',
      sblocca: 'Unlock for {costo} essence', mancaEssenza: '{costo} essence, you need {manca} more', sbloccato: 'Unlocked', richiede: 'Requires {nodo}',
      rimborsa: 'Refund everything (+{essenza} essence)', rimborsaTesto: 'Refunds are full and free, whenever you want.',
      guadagni: 'You bring back', oroNemici: 'Gold from enemies', oroPiani: 'Gold from cleared floors', essenzaCapi: 'Essence from guardian and King', essenzaBuff: 'Essence from selling buffs', oroUnici: 'Gold from the King',
      totale: 'Total', pezzo: 'New unique piece: {pezzo}', niente: 'Nothing this time.', finora: 'This run so far: {oro} gold, {essenza} essence.',
      salvatiBuff: 'The buffs you had after the guardian are safe: you can start again from floor {piano}.',
      nonSalva: 'This browser is not letting the game save. Your progress will be lost when you close the page.',
      illeggibile: 'The previous save could not be read, so the game started from scratch. A copy of the old save was kept.',
      esporta: 'Save to a file', importa: 'Load from a file',
      riprendi: 'Resume the run', riprendiTesto: 'You are on floor {piano}, with {buff} buffs. What you buy now counts from the next run.',
      abbandona: 'Give up the run', abbandonaTitolo: 'Give up this run?', abbandonaTesto: 'You lose the run on floor {piano} and the buffs taken in it. Gold, essence and the buffs saved after the guardian stay.', abbandonaSi: 'Give up',
      drive: 'Connect Google Drive', driveAncora: 'Reconnect Google Drive', driveCollego: 'Connecting...',
      driveSpento: 'With Google Drive the game saves there by itself and you can pick it up on another device. It only sees its own save, not your files.',
      driveAttivo: 'Autosave on Google Drive is on. Last save: {ora}.', driveScaduto: 'Autosave on Google Drive is paused: Google asks you to reconnect after a while.',
      driveErrore: 'Google Drive is not answering. Your progress is safe in this browser, and the game will try again.', driveBloccato: 'The Google window did not open or was closed. Allow pop-ups and try again.',
      driveIgnoto: 'The save on Google Drive is from a newer version of the game or is damaged. It was left as it is.', driveScegli: 'There is a different save on Google Drive. Reconnect to choose which one to keep.',
      driveCaricato: 'Progress loaded from Google Drive.', driveQuale: 'Which save do you keep?', driveQualeTesto: 'The save on Google Drive is different from the one here. The one you do not choose is lost for good.',
      suDrive: 'On Google Drive', tieniDrive: 'Keep the one on Drive', tieniQui: 'Keep the one here', azzeraDrive: 'The save on Google Drive is erased too.',
      fileTesto: 'Your progress is saved in this browser. With a file you can keep it on Google Drive or move it to another device.',
      fileCreato: 'File created: {file}. To keep it on Google Drive, upload it there from your downloads.', fileCondiviso: 'File shared: {file}.', fileCaricato: 'Progress loaded from the file.',
      fileSbagliato: 'This file is not a save this version of the game can read. Nothing changed.',
      sostituisci: 'Load this save?', sostituisciTesto: 'It replaces the progress you have now, for good.', sostituisciSi: 'Load the file',
      nelFile: 'In the file', adesso: 'Now', contenuto: '{valute}. Skills {nodi}/{nodiTotali}, unique pieces {unici}/{uniciTotali}. Saved buffs: {buff}.', contenutoRun: 'Run in progress on floor {piano}.',
    },
    motivi: { turno: 'Not their turn', punti: 'Not enough points', adesso: 'Not available right now', aTerra: '{chi} is down',
              energia: 'Not charged yet', marchio: 'No marked enemy', alleato: 'Everyone is blessed' },
    stati: { aTerra: 'Down', guardia: 'Guard', copertura: 'Cover', benedetto: 'Blessed', rischio: 'May fall!', marchiato: 'Marked', sbilanciato: 'Staggered', fuoco: 'Burning {turni}', carico: 'Charged', fase2: 'Phase 2', tu: 'You',
             riduzione: 'Damage taken x{molt}' },
    ui: {
      titolo: 'Combat prototype', gioco: 'Next Floor',
      chiSei: 'Who are you?', chiSeiTesto: 'The other one is your childhood friend. You fight together and choose everyone\'s moves.',
      nome: 'Name', attaccoBase: 'Attack', abilita: 'Skill', insieme: 'Ultimate, together', lingua: 'Language', piano: 'Floor {piano}/{totale}', round: 'Round {round}', buff: 'Buffs {numero}',
      nessunBuff: 'No buffs', velocita: 'Double speed', auto: 'Auto',
      turni: 'Who acts now and the next {numero} actions', punti: 'Skill points {punti}/{massimo}', intesa: 'Sync {livello}/{massimo}', combo: 'Combo! Sync {livello}: +{percento}% damage for {lui} and {lei}.',
      colpisceTutti: 'Hits everyone', passiva: 'Passive', subira: 'takes {danno}', soloCura: '+{cura}', curaScudo: '+{cura}, shield +{scudo}', soloScudo: 'shield +{scudo}', benedice: '+{percento}% damage', scudo: '(shield {assorbito})', scudoPerso: 'Shield −{assorbito}', scudoPreso: 'Shield +{scudo}', aChi: 'to {chi}', poi: 'then', protegge: '(protects {chi})',
      ultiPronta: 'Ready', ultiChiesta: 'Pick the target in a moment', ultiAuto: 'With Auto on, the ultimate fires by itself.',
      scegliMossa: '{chi}: choose a move.', primaMossa: 'First choose a move below, then tap the enemy.',
      scegliBersaglio: '{mossa}: tap the enemy to hit.', scegliAlleato: '{mossa}: tap an ally.', nonAlleato: '{mossa}: not on this ally.', nonNemico: '{mossa}: this one is for allies.', nonMarchiato: '{mossa}: this enemy is not marked.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} on {bersagli}.', ulti: '{lui} and {lei}: {mossa} on {bersagli}!',
      siMetteDavanti: '{chi} protects {altro}.', risponde: '{chi}: {mossa} on {bersagli}.', ritardato: "{chi}'s turn is delayed.",
      esplode: '{chi} explodes!', cade: '{chi}: down.', furia: 'The Crypt rages: enemy damage x{molt}. After round {fine} everyone falls.', furiaBreve: 'fury x{molt}', crollo: 'Round {fine} is over: the Crypt closes on you.',
      pianoSuperato: 'Floor {piano} cleared: choose a buff', recupero: 'Health recovered: {elenco}.',
      guardianoVinto: 'Guardian defeated: choose a rare buff', fase2: '{chi} rises again: phase 2!',
      riposo: 'Floor {piano}: rest', riposoTesto: '{elenco}. The boss is next: choose one.',
      cura: 'Rest', curaTesto: 'Everyone recovers {percento}% of their health.', potenzia: 'Train', potenziaTesto: 'Upgrade one of your buffs.',
      potenziaNo: 'None of your buffs can be upgraded.', potenziaTitolo: 'Choose the buff to upgrade', prima: 'Now: {testo}', dopo: 'After: {testo}', indietro: 'Back',
      vittoria: 'The Crypt is cleared', riepilogo: 'Total rounds: {round}.',
      sconfitta: 'You fell on floor {piano}',
    },
  },

  it: {
    sigla: 'IT', decimale: ',',
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' }, chierica: { nome: 'Clara', classe: 'Sacerdotessa' } },
    skill: {
      fendente:      { nome: 'Fendente', testo: '{danno} danni.' },
      affondo:       { nome: 'Affondo', testo: '{danno} danni, x{moltMarchiato} se è marchiato. Consuma 1 marchio.',
                       testoNodo: '{danno} danni, x{moltMarchiato} con 1 marchio. Se uccide: punti +{punti}.' },
      spazzata:      { nome: 'Spazzata', testo: '{danno} danni a tutti e li sbilancia: il prossimo colpo di {lei} su ognuno fa x{moltSbilanciato}.',
                       testoNodo: '{danno} danni a tutti. I prossimi {colpi} colpi di {lei} su ognuno fanno x{moltSbilanciato}.' },
      freccia:       { nome: 'Freccia', testo: '{danno} danni.', testoNodo: '{danno} danni. Se sbilanciato: punti +{punti}.' },
      marchio:       { nome: 'Marchio', testo: '{danno} danni e marchia il bersaglio.', testoNodo: '{danno} danni e marchia il bersaglio {usi} volte.' },
      frecciaGelida: { nome: 'Freccia gelida', testo: '{danno} danni e ritarda il suo turno.' },
      luce:          { nome: 'Luce', testo: '{danno} danni. Cura di {cura} l\'alleato più ferito.',
                       testoNodo: '{danno} danni. Cura di {cura} i {alleati} alleati più feriti.' },
      cura:          { nome: 'Cura', testo: 'Cura un alleato di {cura}, o {curaGrave} sotto il {percentoSoglia}% di vita.',
                       testoNodo: 'Cura un alleato di {cura}. Sotto il {percentoSoglia}%: {curaGrave} e punti +{punti}.' },
      benedizione:   { nome: 'Benedizione', testo: 'Un alleato: +{percento}% danni alla prossima mossa o ulti.',
                       testoNodo: 'Un alleato: +{percento}% danni alle prossime {colpi} mosse o ulti.' },
    },
    passive: {
      guardia:   { nome: 'Guardia', testo: 'Subisce lui il primo colpo diretto a {lei}. Si ricarica al suo turno.',
                   testoNodo: 'Subisce lui i primi {colpi} colpi diretti a {lei}. Si ricarica al suo turno.' },
      copertura: { nome: 'Copertura', testo: 'Una volta per turno risponde a un colpo su {lui} con {danno} danni.',
                   testoNodo: 'Fino a {colpi} volte per turno risponde a un colpo su {lui} con {danno} danni.' },
      grazia:    { nome: 'Grazia', testo: 'Le sue cure oltre la vita massima diventano scudo, fino a {massimo}.' },
    },
    ulti: { fuocoIncrociato: { nome: 'Fuoco incrociato', testo: '{danno} danni a un marchiato, in qualsiasi momento. Consuma 1 marchio e tutta l\'Intesa.',
                               testoNodo: '{danno} danni a un marchiato (+{percento}% a Intesa piena), sempre. Usa 1 marchio e tutta l\'Intesa.' } },
    nemici: {
      scheletro: { nome: 'Scheletro', breve: 'Schel.' },
      arciere:   { nome: 'Arciere', breve: 'Arciere' },
      bruto:     { nome: 'Bruto', breve: 'Bruto' },
      spettro:   { nome: 'Spettro', breve: 'Spettro' },
      negromante: { nome: 'Negromante', breve: 'Negr.' },
      guardiano: { nome: 'Guardiano della Cripta', breve: 'Guard.' },
      re:        { nome: 'Re della Cripta', breve: 'Re' },
    },
    azioniNemici: { attacco: 'Attacco', tiro: 'Tiro', carica: 'Si carica', colpoCaricato: 'Colpo devastante',
                    mazzata: 'Mazzata', evoca: 'Evoca {chi}', evocaNegromante: 'Evoca {chi}', furto: 'Ruba 1 punto', cura: 'Cura {chi}' },
    risposte: { contrattacco: 'Contrattacco', copertura: 'Copertura' },
    buff: {
      incendio:       { nome: 'Scintilla', testo: 'I critici incendiano il bersaglio: {fuocoDanno} danni a inizio turno, per {fuocoDurata} turni.' },
      esplosione:     { nome: 'Pira', testo: 'I nemici in fiamme esplodono quando muoiono: {danno} danni a tutti gli altri.' },
      doppioMarchio:  { nome: 'Doppio marchio', testo: 'Marchio colpisce anche un secondo nemico.' },
      puntoMarchiato: { nome: 'Preda facile', testo: 'Uccidere un marchiato restituisce punti abilità: {punti}.' },
      baseTotale:     { nome: 'A mani vuote', testo: 'Se finisci il turno con 0 punti, il prossimo attacco base colpisce tutti.' },
      geloCarica:     { nome: 'Gelo spezzante', testo: 'Freccia gelida infligge danno x{molt} a chi sta caricando.' },
      contrattacco:   { nome: 'Scudo e lama', testo: 'Quando {lui} protegge {lei}, contrattacca con x{molt} attacco.' },
      curaCombinata:  { nome: 'Fuoco che cura', testo: 'Fuoco incrociato cura {lui} e {lei} di {cura}.' },
      piuCritico:     { nome: 'Occhio fino', testo: '+{percento}% di probabilità di critico.' },
      piuPunti:       { nome: 'Riserva', testo: '+{punti} al massimo di punti abilità.' },
      baluardo:       { nome: 'Baluardo', testo: 'Quando {lui} protegge {lei}, subisce danni x{molt}.' },
      frecceFuoco:    { nome: 'Frecce di fuoco', testo: 'Le frecce di Copertura incendiano il bersaglio: {fuocoDanno} danni a inizio turno, per {fuocoDurata} turni.' },
      spazzataForte:  { nome: 'Mietitura', testo: 'Spazzata infligge danno x{molt} ai marchiati, senza consumare il marchio.' },
      criticoEnergia: { nome: 'Adrenalina', testo: 'I critici danno {energia} energia.' },
      ultiEco:        { nome: 'Eco', testo: 'Se Fuoco incrociato uccide, recuperi {energia} energia.' },
      cenere:         { nome: 'Cenere calda', testo: 'Quando muore un nemico in fiamme, {lui} e {lei} recuperano {cura} di vita.' },
      intesaIniziale: { nome: 'A tempo', testo: 'Ogni scontro inizia con {livelli} livelli di Intesa.' },
      comboCura:      { nome: 'Fianco a fianco', testo: 'Ogni combo cura {lui} e {lei} di {cura}.' },
      scudoSpine:     { nome: 'Luce riflessa', testo: 'Quando uno scudo assorbe un colpo, chi attacca subisce {danno} danni.' },
      scudoForza:     { nome: 'Incrollabili', testo: 'Chi ha uno scudo fa +{percentoBonus}% danni con le sue mosse.' },
      benedizioneEnergia: { nome: 'Preghiera esaudita', testo: 'Ogni mossa benedetta, o Fuoco incrociato, dà {energia} energia.' },
      ultiTotale:     { nome: 'Pioggia di fuoco', testo: 'Fuoco incrociato colpisce anche tutti gli altri nemici con danno x{molt}.' },
      vetro:          { nome: 'Anima di vetro', testo: '{lui} e {lei} infliggono danni x{inflitti} e li subiscono x{subiti}.' },
      intesaAlta:     { nome: 'Intesa perfetta', testo: 'Il massimo di Intesa sale a {massimo}.' },
      intesaResta:    { nome: 'Legati', testo: 'Dopo Fuoco incrociato {lui} e {lei} conservano fino a {livelli} livelli di Intesa.' },
      secondaVita:    { nome: 'Non oggi', testo: 'Una volta per piano, chi sta per cadere resta in piedi con il {percentoVita}% della vita.' },
    },
    slot: { arma: 'Arma', armatura: 'Armatura' },
    rami: { lui: '{lui}', lei: '{lei}', chierica: '{chierica}', coppia: 'Insieme' },
    effettiGear: { attacco: '+{valore} attacco', vita: '+{valore} vita', moltAttacco: 'attacco x{valore}', moltVita: 'vita x{valore}',
                   curaLuce: '+{valore} cura con Luce', scudoMassimo: '+{valore} scudo massimo', 
                   energiaBase: '+{valore} energia a ogni attacco base', intesaIniziale: '+{valore} Intesa a inizio scontro', nessuno: 'nessun bonus' },
    gear: { spada: 'Spada', corazza: 'Corazza', arco: 'Arco', mantello: 'Mantello', bastone: 'Bastone', veste: 'Veste', cannone: 'Cannone di vetro', zannaRe: 'Zanna del Re', veloRe: 'Velo del Re' },
    nodi: {
      affondoLetale:   { nome: 'Colpo pulito', testo: 'Se Affondo uccide, restituisce punti abilità: {punti}.' },
      guardiaDoppia:   { nome: 'Doppia guardia', testo: 'Guardia ferma {colpi} colpi prima di ricaricarsi.' },
      spazzataDoppia:  { nome: 'Senza equilibrio', testo: 'Spazzata sbilancia per {colpi} colpi.' },
      marchioDoppio:   { nome: 'Marchio profondo', testo: 'Marchio dura {usi} utilizzi.' },
      frecciaPunto:    { nome: 'Varco', testo: 'Colpire uno sbilanciato con Freccia dà punti abilità in più: {punti}.' },
      coperturaDoppia: { nome: 'Doppia copertura', testo: 'Copertura risponde {colpi} volte prima di ricaricarsi.' },
      curaPunto:         { nome: 'Pronto soccorso', testo: 'Cura su chi è sotto il {percentoSoglia}% di vita restituisce punti abilità: {punti}.' },
      luceDoppia:        { nome: 'Luce diffusa', testo: 'Luce cura i {alleati} alleati più feriti.' },
      benedizioneDoppia: { nome: 'Fede salda', testo: 'Benedizione dura {colpi} mosse.' },
      intesaEnergia:   { nome: 'Sulla cresta', testo: 'Le combo fatte con Intesa al massimo danno {energia} energia in più.' },
      ultiIntesa:      { nome: 'Una cosa sola', testo: 'Fuoco incrociato lanciato con Intesa al massimo fa +{percento}% danni.' },
    },
    scene: {
      titolo: 'Qualcuno aspetta al cancello', avanti: 'Continua', nota: '{chierica}, la Sacerdotessa, si unisce al party. Gear e skill sono al villaggio.',
      chierica: [
        'Siete usciti dalla Cripta. Nessuno esce dalla Cripta.',
        'Abbiamo preso le scale. Molto sottovalutate.',
        'E avete sanguinato su ogni gradino.',
        'Quello era soprattutto lui.',
        'La prossima volta vengo con voi. Sono stanca di aspettare quaggiù con le bende pulite.',
        'Sai combattere?',
        'Non molto. Ma posso fare in modo che voi possiate ancora farlo.',
      ],
      fine: 'Benvenuta {chierica}',
    },
    villaggio: {
      titolo: 'Il villaggio', valute: 'Oro {oro}, Essenza {essenza}', negozio: 'Negozio', negozioTesto: 'Spendi l\'oro in armi e armature.',
      albero: 'Skill tree', alberoTesto: 'Spendi l\'essenza per cambiare le mosse.', equip: 'Equipaggiamento', equipTesto: 'Scegli cosa indossa ognuno.',
      torre: 'Entra nella torre', torreTesto: 'Parti dal piano 1.', torreScelta: 'Parti dal piano {piano} o dal piano 1.',
      personaggi: 'Personaggi', azzera: 'Azzera i progressi', indietro: 'Torna al villaggio', annulla: 'Annulla', conferma: 'Conferma',
      chiSeiFatto: 'Entra nella torre come {chi}', chiSeiSalva: 'Salva',
      daDove: 'Da dove parti?', daGuardiano: 'Piano {piano}', daGuardianoTesto: 'Con i buff salvati: {elenco}.', daGuardianoOfferta: 'Devi ancora scegliere il buff raro.', daUno: 'Piano 1', daUnoTesto: 'Da capo, senza buff.',
      perdiBuff: 'Ricominciare dal piano 1?', perdiBuffTesto: 'Perdi per sempre questi buff salvati: {elenco}. Oro, essenza, gear e skill restano.', perdiBuffSi: 'Parti dal piano 1',
      azzeraTitolo: 'Azzerare tutti i progressi?', azzeraTesto: 'Perdi per sempre oro, essenza, gear, skill tree e buff salvati. Nomi e lingua restano.', azzeraSi: 'Cancella tutto',
      nessuno: 'nessuno',
      livello: 'Livello {livello}/{massimo}', ora: 'Ora: {effetti}', prossimo: 'Prossimo: {effetti}', risultato: '{chi}: {prima} → {dopo}',
      compra: 'Compra per {prezzo} oro', manca: '{prezzo} oro, te ne mancano {manca}', preso: 'Completo', posseduto: 'Posseduto', daMettere: 'Prende il posto di: {base}. Si mette in Equipaggiamento.',
      unici: 'Il Re della Cripta lascia {numero} pezzi unici che non sono in vendita. Trovati: {trovati}/{numero}.',
      breve: 'vita {vita}, attacco {attacco}', attributi: 'Vita {vita}, attacco {attacco}, velocità {velocita}', indossato: 'Indossato', lvBreve: 'liv. {livello}',
      sblocca: 'Sblocca per {costo} essenza', mancaEssenza: '{costo} essenza, te ne mancano {manca}', sbloccato: 'Sbloccato', richiede: 'Richiede {nodo}',
      rimborsa: 'Rimborsa tutto (+{essenza} essenza)', rimborsaTesto: 'Il rimborso è completo e gratuito, quando vuoi.',
      guadagni: 'Riportate a casa', oroNemici: 'Oro dai nemici', oroPiani: 'Oro dai piani superati', essenzaCapi: 'Essenza da guardiano e Re', essenzaBuff: 'Essenza dalla vendita dei buff', oroUnici: 'Oro dal Re',
      totale: 'Totale', pezzo: 'Nuovo pezzo unico: {pezzo}', niente: 'Niente, questa volta.', finora: 'Finora in questa run: {oro} oro, {essenza} essenza.',
      salvatiBuff: 'I buff che avevate dopo il guardiano sono al sicuro: potete ripartire dal piano {piano}.',
      nonSalva: 'Questo browser non permette di salvare. Chiudendo la pagina perderai i progressi.',
      illeggibile: 'Il salvataggio precedente non era leggibile e il gioco è ripartito da zero. Una copia del vecchio salvataggio è stata conservata.',
      esporta: 'Salva su file', importa: 'Carica da file',
      riprendi: 'Riprendi la run', riprendiTesto: 'Siete al piano {piano}, con {buff} buff. Quello che compri adesso vale dalla prossima run.',
      abbandona: 'Abbandona la run', abbandonaTitolo: 'Abbandonare questa run?', abbandonaTesto: 'Perdi la run al piano {piano} e i buff presi lì. Oro, essenza e buff salvati dopo il guardiano restano.', abbandonaSi: 'Abbandona',
      drive: 'Collega Google Drive', driveAncora: 'Ricollega Google Drive', driveCollego: 'Collegamento...',
      driveSpento: 'Con Google Drive il gioco salva lì da solo e puoi riprendere su un altro dispositivo. Vede solo il suo salvataggio, non i tuoi file.',
      driveAttivo: 'Autosave su Google Drive attivo. Ultimo salvataggio: {ora}.', driveScaduto: 'Autosave su Google Drive in pausa: ogni tanto Google chiede di ricollegarsi.',
      driveErrore: 'Google Drive non risponde. I progressi sono al sicuro in questo browser e il gioco riproverà.', driveBloccato: 'La finestra di Google non si è aperta o è stata chiusa. Consenti i pop-up e riprova.',
      driveIgnoto: 'Il salvataggio su Google Drive è di una versione più nuova del gioco oppure è rovinato. Non è stato toccato.', driveScegli: 'Su Google Drive c\'è un salvataggio diverso. Ricollegati per scegliere quale tenere.',
      driveCaricato: 'Progressi caricati da Google Drive.', driveQuale: 'Quale salvataggio tieni?', driveQualeTesto: 'Il salvataggio su Google Drive è diverso da quello che hai qui. Quello che non scegli si perde per sempre.',
      suDrive: 'Su Google Drive', tieniDrive: 'Tieni quello di Drive', tieniQui: 'Tieni quello qui', azzeraDrive: 'Si cancella anche il salvataggio su Google Drive.',
      fileTesto: 'I progressi sono salvati in questo browser. Con un file puoi tenerli su Google Drive o portarli su un altro dispositivo.',
      fileCreato: 'File creato: {file}. Per tenerlo su Google Drive, caricalo lì dai download.', fileCondiviso: 'File condiviso: {file}.', fileCaricato: 'Progressi caricati dal file.',
      fileSbagliato: 'Questo file non è un salvataggio che questa versione del gioco sa leggere. Non è cambiato nulla.',
      sostituisci: 'Caricare questo salvataggio?', sostituisciTesto: 'Prende il posto dei progressi che hai ora, per sempre.', sostituisciSi: 'Carica il file',
      nelFile: 'Nel file', adesso: 'Adesso', contenuto: '{valute}. Skill {nodi}/{nodiTotali}, pezzi unici {unici}/{uniciTotali}. Buff salvati: {buff}.', contenutoRun: 'Run in corso al piano {piano}.',
    },
    motivi: { turno: 'Non è il suo turno', punti: 'Punti insufficienti', adesso: 'Non si può usare adesso', aTerra: '{chi} è a terra',
              energia: 'Energia non ancora carica', marchio: 'Nessun nemico marchiato', alleato: 'Già tutti benedetti' },
    stati: { aTerra: 'A terra', guardia: 'Guardia', copertura: 'Copertura', benedetto: 'Benedizione', rischio: 'Può cadere!', marchiato: 'Marchiato', sbilanciato: 'Sbilanciato', fuoco: 'In fiamme {turni}', carico: 'Carico', fase2: 'Fase 2', tu: 'Tu',
             riduzione: 'Danni subiti x{molt}' },
    ui: {
      titolo: 'Prototipo di combattimento', gioco: 'Next Floor',
      chiSei: 'Chi vuoi essere?', chiSeiTesto: 'L\'altra persona è cresciuta con te. Combattete insieme e scegli tu le mosse di tutti.',
      nome: 'Nome', attaccoBase: 'Attacco', abilita: 'Abilità', insieme: 'Ulti, insieme', lingua: 'Lingua', piano: 'Piano {piano}/{totale}', round: 'Round {round}', buff: 'Buff {numero}',
      nessunBuff: 'Nessun buff', velocita: 'Velocità doppia', auto: 'Auto',
      turni: 'Chi agisce ora e le prossime {numero} azioni', punti: 'Punti abilità {punti}/{massimo}', intesa: 'Intesa {livello}/{massimo}', combo: 'Combo! Intesa {livello}: +{percento}% danni per {lui} e {lei}.',
      colpisceTutti: 'Colpisce tutti', passiva: 'Passiva', subira: 'subirà {danno}', soloCura: '+{cura}', curaScudo: '+{cura}, scudo +{scudo}', soloScudo: 'scudo +{scudo}', benedice: '+{percento}% danni', scudo: '(scudo {assorbito})', scudoPerso: 'Scudo −{assorbito}', scudoPreso: 'Scudo +{scudo}', aChi: 'a {chi}', poi: 'poi', protegge: '(protegge {chi})',
      ultiPronta: 'Carica', ultiChiesta: 'Tra un attimo scegli il bersaglio', ultiAuto: 'Con Auto attivo la ulti parte da sola.',
      scegliMossa: 'Tocca a {chi}: scegli una mossa.', primaMossa: 'Prima scegli una mossa qui sotto, poi tocca il nemico.',
      scegliBersaglio: '{mossa}: tocca il nemico da colpire.', scegliAlleato: '{mossa}: tocca un alleato.', nonAlleato: '{mossa}: non su questo alleato.', nonNemico: '{mossa}: questa mossa è per gli alleati.', nonMarchiato: '{mossa}: questo nemico non è marchiato.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} su {bersagli}.', ulti: '{lui} e {lei}: {mossa} su {bersagli}!',
      siMetteDavanti: '{chi} protegge {altro}.', risponde: '{chi}: {mossa} su {bersagli}.', ritardato: 'Il turno di {chi} è ritardato.',
      esplode: '{chi} esplode!', cade: '{chi} è a terra.', furia: 'La Cripta si infuria: danno dei nemici x{molt}. Dopo il round {fine} cadono tutti.', furiaBreve: 'furia x{molt}', crollo: 'Il round {fine} è finito: la Cripta si chiude su di voi.',
      pianoSuperato: 'Piano {piano} superato: scegli un buff', recupero: 'Vita recuperata: {elenco}.',
      guardianoVinto: 'Guardiano sconfitto: scegli un buff raro', fase2: '{chi} si rialza: fase 2!',
      riposo: 'Piano {piano}: riposo', riposoTesto: '{elenco}. Dopo c\'è il boss: scegli una cosa sola.',
      cura: 'Riposa', curaTesto: 'Tutti recuperano il {percento}% della vita.', potenzia: 'Allenati', potenziaTesto: 'Potenzia uno dei tuoi buff.',
      potenziaNo: 'Nessuno dei tuoi buff si può potenziare.', potenziaTitolo: 'Scegli il buff da potenziare', prima: 'Ora: {testo}', dopo: 'Dopo: {testo}', indietro: 'Indietro',
      vittoria: 'La Cripta è superata', riepilogo: 'Round totali: {round}.',
      sconfitta: 'Siete caduti al piano {piano}',
    },
  },
};

// traduci('it', 'skill.affondo.testo', { danno: 34, moltMarchiato: 2 })
// {lui}, {lei} e {chierica} sono i nomi dei personaggi: quelli predefiniti, se chi chiama non ne passa altri
function traduci(lingua, chiave, valori) {
  const nomi = Object.entries(TESTI[lingua].personaggi).map(([id, p]) => [id, p.nome]);
  valori = { ...Object.fromEntries(nomi), ...valori };
  const testo = chiave.split('.').reduce((o, k) => o[k], TESTI[lingua]);
  return testo.replace(/\{(\w+)\}/g, (_, k) =>
    typeof valori[k] === 'number' ? String(valori[k]).replace('.', TESTI[lingua].decimale) : valori[k]);
}

/* =====================================================================
   3. REGOLE: nessun riferimento alla pagina né alla lingua
   ---------------------------------------------------------------------
   Lo stato è un oggetto semplice, copiabile con JSON. Le funzioni lo
   aggiornano e restituiscono un elenco di eventi da mostrare; un evento
   con "cambi" elenca le proprietà cambiate dell'unità "id".
   Fasi: 'avanza' -> chiamare avanza(); 'azione' -> chiamare esegui();
         in entrambe si può anche chiamare lanciaUlti();
         'buff' -> chiamare scegliBuff(); 'riposo' -> chiamare riposa();
         'sconfitta' e 'vittoria': la run è finita.
   I progressi (oro, essenza, gear, nodi, ripartenza) sono un altro oggetto
   semplice. iniziaRun() li legge per creare la run, incassa() vi riporta i
   guadagni: si può chiamare dopo ogni mossa, aggiunge solo ciò che manca.
   ===================================================================== */
function creaRegole(D) {
  const G = D.generali;
  const EPS = 1e-6;

  // --- Utilità ---------------------------------------------------------
  function casuale(s) {                       // generatore con seme: stesso seme, stessa partita
    s.seme = (s.seme + 0x6D2B79F5) | 0;
    let t = s.seme;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const ha = (s, buff) => s.buff.includes(buff);
  const potenziato = (s, id) => s.potenziati.includes(id);
  const valore = (s, id) => (potenziato(s, id) ? { ...D.buff[id], ...D.buff[id].potenziato } : D.buff[id]);
  const vivi = lista => lista.filter(u => u.pv > 0);
  const unita = (s, id) => s.eroi.find(u => u.id === id) || s.nemici.find(u => u.id === id);
  const mossa = id => D.skill[id] || D.ulti[id];
  const protagonista = u => D.personaggi[u.id]?.ruolo === 'protagonista';
  const coppia = s => s.eroi.filter(protagonista);                 // John e Jane: Intesa, combo e ulti sono solo loro
  const healer = s => s.eroi.find(u => D.personaggi[u.id].ruolo === 'healer');
  const intervallo = u => G.durataRound * 100 / u.velocita;
  const puntiMassimi = s => (healer(s) ? G.puntiMassimiInTre : G.puntiMassimi) + (ha(s, 'piuPunti') ? valore(s, 'piuPunti').punti : 0);
  const probCritico = s => G.critProbabilita + (ha(s, 'piuCritico') ? valore(s, 'piuCritico').probabilita : 0);
  const gruppo = s => D.piani[s.piano - 1].gruppi[s.gruppo];
  const haNodo = (s, id) => s.nodi.includes(id);
  const nodo = (s, id, campo, altrimenti) => (haNodo(s, id) ? D.nodi[id][campo] : altrimenti);
  // Quante volte valgono prima di finire o di ricaricarsi
  const usiMarchio = s => nodo(s, 'marchioDoppio', 'usi', 1);
  const usiSbilanciato = s => nodo(s, 'spazzataDoppia', 'colpi', 1);
  const usiBenedizione = s => nodo(s, 'benedizioneDoppia', 'colpi', 1);
  const usiPassiva = (s, id) => ({ guardia: nodo(s, 'guardiaDoppia', 'colpi', 1), copertura: nodo(s, 'coperturaDoppia', 'colpi', 1) }[id] || 0);   // 0: non si ricarica
  const senzaEffetti = { guardia: 0, copertura: 0, scudo: 0, benedetto: 0 };   // quello che un eroe può avere addosso in uno scontro
  const intesaMassima = s => ha(s, 'intesaAlta') ? valore(s, 'intesaAlta').massimo : G.intesaMassima;
  const round = (s, tempo = s.tempo) => Math.max(1, Math.ceil(tempo / G.durataRound - EPS));
  // Di quanto è moltiplicato il danno dei nemici in quel momento
  const furia = (s, tempo = s.tempo) => (healer(s) ? 1 + G.furia.crescita * Math.max(0, round(s, tempo) - G.furia.round + 1) : 1);

  function cambia(ev, u, cambi, tipo = 'stato', extra = {}) {
    Object.assign(u, cambi);
    ev.push({ tipo, id: u.id, cambi, ...extra });
  }
  function cura(ev, u, quanto) {
    const pv = Math.min(u.pvMax, u.pv + quanto);
    if (pv > u.pv) cambia(ev, u, { pv }, 'cura', { valore: pv - u.pv });
  }
  // Cure della Sacerdotessa: quello che supera la vita massima diventa scudo (Grazia)
  const curaLuce = s => D.skill.luce.cura + healer(s).curaLuce;
  const massimoScudo = s => D.passive.grazia.massimo + healer(s).scudoMassimo;
  const grave = u => u.pv < u.pvMax * D.skill.cura.soglia;
  const quantoCura = u => (grave(u) ? D.skill.cura.curaGrave : D.skill.cura.cura);
  function esitoCura(s, u, quanto) {
    const curato = Math.min(quanto, u.pvMax - u.pv);
    return { cura: curato, scudo: Math.max(0, Math.min(massimoScudo(s) - u.scudo, quanto - curato)) };
  }
  function curaConGrazia(s, ev, u, quanto) {
    const { scudo } = esitoCura(s, u, quanto);
    cura(ev, u, quanto);
    if (scudo) cambia(ev, u, { scudo: u.scudo + scudo }, 'scudo', { valore: scudo });
  }
  const piuFeriti = s => vivi(s.eroi).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax).slice(0, nodo(s, 'luceDoppia', 'alleati', 1));
  function cambiaPunti(s, ev, quanti) {
    const prima = s.punti;
    s.punti = Math.max(0, Math.min(puntiMassimi(s), s.punti + quanti));
    if (s.punti !== prima) ev.push({ tipo: 'punti', punti: s.punti });
  }
  function cambiaEnergia(s, ev, quanta) {
    const prima = s.energia;
    s.energia = Math.max(0, Math.min(G.energiaMassima, s.energia + quanta));
    if (s.energia !== prima) ev.push({ tipo: 'energia', energia: s.energia });
  }

  function combo(s, ev) {
    const extra = s.intesa >= intesaMassima(s) ? nodo(s, 'intesaEnergia', 'energia', 0) : 0;
    s.intesa = Math.min(intesaMassima(s), s.intesa + 1);
    ev.push({ tipo: 'combo', intesa: s.intesa });
    cambiaEnergia(s, ev, G.energiaCombo + extra);
    if (ha(s, 'comboCura')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'comboCura').cura);
  }
  const moltVetro = s => (ha(s, 'vetro') ? valore(s, 'vetro').inflitti : 1);
  const moltDanno = s => (1 + s.intesa * G.intesaDanno) * moltVetro(s);   // solo per John e Jane

  // --- Run e piani -----------------------------------------------------
  // p: i progressi. daGuardiano: riparte dal piano e dai buff salvati, se ci sono
  function nuovaRun(seme, p = nuoviProgressi(), daGuardiano = false) {
    const s = { seme: seme | 0, piano: 0, gruppo: 0, buff: [], potenziati: [], offerta: [], ripartenza: null, roundPrecedenti: 0, contatore: 0,
                nemici: [], punti: 0, energia: 0, intesa: 0, basePotenziata: false, tempo: 0, attore: null, fase: 'avanza',
                nodi: [...p.nodi], vinti: { ...p.vinti }, uniciPresi: uniciPresi(p),
                guadagni: { oroNemici: 0, oroPiani: 0, oroUnici: 0, essenzaCapi: 0, essenzaBuff: 0, pezzo: null }, incassato: { oro: 0, essenza: 0 } };
    s.eroi = squadra(p).map(id => {
      const { vita, ...resto } = statistiche(p, id);
      return { id, tipo: id, lato: 'eroi', pv: vita, pvMax: vita, ...senzaEffetti, ...resto };
    });
    if (!daGuardiano || !p.ripartenza) {
      iniziaPiano(s, 1);
      return s;
    }
    const { piano, offerta, ...salvati } = copia(p.ripartenza);
    Object.assign(s, salvati, { ripartenza: copia(p.ripartenza) });
    if (offerta) {                            // il gioco era stato chiuso prima di scegliere il buff raro
      Object.assign(s, { piano: piano - 1, offerta, fase: 'buff' });
      for (const e of s.eroi) e.pvPrima = e.pv;
    } else iniziaPiano(s, piano);
    return s;
  }

  function iniziaPiano(s, numero) {
    s.piano = numero;
    s.nemici = [];
    s.tempo = 0;
    s.attore = null;
    s.punti = G.puntiIniziali;
    s.basePotenziata = false;
    s.secondaVitaUsata = false;
    s.intesa = Math.min(intesaMassima(s), (ha(s, 'intesaIniziale') ? valore(s, 'intesaIniziale').livelli : 0) +
      s.eroi.reduce((t, e) => t + e.intesaIniziale, 0));
    s.offerta = [];
    if (D.piani[numero - 1].riposo) {
      s.fase = 'riposo';
      return;
    }
    s.gruppo = Math.floor(casuale(s) * D.piani[numero - 1].gruppi.length);
    s.fase = 'avanza';
    for (const e of s.eroi) {
      Object.assign(e, senzaEffetti, { attesa: intervallo(e) });
      const { passiva } = D.personaggi[e.id];
      if (usiPassiva(s, passiva)) e[passiva] = usiPassiva(s, passiva);
    }
    for (const tipo of gruppo(s).nemici) creaNemico(s, tipo);
  }

  // Piano di riposo: 'cura' oppure 'potenzia' con l'id di un buff
  const potenziabili = s => s.buff.filter(id => D.buff[id].potenziato && !potenziato(s, id));
  function riposa(s, scelta, id) {
    if (s.fase !== 'riposo') return false;
    if (scelta === 'cura') for (const e of s.eroi) e.pv = Math.min(e.pvMax, e.pv + Math.round(e.pvMax * G.curaRiposo));
    else if (potenziabili(s).includes(id)) s.potenziati.push(id);
    else return false;
    iniziaPiano(s, s.piano + 1);
    return true;
  }

  function creaNemico(s, tipo, evocato = false) {
    const d = D.nemici[tipo], p = gruppo(s);
    const numeroUguali = s.nemici.filter(n => n.tipo === tipo).length;
    const ripetuto = evocato || p.nemici.filter(t => t === tipo).length > 1;
    const pv = Math.round(d.vita * p.vita);
    const n = {
      id: 'n' + (++s.contatore), tipo, lato: 'nemici', evocato,
      lettera: ripetuto ? String.fromCharCode(65 + numeroUguali % 26) : null,   // distingue i nemici uguali
      pv, pvMax: pv, attacco: d.attacco * p.danno, velocita: d.velocita,
      marchiato: 0, sbilanciato: 0, fuoco: 0, inCarica: false, faseDue: false, turni: 0, mira: null,
    };
    n.attesa = intervallo(n);
    scegliMira(s, n);
    s.nemici.push(n);
    return n;
  }

  // --- Ordine dei turni ------------------------------------------------
  function primo(lista) {                     // a parità agiscono prima gli eroi, poi l'ordine in campo
    return lista.reduce((a, b) => (b.attesa < a.attesa - EPS ? b : a));
  }

  function prossimeAzioni(s, quante = G.azioniInBarra) {
    const copia = [...vivi(s.eroi), ...vivi(s.nemici)].map(u => ({
      id: u.id, intervallo: intervallo(u),
      attesa: u.id === s.attore ? intervallo(u) : u.attesa,
    }));
    const ordine = [];
    while (copia.length && ordine.length < quante) {
      const u = primo(copia);
      ordine.push(u.id);
      u.attesa += u.intervallo;
    }
    return ordine;
  }

  // Fa agire la prossima unità; si ferma quando tocca a uno del party
  function avanza(s) {
    const ev = [];
    if (s.fase !== 'avanza') return ev;
    const inCampo = [...vivi(s.eroi), ...vivi(s.nemici)];
    const u = primo(inCampo);
    const dt = u.attesa;
    if (healer(s) && s.tempo + dt > G.furia.fine * G.durataRound + EPS) {
      s.tempo = G.furia.fine * G.durataRound;
      ev.push({ tipo: 'crollo' });
      for (const e of vivi(s.eroi)) cambia(ev, e, { ...senzaEffetti, pv: 0 }, 'morte');
      s.fase = 'sconfitta';
      ev.push({ tipo: 'sconfitta' });
      return ev;
    }
    for (const x of inCampo) x.attesa -= dt;
    const furiaPrima = furia(s);
    s.tempo += dt;
    s.attore = u.id;
    if (furia(s) > furiaPrima) ev.push({ tipo: 'furia', molt: furia(s), fine: G.furia.fine });

    if (u.lato === 'eroi') {
      const passiva = D.personaggi[u.id].passiva;
      if (u[passiva] < usiPassiva(s, passiva)) cambia(ev, u, { [passiva]: usiPassiva(s, passiva) });
      ev.push({ tipo: 'turno', id: u.id });
      s.fase = 'azione';
      return ev;
    }

    ev.push({ tipo: 'turno', id: u.id });
    if (u.fuoco > 0) {
      const resta = u.fuoco - 1;
      infliggi(s, u, G.fuocoDanno, ev, { fuoco: true });
      if (u.pv > 0) cambia(ev, u, { fuoco: resta });
    }
    if (u.pv > 0) azioneNemico(s, u, ev);
    fineTurno(s, u, ev);
    return ev;
  }

  function fineTurno(s, u, ev) {
    u.attesa = intervallo(u);
    s.attore = null;
    if (!vivi(s.nemici).length) return fineScontro(s, ev);
    if (!vivi(s.eroi).length) {
      s.fase = 'sconfitta';
      ev.push({ tipo: 'sconfitta' });
      return;
    }
    s.fase = 'avanza';
  }

  function fineScontro(s, ev) {
    ev.push({ tipo: 'scontroVinto' });
    s.roundPrecedenti += round(s);
    s.tempo = 0;
    s.guadagni.oroPiani += D.guadagni.oroPiani[s.piano - 1];
    if (s.piano >= D.piani.length) {
      premioFinale(s);
      s.fase = 'vittoria';
      return;
    }
    const { recupero } = D.piani[s.piano - 1];
    for (const e of s.eroi) {
      const parte = recupero ?? (e.pv > 0 ? G.recuperoTraPiani : G.ritornoCaduti);
      e.pvPrima = e.pv;
      e.pv = Math.min(e.pvMax, e.pv + Math.round(e.pvMax * parte));
      Object.assign(e, senzaEffetti);
    }
    s.offerta = estraiBuff(s);
    s.fase = 'buff';
    if (D.piani[s.piano - 1].raro) salvaRipartenza(s, [...s.offerta]);
  }
  // offerta: presente finché il buff raro non è stato scelto
  function salvaRipartenza(s, offerta) {
    s.ripartenza = { piano: s.piano + 1, buff: [...s.buff], energia: s.energia, roundPrecedenti: s.roundPrecedenti, ...(offerta && { offerta }) };
  }

  // Battuto il Re: i buff si vendono, la ripartenza si azzera e arriva un pezzo unico, o oro se sono finiti
  function premioFinale(s) {
    for (const id of s.buff) s.guadagni.essenzaBuff += D.guadagni.essenzaBuff[D.buff[id].raro ? 'raro' : 'normale'];
    s.ripartenza = null;
    const restano = unici.filter(id => !s.uniciPresi.includes(id));
    if (restano.length) s.guadagni.pezzo = restano[Math.floor(casuale(s) * restano.length)];
    else s.guadagni.oroUnici += D.guadagni.oroSenzaUnici;
  }
  function premioNemico(s, n) {
    if (n.evocato) return;
    const { oroNemici, essenzaCapi, parteRipetuta } = D.guadagni;
    s.guadagni.oroNemici += oroNemici[n.tipo];
    if (!essenzaCapi[n.tipo]) return;
    s.guadagni.essenzaCapi += Math.round(essenzaCapi[n.tipo] * (s.vinti[n.tipo] ? parteRipetuta : 1));
    s.vinti[n.tipo]++;
  }

  const roundTotali = s =>
    s.roundPrecedenti + (s.fase === 'avanza' || s.fase === 'azione' || s.fase === 'sconfitta' ? round(s) : 0);

  // --- Buff ------------------------------------------------------------
  function estraiBuff(s) {
    const mazzo = Object.keys(D.buff).filter(id =>
      !ha(s, id) && !!D.buff[id].raro === !!D.piani[s.piano - 1].raro && (!D.buff[id].per || s.eroi.some(e => e.id === D.buff[id].per)) &&
      (!D.buff[id].richiede || D.buff[id].richiede.some(b => ha(s, b))));
    const scelti = [];
    while (scelti.length < G.buffOfferti && mazzo.length)
      scelti.push(mazzo.splice(Math.floor(casuale(s) * mazzo.length), 1)[0]);
    return scelti;
  }

  function scegliBuff(s, id) {
    if (s.fase !== 'buff' || !s.offerta.includes(id)) return false;
    s.buff.push(id);
    if (D.piani[s.piano - 1].raro) salvaRipartenza(s);
    iniziaPiano(s, s.piano + 1);
    return true;
  }

  // --- Danni -----------------------------------------------------------
  const evocatiVivi = s => vivi(s.nemici).filter(n => n.evocato).length;
  function riduzione(s, bersaglio) {
    const r = bersaglio.lato === 'nemici' && D.nemici[bersaglio.tipo].riduzioneConEvocati;
    return r && evocatiVivi(s) > 0 ? r : 1;
  }

  function controllaFase(n, ev) {
    const f = n.lato === 'nemici' && D.nemici[n.tipo].fase2;
    if (!f || n.faseDue || n.pv > n.pvMax * f.soglia) return;
    cambia(ev, n, { faseDue: true, inCarica: false, velocita: f.velocita, turni: 0 }, 'fase2');
  }

  // Lo scudo assorbe il danno prima della vita
  function colpito(s, b, danno) {
    const totale = Math.max(1, Math.round(danno * riduzione(s, b))), assorbito = Math.min(b.scudo || 0, totale);
    return { assorbito, perso: totale - assorbito, pv: Math.max(0, b.pv - totale + assorbito) };
  }

  function infliggi(s, b, danno, ev, extra = {}) {
    if (b.pv <= 0) return;
    const { assorbito, perso, pv } = colpito(s, b, danno);
    cambia(ev, b, assorbito ? { pv, scudo: b.scudo - assorbito } : { pv }, 'danno', { valore: perso, assorbito, ...extra });
    if (b.pv > 0) return controllaFase(b, ev);
    if (b.lato === 'eroi') {
      if (ha(s, 'secondaVita') && !s.secondaVitaUsata) {
        s.secondaVitaUsata = true;
        cura(ev, b, Math.round(b.pvMax * valore(s, 'secondaVita').vita));
        return;
      }
      cambia(ev, b, { ...senzaEffetti }, 'morte');
      return;
    }
    ev.push({ tipo: 'morte', id: b.id });
    premioNemico(s, b);
    if (b.marchiato && ha(s, 'puntoMarchiato')) cambiaPunti(s, ev, valore(s, 'puntoMarchiato').punti);
    if (b.fuoco > 0 && ha(s, 'cenere')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'cenere').cura);
    if (b.fuoco > 0 && ha(s, 'esplosione')) {
      ev.push({ tipo: 'esplosione', id: b.id });
      for (const n of vivi(s.nemici)) infliggi(s, n, valore(s, 'esplosione').danno, ev, { esplosione: true });
    }
  }

  // Danno di una skill su un bersaglio, senza critico e senza riduzioni
  function dannoSkill(s, eroe, idSkill, bersaglio) {
    const k = mossa(idSkill);
    if (!k.molt) return 0;
    const benedetti = (k.combinata ? coppia(s) : [eroe]).filter(e => e.benedetto).length;
    let danno = (k.combinata ? coppia(s).reduce((t, e) => t + e.attacco, 0) : eroe.attacco) * k.molt *
      (1 + benedetti * D.skill.benedizione.benedice) *
      (k.combinata ? (1 + s.intesa * G.intesaUlti) * moltVetro(s) *
        (s.intesa >= intesaMassima(s) ? 1 + nodo(s, 'ultiIntesa', 'danno', 0) : 1) : protagonista(eroe) ? moltDanno(s) : 1);
    if (eroe && eroe.scudo > 0 && ha(s, 'scudoForza')) danno *= 1 + valore(s, 'scudoForza').bonus;
    if (bersaglio) {
      if (bersaglio.sbilanciato && eroe && eroe.id === 'lei') danno *= G.moltSbilanciato;
      if (bersaglio.marchiato && k.moltMarchiato) danno *= k.moltMarchiato;
      if (bersaglio.marchiato && idSkill === 'spazzata' && ha(s, 'spazzataForte')) danno *= valore(s, 'spazzataForte').molt;
      if (bersaglio.inCarica && idSkill === 'frecciaGelida' && ha(s, 'geloCarica')) danno *= valore(s, 'geloCarica').molt;
    }
    return danno;
  }
  const dannoPrevisto = (s, idSkill, b) =>
    Math.round(dannoSkill(s, unita(s, s.attore), idSkill, b) * riduzione(s, b));

  // Quello che una mossa farebbe agli alleati: [{ id, cura, scudo } oppure { id, percento }]
  function previstoAlleati(s, idSkill) {
    const k = mossa(idSkill);
    if (k.benedice) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, percento: Math.round(k.benedice * 100) }));
    if (!k.cura) return [];
    return k.bersaglio === 'alleato' ? bersagliValidi(s, idSkill).map(e => ({ id: e.id, ...esitoCura(s, e, quantoCura(e)) }))
      : piuFeriti(s).map(e => ({ id: e.id, ...esitoCura(s, e, curaLuce(s)) }));
  }

  // Dopo una mossa o una ulti benedetta. Le risposte automatiche non consumano la Benedizione
  function consumaBenedizione(s, eroi, ev) {
    for (const e of eroi) if (e.benedetto) {
      cambia(ev, e, { benedetto: e.benedetto - 1 });
      if (ha(s, 'benedizioneEnergia')) cambiaEnergia(s, ev, valore(s, 'benedizioneEnergia').energia);
    }
  }

  function colpoEroe(s, b, danno, ev, incendia = false) {
    const critico = casuale(s) < probCritico(s);
    if (incendia || (critico && ha(s, 'incendio'))) cambia(ev, b, { fuoco: G.fuocoDurata });
    if (critico && ha(s, 'criticoEnergia')) cambiaEnergia(s, ev, valore(s, 'criticoEnergia').energia);
    infliggi(s, b, danno * (critico ? G.critMoltiplicatore : 1), ev, { critico });
  }

  // --- Azioni del party --------------------------------------------------
  // Restituisce il motivo per cui la skill non si può usare (una chiave di TESTI.motivi), oppure null
  function blocco(s, idSkill) {
    const k = D.skill[idSkill], eroe = unita(s, s.attore);
    if (s.fase !== 'azione' || !D.personaggi[eroe.id].skill.includes(idSkill)) return 'turno';
    if (k.costo > s.punti) return 'punti';
    if (k.bersaglio === 'alleato' && !bersagliValidi(s, idSkill).length) return 'alleato';
    return null;
  }
  function bloccoUlti(s, id) {
    const k = D.ulti[id];
    if (s.fase !== 'azione' && s.fase !== 'avanza') return 'adesso';
    if (coppia(s).some(e => e.pv <= 0)) return 'aTerra';
    if (k.energia > s.energia) return 'energia';
    if (!bersagliValidi(s, id).length) return 'marchio';
    return null;
  }

  const colpisceTutti = (s, idSkill) =>
    D.skill[idSkill].bersaglio === 'tutti' || (!!D.skill[idSkill].guadagno && s.basePotenziata);

  function bersagliValidi(s, idSkill) {
    const k = mossa(idSkill);
    if (k.bersaglio === 'alleato')
      return vivi(s.eroi).filter(e => (!k.altrui || e.id !== s.attore) && (!k.benedice || e.benedetto < usiBenedizione(s)));
    return vivi(s.nemici).filter(n => !k.soloMarchiati || n.marchiato);
  }

  function esegui(s, idSkill, idBersaglio) {
    if (blocco(s, idSkill)) return null;
    const k = D.skill[idSkill], eroe = unita(s, s.attore);
    const validi = bersagliValidi(s, idSkill);
    let bersagli = validi;
    if (k.bersaglio !== 'tutti' && !colpisceTutti(s, idSkill)) {
      bersagli = validi.filter(n => n.id === idBersaglio);
      if (!bersagli.length) return null;
    }
    const ev = [];
    ev.push({ tipo: 'azione', id: eroe.id, skill: idSkill, bersagli: bersagli.map(b => b.id) });
    cambiaPunti(s, ev, -k.costo);
    if (protagonista(eroe)) cambiaEnergia(s, ev, k.guadagno ? G.energiaBase + eroe.energiaBase : G.energiaSkill);
    if (k.guadagno) { cambiaPunti(s, ev, k.guadagno); s.basePotenziata = false; }

    if (idSkill === 'marchio' && ha(s, 'doppioMarchio')) {
      const secondo = secondoMarchio(s, bersagli[0]);
      if (secondo) bersagli = [...bersagli, secondo];
    }

    if (k.bersaglio === 'alleato') {
      const [b] = bersagli, eraGrave = grave(b);
      if (k.cura) curaConGrazia(s, ev, b, quantoCura(b));
      if (k.cura && eraGrave) cambiaPunti(s, ev, nodo(s, 'curaPunto', 'punti', 0));
      if (k.benedice) cambia(ev, b, { benedetto: usiBenedizione(s) });
      bersagli = [];
    }

    let puntoFreccia = false;
    for (const b of bersagli) {
      if (b.pv <= 0) continue;                // può essere già morto per un'esplosione
      const sfruttaMarchio = b.marchiato && k.consumaMarchio, sfruttaSbilanciato = b.sbilanciato && eroe.id === 'lei';
      colpoEroe(s, b, dannoSkill(s, eroe, idSkill, b), ev);
      if (sfruttaMarchio || sfruttaSbilanciato) combo(s, ev);
      if (sfruttaSbilanciato && k.guadagno) puntoFreccia = true;
      if (b.pv <= 0) {
        if (idSkill === 'affondo') cambiaPunti(s, ev, nodo(s, 'affondoLetale', 'punti', 0));
        continue;
      }
      if (sfruttaSbilanciato) cambia(ev, b, { sbilanciato: b.sbilanciato - 1 });
      if (k.sbilancia) cambia(ev, b, { sbilanciato: usiSbilanciato(s) });
      if (k.consumaMarchio && b.marchiato) cambia(ev, b, { marchiato: b.marchiato - 1 });
      if (k.marchia) cambia(ev, b, { marchiato: usiMarchio(s) });
      if (k.ritardo) { b.attesa += k.ritardo; ev.push({ tipo: 'ritardo', id: b.id }); }
    }
    if (puntoFreccia) cambiaPunti(s, ev, nodo(s, 'frecciaPunto', 'punti', 0));   // una volta sola, anche se colpisce tutti
    if (k.molt) consumaBenedizione(s, [eroe], ev);
    if (k.molt && k.cura) for (const e of piuFeriti(s)) curaConGrazia(s, ev, e, curaLuce(s));
    if (s.punti === 0 && ha(s, 'baseTotale')) s.basePotenziata = true;
    fineTurno(s, eroe, ev);
    return ev;
  }

  // Fuori turno: chi stava agendo resta di turno e l'ordine non cambia
  function lanciaUlti(s, id, idBersaglio) {
    if (bloccoUlti(s, id)) return null;
    const k = D.ulti[id], b = bersagliValidi(s, id).find(n => n.id === idBersaglio);
    if (!b) return null;
    const ev = [{ tipo: 'ulti', ulti: id, bersagli: [b.id] }];
    cambiaEnergia(s, ev, -k.energia);
    colpoEroe(s, b, dannoSkill(s, null, id, b), ev);
    if (ha(s, 'ultiTotale'))
      for (const n of vivi(s.nemici)) if (n !== b) colpoEroe(s, n, dannoSkill(s, null, id) * valore(s, 'ultiTotale').molt, ev);
    consumaBenedizione(s, coppia(s), ev);
    s.intesa = ha(s, 'intesaResta') ? Math.min(s.intesa, valore(s, 'intesaResta').livelli) : 0;
    ev.push({ tipo: 'intesa', intesa: s.intesa });
    if (b.pv > 0 && k.consumaMarchio) cambia(ev, b, { marchiato: b.marchiato - 1 });
    if (b.pv <= 0 && ha(s, 'ultiEco')) cambiaEnergia(s, ev, valore(s, 'ultiEco').energia);
    if (ha(s, 'curaCombinata')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'curaCombinata').cura);
    if (!vivi(s.nemici).length) {
      s.attore = null;
      fineScontro(s, ev);
    }
    return ev;
  }

  // Il secondo nemico è il successivo in fila, con precedenza a chi non è marchiato
  function secondoMarchio(s, b) {
    const i = s.nemici.indexOf(b);
    const altri = vivi([...s.nemici.slice(i + 1), ...s.nemici.slice(0, i)]);
    return altri.find(n => !n.marchiato) || altri[0];
  }

  // --- Azioni dei nemici -----------------------------------------------
  function scegliMira(s, n) {
    const mira = D.nemici[n.tipo].mira;
    n.mira = mira === 'caso' ? s.eroi[Math.floor(casuale(s) * s.eroi.length)].id : mira;
  }
  function miraAttuale(s, n) {                // se il bersaglio è caduto, passa al primo in piedi
    const b = unita(s, n.mira);
    return b.pv > 0 ? b : vivi(s.eroi)[0] || b;
  }
  function piuFerito(s) {
    return vivi(s.nemici).filter(n => n.pv < n.pvMax).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0];
  }
  function azioneDi(s, n, turno = n.turni) {
    const d = D.nemici[n.tipo], schema = n.faseDue ? d.fase2.schema : d.schema;
    const id = schema[turno % schema.length], a = D.azioniNemici[id];
    const inutile = (a.tipo === 'evoca' && evocatiVivi(s) >= a.massimo) || (a.tipo === 'cura' && !piuFerito(s));
    const scelta = inutile ? a.riserva : id;
    return { id: scelta, ...D.azioniNemici[scelta] };
  }
  // tempo: quando arriverà il colpo
  const dannoNemico = (s, n, a, b, protegge, tempo) =>
    Math.round(n.attacco * a.molt * furia(s, tempo) * (protegge && ha(s, 'baluardo') ? valore(s, 'baluardo').molt : 1) *
      (ha(s, 'vetro') && protagonista(b) ? valore(s, 'vetro').subiti : 1));

  // Cosa farà ogni nemico al suo prossimo turno: id -> intenzione. Si scorre l'ordine dei turni, perché i colpi
  // di chi agisce prima consumano Guardia, scudi e vita. Il danno è quello tolto alla vita, assorbito quello che
  // ferma lo scudo; cade: il bersaglio può cadere. La Guardia si ricarica al turno di John
  function previsioni(s) {
    const finto = { ...s, eroi: s.eroi.map(e => ({ ...e })) }, lui = unita(finto, 'lui'), esiti = {};
    let ricaricata = false, secondaVita = ha(s, 'secondaVita') && !s.secondaVitaUsata;
    for (const n of vivi(s.nemici).sort((a, b) => (Math.abs(a.attesa - b.attesa) < EPS ? 0 : a.attesa - b.attesa))) {
      if (!ricaricata && lui.pv > 0 && n.attesa >= lui.attesa - EPS) { lui.guardia = usiPassiva(s, 'guardia'); ricaricata = true; }
      const a = azioneDi(s, n), mira = miraAttuale(finto, n);
      if (a.tipo === 'evoca') esiti[n.id] = { tipo: 'evoca', azione: a.id, chi: a.chi, danno: 0 };
      else if (a.tipo === 'cura') esiti[n.id] = { tipo: 'cura', azione: a.id, bersaglio: piuFerito(s).id, cura: a.cura, danno: 0 };
      else if (a.tipo === 'carica') {
        const dannoDopo = dannoNemico(s, n, azioneDi(s, n, n.turni + 1), mira, false, s.tempo + n.attesa + intervallo(n));
        esiti[n.id] = { tipo: 'carica', azione: a.id, danno: 0, bersaglio: mira.id, dannoDopo, cade: !secondaVita && dannoDopo >= mira.pv + mira.scudo };
      } else {
        const protegge = mira.id === 'lei' && lui.pv > 0 && lui.guardia > 0, b = protegge ? lui : mira;
        const { assorbito, perso, pv } = colpito(s, b, dannoNemico(s, n, a, b, protegge, s.tempo + n.attesa));
        const bruciato = n.fuoco > 0 && n.pv <= colpito(s, n, G.fuocoDanno).perso;   // muore prima di colpire
        esiti[n.id] = { tipo: 'colpo', azione: a.id, danno: perso, assorbito, bersaglio: b.id, alPostoDi: protegge ? mira.id : null,
                        cade: !bruciato && pv <= 0 && !secondaVita };
        if (bruciato) continue;
        if (protegge) lui.guardia--;
        Object.assign(b, { pv, scudo: b.scudo - assorbito });
        if (pv <= 0 && secondaVita) {
          secondaVita = false;
          b.pv = Math.round(b.pvMax * valore(s, 'secondaVita').vita);
        }
      }
    }
    return esiti;
  }
  const intenzione = (s, n) => previsioni(s)[n.id];

  function azioneNemico(s, n, ev) {
    const a = azioneDi(s, n);
    n.turni++;
    if (a.tipo === 'carica') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, chi: a.chi, bersagli: [] });
      cambia(ev, n, { inCarica: true });
      return;                                 // la mira resta quella già mostrata
    }
    if (a.tipo === 'evoca') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, chi: a.chi, bersagli: [] });
      const nuovo = creaNemico(s, a.chi, true);
      ev.push({ tipo: 'evocato', id: nuovo.id, unita: { ...nuovo } });
      return;
    }

    if (a.tipo === 'cura') {
      const ferito = piuFerito(s);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, curato: ferito.id, bersagli: [] });
      cura(ev, ferito, a.cura);
      return;
    }

    const mira = miraAttuale(s, n);
    const lui = unita(s, 'lui'), lei = unita(s, 'lei');
    const protegge = mira === lei && lui.pv > 0 && lui.guardia > 0;
    const b = protegge ? lui : mira;
    ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [b.id], alPostoDi: protegge ? mira.id : null });
    if (n.inCarica) cambia(ev, n, { inCarica: false });
    if (protegge) cambia(ev, lui, { guardia: lui.guardia - 1 });
    const scudoPrima = b.scudo;
    infliggi(s, b, dannoNemico(s, n, a, b, protegge, s.tempo), ev);
    if (a.rubaPunti) cambiaPunti(s, ev, -a.rubaPunti);
    if (protagonista(b)) cambiaEnergia(s, ev, G.energiaColpoSubito);

    if (scudoPrima && ha(s, 'scudoSpine')) infliggi(s, n, valore(s, 'scudoSpine').danno, ev);
    if (protegge && lui.pv > 0 && n.pv > 0 && ha(s, 'contrattacco')) {
      ev.push({ tipo: 'risposta', id: 'lui', risposta: 'contrattacco', bersagli: [n.id] });
      colpoEroe(s, n, lui.attacco * valore(s, 'contrattacco').molt * moltDanno(s), ev);
    }
    if (b === lui && lei.pv > 0 && lei.copertura && n.pv > 0) {
      ev.push({ tipo: 'risposta', id: 'lei', risposta: 'copertura', bersagli: [n.id] });
      cambia(ev, lei, { copertura: lei.copertura - 1 });
      colpoEroe(s, n, lei.attacco * D.passive.copertura.molt * moltDanno(s), ev, ha(s, 'frecceFuoco'));
    }
    scegliMira(s, n);
  }

  // --- Auto ------------------------------------------------------------
  // Gioca in modo sensato ma non perfetto: prepara con Jane, conclude con John
  function sceltaAutomatica(s) {
    const eroe = unita(s, s.attore), nemici = vivi(s.nemici);
    const puo = id => !blocco(s, id);
    const base = D.personaggi[eroe.id].skill[0];
    const piuDebole = [...nemici].sort((a, b) =>
      a.pv / riduzione(s, a) - b.pv / riduzione(s, b))[0];
    const piuForte = [...nemici].sort((a, b) =>
      b.pv * riduzione(s, b) - a.pv * riduzione(s, a))[0];
    const usa = (skill, b) => ({ skill, bersaglio: b ? b.id : null });
    const conclude = id => bersagliValidi(s, id).filter(n => dannoPrevisto(s, id, n) >= n.pv)
      .sort((a, b) => b.pv - a.pv)[0];
    const marchiati = nemici.filter(n => n.marchiato).sort((a, b) => b.pv - a.pv);

    // Healer: prima chi rischia, poi il colpo che uccide, chi è ferito, la Benedizione per chi conclude
    if (D.personaggi[eroe.id].ruolo === 'healer') {
      const rischia = Object.values(previsioni(s)).filter(i => i.cade).map(i => i.bersaglio);
      const feriti = vivi(s.eroi).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax);
      const urgente = feriti.find(e => rischia.includes(e.id)) || feriti.find(grave);
      if (urgente && puo('cura')) return usa('cura', urgente);
      if (conclude(base)) return usa(base, conclude(base));
      if (s.punti >= 2 && puo('cura') && feriti[0].pv < feriti[0].pvMax * 0.6) return usa('cura', feriti[0]);
      const pronto = puo('benedizione') && bersagliValidi(s, 'benedizione').find(e => e.id === 'lui');
      if (s.punti >= 2 && marchiati.length && pronto) return usa('benedizione', pronto);
      return usa(base, piuDebole);
    }

    if (conclude(base)) return usa(base, conclude(base));

    if (eroe.id === 'lui') {
      if (puo('affondo') && marchiati.length) return usa('affondo', marchiati[0]);
      if (puo('affondo') && conclude('affondo')) return usa('affondo', conclude('affondo'));
      if (puo('spazzata') && nemici.length >= 2 && !nemici.some(n => n.sbilanciato)) return usa('spazzata');
      return usa(base, piuDebole);
    }

    const carico = nemici.find(n => n.inCarica && n.attesa < intervallo(eroe));
    if (carico && puo('frecciaGelida')) return usa('frecciaGelida', carico);
    if (!marchiati.length && puo('marchio') && piuForte.pv > eroe.attacco * 2) return usa('marchio', piuForte);
    return usa(base, nemici.find(n => n.sbilanciato) || piuDebole);
  }

  // L'auto lancia la ulti sul marchiato più resistente, se un Affondo non basterebbe. Restituisce null se conviene aspettare
  function ultiAutomatica(s) {
    for (const id of Object.keys(D.ulti)) {
      if (bloccoUlti(s, id)) continue;
      const b = bersagliValidi(s, id).sort((x, y) => dannoPrevisto(s, id, y) - dannoPrevisto(s, id, x) || y.pv - x.pv)[0];
      if (b.pv > dannoSkill(s, unita(s, 'lui'), 'affondo', b) * riduzione(s, b)) return { ulti: id, bersaglio: b.id };
    }
    return null;
  }

  // --- Numeri da mostrare nelle descrizioni ----------------------------
  function valoriSkill(s, idEroe, idSkill) {
    const k = D.skill[idSkill], eroe = unita(s, idEroe);
    return { ...G, ...k, ...valoriNodo(nodoDi(s, idSkill)), danno: Math.round(dannoSkill(s, eroe, idSkill)),
             percento: Math.round((k.benedice || 0) * 100), percentoSoglia: Math.round((k.soglia || 0) * 100), ...(idSkill === 'luce' && { cura: curaLuce(s) }) };
  }
  // Il nodo sbloccato che cambia una mossa o una passiva, se c'è
  const nodoDi = (s, id) => s.nodi.find(n => D.nodi[n].cambia === id);
  const valoriNodo = id => (id ? { ...D.nodi[id], percento: Math.round((D.nodi[id].danno || 0) * 100), percentoSoglia: Math.round(D.skill.cura.soglia * 100) } : {});
  const valoriPassiva = (s, idEroe, id) => ({ ...valoriNodo(nodoDi(s, id)), danno: Math.round(unita(s, idEroe).attacco * (D.passive[id].molt || 0) * moltDanno(s)), ...(id === 'grazia' && { massimo: massimoScudo(s) }) });
  const valoriUlti = (s, id) => ({ ...valoriNodo(nodoDi(s, id)), danno: Math.round(dannoSkill(s, null, id)) });
  function valoriBuff(s, id, conPotenziamento = potenziato(s, id)) {
    const v = { ...G, ...D.buff[id], ...(conPotenziamento ? D.buff[id].potenziato : {}) };
    return { ...v, percento: Math.round((v.probabilita || 0) * 100), percentoBonus: Math.round((v.bonus || 0) * 100), percentoVita: Math.round((v.vita || 0) * 100) };
  }

  // --- Progressi permanenti ----------------------------------------------
  const copia = x => JSON.parse(JSON.stringify(x));
  const unici = Object.keys(D.gear).filter(id => D.gear[id].unico);
  const uniciPresi = p => unici.filter(id => p.gear[id]);
  const gearIniziale = (eroe, slot) => Object.keys(D.gear).find(id => D.gear[id].iniziale && D.gear[id].slot === slot && D.gear[id].per === eroe);
  // gear: id -> livello (0 = non comprato). equip: eroe -> slot -> id.
  // reclute: chi si è unito. healer: quale recluta è nel party, null finché non ce n'è una
  function nuoviProgressi() {
    return {
      oro: 0, essenza: 0, nodi: [], ripartenza: null, reclute: [], healer: null,
      vinti: Object.fromEntries(Object.keys(D.guadagni.essenzaCapi).map(id => [id, 0])),
      gear: Object.fromEntries(Object.keys(D.gear).map(id => [id, 0])),
      equip: Object.fromEntries(Object.keys(D.personaggi).map(e => [e, { arma: gearIniziale(e, 'arma'), armatura: gearIniziale(e, 'armatura') }])),
    };
  }
  // --- Reclute: chi va nella torre e chi si unisce ---
  const idProtagonisti = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo === 'protagonista');
  const idReclute = Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo === 'healer');
  const squadra = p => [...idProtagonisti, ...(p.healer ? [p.healer] : [])];
  // Vale per un personaggio e per un ramo dello skill tree
  const disponibile = (p, id) => !idReclute.includes(id) || p.reclute.includes(id);
  // "vinti" conta il Re appena cade, anche se poi i suoi evocati fanno perdere lo scontro. Il pezzo unico
  // arriva invece solo a torre finita, dalla prima volta: serve quello perché la recluta si unisca
  const reclutaInArrivo = p => (uniciPresi(p).length && idReclute.find(id => !p.reclute.includes(id) && p.vinti[D.personaggi[id].arrivo] > 0)) || null;
  function accogli(p, id) {                   // la prima recluta entra subito nel party
    if (reclutaInArrivo(p) !== id) return false;
    p.reclute.push(id);
    p.healer ??= id;
    return true;
  }
  function scegliHealer(p, id) {
    if (!p.reclute.includes(id)) return false;
    p.healer = id;
    return true;
  }

  const possiede = (p, id) => D.gear[id].iniziale || p.gear[id] > 0;
  const effettiGear = (id, livello) => { const { prezzo, ...effetti } = D.gear[id].livelli[livello - 1] || {}; return effetti; };

  // Vita, attacco e bonus di un personaggio con quello che indossa
  function statistiche(p, eroe) {
    const base = D.personaggi[eroe], tot = { attacco: 0, vita: 0, moltAttacco: 1, moltVita: 1, energiaBase: 0, intesaIniziale: 0, curaLuce: 0, scudoMassimo: 0 };
    for (const id of Object.values(p.equip[eroe]))
      for (const [k, v] of Object.entries(effettiGear(id, p.gear[id]))) tot[k] = k.startsWith('molt') ? tot[k] * v : tot[k] + v;
    return { vita: Math.round((base.vita + tot.vita) * tot.moltVita), attacco: Math.round((base.attacco + tot.attacco) * tot.moltAttacco),
             velocita: base.velocita, energiaBase: tot.energiaBase, intesaIniziale: tot.intesaIniziale, curaLuce: tot.curaLuce, scudoMassimo: tot.scudoMassimo };
  }

  // Il prossimo livello acquistabile, oppure null
  const prossimoLivello = (p, id) => (D.gear[id].unico ? null : D.gear[id].livelli[p.gear[id]] || null);
  function compra(p, id) {
    const l = prossimoLivello(p, id);
    if (!l || p.oro < l.prezzo || !disponibile(p, D.gear[id].per)) return false;
    p.oro -= l.prezzo;
    p.gear[id]++;
    return true;
  }
  function equipaggia(p, id) {
    const { slot, per } = D.gear[id];
    if (!possiede(p, id)) return false;
    p.equip[per][slot] = id;
    return true;
  }

  const ramo = nome => Object.keys(D.nodi).filter(id => D.nodi[id].ramo === nome);
  function nodoPrecedente(id) {
    const r = ramo(D.nodi[id].ramo);
    return r[r.indexOf(id) - 1] || null;
  }
  function sblocca(p, id) {
    const prima = nodoPrecedente(id);
    if (!disponibile(p, D.nodi[id].ramo) || p.nodi.includes(id) || p.essenza < D.nodi[id].costo || (prima && !p.nodi.includes(prima))) return false;
    p.essenza -= D.nodi[id].costo;
    p.nodi.push(id);
    return true;
  }
  const valoreNodi = p => p.nodi.reduce((t, id) => t + D.nodi[id].costo, 0);
  function rimborsa(p) {
    p.essenza += valoreNodi(p);
    p.nodi = [];
  }

  // Ripartire dal piano 1 cancella i buff salvati
  function iniziaRun(p, seme, daGuardiano = false) {
    if (!daGuardiano) p.ripartenza = null;
    return nuovaRun(seme, p, daGuardiano);
  }
  const totaleGuadagni = s => ({ oro: s.guadagni.oroNemici + s.guadagni.oroPiani + s.guadagni.oroUnici, essenza: s.guadagni.essenzaCapi + s.guadagni.essenzaBuff });
  function incassa(p, s) {
    const tot = totaleGuadagni(s);
    p.oro += tot.oro - s.incassato.oro;
    p.essenza += tot.essenza - s.incassato.essenza;
    s.incassato = tot;
    if (s.guadagni.pezzo) p.gear[s.guadagni.pezzo] = 1;
    p.vinti = { ...s.vinti };
    p.ripartenza = s.ripartenza && copia(s.ripartenza);
  }

  // --- Salvataggio: testo <-> progressi, senza sapere dove viene conservato
  const scriviSalvataggio = (p, altro = {}, run = null) => JSON.stringify({ versione: D.versioneSalvataggio, ...altro, progressi: p, run: inCorso(run) ? run : null });
  // Una run è riprendibile se ha la stessa forma di una nuova e conosce solo id esistenti; altrimenti null.
  // Resta con il party con cui era partita, anche se nel frattempo si è unita una recluta
  const FASI_IN_CORSO = ['avanza', 'azione', 'buff', 'riposo'];
  const inCorso = s => !!s && FASI_IN_CORSO.includes(s.fase);
  function leggiRun(r, p) {
    try {
      const s = copia(r), compagno = s.eroi[idProtagonisti.length]?.id ?? null;
      if (compagno && !p.reclute.includes(compagno)) return null;
      const modello = nuovaRun(0, { ...p, healer: compagno }), piano = D.piani[s.piano - 1];
      const tipo = x => (Array.isArray(x) ? 'lista' : x === null ? 'null' : typeof x);
      const simile = (x, m, liberi) => Object.keys(m).every(k => liberi.includes(k) || tipo(x[k]) === tipo(m[k]));
      const noti = (lista, dove) => lista.every(id => Object.hasOwn(dove, id));
      const lotta = s.fase === 'avanza' || s.fase === 'azione';
      const valida = inCorso(s) && !!piano && simile(s, modello, ['attore', 'ripartenza']) &&
        noti(s.buff, D.buff) && noti(s.potenziati, D.buff) && noti(s.offerta, D.buff) && noti(s.nodi, D.nodi) &&
        simile(s.guadagni, modello.guadagni, ['pezzo']) && s.guadagni.pezzo === null && simile(s.incassato, modello.incassato, []) && simile(s.vinti, modello.vinti, []) &&
        s.eroi.length === modello.eroi.length && s.eroi.every((e, i) => e.id === modello.eroi[i].id && simile(e, modello.eroi[i], [])) &&
        s.nemici.every(n => Object.hasOwn(D.nemici, n.tipo) && simile(n, modello.nemici[0], ['lettera']) && modello.eroi.some(e => e.id === n.mira)) &&
        (s.fase === 'riposo') === !!piano.riposo && (s.fase !== 'buff' || s.offerta.length > 0) &&
        (!lotta || (!!piano.gruppi?.[s.gruppo] && vivi(s.eroi).length > 0 && vivi(s.nemici).length > 0)) &&
        (s.fase === 'azione' ? vivi(s.eroi).some(e => e.id === s.attore) : true);
      if (!valida) return null;
      s.ripartenza = copia(p.ripartenza);     // è la stessa dei progressi, già controllata
      if (lotta) for (const n of vivi(s.nemici)) intenzione(s, n);
      return s;
    } catch {
      return null;
    }
  }

  // Da ogni versione alla successiva
  const conversioni = {
    1: v => ({ ...v, reclute: [], healer: null, equip: { ...v.equip, chierica: nuoviProgressi().equip.chierica } }),   // la 2 aggiunge le reclute
  };
  const conversioniRun = {
    1: s => ({ ...s, eroi: s.eroi.map(e => ({ scudo: 0, benedetto: 0, curaLuce: 0, scudoMassimo: 0, ...e })) }),
  };
  // Restituisce { progressi, altro, run }, oppure null se il testo è rovinato o di una versione sconosciuta.
  // run è la run in corso, o null se non c'è o non si può riprendere: i progressi restano validi.
  // convertito: c'è solo se il testo era di una versione precedente
  function leggiSalvataggio(testo) {
    try {
      let { versione, progressi: v, run, ...altro } = JSON.parse(testo);
      const convertito = versione < D.versioneSalvataggio;
      for (; versione < D.versioneSalvataggio; versione++) {
        v = conversioni[versione](v);
        try { run = run && conversioniRun[versione](run); } catch { run = null; }
      }
      if (versione !== D.versioneSalvataggio) return null;
      const intero = (n, max = Number.MAX_SAFE_INTEGER) => {
        if (!Number.isInteger(n) || n < 0 || n > max) throw new Error('numero non valido');
        return n;
      };
      const noti = (lista, dove) => {
        if (!Array.isArray(lista) || new Set(lista).size !== lista.length || !lista.every(id => Object.hasOwn(dove, id))) throw new Error('id sconosciuto');
        return [...lista];
      };
      const p = nuoviProgressi();
      p.oro = intero(v.oro);
      p.essenza = intero(v.essenza);
      for (const id of Object.keys(p.gear)) p.gear[id] = intero(v.gear[id] ?? 0, D.gear[id].livelli.length);
      p.nodi = noti(v.nodi, D.nodi);
      if (p.nodi.some(id => nodoPrecedente(id) && !p.nodi.includes(nodoPrecedente(id)))) throw new Error('nodo senza il precedente');
      for (const id of Object.keys(p.vinti)) p.vinti[id] = intero(v.vinti[id] ?? 0);
      for (const e of Object.keys(p.equip)) for (const slot of Object.keys(p.equip[e])) {
        const id = v.equip[e][slot];
        if (Object.hasOwn(D.gear, id) && D.gear[id].slot === slot && D.gear[id].per === e) equipaggia(p, id);
      }
      p.reclute = noti(v.reclute, Object.fromEntries(idReclute.map(id => [id, true])));
      if (v.healer !== null && !p.reclute.includes(v.healer)) throw new Error('healer non reclutato');
      p.healer = v.healer;
      if (v.ripartenza) {
        const { piano, buff, energia, roundPrecedenti, offerta } = v.ripartenza;
        if (!D.piani[piano - 2]?.raro) throw new Error('piano non valido');
        p.ripartenza = { piano, buff: noti(buff, D.buff), energia: intero(energia, G.energiaMassima), roundPrecedenti: intero(roundPrecedenti),
                         ...(offerta && { offerta: noti(offerta, D.buff) }) };
      }
      return { progressi: p, altro, run: run ? leggiRun(run, p) : null, ...(convertito && { convertito }) };
    } catch {
      return null;
    }
  }

  return { nuoviProgressi, squadra, disponibile, reclutaInArrivo, accogli, scegliHealer, coppia, previsioni, previstoAlleati, gearIniziale, possiede, statistiche, effettiGear, prossimoLivello, compra, equipaggia, ramo, nodoPrecedente, sblocca, valoreNodi, rimborsa,
           iniziaRun, incassa, totaleGuadagni, inCorso, scriviSalvataggio, leggiSalvataggio, nodoDi, valoriNodo, unici, uniciPresi,
           nuovaRun, riposa, potenziabili, intesaMassima, avanza, esegui, lanciaUlti, bloccoUlti, ultiAutomatica, scegliBuff, sceltaAutomatica, prossimeAzioni, intenzione, blocco,
           bersagliValidi, colpisceTutti, dannoPrevisto, puntiMassimi, round, furia, roundTotali,
           valoriSkill, valoriPassiva, valoriUlti, valoriBuff, unita, vivi };
}
const Regole = creaRegole(DATI);
