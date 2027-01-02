/* =====================================================================
   ASPETTO: tutto ciò che si vede e che si può ritoccare senza toccare il codice
   ---------------------------------------------------------------------
   Per usare sprite veri: metti i PNG in grafica/asset/, cambia qui sotto
   "foglio", misure e fotogrammi, poi esegui  node grafica/strumenti/genera.js
   I numeri di gioco non stanno qui: arrivano da DATI, nel prototipo.
   ===================================================================== */

// Tutti i segnaposto hanno 6 colonne e una riga per animazione. Quasi tutti i fotogrammi sono 48x48.
// da: primo fotogramma, contando da 0 in alto a sinistra. colpo: fotogramma in cui l'attacco arriva.
// Se il pacchetto ha un file per animazione, si aggiunge "foglio" alla singola animazione
const SEGNAPOSTO = {
  largo: 48, alto: 48,
  piedi: [22, 45],            // dove il personaggio tocca terra, dentro al fotogramma
  testa: [13, 2, 20, 20],     // riquadro del ritratto: x, y, larghezza, altezza
  guarda: 'destra',           // da che parte guarda il disegno originale
  fianco: 17,                 // mezza larghezza: a che distanza si ferma chi lo colpisce da vicino
  animazioni: {
    fermo:   { da: 0,  quanti: 4, fps: 5, ripeti: true },
    attacco: { da: 6,  quanti: 6, fps: 12, colpo: 3 },
    colpito: { da: 12, quanti: 2, fps: 9 },
    morte:   { da: 18, quanti: 6, fps: 10 },
  },
};

// Il gear addosso: un foglio per livello, da 0; l'ultimo vale anche per quelli dopo. Ogni foglio ha tre strati affiancati, grandi come il foglio di chi lo porta:
// quelli dell'armatura (con il corpo) e quelli dell'arma si alternano, dal fondo. passi: lo stesso foglio dei passi, con l'armatura
const vestito = (cartella, pezzi) => Object.fromEntries(Object.entries(pezzi).map(([id, n]) => [id, Array.from({ length: n }, (_, i) => `segnaposto/${cartella}/${id}-${i}.png`)]));
const gearDi = (arma, armatura) => ({ arma: vestito('gear', arma), armatura: vestito('gear', armatura), passi: vestito('gear-passi', armatura) });

