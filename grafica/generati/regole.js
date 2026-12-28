// File generato da prototipo/index.html: non modificarlo a mano. Si rifà con: node grafica/strumenti/genera.js
/* =====================================================================
   1. DATI: i numeri da ritoccare sono tutti qui
   ===================================================================== */
const DATI = {

  generali: {
    puntiIniziali: 2,          // punti abilità all'inizio di ogni scontro
    puntiMassimi: 3,
    energiaMassima: 100,       // l'energia serve per la ulti, è condivisa e resta tra un piano e l'altro
    energiaBase: 10,           // guadagno per ogni attacco base
    energiaSkill: 15,          // guadagno per ogni skill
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
  },

  // Il danno di ogni colpo è: attacco x molt
  personaggi: {
    lui: { vita: 120, attacco: 20, velocita: 100, colore: '#b9482f',
           skill: ['fendente', 'affondo', 'spazzata'], passiva: 'guardia' },
    lei: { vita: 80,  attacco: 16, velocita: 120, colore: '#99640c',
           skill: ['freccia', 'marchio', 'frecciaGelida'], passiva: 'copertura' },
  },

  // skill: la prima è l'attacco base. bersaglio: 'nemico' (se ne sceglie uno) oppure 'tutti'
  skill: {
    fendente:  { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    affondo:   { costo: 1, bersaglio: 'nemico', molt: 1.7, moltMarchiato: 2, consumaMarchio: true },
    spazzata:  { costo: 1, bersaglio: 'tutti', molt: 1.0, sbilancia: true },

    freccia:       { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    marchio:       { costo: 1, bersaglio: 'nemico', molt: 0.5, marchia: true },
    frecciaGelida: { costo: 1, bersaglio: 'nemico', molt: 1.25, ritardo: 40 },   // ritardo: 100 = un round intero
  },

  // Scattano da sole una volta, poi si ricaricano all'inizio del turno di chi le possiede
  passive: {
    guardia:   {},
    copertura: { molt: 0.6 },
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
      { nemici: ['guardiano'],                         vita: 1.0, danno: 1.0 },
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
  // richiede: il buff esce solo se si ha già almeno uno di quelli indicati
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
    piuPunti:       { massimo: 4, potenziato: { massimo: 5 } },
    baluardo:       { molt: 0.5, potenziato: { molt: 0.25 } },
    frecceFuoco:    {},
    spazzataForte:  { molt: 1.75, potenziato: { molt: 2.5 } },
    criticoEnergia: { energia: 8, potenziato: { energia: 15 } },
    ultiEco:        { energia: 40, potenziato: { energia: 70 } },
    cenere:         { cura: 8, potenziato: { cura: 16 }, richiede: ['incendio', 'frecceFuoco'] },
    intesaIniziale: { livelli: 2, potenziato: { livelli: 4 } },
    comboCura:      { cura: 6, potenziato: { cura: 11 } },

    ultiTotale:     { raro: true, molt: 0.5, potenziato: { molt: 1 } },
    vetro:          { raro: true, inflitti: 1.5, subiti: 1.5, potenziato: { inflitti: 1.8 } },
    intesaAlta:     { raro: true, massimo: 8, potenziato: { massimo: 10 } },
    intesaResta:    { raro: true, livelli: 3, potenziato: { livelli: 5 } },
    secondaVita:    { raro: true, vita: 0.4, potenziato: { vita: 0.8 } },
  },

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
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' } },
    skill: {
      fendente:      { nome: 'Slash', testo: '{danno} damage.' },
      affondo:       { nome: 'Lunge', testo: '{danno} damage, x{moltMarchiato} if marked. Uses up the mark.' },
      spazzata:      { nome: 'Sweep', testo: '{danno} damage to all enemies and staggers them: {lei}\'s next hit on each deals x{moltSbilanciato}.' },
      freccia:       { nome: 'Arrow', testo: '{danno} damage.' },
      marchio:       { nome: 'Mark', testo: '{danno} damage and marks the target.' },
      frecciaGelida: { nome: 'Frost Arrow', testo: '{danno} damage and delays its turn.' },
    },
    passive: {
      guardia:   { nome: 'Guard', testo: 'Takes the first hit aimed at {lei}. Recharges on his turn.' },
      copertura: { nome: 'Cover', testo: 'Once per turn, answers a hit on {lui} for {danno} damage.' },
    },
    ulti: { fuocoIncrociato: { nome: 'Crossfire', testo: '{danno} damage to a marked enemy, at any time. Uses up the mark and all Sync.' } },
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
      curaCombinata:  { nome: 'Healing Fire', testo: 'Crossfire heals both for {cura}.' },
      piuCritico:     { nome: 'Keen Eye', testo: '+{percento}% critical hit chance.' },
      piuPunti:       { nome: 'Reserve', testo: 'Maximum skill points go up to {massimo}.' },
      baluardo:       { nome: 'Bulwark', testo: 'When {lui} protects {lei}, he takes x{molt} damage.' },
      frecceFuoco:    { nome: 'Fire Arrows', testo: 'Cover arrows ignite the target: {fuocoDanno} damage at the start of its turn, for {fuocoDurata} turns.' },
      spazzataForte:  { nome: 'Harvest', testo: 'Sweep deals x{molt} damage to marked enemies, without using up the mark.' },
      criticoEnergia: { nome: 'Adrenaline', testo: 'Critical hits give {energia} energy.' },
      ultiEco:        { nome: 'Echo', testo: 'If Crossfire kills, you get {energia} energy back.' },
      cenere:         { nome: 'Warm Ashes', testo: 'When a burning enemy dies, both heal for {cura}.' },
      intesaIniziale: { nome: 'In Step', testo: 'Every fight starts with {livelli} Sync.' },
      comboCura:      { nome: 'Side by Side', testo: 'Each combo heals both for {cura}.' },
      ultiTotale:     { nome: 'Rain of Fire', testo: 'Crossfire also hits all the other enemies for x{molt} damage.' },
      vetro:          { nome: 'Glass Soul', testo: '{lui} and {lei} deal x{inflitti} damage and take x{subiti}.' },
      intesaAlta:     { nome: 'Perfect Sync', testo: 'Maximum Sync goes up to {massimo}.' },
      intesaResta:    { nome: 'Unbroken', testo: 'After Crossfire you keep up to {livelli} Sync.' },
      secondaVita:    { nome: 'Not Today', testo: 'Once per floor, whoever would fall stays up with {percentoVita}% health.' },
    },
    motivi: { turno: 'Not their turn', punti: 'Not enough points', adesso: 'Not available right now', aTerra: '{chi} is down',
              energia: 'Not charged yet', marchio: 'No marked enemy' },
    stati: { aTerra: 'Down', guardia: 'Guard', copertura: 'Cover', marchiato: 'Marked', sbilanciato: 'Staggered', fuoco: 'Burning {turni}', carico: 'Charged', fase2: 'Phase 2', tu: 'You',
             riduzione: 'Damage taken x{molt}' },
    ui: {
      titolo: 'Combat prototype', gioco: 'Next Floor',
      chiSei: 'Who are you?', chiSeiTesto: 'The other one is your childhood friend. You fight together and choose the moves for both.',
      nome: 'Name', statistiche: 'Health {vita}, attack {attacco}, speed {velocita}', attaccoBase: 'Attack', abilita: 'Skill', insieme: 'Ultimate, together', inizia: 'Start as {chi}', lingua: 'Language', piano: 'Floor {piano}/{totale}', round: 'Round {round}', buff: 'Buffs {numero}',
      nessunBuff: 'No buffs', velocita: 'Double speed', auto: 'Auto', autoNo: 'Not available against guardians and bosses',
      turni: 'Who acts now and the next {numero} actions', punti: 'Skill points {punti}/{massimo}', intesa: 'Sync {livello}/{massimo}', combo: 'Combo! Sync {livello}: +{percento}% damage for both.',
      colpisceTutti: 'Hits everyone', passiva: 'Passive', subira: 'takes {danno}', aChi: 'to {chi}', poi: 'then', protegge: '(protects {chi})',
      ultiPronta: 'Ready', ultiChiesta: 'Pick the target in a moment', ultiAuto: 'With Auto on, the ultimate fires by itself.',
      scegliMossa: '{chi}: choose a move.', primaMossa: 'First choose a move below, then tap the enemy.',
      scegliBersaglio: '{mossa}: tap the enemy to hit.', nonMarchiato: '{mossa}: this enemy is not marked.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} on {bersagli}.', ulti: '{lui} and {lei}: {mossa} on {bersagli}!',
      siMetteDavanti: '{chi} protects {altro}.', risponde: '{chi}: {mossa} on {bersagli}.', ritardato: "{chi}'s turn is delayed.",
      esplode: '{chi} explodes!', cade: '{chi}: down.',
      pianoSuperato: 'Floor {piano} cleared: choose a buff', recupero: 'Health recovered: {elenco}.',
      guardianoVinto: 'Guardian defeated: choose a rare buff', fase2: '{chi} rises again: phase 2!',
      riposo: 'Floor {piano}: rest', riposoTesto: '{lui} {pvLui}, {lei} {pvLei}. The boss is next: choose one.',
      cura: 'Rest', curaTesto: 'Both recover {percento}% of their health.', potenzia: 'Train', potenziaTesto: 'Upgrade one of your buffs.',
      potenziaNo: 'None of your buffs can be upgraded.', potenziaTitolo: 'Choose the buff to upgrade', prima: 'Now: {testo}', dopo: 'After: {testo}', indietro: 'Back',
      vittoria: 'The Crypt is cleared', riepilogo: 'Total rounds: {round}. Buffs taken:', nuovaRun: 'New run',
      sconfitta: 'You fell on floor {piano}', ripartenza: 'You start again from floor 1, with no buffs.', riparti: 'Restart from floor {piano}',
      ripartenzaGuardiano: 'You start again from floor {piano}, with the buffs you had after the guardian.',
    },
  },

  it: {
    sigla: 'IT', decimale: ',',
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' } },
    skill: {
      fendente:      { nome: 'Fendente', testo: '{danno} danni.' },
      affondo:       { nome: 'Affondo', testo: '{danno} danni, x{moltMarchiato} se è marchiato. Consuma il marchio.' },
      spazzata:      { nome: 'Spazzata', testo: '{danno} danni a tutti e li sbilancia: il prossimo colpo di {lei} su ognuno fa x{moltSbilanciato}.' },
      freccia:       { nome: 'Freccia', testo: '{danno} danni.' },
      marchio:       { nome: 'Marchio', testo: '{danno} danni e marchia il bersaglio.' },
      frecciaGelida: { nome: 'Freccia gelida', testo: '{danno} danni e ritarda il suo turno.' },
    },
    passive: {
      guardia:   { nome: 'Guardia', testo: 'Subisce lui il primo colpo diretto a {lei}. Si ricarica al suo turno.' },
      copertura: { nome: 'Copertura', testo: 'Una volta per turno risponde a un colpo su {lui} con {danno} danni.' },
    },
    ulti: { fuocoIncrociato: { nome: 'Fuoco incrociato', testo: '{danno} danni a un marchiato, in qualsiasi momento. Consuma il marchio e tutta l\'Intesa.' } },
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
      curaCombinata:  { nome: 'Fuoco che cura', testo: 'Fuoco incrociato cura entrambi di {cura}.' },
      piuCritico:     { nome: 'Occhio fino', testo: '+{percento}% di probabilità di critico.' },
      piuPunti:       { nome: 'Riserva', testo: 'Il massimo di punti abilità sale a {massimo}.' },
      baluardo:       { nome: 'Baluardo', testo: 'Quando {lui} protegge {lei}, subisce danni x{molt}.' },
      frecceFuoco:    { nome: 'Frecce di fuoco', testo: 'Le frecce di Copertura incendiano il bersaglio: {fuocoDanno} danni a inizio turno, per {fuocoDurata} turni.' },
      spazzataForte:  { nome: 'Mietitura', testo: 'Spazzata infligge danno x{molt} ai marchiati, senza consumare il marchio.' },
      criticoEnergia: { nome: 'Adrenalina', testo: 'I critici danno {energia} energia.' },
      ultiEco:        { nome: 'Eco', testo: 'Se Fuoco incrociato uccide, recuperi {energia} energia.' },
      cenere:         { nome: 'Cenere calda', testo: 'Quando muore un nemico in fiamme, entrambi recuperano {cura} di vita.' },
      intesaIniziale: { nome: 'A tempo', testo: 'Ogni scontro inizia con {livelli} livelli di Intesa.' },
      comboCura:      { nome: 'Fianco a fianco', testo: 'Ogni combo cura entrambi di {cura}.' },
      ultiTotale:     { nome: 'Pioggia di fuoco', testo: 'Fuoco incrociato colpisce anche tutti gli altri nemici con danno x{molt}.' },
      vetro:          { nome: 'Anima di vetro', testo: '{lui} e {lei} infliggono danni x{inflitti} e li subiscono x{subiti}.' },
      intesaAlta:     { nome: 'Intesa perfetta', testo: 'Il massimo di Intesa sale a {massimo}.' },
      intesaResta:    { nome: 'Legati', testo: 'Dopo Fuoco incrociato conservate fino a {livelli} livelli di Intesa.' },
      secondaVita:    { nome: 'Non oggi', testo: 'Una volta per piano, chi sta per cadere resta in piedi con il {percentoVita}% della vita.' },
    },
    motivi: { turno: 'Non è il suo turno', punti: 'Punti insufficienti', adesso: 'Non si può usare adesso', aTerra: '{chi} è a terra',
              energia: 'Energia non ancora carica', marchio: 'Nessun nemico marchiato' },
    stati: { aTerra: 'A terra', guardia: 'Guardia', copertura: 'Copertura', marchiato: 'Marchiato', sbilanciato: 'Sbilanciato', fuoco: 'In fiamme {turni}', carico: 'Carico', fase2: 'Fase 2', tu: 'Tu',
             riduzione: 'Danni subiti x{molt}' },
    ui: {
      titolo: 'Prototipo di combattimento', gioco: 'Next Floor',
      chiSei: 'Chi vuoi essere?', chiSeiTesto: 'L\'altra persona è cresciuta con te. Combattete insieme e scegli tu le mosse di entrambi.',
      nome: 'Nome', statistiche: 'Vita {vita}, attacco {attacco}, velocità {velocita}', attaccoBase: 'Attacco', abilita: 'Abilità', insieme: 'Ulti, insieme', inizia: 'Inizia come {chi}', lingua: 'Lingua', piano: 'Piano {piano}/{totale}', round: 'Round {round}', buff: 'Buff {numero}',
      nessunBuff: 'Nessun buff', velocita: 'Velocità doppia', auto: 'Auto', autoNo: 'Non disponibile contro guardiani e boss',
      turni: 'Chi agisce ora e le prossime {numero} azioni', punti: 'Punti abilità {punti}/{massimo}', intesa: 'Intesa {livello}/{massimo}', combo: 'Combo! Intesa {livello}: +{percento}% danni per entrambi.',
      colpisceTutti: 'Colpisce tutti', passiva: 'Passiva', subira: 'subirà {danno}', aChi: 'a {chi}', poi: 'poi', protegge: '(protegge {chi})',
      ultiPronta: 'Carica', ultiChiesta: 'Tra un attimo scegli il bersaglio', ultiAuto: 'Con Auto attivo la ulti parte da sola.',
      scegliMossa: 'Tocca a {chi}: scegli una mossa.', primaMossa: 'Prima scegli una mossa qui sotto, poi tocca il nemico.',
      scegliBersaglio: '{mossa}: tocca il nemico da colpire.', nonMarchiato: '{mossa}: questo nemico non è marchiato.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} su {bersagli}.', ulti: '{lui} e {lei}: {mossa} su {bersagli}!',
      siMetteDavanti: '{chi} protegge {altro}.', risponde: '{chi}: {mossa} su {bersagli}.', ritardato: 'Il turno di {chi} è ritardato.',
      esplode: '{chi} esplode!', cade: '{chi} è a terra.',
      pianoSuperato: 'Piano {piano} superato: scegli un buff', recupero: 'Vita recuperata: {elenco}.',
      guardianoVinto: 'Guardiano sconfitto: scegli un buff raro', fase2: '{chi} si rialza: fase 2!',
      riposo: 'Piano {piano}: riposo', riposoTesto: '{lui} {pvLui}, {lei} {pvLei}. Dopo c\'è il boss: scegli una cosa sola.',
      cura: 'Riposa', curaTesto: 'Entrambi recuperano il {percento}% della vita.', potenzia: 'Allenati', potenziaTesto: 'Potenzia uno dei tuoi buff.',
      potenziaNo: 'Nessuno dei tuoi buff si può potenziare.', potenziaTitolo: 'Scegli il buff da potenziare', prima: 'Ora: {testo}', dopo: 'Dopo: {testo}', indietro: 'Indietro',
      vittoria: 'La Cripta è superata', riepilogo: 'Round totali: {round}. Buff presi:', nuovaRun: 'Nuova run',
      sconfitta: 'Siete caduti al piano {piano}', ripartenza: 'Si riparte dal piano 1, senza buff.', riparti: 'Riparti dal piano {piano}',
      ripartenzaGuardiano: 'Si riparte dal piano {piano}, con i buff che avevate dopo il guardiano.',
    },
  },
};

