// Testi che servono solo alla versione grafica. Entrano in TESTI, come tutti gli altri: traduci(lingua, 'grafica.buffPresi')
// gente e compagni: tre gruppi di frasi, prima del guardiano, dopo il guardiano e dopo il Re. Ogni volta si dice la successiva.
// nome: uno per gruppo. Il vecchio al pozzo ne ha tre diversi, e nessuno sembra accorgersene
TESTI.en.grafica = {
  titolo: 'Next Floor',
  colpisciTutti: '{mossa}: tap any enemy to hit them all.',
  buffPresi: 'Your buffs', continua: 'Back to the fight',
  copiati: 'Your progress was copied from the other version of the game, which has not been touched.',
  cambiaNome: 'Rename',
  menu: 'Menu', schermoIntero: 'Full screen', personaggiTesto: 'Names, kits, and who you are.', nonOra: 'Not now',
  aiutoTocco: 'Walk with the pad, or tap where you want to go. A talks to people and uses things. The tower is up north. You can\'t miss it.',
  aiutoTasti: 'Walk with the arrow keys, or click where you want to go. Space talks to people and uses things, Esc opens the menu. The tower is up north. You can\'t miss it.',
  luoghi: { borgo: 'The village', negozio: 'Shop', casa: 'Home' },
  cartelli: {
    torre: 'THE TOWER. Please wipe your feet on the way out. Nobody has needed the mat so far.',
    borgo: 'WELCOME. Population: the number has been scratched out and rewritten many times.',
    rovina: 'FOR SALE. Whoever lived here left in a hurry. Nobody remembers who it was.',
    sbarrata: 'Boarded up from the outside. There is still a table inside, set for four.',
    pozzo: 'You look down the well. The well has seen better days, and says so with an echo.',
    botte: 'A barrel. It smells of pickles. It might be the fanciest thing in the village.',
    cassa: 'A crate. Empty, but well built.',
    strada: 'The road leads out of the village. {lui}: "We could just leave." {lei}: "And miss the stairs?"',
    pozioni: 'Colourful bottles. The label says "Not for drinking".',
    libri: 'Travel guides to places that aren\'t on any map any more.',
    armi: 'Display pieces. The good ones are behind the counter.',
    letto: 'The bed is still warm. Tempting, but there is a tower outside.',
    camino: 'The fire crackles. For a moment nobody thinks about the stairs.',
  },
  gente: {
    mercante: { nome: ['Merchant', 'Merchant', 'Merchant'], frasi: [
      ['Welcome! Everything here is almost new. Don\'t ask about the previous owners.', 'You again! Good. Customers who come back are my favourite kind. And the rarest.'],
      ['The Guardian? Down? I should raise my prices. Kidding. Have a look.', 'Word gets around. Yesterday I had two customers. Two!'],
      ['The King himself! I\'ll put up a sign: "They shopped here".', 'Business is great since you came. Funny how that works.']] },
    anziano: { nome: ['Bruno', 'Berto', 'Brando'], frasi: [
      ['I\'m Bruno. Always have been. That tower was here before the village, and it will be here after.', 'People go up for a wish. The tower keeps its promises. It just doesn\'t say who pays.'],
      ['Bruno? Never heard of him. I\'m Berto, I\'ve sat by this well for forty years.', 'There used to be more of us, I think. Or was it fewer? The soup was better, that I remember.'],
      ['The name\'s Brando, as everyone knows. Fine evening, isn\'t it?', 'Since you two started climbing, the lamps burn brighter. Somebody must be paying for the oil.']] },
    custode: { nome: ['Tree keeper', 'Tree keeper', 'Tree keeper'], frasi: [
      ['The tree drinks essence and gives back ideas. Touch the trunk when you have some to spare.', 'Changed your mind? The tree gives everything back. It is more polite than most people.'],
      ['Every time something falls in the tower, a new light opens up here. I try not to think about it.', 'Touch the trunk. It doesn\'t bite. It did once, but that was a different tree.'],
      ['It bloomed the night the King fell. All of it, at once. Beautiful. I didn\'t sleep.', 'A tree with roots that deep has to be drinking from somewhere.']] },
    bambina: { nome: ['Little girl', 'Little girl', 'Little girl'], frasi: [
      ['When I grow up I\'ll go to the tower too! Mum says "we\'ll see". That means no.', 'My brother went up to get me a star. He\'ll be back for dinner.'],
      ['Did you fight a skeleton? Was it scary? Did it have a name?', 'Brother? I don\'t have a brother. I\'ve always set two plates because it looks nicer.'],
      ['You\'re famous! I drew you two. {lui} came out a bit crooked.', 'I found a wooden sword under my bed. I wonder whose it is.']] },
    contadino: { nome: ['Farmer', 'Farmer', 'Farmer'], frasi: [
      ['Turnips. Turnips everywhere. If you come back with gold, buy something that isn\'t a turnip.', 'If you go down in there you wake up at home, in your bed. Nobody knows who carries you. I don\'t ask.'],
      ['The turnips are growing faster. That\'s good, right? Tell me it\'s good.', 'Four floors past the Guardian there\'s a place to rest. A fella told me. Can\'t recall his face.'],
      ['Best harvest ever, and I didn\'t even sow the last row.', 'A tourist asked me for the way to the tower. A tourist! Here!']] },
  },
  compagni: {
    lui: { frasi: [['Ready when you are. Actually, I was ready before. I\'m very ready.', 'If we find treasure, I\'m buying a door that closes properly.'], ['That Guardian hit like a wall. I should know, I hit a few walls on the way down.', 'You shoot, I stand in front. Best plan we ever had. Only plan we ever had.'], ['We beat a king. Do we have to pay taxes now?', 'It feels like the village got bigger. Did the village get bigger?']] },
    lei: { frasi: [['I counted my arrows. Then I counted your potions. I\'m more worried now.', 'Ten floors. How hard can ten floors be? Don\'t answer.'], ['The old man by the well... didn\'t he have another name?', 'Next time, duck. It\'s a simple word. I\'ll even shout it.'], ['Kings, guardians, skeletons. I miss when our biggest problem was the roof.', 'Everyone\'s so happy here lately. It makes me want to check the doors.']] },
    chierica: { frasi: [['I packed clean bandages. I packed a lot of clean bandages.'], ['I packed clean bandages. I packed a lot of clean bandages.'], ['I waited by that gate a long time. I don\'t remember who for.', 'Please try bleeding less. It\'s not a criticism. It\'s a medical opinion.']] },
  },
};
TESTI.it.grafica = {
  titolo: 'Next Floor',
  colpisciTutti: '{mossa}: tocca un nemico per colpirli tutti.',
  buffPresi: 'I tuoi buff', continua: 'Torna allo scontro',
  copiati: 'I tuoi progressi sono stati copiati dall\'altra versione del gioco, che non è stata toccata.',
  cambiaNome: 'Cambia nome',
  menu: 'Menu', schermoIntero: 'Schermo intero', personaggiTesto: 'Nomi, kit e chi sei tu.', nonOra: 'Non ora',
  aiutoTocco: 'Cammina con la croce, oppure tocca il punto in cui vuoi andare. A serve a parlare e a usare le cose. La torre è a nord. Difficile non vederla.',
  aiutoTasti: 'Cammina con le frecce, oppure clicca il punto in cui vuoi andare. Spazio serve a parlare e a usare le cose, Esc apre il menu. La torre è a nord. Difficile non vederla.',
  luoghi: { borgo: 'Il villaggio', negozio: 'Negozio', casa: 'Casa' },
  cartelli: {
    torre: 'LA TORRE. Si prega di pulirsi i piedi all\'uscita. Finora lo zerbino non è servito a nessuno.',
    borgo: 'BENVENUTI. Abitanti: il numero è stato cancellato e riscritto molte volte.',
    rovina: 'IN VENDITA. Chi ci abitava se n\'è andato di fretta. Nessuno ricorda chi fosse.',
    sbarrata: 'Sbarrata dall\'esterno. Dentro c\'è ancora un tavolo, apparecchiato per quattro.',
    pozzo: 'Guardi nel pozzo. Il pozzo ha visto giorni migliori, e lo dice con l\'eco.',
    botte: 'Una botte. Sa di sottaceti. Forse è la cosa più elegante del villaggio.',
    cassa: 'Una cassa. Vuota, ma fatta bene.',
    strada: 'La strada porta fuori dal villaggio. {lui}: "Potremmo andarcene e basta." {lei}: "E perderci le scale?"',
    pozioni: 'Bottigliette colorate. L\'etichetta dice "Non bere".',
    libri: 'Guide di viaggio per posti che non sono più su nessuna mappa.',
    armi: 'Pezzi da esposizione. Quelli buoni sono dietro al bancone.',
    letto: 'Il letto è ancora caldo. Invitante, ma fuori c\'è una torre.',
    camino: 'Il fuoco scoppietta. Per un attimo nessuno pensa alle scale.',
  },
  gente: {
    mercante: { nome: ['Mercante', 'Mercante', 'Mercante'], frasi: [
      ['Benvenuti! Qui è tutto quasi nuovo. Non chiedete dei proprietari precedenti.', 'Ancora voi! Bene. I clienti che tornano sono i miei preferiti. E i più rari.'],
      ['Il guardiano? A terra? Dovrei alzare i prezzi. Scherzo. Date un\'occhiata.', 'Le voci girano. Ieri ho avuto due clienti. Due!'],
      ['Il Re in persona! Metto un cartello: "Loro comprano qui".', 'Da quando ci siete voi gli affari vanno benissimo. Strano, vero?']] },
    anziano: { nome: ['Bruno', 'Berto', 'Brando'], frasi: [
      ['Io sono Bruno, da sempre. Quella torre era qui prima del villaggio, e ci sarà anche dopo.', 'La gente sale per un desiderio. La torre mantiene le promesse. Solo che non dice chi paga.'],
      ['Bruno? Mai sentito. Io sono Berto, sto accanto a questo pozzo da quarant\'anni.', 'Una volta eravamo di più, credo. O di meno? La zuppa era più buona, questo me lo ricordo.'],
      ['Mi chiamo Brando, lo sanno tutti. Bella serata, vero?', 'Da quando salite voi due, i lampioni fanno più luce. L\'olio lo starà pagando qualcuno.']] },
    custode: { nome: ['Custode dell\'albero', 'Custode dell\'albero', 'Custode dell\'albero'], frasi: [
      ['L\'albero beve essenza e restituisce idee. Tocca il tronco quando ne hai da parte.', 'Cambiato idea? L\'albero restituisce tutto. È più educato di tanta gente.'],
      ['Ogni volta che nella torre cade qualcosa, qui si apre una luce nuova. Cerco di non pensarci.', 'Tocca il tronco. Non morde. Una volta sì, ma era un altro albero.'],
      ['È fiorito la notte in cui è caduto il Re. Tutto insieme. Bellissimo. Non ho chiuso occhio.', 'Un albero con le radici così profonde da qualche parte dovrà pur bere.']] },
    bambina: { nome: ['Bambina', 'Bambina', 'Bambina'], frasi: [
      ['Da grande vado anch\'io nella torre! Mamma dice "vedremo". Vuol dire no.', 'Mio fratello è salito a prendermi una stella. Torna per cena.'],
      ['Avete combattuto uno scheletro? Faceva paura? Aveva un nome?', 'Fratello? Io non ho un fratello. Apparecchio sempre per due perché è più bello.'],
      ['Siete famosi! Vi ho fatto un disegno. {lui} è venuto un po\' storto.', 'Ho trovato una spada di legno sotto il letto. Chissà di chi è.']] },
    contadino: { nome: ['Contadino', 'Contadino', 'Contadino'], frasi: [
      ['Rape. Rape ovunque. Se tornate con dell\'oro, comprate qualcosa che non sia una rapa.', 'Chi cade là dentro si risveglia a casa, nel suo letto. Nessuno sa chi vi porti giù. Io non chiedo.'],
      ['Le rape crescono più in fretta. È un bene, no? Ditemi che è un bene.', 'Quattro piani dopo il guardiano c\'è un posto per riposare. Me l\'ha detto un tizio. Non ricordo che faccia avesse.'],
      ['Il raccolto migliore di sempre, e l\'ultima fila non l\'ho nemmeno seminata.', 'Un turista mi ha chiesto la strada per la torre. Un turista! Qui!']] },
  },
  compagni: {
    lui: { frasi: [['Quando vuoi, io ci sono. Anzi, c\'ero già da prima.', 'Se troviamo un tesoro, compro una porta che si chiude davvero.'], ['Quel guardiano picchiava come un muro. E io di muri, cadendo, ne ho presi.', 'Tu tiri, io sto davanti. Il miglior piano che abbiamo mai avuto. Anche l\'unico.'], ['Abbiamo battuto un re. Adesso ci toccano le tasse?', 'Mi sembra che il villaggio sia più grande. È più grande?']] },
    lei: { frasi: [['Ho contato le mie frecce. Poi ho contato le tue pozioni. Adesso sono più preoccupata.', 'Dieci piani. Quanto saranno difficili dieci piani? Non rispondere.'], ['Il vecchio al pozzo... non aveva un altro nome?', 'La prossima volta abbassati. È una parola semplice. Te la urlo pure.'], ['Re, guardiani, scheletri. Mi manca quando il problema più grande era il tetto.', 'Qui sono tutti così contenti, ultimamente. Mi viene voglia di controllare le porte.']] },
    chierica: { frasi: [['Ho portato le bende pulite. Ho portato molte bende pulite.'], ['Ho portato le bende pulite. Ho portato molte bende pulite.'], ['Ho aspettato tanto a quel cancello. Non ricordo più chi.', 'Provate a sanguinare di meno. Non è una critica. È un parere medico.']] },
  },
};
