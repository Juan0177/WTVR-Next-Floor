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
    puntiBase: 1,              // punti abilità massimi: questi, più puntiPerPersonaggio per ognuno nel party (3 in due, 4 in tre, 5 in quattro, 6 in cinque)
    scontoSuperati: 0.5,                      // parte di prezzo tolta ai livelli di gear superati: finita un'altra zona ce n'è già uno più forte
    regioniPerVillaggio: 2,                   // ogni quante regioni finite il villaggio cresce di un livello
    puntiPerPersonaggio: 1,
    partyMassimo: 4,           // John e Jane più i compagni scelti prima della run
    squadraGrande: { dopo: 'castello', massimo: 5 },   // finita quella regione si entra in tanti così, in ogni regione
    squadraPiena: { dopo: 'tribunale', massimo: 6 },   // e finita quest'altra in tanti così
    energiaBase: 10,           // John e Jane hanno un'energia in due, che resta tra un piano e l'altro e arriva al costo della loro ulti. Guadagno per ogni attacco base di John e Jane
    energiaSkill: 15,          // guadagno per ogni skill di John e Jane
    energiaColpoSubito: 5,     // guadagno per ogni colpo subito da John o da Jane
    energiaPropria: { base: 15, skill: 20, colpo: 5 },   // chi si unisce dopo ha una ulti sua e la carica da solo: attacco base, skill, colpo subito
    // Intesa: +1 ogni volta che uno sfrutta ciò che ha preparato l'altro (combo). Riparte da 0 a ogni scontro
    intesaMassima: 5,
    intesaDanno: 0.06,         // danno in più di John e Jane per ogni livello
    intesaUlti: 0.15,          // danno in più della ulti per ogni livello, al posto di intesaDanno. La ulti la azzera
    energiaCombo: 5,           // energia in più a ogni combo
    moltSbilanciato: 1.5,      // colpo di Jane su un nemico sbilanciato da John
    fuocoDanno: 10,            // danno a inizio turno di chi è in fiamme
    fuocoDurata: 2,            // in turni del nemico
    critProbabilita: 0.10,     // solo il party fa critici: il danno previsto dei nemici è esatto. La forgia lo alza
    critMoltiplicatore: 1.5,
    critCerto: 1,              // probabilità in più di un colpo che fa critico di sicuro: quella oltre il 100% diventa danno critico, per chi ha la Sovratempra o Super critico
    recuperoTraPiani: 0.25,    // parte della vita massima recuperata dopo ogni scontro
    ritornoCaduti: 0.25,       // vita con cui torna chi era caduto
    buffOfferti: 3,
    curaRiposo: 0.6,           // parte della vita massima recuperata scegliendo la cura al piano di riposo
    azioniInBarra: 6,
    caloreDanno: 0.12,         // danno in più di un nemico per ogni livello di calore
    caloreMassimo: 5,
    incandescente: 1.25,       // danni subiti da un nemico con il calore al massimo
    pesoRegione: 2,            // i buff della regione in cui si è escono con questo peso, gli altri con peso 1
    // Livelli, uno per personaggio: ogni livello dopo il primo aggiunge "crescita" ad attacco, vita, cure e scudi. Danni e cure fissi seguono la media della squadra.
    // Si sale in due modi. costi: medaglie per i livelli 2, 3, 4..., fino al "livelloMassimo" più alto tra le regioni aperte.
    // esperienza: quanta ne dà a tutta la squadra ogni nemico sconfitto nella torre, fino al "livelloMassimo" di quella regione; gli evocati non ne danno. soglie: quanta ne serve per i livelli 2, 3, 4...
    livelli: { crescita: 0.15, esperienza: { nemico: 1, capo: 8 }, soglie: [10, 14, 18, 22, 22, 22, 24, 24, 26, 32, 38, 44, 48, 54, 60, 64, 66, 70, 74, 82, 88, 94, 100, 108, 116, 124, 132, 140, 148, 156, 164, 172, 180, 190], costi: [4, 6, 8, 10, 14, 18, 22, 26, 30, 40, 50, 60, 70, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340, 360, 380, 400, 420, 440, 460, 480] },
    // Livelli delle skill: ogni livello dopo il primo aggiunge "crescita" ai loro danni, alle cure e alla Benedizione. Chi si difende subisce il danno che resta diviso per quella crescita.
    // costi: pergamene per i livelli 2, 3, 4... Una skill sale di un livello ogni "ogni" livelli del suo personaggio
    livelliSkill: { crescita: 0.04, ogni: 2, costi: [4, 10, 14, 18, 45, 60, 90, 110, 130, 155, 180, 205, 230, 255, 280, 305] },
    durataRound: 100,          // chi ha velocità 100 agisce una volta per round
    // Furia: con dei compagni nel party o con la gilda, perché cure e scudi non rendano immortali. Da "round" il danno dei nemici
    // cresce a ogni round (x2, x3...); passato il round "fine" cadono tutti
    furia: { round: 15, crescita: 1, fine: 20 },
    // Favore del pubblico, da -massimo a +massimo: solo nelle regioni con "pubblico". Sopra lo zero il party fa "danno" in più
    // per livello, sotto lo zero lo fanno i nemici ("nemici"). Il pubblico reagisce una volta, alla fine di ogni azione.
    // ripete: chi rifà la mossa del suo turno precedente, al massimo una volta per round.
    // danni di chi ha ancora del vetro addosso, tranne dai critici; esposto: danni dopo che si è rotto l'ultimo, fino al suo turno
    // rimbalzo: vita massima che perde chi usa una mossa che costa punti, o una ulti, contro chi ha del vetro. Non uccide mai
    corazza: { subiti: 0.5, esposto: 1.5, rimbalzo: 0.15 },
    // Scudi dei nemici ("cupola"): assorbono tutto, e se una sola mossa non li rompe tornano interi. Rotti, il nemico è esposto fino al suo turno, come senza vetro.
    // Se a non bastare è una mossa che costa punti, o una ulti, la luce torna indietro: tutto il party perde la parte di vita massima scritta in "riverbero" del nemico.
    // Una volta per mossa, con il più forte tra quelli colpiti, e senza mai uccidere
    // Chi ha "rinasce": se una mossa lo lascia vivo sotto questa parte di vita, si cura fino ad "a"
    rinascita: { sotto: 0.2, a: 0.4 },
    // Dove i piani hanno due metà ("regoleMete" in "regioni"). immuni: ogni nemico non sente un tipo di colpo, che a ogni round passa al prossimo di "giro"; fisico è di chi non ha un elemento.
    // link: ogni volta che un nemico perde "parte" della sua vita, tutti gli altri prendono questo attacco e questa difesa, al massimo "massimo" volte. La difesa così non supera "tetto". Vale anche tra chi ha "link", in ogni metà.
    // scotta: per ogni link dato, quanti turni di bruciatura (vedi debuff) prende chi ha attaccato, al massimo "scottaMassimo" in tutto
    immunita: { giro: ['fisico', 'fuoco', 'acqua', 'fulmine', 'natura'] },
    // guscio: dove la regione dice in quali metà ("gusciMete"), un nemico ignora questa parte di ogni danno, tranne quello delle reazioni. vita: in cambio, quanta vita e quanto scudo ha rispetto al solito. Non nei Sotterranei, dove si va con una squadra sola
    guscio: { ignora: 0.8, vita: 0.5 },
    link: { parte: 0.25, attacco: 0.05, difesa: 0.05, massimo: 10, tetto: 0.85, scotta: 1, scottaMassimo: 9 },
    // Chi viene preso da un boss passa tra i nemici finché non lo si batte. vita e attacco: parti di quelli di chi lo prende. torna: con quanta della sua vita rientra. restano: quanti devono restare liberi
    presi: { vita: 0.05, attacco: 0.6, torna: 0.5, restano: 2 },
    // Ogni ritardo che un nemico subisce gli dà un livello di tenacia, fino a "massimo", e a ogni suo turno ne perde uno: per ogni livello del prossimo ritardo vale solo la parte "resta"
    tenacia: { resta: 0.5, massimo: 3 },
    difesaAperta: 0.2,         // parte dei danni che arriva quando la difesa è già aperta (sbilanciati, maledetti): ombre e miniboss hanno altrettanta vita in più
    difesaAlta: 0.3,           // da qui in su Auto usa Spazzata anche contro un nemico solo, per togliergli la difesa
    // Braci: danni nel tempo. A inizio turno il nemico subisce "molt" x attacco del Fuochista per ognuna, poi una si spegne. Non fanno critico e non rompono il vetro:
    // la probabilità di critico del Fuochista le rafforza, quanto farebbero in media i suoi critici. Per ognuna chi le ha addosso fa meno danno: fiacca nei colpi normali, fiaccaTutti
    // in quelli contro tutto il party, fiaccaForti in quelli singoli da "colpoForte" x attacco in su. Con un tank in piedi i colpi forti restano interi
    braci: { massimo: 6, molt: 0.25, fiacca: 0.06, fiaccaTutti: 0.1, fiaccaForti: 0.14, colpoForte: 1.5 },
    // Parata: il colpo che l'Assassino prende al posto di un altro si gioca su una barra lunga 1. Il segno parte da un punto a caso, va fino in fondo,
    // torna indietro una volta sola e poi è troppo tardi. velocita: barre al secondo, da un minimo a un massimo; onda: di quanto accelera e rallenta
    // mentre va, ritmo: quante volte al secondo. centro: larghezza del verde, stretto apposta; bordo: di ognuna delle due zone gialle ai suoi lati, il resto è rosso;
    // lontano: distanza minima tra la partenza e il centro del verde; margine: spazio tra il giallo e i capi della barra; attesa: millisecondi prima che parta
    // rimanda: parte del colpo che torna a chi attacca, come danno puro; lastre: vetro che gli rompe; blocco: quella che prende lui. fallita: quella che prende lui, chi
    // proteggeva, e lui se proteggeva solo sé stesso. auto: con quale probabilità ci riesce Auto, più alta con ciò che allarga il verde e il giallo
    parata: { velocita: [0.7, 1.1], onda: 0.45, ritmo: [0.6, 1.1], centro: 0.035, bordo: 0.13, lontano: 0.3, margine: 0.02, attesa: 550,
              rimanda: 0.75, lastre: 1, blocco: 0.25, fallita: { lui: 0.5, protetto: 0.25, solo: 0.75 }, auto: { perfetta: 0.25, blocco: 0.65 } },
    // Leggi: solo contro chi le ha nel suo piano o le porta con sé. A ogni round ne entra in vigore una e si vede già la prossima. Chi fa una mossa vietata viene condannato:
    // perde "vita" della sua vita massima, senza mai cadere, ed "energia", e prende un reato, fino a "reati". Certi colpi nemici fanno più male a chi ne ha.
    // Dopo "serie" round di fila senza infrazioni la squadra è assolta: il prossimo attacco di ognuno fa "assolto" di danno in più. Chi non ha neanche una mossa permessa può sempre usare il suo attacco base.
    // elenco: che cosa vieta ognuna. costo: le mosse che costano punti. base: gli attacchi base. alleati: quello che non colpisce un nemico. ulti: tutte le ulti.
    // tetto: davanti a chi ne fa la sua regola, quante condanne per round tolgono vita. parteReato, nei colpi: parte della vita massima per ogni reato
    // turni: ciò che sposta i turni. stesso: colpire chi è già stato colpito dalla mossa prima, se i nemici sono almeno due
    leggi: { condanna: { vita: 0.4, energia: 15 }, tetto: 1, reati: 3, serie: 3, assolto: 1,
             elenco: { silenzio: { ulti: true }, puntualita: { turni: true }, parita: { stesso: true }, omerta: { alleati: true }, ozio: { base: true }, austerita: { costo: true } } },
    // Cerone: danni nel tempo sul party. A inizio turno chi lo porta perde "parte" della vita massima per ogni strato, poi uno si stacca. Lo scudo di Grazia lo assorbe.
    // cura: strati tolti da Cura; la ulti di Clara li toglie tutti
    cerone: { massimo: 5, parte: 0.05, cura: 2 },
    // Debuff del Pozzo, contati nei turni di chi li ha: qualsiasi cura li toglie. lento: quanto si allunga l'attesa tra un turno e l'altro.
    // scotta: chi attacca perde "parte" del danno che ha fatto, al massimo "massimo" della sua vita, e non cade mai così
    debuff: { lento: 0.3, scotta: { parte: 0.01, massimo: 0.15 } },
    // Morale: quando uno del party cade, gli altri fanno "danno" in meno con i loro colpi per "turni" dei loro turni. Se ne cade un altro i turni si sommano, mai oltre "massimo".
    // Torna su per tutti appena qualcuno viene rialzato. Restano interi braci, fuoco e i danni puri
    // nonMorto: per ogni non morto in piedi quando qualcuno cade, il morale resta basso per questa parte di tempo in più. L'ultimo pezzo di turno toglie danni solo in proporzione: con 0,45 di turno, 0,45 volte "danno"
    morale: { danno: 0.3, turni: 3, massimo: 3, nonMorto: 0.15 },
    // Chi non va mai messo nella stessa squadra. Se succede lo stesso, finché dura lo scontro la squadra non guadagna punti abilità e ognuno ha addosso tanti strati di demoralizzazione: ognuno toglie "danno" di morale a quello che resta
    rivali: { tra: ['chierica', 'prefica'], strati: 6 },
    // Chi è in posa contrattacca la prima mossa che gli fa danno, con "molt" x attacco (o con "contro" del nemico). Chi l'ha usata si difende con la barra della parata:
    // sul verde niente, sul giallo "blocco" del colpo, che non fa mai cadere, sul rosso tutto. Al nemico non torna niente.
    // barra: ciò che cambia rispetto a quella con cui para l'Assassino: il segno va in media alla stessa velocità, ma accelera e frena molto di più e più spesso, e il giallo è più stretto
    contrattacco: { molt: 2, blocco: 0.25, barra: { onda: 0.7, ritmo: [0.8, 1.3], bordo: 0.08, auto: { perfetta: 0.15, blocco: 0.5 } } },
    // Bivio: solo nelle regioni con "bravura". Ogni nemico con "lati" ha due mosse, una a sinistra e una a destra, e a ogni round la squadra ne sceglie una per tutti. Il lato scartato fa "cresce" in più
    // ogni volta che lo si lascia lì, fino a "massimo" volte, e torna a zero dopo che è stato scelto. Le mosse con "mano" si fermano con la barra del contrattacco, anche senza l'Assassino; con lui in piedi la barra è la sua e ferma anche i colpi su tutti
    bivio: { cresce: 0.25, massimo: 4 },
    // Quello che la squadra ha dimenticato aspetta al boss. vita e attacco: del compagno, in parti di quelli del boss. buff: danni in più per ogni buff lasciato
    ricordi: { vita: 0.1, attacco: 0.5, buff: 0.05 },
    // Carte coperte: chi ha "carte" gira e mescola le mosse di chi è di turno, e nasconde la vita del party. auto: quante volte Auto segue con gli occhi la carta giusta
    carteCoperte: { auto: 0.75 },
    // ovazione: al massimo il party riceve punti ed energia, poi il favore torna a "resta"
    favore: { massimo: 3, danno: 0.06, nemici: 0.08, combo: 1, uccisione: 1, ulti: 2, ultiPropria: 1, ripete: -1, acclama: -1, caduta: -2,
              ovazione: { punti: 1, energia: 20, resta: 1 } },
  },

  // Il danno di ogni colpo è: attacco x molt.
  // ruolo 'protagonista': sempre nel party; Intesa, combo e Fuoco incrociato sono solo loro. ruolo 'healer', 'tank', 'spalla', 'dot' e 'parata': uno alla volta per ruolo,
  // e in tutto quanti ne lasciano partyMassimo e squadraGrande. La spalla attacca fuori turno accanto al tank, il dot fa danni nel tempo,
  // chi ha 'parata' prende i colpi degli altri e prova a pararli
  // L'id chierica è la Sacerdotessa: resta com'era perché è scritto nei salvataggi.
  // Come stanno in fila, da davanti a dietro: conta per i colpi che attraversano. A pari ruolo vale l'ordine della squadra
  fila: ['tank', 'assalto', 'capitano', 'protagonista', 'spalla', 'parata', 'dot', 'healer'],
  // arrivo: il nemico da battere perché si unisca. scena: chi dice ogni battuta di TESTI.scene
  personaggi: {
    lui: { ruolo: 'protagonista', vita: 120, attacco: 20, velocita: 100, colore: '#b9482f',
           skill: ['fendente', 'affondo', 'spazzata'], passiva: 'guardia' },
    lei: { ruolo: 'protagonista', vita: 80,  attacco: 16, velocita: 120, colore: '#99640c',
           skill: ['freccia', 'marchio', 'frecciaGelida'], passiva: 'copertura' },
    chierica: { ruolo: 'healer', vita: 75, attacco: 10, velocita: 105, colore: '#3d7a72',
                skill: ['luce', 'cura', 'benedizione'], passiva: 'grazia',
                arrivo: 're', scena: ['chierica', 'lui', 'chierica', 'lei', 'chierica', 'lui', 'chierica'] },
    pietra:   { ruolo: 'tank', vita: 130, attacco: 8, velocita: 85, colore: '#6a7280',
                skill: ['pugno', 'provocazione', 'granito'], passiva: 'spigoli',
                arrivo: 'colosso', scena: ['pietra', 'lei', 'pietra', 'lui', 'pietra', 'chierica', 'pietra'] },
    gladiatrice: { ruolo: 'spalla', vita: 112, attacco: 18, velocita: 110, colore: '#7a4f9a',
                skill: ['doppiaLama', 'unoDue', 'agguato'], passiva: 'fuoriTurno',
                arrivo: 'campionessa', scena: ['gladiatrice', 'lui', 'gladiatrice', 'lei', 'gladiatrice', 'pietra', 'gladiatrice'] },
    fuochista: { ruolo: 'dot', vita: 100, attacco: 16, velocita: 95, colore: '#b5651d',
                skill: ['palata', 'spargiBraci', 'fiammata'], passiva: 'soffiaFuoco',
                arrivo: 'colosso', scena: ['fuochista', 'lei', 'fuochista', 'lui', 'fuochista', 'pietra', 'fuochista'] },
    // Il suo boss è nella regione dopo il Castello: finché quella regione non c'è, non si unisce nessuno
    assassino: { ruolo: 'parata', vita: 70, attacco: 24, velocita: 115, colore: '#34507f',
                skill: ['stiletto', 'parata', 'colpoDiGrazia'], passiva: 'sangueFreddo',
                arrivo: 'astronoma', scena: ['assassino', 'lui', 'assassino', 'lei', 'assassino', 'lui', 'assassino'] },
    // dopoStampede: arriva solo quando si è vinta almeno una Stampede. "arrivo" dice comunque quale ombra lascia le sue lacrime
    prefica: { ruolo: 'healer', vita: 80, attacco: 13, velocita: 107, colore: '#6d2f52',
                skill: ['rintocco', 'veglia', 'fossa'], passiva: 'cordoglio', dopoStampede: true,
                arrivo: 'giardiniera', scena: ['prefica', 'lei', 'prefica', 'lui', 'prefica', 'chierica', 'prefica'] },
  },

  // skill: la prima è l'attacco base. bersaglio: 'nemico' o 'alleato' (se ne sceglie uno) oppure 'tutti'. soloSe: solo su chi la usa
  skill: {
    fendente:  { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    affondo:   { costo: 1, bersaglio: 'nemico', molt: 1.7, moltMarchiato: 2, consumaMarchio: true },
    spazzata:  { costo: 1, bersaglio: 'tutti', molt: 1.0, sbilancia: true, leggera: true },

    freccia:       { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    marchio:       { costo: 1, bersaglio: 'nemico', molt: 0.5, marchia: true, leggera: true },   // leggera: prepara i colpi degli altri, e lo scudo che non rompe non rimanda la luce
    frecciaGelida: { costo: 1, bersaglio: 'nemico', molt: 1.25, ritardo: 40, raffredda: 2, leggera: true },   // raffredda: livelli di calore tolti. ritardo: 100 = un round intero

    luce:        { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.6, cura: 3 },              // cura chi ha meno vita in proporzione
    cura:        { costo: 1, bersaglio: 'alleato', cura: 18, soglia: 0.3, curaGrave: 28 },          // curaGrave: a chi è sotto la soglia di vita
    benedizione: { costo: 1, bersaglio: 'alleato', altrui: true, benedice: 0.5 },                 // altrui: non su di sé

    pugno:        { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.8 },
    provocazione: { costo: 1, bersaglio: 'alleato', soloSe: true, provoca: true, riduce: 0.5 },     // fino al suo prossimo turno i colpi a bersaglio singolo vanno su di lui, e ogni colpo gli fa questa parte di danno in meno
    granito:      { costo: 1, bersaglio: 'alleato', soloSe: true, para: 0.7, colpi: 3 },            // para: parte del colpo che non subisce e che torna a chi attacca

    doppiaLama:   { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.9 },
    unoDue:       { costo: 1, bersaglio: 'nemico', molt: 1.4, insieme: 1, insiemeSenza: 0.5 },      // insieme: subito dopo colpisce anche il tank, con questa parte del suo attacco base; senza tank lo fa John, con insiemeSenza
    agguato:      { costo: 1, bersaglio: 'alleato', soloSe: true, apposta: 2, smorza: 0.5 },        // apposta: i suoi prossimi attacchi fuori turno hanno critCerto di probabilità di critico in più. smorza: parte tolta al colpo a cui risponde, per tutti quelli che lo prendono

    palata:       { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.4, braci: 1 },              // braci: quante ne accende su ogni bersaglio
    spargiBraci:  { costo: 1, bersaglio: 'tutti', braci: 2 },                                       // non colpisce: il vetro non rimanda schegge
    fiammata:     { costo: 1, bersaglio: 'nemico', molt: 0.4, soffia: 1.5 },                        // soffia: le braci bruciano subito, con il danno moltiplicato così, e non si spengono

    stiletto:     { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
    parata:       { costo: 1, bersaglio: 'alleato', copre: true },                                  // copre: il prossimo colpo su chi si sceglie, anche sé stesso, tocca a lui pararlo. Uno alla volta
    colpoDiGrazia: { costo: 1, bersaglio: 'nemico', molt: 1.6, affila: 0.6 },                       // affila: danno in più per ogni Filo. Li consuma tutti

    rintocco:     { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.7, cura: 4, ritardo: 10 },  // come Luce: cura chi ha meno vita in proporzione
    veglia:       { costo: 1, bersaglio: 'party', curaTutti: 10, parteArma: 0.5, strati: 2 },       // curaTutti: a ognuno. parteArma: quanto conta il "curaPiu" del gear. strati: di cerone tolti a ognuno
    fossa:        { costo: 2, bersaglio: 'tutti', raduna: 2, pausa: true, ritardo: 20, maledice: 2 },   // raduna e pausa: come il Raduno di Juan. raduna: un numero diverso per ognuno che lo sa fare. maledice: per quanti turni
  },

  // Guardia e Copertura scattano da sole una volta, poi si ricaricano all'inizio del turno di chi le possiede.
  // Grazia vale sempre: le cure della Sacerdotessa oltre la vita massima diventano scudo, che dura fino a fine scontro
  passive: {
    guardia:   {},
    copertura: { molt: 0.6 },
    grazia:    { massimo: 12 },
    spigoli:   { percento: 15 },   // parte di ogni colpo subito che torna a chi attacca, quando Granito non c'è
    fuoriTurno: { molt: 1.2, colpi: 2 },   // risponde a chi colpisce il tank, o John se il tank non c'è o è a terra. Si ricarica al suo turno
    soffiaFuoco: { braci: 1 },     // a ogni combo di John e Jane, sul nemico colpito
    sangueFreddo: { massimo: 3, perfetta: 2, blocco: 1 },   // Filo che guadagna con una parata perfetta e con un blocco. Resta fino a fine scontro
    // pallore: a ogni cura che riceve da lei, chi viene curato perde questa parte di vita massima, e ne guadagna altrettanta di attacco e di difesa, cioè danni che non subisce. Si somma, e dura fino a fine scontro
    cordoglio: { benedice: 0.25, fiacca: 0.15, pallore: 0.02 },   // benedice: quando lei maledice dei nemici tutta la squadra è benedetta, con questo danno in più. fiacca: quanto fanno in meno i nemici maledetti finché lei è in piedi
  },

  // Sinergie: valgono solo con tutti e due nella squadra, e finché sono in piedi tutti e due.
  // braci: quante ne prende chi colpisce il tank. fiaccaTutti: al posto di quello di "braci" in generali
  // blocco: parte di un colpo contro tutti che arriva agli altri quando l'Assassino lo blocca. Con una parata perfetta non arriva niente
  sinergie: {
    pietraRovente: { tra: ['pietra', 'fuochista'], braci: 1, fiaccaTutti: 0.12 },
    dietroRoccia:  { tra: ['pietra', 'assassino'], blocco: 0.25 },
  },

  // Combinazioni: quello che i kit di base fanno già insieme, da dire a chi forma la squadra. Qui c'è solo chi serve: i numeri sono quelli delle loro mosse e passive, vedi valoriCombinazione
  combinazioni: {
    marchioAffondo:   { tra: ['lui', 'lei'] },
    spallaASpalla:    { tra: ['lui', 'lei'] },
    rocciaLame:       { tra: ['pietra', 'gladiatrice'] },
    soffiareSulFuoco: { tra: ['lui', 'lei', 'fuochista'] },
    micciaTuono:      { tra: ['vera', 'tullio'] },
    acquaRadici:      { tra: ['marina', 'selva'] },
  },

  // Si lanciano in qualsiasi momento, anche tra i turni nemici, e non consumano il turno.
  // Quelle senza "di" sono di John e Jane insieme e il danno usa la somma dei loro attacchi: se ne porta una sola, scelta prima della run.
  // La prima c'è sempre, le altre si aprono con un nodo. combinata: colpisce, con il danno in più dell'Intesa, che poi si azzera.
  // difesa: i prossimi attacchi nemici valgono "parte" del danno per tutta la squadra, e a ognuno i due rispondono con "risposta" del loro attacco; finché dura la loro energia non sale. subito: tocca a loro
  // colpi: tanti colpi a turno su tutti i nemici, cominciando da chi ha più vita. perPunto: molt in più per ogni punto abilità della squadra, che poi li perde tutti.
  // promette: quante volte, in questo scontro, chi del party sta per cadere resta in piedi con la parte "salva" della sua vita. curaCoppia: vita che recuperano subito i due
  // di: la ulti è solo di quel personaggio, che la paga con la sua energia. La prima di ognuno c'è da subito, le altre da quando si finisce la regione "dopo" (senza, appena arriva lui): prima della run se ne sceglie una.
  // scudoParte: scudo a ognuno, in parti della sua vita massima. benediceTutti: come Benedizione, ma su tutta la squadra. punti: punti abilità che dà. granitoTutti: colpi di Granito a ognuno.
  // stordisce: parte di un turno che i nemici perdono, meno quello che resistono ai ritardi. esegue: molt in più su chi ha meno vita di "sotto". vigila: a tanti attacchi nemici risponde lei, chiunque colpiscano, con Agguato.
  // con: la ulti è di due compagni insieme, "di" e "con". Non si sceglie: comprata nella sala d'armi ("bottega"), quando sono in campo tutti e due si può lanciare appena hanno l'energia che serve.
  // dopo: la regione da finire perché quella di un compagno si apra, o perché quella condivisa (di John e Jane, o di due compagni) sia in vendita. prezzo: solo se non è quello della sua regione in "bottega"
  // Ognuno deve avere, e paga, il costo della sua; con "quota" solo quella parte. Colpiscono tutti e due, prima "di" e poi "con", ognuno con il suo attacco; con "colpi" si danno il cambio.
  // perBrace: molt in più per ogni brace accesa in campo, che poi si spengono tutte. cova: per tanti suoi turni nessuna brace si spegne da sola. certo: ha critCerto di probabilità di critico in più. filoPieno: il Filo va al massimo
  ulti: {
    fuocoIncrociato: { energia: 90, bersaglio: 'nemico', combinata: true, molt: 3.2,
                       soloMarchiati: true, consumaMarchio: true },
    tempesta: { dopo: 'cripta', energia: 110, bersaglio: 'tutti', combinata: true, molt: 1.9, marchia: true },
    schiena:  { dopo: 'fucina', energia: 120, bersaglio: 'party', difesa: 3, parte: 0.5, risposta: 0.4 },
    adesso:   { dopo: 'arena', energia: 70, bersaglio: 'coppia', subito: true },
    alba:  { di: 'chierica', energia: 150, bersaglio: 'party', curaParte: 0.2, rialza: 0.4, benediceCoppia: true },   // curaParte: della vita massima di ognuno. rialza: quella con cui torna in piedi chi è caduto, una volta sola a testa per scontro
    frana: { di: 'pietra', energia: 120, bersaglio: 'tutti', molt: 2.5, sbilancia: true, provoca: true },
    toccaAMe: { di: 'gladiatrice', energia: 90, bersaglio: 'se', raffica: 4, moltRaffica: 1 },   // raffica: per tante mosse degli altri che colpiscono, colpisce anche lei
    divampa: { di: 'fuochista', energia: 110, bersaglio: 'tutti', molt: 0.5, braci: 3, soffia: 1 },   // le braci nuove bruciano subito insieme alle altre
    // Il conto si carica solo con la vita persa dalla squadra: 1 di energia per ogni 1% della vita massima di chi viene ferito. Lanciandolo la consuma tutta, e ogni
    // punto è "conto" danni puri a tutti i nemici: servono almeno "minimo" danni, e non passa "tetto". I nodi con "conto" ne danno di più, quello con "senzaTetto" lo toglie
    ilConto: { di: 'assassino', bersaglio: 'tutti', conto: 10, minimo: 1000, tetto: 3000 },
    bottaERisposta: { dopo: 'castello', energia: 100, bersaglio: 'tutti', combinata: true, molt: 0.6, colpi: 6 },
    tuttoONiente:   { dopo: 'osservatorio', energia: 80, bersaglio: 'nemico', combinata: true, molt: 1.6, perPunto: 0.6 },
    // Va alla guida, cioè al protagonista scelto da chi gioca. suoTurno: si lancia solo quando tocca a lei. unisce: per quanti dei suoi turni. attira: quanti colpi a bersaglio singolo tira su di sé. somma: la parte delle statistiche dell'altro che si aggiunge, insieme alle sue mosse; lui intanto sta in panchina. carica: per quanto si moltiplica l'energia guadagnata, chi non ce l'ha la prende intera.
    // ferite: energia in più per John e Jane, moltiplicata per la parte di vita che manca adesso a loro due, come la Tempra votiva. pieno: danno per tanto se l'Intesa è al massimo e il bersaglio è marchiato.
    // poi: la ulti che prende il suo posto appena lanciata, finché non si usa anche quella: è pronta dal turno dopo della guida e non costa energia, che intanto si carica per la prossima.
    // torna: quella che torna dopo. Non si sceglie prima della run. Con pieno deve restare il colpo più forte del gioco, e senza no: lo controlla prove/promessa.js
    promessa:       { dopo: 'teatro', prezzo: 3000, energia: 150, bersaglio: 'guida', suoTurno: true, carica: 0.85, unisce: 3, attira: 5, somma: 0.5, ferite: 1, poi: 'mantenuta' },
    mantenuta:      { energia: 0, bersaglio: 'nemico', suoTurno: true, combinata: true, molt: 4.5, pieno: 2, certo: true, torna: 'promessa' },
    vespro:       { di: 'chierica', dopo: 'fucina', energia: 110, bersaglio: 'party', scudoParte: 0.25 },
    litania:      { di: 'chierica', dopo: 'castello', energia: 90, bersaglio: 'party', benediceTutti: true, punti: 2 },
    pelleDiPietra: { di: 'pietra', dopo: 'arena', energia: 80, bersaglio: 'party', granitoTutti: 1 },
    scossa:       { di: 'pietra', dopo: 'osservatorio', energia: 100, bersaglio: 'tutti', molt: 2.4, stordisce: 1 },
    polliceVerso: { di: 'gladiatrice', dopo: 'castello', energia: 100, bersaglio: 'nemico', molt: 2.4, esegue: { sotto: 0.5, molt: 2 } },
    nessunoPassa: { di: 'gladiatrice', dopo: 'teatro', energia: 130, bersaglio: 'se', vigila: 3 },
    catasta:      { di: 'fuochista', dopo: 'arena', energia: 80, bersaglio: 'nemico', molt: 1, perBrace: 0.6 },
    terraBruciata: { di: 'fuochista', dopo: 'osservatorio', energia: 130, bersaglio: 'tutti', braci: 99, cova: 2 },
    lamaNelBuio:  { di: 'assassino', dopo: 'teatro', energia: 100, bersaglio: 'nemico', molt: 3, certo: true },
    manoLesta:    { di: 'assassino', dopo: 'tribunale', energia: 60, bersaglio: 'se', filoPieno: true, subito: true },
    santuario:    { di: 'chierica', con: 'pietra', dopo: 'arena', bersaglio: 'party', curaParte: 0.3, rialza: 0.5, granitoTutti: 1 },
    fuocoSacro:   { di: 'fuochista', con: 'chierica', dopo: 'arena', bersaglio: 'tutti', molt: 1.8, braci: 4, risana: 0.2 },
    testuggine:   { di: 'pietra', con: 'gladiatrice', dopo: 'castello', bersaglio: 'tutti', molt: 1.8, sbilancia: true, provoca: true, vigila: 3 },
    fumoECenere:  { di: 'fuochista', con: 'assassino', dopo: 'osservatorio', bersaglio: 'tutti', braci: 5, stordisce: 0.6, filoPieno: true, punti: 1 },
    danzaDiLame:  { di: 'gladiatrice', con: 'assassino', dopo: 'teatro', bersaglio: 'tutti', molt: 1, colpi: 10, certo: true },
    // La Prefica. sempre: rialza anche chi è già stato rialzato. nonMorto: la parte di vita massima che perde ogni volta chi si rialza così, fino a fine scontro; un non morto non accetta benedizioni, di nessuno.
    // maledice: per quanti turni, e la squadra è benedetta come con ogni sua maledizione.
    // sangue: per tanti suoi turni ogni colpo della squadra lascia sul nemico una maledizione in più: "parte" del danno del colpo, puro, diviso in "dura" turni del nemico. Ogni colpo ne lascia una nuova e si sommano. Finisce se lei cade
    requiem:      { di: 'prefica', energia: 140, bersaglio: 'party', curaParte: 0.25, rialza: 0.5, sempre: true, nonMorto: 0.2, maledice: 2 },
    bloodCurse:   { di: 'prefica', dopo: 'giardino', energia: 90, bersaglio: 'party', sangue: { turni: 3, parte: 0.4, dura: 4 } },
    ultimoSaluto: { di: 'prefica', con: 'assassino', quota: 0.5, dopo: 'giardino', bersaglio: 'tutti', molt: 2, certo: true, stordisce: 0.5, risana: 0.15, filoPieno: true, maledice: 2 },
    // sola: di John o di Jane quando è in squadra senza l'altro. Si aprono tutte insieme vincendo la prima Stampede, se ne porta una e la carica da solo, come i compagni. Con tutti e due in squadra non ci sono.
    // I nodi, i buff e l'energia che valgono per la ulti di John e Jane insieme valgono anche per queste, tranne l'Intesa, che da soli non c'è.
    // ferito: molt in più per la vita che gli manca, tutto questo quando è quasi a terra. suMarchiati: danno per tanto su un marchiato, e consuma un marchio. attira: quanti colpi a bersaglio singolo tira su di sé.
    // prosegue: quante altre volte colpisce, una per ogni nemico che abbatte o a cui finisce una barra di vita: ogni volta tocca al più debole. forte: il suo prossimo attacco è un critico di certo e fa tanto danno in più
    fiancoVuoto:   { di: 'lui', sola: true, energia: 100, bersaglio: 'tutti', molt: 2.4, marchia: true },
    ancoraInPiedi: { di: 'lui', sola: true, energia: 90, bersaglio: 'nemico', molt: 3, ferito: 4 },
    chiResta:      { di: 'lui', sola: true, energia: 70, bersaglio: 'party', scudoParte: 0.6, attira: 3 },
    frecciaPerDue: { di: 'lei', sola: true, energia: 100, bersaglio: 'nemico', molt: 3, suMarchiati: 2 },
    unaDopoLaltra: { di: 'lei', sola: true, energia: 90, bersaglio: 'nemico', molt: 4.5, prosegue: 4 },
    fiatoSospeso:  { di: 'lei', sola: true, energia: 70, bersaglio: 'se', subito: true, forte: 1, punti: 2 },
  },

  // schema: azioni ripetute in ordine, una per turno. estrae: invece ogni volta ne esce una a caso, più spesso quelle scritte più volte; si vede appena ha deciso
  // scalda: calore guadagnato dopo ogni azione.
  // mira: 'caso', l'id di un personaggio, 'healer' (a caso se nel party non c'è) 'ferito' (chi ha meno vita in proporzione) oppure 'reo' (chi ha più reati, e a parità il più ferito). 'nascosta': a caso, e chi è si scopre solo quando colpisce, a meno che qualcuno lo provochi.
  // difesa: parte di ogni danno che non passa, tranne da quello puro. Chi è sbilanciato non ne ha, chi è maledetto ne ha meno (pattoSangue) e può finire sotto zero, cioè subire di più
  // resiste: quanto toglie a un effetto, da 0 a 1; sotto zero lo subisce di più. fuoco: fiamme, braci e i colpi di Fuoco della gilda; acqua, fulmine e natura: i colpi di quell'elemento. ritardo: di quanto le mosse allontanano il suo turno, vedi "tenacia" in generali
  // lastre: il vetro che ha addosso. Finché ne resta subisce meno danni, e solo un critico ne rompe una
  // cupola: lo scudo che ha addosso, da rompere con una mossa sola. riverbero: parte della vita massima che la luce toglie a tutto il party se una mossa forte non lo rompe. conScudo: la parte di "vita" che ha, in cambio dello scudo; intera quando torna sul trono del boss, dove scudo e regola non ci sono. rinasce: si cura se resta con poca vita, 'una' una volta sola per ogni barra di vita. link: con chi gli sta accanto si rinforzano a vicenda
  // barre: quante barre di vita ha; il danno che avanza da una non passa alla prossima. trono: finita una barra si siede e lascia combattere "chi", con quella parte della sua vita. Dalla seconda barra vale fase2, se non ha una soglia
  // indole: 'oscuro' o 'sacro', senza è neutro. Chi è oscuro è immune a Blood Curse, sacri e neutri la prendono per intero
  // regola: quello che un boss chiede alla squadra, e in piccolo il suo guardiano. Chi la rispetta ha un premio, chi la ignora paga sempre di più fino a un tetto, e il primo errore da solo non fa cadere.
  //   id: quale regola è, come nei testi. premio, per chi la rispetta: "parte" della vita di una barra che perde lui, "esposto" i turni in cui subisce di più, "cura" la vita che riprende la squadra
  //   pena: vita massima tolta in più da ogni suo colpo per ogni errore, "parte" a uno solo e "tutti" quando colpisce tutti, fino a "massimo" errori. errore: quanto costa il primo ("da"), quanto in più ogni altro ("passo"), dove si ferma ("tetto")
  //   peso e uguali: parte della vita massima di chi viene colpito che si somma al suo attacco, o che ne prende il posto. pieno: l'attacco che vale al posto loro dove i colpi seguono già la vita della squadra, nelle zone già finite, o la forza di un'ondata, nei Sotterranei
  //   corte: finché ha aiutanti accanto è coperto (riduzioneConEvocati) e colpisce con la pena; caduto l'ultimo c'è il premio
  //   calore: da "da" livelli in su colpisce con la pena; raffreddarlo lì dà il premio. scorza: quanto passa dei colpi finché non è incrinato
  //   pubblico: ogni mossa ripetuta annoia, ogni livello contrario è un errore, l'Ovazione è il premio. passa: quanto passa dei colpi con il favore da -3 a +3
  //   vetro: un colpo forte sul vetro è un errore; il vetro caduto senza errori è il premio. luce: lo stesso per lo scudo che regge e per quello rotto
  //   posa: dura fino al suo prossimo turno. Risponde al primo colpo, "lieve" se è un attacco base, e a ogni colpo forte, che è un errore e trucca tutti di "trucca" strati; finita senza errori c'è il premio
  //   leggi: l'assoluzione è il premio, e cancella i reati. toga, per chi ce l'ha: quanto può perdere al massimo con un colpo finché la squadra non è assolta. condanna: la vita massima che toglie una mossa vietata davanti a lui, al posto di quella in "leggi"
  //   presi: ogni turno di chi è preso toglie a tutti "linfa" per ogni turno passato, fino a "massimo". Ripreso entro "entro" turni suoi c'è il premio, al massimo "volte" per scontro. apre: gli cade anche lo scudo. vita: quella di chi è preso, al posto di quella in "presi"
  //   debiti: quanto fa più male per ogni debito, quanta vita toglie ognuno a ogni suo turno ("interessi"), quanto colpisce più piano se non ce ne sono ("calma"). auto: come nella moneta. Vale solo nella torre, dove c'è la moneta, e per chi sta al suo piano: un guardiano richiamato dal boss non riscuote. "danno" è uguale nelle due metà, perché chi paga può giocare l'una o l'altra
  //   registro: chi ha il nome scritto, al suo turno, deve usare una mossa che costa punti, oppure la ulti: è il premio, uno per ogni nome. Con l'attacco base è un errore, e i colpi portano la pena fino a fine scontro
  //   lati: "pretende" è dopo quante volte di fila un lato lasciato indietro arriva da solo, e su tutti (tracima). Ogni lato ripreso di fila vale un premio in più, fino a "massimo"
  nemici: {
    scheletro: { indole: 'oscuro', vita: 60, attacco: 13, velocita: 90, mira: 'caso', colore: '#77786c',
                 schema: ['attacco'] },
    arciere:   { indole: 'oscuro', vita: 42, attacco: 12, velocita: 110, mira: 'lei', colore: '#4f7a5b',
                 schema: ['tiro'] },
    bruto:     { indole: 'oscuro', vita: 82, attacco: 18, velocita: 75, difesa: 0.25, mira: 'caso', colore: '#7a4a70',
                 schema: ['carica', 'colpoCaricato'] },
    spettro:   { indole: 'oscuro', vita: 48, attacco: 10, velocita: 105, ruolo: 'controllo', mira: 'caso', colore: '#2f7f86',
                 schema: ['furto'] },
    negromante: { indole: 'oscuro', vita: 55, attacco: 10, velocita: 80, resiste: { fuoco: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#6b4fa3',
                 schema: ['cura', 'attacco'] },
    portabara: { indole: 'oscuro', vita: 84, attacco: 11, velocita: 78, difesa: 0.4, ruolo: 'tank', mira: 'caso', colore: '#5a4a3a',
                 schema: ['provoca', 'attacco'] },
    guardiano: { indole: 'oscuro', vita: 312, attacco: 34, velocita: 85, difesa: 0.35, mira: 'caso', colore: '#3f629c',
                 schema: ['mazzata', 'mazzata', 'evoca'], capo: true,
                 regola: { id: 'corte', premio: { esposto: 1 }, pena: { parte: 0.1, tutti: 0.05, massimo: 2 } }, riduzioneConEvocati: 0.5 },
    // fase2: sotto la soglia di vita cambia schema e velocità
    re:        { indole: 'oscuro', vita: 540, attacco: 34, velocita: 90, difesa: 0.4, mira: 'caso', colore: '#8c2f4b',
                 schema: ['evocaDue', 'mazzata', 'mazzata'], capo: true,
                 regola: { id: 'corte', premio: { esposto: 1 }, pena: { parte: 0.3, tutti: 0.15, massimo: 3 } }, riduzioneConEvocati: 0.25,
                 fase2: { soglia: 0.5, velocita: 100, schema: ['evocaNegromante', 'carica', 'colpoCaricato', 'mazzata'] } },

    automa:    { vita: 59, attacco: 20, velocita: 90, difesa: 0.4, resiste: { fuoco: 0.5 }, mira: 'caso', colore: '#6f6257', scalda: 1,
                 schema: ['attacco'] },
    scintilla: { vita: 63, attacco: 14, velocita: 120, resiste: { fuoco: 0.75 }, mira: 'healer', colore: '#a8480f', scalda: 1,
                 schema: ['attacco'] },
    mantice:   { vita: 65, attacco: 18, velocita: 85, difesa: 0.25, resiste: { fuoco: 0.5 }, mira: 'caso', colore: '#7d5a3a', scalda: 0,
                 schema: ['soffio', 'attacco'] },
    martello:  { vita: 79, attacco: 27, velocita: 75, difesa: 0.5, resiste: { fuoco: 0.5 }, mira: 'caso', colore: '#5a5f78', scalda: 1,
                 schema: ['carica', 'colpoCaricato'] },
    fornace:   { vita: 71, attacco: 23, velocita: 80, difesa: 0.5, resiste: { fuoco: 0.75 }, mira: 'caso', colore: '#8c3a26', scalda: 1,
                 schema: ['attacco', 'attizza', 'vampata'] },
    oliatrice: { vita: 60, attacco: 14, velocita: 95, resiste: { fuoco: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#7a7a3a', scalda: 0,
                 schema: ['oliata', 'attacco'] },
    incudine:  { vita: 74, attacco: 18, velocita: 78, difesa: 0.6, resiste: { fuoco: 0.75 }, ruolo: 'tank', mira: 'caso', colore: '#4a4a55', scalda: 1,
                 schema: ['provoca', 'attacco'] },
    // scoppia: se cade prima di esplodere da sola, i suoi perdono questa parte della loro vita
    polveriera: { vita: 58, attacco: 20, velocita: 72, resiste: { fuoco: -0.5 }, mira: 'caso', colore: '#6a3a2a', scalda: 0, scoppia: 0.35,
                 schema: ['miccia', 'scoppio'] },
    capomastro: { vita: 1500, attacco: 81, velocita: 90, difesa: 0.35, resiste: { fuoco: 0.4 }, mira: 'caso', colore: '#80560f', scalda: 1,
                 schema: ['mazzata', 'attizza', 'vampata'], capo: true,
                 regola: { id: 'calore', da: 2, premio: { parte: 0.02 }, pena: { parte: 0.05, tutti: 0.05, massimo: 2 } } },
    colosso:   { vita: 2800, attacco: 60, velocita: 90, difesa: 0.5, resiste: { fuoco: 0.6 }, mira: 'caso', colore: '#7a3030', scalda: 1,
                 schema: ['mazzata', 'attizza', 'evocaAutoma', 'vampata'], capo: true,
                 regola: { id: 'calore', da: 2, premio: { parte: 0.1, esposto: 1 }, scorza: 0.8, peso: 0.4, pieno: 99, pena: { parte: 0.1, tutti: 0.05, massimo: 3 } },
                 fase2: { soglia: 0.5, velocita: 100, schema: ['attizza', 'carica', 'eruzione', 'mazzata'] } },

    gladiatore: { vita: 270, attacco: 52, velocita: 90, difesa: 0.25, mira: 'caso', colore: '#8a6a3a',
                 schema: ['attacco', 'attacco', 'acclama'] },
    reziario:  { vita: 297, attacco: 41, velocita: 105, resiste: { fuoco: -0.5 }, ruolo: 'controllo', mira: 'caso', colore: '#3f7f8f',
                 schema: ['rete', 'attacco'] },
    leonessa:  { vita: 279, attacco: 44, velocita: 125, riverbero: 0.15, resiste: { fuoco: -0.5 }, mira: 'ferito', colore: '#b07a2a',
                 schema: ['balzo'] },
    araldo:    { indole: 'sacro', vita: 189, attacco: 30, velocita: 100, mira: 'caso', colore: '#a03f6a',
                 schema: ['aizza', 'attacco'] },
    mirmillone: { vita: 324, attacco: 58, velocita: 80, difesa: 0.6, ruolo: 'tank', mira: 'caso', colore: '#5a6a8a',
                 schema: ['provoca', 'attacco'] },
    medica:    { indole: 'sacro', vita: 220, attacco: 30, velocita: 105, ruolo: 'healer', mira: 'caso', colore: '#b0a890',
                 schema: ['fasciatura', 'attacco'] },
    mangiafuoco: { vita: 280, attacco: 44, velocita: 95, resiste: { fuoco: 0.75 }, ruolo: 'dot', mira: 'caso', colore: '#a8481f',
                 schema: ['fiatoFuoco', 'attacco'] },
    scudiera:  { vita: 280, attacco: 38, velocita: 92, difesa: 0.4, ruolo: 'scudi', mira: 'caso', colore: '#4a6a7a',
                 schema: ['copreTutti', 'attacco', 'attacco'] },
    beniamino: { vita: 5100, attacco: 493, velocita: 95, difesa: 0.35, mira: 'healer', colore: '#b8862a',
                 schema: ['mazzata', 'acclama', 'mazzata', 'bordata'], capo: true,
                 regola: { id: 'pubblico', premio: { parte: 0.03 }, pena: { parte: 0.05, tutti: 0.05, massimo: 3 } } },
    campionessa: { vita: 16400, attacco: 140, velocita: 100, difesa: 0.4, mira: 'caso', colore: '#a8323a',
                 schema: ['sfida', 'duello', 'duello', 'bordata'], capo: true,
                 regola: { id: 'pubblico', premio: { parte: 0.12 }, passa: [0.12, 0.12, 0.12, 0.12, 0.28, 0.44, 0.6], peso: 0.6, pieno: 352, pena: { parte: 0.3, tutti: 0.2, massimo: 3 } },
                 fase2: { soglia: 0.5, velocita: 110, schema: ['sfida', 'duello', 'annuncio', 'verdetto'] } },

    paggio:    { vita: 330, attacco: 50, velocita: 105, mira: 'caso', colore: '#4f7f9f', lastre: 1,
                 schema: ['attacco'] },
    lanciere:  { vita: 315, attacco: 60, velocita: 90, difesa: 0.25, mira: 'caso', colore: '#48689a', lastre: 2,
                 schema: ['attacco', 'affondoVetro'] },
    specchiera: { vita: 300, attacco: 42, velocita: 115, ruolo: 'parata', mira: 'healer', colore: '#7a6aa8', lastre: 1, rende: { da: 1, sopra: 0.3, parte: 0.06 },
                 schema: ['attacco', 'lancioSchegge'] },
    vetraia:   { vita: 280, attacco: 38, velocita: 95, resiste: { fuoco: 0.75 }, ruolo: 'scudi', mira: 'caso', colore: '#a8602a', lastre: 1,
                 schema: ['salda', 'attacco'] },
    armatura:  { indole: 'oscuro', vita: 190, attacco: 74, velocita: 75, difesa: 0.5, ruolo: 'tank', mira: 'caso', colore: '#4a5f78', lastre: 3,
                 schema: ['provoca', 'carica', 'colpoCaricato'] },
    coppiera:  { vita: 260, attacco: 36, velocita: 105, ruolo: 'healer', mira: 'caso', colore: '#8a4a6a', lastre: 1,
                 schema: ['calice', 'attacco'] },
    // segue: la mossa con cui colpisce subito dopo un compagno, la stessa persona
    damigella: { vita: 290, attacco: 50, velocita: 110, ruolo: 'spalla', mira: 'caso', colore: '#5f8f9f', lastre: 1, segue: 'stoccata',
                 schema: ['attacco'] },
    mastro:    { vita: 20600, attacco: 560, velocita: 95, difesa: 0.4, resiste: { fuoco: 0.4 }, mira: 'caso', colore: '#a05a24', lastre: 4,
                 schema: ['mazzata', 'lancioSchegge', 'mazzata', 'rifonde'], capo: true, regola: { id: 'vetro', errore: { da: 0.15, passo: 0.05, tetto: 0.3 }, premio: { parte: 0.1 } } },
    // fase2.lastre: torna intera, con più vetro di prima
    regina:    { vita: 29700, attacco: 428, velocita: 100, difesa: 0.4, mira: 'caso', colore: '#3f7fae', lastre: 9,
                 schema: ['mazzata', 'pioggiaVetro', 'rifonde', 'mazzata'], capo: true, regola: { id: 'vetro', errore: { da: 0.2, passo: 0.1, tetto: 0.5 }, premio: { parte: 0.16, cura: 0.15 } },
                 fase2: { soglia: 0.5, velocita: 110, lastre: 11, schema: ['pioggiaVetro', 'carica', 'colpoRegina', 'rifonde'] } },

    apprendista: { vita: 1000, attacco: 118, velocita: 105, mira: 'caso', colore: '#a8862a', cupola: 700, riverbero: 0.15,
                 schema: ['attacco'] },
    cometa:    { vita: 1350, attacco: 105, velocita: 125, resiste: { fuoco: 0.75 }, mira: 'ferito', colore: '#c0602a',
                 schema: ['balzo'] },
    guardastelle: { indole: 'sacro', vita: 900, attacco: 105, velocita: 100, difesa: 0.25, mira: 'healer', colore: '#5a5fa0', cupola: 975, riverbero: 0.15,
                 schema: ['attacco', 'raggio'] },
    lustralenti: { vita: 1100, attacco: 90, velocita: 90, ruolo: 'scudi', mira: 'caso', colore: '#3f8f8a', cupola: 700, riverbero: 0.15,
                 schema: ['rialza', 'attacco'] },
    astrolabio: { vita: 950, attacco: 150, velocita: 75, difesa: 0.5, mira: 'caso', colore: '#7a6a3a', cupola: 1150, riverbero: 0.15,
                 schema: ['carica', 'colpoCaricato'] },
    lunaria:   { indole: 'sacro', vita: 900, attacco: 85, velocita: 100, ruolo: 'healer', mira: 'caso', colore: '#7f8fb8', cupola: 700, riverbero: 0.15,
                 schema: ['chiaroDiLuna', 'attacco'] },
    planetario: { vita: 1050, attacco: 110, velocita: 82, difesa: 0.5, ruolo: 'tank', mira: 'caso', colore: '#8a7030', cupola: 900, riverbero: 0.15, rubaTurni: true,
                 schema: ['provoca', 'attacco'] },
    orologiaio: { vita: 28500, attacco: 800, velocita: 95, difesa: 0.5, mira: 'caso', colore: '#8a6a2a', rinasce: true, cupola: 5000, conScudo: 0.825, riverbero: 0.15,
                 schema: ['mazzata', 'rintocco', 'rialzaSe'], capo: true, regola: { id: 'luce', errore: { da: 0.15, passo: 0.05, tetto: 0.3 }, premio: { parte: 0.1 } } },
    astronoma: { indole: 'sacro', vita: 11600, attacco: 215, velocita: 118, difesa: 0.4, mira: 'caso', colore: '#4a4f9a', cupola: 8000, riverbero: 0.6, regola: { id: 'luce', errore: { da: 0.3, passo: 0.15, tetto: 0.6 }, premio: { parte: 0.2 } },
                 schema: ['rialzaSe'], capo: true, barre: 2, trono: { chi: 'orologiaio', vita: 0.7 },
                 fase2: { velocita: 125, cupola: 8500, schema: ['rialzaSe', 'rialzaSe', 'pioggiaStelle'] } },

    // atti: uno schema per ogni barra di vita, al posto di "schema". contro: quanto colpisce il suo contrattacco
    comparsa:  { vita: 11700, attacco: 552, velocita: 105, resiste: { fuoco: -0.5 }, mira: 'caso', colore: '#a0622a',
                 schema: ['attacco'] },
    maschera:  { vita: 8100, attacco: 600, velocita: 100, difesa: 0.25, mira: 'ferito', colore: '#8a3f5a', barre: 2,
                 schema: ['attacco'], atti: [['attacco'], ['attacco', 'colpoTruccato']] },
    truccatrice: { vita: 13500, attacco: 480, velocita: 110, resiste: { fuoco: -0.5 }, ruolo: 'dot', mira: 'healer', colore: '#b0506a',
                 schema: ['cipria', 'attacco'] },
    macchinista: { vita: 7570, attacco: 624, velocita: 80, difesa: 0.4, mira: 'caso', colore: '#5a6a4a', barre: 2,
                 schema: ['riflettore', 'saccoSabbia'] },
    schermidore: { vita: 7020, attacco: 576, velocita: 115, difesa: 0.4, ruolo: 'parata', mira: 'caso', colore: '#3f6f8a', barre: 2, contro: 1.5,
                 schema: ['inPosa', 'attacco'] },
    rammendatrice: { vita: 10500, attacco: 430, velocita: 105, resiste: { fuoco: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#7a4f6a',
                 schema: ['rammendo', 'attacco'] },
    buttafuori: { vita: 12500, attacco: 560, velocita: 85, difesa: 0.5, ruolo: 'tank', mira: 'caso', colore: '#3f3f4f',
                 schema: ['provoca', 'attacco'] },
    prestigiatore: { vita: 9500, attacco: 520, velocita: 110, ruolo: 'controllo', mira: 'caso', colore: '#6a3f8a',
                 schema: ['giocoCarte', 'attacco', 'attacco'] },
    suggeritore: { vita: 160000, attacco: 1500, velocita: 118, difesa: 0.4, mira: 'caso', colore: '#6a5a3a', barre: 2,
                 schema: ['mazzata', 'riflettore', 'saccoSabbia'], atti: [['mazzata', 'riflettore', 'saccoSabbia'], ['inPosa', 'mazzata', 'riflettore', 'saccoSabbia']], capo: true, regola: { id: 'posa', errore: { da: 0.2, passo: 0.2, tetto: 1 }, lieve: 0.2, trucca: 1, premio: { parte: 0.1 } } },
    impresario: { vita: 92000, attacco: 1250, velocita: 117, difesa: 0.4, resiste: { ritardo: 1 }, mira: 'caso', colore: '#a8332f', barre: 3, regola: { id: 'posa', errore: { da: 0.2, passo: 0.4, tetto: 2 }, lieve: 0.2, trucca: 3, premio: { parte: 0.15 } }, rubaTurni: true, tettoColpo: 0.25, rende: { da: 2, sopra: 0.15, parte: 0.05 }, carte: { da: 3, turni: 3, scambi: 5, nascosti: 2 },
                 schema: ['posaTrucco', 'ritocco', 'colpoTruccato'], capo: true,
                 atti: [['posaTrucco', 'ritocco', 'colpoTruccato'], ['posaTrucco', 'riflettore', 'saccoSabbia', 'colpoTruccato'], ['posaTrucco', 'ritocco', 'scenaMadre']] },

    // contraria: a ogni round vieta il tipo di mossa più usato in quello appena finito. leggi: quali può mettere insieme, per ogni barra di vita
    giurato:   { indole: 'sacro', vita: 32000, attacco: 1000, velocita: 105, difesa: 0.25, mira: 'caso', colore: '#6a6a72',
                 schema: ['attacco'] },
    usciere:   { indole: 'sacro', vita: 23100, attacco: 1080, velocita: 100, difesa: 0.4, mira: 'reo', colore: '#7a3f3a', barre: 2,
                 schema: ['attacco', 'richiamoOrdine'] },
    testimone: { indole: 'sacro', vita: 36000, attacco: 850, velocita: 115, resiste: { fuoco: -0.5 }, mira: 'caso', colore: '#8a7a9a',
                 schema: ['accusa', 'attacco'] },
    scrivano:  { vita: 40000, attacco: 800, velocita: 95, resiste: { fuoco: -0.5 }, mira: 'caso', colore: '#5a5a8a',
                 schema: ['attacco', 'riscrive'] },
    boia:      { indole: 'oscuro', vita: 24000, attacco: 1100, velocita: 80, difesa: 0.5, mira: 'reo', colore: '#4a3a3a', barre: 2,
                 schema: ['carica', 'mannaia'] },
    garante:   { indole: 'sacro', vita: 28000, attacco: 800, velocita: 100, ruolo: 'healer', mira: 'caso', colore: '#6a7a5a',
                 schema: ['cauzione', 'attacco', 'garanzia'] },
    gendarme:  { indole: 'sacro', vita: 30000, attacco: 950, velocita: 85, difesa: 0.5, ruolo: 'tank', mira: 'caso', colore: '#3a4a6a',
                 schema: ['provoca', 'attacco'] },
    avvocato:  { vita: 520000, attacco: 1600, velocita: 118, difesa: 0.4, mira: 'caso', colore: '#3a4458', barre: 2, contraria: true, regola: { id: 'leggi', uguali: 1.1, pieno: 1900, condanna: 0.2, premio: { parte: 0.1 } },
                 schema: ['mazzata', 'accusa', 'arringa'], atti: [['mazzata', 'accusa', 'arringa'], ['accusa', 'mazzata', 'obiezione', 'arringa']], capo: true },
    giudice:   { indole: 'sacro', vita: 315000, attacco: 2060, regola: { id: 'leggi', uguali: 1.15, toga: 0.04, premio: { parte: 0.4 } }, velocita: 116, difesa: 0.4, mira: 'caso', colore: '#8c1f2a', barre: 3,
                 schema: ['mazzata', 'accusa', 'sentenza'], capo: true,
                 atti: [['mazzata', 'accusa', 'sentenza'], ['accusa', 'mazzata', 'accusa', 'sentenza'], ['mazzata', 'accusaTutti', 'carica', 'condannaFinale']],
                 leggi: [[['austerita'], ['ozio'], ['omerta'], ['silenzio']],
                         [['austerita', 'silenzio'], ['ozio', 'omerta'], ['omerta', 'silenzio'], ['ozio', 'puntualita'], ['ozio', 'silenzio']],
                         [['ozio', 'omerta', 'silenzio'], ['ozio', 'silenzio', 'puntualita'], ['omerta', 'silenzio', 'puntualita'], ['ozio', 'omerta', 'puntualita']]] },

    // Il Giardino d'inverno. Ognuno teme un elemento e resiste ad altri. Chi ha molta difesa e poche resistenze è adatto alla gilda, chi il contrario alla squadra della storia.
    // fase2.resiste: le resistenze della seconda stagione. Con due squadre la Giardiniera non cambia da sola: ogni metà del piano è una stagione
    girasole:  { indole: 'sacro', vita: 132000, attacco: 1580, velocita: 85, difesa: 0.6, resiste: { fuoco: 0.25, acqua: -0.5 }, mira: 'caso', colore: '#c8962a', cupola: 65000, riverbero: 0.15,
                 schema: ['carica', 'colpoCaricato'] },
    vespa:     { vita: 119000, attacco: 1470, velocita: 125, resiste: { natura: 0.5, fulmine: 0.5, fuoco: -0.5 }, mira: 'ferito', colore: '#b07a1c', cupola: 76000, riverbero: 0.15,
                 schema: ['balzo'] },
    rovo:      { vita: 160000, attacco: 1390, velocita: 100, difesa: 0.3, resiste: { acqua: 0.5, fulmine: -0.5 }, mira: 'caso', colore: '#5a7a34', cupola: 66000, riverbero: 0.15,
                 schema: ['attacco', 'spine'] },
    nutrice:   { vita: 118000, attacco: 1200, velocita: 110, resiste: { natura: 0.5, fuoco: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#d0a040', cupola: 60000, riverbero: 0.15,
                 schema: ['pappaReale', 'rialza', 'attacco'] },
    zucca:     { vita: 140000, attacco: 1500, velocita: 80, difesa: 0.6, resiste: { natura: 0.25, fulmine: -0.5 }, ruolo: 'tank', mira: 'caso', colore: '#b0602a', cupola: 62000, riverbero: 0.15,
                 schema: ['provoca', 'attacco'] },
    pupazzo:   { vita: 209000, attacco: 1880, velocita: 90, difesa: 0.6, resiste: { acqua: 0.25, fuoco: -0.5 }, ruolo: 'tank', mira: 'caso', colore: '#7f9fb8', cupola: 60000, riverbero: 0.15,
                 schema: ['provoca', 'pallaNeve', 'attacco'] },
    ghiacciolo: { vita: 212000, attacco: 1640, velocita: 105, resiste: { fulmine: 0.5, natura: 0.5, acqua: -0.5 }, mira: 'healer', colore: '#4f8fc0', cupola: 81000, riverbero: 0.15,
                 schema: ['attacco', 'grandine'] },
    lupo:      { vita: 241000, attacco: 2040, velocita: 115, difesa: 0.3, resiste: { acqua: 0.5, natura: -0.5 }, mira: 'ferito', colore: '#5f6f8f', cupola: 76000, riverbero: 0.15,
                 schema: ['attacco'] },
    civetta:   { indole: 'sacro', vita: 180000, attacco: 1450, velocita: 112, resiste: { natura: 0.5, fulmine: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#a8b0c0', cupola: 66000, riverbero: 0.15,
                 schema: ['piumino', 'rialza', 'attacco'] },
    spaventapasseri: { vita: 1872000, attacco: 2440, velocita: 112, difesa: 0.6, resiste: { natura: 0.25, fuoco: -0.5 }, mira: 'caso', colore: '#a8742c', cupola: 182000, riverbero: 0.15, rinasce: 'una', link: true, barre: 2,
                 schema: ['mazzata', 'prende', 'evocaVespa', 'spine'], atti: [['mazzata', 'prende', 'evocaVespa', 'spine'], ['leonesse', 'mazzata', 'carica', 'falciata', 'prende']], regola: { id: 'presi', linfa: 0.05, massimo: 3, premio: { parte: 0.1 }, volte: 1, entro: 1 }, capo: true },
    orso:      { vita: 1041000, attacco: 2150, velocita: 105, difesa: 0.2, resiste: { acqua: 0.5, natura: 0.5, fuoco: 0.25 }, mira: 'caso', colore: '#8fa8c0', cupola: 196000, riverbero: 0.15, rinasce: 'una', link: true, barre: 2,
                 schema: ['mazzata', 'gelata', 'prende'], atti: [['mazzata', 'gelata', 'prende'], ['leonesse', 'gelata', 'carica', 'falciata', 'prende']], regola: { id: 'presi', linfa: 0.05, massimo: 3, premio: { parte: 0.1 }, volte: 1, entro: 1 }, capo: true },
    giardiniera: { vita: 3815000, attacco: 2990, velocita: 116, difesa: 0.2, resiste: { fuoco: 0.5, natura: 0.5, fulmine: 0.25 }, mira: 'caso', colore: '#6f8f3a', cupola: 255000, riverbero: 0.15, rinasce: 'una', link: true, capo: true,
                 schema: ['prende', 'rialzaSe', 'semina', 'canicola'], regola: { id: 'presi', linfa: 0.15, massimo: 4, vita: 0.07, premio: { parte: 0.25 }, volte: 2, entro: 1, apre: true },
                 fase2: { soglia: 0.5, velocita: 108, difesa: 0.6, resiste: { acqua: 0.25, fuoco: -0.5 }, schema: ['prendeDue', 'richiamaSpaventapasseri', 'gelata', 'rialzaSe', 'carica', 'potatura'] } },

    // Il Pozzo. Come nel Giardino: molta difesa e un elemento che teme per la gilda, il contrario per la squadra della storia.
    // Secchio, Rospo, Annegato e Anguilla hanno più barre di vita, come i capi: ognuna ricomincia piena e con lo scudo
    // facce: difesa e resistenze di ogni barra di vita, a giro. Con due squadre ogni barra della Custode è una metà del piano
    secchio:   { vita: 169000, attacco: 2360, velocita: 88, difesa: 0.7, resiste: { acqua: 0.25, fulmine: -0.5 }, ruolo: 'tank', mira: 'caso', colore: '#8a7a5c', cupola: 143000, riverbero: 0.15, barre: 2,
                 schema: ['provoca', 'spruzzo', 'attacco'] },
    corda:     { vita: 341000, attacco: 2540, velocita: 118, resiste: { acqua: 0.5, natura: 0.5, fuoco: -0.5 }, ruolo: 'controllo', mira: 'healer', colore: '#b0905a', cupola: 234000, riverbero: 0.15,
                 schema: ['stretta', 'attacco'] },
    rospo:     { vita: 192000, attacco: 1960, velocita: 100, difesa: 0.3, resiste: { natura: 0.5, fulmine: -0.5 }, mira: 'ferito', colore: '#5f7f3f', cupola: 153000, riverbero: 0.15, barre: 2,
                 schema: ['lingua', 'attacco'] },
    annegato:  { indole: 'oscuro', vita: 112000, attacco: 1480, velocita: 90, difesa: 0.7, resiste: { acqua: 0.25, natura: -0.5 }, ruolo: 'tank', mira: 'caso', colore: '#4f7f8f', cupola: 142000, riverbero: 0.15, barre: 3,
                 schema: ['provoca', 'carica', 'colpoCaricato'] },
    monetine:  { vita: 302000, attacco: 1890, velocita: 125, resiste: { fulmine: 0.5, fuoco: 0.5, natura: -0.5 }, ruolo: 'dot', mira: 'caso', colore: '#d0a030', cupola: 225000, riverbero: 0.15,
                 schema: ['monetaRovente', 'attacco'] },
    anguilla:  { vita: 186000, attacco: 1710, velocita: 112, difesa: 0.3, resiste: { fulmine: 0.5, fuoco: -0.5 }, mira: 'ferito', colore: '#3f5f8f', cupola: 186000, riverbero: 0.15, barre: 2,
                 schema: ['attacco', 'morsoCieco'] },
    sanguisuga: { indole: 'oscuro', vita: 240000, attacco: 1900, velocita: 104, resiste: { acqua: 0.5, fuoco: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#6a3040', cupola: 170000, riverbero: 0.15,
                 schema: ['suzione', 'attacco'] },
    lanterna:  { indole: 'sacro', vita: 220000, attacco: 1500, velocita: 108, resiste: { fuoco: 0.5, natura: -0.5 }, ruolo: 'healer', mira: 'caso', colore: '#6f8f8a', cupola: 170000, riverbero: 0.15,
                 schema: ['lume', 'attacco'] },
    verricello: { regola: { id: 'debiti', danno: 0.15, interessi: 0.08, calma: 0.05, auto: 0.25 }, vita: 3912000, attacco: 2680, velocita: 108, difesa: 0.7, resiste: { acqua: 0.25, fulmine: -0.5 }, mira: 'caso', colore: '#7a5a3c', cupola: 490000, riverbero: 0.15, rinasce: 'una', link: true, barre: 2,
                 schema: ['gancio', 'strattone', 'prende', 'spruzzo'], atti: [['gancio', 'strattone', 'prende', 'spruzzo'], ['leonessePozzo', 'strattone', 'carica', 'falciata', 'prende', 'gancio']], capo: true },
    riflesso:  { regola: { id: 'debiti', danno: 0.15, interessi: 0.08, calma: 0.1, auto: 0.25 }, indole: 'oscuro', vita: 4090000, attacco: 4280, velocita: 114, difesa: 0.2, resiste: { acqua: 0.5, natura: 0.5, fulmine: 0.25 }, mira: 'caso', colore: '#6fa8c0', cupola: 525000, riverbero: 0.15, rinasce: 'una', link: true, barre: 2, rende: { da: 2, sopra: 0.15, parte: 0.05 },
                 schema: ['mazzata', 'riverbero', 'prende'], atti: [['mazzata', 'riverbero', 'prende'], ['leonessePozzo', 'mazzata', 'carica', 'falciata', 'prende', 'riverbero']], capo: true },
    custode:   { regola: { id: 'debiti', danno: 0.2, interessi: 0.1, calma: 0.3, auto: 0.25 }, vita: 6293000, attacco: 4120, velocita: 116, difesa: 0.1, resiste: { acqua: 0.6, natura: 0.6, fuoco: 0.4, fulmine: 0.25 }, mira: 'caso', colore: '#3f6f9f', cupola: 562000, riverbero: 0.15, rinasce: 'una', link: true, barre: 4, capo: true,
                 facce: [{ difesa: 0.1, resiste: { acqua: 0.6, natura: 0.6, fuoco: 0.4, fulmine: 0.25 } }, { difesa: 0.7, resiste: { acqua: 0.25, fulmine: -0.5 } }],
                 schema: ['rialzaSe', 'gorgo', 'prende', 'evocaMonete'],
                 atti: [['rialzaSe', 'gorgo', 'prende', 'evocaMonete'], ['pioggiaMonete', 'prende', 'arpione', 'rialzaSe'], ['richiamaRiflesso', 'prendeDue', 'rialzaSe', 'carica', 'falciata'], ['richiamaVerricello', 'pioggiaMonete', 'prendeDue', 'rialzaSe', 'carica', 'piena']] },
    // Casa: copie troppo gentili della gente del borgo. lati: le due mosse di ogni round, [sinistra, destra], a giro; per chi ha più barre, un giro per barra. Agiscono tutti una volta a round.
    // mira 'giro': uno alla volta, in ordine. tracima: quanto fa a tutta la squadra il lato lasciato crescere fino in fondo. memoria: da quella barra uno dei due lati è quello scartato due round prima.
    // comanda: in quella barra sceglie lei, e ripete i lati scartati nella prima. ricorda: in quella barra arriva ciò che la squadra ha dimenticato. forze: quanto colpisce in ogni barra
    vicino:    { vita: 1800000, attacco: 9400, velocita: 100, difesa: 0.3, mira: 'giro', colore: '#8a7a5a', schema: ['saluto'],
                 lati: [['strettaMano', 'tortaCalda'], ['tortaCalda', 'strettaMano']] },
    lampionaio: { vita: 1560000, attacco: 8500, velocita: 100, difesa: 0.2, mira: 'giro', colore: '#c8a24a', schema: ['saluto'],
                 lati: [['lampioneAcceso', 'spegneLuce'], ['spegneLuce', 'lampioneAcceso']] },
    fornaia:   { vita: 1640000, attacco: 8300, velocita: 100, difesa: 0.2, resiste: { fuoco: 0.4 }, ruolo: 'healer', mira: 'giro', colore: '#c08a5a', schema: ['saluto'],
                 lati: [['paneFresco', 'palaForno'], ['tortaCalda', 'paneFresco'], ['palaForno', 'tortaCalda']] },
    oste:      { vita: 2000000, attacco: 9000, velocita: 100, difesa: 0.4, mira: 'giro', colore: '#7a4a3a', schema: ['saluto'],
                 lati: [['offreLui', 'contoSalato'], ['contoSalato', 'brindisi'], ['brindisi', 'offreLui']] },
    sarta:     { vita: 1400000, attacco: 8800, velocita: 100, difesa: 0.1, ruolo: 'controllo', mira: 'giro', colore: '#7a5a8a', schema: ['saluto'],
                 lati: [['agoFilo', 'prendeMisure'], ['prendeMisure', 'agoFilo']] },
    postino:   { vita: 19500000, attacco: 28500, velocita: 100, difesa: 0.4, mira: 'giro', colore: '#4a5f8a', barre: 2, capo: true, tracima: 0.6, memoria: 2, regola: { id: 'lati', pretende: 3, premio: { parte: 0.01 }, massimo: 4 }, schema: ['saluto'],
                 lati: [[['raccomandata', 'cartoline'], ['avvisoMora', 'pacco'], ['cartoline', 'letteraNera']],
                        [['pacco', 'cartoline'], ['letteraNera', 'raccomandata'], ['avvisoMora', 'cartoline']]] },
    padrona:   { indole: 'oscuro', vita: 12200000, attacco: 18000, velocita: 100, difesa: 0.4, mira: 'giro', colore: '#8a4a5a', barre: 3, capo: true, comanda: 3, ricorda: 2, forze: [1, 1.1, 1.2], tracima: 1.3, regola: { id: 'lati', pretende: 2, premio: { parte: 0.18 }, massimo: 4 }, schema: ['saluto'],
                 lati: [[['mestolo', 'zuppa'], ['coltelloTorta', 'brindisi'], ['sediaVuota', 'carezza'], ['mestolo', 'brindisi']],
                        [['coltelloTorta', 'zuppa'], ['sediaVuota', 'brindisi'], ['mestolo', 'carezza'], ['coltelloTorta', 'zuppa']],
                        [['mestolo', 'zuppa']]] },
    // L'ombra del becchino, che si affronta una volta sola davanti alle due pietre piccole: vedi "becchino" in cimitero. Nella prima barra scrive un nome per volta, nella seconda due
    becchino:  { vita: 1000000, attacco: 20000, velocita: 112, difesa: 0.3, mira: 'caso', colore: '#5d6b58', barre: 2, capo: true, regola: { id: 'registro', premio: { parte: 0.12 }, pena: { parte: 0.5, tutti: 0.4, massimo: 3 } },
                 schema: ['scrive', 'palata', 'badilata'], atti: [['scrive', 'palata', 'badilata'], ['scriveDue', 'palata', 'badilata', 'palata']] },
    // Uno della squadra preso da un boss: vita, attacco e velocità arrivano da "presi" e da chi è
    preso:     { vita: 1, attacco: 1, velocita: 100, mira: 'caso', colore: '#7a5ac8',
                 schema: ['attacco'] },
    // Gli animali, che si mischiano ai nemici di ogni regione: qui contano velocità, mosse e difesa, la vita e l'attacco li prendono da chi sostituiscono (vedi "animali")
    randagio:  { vita: 270, attacco: 44, velocita: 125, resiste: { fuoco: -0.5 }, mira: 'nascosta', colore: '#6a5a4a', riverbero: 0.15,
                 schema: ['morso'] },
    caprone:   { vita: 300, attacco: 48, velocita: 90, difesa: 0.25, mira: 'caso', estrae: true, colore: '#7a6f5a', riverbero: 0.15,
                 schema: ['bruca', 'testata', 'testata', 'incornata'] },
    gazza:     { vita: 210, attacco: 36, velocita: 118, mira: 'caso', estrae: true, colore: '#3f4f6a', riverbero: 0.15,
                 schema: ['furto', 'furto', 'beccata', 'luccichio'] },
  },

  // tutti: colpisce tutto il party, e Guardia non lo ferma. scaldaSe: calore in più per chi agisce.
  // sfoga: usa il calore per colpire, poi lo riporta a 0. tipo 'scalda': dà calore agli altri nemici
  azioniNemici: {
    // scrive: mette nel registro il nome di "quanti" della squadra, tra chi non c'è già, e prima chi ha appena usato l'attacco base
    scrive:        { tipo: 'scrive', quanti: 1, riserva: 'badilata' },
    scriveDue:     { tipo: 'scrive', quanti: 2, riserva: 'badilata' },
    badilata:      { tipo: 'colpo', molt: 1.5 },
    palata:        { tipo: 'colpo', molt: 0.6, tutti: true },
    // trucca: strati di cerone a chi colpisce. perStrato: quanto si somma a molt per ogni strato di chi viene colpito, che poi li perde tutti
    inPosa:        { tipo: 'posa', riserva: 'attacco' },
    posaTrucco:    { tipo: 'posa', riserva: 'ritocco' },
    ritocco:       { tipo: 'colpo', molt: 0.35, tutti: true, trucca: 2 },
    colpoTruccato: { tipo: 'colpo', molt: 1.0, trucca: 2 },
    cipria:        { tipo: 'colpo', molt: 0.8, trucca: 2 },
    riflettore:    { tipo: 'carica' },
    saccoSabbia:   { tipo: 'colpo', molt: 2.4 },
    scenaMadre:    { tipo: 'colpo', molt: 0.4, perStrato: 0.25, tutti: true },
    // accusa: reati a chi colpisce. perReato: quanto si somma a molt per ogni reato di chi viene colpito, che così li ha pagati tutti. riscrive: la prossima legge vale subito
    accusa:        { tipo: 'colpo', molt: 0.7, accusa: 1 },
    accusaTutti:   { tipo: 'colpo', molt: 0.3, tutti: true, accusa: 1 },
    richiamoOrdine: { tipo: 'colpo', molt: 1.0, perReato: 0.25 },
    mannaia:       { tipo: 'colpo', molt: 1.7, perReato: 0.5 },
    arringa:       { tipo: 'colpo', molt: 0.3, tutti: true, parteReato: 0.2 },
    obiezione:     { tipo: 'colpo', molt: 0.8, rubaPunti: 1 },
    sentenza:      { tipo: 'colpo', molt: 0.2, tutti: true, parteReato: 0.3 },
    condannaFinale: { tipo: 'colpo', molt: 0.3, tutti: true, parteReato: 0.3 },
    riscrive:      { tipo: 'riscrive' },
    // prende: usa contro la squadra "quanti" dei suoi, mai chi cura
    // quanti: al massimo quanti ne tiene insieme, contando chi ha già preso
    prende:        { tipo: 'prende', quanti: 1, riserva: 'mazzata' },
    prendeDue:     { tipo: 'prende', quanti: 2, riserva: 'mazzata' },
    // quanti: arrivano insieme, finché ci sono "massimo" aiutanti. unaVolta: per ogni barra di vita. vita, danno: quanto è forte rispetto a chi c'è in "nemici". cupola: il suo scudo, se là non ne ha uno
    leonesse:      { tipo: 'evoca', chi: 'leonessa', quanti: 4, massimo: 4, unaVolta: true, vita: 350, danno: 26, cupola: 150, riserva: 'mazzata' },
    leonessePozzo: { tipo: 'evoca', chi: 'leonessa', quanti: 4, massimo: 4, unaVolta: true, vita: 900, danno: 36, cupola: 200, riserva: 'mazzata' },
    richiamaSpaventapasseri: { tipo: 'evoca', chi: 'spaventapasseri', massimo: 1, unaVolta: true, vita: 0.3, danno: 0.5, riserva: 'mazzata' },
    richiamaRiflesso:   { tipo: 'evoca', chi: 'riflesso', massimo: 1, unaVolta: true, vita: 0.25, danno: 0.4, riserva: 'mazzata' },
    richiamaVerricello: { tipo: 'evoca', chi: 'verricello', massimo: 1, unaVolta: true, vita: 0.25, danno: 0.5, riserva: 'mazzata' },
    spine:         { tipo: 'colpo', molt: 0.35, tutti: true },
    canicola:      { tipo: 'colpo', molt: 0.55, tutti: true },
    pallaNeve:     { tipo: 'colpo', molt: 0.8, ritarda: 30 },
    grandine:      { tipo: 'colpo', molt: 0.35, tutti: true },
    gelata:        { tipo: 'colpo', molt: 0.35, tutti: true, ritarda: 12 },
    falciata:      { tipo: 'colpo', molt: 2.2 },
    potatura:      { tipo: 'colpo', molt: 0.8, tutti: true },
    evocaVespa:    { tipo: 'evoca', chi: 'vespa', massimo: 1, riserva: 'mazzata' },
    semina:        { tipo: 'evoca', chi: 'rovo', massimo: 1, riserva: 'mazzata' },
    // lento e scotta: per quanti turni rallenta o brucia chi colpisce.
    // perfora: il colpo attraversa il bersaglio e prosegue su chi gli sta dietro in fila; a ognuno arriva questa parte di quello che ha preso chi ha davanti
    lingua:        { tipo: 'colpo', molt: 0.9, perfora: 0.6 },
    morsoCieco:    { tipo: 'colpo', molt: 1, perfora: 0.6 },
    gancio:        { tipo: 'colpo', molt: 1.1, perfora: 0.6 },
    arpione:       { tipo: 'colpo', molt: 1.1, perfora: 0.6 },
    spruzzo:       { tipo: 'colpo', molt: 0.35, tutti: true },
    pioggiaMonete: { tipo: 'colpo', molt: 0.35, tutti: true, scotta: 1 },
    stretta:       { tipo: 'colpo', molt: 0.8, lento: 2 },
    monetaRovente: { tipo: 'colpo', molt: 0.8, scotta: 2 },
    riverbero:     { tipo: 'colpo', molt: 0.35, tutti: true, scotta: 1 },
    gorgo:         { tipo: 'colpo', molt: 0.35, tutti: true, lento: 1 },
    strattone:     { tipo: 'colpo', molt: 0.35, tutti: true, lento: 1 },
    piena:         { tipo: 'colpo', molt: 0.8, tutti: true },
    evocaMonete:   { tipo: 'evoca', chi: 'monetine', massimo: 1, riserva: 'mazzata' },
    attacco:       { tipo: 'colpo', molt: 1.0 },
    tiro:          { tipo: 'colpo', molt: 1.0 },
    carica:        { tipo: 'carica' },
    colpoCaricato: { tipo: 'colpo', molt: 2.4 },
    mazzata:       { tipo: 'colpo', molt: 1.0 },
    furto:         { tipo: 'colpo', molt: 1.0, rubaPunti: 1 },
    // riserva: azione usata quando quella prevista non serve (nessun ferito da curare, troppi evocati in campo)
    // cura: quanto a un guardiano o a un boss. parte: quanta della sua vita agli altri
    cura:          { tipo: 'cura', cura: 25, parte: 0.3, riserva: 'attacco' },
    // Ruoli. provoca: fino al suo prossimo turno i colpi a bersaglio singolo vanno a lui. scuda: uno scudo che assorbe questa parte della vita, e basta. rianima: riporta in campo un caduto con questa parte di vita, una volta sola.
    // mescola: copre le carte della squadra per "turni" turni, come fa l'Impresario. succhia: quanta vita ridà al più ferito dei suoi se il colpo arriva. muore: dopo il colpo cade
    provoca:       { tipo: 'provoca', riserva: 'attacco' },
    oliata:        { tipo: 'cura', parte: 0.3, riserva: 'attacco' },
    miccia:        { tipo: 'carica' },
    scoppio:       { tipo: 'colpo', molt: 1.3, tutti: true, muore: true },
    fasciatura:    { tipo: 'cura', parte: 0.3, riserva: 'attacco' },
    fiatoFuoco:    { tipo: 'colpo', molt: 0.35, tutti: true, scotta: 1 },
    copreTutti:    { tipo: 'scuda', parte: 0.2, tutti: true, riserva: 'attacco' },
    calice:        { tipo: 'cura', parte: 0.3, riserva: 'attacco' },
    stoccata:      { tipo: 'colpo', molt: 0.6 },
    chiaroDiLuna:  { tipo: 'cura', parte: 0.15, tutti: true, riserva: 'attacco' },
    rammendo:      { tipo: 'cura', parte: 0.3, riserva: 'attacco' },
    giocoCarte:    { tipo: 'mescola', turni: 2, scambi: 3, nascosti: 1, riserva: 'attacco' },
    cauzione:      { tipo: 'rianima', vita: 0.4, riserva: 'garanzia' },
    garanzia:      { tipo: 'cura', parte: 0.3, riserva: 'attacco' },
    pappaReale:    { tipo: 'cura', parte: 0.25, riserva: 'attacco' },
    piumino:       { tipo: 'cura', parte: 0.25, riserva: 'attacco' },
    suzione:       { tipo: 'colpo', molt: 0.8, succhia: 0.2 },
    lume:          { tipo: 'cura', parte: 0.12, tutti: true, riserva: 'attacco' },
    evoca:         { tipo: 'evoca', chi: 'scheletro', massimo: 2, riserva: 'mazzata' },
    evocaDue:      { tipo: 'evoca', chi: 'scheletro', massimo: 2, quanti: 2, vita: 1.3, riserva: 'mazzata' },
    evocaNegromante: { tipo: 'evoca', chi: 'negromante', massimo: 2, riserva: 'mazzata' },
    soffio:        { tipo: 'scalda', scalda: 2, riserva: 'attacco' },
    attizza:       { tipo: 'colpo', molt: 0.6, scaldaSe: 1 },
    vampata:       { tipo: 'colpo', molt: 0.7, tutti: true, sfoga: true },
    eruzione:      { tipo: 'colpo', molt: 1.0, tutti: true, sfoga: true },
    evocaAutoma:   { tipo: 'evoca', chi: 'automa', massimo: 2, riserva: 'mazzata' },
    // acclama: il favore scende. ritarda: allontana il turno di chi è colpito. sfida: per tanti turni attacca solo lui.
    // pubblico: il favore cambia il danno di questa parte per livello, in meno se è sopra lo zero e in più se è sotto
    acclama:       { tipo: 'acclama', riserva: 'attacco' },
    aizza:         { tipo: 'acclama', riserva: 'attacco' },
    rete:          { tipo: 'colpo', molt: 0.8, ritarda: 35 },
    balzo:         { tipo: 'colpo', molt: 1.0 },
    bordata:       { tipo: 'colpo', molt: 0.3, tutti: true, pubblico: 0.15 },
    sfida:         { tipo: 'sfida', turni: 2 },
    duello:        { tipo: 'colpo', molt: 2.2 },
    annuncio:      { tipo: 'carica' },
    verdetto:      { tipo: 'colpo', molt: 0.3, tutti: true, pubblico: 0.2 },
    // salda: rimette del vetro, a sé o a tutti. rotte: danno in più per ogni pezzo di vetro che manca a chi colpisce
    affondoVetro:  { tipo: 'colpo', molt: 1.3 },
    lancioSchegge: { tipo: 'colpo', molt: 0.35, tutti: true },
    salda:         { tipo: 'salda', lastre: 1, tutti: true, riserva: 'attacco' },
    rifonde:       { tipo: 'salda', lastre: 2, riserva: 'mazzata' },
    pioggiaVetro:  { tipo: 'colpo', molt: 0.35, tutti: true, rotte: 0.12 },
    colpoRegina:   { tipo: 'colpo', molt: 1.8 },
    // cupola: rialza lo scudo a chi non ce l'ha, a sé o a tutti
    raggio:        { tipo: 'colpo', molt: 0.35, tutti: true },
    rintocco:      { tipo: 'colpo', molt: 0.35, tutti: true },
    rialza:        { tipo: 'salda', cupola: true, tutti: true, riserva: 'attacco' },
    rialzaSe:      { tipo: 'salda', cupola: true, riserva: 'mazzata' },
    pioggiaStelle: { tipo: 'colpo', molt: 0.35, tutti: true },
    // Casa. mano: ci si difende con la barra. parte: quanta della vita massima ridà a chi cura
    saluto:        { tipo: 'colpo', molt: 1.0 },
    strettaMano:   { tipo: 'colpo', molt: 2.4, mano: true },
    tortaCalda:    { tipo: 'colpo', molt: 0.4, tutti: true },
    lampioneAcceso: { tipo: 'colpo', molt: 0.3, tutti: true, scotta: 1 },
    spegneLuce:    { tipo: 'colpo', molt: 1.2, ritarda: 35 },
    paneFresco:    { tipo: 'cura', parte: 0.12, riserva: 'saluto' },
    palaForno:     { tipo: 'colpo', molt: 2.2, mano: true },
    offreLui:      { tipo: 'colpo', molt: 0.9, rubaPunti: 1 },
    contoSalato:   { tipo: 'colpo', molt: 2.6, mano: true },
    brindisi:      { tipo: 'colpo', molt: 0.4, tutti: true },
    agoFilo:       { tipo: 'colpo', molt: 1.1, perfora: 0.6 },
    prendeMisure:  { tipo: 'colpo', molt: 0.8, lento: 2 },
    raccomandata:  { tipo: 'colpo', molt: 2.2, mano: true },
    cartoline:     { tipo: 'colpo', molt: 0.4, tutti: true },
    avvisoMora:    { tipo: 'colpo', molt: 1.1, rubaPunti: 2 },
    pacco:         { tipo: 'colpo', molt: 2.6, mano: true },
    letteraNera:   { tipo: 'colpo', molt: 1.2, scotta: 2, ritarda: 30 },
    mestolo:       { tipo: 'colpo', molt: 2.2, mano: true },
    zuppa:         { tipo: 'colpo', molt: 0.4, tutti: true, scotta: 1 },
    sediaVuota:    { tipo: 'colpo', molt: 1.2, ritarda: 50 },
    coltelloTorta: { tipo: 'colpo', molt: 2.8, mano: true },
    carezza:       { tipo: 'colpo', molt: 1.2, perfora: 0.7 },
    ultiRubata:    { tipo: 'colpo', molt: 0.8, tutti: true, mano: true },
    siRiposa:      { tipo: 'ozia', curaSe: 0.3 },
    // tipo 'ozia': non fa male a nessuno. curaSe: parte della sua vita massima che si cura. regala: punti abilità al party
    morso:         { tipo: 'colpo', molt: 1.0 },
    beccata:       { tipo: 'colpo', molt: 1.0 },
    testata:       { tipo: 'colpo', molt: 0.6 },
    incornata:     { tipo: 'colpo', molt: 2.2 },
    bruca:         { tipo: 'ozia', curaSe: 0.08 },
    luccichio:     { tipo: 'ozia', regala: 1 },
  },

  // Le zone in lavorazione: si vedono in cima alla torre, chiuse, da quando si può entrare in quella che viene prima (dopo). Appena una sta in "regioni" qui non conta più
  prossime: {},

  // Una regione è una run di 10 piani. dopo: si apre completando quella regione. capo: il boss dell'ultimo piano.
  // oroPiani: oro a fine piano, dal piano 1 al 10. oroOndata: oro della prima ondata nei Sotterranei.
  // A ogni piano esce a caso uno dei gruppi: da 2 a 4 nemici, 5 dalla regione in cui si entra in cinque. Quasi sempre ci sono chi cura e chi provoca.
  // forza: di quanto moltiplicare vita e danni di tutti i nemici di qui, sopra a quelli del loro gruppo.
  // livelloMassimo: fin dove si sale di livello, con le medaglie da quando è aperta e sconfiggendo i nemici di qui. materiali: quanti ne dà ogni piano la prima volta che lo si supera, e la prima ondata dei Sotterranei ogni volta. fissi: quanto valgono in più qui il fuoco, i danni e le cure dei buff, che le armi non rinforzano.
  // vita e danno moltiplicano i valori base di tutti i nemici del gruppo. torre: quanto in più valgono in quel piano salendo la torre, non nei Sotterranei. pubblico: c'è il favore, e un gruppo può dire da quanto parte
  regioni: {
    cripta: {
      capo: 're', colore: '#3f629c', oroOndata: 12, oroPiani: [4, 5, 6, 7, 12, 8, 9, 10, 0, 25],
      piani: [
        { gruppi: [
          { nemici: ['scheletro', 'scheletro'], vita: 1.37, danno: 0.875 },
          { nemici: ['scheletro', 'arciere'], vita: 1.62, danno: 0.823 },
          { nemici: ['arciere', 'arciere'], vita: 1.96, danno: 0.776 },
          { nemici: ['bruto', 'arciere'], vita: 1.09, danno: 0.767 },
          { nemici: ['spettro', 'scheletro'], vita: 1.53, danno: 0.923 },
        ] },
        { torre: { vita: 1.1, danno: 1.1 }, gruppi: [
          { nemici: ['scheletro', 'scheletro', 'arciere'], vita: 1.25, danno: 0.832 },
          { nemici: ['scheletro', 'arciere', 'negromante'], vita: 1.29, danno: 0.926 },
          { nemici: ['bruto', 'scheletro', 'arciere'], vita: 0.956, danno: 0.793 },
          { nemici: ['arciere', 'scheletro', 'arciere'], vita: 1.4, danno: 0.799 },
          { nemici: ['scheletro', 'scheletro', 'negromante'], vita: 1.15, danno: 0.97 },
          { nemici: ['spettro', 'arciere', 'spettro'], vita: 1.46, danno: 0.89 },
        ] },
        { torre: { vita: 1.2, danno: 1.15 }, gruppi: [
          { nemici: ['bruto', 'arciere', 'negromante'], vita: 1.3, danno: 0.944 },
          { nemici: ['portabara', 'arciere', 'scheletro'], vita: 1.11, danno: 0.978 },
          { nemici: ['scheletro', 'scheletro', 'scheletro', 'arciere'], vita: 1.21, danno: 0.678 },
          { nemici: ['arciere', 'bruto', 'arciere'], vita: 1.39, danno: 0.821 },
          { nemici: ['portabara', 'bruto', 'negromante'], vita: 0.883, danno: 1.09 },
          { nemici: ['spettro', 'spettro', 'scheletro'], vita: 1.72, danno: 1 },
        ] },
        { torre: { vita: 1.25, danno: 1.2 }, gruppi: [
          { nemici: ['portabara', 'scheletro', 'arciere', 'negromante'], vita: 0.866, danno: 0.906 },
          { nemici: ['bruto', 'scheletro', 'bruto'], vita: 0.923, danno: 0.972 },
          { nemici: ['scheletro', 'bruto', 'scheletro', 'negromante'], vita: 0.904, danno: 0.837 },
          { nemici: ['portabara', 'bruto', 'arciere'], vita: 0.883, danno: 1.07 },
          { nemici: ['bruto', 'spettro', 'negromante'], vita: 1.21, danno: 1.17 },
          { nemici: ['portabara', 'scheletro', 'arciere', 'arciere'], vita: 0.905, danno: 0.805 },
        ] },
        // raro: la ricompensa è un buff raro e da qui in poi si riparte dal piano 6.
        // recupero: parte della vita ripresa a fine piano, anche da chi è caduto (al posto dei valori in "generali")
        { raro: true, recupero: 1, gruppi: [
          { nemici: ['guardiano'],                         vita: 0.95, danno: 1.0 },
        ] },
        { torre: { vita: 1.56, danno: 1.44 }, gruppi: [
          { nemici: ['portabara', 'scheletro', 'negromante', 'scheletro'], vita: 1.01, danno: 1.08 },
          { nemici: ['bruto', 'scheletro', 'arciere', 'negromante'], vita: 1.2, danno: 0.932 },
          { nemici: ['portabara', 'spettro', 'negromante', 'spettro'], vita: 1.1, danno: 1.15 },
          { nemici: ['portabara', 'arciere', 'arciere', 'negromante'], vita: 1.14, danno: 1.01 },
        ] },
        { torre: { vita: 1.33, danno: 1.28 }, gruppi: [
          { nemici: ['bruto', 'bruto', 'spettro', 'negromante'], vita: 1.18, danno: 0.972 },
          { nemici: ['portabara', 'negromante', 'arciere', 'bruto'], vita: 1.09, danno: 1.02 },
          { nemici: ['scheletro', 'scheletro', 'scheletro', 'negromante'], vita: 1.61, danno: 1.03 },
          { nemici: ['portabara', 'spettro', 'negromante', 'spettro'], vita: 1.3, danno: 1.18 },
        ] },
        { torre: { vita: 1.34, danno: 1.31 }, gruppi: [
          { nemici: ['portabara', 'bruto', 'negromante', 'bruto'], vita: 1.05, danno: 1.08 },
          { nemici: ['bruto', 'bruto', 'negromante', 'spettro'], vita: 1.35, danno: 1.03 },
          { nemici: ['portabara', 'spettro', 'bruto', 'arciere'], vita: 1.28, danno: 1.02 },
          { nemici: ['portabara', 'scheletro', 'negromante', 'spettro'], vita: 1.43, danno: 1.21 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['re'],                                vita: 1.0, danno: 1.0 },
        ] },
      ],
    },
    // Si affronta con la Sacerdotessa. Meccanica: il calore, che cresce da solo e che Freccia gelida abbassa
    fucina: {
      dopo: 'cripta', forza: { vita: 1.12, danno: 1.12 }, capo: 'colosso', livelloMassimo: 5, materiali: { medaglie: 4, pergamene: 2 }, fissi: 2, colore: '#8c3a26', oroOndata: 14, oroPiani: [8, 9, 10, 11, 20, 12, 13, 14, 0, 40],
      piani: [
        { torre: { vita: 1.2, danno: 1.2 }, gruppi: [
          { nemici: ['automa', 'scintilla', 'automa'], vita: 1.32, danno: 0.997 },
          { nemici: ['martello', 'automa', 'oliatrice'], vita: 1.08, danno: 1.02 },
          { nemici: ['scintilla', 'scintilla', 'polveriera'], vita: 1.86, danno: 1.1 },
          { nemici: ['fornace', 'automa', 'scintilla'], vita: 1.13, danno: 0.989 },
        ] },
        { torre: { vita: 1.3, danno: 1.25 }, gruppi: [
          { nemici: ['incudine', 'martello', 'scintilla'], vita: 1.28, danno: 1.41 },
          { nemici: ['fornace', 'scintilla', 'oliatrice'], vita: 1.96, danno: 1.48 },
          { nemici: ['automa', 'mantice', 'automa', 'polveriera'], vita: 1.52, danno: 1.1 },
          { nemici: ['martello', 'automa', 'oliatrice'], vita: 1.64, danno: 1.4 },
        ] },
        { torre: { vita: 1.3, danno: 1.25 }, gruppi: [
          { nemici: ['incudine', 'fornace', 'oliatrice'], vita: 1.61, danno: 1.85 },
          { nemici: ['scintilla', 'fornace', 'scintilla', 'polveriera'], vita: 1.91, danno: 1.28 },
          { nemici: ['martello', 'mantice', 'automa', 'oliatrice'], vita: 1.55, danno: 1.27 },
          { nemici: ['incudine', 'automa', 'automa', 'scintilla'], vita: 1.4, danno: 1.27 },
        ] },
        { torre: { vita: 1.3, danno: 1.25 }, gruppi: [
          { nemici: ['incudine', 'martello', 'fornace', 'oliatrice'], vita: 1.41, danno: 1.46 },
          { nemici: ['scintilla', 'mantice', 'fornace', 'polveriera'], vita: 2.2, danno: 1.49 },
          { nemici: ['fornace', 'fornace', 'oliatrice'], vita: 2.23, danno: 1.92 },
          { nemici: ['incudine', 'scintilla', 'martello', 'oliatrice'], vita: 1.65, danno: 1.5 },
        ] },
        { raro: true, recupero: 1, gruppi: [
          { nemici: ['capomastro'],                        vita: 1.0, danno: 1.0 },
        ] },
        { torre: { vita: 1.54, danno: 1.54 }, gruppi: [
          { nemici: ['incudine', 'fornace', 'mantice', 'oliatrice'], vita: 1.98, danno: 1.9 },
          { nemici: ['martello', 'automa', 'polveriera', 'oliatrice'], vita: 2.5, danno: 1.76 },
          { nemici: ['incudine', 'scintilla', 'automa', 'oliatrice'], vita: 2.31, danno: 1.87 },
          { nemici: ['fornace', 'martello', 'scintilla', 'polveriera'], vita: 2.23, danno: 1.66 },
        ] },
        { torre: { vita: 1.44, danno: 1.42 }, gruppi: [
          { nemici: ['incudine', 'martello', 'mantice', 'oliatrice'], vita: 2.03, danno: 1.83 },
          { nemici: ['scintilla', 'scintilla', 'polveriera', 'oliatrice'], vita: 4.06, danno: 1.88 },
          { nemici: ['incudine', 'fornace', 'automa', 'fornace'], vita: 1.75, danno: 1.68 },
          { nemici: ['automa', 'mantice', 'polveriera', 'oliatrice'], vita: 3.27, danno: 1.89 },
        ] },
        { torre: { vita: 1.35, danno: 1.33 }, gruppi: [
          { nemici: ['incudine', 'fornace', 'fornace', 'oliatrice'], vita: 2.48, danno: 2.1 },
          { nemici: ['martello', 'martello', 'mantice', 'oliatrice'], vita: 2.83, danno: 1.95 },
          { nemici: ['incudine', 'scintilla', 'polveriera', 'oliatrice'], vita: 3.58, danno: 2.31 },
          { nemici: ['incudine', 'automa', 'fornace', 'oliatrice'], vita: 2.7, danno: 2.12 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['colosso'],                           vita: 1.0, danno: 1.0 },
        ] },
      ],
    },
    // Si affronta con il Guardiano di pietra. Meccanica: il favore del pubblico, che premia le combo e punisce chi si ripete
    arena: {
      dopo: 'fucina', forza: { vita: 1.13, danno: 1.13 }, capo: 'campionessa', livelloMassimo: 10, materiali: { medaglie: 12, pergamene: 12 }, fissi: 4, colore: '#a8752a', pubblico: true, oroOndata: 20, oroPiani: [12, 13, 14, 16, 30, 17, 18, 20, 0, 55],
      piani: [
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['gladiatore', 'araldo', 'reziario'], vita: 1.86, danno: 1.21 },
          { nemici: ['reziario', 'gladiatore', 'medica'], vita: 1.8, danno: 1.2 },
          { nemici: ['leonessa', 'leonessa', 'mangiafuoco'], vita: 1.88, danno: 0.956 },
          { nemici: ['mirmillone', 'araldo', 'gladiatore'], vita: 1.16, danno: 1.18 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['gladiatore', 'reziario', 'medica'], vita: 2.2, danno: 1.59 },
          { nemici: ['mirmillone', 'leonessa', 'scudiera'], vita: 1.24, danno: 1.42 },
          { nemici: ['gladiatore', 'gladiatore', 'leonessa'], vita: 1.93, danno: 1.3 },
          { nemici: ['reziario', 'mangiafuoco', 'araldo', 'medica'], vita: 1.95, danno: 1.32 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['mirmillone', 'reziario', 'medica'], vita: 1.74, danno: 1.73 },
          { nemici: ['scudiera', 'leonessa', 'araldo', 'gladiatore'], vita: 1.78, danno: 1.26 },
          { nemici: ['mirmillone', 'mangiafuoco', 'medica'], vita: 1.76, danno: 1.75 },
          { nemici: ['leonessa', 'reziario', 'leonessa', 'scudiera'], vita: 1.74, danno: 1.12 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['mirmillone', 'mangiafuoco', 'medica', 'araldo'], vita: 1.87, danno: 1.46 },
          { nemici: ['gladiatore', 'reziario', 'leonessa', 'medica'], vita: 2.42, danno: 1.24 },
          { nemici: ['mirmillone', 'scudiera', 'reziario', 'gladiatore'], vita: 1.45, danno: 1.28 },
          { nemici: ['scudiera', 'gladiatore', 'araldo', 'medica'], vita: 2.27, danno: 1.53 },
        ] },
        { raro: true, recupero: 1, gruppi: [
          { nemici: ['beniamino'],                                      vita: 1.0, danno: 1.0, favore: -1 },
        ] },
        { torre: { vita: 1.65, danno: 1.61 }, gruppi: [
          { nemici: ['mirmillone', 'leonessa', 'araldo', 'medica'], vita: 1.94, danno: 1.62 },
          { nemici: ['gladiatore', 'reziario', 'mangiafuoco', 'medica'], vita: 2.51, danno: 1.62 },
          { nemici: ['scudiera', 'leonessa', 'leonessa', 'medica'], vita: 2.33, danno: 1.5 },
          { nemici: ['mirmillone', 'gladiatore', 'scudiera', 'reziario'], vita: 1.5, danno: 1.54 },
        ] },
        { torre: { vita: 1.77, danno: 1.67 }, gruppi: [
          { nemici: ['mirmillone', 'araldo', 'mangiafuoco', 'medica'], vita: 2.22, danno: 1.82 },
          { nemici: ['scudiera', 'leonessa', 'gladiatore', 'medica'], vita: 2.51, danno: 1.62 },
          { nemici: ['mirmillone', 'reziario', 'leonessa', 'medica'], vita: 2.08, danno: 1.55 },
          { nemici: ['gladiatore', 'gladiatore', 'araldo', 'scudiera'], vita: 2.42, danno: 1.72 },
        ] },
        { torre: { vita: 1.79, danno: 1.71 }, gruppi: [
          { nemici: ['mirmillone', 'scudiera', 'mangiafuoco', 'medica'], vita: 2, danno: 1.84 },
          { nemici: ['mirmillone', 'gladiatore', 'leonessa', 'medica'], vita: 2.13, danno: 1.58 },
          { nemici: ['scudiera', 'leonessa', 'leonessa', 'medica'], vita: 2.86, danno: 1.61 },
          { nemici: ['mirmillone', 'reziario', 'mangiafuoco', 'medica'], vita: 2.21, danno: 1.75 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['campionessa'],                                    vita: 1.0, danno: 1.0 },
        ] },
      ],
    },
    // Si affronta dopo la forgia. Meccanica: il vetro addosso ai nemici, che solo i critici rompono
    castello: {
      dopo: 'arena', forza: { vita: 1.18, danno: 1.18 }, capo: 'regina', livelloMassimo: 10, materiali: { medaglie: 16, pergamene: 16 }, fissi: 4, colore: '#3f7fae', oroOndata: 22, oroPiani: [16, 17, 18, 20, 40, 22, 23, 25, 0, 70],
      piani: [
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['paggio', 'paggio', 'coppiera'], vita: 1.66, danno: 1.4 },
          { nemici: ['lanciere', 'paggio', 'damigella'], vita: 1.47, danno: 1.24 },
          { nemici: ['specchiera', 'lanciere', 'paggio'], vita: 1.45, danno: 1.3 },
          { nemici: ['armatura', 'paggio', 'coppiera'], vita: 1.57, danno: 1.38 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['paggio', 'paggio', 'lanciere', 'coppiera'], vita: 1.37, danno: 1.36 },
          { nemici: ['armatura', 'specchiera', 'damigella'], vita: 1.89, danno: 1.68 },
          { nemici: ['lanciere', 'vetraia', 'coppiera'], vita: 1.91, danno: 2.09 },
          { nemici: ['paggio', 'specchiera', 'damigella'], vita: 2, danno: 1.71 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['lanciere', 'lanciere', 'coppiera'], vita: 1.86, danno: 1.9 },
          { nemici: ['armatura', 'vetraia', 'damigella'], vita: 2.15, danno: 1.89 },
          { nemici: ['paggio', 'lanciere', 'specchiera', 'coppiera'], vita: 1.56, danno: 1.44 },
          { nemici: ['armatura', 'paggio', 'coppiera'], vita: 2.1, danno: 1.9 },
        ] },
        { torre: { vita: 1.4, danno: 1.4 }, gruppi: [
          { nemici: ['armatura', 'paggio', 'damigella', 'coppiera'], vita: 1.84, danno: 1.64 },
          { nemici: ['lanciere', 'vetraia', 'damigella', 'paggio'], vita: 1.76, danno: 1.66 },
          { nemici: ['lanciere', 'specchiera', 'lanciere', 'coppiera'], vita: 1.66, danno: 1.69 },
          { nemici: ['armatura', 'lanciere', 'vetraia'], vita: 2.15, danno: 2.26 },
        ] },
        { raro: true, gruppi: [
          { nemici: ['mastro'],                                    vita: 1, danno: 1 },
        ] },
        { torre: { vita: 2.12, danno: 2.07 }, gruppi: [
          { nemici: ['armatura', 'vetraia', 'paggio', 'coppiera'], vita: 2.19, danno: 2.1 },
          { nemici: ['lanciere', 'lanciere', 'damigella', 'coppiera'], vita: 1.97, danno: 1.9 },
          { nemici: ['armatura', 'specchiera', 'damigella', 'coppiera'], vita: 2.22, danno: 1.94 },
          { nemici: ['lanciere', 'vetraia', 'lanciere', 'coppiera'], vita: 1.98, danno: 2.1 },
        ] },
        { torre: { vita: 2.36, danno: 2.18 }, gruppi: [
          { nemici: ['armatura', 'lanciere', 'damigella', 'coppiera'], vita: 2.01, danno: 1.82 },
          { nemici: ['armatura', 'vetraia', 'lanciere', 'coppiera'], vita: 2.02, danno: 2.01 },
          { nemici: ['specchiera', 'lanciere', 'damigella', 'vetraia'], vita: 2.1, danno: 1.9 },
          { nemici: ['paggio', 'lanciere', 'lanciere', 'coppiera'], vita: 1.9, danno: 1.86 },
        ] },
        { torre: { vita: 2.52, danno: 2.52 }, gruppi: [
          { nemici: ['armatura', 'vetraia', 'damigella', 'coppiera'], vita: 2.47, danno: 2.19 },
          { nemici: ['armatura', 'lanciere', 'lanciere', 'coppiera'], vita: 2.02, danno: 2 },
          { nemici: ['armatura', 'specchiera', 'damigella', 'coppiera'], vita: 2.43, danno: 2.05 },
          { nemici: ['lanciere', 'vetraia', 'specchiera', 'coppiera'], vita: 2.37, danno: 2.29 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['regina'],                                    vita: 1, danno: 1 },
        ] },
      ],
    },
    // Meccanica: gli scudi, che cedono solo a una mossa sola, e un guardiano da finire con un colpo enorme
    osservatorio: {
      dopo: 'castello', forza: { vita: 1.2, danno: 1.2 }, capo: 'astronoma', strade: true, livelloMassimo: 15, materiali: { medaglie: 40, pergamene: 40 }, fissi: 10, colore: '#b8862a', oroOndata: 36, oroPiani: [20, 21, 22, 25, 50, 27, 28, 31, 0, 85],
      piani: [
        { torre: { vita: 1.25, danno: 1.25 }, gruppi: [
          { nemici: ['apprendista', 'apprendista', 'apprendista', 'lunaria'], vita: 1.4, danno: 1.41 },
          { nemici: ['apprendista', 'cometa', 'apprendista', 'apprendista'], vita: 1.45, danno: 1.28 },
          { nemici: ['guardastelle', 'apprendista', 'apprendista', 'lunaria'], vita: 1.25, danno: 1.47 },
          { nemici: ['planetario', 'apprendista', 'apprendista', 'cometa'], vita: 1.08, danno: 1.37 },
        ] },
        { torre: { vita: 1.15, danno: 1.12 }, gruppi: [
          { nemici: ['apprendista', 'apprendista', 'cometa', 'lunaria'], vita: 1.93, danno: 1.77 },
          { nemici: ['astrolabio', 'apprendista', 'apprendista', 'lunaria'], vita: 1.34, danno: 1.84 },
          { nemici: ['planetario', 'guardastelle', 'lustralenti', 'apprendista'], vita: 1.24, danno: 2.05 },
          { nemici: ['apprendista', 'guardastelle', 'apprendista', 'cometa'], vita: 1.69, danno: 1.7 },
        ] },
        { torre: { vita: 1.15, danno: 1.12 }, gruppi: [
          { nemici: ['guardastelle', 'apprendista', 'guardastelle', 'lunaria'], vita: 1.66, danno: 1.98 },
          { nemici: ['planetario', 'astrolabio', 'lustralenti', 'apprendista'], vita: 1.19, danno: 2.04 },
          { nemici: ['apprendista', 'cometa', 'guardastelle', 'apprendista', 'lunaria'], vita: 1.56, danno: 1.46 },
          { nemici: ['planetario', 'lustralenti', 'cometa', 'apprendista'], vita: 1.57, danno: 1.95 },
        ] },
        { torre: { vita: 1.15, danno: 1.12 }, gruppi: [
          { nemici: ['planetario', 'apprendista', 'cometa', 'apprendista', 'lunaria'], vita: 1.43, danno: 1.59 },
          { nemici: ['guardastelle', 'lustralenti', 'apprendista', 'apprendista', 'lunaria'], vita: 1.58, danno: 1.7 },
          { nemici: ['planetario', 'cometa', 'guardastelle', 'apprendista'], vita: 1.56, danno: 1.96 },
          { nemici: ['astrolabio', 'guardastelle', 'apprendista', 'cometa', 'lunaria'], vita: 1.29, danno: 1.58 },
        ] },
        { raro: true, gruppi: [
          { nemici: ['orologiaio'], vita: 1, danno: 1 },
        ] },
        { torre: { vita: 1.15, danno: 1.15 }, gruppi: [
          { nemici: ['planetario', 'astrolabio', 'lustralenti', 'apprendista', 'lunaria'], vita: 1.45, danno: 2.12 },
          { nemici: ['guardastelle', 'cometa', 'guardastelle', 'apprendista', 'lunaria'], vita: 1.99, danno: 1.89 },
          { nemici: ['planetario', 'apprendista', 'cometa', 'astrolabio', 'lunaria'], vita: 1.51, danno: 1.92 },
          { nemici: ['guardastelle', 'lustralenti', 'apprendista', 'guardastelle', 'lunaria'], vita: 1.9, danno: 2.09 },
        ] },
        { torre: { vita: 1.15, danno: 1.15 }, gruppi: [
          { nemici: ['planetario', 'astrolabio', 'apprendista', 'apprendista', 'lunaria'], vita: 1.57, danno: 1.98 },
          { nemici: ['guardastelle', 'lustralenti', 'astrolabio', 'apprendista', 'lunaria'], vita: 1.74, danno: 2.09 },
          { nemici: ['planetario', 'cometa', 'guardastelle', 'cometa', 'lunaria'], vita: 1.92, danno: 1.95 },
          { nemici: ['apprendista', 'guardastelle', 'guardastelle', 'apprendista', 'lunaria'], vita: 2.06, danno: 1.95 },
        ] },
        { torre: { vita: 1.08, danno: 1.08 }, gruppi: [
          { nemici: ['planetario', 'astrolabio', 'lustralenti', 'astrolabio', 'lunaria'], vita: 1.52, danno: 2.18 },
          { nemici: ['planetario', 'guardastelle', 'guardastelle', 'guardastelle', 'lunaria'], vita: 1.84, danno: 2.14 },
          { nemici: ['cometa', 'astrolabio', 'guardastelle', 'apprendista', 'lunaria'], vita: 2.1, danno: 1.88 },
          { nemici: ['planetario', 'lustralenti', 'cometa', 'guardastelle', 'lunaria'], vita: 2.14, danno: 2.13 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['astronoma'], vita: 1, danno: 1 },
        ] },
      ],
    },
    // camerino: i piani prima dei quali si possono cambiare gli effetti dei critici
    teatro: {
      dopo: 'osservatorio', forza: { vita: 1.2, danno: 1.2 }, capo: 'impresario', livelloMassimo: 20, materiali: { medaglie: 80, pergamene: 100 }, fissi: 25, colore: '#c0953a', oroOndata: 40, oroPiani: [32, 34, 36, 40, 80, 44, 46, 50, 0, 140],
      camerino: [4, 7, 10],
      piani: [
        { torre: { vita: 1.25, danno: 1.22 }, gruppi: [
          { nemici: ['comparsa', 'comparsa', 'comparsa', 'rammendatrice'], vita: 0.779, danno: 0.687 },
          { nemici: ['comparsa', 'maschera', 'comparsa', 'prestigiatore'], vita: 0.652, danno: 0.646 },
          { nemici: ['buttafuori', 'comparsa', 'truccatrice', 'comparsa'], vita: 0.574, danno: 0.696 },
          { nemici: ['maschera', 'comparsa', 'comparsa', 'rammendatrice'], vita: 0.64, danno: 0.681 },
        ] },
        { torre: { vita: 1.25, danno: 1.22 }, gruppi: [
          { nemici: ['buttafuori', 'comparsa', 'truccatrice', 'rammendatrice'], vita: 0.597, danno: 0.747 },
          { nemici: ['maschera', 'comparsa', 'comparsa', 'prestigiatore'], vita: 0.665, danno: 0.652 },
          { nemici: ['macchinista', 'comparsa', 'comparsa', 'rammendatrice'], vita: 0.613, danno: 0.721 },
          { nemici: ['buttafuori', 'comparsa', 'comparsa', 'comparsa'], vita: 0.603, danno: 0.687 },
        ] },
        { torre: { vita: 1.25, danno: 1.22 }, gruppi: [
          { nemici: ['schermidore', 'comparsa', 'comparsa', 'rammendatrice'], vita: 0.628, danno: 0.537 },
          { nemici: ['buttafuori', 'macchinista', 'truccatrice', 'comparsa'], vita: 0.477, danno: 0.586 },
          { nemici: ['schermidore', 'truccatrice', 'prestigiatore', 'comparsa'], vita: 0.619, danno: 0.521 },
          { nemici: ['buttafuori', 'maschera', 'truccatrice', 'rammendatrice'], vita: 0.509, danno: 0.594 },
        ] },
        { torre: { vita: 1.25, danno: 1.22 }, gruppi: [
          { nemici: ['buttafuori', 'schermidore', 'truccatrice', 'comparsa', 'rammendatrice'], vita: 0.512, danno: 0.555 },
          { nemici: ['maschera', 'macchinista', 'prestigiatore', 'rammendatrice'], vita: 0.644, danno: 0.705 },
          { nemici: ['schermidore', 'schermidore', 'comparsa', 'rammendatrice'], vita: 0.624, danno: 0.635 },
          { nemici: ['buttafuori', 'comparsa', 'truccatrice', 'comparsa', 'prestigiatore'], vita: 0.603, danno: 0.547 },
        ] },
        { raro: true, gruppi: [
          { nemici: ['suggeritore'], vita: 1, danno: 1 },
        ] },
        { torre: { vita: 1.25, danno: 1.25 }, gruppi: [
          { nemici: ['buttafuori', 'maschera', 'maschera', 'truccatrice', 'rammendatrice'], vita: 0.609, danno: 0.721 },
          { nemici: ['schermidore', 'macchinista', 'comparsa', 'prestigiatore', 'rammendatrice'], vita: 0.699, danno: 0.692 },
          { nemici: ['buttafuori', 'comparsa', 'comparsa', 'truccatrice', 'rammendatrice'], vita: 0.775, danno: 0.732 },
          { nemici: ['schermidore', 'maschera', 'comparsa', 'prestigiatore', 'rammendatrice'], vita: 0.732, danno: 0.668 },
        ] },
        { torre: { vita: 1.25, danno: 1.25 }, gruppi: [
          { nemici: ['buttafuori', 'comparsa', 'comparsa', 'truccatrice', 'prestigiatore'], vita: 0.84, danno: 0.754 },
          { nemici: ['buttafuori', 'schermidore', 'schermidore', 'truccatrice', 'rammendatrice'], vita: 0.626, danno: 0.741 },
          { nemici: ['macchinista', 'maschera', 'truccatrice', 'prestigiatore', 'rammendatrice'], vita: 0.747, danno: 0.778 },
          { nemici: ['maschera', 'comparsa', 'schermidore', 'comparsa', 'rammendatrice'], vita: 0.76, danno: 0.717 },
        ] },
        { torre: { vita: 1.3, danno: 1.3 }, gruppi: [
          { nemici: ['buttafuori', 'maschera', 'schermidore', 'truccatrice', 'rammendatrice'], vita: 0.763, danno: 0.813 },
          { nemici: ['buttafuori', 'macchinista', 'maschera', 'prestigiatore', 'rammendatrice'], vita: 0.781, danno: 0.85 },
          { nemici: ['schermidore', 'truccatrice', 'schermidore', 'prestigiatore', 'rammendatrice'], vita: 0.893, danno: 0.768 },
          { nemici: ['buttafuori', 'maschera', 'truccatrice', 'prestigiatore', 'rammendatrice'], vita: 0.895, danno: 0.841 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['impresario'], vita: 1, danno: 1 },
        ] },
      ],
    },
    // leggi, in un piano: quali possono uscire lì
    tribunale: {
      dopo: 'teatro', capo: 'giudice', livelloMassimo: 25, materiali: { medaglie: 160, pergamene: 200 }, fissi: 55, colore: '#8c1f2a', oroOndata: 40, oroPiani: [140, 150, 160, 180, 360, 200, 220, 240, 0, 700],
      piani: [
        { torre: { vita: 1.2, danno: 1.2 }, leggi: ['silenzio', 'puntualita', 'parita'], gruppi: [
          { nemici: ['giurato', 'giurato', 'giurato', 'garante'], vita: 0.786, danno: 0.724 },
          { nemici: ['giurato', 'usciere', 'giurato', 'testimone'], vita: 0.618, danno: 0.688 },
          { nemici: ['gendarme', 'giurato', 'testimone', 'giurato'], vita: 0.676, danno: 0.736 },
          { nemici: ['giurato', 'giurato', 'testimone', 'garante'], vita: 0.821, danno: 0.737 },
        ] },
        { torre: { vita: 1.2, danno: 1.2 }, leggi: ['silenzio', 'puntualita', 'parita'], gruppi: [
          { nemici: ['gendarme', 'testimone', 'giurato', 'garante'], vita: 0.813, danno: 0.817 },
          { nemici: ['usciere', 'giurato', 'giurato', 'garante'], vita: 0.712, danno: 0.747 },
          { nemici: ['gendarme', 'testimone', 'usciere', 'giurato'], vita: 0.628, danno: 0.759 },
          { nemici: ['giurato', 'giurato', 'giurato', 'scrivano'], vita: 0.806, danno: 0.76 },
        ] },
        { torre: { vita: 1.2, danno: 1.2 }, leggi: ['silenzio', 'parita', 'omerta', 'ozio'], gruppi: [
          { nemici: ['gendarme', 'usciere', 'testimone', 'garante'], vita: 0.672, danno: 0.708 },
          { nemici: ['scrivano', 'giurato', 'giurato', 'garante'], vita: 0.881, danno: 0.709 },
          { nemici: ['gendarme', 'boia', 'giurato', 'giurato'], vita: 0.56, danno: 0.686 },
          { nemici: ['testimone', 'testimone', 'usciere', 'garante'], vita: 0.763, danno: 0.677 },
        ] },
        { torre: { vita: 1.2, danno: 1.2 }, leggi: ['silenzio', 'parita', 'omerta', 'ozio'], gruppi: [
          { nemici: ['gendarme', 'boia', 'testimone', 'garante'], vita: 0.632, danno: 0.715 },
          { nemici: ['scrivano', 'usciere', 'giurato', 'garante'], vita: 0.741, danno: 0.671 },
          { nemici: ['gendarme', 'usciere', 'giurato', 'testimone', 'garante'], vita: 0.571, danno: 0.525 },
          { nemici: ['giurato', 'testimone', 'giurato', 'scrivano', 'garante'], vita: 0.734, danno: 0.534 },
        ] },
        { raro: true, gruppi: [
          { nemici: ['avvocato'], vita: 1, danno: 1 },
        ] },
        { torre: { vita: 1.25, danno: 1.25 }, leggi: ['parita', 'omerta', 'ozio', 'austerita'], gruppi: [
          { nemici: ['gendarme', 'usciere', 'usciere', 'testimone', 'garante'], vita: 0.681, danno: 0.734 },
          { nemici: ['boia', 'scrivano', 'giurato', 'giurato', 'garante'], vita: 0.759, danno: 0.767 },
          { nemici: ['gendarme', 'giurato', 'giurato', 'testimone', 'garante'], vita: 0.905, danno: 0.743 },
          { nemici: ['gendarme', 'scrivano', 'usciere', 'giurato', 'garante'], vita: 0.765, danno: 0.774 },
        ] },
        { torre: { vita: 1.12, danno: 1.12 }, leggi: ['parita', 'omerta', 'ozio', 'austerita'], gruppi: [
          { nemici: ['gendarme', 'boia', 'testimone', 'usciere', 'garante'], vita: 0.755, danno: 0.797 },
          { nemici: ['boia', 'scrivano', 'giurato', 'testimone', 'garante'], vita: 0.924, danno: 0.811 },
          { nemici: ['gendarme', 'usciere', 'testimone', 'giurato', 'garante'], vita: 0.92, danno: 0.768 },
          { nemici: ['gendarme', 'usciere', 'scrivano', 'giurato', 'garante'], vita: 0.905, danno: 0.806 },
        ] },
        { torre: { vita: 1.2, danno: 1.2 }, leggi: ['parita', 'omerta', 'ozio', 'austerita'], gruppi: [
          { nemici: ['gendarme', 'boia', 'boia', 'testimone', 'garante'], vita: 0.84, danno: 0.906 },
          { nemici: ['gendarme', 'usciere', 'boia', 'scrivano', 'garante'], vita: 0.881, danno: 0.91 },
          { nemici: ['usciere', 'usciere', 'testimone', 'giurato', 'garante'], vita: 1.02, danno: 0.79 },
          { nemici: ['gendarme', 'boia', 'testimone', 'scrivano', 'garante'], vita: 1.02, danno: 0.932 },
        ] },
        { riposo: true },
        { gruppi: [
          { nemici: ['giudice'], vita: 1, danno: 1 },
        ] },
      ],
    },
    // Due squadre. mete: al posto dei gruppi, quelli della prima e della seconda metà del piano; stagioni: come si chiamano le due metà. faseDue: il boss comincia già dalla seconda fase
    giardino: {
      dopo: 'tribunale', capo: 'giardiniera', stagioni: ['estate', 'inverno'], regoleMete: ['immuni', 'link'], gusciMete: [0], livelloMassimo: 30, materiali: { medaglie: 320, pergamene: 400 }, fissi: 120, colore: '#4f8a5a', oroOndata: 40, oroPiani: [230, 245, 260, 290, 580, 320, 350, 390, 0, 1150],
      piani: [
        { mete: [[
            { nemici: ['rovo', 'rovo', 'nutrice'], vita: 0.931, danno: 0.836 },
            { nemici: ['girasole', 'vespa', 'rovo'], vita: 0.759, danno: 0.75 },
            { nemici: ['zucca', 'vespa', 'rovo'], vita: 0.749, danno: 0.774 },
            { nemici: ['girasole', 'rovo', 'nutrice'], vita: 0.772, danno: 0.846 },
          ], [
            { nemici: ['lupo', 'lupo', 'civetta'], vita: 0.934, danno: 0.738 },
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo'], vita: 0.759, danno: 0.809 },
            { nemici: ['ghiacciolo', 'lupo', 'civetta'], vita: 1.08, danno: 0.819 },
            { nemici: ['pupazzo', 'lupo', 'ghiacciolo'], vita: 0.759, danno: 0.809 },
          ]] },
        { mete: [[
            { nemici: ['rovo', 'rovo', 'nutrice'], vita: 1.08, danno: 0.971 },
            { nemici: ['zucca', 'vespa', 'girasole'], vita: 0.745, danno: 0.909 },
            { nemici: ['vespa', 'rovo', 'nutrice'], vita: 1.28, danno: 0.876 },
            { nemici: ['zucca', 'rovo', 'vespa'], vita: 0.868, danno: 0.9 },
            { nemici: ['zucca', 'girasole', 'nutrice'], vita: 0.755, danno: 1.03 },
          ], [
            { nemici: ['lupo', 'lupo', 'civetta'], vita: 0.988, danno: 0.769 },
            { nemici: ['pupazzo', 'ghiacciolo', 'civetta'], vita: 0.939, danno: 0.964 },
            { nemici: ['ghiacciolo', 'lupo', 'lupo'], vita: 0.949, danno: 0.757 },
            { nemici: ['pupazzo', 'lupo', 'civetta'], vita: 0.83, danno: 0.857 },
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo'], vita: 0.802, danno: 0.843 },
          ]] },
        { mete: [[
            { nemici: ['zucca', 'girasole', 'vespa', 'nutrice'], vita: 0.763, danno: 0.83 },
            { nemici: ['vespa', 'vespa', 'rovo', 'nutrice'], vita: 1.17, danno: 0.741 },
            { nemici: ['zucca', 'girasole', 'girasole', 'vespa'], vita: 0.621, danno: 0.826 },
            { nemici: ['zucca', 'rovo', 'girasole', 'nutrice'], vita: 0.698, danno: 0.901 },
          ], [
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo', 'civetta'], vita: 0.882, danno: 0.807 },
            { nemici: ['ghiacciolo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.14, danno: 0.804 },
            { nemici: ['pupazzo', 'ghiacciolo', 'ghiacciolo', 'lupo'], vita: 0.858, danno: 0.797 },
            { nemici: ['pupazzo', 'lupo', 'lupo', 'civetta'], vita: 0.805, danno: 0.744 },
          ]] },
        { mete: [[
            { nemici: ['zucca', 'girasole', 'vespa', 'nutrice'], vita: 0.805, danno: 0.876 },
            { nemici: ['vespa', 'vespa', 'rovo', 'nutrice'], vita: 1.24, danno: 0.782 },
            { nemici: ['zucca', 'girasole', 'girasole', 'vespa'], vita: 0.655, danno: 0.872 },
            { nemici: ['zucca', 'rovo', 'girasole', 'nutrice'], vita: 0.737, danno: 0.951 },
          ], [
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo', 'civetta'], vita: 0.931, danno: 0.852 },
            { nemici: ['ghiacciolo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.21, danno: 0.849 },
            { nemici: ['pupazzo', 'ghiacciolo', 'ghiacciolo', 'lupo'], vita: 0.905, danno: 0.841 },
            { nemici: ['pupazzo', 'lupo', 'lupo', 'civetta'], vita: 0.849, danno: 0.786 },
          ]] },
        { raro: true, mete: [[{ nemici: ['spaventapasseri'], vita: 0.84, danno: 0.86 }], [{ nemici: ['orso'], vita: 1.25, danno: 1.3 }]] },
        { mete: [[
            { nemici: ['zucca', 'girasole', 'vespa', 'nutrice'], vita: 0.89, danno: 0.968 },
            { nemici: ['vespa', 'vespa', 'rovo', 'nutrice'], vita: 1.37, danno: 0.864 },
            { nemici: ['zucca', 'girasole', 'girasole', 'nutrice'], vita: 0.731, danno: 1.06 },
            { nemici: ['zucca', 'rovo', 'girasole', 'nutrice'], vita: 0.814, danno: 1.05 },
          ], [
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.03, danno: 0.942 },
            { nemici: ['ghiacciolo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.33, danno: 0.938 },
            { nemici: ['pupazzo', 'ghiacciolo', 'ghiacciolo', 'civetta'], vita: 1.14, danno: 1.03 },
            { nemici: ['pupazzo', 'lupo', 'lupo', 'civetta'], vita: 0.939, danno: 0.869 },
          ]] },
        { mete: [[
            { nemici: ['zucca', 'girasole', 'vespa', 'nutrice'], vita: 0.95, danno: 1.03 },
            { nemici: ['vespa', 'vespa', 'rovo', 'nutrice'], vita: 1.46, danno: 0.922 },
            { nemici: ['zucca', 'girasole', 'girasole', 'nutrice'], vita: 0.78, danno: 1.13 },
            { nemici: ['zucca', 'rovo', 'girasole', 'nutrice'], vita: 0.869, danno: 1.12 },
          ], [
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.1, danno: 1 },
            { nemici: ['ghiacciolo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.42, danno: 1 },
            { nemici: ['pupazzo', 'ghiacciolo', 'ghiacciolo', 'civetta'], vita: 1.21, danno: 1.1 },
            { nemici: ['pupazzo', 'lupo', 'lupo', 'civetta'], vita: 1, danno: 0.926 },
          ]] },
        { mete: [[
            { nemici: ['zucca', 'girasole', 'vespa', 'nutrice'], vita: 1.02, danno: 1.11 },
            { nemici: ['vespa', 'vespa', 'rovo', 'nutrice'], vita: 1.57, danno: 0.988 },
            { nemici: ['zucca', 'girasole', 'girasole', 'nutrice'], vita: 0.836, danno: 1.21 },
            { nemici: ['zucca', 'rovo', 'girasole', 'nutrice'], vita: 0.931, danno: 1.2 },
          ], [
            { nemici: ['pupazzo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.18, danno: 1.08 },
            { nemici: ['ghiacciolo', 'ghiacciolo', 'lupo', 'civetta'], vita: 1.52, danno: 1.07 },
            { nemici: ['pupazzo', 'ghiacciolo', 'ghiacciolo', 'civetta'], vita: 1.3, danno: 1.18 },
            { nemici: ['pupazzo', 'lupo', 'lupo', 'civetta'], vita: 1.07, danno: 0.993 },
          ]] },
        { riposo: true },
        { mete: [[{ nemici: ['giardiniera'], vita: 1.25, danno: 1.32 }], [{ nemici: ['giardiniera'], vita: 0.9, danno: 0.88, faseDue: true }]] },
      ],
    },
    // Le due squadre si pagano i desideri a vicenda. moneta: una a round. desideri: quanti punti, che parte della vita a tutti, quanta energia a tutti.
    // danno: quanto fa più male chi si affronta nella propria metà, per ogni debito, dove chi si affronta non ha i suoi conti (la "regola" dei due guardiani e della Custode). massimo: di debiti a testa.
    // barra: contro il boss ogni metà è una sua barra di vita, e le squadre si alternano
    pozzo: {
      dopo: 'giardino', capo: 'custode', stagioni: ['orlo', 'fondo'], regoleMete: ['immuni', 'link'], gusciMete: [0], livelloMassimo: 35, materiali: { medaglie: 420, pergamene: 520 }, fissi: 180, colore: '#4a7a9a', oroOndata: 40, oroPiani: [330, 350, 375, 420, 830, 460, 505, 560, 0, 1650],
      moneta: { desideri: { punti: 2, cura: 0.25, energia: 30 }, danno: 0.1, massimo: 4, auto: 0.45 },   // auto: sotto quale vita media Auto chiede una cura
      piani: [
        { mete: [[
            { nemici: ['rospo', 'rospo', 'sanguisuga'], vita: 1.12, danno: 0.877 },
            { nemici: ['secchio', 'corda', 'rospo'], vita: 0.731, danno: 0.735 },
            { nemici: ['corda', 'rospo', 'sanguisuga'], vita: 1.35, danno: 0.746 },
            { nemici: ['secchio', 'rospo', 'sanguisuga'], vita: 0.765, danno: 0.86 },
          ], [
            { nemici: ['monetine', 'monetine', 'lanterna'], vita: 1.76, danno: 0.636 },
            { nemici: ['annegato', 'monetine', 'anguilla'], vita: 0.616, danno: 0.719 },
            { nemici: ['monetine', 'anguilla', 'lanterna'], vita: 1.28, danno: 0.684 },
            { nemici: ['annegato', 'anguilla', 'lanterna'], vita: 0.637, danno: 0.829 },
          ]] },
        { mete: [[
            { nemici: ['rospo', 'rospo', 'sanguisuga'], vita: 1.31, danno: 1.02 },
            { nemici: ['secchio', 'corda', 'rospo'], vita: 0.855, danno: 0.859 },
            { nemici: ['corda', 'rospo', 'sanguisuga'], vita: 1.58, danno: 0.872 },
            { nemici: ['secchio', 'rospo', 'sanguisuga'], vita: 0.896, danno: 1 },
            { nemici: ['secchio', 'corda', 'sanguisuga'], vita: 1.02, danno: 0.857 },
          ], [
            { nemici: ['monetine', 'monetine', 'lanterna'], vita: 1.94, danno: 0.661 },
            { nemici: ['annegato', 'monetine', 'anguilla'], vita: 0.679, danno: 0.748 },
            { nemici: ['monetine', 'anguilla', 'lanterna'], vita: 1.42, danno: 0.711 },
            { nemici: ['annegato', 'anguilla', 'lanterna'], vita: 0.702, danno: 0.862 },
            { nemici: ['annegato', 'monetine', 'lanterna'], vita: 0.811, danno: 0.789 },
          ]] },
        { mete: [[
            { nemici: ['secchio', 'corda', 'rospo', 'sanguisuga'], vita: 0.93, danno: 0.808 },
            { nemici: ['corda', 'corda', 'rospo', 'sanguisuga'], vita: 1.48, danno: 0.733 },
            { nemici: ['secchio', 'corda', 'corda', 'sanguisuga'], vita: 1.04, danno: 0.725 },
            { nemici: ['secchio', 'rospo', 'rospo', 'sanguisuga'], vita: 0.845, danno: 0.913 },
          ], [
            { nemici: ['annegato', 'monetine', 'anguilla', 'lanterna'], vita: 0.904, danno: 0.705 },
            { nemici: ['monetine', 'monetine', 'anguilla', 'lanterna'], vita: 1.63, danno: 0.617 },
            { nemici: ['annegato', 'monetine', 'monetine', 'lanterna'], vita: 1.03, danno: 0.664 },
            { nemici: ['annegato', 'anguilla', 'anguilla', 'lanterna'], vita: 0.808, danno: 0.751 },
          ]] },
        { mete: [[
            { nemici: ['secchio', 'corda', 'rospo', 'sanguisuga'], vita: 0.982, danno: 0.853 },
            { nemici: ['corda', 'corda', 'rospo', 'sanguisuga'], vita: 1.56, danno: 0.774 },
            { nemici: ['secchio', 'corda', 'corda', 'sanguisuga'], vita: 1.09, danno: 0.765 },
            { nemici: ['secchio', 'rospo', 'rospo', 'sanguisuga'], vita: 0.892, danno: 0.964 },
          ], [
            { nemici: ['annegato', 'monetine', 'anguilla', 'lanterna'], vita: 0.946, danno: 0.75 },
            { nemici: ['monetine', 'monetine', 'anguilla', 'lanterna'], vita: 1.71, danno: 0.656 },
            { nemici: ['annegato', 'monetine', 'monetine', 'lanterna'], vita: 1.07, danno: 0.706 },
            { nemici: ['annegato', 'anguilla', 'anguilla', 'lanterna'], vita: 0.845, danno: 0.799 },
          ]] },
        { raro: true, mete: [[{ nemici: ['verricello'], vita: 1, danno: 1 }], [{ nemici: ['riflesso'], vita: 1, danno: 1 }]] },
        { mete: [[
            { nemici: ['secchio', 'corda', 'rospo', 'sanguisuga'], vita: 1.09, danno: 0.943 },
            { nemici: ['corda', 'corda', 'rospo', 'sanguisuga'], vita: 1.73, danno: 0.855 },
            { nemici: ['secchio', 'corda', 'corda', 'sanguisuga'], vita: 1.21, danno: 0.845 },
            { nemici: ['secchio', 'rospo', 'rospo', 'sanguisuga'], vita: 0.985, danno: 1.07 },
          ], [
            { nemici: ['annegato', 'monetine', 'anguilla', 'lanterna'], vita: 1.05, danno: 0.821 },
            { nemici: ['monetine', 'monetine', 'anguilla', 'lanterna'], vita: 1.89, danno: 0.719 },
            { nemici: ['annegato', 'monetine', 'monetine', 'lanterna'], vita: 1.19, danno: 0.773 },
            { nemici: ['annegato', 'anguilla', 'anguilla', 'lanterna'], vita: 0.939, danno: 0.875 },
          ]] },
        { mete: [[
            { nemici: ['secchio', 'corda', 'rospo', 'sanguisuga'], vita: 1.16, danno: 1.01 },
            { nemici: ['corda', 'corda', 'rospo', 'sanguisuga'], vita: 1.84, danno: 0.912 },
            { nemici: ['secchio', 'corda', 'corda', 'sanguisuga'], vita: 1.29, danno: 0.902 },
            { nemici: ['secchio', 'rospo', 'rospo', 'sanguisuga'], vita: 1.05, danno: 1.14 },
          ], [
            { nemici: ['annegato', 'monetine', 'anguilla', 'lanterna'], vita: 1.11, danno: 0.883 },
            { nemici: ['monetine', 'monetine', 'anguilla', 'lanterna'], vita: 2.01, danno: 0.773 },
            { nemici: ['annegato', 'monetine', 'monetine', 'lanterna'], vita: 1.26, danno: 0.832 },
            { nemici: ['annegato', 'anguilla', 'anguilla', 'lanterna'], vita: 0.996, danno: 0.942 },
          ]] },
        { mete: [[
            { nemici: ['secchio', 'corda', 'rospo', 'sanguisuga'], vita: 1.24, danno: 1.08 },
            { nemici: ['corda', 'corda', 'rospo', 'sanguisuga'], vita: 1.97, danno: 0.977 },
            { nemici: ['secchio', 'corda', 'corda', 'sanguisuga'], vita: 1.38, danno: 0.966 },
            { nemici: ['secchio', 'rospo', 'rospo', 'sanguisuga'], vita: 1.13, danno: 1.22 },
          ], [
            { nemici: ['annegato', 'monetine', 'anguilla', 'lanterna'], vita: 1.2, danno: 0.946 },
            { nemici: ['monetine', 'monetine', 'anguilla', 'lanterna'], vita: 2.16, danno: 0.828 },
            { nemici: ['annegato', 'monetine', 'monetine', 'lanterna'], vita: 1.36, danno: 0.891 },
            { nemici: ['annegato', 'anguilla', 'anguilla', 'lanterna'], vita: 1.07, danno: 1.01 },
          ]] },
        { riposo: true },
        { mete: [
            [{ nemici: ['custode'], vita: 1.26, danno: 1.49, barra: 1 }],
            [{ nemici: ['custode'], vita: 1.12, danno: 0.95, barra: 2 }],
            [{ nemici: ['custode'], vita: 1.32, danno: 1.34, barra: 3 }],
            [{ nemici: ['custode'], vita: 1, danno: 0.82, barra: 4 }],
          ] },
      ],
    },
    // Dietro la porta c'è il borgo, uguale e vuoto. bravura: dentro la squadra vale come se avesse comprato tutto fino alla regione prima, chiunque sia; i critici non sono a caso e a ogni round si sceglie un lato (vedi "bivio").
    // porte: due per piano, sempre le stesse, ognuna con i suoi nemici e il buff che dà. rari: dopo il guardiano se ne sceglie uno. dimentica: dopo quei piani si lascia lì qualcosa, che torna al boss.
    // riportabili: chi si può riportare nel borgo, uno per ogni vittoria. Niente gilda, Sotterranei, clausole e animali
    casa: {
      dopo: 'pozzo', capo: 'padrona', bravura: true, livelloMassimo: 35, materiali: { medaglie: 460, pergamene: 560 }, fissi: 180, colore: '#6a5a86', oroPiani: [420, 440, 470, 520, 1050, 580, 630, 700, 0, 2100],
      dimentica: [3, 5, 8], rari: ['secondaVita', 'intesaAlta', 'vetro'], riportabili: ['fratello', 'tamburo', 'stivali'],
      piani: [
        { porte: ['puntoMarchiato', 'sassolini'], gruppi: [{ nemici: ['vicino', 'lampionaio'], vita: 0.9, danno: 0.9 }, { nemici: ['oste', 'sarta'], vita: 0.9, danno: 0.9 }] },
        { porte: ['curaCombinata', 'criticoEnergia'], gruppi: [{ nemici: ['fornaia', 'vicino'], vita: 0.95, danno: 0.95 }, { nemici: ['sarta', 'lampionaio'], vita: 0.95, danno: 0.95 }] },
        { porte: ['manoSicura', 'piuPunti'], gruppi: [{ nemici: ['vicino', 'oste', 'lampionaio'], vita: 0.8, danno: 0.85 }, { nemici: ['fornaia', 'sarta', 'oste'], vita: 0.8, danno: 0.85 }] },
        { porte: ['chiavePesante', 'contrattacco'], gruppi: [{ nemici: ['sarta', 'vicino', 'fornaia'], vita: 0.85, danno: 0.9 }, { nemici: ['lampionaio', 'oste', 'vicino'], vita: 0.85, danno: 0.9 }] },
        { raro: true, gruppi: [{ nemici: ['postino'], vita: 1, danno: 1 }] },
        { porte: ['baseTotale', 'innesto'], gruppi: [{ nemici: ['oste', 'fornaia', 'lampionaio'], vita: 0.95, danno: 1 }, { nemici: ['vicino', 'sarta', 'vicino'], vita: 0.95, danno: 1 }] },
        { porte: ['primoColpo', 'comboCura'], gruppi: [{ nemici: ['sarta', 'oste', 'sarta'], vita: 1, danno: 1.05 }, { nemici: ['lampionaio', 'fornaia', 'vicino'], vita: 1, danno: 1.05 }] },
        { porte: ['applausoPunto', 'doppioMarchio'], gruppi: [{ nemici: ['vicino', 'lampionaio', 'fornaia', 'sarta'], vita: 0.85, danno: 0.85 }, { nemici: ['oste', 'vicino', 'oste', 'lampionaio'], vita: 0.85, danno: 0.85 }] },
        { riposo: true },
        { gruppi: [{ nemici: ['padrona'], vita: 1, danno: 1 }] },
      ],
    },
  },

  // Strade: nelle regioni con "strade", dopo ogni piano si sceglie da dove passare per il prossimo, tranne che per guardiano, riposo e boss.
  // Ogni strada ha un gruppo di nemici suo e un premio: 1 buff su 3 di una sola categoria, oppure solo oro. Il piano 1 resta con i buff misti.
  // quante: strade con dei buff, in più c'è sempre quella dell'oro. oro: quante volte l'oro di quel piano ("oroPiani"), in aggiunta a quello.
  // minimo: una categoria con meno buff di così ancora da prendere non esce. categorie: ogni buff non raro, tranne quelli di una regione, che stanno in "stelle"
  strade: {
    quante: 3, oro: 3, minimo: 2,
    categorie: {
      forza:   ['doppioMarchio', 'baseTotale', 'geloCarica', 'piuCritico', 'spazzataForte', 'intesaIniziale', 'scudoForza', 'schegge', 'lameLarghe', 'rimpallo', 'terraSmossa', 'ossaLeggere'],
      fuoco:   ['incendio', 'esplosione', 'frecceFuoco', 'cenere', 'propagazione', 'carboneBuono', 'tiraggio'],
      difesa:  ['contrattacco', 'curaCombinata', 'baluardo', 'comboCura', 'scudoSpine', 'giaPronto', 'tiCopro'],
      energia: ['puntoMarchiato', 'piuPunti', 'criticoEnergia', 'ultiEco', 'benedizioneEnergia', 'calamita', 'tempismo', 'puntoParata', 'fiducia', 'campanaMorto'],
      stelle:  [],
    },
  },

  // Elementi: solo la squadra della gilda. Un colpo lascia sul nemico la traccia del suo elemento; un colpo di un elemento diverso la consuma e fa la reazione dei due, in qualunque ordine.
  // molt: danno, sull'attacco di chi la innesca. "su" dice chi colpisce: 'bersaglio', 'tutti' o 'tracce' (chi è stato colpito e ogni nemico con una traccia).
  // turni con molt: danni all'inizio di tanti turni del nemico. cura: parte della vita massima di ognuno in piedi. difesa: quanta ne perde il nemico, anche sotto lo zero, per tanti suoi turni.
  // Risonanza: sale di 1 con una reazione diversa da quella prima, ripetendola si azzera. Al massimo la reazione dopo vale "molt" volte, poi si riparte da zero
  elementi: {
    reazioni: {
      vapore:      { tra: ['fuoco', 'acqua'],     su: 'bersaglio', molt: 1.8 },
      detonazione: { tra: ['fuoco', 'fulmine'],   su: 'tutti',     molt: 1.1 },
      rogo:        { tra: ['fuoco', 'natura'],    su: 'bersaglio', molt: 1.0, turni: 3 },
      conduzione:  { tra: ['acqua', 'fulmine'],   su: 'tracce',    molt: 1.3 },
      fioritura:   { tra: ['acqua', 'natura'],    cura: 0.12 },
      corrosione:  { tra: ['fulmine', 'natura'],  su: 'bersaglio', difesa: 0.3, turni: 2 },
    },
    risonanza: { massimo: 4, molt: 2 },
  },

  // La gilda: la seconda squadra, senza John e Jane. Sta a parte perché villaggio, negozio e salvataggi non la conoscono ancora.
  // Le tabelle hanno la forma di quelle con lo stesso nome qui sopra; i personaggi delle due squadre non si scambiano. ruolo 'assalto': fa danni e innesca le reazioni.
  // rigenera: cura ognuno a inizio turno di "parte" della sua vita massima, per tanti suoi turni. rimargina: cura uno solo di quella parte. salta: colpisce anche chi ha una traccia, con questa parte del danno.
  // sovraccarica: i suoi prossimi Tuoni fanno "piu" danni. spore: quante ne lascia su chi colpisce; raccoglie: danno in più per ogni spora, e le consuma.
  // semina: lascia la sua traccia a chi non ne ha. ricarica: la passiva torna piena.
  // riaccende: la traccia resta anche dopo una reazione. scuda: scudo a tutti, in parti della vita massima di chi lo dà; non si somma a quello che c'è
  // dopo: finita quella regione nel borgo si può costruire la sede, per "costo"; poi ogni personaggio costa "prezzo". prova: con chi si prova prima di comprarlo, due elementi diversi dal suo
  gilda: {
    // saggio: la regione dello scontro di prova, che si fa al livello 1
    massimo: 6, dopo: 'tribunale', costo: 42000, prezzo: 10000, saggio: 'fucina',
    prova: { vera: ['marina', 'tullio'], marina: ['vera', 'tullio'], selva: ['vera', 'marina'], tullio: ['vera', 'marina'], nerina: ['vera', 'tullio'], juan: ['vera', 'marina'] },
    // Juan non si vede finché non si finisce la sua quest: prima il boss di una regione, poi quello dell'altra, senza healer. Allora arriva un passante con una sfida per John e Jane da soli.
    // regione: dove si combatte. prezzo: quanto costa dopo la scommessa, che finisce sempre allo stesso modo. rilanci: la posta dopo ogni moneta persa
    // piani: i nemici si adeguano a John e Jane come le ombre del cimitero (gear, livelli, critici, skill tree, tratti). vita: quante volte il loro attacco messo insieme, danno: quanto toglie un colpo normale,
    // in parti della loro vita media. misura: quanto contano in più lo skill tree e i tratti svegli; quanta: l'essenza spesa nei loro rami e in quello di coppia che vale il massimo. vetro: quanta parte non conta dell'attacco in più del cannone di vetro
    quest: {
      chi: 'juan', prima: 'arena', poi: 'fucina', regione: 'teatro', prezzo: 12690, rilanci: [22500, 25000],
      piani: [
        { gruppi: [{ nemici: ['maschera', 'comparsa'], vita: 2.5, danno: 0.13 }] },
        { gruppi: [{ nemici: ['schermidore', 'truccatrice'], vita: 2.5, danno: 0.125 }] },
        { gruppi: [{ nemici: ['beniamino'], vita: 9, danno: 0.29 }] },
      ],
      misura: { quanta: 1200, nodi: { vita: 0.75, danno: 0.28 }, tratti: { vita: 0.2, danno: 0.12 }, vetro: 0.35 },
    },
    personaggi: {
      vera:   { ruolo: 'assalto', elemento: 'fuoco', vita: 85, attacco: 19, velocita: 108, colore: '#c4422b',
                skill: ['dardo', 'innesco', 'vampata'], passiva: 'miccia' },
      marina: { ruolo: 'tank', elemento: 'acqua', vita: 125, attacco: 10, velocita: 90, colore: '#2f6f9f',
                skill: ['onda', 'marea', 'richiamo'], passiva: 'spruzzi' },
      selva:  { ruolo: 'healer', elemento: 'natura', vita: 80, attacco: 12, velocita: 104, colore: '#4f8a3a',
                skill: ['spina', 'germogli', 'linfaViva'], passiva: 'radici' },
      tullio: { ruolo: 'spalla', elemento: 'fulmine', vita: 95, attacco: 17, velocita: 112, colore: '#c9a227',
                skill: ['scarica', 'catena', 'sovraccarico'], passiva: 'tuono' },
      nerina: { ruolo: 'dot', elemento: 'natura', vita: 90, attacco: 17, velocita: 98, colore: '#7a5a8a',
                skill: ['ago', 'nube', 'raccolto'], passiva: 'sporeVive' },
      // prezzo: il suo, al posto di quello degli altri. cure: la parte delle cure che riceve
      juan:   { ruolo: 'capitano', elemento: 'fulmine', prezzo: 20000, vita: 62, attacco: 20, velocita: 106, cure: 0.85, colore: '#a0522d',
                skill: ['zoccolata', 'raduno', 'sfondamento'], passiva: 'supercritico' },
    },
    skill: {
      dardo:    { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
      innesco:  { costo: 1, bersaglio: 'nemico', molt: 1.5, riaccende: true },
      vampata:  { costo: 1, bersaglio: 'tutti', molt: 0.8 },

      onda:     { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.8 },
      marea:    { costo: 1, bersaglio: 'party', scuda: 0.08 },
      richiamo: { costo: 1, bersaglio: 'alleato', soloSe: true, provoca: true, riduce: 0.45 },

      spina:     { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.7 },
      germogli:  { costo: 1, bersaglio: 'party', rigenera: 3, parte: 0.07 },
      linfaViva: { costo: 1, bersaglio: 'alleato', rimargina: 0.28 },

      scarica:      { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.9 },
      catena:       { costo: 1, bersaglio: 'nemico', molt: 1.3, salta: 0.6, stordisce: 0.5 },   // stordisce solo il primo, non quelli su cui salta
      sovraccarico: { costo: 1, bersaglio: 'alleato', soloSe: true, sovraccarica: 3, piu: 0.6 },

      ago:      { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 0.7, spore: 1 },
      nube:     { costo: 1, bersaglio: 'tutti', spore: 2 },
      raccolto: { costo: 1, bersaglio: 'nemico', molt: 0.6, raccoglie: 0.45 },

      // carica: energia in più per la sua ulti. raduna: fino al suo prossimo turno le mosse su un nemico solo li colpiscono tutti. pausa: non si usa due volte di fila.
      // spacca: per tante azioni di chiunque il nemico perde scudi, vetro, difesa e resistenze. stordisce: turni persi, meno quello che il nemico resiste ai ritardi
      zoccolata:   { costo: 0, guadagno: 1, bersaglio: 'nemico', molt: 1.0 },
      raduno:      { costo: 2, bersaglio: 'tutti', raduna: 1, pausa: true, carica: 10 },
      sfondamento: { costo: 2, bersaglio: 'nemico', molt: 1.6, spacca: 7, ritorna: 6, stordisce: 1, carica: 10 },   // ritorna: in quante azioni, le ultime, la difesa torna un po' alla volta
    },
    passive: {
      miccia:  { danno: 0.3 },       // danno in più delle reazioni che innesca lei
      spruzzi: { traccia: true },    // chi la colpisce si prende la sua traccia, se non ne ha già una
      radici:  { fioritura: 0.5 },   // cura in più della Fioritura, di chiunque sia
      tuono:   { molt: 0.6, colpi: 3 },   // colpisce subito dopo una reazione degli altri. Si ricarica al suo turno
      // danno di ogni spora a inizio turno del nemico, poi se ne stacca una. Lasciano la sua traccia a chi non ne ha.
      // fiacca: quanto indebolisce chi la ha addosso rispetto a una brace (1 è uguale), fino a "fiaccaMassimo" spore. Con le braci non si somma: vale su quello che resta del colpo
      sporeVive: { massimo: 6, molt: 0.2, fiacca: 1, fiaccaMassimo: 6 },
      supercritico: { eccesso: 2 },   // danno critico per ogni punto di critico sopra il 100%. Si somma alla Sovratempra
    },
    ulti: {
      mezzogiorno: { di: 'vera', energia: 110, bersaglio: 'tutti', molt: 2.2 },
      mareggiata:  { di: 'marina', energia: 120, bersaglio: 'tutti', molt: 1.5, scuda: 0.2 },
      primavera:   { di: 'selva', energia: 150, bersaglio: 'party', curaParte: 0.25, rialza: 0.3, semina: true },
      temporale:   { di: 'tullio', energia: 110, bersaglio: 'tutti', molt: 1.8, ricarica: 'tuono' },
      epidemia:    { di: 'nerina', energia: 100, bersaglio: 'tutti', molt: 1.2, spore: 3 },
      // mira: si carica solo quando qualcuno prende di mira i nemici, tanto a mossa. massimo: fino a dove si carica; il danno cresce insieme. impeto: per tante azioni di chiunque gli altri fanno danni in più, spinta l'una
      carica:      { di: 'juan', energia: 40, massimo: 60, mira: 5, bersaglio: 'nemico', molt: 6, impeto: 6, spinta: 0.05 },
      // Le alternative: con "dopo" si aprono finita quella regione, le altre arrivano con il personaggio.
      // rogo: danni di fuoco a inizio turno, per tanti turni del nemico. corrode: per tanti suoi turni perde difesa come con la Corrosione. tuoni: quanti ne ha pronti, tutti sovraccarichi.
      // risana: vita che recupera ognuno, in parti di quella massima. ancheSe: l'impeto lo prende anche lui
      tramonto:    { di: 'vera', energia: 90, bersaglio: 'nemico', molt: 3.6, riaccende: true },
      fuocoGreco:  { di: 'vera', dopo: 'giardino', energia: 120, bersaglio: 'tutti', molt: 0.6, rogo: { molt: 0.8, turni: 3 } },
      bonaccia:    { di: 'marina', energia: 100, bersaglio: 'tutti', molt: 1, stordisce: 0.4 },
      altaMarea:   { di: 'marina', dopo: 'giardino', energia: 80, bersaglio: 'party', scuda: 0.35, provoca: true },
      rovi:        { di: 'selva', energia: 110, bersaglio: 'tutti', molt: 1.4, corrode: 2 },
      sottobosco:  { di: 'selva', dopo: 'giardino', energia: 90, bersaglio: 'party', curaParte: 0.1, rigenera: 5 },
      cieloSereno: { di: 'tullio', energia: 130, bersaglio: 'tutti', molt: 1, colpi: 5 },
      altaTensione: { di: 'tullio', dopo: 'giardino', energia: 80, bersaglio: 'se', tuoni: 5, punti: 2 },
      vendemmia:   { di: 'nerina', energia: 80, bersaglio: 'tutti', molt: 1, raccoglie: 0.5 },
      linfaRubata: { di: 'nerina', dopo: 'giardino', energia: 120, bersaglio: 'tutti', molt: 1.4, risana: 0.12 },
      mandria:     { di: 'juan', energia: 50, massimo: 75, mira: 5, bersaglio: 'tutti', molt: 4.2, impeto: 5, spinta: 0.05 },
      nitrito:     { di: 'juan', dopo: 'giardino', energia: 30, mira: 5, bersaglio: 'tutti', stordisce: 0.5, impeto: 8, ancheSe: true, spinta: 0.05 },
      // Di due insieme. Con riaccende la traccia del primo resta, e il secondo ci reagisce sempre
      bancoDiNebbia:   { di: 'marina', con: 'vera', quota: 0.5, bersaglio: 'tutti', molt: 1.8, riaccende: true, stordisce: 0.3 },
      sottoterra:      { di: 'nerina', con: 'selva', quota: 0.5, bersaglio: 'tutti', molt: 1.6, spore: 4, corrode: 2, rigenera: 4 },
      caricaDelTuono:  { di: 'tullio', con: 'juan', quota: 0.5, bersaglio: 'tutti', molt: 2, tuoni: 3, impeto: 6, ancheSe: true },
      mareInTempesta:  { di: 'marina', con: 'tullio', quota: 0.5, dopo: 'giardino', bersaglio: 'tutti', molt: 1.8, riaccende: true, scuda: 0.25 },
      polveriera:      { di: 'nerina', con: 'vera', quota: 0.5, dopo: 'giardino', bersaglio: 'tutti', molt: 1.6, raccoglie: 0.5, riaccende: true },
      zoccoliERadici:  { di: 'selva', con: 'juan', quota: 0.5, dopo: 'giardino', bersaglio: 'tutti', molt: 1.8, riaccende: true, risana: 0.15 },
    },
    // Due pezzi a testa, che chi arriva ha senza nessun livello comprato, come John e Jane a inizio gioco, e l'arma alternativa
    gear: {
      torcia:       { slot: 'arma',     per: 'vera', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 27, dopo: 'cripta' }, { prezzo: 240, attacco: 76, dopo: 'fucina' }, { prezzo: 340, attacco: 189, dopo: 'castello' }, { prezzo: 460, attacco: 435, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1000, dopo: 'teatro' }, { prezzo: 3000, attacco: 2300, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5290, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, dopo: 'casa' }] },
      pastrano:     { slot: 'armatura', per: 'vera', iniziale: true, livelli: [{ prezzo: 50, vita: 9 }, { prezzo: 110, vita: 23 }, { prezzo: 130, vita: 32, dopo: 'cripta' }, { prezzo: 200, vita: 97, dopo: 'fucina' }, { prezzo: 280, vita: 130, dopo: 'castello' }, { prezzo: 380, vita: 172, dopo: 'osservatorio' }, { prezzo: 1200, vita: 229, dopo: 'teatro' }, { prezzo: 2400, vita: 305, dopo: 'tribunale' }, { prezzo: 4800, vita: 406, dopo: 'giardino' }, { prezzo: 9600, vita: 540, dopo: 'casa' }] },
      falcetto:     { slot: 'arma',     per: 'selva', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 17, dopo: 'cripta' }, { prezzo: 240, attacco: 48, dopo: 'fucina' }, { prezzo: 340, attacco: 120, dopo: 'castello' }, { prezzo: 460, attacco: 276, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 635, dopo: 'teatro' }, { prezzo: 3000, attacco: 1460, dopo: 'tribunale' }, { prezzo: 6000, attacco: 3358, dopo: 'giardino' }, { prezzo: 12000, attacco: 7723, dopo: 'casa' }] },
      corteccia:    { slot: 'armatura', per: 'selva', iniziale: true, livelli: [{ prezzo: 50, vita: 8 }, { prezzo: 110, vita: 20 }, { prezzo: 130, vita: 26, dopo: 'cripta' }, { prezzo: 200, vita: 83, dopo: 'fucina' }, { prezzo: 280, vita: 109, dopo: 'castello' }, { prezzo: 380, vita: 144, dopo: 'osservatorio' }, { prezzo: 1200, vita: 192, dopo: 'teatro' }, { prezzo: 2400, vita: 255, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, dopo: 'giardino' }, { prezzo: 9600, vita: 451, dopo: 'casa' }] },
      maglio:       { slot: 'arma',     per: 'marina', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 15, dopo: 'cripta' }, { prezzo: 240, attacco: 46, dopo: 'fucina' }, { prezzo: 340, attacco: 112, dopo: 'castello' }, { prezzo: 460, attacco: 259, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 596, dopo: 'teatro' }, { prezzo: 3000, attacco: 1371, dopo: 'tribunale' }, { prezzo: 6000, attacco: 3153, dopo: 'giardino' }, { prezzo: 12000, attacco: 7252, dopo: 'casa' }] },
      usbergo:      { slot: 'armatura', per: 'marina', iniziale: true, livelli: [{ prezzo: 50, vita: 14 }, { prezzo: 110, vita: 33 }, { prezzo: 130, vita: 44, dopo: 'cripta' }, { prezzo: 200, vita: 138, dopo: 'fucina' }, { prezzo: 280, vita: 181, dopo: 'castello' }, { prezzo: 380, vita: 238, dopo: 'osservatorio' }, { prezzo: 1200, vita: 317, dopo: 'teatro' }, { prezzo: 2400, vita: 422, dopo: 'tribunale' }, { prezzo: 4800, vita: 561, dopo: 'giardino' }, { prezzo: 9600, vita: 746, dopo: 'casa' }] },
      forcone:      { slot: 'arma',     per: 'tullio', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 3 }, { prezzo: 160, attacco: 23, dopo: 'cripta' }, { prezzo: 240, attacco: 65, dopo: 'fucina' }, { prezzo: 340, attacco: 161, dopo: 'castello' }, { prezzo: 460, attacco: 370, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 851, dopo: 'teatro' }, { prezzo: 3000, attacco: 1957, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4501, dopo: 'giardino' }, { prezzo: 12000, attacco: 10352, dopo: 'casa' }] },
      impermeabile: { slot: 'armatura', per: 'tullio', iniziale: true, livelli: [{ prezzo: 50, vita: 10 }, { prezzo: 110, vita: 24 }, { prezzo: 130, vita: 34, dopo: 'cripta' }, { prezzo: 200, vita: 103, dopo: 'fucina' }, { prezzo: 280, vita: 138, dopo: 'castello' }, { prezzo: 380, vita: 182, dopo: 'osservatorio' }, { prezzo: 1200, vita: 242, dopo: 'teatro' }, { prezzo: 2400, vita: 322, dopo: 'tribunale' }, { prezzo: 4800, vita: 428, dopo: 'giardino' }, { prezzo: 9600, vita: 569, dopo: 'casa' }] },
      alambicco:    { slot: 'arma',     per: 'nerina', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 33, dopo: 'cripta' }, { prezzo: 240, attacco: 44, dopo: 'fucina' }, { prezzo: 340, attacco: 110, dopo: 'castello' }, { prezzo: 460, attacco: 253, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 582, dopo: 'teatro' }, { prezzo: 3000, attacco: 1339, dopo: 'tribunale' }, { prezzo: 6000, attacco: 3080, dopo: 'giardino' }, { prezzo: 12000, attacco: 7084, dopo: 'casa' }] },
      tunica:       { slot: 'armatura', per: 'nerina', iniziale: true, livelli: [{ prezzo: 50, vita: 9 }, { prezzo: 110, vita: 23 }, { prezzo: 130, vita: 32, dopo: 'cripta' }, { prezzo: 200, vita: 97, dopo: 'fucina' }, { prezzo: 280, vita: 129, dopo: 'castello' }, { prezzo: 380, vita: 170, dopo: 'osservatorio' }, { prezzo: 1200, vita: 226, dopo: 'teatro' }, { prezzo: 2400, vita: 301, dopo: 'tribunale' }, { prezzo: 4800, vita: 400, dopo: 'giardino' }, { prezzo: 9600, vita: 532, dopo: 'casa' }] },
      giostra:      { slot: 'arma',     per: 'juan', iniziale: true, livelli: [{ prezzo: 60, attacco: 2, critico: 3 }, { prezzo: 130, attacco: 4, critico: 6 }, { prezzo: 160, attacco: 26, critico: 10, dopo: 'cripta' }, { prezzo: 240, attacco: 74, critico: 14, dopo: 'fucina' }, { prezzo: 340, attacco: 184, critico: 18, dopo: 'castello' }, { prezzo: 460, attacco: 424, critico: 23, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 975, critico: 30, dopo: 'teatro' }, { prezzo: 3000, attacco: 2242, critico: 35, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5157, critico: 40, dopo: 'giardino' }, { prezzo: 12000, attacco: 11861, critico: 45, dopo: 'casa' }] },
      bardatura:    { slot: 'armatura', per: 'juan', iniziale: true, livelli: [{ prezzo: 50, vita: 7, critico: 2 }, { prezzo: 110, vita: 18, critico: 4 }, { prezzo: 130, vita: 24, critico: 6, dopo: 'cripta' }, { prezzo: 200, vita: 78, critico: 9, dopo: 'fucina' }, { prezzo: 280, vita: 104, critico: 12, dopo: 'castello' }, { prezzo: 380, vita: 137, critico: 15, dopo: 'osservatorio' }, { prezzo: 1200, vita: 182, critico: 20, dopo: 'teatro' }, { prezzo: 2400, vita: 242, critico: 25, dopo: 'tribunale' }, { prezzo: 4800, vita: 322, critico: 30, dopo: 'giardino' }, { prezzo: 9600, vita: 428, critico: 35, dopo: 'casa' }] },
      acciarino:      { slot: 'arma',     per: 'vera', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 1000, piuReazioni: 35, piuPropri: -30 }, { prezzo: 3000, attacco: 2300, piuReazioni: 35, piuPropri: -30 }, { prezzo: 6000, attacco: 5290, piuReazioni: 35, piuPropri: -30, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, piuReazioni: 35, piuPropri: -30, dopo: 'casa' }] },
      ancora:         { slot: 'arma',     per: 'marina', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 596, piuScudi: 12, piuVelocita: -12 }, { prezzo: 3000, attacco: 1371, piuScudi: 12, piuVelocita: -12 }, { prezzo: 6000, attacco: 3153, piuScudi: 12, piuVelocita: -12, dopo: 'giardino' }, { prezzo: 12000, attacco: 7252, piuScudi: 12, piuVelocita: -12, dopo: 'casa' }] },
      annaffiatoio:   { slot: 'arma',     per: 'selva', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 635, moltAttacco: 0.6, piuCure: 18 }, { prezzo: 3000, attacco: 1460, moltAttacco: 0.6, piuCure: 18 }, { prezzo: 6000, attacco: 3358, moltAttacco: 0.6, piuCure: 18, dopo: 'giardino' }, { prezzo: 12000, attacco: 7723, moltAttacco: 0.6, piuCure: 18, dopo: 'casa' }] },
      parafulmine:    { slot: 'arma',     per: 'tullio', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 851, piuVelocita: 12, moltVita: 0.75 }, { prezzo: 3000, attacco: 1957, piuVelocita: 12, moltVita: 0.75 }, { prezzo: 6000, attacco: 4501, piuVelocita: 12, moltVita: 0.75, dopo: 'giardino' }, { prezzo: 12000, attacco: 10352, piuVelocita: 12, moltVita: 0.75, dopo: 'casa' }] },
      falceRaccolto:  { slot: 'arma',     per: 'nerina', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 582, colpiForti: 40, piuSpore: -40 }, { prezzo: 3000, attacco: 1339, colpiForti: 40, piuSpore: -40 }, { prezzo: 6000, attacco: 3080, colpiForti: 40, piuSpore: -40, dopo: 'giardino' }, { prezzo: 12000, attacco: 7084, colpiForti: 40, piuSpore: -40, dopo: 'casa' }] },
      lanciaSpezzata: { slot: 'arma',     per: 'juan', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 975, critico: 10, critDanno: 80 }, { prezzo: 3000, attacco: 2242, critico: 15, critDanno: 80 }, { prezzo: 6000, attacco: 5157, critico: 20, critDanno: 80, dopo: 'giardino' }, { prezzo: 12000, attacco: 11861, critico: 25, critDanno: 80, dopo: 'casa' }] },
      // Il gear per le ulti, come quello della storia in "gear"
      torciaMeriggio: { slot: 'arma', per: 'vera', ulti: 'mezzogiorno', piu: { molt: 0.8 }, come: 'torcia', da: 'teatro' },
      torciaCrepuscolo: { slot: 'arma', per: 'vera', ulti: 'tramonto', piu: { molt: 1.3 }, come: 'torcia', da: 'teatro' },
      pastranoPece: { slot: 'armatura', per: 'vera', ulti: 'fuocoGreco', piu: { rogo: { molt: 0.25, turni: 1 } }, come: 'pastrano', da: 'giardino' },
      pastranoCompari: { slot: 'armatura', per: 'vera', inDue: 0.3, come: 'pastrano', da: 'teatro' },
      maglioFrangenti: { slot: 'arma', per: 'marina', ulti: 'mareggiata', piu: { molt: 0.4, scuda: 0.08 }, come: 'maglio', da: 'teatro' },
      maglioBonaccia: { slot: 'arma', per: 'marina', ulti: 'bonaccia', piu: { molt: 0.3, stordisce: 0.2 }, come: 'maglio', da: 'teatro' },
      usbergoMarea: { slot: 'armatura', per: 'marina', ulti: 'altaMarea', piu: { scuda: 0.12 }, come: 'usbergo', da: 'giardino' },
      usbergoOrmeggio: { slot: 'armatura', per: 'marina', inDue: 0.3, come: 'usbergo', da: 'teatro' },
      falcettoGemme: { slot: 'arma', per: 'selva', ulti: 'primavera', piu: { curaParte: 0.15, rialza: 0.3 }, come: 'falcetto', da: 'teatro' },
      falcettoRovi: { slot: 'arma', per: 'selva', ulti: 'rovi', piu: { molt: 0.5, corrode: 1 }, come: 'falcetto', da: 'teatro' },
      cortecciaMuschio: { slot: 'armatura', per: 'selva', ulti: 'sottobosco', piu: { curaParte: 0.05, rigenera: 2 }, come: 'corteccia', da: 'giardino' },
      cortecciaInnesto: { slot: 'armatura', per: 'selva', inDue: 0.3, come: 'corteccia', da: 'teatro' },
      diapasonTemporale: { slot: 'arma', per: 'tullio', ulti: 'temporale', piu: { molt: 0.7 }, come: 'forcone', da: 'teatro' },
      diapasonSereno: { slot: 'arma', per: 'tullio', ulti: 'cieloSereno', piu: { colpi: 2 }, come: 'forcone', da: 'teatro' },
      impermeabileTensione: { slot: 'armatura', per: 'tullio', ulti: 'altaTensione', piu: { tuoni: 2 }, come: 'impermeabile', da: 'giardino' },
      impermeabileMassa: { slot: 'armatura', per: 'tullio', inDue: 0.3, come: 'impermeabile', da: 'teatro' },
      alambiccoPeste: { slot: 'arma', per: 'nerina', ulti: 'epidemia', piu: { molt: 0.4, spore: 1 }, come: 'alambicco', da: 'teatro' },
      alambiccoMosto: { slot: 'arma', per: 'nerina', ulti: 'vendemmia', piu: { raccoglie: 0.3 }, come: 'alambicco', da: 'teatro' },
      tunicaLinfa: { slot: 'armatura', per: 'nerina', ulti: 'linfaRubata', piu: { risana: 0.06 }, come: 'tunica', da: 'giardino' },
      tunicaMicelio: { slot: 'armatura', per: 'nerina', inDue: 0.3, come: 'tunica', da: 'teatro' },
      lanciaCarica: { slot: 'arma', per: 'juan', ulti: 'carica', piu: { molt: 1.5, impeto: 2 }, come: 'giostra', da: 'teatro' },
      lanciaMandriano: { slot: 'arma', per: 'juan', ulti: 'mandria', piu: { molt: 1.2 }, come: 'giostra', da: 'teatro' },
      bardaturaNitrito: { slot: 'armatura', per: 'juan', ulti: 'nitrito', piu: { impeto: 3 }, come: 'bardatura', da: 'giardino' },
      bardaturaSelle: { slot: 'armatura', per: 'juan', inDue: 0.3, come: 'bardatura', da: 'teatro' },
    },
    // Lo skill tree dei sei: quattro nodi grandi a testa, più quelli piccoli messi da "pianta" come per gli altri. ritocca: la mossa, la passiva o la ulti che cambia, e i valori che prendono il posto dei suoi
    // lascia: spore che il Raccolto non consuma.
    nodi: {
      micciaRapida:      { ramo: 'vera', costo: 40, ritocca: { mossa: 'miccia', danno: 0.45 } },
      vampataLarga:      { ramo: 'vera', costo: 50, ritocca: { mossa: 'vampata', molt: 0.95 } },
      innescoForte:      { ramo: 'vera', costo: 60, ritocca: { mossa: 'innesco', molt: 1.8 } },
      soleFermo:         { ramo: 'vera', costo: 80, ritocca: { mossa: 'mezzogiorno', riaccende: true } },
      ondaPesante:       { ramo: 'marina', costo: 40, ritocca: { mossa: 'onda', molt: 1 } },
      mareaAlta:         { ramo: 'marina', costo: 50, ritocca: { mossa: 'marea', scuda: 0.1 } },
      richiamoUmido:     { ramo: 'marina', costo: 60, ritocca: { mossa: 'richiamo', semina: true } },
      mareggiataPiena:   { ramo: 'marina', costo: 80, ritocca: { mossa: 'mareggiata', scuda: 0.28 } },
      germogliLunghi:    { ramo: 'selva', costo: 40, ritocca: { mossa: 'germogli', rigenera: 4 } },
      linfaDoppia:       { ramo: 'selva', costo: 50, ritocca: { mossa: 'linfaViva', rimargina: 0.36 } },
      radiciLarghe:      { ramo: 'selva', costo: 60, ritocca: { mossa: 'radici', fioritura: 0.8 } },
      primaveraPiena:    { ramo: 'selva', costo: 80, ritocca: { mossa: 'primavera', rialza: 0.5 } },
      catenaLunga:       { ramo: 'tullio', costo: 40, ritocca: { mossa: 'catena', salta: 0.85 } },
      sovraccaricoLungo: { ramo: 'tullio', costo: 50, ritocca: { mossa: 'sovraccarico', sovraccarica: 4 } },
      quartoTuono:       { ramo: 'tullio', costo: 60, ritocca: { mossa: 'tuono', colpi: 4 } },
      temporaleFermo:    { ramo: 'tullio', costo: 80, ritocca: { mossa: 'temporale', riaccende: true } },
      nubeFitta:         { ramo: 'nerina', costo: 40, ritocca: { mossa: 'nube', spore: 3 } },
      raccoltoParco:     { ramo: 'nerina', costo: 50, ritocca: { mossa: 'raccolto', lascia: 2 } },
      sporeTante:        { ramo: 'nerina', costo: 60, ritocca: { mossa: 'sporeVive', massimo: 8 } },
      epidemiaPiena:     { ramo: 'nerina', costo: 80, ritocca: { mossa: 'epidemia', spore: 5 } },
      radunoStretto:     { ramo: 'juan', costo: 40, ritocca: { mossa: 'raduno', stordisce: 0.25 } },
      sfondamentoLungo:  { ramo: 'juan', costo: 50, ritocca: { mossa: 'sfondamento', spacca: 9 } },
      oltreCento:        { ramo: 'juan', costo: 60, ritocca: { mossa: 'supercritico', eccesso: 2.5 } },
      caricaTrascina:    { ramo: 'juan', costo: 80, ritocca: { mossa: 'carica', impeto: 8 } },
      // Delle ulti in due, come "ultiStoria" in "nodi"
      nebbiaCalda:      { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'bancoDiNebbia', molt: 2.1 } },
      nebbiaFitta:      { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'bancoDiNebbia', stordisce: 0.4 } },
      miceliFondi:      { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'sottoterra', molt: 1.9 } },
      sottobosche:      { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'sottoterra', rigenera: 5 } },
      ferriCarichi:     { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'caricaDelTuono', molt: 2.3 } },
      galoppoLungo:     { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'caricaDelTuono', impeto: 7 } },
      ondaElettrica:    { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'mareInTempesta', molt: 2.1 } },
      frangiflutti:     { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'mareInTempesta', scuda: 0.3 } },
      polvereFine:      { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'polveriera', molt: 1.9 } },
      semenzaio:        { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'polveriera', raccoglie: 0.6 } },
      zoccoliFerrati:   { ramo: 'ultiGilda', costo: 40, ritocca: { mossa: 'zoccoliERadici', molt: 2.1 } },
      radiciDolci:      { ramo: 'ultiGilda', costo: 60, ritocca: { mossa: 'zoccoliERadici', risana: 0.2 } },
    },
    rami: {
      vera:   { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      marina: { misto: ['vita', 'attacco', 'vita', 'dannoCritico', 'vita', 'critico'] },
      selva:  { misto: ['cure', 'vita', 'attacco', 'cure', 'vita', 'critico'] },
      tullio: { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      nerina: { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      juan:   { misto: ['critico', 'attacco', 'dannoCritico', 'critico', 'vita', 'dannoCritico'] },
    },
    // I buff della torre che servono anche senza John e Jane, e quelli che ha solo questa squadra
    buffTorre: ['incendio', 'esplosione', 'baseTotale', 'piuCritico', 'piuPunti', 'secondaVita', 'fusione', 'tempra', 'scorie', 'beniamini', 'colpoDiScena', 'facciaTosta', 'bis', 'crepa', 'pioggiaSchegge', 'puntoDebole',
                'lente', 'eclissi', 'stellaCadente', 'occhialiScuri', 'cremaFredda', 'occhioAllenato', 'applausoPunto', 'copioneNuovo', 'chiamata',
                'solleone', 'lanaGrossa', 'cambioGuardia', 'innesto', 'equinozio',
                'monetaLucida', 'buonCuore', 'pozzoBasso', 'testaOCroce', 'desiderioLibero'],
    buff: {
      catalizzatore: { bonus: 0.3, potenziato: { bonus: 0.5 } },
      ariaCarica:    {},
      accordo:       { livelli: 2, potenziato: { livelli: 3 } },
      crescendo:     { punti: 1, potenziato: { punti: 2 } },
      linfa:         { cura: 6, potenziato: { cura: 11 } },
      conduttore:    { energia: 10, potenziato: { energia: 18 } },
      cassaArmonica: { raro: true, molt: 3, potenziato: { molt: 4 } },
    },
  },

  // potenziato: valori dopo il potenziamento al piano di riposo (chi non lo ha non si può potenziare).
  // raro: esce solo dopo il guardiano.
  // richiede: il buff esce solo se si ha già almeno uno di quelli indicati, o se nel party c'è il personaggio indicato.
  // per: il buff esce solo se quel personaggio è nel party.
  // regione: il buff esce solo in quella regione
  buff: {
    incendio:       {},
    esplosione:     { danno: 25, potenziato: { danno: 45 }, richiede: ['incendio', 'frecceFuoco', 'fuochista'] },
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
    ultiEco:        { ulti: ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'tuttoONiente', 'mantenuta', 'fiancoVuoto', 'ancoraInPiedi', 'frecciaPerDue', 'unaDopoLaltra'], energia: 40, potenziato: { energia: 70 } },
    cenere:         { cura: 8, potenziato: { cura: 16 }, richiede: ['incendio', 'frecceFuoco', 'fuochista'] },
    intesaIniziale: { livelli: 2, potenziato: { livelli: 4 } },
    comboCura:      { cura: 6, potenziato: { cura: 11 } },
    scudoSpine:     { per: 'chierica', danno: 10, potenziato: { danno: 18 } },
    scudoForza:     { per: 'chierica', bonus: 0.2, potenziato: { bonus: 0.35 } },
    benedizioneEnergia: { per: 'chierica', energia: 12, potenziato: { energia: 20 } },
    schegge:        { per: 'pietra', molt: 0.5, potenziato: { molt: 1 } },
    calamita:       { per: 'pietra', energia: 6, potenziato: { energia: 11 } },
    giaPronto:      { per: 'pietra', colpi: 2, potenziato: { colpi: 3 } },
    lameLarghe:     { per: 'gladiatrice', molt: 0.4, potenziato: { molt: 0.7 } },
    tiCopro:        { per: 'gladiatrice', cura: 4, potenziato: { cura: 7 } },
    tempismo:       { per: 'gladiatrice', energia: 5, potenziato: { energia: 9 } },
    propagazione:   { per: 'fuochista' },
    carboneBuono:   { per: 'fuochista', bonus: 0.25, potenziato: { bonus: 0.45 } },
    tiraggio:       { per: 'fuochista', energia: 10, potenziato: { energia: 18 } },
    puntoParata:    { per: 'assassino', punti: 1, potenziato: { punti: 2 } },
    fiducia:        { per: 'assassino', inDue: true, livelli: 1, potenziato: { livelli: 2 } },
    rimpallo:       { per: 'assassino', molt: 0.6, potenziato: { molt: 1 } },
    terraSmossa:    { per: 'prefica', bonus: 0.15, potenziato: { bonus: 0.25 } },
    campanaMorto:   { per: 'prefica', energia: 12, potenziato: { energia: 20 } },
    ossaLeggere:    { per: 'prefica', bonus: 0.4, potenziato: { bonus: 0.7 } },

    chocTermico:    { regione: 'fucina', bonus: 0.25, potenziato: { bonus: 0.4 } },
    fusione:        { regione: 'fucina', subiti: 1.5, potenziato: { subiti: 1.8 } },
    tempra:         { regione: 'fucina', molt: 0.5, potenziato: { molt: 0.2 } },
    scorie:         { regione: 'fucina', danno: 8, potenziato: { danno: 14 } },
    vapore:         { regione: 'fucina', per: 'chierica', cura: 4, potenziato: { cura: 7 } },

    beniamini:      { regione: 'arena', livelli: 1, potenziato: { livelli: 2 } },
    colpoDiScena:   { regione: 'arena', parte: 0.4, favore: 1, potenziato: { favore: 2 } },
    facciaTosta:    { regione: 'arena', molt: 0.5, potenziato: { molt: 0 } },
    bis:            { regione: 'arena', molt: 1, potenziato: { molt: 1.5 } },
    fioriInCampo:   { regione: 'arena', per: 'chierica', cura: 4, potenziato: { cura: 7 } },

    crepa:          { regione: 'castello', subiti: 0.75, potenziato: { subiti: 1 } },
    pioggiaSchegge: { regione: 'castello', danno: 20, potenziato: { danno: 35 } },
    puntoDebole:    { regione: 'castello', turni: 2, potenziato: { turni: 3 } },
    luceRiflessa:   { regione: 'castello', energia: 6, potenziato: { energia: 11 } },
    vetroSoffiato:  { regione: 'castello', per: 'chierica', parte: 0.3, potenziato: { parte: 0.5 } },
    taglioNetto:    { regione: 'castello', per: 'gladiatrice', lastre: 1, potenziato: { lastre: 2 } },
    vetroRovente:   { regione: 'castello', per: 'fuochista' },
    taglioDiamante: { regione: 'castello', per: 'assassino' },

    lente:          { regione: 'osservatorio', bonus: 0.25, potenziato: { bonus: 0.4 } },
    eclissi:        { regione: 'osservatorio', punti: 1, potenziato: { punti: 2 } },
    stellaCadente:  { regione: 'osservatorio', danno: 25, potenziato: { danno: 45 } },
    costellazione:  { regione: 'osservatorio', energia: 10, potenziato: { energia: 18 } },
    occhialiScuri:  { regione: 'osservatorio', molt: 0.5, potenziato: { molt: 0 } },
    lunaPiena:      { regione: 'osservatorio', per: 'chierica', bonus: 0.25, potenziato: { bonus: 0.4 } },
    meridiana:      { regione: 'osservatorio', per: 'pietra' },
    gemelli:        { regione: 'osservatorio', per: 'gladiatrice', bonus: 0.5, potenziato: { bonus: 1 } },
    codaCometa:     { regione: 'osservatorio', per: 'fuochista' },
    controluce:     { regione: 'osservatorio', per: 'assassino' },
    cremaFredda:    { regione: 'teatro', molt: 0.5, potenziato: { molt: 0.25 } },
    occhioAllenato: { regione: 'teatro', largo: 0.015, potenziato: { largo: 0.03 } },
    applausoPunto:  { regione: 'teatro', punti: 1, potenziato: { punti: 2 } },
    cambioScena:    { regione: 'teatro', energia: 15, potenziato: { energia: 25 } },
    copioneNuovo:   { regione: 'teatro', molt: 1.5, potenziato: { molt: 2 } },
    lattePulito:    { regione: 'teatro', per: 'chierica' },
    facciaGesso:    { regione: 'teatro', per: 'pietra' },
    quinta:         { regione: 'teatro', per: 'gladiatrice', strati: 1, potenziato: { strati: 2 } },
    luciRibalta:    { regione: 'teatro', per: 'fuochista' },
    inchino:        { regione: 'teatro', per: 'assassino', filo: 1, potenziato: { filo: 2 } },
    cauzioneLieve:  { regione: 'tribunale', molt: 0.6, potenziato: { molt: 0.4 } },
    appello:        { regione: 'tribunale', volte: 1, potenziato: { volte: 2 } },
    buonaCondotta:  { regione: 'tribunale', round: 2 },
    giurisprudenza: { regione: 'tribunale', bonus: 0.2, potenziato: { bonus: 0.35 } },
    multa:          { regione: 'tribunale', energia: 10, potenziato: { energia: 20 } },
    confessione:    { regione: 'tribunale', per: 'chierica' },
    caproEspiatorio: { regione: 'tribunale', per: 'pietra' },
    scorta:         { regione: 'tribunale', per: 'gladiatrice', bonus: 0.25, potenziato: { bonus: 0.4 } },
    carteAccese:    { regione: 'tribunale', per: 'fuochista', braci: 1, potenziato: { braci: 2 } },
    testimoneMuto:  { regione: 'tribunale', per: 'assassino' },
    // meta: vale solo nella prima metà del piano (0) o nella seconda (1)
    solleone:       { regione: 'giardino', meta: 0, bonus: 0.2, potenziato: { bonus: 0.35 } },
    lanaGrossa:     { regione: 'giardino', meta: 1, subiti: 0.8, potenziato: { subiti: 0.65 } },
    cambioGuardia:  { regione: 'giardino', energia: 20, potenziato: { energia: 35 } },
    innesto:        { regione: 'giardino', parte: 0.1, potenziato: { parte: 0.18 } },
    // molt: quanto rende un desiderio. bonus: danni in più per ogni debito che si sta pagando. peso: quanto pesano quei debiti. probabilita: che un desiderio non lo paghi nessuno
    monetaLucida:   { regione: 'pozzo', molt: 1.5, potenziato: { molt: 2 } },
    buonCuore:      { regione: 'pozzo', bonus: 0.08, potenziato: { bonus: 0.12 } },
    pozzoBasso:     { regione: 'pozzo', peso: 0.5, potenziato: { peso: 0.25 } },
    testaOCroce:    { regione: 'pozzo', probabilita: 0.5, potenziato: { probabilita: 0.7 } },

    // cresce: di quanto cresce a round il lato scartato. energia: per ogni livello del lato che si sceglie. largo: del verde e del giallo quando ci si difende a mano
    sassolini:      { regione: 'casa', cresce: 0.15, potenziato: { cresce: 0.1 } },
    chiavePesante:  { regione: 'casa', energia: 10, potenziato: { energia: 16 } },
    manoSicura:     { regione: 'casa', largo: 0.02, potenziato: { largo: 0.035 } },
    primoColpo:     { regione: 'casa' },

    ultiTotale:     { raro: true, ulti: ['fuocoIncrociato'], molt: 0.5, potenziato: { molt: 1 } },
    vetro:          { raro: true, inflitti: 1.5, subiti: 1.25, potenziato: { inflitti: 1.8 } },
    intesaAlta:     { raro: true, massimo: 8, potenziato: { massimo: 10 } },
    intesaResta:    { raro: true, ulti: ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'tuttoONiente', 'mantenuta'], livelli: 3, potenziato: { livelli: 5 } },
    secondaVita:    { raro: true, vita: 0.4, potenziato: { vita: 0.8 } },
    cuoreArdente:   { raro: true, regione: 'fucina', energia: 25, potenziato: { energia: 40 } },
    granFinale:     { raro: true, ulti: ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'tuttoONiente', 'mantenuta'], regione: 'arena', bonus: 0.15, potenziato: { bonus: 0.25 } },
    cattedrale:     { raro: true, ulti: ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'tuttoONiente', 'mantenuta'], regione: 'castello' },
    chiamata:       { raro: true, regione: 'teatro' },
    amnistia:       { raro: true, regione: 'tribunale', colpi: 2 },
    equinozio:      { raro: true, regione: 'giardino', punti: 2, potenziato: { punti: 3 } },
    desiderioLibero: { raro: true, regione: 'pozzo', gratis: 1, potenziato: { gratis: 2 } },   // quanti desideri a scontro senza debito
    allineamento:   { raro: true, ulti: ['fuocoIncrociato', 'tempesta', 'bottaERisposta', 'tuttoONiente', 'mantenuta'], regione: 'osservatorio', molt: 1.5, potenziato: { molt: 2 } },
  },
  // Quello che si legge quando si sceglie un buff, oltre a che cosa fa. Non cambia niente nello scontro.
  // aiuta: chi lo usa o ci guadagna; "compagno" è chi sta accanto alla Gladiatrice, "tutti" la squadra intera. L'energia è quella della ulti di John e Jane, i punti abilità sono di tutti.
  // Chi manca qui aiuta il personaggio del suo "per", o tutti.
  // temi: due buff si combinano quando uno dà quello che l'altro usa. Chi manca non si combina con niente
  legamiBuff: {
    aiuta: [
      { chi: ['lui'], buff: ['contrattacco', 'baluardo', 'spazzataForte'] },
      { chi: ['lei'], buff: ['doppioMarchio', 'geloCarica', 'frecceFuoco', 'chocTermico'] },
      { chi: ['lui', 'lei'], buff: ['curaCombinata', 'criticoEnergia', 'ultiEco', 'cenere', 'intesaIniziale', 'comboCura', 'luceRiflessa', 'costellazione', 'cambioScena', 'multa',
                                    'ultiTotale', 'vetro', 'intesaAlta', 'intesaResta', 'cuoreArdente', 'granFinale', 'cattedrale', 'allineamento'] },
      { chi: ['chierica', 'lui', 'lei'], buff: ['benedizioneEnergia'] },
      { chi: ['pietra', 'lui', 'lei'], buff: ['calamita'] },
      { chi: ['gladiatrice', 'lui', 'lei'], buff: ['tempismo'] },
      { chi: ['fuochista', 'lui', 'lei'], buff: ['tiraggio'] },
      { chi: ['assassino', 'lui', 'lei'], buff: ['fiducia'] },
      { chi: ['prefica', 'lui', 'lei'], buff: ['campanaMorto'] },
      { chi: ['gladiatrice', 'compagno'], buff: ['tiCopro', 'gemelli'] },
      { chi: ['tutti'], buff: ['scudoSpine', 'scudoForza', 'puntoParata', 'vapore', 'fioriInCampo', 'vetroSoffiato', 'lunaPiena', 'lattePulito', 'quinta', 'confessione', 'testimoneMuto', 'terraSmossa', 'ossaLeggere'] },
    ],
    temi: {
      fuoco:       { da: ['incendio', 'frecceFuoco', 'carteAccese'], usa: ['esplosione', 'cenere', 'vetroRovente', 'codaCometa'] },
      braci:       { da: ['carteAccese', 'luciRibalta', 'propagazione', 'carboneBuono'], usa: ['carboneBuono', 'propagazione', 'vetroRovente', 'codaCometa'] },
      critici:     { da: ['piuCritico', 'primoColpo', 'taglioDiamante'], usa: ['incendio', 'criticoEnergia', 'copioneNuovo', 'taglioNetto', 'pioggiaSchegge', 'luceRiflessa', 'vetroSoffiato', 'puntoDebole'] },
      scudi:       { da: ['vetroSoffiato'], usa: ['scudoSpine', 'scudoForza'] },
      ulti:        { da: ['criticoEnergia', 'ultiEco', 'benedizioneEnergia', 'calamita', 'tempismo', 'tiraggio', 'campanaMorto', 'luceRiflessa', 'costellazione', 'cambioScena', 'multa', 'cambioGuardia', 'chiavePesante', 'cuoreArdente'],
                     usa: ['curaCombinata', 'ultiEco', 'ultiTotale', 'intesaResta', 'granFinale', 'cattedrale'] },
      intesa:      { da: ['intesaIniziale', 'fiducia', 'intesaResta'], usa: ['intesaAlta'] },
      marchio:     { da: ['doppioMarchio'], usa: ['puntoMarchiato', 'spazzataForte'] },
      punti:       { da: ['puntoMarchiato', 'puntoParata', 'eclissi', 'applausoPunto', 'equinozio', 'crescendo'], usa: ['piuPunti'] },
      parate:      { da: ['occhioAllenato', 'manoSicura'], usa: ['puntoParata', 'fiducia', 'rimpallo', 'applausoPunto', 'inchino', 'chiamata'] },
      granito:     { da: ['giaPronto'], usa: ['schegge', 'meridiana'] },
      fuoriTurno:  { da: ['scorta'], usa: ['lameLarghe'] },
      gelo:        { da: ['geloCarica'], usa: ['chocTermico'] },
      favore:      { da: ['beniamini', 'colpoDiScena'], usa: ['bis', 'granFinale'] },
      applausi:    { da: ['colpoDiScena'], usa: ['fioriInCampo'] },
      vetro:       { da: ['taglioNetto', 'cattedrale'], usa: ['pioggiaSchegge', 'luceRiflessa', 'vetroSoffiato', 'puntoDebole'] },
      scudiNemici: { da: ['lente', 'controluce', 'stellaCadente'], usa: ['eclissi', 'costellazione', 'stellaCadente'] },
      leggi:       { da: ['appello'], usa: ['buonaCondotta', 'giurisprudenza', 'multa', 'scorta'] },
      assolti:     { da: ['buonaCondotta', 'appello'], usa: ['amnistia'] },
      desideri:    { da: ['testaOCroce', 'desiderioLibero'], usa: ['monetaLucida'] },
      debiti:      { da: ['pozzoBasso'], usa: ['buonCuore'] },
      reazioni:    { da: ['ariaCarica'], usa: ['catalizzatore', 'linfa', 'conduttore', 'crescendo'] },
      risonanza:   { da: ['accordo', 'catalizzatore'], usa: ['cassaArmonica'] },
      accordi:     { da: ['accordo'], usa: ['crescendo'] },
    },
  },

  // --- Progressione permanente -----------------------------------------
  // L'oro serve per il gear, l'essenza per lo skill tree. Restano sempre, anche morendo
  guadagni: {
    oroNemici: { scheletro: 2, arciere: 2, spettro: 3, negromante: 3, bruto: 4, portabara: 3, guardiano: 15, re: 30,
                 automa: 3, scintilla: 3, mantice: 4, martello: 5, fornace: 5, oliatrice: 3, incudine: 4, polveriera: 3, capomastro: 25, colosso: 45,
                 gladiatore: 5, reziario: 5, leonessa: 5, araldo: 4, mirmillone: 6, medica: 4, mangiafuoco: 5, scudiera: 5, beniamino: 35, campionessa: 60,
                 paggio: 5, lanciere: 6, specchiera: 5, vetraia: 5, armatura: 7, coppiera: 4, damigella: 5, mastro: 45, regina: 75,
                 apprendista: 6, cometa: 6, guardastelle: 7, lustralenti: 6, astrolabio: 9, lunaria: 6, planetario: 8, orologiaio: 55, astronoma: 90,
                 comparsa: 7, maschera: 9, truccatrice: 8, macchinista: 10, schermidore: 10, rammendatrice: 7, buttafuori: 9, prestigiatore: 8, suggeritore: 75, impresario: 130,
                 giurato: 34, usciere: 44, testimone: 40, scrivano: 42, boia: 50, garante: 36, gendarme: 42, avvocato: 320, giudice: 600,
                 girasole: 70, vespa: 60, rovo: 62, pupazzo: 70, ghiacciolo: 64, lupo: 66, nutrice: 56, zucca: 66, civetta: 58, spaventapasseri: 260, orso: 260, giardiniera: 1000,
                 secchio: 100, corda: 90, rospo: 94, annegato: 100, monetine: 90, anguilla: 98, sanguisuga: 88, lanterna: 86, verricello: 380, riflesso: 380, custode: 1450,
                 vicino: 130, lampionaio: 120, fornaia: 122, oste: 136, sarta: 118, postino: 900, padrona: 1900 },   // gli evocati non ne danno
    essenzaCapi: { guardiano: 40, re: 60, capomastro: 50, colosso: 80, beniamino: 60, campionessa: 100, mastro: 70, regina: 120, orologiaio: 80, astronoma: 140, suggeritore: 100, impresario: 170, avvocato: 120, giudice: 200, spaventapasseri: 70, orso: 70, giardiniera: 240, verricello: 80, riflesso: 80, custode: 280, postino: 180, padrona: 340 },          // alla prima vittoria
    parteRipetuta: 0.2,                              // parte dell'essenza dalla seconda vittoria in poi
    essenzaBuff: { normale: 2, raro: 6 },            // vendita automatica, solo battendo il boss
    oroSenzaUnici: 60,                               // dal boss, quando i suoi pezzi unici sono finiti
    materialiCapi: { guardiano: 3, boss: 5 },        // quante volte i "materiali" della regione dà quel piano. Come gli altri piani, solo la prima volta
  },

  // Animali: in ogni scontro normale, nella torre e nei Sotterranei, ogni nemico ha questa probabilità di essere sostituito da uno di loro. Mai ai piani di guardiano e boss, né nelle ondate con un miniboss.
  // Ognuno ha la vita e l'attacco che hanno in media i nemici del suo gruppo, per "vita" e "danno", e vale altrettanto oro. cupola: quanto conta in più, in vita, lo scudo di chi sostituiscono, che cede solo a un colpo enorme
  // scudati: le regioni dove hanno anche loro uno scudo, grande in media come quelli del gruppo. Lì la vita non cambia
  animali: { tipi: ['randagio', 'caprone', 'gazza'], probabilita: 0.2, vita: 1, danno: 1, cupola: 0.6, scudati: ['giardino', 'pozzo'] },

  // Sotterranei: ondate senza fine e senza buff. La prima è il piano 1 dell'ultima regione esplorata, le altre salgono per i suoi piani normali
  // e dopo l'ultimo ripetono quello. Dalla seconda in poi ogni ondata vinta moltiplica il bottino per "ondate", o per "miniboss" se ce n'era uno: o si esce con quello, o si rischia tutto con la prossima. Niente essenza.
  // dopo: chi si deve aver battuto perché aprano. vita e danno: di quanto crescono i nemici a ogni ondata, in più rispetto al loro piano.
  // Il bottino della prima ondata è "oroOndata" e "materiali" in "regioni"
  // miniboss: ogni "ogni" ondate tra i nemici c'è anche un guardiano: in ordine dalla prima regione, poi da capo. Se il prossimo non è ancora stato battuto nella torre si esce lì.
  // Lo accompagnano al massimo "compagni" nemici di quell'ondata. vita, danno: quante volte la media dei nemici di quell'ondata. evocati: lo stesso, per chi lui evoca
  ondate: { dopo: 'guardiano', vita: 1.25, danno: 1.25, rilancio: { ondate: 2, miniboss: 3 }, miniboss: { ogni: 5, compagni: 2, vita: 2.5, danno: 1.2, evocati: 0.6 } },

  // Clausole: difficoltà in più che si accettano prima di una run nella torre, in una regione già finita, in cambio di oro. Se ne possono mettere insieme quante si vuole.
  // dopo: la regione da finire perché ci siano. oro: parte in più di tutto l'oro della run. vita e danno: dei nemici. punti: punti abilità massimi in meno. senzaRiposo: il piano di riposo si salta
  clausole: {
    dopo: 'tribunale',
    lista: { togaNera: { oro: 0.3, vita: 1.15, danno: 1.15 }, cauzione: { oro: 0.25, punti: 1 }, senzaAppello: { oro: 0.2, senzaRiposo: true } },
  },

  // Cimitero: una tomba per ogni guardiano e boss. Quella di chi è stato battuto si apre, e lì si affronta la sua ombra: stesse mosse, senza buff e da sola,
  // con la forza presa dalla squadra che la sfida. Dà solo essenza. dopo: la regione da finire perché ci si possa entrare.
  // vita: quante volte l'attacco di tutta la squadra, con i suoi critici. danno: quanto toglie un suo colpo normale (molt 1), in parti della vita media della squadra.
  // nodi: anche lo skill tree conta. Con tanta essenza spesa nei rami della squadra ("quanta") l'ombra ha "vita" e "danno" in più, con meno in proporzione.
  // pesi: quanto conta un nodo di quella regione. Quelli dal Teatro in poi un quarto, perché molti servono solo contro il cerone, le pose, le leggi o nei piani a due squadre.
  // quanta deve restare più di quello che costano tutti i nodi di una squadra: oltre, le ombre smettono di seguirla
  // tratti: lo stesso con i tratti nascosti, quando tutti quelli della squadra sono svegli
  // gilda: quanto cambiano vita e danno contro la sua squadra, che con le reazioni fa più danni di quelli che si leggono nell'attacco. senza: gli stessi numeri quando non c'è Juan, che da solo fa quasi metà dei danni. pochi: se non sono in sei,
  // di quanto calano ancora: (quanti sono / 6) alla "vita" e al "danno"
  // La Campionessa lì ha pochissima vita perché la gilda scalda di rado il pubblico, e la sua regola lascia passare circa un ottavo di ogni colpo
  // premio: parte di "essenzaCapi" che dà la prima volta che la si batte, e poi ogni altra volta
  // I guardiani hanno poca vita apposta: si battono quasi sempre e in fretta, per fare essenza. I boss, che lasciano anche le lacrime, sono la sfida
  // lascito: l'essenza che lascia il becchino a chi batte la sua ombra. Che la si batta una volta sola lo sa il cimitero (grafica/becchino.js)
  // becchino: gli stessi numeri delle ombre, ma non ha una tomba tra le altre: si affronta davanti alle due pietre, vinta la prima Stampede
  // volte: quante volte insieme si può affrontare un'ombra, al massimo. È uno scontro solo: le barre di vita restano quelle, ognuna con la vita di tutte le volte, e anche i premi si sommano
  cimitero: {
    dopo: 'fucina', volte: 10, premio: { prima: 0.5, poi: 0.2 }, lascito: 350, quanta: 3000, pesi: { teatro: 0.25, tribunale: 0.25, giardino: 0.25, pozzo: 0.25 }, pochi: { vita: 0.3, danno: 0.5 }, quinto: 0.3,   // quinto: danno in più contro chi entra in cinque, dove i colpi si dividono su più persone
    ombre: {
      guardiano:   { vita: 6.04, danno: 0.642, nodi: { vita: 0.5, danno: 1.188 }, tratti: { vita: 0.2, danno: 0.45 }, gilda: { vita: 2.05, danno: 0.91, senza: { vita: 1.6, danno: 0.78 } } },
      re:          { vita: 18.2, danno: 0.23, nodi: { vita: 1.02, danno: 3.42 }, tratti: { vita: 0.15, danno: 0.5 }, gilda: { vita: 1.5, danno: 2.8, senza: { vita: 0.85, danno: 0.62 } } },
      capomastro:  { vita: 6.16, danno: 0.536, nodi: { vita: 0.625, danno: 1.5 }, tratti: { vita: 0.2, danno: 0.45 }, gilda: { vita: 2.5, danno: 0.7, senza: { vita: 1.6, danno: 0.65 } } },
      colosso:     { vita: 23.5, danno: 0.665, nodi: { vita: 0.813, danno: 1.813 }, tratti: { vita: 0.3, danno: 0.45 }, gilda: { vita: 1.14, danno: 0.89, senza: { vita: 0.98, danno: 0.57 } } },
      beniamino:   { vita: 5.6, danno: 0.607, nodi: { vita: 1.375, danno: 2.188 }, tratti: { vita: 0.45, danno: 0.9 }, gilda: { vita: 2.19, danno: 1.45, senza: { vita: 1.15, danno: 0.36 } } },
      campionessa: { vita: 48, danno: 0.33, nodi: { vita: 4, danno: 4.4 }, tratti: { vita: 0.25, danno: 0.75 }, gilda: { vita: 0.054, danno: 1.05, senza: { vita: 0.035, danno: 0.21 } } },
      mastro:      { vita: 7.12, danno: 0.893, nodi: { vita: 0.875, danno: 1.25 }, tratti: { vita: 0.3, danno: 0.45 }, gilda: { vita: 2.05, danno: 0.93, senza: { vita: 0.8, danno: 0.72 } } },
      regina:      { vita: 20.7, danno: 0.665, nodi: { vita: 1.063, danno: 1.75 }, tratti: { vita: 0.3, danno: 0.45 }, gilda: { vita: 1.42, danno: 0.77, senza: { vita: 1.06, danno: 0.7 } } },
      orologiaio:  { vita: 4.3, danno: 0.512, nodi: { vita: 1.438, danno: 2.188 }, tratti: { vita: 0.2, danno: 0.3 }, gilda: { vita: 1.9, danno: 0.66, senza: { vita: 1.04, danno: 0.45 } } },
      astronoma:   { vita: 1.52, danno: 0.174, nodi: { vita: 1.563, danno: 2.563 }, tratti: { vita: 0.45, danno: 0.6 }, gilda: { vita: 1.47, danno: 1.57, senza: { vita: 0.94, danno: 0.69 } } },
      suggeritore: { vita: 3.4, danno: 0.59, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.15, danno: 0.35 }, gilda: { vita: 1.35, danno: 0.78, senza: { vita: 1.25, danno: 0.65 } } },
      impresario:  { vita: 5.7, danno: 0.3, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.5, danno: 0.8 }, gilda: { vita: 0.57, danno: 1.08, senza: { vita: 0.78, danno: 1.43 } } },
      avvocato:    { vita: 2.88, danno: 0.45, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.15, danno: 0.35 }, gilda: { vita: 2.4, danno: 0.74, senza: { vita: 1.6, danno: 0.42 } } },
      giudice:     { vita: 2.2, danno: 0.38, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.4, danno: 0.55 }, gilda: { vita: 0.69, danno: 1.54, senza: { vita: 1.2, danno: 0.7 } } },
      spaventapasseri: { vita: 1.6, danno: 0.52, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.4, danno: 0.7 }, gilda: { vita: 1.56, danno: 1, senza: { vita: 1.63, danno: 0.73 } } },
      orso:        { vita: 1.4, danno: 0.41, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.4, danno: 0.7 }, gilda: { vita: 1.52, danno: 0.86, senza: { vita: 1.36, danno: 0.75 } } },
      giardiniera: { vita: 5.4, danno: 0.2, nodi: { vita: 2.2, danno: 0.4 }, tratti: { vita: 0.4, danno: 0.2 }, gilda: { vita: 2.95, danno: 2.05, senza: { vita: 1.55, danno: 0.6 } } },
      verricello:  { vita: 1.35, danno: 0.36, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.4, danno: 0.7 }, gilda: { vita: 2.52, danno: 0.97, senza: { vita: 1.63, danno: 0.75 } } },
      riflesso:    { vita: 1.5, danno: 0.39, nodi: { vita: 0.625, danno: 1.25 }, tratti: { vita: 0.4, danno: 0.7 }, gilda: { vita: 1.73, danno: 0.9, senza: { vita: 1.7, danno: 0.74 } } },
      custode:     { vita: 1.55, danno: 0.315, nodi: { vita: 0.8, danno: 1.6 }, tratti: { vita: 1.1, danno: 1.2 }, gilda: { vita: 2.68, danno: 1.27, senza: { vita: 1.72, danno: 0.74 } } },
    },
    becchino: { vita: 26, danno: 0.74, nodi: { vita: 0.8, danno: 2.9 }, tratti: { vita: 0.4, danno: 0.4 } },
  },

  // Zone già finite: dalla seconda volta i loro nemici seguono la squadra che entra, così una run dal piano 1 si finisce circa 6 volte su 10 con chi gioca attento.
  // Una zona che non è in questo elenco tiene sempre i numeri suoi. vita e danno: di quanto dividere l'attacco di tutta la squadra e la sua vita media per avere la vita e i colpi dei nemici.
  // Gli altri numeri sono logaritmi, dicono quello che attacco e vita da soli non dicono: 0,1 fa i nemici più forti di circa il 10%, -0,1 più deboli. Li trova prove/simula-adatta.js
  adatta: {
    // boss: quanto cambia ancora chi c'è all'ultimo piano, dove la regola del boss pesa di più o di meno a seconda di chi la affronta; saleBoss: quanto cresce in più con squadre molto più forti della zona. guardiano: come boss, al piano del guardiano. gilda: gli stessi numeri per la squadra della gilda. sale: quanto cresce ancora con squadre molto più forti della zona. eroi: quanto conta qui ognuno che c'è, oltre a quello che conta ovunque
    zone: {
      cripta: { vita: 47.7, danno: 63.6, boss: -0.25, gilda: { vita: 35.2, danno: 46.8, boss: -0.1 }, sale: -0.012, eroi: { chierica: -0.02, pietra: 0.03, gladiatrice: -0.02, fuochista: -0.08, assassino: -0.07 } },
      fucina: { vita: 258, danno: 230, boss: 0.06, saleBoss: 0.024, gilda: { vita: 195, danno: 174, boss: -0.05 }, sale: -0.02, eroi: { chierica: -0.03, pietra: -0.02, gladiatrice: 0.04, assassino: -0.07 } },
      arena: { vita: 1790, danno: 948, boss: -0.47, saleBoss: 0.138, gilda: { vita: 911, danno: 480, boss: -1.4 }, sale: -0.009, eroi: { chierica: 0.07, pietra: 0.26, gladiatrice: 0.13, fuochista: 0.07 } },
      castello: { vita: 8580, danno: 2270, boss: -0.07, gilda: { vita: 3130, danno: 826, boss: -0.13 }, sale: -0.003, eroi: { chierica: 0.13, pietra: 0.39, gladiatrice: 0.28, fuochista: 0.29, assassino: 0.14 } },
      osservatorio: { vita: 11600, danno: 1550, boss: -0.08, gilda: { vita: 11200, danno: 1490, boss: -0.04 }, sale: -0.043, eroi: { chierica: 0.12, pietra: -0.08, gladiatrice: -0.13, fuochista: -0.16, assassino: -0.06 } },
      teatro: { vita: 70300, danno: 4550, boss: 0.13, gilda: { vita: 63400, danno: 4090, boss: -0.36 }, sale: -0.045, eroi: { chierica: 0.06, pietra: -0.11, fuochista: 0.06, assassino: 0.05 } },
      tribunale: { vita: 190000, danno: 6000, boss: 0.08, gilda: { vita: 158000, danno: 4990, guardiano: 0.08 }, sale: -0.013, eroi: { chierica: -0.08, pietra: 0.15, gladiatrice: 0.09, fuochista: -0.07, assassino: -0.1 } },
      giardino: { vita: 922000, danno: 15600, boss: -0.45, gilda: { vita: 2300000, danno: 14600, boss: -0.45 }, sale: -0.036, eroi: { chierica: 0.14, pietra: -0.03, gladiatrice: 0.03, fuochista: -0.12, assassino: -0.02 } },
      pozzo: { vita: 1810000, danno: 30400, boss: -0.05, gilda: { vita: 4470000, danno: 28200, boss: -0.05 }, sale: -0.021, eroi: { chierica: 0.1, pietra: -0.15, assassino: 0.02 } },
    },
    vetro: 0.35,   // quanto conta l'attacco in più delle armi che tolgono vita, come per le ombre del cimitero
    // tanti: per quanti sono, rispetto a quattro. nodi: con lo skill tree tutto comprato. livello: per ogni livello medio. eroi e tratti: per ognuno che c'è e per ognuno sveglio
    pesi: {
      storia: { tanti: 0.41, nodi: 0.98, livello: 0, eroi: { chierica: 0.16, pietra: 0.11, fuochista: 0.16, assassino: 0.03 },
        tratti: { albaNera: 0.06, braceViva: 0.02, caldoBuono: 0.02, copreDuro: -0.08, eco: 0.03, filoTeso: 0.04, malocchio: 0.1, nessunoSolo: 0.14, occhioFalco: 0.05, parolaData: -0.07, pattoSangue: 0.02, primoPasso: 0.26, seteBattaglia: 0.05, spalleMuro: -0.08 } },
      gilda: { tanti: 0.62, nodi: 0.58, livello: -0.004, eroi: { juan: 0.49, vera: 0.18 } },
    },
  },

  // Stampede: finita la regione "dopo", i boss e i guardiani battuti fin lì escono tutti insieme dalle tombe. Due squadre da "quanti", con chi si vuole della storia e della gilda, e uno scontro a testa per ogni ondata:
  // ogni boss ha accanto un guardiano a caso, e quello che avanza sta con uno dei boss in "conTre", che da soli chiamano pochi aiutanti. Prima di ogni scontro la gilda offre "buff" buff, e ne vale uno solo per quello scontro, già potenziato. "senza": quelli che qui non servirebbero.
  // senzaRegole: i guardiani che da soli non fanno ciò che è tipico della loro regione, il cerone: con loro non escono i suoi buff.
  // chiude: la regione che resta chiusa finché non si vince. Vale per chi finisce "dopo" da qui in avanti: chi l'aveva già aperta la tiene. Se cade una delle due squadre bisogna ribattere il boss di "dopo", ripartendo dal suo guardiano con "restano" buff a squadra.
  // recupero e ritorno: parte della vita massima che riprende dopo ogni scontro chi è in piedi e chi è caduto.
  // I numeri di ogni nemico si leggono come nel cimitero, ma sono solo di qui. insieme: per quanto si moltiplicano quando sono in due o in tre. gilda: quanto cambiano contro sei della gilda; con meno, in proporzione
  stampede: {
    dopo: 'giardino', chiude: 'pozzo', quanti: 6, buff: 3, restano: 4, recupero: 0.25, ritorno: 0.25, premio: { prima: 0.5, poi: 0.2 }, senza: ['solleone', 'lanaGrossa', 'cambioGuardia', 'innesto', 'equinozio'],
    conTre: ['campionessa', 'regina', 'impresario', 'giudice'], senzaRegole: ['suggeritore'], insieme: { 2: { vita: 0.41, danno: 0.49 }, 3: { vita: 0.29, danno: 0.38 } },
    quanta: 3000, nodi: { vita: 0.8, danno: 1.4 }, tratti: { vita: 0.3, danno: 0.5 }, quinto: 0.3, gilda: { vita: 1.6, danno: 0.95 },
    ombre: {
      guardiano: { vita: 5.8, danno: 0.63 }, re: { vita: 16.7, danno: 0.39 }, capomastro: { vita: 6.16, danno: 0.536 }, colosso: { vita: 21.5, danno: 0.69 }, beniamino: { vita: 3.7, danno: 0.52 }, campionessa: { vita: 8.4, danno: 0.33 },
      mastro: { vita: 7.12, danno: 0.813 }, regina: { vita: 19.2, danno: 0.585 }, orologiaio: { vita: 3.57, danno: 0.512 }, astronoma: { vita: 1.64, danno: 0.195 }, suggeritore: { vita: 3.4, danno: 0.59 }, impresario: { vita: 3.23, danno: 0.285 },
      avvocato: { vita: 2.74, danno: 0.42 }, giudice: { vita: 4.65, danno: 0.31 }, spaventapasseri: { vita: 1.49, danno: 0.478 }, orso: { vita: 1.23, danno: 0.34 }, giardiniera: { vita: 5.2, danno: 0.265 },
    },
  },

  // per: chi lo può usare. iniziale: si possiede già al livello 0, senza bonus.
  // unico: il primo livello non è in vendita, lo dà il boss di quella regione. livelli: ogni voce sostituisce la precedente, non si somma.
  // dopo: il livello arriva in negozio quando si è finita quella regione. I livelli si comprano sempre uno alla volta, in ordine
  // dopoGilda: in negozio c'è solo dopo aver costruito la gilda
  // Effetti: attacco e vita si sommano ai valori di base, moltAttacco e moltVita li moltiplicano,
  // energiaBase è energia in più a ogni attacco base, intesaIniziale è l'Intesa a inizio scontro, curaLuce si somma alla cura di Luce,
  // critico e critDanno sono percentuali in più, accanto a quelle della forgia, colpiForti è la percentuale di danno in più delle mosse che costano punti e delle ulti,
  // moltConto moltiplica i danni della ulti Il conto, dal minimo al massimo,
  // curaPiu a quella di Cura (una volta e mezza sotto la soglia), scudoMassimo al massimo di Grazia, riflesso alla percentuale di Spigoli.
  // Percentuali in più, o in meno sotto lo zero: piuVelocita, piuCure di tutte le cure di un healer, piuPropri del danno delle mosse fatte nel proprio turno, ulti escluse,
  // piuFuori dei colpi fuori turno, piuBraci del danno delle braci, piuReazioni di quello delle reazioni che innesca, piuScudi degli scudi che dà, piuSpore del danno delle spore
  gear: {
    spada:      { slot: 'arma',     per: 'lui', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 27, dopo: 'cripta' }, { prezzo: 240, attacco: 76, dopo: 'fucina' }, { prezzo: 340, attacco: 190, dopo: 'castello' }, { prezzo: 460, attacco: 437, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1005, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, dopo: 'casa' }] },
    corazza:    { slot: 'armatura', per: 'lui', iniziale: true, livelli: [{ prezzo: 50, vita: 12 }, { prezzo: 110, vita: 30 }, { prezzo: 130, vita: 42, dopo: 'cripta' }, { prezzo: 200, vita: 130, dopo: 'fucina' }, { prezzo: 280, vita: 172, dopo: 'castello' }, { prezzo: 380, vita: 227, dopo: 'osservatorio' }, { prezzo: 1200, vita: 302, dopo: 'teatro' }, { prezzo: 2400, vita: 402, dopo: 'tribunale' }, { prezzo: 4800, vita: 535, dopo: 'giardino' }, { prezzo: 9600, vita: 712, dopo: 'casa' }] },
    arco:       { slot: 'arma',     per: 'lei', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 3 }, { prezzo: 160, attacco: 20, dopo: 'cripta' }, { prezzo: 240, attacco: 57, dopo: 'fucina' }, { prezzo: 340, attacco: 144, dopo: 'castello' }, { prezzo: 460, attacco: 331, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 761, dopo: 'teatro' }, { prezzo: 3000, attacco: 1750, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4025, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, dopo: 'casa' }] },
    mantello:   { slot: 'armatura', per: 'lei', iniziale: true, livelli: [{ prezzo: 50, vita: 8 }, { prezzo: 110, vita: 20 }, { prezzo: 130, vita: 28, dopo: 'cripta' }, { prezzo: 200, vita: 87, dopo: 'fucina' }, { prezzo: 280, vita: 115, dopo: 'castello' }, { prezzo: 380, vita: 152, dopo: 'osservatorio' }, { prezzo: 1200, vita: 202, dopo: 'teatro' }, { prezzo: 2400, vita: 269, dopo: 'tribunale' }, { prezzo: 4800, vita: 358, dopo: 'giardino' }, { prezzo: 9600, vita: 476, dopo: 'casa' }] },
    bastone:    { slot: 'arma',     per: 'chierica', iniziale: true, livelli: [{ prezzo: 60, attacco: 2, curaLuce: 1 }, { prezzo: 130, attacco: 3, curaLuce: 3 },
                  { prezzo: 160, attacco: 14, curaLuce: 4, curaPiu: 5, dopo: 'cripta' }, { prezzo: 240, attacco: 40, curaLuce: 8, curaPiu: 16, dopo: 'fucina' }, { prezzo: 340, attacco: 100, curaLuce: 15, curaPiu: 36, dopo: 'castello' }, { prezzo: 460, attacco: 230, curaLuce: 20, curaPiu: 48, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 529, curaLuce: 27, curaPiu: 64, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, curaLuce: 36, curaPiu: 85, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, curaLuce: 48, curaPiu: 113, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, curaLuce: 64, curaPiu: 150, dopo: 'casa' }] },
    veste:      { slot: 'armatura', per: 'chierica', iniziale: true, livelli: [{ prezzo: 50, vita: 8, scudoMassimo: 4 }, { prezzo: 110, vita: 20, scudoMassimo: 8 },
                  { prezzo: 130, vita: 26, scudoMassimo: 9, dopo: 'cripta' }, { prezzo: 200, vita: 83, scudoMassimo: 20, dopo: 'fucina' }, { prezzo: 280, vita: 109, scudoMassimo: 38, dopo: 'castello' }, { prezzo: 380, vita: 144, scudoMassimo: 50, dopo: 'osservatorio' }, { prezzo: 1200, vita: 192, scudoMassimo: 67, dopo: 'teatro' }, { prezzo: 2400, vita: 255, scudoMassimo: 89, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, scudoMassimo: 118, dopo: 'giardino' }, { prezzo: 9600, vita: 451, scudoMassimo: 156, dopo: 'casa' }] },
    pugni:      { slot: 'arma',     per: 'pietra', iniziale: true, livelli: [{ prezzo: 60, attacco: 2, riflesso: 5 }, { prezzo: 130, attacco: 4, riflesso: 10 },
                  { prezzo: 160, attacco: 14, riflesso: 15, dopo: 'cripta' }, { prezzo: 240, attacco: 42, riflesso: 20, dopo: 'fucina' }, { prezzo: 340, attacco: 102, riflesso: 25, dopo: 'castello' }, { prezzo: 460, attacco: 235, riflesso: 30, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 541, riflesso: 35, dopo: 'teatro' }, { prezzo: 3000, attacco: 1244, riflesso: 40, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2861, riflesso: 45, dopo: 'giardino' }, { prezzo: 12000, attacco: 6580, riflesso: 50, dopo: 'casa' }] },
    lastra:     { slot: 'armatura', per: 'pietra', iniziale: true, livelli: [{ prezzo: 50, vita: 15 }, { prezzo: 110, vita: 35 }, { prezzo: 130, vita: 46, dopo: 'cripta' }, { prezzo: 200, vita: 145, dopo: 'fucina' }, { prezzo: 280, vita: 190, dopo: 'castello' }, { prezzo: 380, vita: 251, dopo: 'osservatorio' }, { prezzo: 1200, vita: 334, dopo: 'teatro' }, { prezzo: 2400, vita: 444, dopo: 'tribunale' }, { prezzo: 4800, vita: 591, dopo: 'giardino' }, { prezzo: 9600, vita: 787, dopo: 'casa' }] },
    gemelle:    { slot: 'arma',     per: 'gladiatrice', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 27, dopo: 'cripta' }, { prezzo: 240, attacco: 76, dopo: 'fucina' }, { prezzo: 340, attacco: 189, dopo: 'castello' }, { prezzo: 460, attacco: 435, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1000, dopo: 'teatro' }, { prezzo: 3000, attacco: 2300, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5290, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, dopo: 'casa' }] },
    cuoio:      { slot: 'armatura', per: 'gladiatrice', iniziale: true, livelli: [{ prezzo: 50, vita: 11 }, { prezzo: 110, vita: 27 }, { prezzo: 130, vita: 38, dopo: 'cripta' }, { prezzo: 200, vita: 114, dopo: 'fucina' }, { prezzo: 280, vita: 153, dopo: 'castello' }, { prezzo: 380, vita: 202, dopo: 'osservatorio' }, { prezzo: 1200, vita: 269, dopo: 'teatro' }, { prezzo: 2400, vita: 358, dopo: 'tribunale' }, { prezzo: 4800, vita: 476, dopo: 'giardino' }, { prezzo: 9600, vita: 633, dopo: 'casa' }] },
    pala:       { slot: 'arma',     per: 'fuochista', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 30, dopo: 'cripta' }, { prezzo: 240, attacco: 40, dopo: 'fucina' }, { prezzo: 340, attacco: 100, dopo: 'castello' }, { prezzo: 460, attacco: 230, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 529, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, dopo: 'casa' }] },
    grembiule:  { slot: 'armatura', per: 'fuochista', iniziale: true, livelli: [{ prezzo: 50, vita: 10 }, { prezzo: 110, vita: 25 }, { prezzo: 130, vita: 35, dopo: 'cripta' }, { prezzo: 200, vita: 108, dopo: 'fucina' }, { prezzo: 280, vita: 143, dopo: 'castello' }, { prezzo: 380, vita: 189, dopo: 'osservatorio' }, { prezzo: 1200, vita: 251, dopo: 'teatro' }, { prezzo: 2400, vita: 334, dopo: 'tribunale' }, { prezzo: 4800, vita: 444, dopo: 'giardino' }, { prezzo: 9600, vita: 590, dopo: 'casa' }] },
    stiletti:   { slot: 'arma',     per: 'assassino', iniziale: true, livelli: [{ prezzo: 60, attacco: 2 }, { prezzo: 130, attacco: 4 }, { prezzo: 160, attacco: 32, dopo: 'cripta' }, { prezzo: 240, attacco: 92, dopo: 'fucina' }, { prezzo: 340, attacco: 229, dopo: 'castello' }, { prezzo: 460, attacco: 527, moltConto: 3, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1212, moltConto: 9, dopo: 'teatro' }, { prezzo: 3000, attacco: 2788, moltConto: 20, dopo: 'tribunale' }, { prezzo: 6000, attacco: 6412, moltConto: 40, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, moltConto: 60, dopo: 'casa' }] },
    mantoNotte: { slot: 'armatura', per: 'assassino', iniziale: true, livelli: [{ prezzo: 50, vita: 7 }, { prezzo: 110, vita: 18 }, { prezzo: 130, vita: 25, dopo: 'cripta' }, { prezzo: 200, vita: 84, dopo: 'fucina' }, { prezzo: 280, vita: 111, dopo: 'castello' }, { prezzo: 380, vita: 147, dopo: 'osservatorio' }, { prezzo: 1200, vita: 196, dopo: 'teatro' }, { prezzo: 2400, vita: 261, dopo: 'tribunale' }, { prezzo: 4800, vita: 347, dopo: 'giardino' }, { prezzo: 9600, vita: 461, dopo: 'casa' }] },
    cannone:    { slot: 'arma',     per: 'lui', livelli: [{ prezzo: 140, moltAttacco: 2, moltVita: 0.6 }, { prezzo: 160, attacco: 27, moltAttacco: 2, moltVita: 0.6, dopo: 'cripta' }, { prezzo: 240, attacco: 76, moltAttacco: 2, moltVita: 0.6, dopo: 'fucina' }, { prezzo: 340, attacco: 190, moltAttacco: 2, moltVita: 0.6, dopo: 'castello' }, { prezzo: 460, attacco: 437, moltAttacco: 2, moltVita: 0.6, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1005, moltAttacco: 2, moltVita: 0.6, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, moltAttacco: 2, moltVita: 0.6, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, moltAttacco: 2, moltVita: 0.6, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, moltAttacco: 2, moltVita: 0.6, dopo: 'casa' }] },
    zannaRe:    { slot: 'arma',     per: 'lui', unico: 'cripta', livelli: [{ attacco: 4, energiaBase: 6 }, { prezzo: 160, attacco: 24, energiaBase: 6, dopo: 'cripta' }, { prezzo: 240, attacco: 70, energiaBase: 6, dopo: 'fucina' }, { prezzo: 340, attacco: 175, energiaBase: 6, dopo: 'castello' }, { prezzo: 460, attacco: 402, energiaBase: 6, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 925, energiaBase: 6, dopo: 'teatro' }, { prezzo: 3000, attacco: 2128, energiaBase: 6, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4894, energiaBase: 6, dopo: 'giardino' }, { prezzo: 12000, attacco: 11256, energiaBase: 6, dopo: 'casa' }] },
    veloRe:     { slot: 'armatura', per: 'lei', unico: 'cripta', livelli: [{ vita: 20, intesaIniziale: 1 }, { prezzo: 130, vita: 25, intesaIniziale: 1, dopo: 'cripta' }, { prezzo: 200, vita: 78, intesaIniziale: 1, dopo: 'fucina' }, { prezzo: 280, vita: 103, intesaIniziale: 1, dopo: 'castello' }, { prezzo: 380, vita: 136, intesaIniziale: 1, dopo: 'osservatorio' }, { prezzo: 1200, vita: 181, intesaIniziale: 1, dopo: 'teatro' }, { prezzo: 2400, vita: 241, intesaIniziale: 1, dopo: 'tribunale' }, { prezzo: 4800, vita: 321, intesaIniziale: 1, dopo: 'giardino' }, { prezzo: 9600, vita: 428, intesaIniziale: 1, dopo: 'casa' }] },
    arcoOttone: { slot: 'arma',     per: 'lei', unico: 'fucina', livelli: [{ attacco: 18, energiaBase: 6 }, { prezzo: 240, attacco: 53, energiaBase: 6, dopo: 'fucina' }, { prezzo: 340, attacco: 134, energiaBase: 6, dopo: 'castello' }, { prezzo: 460, attacco: 308, energiaBase: 6, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 708, energiaBase: 6, dopo: 'teatro' }, { prezzo: 3000, attacco: 1628, energiaBase: 6, dopo: 'tribunale' }, { prezzo: 6000, attacco: 3744, energiaBase: 6, dopo: 'giardino' }, { prezzo: 12000, attacco: 8611, energiaBase: 6, dopo: 'casa' }] },
    piastra:    { slot: 'armatura', per: 'lui', unico: 'fucina', livelli: [{ vita: 38, intesaIniziale: 1 }, { prezzo: 200, vita: 120, intesaIniziale: 1, dopo: 'fucina' }, { prezzo: 280, vita: 159, intesaIniziale: 1, dopo: 'castello' }, { prezzo: 380, vita: 210, intesaIniziale: 1, dopo: 'osservatorio' }, { prezzo: 1200, vita: 279, intesaIniziale: 1, dopo: 'teatro' }, { prezzo: 2400, vita: 371, intesaIniziale: 1, dopo: 'tribunale' }, { prezzo: 4800, vita: 493, intesaIniziale: 1, dopo: 'giardino' }, { prezzo: 9600, vita: 655, intesaIniziale: 1, dopo: 'casa' }] },
    vesteBrace: { slot: 'armatura', per: 'chierica', unico: 'fucina', livelli: [{ vita: 24, scudoMassimo: 14 }, { prezzo: 200, vita: 75, scudoMassimo: 30, dopo: 'fucina' }, { prezzo: 280, vita: 99, scudoMassimo: 56, dopo: 'castello' }, { prezzo: 380, vita: 131, scudoMassimo: 74, dopo: 'osservatorio' }, { prezzo: 1200, vita: 174, scudoMassimo: 98, dopo: 'teatro' }, { prezzo: 2400, vita: 231, scudoMassimo: 130, dopo: 'tribunale' }, { prezzo: 4800, vita: 307, scudoMassimo: 173, dopo: 'giardino' }, { prezzo: 9600, vita: 408, scudoMassimo: 230, dopo: 'casa' }] },
    lamaCampionessa: { slot: 'arma',     per: 'lui', unico: 'arena', livelli: [{ attacco: 76, energiaBase: 6 }, { prezzo: 340, attacco: 190, energiaBase: 6, dopo: 'castello' }, { prezzo: 460, attacco: 437, energiaBase: 6, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1005, energiaBase: 6, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, energiaBase: 6, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, energiaBase: 6, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, energiaBase: 6, dopo: 'casa' }] },
    mantoApplausi:   { slot: 'armatura', per: 'lei', unico: 'arena', livelli: [{ vita: 87, intesaIniziale: 2 }, { prezzo: 280, vita: 115, intesaIniziale: 2, dopo: 'castello' }, { prezzo: 380, vita: 152, intesaIniziale: 2, dopo: 'osservatorio' }, { prezzo: 1200, vita: 202, intesaIniziale: 2, dopo: 'teatro' }, { prezzo: 2400, vita: 269, intesaIniziale: 2, dopo: 'tribunale' }, { prezzo: 4800, vita: 358, intesaIniziale: 2, dopo: 'giardino' }, { prezzo: 9600, vita: 476, intesaIniziale: 2, dopo: 'casa' }] },
    scettroTrionfo:  { slot: 'arma',     per: 'chierica', unico: 'arena', livelli: [{ attacco: 40, curaLuce: 8, curaPiu: 16, scudoMassimo: 7 }, { prezzo: 340, attacco: 100, curaLuce: 15, curaPiu: 36, scudoMassimo: 12, dopo: 'castello' }, { prezzo: 460, attacco: 230, curaLuce: 20, curaPiu: 48, scudoMassimo: 16, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 529, curaLuce: 27, curaPiu: 64, scudoMassimo: 21, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, curaLuce: 36, curaPiu: 85, scudoMassimo: 28, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, curaLuce: 48, curaPiu: 113, scudoMassimo: 37, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, curaLuce: 64, curaPiu: 150, scudoMassimo: 49, dopo: 'casa' }] },
    cuoreMarmo:      { slot: 'armatura', per: 'pietra', unico: 'arena', livelli: [{ vita: 135, riflesso: 10 }, { prezzo: 280, vita: 179, riflesso: 10, dopo: 'castello' }, { prezzo: 380, vita: 236, riflesso: 10, dopo: 'osservatorio' }, { prezzo: 1200, vita: 314, riflesso: 10, dopo: 'teatro' }, { prezzo: 2400, vita: 418, riflesso: 10, dopo: 'tribunale' }, { prezzo: 4800, vita: 556, riflesso: 10, dopo: 'giardino' }, { prezzo: 9600, vita: 740, riflesso: 10, dopo: 'casa' }] },
    lamaVetro:       { slot: 'arma',     per: 'lui', unico: 'castello', livelli: [{ attacco: 76, critDanno: 25 }, { prezzo: 340, attacco: 190, critDanno: 25, dopo: 'castello' }, { prezzo: 460, attacco: 437, critDanno: 25, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1005, critDanno: 25, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, critDanno: 25, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, critDanno: 25, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, critDanno: 25, dopo: 'casa' }] },
    arcoCristallo:   { slot: 'arma',     per: 'lei', unico: 'castello', livelli: [{ attacco: 57, critico: 10 }, { prezzo: 340, attacco: 144, critico: 10, dopo: 'castello' }, { prezzo: 460, attacco: 331, critico: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 761, critico: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 1750, critico: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4025, critico: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, critico: 10, dopo: 'casa' }] },
    vesteRosone:     { slot: 'armatura', per: 'chierica', unico: 'castello', livelli: [{ vita: 83, scudoMassimo: 25, critico: 10 }, { prezzo: 280, vita: 109, scudoMassimo: 47, critico: 10, dopo: 'castello' }, { prezzo: 380, vita: 144, scudoMassimo: 62, critico: 10, dopo: 'osservatorio' }, { prezzo: 1200, vita: 192, scudoMassimo: 82, critico: 10, dopo: 'teatro' }, { prezzo: 2400, vita: 255, scudoMassimo: 109, critico: 10, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, scudoMassimo: 145, critico: 10, dopo: 'giardino' }, { prezzo: 9600, vita: 451, scudoMassimo: 193, critico: 10, dopo: 'casa' }] },
    pugniSpecchio:   { slot: 'arma',     per: 'pietra', unico: 'castello', livelli: [{ attacco: 42, riflesso: 20, critico: 10 }, { prezzo: 340, attacco: 102, riflesso: 25, critico: 10, dopo: 'castello' }, { prezzo: 460, attacco: 235, riflesso: 30, critico: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 541, riflesso: 35, critico: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 1244, riflesso: 35, critico: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2861, riflesso: 35, critico: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 6580, riflesso: 35, critico: 10, dopo: 'casa' }] },
    gemelleSchegge:  { slot: 'arma',     per: 'gladiatrice', unico: 'castello', livelli: [{ attacco: 76, critDanno: 25 }, { prezzo: 340, attacco: 189, critDanno: 25, dopo: 'castello' }, { prezzo: 460, attacco: 435, critDanno: 25, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1000, critDanno: 25, dopo: 'teatro' }, { prezzo: 3000, attacco: 2300, critDanno: 25, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5290, critDanno: 25, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, critDanno: 25, dopo: 'casa' }] },
    palaCristallo:   { slot: 'arma',     per: 'fuochista', unico: 'castello', livelli: [{ attacco: 40, critico: 10 }, { prezzo: 340, attacco: 100, critico: 10, dopo: 'castello' }, { prezzo: 460, attacco: 230, critico: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 529, critico: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, critico: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, critico: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, critico: 10, dopo: 'casa' }] },
    lamaMeridiana:   { slot: 'arma',     per: 'lui', unico: 'osservatorio', livelli: [{ attacco: 190, colpiForti: 10 }, { prezzo: 460, attacco: 437, colpiForti: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1005, colpiForti: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, colpiForti: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, colpiForti: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, colpiForti: 10, dopo: 'casa' }] },
    arcoMeteora:     { slot: 'arma',     per: 'lei', unico: 'osservatorio', livelli: [{ attacco: 144, colpiForti: 10 }, { prezzo: 460, attacco: 331, colpiForti: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 761, colpiForti: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 1750, colpiForti: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4025, colpiForti: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, colpiForti: 10, dopo: 'casa' }] },
    mantoStellato:   { slot: 'armatura', per: 'chierica', unico: 'osservatorio', livelli: [{ vita: 109, scudoMassimo: 60 }, { prezzo: 380, vita: 144, scudoMassimo: 79, dopo: 'osservatorio' }, { prezzo: 1200, vita: 192, scudoMassimo: 105, dopo: 'teatro' }, { prezzo: 2400, vita: 255, scudoMassimo: 140, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, scudoMassimo: 186, dopo: 'giardino' }, { prezzo: 9600, vita: 451, scudoMassimo: 247, dopo: 'casa' }] },
    quadrante:       { slot: 'armatura', per: 'pietra', unico: 'osservatorio', livelli: [{ vita: 190, riflesso: 15 }, { prezzo: 380, vita: 251, riflesso: 15, dopo: 'osservatorio' }, { prezzo: 1200, vita: 334, riflesso: 15, dopo: 'teatro' }, { prezzo: 2400, vita: 444, riflesso: 15, dopo: 'tribunale' }, { prezzo: 4800, vita: 591, riflesso: 15, dopo: 'giardino' }, { prezzo: 9600, vita: 787, riflesso: 15, dopo: 'casa' }] },
    lancette:        { slot: 'arma',     per: 'gladiatrice', unico: 'osservatorio', livelli: [{ attacco: 189, colpiForti: 15 }, { prezzo: 460, attacco: 435, colpiForti: 15, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1000, colpiForti: 15, dopo: 'teatro' }, { prezzo: 3000, attacco: 2300, colpiForti: 15, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5290, colpiForti: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, colpiForti: 15, dopo: 'casa' }] },
    palaCometa:      { slot: 'arma',     per: 'fuochista', unico: 'osservatorio', livelli: [{ attacco: 100, colpiForti: 10 }, { prezzo: 460, attacco: 230, colpiForti: 10, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 529, colpiForti: 10, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, colpiForti: 10, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, colpiForti: 10, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, colpiForti: 10, dopo: 'casa' }] },
    mezzanotte:      { slot: 'arma',     per: 'assassino', unico: 'osservatorio', livelli: [{ attacco: 229, colpiForti: 15 }, { prezzo: 460, attacco: 527, colpiForti: 15, moltConto: 3, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 1212, colpiForti: 15, moltConto: 9, dopo: 'teatro' }, { prezzo: 3000, attacco: 2788, colpiForti: 15, moltConto: 20, dopo: 'tribunale' }, { prezzo: 6000, attacco: 6412, colpiForti: 15, moltConto: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, colpiForti: 15, moltConto: 20, dopo: 'casa' }] },
    lamaSipario:     { slot: 'arma',     per: 'lui', unico: 'teatro', livelli: [{ attacco: 437, critDanno: 35 }, { prezzo: 1500, attacco: 1005, critDanno: 35, dopo: 'teatro' }, { prezzo: 3000, attacco: 2312, critDanno: 35, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, critDanno: 35, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, critDanno: 35, dopo: 'casa' }] },
    arcoRibalta:     { slot: 'arma',     per: 'lei', unico: 'teatro', livelli: [{ attacco: 331, critico: 15 }, { prezzo: 1500, attacco: 761, critico: 15, dopo: 'teatro' }, { prezzo: 3000, attacco: 1750, critico: 15, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4025, critico: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, critico: 15, dopo: 'casa' }] },
    abitoScena:      { slot: 'armatura', per: 'chierica', unico: 'teatro', livelli: [{ vita: 144, scudoMassimo: 60, critico: 15 }, { prezzo: 1200, vita: 192, scudoMassimo: 80, critico: 15, dopo: 'teatro' }, { prezzo: 2400, vita: 255, scudoMassimo: 106, critico: 15, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, scudoMassimo: 141, critico: 15, dopo: 'giardino' }, { prezzo: 9600, vita: 451, scudoMassimo: 188, critico: 15, dopo: 'casa' }] },
    mascheraGesso:   { slot: 'armatura', per: 'pietra', unico: 'teatro', livelli: [{ vita: 265, riflesso: 15 }, { prezzo: 1200, vita: 352, riflesso: 15, dopo: 'teatro' }, { prezzo: 2400, vita: 468, riflesso: 15, dopo: 'tribunale' }, { prezzo: 4800, vita: 622, riflesso: 15, dopo: 'giardino' }, { prezzo: 9600, vita: 827, riflesso: 15, dopo: 'casa' }] },
    doppioFioretto:  { slot: 'arma',     per: 'gladiatrice', unico: 'teatro', livelli: [{ attacco: 435, critDanno: 35 }, { prezzo: 1500, attacco: 1000, critDanno: 35, dopo: 'teatro' }, { prezzo: 3000, attacco: 2300, critDanno: 35, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5290, critDanno: 35, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, critDanno: 35, dopo: 'casa' }] },
    lanternaMagica:  { slot: 'arma',     per: 'fuochista', unico: 'teatro', livelli: [{ attacco: 230, critico: 15 }, { prezzo: 1500, attacco: 529, critico: 15, dopo: 'teatro' }, { prezzo: 3000, attacco: 1217, critico: 15, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, critico: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, critico: 15, dopo: 'casa' }] },
    ultimaBattuta:   { slot: 'arma',     per: 'assassino', unico: 'teatro', livelli: [{ attacco: 527, critDanno: 35, moltConto: 3 }, { prezzo: 1500, attacco: 1212, critDanno: 35, moltConto: 9, dopo: 'teatro' }, { prezzo: 3000, attacco: 2788, critDanno: 35, moltConto: 20, dopo: 'tribunale' }, { prezzo: 6000, attacco: 6412, critDanno: 35, moltConto: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, critDanno: 35, moltConto: 20, dopo: 'casa' }] },
    lamaVerdetto:    { slot: 'arma',     per: 'lui', unico: 'tribunale', livelli: [{ attacco: 1005, colpiForti: 15 }, { prezzo: 3000, attacco: 2312, colpiForti: 15, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5318, colpiForti: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, colpiForti: 15, dopo: 'casa' }] },
    arcoEditto:      { slot: 'arma',     per: 'lei', unico: 'tribunale', livelli: [{ attacco: 761, critDanno: 35 }, { prezzo: 3000, attacco: 1750, critDanno: 35, dopo: 'tribunale' }, { prezzo: 6000, attacco: 4025, critDanno: 35, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, critDanno: 35, dopo: 'casa' }] },
    togaBianca:      { slot: 'armatura', per: 'chierica', unico: 'tribunale', livelli: [{ vita: 192, scudoMassimo: 90, critico: 15 }, { prezzo: 2400, vita: 255, scudoMassimo: 120, critico: 15, dopo: 'tribunale' }, { prezzo: 4800, vita: 339, scudoMassimo: 160, critico: 15, dopo: 'giardino' }, { prezzo: 9600, vita: 451, scudoMassimo: 213, critico: 15, dopo: 'casa' }] },
    corazzaColonna:  { slot: 'armatura', per: 'pietra', unico: 'tribunale', livelli: [{ vita: 334, riflesso: 20 }, { prezzo: 2400, vita: 444, riflesso: 20, dopo: 'tribunale' }, { prezzo: 4800, vita: 591, riflesso: 20, dopo: 'giardino' }, { prezzo: 9600, vita: 787, riflesso: 20, dopo: 'casa' }] },
    spadeEditto:     { slot: 'arma',     per: 'gladiatrice', unico: 'tribunale', livelli: [{ attacco: 1001, colpiForti: 20 }, { prezzo: 3000, attacco: 2302, colpiForti: 20, dopo: 'tribunale' }, { prezzo: 6000, attacco: 5295, colpiForti: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 12178, colpiForti: 20, dopo: 'casa' }] },
    palaCeralacca:   { slot: 'arma',     per: 'fuochista', unico: 'tribunale', livelli: [{ attacco: 529, colpiForti: 15 }, { prezzo: 3000, attacco: 1217, colpiForti: 15, dopo: 'tribunale' }, { prezzo: 6000, attacco: 2799, colpiForti: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, colpiForti: 15, dopo: 'casa' }] },
    pennaVerdetto:   { slot: 'arma',     per: 'assassino', unico: 'tribunale', livelli: [{ attacco: 1212, critico: 15, moltConto: 9 }, { prezzo: 3000, attacco: 2788, critico: 15, moltConto: 20, dopo: 'tribunale' }, { prezzo: 6000, attacco: 6412, critico: 15, moltConto: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, critico: 15, moltConto: 20, dopo: 'casa' }] },
    lamaBrina:       { slot: 'arma',     per: 'lui', unico: 'giardino', livelli: [{ attacco: 2312, critico: 15 }, { prezzo: 6000, attacco: 5318, critico: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, critico: 15, dopo: 'casa' }] },
    arcoRovo:        { slot: 'arma',     per: 'lei', unico: 'giardino', livelli: [{ attacco: 1750, colpiForti: 20 }, { prezzo: 6000, attacco: 4025, colpiForti: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, colpiForti: 20, dopo: 'casa' }] },
    mantoPetali:     { slot: 'armatura', per: 'chierica', unico: 'giardino', livelli: [{ vita: 270, scudoMassimo: 140, critico: 15 }, { prezzo: 4800, vita: 359, scudoMassimo: 186, critico: 15, dopo: 'giardino' }, { prezzo: 9600, vita: 477, scudoMassimo: 247, critico: 15, dopo: 'casa' }] },
    corazzaCorteccia: { slot: 'armatura', per: 'pietra', unico: 'giardino', livelli: [{ vita: 465, riflesso: 25 }, { prezzo: 4800, vita: 618, riflesso: 25, dopo: 'giardino' }, { prezzo: 9600, vita: 821, riflesso: 25, dopo: 'casa' }] },
    cesoieGemelle:   { slot: 'arma',     per: 'gladiatrice', unico: 'giardino', livelli: [{ attacco: 2302, critico: 15 }, { prezzo: 6000, attacco: 5295, critico: 15, dopo: 'giardino' }, { prezzo: 12000, attacco: 12178, critico: 15, dopo: 'casa' }] },
    palaTorba:       { slot: 'arma',     per: 'fuochista', unico: 'giardino', livelli: [{ attacco: 1217, critDanno: 40 }, { prezzo: 6000, attacco: 2799, critDanno: 40, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, critDanno: 40, dopo: 'casa' }] },
    spinaGelo:       { slot: 'arma',     per: 'assassino', unico: 'giardino', livelli: [{ attacco: 2788, colpiForti: 20, moltConto: 20 }, { prezzo: 6000, attacco: 6412, colpiForti: 20, moltConto: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, colpiForti: 20, moltConto: 20, dopo: 'casa' }] },
    lamaPozzo:       { slot: 'arma',     per: 'lui', unico: 'pozzo', livelli: [{ attacco: 5318, critDanno: 45 }, { prezzo: 12000, attacco: 12231, critDanno: 45, dopo: 'casa' }] },
    arcoCarrucola:   { slot: 'arma',     per: 'lei', unico: 'pozzo', livelli: [{ attacco: 4025, critico: 20 }, { prezzo: 12000, attacco: 9258, critico: 20, dopo: 'casa' }] },
    campanella: { slot: 'arma',     per: 'prefica', iniziale: true, livelli: [{ prezzo: 60, attacco: 2, curaLuce: 1 }, { prezzo: 130, attacco: 4, curaLuce: 3 }, { prezzo: 160, attacco: 18, curaLuce: 4, curaPiu: 5, dopo: 'cripta' }, { prezzo: 240, attacco: 50, curaLuce: 8, curaPiu: 16, dopo: 'fucina' }, { prezzo: 340, attacco: 125, curaLuce: 15, curaPiu: 36, dopo: 'castello' }, { prezzo: 460, attacco: 288, curaLuce: 20, curaPiu: 48, dopo: 'osservatorio' }, { prezzo: 1500, attacco: 661, curaLuce: 27, curaPiu: 64, dopo: 'teatro' }, { prezzo: 3000, attacco: 1521, curaLuce: 36, curaPiu: 85, dopo: 'tribunale' }, { prezzo: 6000, attacco: 3499, curaLuce: 48, curaPiu: 113, dopo: 'giardino' }, { prezzo: 12000, attacco: 8047, curaLuce: 64, curaPiu: 150, dopo: 'casa' }] },
    veloLutto:  { slot: 'armatura', per: 'prefica', iniziale: true, livelli: [{ prezzo: 50, vita: 9 }, { prezzo: 110, vita: 22 }, { prezzo: 130, vita: 29, dopo: 'cripta' }, { prezzo: 200, vita: 91, dopo: 'fucina' }, { prezzo: 280, vita: 120, dopo: 'castello' }, { prezzo: 380, vita: 158, dopo: 'osservatorio' }, { prezzo: 1200, vita: 211, dopo: 'teatro' }, { prezzo: 2400, vita: 281, dopo: 'tribunale' }, { prezzo: 4800, vita: 373, dopo: 'giardino' }, { prezzo: 9600, vita: 496, dopo: 'casa' }] },
    mantoAcqua:      { slot: 'armatura', per: 'chierica', unico: 'pozzo', livelli: [{ vita: 359, scudoMassimo: 186, critico: 15 }, { prezzo: 9600, vita: 477, scudoMassimo: 247, critico: 15, dopo: 'casa' }] },
    corazzaVera:     { slot: 'armatura', per: 'pietra', unico: 'pozzo', livelli: [{ vita: 618, riflesso: 30 }, { prezzo: 9600, vita: 822, riflesso: 30, dopo: 'casa' }] },
    gemelleMoneta:   { slot: 'arma',     per: 'gladiatrice', unico: 'pozzo', livelli: [{ attacco: 5295, critDanno: 45 }, { prezzo: 12000, attacco: 12178, critDanno: 45, dopo: 'casa' }] },
    palaMota:        { slot: 'arma',     per: 'fuochista', unico: 'pozzo', livelli: [{ attacco: 2799, colpiForti: 25 }, { prezzo: 12000, attacco: 6438, colpiForti: 25, dopo: 'casa' }] },
    ultimoSoldo:     { slot: 'arma',     per: 'assassino', unico: 'pozzo', livelli: [{ attacco: 6412, critDanno: 45, moltConto: 20 }, { prezzo: 12000, attacco: 14748, critDanno: 45, moltConto: 20, dopo: 'casa' }] },
    campanaSommersa: { slot: 'arma',     per: 'prefica', unico: 'pozzo', livelli: [{ attacco: 3499, curaLuce: 48, curaPiu: 113, critico: 15 }, { prezzo: 12000, attacco: 8047, curaLuce: 64, curaPiu: 150, critico: 15, dopo: 'casa' }] },
    // Armi alternative: una a testa, anche in "gilda". Forti in una cosa e deboli in un'altra, così cambiano come si gioca e non quanto si è forti
    spadone:        { slot: 'arma',     per: 'lui', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 1005, colpiForti: 30, piuVelocita: -12 }, { prezzo: 3000, attacco: 2312, colpiForti: 30, piuVelocita: -12 }, { prezzo: 6000, attacco: 5318, colpiForti: 30, piuVelocita: -12, dopo: 'giardino' }, { prezzo: 12000, attacco: 12231, colpiForti: 30, piuVelocita: -12, dopo: 'casa' }] },
    arcoCorto:      { slot: 'arma',     per: 'lei', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 761, moltAttacco: 0.85, piuVelocita: 20 }, { prezzo: 3000, attacco: 1750, moltAttacco: 0.85, piuVelocita: 20 }, { prezzo: 6000, attacco: 4025, moltAttacco: 0.85, piuVelocita: 20, dopo: 'giardino' }, { prezzo: 12000, attacco: 9258, moltAttacco: 0.85, piuVelocita: 20, dopo: 'casa' }] },
    mazzaPenitente: { slot: 'arma',     per: 'chierica', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 529, curaLuce: 27, curaPiu: 64, moltAttacco: 2, piuCure: -30 }, { prezzo: 3000, attacco: 1217, curaLuce: 36, curaPiu: 85, moltAttacco: 2, piuCure: -30 }, { prezzo: 6000, attacco: 2799, curaLuce: 48, curaPiu: 113, moltAttacco: 2, piuCure: -30, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, curaLuce: 64, curaPiu: 150, moltAttacco: 2, piuCure: -30, dopo: 'casa' }] },
    ricci:          { slot: 'arma',     per: 'pietra', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 541, riflesso: 90, moltAttacco: 0.4 }, { prezzo: 3000, attacco: 1244, riflesso: 100, moltAttacco: 0.4 }, { prezzo: 6000, attacco: 2861, riflesso: 110, moltAttacco: 0.4, dopo: 'giardino' }, { prezzo: 12000, attacco: 6580, riflesso: 120, moltAttacco: 0.4, dopo: 'casa' }] },
    contropunte:    { slot: 'arma',     per: 'gladiatrice', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 1000, piuFuori: 35, piuPropri: -30 }, { prezzo: 3000, attacco: 2300, piuFuori: 35, piuPropri: -30 }, { prezzo: 6000, attacco: 5290, piuFuori: 35, piuPropri: -30, dopo: 'giardino' }, { prezzo: 12000, attacco: 12167, piuFuori: 35, piuPropri: -30, dopo: 'casa' }] },
    attizzatoio:    { slot: 'arma',     per: 'fuochista', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 529, piuBraci: 30, moltVita: 0.75 }, { prezzo: 3000, attacco: 1217, piuBraci: 30, moltVita: 0.75 }, { prezzo: 6000, attacco: 2799, piuBraci: 30, moltVita: 0.75, dopo: 'giardino' }, { prezzo: 12000, attacco: 6438, piuBraci: 30, moltVita: 0.75, dopo: 'casa' }] },
    lamaUsuraio:    { slot: 'arma',     per: 'assassino', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 1212, moltConto: 13, moltAttacco: 0.7 }, { prezzo: 3000, attacco: 2788, moltConto: 30, moltAttacco: 0.7 }, { prezzo: 6000, attacco: 6412, moltConto: 60, moltAttacco: 0.7, dopo: 'giardino' }, { prezzo: 12000, attacco: 14748, moltConto: 90, moltAttacco: 0.7, dopo: 'casa' }] },
    turiboloNero:   { slot: 'arma',     per: 'prefica', dopoGilda: true, livelli: [{ prezzo: 1500, attacco: 661, curaLuce: 27, curaPiu: 64, piuCure: 35, moltAttacco: 0.4 }, { prezzo: 3000, attacco: 1521, curaLuce: 36, curaPiu: 85, piuCure: 35, moltAttacco: 0.4 }, { prezzo: 6000, attacco: 3499, curaLuce: 48, curaPiu: 113, piuCure: 35, moltAttacco: 0.4, dopo: 'giardino' }, { prezzo: 12000, attacco: 8047, curaLuce: 64, curaPiu: 150, piuCure: 35, moltAttacco: 0.4, dopo: 'casa' }] },
    // Il gear per le ulti: quattro pezzi a testa, uno per ogni ulti e un'armatura per quelle in due.
    // ulti: quella che cambia, e solo quella. piu: quanto si aggiunge ai suoi numeri, dopo i nodi. Con John e Jane basta che lo indossi uno dei due.
    // inDue: parte dell'energia che resta a chi lo indossa quando ne lancia una insieme a un compagno.
    // come, da: i numeri e i prezzi sono quelli di quel pezzo, a partire dal livello che arriva finendo quella regione; li copia il codice qui sotto. effetti: quello che ha in più a ogni livello
    lamaCrocevia: { slot: 'arma', per: 'lui', ulti: 'fuocoIncrociato', piu: { molt: 1.2 }, come: 'spada', da: 'castello' },
    lamaAzzardo: { slot: 'arma', per: 'lui', ulti: 'tuttoONiente', piu: { perPunto: 0.2 }, come: 'spada', da: 'osservatorio' },
    corazzaSpalle: { slot: 'armatura', per: 'lui', ulti: 'schiena', piu: { difesa: 1, risposta: 0.2 }, come: 'corazza', da: 'castello' },
    corazzaGiuramento: { slot: 'armatura', per: 'lui', ulti: 'promessa', piu: { somma: 0.2, attira: 2 }, come: 'corazza', da: 'teatro' },
    lamaPostoVuoto: { slot: 'arma', per: 'lui', ulti: 'fiancoVuoto', piu: { molt: 0.8 }, come: 'spada', da: 'giardino' },
    lamaCicatrice: { slot: 'arma', per: 'lui', ulti: 'ancoraInPiedi', piu: { ferito: 2 }, come: 'spada', da: 'giardino' },
    corazzaSuperstite: { slot: 'armatura', per: 'lui', ulti: 'chiResta', piu: { scudoParte: 0.1, attira: 1 }, come: 'corazza', da: 'giardino' },
    arcoGrandine: { slot: 'arma', per: 'lei', ulti: 'tempesta', piu: { molt: 0.7 }, come: 'arco', da: 'castello' },
    arcoRipetizione: { slot: 'arma', per: 'lei', ulti: 'bottaERisposta', piu: { colpi: 2 }, come: 'arco', da: 'castello' },
    mantelloScatto: { slot: 'armatura', per: 'lei', ulti: 'adesso', piu: { scudoParte: 0.15 }, come: 'mantello', da: 'castello' },
    arcoVedovo: { slot: 'arma', per: 'lei', ulti: 'frecciaPerDue', piu: { suMarchiati: 0.5 }, come: 'arco', da: 'giardino' },
    arcoFilaIndiana: { slot: 'arma', per: 'lei', ulti: 'unaDopoLaltra', piu: { molt: 1 }, come: 'arco', da: 'giardino' },
    mantelloApnea: { slot: 'armatura', per: 'lei', ulti: 'fiatoSospeso', piu: { scudoParte: 0.25 }, come: 'mantello', da: 'giardino' },
    mantelloParola: { slot: 'armatura', per: 'lei', ulti: 'mantenuta', piu: { molt: 0.9 }, come: 'mantello', da: 'teatro' },
    bastoneAurora: { slot: 'arma', per: 'chierica', ulti: 'alba', piu: { curaParte: 0.15, rialza: 0.3 }, come: 'bastone', da: 'castello' },
    bastoneLitania: { slot: 'arma', per: 'chierica', ulti: 'litania', piu: { punti: 1 }, come: 'bastone', da: 'castello' },
    vesteVespri: { slot: 'armatura', per: 'chierica', ulti: 'vespro', piu: { scudoParte: 0.1 }, come: 'veste', da: 'castello' },
    mantoComunione: { slot: 'armatura', per: 'chierica', inDue: 0.3, come: 'veste', da: 'castello' },
    pugniValanga: { slot: 'arma', per: 'pietra', ulti: 'frana', piu: { molt: 1 }, come: 'pugni', da: 'castello' },
    pugniFaglia: { slot: 'arma', per: 'pietra', ulti: 'scossa', piu: { molt: 0.6, stordisce: 0.25 }, come: 'pugni', da: 'osservatorio' },
    lastraViva: { slot: 'armatura', per: 'pietra', ulti: 'pelleDiPietra', piu: { granitoTutti: 1 }, come: 'lastra', da: 'castello' },
    corazzaIncastro: { slot: 'armatura', per: 'pietra', inDue: 0.3, come: 'lastra', da: 'castello' },
    gemelleIncalzanti: { slot: 'arma', per: 'gladiatrice', ulti: 'toccaAMe', piu: { raffica: 1 }, come: 'gemelle', da: 'castello' },
    gemelleCondanna: { slot: 'arma', per: 'gladiatrice', ulti: 'polliceVerso', piu: { molt: 0.4, esegue: { sotto: 0.15 } }, come: 'gemelle', da: 'castello' },
    cuoioSentinella: { slot: 'armatura', per: 'gladiatrice', ulti: 'nessunoPassa', piu: { vigila: 1 }, come: 'cuoio', da: 'teatro' },
    cuoioAlleanza: { slot: 'armatura', per: 'gladiatrice', inDue: 0.3, come: 'cuoio', da: 'castello' },
    palaIncendio: { slot: 'arma', per: 'fuochista', ulti: 'divampa', piu: { braci: 1, molt: 0.5 }, come: 'pala', da: 'castello' },
    palaPira: { slot: 'arma', per: 'fuochista', ulti: 'catasta', piu: { perBrace: 0.3 }, come: 'pala', da: 'castello' },
    grembiuleCenere: { slot: 'armatura', per: 'fuochista', ulti: 'terraBruciata', piu: { cova: 1 }, come: 'grembiule', da: 'osservatorio' },
    grembiuleSodale: { slot: 'armatura', per: 'fuochista', inDue: 0.3, come: 'grembiule', da: 'castello' },
    mantoStrozzino: { slot: 'armatura', per: 'assassino', ulti: 'ilConto', effetti: { moltConto: 1.25 }, come: 'mantoNotte', da: 'osservatorio' },
    stilettiBuio: { slot: 'arma', per: 'assassino', ulti: 'lamaNelBuio', piu: { molt: 1.2 }, come: 'stiletti', da: 'teatro' },
    stilettiLesti: { slot: 'arma', per: 'assassino', ulti: 'manoLesta', piu: { punti: 1 }, come: 'stiletti', da: 'tribunale' },
    mantoComplice: { slot: 'armatura', per: 'assassino', inDue: 0.3, come: 'mantoNotte', da: 'osservatorio' },
    campanaRitorno: { slot: 'arma', per: 'prefica', ulti: 'requiem', piu: { rialza: 0.3 }, come: 'campanella', da: 'giardino' },
    campanaSangue: { slot: 'arma', per: 'prefica', ulti: 'bloodCurse', piu: { sangue: { parte: 0.1 } }, come: 'campanella', da: 'giardino' },
    veloNovena: { slot: 'armatura', per: 'prefica', ulti: 'bloodCurse', piu: { sangue: { turni: 1 } }, come: 'veloLutto', da: 'giardino' },
    veloVedova: { slot: 'armatura', per: 'prefica', inDue: 0.3, come: 'veloLutto', da: 'giardino' },
  },

  // Tempra: resta al personaggio, qualunque arma impugni, e si compra un livello alla volta. dopo: la regione da finire perché il fabbro riapra
  // critico e danno si sommano a critProbabilita e critMoltiplicatore. Ogni livello sostituisce il precedente
  forgia: {
    dopo: 'arena',
    livelli: [{ prezzo: 60, critico: 0.2, danno: 0.5 }, { prezzo: 90, critico: 0.4, danno: 0.5 }, { prezzo: 120, critico: 0.6, danno: 0.5 }],
    // Sovratempra: una volta sola per personaggio, con la tempra al massimo. cambio: quanto danno critico dà ogni punto di probabilità oltre il 100%, contando anche buff, tratti e nodi della run
    sovratempra: { prezzo: 300, cambio: 1 },
    // Tempra votiva: solo per quel personaggio, una volta sola. ricarica: energia in più per la sua ulti, moltiplicata per la parte di vita che manca adesso a tutta la squadra. Chi è a terra conta per intero
    votiva: { per: 'chierica', prezzo: 300, ricarica: 1 },
    // Conto in rosso: solo per quel personaggio, una volta sola. Per Il conto la difesa di ogni nemico vale -difesa, qualunque abbia: il danno puro la salta già, e così ne fa altrettanto in più. conta: quante volte vale la vita persa dalla squadra, per caricarlo
    inRosso: { per: 'assassino', prezzo: 1690000, difesa: 0.6, conta: 2 },
  },

  // Substat: ogni pezzo di gear comprato o trovato ne ha tre, fisse e deboli. Con le rune della Vena si cambiano una alla volta: prima si dice quale riga e quale stat si vuole, poi si tira.
  // Da quale regione si può tirare lo dice "bottega". voci: quanto dà ognuna, in percento, con un tiro basso, medio e alto. per: solo per chi ha quel ruolo.
  // probabilita: quanto spesso esce la stat voluta. garanzia: entro quanti tiri sullo stesso pezzo esce di sicuro. garantito: il tiro più basso che può uscire allora (0 basso, 1 medio, 2 alto). gradi: quanto spesso escono basso, medio e alto.
  // Ritirando la stat che la riga ha già si sale sempre di almeno un grado.
  // base: le tre di partenza, tutte basse. Sono uguali per tutti i pezzi di un personaggio per quel posto, così un pezzo nuovo si giudica da quello che dà lui. altri: chi non ha un ruolo suo nell'elenco
  substat: {
    probabilita: 0.5, garanzia: 2, garantito: 1, gradi: [0.3, 0.45, 0.25],
    voci: { attacco: [1, 2, 3], vita: [1, 3, 5], critico: [1, 2, 3], critDanno: [2, 4, 7], ricarica: [2, 5, 8], velocita: [1, 2, 3], cure: [2, 4, 6] },
    per: { cure: 'healer' },
    base: {
      altri:  { arma: ['attacco', 'vita', 'ricarica'], armatura: ['vita', 'velocita', 'critDanno'] },
      healer: { arma: ['attacco', 'critDanno', 'vita'], armatura: ['vita', 'critico', 'cure'] },
      tank:   { arma: ['critico', 'velocita', 'vita'], armatura: ['vita', 'attacco', 'ricarica'] },
      dot:    { arma: ['attacco', 'critDanno', 'vita'], armatura: ['vita', 'critico', 'ricarica'] },
    },
  },

  // La Vena: pochi scontri di fila contro i nemici di una zona già finita, forti quanto la squadra che entra (come in "adatta"). Dà solo rune, e solo vincendola tutta.
  // zone: tra quante delle ultime zone finite si estrae. Quelle a due squadre e Casa non contano. piani: da quali piani vengono gli scontri. vita e danno: quanto cambiano i nemici rispetto a quella zona, perché qui non ci sono buff
  vena: { rune: 3, zone: 3, piani: [1, 3], vita: 0.5, danno: 2.1 },

  // Effetti dei critici, uno per personaggio: si scelgono gratis dal fabbro, e nel camerino durante la run. Valgono per i colpi di chi lo porta, non per la ulti di John e Jane.
  // dopo: la regione da finire. base: quello che hanno tutti finché non si sceglie
  // ferita: parte del danno che il nemico subisce in più a inizio turno. eco: parte del danno che prende anche il nemico più debole tra gli altri senza scudo.
  // struccante: strati di cerone tolti a chi ne ha di più, e parte della sua vita massima che recupera
  effettiCritici: {
    dopo: 'osservatorio', base: 'ferita',
    lista: { ferita: { parte: 0.25 }, eco: { parte: 0.35 }, struccante: { strati: 1, cura: 0.03 } },
  },

  // I nodi grandi. Dove stanno e quale chiedono prima lo decide "albero", qui sotto. cambia: la mossa o la passiva di cui modifica la descrizione, in testoNodo o nel testo indicato da testo.
  // regione: si apre finendo quella regione.
  // stat: statistiche in più, in parti di quelle con il gear addosso; critico e dannoCritico si sommano a quelli di "generali"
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
    primaTu:           { ramo: 'chierica', costo: 32, cambia: 'benedizione', testo: 'testoAnticipo', anticipa: 1, costoPunti: 2 },   // anticipa: parte del suo turno intero di cui l'alleato va avanti. costoPunti: quanto costa la mossa con il nodo
    pugnoPesante:       { ramo: 'pietra', costo: 14, cambia: 'pugno', ritardo: 20 },
    granitoTriplo:      { ramo: 'pietra', costo: 20, cambia: 'granito', colpi: 4 },
    provocazioneSolida: { ramo: 'pietra', costo: 28, cambia: 'provocazione', colpi: 1 },
    unoDueSbilancia:    { ramo: 'gladiatrice', costo: 14, cambia: 'unoDue', sbilanciato: 1 },
    terzaRisposta:      { ramo: 'gladiatrice', costo: 20, cambia: 'fuoriTurno', colpi: 3 },
    spallaDura:         { ramo: 'gladiatrice', costo: 28, cambia: 'agguato', smorza: 0.7 },   // al posto di quello di Agguato, quando il compagno è il tank
    palataMarchio:      { ramo: 'fuochista', costo: 14, cambia: 'palata', piu: 1 },            // braci in più su chi è marchiato
    lettoBraci:         { ramo: 'fuochista', costo: 20, massimo: 2 },
    spargiTante:        { ramo: 'fuochista', costo: 28, cambia: 'spargiBraci', piu: 1 },
    manoFerma:          { ramo: 'assassino', costo: 14, largo: 0.015 },                         // verde più largo sulla barra della parata
    filoLungo:          { ramo: 'assassino', costo: 20, massimo: 1 },
    interessi:          { ramo: 'assassino', costo: 28, conto: 0.2 },                          // danni in più per la stessa vita persa
    rintoccoLungo:      { ramo: 'prefica', costo: 14, cambia: 'rintocco', ritardo: 10 },
    vegliaPunto:        { ramo: 'prefica', costo: 20, cambia: 'veglia', punti: 1 },            // se qualcuno era sotto la soglia di Cura
    fossaProfonda:      { ramo: 'prefica', costo: 28, cambia: 'fossa', turni: 1 },             // di maledizione in più, anche con le ulti
    neroDoppio:         { ramo: 'prefica', costo: 32, cambia: 'cordoglio', colpi: 2 },
    intesaEnergia:   { ramo: 'coppia', costo: 18, energia: 10 },

    // Cripta: tanti nemici, e altri evocati
    attaccoLui:      { ramo: 'lui', regione: 'cripta', costo: 10, stat: { attacco: 0.06 } },
    spazzataFolla:   { ramo: 'lui', regione: 'cripta', costo: 22, danno: 0.15 },          // per ogni nemico oltre il primo
    attaccoLei:      { ramo: 'lei', regione: 'cripta', costo: 10, stat: { attacco: 0.06 } },
    marchioEredita:  { ramo: 'lei', regione: 'cripta', costo: 22, usi: 1 },
    uccisioneIntesa: { ramo: 'coppia', regione: 'cripta', costo: 26, livelli: 1 },
    // Fucina: il calore che sale e il fuoco che colpisce tutti
    criticoLui:      { ramo: 'lui', regione: 'fucina', costo: 14, stat: { critico: 0.08 } },
    sangueCaldo:     { ramo: 'lui', regione: 'fucina', costo: 28, danno: 0.05, volte: 4 },  // a ogni round dopo il primo, fino a "volte"
    criticoLei:      { ramo: 'lei', regione: 'fucina', costo: 14, stat: { critico: 0.08 } },
    geloProfondo:    { ramo: 'lei', regione: 'fucina', costo: 28, cambia: 'frecciaGelida', ritardo: 20, raffredda: 1 },
    vitaChierica:    { ramo: 'chierica', regione: 'fucina', costo: 14, stat: { vita: 0.08 } },
    scudoIniziale:   { ramo: 'chierica', regione: 'fucina', costo: 28, parte: 0.3 },     // parte dello scudo massimo di Grazia
    // Arena: non ripetere la mossa del turno prima
    vitaLui:         { ramo: 'lui', regione: 'arena', costo: 18, stat: { vita: 0.08 } },
    varietaLui:      { ramo: 'lui', regione: 'arena', costo: 34, danno: 0.12 },
    dannoCriticoLei: { ramo: 'lei', regione: 'arena', costo: 18, stat: { dannoCritico: 0.15 } },
    varietaLei:      { ramo: 'lei', regione: 'arena', costo: 34, energia: 5 },
    cureChierica:    { ramo: 'chierica', regione: 'arena', costo: 18, stat: { cure: 0.1 } },
    varietaChierica: { ramo: 'chierica', regione: 'arena', costo: 34 },
    vitaPietra:      { ramo: 'pietra', regione: 'arena', costo: 18, stat: { vita: 0.08 } },
    varietaPietra:   { ramo: 'pietra', regione: 'arena', costo: 34, colpi: 1 },
    attaccoGladiatrice: { ramo: 'gladiatrice', regione: 'arena', costo: 18, stat: { attacco: 0.06 } },
    varietaGladiatrice: { ramo: 'gladiatrice', regione: 'arena', costo: 34, colpi: 1 },
    attaccoFuochista:   { ramo: 'fuochista', regione: 'arena', costo: 18, stat: { attacco: 0.06 } },
    varietaFuochista:   { ramo: 'fuochista', regione: 'arena', costo: 34, piu: 1 },
    attaccoAssassino:   { ramo: 'assassino', regione: 'arena', costo: 18, stat: { attacco: 0.06 } },
    mora:               { ramo: 'assassino', regione: 'arena', costo: 34, conto: 0.3 },
    varietaPrefica:     { ramo: 'prefica', regione: 'arena', costo: 34 },
    intesaBis:       { ramo: 'coppia', regione: 'arena', costo: 36, livelli: 2 },
    // Castello di vetro: i critici, che rompono il vetro. sbilanciato e marchiato: li dà solo il primo critico su ogni nemico
    dannoCriticoLui:  { ramo: 'lui', regione: 'castello', costo: 22, stat: { dannoCritico: 0.05 } },
    criticoSbilancia: { ramo: 'lui', regione: 'castello', costo: 40, sbilanciato: 1 },
    vitaLei:          { ramo: 'lei', regione: 'castello', costo: 22, stat: { vita: 0.03 } },
    criticoMarchia:   { ramo: 'lei', regione: 'castello', costo: 40, marchiato: 1 },
    criticoChierica:  { ramo: 'chierica', regione: 'castello', costo: 22, stat: { critico: 0.03 } },
    benedettoCritico: { ramo: 'chierica', regione: 'castello', costo: 40, probabilita: 0.05 },
    attaccoPietra:    { ramo: 'pietra', regione: 'castello', costo: 22, stat: { attacco: 0.03 } },
    granitoRompe:     { ramo: 'pietra', regione: 'castello', costo: 40, danno: 0.05 },
    vitaGladiatrice:  { ramo: 'gladiatrice', regione: 'castello', costo: 22, stat: { vita: 0.03 } },
    ribalta:          { ramo: 'gladiatrice', regione: 'castello', costo: 40, energia: 5 },   // energia sua per ogni critico fuori turno
    vitaFuochista:    { ramo: 'fuochista', regione: 'castello', costo: 22, stat: { vita: 0.03 } },
    crepaCalda:       { ramo: 'fuochista', regione: 'castello', costo: 40, piu: 1 },   // braci quando si rompe l'ultimo vetro
    vitaAssassino:    { ramo: 'assassino', regione: 'castello', costo: 22, stat: { vita: 0.03 } },
    contoAperto:      { ramo: 'assassino', regione: 'castello', costo: 60, cambia: 'ilConto', senzaTetto: true },
    neroVivo:         { ramo: 'prefica', regione: 'castello', costo: 40, probabilita: 0.05 },
    // Osservatorio: un colpo solo, enorme
    forzaLui:         { ramo: 'lui', regione: 'osservatorio', costo: 26, stat: { attacco: 0.03 } },
    affondoPieno:     { ramo: 'lui', regione: 'osservatorio', costo: 46, danno: 0.1 },               // contro chi ha ancora tutta la vita
    mirinoLei:        { ramo: 'lei', regione: 'osservatorio', costo: 26, stat: { dannoCritico: 0.05 } },
    marchioPieno:     { ramo: 'lei', regione: 'osservatorio', costo: 46, energia: 8 },               // contro chi ha ancora tutta la vita
    maniChierica:     { ramo: 'chierica', regione: 'osservatorio', costo: 26, stat: { cure: 0.03 } },
    benedizionePiena: { ramo: 'chierica', regione: 'osservatorio', costo: 46, danno: 0.05 },      // si somma a quello di Benedizione
    stazzaPietra:     { ramo: 'pietra', regione: 'osservatorio', costo: 26, stat: { vita: 0.03 } },
    granitoSubito:    { ramo: 'pietra', regione: 'osservatorio', costo: 46, colpi: 1 },
    forzaGladiatrice: { ramo: 'gladiatrice', regione: 'osservatorio', costo: 26, stat: { attacco: 0.03 } },
    insiemeForte:     { ramo: 'gladiatrice', regione: 'osservatorio', costo: 46, danno: 0.1 },
    forzaFuochista:   { ramo: 'fuochista', regione: 'osservatorio', costo: 26, stat: { attacco: 0.03 } },
    fiammataForte:    { ramo: 'fuochista', regione: 'osservatorio', costo: 46, danno: 0.1 },
    forzaAssassino:   { ramo: 'assassino', regione: 'osservatorio', costo: 26, stat: { attacco: 0.03 } },
    rimandaPiu:       { ramo: 'assassino', regione: 'osservatorio', costo: 46, danno: 0.1 },
    neroPieno:        { ramo: 'prefica', regione: 'osservatorio', costo: 46, danno: 0.05 },             // si somma a quello di Cordoglio
    // Teatro: cerone, contrattacchi e barre di vita
    tecnicaLui:       { ramo: 'lui', regione: 'teatro', costo: 34, stat: { dannoCritico: 0.05 } },
    spallaTonda:      { ramo: 'lui', regione: 'teatro', costo: 60, molt: 0.8 },                    // sui contrattacchi che prende lui
    potenzaLei:       { ramo: 'lei', regione: 'teatro', costo: 34, stat: { attacco: 0.03 } },
    tiroFurtivo:      { ramo: 'lei', regione: 'teatro', costo: 60, mossa: 'frecciaGelida' },        // la mossa che non fa partire i contrattacchi
    medicinaChierica:  { ramo: 'chierica', regione: 'teatro', costo: 34, stat: { cure: 0.03 } },
    curaPulita:       { ramo: 'chierica', regione: 'teatro', costo: 60, strati: 1 },
    moleVecchia:      { ramo: 'pietra', regione: 'teatro', costo: 34, stat: { vita: 0.03 } },
    granitoScena:     { ramo: 'pietra', regione: 'teatro', costo: 60 },
    slancioGladiatrice: { ramo: 'gladiatrice', regione: 'teatro', costo: 34, stat: { attacco: 0.03 } },
    cambioCostume:    { ramo: 'gladiatrice', regione: 'teatro', costo: 60, colpi: 1 },
    manticeFuochista: { ramo: 'fuochista', regione: 'teatro', costo: 34, stat: { attacco: 0.03 } },
    braceCova:        { ramo: 'fuochista', regione: 'teatro', costo: 60, braci: 2 },
    passoAssassino:   { ramo: 'assassino', regione: 'teatro', costo: 34, stat: { attacco: 0.03 } },
    bordiLarghi:      { ramo: 'assassino', regione: 'teatro', costo: 60, largo: 0.02 },
    velettaPulita:    { ramo: 'prefica', regione: 'teatro', costo: 60, strati: 1 },
    ultimoAtto:       { ramo: 'coppia', regione: 'teatro', costo: 64, danno: 0.1 },                  // contro chi è all'ultima delle sue barre di vita
    // Tribunale: leggi, reati e assoluzioni
    polsoLui:         { ramo: 'lui', regione: 'tribunale', costo: 42, stat: { attacco: 0.03 } },
    colpevole:        { ramo: 'lui', regione: 'tribunale', costo: 74, danno: 0.1 },                    // per ogni reato che ha lui
    puntaLei:         { ramo: 'lei', regione: 'tribunale', costo: 42, stat: { dannoCritico: 0.05 } },
    cavillo:          { ramo: 'lei', regione: 'tribunale', costo: 74, mossa: 'frecciaGelida', legge: 'puntualita' },   // mossa: per quella legge è sempre permessa
    fasceChierica:    { ramo: 'chierica', regione: 'tribunale', costo: 42, stat: { cure: 0.03 } },
    necessita:        { ramo: 'chierica', regione: 'tribunale', costo: 74, mossa: 'cura', grave: true },               // grave: solo su chi è sotto la soglia di Cura, ma con qualsiasi legge
    basePietra:       { ramo: 'pietra', regione: 'tribunale', costo: 42, stat: { vita: 0.03 } },
    spalleLarghe:     { ramo: 'pietra', regione: 'tribunale', costo: 74, parte: 0.5 },                 // della vita che gli altri perdono per una condanna: la perde lui
    guardiaGladiatrice: { ramo: 'gladiatrice', regione: 'tribunale', costo: 42, stat: { attacco: 0.03 } },
    difesaUfficio:    { ramo: 'gladiatrice', regione: 'tribunale', costo: 74, reati: 1 },              // tolti a chi ne ha di più, a ogni attacco fuori turno
    tiraggioFuochista: { ramo: 'fuochista', regione: 'tribunale', costo: 42, stat: { attacco: 0.03 } },
    attiBruciati:     { ramo: 'fuochista', regione: 'tribunale', costo: 74, mossa: 'spargiBraci', legge: 'austerita' },
    lamaAssassino:    { ramo: 'assassino', regione: 'tribunale', costo: 42, stat: { dannoCritico: 0.05 } },
    alibi:            { ramo: 'assassino', regione: 'tribunale', costo: 74, mossa: 'parata', legge: 'omerta' },
    permessoLutto:    { ramo: 'prefica', regione: 'tribunale', costo: 74, mossa: 'veglia', legge: 'omerta' },
    assoluzionePiena: { ramo: 'coppia', regione: 'tribunale', costo: 78, danno: 0.25 },                // si somma a quello dell'assoluzione
    // Giardino: le due metà di un piano. meta: vale solo nella prima (0) o nella seconda (1), in ogni zona a due squadre
    radiceLui:        { ramo: 'lui', regione: 'giardino', costo: 50, stat: { vita: 0.03 } },
    mietitura:        { ramo: 'lui', regione: 'giardino', costo: 88, meta: 0, danno: 0.08 },
    gemmaLei:         { ramo: 'lei', regione: 'giardino', costo: 50, stat: { attacco: 0.03 } },
    miraBrina:        { ramo: 'lei', regione: 'giardino', costo: 88, meta: 1, danno: 0.08 },
    linfaChierica:    { ramo: 'chierica', regione: 'giardino', costo: 50, stat: { cure: 0.03 } },
    tisana:           { ramo: 'chierica', regione: 'giardino', costo: 88, meta: 1, energia: 25 },
    ceppoPietra:      { ramo: 'pietra', regione: 'giardino', costo: 50, stat: { vita: 0.03 } },
    scorza:           { ramo: 'pietra', regione: 'giardino', costo: 88, meta: 0, parte: 0.1 },
    vignaGladiatrice: { ramo: 'gladiatrice', regione: 'giardino', costo: 50, stat: { attacco: 0.03 } },
    sangueEstivo:     { ramo: 'gladiatrice', regione: 'giardino', costo: 88, meta: 0, danno: 0.08 },
    serraFuochista:   { ramo: 'fuochista', regione: 'giardino', costo: 50, stat: { attacco: 0.03 } },
    concime:          { ramo: 'fuochista', regione: 'giardino', costo: 88, meta: 1, danno: 0.08 },
    spinaAssassino:   { ramo: 'assassino', regione: 'giardino', costo: 50, stat: { dannoCritico: 0.05 } },
    passiNeve:        { ramo: 'assassino', regione: 'giardino', costo: 88, meta: 1, danno: 0.08 },
    crisantemi:       { ramo: 'prefica', regione: 'giardino', costo: 88, meta: 1, energia: 25 },
    staffetta:        { ramo: 'coppia', regione: 'giardino', costo: 92, meta: 1, energia: 15 },
    // Pozzo: perDebito e parteDebito valgono per ogni debito che la squadra sta pagando, energiaLancio a ogni desiderio espresso, peso toglie forza ai debiti
    fondoLui:         { ramo: 'lui', regione: 'pozzo', costo: 60, stat: { vita: 0.03 } },
    testaDura:        { ramo: 'lui', regione: 'pozzo', costo: 100, perDebito: 0.04 },
    fondoLei:         { ramo: 'lei', regione: 'pozzo', costo: 60, stat: { attacco: 0.03 } },
    manoLeggera:      { ramo: 'lei', regione: 'pozzo', costo: 100, perDebito: 0.04 },
    fondoChierica:    { ramo: 'chierica', regione: 'pozzo', costo: 60, stat: { cure: 0.03 } },
    acquaSanta:       { ramo: 'chierica', regione: 'pozzo', costo: 100, energiaLancio: 12 },
    fondoPietra:      { ramo: 'pietra', regione: 'pozzo', costo: 60, stat: { vita: 0.03 } },
    argine:           { ramo: 'pietra', regione: 'pozzo', costo: 100, parteDebito: 0.04 },
    fondoGladiatrice: { ramo: 'gladiatrice', regione: 'pozzo', costo: 60, stat: { attacco: 0.03 } },
    contoSospeso:     { ramo: 'gladiatrice', regione: 'pozzo', costo: 100, perDebito: 0.04 },
    fondoFuochista:   { ramo: 'fuochista', regione: 'pozzo', costo: 60, stat: { attacco: 0.03 } },
    acquaBollente:    { ramo: 'fuochista', regione: 'pozzo', costo: 100, energiaLancio: 12 },
    fondoAssassino:   { ramo: 'assassino', regione: 'pozzo', costo: 60, stat: { dannoCritico: 0.05 } },
    debitoSangue:     { ramo: 'assassino', regione: 'pozzo', costo: 100, perDebito: 0.04 },
    acquaMorta:       { ramo: 'prefica', regione: 'pozzo', costo: 100, energiaLancio: 12 },
    spiccioli:        { ramo: 'coppia', regione: 'pozzo', costo: 104, peso: 0.02 },
    // Lo skill tree delle ulti condivise, nella sala d'armi: una colonna per ulti, e in mezzo quella che vale per tutte quelle di John e Jane. Chi li sblocca deve aver comprato la ulti
    ultiIntesa:      { ramo: 'ultiCoppia', costo: 28, cambia: 'fuocoIncrociato', danno: 0.5 },
    ultiFuoco:       { ramo: 'ultiCoppia', regione: 'fucina', costo: 30 },
    ultiCritica:      { ramo: 'ultiCoppia', regione: 'castello', costo: 42, espone: 1 },   // critCerto di probabilità di critico in più; espone: per quanti dei suoi turni
    ultiForte:        { ramo: 'ultiCoppia', regione: 'osservatorio', costo: 48, molt: 1.2 },
    acciaioFitto:     { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'tempesta', molt: 2.1 } },
    acciaioPesante:   { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'tempesta', molt: 2.35 } },
    spalleStrette:    { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'schiena', risposta: 0.5 } },
    spalleSalde:      { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'schiena', scudoParte: 0.06 } },
    scattoPronto:     { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'adesso', scudoParte: 0.02 } },
    scattoCoperto:    { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'adesso', scudoParte: 0.04 } },
    bottaInPiu:       { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'bottaERisposta', colpi: 7 } },
    bottaCheSegna:    { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'bottaERisposta', marchia: true } },
    puntataAlta:      { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'tuttoONiente', molt: 1.9 } },
    rilancio:         { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'tuttoONiente', perPunto: 0.7 } },
    mignoloStretto:   { ramo: 'ultiCoppia', costo: 14, ritocca: { mossa: 'promessa', attira: 6 } },
    parolaData:       { ramo: 'ultiCoppia', costo: 21, ritocca: { mossa: 'promessa', somma: 0.55 } },
    navataLarga:      { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'santuario', curaParte: 0.36 } },
    voltaAlta:        { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'santuario', rialza: 0.65 } },
    incensoCaldo:     { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'fuocoSacro', risana: 0.25 } },
    rogoSacro:        { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'fuocoSacro', molt: 2.1 } },
    gusciPesanti:     { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'testuggine', molt: 2.1 } },
    ombraDelGuscio:   { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'testuggine', risana: 0.08 } },
    fumoDenso:        { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'fumoECenere', stordisce: 0.7 } },
    cenereUtile:      { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'fumoECenere', punti: 2 } },
    passoDoppio:      { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'danzaDiLame', colpi: 11 } },
    ultimoGiro:       { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'danzaDiLame', colpi: 12 } },
    fioriRecisi:      { ramo: 'ultiStoria', costo: 40, ritocca: { mossa: 'ultimoSaluto', molt: 2.3 } },
    ereditaPiccola:   { ramo: 'ultiStoria', costo: 60, ritocca: { mossa: 'ultimoSaluto', risana: 0.2 } },
  },

  // Tratti nascosti: li sveglia la strega, che apre finita la regione "dopo". Restano al personaggio. Il prossimo di ognuno si vede,
  // quelli dopo no: si svegliano in ordine. prezzi: del primo, del secondo e del terzo, uguali per tutti, in lacrime. Le lacrime le lascia solo l'ombra del boss che ha fatto
  // arrivare quel personaggio (il suo "arrivo"), nel cimitero e da quando la strega ha aperto. coppia: quale boss vale per John e Jane, che c'erano già.
  // lacrime: quante per vittoria. La prima volta la strega regala quelle per il primo tratto di John e di Jane
  // prova: i boss da battere insieme prima di poter svegliare qualcosa. Ha un livello per ogni prezzo: vinto il primo si svegliano solo i primi tratti, e così via. Si gioca in ordine.
  // regione: si apre finita la regione con quel numero, contando dalla prima; finché non esiste resta chiuso. La 9 va tarata quando ci sarà: circa 60% per chi l'ha appena finita.
  // Sono scalati sulla squadra come le loro ombre; vita e danno: quanta parte di quella forza hanno, visto che sono in due. nodi: vita e danno in più quando nello skill tree della squadra è stata spesa "quanta" essenza, con meno in proporzione
  // prova: i due capi insieme, misurati come nel cimitero ma con numeri loro, così ritoccare un'ombra non cambia la prova
  strega: { dopo: 'castello', coppia: 'regina', lacrime: 1, prezzi: [2, 4, 6], prova: { capi: ['re', 'colosso'], ombre: { re: { vita: 18, danno: 0.51 }, colosso: { vita: 20, danno: 0.55 } }, quanta: 600, nodi: { vita: 0, danno: 0.6 }, tratti: { vita: 0.35, danno: 0.45 }, quinto: 0.3, livelli: [
    { regione: 4, vita: 0.48, danno: 0.46, nodi: { quanta: 1300, vita: 0.4, danno: 0.25 } },
    { regione: 7, vita: 0.45, danno: 0.475, nodi: { quanta: 1300, vita: 0.4, danno: 0.25 } },
    { regione: 9, vita: 0.42, danno: 0.56, nodi: { quanta: 1300, vita: 0.4, danno: 0.25 } },
  ] } },
  // per: di chi è. nodo: vale solo con quel nodo dello skill tree. "vita" e "cura" sono parti della vita massima
  // difesa: quanta ne perde chi è maledetto, per "turni" suoi turni
  tratti: {
    pattoSangue:  { per: 'chierica', nodo: 'primaTu', vita: 0.2, difesa: 0.3, turni: 3 },   // quando usa la Benedizione da 2 punti: colpisce il marchiato con più vita, o se non ce n'è quello con più vita
    malocchio:    { per: 'chierica', danno: 0.25, probabilita: 0.25 },   // danno: in meno, di chi è maledetto. probabilita: che Luce, Cura o Benedizione valgano per tutta la squadra. Il costo si paga una volta, e Prima tu fa avanzare solo chi si è scelto
    albaNera:     { per: 'chierica' },                                   // Alba maledice tutti
    seteBattaglia: { per: 'lui', cura: 0.12 },                           // Affondo su un marchiato
    spalleMuro:   { per: 'lui', soglia: 0.5, danno: 0.25 },              // danno in più quando ha meno vita di così
    puntoVivo:    { per: 'lui', punti: 1 },                              // Affondo su un marchiato restituisce punti
    occhioFalco:  { per: 'lei', probabilita: 0.15 },                     // critico in più di tutti contro chi è marchiato
    copreDuro:    { per: 'lei', molt: 3 },                               // danno delle frecce di Copertura
    geloVivo:     { per: 'lei', molt: 2 },                               // Freccia gelida contro chi è marchiato
    cuoreTenero:  { per: 'pietra', cura: 0.08 },                         // Provocazione cura tutta la squadra
    eco:          { per: 'pietra', molt: 1.5 },                          // danno che torna a chi lo colpisce
    primoPasso:   { per: 'pietra', granito: 1 },                         // comincia lo scontro provocando, con del Granito
    passoSvelto:  { per: 'gladiatrice', anticipa: 0.2 },                 // parte del suo turno di cui avanza a ogni attacco fuori turno
    lamaAssetata: { per: 'gladiatrice', cura: 0.08 },                    // a ogni attacco fuori turno
    nessunoSolo:  { per: 'gladiatrice' },                                // Fuori turno risponde per chiunque
    caldoBuono:   { per: 'fuochista', cura: 0.04 },                      // le braci che bruciano a inizio turno curano il più ferito
    braceViva:    { per: 'fuochista', restano: 2 },                      // le ultime braci non si spengono da sole
    mantice:      { per: 'fuochista', molt: 1.6 },                       // danno delle braci con Fiammata
    manoTesa:     { per: 'assassino', cura: 0.15 },                      // una parata riuscita cura chi era protetto
    filoTeso:     { per: 'assassino', filo: 2, punti: 1 },               // filo: quello che resta dopo Esecuzione. punti: per ogni parata perfetta
    parolaData:   { per: 'assassino', resta: 0.4 },                      // parte dei danni di una parata fallita che arriva davvero, a lui e a chi proteggeva
    pelleFredda:  { per: 'prefica', subiti: 0.8 },                       // danni che subiscono i non morti
    cattivaCompagnia: { per: 'prefica', danno: 0.08 },                   // danno in più di tutti, per ogni non morto in piedi
    ultimoGrido:  { per: 'prefica', ritardo: 40, turni: 2 },             // un non morto che cade maledice e ritarda tutti i nemici
  },

  // La sala d'armi: il negozio delle ulti. sezioni: la regione da finire perché ognuna si apra; il negozio c'è da quando si apre la prima. Le riempie ognuna la sua parte dell'interfaccia
  // prezzi: in oro, di una ulti condivisa per la regione che la mette in vendita; "senza" vale per quelle che non ne hanno una. Chi non è scritto qui o in "prezzo" costa come l'ultima
  // rami: gli alberi delle ulti condivise, con chi le fa. Non hanno nodi piccoli, e nel grande albero non ci sono
  bottega: {
    sezioni: { ulti: 'cripta', albero: 'fucina', substat: 'fucina', gear: 'castello' },
    prezzi: { cripta: 100, fucina: 150, arena: 200, castello: 250, osservatorio: 300, teatro: 450, senza: 2000, tribunale: 2000, giardino: 2500 },
    rami: { ultiCoppia: 'coppia', ultiStoria: 'storia', ultiGilda: 'gilda' },
  },

  // Com'è fatto l'albero di ogni ramo: "nodi" qui sopra dice i nodi grandi, il resto lo riempiono da soli quelli piccoli, che danno solo statistiche.
  // Un anello per ogni regione, dopo due che sono aperti da subito. Ogni anello ha tre raggi (a sinistra, al centro, a destra) e accanto a ognuno un nodo di lato.
  // Un raggio si sale un anello alla volta; il nodo di lato chiede solo quello del suo raggio.
  // costo: dei nodi piccoli, per anello. valori: quanto danno, dal primo anello in cui valgono in poi. misto: le statistiche del ramo, prese a giro. lati: false se accanto ai raggi non ci sono nodi piccoli
  albero: {
    costo: [2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    valori: [
      { attacco: 0.03, vita: 0.02, critico: 0.01, dannoCritico: 0.02, cure: 0.03 },
      { attacco: 0.03, vita: 0.02, critico: 0.01, dannoCritico: 0.02, cure: 0.03 },
      { attacco: 0.02, vita: 0.02, critico: 0.01, dannoCritico: 0.02, cure: 0.02 },
      { attacco: 0.01, vita: 0.02, critico: 0.01, dannoCritico: 0.02, cure: 0.02 },
    ],
    rami: {
      lui:         { misto: ['attacco', 'vita', 'dannoCritico', 'attacco', 'vita', 'critico'] },
      lei:         { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      chierica:    { misto: ['cure', 'vita', 'attacco', 'cure', 'vita', 'critico'] },
      pietra:      { misto: ['vita', 'attacco', 'vita', 'dannoCritico', 'vita', 'critico'] },
      gladiatrice: { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      fuochista:   { misto: ['attacco', 'vita', 'critico', 'attacco', 'vita', 'dannoCritico'] },
      assassino:   { misto: ['attacco', 'vita', 'dannoCritico', 'attacco', 'vita', 'critico'] },
      prefica:     { misto: ['cure', 'vita', 'attacco', 'cure', 'vita', 'critico'] },
      coppia:      { misto: ['attacco', 'vita', 'dannoCritico'], lati: false },   // valgono per John e Jane
    },
  },

  /* Il piano terra della torre: scontri guidati che insegnano le meccaniche una alla volta. Non danno niente, nessuno può cadere e non si salvano.
     dopo: la regione da finire perché la lezione si apra; senza, c'è da subito. Si aspetta anche che tutti quelli in squadra si siano uniti. completate: le regioni che nella lezione contano come finite, per ciò che si apre finendole. regione: la stanza, con il suo pubblico o le sue stagioni. squadra: chi c'è, sempre al livello 1. ulti: quella di John e Jane, proprie: quelle dei compagni.
     nemici, vita, danno: come in un gruppo della torre. senzaScudi: chi di solito ha lo scudo di luce qui ne fa a meno. leggi, regola ('immuni' o 'link'), guscio: le regole di un piano che non dipendono dai nemici.
     passi: che cosa succede, in ordine. I loro testi sono in TESTI.grafica.scuola.lezioni, nello stesso ordine. Ogni passo è di un tipo:
       { leggi: true }                 si legge e si va avanti
       { fai: [mosse o ulti], su }     si può usare solo quella, se chi è di turno la sa usare adesso; se no intanto fa quello che vuole. su: su chi, il posto di un nemico (da 0) o un personaggio
       { finche: { tipo, ... }, solo } si gioca finché non capita quell'evento (o uno di un elenco) con quei campi; lato: 'eroi' o 'nemici'. solo: le mosse permesse nel frattempo
       { libero: true }                si vince lo scontro. Prima di allora l'ultimo nemico non cade, a meno che il passo non dica cadono: true
     volte: quante volte va fatto, per "fai" e "finche". mostra: che cosa si accende sullo schermo (scuola.js nella versione Phaser).
     dai: come si comincia il passo. { punti, energia, intesa, favore, guida, risonanza, leggi: { ...campi }, eroi: { id: { pv: parte della vita, ...campi } }, nemici: [{ pv: parte della vita, ...campi }], tocca: chi fa il prossimo turno }.
       In "tocca" i nemici sono 'n1', 'n2'... Un campo utile dei nemici è "mira": chi colpiranno. Si applica appena finisce il passo prima: serve a far capitare subito quello di cui si parla
       "tocca" vale se in quel momento non è di turno nessuno, cioè subito dopo una mossa. Un passo che chiede la mossa di qualcuno dopo quella di un altro ne ha bisogno; se in mezzo c'è un passo da leggere va su quello. */
  scuola: {
    seme: 7,
    lezioni: {
      basi: { regione: 'cripta', squadra: ['lui', 'lei'], nemici: ['scheletro', 'scheletro'], vita: 1.6, danno: 0.8, passi: [
        { leggi: true, mostra: 'intenzione:0' },
        { leggi: true, mostra: 'turni' },
        { leggi: true, mostra: 'punti' },
        { fai: ['freccia'], su: 0, mostra: 'mossa:freccia' },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo' },
        { leggi: true, mostra: 'punti' },
        { leggi: true, mostra: 'nemico:1' },
        { libero: true },
      ] },
      combo: { regione: 'cripta', squadra: ['lui', 'lei'], nemici: ['bruto', 'bruto'], vita: 2.6, danno: 0.5, passi: [
        { fai: ['marchio'], su: 0, mostra: 'mossa:marchio', dai: { punti: 3, tocca: 'lei' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo', dai: { tocca: 'lui' } },
        { leggi: true, mostra: 'intesa', dai: { tocca: 'lui' } },
        { fai: ['spazzata'], mostra: 'mossa:spazzata' },
        { leggi: true, mostra: ['stati:0', 'stati:1'], dai: { tocca: 'lui' } },
        { fai: ['fendente'], su: 0, mostra: 'mossa:fendente' },
        { fai: ['freccia'], su: 0, mostra: 'mossa:freccia', dai: { tocca: 'lei' } },
        { leggi: true, mostra: ['intesa', 'stati:0', 'stati:1'] },
        { libero: true },
      ] },
      ulti: { regione: 'cripta', squadra: ['lui', 'lei'], nemici: ['bruto', 'scheletro'], vita: 3.4, danno: 0.5, passi: [
        { leggi: true, mostra: 'ulti:fuocoIncrociato', dai: { energia: 65, tocca: 'lei' } },
        { fai: ['marchio'], su: 0, mostra: 'mossa:marchio' },
        { fai: ['fendente'], su: 0, mostra: ['mossa:fendente', 'ulti:fuocoIncrociato'], dai: { tocca: 'lui' } },
        { fai: ['fuocoIncrociato'], su: 0, mostra: 'ulti:fuocoIncrociato', dai: { tocca: 'lei' } },
        { leggi: true, mostra: 'turni' },
        { fai: ['frecciaGelida'], su: 1, mostra: ['mossa:frecciaGelida', 'turni'] },
        { leggi: true, mostra: ['turni', 'stati:1'] },
        { libero: true },
      ] },
      chierica: { dopo: 'cripta', regione: 'cripta', squadra: ['lui', 'lei', 'chierica'], nemici: ['scheletro', 'scheletro'], vita: 2.6, danno: 0.9, passi: [
        { fai: ['cura'], su: 'lui', mostra: ['mossa:cura', 'scheda:lui'], dai: { punti: 4, eroi: { lui: { pv: 0.25 }, lei: { pv: 0.95 } }, tocca: 'chierica' } },
        { fai: ['cura'], su: 'lei', mostra: ['mossa:cura', 'scheda:lei'], dai: { tocca: 'chierica' } },
        { leggi: true, mostra: 'scheda:lei', dai: { tocca: 'chierica' } },
        { fai: ['benedizione'], su: 'lui', mostra: 'mossa:benedizione' },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo', dai: { tocca: 'lui' } },
        { fai: ['luce'], su: 0, mostra: ['mossa:luce', 'ulti:alba'], dai: { eroi: { chierica: { energia: 135 } }, tocca: 'chierica' } },
        { fai: ['alba'], mostra: 'ulti:alba', dai: { tocca: 'lui' } },
        { libero: true },
      ] },
      calore: { dopo: 'cripta', regione: 'fucina', squadra: ['lui', 'lei'], nemici: ['fornace'], vita: 4.5, danno: 1.5, passi: [
        { leggi: true, mostra: 'stati:0', dai: { nemici: [{ calore: 3, turni: 1 }] } },
        { finche: { tipo: 'azioneNemico' }, solo: ['fendente', 'freccia'], mostra: ['stati:0', 'intenzione:0'] },
        { leggi: true, mostra: ['stati:0', 'intenzione:0'], dai: { tocca: 'lui' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo' },
        { fai: ['frecciaGelida'], su: 0, mostra: ['mossa:frecciaGelida', 'intenzione:0'], dai: { tocca: 'lei' } },
        { leggi: true, mostra: ['stati:0', 'intenzione:0'] },
        { libero: true },
      ] },
      braci: { dopo: 'fucina', regione: 'cripta', squadra: ['lui', 'lei', 'fuochista'], nemici: ['scheletro', 'scheletro'], vita: 3, danno: 2, passi: [
        { fai: ['spargiBraci'], mostra: 'mossa:spargiBraci', dai: { tocca: 'fuochista' } },
        { finche: { tipo: 'danno', lato: 'nemici', fuoco: true }, mostra: ['stati:0', 'stati:1'] },
        { fai: ['spargiBraci'], mostra: 'mossa:spargiBraci', dai: { punti: 4, tocca: 'fuochista' } },
        { leggi: true, mostra: ['intenzione:0', 'intenzione:1'], dai: { tocca: 'fuochista' } },
        { fai: ['fiammata'], su: 0, mostra: ['mossa:fiammata', 'stati:0'] },
        { leggi: true, mostra: 'stati:0' },
        { libero: true },
      ] },
      pietra: { dopo: 'fucina', regione: 'cripta', squadra: ['lui', 'lei', 'pietra'], nemici: ['scheletro', 'arciere'], vita: 3, danno: 1.6, passi: [
        { fai: ['granito'], mostra: 'mossa:granito', dai: { tocca: 'pietra' } },
        { leggi: true, mostra: ['intenzione:0', 'intenzione:1'], dai: { tocca: 'pietra' } },
        { fai: ['provocazione'], mostra: 'mossa:provocazione' },
        { leggi: true, mostra: ['intenzione:0', 'intenzione:1'] },
        { finche: { tipo: 'danno', lato: 'nemici', riflesso: true }, volte: 2, solo: ['fendente', 'freccia'], mostra: 'eroe:pietra' },
        { leggi: true, mostra: 'ulti:frana', dai: { eroi: { pietra: { energia: 120 } } } },
        { fai: ['frana'], mostra: 'ulti:frana' },
        { libero: true },
      ] },
      pubblico: { dopo: 'fucina', regione: 'arena', squadra: ['lui', 'lei'], nemici: ['gladiatore', 'gladiatore'], vita: 0.7, danno: 0.3, passi: [
        { leggi: true, mostra: 'favore' },
        { fai: ['marchio'], su: 0, mostra: 'mossa:marchio', dai: { punti: 3, tocca: 'lei' } },
        { fai: ['affondo'], su: 0, mostra: ['mossa:affondo', 'favore'], dai: { tocca: 'lui' } },
        { leggi: true, mostra: 'favore', dai: { tocca: 'lui' } },
        { fai: ['affondo'], su: 1, mostra: ['mossa:affondo', 'favore'] },
        { leggi: true, mostra: 'favore', dai: { tocca: 'lei' } },
        { fai: ['freccia'], su: 0, mostra: ['mossa:freccia', 'nemico:0'], dai: { favore: 2, nemici: [{ pv: 5 }] } },
        { leggi: true, mostra: ['favore', 'punti'] },
        { libero: true },
      ] },
      fuoriTurno: { dopo: 'arena', regione: 'cripta', squadra: ['lui', 'lei', 'pietra', 'gladiatrice'], nemici: ['scheletro', 'scheletro'], vita: 3.4, danno: 1.5, passi: [
        { fai: ['provocazione'], mostra: 'mossa:provocazione', dai: { tocca: 'pietra' } },
        { finche: { tipo: 'risposta', risposta: 'fuoriTurno' }, mostra: 'eroe:gladiatrice' },
        { leggi: true, mostra: 'eroe:gladiatrice', dai: { punti: 5, tocca: 'gladiatrice' } },
        { fai: ['agguato'], mostra: 'mossa:agguato' },
        { fai: ['provocazione'], mostra: 'mossa:provocazione', dai: { tocca: 'pietra' } },
        { finche: { tipo: 'risposta', risposta: 'fuoriTurno' }, volte: 2, mostra: 'eroe:gladiatrice' },
        { libero: true },
      ] },
      inDue: { dopo: 'arena', completate: ['arena'], regione: 'cripta', squadra: ['lui', 'lei', 'chierica', 'fuochista'], nemici: ['scheletro', 'scheletro', 'scheletro'], vita: 3, danno: 0.8, passi: [
        { leggi: true, mostra: ['ulti:divampa', 'ulti:alba'], dai: { eroi: { chierica: { energia: 130 }, fuochista: { energia: 110 }, lui: { pv: 0.4 }, lei: { pv: 0.6 } }, tocca: 'chierica' } },
        { fai: ['cura'], su: 'lui', mostra: ['mossa:cura', 'ulti:alba'] },
        { fai: ['fuocoSacro'], mostra: 'ulti:fuocoSacro', dai: { tocca: 'lui' } },
        { leggi: true, mostra: ['ulti:divampa', 'ulti:alba'] },
        { libero: true },
      ] },
      vetro: { dopo: 'arena', regione: 'castello', squadra: ['lui', 'lei', 'gladiatrice'], nemici: ['paggio', 'paggio'], vita: 0.35, danno: 0.3, passi: [
        { leggi: true, mostra: 'stati:0', dai: { tocca: 'lui' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo' },
        { leggi: true, mostra: 'scheda:lui', dai: { tocca: 'gladiatrice' } },
        { fai: ['agguato'], mostra: 'mossa:agguato', dai: { punti: 2 } },
        { finche: { tipo: 'vetroRotto' }, dai: { nemici: [{ mira: 'lui' }], tocca: 'n1' } },
        { fai: ['affondo'], su: 0, mostra: ['mossa:affondo', 'stati:0'], dai: { punti: 2, tocca: 'lui' } },
        { libero: true },
      ] },
      scudi: { dopo: 'castello', regione: 'osservatorio', squadra: ['lui', 'lei'], nemici: ['apprendista', 'apprendista'], vita: 0.086, danno: 0.1, passi: [
        { leggi: true, mostra: 'stati:0', dai: { nemici: [null, { pv: 0.5 }], tocca: 'lui' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo' },
        { leggi: true, mostra: ['scheda:lui', 'scheda:lei'], dai: { tocca: 'lei' } },
        { fai: ['marchio'], su: 0, mostra: 'mossa:marchio', dai: { punti: 3 } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo', dai: { tocca: 'lui' } },
        { leggi: true, mostra: 'stati:0' },
        { libero: true },
      ] },
      parata: { dopo: 'osservatorio', regione: 'teatro', squadra: ['lui', 'lei', 'assassino'], nemici: ['comparsa'], vita: 0.017, danno: 0.03, passi: [
        { leggi: true, mostra: 'intenzione:0', dai: { nemici: [{ mira: 'lui' }], tocca: 'assassino' } },
        { fai: ['parata'], su: 'lui', mostra: ['mossa:parata', 'eroe:lui'] },
        { leggi: true, dai: { tocca: 'n1' } },
        { finche: [{ tipo: 'esitoParata', esito: 'perfetta' }, { tipo: 'esitoParata', esito: 'blocco' }], solo: ['parata'], mostra: 'intenzione:0' },
        { leggi: true, mostra: 'scheda:assassino', dai: { punti: 2, tocca: 'assassino' } },
        { fai: ['colpoDiGrazia'], su: 0, mostra: 'mossa:colpoDiGrazia' },
        { libero: true, mostra: 'intenzione:0' },
      ] },
      teatro: { dopo: 'osservatorio', regione: 'teatro', squadra: ['lui', 'lei', 'chierica'], nemici: ['schermidore', 'truccatrice'], vita: 0.009, danno: 0.02, passi: [
        { leggi: true, mostra: 'stati:0', dai: { nemici: [{ posa: 1, turni: 1 }, { pv: 0.5 }], tocca: 'lei' } },
        { fai: ['freccia'], su: 0, mostra: 'mossa:freccia' },
        { finche: { tipo: 'esitoContro' } },
        { leggi: true, mostra: 'stati:0', dai: { nemici: [{ posa: 1, pv: 0.25 }], tocca: 'lui' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo', dai: { punti: 2 } },
        { finche: { tipo: 'azioneNemico', azione: 'cipria' }, dai: { nemici: [null, { mira: 'lui', turni: 0 }], tocca: 'n2' } },
        { leggi: true, mostra: 'eroe:lui', dai: { punti: 2, tocca: 'chierica' } },
        { fai: ['cura'], su: 'lui', mostra: 'mossa:cura' },
        { libero: true },
      ] },
      leggi: { dopo: 'teatro', regione: 'tribunale', squadra: ['lui', 'lei'], nemici: ['giurato', 'giurato'], vita: 0.003, danno: 0.01, leggi: ['austerita', 'ozio'], passi: [
        { leggi: true, mostra: 'leggi', dai: { leggi: { attive: ['austerita'], prossime: ['ozio'] }, tocca: 'lui' } },
        { fai: ['fendente'], su: 0, mostra: 'mossa:fendente' },
        { fai: ['marchio'], su: 0, mostra: ['mossa:marchio', 'messaggio'], dai: { tocca: 'lei' } },
        { leggi: true, mostra: 'scheda:lei' },
        { finche: { tipo: 'assoluzione' }, solo: ['fendente', 'freccia'], mostra: 'leggi', dai: { leggi: { attive: ['austerita'], prossime: ['ozio'], infranta: false, serie: 2 } } },
        { fai: ['affondo', 'frecciaGelida'], mostra: ['mossa:affondo', 'mossa:frecciaGelida', 'leggi'], dai: { punti: 3 } },
        { libero: true, mostra: 'leggi' },
      ] },
      promessa: { dopo: 'teatro', regione: 'teatro', squadra: ['lui', 'lei'], ulti: 'promessa', nemici: ['comparsa', 'comparsa'], vita: 0.04, danno: 0.03, passi: [
        { leggi: true, mostra: 'ulti:promessa', dai: { guida: 'lui', energia: 150, nemici: [null, { pv: 0.2 }], tocca: 'lui' } },
        { fai: ['promessa'], mostra: 'ulti:promessa' },
        { leggi: true, mostra: 'mosse' },
        { fai: ['marchio'], su: 0, mostra: ['mossa:marchio', 'intesa'], dai: { intesa: 5, punti: 3 } },
        { fai: ['mantenuta'], su: 0, mostra: 'ulti:mantenuta', dai: { tocca: 'lui' } },
        { leggi: true, mostra: 'intesa' },
        { libero: true },
      ] },
      elementi: { dopo: 'tribunale', regione: 'tribunale', squadra: ['vera', 'marina', 'selva'], nemici: ['giurato', 'giurato'], vita: 0.0035, danno: 0.01, passi: [
        { fai: ['dardo'], su: 0, mostra: 'mossa:dardo', dai: { nemici: [null, { pv: 0.6 }], tocca: 'vera' } },
        { leggi: true, mostra: 'stati:0', dai: { tocca: 'marina' } },
        { fai: ['onda'], su: 0, mostra: ['mossa:onda', 'stati:0'] },
        { leggi: true },
        { finche: { tipo: 'reazione', risonanza: 2 } },
        { finche: { tipo: 'reazione', doppia: true }, dai: { risonanza: 4 } },
        { libero: true },
      ] },
      gusci: { dopo: 'tribunale', regione: 'giardino', squadra: ['vera', 'marina', 'selva'], nemici: ['vespa', 'vespa'], vita: 0.0015, danno: 0.008, senzaScudi: true, regola: 'immuni', guscio: true, passi: [
        { leggi: true, mostra: 'stati:0', dai: { nemici: [{ immune: 'natura' }, { immune: 'fulmine', pv: 0.5 }], tocca: 'marina' } },
        { fai: ['onda'], su: 0, mostra: 'mossa:onda' },
        { leggi: true, mostra: 'stati:0', dai: { tocca: 'vera' } },
        { fai: ['dardo'], su: 0, mostra: ['mossa:dardo', 'stati:0'] },
        { leggi: true, mostra: 'nemico:0' },
        { libero: true },
      ] },
      link: { dopo: 'tribunale', regione: 'giardino', squadra: ['lui', 'lei', 'chierica'], nemici: ['lupo', 'lupo'], vita: 0.00035, danno: 0.006, senzaScudi: true, regola: 'link', passi: [
        { leggi: true, mostra: ['nemico:0', 'nemico:1'], dai: { nemici: [null, { pv: 0.6 }], tocca: 'lui' } },
        { fai: ['affondo'], su: 0, mostra: 'mossa:affondo' },
        { leggi: true, mostra: 'stati:1' },
        { leggi: true, mostra: 'scheda:lui', dai: { punti: 2, tocca: 'chierica' } },
        { fai: ['cura'], su: 'lui', mostra: 'mossa:cura' },
        { libero: true },
      ] },
      perforanti: { dopo: 'giardino', regione: 'pozzo', squadra: ['pietra', 'lui', 'lei', 'assassino'], nemici: ['rospo'], vita: 0.00042, danno: 0.008, senzaScudi: true, passi: [
        { leggi: true, mostra: 'intenzione:0', dai: { eroi: { lui: { pv: 0.7 } }, tocca: 'assassino' } },
        { leggi: true, mostra: 'eroe:pietra' },
        { fai: ['parata'], su: 'lui', mostra: ['mossa:parata', 'eroe:lui'] },
        { finche: [{ tipo: 'esitoParata', esito: 'perfetta' }, { tipo: 'esitoParata', esito: 'blocco' }], solo: ['parata'], dai: { tocca: 'n1' } },
        { leggi: true, mostra: 'eroe:pietra', dai: { tocca: 'pietra' } },
        { libero: true, mostra: 'intenzione:0' },
      ] },
    },
  },

  // Le squadre salvate: quante per ogni elenco (storia, gilda, Stampede), e quante lettere ha al massimo il nome
  squadreSalvate: { massimo: 6, lettere: 10 },

  // Da alzare quando cambia la forma del salvataggio, aggiungendo il passaggio in "conversioni" (nelle REGOLE)
  versioneSalvataggio: 55,

  // Tempi delle animazioni in millisecondi (con x2 si dimezzano)
  tempi: { turno: 260, azione: 420, danno: 380, stato: 200, spostamento: 520, morte: 320, autoPausa: 350, moltiplicatoreVeloce: 2 },
};

// Mette ogni nodo al suo posto nell'albero e aggiunge quelli piccoli. posto: [anello, casella], con la casella da −3 a 3: −2, 0 e 2 sono i raggi, le altre i nodi di lato.
// Un nodo piccolo si chiama ramo_anello_casella: chi aggiunge un nodo grande in un anello che c'è già toglie il posto a uno piccolo, e deve pensare ai salvataggi
for (const { nodi, rami } of [{ nodi: DATI.nodi, rami: DATI.albero.rami }, DATI.gilda]) (function pianta({ regioni, albero }) {
  const lato = (raggio, anello) => raggio * 1.5 || (anello % 2 ? -1 : 1);   // al centro si alternano
  const anelli = [null, null, ...Object.keys(regioni)];
  for (const [ramo, { misto, lati = true }] of Object.entries(rami)) {
    const suoi = Object.keys(nodi).filter(id => nodi[id].ramo === ramo), griglia = anelli.map(() => ({}));
    suoi.filter(id => !nodi[id].regione).forEach((id, i) => { griglia[Math.floor(i / 3)][[0, -2, 2][i < 3 ? i : 5 - i]] = id; });   // il quarto sta sopra al terzo
    Object.keys(regioni).forEach((regione, z) => {
      const raggio = [0, -2, 2][z % 3];
      suoi.filter(id => nodi[id].regione === regione).forEach((id, i) => { griglia[z + 2][i ? lato(raggio, z + 2) : raggio] = id; });
    });
    let giro = 0;
    griglia.forEach((anello, a) => {
      for (const casella of [0, -2, 2, ...(lati && a ? [-3, lato(0, a), 3] : [])]) if (!anello[casella]) {
        const id = anello[casella] = `${ramo}_${a}_${casella + 3}`, stat = misto[giro++ % misto.length], valori = albero.valori[Math.min(a, albero.valori.length - 1)];
        nodi[id] = { ramo, ...(anelli[a] && { regione: anelli[a] }), costo: albero.costo[Math.min(a, albero.costo.length - 1)], piccolo: true, stat: { [stat]: valori[stat] } };
      }
      for (const [casella, id] of Object.entries(anello)) {
        const c = Number(casella);
        Object.assign(nodi[id], { posto: [a, c], dopo: c % 2 ? anello[Math.trunc(c / 1.5)] : a ? griglia[a - 1][c] : c ? anello[0] : null });
      }
    });
  }
})(DATI);
// Gli alberi delle ulti condivise: una colonna per ulti, e in mezzo i nodi senza "ritocca", che valgono per tutte. su: la ulti da avere comprato
for (const nodi of [DATI.nodi, DATI.gilda.nodi]) for (const ramo of Object.keys(DATI.bottega.rami)) {
  const suoi = Object.keys(nodi).filter(id => nodi[id].ramo === ramo), colonne = {};
  for (const id of suoi) (colonne[nodi[id].ritocca?.mossa ?? ''] ??= []).push(id);
  const tronco = colonne[''], altre = Object.keys(colonne).filter(Boolean), meta = Math.ceil(altre.length / 2), ordine = tronco ? [...altre.slice(0, meta), '', ...altre.slice(meta)] : altre;
  ordine.forEach((u, i) => colonne[u].forEach((id, anello) => Object.assign(nodi[id], { posto: [anello, ordine.length > 1 ? i * 6 / (ordine.length - 1) - 3 : 0], dopo: colonne[u][anello - 1] ?? null, ...(u && { su: u }) })));
}
// Il gear per le ulti prende numeri e prezzi dal pezzo di partenza dello stesso personaggio
for (const gear of [DATI.gear, DATI.gilda.gear]) for (const g of Object.values(gear)) if (g.come) {
  const { livelli } = gear[g.come];
  g.livelli = livelli.slice(livelli.findIndex(l => l.dopo === g.da)).map(l => ({ ...l, ...g.effetti }));
}

/* =====================================================================
   2. TESTI: tutto ciò che si legge nel gioco, in ogni lingua
   ---------------------------------------------------------------------
   Le parole tra graffe vengono sostituite con i numeri dei DATI. Per
   aggiungere una lingua basta copiare un blocco e tradurlo.
   ===================================================================== */
const LINGUA_INIZIALE = 'en';
const TESTI = {
  en: {
    sigla: 'EN', decimale: '.', migliaia: '.', numero: '{n}',
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' }, chierica: { nome: 'Clara', classe: 'Priestess' }, pietra: { nome: 'Rocco', classe: 'Stone Guardian' }, gladiatrice: { nome: 'Livia', classe: 'Gladiatrix' }, fuochista: { nome: 'Brando', classe: 'Stoker' }, assassino: { nome: 'Elio', classe: 'Assassin' }, prefica: { nome: 'Fosca', classe: 'Mourner' } },
    // La sede della gilda nel borgo
    sede: {
      nome: 'The Guild', cantiere: 'Building site', cantiereTesto: 'Here you can build a guild: new characters to hire, one at a time. Five are ready. The last one, nobody has seen. They fight as a second team, on their own, and win with reactions between elements.',
      costruisci: 'Build for {costo} gold', manca: 'You need {manca} more gold.', costruita: 'The guild is open!',
      assumi: 'Hire for {prezzo} gold', assunto: 'Hired', arrivo: 'Joins at level {livello}, with level 1 skills and starting gear: everything else you buy and level up.', elemento: 'Element: {elemento}',
      prova: 'Try one fight', provaTesto: 'One fight at level 1 with {chi}, {primo} and {secondo}. You win nothing and lose nothing.', vinta: 'Fight won', persa: 'Fight lost', torna: 'Back to the guild',
      dove: 'The guild team plays in the zones you have finished, in the Undercroft and in the graveyard, even before there are six of them. The Winter Garden and the Well need all six, alongside the story team.',
      scegli: 'Choose the team', chi: 'Who from the guild comes along? At least one.', almenoUno: 'Somebody has to come.', allaTorre: 'To the tower', alCimitero: 'To the graveyard', squadra: 'Guild team', storia: 'Story team',
      sospesa: 'Finish or abandon the run in progress first.', reazioni: 'Reactions', 
    },
    gilda: {
      personaggi: { vera: { nome: 'Vera', classe: 'Pyromancer' }, marina: { nome: 'Marina', classe: 'Paladin' }, selva: { nome: 'Selva', classe: 'Druid' }, tullio: { nome: 'Tullio', classe: 'Storm Caller' }, nerina: { nome: 'Nerina', classe: 'Apothecary' }, juan: { nome: 'Juan', classe: 'Captain' } },
      elementi: { fuoco: 'Fire', acqua: 'Water', fulmine: 'Lightning', natura: 'Nature' },
      skill: {
        dardo:    { nome: 'Firebolt', testo: '{danno} damage.' },
        innesco:  { nome: 'Kindle', testo: '{danno} damage. The Fire trace stays even after a reaction.' },
        vampata:  { nome: 'Flame Wave', testo: '{danno} damage to all enemies.' },
        onda:     { nome: 'Wave Strike', testo: '{danno} damage.' },
        marea:    { nome: 'Guarding Tide', testo: 'Everyone gets a shield of {scudo}. It does not add to the one they have.' },
        richiamo: { nome: 'Call of the Tide', testo: 'Until her next turn, single-target hits go to her and she takes {percentoRiduce}% less damage.' },
        spina:     { nome: 'Thorn', testo: '{danno} damage.' },
        germogli:  { nome: 'Sprouts', testo: 'Everyone heals {percento}% of their health at the start of their next {rigenera} turns.' },
        linfaViva: { nome: 'Living Sap', testo: 'Heals an ally for {percento}% of their health.' },
        scarica:   { nome: 'Spark', testo: '{danno} damage.' },
        catena:    { nome: 'Chain Lightning', testo: '{danno} damage, and {salto} to every other enemy with a trace. The target loses {percentoStordisce}% of a turn.' },
        sovraccarico: { nome: 'Overload', testo: 'His next {sovraccarica} Thunderclaps deal +{percento}% damage.' },
        ago:       { nome: 'Needle', testo: '{danno} damage and {spore} spore.' },
        nube:      { nome: 'Spore Cloud', testo: '{spore} spores on every enemy.' },
        raccolto:  { nome: 'Harvest', testo: '{danno} damage, +{ognuna} for each spore. Uses them all.' },
        zoccolata:   { nome: 'Hoof Strike', testo: '{danno} damage.' },
        raduno:      { nome: 'Round-up', testo: 'Herds the enemies together: until his next turn, single-target attacks hit them all. Not twice in a row. Charges his ultimate by {carica} more.',
                       radunoStretto: 'Herds the enemies together and delays them by {percentoStordisce}% of a turn: until his next turn, single-target attacks hit them all. Not twice in a row. Charges his ultimate by {carica} more.' },
        sfondamento: { nome: 'Breach', testo: '{danno} damage and a one-turn stun. Shields, glass, defense and resistances at zero for {spacca} actions; the last two return from the 2nd, or once Juan falls.' },
      },
      passive: {
        miccia:  { nome: 'Short Fuse', testo: 'Reactions she triggers deal +{percento}% damage.' },
        spruzzi: { nome: 'Sea Spray', testo: 'Whoever hits her gets a Water trace, unless they already have a trace.' },
        radici:  { nome: 'Deep Roots', testo: 'Bloom heals {percento}% more, whoever triggers it.' },
        tuono:   { nome: 'Thunderclap', testo: 'After an ally\'s reaction, he strikes right away: {danno} damage. Up to {colpi} times, recharges on his turn.' },
        sporeVive: { nome: 'Living Spores', testo: 'Each spore deals {danno} damage at the start of the enemy\'s turn, then one falls off. Up to {massimo}. The first {conta} also take {fiacca}% each off its hits. When they deal damage, they leave a Nature trace on enemies without one.' },
        supercritico: { nome: 'Super Crit', testo: 'Every 1% of crit chance above 100% becomes +{eccesso}% crit damage.' },
      },
      ulti: {
        mezzogiorno: { nome: 'High Noon', testo: '{danno} damage to all enemies.' },
        mareggiata:  { nome: 'Storm Surge', testo: '{danno} damage to all enemies. Everyone gets a shield of {scudo}.' },
        primavera:   { nome: 'Springtide', testo: 'Heals all for {percento}%, revives the fallen at {percentoRialza}%, once each per fight. Enemies without a trace get a Nature one.' },
        temporale:   { nome: 'Thunderstorm', testo: '{danno} damage to all enemies. Thunderclap recharges.' },
        epidemia:    { nome: 'Outbreak', testo: '{danno} damage and {spore} spores to all enemies.' },
        carica:      { nome: 'Cavalry Charge', testo: '{danno} damage to one enemy, all in Round-up. +{mira} each time someone targets enemies, from {energia} to {massimo}. Others +{percentoImpeto}% damage, −{percentoSpinta}% per action.' },
        tramonto: { nome: 'Sundown', testo: '{danno} damage to one enemy, and leaves the Fire trace even after a reaction.' },
        fuocoGreco: { nome: 'Greek Fire', testo: '{danno} damage to all enemies, who then burn for {brucia} at the start of their turn, for {turni} turns.' },
        bonaccia: { nome: 'Dead Calm', testo: '{danno} damage to all enemies, and each loses {percentoStordisce}% of a turn.' },
        altaMarea: { nome: 'High Water', testo: 'Gives everyone a shield of {scudo}. Until her turn she draws single hits and takes {percentoRiduce}% less damage.' },
        rovi: { nome: 'Brambles', testo: '{danno} damage to all enemies. For {turni} of their turns they lose {percentoCorrode}% defense.' },
        sottobosco: { nome: 'Undergrowth', testo: 'Heals all for {percento}%, then everyone recovers {percentoTurno}% at the start of their next {turni} turns.' },
        cieloSereno: { nome: 'Bolt from the Blue', breve: 'Bolt', testo: '{colpi} bolts, one enemy after the other, healthiest first: {danno} damage each. On a lone enemy they all land.' },
        altaTensione: { nome: 'High Voltage', testo: '{colpi} Thunderclaps ready, all overcharged: +{percentoTuono}% damage. Gives {punti} skill points.' },
        vendemmia: { nome: 'Harvest Night', testo: '{danno} damage to all enemies, plus {ognuna} for each spore on them. Uses up the spores.' },
        linfaRubata: { nome: 'Stolen Sap', testo: '{danno} damage to all enemies. Everyone recovers {percentoRisana}% health.' },
        mandria: { nome: 'Stampede', testo: '{danno} damage to all. +{mira} each time someone targets enemies, from {energia} to {massimo}. Others +{percentoImpeto}% damage, −{percentoSpinta}% per action.' },
        nitrito: { nome: 'War Cry', testo: 'All enemies lose {percentoStordisce}% of a turn. Charges by {mira} whenever anyone targets the enemies. Then everyone deals +{percentoImpeto}%, minus {percentoSpinta}% per action.' },
        bancoDiNebbia: { nome: 'Fog Bank', testo: '{marina} then {vera}: {danno} damage in all to every enemy, with a Steam Burst in between. Each loses {percentoStordisce}% of a turn.' },
        sottoterra: { nome: 'Underground', testo: '{danno} damage and {spore} spores to all; −{percentoCorrode}% defense for {turniCorrode} turns. The squad recovers {percentoTurno}% a turn, {turni} times.' },
        caricaDelTuono: { nome: 'Thunder Charge', testo: '{danno} damage to all enemies, {colpi} overcharged Thunderclaps ready. Then everyone deals +{percentoImpeto}%, minus {percentoSpinta}% per action.' },
        mareInTempesta: { nome: 'Storm at Sea', testo: '{marina} then {tullio}: {danno} damage in all to every enemy, with a Conduction in between. Everyone gets a shield of {scudo}.' },
        polveriera: { nome: 'Powder Keg', testo: '{nerina} then {vera}: {danno} damage in all to every enemy, plus {ognuna} per spore, which burn away, and a Blaze in between.' },
        zoccoliERadici: { nome: 'Hooves and Roots', testo: '{selva} then {juan}: {danno} damage in all to every enemy, with a Corrosion in between. Everyone recovers {percentoRisana}% health.' },
      },
      gear: {
        torciaMeriggio: 'High Noon Torch', torciaCrepuscolo: 'Dusk Torch', pastranoPece: 'Pitch Coat', pastranoCompari: 'Coat for Two', maglioFrangenti: 'Breaker Maul', maglioBonaccia: 'Dead Calm Maul', usbergoMarea: 'High Tide Hauberk', usbergoOrmeggio: 'Mooring Hauberk', falcettoGemme: 'Budding Sickle', falcettoRovi: 'Bramble Sickle', cortecciaMuschio: 'Mossy Robe', cortecciaInnesto: 'Grafted Robe', diapasonTemporale: 'Thunderstorm Fork', diapasonSereno: 'Clear Sky Fork', impermeabileTensione: 'High Voltage Coat', impermeabileMassa: 'Grounded Coat', alambiccoPeste: 'Plague Alembic', alambiccoMosto: 'Must Alembic', tunicaLinfa: 'Sap Tunic', tunicaMicelio: 'Mycelium Tunic', lanciaCarica: 'Charging Lance', lanciaMandriano: 'Herder\'s Lance', bardaturaNitrito: 'Neighing Barding', bardaturaSelle: 'Two-saddle Barding',
        torcia: 'Torch', pastrano: 'Singed Coat', falcetto: 'Sickle', corteccia: 'Bark Robe', maglio: 'Tide Maul', usbergo: 'Shell Hauberk', forcone: 'Tuning Fork', impermeabile: 'Oilcloth Coat', alambicco: 'Alembic', tunica: 'Stained Tunic', giostra: 'Jousting Lance', bardatura: 'Barding', acciarino: 'Fire Striker', ancora: 'Anchor', annaffiatoio: 'Copper Watering Can', parafulmine: 'Lightning Rod', falceRaccolto: 'Reaping Scythe', lanciaSpezzata: 'Broken Lance' },
      nodi: {
        nebbiaCalda:      { nome: 'Warm Fog', testo: 'With Fog Bank each of the two deals {dopo}% of their attack instead of {prima}%.' },
        nebbiaFitta:      { nome: 'Dense Fog', testo: 'Fog Bank takes {dopo}% of a turn from the enemies instead of {prima}%.' },
        miceliFondi:      { nome: 'Deep Mycelium', testo: 'With Underground each of the two deals {dopo}% of their attack instead of {prima}%.' },
        sottobosche:      { nome: 'Slow Sprouting', testo: 'With Underground the Sprouts last {dopo} turns instead of {prima}.' },
        ferriCarichi:     { nome: 'Charged Shoes', testo: 'With Thunder Charge each of the two deals {dopo}% of their attack instead of {prima}%.' },
        galoppoLungo:     { nome: 'Long Gallop', testo: 'With Thunder Charge the momentum lasts {dopo} actions instead of {prima}.' },
        ondaElettrica:    { nome: 'Live Wave', testo: 'With Storm at Sea each of the two deals {dopo}% of their attack instead of {prima}%.' },
        frangiflutti:     { nome: 'Breakwater', testo: 'The shield from Storm at Sea is worth {dopo}% of {marina}\'s maximum health instead of {prima}%.' },
        polvereFine:      { nome: 'Fine Powder', testo: 'With Powder Keg each of the two deals {dopo}% of their attack instead of {prima}%.' },
        semenzaio:        { nome: 'Seedbed', testo: 'With Powder Keg every spore is worth {dopo}% instead of {prima}%.' },
        zoccoliFerrati:   { nome: 'Iron Hooves', testo: 'With Hooves and Roots each of the two deals {dopo}% of their attack instead of {prima}%.' },
        radiciDolci:      { nome: 'Sweet Roots', testo: 'Hooves and Roots heals everyone for {dopo}% of their health instead of {prima}%.' },
        micciaRapida: { nome: 'Quick Fuse', testo: 'Reactions she triggers deal +{dopo}% damage instead of +{prima}%.' },
        vampataLarga: { nome: 'Wall of Fire', testo: 'Flame Wave deals {dopo}% of her attack instead of {prima}%.' },
        innescoForte: { nome: 'Dry Kindling', testo: 'Kindle deals {dopo}% of her attack instead of {prima}%.' },
        soleFermo: { nome: 'Endless Noon', testo: 'With High Noon the Fire trace stays even after a reaction.' },
        ondaPesante: { nome: 'Heavy Wave', testo: 'Wave Strike deals {dopo}% of her attack instead of {prima}%.' },
        mareaAlta: { nome: 'High Tide', testo: 'The shield from Guarding Tide is {dopo}% of her health instead of {prima}%.' },
        richiamoUmido: { nome: 'Wet Ground', testo: 'Call of the Tide leaves a Water trace on every enemy that has none.' },
        mareggiataPiena: { nome: 'Flood Tide', testo: 'The shield from Storm Surge is {dopo}% of her health instead of {prima}%.' },
        germogliLunghi: { nome: 'Long Season', testo: 'Sprouts lasts {dopo} turns instead of {prima}.' },
        linfaDoppia: { nome: 'Thick Sap', testo: 'Living Sap heals {dopo}% of their health instead of {prima}%.' },
        radiciLarghe: { nome: 'Wide Roots', testo: 'Bloom heals {dopo}% more instead of {prima}%.' },
        primaveraPiena: { nome: 'Full Bloom', testo: 'Springtide brings the fallen back with {dopo}% health instead of {prima}%.' },
        catenaLunga: { nome: 'Long Chain', testo: 'Chain Lightning deals {dopo}% of the damage to the others instead of {prima}%.' },
        sovraccaricoLungo: { nome: 'Full Battery', testo: 'Overload lasts {dopo} Thunders instead of {prima}.' },
        quartoTuono: { nome: 'One More Clap', testo: 'Up to {dopo} Thunders between turns instead of {prima}.' },
        temporaleFermo: { nome: 'Standing Storm', testo: 'With Thunderstorm the Lightning trace stays even after a reaction.' },
        nubeFitta: { nome: 'Thick Cloud', testo: 'Spore Cloud leaves {dopo} spores instead of {prima}.' },
        raccoltoParco: { nome: 'Leave Some Behind', testo: 'Harvest leaves up to {dopo} spores on the enemy.' },
        sporeTante: { nome: 'Fertile Ground', testo: 'Up to {dopo} spores on each enemy instead of {prima}.' },
        epidemiaPiena: { nome: 'Full Outbreak', testo: 'Outbreak leaves {dopo} spores instead of {prima}.' },
        radunoStretto: { nome: 'Tight Herd', testo: 'Round-up also delays the enemies by a quarter of a turn.' },
        sfondamentoLungo: { nome: 'Open Breach', testo: 'Breach lasts {dopo} actions instead of {prima}.' },
        oltreCento: { nome: 'Beyond a Hundred', testo: 'Each point of crit above 100% is worth {dopo} crit damage instead of {prima}.' },
        caricaTrascina: { nome: 'After Me!', testo: 'After Cavalry Charge the others start from +40% damage instead of +30%.' },
      },
      traccia: { nome: 'Trace', testo: 'A hit leaves its element on the enemy. A hit of another element uses it up and triggers a reaction.' },
      risonanza: { nome: 'Resonance', testo: '+1 for each reaction different from the one before. Repeating one resets it. At {massimo}, the next reaction is worth x{molt}, then it starts again from zero.' },
      reazioni: {
        vapore:      { nome: 'Steam Burst', testo: '{percento}% of attack as damage to every enemy hit that had the trace.' },
        detonazione: { nome: 'Detonation', testo: '{percento}% of attack as damage to all enemies.' },
        rogo:        { nome: 'Blaze', testo: '{percento}% of attack as damage at the start of their next {turni} turns, for every enemy hit that had the trace.' },
        conduzione:  { nome: 'Conduction', testo: '{percento}% of attack as damage to the enemy hit and to every enemy with a trace.' },
        fioritura:   { nome: 'Bloom', testo: 'Heals everyone for {percento}% of their health.' },
        corrosione:  { nome: 'Corrosion', testo: 'Takes {percento}% defense off every enemy hit that had the trace, for {turni} turns, even below zero.' },
      },
      buff: {
        catalizzatore: { nome: 'Catalyst', testo: 'Reactions deal +{percentoBonus}% damage.' },
        ariaCarica:    { nome: 'Charged Air', testo: 'Every enemy starts the fight with a random trace.' },
        accordo:       { nome: 'Opening Chord', testo: 'You start each fight with {livelli} Resonance.' },
        crescendo:     { nome: 'Crescendo', testo: 'When Resonance is full: points +{punti}.' },
        linfa:         { nome: 'Sap', testo: 'Each reaction heals the most wounded ally for {cura}.' },
        conduttore:    { nome: 'Live Wire', testo: 'Whoever triggers a reaction gains {energia} energy.' },
        cassaArmonica: { nome: 'Sounding Board', testo: 'At full Resonance, the next reaction is worth x{molt}.' },
      },
    },
    skill: {
      fendente:      { nome: 'Slash', testo: '{danno} damage.' },
      affondo:       { nome: 'Lunge', testo: '{danno} damage, x{moltMarchiato} if marked. Uses 1 mark.',
                       testoNodo: '{danno} damage, x{moltMarchiato} using 1 mark. Kill: points +{punti}.' },
      spazzata:      { nome: 'Sweep', testo: '{danno} damage to all enemies and staggers them: {lei}\'s next hit on each deals x{moltSbilanciato}.',
                       testoNodo: '{danno} damage to all. {lei}\'s next {colpi} hits on each deal x{moltSbilanciato}.' },
      freccia:       { nome: 'Arrow', testo: '{danno} damage.', testoNodo: '{danno} damage. If staggered: points +{punti}.' },
      marchio:       { nome: 'Mark', testo: '{danno} damage and marks the target. If it dies, another enemy is marked.', testoNodo: '{danno} damage and marks the target {usi} times. If it dies, another enemy is marked.' },
      frecciaGelida: { nome: 'Frost Arrow', testo: '{danno} damage. Delays its turn and cools it.', testoNodo: '{danno} damage. Delays its turn a lot and cools it more.' },
      luce:          { nome: 'Light', testo: '{danno} damage. Heals the most wounded ally for {cura}.',
                       testoNodo: '{danno} damage. Heals the {alleati} most wounded allies for {cura}.' },
      cura:          { nome: 'Heal', testo: 'Heals an ally for {cura}, or {curaGrave} below {percentoSoglia}% health.',
                       testoNodo: 'Heals an ally for {cura}. Below {percentoSoglia}%: {curaGrave} and points +{punti}.' },
      benedizione:   { nome: 'Blessing', testo: 'An ally\'s next move or ultimate deals +{percento}% damage.',
                       testoNodo: 'An ally\'s next {colpi} moves or ultimates deal +{percento}% damage.',
                       testoAnticipo: 'An ally acts right after her, with +{percento}% damage on the next {colpi} moves or ultimates.',
                       testoPatto: 'An ally acts at once: +{percento}% for {colpi} moves. She pays {paga}, an enemy gets −{difesa}% defense for {turni} turns.' },
      pugno:         { nome: 'Fist', testo: '{danno} damage.', testoNodo: '{danno} damage. Delays its turn a little.' },
      provocazione:  { nome: 'Taunt', testo: 'Until his next turn, single-target hits go to him and he takes {percentoRiduce}% less damage.',
                       testoNodo: 'Until his next turn, single-target hits go to him and he takes {percentoRiduce}% less damage. Granite +{colpi}.' },
      granito:       { nome: 'Granite', testo: 'Next {colpi} hits on him: {percento}% goes back to the attacker, he takes the rest.',
                       testoNodo: 'Next {colpi} hits on him: {percento}% goes back to the attacker, he takes the rest.' },
      doppiaLama:    { nome: 'Twin Blades', testo: '{danno} damage.' },
      unoDue:        { nome: 'One-Two', testo: '{danno} damage, then {compagno} strikes too, right away: {dannoInsieme} damage.',
                       testoNodo: '{danno} damage, then {compagno} strikes too, right away: {dannoInsieme} damage and staggers it.' },
      agguato:       { nome: 'Ambush', testo: 'Next {colpi} hits on {compagno}: −{percento}% damage, and she answers out of turn with +{percentoCerto}% critical hit chance.',
                       testoNodo: 'Next {colpi} hits on {compagno}: −{percento}% damage, and she answers out of turn with +{percentoCerto}% critical hit chance.' },
      palata:        { nome: 'Shovelful', testo: '{danno} damage and {braci} ember: {dannoBrace} damage each turn, then it goes out.',
                       testoNodo: '{danno} damage and {braci} ember ({dannoBrace} damage each turn), +{piu} if marked.' },
      spargiBraci:   { nome: 'Scatter', testo: '{braci} embers on every enemy. No shards from glass.',
                       testoNodo: '{braciNodo} embers on every enemy. No shards from glass.' },
      fiammata:      { nome: 'Backdraft', testo: '{danno} damage, and its embers burn right now at x{soffia} without going out.' },
      stiletto:      { nome: 'Stiletto', testo: '{danno} damage.' },
      parata:        { nome: 'Parry', testo: 'Pick an ally or himself: he takes the next hit on them, and you try to parry it.' },
      colpoDiGrazia: { nome: 'Execution', testo: '{danno} damage: +{percento}% for each Edge he has ({filo}/{massimoFilo}). Uses them all.' },
      rintocco: { nome: 'Toll', testo: '{danno} damage and the target acts later. The most wounded ally recovers {cura} health.', testoNodo: '{danno} damage and the target acts much later. The most wounded ally recovers {cura} health.' },
      veglia: { nome: 'Dark Vigil', testo: 'The whole party recovers {cura} health each and loses {strati} greasepaint.', testoNodo: 'The whole party recovers {cura} health each and loses {strati} greasepaint. If someone was close to falling: points +{punti}.' },
      fossa: { nome: 'Mass Grave', testo: 'Drags the enemies together: until her next turn, single-target attacks hit them all. Delays and curses them: −{difesa}% defense for {turni} turns, party blessed +{percento}%. Not twice in a row.', testoNodo: 'Drags the enemies together: until her next turn, single-target attacks hit them all. Delays and curses them: −{difesa}% defense for {turni} turns, party blessed +{percento}%. Not twice in a row.' },
    },
    passive: {
      guardia:   { nome: 'Guard', testo: 'Takes the first hit aimed at {lei}. Recharges on his turn.',
                   testoNodo: 'Takes the first {colpi} hits aimed at {lei}. Recharges on his turn.' },
      copertura: { nome: 'Cover', testo: 'Once per turn, answers a hit on {lui} for {danno} damage.',
                   testoNodo: 'Up to {colpi} times per turn, answers a hit on {lui} for {danno} damage.' },
      grazia:    { nome: 'Grace', testo: 'Her healing beyond full health becomes a shield, up to {massimo}.' },
      spigoli:   { nome: 'Sharp Edges', testo: '{percento}% of every hit he takes goes back to the attacker. Granite replaces it.' },
      fuoriTurno: { nome: 'Out of Turn', testo: 'When an enemy hits {compagno}, she strikes it right away: {danno} damage. Up to {colpi} times, recharges on her turn.',
                    testoNodo: 'When an enemy hits {compagno}, she strikes it right away: {danno} damage. Up to {colpi} times, recharges on her turn.' },
      soffiaFuoco: { nome: 'Stoke', testo: 'Every combo of {lui} and {lei}: +{braci} ember on the enemy hit.' },
      sangueFreddo: { nome: 'Cold Blood', testo: 'A perfect parry gives {perfetta} Edge, a block gives {blocco}. Up to {massimo}, until the fight ends.' },
      cordoglio: { nome: 'The Wrong Path', testo: 'When she curses, the party is blessed: next attack +{percento}%. Cursed enemies deal −{fiacca}%. Each heal of hers: −{pallore}% max health, +{pallore}% attack and defense.',
                     testoNodo: 'When she curses, the party is blessed: next {colpi} attacks +{percento}%. Cursed enemies deal −{fiacca}%. Each heal of hers: −{pallore}% max health, +{pallore}% attack and defense.' },
    },
    sinergie: {
      pietraRovente: { nome: 'Red-Hot Stone', testo: 'Whoever hits {pietra} catches {braci} ember. Each ember takes {percento}% off hits on everyone, not {percentoPrima}%.' },
      dietroRoccia:  { nome: 'Behind the Rock', testo: 'When {assassino} parries a hit on everyone, he shields the whole party: perfect parry, no damage; block, the others take {percentoBlocco}%.' },
    },
    ulti: {                                   // breve: sul pulsante, dove il nome intero non ci sta
            fuocoIncrociato: { nome: 'Crossfire', testo: '{danno} damage to a marked enemy, at any time. Uses 1 mark and all Sync.',
                               testoNodo: '{danno} damage to a marked enemy (+{percento}% at full Sync), anytime. Uses 1 mark and all Sync.' },
            tempesta: { nome: 'Steel Storm', breve: 'Storm', testo: '{danno} damage to all enemies, and marks them. No mark needed. Uses all Sync.' },
            schiena:  { nome: 'Back to Back', breve: 'Back to Back', testo: 'For {colpi} enemy attacks the party takes −{percento}% and you two strike back: {danno} damage. No energy meanwhile.' },
            adesso:   { nome: 'Now or Never', testo: '{lui} and {lei} act right away, before anyone else. Sync stays.' },
            alba:  { nome: 'Daybreak', testo: 'Heals all for {percento}%, blesses {lui} and {lei}, revives the fallen at {percentoRialza}%, once each per fight.' },
            frana: { nome: 'Landslide', testo: '{danno} damage to all, and staggers them. Until his turn he draws single hits and takes {percentoRiduce}% less damage.' },
            toccaAMe: { nome: 'My Turn', testo: 'The next {colpi} times an ally\'s move hits, she strikes too: {danno} damage each.' },
            divampa: { nome: 'Wildfire', testo: '{danno} damage and {braci} embers to all enemies, and all their embers burn right now.' },
            ilConto: { nome: 'The Bill', testo: 'Each 1% of health you all lose is {perPunto} pure damage to all enemies. From {minimo} up to {tetto}. Now: {danno}.',
                       testoNodo: 'Each 1% of health you all lose is {perPunto} pure damage to all enemies. From {minimo} up, no limit. Now: {danno}.' },
            bottaERisposta: { nome: 'Tit for Tat', testo: '{colpi} hits, one enemy after the other, healthiest first: {danno} damage each. On a lone enemy they all land. Uses all Sync.' },
            tuttoONiente: { nome: 'All In', testo: '{danno} damage to one enemy, no mark needed. Spends every skill point: {ognuno} damage each. Uses all Sync.' },
            promessa: { nome: 'Childhood Promise', breve: 'Promise', testo: 'For {turni} turns the other sits out, untouchable. {compagno} gains {percento}% of their stats, all their skills and draws {colpi} hits. Next turn: Promise Kept.' },
            mantenuta: { nome: 'Promise Kept', breve: 'Kept', testo: '{danno} damage to one enemy, {pieno} if it is marked and Sync is full. +{percentoCerto}% critical hit chance. Uses all Sync.' },
            vespro: { nome: 'Vespers', testo: 'Gives everyone a shield worth {percentoScudo}% of their health.' },
            litania: { nome: 'Litany', testo: 'Blesses the whole party: +{percentoBenedice}% on the next attack skill. Gives {punti} skill points.' },
            pelleDiPietra: { nome: 'Stone Skin', testo: 'Everyone gets Granite: the next hit on each deals {percentoPara}% less, and that part goes back to whoever struck.' },
            scossa: { nome: 'Aftershock', testo: '{danno} damage to all enemies, and each loses {percentoStordisce}% of a turn.' },
            polliceVerso: { nome: 'Thumbs Down', testo: '{danno} damage to one enemy. Under {percentoSotto}% health, {volte} times that.' },
            nessunoPassa: { nome: 'Hold the Line', testo: 'She answers the next {colpi} enemy attacks, whoever they hit: {percentoSmorza}% less damage and {danno} back.' },
            catasta: { nome: 'Pyre', testo: '{danno} damage to one enemy. Each ember on the field adds {ognuna}, then they all go out.' },
            terraBruciata: { nome: 'Scorched Earth', testo: 'All enemies get {massimoBraci} embers, and for {turni} of his turns embers don\'t go out.' },
            lamaNelBuio: { nome: 'Blade in the Dark', breve: 'Dark Blade', testo: '{danno} damage to one enemy, with +{percentoCerto}% critical hit chance.' },
            fiancoVuoto: { nome: 'The Empty Side', breve: 'Empty Side', testo: '{danno} damage to all enemies, and marks them: with nobody beside {lui}, he marks for himself.' },
            ancoraInPiedi: { nome: 'Back on My Feet', breve: 'On My Feet', testo: '{danno} damage to one enemy. The more health {lui} has lost, the harder it hits: up to {pieno} when he is almost down.' },
            chiResta: { nome: 'Whoever\'s Left', testo: 'Gives everyone a shield worth {percentoScudo}% of their health. The next {colpi} single hits go to {lui}.' },
            frecciaPerDue: { nome: 'One Arrow for Two', breve: 'Arrow for Two', testo: '{danno} damage to one enemy, {pieno} if it is marked. Uses 1 mark.' },
            unaDopoLaltra: { nome: 'One by One', testo: '{danno} damage to one enemy. If it falls, or loses a health bar, another arrow hits the weakest one. Up to {colpi} more.' },
            fiatoSospeso: { nome: 'Held Breath', testo: '{lei} acts right away and her next attack is a sure crit for +{piuForte}% damage. Gives {punti} skill points.' },
            manoLesta: { nome: 'Quick Hands', testo: 'Edge goes up to {filo} and he acts right away.' },
            santuario: { nome: 'Sanctuary', testo: 'Heals all for {percento}%, revives at {percentoRialza}%, once each per fight. Granite to all: next hit −{percentoPara}%, and that part goes back.' },
            fuocoSacro: { nome: 'Sacred Fire', testo: '{danno} damage and {braci} embers to all enemies. Everyone recovers {percentoRisana}% health.' },
            testuggine: { nome: 'Testudo', testo: '{danno} damage to all, and staggers. {pietra} draws single hits until his turn; {gladiatrice} answers {colpi} attacks: −{percentoSmorza}%, {risposta} back.' },
            fumoECenere: { nome: 'Smoke and Ash', testo: 'All enemies get {braci} embers and lose {percentoStordisce}% of a turn. {assassino}\'s Edge goes up to {filo}, skill points +{punti}.' },
            danzaDiLame: { nome: 'Blade Dance', testo: '{colpi} hits in turn, from enemy to enemy: {uno} damage her, {due} him, +{percentoCerto}% crit chance. A lone enemy takes them all.' },
            requiem: { nome: 'Requiem', testo: 'Heals all for {percento}% and curses enemies. The fallen rise at {percentoRialza}%, every time, as undead: −{percentoTolta}% max health, no blessings.' },
            bloodCurse: { nome: 'Blood Curse', testo: 'For {turni} turns, party hits deal another {percentoSangue}% as true damage over {dura} enemy turns. They add up. Dark enemies are immune.' },
            ultimoSaluto: { nome: 'Last Goodbye', testo: '{uno} damage her, {due} him, to all: +{percentoCerto}% crit chance. They lose {percentoStordisce}% of a turn and are cursed. The party heals {percentoRisana}%, {assassino}\'s Edge goes to {filo}.' } },
    nemici: {                                 // breve: nome nella barra dei turni sugli schermi stretti
      scheletro: { nome: 'Skeleton', breve: 'Skel.' },
      arciere:   { nome: 'Archer', breve: 'Archer' },
      bruto:     { nome: 'Brute', breve: 'Brute' },
      spettro:   { nome: 'Wraith', breve: 'Wraith' },
      negromante: { nome: 'Necromancer', breve: 'Necro.' },
      portabara: { nome: 'Pallbearer', breve: 'Pallb.' },
      guardiano: { nome: 'Crypt Guardian', breve: 'Guard.' },
      re:        { nome: 'Crypt King', breve: 'King' },
      automa: { nome: 'Automaton', breve: 'Autom.' },
      scintilla: { nome: 'Spark Drone', breve: 'Spark' },
      mantice: { nome: 'Bellows', breve: 'Bellows' },
      martello: { nome: 'Hammerer', breve: 'Hamm.' },
      fornace: { nome: 'Furnace', breve: 'Furn.' },
      oliatrice: { nome: 'Oiler', breve: 'Oiler' },
      incudine: { nome: 'Anvil', breve: 'Anvil' },
      polveriera: { nome: 'Powder Keg', breve: 'Keg' },
      capomastro: { nome: 'Forgemaster', breve: 'Forgem.' },
      colosso: { nome: 'Iron Colossus', breve: 'Colos.' },
      gladiatore: { nome: 'Gladiator', breve: 'Glad.' },
      reziario: { nome: 'Net Fighter', breve: 'Net' },
      leonessa: { nome: 'Lioness', breve: 'Lioness' },
      araldo: { nome: 'Herald', breve: 'Herald' },
      mirmillone: { nome: 'Shield Bearer', breve: 'Shield' },
      medica: { nome: 'Arena Medic', breve: 'Medic' },
      mangiafuoco: { nome: 'Fire-Eater', breve: 'Fire-E.' },
      scudiera: { nome: 'Phalanx Guard', breve: 'Phalanx' },
      beniamino: { nome: 'Crowd Favorite', breve: 'Favor.' },
      campionessa: { nome: 'The Champion', breve: 'Champ.' },
      paggio: { nome: 'Glass Page', breve: 'Page' },
      lanciere: { nome: 'Glass Lancer', breve: 'Lancer' },
      specchiera: { nome: 'Mirror Maid', breve: 'Mirror' },
      vetraia: { nome: 'Glassblower', breve: 'Blower' },
      armatura: { nome: 'Empty Armor', breve: 'Armor' },
      coppiera: { nome: 'Cupbearer', breve: 'Cupb.' },
      damigella: { nome: 'Lady-in-Waiting', breve: 'Lady-W.' },
      mastro: { nome: 'Master Glazier', breve: 'Glazier' },
      regina: { nome: 'The Glass Queen', breve: 'Queen' },
      apprendista: { nome: 'Apprentice', breve: 'Appr.' },
      cometa: { nome: 'Comet', breve: 'Comet' },
      guardastelle: { nome: 'Stargazer', breve: 'Starg.' },
      lustralenti: { nome: 'Lens Polisher', breve: 'Lens' },
      astrolabio: { nome: 'Astrolabe', breve: 'Astrol.' },
      lunaria: { nome: 'Moonkeeper', breve: 'Moonk.' },
      planetario: { nome: 'Orrery', breve: 'Orrery' },
      orologiaio: { nome: 'The Clockmaker', breve: 'Clock.' },
      astronoma: { nome: 'The Astronomer', breve: 'Astron.' },
      comparsa: { nome: 'Extra', breve: 'Extra' },
      maschera: { nome: 'Mask', breve: 'Mask' },
      truccatrice: { nome: 'Makeup Artist', breve: 'Makeup' },
      macchinista: { nome: 'Stagehand', breve: 'Stageh.' },
      schermidore: { nome: 'Stage Fencer', breve: 'Fencer' },
      rammendatrice: { nome: 'Mender', breve: 'Mender' },
      buttafuori: { nome: 'Bouncer', breve: 'Bouncer' },
      prestigiatore: { nome: 'Conjurer', breve: 'Conjur.' },
      suggeritore: { nome: 'The Prompter', breve: 'Prompt.' },
      impresario: { nome: 'The Impresario', breve: 'Impres.' },
      giurato: { nome: 'Juror', breve: 'Juror' },
      usciere: { nome: 'Bailiff', breve: 'Bailiff' },
      testimone: { nome: 'Witness', breve: 'Witness' },
      scrivano: { nome: 'Scribe', breve: 'Scribe' },
      boia: { nome: 'Executioner', breve: 'Exec.' },
      garante: { nome: 'Bondsman', breve: 'Bonds.' },
      gendarme: { nome: 'Gendarme', breve: 'Gend.' },
      avvocato: { nome: 'The Advocate', breve: 'Advoc.' },
      giudice: { nome: 'The Judge', breve: 'Judge' },
      girasole: { nome: 'Scorching Sunflower', breve: 'Sunfl.' },
      vespa: { nome: 'Amber Wasp', breve: 'Wasp' },
      rovo: { nome: 'Living Bramble', breve: 'Bramble' },
      nutrice: { nome: 'Nurse Bee', breve: 'Nurse' },
      zucca: { nome: 'Pumpkin', breve: 'Pumpk.' },
      pupazzo: { nome: 'Snowman', breve: 'Snowm.' },
      ghiacciolo: { nome: 'Icicle', breve: 'Icicle' },
      lupo: { nome: 'Frost Wolf', breve: 'Wolf' },
      civetta: { nome: 'Snow Owl', breve: 'Owl' },
      spaventapasseri: { nome: 'The Scarecrow', breve: 'Scarec.' },
      orso: { nome: 'The Winter Bear', breve: 'Bear' },
      giardiniera: { nome: 'The Gardener', breve: 'Garden.' },
      secchio: { nome: 'Walking Bucket', breve: 'Bucket' },
      corda: { nome: 'Wet Rope', breve: 'Rope' },
      rospo: { nome: 'Old Toad', breve: 'Toad' },
      annegato: { nome: 'Drowned Wish', breve: 'Drowned' },
      monetine: { nome: 'Loose Change', breve: 'Change' },
      anguilla: { nome: 'Blind Eel', breve: 'Eel' },
      sanguisuga: { nome: 'Leech', breve: 'Leech' },
      lanterna: { nome: 'Drowned Lantern', breve: 'Lantern' },
      verricello: { nome: 'The Winch', breve: 'Winch' },
      riflesso: { nome: 'The Reflection', breve: 'Reflect.' },
      custode: { nome: 'The Well Keeper', breve: 'Keeper' },
      vicino: { nome: 'Kind Neighbor', breve: 'Neighb.' },
      lampionaio: { nome: 'Lamplighter', breve: 'Lampl.' },
      fornaia: { nome: 'Smiling Baker', breve: 'Baker' },
      oste: { nome: 'Generous Innkeeper', breve: 'Innkeep.' },
      sarta: { nome: 'Careful Seamstress', breve: 'Seamst.' },
      postino: { nome: 'The Postman', breve: 'Postman' },
      padrona: { nome: 'The Lady of the House', breve: 'Lady' },
      becchino: { nome: 'The Gravedigger', breve: 'Gravedigger' },
      preso: { nome: 'Taken ally', breve: 'Taken' },
      randagio: { nome: 'Stray Dog', breve: 'Stray' },
      caprone: { nome: 'Mad Goat', breve: 'Goat' },
      gazza: { nome: 'Magpie', breve: 'Magpie' },
    },
    azioniNemici: { provoca: 'Taunts', oliata: 'Oils the gears', miccia: 'Lights the fuse', scoppio: 'Blows up', fasciatura: 'Bandages', fiatoFuoco: 'Fire breath', copreTutti: 'Covers everyone', calice: 'Healing cup', stoccata: 'Follow-up',
                    chiaroDiLuna: 'Moonlight', rammendo: 'Mending', giocoCarte: 'Card trick', cauzione: 'Bails out {chi}', garanzia: 'Surety', pappaReale: 'Royal jelly', piumino: 'Down blanket', suzione: 'Drain', lume: 'Guiding light',
                    attacco: 'Attack', tiro: 'Shot', carica: 'Charges up', colpoCaricato: 'Crushing blow',
                    scrive: 'Writes a name', scriveDue: 'Writes two names', badilata: 'Shovel swing', palata: 'Buries everyone',
                    mazzata: 'Smash', evoca: 'Summons {chi}', evocaDue: 'Summons {chi} ×2', evocaNegromante: 'Summons {chi}', furto: 'Steals 1 point', cura: 'Heals {chi}',
                    soffio: 'Stokes the others', attizza: 'Stoking blow', vampata: 'Flare', eruzione: 'Eruption', evocaAutoma: 'Summons {chi}',
                    acclama: 'Plays to the crowd', aizza: 'Turns the crowd', rete: 'Net throw', balzo: 'Pounce', bordata: 'Showstopper', sfida: 'Challenge', duello: 'Duel', annuncio: 'Calls for the verdict', verdetto: 'Verdict',
                    affondoVetro: 'Glass lance', lancioSchegge: 'Flying shards', salda: 'Mends the glass', rifonde: 'Recasts the glass', pioggiaVetro: 'Rain of glass', colpoRegina: 'Royal blow',
                    raggio: 'Beam of light', rintocco: 'Toll', rialza: 'Raises the shields', rialzaSe: 'Raises the shield', pioggiaStelle: 'Falling stars',
                    inPosa: 'Strikes a pose', posaTrucco: 'Strikes a pose', ritocco: 'Touch-up', colpoTruccato: 'Painted blow', cipria: 'Powder puff', riflettore: 'Turns on the spotlight', saccoSabbia: 'Falling sandbag', scenaMadre: 'Big scene',
                    accusa: 'Accusation', accusaTutti: 'Accuses everyone', richiamoOrdine: 'Call to order', mannaia: 'Axe', arringa: 'Closing speech', obiezione: 'Objection', sentenza: 'Sentence', condannaFinale: 'Final verdict', riscrive: 'Rewrites the law',
                    lingua: 'Long tongue', morsoCieco: 'Blind bite', gancio: 'Hook', arpione: 'Harpoon', stretta: 'Tangle', monetaRovente: 'Scorching coin', riverbero: 'Scorching glare', gorgo: 'Whirlpool',
                    pioggiaMonete: 'Rain of coins', strattone: 'Yank', spruzzo: 'Splash', piena: 'Flood', evocaMonete: 'Drops {chi}',
                    spine: 'Thorns', canicola: 'Heatwave', pallaNeve: 'Snowball', grandine: 'Hailstorm', gelata: 'Frost', falciata: 'Scythe swing', potatura: 'Pruning', evocaVespa: 'Summons {chi}', semina: 'Plants {chi}', prende: 'Takes one of you', prendeDue: 'Takes two of you', leonesse: 'Calls 4 Lionesses', leonessePozzo: 'Calls 4 Lionesses', richiamaSpaventapasseri: 'Calls back {chi}', richiamaRiflesso: 'Calls back {chi}', richiamaVerricello: 'Calls back {chi}',
                    morso: 'Bite', beccata: 'Peck', testata: 'Headbutt', incornata: 'Full charge', saluto: 'Good evening', strettaMano: 'Firm handshake', tortaCalda: 'Pie, still hot', lampioneAcceso: 'Lights every lamp', spegneLuce: 'Puts out the light', paneFresco: 'Fresh bread for {chi}', palaForno: 'Oven peel', offreLui: 'It\'s on the house', contoSalato: 'The bill', brindisi: 'A toast to you', agoFilo: 'Needle and thread', prendeMisure: 'Takes your measurements',
                    raccomandata: 'Registered letter', cartoline: 'Postcards for everyone', avvisoMora: 'Final notice', pacco: 'Heavy parcel', letteraNera: 'Black-edged letter', mestolo: 'Ladle', zuppa: 'Soup, hot', sediaVuota: 'The empty chair', coltelloTorta: 'Cake knife', carezza: 'A caress', ultiRubata: 'Your own ultimate', siRiposa: 'Rests in your place',
                    bruca: 'Grazes', luccichio: 'Drops something shiny' },
    risposte: { contrattacco: 'Counterattack', copertura: 'Cover', schiena: 'Back to Back', fuoriTurno: 'Out of Turn', insieme: 'One-Two', raffica: 'My Turn', tuono: 'Thunderclap', prosegue: 'One by One' },
    buff: {
      incendio:       { nome: 'Spark', testo: 'Critical hits ignite the target: {fuocoDanno} damage at the start of its turn, for {fuocoDurata} turns.' },
      esplosione:     { nome: 'Pyre', testo: 'Burning enemies explode when they die: {danno} damage to all the others.' },
      doppioMarchio:  { nome: 'Double Mark', testo: 'Mark also hits a second enemy.' },
      puntoMarchiato: { nome: 'Easy Prey', testo: 'Killing a marked enemy gives back skill points: {punti}.' },
      baseTotale:     { nome: 'Empty Hands', testo: 'If you end a turn with 0 points, the next basic attack hits everyone.' },
      geloCarica:     { nome: 'Shattering Frost', testo: 'Frost Arrow deals x{molt} damage to charging enemies.' },
      contrattacco:   { nome: 'Shield and Blade', testo: 'When {lui} protects {lei}, he strikes back for x{molt} attack.' },
      curaCombinata:  { nome: 'Healing Fire', testo: '{lui} and {lei}\'s ultimate heals them both for {cura}.' },
      piuCritico:     { nome: 'Keen Eye', testo: '+{percento}% critical hit chance.' },
      piuPunti:       { nome: 'Reserve', testo: 'Maximum skill points +{punti}.' },
      baluardo:       { nome: 'Bulwark', testo: 'When {lui} protects {lei}, he takes x{molt} damage.' },
      frecceFuoco:    { nome: 'Fire Arrows', testo: 'Cover arrows ignite the target: {fuocoDanno} damage at the start of its turn, for {fuocoDurata} turns.' },
      spazzataForte:  { nome: 'Harvest', testo: 'Sweep deals x{molt} damage to marked enemies, without using up the mark.' },
      criticoEnergia: { nome: 'Adrenaline', testo: 'Critical hits give {energia} energy.' },
      ultiEco:        { nome: 'Echo', testo: 'If {lui} and {lei}\'s ultimate kills, you get {energia} energy back.' },
      cenere:         { nome: 'Warm Ashes', testo: 'When a burning enemy dies, {lui} and {lei} heal for {cura}.' },
      intesaIniziale: { nome: 'In Step', testo: 'Every fight starts with {livelli} Sync.' },
      comboCura:      { nome: 'Side by Side', testo: 'Each combo heals {lui} and {lei} for {cura}.' },
      scudoSpine:     { nome: 'Mirror Light', testo: 'When a shield absorbs a hit, the attacker takes {danno} damage.' },
      scudoForza:     { nome: 'Unshaken', testo: 'Allies with a shield deal +{percentoBonus}% damage with their moves.' },
      benedizioneEnergia: { nome: 'Answered Prayer', testo: 'Every blessed move or ultimate gives {energia} energy.' },
      schegge:        { nome: 'Flying Shards', testo: 'Damage {pietra} sends back also hits all other enemies, at x{molt}.' },
      calamita:       { nome: 'Come and Get It', testo: 'Every hit {pietra} draws with Taunt gives {energia} energy.' },
      giaPronto:      { nome: 'Already Standing', testo: '{pietra} starts every fight with Granite ready for {colpi} hits.' },
      lameLarghe:     { nome: 'Wide Swing', testo: '{gladiatrice}\'s strikes out of turn also hit all other enemies, at x{molt}.' },
      tiCopro:        { nome: 'Got Your Back', testo: 'Each time {gladiatrice} strikes out of turn, {pietra} heals for {cura}. Without him, {lui} does.' },
      tempismo:       { nome: 'Perfect Timing', testo: 'Each time {gladiatrice} strikes out of turn, you get {energia} energy.' },
      propagazione:   { nome: 'Pass It On', testo: 'When an enemy with embers dies, they jump to the enemy with the most health.' },
      carboneBuono:   { nome: 'Good Coal', testo: 'Embers deal +{percentoBonus}% damage.' },
      tiraggio:       { nome: 'Strong Draft', testo: 'Each Backdraft gives {energia} energy.' },
      puntoParata:    { nome: 'Nice Reflexes', testo: 'A perfect parry gives {punti} skill points.' },
      fiducia:        { nome: 'Blind Trust', testo: 'A perfect parry that protects {lui} or {lei} gives +{livelli} Sync.' },
      rimpallo:       { nome: 'Ricochet', testo: 'The damage a perfect parry sends back also hits all other enemies, x{molt}.' },
      terraSmossa:    { nome: 'Loose Soil', testo: 'Cursed enemies take +{percentoBonus}% damage from every attack.' },
      campanaMorto:   { nome: 'Death Knell', testo: 'Every Mass Grave gives {energia} energy to {lui} and {lei}.' },
      ossaLeggere:    { nome: 'Light Bones', testo: 'The undead deal +{percentoBonus}% damage.' },
      chocTermico:    { nome: 'Thermal Shock', testo: 'Frost Arrow deals +{percentoBonus}% damage for each heat level it removes.' },
      fusione:        { nome: 'Melting Point', testo: 'Enemies at full heat take x{subiti} damage instead of x{incandescente}.' },
      tempra:         { nome: 'Tempered', testo: 'The extra damage enemies get from heat is x{molt}.' },
      scorie:         { nome: 'Slag', testo: 'When a hot enemy dies, all the others take {danno} damage per heat level.' },
      vapore:         { nome: 'Healing Steam', testo: 'Frost Arrow heals the most wounded ally for {cura} per heat level it removes.' },
      beniamini:      { nome: 'Fan Club', testo: 'Every fight in the Arena starts with {livelli} more favor.' },
      colpoDiScena:   { nome: 'Showstopping', testo: 'A single hit that takes at least {percentoParte}% of an enemy\'s full health gives +{favore} favor.' },
      facciaTosta:    { nome: 'Thick Skin', testo: 'When favor is below zero, the extra damage enemies get from it is x{molt}.' },
      bis:            { nome: 'Encore', testo: 'After an Ovation, the next basic attack hits everyone for x{molt} damage.' },
      fioriInCampo:   { nome: 'Flowers on the Sand', testo: 'Each time favor goes up, the most wounded ally heals for {cura}.' },
      crepa:          { nome: 'Crack', testo: 'Normal hits deal {percentoSubiti}% of their damage through glass.' },
      pioggiaSchegge: { nome: 'Shower of Shards', testo: 'Each broken glass deals {danno} damage to all other enemies.' },
      puntoDebole:    { nome: 'Weak Spot', testo: 'Enemies with no glass left stay exposed for {turni} of their turns.' },
      luceRiflessa:   { nome: 'Reflected Light', testo: 'Each broken glass gives {energia} energy.' },
      vetroSoffiato:  { nome: 'Blown Glass', testo: 'Each broken glass gives the most wounded ally a shield worth {percentoParte}% of the Grace maximum.' },
      taglioNetto:    { nome: 'Clean Cut', testo: '{gladiatrice}\'s critical hits out of turn break more glass: +{lastre}.' },
      vetroRovente:   { nome: 'Red-Hot Glass', testo: 'Glass doesn\'t protect enemies from embers and fire.' },
      lente: { nome: 'Lens', testo: 'Enemies with a shield take +{percentoBonus}% damage.' },
      eclissi: { nome: 'Eclipse', testo: 'Breaking a shield gives skill points: {punti}.' },
      stellaCadente: { nome: 'Shooting Star', testo: 'Breaking a shield deals {danno} damage to all other enemies.' },
      costellazione: { nome: 'Constellation', testo: 'Breaking a shield gives {energia} energy.' },
      occhialiScuri: { nome: 'Dark Glasses', testo: 'When a shield throws the light back, the party loses x{molt} health.' },
      lunaPiena: { nome: 'Full Moon', testo: 'Allies blessed by {chierica} deal another +{percentoBonus}% damage to enemies with a shield.' },
      meridiana: { nome: 'Sundial', testo: 'Damage {pietra} sends back goes straight past enemy shields.' },
      gemelli: { nome: 'Gemini', testo: 'In One-Two, whoever strikes with {gladiatrice} deals +{percentoBonus}% damage.' },
      controluce: { nome: 'Against the Light', testo: 'A perfect parry breaks the shield of whoever attacked.' },
      codaCometa: { nome: 'Comet Tail', testo: 'Embers and fire go straight past enemy shields, with Backdraft and Wildfire too.' },
      cremaFredda: { nome: 'Cold Cream', testo: 'Greasepaint takes x{molt} health.' },
      occhioAllenato: { nome: 'Trained Eye', testo: 'The green zone on every bar is wider.' },
      applausoPunto: { nome: 'Applause', testo: 'Getting past a counterattack gives skill points: {punti}.' },
      cambioScena: { nome: 'Scene Change', testo: 'Each time an enemy loses a health bar and starts the next, you get {energia} energy.' },
      copioneNuovo: { nome: 'New Script', testo: 'The critical effects from the blacksmith are x{molt} as strong. Makeup removed stays the same.' },
      lattePulito: { nome: 'Clean Face', testo: '{chierica}\'s Heal removes all greasepaint.' },
      facciaGesso: { nome: 'Face of Stone', testo: 'Greasepaint does not stick to {pietra}.' },
      quinta: { nome: 'From the Wings', testo: 'Each time {gladiatrice} strikes out of turn, whoever has the most greasepaint loses some layers: {strati}.' },
      luciRibalta: { nome: 'Footlights', testo: 'When an enemy starts its next health bar, embers stay lit.' },
      inchino: { nome: 'Take a Bow', testo: 'Getting past a counterattack with {assassino} standing gives him Edge: +{filo}.' },
      cauzioneLieve: { nome: 'Light Bail', testo: 'Breaking a law takes x{molt} health.' },
      appello: { nome: 'Appeal', testo: 'In every fight the first laws you break don\'t count: {volte}.' },
      buonaCondotta: { nome: 'Good Conduct', testo: '{round} clean rounds in a row are enough to be acquitted.' },
      giurisprudenza: { nome: 'Precedent', testo: 'After a clean round, your moves and ultimates deal +{percentoBonus}% damage.' },
      multa: { nome: 'Fine Paid', testo: 'Every clean round gives {energia} energy.' },
      confessione: { nome: 'Confession', testo: '{chierica}\'s Heal clears all the offenses of whoever gets it.' },
      caproEspiatorio: { nome: 'Scapegoat', testo: 'Accusations against one of you always go to {pietra}.' },
      scorta: { nome: 'Escort', testo: 'As long as nobody has broken a law in the round, {gladiatrice} deals +{percentoBonus}% damage out of turn.' },
      carteAccese: { nome: 'Burning Papers', testo: 'Each time the law changes, every enemy gets embers: +{braci}.' },
      solleone: { nome: 'Dog Days', testo: 'In the summer half this team deals +{percentoBonus}% damage.' },
      lanaGrossa: { nome: 'Thick Wool', testo: 'In the winter half this team takes x{subiti} damage.' },
      cambioGuardia: { nome: 'Changing of the Guard', testo: 'When this team goes in second, everyone starts with {energia} more energy. Ultimates that charge in their own way get none.' },
      innesto: { nome: 'Graft', testo: 'Between floors this team recovers another {percentoParte}% health.' },
      equinozio: { nome: 'Equinox', testo: 'This team starts every fight with more skill points: +{punti}.' },
      monetaLucida: { nome: 'Shiny Coin', testo: 'This team\'s wishes give x{molt}.' },
      buonCuore: { nome: 'Good Heart', testo: 'For every debt this team is paying, everyone deals +{percentoBonus}% damage.' },
      pozzoBasso: { nome: 'Shallow Well', testo: 'The debts this team pays make enemies only x{peso} as strong as they would.' },
      testaOCroce: { nome: 'Heads or Tails', testo: 'This team\'s wishes have a {percento}% chance of costing nobody anything.' },
      desiderioLibero: { nome: 'Free Wish', testo: 'In every fight, this team\'s first wishes leave no debt: {gratis}.' },
      testimoneMuto: { nome: 'Silent Witness', testo: 'A parry or a block by {assassino} clears the offenses of whoever he protects.' },
      sassolini: { nome: 'Pebbles in the Pocket', testo: 'The side you leave behind grows less: +{percentoCresce}% a round.' },
      chiavePesante: { nome: 'Heavy Key', testo: 'Choosing a side that has grown gives {energia} energy for each time you had left it behind.' },
      manoSicura: { nome: 'Steady Hand', testo: 'When you stop a hit by hand, the green and yellow zones are wider.' },
      primoColpo: { nome: 'First Impression', testo: 'In every fight, everyone\'s first hit is a sure crit.' },
      taglioDiamante: { nome: 'Diamond Edge', testo: 'With all the Edge {assassino} can have, Execution has +{percentoCerto}% critical hit chance.' },
      ultiTotale:     { nome: 'Rain of Fire', testo: 'Crossfire also hits all the other enemies for x{molt} damage.' },
      vetro:          { nome: 'Glass Soul', testo: '{lui} and {lei} deal x{inflitti} damage and take x{subiti}.' },
      intesaAlta:     { nome: 'Perfect Sync', testo: 'Maximum Sync goes up to {massimo}.' },
      intesaResta:    { nome: 'Unbroken', testo: 'After their ultimate {lui} and {lei} keep up to {livelli} Sync.' },
      secondaVita:    { nome: 'Not Today', testo: 'Once per floor, whoever would fall stays up with {percentoVita}% health.' },
      cuoreArdente:   { nome: 'Burning Heart', testo: 'Each time an enemy reaches full heat, you get {energia} energy.' },
      granFinale:     { nome: 'Grand Finale', testo: '{lui} and {lei}\'s ultimate deals +{percentoBonus}% damage per level of favor, then favor goes back to 0.' },
      cattedrale:     { nome: 'Cathedral', testo: '{lui} and {lei}\'s ultimate breaks all the glass on whoever it hits, before the blow.' },
      allineamento: { nome: 'Alignment', testo: '{lui} and {lei}\'s first ultimate of every fight deals x{molt} damage.' },
      chiamata: { nome: 'Curtain Call', testo: 'After stopping a counterattack on the green, whoever was hit acts next.' },
      amnistia: { nome: 'Amnesty', testo: 'When you are acquitted, the bonus lasts for {colpi} attacks each.' },
    },
    desideri: { punti: 'Points', cura: 'Healing', energia: 'Energy', gia: 'One wish a round.', inutile: 'It would change nothing.', debito: 'Too many debts.' },
    prossime: { stato: 'In progress', testo: 'This zone is still being built. The door opens when it is ready.' },
    regioni: {                                // maiuscola e articolo: il nome apre sempre una frase o un titolo
      casa: { nome: 'Home', breve: 'Home', capo: 'The Lady of the House', vittoria: 'Somebody comes home',
              testo: 'Behind the door is your village: every window lit, nobody missing, nobody real. Only skill counts here. Levels, gear and skill tree are the same for everyone, as if you had bought everything up to the Well. Crits are not random: the chance adds up hit after hit, and at 100 it is a crit. There is no Auto. Every enemy shows two moves, left and right: at the start of each round you choose one side for all of them. The side you leave behind gets stronger each time, until you choose it. With the Postman and the Lady it does not wait: left behind too many times in a row it comes by itself, on everyone. Strong hits are stopped by hand with the bar, even without {assassino}; with him, hits on everyone too. Every floor has two doors: you see who is behind them and which buff they give, and the other stays closed. After floors 3, 5 and 8 the house asks you to forget something: a companion, your ultimates, your buffs or the rest. Whatever you forget will be waiting for you at the Lady\'s table.' },
      pozzo: { nome: 'The Well', breve: 'Well', capo: 'The Well Keeper', vittoria: 'The Well goes quiet',
               testo: 'The bottom of a wishing well. Every floor has two halves and you need two teams of six, as in the Winter Garden. Once a round you can drop a coin and make a wish: skill points, healing or energy. The debt goes to the other team, which will face stronger enemies in its next half, one step for each debt. Shields, immunities and husks in the first half and links in the second work as in the Garden: what a linked enemy loses makes the others stronger. Some enemies strike through a whole line, front to back, getting weaker each time, and a parry by {assassino} stops the blow right there. Others slow you down or scorch whoever attacks, and any healing takes it all away. The Well Keeper has four health bars, and the teams swap at each one. At the last there is nobody left to pay: a wish weighs on whoever makes it. She hits softer when you owe nothing, and drains your health every turn when you do. Her two guardians do the same, on a smaller scale.' },
      cripta:   { nome: 'The Crypt', breve: 'Crypt', capo: 'The Crypt King', testo: 'Bones, blades and a King who does not stay down. His own first, then him.', vittoria: 'The Crypt is cleared' },
      fucina:   { nome: 'The Forge', breve: 'Forge', capo: 'The Iron Colossus', vittoria: 'The Forge is cleared',
                  testo: 'Machines heat up every turn and hit harder and harder. Take them down fast, or cool them with {lei}\'s Frost Arrow. At full heat they also take more damage. Fire hurts them less. Don\'t let the Colossus heat up: every blow of his costs you more, and the cold cracks him.' },
      arena:    { nome: 'The Arena', breve: 'Arena', capo: 'The Champion', vittoria: 'The Arena is yours',
                  testo: 'The crowd sides with whoever puts on a show. Combos, kills and ultimates win its favor, using the same move twice in a row bores it. The Champion will single one of you out: let {pietra} step in. In front of her every repeated move bores the crowd, and a hostile crowd makes her blows heavier.' },
      castello: { nome: 'The Glass Castle', breve: 'Castle', capo: 'The Glass Queen', vittoria: 'The Glass Castle is open',
                  testo: 'Enemies wear glass: while any is left, normal hits do little. Only a critical hit breaks a piece, and goes straight through. Moves that cost points and ultimates send shards back at whoever strikes the glass: break it with basic attacks, and save the big hits for when they are exposed. With the Queen each mistake sends back more shards than the last.' },
      osservatorio: { nome: 'The Observatory', breve: 'Observatory', capo: 'The Astronomer', vittoria: 'Night falls on the Observatory',
                  testo: 'Enemies stand behind shields of light. A shield breaks only if a single move takes all of it: otherwise it comes back whole. If that move cost points, or was an ultimate, the light also burns the whole party. Prepare the blow with marks and blessings, then strike once. With the Astronomer each mistake burns more than the last.' },
      teatro:   { nome: 'The Theater', breve: 'Theater', capo: 'The Impresario', vittoria: 'The curtain falls on the Theater',
                  testo: 'Greasepaint sticks to the party in layers and takes health every turn: Heal and Cleansing crits wash it off. Whoever strikes a pose counterattacks the first move that hurts them: stop the bar on the green to defend. Many enemies have more than one health bar, and extra damage on a bar is lost. The Impresario can\'t be delayed, and any turn you move forward goes to him instead. He holds his pose until his next turn and answers every hard hit: basic attacks only, meanwhile.' },
      giardino: { nome: 'The Winter Garden', breve: 'Garden', capo: 'The Gardener', vittoria: 'The Winter Garden blooms',
                  testo: 'A greenhouse split in two: half burning summer, half frost. Every floor has two halves, and you need two teams of six: one goes into the first, the other into the second. Before every floor you see the enemies in both halves, with their health, defense and resistances, and you choose who goes where. Every enemy has a shield, as in the Observatory: a strong move that doesn\'t break it burns the whole team. In the first half each one is also immune to one kind of hit, which changes every round, and has a husk: it ignores most of the damage, but elemental reactions get through in full. In the second half they are linked: the health one loses makes the others stronger. A half with a lot of defense suits the guild, a half that resists many elements suits the story team. Each team has its own skill points and its own buffs. If one falls, the run is over. Guardians and bosses can take one of you: they fight on the other side until you beat them, and meanwhile roots drain the whole team. Free them right away: they come back hurt, but they come back. The Gardener is a single boss: summer for the first team, winter for the second.' },
      tribunale: { nome: 'The Courthouse', breve: 'Court', capo: 'The Judge', vittoria: 'The Courthouse adjourns',
                  testo: 'Every round a law forbids one kind of move, and you can already see the next one. Whoever breaks it loses a lot of health and energy and gets an offense, which makes some enemy blows worse. After a few clean rounds in a row you are acquitted: the next attack of each of you deals much more damage. If a character has no allowed move, their basic attack always is. The Advocate forbids what you use the most, and the Judge brings one more law each time a health bar runs out. While he wears his robe your blows do little: it falls when you are acquitted.' },
    },
    slot: { arma: 'Weapon', armatura: 'Armor' },
    effettiCritici: {
      ferita: { nome: 'Wound', testo: 'Critical hits make the enemy bleed: another {percentoParte}% of the damage at the start of its turn.' },
      eco: { nome: 'Echo', testo: 'Critical hits also deal {percentoParte}% of their damage to the weakest of the other enemies without a shield.' },
      struccante: { nome: 'Cleansing', testo: 'Critical hits wash off greasepaint, layers: {strati}, from whoever has the most, and heal them for {percentoCura}% of their health.' },
    },
    rami: { lui: '{lui}', lei: '{lei}', chierica: '{chierica}', pietra: '{pietra}', gladiatrice: '{gladiatrice}', fuochista: '{fuochista}', assassino: '{assassino}', prefica: '{prefica}', coppia: 'Combined', ultiCoppia: '{lui} and {lei}', ultiStoria: 'Companions', ultiGilda: 'Guild' },
    effettiGear: { attacco: '+{valore} attack', vita: '+{valore} health', moltAttacco: 'attack x{valore}', moltVita: 'health x{valore}',
                   curaLuce: '+{valore} healing with Light', curaPiu: '+{valore} healing with Heal', scudoMassimo: '+{valore} maximum shield', riflesso: '+{valore}% reflected by Sharp Edges', critico: '+{valore}% critical chance', moltConto: 'The Bill x{valore}', critDanno: '+{valore}% critical damage', eccesso: 'critical chance over 100% becomes critical damage', votiva: 'faster energy the more health the team is missing', colpiForti: '+{valore}% damage with ultimates and moves that cost points',
                   piuVelocita: '+{valore}% speed', piuCure: '+{valore}% healing', ricarica: '+{valore}% energy gained', piuPropri: '+{valore}% damage with moves on their own turn', piuFuori: '+{valore}% damage out of turn', piuBraci: '+{valore}% ember damage',
                   piuReazioni: '+{valore}% damage with the reactions they trigger', piuScudi: '+{valore}% to shields given', piuSpore: '+{valore}% spore damage',
                   energiaBase: '+{valore} energy on every basic attack', intesaIniziale: '+{valore} Sync at the start of every fight', nessuno: 'no bonus' },
    // Gear per le ulti. con: la ulti e che cosa cambia. Il resto sono i suoi numeri, uno per ogni voce di "piu" nei dati
    gearUlti: { suMarchiati: '+{valore}% on marked enemies', ferito: '+{valore}% for lost health', con: 'with {ulti}: {effetti}', per: 'For {ulti}', inDue: 'paired ultimates: gets {valore}% of the energy back',
                perInDue: 'For paired ultimates', nonPortata: 'Off: {chi} is carrying {ulti}.', nonPortataInsieme: 'Off: {lui} and {lei} are carrying {ulti}.',
                perso: 'lost with {ulti}: {effetti}', persoInDue: 'lost: {valore}% energy back in pairs', persoCorto: 'the {ulti} bonus is lost',
                molt: '+{valore}% damage', risposta: '+{valore}% counter damage', perPunto: '+{valore}% damage per skill point', perBrace: '+{valore}% damage per ember', raccoglie: '+{valore}% damage per spore',
                rogo: { molt: '+{valore}% burn damage', turni: '+{valore} turn of burning' }, esegue: { sotto: 'execution threshold +{valore}%' }, sangue: { parte: '+{valore}% true damage', turni: '+{valore} turn' },
                colpi: '+{valore} hits', difesa: '+{valore} attack covered', somma: '+{valore}% of the other\'s stats', attira: '+{valore} hits drawn', scudoParte: 'shield worth {valore}% more of maximum health', scuda: 'shield worth {valore}% more of her maximum health',
                curaParte: '+{valore}% health restored', rialza: 'the fallen get up with {valore}% more health', risana: '+{valore}% health restored', punti: '+{valore} skill point', granitoTutti: '+{valore} hit of Granite each', stordisce: '+{valore}% of a turn lost by enemies',
                raffica: '+{valore} follow-up', vigila: '+{valore} attack answered', braci: '+{valore} ember', cova: '+{valore} turn', corrode: '+{valore} turn of Corrosion', rigenera: '+{valore} turns of Sprouts', tuoni: '+{valore} thunderclaps', spore: '+{valore} spore', impeto: '+{valore} actions of charge boost' },
    gear: {
      lamaCrocevia: 'Crossroads Blade', lamaAzzardo: 'Gambler\'s Blade', lamaPostoVuoto: 'Blade of the Empty Place', lamaCicatrice: 'Scar Blade', corazzaSuperstite: 'Survivor\'s Plate', arcoVedovo: 'Widowed Bow', arcoFilaIndiana: 'Single File Bow', mantelloApnea: 'Breathless Cloak', corazzaSpalle: 'Twin-back Plate', corazzaGiuramento: 'Oath Plate', arcoGrandine: 'Hailstorm Bow', arcoRipetizione: 'Repeating Bow', mantelloScatto: 'Dash Cloak', mantelloParola: 'Cloak of the Kept Word', bastoneAurora: 'Daybreak Staff', bastoneLitania: 'Litany Staff', vesteVespri: 'Vesper Vestment', mantoComunione: 'Communion Mantle', pugniValanga: 'Avalanche Fists', pugniFaglia: 'Fault Fists', lastraViva: 'Living Slab', corazzaIncastro: 'Interlocking Plate', gemelleIncalzanti: 'Relentless Twins', gemelleCondanna: 'Twins of Doom', cuoioSentinella: 'Sentinel Leathers', cuoioAlleanza: 'Alliance Leathers', palaIncendio: 'Wildfire Shovel', palaPira: 'Pyre Shovel', grembiuleCenere: 'Ash Apron', grembiuleSodale: 'Partner\'s Apron', mantoStrozzino: 'Loan Shark\'s Cloak', stilettiBuio: 'Dark Stilettos', stilettiLesti: 'Quickhand Stilettos', mantoComplice: 'Accomplice\'s Cloak',
      campanella: 'Hand Bell', veloLutto: 'Mourning Veil', campanaSommersa: 'Drowned Bell', turiboloNero: 'Black Thurible', campanaRitorno: 'Homecoming Bell', campanaSangue: 'Blood Bell', veloNovena: 'Novena Veil', veloVedova: 'Widow\'s Veil',
      spadone: 'Greatsword', arcoCorto: 'Short Bow', mazzaPenitente: 'Penitent\'s Mace', ricci: 'Iron Burrs', contropunte: 'Counterpoints', attizzatoio: 'Red-hot Poker', lamaUsuraio: 'Usurer\'s Blades', lamaPozzo: 'Well Blade', arcoCarrucola: 'Pulley Bow', mantoAcqua: 'Water Mantle', corazzaVera: 'Wellstone Plate', gemelleMoneta: 'Coin Twins', palaMota: 'Mud Shovel', ultimoSoldo: 'Last Penny', lamaBrina: 'Frost Blade', arcoRovo: 'Bramble Bow', mantoPetali: 'Petal Mantle', corazzaCorteccia: 'Bark Plate', cesoieGemelle: 'Twin Shears', palaTorba: 'Peat Shovel', spinaGelo: 'Ice Thorn', lamaVerdetto: 'Verdict Blade', arcoEditto: 'Edict Bow', togaBianca: 'White Robe', corazzaColonna: 'Column Plate', spadeEditto: 'Edict Swords', palaCeralacca: 'Sealing Wax Shovel', pennaVerdetto: 'Verdict Quill', lamaSipario: 'Curtain Blade', arcoRibalta: 'Limelight Bow', abitoScena: 'Stage Gown', mascheraGesso: 'Plaster Mask', doppioFioretto: 'Prop Foils', lanternaMagica: 'Magic Lantern', ultimaBattuta: 'Last Line', stiletti: 'Stilettos', mantoNotte: 'Night Cloak', spada: 'Sword', corazza: 'Breastplate', arco: 'Bow', mantello: 'Cloak', bastone: 'Staff', veste: 'Vestment', pugni: 'Iron Fists', lastra: 'Slab', cannone: 'Glass Cannon', zannaRe: 'King\'s Fang', veloRe: 'King\'s Veil', arcoOttone: 'Brass Bow', piastra: 'Colossus Plate', vesteBrace: 'Ember Vestment', lamaCampionessa: 'Champion\'s Blade', mantoApplausi: 'Cloak of Applause', scettroTrionfo: 'Scepter of Triumph', cuoreMarmo: 'Marble Heart', lamaVetro: 'Glass Blade', arcoCristallo: 'Crystal Bow', vesteRosone: 'Rose Window Vestment', pugniSpecchio: 'Mirror Fists', gemelle: 'Twin Swords', cuoio: 'Arena Leathers', gemelleSchegge: 'Twin Shards', pala: 'Coal Shovel', grembiule: 'Leather Apron', palaCristallo: 'Crystal Shovel', lamaMeridiana: 'Sundial Blade', arcoMeteora: 'Meteor Bow', mantoStellato: 'Starry Mantle', quadrante: 'Clock Face', lancette: 'Clock Hands', palaCometa: 'Comet Shovel', mezzanotte: 'Midnight' },
    // Quelli piccoli dello skill tree: chi è il personaggio del ramo
    nodiPiccoli: { attacco: { nome: 'ATK', testo: '+{percento}% attack for {chi}.' }, vita: { nome: 'HP', testo: '+{percento}% health for {chi}.' }, critico: { nome: 'Crit Rate', testo: '+{percento}% critical chance for {chi}.' },
              dannoCritico: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {chi}.' }, cure: { nome: 'Healing', testo: '+{percento}% to {chi}\'s healing.' },
              coppia: '{lui} and {lei}' },
    nodi: {
      acciaioFitto:     { nome: 'Thicker Steel', testo: 'Steel Storm deals {dopo}% of their combined attack instead of {prima}%.' },
      acciaioPesante:   { nome: 'Heavier Steel', testo: 'Steel Storm deals {dopo}% of their combined attack.' },
      spalleStrette:    { nome: 'Closer Still', testo: 'With Back to Back the two strike back for {dopo}% of their attack instead of {prima}%.' },
      spalleSalde:      { nome: 'Firm Footing', testo: 'Back to Back also gives everyone a shield worth {dopo}% of their maximum health.' },
      scattoPronto:     { nome: 'Quick Start', testo: 'Now or Never also gives {lui} and {lei} a shield worth {dopo}% of their maximum health.' },
      scattoCoperto:    { nome: 'Covered Start', testo: 'The shield from Now or Never is worth {dopo}% of their maximum health.' },
      bottaInPiu:       { nome: 'One More for You', testo: 'Tit for Tat strikes {dopo} times instead of {prima}.' },
      bottaCheSegna:    { nome: 'It Leaves a Mark', testo: 'Tit for Tat marks the enemies it hits.' },
      puntataAlta:      { nome: 'High Stakes', testo: 'The first part of All In deals {dopo}% of their combined attack instead of {prima}%.' },
      rilancio:         { nome: 'Raise', testo: 'Every skill point spent on All In adds {dopo}% instead of {prima}%.' },
      mignoloStretto:   { nome: 'Pinky Swear', testo: 'With Childhood Promise, whoever leads draws {dopo} hits instead of {prima}.' },
      parolaData:       { nome: 'Word Given', testo: 'With Childhood Promise, whoever leads takes {dopo}% of the other\'s stats instead of {prima}%.' },
      navataLarga:      { nome: 'Wide Nave', testo: 'Sanctuary heals {dopo}% of health instead of {prima}%.' },
      voltaAlta:        { nome: 'High Vault', testo: 'With Sanctuary the fallen get up with {dopo}% of their health instead of {prima}%.' },
      incensoCaldo:     { nome: 'Warm Incense', testo: 'Sacred Fire heals everyone for {dopo}% of their health instead of {prima}%.' },
      rogoSacro:        { nome: 'Holy Pyre', testo: 'With Sacred Fire each of the two deals {dopo}% of their attack instead of {prima}%.' },
      gusciPesanti:     { nome: 'Heavy Shells', testo: 'With Testudo each of the two deals {dopo}% of their attack instead of {prima}%.' },
      ombraDelGuscio:   { nome: 'In the Shell\'s Shade', testo: 'Testudo also heals everyone for {dopo}% of their health.' },
      fumoDenso:        { nome: 'Thick Smoke', testo: 'Smoke and Ash takes {dopo}% of a turn from the enemies instead of {prima}%.' },
      cenereUtile:      { nome: 'Useful Ash', testo: 'Smoke and Ash gives {dopo} skill points instead of {prima}.' },
      passoDoppio:      { nome: 'Double Step', testo: 'Blade Dance strikes {dopo} times instead of {prima}.' },
      ultimoGiro:       { nome: 'Last Turn on the Floor', testo: 'Blade Dance strikes {dopo} times.' },
      fioriRecisi:      { nome: 'Cut Flowers', testo: 'With Last Goodbye each of the two deals {dopo}% of their attack instead of {prima}%.' },
      ereditaPiccola:   { nome: 'Small Inheritance', testo: 'Last Goodbye heals everyone for {dopo}% of their health instead of {prima}%.' },
      affondoLetale:   { nome: 'Clean Kill', testo: 'If Lunge kills, it gives back skill points: {punti}.' },
      guardiaDoppia:   { nome: 'Double Guard', testo: 'Guard stops {colpi} hits before it needs to recharge.' },
      spazzataDoppia:  { nome: 'Off Balance', testo: 'Sweep staggers for {colpi} hits.' },
      marchioDoppio:   { nome: 'Deep Mark', testo: 'Mark can be used {usi} times.' },
      frecciaPunto:    { nome: 'Opening', testo: 'Hitting a staggered enemy with Arrow gives extra skill points: {punti}.' },
      coperturaDoppia: { nome: 'Double Cover', testo: 'Cover answers {colpi} times before it needs to recharge.' },
      curaPunto:         { nome: 'First Aid', testo: 'Heal on an ally below {percentoSoglia}% health gives back skill points: {punti}.' },
      luceDoppia:        { nome: 'Wide Light', testo: 'Light heals the {alleati} most wounded allies.' },
      benedizioneDoppia: { nome: 'Lasting Blessing', testo: 'Blessing lasts for {colpi} moves.' },
      primaTu:           { nome: 'After You', testo: 'Whoever {chierica} blesses acts right after her, even if already blessed. Blessing now costs {costoPunti} skill points.' },
      pugnoPesante:       { nome: 'Heavy Fist', testo: 'Fist also delays the enemy\'s turn a little.' },
      granitoTriplo:      { nome: 'Bedrock', testo: 'Granite lasts for {colpi} hits.' },
      provocazioneSolida: { nome: 'Unmoved', testo: 'Taunt also adds Granite for {colpi} hit.' },
      unoDueSbilancia:    { nome: 'Open Guard', testo: 'The second hit of One-Two also staggers the enemy.' },
      terzaRisposta:      { nome: 'Never Off Duty', testo: 'Out of Turn answers {colpi} times before it needs to recharge.' },
      spallaDura:         { nome: 'Wall and Blades', testo: 'With Ambush, hits on {pietra} deal −{percentoSmorza}% damage instead of −{percentoAgguato}%.' },
      palataMarchio:      { nome: 'Right on the Mark', testo: 'Shovelful lights more embers on marked enemies: +{piu}.' },
      lettoBraci:         { nome: 'Bed of Coals', testo: 'Each enemy can carry more embers: +{massimo}.' },
      spargiTante:        { nome: 'Heavy Load', testo: 'Scatter lights more embers: +{piu}.' },
      manoFerma:          { nome: 'Steady Hand', testo: 'The perfect parry zone is wider.' },
      filoLungo:          { nome: 'Whetstone', testo: '{assassino} can have more Edge: +{massimo}.' },
      interessi:          { nome: 'Interest', testo: 'The Bill returns +{percento}% damage for the same health lost.' },
      intesaEnergia:   { nome: 'On a Roll', testo: 'Combos made at full Sync give {energia} extra energy.' },
      ultiIntesa:      { nome: 'As One', testo: 'At full Sync, {lui} and {lei}\'s ultimate deals +{percento}% damage.' },
      attaccoLui:      { nome: 'ATK', testo: '+{percento}% attack for {lui}.' },
      spazzataFolla:   { nome: 'Crowd Breaker', testo: 'Sweep deals +{percento}% damage for every enemy beyond the first.' },
      attaccoLei:      { nome: 'ATK', testo: '+{percento}% attack for {lei}.' },
      marchioEredita:  { nome: 'Passed On', testo: 'When a marked enemy falls, the mark moves to the healthiest one left.' },
      uccisioneIntesa: { nome: 'One Less', testo: 'Every enemy {lui} or {lei} takes down gives +{livelli} Sync.' },
      criticoLui:      { nome: 'Crit Rate', testo: '+{percento}% critical chance for {lui}.' },
      sangueCaldo:     { nome: 'Hot Blood', testo: '{lui} deals +{percento}% damage every round, up to +{massimo}%.' },
      criticoLei:      { nome: 'Crit Rate', testo: '+{percento}% critical chance for {lei}.' },
      geloProfondo:    { nome: 'Deep Frost', testo: 'Frost Arrow delays the enemy more and cools it by {raffredda} more.' },
      vitaChierica:    { nome: 'HP', testo: '+{percento}% health for {chierica}.' },
      scudoIniziale:   { nome: 'Fireproof', testo: 'The whole party starts every fight with a shield worth {percento}% of the Grace maximum.' },
      ultiFuoco:       { nome: 'Wildfire', testo: 'If {lui} and {lei}\'s ultimate hits, it sets every enemy on fire.' },
      vitaLui:         { nome: 'HP', testo: '+{percento}% health for {lui}.' },
      varietaLui:      { nome: 'Showman', testo: 'If {lui} doesn\'t repeat his last move, it deals +{percento}% damage.' },
      dannoCriticoLei: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {lei}.' },
      varietaLei:      { nome: 'Trick Shots', testo: 'If {lei} doesn\'t repeat her last move, it gives +{energia} energy.' },
      cureChierica:    { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      varietaChierica: { nome: 'Full Repertoire', testo: 'If {chierica} doesn\'t repeat her last move, the most wounded ally is healed as much as Light does.' },
      vitaPietra:      { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      varietaPietra:   { nome: 'Warming Up', testo: 'If {pietra} doesn\'t repeat his last move, he gains Granite for {colpi} hit.' },
      attaccoGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      varietaGladiatrice: { nome: 'Improvised', testo: 'If {gladiatrice} doesn\'t repeat her last move, she gains Ambush for {colpi} strike.' },
      attaccoFuochista:   { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      varietaFuochista:   { nome: 'Never the Same Fire', testo: 'If {fuochista} doesn\'t repeat his last move, the enemy with the most embers gets another: +{piu}.' },
      attaccoAssassino:   { nome: 'ATK', testo: '+{percento}% attack for {assassino}.' },
      mora:               { nome: 'Late Fee', testo: 'The Bill returns another +{percento}% damage for the same health lost.' },
      intesaBis:       { nome: 'Encore', testo: 'When their ultimate uses up Sync, {lui} and {lei} keep up to {livelli}.' },
      dannoCriticoLui:  { nome: 'Crit DMG', testo: '+{percento}% critical damage for {lui}.' },
      criticoSbilancia: { nome: 'Glass Jaw', testo: '{lui}\'s first crit on each enemy staggers it.' },
      vitaLei:          { nome: 'HP', testo: '+{percento}% health for {lei}.' },
      criticoMarchia:   { nome: 'Hairline Crack', testo: '{lei}\'s first crit on each enemy marks it, if it is not marked yet.' },
      criticoChierica:  { nome: 'Crit Rate', testo: '+{percento}% critical chance for {chierica}.' },
      benedettoCritico: { nome: 'Clear Sight', testo: 'Blessed allies have +{percentoProbabilita}% crit chance.' },
      attaccoPietra:    { nome: 'ATK', testo: '+{percento}% attack for {pietra}.' },
      granitoRompe:     { nome: 'Return to Sender', testo: 'The hits {pietra} sends back with Granite deal +{percento}% damage and break 1 glass.' },
      vitaGladiatrice:  { nome: 'HP', testo: '+{percento}% health for {gladiatrice}.' },
      ribalta:          { nome: 'Curtain Call', testo: 'Each of {gladiatrice}\'s critical hits out of turn gives her {energia} energy.' },
      vitaFuochista:    { nome: 'HP', testo: '+{percento}% health for {fuochista}.' },
      crepaCalda:       { nome: 'Through the Cracks', testo: 'When an enemy\'s last glass breaks, embers get in: +{piu}.' },
      vitaAssassino:    { nome: 'HP', testo: '+{percento}% health for {assassino}.' },
      contoAperto:      { nome: 'Open Tab', testo: 'The Bill has no maximum anymore.' },
      ultiCritica:      { nome: 'Shatterpoint', testo: '{lui} and {lei}\'s ultimate has +{percentoCerto}% critical hit chance and leaves enemies exposed until their turn. After Now or Never, their next attacks do.' },
      forzaLui: { nome: 'ATK', testo: '+{percento}% attack for {lui}.' },
      affondoPieno: { nome: 'First Blow', testo: 'Lunge deals +{percento}% damage to enemies at full health.' },
      mirinoLei: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {lei}.' },
      marchioPieno: { nome: 'Fresh Target', testo: 'Mark on an enemy at full health gives {energia} energy.' },
      maniChierica: { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      benedizionePiena: { nome: 'Brighter Blessing', testo: 'Blessed moves deal another +{percento}% damage.' },
      stazzaPietra: { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      granitoSubito: { nome: 'Set in Stone', testo: '{pietra} starts every fight with Granite ready for {colpi} hit.' },
      forzaGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      insiemeForte: { nome: 'In Unison', testo: 'In One-Two, whoever strikes with {gladiatrice} deals +{percento}% damage.' },
      forzaFuochista: { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      fiammataForte: { nome: 'Open Flue', testo: 'Backdraft deals +{percento}% damage.' },
      forzaAssassino: { nome: 'ATK', testo: '+{percento}% attack for {assassino}.' },
      rimandaPiu: { nome: 'Recoil', testo: 'A perfect parry sends back +{percento}% damage.' },
      ultiForte: { nome: 'Big Bang', testo: 'After {lui} and {lei}\'s ultimate, whichever it is, an explosion hits every enemy for {percentoMolt}% of their combined attack.' },
      tecnicaLui: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {lui}.' },
      spallaTonda: { nome: 'Roll With It', testo: 'Counterattacks deal x{molt} damage to {lui}.' },
      potenzaLei: { nome: 'ATK', testo: '+{percento}% attack for {lei}.' },
      tiroFurtivo: { nome: 'From the Balcony', testo: 'Frost Arrow never triggers a counterattack.' },
      medicinaChierica: { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      curaPulita: { nome: 'Clean Towel', testo: 'Heal removes more greasepaint: +{strati}.' },
      moleVecchia: { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      granitoScena: { nome: 'Still Standing', testo: 'Counterattacks do not use up {pietra}\'s Granite.' },
      slancioGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      cambioCostume: { nome: 'Quick Change', testo: 'When an enemy starts its next health bar, {gladiatrice} gains Ambush for {colpi} strike.' },
      manticeFuochista: { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      braceCova: { nome: 'Smoldering', testo: 'When an enemy starts its next health bar, it keeps up to {braci} embers.' },
      passoAssassino: { nome: 'ATK', testo: '+{percento}% attack for {assassino}.' },
      bordiLarghi: { nome: 'Margin for Error', testo: 'The strips beside the green are wider on every bar.' },
      ultimoAtto: { nome: 'Last Act', testo: '{lui} and {lei}\'s ultimate deals +{percento}% damage to enemies on the last of their health bars.' },
      polsoLui: { nome: 'ATK', testo: '+{percento}% attack for {lui}.' },
      colpevole: { nome: 'Guilty', testo: '{lui} deals +{percento}% damage for each of his offenses.' },
      puntaLei: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {lei}.' },
      cavillo: { nome: 'Loophole', testo: 'Punctuality never forbids Frost Arrow.' },
      fasceChierica: { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      necessita: { nome: 'Necessity', testo: 'No law forbids Heal on someone below {percentoSoglia}% health.' },
      basePietra: { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      spalleLarghe: { nome: 'Broad Shoulders', testo: '{pietra} loses {percento}% of the health the others would lose for breaking a law.' },
      guardiaGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      difesaUfficio: { nome: 'Public Defender', testo: 'Each time {gladiatrice} strikes out of turn, whoever has the most offenses loses {reati}.' },
      tiraggioFuochista: { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      attiBruciati: { nome: 'Burnt Records', testo: 'Austerity never forbids Scatter.' },
      lamaAssassino: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {assassino}.' },
      alibi: { nome: 'Alibi', testo: 'Omertà never forbids Parry.' },
      assoluzionePiena: { nome: 'Not Guilty', testo: 'The bonus for being acquitted grows by {percento}%.' },
      radiceLui: { nome: 'HP', testo: '+{percento}% health for {lui}.' },
      mietitura: { nome: 'Harvest', testo: '{lui} deals +{percento}% damage in the first half of a floor with two teams.' },
      gemmaLei: { nome: 'ATK', testo: '+{percento}% attack for {lei}.' },
      miraBrina: { nome: 'Frosted Aim', testo: '{lei} deals +{percento}% damage in the second half of a floor with two teams.' },
      linfaChierica: { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      tisana: { nome: 'Herbal Tea', testo: 'When {chierica} goes in for the second half, she starts with {energia} more energy.' },
      ceppoPietra: { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      scorza: { nome: 'Thick Bark', testo: '{pietra} takes {percento}% less damage in the first half of a floor with two teams.' },
      vignaGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      sangueEstivo: { nome: 'Summer Blood', testo: '{gladiatrice} deals +{percento}% damage in the first half of a floor with two teams.' },
      serraFuochista: { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      concime: { nome: 'Warm Compost', testo: '{fuochista} deals +{percento}% damage in the second half of a floor with two teams.' },
      spinaAssassino: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {assassino}.' },
      passiNeve: { nome: 'Steps in the Snow', testo: '{assassino} deals +{percento}% damage in the second half of a floor with two teams.' },
      staffetta: { nome: 'Relay', testo: 'When {lui} and {lei} go in for the second half, they start with {energia} more energy.' },
      fondoLui: { nome: 'HP', testo: '+{percento}% health for {lui}.' },
      fondoLei: { nome: 'ATK', testo: '+{percento}% attack for {lei}.' },
      fondoChierica: { nome: 'Healing', testo: '+{percento}% to {chierica}\'s healing.' },
      fondoPietra: { nome: 'HP', testo: '+{percento}% health for {pietra}.' },
      fondoGladiatrice: { nome: 'ATK', testo: '+{percento}% attack for {gladiatrice}.' },
      fondoFuochista: { nome: 'ATK', testo: '+{percento}% attack for {fuochista}.' },
      fondoAssassino: { nome: 'Crit DMG', testo: '+{percento}% critical damage for {assassino}.' },
      testaDura: { nome: 'Hard Head', testo: '{lui} deals +{percento}% damage for every debt your team is paying.' },
      manoLeggera: { nome: 'Light Fingers', testo: '{lei} deals +{percento}% damage for every debt your team is paying.' },
      acquaSanta: { nome: 'Holy Water', testo: '{chierica} gains {energiaLancio} energy every time your team makes a wish.' },
      argine: { nome: 'Levee', testo: '{pietra} takes {percento}% less damage for every debt your team is paying.' },
      contoSospeso: { nome: 'Open Tab', testo: '{gladiatrice} deals +{percento}% damage for every debt your team is paying.' },
      acquaBollente: { nome: 'Boiling Water', testo: '{fuochista} gains {energiaLancio} energy every time your team makes a wish.' },
      debitoSangue: { nome: 'Blood Debt', testo: '{assassino} deals +{percento}% damage for every debt your team is paying.' },
      rintoccoLungo: { nome: 'Long Toll', testo: 'Toll delays its target more.' },
      vegliaPunto: { nome: 'Wide Awake', testo: 'If anyone is under {percentoSoglia}% health, Dark Vigil gives back skill points: {punti}.' },
      fossaProfonda: { nome: 'Six Feet Under', testo: '{prefica}\'s curses last longer: +{turni} turn.' },
      neroDoppio: { nome: 'Long Mourning', testo: '{prefica}\'s blessing lasts for {colpi} attacks.' },
      varietaPrefica: { nome: 'New Verse', testo: 'If {prefica} doesn\'t repeat her last move, the most wounded ally is healed as much as Toll does.' },
      neroVivo: { nome: 'Bright Black', testo: 'Allies blessed by {prefica} have +{percentoProbabilita}% crit chance.' },
      neroPieno: { nome: 'Pitch Black', testo: 'Attacks blessed by {prefica} deal another +{percento}% damage.' },
      velettaPulita: { nome: 'Clean Veil', testo: 'Dark Vigil removes more greasepaint: +{strati}.' },
      permessoLutto: { nome: 'Funeral Leave', testo: 'Dark Vigil is allowed even when helping allies is against the law.' },
      crisantemi: { nome: 'Chrysanthemums', testo: 'When {prefica} goes in for the second half, she starts with {energia} more energy.' },
      acquaMorta: { nome: 'Dead Water', testo: '{prefica} gains {energiaLancio} energy every time your team makes a wish.' },
      spiccioli: { nome: 'Small Change', testo: 'Every debt your team pays strengthens enemies {percento} percentage points less.' },
    },
    scene: {
      titolo: 'Someone is waiting at the gate', avanti: 'Continue', 
      nota: { chierica: '{chierica} the Priestess joins the party. Gear and skills are in the village.', pietra: '{pietra} the Stone Guardian joins the party. Gear and skills are in the village.',
              gladiatrice: '{gladiatrice} the Gladiatrix joins you. Up to {posti} companions can enter the tower with you: pick them before the run. She looks out for {pietra}, or for {lui} if {pietra} stays home.',
              fuochista: '{fuochista} the Stoker joins you. Up to {posti} companions can enter the tower with you: pick them before the run. His embers hurt enemies every turn, and the ones who carry them hit less hard.',
              assassino: '{assassino} the Assassin joins you. Up to {posti} companions can enter the tower with you: pick them before the run. He takes hits meant for others and parries them: stop the bar on the green.',
              prefica: '{prefica} the Mourner joins you. She heals in place of {chierica}: never both in the same team, or nobody gains skill points and morale hits the ground. Her ultimate raises the fallen, as many times as you like. They don\'t come back the same.' },
      chierica: [
        'You came out of the Crypt. Nobody comes out of the Crypt.',
        'We took the stairs. Very underrated.',
        'And you bled on every single one of them.',
        'That was mostly him.',
        'Next time I\'m coming with you. I\'m tired of waiting down here with clean bandages.',
        'Can you fight?',
        'Not really. But I can make sure you still can.',
      ],
      pietra: [
        'Good morning. I am the statue by the stairs.',
        'I hung my cloak on you. Twice.',
        'I know. It was a nice cloak.',
        'And you never said anything?',
        'Nobody ever asked. People walk past me, and then they don\'t come back.',
        'These two always come back. Usually in pieces.',
        'Then I will stand in front. I am good at standing.',
      ],
      gladiatrice: [
        'Nine years on the bench. First reserve of the Arena.',
        'Nine years? And they never called you?',
        'Never. So I stopped waiting for my turn.',
        'You can\'t just hit people when it isn\'t your turn.',
        'Can\'t I? You, the big one. When somebody hits you, I hit them.',
        'Somebody always hits me.',
        'Then I\'m going to be very busy.',
      ],
      fuochista: [
        'So the big one is out. Eleven years I kept him lit.',
        'You fed the thing that tried to flatten us?',
        'Nobody told me what it was. I asked. They said: "Shovel."',
        'And now that it\'s out?',
        'Now I\'ve got a shovel, and nothing to keep warm.',
        'I do not burn.',
        'You I like. Everyone else, stand back a little.',
      ],
      assassino: [
        'Three years behind that curtain, waiting for it to get dark.',
        'It never gets dark up here. It\'s always sunset.',
        'I noticed. Around the second year.',
        'And what were you going to do, once it was dark?',
        'Get rid of her. You did it with the lights on. Very rude.',
        'I\'m {lui}. What do we call you?',
        '{assassino}. Like the sun. Don\'t.',
      ],
      prefica: [
        'Seventeen graves got up and walked tonight. Not one of them had been cried for properly.',
        'You cry for people? As a job?',
        'For the dead. It\'s steady work, around here.',
        'We could use someone who gets people back on their feet.',
        'I can do that. They come back a little smaller and a little colder. Nobody has ever complained. Not out loud.',
        'That\'s the wrong path. I won\'t stand next to it.',
        'Wrong, but it gets there first. And if you pray while I cry, people forget why they were fighting.',
      ],
      fine: { chierica: 'Welcome {chierica}', pietra: 'Welcome {pietra}', gladiatrice: 'Welcome {gladiatrice}', fuochista: 'Welcome {fuochista}', assassino: 'Welcome {assassino}', prefica: 'Welcome {prefica}' },
    },
    // I tratti nascosti: i numeri arrivano da valoriTratto
    tratti: {
      pattoSangue: { nome: 'Blood Pact', testo: 'With After You, each Blessing also costs {chierica} {vita}% of her maximum health and curses an enemy for {turni} turns: -{difesa}% defense, and with none left they take that much more damage. It picks a marked enemy first, then whoever has the most health.' },
      malocchio: { nome: 'Evil Eye', testo: 'Cursed enemies deal -{danno}% damage. When {chierica} heals or blesses an ally, there is a {probabilita}% chance the whole party gets it too.' },
      albaNera: { nome: 'Black Dawn', testo: 'Daybreak also curses every enemy.' },
      seteBattaglia: { nome: 'Thirst for Battle', testo: 'When Lunge hits a marked enemy, {lui} recovers {cura}% of his maximum health.' },
      spalleMuro: { nome: 'Back to the Wall', testo: 'With less than {soglia}% health, {lui} deals +{danno}% damage.' },
      puntoVivo: { nome: 'Sore Spot', testo: 'When Lunge hits a marked enemy, it gives back {punti} skill point.' },
      occhioFalco: { nome: 'Hawk Eye', testo: 'The whole party has +{probabilita}% critical hit chance against marked enemies.' },
      copreDuro: { nome: 'Heavy Cover', testo: 'Cover deals +{molt}% damage.' },
      geloVivo: { nome: 'Bitter Cold', testo: 'Frost Arrow deals +{molt}% damage to marked enemies.' },
      cuoreTenero: { nome: 'Soft Heart', testo: 'Taunt also heals the whole party for {cura}% of their maximum health.' },
      eco: { nome: 'Stone Echo', testo: 'The damage {pietra} sends back to attackers is +{molt}%.' },
      primoPasso: { nome: 'First Step', testo: '{pietra} starts every fight already taunting, with Granite ready for {granito} hit.' },
      passoSvelto: { nome: 'Quick Feet', testo: 'Each strike out of turn brings {gladiatrice}\'s next turn {anticipa}% closer.' },
      lamaAssetata: { nome: 'Thirsty Blade', testo: 'With each strike out of turn, {gladiatrice} recovers {cura}% of her maximum health.' },
      nessunoSolo: { nome: 'No One Stands Alone', testo: 'Out of Turn answers whoever gets hit, not just the usual ally.' },
      caldoBuono: { nome: 'Good Warmth', testo: 'When embers burn at the start of an enemy\'s turn, the most wounded ally recovers {cura}% of their maximum health.' },
      braceViva: { nome: 'Never Quite Out', testo: 'The last {restano} embers on an enemy don\'t go out on their own.' },
      mantice: { nome: 'Deep Breath', testo: 'With Backdraft, embers burn for +{molt}% damage.' },
      manoTesa: { nome: 'Outstretched Hand', testo: 'With a successful parry, whoever {assassino} was protecting recovers {cura}% of their maximum health.' },
      filoTeso: { nome: 'Taut Edge', testo: 'After Execution, {assassino} keeps {filo} Edge. Each perfect parry gives back {punti} skill point.' },
      parolaData: { nome: 'A Promise Kept', testo: 'A missed parry deals only {resta}% of its damage, to {assassino} and to whoever he was protecting.' },
      pelleFredda: { nome: 'Cold Skin', testo: 'The undead take {percentoSubiti}% less damage from enemy attacks.' },
      cattivaCompagnia: { nome: 'Bad Company', testo: 'Everyone deals +{danno}% damage for each undead standing.' },
      ultimoGrido: { nome: 'Last Scream', testo: 'When an undead falls, all enemies are cursed for {turni} turns and act later.' },
    },
    strega: {
      nome: 'The Witch\'s House',
      testo: 'Everyone hides {numero} traits. Waking one costs tears, and it stays with that character.',
      e: ' and ',
      lacrime: 'Tears for {chi}: {numero}. Only one shade in the graveyard leaves them: {capo}.',
      per: 'Tears for {chi}', nessuna: 'Leaves no tears', riepilogo: 'Shades in the graveyard leave the tears, each for its own characters:',
      ombra: 'Each win: {lacrime} tear for the witch, to wake the traits of {chi}.',
      uscita: 'It leaves {lacrime} tear too: the witch can use it for {chi}.',
      dono: 'The witch gives you {numero} tears, enough to wake one trait each ({chi}).',
      manca: 'Costs {costo} tears, you have {numero}',
      nascosto: '???',
      nascostoTesto: 'Wake the previous one to find out.',
      sveglia: 'Wake for {costo} tears',
      sveglio: 'Awake',
      nodo: 'Needs {nodo} in the skill tree',
      rimborsa: 'Put them all back to sleep (+{lacrime} tears)',
      rimborsaTesto: 'You get all the tears back, for free, whenever you want.',
      aperta: 'A light has come on in the graveyard: the witch who lives there can wake the hidden traits of your characters.',
      // Le stesse voci di "cimitero" che servono durante lo scontro, più quelle della pagina
      prova: {
        nome: 'The Witch\'s Trial', breve: 'Trial {livello}', testo: 'Before waking anyone\'s {quale} trait, the witch wants to see you beat two shades at once.', prima: 'First, trial {livello}', prossima: 'Trial {livello}', zona: 'Trial {livello}: opens after zone {zona}', livello: 'Difficulty {livello} of {totale}', quali: { 1: 'first', 2: 'second', 3: 'third' }, capi: '{primo} and {secondo}',
        ombra: 'Together: {capo}', regola: 'Same moves as in the tower, but both are measured on your party: gear, levels, skill tree, traits. Once is enough.', senzaBuff: 'No buffs. If you fall, you lose nothing.', inPalio: 'Traits', sfida: 'Face the trial',
        uscita: 'The witch nods', uscitaTesto: 'You passed the trial. From now on she can wake everyone\'s {quale} trait.', sconfitta: 'The cat closes its eyes', sconfittaTesto: 'You lose nothing. The witch will let you try again whenever you want.', ritorna: 'Back to the witch',
        riprendiTesto: 'You are in the middle of the witch\'s trial, against {capo}. What you buy now counts from the next fight.', abbandonaTesto: 'You leave the witch\'s trial. You lose nothing, and you can try again whenever you want.', inCorso: 'In the witch\'s trial.',
      },
    },
    cimitero: {
      nome: 'The Graveyard', breve: 'Graveyard', forza: 'Strength', testo: 'One grave for every guardian and boss. Beat them in the tower and theirs opens: their shade is waiting inside.',
      ombra: 'Shade: {capo}', regola: 'Same moves as in the tower, but its strength is measured on your party: gear, levels, skill tree and traits included. Guardians are weaker.', senzaBuff: 'No buffs and no gold. If you fall, you lose nothing.',
      premioPrima: 'First win: {essenza} essence. After that, {poi} each time.', premio: 'Each win: {essenza} essence.', vinte: 'Times you beat this shade: {volte}.', sfida: 'Fight the shade',
      chiusa: 'Closed grave', chiusaTesto: 'Nobody in here yet. It opens when you beat its guest in the tower.', aperte: 'Open graves: {aperte} of {totale}.',
      uscita: 'The shade goes back to sleep', uscitaTesto: 'You bring back {essenza} essence.', sconfitta: 'The shade was stronger', sconfittaTesto: 'You lose nothing. It will be here whenever you want to try again.', ritorna: 'Back to the graveyard', inPalio: '{essenza} essence',
      riprendiTesto: 'You are in the graveyard, fighting a shade: {capo}. What you buy now counts from the next fight.', abbandonaTesto: 'You leave the fight with this shade: {capo}. You lose nothing, and you can try again whenever you want.', inCorso: 'In the graveyard, against a shade: {capo}.',
    },
    // La Stampede: tutti i boss escono dalle tombe
    stampede: {
      nome: 'The Stampede', breve: 'Stampede', testo: 'Every guardian and boss you have buried, up to the Winter Garden, is climbing out of its grave. All together.',
      regola: '{ondate} waves. In each one both teams fight once, against a boss and a guardian picked at random and as strong as you are. In one of the fights there are two guardians. Bosses still call their helpers.', buff: 'Before every fight the guild offers {numero} buffs. Pick one: it only lasts for that fight.',
      rischio: 'If even one team falls, or you walk away, the Winter Garden has to be cleared again from floor {piano}.', premioPrima: 'First win: {essenza} essence. After that, {poi} each time.', premio: 'Each win: {essenza} essence.', apre: 'If you win, the way to {regione} opens.', vinte: 'Times you stopped it: {volte}.',
      come: 'How it works', premi: 'Reward and risk', forma: 'Two teams of {numero}, whoever you like.', squadra: 'Team {numero}', fuori: 'Stay behind', divisi: '{lui} and {lei} are apart: no shared ultimate and no Sync.', sfida: 'Into the pit',
      persa: 'They got past you, and the graves closed again. Clear the Winter Garden from floor {piano}, and they will be back.', mancano: 'Two teams of {numero} are needed. Fighters missing: {mancano}.',
      ondata: 'Wave {ondata} of {totale}', scontro: 'Fight {numero}', vinto: 'Won', prima: 'Touch a fight to swap the teams.', poi: 'First fight won. Now it\'s {squadra}.', entra: 'Fight', offre: 'The guild offers a buff', perScontro: '{squadra}. It only lasts for this fight.', inUso: 'The buff for this fight',
      escono: 'The ground opens. They are coming out.', uscita: 'The graves are quiet again', uscitaTesto: 'You bring back {essenza} essence.', aperta: 'The way to {regione} is open.', sconfitta: 'They got past you', sconfittaTesto: 'You wake up in your bed. The Winter Garden has to be cleared again from floor {piano}.', ritorna: 'Back to the graveyard',
      riprendiTesto: 'You are in the graveyard, and the dead bosses are coming out. Walking away counts as losing.', abbandonaTesto: 'You leave the graveyard to them. The Winter Garden has to be cleared again from floor {piano}.', inCorso: 'In the graveyard, against the stampede.',
      torre: 'The way up is shut', torreTesto: 'Something heavy is moving under the graveyard. The door to {regione} will not open until it stops.', torrePersa: 'Beat the guardians and the Gardener again, from floor {piano}, and the graves will open once more.',
    },
    // I Sotterranei: ondate, triplica o niente
    strade: {
      forza:   { nome: 'Might', testo: 'A buff to hit harder.' },
      fuoco:   { nome: 'Fire', testo: 'A buff to burn enemies.' },
      difesa:  { nome: 'Defense', testo: 'A buff to stay standing.' },
      energia: { nome: 'Energy', testo: 'A buff for skill points, energy or Sync.' },
      stelle:  { nome: 'Stars', testo: 'A buff you can only find here, mostly against shields.' },
      oro:     { nome: 'Gold', testo: '{oro} extra gold and nothing else: no buff.' },
    },
    materiali: {
      medaglie: 'Medals', pergamene: 'Scrolls', quanti: { medaglie: '{numero} medals', pergamene: '{numero} scrolls' }, tutti: '{medaglie} medals and {pergamene} scrolls',
      titolo: 'Levels', testo: 'Characters level up by defeating enemies in the tower, up to the highest level of each region, or with medals. Scrolls raise one skill. The tower gives medals and scrolls only the first time you clear a floor, the Undercroft every time. Only who is in the party gains experience. A skill can go up once every {ogni} character levels.',
      primaVolta: 'First time on this floor: +{medaglie} medals, +{pergamene} scrolls.', trovati: 'Medals and scrolls, first time',
      esperienza: 'Experience {adesso}/{soglia}', saliti: 'Level up! {elenco}', salito: '{chi} {livello}', capZona: 'Highest level here: {livello}',
      livello: 'Level {livello}', alza: 'Level up: {costo}', manca: '{costo}, you have {numero}', massimo: 'Highest level',
      bloccoRegione: 'Finish {regione} to go higher', bloccoLivello: 'Level up {chi} first',
    },
    ondate: {
      nome: 'The Undercroft', breve: 'Undercroft', testo: 'Wave after wave under the tower, with no buffs. The first is like floor 1, then the enemies get stronger every time.', da: '{regione}: the enemies come from the last area you explored.',
      regola: 'Win a wave and choose: leave with the loot, or risk it on the next wave. Each win multiplies it by {ondate}, or by {miniboss} if there was a miniboss. If you fall, you lose all of it.', senzaEssenza: 'No essence down here.', premi: 'Loot, wave by wave', scegliCompagni: 'Who comes with you? {posti} at most: choose who stays in the village, then who takes their place.', scegliUlti: '{lui} and {lei}\'s ultimate. You bring only one.',
      oro: '{oro} gold', oroMateriali: '{oro} gold, {medaglie} medals and {pergamene} scrolls', entra: 'Go down, wave 1', ondata: 'Wave {ondata}', superata: 'Wave {ondata} cleared! {rilancio}?', adesso: 'Your loot: {bottino}.',
      esci: 'Leave', esciTesto: 'You take home {bottino}.', rilancia2: 'Double or nothing', rilancia3: 'Triple or nothing', rilanciaTesto: 'Win wave {ondata} and the loot becomes {bottino}.', rischio: 'If you fall, you lose everything.', piuForti: 'Compared to this wave, enemies get +{vita}% health and +{danno}% attack.', miniboss: 'Among them there is a miniboss: {capo}.', minibossRegola: 'Every {ogni} waves there is a miniboss among the enemies: the guardians of the tower, in order. If you haven\'t beaten the next one in the tower yet, the Undercroft ends there and you keep the loot.', finita: 'Wave {ondata} cleared: nowhere left to go!', fine: 'The next miniboss is a guardian you haven\'t beaten in the tower yet. Come back once you have.',
      inPalio: 'At stake: {bottino}.', nienteInPalio: 'No loot yet: win the first wave.', bottino: 'Loot', uscita: 'You leave with the loot', sconfitta: 'You fell on wave {ondata}', perso: 'You lost the loot: {bottino}.',
      oroOndate: 'Gold from the waves', riprendiTesto: 'You are in the Undercroft, wave {ondata}. What you buy now counts from the next run.',
      abbandonaTesto: 'You leave the Undercroft on wave {ondata} and lose the loot. Everything else stays, buffs saved after the guardian included.', inCorso: 'In the Undercroft, wave {ondata}.',
    },
    villaggio: {
      titolo: 'The village', valute: 'Gold {oro}, Essence {essenza}', negozio: 'Shop', negozioTesto: 'Spend gold on weapons and armor.',
      albero: 'Skill tree', alberoTesto: 'Spend essence to change your moves.', equip: 'Equipment', equipTesto: 'Choose what everyone wears.',
      torre: 'Enter the tower', torreTesto: 'Start from floor 1.', torreScelta: 'Choose where to start.',
      personaggi: 'Characters', azzera: 'Reset progress', indietro: 'Back to the village', annulla: 'Cancel', conferma: 'Confirm',
      chiSeiFatto: 'Enter the tower as {chi}', chiSeiSalva: 'Save',
      daDove: 'Where do you start?', postoLibero: 'There is still room for one more.', daGuardiano: '{regione}, floor {piano}', daGuardianoTesto: 'With the buffs you saved: {elenco}.', daGuardianoOfferta: 'You still have to choose your rare buff.', daGuardianoUlti: '{lui} and {lei}\'s ultimate: {ulti}.', scegliUlti: '{lui} and {lei}\'s ultimate, from floor 1. You bring only one.', scegliCompagni: 'Who comes with you, from floor 1? {posti} at most: choose who stays in the village, then who takes their place.', daGuardianoCompagni: 'With you: {elenco}.', daUno: '{regione}, floor 1', daUnoTesto: 'Start with no buffs.', nuovaRegione: 'A new area is open: {regione}.', gearNuovo: 'The shop now sells much stronger weapons and armor.',
      fabbro: 'Blacksmith', fabbroTesto: 'Spend gold to make critical hits the norm.', tempra: 'Temper', critico: '{percento}% critical hit chance, x{molt} damage',
      fabbroNota: 'Temper stays with the character, whatever weapon they hold. When {lui} and {lei} strike together with their ultimate, it uses their average.', fabbroAperto: 'The blacksmith is back: temper the party to land more critical hits.',
      sovratempra: 'Overtemper', sovratempraTesto: 'Every 1% of critical chance over 100% becomes +{percento}% critical damage. Buffs and bonuses you get in the tower count too. Temper alone stops at {massimo}%: under 100% this does nothing.', sovratempraPrima: 'Max out Temper first',
      votiva: 'Votive Temper', votivaTesto: '{chierica} charges her ultimate faster when the team is hurt: +{percento}% energy for every 1% of health the whole team is missing right now. Fallen allies count in full.',
      inRosso: 'In the Red', inRossoTesto: 'For The Bill, health the team loses counts x{conta}. And when {assassino} uses it, for that hit every enemy\'s defense counts as −{percento}%, whatever it was: they all take {percento}% more damage.',
      perdiBuff: 'Start from floor {piano}?', perdiBuffTesto: 'You lose these saved buffs for good: {elenco}. Gold, essence, gear and skills stay.', perdiBuffSi: 'Start from floor {piano}',
      azzeraTitolo: 'Reset all progress?', azzeraTesto: 'You lose gold, essence, gear, skill tree and saved buffs for good. Names and language stay.', azzeraSi: 'Erase everything',
      nessuno: 'none',
      livello: 'Level {livello}/{massimo}', ora: 'Now: {effetti}', prossimo: 'Next: {effetti}', risultato: '{chi}: {prima} → {dopo}',
      compra: 'Buy for {prezzo} gold', scontato: 'Older level: {percento}% off', manca: '{prezzo} gold, {manca} to go', preso: 'Complete', posseduto: 'Owned', daMettere: 'Replaces the {base}. Put it on under Equipment.',
      bottega: 'Training Hall', bottegaTesto: 'Shared ultimates. The Skill tree page has their nodes, and the ultimate gear is with everything else up here.', ultiInsieme: '{ulti} ({chi})', dopoZona: '{prezzo} gold, after you finish {regione}', ultiPrima: 'Buy {ulti} first',
      unici: '{capo} drops {numero} unique pieces that are not for sale. Found: {trovati}/{numero}.',
      breve: 'health {vita}, attack {attacco}', attributi: 'Health {vita}, attack {attacco}, speed {velocita}', indossato: 'Equipped', lvBreve: 'lv. {livello}',
      sblocca: 'Unlock for {costo} essence', mancaEssenza: '{costo} essence, you need {manca} more', sbloccato: 'Unlocked', richiede: 'Requires {nodo}', richiedeRegione: 'Opens when you finish {regione}',
      rimborsato: 'The skill tree is new: you got back all {essenza} essence you had spent.', nodoZona: '{regione} ring', nodoSempre: 'Open from the start',
      rimborsa: 'Refund everything (+{essenza} essence)', rimborsaMedio: 'Refund all (+{essenza})', rimborsaCorto: 'Refund all',
      rimborsaRamo: 'Refund {chi} (+{essenza} essence)', rimborsaRamoMedio: 'Refund {chi} (+{essenza})', rimborsaRamoCorto: 'Refund {chi}', rimborsaRamoSolo: 'Refund', maxa: 'Max {chi} (−{essenza} essence)', maxaMedio: 'Max {chi} (−{essenza})', maxaCorto: 'Max {chi}', maxaSolo: 'Max',
      rimborsaTesto: 'Refunds are full and free, whenever you want.',
      adatta: 'Already finished: enemies here now match your team: gear, levels, skill tree and traits.', adattaBreve: 'Enemies match your team.', adattaPrima: 'From now on, enemies here will match your team: gear, levels, skill tree and traits.',
      clausoleTitolo: 'Clauses', clausoleTesto: 'Harder runs, more gold. They count only in the tower, in regions you have already finished.', clausoleCasa: 'They don\'t count in Home.', clausoleOro: '+{oro}% gold', clausoleAperte: 'Clauses are open: before a run you can accept harder terms for more gold.', clausoleAccettate: 'Clauses: {elenco} (+{oro}% gold).', clausoleNessuna: 'No clauses accepted.', clausolaAccetta: 'Accept', clausolaTogli: 'Remove',
      guadagni: 'You bring back', oroNemici: 'Gold from enemies', oroPiani: 'Gold from cleared floors', essenzaCapi: 'Essence from guardian and boss', essenzaBuff: 'Essence from selling buffs', essenzaOmbre: 'Essence from the shade', oroUnici: 'Gold from the boss', oroClausole: 'Gold from the clauses',
      totale: 'Total', pezzo: 'New unique piece: {pezzo}', niente: 'Nothing this time.', finora: 'This run so far: {oro} gold, {essenza} essence.',
      salvatiBuff: 'The buffs you had after the guardian are safe: you can start again from floor {piano}.',
      nonSalva: 'This browser is not letting the game save. Your progress will be lost when you close the page.',
      illeggibile: 'The previous save could not be read, so the game started from scratch. A copy of the old save was kept.',
      esporta: 'Save to a file', importa: 'Load from a file',
      riprendi: 'Resume the run', riprendiTesto: 'You are on floor {piano}, with {buff} buffs. What you buy now counts from the next run.',
      soloGrafica: 'Zones that take two teams are played only in the graphic version. The run stays saved.',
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
    motivi: { dimenticata: 'You have forgotten it', coperta: 'Only the card you turn over', turno: 'Not their turn', punti: 'Not enough points', adesso: 'Not available right now', aTerra: '{chi} is down', preso: '{chi} is on their side',
              conto: 'The team hasn\'t lost enough health yet', energia: 'Not charged yet', cariche: 'They don\'t both have the energy it takes', marchio: 'No marked enemy', alleato: 'Everyone is blessed', attivo: 'Already active', suoTurno: 'Only on {chi}\'s turn', prossimo: 'Ready on {chi}\'s next turn', legge: 'Forbidden by the law', lezione: 'Follow the lesson first', riposo: 'Used last turn, ready again on the next one' },
    leggi: {
      silenzio: { nome: 'Silence', testo: 'No ultimates.' },
      puntualita: { nome: 'Punctuality', testo: 'No moves that shift turns.' },
      parita: { nome: 'Equality', testo: 'Don\'t hit an enemy the move before just hit.' },
      omerta: { nome: 'Omertà', testo: 'No moves on allies.' },
      ozio: { nome: 'Idleness', testo: 'No basic attacks.' },
      austerita: { nome: 'Austerity', testo: 'No moves that cost points.' },
    },
    clausole: {
      togaNera: { nome: 'Black Robe', testo: 'Enemies have +{vita}% health and deal +{danno}% damage.' },
      cauzione: { nome: 'Bail', testo: 'Maximum skill points −{punti}.' },
      senzaAppello: { nome: 'No Appeal', testo: 'No rest before the boss.' },
    },
    stati: { dono: 'Lent shield {scudo}', scoppia: 'Blows up when it falls', ruolo: { healer: 'Healer', tank: 'Tank', scudi: 'Shields', spalla: 'Follow-up', dot: 'DoT', parata: 'Parry', controllo: 'Control' }, reati: 'Offenses {reati}', assolto: 'Acquitted', sconforto: 'Low morale {turni}', lento: 'Slowed {turni}', scotta: 'Scorched {turni}', protetto: 'Protected', certo: 'Sure crit', cerone: 'Greasepaint {cerone}', posa: 'Posing', dirige: 'Runs the show', duro: 'At most {percento}% per hit', rende: 'Payback', ferita: 'Bleeding {ferita}', filo: 'Edge {filo}', cupola: 'Shield {scudo}', rinasce: 'Heals under {percento}%', barra: 'Health bar {barra}/{barre}', aTerra: 'Down', nonSiRialza: 'Cannot revive', nonSiRialzaBreve: 'Out', rialzato: 'Revive used', guardia: 'Guard', copertura: 'Cover', benedetto: 'Blessed', provoca: 'Taunting', vetro: 'Glass {lastre}', esposto: 'Exposed', maledetto: 'Cursed {turni}', granito: 'Granite', agguato: 'Ambush', raffica: 'My Turn', vigila: 'Holds the line {vigila}', cova: 'Embers stay {cova}', nonMorto: 'Undead', pallore: 'Pallor {pallore}', demoralizzato: 'Demoralized {demoralizzato}', radunato: 'Rounded up', oscuro: 'Dark', sacro: 'Holy', maleficio: 'Blood Curse {turni}', sangue: 'Cursed blood {sangue}', fuoriTurno: 'Out of Turn', schiena: 'Back to Back', promessa: 'Promise {promessa}', ancora: 'Acts again', rischio: 'May fall!', marchiato: 'Marked', sbilanciato: 'Staggered', fuoco: 'Burning {turni}', braci: 'Embers {braci}', calore: 'Heat {livello}', incandescente: 'White-hot', carico: 'Charged', fase2: 'Phase 2', tu: 'You', sfidato: 'Challenged',
             riduzione: 'Damage taken x{molt}', difesa: 'Defense {percento}%', resisteFuoco: 'Fire -{percento}%', temeFuoco: 'Fire +{percento}%', tenace: 'Delays -{percento}%' },
    ui: {
      titolo: 'Combat prototype', gioco: 'Next Floor',
      chiSei: 'Who are you?', chiSeiTesto: 'The other one is your childhood friend. You fight together and choose everyone\'s moves.',
      nome: 'Name', attaccoBase: 'Attack', abilita: 'Skill', insieme: 'Ultimate, together', sola: 'Ultimate, alone', sinergia: 'With {altro}', propria: 'Ultimate', lingua: 'Language', piano: 'Floor {piano}/{totale}', round: 'Round {round}', buff: 'Buffs {numero}',
      nessunBuff: 'No buffs', velocita: 'Double speed', auto: 'Auto',
      turni: 'Who acts now and the next {numero} actions', punti: 'Skill points {punti}/{massimo}', intesa: 'Sync {livello}/{massimo}', combo: 'Combo! Sync {livello}: +{percento}% damage for {lui} and {lei}.',
      colpisceTutti: 'Hits everyone', passiva: 'Passive', subira: 'takes {danno}', schegge: '-{danno}', perTutti: '{mossa} reaches the whole party!', maledice: '{chi} is cursed: −{difesa}% defense for {turni} turns.', saraMaledetto: 'cursed', tornano: 'The glass bites back: shards hit {chi}.', soloCura: '+{cura}', curaScudo: '+{cura}, shield +{scudo}', soloScudo: 'shield +{scudo}', benedice: '+{percento}% damage', scudo: '(shield {assorbito})', scudoPerso: 'Shield −{assorbito}', scudoPreso: 'Shield +{scudo}', aChi: 'to {chi}', aChissa: 'to who knows who', punto: '+{punti} skill point for you', innocuo: 'harmless', aTutti: 'to everyone', calorePiu: '+{livelli} heat', sfoga: 'vents its heat', ritarda: 'delays the turn', favoreMeno: 'favor {favore}', pubblicoDecide: 'the crowd decides', saldaSe: '+{lastre} glass', saldaTutti: '+{lastre} glass to all', rotteDecidono: 'stronger with less glass', siRompe: '{chi}: glass breaks.', siEspone: '{chi}: no glass left. Now is the time!', infranto: '{chi} is shattered: hit now!', bigBang: 'Big Bang!', siSalda: '{chi}: the glass is back.',
      alzaSe: 'shield back up', alzaTutti: 'shields back up', immune: 'Immune', scudoRompe: '{danno}: shield breaks!', scudoCritico: '{danno}/{scudo}: crit needed', scudoRegge: '{danno}/{scudo}: not enough', scudoRompeBreve: '{danno}: breaks!', scudoCriticoBreve: '{danno}/{scudo} crit', scudoReggeBreve: '{danno}/{scudo}', scudoPassa: '{passa} past the shield', cadeColpo: '{danno}: falls!', siCurera: '{danno}: he will heal', reggeScudo: '{chi}: the shield holds.', rompeScudo: '{chi}: the shield breaks. Now is the time!', rialzaScudo: '{chi}: the shield is back up.', tornaLuce: 'The shield throws the light back: it burns {chi}.', rinasce: '{chi}: "It isn\'t time yet." Finish him with a single blow.', siSiede: '{chi} takes a seat: "You deal with them."', siRialza: '{chi} gets up: "Must I do everything myself?"', nuovaBarra: '{chi} starts a new health bar.',
      favore: 'Crowd {favore}', favoreParty: 'you deal +{percento}%', favoreNemici: 'enemies deal +{percento}%', annoia: 'Repeated: the crowd gets bored', ovazione: 'Ovation! Points +{punti}, energy +{energia}.', favoreSu: 'The crowd cheers: favor {favore}.', favoreGiu: 'The crowd boos: favor {favore}.', siSfida: '{chi} challenges {bersaglio}.', poi: 'then', protegge: '(protects {chi})',
      ultiPronta: 'Ready', ultiChiesta: 'Pick the target in a moment', ultiPrenotata: '{mossa}: in a moment.', ultiAuto: 'With Auto on, ultimates fire by themselves.',
      scegliMossa: '{chi}: choose a move.', primaMossa: 'First choose a move below, then the enemy.',
      scegliBersaglio: '{mossa}: choose the enemy to hit.', scegliAlleato: '{mossa}: choose an ally.', nonAlleato: '{mossa}: not on this ally.', nonNemico: '{mossa}: this one is for allies.', nonMarchiato: '{mossa}: this enemy is not marked.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} on {bersagli}.', ulti: '{lui} and {lei}: {mossa} on {bersagli}!', ultiInsieme: '{lui} and {lei}: {mossa}!', ultiInDue: '{uno} and {due}: {mossa}!',
      leggeAdesso: 'In force', leggeDopo: 'Next', nessunaLegge: 'None yet', legge: 'In force: {leggi}.', condanna: '{chi} breaks the law: {leggi}!', appello: 'Appeal granted: this one doesn\'t count.', assoluzione: 'Acquitted! The next attack of each of you deals +{percento}% damage.', vietata: 'Forbidden: {leggi}', vietataPrima: '{mossa} is forbidden ({leggi}): −{danno} health, −{energia} energy and 1 offense. Choose it again to do it anyway.', vietataAppello: '{mossa} is forbidden ({leggi}), but you still have an appeal. Choose it again to do it anyway.', pena: '−{danno}: forbidden', accusa: 'offense +{reati}', perReato: 'worse with offenses', riscrive: 'the next law starts now', puliti: 'Clean rounds {serie}/{massimo}',
      ritorno: 'returns {danno}', restituito: '{chi} throws part of the damage back!', carte: '{chi} turns your cards over and hides the health of {nomi}: turns left, {turni}.', mescola: 'Watch closely: the cards are being shuffled.', scegliCarta: '{chi}: pick a face-down card.',
      traLoro: { provoca: 'only it can be hit', altri: '{chi} is taunting: single-target moves can\'t reach the others.', provocaOra: '{chi} taunts: single-target moves can only hit it.', segue: 'then {chi} strikes too', succhia: 'heals its own side', scoppia: 'then it falls', copre: 'face-down cards, turns: {turni}',
        dono: '{chi} gets a shield.', donoRotto: '{chi}: the lent shield is gone.', seguito: '{chi} strikes right after!', ripreso: '{chi} heals its own side.', rialza: '{chi} is back up!' },
      cartaCara: '{mossa} can\'t be used now: pick another card.', carteFinite: 'The cards are face up again, and so is everyone\'s health.', vitaNascosta: '???',
      contro: '{chi} counterattacks {altro}!', controTesto: 'Defend yourself: stop on the green', controPerfetta: 'Perfect defense! No damage.', controBlocco: 'You hold: only part of the blow gets through.', controFallita: 'The counterattack lands in full.', contrattacca: 'counters: {danno}', simettePosa: 'counters the next hit', trucca: 'greasepaint +{strati}', controPrevisto: 'counter: −{danno}', perStrato: 'worse with greasepaint',
      camerino: 'Dressing room', camerinoTesto: 'The blacksmith is here: change critical effects for free, only for this run.', effettiTitolo: 'Critical effects', effettiTesto: 'What a critical hit does, one for each character. You can change it whenever you want, for free. It doesn\'t apply to {lui} and {lei}\'s joint hits.', effettoAdesso: 'In use', effettoScegli: 'Use this', effettiAperti: 'The blacksmith has something new: critical hits can now do more.',
      parata: 'Parry!', parataTesto: 'Stop the mark on the green', parataAuto: 'Auto parries by itself', para: '{chi} will try to parry it', siPara: '{chi} goes for {altro}: {assassino} steps in!', perfetta: 'Perfect parry! The hit goes right back.', bloccoParata: '{chi} blocks most of it.', perfettaTutti: 'Perfect parry! The whole party is safe behind {pietra}.', bloccoTutti: '{chi} blocks most of it. Behind {pietra}, the others take less.', fallita: 'Parry missed.', rabbia: '{chi} is furious and acts sooner!',
      siMetteDavanti: '{chi} protects {altro}.', risponde: '{chi}: {mossa} on {bersagli}.', rialzato: '{chi} is back up! Next time {chi} stays down.', ritardato: "{chi}'s turn is delayed.", anticipato: '{chi} acts next.', turnoRubato: '{chi} steals the turn!',
      esplode: '{chi} explodes!', cade: '{chi}: down.', sconforto: 'Morale drops: −{percento}% damage for whoever is still standing.', ripresa: 'Morale is back up!', nonMorto: '{chi} rises again, undead: −{tolta} max health.', rivali: '{uno} and {due} in the same team: no skill points, and {strati} stacks of demoralization on everyone, −{percento}% damage.', rivaliPrima: '{uno} and {due} can\'t work together: you gain no skill points and everyone deals −{percento}% damage for the whole fight.', furia: '{regione} rages: enemy damage x{molt}. After round {fine} everyone falls.', furiaBreve: 'fury x{molt}', crollo: 'Round {fine} is over. {regione} closes in on you.',
      pianoSuperato: 'Floor {piano} cleared: choose a buff', recupero: 'Health recovered: {elenco}.',
      guardianoVinto: 'Guardian defeated: choose a rare buff', fase2: '{chi} gets serious: phase 2!',
      percorso: 'Floor {piano}: which way?', percorsoUnico: 'Floor {piano}: only one way', percorsoTesto: 'Each path has its own enemies and its own reward.', percorsoNemici: 'Enemies: {elenco}.',
      percorsoOro: 'You found {oro} extra gold.', percorsoCapo: 'The guardian: {capo}. If you win, you choose a rare buff.', percorsoRiposo: 'No enemies: you rest before the boss.', percorsoVai: 'Go on',
      riposo: 'Floor {piano}: rest', riposoTesto: '{elenco}. The boss is next: choose one.',
      cura: 'Rest', curaTesto: 'Everyone recovers {percento}% of their health.', potenzia: 'Train', potenziaTesto: 'Upgrade one of your buffs.',
      potenziaNo: 'None of your buffs can be upgraded.', potenziaTitolo: 'Choose the buff to upgrade', prima: 'Now: {testo}', dopo: 'After: {testo}', indietro: 'Back',
      riepilogo: 'Total rounds: {round}.',
      sconfitta: 'You fell on floor {piano}',
    },
  },

  it: {
    sigla: 'IT', decimale: ',', migliaia: '.', numero: '{n}',
    personaggi: { lui: { nome: 'John' }, lei: { nome: 'Jane' }, chierica: { nome: 'Clara', classe: 'Sacerdotessa' }, pietra: { nome: 'Rocco', classe: 'Guardiano di pietra' }, gladiatrice: { nome: 'Livia', classe: 'Gladiatrice' }, fuochista: { nome: 'Brando', classe: 'Fuochista' }, assassino: { nome: 'Elio', classe: 'Assassino' }, prefica: { nome: 'Fosca', classe: 'Prefica' } },
    // La sede della gilda nel borgo
    sede: {
      nome: 'La Gilda', cantiere: 'Cantiere', cantiereTesto: 'Qui si può costruire una gilda: personaggi nuovi da assumere, uno alla volta. Cinque sono pronti. L\'ultimo non l\'ha visto nessuno. Combattono da soli, come seconda squadra, e vincono con le reazioni tra elementi.',
      costruisci: 'Costruisci per {costo} oro', manca: 'Mancano {manca} oro.', costruita: 'La gilda è aperta!',
      assumi: 'Assumi per {prezzo} oro', assunto: 'Nella gilda', arrivo: 'Arriva al livello {livello}, con le skill al livello 1 e il gear di partenza: il resto si compra e si livella.', elemento: 'Elemento: {elemento}',
      prova: 'Prova uno scontro', provaTesto: 'Uno scontro al livello 1 con {chi}, {primo} e {secondo}. Non si vince e non si perde niente.', vinta: 'Scontro vinto', persa: 'Scontro perso', torna: 'Torna alla gilda',
      dove: 'La squadra della gilda gioca nelle zone già finite, nei Sotterranei e nel cimitero, anche prima di essere in sei. Il Giardino d\'inverno e il Pozzo li vogliono tutti e sei, insieme alla squadra della storia.',
      scegli: 'Scegli la squadra', chi: 'Chi della gilda viene? Almeno uno.', almenoUno: 'Qualcuno deve venire.', allaTorre: 'Alla torre', alCimitero: 'Al cimitero', squadra: 'Squadra della gilda', storia: 'Squadra della storia',
      sospesa: 'Prima finisci o abbandona la run in corso.', reazioni: 'Reazioni', 
    },
    gilda: {
      personaggi: { vera: { nome: 'Vera', classe: 'Piromante' }, marina: { nome: 'Marina', classe: 'Paladina' }, selva: { nome: 'Selva', classe: 'Druida' }, tullio: { nome: 'Tullio', classe: 'Parafulmine' }, nerina: { nome: 'Nerina', classe: 'Speziale' }, juan: { nome: 'Juan', classe: 'Capitano' } },
      elementi: { fuoco: 'Fuoco', acqua: 'Acqua', fulmine: 'Fulmine', natura: 'Natura' },
      skill: {
        dardo:    { nome: 'Dardo di fuoco', testo: '{danno} danni.' },
        innesco:  { nome: 'Innesco', testo: '{danno} danni. La traccia di Fuoco resta anche dopo una reazione.' },
        vampata:  { nome: 'Vampata', testo: '{danno} danni a tutti i nemici.' },
        onda:     { nome: 'Colpo d\'onda', testo: '{danno} danni.' },
        marea:    { nome: 'Marea protettiva', testo: 'Tutti ricevono uno scudo di {scudo}. Non si somma a quello che hanno.' },
        richiamo: { nome: 'Richiamo della marea', testo: 'Fino al suo prossimo turno i colpi a bersaglio singolo vanno su di lei e subisce il {percentoRiduce}% di danni in meno.' },
        spina:     { nome: 'Spina', testo: '{danno} danni.' },
        germogli:  { nome: 'Germogli', testo: 'Ognuno si cura del {percento}% della sua vita all\'inizio dei prossimi {rigenera} turni.' },
        linfaViva: { nome: 'Linfa viva', testo: 'Cura un alleato del {percento}% della sua vita.' },
        scarica:   { nome: 'Scarica', testo: '{danno} danni.' },
        catena:    { nome: 'Catena di fulmini', testo: '{danno} danni, e {salto} a ogni altro nemico con una traccia. Il bersaglio perde il {percentoStordisce}% di un turno.' },
        sovraccarico: { nome: 'Sovraccarico', testo: 'I suoi prossimi {sovraccarica} Tuoni fanno +{percento}% danni.' },
        ago:       { nome: 'Ago', testo: '{danno} danni e {spore} spora.' },
        nube:      { nome: 'Nube di spore', testo: '{spore} spore su ogni nemico.' },
        raccolto:  { nome: 'Raccolto', testo: '{danno} danni, +{ognuna} per ogni spora. Le consuma tutte.' },
        zoccolata:   { nome: 'Zoccolata', testo: '{danno} danni.' },
        raduno:      { nome: 'Raduno', testo: 'Ammassa i nemici: fino al suo prossimo turno gli attacchi su uno solo li colpiscono tutti. Mai due volte di fila. Carica la sua ulti di altri {carica}.',
                       radunoStretto: 'Ammassa i nemici e li ritarda del {percentoStordisce}% di un turno: fino al suo prossimo turno gli attacchi su uno solo li colpiscono tutti. Mai due volte di fila. Carica la sua ulti di altri {carica}.' },
        sfondamento: { nome: 'Sfondamento', testo: '{danno} danni e stordisce per un turno. Scudi, vetro, difesa e resistenze a zero per {spacca} azioni; le ultime due tornano dalla seconda, o se cade Juan.' },
      },
      passive: {
        miccia:  { nome: 'Miccia corta', testo: 'Le reazioni innescate da lei fanno +{percento}% danni.' },
        spruzzi: { nome: 'Spruzzi', testo: 'Chi la colpisce si prende una traccia di Acqua, se non ne ha già una.' },
        radici:  { nome: 'Radici profonde', testo: 'La Fioritura cura il {percento}% in più, chiunque la inneschi.' },
        tuono:   { nome: 'Tuono', testo: 'Dopo la reazione di un alleato colpisce subito: {danno} danni. Fino a {colpi} volte, si ricarica al suo turno.' },
        sporeVive: { nome: 'Spore vive', testo: 'Ogni spora fa {danno} danni all\'inizio del turno del nemico, poi se ne stacca una. Fino a {massimo}. Le prime {conta} tolgono anche il {fiacca}% l\'una ai suoi colpi. Quando fanno danno lasciano una traccia di Natura a chi non ne ha.' },
        supercritico: { nome: 'Super critico', testo: 'Ogni 1% di critico sopra il 100% diventa +{eccesso}% di danno critico.' },
      },
      ulti: {
        mezzogiorno: { nome: 'Mezzogiorno di fuoco', testo: '{danno} danni a tutti i nemici.' },
        mareggiata:  { nome: 'Mareggiata', testo: '{danno} danni a tutti i nemici. Tutti ricevono uno scudo di {scudo}.' },
        primavera:   { nome: 'Primavera', testo: 'Cura tutti del {percento}%, rialza i caduti al {percentoRialza}%, una volta a testa per scontro. Chi non ha una traccia ne prende una di Natura.' },
        temporale:   { nome: 'Temporale', testo: '{danno} danni a tutti i nemici. I Tuoni si ricaricano.' },
        epidemia:    { nome: 'Epidemia', testo: '{danno} danni e {spore} spore a tutti i nemici.' },
        carica:      { nome: 'Carica', testo: '{danno} danni a un nemico, a tutti in Raduno. +{mira} quando si mira ai nemici, da {energia} a {massimo}. Gli altri +{percentoImpeto}% danni, −{percentoSpinta}% ad azione.' },
        tramonto: { nome: 'Tramonto', testo: '{danno} danni a un nemico, e lascia la traccia di Fuoco anche dopo una reazione.' },
        fuocoGreco: { nome: 'Fuoco greco', testo: '{danno} danni a tutti i nemici, che poi bruciano per {brucia} a inizio turno, per {turni} turni.' },
        bonaccia: { nome: 'Bonaccia', testo: '{danno} danni a tutti i nemici, e ognuno perde il {percentoStordisce}% di un turno.' },
        altaMarea: { nome: 'Alta marea', testo: 'Dà a tutti uno scudo di {scudo}. Fino al suo turno attira i colpi singoli e subisce il {percentoRiduce}% in meno.' },
        rovi: { nome: 'Rovi', testo: '{danno} danni a tutti i nemici. Per {turni} loro turni perdono il {percentoCorrode}% di difesa.' },
        sottobosco: { nome: 'Sottobosco', testo: 'Cura tutti del {percento}%, poi ognuno recupera il {percentoTurno}% all\'inizio dei suoi prossimi {turni} turni.' },
        cieloSereno: { nome: 'Fulmine a ciel sereno', breve: 'Ciel sereno', testo: '{colpi} fulmini, un nemico dopo l\'altro dal più sano: {danno} danni ognuno. Se è solo li prende tutti.' },
        altaTensione: { nome: 'Alta tensione', testo: '{colpi} Tuoni pronti, tutti sovraccarichi: +{percentoTuono}% danni. Dà {punti} punti abilità.' },
        vendemmia: { nome: 'Vendemmia', testo: '{danno} danni a tutti i nemici, più {ognuna} per ogni spora che hanno addosso. Consuma le spore.' },
        linfaRubata: { nome: 'Linfa rubata', testo: '{danno} danni a tutti i nemici. Tutti recuperano il {percentoRisana}% della vita.' },
        mandria: { nome: 'Mandria', testo: '{danno} danni a tutti. +{mira} quando si mira ai nemici, da {energia} a {massimo}. Gli altri +{percentoImpeto}% danni, −{percentoSpinta}% ad azione.' },
        nitrito: { nome: 'Nitrito', testo: 'Tutti i nemici perdono il {percentoStordisce}% di un turno. Si carica di {mira} quando qualcuno prende di mira i nemici. Poi tutti fanno +{percentoImpeto}% danni, meno {percentoSpinta}% ad azione.' },
        bancoDiNebbia: { nome: 'Banco di nebbia', testo: 'Prima {marina}, poi {vera}: {danno} danni in tutto a ogni nemico, con in mezzo un Vapore. Ognuno perde il {percentoStordisce}% di un turno.' },
        sottoterra: { nome: 'Sottoterra', testo: '{danno} danni e {spore} spore a tutti; −{percentoCorrode}% di difesa per {turniCorrode} turni. La squadra recupera il {percentoTurno}% a turno, {turni} volte.' },
        caricaDelTuono: { nome: 'Carica del tuono', testo: '{danno} danni a tutti i nemici e {colpi} Tuoni pronti, sovraccarichi. Poi tutti fanno +{percentoImpeto}% danni, meno {percentoSpinta}% ad azione.' },
        mareInTempesta: { nome: 'Mare in tempesta', testo: 'Prima {marina}, poi {tullio}: {danno} danni in tutto a ogni nemico, con in mezzo una Conduzione. Tutti ricevono uno scudo di {scudo}.' },
        polveriera: { nome: 'Polveriera', testo: 'Prima {nerina}, poi {vera}: {danno} danni in tutto a ogni nemico, più {ognuna} per ogni spora, che si consuma, e in mezzo un Rogo.' },
        zoccoliERadici: { nome: 'Zoccoli e radici', testo: 'Prima {selva}, poi {juan}: {danno} danni in tutto a ogni nemico, con in mezzo una Corrosione. Tutti recuperano il {percentoRisana}% della vita.' },
      },
      gear: {
        torciaMeriggio: 'Torcia del Meriggio', torciaCrepuscolo: 'Torcia del Crepuscolo', pastranoPece: 'Pastrano di Pece', pastranoCompari: 'Pastrano dei Compari', maglioFrangenti: 'Maglio dei Frangenti', maglioBonaccia: 'Maglio della Bonaccia', usbergoMarea: 'Usbergo dell\'Alta Marea', usbergoOrmeggio: 'Usbergo dell\'Ormeggio', falcettoGemme: 'Falcetto delle Gemme', falcettoRovi: 'Falcetto dei Rovi', cortecciaMuschio: 'Veste di Muschio', cortecciaInnesto: 'Veste d\'Innesto', diapasonTemporale: 'Diapason del Temporale', diapasonSereno: 'Diapason del Ciel Sereno', impermeabileTensione: 'Impermeabile a Tensione', impermeabileMassa: 'Impermeabile a Massa', alambiccoPeste: 'Alambicco della Peste', alambiccoMosto: 'Alambicco del Mosto', tunicaLinfa: 'Tunica di Linfa', tunicaMicelio: 'Tunica del Micelio', lanciaCarica: 'Lancia da Carica', lanciaMandriano: 'Lancia del Mandriano', bardaturaNitrito: 'Bardatura del Nitrito', bardaturaSelle: 'Bardatura a Due Selle',
        torcia: 'Torcia', pastrano: 'Pastrano bruciacchiato', falcetto: 'Falcetto', corteccia: 'Veste di corteccia', maglio: 'Maglio di marea', usbergo: 'Usbergo di conchiglie', forcone: 'Diapason', impermeabile: 'Impermeabile cerato', alambicco: 'Alambicco', tunica: 'Tunica macchiata', giostra: 'Lancia da giostra', bardatura: 'Bardatura', acciarino: 'Acciarino', ancora: 'Àncora', annaffiatoio: 'Annaffiatoio di rame', parafulmine: 'Parafulmine', falceRaccolto: 'Falce da raccolto', lanciaSpezzata: 'Lancia spezzata' },
      nodi: {
        nebbiaCalda:      { nome: 'Nebbia calda', testo: 'Con Banco di nebbia ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        nebbiaFitta:      { nome: 'Nebbia fitta', testo: 'Banco di nebbia toglie ai nemici il {dopo}% di un turno invece del {prima}%.' },
        miceliFondi:      { nome: 'Micelio profondo', testo: 'Con Sottoterra ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        sottobosche:      { nome: 'Germogli lenti', testo: 'Con Sottoterra i Germogli durano {dopo} turni invece di {prima}.' },
        ferriCarichi:     { nome: 'Ferri carichi', testo: 'Con Carica del tuono ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        galoppoLungo:     { nome: 'Galoppo lungo', testo: 'Con Carica del tuono l\'impeto dura {dopo} azioni invece di {prima}.' },
        ondaElettrica:    { nome: 'Onda elettrica', testo: 'Con Mare in tempesta ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        frangiflutti:     { nome: 'Frangiflutti', testo: 'Lo scudo di Mare in tempesta vale il {dopo}% della vita massima di {marina} invece del {prima}%.' },
        polvereFine:      { nome: 'Polvere fine', testo: 'Con Polveriera ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        semenzaio:        { nome: 'Semenzaio', testo: 'Con Polveriera ogni spora vale il {dopo}% invece del {prima}%.' },
        zoccoliFerrati:   { nome: 'Zoccoli ferrati', testo: 'Con Zoccoli e radici ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
        radiciDolci:      { nome: 'Radici dolci', testo: 'Zoccoli e radici cura tutti del {dopo}% della vita invece del {prima}%.' },
        micciaRapida: { nome: 'Miccia rapida', testo: 'Le reazioni innescate da lei fanno +{dopo}% danni invece di +{prima}%.' },
        vampataLarga: { nome: 'Muro di fuoco', testo: 'Vampata fa il {dopo}% del suo attacco invece del {prima}%.' },
        innescoForte: { nome: 'Esca asciutta', testo: 'Innesco fa il {dopo}% del suo attacco invece del {prima}%.' },
        soleFermo: { nome: 'Sole fermo', testo: 'Con Mezzogiorno di fuoco la traccia di Fuoco resta anche dopo una reazione.' },
        ondaPesante: { nome: 'Onda pesante', testo: 'Colpo d\'onda fa il {dopo}% del suo attacco invece del {prima}%.' },
        mareaAlta: { nome: 'Alta marea', testo: 'Lo scudo di Marea protettiva è il {dopo}% della sua vita invece del {prima}%.' },
        richiamoUmido: { nome: 'Terreno bagnato', testo: 'Richiamo della marea lascia una traccia di Acqua a ogni nemico che non ne ha.' },
        mareggiataPiena: { nome: 'Acqua alta', testo: 'Lo scudo di Mareggiata è il {dopo}% della sua vita invece del {prima}%.' },
        germogliLunghi: { nome: 'Stagione lunga', testo: 'Germogli dura {dopo} turni invece di {prima}.' },
        linfaDoppia: { nome: 'Linfa densa', testo: 'Linfa viva cura il {dopo}% della vita invece del {prima}%.' },
        radiciLarghe: { nome: 'Radici larghe', testo: 'La Fioritura cura il {dopo}% in più invece del {prima}%.' },
        primaveraPiena: { nome: 'Piena fioritura', testo: 'Primavera rialza i caduti al {dopo}% della vita invece del {prima}%.' },
        catenaLunga: { nome: 'Catena lunga', testo: 'Catena di fulmini fa agli altri il {dopo}% dei danni invece del {prima}%.' },
        sovraccaricoLungo: { nome: 'Batteria piena', testo: 'Sovraccarico dura {dopo} Tuoni invece di {prima}.' },
        quartoTuono: { nome: 'Un colpo ancora', testo: 'Fino a {dopo} Tuoni tra un turno e l\'altro invece di {prima}.' },
        temporaleFermo: { nome: 'Temporale fermo', testo: 'Con Temporale la traccia di Fulmine resta anche dopo una reazione.' },
        nubeFitta: { nome: 'Nube fitta', testo: 'Nube di spore lascia {dopo} spore invece di {prima}.' },
        raccoltoParco: { nome: 'Lasciane un po\'', testo: 'Raccolto lascia fino a {dopo} spore sul nemico.' },
        sporeTante: { nome: 'Terreno fertile', testo: 'Fino a {dopo} spore su ogni nemico invece di {prima}.' },
        epidemiaPiena: { nome: 'Contagio pieno', testo: 'Epidemia lascia {dopo} spore invece di {prima}.' },
        radunoStretto: { nome: 'Mandria stretta', testo: 'Raduno ritarda anche i nemici di un quarto di turno.' },
        sfondamentoLungo: { nome: 'Breccia aperta', testo: 'Sfondamento dura {dopo} azioni invece di {prima}.' },
        oltreCento: { nome: 'Oltre il cento', testo: 'Ogni punto di critico sopra il 100% vale {dopo} di danno critico invece di {prima}.' },
        caricaTrascina: { nome: 'Dietro di me!', testo: 'Dopo Carica gli altri partono da +40% danni invece di +30%.' },
      },
      traccia: { nome: 'Traccia', testo: 'Un colpo lascia il suo elemento sul nemico. Un colpo di un altro elemento la consuma e fa scattare una reazione.' },
      risonanza: { nome: 'Risonanza', testo: '+1 per ogni reazione diversa da quella prima. Ripetendola si azzera. A {massimo}, la prossima reazione vale x{molt}, poi si riparte da zero.' },
      reazioni: {
        vapore:      { nome: 'Vapore', testo: '{percento}% dell\'attacco in danni a ogni nemico colpito che aveva la traccia.' },
        detonazione: { nome: 'Detonazione', testo: '{percento}% dell\'attacco in danni a tutti i nemici.' },
        rogo:        { nome: 'Rogo', testo: '{percento}% dell\'attacco in danni all\'inizio dei prossimi {turni} turni di ogni nemico colpito che aveva la traccia.' },
        conduzione:  { nome: 'Conduzione', testo: '{percento}% dell\'attacco in danni al nemico colpito e a tutti quelli con una traccia.' },
        fioritura:   { nome: 'Fioritura', testo: 'Cura tutti del {percento}% della loro vita.' },
        corrosione:  { nome: 'Corrosione', testo: 'Toglie il {percento}% di difesa per {turni} turni a ogni nemico colpito che aveva la traccia, anche sotto zero.' },
      },
      buff: {
        catalizzatore: { nome: 'Catalizzatore', testo: 'Le reazioni fanno +{percentoBonus}% danni.' },
        ariaCarica:    { nome: 'Aria carica', testo: 'Ogni nemico inizia lo scontro con una traccia a caso.' },
        accordo:       { nome: 'Accordo iniziale', testo: 'Ogni scontro inizia con {livelli} Risonanza.' },
        crescendo:     { nome: 'Crescendo', testo: 'Quando la Risonanza è piena: punti +{punti}.' },
        linfa:         { nome: 'Linfa', testo: 'Ogni reazione cura di {cura} l\'alleato più ferito.' },
        conduttore:    { nome: 'Filo scoperto', testo: 'Chi innesca una reazione guadagna {energia} energia.' },
        cassaArmonica: { nome: 'Cassa armonica', testo: 'A Risonanza piena, la prossima reazione vale x{molt}.' },
      },
    },
    skill: {
      fendente:      { nome: 'Fendente', testo: '{danno} danni.' },
      affondo:       { nome: 'Affondo', testo: '{danno} danni, x{moltMarchiato} se è marchiato. Consuma 1 marchio.',
                       testoNodo: '{danno} danni, x{moltMarchiato} con 1 marchio. Se uccide: punti +{punti}.' },
      spazzata:      { nome: 'Spazzata', testo: '{danno} danni a tutti e li sbilancia: il prossimo colpo di {lei} su ognuno fa x{moltSbilanciato}.',
                       testoNodo: '{danno} danni a tutti. I prossimi {colpi} colpi di {lei} su ognuno fanno x{moltSbilanciato}.' },
      freccia:       { nome: 'Freccia', testo: '{danno} danni.', testoNodo: '{danno} danni. Se sbilanciato: punti +{punti}.' },
      marchio:       { nome: 'Marchio', testo: '{danno} danni e marchia il bersaglio. Se muore, marchia un altro nemico.', testoNodo: '{danno} danni e marchia il bersaglio {usi} volte. Se muore, marchia un altro nemico.' },
      frecciaGelida: { nome: 'Freccia gelida', testo: '{danno} danni. Ritarda il suo turno e lo raffredda.', testoNodo: '{danno} danni. Ritarda molto il suo turno e lo raffredda di più.' },
      luce:          { nome: 'Luce', testo: '{danno} danni. Cura di {cura} l\'alleato più ferito.',
                       testoNodo: '{danno} danni. Cura di {cura} i {alleati} alleati più feriti.' },
      cura:          { nome: 'Cura', testo: 'Cura un alleato di {cura}, o {curaGrave} sotto il {percentoSoglia}% di vita.',
                       testoNodo: 'Cura un alleato di {cura}. Sotto il {percentoSoglia}%: {curaGrave} e punti +{punti}.' },
      benedizione:   { nome: 'Benedizione', testo: 'Un alleato: +{percento}% danni alla prossima mossa o ulti.',
                       testoNodo: 'Un alleato: +{percento}% danni alle prossime {colpi} mosse o ulti.',
                       testoAnticipo: 'Un alleato agisce subito dopo di lei, con +{percento}% danni alle prossime {colpi} mosse o ulti.',
                       testoPatto: 'Un alleato agisce subito: +{percento}% per {colpi} mosse. Lei paga {paga}, un nemico ha −{difesa}% difesa per {turni} turni.' },
      pugno:         { nome: 'Pugno', testo: '{danno} danni.', testoNodo: '{danno} danni. Ritarda un po\' il suo turno.' },
      provocazione:  { nome: 'Provocazione', testo: 'Fino al suo prossimo turno i colpi a bersaglio singolo vanno su di lui e subisce il {percentoRiduce}% di danni in meno.',
                       testoNodo: 'Fino al suo prossimo turno i colpi singoli vanno su di lui e subisce il {percentoRiduce}% di danni in meno. Granito +{colpi}.' },
      granito:       { nome: 'Granito', testo: 'Prossimi {colpi} colpi su di lui: il {percento}% torna a chi attacca, lui subisce il resto.',
                       testoNodo: 'Prossimi {colpi} colpi su di lui: il {percento}% torna a chi attacca, lui subisce il resto.' },
      doppiaLama:    { nome: 'Doppia lama', testo: '{danno} danni.' },
      unoDue:        { nome: 'Uno-due', testo: '{danno} danni, poi colpisce subito anche {compagno}: {dannoInsieme} danni.',
                       testoNodo: '{danno} danni, poi colpisce subito anche {compagno}: {dannoInsieme} danni e lo sbilancia.' },
      agguato:       { nome: 'Agguato', testo: 'Prossimi {colpi} colpi su {compagno}: −{percento}% danni, e lei risponde fuori turno con +{percentoCerto}% di critico.',
                       testoNodo: 'Prossimi {colpi} colpi su {compagno}: −{percento}% danni, e lei risponde fuori turno con +{percentoCerto}% di critico.' },
      palata:        { nome: 'Palata', testo: '{danno} danni e {braci} brace: {dannoBrace} danni a ogni turno, poi si spegne.',
                       testoNodo: '{danno} danni e {braci} brace ({dannoBrace} danni a ogni turno), +{piu} se marchiato.' },
      spargiBraci:   { nome: 'Spargi braci', testo: '{braci} braci su ogni nemico. Niente schegge dal vetro.',
                       testoNodo: '{braciNodo} braci su ogni nemico. Niente schegge dal vetro.' },
      fiammata:      { nome: 'Fiammata', testo: '{danno} danni, e le sue braci bruciano subito, x{soffia}, senza spegnersi.' },
      stiletto:      { nome: 'Stiletto', testo: '{danno} danni.' },
      parata:        { nome: 'Parata', testo: 'Scegli un alleato o lui stesso: il prossimo colpo lo prende lui, e tu provi a pararlo.' },
      colpoDiGrazia: { nome: 'Esecuzione', testo: '{danno} danni: +{percento}% per ogni Filo che ha ({filo}/{massimoFilo}). Li consuma tutti.' },
      rintocco: { nome: 'Rintocco', testo: '{danno} danni, e il bersaglio agisce più tardi. L\'alleato più ferito recupera {cura} vita.', testoNodo: '{danno} danni, e il bersaglio agisce molto più tardi. L\'alleato più ferito recupera {cura} vita.' },
      veglia: { nome: 'Veglia nera', testo: 'Tutta la squadra recupera {cura} vita a testa e perde {strati} strati di cerone.', testoNodo: 'Tutta la squadra recupera {cura} vita a testa e perde {strati} strati di cerone. Se qualcuno stava per cadere: punti +{punti}.' },
      fossa: { nome: 'Fossa comune', testo: 'Trascina insieme i nemici: fino al suo prossimo turno gli attacchi su uno solo li colpiscono tutti. Li ritarda e li maledice: −{difesa}% difesa per {turni} turni, squadra benedetta +{percento}%. Non due volte di fila.', testoNodo: 'Trascina insieme i nemici: fino al suo prossimo turno gli attacchi su uno solo li colpiscono tutti. Li ritarda e li maledice: −{difesa}% difesa per {turni} turni, squadra benedetta +{percento}%. Non due volte di fila.' },
    },
    passive: {
      guardia:   { nome: 'Guardia', testo: 'Subisce lui il primo colpo diretto a {lei}. Si ricarica al suo turno.',
                   testoNodo: 'Subisce lui i primi {colpi} colpi diretti a {lei}. Si ricarica al suo turno.' },
      copertura: { nome: 'Copertura', testo: 'Una volta per turno risponde a un colpo su {lui} con {danno} danni.',
                   testoNodo: 'Fino a {colpi} volte per turno risponde a un colpo su {lui} con {danno} danni.' },
      grazia:    { nome: 'Grazia', testo: 'Le sue cure oltre la vita massima diventano scudo, fino a {massimo}.' },
      spigoli:   { nome: 'Spigoli', testo: 'Il {percento}% di ogni colpo che subisce torna a chi attacca. Con Granito vale Granito.' },
      fuoriTurno: { nome: 'Fuori turno', testo: 'Quando un nemico colpisce {compagno}, lei lo colpisce subito: {danno} danni. Fino a {colpi} volte, si ricarica al suo turno.',
                    testoNodo: 'Quando un nemico colpisce {compagno}, lei lo colpisce subito: {danno} danni. Fino a {colpi} volte, si ricarica al suo turno.' },
      soffiaFuoco: { nome: 'Soffietto', testo: 'Ogni combo di {lui} e {lei}: +{braci} brace al nemico colpito.' },
      sangueFreddo: { nome: 'Sangue freddo', testo: 'Una parata perfetta dà {perfetta} Filo, un blocco {blocco}. Al massimo {massimo}, fino a fine scontro.' },
      cordoglio: { nome: 'La via errata', testo: 'Quando maledice, la squadra è benedetta: prossimo attacco +{percento}%. I nemici maledetti fanno −{fiacca}% danni. Ogni sua cura: −{pallore}% vita massima, +{pallore}% attacco e difesa.',
                     testoNodo: 'Quando maledice, la squadra è benedetta: prossimi {colpi} attacchi +{percento}%. I nemici maledetti fanno −{fiacca}% danni. Ogni sua cura: −{pallore}% vita massima, +{pallore}% attacco e difesa.' },
    },
    sinergie: {
      pietraRovente: { nome: 'Pietra rovente', testo: 'Chi colpisce {pietra} si prende {braci} brace. Ogni brace toglie ai colpi contro tutti il {percento}%, non il {percentoPrima}%.' },
      dietroRoccia:  { nome: 'Dietro la roccia', testo: 'Quando {assassino} para un colpo contro tutti, ripara tutta la squadra: parata perfetta, nessun danno; blocco, gli altri ne prendono il {percentoBlocco}%.' },
    },
    ulti: { fuocoIncrociato: { nome: 'Fuoco incrociato', testo: '{danno} danni a un marchiato, in qualsiasi momento. Consuma 1 marchio e tutta l\'Intesa.',
                               testoNodo: '{danno} danni a un marchiato (+{percento}% a Intesa piena), sempre. Usa 1 marchio e tutta l\'Intesa.' },
            tempesta: { nome: 'Tempesta d\'acciaio', breve: 'Tempesta', testo: '{danno} danni a tutti i nemici, e li marchia. Non serve un marchio. Consuma tutta l\'Intesa.' },
            schiena:  { nome: 'Schiena contro schiena', breve: 'Schiena', testo: 'Per {colpi} attacchi nemici la squadra subisce −{percento}% e voi due rispondete: {danno} danni. Intanto niente energia.' },
            adesso:   { nome: 'Ora o mai più', testo: '{lui} e {lei} agiscono subito, prima di tutti gli altri. L\'Intesa resta.' },
            alba:  { nome: 'Alba', testo: 'Cura tutti del {percento}%, benedice {lui} e {lei}, rialza i caduti al {percentoRialza}%, una volta a testa per scontro.' },
            frana: { nome: 'Frana', testo: '{danno} danni a tutti e li sbilancia. Fino al suo turno attira i colpi singoli e subisce il {percentoRiduce}% in meno.' },
            toccaAMe: { nome: 'Tocca a me', testo: 'Le prossime {colpi} volte che la mossa di un alleato colpisce, colpisce anche lei: {danno} danni ognuna.' },
            divampa: { nome: 'Divampa', testo: '{danno} danni e {braci} braci a tutti i nemici, e tutte le loro braci bruciano subito.' },
            ilConto: { nome: 'Il conto', testo: 'Ogni 1% di vita persa dalla squadra vale {perPunto} danni puri a tutti i nemici. Da {minimo} a {tetto}. Adesso: {danno}.',
                       testoNodo: 'Ogni 1% di vita persa dalla squadra vale {perPunto} danni puri a tutti i nemici. Da {minimo} in su. Adesso: {danno}.' },
            bottaERisposta: { nome: 'Botta e risposta', testo: '{colpi} colpi, un nemico dopo l\'altro dal più sano: {danno} danni ognuno. Se è solo li prende tutti. Consuma tutta l\'Intesa.' },
            tuttoONiente: { nome: 'Tutto o niente', testo: '{danno} danni a un nemico, senza marchio. Spende tutti i punti abilità: {ognuno} danni ognuno. Consuma tutta l\'Intesa.' },
            promessa: { nome: 'Promessa da bambini', breve: 'Promessa', testo: 'Per {turni} turni l\'altro è in panchina. {compagno} ha il {percento}% delle sue statistiche, le sue mosse e attira {colpi} colpi. Poi: Promessa mantenuta.' },
            mantenuta: { nome: 'Promessa mantenuta', breve: 'Mantenuta', testo: '{danno} danni a un nemico, {pieno} se è marchiato e l\'Intesa è al massimo. +{percentoCerto}% di critico. Consuma tutta l\'Intesa.' },
            vespro: { nome: 'Vespro', testo: 'Dà a tutti uno scudo pari al {percentoScudo}% della loro vita.' },
            litania: { nome: 'Litania', testo: 'Benedice tutta la squadra: +{percentoBenedice}% alla prossima mossa d\'attacco. Dà {punti} punti abilità.' },
            pelleDiPietra: { nome: 'Pelle di pietra', testo: 'Tutti ricevono Granito: il prossimo colpo su ognuno fa il {percentoPara}% in meno, e quella parte torna a chi l\'ha dato.' },
            scossa: { nome: 'Scossa', testo: '{danno} danni a tutti i nemici, e ognuno perde il {percentoStordisce}% di un turno.' },
            polliceVerso: { nome: 'Pollice verso', testo: '{danno} danni a un nemico. Sotto il {percentoSotto}% di vita, {volte} volte tanto.' },
            nessunoPassa: { nome: 'Nessuno passa', testo: 'Risponde ai prossimi {colpi} attacchi nemici, chiunque colpiscano: {percentoSmorza}% di danni in meno e {danno} indietro.' },
            catasta: { nome: 'Catasta', testo: '{danno} danni a un nemico. Ogni brace in campo ne aggiunge {ognuna}, poi si spengono tutte.' },
            terraBruciata: { nome: 'Terra bruciata', testo: 'Tutti i nemici arrivano a {massimoBraci} braci, e per {turni} suoi turni le braci non si spengono.' },
            lamaNelBuio: { nome: 'Lama nel buio', breve: 'Lama', testo: '{danno} danni a un nemico, con +{percentoCerto}% di critico.' },
            fiancoVuoto: { nome: 'Il fianco vuoto', breve: 'Fianco vuoto', testo: '{danno} danni a tutti i nemici, e li marchia: senza nessuno accanto, {lui} si marchia i nemici da solo.' },
            ancoraInPiedi: { nome: 'Ancora in piedi', breve: 'In piedi', testo: '{danno} danni a un nemico. Più vita ha perso {lui}, più fa male: fino a {pieno} quando è quasi a terra.' },
            chiResta: { nome: 'Chi resta', testo: 'Dà a tutti uno scudo pari al {percentoScudo}% della loro vita. I prossimi {colpi} colpi singoli vanno su {lui}.' },
            frecciaPerDue: { nome: 'Una freccia per due', breve: 'Freccia per due', testo: '{danno} danni a un nemico, {pieno} se è marchiato. Consuma 1 marchio.' },
            unaDopoLaltra: { nome: 'Una dopo l\'altra', testo: '{danno} danni a un nemico. Se cade, o perde una barra di vita, un\'altra freccia colpisce il più debole. Al massimo altre {colpi}.' },
            fiatoSospeso: { nome: 'Fiato sospeso', testo: '{lei} agisce subito e il suo prossimo attacco è un critico sicuro, con +{piuForte}% di danni. Dà {punti} punti abilità.' },
            manoLesta: { nome: 'Mano lesta', testo: 'Il Filo arriva a {filo} e agisce subito.' },
            santuario: { nome: 'Santuario', testo: 'Cura tutti del {percento}%, rialza al {percentoRialza}%, una volta a testa per scontro. Granito a tutti: prossimo colpo −{percentoPara}%, e quella parte torna.' },
            fuocoSacro: { nome: 'Fuoco sacro', testo: '{danno} danni e {braci} braci a tutti i nemici. Tutti recuperano il {percentoRisana}% della vita.' },
            testuggine: { nome: 'Testuggine', testo: '{danno} danni a tutti, e sbilancia. {pietra} attira i colpi singoli fino al suo turno; {gladiatrice} risponde a {colpi} attacchi: −{percentoSmorza}%, {risposta} indietro.' },
            fumoECenere: { nome: 'Fumo e cenere', testo: 'Tutti i nemici prendono {braci} braci e perdono il {percentoStordisce}% di un turno. Il Filo di {assassino} arriva a {filo}, punti abilità +{punti}.' },
            danzaDiLame: { nome: 'Danza di lame', testo: '{colpi} colpi, uno a testa, da un nemico all\'altro: {uno} danni lei, {due} lui, +{percentoCerto}% di critico. Un nemico solo li prende tutti.' },
            requiem: { nome: 'Requiem', testo: 'Cura tutti del {percento}% e maledice i nemici. Rialza chi è a terra al {percentoRialza}%, ogni volta, da non morto: −{percentoTolta}% vita massima, niente benedizioni.' },
            bloodCurse: { nome: 'Blood Curse', testo: 'Per {turni} turni i colpi della squadra fanno un altro {percentoSangue}% di danno puro in {dura} turni del nemico. Si sommano. I nemici oscuri sono immuni.' },
            ultimoSaluto: { nome: 'Ultimo saluto', testo: '{uno} danni lei, {due} lui, a tutti: +{percentoCerto}% di critico. Perdono il {percentoStordisce}% di un turno e sono maledetti. La squadra si cura del {percentoRisana}%, il Filo di {assassino} va a {filo}.' } },
    nemici: {
      scheletro: { nome: 'Scheletro', breve: 'Schel.' },
      arciere:   { nome: 'Arciere', breve: 'Arciere' },
      bruto:     { nome: 'Bruto', breve: 'Bruto' },
      spettro:   { nome: 'Spettro', breve: 'Spettro' },
      negromante: { nome: 'Negromante', breve: 'Negr.' },
      portabara: { nome: 'Portabara', breve: 'Portab.' },
      guardiano: { nome: 'Guardiano della Cripta', breve: 'Guard.' },
      re:        { nome: 'Re della Cripta', breve: 'Re' },
      automa: { nome: 'Automa', breve: 'Automa' },
      scintilla: { nome: 'Scintillante', breve: 'Scint.' },
      mantice: { nome: 'Mantice', breve: 'Mantice' },
      martello: { nome: 'Martellatore', breve: 'Mart.' },
      fornace: { nome: 'Fornace', breve: 'Forn.' },
      oliatrice: { nome: 'Oliatrice', breve: 'Oliat.' },
      incudine: { nome: 'Incudine', breve: 'Incud.' },
      polveriera: { nome: 'Polveriera', breve: 'Polver.' },
      capomastro: { nome: 'Capomastro', breve: 'Capom.' },
      colosso: { nome: 'Colosso di ferro', breve: 'Colosso' },
      gladiatore: { nome: 'Gladiatore', breve: 'Glad.' },
      reziario: { nome: 'Reziario', breve: 'Rez.' },
      leonessa: { nome: 'Leonessa', breve: 'Leon.' },
      araldo: { nome: 'Araldo', breve: 'Araldo' },
      mirmillone: { nome: 'Mirmillone', breve: 'Mirm.' },
      medica: { nome: 'Medica dell\'arena', breve: 'Medica' },
      mangiafuoco: { nome: 'Mangiafuoco', breve: 'Mangiaf.' },
      scudiera: { nome: 'Scudiera', breve: 'Scud.' },
      beniamino: { nome: 'Beniamino', breve: 'Benia.' },
      campionessa: { nome: 'La Campionessa', breve: 'Camp.' },
      paggio: { nome: 'Paggio di vetro', breve: 'Paggio' },
      lanciere: { nome: 'Lanciere di vetro', breve: 'Lanc.' },
      specchiera: { nome: 'Specchiera', breve: 'Specch.' },
      vetraia: { nome: 'Vetraia', breve: 'Vetraia' },
      armatura: { nome: 'Armatura vuota', breve: 'Armat.' },
      coppiera: { nome: 'Coppiera', breve: 'Coppiera' },
      damigella: { nome: 'Damigella', breve: 'Damig.' },
      mastro: { nome: 'Mastro Vetraio', breve: 'Mastro' },
      regina: { nome: 'La Regina di vetro', breve: 'Regina' },
      apprendista: { nome: 'Apprendista', breve: 'Appr.' },
      cometa: { nome: 'Cometa', breve: 'Cometa' },
      guardastelle: { nome: 'Guardastelle', breve: 'Guard.' },
      lustralenti: { nome: 'Lustralenti', breve: 'Lustra.' },
      astrolabio: { nome: 'Astrolabio', breve: 'Astrol.' },
      lunaria: { nome: 'Lunaria', breve: 'Lunaria' },
      planetario: { nome: 'Planetario', breve: 'Planet.' },
      orologiaio: { nome: 'L\'Orologiaio', breve: 'Orolog.' },
      astronoma: { nome: 'L\'Astronoma', breve: 'Astron.' },
      comparsa: { nome: 'Comparsa', breve: 'Compar.' },
      maschera: { nome: 'Maschera', breve: 'Masch.' },
      truccatrice: { nome: 'Truccatrice', breve: 'Trucc.' },
      macchinista: { nome: 'Macchinista', breve: 'Macch.' },
      schermidore: { nome: 'Schermidore', breve: 'Scherm.' },
      rammendatrice: { nome: 'Rammendatrice', breve: 'Ramm.' },
      buttafuori: { nome: 'Buttafuori', breve: 'Buttaf.' },
      prestigiatore: { nome: 'Prestigiatore', breve: 'Prestig.' },
      suggeritore: { nome: 'Il Suggeritore', breve: 'Sugger.' },
      impresario: { nome: 'L\'Impresario', breve: 'Impres.' },
      giurato: { nome: 'Giurato', breve: 'Giurato' },
      usciere: { nome: 'Usciere', breve: 'Usciere' },
      testimone: { nome: 'Testimone', breve: 'Testim.' },
      scrivano: { nome: 'Scrivano', breve: 'Scriv.' },
      boia: { nome: 'Boia', breve: 'Boia' },
      garante: { nome: 'Garante', breve: 'Garante' },
      gendarme: { nome: 'Gendarme', breve: 'Gend.' },
      avvocato: { nome: 'L\'Avvocato', breve: 'Avvoc.' },
      giudice: { nome: 'Il Giudice', breve: 'Giudice' },
      girasole: { nome: 'Girasole Rovente', breve: 'Giras.' },
      vespa: { nome: 'Vespa d\'Ambra', breve: 'Vespa' },
      rovo: { nome: 'Rovo Vivo', breve: 'Rovo' },
      nutrice: { nome: 'Ape nutrice', breve: 'Nutrice' },
      zucca: { nome: 'Zucca', breve: 'Zucca' },
      pupazzo: { nome: 'Pupazzo di Neve', breve: 'Pupazzo' },
      ghiacciolo: { nome: 'Ghiacciolo', breve: 'Ghiacc.' },
      lupo: { nome: 'Lupo di Brina', breve: 'Lupo' },
      civetta: { nome: 'Civetta delle nevi', breve: 'Civetta' },
      spaventapasseri: { nome: 'Lo Spaventapasseri', breve: 'Spavent.' },
      orso: { nome: 'L\'Orso d\'Inverno', breve: 'Orso' },
      giardiniera: { nome: 'La Giardiniera', breve: 'Giardin.' },
      secchio: { nome: 'Secchio Vagante', breve: 'Secchio' },
      corda: { nome: 'Corda Bagnata', breve: 'Corda' },
      rospo: { nome: 'Rospo Vecchio', breve: 'Rospo' },
      annegato: { nome: 'Desiderio Annegato', breve: 'Annegato' },
      monetine: { nome: 'Monetine', breve: 'Monetine' },
      anguilla: { nome: 'Anguilla Cieca', breve: 'Anguilla' },
      sanguisuga: { nome: 'Sanguisuga', breve: 'Sangui.' },
      lanterna: { nome: 'Lanterna annegata', breve: 'Lanterna' },
      verricello: { nome: 'Il Verricello', breve: 'Verric.' },
      riflesso: { nome: 'Il Riflesso', breve: 'Riflesso' },
      custode: { nome: 'La Custode del Pozzo', breve: 'Custode' },
      vicino: { nome: 'Vicino Gentile', breve: 'Vicino' },
      lampionaio: { nome: 'Lampionaio', breve: 'Lampion.' },
      fornaia: { nome: 'Fornaia Sorridente', breve: 'Fornaia' },
      oste: { nome: 'Oste Generoso', breve: 'Oste' },
      sarta: { nome: 'Sarta Premurosa', breve: 'Sarta' },
      postino: { nome: 'Il Postino', breve: 'Postino' },
      padrona: { nome: 'La Padrona di casa', breve: 'Padrona' },
      becchino: { nome: 'Il becchino', breve: 'Becchino' },
      preso: { nome: 'Alleato preso', breve: 'Preso' },
      randagio: { nome: 'Randagio', breve: 'Randag.' },
      caprone: { nome: 'Caprone', breve: 'Capr.' },
      gazza: { nome: 'Gazza ladra', breve: 'Gazza' },
    },
    azioniNemici: { provoca: 'Provoca', oliata: 'Oliata', miccia: 'Accende la miccia', scoppio: 'Scoppia', fasciatura: 'Fasciatura', fiatoFuoco: 'Fiato di fuoco', copreTutti: 'Copre tutti', calice: 'Calice', stoccata: 'Stoccata',
                    chiaroDiLuna: 'Chiaro di luna', rammendo: 'Rammendo', giocoCarte: 'Gioco di carte', cauzione: 'Libera {chi}', garanzia: 'Garanzia', pappaReale: 'Pappa reale', piumino: 'Piumino', suzione: 'Suzione', lume: 'Lume',
                    attacco: 'Attacco', tiro: 'Tiro', carica: 'Si carica', colpoCaricato: 'Colpo devastante',
                    scrive: 'Scrive un nome', scriveDue: 'Scrive due nomi', badilata: 'Badilata', palata: 'Terra addosso',
                    mazzata: 'Mazzata', evoca: 'Evoca {chi}', evocaDue: 'Evoca {chi} ×2', evocaNegromante: 'Evoca {chi}', furto: 'Ruba 1 punto', cura: 'Cura {chi}',
                    soffio: 'Attizza gli altri', attizza: 'Colpo rovente', vampata: 'Vampata', eruzione: 'Eruzione', evocaAutoma: 'Evoca {chi}',
                    acclama: 'Si fa acclamare', aizza: 'Aizza il pubblico', rete: 'Lancio della rete', balzo: 'Balzo', bordata: 'Gran colpo', sfida: 'Sfida', duello: 'Duello', annuncio: 'Chiede il verdetto', verdetto: 'Verdetto',
                    affondoVetro: 'Lancia di vetro', lancioSchegge: 'Lancio di schegge', salda: 'Salda il vetro', rifonde: 'Rifonde il vetro', pioggiaVetro: 'Pioggia di vetro', colpoRegina: 'Colpo regale',
                    raggio: 'Raggio di luce', rintocco: 'Rintocco', rialza: 'Rialza gli scudi', rialzaSe: 'Rialza lo scudo', pioggiaStelle: 'Stelle cadenti',
                    inPosa: 'Si mette in posa', posaTrucco: 'Si mette in posa', ritocco: 'Ritocco', colpoTruccato: 'Colpo di trucco', cipria: 'Piumino di cipria', riflettore: 'Accende il riflettore', saccoSabbia: 'Sacco di sabbia', scenaMadre: 'Scena madre',
                    accusa: 'Accusa', accusaTutti: 'Accusa tutti', richiamoOrdine: 'Richiamo all\'ordine', mannaia: 'Mannaia', arringa: 'Arringa', obiezione: 'Obiezione', sentenza: 'Sentenza', condannaFinale: 'Condanna finale', riscrive: 'Riscrive la legge',
                    lingua: 'Lingua lunga', morsoCieco: 'Morso cieco', gancio: 'Gancio', arpione: 'Arpione', stretta: 'Groviglio', monetaRovente: 'Moneta rovente', riverbero: 'Riverbero', gorgo: 'Gorgo',
                    pioggiaMonete: 'Pioggia di monete', strattone: 'Strattone', spruzzo: 'Spruzzo', piena: 'Piena', evocaMonete: 'Fa cadere {chi}',
                    spine: 'Spine', canicola: 'Canicola', pallaNeve: 'Palla di neve', grandine: 'Grandinata', gelata: 'Gelata', falciata: 'Falciata', potatura: 'Potatura', evocaVespa: 'Chiama {chi}', semina: 'Semina {chi}', prende: 'Prende uno di voi', prendeDue: 'Prende due di voi', leonesse: 'Chiama 4 Leonesse', leonessePozzo: 'Chiama 4 Leonesse', richiamaSpaventapasseri: 'Richiama {chi}', richiamaRiflesso: 'Richiama {chi}', richiamaVerricello: 'Richiama {chi}',
                    morso: 'Morso', beccata: 'Beccata', testata: 'Testatina', incornata: 'Carica a testa bassa', saluto: 'Buonasera', strettaMano: 'Stretta di mano', tortaCalda: 'Torta ancora calda', lampioneAcceso: 'Accende tutti i lampioni', spegneLuce: 'Spegne la luce', paneFresco: 'Pane fresco per {chi}', palaForno: 'Pala del forno', offreLui: 'Offre la casa', contoSalato: 'Conto salato', brindisi: 'Brindisi a voi', agoFilo: 'Ago e filo', prendeMisure: 'Prende le misure',
                    raccomandata: 'Raccomandata', cartoline: 'Cartoline per tutti', avvisoMora: 'Avviso di mora', pacco: 'Pacco pesante', letteraNera: 'Lettera listata a lutto', mestolo: 'Mestolo', zuppa: 'Zuppa bollente', sediaVuota: 'La sedia vuota', coltelloTorta: 'Coltello della torta', carezza: 'Carezza', ultiRubata: 'La vostra ulti', siRiposa: 'Riposa al posto vostro',
                    bruca: 'Bruca', luccichio: 'Perde qualcosa' },
    risposte: { contrattacco: 'Contrattacco', copertura: 'Copertura', schiena: 'Schiena contro schiena', fuoriTurno: 'Fuori turno', insieme: 'Uno-due', raffica: 'Tocca a me', tuono: 'Tuono', prosegue: 'Una dopo l\'altra' },
    buff: {
      incendio:       { nome: 'Scintilla', testo: 'I critici incendiano il bersaglio: {fuocoDanno} danni a inizio turno, per {fuocoDurata} turni.' },
      esplosione:     { nome: 'Pira', testo: 'I nemici in fiamme esplodono quando muoiono: {danno} danni a tutti gli altri.' },
      doppioMarchio:  { nome: 'Doppio marchio', testo: 'Marchio colpisce anche un secondo nemico.' },
      puntoMarchiato: { nome: 'Preda facile', testo: 'Uccidere un marchiato restituisce punti abilità: {punti}.' },
      baseTotale:     { nome: 'A mani vuote', testo: 'Se finisci il turno con 0 punti, il prossimo attacco base colpisce tutti.' },
      geloCarica:     { nome: 'Gelo spezzante', testo: 'Freccia gelida infligge danno x{molt} a chi sta caricando.' },
      contrattacco:   { nome: 'Scudo e lama', testo: 'Quando {lui} protegge {lei}, contrattacca con x{molt} attacco.' },
      curaCombinata:  { nome: 'Fuoco che cura', testo: 'La ulti di {lui} e {lei} li cura di {cura}.' },
      piuCritico:     { nome: 'Occhio fino', testo: '+{percento}% di probabilità di critico.' },
      piuPunti:       { nome: 'Riserva', testo: '+{punti} al massimo di punti abilità.' },
      baluardo:       { nome: 'Baluardo', testo: 'Quando {lui} protegge {lei}, subisce danni x{molt}.' },
      frecceFuoco:    { nome: 'Frecce di fuoco', testo: 'Le frecce di Copertura incendiano il bersaglio: {fuocoDanno} danni a inizio turno, per {fuocoDurata} turni.' },
      spazzataForte:  { nome: 'Mietitura', testo: 'Spazzata infligge danno x{molt} ai marchiati, senza consumare il marchio.' },
      criticoEnergia: { nome: 'Adrenalina', testo: 'I critici danno {energia} energia.' },
      ultiEco:        { nome: 'Eco', testo: 'Se la ulti di {lui} e {lei} uccide, recuperi {energia} energia.' },
      cenere:         { nome: 'Cenere calda', testo: 'Quando muore un nemico in fiamme, {lui} e {lei} recuperano {cura} di vita.' },
      intesaIniziale: { nome: 'A tempo', testo: 'Ogni scontro inizia con {livelli} livelli di Intesa.' },
      comboCura:      { nome: 'Fianco a fianco', testo: 'Ogni combo cura {lui} e {lei} di {cura}.' },
      scudoSpine:     { nome: 'Luce riflessa', testo: 'Quando uno scudo assorbe un colpo, chi attacca subisce {danno} danni.' },
      scudoForza:     { nome: 'Incrollabili', testo: 'Chi ha uno scudo fa +{percentoBonus}% danni con le sue mosse.' },
      benedizioneEnergia: { nome: 'Preghiera esaudita', testo: 'Ogni mossa o ulti benedetta dà {energia} energia.' },
      schegge:        { nome: 'Schegge', testo: 'I danni che {pietra} riflette colpiscono anche tutti gli altri nemici, x{molt}.' },
      calamita:       { nome: 'Venite qui', testo: 'Ogni colpo che {pietra} attira con Provocazione dà {energia} energia.' },
      giaPronto:      { nome: 'Già in piedi', testo: '{pietra} comincia ogni scontro con Granito pronto per {colpi} colpi.' },
      lameLarghe:     { nome: 'Lame larghe', testo: 'I colpi fuori turno di {gladiatrice} prendono anche tutti gli altri nemici, x{molt}.' },
      tiCopro:        { nome: 'Ti copro io', testo: 'A ogni colpo fuori turno di {gladiatrice}, {pietra} recupera {cura} vita. Senza di lui, la recupera {lui}.' },
      tempismo:       { nome: 'Tempismo', testo: 'Ogni colpo fuori turno di {gladiatrice} dà {energia} energia.' },
      propagazione:   { nome: 'Passaparola', testo: 'Quando muore un nemico con delle braci, saltano su quello con più vita.' },
      carboneBuono:   { nome: 'Carbone buono', testo: 'Le braci fanno +{percentoBonus}% danni.' },
      tiraggio:       { nome: 'Buon tiraggio', testo: 'Ogni Fiammata dà {energia} energia.' },
      puntoParata:    { nome: 'Bei riflessi', testo: 'Una parata perfetta dà punti abilità: {punti}.' },
      fiducia:        { nome: 'Fiducia cieca', testo: 'Una parata perfetta che protegge {lui} o {lei} dà +{livelli} Intesa.' },
      rimpallo:       { nome: 'Rimpallo', testo: 'I danni che una parata perfetta rimanda colpiscono anche tutti gli altri nemici, x{molt}.' },
      terraSmossa:    { nome: 'Terra smossa', testo: 'I nemici maledetti subiscono +{percentoBonus}% danni da ogni attacco.' },
      campanaMorto:   { nome: 'Campana a morto', testo: 'Ogni Fossa comune dà {energia} energia a {lui} e {lei}.' },
      ossaLeggere:    { nome: 'Ossa leggere', testo: 'I non morti fanno +{percentoBonus}% danni.' },
      chocTermico:    { nome: 'Choc termico', testo: 'Freccia gelida fa +{percentoBonus}% danni per ogni livello di calore che toglie.' },
      fusione:        { nome: 'Punto di fusione', testo: 'I nemici con il calore al massimo subiscono danni x{subiti} invece di x{incandescente}.' },
      tempra:         { nome: 'Tempra', testo: 'Il danno in più che il calore dà ai nemici è x{molt}.' },
      scorie:         { nome: 'Scorie', testo: 'Quando muore un nemico caldo, tutti gli altri subiscono {danno} danni per livello di calore.' },
      vapore:         { nome: 'Vapore curativo', testo: 'Freccia gelida cura l\'alleato più ferito di {cura} per ogni livello di calore che toglie.' },
      beniamini:      { nome: 'Beniamini', testo: 'Ogni scontro nell\'Arena comincia con il favore più alto di {livelli}.' },
      colpoDiScena:   { nome: 'Colpo di scena', testo: 'Un solo colpo che toglie almeno il {percentoParte}% della vita massima di un nemico dà +{favore} favore.' },
      facciaTosta:    { nome: 'Faccia tosta', testo: 'Quando il favore è sotto zero, il danno in più che dà ai nemici è x{molt}.' },
      bis:            { nome: 'Bis', testo: 'Dopo un\'Ovazione, il prossimo attacco base colpisce tutti con danno x{molt}.' },
      fioriInCampo:   { nome: 'Fiori in campo', testo: 'Ogni volta che il favore sale, l\'alleato più ferito recupera {cura} vita.' },
      crepa:          { nome: 'Crepa', testo: 'I colpi normali fanno il {percentoSubiti}% del danno attraverso il vetro.' },
      pioggiaSchegge: { nome: 'Pioggia di schegge', testo: 'Ogni vetro rotto fa {danno} danni a tutti gli altri nemici.' },
      puntoDebole:    { nome: 'Punto debole', testo: 'Chi resta senza vetro è esposto per {turni} dei suoi turni.' },
      luceRiflessa:   { nome: 'Luce riflessa', testo: 'Ogni vetro rotto dà {energia} energia.' },
      vetroSoffiato:  { nome: 'Vetro soffiato', testo: 'Ogni vetro rotto dà all\'alleato più ferito uno scudo pari al {percentoParte}% del massimo di Grazia.' },
      taglioNetto:    { nome: 'Taglio netto', testo: 'I critici fuori turno di {gladiatrice} rompono più vetro: +{lastre}.' },
      vetroRovente:   { nome: 'Vetro rovente', testo: 'Il vetro non protegge i nemici dalle braci e dal fuoco.' },
      lente: { nome: 'Lente', testo: 'I nemici con lo scudo subiscono +{percentoBonus}% danni.' },
      eclissi: { nome: 'Eclissi', testo: 'Rompere uno scudo dà punti abilità: {punti}.' },
      stellaCadente: { nome: 'Stella cadente', testo: 'Rompere uno scudo fa {danno} danni a tutti gli altri nemici.' },
      costellazione: { nome: 'Costellazione', testo: 'Rompere uno scudo dà {energia} energia.' },
      occhialiScuri: { nome: 'Occhiali scuri', testo: 'Quando uno scudo rimanda la luce, la vita persa dal party è x{molt}.' },
      lunaPiena: { nome: 'Luna piena', testo: 'Gli alleati benedetti da {chierica} fanno un altro +{percentoBonus}% danni ai nemici con lo scudo.' },
      meridiana: { nome: 'Meridiana', testo: 'I danni che {pietra} riflette passano sotto agli scudi dei nemici.' },
      gemelli: { nome: 'Gemelli', testo: 'Con Uno-due, chi colpisce insieme a {gladiatrice} fa +{percentoBonus}% danni.' },
      controluce: { nome: 'Controluce', testo: 'Una parata perfetta rompe lo scudo di chi ha colpito.' },
      codaCometa: { nome: 'Coda di cometa', testo: 'Braci e fuoco passano sotto agli scudi dei nemici, anche con Fiammata e Divampa.' },
      cremaFredda: { nome: 'Crema fredda', testo: 'Il cerone toglie x{molt} vita.' },
      occhioAllenato: { nome: 'Occhio allenato', testo: 'La zona verde di ogni barra è più larga.' },
      applausoPunto: { nome: 'Applauso', testo: 'Superare un contrattacco dà punti: {punti}.' },
      cambioScena: { nome: 'Cambio di scena', testo: 'Ogni volta che un nemico perde una barra di vita e passa alla prossima, dà {energia} energia.' },
      copioneNuovo: { nome: 'Copione nuovo', testo: 'Gli effetti dei critici scelti dal fabbro valgono x{molt}. Gli strati tolti restano gli stessi.' },
      lattePulito: { nome: 'Faccia pulita', testo: 'La Cura di {chierica} toglie tutto il cerone.' },
      facciaGesso: { nome: 'Faccia di pietra', testo: 'Il cerone non attacca su {pietra}.' },
      quinta: { nome: 'Dalle quinte', testo: 'Ogni volta che {gladiatrice} colpisce fuori turno, chi ha più cerone perde strati: {strati}.' },
      luciRibalta: { nome: 'Luci della ribalta', testo: 'Quando un nemico passa alla barra di vita dopo, le braci restano accese.' },
      inchino: { nome: 'Inchino', testo: 'Superare un contrattacco con {assassino} in piedi gli dà Filo: +{filo}.' },
      cauzioneLieve: { nome: 'Cauzione lieve', testo: 'Infrangere una legge toglie x{molt} vita.' },
      appello: { nome: 'Appello', testo: 'In ogni scontro le prime leggi infrante non contano: {volte}.' },
      buonaCondotta: { nome: 'Buona condotta', testo: 'Bastano {round} round puliti di fila per essere assolti.' },
      giurisprudenza: { nome: 'Giurisprudenza', testo: 'Dopo un round pulito le vostre mosse e le ulti fanno +{percentoBonus}% danni.' },
      multa: { nome: 'Multa pagata', testo: 'Ogni round pulito dà {energia} energia.' },
      confessione: { nome: 'Confessione', testo: 'La Cura di {chierica} cancella tutti i reati di chi la riceve.' },
      caproEspiatorio: { nome: 'Capro espiatorio', testo: 'Le accuse contro uno solo vanno sempre a {pietra}.' },
      scorta: { nome: 'Scorta', testo: 'Finché nel round nessuno ha infranto leggi, {gladiatrice} fa +{percentoBonus}% danni fuori turno.' },
      carteAccese: { nome: 'Carte accese', testo: 'Ogni volta che la legge cambia, tutti i nemici prendono braci: +{braci}.' },
      solleone: { nome: 'Solleone', testo: 'Nella metà d\'estate questa squadra fa +{percentoBonus}% danni.' },
      lanaGrossa: { nome: 'Lana grossa', testo: 'Nella metà d\'inverno questa squadra subisce danni x{subiti}.' },
      cambioGuardia: { nome: 'Cambio della guardia', testo: 'Quando questa squadra entra per seconda, tutti partono con {energia} energia in più. Non vale per le ulti che si caricano a modo loro.' },
      innesto: { nome: 'Innesto', testo: 'Tra un piano e l\'altro questa squadra recupera un altro {percentoParte}% di vita.' },
      equinozio: { nome: 'Equinozio', testo: 'Questa squadra comincia ogni scontro con più punti abilità: +{punti}.' },
      monetaLucida: { nome: 'Moneta lucida', testo: 'I desideri di questa squadra valgono x{molt}.' },
      buonCuore: { nome: 'Buon cuore', testo: 'Per ogni debito che questa squadra sta pagando, ognuno fa +{percentoBonus}% danni.' },
      pozzoBasso: { nome: 'Pozzo basso', testo: 'I debiti che questa squadra paga rafforzano i nemici solo x{peso} rispetto al solito.' },
      testaOCroce: { nome: 'Testa o croce', testo: 'I desideri di questa squadra hanno il {percento}% di probabilità di non costare niente a nessuno.' },
      desiderioLibero: { nome: 'Desiderio libero', testo: 'In ogni scontro i primi desideri di questa squadra non lasciano debiti: {gratis}.' },
      testimoneMuto: { nome: 'Testimone muto', testo: 'Una parata o un blocco di {assassino} cancella i reati di chi protegge.' },
      sassolini: { nome: 'Sassolini in tasca', testo: 'Il lato che lasciate indietro cresce meno: +{percentoCresce}% a round.' },
      chiavePesante: { nome: 'Chiave pesante', testo: 'Scegliere un lato cresciuto dà {energia} energia per ogni volta che lo avevate lasciato lì.' },
      manoSicura: { nome: 'Mano sicura', testo: 'Quando fermate un colpo a mano, il verde e il giallo sono più larghi.' },
      primoColpo: { nome: 'Prima impressione', testo: 'In ogni scontro il primo colpo di ognuno è un critico sicuro.' },
      taglioDiamante: { nome: 'Taglio del diamante', testo: 'Con tutto il Filo che {assassino} può avere, Esecuzione ha +{percentoCerto}% di critico.' },
      ultiTotale:     { nome: 'Pioggia di fuoco', testo: 'Fuoco incrociato colpisce anche tutti gli altri nemici con danno x{molt}.' },
      vetro:          { nome: 'Anima di vetro', testo: '{lui} e {lei} infliggono danni x{inflitti} e li subiscono x{subiti}.' },
      intesaAlta:     { nome: 'Intesa perfetta', testo: 'Il massimo di Intesa sale a {massimo}.' },
      intesaResta:    { nome: 'Legati', testo: 'Dopo la loro ulti {lui} e {lei} conservano fino a {livelli} livelli di Intesa.' },
      secondaVita:    { nome: 'Non oggi', testo: 'Una volta per piano, chi sta per cadere resta in piedi con il {percentoVita}% della vita.' },
      cuoreArdente:   { nome: 'Cuore ardente', testo: 'Ogni volta che un nemico arriva al calore massimo, ottieni {energia} energia.' },
      granFinale:     { nome: 'Gran finale', testo: 'La ulti di {lui} e {lei} fa +{percentoBonus}% danni per livello di favore, poi il favore torna a 0.' },
      cattedrale:     { nome: 'Cattedrale', testo: 'La ulti di {lui} e {lei} rompe tutto il vetro di chi colpisce, prima del colpo.' },
      allineamento: { nome: 'Allineamento', testo: 'La prima ulti di {lui} e {lei} in ogni scontro fa danni x{molt}.' },
      chiamata: { nome: 'Chiamata in scena', testo: 'Dopo aver fermato un contrattacco sul verde, chi si è difeso agisce subito dopo.' },
      amnistia: { nome: 'Amnistia', testo: 'Quando siete assolti, il bonus vale per {colpi} attacchi a testa.' },
    },
    desideri: { punti: 'Punti', cura: 'Cure', energia: 'Energia', gia: 'Un desiderio a round.', inutile: 'Non cambierebbe niente.', debito: 'Troppi debiti.' },
    prossime: { stato: 'In lavorazione', testo: 'Questa zona è ancora in lavorazione. La porta si apre quando è pronta.' },
    regioni: {
      casa: { nome: 'Casa', breve: 'Casa', capo: 'La Padrona di casa', vittoria: 'Qualcuno torna a casa',
              testo: 'Dietro la porta c\'è il vostro villaggio: tutte le finestre accese, non manca nessuno, non c\'è nessuno. Qui conta solo la bravura. Livelli, gear e skill tree sono uguali per tutti, come se aveste comprato tutto fino al Pozzo. I critici non sono a caso: la probabilità si somma colpo dopo colpo, e a 100 è critico. Non c\'è Auto. Ogni nemico mostra due mosse, a sinistra e a destra: all\'inizio di ogni round scegliete un lato, che vale per tutti. Il lato lasciato indietro diventa ogni volta più forte, finché non lo scegliete. Con il Postino e con la Padrona non aspetta: lasciato indietro troppe volte di fila arriva da solo, su tutti. I colpi forti si fermano a mano con la barra, anche senza {assassino}; con lui anche quelli su tutti. Ogni piano ha due porte: si vede chi c\'è dietro e quale buff danno, e l\'altra resta chiusa. Dopo i piani 3, 5 e 8 la casa vi chiede di dimenticare qualcosa: un compagno, le ulti, i buff o il riposo. Quello che dimenticate vi aspetta alla tavola della Padrona.' },
      pozzo: { nome: 'Il Pozzo', breve: 'Pozzo', capo: 'La Custode del Pozzo', vittoria: 'Il Pozzo torna in silenzio',
               testo: 'Il fondo di un pozzo dei desideri. Ogni piano ha due metà e servono due squadre da sei, come nel Giardino d\'inverno. Una volta a round potete lanciare una moneta ed esprimere un desiderio: punti abilità, cure o energia. Il debito lo paga l\'altra squadra, che nella sua prossima metà troverà nemici più forti, uno scatto per ogni debito. Scudi, immunità e gusci nella prima metà e link nella seconda sono quelli del Giardino: quello che perde un nemico legato rinforza gli altri. Certi nemici attraversano tutta la fila, da davanti a dietro, con un colpo sempre più debole, e una parata di {assassino} lo ferma in quel punto. Altri rallentano, o scottano chi attacca, e qualsiasi cura toglie tutto. La Custode ha quattro barre di vita, e a ognuna le squadre si danno il cambio. All\'ultima non resta più nessuno che paghi: il desiderio pesa su chi lo esprime. Chi non ha debiti lei lo colpisce più piano, a chi ne ha toglie vita a ogni suo turno. I due guardiani fanno lo stesso, in piccolo.' },
      cripta:   { nome: 'La Cripta', breve: 'Cripta', capo: 'Il Re della Cripta', testo: 'Ossa, lame e un Re che non resta a terra. Prima i suoi, poi lui.', vittoria: 'La Cripta è superata' },
      fucina:   { nome: 'La Fucina', breve: 'Fucina', capo: 'Il Colosso di ferro', vittoria: 'La Fucina è superata',
                  testo: 'Le macchine si scaldano a ogni turno e colpiscono sempre più forte. Abbattile in fretta o raffreddale con la Freccia gelida di {lei}. Al massimo del calore subiscono anche più danni. Il fuoco gli fa meno. Il Colosso non va lasciato scaldare: ogni suo colpo vi costa di più, e il freddo lo incrina.' },
      arena:    { nome: 'L\'Arena', breve: 'Arena', capo: 'La Campionessa', vittoria: 'L\'Arena è vostra',
                  testo: 'Il pubblico sta con chi dà spettacolo. Combo, uccisioni e ulti alzano il favore, ripetere due volte di fila la stessa mossa lo annoia. La Campionessa sfiderà uno di voi: lasciate che si metta in mezzo {pietra}. Davanti a lei ogni mossa ripetuta annoia, e un pubblico contrario rende più pesanti i suoi colpi.' },
      castello: { nome: 'Il Castello di vetro', breve: 'Castello', capo: 'La Regina di vetro', vittoria: 'Il Castello di vetro è aperto',
                  testo: 'I nemici hanno del vetro addosso: finché ne resta, i colpi normali gli fanno poco. Solo un critico ne rompe un pezzo, e passa intero. Le mosse che costano punti e le ulti contro il vetro rimandano schegge a chi colpisce: rompetelo con gli attacchi base, e tenete i colpi forti per quando sono esposti. Con la Regina ogni errore rimanda più schegge del precedente.' },
      osservatorio: { nome: 'L\'Osservatorio', breve: 'Osservatorio', capo: 'L\'Astronoma', vittoria: 'Sull\'Osservatorio scende la notte',
                  testo: 'I nemici stanno dietro a scudi di luce. Uno scudo si rompe solo se una sola mossa lo toglie tutto: altrimenti torna intero. Se quella mossa costava punti, o era una ulti, la luce brucia anche tutto il party. Preparate il colpo con marchi e benedizioni, poi colpite una volta sola. Con l\'Astronoma ogni errore brucia più del precedente.' },
      teatro:   { nome: 'Il Teatro', breve: 'Teatro', capo: 'L\'Impresario', vittoria: 'Sul Teatro cala il sipario',
                  testo: 'Il cerone si attacca al party a strati e toglie vita a ogni turno: lo lavano via la Cura e i critici Struccanti. Chi si mette in posa contrattacca la prima mossa che gli fa danno: ferma la barra sul verde per difenderti. Molti nemici hanno più barre di vita, e il danno in più su una barra va perso. L\'Impresario non si può ritardare, e i turni che fai anticipare se li prende lui. Resta in posa fino al suo prossimo turno e risponde a ogni colpo forte: intanto solo attacchi base.' },
      giardino: { nome: 'Il Giardino d\'inverno', breve: 'Giardino', capo: 'La Giardiniera', vittoria: 'Il Giardino d\'inverno rifiorisce',
                  testo: 'Una serra spezzata in due: metà estate che brucia, metà gelo. Ogni piano ha due metà, e servono due squadre da sei: una entra nella prima, l\'altra nella seconda. Prima di ogni piano si vedono i nemici delle due metà, con vita, difesa e resistenze, e si sceglie chi va dove. Tutti i nemici hanno uno scudo, come nell\'Osservatorio: una mossa forte che non lo rompe scotta tutta la squadra. Nella prima metà ognuno è anche immune a un tipo di colpo, che cambia a ogni round, e ha un guscio: ignora quasi tutti i danni, ma le reazioni elementali passano intere. Nella seconda sono legati: la vita che perde uno rinforza gli altri. Una metà con tanta difesa è adatta alla gilda, una che resiste a tanti elementi alla squadra della storia. Ogni squadra ha i suoi punti abilità e i suoi buff. Se una cade, la run è finita. Guardiani e boss possono prendere uno di voi: combatte dall\'altra parte finché non lo battete, e intanto le radici tolgono vita a tutta la squadra. Liberatelo subito: torna ferito, ma torna. La Giardiniera è una sola: estate per la prima squadra, inverno per la seconda.' },
      tribunale: { nome: 'Il Tribunale', breve: 'Tribunale', capo: 'Il Giudice', vittoria: 'Il Tribunale si aggiorna',
                  testo: 'A ogni round una legge vieta un tipo di mossa, e si vede già la prossima. Chi la infrange perde molta vita ed energia e prende un reato, che rende più forti certi colpi nemici. Dopo qualche round pulito di fila siete assolti: il prossimo attacco di ognuno fa molti più danni. Chi non ha neanche una mossa permessa può sempre usare il suo attacco base. L\'Avvocato vieta quello che usate di più, e il Giudice porta una legge in più per ogni barra che gli togliete. Finché ha la toga i vostri colpi gli fanno poco: cade quando siete assolti.' },
    },
    slot: { arma: 'Arma', armatura: 'Armatura' },
    effettiCritici: {
      ferita: { nome: 'Ferita', testo: 'I critici fanno sanguinare il nemico: un altro {percentoParte}% del danno all\'inizio del suo turno.' },
      eco: { nome: 'Eco', testo: 'I critici fanno anche il {percentoParte}% del danno al più debole degli altri nemici senza scudo.' },
      struccante: { nome: 'Struccante', testo: 'I critici tolgono cerone, strati: {strati}, a chi ne ha di più, e lo curano del {percentoCura}% della vita.' },
    },
    rami: { lui: '{lui}', lei: '{lei}', chierica: '{chierica}', pietra: '{pietra}', gladiatrice: '{gladiatrice}', fuochista: '{fuochista}', assassino: '{assassino}', prefica: '{prefica}', coppia: 'Combinate', ultiCoppia: '{lui} e {lei}', ultiStoria: 'Compagni', ultiGilda: 'Gilda' },
    effettiGear: { moltConto: 'Il conto x{valore}', attacco: '+{valore} attacco', vita: '+{valore} vita', moltAttacco: 'attacco x{valore}', moltVita: 'vita x{valore}',
                   curaLuce: '+{valore} cura con Luce', curaPiu: '+{valore} cura con Cura', scudoMassimo: '+{valore} scudo massimo', riflesso: '+{valore}% riflesso da Spigoli', critico: '+{valore}% di critico', critDanno: '+{valore}% danno dei critici', eccesso: 'il critico oltre il 100% diventa danno critico', votiva: 'energia più veloce quanta più vita manca alla squadra', colpiForti: '+{valore}% danni con le ulti e le mosse che costano punti',
                   piuVelocita: '+{valore}% velocità', piuCure: '+{valore}% alle cure', ricarica: '+{valore}% energia guadagnata', piuPropri: '+{valore}% danni delle mosse nel proprio turno', piuFuori: '+{valore}% danni fuori turno', piuBraci: '+{valore}% danni delle braci',
                   piuReazioni: '+{valore}% danni delle reazioni che innesca', piuScudi: '+{valore}% agli scudi che dà', piuSpore: '+{valore}% danni delle spore',
                   energiaBase: '+{valore} energia a ogni attacco base', intesaIniziale: '+{valore} Intesa a inizio scontro', nessuno: 'nessun bonus' },
    gearUlti: { suMarchiati: '+{valore}% sui marchiati', ferito: '+{valore}% per la vita persa', con: 'con {ulti}: {effetti}', per: 'Per {ulti}', inDue: 'ulti in coppia: recupera il {valore}% dell\'energia',
                perInDue: 'Per le ulti in coppia', nonPortata: 'Spento: {chi} porta {ulti}.', nonPortataInsieme: 'Spento: {lui} e {lei} portano {ulti}.',
                perso: 'si perde con {ulti}: {effetti}', persoInDue: 'si perde il {valore}% di energia con le ulti in coppia', persoCorto: 'si perde il bonus a {ulti}',
                molt: '+{valore}% danni', risposta: '+{valore}% danni delle risposte', perPunto: '+{valore}% danni per punto abilità', perBrace: '+{valore}% danni per brace', raccoglie: '+{valore}% danni per spora',
                rogo: { molt: '+{valore}% danni del rogo', turni: '+{valore} turno di rogo' }, esegue: { sotto: 'soglia di esecuzione +{valore}%' }, sangue: { parte: '+{valore}% di danno puro', turni: '+{valore} turno' },
                colpi: '+{valore} colpi', difesa: '+{valore} attacco coperto', somma: '+{valore}% delle statistiche dell\'altro', attira: '+{valore} colpi attirati', scudoParte: 'scudo pari a un altro {valore}% della vita massima', scuda: 'scudo pari a un altro {valore}% della sua vita massima',
                curaParte: '+{valore}% di vita curata', rialza: 'chi era a terra torna con il {valore}% di vita in più', risana: '+{valore}% di vita recuperata', punti: '+{valore} punto abilità', granitoTutti: '+{valore} colpo di Granito a testa', stordisce: '+{valore}% di turno perso dai nemici',
                raffica: '+{valore} colpo fuori turno', vigila: '+{valore} attacco a cui risponde', braci: '+{valore} brace', cova: '+{valore} turno', corrode: '+{valore} turno di Corrosione', rigenera: '+{valore} turni di Germogli', tuoni: '+{valore} tuoni', spore: '+{valore} spora', impeto: '+{valore} azioni di spinta' },
    gear: {
      lamaCrocevia: 'Lama del Crocevia', lamaAzzardo: 'Lama dell\'Azzardo', lamaPostoVuoto: 'Lama del Posto Vuoto', lamaCicatrice: 'Lama della Cicatrice', corazzaSuperstite: 'Corazza del Superstite', arcoVedovo: 'Arco Vedovo', arcoFilaIndiana: 'Arco della Fila Indiana', mantelloApnea: 'Mantello dell\'Apnea', corazzaSpalle: 'Corazza a Due Schiene', corazzaGiuramento: 'Corazza del Giuramento', arcoGrandine: 'Arco della Grandine', arcoRipetizione: 'Arco a Ripetizione', mantelloScatto: 'Mantello dello Scatto', mantelloParola: 'Mantello della Parola Data', bastoneAurora: 'Bastone dell\'Aurora', bastoneLitania: 'Bastone della Litania', vesteVespri: 'Veste dei Vespri', mantoComunione: 'Manto della Comunione', pugniValanga: 'Pugni della Valanga', pugniFaglia: 'Pugni della Faglia', lastraViva: 'Lastra Viva', corazzaIncastro: 'Corazza a Incastro', gemelleIncalzanti: 'Gemelle Incalzanti', gemelleCondanna: 'Gemelle della Condanna', cuoioSentinella: 'Cuoio della Sentinella', cuoioAlleanza: 'Cuoio dell\'Alleanza', palaIncendio: 'Pala dell\'Incendio', palaPira: 'Pala della Pira', grembiuleCenere: 'Grembiule di Cenere', grembiuleSodale: 'Grembiule del Sodale', mantoStrozzino: 'Manto dello Strozzino', stilettiBuio: 'Stiletti del Buio', stilettiLesti: 'Stiletti Lesti', mantoComplice: 'Manto del Complice',
      campanella: 'Campanella', veloLutto: 'Velo da lutto', campanaSommersa: 'Campana sommersa', turiboloNero: 'Turibolo nero', campanaRitorno: 'Campana del Ritorno', campanaSangue: 'Campana di Sangue', veloNovena: 'Velo della Novena', veloVedova: 'Velo della Vedova',
      spadone: 'Spadone', arcoCorto: 'Arco corto', mazzaPenitente: 'Mazza del penitente', ricci: 'Ricci di ferro', contropunte: 'Contropunte', attizzatoio: 'Attizzatoio rovente', lamaUsuraio: 'Lame dell\'usuraio', lamaPozzo: 'Lama del Pozzo', arcoCarrucola: 'Arco a Carrucola', mantoAcqua: 'Manto d\'Acqua', corazzaVera: 'Corazza di Vera', gemelleMoneta: 'Gemelle di Moneta', palaMota: 'Pala da Mota', ultimoSoldo: 'Ultimo Soldo', lamaBrina: 'Lama di Brina', arcoRovo: 'Arco di Rovo', mantoPetali: 'Manto di Petali', corazzaCorteccia: 'Corazza di Corteccia', cesoieGemelle: 'Cesoie Gemelle', palaTorba: 'Pala da Torba', spinaGelo: 'Spina di Gelo', lamaVerdetto: 'Lama del Verdetto', arcoEditto: 'Arco dell\'Editto', togaBianca: 'Toga Bianca', corazzaColonna: 'Corazza a Colonna', spadeEditto: 'Spade dell\'Editto', palaCeralacca: 'Pala di Ceralacca', pennaVerdetto: 'Penna del Verdetto', lamaSipario: 'Lama del Sipario', arcoRibalta: 'Arco della Ribalta', abitoScena: 'Abito di Scena', mascheraGesso: 'Maschera di Gesso', doppioFioretto: 'Fioretti di Scena', lanternaMagica: 'Lanterna Magica', ultimaBattuta: 'Ultima Battuta', stiletti: 'Stiletti', mantoNotte: 'Manto di notte', spada: 'Spada', corazza: 'Corazza', arco: 'Arco', mantello: 'Mantello', bastone: 'Bastone', veste: 'Veste', pugni: 'Pugni di ferro', lastra: 'Lastra', cannone: 'Cannone di vetro', zannaRe: 'Zanna del Re', veloRe: 'Velo del Re', arcoOttone: 'Arco d\'ottone', piastra: 'Piastra del Colosso', vesteBrace: 'Veste di brace', lamaCampionessa: 'Lama della Campionessa', mantoApplausi: 'Mantello degli applausi', scettroTrionfo: 'Scettro del trionfo', cuoreMarmo: 'Cuore di marmo', lamaVetro: 'Lama di vetro', arcoCristallo: 'Arco di cristallo', vesteRosone: 'Veste del rosone', pugniSpecchio: 'Pugni a specchio', gemelle: 'Spade gemelle', cuoio: 'Cuoio da arena', gemelleSchegge: 'Schegge gemelle', pala: 'Pala da carbone', grembiule: 'Grembiule di cuoio', palaCristallo: 'Pala di cristallo', lamaMeridiana: 'Lama meridiana', arcoMeteora: 'Arco meteora', mantoStellato: 'Manto stellato', quadrante: 'Quadrante', lancette: 'Lancette', palaCometa: 'Pala cometa', mezzanotte: 'Mezzanotte' },
    // Quelli piccoli dello skill tree: chi è il personaggio del ramo
    nodiPiccoli: { attacco: { nome: 'Attacco', testo: '+{percento}% attacco per {chi}.' }, vita: { nome: 'Vita', testo: '+{percento}% vita per {chi}.' }, critico: { nome: 'Critico', testo: '+{percento}% probabilità di critico per {chi}.' },
              dannoCritico: { nome: 'Danno critico', testo: '+{percento}% danno critico per {chi}.' }, cure: { nome: 'Cure', testo: '+{percento}% alle cure di {chi}.' },
              coppia: '{lui} e {lei}' },
    nodi: {
      acciaioFitto:     { nome: 'Acciaio fitto', testo: 'Tempesta d\'acciaio fa il {dopo}% del loro attacco sommato invece del {prima}%.' },
      acciaioPesante:   { nome: 'Acciaio pesante', testo: 'Tempesta d\'acciaio fa il {dopo}% del loro attacco sommato.' },
      spalleStrette:    { nome: 'Spalle strette', testo: 'Con Schiena contro schiena i due rispondono con il {dopo}% del loro attacco invece del {prima}%.' },
      spalleSalde:      { nome: 'Piedi per terra', testo: 'Schiena contro schiena dà anche a tutti uno scudo pari al {dopo}% della loro vita massima.' },
      scattoPronto:     { nome: 'Scatto pronto', testo: 'Ora o mai più dà anche a {lui} e {lei} uno scudo pari al {dopo}% della loro vita massima.' },
      scattoCoperto:    { nome: 'Scatto coperto', testo: 'Lo scudo di Ora o mai più vale il {dopo}% della loro vita massima.' },
      bottaInPiu:       { nome: 'Una di più', testo: 'Botta e risposta colpisce {dopo} volte invece di {prima}.' },
      bottaCheSegna:    { nome: 'Lascia il segno', testo: 'Botta e risposta marchia i nemici che colpisce.' },
      puntataAlta:      { nome: 'Puntata alta', testo: 'La prima parte di Tutto o niente fa il {dopo}% del loro attacco sommato invece del {prima}%.' },
      rilancio:         { nome: 'Rilancio', testo: 'Ogni punto abilità speso in Tutto o niente aggiunge il {dopo}% invece del {prima}%.' },
      mignoloStretto:   { nome: 'Mignolo stretto', testo: 'Con Promessa da bambini chi guida attira {dopo} colpi invece di {prima}.' },
      parolaData:       { nome: 'Parola data', testo: 'Con Promessa da bambini chi guida prende il {dopo}% delle statistiche dell\'altro invece del {prima}%.' },
      navataLarga:      { nome: 'Navata larga', testo: 'Santuario cura il {dopo}% della vita invece del {prima}%.' },
      voltaAlta:        { nome: 'Volta alta', testo: 'Con Santuario chi è caduto si rialza con il {dopo}% della vita invece del {prima}%.' },
      incensoCaldo:     { nome: 'Incenso caldo', testo: 'Fuoco sacro cura tutti del {dopo}% della vita invece del {prima}%.' },
      rogoSacro:        { nome: 'Rogo sacro', testo: 'Con Fuoco sacro ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
      gusciPesanti:     { nome: 'Gusci pesanti', testo: 'Con Testuggine ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
      ombraDelGuscio:   { nome: 'All\'ombra del guscio', testo: 'Testuggine cura anche tutta la squadra: {dopo}% della vita di ognuno.' },
      fumoDenso:        { nome: 'Fumo denso', testo: 'Fumo e cenere toglie ai nemici il {dopo}% di un turno invece del {prima}%.' },
      cenereUtile:      { nome: 'Cenere utile', testo: 'Fumo e cenere dà {dopo} punti abilità invece di {prima}.' },
      passoDoppio:      { nome: 'Passo doppio', testo: 'Danza di lame colpisce {dopo} volte invece di {prima}.' },
      ultimoGiro:       { nome: 'Ultimo giro', testo: 'Danza di lame colpisce {dopo} volte.' },
      fioriRecisi:      { nome: 'Fiori recisi', testo: 'Con Ultimo saluto ognuno dei due fa il {dopo}% del suo attacco invece del {prima}%.' },
      ereditaPiccola:   { nome: 'Piccola eredità', testo: 'Ultimo saluto cura tutti del {dopo}% della vita invece del {prima}%.' },
      affondoLetale:   { nome: 'Colpo pulito', testo: 'Se Affondo uccide, restituisce punti abilità: {punti}.' },
      guardiaDoppia:   { nome: 'Doppia guardia', testo: 'Guardia ferma {colpi} colpi prima di ricaricarsi.' },
      spazzataDoppia:  { nome: 'Senza equilibrio', testo: 'Spazzata sbilancia per {colpi} colpi.' },
      marchioDoppio:   { nome: 'Marchio profondo', testo: 'Marchio dura {usi} utilizzi.' },
      frecciaPunto:    { nome: 'Varco', testo: 'Colpire uno sbilanciato con Freccia dà punti abilità in più: {punti}.' },
      coperturaDoppia: { nome: 'Doppia copertura', testo: 'Copertura risponde {colpi} volte prima di ricaricarsi.' },
      curaPunto:         { nome: 'Pronto soccorso', testo: 'Cura su chi è sotto il {percentoSoglia}% di vita restituisce punti abilità: {punti}.' },
      luceDoppia:        { nome: 'Luce diffusa', testo: 'Luce cura i {alleati} alleati più feriti.' },
      benedizioneDoppia: { nome: 'Fede salda', testo: 'Benedizione dura {colpi} mosse.' },
      primaTu:           { nome: 'Prima tu', testo: 'Chi riceve la Benedizione di {chierica} agisce subito dopo di lei, anche se è già benedetto. La mossa costa {costoPunti} punti abilità.' },
      pugnoPesante:       { nome: 'Mano pesante', testo: 'Pugno ritarda anche un po\' il turno del nemico.' },
      granitoTriplo:      { nome: 'Roccia viva', testo: 'Granito dura {colpi} colpi.' },
      provocazioneSolida: { nome: 'Irremovibile', testo: 'Provocazione aggiunge anche Granito per {colpi} colpo.' },
      unoDueSbilancia:    { nome: 'Guardia aperta', testo: 'Il secondo colpo di Uno-due sbilancia anche il nemico.' },
      terzaRisposta:      { nome: 'Sempre pronta', testo: 'Fuori turno risponde {colpi} volte prima di doversi ricaricare.' },
      spallaDura:         { nome: 'Muro e lame', testo: 'Con Agguato, i colpi su {pietra} fanno −{percentoSmorza}% danni invece di −{percentoAgguato}%.' },
      palataMarchio:      { nome: 'Mira al marchio', testo: 'Palata accende più braci su chi è marchiato: +{piu}.' },
      lettoBraci:         { nome: 'Letto di braci', testo: 'Ogni nemico può avere più braci addosso: +{massimo}.' },
      spargiTante:        { nome: 'A pala piena', testo: 'Spargi braci ne accende di più: +{piu}.' },
      manoFerma:          { nome: 'Mano ferma', testo: 'La zona della parata perfetta è più larga.' },
      filoLungo:          { nome: 'Cote', testo: '{assassino} può avere più Filo: +{massimo}.' },
      interessi:          { nome: 'Interessi', testo: 'Il conto restituisce +{percento}% danni a parità di vita persa.' },
      intesaEnergia:   { nome: 'Sulla cresta', testo: 'Le combo fatte con Intesa al massimo danno {energia} energia in più.' },
      ultiIntesa:      { nome: 'Una cosa sola', testo: 'Con Intesa al massimo la ulti di {lui} e {lei} fa +{percento}% danni.' },
      attaccoLui:      { nome: 'Attacco', testo: '+{percento}% attacco per {lui}.' },
      spazzataFolla:   { nome: 'Sfonda la folla', testo: 'Spazzata fa +{percento}% danni per ogni nemico oltre il primo.' },
      attaccoLei:      { nome: 'Attacco', testo: '+{percento}% attacco per {lei}.' },
      marchioEredita:  { nome: 'Passaparola', testo: 'Quando cade un marchiato, il marchio passa al nemico rimasto con più vita.' },
      uccisioneIntesa: { nome: 'Uno di meno', testo: 'Ogni nemico abbattuto da {lui} o {lei} dà +{livelli} Intesa.' },
      criticoLui:      { nome: 'Critico', testo: '+{percento}% probabilità di critico per {lui}.' },
      sangueCaldo:     { nome: 'Sangue caldo', testo: '{lui} fa +{percento}% danni a ogni round, fino a +{massimo}%.' },
      criticoLei:      { nome: 'Critico', testo: '+{percento}% probabilità di critico per {lei}.' },
      geloProfondo:    { nome: 'Gelo profondo', testo: 'Freccia gelida ritarda di più il nemico e lo raffredda di {raffredda} in più.' },
      vitaChierica:    { nome: 'Vita', testo: '+{percento}% vita per {chierica}.' },
      scudoIniziale:   { nome: 'Ignifughi', testo: 'Tutto il party inizia ogni scontro con uno scudo pari al {percento}% del massimo di Grazia.' },
      ultiFuoco:       { nome: 'Incendio doloso', testo: 'Se la ulti di {lui} e {lei} colpisce, mette in fiamme tutti i nemici.' },
      vitaLui:         { nome: 'Vita', testo: '+{percento}% vita per {lui}.' },
      varietaLui:      { nome: 'Uomo di scena', testo: 'Se {lui} non ripete l\'ultima mossa, quella nuova fa +{percento}% danni.' },
      dannoCriticoLei: { nome: 'Danno critico', testo: '+{percento}% danno critico per {lei}.' },
      varietaLei:      { nome: 'Tiri di fantasia', testo: 'Se {lei} non ripete l\'ultima mossa, dà +{energia} energia.' },
      cureChierica:    { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      varietaChierica: { nome: 'Repertorio', testo: 'Se {chierica} non ripete l\'ultima mossa, l\'alleato più ferito riceve anche la cura di Luce.' },
      vitaPietra:      { nome: 'Vita', testo: '+{percento}% vita per {pietra}.' },
      varietaPietra:   { nome: 'Riscaldamento', testo: 'Se {pietra} non ripete l\'ultima mossa, guadagna Granito per {colpi} colpo.' },
      attaccoGladiatrice: { nome: 'Attacco', testo: '+{percento}% attacco per {gladiatrice}.' },
      varietaGladiatrice: { nome: 'Improvvisata', testo: 'Se {gladiatrice} non ripete l\'ultima mossa, guadagna Agguato per {colpi} colpo.' },
      attaccoFuochista:   { nome: 'Attacco', testo: '+{percento}% attacco per {fuochista}.' },
      varietaFuochista:   { nome: 'Mai lo stesso fuoco', testo: 'Se {fuochista} non ripete l\'ultima mossa, il nemico con più braci ne prende un\'altra: +{piu}.' },
      attaccoAssassino:   { nome: 'ATK', testo: '+{percento}% attacco per {assassino}.' },
      mora:               { nome: 'Mora', testo: 'Il conto restituisce un altro +{percento}% danni a parità di vita persa.' },
      intesaBis:       { nome: 'Bis', testo: 'Quando la loro ulti consuma l\'Intesa, a {lui} e {lei} ne restano fino a {livelli} livelli.' },
      dannoCriticoLui:  { nome: 'Danno critico', testo: '+{percento}% danno critico per {lui}.' },
      criticoSbilancia: { nome: 'Mascella di vetro', testo: 'Il primo critico di {lui} su ogni nemico lo sbilancia.' },
      vitaLei:          { nome: 'Vita', testo: '+{percento}% vita per {lei}.' },
      criticoMarchia:   { nome: 'Crepa sottile', testo: 'Il primo critico di {lei} su ogni nemico lo marchia, se non lo è già.' },
      criticoChierica:  { nome: 'Critico', testo: '+{percento}% probabilità di critico per {chierica}.' },
      benedettoCritico: { nome: 'Occhio limpido', testo: 'Chi è benedetto ha +{percentoProbabilita}% di critico.' },
      attaccoPietra:    { nome: 'Attacco', testo: '+{percento}% attacco per {pietra}.' },
      granitoRompe:     { nome: 'Torna al mittente', testo: 'I colpi che {pietra} rimanda con Granito fanno +{percento}% danni e rompono 1 vetro.' },
      vitaGladiatrice:  { nome: 'Vita', testo: '+{percento}% vita per {gladiatrice}.' },
      ribalta:          { nome: 'Alla ribalta', testo: 'Ogni critico fuori turno di {gladiatrice} le dà {energia} energia.' },
      vitaFuochista:    { nome: 'Vita', testo: '+{percento}% vita per {fuochista}.' },
      crepaCalda:       { nome: 'Dalle crepe', testo: 'Quando a un nemico si rompe l\'ultimo vetro, entrano delle braci: +{piu}.' },
      vitaAssassino:    { nome: 'HP', testo: '+{percento}% vita per {assassino}.' },
      contoAperto:      { nome: 'Conto aperto', testo: 'Il conto non ha più un massimo.' },
      ultiCritica:      { nome: 'Punto di rottura', testo: 'La ulti di {lui} e {lei} ha +{percentoCerto}% di critico e lascia i nemici esposti fino al loro turno. Dopo Ora o mai più vale per il prossimo attacco di ognuno.' },
      forzaLui: { nome: 'ATK', testo: '+{percento}% attacco per {lui}.' },
      affondoPieno: { nome: 'Primo colpo', testo: 'Affondo fa +{percento}% danni a chi ha ancora tutta la vita.' },
      mirinoLei: { nome: 'CritDMG', testo: '+{percento}% danni critici per {lei}.' },
      marchioPieno: { nome: 'Bersaglio nuovo', testo: 'Marchio su chi ha ancora tutta la vita dà {energia} energia.' },
      maniChierica: { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      benedizionePiena: { nome: 'Benedizione piena', testo: 'Le mosse benedette fanno un altro +{percento}% danni.' },
      stazzaPietra: { nome: 'HP', testo: '+{percento}% vita per {pietra}.' },
      granitoSubito: { nome: 'Scolpito', testo: '{pietra} comincia ogni scontro con Granito pronto per {colpi} colpo.' },
      forzaGladiatrice: { nome: 'ATK', testo: '+{percento}% attacco per {gladiatrice}.' },
      insiemeForte: { nome: 'All\'unisono', testo: 'Con Uno-due, chi colpisce insieme a {gladiatrice} fa +{percento}% danni.' },
      forzaFuochista: { nome: 'ATK', testo: '+{percento}% attacco per {fuochista}.' },
      fiammataForte: { nome: 'Tiraggio aperto', testo: 'Fiammata fa +{percento}% danni.' },
      forzaAssassino: { nome: 'ATK', testo: '+{percento}% attacco per {assassino}.' },
      rimandaPiu: { nome: 'Contraccolpo', testo: 'Una parata perfetta rimanda +{percento}% danni.' },
      ultiForte: { nome: 'Big Bang', testo: 'Dopo la ulti di {lui} e {lei}, qualunque sia, un\'esplosione colpisce tutti i nemici: {percentoMolt}% del loro attacco sommato.' },
      tecnicaLui: { nome: 'Danno critico', testo: '+{percento}% di danno critico per {lui}.' },
      spallaTonda: { nome: 'Incassare bene', testo: 'I contrattacchi fanno x{molt} danni a {lui}.' },
      potenzaLei: { nome: 'ATK', testo: '+{percento}% attacco per {lei}.' },
      tiroFurtivo: { nome: 'Dalla balconata', testo: 'Freccia gelida non fa partire i contrattacchi.' },
      medicinaChierica: { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      curaPulita: { nome: 'Asciugamano pulito', testo: 'Cura toglie più cerone: +{strati}.' },
      moleVecchia: { nome: 'HP', testo: '+{percento}% vita per {pietra}.' },
      granitoScena: { nome: 'Immobile', testo: 'I contrattacchi non consumano il Granito di {pietra}.' },
      slancioGladiatrice: { nome: 'ATK', testo: '+{percento}% attacco per {gladiatrice}.' },
      cambioCostume: { nome: 'Cambio di costume', testo: 'Quando un nemico passa alla barra di vita dopo, {gladiatrice} ottiene Agguato per {colpi} colpo.' },
      manticeFuochista: { nome: 'ATK', testo: '+{percento}% attacco per {fuochista}.' },
      braceCova: { nome: 'Cova sotto la cenere', testo: 'Quando un nemico passa alla barra di vita dopo, tiene fino a {braci} braci.' },
      passoAssassino: { nome: 'ATK', testo: '+{percento}% attacco per {assassino}.' },
      bordiLarghi: { nome: 'Margine di errore', testo: 'Le strisce accanto al verde sono più larghe su ogni barra.' },
      ultimoAtto: { nome: 'Ultimo atto', testo: 'La ulti di {lui} e {lei} fa +{percento}% danni a chi è all\'ultima delle sue barre di vita.' },
      polsoLui: { nome: 'ATK', testo: '+{percento}% attacco per {lui}.' },
      colpevole: { nome: 'Colpevole', testo: '{lui} fa +{percento}% danni per ognuno dei suoi reati.' },
      puntaLei: { nome: 'Danno critico', testo: '+{percento}% danno critico per {lei}.' },
      cavillo: { nome: 'Cavillo', testo: 'Puntualità non vieta mai Freccia gelida.' },
      fasceChierica: { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      necessita: { nome: 'Stato di necessità', testo: 'Nessuna legge vieta Cura su chi è sotto il {percentoSoglia}% di vita.' },
      basePietra: { nome: 'HP', testo: '+{percento}% vita per {pietra}.' },
      spalleLarghe: { nome: 'Spalle larghe', testo: '{pietra} perde il {percento}% della vita che gli altri perderebbero infrangendo una legge.' },
      guardiaGladiatrice: { nome: 'ATK', testo: '+{percento}% attacco per {gladiatrice}.' },
      difesaUfficio: { nome: 'Difesa d\'ufficio', testo: 'Ogni volta che {gladiatrice} colpisce fuori turno, chi ha più reati ne perde {reati}.' },
      tiraggioFuochista: { nome: 'ATK', testo: '+{percento}% attacco per {fuochista}.' },
      attiBruciati: { nome: 'Atti bruciati', testo: 'Austerità non vieta mai Spargi braci.' },
      lamaAssassino: { nome: 'Danno critico', testo: '+{percento}% danno critico per {assassino}.' },
      alibi: { nome: 'Alibi', testo: 'Omertà non vieta mai Parata.' },
      assoluzionePiena: { nome: 'Assoluzione piena', testo: 'Il bonus di quando siete assolti cresce del {percento}%.' },
      radiceLui: { nome: 'HP', testo: '+{percento}% vita per {lui}.' },
      mietitura: { nome: 'Mietitura', testo: '{lui} fa +{percento}% danni nella prima metà dei piani a due squadre.' },
      gemmaLei: { nome: 'ATK', testo: '+{percento}% attacco per {lei}.' },
      miraBrina: { nome: 'Mira di brina', testo: '{lei} fa +{percento}% danni nella seconda metà dei piani a due squadre.' },
      linfaChierica: { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      tisana: { nome: 'Tisana', testo: 'Quando {chierica} entra nella seconda metà del piano, parte con {energia} energia in più.' },
      ceppoPietra: { nome: 'HP', testo: '+{percento}% vita per {pietra}.' },
      scorza: { nome: 'Scorza dura', testo: '{pietra} subisce il {percento}% di danni in meno nella prima metà dei piani a due squadre.' },
      vignaGladiatrice: { nome: 'ATK', testo: '+{percento}% attacco per {gladiatrice}.' },
      sangueEstivo: { nome: 'Sangue estivo', testo: '{gladiatrice} fa +{percento}% danni nella prima metà dei piani a due squadre.' },
      serraFuochista: { nome: 'ATK', testo: '+{percento}% attacco per {fuochista}.' },
      concime: { nome: 'Concime caldo', testo: '{fuochista} fa +{percento}% danni nella seconda metà dei piani a due squadre.' },
      spinaAssassino: { nome: 'Crit DMG', testo: '+{percento}% danno critico per {assassino}.' },
      passiNeve: { nome: 'Passi nella neve', testo: '{assassino} fa +{percento}% danni nella seconda metà dei piani a due squadre.' },
      staffetta: { nome: 'Staffetta', testo: 'Quando {lui} e {lei} entrano nella seconda metà del piano, partono con {energia} energia in più.' },
      fondoLui: { nome: 'HP', testo: '+{percento}% vita per {lui}.' },
      fondoLei: { nome: 'ATK', testo: '+{percento}% attacco per {lei}.' },
      fondoChierica: { nome: 'Cure', testo: '+{percento}% alle cure di {chierica}.' },
      fondoPietra: { nome: 'HP', testo: '+{percento}% vita per {pietra}.' },
      fondoGladiatrice: { nome: 'ATK', testo: '+{percento}% attacco per {gladiatrice}.' },
      fondoFuochista: { nome: 'ATK', testo: '+{percento}% attacco per {fuochista}.' },
      fondoAssassino: { nome: 'Crit DMG', testo: '+{percento}% danno critico per {assassino}.' },
      testaDura: { nome: 'Testa dura', testo: '{lui} fa +{percento}% danni per ogni debito che la squadra sta pagando.' },
      manoLeggera: { nome: 'Mano leggera', testo: '{lei} fa +{percento}% danni per ogni debito che la squadra sta pagando.' },
      acquaSanta: { nome: 'Acqua santa', testo: '{chierica} guadagna {energiaLancio} energia ogni volta che la squadra esprime un desiderio.' },
      argine: { nome: 'Argine', testo: '{pietra} subisce il {percento}% di danni in meno per ogni debito che la squadra sta pagando.' },
      contoSospeso: { nome: 'Conto in sospeso', testo: '{gladiatrice} fa +{percento}% danni per ogni debito che la squadra sta pagando.' },
      acquaBollente: { nome: 'Acqua bollente', testo: '{fuochista} guadagna {energiaLancio} energia ogni volta che la squadra esprime un desiderio.' },
      debitoSangue: { nome: 'Debito di sangue', testo: '{assassino} fa +{percento}% danni per ogni debito che la squadra sta pagando.' },
      rintoccoLungo: { nome: 'Rintocco lungo', testo: 'Rintocco ritarda di più il bersaglio.' },
      vegliaPunto: { nome: 'Occhi aperti', testo: 'Se qualcuno è sotto il {percentoSoglia}% di vita, Veglia nera restituisce punti abilità: {punti}.' },
      fossaProfonda: { nome: 'Due metri sotto', testo: 'Le maledizioni di {prefica} durano di più: +{turni} turno.' },
      neroDoppio: { nome: 'Lutto lungo', testo: 'La benedizione di {prefica} vale per {colpi} attacchi.' },
      varietaPrefica: { nome: 'Strofa nuova', testo: 'Se {prefica} non ripete l\'ultima mossa, l\'alleato più ferito riceve anche la cura di Rintocco.' },
      neroVivo: { nome: 'Nero vivo', testo: 'Chi è benedetto da {prefica} ha +{percentoProbabilita}% di critico.' },
      neroPieno: { nome: 'Nero pece', testo: 'Gli attacchi benedetti da {prefica} fanno un altro +{percento}% danni.' },
      velettaPulita: { nome: 'Veletta pulita', testo: 'Veglia nera toglie più cerone: +{strati}.' },
      permessoLutto: { nome: 'Permesso per lutto', testo: 'Veglia nera è permessa anche quando la legge vieta di aiutare gli alleati.' },
      crisantemi: { nome: 'Crisantemi', testo: 'Quando {prefica} entra nella seconda metà del piano, parte con {energia} energia in più.' },
      acquaMorta: { nome: 'Acqua morta', testo: '{prefica} guadagna {energiaLancio} energia ogni volta che la squadra esprime un desiderio.' },
      spiccioli: { nome: 'Spiccioli', testo: 'Ogni debito che la squadra paga rafforza i nemici di {percento} punti percentuali in meno.' },
    },
    scene: {
      titolo: 'Qualcuno aspetta al cancello', avanti: 'Continua', 
      nota: { chierica: '{chierica}, la Sacerdotessa, si unisce al party. Gear e skill sono al villaggio.', pietra: '{pietra}, il Guardiano di pietra, si unisce al party. Gear e skill sono al villaggio.',
              gladiatrice: '{gladiatrice}, la Gladiatrice, si unisce a voi. Nella torre vi seguono al massimo {posti} compagni: si scelgono prima della run. Lei tiene d\'occhio {pietra}, o {lui} se {pietra} resta a casa.',
              fuochista: '{fuochista}, il Fuochista, si unisce a voi. Nella torre vi seguono al massimo {posti} compagni: si scelgono prima della run. Le sue braci fanno danni a ogni turno, e chi le ha addosso colpisce più piano.',
              assassino: '{assassino}, l\'Assassino, si unisce a voi. Nella torre vi seguono al massimo {posti} compagni: si scelgono prima della run. Prende i colpi destinati agli altri e li para: ferma la barra sul verde.',
              prefica: '{prefica}, la Prefica, si unisce a voi. Cura al posto di {chierica}: mai tutte e due nella stessa squadra, o nessuno guadagna più punti abilità e il morale va a terra. La sua ulti rialza chi è caduto, tutte le volte che volete. Non tornano uguali.' },
      chierica: [
        'Siete usciti dalla Cripta. Nessuno esce dalla Cripta.',
        'Abbiamo preso le scale. Molto sottovalutate.',
        'E avete sanguinato su ogni gradino.',
        'Quello era soprattutto lui.',
        'La prossima volta vengo con voi. Sono stanca di aspettare quaggiù con le bende pulite.',
        'Sai combattere?',
        'Non molto. Ma posso fare in modo che voi possiate ancora farlo.',
      ],
      pietra: [
        'Buongiorno. Sono la statua accanto alle scale.',
        'Ti ho appeso il mantello addosso. Due volte.',
        'Lo so. Era un bel mantello.',
        'E non hai mai detto niente?',
        'Nessuno me l\'ha mai chiesto. Mi passano davanti, e poi non tornano.',
        'Questi due tornano sempre. Di solito a pezzi.',
        'Allora davanti ci sto io. A stare fermo sono bravo.',
      ],
      gladiatrice: [
        'Nove anni in panchina. Prima riserva dell\'Arena.',
        'Nove anni? E non ti hanno mai chiamata?',
        'Mai. Così ho smesso di aspettare il mio turno.',
        'Non puoi colpire la gente quando non tocca a te.',
        'Ah no? Tu, quello grosso. Quando qualcuno colpisce te, io colpisco lui.',
        'Qualcuno mi colpisce sempre.',
        'Allora avrò molto da fare.',
      ],
      fuochista: [
        'Quindi quello grosso si è spento. L\'ho tenuto acceso undici anni.',
        'Davi da mangiare al coso che voleva schiacciarci?',
        'Nessuno mi ha detto cos\'era. Ho chiesto. Hanno risposto: "Spala".',
        'E adesso che è spento?',
        'Adesso ho una pala e niente da tenere caldo.',
        'Io non brucio.',
        'Tu mi piaci. Gli altri, un passo indietro.',
      ],
      assassino: [
        'Tre anni dietro quella tenda, ad aspettare che facesse buio.',
        'Quassù non fa mai buio. È sempre il tramonto.',
        'L\'ho notato. Verso il secondo anno.',
        'E una volta buio, cosa volevi fare?',
        'Toglierla di mezzo. Voi l\'avete fatto con la luce accesa. Che modi.',
        'Io sono {lui}. Tu come ti chiami?',
        '{assassino}. Come il sole. Lo so.',
      ],
      prefica: [
        'Diciassette tombe si sono alzate e hanno camminato, stanotte. Non ne avevano pianta come si deve neanche una.',
        'Piangi per la gente? Di mestiere?',
        'Per i morti. Da queste parti il lavoro non manca.',
        'Ci serve qualcuno che rimetta in piedi le persone.',
        'Quello lo so fare. Tornano un po\' più piccoli e un po\' più freddi. Non si è mai lamentato nessuno. Non ad alta voce.',
        'Questa è la via errata. Io lì accanto non ci sto.',
        'Errata, ma arriva prima. E se tu preghi mentre io piango, la gente si dimentica perché combatteva.',
      ],
      fine: { chierica: 'Benvenuta {chierica}', pietra: 'Benvenuto {pietra}', gladiatrice: 'Benvenuta {gladiatrice}', fuochista: 'Benvenuto {fuochista}', assassino: 'Benvenuto {assassino}', prefica: 'Benvenuta {prefica}' },
    },
    // I tratti nascosti: i numeri arrivano da valoriTratto
    tratti: {
      pattoSangue: { nome: 'Patto di sangue', testo: 'Con Prima tu, ogni Benedizione toglie a {chierica} anche il {vita}% della vita massima e maledice un nemico per {turni} turni: −{difesa}% difesa, e chi non ne ha più subisce altrettanti danni in più. Sceglie prima un marchiato, poi chi ha più vita.' },
      malocchio: { nome: 'Malocchio', testo: 'I nemici maledetti fanno −{danno}% danni. Quando {chierica} cura o benedice un alleato, c\'è il {probabilita}% di probabilità che valga per tutta la squadra.' },
      albaNera: { nome: 'Alba nera', testo: 'Alba maledice anche tutti i nemici.' },
      seteBattaglia: { nome: 'Sete di battaglia', testo: 'Quando Affondo colpisce un marchiato, {lui} recupera il {cura}% della vita massima.' },
      spalleMuro: { nome: 'Spalle al muro', testo: 'Con meno del {soglia}% di vita, {lui} fa +{danno}% danni.' },
      puntoVivo: { nome: 'Punto vivo', testo: 'Quando Affondo colpisce un marchiato, restituisce {punti} punto abilità.' },
      occhioFalco: { nome: 'Occhio di falco', testo: 'Contro i nemici marchiati tutta la squadra ha +{probabilita}% di probabilità di critico.' },
      copreDuro: { nome: 'Copertura pesante', testo: 'Copertura fa +{molt}% danni.' },
      geloVivo: { nome: 'Gelo vivo', testo: 'Freccia gelida fa +{molt}% danni ai nemici marchiati.' },
      cuoreTenero: { nome: 'Cuore tenero', testo: 'Provocazione cura anche tutta la squadra: +{cura}% della vita massima.' },
      eco: { nome: 'Eco di pietra', testo: 'I danni che {pietra} rimanda a chi lo colpisce sono +{molt}%.' },
      primoPasso: { nome: 'Primo passo', testo: '{pietra} comincia ogni scontro già in Provocazione, con Granito pronto per {granito} colpo.' },
      passoSvelto: { nome: 'Passo svelto', testo: 'Ogni attacco fuori turno avvicina il prossimo turno di {gladiatrice} del {anticipa}%.' },
      lamaAssetata: { nome: 'Lama assetata', testo: 'A ogni attacco fuori turno {gladiatrice} recupera vita: {cura}% della massima.' },
      nessunoSolo: { nome: 'Nessuno resta solo', testo: 'Fuori turno risponde per chiunque venga colpito, non solo per il solito alleato.' },
      caldoBuono: { nome: 'Caldo buono', testo: 'Quando le braci bruciano all\'inizio del turno di un nemico, l\'alleato più ferito recupera il {cura}% della vita massima.' },
      braceViva: { nome: 'Brace viva', testo: 'Le ultime {restano} braci su un nemico non si spengono da sole.' },
      mantice: { nome: 'Respiro profondo', testo: 'Con Fiammata le braci fanno +{molt}% danni.' },
      manoTesa: { nome: 'Mano tesa', testo: 'Con una parata riuscita, chi {assassino} stava proteggendo recupera il {cura}% della vita massima.' },
      filoTeso: { nome: 'Filo teso', testo: 'Dopo Esecuzione, a {assassino} restano {filo} Filo. Ogni parata perfetta restituisce {punti} punto abilità.' },
      parolaData: { nome: 'Parola data', testo: 'Una parata fallita fa solo il {resta}% dei suoi danni, a {assassino} e a chi stava proteggendo.' },
      pelleFredda: { nome: 'Pelle fredda', testo: 'I non morti subiscono il {percentoSubiti}% di danni in meno dagli attacchi nemici.' },
      cattivaCompagnia: { nome: 'Cattiva compagnia', testo: 'Tutti fanno +{danno}% danni per ogni non morto in piedi.' },
      ultimoGrido: { nome: 'Ultimo grido', testo: 'Quando un non morto cade, tutti i nemici sono maledetti per {turni} turni e agiscono più tardi.' },
    },
    strega: {
      nome: 'La casa della strega',
      testo: 'Ognuno nasconde {numero} tratti. Svegliarne uno costa lacrime, e resta a quel personaggio.',
      e: ' e ',
      lacrime: 'Lacrime per {chi}: {numero}. Le lascia una sola ombra del cimitero: {capo}.',
      per: 'Lacrime per {chi}', nessuna: 'Non lascia lacrime', riepilogo: 'Le lacrime le lasciano le ombre del cimitero, ognuna per i suoi personaggi:',
      ombra: 'Ogni vittoria: {lacrime} lacrima per la strega, che sveglia i tratti di {chi}.',
      uscita: 'Lascia anche {lacrime} lacrima: la strega può usarla per {chi}.',
      dono: 'La strega vi dà {numero} lacrime: bastano per svegliare un tratto a testa ({chi}).',
      manca: 'Costa {costo} lacrime, ne avete {numero}',
      nascosto: '???',
      nascostoTesto: 'Sveglia quello prima per scoprirlo.',
      sveglia: 'Sveglia per {costo} lacrime',
      sveglio: 'Sveglio',
      nodo: 'Richiede {nodo} nello skill tree',
      rimborsa: 'Falli riaddormentare tutti (+{lacrime} lacrime)',
      rimborsaTesto: 'Riavrai tutte le lacrime, gratis, quando vuoi.',
      aperta: 'Nel cimitero si è accesa una luce: la strega che ci abita può svegliare i tratti nascosti dei personaggi.',
      prova: {
        nome: 'La prova della strega', breve: 'Prova {livello}', testo: 'Prima di svegliare il {quale} tratto di qualcuno, la strega vuole vedervi battere due ombre insieme.', prima: 'Prima la prova {livello}', prossima: 'Prova {livello}', zona: 'Prova {livello}: si apre finita la zona {zona}', livello: 'Difficoltà {livello} di {totale}', quali: { 1: 'primo', 2: 'secondo', 3: 'terzo' }, capi: '{primo} e {secondo}',
        ombra: 'Insieme: {capo}', regola: 'Stesse mosse che nella torre, ma tutti e due sono misurati sul vostro party: gear, livelli, skill tree, tratti. Basta vincere una volta.', senzaBuff: 'Niente buff. Se cadete non perdete nulla.', inPalio: 'Tratti', sfida: 'Affronta la prova',
        uscita: 'La strega annuisce', uscitaTesto: 'Avete superato la prova. Da adesso può svegliare il {quale} tratto di ognuno.', sconfitta: 'Il gatto chiude gli occhi', sconfittaTesto: 'Non perdete nulla. La strega vi farà riprovare quando volete.', ritorna: 'Torna dalla strega',
        riprendiTesto: 'Siete a metà della prova della strega, contro {capo}. Quello che compri adesso vale dal prossimo scontro.', abbandonaTesto: 'Lasciate la prova della strega. Non perdete nulla, e potete riprovare quando volete.', inCorso: 'Nella prova della strega.',
      },
    },
    cimitero: {
      nome: 'Il cimitero', breve: 'Cimitero', forza: 'Forza', testo: 'Una tomba per ogni guardiano e boss. Batteteli nella torre e la loro si apre: dentro vi aspetta la loro ombra.',
      ombra: 'Ombra: {capo}', regola: 'Stesse mosse che nella torre, ma la sua forza è misurata sul vostro party: contano gear, livelli, skill tree e tratti. I guardiani sono più deboli.', senzaBuff: 'Niente buff e niente oro. Se cadete non perdete nulla.',
      premioPrima: 'Prima vittoria: {essenza} essenza. Poi {poi} ogni volta.', premio: 'Ogni vittoria: {essenza} essenza.', vinte: 'Volte che avete battuto quest\'ombra: {volte}.', sfida: 'Affronta l\'ombra',
      chiusa: 'Tomba chiusa', chiusaTesto: 'Qui non c\'è ancora nessuno. Si apre quando battete il suo ospite nella torre.', aperte: 'Tombe aperte: {aperte} su {totale}.',
      uscita: 'L\'ombra torna a dormire', uscitaTesto: 'Riportate a casa {essenza} essenza.', sconfitta: 'L\'ombra era più forte', sconfittaTesto: 'Non perdete nulla. Quando volete riprovare è sempre qui.', ritorna: 'Torna al cimitero', inPalio: '{essenza} essenza',
      riprendiTesto: 'Siete al cimitero, contro un\'ombra: {capo}. Quello che compri adesso vale dal prossimo scontro.', abbandonaTesto: 'Lasciate lo scontro con quest\'ombra: {capo}. Non perdete nulla, e potete riprovare quando volete.', inCorso: 'Al cimitero, contro un\'ombra: {capo}.',
    },
    // La Stampede: tutti i boss escono dalle tombe
    stampede: {
      nome: 'La Stampede', breve: 'Stampede', testo: 'Tutti i guardiani e i boss che avete sepolto, fino al Giardino d\'inverno, stanno uscendo dalle tombe. Tutti insieme.',
      regola: '{ondate} ondate. In ognuna le due squadre combattono una volta a testa, contro un boss e un guardiano a caso, forti quanto voi. In uno degli scontri i guardiani sono due. I boss chiamano ancora i loro aiutanti.', buff: 'Prima di ogni scontro la gilda offre {numero} buff. Ne scegliete uno, e vale solo per quello scontro.',
      rischio: 'Se cade anche una sola squadra, o ve ne andate, il Giardino d\'inverno va rifatto dal piano {piano}.', premioPrima: 'Prima vittoria: {essenza} essenza. Poi {poi} ogni volta.', premio: 'Ogni vittoria: {essenza} essenza.', apre: 'Se vincete si apre la strada per {regione}.', vinte: 'Volte che l\'avete fermata: {volte}.',
      come: 'Come funziona', premi: 'Premio e rischio', forma: 'Due squadre da {numero}, con chi volete.', squadra: 'Squadra {numero}', fuori: 'Resta fuori', divisi: '{lui} e {lei} sono divisi: niente ulti insieme e niente Intesa.', sfida: 'Giù nella fossa',
      persa: 'Vi hanno travolti, e le tombe si sono richiuse. Rifate il Giardino d\'inverno dal piano {piano}, e torneranno.', mancano: 'Servono due squadre da {numero}. Personaggi che mancano: {mancano}.',
      ondata: 'Ondata {ondata} di {totale}', scontro: 'Scontro {numero}', vinto: 'Vinto', prima: 'Tocca uno scontro per scambiare le squadre.', poi: 'Primo scontro vinto. Adesso tocca a: {squadra}.', entra: 'Combatti', offre: 'La gilda offre un buff', perScontro: '{squadra}. Vale solo per questo scontro.', inUso: 'Il buff di questo scontro',
      escono: 'La terra si apre. Stanno uscendo.', uscita: 'Le tombe tacciono di nuovo', uscitaTesto: 'Riportate a casa {essenza} essenza.', aperta: 'La strada per {regione} è aperta.', sconfitta: 'Vi hanno travolti', sconfittaTesto: 'Vi risvegliate nel vostro letto. Il Giardino d\'inverno va rifatto dal piano {piano}.', ritorna: 'Torna al cimitero',
      riprendiTesto: 'Siete al cimitero, e i boss morti stanno uscendo. Andarsene vale come perdere.', abbandonaTesto: 'Lasciate il cimitero a loro. Il Giardino d\'inverno va rifatto dal piano {piano}.', inCorso: 'Al cimitero, contro la Stampede.',
      torre: 'La strada è chiusa', torreTesto: 'Qualcosa di pesante si muove sotto al cimitero. La porta per {regione} non si apre finché non smette.', torrePersa: 'Battete di nuovo i guardiani e la Giardiniera, dal piano {piano}, e le tombe si riapriranno.',
    },
    // I Sotterranei: ondate, triplica o niente
    strade: {
      forza:   { nome: 'Forza', testo: 'Un buff per colpire più forte.' },
      fuoco:   { nome: 'Fuoco', testo: 'Un buff per bruciare i nemici.' },
      difesa:  { nome: 'Difesa', testo: 'Un buff per restare in piedi.' },
      energia: { nome: 'Energia', testo: 'Un buff per punti abilità, energia o Intesa.' },
      stelle:  { nome: 'Stelle', testo: 'Un buff che c\'è solo qui, quasi sempre contro gli scudi.' },
      oro:     { nome: 'Oro', testo: '{oro} oro in più e basta: niente buff.' },
    },
    materiali: {
      medaglie: 'Medaglie', pergamene: 'Pergamene', quanti: { medaglie: '{numero} medaglie', pergamene: '{numero} pergamene' }, tutti: '{medaglie} medaglie e {pergamene} pergamene',
      titolo: 'Livelli', testo: 'I personaggi salgono sconfiggendo i nemici della torre, fino al livello massimo di ogni zona, oppure con le medaglie. Le pergamene alzano una skill. La torre dà medaglie e pergamene solo la prima volta che superi un piano, i Sotterranei ogni volta. L\'esperienza va solo a chi è in squadra. Una skill può salire ogni {ogni} livelli del personaggio.',
      primaVolta: 'Prima volta su questo piano: +{medaglie} medaglie, +{pergamene} pergamene.', trovati: 'Medaglie e pergamene, prima volta',
      esperienza: 'Esperienza {adesso}/{soglia}', saliti: 'Salgono di livello: {elenco}', salito: '{chi} {livello}', capZona: 'Livello massimo qui: {livello}',
      livello: 'Livello {livello}', alza: 'Alza: {costo}', manca: '{costo}, ne hai {numero}', massimo: 'Livello più alto',
      bloccoRegione: 'Finisci {regione} per salire ancora', bloccoLivello: 'Prima alza {chi}',
    },
    ondate: {
      nome: 'I Sotterranei', breve: 'Sotterranei', testo: 'Un\'ondata dopo l\'altra sotto la torre, senza buff. La prima è come il piano 1, poi i nemici sono ogni volta più forti.', da: '{regione}: i nemici vengono dall\'ultima zona esplorata.',
      regola: 'Vinta un\'ondata si sceglie: uscire con il bottino, o rischiarlo con la prossima. Vincerla lo moltiplica per {ondate}, o per {miniboss} se c\'era un miniboss. Se cadete lo perdete tutto.', senzaEssenza: 'Quaggiù non c\'è essenza.', premi: 'Bottino, ondata per ondata', scegliCompagni: 'Chi viene con voi? Al massimo {posti}: scegli chi resta al villaggio, poi chi prende il suo posto.', scegliUlti: 'La ulti di {lui} e {lei}. Se ne porta una sola.',
      oro: '{oro} oro', oroMateriali: '{oro} oro, {medaglie} medaglie e {pergamene} pergamene', entra: 'Scendi, ondata 1', ondata: 'Ondata {ondata}', superata: 'Ondata {ondata} superata! {rilancio}?', adesso: 'Il vostro bottino: {bottino}.',
      esci: 'Esci', esciTesto: 'Portate a casa {bottino}.', rilancia2: 'Raddoppia o niente', rilancia3: 'Triplica o niente', rilanciaTesto: 'Vinta l\'ondata {ondata}, il bottino diventa {bottino}.', rischio: 'Se cadete perdete tutto.', piuForti: 'Rispetto a questa ondata, i nemici ricevono +{vita}% di vita e +{danno}% di attacco.', miniboss: 'Tra loro c\'è un miniboss: {capo}.', minibossRegola: 'Ogni {ogni} ondate tra i nemici c\'è un miniboss: i guardiani della torre, in ordine. Se il prossimo non l\'avete ancora battuto nella torre, i Sotterranei finiscono lì e il bottino è vostro.', finita: 'Ondata {ondata} superata: siete in fondo!', fine: 'Il prossimo miniboss è un guardiano che nella torre non avete ancora battuto. Tornate quando è caduto.',
      inPalio: 'In palio: {bottino}.', nienteInPalio: 'Ancora nessun bottino: vincete la prima ondata.', bottino: 'Bottino', uscita: 'Uscite con il bottino', sconfitta: 'Siete caduti all\'ondata {ondata}', perso: 'Avete perso il bottino: {bottino}.',
      oroOndate: 'Oro dalle ondate', riprendiTesto: 'Siete nei Sotterranei, ondata {ondata}. Quello che compri adesso vale dalla prossima run.',
      abbandonaTesto: 'Lasciate i Sotterranei all\'ondata {ondata} e perdete il bottino. Tutto il resto rimane, anche i buff salvati dopo il guardiano.', inCorso: 'Nei Sotterranei, ondata {ondata}.',
    },
    villaggio: {
      titolo: 'Il villaggio', valute: 'Oro {oro}, Essenza {essenza}', negozio: 'Negozio', negozioTesto: 'Spendi l\'oro in armi e armature.',
      albero: 'Skill tree', alberoTesto: 'Spendi l\'essenza per cambiare le mosse.', equip: 'Equipaggiamento', equipTesto: 'Scegli cosa indossa ognuno.',
      torre: 'Entra nella torre', torreTesto: 'Parti dal piano 1.', torreScelta: 'Scegli da dove partire.',
      personaggi: 'Personaggi', azzera: 'Azzera i progressi', indietro: 'Torna al villaggio', annulla: 'Annulla', conferma: 'Conferma',
      chiSeiFatto: 'Entra nella torre come {chi}', chiSeiSalva: 'Salva',
      daDove: 'Da dove parti?', postoLibero: 'C\'è ancora posto per un compagno.', daGuardiano: '{regione}, piano {piano}', daGuardianoTesto: 'Con i buff salvati: {elenco}.', daGuardianoOfferta: 'Devi ancora scegliere il buff raro.', daGuardianoUlti: 'Ulti di {lui} e {lei}: {ulti}.', scegliUlti: 'La ulti di {lui} e {lei}, dal piano 1. Se ne porta una sola.', scegliCompagni: 'Chi viene con voi, dal piano 1? Al massimo {posti}: scegli chi resta al villaggio, poi chi prende il suo posto.', daGuardianoCompagni: 'Con voi: {elenco}.', daUno: '{regione}, piano 1', daUnoTesto: 'Si parte senza buff.', nuovaRegione: 'Si apre una nuova zona: {regione}.', gearNuovo: 'Il negozio ora vende armi e armature molto più forti.',
      fabbro: 'Fabbro', fabbroTesto: 'Spendi l\'oro per rendere normali i critici.', tempra: 'Tempra', critico: '{percento}% di critico, danno x{molt}',
      fabbroNota: 'La tempra resta al personaggio, qualunque arma impugni. Quando {lui} e {lei} colpiscono insieme con la ulti, vale la media dei due.', fabbroAperto: 'Il fabbro ha riaperto: tempra il party per fare più critici.',
      sovratempra: 'Sovratempra', sovratempraTesto: 'Ogni 1% di critico oltre il 100% diventa +{percento}% di danno critico. Contano anche i buff e i bonus presi nella torre. La sola Tempra arriva al {massimo}%: sotto il 100% non fa niente.', sovratempraPrima: 'Prima porta la Tempra al massimo',
      votiva: 'Tempra votiva', votivaTesto: '{chierica} carica la ulti più in fretta quando la squadra è ferita: +{percento}% energia per ogni 1% di vita che manca in quel momento a tutta la squadra. Chi è a terra conta per intero.',
      inRosso: 'Conto in rosso', inRossoTesto: 'Per Il conto, la vita persa dalla squadra vale x{conta}. E quando {assassino} lo usa, per quel colpo la difesa di ogni nemico vale −{percento}%, qualunque fosse: tutti subiscono il {percento}% di danni in più.',
      perdiBuff: 'Partire dal piano {piano}?', perdiBuffTesto: 'Perdi per sempre questi buff salvati: {elenco}. Oro, essenza, gear e skill restano.', perdiBuffSi: 'Parti dal piano {piano}',
      azzeraTitolo: 'Azzerare tutti i progressi?', azzeraTesto: 'Perdi per sempre oro, essenza, gear, skill tree e buff salvati. Nomi e lingua restano.', azzeraSi: 'Cancella tutto',
      nessuno: 'nessuno',
      livello: 'Livello {livello}/{massimo}', ora: 'Ora: {effetti}', prossimo: 'Prossimo: {effetti}', risultato: '{chi}: {prima} → {dopo}',
      compra: 'Compra per {prezzo} oro', scontato: 'Livello superato: -{percento}%', manca: '{prezzo} oro, te ne mancano {manca}', preso: 'Completo', posseduto: 'Posseduto', daMettere: 'Prende il posto di: {base}. Si mette in Equipaggiamento.',
      bottega: 'Sala d\'armi', bottegaTesto: 'Le ulti condivise. I loro nodi sono nella pagina dello Skill tree, e il gear per le ulti è qui sopra con tutto il resto.', ultiInsieme: '{ulti} ({chi})', dopoZona: '{prezzo} oro, dopo aver finito {regione}', ultiPrima: 'Prima compra {ulti}',
      unici: '{capo} lascia {numero} pezzi unici che non sono in vendita. Trovati: {trovati}/{numero}.',
      breve: 'vita {vita}, attacco {attacco}', attributi: 'Vita {vita}, attacco {attacco}, velocità {velocita}', indossato: 'Indossato', lvBreve: 'liv. {livello}',
      sblocca: 'Sblocca per {costo} essenza', mancaEssenza: '{costo} essenza, te ne mancano {manca}', sbloccato: 'Sbloccato', richiede: 'Richiede {nodo}', richiedeRegione: 'Si apre finendo {regione}',
      rimborsato: 'Lo skill tree è nuovo: ti sono tornate tutte le {essenza} essenze che avevi speso.', nodoZona: 'Anello: {regione}', nodoSempre: 'Aperto da subito',
      rimborsa: 'Rimborsa tutto (+{essenza} essenza)', rimborsaMedio: 'Rimborsa tutto (+{essenza})', rimborsaCorto: 'Rimborsa tutto',
      rimborsaRamo: 'Rimborsa {chi} (+{essenza} essenza)', rimborsaRamoMedio: 'Rimborsa {chi} (+{essenza})', rimborsaRamoCorto: 'Rimborsa {chi}', rimborsaRamoSolo: 'Rimborsa', maxa: 'Maxa {chi} (−{essenza} essenza)', maxaMedio: 'Maxa {chi} (−{essenza})', maxaCorto: 'Maxa {chi}', maxaSolo: 'Maxa',
      rimborsaTesto: 'Il rimborso è completo e gratuito, quando vuoi.',
      adatta: 'Già finita: ora i nemici si adattano alla vostra squadra: gear, livelli, skill tree e tratti.', adattaBreve: 'Nemici alla vostra altezza.', adattaPrima: 'Da adesso qui i nemici si adattano alla vostra squadra: gear, livelli, skill tree e tratti.',
      clausoleTitolo: 'Clausole', clausoleTesto: 'Run più difficili, più oro. Valgono solo nella torre, nelle regioni che avete già finito.', clausoleCasa: 'In Casa non valgono.', clausoleOro: '+{oro}% oro', clausoleAperte: 'Si aprono le clausole: prima di una run potete accettare condizioni più dure in cambio di più oro.', clausoleAccettate: 'Clausole: {elenco} (+{oro}% oro).', clausoleNessuna: 'Nessuna clausola accettata.', clausolaAccetta: 'Accetta', clausolaTogli: 'Togli',
      guadagni: 'Riportate a casa', oroNemici: 'Oro dai nemici', oroPiani: 'Oro dai piani superati', essenzaCapi: 'Essenza da guardiano e boss', essenzaBuff: 'Essenza dalla vendita dei buff', essenzaOmbre: 'Essenza dall\'ombra', oroUnici: 'Oro dal boss', oroClausole: 'Oro dalle clausole',
      totale: 'Totale', pezzo: 'Nuovo pezzo unico: {pezzo}', niente: 'Niente, questa volta.', finora: 'Finora in questa run: {oro} oro, {essenza} essenza.',
      salvatiBuff: 'I buff che avevate dopo il guardiano sono al sicuro: potete ripartire dal piano {piano}.',
      nonSalva: 'Questo browser non permette di salvare. Chiudendo la pagina perderai i progressi.',
      illeggibile: 'Il salvataggio precedente non era leggibile e il gioco è ripartito da zero. Una copia del vecchio salvataggio è stata conservata.',
      esporta: 'Salva su file', importa: 'Carica da file',
      riprendi: 'Riprendi la run', riprendiTesto: 'Siete al piano {piano}, con {buff} buff. Quello che compri adesso vale dalla prossima run.',
      soloGrafica: 'Le zone a due squadre si giocano solo nella versione grafica. La run resta salvata.',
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
    motivi: { dimenticata: 'L\'avete dimenticata', coperta: 'Solo la carta che giri', turno: 'Non è il suo turno', punti: 'Punti insufficienti', adesso: 'Non si può usare adesso', aTerra: '{chi} è a terra', preso: '{chi} è dalla loro parte',
              conto: 'La squadra ha perso ancora poca vita', energia: 'Energia non ancora carica', cariche: 'Non hanno tutti e due l\'energia che serve', marchio: 'Nessun nemico marchiato', alleato: 'Già tutti benedetti', attivo: 'Già attivo', suoTurno: 'Solo nel turno di {chi}', prossimo: 'Pronta dal prossimo turno di {chi}', legge: 'Vietata dalla legge', lezione: 'Prima segui la lezione', riposo: 'Usata nel turno prima, torna al prossimo' },
    leggi: {
      silenzio: { nome: 'Silenzio', testo: 'Niente ulti.' },
      puntualita: { nome: 'Puntualità', testo: 'Niente mosse che spostano i turni.' },
      parita: { nome: 'Parità', testo: 'Non colpire un nemico appena colpito dalla mossa prima.' },
      omerta: { nome: 'Omertà', testo: 'Niente mosse sugli alleati.' },
      ozio: { nome: 'Ozio', testo: 'Niente attacchi base.' },
      austerita: { nome: 'Austerità', testo: 'Niente mosse che costano punti.' },
    },
    clausole: {
      togaNera: { nome: 'Toga nera', testo: 'I nemici hanno +{vita}% vita e fanno +{danno}% danni.' },
      cauzione: { nome: 'Cauzione', testo: 'Punti abilità massimi −{punti}.' },
      senzaAppello: { nome: 'Senza appello', testo: 'Niente riposo prima del boss.' },
    },
    stati: { dono: 'Scudo in prestito {scudo}', scoppia: 'Scoppia quando cade', ruolo: { healer: 'Healer', tank: 'Tank', scudi: 'Scudi', spalla: 'Follow-up', dot: 'DoT', parata: 'Parata', controllo: 'Controllo' }, reati: 'Reati {reati}', assolto: 'Assolto', sconforto: 'Morale basso {turni}', lento: 'Rallentato {turni}', scotta: 'Scottato {turni}', protetto: 'Protetto', certo: 'Critico sicuro', cerone: 'Cerone {cerone}', posa: 'In posa', dirige: 'Dirige lui', duro: 'Al massimo {percento}% a colpo', rende: 'Resto', ferita: 'Sanguina {ferita}', filo: 'Filo {filo}', cupola: 'Scudo {scudo}', rinasce: 'Si cura sotto il {percento}%', barra: 'Barra di vita {barra}/{barre}', aTerra: 'A terra', nonSiRialza: 'Non si rialza', nonSiRialzaBreve: 'Fuori', rialzato: 'Rialzo usato', guardia: 'Guardia', copertura: 'Copertura', benedetto: 'Benedizione', provoca: 'Provoca', vetro: 'Vetro {lastre}', esposto: 'Esposto', maledetto: 'Maledetto {turni}', granito: 'Granito', agguato: 'Agguato', raffica: 'Tocca a me', vigila: 'Nessuno passa {vigila}', cova: 'Braci tenute {cova}', nonMorto: 'Non morto', pallore: 'Pallore {pallore}', demoralizzato: 'Demoralizzato {demoralizzato}', radunato: 'Radunato', oscuro: 'Oscuro', sacro: 'Sacro', maleficio: 'Blood Curse {turni}', sangue: 'Sangue maledetto {sangue}', fuoriTurno: 'Fuori turno', schiena: 'Schiena', promessa: 'Promessa {promessa}', ancora: 'Agisce ancora', rischio: 'Può cadere!', marchiato: 'Marchiato', sbilanciato: 'Sbilanciato', fuoco: 'In fiamme {turni}', braci: 'Braci {braci}', calore: 'Calore {livello}', incandescente: 'Incandescente', carico: 'Carico', fase2: 'Fase 2', tu: 'Tu', sfidato: 'In sfida',
             riduzione: 'Danni subiti x{molt}', difesa: 'Difesa {percento}%', resisteFuoco: 'Fuoco -{percento}%', temeFuoco: 'Fuoco +{percento}%', tenace: 'Ritardi -{percento}%' },
    ui: {
      titolo: 'Prototipo di combattimento', gioco: 'Next Floor',
      chiSei: 'Chi vuoi essere?', chiSeiTesto: 'L\'altra persona è cresciuta con te. Combattete insieme e scegli tu le mosse di tutti.',
      nome: 'Nome', attaccoBase: 'Attacco', abilita: 'Abilità', insieme: 'Ulti, insieme', sola: 'Ulti, da soli', sinergia: 'Con {altro}', propria: 'Ulti', lingua: 'Lingua', piano: 'Piano {piano}/{totale}', round: 'Round {round}', buff: 'Buff {numero}',
      nessunBuff: 'Nessun buff', velocita: 'Velocità doppia', auto: 'Auto',
      turni: 'Chi agisce ora e le prossime {numero} azioni', punti: 'Punti abilità {punti}/{massimo}', intesa: 'Intesa {livello}/{massimo}', combo: 'Combo! Intesa {livello}: +{percento}% danni per {lui} e {lei}.',
      colpisceTutti: 'Colpisce tutti', passiva: 'Passiva', subira: 'subirà {danno}', schegge: '-{danno}', perTutti: '{mossa} arriva a tutta la squadra!', maledice: '{chi} è sotto maledizione: −{difesa}% difesa per {turni} turni.', saraMaledetto: 'maledetto', tornano: 'Il vetro si ribella: le schegge colpiscono {chi}.', soloCura: '+{cura}', curaScudo: '+{cura}, scudo +{scudo}', soloScudo: 'scudo +{scudo}', benedice: '+{percento}% danni', scudo: '(scudo {assorbito})', scudoPerso: 'Scudo −{assorbito}', scudoPreso: 'Scudo +{scudo}', aChi: 'a {chi}', aChissa: 'a chissà chi', punto: '+{punti} punto abilità per voi', innocuo: 'innocuo', aTutti: 'a tutti', calorePiu: '+{livelli} calore', sfoga: 'sfoga il calore', ritarda: 'ritarda il turno', favoreMeno: 'favore {favore}', pubblicoDecide: 'decide il pubblico', saldaSe: '+{lastre} vetro', saldaTutti: '+{lastre} vetro a tutti', rotteDecidono: 'più forte con meno vetro', siRompe: '{chi}: si rompe un vetro.', siEspone: '{chi}: vetro finito. È il momento!', infranto: '{chi} è in pezzi: colpisci adesso!', bigBang: 'Big Bang!', siSalda: '{chi}: il vetro torna intero.',
      alzaSe: 'rialza lo scudo', alzaTutti: 'rialza gli scudi', immune: 'Immune', scudoRompe: '{danno}: lo scudo cede!', scudoCritico: '{danno}/{scudo}: serve un critico', scudoRegge: '{danno}/{scudo}: non basta', scudoRompeBreve: '{danno}: cede!', scudoCriticoBreve: '{danno}/{scudo} crit.', scudoReggeBreve: '{danno}/{scudo}', scudoPassa: '{passa} sotto allo scudo', cadeColpo: '{danno}: cade!', siCurera: '{danno}: si curerà', reggeScudo: '{chi}: lo scudo regge.', rompeScudo: '{chi}: lo scudo cede. È il momento!', rialzaScudo: '{chi}: lo scudo torna su.', tornaLuce: 'Lo scudo rimanda la luce: brucia {chi}.', rinasce: '{chi}: "Non è ancora ora." Va finito con un colpo solo.', siSiede: '{chi} si siede: "Pensaci tu."', siRialza: '{chi} si alza: "Devo fare tutto io?"', nuovaBarra: '{chi} comincia un\'altra barra di vita.',
      favore: 'Pubblico {favore}', favoreParty: 'voi fate +{percento}%', favoreNemici: 'i nemici fanno +{percento}%', annoia: 'Ripetuta: il pubblico si annoia', ovazione: 'Ovazione! Punti +{punti}, energia +{energia}.', favoreSu: 'Il pubblico esulta: favore {favore}.', favoreGiu: 'Il pubblico fischia: favore {favore}.', siSfida: '{chi} sfida {bersaglio}.', poi: 'poi', protegge: '(protegge {chi})',
      ultiPronta: 'Carica', ultiChiesta: 'Tra un attimo scegli il bersaglio', ultiPrenotata: '{mossa}: tra un attimo.', ultiAuto: 'Con Auto attivo le ulti partono da sole.',
      scegliMossa: 'Tocca a {chi}: scegli una mossa.', primaMossa: 'Prima scegli una mossa qui sotto, poi il nemico.',
      scegliBersaglio: '{mossa}: scegli il nemico da colpire.', scegliAlleato: '{mossa}: scegli un alleato.', nonAlleato: '{mossa}: non su questo alleato.', nonNemico: '{mossa}: questa mossa è per gli alleati.', nonMarchiato: '{mossa}: questo nemico non è marchiato.', bloccata: '{mossa}: {motivo}.',
      azione: '{chi}: {mossa}.', azioneSu: '{chi}: {mossa} su {bersagli}.', ulti: '{lui} e {lei}: {mossa} su {bersagli}!', ultiInsieme: '{lui} e {lei}: {mossa}!', ultiInDue: '{uno} e {due}: {mossa}!',
      leggeAdesso: 'In vigore', leggeDopo: 'Prossima', nessunaLegge: 'Ancora nessuna', legge: 'In vigore: {leggi}.', condanna: '{chi} infrange la legge: {leggi}!', appello: 'Appello accolto: questa volta non conta.', assoluzione: 'Assolti! Il prossimo attacco di ognuno fa +{percento}% danni.', vietata: 'Vietata: {leggi}', vietataPrima: '{mossa} è vietata ({leggi}): −{danno} vita, −{energia} energia e 1 reato. Sceglila di nuovo per farla lo stesso.', vietataAppello: '{mossa} è vietata ({leggi}), ma avete ancora un appello. Sceglila di nuovo per farla lo stesso.', pena: '−{danno}: vietata', accusa: 'reati +{reati}', perReato: 'peggio con i reati', riscrive: 'la prossima legge vale subito', puliti: 'Round puliti {serie}/{massimo}',
      ritorno: 'torna: {danno}', restituito: '{chi} restituisce una parte dei danni!', carte: '{chi} gira le vostre carte e nasconde la vita di {nomi}: turni rimasti, {turni}.', mescola: 'Occhio alle carte: si mescolano.', scegliCarta: 'Tocca a {chi}: scegli una carta coperta.',
      traLoro: { provoca: 'si colpisce solo lì', altri: '{chi} sta provocando: le mosse su uno solo non arrivano agli altri.', provocaOra: '{chi} provoca: le mosse su uno solo vanno per forza lì.', segue: 'poi colpisce {chi}', succhia: 'cura i suoi', scoppia: 'poi cade', copre: 'carte coperte, turni: {turni}',
        dono: '{chi} riceve uno scudo.', donoRotto: '{chi}: lo scudo in prestito è finito.', seguito: '{chi} colpisce subito dopo!', ripreso: '{chi} cura i suoi.', rialza: '{chi} si rialza!' },
      cartaCara: '{mossa} adesso non si può usare: scegli un\'altra carta.', carteFinite: 'Le carte tornano scoperte, e si rivede la vita di tutti.', vitaNascosta: '???',
      contro: '{chi} contrattacca {altro}!', controTesto: 'Difenditi: fermalo sul verde', controPerfetta: 'Difesa perfetta! Nessun danno.', controBlocco: 'Resisti: passa solo una parte del colpo.', controFallita: 'Il contrattacco arriva intero.', contrattacca: 'risponde: {danno}', simettePosa: 'risponderà a chi lo colpisce', trucca: 'cerone +{strati}', controPrevisto: 'risposta: −{danno}', perStrato: 'peggio con il cerone',
      camerino: 'Camerino', camerinoTesto: 'C\'è il fabbro: cambia gratis gli effetti dei critici, solo per questa run.', effettiTitolo: 'Effetti dei critici', effettiTesto: 'Cosa fa un critico, uno per personaggio. Si cambia quando si vuole, gratis. Non vale per i colpi che {lui} e {lei} fanno insieme.', effettoAdesso: 'In uso', effettoScegli: 'Usa questo', effettiAperti: 'Il fabbro ha una novità: ora i critici possono fare di più.',
      parata: 'Para!', parataTesto: 'Ferma il segno sul verde', parataAuto: 'In Auto para da solo', para: '{chi} proverà a pararlo', siPara: '{chi} punta {altro}: {assassino} si mette in mezzo!', perfetta: 'Parata perfetta! Il colpo torna indietro.', bloccoParata: '{chi} blocca quasi tutto.', perfettaTutti: 'Parata perfetta! Dietro {pietra} siete tutti al riparo.', bloccoTutti: '{chi} blocca quasi tutto. Dietro {pietra} gli altri ne prendono meno.', fallita: 'Parata mancata.', rabbia: '{chi} è su tutte le furie e agisce prima!',
      siMetteDavanti: '{chi} protegge {altro}.', risponde: '{chi}: {mossa} su {bersagli}.', rialzato: '{chi} torna in piedi! Se cade ancora non si rialza.', ritardato: 'Il turno di {chi} è ritardato.', anticipato: 'Adesso tocca a {chi}.', turnoRubato: '{chi} ruba il turno!',
      esplode: '{chi} esplode!', cade: '{chi} è a terra.', sconforto: 'Il morale crolla: −{percento}% danni per chi è ancora in piedi.', ripresa: 'Il morale torna su!', nonMorto: '{chi} si rialza da non morto: −{tolta} vita massima.', rivali: '{uno} e {due} nella stessa squadra: niente punti abilità e {strati} strati di demoralizzazione per tutti, −{percento}% danni.', rivaliPrima: '{uno} e {due} non possono stare insieme: non si guadagnano punti abilità e tutti fanno −{percento}% danni per tutto lo scontro.', furia: '{regione} si infuria: danno dei nemici x{molt}. Dopo il round {fine} cadono tutti.', furiaBreve: 'furia x{molt}', crollo: 'Il round {fine} è finito. {regione} si chiude su di voi.',
      pianoSuperato: 'Piano {piano} superato: scegli un buff', recupero: 'Vita recuperata: {elenco}.',
      guardianoVinto: 'Guardiano sconfitto: scegli un buff raro', fase2: '{chi} fa sul serio: fase 2!',
      percorso: 'Piano {piano}: da che parte?', percorsoUnico: 'Piano {piano}: una strada sola', percorsoTesto: 'Ogni strada ha i suoi nemici e il suo premio.', percorsoNemici: 'Nemici: {elenco}.',
      percorsoOro: 'Avete trovato {oro} oro in più.', percorsoCapo: 'Il guardiano: {capo}. Se vincete scegliete un buff raro.', percorsoRiposo: 'Niente nemici: vi riposate prima del boss.', percorsoVai: 'Avanti',
      riposo: 'Piano {piano}: riposo', riposoTesto: '{elenco}. Dopo c\'è il boss: scegli una cosa sola.',
      cura: 'Riposa', curaTesto: 'Tutti recuperano il {percento}% della vita.', potenzia: 'Allenati', potenziaTesto: 'Potenzia uno dei tuoi buff.',
      potenziaNo: 'Nessuno dei tuoi buff si può potenziare.', potenziaTitolo: 'Scegli il buff da potenziare', prima: 'Ora: {testo}', dopo: 'Dopo: {testo}', indietro: 'Indietro',
      riepilogo: 'Round totali: {round}.',
      sconfitta: 'Siete caduti al piano {piano}',
    },
  },
};

// I nodi piccoli hanno nome e testo della loro statistica
for (const testi of Object.values(TESTI)) for (const [nodi, scritti] of [[DATI.nodi, testi.nodi], [DATI.gilda.nodi, testi.gilda.nodi]]) for (const [id, { piccolo, ramo, stat }] of Object.entries(nodi)) if (piccolo) {
  const { nome, testo } = testi.nodiPiccoli[Object.keys(stat)[0]];
  scritti[id] = { nome, testo: testo.replace('{chi}', ramo === 'coppia' ? testi.nodiPiccoli.coppia : `{${ramo}}`) };
}

// traduci('it', 'skill.affondo.testo', { danno: 34, moltMarchiato: 2 })
// {lui}, {lei}, {chierica}, {pietra}, {gladiatrice} e {fuochista} sono i nomi dei personaggi: quelli predefiniti, se chi chiama non ne passa altri
// I numeri con la virgola della lingua, e da diecimila in su con le migliaia separate: 1000000 non deve sembrare 100000.
// Il punto vale in tutte e due le lingue: l'ha scelto Juan. In inglese è anche quello dei decimali, che però hanno al massimo due cifre
function traduci(lingua, chiave, valori) {
  const nomi = Object.entries({ ...TESTI[lingua].personaggi, ...TESTI[lingua].gilda.personaggi }).map(([id, p]) => [id, p.nome]);
  valori = { ...Object.fromEntries(nomi), ...valori };
  const testo = chiave.split('.').reduce((o, k) => o[k], TESTI[lingua]);
  const { decimale, migliaia } = TESTI[lingua];
  const cifre = n => { const [intero, resto] = String(n).split('.'); return (/\d{5}/.test(intero) ? intero.replace(/\B(?=(\d{3})+$)/g, migliaia) : intero) + (resto ? decimale + resto : ''); };
  return testo.replace(/\{(\w+)\}/g, (_, k) => (typeof valori[k] === 'number' ? cifre(valori[k]) : valori[k]));
}

/* =====================================================================
   3. REGOLE: nessun riferimento alla pagina né alla lingua
   ---------------------------------------------------------------------
   Lo stato è un oggetto semplice, copiabile con JSON. Le funzioni lo
   aggiornano e restituiscono un elenco di eventi da mostrare; un evento
   con "cambi" elenca le proprietà cambiate dell'unità "id".
   Fasi: 'avanza' -> chiamare avanza(); 'azione' -> chiamare esegui();
         in entrambe si può anche chiamare lanciaUlti();
         'parata' -> un nemico sta per colpire chi è protetto: chiamare risolviParata() con l'esito della barra che sta in s.parata.
                     Se c'è s.contro è invece un contrattacco, e si difende chi ha appena colpito: vale la stessa chiamata;
         'buff' -> chiamare scegliBuff(); 'riposo' -> chiamare riposa();
         'percorso' -> solo nelle regioni con le strade, prima del prossimo piano: chiamare scegliStrada() con il posto in s.strade;
         'azione' con s.leggi -> certe mosse sono vietate: infrante() dice quali leggi infrange una mossa, e chi la fa lo stesso viene condannato;
         'bivio' -> solo nei Sotterranei, a ondata vinta: chiamare rilancia() o esciOndate();
         'schieramento' con s.stampede -> prima di ogni scontro della Stampede: scambiaOndata() e entraOndata(), poi 'buff' come sempre;
         'sconfitta', 'vittoria' e 'uscita' (dai Sotterranei con il bottino, o dal cimitero dopo aver battuto un'ombra): la run è finita.
   I progressi (oro, essenza, gear, nodi, ripartenza) sono un altro oggetto
   semplice. iniziaRun() li legge per creare la run, incassa() vi riporta i
   guadagni: si può chiamare dopo ogni mossa, aggiunge solo ciò che manca.
   ===================================================================== */
function creaRegole(DATI) {
  // Le mosse e i personaggi della gilda si leggono come gli altri. idStoria: chi c'è già nel villaggio, i soli che finiscono nei progressi
  const D = { ...DATI, ...Object.fromEntries(['personaggi', 'skill', 'passive', 'ulti', 'buff', 'gear', 'nodi'].map(k => [k, { ...DATI[k], ...DATI.gilda[k] }])) }, idStoria = Object.keys(DATI.personaggi), dellaGilda = id => Object.hasOwn(DATI.gilda.personaggi, id);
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
  // Danni e cure fissi crescono con il livello e con la regione, altrimenti le armi nuove li renderebbero inutili
  const forza = livello => 1 + G.livelli.crescita * (livello - 1);
  // Contro un'ombra valgono quelli della regione più alta finita: è lei ad adeguarsi alla squadra
  const fissi = s => (s.tomba ? Math.max(...idRegioni.filter(id => s.completate[id] > 0).map(id => D.regioni[id].fissi || 1), 1) : D.regioni[s.regione].fissi || 1);
  // In una zona che segue la squadra sono quelli di chi ci arriva la prima volta, e poi seguono i nemici: i danni la loro vita, le cure i loro colpi
  const fisso = (s, n, quale = 'danno') => Math.max(1, Math.round(n * fissi(s) * (s.adatta ? forza(D.regioni[s.regione].livelloMassimo || 1) * s.adatta[quale === 'danno' ? 'vita' : 'danno'] : s.eroi.reduce((t, e) => t + forza(e.livello), 0) / s.eroi.length)));
  // Quanto rende una skill al suo livello; le ulti e le passive non ne hanno. difende: la parte di danno tolta da una difesa, che così non arriva mai a tutto
  const piuSkill = (s, id) => 1 + G.livelliSkill.crescita * ((s.livelliSkill[id] || 1) - 1);
  const difende = (s, id, parte) => 1 - (1 - parte) / piuSkill(s, id);
  // La media delle skill di un personaggio: serve a misurare quanto è forte
  const piuMosse = (s, e) => { const { skill } = D.personaggi[e.id]; return skill.reduce((t, id) => t + piuSkill(s, id), 0) / skill.length; };
  const fuocoDanno = s => fisso(s, G.fuocoDanno);
  const mediaCritici = (s, e) => 1 + Math.max(0, Math.min(1, probCritico(s, e))) * (moltCritico(s, e) - 1);   // per i danni che non fanno critico: quanto rende in media
  // Le braci bruciano con l'attacco di chi le accende, anche se nel frattempo è caduto
  const braciMassime = s => G.braci.massimo + nodo(s, 'lettoBraci', 'massimo', 0);
  function dannoBraci(s, quante) {
    if (!quante) return 0;
    const e = conPassiva(s, 'soffiaFuoco');
    return quante * e.attacco * G.braci.molt * conArma(e, 'piuBraci') * piuSkill(s, 'spargiBraci') * mediaCritici(s, e) * (1 + (ha(s, 'carboneBuono') ? valore(s, 'carboneBuono').bonus : 0));
  }
  const brucia = n => n.fuoco > 0 || n.braci > 0;
  // Difesa e resistenze di un nemico in questo momento
  const rinasceAncora = n => { const { rinasce } = D.nemici[n.tipo]; return rinasce === 'una' ? !n.rinato && !n.scala : !!rinasce; };
  const passaInMedia = tipo => 1 - (D.nemici[tipo].difesa || 0) * (1 - G.difesaAperta);   // quanto danno passa in media, contando i colpi a difesa aperta
  const intatta = n => 1 - Math.min(1, (n.spaccato || 0) / D.skill.sfondamento.ritorna);   // quanto resta di difesa e resistenze dopo uno Sfondamento
  const faccia = n => { const { facce } = D.nemici[n.tipo]; return facce && facce[((n.barra || 1) - 1) % facce.length]; };   // chi cambia difesa e resistenze a ogni barra di vita
  const difesaDi = n => faccia(n)?.difesa ?? ((n.faseDue && D.nemici[n.tipo].fase2?.difesa) || D.nemici[n.tipo].difesa || 0);   // quella con cui nasce, o della seconda fase se ne ha una sua
  const conLink = n => Math.max(difesaDi(n), Math.min(G.link.tetto, difesaDi(n) + (n.legame || 0) * G.link.difesa));
  const difesa = n => (n.sbilanciato ? 0 : conLink(n)) * intatta(n) - (n.maledetto ? D.tratti.pattoSangue.difesa : 0) - (n.corroso ? REAZIONI.corrosione.difesa : 0);
  const resistenze = n => faccia(n)?.resiste || (n.faseDue && D.nemici[n.tipo].fase2?.resiste) || D.nemici[n.tipo].resiste || {};
  const resiste = (n, elemento) => { if (n.immune === elemento) return 1; const quanto = resistenze(n)[elemento] || 0; return quanto > 0 ? quanto * intatta(n) : quanto; };   // a un elemento o a un effetto, da 1 (non lo sente) in giù: sotto lo zero ne è debole
  const resisteFuoco = n => resiste(n, 'fuoco');
  const resisteRitardo = n => 1 - (1 - (resistenze(n).ritardo || 0)) * G.tenacia.resta ** n.tenacia;
  const dannoBruciando = (s, n) => ((n.fuoco > 0 ? fuocoDanno(s) : 0) + dannoBraci(s, n.braci)) * (1 - resisteFuoco(n));
  const soffre = n => brucia(n) || n.ferita > 0 || n.sangue?.length > 0 || n.rogo > 0 || n.spore > 0;   // perde vita all'inizio del suo turno
  function valoriDi(s, id, conPotenziamento) {
    const v = { ...D.buff[id], ...(conPotenziamento && D.buff[id].potenziato) };
    for (const k of ['danno', 'cura']) if (v[k]) v[k] = fisso(s, v[k], k);
    return v;
  }
  const valore = (s, id) => valoriDi(s, id, potenziato(s, id));
  const vivi = lista => lista.filter(u => u.pv > 0);
  const unita = (s, id) => s.eroi.find(u => u.id === id) || s.nemici.find(u => u.id === id);
  const mossa = id => D.skill[id] || D.ulti[id];
  // La mossa, la passiva o la ulti con i nodi che la cambiano: quelli della gilda e quelli delle ulti condivise
  const RITOCCANO = {};                       // mossa -> i nodi che la cambiano, dal primo all'ultimo
  for (const [n, { ritocca }] of Object.entries(D.nodi)) if (ritocca) (RITOCCANO[ritocca.mossa] ??= []).push(n);
  const ritoccata = (nodi, id) => Object.assign({}, mossa(id) || D.passive[id], ...(RITOCCANO[id] || []).filter(n => nodi.includes(n)).map(n => D.nodi[n].ritocca));
  // Il gear per le ulti che qualcuno indossa: si somma a quello che c'è, anche dentro alle voci fatte di più numeri
  const somma = (k, piu) => ({ ...k, ...Object.fromEntries(Object.entries(piu).map(([v, n]) => [v, typeof n === 'number' ? Math.round(((k[v] || 0) + n) * 1e6) / 1e6 : somma(k[v] || {}, n)])) });
  const conNodi = (s, id) => {
    let k = RITOCCANO[id] ? ritoccata(s.nodi, id) : mossa(id) || D.passive[id];
    if (D.ulti[id]) for (const e of s.eroi) for (const g of e.perUlti) if (D.gear[g].ulti === id && D.gear[g].piu) k = somma(k, D.gear[g].piu);
    return k;
  };
  const quotaInDue = (s, e, id) => Math.ceil(costoPropria(s, e) * (D.ulti[id].quota ?? 1));   // quanta energia deve avere per lanciare quella ulti in due
  const pagaInDue = (s, e, id) => Math.round(quotaInDue(s, e, id) * (1 - e.perUlti.reduce((t, g) => t + (D.gear[g].inDue || 0), 0)));   // quanto gli costa davvero una ulti in due
  const protagonista = u => D.personaggi[u.id]?.ruolo === 'protagonista';
  const coppia = s => s.eroi.filter(protagonista);                 // John e Jane: Intesa, combo e la ulti insieme sono solo loro
  const diRuolo = (s, ruolo) => s.eroi.find(u => D.personaggi[u.id].ruolo === ruolo);
  // Chi ha quella passiva. In una squadra mista (vedi Stampede) lo stesso ruolo può essere di uno della storia e di uno della gilda, e certe cose sono di uno solo dei due
  const conPassiva = (s, id) => s.eroi.find(u => D.personaggi[u.id].passiva === id);
  const inDue = s => coppia(s).length === 2;                       // John e Jane sono tutti e due in squadra: da solo nessuno dei due fa combo né ulti condivise
  const healer = s => diRuolo(s, 'healer');
  // I valori di una sinergia, se i suoi due sono nella squadra e in piedi, altrimenti null
  const sinergia = (s, id) => (D.sinergie[id].tra.every(chi => unita(s, chi)?.pv > 0) ? D.sinergie[id] : null);
  // Quelle che ha una squadra, o quelle di un personaggio solo
  const sinergieDi = ids => Object.keys(D.sinergie).filter(id => D.sinergie[id].tra.every(chi => ids.includes(chi)));
  const valoriSinergia = id => ({ ...D.sinergie[id], percento: Math.round((D.sinergie[id].fiaccaTutti || 0) * 100), percentoPrima: Math.round(G.braci.fiaccaTutti * 100), percentoBlocco: Math.round((D.sinergie[id].blocco || 0) * 100) });
  // Chi la spalla tiene d'occhio: il tank, o John se il tank non c'è o è a terra
  const compagno = s => { const t = diRuolo(s, 'tank'), lui = unita(s, 'lui'); return t?.pv > 0 ? t : (lui && !lui.panca && lui) || vivi(s.eroi)[0] || s.eroi[0]; };
  const fuori = e => !!(e.preso || e.panca);                       // non è in campo, ma non è nemmeno caduto
  // Promessa da bambini: chi la riceve ha anche le mosse dell'altro, e le usa come se fosse lui
  const mosseEroe = e => (e.unione ? [e.id, e.unione.con] : [e.id]).flatMap(id => D.personaggi[id].skill);
  const conMani = (eroe, id, idSkill) => eroe?.id === id || (eroe?.unione?.con === id && D.personaggi[id].skill.includes(idSkill));
  const intervallo = u => G.durataRound * 100 / u.velocita * (u.lento > 0 ? 1 + G.debuff.lento : 1);
  const puntiMassimi = s => G.puntiBase + s.eroi.length * G.puntiPerPersonaggio - s.clausole.reduce((t, id) => t + (D.clausole.lista[id].punti || 0), 0) + (ha(s, 'piuPunti') ? valore(s, 'piuPunti').punti : 0);
  // Per quanto l'arma moltiplica una di quelle percentuali in "gear"
  const conArma = (eroe, k) => 1 + eroe[k] / 100;
  // Statistiche in più dai nodi: nodi è l'elenco di quelli sbloccati
  const dalNodi = (nodi, chi, stat) => nodi.reduce((t, id) => t + (D.nodi[id].stat?.[stat] && (D.nodi[id].ramo === chi || D.nodi[id].ramo === 'coppia' && D.personaggi[chi].ruolo === 'protagonista') ? D.nodi[id].stat[stat] : 0), 0);
  // Il critico è di chi colpisce; un colpo di John e Jane insieme (eroe null) usa la media dei due
  const delCritico = (s, eroe, k) => (eroe ? eroe[k] : coppia(s).reduce((t, e) => t + e[k], 0) / coppia(s).length);
  const probCritico = (s, eroe, b) => (G.critProbabilita + (b?.marchiato ? tratto(s, 'occhioFalco', 'probabilita', 0) : 0) + delCritico(s, eroe, 'critico') + (ha(s, 'piuCritico') ? valore(s, 'piuCritico').probabilita : 0) +
    ((eroe ? [eroe] : coppia(s)).some(e => e.benedetto) ? nodo(s, benediceNero(s) ? 'neroVivo' : 'benedettoCritico', 'probabilita', 0) : 0));
  // Con la Sovratempra la probabilità oltre il 100% diventa danno. b: chi viene colpito, perché contro i marchiati la probabilità può salire
  // Dove conta la bravura i critici non sono a caso: ogni colpo aggiunge la sua probabilità, e a 100 è critico e si toglie 100. dopo: quanti colpi prima di quello
  const contoCritico = (s, eroe) => s.conti?.[eroe?.id ?? 'coppia'] || 0;
  const segnaCritico = (s, eroe, b) => { const chi = eroe?.id ?? 'coppia', n = contoCritico(s, eroe) + Math.round(probCritico(s, eroe, b) * 100), si = n >= 100; s.conti[chi] = si ? Math.min(n - 100, 99) : n; return si; };
  const saraCritico = (s, eroe, b) => contoCritico(s, eroe) + Math.round(probCritico(s, eroe, b) * 100) >= 100;
  const moltCritico = (s, eroe, b, sicuro = false) => G.critMoltiplicatore + delCritico(s, eroe, 'critDanno') + Math.max(0, probCritico(s, eroe, b) + (sicuro ? G.critCerto : 0) - 1) * delCritico(s, eroe, 'eccesso');
  const idRegioni = Object.keys(D.regioni);
  // Dove i piani hanno due metà i gruppi sono quelli di tutte e due, prima i primi: così un numero solo dice quale gruppo è
  const pianiTutti = Object.fromEntries(Object.entries(D.regioni).map(([id, r]) => [id, r.piani.map(x => (x.mete ? { ...x, gruppi: x.mete.flat() } : x))]));
  const pianiDi = regione => pianiTutti[regione];
  const conBravura = regione => !!D.regioni[regione].bravura;
  const conMete = regione => pianiDi(regione).some(x => x.mete);
  const pianiRun = s => (s.sfida ? DATI.gilda.quest.piani : s.scuola ? pianiScuola[s.scuola.id] : pianiDi(s.regione));   // la sfida del passante e le lezioni hanno piani loro
  const pianiScuola = Object.fromEntries(Object.entries(D.scuola.lezioni).map(([id, { nemici, vita, danno, senzaScudi, leggi }]) => [id, [{ gruppi: [{ nemici, vita, danno, senzaScudi }], ...(leggi && { leggi }) }]]));
  const pianoAttuale = s => pianiRun(s)[s.piano - 1];
  function gruppo(s, tipo = null) {                        // nella torre vale il rinforzo del piano, e quello della squadra se la zona è già finita; nei Sotterranei lo stesso gruppo è più forte a ogni ondata, nel cimitero segue la squadra
    if (s.stampede) return gruppoStampede(s, tipo);
    const { torre } = pianoAttuale(s), g = gruppoDi(pianoAttuale(s).gruppi, s.gruppo, tipo, D.animali.scudati.includes(s.regione)), giri = s.ondata - 1;
    if (s.tomba === BECCHINO) return { ...g, nemici: [BECCHINO], ...s.misura };
    if (s.tomba === PROVA) return { ...g, nemici: D.strega.prova.capi, ...s.misura[capoDi(tipo)] };
    if (s.tomba) return { ...g, ...s.misura };
    if (s.sfida) return { ...g, ...s.misura[tipo] };
    if (s.scuola) return g;
    const { vita, danno } = conClausole(s), segue = s.adatta ? conBoss(s) : { vita: 1, danno: 1 }, piu = !s.ondata ? torre : giri > 0 && { vita: D.ondate.vita ** giri, danno: D.ondate.danno ** giri };
    const vena = s.vena ? D.vena : { vita: 1, danno: 1 }, qui = { ...g, vita: g.vita * vita * segue.vita * vena.vita * (piu ? piu.vita : 1), danno: g.danno * danno * segue.danno * vena.danno * (piu ? piu.danno : 1) };
    return s.ondata ? conMiniboss(s, qui, tipo) : qui;
  }
  // Il guardiano che combatte mentre il boss è seduto ("trono") non ha né lo scudo né la regola: lì vale solo quella del boss
  const supplenti = Object.values(D.nemici).flatMap(d => (d.trono ? [d.trono.chi] : [])), alPostoDi = n => !!n.evocato && supplenti.includes(n.tipo);
  const vitaDi = n => D.nemici[n.tipo].vita * (alPostoDi(n) ? 1 : D.nemici[n.tipo].conScudo || 1);   // la vita base di una barra
  // Quanto regge lo scudo di un nemico, in unità di vita base. g: il suo gruppo, che lo dice per gli animali con lo scudo
  const cupolaDi = (n, g) => g.senzaScudi || alPostoDi(n) ? 0 : n.cupola || (n.faseDue && D.nemici[n.tipo].fase2?.cupola) || D.nemici[n.tipo].cupola || g.cupola || 0;
  const vitaPiena = t => (vitaDi({ tipo: t }) + (D.nemici[t].cupola || 0)) * (D.nemici[t].barre || 1) / passaInMedia(t);
  const inMedia = (lista, f) => lista.reduce((t, x) => t + f(x), 0) / lista.length;
  // Il numero di un gruppo dice anche quali nemici sono stati sostituiti: il resto della divisione per quanti gruppi ha il piano è il gruppo,
  // il quoziente ha una cifra per nemico, 0 se è rimasto lui o la posizione dell'animale in "tipi". originali: i nemici di prima. tipo: di chi si vogliono vita e danno
  function gruppoDi(gruppi, numero, tipo = null, scudati = false) {
    const { tipi, vita, danno, cupola } = D.animali, base = gruppi[numero % gruppi.length];
    let resto = Math.floor(numero / gruppi.length);
    if (!base || !resto) return base;
    const nemici = base.nemici.map(x => { const k = resto % (tipi.length + 1); resto = (resto - k) / (tipi.length + 1); return k ? tipi[k - 1] : x; });
    if (resto) return undefined;
    const g = { ...base, nemici, originali: base.nemici };
    if (!tipi.includes(tipo)) return g;
    const colpi = x => D.nemici[x].attacco * D.nemici[x].velocita;
    const suVita = f => g.vita * vita * inMedia(base.nemici, f) / vitaPiena(tipo), scudoDi = x => D.nemici[x].cupola || 0;
    const corpo = scudati ? suVita(x => D.nemici[x].vita * (D.nemici[x].barre || 1) / passaInMedia(x)) : suVita(x => vitaPiena(x) + scudoDi(x) * cupola);
    return { ...g, vita: corpo, cupola: scudati ? D.nemici[tipo].vita * suVita(x => scudoDi(x) / passaInMedia(x)) / corpo : 0, danno: g.danno * danno * inMedia(base.nemici, colpi) / colpi(tipo) };
  }
  // Fa entrare gli animali in un gruppo di quel piano (da 1), e dà il suo numero
  function conAnimali(s, piano, gruppo) {
    const { tipi, probabilita } = D.animali, piani = pianiRun(s), { gruppi, raro } = piani[piano - 1];
    if (!probabilita || raro || piano === piani.length || conBravura(s.regione) || s.sfida || s.saggio || s.scuola || minibossOndata(s.ondata)) return gruppo;
    return gruppi[gruppo].nemici.reduce((t, _, i) => t + (casuale(s) < probabilita ? (1 + Math.floor(casuale(s) * tipi.length)) * (tipi.length + 1) ** i * gruppi.length : 0), gruppo);
  }
  // I salvataggi vecchi passano di qui prima di avere le clausole
  const conClausole = s => (s.clausole || []).map(id => D.clausole.lista[id]).reduce((t, c) => ({ vita: t.vita * (c.vita || 1), danno: t.danno * (c.danno || 1) }), D.regioni[s.regione].forza || { vita: 1, danno: 1 });
  // Il guardiano di un'altra regione è portato alla forza dei nemici dell'ondata, e così chi evoca
  function conMiniboss(s, g, tipo) {
    const capo = minibossOndata(s.ondata), M = D.ondate.miniboss;
    if (!capo) return g;
    const nemici = g.nemici.slice(0, M.compagni);
    nemici.splice(Math.ceil(nemici.length / 2), 0, capo);
    if (!tipo || g.nemici.includes(tipo)) return { ...g, nemici };
    const pv = vitaPiena, media = f => inMedia(g.nemici, f);
    const [vita, danno] = tipo === capo ? [M.vita, M.danno] : [M.evocati, M.evocati];
    return { ...g, nemici, vita: g.vita * vita * media(pv) / pv(tipo), danno: g.danno * danno * media(t => D.nemici[t].attacco) / D.nemici[tipo].attacco };
  }
  // La prova della strega: al posto di una tomba ci sono due boss, ognuno con la sua misura. Chi viene evocato ha quella di chi lo evoca
  const PROVA = 'strega';
  // L'ombra del becchino non ha un piano nella torre: si affronta come quella del primo boss, ma nel gruppo c'è solo lui
  const BECCHINO = 'becchino';
  const evoca = (capo, tipo) => [...D.nemici[capo].schema, ...(D.nemici[capo].fase2?.schema || []), ...(D.nemici[capo].atti || []).flat()].some(a => D.azioniNemici[a].chi === tipo);
  const capoDi = tipo => { const { capi } = D.strega.prova; return capi.find(c => c === tipo || evoca(c, tipo)) ?? capi[0]; };
  // Come sopra nella Stampede: chi viene evocato ha la misura del primo dei due che lo può chiamare
  function gruppoStampede(s, tipo) {
    const nemici = coppiaDi(s), chi = nemici.includes(tipo) ? tipo : nemici.find(c => evoca(c, tipo)) ?? nemici[0], { vita, danno } = s.misura[chi], insieme = D.stampede.insieme[nemici.length];
    return { nemici, vita: vita * insieme.vita, danno: danno * insieme.danno };
  }
  const coppiaDi = (s, meta = s.stampede.meta) => s.stampede.coppie[s.stampede.ondata * 2 + meta];
  const haNodo = (s, id) => s.nodi.includes(id);
  // I tratti nascosti valgono finché chi li ha è in piedi; quelli con "nodo" solo con quel nodo dello skill tree
  const haTratto = (s, id) => s.tratti.includes(id) && unita(s, D.tratti[id].per)?.pv > 0 && (!D.tratti[id].nodo || haNodo(s, D.tratti[id].nodo));
  const tratto = (s, id, campo, altrimenti) => (haTratto(s, id) ? D.tratti[id][campo] : altrimenti);
  const nodo = (s, id, campo, altrimenti) => (haNodo(s, id) ? D.nodi[id][campo] : altrimenti);
  // Quante volte valgono prima di finire o di ricaricarsi
  const usiMarchio = s => nodo(s, 'marchioDoppio', 'usi', 1);
  const usiSbilanciato = s => nodo(s, 'spazzataDoppia', 'colpi', 1);
  // Chi benedice in questa squadra: la Sacerdotessa, o la Prefica se lei non c'è
  const benediceNero = s => !unita(s, 'chierica') && !!conPassiva(s, 'cordoglio');
  const usiBenedizione = s => nodo(s, benediceNero(s) ? 'neroDoppio' : 'benedizioneDoppia', 'colpi', 1);
  const accettaBenedizione = (s, e) => !e.nonMorto && e.benedetto < usiBenedizione(s);
  const benedici = (s, ev, e) => { if (e.pv > 0 && accettaBenedizione(s, e)) cambia(ev, e, { benedetto: usiBenedizione(s) }); };
  const usiGranito = s => nodo(s, 'granitoTriplo', 'colpi', D.skill.granito.colpi);
  const usiAgguato = D.skill.agguato.apposta;
  // Quello che vale solo in una metà del piano: i nodi di un ramo, sommati, e i buff
  const nellaMeta = (s, x) => !!s.schiera && x.meta === s.schiera.meta % 2;
  const nodiMeta = (s, ramo, campo) => (s.schiera ? s.nodi.reduce((t, id) => t + (D.nodi[id].ramo === ramo && nellaMeta(s, D.nodi[id]) && D.nodi[id][campo] || 0), 0) : 0);
  const buffMeta = (s, id, campo, altrimenti) => (ha(s, id) && nellaMeta(s, D.buff[id]) ? valore(s, id)[campo] : altrimenti);
  // Le statistiche che si sommano, e quanto ne ha già chiunque senza che sia scritto tra le sue
  const PIENE = { attacco: 0, velocita: 0, critico: G.critProbabilita, critDanno: G.critMoltiplicatore - 1, energiaBase: 0, colpiForti: 0, piuPropri: 0 };
  const usiPassiva = (s, id) => ({ fuoriTurno: nodo(s, 'terzaRisposta', 'colpi', D.passive.fuoriTurno.colpi), guardia: nodo(s, 'guardiaDoppia', 'colpi', 1), copertura: nodo(s, 'coperturaDoppia', 'colpi', 1), tuono: s.gilda ? conNodi(s, 'tuono').colpi : 0 }[id] || 0);   // 0: non si ricarica
  const senzaEffetti = { guardia: 0, copertura: 0, scudo: 0, benedetto: 0, provoca: 0, granito: 0, ultima: '', schiena: 0, ancora: 0, fuoriTurno: 0, agguato: 0, raffica: 0, vigila: 0, cova: 0, maleficio: 0, attira: 0, panca: 0, pvPanca: 0, unione: null, protetto: 0, filo: 0, cerone: 0, certo: 0, sconforto: 0, reati: 0, assolto: 0, lento: 0, scotta: 0, preso: 0 };   // quello che un eroe può avere addosso in uno scontro
  // Quello che la Prefica lascia addosso: resta anche a chi cade, fino a fine scontro. vitaTolta: quanta vita massima gli manca per colpa sua. demoralizzato: gli strati di chi sta in squadra con il suo rivale
  const senzaSegni = { nonMorto: 0, pallore: 0, vitaTolta: 0, demoralizzato: 0 };
  const effettiGilda = { germogli: 0, tuono: 0, sovraccarico: 0, impeto: 0 }, pulito = s => (s.gilda ? { ...senzaEffetti, ...effettiGilda } : senzaEffetti);   // come sopra, ma solo quando gioca la squadra della gilda
  const { reazioni: REAZIONI, risonanza: RISONANZA } = D.elementi, ELEMENTI = [...new Set(Object.values(REAZIONI).flatMap(k => k.tra))];
  // Quello che le reazioni lasciano su un nemico. C'è solo quando gioca la squadra della gilda, così le run di John e Jane hanno la forma di sempre
  const senzaTracce = { traccia: '', rogo: 0, rogoTurni: 0, corroso: 0, spore: 0, radunato: 0, spaccato: 0 };
  // Vita curata in parti di quella massima
  const curaTratto = (s, ev, u, id) => { if (u?.pv > 0 && haTratto(s, id)) cura(ev, u, Math.round(u.pvMax * D.tratti[id].cura)); };
  const intesaMassima = s => ha(s, 'intesaAlta') ? valore(s, 'intesaAlta').massimo : G.intesaMassima;
  const round = (s, tempo = s.tempo) => Math.max(1, Math.ceil(tempo / G.durataRound - EPS));
  // Di quanto è moltiplicato il danno dei nemici in quel momento
  const conFuria = s => !s.scuola && (!!s.gilda || s.eroi.length > idProtagonisti.length);   // anche due soli della gilda possono curarsi e proteggersi
  const rimandata = s => G.furia.fine * (s.volte - 1);   // contro un'ombra affrontata più volte insieme arriva più tardi, come se le altre fossero già cadute
  const furia = (s, tempo = s.tempo) => (conFuria(s) ? 1 + G.furia.crescita * Math.max(0, round(s, tempo) - rimandata(s) - G.furia.round + 1) : 1);

  function cambia(ev, u, cambi, tipo = 'stato', extra = {}) {
    Object.assign(u, cambi);
    ev.push({ tipo, id: u.id, cambi, ...extra });
  }
  // Juan riceve meno cure degli altri, da chiunque arrivino
  const accolta = (u, quanto) => { const { cure } = D.personaggi[u.id] || {}; return cure ? Math.round(quanto * cure) : quanto; };
  // Rallentato: l'attesa che resta si allunga subito, e si riaccorcia quando passa
  const attesaCon = (u, lento) => (!u.lento === !lento ? u.attesa : lento ? u.attesa * (1 + G.debuff.lento) : u.attesa / (1 + G.debuff.lento));
  const debuffDi = a => ({ ...(a.lento && { lento: a.lento }), ...(a.scotta && { scotta: a.scotta }) });
  function indebolisci(ev, u, a) {
    if (u.pv <= 0 || !(a.lento || a.scotta)) return;
    const lento = Math.max(u.lento, a.lento || 0);
    cambia(ev, u, { lento, scotta: Math.max(u.scotta, a.scotta || 0), attesa: attesaCon(u, lento) }, 'debuff', debuffDi(a));
  }
  function perdeVitaMassima(ev, u, parte, segni, tipo) {
    const tolta = Math.min(u.pvMax - 1, Math.max(1, Math.round(u.pvMax * parte))), pvMax = u.pvMax - tolta;
    cambia(ev, u, { ...segni, pvMax, pv: Math.min(u.pv, pvMax), vitaTolta: u.vitaTolta + tolta }, tipo, { tolta });
  }
  // A fine scontro torna tutto com'era
  function tornaVivo(ev, u) {
    if (u.nonMorto || u.pallore || u.vitaTolta || u.demoralizzato) cambia(ev, u, { ...senzaSegni, pvMax: u.pvMax + u.vitaTolta }, 'tornaVivo');
  }
  const conPallore = (u, su) => (su ? 1 + D.passive.cordoglio.pallore * (u.pallore || 0) : (1 - D.passive.cordoglio.pallore) ** (u.pallore || 0));   // su: il suo attacco. altrimenti: quanto subisce
  function cura(ev, u, quanto) {
    if (u.lento || u.scotta) cambia(ev, u, { lento: 0, scotta: 0, attesa: attesaCon(u, 0) }, 'debuff', { via: true });
    quanto = accolta(u, quanto);
    const pv = Math.min(u.pvMax, u.pv + quanto);
    if (pv > u.pv) cambia(ev, u, { pv }, 'cura', { valore: pv - u.pv });
  }
  // Cure della Sacerdotessa: quello che supera la vita massima diventa scudo (Grazia)
  // curaLuce e scudoMassimo di chi cura crescono già con il livello: qui cresce solo la parte di base
  // da: chi cura, se non è il primo healer della squadra
  const conLivello = (s, n, da = healer(s)) => Math.round(n * forza(da.livello));
  const piuCure = (s, n, da = healer(s)) => (da ? Math.round(n * (1 + dalNodi(s.nodi, da.id, 'cure')) * conArma(da, 'piuCure')) : Math.round(n));   // senza healer resta quello che è
  const curaLuce = s => piuCure(s, (conLivello(s, D.skill.luce.cura) + healer(s).curaLuce) * piuSkill(s, 'luce'));
  const massimoScudo = (s, da = healer(s)) => (D.personaggi[da.id].passiva !== 'grazia' ? 0 : conLivello(s, D.passive.grazia.massimo) + healer(s).scudoMassimo);
  // La cura di un attacco base che cura, e quella di Veglia nera per ognuno
  const curaColpo = (s, eroe, idSkill) => (idSkill === 'luce' ? curaLuce(s) : piuCure(s, (conLivello(s, D.skill[idSkill].cura, eroe) + eroe.curaLuce) * piuSkill(s, idSkill), eroe));
  const curaVeglia = (s, eroe) => piuCure(s, (conLivello(s, D.skill.veglia.curaTutti, eroe) + Math.round(eroe.curaPiu * D.skill.veglia.parteArma)) * piuSkill(s, 'veglia'), eroe);
  const curaNormale = s => piuCure(s, (conLivello(s, D.skill.cura.cura) + healer(s).curaPiu) * piuSkill(s, 'cura'));
  const curaForte = s => piuCure(s, (conLivello(s, D.skill.cura.curaGrave) + Math.round(healer(s).curaPiu * 1.5)) * piuSkill(s, 'cura'));
  const grave = u => u.pv < u.pvMax * D.skill.cura.soglia;
  const quantoCura = (s, u) => (grave(u) ? curaForte(s) : curaNormale(s));
  // Una ulti che cura una parte della vita massima, o quella con cui rialza chi è caduto
  const chiCura = (s, k) => [k.di, k.con].map(id => id && unita(s, id)).find(e => e && D.personaggi[e.id].ruolo === 'healer') || healer(s);
  const curaDi = (s, k, u) => piuCure(s, u.pvMax * (u.pv > 0 ? k.curaParte : k.rialza || 0), chiCura(s, k));
  const scudoDi = (s, k, u) => (k.di ? piuCure(s, u.pvMax * k.scudoParte, chiCura(s, k)) : Math.round(u.pvMax * k.scudoParte));   // quello delle ulti di John e Jane non cresce con le cure della healer, che può non esserci
  function esitoCura(s, u, quanto, da) {
    quanto = accolta(u, quanto);
    const curato = Math.min(quanto, u.pvMax - u.pv);
    return { cura: curato, scudo: Math.max(0, Math.min(massimoScudo(s, da) - u.scudo, quanto - curato)) };
  }
  function curaConGrazia(s, ev, u, quanto, da) {
    const { scudo, cura: curato } = esitoCura(s, u, quanto, da), { pallore } = (da && D.passive[D.personaggi[da.id].passiva]) || {};
    cura(ev, u, quanto);
    if (curato > 0 && pallore) perdeVitaMassima(ev, u, pallore, { pallore: u.pallore + 1 }, 'pallore');
    if (scudo) cambia(ev, u, { scudo: u.scudo + scudo }, 'scudo', { valore: scudo });
  }
  const piuFeriti = s => vivi(s.eroi).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax).slice(0, unita(s, 'chierica') ? nodo(s, 'luceDoppia', 'alleati', 1) : 1);
  // Due rivali nella stessa squadra. ids: chi c'è
  const rivali = ids => G.rivali.tra.every(id => ids.includes(id)), conRivali = s => rivali(s.eroi.map(e => e.id));
  const guadagno = (s, k) => (k.guadagno && !conRivali(s) ? k.guadagno : 0);   // punti che dà un attacco base: con due rivali in squadra nessuno
  function cambiaPunti(s, ev, quanti) {
    if (quanti > 0 && conRivali(s)) return;
    const prima = s.punti;
    s.punti = Math.max(0, Math.min(puntiMassimi(s), s.punti + quanti));
    if (s.punti !== prima) ev.push({ tipo: 'punti', punti: s.punti });
  }
  // Quella di John e Jane insieme: arriva al costo della ulti che portano, e non sale finché dura Schiena contro schiena
  const energiaMassima = s => D.ulti[ultiPortata(s)].energia;
  // Con Promessa da bambini, e con quella che la segue: quanta energia in più guadagnano adesso John e Jane, in parte. Chi dei due è a terra conta per intero
  const ricaricaCoppia = s => { const due = coppia(s); return due.length ? (D.ulti[ultiPortata(s)].ferite || 0) * (1 - due.reduce((t, e) => t + Math.max(0, e.panca ? e.pvPanca : e.pv), 0) / due.reduce((t, e) => t + e.pvMax, 0)) : 0; };
  // Dalle substat: la loro energia è una sola, quindi conta la media dei due
  const ricaricaMedia = s => { const due = coppia(s); return due.length ? due.reduce((t, e) => t + (e.ricarica || 0), 0) / due.length : 0; };
  // Quello che aggiungono le substat è spesso meno di 1: i decimali aspettano in "avanzo", altrimenti un tiro basso non darebbe mai niente. chi: un eroe, o la run per John e Jane
  function dallaRicarica(chi, quanta, percento) {
    const tutto = chi.avanzo + quanta * percento / 100, intero = Math.floor(tutto + EPS);
    chi.avanzo = Math.max(0, tutto - intero);
    return intero;
  }
  function cambiaEnergia(s, ev, quanta) {
    const solo = solitario(s);
    if (solo) return cambiaEnergiaPropria(s, ev, solo, quanta);   // chi è da solo si tiene tutto: quella insieme non c'è
    if (quanta > 0 && (inDifesa(s) || scordato(s, 'ulti') || coppia(s).length === 1)) return;
    if (quanta > 0) { const piena = quanta * (D.ulti[ultiPortata(s)].carica ?? 1); quanta = Math.round(piena * (1 + ricaricaCoppia(s))) + dallaRicarica(s, piena, ricaricaMedia(s)); }
    const prima = s.energia;
    s.energia = Math.max(0, Math.min(energiaMassima(s), s.energia + quanta));
    if (s.energia !== prima) ev.push({ tipo: 'energia', energia: s.energia });
  }

  // La mossa che chi è di turno sta per fare è diversa da quella del suo turno prima, in questo scontro
  const varia = (eroe, idSkill) => !!eroe.ultima && eroe.ultima !== idSkill;

  // La ulti di un solo personaggio (null per John e Jane, che hanno quella insieme) e la sua energia
  const ultiScelta = eroe => eroe.ulti || null;
  // Tutte quelle che un personaggio può avere, la prima e quella scelta per la prossima run
  const ultiPer = idEroe => Object.keys(D.ulti).filter(id => D.ulti[id].di === idEroe && !D.ulti[id].con && !D.ulti[id].sola);
  const ultiDi = idEroe => ultiPer(idEroe)[0] ?? null;   // quella che ha da subito
  // Quelle di John o di Jane quando è in squadra senza l'altro, e da quando ci sono
  const ultiSole = idEroe => Object.keys(D.ulti).filter(id => D.ulti[id].di === idEroe && D.ulti[id].sola), soleAperte = p => p.stampede.vinte > 0;
  const daSoloIn = (ids, idEroe) => idProtagonisti.includes(idEroe) && ids.includes(idEroe) && !idProtagonisti.every(id => ids.includes(id));
  const ultiAperteDi = (p, idEroe) => [...ultiPer(idEroe).filter(id => !D.ulti[id].dopo || p.completate[D.ulti[id].dopo] > 0), ...(soleAperte(p) ? ultiSole(idEroe) : [])];
  const propriaDi = (p, idEroe) => (!ultiPer(idEroe).length ? '' : ultiAperteDi(p, idEroe).includes(p.proprie[idEroe]) ? p.proprie[idEroe] : ultiDi(idEroe));
  const solaDi = (p, idEroe) => (!soleAperte(p) ? '' : ultiSole(idEroe).includes(p.proprie[idEroe]) ? p.proprie[idEroe] : ultiSole(idEroe)[0] ?? '');
  const portataDi = (p, idEroe, ids) => (daSoloIn(ids, idEroe) ? solaDi(p, idEroe) : propriaDi(p, idEroe));   // con quella squadra. '' per chi non ne ha una sua
  // Chi è in campo da solo tra John e Jane, se ha una ulti sua
  const solitario = s => { const due = coppia(s); return due.length === 1 && D.ulti[due[0].ulti]?.sola ? due[0] : null; };
  function scegliPropria(p, idEroe, id) {
    if (!ultiAperteDi(p, idEroe).includes(id)) return false;
    p.proprie[idEroe] = id;
    return true;
  }
  // Quelle di due compagni insieme: tutte quelle di un personaggio, e quelle che la squadra in campo può fare
  const ultiInDue = Object.keys(D.ulti).filter(id => D.ulti[id].con), inDuePer = idEroe => ultiInDue.filter(id => [D.ulti[id].di, D.ulti[id].con].includes(idEroe));
  const inDueAperta = (p, id) => p.ultiComprate.includes(id), zonaUlti = (p, id) => !D.ulti[id].dopo || p.completate[D.ulti[id].dopo] > 0;   // zonaUlti: finita la zona da cui è in vendita
  // Per chi forma la squadra: che cosa fanno insieme questi personaggi, e chi manca. qui: chi è in squadra. conosciuti: tutti quelli che ci possono stare, della storia e della gilda.
  // Solo ciò che riguarda qualcuno in squadra e che i conosciuti possono fare: { id, tipo, tra, attiva, manca, chiusa }. chiusa: la regione da finire prima, o null. daComprare: una ulti in due che non si ha ancora
  // Per una reazione basta uno per elemento: tra sono tutti quelli che la possono fare, manca quelli tra cui scegliere
  function combinazioni(p, qui, conosciuti) {
    const dentro = id => qui.includes(id), prima = ids => [...ids.filter(dentro), ...ids.filter(id => !dentro(id))];
    const insieme = (id, tipo, tra, chiusa = null, daComprare = false) => (tra.some(dentro) && tra.every(x => conosciuti.includes(x)) ? [{ id, tipo, tra: prima(tra), attiva: !chiusa && !daComprare && tra.every(dentro), manca: tra.filter(x => !dentro(x)), chiusa, daComprare }] : []);
    const reazione = id => {
      const elementi = REAZIONI[id].tra, chi = elementi.map(x => conosciuti.filter(e => D.personaggi[e].elemento === x)), manca = chi.filter(l => !l.some(dentro)).flat();
      return chi.every(l => l.length) && chi.flat().some(dentro) ? [{ id, tipo: 'reazione', tra: prima(chi.flat()), elementi: [...elementi], attiva: !manca.length, manca, chiusa: null, daComprare: false }] : [];
    };
    return [...Object.keys(D.combinazioni).flatMap(id => insieme(id, 'mosse', D.combinazioni[id].tra)), ...Object.keys(D.sinergie).flatMap(id => insieme(id, 'sinergia', D.sinergie[id].tra)),
            ...ultiInDue.flatMap(id => insieme(id, 'insieme', [D.ulti[id].di, D.ulti[id].con], inDueAperta(p, id) || zonaUlti(p, id) ? null : D.ulti[id].dopo, !inDueAperta(p, id))), ...Object.keys(REAZIONI).flatMap(reazione)];
  }
  // I numeri di quelle in "combinazioni", con i nodi e i livelli delle skill che si hanno
  const valoriCombinazione = (p, id) => ({
    marchioAffondo: () => ({ moltMarchiato: D.skill.affondo.moltMarchiato, moltSbilanciato: G.moltSbilanciato, colpi: usiSbilanciato(p) }),
    spallaASpalla: () => ({ guardia: usiPassiva(p, 'guardia'), copertura: usiPassiva(p, 'copertura') }),
    rocciaLame: () => ({ colpi: usiPassiva(p, 'fuoriTurno'), percento: Math.round(difende(p, 'agguato', nodo(p, 'spallaDura', 'smorza', D.skill.agguato.smorza)) * 100) }),
    soffiareSulFuoco: () => ({ braci: D.passive.soffiaFuoco.braci }),
    micciaTuono: () => ({ percento: Math.round(ritoccata(p.nodi, 'miccia').danno * 100), colpi: ritoccata(p.nodi, 'tuono').colpi }),
    acquaRadici: () => ({ percento: Math.round(REAZIONI.fioritura.cura * (1 + ritoccata(p.nodi, 'radici').fioritura) * 100), percentoPrima: Math.round(REAZIONI.fioritura.cura * 100) }),
  })[id]();
  const ultiInsieme = s => ultiInDue.filter(id => inDueAperta(s, id) && unita(s, D.ulti[id].di) && unita(s, D.ulti[id].con));
  // Quanto paga ognuno: il costo della sua. Il conto ci mette solo il minimo per lanciarlo
  const costoPropria = (s, eroe) => { const k = D.ulti[ultiScelta(eroe)]; return k.conto ? Math.ceil(k.minimo / perPunto(s.nodi)) : k.energia; };
  // Chi fa quella mossa
  const autoriDi = (s, idSkill) => { const k = mossa(idSkill); return k.combinata ? coppia(s) : [unita(s, k.di ?? s.attore), ...(k.con ? [unita(s, k.con)] : [])]; };
  // Quanta ne può avere: di solito quella che serve per lanciarla
  const contoAperto = nodi => nodi.some(n => D.nodi[n].senzaTetto), perPunto = nodi => D.ulti.ilConto.conto * (1 + nodi.reduce((t, n) => t + (D.nodi[n].conto || 0), 0));
  function energiaPropriaMassima(nodi, ulti) {
    const k = D.ulti[ulti];
    return !k ? 0 : !k.conto ? k.massimo ?? k.energia : contoAperto(nodi) ? Number.MAX_SAFE_INTEGER : Math.ceil(k.tetto / perPunto(nodi));
  }
  // Per l'interfaccia: che parte della barra è piena, e quanti danni farebbe se la ulti è Il conto
  function caricaPropria(eroe, nodi) {
    const k = D.ulti[ultiScelta(eroe)], danno = k.conto && contoDi(eroe, nodi);
    return k.conto ? { parte: Math.min(1, danno / (k.tetto * forzaConto(eroe))), danno, minimo: k.minimo / k.tetto } : k.massimo ? { parte: eroe.energia / k.massimo, danno: eroe.energia, minimo: k.energia / k.massimo } : { parte: Math.min(1, eroe.energia / k.energia) };
  }
  // Per l'interfaccia: come si carica quella ulti, con i numeri di chi c'è in s. come: 'coppia' (John e Jane), 'sua' (attacchi, skill e colpi subiti), 'conto' (vita persa dalla squadra), 'mira' (nemici presi di mira)
  function valoriEnergia(s, id) {
    const u = D.ulti[id].torna ?? id, k = D.ulti[u], { di, mira } = k, serve = k.energia, P = G.energiaPropria;
    if (!di) {
      const conta = n => Math.round(n * (k.carica ?? 1) * (1 + ricaricaMedia(s) / 100)), base = Object.fromEntries(coppia(s).map(e => [e.id, conta(G.energiaBase + e.energiaBase)]));
      return { come: 'coppia', ulti: u, serve, base, skill: conta(G.energiaSkill), colpo: conta(G.energiaColpoSubito), combo: conta(G.energiaCombo), ferite: Math.round((k.ferite || 0) * 100) };
    }
    const votiva = Math.round((unita(s, di).votiva || 0) * 100), conta = n => Math.round(n * (1 + (unita(s, di).ricarica || 0) / 100));
    if (k.conto) return { come: 'conto', ulti: u, serve: Math.ceil(k.minimo / perPunto(s.nodi)), massimo: contoAperto(s.nodi) ? 0 : energiaPropriaMassima(s.nodi, u), votiva };
    if (mira) {
      const forti = D.personaggi[di].skill.filter(x => D.skill[x].carica);
      return { come: 'mira', ulti: u, serve, massimo: k.massimo || 0, mira: conta(mira), forti, tanta: conta(mira + Math.max(0, ...forti.map(x => D.skill[x].carica))), votiva };
    }
    return { come: 'sua', ulti: u, serve, base: conta(P.base + (k.sola ? unita(s, di).energiaBase : 0)), skill: conta(P.skill), colpo: conta(P.colpo), votiva };
  }
  const ultiCondivise = Object.keys(D.ulti).filter(id => !D.ulti[id].di && !D.ulti[id].torna);   // quelle di John e Jane tra cui si sceglie: la prima c'è da subito
  const ultiPortata = s => D.ulti[s.ulti].torna ?? s.ulti;   // quella scelta prima della run, anche mentre al suo posto c'è quella che la segue
  // Tempra votiva: quanta energia in più guadagna adesso, in parte (0,5 vuol dire +50%). eroi: tutta la squadra, anche chi è a terra
  const ricarica = (eroi, eroe) => (eroe.votiva ? eroe.votiva * (1 - eroi.reduce((t, e) => t + Math.max(0, e.pv), 0) / eroi.reduce((t, e) => t + e.pvMax, 0)) : 0);
  function cambiaEnergiaPropria(s, ev, eroe, quanta, ferite = false, mirando = false) {   // ferite: viene dalla vita persa, l'unica che carica Il conto. mirando: dai nemici presi di mira, l'unico modo di caricare quella di Juan
    const id = ultiScelta(eroe);
    if (id && D.ulti[id].mira && quanta > 0 && !mirando) return;
    if (scordato(s, 'ulti') && quanta > 0) return;
    if (!id || eroe.pv <= 0 || (D.ulti[id].conto ? quanta > 0 && !ferite : ferite)) return;
    if (quanta > 0) quanta = Math.round(quanta * (1 + ricarica(s.eroi, eroe))) + dallaRicarica(eroe, quanta, eroe.ricarica);
    const energia = Math.max(0, Math.min(eroe.energiaMassima, eroe.energia + quanta));
    if (energia !== eroe.energia) cambia(ev, eroe, { energia }, 'energiaPropria');
  }

  // Qualcuno ha preso di mira i nemici: chi ha una ulti che si carica così ne guadagna. Una mossa conta una volta, anche se ne colpisce tanti. piu: le mosse di Juan caricano di più
  function presiDiMira(s, ev, piu = 0) {
    for (const e of s.eroi) { const { mira } = D.ulti[ultiScelta(e)] || {}; if (mira) cambiaEnergiaPropria(s, ev, e, mira + piu, false, true); }
  }

  // Quanto moltiplicano Il conto, dal minimo al massimo, le armi e Conto in rosso
  const contaConto = eroe => (eroe.inRosso ? D.forgia.inRosso.conta : 1);   // quante volte vale la vita persa
  const forzaConto = eroe => eroe.moltConto * (1 + eroe.inRosso);
  // Il conto: i danni che farebbe a ogni nemico adesso
  const contoDi = (eroe, nodi) => Math.round(Math.min(contoAperto(nodi) ? Infinity : D.ulti.ilConto.tetto, eroe.energia * perPunto(nodi)) * forzaConto(eroe));
  const dannoConto = s => contoDi(unita(s, D.ulti.ilConto.di), s.nodi);
  const minimoConto = s => Math.round(D.ulti.ilConto.minimo * forzaConto(unita(s, D.ulti.ilConto.di)));

  function combo(s, ev) {
    if (!inDue(s)) return;
    const extra = s.intesa >= intesaMassima(s) ? nodo(s, 'intesaEnergia', 'energia', 0) : 0;
    s.intesa = Math.min(intesaMassima(s), s.intesa + 1);
    ev.push({ tipo: 'combo', intesa: s.intesa });
    cambiaEnergia(s, ev, G.energiaCombo + extra);
    applaudi(s, F.combo * (vivi(s.nemici).some(n => n.sfida && protagonista(unita(s, n.mira))) ? 2 : 1));   // vale doppio per chi è sfidato
    if (ha(s, 'comboCura')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'comboCura').cura);
  }
  // --- Favore del pubblico ---
  // Le cose che piacciono o no si sommano durante l'azione; il pubblico reagisce alla fine, una volta sola
  const regolaDel = n => (!alPostoDi(n) && D.nemici[n.tipo]?.regola) || {}, segue = (n, id) => regolaDel(n).id === id;
  const F = G.favore, conPubblico = s => (s.stampede ? regioniDi(s) : [s.regione]).some(id => D.regioni[id].pubblico);
  const limitaFavore = f => Math.max(-F.massimo, Math.min(F.massimo, f));
  const tifo = s => (1 + F.danno * Math.max(0, s.favore)) * (1 + buffMeta(s, 'solleone', 'bonus', 0));                 // sul danno di tutto il party
  const applaudi = (s, quanto) => { if (conPubblico(s)) s.reazione += quanto; };
  // Rifare la mossa del turno precedente annoia, ma il pubblico lo dice una volta per round. Davanti a chi ne fa la sua regola, ogni volta
  const annoia = (s, idSkill) => conPubblico(s) && unita(s, s.attore)?.ultima === idSkill && (vivi(s.nemici).some(n => segue(n, 'pubblico')) || s.noia !== round(s));
  function reagisce(s, ev) {
    const prima = s.favore;
    s.favore = limitaFavore(prima + s.reazione);
    s.reazione = 0;
    if (s.favore === prima) return;
    ev.push({ tipo: 'favore', favore: s.favore, su: s.favore > prima });
    if (s.favore < prima) return;
    if (ha(s, 'fioriInCampo') && vivi(s.eroi).length) curaConGrazia(s, ev, piuFeriti(s)[0], valore(s, 'fioriInCampo').cura);
    if (s.favore < F.massimo) return;
    s.favore = F.ovazione.resta;
    ev.push({ tipo: 'ovazione', favore: s.favore, punti: F.ovazione.punti, energia: F.ovazione.energia });
    for (const n of vivi(s.nemici)) if (segue(n, 'pubblico')) premia(s, ev, n);   // l'Ovazione è per voi, non per lei
    cambiaPunti(s, ev, F.ovazione.punti);
    cambiaEnergia(s, ev, F.ovazione.energia);
    if (ha(s, 'bis')) s.basePotenziata = s.bis = true;
  }

  const moltVetro = s => (ha(s, 'vetro') ? valore(s, 'vetro').inflitti : 1);
  const moltDanno = s => (1 + s.intesa * G.intesaDanno) * moltVetro(s);   // solo per John e Jane

  // --- Run e piani -----------------------------------------------------
  // p: i progressi. daGuardiano: riparte dalla regione, dal piano e dai buff salvati, se ci sono
  // --- Due squadre: una gioca, l'altra aspetta --------------------------
  // schiera: null con una squadra sola. meta: 0 o 1, la metà del piano a cui si è; contro un boss che si affronta una barra alla volta arriva a 3, e le squadre si alternano. gruppi: i nemici di ognuna. prima: chi va nella prima, 'storia' o 'gilda'.
  // debiti: solo dove c'è la moneta, quanti ne ha da pagare ognuna. pagati: quelli che pesano sullo scontro in corso. lancio: in quale round è stato espresso l'ultimo desiderio, 0 nessuno. espressi: quanti in questo scontro
  // altra: quello che è della squadra che aspetta. Tutto il resto delle regole vede solo quella che sta giocando
  const SUOI = ['eroi', 'buff', 'potenziati', 'energia', 'avanzo', 'nodi', 'tratti', 'livelliSkill', 'gilda', 'risonanza', 'ultimaReazione', 'adatta'];
  const tutti = s => [...s.eroi, ...(s.schiera || s.stampede)?.altra.eroi ?? []];
  const altraSquadra = squadra => (squadra === 'storia' ? 'gilda' : 'storia');
  const tocca = s => (s.gilda ? 'gilda' : 'storia');
  function chiama(s, squadra) {
    if (tocca(s) === squadra) return;
    const { altra } = s.schiera, aspetta = {};
    for (const k of SUOI) {
      if (k in s) aspetta[k] = s[k];
      if (k in altra) s[k] = altra[k]; else delete s[k];
    }
    s.schiera.altra = aspetta;
  }
  const chiVa = (s, meta) => (meta % 2 ? altraSquadra(s.schiera.prima) : s.schiera.prima);
  // Le due metà del prossimo scontro: { stagione, squadra, fatta, nemici: [{ tipo, pv, attacco, velocita, difesa, resiste, scudo }] }
  // Se tra le sue mosse ce n'è una che attraversa la fila, rallenta o brucia. barra: solo quelle di quella barra di vita
  const faDi = (tipo, barra, cosa) => { const { schema, atti } = D.nemici[tipo]; return (barra ? atti[barra - 1] : atti ? atti.flat() : schema).some(a => D.azioniNemici[a][cosa]); };
  const mete = s => s.schiera.gruppi.map((g, meta) => {
    const squadra = chiVa(s, meta), visto = { ...s, gruppo: g, gilda: squadra === 'gilda', adatta: (squadra === tocca(s) ? s : s.schiera.altra).adatta }, quale = gruppo(visto), guscio = guscioDi({ ...s, gruppo: g }, meta), corpo = guscio ? G.guscio.vita : 1, debiti = s.schiera.debiti && meta >= s.schiera.meta && meta < s.schiera.meta + 2 ? s.schiera.debiti[squadra] : 0, pesa = conDebiti(s, debiti, squadra, pattiDi(s, meta));
    return { regola: regolaDi({ ...s, gruppo: g }, meta), guscio, stagione: D.regioni[s.regione].stagioni[meta % 2], squadra, fatta: meta < s.schiera.meta, debiti, nemici: quale.nemici.map(tipo => {
      return schedaNemico(tipo, quale, gruppo(visto, tipo), corpo, pesa);
    }) };
  });
  // Quello che di un nemico si vede prima di affrontarlo. quale: il gruppo, suo: la sua misura
  function schedaNemico(tipo, quale, suo, corpo = 1, pesa = 1) {
    const d = D.nemici[tipo], n = { tipo, faseDue: !!quale.faseDue, barra: quale.barra || 1 }, { vita, danno } = suo;
    return { ...n, pv: Math.round(vitaDi(n) * vita * corpo), scudo: Math.round(cupolaDi(n, suo) * vita * corpo), attacco: Math.round(d.attacco * danno * pesa), velocita: n.faseDue ? d.fase2.velocita : d.velocita, difesa: difesaDi(n), barre: quale.barra ? 1 : d.barre || 1, prende: (quale.barra ? d.atti[quale.barra - 1] : d.schema).some(x => D.azioniNemici[x].tipo === 'prende'), perfora: faDi(tipo, quale.barra, 'perfora'), lento: faDi(tipo, quale.barra, 'lento'), scotta: faDi(tipo, quale.barra, 'scotta'), resiste: { ...resistenze(n) } };
  }
  // In quale stagione si combatte, dove i piani hanno due metà. Con una squadra sola lo dice il gruppo che si affronta
  function metaDi(s) {
    const { mete: due, gruppi } = pianoAttuale(s);
    return s.schiera ? s.schiera.meta % 2 : due ? +(due.length === 2 && s.gruppo % gruppi.length >= due[0].length) : 0;
  }
  // La regola di quella metà: 'immuni' o 'link', dove la regione ne ha. I piani di guardiano e boss non ne hanno, il link ce l'hanno loro
  function regolaDi(s, meta) {
    if (s.scuola) return lezioneDi(s).regola || null;
    const { regoleMete } = D.regioni[s.regione];
    return regoleMete && pianoNormale(s) ? regoleMete[meta % 2] : null;
  }
  // Una run nella torre in una regione mai finita. Sotterranei, cimitero, sfida del passante e scontro di prova non contano
  const primoGiro = s => !s.ondata && !s.tomba && !s.sfida && !s.saggio && !s.scuola && !(s.completate[s.regione] > 0);
  const pianoNormale = s => !s.sfida && !s.tomba && !gruppo(s).nemici.some(t => D.nemici[t].capo);
  const guscioDi = (s, meta) => (s.scuola ? !!lezioneDi(s).guscio : !!D.regioni[s.regione].gusciMete?.includes(meta % 2) && !s.ondata && pianoNormale(s));   // in quella metà i nemici ignorano quasi tutto, tranne le reazioni
  function stagioneDi(s) {
    const { stagioni } = D.regioni[s.regione];
    if (!stagioni || s.sfida) return null;
    if (s.nemici.some(n => n.faseDue)) return stagioni[1];            // l'ombra della Giardiniera cambia stagione da sola
    return stagioni[metaDi(s)];
  }
  function scambiaMete(s) {
    if (s.fase !== 'schieramento' || s.schiera.meta) return false;
    s.schiera.prima = altraSquadra(s.schiera.prima);
    return true;
  }
  function entraMeta(s) {
    if (s.fase !== 'schieramento') return false;
    const { meta, gruppi } = s.schiera;
    chiama(s, chiVa(s, meta));
    preparaScontro(s);
    s.gruppo = gruppi[meta];
    if (s.schiera.debiti) {                   // adesso si paga quello che ha chiesto l'altra squadra
      Object.assign(s.schiera, { pagati: s.schiera.debiti[tocca(s)], lancio: 0, espressi: 0 });
      s.schiera.debiti[tocca(s)] = 0;
    }
    apreScontro(s);
    return true;
  }
  // --- La moneta nel pozzo ----------------------------------------------
  const monetaDi = s => (s.schiera?.debiti ? D.regioni[s.regione].moneta : null);
  const pagati = s => s.schiera?.pagati || 0;
  // Chi in quella metà ha i debiti come regola: la Custode e i suoi guardiani, ognuno solo al suo piano. Un guardiano richiamato da lei non riscuote niente
  const riscuoteLi = (s, meta = s.schiera.meta) => pianoAttuale(s).mete?.[meta]?.[0].nemici.find(t => D.nemici[t].regola?.id === 'debiti');
  // Contro di loro i conti sono i loro
  const pattiDi = (s, meta) => { const m = monetaDi(s), chi = m && riscuoteLi(s, meta); return chi ? { ...m, ...D.nemici[chi].regola, chi } : m; };
  // I conti di dove si pagherà un desiderio espresso adesso: qui, nella metà dopo o al prossimo piano in cui si combatte
  function pattiPoi(s) {
    if (!chiPaga(s)) return pattiDi(s);
    if (s.schiera.meta < s.schiera.gruppi.length - 1) return pattiDi(s, s.schiera.meta + 1);
    const dopo = pianiDi(s.regione).findIndex((x, i) => i >= s.piano && !x.riposo);
    return pattiDi({ ...s, piano: dopo + 1 }, +(chiVa(s, 0) !== chiPaga(s)));
  }
  const riscuoteQui = (s, n) => !!monetaDi(s) && riscuoteLi(s) === n.tipo;
  const senzaCadere = (e, parte) => Math.min(Math.round(e.pvMax * parte), e.pv + e.scudo - 1);   // quello che una regola toglie a tutti non fa mai cadere nessuno
  function riscuote(s, ev) {
    const parte = pagati(s) * (pattiDi(s)?.interessi || 0);
    if (parte) for (const e of vivi(s.eroi)) infliggi(s, e, senzaCadere(e, parte), ev, { schegge: true, conto: true });
  }
  // Di quanto fanno più male i nemici a una squadra con quei debiti
  function conDebiti(s, debiti, squadra = tocca(s), patti = pattiDi(s)) {
    if (!debiti) return 1 - (patti?.calma || 0);
    const { buff, nodi, potenziati } = squadra === tocca(s) ? s : s.schiera.altra, k = D.buff.pozzoBasso;
    const togli = nodi.reduce((x, id) => x + (D.nodi[id].peso || 0), 0), molt = buff.includes('pozzoBasso') ? (potenziati.includes('pozzoBasso') ? k.potenziato.peso : k.peso) : 1;
    return 1 + debiti * (patti.danno - togli) * molt;
  }
  // Chi paga un desiderio espresso adesso: l'altra squadra, o null se non le restano scontri e il debito cade subito su chi c'è
  const chiPaga = s => (s.schiera.meta < s.schiera.gruppi.length - 1 || s.piano < pianiDi(s.regione).length ? altraSquadra(tocca(s)) : null);
  const debitiDi = (s, chi) => (chi ? s.schiera.debiti[chi] : pagati(s));
  const resa = (s, quale) => { const v = monetaDi(s).desideri[quale] * (ha(s, 'monetaLucida') ? valore(s, 'monetaLucida').molt : 1); return quale === 'cura' ? v : Math.round(v); };
  // Perché quel desiderio non si può esprimere: 'zona' qui non c'è il pozzo, 'adesso' non è il momento, 'gia' uno a round, 'debito' non se ne possono fare altri, 'inutile' non cambierebbe niente
  function bloccoDesiderio(s, quale) {
    const m = monetaDi(s);
    if (!m || !Object.hasOwn(m.desideri, quale)) return 'zona';
    if (!['avanza', 'azione'].includes(s.fase)) return 'adesso';
    if (s.schiera.lancio === round(s)) return 'gia';
    if (debitiDi(s, chiPaga(s)) >= m.massimo) return 'debito';
    if (quale === 'punti' ? s.punti >= puntiMassimi(s) : quale === 'cura' ? vivi(s.eroi).every(e => e.pv >= e.pvMax && !e.lento && !e.scotta) : (!!solitario(s) || s.energia >= energiaMassima(s)) && vivi(s.eroi).every(e => !ultiScelta(e) || e.energia >= e.energiaMassima)) return 'inutile';
    return null;
  }
  function desidera(s, quale) {
    if (bloccoDesiderio(s, quale)) return null;
    const { schiera } = s, libero = ha(s, 'desiderioLibero') && schiera.espressi < valore(s, 'desiderioLibero').gratis, gratis = libero || (ha(s, 'testaOCroce') && casuale(s) < valore(s, 'testaOCroce').probabilita);
    const paga = chiPaga(s), ev = [{ tipo: 'desiderio', quale, paga, gratis, squadra: tocca(s) }], quanto = resa(s, quale);
    schiera.lancio = round(s);
    schiera.espressi++;
    if (quale === 'punti') cambiaPunti(s, ev, quanto);
    else if (quale === 'cura') for (const e of vivi(s.eroi)) cura(ev, e, Math.round(e.pvMax * quanto));
    else {
      if (!solitario(s)) cambiaEnergia(s, ev, quanto);
      for (const e of vivi(s.eroi)) cambiaEnergiaPropria(s, ev, e, quanto);
    }
    for (const e of vivi(s.eroi)) {
      const piu = s.nodi.reduce((x, id) => x + (D.nodi[id].ramo === e.id && D.nodi[id].energiaLancio || 0), 0);
      if (piu) cambiaEnergiaPropria(s, ev, e, piu);
    }
    if (gratis) return ev;
    if (paga) schiera.debiti[paga]++;
    else {                                    // non c'è più nessuno a cui lasciare il conto
      const prima = conDebiti(s, schiera.pagati), dopo = conDebiti(s, ++schiera.pagati);
      for (const n of vivi(s.nemici)) cambia(ev, n, { attacco: n.attacco * dopo / prima }, 'debito');
      spintaDebiti(s);
    }
    return ev;
  }
  // Danni in più che una squadra fa per i debiti che sta pagando, insieme al nodo della sua metà
  function spintaDebiti(s) {
    const q = pagati(s), cuore = q && ha(s, 'buonCuore') ? valore(s, 'buonCuore').bonus : 0;
    for (const e of s.eroi) e.stagione = nodiMeta(s, e.id, 'danno') + q * (cuore + s.nodi.reduce((x, id) => x + (D.nodi[id].ramo === e.id && D.nodi[id].perDebito || 0), 0));
  }
  const pesoSu = (s, b) => 1 - pagati(s) * s.nodi.reduce((x, id) => x + (D.nodi[id].ramo === b.id && D.nodi[id].parteDebito || 0), 0);   // quanto dei colpi arriva a chi ha il nodo dei debiti
  // Auto chiede solo cure, quando la squadra è messa male e l'altra non ha già troppo da pagare
  function desiderioAutomatico(s) {
    const m = pattiDi(s);
    if (!m || bloccoDesiderio(s, 'cura') || debitiDi(s, chiPaga(s)) > m.massimo / 2) return null;
    return s.eroi.reduce((x, e) => x + Math.max(0, e.pv), 0) / s.eroi.reduce((x, e) => x + e.pvMax, 0) < m.auto ? 'cura' : null;
  }

  // --- Casa: conta solo come si gioca ------------------------------------
  // I progressi come sarebbero con tutto comprato fino alla regione prima: livelli, gear, forgia, skill tree e tratti. Resta di ognuno che cosa indossa, i compagni, la ulti e gli effetti dei critici.
  // "corredo" sono i pezzi scelti apposta per qui, anche tra quelli mai comprati
  const primaDiCasa = regione => idRegioni.slice(0, idRegioni.indexOf(regione));
  const prestati = regione => { const prima = primaDiCasa(regione); return Object.keys(DATI.gear).filter(id => !D.gear[id].unico || prima.includes(D.gear[id].unico)); };
  function allaPari(p, regione) {
    const q = copia(p), prima = primaDiCasa(regione), livello = Math.max(...prima.map(id => D.regioni[id].livelloMassimo || 1)), aperto = x => !x || prima.includes(x);
    for (const id of Object.keys(DATI.gear)) q.gear[id] = prestati(regione).includes(id) ? D.gear[id].livelli.filter(l => aperto(l.dopo)).length : 0;
    for (const id of prima) q.completate[id] = Math.max(1, q.completate[id]);
    for (const e of idStoria) {
      Object.assign(q.livelli, { [e]: livello });
      Object.assign(q.esperienza, { [e]: 0 });
      q.tempra[e] = D.forgia.livelli.length;
      for (const k of D.personaggi[e].skill) q.livelliSkill[k] = massimoSkill(livello);
      for (const [slot, id] of Object.entries(corredoDi(p, regione, e))) q.equip[e][slot] = id;
    }
    return Object.assign(q, { sovratempra: [...idStoria], votiva: true, inRosso: false, substat: null, nodi: Object.keys(DATI.nodi).filter(id => aperto(D.nodi[id].regione)), ultiComprate: [...ultiInVendita], tratti: Object.keys(D.tratti) });
  }
  const corredoDi = (p, regione, eroe) => ({ ...p.equip[eroe], ...Object.fromEntries(Object.entries(p.corredo?.[eroe] || {}).filter(([, id]) => prestati(regione).includes(id))) });
  const perCorredo = (regione, eroe, slot) => prestati(regione).filter(id => D.gear[id].per === eroe && D.gear[id].slot === slot);
  function scegliCorredo(p, regione, id) {
    if (!prestati(regione).includes(id)) return false;
    const { per, slot } = D.gear[id];
    p.corredo[per] = { ...p.corredo[per], [slot]: id };
    return true;
  }
  function creaEroe(s, p, q, id, riparte, ids = []) {   // p: chi gioca, q: con che forza. ids: la squadra
    const basi = statisticheBase(q, id), livello = livelloEroe(q, id), { vita, ...resto } = alLivello(basi, livello), di = portataDi(q, id, ids), ulti = (riparte && (!protagonista({ id }) || di) && p.ripartenza.proprie[id]) || di;
    return { id, tipo: id, lato: 'eroi', ulti, livello, esperienza: q.esperienza[id], effetto: effettoDi(q, id), perUlti: pezziUlti(q, id), energia: 0, avanzo: 0, energiaMassima: energiaPropriaMassima(q.nodi, ulti), pv: vita, pvMax: vita, basi, rialzato: 0, ...senzaSegni, ...pulito(s), ...resto };   // rialzato: Alba lo ha già rimesso in piedi in questo scontro, e resta anche se ricade
  }

  // --- Il Bivio: un lato a round ---
  // s.bivio: { lato, peso, forza, fino }. lato: 0 sinistra, 1 destra, null finché si sceglie. peso: quante volte è cresciuto ogni lato. forza: quanto era cresciuto quello scelto. fino: fin quando vale
  const massimoPeso = () => G.bivio.massimo;
  const cresce = s => (ha(s, 'sassolini') ? valore(s, 'sassolini').cresce : G.bivio.cresce);
  const piuLato = (s, peso = s.bivio.forza) => 1 + cresce(s) * peso;
  const scordato = (s, cosa) => s.dimenticati.find(x => x.cosa === cosa);
  const giroDi = n => { const { lati } = D.nemici[n.tipo]; return Array.isArray(lati[0][0]) ? lati[n.barra - 1] : lati; };
  const comanda = n => D.nemici[n.tipo].comanda === n.barra && n.storia.length > 0;
  // Le due mosse di un nemico in un round della sua barra. imposto: il lato, quando non sceglie la squadra. coperto: il lato che non si vede
  function mosseDi(s, n, giro = n.giro) {
    const d = D.nemici[n.tipo], tra = giroDi(n), uguali = id => ({ lati: [id, id], imposto: null, coperto: null });
    if (d.ricorda && n.barra >= d.ricorda && giro === 2 && scordato(s, 'ulti')) return { ...uguali('ultiRubata'), ricordo: true };
    if (d.ricorda === n.barra && giro === 3 && scordato(s, 'riposo')) return { ...uguali('siRiposa'), ricordo: true };
    if (comanda(n)) {
      const { giro: prima, lato } = n.storia[(giro - 1) % n.storia.length], primi = d.lati[0];
      return { lati: [...primi[(prima - 1) % primi.length]], imposto: lato, coperto: null };
    }
    const lati = [...tra[(giro - 1) % tra.length]];
    const { pretende = Infinity } = regolaDel(n);
    if (Math.max(...s.bivio.peso) >= pretende) return { lati, imposto: s.bivio.peso.findIndex(x => x >= pretende), coperto: null };   // lasciato indietro troppe volte, quel lato non aspetta più
    if (d.memoria !== n.barra || n.scartate.length < 2) return { lati, imposto: null, coperto: null };
    const coperto = giro % 2;
    lati[coperto] = n.scartate.at(-2);
    return { lati, imposto: null, coperto };
  }
  // Comincia un round: ogni nemico mostra le sue due mosse, e ci si ferma finché la squadra non ne sceglie un lato
  function apreBivio(s, ev, quando) {   // quando: il momento del prossimo turno
    const B = s.bivio;
    while (B.fino < quando - EPS) B.fino += G.durataRound;
    let imposto = null;
    for (const n of vivi(s.nemici)) if (D.nemici[n.tipo].lati) {
      const m = mosseDi(s, n, n.giro + 1);
      cambia(ev, n, { giro: n.giro + 1, lati: m.lati, coperto: m.coperto });
      if (m.imposto !== null) imposto = m.imposto;
    }
    // La prima volta che un lato viene preteso, in ogni scontro, non fa cadere nessuno
    const preteso = imposto !== null && vivi(s.nemici).some(n => segue(n, 'lati') && !comanda(n));
    B.pretese = (B.pretese || 0) + preteso;
    B.grazia = preteso && B.pretese === 1;
    B.lato = null;
    ev.push({ tipo: 'bivio', round: Math.round(B.fino / G.durataRound), imposto });
    if (imposto !== null) return prendeLato(s, ev, imposto, true);
    s.fase = 'lato';
  }
  function prendeLato(s, ev, lato, imposto = false) {
    const B = s.bivio, altro = 1 - lato;
    Object.assign(B, { lato, forza: B.peso[lato], peso: lato ? [Math.min(massimoPeso(), B.peso[0] + 1), 0] : [0, Math.min(massimoPeso(), B.peso[1] + 1)] });
    for (const n of vivi(s.nemici)) if (n.lati) {
      const d = D.nemici[n.tipo];
      if (d.memoria) n.scartate = [...n.scartate, n.lati[altro]];
      if (d.comanda && n.barra === 1) n.storia = [...n.storia, { giro: n.giro, lato: altro, peso: B.peso[altro] }];
    }
    // Quando comanda lei, i lati tornano forti com'erano: cresciuti solo se erano rimasti indietro fino a farli pretendere
    const capo = vivi(s.nemici).find(n => segue(n, 'lati') && comanda(n));
    if (capo) { const { peso } = capo.storia[(capo.giro - 1) % capo.storia.length]; Object.assign(B, { forza: peso >= regolaDel(capo).pretende ? peso : 0, peso: [0, 0] }); }
    ev.push({ tipo: 'lato', lato, forza: B.forza, peso: [...B.peso], imposto });
    // Un lato per volta: ogni volta che si prende quello appena lasciato indietro, chi ha questa regola perde un po' più di quella barra, fino a "massimo" volte di fila, senza mai finirla così
    for (const n of vivi(s.nemici)) if (segue(n, 'lati')) {
      if (!comanda(n)) B.serie = !imposto && B.forza ? Math.min(regolaDel(n).massimo, (B.serie || 0) + 1) : 0;
      if (!imposto && B.serie > 1) premia(s, ev, n, { volte: B.serie - 1, lascia: 1 });
    }
    if (!imposto && B.forza && ha(s, 'chiavePesante')) {
      if (!solitario(s)) cambiaEnergia(s, ev, valore(s, 'chiavePesante').energia * B.forza);
      for (const e of vivi(s.eroi)) cambiaEnergiaPropria(s, ev, e, valore(s, 'chiavePesante').energia * B.forza);
    }
  }
  function scegliLato(s, lato) {
    if (s.fase !== 'lato' || ![0, 1].includes(lato)) return null;
    const ev = [];
    s.fase = 'avanza';
    prendeLato(s, ev, lato);
    return ev;
  }
  // Come sarebbe il round con quel lato: per vedere i colpi prima di scegliere
  const conLato = (s, lato) => ({ ...s, bivio: { ...s.bivio, lato, forza: s.bivio.peso[lato] } });
  const previsioniLato = (s, lato) => previsioni(conLato(s, lato));
  // Il turno di quel nemico arriva quando si sarà già scelto di nuovo
  const oltreBivio = (s, n) => !!s.bivio && !!n.lati && s.tempo + n.attesa > s.bivio.fino + EPS;

  // --- Quello che si dimentica ---
  // Le cose che si possono ancora lasciare lì: { compagno: [id], ulti, buff: quanti, riposo }
  const COSE = ['compagno', 'ulti', 'buff', 'riposo'];
  const daDimenticare = s => COSE.filter(cosa => !scordato(s, cosa) && (cosa !== 'compagno' || s.eroi.some(e => !protagonista(e))));
  const deveDimenticare = s => s.dimenticati.length < (D.regioni[s.regione].dimentica || []).filter(piano => piano <= s.piano).length;
  function dopoPiano(s) {
    if (deveDimenticare(s)) { s.fase = 'dimentica'; return; }
    if (conBravura(s.regione) && pianoAttuale(s)?.raro) salvaRipartenza(s);
    prossimoPiano(s);
  }
  function dimentica(s, cosa, chi = null) {
    if (s.fase !== 'dimentica' || !daDimenticare(s).includes(cosa)) return false;
    const x = { cosa };
    if (cosa === 'compagno') {
      const eroe = s.eroi.find(e => e.id === chi && !protagonista(e));
      if (!eroe) return false;
      Object.assign(x, { chi, eroe: { ...eroe, ...pulito(s), energia: 0 } });
      s.eroi = s.eroi.filter(e => e !== eroe);
      for (const n of s.nemici) if (n.mira === chi) n.mira = s.eroi[0].id;   // chi è già caduto mirava a chi non c'è più: il salvataggio non si leggerebbe
    }
    if (cosa === 'buff') { x.buff = [...s.buff]; s.buff = []; s.potenziati = []; }
    if (cosa === 'ulti') { s.energia = 0; for (const e of s.eroi) e.energia = 0; }
    s.dimenticati.push(x);
    dopoPiano(s);
    return true;
  }
  const ordine = e => (protagonista(e) ? 0 : 1 + RUOLI.indexOf(D.personaggi[e.id].ruolo));   // come stanno in s.eroi
  // Al boss torna tutto insieme: il compagno dalla sua parte, i buff addosso a lui. Le ulti e il riposo sono tra le sue mosse
  function tornaRicordi(s, ev, n) {
    ev.push({ tipo: 'ricordi', id: n.id, cose: s.dimenticati.map(x => x.cosa), chi: scordato(s, 'compagno')?.chi ?? null });
    const buff = scordato(s, 'buff'), via = scordato(s, 'compagno');
    if (buff) cambia(ev, n, { ricordi: buff.buff.length });
    if (!via) return;
    const e = { ...copia(via.eroe), attesa: 0 };
    s.eroi.push(e);
    s.eroi.sort((a, b) => ordine(a) - ordine(b));
    ev.push({ tipo: 'ritrovato', id: e.id, unita: { ...e } });
    prende(s, ev, n, e, G.ricordi);
  }

  // --- Chi si riporta a casa ---
  const vittorieCasa = p => Object.keys(D.regioni).reduce((t, id) => t + (D.regioni[id].riportabili ? p.completate[id] : 0), 0);
  const riportabili = Object.values(D.regioni).flatMap(r => r.riportabili || []);
  const daRiportare = p => (vittorieCasa(p) > p.tornati.length ? riportabili.filter(id => !p.tornati.includes(id)) : []);
  function riporta(p, id) {
    if (!daRiportare(p).includes(id)) return false;
    p.tornati.push(id);
    return true;
  }

  function nuovaRun(seme, p = nuoviProgressi(), daGuardiano = false, regione = idRegioni[0], ondata = 0, tomba = null, gilda = null) {   // ondata: 0 nella torre. tomba: di chi è l'ombra da affrontare, o PROVA, o STAMPEDE. gilda: chi c'è nella seconda squadra, se è lei a giocare. Nella Stampede è una squadra mista, e ha i nodi di chi c'è
    const mista = tomba === STAMPEDE, insieme = !gilda ? ['coppia', 'ultiCoppia', 'ultiStoria'] : [...(mista ? ['ultiStoria', 'ultiGilda'] : ['ultiGilda']), ...(mista && idProtagonisti.every(id => gilda.includes(id)) ? ['coppia', 'ultiCoppia'] : [])], rami = [...(gilda || idStoria), ...insieme];
    const pari = conBravura(regione) && !ondata && !tomba && !gilda, q = pari ? allaPari(p, regione) : p;
    const s = { seme: seme | 0, regione, ondata, tomba, misura: null, adatta: null, piano: 0, gruppo: 0, buff: [], potenziati: [], offerta: [], strade: [], premio: null, ripartenza: null, roundPrecedenti: 0, contatore: 0, volte: 1,   // volte: quante volte insieme si affronta quest'ombra
                nemici: [], punti: 0, energia: 0, avanzo: 0, intesa: 0, basePotenziata: false, tempo: 0, attore: null, fase: 'avanza', parata: null, contro: null,
                favore: 0, reazione: 0, noia: 0, bis: false, trono: null, allineati: false, prove: p.prove, quest: p.quest, ulti: p.ulti, guida: p.guida, leggi: null, clausole: ondata || tomba || gilda ? [] : clausoleRun(p, daGuardiano && p.ripartenza ? p.ripartenza.regione : regione),
                nodi: q.nodi.filter(id => rami.includes(D.nodi[id].ramo)), tratti: q.tratti.filter(id => !gilda || gilda.includes(D.tratti[id].per)), livelliSkill: Object.fromEntries((gilda || idStoria).flatMap(id => D.personaggi[id].skill.map(k => [k, livelloSkill(q, id, k)]))), scalati: { ...p.scalati }, trovati: null, saliti: [], vinti: { ...p.vinti }, completate: { ...p.completate }, ombre: { ...p.ombre }, uniciPresi: uniciPresi(p), vena: false, ultiComprate: [...q.ultiComprate],
                bestiario: copia(p.bestiario),
                bivio: null, conti: null, dimenticati: [], porta: null, scontro: 0, stampede: null,
                guadagni: { oroNemici: 0, oroPiani: 0, oroUnici: 0, oroOndate: 0, essenzaCapi: 0, essenzaBuff: 0, essenzaOmbre: 0, lacrime: 0, medaglie: 0, pergamene: 0, rune: 0, esperienza: 0, pezzo: null }, incassato: { esperienza: 0, rune: 0, oro: 0, essenza: 0, lacrime: 0, medaglie: 0, pergamene: 0 } };
    if (gilda?.some(dellaGilda)) Object.assign(s, { gilda: true, risonanza: 0, ultimaReazione: '', ripartenza: p.ripartenza && copia(p.ripartenza) });   // la ripartenza è di John e Jane: torna com'era
    const riparte = daGuardiano && p.ripartenza;
    s.schiera = null;
    s.eroi = (gilda || (riparte ? [...idProtagonisti, ...compagniRipartenza(p)] : squadra(p))).map((id, _, ids) => creaEroe(s, p, q, id, riparte, ids));
    if (pari) s.conti = {};
    if (mista) {
      s.misura = Object.fromEntries(capiStampede.map(tipo => [tipo, misuraOmbra(s, tipo, p, D.stampede)]));
      return s;                               // gli scontri li mette iniziaStampede
    }
    if (tomba) s.misura = tomba === PROVA ? misuraProva(s, p) : tomba === BECCHINO ? misuraOmbra(s, tomba, p, { ...D.cimitero, ombre: { [BECCHINO]: D.cimitero.becchino } }) : misuraOmbra(s, tomba, p);
    if (!tomba && !ondata && siAdatta(p, regione)) s.adatta = misuraZona(s, p);
    if (conMete(regione) && !ondata && !tomba && !gilda) {   // la seconda squadra aspetta il suo turno
      const altra = nuovaRun(s.seme ^ 0x5bd1e995, { ...p, proprie: { ...p.proprie, ...(riparte && p.ripartenza.proprie) }, ripartenza: null }, false, regione, 0, null, p.gilda);
      s.schiera = { meta: 0, gruppi: [0, 0], prima: 'storia', altra: Object.fromEntries(SUOI.filter(k => k in altra).map(k => [k, altra[k]])), ...(D.regioni[regione].moneta && { debiti: { storia: 0, gilda: 0 }, pagati: 0, lancio: 0, espressi: 0 }) };
    }
    if (!riparte && pianiDi(regione)[0].porte) {   // si comincia davanti alle prime due porte
      s.secondaVitaUsata = false;
      for (const e of s.eroi) e.attesa = intervallo(e);   // come dopo uno scontro
      prossimoPiano(s);
      return s;
    }
    if (!riparte) {
      iniziaPiano(s, tomba ? postoCapo(tomba).piano : 1);
      return s;
    }
    const { piano, offerta, energie, compagni: _, proprie: _proprie, buffGilda, ...salvati } = copia(p.ripartenza);
    if (s.schiera) s.schiera.altra.buff = buffGilda || [];
    for (const e of tutti(s)) e.energia = energie[e.id] ?? 0;
    Object.assign(s, salvati, { ripartenza: copia(p.ripartenza), daGuardiano: true });   // daGuardiano: per ripetere la run dallo stesso punto
    for (const x of s.dimenticati) if (x.chi) x.eroe = creaEroe(s, p, q, x.chi);
    if (offerta) {                            // il gioco era stato chiuso prima di scegliere il buff raro
      Object.assign(s, { piano: piano - 1, offerta, fase: 'buff' });
      for (const e of s.eroi) e.pvPrima = e.pv;
    } else {
      s.piano = piano - 1;
      prossimoPiano(s);
    }
    return s;
  }

  // Medaglie e pergamene di un piano della torre: solo la prima volta che lo si supera
  function materialiPiano(regione, piano) {
    const { materiali = { medaglie: 0, pergamene: 0 } } = D.regioni[regione], { guardiano, boss } = D.guadagni.materialiCapi, piani = pianiDi(regione);
    const volte = piano === piani.length ? boss : piani[piano - 1].raro ? guardiano : piani[piano - 1].gruppi ? 1 : 0;
    return { medaglie: materiali.medaglie * volte, pergamene: materiali.pergamene * volte };
  }
  function trovaMateriali(s) {
    s.trovati = null;
    if (s.piano <= s.scalati[s.regione]) return;
    s.scalati[s.regione] = s.piano;
    const m = materialiPiano(s.regione, s.piano);
    if (!m.medaglie && !m.pergamene) return;
    s.trovati = m;
    for (const k of MATERIALI) s.guadagni[k] += m[k];
  }

  // A fine piano, vinto o perso, chi ha abbastanza esperienza sale; chi è in piedi guadagna subito la vita in più. saliti: chi è salito in questo piano, e a che livello
  function sali(s, ev) {
    s.saliti = [];
    for (const e of tutti(s)) {
      const { livello, esperienza } = conEsperienza(e, s.regione), sale = livello > e.livello;
      Object.assign(e, { livello, esperienza });
      if (!sale) continue;
      const { vita, ...resto } = alLivello(e.basi, livello);
      Object.assign(e, resto, { pvMax: vita, pv: e.pv > 0 ? e.pv + vita - e.pvMax : 0 });
      s.saliti.push({ id: e.id, livello });
    }
    if (s.saliti.length) ev.push({ tipo: 'livello', saliti: copia(s.saliti) });
  }
  function perde(s, ev) {
    s.fase = 'sconfitta';
    delete s.carte;
    ev.push({ tipo: 'sconfitta' });
    if (!s.ondata && !s.tomba && !s.saggio && !s.scuola && !s.sfida && !s.vena) sali(s, ev);
  }

  // strada: quella scelta per arrivarci, se in quella regione ci sono
  function iniziaPiano(s, numero, strada = null) {
    s.piano = numero;
    s.premio = strada?.premio ?? null;
    s.porta = strada?.buff ?? null;
    s.offerta = [];
    if (s.schiera) chiama(s, 'storia');
    preparaScontro(s);
    if (pianoAttuale(s).riposo) {
      if (s.clausole.some(id => D.clausole.lista[id].senzaRiposo) || scordato(s, 'riposo')) return iniziaPiano(s, numero + 1);
      s.fase = 'riposo';
      return;
    }
    if (s.schiera) {                          // prima di entrare si vede chi c'è nelle due metà
      let da = 0;
      Object.assign(s.schiera, { meta: 0, gruppi: pianoAttuale(s).mete.map(g => { const quale = conAnimali(s, numero, da + Math.floor(casuale(s) * g.length)); da += g.length; return quale; }) });
      s.fase = 'schieramento';
      return;
    }
    s.gruppo = strada?.gruppo ?? conAnimali(s, numero, Math.floor(casuale(s) * pianoAttuale(s).gruppi.length));
    if (s.tomba && ![PROVA, BECCHINO].includes(s.tomba)) s.gruppo = pianoAttuale(s).gruppi.findIndex(g => g.nemici.includes(s.tomba));
    apreScontro(s);
  }
  /* --- Il conto dello scontro ---
     Chi ha fatto quanto, letto dagli eventi. Un attacco è una mossa, una ulti o una risposta, con tutto ciò che si porta dietro: ogni bersaglio, i rimbalzi, le esplosioni, le reazioni.
     Ognuno riparte da zero; i danni nel tempo sono un attacco a turno di chi li subisce, e vanno a chi li ha messi. Conta il danno fatto, anche quello fermato da uno scudo.
     A ogni danno preso da un nemico aggiunge "somma", il totale dell'attacco fin lì, e "da", di chi è il merito. In due, metà a testa. */
  const NEL_TEMPO = ['sangue', 'ferita', 'fuoco', 'braci', 'rogo', 'spore', 'germogli'];
  const chiDove = s => ({ dove: s.ondata || s.piano, nemici: Object.fromEntries(s.nemici.map(n => [n.id, n.chi || n.tipo])) });   // a che piano, o a che ondata, e chi c'è: finito lo scontro, lo stato può essere già a quello dopo
  const contoNuovo = s => ({ scontro: s.scontro || 0, eroi: {}, attacco: null, forte: null, messi: {}, roccia: [], colpito: null, ...chiDove(s) });
  /* Il primato è di tutta la run, e non riparte: il colpo più forte, con il piano o l'ondata (dove) e chi l'ha preso (su), quanto danno ha fatto ognuno e a che livello è salito chi è salito.
     Una run cominciata prima che ci fosse lo tiene da quando si riprende */
  const primatoNuovo = () => ({ forte: null, danni: {}, livelli: {} });
  function conta(s, eventi) {
    const P = s.primato ||= primatoNuovo(), c = s.conto ||= contoNuovo(s), diSquadra = id => Object.hasOwn(D.personaggi, id);   // non s.eroi: finita la seconda metà di un piano, lì c'è già l'altra squadra
    const voce = id => (c.eroi[id] ||= { danni: 0, cure: 0, subiti: 0 }), dividi = (chi, campo, quanto) => { for (const id of chi) voce(id)[campo] += quanto / chi.length; };
    const apre = (tipo, da, id = null) => { c.attacco = { tipo, da: da.filter(diSquadra), id, totale: 0, su: [] }; };
    if (c.scontro === (s.scontro || 0)) { const { dove, nemici } = chiDove(s); Object.assign(c, { dove, nemici: { ...c.nemici, ...nemici } }); }   // anche chi è appena arrivato
    for (const ev of eventi) {
      if (ev.tipo === 'livello') for (const { id, livello } of ev.saliti) P.livelli[id] = livello;
      if (ev.tipo === 'azione') apre('mossa', [ev.id], ev.skill);
      else if (ev.tipo === 'ulti') apre('mossa', D.ulti[ev.ulti].con ? [D.ulti[ev.ulti].di, D.ulti[ev.ulti].con] : ev.id ? [ev.id] : coppia(s).map(e => e.id), ev.ulti);
      else if (ev.tipo === 'risposta') apre('risposta', [ev.id], ev.risposta);
      else if (ev.tipo === 'esitoParata') apre('parata', [ev.id]);
      else if (ev.tipo === 'turno' || ev.tipo === 'azioneNemico') Object.assign(c, { attacco: null, roccia: [], colpito: null });
      else if (ev.tipo === 'premioRegola' && ['posa', 'leggi', 'lati'].includes(ev.regola)) c.attacco = null;   // questi li guadagnano tutti insieme, non chi ha colpito per ultimo
      const merito = c.attacco ? c.attacco.da : c.colpito ? [c.colpito] : [];
      if (ev.cambi) {
        for (const k of NEL_TEMPO) if (k === 'sangue' ? ev.cambi[k]?.length : ev.cambi[k] && merito.length) (c.messi[ev.id] ||= {})[k] = k === 'sangue' ? s.eroi.filter(e => D.personaggi[e.id].passiva === 'cordoglio').map(e => e.id) : merito;   // il sangue maledetto è merito di chi ha lanciato la maledizione
        if ('granito' in ev.cambi && diSquadra(ev.id) && !c.attacco) c.roccia.push(ev.id);
      }
      const quanto = (ev.valore || 0) + (ev.assorbito || 0);
      if (ev.tipo === 'cura' && diSquadra(ev.id)) dividi(c.attacco ? c.attacco.da : c.messi[ev.id]?.germogli || [], 'cure', quanto);
      if (ev.tipo !== 'danno') continue;
      if (diSquadra(ev.id)) {
        if (!ev.patto) voce(ev.id).subiti += quanto;
        if (!c.attacco || c.attacco.tipo === 'riflesso') c.colpito = ev.id;
        continue;
      }
      const nelTempo = ev.sangue ? ['sangue'] : ev.ferita ? ['ferita'] : ev.spore ? ['spore'] : ev.fuoco ? ['fuoco', 'braci'] : ev.reazione === 'rogo' ? ['rogo'] : null;
      let da = null;
      if (nelTempo && (!c.attacco || c.attacco.tipo === 'tempo')) {
        da = [...new Set(nelTempo.flatMap(k => c.messi[ev.id]?.[k] || []))];
        if (!c.attacco) apre('tempo', []);
        c.attacco.da = [...new Set([...c.attacco.da, ...da])];
      } else if (!c.attacco && ev.premio) apre('premio', vivi(s.eroi).map(e => e.id));
      else if (!c.attacco || (ev.riflesso && c.attacco.tipo !== 'riflesso')) apre('riflesso', c.roccia.length ? [...new Set(c.roccia)] : c.colpito ? [c.colpito] : []);
      const a = c.attacco;
      ev.da = da || a.da;
      dividi(ev.da, 'danni', quanto);
      for (const id of ev.da) P.danni[id] = (P.danni[id] || 0) + quanto / ev.da.length;
      ev.somma = a.totale += quanto;
      if (!(a.su ||= []).includes(ev.id)) a.su.push(ev.id);
      if (a.totale > (c.forte?.totale || 0)) c.forte = { totale: a.totale, tipo: a.tipo, da: a.da, id: a.id };
      if (a.totale > (P.forte?.totale || 0)) P.forte = { totale: a.totale, tipo: a.tipo, da: a.da, id: a.id, dove: c.dove ?? null, su: a.su.map(id => c.nemici?.[id]).filter(Boolean) };
    }
    // Se intanto è cominciato un altro scontro, quello appena finito resta da leggere
    if (c.scontro !== (s.scontro || 0)) Object.assign(s, { contoPrima: c, conto: contoNuovo(s) });
  }

  // Un conto che non torna si butta, la run no
  const numeri = o => Object.values(o).every(n => Number.isFinite(n) && n >= 0), deiNostri = id => Object.hasOwn(D.personaggi, id), inLista = l => Array.isArray(l) && l.every(id => deiNostri(id) || Object.hasOwn(D.nemici, id));
  const attaccoValido = a => a === null || (Array.isArray(a.da) && a.da.every(deiNostri) && Number.isFinite(a.totale) &&
    (a.tipo === 'mossa' ? Object.hasOwn(D.skill, a.id) || Object.hasOwn(D.ulti, a.id) : a.tipo === 'risposta' ? typeof a.id === 'string' : ['parata', 'riflesso', 'tempo', 'premio'].includes(a.tipo)));
  function contoValido({ conto: c, scontro }) {
    const attacco = a => attaccoValido(a) && (!a?.su || Array.isArray(a.su));
    try {
      return c.scontro === scontro && Object.entries(c.eroi).every(([id, voce]) => Object.hasOwn(D.personaggi, id) && ['danni', 'cure', 'subiti'].every(k => k in voce) && numeri(voce)) && attacco(c.attacco) && attacco(c.forte) &&
        Object.values(c.messi).every(m => Object.values(m).every(Array.isArray)) && Array.isArray(c.roccia) && inLista(Object.values(c.nemici ?? {}));
    } catch { return false; }
  }
  function primatoValido({ primato: P }) {
    try {
      return [P.danni, P.livelli].every(o => !!o && typeof o === 'object' && Object.keys(o).every(deiNostri) && numeri(o)) &&
        attaccoValido(P.forte) && (!P.forte || ((P.forte.dove === null || Number.isInteger(P.forte.dove)) && inLista(P.forte.su)));
    } catch { return false; }
  }
  // Ogni scontro comincia da capo: punti, Intesa, favore
  function preparaScontro(s) {
    s.nemici = [];
    s.tempo = 0;
    s.attore = s.parata = s.contro = null;
    delete s.carte;
    s.punti = G.puntiIniziali;
    s.basePotenziata = false;
    s.secondaVitaUsata = false;
    Object.assign(s, { favore: 0, reazione: 0, noia: 0, bis: false, trono: null, allineati: ha(s, 'allineamento') });   // allineati: la prossima ulti di John e Jane è quella più forte
    s.intesa = Math.min(intesaMassima(s), (ha(s, 'intesaIniziale') ? valore(s, 'intesaIniziale').livelli : 0) +
      s.eroi.reduce((t, e) => t + e.intesaIniziale, 0));
    if (coppia(s).length === 1) s.intesa = 0;
  }
  function apreScontro(s) {
    s.fase = 'avanza';
    s.scontro = (s.scontro || 0) + 1;
    if (conPubblico(s)) s.favore = limitaFavore((gruppo(s).favore || 0) + (ha(s, 'beniamini') ? valore(s, 'beniamini').livelli : 0));
    for (const e of s.eroi) {
      Object.assign(e, pulito(s), { attesa: intervallo(e), rialzato: 0, demoralizzato: conRivali(s) ? G.rivali.strati : 0 });
      const { passiva } = D.personaggi[e.id];
      if (usiPassiva(s, passiva)) e[passiva] = usiPassiva(s, passiva);
      if (e.id === D.buff.giaPronto.per && ha(s, 'giaPronto')) e.granito = valore(s, 'giaPronto').colpi;
      if (e.id === 'pietra') e.granito = Math.max(e.granito, nodo(s, 'granitoSubito', 'colpi', 0)) + tratto(s, 'primoPasso', 'granito', 0);
      if (e.id === 'pietra' && haTratto(s, 'primoPasso')) e.provoca = 1;
      if (healer(s) && haNodo(s, 'scudoIniziale')) e.scudo = Math.round(massimoScudo(s) * D.nodi.scudoIniziale.parte);
    }
    if (s.schiera) entraStagione(s);
    for (const tipo of gruppo(s).nemici) creaNemico(s, tipo);
    iniziaLeggi(s);
    s.bivio = s.conti ? { lato: null, peso: [0, 0], forza: 0, fino: 0 } : null;
    if (s.conti && ha(s, 'primoColpo')) for (const e of s.eroi) s.conti[e.id] = 99;
    if (!s.gilda) return;
    Object.assign(s, { risonanza: ha(s, 'accordo') ? valore(s, 'accordo').livelli : 0, ultimaReazione: '' });
    if (ha(s, 'ariaCarica')) for (const n of s.nemici) n.traccia = ELEMENTI[Math.floor(casuale(s) * ELEMENTI.length)];
  }

  // Quello che una squadra riceve entrando nella sua metà del piano
  function entraStagione(s) {
    const { meta } = s.schiera, guardia = meta % 2 && ha(s, 'cambioGuardia') ? valore(s, 'cambioGuardia').energia : 0;
    if (ha(s, 'equinozio') && !conRivali(s)) s.punti = Math.min(puntiMassimi(s), s.punti + valore(s, 'equinozio').punti);
    cambiaEnergia(s, [], guardia + nodiMeta(s, 'coppia', 'energia'));
    for (const e of s.eroi) cambiaEnergiaPropria(s, [], e, guardia + nodiMeta(s, e.id, 'energia'));
    spintaDebiti(s);
  }

  // --- Strade: da dove passare per il prossimo piano -------------------
  // strade: [{ premio, gruppo }]. premio: una categoria di buff, 'oro', o null se la strada è una sola. gruppo: i nemici che ci aspettano, null se non ce ne sono
  const premi = [...Object.keys(D.strade.categorie), 'oro'];
  const categoriaDi = id => (D.buff[id].regione ? 'stelle' : Object.keys(D.strade.categorie).find(c => D.strade.categorie[c].includes(id)));
  function mescola(s, lista) {
    const resto = [...lista];
    return lista.map(() => resto.splice(Math.floor(casuale(s) * resto.length), 1)[0]);
  }
  function estraiStrade(s) {
    const { gruppi, raro, porte } = pianiRun(s)[s.piano];   // il prossimo piano
    if (porte) return porte.map((buff, gruppo) => ({ premio: null, gruppo, buff }));
    if (!D.regioni[s.regione].strade) return [];
    if (!gruppi || raro) return s.premio === 'oro' ? [{ premio: null, gruppo: gruppi ? 0 : null }] : [];   // una strada sola: ci si ferma solo per dire quanto oro si è trovato
    const buoni = mescola(s, premi.filter(c => c !== 'oro' && mazzoBuff(s, false, c).length >= D.strade.minimo)).slice(0, D.strade.quante);
    const nemici = mescola(s, gruppi.map((_, i) => i));
    return premi.filter(c => c === 'oro' || buoni.includes(c)).map((premio, i) => ({ premio, gruppo: conAnimali(s, s.piano + 1, nemici[i % nemici.length]) }));
  }
  function prossimoPiano(s) {
    s.strade = estraiStrade(s);
    if (s.strade.length) s.fase = 'percorso'; else iniziaPiano(s, s.piano + 1);
  }
  function scegliStrada(s, quale) {
    const strada = s.fase === 'percorso' && s.strade[quale];
    if (!strada) return false;
    s.strade = [];
    iniziaPiano(s, s.piano + 1, strada);
    return true;
  }
  const oroStrada = (s, piano) => D.regioni[s.regione].oroPiani[piano - 1] * D.strade.oro;
  // Per l'interfaccia: { premio, oro, nemici: [{ tipo, quanti }] } di ogni strada
  const stradeAperte = s => s.strade.map(({ premio, gruppo: g, buff = null }) => {
    const nemici = g === null ? [] : gruppoDi(pianiRun(s)[s.piano].gruppi, g).nemici;
    return { premio, ...(buff && { buff, fila: [...nemici] }), oro: premio === 'oro' ? oroStrada(s, s.piano + 1) : 0, nemici: [...new Set(nemici)].map(tipo => ({ tipo, quanti: nemici.filter(x => x === tipo).length })) };
  });
  const oroTrovato = s => (s.fase === 'percorso' && s.premio === 'oro' ? oroStrada(s, s.piano) : 0);   // dal piano appena vinto

  // --- Sotterranei: ondate, triplica o niente ---------------------------
  const pianiOndate = regione => pianiDi(regione).flatMap((p, i, tutti) => (p.gruppi && !p.raro && i < tutti.length - 1 ? [i + 1] : []));
  const pianoOndata = (regione, ondata) => { const piani = pianiOndate(regione); return piani[Math.min(ondata, piani.length) - 1]; };
  // Il guardiano che c'è tra i nemici di quell'ondata, o null
  const guardiani = idRegioni.filter(id => !conBravura(id)).flatMap(regione => pianiDi(regione).find(p => p.raro).gruppi.map(g => g.nemici[0]));   // in ordine: con due squadre sono due
  function minibossOndata(ondata) {
    const volta = ondata / D.ondate.miniboss.ogni;
    return ondata > 0 && Number.isInteger(volta) ? guardiani[(volta - 1) % guardiani.length] : null;
  }
  // Vinta l'ultima ondata prima di un miniboss che nella torre non è ancora caduto, si può solo uscire
  const inFondo = s => { const capo = minibossOndata(s.ondata + 1); return !!capo && !s.vinti[capo]; };
  // Per quanto moltiplica il bottino vincere quell'ondata
  const rilancioOndata = ondata => D.ondate.rilancio[minibossOndata(ondata) ? 'miniboss' : 'ondate'];
  // Il bottino dopo aver vinto quell'ondata; senza dirla, quello di adesso
  function bottino(s, vinte = s.fase === 'bivio' ? s.ondata : s.ondata - 1) {
    let volte = vinte > 0 ? 1 : 0;
    for (let ondata = 2; ondata <= vinte; ondata++) volte *= rilancioOndata(ondata);
    const { oroOndata, materiali = {} } = D.regioni[s.regione];
    return { oro: Math.round(oroOndata * volte), ...Object.fromEntries(MATERIALI.map(k => [k, Math.round((materiali[k] || 0) * volte)])) };
  }
  const aumentoOndata = () => ({ vita: Math.round((D.ondate.vita - 1) * 100), danno: Math.round((D.ondate.danno - 1) * 100) });   // percentuali in più da un'ondata alla successiva
  function rilancia(s) {
    if (s.fase !== 'bivio' || inFondo(s)) return false;
    s.ondata++;
    iniziaPiano(s, pianoOndata(s.regione, s.ondata));
    return true;
  }
  function esciOndate(s) {
    if (s.fase !== 'bivio') return null;
    const { oro, ...materiali } = bottino(s);
    Object.assign(s.guadagni, { oroOndate: oro, ...materiali });
    s.fase = 'uscita';
    return [];
  }

  // --- La Vena: dà le rune per le substat -------------------------------
  // Le zone da cui possono venire i suoi nemici, e il piano dello scontro dopo (0 se è l'ultimo)
  const zoneVena = p => idRegioni.filter(id => siAdatta(p, id) && !conMete(id) && !conBravura(id)).slice(-D.vena.zone);
  const scontroVena = s => D.vena.piani[D.vena.piani.indexOf(s.piano) + 1] || 0;
  // seconda: come nei Sotterranei. La ripartenza della torre resta dov'è
  function iniziaVena(p, seme, seconda = null) {
    if (!substatAperte(p) || (seconda && !assunti(p, seconda))) return null;
    const zone = zoneVena(p), regione = zone[Math.floor(casuale({ seme }) * zone.length)];
    const s = Object.assign(nuovaRun(seme, { ...p, clausole: [] }, false, regione, 0, null, seconda), { ripartenza: copia(p.ripartenza), bestiario: copia(p.bestiario), vena: true });
    iniziaPiano(s, D.vena.piani[0]);          // da capo, con i numeri della Vena: chi c'era prima non lo si è incontrato
    return s;
  }

  // --- Stampede: tutti i boss escono dalle tombe -----------------------
  // s.stampede: null altrove. ondata: da 0. meta: quale dei due scontri dell'ondata. coppie: i nemici di ogni scontro, due per ondata, prima il boss. prima: quale squadra, 0 o 1, va nel primo. squadra: quale sta giocando.
  // altra: quello che è della squadra che aspetta, come in s.schiera. vinte: quante volte la si è superata
  const STAMPEDE = 'stampede';
  const primeRegioni = idRegioni.slice(0, idRegioni.indexOf(D.stampede.dopo) + 1), bossStampede = primeRegioni.map(id => D.regioni[id].capo);
  const guardianiStampede = primeRegioni.flatMap(id => pianiDi(id).find(p => p.raro).gruppi.map(g => g.nemici[0])), capiStampede = [...bossStampede, ...guardianiStampede];
  const SUOI_STAMPEDE = [...SUOI, 'misura'];
  const faTipo = (tipo, cosa) => { const { schema, atti, fase2 } = D.nemici[tipo]; return [...schema, ...(atti || []).flat(), ...(fase2?.schema || [])].some(a => D.azioniNemici[a].tipo === cosa); };
  const regioniBuff = s => regioniDi(s).filter((id, i) => !D.stampede.senzaRegole.includes(coppiaDi(s)[i]));   // un buff contro ciò che lì nessuno fa non serve
  const regioniDi = s => coppiaDi(s).map(tipo => postoCapo(tipo).regione);   // valgono le regole e i buff di tutte
  const idTutti = [...idStoria, ...Object.keys(DATI.gilda.personaggi)], perStampede = p => idTutti.filter(id => disponibile(p, id));   // nell'ordine in cui stanno in squadra
  // C'è, anche se dopo una sconfitta va riaperta
  const stampedeArrivata = p => p.completate[D.stampede.dopo] > 0;
  const stampedeAperta = p => stampedeArrivata(p) && !p.stampede.persa && perStampede(p).length >= D.stampede.quanti * 2;
  const squadreValide = (p, squadre) => Array.isArray(squadre) && squadre.length === 2 && squadre.every(l => Array.isArray(l) && l.length === D.stampede.quanti) && new Set(squadre.flat()).size === D.stampede.quanti * 2 && squadre.flat().every(id => perStampede(p).includes(id));
  // Quelle dell'ultima volta, o per cominciare chi c'è di solito nella squadra della storia e la gilda
  function squadreProposte(p) {
    if (squadreValide(p, p.stampede.squadre)) return copia(p.stampede.squadre);
    const tutti = perStampede(p), prime = [...squadra(p), ...tutti].reduce((l, id) => (l.length === D.stampede.quanti || l.includes(id) || rivali([...l, id]) ? l : [...l, id]), []);
    return [prime, tutti.filter(id => !prime.includes(id)).slice(-D.stampede.quanti)].map(l => tutti.filter(id => l.includes(id)));
  }
  function estraiCoppie(s) {
    const boss = mescola(s, bossStampede), guardiani = mescola(s, guardianiStampede), coppie = boss.map((b, i) => [b, guardiani[i]]), { conTre } = D.stampede, posti = coppie.filter(([b]) => conTre.includes(b));
    posti[Math.floor(casuale(s) * posti.length)].push(guardiani.at(-1));
    return coppie;
  }
  function iniziaStampede(p, seme, squadre) {
    if (!stampedeAperta(p) || !squadreValide(p, squadre)) return null;
    p.stampede.squadre = squadre.map(l => idTutti.filter(id => l.includes(id)));
    const [s, altra] = p.stampede.squadre.map(ids => nuovaRun(seme, p, false, D.stampede.dopo, 0, STAMPEDE, ids));
    s.stampede = { ondata: 0, meta: 0, coppie: estraiCoppie(s), prima: 0, squadra: 0, vinte: p.stampede.vinte, altra: Object.fromEntries(SUOI_STAMPEDE.filter(k => k in altra).map(k => [k, altra[k]])) };
    s.ripartenza = copia(p.ripartenza);
    vaOndata(s);
    return s;
  }
  const chiVaOndata = (s, meta) => (meta ? 1 - s.stampede.prima : s.stampede.prima);
  function chiamaOndata(s, squadra) {
    if (s.stampede.squadra === squadra) return;
    const { altra } = s.stampede, aspetta = {};
    for (const k of SUOI_STAMPEDE) {
      if (k in s) aspetta[k] = s[k];
      if (k in altra) s[k] = altra[k]; else delete s[k];
    }
    Object.assign(s.stampede, { altra: aspetta, squadra });
  }
  // Prima di uno scontro si vede chi c'è nei due dell'ondata
  function vaOndata(s) {
    const posto = postoCapo(coppiaDi(s)[0]);
    s.nemici = [];
    Object.assign(s, { regione: posto.regione, piano: posto.piano, gruppo: 0, offerta: [], buff: [], potenziati: [], fase: 'schieramento' });
  }
  // Per l'interfaccia, i due scontri dell'ondata: { squadra, chi, fatta, nemici }, dove i nemici sono come quelli di mete()
  const ondataStampede = s => [0, 1].map(meta => {
    const chi = chiVaOndata(s, meta), sua = s.stampede.squadra === chi ? s : s.stampede.altra, qui = { ...s, misura: sua.misura, stampede: { ...s.stampede, meta } }, quale = gruppo(qui);
    return { squadra: chi, chi: sua.eroi.map(e => e.id), fatta: meta < s.stampede.meta, nemici: quale.nemici.map(tipo => schedaNemico(tipo, quale, gruppo(qui, tipo))) };
  });
  const ondateStampede = bossStampede.length / 2;
  function scambiaOndata(s) {
    if (!s.stampede || s.fase !== 'schieramento' || s.stampede.meta) return false;
    s.stampede.prima = 1 - s.stampede.prima;
    return true;
  }
  // La squadra si fa avanti, e la gilda offre i suoi buff
  function entraOndata(s) {
    if (!s.stampede || s.fase !== 'schieramento') return false;
    chiamaOndata(s, chiVaOndata(s, s.stampede.meta));
    preparaScontro(s);
    s.offerta = estraiBuff(s, [...mazzoBuff(s, false), ...mazzoBuff(s, true)]).slice(0, D.stampede.buff);
    s.fase = 'buff';
    return true;
  }
  // I buff che servono a una squadra mista: quelli delle reazioni con almeno due elementi, quelli di John e Jane solo se ci sono tutti e due
  const perSquadraMista = (s, id) => !D.stampede.senza.includes(id) && (id in DATI.gilda.buff ? new Set(s.eroi.map(elementoDi).filter(Boolean)).size > 1 : inDue(s) || (!!D.buff[id].per && !D.buff[id].inDue) || DATI.gilda.buffTorre.includes(id));
  function apreOndata(s, id) {
    s.buff = [id];
    s.potenziati = D.buff[id].potenziato ? [id] : [];
    s.offerta = [];
    preparaScontro(s);                        // da capo, perché certi buff contano già da qui
    apreScontro(s);
    return true;
  }
  function finisceOndata(s) {
    const { recupero, ritorno, premio } = D.stampede, T = s.stampede;
    for (const e of s.eroi) {
      e.pvPrima = e.pv;
      Object.assign(e, pulito(s), { pv: Math.min(e.pvMax, e.pv + Math.round(e.pvMax * (e.pv > 0 ? recupero : ritorno))) });
    }
    s.buff = [];
    s.potenziati = [];
    if (T.meta && T.ondata === ondateStampede - 1) {   // era l'ultimo
      s.guadagni.essenzaOmbre = premioStampede(T.vinte);
      T.vinte++;
      s.fase = 'uscita';
      return;
    }
    Object.assign(T, T.meta ? { meta: 0, ondata: T.ondata + 1 } : { meta: 1 });
    vaOndata(s);
  }
  const premioStampede = vinte => Math.round(capiStampede.reduce((t, id) => t + D.guadagni.essenzaCapi[id], 0) * D.stampede.premio[vinte ? 'poi' : 'prima']);
  // Persa: la strada riparte dal guardiano della regione prima, con i buff che le due squadre avevano quando ne hanno battuto il boss. Di chi non si sanno se ne estraggono altrettanti
  const daMiniboss = (p, regione) => regione === D.stampede.dopo && p.stampede.persa;
  const pianoMiniboss = pianiDi(D.stampede.dopo).findIndex(x => x.raro) + 1;
  const buffMiniboss = p => (p.stampede.buff ? Object.values(p.stampede.buff).flat().length : D.stampede.restano * 2);
  function ripartenzaMiniboss(p, seme) {
    const { dopo, restano } = D.stampede, buff = p.stampede.buff || (() => {
      const s = nuovaRun(seme, { ...p, ripartenza: null }, false, dopo);
      return Object.fromEntries(['storia', 'gilda'].map(squadra => {
        chiama(s, squadra);
        while (s.buff.length < restano) s.buff.push(estraiBuff(s, mazzoBuff(s, false))[0]);
        return [squadra, s.buff];
      }));
    })();
    p.stampede.buff = buff;                   // chi riparte da capo ritrova gli stessi
    return { regione: dopo, piano: pianoMiniboss, ulti: p.ulti, compagni: compagni(p), buff: [...buff.storia], buffGilda: [...buff.gilda], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  }
  // Andarsene a metà è come perdere
  function lasciaStampede(p) {
    p.stampede.persa = true;
    if (p.ripartenza?.regione === D.stampede.dopo) p.ripartenza = null;   // il guardiano va ribattuto
  }
  // Quello che resta di una run nei progressi. Battuto il boss prima, la stampede si riapre e la regione dopo aspetta che sia vinta, se non la si era già aperta
  function segnaStampede(p, s) {
    const T = p.stampede, { dopo, restano } = D.stampede;
    if (s.stampede) {
      T.vinte = s.stampede.vinte;
      if (T.vinte) T.blocca = false;
      if (s.fase === 'sconfitta') {
        T.persa = true;
        if (s.ripartenza?.regione === dopo) s.ripartenza = null;
      }
    }
    if (s.completate[dopo] <= p.completate[dopo]) return;
    if (!p.completate[dopo] && !T.vinte) T.blocca = true;
    T.persa = false;
    if (!s.schiera) return;
    const sua = squadra => (tocca(s) === squadra ? s : s.schiera.altra).buff.slice(0, restano);
    T.buff = { storia: sua('storia'), gilda: sua('gilda') };
  }

  // --- Cimitero: le ombre dei boss battuti -----------------------------
  // Dove si incontra un guardiano o un boss nella torre: { regione, piano }
  function postoCapo(tipo) {
    if (tipo === PROVA) return postoCapo(D.strega.prova.capi.at(-1));
    if (tipo === BECCHINO) return { regione: idRegioni[0], piano: pianiDi(idRegioni[0]).length };
    for (const regione of idRegioni) {
      const i = pianiDi(regione).findIndex(x => x.gruppi?.some(g => g.nemici.includes(tipo)));
      if (i >= 0) return { regione, piano: i + 1 };
    }
  }
  // Di quanto moltiplicare i numeri del boss perché sia alla pari con questa squadra: quanto colpisce, contando i critici, e quanta vita ha in media
  // Quanta essenza è stata spesa nei rami della squadra, da 0 a 1: 1 è "quanta". I nodi piccoli non contano: si vedono già nell'attacco e nella vita. Quelli delle ulti in due nemmeno, come il gear per le ulti
  const parteNodi = (s, quanta = D.cimitero.quanta) => Math.min(1, s.nodi.filter(id => !D.nodi[id].piccolo && (['coppia', 'ultiCoppia'].includes(D.nodi[id].ramo) || s.eroi.some(e => e.id === D.nodi[id].ramo))).reduce((t, id) => t + D.nodi[id].costo * (D.cimitero.pesi[D.nodi[id].regione] ?? 1), 0) / quanta);
  // Quello che un'arma alternativa toglie non conta: altrimenti l'ombra si adeguerebbe solo ai suoi difetti e diventerebbe più facile
  const senzaDifetto = (p, eroe, molt) => { const id = p.equip[eroe]?.arma; return D.gear[id]?.dopoGilda ? 1 / Math.min(1, D.gear[id].livelli[p.gear[id] - 1]?.[molt] ?? 1) : 1; };
  const senzaVetro = (p, eroe, vetro) => { const id = p.equip[eroe]?.arma, l = D.gear[id]?.livelli[p.gear[id] - 1]; return l?.moltVita < 1 ? Math.max(1, l.moltAttacco || 1) ** -vetro : 1; };
  // colpi: l'attacco di tutta la squadra, contando i critici e i livelli delle skill. vita: quella di ognuno, in media
  // vetro: quanta parte non conta dell'attacco in più di un'arma che toglie vita, come il cannone: 0 conta tutto. Contandolo tutto, chi la porta cade molto più spesso degli altri
  const quantoVale = (s, p, vetro = 0) => ({ colpi: s.eroi.reduce((t, e) => t + e.attacco * senzaDifetto(p, e.id, 'moltAttacco') * senzaVetro(p, e.id, vetro) * piuMosse(s, e) * (1 + Math.min(1, probCritico(s, e)) * (moltCritico(s, e) - 1)), 0), vita: s.eroi.reduce((t, e) => t + e.pvMax * senzaDifetto(p, e.id, 'moltVita'), 0) / s.eroi.length });
  function misuraOmbra(s, tipo, p, { ombre: { [tipo]: ombra }, ...comuni } = D.cimitero) {
    const { colpi, vita } = quantoVale(s, p, comuni.vetro);
    const o = { ...comuni, ...ombra }, d = D.nemici[tipo], suoi = s.eroi.flatMap(e => trattiDi(e.id)), tanti = s.eroi.length > G.partyMassimo ? 1 + o.quinto : 1, svegli = suoi.length && suoi.filter(id => s.tratti.includes(id)).length / suoi.length;   // chi è della gilda non ne ha
    const { quest: { chi }, massimo } = DATI.gilda, mista = s.tomba === STAMPEDE, sua = o.gilda && !mista && (s.eroi.some(e => e.id === chi) ? o.gilda : o.gilda.senza);
    const perGilda = k => (mista ? o.gilda[k] ** (s.eroi.filter(e => dellaGilda(e.id)).length / massimo) : s.gilda ? sua[k] * (s.eroi.length / massimo) ** o.pochi[k] : 1), piu = k => o[k] * (1 + o.tratti[k] * svegli) * (1 + o.nodi[k] * parteNodi(s, o.quanta)) * perGilda(k);
    return { vita: piu('vita') * colpi / d.vita * passaInMedia(tipo), danno: piu('danno') * tanti * vita / d.attacco };
  }
  // Una zona già finita segue la squadra: di quanto moltiplicare vita e danno dei suoi nemici
  const metroZona = s => { const zona = D.adatta.zone[s.regione]; return (s.gilda && zona?.gilda) || zona; };
  function conBoss(s) {
    const { boss = 0, saleBoss = 0, guardiano = 0 } = metroZona(s) || {}, molt = s.piano === pianiDi(s.regione).length ? Math.exp(boss) * s.adatta.vita ** saleBoss : pianoAttuale(s).raro ? Math.exp(guardiano) : 1;
    return { vita: s.adatta.vita * molt, danno: s.adatta.danno * molt };
  }
  const siAdatta = (p, regione) => p.completate[regione] > 0 && !!D.adatta.zone[regione];
  function misuraZona(s, p) {
    const { colpi, vita } = quantoVale(s, p, D.adatta.vetro), zona = D.adatta.zone[s.regione], metro = metroZona(s), pesi = D.adatta.pesi[s.gilda ? 'gilda' : 'storia'];
    const somma = (pesi, ids) => ids.reduce((t, id) => t + (pesi?.[id] || 0), 0), chi = s.eroi.map(e => e.id);
    const piu = Math.exp(pesi.tanti * Math.log(chi.length / G.partyMassimo) + pesi.nodi * parteNodi(s) + pesi.livello * s.eroi.reduce((t, e) => t + e.livello, 0) / chi.length
      + somma(pesi.eroi, chi) + somma(zona.eroi, chi) + somma(pesi.tratti, s.tratti.filter(id => chi.includes(D.tratti[id].per))) + zona.sale * Math.log(colpi / metro.vita) + (zona.piu || 0));
    return { vita: colpi / metro.vita * piu, danno: vita / metro.danno * piu };
  }
  function misuraProva(s, p) {
    const { capi, livelli, ...misure } = D.strega.prova, { vita, danno, nodi } = livelli[s.prove], parte = parteNodi(s, nodi.quanta);
    return Object.fromEntries(capi.map(c => { const m = misuraOmbra(s, c, p, misure); return [c, { vita: m.vita * vita * (1 + nodi.vita * parte), danno: m.danno * danno * (1 + nodi.danno * parte) }]; }));
  }
  // La sfida del passante: ogni suo nemico ha la sua misura, con i numeri del suo piano
  function misuraSfida(s, p) {
    const { piani, misura } = DATI.gilda.quest, tutti = piani.flatMap(x => x.gruppi).flatMap(({ nemici, vita, danno }) => nemici.map(tipo => [tipo, { vita, danno }]));
    return Object.fromEntries(tutti.map(([tipo, numeri]) => [tipo, misuraOmbra(s, tipo, p, { ...misura, ombre: { [tipo]: numeri } })]));
  }
  const curaNemico = (s, a, b) => Math.round(a.parte && !(a.cura && D.nemici[b.tipo].capo) ? unaVita(b) * a.parte * (s.bivio ? piuLato(s) : 1) : a.cura * ((s.misura || s.adatta)?.vita ?? 1));
  const cimiteroAperto = p => p.completate[D.cimitero.dopo] > 0;
  const tombe = Object.keys(D.cimitero.ombre);
  const tombaAperta = (p, tipo) => cimiteroAperto(p) && tombe.includes(tipo) && p.vinti[tipo] > 0;
  // volte: quante volte la si è già battuta. quante: quante volte insieme la si affronta adesso
  const premioOmbra = (p, tipo, volte = p.ombre[tipo], quante = 1) => {
    const uno = quando => Math.round(D.guadagni.essenzaCapi[tipo] * D.cimitero.premio[quando]);
    return tipo === PROVA ? 0 : tipo === BECCHINO ? D.cimitero.lascito : uno(volte ? 'poi' : 'prima') + uno('poi') * (quante - 1);
  };
  const volteMassime = tipo => (tombe.includes(tipo) ? D.cimitero.volte : 1);
  const voltePossibili = (tipo, volte) => Number.isInteger(volte) && volte >= 1 && volte <= volteMassime(tipo);
  // La vita di una barra come se lo si affrontasse una volta sola. Ciò che dipende da quanta ne toglie una mossa, o da quanta ne cura lui, si misura su questa: con più vita non diventa né impossibile né più facile
  const unaVita = n => n.pvMax / (n.volte || 1);
  const sogliaRinascita = n => G.rinascita.sotto / (n.volte || 1);   // in parti della barra intera
  const moltiplica = (n, volte) => { if (volte > 1) { n.pv = n.pvMax = n.pvMax * volte; n.volte = volte; } };

  // Piano di riposo: 'cura' oppure 'potenzia' con l'id di un buff
  const potenziabili = s => s.buff.filter(id => D.buff[id].potenziato && !potenziato(s, id));
  function riposa(s, scelta, id) {
    if (s.fase !== 'riposo') return false;
    if (scelta === 'cura') for (const e of s.eroi) e.pv = Math.min(e.pvMax, e.pv + Math.round(e.pvMax * G.curaRiposo));
    else if (potenziabili(s).includes(id)) s.potenziati.push(id);
    else return false;
    if (s.schiera && !s.gilda) { chiama(s, 'gilda'); return true; }   // poi sceglie l'altra squadra
    iniziaPiano(s, s.piano + 1);
    return true;
  }

  const giroImmune = i => G.immunita.giro[i % G.immunita.giro.length];
  function creaNemico(s, tipo, evocato = false, { vita = 1, danno = 1, cupola = 0 } = {}) {   // vita, danno: quanto è più forte del solito chi viene chiamato. cupola: il suo scudo, se di solito non ne ha
    const d = D.nemici[tipo], p = gruppo(s, tipo);
    const numeroUguali = s.nemici.filter(n => n.tipo === tipo).length;
    const ripetuto = (evocato && !d.capo) || p.nemici.filter(t => t === tipo).length > 1;
    const guscio = guscioDi(s, metaDi(s)), pv = Math.round(vitaDi({ tipo, evocato }) * p.vita * vita * (guscio ? G.guscio.vita : 1));
    const n = {
      id: 'n' + (++s.contatore), tipo, lato: 'nemici', evocato,
      lettera: ripetuto ? String.fromCharCode(65 + numeroUguali % 26) : null,   // distingue i nemici uguali
      pv, pvMax: pv, attacco: d.attacco * p.danno * danno * conDebiti(s, pagati(s)), velocita: d.velocita,
      marchiato: 0, sbilanciato: 0, fuoco: 0, braci: 0, calore: 0, inCarica: false, faseDue: false, turni: 0, mira: null, maledetto: 0, tenacia: 0, lastre: d.lastre || 0, scudo: 0, barra: 1, posa: 0, ferita: 0, sangue: [], esposto: 0, sfida: 0, provoca: 0, dono: 0,   // provoca: fino al suo prossimo turno i colpi a bersaglio singolo vanno a lui. dono: il suo scudo gliel'ha dato un compagno. sangue: quanto danno puro prende a ognuno dei prossimi turni, da Blood Curse. sfida: turni in cui attacca ancora solo la sua mira
    };
    if (p.faseDue && d.fase2) Object.assign(n, { faseDue: true, velocita: d.fase2.velocita });
    if (vita !== 1) Object.assign(n, { scala: vita, cupola });
    if (guscio) n.guscio = true;
    n.scudo = scudoMassimo(s, n);
    if (regolaDi(s, metaDi(s)) === 'immuni') n.immune = giroImmune(s.nemici.length + round(s) - 1);
    if (p.barra && !s.tomba && !s.ondata && d.capo && !evocato) n.barra = p.barra;
    if (s.gilda) Object.assign(n, senzaTracce);
    else if (s.eroi.some(radunaCon)) n.radunato = 0;
    if (s.conti && d.lati) Object.assign(n, { giro: 0, lati: ['saluto', 'saluto'], coperto: null, ricordi: 0, storia: [], scartate: [] });
    if (segue(n, 'registro')) n.scritti = [];   // chi ha il nome nel registro
    n.attesa = intervallo(n);
    scegliMira(s, n);
    decide(s, n);
    s.nemici.push(n);
    incontra(s, tipo);
    return n;
  }

  // --- Ordine dei turni ------------------------------------------------
  function primo(lista) {                     // a parità agiscono prima gli eroi, poi l'ordine in campo
    return lista.reduce((a, b) => (b.attesa < a.attesa - EPS ? b : a));
  }

  const unTurnoDopo = u => (u.lento ? { ...u, lento: u.lento - 1 } : u);
  const prossimaAttesa = u => (u.ancora ? 0 : intervallo(unTurnoDopo(u)));   // dopo il suo turno
  // tra: quanto manca al turno, contando da adesso. 100 = un round intero
  const inFila = s => [...vivi(s.eroi), ...vivi(s.nemici)].map(u => ({
    id: u.id, intervallo: intervallo(u), velocita: u.velocita, lento: Math.max(0, (u.lento || 0) - (u.id === s.attore)),
    attesa: u.id === s.attore ? prossimaAttesa(u) : u.attesa,
  }));
  function avanzaFila(u) {                    // una voce della fila fa il suo turno
    if (u.lento) u.lento--;
    u.attesa += intervallo(u);
  }
  function prossimiTurni(s, quante) {
    const copia = inFila(s), ordine = [];
    while (copia.length && ordine.length < quante) {
      const u = primo(copia);
      ordine.push({ id: u.id, tra: u.attesa });
      avanzaFila(u);
    }
    return ordine;
  }
  const prossimeAzioni = (s, quante = G.azioniInBarra) => prossimiTurni(s, quante).map(t => t.id);
  // La barra dei turni: chi agisce ora, se c'è, e chi viene dopo. round: in quale round cade quel turno
  const barraTurni = s => (s.attore ? [{ id: s.attore, tra: 0 }, ...prossimiTurni(s, G.azioniInBarra)] : prossimiTurni(s, G.azioniInBarra + 1))
    .map(t => ({ ...t, round: round(s, s.tempo + t.tra) }));
  // Quanti turni vengono prima del prossimo di id
  function posto(fila, id) {
    const copia = fila.map(u => ({ ...u }));
    for (let i = 0; ; i++) {
      const u = primo(copia);
      if (u.id === id) return i;
      avanzaFila(u);
    }
  }
  // Di quanti posti si sposta id se le attese cambiano così: positivo se indietreggia
  const postiPersi = (fila, id, cambiata) => posto(fila.map(u => ({ ...u, attesa: cambiata(u) })), id) - posto(fila, id);
  // Il turno di u si è spostato: con l'evento parte la barra com'è subito dopo
  const spostato = (s, ev, tipo, u) => ev.push({ tipo, id: u.id, turni: barraTurni(s) });

  // Fa agire la prossima unità; si ferma quando tocca a uno del party
  function avanza(s) {
    const ev = [];
    if (s.fase !== 'avanza') return ev;
    const inCampo = [...vivi(s.eroi), ...vivi(s.nemici)];
    const u = primo(inCampo);
    const dt = u.attesa;
    if (s.bivio && s.tempo + dt > s.bivio.fino + EPS) {   // finito il round, prima si sceglie il lato del prossimo
      apreBivio(s, ev, s.tempo + dt);
      return ev;
    }
    const fine = G.furia.fine + rimandata(s);
    if (conFuria(s) && s.tempo + dt > fine * G.durataRound + EPS) {
      s.tempo = fine * G.durataRound;
      ev.push({ tipo: 'crollo', fine });
      for (const e of vivi(s.eroi)) cambia(ev, e, { ...pulito(s), pv: 0 }, 'morte');
      perde(s, ev);
      return ev;
    }
    for (const x of inCampo) x.attesa -= dt;
    const furiaPrima = furia(s), roundPrima = round(s);
    s.tempo += dt;
    if (s.leggi && round(s) > roundPrima) nuovoRound(s, ev);
    for (const n of vivi(s.nemici)) if (n.immune && round(s) > roundPrima) cambia(ev, n, { immune: giroImmune(G.immunita.giro.indexOf(n.immune) + round(s) - roundPrima) });
    s.attore = u.id;
    if (furia(s) > furiaPrima) ev.push({ tipo: 'furia', molt: furia(s), fine });

    if (u.lato === 'eroi') {
      const passiva = D.personaggi[u.id].passiva;
      if (u[passiva] < usiPassiva(s, passiva)) cambia(ev, u, { [passiva]: usiPassiva(s, passiva) });
      if (u.provoca) cambia(ev, u, { provoca: 0 });
      if (u.cova) cambia(ev, u, { cova: u.cova - 1 });
      if (u.maleficio) cambia(ev, u, { maleficio: u.maleficio - 1 });
      ev.push({ tipo: 'turno', id: u.id });
      if (radunaCon(u)) for (const n of s.nemici) if (n.radunato === radunaCon(u)) cambia(ev, n, { radunato: 0 });
      if (u.germogli) {
        cura(ev, u, quantoGermoglia(s, u));
        cambia(ev, u, { germogli: u.germogli - 1 });
      }
      if (u.cerone) {
        infliggi(s, u, dannoCerone(s, u), ev, { cerone: true });
        if (u.pv > 0) cambia(ev, u, { cerone: Math.max(0, u.cerone - 1) });
        if (u.pv <= 0) { fineTurno(s, u, ev); return ev; }
      }
      s.fase = 'azione';
      if (s.carte) mescolaCarte(s, ev, u);
      return ev;
    }

    ev.push({ tipo: 'turno', id: u.id });
    if (u.provoca) cambia(ev, u, { provoca: 0 });
    u.seguito = false;                        // chi segue i compagni può farlo di nuovo
    if (u.rogo) {
      const { rogo, rogoTurni } = u;
      cambia(ev, u, { rogoTurni: rogoTurni - 1, rogo: rogoTurni > 1 ? rogo : 0 });
      infliggi(s, u, rogo, ev, { reazione: 'rogo' });
      chiudiMossa(s, ev);
    }
    if (u.pv > 0 && u.spore) {
      const { barra } = u, danno = dannoSpore(s, u);
      cambia(ev, u, { spore: u.spore - 1 });
      infliggi(s, u, danno, ev, { spore: true });
      if (u.pv > 0 && u.barra === barra) semina(ev, elementoDi(conPassiva(s, 'sporeVive')), [u]);
      chiudiMossa(s, ev);
    }
    if (u.pv > 0 && u.sangue?.length) {
      const [adesso, ...sangue] = u.sangue;
      cambia(ev, u, { sangue });
      infliggi(s, u, adesso, ev, { sangue: true, vero: true });
      chiudiMossa(s, ev);
    }
    if (u.pv > 0 && u.ferita) {
      const { ferita } = u;
      cambia(ev, u, { ferita: 0 });
      infliggi(s, u, ferita, ev, { ferita: true, passa: true });
      chiudiMossa(s, ev);
    }
    if (u.pv > 0 && brucia(u)) {
      const resta = { ...(u.fuoco && { fuoco: u.fuoco - 1 }), ...(u.braci && { braci: braciRestano(s, u) }) }, scalda = u.braci > 0;
      infliggi(s, u, dannoBruciando(s, u), ev, { fuoco: true, passa: ha(s, 'vetroRovente'), sotto: ha(s, 'codaCometa') });
      if (u.pv > 0) cambia(ev, u, resta);
      if (scalda) curaTratto(s, ev, piuFeriti(s)[0], 'caldoBuono');
      chiudiMossa(s, ev);
    }
    const chi = u.pv > 0 && daParare(s, u), mano = u.pv > 0 && !chi && daDifendere(s, u);
    if (chi || mano) {                        // ci si ferma qui: il colpo arriva quando si sa com'è andata
      s.parata = { ...nuovaBarra(s, !!mano), ...(mano && { mano: true }) };
      s.fase = 'parata';
      ev.push({ tipo: 'parata', id: mano ? mano[0] : parante(s).id, contro: u.id, chi: mano ? mano[0] : chi, ...(mano && { mano }) });
      return ev;
    }
    if (u.pv > 0) azioneNemico(s, u, ev);
    fineTurno(s, u, ev);
    return ev;
  }
  // esito: 'perfetta', 'blocco' o 'fallita'. Da qui il turno del nemico riprende
  function risolviParata(s, esito) {
    if (s.fase !== 'parata' || !['perfetta', 'blocco', 'fallita'].includes(esito)) return null;
    if (s.contro) return finisciContro(s, esito);
    const ev = [], n = unita(s, s.attore);
    s.parata = null;
    azioneNemico(s, n, ev, esito);
    fineTurno(s, n, ev);
    return ev;
  }

  // --- Contrattacco di chi è in posa -------------------------------------
  // Dopo una mossa o una ulti che ha fatto danno: se chi era in posa è ancora lì, tocca a chi l'ha usata difendersi. Una barra sola, anche se in posa erano in due.
  // Finire una barra di vita la rompe, la posa: niente contrattacco
  // Con una regola la posa dura fino al suo prossimo turno: risponde al primo colpo e poi a ogni colpo forte, sempre più duro
  const quantoRisponde = (n, colpoForte) => (!segue(n, 'posa') ? 1 : colpoForte ? costa(n) : regolaDel(n).lieve);
  const replica = (n, colpoForte) => !!n.posa && (!segue(n, 'posa') || !n.risposto || colpoForte);
  function contrattacca(s, ev, bersagli, chi, colpoForte = false) {
    if (!['avanza', 'azione'].includes(s.fase)) return;   // lo scontro è già finito
    const pronti = bersagli.filter(n => n.pv > 0 && replica(n, colpoForte)), vittime = vivi(chi);
    if (!pronti.length || !vittime.length) return;
    for (const n of pronti) {
      const k = regolaDel(n);
      if (k.id !== 'posa') { cambia(ev, n, { posa: 0 }); continue; }
      if (colpoForte) for (const e of vivi(s.eroi)) { const cerone = truccato(s, e, k.trucca); if (cerone !== e.cerone) cambia(ev, e, { cerone }); }
      cambia(ev, n, { risposto: true, risposta: quantoRisponde(n, colpoForte), ...(colpoForte && { sporco: true, errori: (n.errori || 0) + 1 }) });
    }
    s.contro = { da: pronti.map(n => n.id), chi: vittime.map(e => e.id), dopo: s.fase };
    s.parata = nuovaBarra(s);
    s.fase = 'parata';
    ev.push({ tipo: 'contro', da: [...s.contro.da], chi: [...s.contro.chi] });
  }
  // --- Chi restituisce i danni -------------------------------------------
  // rende: dalla barra di vita "da" in poi, una mossa che gli toglie più di "sopra" della barra ne restituisce "parte" a chi l'ha usata, divisa se sono in due. Non fa mai cadere, come la luce che torna indietro
  const rendeOra = n => { const k = D.nemici[n.tipo].rende; return n.lato === 'nemici' && n.pv > 0 && k && n.barra >= k.da ? k : null; };
  const quantoRende = (s, k, tolto, massimo, chi) => (tolto > massimo * k.sopra + EPS ? vivi(chi).map((e, _, tutti) => ({ id: e.id, danno: Math.min(Math.round(tolto * k.parte / tutti.length), e.pv + e.scudo - 1) })).filter(x => x.danno > 0) : []);
  const primaDi = s => s.nemici.filter(rendeOra).map(n => ({ n, pv: n.pv, massimo: unaVita(n), k: rendeOra(n) }));
  // prima: com'erano prima della mossa. Se la barra è finita la mossa conta lo stesso; se è caduto no
  function restituisce(s, ev, prima, chi) {
    for (const { n, pv, massimo, k } of prima) {
      if (n.pv <= 0) continue;
      let resta = pv, tolto = 0;
      for (const x of ev) if (x.id === n.id && x.cambi && 'pv' in x.cambi) { if (x.tipo === 'danno') tolto += resta - x.cambi.pv; resta = x.cambi.pv; }
      const colpi = quantoRende(s, k, tolto, massimo, chi);
      if (colpi.length) ev.push({ tipo: 'restituito', id: n.id, chi: colpi.map(x => x.id) });
      for (const { id, danno } of colpi) infliggi(s, unita(s, id), danno, ev, { schegge: true });
    }
  }
  // La bruciatura di chi attacca: { id, danno } per ognuno che ce l'ha. fatto: il danno della mossa, a metà se sono in due
  const quantoScotta = (chi, fatto) => vivi(chi).filter(e => e.scotta).map(e => ({ id: e.id, danno: Math.min(Math.round(fatto / chi.length * G.debuff.scotta.parte), Math.round(e.pvMax * G.debuff.scotta.massimo), e.pv + e.scudo - 1) })).filter(x => x.danno > 0);
  function scotta(s, ev, chi) {
    if (!chi.some(e => e.scotta)) return;
    const nemici = new Set(s.nemici.map(n => n.id)), fatto = ev.reduce((t, x) => t + (x.tipo === 'danno' && nemici.has(x.id) ? x.valore : 0), 0);
    for (const { id, danno } of quantoScotta(chi, fatto)) infliggi(s, unita(s, id), danno, ev, { scotta: true });
  }
  // Quanto tornerebbe a chi la usa: [{ id, danno }]. Conta il critico, se è probabile
  function ritornoPrevisto(s, idSkill, bersagli) {
    const k = conNodi(s, idSkill), chi = autoriDi(s, idSkill);
    if (!k.molt && !k.conto) return [];
    const [n] = bersagli.filter(rendeOra), arriva = n => Math.min(n.pv, tettoColpo(n), k.conto ? Math.round(dannoConto(s) * conGuscio(n)) : dannoAtteso(s, idSkill, n));
    const torna = n ? quantoRende(s, rendeOra(n), arriva(n), unaVita(n), chi) : [];
    if (chi.some(e => e.scotta)) {
      const colpi = bersagli.filter(b => b.lato === 'nemici').map(arriva), fatto = colpi.length && ((D.ulti[idSkill] ? !suUno(s, idSkill) : colpisceTutti(s, idSkill)) ? colpi.reduce((t, x) => t + x, 0) : Math.max(...colpi));
      for (const { id, danno } of quantoScotta(chi, fatto)) { const x = torna.find(y => y.id === id); if (x) x.danno += danno; else torna.push({ id, danno }); }
    }
    return torna;
  }

  // --- Carte coperte -----------------------------------------------------
  // s.carte, solo finché dura: { turni, scambi, nascosti, mazzo }. nascosti: di chi non si legge la vita. mazzo: quello di chi è di turno, { prima, scambi: [[posto, posto]], ordine, aperte, scelta }.
  // Le carte partono in ordine ("prima") e si scambiano di posto a due a due: chi le segue con gli occhi sa dove sono finite
  const vitaNascosta = (s, id) => !!s.carte?.nascosti?.includes(id);   // chi ha salvato quando la vita spariva a tutti la rivede
  const coperte = s => !!s.carte?.mazzo && s.fase === 'azione' && !s.carte.mazzo.scelta;
  // Lo fa un boss arrivato alla barra "da", o chiunque con una mossa "mescola": in quel caso finiscono anche se cade chi le ha coperte
  function copreCarte(s, ev, n, k = D.nemici[n.tipo].carte) {
    if (!k || (k.da && n.barra !== k.da)) return;
    const nascosti = mescola(s, vivi(s.eroi).map(e => e.id)).slice(0, k.nascosti);
    s.carte = { turni: k.turni, scambi: k.scambi, nascosti, mazzo: null, ...(!k.da && { di: n.id }) };
    ev.push({ tipo: 'carte', id: n.id, turni: k.turni, nascosti });
  }
  function mescolaCarte(s, ev, e) {
    const prima = mosseEroe(e), ordine = [...prima], scambi = [];
    while (scambi.length < s.carte.scambi) {
      const [a, b] = mescola(s, ordine.map((_, i) => i)).slice(0, 2).sort((x, y) => x - y), ultimo = scambi.at(-1);
      if (ultimo && ultimo[0] === a && ultimo[1] === b) continue;   // lo stesso scambio due volte di fila rimetterebbe tutto a posto
      scambi.push([a, b]);
      [ordine[a], ordine[b]] = [ordine[b], ordine[a]];
    }
    s.carte.mazzo = { prima, scambi, ordine, aperte: [], scelta: null };
    ev.push({ tipo: 'mescola', id: e.id });
  }
  // Scopre la carta in quel posto. Se quella mossa si può usare è lei la scelta, se no resta scoperta e se ne prende un'altra
  function giraCarta(s, posto) {
    const m = s.carte?.mazzo, skill = m?.ordine[posto];
    if (!coperte(s) || !skill || m.aperte.includes(posto)) return null;
    m.aperte.push(posto);
    const buona = !motivoMossa(s, skill);
    if (buona) m.scelta = skill;
    return [{ tipo: 'carta', posto, skill, buona }];
  }
  function finisceCarte(s, ev) {
    if (!s.carte?.mazzo) return;
    s.carte.mazzo = null;
    if (--s.carte.turni > 0) return;
    togliCarte(s, ev);
  }
  function togliCarte(s, ev) {
    delete s.carte;
    ev.push({ tipo: 'carteFinite' });
  }
  // La carta che gira Auto: segue quella che vorrebbe, ma non sempre la ritrova
  function cartaAutomatica(s, segue = G.carteCoperte.auto) {
    const m = s.carte.mazzo, libere = m.ordine.map((_, i) => i).filter(i => !m.aperte.includes(i)), vuole = m.ordine.indexOf(sceltaAutomatica({ ...s, carte: null }).skill);
    return libere.includes(vuole) && casuale(s) < segue ? vuole : libere[Math.floor(casuale(s) * libere.length)];
  }

  const azioneContro = n => ({ tipo: 'colpo', molt: (D.nemici[n.tipo].contro || G.contrattacco.molt) * (n.risposta ?? 1) });
  // Il colpo intero, prima della barra
  const dannoContro = (s, n, e) => Math.round(dannoNemico(s, n, azioneContro(n), e, false, s.tempo) * (e.id === 'lui' ? nodo(s, 'spallaTonda', 'molt', 1) : 1));
  // Quello che arriva a ognuno: [{ b, danno }]. Chi è protetto dall'Assassino lascia il colpo a lui
  function dopoContro(s, n, e, esito) {
    const pieno = dannoContro(s, n, e);
    if (coperto(s, e)) return dopoParata(s, e, pieno, esito);
    return esito === 'perfetta' ? [] : [{ b: e, danno: impatto(s, e, Math.round(pieno * (esito === 'blocco' ? G.contrattacco.blocco : 1))).danno }];
  }
  // Le braci che avrà addosso dopo quella mossa: lo rendono già più fiacco
  function braciInTutto(s, idSkill, n) {
    const k = conNodi(s, idSkill), [eroe] = autoriDi(s, idSkill), combo = !!D.skill[idSkill] && ((n.marchiato && k.consumaMarchio) || (n.sbilanciato && conMani(eroe, 'lei', idSkill)));
    const piu = (k.braci ? (D.skill[idSkill] ? braciDi(s, idSkill, n) : k.braci) : 0) + (combo && inDue(s) && conPassiva(s, 'soffiaFuoco')?.pv > 0 ? D.passive.soffiaFuoco.braci : 0);
    return piu ? Math.max(n.braci, Math.min(braciMassime(s), n.braci + piu)) : n.braci;
  }
  // Chi subirebbe un contrattacco con quella mossa, e quanto se sbagliasse la barra: [{ id, danno }]
  function controPrevisto(s, idSkill, bersagli) {
    const k = conNodi(s, idSkill);
    if ((!k.molt && !k.conto) || nodo(s, 'tiroFurtivo', 'mossa', null) === idSkill) return [];
    const colpoForte = forte(k) || !!D.ulti[idSkill], chi = vivi(autoriDi(s, idSkill)), per = new Map(chi.map(e => [e.id, 0]));
    const pronti = bersagli.filter(n => replica(n, colpoForte) && n.pv > dannoPrevisto(s, idSkill, n)).map(n => ({ ...n, risposta: quantoRisponde(n, colpoForte), braci: braciInTutto(s, idSkill, n) }));
    pronti.forEach((n, i) => { for (const e of chi) for (const { b, danno } of dopoContro(s, n, i ? { ...e, protetto: 0 } : e, 'fallita')) per.set(b.id, (per.get(b.id) || 0) + danno); });   // la parata copre un colpo solo
    return pronti.length ? [...per].map(([id, danno]) => ({ id, danno })) : [];
  }
  function finisciContro(s, esito) {
    const { da, chi, dopo } = s.contro, ev = [], attore = unita(s, s.attore), difesi = chi.map(id => unita(s, id)), salvi = esito !== 'fallita';
    s.contro = s.parata = null;
    s.fase = dopo;
    ev.push({ tipo: 'esitoContro', da, chi, esito });
    for (const n of da.map(id => unita(s, id))) for (const e of difesi) {
      if (e.pv <= 0) continue;
      const para = coperto(s, e), colpi = dopoContro(s, n, e, esito);
      if (para) {
        cambia(ev, e, { protetto: 0 });
        if (salvi) affila(s, ev, parante(s), D.passive.sangueFreddo[esito]);
      }
      if (e.granito && !para && colpi.length && !haNodo(s, 'granitoScena')) cambia(ev, e, { granito: e.granito - 1 });
      for (const { b, danno } of colpi) {
        const arriva = salvi ? Math.min(danno, b.pv + b.scudo - 1) : danno;   // chi passa la barra resta in piedi
        if (arriva > 0) infliggi(s, b, arriva, ev);
        cambiaEnergiaPropria(s, ev, b, G.energiaPropria.colpo);
        if (protagonista(b) && !solitario(s)) cambiaEnergia(s, ev, G.energiaColpoSubito);
      }
    }
    if (salvi && ha(s, 'applausoPunto')) cambiaPunti(s, ev, valore(s, 'applausoPunto').punti);
    if (salvi && ha(s, 'inchino') && parante(s)) affila(s, ev, parante(s), valore(s, 'inchino').filo);
    if (esito === 'perfetta' && ha(s, 'chiamata')) {
      const [e] = vivi(difesi).filter(x => x !== attore);
      if (e) { e.attesa = 0; spostato(s, ev, 'anticipo', e); }
    }
    crollano(s, ev);
    if (vivi(s.eroi).length && !vivi(s.nemici).length) {
      s.attore = null;
      fineScontro(s, ev);
    } else if (!vivi(s.eroi).length) {
      perde(s, ev);
    } else if (dopo === 'azione' && attore.pv <= 0) {   // una ulti nel suo turno, e il contrattacco l'ha fatto cadere: il turno è perso
      finisceCarte(s, ev);
      s.attore = null;
      s.fase = 'avanza';
    }
    return ev;
  }

  function fineTurno(s, u, ev, colpoForte = false) {
    chiudiMossa(s, ev, colpoForte);
    if (u.lato === 'eroi') finisceCarte(s, ev);
    if (s.gilda) passaAzione(s, ev);
    for (const n of vivi(s.nemici)) if (n.radunato && !vivi(s.eroi).some(e => radunaCon(e) === n.radunato)) cambia(ev, n, { radunato: 0 });   // chi li teneva insieme è caduto
    reagisce(s, ev);
    u.attesa = prossimaAttesa(u);
    if (u.ancora) cambia(ev, u, { ancora: 0 });
    if (u.sconforto) cambia(ev, u, { sconforto: Math.max(0, centesimi(u.sconforto - 1)) }, 'sconforto');
    if (u.lento || u.scotta) cambia(ev, u, { lento: Math.max(0, u.lento - 1), scotta: Math.max(0, u.scotta - 1) });
    if (u.unione) { if (u.unione.turni > 1) cambia(ev, u, { unione: { ...u.unione, turni: u.unione.turni - 1 } }); else scioglie(s, ev, u); }
    s.attore = null;
    const travolti = !vivi(s.eroi).length && ev.some(e => e.tipo === 'azioneNemico' && e.id === u.id && D.azioniNemici[e.azione]?.muore);   // chi scoppia e si porta via tutta la squadra ha vinto lui
    if (!vivi(s.nemici).length && !travolti) return fineScontro(s, ev);
    if (!vivi(s.eroi).length) {
      perde(s, ev);
      return;
    }
    s.fase = 'avanza';
  }

  function fineScontro(s, ev) {
    ev.push({ tipo: 'scontroVinto' });
    libera(s, ev);
    for (const e of s.eroi) { scioglie(s, ev, e); tornaVivo(ev, e); }
    s.leggi = null;
    delete s.carte;
    s.roundPrecedenti += round(s);
    s.tempo = 0;
    if (s.schiera && s.schiera.meta < s.schiera.gruppi.length - 1) {     // tocca all'altra squadra: il piano non è ancora finito
      s.schiera.meta++;
      s.fase = 'schieramento';
      return;
    }
    if (s.stampede) return finisceOndata(s);
    if (s.tomba === PROVA) {                // nessun premio: si apre la pagina dei tratti
      s.prove++;
      s.fase = 'uscita';
      return;
    }
    if (s.saggio || s.scuola) { s.fase = 'uscita'; return; }
    if (s.tomba) {
      s.guadagni.essenzaOmbre = premioOmbra(s, s.tomba, s.ombre[s.tomba], s.volte);
      s.guadagni.lacrime = lacrimeOmbra(s, s.tomba, s.volte);
      if (s.tomba !== BECCHINO) s.ombre[s.tomba] += s.volte;
      s.fase = 'uscita';
      return;
    }
    if (s.sfida && s.piano >= pianiRun(s).length) { s.quest = 3; s.fase = 'uscita'; return; }
    if (s.vena && !scontroVena(s)) {          // era l'ultimo
      s.guadagni.rune = D.vena.rune;
      s.fase = 'uscita';
      return;
    }
    if (!s.ondata && !s.sfida && !s.vena) {
      s.guadagni.oroPiani += D.regioni[s.regione].oroPiani[s.piano - 1];
      trovaMateriali(s);
      sali(s, ev);
    }
    if (s.piano >= pianiDi(s.regione).length) {
      premioFinale(s);
      s.fase = 'vittoria';
      return;
    }
    const { recupero } = pianoAttuale(s);
    const riprende = () => {
      for (const e of s.eroi) {
        const parte = (recupero ?? (e.pv > 0 ? G.recuperoTraPiani : G.ritornoCaduti)) + (ha(s, 'innesto') ? valore(s, 'innesto').parte : 0);
        e.pvPrima = e.pv;
        e.pv = Math.min(e.pvMax, e.pv + Math.round(e.pvMax * parte));
        Object.assign(e, pulito(s));
      }
    };
    if (s.schiera) { chiama(s, 'gilda'); riprende(); chiama(s, 'storia'); }   // poi il buff lo sceglie prima la storia
    riprende();
    if (s.ondata) { s.fase = 'bivio'; return; }
    if (s.vena) return iniziaPiano(s, scontroVena(s));
    if (s.porta) {                            // il buff era scritto sulla porta
      s.buff.push(s.porta);
      ev.push({ tipo: 'buffPorta', buff: s.porta });
      s.porta = null;
      return dopoPiano(s);
    }
    if (s.premio === 'oro') {
      s.guadagni.oroPiani += oroStrada(s, s.piano);
      return prossimoPiano(s);
    }
    s.offerta = conBravura(s.regione) ? [...D.regioni[s.regione].rari] : estraiBuff(s);
    s.fase = 'buff';
    if (pianoAttuale(s).raro) salvaRipartenza(s, [...s.offerta]);
  }
  const ultiPortate = eroi => Object.fromEntries(eroi.filter(ultiScelta).map(e => [e.id, e.ulti]));
  // offerta: presente finché il buff raro non è stato scelto
  function salvaRipartenza(s, offerta) {
    if (s.schiera) return salvaDue(s);
    if (s.gilda) return;
    s.ripartenza = { regione: s.regione, piano: s.piano + 1, ulti: ultiPortata(s), compagni: s.eroi.filter(e => !protagonista(e)).map(e => e.id), buff: [...s.buff], energia: s.energia, energie: Object.fromEntries(s.eroi.filter(e => ultiScelta(e)).map(e => [e.id, e.energia])), proprie: ultiPortate(s.eroi),
                     roundPrecedenti: s.roundPrecedenti, ...(conBravura(s.regione) && { dimenticati: s.dimenticati.map(({ eroe, ...x }) => copia(x)) }), ...(offerta && { offerta }) };
  }

  // Con due squadre l'offerta non si tiene: se si lascia a metà della scelta si riparte senza i buff rari non ancora presi
  function salvaDue(s) {
    const adesso = tocca(s);
    chiama(s, 'storia');
    const { altra } = s.schiera;
    s.ripartenza = { regione: s.regione, piano: s.piano + 1, ulti: ultiPortata(s), compagni: s.eroi.filter(e => !protagonista(e)).map(e => e.id), buff: [...s.buff], buffGilda: [...altra.buff], energia: s.energia,
                     energie: Object.fromEntries(tutti(s).filter(e => ultiScelta(e)).map(e => [e.id, e.energia])), proprie: ultiPortate(tutti(s)), roundPrecedenti: s.roundPrecedenti };
    chiama(s, adesso);
  }

  // Battuto il boss: i buff si vendono, la ripartenza si azzera e arriva un pezzo unico, o oro se sono finiti
  function premioFinale(s) {
    for (const id of [...s.buff, ...(s.schiera ? s.schiera.altra.buff : [])]) s.guadagni.essenzaBuff += D.guadagni.essenzaBuff[D.buff[id].raro ? 'raro' : 'normale'];
    if (!s.gilda || s.schiera) s.ripartenza = null;
    s.completate[s.regione]++;
    const { prima, poi } = DATI.gilda.quest;
    if (!healer(s) && s.regione === [prima, poi][s.quest]) s.quest++;
    const restano = uniciDi(s.regione).filter(id => !s.uniciPresi.includes(id));
    if (restano.length) s.guadagni.pezzo = restano[Math.floor(casuale(s) * restano.length)];
    else s.guadagni.oroUnici += D.guadagni.oroSenzaUnici;
  }
  // Con due squadre un guardiano o un boss sta in più metà: questa non è ancora l'ultima
  const tornaDopo = (s, n) => !!s.schiera && !!D.guadagni.essenzaCapi[n.tipo] && s.schiera.gruppi.slice(s.schiera.meta + 1).some(g => gruppo({ ...s, gruppo: g }).nemici.includes(n.tipo));
  function premioNemico(s, n) {
    if (n.evocato || s.ondata || s.tomba || s.saggio || s.scuola || s.sfida || s.vena) return;   // nei Sotterranei conta solo il bottino, nel cimitero il premio dell'ombra
    const { oroNemici, essenzaCapi, parteRipetuta } = D.guadagni, { nemico, capo } = G.livelli.esperienza, quanta = essenzaCapi[n.tipo] ? capo : nemico;
    if (tornaDopo(s, n)) return;              // è solo a metà: il premio arriva battendo anche il resto
    s.guadagni.esperienza += quanta;
    for (const e of tutti(s)) e.esperienza += quanta;
    s.guadagni.oroNemici += oroNemici[n.tipo] ?? Math.round(inMedia(gruppo(s).originali ?? gruppo(s).nemici, x => oroNemici[x]));   // un animale vale quanto chi sostituisce
    if (!essenzaCapi[n.tipo]) return;
    s.guadagni.essenzaCapi += Math.round(essenzaCapi[n.tipo] * (s.vinti[n.tipo] ? parteRipetuta : 1));
    s.vinti[n.tipo]++;
  }

  // --- Bestiario: chi si è incontrato, e quante volte lo si è battuto ----
  // volte: tipo -> quante volte battuto. Chi c'è con 0 si è solo incontrato. almeno: chi si era già battuto quando ancora non si contava, e quindi il suo numero è un minimo
  // Come "vinti" la run ne ha una copia sua, che "incassa" rimette nei progressi: così un salvataggio ripreso non conta due volte, e lezioni, saggio e sfida non contano
  const nelBestiario = tipo => Object.hasOwn(D.nemici, tipo) && ![BECCHINO, 'preso'].includes(tipo);   // chi è preso da un boss è uno della squadra, e il becchino non è un nemico della torre
  function incontra(s, tipo) { if (nelBestiario(tipo)) s.bestiario.volte[tipo] ??= 0; }
  // Chi viene evocato si incontra soltanto, come non dà né oro né esperienza: altrimenti basterebbe lasciar fare un Negromante. Chi torna in vita o ha più barre conta una volta, quando cade davvero
  function segnaBattuto(s, n) {
    if (!n.evocato && nelBestiario(n.tipo) && !tornaDopo(s, n)) s.bestiario.volte[n.tipo] = (s.bestiario.volte[n.tipo] || 0) + (n.volte || 1);
  }
  const boss = regione => pianiDi(regione).at(-1).gruppi.flatMap(g => g.nemici).filter(t => D.nemici[t].capo);
  // 'boss', 'guardiano' o null
  const rango = tipo => (!D.nemici[tipo].capo ? null : boss(postoCapo(tipo).regione).includes(tipo) ? 'boss' : 'guardiano');
  // Chi si incontra in una regione, nell'ordine dei piani, con guardiani e boss in fondo
  const nemiciDi = regione => [...new Set(pianiDi(regione).flatMap(x => (x.gruppi || []).flatMap(g => g.nemici)))].sort((a, b) => !!D.nemici[a].capo - !!D.nemici[b].capo);
  const zoneBestiario = p => [...regioniAperte(p).map(id => ({ regione: id, nemici: nemiciDi(id) })), { regione: null, nemici: D.animali.tipi }];   // senza regione: gli animali, che stanno ovunque
  // Che cosa si sa di un nemico: null se non si è mai incontrato
  const conosciuto = (p, tipo) => (tipo in p.bestiario.volte ? { battuto: p.bestiario.volte[tipo] > 0, volte: p.bestiario.volte[tipo], almeno: p.bestiario.almeno.includes(tipo) } : null);
  // Vita, scudo e attacco la prima volta che si finisce la sua zona, dal meno forte al più forte dei suoi piani. Gli animali non ne hanno di loro: li prendono da chi sostituiscono
  function misureDi(tipo) {
    if (D.animali.tipi.includes(tipo)) return null;
    const { regione } = postoCapo(tipo), r = D.regioni[regione], forza = r.forza || { vita: 1, danno: 1 }, viste = [];
    for (const { gruppi, mete: due, torre = { vita: 1, danno: 1 } } of pianiDi(regione)) for (const [i, g] of (gruppi || []).entries()) {
      if (!g.nemici.includes(tipo)) continue;
      const meta = due ? due.findIndex((_, k) => i < due.slice(0, k + 1).flat().length) : 0, normale = !g.nemici.some(t => D.nemici[t].capo);
      const suo = { ...g, vita: g.vita * forza.vita * torre.vita, danno: g.danno * forza.danno * torre.danno };
      viste.push(schedaNemico(tipo, suo, suo, due && normale && r.gusciMete?.includes(meta % 2) ? G.guscio.vita : 1));
    }
    return Object.fromEntries(['pv', 'scudo', 'attacco'].map(k => [k, [Math.min(...viste.map(x => x[k])), Math.max(...viste.map(x => x[k]))]]));
  }
  // Chi giocava prima del bestiario: i nemici dei piani superati si danno per battuti. Di guardiani e boss si sa anche quante volte, degli altri no
  function bestiarioPassato({ scalati, completate, vinti, ombre, stampede }) {
    const b = { volte: {}, almeno: [] };
    for (const id of idRegioni) for (const x of pianiDi(id).slice(0, completate[id] > 0 ? undefined : scalati[id] ?? 0)) for (const t of (x.gruppi || []).flatMap(g => g.nemici)) b.volte[t] = 0;
    for (const t of Object.keys(D.guadagni.essenzaCapi)) {
      const n = (vinti[t] ?? 0) + (ombre[t] ?? 0) + (capiStampede.includes(t) ? stampede?.vinte ?? 0 : 0);
      if (n) b.volte[t] = n;
    }
    for (const t of Object.keys(b.volte)) if (!b.volte[t]) { b.volte[t] = 1; b.almeno.push(t); }
    return b;
  }
  // Una voce rovinata si butta e basta: è solo un ricordo, non vale la partita
  function leggiBestiario(v) {
    const volte = Object.fromEntries(Object.entries(v?.volte || {}).filter(([t, n]) => nelBestiario(t) && Number.isSafeInteger(n) && n >= 0));
    return { volte, almeno: Array.isArray(v?.almeno) ? [...new Set(v.almeno)].filter(t => typeof t === 'string' && volte[t] > 0) : [] };
  }

  const roundTotali = s =>
    s.roundPrecedenti + (s.fase === 'avanza' || s.fase === 'azione' || s.fase === 'parata' || s.fase === 'lato' || s.fase === 'sconfitta' ? round(s) : 0);

  // --- Buff ------------------------------------------------------------
  // Quelli che possono uscire adesso. categoria: solo di quella, se c'è
  function mazzoBuff(s, raro, categoria) {
    return Object.keys(D.buff).filter(id => {
      const b = D.buff[id];
      return !ha(s, id) && (s.stampede ? perSquadraMista(s, id) : id in DATI.gilda.buff ? !!s.gilda : !s.gilda || DATI.gilda.buffTorre.includes(id)) && !!b.raro === raro && (!categoria || categoriaDi(id) === categoria) && (!b.per || s.eroi.some(e => e.id === b.per)) &&
        (!b.regione || (s.stampede ? regioniBuff(s) : [s.regione]).includes(b.regione)) && (!b.ulti || (coppia(s).length === 1 ? [coppia(s)[0].ulti] : [s.ulti, D.ulti[s.ulti].poi, D.ulti[s.ulti].torna]).some(id => b.ulti.includes(id))) && (!b.richiede || b.richiede.some(x => ha(s, x) || s.eroi.some(e => e.id === x)));
    });
  }
  function estraiBuff(s, mazzo = mazzoBuff(s, !!pianoAttuale(s).raro, s.premio)) {
    const peso = id => (D.buff[id].regione ? G.pesoRegione : 1), scelti = [];
    while (scelti.length < G.buffOfferti && mazzo.length) {
      let punto = casuale(s) * mazzo.reduce((tot, id) => tot + peso(id), 0);
      const i = mazzo.findIndex(id => (punto -= peso(id)) < 0);
      scelti.push(mazzo.splice(i, 1)[0]);
    }
    return scelti;
  }

  // Per chi sceglie: chi della squadra lo usa o ci guadagna, e quali buff già presi si combinano con lui
  function aiutati(s, id) {
    const voce = D.legamiBuff.aiuta.find(x => x.buff.includes(id)), chi = (voce?.chi ?? [D.buff[id].per || 'tutti']).map(x => (x === 'compagno' ? compagno(s).id : x)), suoi = s.eroi.map(e => e.id).filter(e => chi.includes(e));
    return suoi.length ? suoi : s.eroi.map(e => e.id);
  }
  const siCombinano = (a, b) => a !== b && Object.values(D.legamiBuff.temi).some(({ da, usa }) => (da.includes(a) && usa.includes(b)) || (da.includes(b) && usa.includes(a)));
  const combinati = (s, id) => s.buff.filter(x => siCombinano(id, x));
  function scegliBuff(s, id) {
    if (s.fase !== 'buff' || !s.offerta.includes(id)) return false;
    if (s.stampede) return apreOndata(s, id);
    s.buff.push(id);
    if (s.schiera && !s.gilda) {              // e uno per l'altra squadra
      chiama(s, 'gilda');
      s.offerta = estraiBuff(s);
      if (pianoAttuale(s).raro) salvaRipartenza(s);
      if (s.offerta.length) return true;
    }
    if (pianoAttuale(s).raro && !conBravura(s.regione)) salvaRipartenza(s);   // in Casa prima si dimentica qualcosa
    dopoPiano(s);
    return true;
  }

  // --- Danni -----------------------------------------------------------
  const evocatiVivi = s => vivi(s.nemici).filter(n => n.evocato).length;
  const aiutanti = s => vivi(s.nemici).filter(n => !n.chi && (n.evocato || !D.nemici[n.tipo].capo)).length;   // con un miniboss occupano posto anche i nemici dell'ondata
  const rovente = n => n.calore >= G.caloreMassimo;
  const lastreMassime = n => (n.faseDue && D.nemici[n.tipo].fase2.lastre) || D.nemici[n.tipo].lastre || 0;
  // Il vetro non ferma i critici. libero: la parte del danno che non ferma, da 0 a 1 (true è tutta)
  const fermaVetro = s => 1 - (ha(s, 'crepa') ? valore(s, 'crepa').subiti : G.corazza.subiti);
  const vetro = (s, n, libero) => (n.lastre ? 1 - fermaVetro(s) * (1 - libero) : 1) * (n.esposto ? G.corazza.esposto : 1);
  // reazione: è il danno di una reazione, che il guscio lascia passare
  const conGuscio = (b, reazione) => (b.guscio && !reazione ? 1 - G.guscio.ignora : 1);
  function riduzione(s, bersaglio, libero = false, reazione = false) {
    if (bersaglio.lato !== 'nemici') return 1;
    const { riduzioneConEvocati: r } = D.nemici[bersaglio.tipo], caldo = ha(s, 'fusione') ? valore(s, 'fusione').subiti : G.incandescente;
    const { scorza, passa } = regolaDel(bersaglio);
    return (scorza && !bersaglio.esposto ? scorza : 1) * (passa ? passa[s.favore + F.massimo] : 1) * (r && evocatiVivi(s) > 0 ? r : 1) * (rovente(bersaglio) ? caldo : 1) * (1 - difesa(bersaglio)) * conGuscio(bersaglio, reazione) * vetro(s, bersaglio, libero) * (bersaglio.scudo > 0 && ha(s, 'lente') ? 1 + valore(s, 'lente').bonus : 1);
  }

  // --- Scudi dei nemici ---
  const scudoMassimo = (s, n) => { const g = gruppo(s, n.tipo); return Math.round(cupolaDi(n, g) * g.vita * (n.scala || 1) * (n.guscio ? G.guscio.vita : 1)); };
  const barreDi = n => (n.scala ? 1 : D.nemici[n.tipo].barre || 1);   // un guardiano richiamato ne ha una sola
  // Tutto quello che arriva prima di qui conta come un colpo solo. Poi lo scudo che ha retto torna intero, e chi rinasce si cura.
  // colpoForte: era una mossa che costa punti, o una ulti. mirati: se ci sono, la luce torna solo dagli scudi di questi (l'esplosione di Big Bang prende anche gli altri)
  function chiudiMossa(s, ev, colpoForte = false, mirati = null) {
    let torna = 0;
    for (const n of vivi(s.nemici)) {
      const pieno = scudoMassimo(s, n), { a } = G.rinascita;
      if (n.scudo > 0 && n.scudo < pieno) {
        const forte = colpoForte && (!mirati || mirati.includes(n));
        cambia(ev, n, { scudo: pieno }, 'scudoRegge', { forte });
        if (forte) { torna = Math.max(torna, costa(n, D.nemici[n.tipo].riverbero || 0)); if (segue(n, 'luce')) cambia(ev, n, { errori: (n.errori || 0) + 1 }); }
      }
      if (rinasceAncora(n) && n.pv < n.pvMax * sogliaRinascita(n)) {
        const pv = Math.round(unaVita(n) * a);
        cambia(ev, n, { pv, rinato: true }, 'rinasce', { valore: pv - n.pv });
      }
    }
    const colpi = torna ? riverbero(s, torna) : [];
    if (colpi.length) ev.push({ tipo: 'riverbero', bersagli: colpi.map(x => x.id) });
    for (const { id, danno } of colpi) infliggi(s, unita(s, id), danno, ev, { schegge: true });
    crollano(s, ev);
  }
  // Quanto fa male la luce che torna indietro, a ognuno del party
  const riverbero = (s, parte) => vivi(s.eroi).map(e => ({ id: e.id, danno: Math.min(Math.round(e.pvMax * parte * (ha(s, 'occhialiScuri') ? valore(s, 'occhialiScuri').molt : 1)), e.pv + e.scudo - 1) })).filter(x => x.danno > 0);
  function scudoCeduto(s, ev, n) {
    if (n.dono) return cambia(ev, n, { dono: 0 }, 'scudoRotto', { dono: true });   // quello regalato da un compagno assorbe e basta: finito lui non resta niente
    cambia(ev, n, { esposto: 1 }, 'scudoRotto');
    if (segue(n, 'luce')) n.crolla = true;
    if (ha(s, 'eclissi')) cambiaPunti(s, ev, valore(s, 'eclissi').punti);
    if (ha(s, 'costellazione')) cambiaEnergia(s, ev, valore(s, 'costellazione').energia);
    if (ha(s, 'stellaCadente')) for (const x of vivi(s.nemici)) if (x !== n) infliggi(s, x, valore(s, 'stellaCadente').danno, ev, { esplosione: true });
  }
  // Cerone: quanto toglie a inizio turno, e quanti strati ha dopo averne preso altro. Con facciaGesso a chi ha il ruolo di tank non si attacca
  const dannoCerone = (s, e) => Math.max(1, Math.round(e.pvMax * G.cerone.parte * e.cerone * (ha(s, 'cremaFredda') ? valore(s, 'cremaFredda').molt : 1)));
  const truccato = (s, e, quanti) => (D.personaggi[e.id].ruolo === 'tank' && ha(s, 'facciaGesso') ? 0 : Math.min(G.cerone.massimo, e.cerone + quanti));
  const toglieCura = s => (ha(s, 'lattePulito') ? G.cerone.massimo : G.cerone.cura + nodo(s, 'curaPulita', 'strati', 0));
  function strucca(ev, e, quanti) {
    if (e.cerone) cambia(ev, e, { cerone: Math.max(0, e.cerone - quanti) });
  }
  const piuTruccato = s => vivi(s.eroi).sort((a, b) => b.cerone - a.cerone || a.pv / a.pvMax - b.pv / b.pvMax)[0];

  const braciDopoBarra = (s, n) => (ha(s, 'luciRibalta') ? n.braci : Math.min(n.braci, nodo(s, 'braceCova', 'braci', 0)));
  // Finita una barra di vita, comincia la prossima, piena: il danno in più si perde. Quello che aveva addosso sparisce
  function barraDopo(s, ev, n, tipo) {
    const f = D.nemici[n.tipo].fase2;
    cambia(ev, n, { pv: n.pvMax, barra: n.barra + 1, turni: 0, inCarica: false, marchiato: 0, sbilanciato: 0, fuoco: 0, braci: braciDopoBarra(s, n), esposto: 0, posa: 0, ...(n.risposto && { risposto: false, sporco: false }), ...(n.crolla && { crolla: false }), ferita: 0, sangue: [], maledetto: 0, ...(n.provoca && { provoca: 0 }), ...(n.dono && { dono: 0, scudo: 0 }), ...(n.rinato && { rinato: false }), ...(n.chiamati && { chiamati: false }), ...(n.scritti && { scritti: [] }), ...(s.gilda && senzaTracce), ...(f && !f.soglia && { faseDue: true, velocita: f.velocita }) }, tipo);
    if (scudoMassimo(s, n)) cambia(ev, n, { scudo: scudoMassimo(s, n) }, 'scudoRialzato');
    copreCarte(s, ev, n);
    if (n.lati) {                             // le mosse di questo round restano, dal prossimo cambia giro
      cambia(ev, n, { giro: 0 });
      if (D.nemici[n.tipo].ricorda === n.barra && s.dimenticati.length) tornaRicordi(s, ev, n);
    }
    if (s.leggi && D.nemici[n.tipo].leggi) {
      s.leggi.prossime = estraiLeggi(s);
      ev.push({ tipo: 'annuncioLegge', attive: [...s.leggi.attive], prossime: leggiProssime(s) });
    }
    if (ha(s, 'cambioScena')) cambiaEnergia(s, ev, valore(s, 'cambioScena').energia);
    const spalla = conPassiva(s, 'fuoriTurno');
    if (spalla?.pv > 0 && haNodo(s, 'cambioCostume')) cambia(ev, spalla, { agguato: conCostume(spalla) });
  }
  const conCostume = spalla => Math.max(spalla.agguato, Math.min(usiAgguato, spalla.agguato + D.nodi.cambioCostume.colpi));   // l'Agguato di Livia quando un nemico passa alla barra dopo
  // Finita una barra il boss si siede e al suo posto torna il guardiano. Il conto della Furia riparte, qui e quando si rialza
  function siSiede(s, ev, n) {
    const { chi, vita } = D.nemici[n.tipo].trono;
    s.trono = n;
    s.nemici = s.nemici.filter(x => x !== n);
    ev.push({ tipo: 'siSiede', id: n.id });
    const nuovo = creaNemico(s, chi, true);
    nuovo.pv = nuovo.pvMax = Math.round(nuovo.pvMax * vita);
    moltiplica(nuovo, s.volte);
    azzeraRound(s);
    ev.push({ tipo: 'evocato', id: nuovo.id, unita: { ...nuovo } });
  }
  function siRialza(s, ev) {
    const n = s.trono;
    s.trono = null;
    s.nemici.push(n);
    azzeraRound(s);
    barraDopo(s, ev, n, 'siRialza');
    n.attesa = intervallo(n);
    scegliMira(s, n);
  }
  function azzeraRound(s) { s.roundPrecedenti += round(s); s.tempo = 0; s.noia = 0; }

  function controllaFase(s, n, ev) {
    const f = n.lato === 'nemici' && !s.schiera && D.nemici[n.tipo].fase2;   // con due squadre l'altra fase è dell'altra metà
    if (!f?.soglia || n.faseDue || n.pv > n.pvMax * f.soglia) return;
    cambia(ev, n, { faseDue: true, inCarica: false, velocita: f.velocita, turni: 0, sfida: 0, ...(f.lastre && { lastre: f.lastre, esposto: 0, ...(n.sporco && { sporco: false }) }) }, 'fase2');   // il vetro nuovo è pulito
  }

  // Il morale di chi resta quando qualcuno cade, e di tutti quando qualcuno si rialza. ultimo: su quello l'interfaccia dice che cos'è successo
  // sconforto: per quanti dei suoi turni. Può finire con un pezzo di turno, che toglie danni in proporzione. pallore: vedi Cordoglio
  const centesimi = x => Math.round(x * 100) / 100;
  const grinta = e => (1 - G.morale.danno * Math.min(1, e.sconforto)) * (1 - G.morale.danno) ** (e.demoralizzato || 0) * conPallore(e, true) * (1 + (e.impeto || 0) * D.ulti.carica.spinta) * (1 + (e.stagione || 0));   // stagione: il suo nodo per questa metà del piano.   // impeto: la spinta della Carica di Juan
  const morale = (ev, chi, turni) => chi.forEach((e, i) => cambia(ev, e, { sconforto: turni(e) }, 'sconforto', { ultimo: i === chi.length - 1 }));
  const lungoMorale = s => 1 + G.morale.nonMorto * vivi(s.eroi).filter(e => e.nonMorto).length;   // più non morti ci sono in piedi, più dura
  const scoraggia = (s, ev) => morale(ev, vivi(s.eroi), e => centesimi(Math.max(e.sconforto, Math.min(G.morale.massimo * lungoMorale(s), e.sconforto + G.morale.turni * lungoMorale(s)))));
  const rincuora = (s, ev) => morale(ev, s.eroi.filter(e => e.sconforto), () => 0);

  // Quanta vita può perdere al massimo quel nemico in un colpo solo
  const parteColpo = n => D.nemici[n.tipo].tettoColpo || (!n.scoperto && regolaDel(n).toga) || 0;   // in parti di una barra; 0 è senza limite
  const tettoColpo = b => (b.lato === 'nemici' && parteColpo(b) ? Math.round(unaVita(b) * parteColpo(b)) : Infinity);
  // Lo scudo assorbe il danno prima della vita. sotto: la parte del danno che non ferma, da 0 a 1 (true è tutta)
  function colpito(s, b, danno, libero = false, sotto = false, reazione = false) {
    const totale = Math.max(danno > 0 ? 1 : 0, Math.round(danno * riduzione(s, b, libero, reazione))), assorbito = Math.min(b.scudo || 0, totale - Math.round(totale * sotto)), perso = Math.min(totale - assorbito, tettoColpo(b));
    return { assorbito, perso, pv: Math.max(0, b.pv - perso) };
  }

  // passa: la parte che il vetro non ferma, come se fosse un critico, ma senza romperlo. sotto: la parte che lo scudo di un nemico non ferma. vero: è danno puro, niente lo riduce e niente lo aumenta,
  // e passa anche sotto agli scudi. Quello che avanza oltre la fine di una barra di vita va perso
  // --- Presi e link ---
  // Chi verrebbe preso: prima chi ha di mira, poi chi colpisce più forte. Nessuno se ne resterebbero troppo pochi
  function daPrendere(s, n, a) {
    const liberi = vivi(s.eroi), quanti = Math.min(a.quanti - s.eroi.filter(e => e.preso).length, liberi.length - G.presi.restano);
    return liberi.filter(e => D.personaggi[e.id].ruolo !== 'healer').sort((x, y) => (y.id === n.mira) - (x.id === n.mira) || y.attacco - x.attacco).slice(0, Math.max(0, quanti));
  }
  // Lascia la squadra, e al suo posto c'è un nemico in più, che ha "chi" al posto del suo nome. Per chi resta è come se fosse a terra
  function prende(s, ev, n, e, forza = G.presi) {
    scioglie(s, ev, e);
    const cambi = { ...pulito(s), pv: 0, preso: 1 };
    Object.assign(e, cambi);                  // da qui chi sceglie un bersaglio non lo vede più
    if (D.personaggi[e.id].ruolo === 'parata') for (const x of s.eroi) if (x.protetto) cambia(ev, x, { protetto: 0 });
    const u = creaNemico(s, 'preso', true), pv = Math.round(unaVita(n) * (regolaDel(n).vita ?? forza.vita));
    Object.assign(u, { chi: e.id, da: n.id, lettera: null, pv, pvMax: pv, attacco: n.attacco * forza.attacco, velocita: e.velocita });
    u.attesa = intervallo(u);
    cambia(ev, e, cambi, 'preso', { da: n.id, unita: { ...u } });
  }
  function torna(s, ev, e) {
    if (!e?.preso) return;
    const cambi = { preso: 0, pv: Math.round(e.pvMax * G.presi.torna), attesa: intervallo(e) };   // aspetta un turno intero, come chi si rialza
    Object.assign(e, cambi);
    cambia(ev, e, cambi, 'liberato', { turni: barraTurni(s) });
  }
  // Libera chi era preso: chi lo teneva perde le radici, e se si è fatto presto c'è il premio
  function strappa(s, ev, u) {
    const n = unita(s, u.da), { volte, entro, apre } = n ? regolaDel(n) : {};
    if (!(n?.pv > 0) || !segue(n, 'presi')) return;
    if (n.radici && !vivi(s.nemici).some(x => x.chi && x.da === n.id)) cambia(ev, n, { radici: 0 });
    if (u.turni > entro) return;
    if (apre && n.scudo) { cambia(ev, n, { scudo: 0 }); scudoCeduto(s, ev, n); }
    if ((n.strappi || 0) >= volte) return;
    n.strappi = (n.strappi || 0) + 1;
    premia(s, ev, n, { lascia: 1 });
  }
  // A ogni turno di chi è preso chi lo tiene mette una radice, e tutte tolgono vita alla squadra, senza far cadere nessuno
  function mettonoRadici(s, ev, u) {
    const n = unita(s, u.da);
    if (!(n?.pv > 0) || !segue(n, 'presi')) return;
    const { linfa, massimo } = regolaDel(n), radici = Math.min(massimo, (n.radici || 0) + 1);
    if (radici !== n.radici) cambia(ev, n, { radici });
    for (const e of vivi(s.eroi)) infliggi(s, e, senzaCadere(e, linfa * radici), ev, { schegge: true, radici: true });
  }
  // Battuto chi li ha presi, tornano tutti
  function libera(s, ev) {
    for (const n of vivi(s.nemici)) if (n.chi) cambia(ev, n, { pv: 0 }, 'morte');
    for (const e of s.eroi) torna(s, ev, e);
  }
  // --- Promessa da bambini ---
  // La guida resta in campo con in più una parte delle statistiche dell'altro e le sue mosse. L'altro va in panchina: non si può colpire né curare e non ha turni, e la vita che aveva lo aspetta
  // La guida è il protagonista scelto da chi gioca: x sono i progressi o una run. A metà di una promessa non si cambia
  function scegliGuida(x, id) {
    if (x && idProtagonisti.includes(id) && !x.eroi?.some(e => e.unione)) x.guida = id;
  }
  function unisce(s, ev, e, altro, { unisce: turni, attira, somma }) {
    const stat = Object.keys(PIENE), prima = Object.fromEntries(['pvMax', 'vitaTolta', ...stat].map(k => [k, e[k]])), tonde = ['attacco', 'velocita'], piu = k => (altro[k] + PIENE[k]) * somma, pvPanca = altro.pv;
    const cambi = { pvMax: e.pvMax + Math.round(altro.pvMax * somma), pv: e.pv + Math.round(altro.pv * somma), ...Object.fromEntries(stat.map(k => [k, e[k] + (tonde.includes(k) ? Math.round(piu(k)) : piu(k))])) };
    cambia(ev, altro, { ...pulito(s), panca: 1, pvPanca, pv: 0 }, 'panchina', { resta: e.id });
    cambia(ev, e, { ...cambi, attira, unione: { con: altro.id, turni, prima } }, 'unione', { con: altro.id });
    for (const n of vivi(s.nemici)) if (n.mira === altro.id) cambia(ev, n, { mira: e.id });
    if (s.attore === e.id && s.carte?.mazzo) mescolaCarte(s, ev, e);   // ha tre carte in più
  }
  // Com'era prima della promessa, meno la parte di vita massima che le cure della Prefica gli hanno tolto nel frattempo
  function daSolo(e) {
    if (!e.unione) return {};
    const { prima } = e.unione, pvMax = Math.max(1, Math.round(prima.pvMax * e.pvMax / (e.pvMax + e.vitaTolta - prima.vitaTolta)));
    return { ...prima, pvMax, vitaTolta: prima.vitaTolta + prima.pvMax - pvMax };
  }
  function scioglie(s, ev, e) {
    if (!e.unione) return;
    const { con } = e.unione, prima = daSolo(e);
    cambia(ev, e, { ...prima, pv: Math.max(1, Math.min(prima.pvMax, Math.round(e.pv / e.pvMax * prima.pvMax))), attira: 0, unione: null }, 'divisi');
    rientra(s, ev, unita(s, con));
  }
  function rientra(s, ev, e) {
    cambia(ev, e, { panca: 0, pv: e.pvPanca, pvPanca: 0, attesa: intervallo(e) }, 'rientra');   // aspetta un turno intero, come chi si rialza
    ev.at(-1).turni = barraTurni(s);
  }
  // Quello che perde un nemico rinforza gli altri
  const spinta = n => 1 + (n.legame || 0) * G.link.attacco;
  const conLegame = s => s.nemici.some(n => D.nemici[n.tipo].link) || regolaDi(s, metaDi(s)) === 'link';
  function lega(s, ev, b, perso) {
    const altri = vivi(s.nemici).filter(n => n !== b && !n.chi);
    if (!perso || b.chi || !altri.length || !conLegame(s)) return;
    const quota = unaVita(b) * G.link.parte, tolto = (b.tolto || 0) + perso, volte = Math.floor(tolto / quota + EPS);
    b.tolto = tolto - volte * quota;
    const saliti = volte ? altri.filter(n => (n.legame || 0) < G.link.massimo) : [];
    if (saliti.length) ev.push({ tipo: 'link', id: b.id, bersagli: saliti.map(n => n.id), dati: saliti.reduce((t, n) => t + Math.min(volte, G.link.massimo - (n.legame || 0)), 0) });
    for (const n of saliti) cambia(ev, n, { legame: Math.min(G.link.massimo, (n.legame || 0) + volte) });
  }
  // I link dati da questo punto in poi li ha dati "chi", se non sono già di qualcun altro
  function firma(ev, da, chi) {
    for (const x of ev.slice(da)) if (x.tipo === 'link') x.da ??= chi.map(e => e.id);
  }
  // Ogni link dato brucia chi ha attaccato: vale dalla sua prossima mossa, quindi si conta a turno finito. Braci, spore, parate e riflessi non sono attacchi
  function scottaLink(s, ev) {
    if (!vivi(s.nemici).length) return ev;
    for (const e of vivi(s.eroi)) {
      const dati = ev.reduce((t, x) => t + (x.tipo === 'link' && x.da?.includes(e.id) ? x.dati : 0), 0), scotta = Math.min(G.link.scottaMassimo, e.scotta + dati * G.link.scotta);
      if (scotta > e.scotta) cambia(ev, e, { scotta }, 'debuff', { scotta: scotta - e.scotta, link: true });
    }
    return ev;
  }

  // Il primo lato preteso in uno scontro lascia tutti in piedi
  const graziato = (s, b, pv) => (s.bivio?.grazia && b.lato === 'eroi' ? Math.max(pv, 1) : pv);
  const puroSu = (b, danno, reazione) => Math.min(Math.max(1, Math.round(danno * conGuscio(b, reazione))), tettoColpo(b));
  function infliggi(s, b, danno, ev, { passa = false, sotto = false, ...extra } = {}) {
    if (b.pv <= 0) return;
    if (danno <= 0 && b.immune) return void ev.push({ tipo: 'immune', id: b.id });
    const prima = b.pv, puro = puroSu(b, danno, extra.reazione), { assorbito, perso, pv: resta } = extra.vero ? { assorbito: 0, perso: puro, pv: Math.max(0, b.pv - puro) } : colpito(s, b, danno, extra.critico || passa, sotto, !!extra.reazione), pv = s.scuola ? Math.max(resta, tieneInPiedi(s, b)) : graziato(s, b, resta);
    cambia(ev, b, assorbito ? { pv, scudo: b.scudo - assorbito } : { pv }, 'danno', { valore: perso, assorbito, ...extra });
    if (b.lato === 'nemici') lega(s, ev, b, prima - b.pv);
    if (b.lato === 'eroi' && parante(s)) cambiaEnergiaPropria(s, ev, parante(s), Math.round((prima - b.pv) / b.pvMax * 100) * contaConto(parante(s)), true);
    if (assorbito && b.lato === 'nemici' && !b.scudo && b.pv > 0) scudoCeduto(s, ev, b);
    if (b.pv > 0) return controllaFase(s, b, ev);
    if (b.lato === 'nemici' && b.barra < barreDi(b) && !(s.schiera && gruppo(s).barra)) return D.nemici[b.tipo].trono ? siSiede(s, ev, b) : barraDopo(s, ev, b, 'nuovaBarra');
    if (b.lato === 'eroi') {
      if (ha(s, 'secondaVita') && !s.secondaVitaUsata) {
        s.secondaVitaUsata = true;
        cura(ev, b, Math.round(b.pvMax * valore(s, 'secondaVita').vita));
        return;
      }
      const conLui = b.unione?.con;
      cambia(ev, b, { ...daSolo(b), ...pulito(s) }, 'morte');
      if (conLui) rientra(s, ev, unita(s, conLui));   // chi era in panchina prende il suo posto
      if (b === diRuolo(s, 'parata')) for (const e of s.eroi) if (e.protetto) cambia(ev, e, { protetto: 0 });
      scoraggia(s, ev);
      if (b.nonMorto && haTratto(s, 'ultimoGrido')) urla(s, ev);
      applaudi(s, F.caduta);
      return;
    }
    ev.push({ tipo: 'morte', id: b.id });
    if (b.evocato && !evocatiVivi(s)) for (const n of vivi(s.nemici)) if (segue(n, 'corte')) premia(s, ev, n);
    if (b.chi) { torna(s, ev, unita(s, b.chi)); strappa(s, ev, b); }
    if (s.carte?.di === b.id) togliCarte(s, ev);
    if (!vivi(s.nemici).some(n => D.nemici[n.tipo].capo && (!s.stampede || faTipo(n.tipo, 'prende')))) libera(s, ev);   // nella Stampede l'altro boss può essere uno che non prende nessuno
    premioNemico(s, b);
    segnaBattuto(s, b);
    if (!b.evocato) applaudi(s, F.uccisione);
    if (b.marchiato && ha(s, 'puntoMarchiato')) cambiaPunti(s, ev, valore(s, 'puntoMarchiato').punti);
    const erede = b.marchiato && haNodo(s, 'marchioEredita') && vivi(s.nemici).filter(n => !n.marchiato).sort((x, y) => y.pv - x.pv)[0];
    if (erede) cambia(ev, erede, { marchiato: D.nodi.marchioEredita.usi });
    if (brucia(b) && ha(s, 'cenere')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'cenere').cura);
    if (b.braci && ha(s, 'propagazione')) {
      const [n] = vivi(s.nemici).sort((x, y) => y.pv - x.pv);
      if (n) accendi(s, ev, n, b.braci);
    }
    if (brucia(b) && ha(s, 'esplosione')) {
      ev.push({ tipo: 'esplosione', id: b.id });
      for (const n of vivi(s.nemici)) infliggi(s, n, valore(s, 'esplosione').danno, ev, { esplosione: true });
    }
    const { scoppia } = D.nemici[b.tipo];     // cade prima di esplodere da solo: la botta la prendono i suoi
    if (scoppia) {
      ev.push({ tipo: 'esplosione', id: b.id });
      for (const n of vivi(s.nemici)) infliggi(s, n, unaVita(n) * scoppia, ev, { esplosione: true, vero: true });
    }
    if (b.calore && ha(s, 'scorie')) {
      ev.push({ tipo: 'esplosione', id: b.id });
      for (const n of vivi(s.nemici)) infliggi(s, n, valore(s, 'scorie').danno * b.calore, ev, { esplosione: true });
    }
    if (s.trono && !vivi(s.nemici).some(n => !s.stampede || (n.evocato && n.tipo === D.nemici[s.trono.tipo].trono.chi))) siRialza(s, ev);
  }

  // Quante braci restano dopo che a inizio turno se n'è spenta una
  const braciRestano = (s, n) => conPassiva(s, 'soffiaFuoco')?.cova > 0 ? n.braci : Math.max(Math.min(n.braci, tratto(s, 'braceViva', 'restano', 0)), n.braci - 1, 0);
  function accendi(s, ev, b, quante) {
    const braci = Math.min(braciMassime(s), b.braci + quante);
    if (b.pv > 0 && braci > b.braci) cambia(ev, b, { braci });
  }
  // Quante braci accende una mossa su quel nemico
  const braciDi = (s, idSkill, b) => (mossa(idSkill).braci || 0) + (idSkill === 'spargiBraci' ? nodo(s, 'spargiTante', 'piu', 0) : idSkill === 'palata' && b?.marchiato ? nodo(s, 'palataMarchio', 'piu', 0) : 0);
  const raffredda = (s, k) => k.raffredda + nodo(s, 'geloProfondo', 'raffredda', 0);
  // Danno di una skill su un bersaglio, senza critico e senza riduzioni
  // Quante ne avrà dopo quella mossa
  const braciDopo = (s, idSkill, b) => Math.min(braciMassime(s), b.braci + braciDi(s, idSkill, b));
  const benedice = s => (benediceNero(s) ? D.passive.cordoglio.benedice * piuSkill(s, 'fossa') + nodo(s, 'neroPieno', 'danno', 0) : D.skill.benedizione.benedice * piuSkill(s, 'benedizione') + nodo(s, 'benedizionePiena', 'danno', 0));
  // Una mossa che costa punti, o una ulti, che fa danni
  const forte = k => !!k.molt && !k.guadagno && !k.leggera;
  // Quanto bruciano le braci di quel nemico con una mossa che le fa bruciare subito, e che parte sono di tutto il suo danno
  const braciSubito = (s, idSkill, b) => (mossa(idSkill).soffia ? dannoBraci(s, braciDopo(s, idSkill, b)) * mossa(idSkill).soffia * (idSkill === 'fiammata' ? tratto(s, 'mantice', 'molt', 1) : 1) * (1 - resisteFuoco(b)) : 0);
  function parteBraci(s, eroe, idSkill, b) {
    const braci = braciSubito(s, idSkill, b);
    return braci && braci / (eroe.attacco * grinta(eroe) * mossa(idSkill).molt + braci);
  }
  // Con Vetro rovente quelle braci passano attraverso il vetro
  const parteRovente = (s, eroe, idSkill, b) => (b.lastre && ha(s, 'vetroRovente') ? parteBraci(s, eroe, idSkill, b) : 0);
  // Quanto moltiplica l'attacco: certe ulti crescono con i punti abilità della squadra, o con le braci accese in campo
  const braciInCampo = s => vivi(s.nemici).reduce((t, n) => t + n.braci, 0);
  const vitaPersa = e => 1 - Math.max(0, e.pv) / e.pvMax;
  const moltDi = (s, k, eroe, b) => k.molt + (k.ferito ? k.ferito * vitaPersa(eroe) : 0) + (k.perPunto ? k.perPunto * s.punti : 0) + (k.perBrace ? k.perBrace * braciInCampo(s) * conArma(eroe, 'piuBraci') * (1 - (b ? resisteFuoco(b) : 0)) : 0);
  // Una ulti con "colpi" li dà a turno, cominciando da chi ha più vita; chi cade salta il giro. Le altre colpiscono ognuno una volta
  const inGiro = bersagli => [...bersagli].sort((a, b) => b.pv - a.pv);
  function* aTurno(k, bersagli) {
    if (!k.colpi) return yield* bersagli;
    const giro = inGiro(bersagli);
    for (let i = 0, dati = 0; dati < k.colpi && vivi(giro).length; i++) if (giro[i % giro.length].pv > 0) { dati++; yield giro[i % giro.length]; }
  }
  // Quanti ne prenderebbe quel nemico, se nessuno cade prima
  function quantiColpi(s, k, b) {
    if (!k.colpi) return 1;
    const giro = inGiro(vivi(s.nemici));
    return Math.floor(k.colpi / giro.length) + (giro.findIndex(n => n.id === b.id) < k.colpi % giro.length);
  }
  function dannoSkill(s, eroe, idSkill, bersaglio, folla = vivi(s.nemici).length) {
    const k = conNodi(s, idSkill);
    if (!k.molt) return 0;
    const benedetti = (k.combinata ? coppia(s) : [eroe]).filter(e => e.benedetto).length;
    const braci = bersaglio ? braciSubito(s, idSkill, bersaglio) : 0;
    let danno = ((k.combinata ? coppia(s).reduce((t, e) => t + e.attacco * grinta(e), 0) : eroe.attacco * grinta(eroe)) * moltDi(s, k, eroe, bersaglio) + braci) * piuSkill(s, idSkill) *
      (1 + benedetti * (benedice(s) + (bersaglio?.scudo > 0 && ha(s, 'lunaPiena') ? valore(s, 'lunaPiena').bonus : 0))) *
      (k.combinata ? (1 + s.intesa * G.intesaUlti) * moltVetro(s) *
        (s.intesa >= intesaMassima(s) ? 1 + nodo(s, 'ultiIntesa', 'danno', 0) : 1) * (bersaglio && barreDi(bersaglio) > 1 && bersaglio.barra === barreDi(bersaglio) ? 1 + nodo(s, 'ultimoAtto', 'danno', 0) : 1) : protagonista(eroe) ? moltDanno(s) * (k.sola && bersaglio && barreDi(bersaglio) > 1 && bersaglio.barra === barreDi(bersaglio) ? 1 + nodo(s, 'ultimoAtto', 'danno', 0) : 1) : 1) * tifo(s);
    danno *= assolti(s, k.combinata ? coppia(s) : [eroe]) * (s.leggi?.pulito && ha(s, 'giurisprudenza') ? 1 + valore(s, 'giurisprudenza').bonus : 1);
    if ((k.combinata || k.sola) && ha(s, 'granFinale')) danno *= 1 + valore(s, 'granFinale').bonus * Math.max(0, s.favore);
    if (k.guadagno && s.bis) danno *= valore(s, 'bis').molt;
    if (!k.guadagno) danno *= 1 + (k.combinata ? coppia(s).reduce((t, e) => t + e.colpiForti, 0) / coppia(s).length : eroe.colpiForti) / 100;
    if ((k.combinata || k.sola) && s.allineati) danno *= valore(s, 'allineamento').molt;
    if (D.skill[idSkill]) danno *= conArma(eroe, 'piuPropri');
    if (D.skill[idSkill] && eroe.certo > 1 && eroe.id === s.attore) danno *= eroe.certo;
    if (idSkill === 'fiammata') danno *= 1 + nodo(s, 'fiammataForte', 'danno', 0);
    if (conMani(eroe, 'lui', idSkill)) {
      if (eroe.pv < eroe.pvMax * D.tratti.spalleMuro.soglia) danno *= 1 + tratto(s, 'spalleMuro', 'danno', 0);
      if (varia(eroe, idSkill)) danno *= 1 + nodo(s, 'varietaLui', 'danno', 0);
      danno *= 1 + nodo(s, 'colpevole', 'danno', 0) * eroe.reati;
      if (haNodo(s, 'sangueCaldo')) danno *= 1 + D.nodi.sangueCaldo.danno * Math.min(D.nodi.sangueCaldo.volte, round(s) - 1);
      if (idSkill === 'spazzata') danno *= 1 + nodo(s, 'spazzataFolla', 'danno', 0) * Math.max(0, folla - 1);
    }
    if (k.raccoglie && bersaglio) danno *= 1 + bersaglio.spore * k.raccoglie / k.molt;
    if (k.affila) danno *= 1 + k.affila * eroe.filo;
    if (k.massimo) danno *= Math.max(1, eroe.energia / k.energia);
    if (ha(s, 'ossaLeggere')) { const chi = k.combinata ? coppia(s) : [eroe]; danno *= 1 + valore(s, 'ossaLeggere').bonus * chi.filter(e => e.nonMorto).length / chi.length; }
    danno *= 1 + tratto(s, 'cattivaCompagnia', 'danno', 0) * vivi(s.eroi).filter(e => e.nonMorto).length;
    if (bersaglio?.maledetto && ha(s, 'terraSmossa')) danno *= 1 + valore(s, 'terraSmossa').bonus;
    if (eroe && eroe.scudo > 0 && ha(s, 'scudoForza')) danno *= 1 + valore(s, 'scudoForza').bonus;
    if (bersaglio) {
      if (nonSente(bersaglio, eroe)) return 0;
      if (eroe && elementoDi(eroe)) danno *= 1 - resiste(bersaglio, elementoDi(eroe));
      if (k.raffredda && ha(s, 'chocTermico')) danno *= 1 + Math.min(bersaglio.calore, raffredda(s, k)) * valore(s, 'chocTermico').bonus;
      if (bersaglio.sbilanciato && conMani(eroe, 'lei', idSkill)) danno *= G.moltSbilanciato;
      if (bersaglio.marchiato && k.moltMarchiato) danno *= k.moltMarchiato;
      if (k.pieno && bersaglio.marchiato && s.intesa >= intesaMassima(s)) danno *= k.pieno;
      if (k.suMarchiati && bersaglio.marchiato) danno *= k.suMarchiati;
      if (k.esegue && bersaglio.pv < bersaglio.pvMax * k.esegue.sotto) danno *= k.esegue.molt;
      if (bersaglio.marchiato && idSkill === 'frecciaGelida') danno *= tratto(s, 'geloVivo', 'molt', 1);
      if (idSkill === 'affondo' && bersaglio.pv >= bersaglio.pvMax) danno *= 1 + nodo(s, 'affondoPieno', 'danno', 0);
      if (bersaglio.marchiato && idSkill === 'spazzata' && ha(s, 'spazzataForte')) danno *= valore(s, 'spazzataForte').molt;
      if (bersaglio.inCarica && idSkill === 'frecciaGelida' && ha(s, 'geloCarica')) danno *= valore(s, 'geloCarica').molt;
    }
    return danno;
  }
  function dannoPrevisto(s, idSkill, b) {
    if (mossa(idSkill).conto) return b ? Math.min(Math.round(dannoConto(s) * conGuscio(b)), tettoColpo(b)) : dannoConto(s);
    const k = conNodi(s, idSkill), eroe = unita(s, k.di ?? s.attore), altro = k.con && unita(s, k.con);
    const uno = (e, b) => Math.min(Math.round(dannoSkill(s, e, idSkill, b) * riduzione(s, b, parteRovente(s, e, idSkill, b))), (b.scudo || 0) + tettoColpo(b));
    if (altro && k.colpi) {                   // si danno il cambio, un colpo a testa: a ogni nemico tocca chi è di turno quando arriva a lui
      const giro = inGiro(vivi(s.nemici)), posto = giro.findIndex(n => n.id === b.id);
      return Array.from({ length: quantiColpi(s, k, b) }, (_, i) => uno((posto + i * giro.length) % 2 ? altro : eroe, b)).reduce((t, x) => t + x, 0);
    }
    if (altro) return uno(eroe, b) + uno(altro, k.raccoglie ? { ...b, spore: 0 } : b);
    return quantiColpi(s, k, b) * uno(eroe, sfondato(k, b));
  }

  // --- Elementi e reazioni ----------------------------------------------
  const elementoDi = e => D.personaggi[e.id].elemento;
  const nonSente = (b, eroe) => !!b?.immune && b.immune === ((eroe && elementoDi(eroe)) || 'fisico');   // eroe null: un colpo di John e Jane insieme
  // Le reazioni che una mossa farebbe adesso su quei nemici, senza cambiare niente. Ognuna una volta sola per mossa, anche con più nemici.
  // colpi: danno prima di quello che il nemico toglie o aggiunge. risonanza: quella che resta dopo
  function reazioniDi(s, eroe, idSkill, bersagli) {
    const mio = eroe && elementoDi(eroe), colpiti = vivi(bersagli), per = {};
    if (!s.gilda || !mio || !mossa(idSkill).molt) return [];
    for (const n of colpiti) if (n.traccia && n.traccia !== mio) (per[Object.keys(REAZIONI).find(id => REAZIONI[id].tra.includes(mio) && REAZIONI[id].tra.includes(n.traccia))] ??= []).push(n);
    const miccia = conNodi(s, D.personaggi[eroe.id].passiva).danno || 0, catalizza = ha(s, 'catalizzatore') ? valore(s, 'catalizzatore').bonus : 0;
    const forza = eroe.attacco * piuSkill(s, idSkill) * mediaCritici(s, eroe) * (1 + miccia + catalizza) * conArma(eroe, 'piuReazioni') * tifo(s) * grinta(eroe);
    let { risonanza, ultimaReazione } = s;
    return Object.entries(per).map(([id, su]) => {
      const k = REAZIONI[id], doppia = risonanza >= RISONANZA.massimo, volte = doppia ? risonanzaDi(s).molt : 1;
      risonanza = doppia || id === ultimaReazione ? 0 : risonanza + 1;
      ultimaReazione = id;
      const presi = k.su === 'tutti' ? vivi(s.nemici) : k.su === 'tracce' ? vivi(s.nemici).filter(n => n.traccia || colpiti.includes(n)) : k.su ? su : [];
      const colpi = presi.map(n => ({ n, danno: k.molt && !k.tra.includes(n.immune) ? forza * k.molt * volte * (1 - k.tra.reduce((t, e) => t + resiste(n, e), 0) / 2) : 0 }));
      return { id, su, doppia, risonanza, colpi, turni: k.molt ? k.turni || 0 : (k.turni || 0) * volte, cura: (k.cura || 0) * volte * (1 + (s.eroi.some(e => e.pv > 0 && D.personaggi[e.id].passiva === 'radici') ? conNodi(s, 'radici').fioritura : 0)) };
    });
  }
  // Per l'interfaccia, solo quando gioca la gilda: a che punto è la Risonanza e quanto vale la reazione che arriva quando è piena
  const risonanzaDi = s => (s.gilda ? { livello: s.risonanza, massimo: RISONANZA.massimo, molt: ha(s, 'cassaArmonica') ? valore(s, 'cassaArmonica').molt : RISONANZA.molt } : null);
  // Tutte quelle di una mossa. Se la fanno in due, il secondo trova le tracce e la Risonanza che lascia il primo
  function reazioniMossa(s, idSkill, bersagli) {
    const [eroe, altro] = autoriDi(s, idSkill), prime = reazioniDi(s, eroe, idSkill, bersagli);
    if (!altro || !s.gilda) return prime;
    const { risonanza = s.risonanza, id: ultimaReazione = s.ultimaReazione } = prime.at(-1) || {}, segnati = new Map(vivi(bersagli).map(n => [n, { ...n, traccia: prime.some(r => r.su.includes(n)) && !mossa(idSkill).riaccende ? '' : elementoDi(eroe) }]));
    return [...prime, ...reazioniDi({ ...s, risonanza, ultimaReazione, nemici: s.nemici.map(n => segnati.get(n) || n) }, altro, idSkill, [...segnati.values()])];
  }
  // Per l'interfaccia: { reazione, doppia, colpi: [{ id, danno }], rogo, corrode, cura: [{ id, cura }] }. rogo: danno a ogni turno del nemico colpito. corrode: per quanti turni subisce di più
  const reazioniPreviste = (s, idSkill, bersagli) => reazioniMossa(s, idSkill, bersagli).map(r => {
    const { molt } = REAZIONI[r.id], danni = r.colpi.map(({ n, danno }) => ({ id: n.id, danno: Math.max(danno ? 1 : 0, Math.round(danno * riduzione(s, n, false, true))) }));
    return { reazione: r.id, doppia: r.doppia, risonanza: r.risonanza, colpi: molt && !r.turni ? danni : [], rogo: molt && r.turni ? danni[0].danno : 0, corrode: molt ? 0 : r.turni,
             cura: r.cura ? vivi(s.eroi).map(e => ({ id: e.id, cura: Math.min(e.pvMax - e.pv, accolta(e, Math.round(e.pvMax * r.cura))) })) : [] };
  });
  // Su chi arriva una mossa, se si sceglie quel nemico: il primo è lui. parteDi: quanto del danno prende ognuno
  const colpitiCon = (s, idSkill, b) => (mossa(idSkill).bersaglio === 'tutti' || (D.skill[idSkill] && colpisceTutti(s, idSkill)) ? vivi(s.nemici) : [b, ...(mossa(idSkill).salta ? vivi(s.nemici).filter(n => n !== b && n.traccia) : [])]);
  const parteDi = (s, k, b, bersagli) => (k.salta && b !== bersagli[0] && !radunati(s) ? k.salta : 1);
  const semina = (ev, traccia, nemici) => { for (const n of vivi(nemici)) if (!n.traccia) cambia(ev, n, { traccia }); };
  const infesta = (s, ev, k, n, barra) => { const spore = Math.min(conNodi(s, 'sporeVive').massimo, n.spore + (k.spore || 0)); if (n.pv > 0 && n.barra === barra && spore !== n.spore) cambia(ev, n, { spore }); };
  const dannoSpore = (s, n) => { const e = conPassiva(s, 'sporeVive'); return n.spore * e.attacco * D.passive.sporeVive.molt * conArma(e, 'piuSpore') * piuSkill(s, 'nube') * mediaCritici(s, e) * (1 - (n.tipo ? resiste(n, elementoDi(e)) : 0)); };
  const quantoGermoglia = (s, e) => Math.round(e.pvMax * D.skill.germogli.parte * conArma(conPassiva(s, 'radici'), 'piuCure') * piuSkill(s, 'germogli'));
  const quantoRimargina = (s, e, id) => Math.round(e.pvMax * conNodi(s, id).rimargina * conArma(conPassiva(s, 'radici'), 'piuCure') * piuSkill(s, id));
  // Dopo la reazione di un altro, Tullio colpisce subito: anche il suo colpo ha un elemento, e può reagire a sua volta
  function tuona(s, ev, eroe, su) {
    const e = conPassiva(s, 'tuono'), b = su.find(n => n.pv > 0) || vivi(s.nemici).sort((x, y) => y.pv - x.pv)[0];
    if (!e || e === eroe || e.pv <= 0 || !e.tuono || !b) return;
    const [idSkill] = D.personaggi[e.id].skill, reazioni = reazioniDi(s, e, idSkill, [b]), { barra } = b, piu = e.sovraccarico ? D.skill.sovraccarico.piu * piuSkill(s, 'sovraccarico') : 0;
    cambia(ev, e, { tuono: e.tuono - 1, sovraccarico: Math.max(0, e.sovraccarico - 1) });
    ev.push({ tipo: 'risposta', id: e.id, risposta: 'tuono', bersagli: [b.id] });
    presiDiMira(s, ev);
    colpoEroe(s, e, b, dannoFuoriTurno(s, e, D.passive.tuono.molt) * (1 + piu) * (1 - resiste(b, elementoDi(e))), ev);
    segna(ev, e, {}, b, reazioni, barra);
    reagiscono(s, ev, e, reazioni);
  }
  // Il danno delle reazioni che arriva subito a un nemico: per uno scudo conta insieme alla mossa
  const dannoReazioni = (s, idSkill, b) => (!s.gilda ? 0 : reazioniMossa(s, idSkill, colpitiCon(s, idSkill, b)).filter(r => !r.turni).flatMap(r => r.colpi).filter(c => c.n.id === b.id).reduce((t, c) => t + c.danno, 0));
  // Un nemico colpito perde la traccia che ha reagito, o prende quella di chi lo colpisce. barra: quella che aveva prima del colpo, perché con una nuova sparisce tutto
  function segna(ev, eroe, k, n, reazioni, barra) {   // chi non ha un elemento lascia quella che c'è
    if (n.pv <= 0 || n.barra !== barra || !elementoDi(eroe)) return;
    const traccia = reazioni.some(r => r.su.includes(n)) && !k.riaccende ? '' : elementoDi(eroe);
    if (traccia !== n.traccia) cambia(ev, n, { traccia });
  }
  // Dopo i colpi della mossa
  function reagiscono(s, ev, eroe, reazioni) {
    const da = ev.length;
    for (const { id, doppia, risonanza, colpi, turni, cura: parte } of reazioni) {
      Object.assign(s, { risonanza, ultimaReazione: id });
      ev.push({ tipo: 'reazione', reazione: id, id: eroe.id, bersagli: colpi.map(c => c.n.id), doppia, risonanza });
      for (const { n, danno } of colpi) {
        if (n.pv <= 0) continue;
        if (!turni) infliggi(s, n, danno, ev, { reazione: id });
        else if (danno) cambia(ev, n, { rogo: Math.max(n.rogo, Math.round(danno)), rogoTurni: turni });
        else cambia(ev, n, { corroso: Math.max(n.corroso, turni) });
      }
      if (parte) for (const e of vivi(s.eroi)) cura(ev, e, Math.round(e.pvMax * parte));
      if (ha(s, 'linfa') && vivi(s.eroi).length) cura(ev, piuFeriti(s)[0], valore(s, 'linfa').cura);
      if (ha(s, 'conduttore')) cambiaEnergiaPropria(s, ev, eroe, valore(s, 'conduttore').energia);
      if (ha(s, 'crescendo') && risonanza === RISONANZA.massimo) cambiaPunti(s, ev, valore(s, 'crescendo').punti);
    }
    firma(ev, da, [eroe]);
    for (const { su } of reazioni) tuona(s, ev, eroe, su);   // alla fine: le sue reazioni cambiano la Risonanza
  }
  const valoriReazione = id => { const k = REAZIONI[id]; return { ...k, percento: Math.round((k.molt || k.cura || k.difesa) * 100) }; };
  // Lo scudo che una mossa dà a tutti
  const quantoScuda = (s, eroe, id) => Math.round(eroe.pvMax * conNodi(s, id).scuda * conArma(eroe, 'piuScudi') * piuSkill(s, id));
  function scudaTutti(s, ev, eroe, id) {
    const scudo = quantoScuda(s, eroe, id);
    for (const e of vivi(s.eroi)) if (scudo > e.scudo) cambia(ev, e, { scudo }, 'scudo', { valore: scudo - e.scudo });
  }

  // Come dannoPrevisto, più chi colpisce insieme: per uno scudo conta tutta la mossa
  function dannoIntero(s, idSkill, b) {
    const spalla = conPassiva(s, 'fuoriTurno'), insieme = mossa(idSkill).insieme && compagno(s).pv > 0 ? dannoInsiemeA(s) : 0;
    const raffica = D.skill[idSkill]?.molt && spalla && spalla.id !== s.attore && spalla.pv > 0 && spalla.raffica ? dannoFuoriTurno(s, spalla, D.ulti.toccaAMe.moltRaffica) : 0;
    return dannoPrevisto(s, idSkill, b) + Math.round((insieme + raffica) * riduzione(s, b) + dannoFisso(s, idSkill, b));
  }
  // Con Coda di cometa le braci di Fiammata e Divampa vanno sotto allo scudo. Se però tutta la mossa basta a romperlo, lo rompe e basta.
  // "altri": quanto fa chi colpisce insieme. Restituisce la parte del danno che passa, da 0 a 1
  function parteSotto(s, eroe, idSkill, b, danno, altri) {
    return b.scudo > 0 && mossa(idSkill).soffia && ha(s, 'codaCometa') && Math.round(danno) + altri < b.scudo ? parteBraci(s, eroe, idSkill, b) : 0;
  }
  function passaSotto(s, idSkill, b) {
    const danno = dannoPrevisto(s, idSkill, b);
    return Math.round(danno * parteSotto(s, unita(s, D.ulti[idSkill]?.di ?? s.attore), idSkill, b, danno, dannoIntero(s, idSkill, b) - danno));
  }
  // L'esplosione di Big Bang che segue quella ulti, o le reazioni: non fanno mai critico
  const dannoFisso = (s, idSkill, b) => (mossa(idSkill).combinata || mossa(idSkill).sola ? dannoBigBang(s) * riduzione(s, b) : 0) + dannoReazioni(s, idSkill, b) * riduzione(s, b, false, true);
  // Una mossa che ha critCerto di probabilità in più, e quanto moltiplica un suo critico: in due vale il più basso
  const mossaCerta = (s, idSkill) => (mossa(idSkill).combinata ? !!mossa(idSkill).certo || haNodo(s, 'ultiCritica') : (!!mossa(idSkill).sola && haNodo(s, 'ultiCritica')) || !!mossa(idSkill).certo || autoriDi(s, idSkill)[0]?.certo > 0 || (!!mossa(idSkill).affila && ha(s, 'taglioDiamante') && autoriDi(s, idSkill)[0].filo >= filoMassimo(s)));
  const moltMossa = (s, idSkill, b) => Math.min(...(mossa(idSkill).combinata ? [null] : autoriDi(s, idSkill)).map(e => moltCritico(s, e, b, mossaCerta(s, idSkill))));
  // Cosa succede a uno scudo, o a chi rinasce, con quella mossa: 'rompe', 'critico' (solo se fa critico) o 'regge'; 'cade' o 'rinasce'. null se non c'è niente da dire
  function esitoColpo(s, idSkill, b) {
    const k = conNodi(s, idSkill);
    if ((!k.molt && !k.conto) || b.lato !== 'nemici' || b.pv <= 0) return null;
    const sicuro = mossaCerta(s, idSkill), pieno = dannoIntero(s, idSkill, b), certi = dannoFisso(s, idSkill, b), critico = (pieno - certi) * moltMossa(s, idSkill, b) + certi;
    if (pieno <= 0) return 'immune';
    if (passaSotto(s, idSkill, b) >= b.pv) return 'cade';
    if (b.scudo > 0 && b.dono && !k.conto) return pieno >= b.scudo + b.pv ? 'cade' : pieno >= b.scudo ? 'rompe' : null;
    if (b.scudo > 0 && !k.conto) return pieno >= b.scudo || (critico >= b.scudo && sicuro) ? 'rompe' : critico >= b.scudo ? 'critico' : 'regge';
    if (!rinasceAncora(b)) return null;
    return pieno >= b.pv ? 'cade' : b.pv - pieno < b.pvMax * sogliaRinascita(b) ? 'rinasce' : null;
  }

  // rubaTurni: quando una mossa o una ulti anticipa il turno di qualcuno, avanza lui al suo posto
  const ladro = s => vivi(s.nemici).find(n => D.nemici[n.tipo].rubaTurni);
  const ritardabile = u => u.lato !== 'nemici' || resisteRitardo(u) < 1;
  const ritardoSu = (s, idSkill, n) => (ritardoDi(s, idSkill) + (conNodi(s, idSkill).stordisce || 0) * intervallo(n)) * (1 - resisteRitardo(n));
  const ritardoDi = (s, idSkill) => (mossa(idSkill).ritardo || 0) + (idSkill === 'pugno' ? nodo(s, 'pugnoPesante', 'ritardo', 0) : idSkill === 'rintocco' ? nodo(s, 'rintoccoLungo', 'ritardo', 0) : idSkill === 'frecciaGelida' ? nodo(s, 'geloProfondo', 'ritardo', 0) : 0);
  const anticipata = (attesa, giro) => Math.max(0, attesa - giro * D.nodi.primaTu.anticipa);
  // Di quanti posti una mossa sposterebbe ognuno sulla barra dei turni: [{ id, verso, posti }]. verso: 1 indietro, −1 avanti
  function spostamentiPrevisti(s, idSkill) {
    const k = conNodi(s, idSkill), ritardo = ritardoDi(s, idSkill) || k.stordisce || 0, anticipa = k.subito || (k.benedice && haNodo(s, 'primaTu')), ruba = anticipa && ladro(s);
    if (!ritardo && !anticipa) return [];
    if (ruba) return [{ id: ruba.id, verso: -1, posti: Math.abs(postiPersi(inFila(s), ruba.id, u => (u.id !== ruba.id ? u.attesa : k.subito ? 0 : anticipata(u.attesa, u.intervallo)))) }];
    const cadono = new Set(ritardo ? bersagliValidi(s, idSkill).filter(b => dannoPrevisto(s, idSkill, b) >= b.pv).map(b => b.id) : []);
    const bersagli = bersagliValidi(s, idSkill).filter(b => !cadono.has(b.id) && (!ritardo || ritardabile(b))), insieme = k.subito || (D.ulti[idSkill] ? k.bersaglio === 'tutti' : colpisceTutti(s, idSkill));
    const fila = inFila(s).filter(u => !insieme || !cadono.has(u.id)), nuova = u => (ritardo ? u.attesa + ritardoSu(s, idSkill, unita(s, u.id)) : k.subito ? 0 : anticipata(u.attesa, u.intervallo));
    return bersagli.map(b => ({ id: b.id, verso: ritardo ? 1 : -1,
      posti: Math.abs(postiPersi(fila, b.id, u => (u.id === b.id || (insieme && bersagli.some(x => x.id === u.id)) ? nuova(u) : u.attesa))) }));
  }

  // Quello che una mossa farebbe agli alleati: [{ id, cura, scudo } oppure { id, percento }]
  function previstoAlleati(s, idSkill) {
    const k = conNodi(s, idSkill);
    if (k.curaParte) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, ...esitoCura(s, e, curaDi(s, k, e), chiCura(s, k)) }));
    if (k.scudoParte) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, cura: 0, scudo: Math.max(0, scudoDi(s, k, e) - e.scudo) }));
    if (k.curaTutti) return vivi(s.eroi).map(e => ({ id: e.id, ...esitoCura(s, e, curaVeglia(s, unita(s, s.attore)), unita(s, s.attore)) }));
    if (k.benediceTutti) return bersagliValidi(s, idSkill).filter(e => !e.nonMorto).map(e => ({ id: e.id, percento: Math.round(benedice(s) * 100) }));
    if (k.soloSe || k.copre || k.unisce) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, cura: 0, scudo: 0 }));
    if (k.benedice) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, percento: Math.round(benedice(s) * 100) }));
    if (k.rimargina) return bersagliValidi(s, idSkill).map(e => ({ id: e.id, cura: Math.min(e.pvMax - e.pv, accolta(e, quantoRimargina(s, e, idSkill))), scudo: 0 }));
    if (!k.cura) return [];
    return k.bersaglio === 'alleato' ? bersagliValidi(s, idSkill).map(e => ({ id: e.id, ...esitoCura(s, e, quantoCura(s, e)) }))
      : piuFeriti(s).map(e => ({ id: e.id, ...esitoCura(s, e, curaColpo(s, unita(s, s.attore), idSkill), unita(s, s.attore)) }));
  }

  // Patto di sangue: chi viene maledetto, e la vita che costa. Non la fa mai cadere, e lo scudo non la paga al posto suo
  const daMaledire = s => vivi(s.nemici).sort((a, b) => !!b.marchiato - !!a.marchiato || b.pv - a.pv)[0];
  const costoVita = (s, idSkill) => {
    const e = healer(s);
    return idSkill === 'benedizione' && haTratto(s, 'pattoSangue') ? Math.min(Math.round(e.pvMax * D.tratti.pattoSangue.vita), e.pv - 1) : 0;
  };
  // La Prefica maledice dei nemici, e la squadra è benedetta a modo suo. turni: senza contare il nodo
  function affattura(s, ev, eroe, nemici, turni) {
    const presi = vivi(nemici), quanti = turni + nodo(s, 'fossaProfonda', 'turni', 0);
    if (!presi.length) return;
    for (const n of presi) cambia(ev, n, { maledetto: Math.max(n.maledetto, quanti) }, 'maledetto');
    if (conPassiva(s, 'cordoglio') === eroe && eroe.pv > 0) for (const e of vivi(s.eroi)) benedici(s, ev, e);
  }
  // Un non morto che cade, con Ultimo grido
  function urla(s, ev) {
    const { ritardo, turni } = D.tratti.ultimoGrido;
    for (const n of vivi(s.nemici)) {
      cambia(ev, n, { maledetto: Math.max(n.maledetto, turni) }, 'maledetto');
      if (ritardabile(n)) { n.attesa += ritardo * (1 - resisteRitardo(n)); spostato(s, ev, 'ritardo', n); }
    }
  }
  const maledici = (ev, n) => cambia(ev, n, { maledetto: D.tratti.pattoSangue.turni }, 'maledetto');

  // Dopo una mossa o una ulti benedetta. Le risposte automatiche non consumano la Benedizione
  function consumaBenedizione(s, eroi, ev) {
    for (const e of eroi) if (e.benedetto) {
      cambia(ev, e, { benedetto: e.benedetto - 1 });
      if (ha(s, 'benedizioneEnergia')) cambiaEnergia(s, ev, valore(s, 'benedizioneEnergia').energia);
    }
  }

  // Quanto costa il prossimo errore a chi non rispetta la regola. solita: quanto costerebbe contro chi non ne ha una
  const costa = (n, solita = 1) => { const e = regolaDel(n).errore; return e ? Math.min(e.tetto, e.da + e.passo * (n.errori || 0)) : solita; };
  // Il premio di chi rispetta la regola. volte: quanto vale di più. lascia: la vita che gli resta di sicuro
  function premia(s, ev, n, { volte = 1, lascia = 0 } = {}) {
    const { premio: { parte = 0, esposto = 0, cura: riprende = 0 }, pena } = regolaDel(n), cambi = { ...(pena && n.errori && !segue(n, 'registro') && { errori: 0 }), ...(esposto && { esposto }) };
    ev.push({ tipo: 'premioRegola', id: n.id, regola: regolaDel(n).id });
    if (Object.keys(cambi).length) cambia(ev, n, cambi);
    if (riprende) for (const e of vivi(s.eroi)) cura(ev, e, Math.round(e.pvMax * riprende));
    const tolto = Math.min(n.pv - lascia, Math.round(unaVita(n) * parte * volte));
    if (tolto > 0) infliggi(s, n, tolto, ev, { vero: true, premio: true });
  }
  // Per l'interfaccia: la regola che quel nemico ha in questo scontro e a che punto è, o null se qui non vale. Le parti sono già percentuali
  // errori: quelli che pesano adesso, 0 se la regola è rispettata. tetto: con quanti smette di crescere. costa: quanto toglie il prossimo. premio: { parte, cura, esposto }, 0 quello che non c'è. Il resto cambia da regola a regola
  const cento = x => Math.round(x * 1000) / 10;
  function regolaAttiva(s, n) {
    const k = regolaDel(n), punto = n.pv > 0 && k.id && PUNTO[k.id](s, n, k);
    if (!punto) return null;
    const { parte = 0, cura = 0, esposto = 0 } = k.premio || {};
    return { id: k.id, ...contoErrori(n, k), premio: { parte: cento(parte / (n.volte || 1)), cura: cento(cura), esposto }, ...punto };
  }
  // Dove gli errori si contano sul nemico
  function contoErrori(n, { pena, errore: e }, prossimo = (n.errori || 0) + 1) {
    if (pena) return { tetto: pena.massimo, costa: cento(pena.parte * Math.min(pena.massimo, prossimo)), costaTutti: cento(pena.tutti * Math.min(pena.massimo, prossimo)) };
    const tetto = e ? Math.ceil((e.tetto - e.da) / e.passo - EPS) + 1 : 0;
    return e ? { errori: Math.min(tetto, n.errori || 0), tetto, costa: cento(costa(n)), costaMassima: cento(e.tetto) } : {};
  }
  const PUNTO = {
    corte: (s, n) => ({ errori: errori(s, n), aiutanti: evocatiVivi(s), passa: cento(evocatiVivi(s) ? D.nemici[n.tipo].riduzioneConEvocati : 1) }),
    calore: (s, n, k) => ({ errori: errori(s, n), calore: n.calore, da: k.da, massimo: G.caloreMassimo, passa: cento(n.esposto ? 1 : k.scorza || 1) }),
    pubblico: (s, n, k) => (!conPubblico(s) ? null : { errori: errori(s, n), ...contoErrori(n, k, Math.max(1, -s.favore)), favore: s.favore, massimo: F.massimo, passa: cento(k.passa ? k.passa[s.favore + F.massimo] : 1) }),
    registro: (s, n) => ({ errori: errori(s, n), scritti: scrittiDa(s, n) }),
    vetro: (s, n) => ({ lastre: n.lastre, massimo: lastreMassime(n), pulito: !n.sporco }),
    luce: (s, n) => ({ scudo: n.scudo, massimo: scudoMassimo(s, n) }),
    posa: (s, n, k) => ({ posa: !!n.posa, risposto: !!n.risposto, pulito: !n.sporco, lieve: cento(k.lieve), trucca: k.trucca }),
    leggi: (s, n) => s.leggi && { errori: Math.max(0, ...vivi(s.eroi).map(e => e.reati)), tetto: L.reati, costa: valoriLeggi(s).percento, puliti: s.leggi.serie, servono: serieAssolta(s), infranta: s.leggi.infranta, assolti: !!n.scoperto, colpo: cento(parteColpo(n) / (n.volte || 1)) },
    presi: (s, n, k) => ({ errori: n.radici || 0, tetto: k.massimo, costa: cento(k.linfa * Math.min(k.massimo, (n.radici || 0) + 1)), costaMassima: cento(k.linfa * k.massimo), entro: k.entro, strappi: n.strappi || 0, volte: k.volte,
      presi: vivi(s.nemici).filter(x => x.chi && x.da === n.id).map(x => ({ id: x.id, chi: x.chi, presto: x.turni <= k.entro })) }),
    debiti: (s, n, k) => {
      if (!riscuoteQui(s, n)) return null;
      const m = pattiDi(s), q = pagati(s), forza = conDebiti(s, q);
      return { errori: q, tetto: m.massimo, costa: cento(k.interessi * Math.min(m.massimo, q + 1)), costaMassima: cento(k.interessi * m.massimo), interessi: cento(k.interessi * q), danno: cento(forza - 1), calma: cento(k.calma), dopo: s.piano < pianiDi(s.regione).length };
    },
    lati: (s, n, k) => {
      if (!s.bivio || !n.lati) return null;
      const { peso, serie = 0, pretese } = s.bivio, indietro = Math.max(...peso), volte = x => cento(k.premio.parte * x);
      return { errori: indietro, tetto: k.pretende, costa: cento(piuLato(s, k.pretende) - 1), lato: indietro ? peso.indexOf(indietro) : null, comanda: comanda(n), grazia: !pretese, serie, premio: { parte: volte(Math.min(k.massimo, serie + 1) - 1), massimo: volte(k.massimo - 1), cura: 0, esposto: 0 } };
    },
  };
  // Il registro del becchino: chi c'è dentro ed è in piedi, e chi ci può ancora finire
  const scrittiDa = (s, n) => (n.scritti || []).filter(id => unita(s, id)?.pv > 0);
  const daScrivere = (s, n) => vivi(s.eroi).filter(e => !n.scritti.includes(e.id));
  const siSente = k => !k.guadagno;           // una mossa che costa punti, o una ulti
  const zitto = e => !e.ultima || !siSente(mossa(e.ultima));   // la sua ultima mossa era un attacco base, o non ne ha ancora fatte: il becchino scrive prima loro
  function scrive(s, ev, n, quanti) {
    const tra = daScrivere(s, n), chi = [];
    while (tra.length && chi.length < quanti) {
      const zitti = tra.filter(zitto), [e] = zitti.length ? zitti.splice(Math.floor(casuale(s) * zitti.length), 1) : tra.slice(Math.floor(casuale(s) * tra.length));
      tra.splice(tra.indexOf(e), 1);
      chi.push(e.id);
    }
    cambia(ev, n, { scritti: [...scrittiDa(s, n), ...chi] }, 'scritto', { chi });
  }
  // Chi era nel registro ha mosso: se si è fatto sentire il nome si cancella e a pagare è chi l'ha scritto, altrimenti è un errore
  function leggeRegistro(s, ev, autori, k) {
    for (const n of vivi(s.nemici)) if (segue(n, 'registro')) for (const e of autori) {
      if (n.pv <= 0 || e.pv <= 0 || !n.scritti?.includes(e.id)) continue;
      const giusto = siSente(k), scritti = n.scritti.filter(id => id !== e.id);
      cambia(ev, n, { scritti, ...(!giusto && { errori: Math.min(regolaDel(n).pena.massimo, (n.errori || 0) + 1) }) }, 'cancellato', { chi: e.id, giusto });
      if (giusto) premia(s, ev, n);
    }
  }
  // I premi che quella mossa farebbe scattare di sicuro: [{ id, regola, danno, cade, cura }]. danno: quanto toglie in più a chi ha la regola. cade: con la mossa e il premio non gli resta altro. cura: rotto lo scudo resta con poca vita, e prima del premio si cura
  function premioPrevisto(s, idSkill, bersagli) {
    const k = conNodi(s, idSkill), muore = b => bersagli.includes(b) && dannoPrevisto(s, idSkill, b) >= b.pv + (b.scudo || 0), certo = !!k.molt && mossaCerta(s, idSkill);
    const scatta = {
      calore: (n, { da }) => bersagli.includes(n) && k.raffredda && n.calore >= da && !muore(n),
      luce: n => bersagli.includes(n) && esitoColpo(s, idSkill, n) === 'rompe',
      vetro: n => bersagli.includes(n) && certo && n.lastre > 0 && n.lastre <= quantiColpi(s, k, n) && !n.sporco && !rimbalzo(s, idSkill, [n]).length,
      corte: n => { const suoi = vivi(s.nemici).filter(x => x.evocato); return !muore(n) && suoi.length > 0 && suoi.every(muore); },
      registro: n => siSente(k) && !muore(n) && autoriDi(s, idSkill).some(e => n.scritti.includes(e.id)),
      presi: (n, { volte, entro }) => (n.strappi || 0) < volte && bersagli.some(b => b.chi && b.da === n.id && b.turni <= entro && muore(b)),
    };
    if (!k.molt && !k.conto && !vivi(s.nemici).some(n => segue(n, 'registro'))) return [];
    return vivi(s.nemici).filter(n => scatta[regolaDel(n).id]?.(n, regolaDel(n))).map(n => {
      const { id: regola, premio: { parte = 0 } } = regolaDel(n), tolto = bersagli.includes(n) ? Math.max(0, dannoPrevisto(s, idSkill, n) - (n.scudo || 0)) : 0, resta = n.pv - tolto, cura = regola === 'luce' && resta > 0 && resta < n.pvMax * sogliaRinascita(n) && rinasceAncora(n), danno = Math.min((cura ? unaVita(n) * G.rinascita.a : resta) - (regola === 'presi'), Math.round(unaVita(n) * parte) * (regola === 'registro' ? autoriDi(s, idSkill).filter(e => n.scritti.includes(e.id)).length : 1), tettoColpo(n));
      return { id: n.id, regola, parte, danno: Math.max(0, danno), cade: !cura && tolto + danno >= n.pv && !altraBarra(s, n), ...(cura && { cura }) };
    }).filter(x => x.danno || !x.parte).map(({ parte, ...x }) => x);
  }
  // Il vetro o lo scudo caduti senza errori: il premio arriva a mossa finita
  function crollano(s, ev) {
    for (const n of vivi(s.nemici)) if (n.crolla) { n.crolla = false; premia(s, ev, n); }
  }
  // Rompe il vetro di un nemico. Senza più vetro resta esposto
  function rompi(s, ev, n, quante) {
    const rotte = Math.min(n.lastre, quante);
    if (!rotte || n.pv <= 0) return;
    const lastre = n.lastre - rotte;
    if (!lastre && segue(n, 'vetro')) { n.crolla = !n.sporco; n.sporco = false; }
    cambia(ev, n, { lastre, ...(!lastre && { esposto: ha(s, 'puntoDebole') ? valore(s, 'puntoDebole').turni : 1 }) }, 'vetroRotto', { rotte });
    if (!lastre && conPassiva(s, 'soffiaFuoco')) accendi(s, ev, n, nodo(s, 'crepaCalda', 'piu', 0));
    if (ha(s, 'luceRiflessa')) cambiaEnergia(s, ev, rotte * valore(s, 'luceRiflessa').energia);
    if (ha(s, 'vetroSoffiato') && healer(s)) {
      const [e] = [...vivi(s.eroi)].sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax), scudo = Math.min(massimoScudo(s), e.scudo + Math.round(rotte * massimoScudo(s) * valore(s, 'vetroSoffiato').parte));
      if (scudo > e.scudo) cambia(ev, e, { scudo }, 'scudo', { valore: scudo - e.scudo });
    }
    if (ha(s, 'pioggiaSchegge')) for (const x of vivi(s.nemici)) if (x !== n) infliggi(s, x, rotte * valore(s, 'pioggiaSchegge').danno, ev, { esplosione: true });
  }

  // Le schegge tornano a chi colpisce il vetro con una mossa che costa punti o con una ulti: quanto fanno male, prima di colpire
  function rimbalzo(s, idSkill, bersagli) {
    const k = conNodi(s, idSkill), ulti = !!D.ulti[idSkill];
    if (!k.molt || !(ulti || costoDi(s, idSkill)) || (ulti && !k.di && ha(s, 'cattedrale')) || !conVetro(bersagli).length) return [];
    const parte = Math.max(...conVetro(bersagli).map(b => costa(b, G.corazza.rimbalzo)));
    return vivi(autoriDi(s, idSkill)).map(e => ({ id: e.id, danno: Math.min(Math.round(e.pvMax * parte), e.pv + e.scudo - 1) })).filter(x => x.danno > 0);
  }
  // Chi si brucerebbe, e quanto, se la mossa non rompe lo scudo di uno di questi nemici
  function riverberoPrevisto(s, idSkill, bersagli) {
    if (!forte(mossa(idSkill))) return [];
    return riverbero(s, Math.max(0, ...bersagli.filter(b => ['regge', 'critico'].includes(esitoColpo(s, idSkill, b))).map(b => costa(b, D.nemici[b.tipo].riverbero || 0))));
  }
  const conVetro = bersagli => bersagli.filter(b => b.lastre && b.pv > 0), vetriDi = bersagli => conVetro(bersagli).map(n => ({ n, faseDue: n.faseDue }));
  function rimbalza(s, ev, colpi, vetri) {   // vetri: chi ne aveva addosso prima della mossa. Se intanto ha cambiato fase quello che ha adesso è nuovo
    if (colpi.length) ev.push({ tipo: 'rimbalzo', bersagli: colpi.map(x => x.id) });
    if (colpi.length) for (const { n, faseDue } of vetri) if (n.pv > 0 && segue(n, 'vetro')) cambia(ev, n, { errori: (n.errori || 0) + 1, sporco: n.lastre > 0 && n.faseDue === faseDue, crolla: false });
    for (const { id, danno } of colpi) infliggi(s, unita(s, id), danno, ev, { schegge: true });
  }

  // Il primo critico di John su ogni nemico lo sbilancia, il primo di Jane lo marchia. aperto: chi l'ha già fatto su quel nemico
  function primoCritico(s, ev, eroe, b) {
    const [id, stato] = { lui: ['criticoSbilancia', 'sbilanciato'], lei: ['criticoMarchia', 'marchiato'] }[eroe.id] || [], aperto = b.aperto || [];
    if (!id || !haNodo(s, id) || b.pv <= 0 || aperto.includes(eroe.id)) return;
    cambia(ev, b, { aperto: [...aperto, eroe.id], [stato]: Math.max(b[stato], D.nodi[id][stato]), ...(stato === 'sbilanciato' && b.provoca && { provoca: 0 }) });
  }
  const indole = n => D.nemici[n.tipo]?.indole || 'neutro';
  // Blood Curse: quello che un colpo lascia addosso, diviso nei prossimi turni del nemico. Ogni colpo è una maledizione a sé, che dura sempre tutti i suoi turni
  function maledizioneSangue(s, ev, b, danno) {
    const { parte, dura } = conNodi(s, 'bloodCurse').sangue;
    if (b.pv <= 0 || !(danno > 0) || indole(b) === 'oscuro' || !vivi(s.eroi).some(e => e.maleficio)) return;
    cambia(ev, b, { sangue: Array.from({ length: dura }, (_, i) => Math.round((b.sangue?.[i] || 0) + danno * parte / dura)) });
  }
  // stesso: il nemico è ancora sulla barra di vita che è stata colpita, e ci si può ancora sanguinare
  function effettoCritico(s, ev, eroe, b, danno, stesso) {
    const k = D.effettiCritici.lista[eroe.effetto], piu = ha(s, 'copioneNuovo') ? valore(s, 'copioneNuovo').molt : 1;
    if (eroe.effetto === 'ferita' && stesso && b.pv > 0) cambia(ev, b, { ferita: b.ferita + Math.round(danno * k.parte * piu) });
    if (eroe.effetto === 'eco') {
      const [altro] = vivi(s.nemici).filter(n => n !== b && !n.scudo).sort((x, y) => x.pv - y.pv);
      if (altro) infliggi(s, altro, danno * k.parte * piu, ev, { eco: true, passa: true });
    }
    if (eroe.effetto === 'struccante') {
      const e = piuTruccato(s);
      strucca(ev, e, k.strati);
      cura(ev, e, Math.round(e.pvMax * k.cura * piu));
    }
  }
  function colpoEroe(s, eroe, b, danno, ev, incendia = false, sicuro = false, idSkill = null) {   // sicuro: è un critico di certo. idSkill: solo per le mosse. Dice se è stato un critico
    if (nonSente(b, eroe)) danno = 0;
    const da = ev.length;
    const critico = sicuro || (s.conti ? segnaCritico(s, eroe, b) : casuale(s) < probCritico(s, eroe, b)), molt = moltCritico(s, eroe, b, sicuro);   // prima del colpo, che può marchiare
    if (incendia || (critico && ha(s, 'incendio'))) cambia(ev, b, { fuoco: G.fuocoDurata });
    if (critico && ha(s, 'criticoEnergia')) cambiaEnergia(s, ev, valore(s, 'criticoEnergia').energia);
    const { pv, faseDue, barra } = b;
    const pieno = danno * (critico ? molt : 1), passa = idSkill && !critico ? parteRovente(s, eroe, idSkill, b) : 0;
    const sotto = idSkill ? parteSotto(s, eroe, idSkill, b, pieno * riduzione(s, b, critico || passa), dannoIntero(s, idSkill, b) - dannoPrevisto(s, idSkill, b)) : 0;
    infliggi(s, b, pieno, ev, { critico, passa, sotto });
    if (b.barra === barra) maledizioneSangue(s, ev, b, pieno);
    if (critico && b.faseDue === faseDue) rompi(s, ev, b, 1);   // cambiando fase il vetro è appena tornato intero
    if (critico && eroe) {
      primoCritico(s, ev, eroe, b);
      effettoCritico(s, ev, eroe, b, danno * molt, b.faseDue === faseDue && b.barra === barra);
    }
    if (ha(s, 'colpoDiScena') && pv - b.pv >= b.pvMax * valore(s, 'colpoDiScena').parte - EPS) applaudi(s, valore(s, 'colpoDiScena').favore);
    firma(ev, da, eroe ? [eroe] : coppia(s));
    return critico;
  }

  // Con Punto di rottura i colpi della ulti di John e Jane hanno critCerto di probabilità di critico in più, e chi li prende resta esposto fino al suo turno
  function colpoUlti(s, eroe, b, danno, ev, incendia = false, certo = false, idSkill = null) {
    const infrange = haNodo(s, 'ultiCritica');
    colpoEroe(s, eroe, b, danno, ev, incendia, infrange || certo, idSkill);
    if (infrange) infrangi(s, ev, b);
  }
  function infrangi(s, ev, b) {
    const { espone } = D.nodi.ultiCritica;
    if (b.pv > 0 && !b.lastre && !b.scudo && b.esposto < espone) cambia(ev, b, { esposto: espone }, 'infranto');
  }
  // Big Bang: ogni ulti di John e Jane finisce con un'esplosione su tutti i nemici
  const dannoBigBang = s => coppia(s).reduce((t, e) => t + e.attacco * grinta(e), 0) * nodo(s, 'ultiForte', 'molt', 0) * moltDanno(s) * tifo(s);
  function bigBang(s, ev) {
    const colpiti = vivi(s.nemici);
    if (!haNodo(s, 'ultiForte') || !colpiti.length) return;
    const danno = dannoBigBang(s);
    ev.push({ tipo: 'bigBang', bersagli: colpiti.map(n => n.id) });
    for (const n of colpiti) infliggi(s, n, danno, ev, { esplosione: true });
  }

  // --- Attacchi fuori turno ---------------------------------------------
  // Quelli della spalla: la risposta a chi colpisce il compagno e i colpi della sua ulti. Con Agguato hanno critCerto di probabilità di critico in più
  const dannoFuoriTurno = (s, e, molt) => e.attacco * molt * conArma(e, 'piuFuori') * tifo(s) * grinta(e) * (s.leggi && !s.leggi.infranta && ha(s, 'scorta') ? 1 + valore(s, 'scorta').bonus : 1);
  function attaccaFuoriTurno(s, ev, e, b, molt, risposta) {
    const da = ev.length;
    ev.push({ tipo: 'risposta', id: e.id, risposta, bersagli: [b.id] });
    const danno = dannoFuoriTurno(s, e, molt), sicuro = e.agguato > 0, altri = vivi(s.nemici).filter(n => n !== b), { faseDue } = b;
    if (sicuro) cambia(ev, e, { agguato: e.agguato - 1 });
    if (colpoEroe(s, e, b, danno, ev, false, sicuro)) {
      if (ha(s, 'taglioNetto') && b.faseDue === faseDue) rompi(s, ev, b, valore(s, 'taglioNetto').lastre);
      cambiaEnergiaPropria(s, ev, e, nodo(s, 'ribalta', 'energia', 0));
    }
    if (ha(s, 'lameLarghe')) for (const n of altri) infliggi(s, n, danno * valore(s, 'lameLarghe').molt, ev);
    firma(ev, da, [e]);
    if (ha(s, 'tempismo')) cambiaEnergia(s, ev, valore(s, 'tempismo').energia);
    if (ha(s, 'quinta')) strucca(ev, piuTruccato(s), valore(s, 'quinta').strati);
    if (haNodo(s, 'difesaUfficio') && reo(s).reati) cambia(ev, reo(s), { reati: reo(s).reati - D.nodi.difesaUfficio.reati });
    curaTratto(s, ev, e, 'lamaAssetata');
    if (haTratto(s, 'passoSvelto') && e.id !== s.attore) {
      const ruba = ladro(s), chi = ruba || e;    // anche questo anticipo se lo prende chi dirige lo spettacolo
      chi.attesa = Math.max(0, chi.attesa - intervallo(chi) * D.tratti.passoSvelto.anticipa);
      spostato(s, ev, ruba ? 'turnoRubato' : 'anticipo', chi);
    }
    if (ha(s, 'tiCopro') && compagno(s).pv > 0) cura(ev, compagno(s), valore(s, 'tiCopro').cura);
  }
  // La spalla risponderà a un colpo su questi bersagli? Vale prima che il colpo arrivi
  const risponde = (s, colpiti) => { const e = conPassiva(s, 'fuoriTurno'); return !!e && e.pv > 0 && (e.vigila > 0 || (e.fuoriTurno > 0 && (haTratto(s, 'nessunoSolo') || colpiti.includes(compagno(s))))); };
  const dopoRisposta = e => (e.vigila > 0 ? { vigila: e.vigila - 1 } : { fuoriTurno: e.fuoriTurno - 1 });   // Nessuno passa si consuma prima di Fuori turno
  const smorza = s => difende(s, 'agguato', D.personaggi[compagno(s).id].ruolo === 'tank' ? nodo(s, 'spallaDura', 'smorza', D.skill.agguato.smorza) : D.skill.agguato.smorza);
  // Quanto resta di un attacco nemico con Agguato e con Schiena contro schiena
  const smorzato = (s, colpiti) => (risponde(s, colpiti) && conPassiva(s, 'fuoriTurno').agguato ? 1 - smorza(s) : 1) * (inDifesa(s) ? D.ulti.schiena.parte : 1);
  // Il colpo del compagno in Uno-due: il suo attacco base, senza benedizioni e senza guadagnare nulla
  function dannoInsiemeA(s) {
    const c = compagno(s), k = D.skill[D.personaggi[c.id].skill[0]], { insieme, insiemeSenza } = D.skill.unoDue;
    return c.attacco * grinta(c) * k.molt * piuSkill(s, D.personaggi[c.id].skill[0]) * (protagonista(c) ? insiemeSenza * moltDanno(s) : insieme) * tifo(s) * (1 + nodo(s, 'insiemeForte', 'danno', 0)) * (1 + (ha(s, 'gemelli') ? valore(s, 'gemelli').bonus : 0));
  }

  // --- Leggi -------------------------------------------------------------
  // s.leggi: null dove non ce ne sono. attive e prossime: quelle di questo round e del prossimo. infranta: in questo round qualcuno ne ha già infranta una. serie: round puliti di fila.
  // pulito: lo era quello prima. conta: quante mosse di ogni tipo in questo round. ultimi: chi ha colpito l'ultima mossa. appelli: infrazioni che non contano ancora
  const L = G.leggi;
  const contraria = s => vivi(s.nemici).some(n => D.nemici[n.tipo].contraria);
  const legislatore = s => vivi(s.nemici).find(n => D.nemici[n.tipo].leggi);
  // Chi fa delle leggi la sua regola: davanti a lui quante condanne per round tolgono vita ha un tetto, e quanta ne tolgono lo dice lui
  const conRegolaLeggi = s => vivi(s.nemici).filter(n => segue(n, 'leggi'));
  function parteCondanna(s) {
    const sue = conRegolaLeggi(s).map(n => regolaDel(n).condanna ?? L.condanna.vita);
    return sue.length ? Math.max(...sue) : L.condanna.vita;
  }
  const moltCondanna = s => (ha(s, 'cauzioneLieve') ? valore(s, 'cauzioneLieve').molt : 1);
  const conLeggi = s => !!pianoAttuale(s).leggi || contraria(s) || !!legislatore(s);
  const serieAssolta = s => (ha(s, 'buonaCondotta') ? valore(s, 'buonaCondotta').round : L.serie);
  // Il tipo di una mossa, con il nome della legge che la vieterebbe
  const tipoMossa = id => (!D.skill[id] ? 'silenzio' : D.skill[id].guadagno ? 'ozio' : D.skill[id].bersaglio === 'alleato' ? 'omerta' : 'austerita');
  const attacca = k => !!k.molt || !!k.braci || !!k.conto;
  // Chi la vieta per ripicca sceglie il tipo più usato nel round, mai lo stesso due volte di fila
  function piuUsata(s) {
    const { conta, attive } = s.leggi, [tipo] = Object.keys(conta).filter(l => !attive.includes(l)).sort((a, b) => conta[b] - conta[a]);
    return tipo ?? (attive.includes('ozio') ? 'austerita' : 'ozio');
  }
  const leggiProssime = s => (contraria(s) ? [piuUsata(s)] : s.leggi.prossime);
  function estraiLeggi(s) {
    const n = legislatore(s), folla = vivi(s.nemici).length > 1;
    const tutte = n ? D.nemici[n.tipo].leggi[n.barra - 1] : (pianoAttuale(s).leggi || []).filter(l => folla || !L.elenco[l].stesso).map(l => [l]);
    const nuove = tutte.filter(l => l.join() !== s.leggi.attive.join()), lista = nuove.length ? nuove : tutte;
    return lista.length ? [...lista[Math.floor(casuale(s) * lista.length)]] : [];
  }
  function iniziaLeggi(s) {
    s.leggi = null;
    if (!conLeggi(s)) return;
    s.leggi = { attive: [], prossime: [], infranta: false, serie: 0, pulito: false, conta: {}, ultimi: [], appelli: ha(s, 'appello') ? valore(s, 'appello').volte : 0 };
    if (contraria(s)) return;                 // il primo round è libero: non c'è ancora niente da vietare
    s.leggi.attive = estraiLeggi(s);
    s.leggi.prossime = estraiLeggi(s);
  }
  // Entra in vigore la prossima legge
  function promulga(s, ev) {
    s.leggi.attive = leggiProssime(s);
    s.leggi.conta = {};
    s.leggi.prossime = contraria(s) ? [] : estraiLeggi(s);
    ev.push({ tipo: 'legge', attive: [...s.leggi.attive], prossime: leggiProssime(s) });
    if (ha(s, 'carteAccese')) for (const n of vivi(s.nemici)) accendi(s, ev, n, valore(s, 'carteAccese').braci);
  }
  function nuovoRound(s, ev) {
    const { leggi } = s;
    if (leggi.attive.length) {
      leggi.pulito = !leggi.infranta;
      leggi.serie = leggi.pulito ? leggi.serie + 1 : 0;
      if (leggi.pulito && ha(s, 'multa')) cambiaEnergia(s, ev, valore(s, 'multa').energia);
    }
    leggi.infranta = false;
    leggi.condannati = 0;
    for (const n of vivi(s.nemici)) if (segue(n, 'leggi') && regolaDel(n).toga) cambia(ev, n, { scoperto: +(leggi.serie >= serieAssolta(s)) });
    if (leggi.serie >= serieAssolta(s)) {
      leggi.serie = 0;
      ev.push({ tipo: 'assoluzione', chi: vivi(s.eroi).map(e => e.id) });
      for (const e of vivi(s.eroi)) cambia(ev, e, { assolto: ha(s, 'amnistia') ? valore(s, 'amnistia').colpi : 1, ...(vivi(s.nemici).some(n => segue(n, 'leggi')) && { reati: 0 }) });
      for (const n of vivi(s.nemici)) if (segue(n, 'leggi')) premia(s, ev, n, { lascia: 1 });
    }
    promulga(s, ev);
  }
  // Quella legge vieta quella mossa? b: il bersaglio, serve solo per certe leggi e certi nodi
  function vieta(s, legge, idSkill, b) {
    const x = L.elenco[legge], k = mossa(idSkill), eUlti = !D.skill[idSkill];
    if (s.nodi.some(n => D.nodi[n].mossa === idSkill && (D.nodi[n].grave ? b && grave(b) : D.nodi[n].legge === legge))) return false;
    if (x.costo) return !eUlti && costoDi(s, idSkill) > 0;
    if (x.base) return !!k.guadagno;
    if (x.ulti) return eUlti;
    if (x.alleati) return ['alleato', 'party', 'coppia', 'se'].includes(k.bersaglio);
    if (x.turni) return (!k.guadagno && ritardoDi(s, idSkill) > 0) || !!conNodi(s, idSkill).stordisce || !!k.subito || (!!k.benedice && haNodo(s, 'primaTu'));
    const nemici = vivi(s.nemici), presi = k.bersaglio === 'tutti' || (!eUlti && colpisceTutti(s, idSkill)) ? nemici : [b];
    return nemici.length > 1 && attacca(k) && presi.some(n => n && (eUlti || !n.provoca) && s.leggi.ultimi.includes(n.id));   // chi provoca non conta: con una skill non c'è altra scelta che colpire lui
  }
  // Le leggi che quella mossa infrange su quel bersaglio, [] se è permessa. L'attacco base di chi non ha altro è sempre permesso
  function infrante(s, idSkill, b = null) {
    const rotte = s.leggi ? s.leggi.attive.filter(l => vieta(s, l, idSkill, b)) : [];
    return rotte.length && D.skill[idSkill]?.guadagno && senzaScelta(s) ? [] : rotte;
  }
  const senzaScelta = s => s.fase === 'azione' && mosseEroe(unita(s, s.attore)).every(id => bloccoMossa(s, id) || bersagliValidi(s, id).every(b => s.leggi.attive.some(l => vieta(s, l, id, b))));
  // Le leggi che infrange su qualunque bersaglio: la mossa è vietata del tutto
  function vietata(s, idSkill) {
    const casi = bersagliValidi(s, idSkill).map(b => infrante(s, idSkill, b));
    return casi.length && casi.every(l => l.length) ? casi[0] : [];
  }
  // Quanta vita perderebbe ognuno per una condanna: [{ id, danno }]. Non fa mai cadere
  function condannaPrevista(s, colpevoli) {
    const parte = parteCondanna(s) * moltCondanna(s), spalle = haNodo(s, 'spalleLarghe') && conPassiva(s, 'spigoli'), tolti = new Map();
    const toglie = (e, quanto) => tolti.set(e, (tolti.get(e) || 0) + quanto);
    if (s.leggi.appelli || (L.tetto && s.leggi.condannati >= L.tetto && conRegolaLeggi(s).length)) return [];   // in un round davanti a chi ne fa la sua regola solo le prime condanne tolgono vita
    for (const e of vivi(colpevoli)) {
      const sua = spalle && spalle !== e && spalle.pv > 0 ? D.nodi.spalleLarghe.parte : 0;
      toglie(e, e.pvMax * parte * (1 - sua));
      if (sua) toglie(spalle, e.pvMax * parte * sua);
    }
    return [...tolti].map(([e, n]) => ({ id: e.id, danno: Math.min(Math.round(n), e.pv - 1) })).filter(x => x.danno > 0);
  }
  function condanna(s, ev, colpevoli, leggi) {
    const chi = vivi(colpevoli);
    if (!chi.length || !vivi(s.nemici).length) return;   // una mossa che chiude lo scontro non la giudica più nessuno
    if (s.leggi.appelli) {
      s.leggi.appelli--;
      ev.push({ tipo: 'appello', chi: chi.map(e => e.id), leggi });
      return;
    }
    const colpi = condannaPrevista(s, chi);
    s.leggi.infranta = true;
    s.leggi.condannati = (s.leggi.condannati || 0) + 1;
    ev.push({ tipo: 'condanna', chi: chi.map(e => e.id), leggi });
    for (const { id, danno } of colpi) infliggi(s, unita(s, id), danno, ev, { vero: true, condanna: true });
    for (const e of chi) {
      cambiaEnergiaPropria(s, ev, e, -Math.min(e.energia, L.condanna.energia));
      cambia(ev, e, { reati: Math.min(L.reati, e.reati + 1) });
    }
    if (chi.some(protagonista)) cambiaEnergia(s, ev, -Math.min(solitario(s)?.energia ?? s.energia, L.condanna.energia));
  }
  // Una mossa è stata scelta: conta per chi vieta la più usata, e per chi non si può colpire due volte
  function segnaMossa(s, idSkill, bersagli) {
    const tipo = tipoMossa(idSkill);
    s.leggi.conta[tipo] = (s.leggi.conta[tipo] || 0) + 1;
    s.leggi.ultimi = attacca(mossa(idSkill)) ? bersagli.map(b => b.id) : [];
  }
  const assolti = (s, eroi) => 1 + eroi.filter(e => e.assolto).length / eroi.length * (L.assolto + nodo(s, 'assoluzionePiena', 'danno', 0));
  function consumaAssoluzione(ev, eroi) {
    for (const e of eroi) if (e.assolto) cambia(ev, e, { assolto: e.assolto - 1 });
  }
  const reatiDopo = (b, a) => (a.accusa ? Math.min(L.reati, b.reati + a.accusa) : a.perReato || a.parteReato ? 0 : b.reati);
  const reo = s => [...s.eroi].sort((a, b) => (b.pv > 0) - (a.pv > 0) || b.reati - a.reati || a.pv / a.pvMax - b.pv / b.pvMax)[0];
  const valoriLeggi = s => ({ percento: Math.round((s ? parteCondanna(s) * moltCondanna(s) : L.condanna.vita) * 100), energia: L.condanna.energia, reati: L.reati, serie: s ? serieAssolta(s) : L.serie, percentoAssolto: Math.round((L.assolto + (s ? nodo(s, 'assoluzionePiena', 'danno', 0) : 0)) * 100) });

  // --- Azioni del party --------------------------------------------------
  // Restituisce il motivo per cui la skill non si può usare (una chiave di TESTI.motivi), oppure null
  // I punti abilità che servono per una mossa, con i nodi sbloccati
  const costoDi = (s, idSkill) => D.nodi[nodoDi(s, idSkill)]?.costoPunti ?? D.skill[idSkill].costo;
  // soloLecite: quando Auto cerca una mossa che non infrange niente
  const blocco = (s, idSkill) => bloccoMossa(s, idSkill) ?? (s.soloLecite && vietata(s, idSkill).length ? 'legge' : null);
  const bloccoMossa = (s, idSkill) => motivoMossa(s, idSkill) ?? (s.carte?.mazzo && s.carte.mazzo.scelta !== idSkill ? 'coperta' : null);
  const motivoMossa = (s, idSkill) => motivoDaSolo(s, idSkill) ?? (permessa(s, idSkill) ? null : 'lezione');
  function motivoDaSolo(s, idSkill) {
    const k = conNodi(s, idSkill), eroe = unita(s, s.attore);
    if (s.fase !== 'azione' || !mosseEroe(eroe).includes(idSkill)) return 'turno';
    if (k.pausa && eroe.ultima === idSkill) return 'riposo';
    if (costoDi(s, idSkill) > s.punti) return 'punti';
    if (k.bersaglio === 'alleato' && !bersagliValidi(s, idSkill).length) return k.soloSe || k.copre ? 'attivo' : 'alleato';
    return null;
  }
  const giaSubito = (s, e) => (e.id === s.attore ? e.ancora > 0 : e.attesa <= EPS);   // tocca già a lui
  // Promessa mantenuta arriva subito, ma si lancia dal turno dopo della guida: in quello del lancio i turni della promessa sono ancora tutti
  const appenaUnita = s => coppia(s).some(e => e.unione?.turni === D.ulti[ultiPortata(s)].unisce);
  const bloccoUlti = (s, id) => bloccoUltiDaSolo(s, id) ?? (permessa(s, id) ? null : 'lezione');
  function bloccoUltiDaSolo(s, id) {
    const k = conNodi(s, id);
    if (scordato(s, 'ulti')) return 'dimenticata';
    if (s.fase !== 'azione' && s.fase !== 'avanza') return 'adesso';
    if (k.con) {
      const due = autoriDi(s, id);
      return !ultiInsieme(s).includes(id) ? 'adesso' : due.some(e => e.preso) ? 'preso' : due.some(e => e.pv <= 0) ? 'aTerra' : due.some(e => e.energia < quotaInDue(s, e, id)) ? 'cariche' : null;
    }
    if (k.di) {
      const eroe = unita(s, k.di);
      return !eroe ? 'aTerra' : eroe.ulti !== id ? 'adesso' : eroe.preso ? 'preso' : eroe.pv <= 0 ? 'aTerra' : (k.subito && giaSubito(s, eroe)) || (k.vigila && eroe.vigila) || (k.attira && eroe.attira > 0) || (k.cova && eroe.cova) || (k.sangue && eroe.maleficio) ? 'attivo' : k.minimo ? (dannoConto(s) < minimoConto(s) ? 'conto' : null) : k.energia > eroe.energia ? 'energia' : null;
    }
    if (id !== s.ulti || !inDue(s)) return 'adesso';
    if (coppia(s).some(e => e.preso)) return 'preso';
    if (coppia(s).some(e => e.pv <= 0 && !(k.torna && e.panca))) return k.unisce && coppia(s).some(e => e.panca) ? 'attivo' : 'aTerra';   // per Promessa mantenuta torna in campo anche chi è in panchina
    if (k.energia > s.energia) return 'energia';
    if ((k.difesa && inDifesa(s)) || (k.unisce && coppia(s).some(e => e.unione))) return 'attivo';
    if (k.torna && appenaUnita(s)) return 'prossimo';
    if (k.suoTurno && (s.fase !== 'azione' || s.attore !== s.guida)) return 'suoTurno';
    if (k.subito && coppia(s).every(e => giaSubito(s, e))) return 'attivo';
    if (!bersagliValidi(s, id).length) return 'marchio';
    return null;
  }

  // Chi provoca tra i nemici, se c'è: le mosse a bersaglio singolo possono colpire solo lui, le ulti no. Sbilanciarlo lo fa smettere
  const chiProvoca = s => vivi(s.nemici).find(n => n.provoca);
  const sbilancia = (ev, b, sbilanciato) => cambia(ev, b, { sbilanciato, ...(b.provoca && { provoca: 0 }) });
  const colpisceTutti = (s, idSkill) =>
    ['tutti', 'party'].includes(D.skill[idSkill].bersaglio) || (!!D.skill[idSkill].guadagno && s.basePotenziata) || (D.skill[idSkill].bersaglio === 'nemico' && radunati(s));
  const radunati = s => s.nemici.some(n => n.pv > 0 && n.radunato);   // Raduno di Juan, o Fossa comune della Prefica
  const radunaCon = e => D.personaggi[e.id]?.skill.map(id => D.skill[id].raduna).find(Boolean) || 0;   // il suo numero in "radunato", 0 se non sa farlo
  // Che cosa resta di un nemico quando lo Sfondamento lo tocca: il colpo arriva già senza difese
  const sfondato = (k, n) => (k.spacca ? { ...n, scudo: 0, lastre: 0, spaccato: k.spacca } : n);
  function sfonda(s, ev, n, k) {
    if (n.scudo > 0) { cambia(ev, n, { scudo: 0 }); scudoCeduto(s, ev, n); }
    rompi(s, ev, n, n.lastre);
    cambia(ev, n, { spaccato: k.spacca + 1 });   // la sua stessa azione non conta
  }
  // Un'azione di chiunque è finita: la spinta della Carica cala, e le difese sfondate tornano un po'. Se Juan non c'è più tornano tutte
  function passaAzione(s, ev) {
    const inPiedi = s.eroi.some(e => e.pv > 0 && D.personaggi[e.id].skill.includes('sfondamento'));
    for (const e of vivi(s.eroi)) if (e.impeto) cambia(ev, e, { impeto: e.impeto - 1 });
    for (const n of vivi(s.nemici)) {
      if (n.spaccato) cambia(ev, n, { spaccato: inPiedi ? n.spaccato - 1 : 0 });
    }
  }

  // In una lezione, se il passo dice su chi, solo lui
  function bersagliValidi(s, idSkill) {
    const validi = bersagliSuoi(s, idSkill), { fai, su } = passoLezione(s) || {}, lui = fai?.includes(idSkill) && su !== undefined && validi.find(u => u.id === (typeof su === 'number' ? s.nemici[su]?.id : su));
    return lui ? [lui] : validi;
  }
  function bersagliSuoi(s, idSkill) {
    const k = conNodi(s, idSkill);
    if (k.rialza) return s.eroi.filter(e => e.pv > 0 || ((k.sempre || !e.rialzato) && !fuori(e)));
    if (k.bersaglio === 'party') return vivi(s.eroi);
    if (k.bersaglio === 'coppia') return coppia(s);
    if (k.bersaglio === 'guida') return s.eroi.filter(e => e.id === s.guida);
    if (k.bersaglio === 'se') return s.eroi.filter(e => e.id === k.di);
    if (k.soloSe) return s.eroi.filter(e => e.id === s.attore && (!k.para || e.granito < usiGranito(s)) && (!k.apposta || e.agguato < usiAgguato) && (!k.sovraccarica || e.sovraccarico < k.sovraccarica));
    if (k.copre) return vivi(s.eroi).filter(e => !e.protetto);
    if (k.bersaglio === 'alleato')
      return vivi(s.eroi).filter(e => (!k.altrui || e.id !== s.attore) && (!k.benedice || (!e.nonMorto && (e.benedetto < usiBenedizione(s) || haNodo(s, 'primaTu')))));
    const davanti = D.skill[idSkill] && k.bersaglio !== 'tutti' && !colpisceTutti(s, idSkill) && chiProvoca(s);
    return davanti ? [davanti] : vivi(s.nemici).filter(n => !k.soloMarchiati || n.marchiato);
  }

  function copri(s, ev, b) {                  // protegge uno alla volta
    for (const e of s.eroi) if (e.protetto) cambia(ev, e, { protetto: 0 });
    cambia(ev, b, { protetto: 1 });
  }

  // Quello che Cura e Benedizione fanno a chi le riceve
  function aiuta(s, ev, e, k) {
    if (k.cura) {
      curaConGrazia(s, ev, e, quantoCura(s, e));
      strucca(ev, e, toglieCura(s));
      if (e.reati && ha(s, 'confessione')) cambia(ev, e, { reati: 0 });
    }
    if (k.benedice && !e.nonMorto) cambia(ev, e, { benedetto: usiBenedizione(s) });
  }
  // Quello che di solito succede a caso, dove conta la bravura succede ogni tante volte
  function capita(s, chi, probabilita) {
    if (!s.conti) return casuale(s) < probabilita;
    const n = (s.conti[chi] || 0) + Math.round(probabilita * 100), si = n >= 100;
    s.conti[chi] = si ? n - 100 : n;
    return si;
  }
  // Malocchio: a volte l'aiuto della Sacerdotessa arriva anche a chi non l'ha già avuto. Una mossa che non può usare su di sé non le torna indietro
  function ancheAgli(s, ev, eroe, idSkill, avuto) {
    const altri = vivi(s.eroi).filter(e => !avuto.includes(e) && !(mossa(idSkill).altrui && e === eroe));
    if (eroe.id !== D.tratti.malocchio.per || !haTratto(s, 'malocchio') || !altri.length || !capita(s, 'malocchio', D.tratti.malocchio.probabilita)) return [];
    ev.push({ tipo: 'perTutti', id: eroe.id, skill: idSkill });
    return altri;
  }

  function ritarda(s, ev, idSkill, b) {
    const ritardo = ritardoSu(s, idSkill, b);
    if (ritardo <= 0) return;
    b.attesa += ritardo;
    spostato(s, ev, 'ritardo', b);
    cambia(ev, b, { tenacia: Math.min(G.tenacia.massimo, b.tenacia + 1) });
  }
  // Tocca subito a loro, a meno che qualcuno rubi gli anticipi
  function subitoA(s, ev, chi) {
    const ruba = ladro(s);
    if (ruba) {
      ruba.attesa = 0;
      return spostato(s, ev, 'turnoRubato', ruba);
    }
    for (const e of chi) {
      if (giaSubito(s, e)) continue;
      if (e.id === s.attore) cambia(ev, e, { ancora: 1 });   // sta già agendo: il turno in più viene dopo questo
      else e.attesa = 0;
      spostato(s, ev, 'anticipo', e);
    }
  }

  function esegui(s, idSkill, idBersaglio) {
    if (blocco(s, idSkill)) return null;
    const k = conNodi(s, idSkill), eroe = unita(s, s.attore);
    const validi = bersagliValidi(s, idSkill);
    let bersagli = validi;
    if (k.bersaglio !== 'tutti' && !colpisceTutti(s, idSkill)) {
      bersagli = validi.filter(n => n.id === idBersaglio);
      if (!bersagli.length) return null;
    }
    const ev = [], rotte = infrante(s, idSkill, bersagli[0]), prima = primaDi(s);
    if (s.leggi) segnaMossa(s, idSkill, bersagli);
    ev.push({ tipo: 'azione', id: eroe.id, skill: idSkill, bersagli: bersagli.map(b => b.id) });
    if (annoia(s, idSkill)) { s.noia = round(s); applaudi(s, F.ripete); }
    const nuova = varia(eroe, idSkill);
    cambiaPunti(s, ev, -costoDi(s, idSkill));
    if (nuova && eroe.id === 'lei') cambiaEnergia(s, ev, nodo(s, 'varietaLei', 'energia', 0));
    cambiaEnergiaPropria(s, ev, eroe, k.guadagno ? G.energiaPropria.base + (eroe === solitario(s) ? eroe.energiaBase : 0) : G.energiaPropria.skill);
    if (protagonista(eroe) && !solitario(s)) cambiaEnergia(s, ev, k.guadagno ? G.energiaBase + eroe.energiaBase : G.energiaSkill);
    if (k.guadagno) { cambiaPunti(s, ev, k.guadagno); s.basePotenziata = false; }

    if (idSkill === 'marchio' && ha(s, 'doppioMarchio')) {
      const secondo = secondoMarchio(s, bersagli[0]);
      if (secondo) bersagli = [...bersagli, secondo];
    }

    if (k.bersaglio === 'alleato') {
      const [b] = bersagli, eraGrave = grave(b);
      if (k.cura || k.benedice) for (const e of [b, ...ancheAgli(s, ev, eroe, idSkill, [b])]) aiuta(s, ev, e, k);
      if (k.cura && eraGrave) cambiaPunti(s, ev, nodo(s, 'curaPunto', 'punti', 0));
      if (k.benedice && haTratto(s, 'pattoSangue')) {
        const costo = costoVita(s, idSkill), n = daMaledire(s);
        if (costo) infliggi(s, eroe, costo, ev, { vero: true, patto: true });
        if (n) maledici(ev, n);
      }
      if (k.benedice && haNodo(s, 'primaTu')) {
        const ruba = ladro(s), u = ruba || b;
        u.attesa = anticipata(u.attesa, intervallo(u));
        spostato(s, ev, ruba ? 'turnoRubato' : 'anticipo', u);
      }
      if (k.rimargina) cura(ev, b, quantoRimargina(s, b, idSkill));
      if (k.rimargina) strucca(ev, b, toglieCura(s));
      if (k.semina) semina(ev, elementoDi(eroe), s.nemici);
      if (k.sovraccarica) cambia(ev, b, { sovraccarico: k.sovraccarica });
      if (k.para) cambia(ev, b, { granito: usiGranito(s) });
      if (k.apposta) cambia(ev, b, { agguato: usiAgguato });
      if (k.copre) copri(s, ev, b);
      if (k.provoca) for (const e of vivi(s.eroi)) curaTratto(s, ev, e, 'cuoreTenero');
      if (k.provoca) cambia(ev, b, { provoca: 1, granito: Math.min(usiGranito(s), b.granito + nodo(s, 'provocazioneSolida', 'colpi', 0)) });
      bersagli = [];
    }

    if (k.salta) bersagli = colpitiCon(s, idSkill, bersagli[0]);
    if (k.scuda) scudaTutti(s, ev, eroe, idSkill);
    if (k.curaTutti) {
      const eraGrave = vivi(s.eroi).some(grave);
      for (const e of vivi(s.eroi)) {
        curaConGrazia(s, ev, e, curaVeglia(s, eroe), eroe);
        strucca(ev, e, k.strati + nodo(s, 'velettaPulita', 'strati', 0));
      }
      if (eraGrave) cambiaPunti(s, ev, nodo(s, 'vegliaPunto', 'punti', 0));
    }
    if (k.rigenera) for (const e of vivi(s.eroi)) cambia(ev, e, { germogli: k.rigenera });
    if (k.bersaglio === 'party') bersagli = [];
    if (bersagli.length) presiDiMira(s, ev, k.carica);

    let puntoFreccia = false;
    const folla = vivi(s.nemici).length;     // si conta prima che qualcuno cada
    const tornano = rimbalzo(s, idSkill, bersagli), vetri = vetriDi(bersagli), certo = k.molt && eroe.certo, sicuro = mossaCerta(s, idSkill), reazioni = reazioniDi(s, eroe, idSkill, bersagli);
    const parti = new Map(bersagli.map(b => [b, parteDi(s, k, b, bersagli)]));   // prima che qualcuno cada: chi era radunato conta fino in fondo
    for (const b of bersagli) {
      if (b.pv <= 0) continue;                // può essere già morto per un'esplosione
      const sfruttaMarchio = b.marchiato && k.consumaMarchio, sfruttaSbilanciato = b.sbilanciato && conMani(eroe, 'lei', idSkill), eraIntero = b.pv >= b.pvMax, { barra } = b;
      if (k.spacca) sfonda(s, ev, b, k);
      if (k.raduna) cambia(ev, b, { radunato: k.raduna });
      if (k.molt) colpoEroe(s, eroe, b, dannoSkill(s, eroe, idSkill, b, folla) * parti.get(b), ev, false, sicuro, idSkill);
      if (certo) infrangi(s, ev, b);
      if (s.gilda && k.molt) segna(ev, eroe, k, b, reazioni, barra);
      if (k.raccoglie && b.spore) cambia(ev, b, { spore: Math.min(b.spore, k.lascia || 0) });
      if (k.spore) infesta(s, ev, k, b, barra);
      if (k.braci) accendi(s, ev, b, braciDi(s, idSkill, b));
      if (sfruttaMarchio || sfruttaSbilanciato) {
        combo(s, ev);
        if (inDue(s) && conPassiva(s, 'soffiaFuoco')?.pv > 0) accendi(s, ev, b, D.passive.soffiaFuoco.braci);
      }
      if (sfruttaSbilanciato && k.guadagno) puntoFreccia = true;
      if (sfruttaMarchio) {
        curaTratto(s, ev, eroe, 'seteBattaglia');
        cambiaPunti(s, ev, tratto(s, 'puntoVivo', 'punti', 0));
      }
      if (b.pv <= 0) {
        if (idSkill === 'affondo') cambiaPunti(s, ev, nodo(s, 'affondoLetale', 'punti', 0));
        if (protagonista(eroe) && haNodo(s, 'uccisioneIntesa') && s.intesa < intesaMassima(s)) {
          s.intesa = Math.min(intesaMassima(s), s.intesa + D.nodi.uccisioneIntesa.livelli);
          ev.push({ tipo: 'intesa', intesa: s.intesa });
        }
        continue;
      }
      if (sfruttaSbilanciato) cambia(ev, b, { sbilanciato: b.sbilanciato - 1 });
      if (k.sbilancia) sbilancia(ev, b, usiSbilanciato(s));
      if (k.consumaMarchio && b.marchiato) cambia(ev, b, { marchiato: b.marchiato - 1 });
      if (k.marchia) cambia(ev, b, { marchiato: usiMarchio(s) });
      if (eraIntero && idSkill === 'marchio') cambiaEnergia(s, ev, nodo(s, 'marchioPieno', 'energia', 0));
      if (k.raffredda && b.calore) {
        const tolto = Math.min(b.calore, raffredda(s, k)), [ferito] = piuFeriti(s);
        const caldo = segue(b, 'calore') && b.calore >= regolaDel(b).da;
        cambia(ev, b, { calore: b.calore - tolto });
        if (caldo) premia(s, ev, b);
        if (ha(s, 'vapore') && ferito) curaConGrazia(s, ev, ferito, tolto * valore(s, 'vapore').cura);
      }
      if (parti.get(b) === 1) ritarda(s, ev, idSkill, b);   // chi prende solo il salto della Catena non perde turno
    }
    if (k.maledice) affattura(s, ev, eroe, bersagli, k.maledice);
    if (k.raduna && ha(s, 'campanaMorto') && eroe.id === D.buff.campanaMorto.per) cambiaEnergia(s, ev, valore(s, 'campanaMorto').energia);
    if (k.marchia) for (const b of bersagli) if (b.pv <= 0) passaMarchio(s, ev);   // dopo tutti i colpi: chi viene colpito ha già il suo
    reagiscono(s, ev, eroe, reazioni);
    if (k.insieme && compagno(s).pv > 0) {       // se il bersaglio è già caduto, il compagno colpisce il più debole
      const c = compagno(s), b = bersagli[0].pv > 0 ? bersagli[0] : vivi(s.nemici).sort((x, y) => x.pv - y.pv)[0];
      if (b) {
        ev.push({ tipo: 'risposta', id: c.id, risposta: 'insieme', bersagli: [b.id] });
        colpoEroe(s, c, b, dannoInsiemeA(s), ev);
        if (b.pv > 0 && haNodo(s, 'unoDueSbilancia')) sbilancia(ev, b, Math.max(b.sbilanciato, D.nodi.unoDueSbilancia.sbilanciato));
      }
    }
    rimbalza(s, ev, tornano, vetri);
    if (puntoFreccia) cambiaPunti(s, ev, nodo(s, 'frecciaPunto', 'punti', 0));   // una volta sola, anche se colpisce tutti
    if (certo) cambia(ev, eroe, { certo: 0 });
    if (k.molt) consumaBenedizione(s, [eroe], ev);
    if (k.molt) consumaAssoluzione(ev, [eroe]);
    if (k.molt && k.cura) {
      const feriti = piuFeriti(s);
      for (const e of [...feriti, ...ancheAgli(s, ev, eroe, idSkill, feriti)]) curaConGrazia(s, ev, e, curaColpo(s, eroe, idSkill), eroe);
    }
    if (k.affila && eroe.filo) cambia(ev, eroe, { filo: Math.min(eroe.filo, tratto(s, 'filoTeso', 'filo', 0)) });
    if (k.guadagno) s.bis = false;
    if (s.punti === 0 && ha(s, 'baseTotale')) s.basePotenziata = true;
    if (nuova && eroe.id === 'chierica' && haNodo(s, 'varietaChierica') && vivi(s.eroi).length) curaConGrazia(s, ev, piuFeriti(s)[0], curaLuce(s));
    if (nuova && eroe.id === 'prefica' && haNodo(s, 'varietaPrefica') && vivi(s.eroi).length) curaConGrazia(s, ev, piuFeriti(s)[0], curaColpo(s, eroe, 'rintocco'), eroe);
    if (nuova && eroe.id === 'pietra' && haNodo(s, 'varietaPietra') && eroe.granito < usiGranito(s)) cambia(ev, eroe, { granito: eroe.granito + D.nodi.varietaPietra.colpi });
    if (nuova && eroe.id === 'gladiatrice' && haNodo(s, 'varietaGladiatrice') && eroe.agguato < usiAgguato) cambia(ev, eroe, { agguato: eroe.agguato + D.nodi.varietaGladiatrice.colpi });
    if (nuova && eroe.id === 'fuochista' && haNodo(s, 'varietaFuochista')) {
      const [acceso] = vivi(s.nemici).sort((x, y) => y.braci - x.braci || y.pv - x.pv);
      if (acceso) accendi(s, ev, acceso, D.nodi.varietaFuochista.piu);
    }
    if (k.soffia && ha(s, 'tiraggio')) cambiaEnergia(s, ev, valore(s, 'tiraggio').energia);
    const spalla = conPassiva(s, 'fuoriTurno');
    if (k.molt && spalla && spalla !== eroe && spalla.pv > 0 && spalla.raffica) {
      const b = bersagli.find(n => n.pv > 0) || vivi(s.nemici).sort((x, y) => y.pv - x.pv)[0];
      if (b) {
        cambia(ev, spalla, { raffica: spalla.raffica - 1 });
        attaccaFuoriTurno(s, ev, spalla, b, D.ulti.toccaAMe.moltRaffica, 'raffica');
      }
    }
    eroe.ultima = idSkill;
    if (rotte.length) condanna(s, ev, [eroe], rotte);
    restituisce(s, ev, prima, [eroe]);
    firma(ev, 0, [eroe]);
    scotta(s, ev, [eroe]);
    leggeRegistro(s, ev, autoriDi(s, idSkill), k);
    fineTurno(s, eroe, ev, forte(k));
    if (k.molt && nodo(s, 'tiroFurtivo', 'mossa', null) !== idSkill) contrattacca(s, ev, bersagli, [eroe], forte(k));
    return ev;
  }

  // Una dopo l'altra: finché ne abbatte uno o gli finisce una barra, la freccia dopo va al più debole. bersagli: tutti quelli colpiti, per chi risponde dopo
  function proseguono(s, ev, eroe, k, id, b, barra, bersagli) {
    for (let n = 0; n < k.prosegue && (b.pv <= 0 || b.barra !== barra); n++) {
      const dopo = vivi(s.nemici).sort((x, y) => x.pv + (x.scudo || 0) - y.pv - (y.scudo || 0))[0];
      if (!dopo) return;
      b = dopo; ({ barra } = b);
      if (!bersagli.includes(b)) bersagli.push(b);
      ev.push({ tipo: 'risposta', id: eroe.id, risposta: 'prosegue', bersagli: [b.id] });
      colpoUlti(s, eroe, b, dannoSkill(s, eroe, id, b), ev, haNodo(s, 'ultiFuoco'), !!k.certo, id);
    }
  }

  // Fuori turno: chi stava agendo resta di turno e l'ordine non cambia
  function lanciaUlti(s, id, idBersaglio) {
    if (bloccoUlti(s, id)) return null;
    const k = conNodi(s, id);
    if (k.di) return lanciaPropria(s, id, idBersaglio);
    const bersagli = bersagliValidi(s, id).filter(b => !suUno(s, id) || b.id === idBersaglio);
    if (!bersagli.length) return null;
    const ev = [{ tipo: 'ulti', ulti: id, bersagli: bersagli.map(b => b.id) }], rotte = infrante(s, id, bersagli[0]), prima = primaDi(s);
    if (s.leggi) segnaMossa(s, id, bersagli);
    cambiaEnergia(s, ev, -k.energia);
    if (k.molt) {
      const fuoco = haNodo(s, 'ultiFuoco');
      if (ha(s, 'cattedrale')) for (const b of bersagli) rompi(s, ev, b, b.lastre);
      const tornano = rimbalzo(s, id, bersagli), vetri = vetriDi(bersagli);
      for (const b of aTurno(k, bersagli)) if (b.pv > 0) colpoUlti(s, null, b, dannoSkill(s, null, id, b), ev, fuoco, !!k.certo);   // può essere già morto per un'esplosione
      if (k.bersaglio === 'nemico' && ha(s, 'ultiTotale'))
        for (const n of vivi(s.nemici)) if (!bersagli.includes(n)) colpoUlti(s, null, n, dannoSkill(s, null, id) * valore(s, 'ultiTotale').molt, ev);
      if (fuoco) for (const n of vivi(s.nemici)) if (!bersagli.includes(n)) cambia(ev, n, { fuoco: G.fuocoDurata });
      if (k.perPunto) cambiaPunti(s, ev, -s.punti);
      rimbalza(s, ev, tornano, vetri);
      consumaBenedizione(s, coppia(s), ev);
      consumaAssoluzione(ev, coppia(s));
      s.intesa = Math.min(s.intesa, (ha(s, 'intesaResta') ? valore(s, 'intesaResta').livelli : 0) + nodo(s, 'intesaBis', 'livelli', 0));
      ev.push({ tipo: 'intesa', intesa: s.intesa });
      for (const b of vivi(bersagli)) {
        if (k.consumaMarchio) cambia(ev, b, { marchiato: b.marchiato - 1 });
        if (k.marchia) cambia(ev, b, { marchiato: Math.max(b.marchiato, usiMarchio(s)) });
      }
      if (bersagli.some(b => b.pv <= 0) && ha(s, 'ultiEco')) cambiaEnergia(s, ev, valore(s, 'ultiEco').energia);
    }
    if (k.difesa) for (const e of bersagli) cambia(ev, e, { schiena: k.difesa });
    if (k.scudoParte) scudaParte(s, ev, k, bersagli);
    if (k.subito) subitoA(s, ev, bersagli);
    if (k.unisce) unisce(s, ev, bersagli[0], coppia(s).find(e => e !== bersagli[0]), k);
    if (k.subito && haNodo(s, 'ultiCritica')) for (const e of vivi(coppia(s))) cambia(ev, e, { certo: 1 });   // non colpisce: vale il prossimo colpo di ognuno
    bigBang(s, ev);
    if (ha(s, 'curaCombinata')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'curaCombinata').cura);
    if (k.combinata && ha(s, 'granFinale') && s.favore > 0) {   // il favore è stato speso: niente applausi per la ulti
      s.favore = s.reazione = 0;
      ev.push({ tipo: 'favore', favore: 0, su: false });
    } else applaudi(s, F.ulti);
    if (k.combinata) s.allineati = false;
    if (k.poi || k.torna) {
      s.ulti = k.poi ?? k.torna;
      ev.push({ tipo: 'cambiaUlti', ulti: s.ulti });
      cambiaEnergia(s, ev, Math.min(0, energiaMassima(s) - s.energia));
    }
    if (rotte.length) condanna(s, ev, coppia(s), rotte);
    restituisce(s, ev, prima, coppia(s));
    firma(ev, 0, coppia(s));
    scotta(s, ev, coppia(s));
    leggeRegistro(s, ev, coppia(s), k);
    dopoUlti(s, ev, forte(k), ha(s, 'ultiTotale') ? null : bersagli);
    if (k.molt) contrattacca(s, ev, bersagli, coppia(s), true);
    return ev;
  }
  function dopoUlti(s, ev, colpoForte, mirati) {
    chiudiMossa(s, ev, colpoForte, mirati);
    reagisce(s, ev);
    if (!vivi(s.nemici).length) {
      s.attore = null;
      fineScontro(s, ev);
    }
    return ev;
  }
  // La ulti di un solo personaggio vale per tutti i bersagli, senza sceglierne uno. Solo la Carica di Juan lo chiede, se i nemici non sono radunati
  const suUno = (s, id) => D.ulti[id]?.bersaglio === 'nemico' && !(D.ulti[id].di && radunati(s));
  const dannoRogo = (s, eroe, k, n) => Math.round(eroe.attacco * k.rogo.molt * mediaCritici(s, eroe) * grinta(eroe) * tifo(s) * (1 - (n ? resisteFuoco(n) : 0)));
  function lanciaPropria(s, id, idBersaglio) {
    const k = conNodi(s, id), autori = autoriDi(s, id), [eroe] = autori, bersagli = bersagliValidi(s, id).filter(b => !suUno(s, id) || b.id === idBersaglio);
    if (!bersagli.length) return null;
    const ev = [{ tipo: 'ulti', ulti: id, id: eroe.id, bersagli: bersagli.map(b => b.id) }];
    const daRestituire = k.conto && dannoConto(s), rotte = infrante(s, id, bersagli[0]), prima = primaDi(s);
    if (s.leggi) segnaMossa(s, id, bersagli);
    const diLoro = ruolo => (k.con ? autori.find(e => D.personaggi[e.id].ruolo === ruolo) : eroe);   // in due, a chi dei due tocca
    if (k.con) for (const e of autori) cambiaEnergiaPropria(s, ev, e, -pagaInDue(s, e, id));
    else if (!k.massimo) cambiaEnergiaPropria(s, ev, eroe, -(k.energia ?? eroe.energia));
    if (!k.mira && bersagli[0].lato === 'nemici') presiDiMira(s, ev);
    if (k.curaParte) for (const b of bersagli) strucca(ev, b, G.cerone.massimo);
    if (k.curaParte) for (const b of bersagli) {
      const aTerra = b.pv <= 0;
      if (aTerra && k.nonMorto) perdeVitaMassima(ev, b, k.nonMorto, { nonMorto: b.nonMorto + 1 }, 'nonMorto');
      if (aTerra && k.nonMorto) cura(ev, b, curaDi(s, k, b));   // rialzarsi si paga già così: non è anche una cura con il suo pallore
      else curaConGrazia(s, ev, b, curaDi(s, k, b), chiCura(s, k));
      if (!aTerra) continue;
      if (!k.sempre) cambia(ev, b, { rialzato: 1 });
      b.attesa = intervallo(b);             // aspetta un turno intero, come a inizio piano
      spostato(s, ev, 'rialzato', b);
    }
    if (k.rialza && ev.some(x => x.tipo === 'rialzato')) rincuora(s, ev);
    if (k.curaParte && haTratto(s, 'albaNera')) for (const n of vivi(s.nemici)) maledici(ev, n);
    if (k.benediceCoppia) for (const e of vivi(coppia(s))) benedici(s, ev, e);
    if (k.scudoParte) scudaParte(s, ev, k, bersagli);
    if (k.benediceTutti) for (const b of bersagli) benedici(s, ev, b);
    if (k.granitoTutti) for (const b of bersagli) if (b.granito < k.granitoTutti) cambia(ev, b, { granito: k.granitoTutti });
    if (k.molt) {
      const tornano = rimbalzo(s, id, bersagli), vetri = vetriDi(bersagli);
      let dati = 0;
      for (const uno of k.colpi ? [eroe] : autori) {   // in due: prima tutti i colpi del primo, poi quelli del secondo. Con "colpi" uno a testa
        const reazioni = reazioniDi(s, uno, id, bersagli);
        for (const b of [...aTurno(k, bersagli)]) {
          const chi = k.colpi ? autori[dati++ % autori.length] : uno;
          if (b.pv <= 0) continue;            // può essere già morto per un'esplosione
          const { barra } = b;
          if (k.sola) colpoUlti(s, chi, b, dannoSkill(s, chi, id, b), ev, haNodo(s, 'ultiFuoco'), !!k.certo, id);
          else colpoEroe(s, chi, b, dannoSkill(s, chi, id, b), ev, false, !!k.certo, id);
          if (k.suMarchiati && b.pv > 0 && b.marchiato) cambia(ev, b, { marchiato: b.marchiato - 1 });
          if (k.prosegue) proseguono(s, ev, chi, k, id, b, barra, bersagli);
          if (k.raccoglie && b.pv > 0 && b.spore && b.barra === barra) cambia(ev, b, { spore: 0 });
          if (k.rogo && b.pv > 0 && b.barra === barra) cambia(ev, b, { rogo: Math.max(b.rogo, dannoRogo(s, chi, k, b)), rogoTurni: Math.max(b.rogoTurni, k.rogo.turni) });
          if (s.gilda) segna(ev, chi, k, b, reazioni, barra);
          if (chi !== autori.at(-1) && !k.colpi) continue;   // quello che segue arriva una volta sola, alla fine
          if (k.corrode && b.pv > 0 && b.barra === barra) cambia(ev, b, { corroso: Math.max(b.corroso, k.corrode) });
          if (k.spore) infesta(s, ev, k, b, barra);
          if (k.braci) accendi(s, ev, b, k.braci);
          if (b.pv > 0 && k.sbilancia) sbilancia(ev, b, usiSbilanciato(s));
        }
        reagiscono(s, ev, uno, reazioni);
      }
      if (k.sola && haNodo(s, 'ultiFuoco')) for (const n of vivi(s.nemici)) if (!bersagli.includes(n)) cambia(ev, n, { fuoco: G.fuocoDurata });
      rimbalza(s, ev, tornano, vetri);
      consumaBenedizione(s, autori, ev);
      consumaAssoluzione(ev, autori);
      if (k.marchia) for (const b of vivi(bersagli)) cambia(ev, b, { marchiato: Math.max(b.marchiato, usiMarchio(s)) });
      if (k.sola && bersagli.some(b => b.pv <= 0) && ha(s, 'ultiEco')) cambiaEnergiaPropria(s, ev, eroe, valore(s, 'ultiEco').energia);
    }
    if (!k.molt && k.braci) for (const b of bersagli) accendi(s, ev, b, k.braci);
    if (k.perBrace) for (const n of vivi(s.nemici)) if (n.braci) cambia(ev, n, { braci: 0 });
    if (k.stordisce) for (const b of vivi(bersagli)) ritarda(s, ev, id, b);
    if (k.maledice) affattura(s, ev, eroe, s.nemici, k.maledice);
    if (k.risana) for (const e of vivi(s.eroi)) if (D.personaggi[eroe.id].passiva === 'cordoglio') curaConGrazia(s, ev, e, Math.round(e.pvMax * k.risana), eroe); else cura(ev, e, Math.round(e.pvMax * k.risana));
    if (k.massimo) cambiaEnergiaPropria(s, ev, eroe, -eroe.energia);   // dopo il colpo: più è carica, più fa male
    if (k.impeto) for (const e of vivi(s.eroi)) if (e !== eroe || k.ancheSe) cambia(ev, e, { impeto: k.impeto });
    if (k.scuda) scudaTutti(s, ev, eroe, id);
    if (k.semina) semina(ev, elementoDi(eroe), s.nemici);
    if (k.ricarica) cambia(ev, eroe, { [k.ricarica]: usiPassiva(s, k.ricarica) });
    if (k.provoca) cambia(ev, eroe, { provoca: 1 });
    if (k.raffica) cambia(ev, eroe, { raffica: k.raffica });
    if (k.vigila) cambia(ev, diLoro('spalla'), { vigila: k.vigila, agguato: Math.max(diLoro('spalla').agguato, k.vigila) });
    if (k.cova) cambia(ev, eroe, { cova: k.cova });
    if (k.sangue) cambia(ev, eroe, { maleficio: k.sangue.turni });
    if (k.rigenera) for (const e of vivi(s.eroi)) cambia(ev, e, { germogli: Math.max(e.germogli, k.rigenera) });
    if (k.tuoni) cambia(ev, eroe, { tuono: Math.max(eroe.tuono, k.tuoni), sovraccarico: Math.max(eroe.sovraccarico, k.tuoni) });
    if (k.punti) cambiaPunti(s, ev, k.punti);
    if (k.filoPieno) affila(s, ev, diLoro('parata'), filoMassimo(s));
    if (k.forte) cambia(ev, eroe, { certo: 1 + k.forte });   // certo: critico sicuro, e quante volte il danno
    if (k.attira) cambia(ev, eroe, { attira: Math.max(eroe.attira, k.attira) });
    if (k.subito) subitoA(s, ev, [eroe]);
    if (k.sola) {                             // finisce come quella insieme
      bigBang(s, ev);
      if (ha(s, 'curaCombinata')) for (const e of vivi(coppia(s))) cura(ev, e, valore(s, 'curaCombinata').cura);
    }
    if (k.conto) {
      for (const b of bersagli) {
        const { barra } = b;
        infliggi(s, b, daRestituire, ev, { vero: true });
        if (b.barra === barra) maledizioneSangue(s, ev, b, daRestituire);
      }
    }
    if (k.sola && k.molt && ha(s, 'granFinale') && s.favore > 0) {
      s.favore = s.reazione = 0;
      ev.push({ tipo: 'favore', favore: 0, su: false });
    } else applaudi(s, k.sola ? F.ulti : F.ultiPropria);
    if (k.sola && k.molt) s.allineati = false;
    if (rotte.length) condanna(s, ev, autori, rotte);
    restituisce(s, ev, prima, autori);
    firma(ev, 0, autori);
    scotta(s, ev, autori);
    leggeRegistro(s, ev, autori, k);
    dopoUlti(s, ev, forte(k));
    if (k.molt || k.conto) contrattacca(s, ev, bersagli, autori, true);
    return ev;
  }

  // Uno scudo in parti della vita di ognuno
  function scudaParte(s, ev, k, bersagli) {
    for (const b of bersagli) { const scudo = scudoDi(s, k, b); if (scudo > b.scudo) cambia(ev, b, { scudo }, 'scudo', { valore: scudo - b.scudo }); }
  }

  // Schiena contro schiena: ognuno tiene il conto degli attacchi nemici che restano, uguale per tutti
  const inDifesa = s => s.eroi.some(e => e.pv > 0 && e.schiena > 0);
  // Quanto vale il prossimo colpo di questo nemico, se arriva dopo "attesa": prima possono consumarla gli attacchi degli altri
  const difesaTra = (s, n, attesa) => {
    const prima = vivi(s.nemici).filter(x => x.id !== n.id && x.attesa < attesa).reduce((t, x) => t + 1 + Math.floor((attesa - x.attesa) / intervallo(x)), 0);
    return s.eroi.some(e => e.pv > 0 && e.schiena > prima) ? D.ulti.schiena.parte : 1;
  };
  const dannoInsieme = (s, e) => e.attacco * conNodi(s, 'schiena').risposta * moltDanno(s) * tifo(s) * grinta(e);   // la risposta di uno dei due

  // Se il colpo che marchia uccide, il marchio va a chi ha più vita, con precedenza a chi non è marchiato
  function passaMarchio(s, ev) {
    const [n] = vivi(s.nemici).sort((x, y) => !!x.marchiato - !!y.marchiato || y.pv - x.pv);
    if (n) cambia(ev, n, { marchiato: Math.max(n.marchiato, usiMarchio(s)) });
  }
  // Il secondo nemico è il successivo in fila, con precedenza a chi non è marchiato
  function secondoMarchio(s, b) {
    const i = s.nemici.indexOf(b);
    const altri = vivi([...s.nemici.slice(i + 1), ...s.nemici.slice(0, i)]);
    return altri.find(n => !n.marchiato) || altri[0];
  }

  // --- Azioni dei nemici -----------------------------------------------
  const mirato = s => [...s.eroi].sort((a, b) => (b.pv > 0) - (a.pv > 0) || a.pv / a.pvMax - b.pv / b.pvMax)[0];   // il più ferito in piedi
  function scegliMira(s, n) {
    const { mira: voluta } = D.nemici[n.tipo], mira = voluta === 'healer' ? healer(s)?.id ?? 'caso' : voluta === 'ferito' ? mirato(s).id : voluta === 'reo' ? reo(s).id : s.eroi.some(e => e.id === voluta) ? voluta : 'caso';
    if (voluta === 'giro' || (s.conti && mira === 'caso')) {   // uno alla volta, in ordine: chi è appena stato colpito aspetta il giro
      const posto = n.mira ? s.eroi.findIndex(e => e.id === n.mira) : s.nemici.length * 2 - 1, tra = s.eroi.map((_, i) => s.eroi[(posto + 1 + i) % s.eroi.length]);
      n.mira = (tra.find(e => e.pv > 0) || tra[0]).id;
      return;
    }
    const tra = s.eroi.some(fuori) && vivi(s.eroi).length ? vivi(s.eroi) : voluta === 'nascosta' && vivi(s.eroi).length ? vivi(s.eroi) : s.eroi;
    n.mira = mira === 'caso' ? tra[Math.floor(casuale(s) * tra.length)].id : mira;
  }
  // Chi estrae le mosse decide la prossima appena ha finito il turno: "turni" gli dice a che punto dello schema andare
  function decide(s, n) {
    const { estrae, schema } = D.nemici[n.tipo];
    if (estrae) n.turni = Math.floor(casuale(s) * schema.length);
  }
  // Chi punta di nascosto si scopre solo colpendo. Se qualcuno lo provoca, o se ne resta uno solo, si sa già
  const nascosta = (s, n) => D.nemici[n.tipo].mira === 'nascosta' && !provocatore(s) && vivi(s.eroi).length > 1;
  // Chi provoca attira i colpi a bersaglio singolo; se il bersaglio è caduto, si passa al primo in piedi
  const provocatore = s => s.eroi.find(e => e.provoca && e.pv > 0) || s.eroi.find(e => e.attira && e.pv > 0);   // provoca: fino al suo turno. attira: per un certo numero di colpi
  function miraAttuale(s, n, provocato = provocatore(s), a = azioneDi(s, n)) {
    if (provocato) return provocato;
    const { mira } = D.nemici[n.tipo], tank = a.accusa && ha(s, 'caproEspiatorio') && diRuolo(s, 'tank');
    if (tank?.pv > 0) return tank;
    const b = mira === 'ferito' ? mirato(s) : mira === 'reo' ? reo(s) : unita(s, n.mira);   // le Leonesse cambiano mira se si cura chi puntavano, chi cerca un colpevole se cambia chi ha più reati
    return b.pv > 0 ? b : vivi(s.eroi)[0] || b;
  }
  function piuFerito(s) {
    return vivi(s.nemici).filter(n => n.pv < n.pvMax).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0];
  }
  // Rimettere il vetro o rialzare lo scudo
  const daSaldare = (s, n, a) => (a.tutti ? vivi(s.nemici) : [n]).filter(x => (a.cupola ? !x.scudo && scudoMassimo(s, x) : x.lastre < lastreMassime(x)));
  // Chi riceve cure o scudi da un compagno. Uno scudo si dà solo a chi non ne ha, e mai a chi ha già il suo, che torna intero da solo
  const daCurare = (s, a) => (a.tutti ? vivi(s.nemici).filter(n => n.pv < n.pvMax) : [piuFerito(s)].filter(Boolean));
  function daScudare(s, a) {
    const senza = vivi(s.nemici).filter(n => !n.scudo && !scudoMassimo(s, n)).sort((x, y) => x.pv / x.pvMax - y.pv / y.pvMax);
    return a.tutti ? senza : senza.slice(0, 1);
  }
  const quantoDona = (a, n) => Math.round(unaVita(n) * a.parte);
  // Chi si può riportare in campo: l'ultimo caduto di quelli che c'erano dall'inizio, mai un capo né chi sa farlo anche lui
  const daRialzare = s => s.nemici.findLast(n => n.pv <= 0 && !n.evocato && !n.chi && !D.nemici[n.tipo].capo && !faTipo(n.tipo, 'rianima'));
  function inutile(s, n, a) {
    return (a.tipo === 'posa' && n.posa) || (a.tipo === 'riscrive' && !s.leggi) || (a.tipo === 'scrive' && !daScrivere(s, n).length) || (a.tipo === 'evoca' && (aiutanti(s) >= a.massimo || (a.unaVolta && n.chiamati))) || (a.tipo === 'prende' && !daPrendere(s, n, a).length) || (a.tipo === 'cura' && !piuFerito(s)) || (a.tipo === 'provoca' && !vivi(s.nemici).some(x => x.id !== n.id && !x.provoca)) || (a.tipo === 'scuda' && !daScudare(s, a).length) || (a.tipo === 'rianima' && (n.rianimato || !daRialzare(s))) || (a.tipo === 'mescola' && !!s.carte) || (a.tipo === 'acclama' && (!conPubblico(s) || s.favore <= -F.massimo)) ||
      (a.tipo === 'salda' && !daSaldare(s, n, a).length) || (a.tipo === 'scalda' && !vivi(s.nemici).some(x => x.id !== n.id && !rovente(x)));
  }
  // Al posto di una mossa che adesso non serve si usa la sua riserva, che a sua volta può averne una
  const serve = (s, n, id) => (D.azioniNemici[id].riserva && inutile(s, n, D.azioniNemici[id]) ? serve(s, n, D.azioniNemici[id].riserva) : id);
  function azioneDi(s, n, turno = n.turni) {
    if (n.lati && s.bivio) {                  // il lato scelto dalla squadra. Lasciato crescere fino in fondo, chi "tracima" colpisce tutti
      const { tracima } = D.nemici[n.tipo], id = n.lati[s.bivio.lato ?? 0], a = D.azioniNemici[id], scelta = a.tipo === 'cura' && !piuFerito(s) ? a.riserva : id, x = { id: scelta, ...D.azioniNemici[scelta] };
      return tracima && s.bivio.forza >= (regolaDel(n).pretende || massimoPeso()) && x.tipo === 'colpo' && !x.tutti ? { ...x, tutti: true, molt: x.molt * tracima, tracima: true } : x;
    }
    const d = D.nemici[n.tipo], schema = d.atti ? d.atti[n.barra - 1] : n.faseDue ? d.fase2.schema : d.schema;
    const id = schema[turno % schema.length];
    const scelta = serve(s, n, id);
    return { id: scelta, ...D.azioniNemici[scelta] };
  }
  const saldata = (s, n, a) => ({ ...(a.cupola ? { scudo: scudoMassimo(s, n) } : { lastre: Math.min(lastreMassime(n), n.lastre + a.lastre) }), esposto: 0 });
  // Quanto il pubblico cambia il danno di un colpo nemico: di solito solo se è contro il party
  function umore(s, a) {
    const sotto = Math.max(0, -s.favore) * (ha(s, 'facciaTosta') ? valore(s, 'facciaTosta').molt : 1);
    return a.pubblico ? 1 + a.pubblico * (sotto - Math.max(0, s.favore)) : 1 + F.nemici * sotto;
  }
  // Quanto braci e spore indeboliscono un colpo. Con un tank in piedi quelli forti restano interi: tocca a lui prenderli
  function fiacca(s, n, a) {
    const B = G.braci, forte = a.molt >= B.colpoForte, { fiacca: come, fiaccaMassimo } = D.passive.sporeVive;
    const una = tutti => (a.tutti ? tutti : !forte ? B.fiacca : s.eroi.some(e => e.pv > 0 && D.personaggi[e.id].ruolo === 'tank') ? 0 : B.fiaccaForti);
    return 1 - (1 - n.braci * una((sinergia(s, 'pietraRovente') || B).fiaccaTutti)) * (1 - Math.min(n.spore || 0, fiaccaMassimo) * come * una(B.fiaccaTutti));
  }
  // Quanto è cresciuto il lato scelto, la barra a cui è, e i buff che la squadra ha dimenticato
  const conRicordi = (s, n) => (n.lati && s.bivio ? piuLato(s) * (D.nemici[n.tipo].forze?.[n.barra - 1] ?? 1) * (1 + n.ricordi * G.ricordi.buff) : 1);
  // tempo: quando arriverà il colpo
  // Con quanti errori sulle spalle della squadra partirebbe adesso un suo colpo: quelli in cui la regola non è rispettata si contano, il primo in cui lo è li azzera
  function errori(s, n) {
    const { id, pena, da } = regolaDel(n);
    if (!pena) return 0;
    if (id === 'pubblico') return Math.min(pena.massimo, Math.max(0, -s.favore));
    if (id === 'registro') return Math.min(pena.massimo, n.errori || 0);
    return (id === 'corte' ? evocatiVivi(s) > 0 : n.calore >= da) ? Math.min(pena.massimo, (n.errori || 0) + 1) : 0;
  }
  // regolare: il danno senza la pena. senzaErrore: quello che farebbe anche contro chi rispetta la regola
  function conPena(s, n, a, b, regolare, senzaErrore) {
    const quanti = errori(s, n);
    if (!quanti) return regolare;
    const { pena } = regolaDel(n), piu = Math.round(b.pvMax * quanti * (a.tutti ? pena.tutti : pena.parte));
    return quanti > 1 ? regolare + piu : Math.min(regolare + piu, Math.max(senzaErrore(), b.pv + (b.scudo || 0) - 1));
  }
  const dannoNemico = (s, n, a, b, protegge, tempo) => conPena(s, n, a, b, dannoRegolare(s, n, a, b, protegge, tempo), () => dannoRegolare(s, n.calore ? { ...n, calore: 0 } : n, a, b, protegge, tempo));
  // Le ombre e le zone già finite seguono già la vita della squadra, e nei Sotterranei un miniboss segue la sua ondata: lì vale il suo attacco pieno
  function forzaSu(s, n, b) {
    const { peso, uguali, pieno } = regolaDel(n), segue = s.adatta || s.ondata;
    if (s.misura || (segue && !pieno)) return n.attacco;
    if (segue) return n.attacco * pieno / D.nemici[n.tipo].attacco;
    return uguali ? b.pvMax * uguali : n.attacco + b.pvMax * (peso || 0);
  }
  const dannoRegolare = (s, n, a, b, protegge, tempo) =>
    Math.round(forzaSu(s, n, b) * spinta(n) * conRicordi(s, n) * (a.molt + (a.perStrato || 0) * b.cerone + (a.perReato || 0) * b.reati) * (1 + (a.rotte || 0) * (lastreMassime(n) - n.lastre)) * umore(s, a) * furia(s, tempo) * (1 - fiacca(s, n, a)) * (n.maledetto ? 1 - Math.max(tratto(s, 'malocchio', 'danno', 0), conPassiva(s, 'cordoglio')?.pv > 0 ? D.passive.cordoglio.fiacca : 0) : 1) * conPallore(b) * (b.nonMorto ? tratto(s, 'pelleFredda', 'subiti', 1) : 1) * (1 + n.calore * G.caloreDanno * (ha(s, 'tempra') ? valore(s, 'tempra').molt : 1)) * (protegge && ha(s, 'baluardo') ? valore(s, 'baluardo').molt : 1) *
      (ha(s, 'vetro') && protagonista(b) ? valore(s, 'vetro').subiti : 1) * buffMeta(s, 'lanaGrossa', 'subiti', 1) * (1 - nodiMeta(s, b.id, 'parte')) * pesoSu(s, b)) + Math.round(b.pvMax * (a.parteReato || 0) * b.reati);

  // Un colpo contro chi ha Granito si divide: una parte la subisce, il resto torna a chi attacca. Senza Granito riflette solo Spigoli
  const paraGranito = s => difende(s, 'granito', D.skill.granito.para), riduceProvocando = (s, id = 'provocazione') => difende(s, id, D.skill[id].riduce);
  function impatto(s, b, pieno) {
    const { passiva, skill } = D.personaggi[b.id], attira = b.provoca && skill.find(id => D.skill[id].riduce);
    const danno = b.granito ? Math.round(pieno * (1 - paraGranito(s))) : pieno;
    if (passiva !== 'spigoli') return { danno: attira ? Math.round(danno * (1 - riduceProvocando(s, attira))) : danno, riflesso: pieno - danno };   // con Pelle di pietra ce l'hanno anche gli altri
    const subito = b.provoca ? Math.round(danno * (1 - riduceProvocando(s))) : danno;
    if (!b.granito) return { danno: subito, riflesso: Math.round(pieno * percentoSpigoli(b) / 100 * tratto(s, 'eco', 'molt', 1)) };
    return { danno: subito, rompe: haNodo(s, 'granitoRompe'), riflesso: Math.round((pieno - danno) * (1 + nodo(s, 'granitoRompe', 'danno', 0)) * tratto(s, 'eco', 'molt', 1)) };
  }
  const percentoSpigoli = b => D.passive.spigoli.percento + b.riflesso;

  // --- Parata ----------------------------------------------------------
  const PA = G.parata;
  const filoMassimo = s => D.passive.sangueFreddo.massimo + nodo(s, 'filoLungo', 'massimo', 0);
  const parante = s => { const e = diRuolo(s, 'parata'); return e?.pv > 0 ? e : null; };
  const coperto = (s, b) => b.protetto > 0 && !!parante(s);
  // La squadra in fila, da davanti a dietro
  const fila = s => [...s.eroi].sort((a, b) => D.fila.indexOf(D.personaggi[a.id].ruolo) - D.fila.indexOf(D.personaggi[b.id].ruolo));
  // Chi prende un colpo nemico. Uno che perfora continua su chi sta dietro, e una parata riuscita lo ferma nel punto di chi è protetto.
  // quota: quanto del colpo arriva a ognuno. salvi: chi una parata riuscita risparmia oltre a chi è protetto. difeso: quello il cui colpo passa a chi para, prima che ci pensi la Guardia di John
  function colpitiDa(s, a, mira) {
    const lui = unita(s, 'lui'), protegge = !a.tutti && mira.id === 'lei' && lui?.pv > 0 && lui.guardia > 0 && !coperto(s, mira);
    const f = a.perfora ? fila(s) : [], colpiti = a.tutti ? vivi(s.eroi) : [protegge ? lui : mira, ...f.slice(f.findIndex(b => b.id === mira.id) + 1).filter(b => b.pv > 0)];
    const difeso = colpiti.find(b => coperto(s, b)), quota = b => (a.perfora ? a.perfora ** colpiti.indexOf(b) : 1);
    return { protegge, colpiti, difeso, quota, salvi: a.perfora && difeso ? colpiti.slice(colpiti.indexOf(difeso) + 1) : [] };
  }
  // Come si divide il colpo dopo la parata: [{ b, danno }]
  function dopoParata(s, difeso, pieno, esito) {
    const e = parante(s), quota = (b, parte) => ({ b, danno: Math.round(pieno * parte) });
    if (esito === 'perfetta') return [];
    if (esito === 'blocco') return [quota(e, PA.blocco)];
    const resta = tratto(s, 'parolaData', 'resta', 1);
    return difeso === e ? [quota(e, PA.fallita.solo * resta)] : [quota(e, PA.fallita.lui * resta), quota(difeso, PA.fallita.protetto * resta)];
  }
  // Il nemico sta per colpire chi è protetto? Dice chi è
  function daParare(s, n) {
    const a = azioneDi(s, n);
    if (a.tipo !== 'colpo') return null;
    return colpitiDa(s, a, miraAttuale(s, n)).difeso?.id ?? null;
  }
  // Dove conta la bravura i colpi forti si fermano a mano anche se nessuno è coperto: chi verrebbe colpito, o null
  function daDifendere(s, n) {
    const a = azioneDi(s, n);
    if (!s.conti || !aMano(s, a)) return null;
    const { colpiti, difeso } = colpitiDa(s, a, miraAttuale(s, n));
    return difeso ? null : colpiti.map(b => b.id);
  }
  // Con l'Assassino in piedi ci si difende con la sua barra, più calma e più larga, si fermano anche i colpi su tutti e ogni colpo fermato gli dà Filo
  const maestro = s => (s.conti ? parante(s) : null);
  const aMano = (s, a) => a.mano || !!(a.tutti && a.tipo === 'colpo' && maestro(s));
  const regoleBarra = (s, mano = !!s.contro || !!s.parata?.mano) => (mano && !(maestro(s) && !s.contro) ? { ...PA, ...G.contrattacco.barra } : PA);
  function nuovaBarra(s, mano) {
    const PA = regoleBarra(s, mano), tra = (da, a) => da + casuale(s) * (a - da), centro = PA.centro + nodo(s, 'manoFerma', 'largo', 0) + (ha(s, 'occhioAllenato') ? valore(s, 'occhioAllenato').largo : 0) + (ha(s, 'manoSicura') ? valore(s, 'manoSicura').largo : 0), bordo = PA.bordo + nodo(s, 'bordiLarghi', 'largo', 0) + (ha(s, 'manoSicura') ? valore(s, 'manoSicura').largo : 0), lato = centro / 2 + bordo + PA.margine;
    const barra = { inizio: 0, verso: casuale(s) < 0.5 ? -1 : 1, mezzo: tra(lato, 1 - lato), centro, bordo, velocita: tra(...PA.velocita), onda: PA.onda, ritmo: tra(...PA.ritmo), fase: tra(0, 2 * Math.PI) };
    do barra.inizio = casuale(s); while (Math.abs(barra.mezzo - barra.inizio) < PA.lontano);   // si ripete la partenza e non il verde: per lei c'è sempre posto, anche con il giallo più largo
    return barra;
  }
  // Dov'è il segno dopo tanti millisecondi, da 0 a 1; null se è già andato e tornato
  function posizioneParata(b, ms) {
    const t = ms / 1000, w = 2 * Math.PI * b.ritmo, strada = b.velocita * (t + b.onda / w * (Math.cos(b.fase) - Math.cos(w * t + b.fase)));
    const andata = b.verso > 0 ? 1 - b.inizio : b.inizio, torna = strada - andata;
    if (torna >= 1) return null;
    return torna <= 0 ? b.inizio + b.verso * strada : b.verso > 0 ? 1 - torna : torna;
  }
  // ms: quando si è toccato, null se non si è toccato
  function esitoParata(b, ms) {
    const x = ms === null ? null : posizioneParata(b, ms), d = x === null ? Infinity : Math.abs(x - b.mezzo);
    return d <= b.centro / 2 ? 'perfetta' : d <= b.centro / 2 + b.bordo ? 'blocco' : 'fallita';
  }
  // Auto non ha riflessi: l'esito è a caso, in proporzione a quanto sono larghi verde e giallo su questa barra, e questo è il momento in cui tocca per ottenerlo (null: non tocca)
  function parataAutomatica(s) {
    const PA = regoleBarra(s), { centro, bordo } = s.parata, presa = 1 - (1 - PA.auto.perfetta - PA.auto.blocco) * PA.bordo / bordo, perfetta = Math.min(presa, PA.auto.perfetta * centro / PA.centro);
    const x = casuale(s), esito = x < perfetta ? 'perfetta' : x < presa ? 'blocco' : 'fallita';
    let ms = null;
    if (esito !== 'fallita') for (ms = 0; esitoParata(s.parata, ms) !== esito;) ms += 4;
    return { esito, ms };
  }
  function affila(s, ev, e, quanto) {
    const filo = Math.min(filoMassimo(s), e.filo + quanto);
    if (e.pv > 0 && filo > e.filo) cambia(ev, e, { filo });
  }
  const rimandaParata = s => PA.rimanda * piuSkill(s, D.personaggi[diRuolo(s, 'parata').id].skill.find(id => D.skill[id].copre));
  // Il colpo passa a chi para. Dice se è arrivato anche a chi era protetto
  function para(s, ev, n, difeso, pieno, esito, riparo) {   // riparo: una parata riuscita vale per tutta la squadra
    const e = parante(s);
    ev.push({ tipo: 'esitoParata', id: e.id, contro: n.id, chi: difeso.id, esito, riparo });
    cambia(ev, difeso, { protetto: 0 });
    for (const { b, danno } of dopoParata(s, difeso, pieno, esito)) {
      infliggi(s, b, danno, ev);
      cambiaEnergiaPropria(s, ev, b, G.energiaPropria.colpo);
      if (protagonista(b) && !solitario(s)) cambiaEnergia(s, ev, G.energiaColpoSubito);
    }
    if (esito === 'fallita') return true;
    curaTratto(s, ev, difeso, 'manoTesa');
    if (difeso.pv > 0 && difeso.reati && ha(s, 'testimoneMuto')) cambia(ev, difeso, { reati: 0 });
    affila(s, ev, e, D.passive.sangueFreddo[esito]);
    if (esito === 'blocco') return false;
    const altri = vivi(s.nemici).filter(x => x !== n), { faseDue } = n, rimanda = pieno * rimandaParata(s) * (1 + nodo(s, 'rimandaPiu', 'danno', 0));
    cambiaPunti(s, ev, (ha(s, 'puntoParata') ? valore(s, 'puntoParata').punti : 0) + tratto(s, 'filoTeso', 'punti', 0));
    if (protagonista(difeso) && ha(s, 'fiducia') && s.intesa < intesaMassima(s)) {
      s.intesa = Math.min(intesaMassima(s), s.intesa + valore(s, 'fiducia').livelli);
      ev.push({ tipo: 'intesa', intesa: s.intesa });
    }
    infliggi(s, n, rimanda, ev, { vero: true });
    if (n.faseDue === faseDue) rompi(s, ev, n, PA.lastre);
    if (ha(s, 'controluce') && n.pv > 0 && n.scudo > 0) {
      cambia(ev, n, { scudo: 0 }, 'stato');
      scudoCeduto(s, ev, n);
    }
    if (ha(s, 'rimpallo')) for (const x of altri) infliggi(s, x, rimanda * valore(s, 'rimpallo').molt, ev, { vero: true });
    return false;
  }
  // La rabbia di chi doveva essere protetto: avanza di un turno
  function siArrabbia(s, ev, b) {
    ev.push({ tipo: 'rabbia', id: b.id });
    b.attesa = Math.max(0, b.attesa - intervallo(b));
    spostato(s, ev, 'anticipo', b);
  }

  // Calore di un nemico dopo la sua azione
  const limitaCalore = c => Math.max(0, Math.min(G.caloreMassimo, c));
  const caloreDopo = (n, a) => (a.sfoga ? 0 : limitaCalore(n.calore + (D.nemici[n.tipo].scalda || 0) + (a.scaldaSe || 0)));

  // Com'è un nemico dopo quello che subisce a inizio turno
  function dopoBruciato(s, n) {
    for (const [danno, reazione] of [[n.rogo, true], [n.spore && dannoSpore(s, n), false]]) if (danno) {
      const r = colpito(s, n, danno, false, false, reazione);
      if (r.pv <= 0) return r;
      n = { ...n, pv: r.pv, scudo: n.scudo - r.assorbito };
    }
    if (n.sangue?.length) {
      const pv = Math.max(0, n.pv - puroSu(n, n.sangue[0]));
      if (pv <= 0) return { pv, assorbito: 0 };
      n = { ...n, pv };
    }
    const x = n.ferita ? colpito(s, n, n.ferita, true) : { pv: n.pv, assorbito: 0 }, scudo = n.scudo - x.assorbito;
    if (x.pv <= 0 || !brucia(n)) return { ...x, scudo };
    const y = colpito(s, { ...n, pv: x.pv, scudo }, dannoBruciando(s, n), ha(s, 'vetroRovente'), ha(s, 'codaCometa'));
    return { ...y, scudo: scudo - y.assorbito };   // scudo: quanto gliene resta
  }
  // Vita e scudo di un nemico dopo quello che ha addosso. dopo: lui com'è in quel turno, già nella barra nuova se una è finita
  function aInizioTurno(s, prima, dopo) {
    if (dopo.barra !== prima.barra) return { pv: dopo.pv, scudo: dopo.scudo, barra: dopo.barra, lastre: dopo.lastre, dono: 0 };
    const { pv, scudo } = dopoBruciato(s, prima);
    return { pv, scudo, ...(!scudo && prima.dono && { dono: 0 }) };
  }
  const altraBarra = (s, n) => n.barra < barreDi(n) && !(s.schiera && gruppo(s).barra);   // finita questa ne comincia un'altra
  // Il fuoco agisce prima della mossa: può far passare un boss alla fase 2, o alla barra dopo, che cambiano quello che farà
  function dopoFuoco(s, n) {
    const f = !s.schiera && D.nemici[n.tipo].fase2, pv = soffre(n) ? dopoBruciato(s, n).pv : n.pv;
    if (pv <= 0 && altraBarra(s, n) && !D.nemici[n.tipo].trono) return { ...n, pv: n.pvMax, scudo: scudoMassimo(s, n), barra: n.barra + 1, turni: 0, posa: 0, risposto: false, sporco: false, inCarica: false, marchiato: 0, sbilanciato: 0, provoca: 0, dono: 0, fuoco: 0, braci: dopoBruciato(s, { ...n, fuoco: 0, braci: 0 }).pv > 0 ? n.braci : braciDopoBarra(s, n), rogo: 0, spore: 0, ferita: 0, sangue: [], esposto: 0, maledetto: 0,
      ...(n.lati && { giro: 0, ricordi: D.nemici[n.tipo].ricorda === n.barra + 1 ? scordato(s, 'buff')?.buff.length || 0 : n.ricordi }) };
    return f?.soglia && !n.faseDue && pv > 0 && pv <= n.pvMax * f.soglia ? { ...n, faseDue: true, velocita: f.velocita, turni: 0, ...(f.lastre && { lastre: f.lastre, esposto: 0 }) } : n;
  }

  // Cosa farà ogni nemico al suo prossimo turno: id -> intenzione. Si scorre l'ordine dei turni, perché i colpi
  // di chi agisce prima consumano Guardia, scudi e vita, e i mantici scaldano gli altri.
  // Il danno è quello tolto alla vita, assorbito quello che ferma lo scudo; cade: il bersaglio può cadere.
  // colpi: una voce per ogni bersaglio. Fuori da colpi, bersaglio e danno sono quelli del colpo più grave.
  // La Guardia si ricarica al turno di John
  // radici { da, quante, colpi } e interessi { debiti, colpi }: quello che la regola di un boss toglie a tutti dopo quella mossa, senza far cadere nessuno. premio: finisce una posa che nessuno ha colpito forte
  // La fila come sarà quando toccherà a id, contando da quel momento
  function filaAlTurnoDi(s, id) {
    const fila = inFila(s);
    for (let u = primo(fila); ; u = primo(fila)) {
      const adesso = u.attesa;
      avanzaFila(u);
      if (u.id === id) return fila.map(x => ({ ...x, attesa: x.attesa - adesso }));
    }
  }
  const colpoDietro = (s, chi, b, tempo) => impatto(s, b, Math.round(dannoNemico(s, chi, azioneSegue(chi), b, false, tempo))).danno;
  function previsioni(s) {
    const finto = { ...s, eroi: s.eroi.map(e => ({ ...e })), nemici: s.nemici.map(n => ({ ...n })) }, lui = unita(finto, 'lui'), esiti = {}, iniziati = new Set([s.attore]);
    const calore = Object.fromEntries(s.nemici.map(n => [n.id, n.calore]));
    let secondaVita = ha(s, 'secondaVita') && !s.secondaVitaUsata;
    const salvo = () => secondaVita;   // il prossimo che cade resta in piedi
    const quantoSalva = () => { secondaVita = false; return valore(s, 'secondaVita').vita; };
    const riassumi = (colpi, resto) => {
      const [grave] = [...colpi].sort((a, b) => b.cade - a.cade || b.danno - a.danno);
      return { ...resto, bersaglio: grave.id, danno: grave.danno, assorbito: grave.assorbito, cade: grave.cade, colpi };
    };
    const smette = e => { if (e.unione?.turni === 1) e.attira = 0; };   // dopo il suo ultimo turno la promessa finisce, e i colpi non vanno più su di lui
    for (const e of finto.eroi) if (e.id === s.attore) smette(e);
    // Un round che comincia prima di quel turno può assolvere la squadra: via i reati, e chi porta la toga la perde
    let giro = round(s), { serie = 0, infranta, attive = [] } = s.leggi || {}, inVigore = attive.length > 0;
    const passaRound = () => {
      if (inVigore) serie = infranta ? 0 : serie + 1;
      infranta = false;
      inVigore = true;
      const assolti = serie >= serieAssolta(s), giudici = finto.nemici.filter(n => n.pv > 0 && segue(n, 'leggi'));
      for (const n of giudici) Object.assign(n, { scoperto: +assolti }, assolti && { pv: Math.max(1, n.pv - Math.round(unaVita(n) * regolaDel(n).premio.parte)) });
      if (ha(s, 'carteAccese')) for (const n of vivi(finto.nemici)) n.braci = Math.max(n.braci, Math.min(braciMassime(s), n.braci + valore(s, 'carteAccese').braci));
      if (!assolti) return;
      serie = 0;
      if (giudici.length) for (const e of vivi(finto.eroi)) e.reati = 0;
    };
    // Chi arriva o cade prima del turno di un altro cambia quello che l'altro farà
    const arriva = (n, tipo, altro) => { const u = { id: 'arriva' + finto.nemici.length, tipo, lato: 'nemici', evocato: true, pv: 1, pvMax: 1, scudo: 1, lastre: D.nemici[tipo].lastre || 0, calore: 0, barra: 1, velocita: D.nemici[tipo].velocita, ...altro }; finto.nemici.push({ ...u, attesa: n.attesa + intervallo(u) }); };
    const cadeNemico = (u, scoppia) => {      // scoppia: quanto toglie ai suoi, se cade prima di esplodere da solo
      u.pv = 0;
      if (scoppia) for (const x of vivi(finto.nemici)) x.pv = Math.max(1, x.pv - puroSu(x, unaVita(x) * scoppia));
      if (finto.carte?.di === u.id) finto.carte = null;
      if (u.evocato && !evocatiVivi(finto)) for (const n of vivi(finto.nemici)) if (segue(n, 'corte')) Object.assign(n, { errori: 0, esposto: 1 });
      if (!u.chi) return;
      const e = unita(finto, u.chi), n = unita(finto, u.da);
      if (e) Object.assign(e, { preso: 0, pv: Math.round(e.pvMax * G.presi.torna), attesa: u.attesa + intervallo(e) });
      if (n?.radici && !vivi(finto.nemici).some(x => x.chi && x.da === n.id)) n.radici = 0;
    };
    // Quello che una regola toglie a tutti dopo la mossa: [{ id, danno, assorbito }]
    const toglieTutti = parte => vivi(finto.eroi).map(e => {
      const { perso: danno, assorbito, pv } = colpito(s, e, senzaCadere(e, parte));
      Object.assign(e, { pv, scudo: e.scudo - assorbito });
      return { id: e.id, danno, assorbito };
    }).filter(c => c.danno || c.assorbito);
    for (const vero of vivi(finto.nemici).sort((a, b) => (Math.abs(a.attesa - b.attesa) < EPS ? 0 : a.attesa - b.attesa))) {
      for (; s.leggi && giro < round(s, s.tempo + vero.attesa); giro++) passaRound();
      const n = dopoFuoco(s, { ...vero, calore: calore[vero.id] }), bruciato = soffre(n) && dopoBruciato(s, n).pv <= 0;   // muore prima di agire
      const pronta = n.barra > vero.barra && haNodo(s, 'cambioCostume') && conPassiva(finto, 'fuoriTurno');
      if (pronta?.pv > 0) pronta.agguato = conCostume(pronta);   // le ferite gli hanno finito una barra: lei è già pronta quando lui colpisce
      const pulita = !bruciato && !!n.posa && segue(n, 'posa') && !n.sporco, salvi = !!s.bivio?.grazia && s.tempo + n.attesa <= s.bivio.fino + EPS;
      const tiene = pv => (salvi ? Math.max(1, pv) : pv);
      if (segue(n, 'posa')) n.posa = 0;
      let muore = bruciato, battuto = bruciato;   // battuto: è caduto per mano della squadra, non perché è esploso da solo
      if (soffre(vero)) lega(finto, [], vero, vero.pv - dopoBruciato(s, vero).pv);
      Object.assign(vero, { provoca: 0, seguito: false }, soffre(vero) && !bruciato && aInizioTurno(s, vero, n));   // da qui chi agisce dopo lo trova com'è a inizio turno
      const guarisce = (x, quanto) => { if (!bruciato) x.pv = Math.min(x.pvMax, x.pv + quanto); };   // chi è già guarito non chiama altre cure
      for (const e of vivi(finto.eroi)) if (!iniziati.has(e.id) && n.attesa >= e.attesa - EPS) {
        iniziati.add(e.id);
        const { passiva } = D.personaggi[e.id];
        if (usiPassiva(s, passiva)) e[passiva] = usiPassiva(s, passiva);
        e.provoca = 0;
        smette(e);
        if (e.cova) e.cova--;
        if (e.germogli) Object.assign(e, { pv: Math.min(e.pvMax, e.pv + quantoGermoglia(s, e)), germogli: e.germogli - 1 });
        if (e.cerone) {                       // il cerone agisce prima della sua mossa
          const { pv, assorbito } = colpito(s, e, dannoCerone(s, e));
          Object.assign(e, { pv: Math.max(1, pv), scudo: e.scudo - assorbito, cerone: e.cerone - 1 });
        }
      }
      if (vero.braci && !bruciato && haTratto(s, 'caldoBuono') && vivi(finto.eroi).length) {   // le braci che bruciano curano il più ferito
        const e = piuFeriti(finto)[0];
        e.pv = Math.min(e.pvMax, e.pv + accolta(e, Math.round(e.pvMax * D.tratti.caldoBuono.cura)));
      }
      if (oltreBivio(s, vero)) {              // agirà dopo la prossima scelta: per ora si sanno solo le due mosse
        const m = mosseDi(s, n, n.giro + 1);
        esiti[n.id] = { tipo: 'bivio', danno: 0, lati: m.lati, coperto: m.coperto, imposto: m.imposto };
        continue;
      }
      const resta = braciRestano({ ...s, eroi: s.eroi.map(e => ({ ...e, cova: unita(finto, e.id).cova })) }, n), restano = { braci: resta, spore: Math.max(0, (n.spore || 0) - 1) };   // una brace si spegne prima della sua mossa, e una spora si stacca
      if (!bruciato) Object.assign(vero, restano, { maledetto: Math.max(0, vero.maledetto - 1) });   // se poi segue un compagno colpisce com'è dopo il suo turno
      const a = azioneDi(finto, n), mira = miraAttuale(finto, n), inPiedi = vivi(finto.eroi);
      const tutti = inPiedi.length ? inPiedi : [mira];       // i colpi prima possono averli già fatti cadere tutti
      calore[n.id] = caloreDopo(n, a);
      if (a.tipo === 'scalda') {
        esiti[n.id] = { tipo: 'scalda', azione: a.id, danno: 0, scalda: a.scalda };
        for (const x of vivi(s.nemici)) if (x.id !== n.id) calore[x.id] = limitaCalore(calore[x.id] + a.scalda);
      } else if (a.tipo === 'acclama') {
        esiti[n.id] = { tipo: 'acclama', azione: a.id, danno: 0, favore: F.acclama };
        finto.favore = limitaFavore(finto.favore + F.acclama);
      } else if (a.tipo === 'salda') {
        esiti[n.id] = { tipo: 'salda', azione: a.id, danno: 0, lastre: a.lastre || 0, cupola: !!a.cupola, tutti: !!a.tutti };
        for (const x of daSaldare(finto, n, a)) Object.assign(x, saldata(s, x, a));
      } else if (a.tipo === 'ozia') {
        esiti[n.id] = { tipo: 'ozia', azione: a.id, danno: 0, cura: Math.min(n.pvMax - n.pv, Math.round(unaVita(n) * (a.curaSe || 0))), regala: a.regala || 0 };
      } else if (a.tipo === 'colpo' && !a.tutti && nascosta(finto, n)) {   // un esito per ognuno che può essere colpito, e chi agisce dopo non sa ancora com'è andata
        const prende = b => {
          const { protegge, colpiti, difeso } = colpitiDa(finto, a, b), chi = colpiti[0], pieno = Math.round(dannoNemico(finto, { ...n, ...restano }, a, chi, protegge, s.tempo + n.attesa) * smorzato(finto, colpiti));
          return difeso ? dopoParata(finto, difeso, pieno, 'fallita') : [{ b: chi, danno: impatto(s, chi, pieno).danno }];
        };
        const peggio = new Map();
        for (const { b, danno } of tutti.flatMap(prende)) if (danno >= (peggio.get(b) ?? 0)) peggio.set(b, danno);
        const dietro = !bruciato && chiSegue(finto, n);   // chi segue colpisce la stessa persona, chiunque sia
        const colpi = [...peggio].map(([b, danno]) => { const { assorbito, perso, pv } = colpito(s, b, danno + (dietro ? colpoDietro(finto, dietro, b, s.tempo + n.attesa) : 0)); return { id: b.id, danno: perso, assorbito, riflesso: 0, cade: !bruciato && tiene(pv) <= 0 && !salvo() }; });
        if (!bruciato) for (const e of finto.eroi) e.schiena = Math.max(0, e.schiena - 1);
        if (dietro) dietro.seguito = true;
        esiti[n.id] = riassumi(colpi, { tipo: 'colpo', azione: a.id, tutti: false, nascosta: true, ...(dietro && { segue: dietro.id }) });
      } else if (a.tipo === 'sfida') esiti[n.id] = { tipo: 'sfida', azione: a.id, bersaglio: mira.id, danno: 0 };
      else if (a.tipo === 'riscrive') esiti[n.id] = { tipo: 'riscrive', azione: a.id, danno: 0 };
      else if (a.tipo === 'scrive') esiti[n.id] = { tipo: 'scrive', azione: a.id, danno: 0, quanti: a.quanti };
      else if (a.tipo === 'posa') esiti[n.id] = { tipo: 'posa', azione: a.id, danno: 0 };
      else if (a.tipo === 'evoca') {
        esiti[n.id] = { tipo: 'evoca', azione: a.id, chi: a.chi, danno: 0, quanti: a.quanti || 1 };
        if (!bruciato) for (let i = 0; i < (a.quanti || 1) && aiutanti(finto) < a.massimo; i++) arriva(n, a.chi);
      }
      else if (a.tipo === 'prende') {
        const presi = daPrendere(finto, n, a);
        esiti[n.id] = { tipo: 'prende', azione: a.id, danno: 0, bersaglio: presi[0].id, presi: presi.map(e => e.id) };
        for (const e of presi) Object.assign(e, { preso: 1, pv: 0 });
        for (const e of presi) arriva(n, 'preso', { chi: e.id, da: n.id });
      } else if (a.tipo === 'cura') {
        const [ferito] = daCurare(finto, a);
        esiti[n.id] = { tipo: 'cura', azione: a.id, bersaglio: ferito.id, cura: curaNemico(s, a, ferito), tutti: !!a.tutti, danno: 0 };
        for (const x of daCurare(finto, a)) guarisce(x, curaNemico(s, a, x));
      } else if (a.tipo === 'provoca') {
        esiti[n.id] = { tipo: 'provoca', azione: a.id, danno: 0 };
        if (!bruciato) vero.provoca = 1;
      }
      else if (a.tipo === 'scuda') {
        const chi = daScudare(finto, a);
        esiti[n.id] = { tipo: 'scuda', azione: a.id, bersaglio: chi[0].id, scudo: quantoDona(a, chi[0]), tutti: !!a.tutti, danno: 0 };
        if (!bruciato) for (const x of chi) Object.assign(x, { scudo: quantoDona(a, x), dono: 1 });
      } else if (a.tipo === 'rianima') {
        const { id: bersaglio, tipo: chi } = daRialzare(finto);
        esiti[n.id] = { tipo: 'rianima', azione: a.id, bersaglio, chi, danno: 0 };
        if (!bruciato) arriva(n, chi);
      } else if (a.tipo === 'mescola') {
        esiti[n.id] = { tipo: 'mescola', azione: a.id, turni: a.turni, danno: 0 };
        if (!bruciato) finto.carte = { turni: a.turni, di: n.id };
      }
      else if (a.tipo === 'carica') {
        const dopo = azioneDi(finto, n, n.turni + 1), quando = s.tempo + n.attesa + intervallo(n);
        const provoca = provocatore(finto), ancora = provoca && (provoca.provoca ? n.attesa + intervallo(n) < provoca.attesa - EPS : provoca.unione?.turni !== 1);   // il colpo arriva prima che smetta di provocare
        const colpi = (dopo.tutti ? tutti : [miraAttuale(finto, n, ancora ? provoca : null, dopo)]).map(b => {
          const intero = Math.round(dannoNemico(finto, { ...n, calore: calore[n.id], braci: braciRestano(s, { braci: resta }), spore: Math.max(0, (n.spore || 0) - 2) }, dopo, b, false, quando) * difesaTra(s, n, n.attesa + intervallo(n)));
          const { danno } = coperto(finto, b) ? { danno: Math.round(intero * (b === parante(finto) ? PA.fallita.solo : PA.fallita.protetto) * tratto(finto, 'parolaData', 'resta', 1)) } : impatto(s, ancora ? b : { ...b, provoca: 0 }, intero);   // coperto: se la parata fallisce
          return { id: b.id, danno, assorbito: 0, cade: !salvo() && danno >= b.pv + b.scudo };
        });
        const { danno: dannoDopo, ...resto } = riassumi(colpi, { tipo: 'carica', azione: a.id, tutti: !!dopo.tutti, pubblico: !!dopo.pubblico });
        esiti[n.id] = { ...resto, danno: 0, dannoDopo };
      } else {
        const { protegge, difeso, quota, ...presi } = colpitiDa(finto, a, mira), colpiti = a.tutti ? tutti : presi.colpiti, spalla = !bruciato && risponde(finto, colpiti) && conPassiva(finto, 'fuoriTurno'), meno = smorzato(finto, colpiti);
        const fila = a.ritarda && !bruciato && filaAlTurnoDi(finto, n.id);
        const intero = b => Math.round(dannoNemico(finto, { ...n, ...restano }, a, b, protegge, s.tempo + n.attesa) * meno * quota(b)), pieno = difeso && intero(difeso);
        // Chi è coperto si conta come se la parata fallisse: è il peggio che può succedere
        const parati = difeso ? dopoParata(finto, difeso, pieno, 'fallita') : [], scoperti = colpiti.filter(b => b !== difeso);
        const daPrendere = [...scoperti.map(b => { const x = parati.find(y => y.b === b); return { b, piu: x ? x.danno : 0, ...impatto(s, b, intero(b)) }; }),
                            ...parati.filter(x => !scoperti.includes(x.b)).map(x => ({ ...x, piu: 0, riflesso: 0, parato: true }))];
        const arrivato = ({ b, danno, piu, riflesso, parato }) => {
          const { assorbito, perso, pv: resta } = colpito(s, b, danno + piu), pv = tiene(resta);
          const colpo = { id: b.id, danno: perso, assorbito, riflesso: pv > 0 || salvo() ? riflesso : 0, cade: !bruciato && pv <= 0 && !salvo() };
          if (bruciato) return colpo;
          if (fila && (pv > 0 || salvo())) colpo.posti = Math.abs(postiPersi(fila, b.id, u => u.attesa + (u.id === b.id ? a.ritarda : 0)));   // di quanti posti indietreggia
          Object.assign(b, { pv, scudo: b.scudo - assorbito, attesa: b.attesa + (a.ritarda || 0), ...(!parato && { granito: Math.max(0, b.granito - 1) }) });
          b.reati = reatiDopo(b, a);
          if (a.lento) Object.assign(b, { attesa: attesaCon(b, a.lento), lento: Math.max(b.lento, a.lento) });
          if (a.trucca || a.perStrato) b.cerone = a.trucca ? truccato(s, b, a.trucca) : 0;
          if (pv <= 0 && salvo()) b.pv = accolta(b, Math.round(b.pvMax * quantoSalva()));
          return colpo;
        };
        const dallaParata = x => !!(x.parato || x.piu), arrivati = new Map([...daPrendere].sort((x, y) => dallaParata(y) - dallaParata(x)).map(x => [x, arrivato(x)])), colpi = daPrendere.map(x => arrivati.get(x));   // la parata fallita arriva prima del resto
        // Chi segue i compagni colpisce subito dopo la stessa persona: il suo danno si legge insieme a quello del primo colpo
        const dietro = !bruciato && !a.tutti && chiSegue(finto, n), addosso = dietro && (difeso || colpiti[0]), suo = addosso && addosso.pv > 0 && colpi.find(c => c.id === addosso.id);
        if (suo) {
          const { assorbito, perso, pv: resta } = colpito(s, addosso, colpoDietro(finto, dietro, addosso, s.tempo + n.attesa)), pv = tiene(resta);
          Object.assign(suo, { danno: suo.danno + perso, assorbito: suo.assorbito + assorbito, cade: pv <= 0 && !salvo() });
          Object.assign(addosso, { pv, scudo: addosso.scudo - assorbito, granito: Math.max(0, addosso.granito - 1) });
          if (pv <= 0 && salvo()) addosso.pv = accolta(addosso, Math.round(addosso.pvMax * quantoSalva()));
          dietro.seguito = true;
        }
        if (a.succhia && piuFerito(finto)) guarisce(piuFerito(finto), Math.round(unaVita(piuFerito(finto)) * a.succhia));
        if (difeso && !bruciato) difeso.protetto = 0;
        if (!bruciato && !a.tutti && mira.attira && !mira.provoca) mira.attira--;
        if (protegge && !bruciato) lui.guardia--;
        if (!bruciato) for (const e of finto.eroi) e.schiena = Math.max(0, e.schiena - 1);
        if (spalla && spalla.pv > 0) Object.assign(spalla, { ...dopoRisposta(spalla), agguato: Math.max(0, spalla.agguato - 1) });
        const riflesso = colpi.reduce((t, c) => t + c.riflesso, 0), torna = colpito(s, { ...n, esposto: Math.max(0, n.esposto - 1) }, riflesso, false, ha(s, 'meridiana'));   // al suo turno smette di essere esposto
        const caduti = colpi.filter(c => c.cade).length;
        battuto ||= !!riflesso && torna.pv <= 0 && !altraBarra(s, n);
        muore = battuto || !!a.muore;
        if (riflesso && !bruciato) lega(finto, [], vero, n.pv - torna.pv);
        if (riflesso && !battuto && n.barra === vero.barra && torna.pv > 0) vero.pv = Math.max(1, vero.pv - (n.pv - torna.pv));
        if (conPubblico(s)) finto.favore = limitaFavore(finto.favore + caduti * F.caduta + (battuto && !n.evocato ? F.uccisione : 0));
        esiti[n.id] = riassumi(colpi, { tipo: 'colpo', azione: a.id, tutti: !!a.tutti, alPostoDi: protegge ? mira.id : null, riflesso: riflesso && torna.perso,
                                        ritarda: !!a.ritarda, perfora: !!a.perfora, ...debuffDi(a), pubblico: !!a.pubblico, trucca: a.trucca || 0, perStrato: !!a.perStrato, accusa: a.accusa || 0, perReato: !!(a.perReato || a.parteReato),
                                        scaldaSe: a.scaldaSe || 0, sfoga: !!a.sfoga, rotte: !!a.rotte, ...(suo && { segue: dietro.id }), ...(a.succhia && { succhia: true }), ...(a.muore && { scoppia: true }), para: difeso?.id ?? null, ...(s.conti && aMano(s, a) && !difeso && { mano: true }), ...(a.tracima && { tracima: true }) });
        if (difeso && !a.tutti) Object.assign(esiti[n.id], { bersaglio: difeso.id, danno: pieno, assorbito: 0 });   // il colpo intero, com'è prima della parata
      }
      if (muore) { cadeNemico(vero, battuto && D.nemici[n.tipo].scoppia); continue; }
      if (pulita) esiti[n.id].premio = true;
      const chi = n.chi && unita(finto, n.da);
      if (chi?.pv > 0 && segue(chi, 'presi')) {
        const { linfa, massimo } = regolaDel(chi), quante = chi.radici = Math.min(massimo, (chi.radici || 0) + 1), colpi = toglieTutti(linfa * quante);
        if (colpi.length) esiti[n.id].radici = { da: chi.id, quante, colpi };
      }
      const interessi = riscuoteQui(s, n) && pagati(s) ? toglieTutti(pagati(s) * (pattiDi(s).interessi || 0)) : [];
      if (interessi.length) esiti[n.id].interessi = { debiti: pagati(s), colpi: interessi };
    }
    return esiti;
  }
  // Chi può cadere per i colpi previsti
  const inPericolo = previste => [...new Set(Object.values(previste).flatMap(i => (i.colpi || []).filter(c => c.cade).map(c => c.id)))];
  const intenzione = (s, n) => previsioni(s)[n.id];

  function cambiaCalore(s, ev, n, calore) {
    if (calore === n.calore) return;
    const prima = rovente(n);
    cambia(ev, n, { calore });
    if (!prima && rovente(n) && ha(s, 'cuoreArdente')) cambiaEnergia(s, ev, valore(s, 'cuoreArdente').energia);
  }

  function azioneNemico(s, n, ev, esito = null) {   // esito: com'è andata la parata, se qualcuno è coperto
    const finePosa = !!n.posa && segue(n, 'posa'), pulita = finePosa && !n.sporco;
    if (finePosa) cambia(ev, n, { posa: 0, risposto: false, sporco: false });
    const a = azioneDi(s, n), calore = caloreDopo(n, a);
    n.turni++;
    decide(s, n);
    if (n.esposto) cambia(ev, n, { esposto: n.esposto - 1 });
    faiAzione(s, n, a, ev, esito);
    if (n.maledetto && n.pv > 0) cambia(ev, n, { maledetto: n.maledetto - 1 });
    if (n.corroso && n.pv > 0) cambia(ev, n, { corroso: n.corroso - 1 });
    if (n.tenacia && n.pv > 0) cambia(ev, n, { tenacia: n.tenacia - 1 });
    if (n.pv > 0) cambiaCalore(s, ev, n, calore);
    if (pulita && n.pv > 0) premia(s, ev, n);
    if (n.chi && n.pv > 0) mettonoRadici(s, ev, n);
    if (n.pv > 0 && riscuoteQui(s, n)) riscuote(s, ev);
  }
  // Il cerone di un colpo: prima lo consuma chi ne approfitta, poi se ne prende altro
  // Lo stesso per i reati: un'accusa ne aggiunge, un colpo che ne approfitta li toglie
  function sporca(s, ev, b, a) {
    indebolisci(ev, b, a);
    if (b.pv > 0 && reatiDopo(b, a) !== b.reati) cambia(ev, b, { reati: reatiDopo(b, a) });
    if (b.pv <= 0 || !(a.trucca || a.perStrato)) return;
    const cerone = a.trucca ? truccato(s, b, a.trucca) : 0;
    if (cerone !== b.cerone) cambia(ev, b, { cerone });
  }
  // Chi segue i compagni: appena un altro colpisce uno solo, colpisce anche lui la stessa persona. Una volta tra un suo turno e l'altro, e non se il colpo è stato parato
  const chiSegue = (s, n) => (D.nemici[n.tipo].segue ? null : vivi(s.nemici).find(x => x.id !== n.id && D.nemici[x.tipo].segue && !x.seguito));
  const azioneSegue = x => ({ id: D.nemici[x.tipo].segue, ...D.azioniNemici[D.nemici[x.tipo].segue] });
  function segueCompagno(s, ev, n, b) {
    const x = chiSegue(s, n);
    if (!x || b.pv <= 0) return;
    const a = azioneSegue(x), { danno } = impatto(s, b, Math.round(dannoNemico(s, x, a, b, false, s.tempo)));
    x.seguito = true;
    ev.push({ tipo: 'azioneNemico', id: x.id, azione: a.id, bersagli: [b.id], segue: n.id });
    if (b.granito) cambia(ev, b, { granito: b.granito - 1 });
    infliggi(s, b, danno, ev);
    cambiaEnergiaPropria(s, ev, b, G.energiaPropria.colpo);
  }
  function faiAzione(s, n, a, ev, esito) {
    if (a.tipo === 'scalda') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      for (const x of vivi(s.nemici)) if (x !== n) cambiaCalore(s, ev, x, limitaCalore(x.calore + a.scalda));
      return;
    }
    if (a.tipo === 'acclama') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      return applaudi(s, F.acclama);
    }
    if (a.tipo === 'salda') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      for (const x of daSaldare(s, n, a)) cambia(ev, x, saldata(s, x, a), a.cupola ? 'scudoRialzato' : 'vetroSaldato');
      return;
    }
    if (a.tipo === 'ozia') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      if (a.curaSe) cura(ev, n, Math.round(unaVita(n) * a.curaSe));
      if (a.regala) cambiaPunti(s, ev, a.regala);
      return;
    }
    if (a.tipo === 'sfida') {                 // chi provoca si prende anche la sfida
      const sfidato = miraAttuale(s, n);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [], sfidato: sfidato.id });
      return cambia(ev, n, { mira: sfidato.id, sfida: a.turni });
    }
    if (a.tipo === 'carica') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, chi: a.chi, bersagli: [] });
      cambia(ev, n, { inCarica: true });
      return;                                 // la mira resta quella già mostrata
    }
    if (a.tipo === 'riscrive') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      if (s.leggi) promulga(s, ev);
      return;
    }
    if (a.tipo === 'scrive') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      return scrive(s, ev, n, a.quanti);
    }
    if (a.tipo === 'posa') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      return cambia(ev, n, { posa: 1 });
    }
    if (a.tipo === 'evoca') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, chi: a.chi, bersagli: [] });
      if (a.unaVolta) cambia(ev, n, { chiamati: true });
      for (let i = 0; i < (a.quanti || 1) && aiutanti(s) < a.massimo; i++) {
        const nuovo = creaNemico(s, a.chi, true, a);
        ev.push({ tipo: 'evocato', id: nuovo.id, unita: { ...nuovo } });
      }
      return;
    }
    if (a.tipo === 'prende') {
      const presi = daPrendere(s, n, a);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: presi.map(e => e.id) });
      for (const e of presi) prende(s, ev, n, e);
      return;
    }

    if (a.tipo === 'cura') {
      const feriti = daCurare(s, a);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, curato: feriti[0].id, ...(a.tutti && { curati: feriti.map(x => x.id) }), bersagli: [] });
      for (const x of feriti) cura(ev, x, curaNemico(s, a, x));
      return;
    }
    if (a.tipo === 'provoca') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      return cambia(ev, n, { provoca: 1 });
    }
    if (a.tipo === 'scuda') {
      const chi = daScudare(s, a);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, scudati: chi.map(x => x.id), bersagli: [] });
      for (const x of chi) cambia(ev, x, { scudo: quantoDona(a, x), dono: 1 }, 'scudoRialzato', { dono: true });
      return;
    }
    if (a.tipo === 'rianima') {               // torna in campo un altro come lui, con meno vita: non dà premi, perché quelli sono già stati presi
      const caduto = daRialzare(s);
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, chi: caduto.tipo, bersagli: [] });
      cambia(ev, n, { rianimato: true });
      const nuovo = creaNemico(s, caduto.tipo, true, { vita: a.vita });
      ev.push({ tipo: 'evocato', id: nuovo.id, rialza: caduto.id, unita: { ...nuovo } });
      return;
    }
    if (a.tipo === 'mescola') {
      ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: [] });
      return copreCarte(s, ev, n, a);
    }

    const mira = miraAttuale(s, n, provocatore(s), a), attirato = !a.tutti && !!(mira.provoca || mira.attira);
    if (attirato && !mira.provoca) cambia(ev, mira, { attira: mira.attira - 1 });
    let riflesso = 0, rompe = false;
    const lui = unita(s, 'lui'), lei = unita(s, 'lei'), spalla = conPassiva(s, 'fuoriTurno');
    const { protegge, colpiti: presi, difeso, quota, salvi } = colpitiDa(s, a, mira), colpiti = esito === 'fallita' ? presi : presi.filter(b => !salvi.includes(b)), scoperti = colpiti.filter(b => b !== difeso), scudi = scoperti.filter(b => b.scudo).length;
    const fuoriTurno = risponde(s, colpiti), meno = smorzato(s, colpiti), insieme = inDifesa(s);   // insieme: John e Jane risponderanno
    ev.push({ tipo: 'azioneNemico', id: n.id, azione: a.id, bersagli: colpiti.map(b => b.id), alPostoDi: protegge ? mira.id : null, ...(difeso && { para: parante(s).id }) });
    for (const e of s.eroi) if (e.schiena) cambia(ev, e, { schiena: e.schiena - 1 });
    if (n.inCarica) cambia(ev, n, { inCarica: false });
    const sbagli = errori(s, n);
    if (protegge) cambia(ev, lui, { guardia: lui.guardia - 1 });
    const roccia = a.tutti && difeso && esito !== 'fallita' ? sinergia(s, 'dietroRoccia') : null, fermato = aMano(s, a) && esito && !difeso ? { perfetta: 0, blocco: G.contrattacco.blocco, fallita: 1 }[esito] : 1, parte = fermato * (!roccia ? 1 : esito === 'perfetta' ? 0 : roccia.blocco);   // quanto del colpo arriva agli altri
    const intero = b => Math.round(dannoNemico(s, n, a, b, protegge, s.tempo) * meno * quota(b)), passa = !difeso || para(s, ev, n, difeso, intero(difeso), esito, !!roccia);   // una parata riuscita ferma anche gli altri effetti del colpo
    const scotta = sinergia(s, 'pietraRovente') && scoperti.includes(conPassiva(s, 'spigoli')), interi = new Map(scoperti.map(b => [b, Math.round(intero(b) * parte)]));   // prima di colpire: chi cade a metà non cambia il colpo per gli altri
    if (aMano(s, a) && esito && !difeso) {
      ev.push({ tipo: 'esitoMano', id: n.id, chi: colpiti.map(b => b.id), esito });
      if (fermato < 1 && maestro(s)) affila(s, ev, maestro(s), D.passive.sangueFreddo[esito]);
      if (fermato < 1 && ha(s, 'applausoPunto')) cambiaPunti(s, ev, valore(s, 'applausoPunto').punti);
    }
    if (parte) for (const b of scoperti) {
      if (b.pv <= 0) continue;                // chi para può essere caduto prendendo il colpo di un altro
      const colpo = impatto(s, b, interi.get(b));
      if (b.granito) cambia(ev, b, { granito: b.granito - 1 });
      infliggi(s, b, fermato < 1 ? Math.min(colpo.danno, b.pv + b.scudo - 1) : colpo.danno, ev);   // chi passa la barra resta in piedi
      if (D.passive[D.personaggi[b.id].passiva].traccia && n.pv > 0 && !n.traccia) cambia(ev, n, { traccia: elementoDi(b) });
      sporca(s, ev, b, a);
      if (b.pv > 0) { riflesso += colpo.riflesso; rompe ||= !!colpo.rompe; }
      cambiaEnergiaPropria(s, ev, b, G.energiaPropria.colpo);
      if (protagonista(b) && !solitario(s)) cambiaEnergia(s, ev, G.energiaColpoSubito);
      if (a.ritarda && b.pv > 0) { b.attesa += a.ritarda; spostato(s, ev, 'ritardo', b); }
    }
    if (scotta && sinergia(s, 'pietraRovente')) accendi(s, ev, n, D.sinergie.pietraRovente.braci);
    if (difeso && passa && difeso.pv > 0) {
      sporca(s, ev, difeso, a);
      if (a.ritarda) { difeso.attesa += a.ritarda; spostato(s, ev, 'ritardo', difeso); }
      siArrabbia(s, ev, difeso);
    }
    if (a.rubaPunti && passa && fermato) cambiaPunti(s, ev, -a.rubaPunti);
    if (a.succhia && passa && fermato && colpiti.length && piuFerito(s)) {
      const ferito = piuFerito(s);
      ev.push({ tipo: 'succhia', id: n.id, curato: ferito.id });
      cura(ev, ferito, Math.round(unaVita(ferito) * a.succhia));
    }
    if (!a.tutti && passa && fermato) segueCompagno(s, ev, n, difeso || colpiti[0]);
    if (attirato && ha(s, 'calamita')) cambiaEnergia(s, ev, valore(s, 'calamita').energia);

    if (riflesso) {
      const altri = vivi(s.nemici).filter(x => x !== n), { faseDue } = n;
      infliggi(s, n, riflesso, ev, { riflesso: true, sotto: ha(s, 'meridiana') });
      chiudiMossa(s, ev);
      if (rompe && n.faseDue === faseDue) rompi(s, ev, n, 1);
      if (ha(s, 'schegge')) for (const x of altri) infliggi(s, x, riflesso * valore(s, 'schegge').molt, ev, { riflesso: true });
    }
    if (ha(s, 'scudoSpine')) for (let i = 0; i < scudi; i++) infliggi(s, n, valore(s, 'scudoSpine').danno, ev);
    if (insieme) for (const e of vivi(coppia(s))) if (n.pv > 0) {
      ev.push({ tipo: 'risposta', id: e.id, risposta: 'schiena', bersagli: [n.id] });
      colpoUlti(s, e, n, dannoInsieme(s, e), ev);
    }
    if (protegge && lui.pv > 0 && n.pv > 0 && ha(s, 'contrattacco')) {
      ev.push({ tipo: 'risposta', id: 'lui', risposta: 'contrattacco', bersagli: [n.id] });
      colpoEroe(s, lui, n, lui.attacco * valore(s, 'contrattacco').molt * moltDanno(s) * tifo(s) * grinta(lui), ev);
    }
    if (colpiti.includes(lui) && lei?.pv > 0 && lei.copertura && n.pv > 0) {
      ev.push({ tipo: 'risposta', id: 'lei', risposta: 'copertura', bersagli: [n.id] });
      cambia(ev, lei, { copertura: lei.copertura - 1 });
      colpoEroe(s, lei, n, lei.attacco * D.passive.copertura.molt * tratto(s, 'copreDuro', 'molt', 1) * moltDanno(s) * tifo(s) * grinta(lei), ev, ha(s, 'frecceFuoco'));
    }
    if (fuoriTurno && spalla.pv > 0 && n.pv > 0) {
      cambia(ev, spalla, dopoRisposta(spalla));
      attaccaFuoriTurno(s, ev, spalla, n, D.passive.fuoriTurno.molt, 'fuoriTurno');
    }
    if (n.pv > 0 && sbagli !== (n.errori || 0) && regolaDel(n).pena && !segue(n, 'pubblico')) cambia(ev, n, { errori: sbagli });
    if (a.muore && n.pv > 0) {                // è esploso addosso alla squadra: i suoi non si fanno niente
      cambia(ev, n, { pv: 0 }, 'morte');
      premioNemico(s, n);
      segnaBattuto(s, n);
      return;
    }
    if (n.sfida) cambia(ev, n, { sfida: unita(s, n.mira).pv > 0 ? n.sfida - 1 : 0 });
    if (!n.sfida) scegliMira(s, n);
  }

  // --- Auto ------------------------------------------------------------
  // Gioca in modo sensato ma non perfetto: prepara con Jane, conclude con John
  function sceltaAutomatica(s) {
    if (s.carte?.mazzo) {                     // la carta girata è quella: se è la mossa migliore si usa come sempre, se no sul bersaglio dove rende di più
      const m = sceltaAutomatica({ ...s, carte: null }), { scelta } = s.carte.mazzo;
      return !scelta || m.skill === scelta ? m : miglioreTra(s, [scelta]) || m;
    }
    if (dellaGilda(s.attore)) return sceltaGilda(s);
    if (s.leggi?.attive.length) return sceltaLecita(s);
    const m = sceltaMigliore(s);
    return annoia(s, m.skill) ? variante(s, m) || m : inRegistro(s).length ? siFaSentire(s, m) : m;
  }
  // Con il registro aperto: chi c'è dentro usa una mossa che costa, e gli altri gli lasciano un punto
  const inRegistro = s => vivi(s.nemici).flatMap(n => (segue(n, 'registro') ? scrittiDa(s, n) : []));
  function siFaSentire(s, m) {
    const eroe = unita(s, s.attore), scritti = inRegistro(s), b = unita(s, m.bersaglio), base = D.personaggi[eroe.id].skill[0], mosse = mosseEroe(eroe);
    if (b?.lato === 'nemici' && b.barra === barreDi(b) && abbatte(s, m.skill, b)) return m;
    if (scritti.includes(eroe.id)) return siSente(mossa(m.skill)) ? m : miglioreTra(s, mosse.filter(id => siSente(mossa(id)))) || m;
    const cura = m.skill === 'cura' && (grave(b) || inPericolo(previsioni(s)).includes(b.id));
    return cura || !siSente(mossa(m.skill)) || s.punti - costoDi(s, m.skill) >= scritti.length || blocco(s, base) ? m : miglioreTra(s, mosse.filter(id => !siSente(mossa(id)))) || m;
  }
  // Con le leggi: la mossa migliore, se è permessa o se salva qualcuno o chiude lo scontro. Altrimenti la migliore tra quelle permesse
  function sceltaLecita(s) {
    const m = sceltaMigliore(s), b = unita(s, m.bersaglio), nemici = vivi(s.nemici);
    const vietato = x => infrante(s, x.skill, unita(s, x.bersaglio) || nemici[0]).length > 0;
    if (!vietato(m)) return m;
    if (m.skill === 'cura' && (grave(b) || inPericolo(previsioni(s)).includes(b.id))) return m;
    if (b?.lato === 'nemici' && nemici.length === 1 && b.barra === barreDi(b) && abbatte(s, m.skill, b)) return m;
    const x = sceltaMigliore({ ...s, soloLecite: true });
    if (!bloccoMossa(s, x.skill) && !vietato(x)) return x;
    return miglioreTra(s, mosseEroe(unita(s, s.attore)), vietato) || m;
  }
  // La mossa che vale di più tra queste, con il suo bersaglio; null se non se ne può usare nessuna
  function miglioreTra(s, skill, vietato = () => false) {
    const eroe = unita(s, s.attore), nemici = vivi(s.nemici), prove = [];
    for (const id of skill) if (!bloccoMossa(s, id)) for (const y of bersagliValidi(s, id)) if (!vietato({ skill: id, bersaglio: y.id })) {
      const skill = id, k = D.skill[skill], danno = (k.molt ? dannoPrevisto(s, skill, y) : k.braci ? dannoBraci(s, k.braci) : 0) * (k.bersaglio === 'tutti' ? nemici.length : 1);
      const aiuto = k.bersaglio !== 'alleato' ? 0 : k.cura ? (1 - y.pv / y.pvMax) * 3 : 0.8 + (y.id === 'lui' ? 0.1 : 0);
      prove.push({ skill, bersaglio: y.id, vale: danno / eroe.attacco + aiuto + (k.marchia ? (y.marchiato ? -0.5 : 1) : 0) });
    }
    const [meglio] = prove.sort((x, y) => y.vale - x.vale);
    return meglio ? { skill: meglio.skill, bersaglio: meglio.bersaglio } : null;
  }
  // La squadra della gilda: ogni mossa ha un voto, in multipli dell'attacco di chi la fa. Contano i danni, le reazioni, gli scudi e chi rischia
  function sceltaGilda(s) {
    const eroe = unita(s, s.attore), nemici = vivi(s.nemici), eroi = vivi(s.eroi), rischia = inPericolo(previsioni(s));
    // Uno scudo che regge torna intero, e con una mossa forte rimanda la luce: lì il colpo è quasi sprecato
    const vale = (n, danno, k) => (danno <= 0 ? 0 : n.scudo > danno && !n.dono ? (forte(k) && D.nemici[n.tipo].riverbero ? -1 : 0.05) : (Math.min(danno, n.pv + n.scudo) / eroe.attacco) * (danno >= n.pv + n.scudo ? 1.3 : 1) + (n.scudo ? 0.8 : 0));
    const arrivano = Object.entries(previsioni(s)).filter(([id, i]) => i.tipo === 'colpo' && !i.tutti && unita(s, id).attesa < intervallo(eroe) + 20).map(([, i]) => i);
    function voto(id, bersagli) {
      const k = conNodi(s, id);
      let v = (k.guadagno ? (s.punti < puntiMassimi(s) ? 0.35 : 0) : -0.35 * costoDi(s, id)) - (annoia(s, id) ? 0.4 : 0), chiude = false;
      if (k.molt) {
        const reazioni = reazioniPreviste(s, id, bersagli), totale = new Map(bersagli.map(n => [n.id, Math.round(dannoPrevisto(s, id, n) * parteDi(s, k, n, bersagli))]));
        for (const r of reazioni) {
          for (const c of r.colpi) totale.set(c.id, (totale.get(c.id) || 0) + c.danno);
          v += 0.15 * (r.risonanza - s.risonanza) + (r.rogo * REAZIONI.rogo.turni) / eroe.attacco * 0.7 + r.corrode * 0.4 + r.cura.reduce((t, c) => t + c.cura / unita(s, c.id).pvMax, 0) * 3;
        }
        for (const [chi, danno] of totale) v += vale(unita(s, chi), danno, k);
        v += 0.1 * bersagli.filter(n => !n.traccia).length;
        if ([...totale].filter(([chi, danno]) => danno >= unita(s, chi).pv + (unita(s, chi).scudo || 0) && unita(s, chi).barra === barreDi(unita(s, chi))).length === nemici.length) chiude = true;
      }
      if (!chiude && infrante(s, id, bersagli[0]).length) v -= 2;   // una condanna costa vita a chi la fa: solo se salva qualcuno, o se lo scontro finisce lì
      // Vale quanto gli altri faranno in più prima del suo prossimo turno, o quanta difesa cade e per quanto resta fermo
      if (k.raduna) v += (nemici.length - 1) * 1.1 * Math.min(4, eroi.length - 1) * 0.6;
      if (k.spacca) v += D.nemici[bersagli[0].tipo].capo ? 0.6 + 4 * Math.max(0, difesa({ ...bersagli[0], sbilanciato: 0 })) : 0.3;
      if (k.stordisce) v += bersagli.reduce((t, n) => t + (parteDi(s, k, n, bersagli) === 1 ? (1 - resisteRitardo(n)) * k.stordisce : 0), 0) * 0.5;
      if (k.scuda) v += eroi.reduce((t, e) => t + Math.max(0, quantoScuda(s, eroe, id) - e.scudo) / e.pvMax * (rischia.includes(e.id) ? 8 : 3), 0);
      if (k.rigenera) v += eroi.reduce((t, e) => t + (e.germogli ? 0 : Math.min((e.pvMax - e.pv) / e.pvMax, k.parte * k.rigenera)), 0) * 3;
      if (k.rimargina) v += Math.min(1 - bersagli[0].pv / bersagli[0].pvMax, k.rimargina) * (rischia.includes(bersagli[0].id) || grave(bersagli[0]) ? 10 : 4);
      if (k.sovraccarica) v += k.piu * D.passive.tuono.molt * (k.sovraccarica - eroe.sovraccarico);
      if (k.spore) v += bersagli.reduce((t, n) => t + Math.min(k.spore, conNodi(s, 'sporeVive').massimo - n.spore), 0) * 0.35;
      if (k.copre) v += s.eroi.some(e => e.protetto) ? 0 : Math.max(0, ...arrivano.filter(i => i.bersaglio === bersagli[0].id).map(i => (i.cade ? 3 : 0) + i.danno / bersagli[0].pvMax * 2));
      if (k.provoca) v += eroe.pv < eroe.pvMax * 0.35 ? 0 : rischia.some(x => x !== eroe.id) ? 2.5 : eroi.length > 1 ? 0.6 : 0;
      return v;
    }
    const mosse = D.personaggi[eroe.id].skill.filter(id => !blocco(s, id)).flatMap(id => (colpisceTutti(s, id) ? [{ skill: id, bersaglio: null, su: nemici }] : bersagliValidi(s, id).map(b => ({ skill: id, bersaglio: b.id, su: b.lato === 'nemici' ? colpitiCon(s, id, b) : [b] }))));
    const { skill, bersaglio } = mosse.map(m => ({ ...m, voto: voto(m.skill, m.su) })).reduce((a, b) => (b.voto > a.voto + EPS ? b : a));
    return { skill, bersaglio };
  }
  // Quella mossa su quel nemico, o su chi provoca se si può colpire solo lui
  function usaSu(s, skill, b) {
    const validi = b?.lato === 'nemici' ? bersagliValidi(s, skill) : [], x = validi.length && !validi.includes(b) ? validi[0] : b;
    return { skill, bersaglio: x ? x.id : null };
  }
  // Davanti al pubblico non ci si ripete, a meno che il colpo uccida o la cura sia urgente. null se non c'è di meglio
  function variante(s, m) {
    const eroe = unita(s, s.attore), nemici = vivi(s.nemici), base = D.personaggi[eroe.id].skill[0], b = unita(s, m.bersaglio);
    const puo = id => id !== m.skill && !blocco(s, id), usa = (skill, x) => usaSu(s, skill, x);
    const conviene = puo('benedizione') && !(haNodo(s, 'primaTu') && ladro(s));   // chi ruba i turni si prenderebbe il suo
    if (m.skill === 'cura' && (grave(b) || inPericolo(previsioni(s)).includes(b.id))) return null;
    if (b?.lato === 'nemici' && abbatte(s, m.skill, b)) return null;
    const debole = [...nemici].sort((x, y) => x.pv / riduzione(s, x) - y.pv / riduzione(s, y))[0];
    if (eroe.unione) return miglioreTra(s, mosseEroe(eroe), x => annoia(s, x.skill));
    if (m.skill !== base) return usa(base, debole);
    const forte = [...nemici].sort((x, y) => y.pv - x.pv)[0], feriti = vivi(s.eroi).sort((x, y) => x.pv / x.pvMax - y.pv / y.pvMax);
    const prove = {
      prefica: () => (puo('veglia') && feriti[0].pv < feriti[0].pvMax * 0.85 ? usa('veglia') : puo('fossa') ? usa('fossa') : null),
      lui: () => (puo('affondo') && nemici.some(n => n.marchiato) ? usa('affondo', nemici.find(n => n.marchiato)) : puo('spazzata') ? usa('spazzata') : null),
      lei: () => (puo('marchio') && !forte.marchiato ? usa('marchio', forte) : puo('frecciaGelida') ? usa('frecciaGelida', forte) : null),
      healer: () => (puo('cura') && feriti[0].pv < feriti[0].pvMax * 0.85 ? usa('cura', feriti[0]) : conviene ? usa('benedizione', bersagliValidi(s, 'benedizione').find(protagonista) || bersagliValidi(s, 'benedizione')[0]) : null),
      tank: () => (puo('granito') ? usa('granito', eroe) : puo('provocazione') ? usa('provocazione', eroe) : null),
      spalla: () => (puo('unoDue') ? usa('unoDue', debole) : puo('agguato') ? usa('agguato', eroe) : null),
      parata: () => (puo('parata') && !s.eroi.some(e => e.protetto) ? usa('parata', feriti[0]) : puo('colpoDiGrazia') ? usa('colpoDiGrazia', debole) : null),
      dot: () => (puo('fiammata') && forte.braci >= 2 ? usa('fiammata', forte) : puo('spargiBraci') ? usa('spargiBraci') : null),
    };
    return (prove[eroe.id] || prove[D.personaggi[eroe.id].ruolo])();
  }
  // Scudi e chi rinasce: il danno che una mossa fa di solito, contando il critico se è probabile, e se così sarebbe sprecata
  function dannoAtteso(s, id, n) {
    const eroe = mossa(id).combinata ? null : autoriDi(s, id)[0];
    return dannoIntero(s, id, n) * (mossaCerta(s, id) || (s.conti ? saraCritico(s, eroe, n) : probCritico(s, eroe, n) >= 0.5) ? moltMossa(s, id, n) : 1);
  }
  const delicato = n => (n.scudo > 0 && !n.dono) || rinasceAncora(n);   // uno scudo regalato non torna intero: colpirlo non è mai sprecato
  const abbatte = (s, id, n) => (delicato(n) || n.scudo > 0 ? dannoAtteso(s, id, n) >= n.pv + n.scudo || passaSotto(s, id, n) >= n.pv : dannoPrevisto(s, id, n) >= n.pv);
  const aVuoto = (s, id, n) => !!n.immune && !!mossa(id).molt && dannoPrevisto(s, id, n) <= 0;   // è immune a quel colpo
  const sprecata = (s, id, n) => aVuoto(s, id, n) || delicato(n) && !abbatte(s, id, n) &&
    (n.scudo > 0 && !n.dono ? dannoAtteso(s, id, n) < n.scudo : n.pv - dannoAtteso(s, id, n) < n.pvMax * sogliaRinascita(n));
  // Una ulti contro chi rinasce si tiene per finirlo, a meno che sia ancora quasi intero
  const inGuardia = (s, id, n) => !!n.posa && segue(n, 'posa') && !!mossa(id).molt && !abbatte(s, id, n);   // in posa: lì si va di attacco base
  const daTenere = (s, id, n) => inGuardia(s, id, n) || sprecata(s, id, n) || (rinasceAncora(n) && !abbatte(s, id, n) && n.pv <= unaVita(n) * 0.7);
  // Il boss che si fa coprire dagli aiutanti: prima cadono loro. Quello troppo caldo: prima il gelo
  const riparato = (s, n) => segue(n, 'corte') && !n.evocato && evocatiVivi(s) > 0;
  const daRaffreddare = s => vivi(s.nemici).find(n => segue(n, 'calore') && n.calore >= regolaDel(n).da);
  function sceltaMigliore(s) {
    const eroe = unita(s, s.attore), nemici = vivi(s.nemici);
    const puo = id => !blocco(s, id);
    const conviene = puo('benedizione') && !(haNodo(s, 'primaTu') && ladro(s));   // chi ruba i turni si prenderebbe il suo
    const base = D.personaggi[eroe.id].skill[0];
    const fatica = n => (aVuoto(s, base, n) ? 1e12 : 0) + (sprecata(s, base, n) ? (n.marchiato ? 1e8 : 1e9) : 0) + (n.pv / riduzione(s, n)) * (D.nemici[n.tipo].ruolo === 'healer' ? 0.6 : 1);   // chi cura gli altri si toglie di mezzo prima
    const piuDebole = [...nemici].sort((a, b) => fatica(a) - fatica(b))[0];
    const piuForte = [...nemici].sort((a, b) =>
      b.pv * riduzione(s, b) - a.pv * riduzione(s, a))[0];
    const usa = (skill, b) => usaSu(s, skill, b);
    const taglia = (id, ...b) => rimbalzo(s, id, b).length > 0 || b.some(n => inGuardia(s, id, n)) || (!mossa(id).leggera && b.every(n => sprecata(s, id, n)));   // il vetro rimanderebbe le schegge, lo scudo reggerebbe: lì si va di attacco base
    const conclude = id => bersagliValidi(s, id).filter(n => abbatte(s, id, n))
      .sort((a, b) => b.pv - a.pv)[0];
    const marchiati = nemici.filter(n => n.marchiato).sort((a, b) => b.pv - a.pv);

    if (eroe.id === 'prefica') return sceltaPrefica();

    // Healer: prima chi rischia, poi il colpo che uccide, chi è ferito, la Benedizione per chi conclude
    if (D.personaggi[eroe.id].ruolo === 'healer') {
      const rischia = inPericolo(previsioni(s));
      const feriti = vivi(s.eroi).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax);
      const urgente = feriti.find(e => rischia.includes(e.id)) || feriti.find(grave);
      if (urgente && puo('cura')) return usa('cura', urgente);
      if (conclude(base)) return usa(base, conclude(base));
      if (s.punti >= 2 && puo('cura') && piuTruccato(s).cerone >= 3) return usa('cura', piuTruccato(s));
      if (s.punti >= 2 && puo('cura') && feriti[0].pv < feriti[0].pvMax * 0.6) return usa('cura', feriti[0]);
      const pronto = conviene && (unita(s, 'lui') ? bersagliValidi(s, 'benedizione').find(e => e.id === 'lui') : bersagliValidi(s, 'benedizione').sort((a, b) => b.attacco - a.attacco)[0]);   // senza John la dà a chi colpisce più forte
      if (haTratto(s, 'pattoSangue') && eroe.pv <= eroe.pvMax * (D.tratti.pattoSangue.vita + D.skill.cura.soglia)) return usa(base, piuDebole);   // il patto la lascerebbe quasi a terra
      if (haTratto(s, 'pattoSangue') && pronto && !daMaledire(s).maledetto && daMaledire(s).pv > eroe.attacco * 4) return usa('benedizione', pronto);
      if (s.punti > costoDi(s, 'benedizione') && (marchiati.length || !unita(s, 'lui')) && pronto) return usa('benedizione', pronto);
      return usa(base, piuDebole);
    }

    // Tank: attira i colpi se un altro rischia e lui li regge, altrimenti si prepara con Granito quando avanzano punti
    if (D.personaggi[eroe.id].ruolo === 'tank') {
      const previste = previsioni(s), arrivano = Object.entries(previste).filter(([id, i]) => i.tipo === 'colpo' && !i.tutti && unita(s, id).attesa < intervallo(eroe));
      const altrui = arrivano.filter(([, i]) => i.bersaglio !== eroe.id), rischia = altrui.some(([, i]) => i.cade);
      const totale = arrivano.reduce((t, [, i]) => t + i.danno + i.assorbito, 0), regge = eroe.pv + eroe.scudo > totale * (eroe.granito ? 0.6 : 1) * (1 - riduceProvocando(s));
      if (rischia && regge && puo('provocazione')) return usa('provocazione', eroe);
      if (conclude(base)) return usa(base, conclude(base));
      const forte = arrivano.some(([, i]) => i.danno + i.assorbito > eroe.pvMax * 0.3);   // un colpo così lo si aspetta già di pietra
      if ((s.punti >= 2 || forte) && !eroe.granito && puo('granito')) return usa('granito', eroe);
      if (s.punti >= (conPassiva(s, 'fuoriTurno')?.fuoriTurno ? 2 : 3) && altrui.length && eroe.granito && eroe.pv > eroe.pvMax * 0.4 && regge && puo('provocazione')) return usa('provocazione', eroe);
      return usa(base, piuDebole);
    }

    if (eroe.unione) return sceltaUnita();
    if (conclude(base)) return usa(base, conclude(base));
    if (eroe.id === 'lui' && s.punti === 1 && daRaffreddare(s) && unita(s, 'lei')?.pv > 0) return usa(base, piuDebole);   // l'ultimo punto è per Freccia gelida

    // Spalla: Agguato se stanno per colpire chi segue, altrimenti Uno-due quando avanzano punti
    if (D.personaggi[eroe.id].ruolo === 'spalla') {
      const seguito = compagno(s).id, previste = previsioni(s);
      const colpi = nemici.filter(n => previste[n.id].colpi?.some(c => c.id === seguito) && n.attesa < intervallo(eroe) + 40).length;
      if (!eroe.agguato && (colpi || eroe.raffica) && puo('agguato')) return usa('agguato', eroe);
      const scoperto = [...marchiati, piuDebole].find(n => !taglia('unoDue', n));
      if (s.punti >= 2 && puo('unoDue') && scoperto) return usa('unoDue', scoperto);
      return usa(base, piuDebole);
    }

    // Parata: protegge chi sta per prendere il colpo più forte, poi spende il Filo quando ne ha abbastanza
    if (D.personaggi[eroe.id].ruolo === 'parata') {
      if (puo('colpoDiGrazia') && conclude('colpoDiGrazia')) return usa('colpoDiGrazia', conclude('colpoDiGrazia'));
      const arrivano = Object.entries(previsioni(s)).filter(([id, i]) => i.tipo === 'colpo' && unita(s, id).attesa < intervallo(eroe) + 20).map(([, i]) => i).sort((a, b) => b.cade - a.cade || b.danno - a.danno);
      const [colpo] = arrivano, chi = colpo && unita(s, colpo.tutti && !colpo.cade ? eroe.id : colpo.bersaglio), scoperto = [...marchiati, piuForte].find(n => !taglia('colpoDiGrazia', n));   // se colpisce tutti pensa a sé, che regge poco
      if (chi?.pv > 0 && !chi.granito && !s.eroi.some(e => e.protetto) && puo('parata') && (colpo.cade || s.punti >= 2)) return usa('parata', chi);
      if ((eroe.filo >= 2 || s.punti >= 4) && puo('colpoDiGrazia') && scoperto) return usa('colpoDiGrazia', scoperto);
      return usa(base, piuDebole);
    }

    // Dot: accende braci su tutti, poi le fa bruciare con Fiammata su chi ne ha di più
    if (D.personaggi[eroe.id].ruolo === 'dot') {
      const acceso = nemici.filter(n => !taglia('fiammata', n)).sort((a, b) => dannoPrevisto(s, 'fiammata', b) - dannoPrevisto(s, 'fiammata', a))[0];
      if (puo('fiammata') && conclude('fiammata')) return usa('fiammata', conclude('fiammata'));
      if (s.punti >= 2 && puo('fiammata') && acceso?.braci >= 4) return usa('fiammata', acceso);
      if (s.punti >= 2 && puo('spargiBraci') && nemici.some(n => n.braci <= braciMassime(s) - braciDi(s, 'spargiBraci'))) return usa('spargiBraci');
      return usa(base, aVuoto(s, base, piuForte) ? piuDebole : piuForte);
    }

    return eroe.id === 'lui' ? sceltaLui() : sceltaLei();

    // Prefica: cura tutti quando manca abbastanza vita o qualcuno rischia, poi Fossa comune, che prepara i colpi degli altri
    function sceltaPrefica() {
      const rischia = inPericolo(previsioni(s)), eroi = vivi(s.eroi), manca = eroi.reduce((t, e) => t + 1 - e.pv / e.pvMax, 0) / eroi.length;
      const urgente = eroi.some(e => (rischia.includes(e.id) && e.pv < e.pvMax) || grave(e));
      if (puo('veglia') && urgente) return usa('veglia');
      if (conclude(base)) return usa(base, conclude(base));
      if (puo('veglia') && s.punti >= 2 && (manca > 0.25 || piuTruccato(s).cerone >= 3)) return usa('veglia');
      if (puo('fossa') && s.punti >= 3 && (nemici.length > 1 || D.nemici[nemici[0].tipo].capo)) return usa('fossa');
      return usa(base, piuDebole);
    }
    // Con Promessa da bambini chi la riceve ha le mosse di tutti e due: prima quelle che chiudono, poi le combo tra le une e le altre
    function sceltaUnita() {
      const [fendente, freccia] = ['lui', 'lei'].map(id => D.personaggi[id].skill[0]), chiude = [fendente, freccia].find(conclude), aperto = nemici.find(n => n.sbilanciato && !aVuoto(s, freccia, n));
      if (chiude) return usa(chiude, conclude(chiude));
      if (D.ulti[s.ulti].pieno && !marchiati.length && puo('marchio') && piuForte.pv > eroe.attacco * 2 && !taglia('marchio', piuForte)) return usa('marchio', piuForte);   // Promessa mantenuta vuole un marchiato
      const suo = sceltaLui();
      if (suo.skill !== base && !D.skill[suo.skill].guadagno) return suo;
      if (aperto) return usa(freccia, aperto);
      const altro = sceltaLei();
      return D.skill[altro.skill].guadagno ? usa(fendente, piuDebole) : altro;
    }
    function sceltaLui() {
      if (chiProvoca(s) && puo('spazzata') && nemici.length > 1 && !taglia('spazzata', ...nemici)) return usa('spazzata');   // sbilancia chi provoca, che smette
      const scoperto = marchiati.find(n => !taglia('affondo', n) && !riparato(s, n) && bersagliValidi(s, 'affondo').includes(n));
      if (puo('affondo') && nemici.some(n => riparato(s, n)) && conclude('affondo')) return usa('affondo', conclude('affondo'));
      if (puo('affondo') && scoperto) return usa('affondo', scoperto);
      if (puo('affondo') && conclude('affondo')) return usa('affondo', conclude('affondo'));
      if (puo('spazzata') && (nemici.length >= 2 || difesa(nemici[0]) >= G.difesaAlta) && !nemici.some(n => n.sbilanciato) && !taglia('spazzata', ...nemici)) return usa('spazzata');
      return usa(base, piuDebole);
    }
    function sceltaLei() {
      const carico = nemici.find(n => n.inCarica && n.attesa < intervallo(eroe));
      if (carico && puo('frecciaGelida') && !taglia('frecciaGelida', carico)) return usa('frecciaGelida', carico);
      const caldo = nemici.filter(n => n.calore >= 3).sort((a, b) => b.calore - a.calore)[0];
      if (daRaffreddare(s) && puo('frecciaGelida')) return usa('frecciaGelida', daRaffreddare(s));
      if (caldo && s.punti >= 2 && puo('frecciaGelida')) return usa('frecciaGelida', caldo);
      if (!marchiati.length && puo('marchio') && piuForte.pv > eroe.attacco * 2 && !taglia('marchio', piuForte)) return usa('marchio', piuForte);
      return usa(base, nemici.find(n => n.sbilanciato && !aVuoto(s, base, n)) || piuDebole);
    }
  }

  // Quando l'auto usa la ulti di un solo personaggio: se cura, con il party ferito o appena prima di una ulti insieme che colpisce;
  // se attira i colpi, per salvare chi rischia o per sbilanciare quando nessuno rischia e il suo turno è lontano
  function convienePropria(s, id) {
    const k = conNodi(s, id), eroi = vivi(s.eroi), nemici = vivi(s.nemici), eroe = unita(s, k.di), rischia = inPericolo(previsioni(s));
    const daColpire = nemici.length > 1 || !!D.nemici[nemici[0].tipo].capo, senza = f => eroi.filter(f).length > eroi.length / 2;
    if (k.sempre && s.eroi.some(e => e.pv <= 0 && !fuori(e))) return true;
    if (k.sola && k.molt) return daColpire && !nemici.every(n => daTenere(s, id, n)) && !rimbalzo(s, id, nemici).length;
    if (k.sola && k.subito) return !ladro(s) && daColpire && s.punti <= puntiMassimi(s) - k.punti && (eroe.attesa > 25 || s.attore === eroe.id);
    if (k.con && k.curaParte) return s.eroi.some(e => e.pv <= 0 && !e.rialzato && !fuori(e)) || rischia.length > 1 || eroi.reduce((t, e) => t + Math.min(1 - e.pv / e.pvMax, k.curaParte), 0) / eroi.length > k.curaParte * 0.6;
    if (k.con) return daColpire && (!k.molt || (!nemici.every(n => daTenere(s, id, n)) && !rimbalzo(s, id, nemici).length));
    if (k.scudoParte) return rischia.length > 0 || (daColpire && senza(e => e.scudo < scudoDi(s, k, e) / 2));
    if (k.benediceTutti) return daColpire && s.punti <= puntiMassimi(s) - k.punti && senza(e => accettaBenedizione(s, e));
    if (k.granitoTutti) return rischia.length > 0 || (daColpire && senza(e => !e.granito));
    if (k.vigila) return daColpire;
    if (k.cova) return daColpire && nemici.some(n => n.braci < braciMassime(s));
    if (k.sangue) return daColpire && nemici.some(n => indole(n) !== 'oscuro');
    if (k.filoPieno) return !ladro(s) && (daColpire || rischia.length > 0) && eroe.filo <= filoMassimo(s) / 2 && (eroe.attesa > 25 || s.attore === eroe.id);
    if (k.tuoni) return daColpire && s.punti <= puntiMassimi(s) - 1;
    if (k.scuda && !k.molt) return rischia.length > 0 || (daColpire && senza(e => e.scudo < quantoScuda(s, eroe, id) / 2));
    if (k.rigenera) return rischia.length > 1 || (senza(e => !e.germogli) && eroi.some(e => e.pv < e.pvMax * 0.85));
    if (!k.molt && k.stordisce) return daColpire;
    if (k.risana && rischia.length > 1) return true;
    if (k.stordisce) return daColpire && !nemici.every(n => daTenere(s, id, n)) && !rimbalzo(s, id, nemici).length;
    if (dellaGilda(k.di) && k.curaParte) return s.eroi.some(e => e.pv <= 0 && !e.rialzato && !fuori(e)) || rischia.length > 1 || eroi.reduce((t, e) => t + Math.min(1 - e.pv / e.pvMax, k.curaParte), 0) / eroi.length > k.curaParte * 0.6;
    if (dellaGilda(k.di)) return !nemici.every(n => daTenere(s, id, n)) && (nemici.length > 1 || rischia.length > 0 || !!D.nemici[nemici[0].tipo].capo);
    if (k.curaParte) {
      const utile = eroi.reduce((t, e) => t + Math.min(1 - e.pv / e.pvMax, k.curaParte), 0) / eroi.length;
      return s.eroi.some(e => e.pv <= 0 && !e.rialzato && !fuori(e)) || utile > k.curaParte * 0.6 || rischia.some(x => unita(s, x).pv < unita(s, x).pvMax) || (!!D.ulti[s.ulti].combinata && !bloccoUlti(s, s.ulti));
    }
    if (k.raffica) return !eroe.raffica && (nemici.length > 1 || !!D.nemici[nemici[0].tipo].capo);
    if (k.conto) return nemici.length > 1 || !!D.nemici[nemici[0].tipo].capo && !nemici.some(n => esitoColpo(s, id, n) === 'rinasce') || nemici[0].pv <= dannoPrevisto(s, id, nemici[0]);
    if (k.molt && nemici.every(n => daTenere(s, id, n))) return false;
    if (k.soffia) return !rimbalzo(s, id, nemici).length && (nemici.length > 1 || !!D.nemici[nemici[0].tipo].capo) && nemici.some(n => n.braci >= 2);
    if (eroe.provoca) return false;
    if (rischia.some(x => x !== eroe.id)) return true;
    return !rischia.length && !rimbalzo(s, id, nemici).length && eroe.attesa > 40 && !nemici.some(n => n.sbilanciato) && (nemici.length > 1 || !!D.nemici[nemici[0].tipo].capo);
  }

  // Quando conviene una ulti di John e Jane che non chiede un bersaglio
  function convieneInsieme(s, id) {
    const k = conNodi(s, id);
    if (k.molt && vivi(s.nemici).every(n => daTenere(s, id, n))) return false;
    if (k.colpi) return !rimbalzo(s, id, vivi(s.nemici)).length;
    if (k.molt) return (vivi(s.nemici).length > 1 || s.intesa >= 3) && !rimbalzo(s, id, vivi(s.nemici)).length;
    if (k.difesa) return Object.values(previsioni(s)).some(i => i.tipo === 'colpo');
    return !ladro(s) && s.fase === 'avanza' && s.punti <= puntiMassimi(s) - 2 && coppia(s).every(e => e.attesa > 25);
  }

  // L'auto lancia Fuoco incrociato sul marchiato più resistente, se un Affondo non basterebbe. Le ulti dei compagni vengono prima,
  // perché possono renderlo più forte. Restituisce null se conviene aspettare
  // Su chi lanciare una ulti che ne colpisce uno: chi cade, o il più grosso se è carica del tutto. Con un nemico piccolo si aspetta
  function migliore(s, id) {
    const eroe = unita(s, D.ulti[id].di), nemici = bersagliValidi(s, id).filter(n => !daTenere(s, id, n)), cade = n => dannoPrevisto(s, id, n) >= n.pv + n.scudo;
    const { esegue } = D.ulti[id], quasi = n => esegue && n.pv >= n.pvMax * esegue.sotto && n.pv < n.pvMax * (esegue.sotto + 0.12);   // tra poco farebbe molto di più
    const [b] = nemici.filter(n => !quasi(n)).sort((x, y) => (esegue ? Math.min(dannoPrevisto(s, id, y), y.pv) - Math.min(dannoPrevisto(s, id, x), x.pv) : 0) || y.pv - x.pv);
    const { suMarchiati, prosegue } = D.ulti[id];
    if (suMarchiati) return nemici.filter(n => n.marchiato).sort((x, y) => y.pv - x.pv)[0] || null;   // un marchio lo mette lei, tra poco
    if (prosegue && b) return nemici.filter(cade).sort((x, y) => y.pv - x.pv)[0] || (nemici.length < 2 || D.nemici[b.tipo].capo ? b : null);
    if (b && D.ulti[id].perBrace && braciInCampo(s) < 2 && !cade(b)) return null;
    return b && (eroe.energia >= eroe.energiaMassima || (cade(b) && b.pv > eroe.attacco * 3)) ? b : null;
  }
  // Promessa da bambini attira i colpi sulla guida: si lancia se non rischia di cadere. Contro un nemico piccolo da solo si aspetta
  function convienePromessa(s) {
    const e = unita(s, s.guida), nemici = vivi(s.nemici);
    return !inPericolo(previsioni(s)).includes(e.id) && e.pv >= e.pvMax * 0.5 && (nemici.length > 1 || D.nemici[nemici[0].tipo].capo);
  }
  function ultiAutomatica(s) {
    const posto = id => (D.ulti[id].con ? 0 : D.ulti[id].di ? 1 : 2);   // prima quelle in due, poi quelle dei compagni, poi quella di John e Jane
    for (const id of Object.keys(D.ulti).sort((a, b) => posto(a) - posto(b))) {
      if (bloccoUlti(s, id)) continue;
      if (infrante(s, id, bersagliValidi(s, id)[0]).length && !(D.ulti[id].curaParte && inPericolo(previsioni(s)).length > 1)) continue;
      if (D.ulti[id].di) {
        if (suUno(s, id)) { const b = migliore(s, id); if (b) return { ulti: id, bersaglio: b.id }; continue; }
        if (convienePropria(s, id)) return { ulti: id, bersaglio: null };
        continue;
      }
      if (D.ulti[id].unisce) { if (convienePromessa(s)) return { ulti: id, bersaglio: null }; continue; }
      if (D.ulti[id].bersaglio !== 'nemico') {
        if (convieneInsieme(s, id)) return { ulti: id, bersaglio: null };
        continue;
      }
      if (D.ulti[id].perPunto && s.punti < Math.min(3, puntiMassimi(s))) continue;   // cresce con i punti: con pochi si aspetta
      if (D.ulti[id].pieno && s.energia < energiaMassima(s) && !inPericolo(previsioni(s)).some(x => protagonista(unita(s, x))) && !(s.intesa >= intesaMassima(s) && vivi(s.nemici).some(n => n.marchiato))) continue;   // si aspetta che valga il doppio, se nessuno dei due sta per cadere e non è già pronta la prossima Promessa
      const b = bersagliValidi(s, id).filter(n => !daTenere(s, id, n) && !riparato(s, n)).sort((x, y) => dannoPrevisto(s, id, y) - dannoPrevisto(s, id, x) || y.pv - x.pv)[0];
      if (b && b.pv + b.scudo > dannoSkill(s, unita(s, 'lui'), 'affondo', b) * riduzione(s, b)) return { ulti: id, bersaglio: b.id };
    }
    return null;
  }

  // --- Numeri da mostrare nelle descrizioni ----------------------------
  const percentoRiduce = (s, id) => Math.round(riduceProvocando(s, id) * 100);
  function valoriSkill(s, idEroe, idSkill) {
    const k = conNodi(s, idSkill), eroe = unita(s, idEroe);
    return { ...G, ...k, percentoCerto, ...Object.assign({}, ...s.nodi.filter(n => D.nodi[n].cambia === idSkill).map(valoriNodo)), danno: Math.round(dannoSkill(s, eroe, idSkill)),
             percento: Math.round((k.benedice ? benedice(s) : 0) * 100), percentoSoglia: Math.round((k.soglia || 0) * 100), ...(k.molt && k.cura && { cura: curaColpo(s, eroe, idSkill) }), ...(k.curaTutti && { cura: curaVeglia(s, eroe), strati: k.strati + nodo(s, 'velettaPulita', 'strati', 0) }), ...(k.maledice && { ...valoriMaledizione(s, k), percento: Math.round(benedice(s) * 100) }), ...(idEroe === 'prefica' && { ritardo: ritardoDi(s, idSkill), pallore: Math.round(D.passive.cordoglio.pallore * 100) }), ...(k.benedice && { paga: costoVita(s, idSkill), difesa: valoriTratto('pattoSangue').difesa, turni: D.tratti.pattoSangue.turni }), ...(idSkill === 'cura' && { cura: curaNormale(s), curaGrave: curaForte(s) }),
             ...(k.para && { colpi: usiGranito(s), percento: Math.round(paraGranito(s) * 100) }), ...(k.apposta && { colpi: usiAgguato, percento: Math.round(smorza(s) * 100), compagno: compagno(s).id }),
             ...(k.scuda && { scudo: quantoScuda(s, eroe, idSkill) }), ...((k.rigenera || k.rimargina) && { percento: Math.round((k.parte || k.rimargina) * conArma(eroe, 'piuCure') * piuSkill(s, idSkill) * 100) }),
             ...(k.salta && { salto: Math.round(dannoSkill(s, eroe, idSkill) * k.salta) }), ...(k.sovraccarica && { percento: Math.round(k.piu * piuSkill(s, idSkill) * 100) }), ...(k.raccoglie && { ognuna: Math.round(dannoSkill(s, eroe, idSkill) * k.raccoglie / k.molt) }),
             ...(k.provoca && { percentoRiduce: percentoRiduce(s, idSkill) }), ...((k.braci || k.soffia) && { ...valoriBraci(s, k), accende: braciDi(s, idSkill) }),
             ...(k.stordisce && { percentoStordisce: Math.round(k.stordisce * 100) }),
             ...(k.copre && { percento: Math.round(rimandaParata(s) * 100) }), ...(k.affila && valoriFilo(s)),
             ...(k.insieme && { compagno: compagno(s).id, dannoInsieme: Math.round(dannoInsiemeA(s)) }) };
  }
  const valoriMaledizione = (s, k) => ({ turni: k.maledice + nodo(s, 'fossaProfonda', 'turni', 0), difesa: Math.round(D.tratti.pattoSangue.difesa * 100) });
  const valoriFilo = s => ({ filo: diRuolo(s, 'parata').filo, massimoFilo: filoMassimo(s), percento: Math.round(D.skill.colpoDiGrazia.affila * 100) });
  const valoriParata = () => ({ rimanda: Math.round(PA.rimanda * 100), blocco: Math.round(PA.blocco * 100), lui: Math.round(PA.fallita.lui * 100), protetto: Math.round(PA.fallita.protetto * 100), solo: Math.round(PA.fallita.solo * 100) });
  const valoriBraci = (s, k = {}) => ({ dannoBrace: Math.round(dannoBraci(s, 1)), massimoBraci: braciMassime(s), braci: k.braci || 0, braciNodo: (k.braci || 0) + D.nodi.spargiTante.piu, soffia: k.soffia || 0,
                                     percentoTutti: Math.round((sinergia(s, 'pietraRovente') || G.braci).fiaccaTutti * 100) });
  // L'ultimo nodo sbloccato che cambia una mossa o una passiva, se c'è, e la sua descrizione tra quelle di TESTI
  const nodoDi = (s, id) => s.nodi.findLast(n => D.nodi[n].cambia === id);
  const qualeTesto = (s, id) => (id === 'benedizione' && haTratto(s, 'pattoSangue') ? 'testoPatto' : nodoDi(s, id) ? D.nodi[nodoDi(s, id)].testo || 'testoNodo' : 'testo');
  // Il numero che un nodo cambia, prima e dopo: in percentuale quando è una parte di qualcosa
  const valoriRitocco = ({ mossa: id, ...nuovi }) => {
    const [campo] = Object.keys(nuovi), quanto = x => (typeof x !== 'number' ? 0 : ['danno', 'molt', 'scuda', 'rimargina', 'fioritura', 'rialza', 'salta', 'risposta', 'scudoParte', 'perPunto', 'somma', 'curaParte', 'risana', 'raccoglie', ...(D.ulti[id] ? ['stordisce'] : [])].includes(campo) ? Math.round(x * 100) : x);
    return { prima: quanto((mossa(id) || D.passive[id])[campo]), dopo: quanto(nuovi[campo]) };
  };
  const percentoCerto = Math.round(G.critCerto * 100);
  const valoriNodo = id => (id ? { ...D.nodi[id], percentoCerto, ...(D.nodi[id].ritocca && valoriRitocco(D.nodi[id].ritocca)), percento: Math.round((D.nodi[id].danno || D.nodi[id].parte || D.nodi[id].perDebito || D.nodi[id].parteDebito || D.nodi[id].peso || Object.values(D.nodi[id].stat || {})[0] || 0) * 100), massimo: D.nodi[id].massimo ?? Math.round((D.nodi[id].danno || 0) * (D.nodi[id].volte || 0) * 100), percentoProbabilita: Math.round((D.nodi[id].probabilita || 0) * 100), percentoMolt: Math.round((D.nodi[id].molt || 0) * 100), percentoSmorza: Math.round((D.nodi[id].smorza || 0) * 100), percentoAgguato: Math.round(D.skill.agguato.smorza * 100), percentoSoglia: Math.round(D.skill.cura.soglia * 100) } : {});
  const valoriPassiva = (s, idEroe, id) => ({ ...(id === 'supercritico' && conNodi(s, id)), ...valoriNodo(nodoDi(s, id)), danno: Math.round(unita(s, idEroe).attacco * (D.passive[id].molt || 0) * moltDanno(s) * tifo(s) * grinta(unita(s, idEroe))), ...(id === 'soffiaFuoco' && { braci: D.passive[id].braci }), ...(id === 'sangueFreddo' && { ...valoriFilo(s), ...D.passive[id] , massimo: filoMassimo(s) }), ...(id === 'grazia' && { massimo: massimoScudo(s) }), ...(id === 'cordoglio' && { percento: Math.round(benedice(s) * 100), fiacca: Math.round(D.passive[id].fiacca * 100), pallore: Math.round(D.passive[id].pallore * 100), colpi: usiBenedizione(s) }), ...(id === 'spigoli' && { percento: percentoSpigoli(unita(s, idEroe)) }),
    ...(id === 'radici' && { percento: Math.round(conNodi(s, id).fioritura * 100) }), ...(id === 'tuono' && { danno: Math.round(dannoFuoriTurno(s, unita(s, idEroe), D.passive[id].molt)), colpi: usiPassiva(s, id) }),
    ...(id === 'sporeVive' && { danno: Math.round(dannoSpore(s, { tipo: s.nemici[0]?.tipo, spore: 1 })), massimo: conNodi(s, id).massimo, conta: D.passive[id].fiaccaMassimo, ...Object.fromEntries(['fiacca', 'fiaccaTutti', 'fiaccaForti'].map(k => [k, Math.round(G.braci[k] * D.passive[id].fiacca * 100)])) }),
    ...(id === 'miccia' && { percento: Math.round(conNodi(s, id).danno * 100) }),
    ...(id === 'fuoriTurno' && { danno: Math.round(dannoFuoriTurno(s, unita(s, idEroe), D.passive[id].molt)), colpi: usiPassiva(s, id), compagno: compagno(s).id }) });
  function valoriUlti(s, id) {
    const k = conNodi(s, id);
    if (k.difesa) return { colpi: k.difesa, percento: Math.round((1 - k.parte) * 100), danno: coppia(s).reduce((t, e) => t + Math.round(dannoInsieme(s, e)), 0) };
    if (k.conto) return { danno: dannoConto(s), minimo: minimoConto(s), tetto: Math.round(k.tetto * forzaConto(unita(s, k.di))), perPunto: Math.round(perPunto(s.nodi) * forzaConto(unita(s, k.di)) * contaConto(unita(s, k.di)) * 10) / 10 };
    if (k.unisce) return { turni: k.unisce, percento: Math.round(k.somma * 100), colpi: k.attira, compagno: s.guida };
    if (k.massimo) return { danno: Math.round(dannoSkill(s, unita(s, k.di), id)), energia: k.energia, massimo: k.massimo, mira: k.mira, percentoImpeto: Math.round(k.impeto * k.spinta * 100), percentoSpinta: Math.round(k.spinta * 100) };
    if (k.raffica) return { colpi: k.raffica, danno: Math.round(dannoFuoriTurno(s, unita(s, k.di), k.moltRaffica)) };
    const autori = k.di ? autoriDi(s, id) : [], [eroe] = autori, percento = x => Math.round(x * 100), spalla = k.con ? autori.find(e => D.personaggi[e.id].ruolo === 'spalla') : eroe;
    const altri = { percentoCerto, ...(k.maledice && valoriMaledizione(s, k)), ...(k.nonMorto && { percentoTolta: percento(k.nonMorto) }), ...(k.pieno && { pieno: Math.round(dannoSkill(s, null, id) * k.pieno) }), ...(k.suMarchiati && { pieno: Math.round(dannoSkill(s, eroe, id) * k.suMarchiati) }), ...(k.ferito && { pieno: Math.round(dannoSkill(s, { ...eroe, pv: 0 }, id)) }), ...(k.prosegue && { colpi: k.prosegue }), ...(k.forte && { piuForte: percento(k.forte) }), ...(k.attira && { colpi: k.attira }), ...(k.colpi && { colpi: k.colpi }), ...(k.perPunto && { ognuno: Math.round(dannoSkill({ ...s, punti: 1 }, null, id) - dannoSkill({ ...s, punti: 0 }, null, id)) }), ...(k.perBrace && { ognuna: Math.round(eroe.attacco * k.perBrace * conArma(eroe, 'piuBraci') * grinta(eroe) * tifo(s)) }),
                    ...(k.scudoParte && { percentoScudo: k.di ? Math.round(piuCure(s, k.scudoParte * 1000) / 10) : percento(k.scudoParte) }), ...(k.benediceTutti && { percentoBenedice: percento(benedice(s)), usi: usiBenedizione(s) }), ...(k.punti && { punti: k.punti }), ...(k.granitoTutti && { colpi: k.granitoTutti, percentoPara: percento(paraGranito(s)) }),
                    ...(k.stordisce && { percentoStordisce: percento(k.stordisce) }), ...(k.esegue && { percentoSotto: percento(k.esegue.sotto), volte: k.esegue.molt }), ...(k.vigila && { colpi: k.vigila, percentoSmorza: percento(smorza(s)), [k.con ? 'risposta' : 'danno']: Math.round(dannoFuoriTurno(s, spalla, D.passive.fuoriTurno.molt)) }), ...(k.cova && { ...valoriBraci(s), turni: k.cova }), ...(k.sangue && { turni: k.sangue.turni, dura: k.sangue.dura, percentoSangue: percento(k.sangue.parte) }),
                    ...(k.filoPieno && { filo: filoMassimo(s) }), ...(k.rogo && { brucia: dannoRogo(s, eroe, k, null), turni: k.rogo.turni }), ...(k.corrode && { [k.con ? 'turniCorrode' : 'turni']: k.corrode, percentoCorrode: percento(REAZIONI.corrosione.difesa) }), ...(k.rigenera && { turni: k.rigenera, percentoTurno: Math.round(D.skill.germogli.parte * conArma(eroe, 'piuCure') * piuSkill(s, 'germogli') * 100) }),
                    ...(k.tuoni && { colpi: k.tuoni, percentoTuono: percento(D.skill.sovraccarico.piu * piuSkill(s, 'sovraccarico')) }), ...(k.raccoglie && { ognuna: Math.round(dannoSkill(s, eroe, id) * k.raccoglie / k.molt) }), ...(k.risana && { percentoRisana: percento(k.risana) }), ...(k.mira && { mira: k.mira, energia: k.energia }), ...(k.impeto && { percentoImpeto: percento(k.impeto * D.ulti.carica.spinta), percentoSpinta: percento(D.ulti.carica.spinta) }) };
    return { ...(k.scuda && { scudo: quantoScuda(s, unita(s, k.di), id) }), ...(k.spore && { spore: k.spore }), ...(k.soffia && valoriBraci(s, k)), ...(k.provoca && { percentoRiduce: percentoRiduce(s) }), percento: Math.round((k.curaParte || 0) * 100), percentoRialza: Math.round((k.rialza || 0) * 100), ...valoriNodo(nodoDi(s, id)), danno: k.di ? autori.reduce((t, e) => t + Math.round(dannoSkill(s, e, id)), 0) : Math.round(dannoSkill(s, null, id)), ...(k.con && { uno: Math.round(dannoSkill(s, eroe, id)), due: Math.round(dannoSkill(s, autori[1], id)), braci: k.braci || 0, costo: autori.reduce((t, e) => t + pagaInDue(s, e, id), 0), serveUno: quotaInDue(s, eroe, id), serveDue: quotaInDue(s, autori[1], id) }), ...altri };
  }
  function valoriBuff(s, id, conPotenziamento = potenziato(s, id)) {
    const v = { ...G, percentoCerto, fuocoDanno: fuocoDanno(s), ...valoriDi(s, id, conPotenziamento) };
    return { ...v, percento: Math.round((v.probabilita || 0) * 100), percentoBonus: Math.round((v.bonus || 0) * 100), percentoVita: Math.round((v.vita || 0) * 100), percentoParte: Math.round((v.parte || 0) * 100), percentoSubiti: Math.round((v.subiti || 0) * 100), percentoCresce: Math.round((v.cresce || 0) * 100) };
  }

  // --- Progressi permanenti ----------------------------------------------
  const copia = x => JSON.parse(JSON.stringify(x));
  const unici = Object.keys(DATI.gear).filter(id => D.gear[id].unico);
  const uniciDi = regione => unici.filter(id => D.gear[id].unico === regione);
  const uniciPresi = p => unici.filter(id => p.gear[id]);
  const gearIniziale = (eroe, slot) => Object.keys(D.gear).find(id => D.gear[id].iniziale && D.gear[id].slot === slot && D.gear[id].per === eroe);
  // gear: id -> livello (0 = non comprato). equip: eroe -> slot -> id.
  // reclute: chi si è unito. healer, tank, spalla e dot: quale recluta è nel party per quel ruolo, null se non c'è nessuno
  function nuoviProgressi() {
    return {
      oro: 0, essenza: 0, rimborso: 0, materiali: { medaglie: 0, pergamene: 0 }, nodi: [], tratti: [], lacrime: Object.fromEntries(fonti.map(id => [id, 0])), dono: false, prove: 0, clausole: [], ripartenza: null, reclute: [], healer: null, tank: null, spalla: null, dot: null, parata: null, ulti: ultiCondivise[0], guida: idProtagonisti[0],
      proprie: {},   // la ulti scelta da ogni compagno: chi manca porta la sua prima
      ultiComprate: [],   // quelle condivise prese nella sala d'armi, di John e Jane e in due
      vinti: Object.fromEntries(Object.keys(D.guadagni.essenzaCapi).map(id => [id, 0])),
      ombre: Object.fromEntries(tombe.map(id => [id, 0])),             // quante volte si è battuta ogni ombra del cimitero
      completate: Object.fromEntries(idRegioni.map(id => [id, 0])),     // quante volte si è finita ogni regione
      gear: Object.fromEntries(Object.keys(DATI.gear).map(id => [id, 0])),
      tempra: Object.fromEntries(idStoria.map(e => [e, 0])),
      sovratempra: [],   // chi l'ha comprata dal fabbro
      votiva: false,     // la Tempra votiva, che è di una persona sola
      inRosso: false,    // anche Conto in rosso
      livelli: Object.fromEntries(idStoria.map(e => [e, 1])),
      esperienza: Object.fromEntries(idStoria.map(e => [e, 0])),   // verso il prossimo livello
      rune: 0,       // dalla Vena: una a tiro
      substat: {},   // pezzo -> { righe: tre [stat, grado], mancati: quanti tiri di fila non hanno dato la stat voluta }. Chi manca ha quelle di partenza
      tiro: null,    // uscita un'altra stat, si deve ancora dire se tenerla: { id, posto, stat, grado }
      livelliSkill: {},   // skill -> livello: chi manca è al primo
      scalati: Object.fromEntries(idRegioni.map(id => [id, 0])),       // il piano più alto superato in ogni regione: fin lì medaglie e pergamene sono già state prese
      effetti: {},   // effetti dei critici scelti, per personaggio: chi manca ha quello di base
      quest: 0,      // a che punto è la quest di Juan
      bestiario: { volte: {}, almeno: [] },   // i nemici incontrati e battuti
      corredo: {},   // che cosa indossa ognuno in Casa, dove il gear è uguale per tutti: chi manca ha quello di sempre
      tornati: [],   // chi si è riportato a casa, in ordine
      // vinte: quante volte si è superata la Stampede. blocca: tiene chiusa la regione dopo finché non la si vince. persa: prima va ribattuto il boss. buff: quelli che le due squadre avevano al piano del suo guardiano. squadre: le ultime due formate
      stampede: { vinte: 0, blocca: false, persa: false, buff: null, squadre: null },
      salvate: { storia: [], gilda: [], [STAMPEDE]: [] },   // le squadre tenute pronte: { numero, nome, gruppi, ulti, proprie }, vedi "Squadre salvate"
      gilda: null,   // null finché la sede non c'è, poi chi si è comprato. Livelli, gear, tempra ed equip dei suoi si aggiungono agli altri comprandoli, e partono da zero
      equip: Object.fromEntries(idStoria.map(e => [e, { arma: gearIniziale(e, 'arma'), armatura: gearIniziale(e, 'armatura') }])),
    };
  }
  const regioneAperta = (p, id) => !D.regioni[id].dopo || (p.completate[D.regioni[id].dopo] > 0 && !(id === D.stampede.chiude && p.stampede?.blocca));
  const regioniAperte = p => idRegioni.filter(id => regioneAperta(p, id));
  const regioniProssime = p => Object.keys(D.prossime).filter(id => !D.regioni[id] && regioneAperta(p, D.prossime[id].dopo));   // quelle ancora in lavorazione, da mostrare chiuse
  // --- Reclute: chi va nella torre e chi si unisce ---
  const idProtagonisti = idStoria.filter(id => D.personaggi[id].ruolo === 'protagonista');
  const RUOLI = ['healer', 'tank', 'spalla', 'dot', 'parata'];   // nell'ordine in cui stanno nel party, dopo i protagonisti
  const idReclute = idStoria.filter(id => RUOLI.includes(D.personaggi[id].ruolo));
  const compagni = p => RUOLI.map(ruolo => p[ruolo]).filter(Boolean);
  const partyMassimo = p => [G.squadraPiena, G.squadraGrande].find(x => p.completate[x.dopo] > 0)?.massimo ?? G.partyMassimo;
  const postiCompagni = p => partyMassimo(p) - idProtagonisti.length;
  const squadra = p => [...idProtagonisti, ...compagni(p)];
  const squadraPiena = p => compagni(p).length >= postiCompagni(p);
  // C'è un posto libero e qualcuno al villaggio che lo può prendere
  const postoLibero = p => !squadraPiena(p) && p.reclute.some(id => !p[D.personaggi[id].ruolo]);
  // Chi riparte dal guardiano: i compagni di quella run e, se da allora si è aperto un posto, chi è nella squadra di adesso
  function compagniRipartenza(p) {
    const suoi = [...p.ripartenza.compagni];
    if (conBravura(p.ripartenza.regione)) return suoi;   // chi è stato dimenticato non lo sostituisce nessuno
    for (const id of compagni(p)) if (suoi.length < postiCompagni(p) && !suoi.some(x => D.personaggi[x].ruolo === D.personaggi[id].ruolo)) suoi.push(id);
    return suoi.sort((a, b) => RUOLI.indexOf(D.personaggi[a].ruolo) - RUOLI.indexOf(D.personaggi[b].ruolo));
  }
  // Vale per un personaggio e per un ramo dello skill tree
  const disponibile = (p, id) => (dellaGilda(id) ? !!p.gilda?.includes(id) : !idReclute.includes(id) || p.reclute.includes(id));
  // "vinti" conta un boss appena cade, anche se poi i suoi evocati fanno perdere lo scontro. Il suo pezzo unico
  // arriva invece solo a regione finita, dalla prima volta: serve quello perché la recluta si unisca
  const bossBattuto = (p, boss) => p.vinti[boss] > 0 && uniciDi(idRegioni.find(id => D.regioni[id].capo === boss)).some(id => p.gear[id]);
  const reclutaInArrivo = p => idReclute.find(id => !p.reclute.includes(id) && bossBattuto(p, D.personaggi[id].arrivo) && (!D.personaggi[id].dopoStampede || p.stampede.vinte > 0)) || null;
  function accogli(p, id) {                   // la prima recluta di un ruolo entra subito nel party, se c'è posto
    if (reclutaInArrivo(p) !== id) return false;
    p.livelli[id] = livelloEroe(p, id);
    p.reclute.push(id);
    scegliRecluta(p, id, false);
    const { compagni: suoi } = p.ripartenza || {}, { ruolo } = D.personaggi[id];   // e anche nella run salvata al guardiano, se lì c'è posto
    if (suoi && suoi.length < postiCompagni(p) && !suoi.some(x => D.personaggi[x].ruolo === ruolo)) suoi.push(id);
    return true;
  }
  // La mette nel party: prende il posto di chi ha il suo ruolo, se cambia, altrimenti serve un posto libero
  function scegliRecluta(p, id, cambia = true) {
    const { ruolo } = D.personaggi[id];
    if (!p.reclute.includes(id) || (p[ruolo] ? !cambia : squadraPiena(p))) return false;
    p[ruolo] = id;
    return true;
  }
  function lasciaRecluta(p, id) {             // resta al villaggio
    const { ruolo } = D.personaggi[id];
    if (p[ruolo] !== id) return false;
    p[ruolo] = null;
    return true;
  }
  // Una run che non si gioca, con dentro una recluta per ruolo anche se non ci starebbero tutte: serve a leggere i numeri dei kit.
  // id c'è sempre, anche se non è ancora arrivato: le sue parole si possono già leggere in giro
  // Con tutti e due quelli di una ulti in due, per leggerne i numeri
  const runInDue = (p, id) => { const { di, con } = D.ulti[id]; return dellaGilda(di) ? nuovaRun(0, p, false, idRegioni[0], 0, null, [di, con]) : nuovaRun(0, { ...p, [D.personaggi[di].ruolo]: di, [D.personaggi[con].ruolo]: con }); };
  const runDiProva = (p, id) => dellaGilda(id) ? nuovaRun(0, p, false, idRegioni[0], 0, null, [id]) : nuovaRun(0, { ...p, ...Object.fromEntries(RUOLI.map(ruolo => [ruolo, p[ruolo] ?? p.reclute.find(x => D.personaggi[x].ruolo === ruolo) ?? null])),
                                             ...(idReclute.includes(id) && { [D.personaggi[id].ruolo]: id }) });

  // Lo stesso, ma senza l'altro protagonista: per i numeri delle ulti in solitaria
  function runSola(p, id) {
    const s = runDiProva(p, id), e = unita(s, id), ulti = solaDi(p, id) || ultiSole(id)[0];
    Object.assign(e, { ulti, energiaMassima: energiaPropriaMassima(s.nodi, ulti) });
    return Object.assign(s, { guida: id, eroi: s.eroi.filter(x => x === e || !protagonista(x)) });
  }

  // --- Squadre salvate ---
  // p.salvate: per ogni elenco, { numero: per il nome che ha da sola, nome: quello scelto o '', gruppi: chi c'è (due gruppi per la Stampede), ulti: di John e Jane, null se non sono nello stesso gruppo, proprie: quella di ognuno degli altri }.
  // Il gear non c'è: è addosso alle persone. seconda: chi della gilda viene, che lo sa chi disegna
  const inCoppia = gruppi => gruppi.some(l => idProtagonisti.every(id => l.includes(id)));
  function squadraAdesso(p, quale, seconda = p.gilda || []) {
    const gruppi = quale === STAMPEDE ? squadreProposte(p) : [quale === 'gilda' ? [...seconda] : squadra(p)];
    return { gruppi, ulti: inCoppia(gruppi) ? p.ulti : null, proprie: Object.fromEntries(gruppi.flatMap(l => l.map(id => [id, portataDi(p, id, l)])).filter(([, u]) => u)) };
  }
  // Quale delle salvate è uguale a quella di adesso, o -1. L'ordine in cui stanno non conta
  const formazione = ({ gruppi, ulti, proprie }) => JSON.stringify([gruppi.map(l => [...l].sort()), ulti, Object.entries(proprie).sort()]);
  const salvataInCampo = (p, quale, seconda) => p.salvate[quale].map(formazione).indexOf(formazione(squadraAdesso(p, quale, seconda)));
  // posto: quale sovrascrivere, che tiene il suo nome; senza, una nuova. Due uguali non servono
  function salvaSquadra(p, quale, seconda, posto = null) {
    const elenco = p.salvate[quale], adesso = copia(squadraAdesso(p, quale, seconda)), nuova = posto === null;
    if (salvataInCampo(p, quale, seconda) >= 0 || (nuova ? elenco.length >= D.squadreSalvate.massimo : !elenco[posto])) return false;
    if (nuova) elenco.push({ numero: numeroLibero(elenco), nome: '', ...adesso }); else Object.assign(elenco[posto], adesso);
    return true;
  }
  const numeroLibero = elenco => { let n = 1; while (elenco.some(s => s.numero === n)) n++; return n; };
  const eliminaSquadra = (p, quale, posto) => !!p.salvate[quale][posto] && p.salvate[quale].splice(posto, 1).length > 0;
  function nominaSquadra(p, quale, posto, nome) {
    if (!p.salvate[quale][posto]) return false;
    p.salvate[quale][posto].nome = String(nome).trim().slice(0, D.squadreSalvate.lettere);
    return true;
  }
  // Perché una salvata non può andare in campo: una voce per motivo, nessuna se può
  function mancaSalvata(p, quale, { gruppi, ulti, proprie }) {
    const tutti = gruppi.flat(), chi = [...new Set(tutti)], assenti = chi.filter(id => !disponibile(p, id)), doppi = chi.filter(id => tutti.indexOf(id) !== tutti.lastIndexOf(id)), motivi = [];
    if (assenti.length) motivi.push({ tipo: 'assenti', chi: assenti });
    if (doppi.length) motivi.push({ tipo: 'doppi', chi: doppi });
    if (quale === 'storia') {
      const suoi = chi.filter(id => !idProtagonisti.includes(id)), ruolo = id => D.personaggi[id].ruolo, stessi = suoi.filter(id => suoi.some(x => x !== id && ruolo(x) === ruolo(id)));
      if (stessi.length) motivi.push({ tipo: 'ruoli', chi: stessi });
      if (suoi.length > postiCompagni(p)) motivi.push({ tipo: 'posti', serve: suoi.length, posti: postiCompagni(p) });
    }
    if (!motivi.length && (quale === STAMPEDE ? !squadreValide(p, gruppi) : !chi.length)) motivi.push({ tipo: 'incompleta' });
    if (ulti && !ultiAperte(p).includes(ulti)) motivi.push({ tipo: 'ulti', chi: [...idProtagonisti], ulti });
    for (const [id, u] of Object.entries(proprie)) if (!ultiAperteDi(p, id).includes(u)) motivi.push({ tipo: 'ulti', chi: [id], ulti: u });
    return motivi;
  }
  // O va in campo tutta o non cambia niente. Restituisce chi c'è: per la gilda, chi resta nella sede lo tiene chi disegna
  function richiamaSquadra(p, quale, posto) {
    const salvata = p.salvate[quale][posto];
    if (!salvata || mancaSalvata(p, quale, salvata).length) return null;
    const { gruppi, ulti, proprie } = copia(salvata);
    if (quale === 'storia') {
      for (const id of compagni(p)) lasciaRecluta(p, id);
      for (const id of gruppi[0]) if (!idProtagonisti.includes(id)) scegliRecluta(p, id);
    }
    if (quale === STAMPEDE) p.stampede.squadre = gruppi.map(l => idTutti.filter(id => l.includes(id)));
    if (ulti) scegliUlti(p, ulti);
    for (const [id, u] of Object.entries(proprie)) scegliPropria(p, id, u);
    return gruppi;
  }
  // Dal salvataggio. È una comodità: ciò che è rovinato, o di qualcuno che non c'è più, si butta senza perdere il resto
  function leggiSalvate(v) {
    const lette = nuoviProgressi().salvate, { massimo, lettere } = D.squadreSalvate, oggetto = x => (x && typeof x === 'object' ? x : {});
    for (const [quale, elenco] of Object.entries(lette)) for (const s of Array.isArray(v?.[quale]) ? v[quale] : []) {
      const di = quale === 'storia' ? idStoria : quale === 'gilda' ? idTutti.filter(dellaGilda) : idTutti, { gruppi, ulti, proprie, numero, nome } = oggetto(s), sue = oggetto(proprie);
      const gruppo = l => Array.isArray(l) && l.length > 0 && l.length <= G.squadraPiena.massimo && new Set(l).size === l.length && l.every(id => di.includes(id));
      if (elenco.length >= massimo || !Array.isArray(gruppi) || gruppi.length !== (quale === STAMPEDE ? 2 : 1) || !gruppi.every(gruppo) || (quale === 'storia' && !inCoppia(gruppi))) continue;
      elenco.push({ numero: Number.isInteger(numero) && numero > 0 && numero <= massimo && !elenco.some(x => x.numero === numero) ? numero : numeroLibero(elenco), nome: typeof nome === 'string' ? nome.trim().slice(0, lettere) : '', gruppi: copia(gruppi),
        ulti: inCoppia(gruppi) ? (ultiCondivise.includes(ulti) ? ulti : ultiCondivise[0]) : null, proprie: Object.fromEntries(gruppi.flatMap(l => l.map(id => [id, daSoloIn(l, id) ? (ultiSole(id).includes(sue[id]) ? sue[id] : '') : ultiPer(id).includes(sue[id]) ? sue[id] : ultiDi(id)])).filter(([, u]) => u)) });
    }
    return lette;
  }

  // --- La gilda ---
  // A che punto è la quest di Juan. 0 e 1: quale boss manca. 2: il passante è nel borgo. 3: sfida vinta, e lui si può assumere
  const SEGRETO = 3, passante = p => !!p.gilda && p.quest === 2;
  const nellaGilda = (p, id) => dellaGilda(id) && (id !== DATI.gilda.quest.chi || p.quest >= SEGRETO);
  const prezzoGilda = (p, id) => (id === DATI.gilda.quest.chi && p.quest >= SEGRETO ? DATI.gilda.quest.prezzo : DATI.gilda.personaggi[id].prezzo ?? DATI.gilda.prezzo);
  const gildaAperta = p => p.completate[DATI.gilda.dopo] > 0;
  function costruisciGilda(p) {
    if (!gildaAperta(p) || p.gilda || p.oro < DATI.gilda.costo) return false;
    p.oro -= DATI.gilda.costo;
    p.gilda = [];
    return true;
  }
  // Chi arriva parte da zero, come John e Jane a inizio gioco: livello 1, skill comprese, il gear di partenza e niente tempra. Il resto si compra e si livella
  function accogliInGilda(p, id) {
    p.livelli[id] = 1;
    p.esperienza[id] = 0;
    for (const [pezzo, g] of Object.entries(DATI.gilda.gear)) if (g.per === id) p.gear[pezzo] = 0;
    p.tempra[id] = 0;
    p.equip[id] = { arma: gearIniziale(id, 'arma'), armatura: gearIniziale(id, 'armatura') };
    p.gilda.push(id);
  }
  // I progressi senza niente di ciò che la gilda ha comprato e imparato. Chi c'è resta nella lista
  function daZero(v) {
    const senza = (o, sua) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !sua(k))), { ripartenza: x } = v;
    return { ...v, nodi: v.nodi.filter(id => !Object.hasOwn(DATI.gilda.nodi, id)), sovratempra: v.sovratempra.filter(id => !dellaGilda(id)),
             gear: senza(v.gear, id => Object.hasOwn(DATI.gilda.gear, id)), livelliSkill: senza(v.livelliSkill, id => Object.hasOwn(DATI.gilda.skill, id)),
             ...Object.fromEntries(['livelli', 'esperienza', 'tempra', 'effetti', 'equip', 'proprie'].map(k => [k, senza(v[k], dellaGilda)])), ripartenza: x && { ...x, energie: senza(x.energie, dellaGilda) } };
  }
  // Come sarebbero i progressi con tutti già comprati: serve a far vedere e provare chi non c'è ancora
  function tuttaLaGilda(p) {
    const q = copia(p);
    q.gilda ??= [];
    for (const id of Object.keys(DATI.gilda.personaggi)) if (!q.gilda.includes(id)) accogliInGilda(q, id);
    return q;
  }
  function arruola(p, id) {
    if (!p.gilda || !nellaGilda(p, id) || p.gilda.includes(id) || p.oro < prezzoGilda(p, id)) return false;
    p.oro -= prezzoGilda(p, id);
    accogliInGilda(p, id);
    return true;
  }

  const possiede = (p, id) => D.gear[id].iniziale || p.gear[id] > 0;
  // Il gear per le ulti che ha addosso, e quello che fa un pezzo in numeri da mostrare: { ulti, voci: [[voce, valore, dentro]] }, con "dentro" per le voci fatte di più numeri, oppure { inDue }. null per gli altri pezzi
  const pezziUlti = (p, eroe) => Object.values(p.equip[eroe] || {}).filter(id => possiede(p, id) && (D.gear[id].ulti || D.gear[id].inDue));
  const RELATIVE = ['molt', 'ferito', 'suMarchiati', 'risposta', 'perPunto', 'perBrace', 'raccoglie'];   // quanto cresce rispetto a com'era. Le altre voci sotto a 1 sono già parti di qualcosa
  function effettiUlti(id) {
    const { ulti, piu = {}, inDue } = D.gear[id];
    if (inDue) return { inDue: Math.round(inDue * 100) };
    if (!ulti) return null;
    const mostra = (voce, n, base) => Math.round(RELATIVE.includes(voce) ? n / base * 100 : n < 1 ? n * 100 : n);
    return { ulti, voci: Object.entries(piu).flatMap(([v, n]) => (typeof n === 'number' ? [[v, mostra(v, n, D.ulti[ulti][v])]] : Object.entries(n).map(([d, x]) => [v, mostra(d, x, D.ulti[ulti][v][d]), d]))) };
  }
  // La ulti a cui serve quel pezzo è quella che si porta? Per quelle in due basta avere il pezzo addosso
  const serveAdesso = (p, id) => { const { ulti, per } = D.gear[id]; return !ulti || (D.ulti[ulti].di ? portataDi(p, per, squadra(p)) : p.ulti) === (D.ulti[ulti].torna ?? ulti); };
  const effettiGear = (id, livello) => { const { prezzo, dopo, ...effetti } = D.gear[id].livelli[livello - 1] || {}; return effetti; };

  // --- Livelli ---
  const MATERIALI = ['medaglie', 'pergamene'];
  // Chi non si è ancora unito arriverà al livello più basso tra John e Jane; chi è della gilda parte dal primo
  const livelloEroe = (p, eroe) => (dellaGilda(eroe) ? p.livelli[eroe] ?? 1 : disponibile(p, eroe) ? p.livelli[eroe] : Math.max(p.livelli[eroe], Math.min(...idProtagonisti.map(id => p.livelli[id]))));
  // Dove porta l'esperienza presa in quella regione: ogni livello si prende la sua soglia. Al livello massimo della regione non se ne accumula
  function conEsperienza({ livello, esperienza }, regione) {
    const { soglie } = G.livelli, massimo = D.regioni[regione].livelloMassimo || 1;
    for (; livello < massimo && esperienza >= soglie[livello - 1]; livello++) esperienza -= soglie[livello - 1];
    return { livello, esperienza: livello < massimo ? esperienza : 0 };
  }
  // Quanta ne ha e quanta ne serve per il prossimo livello, null se nelle regioni aperte non può salire
  const versoLivello = (p, eroe) => (disponibile(p, eroe) && livelloEroe(p, eroe) < massimoEroi(p) ? { adesso: p.esperienza[eroe], soglia: G.livelli.soglie[livelloEroe(p, eroe) - 1] } : null);
  const massimoEroi = p => Math.max(1, ...regioniAperte(p).map(id => D.regioni[id].livelloMassimo || 1));
  const massimoSkill = livello => Math.max(1, Math.floor(livello / G.livelliSkill.ogni));   // con il personaggio a quel livello
  const livelloSkill = (p, eroe, id) => (D.personaggi[eroe].skill.includes(id) && p.livelliSkill[id]) || 1;
  // Il prossimo livello, o null se è l'ultimo che c'è: { livello, costo, blocco }. blocco: null se si può salire, altrimenti 'materiali', 'livello' (va alzato prima il personaggio)
  // o la regione da finire
  const conBlocco = (p, livello, costo, altro) => ({ livello, costo, blocco: altro ?? (Object.entries(costo).some(([k, n]) => p.materiali[k] < n) ? 'materiali' : null) });
  function prossimoLivelloEroe(p, eroe) {
    const adesso = livelloEroe(p, eroe), medaglie = G.livelli.costi[adesso - 1], dove = idRegioni.find(id => D.regioni[id].livelloMassimo > adesso);
    if (!medaglie || !dove || !disponibile(p, eroe)) return null;
    return conBlocco(p, adesso + 1, { medaglie }, adesso >= massimoEroi(p) ? D.regioni[dove].dopo : null);
  }
  function prossimoLivelloSkill(p, eroe, id) {
    const adesso = livelloSkill(p, eroe, id), pergamene = G.livelliSkill.costi[adesso - 1];
    if (!pergamene || !disponibile(p, eroe) || !D.personaggi[eroe].skill.includes(id)) return null;
    return conBlocco(p, adesso + 1, { pergamene }, adesso >= massimoSkill(livelloEroe(p, eroe)) ? 'livello' : null);
  }
  function paga(p, l) {
    if (!l || l.blocco) return false;
    for (const [k, n] of Object.entries(l.costo)) p.materiali[k] -= n;
    return true;
  }
  function alzaEroe(p, eroe) {
    const l = prossimoLivelloEroe(p, eroe);
    if (!paga(p, l)) return false;
    p.livelli[eroe] = l.livello;
    return true;
  }
  function alzaSkill(p, eroe, id) {
    const l = prossimoLivelloSkill(p, eroe, id);
    if (!paga(p, l)) return false;
    p.livelliSkill[id] = l.livello;
    return true;
  }
  // Più livelli insieme. Dicono fin dove si arriva con quello che si ha: { livello, quanti, costo }, o null se non se ne può prendere nemmeno uno.
  // Non c'è una seconda regola: si compra un livello alla volta su una copia finché si può, e si somma quanto costa
  function finDove(p, prossimo, sale) {
    const q = { ...p, gear: { ...p.gear }, materiali: { ...p.materiali }, livelli: { ...p.livelli }, livelliSkill: { ...p.livelliSkill } }, costo = {};
    let quanti = 0, livello = 0;
    for (let l = prossimo(q); sale(q); l = prossimo(q)) {
      quanti++;
      livello = l.livello;
      for (const [k, n] of Object.entries(l.costo)) costo[k] = (costo[k] || 0) + n;
    }
    return quanti ? { livello, quanti, costo } : null;
  }
  const finoEroe = (p, eroe) => finDove(p, q => prossimoLivelloEroe(q, eroe), q => alzaEroe(q, eroe));
  const finoSkill = (p, eroe, id) => finDove(p, q => prossimoLivelloSkill(q, eroe, id), q => alzaSkill(q, eroe, id));
  const finoGear = (p, id) => finDove(p, q => { const l = prossimoLivello(q, id); return l && { livello: livelloInVendita(q, id), costo: { oro: l.prezzo } }; }, q => compra(q, id));
  // E questi li comprano davvero. Restituiscono quanti ne sono saliti
  const finchePuo = sale => { let quanti = 0; while (sale()) quanti++; return quanti; };
  const alzaEroeMax = (p, eroe) => finchePuo(() => alzaEroe(p, eroe)), alzaSkillMax = (p, eroe, id) => finchePuo(() => alzaSkill(p, eroe, id)), compraMax = (p, id) => finchePuo(() => compra(p, id));
  const CRESCONO = ['vita', 'attacco', 'curaLuce', 'curaPiu', 'scudoMassimo'];
  const alLivello = (basi, livello) => ({ ...basi, ...Object.fromEntries(CRESCONO.map(k => [k, Math.round(basi[k] * forza(livello))])) });
  const statistiche = (p, eroe, livello = livelloEroe(p, eroe)) => alLivello(statisticheBase(p, eroe), livello);
  const senzaArma = Object.fromEntries(['piuCure', 'piuPropri', 'piuFuori', 'piuBraci', 'piuReazioni', 'piuScudi', 'piuSpore'].map(k => [k, 0]));   // le percentuali delle armi alternative, a zero
  // Vita, attacco e bonus di un personaggio con quello che indossa, al livello 1
  function statisticheBase(p, eroe) {
    const base = D.personaggi[eroe], tot = { attacco: 0, vita: 0, moltAttacco: 1, moltVita: 1, critico: 0, critDanno: 0, energiaBase: 0, intesaIniziale: 0, curaLuce: 0, curaPiu: 0, scudoMassimo: 0, riflesso: 0, colpiForti: 0, moltConto: 1, piuVelocita: 0, ...senzaArma };
    for (const id of Object.values(p.equip[eroe] || { arma: gearIniziale(eroe, 'arma'), armatura: gearIniziale(eroe, 'armatura') }))
      for (const [k, v] of Object.entries(effettiGear(id, p.gear[id] || 0))) tot[k] = k.startsWith('molt') ? tot[k] * v : tot[k] + v;
    const piu = stat => 1 + dalNodi(p.nodi, eroe, stat), tempra = { critico: 0, critDanno: 0, ...effettiTempra(p.tempra?.[eroe]) }, sub = sommaSubstat(p, eroe);   // i progressi di prima della forgia non hanno tempra
    return { vita: Math.round((base.vita + tot.vita) * tot.moltVita * (piu('vita') + sub.vita)), attacco: Math.round((base.attacco + tot.attacco) * tot.moltAttacco * (piu('attacco') + sub.attacco)),
             velocita: Math.round(base.velocita * (conArma(tot, 'piuVelocita') + sub.velocita)), energiaBase: tot.energiaBase, intesaIniziale: tot.intesaIniziale, curaLuce: tot.curaLuce, curaPiu: tot.curaPiu, scudoMassimo: tot.scudoMassimo, riflesso: tot.riflesso, colpiForti: tot.colpiForti, moltConto: tot.moltConto, ...Object.fromEntries(Object.keys(senzaArma).map(k => [k, tot[k]])), piuCure: tot.piuCure + Math.round(sub.cure * 1000) / 10, ricarica: Math.round(sub.ricarica * 1000) / 10,
             critico: tempra.critico + tot.critico / 100 + dalNodi(p.nodi, eroe, 'critico') + sub.critico, critDanno: tempra.critDanno + tot.critDanno / 100 + dalNodi(p.nodi, eroe, 'dannoCritico') + sub.critDanno,
             eccesso: (p.sovratempra?.includes(eroe) ? D.forgia.sovratempra.cambio : 0) + (ritoccata(p.nodi, base.passiva).eccesso || 0),
             votiva: p.votiva && eroe === D.forgia.votiva.per ? D.forgia.votiva.ricarica : 0,
             inRosso: p.inRosso && eroe === D.forgia.inRosso.per ? D.forgia.inRosso.difesa : 0 };
  }

  // --- Substat ---
  const SB = D.substat, substatAperte = p => sezioneAperta(p, 'substat');
  // Quelle che un personaggio può avere
  const vociSubstat = eroe => Object.keys(SB.voci).filter(k => !SB.per[k] || D.personaggi[eroe].ruolo === SB.per[k]);
  const substatBase = Object.fromEntries(Object.entries(D.gear).map(([id, { per, slot }]) => [id, (SB.base[D.personaggi[per]?.ruolo] || SB.base.altri)[slot].map(stat => [stat, 0])]));
  // Le tre righe di un pezzo, [stat, grado]. Chi non l'ha ancora comprato non ne ha, e nemmeno in Casa, dove il gear è uguale per tutti
  const substatDi = (p, id) => (!p.gear[id] || p.substat === null ? [] : p.substat?.[id]?.righe ?? substatBase[id]);
  const valoreSubstat = (stat, grado) => SB.voci[stat][grado];
  function sommaSubstat(p, eroe) {
    const tot = Object.fromEntries(Object.keys(SB.voci).map(k => [k, 0]));
    for (const id of Object.values(p.equip[eroe] || {})) for (const [stat, grado] of substatDi(p, id)) tot[stat] += valoreSubstat(stat, grado) / 100;
    return tot;
  }
  // Perché non si può tirare: 'chiusa', 'pezzo' (non ce l'ha), 'scelta' (c'è un tiro da tenere o lasciare), 'doppia' (la stat è già in un'altra riga), 'alta' (è già al massimo), 'rune', o null se si può
  function bloccoTiro(p, id, posto, stat) {
    if (!substatAperte(p) || !vociSubstat(D.gear[id].per).includes(stat)) return 'chiusa';
    const righe = substatDi(p, id), dove = righe.findIndex(([k]) => k === stat);
    if (!righe[posto]) return 'pezzo';
    if (p.tiro) return 'scelta';
    if (dove >= 0 && dove !== posto) return 'doppia';
    if (dove === posto && righe[posto][1] === SB.gradi.length - 1) return 'alta';
    return p.rune < 1 ? 'rune' : null;
  }
  // Il prossimo tiro su quel pezzo dà di sicuro la stat voluta
  const tiroSicuro = (p, id, posto, stat) => substatDi(p, id)[posto]?.[0] === stat || (p.substat[id]?.mancati || 0) + 1 >= SB.garanzia;
  // Restituisce { stat, grado, voluta, sicuro }, o null. Se è quella voluta è già sul pezzo, altrimenti aspetta in p.tiro che si dica se tenerla
  function tiraSubstat(p, id, posto, stat, seme) {
    if (bloccoTiro(p, id, posto, stat)) return null;
    const x = { seme: seme | 0 }, righe = copia(substatDi(p, id)), mancati = p.substat[id]?.mancati || 0, stessa = righe[posto][0] === stat, sicuro = tiroSicuro(p, id, posto, stat);
    const altre = vociSubstat(D.gear[id].per).filter(k => k !== stat && !righe.some(([y]) => y === k));
    const esce = casuale(x) < SB.probabilita || sicuro || !altre.length ? stat : altre[Math.floor(casuale(x) * altre.length)], voluta = esce === stat;
    let caso = casuale(x), grado = SB.gradi.findIndex(parte => (caso -= parte) < 0);
    if (grado < 0) grado = SB.gradi.length - 1;
    if (stessa) grado = Math.max(grado, righe[posto][1] + 1);
    else if (sicuro) grado = Math.max(grado, SB.garantito);
    p.rune--;
    if (voluta) righe[posto] = [stat, grado]; else p.tiro = { id, posto, stat: esce, grado };
    p.substat[id] = { righe, mancati: stessa ? mancati : voluta ? 0 : mancati + 1 };
    return { stat: esce, grado, voluta, sicuro };
  }
  // Un tiro andato su un'altra stat: la si tiene al posto di quella che c'era, oppure resta tutto com'è
  function chiudiTiro(p, tiene) {
    if (!p.tiro) return false;
    const { id, posto, stat, grado } = p.tiro;
    if (tiene) p.substat[id].righe[posto] = [stat, grado];
    p.tiro = null;
    return true;
  }
  // Dal salvataggio: solo pezzi che si hanno, con righe che possono esistere
  function leggiSubstat(p, v) {
    const riga = (id, x) => Array.isArray(x) && vociSubstat(D.gear[id].per).includes(x[0]) && Number.isInteger(x[1]) && x[1] >= 0 && x[1] < SB.gradi.length;
    for (const [id, suo] of Object.entries(v.substat || {})) {
      const { righe, mancati } = suo || {};
      if (p.gear[id] > 0 && Array.isArray(righe) && righe.length === substatBase[id].length && righe.every(x => riga(id, x)) && new Set(righe.map(x => x[0])).size === righe.length)
        p.substat[id] = { righe: righe.map(([stat, grado]) => [stat, grado]), mancati: Number.isInteger(mancati) && mancati > 0 ? Math.min(mancati, SB.garanzia - 1) : 0 };
    }
    const { id, posto, stat, grado } = v.tiro || {}, suo = Object.hasOwn(p.substat, id) && p.substat[id];
    if (suo && Number.isInteger(posto) && suo.righe[posto] && riga(id, [stat, grado]) && !suo.righe.some(([k]) => k === stat)) p.tiro = { id, posto, stat, grado };
  }

  // --- Forgia ---
  const forgiaAperta = p => p.completate[D.forgia.dopo] > 0;
  const effettiTempra = livello => { const l = D.forgia.livelli[livello - 1]; return l ? { critico: l.critico, critDanno: l.danno } : {}; };
  // Quanto fa critico un personaggio con la sua tempra, o con un'altra: { percento, molt }
  function criticoDi(p, eroe, livello = p.tempra[eroe]) {
    const { critico, critDanno, eccesso } = statisticheBase({ ...p, tempra: { ...p.tempra, [eroe]: livello } }, eroe), prob = G.critProbabilita + critico;
    return { percento: Math.round(Math.min(1, prob) * 100), molt: Math.round((G.critMoltiplicatore + critDanno + Math.max(0, prob - 1) * eccesso) * 100) / 100 };
  }
  const prossimaTempra = (p, eroe) => (forgiaAperta(p) && disponibile(p, eroe) && D.forgia.livelli[p.tempra[eroe]]) || null;
  function tempra(p, eroe) {
    const l = prossimaTempra(p, eroe);
    if (!l || p.oro < l.prezzo) return false;
    p.tempra[eroe]++;
    p.oro -= l.prezzo;
    return true;
  }
  // Perché non si può prendere la Sovratempra: 'presa', 'chiusa', 'tempra' (non è ancora al massimo), 'oro', o null se si può
  function bloccoSovratempra(p, eroe) {
    if (p.sovratempra.includes(eroe)) return 'presa';
    if (!forgiaAperta(p) || !disponibile(p, eroe)) return 'chiusa';
    if (p.tempra[eroe] < D.forgia.livelli.length) return 'tempra';
    return p.oro < D.forgia.sovratempra.prezzo ? 'oro' : null;
  }
  function sovratempra(p, eroe) {
    if (bloccoSovratempra(p, eroe)) return false;
    p.sovratempra.push(eroe);
    p.oro -= D.forgia.sovratempra.prezzo;
    return true;
  }
  // La Tempra votiva e Conto in rosso sono di un personaggio solo. Perché non si possono prendere: 'presa', 'chiusa', 'oro', o null se si può
  function bloccoSuo(p, id) {
    const { per, prezzo } = D.forgia[id];
    if (p[id]) return 'presa';
    if (!forgiaAperta(p) || !disponibile(p, per)) return 'chiusa';
    return p.oro < prezzo ? 'oro' : null;
  }
  function compraSuo(p, id) {
    if (bloccoSuo(p, id)) return false;
    p[id] = true;
    p.oro -= D.forgia[id].prezzo;
    return true;
  }
  const bloccoVotiva = p => bloccoSuo(p, 'votiva'), votiva = p => compraSuo(p, 'votiva'), bloccoInRosso = p => bloccoSuo(p, 'inRosso'), inRosso = p => compraSuo(p, 'inRosso');
  const valoriInRosso = () => ({ prezzo: D.forgia.inRosso.prezzo, percento: Math.round(D.forgia.inRosso.difesa * 100), conta: D.forgia.inRosso.conta });
  // Per l'interfaccia: quelli di quel personaggio, con il nome che hanno nei testi
  const temprePersonali = eroe => [{ id: 'votiva', blocco: bloccoVotiva, compra: votiva, valori: valoriVotiva }, { id: 'inRosso', blocco: bloccoInRosso, compra: inRosso, valori: valoriInRosso }].filter(({ id }) => D.forgia[id].per === eroe);
  const valoriVotiva = () => ({ prezzo: D.forgia.votiva.prezzo, percento: D.forgia.votiva.ricarica });
  const valoriSovratempra = () => ({ prezzo: D.forgia.sovratempra.prezzo, percento: D.forgia.sovratempra.cambio, massimo: Math.round((G.critProbabilita + D.forgia.livelli.at(-1).critico) * 100) });   // massimo: dove arriva il critico con la sola Tempra

  // --- Effetti dei critici ---
  const EC = D.effettiCritici, effettiAperti = p => p.completate[EC.dopo] > 0;
  const effettoDi = (p, eroe) => (effettiAperti(p) ? p.effetti[eroe] || EC.base : '');
  function scegliEffetto(p, eroe, id) {
    if (!effettiAperti(p) || !disponibile(p, eroe) || !EC.lista[id]) return false;
    p.effetti[eroe] = id;
    return true;
  }
  // Nel camerino, durante la run: prima di certi piani, mentre si sceglie il buff o ci si riposa. Cambia solo questa run
  const camerinoAperto = s => !s.ondata && !s.tomba && ['buff', 'riposo'].includes(s.fase) && !!D.regioni[s.regione].camerino?.includes(s.piano + 1);
  function cambiaEffetto(s, eroe, id) {
    const e = s.eroi.find(x => x.id === eroe);
    if (!camerinoAperto(s) || !e || !EC.lista[id]) return false;
    e.effetto = id;
    return true;
  }
  const valoriEffetto = id => ({ ...EC.lista[id], percentoParte: Math.round((EC.lista[id].parte || 0) * 100), percentoCura: Math.round((EC.lista[id].cura || 0) * 100) });

  // Finendo quella regione arriva in negozio del gear più forte
  const portaGear = regione => Object.values(D.gear).some(g => g.livelli.some(l => l.dopo === regione));

  // Il villaggio parte dal livello 1 e cresce ogni tante regioni finite
  const livelloVillaggio = p => 1 + Math.floor(idRegioni.filter(id => p.completate[id] > 0).length / G.regioniPerVillaggio);
  // Fino a che livello si può comprare adesso
  const livelloMassimo = (p, id) => Math.max(p.gear[id] || 0, D.gear[id].dopoGilda && !p.gilda ? 0 : D.gear[id].livelli.filter(l => !l.dopo || p.completate[l.dopo] > 0).length);
  // Il livello che si compra adesso, o 0: sempre quello dopo, uno alla volta. Un pezzo unico va prima trovato
  function livelloInVendita(p, id) {
    const adesso = p.gear[id];
    if (adesso >= livelloMassimo(p, id) || (D.gear[id].unico && !adesso)) return 0;
    return adesso + 1;
  }
  // Che cosa mostra il negozio per un personaggio: i pezzi unici ci sono solo dopo averli trovati, e se si rinforzano
  // Il gear per le ulti sta nella sala d'armi (inBottega), tutto il resto qui
  const perUnaUlti = id => !!(D.gear[id].ulti || D.gear[id].inDue);
  const inBottega = (p, eroe) => (sezioneAperta(p, 'gear') ? Object.keys(D.gear).filter(id => D.gear[id].per === eroe && perUnaUlti(id) && livelloMassimo(p, id) && (soleAperte(p) || !D.ulti[D.gear[id].ulti]?.sola)) : []);
  const inNegozio = (p, eroe) => Object.keys(D.gear).filter(id => D.gear[id].per === eroe && !perUnaUlti(id) && livelloMassimo(p, id) && !(D.gear[id].unico && (!p.gear[id] || D.gear[id].livelli.length < 2)))
    .sort((a, b) => !!D.gear[a].unico - !!D.gear[b].unico);   // prima ciò che vende il negozio, poi i pezzi dei boss: sono tanti, e le armi alternative finivano in fondo
  // Con il prezzo da pagare adesso. sconto: la parte tolta, 0 se il livello non è superato da quelli arrivati finendo una regione
  function prossimoLivello(p, id) {
    const n = livelloInVendita(p, id), { livelli } = D.gear[id], massimo = livelloMassimo(p, id);
    if (!n) return null;
    const sconto = n < massimo && livelli[massimo - 1].dopo ? G.scontoSuperati : 0;
    return { ...livelli[n - 1], prezzo: Math.round(livelli[n - 1].prezzo * (1 - sconto)), sconto };
  }
  function compra(p, id) {
    const l = prossimoLivello(p, id);
    if (!l || p.oro < l.prezzo || !disponibile(p, D.gear[id].per)) return false;
    p.gear[id] = livelloInVendita(p, id);
    p.oro -= l.prezzo;
    return true;
  }
  function equipaggia(p, id) {
    const { slot, per } = D.gear[id];
    if (!possiede(p, id)) return false;
    p.equip[per][slot] = id;
    return true;
  }

  const ramo = nome => Object.keys(D.nodi).filter(id => D.nodi[id].ramo === nome).sort((a, b) => D.nodi[a].posto[0] - D.nodi[b].posto[0]);
  const nodoPrecedente = id => D.nodi[id].dopo;
  // I rami da mostrare: chi è nel party e quello delle skill combinate
  const RAMI_ULTI = D.bottega.rami, tuttiRami = [...new Set(Object.values(D.nodi).map(n => n.ramo))];
  const rami = p => tuttiRami.filter(nome => !RAMI_ULTI[nome] && disponibile(p, nome));
  // Quelli delle ulti condivise, nella sala d'armi: quello di John e Jane e quelli di chi ha almeno una ulti in due
  const ramiUlti = p => tuttiRami.filter(nome => RAMI_ULTI[nome] && sezioneAperta(p, 'albero') && nodiVisibili(p, nome).length > 0);
  // Un ramo fa vedere i nodi di una regione da quando ci si può entrare; si aprono finendola
  const nodiVisibili = (p, nome) => ramo(nome).filter(id => (!D.nodi[id].regione || regioneAperta(p, D.nodi[id].regione)) && (!D.nodi[id].su || ultiNota(p, D.nodi[id].su)));
  const nodoAperto = (p, id) => !D.nodi[id].regione || p.completate[D.nodi[id].regione] > 0;
  function sbloccabile(p, id) {
    const prima = nodoPrecedente(id);
    if (RAMI_ULTI[D.nodi[id].ramo] ? !sezioneAperta(p, 'albero') || (D.nodi[id].su && !p.ultiComprate.includes(D.nodi[id].su)) : !disponibile(p, D.nodi[id].ramo)) return false;
    return nodoAperto(p, id) && !p.nodi.includes(id) && p.essenza >= D.nodi[id].costo && (!prima || p.nodi.includes(prima));
  }
  function sblocca(p, id) {
    if (!sbloccabile(p, id)) return false;
    p.essenza -= D.nodi[id].costo;
    p.nodi.push(id);
    p.rimborso = 0;
    return true;
  }
  // Tutto ciò che si può sbloccare adesso in un ramo, con l'essenza che c'è: dal centro verso l'esterno, saltando ciò che costa troppo
  function sbloccabili(p, nome) {
    const prova = { ...p, nodi: [...p.nodi] }, suoi = ramo(nome), presi = [];
    for (let id; (id = suoi.find(id => sbloccabile(prova, id))); presi.push(id)) sblocca(prova, id);
    return presi;
  }
  function sbloccaRamo(p, nome) {
    const presi = sbloccabili(p, nome);
    presi.forEach(id => sblocca(p, id));
    return presi.length > 0;
  }
  const costoNodi = ids => ids.reduce((t, id) => t + D.nodi[id].costo, 0);
  // Quanta essenza torna indietro: con il nome di un ramo conta solo quello
  const valoreNodi = (p, nome) => costoNodi(p.nodi.filter(id => !nome || D.nodi[id].ramo === nome));
  function rimborsa(p, nome) {
    p.essenza += valoreNodi(p, nome);
    p.nodi = nome ? p.nodi.filter(id => D.nodi[id].ramo !== nome) : [];
    if (!ultiAperte(p).includes(p.ulti)) p.ulti = ultiCondivise[0];
  }

  // --- La strega: i tratti nascosti ---
  const stregaAperta = p => p.completate[D.strega.dopo] > 0;
  const trattiDi = idEroe => Object.keys(D.tratti).filter(id => D.tratti[id].per === idEroe);
  const prezzoTratto = id => D.strega.prezzi[trattiDi(D.tratti[id].per).indexOf(id)];
  // Il prossimo che può svegliare, o null: gli altri restano nascosti
  const prossimoTratto = (p, idEroe) => trattiDi(idEroe).find(id => !p.tratti.includes(id)) ?? null;
  // Le lacrime: da quale ombra arrivano quelle di un personaggio, per chi valgono quelle di un'ombra, quante ne lascia a chi la batte
  const fonte = idEroe => D.personaggi[idEroe].arrivo ?? D.strega.coppia;
  const fonti = [...new Set(idStoria.map(fonte))];
  const lacrimePer = (p, tipo) => idStoria.filter(id => fonte(id) === tipo && disponibile(p, id));
  const lacrimeOmbra = (p, tipo, quante = 1) => (stregaAperta(p) && fonti.includes(tipo) ? D.strega.lacrime * quante : 0);
  // La prima volta che ci si parla: abbastanza per il primo tratto di John e di Jane. Restituisce quante ne dà, 0 se le ha già date
  function donoStrega(p) {
    if (!stregaAperta(p) || p.dono) return 0;
    const quante = D.strega.prezzi[0] * idStoria.filter(id => !D.personaggi[id].arrivo).length;
    p.lacrime[D.strega.coppia] += quante;
    p.dono = true;
    return quante;
  }
  // Le prove si vincono in ordine, una per livello di tratto. prove: quante ne sono state vinte, e quindi anche il posto della prossima
  const provaAperta = (p, i = p.prove) => stregaAperta(p) && i < D.strega.prova.livelli.length && p.completate[idRegioni[D.strega.prova.livelli[i].regione - 1]] > 0;
  // Il numero, da 1, della prova che si sta facendo o si è appena finita; fuori da una prova, della prossima
  const numeroProva = (p, s) => (s?.tomba === PROVA ? s.prove + (s.fase !== 'uscita') : p.prove + 1);
  // Perché non si può svegliare: 'chiusa', 'zona' (la sua prova si apre più avanti), 'prova', 'nodo', 'lacrime'; null se si può
  function bloccoTratto(p, id) {
    const { per, nodo: serve } = D.tratti[id];
    if (!stregaAperta(p) || !disponibile(p, per) || prossimoTratto(p, per) !== id) return 'chiusa';
    const livello = trattiDi(per).indexOf(id);
    if (p.prove <= livello) return provaAperta(p, livello) ? 'prova' : 'zona';
    return serve && !p.nodi.includes(serve) ? 'nodo' : p.lacrime[fonte(per)] < prezzoTratto(id) ? 'lacrime' : null;
  }
  function svegliaTratto(p, id) {
    if (bloccoTratto(p, id)) return false;
    p.lacrime[fonte(D.tratti[id].per)] -= prezzoTratto(id);
    p.tratti.push(id);
    return true;
  }
  const valoreTratti = p => p.tratti.reduce((t, id) => t + prezzoTratto(id), 0);
  function rimborsaTratti(p) {
    for (const id of p.tratti) p.lacrime[fonte(D.tratti[id].per)] += prezzoTratto(id);
    p.tratti = [];
  }
  // I numeri per le descrizioni
  const PARTI = ['vita', 'difesa', 'danno', 'cura', 'soglia', 'probabilita', 'anticipa', 'resta'];
  function valoriTratto(id) {
    const k = D.tratti[id];
    return { ...G, difesa: Math.round(D.tratti.pattoSangue.difesa * 100), turni: D.tratti.pattoSangue.turni, ...k, ...Object.fromEntries(PARTI.filter(c => k[c]).map(c => [c, Math.round(k[c] * 100)])), ...(k.molt && { molt: Math.round((k.molt - 1) * 100) }), ...(k.subiti && { percentoSubiti: Math.round((1 - k.subiti) * 100) }) };
  }

  // --- La sala d'armi: le ulti condivise da comprare ---
  const sezioneAperta = (p, id) => p.completate[D.bottega.sezioni[id]] > 0;
  const sezioniBottega = p => Object.entries(D.bottega.sezioni).map(([id, dopo]) => ({ id, dopo, aperta: sezioneAperta(p, id) }));
  const bottegaAperta = p => sezioniBottega(p).some(x => x.aperta);
  const ultiInVendita = [...ultiCondivise.slice(1), ...ultiInDue], gruppoUlti = id => (!D.ulti[id].con ? 'coppia' : dellaGilda(D.ulti[id].di) ? 'gilda' : 'storia');
  const autoriUlti = id => (D.ulti[id].con ? [D.ulti[id].di, D.ulti[id].con] : [...idProtagonisti]);
  // Se ne può già parlare: la zona che la mette in vendita si può giocare, e nessuno dei due è ancora un segreto
  const ultiNota = (p, id) => (!D.ulti[id].dopo || regioneAperta(p, D.ulti[id].dopo)) && (gruppoUlti(id) !== 'gilda' || !!p.gilda) && autoriUlti(id).every(x => (dellaGilda(x) ? nellaGilda(p, x) : disponibile(p, x)));
  const prezzoUlti = id => { const { prezzi } = D.bottega; return D.ulti[id].prezzo ?? prezzi[D.ulti[id].dopo ?? 'senza'] ?? Object.values(prezzi).at(-1); };
  // Perché non si può comprare: 'presa', 'chiusa' (la sezione), 'zona' (da finire prima), 'persone' (manca uno dei due), 'oro', o null se si può
  function bloccoAcquisto(p, id) {
    if (p.ultiComprate.includes(id)) return 'presa';
    if (!ultiInVendita.includes(id) || !sezioneAperta(p, 'ulti')) return 'chiusa';
    if (!zonaUlti(p, id)) return 'zona';
    if (!autoriUlti(id).every(x => disponibile(p, x))) return 'persone';
    return p.oro < prezzoUlti(id) ? 'oro' : null;
  }
  function compraUlti(p, id) {
    if (bloccoAcquisto(p, id)) return false;
    p.oro -= prezzoUlti(id);
    p.ultiComprate.push(id);
    return true;
  }
  // Quelle da mostrare: { id, gruppo: 'coppia', 'storia' o 'gilda', tra: chi la fa, prezzo, dopo, blocco }
  const listinoUlti = p => ultiInVendita.filter(id => ultiNota(p, id)).map(id => ({ id, gruppo: gruppoUlti(id), tra: autoriUlti(id), prezzo: prezzoUlti(id), dopo: D.ulti[id].dopo ?? null, blocco: bloccoAcquisto(p, id) }));

  // Le ulti di John e Jane tra cui scegliere, e la scelta: una sola, vale dalla prossima run
  const ultiAperte = p => ultiCondivise.filter(id => id === ultiCondivise[0] || p.ultiComprate.includes(id));
  function scegliUlti(p, id) {
    if (!ultiAperte(p).includes(id)) return false;
    p.ulti = id;
    return true;
  }

  // Ripartire dal piano 1 cancella i buff salvati
  // Dove servono due squadre la gilda dev'essere al completo: quanti ne mancano
  const mancaGilda = (p, regione) => (conMete(regione) ? DATI.gilda.massimo - (p.gilda?.length || 0) : 0);
  function iniziaRun(p, seme, daGuardiano = false, regione = idRegioni[0]) {
    if (daGuardiano && p.ripartenza) return nuovaRun(seme, p, true, p.ripartenza.regione);
    if (!regioneAperta(p, regione) || mancaGilda(p, regione)) return null;
    if (daMiniboss(p, regione)) {
      p.ripartenza = ripartenzaMiniboss(p, seme);
      return nuovaRun(seme, p, true, regione);
    }
    p.ripartenza = null;
    return nuovaRun(seme, p, false, regione);
  }
  // La regione delle ondate: l'ultima di quelle esplorate, che le sa chi disegna. null finché i Sotterranei sono chiusi
  const regioneOndate = (p, esplorate = regioniAperte(p)) => (p.vinti[D.ondate.dopo] > 0 && regioniAperte(p).findLast(id => esplorate.includes(id) && !conBravura(id))) || null;
  // I buff salvati al guardiano restano dove sono: qui non si usano e non si perdono
  // seconda: chi della gilda ci va al posto di John e Jane, o null
  function iniziaOndate(p, seme, regione = regioneOndate(p), seconda = null) {
    if (!regioneOndate(p, [regione]) || (seconda && !assunti(p, seconda))) return null;
    return Object.assign(nuovaRun(seme, p, false, regione, 1, null, seconda), { ripartenza: copia(p.ripartenza) });
  }
  // La seconda squadra da sola, anche incompleta: solo nelle regioni già finite. null se non può partire
  function iniziaGilda(p, seme, regione, ids) {
    const { personaggi, massimo } = DATI.gilda;
    if (!(p.completate[regione] > 0) || conMete(regione) || conBravura(regione) || !ids.length || ids.length > massimo || new Set(ids).size !== ids.length || !ids.every(id => Object.hasOwn(personaggi, id))) return null;
    return nuovaRun(seme, p, false, regione, 0, null, ids);
  }
  // Almeno uno, senza doppioni, e tutti già comprati
  const assunti = (p, ids) => ids.length > 0 && new Set(ids).size === ids.length && ids.every(id => !!p.gilda?.includes(id));
  // Con chi si è comprato: tutti, o solo quelli scelti
  const iniziaSeconda = (p, seme, regione, ids = p.gilda || []) => (assunti(p, ids) ? iniziaGilda(p, seme, regione, ids) : null);
  // Uno scontro solo, per conoscere un personaggio prima di comprarlo, con due che fanno reazione con lui. Sono tutti com'è chi arriva, anche se si hanno già. Non dà niente
  function iniziaSaggio(p, seme, id) {
    if (!p.gilda || !nellaGilda(p, id)) return null;
    const s = Object.assign(iniziaGilda(tuttaLaGilda({ ...daZero(p), gilda: [], ultiComprate: daProvare(p) }), seme, DATI.gilda.saggio, [id, ...DATI.gilda.prova[id]]), { saggio: id, adatta: null });
    iniziaPiano(s, 1);                        // da capo: qui i nemici hanno i numeri della zona
    return s;
  }
  // La sfida del passante: solo John e Jane, piani suoi, buff compresi. Non si salva e non dà niente, tranne Juan
  function iniziaSfida(p, seme) {
    if (!passante(p)) return null;
    const s = nuovaRun(seme, { ...p, ripartenza: null, clausole: [], ...Object.fromEntries(RUOLI.map(ruolo => [ruolo, null])) }, false, DATI.gilda.quest.regione);
    Object.assign(s, { sfida: true, adatta: null, misura: misuraSfida(s, p) });
    iniziaPiano(s, 1);
    return s;
  }
  // Dove si prova qualcosa non si compra: di quelle in due ci sono quelle delle zone già finite
  const daProvare = p => ultiInDue.filter(id => zonaUlti(p, id));
  // --- Le lezioni al piano terra ---
  const lezioni = Object.keys(D.scuola.lezioni);
  const lezioneDi = s => D.scuola.lezioni[s.scuola.id];
  const passoLezione = s => (s.scuola && lezioneDi(s).passi[s.scuola.passo]) || null;
  const lezioneAperta = (p, id) => { const { dopo, squadra } = D.scuola.lezioni[id]; return (!dopo || p.completate[dopo] > 0) && squadra.every(x => !idReclute.includes(x) || p.reclute.includes(x)); };
  // Sono tutti com'è chi comincia: conta la meccanica, non quanto si è forti. I progressi di chi gioca non si toccano
  function iniziaLezione(p, id, seme = D.scuola.seme) {
    if (!lezioni.includes(id) || !lezioneAperta(p, id)) return null;
    const { regione, squadra: chi, ulti, proprie = {}, completate = [] } = D.scuola.lezioni[id], nuovi = { ...nuoviProgressi(), guida: p.guida, proprie };
    for (const x of completate) nuovi.completate[x] = 1;
    nuovi.ultiComprate = daProvare(nuovi);
    const s = nuovaRun(seme, chi.some(dellaGilda) ? { ...tuttaLaGilda({ ...nuovi, gilda: [] }), proprie } : nuovi, false, regione, 0, null, chi);
    Object.assign(s, { scuola: { id, passo: 0, fatte: 0 }, adatta: null, contatore: 0, energia: 0, ...(ulti && { ulti }) });
    iniziaPiano(s, 1);
    preparaPasso(s);
    return s;
  }
  // Chi non può cadere: la squadra mai, l'ultimo nemico finché c'è ancora da imparare. Chi ha altre barre di vita le può perdere
  const tieneInPiedi = (s, b) => { const passo = passoLezione(s); return b.lato === 'eroi' || (passo && !passo.libero && !passo.cadono && b.barra >= barreDi(b) && vivi(s.nemici).length === 1) ? 1 : 0; };
  const possibile = (s, id) => (Object.hasOwn(D.ulti, id) ? bloccoUltiDaSolo(s, id) : motivoDaSolo(s, id)) === null;
  function permessa(s, id) {
    const passo = passoLezione(s), quali = passo?.fai || passo?.solo;
    return !passo || (!passo.leggi && (!quali || quali.includes(id) || !quali.some(x => possibile(s, x))));
  }
  // Chi è di turno non può fare quello che il passo chiede: intanto si fa quel che si vuole
  const intantoLibero = s => { const { fai } = passoLezione(s) || {}; return !!fai && s.fase === 'azione' && !fai.some(x => possibile(s, x)); };
  function preparaPasso(s) {
    const { dai } = passoLezione(s) || {};
    if (!dai) return;
    const { eroi = {}, nemici = [], leggi, tocca: prossimo, ...suoi } = dai, mette = (u, { pv, ...campi }) => Object.assign(u, campi, pv && { pv: Math.round(u.pvMax * pv) });
    Object.assign(s, suoi);
    if (leggi) Object.assign(s.leggi, copia(leggi));
    for (const [id, campi] of Object.entries(eroi)) mette(unita(s, id), campi);
    nemici.forEach((campi, i) => campi && s.nemici[i]?.pv > 0 && mette(s.nemici[i], campi));
    if (prossimo) for (const u of [...vivi(s.eroi), ...vivi(s.nemici)]) if (u.id !== s.attore) u.attesa = u.id === prossimo ? 0 : Math.max(1, u.attesa);
  }
  // Il passo dopo. Finiti i passi la lezione è finita, anche se il nemico è ancora in piedi
  function avantiLezione(s) {
    if (!passoLezione(s)) return;
    Object.assign(s.scuola, { passo: s.scuola.passo + 1, fatte: 0 });
    if (passoLezione(s)) preparaPasso(s); else s.fase = 'uscita';
  }
  const capitato = (s, ev, { lato, ...campi }) => (!lato || unita(s, ev.id)?.lato === lato) && Object.entries(campi).every(([k, v]) => (v === true ? !!ev[k] : ev[k] === v));
  // Dagli eventi di una mossa o di un turno si capisce se il passo è fatto. Restituisce se si è andati avanti
  function seguiLezione(s, eventi) {
    const prima = s.scuola?.passo;
    for (const ev of s.scuola ? eventi || [] : []) {
      const passo = passoLezione(s);
      if (!passo || passo.leggi || passo.libero || s.fase === 'uscita') break;
      const fatto = passo.fai ? passo.fai.includes(ev.tipo === 'azione' ? ev.skill : ev.tipo === 'ulti' && ev.ulti) : [passo.finche].flat().some(x => capitato(s, ev, x));
      if (fatto && ++s.scuola.fatte >= (passo.volte || 1)) avantiLezione(s);
    }
    return s.scuola?.passo !== prima;
  }
  // Come sopra: la run salvata al guardiano non si tocca
  const sfidabile = (p, tipo) => (tipo === STAMPEDE ? stampedeAperta(p) : tipo === PROVA ? provaAperta(p) : tipo === BECCHINO ? p.stampede.vinte > 0 : tombaAperta(p, tipo));
  // seconda: come nei Sotterranei. La prova della strega sveglia i tratti della squadra della storia, e la gioca solo lei
  // volte: quante volte insieme. Vale solo per chi sta nella tomba: scudi, attacco e chi viene chiamato restano quelli
  function iniziaOmbra(p, seme, tipo, seconda = null, volte = 1) {
    if (tipo === STAMPEDE || !sfidabile(p, tipo) || (seconda && ([PROVA, BECCHINO].includes(tipo) || !assunti(p, seconda))) || !voltePossibili(tipo, volte)) return null;
    const s = Object.assign(nuovaRun(seme, p, false, postoCapo(tipo).regione, 0, tipo, seconda), { ripartenza: copia(p.ripartenza), volte });
    for (const n of s.nemici) if (n.tipo === tipo) moltiplica(n, volte);
    return s;
  }
  // Quanto oro in più danno le clausole accettate, su quello guadagnato fin qui
  const oroClausole = s => Math.round((s.guadagni.oroNemici + s.guadagni.oroPiani + s.guadagni.oroUnici) * s.clausole.reduce((t, id) => t + D.clausole.lista[id].oro, 0));
  const clausoleAperte = p => p.completate[D.clausole.dopo] > 0;
  const clausoleRun = (p, regione) => (clausoleAperte(p) && p.completate[regione] > 0 && !conBravura(regione) ? [...p.clausole] : []);   // quelle che varranno in una run lì
  function cambiaClausola(p, id) {            // la accetta, o la toglie se c'era già
    if (!clausoleAperte(p) || !D.clausole.lista[id]) return false;
    p.clausole = Object.keys(D.clausole.lista).filter(x => p.clausole.includes(x) !== (x === id));
    return true;
  }
  const valoriClausola = id => { const c = D.clausole.lista[id], percento = n => Math.round(n * 100); return { oro: percento(c.oro), vita: percento((c.vita || 1) - 1), danno: percento((c.danno || 1) - 1), punti: c.punti || 0 }; };
  const totaleGuadagni = s => ({ oro: s.guadagni.oroNemici + s.guadagni.oroPiani + s.guadagni.oroUnici + s.guadagni.oroOndate + oroClausole(s), essenza: s.guadagni.essenzaCapi + s.guadagni.essenzaBuff + s.guadagni.essenzaOmbre, lacrime: s.guadagni.lacrime, rune: s.guadagni.rune, medaglie: s.guadagni.medaglie, pergamene: s.guadagni.pergamene, esperienza: s.guadagni.esperienza });
  function incassa(p, s) {
    if (s.saggio || s.scuola) return;
    p.quest = s.quest;
    if (s.sfida) return;
    const tot = totaleGuadagni(s);
    p.oro += tot.oro - s.incassato.oro;
    p.essenza += tot.essenza - s.incassato.essenza;
    p.rune += tot.rune - s.incassato.rune;
    for (const k of MATERIALI) p.materiali[k] += tot[k] - s.incassato[k];
    if (tot.lacrime) p.lacrime[s.tomba] += tot.lacrime - s.incassato.lacrime;
    // Si somma a quello che c'è: intanto al villaggio si può essere saliti con le medaglie
    const imparato = tot.esperienza - s.incassato.esperienza;
    if (imparato) for (const { id } of tutti(s)) if (id in p.livelli) ({ livello: p.livelli[id], esperienza: p.esperienza[id] } = conEsperienza({ livello: p.livelli[id], esperienza: p.esperienza[id] + imparato }, s.regione));
    s.incassato = tot;
    if (s.guadagni.pezzo) p.gear[s.guadagni.pezzo] = 1;
    p.scalati = { ...s.scalati };
    p.vinti = { ...s.vinti };
    segnaStampede(p, s);
    p.completate = { ...s.completate };
    p.ombre = { ...s.ombre };
    p.bestiario = copia(s.bestiario);
    p.prove = s.prove;
    p.ripartenza = s.ripartenza && copia(s.ripartenza);
  }

  // --- Salvataggio: testo <-> progressi, senza sapere dove viene conservato
  const scriviSalvataggio = (p, altro = {}, run = null) => JSON.stringify({ versione: D.versioneSalvataggio, ...altro, progressi: p, run: inCorso(run) && !run.saggio && !run.scuola && !run.sfida ? run : null });
  // Una run è riprendibile se ha la stessa forma di una nuova e conosce solo id esistenti; altrimenti null.
  // Resta con il party con cui era partita, anche se nel frattempo si è unita una recluta
  const leggiValide = (s, lotta) => lotta && [s.leggi.attive, s.leggi.prossime].every(l => Array.isArray(l) && l.every(id => Object.hasOwn(L.elenco, id))) && Array.isArray(s.leggi.ultimi) &&
    Object.keys(s.leggi.conta).every(id => Object.hasOwn(L.elenco, id)) && ['serie', 'appelli'].every(k => Number.isInteger(s.leggi[k])) && ['infranta', 'pulito'].every(k => typeof s.leggi[k] === 'boolean');
  // La squadra che aspetta, e i gruppi delle due metà
  function validaSchiera(s, modello, simile, noti) {
    const { meta, gruppi, prima, altra } = s.schiera, sua = modello.schiera.altra, { mete: due } = pianoAttuale(s), intero = (n, massimo) => Number.isInteger(n) && n >= 0 && n <= massimo, moneta = D.regioni[s.regione].moneta;
    const inizi = due ? due.map((_, i) => due.slice(0, i).reduce((x, g) => x + g.length, 0)) : [], posto = g => inizi.findLastIndex(da => g % pianoAttuale(s).gruppi.length >= da);
    const tocca2 = ['avanza', 'azione', 'parata'].includes(s.fase);
    return intero(meta, gruppi.length - 1) && ['storia', 'gilda'].includes(prima) && (!due || (gruppi.length === due.length && gruppi.every((g, i) => g >= 0 && !!gruppoDi(pianoAttuale(s).gruppi, g) && posto(g) === i))) &&
      (!moneta || (['storia', 'gilda'].every(k => intero(s.schiera.debiti[k], moneta.massimo)) && intero(s.schiera.pagati, moneta.massimo) && intero(s.schiera.lancio, 1e6) && intero(s.schiera.espressi, 1e6))) &&
      (s.fase !== 'schieramento' || !!due) && (!tocca2 || (s.gruppo === gruppi[meta] && tocca(s) === chiVa(s, meta))) &&
      simile(altra, sua, ['adatta']) && noti(altra.buff, D.buff) && noti(altra.potenziati, D.buff) && noti(altra.nodi, D.nodi) && noti(altra.tratti, D.tratti) && simile(altra.livelliSkill, sua.livelliSkill, []) &&
      altra.eroi.length === sua.eroi.length && altra.eroi.every((e, i) => e.id === sua.eroi[i].id && e.livello >= 1 && e.esperienza >= 0 && simile(e, sua.eroi[i], []));
  }
  // Le carte coperte ci sono solo mentre durano
  function carteValide(s) {
    if (s.carte === undefined) return true;
    const { turni, scambi, nascosti = [], mazzo: m } = s.carte, posti = l => Array.isArray(l) && l.every(x => Number.isInteger(x) && x >= 0 && x < m.prima.length);
    if (![turni, scambi].every(x => Number.isInteger(x) && x > 0 && x < 20)) return false;
    if (!Array.isArray(nascosti) || new Set(nascosti).size !== nascosti.length || !nascosti.every(id => s.eroi.some(e => e.id === id))) return false;
    if (m === null) return s.fase !== 'azione' || s.nemici.some(n => D.nemici[n.tipo].carte || faTipo(n.tipo, 'mescola'));
    const chi = s.eroi.find(e => e.id === s.attore), sue = chi && mosseEroe(chi), uguali = l => Array.isArray(l) && !!sue && l.length === sue.length && sue.every(id => l.includes(id));
    return (s.fase !== 'azione' || (uguali(m.prima) && uguali(m.ordine))) && posti(m.aperte) && Array.isArray(m.scambi) && m.scambi.every(posti) && (m.scelta === null || m.aperte.some(i => m.ordine[i] === m.scelta));
  }
  const FASI_IN_CORSO = ['schieramento', 'avanza', 'azione', 'parata', 'buff', 'percorso', 'riposo', 'bivio', 'lato', 'dimentica'];
  const inCorso = s => !!s && FASI_IN_CORSO.includes(s.fase);
  const casa0 = s => conBravura(s.regione) && s.piano === 0 && s.fase === 'percorso';   // davanti alle prime porte
  const intero01 = (n, massimo) => Number.isInteger(n) && n >= 0 && n <= massimo;
  // Quello che c'è solo in Casa: i lati, i critici contati e le cose dimenticate
  // Promessa da bambini a metà: chi l'ha ricevuta sa com'era prima
  function unioneValida(s, e) {
    if (!e.unione) return e.unione === null && (e.panca === 0 || (e.panca === 1 && s.eroi.some(x => x.unione?.con === e.id)));
    const { con, turni, prima } = e.unione;
    return e.id === s.guida && e.panca === 0 && con !== e.id && s.eroi.some(x => x.id === con && protagonista(x) && x.panca === 1 && x.pv === 0 && x.pvPanca > 0) && Number.isInteger(turni) && turni > 0 && turni <= D.ulti.promessa.unisce &&
      ['pvMax', 'vitaTolta', ...Object.keys(PIENE)].every(k => Number.isFinite(prima?.[k])) && prima.vitaTolta >= 0 && prima.vitaTolta <= e.vitaTolta;
  }
  function casaValida(s, modello, simile, noti) {
    if (!conBravura(s.regione)) return s.bivio === null && s.conti === null && !s.dimenticati.length && s.porta === null;
    const { bivio: B, conti, dimenticati: via, porta } = s, dove = D.azioniNemici, lato = x => x === null || x === 0 || x === 1;
    const [eroe] = modello.eroi, cose = via.map(x => x.cosa), inLotta = ['avanza', 'azione', 'parata', 'lato'].includes(s.fase);
    return !!conti && Object.values(conti).every(n => intero01(n, 100)) && (porta === null || Object.hasOwn(D.buff, porta)) && s.strade.every(x => Object.hasOwn(D.buff, x.buff)) &&
      (B === null ? !inLotta : lato(B.lato) && B.peso.length === 2 && [...B.peso, B.forza].every(n => intero01(n, massimoPeso())) && Number.isFinite(B.fino) && (s.fase === 'lato') === (inLotta && B.lato === null && s.fase !== 'avanza')) &&
      new Set(cose).size === cose.length && cose.every(c => COSE.includes(c)) && via.every(x => (x.cosa !== 'compagno' || (D.personaggi[x.chi]?.ruolo && x.eroe?.id === x.chi && simile(x.eroe, eroe, []))) && (x.cosa !== 'buff' || noti(x.buff, D.buff))) &&
      vivi(s.nemici).every(n => n.tipo === 'preso' || (n.lati.length === 2 && noti(n.lati, dove) && noti(n.scartate, dove) && lato(n.coperto) && intero01(n.giro, 99) && n.storia.every(x => intero01(x.giro, 99) && intero01(x.lato, 1))));
  }
  // La Stampede com'era appena cominciata, con le stesse squadre e gli stessi nemici, e la stessa che gioca
  function modelloStampede({ eroi, stampede: { squadra, altra, ondata, meta, coppie, prima } }, p) {
    const squadre = [eroi, altra.eroi].map(l => l.map(e => e.id)), m = iniziaStampede({ ...p, stampede: { ...p.stampede } }, 0, squadra ? squadre.reverse() : squadre);
    Object.assign(m.stampede, { ondata, meta, coppie: copia(coppie), prima });
    chiamaOndata(m, squadra);
    vaOndata(m);
    if (chiVaOndata(m, meta) !== squadra) m.stampede.prima = 1 - prima;   // serve solo la forma: così chi entra è chi c'è adesso
    return m;
  }
  function stampedeValida(s, p, modello, simile, noti, lotta) {
    const { ondata, meta, coppie, prima, squadra, vinte, altra } = s.stampede, sua = modello.stampede.altra, posto = postoCapo(coppiaDi(s)[0]), numero = m => [m?.vita, m?.danno].every(n => Number.isFinite(n) && n > 0);
    return intero01(ondata, ondateStampede - 1) && [meta, prima, squadra].every(n => intero01(n, 1)) && vinte === p.stampede.vinte && [s.misura, altra.misura].every(m => capiStampede.every(c => numero(m?.[c]))) &&
      coppie.length === bossStampede.length && coppie.every(([b, ...altri]) => bossStampede.includes(b) && altri.length && Object.hasOwn(D.stampede.insieme, altri.length + 1)) && [...coppie.flat()].sort().join() === [...capiStampede].sort().join() &&
      s.regione === posto.regione && s.piano === posto.piano && s.gruppo === 0 && s.buff.length === +lotta && (s.fase === 'schieramento' || ((lotta || s.fase === 'buff') && squadra === chiVaOndata(s, meta))) &&
      simile(altra, sua, []) && !altra.buff.length && !altra.potenziati.length && noti(altra.nodi, D.nodi) && noti(altra.tratti, D.tratti) && simile(altra.livelliSkill, sua.livelliSkill, []) &&
      altra.eroi.every((e, i) => e.id === sua.eroi[i].id && e.livello >= 1 && simile(e, sua.eroi[i], []));
  }
  // Ha la vita di tutte le volte solo chi sta nella tomba, e chi lo sostituisce mentre è seduto sul trono
  const volteValide = s => { const { trono } = D.nemici[s.tomba] || {}, chi = [s.tomba, trono?.chi]; return [...s.nemici, ...(s.trono ? [s.trono] : [])].every(n => (n.volte ?? 1) === (chi.includes(n.tipo) ? s.volte : 1)); };
  function leggiRun(r, p) {
    try {
      const s = { volte: 1, ...copia(r) }, mista = s.tomba === STAMPEDE, due = !!s.schiera, storia = due && s.gilda ? s.schiera.altra : s;
      if (due !== (!!conMete(s.regione) && !s.ondata && !s.tomba) || (due && mancaGilda(p, s.regione))) return null;
      const compagni = Object.fromEntries(RUOLI.map(ruolo => [ruolo, (!mista && (due || !s.gilda) && diRuolo(storia, ruolo)?.id) || null]));
      if (Object.values(compagni).some(id => id && !p.reclute.includes(id)) || s.eroi.length > partyMassimo(p)) return null;
      const ids = s.gilda && !due && !mista ? s.eroi.map(e => e.id) : null;   // la seconda squadra
      if (ids && !ids.every(id => dellaGilda(id) && p.gilda?.includes(id))) return null;
      if (!idRegioni.includes(s.regione) || !regioneAperta(p, s.regione)) return null;
      s.bestiario = leggiBestiario(s.bestiario);
      const modello = mista ? modelloStampede(s, p) : nuovaRun(0, { ...p, ...compagni }, false, s.regione, !due && conMete(s.regione) ? 1 : 0, null, ids), piano = pianiDi(s.regione)[casa0(s) ? 0 : s.piano - 1];
      const casa = conBravura(s.regione);
      if (casa) scegliStrada(modello, 0);     // si comincia dalle porte: dietro ci sono i nemici
      let uno = modello.nemici[0];            // un nemico qualunque, per la forma
      if (mista) {
        const dentro = copia(modello);
        entraOndata(dentro);
        apreOndata(dentro, dentro.offerta[0]);
        uno = dentro.nemici[0];
      }
      if (due) {
        chiama(modello, tocca(s));
        const dentro = ['avanza', 'azione', 'parata'].includes(s.fase) ? modello : copia(modello);   // prima di entrare nessuno ha ancora quello che si prende all'inizio di uno scontro
        dentro.schiera.prima = tocca(s);
        entraMeta(dentro);
        uno = dentro.nemici[0];
      }
      const tipo = x => (Array.isArray(x) ? 'lista' : x === null ? 'null' : typeof x);
      const simile = (x, m, liberi) => Object.keys(m).every(k => liberi.includes(k) || tipo(x[k]) === tipo(m[k]));
      const noti = (lista, dove) => lista.every(id => Object.hasOwn(dove, id));
      const lotta = ['avanza', 'azione', 'parata', 'lato'].includes(s.fase);
      const ondate = Number.isInteger(s.ondata) && (s.ondata ? s.ondata > 0 && regioneOndate(p) && s.piano === pianoOndata(s.regione, s.ondata) && (lotta || s.fase === 'bivio') && !s.buff.length : s.fase !== 'bivio');
      const posto = s.tomba && !mista && sfidabile(p, s.tomba) && postoCapo(s.tomba), numero = m => [m?.vita, m?.danno].every(n => Number.isFinite(n) && n > 0);
      const cimitero = mista ? stampedeValida(s, p, modello, simile, noti, lotta) : s.tomba === null ? s.misura === null : !!posto && posto.regione === s.regione && posto.piano === s.piano && lotta && !s.ondata && !s.buff.length && (s.tomba === PROVA ? D.strega.prova.capi.every(c => numero(s.misura?.[c])) : numero(s.misura));
      const valida = inCorso(s) && !!piano && s.prove === p.prove && (mista || s.stampede === null) && ondate && cimitero && (!s.vena || (zoneVena(p).includes(s.regione) && D.vena.piani.includes(s.piano) && lotta && !!s.adatta && !s.ondata && !s.tomba && !s.buff.length)) && simile(s, modello, ['attore', 'ripartenza', 'trono', 'parata', 'contro', 'tomba', 'misura', 'adatta', 'premio', 'trovati', 'leggi', 'bivio', 'porta', 'scontro']) && voltePossibili(s.tomba, s.volte) && volteValide(s) && casaValida(s, modello, simile, noti) && (!due || validaSchiera(s, modello, simile, noti)) && noti(s.clausole, D.clausole.lista) && (s.leggi === null || leggiValide(s, lotta)) && carteValide(s) && simile(s.ombre, modello.ombre, []) &&
        Object.hasOwn(D.ulti, s.ulti) && ultiCondivise.includes(ultiPortata(s)) && idProtagonisti.includes(s.guida) && tutti(s).every(e => (e.ulti === '' ? !ultiPer(e.id).length : [...ultiPer(e.id), ...ultiSole(e.id)].includes(e.ulti)) && e.perUlti.length <= 2 && e.perUlti.every(g => Object.hasOwn(D.gear, g) && D.gear[g].per === e.id && (D.gear[g].ulti || D.gear[g].inDue))) && noti(s.buff, D.buff) && noti(s.potenziati, D.buff) && noti(s.offerta, D.buff) && noti(s.nodi, D.nodi) && noti(s.ultiComprate, D.ulti) && noti(s.tratti, D.tratti) &&
        simile(s.guadagni, modello.guadagni, ['pezzo']) && s.guadagni.pezzo === null && simile(s.incassato, modello.incassato, []) && simile(s.vinti, modello.vinti, []) && simile(s.completate, modello.completate, []) &&
        s.eroi.length === modello.eroi.length && simile(s.livelliSkill, modello.livelliSkill, []) && simile(s.scalati, modello.scalati, []) && s.eroi.every((e, i) => e.id === modello.eroi[i].id && e.livello >= 1 && e.esperienza >= 0 && simile(e, modello.eroi[i], ['unione']) && unioneValida(s, e)) &&
        [...(due && !lotta ? [] : s.nemici), ...(s.trono ? [s.trono] : [])].every(n => Object.hasOwn(D.nemici, n.tipo) && simile(n, uno, ['lettera', 'immune', 'guscio', 'coperto', ...(n.tipo === 'preso' ? ['giro', 'lati', 'ricordi', 'storia', 'scartate'] : [])]) && modello.eroi.some(e => e.id === n.mira)) &&
        [...(due && !lotta ? [] : s.nemici)].every(n => !n.scritti || n.scritti.every(id => s.eroi.some(e => e.id === id))) &&
        s.eroi.every(e => !!e.preso === vivi(s.nemici).some(n => n.chi === e.id) && (!e.preso || e.pv === 0)) && vivi(s.nemici).every(n => (n.tipo === 'preso') === s.eroi.some(e => e.id === n.chi)) &&
        (s.fase === 'percorso') === s.strade.length > 0 && s.strade.every(x => (x.premio === null || premi.includes(x.premio)) && (x.gruppo === null || !!(pianiDi(s.regione)[s.piano]?.gruppi && gruppoDi(pianiDi(s.regione)[s.piano].gruppi, x.gruppo)))) && (s.premio === null || premi.includes(s.premio)) &&
        (s.fase === 'riposo') === !!piano.riposo && (s.fase !== 'buff' || s.offerta.length > 0) &&
        (!lotta || (!!(piano.gruppi && gruppoDi(piano.gruppi, s.gruppo)) && vivi(s.eroi).length > 0 && vivi(s.nemici).length > 0)) &&
        (s.fase === 'azione' ? vivi(s.eroi).some(e => e.id === s.attore) : true) &&
        (s.contro ? s.fase === 'parata' && ['avanza', 'azione'].includes(s.contro.dopo) && s.contro.da.length > 0 && s.contro.chi.length > 0 && s.contro.da.every(id => vivi(s.nemici).some(n => n.id === id)) && s.contro.chi.every(id => s.eroi.some(e => e.id === id)) &&
          (s.contro.dopo === 'avanza' || vivi(s.eroi).some(e => e.id === s.attore)) : true) && s.eroi.every(e => e.effetto === '' || Object.hasOwn(EC.lista, e.effetto)) &&
        (s.fase === 'parata' ? (!!s.contro || vivi(s.nemici).some(n => n.id === s.attore && (s.parata?.mano ? daDifendere(s, n) : daParare(s, n)))) && simile(s.parata, nuovaBarra(modello), []) && s.parata.velocita > 0 : s.parata === null) && [s, ...(due ? [s.schiera.altra] : [])].every(x => x.adatta === null || (numero(x.adatta) && !s.ondata && !s.tomba));
      if (!valida || !s.saliti.every(x => tutti(s).some(e => e.id === x.id) && Number.isInteger(x.livello))) return null;
      s.ripartenza = copia(p.ripartenza);     // è la stessa dei progressi, già controllata
      if (lotta) for (const n of vivi(s.nemici)) intenzione(s, n);
      s.scontro ??= 0;                        // non c'era prima del conto dello scontro: si comincia a contare da qui
      if (!contoValido(s)) delete s.conto;
      delete s.contoPrima;
      if (!primatoValido(s)) delete s.primato;
      if (s.daGuardiano !== true) delete s.daGuardiano;
      return s;
    } catch {
      return null;
    }
  }

  // Fino alla versione 22 il party aveva un livello solo, preso con l'esperienza: le soglie dei livelli 2, 3, 4...
  const SOGLIE = [2, 5, 9, 14, 16, 19, 23, 28, 34, 38, 43, 49, 56, 64, 74, 84, 95, 106, 118], livelloDi = esperienza => 1 + SOGLIE.filter(n => esperienza >= n).length;
  // Fino alla versione 52 le ulti di John e Jane si aprivano con un nodo dello skill tree
  const APRIVANO = { tempesta: { nodo: 'apreTempesta', costo: 24 }, schiena: { nodo: 'apreSchiena', costo: 30 }, adesso: { nodo: 'apreAdesso', costo: 36 }, bottaERisposta: { nodo: 'apreBotta', costo: 42 }, tuttoONiente: { nodo: 'apreTutto', costo: 48 }, promessa: { nodo: 'aprePromessa', costo: 150 } };
  // I quattro nodi andati nella sala d'armi hanno lasciato il posto a uno piccolo: chi li aveva ha anche quello, senza il quale non avrebbe quelli dopo.
  // Adesso sono in fila, e prima no: chi ne aveva uno ha anche quelli che gli stanno prima
  const AL_POSTO = { ultiIntesa: 'coppia_0_1', ultiFuoco: 'coppia_3_1', ultiCritica: 'coppia_5_3', ultiForte: 'coppia_6_1' };
  const conosciuti = nodi => nodi.filter(id => Object.hasOwn(D.nodi, id)), finoA = id => (id ? [...finoA(nodoPrecedente(id)), id] : []);
  const senzaApre = nodi => [...new Set(nodi.filter(id => !Object.values(APRIVANO).some(x => x.nodo === id)).flatMap(id => (AL_POSTO[id] ? [...finoA(id), AL_POSTO[id]] : [id])))];
  // Anche i passaggi vecchi di una run guardano i nodi: quelli che non ci sono più si tolgono prima di cominciare
  const runSenzaApre = s => {
    const altra = x => x && { ...x, altra: { ...x.altra, nodi: senzaApre(x.altra.nodi) } };
    return { ...s, nodi: senzaApre(s.nodi), ...(s.schiera && { schiera: altra(s.schiera) }), ...(s.stampede && { stampede: altra(s.stampede) }) };
  };
  // Da ogni versione alla successiva
  const conversioni = {
    1: v => ({ ...v, reclute: [], healer: null, equip: { ...v.equip, chierica: nuoviProgressi().equip.chierica } }),   // la 2 aggiunge le reclute
    // la 3 aggiunge le regioni: prima c'era solo la Cripta, e chi l'aveva finita ha almeno un suo pezzo unico
    2: v => ({ ...v, completate: { cripta: uniciPresi(v).length ? 1 : 0 }, ripartenza: v.ripartenza && { regione: 'cripta', ...v.ripartenza } }),
    3: v => ({ ...v, tank: null, equip: { ...v.equip, pietra: nuoviProgressi().equip.pietra } }),   // la 4 aggiunge il tank
    4: v => v,                                // la 5 cambia solo la run: il favore del pubblico
    // la 6 aggiunge i livelli e un livello di gear per zona: il vecchio terzo arrivava dopo la Fucina, quindi è il nuovo quarto
    5: v => ({ ...v, esperienza: v.completate.fucina > 0 ? SOGLIE[D.regioni.fucina.livelloMassimo - 2] : 0,
               gear: Object.fromEntries(Object.entries(v.gear).map(([id, n]) => [id, D.gear[id]?.iniziale && n === 3 ? 4 : n])) }),
    6: v => ({ ...v, ripartenza: v.ripartenza && { energie: {}, ...v.ripartenza } }),   // la 7 aggiunge le ulti di un solo personaggio
    7: v => ({ ...v, tempra: {} }),           // la 8 aggiunge la tempra del fabbro
    // la 9 aggiunge le altre ulti di John e Jane: finora avevano solo Fuoco incrociato
    8: v => ({ ...v, ulti: 'fuocoIncrociato', ripartenza: v.ripartenza && { ulti: 'fuocoIncrociato', ...v.ripartenza } }),
    9: v => v,                                // la 10 cambia solo la run: il vetro dei nemici
    // la 11 aggiunge la spalla e la squadra da scegliere: chi riparte dal guardiano tiene quella con cui l'ha battuto
    10: v => ({ ...v, spalla: null, equip: { ...v.equip, gladiatrice: nuoviProgressi().equip.gladiatrice }, ripartenza: v.ripartenza && { compagni: [v.healer, v.tank].filter(Boolean), ...v.ripartenza } }),
    11: v => ({ ...v, dot: null, equip: { ...v.equip, fuochista: nuoviProgressi().equip.fuochista } }),   // la 12 aggiunge il dot
    12: v => ({ ...v, parata: null, equip: { ...v.equip, assassino: nuoviProgressi().equip.assassino } }),   // la 13 aggiunge chi para
    13: v => v,                               // la 14 cambia solo la run: gli scudi dei nemici e il trono
    14: v => v,                               // la 15 cambia solo la run: le ondate dei Sotterranei
    15: v => ({ ...v, ombre: {} }),           // la 16 aggiunge il cimitero
    16: v => v,                               // la 17 cambia solo la run: il critico sicuro di Punto di rottura
    17: v => ({ ...v, tratti: [], lacrime: {}, dono: false }),   // la 18 aggiunge i tratti nascosti della strega
    18: v => ({ ...v, provaVinta: false }),   // la 19 aggiunge la prova della strega: chi ha già svegliato qualcosa se lo tiene
    19: v => v,                               // la 20 cambia solo la run: le strade tra un piano e l'altro
    20: v => ({ ...v, effetti: {} }),         // la 21 aggiunge gli effetti dei critici
    21: ({ provaVinta, ...v }) => {           // la 22 dà una prova a ogni livello di tratto: chi aveva già il secondo o il terzo riprende le lacrime
      const primi = v.tratti.filter(id => trattiDi(D.tratti[id].per)[0] === id), lacrime = { ...v.lacrime };
      for (const id of v.tratti) if (!primi.includes(id)) lacrime[fonte(D.tratti[id].per)] = (lacrime[fonte(D.tratti[id].per)] ?? 0) + prezzoTratto(id);
      return { ...v, tratti: primi, lacrime, prove: provaVinta ? 1 : 0 };
    },
    // la 23 dà un livello a ogni personaggio e a ogni skill: tutti tengono quello che aveva il party, e le pergamene dei piani già superati arrivano adesso
    22: ({ esperienza, ...v }) => {
      const scalati = Object.fromEntries(idRegioni.map(id => {
        const piani = pianiDi(id), raro = piani.findIndex(x => x.raro);
        return [id, v.completate[id] > 0 ? piani.length : piani[raro].gruppi.some(g => g.nemici.some(n => v.vinti[n] > 0)) ? raro + 1 : 0];
      }));
      const pergamene = idRegioni.reduce((t, id) => t + pianiDi(id).slice(0, scalati[id]).reduce((n, _, i) => n + materialiPiano(id, i + 1).pergamene, 0), 0);
      return { ...v, livelli: Object.fromEntries(idStoria.map(e => [e, livelloDi(esperienza)])), livelliSkill: {}, materiali: { medaglie: 0, pergamene }, scalati };
    },
    // la 24 è il nuovo skill tree: si riparte da zero, con tutta l'essenza spesa. rimborso: quanta, da dire una volta
    23: v => {
      const rimborso = costoNodi(conosciuti(v.nodi)) + Object.values(APRIVANO).reduce((t, x) => t + (v.nodi.includes(x.nodo) ? x.costo : 0), 0), { ripartenza: x } = v;
      return { ...v, nodi: [], ulti: ultiCondivise[0], rimborso, essenza: v.essenza + rimborso,
               ripartenza: x && { ...x, energie: Object.fromEntries(Object.entries(x.energie || {}).map(([id, n]) => [id, Math.min(n, energiaPropriaMassima([], ultiDi(id) ?? ''))])) } };
    },
    // la 25 rimette l'esperienza, una per personaggio
    24: v => ({ ...v, esperienza: {} }),
    25: v => v,
    26: v => ({ ...v, sovratempra: [] }),     // la 27 aggiunge la Sovratempra del fabbro
    27: v => v,
    28: v => v,
    29: v => ({ ...v, clausole: [] }),        // la 30 aggiunge le clausole
    30: v => ({ ...v, gilda: null, quest: 0 }),   // la 31 aggiunge la gilda, chi ci si compra e la quest di Juan
    31: v => ({ ...v, votiva: false }),       // la 32 aggiunge la Tempra votiva del fabbro
    32: v => v,                               // la 33 cambia solo la run: le due squadre
    33: v => v,                               // la 34 aggiunge il Pozzo: i contatori che mancano li mette già chi legge
    34: v => v,                               // la 35 cambia solo la run: le percentuali delle armi alternative
    35: v => v,                               // anche la 36: chi è preso da un boss
    36: v => v,                               // anche la 37: chi è preso passa tra i nemici
    37: v => ({ ...v, proprie: {}, ripartenza: v.ripartenza && { ...v.ripartenza, proprie: {} } }),   // la 38 fa scegliere la ulti a ogni compagno
    38: v => ({ ...v, corredo: {}, tornati: [] }),   // la 39 aggiunge Casa: che cosa si indossa lì, e chi si è riportato indietro
    39: v => daZero(v),                       // la 40 fa partire la gilda da zero: chi c'è resta, ma torna com'è appena assunto, senza rimborso
    40: v => ({ ...v, ripartenza: v.ripartenza && { ...v.ripartenza, ...caricheNuove(conosciuti(v.nodi), v.ripartenza) } }),   // la 41 dà a ogni ulti il suo costo
    41: v => ({ ...v, guida: idProtagonisti[0] }),   // la 42 sa chi è il protagonista scelto: lo dice l'interfaccia appena letto il salvataggio
    42: v => ({ ...v, stampede: nuoviProgressi().stampede }),   // la 43 aggiunge la Stampede: chi aveva già il Pozzo aperto lo tiene
    43: v => v,                               // anche la 44: le zone già finite seguono la squadra
    44: v => v,                               // la 45 cambia solo la run: il gear per le ulti
    45: v => v,                               // anche la 46: con Promessa da bambini l'altro torna in panchina
    46: v => ({ ...v, equip: { ...v.equip, prefica: nuoviProgressi().equip.prefica } }),   // la 47 aggiunge la Prefica
    47: v => ({ ...v, inRosso: false }),      // la 48 aggiunge Conto in rosso, del fabbro
    48: v => v,                               // la 49 dà più barre di vita ai nemici del Pozzo
    49: v => ({ ...v, salvate: nuoviProgressi().salvate, bestiario: bestiarioPassato(v) }),   // la 50 aggiunge le squadre salvate e il bestiario
    50: v => v,                               // la 51 cambia solo la run: la regola dei boss
    51: v => v,                               // la 52 cambia solo la run: la regola dei guardiani
    // la 53 apre la sala d'armi: chi aveva già una ulti condivisa se la tiene, e i nodi che aprivano quelle di John e Jane non ci sono più
    52: v => ({ ...v, nodi: senzaApre(v.nodi), ultiComprate: [...ultiCondivise.slice(1).filter(id => v.nodi.includes(APRIVANO[id]?.nodo)), ...ultiInDue.filter(id => zonaUlti(v, id) && (D.ulti[id].dopo || v.gilda !== null))] }),
    53: v => v,                               // la 54 cambia solo la run: i nemici che provocano e quelli che regalano scudi
    54: v => ({ ...v, rune: 0, substat: {}, tiro: null }),   // la 55 aggiunge le substat e la Vena
  };
  // Con i costi della 41: chi aveva più energia di quella che serve adesso tiene quella che serve
  const caricheNuove = (nodi, { ulti, energia, energie, proprie }) => ({ energia: Math.min(energia, D.ulti[ulti]?.energia ?? 0),
    energie: Object.fromEntries(Object.entries(energie || {}).map(([id, n]) => [id, Math.min(n, energiaPropriaMassima(nodi, proprie?.[id] || ultiDi(id) || ''))])) });
  // Dalla 28 i nemici hanno una difesa, e vita e scudi sono scesi di altrettanto. Il Mirmillone l'aveva già
  const vitaRimasta = tipo => (1 - (D.nemici[tipo].difesa || 0)) / (tipo === 'mirmillone' ? 0.5 : 1);
  // Dalla 52 la regola ce l'hanno anche gli ultimi guardiani. Verricello e Riflesso, al loro piano, riscuotono i debiti: il loro attacco passa ai conti nuovi. L'Orologiaio ha uno scudo, e in cambio un po' meno vita
  function conGuardiani(s) {
    const moneta = monetaDi(s), suo = moneta && s.piano < pianiDi(s.regione).length && riscuoteLi(s), meno = D.nemici.orologiaio.conScudo;
    const molt = suo ? conDebiti(s, pagati(s)) / conDebiti(s, pagati(s), tocca(s), moneta) : 1;   // prima erano quelli di tutta la zona
    const conScudo = n => (n.tipo !== 'orologiaio' || n.evocato ? n : { ...n, pv: n.pv && Math.max(1, Math.round(n.pv * meno)), pvMax: Math.round(n.pvMax * meno) });
    return { ...s, nemici: s.nemici.map(n => ({ ...conScudo(n), attacco: n.attacco * molt })) };
  }
  // Dalla 51 i boss hanno una regola. Chi era già in campo resta con la vita che ha, e passa ai numeri nuovi
  const VETRI_IN_PIU = { regina: [4, 5] };    // nella prima e nella seconda fase
  function conRegola(s, n) {
    const { attacco, regola: { peso, pieno } = {} } = D.nemici[n.tipo], piu = VETRI_IN_PIU[n.tipo]?.[+n.faseDue], cambi = {};
    if (peso && !s.misura) cambi.attacco = n.attacco * attacco / pieno;   // il resto adesso viene dalla vita di chi colpisce. Le ombre l'attacco ce l'hanno già giusto
    if (piu && n.lastre) cambi.lastre = n.lastre + piu;
    if (n.storia?.length) cambi.storia = n.storia.map(x => ({ peso: 0, ...x }));
    if (n.chi) cambi.da = s.nemici.find(x => x.pv > 0 && D.nemici[x.tipo].regola?.id === 'presi')?.id;
    const moneta = s.schiera?.debiti && s.piano === pianiDi(s.regione).length && D.regioni[s.regione].moneta;
    if (moneta) cambi.attacco = n.attacco * conDebiti(s, pagati(s)) / conDebiti(s, pagati(s), tocca(s), moneta);   // i conti con la Custode sono i suoi
    return { ...n, ...cambi };
  }
  const conversioniRun = {
    1: s => ({ ...s, eroi: s.eroi.map(e => ({ scudo: 0, benedetto: 0, curaLuce: 0, scudoMassimo: 0, ...e })) }),
    2: s => ({ ...s, regione: 'cripta', completate: { ...nuoviProgressi().completate, cripta: s.uniciPresi.length ? 1 : 0 },
               vinti: { ...nuoviProgressi().vinti, ...s.vinti }, nemici: s.nemici.map(n => ({ calore: 0, ...n })) }),
    3: s => ({ ...s, eroi: s.eroi.map(e => ({ provoca: 0, granito: 0, riflesso: 0, ...e })) }),
    4: s => ({ favore: 0, reazione: 0, noia: 0, bis: false, ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate },
               eroi: s.eroi.map(e => ({ ultima: '', ...e })), nemici: s.nemici.map(n => ({ sfida: 0, ...n })) }),
    5: (s, p) => {                            // eroi e nemici passano ai numeri nuovi, con la stessa parte di vita che avevano
      const g = pianoAttuale(s).gruppi && gruppo(s), livello = livelloDi(p.esperienza);
      const parte = (u, pvMax) => (u.pv > 0 ? Math.max(1, Math.round(pvMax * u.pv / u.pvMax)) : 0);
      return { ...s, esperienza: p.esperienza, livello, saliti: 0,
        eroi: s.eroi.map(e => {
          const basi = statisticheBase({ ...p, substat: null }, e.id), { vita, ...resto } = alLivello(basi, livello);   // le substat allora non c'erano
          return { ...e, ...resto, basi, pvMax: vita, pv: parte(e, vita) };
        }),
        nemici: s.nemici.map(n => {
          const d = D.nemici[n.tipo], pvMax = Math.round(d.vita * g.vita / vitaRimasta(n.tipo));
          return { ...n, pvMax, pv: parte(n, pvMax), attacco: (d.regola?.pieno || d.attacco) * g.danno };
        }) };
    },
    6: s => ({ ...s, eroi: s.eroi.map(e => ({ energia: 0, ...e })) }),
    7: s => ({ ...s, eroi: s.eroi.map(e => ({ critico: 0, critDanno: 0, ...e, basi: { critico: 0, critDanno: 0, ...e.basi } })) }),
    8: s => ({ ulti: 'fuocoIncrociato', ...s, eroi: s.eroi.map(e => ({ schiena: 0, ancora: 0, ...e })) }),
    9: s => ({ ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate }, nemici: s.nemici.map(n => ({ lastre: 0, esposto: 0, ...n })) }),
    10: s => ({ ...s, eroi: s.eroi.map(e => ({ fuoriTurno: 0, agguato: 0, raffica: 0, ...e })) }),
    11: s => ({ ...s, nemici: s.nemici.map(n => ({ braci: 0, ...n })) }),
    12: s => ({ parata: null, ...s, eroi: s.eroi.map(e => ({ protetto: 0, filo: 0, energiaMassima: energiaPropriaMassima(s.nodi, ultiDi(e.id) ?? ''), ...e })) }),
    13: s => ({ trono: null, allineati: false, ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate },
                eroi: s.eroi.map(e => ({ colpiForti: 0, ...e, basi: { colpiForti: 0, ...e.basi } })), nemici: s.nemici.map(n => ({ scudo: 0, barra: 1, ...n })) }),
    14: s => ({ ondata: 0, ...s, guadagni: { oroOndate: 0, esperienza: 0, ...s.guadagni } }),
    15: s => ({ tomba: null, misura: null, ombre: nuoviProgressi().ombre, ...s, guadagni: { essenzaOmbre: 0, ...s.guadagni } }),
    16: s => ({ ...s, eroi: s.eroi.map(e => ({ certo: 0, ...e })) }),
    17: s => ({ tratti: [], ...s, guadagni: { lacrime: 0, ...s.guadagni }, incassato: { lacrime: 0, ...s.incassato }, nemici: s.nemici.map(n => ({ maledetto: 0, ...n })), ...(s.trono && { trono: { maledetto: 0, ...s.trono } }) }),
    18: s => ({ provaVinta: false, ...s }),
    19: s => ({ strade: [], premio: null, ...s }),
    20: (s, p) => ({ contro: null, ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate }, ombre: { ...nuoviProgressi().ombre, ...s.ombre },
                     eroi: s.eroi.map(e => ({ cerone: 0, moltConto: 1, effetto: effettoDi(p, e.id), ...e, basi: { moltConto: 1, ...e.basi } })), nemici: s.nemici.map(n => ({ posa: 0, ferita: 0, ...n })),
                     trono: s.trono && { posa: 0, ferita: 0, ...s.trono } }),
    21: ({ provaVinta, ...s }) => ({ ...s, prove: provaVinta ? 1 : 0, tratti: s.tratti.filter(id => trattiDi(D.tratti[id].per)[0] === id) }),
    22: ({ esperienza, livello, saliti, ...s }, p) => {
      const { esperienza: _, ...guadagni } = s.guadagni, zero = { medaglie: 0, pergamene: 0 };
      return { trovati: null, ...s, scalati: { ...p.scalati }, livelliSkill: nuovaRun(0).livelliSkill, guadagni: { ...zero, ...guadagni }, incassato: { ...zero, ...s.incassato }, eroi: s.eroi.map(e => ({ livello, ...e })) };
    },
    23: s => s,
    24: s => ({ saliti: [], ...s, guadagni: { esperienza: 0, ...s.guadagni }, incassato: { esperienza: 0, ...s.incassato }, eroi: s.eroi.map(e => ({ esperienza: 0, ...e })) }),
    25: s => ({ ...s, eroi: s.eroi.map(e => ({ rialzato: 0, ...e, energiaMassima: energiaPropriaMassima(s.nodi, ultiDi(e.id) ?? '') })) }),   // Alba chiede più energia
    26: s => ({ ...s, eroi: s.eroi.map(e => ({ eccesso: 0, ...e, basi: { eccesso: 0, ...e.basi } })) }),
    27: s => {                                // chi è già in campo tiene la stessa parte di vita
      const nuovo = n => {
        const quanto = x => (x > 0 ? Math.max(1, Math.round(x * vitaRimasta(n.tipo))) : 0);
        return { tenacia: 0, ...n, pvMax: quanto(n.pvMax), pv: quanto(n.pv), scudo: quanto(n.scudo) };
      };
      return { ...s, nemici: s.nemici.map(nuovo), trono: s.trono && nuovo(s.trono) };
    },
    28: s => ({ ...s, eroi: s.eroi.map(e => ({ sconforto: 0, ...e })) }),
    29: s => ({ leggi: null, clausole: [], ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate }, ombre: { ...nuoviProgressi().ombre, ...s.ombre },
                scalati: { ...nuoviProgressi().scalati, ...s.scalati }, eroi: s.eroi.map(e => ({ reati: 0, assolto: 0, ...e })) }),
    30: s => ({ quest: 0, ...s }),
    31: s => ({ ...s, eroi: s.eroi.map(e => ({ votiva: 0, ...e, basi: { votiva: 0, ...e.basi } })) }),
    32: s => ({ schiera: null, ...s, vinti: { ...nuoviProgressi().vinti, ...s.vinti }, completate: { ...nuoviProgressi().completate, ...s.completate }, ombre: { ...nuoviProgressi().ombre, ...s.ombre }, scalati: { ...nuoviProgressi().scalati, ...s.scalati } }),
    33: s => {
      const zero = nuoviProgressi(), senza = l => l.map(e => ({ lento: 0, scotta: 0, ...e }));
      return { ...s, ...Object.fromEntries(['vinti', 'completate', 'ombre', 'scalati'].map(k => [k, { ...zero[k], ...s[k] }])), eroi: senza(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: senza(s.schiera.altra.eroi) } } }) };
    },
    34: s => {
      const eroi = l => l.map(e => ({ ...senzaArma, ...e, basi: { ...senzaArma, ...e.basi } }));
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    35: s => {
      const eroi = l => l.map(e => ({ preso: 0, ...e }));
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    36: s => {                                // prima chi era preso restava in fila con la sua vita: torna libero
      const eroi = l => l.map(e => ({ ...e, preso: 0 }));
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    37: s => {
      const eroi = l => l.map(e => ({ ulti: ultiDi(e.id) ?? '', vigila: 0, cova: 0, promessa: 0, ...e }));
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    38: s => {
      const zero = nuoviProgressi();
      return { ...s, bivio: null, conti: null, dimenticati: [], porta: null, ...Object.fromEntries(['vinti', 'completate', 'ombre', 'scalati'].map(k => [k, { ...zero[k], ...s[k] }])) };
    },
    39: s => (s.gilda || s.schiera ? null : s),   // la gilda riparte da zero: una run in cui c'era non si riprende
    40: s => {                                // ogni ulti ha il suo costo
      const nodi = s.nodi, eroi = l => l.map(e => { const energiaMassima = energiaPropriaMassima(nodi, e.ulti); const { promessa, ...resto } = e; return { ...resto, attira: 0, unione: null, energiaMassima, energia: Math.min(e.energia, energiaMassima) }; });
      return { ...s, eroi: eroi(s.eroi), energia: Math.min(s.energia, D.ulti[s.ulti].energia), ripartenza: s.ripartenza && { ...s.ripartenza, ...caricheNuove(nodi, s.ripartenza) },
               ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    41: s => {                                // chi era in panchina torna in campo con la vita che aveva
      const eroi = l => l.map(({ panca, pvPanca, ...e }) => (panca ? { ...e, pv: pvPanca, attesa: intervallo(e) } : e));
      return { ...s, guida: eroi(s.eroi).find(e => e.unione)?.id ?? idProtagonisti[0], eroi: eroi(s.eroi), ...(s.schiera && { schiera: { ...s.schiera, altra: { ...s.schiera.altra, eroi: eroi(s.schiera.altra.eroi) } } }) };
    },
    42: s => ({ stampede: null, ...s }),
    43: s => ({ adatta: null, ...s, ...(s.schiera && { schiera: { ...s.schiera, altra: { adatta: null, ...s.schiera.altra } } }) }),   // chi è già dentro finisce con i nemici di prima
    44: s => {                                // chi aspetta sta in schiera, o nella Stampede
      const eroi = l => l.map(e => ({ perUlti: [], ...e })), fuori = x => ({ ...x, altra: { ...x.altra, eroi: eroi(x.altra.eroi) } });
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: fuori(s.schiera) }), ...(s.stampede && { stampede: fuori(s.stampede) }) };
    },
    45: s => {                                // una Promessa in corso finisce qui: l'altro era ancora in campo, e la nuke resta pronta
      const eroi = l => l.map(e => ({ panca: 0, pvPanca: 0, ...e, ...(e.unione && { ...e.unione.prima, pv: e.pv > 0 ? Math.max(1, Math.min(e.unione.prima.pvMax, Math.round(e.pv / e.pvMax * e.unione.prima.pvMax))) : 0, attira: 0, unione: null }) }));
      const fuori = x => ({ ...x, altra: { ...x.altra, eroi: eroi(x.altra.eroi) } });
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: fuori(s.schiera) }), ...(s.stampede && { stampede: fuori(s.stampede) }) };
    },
    46: s => {                                // chi c'è non ha ancora incontrato la Prefica
      const eroi = l => l.map(e => ({ ...senzaSegni, maleficio: 0, ...e, ...(e.unione && { unione: { ...e.unione, prima: { vitaTolta: 0, ...e.unione.prima } } }) })), altra = x => x && { ...x, altra: { ...x.altra, eroi: eroi(x.altra.eroi) } };
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: altra(s.schiera) }), stampede: altra(s.stampede), nemici: s.nemici.map(n => ({ sangue: [], ...n })), trono: s.trono && { sangue: [], ...s.trono }, dimenticati: s.dimenticati.map(x => (x.eroe ? { ...x, eroe: eroi([x.eroe])[0] } : x)) };
    },
    47: s => {
      const eroi = l => l.map(e => ({ inRosso: 0, ...e, basi: { inRosso: 0, ...e.basi } })), altra = x => x && { ...x, altra: { ...x.altra, eroi: eroi(x.altra.eroi) } };
      return { ...s, eroi: eroi(s.eroi), ...(s.schiera && { schiera: altra(s.schiera) }), stampede: altra(s.stampede), dimenticati: s.dimenticati.map(x => (x.eroe ? { ...x, eroe: eroi([x.eroe])[0] } : x)) };
    },
    48: s => ({ ...s, nemici: s.nemici.map(n => (['secchio', 'rospo', 'annegato', 'anguilla'].includes(n.tipo) ? { ...n, barra: D.nemici[n.tipo].barre } : n)) }),   // chi era già in campo aveva tutta la vita in una barra sola: è all'ultima
    49: (s, p) => { const x = { ...s, bestiario: copia(p.bestiario) }; for (const n of [...s.nemici, ...(s.trono ? [s.trono] : [])]) incontra(x, n.tipo); return x; },   // chi è in campo lo si è già incontrato
    50: s => ({ ...s, nemici: s.nemici.map(n => conRegola(s, n)) }),
    51: conGuardiani,
    52: (s, p) => ({ ...s, ultiComprate: [...p.ultiComprate] }),   // i nodi li ha già sistemati runSenzaApre
    53: s => { const nuovo = n => ({ provoca: 0, dono: 0, ...n, ...(['armatura', 'annegato'].includes(n.tipo) && n.inCarica && { turni: n.turni + 1 }) }); return { ...s, nemici: s.nemici.map(nuovo), trono: s.trono && nuovo(s.trono) }; },
    54: s => {                                // chi è già dentro finisce con i numeri di prima
      const eroi = l => l.map(e => ({ ricarica: 0, avanzo: 0, ...e, basi: { ricarica: 0, ...e.basi } })), altra = x => x && { ...x, altra: { avanzo: 0, ...x.altra, eroi: eroi(x.altra.eroi) } };
      return { avanzo: 0, ...s, vena: false, guadagni: { rune: 0, ...s.guadagni }, incassato: { rune: 0, ...s.incassato }, eroi: eroi(s.eroi), ...(s.schiera && { schiera: altra(s.schiera) }), stampede: altra(s.stampede), dimenticati: s.dimenticati.map(x => (x.eroe ? { ...x, eroe: eroi([x.eroe])[0] } : x)) };
    },
  };
  // Restituisce { progressi, altro, run }, oppure null se il testo è rovinato o di una versione sconosciuta.
  // run è la run in corso, o null se non c'è o non si può riprendere: i progressi restano validi.
  // convertito: c'è solo se il testo era di una versione precedente
  function leggiSalvataggio(testo) {
    try {
      let { versione, progressi: v, run, ...altro } = JSON.parse(testo);
      const convertito = versione < D.versioneSalvataggio;
      if (run && versione <= 52) try { run = runSenzaApre(run); } catch { run = null; }
      for (; versione < D.versioneSalvataggio; versione++) {
        v = conversioni[versione](v);
        try { run = run && conversioniRun[versione](run, v); } catch { run = null; }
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
      p.rimborso = intero(v.rimborso);
      for (const k of MATERIALI) p.materiali[k] = intero(v.materiali[k] ?? 0);
      for (const id of idRegioni) p.scalati[id] = intero(v.scalati[id] ?? 0, pianiDi(id).length);
      p.quest = intero(v.quest, SEGRETO);
      if (v.gilda !== null) {
        p.gilda = [];
        for (const id of noti(v.gilda, DATI.gilda.personaggi)) { if (!nellaGilda(p, id)) throw new Error('quest non finita'); accogliInGilda(p, id); }
      }
      for (const e of [...idStoria, ...(p.gilda || [])]) {
        const { skill } = D.personaggi[e];
        p.livelli[e] = Math.max(1, intero(v.livelli[e] ?? 1, G.livelli.costi.length + 1));
        p.esperienza[e] = intero(v.esperienza[e] ?? 0);
        for (const id of skill) if (id in v.livelliSkill) p.livelliSkill[id] = Math.max(1, intero(v.livelliSkill[id], massimoSkill(p.livelli[e])));
      }
      for (const id of Object.keys(p.gear)) p.gear[id] = intero(v.gear[id] ?? 0, D.gear[id].livelli.length);
      for (const e of Object.keys(p.tempra)) p.tempra[e] = intero(v.tempra[e] ?? 0, D.forgia.livelli.length);
      p.sovratempra = noti(v.sovratempra, p.livelli);
      p.rune = intero(v.rune);
      leggiSubstat(p, v);
      p.votiva = v.votiva === true;
      p.inRosso = v.inRosso === true;
      for (const [e, id] of Object.entries(v.effetti)) if (e in p.livelli && Object.hasOwn(EC.lista, id)) p.effetti[e] = id;
      p.nodi = noti(v.nodi, D.nodi);
      if (p.nodi.some(id => nodoPrecedente(id) && !p.nodi.includes(nodoPrecedente(id)))) throw new Error('nodo senza il precedente');
      p.tratti = noti(v.tratti, D.tratti);
      if (p.tratti.some(id => { const suoi = trattiDi(D.tratti[id].per); return !suoi.slice(0, suoi.indexOf(id)).every(x => p.tratti.includes(x)); })) throw new Error('tratto senza il precedente');
      for (const id of fonti) p.lacrime[id] = intero(v.lacrime[id] ?? 0);
      p.dono = v.dono === true;
      p.prove = intero(v.prove, D.strega.prova.livelli.length);
      p.clausole = noti(v.clausole, D.clausole.lista);
      p.ultiComprate = noti(v.ultiComprate, Object.fromEntries(ultiInVendita.map(id => [id, true])));
      if (!scegliUlti(p, v.ulti)) throw new Error('ulti non sbloccata');
      if (!idProtagonisti.includes(v.guida)) throw new Error('guida sconosciuta');
      p.guida = v.guida;
      for (const id of Object.keys(p.vinti)) p.vinti[id] = intero(v.vinti[id] ?? 0);
      for (const id of idRegioni) p.completate[id] = intero(v.completate[id] ?? 0);
      for (const id of tombe) p.ombre[id] = intero(v.ombre[id] ?? 0);
      p.bestiario = leggiBestiario(v.bestiario);
      for (const e of Object.keys(p.equip)) for (const slot of Object.keys(p.equip[e])) {
        const id = (dellaGilda(e) ? v.equip[e] || p.equip[e] : v.equip[e])[slot];
        if (Object.hasOwn(D.gear, id) && D.gear[id].slot === slot && D.gear[id].per === e) equipaggia(p, id);
      }
      for (const [e, pezzi] of Object.entries(v.corredo)) for (const [slot, id] of Object.entries(pezzi)) if (Object.hasOwn(DATI.gear, id) && D.gear[id].slot === slot && D.gear[id].per === e) p.corredo[e] = { ...p.corredo[e], [slot]: id };
      p.tornati = noti(v.tornati, Object.fromEntries(riportabili.map(id => [id, true])));
      if (p.tornati.length > vittorieCasa(p)) throw new Error('riportati senza vincere');
      p.reclute = noti(v.reclute, Object.fromEntries(idReclute.map(id => [id, true])));
      for (const ruolo of RUOLI) {
        if (v[ruolo] !== null && (!p.reclute.includes(v[ruolo]) || D.personaggi[v[ruolo]].ruolo !== ruolo)) throw new Error('compagno non reclutato');
        p[ruolo] = v[ruolo];
      }
      p.stampede.vinte = intero(v.stampede.vinte);
      for (const [e, id] of Object.entries(v.proprie)) if (Object.hasOwn(D.personaggi, e)) scegliPropria(p, e, id);   // dopo la Stampede, che apre quelle in solitaria
      p.stampede.blocca = v.stampede.blocca === true && stampedeArrivata(p) && !p.stampede.vinte;
      p.stampede.persa = v.stampede.persa === true && stampedeArrivata(p);
      if (v.stampede.buff) p.stampede.buff = Object.fromEntries(['storia', 'gilda'].map(k => [k, noti(v.stampede.buff[k], D.buff)]));
      if (squadreValide(p, v.stampede.squadre)) p.stampede.squadre = copia(v.stampede.squadre);
      p.salvate = leggiSalvate(v.salvate);
      const troppi = lista => lista.length > postiCompagni(p) || new Set(lista.map(id => D.personaggi[id].ruolo)).size !== lista.length;
      if (troppi(compagni(p))) throw new Error('squadra troppo grande');
      if (v.ripartenza && idRegioni.includes(v.ripartenza.regione)) {   // di una regione che non c'è più si perde solo la ripartenza
        const suoi = noti(v.ripartenza.compagni, Object.fromEntries(p.reclute.map(id => [id, true])));
        if (troppi(suoi)) throw new Error('squadra troppo grande');
        const { regione, piano, ulti, proprie, buff, buffGilda, energia, energie, roundPrecedenti, offerta, dimenticati } = v.ripartenza, sua = id => ([...ultiPer(id), ...ultiSole(id)].includes(proprie?.[id]) ? proprie[id] : ultiDi(id) ?? ''), conSue = [...idProtagonisti.filter(id => proprie?.[id]), ...p.reclute], due = conMete(regione);
        if (!regioneAperta(p, regione) || !(pianiDi(regione)[piano - 2]?.raro || (regione === D.stampede.dopo && piano === pianoMiniboss)) || mancaGilda(p, regione)) throw new Error('piano non valido');
        if (!ultiCondivise.includes(ulti)) throw new Error('ulti sconosciuta');
        const via = conBravura(regione) && dimenticati.map(({ cosa, chi, buff }) => ({ cosa, ...(cosa === 'compagno' && { chi }), ...(cosa === 'buff' && { buff: noti(buff, D.buff) }) }));
        if (via && (new Set(via.map(x => x.cosa)).size !== via.length || !via.every(x => COSE.includes(x.cosa) && (!x.chi || (p.reclute.includes(x.chi) && !suoi.includes(x.chi)))))) throw new Error('ricordo sconosciuto');
        p.ripartenza = { regione, piano, ulti, compagni: suoi, ...(via && { dimenticati: via }), buff: noti(buff, D.buff), energia: intero(energia, D.ulti[ulti].energia),
                         energie: Object.fromEntries([...conSue, ...(due ? p.gilda : [])].filter(id => id in energie).map(id => [id, intero(energie[id], energiaPropriaMassima(p.nodi, sua(id)))])), proprie: Object.fromEntries([...conSue, ...(due ? p.gilda : [])].filter(id => id in energie).map(id => [id, sua(id)])), roundPrecedenti: intero(roundPrecedenti),
                         ...(due && { buffGilda: noti(buffGilda, D.buff) }), ...(offerta && { offerta: noti(offerta, D.buff) }) };
      }
      return { progressi: p, altro, run: run ? leggiRun(run, p) : null, ...(convertito && { convertito }) };
    } catch {
      return null;
    }
  }

  const conScotta = f => (s, ...altro) => { const ev = f(s, ...altro); return ev && scottaLink(s, ev); };
  return { substatAperte, vociSubstat, substatDi, valoreSubstat, sommaSubstat, bloccoTiro, tiroSicuro, tiraSubstat, chiudiTiro, zoneVena, scontroVena, iniziaVena, sezioneAperta, sezioniBottega, bottegaAperta, ultiInVendita, prezzoUlti, bloccoAcquisto, compraUlti, listinoUlti, ramiUlti, inBottega, effettiUlti, serveAdesso, ultiSole, soleAperte, daSoloIn, solaDi, portataDi, solitario, runSola, comeUlti: conNodi, mosseEroe, conBravura, saraCritico, contoCritico, probCritico, scegliLato, conLato, previsioniLato, mosseDi, cresce, piuLato, scordato, daDimenticare, dimentica, prestati, perCorredo, corredoDi, scegliCorredo, allaPari, daRiportare, riporta, riportabili, daDifendere,
           ferisci: infliggi, dannoNemico, rinasceAncora, spinta, infrante, vietata, leggiProssime, condannaPrevista, valoriLeggi, serieAssolta, clausoleAperte, clausoleRun, cambiaClausola, valoriClausola, oroClausole,
           versoLivello, MATERIALI, numeroProva, provaAperta, livelloEroe, livelloSkill, massimoEroi, massimoSkill, prossimoLivelloEroe, prossimoLivelloSkill, alzaEroe, alzaSkill, finoEroe, finoSkill, finoGear, alzaEroeMax, alzaSkillMax, compraMax, materialiPiano, piuSkill, piuMosse,
           inNegozio, bloccoSovratempra, sovratempra, valoriSovratempra, bloccoVotiva, votiva, valoriVotiva, bloccoInRosso, inRosso, valoriInRosso, temprePersonali, ricarica, ricaricaCoppia,
           resiste, resisteFuoco, resisteRitardo, ritardabile, ladro, chiProvoca, effettiAperti, effettoDi, scegliEffetto, camerinoAperto, cambiaEffetto, valoriEffetto, dannoCerone, toglieCura, dannoContro, controPrevisto, sinergieDi, valoriSinergia, combinazioni, valoriCombinazione, nuoviProgressi, squadra, squadraPiena, postiCompagni, postoLibero, compagniRipartenza, disponibile, reclutaInArrivo, accogli, scegliRecluta, lasciaRecluta, runDiProva, compagno, coppia, previsioni, inPericolo, costoDi, previstoAlleati, gearIniziale, possiede, statistiche, effettiGear, livelloVillaggio, portaGear, lastreMassime, scudoMassimo, barreDi, esitoColpo, dannoIntero, passaSotto, livelloMassimo, livelloInVendita, prossimoLivello, forgiaAperta, criticoDi, prossimaTempra, tempra, compra, equipaggia, rami, ramo, nodiVisibili, nodoPrecedente, nodoAperto, sbloccabile, sblocca, sbloccabili, sbloccaRamo, costoNodi, valoreNodi, rimborsa, haTratto, stregaAperta, trattiDi, prezzoTratto, prossimoTratto, bloccoTratto, svegliaTratto, valoreTratti, rimborsaTratti, fonte, lacrimePer, lacrimeOmbra, donoStrega, valoriTratto, daMaledire, costoVita,
           squadraAdesso, salvataInCampo, salvaSquadra, eliminaSquadra, nominaSquadra, mancaSalvata, richiamaSquadra,
           rivali, guadagno, indole, STAMPEDE, stampedeArrivata, stampedeAperta, perStampede, squadreValide, squadreProposte, iniziaStampede, ondataStampede, ondateStampede, scambiaOndata, entraOndata, lasciaStampede, premioStampede, daMiniboss, pianoMiniboss, buffMiniboss, capiStampede, nemiciOndata: s => coppiaDi(s),
           nemiciDi, zoneBestiario, conosciuto, rango, misureDi,
           PROVA, sfidabile, tombe, postoCapo, BECCHINO, cimiteroAperto, tombaAperta, premioOmbra, volteMassime, sogliaRinascita, unaVita, iniziaOmbra,
           lezioni, lezioneAperta, iniziaLezione, passoLezione, avantiLezione, seguiLezione, intantoLibero,
           iniziaGilda, dellaGilda, gildaAperta, costruisciGilda, arruola, iniziaSeconda, iniziaSaggio, tuttaLaGilda, dati: D, colpitiCon, reazioniPreviste, valoriReazione, risonanzaDi,
           regioneOndate, iniziaOndate, bottino, aumentoOndata, minibossOndata, inFondo, rilancioOndata, parteNodi, siAdatta, valoriDi, rilancia, esciOndate, iniziaRun, scegliGuida, incassa, totaleGuadagni, inCorso, scriviSalvataggio, leggiSalvataggio, nodoDi, qualeTesto, valoriNodo, unici, uniciDi, uniciPresi,
           fila, pianiDi, pianiRun, pianoAttuale, difesa, intervallo, suUno, radunati, passante, nellaGilda, prezzoGilda, iniziaSfida, mete, stagioneDi, scambiaMete, entraMeta, conMete, mancaGilda, tutti, tocca, monetaDi, desidera, bloccoDesiderio, desiderioAutomatico, chiPaga, resaDesiderio: resa, conDebiti, pattiPoi, regioneAperta, regioniAperte, regioniProssime,
           nuovaRun, primoGiro, stradeAperte, scegliStrada, oroTrovato, categoriaDi, aiutati, siCombinano, combinati, riposa, potenziabili, intesaMassima, avanza: conScotta(avanza), conta, risolviParata: conScotta(risolviParata), caricaPropria, valoriEnergia, posizioneParata, esitoParata, parataAutomatica, valoriParata, parante, esegui: conScotta(esegui), lanciaUlti: conScotta(lanciaUlti), bloccoUlti, ultiDi, ultiScelta, ultiInsieme, ultiInDue, inDuePer, inDueAperta, costoPropria, energiaMassima, autoriDi, runInDue, ultiPer, ultiAperteDi, propriaDi, scegliPropria, ultiAperte, scegliUlti, ultiAutomatica, scegliBuff, sceltaAutomatica, prossimeAzioni, barraTurni, intenzione, blocco,
           gruppo,
           restituisceOra: n => !!rendeOra(n), regolaAttiva, premioPrevisto, parteColpo, coperte, vitaNascosta, giraCarta, cartaAutomatica, ritornoPrevisto, bersagliValidi, colpisceTutti, dannoPrevisto, spostamentiPrevisti, rimbalzo, riverberoPrevisto, rovente, puntiMassimi, conPubblico, annoia, round, furia, roundTotali,
           valoriSkill, valoriPassiva, valoriUlti, valoriBuff, fuocoDanno, valoriBraci, braciDopo, dannoBraci, dannoBruciando, unita, vivi };
}
const Regole = creaRegole(DATI);

/* Google Drive: un solo file nella cartella riservata al gioco (drive.appdata), invisibile tra i file del giocatore.
   Non sa nulla del gioco: accede, legge e scrive un testo. Gli errori hanno "tipo": 'bloccato', 'scaduto' o 'rete'. */
function creaDrive(idClient) {
  const API = 'https://www.googleapis.com/', AMBITO = 'https://www.googleapis.com/auth/drive.appdata', NOME = 'next-floor.txt';
  let gettone = null, scadenza = 0, idFile = null;
  const errore = tipo => Object.assign(new Error(tipo), { tipo });

  // Si carica subito: la finestra di accesso deve aprirsi appena si tocca il pulsante, o il browser la blocca
  let libreria;
  const prepara = () => (libreria ??= new Promise((ok, no) => {
    const x = document.createElement('script');
    Object.assign(x, { src: 'https://accounts.google.com/gsi/client', async: true, onload: ok, onerror() { libreria = undefined; no(errore('rete')); } });
    document.head.append(x);
  }));
  const attivo = () => !!gettone && Date.now() < scadenza;

  async function accedi() {
    if (attivo()) return;
    await prepara();
    await new Promise((ok, no) => {
      google.accounts.oauth2.initTokenClient({
        client_id: idClient, scope: AMBITO, prompt: '',      // il consenso si chiede solo la prima volta
        callback(risposta) {
          if (risposta.error || !google.accounts.oauth2.hasGrantedAllScopes(risposta, AMBITO)) return no(errore('bloccato'));
          gettone = risposta.access_token;
          scadenza = Date.now() + (risposta.expires_in - 60) * 1000;
          ok();
        },
        error_callback: () => no(errore('bloccato')),
      }).requestAccessToken();
    });
  }

  async function chiama(indirizzo, opzioni = {}) {
    if (!attivo()) throw errore('scaduto');
    let risposta;
    try {
      risposta = await fetch(API + indirizzo, { ...opzioni, headers: { Authorization: 'Bearer ' + gettone, ...opzioni.headers } });
    } catch { throw errore('rete'); }
    if (risposta.status === 401) { gettone = null; throw errore('scaduto'); }
    if (risposta.status === 404 && idFile) { idFile = null; throw errore('rete'); }      // cancellato: al prossimo tentativo si cerca di nuovo
    if (!risposta.ok) throw errore('rete');
    return risposta;
  }

  // L'impronta del file cambia solo se cambia il contenuto. null se il file non c'è
  async function impronta() {
    if (idFile) return (await (await chiama(`drive/v3/files/${idFile}?fields=md5Checksum`)).json()).md5Checksum ?? null;
    const { files } = await (await chiama('drive/v3/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id,md5Checksum)&q=' + encodeURIComponent(`name='${NOME}'`))).json();
    idFile = files[0]?.id ?? null;
    return files[0]?.md5Checksum ?? null;
  }
  async function leggi() {
    const md5 = await impronta();
    return idFile && { md5, testo: await (await chiama(`drive/v3/files/${idFile}?alt=media`)).text() };
  }
  async function scrivi(testo) {
    if (!idFile) idFile = (await (await chiama('drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: NOME, parents: ['appDataFolder'], mimeType: 'text/plain' }) })).json()).id;
    return (await (await chiama(`upload/drive/v3/files/${idFile}?uploadType=media&fields=md5Checksum`, { method: 'PATCH', headers: { 'Content-Type': 'text/plain' }, body: testo })).json()).md5Checksum;
  }
  return { prepara, attivo, accedi, impronta, leggi, scrivi };
}