// traduci('it', 'skill.affondo.testo', { danno: 34, moltMarchiato: 2 })
// {lui} e {lei} sono i nomi dei protagonisti: quelli predefiniti, se chi chiama non ne passa altri
function traduci(lingua, chiave, valori) {
  const { lui, lei } = TESTI[lingua].personaggi;
  valori = { lui: lui.nome, lei: lei.nome, ...valori };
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
         'sconfitta' -> chiamare riparti(); 'vittoria'.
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
  const altroEroe = (s, id) => s.eroi.find(u => u.id !== id);
  const intervallo = u => G.durataRound * 100 / u.velocita;
  const puntiMassimi = s => ha(s, 'piuPunti') ? valore(s, 'piuPunti').massimo : G.puntiMassimi;
  const probCritico = s => G.critProbabilita + (ha(s, 'piuCritico') ? valore(s, 'piuCritico').probabilita : 0);
  const gruppo = s => D.piani[s.piano - 1].gruppi[s.gruppo];
  const intesaMassima = s => ha(s, 'intesaAlta') ? valore(s, 'intesaAlta').massimo : G.intesaMassima;
  const round = s => Math.max(1, Math.ceil(s.tempo / G.durataRound - EPS));
  const eCapo = s => !D.piani[s.piano - 1].riposo && gruppo(s).nemici.some(t => D.nemici[t].capo);

  function cambia(ev, u, cambi, tipo = 'stato', extra = {}) {
    Object.assign(u, cambi);
    ev.push({ tipo, id: u.id, cambi, ...extra });
  }
  function cura(ev, u, quanto) {
    const pv = Math.min(u.pvMax, u.pv + quanto);
    if (pv > u.pv) cambia(ev, u, { pv }, 'cura', { valore: pv - u.pv });
  }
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
    s.intesa = Math.min(intesaMassima(s), s.intesa + 1);
    ev.push({ tipo: 'combo', intesa: s.intesa });
    cambiaEnergia(s, ev, G.energiaCombo);
    if (ha(s, 'comboCura')) for (const e of vivi(s.eroi)) cura(ev, e, valore(s, 'comboCura').cura);
  }
  const moltVetro = s => (ha(s, 'vetro') ? valore(s, 'vetro').inflitti : 1);
  const moltDanno = s => (1 + s.intesa * G.intesaDanno) * moltVetro(s);

  // --- Run e piani -----------------------------------------------------
  function nuovaRun(seme) {
    const s = { seme: seme | 0, piano: 0, gruppo: 0, buff: [], potenziati: [], offerta: [], ripartenza: null, roundPrecedenti: 0, contatore: 0,
                nemici: [], punti: 0, energia: 0, intesa: 0, basePotenziata: false, tempo: 0, attore: null, fase: 'avanza' };
    s.eroi = Object.entries(D.personaggi).map(([id, p]) => ({
      id, tipo: id, lato: 'eroi', pv: p.vita, pvMax: p.vita, attacco: p.attacco, velocita: p.velocita,
    }));
    iniziaPiano(s, 1);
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
    s.intesa = ha(s, 'intesaIniziale') ? valore(s, 'intesaIniziale').livelli : 0;
    s.offerta = [];
    if (D.piani[numero - 1].riposo) {
      s.fase = 'riposo';
      return;
    }
    s.gruppo = Math.floor(casuale(s) * D.piani[numero - 1].gruppi.length);
    s.fase = 'avanza';
    for (const e of s.eroi) Object.assign(e, { attesa: intervallo(e), guardia: false, copertura: false, [D.personaggi[e.id].passiva]: true });
    for (const tipo of gruppo(s).nemici) creaNemico(s, tipo);
  }

  // Dopo una sconfitta: dal piano dopo il guardiano se è stato battuto, altrimenti dal piano 1
  function riparti(s, seme) {
    if (!s.ripartenza) return nuovaRun(seme);
    const nuovo = nuovaRun(seme), { piano, ...salvati } = JSON.parse(JSON.stringify(s.ripartenza));
    Object.assign(nuovo, salvati, { ripartenza: s.ripartenza });
    iniziaPiano(nuovo, piano);
    return nuovo;
  }
  const pianoRipartenza = s => (s.ripartenza ? s.ripartenza.piano : 1);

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
      marchiato: false, sbilanciato: false, fuoco: 0, inCarica: false, faseDue: false, turni: 0, mira: null,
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

  // Fa agire la prossima unità; si ferma quando tocca a John o a Jane
  function avanza(s) {
    const ev = [];
    if (s.fase !== 'avanza') return ev;
    const inCampo = [...vivi(s.eroi), ...vivi(s.nemici)];
    const u = primo(inCampo);
    const dt = u.attesa;
    for (const x of inCampo) x.attesa -= dt;
    s.tempo += dt;
    s.attore = u.id;

    if (u.lato === 'eroi') {
      const passiva = D.personaggi[u.id].passiva;
      if (!u[passiva]) cambia(ev, u, { [passiva]: true });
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
    if (s.piano >= D.piani.length) {
      s.fase = 'vittoria';
      return;
    }
    const { recupero } = D.piani[s.piano - 1];
    for (const e of s.eroi) {
      const parte = recupero ?? (e.pv > 0 ? G.recuperoTraPiani : G.ritornoCaduti);
      e.pvPrima = e.pv;
      e.pv = Math.min(e.pvMax, e.pv + Math.round(e.pvMax * parte));
      Object.assign(e, { guardia: false, copertura: false });
    }
    s.offerta = estraiBuff(s);
    s.fase = 'buff';
  }

  const roundTotali = s =>
    s.roundPrecedenti + (s.fase === 'avanza' || s.fase === 'azione' || s.fase === 'sconfitta' ? round(s) : 0);

  // --- Buff ------------------------------------------------------------
  function estraiBuff(s) {
    const mazzo = Object.keys(D.buff).filter(id =>
      !ha(s, id) && !!D.buff[id].raro === !!D.piani[s.piano - 1].raro && (!D.buff[id].richiede || D.buff[id].richiede.some(b => ha(s, b))));
    const scelti = [];
    while (scelti.length < G.buffOfferti && mazzo.length)
      scelti.push(mazzo.splice(Math.floor(casuale(s) * mazzo.length), 1)[0]);
    return scelti;
  }

  function scegliBuff(s, id) {
    if (s.fase !== 'buff' || !s.offerta.includes(id)) return false;
    s.buff.push(id);
    if (D.piani[s.piano - 1].raro)
      s.ripartenza = { piano: s.piano + 1, buff: [...s.buff], energia: s.energia, roundPrecedenti: s.roundPrecedenti };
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

  function infliggi(s, b, danno, ev, extra = {}) {
    if (b.pv <= 0) return;
    const perso = Math.max(1, Math.round(danno * riduzione(s, b)));
    cambia(ev, b, { pv: Math.max(0, b.pv - perso) }, 'danno', { valore: perso, ...extra });
    if (b.pv > 0) return controllaFase(b, ev);
    if (b.lato === 'eroi') {
      if (ha(s, 'secondaVita') && !s.secondaVitaUsata) {
        s.secondaVitaUsata = true;
        cura(ev, b, Math.round(b.pvMax * valore(s, 'secondaVita').vita));
        return;
      }
      cambia(ev, b, { guardia: false, copertura: false }, 'morte');
      return;
    }
    ev.push({ tipo: 'morte', id: b.id });
    if (b.marchiato && ha(s, 'puntoMarchiato')) cambiaPunti(s, ev, valore(s, 'puntoMarchiato').punti);
    if (b.fuoco > 0 && ha(s, 'cenere')) for (const e of vivi(s.eroi)) cura(ev, e, valore(s, 'cenere').cura);
    if (b.fuoco > 0 && ha(s, 'esplosione')) {
      ev.push({ tipo: 'esplosione', id: b.id });
      for (const n of vivi(s.nemici)) infliggi(s, n, valore(s, 'esplosione').danno, ev, { esplosione: true });
    }
  }

  // Danno di una skill su un bersaglio, senza critico e senza riduzioni
  function dannoSkill(s, eroe, idSkill, bersaglio) {
    const k = mossa(idSkill);
    if (!k.molt) return 0;
    let danno = (k.combinata ? s.eroi.reduce((t, e) => t + e.attacco, 0) : eroe.attacco) * k.molt *
      (k.combinata ? (1 + s.intesa * G.intesaUlti) * moltVetro(s) : moltDanno(s));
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

  function colpoEroe(s, b, danno, ev, incendia = false) {
    const critico = casuale(s) < probCritico(s);
    if (incendia || (critico && ha(s, 'incendio'))) cambia(ev, b, { fuoco: G.fuocoDurata });
    if (critico && ha(s, 'criticoEnergia')) cambiaEnergia(s, ev, valore(s, 'criticoEnergia').energia);
    infliggi(s, b, danno * (critico ? G.critMoltiplicatore : 1), ev, { critico });
  }

  // --- Azioni di John e Jane ---------------------------------------------
  // Restituisce il motivo per cui la skill non si può usare (una chiave di TESTI.motivi), oppure null
  function blocco(s, idSkill) {
    const k = D.skill[idSkill], eroe = unita(s, s.attore);
    if (s.fase !== 'azione' || !D.personaggi[eroe.id].skill.includes(idSkill)) return 'turno';
    if (k.costo > s.punti) return 'punti';
    return null;
  }
  function bloccoUlti(s, id) {
    const k = D.ulti[id];
    if (s.fase !== 'azione' && s.fase !== 'avanza') return 'adesso';
    if (vivi(s.eroi).length < s.eroi.length) return 'aTerra';
    if (k.energia > s.energia) return 'energia';
    if (!bersagliValidi(s, id).length) return 'marchio';
    return null;
  }

  const colpisceTutti = (s, idSkill) =>
    D.skill[idSkill].bersaglio === 'tutti' || (!!D.skill[idSkill].guadagno && s.basePotenziata);

  function bersagliValidi(s, idSkill) {
    const k = mossa(idSkill);
    return vivi(s.nemici).filter(n => !k.soloMarchiati || n.marchiato);
  }

  function esegui(s, idSkill, idBersaglio) {
    if (blocco(s, idSkill)) return null;
    const k = D.skill[idSkill], eroe = unita(s, s.attore);
    const validi = bersagliValidi(s, idSkill);
    let bersagli = validi;
    if (k.bersaglio === 'nemico' && !colpisceTutti(s, idSkill)) {
      bersagli = validi.filter(n => n.id === idBersaglio);
      if (!bersagli.length) return null;
    }
    const ev = [];
    ev.push({ tipo: 'azione', id: eroe.id, skill: idSkill, bersagli: bersagli.map(b => b.id) });
    cambiaPunti(s, ev, -k.costo);
    cambiaEnergia(s, ev, k.guadagno ? G.energiaBase : G.energiaSkill);
    if (k.guadagno) { cambiaPunti(s, ev, k.guadagno); s.basePotenziata = false; }

    if (idSkill === 'marchio' && ha(s, 'doppioMarchio')) {
      const secondo = secondoMarchio(s, bersagli[0]);
      if (secondo) bersagli = [...bersagli, secondo];
    }

    for (const b of bersagli) {
      if (b.pv <= 0) continue;                // può essere già morto per un'esplosione
      const sfruttaMarchio = b.marchiato && k.consumaMarchio, sfruttaSbilanciato = b.sbilanciato && eroe.id === 'lei';
      colpoEroe(s, b, dannoSkill(s, eroe, idSkill, b), ev);
      if (sfruttaMarchio || sfruttaSbilanciato) combo(s, ev);
      if (b.pv <= 0) continue;
      if (sfruttaSbilanciato) cambia(ev, b, { sbilanciato: false });
      if (k.sbilancia) cambia(ev, b, { sbilanciato: true });
      if (k.consumaMarchio && b.marchiato) cambia(ev, b, { marchiato: false });
      if (k.marchia) cambia(ev, b, { marchiato: true });
      if (k.ritardo) { b.attesa += k.ritardo; ev.push({ tipo: 'ritardo', id: b.id }); }
    }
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
    s.intesa = ha(s, 'intesaResta') ? Math.min(s.intesa, valore(s, 'intesaResta').livelli) : 0;
    ev.push({ tipo: 'intesa', intesa: s.intesa });
    if (b.pv > 0 && k.consumaMarchio) cambia(ev, b, { marchiato: false });
    if (b.pv <= 0 && ha(s, 'ultiEco')) cambiaEnergia(s, ev, valore(s, 'ultiEco').energia);
    if (ha(s, 'curaCombinata')) for (const e of vivi(s.eroi)) cura(ev, e, valore(s, 'curaCombinata').cura);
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
  function miraAttuale(s, n) {                // se il bersaglio è caduto, passa all'altro
    const b = unita(s, n.mira);
    return b.pv > 0 ? b : altroEroe(s, b.id);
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
  const dannoNemico = (s, n, a, protegge) =>
    Math.round(n.attacco * a.molt * (protegge && ha(s, 'baluardo') ? valore(s, 'baluardo').molt : 1) *
      (ha(s, 'vetro') ? valore(s, 'vetro').subiti : 1));

  // La Guardia ferma solo il primo colpo diretto a Jane, prima e dopo il turno di John
  function saraProtetta(s, n) {
    const lui = unita(s, 'lui');
    if (lui.pv <= 0 || miraAttuale(s, n).id !== 'lei') return false;
    const prima = u => u.attesa < lui.attesa - EPS;
    const giaUsata = vivi(s.nemici).some(o => o !== n && prima(o) === prima(n) && primo([n, o]) === o &&
      azioneDi(s, o).tipo === 'colpo' && miraAttuale(s, o).id === 'lei');
    return (lui.guardia || !prima(n)) && !giaUsata;
  }

  // Cosa farà il nemico al suo prossimo turno
  function intenzione(s, n) {
    const a = azioneDi(s, n);
    const mira = miraAttuale(s, n);
    if (a.tipo === 'evoca') return { tipo: 'evoca', azione: a.id, chi: a.chi, danno: 0 };
    if (a.tipo === 'cura') return { tipo: 'cura', azione: a.id, bersaglio: piuFerito(s).id, cura: a.cura, danno: 0 };
    if (a.tipo === 'carica') {
      const dopo = azioneDi(s, n, n.turni + 1);
      return { tipo: 'carica', azione: a.id, danno: 0, bersaglio: mira.id,
               dannoDopo: dannoNemico(s, n, dopo, false) };
    }
    const protegge = saraProtetta(s, n);
    return { tipo: 'colpo', azione: a.id, danno: dannoNemico(s, n, a, protegge),
             bersaglio: protegge ? 'lui' : mira.id, alPostoDi: protegge ? mira.id : null };
  }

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
    const protegge = mira === lei && lui.pv > 0 && lui.guardia;
    const b = protegge ? lui : mira;
    ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [b.id], alPostoDi: protegge ? mira.id : null });
    if (n.inCarica) cambia(ev, n, { inCarica: false });
    if (protegge) cambia(ev, lui, { guardia: false });
    infliggi(s, b, dannoNemico(s, n, a, protegge), ev);
    if (a.rubaPunti) cambiaPunti(s, ev, -a.rubaPunti);
    cambiaEnergia(s, ev, G.energiaColpoSubito);

    if (protegge && lui.pv > 0 && ha(s, 'contrattacco')) {
      ev.push({ tipo: 'risposta', id: 'lui', risposta: 'contrattacco', bersagli: [n.id] });
      colpoEroe(s, n, lui.attacco * valore(s, 'contrattacco').molt * moltDanno(s), ev);
    }
    if (b === lui && lei.pv > 0 && lei.copertura && n.pv > 0) {
      ev.push({ tipo: 'risposta', id: 'lei', risposta: 'copertura', bersagli: [n.id] });
      cambia(ev, lei, { copertura: false });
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
    return { ...G, ...k, danno: Math.round(dannoSkill(s, eroe, idSkill)) };
  }
  const valoriPassiva = (s, idEroe, id) => ({ danno: Math.round(unita(s, idEroe).attacco * (D.passive[id].molt || 0) * moltDanno(s)) });
  const valoriUlti = (s, id) => ({ danno: Math.round(dannoSkill(s, null, id)) });
  function valoriBuff(s, id, conPotenziamento = potenziato(s, id)) {
    const v = { ...G, ...D.buff[id], ...(conPotenziamento ? D.buff[id].potenziato : {}) };
    return { ...v, percento: Math.round((v.probabilita || 0) * 100), percentoVita: Math.round((v.vita || 0) * 100) };
  }

  return { nuovaRun, riparti, pianoRipartenza, riposa, potenziabili, intesaMassima, avanza, esegui, lanciaUlti, bloccoUlti, ultiAutomatica, scegliBuff, sceltaAutomatica, prossimeAzioni, intenzione, blocco,
           bersagliValidi, colpisceTutti, dannoPrevisto, puntiMassimi, round, roundTotali, eCapo,
           valoriSkill, valoriPassiva, valoriUlti, valoriBuff, unita, vivi };
}
const Regole = creaRegole(DATI);