const ASPETTO = {
  // Chi non è qui, o indossa un pezzo che qui non c'è, resta com'è in "unita" e in "passi". I disegni li fa strumenti/vestiti.js
  gear: {
    lui: gearDi({ spada: 11, cannone: 1, zannaRe: 1, lamaCampionessa: 1, lamaVetro: 1, lamaMeridiana: 1, lamaSipario: 1, lamaVerdetto: 1, lamaBrina: 1, lamaPozzo: 1, spadone: 1, lamaCrocevia: 1, lamaAzzardo: 1, lamaPostoVuoto: 1, lamaCicatrice: 1 }, { corazza: 11, piastra: 1, corazzaSpalle: 1, corazzaSuperstite: 1, corazzaGiuramento: 1 }),
    lei: gearDi({ arco: 11, arcoOttone: 1, arcoCristallo: 1, arcoMeteora: 1, arcoRibalta: 1, arcoEditto: 1, arcoRovo: 1, arcoCarrucola: 1, arcoCorto: 1, arcoGrandine: 1, arcoRipetizione: 1, arcoVedovo: 1, arcoFilaIndiana: 1 }, { mantello: 11, veloRe: 1, mantoApplausi: 1, mantelloScatto: 1, mantelloApnea: 1, mantelloParola: 1 }),
    chierica: gearDi({ bastone: 11, scettroTrionfo: 1, mazzaPenitente: 1, bastoneAurora: 1, bastoneLitania: 1 }, { veste: 11, vesteBrace: 1, vesteRosone: 1, mantoStellato: 1, abitoScena: 1, togaBianca: 1, mantoPetali: 1, mantoAcqua: 1, vesteVespri: 1, mantoComunione: 1 }),
    pietra: gearDi({ pugni: 11, pugniSpecchio: 1, ricci: 1, pugniValanga: 1, pugniFaglia: 1 }, { lastra: 11, cuoreMarmo: 1, quadrante: 1, mascheraGesso: 1, corazzaColonna: 1, corazzaCorteccia: 1, corazzaVera: 1, lastraViva: 1, corazzaIncastro: 1 }),
    gladiatrice: gearDi({ gemelle: 11, gemelleSchegge: 1, lancette: 1, doppioFioretto: 1, spadeEditto: 1, cesoieGemelle: 1, gemelleMoneta: 1, contropunte: 1, gemelleIncalzanti: 1, gemelleCondanna: 1 }, { cuoio: 11, cuoioSentinella: 1, cuoioAlleanza: 1 }),
    fuochista: gearDi({ pala: 11, palaCristallo: 1, palaCometa: 1, lanternaMagica: 1, palaCeralacca: 1, palaTorba: 1, palaMota: 1, attizzatoio: 1, palaIncendio: 1, palaPira: 1 }, { grembiule: 11, grembiuleCenere: 1, grembiuleSodale: 1 }),
    assassino: gearDi({ stiletti: 11, mezzanotte: 1, ultimaBattuta: 1, pennaVerdetto: 1, spinaGelo: 1, ultimoSoldo: 1, lamaUsuraio: 1, stilettiBuio: 1, stilettiLesti: 1 }, { mantoNotte: 11, mantoStrozzino: 1, mantoComplice: 1 }),
    prefica: gearDi({ campanella: 11, campanaSommersa: 1, turiboloNero: 1, campanaRitorno: 1, campanaSangue: 1 }, { veloLutto: 11, veloNovena: 1, veloVedova: 1 }),
  },

  // Le chiavi sono gli id di DATI.personaggi e DATI.nemici. modo: come attacca di solito. icona: quella dei suoi attacchi, se non è quella del modo
  unita: {
    lui:       { ...SEGNAPOSTO, foglio: 'segnaposto/john.png',      modo: 'mischia', scia: 'acciaio' },
    lei:       { ...SEGNAPOSTO, foglio: 'segnaposto/jane.png',      modo: 'tiro', scia: 'blu', bocca: [42, 21] },
    chierica:  { ...SEGNAPOSTO, foglio: 'segnaposto/chierica.png',  modo: 'tiro', scia: 'oro', bocca: [44, 14], proiettile: 'globo', icona: 'benedizione', tinta: 0xffe9a0 },
    pietra:    { ...SEGNAPOSTO, foglio: 'segnaposto/pietra.png',    modo: 'mischia', scia: 'roccia', largo: 70, alto: 70, piedi: [32, 54], testa: [23, 4, 20, 20], fianco: 21 },
    gladiatrice: { ...SEGNAPOSTO, foglio: 'segnaposto/gladiatrice.png', modo: 'mischia', scia: 'viola', icona: 'lame', largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    fuochista: { ...SEGNAPOSTO, foglio: 'segnaposto/fuochista.png', modo: 'mischia', scia: 'fuoco', icona: 'pala', largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    assassino: { ...SEGNAPOSTO, foglio: 'segnaposto/assassino.png', modo: 'mischia', scia: 'ghiaccio', icona: 'filo', largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    prefica:   { ...SEGNAPOSTO, foglio: 'segnaposto/prefica.png', modo: 'tiro', scia: 'lutto', bocca: [52, 22], proiettile: 'globo', icona: 'campana', tinta: 0xd07aa8, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    // I quattro che si comprano per la storia
    carceriere: { ...SEGNAPOSTO, foglio: 'segnaposto/carceriere.png', modo: 'mischia', scia: 'ruggine', icona: 'chiavi', fianco: 22, largo: 92, alto: 92, piedi: [40, 64], centro: 10, testa: [34, 14, 20, 20] },
    cerusico: { ...SEGNAPOSTO, foglio: 'segnaposto/cerusico.png', modo: 'mischia', scia: 'sangue', icona: 'bisturi', largo: 64, alto: 64, piedi: [30, 45], testa: [25, 3, 20, 20] },
    macellaio: { ...SEGNAPOSTO, foglio: 'segnaposto/macellaio.png', modo: 'mischia', scia: 'sangue', icona: 'mannaia', fianco: 21, largo: 80, alto: 80, piedi: [35, 57], centro: 12, testa: [30, 10, 20, 20] },
    cartomante: { ...SEGNAPOSTO, foglio: 'segnaposto/cartomante.png', modo: 'tiro', scia: 'oro', bocca: [54, 24], proiettile: 'carta', icona: 'carta', largo: 64, alto: 64, piedi: [30, 45], testa: [21, 3, 20, 20] },
    // La gilda
    vera: { ...SEGNAPOSTO, foglio: 'segnaposto/vera.png', modo: 'tiro', scia: 'fuoco', bocca: [52, 14], proiettile: 'globo', icona: 'torcia', tinta: 0xff9a4a, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    marina: { ...SEGNAPOSTO, foglio: 'segnaposto/marina.png', modo: 'mischia', scia: 'acqua', icona: 'onda', fianco: 21, largo: 76, alto: 76, piedi: [34, 54], testa: [25, 4, 20, 20] },
    selva: { ...SEGNAPOSTO, foglio: 'segnaposto/selva.png', modo: 'tiro', scia: 'verde', bocca: [52, 14], proiettile: 'globo', icona: 'falcetto', tinta: 0xa8dc72, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    tullio: { ...SEGNAPOSTO, foglio: 'segnaposto/tullio.png', modo: 'tiro', scia: 'fulmine', bocca: [52, 14], proiettile: 'globo', icona: 'fulmine', tinta: 0xffe47a, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    nerina: { ...SEGNAPOSTO, foglio: 'segnaposto/nerina.png', modo: 'tiro', scia: 'spore', bocca: [52, 14], proiettile: 'globo', icona: 'alambicco', tinta: 0xa8dc52, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20] },
    juan: { ...SEGNAPOSTO, foglio: 'segnaposto/juan.png', modo: 'mischia', scia: 'fulmine', icona: 'zoccolo', fianco: 24, largo: 92, alto: 92, piedi: [44, 70], testa: [41, 12, 20, 20] },
    cesira: { ...SEGNAPOSTO, foglio: 'segnaposto/cesira.png', modo: 'mischia', scia: 'fuoco', icona: 'palaForno', fianco: 21, largo: 94, alto: 94, piedi: [39, 64], testa: [32, 17, 20, 20] },
    linda: { ...SEGNAPOSTO, foglio: 'segnaposto/linda.png', modo: 'tiro', scia: 'acqua', bocca: [68, 32], proiettile: 'goccia', icona: 'secchio', largo: 88, alto: 88, piedi: [40, 53], testa: [31, 11, 20, 20] },
    nilo: { ...SEGNAPOSTO, foglio: 'segnaposto/nilo.png', modo: 'mischia', scia: 'acqua', icona: 'fiocina', fianco: 19, largo: 86, alto: 86, piedi: [34, 56], testa: [27, 14, 20, 20] },
    zeno: { ...SEGNAPOSTO, foglio: 'segnaposto/zeno.png', modo: 'tiro', scia: 'fuoco', bocca: [62, 37], proiettile: 'globo', icona: 'petardo', tinta: 0xff8a5a, largo: 82, alto: 82, piedi: [34, 55], testa: [26, 11, 20, 20] },
    scheletro: { ...SEGNAPOSTO, foglio: 'segnaposto/scheletro.png', modo: 'mischia' },
    arciere:   { ...SEGNAPOSTO, foglio: 'segnaposto/arciere.png',   modo: 'tiro', bocca: [42, 21] },
    bruto:     { ...SEGNAPOSTO, foglio: 'segnaposto/bruto.png',     modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [27, 8, 24, 24], fianco: 24 },
    spettro:   { ...SEGNAPOSTO, foglio: 'segnaposto/spettro.png',   modo: 'mischia' },
    negromante: { ...SEGNAPOSTO, foglio: 'segnaposto/negromante.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', icona: 'benedizione', tinta: 0x9cf58a },
    guardiano: { ...SEGNAPOSTO, foglio: 'segnaposto/guardiano.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 14, 24, 24], fianco: 32 },
    re:        { ...SEGNAPOSTO, foglio: 'segnaposto/re.png',        modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 8, 24, 24], fianco: 33 },
    portabara: { ...SEGNAPOSTO, foglio: 'segnaposto/portabara.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [27, 5, 24, 24], fianco: 28 },

    automa:    { ...SEGNAPOSTO, foglio: 'segnaposto/automa.png',    modo: 'mischia' },
    scintilla: { ...SEGNAPOSTO, foglio: 'segnaposto/scintilla.png', modo: 'tiro', testa: [14, 16, 20, 20], fianco: 15, bocca: [38, 30], proiettile: 'globo', tinta: 0xffb35c },
    mantice:   { ...SEGNAPOSTO, foglio: 'segnaposto/mantice.png',   modo: 'tiro', piedi: [20, 45], testa: [11, 11, 20, 20], fianco: 19, bocca: [42, 35], proiettile: 'globo', tinta: 0xffb35c },
    martello:  { ...SEGNAPOSTO, foglio: 'segnaposto/martello.png',  modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [24, 5, 24, 24], fianco: 24 },
    fornace:   { ...SEGNAPOSTO, foglio: 'segnaposto/fornace.png',   modo: 'tiro', largo: 76, alto: 76, piedi: [35, 59], testa: [27, 15, 24, 24], fianco: 25, bocca: [50, 37], proiettile: 'globo', tinta: 0xffb35c },
    capomastro: { ...SEGNAPOSTO, foglio: 'segnaposto/capomastro.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 12, 24, 24], fianco: 32 },
    colosso:   { ...SEGNAPOSTO, foglio: 'segnaposto/colosso.png',   modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 9, 24, 24], fianco: 33 },
    oliatrice: { ...SEGNAPOSTO, foglio: 'segnaposto/oliatrice.png', modo: 'tiro', bocca: [44, 13], proiettile: 'globo', tinta: 0xffb02c, testa: [13, 1, 20, 20] },
    incudine:  { ...SEGNAPOSTO, foglio: 'segnaposto/incudine.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [26, 15, 24, 24], fianco: 28 },
    polveriera: { ...SEGNAPOSTO, foglio: 'segnaposto/polveriera.png', modo: 'mischia', scia: 'fuoco', testa: [14, 12, 20, 20] },

    gladiatore: { ...SEGNAPOSTO, foglio: 'segnaposto/gladiatore.png', modo: 'mischia' },
    reziario:  { ...SEGNAPOSTO, foglio: 'segnaposto/reziario.png',  modo: 'mischia' },
    leonessa:  { ...SEGNAPOSTO, foglio: 'segnaposto/leonessa.png',  modo: 'mischia', testa: [23, 12, 20, 20], fianco: 21 },
    araldo:    { ...SEGNAPOSTO, foglio: 'segnaposto/araldo.png',    modo: 'tiro', bocca: [46, 12], proiettile: 'globo', tinta: 0xffd27a },
    mirmillone: { ...SEGNAPOSTO, foglio: 'segnaposto/mirmillone.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [27, 4, 24, 24], fianco: 24 },
    beniamino: { ...SEGNAPOSTO, foglio: 'segnaposto/beniamino.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 8, 24, 24], fianco: 32 },
    campionessa: { ...SEGNAPOSTO, foglio: 'segnaposto/campionessa.png', modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 8, 24, 24], fianco: 33 },
    medica:    { ...SEGNAPOSTO, foglio: 'segnaposto/medica.png', modo: 'tiro', bocca: [44, 21], proiettile: 'globo', tinta: 0x8cf0a4 },
    mangiafuoco: { ...SEGNAPOSTO, foglio: 'segnaposto/mangiafuoco.png', modo: 'tiro', scia: 'fuoco', bocca: [45, 17], proiettile: 'globo', tinta: 0xff9a3c },
    scudiera:  { ...SEGNAPOSTO, foglio: 'segnaposto/scudiera.png', modo: 'mischia', fianco: 20 },

    paggio:    { ...SEGNAPOSTO, foglio: 'segnaposto/paggio.png',    modo: 'mischia' },
    lanciere:  { ...SEGNAPOSTO, foglio: 'segnaposto/lanciere.png',  modo: 'mischia' },
    specchiera: { ...SEGNAPOSTO, foglio: 'segnaposto/specchiera.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xd4f0f8 },
    vetraia:   { ...SEGNAPOSTO, foglio: 'segnaposto/vetraia.png',   modo: 'tiro', bocca: [46, 12], proiettile: 'globo', tinta: 0xff9a4a },
    armatura:  { ...SEGNAPOSTO, foglio: 'segnaposto/armatura.png',  modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [27, 4, 24, 24], fianco: 24 },
    mastro:    { ...SEGNAPOSTO, foglio: 'segnaposto/mastro.png',    modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 14, 24, 24], fianco: 32 },
    regina:    { ...SEGNAPOSTO, foglio: 'segnaposto/regina.png',    modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 16, 24, 24], fianco: 33 },
    coppiera:  { ...SEGNAPOSTO, foglio: 'segnaposto/coppiera.png', modo: 'tiro', bocca: [44, 15], proiettile: 'globo', tinta: 0xffb4c8 },
    damigella: { ...SEGNAPOSTO, foglio: 'segnaposto/damigella.png', modo: 'mischia', testa: [11, 2, 20, 20] },

    apprendista: { ...SEGNAPOSTO, foglio: 'segnaposto/apprendista.png', modo: 'mischia' },
    cometa:    { ...SEGNAPOSTO, foglio: 'segnaposto/cometa.png',    modo: 'mischia', testa: [23, 12, 20, 20], fianco: 21 },
    guardastelle: { ...SEGNAPOSTO, foglio: 'segnaposto/guardastelle.png', modo: 'tiro', bocca: [46, 12], proiettile: 'globo', tinta: 0xfff0b0 },
    lustralenti: { ...SEGNAPOSTO, foglio: 'segnaposto/lustralenti.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xbfeaf6 },
    astrolabio: { ...SEGNAPOSTO, foglio: 'segnaposto/astrolabio.png', modo: 'tiro', largo: 76, alto: 76, piedi: [35, 59], testa: [24, 15, 24, 24], fianco: 24, bocca: [42, 29], proiettile: 'globo', tinta: 0xffe08a },
    orologiaio: { ...SEGNAPOSTO, foglio: 'segnaposto/orologiaio.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 8, 24, 24], fianco: 32 },
    // trono: come si vede quando è seduta e combatte qualcun altro al posto suo
    astronoma: { ...SEGNAPOSTO, foglio: 'segnaposto/astronoma.png', modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 10, 24, 24], fianco: 33, trono: 'astronomaTrono' },
    astronomaTrono: { ...SEGNAPOSTO, foglio: 'segnaposto/astronoma-trono.png', largo: 104, alto: 104, piedi: [40, 84], testa: [30, 10, 24, 24], fianco: 30 },

    comparsa:  { ...SEGNAPOSTO, foglio: 'segnaposto/comparsa.png',  modo: 'mischia' },
    maschera:  { ...SEGNAPOSTO, foglio: 'segnaposto/maschera.png',  modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xffe08a },
    truccatrice: { ...SEGNAPOSTO, foglio: 'segnaposto/truccatrice.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xffc4cc },
    macchinista: { ...SEGNAPOSTO, foglio: 'segnaposto/macchinista.png', modo: 'mischia' },
    schermidore: { ...SEGNAPOSTO, foglio: 'segnaposto/schermidore.png', modo: 'mischia' },
    suggeritore: { ...SEGNAPOSTO, foglio: 'segnaposto/suggeritore.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 8, 24, 24], fianco: 32 },
    impresario: { ...SEGNAPOSTO, foglio: 'segnaposto/impresario.png', modo: 'mischia', largo: 104, alto: 104, piedi: [49, 84], testa: [38, 10, 24, 24], fianco: 33 },

    giurato:   { ...SEGNAPOSTO, foglio: 'segnaposto/giurato.png',   modo: 'mischia' },
    usciere:   { ...SEGNAPOSTO, foglio: 'segnaposto/usciere.png',   modo: 'mischia' },
    testimone: { ...SEGNAPOSTO, foglio: 'segnaposto/testimone.png', modo: 'tiro', bocca: [46, 22], proiettile: 'globo', tinta: 0xff9a8c },
    scrivano:  { ...SEGNAPOSTO, foglio: 'segnaposto/scrivano.png',  modo: 'tiro', bocca: [44, 30], proiettile: 'globo', tinta: 0x8c84e0 },
    boia:      { ...SEGNAPOSTO, foglio: 'segnaposto/boia.png',      modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [26, 4, 24, 24], fianco: 24 },
    avvocato:  { ...SEGNAPOSTO, foglio: 'segnaposto/avvocato.png',  modo: 'mischia', largo: 98, alto: 98, piedi: [46, 79], testa: [36, 8, 24, 24], fianco: 32 },
    giudice:   { ...SEGNAPOSTO, foglio: 'segnaposto/giudice.png',   modo: 'mischia', largo: 132, alto: 132, piedi: [54, 91], testa: [44, 10, 24, 24], fianco: 36 },

    girasole:  { ...SEGNAPOSTO, foglio: 'segnaposto/girasole.png',  modo: 'tiro', bocca: [40, 18], proiettile: 'globo', tinta: 0xffd24a, testa: [12, 7, 20, 20] },
    vespa:     { ...SEGNAPOSTO, foglio: 'segnaposto/vespa.png',     modo: 'mischia', testa: [19, 11, 20, 20], fianco: 20 },
    rovo:      { ...SEGNAPOSTO, foglio: 'segnaposto/rovo.png',      modo: 'mischia', testa: [16, 18, 20, 20], fianco: 20 },
    pupazzo:   { ...SEGNAPOSTO, foglio: 'segnaposto/pupazzo.png',   modo: 'tiro', bocca: [38, 23], proiettile: 'globo', tinta: 0xffffff, testa: [12, 3, 20, 20] },
    ghiacciolo: { ...SEGNAPOSTO, foglio: 'segnaposto/ghiacciolo.png', modo: 'tiro', bocca: [42, 24], proiettile: 'globo', tinta: 0x9fd8ff, testa: [14, 8, 20, 20] },
    lupo:      { ...SEGNAPOSTO, foglio: 'segnaposto/lupo.png',      modo: 'mischia', testa: [25, 10, 20, 20], fianco: 22 },
    spaventapasseri: { ...SEGNAPOSTO, foglio: 'segnaposto/spaventapasseri.png', modo: 'mischia', largo: 98, alto: 98, piedi: [46, 83], testa: [37, 14, 24, 24], fianco: 32 },
    orso:      { ...SEGNAPOSTO, foglio: 'segnaposto/orso.png',      modo: 'mischia', largo: 98, alto: 98, piedi: [44, 80], testa: [48, 10, 24, 24], fianco: 34 },
    // inverno: come si vede nella metà fredda, o nella seconda fase
    giardiniera: { ...SEGNAPOSTO, foglio: 'segnaposto/giardiniera.png', modo: 'mischia', largo: 132, alto: 132, piedi: [54, 105], testa: [46, 28, 24, 24], fianco: 36, inverno: 'giardinieraInverno' },
    giardinieraInverno: { ...SEGNAPOSTO, foglio: 'segnaposto/giardiniera-inverno.png', modo: 'mischia', largo: 132, alto: 132, piedi: [54, 105], testa: [46, 28, 24, 24], fianco: 36 },

    secchio:   { ...SEGNAPOSTO, foglio: 'segnaposto/secchio.png',   modo: 'tiro', bocca: [40, 24], proiettile: 'goccia', scia: 'acqua', testa: [12, 18, 20, 20] },
    corda:     { ...SEGNAPOSTO, foglio: 'segnaposto/corda.png',     modo: 'mischia', testa: [18, 3, 20, 20] },
    rospo:     { ...SEGNAPOSTO, foglio: 'segnaposto/rospo.png',     modo: 'mischia', bocca: [34, 30], testa: [18, 10, 20, 20], fianco: 20 },
    annegato:  { ...SEGNAPOSTO, foglio: 'segnaposto/annegato.png',  modo: 'mischia', scia: 'acqua', testa: [14, 6, 20, 20] },
    monetine:  { ...SEGNAPOSTO, foglio: 'segnaposto/monetine.png',  modo: 'mischia', bocca: [40, 22], proiettile: 'moneta', scia: 'oro', testa: [15, 14, 20, 20], fianco: 20 },
    anguilla:  { ...SEGNAPOSTO, foglio: 'segnaposto/anguilla.png',  modo: 'mischia', scia: 'acqua', testa: [21, 1, 20, 20], fianco: 20 },
    verricello: { ...SEGNAPOSTO, foglio: 'segnaposto/verricello.png', modo: 'mischia', largo: 98, alto: 98, piedi: [41, 80], testa: [30, 31, 24, 24], fianco: 34, bocca: [86, 52] },
    riflesso:  { ...SEGNAPOSTO, foglio: 'segnaposto/riflesso.png',  modo: 'mischia', largo: 98, alto: 98, piedi: [46, 83], testa: [36, 12, 24, 24], fianco: 32, scia: 'acqua' },
    // pietra: come si vede nelle barre di vita pari, quando si fa muro
    custode:   { ...SEGNAPOSTO, foglio: 'segnaposto/custode.png',   modo: 'mischia', largo: 132, alto: 132, piedi: [54, 105], testa: [46, 30, 24, 24], fianco: 36, bocca: [104, 76], pietra: 'custodePietra' },
    custodePietra: { ...SEGNAPOSTO, foglio: 'segnaposto/custode-pietra.png', modo: 'mischia', largo: 132, alto: 132, piedi: [54, 105], testa: [46, 30, 24, 24], fianco: 36, bocca: [104, 76] },

    // Casa: la gente del borgo, copiata troppo bene
    vicino:    { ...SEGNAPOSTO, foglio: 'segnaposto/vicino.png',    modo: 'mischia', testa: [13, 4, 20, 20] },
    lampionaio: { ...SEGNAPOSTO, foglio: 'segnaposto/lampionaio.png', modo: 'mischia', scia: 'oro' },
    fornaia:   { ...SEGNAPOSTO, foglio: 'segnaposto/fornaia.png',   modo: 'mischia' },
    oste:      { ...SEGNAPOSTO, foglio: 'segnaposto/oste.png',      modo: 'mischia', largo: 72, alto: 72, piedi: [33, 57], testa: [24, 5, 20, 20], fianco: 23 },
    sarta:     { ...SEGNAPOSTO, foglio: 'segnaposto/sarta.png',     modo: 'mischia', scia: 'rosso', testa: [12, 4, 20, 20] },
    postino:   { ...SEGNAPOSTO, foglio: 'segnaposto/postino.png',   modo: 'mischia', largo: 98, alto: 98, piedi: [46, 83], testa: [36, 11, 24, 24], fianco: 32 },
    padrona:   { ...SEGNAPOSTO, foglio: 'segnaposto/padrona.png',   modo: 'mischia', largo: 132, alto: 132, piedi: [54, 101], testa: [44, 24, 24, 24], fianco: 36 },

    // La cima: ciò che resta di chi è salito. torre: barre dice come si vede in ogni barra di vita dopo la prima, con sempre meno finestre accese
    stivaliVuoti: { ...SEGNAPOSTO, foglio: 'segnaposto/stivali-vuoti.png', modo: 'mischia', icona: 'stivale', largo: 64, alto: 64, piedi: [30, 45], testa: [20, 13, 20, 20], fianco: 18 },
    cappotto:  { ...SEGNAPOSTO, foglio: 'segnaposto/cappotto.png',  modo: 'mischia', scia: 'lutto', largo: 96, alto: 96, piedi: [45, 89], testa: [34, 12, 24, 24], fianco: 26 },
    valigia:   { ...SEGNAPOSTO, foglio: 'segnaposto/valigia.png',   modo: 'mischia', largo: 104, alto: 104, piedi: [51, 95], testa: [52, 40, 24, 24], fianco: 32 },
    portinaio: { ...SEGNAPOSTO, foglio: 'segnaposto/portinaio.png', modo: 'mischia', scia: 'oro', largo: 128, alto: 128, piedi: [57, 105], testa: [47, 31, 24, 24], fianco: 34 },
    // Da quella rovinata a quella intera: così genera.js di due fogli su tre tiene solo ciò che cambia
    ...Object.fromEntries([['torreTre', 3], ['torreDue', 2]].map(([id, n]) => [id, { ...SEGNAPOSTO, foglio: `segnaposto/torre-${n}.png`, modo: 'mischia', scia: 'roccia', bocca: [146, 99], largo: 184, alto: 145, piedi: [84, 132], testa: [70, 19, 28, 28], fianco: 48 }])),
    torre:     { ...SEGNAPOSTO, foglio: 'segnaposto/torre.png',     modo: 'mischia', scia: 'roccia', bocca: [146, 99], largo: 184, alto: 145, piedi: [84, 132], testa: [70, 19, 28, 28], fianco: 48, barre: { 2: 'torreDue', 3: 'torreTre' } },
    // Il becchino del borgo, tornato come ombra davanti alle due pietre
    becchino:  { ...SEGNAPOSTO, foglio: 'segnaposto/becchino.png', modo: 'mischia', scia: 'polvere', largo: 112, alto: 112, piedi: [48, 97], testa: [47, 31, 24, 24], fianco: 30, bocca: [88, 40] },

    // Il Mezzanino: ciò che la torre tiene da parte, e chi lo tiene. Oltre alle quattro animazioni di tutti:
    // entita: prende (allunga il braccio; presa è dov'è la mano, nel fotogramma, quando si chiude su qualcuno). guardarobiera: chiama (alza un tagliando)
    // corrottoLui e corrottoLei: apre (comincia la mossa di sempre e si ferma ad aspettare), inginocchia e poi inGinocchio, che si ripete finché non siRialza; spezza rompe la catena, e finisce con la prima posa di "lui" e "lei"
    lucchetto: { ...SEGNAPOSTO, foglio: 'segnaposto/lucchetto.png', modo: 'mischia', icona: 'scudo', scia: 'acciaio', largo: 96, alto: 98, piedi: [46, 91], testa: [36, 51, 24, 24], fianco: 28 },
    spazzola:  { ...SEGNAPOSTO, foglio: 'segnaposto/spazzola.png',  modo: 'mischia', scia: 'polvere', largo: 72, alto: 72, piedi: [28, 61], testa: [42, 5, 20, 20], fianco: 23 },
    ombrello:  { ...SEGNAPOSTO, foglio: 'segnaposto/ombrello.png',  modo: 'mischia', scia: 'lutto', largo: 108, alto: 108, piedi: [57, 101], testa: [52, 35, 24, 24], fianco: 27 },
    chiaveSmarrita: { ...SEGNAPOSTO, foglio: 'segnaposto/chiave-smarrita.png', modo: 'mischia', scia: 'ghiaccio', largo: 64, alto: 64, piedi: [30, 53], testa: [7, 12, 20, 20], fianco: 20 },
    manichino: { ...SEGNAPOSTO, foglio: 'segnaposto/manichino.png', modo: 'mischia', scia: 'fuoco', largo: 120, alto: 106, piedi: [49, 93], testa: [37, 1, 24, 24], fianco: 31 },
    tagliando: { ...SEGNAPOSTO, foglio: 'segnaposto/tagliando.png', modo: 'mischia', scia: 'rosso', largo: 64, alto: 80, piedi: [32, 70], testa: [21, 24, 20, 20], fianco: 18 },
    guardarobiera: { ...SEGNAPOSTO, foglio: 'segnaposto/guardarobiera.png', modo: 'mischia', scia: 'oro', largo: 136, alto: 136, piedi: [63, 115], testa: [53, 44, 24, 24], fianco: 32,
      animazioni: { ...SEGNAPOSTO.animazioni, chiama: { da: 24, quanti: 6, fps: 8, colpo: 2 } } },
    entita:    { ...SEGNAPOSTO, foglio: 'segnaposto/entita.png', modo: 'mischia', scia: 'lutto', largo: 200, alto: 140, piedi: [62, 129], testa: [60, 26, 24, 24], sfondo: 0x6c6694, fianco: 34, presa: [174, 84],
      animazioni: { ...SEGNAPOSTO.animazioni, prende: { da: 24, quanti: 6, fps: 8, colpo: 4 } } },
    ...Object.fromEntries([['corrottoLui', 'corrotto-lui', { modo: 'mischia', scia: 'lutto' }], ['corrottoLei', 'corrotto-lei', { modo: 'tiro', scia: 'lutto', bocca: [50, 21] }]].map(([id, foglio, come]) => [id, { ...SEGNAPOSTO, foglio: `segnaposto/${foglio}.png`, ...come, largo: 64, alto: 64, piedi: [30, 45], testa: [21, 2, 20, 20], fianco: 22,
      animazioni: { ...SEGNAPOSTO.animazioni, inginocchia: { da: 24, quanti: 3, fps: 8 }, inGinocchio: { da: 27, quanti: 3, fps: 3, ripeti: true }, siRialza: { da: 30, quanti: 4, fps: 7 }, spezza: { da: 36, quanti: 6, fps: 6, colpo: 2 }, apre: { da: 42, quanti: 6, fps: 9, colpo: 5 } } }])),

    // Chi ha preso per strada gli otto della gilda. caporale: chiama (alza il cronometro sopra a tutti: scrive il numero, o assume qualcuno)
    caporale:  { ...SEGNAPOSTO, foglio: 'segnaposto/caporale.png', modo: 'mischia', scia: 'rosso', largo: 152, alto: 128, piedi: [61, 109], testa: [52, 20, 24, 24], fianco: 38,
      animazioni: { ...SEGNAPOSTO.animazioni, chiama: { da: 24, quanti: 6, fps: 8, colpo: 2 } } },
    caposquadra: { ...SEGNAPOSTO, foglio: 'segnaposto/caposquadra.png', modo: 'mischia', scia: 'polvere', largo: 84, alto: 84, piedi: [38, 72], testa: [27, 13, 24, 24], fianco: 24 },
    avventizio: { ...SEGNAPOSTO, foglio: 'segnaposto/avventizio.png', modo: 'mischia', scia: 'polvere', largo: 64, alto: 64, piedi: [30, 53], testa: [21, 11, 20, 20] },

    // Ribalta, la Stazione. alta: quanto è alto da terra, se sopra alla testa il foglio resta vuoto. aperta: il foglio di chi ha perso la valigia (o il baule), e "apre" è come ci arriva. capostazione: chiama (fischia), alza (la paletta verde: il treno passa)
    ...Object.fromEntries(Object.entries({
      facchino: { largo: 104, alto: 96, piedi: [51, 87], alta: 61, testa: [38, 14, 24, 24], fianco: 30 },
      pendolare: { largo: 72, alto: 62, piedi: [34, 49], testa: [23, 4, 20, 20], fianco: 22, scia: 'lutto' },
      baule: { largo: 112, alto: 98, piedi: [54, 91], alta: 76, testa: [42, 40, 24, 24], fianco: 32, scia: 'lutto' },
    }).flatMap(([id, a]) => [[id, { ...SEGNAPOSTO, modo: 'mischia', ...a, foglio: `segnaposto/ribalta-${id}.png`, aperta: id + 'Aperta', animazioni: { ...SEGNAPOSTO.animazioni, apre: { da: 24, quanti: 6, fps: 9 } } }],
                             [id + 'Aperta', { ...SEGNAPOSTO, modo: 'mischia', ...a, foglio: `segnaposto/ribalta-${id}-aperta.png` }]])),
    talpa:     { ...SEGNAPOSTO, foglio: 'segnaposto/ribalta-talpa.png', modo: 'mischia', scia: 'terra', largo: 84, alto: 64, piedi: [34, 58], alta: 37, testa: [30, 24, 20, 20], fianco: 25 },
    lanternista: { ...SEGNAPOSTO, foglio: 'segnaposto/ribalta-lanternista.png', modo: 'tiro', bocca: [60, 34], proiettile: 'globo', tinta: 0x8fe08a, scia: 'verde', largo: 76, alto: 72, piedi: [34, 66], alta: 49, testa: [24, 12, 20, 20], fianco: 21 },
    piccioni:  { ...SEGNAPOSTO, foglio: 'segnaposto/ribalta-piccioni.png', modo: 'mischia', scia: 'polvere', largo: 92, alto: 78, piedi: [44, 72], testa: [34, 30, 24, 24], fianco: 28 },
    altoparlante: { ...SEGNAPOSTO, foglio: 'segnaposto/ribalta-altoparlante.png', modo: 'tiro', bocca: [74, 30], proiettile: 'globo', tinta: 0xffd27a, largo: 104, alto: 102, piedi: [42, 96], testa: [36, 14, 24, 24], fianco: 26 },
    bigliettaia: { ...SEGNAPOSTO, foglio: 'segnaposto/ribalta-bigliettaia.png', modo: 'mischia', scia: 'rosso', largo: 136, alto: 118, piedi: [56, 111], alta: 80, testa: [44, 20, 24, 24], fianco: 36 },
    ...Object.fromEntries([['capostazione', ''], ['capostazioneDue', '-due']].map(([id, f]) => [id, { ...SEGNAPOSTO, foglio: `segnaposto/ribalta-capostazione${f}.png`, modo: 'mischia', scia: 'acciaio', largo: 184, alto: 178, piedi: [76, 162], alta: 110, testa: [66, 58, 24, 24], fianco: 42, ...(!f && { barre: { 2: 'capostazioneDue' } }),
      animazioni: { ...SEGNAPOSTO.animazioni, chiama: { da: 24, quanti: 6, fps: 8, colpo: 2 }, alza: { da: 30, quanti: 6, fps: 8, colpo: 3 } } }])),

    // Il branco dei Sotterranei
    randagio:  { ...SEGNAPOSTO, foglio: 'segnaposto/randagio.png',  modo: 'mischia', testa: [22, 13, 20, 20], fianco: 21 },
    caprone:   { ...SEGNAPOSTO, foglio: 'segnaposto/caprone.png',   modo: 'mischia', testa: [21, 9, 20, 20], fianco: 21 },
    gazza:     { ...SEGNAPOSTO, foglio: 'segnaposto/gazza.png',     modo: 'mischia', testa: [20, 12, 20, 20], fianco: 20 },

    // Chi cura e chi fa da muro, dall'Osservatorio al Pozzo
    lunaria:       { ...SEGNAPOSTO, foglio: 'segnaposto/lunaria.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xe4eaf8 },
    planetario:    { ...SEGNAPOSTO, foglio: 'segnaposto/planetario.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [24, 13, 24, 24], fianco: 27 },
    rammendatrice: { ...SEGNAPOSTO, foglio: 'segnaposto/rammendatrice.png', modo: 'tiro', bocca: [44, 14], proiettile: 'globo', tinta: 0xf0909c },
    buttafuori:    { ...SEGNAPOSTO, foglio: 'segnaposto/buttafuori.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [24, 2, 24, 24], fianco: 27 },
    prestigiatore: { ...SEGNAPOSTO, foglio: 'segnaposto/prestigiatore.png', modo: 'tiro', bocca: [46, 20], proiettile: 'globo', tinta: 0xfbf4e4, testa: [13, 0, 20, 20] },
    garante:       { ...SEGNAPOSTO, foglio: 'segnaposto/garante.png', modo: 'tiro', bocca: [38, 18], proiettile: 'globo', tinta: 0xf0b83c },
    gendarme:      { ...SEGNAPOSTO, foglio: 'segnaposto/gendarme.png', modo: 'mischia', largo: 76, alto: 76, piedi: [35, 59], testa: [24, 3, 24, 24], fianco: 27 },
    nutrice:       { ...SEGNAPOSTO, foglio: 'segnaposto/nutrice.png', modo: 'tiro', bocca: [41, 30], proiettile: 'globo', tinta: 0xffd98a, testa: [20, 11, 20, 20], fianco: 20 },
    zucca:         { ...SEGNAPOSTO, foglio: 'segnaposto/zucca.png', modo: 'mischia', scia: 'verde', largo: 76, alto: 76, piedi: [34, 59], testa: [29, 25, 24, 24], fianco: 28 },
    civetta:       { ...SEGNAPOSTO, foglio: 'segnaposto/civetta.png', modo: 'tiro', bocca: [30, 30], proiettile: 'globo', tinta: 0xbfe8fa, testa: [12, 5, 20, 20] },
    sanguisuga:    { ...SEGNAPOSTO, foglio: 'segnaposto/sanguisuga.png', modo: 'mischia', scia: 'rosso', bocca: [40, 24], testa: [19, 3, 20, 20], fianco: 20 },
    lanterna:      { ...SEGNAPOSTO, foglio: 'segnaposto/lanterna.png', modo: 'tiro', bocca: [38, 28], proiettile: 'globo', tinta: 0x5ad4b4, scia: 'acqua', testa: [16, 21, 20, 20], fianco: 19 },
  },

  // Solo le mosse che si distinguono dal modo di chi le usa. luce: una delle tinte qui sotto.
  // modo 'vampata': il fuoco sale sotto a ogni bersaglio.
  // modo 'schegge': il vetro cade dall'alto sui bersagli, o ciò che dice segno, con il rumore che dice suono.
  // modo 'rete': cade addosso al bersaglio. modo 'boato': la voce del pubblico arriva su tutti insieme.
  // modo 'infila': passa da un bersaglio a quello dietro, da davanti a dietro. filo: che cosa li attraversa, 'lingua', 'catena', 'arpione' o 'corsa' (ci va lui stesso)
  // proiettile: quello della mossa, se non è quello di chi la usa
  // modo 'aiuto': chi la usa alza il bastone e la luce scende sull'alleato. modo 'posa': vale per chi la usa, che resta al suo posto. segno: l'effetto che compare
  mosse: {
    affondo:       { luce: 'calda', forte: true },
    spazzata:      { modo: 'spazzata', luce: 'calda' },
    marchio:       { luce: 'rossa' },
    frecciaGelida: { luce: 'fredda', tinta: 0x9fd8ff },
    cura:          { modo: 'aiuto', luce: 'verde' },
    benedizione:   { modo: 'aiuto', luce: 'calda' },
    fuocoIncrociato: { icona: 'marchio' },                     // icona: sul pulsante della ulti
    tempesta:      { icona: 'mischia', luce: 'fredda', forte: true, scossa: 8, segno: 'incrocio' },
    schiena:       { icona: 'schiena', luce: 'fredda', segno: 'scudo', vicini: true },
    adesso:        { icona: 'turno', luce: 'calda', scossa: 3 },
    bottaERisposta: { icona: 'sfida', luce: 'fredda', forte: true, scossa: 8 },
    tuttoONiente:  { icona: 'punto', luce: 'ulti', forte: true, scossa: 14 },
    promessa:      { icona: 'promessa', luce: 'calda', scossa: 8 },
    mantenuta:     { icona: 'mantenuta', luce: 'ulti', forte: true, scossa: 20 },
    // Quelle di John e di Jane da soli. prosegue: le frecce dopo la prima di Una dopo l'altra
    fiancoVuoto:   { icona: 'marchio', luce: 'rossa', forte: true, scossa: 10 },
    ancoraInPiedi: { icona: 'tenace', luce: 'rossa', forte: true, scossa: 14 },
    chiResta:      { icona: 'attira', luce: 'rossa', scossa: 6 },
    frecciaPerDue: { icona: 'legame', luce: 'fredda', forte: true, scossa: 10 },
    unaDopoLaltra: { icona: 'raffica', luce: 'fredda', forte: true, scossa: 8 },
    fiatoSospeso:  { icona: 'turno', luce: 'fredda' },
    prosegue:      { luce: 'fredda' },
    alba:          { luce: 'calda', icona: 'cura' },
    frana:         { icona: 'granito', luce: 'fredda', forte: true, scossa: 9 },
    vespro:        { icona: 'luna', luce: 'fredda' },
    litania:       { icona: 'benedizione', luce: 'calda' },
    pelleDiPietra: { icona: 'scudo', luce: 'fredda', scossa: 4 },
    scossa:        { icona: 'breccia', luce: 'fredda', forte: true, scossa: 10 },
    polliceVerso:  { icona: 'polliceGiu', luce: 'rossa', forte: true, scossa: 9 },
    nessunoPassa:  { icona: 'cancello', luce: 'fredda', scossa: 5 },
    catasta:       { icona: 'rogo', luce: 'rossa', forte: true, scossa: 11 },
    terraBruciata: { icona: 'cenere', luce: 'rossa', scossa: 7 },
    lamaNelBuio:   { icona: 'filo', luce: 'fredda', forte: true, scossa: 9 },
    manoLesta:     { icona: 'turno', luce: 'fredda' },
    // Quelle in due
    santuario:     { icona: 'cupola', luce: 'calda', scossa: 4 },
    fuocoSacro:    { icona: 'torcia', luce: 'rossa', forte: true, scossa: 11 },
    testuggine:    { icona: 'scudo', luce: 'fredda', forte: true, scossa: 11 },
    fumoECenere:   { icona: 'cenere', luce: 'rossa', scossa: 7 },
    danzaDiLame:   { icona: 'lame', luce: 'fredda', forte: true, scossa: 9 },
    bancoDiNebbia: { icona: 'onda', luce: 'fredda', forte: true, scossa: 9 },
    sottoterra:    { icona: 'germogli', luce: 'verde', forte: true, scossa: 8 },
    caricaDelTuono: { icona: 'lancia', luce: 'calda', forte: true, scossa: 13 },
    mareInTempesta: { icona: 'fulmine', luce: 'fredda', forte: true, scossa: 11 },
    polveriera:    { icona: 'rogo', luce: 'rossa', forte: true, scossa: 14 },
    zoccoliERadici: { icona: 'zoccolo', luce: 'verde', forte: true, scossa: 10 },
    provocazione:  { modo: 'posa', luce: 'rossa', segno: 'impatto', scossa: 4 },
    granito:       { modo: 'posa', luce: 'fredda', segno: 'scudo', scossa: 2 },
    agguato:       { modo: 'posa', luce: 'fredda', segno: 'agguato', scossa: 0 },
    fuoriTurno:    { luce: 'fredda' },
    raffica:       { luce: 'fredda' },
    toccaAMe:      { icona: 'raffica', luce: 'fredda', scossa: 3, segno: 'agguato' },
    palata:        { luce: 'rossa', diChi: { becchino: { luce: 'calda', scia: 'terra', scossa: 4 } } },   // il becchino ha una mossa con lo stesso nome, che tira terra addosso a tutti
    spargiBraci:   { modo: 'schegge', luce: 'rossa', segno: 'tizzoni', suono: 'fiamma' },
    fiammata:      { modo: 'vampata', luce: 'rossa', forte: true },
    divampa:       { icona: 'braci', luce: 'rossa', forte: true, scossa: 8, segno: 'vampata' },
    parata:        { modo: 'aiuto', luce: 'fredda', segno: 'scudo' },
    colpoDiGrazia: { luce: 'fredda', forte: true },
    ilConto:       { icona: 'conto', luce: 'rossa', forte: true, scossa: 11, segno: 'saldo' },
    // La gilda. Vampata è qui sopra, con quella dei nemici: l'aspetto è lo stesso
    dardo:         { icona: 'torcia', luce: 'calda' },
    innesco:       { icona: 'rogo', luce: 'rossa', forte: true },
    mezzogiorno:   { icona: 'rogo', luce: 'rossa', forte: true, scossa: 9, segno: 'vampata' },
    onda:          { icona: 'onda', luce: 'fredda' },
    marea:         { modo: 'aiuto', icona: 'cupola', luce: 'fredda', segno: 'scudo' },
    richiamo:      { modo: 'posa', icona: 'provoca', luce: 'fredda', segno: 'impatto', scossa: 4 },
    mareggiata:    { icona: 'onda', luce: 'fredda', forte: true, scossa: 9, segno: 'scudo' },
    spina:         { icona: 'falcetto', luce: 'verde' },
    germogli:      { modo: 'aiuto', icona: 'germogli', luce: 'verde' },
    linfaViva:     { modo: 'aiuto', icona: 'cura', luce: 'verde' },
    primavera:     { icona: 'germogli', luce: 'verde', segno: 'cura' },
    scarica:       { icona: 'fulmine', luce: 'calda' },
    catena:        { icona: 'fulmine', luce: 'calda', forte: true },
    sovraccarico:  { modo: 'posa', icona: 'sovraccarico', luce: 'calda', segno: 'impatto', scossa: 2 },
    temporale:     { icona: 'sovraccarico', luce: 'calda', forte: true, scossa: 10, segno: 'impatto' },
    ago:           { icona: 'alambicco', luce: 'verde' },
    nube:          { modo: 'schegge', icona: 'spore', luce: 'verde', segno: 'cipria', suono: 'soffio' },
    raccolto:      { icona: 'spore', luce: 'verde', forte: true },
    epidemia:      { icona: 'spore', luce: 'verde', forte: true, scossa: 6, segno: 'cipria' },
    zoccolata:     { icona: 'zoccolo', luce: 'calda' },
    raduno:        { icona: 'raduno', luce: 'calda', segno: 'impatto', scossa: 3 },
    sfondamento:   { icona: 'breccia', luce: 'calda', forte: true, scossa: 5 },
    carica:        { icona: 'lancia', luce: 'calda', forte: true, scossa: 14, segno: 'impatto' },
    tramonto:      { icona: 'sole', luce: 'rossa', forte: true, scossa: 11 },
    fuocoGreco:    { icona: 'carica', luce: 'rossa', forte: true, scossa: 6 },
    bonaccia:      { icona: 'tenace', luce: 'fredda', forte: true, scossa: 5 },
    altaMarea:     { icona: 'cupola', luce: 'fredda', scossa: 5 },
    rovi:          { icona: 'corroso', luce: 'verde', forte: true, scossa: 7 },
    sottobosco:    { icona: 'cura', luce: 'verde' },
    cieloSereno:   { icona: 'fulmine', luce: 'calda', forte: true, scossa: 7 },
    altaTensione:  { icona: 'carico', luce: 'calda', scossa: 4 },
    vendemmia:     { icona: 'falcetto', luce: 'verde', forte: true, scossa: 8 },
    linfaRubata:   { icona: 'alambicco', luce: 'verde', forte: true, scossa: 5 },
    mandria:       { icona: 'zoccolo', luce: 'calda', forte: true, scossa: 13 },
    nitrito:       { icona: 'stendardo', luce: 'calda', scossa: 7 },
    // I quattro arrivati in gilda dopo il Giardino
    palaCalda:     { icona: 'palaForno', luce: 'rossa' },
    crosta:        { modo: 'posa', icona: 'crosta', luce: 'rossa', segno: 'impatto', scossa: 3 },
    forno:         { modo: 'vampata', icona: 'forno', luce: 'rossa' },
    infornata:     { icona: 'forno', luce: 'rossa', forte: true, scossa: 9, segno: 'vampata' },
    panePerTutti:  { icona: 'palaForno', luce: 'calda', scossa: 3 },
    crostaDura:    { icona: 'crosta', luce: 'rossa', forte: true, scossa: 5 },
    secchiata:     { icona: 'secchio', luce: 'fredda' },
    risciacquo:    { modo: 'aiuto', icona: 'panni', luce: 'fredda', segno: 'cura' },
    ammollo:       { modo: 'aiuto', icona: 'ammollo', luce: 'fredda', segno: 'cura' },
    granPiena:     { icona: 'secchio', luce: 'fredda', scossa: 6, segno: 'cura' },
    panniSporchi:  { icona: 'panni', luce: 'fredda', forte: true, scossa: 7 },
    liscivia:      { icona: 'corroso', luce: 'fredda', forte: true, scossa: 5 },
    fiocina:       { icona: 'fiocina', luce: 'fredda' },
    allAmo:        { icona: 'corda', luce: 'fredda', forte: true },
    strappo:       { icona: 'fiocina', luce: 'fredda', forte: true, scossa: 5 },
    balena:        { icona: 'balena', luce: 'fredda', forte: true, scossa: 13 },
    retata:        { icona: 'corda', luce: 'fredda', forte: true, scossa: 6 },
    mareGrosso:    { icona: 'onda', luce: 'fredda', forte: true, scossa: 10 },
    petardo:       { icona: 'petardo', luce: 'calda' },
    micciaLunga:   { modo: 'aiuto', icona: 'miccia', luce: 'calda', segno: 'tizzoni' },
    girandola:     { icona: 'girandola', luce: 'calda' },
    fuochiArtificio: { icona: 'stella', luce: 'calda', forte: true, scossa: 9 },
    salvaReale:    { icona: 'petardo', luce: 'calda', forte: true, scossa: 8 },
    razzo:         { icona: 'razzo', luce: 'calda', scossa: 4 },
    bucatoBollente: { icona: 'secchio', luce: 'fredda', forte: true, scossa: 9 },
    fuochiSullAcqua: { icona: 'girandola', luce: 'calda', forte: true, scossa: 10 },
    corda:         { icona: 'corda', luce: 'fredda' },   // lo strattone di chi tiene agganciato un nemico
    // Fosca. Rintocco è più sotto, con quello dei nemici
    veglia:        { modo: 'aiuto', icona: 'candela', luce: 'incanto', scia: 'lutto' },
    fossa:         { icona: 'fossa', luce: 'incanto', segno: 'maledizione', scossa: 4, scia: 'lutto' },
    requiem:       { icona: 'nonMorto', luce: 'incanto', scossa: 8, scia: 'lutto' },
    bloodCurse:    { icona: 'maleficio', luce: 'rossa', scossa: 8, scia: 'maleficio' },
    ultimoSaluto:  { icona: 'lacrima', luce: 'rossa', forte: true, scossa: 12, scia: 'maleficio' },
    // Quelli che si comprano: Gualtiero, Ettore, Ivo e Zaira
    mazzaChiavi:   { icona: 'chiavi', luce: 'fredda' },
    bisturi:       { icona: 'bisturi', luce: 'rossa' },
    trancio:       { icona: 'mannaia', luce: 'rossa' },
    cartaTagliente: { icona: 'carta', luce: 'calda' },
    ceppi:         { modo: 'aiuto', icona: 'ceppi', luce: 'fredda', segno: 'scudo' },
    giroChiave:    { icona: 'manette', luce: 'fredda' },
    portaChiusa:   { icona: 'chiavi', luce: 'fredda', scossa: 5 },
    oraAria:       { icona: 'sole', luce: 'calda', segno: 'cura' },
    pallaPiede:    { icona: 'manette', luce: 'fredda', forte: true, scossa: 9 },
    incisione:     { icona: 'incisione', luce: 'rossa' },
    sutura:        { modo: 'aiuto', icona: 'sutura', luce: 'verde' },
    cuoreAperto:   { icona: 'bisturi', luce: 'rossa', forte: true, scossa: 6 },
    scossaPetto:   { icona: 'fulmine', luce: 'calda', scossa: 5, segno: 'cura' },
    trasfusione:   { icona: 'sangue', luce: 'rossa', segno: 'cura' },
    taglioScelto:  { icona: 'mannaia', luce: 'rossa', forte: true },
    affilare:      { modo: 'aiuto', icona: 'cote', luce: 'calda' },
    mattanza:      { icona: 'mannaia', luce: 'rossa', forte: true, scossa: 12 },
    quartiBue:     { icona: 'lame', luce: 'rossa', forte: true, scossa: 9 },
    frollatura:    { icona: 'osso', luce: 'rossa', forte: true, scossa: 5 },
    buonaSorte:    { modo: 'aiuto', icona: 'buonaSorte', luce: 'calda' },
    malaugurio:    { icona: 'malaugurio', luce: 'incanto', segno: 'maledizione' },
    arcani:        { icona: 'carta', luce: 'calda' },
    laTorre:       { icona: 'fulmine', luce: 'incanto', forte: true, scossa: 10 },
    appeso:        { icona: 'corda', luce: 'incanto', segno: 'maledizione', scossa: 3 },
    infermeria:    { icona: 'sutura', luce: 'verde', scossa: 4 },
    cartaMacello:  { icona: 'mannaia', luce: 'rossa', forte: true, scossa: 9 },
    colpoCaricato: { luce: 'rossa', forte: true },
    attizza:       { luce: 'rossa' },
    vampata:       { modo: 'vampata', icona: 'torcia', luce: 'rossa' },
    eruzione:      { modo: 'vampata', luce: 'rossa', forte: true },
    rete:          { modo: 'rete' },
    bordata:       { modo: 'spazzata', luce: 'calda', forte: true },
    duello:        { luce: 'rossa', forte: true },
    verdetto:      { modo: 'boato', luce: 'rossa', forte: true },
    affondoVetro:  { luce: 'fredda' },
    lancioSchegge: { modo: 'schegge', luce: 'fredda' },
    pioggiaVetro:  { modo: 'schegge', luce: 'fredda', forte: true },
    colpoRegina:   { luce: 'fredda', forte: true },
    raggio:        { modo: 'schegge', luce: 'calda', segno: 'stelle' },
    // Il becchino. badilata: la vanga di piatto; scrive: il registro aperto davanti a tutti. La sua palata sta con quella di Brando
    badilata:      { luce: 'calda', forte: true, scia: 'terra', scossa: 6 },
    scrive:        { luce: 'fredda', righe: 1 },
    scriveDue:     { luce: 'fredda', righe: 2 },
    rintocco:      { modo: 'boato', luce: 'calda', icona: 'campana' },   // anche quello di un nemico ha questo nome: quello di Fosca è in MOSSE
    pioggiaStelle: { modo: 'schegge', luce: 'calda', forte: true, segno: 'stelle' },
    ritocco:       { modo: 'schegge', luce: 'calda', segno: 'cipria', suono: 'soffio' },
    colpoTruccato: { luce: 'rossa', forte: true },
    saccoSabbia:   { modo: 'schegge', luce: 'calda', forte: true, segno: 'sacco', suono: 'posa' },
    scenaMadre:    { modo: 'boato', luce: 'rossa', forte: true },
    accusa:        { modo: 'schegge', luce: 'rossa', segno: 'dito', suono: 'soffio' },
    accusaTutti:   { modo: 'schegge', luce: 'rossa', segno: 'dito', suono: 'soffio' },
    richiamoOrdine: { modo: 'mischia', luce: 'calda' },
    mannaia:       { modo: 'mischia', luce: 'rossa', forte: true },
    arringa:       { modo: 'schegge', luce: 'fredda', segno: 'sigillo', suono: 'soffio' },
    obiezione:     { modo: 'schegge', luce: 'rossa', forte: true, segno: 'dito', suono: 'soffio' },
    sentenza:      { modo: 'schegge', luce: 'calda', forte: true, segno: 'sigillo', suono: 'posa' },
    condannaFinale: { modo: 'boato', luce: 'rossa', forte: true },
    spine:         { modo: 'schegge', luce: 'verde', segno: 'spine', suono: 'posa' },
    canicola:      { modo: 'vampata', luce: 'calda', forte: true },
    pallaNeve:     { luce: 'fredda' },
    grandine:      { modo: 'schegge', luce: 'fredda' },
    gelata:        { modo: 'boato', luce: 'fredda' },
    falciata:      { modo: 'spazzata', luce: 'rossa', forte: true, scossa: 7 },
    potatura:      { modo: 'spazzata', luce: 'fredda', forte: true, scossa: 9 },
    lingua:        { modo: 'infila', luce: 'rossa', filo: 'lingua' },
    morsoCieco:    { modo: 'infila', luce: 'fredda', filo: 'corsa', scia: 'acqua' },
    gancio:        { modo: 'infila', luce: 'fredda', forte: true, filo: 'catena', scia: 'acciaio' },
    arpione:       { modo: 'infila', luce: 'fredda', forte: true, filo: 'arpione', scia: 'acqua' },
    spruzzo:       { luce: 'fredda', scia: 'acqua' },
    pioggiaMonete: { modo: 'schegge', luce: 'calda', forte: true, segno: 'monete' },
    stretta:       { luce: 'calda' },
    monetaRovente: { modo: 'tiro', luce: 'calda', proiettile: 'moneta', scia: 'fuoco' },
    riverbero:     { luce: 'calda', scia: 'acqua' },
    gorgo:         { luce: 'fredda', scia: 'acqua' },
    strattone:     { luce: 'fredda', scia: 'acciaio' },
    piena:         { luce: 'fredda', forte: true, scia: 'acqua' },
    incornata:     { luce: 'rossa', forte: true, scossa: 6 },
    // Casa
    saluto:        { luce: 'calda' },
    strettaMano:   { luce: 'calda', forte: true, scossa: 6 },
    tortaCalda:    { modo: 'schegge', luce: 'calda', segno: 'tizzoni', suono: 'posa' },
    lampioneAcceso: { modo: 'vampata', luce: 'calda' },
    spegneLuce:    { modo: 'boato', luce: 'fredda' },
    paneFresco:    { modo: 'aiuto', luce: 'calda' },
    rammenda:      { modo: 'aiuto', luce: 'calda' },
    palaForno:     { luce: 'rossa', forte: true, scossa: 6 },
    offreLui:      { luce: 'calda' },
    contoSalato:   { luce: 'rossa', forte: true, scossa: 7 },
    brindisi:      { modo: 'schegge', luce: 'calda', segno: 'spruzzo', suono: 'soffio' },
    agoFilo:       { modo: 'infila', luce: 'rossa', filo: 'corsa', scia: 'rosso' },
    prendeMisure:  { luce: 'calda' },
    raccomandata:  { modo: 'schegge', luce: 'rossa', forte: true, segno: 'sigillo', suono: 'posa' },
    cartoline:     { modo: 'schegge', luce: 'calda', segno: 'sigillo', suono: 'soffio' },
    avvisoMora:    { modo: 'schegge', luce: 'rossa', segno: 'dito', suono: 'soffio' },
    pacco:         { modo: 'schegge', luce: 'calda', forte: true, segno: 'sacco', suono: 'posa' },
    letteraNera:   { modo: 'boato', luce: 'fredda', forte: true },
    mestolo:       { luce: 'calda', forte: true, scossa: 7 },
    zuppa:         { modo: 'schegge', luce: 'rossa', segno: 'tizzoni', suono: 'fiamma' },
    sediaVuota:    { modo: 'boato', luce: 'fredda' },
    coltelloTorta: { modo: 'spazzata', luce: 'rossa', forte: true, scossa: 9 },
    carezza:       { modo: 'infila', luce: 'fredda', filo: 'corsa', scia: 'acqua' },
    contro:        { luce: 'rossa', forte: true },             // chi era in posa risponde
    // Il Mezzanino
    serratura:     { modo: 'aiuto', luce: 'fredda' },
    scattoSecco:   { luce: 'fredda', scia: 'acciaio' },
    spolvera:      { modo: 'aiuto', luce: 'calda' },
    contropelo:    { luce: 'calda', scia: 'polvere' },
    apreOmbrello:  { modo: 'aiuto', luce: 'fredda' },
    puntaOmbrello: { modo: 'infila', luce: 'fredda', filo: 'corsa', scia: 'lutto' },
    mandata:       { luce: 'fredda', forte: true, scossa: 4 },
    bracciataLegno: { luce: 'rossa', forte: true, scossa: 8 },
    spallata:      { luce: 'calda' },
    strappaNumero: { luce: 'rossa', scia: 'rosso' },
    indietroFila:  { luce: 'fredda' },
    tagliaCarta:   { modo: 'schegge', luce: 'rossa', segno: 'sigillo', suono: 'soffio' },
    grucciata:     { luce: 'calda', scia: 'oro' },
    numeroSbagliato: { modo: 'boato', luce: 'fredda', icona: 'campana' },
    sportello:     { modo: 'schegge', luce: 'rossa', forte: true, segno: 'macigni', suono: 'posa' },
    tieneDaParte:  { luce: 'fredda', scia: 'lutto' },
    giroChiavi:    { modo: 'spazzata', luce: 'fredda', scossa: 4 },
    segnaRegistro: { modo: 'schegge', luce: 'fredda', segno: 'dito', suono: 'soffio' },
    ultimoGancio:  { luce: 'rossa', forte: true, scossa: 10 },
    fendenteStorto: { luce: 'fredda', scia: 'lutto' },
    spazzataVuota: { modo: 'spazzata', luce: 'fredda' },
    affondoCieco:  { luce: 'rossa', forte: true, scossa: 7 },
    frecciaStorta: { luce: 'fredda' },
    marchioSuDiVoi: { luce: 'rossa' },
    geloAddosso:   { luce: 'fredda', tinta: 0x9fd8ff },
    // Chi ha un ruolo tra i nemici
    scoppio:       { luce: 'rossa', forte: true, scia: 'fuoco' },
    fiatoFuoco:    { modo: 'vampata', luce: 'calda' },
    stoccata:      { luce: 'fredda', scia: 'ghiaccio' },
    suzione:       { luce: 'rossa', scia: 'rosso' },
    // La cima
    calcio:        { luce: 'calda' },
    pestone:       { luce: 'calda', forte: true, scossa: 4 },
    abbraccioVuoto: { luce: 'fredda', forte: true, scossa: 3 },
    manicaLunga:   { modo: 'infila', luce: 'fredda', filo: 'corsa', scia: 'lutto' },
    chiudeCerniera: { modo: 'boato', luce: 'fredda' },
    valigiata:     { luce: 'rossa', forte: true, scossa: 9 },
    mazzoChiavi:   { luce: 'calda', forte: true, scossa: 5 },
    chiudePorta:   { modo: 'schegge', luce: 'rossa', forte: true, segno: 'macigni', suono: 'posa' },
    suonaCampanello: { modo: 'boato', luce: 'calda', icona: 'campana' },
    presentaConto: { modo: 'schegge', luce: 'rossa', segno: 'dito', suono: 'soffio' },
    scalino:       { modo: 'schegge', luce: 'fredda', segno: 'macigni', suono: 'posa' },
    crolloPietre:  { modo: 'schegge', luce: 'rossa', forte: true, segno: 'macigni', suono: 'posa' },
    finestraAccesa: { modo: 'aiuto', luce: 'calda' },
    ultimoPiano:   { luce: 'rossa', forte: true, scossa: 14 },
    desiderio:     { modo: 'schegge', luce: 'calda', forte: true, segno: 'monete' },
    // Il Caporale e chi lavora per lui
    timbro:        { modo: 'schegge', luce: 'rossa', segno: 'sigillo', suono: 'posa' },
    strigliata:    { modo: 'boato', luce: 'rossa' },
    straordinari:  { modo: 'boato', luce: 'fredda', icona: 'campana' },
    trattenuta:    { modo: 'infila', luce: 'rossa', filo: 'corsa', scia: 'oro' },
    penale:        { modo: 'schegge', luce: 'rossa', forte: true, scossa: 8, segno: 'dito', suono: 'soffio' },
    primoGiorno:   { luce: 'calda' },
    inciampo:      { luce: 'calda', scia: 'polvere' },
    // Ribalta, la Stazione
    siSpalanca:    { modo: 'posa', luce: 'rossa' },
    inghiotte:     { luce: 'rossa', forte: true, scossa: 9 },
    spintone:      { luce: 'calda' },
    unghiata:      { luce: 'fredda', scia: 'terra' },
    segnaleVerde:  { modo: 'aiuto', luce: 'calda' },
    bricioleRubate: { luce: 'fredda', scia: 'polvere' },
    annuncioCortese: { modo: 'boato', luce: 'calda', icona: 'campana' },
    annuncioRitardo: { modo: 'boato', luce: 'rossa', icona: 'campana' },
    obliterata:    { modo: 'infila', luce: 'rossa', filo: 'corsa', scia: 'rosso' },
    resto:         { modo: 'schegge', luce: 'calda', segno: 'monete' },
    chiamaPendolare: { modo: 'boato', luce: 'calda', icona: 'campana' },
    fischio:       { modo: 'boato', luce: 'fredda', icona: 'campana' },
    partenza:      { modo: 'schegge', luce: 'rossa', forte: true, scossa: 9, segno: 'macigni', suono: 'posa' },
  },

  /* Due formati, scelti dalla forma della finestra. Tutte le misure sono in pixel del gioco.
     "minimo" è lo spazio che serve per farci stare tutto, "massimo" quello oltre il quale restano i bordi. In mezzo la schermata
     si allarga: "disponi" riceve lo spazio vero e dice dove sta ogni cosa.
     inquadra: quale punto della stanza finisce nell'angolo in alto a sinistra.
     posti: dove poggiano i piedi, in punti della stanza e non dello schermo. nemici: le posizioni quando sono 1, 2, 3, 4 o 5, su due file; in cinque la fila dietro sta più in alto, così nomi e barre non si toccano. Chi viene rianimato prende il posto di chi era caduto. branco: quando un boss ne chiama quattro per volta. traCapi: gli evocati quando i boss sono due, il primo in mezzo a loro. stampede, stampedeTre e risorti: per la Stampede, i boss quando sono due, quando sono tre, e quelli che chiamano. Un posto in più in branco ed evocati serve quando c'è anche uno della squadra, preso.
       Un compagno che non è in "eroi" sta al posto di uno che non è venuto, cominciando dall'ultimo dell'elenco. "quinto" si usa solo in cinque
     comandi: lo spazio di schede dei personaggi, punti e mosse: chi sta dove lo decide scontro/posti.js, con qualsiasi squadra. inFila: le mosse stanno accanto alle schede e non sotto.
     qte: l'angolo in alto a sinistra del richiamo delle ulti e quanto può essere largo, per non finire sotto alle intenzioni di un boss.
     legenda: il pulsante, e il foglio: x, y, larghezza e altezza massime. inBasso: in verticale, se sopra ai nemici non c'è posto, copre il messaggio e le schede dei personaggi, così le icone restano in vista. Con il pubblico il favore si sposta di lato al pulsante
     titolo: terra è dove comincia il prato, torre il centro della porta; eroi: quanto distano da lì; borgo: le case, l'albero e i festoni, sempre contati dalla porta;
             dintorni: dove finiscono villaggio ed eroi a sinistra e a destra della porta, e comincia lo spazio di dintorni.js; clessidra: il centro della costellazione, null se non ci sta; logo: centro e cima; menu: i pulsanti
     borgo: vista è la parte di schermo con la mappa; croce e a: centro e misura dei comandi; pannello: dove non c'è mappa */
  formati: {
    orizzontale: {
      minimo: [640, 360], massimo: [1440, 760],
      disponi(largo, alto) {
        const piu = alto - 360, l = Math.min(largo, 840), s = Math.floor((largo - l) / 2);   // s: margine ai lati dei comandi
        return {
          largo, alto, inquadra: [-Math.floor((largo - 640) / 2), -piu],
          posti: { eroi: { lui: [236, 226], lei: [156, 210], chierica: [84, 224], quinto: [32, 208], pietra: [304, 214] },
                   sei: [[304, 214], [249, 228], [194, 208], [140, 226], [86, 208], [32, 226]],   // in sei si stringono, e stanno come li mette in fila la regola: da davanti a dietro
                   nemici: [[[470, 222]], [[420, 226], [552, 212]], [[384, 228], [488, 206], [586, 226]], [[366, 230], [442, 204], [518, 230], [594, 204]], [[362, 238], [424, 196], [480, 238], [538, 196], [592, 238]]],
                   capo: [486, 210], coppia: [[442, 208], [594, 204]], stampede: [[430, 208], [582, 204], [508, 196], [362, 204]], stampedeTre: [[410, 208], [586, 206], [498, 188], [350, 204]], risorti: [[366, 232], [470, 236], [560, 240], [620, 238], [420, 246], [520, 248]], trono: [592, 197], evocati: [[380, 228], [586, 228], [456, 242]], branco: [[422, 204], [532, 204], [350, 232], [604, 232], [438, 242]], traCapi: [[518, 230], [366, 230]] },
          cima: 0, scena: 249 + piu,          // la stanza si vede tra queste due altezze
          turni: [4, 4], favore: [30, 44], legenda: { tasto: [4, 44], foglio: [4, 67, 304 + Math.floor((largo - 640) / 2), 72 + piu] }, round: [221, 8], buff: [largo - 266, 4, 82, 28], pausa: [largo - 322, 4, 52, 28], tasti: 4,
          messaggio: { x: s + 7, y: 253 + piu, largo: l - 14, righe: 2 },
          comandi: { x: s + 4, y: 283 + piu, largo: l - 8, alto: 74, punti: 285 + piu, mosse: 300 + piu, altoMosse: 57, inFila: true },
          fascia: { y: 104 + Math.floor(piu / 2), scala: 3, ritratto: 78 },
          qte: [0, 74 + Math.floor(piu / 2), 300],
          finestra: 600,
          titolo: { terra: alto - 74, torre: Math.floor(largo * 0.72), luna: [Math.floor(largo * 0.53), 62], eroi: { lui: [-112, 36], lei: [-160, 46], chierica: [118, 40], pietra: [158, 50], gladiatrice: [-206, 38], fuochista: [-72, 54], assassino: [-246, 50], prefica: [78, 58], carceriere: [-36, 60], cerusico: [-134, 60], macellaio: [138, 62], cartomante: [-184, 60] },
                    borgo: { blu: -166, rosso: 76, verde: 140, albero: -118, lampioni: [-94, 204], festoni: [[-68, -166], [66, 204]], locanda: 108, turisti: [90, 104, -76, 206] },
                    dintorni: [-264, 226], clessidra: largo < 900 || alto < 460 ? null : [Math.floor(largo * 0.53), Math.floor(alto * 0.41)],
                    logo: [Math.floor(largo * 0.29), Math.floor(alto * 0.09)], menu: { x: Math.floor(largo * 0.29) - 110, y: Math.floor(alto * 0.09) + 134, largo: 220 } },
          borgo: { vista: [0, 0, largo, alto], croce: [74, 286 + piu, 32], a: [largo - 62, 292 + piu, 27], dialogo: { x: Math.floor((largo - 480) / 2), y: 270 + piu, largo: 480, righe: 3 } },
        };
      },
    },
    verticale: {
      minimo: [360, 640], massimo: [1080, 1080],
      disponi(largo, alto) {
        const piu = alto - 640, giu = Math.min(48, Math.floor(piu / 3)), l = Math.min(largo, 560), s = Math.floor((largo - l) / 2);   // giu: quanto pavimento in più si vede
        const croce = s + 98 + Math.floor((l - 360) / 6);
        return {
          largo, alto, inquadra: [140 - Math.floor((largo - 360) / 2), giu - piu - 40],
          posti: { eroi: { lui: [312, 368], lei: [240, 358], chierica: [182, 372], quinto: [452, 374], pietra: [386, 376] },
                   sei: [[452, 362], [398, 376], [344, 360], [290, 376], [236, 360], [182, 376]],
                   nemici: [[[370, 250]], [[284, 250], [426, 232]], [[238, 238], [340, 256], [446, 234]], [[190, 256], [278, 224], [366, 256], [454, 224]], [[188, 266], [256, 220], [322, 266], [390, 220], [456, 266]]],
                   capo: [372, 246], coppia: [[278, 240], [454, 236]], stampede: [[278, 246], [454, 242], [366, 226], [196, 238]], stampedeTre: [[240, 250], [458, 246], [350, 218], [206, 232]], risorti: [[214, 256], [330, 268], [420, 272], [460, 282], [270, 288], [180, 278]], trono: [452, 226], evocati: [[214, 250], [454, 264], [312, 280]], branco: [[232, 226], [460, 264], [170, 268], [296, 264], [378, 290]], traCapi: [[366, 258], [190, 258]] },
          cima: 76, scena: 424 + piu,
          turni: [4, 38], favore: [30, 81], legenda: { tasto: [4, 81], ...(piu - giu < 70 ? { foglio: [4, 427 + piu, Math.min(largo, 400) - 36, 108], inBasso: true } : { foglio: [4, 107, Math.min(largo, 400) - 36, 108] }) }, round: [4, 8], buff: [largo - 86, 42, 82, 28], pausa: [largo - 142, 42, 52, 28], tasti: 4,
          messaggio: { x: s + 7, y: 429 + piu, largo: l - 14, righe: 3 },
          comandi: { x: s + 4, y: 474 + piu, largo: l - 8, alto: 74, punti: 553 + piu, mosse: 568 + piu, altoMosse: 68 },
          fascia: { y: 214 + Math.floor(piu / 2), scala: 2, ritratto: 38 },
          qte: [0, 112 + Math.floor(piu / 2), Math.floor(largo / 2) + 20],
          finestra: Math.min(600, largo - 12),
          titolo: { terra: alto - 236, torre: Math.floor(largo / 2) + 104, luna: [Math.floor(largo / 2) - 116, 214 + Math.floor(piu / 6)], eroi: { lui: [-100, 34], lei: [-146, 42], chierica: [-194, 36], pietra: [54, 44], gladiatrice: [-240, 46], fuochista: [-64, 48], assassino: [10, 54], prefica: [-28, 36], carceriere: [-268, 54], cerusico: [-122, 51], macellaio: [30, 32], cartomante: [-172, 52] },
                    borgo: { verde: -282, blu: -214, rosso: -146, albero: -178, lampioni: [-82, -222], festoni: [[-68, -284]], locanda: -248, turisti: [-250, -236, -272, -68] },
                    dintorni: [-300, 84], logo: [Math.floor(largo / 2) - 72, 38 + Math.floor(piu / 6)], menu: { x: Math.floor(largo / 2) - 130, y: alto - 184, largo: 260 } },
          borgo: { vista: [0, 0, largo, 430 + piu], croce: [croce, 536 + piu, 38], a: [largo - croce + 18, 536 + piu, 36],
                   dialogo: { x: s + 6, y: 326 + piu, largo: l - 12, righe: 4 }, pannello: [0, 430 + piu, largo, 210] },
        };
      },
    },
  },
  // La schermata del titolo. ogni: millisecondi tra uno scatto e l'altro; piano: scatti per accendere la finestra dopo
  // logo: misura delle lettere, spessore in basso e contorno. I fogli li disegna strumenti/disegna-titolo.js
  titolo: {
    fogli: Object.fromEntries(['piano', 'finestra', 'base', 'luna', 'monti', 'bosco-lontano', 'bosco-vicino', 'nube', 'prato', 'piano-fucina', 'piano-arena', 'piano-castello', 'piano-osservatorio', 'piano-teatro', 'piano-tribunale', 'piano-giardino', 'piano-pozzo', 'piano-casa', 'piano-mezzanino', 'piano-cima', 'stendardo-cripta', 'stendardo-fucina', 'stendardo-arena', 'stendardo-castello', 'stendardo-osservatorio', 'stendardo-teatro', 'stendardo-tribunale', 'stendardo-giardino', 'stendardo-pozzo', 'stendardo-casa', 'stendardo-mezzanino', 'stendardo-cima', 'piano-spenta', 'base-spenta', 'albero', 'albero-fiorito', 'lampione', 'locanda', 'turista-0', 'turista-1', 'turista-2',
                               'monti-lontani', 'velo', 'pipistrello-0', 'pipistrello-1', 'gilda-accesa', 'cantiere', 'strega-accesa', 'colle', 'cancello', 'lapide', 'lapide-vinta', 'fatuo-accesa-0', 'fatuo-accesa-1', 'falo-accesa-0', 'falo-accesa-1',
                               'mulino', 'mulino-accesa', 'pale-0', 'pale-1', 'pale-2', 'pozzo', 'orto', 'rovina', 'pino', 'secco', 'ceppo', 'steccato', 'ciuffo', 'fiori', 'sassi', 'grotta-lontana', 'grotta-volta', 'grotta-puntelli', 'filone-accesa',
                               ...['verde', 'blu', 'rosso'].flatMap(c => ['casa-' + c, `casa-${c}-accesa`])].map(n => [n, `segnaposto/titolo-${n}.png`]).concat([['ombre', 'segnaposto/albero-ombre.png'], ...['ribalta-skyline', 'ribalta-ingresso', 'ribalta-casa', 'ribalta-montacarichi'].map(n => [n, `segnaposto/${n}.png`])])),
    // Un cielo per ogni livello del villaggio, sempre di notte: più la torre dà, più il cielo si fa rosso
    cieli: [{ fondo: 0x15172c, alone: 0x20233e, stella: 0xb0b2d0, spenta: 0x42446a, lontano: 0x1a1d38, velo: 0x1f2240, ogni: 2600 },
            { fondo: 0x201a30, alone: 0x302640, stella: 0xb8a8bc, spenta: 0x54445c, lontano: 0x261f3a, velo: 0x2d243e, ogni: 6000 },
            { fondo: 0x2c1824, alone: 0x44222c, stella: 0xc09c94, spenta: 0x6a4044, lontano: 0x2b1c30, velo: 0x3a2030, ogni: 5000 }],   // ogni: una stella ogni tanti pixel; lontano e velo: i monti in fondo e le nuvole sottili
    prato: 0x29393d, sentiero: 0x504a50, strada: 0x3a4246, luce: 0x8e6a48,
    ogni: 110, piano: 7, nubi: [[0.1, 0.2, 5], [0.62, 0.36, 3], [0.85, 0.12, 4]],   // nubi: x e y in parti di schermo, scatti per pixel
    // I progressi si vedono qui. torre: dal basso, un piano per ogni capo; quando cade restano accese tutte e due le finestre, e se è un boss
    // si appende il suo stendardo. I piani di una regione si colorano la prima volta che ci si entra: prima sono pietra come gli altri.
    // borgo: quanti di quei capi devono essere caduti perché ogni cosa si accenda. paese: ciò che c'è da quel livello del villaggio in poi,
    // come nel borgo in cui si cammina: resta povero per due regioni, poi arrivano i turisti
    torreCapi: [{ capo: 'guardiano', regione: 'cripta' }, { capo: 're', regione: 'cripta', stendardo: 'stendardo-cripta' },
                { capo: 'capomastro', regione: 'fucina' }, { capo: 'colosso', regione: 'fucina', stendardo: 'stendardo-fucina' },
                { capo: 'beniamino', regione: 'arena' }, { capo: 'campionessa', regione: 'arena', stendardo: 'stendardo-arena' },
                { capo: 'mastro', regione: 'castello' }, { capo: 'regina', regione: 'castello', stendardo: 'stendardo-castello' },
                { capo: 'orologiaio', regione: 'osservatorio' }, { capo: 'astronoma', regione: 'osservatorio', stendardo: 'stendardo-osservatorio' },
                { capo: 'suggeritore', regione: 'teatro' }, { capo: 'impresario', regione: 'teatro', stendardo: 'stendardo-teatro' },
                { capo: 'avvocato', regione: 'tribunale' }, { capo: 'giudice', regione: 'tribunale', stendardo: 'stendardo-tribunale' },
                { capo: 'spaventapasseri', regione: 'giardino' }, { capo: 'orso', regione: 'giardino' }, { capo: 'giardiniera', regione: 'giardino', stendardo: 'stendardo-giardino' },
                { capo: 'verricello', regione: 'pozzo' }, { capo: 'riflesso', regione: 'pozzo' }, { capo: 'custode', regione: 'pozzo', stendardo: 'stendardo-pozzo' },
                { capo: 'guardarobiera', regione: 'mezzanino' }, { capo: 'entita', regione: 'mezzanino', stendardo: 'stendardo-mezzanino' },
                { capo: 'postino', regione: 'casa' }, { capo: 'padrona', regione: 'casa', stendardo: 'stendardo-casa' },
                { capo: 'portinaio', regione: 'cima' }, { capo: 'torre', regione: 'cima', stendardo: 'stendardo-cima' }],
    // Dopo il finale "meta" la torre è spenta: tutti i piani e la porta usano questi disegni, e non si accende più nessuna finestra
    spenta: { piano: 'piano-spenta', base: 'base-spenta' },
    pianiRegione: { fucina: 'piano-fucina', arena: 'piano-arena', castello: 'piano-castello', osservatorio: 'piano-osservatorio', teatro: 'piano-teatro', tribunale: 'piano-tribunale', giardino: 'piano-giardino', pozzo: 'piano-pozzo', mezzanino: 'piano-mezzanino', casa: 'piano-casa', cima: 'piano-cima' },
    borgo: { blu: 0, verde: 1, rosso: 1, albero: 2, lampioni: 0 },
    paese: { locanda: 2, turisti: 2, festoni: 2, fuochi: 3 },
    festoni: { filo: 0x14111c, luci: [0xffd27a, 0xff8468, 0x8fe08a, 0xc4b4ff], fumo: 0x4b5287 },
    // Ciò che sta attorno al paese, dove c'è spazio (dintorni.js). posti: dal più importante, quello che resta fuori per ultimo; largo: quanto occupa; ordine: da sinistra a destra
    dintorni: {
      bordo: 6, stacco: 8, menuAlto: 132,     // menuAlto: quanto scende il menu con tutte le voci
      posti: { gilda: { largo: 244, ordine: 6 }, cimitero: { largo: 200, ordine: 1 }, strega: { largo: 84, ordine: 2 }, mulino: { largo: 74, ordine: 3 }, pozzo: { largo: 60, ordine: 5 }, orto: { largo: 112, ordine: 4 }, rovina: { largo: 66, ordine: 0 } },
      // Dove stanno quelli della gilda attorno al fuoco, contando dal centro. Senza la casa: quanto spazio ci vuole almeno, e quanto più giù stanno per non finire sotto al menu
      bivacco: { fuoco: 52, minimo: 150, giu: 14, attorno: { vera: [-36, 40], marina: [-70, 52], selva: [36, 38], tullio: [66, 54], nerina: [-104, 40], juan: [104, 42], cesira: [98, 58], linda: [-42, 58], nilo: [36, 58], zeno: [-98, 58] } },
      lapidi: ['re', 'colosso', 'campionessa', 'regina', 'astronoma', 'impresario', 'giudice', 'giardiniera', 'custode'],
      file: [[-74, 12], [-56, 21], [-38, 13], [-32, 30], [-14, 19], [34, 18], [42, 29], [60, 13], [76, 10]],   // dove, contando dal centro e dai piedi del colle
      riempitivi: ['pino', 'secco', 'steccato', 'pino', 'ceppo', 'secco'], passo: 52,
      prato: { ogni: 1100, cose: ['ciuffo', 'ciuffo', 'sassi', 'ciuffo', 'fiori'] },
      occhi: { ogni: 190, colore: 0xd8b04a },
      veli: [[0.02, 0.34, 4], [0.4, 0.5, 6], [0.62, 0.16, 5], [0.86, 0.42, 4], [0.2, 0.62, 7]],   // x e y in parti di cielo, scatti per pixel
      stormo: { ogni: 420, anticipo: 40, colore: 0x0e0b14, posti: [[0, 0], [-13, 7], [-22, -6], [-34, 3], [-41, 12], [-52, -2]] },
      cadente: { ogni: 130, lunga: 14 },
      stelle: { punti: [[-26, -40], [26, -40], [0, 0], [-26, 40], [26, 40]], linee: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
    },
    logo: { scala: 5, spesso: 5, contorno: 3, colore: 0xffe08a, lato: 0xb8662f },
  },

  // La torre accanto alla scelta della zona, fatta con i fogli del titolo. largo: del disegno, nei due formati (in orizzontale una parte dello schermo)
  // suolo: quanto terreno si vede sotto; terra e piano: altezza del piano terra e degli altri; margine: quanto può uscire l'ultimo dall'alto
  // finestre: dal centro, dove si accendono; targa: larghezza dei nomi; fila: distanza tra chi aspetta davanti alla porta; luna e nubi: come nel titolo
  // Il foglio della Guida (scuola.js). bordo: stacco dai lati; riga: altezza di una riga; quiete: millisecondi prima che si possa andare avanti
  scuola: { bordo: 8, riga: 13, quiete: 250 },
  // I consigli (consigli.js) usano lo stesso foglio, ma arrivano senza essere chiesti: più quiete, perché chi stava per scegliere una mossa non lo chiuda senza averlo visto. perScontro: quanti al massimo
  consigli: { perScontro: 2, quiete: 500 },
  torre: { largo: { verticale: 132, orizzontale: 0.34, minimo: 224, massimo: 400 }, suolo: 14, terra: 84, piano: 56, margine: 6, finestre: [-24, 12], targa: 92, targaTerra: 4, fila: 20,
           luna: [34, 46], nubi: [[0.62, 0.07], [-0.2, 0.34], [0.7, 0.5]], piede: 50,   // piede: spazio per il pulsante con cui si entra
           // Il buco di Ribalta (ribalta.js): si scende. cima: fin dove arriva la città; piano: quanto è alta un'area; pozzo: metà larghezza dello scavo; terra, sasso, parete e buio: i colori, per ogni area sempre più scuri; cavo: del montacarichi
           buco: { cima: 84, piano: 88, pozzo: 60, scala: 14, targa: 8, suolo: 0x434660, terra: [0x2b2738, 0x231f30, 0x1b1826, 0x12101a], sasso: [0x3c3850, 0x322d44, 0x282436, 0x1a1824], parete: 0x6a667e, buio: [0x1c1b2c, 0x171624, 0x12111c, 0x0b0a12], gradino: 0x8a86a0, cavo: 0x8a8fa8, ferro: 0x565a74, lume: 0xe0a84c },
           cantiere: { palo: 0x7a5236, asse: 0xb07a45 },   // l'impalcatura davanti a una zona in lavorazione
           frecce: { l: 40, a: 36, stacco: 8 },   // i pulsanti con cui si sale e si scende di un piano
           // sotto: i Sotterranei, scavati nella terra. targa: dove sta il loro nome
           sotto: { alto: 46, targa: 27, terra: 0x2b2130, sasso: 0x43364a, muro: 0x4b4a6b, buio: 0x171420, torcia: 0x7a5236, fiamma: [0xff9a3c, 0xffe08a], occhi: 0xff5a4a } },

  /* La squadra in cammino sopra alla barra (viaggio.js). terra: a che altezza dello schermo; dura, ogni e tenda: millisecondi di tutta la strada, di un passo e delle bande nere; corre: quante volte
     più in fretta dopo un tocco; passo e stacco: quanto sta dietro ognuno, e quanto di più la seconda squadra, in pixel del disegno; siVede: quanta torre sta nello schermo dalla porta in poi.
     strisce: dal fondo, giu sposta in basso, corre è quanto scorrono. mete: posto è quanto resta dopo la fine della barra; disegni, dove sta il centro di ognuno, contato da lì */
  viaggio: { terra: 0.68, scala: 2, margine: 16, alta: 12, dura: 1600, ogni: 110, tenda: 140, corre: 4, passo: 13, stacco: 8, stelle: 2600, siVede: 0.35,
             strisce: [{ nome: 'monti', giu: 6, corre: 0.12 }, { nome: 'bosco-lontano', giu: 6, corre: 0.3 }, { nome: 'bosco-vicino', giu: 8, corre: 0.6 }],
             mete: { borgo: { posto: 14, disegni: [['albero', -88], ['casa-verde-accesa', -56], ['casa-blu-accesa', 8]] }, cimitero: { posto: 34, disegni: [['colle', 0], ['cancello', 0]] },
                     strega: { posto: 26, disegni: [['strega-accesa', 0]] }, gilda: { posto: 34, disegni: [['gilda-accesa', 0]] },
                     // Ribalta: dalla strada si vede in fondo (ribalta), e quando ci si è dentro le strisce sono i suoi palazzi. buco: la balaustra e le scale
                     ribalta: { posto: 64, disegni: [['ribalta-skyline', -64], ['ribalta-skyline', 60], ['ribalta-casa', 30]] },
                     ...Object.fromEntries([['buco', { posto: 40, disegni: [['ribalta-ingresso', 20]] }], ['citta', { posto: 40, disegni: [['ribalta-casa', 20]] }]].map(([dove, m]) => [dove, { ...m, fondo: 0x14152a, schegge: 0x4c5078, suolo: 0x434660, strisce: [{ nome: 'ribalta-skyline', giu: 0, corre: 0.3 }] }])),
                     // Sottoterra non ci sono cielo, luna e prato: colori e strisce suoi. su: la striscia pende dall'alto
                     vena: { posto: 40, disegni: [['filone-accesa', 34]], fondo: 0x15131f, schegge: 0x2c4468, suolo: 0x2a2634,
                             strisce: [{ nome: 'grotta-lontana', giu: 2, corre: 0.12 }, { nome: 'grotta-volta', su: true, corre: 0.3 }, { nome: 'grotta-puntelli', giu: 2, corre: 0.6 }] } } },

  /* Il borgo visto dall'alto. mappe: il terreno e ciò che copre chi passa dietro. passi: tre righe (giù, su, di lato) per
     tre passi, 16x24. passo, corsa, giro e lettera: millisecondi per una casella
     camminando o di corsa, per girarsi e per una lettera di dialogo. vita: colori di ciò che si muove da solo; ogni: millisecondi tra uno scatto e l'altro */
  borgo: {
    zoom: 2, riempi: 'borgo',                 // l'ingrandimento cresce quando la finestra è più grande di questa mappa
    passo: 200, corsa: 125, giro: 90, lettera: 16, vuoto: 0x0d0e16,
    // La mappa in piccolo nell'angolo (mappina.js). casella: quanto è grande una casella del villaggio, secondo lo schermo; largo e alto: quante ce ne stanno, il villaggio intero; terreno: i colori delle lettere di mappe.js; oggetti: quelli che si vedono, per tetto o per tipo
    mappina: { casella: largo => (largo < 800 ? 2 : 3), largo: 28, alto: 27,
      terreno: { '.': 0x33503c, ',': 0x33503c, f: 0x33503c, ':': 0x8a7458, '~': 0x3a6fa8, o: 0x5e4230, '#': 0x1b3029, b: 0x1b3029, '=': 0x6e5238,
                 R: 0x2a2838, s: 0x5a5468, i: 0x7a5c40, v: 0x4a5a8c, w: 0x2c4c78,
                 q: 0x565a74, N: 0x1c1e30, H: 0x6a6684, F: 0x5a5866 },
      oggetti: { rosso: 0xb0432f, blu: 0x4656a8, verde: 0x4f9150, torre: 0xa9a6bd, locanda: 0x9a6a3c, rovina: 0x55506a, forgia: 0xd0702c, sedeGilda: 0xb08a4a, salaArmi: 0xb08a4a, carro: 0x9a6a3c, bancarella: 0x9a6a3c, grandeAlbero: 0x9a7be0, pozzo: 0x7a7894, fontana: 0x5a9ad0, alberoSecco: 0x7a7894, tomba: 0x7a7894, casaStrega: 0x6f9a48,
                 magazzini: 0xb04a5a, palazzo: 0x3c4058, accademia: 0x98a0b8, sedeRibalta: 0x2f8a94, officina: 0xd0702c, palestra: 0x8a7c68, stazione: 0x4a6ab0, buco: 0x0c0b14, montacarichi: 0xa4774a, ombrelli: 0xb9482f, corriera: 0x2f6a72, fermata: 0x2f8a94,
                 frana: 0x7a7894, bocca: 0xd0a050, filone: 0x8fc8ff, armatura: 0x9a6a3c } },
    mappe: Object.fromEntries(['mappa-borgo', 'mappa-borgo-2', 'mappa-borgo-3', 'mappa-borgo-4', 'mappa-borgo-5', 'mappa-negozio', 'mappa-emporio', 'mappa-casa', 'mappa-casetta', 'mappa-cimitero', 'mappa-cimitero-4', 'mappa-casaStrega', 'mappa-gilda', 'mappa-miniera', 'mappa-vena'].map(m => [m, [`segnaposto/${m}.png`, `segnaposto/${m}-sopra.png`]]).concat(
      // Ribalta: la città resta la stessa a ogni tappa, cambia solo il buco
      ['', 'Magazzini', 'Accademia', 'Officina', 'Palestra', 'Sede'].flatMap(n => (n ? [''] : ['', '-2', '-3', '-4']).map(tappa => [`mappa-ribalta${n}${tappa}`, [`segnaposto/mappa-ribalta${n}.png`, `segnaposto/mappa-ribalta${n}-sopra.png`]])))),
    grandi: { 'segnaposto/passo-juan.png': { largo: 32, alto: 32 } },   // i fogli dei passi con caselle diverse da 16x24
    passi: { lui: 'segnaposto/passo-john.png', lei: 'segnaposto/passo-jane.png', chierica: 'segnaposto/passo-chierica.png', pietra: 'segnaposto/passo-pietra.png', gladiatrice: 'segnaposto/passo-gladiatrice.png', fuochista: 'segnaposto/passo-fuochista.png', assassino: 'segnaposto/passo-assassino.png', prefica: 'segnaposto/passo-prefica.png', mercante: 'segnaposto/passo-mercante.png',
             vera: 'segnaposto/passo-vera.png', marina: 'segnaposto/passo-marina.png', selva: 'segnaposto/passo-selva.png', tullio: 'segnaposto/passo-tullio.png', nerina: 'segnaposto/passo-nerina.png', juan: 'segnaposto/passo-juan.png',
             carceriere: 'segnaposto/passo-carceriere.png', cerusico: 'segnaposto/passo-cerusico.png', macellaio: 'segnaposto/passo-macellaio.png', cartomante: 'segnaposto/passo-cartomante.png', cesira: 'segnaposto/passo-cesira.png', linda: 'segnaposto/passo-linda.png', nilo: 'segnaposto/passo-nilo.png', zeno: 'segnaposto/passo-zeno.png',
             anziano: 'segnaposto/passo-anziano.png', custode: 'segnaposto/passo-custode.png', bambina: 'segnaposto/passo-bambina.png', contadino: 'segnaposto/passo-contadino.png', madre: 'segnaposto/passo-madre.png',
             turista: 'segnaposto/passo-turista.png', viaggiatrice: 'segnaposto/passo-viaggiatrice.png', guida: 'segnaposto/passo-guida.png', cliente: 'segnaposto/passo-cliente.png', fabbro: 'segnaposto/passo-fabbro.png',
             liutaia: 'segnaposto/passo-liutaia.png', flautista: 'segnaposto/passo-flautista.png', signora: 'segnaposto/passo-signora.png', becchino: 'segnaposto/passo-becchino.png', strega: 'segnaposto/passo-strega.png', capogilda: 'segnaposto/passo-capogilda.png', passante: 'segnaposto/passo-passante.png',
             fratello: 'segnaposto/passo-fratello.png', tamburina: 'segnaposto/passo-tamburina.png', scalzo: 'segnaposto/passo-scalzo.png', ottavia: 'segnaposto/passo-ottavia.png', caporale: 'segnaposto/passo-caporale.png',
             ...Object.fromEntries(['autista', 'registrar', 'strillone', 'lampionaio', 'vedova', 'arganista', 'ombrellaia', 'valigiaio', 'commessa', 'rettrice', 'fabbra', 'maestra'].map(n => [n, `segnaposto/passo-ribalta-${n}.png`])), capoRibalta: 'segnaposto/passo-capogilda.png',   // la gente di Ribalta
             ...Object.fromEntries(['minatrice', 'carrettiere', 'scavatore', 'capocava'].map(n => [n, `segnaposto/passo-${n}.png`])) },   // i nani della miniera
    // Ciò che cambia durante la partita: prima e dopo. Le tombe si aprono quando si batte chi c'è sepolto, l'albero quando si parla con il becchino
    cose: { buco: ['segnaposto/ribalta-buco.png', 'segnaposto/ribalta-macerie.png'], montacarichi: ['segnaposto/ribalta-montacarichi.png'], fermata: ['segnaposto/fermata-corriera.png'],   // la fermata sta nel borgo, e arriva con i primi disegni
            sedeGilda: ['segnaposto/cantiere-gilda.png', 'segnaposto/sede-gilda.png'], alberoSecco: ['segnaposto/albero-secco.png', 'segnaposto/albero-ombre.png', 'segnaposto/albero-sangue.png'],
            fontana: ['segnaposto/fontana-coppia.png', 'segnaposto/fontana-senza-teste.png'], fossaComune: ['segnaposto/fossa-aperta.png', 'segnaposto/fossa-senza-vanga.png'],
            solchi: ['segnaposto/solchi.png'], registro: ['segnaposto/registro.png'], vanga: ['segnaposto/vanga.png'], freccia: ['segnaposto/cartello-freccia.png'], impronte: ['segnaposto/impronte.png'], tombaBecchino: ['segnaposto/tomba-becchino.png'], fossePiccole: ['segnaposto/fosse-piccole.png'], salaArmi: ['segnaposto/sede-armi.png'], carro: ['segnaposto/carro.png', 'segnaposto/carro-pieno.png'],
            ...Object.fromEntries([['guardiano', 're'], ['capomastro', 'colosso'], ['beniamino', 'campionessa'], ['mastro', 'regina'], ['orologiaio', 'astronoma'], ['suggeritore', 'impresario'], ['avvocato', 'giudice'], ['spaventapasseri', 'orso', 'giardiniera'], ['verricello', 'riflesso', 'custode']].flatMap(fila => [...fila.slice(0, -1).map(g => [g, ['segnaposto/tomba-chiusa.png', `segnaposto/tomba-${g}.png`]]), ...fila.slice(-1).map(b => [b, ['segnaposto/tomba-chiusa-boss.png', `segnaposto/tomba-${b}.png`]])])) },
    volti: { ...Object.fromEntries(['minatrice', 'carrettiere', 'scavatore', 'capocava'].map(n => [n, [0, 3]])), bambina: [0, 4], fratello: [0, 2], strega: [0, 1], juan: [8, 1] },               // da dove si ritaglia il volto, 16x16; per gli altri [0, 0]
    // La moneta di Juan: quanto è grande, quanto sale, i mezzi giri che fa, quanto dura e quanto resta. facce: rettangoli dal centro [x, y, largo, alto], testa e croce
    moneta: { raggio: 26, alto: 150, giri: 14, ms: 1300, resta: 1100, colori: { nero: 0x14111c, bordo: 0xb8861f, oro: 0xffd45a },
              facce: [[[-12, 5, 24, 6], [-12, -8, 4, 13], [8, -8, 4, 13], [-2, -11, 4, 16], [-7, -3, 14, 8]], [[-12, -10, 6, 14], [6, -10, 6, 14], [-10, 3, 6, 6], [4, 3, 6, 6], [-6, 7, 12, 5]]] },
    vetrina: { alta: 96, nera: 0x14111c },    // la fila dei sei quando apre la gilda; nera: chi non si è ancora trovato
    banchi: { commessa: 'negozio', rettrice: 'albero', fabbra: 'fabbro', maestra: 'palestra', capoRibalta: 'squadraGilda' },   // a Ribalta: che pagina apre chi sta dietro a un banco
    cacciati: [220, 0.012],                   // quanto dura e quanto è forte la scossa quando la torre butta fuori
    // pianerottolo si vede nella torre, prima dell'ultimo riposo; torre è quello che si dicono dopo il finale
    scene: { pianerottolo: Array.from({ length: 16 }, (_, i) => ['lui', 'lei'][i % 2]), torre: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'],
              strada: ['lui', 'lei'], inDue: ['resta', 'preso', 'avviso', 'avviso'], risorti: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'avviso'], quiete: ['lei', 'lui', 'lei', 'lui', 'lei'], pista: ['lei', 'lui', 'lei', 'lui', 'lei', 'avviso'], sepolti: ['lapidi', 'lei', 'lui', 'lei', 'avviso'], ombra: ['becchino', 'lui', 'lei', 'becchino', 'lui', 'becchino', 'lei', 'becchino', 'lui', 'becchino', 'lei'],
             riposo: ['becchino', 'lui', 'becchino', 'lei', 'becchino', 'lui', 'becchino', 'lei', 'becchino', 'lui', 'becchino', 'lei', 'becchino', 'registro', 'becchino', 'lui'], pietra: ['avviso', 'lui', 'lei', 'avviso'], padrona: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui'], inizio: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui'], guardiano: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], re: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei'],
             colosso: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui'], campionessa: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], regina: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], astronoma: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], impresario: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], giudice: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui'], giardiniera: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei'], custode: ['lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'lui'], bimbo: ['bimbo'], cimitero: ['becchino', 'lui', 'becchino', 'lei', 'becchino', 'lui', 'becchino'], cresciuto: ['avviso'], ricco: ['avviso'], squadra: ['avviso', 'avviso'], sesto: ['avviso'], cantiere: ['avviso'], permesso: ['avviso', 'capogilda', 'lui', 'capogilda', 'lei', 'capogilda', 'lui', 'capogilda', 'lui', 'capogilda', 'lei', 'capogilda'], sede: ['avviso', 'capogilda', 'lui', 'lei', 'capogilda', 'lei', 'capogilda'], indizio: ['capogilda', 'lui', 'capogilda', 'lei', 'capogilda'], passante: ['passante', 'lui', 'passante', 'lei', 'passante', 'lui', 'passante'], sfidaVinta: ['passante', 'lei', 'passante'], forgia: ['avviso'], strega: ['avviso'], incontro: ['strega', 'lui', 'strega', 'lei', 'strega', 'lui', 'strega', 'lei', 'strega', 'lui', 'strega', 'lei', 'strega', 'lui'], promossi: ['strega', 'lei', 'strega'], autografo: ['turista', 'lui', 'lei', 'lui', 'turista', 'lei', 'lui'],
             carro: ['carro', 'capogilda', 'lui', 'capogilda', 'lei', 'capogilda', 'lui', 'capogilda'], trovatiGalera: ['carceriere', 'cerusico', 'lei', 'carceriere', 'carceriere', 'avviso'], trovatiBanco: ['cartomante', 'macellaio', 'lui', 'macellaio', 'cartomante', 'avviso'], trovatiBucato: ['cesira', 'linda', 'lui', 'linda', 'cesira', 'avviso'], trovatiBotti: ['zeno', 'nilo', 'lei', 'nilo', 'lui', 'zeno', 'avviso'],
             caporale: ['caporale', 'lei', 'caporale', 'lui', 'caporale', 'capogilda', 'avviso'], fineRapporto: ['capogilda', 'carceriere', 'cerusico', 'macellaio', 'cartomante', 'cesira', 'linda', 'nilo', 'zeno', 'capogilda', 'lui', 'capogilda'],
             // Ribalta (ribalta.js). Quelle che finiscono in "Gia" sono per chi la sede nel borgo ce l'aveva già
             lettera: ['avviso', 'lei', 'lui', 'lei', 'lui', 'lei', 'avviso'], letteraGia: ['avviso', 'capogilda', 'lui', 'capogilda', 'lei', 'capogilda', 'avviso'],
             ribalta: ['autista', 'lui', 'autista', 'lei', 'capoRibalta', 'lui', 'capoRibalta', 'lei', 'capoRibalta', 'lui', 'capoRibalta'], ribaltaGia: ['autista', 'lui', 'autista', 'lei', 'capoRibalta', 'lui', 'capoRibalta', 'lei', 'capoRibalta', 'lui', 'capoRibalta'],
             registroGiu: ['registrar', 'lui', 'registrar', 'lei', 'registrar', 'lui', 'lei', 'registrar', 'lui', 'registrar', 'lei', 'registrar'],
             arrivaTullio: ['capoRibalta', 'tullio', 'lei', 'tullio', 'lui', 'tullio', 'avviso'], arrivaNerina: ['capoRibalta', 'nerina', 'lui', 'nerina', 'lei', 'nerina', 'avviso'],
             crollo: ['avviso', 'lei', 'vera', 'lui', 'vera', 'lei', 'lui', 'vera', 'avviso'],
             proposta: ['capoRibalta', 'lui', 'lei', 'capoRibalta', 'lui', 'capoRibalta', 'lei', 'lui', 'capoRibalta', 'avviso'], propostaGia: ['capoRibalta', 'lei', 'capoRibalta', 'lui', 'capoRibalta', 'lei', 'capoRibalta', 'lui', 'capoRibalta', 'avviso'],
             miniera: ['avviso'], minatrice: ['minatrice', 'lui', 'minatrice', 'lei', 'minatrice', 'minatrice', 'lui', 'minatrice'],
             ottavia: ['ottavia', 'lui', 'ottavia', 'lei', 'ottavia', 'lui', 'ottavia', 'lei', 'ottavia'] },   // chi parla, una voce per battuta
    // Chi resta da solo dopo il rapimento: chi parla nelle versioni scritte per uno (grafica.sole.scene). resta: chi c'è ancora. Le altre scene tengono le voci di sempre, e le frasi di chi manca le dice chi resta
    sole: { solo: ['resta', 'resta', 'avviso'], giardiniera: ['resta', 'resta', 'resta', 'resta'], custode: ['resta', 'resta', 'resta', 'resta', 'resta', 'resta'] },
    // La quest del becchino: chi parla davanti a ogni indizio, nell'ordine in cui si incontrano salendo il viale. Le parole sono in grafica.becchino
    indizi: { solchi: ['solchi', 'lei', 'lui', 'lei'], vanga: ['vanga', 'lei', 'lui', 'lei', 'lui'], registro: ['registro', 'lui', 'lei', 'registro', 'lui'], freccia: ['freccia', 'lui', 'lei', 'lui'] },
    scavo: { colpi: 3, ogni: 420, scossa: [140, 0.005], terra: [0x6a4e40, 0x46322c] },   // quante palate, ogni quanti millisecondi, quanto trema e di che colore è la terra che vola
    // Quelle che restano viste a chi è tornato a prima della gilda: le altre non sono ancora successe
    primaDellaGilda: ['strada', 'inizio', 'guardiano', 're', 'colosso', 'campionessa', 'regina', 'astronoma', 'impresario', 'giudice', 'bimbo', 'cimitero', 'cresciuto', 'ricco', 'squadra', 'sesto', 'forgia', 'strega', 'incontro', 'promossi', 'autografo', 'miniera', 'minatrice', 'ottavia', 'cripta', 'fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'salaUlti', 'salaAlbero', 'salaGear'],
    segnate: ['moneta', 'sangue', 'solo', 'ritorno', 'solchi', 'vanga', 'registro', 'freccia', 'battuto', 'portinaio', 'salaUlti', 'salaAlbero', 'salaGear', 'ingaggioGalera', 'ingaggioBanco', 'ingaggioBucato', 'ingaggioBotti', 'ingaggioCaporale'],   // viste anche queste una volta sola, ma le frasi non sono tra quelle di "scene". sala...: le sezioni della sala d'armi già annunciate. ingaggio...: l'ingresso di ogni capitolo degli otto
    vita: { ogni: 110, acqua: 0xc4e6f4, frutto: 0xffffff, lucciola: 0xffef9a, fumo: 0xc4c6da, foglie: [0x9cc46a, 0x4a7550], ombra: [0x86a8f4, 0xd4e4ff], polvere: 0xd8c09a },
  },

  // La prima volta in ogni zona, prima dello scontro. voci: chi dice ogni frase di grafica.introduzioni; chi non è un personaggio è una scritta.
  // sagoma: il boss della zona, che compare prima di quella battuta (contando da 0) con quella mossa; contrario: la caduta al rovescio, cioè si rialza
  introduzioni: {
    cripta: { voci: ['lui', 'lei', 'lapide', 'lui', 'lei', 'lui', 'lei'], sagoma: { prima: 5, mossa: 'morte', contrario: true, luce: 'spettrale', scossa: 3 } },
    fucina: { voci: ['lui', 'lei', 'ordine', 'lui', 'chierica', 'lui', 'lei'], sagoma: { prima: 5, mossa: 'fermo', luce: 'rossa', scossa: 9 } },
    arena:  { voci: ['lui', 'pietra', 'manifesto', 'lei', 'lui', 'lei', 'lui'], sagoma: { prima: 5, mossa: 'attacco', luce: 'calda', scossa: 4, petali: true } },
    castello: { voci: ['lei', 'lui', 'targa', 'pietra', 'lui', 'chierica', 'lui', 'lei'], sagoma: { prima: 5, mossa: 'fermo', luce: 'fredda', scossa: 2 } },
    osservatorio: { voci: ['lei', 'lui', 'targa', 'pietra', 'lui', 'chierica', 'lei', 'lui'], sagoma: { prima: 5, mossa: 'fermo', luce: 'calda', scossa: 2 } },
    teatro: { voci: ['lui', 'lei', 'manifesto', 'lui', 'assassino', 'lei', 'lui'], sagoma: { prima: 5, mossa: 'fermo', luce: 'rossa', scossa: 3, petali: true } },
    tribunale: { voci: ['lui', 'lei', 'manifesto', 'manifesto', 'lui', 'chierica', 'lei', 'lui'], sagoma: { prima: 6, mossa: 'attacco', luce: 'fredda', scossa: 7 } },
    giardino: { voci: ['lei', 'lui', 'targa', 'lui', 'lei', 'lui', 'lei', 'lui'], sagoma: { prima: 5, mossa: 'fermo', luce: 'calda', scossa: 3 } },
    pozzo: { voci: ['lui', 'lei', 'targa', 'lui', 'lei', 'lui', 'lei'], sagoma: { prima: 5, mossa: 'fermo', luce: 'fredda', scossa: 2 } },
    // Ci si entra sempre in uno solo: le voci sono di John, e se resta Jane sono le sue (grafica.introduzioniSole). accanto: chi è stato rapito, di fianco al boss, con la mossa che non finisce
    mezzanino: { voci: ['lui', 'lui', 'targa', 'lui', 'lui', 'lui', 'lui'], sagoma: { prima: 5, mossa: 'fermo', luce: 'fredda', scossa: 2, accanto: { lui: 'corrottoLui', lei: 'corrottoLei' } } },
    // Ribalta: qui ci va solo la gilda. tubo: chi resta su con la lanterna e si sente dal tubo; qualunque regione "rovescio" lo ha
    stazione: { voci: ['vera', 'marina', 'lui', 'targa', 'selva', 'vera', 'lei', 'marina'], sagoma: { prima: 5, mossa: 'chiama', luce: 'fredda', scossa: 4 } },
    casa: { voci: ['lui', 'lei', 'targa', 'targa', 'lui', 'lei', 'lui', 'lei'], sagoma: { prima: 6, mossa: 'fermo', luce: 'calda', scossa: 0 } },
    cima: { voci: ['lui', 'lei', 'targa', 'lui', 'lei', 'lui', 'lei'], sagoma: { prima: 5, mossa: 'fermo', luce: 'calda', scossa: 8 } },
  },

  // La scena d'ingresso di un capo, la prima volta che lo si incontra: dice la sua regola, in piena luce (entraCapo). Le voci sono quelle di grafica.ingressi: "capo" è lui. mossa e luce: come compare
  ingressi: {
    bigliettaia: { voci: ['capo', 'capo', 'marina', 'capo'], mossa: 'fermo', luce: 'rossa', scossa: 2 },
    capostazione: { voci: ['capo', 'capo', 'vera', 'capo', 'marina', 'capo', 'capo', 'lui', 'capo'], mossa: 'chiama', luce: 'fredda', scossa: 4 },
  },

  // La Stazione (ribalta-stazione.js). posto: dove pende il tabellone, in punti della stanza, in orizzontale e in verticale, o più giù se lì ci sono le targhe; cella: una lettera; lettere: quante ce ne stanno; gira: millisecondi tra un giro di palette e l'altro, e quanti
  // binario: le altezze tra cui passa il treno; vagone: quanto è lungo; passa: millisecondi per attraversare la stanza
  stazione: { posto: { orizzontale: [344, 38], verticale: [146, 52] }, cella: [8, 16], lettere: 11, gira: [45, 7],
    colori: { cassa: 0x2c3350, orlo: 0x14111c, filo: 0x5a6f8f, cella: 0x171924, piega: 0x0b0c12, lettera: 0xffd27a, spenta: 0x8a90a8, catena: 0x3a3f58 },
    binario: [92, 174], vagone: 168, passa: 1250, treno: { corpo: 0x2a3350, tetto: 0x1a1f34, orlo: 0x14111c, fascia: 0xa03b4a, vetro: 0xffd27a, sedile: 0xb5762c, ferro: 0x3a3f58, faro: 0xfff0b8 } },

  // Gli otto assunti dalla gilda (carro.js, ingaggi.js). ingressi: come introduzioni, una scena per capitolo; "capo" è chi comanda lì, e si vede in piena luce dalla battuta "prima"; segna: come si chiama tra le scene viste
  // riga: altezza di un capitolo nel registro, con lo spazio tra due (tra); tasto: del pulsante; faccia: quanto spazio prende uno degli otto da scegliere, largo e alto; icone: di dove si va, della regola e del premio
  ingaggi: {
    ingressi: {
      galera: { segna: 'ingaggioGalera', voci: ['carceriere', 'lui', 'capo', 'lei', 'capo', 'cerusico'], prima: 2, luce: 'fredda' }, banco: { segna: 'ingaggioBanco', voci: ['macellaio', 'lei', 'capo', 'lui', 'capo', 'cartomante'], prima: 2, luce: 'rossa' },
      bucato: { segna: 'ingaggioBucato', voci: ['linda', 'capo', 'lui', 'capo', 'cesira', 'lei'], prima: 1, luce: 'rossa' }, botti: { segna: 'ingaggioBotti', voci: ['nilo', 'capo', 'lei', 'capo', 'zeno', 'lui'], prima: 1, luce: 'fredda' },
      caporale: { segna: 'ingaggioCaporale', voci: ['lui', 'capo', 'lei', 'capo', 'lui', 'capo', 'lei'], prima: 1, luce: 'calda' },
    },
    trovati: { galera: 'trovatiGalera', banco: 'trovatiBanco', bucato: 'trovatiBucato', botti: 'trovatiBotti' },   // la scena di chi torna, tra quelle del borgo
    riga: 42, tra: 4, tasto: 34, faccia: [32, 42], icone: { dove: 'marchio', regola: 'cottimo', premio: 'dono' },
  },

  // Il rapimento e il ritorno (mezzanino.js), per ognuno dei due che può mancare. preso: chi manca; resta: l'altro; entita: qualcuno, senza nome e senza volto
  // esce, afferra, giu, chiude: prima di quale battuta la buca si apre e lei sale, prende la mano, lo tira sotto, e la buca si richiude. sveglio: prima di quale chi era a terra si alza
  // buca: larghezza e altezza, quanto sta dietro a chi è più indietro, e i colori dal bordo al fondo. presa: quanto stanno dal centro della buca chi viene preso e chi lo tiene
  mezzanino: {
    rapimento: { lui: { voci: ['preso', 'resta', 'preso', 'resta', 'entita', 'preso', 'entita', 'resta', 'entita', 'preso', 'entita', 'resta', 'resta'], esce: 4, afferra: 7, giu: 10, chiude: 11 },
                 lei: { voci: ['resta', 'preso', 'resta', 'preso', 'entita', 'preso', 'entita', 'resta', 'entita', 'preso', 'entita', 'resta', 'resta'], esce: 4, afferra: 7, giu: 10, chiude: 11 } },
    ritorno: { lui: { voci: ['resta', 'resta', 'preso', 'resta', 'preso', 'resta', 'preso', 'resta', 'preso', 'resta', 'preso'], sveglio: 10 },
               lei: { voci: ['resta', 'resta', 'resta', 'preso', 'resta', 'preso', 'resta', 'preso', 'resta', 'preso'], sveglio: 8 } },
    buca: { largo: 38, alto: 11, dietro: 58, bordo: 42, colori: [0x5a4438, 0x3a2c28, 0x0e0c16] }, presa: { preso: 34, resta: 62 },
    tempi: { apre: 340, sale: 1100, passo: 360, trascina: 420, tira: 260, giu: 900, chiude: 380, silenzio: 1100 },
  },

  // La fine (finale.js). voci: chi dice ogni frase di grafica.finale. chi: chi resta quassù, altro: chi torna a casa; torre: la Torre; narra: nessuno, è solo quello che succede
  // I quadri a tutto schermo sono più sotto, in "finali". notte: il fondo dietro ai titoli
  finale: {
    voci: { offerta: ['torre', 'torre', 'lui', 'lei', 'lui', 'lei', 'lui', 'lei', 'torre'], ancora: ['torre'],
            pagoIo: ['chi', 'altro', 'chi', 'torre', 'narra', 'narra', 'narra'], tetto: ['lui', 'lei', 'torre', 'lui', 'torre', 'lei', 'narra', 'narra', 'lui', 'lei'], meta: ['lei', 'torre', 'lui', 'lei', 'lui', 'lei', 'torre', 'lei', 'lui', 'narra', 'narra'] },
    sagoma: { prima: 0, mossa: 'fermo', luce: 'calda', scossa: 6, vero: 'torreTre' },   // la Torre, già a pezzi, mentre fa l'offerta e aspetta la risposta
    // La sezione in cui il Portinaio tiene da parte chi non è la guida: regione è il suo id, e questo è l'unico posto in cui sta scritto. Se non c'è, o non è ancora stata finita, le scene restano come sono senza.
    // Le altre voci: chi dice le battute in più, secondo chi era stato preso. dopo: quante battute della scena vengono prima
    trattenuto: { regione: 'mezzanino',
                  portinaio: { dopo: 0, lui: ['portinaio', 'lui', 'lei', 'lui', 'portinaio', 'lei', 'portinaio'], lei: ['portinaio', 'lei', 'lui', 'lei', 'portinaio', 'lui', 'portinaio'] },
                  pianerottolo: { dopo: 9, lui: ['lei', 'lui', 'lei', 'lui', 'lei', 'lui'], lei: ['lei', 'lui', 'lei', 'lui', 'lei'] },
                  pagoIo: { dopo: 3, lui: ['lui', 'lei'], lei: ['lei', 'lui'] },
                  meta: { dopo: 4, lui: ['torre', 'lui', 'lei'], lei: ['torre', 'lui', 'lei'] } },
    icone: { pagoIo: 'moneta', tetto: 'casa', meta: 'mantenuta' }, notte: 0x14111c,
    // Un dettaglio del borgo per l'ultimo finale scelto (borgo.js), in rettangoli [x, y, largo, alto, colore]. sotto: ci si passa davanti; sopra: sta sui tetti e sulla torre. spegne: quale luce della mappa si spegne, con le sue x e y
    borgo: {
      pagoIo: { sotto: [[337, 187, 14, 21, 0x14111c], [337, 187, 3, 21, 0x5a3a30], [339, 187, 1, 21, 0x3a2420], [320, 198, 5, 6, 0x14111c], [320, 202, 8, 5, 0x14111c], [321, 199, 3, 6, 0xa8622c], [323, 203, 4, 3, 0xa8622c], [321, 199, 3, 1, 0xd89a58], [329, 198, 5, 6, 0x14111c], [329, 202, 8, 5, 0x14111c], [330, 199, 3, 6, 0xa8622c], [332, 203, 4, 3, 0xa8622c], [330, 199, 3, 1, 0xd89a58]] },                     // la porta di casa aperta, e un paio di stivali nuovi accanto
      tetto: { sotto: [[203, 111, 5, 6, 0x14111c], [203, 115, 8, 5, 0x14111c], [204, 112, 3, 6, 0x6a5a4a], [206, 116, 4, 3, 0x6a5a4a], [204, 112, 3, 1, 0x8a7a68], [212, 111, 5, 6, 0x14111c], [212, 115, 8, 5, 0x14111c], [213, 112, 3, 6, 0x6a5a4a], [215, 116, 4, 3, 0x6a5a4a], [213, 112, 3, 1, 0x8a7a68]], sopra: [[316, 155, 44, 25, 0x14111c], [317, 156, 42, 5, 0xc8643c], [317, 156, 42, 1, 0xe08a58], [326, 156, 1, 5, 0x8a3f26], [335, 156, 1, 5, 0x8a3f26], [344, 156, 1, 5, 0x8a3f26], [353, 156, 1, 5, 0x8a3f26], [317, 161, 42, 1, 0x8a3f26], [317, 162, 42, 5, 0xc8643c], [317, 162, 42, 1, 0xe08a58], [321, 162, 1, 5, 0x8a3f26], [330, 162, 1, 5, 0x8a3f26], [339, 162, 1, 5, 0x8a3f26], [348, 162, 1, 5, 0x8a3f26], [357, 162, 1, 5, 0x8a3f26], [317, 167, 42, 1, 0x8a3f26], [317, 168, 42, 5, 0xc8643c], [317, 168, 42, 1, 0xe08a58], [326, 168, 1, 5, 0x8a3f26], [335, 168, 1, 5, 0x8a3f26], [344, 168, 1, 5, 0x8a3f26], [353, 168, 1, 5, 0x8a3f26], [317, 173, 42, 1, 0x8a3f26], [317, 174, 42, 5, 0xc8643c], [317, 174, 42, 1, 0xe08a58], [321, 174, 1, 5, 0x8a3f26], [330, 174, 1, 5, 0x8a3f26], [339, 174, 1, 5, 0x8a3f26], [348, 174, 1, 5, 0x8a3f26], [357, 174, 1, 5, 0x8a3f26]] },        // tegole nuove, e gli stivali vecchi di chi è appena salito
      meta: { sopra: [[184, 20, 5, 9, 0x232433], [191, 20, 5, 9, 0x232433], [184, 30, 5, 10, 0x232433], [191, 30, 5, 10, 0x232433], [236, 20, 5, 9, 0x232433], [243, 20, 5, 9, 0x232433], [236, 30, 5, 10, 0x232433], [243, 30, 5, 10, 0x232433]], spegne: [13, 5.2] },
    },
  },

  // Tre strati, con x contato dal bordo della stanza: più "segue" è alto, più lo strato si sposta quando l'inquadratura si muove
  // fogli: uno per regione, tutti con le stesse misure
  sfondo: [
    { fogli: { stazione: 'segnaposto/sfondo-lontano-ribalta-stazione.png', cripta: 'segnaposto/sfondo-lontano.png', cimitero: 'segnaposto/sfondo-lontano-cimitero.png', fucina: 'segnaposto/sfondo-lontano-fucina.png', arena: 'segnaposto/sfondo-lontano-arena.png', castello: 'segnaposto/sfondo-lontano-castello.png', osservatorio: 'segnaposto/sfondo-lontano-osservatorio.png', teatro: 'segnaposto/sfondo-lontano-teatro.png', tribunale: 'segnaposto/sfondo-lontano-tribunale.png', giardino: 'segnaposto/sfondo-lontano-giardino.png', giardinoInverno: 'segnaposto/sfondo-lontano-giardino-inverno.png', pozzo: 'segnaposto/sfondo-lontano-pozzo.png', pozzoFondo: 'segnaposto/sfondo-lontano-pozzo-fondo.png', casa: 'segnaposto/sfondo-lontano-casa.png', casa1: 'segnaposto/sfondo-lontano-casa-1.png', casa2: 'segnaposto/sfondo-lontano-casa-2.png', casa3: 'segnaposto/sfondo-lontano-casa-3.png', cima: 'segnaposto/sfondo-lontano-cima.png', cimaFondo: 'segnaposto/sfondo-lontano-cima-fondo.png', mezzanino: 'segnaposto/sfondo-lontano-mezzanino.png', mezzaninoFondo: 'segnaposto/sfondo-lontano-mezzanino-fondo.png', vena: 'segnaposto/sfondo-lontano-vena.png', venaFondo: 'segnaposto/sfondo-lontano-vena.png', ufficio: 'segnaposto/sfondo-lontano-ufficio.png' }, x: -420, y: -408, segue: 0.4, sopra: false },
    { fogli: { stazione: 'segnaposto/sfondo-medio-ribalta-stazione.png', cripta: 'segnaposto/sfondo-medio.png', cimitero: 'segnaposto/sfondo-medio-cimitero.png',   fucina: 'segnaposto/sfondo-medio-fucina.png',   arena: 'segnaposto/sfondo-medio-arena.png', castello: 'segnaposto/sfondo-medio-castello.png', osservatorio: 'segnaposto/sfondo-medio-osservatorio.png', teatro: 'segnaposto/sfondo-medio-teatro.png', tribunale: 'segnaposto/sfondo-medio-tribunale.png', giardino: 'segnaposto/sfondo-medio-giardino.png', giardinoInverno: 'segnaposto/sfondo-medio-giardino-inverno.png', pozzo: 'segnaposto/sfondo-medio-pozzo.png', pozzoFondo: 'segnaposto/sfondo-medio-pozzo-fondo.png', casa: 'segnaposto/sfondo-medio-casa.png', casa1: 'segnaposto/sfondo-medio-casa-1.png', casa2: 'segnaposto/sfondo-medio-casa-2.png', casa3: 'segnaposto/sfondo-medio-casa-3.png', cima: 'segnaposto/sfondo-medio-cima.png', cimaFondo: 'segnaposto/sfondo-medio-cima-fondo.png', mezzanino: 'segnaposto/sfondo-medio-mezzanino.png', mezzaninoFondo: 'segnaposto/sfondo-medio-mezzanino-fondo.png', vena: 'segnaposto/sfondo-medio-vena.png', venaFondo: 'segnaposto/sfondo-medio-vena-fondo.png', ufficio: 'segnaposto/sfondo-medio-ufficio.png' },   x: -420, y: -408, segue: 1,   sopra: false },
    { fogli: { stazione: 'segnaposto/sfondo-vicino-ribalta-stazione.png', cripta: 'segnaposto/sfondo-vicino.png', cimitero: 'segnaposto/sfondo-vicino-cimitero.png',  fucina: 'segnaposto/sfondo-vicino-fucina.png',  arena: 'segnaposto/sfondo-vicino-arena.png', castello: 'segnaposto/sfondo-vicino-castello.png', osservatorio: 'segnaposto/sfondo-vicino-osservatorio.png', teatro: 'segnaposto/sfondo-vicino-teatro.png', tribunale: 'segnaposto/sfondo-vicino-tribunale.png', giardino: 'segnaposto/sfondo-vicino-giardino.png', giardinoInverno: 'segnaposto/sfondo-vicino-giardino-inverno.png', pozzo: 'segnaposto/sfondo-vicino-pozzo.png', pozzoFondo: 'segnaposto/sfondo-vicino-pozzo-fondo.png', ...Object.fromEntries(['casa', 'casa1', 'casa2', 'casa3'].map(k => [k, 'segnaposto/sfondo-vicino-casa.png'])), cima: 'segnaposto/sfondo-vicino-cima.png', cimaFondo: 'segnaposto/sfondo-vicino-cima-fondo.png', mezzanino: 'segnaposto/sfondo-vicino-mezzanino.png', mezzaninoFondo: 'segnaposto/sfondo-vicino-mezzanino-fondo.png', vena: 'segnaposto/sfondo-vicino-vena.png', venaFondo: 'segnaposto/sfondo-vicino-vena.png', ufficio: 'segnaposto/sfondo-vicino-ufficio.png' },  x: -30, y: -408, segue: 1.8, sopra: true },
  ],
  inquadratura: { eroi: -6, nemici: 6 },

  // Ogni luce ha tre raggi, dal più largo al più stretto: con il buio fanno 4 fasce nette
  luci: {
    buioUlti: '#23264f',
    // All'aperto, di giorno, i lampi schiariscono invece di spegnere: ogni tinta è più chiara dell'ombra
    sole: {
      calda:  ['#fff0c0', '#fff8dc', '#ffffff'],
      fredda: ['#cfe8ff', '#e6f5ff', '#ffffff'],
      rossa:  ['#ffc4b0', '#ffdfd2', '#ffffff'],
      verde:  ['#cdf2c4', '#e6fbdf', '#ffffff'],
      ulti:   ['#ffe2a4', '#fff2cc', '#ffffff'],
      spettrale: ['#f4ead8', '#f8f1e4', '#ffffff'],
      incanto: ['#dccffa', '#ebe2ff', '#ffffff'],
    },
    tinte: {
      calda:  ['#866c84', '#d09a72', '#ffdca4'],
      fredda: ['#5f7fb4', '#8fc4e6', '#e4fbff'],
      rossa:  ['#8d5b80', '#dc8478', '#ffe0cc'],
      verde:  ['#5f9a7c', '#93d69a', '#ecffe0'],
      ulti:   ['#c08f7a', '#ffd28a', '#fff8e0'],
      sera:   ['#8c7a88', '#d0a070', '#f4cc90'],   // le finestre e i lampioni del borgo
      incanto: ['#bcaee6', '#d8ccff', '#f0eaff'],
      spettrale: ['#7383b5', '#97a9d2', '#c8d6f0'],
      strega: ['#7f8abc', '#9cb6b0', '#d6ecc0'],   // dalle finestre della strega
      zuppa:  ['#c0b8d2', '#d4e0c6', '#f2fbe0'],   // dal suo calderone
      ombre:  ['#8691cc', '#a2b0e6', '#ccd8fa'],   // nel cimitero
      lampione: ['#8a84a4', '#d8b47c', '#ffe4ac'],   // i lampioni e le vetrine di Ribalta
    },
    torcia:  { x: 320, y: 94, raggi: [178, 122, 66], tremolio: 5, ogni: 110 },   // tremolio in pixel, ogni in millisecondi
    eroe:    [56, 42, 27],
    nemico:  [36, 24, 0],     // un filo di luce fredda, perché si leggano anche al buio
    caldo:   [44, 30, 14],    // un nemico con del calore addosso; al massimo ne prende di più
    rovente: [58, 44, 26],
    infuriato: [84, 62, 38],  // il Re nella seconda fase
    freccia: [44, 28, 14],
    colpo:   [84, 56, 30],
    colpoForte: [120, 84, 46],
    ulti:    [330, 230, 130],
  },

  // La luce di ogni regione: il buio, la tinta della torcia e quella di chi viene evocato. luci: altre luci fisse, [x, y, raggi].
  // piani: quelli con una luce diversa dagli altri
  // Il gioco è cupo ovunque: nessuna zona è in pieno giorno. Con giorno: true non ci sarebbero né torcia né aloni attorno ai personaggi, e i lampi userebbero luci.sole
  // senzaFiamma: la torcia non si disegna, perché lì nessun muro la regge; di lei resta la luce. grani: i colori della polvere
  ambienti: {
    cripta: { buio: '#3c4478', torcia: 'calda', evoca: 'verde', piani: {
      5:  { buio: '#323c72' },
      9:  { buio: '#565282' },
      10: { buio: '#45305c', torcia: 'rossa' },
    } },
    fucina: { buio: '#573950', torcia: 'calda', evoca: 'rossa', luci: [-168, 70, 570, 808].map(x => [x, 150, [92, 62, 34]]), piani: {
      5:  { buio: '#4e3450' },
      9:  { buio: '#6a4e62' },
      10: { buio: '#542a3e', torcia: 'rossa' },
    } },
    // Di notte, alla luce dei bracieri: gli spalti sono pieni, ma non si vede di chi
    arena: { buio: '#6a6494', torcia: 'calda', senzaFiamma: true, evoca: 'calda', luci: [-150, 90, 560, 800].map(x => [x, 120, [110, 76, 42]]), grani: [0xd8574a, 0xb9a88c, 0x8c7050], piani: {
      5:  { buio: '#625a8c' },
      9:  { buio: '#565078' },
      10: { buio: '#6a4a6c', torcia: 'rossa' },
    } },
    castello: { buio: '#647aa6', torcia: 'fredda', senzaFiamma: true, evoca: 'fredda', luci: [-130, 110, 540, 780].map(x => [x, 96, [120, 84, 44]]), grani: [0xffffff, 0xbfeaf6, 0xc48a9a], piani: {
      5:  { buio: '#5c6c9a' },
      9:  { buio: '#525f8a' },
      10: { buio: '#58609c' },
    } },
    // Il tramonto non finisce mai, ma quasi tutta la luce se n'è già andata
    osservatorio: { buio: '#74618c', torcia: 'calda', senzaFiamma: true, evoca: 'calda', luci: [-130, 110, 545, 780].map(x => [x, 110, [104, 72, 40]]), grani: [0xc9cdec, 0xffe08a, 0xc08a60], piani: {
      5:  { buio: '#6c5684' },
      9:  { buio: '#5a4c78' },
      10: { buio: '#74506c' },
    } },
    teatro: { buio: '#6e4a68', torcia: 'calda', senzaFiamma: true, evoca: 'calda', luci: [-130, 110, 545, 780].map(x => [x, 170, [110, 76, 42]]), grani: [0xc4a0a0, 0xffe08a, 0xc46a72], piani: {
      5:  { buio: '#64425f' },
      9:  { buio: '#553a5a' },
      10: { buio: '#6c3a50', torcia: 'rossa' },
    } },
    // Le ombre vanno verso le finestre: la luce è fredda e viene da fuori, da una luna che non si vede
    tribunale: { buio: '#5c6890', torcia: 'fredda', senzaFiamma: true, evoca: 'rossa', luci: [-130, 110, 540, 780].map(x => [x, 100, [116, 80, 42]]), grani: [0xd4e0f4, 0xa4b0cc, 0xb8a888], piani: {
      5:  { buio: '#5c5c84' },
      9:  { buio: '#4a5478' },
      10: { buio: '#5a4a74', torcia: 'rossa' },
    } },
    // La serra: d'estate resta un'afa rossa, d'inverno la neve è l'unica cosa che si vede
    giardino: { buio: '#6c6078', torcia: 'calda', senzaFiamma: true, evoca: 'verde', luci: [-130, 110, 545, 780].map(x => [x, 130, [110, 76, 42]]), grani: [0xd8b060, 0xc4604c, 0xc8b8a0], piani: {
      5:  { buio: '#665474' },
      9:  { buio: '#544a68' },
      10: { buio: '#6c4a62' },
    } },
    giardinoInverno: { buio: '#5c709c', torcia: 'fredda', senzaFiamma: true, evoca: 'fredda', luci: [-130, 110, 545, 780].map(x => [x, 130, [110, 76, 42]]), grani: [0xffffff, 0xffffff, 0xbfe8fa], piani: {
      5:  { buio: '#546690' },
      9:  { buio: '#48587e' },
      10: { buio: '#4e5c90' },
    } },
    // Il Pozzo è di notte: solo le candele nelle nicchie e, in fondo, l'oro che manda un po' di luce. senzaFiamma: nessun muro regge la torcia
    pozzo: { buio: '#6a7096', torcia: 'calda', senzaFiamma: true, evoca: 'fredda', luci: [[90, 100, [104, 72, 40]], [560, 100, [104, 72, 40]]], grani: [0xc9cdec, 0x9fb4d0, 0xffe08a], piani: {
      5:  { buio: '#625f8c' },
      9:  { buio: '#77769c' },
      10: { buio: '#5f547e' },
    } },
    pozzoFondo: { buio: '#5a72a4', torcia: 'fredda', senzaFiamma: true, evoca: 'fredda', luci: [[340, 206, [150, 104, 58]]], grani: [0xa8dcec, 0xffe08a, 0xffffff], piani: {
      5:  { buio: '#506698' },
      9:  { buio: '#64749e' },
      10: { buio: '#4a5890', luci: [[340, 206, [190, 128, 70]]] },
    } },
    // La Stampede, all'aperto: la luna rossa sulla torre e le lampade delle tombe
    cimitero: { buio: '#66587c', torcia: 'spettrale', senzaFiamma: true, evoca: 'rossa', luci: [[-130, 150, [104, 72, 40]], [320, 96, [150, 104, 58]], [780, 150, [104, 72, 40]]], grani: [0x86a8f4, 0xd4e4ff, 0xc4604c], piani: {
      // Il becchino, davanti alle due pietre: è vestito di scuro, quindi c'è un po' più di luna e il colore delle ombre è più chiaro
      becchino: { buio: '#6c749e', evoca: 'spettrale', grani: [0x86a8f4, 0xd4e4ff], nemici: 0xdce6ff },
    } },
    // Casa: la luce viene dai lampioni, che restano accesi. A ogni cosa dimenticata una casa su quattro si spegne e il buio cresce
    ...Object.fromEntries([['', '#70709c'], ['1', '#666690'], ['2', '#5c5e88'], ['3', '#505484']].map(([n, buio]) => ['casa' + n, { buio, torcia: 'calda', senzaFiamma: true, evoca: 'calda', luci: [32, 236, 444, 648].map(x => [x, 86, [84, 58, 32]]), grani: [0xffe08a, 0xd8d4f0, 0x9fb4d0], piani: {
      9:  { buio: '#7674a2' },
    } }])),
    // Il Mezzanino: le lampade basse del guardaroba, e tra una e l'altra non si vede. Dal boss la luce è fredda
    mezzanino: { buio: '#6a6886', torcia: 'calda', senzaFiamma: true, evoca: 'spettrale', luci: [-130, 110, 560, 790].map(x => [x, 90, [108, 76, 42]]), grani: [0xd9cfae, 0xb9a88c, 0x8a84a8], piani: {
      3: { buio: '#625c80' },
      4: { buio: '#76728c' },
      5: { buio: '#5c5a86', torcia: 'spettrale', luci: [-130, 110, 560, 790].map(x => [x, 76, [108, 76, 42]]), stanza: 'mezzaninoFondo' },
    } },
    // La Vena, da qualunque zona arrivino i nemici: al primo scontro le lanterne dei minatori, all'ultimo solo il filone. I piani sono quelli di DATI.vena
    vena: { buio: '#5c5a80', torcia: 'calda', senzaFiamma: true, evoca: 'fredda', luci: [-310, 92, 548, 986].map(x => [x, 54, [116, 80, 44]]), grani: [0x8fc8ff, 0xb9a88c, 0x8a84a8], piani: {
      3: { buio: '#4c5c94', torcia: 'fredda', luci: [-330, -40, 110, 550, 700, 1000].map(x => [x, 110, [116, 80, 44]]), grani: [0x8fc8ff, 0xc4e6ff, 0x8fc8ff], stanza: 'venaFondo' },
    } },
    // L'ufficio del Caporale: le lampade verdi sopra a chi aspetta, e in mezzo la luce fredda del vetro
    ufficio: { buio: '#66688a', torcia: 'calda', senzaFiamma: true, evoca: 'rossa', luci: [-120, 100, 580, 800].map(x => [x, 104, [112, 78, 44]]), grani: [0xf6ecd0, 0xc0ae8c, 0x8a98a0], piani: {} },
    // La Stazione: i globi del marciapiede, sempre accesi, e sotto la pensilina il buio del binario. Dal boss restano accesi solo quelli in mezzo
    stazione: { buio: '#63688e', torcia: 'calda', senzaFiamma: true, evoca: 'fredda', luci: [-130, 200, 480, 810].map(x => [x, 77, [112, 78, 42]]), grani: [0xc4c6da, 0x8a90a8, 0xffe08a], piani: {
      5:  { buio: '#585c84' },
      8:  { buio: '#585c84' },
      9:  { buio: '#7472a0' },
      10: { buio: '#505484', torcia: 'fredda' },
    } },
    // La cima: niente torcia, solo le lanterne sul parapetto e la porta lassù. stanza: a quel piano gli sfondi sono altri
    cima: { buio: '#646c9c', torcia: 'calda', senzaFiamma: true, evoca: 'fredda', luci: [-150, 60, 590, 800].map(x => [x, 132, [104, 72, 40]]), grani: [0xc9cdec, 0x9fb4d0, 0xffe08a], piani: {
      3: { buio: '#5c6292' },
      4: { buio: '#74769e' },
      5: { buio: '#64588a', torcia: 'rossa', stanza: 'cimaFondo' },
    } },
  },

  // I quadri dei finali (finale.js), tutti grandi uguali. fuoco: il punto da tenere al centro dello schermo; quieto: da che altezza in giù, contando dal fuoco, non succede niente e si può scrivere
  // pagoIo: lui, è rimasto su John e a tavola c'è Jane; lei, il contrario; vuoto, la sedia senza nessuno: serve solo a tenere leggeri gli altri due
  finali: { largo: 1480, alto: 858, fuoco: [740, 500], quieto: 84,
    pagoIo: { vuoto: 'segnaposto/finale-pagoIo.png', lui: 'segnaposto/finale-pagoIo-lui.png', lei: 'segnaposto/finale-pagoIo-lei.png' }, tetto: 'segnaposto/finale-tetto.png', meta: 'segnaposto/finale-meta.png' },

  // Contro le ombre del cimitero, in qualunque stanza: notte, luce fredda, e il colore che prendono i nemici
  ambienteOmbre: { buio: '#3c4680', giorno: false, luci: [], torcia: 'spettrale', evoca: 'spettrale', grani: [0x86a8f4, 0xd4e4ff], nemici: 0x9db8ff },

  polvere: { quanta: 46, colori: [0xb9bfe0, 0xd9cfae], braci: 7 },
  petali: { quanti: 70, colori: [0xd8574a, 0xffe08a, 0xffffff, 0x4a86b8] },   // lanciati dagli spalti quando il pubblico applaude

  // L'esplosione di Big Bang: anelli a tinta unita, uno dentro l'altro. Tempi in millisecondi, misure in pixel
  bigBang: { colori: [0xffffff, 0xffd24a, 0xe0562b, 0x7a2f8a], distanza: 26, spesso: 14, raggio: 340, dura: 750, attesa: 320, scossa: 12 },

  // Le scene delle mosse (regia.js e coreografie.js). Ogni gruppo di colori va dal bordo al centro. negativo e chiude: millisecondi del lampo in due colori e del fondale che se ne va; dopo: quanto resta ancora dopo il colpo
  // venti: fondale di una ulti senza una scena sua, uno per luce: base, righe chiare, righe scure, pavimento, bordo. presenta: la schermata con chi la lancia; tinte: fondo, righe, bordo
  regia: {
    negativo: 70, chiude: 260, dopo: 620, sipario: 0x14111c,
    colori: {
      rosso: [0xd8432c, 0xff9a3c, 0xffffff], blu: [0x3a6fd0, 0x7fc4ff, 0xffffff], oro: [0xe8902c, 0xffd45a, 0xffffff], acciaio: [0x6f8fc0, 0xc4dcf4, 0xffffff], verde: [0x3f9a5c, 0x8fe08a, 0xffffff],
      viola: [0x5a3fb0, 0xb09aff, 0xffffff], fuoco: [0xc93a22, 0xff8a2c, 0xffe08a], roccia: [0x4a4f66, 0x7c839c, 0xb4bbcb], ghiaccio: [0x3f88c8, 0x9fd8ff, 0xffffff], sangue: [0x8a1a2a, 0xe03a3c, 0xffffff], polvere: [0x8a7a68, 0xc4b49a], ruggine: [0x8a3f24, 0xe89058, 0xffffff], terra: [0x4a3428, 0x8f6d50, 0xd8b890], carta: [0x8a3a30, 0xd8c49a, 0xfbf0d8], acqua: [0x1f6f9c, 0x4fc3e0, 0xffffff], fulmine: [0xe8a02c, 0xfff07a, 0xffffff], spore: [0x6a8a2a, 0xa8c84a, 0xf0f5b0], neutro: [0x8f96ac, 0xd4d8e4, 0xffffff],
      lutto: [0x1a0c18, 0xa04a78, 0xf0e4d0], maleficio: [0x4a0a18, 0xc02038, 0xff9a7a],   // Fosca: nero, prugna e osso; e il sangue scuro di Blood Curse
    },
    // Ogni colpo che arriva. colori: quelli delle scintille per ogni luce. scarto: di quanti pixel fa indietreggiare, un colpo normale e uno forte. fermo: millisecondi, solo per i critici, e quanto dopo il colpo (prima)
    impatto: { colori: { calda: 'neutro', fredda: 'ghiaccio', rossa: 'rosso', ulti: 'oro' }, scarto: [5, 9], prima: 60, fermo: 55 },
    // Chi viene sconfitto. terra: dopo quanto tocca il pavimento; fermo: solo per i boss
    caduta: { colori: [0x3a3a52, 0x7c839c, 0xc4dcf4, 0xffffff], terra: 380, fermo: 150 },
    venti: { calda: [0x4a2a14, 0x8a5426, 0x643a1a, 0x2a170a, 0xffc46a], fredda: [0x16284c, 0x2f5290, 0x20396a, 0x0e1a34, 0x7fc4ff], rossa: [0x451424, 0x8a2a38, 0x641c2c, 0x260a14, 0xff7a5c], verde: [0x123a2c, 0x2a7050, 0x1c543c, 0x0a241a, 0x8fe08a], incanto: [0x2a1c52, 0x5a3f9a, 0x3c2a72, 0x180f32, 0xb09aff] },
    presenta: { scala: 8, righe: 26, entra: 170, resta: 460, esce: 150, tinte: {
      lui: [0xb9482f, 0x8e3020, 0xf08a5c], lei: [0x2f5fae, 0x224785, 0x7fb4f0], chierica: [0x3d7a72, 0x2a5a54, 0xa0e0c8], pietra: [0x5a6276, 0x434a5c, 0xb4bbcb], gladiatrice: [0x7a4f9a, 0x5a3876, 0xd0a4f0], fuochista: [0xb5651d, 0x8a4812, 0xffc06a], assassino: [0x2a3f68, 0x1a2946, 0x8ab0f0], prefica: [0x4a2440, 0x2c1428, 0xd090b8],
      vera: [0xc4422b, 0x8a2a24, 0xffb35c], marina: [0x2f6f9f, 0x1c466c, 0x7ab8dc], selva: [0x4f8a3a, 0x305a28, 0xb4dc7a], tullio: [0xb8902c, 0x7c5c18, 0xffe47a], nerina: [0x7a5a8a, 0x4e365c, 0xb8d060], juan: [0xd8a83c, 0x94701c, 0xffe47a],
      carceriere: [0x5a5f74, 0x3c4054, 0xe89058], cerusico: [0x8e2c34, 0x5c1a26, 0xe8dcbc], macellaio: [0x7c2430, 0x501420, 0xd4dcea], cartomante: [0x2c44a0, 0x1a2868, 0xffd45a], cesira: [0xc8602c, 0x8a3a1c, 0xfff0c8], linda: [0x5c86a8, 0x3c5c7c, 0xe4f4fa], nilo: [0x2f6a5c, 0x1c443c, 0xd8c088], zeno: [0x8a2c6c, 0x561c4c, 0xffc84a],
    } },
  },

  // Chi ha il nome nel registro del becchino (Attore.scritto in stanza.js). terra: la buca, il bordo e le zolle; fondo: quanto è nera, dalla prima volta alla terza; pagina: carta, piega, righe e il nome
  registro: { bordo: 0x14111c, terra: [0x4a3428, 0x8f6d50, 0xc4a07c], fondo: [0x3a2830, 0x241826, 0x08060c], pagina: [0xfbf0d8, 0xc8b48c, 0x8a7a68, 0xc83a34] },

  effetti: {
    fiamma:   { foglio: 'segnaposto/fiamma.png',   largo: 16,  alto: 24,  fps: 9, ripeti: true },
    freccia:  { foglio: 'segnaposto/freccia.png',  largo: 18,  alto: 5,   fps: 1 },
    globo:    { foglio: 'segnaposto/globo.png',    largo: 14,  alto: 14,  fps: 10, ripeti: true },
    cura:     { foglio: 'segnaposto/cura.png',     largo: 48,  alto: 56,  fps: 9 },
    scudo:    { foglio: 'segnaposto/scudo.png',    largo: 48,  alto: 56,  fps: 9 },
    maledizione: { foglio: 'segnaposto/maledizione.png', largo: 48, alto: 56, fps: 9 },
    agguato:  { foglio: 'segnaposto/agguato.png',  largo: 48,  alto: 56,  fps: 12 },
    impatto:  { foglio: 'segnaposto/impatto.png',  largo: 40,  alto: 40,  fps: 16 },
    spazzata: { foglio: 'segnaposto/spazzata.png', largo: 160, alto: 56,  fps: 14 },
    incrocio: { foglio: 'segnaposto/incrocio.png', largo: 160, alto: 120, fps: 11 },
    vampata:  { foglio: 'segnaposto/vampata.png',  largo: 48,  alto: 64,  fps: 11 },
    onda:     { foglio: 'segnaposto/onda.png',     largo: 160, alto: 60,  fps: 11 },
    rete:     { foglio: 'segnaposto/rete.png',     largo: 56,  alto: 48,  fps: 12 },
    schegge:  { foglio: 'segnaposto/schegge.png',  largo: 48,  alto: 64,  fps: 13 },
    frantumi: { foglio: 'segnaposto/frantumi.png', largo: 64,  alto: 64,  fps: 13 },
    scudoRotto: { foglio: 'segnaposto/scudoRotto.png', largo: 96, alto: 96, fps: 13 },
    scudoSu:  { foglio: 'segnaposto/scudoSu.png',  largo: 96,  alto: 96,  fps: 12 },
    stelle:   { foglio: 'segnaposto/stelle.png',   largo: 48,  alto: 64,  fps: 13 },
    cipria:   { foglio: 'segnaposto/cipria.png',   largo: 48,  alto: 64,  fps: 11 },
    sacco:    { foglio: 'segnaposto/sacco.png',    largo: 48,  alto: 64,  fps: 13 },
    dito:     { foglio: 'segnaposto/dito.png',     largo: 48,  alto: 64,  fps: 12 },
    sigillo:  { foglio: 'segnaposto/sigillo.png',  largo: 48,  alto: 64,  fps: 13 },
    fischio:  { foglio: 'segnaposto/fischio.png',  largo: 64,  alto: 64,  fps: 13 },
    tizzoni:  { foglio: 'segnaposto/tizzoni.png',  largo: 48,  alto: 64,  fps: 13 },
    spine:    { foglio: 'segnaposto/spine.png',    largo: 48,  alto: 64,  fps: 13 },
    // La mossa da finire, sopra a un nemico: la forma dice come, anche senza colori. Resta finché non è chiusa o lasciata
    aperturaForte: { foglio: 'segnaposto/apertura-forte.png', largo: 28, alto: 32, fps: 7, ripeti: true },
    aperturaLeggera: { foglio: 'segnaposto/apertura-leggera.png', largo: 28, alto: 32, fps: 7, ripeti: true },
    apertureIcone: { foglio: 'segnaposto/aperture-icone.png', largo: 13, alto: 13, fps: 1 },
    macigni:  { foglio: 'segnaposto/macigni.png',  largo: 48,  alto: 64,  fps: 13 },
    moneta:   { foglio: 'segnaposto/moneta.png',   largo: 14,  alto: 14,  fps: 16, ripeti: true },
    goccia:   { foglio: 'segnaposto/goccia.png',   largo: 14,  alto: 14,  fps: 10, ripeti: true },
    monete:   { foglio: 'segnaposto/monete.png',   largo: 48,  alto: 64,  fps: 13 },
    spruzzo:  { foglio: 'segnaposto/spruzzo.png',  largo: 48,  alto: 64,  fps: 13 },
    fiammella: { foglio: 'segnaposto/fiammella.png', largo: 32, alto: 40, fps: 12 },
    scintille: { foglio: 'segnaposto/scintille.png', largo: 64, alto: 64, fps: 14 },
    carta:    { foglio: 'segnaposto/carta.png',    largo: 14,  alto: 14,  fps: 16, ripeti: true },
    saldo:    { foglio: 'segnaposto/saldo.png',    largo: 80,  alto: 80,  fps: 11 },
  },

  // Le mosse da finire: l'effetto in scena, il fotogramma di apertureIcone grande come un'icona, e il colore delle scritte. lasciata: quella che nessuno ha finito
  aperture: { forte: { effetto: 'aperturaForte', icona: 0, colore: 0xff9a3c }, leggera: { effetto: 'aperturaLeggera', icona: 1, colore: 0x7fc4ff }, lasciata: { icona: 2, colore: 0x8a90a8 } },

  // La barra della parata: larga al massimo così, alta la fascia che la contiene, barra: quanto è alta la barra. fermo: millisecondi in cui si vede dove si è preso
  parata: { largo: 440, alta: 104, barra: 20, fermo: 420, cornice: 0xd9a441, scuro: 0x14111c, rosso: 0xb8362f, tacche: 0x8f2a28, giallo: 0xf2c14e, verde: 0x4fbf4a },

  // Le mosse girate e mescolate. In millisecondi: quanto restano scoperte, quanto ci mettono a girarsi, ogni scambio e la pausa dopo. alza: di quanto passano una sopra all'altra. scritta: larghezza sotto cui la carta che gira non ha più scritte
  carte: { mostra: 750, gira: 260, scambio: 300, pausa: 60, alza: 7, scritta: 70, dorso: { fondo: 0x6d1f2a, bordo: 0xd9a441, filo: 0xa8332f, spento: 0x3a1c26, bordoSpento: 0x6a4a3a } },

  // Il richiamo di lato quando si tocca una ulti. alta: la targa; raggio: il cerchio con il ritratto; gioco: dal bordo dello schermo al cerchio; passo: tra i due di John e Jane
  // L'anello si stringe di "stringe" pixel per ogni scatto, poi resta acceso per "acceso" scatti. tempi in millisecondi
  qte: { alta: 44, raggio: 23, gioco: 10, passo: 52, scala: 2, scatti: 9, stringe: 3, acceso: 4, tempi: { entra: 200, esce: 160, parte: 340, scatto: 55 } },

  icone: { foglio: 'segnaposto/icone.png', largo: 13, alto: 13,
           nomi: ['mischia', 'tiro', 'carica', 'altro', 'scudo', 'marchio', 'punto', 'puntoVuoto', 'turno', 'schermo', 'oro', 'essenza', 'cura', 'benedizione', 'buff', 'calore', 'matita', 'provoca', 'granito', 'pubblico', 'sfida', 'schiena', 'vetro', 'lame', 'agguato', 'raffica', 'braci', 'pala', 'cupola', 'stella', 'parata', 'filo', 'conto', 'musica', 'muto', 'cerone', 'posa', 'ferita', 'eco', 'struccante',
                  'sbilanciato', 'rovente', 'esposto', 'maledetto', 'carico', 'barre', 'fase', 'rinasce', 'dirige', 'legenda', 'lacrima', 'rialzato', 'corazza', 'ignifugo', 'infiammabile', 'tenace', 'sconforto',
                  'reato', 'assolto', 'legge', 'leggeSilenzio', 'leggePuntualita', 'leggeParita', 'leggeOmerta', 'leggeOzio', 'leggeAusterita', 'clausola',
                  'tracciaFuoco', 'tracciaAcqua', 'tracciaFulmine', 'tracciaNatura', 'rogo', 'corroso', 'spore', 'germogli', 'fulmine', 'sovraccarico', 'torcia', 'onda', 'falcetto', 'alambicco', 'zoccolo', 'lancia', 'raduno', 'breccia', 'stendardo',
                  'resisteAcqua', 'temeAcqua', 'resisteFulmine', 'temeFulmine', 'resisteNatura', 'temeNatura', 'sole', 'neve', 'duro', 'rende', 'votiva', 'barraScudo', 'carteCoperte',
                  'orlo', 'fondo', 'lento', 'scotta', 'perfora', 'moneta', 'immuneFisico', 'immuneFuoco', 'immuneAcqua', 'immuneFulmine', 'immuneNatura', 'legame', 'guscio', 'preso', 'promessa', 'luna', 'polliceGiu', 'cancello', 'cenere',
                  'sinistra', 'destra', 'coperto', 'porta', 'oblio', 'casa', 'busta', 'colpoContato', 'attira', 'spinta', 'mantenuta', 'medaglia', 'pergamena',
                  'nonMorto', 'pallore', 'demoralizzato', 'maleficio', 'sangue', 'oscuro', 'sacro', 'campana', 'candela', 'fossa', 'osso', 'regola', 'toga', 'togaGiu', 'radici',
                  'ruoloHealer', 'ruoloTank', 'ruoloScudi', 'ruoloSpalla', 'ruoloDot', 'ruoloParata', 'ruoloControllo', 'provocaNemico', 'scoppia', 'dono', 'runa',
                   'paga', 'quote', 'spiccioliContati', 'offroIo', 'restoGiusto', 'mancia', 'stivale',
                  // le idee per le mosse degli otto nuovi, poi il loro gear: qui il nome dell'icona è quello del pezzo
                  'chiavi', 'ceppi', 'manette', 'bisturi', 'incisione', 'sutura', 'mannaia', 'cote', 'carta', 'buonaSorte', 'malaugurio', 'palaForno',
                  'crosta', 'forno', 'secchio', 'panni', 'ammollo', 'fiocina', 'corda', 'balena', 'petardo', 'miccia', 'girandola', 'razzo',
                  'chiavistello', 'catenaccio', 'chiavePortone', 'catenaGhisa', 'divisaGalera', 'divisaCortile', 'divisaCorsia',
                  'ferriMestiere', 'segaOssa', 'divaricatore', 'bobina', 'camice', 'camiceDonatore', 'camiceCorsia',
                  'coltellaccio', 'gancio', 'coltelloScanno', 'segaQuarti', 'grembiuleCuoio', 'grembiuleCella', 'grembiuleBanco',
                  'mazzoConsunto', 'mazzoTruccato', 'mazzoCompleto', 'mazzoBruciato', 'scialle', 'scialleRovescio', 'scialleFiera',
                  'palaDiFerro', 'matterello', 'palaInfornate', 'palaPagnotte', 'grembiulone', 'grembiuleCrosta', 'grembiuleBucato',
                  'mastello', 'asseDaBucato', 'mastelloPiena', 'mastelloMacchie', 'lenzuola', 'lenzuolaCenere', 'lenzuolaStese',
                  'rampone', 'doppiaFiocina', 'ramponeBalena', 'ramponeRete', 'cerata', 'cerataBurrasca', 'cerataPontile',
                  'mortaio', 'bengala', 'mortaioFinale', 'mortaioParata', 'giubba', 'giubbaSegnali', 'giubbaChiatta',
                  // gli otto da riprendere: la voce tra le quest, ogni capitolo con il suo id, la regola del Caporale e i suoi errori
                  'cartellino', 'galera', 'banco', 'bucato', 'botti', 'caporale', 'cottimo', 'cottimoSbagliato',
                  'regge', 'sassi',   // le Fondamenta
                  'mappa', 'ingranaggio', 'intoccabile',
                  'batteria',   // la Centrale di Ribalta
                 ] },

  // In cima alle pagine e nel borgo. Quali si vedono, e dove, lo dice valute.js
  valute: { oro: { icona: 'oro', colore: 0xffd27a }, essenza: { icona: 'essenza', colore: 0xc4b4ff }, medaglie: { icona: 'medaglia', colore: 0xffa07a }, pergamene: { icona: 'pergamena', colore: 0xeadfc0 }, lacrime: { icona: 'lacrima', colore: 0x7fe0d0 }, rune: { icona: 'runa', colore: 0x8fc8ff } },

  // Le icone degli stati, sotto ai nemici, sopra ai personaggi e nella legenda. colore: il bordo della targhetta. Quali ci sono in quel momento lo dice stati.js
  stati: {
    nemici: {
      chiusa: { icona: 'catenaccio', colore: 0xc8963a },   // la valigia, il baule: Ribalta
      provoca: { icona: 'provocaNemico', colore: 0xf0603c }, regola: { icona: 'regola', colore: 0xffd27a }, toga: { icona: 'toga', colore: 0x8a90a8 }, togaGiu: { icona: 'togaGiu', colore: 0x5a9a58 }, radici: { icona: 'radici', colore: 0xa4683a },
      marchiato: { icona: 'marchio', colore: 0xc0473a }, sbilanciato: { icona: 'sbilanciato', colore: 0x4a86d8 }, fuoco: { icona: 'carica', colore: 0xd9702b }, braci: { icona: 'braci', colore: 0xb85424 },
      calore: { icona: 'calore', colore: 0x9a5a2a }, incandescente: { icona: 'rovente', colore: 0xf0603c }, vetro: { icona: 'vetro', colore: 0x4f9ab8 }, cupola: { icona: 'cupola', colore: 0xc8963a }, dono: { icona: 'dono', colore: 0x4a86d8 },
      esposto: { icona: 'esposto', colore: 0xd05a7a }, posa: { icona: 'posa', colore: 0xd0902a }, ferita: { icona: 'ferita', colore: 0xc0404a }, maledetto: { icona: 'maledetto', colore: 0x8a5fc0 },
      carico: { icona: 'carico', colore: 0xf0603c }, barra: { icona: 'barre', colore: 0x5a9a58 }, fase2: { icona: 'fase', colore: 0xc0473a }, rinasce: { icona: 'rinasce', colore: 0x4a9a70 },
      dirige: { icona: 'dirige', colore: 0x7a55b0 }, duro: { icona: 'duro', colore: 0xb04a3a }, rende: { icona: 'rende', colore: 0xd05a4a }, difesa: { icona: 'corazza', colore: 0x5a80a8 }, resisteFuoco: { icona: 'ignifugo', colore: 0x4a86d8 }, temeFuoco: { icona: 'infiammabile', colore: 0xf0603c }, tenace: { icona: 'tenace', colore: 0x8a90a8 }, scorta: { icona: 'scudo', colore: 0x5a80a8 },
      tracciaFuoco: { icona: 'tracciaFuoco', colore: 0xf0603c }, tracciaAcqua: { icona: 'tracciaAcqua', colore: 0x3a6fd0 }, tracciaFulmine: { icona: 'tracciaFulmine', colore: 0xe0c050 }, tracciaNatura: { icona: 'tracciaNatura', colore: 0x5a9a58 },
      rogo: { icona: 'rogo', colore: 0xd9542b }, spore: { icona: 'spore', colore: 0x8a5fc0 }, corroso: { icona: 'corroso', colore: 0x7a9a4a }, arpionato: { icona: 'corda', colore: 0x3a6fd0 }, afa: { icona: 'forno', colore: 0xb5652f },
      resisteAcqua: { icona: 'resisteAcqua', colore: 0x3a6fd0 }, temeAcqua: { icona: 'temeAcqua', colore: 0xf0603c }, resisteFulmine: { icona: 'resisteFulmine', colore: 0x9a7a2a }, temeFulmine: { icona: 'temeFulmine', colore: 0xf0603c }, resisteNatura: { icona: 'resisteNatura', colore: 0x5a9a58 }, temeNatura: { icona: 'temeNatura', colore: 0xf0603c },
      radunato: { icona: 'raduno', colore: 0x9a5a2a }, spaccato: { icona: 'breccia', colore: 0x4a4f66 },
      ...Object.fromEntries(['Fisico', 'Fuoco', 'Acqua', 'Fulmine', 'Natura'].map(e => ['immune' + e, { icona: 'immune' + e, colore: 0xd8dcea }])), guscio: { icona: 'guscio', colore: 0xa4683a }, legame: { icona: 'legame', colore: 0xe0902a }, preso: { icona: 'preso', colore: 0x9a7ae8 },
      sangue: { icona: 'sangue', colore: 0x8a1a2a }, oscuro: { icona: 'oscuro', colore: 0x6d2f52 }, sacro: { icona: 'sacro', colore: 0xe0c050 }, nascosto: { icona: 'coperto', colore: 0x8a90a8 }, acaso: { icona: 'zoccolo', colore: 0x9a5a2a },
      inciso: { icona: 'incisione', colore: 0xc0404a }, iella: { icona: 'malaugurio', colore: 0x6d4fb0 }, debole: { icona: 'manette', colore: 0x8a5a3a }, frolla: { icona: 'osso', colore: 0x8a3a2a }, scoppia: { icona: 'scoppia', colore: 0xf0603c },
      ...Object.fromEntries(Object.entries({ Healer: 0x2f8a4a, Tank: 0x3a6fd0, Scudi: 0x3f9c9c, Spalla: 0xc0661c, Dot: 0x7a5fe0, Parata: 0x6a708a, Controllo: 0x7c3a60 }).map(([r, colore]) => ['ruolo' + r, { icona: 'ruolo' + r, colore }])),   // il ruolo: sta sulla barra della vita, non nella striscia sotto ai piedi
    },
    eroi: Object.fromEntries(Object.entries({ cerone: 'cerone', reati: 'reato', assolto: 'assolto', sconforto: 'sconforto', demoralizzato: 'demoralizzato', nonMorto: 'nonMorto', pallore: 'pallore', maleficio: 'maleficio', rialzato: 'rialzato', intoccabile: 'intoccabile', guardia: 'scudo', copertura: 'tiro', benedetto: 'benedizione', provoca: 'provoca', granito: 'granito', protetto: 'parata', filo: 'filo', schiena: 'schiena', ancora: 'turno', certo: 'stella', resto: 'oro', fuoriTurno: 'lame', agguato: 'agguato', raffica: 'raffica', vigila: 'cancello', cova: 'cenere', attira: 'attira', unione: 'promessa', spinta: 'spinta', germogli: 'germogli', tuono: 'fulmine', sovraccarico: 'sovraccarico', impeto: 'stendardo', lievito: 'palaForno', crosta: 'crosta', crostaDura: 'matterello', ammollo: 'ammollo', acceso: 'miccia', colori: 'girandola', sfidato: 'sfida', votiva: 'votiva',
                                              lento: 'lento', scotta: 'scotta', trafitto: 'perfora', conto: 'colpoContato',
                                              ceppi: 'ceppi', affilato: 'cote', fortuna: 'buonaSorte', tagli: 'mannaia', ispirato: 'carta' }).map(([id, icona]) => [id, { icona, conta: ['lento', 'scotta', 'trafitto', 'conto', 'maleficio', 'ceppi', 'tagli', 'ispirato'].includes(id) }])),   // conta: il numero si legge anche quando è 1
    scena: { paga: { icona: 'moneta' }, aperturaForte: { icona: 'punto' }, aperturaLeggera: { icona: 'puntoVuoto' }, scudo: { icona: 'barraScudo' }, carte: { icona: 'carteCoperte' }, pubblico: { icona: 'pubblico' } },   // ciò che si vede altrove sullo schermo: solo nella legenda, con le leggi qui sotto
  },
  // L'icona di ogni legge del Tribunale, sulla targa in alto e nella legenda
  leggi: { silenzio: 'leggeSilenzio', puntualita: 'leggePuntualita', parita: 'leggeParita', omerta: 'leggeOmerta', ozio: 'leggeOzio', austerita: 'leggeAusterita' },
  totale: { resta: 1600, scansa: 450 },   // il danno totale in alto a destra: millisecondi che resta dopo l'ultimo colpo, e quanti se copre che cosa faranno i nemici
  spento: 0x5a5a70,                           // la tinta dei nemici che adesso non si possono colpire, perché un altro provoca
  nonMorto: { tinta: 0x2c4c80, onda: [0x2c1428, 0x86a4dc] },   // chi si è rialzato da non morto: la tinta piena che lo schiarisce e lo raffredda, e i colori dell'onda quando si alza
  strisciaStati: 50,   // quanto è larga al massimo una striscia di stati sopra a un personaggio: i posti più vicini distano 52
  sopraEroi: { striscia: 17, scritta: 16 },   // quanto è alta ognuna di quelle strisce, e la scritta che dice che cosa sta per succedergli. Le usa anche la legenda, che finisce prima
  // La fine della run (fine.js). largo: del riquadro, al massimo; due: da quanto spazio in poi le colonne sono due, con lo stacco in mezzo; riquadro: quello dell'icona del colpo più forte; cella: il posto di ognuno, con il suo danno sotto
  // buff: quanto è alto il nome di uno; sopra: tra la riga e i pulsanti, da cui sporge il tasto da premere. icone: del colpo più forte, quando non è una mossa
  fine: { largo: 624, due: 480, stacco: 20, riquadro: 38, cella: [44, 42], buff: 20, sopra: 11, pulsante: 30, icone: { risposta: 'mischia', parata: 'parata', riflesso: 'granito', tempo: 'braci' } },
  // La scena con cui finisce una run (epilogo.js). banda: quanto entrano le due bande nere; scala: la misura più grande delle figure nella foto di gruppo; quieta: per quanto non si può ancora saltare; resta: quanto si guarda il titolo
  // buio: il colore della stanza mentre le luci si spengono, una ogni "spegne"; cerchio: quanto resta aperto il buio attorno all'ultimo caduto, e il suo orlo
  epilogo: { nero: 0x0d0e16, orlo: 0x8a1a2a, banda: 22, scala: 5, quieta: 500, resta: { vittoria: 2300, sconfitta: 2100 }, buio: ['#3a3a5c', '#2a2a48', '#1e1e38', '#1a1a30'], spegne: 230, cerchio: 56 },
  // La legenda degli stati. tasto: lato del pulsante; riga: altezza di una riga; icona: spazio per l'icona; giro: larghezza della colonna che cambia pagina, attaccata a destra del foglio. Dove sta, e quanto può essere grande, è in "formati"
  legenda: { tasto: 22, riga: 13, bordo: 4, icona: 18, giro: 28, attesa: 350, voce: righe => righe * 13 + 3 },

  // Il controller. predefiniti: azione -> numero del pulsante, contati come nella disposizione standard dei browser (0 in basso, 1 a destra, 2 a sinistra, 3 in alto).
  // diversi: su Nintendo A sta a destra. marche: come si riconoscono dal nome. levetta: quanto va spinta; ripete: millisecondi prima di ripetere una direzione, e tra una volta e l'altra;
  // scorre: pixel per fotogramma con la levetta destra; attesa: quanto si aspetta un pulsante nuovo; avviso: quanto resta un messaggio; quiete: appena si apre una pagina la conferma non vale per un momento
  controller: {
    predefiniti: { conferma: 0, annulla: 1, ulti: 2, spiega: 3, prima: 4, dopo: 5, veloce: 6, auto: 7, legenda: 8, menu: 9, buff: 10, desiderio: 11, su: 12, giu: 13, sinistra: 14, destra: 15 },
    diversi: { nintendo: { conferma: 1, annulla: 0 } },
    marche: { playstation: /054c|dualshock|dualsense|playstation/i, nintendo: /057e|nintendo|switch|joy-con|pro controller/i },
    levetta: 0.5, ripete: [380, 130], scorre: 6, attesa: 8000, avviso: 6000, quiete: 400,
    // Lo scontro da tastiera: le mosse da sinistra a destra, le ulti a partire da quella di John e Jane, e un tasto per ogni altra azione
    tastiera: { mosse: '123456', ulti: 'qwertyuofghjk', azioni: { ArrowUp: 'su', ArrowDown: 'giu', ArrowLeft: 'sinistra', ArrowRight: 'destra', Enter: 'conferma', ' ': 'conferma', Escape: 'annulla', x: 'veloce', a: 'auto', b: 'buff', d: 'desiderio', c: 'dopo', p: 'menu', i: 'spiega', l: 'legenda' } },
    // I tasti che su un controller sono un disegno e non una lettera
    segni: { playstation: {
      0: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..##.##..', '.##...##.', '##.....##', '#.......#'],
      1: ['..#####..', '.##...##.', '##.....##', '#.......#', '#.......#', '#.......#', '##.....##', '.##...##.', '..#####..'],
      2: ['#########', '#########', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '#########', '#########'],
      3: ['....#....', '...###...', '...#.#...', '..##.##..', '..#...#..', '.##...##.', '.#.....#.', '#########', '#########'],
    } },
  },

  // L'icona del premio di ogni strada, quando si sceglie da dove passare per il prossimo piano
  // I piani a due metà: come si riconosce ogni stagione, e l'icona di ogni elemento
  stanzeIngaggi: { botti: 'giardinoInverno' },   // dove si combatte un capitolo degli ingaggi, se non è la stanza della sua regione: il lago è gelato
  stagioni: { estate: { icona: 'sole', colore: 0xffb05c }, inverno: { icona: 'neve', colore: 0x9fd8ff, stanza: { giardino: 'giardinoInverno' } },
              orlo: { icona: 'orlo', colore: 0xb8d08c }, fondo: { icona: 'fondo', colore: 0x6cb8d8, stanza: { pozzo: 'pozzoFondo' } } },   // stanza: quale sfondo e quale ambiente prende una zona in quella stagione
  elementi: { fuoco: 'tracciaFuoco', acqua: 'tracciaAcqua', fulmine: 'tracciaFulmine', natura: 'tracciaNatura' },
  strade: { forza: 'mischia', fuoco: 'braci', difesa: 'scudo', energia: 'punto', stelle: 'stella', oro: 'oro' },

  // La scelta del buff (buff.js). colori: il riquadro dell'icona, una tinta per categoria; stella: chi non ne ha una. spenti: quanto si vedono i personaggi che un buff non aiuta. combinati: quanti se ne leggono al massimo, poi "+2"
  // icone: una per buff. Due che possono capitare nella stessa run non hanno la stessa: lo controlla prove/buff.js
  buff: {
    riquadro: 34, spenti: 0.22, combinati: 2,
    colori: { forza: 0xf06a55, fuoco: 0xf0903c, difesa: 0x6aa2f0, energia: 0xe0b83c, stelle: 0xad92f5, gilda: 0x74b872, raro: 0xffe08a },
    icone: {
      incendio: 'tracciaFuoco', esplosione: 'rogo', doppioMarchio: 'marchio', puntoMarchiato: 'maledetto', baseTotale: 'raduno', geloCarica: 'neve', contrattacco: 'sfida', curaCombinata: 'cura', piuCritico: 'agguato', piuPunti: 'punto', baluardo: 'scudo',
      frecceFuoco: 'tiro', spazzataForte: 'falcetto', criticoEnergia: 'fulmine', ultiEco: 'eco', cenere: 'cenere', intesaIniziale: 'musica', comboCura: 'promessa', scudoSpine: 'benedizione', scudoForza: 'corazza', benedizioneEnergia: 'votiva',
      schegge: 'granito', calamita: 'attira', giaPronto: 'tenace', lameLarghe: 'lame', tiCopro: 'casa', tempismo: 'rinasce', propagazione: 'braci', carboneBuono: 'carica', tiraggio: 'calore', puntoParata: 'parata', fiducia: 'filo', rimpallo: 'raffica',
      chocTermico: 'rovente', fusione: 'infiammabile', tempra: 'ignifugo', scorie: 'scotta', vapore: 'lacrima',
      beniamini: 'pubblico', colpoDiScena: 'stella', facciaTosta: 'sconforto', bis: 'stendardo', fioriInCampo: 'germogli',
      crepa: 'breccia', pioggiaSchegge: 'vetro', puntoDebole: 'esposto', luceRiflessa: 'sole', vetroSoffiato: 'barraScudo', taglioNetto: 'mischia', vetroRovente: 'rovente', taglioDiamante: 'lancia',
      lente: 'cupola', eclissi: 'sole', stellaCadente: 'stella', costellazione: 'sovraccarico', occhialiScuri: 'leggeParita', lunaPiena: 'luna', meridiana: 'perfora', gemelli: 'carteCoperte', codaCometa: 'infiammabile', controluce: 'esposto',
      cremaFredda: 'struccante', occhioAllenato: 'barre', applausoPunto: 'pubblico', cambioScena: 'dirige', copioneNuovo: 'conto', lattePulito: 'cerone', facciaGesso: 'posa', quinta: 'carteCoperte', luciRibalta: 'sole', inchino: 'schiena',
      cauzioneLieve: 'oro', appello: 'clausola', buonaCondotta: 'assolto', giurisprudenza: 'legge', multa: 'conto', confessione: 'lacrima', caproEspiatorio: 'reato', scorta: 'cancello', carteAccese: 'torcia', testimoneMuto: 'leggeOmerta',
      solleone: 'sole', lanaGrossa: 'guscio', cambioGuardia: 'turno', innesto: 'germogli',
      monetaLucida: 'moneta', buonCuore: 'pubblico', pozzoBasso: 'orlo', testaOCroce: 'oro',
      sassolini: 'destra', chiavePesante: 'porta', manoSicura: 'pubblico', primoColpo: 'stella',
      spiccioliContati: 'spiccioliContati', offroIo: 'offroIo', restoGiusto: 'restoGiusto', mancia: 'mancia',
      aMemoria: 'matita', puntoFermo: 'mantenuta', tiReggoIo: 'rende', senzaRicevuta: 'busta',
      ultiTotale: 'ferita', vetro: 'essenza', intesaAlta: 'carico', intesaResta: 'legame', secondaVita: 'rialzato', cuoreArdente: 'torcia', granFinale: 'sovraccarico', cattedrale: 'fase', chiamata: 'provoca', amnistia: 'rende', equinozio: 'schiena', desiderioLibero: 'stella', allineamento: 'buff',
      catalizzatore: 'alambicco', ariaCarica: 'sovraccarico', accordo: 'dirige', crescendo: 'carico', linfa: 'tracciaNatura', conduttore: 'tracciaFulmine', cassaArmonica: 'musica',
      terraSmossa: 'fossa', campanaMorto: 'campana', ossaLeggere: 'osso',
    },
  },

  // La scheda di un personaggio. lato: spazio per chi è, in orizzontale; palco, terra e piedi: altezza del suo riquadro, del pavimento, e dove poggia; riga: altezza di una statistica;
  // parti: le tab sotto a quelle dei personaggi, con lo spazio sopra, l'altezza e la larghezza massima; casella: una ulti nell'elenco; dettaglio: il riquadro di quella che si legge, di lato (dipende da quanto spazio c'è) o in basso, il suo pulsante, e altezza minima e massima dell'icona grande; apri: in orizzontale, quanto deve essere alto lo schermo perché le altre armi si vedano subito
  scheda: { lato: 184, palco: 122, terra: 22, piedi: 110, riga: 24, icone: { vita: 'cura', attacco: 'mischia', difesa: 'scudo', velocita: 'turno', critico: 'marchio', dannoCritico: 'carica' },
    parti: { stacco: 8, alta: 32, massima: 160, icone: { gear: 'corazza', statistiche: 'mischia', abilita: 'stella', ulti: 'carica', membri: 'stendardo', insieme: 'legame', salvate: 'legenda' } },
    casella: { minima: 204, massima: 344, alta: 38 }, dettaglio: { lato: largo => Math.max(236, Math.min(340, Math.floor(largo * 0.4))), sotto: 200, tasto: 34, palco: [60, 110] }, apri: 560,
    bacheca: { minimo: 146, alto: 52, viso: 24 } },   // nella sede della gilda, ognuno di quelli che si possono assumere: quanto è largo almeno e quanto alto, e la striscia con il viso

  // La squadra. dettaglio: quanto è largo di lato il riquadro fermo; carta: larghezza minima e massima di un membro, e altezza; riga: altezza quando ne sta uno solo per riga e si legge tutto di fila; insieme: di una combinazione; ulti: di una ulti nella riga di chi la porta, e quanto spazio c'è tra una e l'altra; salvata: di una squadra salvata, con quanto è alta ogni riga di ritratti e il pulsante; lato: dove stanno ritratto e nome di quella riga
  squadra: { dettaglio: largo => Math.max(232, Math.min(340, Math.floor(largo * 0.36))), carta: { minima: 176, massima: 300, alta: 38 }, riga: 26, insieme: { minima: 168, massima: 300, alta: 38 }, ulti: { minima: 110, massima: 170, alta: 34, tra: 4 }, salvata: { minima: 276, massima: 392, riga: 22, tasto: 28 }, lato: 54, icone: { vita: 'cura', attacco: 'mischia', velocita: 'turno' } },

  // I pulsanti che alzano più livelli insieme. passo: tra l'icona della valuta e il numero; alta: altezza di quelli in due righe nella scheda di un personaggio; piede: di quello in fondo alla carta di una skill
  livelli: { passo: 16, alta: 36, piede: 28 },

  // La mappa che si apre con M (pagina-mappa.js) e i suoi segni (quadro-mappa.js). bordo: quanti pixel dell'area si possono tagliare, tra un lato e l'altro, per vederla più grande; tinta: un po' più spenta, così i luoghi risaltano; nero: il contorno dei segni; lato: del segnaposto; tomba: il puntino di quelle aperte
  // margine: attorno alla mappa; elenco: quanto spazio resta almeno all'elenco, in orizzontale e in verticale; riga: altezza di un luogo, e quanto dista dal prossimo; colonna: larghezza minima di una riga, dove ce ne stanno due; riquadro: altezza minima di quello del luogo scelto; tasto: del pulsante; aree: l'icona di ognuna
  mappa: { bordo: 48, tinta: 0xb4b4cc, nero: 0x14111c, lato: 19, tomba: 0x7fe0d0, margine: 8, elenco: [252, 132], riga: [28, 4], colonna: 150, riquadro: 118, tasto: 34, aree: { borgo: 'casa', cimitero: 'candela', miniera: 'porta', vena: 'runa', ribalta: 'stendardo' } },

  // L'elenco delle quest. icone: una per ogni voce di Quest.VOCI, "zona" per le zone della torre
  // pagina: lato e sotto, quanto spazio prende il riquadro di quella scelta, in orizzontale e in verticale; riga: altezza di una quest nell'elenco, con lo spazio tra due (tra); tasto: del pulsante; icone: delle due parti, di dove si va e del premio
  quest: { icone: { zona: 'stendardo', stampede: 'osso', rapito: 'coperto', lezioni: 'legenda', albero: 'radici', negozio: 'oro', sala: 'mischia', vena: 'runa', fabbro: 'calore', gilda: 'raduno', ingaggi: 'cartellino', mancante: 'zoccolo', cimitero: 'candela', strega: 'lacrima', becchino: 'fossa', ritorni: 'casa', finali: 'moneta', corriera: 'cartellino', zonaGiu: 'marchio', nuovaSede: 'raduno' },
    pagina: { lato: largo => Math.max(336, Math.min(640, Math.floor(largo * 0.5))), sotto: alto => Math.min(340, Math.round(alto * 0.46)), riga: { attiva: 38, finita: 28 }, tra: 4, tasto: 34, icone: { attive: 'legenda', finite: 'medaglia', dove: 'marchio', premio: 'dono' } },
    // Nel villaggio (segui-quest.js). largo: le scritte del riquadro, secondo lo schermo; righe: di che cosa fare adesso; icona: lato di quella che resta se non se ne segue nessuna; margine: quanto la freccia sta lontana dal bordo; raggio: il posto che le serve;
    // quadretto: di quanti pixel sono fatti i suoi; scende: di quanto può abbassarsi il segno, nel mondo, per non finire sotto a un riquadro; apre: chi fa aprire il passaggio per una mappa ancora chiusa
    segui: { largo: largo => Math.max(204, Math.min(250, Math.floor(largo * 0.3))), righe: 2, icona: 26, margine: 22, raggio: 14, quadretto: 2, scende: 40, nero: 0x14111c, apre: { cimitero: 'becchino' } } },

  // Il bestiario. lato: quanto è largo in orizzontale il riquadro di chi è scelto; casella e capo: larghezza minima e altezza della casella di un nemico comune, e di un guardiano o di un boss; sottoFigura: quanto sopra al bordo della casella poggia i piedi;
  // ranghi e icone: il colore e il segno di guardiani e boss; alte: quanto è alto davvero il disegno, per chi ha qualcosa che sporge sopra la testa; palco: altezza minima e massima del disegno in grande; terra e piedi: altezza del pavimento, e quanto sopra al bordo poggia
  bestiario: { lato: largo => Math.max(296, Math.min(520, Math.floor(largo * 0.46))), casella: { minima: [92, 74, 56], alta: 78 }, capo: { minima: 92, alta: 106 }, sotto: 220, sottoFigura: 18, ranghi: { guardiano: 0x9fd8ff, boss: 0xf0b45c }, icone: { guardiano: 'stendardo', boss: 'stella' }, alte: { giardiniera: 105, custode: 104, entita: 108, guardarobiera: 98, lucchetto: 80, caporale: 103, manichino: 93, ombrello: 91, torre: 127 }, palco: [108, 230], terra: 18, piedi: 10 },

  // Il negozio. lato e sotto: spazio per il pezzo scelto, in orizzontale (dipende da quanto è largo lo schermo) e in verticale; casella: larghezza minima e massima di un pezzo, e altezza; vetrina: il riquadro del suo disegno;
  // palco: altezza minima e massima del personaggio che lo prova; stretto: la minima quando le righe sotto non ci starebbero; terra e piedi: altezza del pavimento, e quanto sopra al bordo poggia; tasti: altezza di compra e di indossa; grigio: la sagoma di un pezzo non ancora trovato; inDue: l'icona del gear per le ulti in due
  negozio: { lato: largo => Math.max(260, Math.min(340, Math.floor(largo * 0.32))), sotto: 236, casella: { minima: 168, massima: 240, alta: 52 }, vetrina: [38, 38], palco: [62, 160], stretto: 48, terra: 18, piedi: 10, tasti: [36, 30], grigio: 0x6c7184, inDue: 'legame' },

  // La sala d'armi. icone: di ogni sezione, e di quelle ancora chiuse; stacco e alta: la fila delle sezioni, sotto al titolo; ulti: larghezza minima e massima della casella di una ulti, e altezza; sotto: quanto è alto in verticale il riquadro di quella che si legge;
  // colonne: gli skill tree delle ulti condivise, una colonna per ulti. raggi: del cerchio di un nodo, dal più comodo al più stretto; piede: il lato del riquadro in fondo a una colonna, con l'icona della ulti; tra: lo spazio tra due cerchi della stessa colonna, minimo e massimo;
  // passo: al massimo quanto distano due colonne; nome: altezza delle due righe con il nome sotto al riquadro, dove ci sta; tutte: l'icona della colonna che vale per tutte
  sala: { icone: { ulti: 'carica', albero: 'radici', gear: 'corazza', chiusa: 'cancello' }, stacco: 8, alta: 32, ulti: { minima: 244, massima: 500, alta: 38 }, sotto: 240,
    colonne: { raggi: [27, 22, 18, 16, 14], piede: 34, tra: [14, 44], passo: 124, nome: 28, tutte: 'legame' } },

  // Le substat. riquadro: quanto è largo in orizzontale quello fermo; sinistra: la parte che va al pezzo e a quelle che ha, il resto è di quelle da mettere; colonne: in quante stanno le stat; con: spazio che serve oltre alla sigla per metterci anche l'icona; alto: da che altezza dello schermo in verticale c'è posto;
  // misure: voce e scelta sono le altezze di una riga e di una stat da scegliere, tra lo spazio tra due righe. In orizzontale [stretto, con posto], in verticale [basso, alto]; tasto: altezza del pulsante con il prezzo; palco: da che larghezza e altezza del riquadro si vede il pezzo in grande;
  // vena: la fascia con le rune e la porta della Vena, in orizzontale e in verticale; quadretto: il lato di quelli che dicono quante ne ha un pezzo; valori: altezza delle quattro caselle con un valore l'una; intero: da quanto è larga una riga il grado ha il nome intero; gradi: colore pieno dal valore più basso al più alto, e della scritta sopra; quiete: millisecondi dopo un tiro in cui i pulsanti non valgono, per chi li preme due volte
  substat: { riquadro: largo => Math.max(456, Math.min(660, Math.floor(largo * 0.55))), sinistra: 0.43, colonne: 4, con: 24, alto: 720,
    misure: { orizzontale: [{ voce: 22, tra: 3, scelta: 28 }, { voce: 28, tra: 4, scelta: 36 }], verticale: [{ voce: 18, tra: 2, scelta: 26 }, { voce: 24, tra: 3, scelta: 32 }] }, tasto: 36, palco: [560, 375], vena: [60, 44], quadretto: 9, valori: 46, intero: 230, quiete: 450,
    gradi: [{ fondo: 0x5a607a, testo: 0xf4f1e6 }, { fondo: 0x2f6fc4, testo: 0xf4f1e6 }, { fondo: 0x8e44b8, testo: 0xf4f1e6 }, { fondo: 0xffc04a, testo: 0x14111c }],
    icone: { vitaFissa: 'cura', vita: 'cura', attaccoFisso: 'mischia', attacco: 'mischia', difesaFissa: 'scudo', difesa: 'scudo', critico: 'marchio', critDanno: 'carica', ricarica: 'fulmine', velocita: 'turno', danniSkill: 'stella', danniUlti: 'sovraccarico', resistenza: 'ignifugo', rottura: 'breccia', cure: 'benedizione', cureRicevute: 'dono' } },

  // Lo skill tree è un ventaglio di archi, uno per anello: il primo in basso, al centro. tab: altezza delle tab, anche nel negozio e dalla strega, larghezza minima di una in verticale e delle frecce ai lati;
  // sotto e lato: spazio per la spiegazione del nodo, in verticale e in orizzontale; riga: altezza dei pulsanti che maxano e rimborsano; raggi: del cerchio di un nodo grande e di uno piccolo, dal più comodo al più stretto; vicini: spazio che resta tra due cerchi;
  // margine: dai bordi; anelli: quanti se ne contano almeno, così all'inizio i nodi non sono lontanissimi; angoli: metà apertura del ventaglio, in gradi, la più larga e la più stretta; stira: quanto si può allungare in altezza;
  // primo: a che punto del raggio sta il primo anello; tocco: quanto lontano dal centro di un nodo vale ancora un tocco; linea: il colore degli archi appena accennati; zoom: fin dove si ingrandisce, e quanto a ogni tocco di pulsante; statistiche e icone: l'icona dei nodi di sole statistiche e quella di ogni altro nodo
  albero: { tab: { verticale: 50, orizzontale: 32, minima: 36, freccia: 34 }, sotto: 146, lato: 256, riga: 34,
    raggi: [[18, 12], [16, 11], [14, 10], [12, 9]], vicini: 5, margine: 6, anelli: 4, angoli: [78, 38], stira: [0.75, 2.4], primo: [0.3, 0.36, 0.42, 0.24], tocco: 24, linea: 0x363c5a, zoom: { massimo: 3, passo: 1.5 },
    statistiche: { attacco: 'mischia', vita: 'cura', difesa: 'scudo', critico: 'stella', dannoCritico: 'carica', cure: 'benedizione' }, icone: {
    affondoLetale: 'mischia', guardiaDoppia: 'scudo', spazzataDoppia: 'mischia',
    marchioDoppio: 'marchio', frecciaPunto: 'tiro', coperturaDoppia: 'tiro',
    curaPunto: 'cura', luceDoppia: 'benedizione', benedizioneDoppia: 'buff', primaTu: 'turno',
    unoDueSbilancia: 'mischia', terzaRisposta: 'lame', spallaDura: 'agguato', varietaGladiatrice: 'agguato', ribalta: 'raffica',
    palataMarchio: 'marchio', lettoBraci: 'braci', spargiTante: 'pala', varietaFuochista: 'braci', crepaCalda: 'vetro',
    manoFerma: 'parata', filoLungo: 'filo', interessi: 'conto', mora: 'conto', contoAperto: 'conto',
    pugnoPesante: 'granito', granitoTriplo: 'scudo', provocazioneSolida: 'provoca',
    intesaEnergia: 'buff', ultiIntesa: 'carica',
    spazzataFolla: 'mischia', marchioEredita: 'marchio', uccisioneIntesa: 'buff',
    sangueCaldo: 'calore', geloProfondo: 'tiro', scudoIniziale: 'scudo', ultiFuoco: 'carica',
    varietaLui: 'buff', varietaLei: 'buff', varietaChierica: 'cura', varietaPietra: 'granito', intesaBis: 'buff',
    criticoSbilancia: 'mischia', criticoMarchia: 'marchio', benedettoCritico: 'benedizione', granitoRompe: 'vetro', ultiCritica: 'carica',
    affondoPieno: 'mischia', marchioPieno: 'marchio', benedizionePiena: 'benedizione', granitoSubito: 'granito', insiemeForte: 'lame', fiammataForte: 'calore', rimandaPiu: 'parata', ultiForte: 'stella',
    spallaTonda: 'posa', tiroFurtivo: 'tiro', curaPulita: 'cerone', granitoScena: 'granito', cambioCostume: 'raffica', braceCova: 'braci', bordiLarghi: 'parata', ultimoAtto: 'carica',
    colpevole: 'reato', cavillo: 'legge', necessita: 'cura', spalleLarghe: 'granito', difesaUfficio: 'raffica', attiBruciati: 'braci', alibi: 'agguato', assoluzionePiena: 'assolto',
    mietitura: 'sole', miraBrina: 'neve', tisana: 'cura', scorza: 'corazza', sangueEstivo: 'calore', concime: 'braci', passiNeve: 'agguato', staffetta: 'turno',
    testaDura: 'lento', manoLeggera: 'moneta', acquaSanta: 'cura', argine: 'corazza', contoSospeso: 'orlo', acquaBollente: 'scotta', debitoSangue: 'fondo', spiccioli: 'moneta',
    micciaRapida: 'torcia', radiciLarghe: 'tracciaNatura', quartoTuono: 'fulmine', sporeTante: 'spore', oltreCento: 'stella',
    lievitoMadre: 'palaForno', correnteForte: 'onda', pescaPiuGrossa: 'fiocina', coloriVivi: 'girandola',
    rintoccoLungo: 'campana', vegliaPunto: 'candela', fossaProfonda: 'fossa', neroDoppio: 'benedizione', varietaPrefica: 'musica', neroVivo: 'stella', neroPieno: 'oscuro', velettaPulita: 'cerone', permessoLutto: 'leggeOmerta', crisantemi: 'germogli', acquaMorta: 'tracciaAcqua',
    ceppiStretti: 'ceppi', giroPesante: 'manette', pelleDura: 'corazza', portaBlindata: 'chiavi', taglioProfondo: 'incisione', filoDoppio: 'sutura', donatore: 'sangue', cuoreGrande: 'bisturi',
    filoLama: 'cote', taglioPulito: 'mannaia', pesoMorto: 'conto', mattanzaLunga: 'carica', sfacciata: 'buonaSorte', menagramo: 'malaugurio', bancoPieno: 'punto', arcaniMaggiori: 'carta',
  } },

  // corpo: con questa misura ogni quadretto del disegno originale diventa un pixel esatto (1400 unità / 75)
  // foglio e passi: le lettere già disegnate e quanto avanza ognuna, fatti da strumenti/carattere.js. "file" resta per la casella in cui si scrive il nome
  carattere: { file: 'lib/jersey-10-latin-400-normal.woff2', corpo: 1400 / 75, riga: 14, foglio: 'lib/carattere.png', passi: 'lib/carattere.json', colonne: 16, cella: 24 },

  regolatore: { largo: 260, alto: 30, binario: 8, pomello: [12, 22] },   // i volumi. alto: quanto è alta la parte da toccare
  colori: {
    fondo: 0x171926, scheda: 0x262a40, bordo: 0x4b5273, bordoVivo: 0xffe08a, spento: 0x1d2032,
    testo: 0xf4f1e6, tenue: 0xa9afca, male: 0xff8468, bene: 0x8fe08a, oro: 0xffd27a, marchio: 0xff7a5c, calore: 0xffb05c, trucco: 0xffb4c4,
    vita: 0x6cc36a, vitaBassa: 0xf0603c, vitaVuota: 0x3a2433, vitaPersa: 0x8a8d98, energia: 0x8a5a26, energiaPiena: 0xb8741f, intesa: 0x7fc4ff, scudo: 0x9fd8ff, essenza: 0xc4b4ff, lacrima: 0x7fe0d0, pericolo: 0x7a2f35, scelta: 0x5a4020, fatta: 0x24402f, prato: 0x2c4a40,
  },
};

// Dove sta ogni nodo del ventaglio. nodi: [{ anello, casella, piccolo }], con la casella da -3 a 3.
// Tra le forme in cui due nodi non si toccano mai sceglie i cerchi più grandi, poi il ventaglio più aperto. Se in quell'altezza non ce n'è nessuna si allunga, e si scorre.
// Restituisce { alto, grande, piccolo, punto(anello, casella, zoom) }: le caselle possono avere la virgola, per disegnare gli archi
ASPETTO.albero.ventaglio = (largo, alto, nodi) => {
  const { raggi, vicini, margine, anelli, angoli: [aperto, chiuso], stira, primo } = ASPETTO.albero;
  const ultimo = Math.max(anelli, ...nodi.map(n => n.anello + 1)) - 1, cima = Math.max(...nodi.map(n => n.anello));
  const prova = (alto, [grande, piccolo], gradi, quota) => {
    const a = gradi * Math.PI / 180, raggio = n => n.piccolo ? piccolo : grande;
    const max = Math.min(...nodi.filter(n => n.casella).map(n => (largo / 2 - margine - raggio(n)) / Math.abs(Math.sin(a * n.casella / 3)) / (quota + (1 - quota) * n.anello / ultimo)));
    const R = anello => max * (quota + (1 - quota) * anello / ultimo), su = n => R(n.anello) * Math.cos(a * n.casella / 3);
    // Allungato quanto basta a riempire l'altezza, senza esagerare
    const estremi = nodi.map(su), giu = Math.min(...estremi), libera = alto - 2 * (margine + grande);
    const ky = Math.max(stira[0], Math.min(stira[1], libera / (Math.max(...estremi, R(ultimo) * (cima < ultimo ? 0.9 : 0)) - giu)));
    if ((Math.max(...estremi) - giu) * ky > libera + 1) return null;
    const base = alto - margine - grande + giu * ky;
    const punto = (anello, casella, zoom = 1) => ({ x: Math.round((largo / 2 + R(anello) * Math.sin(a * casella / 3)) * zoom), y: Math.round((base - R(anello) * Math.cos(a * casella / 3) * ky) * zoom) });
    const posti = nodi.map(n => ({ ...punto(n.anello, n.casella), r: raggio(n) }));
    if (posti.some((p, i) => posti.some((q, j) => j < i && Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + vicini))) return null;
    return { alto, grande, piccolo, gradi, ky, punto };
  };
  for (let a = alto; ; a += 24) for (const r of raggi) for (let gradi = aperto; gradi >= chiuso; gradi -= 4) for (const quota of primo) {
    const forma = prova(a, r, gradi, quota);
    if (forma) return forma;
  }
};

// Gli skill tree delle ulti condivise: una colonna per ulti, dal basso, tutte alla stessa distanza e in mezzo allo spazio. Se non ci stanno una accanto all'altra vanno su più file.
// Tra le forme che ci stanno sceglie i cerchi più grandi; se non ci sta nessuna si allunga, e si scorre. nome: quanto è largo il nome più lungo, su due righe: si scrive sotto a ogni colonna solo se ci sta
// Restituisce ciò che restituisce il ventaglio, più lato e piedi: il riquadro in fondo a ogni colonna, { casella: { x, y } } dal centro, e se sotto ci va il nome
ASPETTO.albero.colonne = (largo, alto, nodi, nome = 0) => {
  const { vicini, margine } = ASPETTO.albero, { raggi, piede, tra: [minimo, massimo], passo: lontane, nome: righe } = ASPETTO.sala.colonne;
  const caselle = [...new Set(nodi.map(n => n.casella))].sort((a, b) => a - b), quanti = casella => Math.max(...nodi.filter(n => n.casella === casella).map(n => n.anello)) + 1;
  const prova = (r, conNomi, comunque) => {
    const serve = Math.max(piede, r * 2, conNomi ? nome : 0) + (conNomi ? 10 : vicini), quante = Math.max(1, Math.floor((largo - margine * 2 + vicini) / serve)), file = Math.ceil(caselle.length / quante), perFila = Math.ceil(caselle.length / file);
    const gruppi = Array.from({ length: file }, (_, i) => caselle.slice(i * perFila, (i + 1) * perFila)), alte = gruppi.map(g => Math.max(...g.map(quanti)));
    const fermo = alte.reduce((t, n) => t + n * r * 2 + piede + (conNomi ? righe + 4 : 0), 0) + (margine + 5) * 2 + (file - 1) * 16, spazi = alte.reduce((t, n) => t + n, 0);   // 5: il cerchio di chi è scelto
    if (!comunque && fermo + spazi * minimo > alto) return null;
    const tra = Math.max(minimo, Math.min(massimo, Math.floor((alto - fermo) / spazi))), usato = fermo + spazi * tra, tutto = Math.max(alto, usato), passo = Math.min(lontane, Math.floor((largo - margine * 2 + vicini) / perFila)), piedi = {};
    let y = Math.floor((tutto - usato) / 2) + margine + 5;
    gruppi.forEach((g, i) => {
      const base = y + alte[i] * (r * 2 + tra) + Math.floor(piede / 2);
      g.forEach((casella, j) => { piedi[casella] = { x: Math.round(largo / 2 + (j - (g.length - 1) / 2) * passo), y: base }; });
      y = base + Math.ceil(piede / 2) + (conNomi ? righe + 4 : 0) + 16;
    });
    return { alto: tutto, grande: r, piccolo: r, lato: piede, piedi, nomi: conNomi, punto: (anello, casella, zoom = 1) => ({ x: Math.round(piedi[casella].x * zoom), y: Math.round((piedi[casella].y - piede / 2 - tra - r - anello * (r * 2 + tra)) * zoom) }) };
  };
  for (const r of raggi) for (const conNomi of nome ? [true, false] : [false]) { const forma = prova(r, conNomi); if (forma) return forma; }
  return prova(raggi.at(-1), false, true);
};

/* --- Ribalta: La Centrale -------------------------------------------------------------------------------------------------
   Tutto ciò che riguarda questa zona sta qui. I disegni li fa strumenti/disegna-ribalta-centrale.js; ciò che succede nello scontro è in centrale.js */
{
  const foglio = (nome, piu) => ({ ...SEGNAPOSTO, foglio: `segnaposto/ribalta-${nome}.png`, modo: 'mischia', ...piu }), chiama = { da: 24, quanti: 6, fps: 8, colpo: 2 };
  Object.assign(ASPETTO.unita, {
    turbina:      foglio('turbina', { scia: 'acciaio', largo: 104, alto: 104, piedi: [51, 101], testa: [36, 36, 32, 32], fianco: 40 }),
    operaio:      foglio('operaio', { scia: 'fuoco', largo: 80, alto: 80, piedi: [37, 70], testa: [27, 13, 24, 24], fianco: 24 }),
    cavoScoperto: foglio('cavo-scoperto', { scia: 'fulmine', largo: 84, alto: 88, piedi: [38, 83], testa: [42, 10, 28, 28], fianco: 28 }),
    lampadina:    foglio('lampadina', { modo: 'tiro', bocca: [46, 28], proiettile: 'globo', tinta: 0xffe08a, largo: 68, alto: 80, piedi: [33, 74], testa: [18, 12, 30, 30], fianco: 22 }),
    condensatore: foglio('condensatore', { scia: 'fulmine', largo: 120, alto: 96, piedi: [57, 92], testa: [42, 50, 32, 32], fianco: 30 }),
    manutentore:  foglio('manutentore', { scia: 'polvere', largo: 66, alto: 66, piedi: [31, 57], testa: [22, 12, 20, 20] }),
    isolatore:    foglio('isolatore', { scia: 'acciaio', largo: 104, alto: 94, piedi: [50, 91], testa: [38, 12, 26, 26], fianco: 28 }),
    trasformatore: foglio('trasformatore', { scia: 'fulmine', largo: 148, alto: 142, piedi: [66, 136], targa: 124, testa: [50, 58, 40, 40], fianco: 42, animazioni: { ...SEGNAPOSTO.animazioni, chiama } }),
    // siSpegne: il circuito si è chiuso, e per un momento non ha più niente da dare
    dinamo:       foglio('dinamo', { scia: 'fulmine', largo: 156, alto: 137, piedi: [68, 134], targa: 124, testa: [57, 17, 28, 28], fianco: 44, animazioni: { ...SEGNAPOSTO.animazioni, chiama, siSpegne: { da: 30, quanti: 6, fps: 5 } } }),
  });
  Object.assign(ASPETTO.mosse, {
    chiaveInglese: { luce: 'calda', forte: true, scossa: 4, scia: 'acciaio' },
    abbaglia:      { modo: 'tiro', luce: 'calda', forte: true },
    ronzio:        { modo: 'scarica', luce: 'fredda', scossa: 3 },
    scaricaTotale: { modo: 'scarica', luce: 'fredda', forte: true, scossa: 9 },
    accendeLampadina: { modo: 'boato', luce: 'calda', icona: 'fulmine' },
    arcoVoltaico:  { modo: 'infila', luce: 'fredda', forte: true, filo: 'arco', scia: 'fulmine' },
  });
  ['lontano', 'medio', 'vicino'].forEach((strato, i) => { for (const [id, coda] of [['centrale', ''], ['centraleFondo', '-fondo']]) ASPETTO.sfondo[i].fogli[id] = `segnaposto/sfondo-${strato}-ribalta-centrale${coda}.png`; });
  // Le lampade del soffitto, e tra una e l'altra il blu delle macchine. Dalla Dinamo la luce è di rame
  ASPETTO.ambienti.centrale = { buio: '#5e6a8c', torcia: 'calda', senzaFiamma: true, evoca: 'fredda', luci: [-94, 22, 660, 772].map(x => [x, 74, [108, 76, 42]]), grani: [0xffe08a, 0x8fe8ff, 0xc08a50], piani: {
    5:  { buio: '#566288' },
    9:  { buio: '#4c5680' },
    10: { buio: '#64507c', stanza: 'centraleFondo', luci: [[20, 74, [108, 76, 42]], [340, 110, [150, 104, 58]], [660, 74, [108, 76, 42]]] },
  } };
  ASPETTO.introduzioni.centrale = { voci: ['vera', 'lui', 'targa', 'selva', 'tullio', 'lei', 'marina', 'tullio', 'lui'], sagoma: { prima: 6, mossa: 'chiama', luce: 'fredda', scossa: 6 } };
  // Il Trasformatore e la Dinamo si presentano, una volta sola: qui la regola si dice per intero. "capo" è lui, e si vede in piena luce dalla battuta "prima"
  ASPETTO.ingressiCapi = {
    trasformatore: { segna: 'ingressoTrasformatore', voci: ['targa', 'tullio', 'vera', 'tullio'], sagoma: { prima: 1, mossa: 'chiama', luce: 'fredda', scossa: 4, vero: 'trasformatore' } },
    dinamo: { segna: 'ingressoDinamo', voci: ['marina', 'capo', 'tullio', 'capo', 'lei', 'lui'], sagoma: { prima: 1, mossa: 'chiama', luce: 'fredda', scossa: 6, vero: 'dinamo' } },
  };
  // accumulo: la corrente che un nemico si è preso dalle reazioni ripetute
  ASPETTO.stati.nemici.accumulo = { icona: 'batteria', colore: 0x4f9ab8 };
  Object.assign(ASPETTO.bestiario.alte, { trasformatore: 118, dinamo: 124, turbina: 92, condensatore: 90, isolatore: 88 });
  ASPETTO.borgo.segnate.push(...Object.values(ASPETTO.ingressiCapi).map(v => v.segna));
  // Il circuito sulla targa. lampada: lato di ognuna, filo: quanto è lungo il filo tra due; elementi: il colore di metà lampada, perché ogni reazione ne ha due
  ASPETTO.circuito = { lampada: 15, filo: 5, spenta: 0x4a4438, filoSpento: 0x5c6278, filoAcceso: 0xffe08a, corto: 0xf0603c, buio: '#14122a', elementi: { fuoco: 0xf0603c, acqua: 0x3a8fe0, fulmine: 0xffe14a, natura: 0x5ab04e } };
}

/* --- Ribalta: Le Fondamenta -----------------------------------------------------------------------------------------------
   Tutto ciò che riguarda questa zona sta qui. I disegni li fa strumenti/disegna-ribalta-fondamenta.js; ciò che succede nello scontro è in fondamenta.js */
{
  const foglio = (nome, piu) => ({ ...SEGNAPOSTO, foglio: `segnaposto/ribalta-${nome}.png`, modo: 'mischia', ...piu }), regge = { ...SEGNAPOSTO.animazioni, regge: { da: 24, quanti: 4, fps: 4, ripeti: true } };
  Object.assign(ASPETTO.unita, {
    // regge: con le braccia in alto e il soffitto sopra. Chi ce l'ha ci resta finché regge, al posto di "fermo"
    puntello:   foglio('puntello', { scia: 'acciaio', largo: 108, alto: 100, piedi: [46, 93], testa: [34, 20, 24, 24], fianco: 24, animazioni: regge }),
    radice:     foglio('radice', { scia: 'verde', largo: 96, alto: 84, piedi: [44, 77], testa: [36, 38, 24, 24], fianco: 30 }),
    muratore:   foglio('muratore', { scia: 'polvere', largo: 96, alto: 92, piedi: [42, 85], testa: [34, 14, 24, 24], fianco: 30 }),
    fenditura:  foglio('fenditura', { scia: 'lutto', largo: 80, alto: 96, piedi: [38, 89], testa: [26, 30, 24, 24], fianco: 24 }),
    fungo:      foglio('fungo', { scia: 'spore', largo: 84, alto: 80, piedi: [40, 73], testa: [32, 42, 24, 24], fianco: 26 }),
    stalattite: foglio('stalattite', { scia: 'ghiaccio', largo: 80, alto: 100, piedi: [39, 93], testa: [28, 28, 24, 24], fianco: 23 }),
    topo:       foglio('topo', { scia: 'rosso', largo: 104, alto: 64, piedi: [42, 57], testa: [56, 18, 24, 24], fianco: 29 }),
    maceria:    foglio('maceria', { scia: 'polvere', largo: 80, alto: 68, piedi: [38, 61], testa: [28, 24, 24, 24], fianco: 26 }),
    puntellatore: foglio('puntellatore', { scia: 'polvere', largo: 160, alto: 140, piedi: [66, 131], targa: 126, testa: [58, 28, 28, 28], fianco: 38, animazioni: regge }),
    cariatide:  foglio('cariatide', { targa: 128, scia: 'roccia', largo: 176, alto: 148, piedi: [76, 140], testa: [62, 18, 30, 30], fianco: 42, animazioni: regge }),
  });
  Object.assign(ASPETTO.mosse, {
    sorregge:    { icona: 'regge', luce: 'fredda', scossa: 3 },
    stritola:    { luce: 'verde', scossa: 3 },
    cazzuolata:  { luce: 'calda', forte: true, scia: 'polvere', scossa: 4 },
    polvere:     { modo: 'schegge', luce: 'fredda', segno: 'cipria', suono: 'soffio' },
    muffa:       { modo: 'aiuto', icona: 'spore', luce: 'verde' },
    precipita:   { luce: 'fredda', forte: true, scossa: 8 },
    rosicchia:   { luce: 'rossa' },
    crollino:    { modo: 'schegge', luce: 'fredda', segno: 'macigni', suono: 'posa' },
    crollo:      { modo: 'schegge', luce: 'rossa', forte: true, scossa: 12, segno: 'macigni', suono: 'posa' },
  });
  ['lontano', 'medio', 'vicino'].forEach((strato, i) => { for (const [id, coda] of [['fondamenta', ''], ['fondamentaFondo', '-fondo']]) ASPETTO.sfondo[i].fogli[id] = `segnaposto/sfondo-${strato}-ribalta-fondamenta${coda}.png`; });
  // Quattro lanterne lasciate dai muratori. Nella sala della Cariatide la luce viene dalle stesse lanterne, ma arriva fredda
  ASPETTO.ambienti.fondamenta = { buio: '#6a5c72', torcia: 'calda', senzaFiamma: true, evoca: 'calda', luci: [-130, 110, 570, 790].map(x => [x, 52, [108, 76, 42]]), grani: [0xd9cfae, 0xb09a86, 0x8a7a70], piani: {
    5:  { buio: '#62546c' },
    8:  { buio: '#584e6a' },
    9:  { buio: '#766a7e' },
    10: { buio: '#585a82', torcia: 'fredda', evoca: 'fredda', stanza: 'fondamentaFondo', luci: [-130, 110, 570, 790].map(x => [x, 60, [100, 70, 40]]) },
  } };
  // Qui ci va solo la gilda: John e Jane parlano dal tubo. La sagoma ha le braccia in alto
  ASPETTO.introduzioni.fondamenta = { voci: ['vera', 'selva', 'targa', 'lui', 'marina', 'lei', 'marina', 'vera', 'lui', 'lei'], sagoma: { prima: 7, mossa: 'regge', luce: 'fredda', scossa: 5 } };
  // Il Puntellatore e la Cariatide si presentano, una volta sola: qui la regola si dice per intero. "capo" è lui, e si vede in piena luce dalla battuta "prima"
  ASPETTO.ingressiFondamenta = {
    puntellatore: { segna: 'ingressoPuntellatore', voci: ['targa', 'capo', 'selva', 'capo'], sagoma: { prima: 1, mossa: 'regge', luce: 'calda', scossa: 4, vero: 'puntellatore' } },
    cariatide: { segna: 'ingressoCariatide', voci: ['marina', 'capo', 'capo', 'vera', 'capo', 'lui', 'lei', 'capo'], sagoma: { prima: 1, mossa: 'regge', luce: 'fredda', scossa: 7, vero: 'cariatide' } },
  };
  ASPETTO.borgo.segnate.push(...Object.values(ASPETTO.ingressiFondamenta).map(v => v.segna));
  ASPETTO.stati.nemici.regge = { icona: 'regge', colore: 0x8f8676 };
  Object.assign(ASPETTO.bestiario.alte, { puntellatore: 124, cariatide: 138 });
  // I sassi a chi tocca chi regge. cade: da quanto in alto, e in quanti millisecondi; colori: pieno, in luce, in ombra
  ASPETTO.soffitto = { quanti: 26, cade: 190, dura: 420, tra: 520, colori: [[0x8c8476, 0xb4ac98, 0x565048], [0x87584a, 0xa9755e, 0x4a2e30]], polvere: [0xb4ac98, 0x8c8476, 0x6a6258] };
}

if (typeof module !== 'undefined') module.exports = ASPETTO;
