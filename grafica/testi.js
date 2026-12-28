// Testi che servono solo alla versione grafica. Entrano in TESTI, come tutti gli altri: traduci(lingua, 'grafica.buffPresi')
// gente e compagni: tre gruppi di frasi, prima del guardiano, dopo il guardiano e dopo il Re. Ogni volta si dice la successiva.
// La storia è quella del documento di design: siamo nelle regioni 1-2, il borgo è povero e la torre comincia a dare e a prendere.
// Gli indizi non li commenta nessuno: il vecchio cambia nome, i figli della mamma passano da due a uno. Le persone dimenticate
// si scoprono molto più avanti. John e Jane si nascondono il vero desiderio, che non è ancora deciso: qui sviano soltanto.
TESTI.en.grafica = {
  titolo: 'Next Floor',
  colpisciTutti: '{mossa}: tap any enemy to hit them all.',
  buffPresi: 'Your buffs', continua: 'Back to the fight',
  copiati: 'Your progress was copied from the other version of the game, which has not been touched.',
  cambiaNome: 'Rename',
  menu: 'Menu', schermoIntero: 'Full screen', personaggiTesto: 'Names, kits, and who you are.', nonOra: 'Not now',
  aiutoTocco: 'Walk with the pad, or tap where you want to go. A talks to people and uses things. The tower is up north. You can\'t miss it.',
  aiutoTasti: 'Walk with the arrow keys, or click where you want to go. Space talks to people and uses things, Esc opens the menu. The tower is up north. You can\'t miss it.',
  luoghi: { borgo: 'The village', negozio: 'Shop', casa: 'Home', casetta: 'Little house' },
  cartelli: {
    torre: 'THE TOWER. One wish at the top. Please wipe your feet on the way out.',
    borgo: 'WELCOME. Population: the number has been scratched out and rewritten a few times.',
    rovina: 'FOR SALE. Reason: the owner went up to make a wish. Price: make an offer.',
    sbarrata: 'Boarded up. Inside, everything is tidy, as if someone were due back any minute.',
    pozzo: 'You look down the well. The bucket has a hole. The village only has the one bucket.',
    botte: 'A barrel. It smells of pickles. It might be the fanciest thing in the village.',
    cassa: 'A crate. Empty, but well built.',
    strada: 'The road leads out of the village. {lui}: "We could just leave." {lei}: "And miss the stairs?"',
    pozioni: 'Colourful bottles. The label says "Not for drinking".',
    libri: 'Travel guides. Not one of them mentions this village.',
    armi: 'Display pieces. The good ones are behind the counter.',
    letto: 'The bed is still warm. Tempting, but there is a tower outside.',
    camino: 'The fire crackles. For a moment nobody thinks about the stairs.',
    piatti: ['The table is set for three. Turnip soup.', 'The table is set for two. Turnip soup.', 'The table is set for two. Turnip soup, with meat in it.'],
    lettoRosa: 'A small bed, unmade. There are drawings of the tower under the pillow.',
    lettoVuoto: ['The brother\'s bed. There is a wooden sword on the blanket.', 'A spare bed, made up perfectly.', 'A spare bed, covered in boxes. The extra room is handy.'],
    armadio: 'Children\'s clothes, mended many times.',
    giochi: 'A crate of toys. On top, a wooden shield.',
  },
  gente: {
    mercante: { nome: ['Merchant', 'Merchant', 'Merchant'], frasi: [
      ['Welcome! Everything here is almost new. Don\'t ask about the previous owners.', 'You came back down! Customers who come back are my favourite kind. And the rarest.'],
      ['The Guardian? Down? I should raise my prices. Kidding. Have a look.', 'Word gets around. Yesterday I had two customers. Two!'],
      ['The King himself! I\'ll put up a sign: "They shop here".', 'I sold a hat today. To someone who already had one. This place is going up in the world.']] },
    anziano: { nome: ['Bruno', 'Berto', 'Berto'], frasi: [
      ['The tower was here before the village. The village came for the shade.', 'People go up for a wish. My knees wished me to stay by the well.'],
      ['Forty years I\'ve sat by this well. The water is better lately. Funny.', 'You beat the Guardian? In my day we just said good morning to it, from a distance.'],
      ['A king, in there. All that room, and he lived in the basement.', 'Good evenings, good water, good soup. I can\'t think of a single thing to complain about. I\'ve tried.']] },
    custode: { nome: ['Tree keeper', 'Tree keeper', 'Tree keeper'], frasi: [
      ['The tree drinks essence and gives back ideas. Touch the trunk when you have some to spare.', 'Changed your mind? The tree gives everything back. The tower isn\'t that polite.'],
      ['When something big falls in the tower, a new light opens up here. I don\'t ask why.', 'Touch the trunk. It doesn\'t bite. It did once, but that was a different tree.'],
      ['It bloomed the night the King fell. All of it, at once. Beautiful. I didn\'t sleep.', 'Its roots go under the tower. Everything here does, if you dig enough.']] },
    bambina: { nome: ['Little girl', 'Little girl', 'Little girl'], frasi: [
      ['My brother says he\'ll go up too, one day. I asked him for a star.', 'When I grow up I\'ll go to the tower! Mum says "we\'ll see". That means no.'],
      ['Did you fight a skeleton? Was it scary? Did it have a name?', 'I get to pick the bigger bed now. I picked the small one. It\'s mine.'],
      ['You\'re famous! I drew you two. {lui} came out a bit crooked.', 'I found a wooden sword. Finders keepers!']] },
    madre: { nome: ['Mother', 'Mother', 'Mother'], frasi: [
      ['Two children and three turnips. I do the sums every evening, and they never come out.', 'If you find anything useful up there, like a roof, bring it down.'],
      ['One child and three turnips. We\'re almost rich!', 'The roof stopped leaking by itself. I\'m not going to argue with a roof.'],
      ['One child, six turnips, and a bit of meat. What a year!', 'Sit down, eat something. I always make too much, I don\'t know why.']] },
    contadino: { nome: ['Farmer', 'Farmer', 'Farmer'], frasi: [
      ['Turnips. Only turnips. Nothing else wants to grow in the shade of that thing.', 'If you go down in there you wake up at home, in your bed. The tower gives you two back. Lucky you.'],
      ['The turnips are growing faster. That\'s good, right? Tell me it\'s good.', 'Nine floors up there\'s a place to rest. So they say. I sat down just thinking about it.'],
      ['Best harvest ever, and I didn\'t even sow the last row.', 'A carrot. I got a carrot! I\'m not selling it. I\'m framing it.']] },
  },
  compagni: {
    lui: { frasi: [
      ['Ready when you are. Actually, I was ready before. I\'m very ready.', 'My wish? A door that closes properly. Why, what did you think?'],
      ['That Guardian hit like a wall. I should know, I hit a few walls on the way down.', 'You shoot, I stand in front. No, we are not swapping. Don\'t ask.'],
      ['We beat a king. Do we have to pay taxes now?', 'If only one of us makes it to the top... no, nothing. I was thinking about lunch.']] },
    lei: { frasi: [
      ['I counted my arrows. Then I counted your potions. I\'m more worried now.', 'My wish? New boots. Stop looking at me like that. They\'re very important boots.'],
      ['Next time, duck. It\'s a simple word. I\'ll even shout it.', 'You talk in your sleep, you know. No, I won\'t tell you what you said.'],
      ['Kings, guardians, skeletons. I miss when our biggest problem was the roof.', 'Promise me you won\'t do anything stupid at the top. Not you too. I mean, not you.']] },
    chierica: { frasi: [
      ['I packed clean bandages. I packed a lot of clean bandages.'],
      ['I packed clean bandages. I packed a lot of clean bandages.'],
      ['I patched up everyone who went in. You are the first two I got to patch up on the way out.', 'Please try bleeding less. It\'s not a criticism. It\'s a medical opinion.']] },
  },
  scene: {
    inizio: ['There it is. It looked taller when we were kids.', 'We were shorter when we were kids.', 'One wish, at the top. What will you ask for?', 'A roof that doesn\'t leak. You?', 'Same. Two roofs.', 'You\'re a terrible liar, {lui}.', 'So are you. Shall we?'],
    guardiano: ['The Guardian is down and you\'re smiling. What are you hiding?', 'A broken rib. Maybe two.', '{lui}.', 'I\'m fine. Let\'s just get to the top, all right? It matters.', 'I was about to say that.', 'Really? Why?', 'Boots.'],
    re: ['We beat a king, and there\'s no wish. There\'s another door.', 'It\'s a tower. Did you think it stopped at the basement?', 'When we get up there, you go first. With the wish.', 'No, you go first.', 'We\'ll talk about it up there.', 'We will. Now eat, you look like a skeleton. And we know skeletons.'],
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
  luoghi: { borgo: 'Il villaggio', negozio: 'Negozio', casa: 'Casa', casetta: 'Casetta' },
  cartelli: {
    torre: 'LA TORRE. In cima, un desiderio. Si prega di pulirsi i piedi all\'uscita.',
    borgo: 'BENVENUTI. Abitanti: il numero è stato cancellato e riscritto qualche volta.',
    rovina: 'IN VENDITA. Motivo: il proprietario è salito a chiedere un desiderio. Prezzo: fate voi.',
    sbarrata: 'Sbarrata. Dentro è tutto in ordine, come se qualcuno dovesse tornare da un momento all\'altro.',
    pozzo: 'Guardi nel pozzo. Il secchio è bucato. Il villaggio ha solo quel secchio.',
    botte: 'Una botte. Sa di sottaceti. Forse è la cosa più elegante del villaggio.',
    cassa: 'Una cassa. Vuota, ma fatta bene.',
    strada: 'La strada porta fuori dal villaggio. {lui}: "Potremmo andarcene e basta." {lei}: "E perderci le scale?"',
    pozioni: 'Bottigliette colorate. L\'etichetta dice "Non bere".',
    libri: 'Guide di viaggio. Nessuna parla di questo villaggio.',
    armi: 'Pezzi da esposizione. Quelli buoni sono dietro al bancone.',
    letto: 'Il letto è ancora caldo. Invitante, ma fuori c\'è una torre.',
    camino: 'Il fuoco scoppietta. Per un attimo nessuno pensa alle scale.',
    piatti: ['La tavola è apparecchiata per tre. Zuppa di rape.', 'La tavola è apparecchiata per due. Zuppa di rape.', 'La tavola è apparecchiata per due. Zuppa di rape, con la carne dentro.'],
    lettoRosa: 'Un lettino sfatto. Sotto al cuscino ci sono disegni della torre.',
    lettoVuoto: ['Il letto del fratello. Sulla coperta c\'è una spada di legno.', 'Un letto in più, rifatto alla perfezione.', 'Un letto in più, pieno di scatole. Lo spazio fa sempre comodo.'],
    armadio: 'Vestiti da bambini, rammendati molte volte.',
    giochi: 'Una cassa di giocattoli. In cima c\'è uno scudo di legno.',
  },
  gente: {
    mercante: { nome: ['Mercante', 'Mercante', 'Mercante'], frasi: [
      ['Benvenuti! Qui è tutto quasi nuovo. Non chiedete dei proprietari precedenti.', 'Siete tornati giù! I clienti che tornano sono i miei preferiti. E i più rari.'],
      ['Il guardiano? A terra? Dovrei alzare i prezzi. Scherzo. Date un\'occhiata.', 'Le voci girano. Ieri ho avuto due clienti. Due!'],
      ['Il Re in persona! Metto un cartello: "Loro comprano qui".', 'Oggi ho venduto un cappello. A uno che ne aveva già uno. Qui si comincia a star bene.']] },
    anziano: { nome: ['Bruno', 'Berto', 'Berto'], frasi: [
      ['La torre era qui prima del villaggio. Il villaggio è venuto per l\'ombra.', 'La gente sale per un desiderio. Le mie ginocchia desiderano restare accanto al pozzo.'],
      ['Sono quarant\'anni che sto accanto a questo pozzo. L\'acqua ultimamente è più buona. Buffo.', 'Avete battuto il guardiano? Ai miei tempi gli si diceva buongiorno, da lontano.'],
      ['Un re, là dentro. Con tutto quello spazio, viveva in cantina.', 'Belle serate, acqua buona, zuppa buona. Non trovo niente di cui lamentarmi. E ci ho provato.']] },
    custode: { nome: ['Custode dell\'albero', 'Custode dell\'albero', 'Custode dell\'albero'], frasi: [
      ['L\'albero beve essenza e restituisce idee. Tocca il tronco quando ne hai da parte.', 'Cambiato idea? L\'albero restituisce tutto. La torre non è così educata.'],
      ['Quando nella torre cade qualcosa di grosso, qui si apre una luce nuova. Io non chiedo perché.', 'Tocca il tronco. Non morde. Una volta sì, ma era un altro albero.'],
      ['È fiorito la notte in cui è caduto il Re. Tutto insieme. Bellissimo. Non ho chiuso occhio.', 'Le radici arrivano sotto alla torre. Qui ci arriva tutto, a scavare abbastanza.']] },
    bambina: { nome: ['Bambina', 'Bambina', 'Bambina'], frasi: [
      ['Mio fratello dice che un giorno sale anche lui. Gli ho chiesto una stella.', 'Da grande vado nella torre! Mamma dice "vedremo". Vuol dire no.'],
      ['Avete combattuto uno scheletro? Faceva paura? Aveva un nome?', 'Adesso posso scegliere il letto più grande. Ho scelto quello piccolo. È il mio.'],
      ['Siete famosi! Vi ho fatto un disegno. {lui} è venuto un po\' storto.', 'Ho trovato una spada di legno. Chi trova tiene!']] },
    madre: { nome: ['Mamma', 'Mamma', 'Mamma'], frasi: [
      ['Due figli e tre rape. Faccio i conti ogni sera, e non tornano mai.', 'Se lassù trovate qualcosa di utile, tipo un tetto, portatelo giù.'],
      ['Una figlia e tre rape. Siamo quasi ricche!', 'Il tetto ha smesso di perdere da solo. Non mi metto a discutere con un tetto.'],
      ['Una figlia, sei rape e un po\' di carne. Che annata!', 'Sedetevi, mangiate qualcosa. Ne faccio sempre troppa, chissà perché.']] },
    contadino: { nome: ['Contadino', 'Contadino', 'Contadino'], frasi: [
      ['Rape. Solo rape. All\'ombra di quella cosa non vuole crescere altro.', 'Chi cade là dentro di solito non torna. Voi vi risvegliate a casa, nel vostro letto. Che fortuna.'],
      ['Le rape crescono più in fretta. È un bene, no? Ditemi che è un bene.', 'Al nono piano c\'è un posto per riposare. Così dicono. Mi sono seduto solo a pensarci.'],
      ['Il raccolto migliore di sempre, e l\'ultima fila non l\'ho nemmeno seminata.', 'Una carota. Mi è venuta una carota! Non la vendo. La incornicio.']] },
  },
  compagni: {
    lui: { frasi: [
      ['Quando vuoi, io ci sono. Anzi, c\'ero già da prima.', 'Il mio desiderio? Una porta che si chiuda bene. Perché, cosa pensavi?'],
      ['Quel guardiano picchiava come un muro. E io di muri, cadendo, ne ho presi.', 'Tu tiri, io sto davanti. No, non facciamo cambio. Non chiederlo.'],
      ['Abbiamo battuto un re. Adesso ci toccano le tasse?', 'Se in cima ci arrivasse solo uno di noi... no, niente. Pensavo al pranzo.']] },
    lei: { frasi: [
      ['Ho contato le mie frecce. Poi ho contato le tue pozioni. Adesso sono più preoccupata.', 'Il mio desiderio? Stivali nuovi. Non guardarmi così. Sono stivali molto importanti.'],
      ['La prossima volta abbassati. È una parola semplice. Te la urlo pure.', 'Parli nel sonno, lo sai? No, non ti dico cosa hai detto.'],
      ['Re, guardiani, scheletri. Mi manca quando il problema più grande era il tetto.', 'Promettimi che in cima non fai sciocchezze. Non anche tu. Cioè, non tu.']] },
    chierica: { frasi: [
      ['Ho portato le bende pulite. Ho portato molte bende pulite.'],
      ['Ho portato le bende pulite. Ho portato molte bende pulite.'],
      ['Ho bendato tutti quelli che entravano. Voi siete i primi due che bendo all\'uscita.', 'Provate a sanguinare di meno. Non è una critica. È un parere medico.']] },
  },
  scene: {
    inizio: ['Eccola. Da bambini ci sembrava più alta.', 'Da bambini eravamo più bassi noi.', 'Un desiderio, in cima. Tu cosa chiedi?', 'Un tetto che non perde. Tu?', 'Uguale. Due tetti.', 'Sei un pessimo bugiardo, {lui}.', 'Anche tu. Andiamo?'],
    guardiano: ['Il guardiano è caduto e tu sorridi. Cosa nascondi?', 'Una costola rotta. Forse due.', '{lui}.', 'Sto bene. Arriviamo in cima e basta, va bene? È importante.', 'Stavo per dirlo io.', 'Davvero? Perché?', 'Stivali.'],
    re: ['Abbiamo battuto un re e il desiderio non c\'è. C\'è un\'altra porta.', 'È una torre. Pensavi che finisse in cantina?', 'Quando arriviamo lassù, vai prima tu. Con il desiderio.', 'No, prima tu.', 'Ne parliamo in cima.', 'Ne parliamo in cima. Adesso mangia, sembri uno scheletro. E noi gli scheletri li conosciamo.'],
  },
};
