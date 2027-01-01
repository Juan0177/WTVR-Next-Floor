# Next Floor in Phaser

Tutto il gioco del prototipo in pixel art: un borgo visto dall'alto in cui si cammina, con negozio, casa, skill tree e abitanti, scelta del protagonista, dieci zone da 10 piani (Cripta, Fucina, Arena, Castello di vetro, Osservatorio, Teatro, Tribunale, Giardino d'inverno, Pozzo e Casa) e la cima, da 5, con i finali, con buff, riposo, guardiano e boss, la Sacerdotessa, il Guardiano di pietra, la Gladiatrice, il Fuochista e l'Assassino. Si apre `index.html` con un doppio clic, senza server.

Numeri, testi e regole arrivano da `prototipo/index.html`, senza differenze.

Riempie lo schermo, in orizzontale e in verticale: il formato si sceglie dalla forma della finestra e cambia girando il telefono, anche a scontro in corso. L'ingrandimento è il numero intero più grande con cui ci stanno le misure minime (640x360 o 360x640); lo spazio che avanza lo prende la schermata, che mostra più stanza e più borgo. Le due disposizioni sono in `formati`, dentro `aspetto.js`: ricevono lo spazio vero e dicono dove sta ogni cosa. Per questo gli sfondi sono più grandi della stanza di base (408 pixel in più in alto, 400 per lato).

Nelle Impostazioni e nel Menu si può fissare una scala più piccola (`scala.js`): Auto è la più grande che ci sta, le altre vanno solo per numeri interi e solo finché lo schermo resta pieno. Dove ne va bene una sola non c'è scelta. Nel borgo cambiano solo comandi e scritte, perché il mondo si ingrandisce di conseguenza; negli scontri rimpiccioliscono anche i personaggi e si vede più stanza. La scelta resta nel browser, fuori dal salvataggio. Le misure le controlla `prove/scala.js`.

## L'avvio

Finché non c'è il titolo si vede una barra. È scritta in `index.html` (stile, `#carica` e lo script `Caricamento`), prima di ogni altro script, così compare subito; i colori sono quelli di `colori` in `aspetto.js`, copiati perché a quel punto non è ancora arrivato.

- Avanza davvero: ogni script conta quanto pesa compresso, appena arriva. I disegni (`generati/immagini.js`), che pesano più di tutto il resto, contano un pezzo alla volta: dal sito li scarica `Caricamento.disegni`, e `avvio.js` li aspetta con `Caricamento.arrivati()`. Per questo `IMMAGINI`, `CARATTERE` e `PASSI` esistono solo da lì in poi, non mentre si caricano gli altri script. Con un doppio clic, o con tutto in un file solo, quello script si carica come gli altri.
- I disegni che si vedono solo negli scontri (`generati/immagini-torre.js`) dal sito si scaricano quando il titolo c'è già, mentre si gioca. Quali sono lo calcola `genera.js` da `aspetto.js`: gli sfondi, i quadri dei finali e i fogli di chi non si gioca, se non sono nominati anche altrove. Un nemico o uno sfondo nuovo non vuole altro. Con un doppio clic, o con tutto in un file solo, si caricano subito anche questi.
- Se ne occupa `disegni.js`, che li apre pochi per fotogramma. Chi entra nella stanza degli scontri aspetta `Disegni.attesi()`; `Disegni.quanto` va da 0 a 1, e dopo un guasto (`Disegni.guasto`: non arrivano, o sono fermi da un minuto) `Disegni.riprova()` ricomincia. Finché mancano, le pagine con i nemici (bestiario, tombe, strega) mostrano uno spazio vuoto e poi si ridisegnano da sole. Titolo e borgo non li usano mai.
- I pesi sono in `PESI`, `ALTRO`, `SCRIPT` e `lungo`, in KB, e in `LUNGO` dentro `disegni.js`. Bastano vicini al vero: se si allontanano lo dice `prove/avvio.js`.
- Se un file non arriva, o uno script si ferma, la barra diventa rossa e compare il segno per ricaricare: basta un tocco o un tasto. Lo stesso segno compare dopo un minuto senza che arrivi niente, ma se la rete riparte la barra continua.
- Niente parole, perché i testi non sono ancora arrivati.
- Sopra alla barra cammina la squadra, con il primo sulla punta. I suoi disegni non sono ancora arrivati: `Fila.segna` (`viaggio.js`) la lascia già disegnata nel browser (`wtvr-next-floor-grafica-passi`) ogni volta che cambiano squadra o gear, e la volta dopo la barra usa quella. La prima volta ci sono John e Jane, scritti in `FILA` dentro `index.html`: se cambiano i loro passi `prove/viaggio.js` controlla solo la misura, il disegno va riscritto con `Fila.disegna([['lui', 'lei']], gioco.textures)`.

`node --test prove/avvio.js` controlla la barra in una pagina vera (vuole Playwright, altrimenti quelle prove si saltano), che si scarichino meno di 2200 KB compressi prima del titolo e di 3200 in tutto, che i disegni in `generati/` siano identici ai PNG di partenza e che il gioco vada avanti anche quando quelli degli scontri tardano o non arrivano.

## L'app da installare

Dal sito il gioco si installa come app: `app.webmanifest` ha nome, icone, colori e pagina di avvio, `installa.js` il pulsante "Installa", che sta nel titolo accanto alla musica e nelle Impostazioni (o nel Menu del villaggio) accanto a Schermo intero.

- Chrome ed Edge dicono da soli quando si può, di solito dopo un tocco e mezzo minuto sulla pagina: il pulsante compare allora, e sparisce a gioco installato. Firefox non lo dice mai, quindi non c'è.
- Su iPhone e iPad si fa a mano, da Condividi: il pulsante apre le istruzioni. Lì l'app ha un salvataggio suo, separato da quello del browser: per portarsi dietro la partita serve il file. Con Chrome ed Edge il salvataggio è lo stesso.
- In Safari su Mac il pulsante non c'è: si può fare dal menu del browser, con Aggiungi al Dock.
- Sul telefono si apre a schermo intero, sul computer in una finestra sua.
- Non c'è nessun service worker: serve la rete, e si gioca sempre la versione che sta sul sito.
- Nel manifest manca `id` apposta: conterebbe dall'inizio di `juan0177.github.io`, non da questo sito. Senza, vale l'indirizzo di avvio: se cambia `start_url`, chi ha già installato il gioco si ritrova un'app diversa.
- Le icone in `icone/` le scrive `node grafica/strumenti/disegna-icone.js`. Quella da 512 serve anche ai telefoni che la ritagliano: ciò che conta sta entro 25 pixel dal centro, su 64.

`node --test prove/installa.js` controlla manifest, icone e pulsante, anche in una pagina vera.

## I viaggi

Quando si parte per una zona della torre, i Sotterranei, la Vena, una lezione, una tomba, la prova della strega, la Stampede o uno scontro alla gilda, e quando se ne torna, si vede la squadra che cammina sopra alla barra (`viaggio.js`). Se le squadre sono due camminano tutte e due. In fondo c'è dove si va: la torre con il piano di quella zona, il cancello del cimitero, la casa della strega, la gilda o il paese.

- La barra aspetta davvero i disegni degli scontri (`Disegni`): se non sono arrivati si ferma, e la squadra con lei. Se lo scaricamento si rompe lo dice sotto alla barra, e un tocco riprova. Quando ci sono già dura un secondo e mezzo; un tocco, Invio, Spazio, Esc o il tasto di conferma la fanno correre.
- `Partita.parti(dopo)` fa partire il viaggio e chiama `dopo` all'arrivo, con lo schermo coperto; senza `dopo` comincia il piano. Un posto nuovo da cui si entra in uno scontro chiama `parti()` invece di `piano()`. Dove si va lo dice `meta`, chi cammina `Fila.squadre`.
- Tra un piano e l'altro, tra una lezione e l'altra e per le porte del borgo non c'è nessun viaggio. Nemmeno dopo una sconfitta, perché ci si risveglia a casa, e quando in cima c'è ancora una scena da vedere.
- Una scena che ha bisogno degli sfondi e può partire senza un viaggio va aggiunta all'elenco in fondo a `viaggio.js`: se i disegni non ci sono ancora, li aspetta camminando.
- Tempi, misure e disegni di ogni meta sono in `viaggio` dentro `aspetto.js`. Prove: `node --test prove/viaggio.js`.

## La schermata del titolo

È la prima cosa che si vede. I pulsanti si scelgono con un tocco, con il mouse o con le frecce e Invio.

- Continua: c'è solo se si è già giocato. Riporta allo scontro lasciato a metà, altrimenti al villaggio.
- Nuova partita: riparte da zero, tranne la lingua. Se ci sono progressi chiede conferma e propone di salvarli su file. Scollega Google Drive, così il salvataggio che sta lì non viene coperto.
- Impostazioni: lingua, schermo intero, volumi, scala dell'interfaccia, file di salvataggio, Google Drive.

Dal Menu del villaggio si torna al titolo.

Il disegno segue i progressi, con lo stesso passo della tabella "Storia e tono" del documento di design: borgo povero per due regioni, poi paese vivo. Che cosa cambia, e quando, è in `titolo` dentro `aspetto.js`:

| Battuto | Torre | Borgo e party |
| --- | --- | --- |
| Nessuno | Finestre accese una per piano, a salire | Notte fredda, una sola casa con la luce accesa |
| Guardiano | Il primo piano resta illuminato | Tutte le case accese, fumo dai camini |
| Re | Stendardo della Cripta | L'albero fiorisce; c'è la Sacerdotessa, dopo che si è unita |
| Capomastro | Terzo piano illuminato | |
| Colosso | Stendardo della Fucina | Il villaggio cresce, come quello in cui si cammina: cielo di notte che si fa rosso, locanda, turisti, festoni di luci. C'è il Guardiano di pietra, dopo che si è unito |

I piani di una zona prendono i suoi colori la prima volta che ci si entra: prima sono pietra come gli altri, così non si svela che cosa c'è più su.

Una regione nuova vuole i suoi due capi in `torreCapi` e il suo piano in `pianiRegione`.

Attorno al paese c'è ciò che disegna `dintorni.js`, nello spazio che resta ai lati di torre e case. Mulino, pozzo, orto e rovina ci sono da subito; la gilda compare quando le regole la aprono, prima come cantiere e poi con la sede e i suoi attorno al fuoco; cimitero e casa della strega quando sono aperti e se ne è vista la scena nel borgo. Dove manca spazio i posti restano fuori, cominciando dal meno importante: l'ordine è quello di `posti`, in `titolo.dintorni` dentro `aspetto.js`. Un posto nuovo vuole una voce in `posti`, la sua condizione in `noti`, un metodo con il suo nome in `Attorno` e i disegni in `fogli`. Una zona nuova vuole la sua lapide: il boss in `lapidi` e il punto sul colle in `file`.

## Il borgo

Si cammina con la croce sullo schermo, toccando il punto in cui si vuole andare, o con le frecce della tastiera (WASD va bene lo stesso). A, Spazio o Invio parlano e usano le cose; Esc apre il menu, Q le quest, M la mappa. La croce e il pulsante A ci sono solo dove si gioca con le dita: da PC non si vedono. Dopo qualche passo di fila si corre. I compagni della squadra seguono il protagonista scelto; chi per questa run resta fuori aspetta vicino alla torre (`riserve` in `mappe.js`) e ci si può parlare.

- Negozio: la casa rossa, parlando con il mercante (`negozio.js`). Una tab per ogni personaggio nel party; il quadretto dorato su una tab dice che c'è qualcosa che si può comprare subito. Armi e armature sono separate, in caselle tutte uguali: disegno, nome, livello e prezzo, d'oro se bastano i soldi; la cornice verde attorno al disegno dice che il pezzo è indossato. Toccare una casella la sceglie e basta: il riquadro fermo, di lato o in basso, mostra il personaggio che la prova, che cosa cambia rispetto a ciò che indossa, e i pulsanti per comprarla (Spazio) e indossarla (R, o X sul controller). Entrando o cambiando tab è scelto ciò che si indossa se si può potenziare, poi un pezzo che migliora, se no l'arma addosso (`daScegliere`); un tocco compra solo ciò che si indossa o che migliora senza togliere niente; per il resto (`esito` di `confrontoPezzo`) il pulsante chiede un secondo tocco, e scegliere altro annulla. Freccia su e giù cambiano pezzo. In fondo, i pezzi unici non ancora trovati delle zone aperte sono sagome grigie con "???", come il sesto della gilda: si legge solo quale boss può lasciarli. I disegni vengono dagli strati di `gear` (`Vestiti.vetrina` e `Vestiti.prova`): un pezzo nuovo non vuole altro. Il gear per le ulti non è qui ma nella sala d'armi, con la stessa pagina (`banco`, a cui si passa l'elenco dei pezzi). Un pezzo che rinforza una ulti ha in un angolo del disegno l'icona di quella, la stessa della scheda, spenta se chi lo porta ne ha scelta un'altra; due anelli vogliono dire ulti in coppia. Il riquadro dice per quale ulti è, che cosa le fa, se adesso è spento e che cosa si perde togliendosi quello di prima. Le frasi sono in `gearUlti` di `TESTI`, e le compongono solo `effettoUlti` e `ultiNonPortata` in `schermate.js`. Misure in `negozio`, dentro `aspetto.js`.
- Skill tree: il grande albero. Una tab per ogni personaggio nel party e una per le skill combinate di John e Jane; gli alberi delle ulti condivise stanno nella sala d'armi. Il quadretto viola su una tab dice che c'è un nodo da sbloccare. Si ingrandisce fino a tre volte con la rotella, due dita, i pulsanti + e - in alto, gli stessi tasti o i grilletti del controller, e poi si sposta trascinando o con la levetta destra. Spazio (o Invio) sblocca il nodo scelto. In basso ci sono tre pulsanti: Maxa prende tutto ciò che l'essenza permette nella tab aperta, anello per anello dal centro (`sbloccaRamo` nelle regole), Rimborsa restituisce solo quella tab, Rimborsa tutto l'albero intero. Icone e misure in `albero`, dentro `aspetto.js`.
- Substat (`substat.js`): la pagina `nani`, la bottega dei nani sotto alla miniera, che si apre parlando con Betta. `apriSubstat()` ci porta da qualunque pagina. Una tab per personaggio, i suoi pezzi divisi in Armi e Armature con un quadretto per ogni posto (pieno se c'è una substat), e a destra, o in basso, quello scelto: le substat che ha, una per riga, con il valore e il suo grado. Accanto si fa una cosa sola per volta. Su un posto libero si sceglie una delle sedici, si vedono i quattro valori possibili con la loro probabilità e la si aggiunge. Su una che c'è se ne ritira il valore, che non scende mai, o la si cambia. Prezzi, valori e probabilità sono in `DATI.substat`; il seme di ogni tiro lo dà la pagina. Dopo un tiro i pulsanti non valgono per `ASPETTO.substat.quiete` millisecondi, così un doppio tocco non spende altre rune. Da tastiera: su e giù il pezzo, F la riga, A e D la stat, Spazio aggiunge o ritira, C cambia, V la Vena. Una stat nuova vuole nome, sigla e frase in `grafica.substat` di `testi.js` e un'icona in `ASPETTO.substat.icone`. Prove: `node --test prove/pagina-substat.js`.
- La Vena: due scontri di fila da cui vengono le rune, dal filone nella miniera o dalla bottega dei nani. A sinistra del borgo si esce verso la miniera (mappa `miniera` in `mappe.js`, aperta con `R.substatAperte`), e da lì si scende dai nani (mappa `vena`). Il filone apre la pagina `vena` (`apriVena()`), Betta la bottega; la prima volta si presenta (scena `minatrice`). `apriVena('nani')` è per chi ci arriva dalla bottega: è lì che si torna, con la freccia e alla fine degli scontri. Una discesa vinta non si salva: la quest `vena` lo capisce dalle rune, avute o già usate. Pagina e ingresso in `substat.js`, fine in `fine.js` (`fineVena`), nome dello scontro in `scontro/testata.js`.
- Più livelli insieme: nel negozio, nella scheda di un personaggio e in fondo alla carta di ogni skill c'è un pulsante Max, che dice a che livello si arriva e quanto costa in tutto. Compare solo se si possono prendere almeno due livelli. X, o il tasto della legenda sul controller, preme quello del pezzo scelto o del personaggio (`prendiMax`). Nel negozio conta com'è il pezzo al livello di arrivo: se non migliora chiede conferma, e la domanda per un livello non vale per il Max. Nelle regole `finoGear`, `finoEroe` e `finoSkill` dicono fin dove si arriva, `compraMax`, `alzaEroeMax` e `alzaSkillMax` lo comprano: ripetono l'acquisto di un livello finché si può, quindi sconti e blocchi sono gli stessi. Il pulsante è `bottoneLivelli` in `schermate.js`, le misure in `livelli` dentro `aspetto.js`.
- Ogni menù che elenca i personaggi ha una tab per ognuno: negozio, skill tree, sala d'armi, casa della strega, fabbro, scheda dei personaggi e camerino. Sono sempre le stesse (`paginaTab` e `disegnaTab` in `schermate.js`): un menù nuovo passa da lì. Fa eccezione la squadra, dove si confrontano tutti insieme. Q ed E, o le frecce di lato della tastiera, passano alla tab prima e a quella dopo. Quando i personaggi sono troppi per starci tutti, ai lati compaiono due frecce da toccare; il quadretto su una freccia dice che da quella parte c'è una tab che ce l'ha.
- Scheda dei personaggi e salvataggi: armadio o specchio, e diario, nella casa blu, oppure il menu (l'ingranaggio in alto a destra).
- Sala d'armi: il cortile con i manichini tra la panchina e l'orto, da quando si finisce la Cripta (`R.bottegaAperta`). Parlare con Ottavia apre la pagina `bottega`; la prima volta si presenta (scena `ottavia`). Non dipende dalla tappa della mappa: in `mappe.js` le sue cose hanno `bottega: true`.
- Il carro della gilda: fermo sulla strada in fondo, da `R.ingaggiAperti`, cioè finito il Giardino con la sede costruita. La prima volta il capogilda racconta che cosa manca, poi si apre il registro delle consegne (`ingaggi`). È vuoto finché manca qualcuno degli otto. In `mappe.js` le sue cose hanno `carro: true`, e i posti di chi viene a parlare stanno in `MAPPE.borgo.ingaggi`.
- Ogni sezione della sala d'armi che si apre si annuncia una volta sola, e se sono di più in un avviso solo (`nuoveSezioni` in `borgo.js`, frasi in `grafica.sala`): quelle già lette sono tra le `segnate` di `aspetto.js`. Una sezione nuova vuole la sua voce lì e in `sala.sezioni`.
- La pagina della sala d'armi (`bottega.js`) ha una fila di sezioni sotto al titolo: ulti, skill tree e gear. Ordine e zona che apre ognuna sono in `bottega.sezioni` dei dati. Una sezione chiusa si vede spenta con la zona da finire, e toccarla lo ripete senza aprirla. Il quadretto dice che lì c'è qualcosa da prendere subito. Da 1 a 3, o i grilletti, si passa da una all'altra.
  - Ulti: quelle condivise da comprare con l'oro, raggruppate (John e Jane, Compagni, Gilda). La casella dice chi la fa e il prezzo, o la zona da finire; il riquadro fermo che cosa fa, con i numeri veri, e ha il pulsante (Spazio). Quella di John e Jane, una volta comprata, si sceglie da lì. Caselle e riquadro sono quelli della scheda (`casellaUlti` e `dettaglioUlti`).
  - Skill tree: gli alberi di quelle ulti, uno per gruppo, con gli stessi pezzi della pagina del grande albero (`quadroAlbero`, `spiegaNodo`, `pulsantiRamo`). Una colonna per ulti (`albero.colonne` in `aspetto.js`), con in fondo la sua icona: toccarla porta a quella ulti. La colonna con i due anelli vale per tutte quelle di John e Jane. Un nodo di una ulti non comprata lo dice, e il suo pulsante porta a comprarla.
  - Gear: i pezzi fatti per una ulti (`R.inBottega`), come nel negozio. Le tab sono solo di chi ne ha.
  - Una sezione nuova è una voce in `Schermate.SEZIONI_BOTTEGA` con il suo metodo, `metodo(f, p, cima)`: finché il metodo non c'è la sezione non si vede. `tabBottega` disegna le tab dei personaggi, `metodo + 'Pronta'` accende il quadretto, `Valute.BOTTEGA` dice le valute. Nome in `grafica.sala.parti`, icona e misure in `sala` dentro `aspetto.js`. Da altre pagine ci si arriva con `allaSala(ulti)`.
- Torre: basta salire sulla soglia. Quando i compagni sono più di due, qui si sceglie chi viene. Chi viene sconfitto si risveglia nella casa blu.
- Quest seguita (`segui-quest.js`): il riquadro sotto alle valute dice che cosa fare adesso, e toccandolo si apre la sua pagina. Nel villaggio un punto esclamativo d'oro sta sopra a dove si va; se è in un'altra mappa sta sulla porta che ci porta, se è fuori dalla vista c'è una freccia sul bordo. La meta la dice la quest (`meta` in `elenco-quest.js`), la strada si ricava da porte e azioni con `verso` in `mappe.js`: una casa nuova non vuole altro. Un passaggio ancora chiuso manda da chi lo apre (`apre` in `quest.segui`, dentro `aspetto.js`). Se non si segue niente al posto del riquadro resta un'iconcina, come per la legenda dello scontro, che apre l'elenco. Durante dialoghi e scene non c'è niente. L'elenco si apre anche dal menu, con Q o con il tasto della legenda sul controller; il quadretto dorato dice che c'è una quest nuova o andata avanti. Prove: `node --test prove/segui-quest.js`.
- In alto a destra (`mappina.js`): nell'angolo la mappa in piccolo, e prima il menu, con il solo ingranaggio. La mappa ha un quadretto bianco per chi gioca e uno d'oro per la meta della quest, e toccandola si apre quella grande; dentro a una casa mostra fuori, sulla sua porta. È disegnata a colori pieni da terreno e oggetti di `mappe.js`: un oggetto nuovo si vede se il suo tipo ha un colore in `borgo.mappina`, dentro `aspetto.js`. Lingua e schermo intero stanno solo nel menu e nelle impostazioni del titolo, oltre che nello scontro.
- Mappa: M, il riquadro nell'angolo in alto a destra o, sul controller, il tasto che spiega le parole. Mostra le aree all'aperto a cui si arriva (villaggio e cimitero) con i luoghi d'interesse, dove si è e dove manda la quest seguita. Da lì si sceglie un luogo e la squadra ci va a piedi, da un'area all'altra se serve; basta muoversi, toccare la mappa, A o Esc per fermarla. Un posto che non si è ancora aperto non compare.
  - Che cosa c'è e dove sta lo dice `luoghi.js`, la pagina è `pagina-mappa.js`, le parole sono in `grafica.mappa` di `testi.js`, le misure in `mappa` dentro `aspetto.js`.
  - Un luogo nuovo è una voce in `Luoghi.VOCI`, sotto alla sua area: un'icona e una meta come quelle delle quest, o `verso` per un passaggio. La casella si ricava da `mappe.js`, quindi spostare un posto non vuole altro.
  - Un'area nuova è il suo nome in `Luoghi.AREE`, lo stesso che ha in `MAPPE`, e una voce in `Luoghi.VOCI`. Si vede da quando c'è un passaggio aperto che ci porta.
  - Prove: `node --test prove/luoghi.js`.

Le mappe sono lettere in `mappe.js`, una per casella. Le frasi degli abitanti sono in `testi.js` e cambiano dopo il guardiano, dopo il Re e quando il villaggio cresce.

Il villaggio cresce ogni due regioni finite (`generali.regioniPerVillaggio` in `DATI`). Dopo la Fucina arrivano i turisti, i tetti sono riparati, la casa sbarrata diventa una locanda e il negozio diventa un emporio che vende il gear di livello 3. In `mappe.js` una cosa con `da: 2` c'è solo da quella tappa in poi, una con `fino: 1` solo fino a quella; ogni tappa ha il suo disegno, `mappa-borgo.png`, `mappa-borgo-2.png` e `mappa-borgo-3.png`.

Dopo la Fucina, vicino a un albero spento, arriva il becchino. Parlandoci la prima volta (scena `cimitero`) l'albero diventa blu e porta al cimitero: un viale con una fila di tombe per zona, a sinistra il guardiano e a destra il boss. Tombe e alberi stanno in `cose` di `aspetto.js`, prima e dopo, e nella mappa hanno `cambia`. Una zona nuova vuole la sua fila in `FILE_TOMBE` (`mappe.js`), i numeri in `cimitero.ombre` di `DATI`, e in `strumenti/disegna-borgo.js` i colori in `PIETRE` e i due disegni in `STEMMI`. Contro le ombre la stanza è quella del boss con la luce di `ambienteOmbre`.

Un'ombra si può affrontare più volte insieme, in uno scontro solo: ogni barra ha la vita di tutte le volte e i premi si sommano. Quante lo si sceglie in fondo alla pagina della tomba (`contaVolte` in `schermate.js`), fino a `R.volteMassime`; con la tastiera anche con più, meno e le frecce di lato, con il controller con i due tasti di Auto e Velocità. Il numero resta tornando alla stessa tomba e riparte da uno su un'altra. Nello scontro è `stato.volte`, e sul nemico `n.volte`: ciò che si misura in parti della barra (la tacca sotto a cui rinasce, quanto perde al massimo in un colpo) va diviso per quello. I testi sono in `grafica.volte`.

Dopo il Giardino d'inverno arriva la Stampede (`stampede` in `DATI`, pagine e scene in `stampede.js`). Da lì in poi, anche dopo averla vinta, il villaggio è in stato `risorti` (`mappaDi` in `mappe.js`): il becchino non c'è e nel cimitero si apre `fossaComune`, da cui si entra. L'albero ha il sangue e la statua della fontana è senza teste solo finché non si finisce la quest del becchino. Negli scontri i posti sono `stampede` con due boss, `stampedeTre` con tre e `risorti` per chi viene chiamato. Chi arriva dalle tombe entra con `risorgono`. In `stampede.senzaRegole` stanno i guardiani che da soli non fanno ciò che è tipico della loro zona: con loro i buff di quella zona non vengono offerti.

La quest del becchino (`becchino.js`) comincia vinta la prima Stampede e ha quattro fasi, che calcola `indagine` in `borgo.js`: 0 non è ancora cominciata, 1 si cercano i quattro indizi nel cimitero, 2 si è scavato e la sua ombra fa la guardia davanti alle due pietre in fondo al viale, 3 la si è battuta e riposa. In `mappe.js` una cosa con `fase: [1]` c'è solo in quella fase, una con `finoA` sparisce quando si prende quell'indizio, e un'azione con `indizio` dice quale si trova. Chi parla è in `borgo` di `aspetto.js`: `indizi` per gli indizi, `scene` per `pista`, `sepolti` (lo scavo), `ombra` (la prima volta che gli si parla), `riposo` (dopo averla battuta) e `pietra`. Le parole sono in `grafica.becchino` e `grafica.scene` di `testi.js`, e l'essenza per chi lo batte è `cimitero.lascito` in `DATI`. La pagina da cui lo si sfida è quella delle tombe con `R.BECCHINO`, come la prova della strega: niente volte, niente gilda, e le scritte in `grafica.becchino.tomba` stanno al posto di quelle di `cimitero`. La vittoria è la scena `battuto`, che `incassa` in `partita.js` segna nello stesso salvataggio del premio, così non lo si prende due volte. Il salvataggio non cambia: indizi e scene stanno tra le scene viste, e la fase si ricava da quelle.

Un indizio in più vuole:

- la sua voce in `indizi` e in `segnate` (senza la seconda si perde ricaricando) e il disegno in `cose`, dentro `aspetto.js`. Il disegno lo fa `strumenti/disegna-borgo.js`, poi `genera.js`;
- l'oggetto con `cambia` e l'azione con `indizio` in `mappe.js`, tutti e due con `fase: [1]`;
- in tutte e due le lingue, il nome in `cose`, le frasi in `becchino.indizi` (una per ogni voce) e il consiglio di John e Jane in `becchino.dove`;
- "quattro" corretto nell'ultima battuta della scena `pista`: il conto e il resto si adeguano da soli.

Dopo il Castello di vetro, in fondo al primo vialetto del cimitero, c'è la casa della strega (`strega` in `DATI`). In `mappe.js` il cimitero ha `tappe: [1, 4]`: un disegno solo per ognuna di quelle, `mappa-cimitero.png` e `mappa-cimitero-4.png`, e le cose della casa hanno `da: 4`. La prima volta la strega si presenta (scena `incontro`) e regala le lacrime per i primi due tratti; poi parlarle apre la pagina della prova (la stessa delle tombe, con `R.PROVA` al posto del boss) finché non si vince la prima difficoltà. Le altre due si raggiungono dal pulsante nella pagina `strega`, quando la loro regione è finita (`strega.prova.livelli` in `DATI`). I due boss stanno nei posti `coppia` di `formati`. Vinta la prima (scena `promossi`), parlarle apre la pagina `strega` di `schermate.js`, una tab per personaggio. In cima c'è il riepilogo delle lacrime (`lacrime`): una casella per ombra, con quante ce ne sono e per chi. Nel cimitero, da quando la strega ha aperto, lo dicono anche la pagina di ogni tomba e la targa che compare standole davanti. Un personaggio nuovo vuole tre voci in `tratti` e i loro testi.

Dopo l'Arena (`forgia.dopo` in `DATI`) riapre il fabbro, vicino allo stagno: è la tappa 3 della mappa, anche se il villaggio resta al livello 2. Vende la tempra, che alza il critico di ogni personaggio fino al 70%, e con la tempra al massimo la Sovratempra (`forgia.sovratempra`), che trasforma in danno critico la probabilità oltre il 100%. Alla Sacerdotessa vende anche la Tempra votiva (`forgia.votiva`): la sua ulti si carica più in fretta quanta più vita manca alla squadra, e nello scontro un lumino sopra di lei dice di quanto. All'Assassino vende Conto in rosso (`forgia.inRosso`): la vita persa dalla squadra carica Il conto il doppio, e per quel colpo la difesa di ogni nemico vale −60%, e quindi tutti subiscono il 60% di danni in più. Un'altra tempra di un personaggio solo si aggiunge a `temprePersonali`, nelle regole.

Dopo il Castello di vetro (quarta regione finita) il villaggio sale al livello 3: è la tappa 4 della mappa, con strade lastricate, fontana e musicisti, e gli abitanti hanno frasi nuove.

## Il gear addosso

Arma e armatura si vedono su chi le porta: nello scontro, nel borgo, nei ritratti, sul titolo e nella scheda. Ogni livello aggiunge un particolare, e dal terzo ha i colori della zona che lo porta in negozio (blu Cripta, rame Fucina, oro e vetro Castello, blu notte e oro Osservatorio, nero toga, avorio e ceralacca Tribunale); i pezzi unici e quelli che rinforzano una ulti hanno un aspetto loro, e chi serve alle ulti in due porta due anelli alla cinta. Senza gear comprato i personaggi restano quelli di prima.

- Come cambia ogni pezzo è in `strumenti/vestiti.js`; quali immagini ha, in `gear` dentro `aspetto.js`. Un pezzo o un livello nuovo vuole una voce in tutti e due, poi `disegna.js`, `disegna-borgo.js` e `genera.js`. `node --test prove/vestiti.js` dice se ne manca uno.
- Gli otto che si comprano nella gilda (Gualtiero, Ettore, Ivo, Zaira, Cesira, Linda, Nilo, Zeno) non hanno il gear disegnato addosso: nel negozio ogni pezzo ha un'icona con il suo stesso nome, in `GEAR_NUOVO` dentro `disegna.js` e in fondo a `icone.nomi` dentro `aspetto.js`. Un pezzo nuovo va sempre dopo gli altri.
- Armi, attrezzi e copricapi di questi otto stanno in `ARMI` e `ADDOSSO`, dentro `disegna.js`; in `ADDOSSO.terra` c'è ciò che resta a terra quando cadono. Al borgo li vestono `ROBA` e `GENTE`, in `disegna-borgo.js`.
- Ogni immagine ha tre strati, che si alternano con quelli dell'altro pezzo: così ogni arma sta con ogni armatura. `vestiti.js` li sovrappone nel foglio del personaggio, che tiene il suo nome.
- Chi non è in `gear` usa il suo foglio e basta: vale anche per uno sprite preso da fuori.

## La scheda dei personaggi

Una pagina per ognuno (`scheda.js`), divisa in tre parti con le loro tab sotto a quelle dei personaggi: statistiche e gear, abilità, ulti. Se ne vede una per volta, e resta la stessa passando da un personaggio all'altro. Di lato, o in cima alla prima parte in verticale, ci sono il personaggio, il nome che si può cambiare e il livello. La pagina della gilda è fatta allo stesso modo.

- Il numero verde accanto a una statistica è quanto viene da gear, skill tree e tempra.
- Toccando l'arma o l'armatura si apre l'elenco degli altri pezzi posseduti, con ciò che sale e ciò che scende. Su uno schermo alto le altre armi si vedono subito.
- Le ulti sono caselle uguali, anche quelle bloccate e quelle in coppia. Quelle condivise che non si hanno ancora, di John e Jane o in coppia, dicono che si comprano nella sala d'armi, a quanto e che cosa manca; il pulsante ci porta, se è aperta e non si è nella torre. Dalla prima Stampede vinta ognuno dei due ha una sezione in più, «Da solo», con le tre che valgono quando è in squadra senza l'altro: se ne sceglie una a parte, i numeri vengono da `R.runSola`, e prima (`R.soleAperte`) non se ne vede traccia. Toccarne una fa leggere che cosa fa e quali pezzi di gear che si hanno la rinforzano, in un riquadro fermo; si sceglie col pulsante.
- Tasti: 1, 2 e 3 cambiano parte, su e giù la ulti, Spazio la sceglie. Con il controller i due grilletti cambiano parte e la conferma sceglie.
- Una parte nuova è una voce nell'elenco passato a `paginaParti`, un nome in `parti` dentro `testi.js` e un'icona in `parti` dentro `aspetto.js`.
- Tra le abilità ci sono anche i tratti svegliati dalla strega e le sinergie con i compagni che si hanno.
- La prima volta la stessa pagina serve a scegliere chi essere, e il pulsante entra nella torre.
- Il livello e il pulsante per alzarlo si disegnano solo in `schedaLivello`, ogni mossa solo in `cartaAbilita`, ogni ulti in `casellaUlti` e `dettaglioUlti`: toccando la carta di una skill si alza il suo livello. Misure e icone sono in `scheda`, dentro `aspetto.js`.

## Le valute

In cima a ogni pagina e nel borgo si vedono solo le valute che lì servono (`valute.js`): oro dal negozio, essenza nello skill tree, nella sala d'armi quelle della sezione aperta (`BOTTEGA`), medaglie e pergamene nei personaggi, dalla strega le lacrime di chi è aperto, dai nani e nella Vena le rune, davanti alla torre ciò che dà la zona scelta. All'aperto nel borgo ci sono tutte, e le lacrime sono la somma di tutte le ombre. Quelle che chi gioca non ha ancora scoperto non compaiono.

- Una pagina nuova è una voce in `PAGINE`, un posto nuovo del borgo una in `LUOGHI`: finché manca le mostra tutte, e `node --test prove/valute.js` lo dice.
- Una valuta nuova vuole una voce in `Valute.tutte`, una in `valute` dentro `aspetto.js` (icona e colore) e una in `valute` dentro `testi.js`.
- Un titolo lungo può averne uno corto: `pagina` prende il primo che ci sta accanto alle valute.
- Negli scontri dei Sotterranei e con le ombre il riquadro accanto a Menu mostra tutto ciò che si vince (`vociBuff` in `scontro/testata.js`); dove non c'è spazio solo la prima voce, e nei Sotterranei toccandolo si legge tutto il bottino.

## L'ingresso in una zona

La prima volta che si entra in una zona dal piano 1 c'è una breve scena: la stanza ancora vuota con il nome della zona, qualche battuta, una scritta che anticipa il boss e la sua sagoma nera. Si va avanti con un tocco, Invio o Spazio; Salta o Esc la chiudono. Poi non torna più, a meno di una nuova partita.

Chi parla e quando compare la sagoma è in `introduzioni` dentro `aspetto.js`, le frasi in `introduzioni` dentro `testi.js`, nello stesso ordine. Se un compagno non è venuto la sua battuta la dice Jane, con le parole di `introduzioniSenza` se ci sono. Una zona senza questa voce comincia subito con lo scontro.

## La barra dei turni

Il numero sotto a ogni ritratto dice quanto manca a quel turno: 100 è un round intero. Dove finisce un round c'è una bandierina dorata con il numero di quello che comincia: lo dice `round` in ogni voce di `barraTurni`. Gli effetti che durano "N turni" contano invece i turni di chi li ha addosso. Toccando la barra si legge la spiegazione (`turni` nel `glossario` di `testi.js`).

Quando una mossa ritarda o anticipa qualcuno, il suo ritratto scorre fino al posto nuovo, con il bordo rosso se va indietro e verde se viene avanti, e il numero cambia mentre si muove. Se non scavalca nessuno dà solo una spinta e torna. Gli eventi `ritardo` e `anticipo` portano con sé la barra di quel momento (`turni`, da `barraTurni` nelle regole); la durata è `spostamento` in `tempi`, dentro `DATI`.

Prima di usare la mossa, accanto al danno o all'aiuto previsto una freccia dice di quanti posti si sposterebbe ognuno (`spostamentiPrevisti`): rossa verso destra se indietreggia, verde verso sinistra se avanza, grigia con 0 se non scavalca nessuno. C'è anche nelle intenzioni dei nemici che ritardano.

### Il turno in due
Finito il Mezzanino, John e Jane hanno una voce sola nella barra, quella della guida, con mezzo volto a testa: chi divide il turno sposta quella (`R.inBarra`, `conChi` in `scontro/turni.js`). Un ponte con due frecce lega le loro schede. Quando tocca a loro, accanto alle mosse c'è il pulsante che fa agire l'altro (`disegnaCambio` in `scontro/comandi.js`, `cambia` in `partita.js`): vale anche scegliere l'altro in scena o nella sua scheda, C sulla tastiera, LB o RB sul controller. Mosse, danni previsti e frecce passano subito all'altro. L'evento `cambiaAttore` arriva anche da solo, con Auto e quando chi agiva cade: allora lo dice un messaggio. Lo spiegano una scena al villaggio (`inDue` in `borgo.scene`), un consiglio (`turnoInDue`), la voce `turni` del glossario, la legenda di uno solo, la scheda e la pagina della squadra.

## La parata

Quando un nemico colpisce chi è protetto dall'Assassino, lo scontro si ferma e compare la barra: rossa ai lati, gialla verso il centro e con una striscia verde stretta in mezzo, con un segno che ci scorre sopra. Un tocco ovunque, Spazio o Invio lo ferma. Sul verde la parata è perfetta, sul giallo è un blocco, sul rosso è fallita, come se non si tocca mai. x2 non accelera la barra, tranne quando para Auto.

Con il Guardiano di pietra in piedi, una parata riuscita contro un colpo che prende tutti ripara tutta la squadra (`dietroRoccia` in `sinergie`, dentro `DATI`). Le sinergie della squadra scelta si leggono nella pagina della squadra e nei kit dei personaggi.

Dov'è il segno e com'è andata lo dicono le regole (`posizioneParata`, `esitoParata`, numeri in `parata` dentro `generali`); qui si giudica l'ultimo fotogramma disegnato, e se il gioco si inceppa il segno rallenta invece di saltare. Misure e colori in `parata`, dentro `aspetto.js`.

## Il richiamo delle ulti

Quando si tocca una ulti, da sinistra entra una targa con il ritratto di chi la lancia e un anello che gli si chiude attorno, come in un QTE. Resta finché la ulti non è stata usata davvero: mentre è prenotata, mentre si sceglie il bersaglio e durante una parata. Quando parte l'anello scoppia; se si annulla, o se lo scontro finisce prima, la targa se ne va. È solo un segnale: non c'è un tempo da rispettare. Con Auto non compare.

Misure, tempi e scatti sono in `qte`, dentro `aspetto.js`; il posto è in `formati`. Dove è stretto si usa il nome breve della ulti, o solo i ritratti.

## Le scene delle ulti e delle mosse

Ogni ulti si apre con la presentazione a tutto schermo di chi la lancia, poi il resto della stanza sparisce dietro un fondale e la scena si svolge lì; i danni compaiono alla fine, e il fondale si chiude quando sono arrivati tutti.

- Una scena nuova è una voce in `ULTI` di `coreografie.js` (o di `coreografie-alternative.js` se la ulti è una di quelle a scelta), con lo stesso nome che la ulti ha in `DATI`: `fondale` dice che cosa si vede dietro, `scena` che cosa succede. Quanti colpi, lame o sfere mostrare lo dice `k`, che ha i numeri della ulti con il gear addosso: mai `D.ulti`, che non lo conta. Una ulti senza la sua voce usa `comune`, che prende luce, segno e scossa da `ASPETTO.mosse`: funziona da sola, e la scena si può fare dopo.
- Dentro una scena si usano solo gli attrezzi di `regia.js` (`G`): così chi esce a metà non lascia niente in giro, x2 vale anche lì e chi ha chiesto meno movimento non vede lampi.
- Le forme sono piene, senza trasparenze: per sparire si assottigliano. Una prova lo controlla.
- Durate e colori stanno in `ASPETTO.regia`. Una scena dura al massimo 2,2 secondi, presentazione esclusa.
- La scena non decide niente: riceve chi attacca e i bersagli, e le regole hanno già fatto i conti.

Le altre mosse stanno in `mosse.js` e restano nella stanza:

- Una mossa con una scena sua è una voce in `MOSSE`. Tutte le altre, comprese quelle dei nemici, usano la scena del loro `modo` in `MODI`: lo dice `ASPETTO.mosse`, oppure `ASPETTO.unita` per chi attacca. Un personaggio o un nemico nuovo quindi attacca bene anche senza scrivere niente qui.
- `scia`, in `unita` o in `mosse`, è il nome di una terna di `ASPETTO.regia.colori`: il colore dei colpi di quel personaggio.
- Una scena deve durare meno di un secondo: una prova lo controlla. Si vedono centinaia di volte.
- Il colpo che arriva è uguale per tutti (`impatto` in `stanza.js`): scintille, un passo indietro, e un attimo di fermo sui critici. Chi viene sconfitto passa da `cade`. Le misure sono in `impatto` e `caduta`, dentro `ASPETTO.regia`.

## Gli stati e la legenda

Sotto a ogni nemico c'è una riga sola di icone, larga al massimo `largaStati` (`scontro/targhe.js`): prima quelle che cambiano, poi i tratti fissi (`FISSI` in `stati.js`), e se non ci stanno tutte un "+7". Accanto all'icona c'è il suo numero: turni che restano, quanti ce ne sono, danni. Quelle dei personaggi stanno sopra di loro, in strisce larghe al massimo `strisciaStati`.

L'elenco completo di uno solo si apre toccandolo, o tenendoci sopra il mouse un attimo, in scena o sulla barra dei turni: è il foglio della legenda, che in quel momento parla solo di lui. Senza nessuno scelto la legenda spiega tutte le icone in scena, insieme a ciò che si vede altrove: lo scudo sulle barre, le leggi, il pubblico, le carte coperte (`Stati.scena`). Il pulsante la apre e la chiude, e la scelta resta nel browser. Se le voci sono troppe ci sono più pagine: a destra c'è una colonna con il numero, e un tocco lì o sul foglio passa alla prossima. L e il tasto View del controller la aprono, passano le pagine e la chiudono.

I numeri da diecimila in su hanno le migliaia separate, con un punto in tutte e due le lingue (`migliaia` in `TESTI`). Le frasi di `t()` lo fanno da sole con i valori numerici; un numero scritto senza una frase passa da `partita.cifra(n)`, o da `partita.breve(n)` se dev'essere corto.

Lo scudo dei personaggi non ha un'icona in scena: è la barra azzurra sulla scheda, lunga quanto la vita che protegge. La legenda lo spiega per primo, dopo la regola di un boss, e dice da chi viene (`Stati.fontiScudo`): chi ne dà uno in un modo nuovo va aggiunto lì. In fondo alla barra della vita la parte grigia (`vitaPersa`) è la vita massima persa per il Requiem o per le cure della Prefica: resta fino a fine run, e nessuna cura la riempie.

- Chi ha addosso che cosa lo dice `stati.js`; icone e colori sono in `stati`, dentro `aspetto.js`, nomi e spiegazioni in `legenda`, dentro `testi.js`. Uno stato nuovo vuole una voce in tutti e tre: una prova gioca delle run in ogni zona e dice se le regole mettono addosso a qualcuno qualcosa che qui manca. Se non cambia mai durante lo scontro va anche in `FISSI`.
- Le spiegazioni devono stare quasi tutte su una riga: `node --test prove/legenda.js` dice quali no, e se manca qualcosa.
- La regola di un boss o di un guardiano arriva da `R.regolaAttiva`: `partita.js` la mette su chi è in vista (`u.regola`), poi la leggono la targa in alto (`regola` in `etichette.js`, con gli errori e quanto costa il prossimo), la corona sotto al boss, la legenda e la spiegazione. Pubblico, leggi e debiti usano la targa che avevano già. Le parole sono in `regole`, dentro `testi.js`, una voce per ogni regola e i numeri tra graffe; il premio si vede con `ev_premioRegola`, e la corona accanto al danno previsto dice che quella mossa lo farà scattare (`R.premioPrevisto`).
- Il foglio della legenda e il suo pulsante sono in `formati`. In orizzontale finisce prima di ciò che sta sopra ai personaggi, stati e scritte come «Può cadere!» (`cimaEroi` in `targhe.js`, che conta il posto della scritta anche quando non c'è): con meno spazio ha più pagine, e se non ci sta nemmeno una riga resta il pulsante. Il foglio di uno solo resta intero. Le intenzioni dei nemici si scansano. In verticale, dove sopra ai nemici non c'è posto, copre il messaggio e le schede dei personaggi: lì parte chiusa. Altrove sta dove compare il richiamo delle ulti: finché c'è quello, il foglio si toglie.

## L'interfaccia dello scontro

`pannello.js` tiene le zone che si toccano e l'ordine in cui si disegna; ogni pezzo ha il suo file in `scontro/`, e in cima a ognuno c'è scritto come si allarga. Una zona nuova aggiunge ciò che le serve dal suo file, senza toccare questi:

| Per aggiungere | Dove |
| --- | --- |
| Una targa sotto alla barra dei turni, come la moneta del Pozzo | una voce in `ETICHETTE` (`etichette.js`): posto, tocco e controller vengono da soli |
| Un pulsante in alto | una voce in `TASTI_SCONTRO` (`testata.js`): la larghezza viene dalla scritta, con lo stesso spazio ai lati |
| Un segno accanto al nome di un personaggio | una funzione in `SEGNI_SCHEDA` (`squadra.js`) |
| Una mossa di un nemico da mostrare in un altro modo | `righeIntento` e `COMUNI` (`intenzioni.js`); più intenzioni per lo stesso nemico: `partita.intenti` |

- I posti di schede, ulti, punti e mosse li calcola `postiScontro` (`posti.js`) con qualsiasi squadra, da due a sei: `formati` dà solo lo spazio.
- La striscia in due c'è solo con John e Jane tutti e due in campo (`coppia` in `pannello.js`). Con uno solo la sua ulti sta nella sua scheda, come quella di un compagno, e «energia» e «ulti» nel glossario parlano di quella (`diChi`).
- Le mosse di solito sono tre. Con Promessa da bambini il protagonista ne ha sei (`R.mosseEroe`): `postiScontro` le mette su due file nello stesso spazio, e `mossaBassa` in `comandi.js` le disegna senza il bersaglio, con il colore di chi le ha portate. Chi è il protagonista lo sanno anche le regole (`guida` nei progressi e nella run, scritta da `Partita.guida`). L'altro è in `panca`, come chi è `preso`: `ev_panchina` e `ev_rientra` lo tolgono e lo rimettono in fila, la sua scheda dice quanti turni mancano, e in `Stanza.ulti` ricompare solo per la scena di Promessa mantenuta. Finché si aspetta il suo turno la striscia di Promessa è piena ma non dorata: lo decide `disegnaInsieme` in `squadra.js`.
- C'è sempre un nemico indicato, con gli angoli dorati: l'ultimo colpito o quello a cui resta meno vita (`indicato` in `partita.js`). Scegliere di nuovo la stessa mossa lo colpisce; mouse e frecce cambiano chi è.
- In alto a destra c'è il danno totale dell'attacco in corso (`totale.js`), e a fine scontro si apre il riepilogo (`resoconto.js`): danni fatti, cure e danni presi da ognuno, e il totale più alto visto in quell'angolo. I conti li fa `R.conta`, nelle regole, leggendo gli eventi: una mossa, una ulti o una risposta è un attacco, e vale per tutti i bersagli con ciò che si porta dietro; i danni nel tempo vanno a chi li ha messi. Una mossa nuova conta da sola, un danno a inizio turno con uno stato nuovo va aggiunto a `NEL_TEMPO`: `prove/conto.js` gioca in ogni zona e dice se un danno resta senza autore.
- In verticale i nemici stanno sopra alla squadra e lo spazio in mezzo è poco. Ogni personaggio ha al massimo due strisce di stati, il resto è un "+3" che si legge toccandolo, e quel posto resta suo anche quando è vuoto. Le strisce dei nemici (`disponiStati` in `targhe.js`) lo evitano: si avvicinano ai piedi, si spostano di lato, vanno sopra al nome, e in ultimo si accorciano. Una prova lo controlla in ogni disposizione di `posti`, con squadre da due a sei.
- Due nomi lunghi e vicini si scostano (`scostaNomi`). Se un'intenzione ne coprirebbe un'altra, `disponiIntenti` riprova facendo scegliere il posto in un altro ordine.
- Nel messaggio la descrizione di una mossa non si taglia mai: una prova le controlla tutte nelle due lingue, alla misura più piccola.

## La pausa

Nello scontro il pulsante Menu, accanto a Buff, apre un riquadro suo (`pausa` in `schermate.js`): volumi, lingua, schermo intero, ritorno al villaggio. Finché è aperto la scena `stanza` è ferma, anche con Auto. Il riquadro dei buff e del bottino (`buffPresi`) mostra solo quelli. Il posto del pulsante è `pausa` in `formati`; in orizzontale, dove è stretto, la targa con piano e round va su due righe.

## Il controller

Si collega, si preme un tasto qualsiasi e si gioca tutto da lì. I tasti si cambiano nel Menu e nelle Impostazioni, alla voce Controller (`controlli` in `schermate.js`): si sceglie un'azione e si preme il tasto nuovo; se era occupato, i due si scambiano. Ogni marca ha i suoi, e la scelta resta nel browser, fuori dal salvataggio.

| Di partenza (Xbox) | Che cosa fa |
| --- | --- |
| Levetta sinistra, frecce | Cammina, sposta il cursore, sceglie il bersaglio |
| A, B | Conferma, parla e para; indietro o annulla |
| X | Nello scontro va alla prossima ulti pronta |
| Y | Spiega le parole sottolineate, una per volta |
| LB, RB | Tab prima e dopo; nello scontro, con il turno in due, cambia chi agisce |
| LT, RT | x2 e Auto; alla torre, zona sotto e sopra |
| Menu | Menu; nello scontro la pausa; salta la scena di una zona |
| L3 (levetta sinistra premuta) | Nello scontro i buff presi, o il bottino nei Sotterranei |
| Levetta destra | Scorre le pagine |

- Nelle pagine il cursore passa da un riquadro all'altro di quelli in `tocchi`: una pagina nuova fatta con `carta`, `bottone` e `fila` funziona senza aggiungere niente. LB e RB chiamano `cambiaTab`, B chiama `indietro`. Le carte che non si possono scegliere hanno `ferma`: ci passa solo il cursore, per leggerle.
- Appena si apre una pagina la conferma non vale per un momento (`quiete`), così chi preme in fretta non compra e non sceglie senza leggere.
- Il cursore si vede solo mentre si usa il controller, e nello scontro anche con le frecce della tastiera: mouse e tocco lo nascondono.
- Tasti di partenza, marche e tempi sono in `controller`, dentro `aspetto.js`; nomi di azioni e tasti in `controller`, dentro `testi.js`. Un'azione nuova vuole una voce in tutti e due.
- Schermo intero e scelta di un file possono volere un clic o un tocco vero: lo decide il browser, e in quel caso il gioco lo dice.

## I tasti accanto ai pulsanti

Mentre si gioca, accanto a ogni pulsante c'è il tasto che lo preme (`suggerimenti.js`). `Controller.modo` dice che cosa si sta usando: `tasti` per mouse e tastiera, `pad` per il controller, con i nomi della sua marca e i tasti scelti dal giocatore, niente con il dito. Cambia da solo appena si usa altro.

| Tastiera nello scontro | Che cosa fa |
| --- | --- |
| 1, 2, 3 (fino a 6 con Promessa da bambini) | Le mosse; una seconda volta colpisce chi è già indicato |
| Q, W, E, R | Le ulti: quella di John e Jane, poi quelle dei compagni e quelle in due |
| Frecce, Invio o Spazio | Scelgono il bersaglio e confermano |
| Esc, I | Annulla, o apre la pausa se non c'è niente da annullare; spiega le parole |
| X, A, B, P | x2, Auto, buff presi, pausa |

- Tra un piano e l'altro si sceglie con i numeri, e Invio preme il pulsante acceso (`DURANTE_LA_RUN` in `controller.js`).
- Un pulsante nuovo mostra il suo tasto se ha `tasto`: una voce di `Suggerimenti.PULSANTI`.
- I tasti dello scontro sono in `controller.tastiera`, dentro `aspetto.js`. I tasti disegnati, come quelli di PlayStation, sono in `segni`; i nomi corti in `corti`, dentro `testi.js`.
- I messaggi non dicono "tocca" ma "scegli": valgono per dito, mouse, tastiera e controller.

## La scelta della zona

Alla porta della torre, quando c'è qualcosa da scegliere. A sinistra c'è la torre, con un piano per ogni zona aperta, dal basso; sopra continua, buia. A destra c'è solo ciò che serve per scegliere, e il resto si apre toccando. Si entra solo con il pulsante in basso.

- In vista, dall'alto: una riga su che cosa rende diversa la zona, da che piano si parte se c'è una run salvata, i drop del boss già trovati, la squadra con la ulti. Tutto chiuso, sta in una schermata anche a 640x360: lo controlla `prove/zona.js`.
- A richiesta: "Come funziona" apre lì le regole intere (`regoleZona`); la squadra apre [la sua pagina](#la-squadra) (`squadraTorre`) o, ripartendo dal guardiano, si rileggono i buff salvati.
- Dei drop si leggono il numero e i nomi di quelli trovati (`dropZona`). Di quelli che mancano solo quanti sono: possono essere di un compagno che non si è ancora unito. Nei Sotterranei, al loro posto, c'è quanto rende la prima ondata.
- Un piano si sceglie con un tocco, con il mouse, con i due pulsanti a freccia che salgono e scendono di un piano, o con le frecce della tastiera; Invio entra. I pulsanti stanno accanto alla torre, o sopra all'ultimo piano aperto se di lato non c'è posto.
- All'inizio è scelta la zona del guardiano da cui si può ripartire, altrimenti la più alta. Ripartendo dal guardiano, compagni e ulti sono quelli di quella run.
- Sotto la torre, battuto il primo guardiano, ci sono i Sotterranei (`bottinoZona` in `schermate.js`, disegno `cantina` in `torre.js`): si scelgono come un piano, restano in fondo al disegno anche quando la torre è più alta dello schermo, e con le frecce stanno sotto al primo. Durante le ondate, al posto dei buff c'è il bottino in palio; vinta un'ondata si apre `bivio`, all'uscita `fineOndate`. Prima di un miniboss `bivio` lo annuncia; se quel guardiano non è ancora caduto nella torre (`inFondo` nelle regole) c'è solo l'uscita. Accanto a un miniboss gli altri nemici prendono i posti degli evocati (`gruppoDi` in `partita.js`).
- Finestre accese e stendardo segnano i boss battuti. Davanti alla porta c'è la squadra che sta per entrare.
- I pezzi sono quelli della schermata del titolo. Una zona nuova compare da sola: le servono `breve` nei testi della regione, una riga in `zona.regole` di `testi.js`, il suo piano in `pianiRegione` e lo stendardo in `torreCapi`. Le misure sono in `torre`, dentro `aspetto.js`.

## Il tutorial al piano terra

Alla base della torre, nella pagina della scelta della zona, ci sono scontri guidati che insegnano una meccanica alla volta. È già scelto per chi non è mai salito, si può saltare e rifare quando si vuole. Nessuno può cadere, non si vince e non si perde niente, e lo scontro non si salva. Restano solo i nomi delle lezioni finite, in `altro.lezioni`.

Una lezione nuova:

1. una voce in `DATI.scuola.lezioni`: squadra, nemici e `passi`. Il commento lì sopra dice i tipi di passo e i campi;
2. nome, una riga e il testo di ogni passo in `testi-scuola.js`, in inglese e in italiano, nello stesso ordine. I numeri mai a mano: passano da `Glossario.valori`;
3. `node grafica/strumenti/genera.js`, poi `node --test prove/scuola.js`, che gioca ogni lezione fino in fondo e controlla che i testi ci stiano.

`dopo` è la zona da finire perché si apra: una lezione non deve mai raccontare ciò che il giocatore non ha ancora incontrato. `mostra` accende un pezzo dello schermo: i nomi possibili sono in `Guida.posto`.

## La squadra

Chi si può assumere sta nella sede della gilda (`gilda.js`): una bacheca con due gruppi, chi va con John e Jane e chi sta nella gilda, e una pagina per ognuno. Chi vende la bacheca lo dice `R.inVendita`; chi arriva più avanti (`dopo` in `personaggi`) è un posto chiuso con la sagoma. Gli otto arrivati con il carro vuoto (`R.inAttesa`) sono sagome con scritto che si trovano dal carro, e toccandole si apre la loro pagina del registro.

Una pagina sola (`squadra.js`) per la squadra della storia, per quella della gilda, per tutte e due dove ne servono due e per quelle miste della Stampede. Si apre dalla torre, dal cimitero, dalla sede della gilda e dalla fossa, e ha tre parti.

- Membri: di tutti, insieme, ruolo e statistiche. In verde chi si combina con quello che si guarda. Accanto al titolo si legge se mancano healer o tank.
- Combinazioni: quelle attive con chi c'è, e sotto quelle che si avrebbero con qualcun altro, con il nome di chi manca o la zona da finire.
- Ulti: di ogni membro tutte quelle che ha, una accanto all'altra. In verde quella che porta. John e Jane insieme hanno una riga in due; chi dei due è in un gruppo senza l'altro ha la sua, da quando quelle ulti si aprono (`R.daSoloIn`).
- Toccare una casella serve solo a leggerla, nel riquadro fermo di lato (sotto in verticale). A cambiare qualcosa è sempre il pulsante, o Spazio. A squadra piena il pulsante chiede chi resta a casa, e finché non lo si dice si può annullare.
- Tasti: 1, 2 e 3 cambiano parte, le frecce la casella. Con il controller i due grilletti cambiano parte.
- Dove i posti sono contati (`posti` in una regione: Pozzo e Casa) la pagina sceglie solo per lì, `diStoria(regione)`, e la squadra grande non cambia. In cima ai membri una riga dice in quanti si va e perché, `squadra.posti` in `testi.js`: una zona nuova con `posti` vuole la sua. Dove servono due squadre e la gilda ha più gente dei posti, si scambia chi viene anche lì; se i posti bastano per tutti viene tutta.
- Quanti posti, chi c'è e chi si propone lo dicono sempre le regole: `R.partyMassimo`, `R.postiCompagni`, `R.squadra`, `R.squadraPiena`, `R.postoLibero` e `R.squadraGilda` vogliono la regione in fondo. Le scelte stanno in `progressi.scelte`, per numero di posti: zone con gli stessi posti hanno la stessa scelta.
- Che cosa si può fare in una squadra lo dice la sua "formazione" (`diStoria`, `diGilda`, `diStampede`): gruppi, chi resta fuori e il pulsante di ognuno. Un modo di giocare con una squadra sua ne vuole una nuova, da passare a `paginaSquadra`.
- Le combinazioni le trova `R.combinazioni`: ulti in coppia, sinergie e reazioni da sole, quelle tra mosse da `combinazioni` in `DATI`. Una nuova tra mosse vuole la sua voce lì e nome e testo in `grafica.combinazioni`, dentro `testi.js`. Un ruolo nuovo vuole i suoi in `squadra.ruoli`.
- `node --test prove/squadra.js` apre ogni parte per ogni squadra, in sette misure e due lingue: un nome troppo lungo per la sua casella la fa fallire.

### Le squadre salvate

La quarta parte della pagina (`salvate.js`). Si tengono pronte fino a 6 squadre per elenco (`squadreSalvate` in `DATI`), con elenchi separati per la storia, la gilda e la Stampede. Una squadra salvata tiene chi c'è e con quali ulti; il gear no, perché è addosso alle persone. Ogni casella ha il suo pulsante, quindi una squadra va in campo con un tocco solo; toccando il resto si leggono le ulti di ognuno, e da lì si cambia nome, si sovrascrive e si elimina, con un secondo tocco di conferma. Quella uguale alla squadra di adesso è segnata "In campo".

Le regole (`squadraAdesso`, `salvaSquadra`, `mancaSalvata`, `richiamaSquadra`) mettono in campo una squadra intera o non cambiano niente, e dicono perché: qualcuno che non c'è, posti che non bastano (anche per le squadre della Stampede e della gilda salvate quando erano da sei), due con lo stesso ruolo, uno in tutte e due le squadre, una ulti bloccata. Stanno in `progressi.salvate`: una voce rovinata si butta senza perdere il resto. Prove: `prove/salvate.js`.

## La scelta del buff

Dopo quasi ogni piano (`buff.js`). Ogni carta dice che cosa fa il buff, di che categoria è, chi aiuta nella squadra (gli altri ritratti sono spenti) e con quali buff già presi si combina. Sotto ci sono la vita recuperata da ognuno, chi è rimasto a terra e quando si rialza, e il pulsante per rileggere i buff che si hanno, che poi riporta alla scelta.

- Chi aiuta e che cosa si combina stanno in `legamiBuff`, dentro `DATI`, e li leggono `R.aiutati` e `R.combinati`: non cambiano niente nello scontro. Un buff nuovo che non c'è aiuta il personaggio del suo `per`, o tutti, e non si combina con niente.
- Un buff nuovo vuole la sua icona in `buff.icone`, dentro `aspetto.js`. Due che possono capitare nella stessa run non devono avere la stessa: lo dice `node --test prove/buff.js`, che controlla anche che ogni testo stia nella sua carta.
- Per scegliere un buff in un altro momento basta `sceltaBuff(f, p, ids, scegli)`, che disegna le carte di un elenco qualsiasi.
- Solo con `restanoGiu` acceso nei dati (adesso è spento), prima del guardiano, se qualcuno è a terra (`R.puoRialzare`), sotto ai buff c'è una carta larga (`cartaLarga`) per rialzare i caduti al posto di un buff. Se la strada presa dava oro, al posto dei buff c'è l'oro. Lo stato che ne resta è `intoccabile`: la prima mossa nemica che colpisce chi ce l'ha non fa niente. Prova: `node --test prove/rialzo-pagine.js`.
- Alla misura più piccola in orizzontale, se la pagina non ci sta, si stringe da sola: un solo buff combinato per carta, poi "+2".

## Il Mezzanino

I disegni sono in `strumenti/disegna-mezzanino.js` e `disegna-mezzanino-sfondi.js`, chiamati in fondo a `disegna.js`. L'Entità parte dalla figura del Portinaio: se cambia lui, cambia anche lei.

- Animazioni in più, oltre alle quattro di tutti: `prende` (`entita`: allunga il braccio, e `presa` è il punto del fotogramma in cui si chiude la mano), `chiama` (`guardarobiera`), e per `corrottoLui` e `corrottoLei` `inginocchia`, `inGinocchio` (si ripete), `siRialza`, `spezza` (finisce con i colori veri di chi è tornato) e `apre`.
- Il segno di una mossa da finire è in `ASPETTO.aperture`: `forte` è uno scudo spaccato e rosso, `leggera` un cerchio aperto e celeste con una piuma. La forma basta anche senza colori. `effetto` è il segno grande sopra al nemico, `icona` il suo riquadro in `aperture-icone.png`.
- Nella stanza i nemici sono girati, nel bestiario no: le cifre che hanno addosso si disegnano allo specchio, o si scelgono uguali da tutte e due le parti (88).
- Scene e regola in campo stanno in `mezzanino.js`: `Buca` (la buca del rapimento e la mano), il segno di chi va colpito, la targa in alto, gli eventi `ev_apertura`, `ev_chiusa`, `ev_lasciata`, `ev_spezza` e il `ritorno`. Di chi manca parlano `progressi.rapito` e poi `progressi.liberato`: i testi usano `{lui}` e `{lei}`, mai un nome scritto a mano.
- Le scene sono `quiete`, `rapimento`, `solo`, l'ingresso nella zona e `ritorno`, che si vede prima del villaggio. Le controlla `prove/mezzanino-pagine.js`, in due lingue e quattro formati, con John e con Jane.
- Contro l'Entità la musica è il tema a due voci della cima con una voce sola: dove dovrebbe rispondere l'altra c'è un vuoto, e non va riempito.

## La scelta della strada

Nell'Osservatorio, dopo ogni piano, si sceglie da dove passare per il prossimo (`percorso` in `schermate.js`): sulla carta ci sono il premio e i nemici che aspettano. Prima di guardiano e riposo la strada è una sola, e la schermata compare solo se il piano appena vinto dava oro. Le icone dei premi sono in `strade`, dentro `aspetto.js`; il resto lo decidono le regole (`strade` in `DATI`), quindi un'altra zona può averle senza toccare la grafica.

Nel Teatro chi è in posa sta sotto a un riflettore (`inPosa` in `stanza.js`), e prima di toccarlo si legge il danno del contrattacco sopra a chi colpirebbe. Il camerino è una finestra (`camerino` in `schermate.js`) che si apre dai buff e dal riposo prima dei piani 4, 7 e 10; la stessa scelta degli effetti dei critici è dal fabbro. Finito il Teatro il villaggio sale ancora di un livello (`mappa-borgo-5.png`).

Il Pozzo è di notte: `ambienti.pozzo` e `ambienti.pozzoFondo` in `aspetto.js` hanno solo le luci delle candele e dell'oro, e `senzaFiamma` toglie la torcia dove nessun muro la regge.

La Casa sta in `casa.js`: le pagine dei due lati, delle porte, di ciò che si dimentica, delle armi e di chi si riporta a casa, e la targa del Bivio in alto. Gli sfondi `casa1`, `casa2` e `casa3` sono gli stessi con una parte delle finestre spente: quale si vede lo decide `arreda` in `partita.js`. Chi si riporta a casa ricompare al villaggio con `torna` in `mappe.js`, e chi lo aspettava ha frasi nuove in `dopo`, in `testi.js`. Lì le ombre non hanno niente di strano: è la copia di un villaggio perfetto.

La cima sta in `cima.js`: la pagina «chi paga», che si apre a ogni round contro il Portinaio e la Torre, e tutto ciò che si vede di quella regola in campo.

- Ogni scheda dice quante volte ha già pagato, se è di turno o di quanto crescono i colpi, quanti colpi e quanto danno le arriverebbero in tutto il round se nessuno facesse niente, e se può cadere. In cima alla pagina ci sono le mosse in arrivo, in ordine. I conti li fanno le regole (`R.contoPaga`, `R.azioniRound`, `R.avanzoCon`), qui si scrivono soltanto. Con «Guarda il campo» si chiude la pagina e si leggono intenzioni e turni. Quando si paga in due il primo tocco segna, il secondo conferma.
- In campo chi paga ha una targa ai piedi, d'oro o rossa se non toccava a quella persona, e nella sua scheda c'è quante volte ha pagato. La targa in alto (tasto D) riapre la pagina, solo per leggere. Auto sceglie con `R.pagaAutomatica`.
- La Torre annuncia ogni barra: le frasi sono `barra1`, `barra2` e `barra3` di `grafica.cima`.

I finali stanno in `finale.js`. Quali ci sono lo dice `DATI.finali`.

- L'ultimo pianerottolo si racconta una volta, prima del riposo. L'offerta della Torre si apre invece del villaggio finché non si è risposto, anche dopo aver chiuso la pagina: le due cose passano da `daRaccontare`. La scelta si salva subito, prima che cominci la scena.
- Le scene usano il riquadro di `introduzione.js`. Si parla in cima, e il quadro a tutto schermo arriva con la prima voce `narra`, cioè quando non parla più nessuno. «Pago io» ha due testi e due quadri: resta chi si è scelto di essere (`chi`), torna a casa l'altra persona (`altro`).
- Chi non è la guida può essere stato tenuto da parte dal Portinaio, in una sezione prima della cima. Solo se quella sezione è stata finita ci sono battute in più: una scena al Portinaio, e qualche frase in mezzo al pianerottolo, a «Pago io» e a «A metà». L'id della sezione sta in un posto solo, `ASPETTO.finale.trattenuto.regione`; accanto c'è chi parla, e i testi sono in `grafica.finale.trattenuto`, secondo chi era stato preso. Chi era lo dice `trattenuto()` in `finale.js`.
- Un finale nuovo vuole: la voce in `DATI.finali`; voci, icona e segno nel borgo in `ASPETTO.finale`; il quadro in `ASPETTO.finali`; in `testi.js`, dentro `grafica.finale`, le battute e poi `nomi`, `scelte`, `paganti`, `gente` e `cartelli`. Per toglierne uno basta la voce in `DATI.finali`. `node --test prove/cima-pagine.js` dice che cosa manca.
- Quelli già visti si rivedono da Menu, alla voce Finali. Degli altri non si dice il nome.
- Il borgo segue l'ultimo scelto (`progressi.finale`): frasi in `gente`, cartelli in `cartelli`, e un dettaglio disegnato con i rettangoli di `ASPETTO.finale.borgo`. Dopo «Pago io» la porta di casa è aperta e accanto ci sono stivali nuovi; dopo «Un tetto e un paio di stivali» il tetto è rifatto e davanti alla torre c'è un paio di stivali vecchi; dopo «A metà» la torre è spenta, nel borgo e nel titolo (`spenta` in `ASPETTO.titolo`).

Nel Tribunale le ombre vanno verso le finestre, non dalla parte opposta: è un indizio della trama, disegnato negli sfondi, e non va corretto. Lo stesso vale per lo schienale con la targhetta vuota. Due effetti cadono sui bersagli come `cipria`: `dito` e `sigillo`, da usare come `segno` in `mosse`.

## La fine della run

Torre, Sotterranei e ombre hanno la stessa pagina (`fine.js`): com'è andata, il colpo più forte di tutta la run, i danni di ognuno, i buff presi e che cosa si riporta a casa. Colpo, danni e livelli li tiene `R.conta` in `stato.primato`, che resta nel salvataggio e, se è rovinato, si butta senza perdere la run. «Ripeti» (R, o il pulsante dell'ulti) ricomincia la stessa cosa dalla porta di sempre: dal guardiano, se lo si è superato, altrimenti dal piano 1. Non c'è se il villaggio ha novità, dopo una prima vittoria o se in Casa c'è qualcuno da riportare. Saggio, sfida, lezioni e Stampede hanno la loro pagina. Misure in `ASPETTO.fine`, testi in `grafica.fine`, prove in `prove/fine.js`.

## La scena di fine run

Prima delle pagine di fine scontro e di fine run c'è una scena (`epilogo.js`), chiamata da `ciclo` in `partita.js`. Quando comincia, guadagni e premi sono già salvati.

- **Vittoria**, solo quando si finisce una zona: entrano due bande nere, la stanza reagisce a modo suo e poi c'è la foto di gruppo con il titolo. Con due squadre ci sono tutte e due. Ogni zona ha la sua scena in `TRIONFI`: le prime sei in `trionfi.js`, le altre in `trionfi-alti.js`. Una zona nuova vuole la sua voce, con i quattro colori della foto (`tinte`) e la `scena`, che finisce entro 2600 ms; senza, usa `comune`. Sotto al titolo si legge che il boss non si rialza: dove non è vero la frase sta in `grafica.epilogo.zone`.
- **Sconfitta**, ovunque cada tutta la squadra: torre, Sotterranei, Vena, ombre, Stampede, saggio e sfida. Le luci si spengono una alla volta, chi resta in piedi diventa una sagoma e il buio si chiude attorno all'ultimo caduto. Il titolo è lo stesso della pagina che viene dopo.
- Un tocco, Invio, Spazio, Esc o il controller la saltano, ma non nel primo mezzo secondo. Se cambia il formato si passa subito alla pagina.
- Misure e tempi in `ASPETTO.epilogo`, testi in `grafica.epilogo`, prove in `prove/epilogo.js`.

## Il bestiario

Dal Menu del villaggio, o dal menu di pausa di uno scontro, si apre l'elenco di tutti i nemici (`bestiario.js`): una tab per ogni zona aperta e una per gli animali che stanno ovunque. Chi non si è mai incontrato è una sagoma grigia. Di chi si è incontrato si leggono nome, tipo e zona; dopo averlo battuto una volta anche vita, attacco, velocità, difesa, resistenze, particolarità e tutte le mosse, divise per fase o barra di vita. I numeri sono quelli della prima volta: nelle zone già finite i nemici seguono la squadra.

Contano torre, Sotterranei, cimitero, prova della strega e Stampede; lezioni, saggio e sfida no. Chi viene evocato si incontra, ma batterlo non conta. Il conto sta in `progressi.bestiario` e nella run: `volte` per ogni tipo, `almeno` per chi si è battuto prima che il bestiario ci fosse. Numeri e parole vengono da `DATI` e dai testi dello scontro, quindi un nemico nuovo ci entra da solo; se ha una regola che non sta nella legenda serve una riga in `grafica.bestiario.particolari`. Prove: `prove/bestiario.js`.

## L'elenco delle quest

Dal Menu del villaggio, o dal menu di pausa di uno scontro, si apre l'elenco di ciò che c'è da fare: le zone della torre sono la storia, i posti del villaggio con i loro upgrade e tutto il resto sono secondarie. Una parte per quelle da fare, con in fondo a ogni gruppo quelle che per ora aspettano, e una per quelle finite. Di quella scelta si leggono i passi, a che punto si è, dove andare e che cosa si guadagna, e la si può seguire. Il quadretto d'oro segna quelle arrivate o andate avanti dall'ultima volta che si è aperto l'elenco.

Nessuna quest ha uno stato suo: `elenco-quest.js` le ricava ogni volta dai progressi e dalle scene già viste, quindi valgono anche per chi giocava già. Si salvano solo quale si segue e quali si sono lette. Di ciò che non si conosce ancora non se ne parla: una quest non c'è finché non comincia, e un passo `nascosto` si legge solo quando tocca a lui.

Una quest nuova è una voce in `VOCI`, con i campi spiegati in cima al file, una icona in `ASPETTO.quest.icone` e le sue parole in `grafica.elencoQuest.voci` di `testi.js`, in inglese e in italiano. Se porta in un posto nuovo serve anche una riga in `grafica.elencoQuest.dove`. Una zona nuova della torre ci entra da sola. La pagina (`pagina-quest.js`) non va toccata: l'elenco scorre, e se nel riquadro non ci sta tutto prima si stringe la testata, poi i passi già fatti diventano una riga sola. Se una quest è troppo lunga anche così, lo dice la prova. Prove: `prove/elenco-quest.js` e `prove/pagina-quest.js`.

## Gli otto da riprendere

Il capogilda ha assunto otto persone, e il carro è arrivato senza. Dal registro (`ingaggi.js`) si va a riprenderle due alla volta, in qualunque ordine, e trovate tutte si affronta il Caporale con due di loro, tre se John o Jane non c'è. Quali capitoli ci sono, i piani e il premio stanno in `DATI.ingaggi`; chi parla nelle scene d'ingresso in `ASPETTO.ingaggi`; i dialoghi in `grafica.ingaggi.ingressi` e nelle scene `carro`, `trovati…`, `caporale` e `fineRapporto` di `testi.js`. Ogni scena in cui parlano John e Jane ha anche la versione per uno solo, in `sole.scene` o in `ingressiSoli`.

La regola è il cottimo: a ogni round si vuole un numero esatto di mosse su chi comanda. La targa in alto dice quante ne ha avute, il numero del round dopo quando si può sapere, e una tacca rossa per ogni errore; toccandola si legge la regola con i suoi numeri. Mentre si anima la portano avanti `ev_cottimo`, `ev_consegnato` ed `ev_cottimoSbagliato`. Prove: `prove/ingaggi-pagine.js`; le regole in `prove/ingaggi.js`.

## Musica ed effetti

Nessun file audio: brani ed effetti sono scritti a numeri e note, e il gioco li suona da solo in stile chiptune.

- Ogni sezione ha il suo brano: titolo, borgo, casa blu, casetta, negozio, fabbro, cimitero, miniera della Vena, skill tree, porta della torre, prima scena di una zona, scontri e boss di ogni zona, riposo, Sotterranei, vittoria e sconfitta. Il tema dei guardiani è uno, suonato in modo diverso in ogni zona. Quale va dove lo dice `SCALETTA`, in fondo a `brani.js`.
- Mentre si sceglie un buff lo scontro si sente ancora, attutito.
- La musica del borgo perde uno strumento ogni due regioni finite, come dice il documento di design: `varianti` di `borgo`.
- `minore` in un brano scritto in maggiore è la sua tonica: terza e sesta scendono di un semitono, in melodia e accordi, e il brano suona in minore.
- Il volume di musica ed effetti è nelle Impostazioni, nel Menu e nella pausa: una barra per uno da trascinare, da 0 a 100 di 5 in 5 (`Foglio.regolatore`, misure in `ASPETTO.regolatore`). Con il controller la cambiano sinistra e destra. La nota sul titolo e nella pagina dei buff presi spegne tutto, come il tasto 0. La scelta resta nel browser, fuori dal salvataggio.
- Il browser fa partire il suono solo dopo il primo tocco o tasto.

Come si scrivono le note è spiegato in cima a `brani.js`, come si descrive un effetto dentro `strati` in `sintesi.js`. Una zona nuova vuole la sua voce in `SCALETTA` con il brano degli scontri e quello del boss; un evento nuovo dello scontro vuole il suo effetto in `EVENTI`, dentro `effetti.js`.

## Salvataggi

- Il testo salvato è lo stesso del prototipo, quindi un file creato con "Salva su file" passa da una versione all'altra.
- Nel browser questa versione usa una chiave sua, `wtvr-next-floor-grafica`. La prima volta copia i progressi del prototipo, se li trova, e quelli originali non li modifica mai.
- Da quel momento i due salvataggi nel browser sono separati.
- L'autosave su Google Drive è nel Menu, solo quando il gioco è aperto dal sito. Usa lo stesso file del prototipo; se qui e su Drive ci sono salvataggi diversi si sceglie quale tenere.

| File | Cosa contiene |
| --- | --- |
| `aspetto.js` | Sprite, posizioni, luci, colori: quasi tutto ciò che si ritocca |
| `testi.js` | I pochi testi nuovi, aggiunti a `TESTI` in inglese e italiano |
| `mappe.js` | Borgo, negozio, emporio, case e miniera dei nani, con la Vena: terreno, oggetti, abitanti, porte e luci |
| `borgo.js` | Camminare, parlare, entrare nelle case |
| `titolo.js` | Il disegno animato della schermata del titolo |
| `dintorni.js` | Ciò che sta attorno al paese nella schermata del titolo: gilda, cimitero, casa della strega, campi e boschi |
| `torre.js` | La torre accanto alla scelta della zona |
| `glossario.js` | Parole sottolineate e loro spiegazione; quali sono lo dice `glossario` in `testi.js`. "Energia" e "ulti" parlano di chi si sta leggendo: chi scrive un testo passa `chi` a `Glossario.segna`, o alla `carta`, e i numeri vengono da `R.valoriEnergia`. Un modo nuovo di caricare una ulti va aggiunto lì e tra le frasi di `energia` |
| `vita.js` | Ciò che si muove da solo nel borgo: acqua, fumo, lucciole, foglie |
| `introduzione.js` | La scena del primo ingresso in una zona, e il riquadro in cui si leggono pianerottolo e finali |
| `cima.js` | Chi paga a ogni round nella cima: pagina, targhe e segni |
| `finale.js` | L'ultimo pianerottolo, l'offerta della Torre, i finali, i titoli e la pagina per rivederli |
| `parata.js` | La barra con cui l'Assassino para i colpi, e con cui chiunque si difende da un contrattacco |
| `carte.js` | Le mosse girate e mescolate come carte da gioco dall'Impresario: tempi e colori in `carte` di `aspetto.js` |
| `qte.js` | Il richiamo di lato dopo aver toccato una ulti |
| `vestiti.js` | Mette addosso ai personaggi il gear che portano |
| `regia.js` | Gli attrezzi per le scene d'attacco: forme piene, tagli, fendenti, onde, fondali, presentazioni, fermi immagine |
| `coreografie.js` | Le scene delle ulti, una per ognuna in `ULTI` |
| `mosse.js` | Le scene delle skill in `MOSSE`, e quelle di ogni modo di attaccare in `MODI` |
| `quest.js` | Il capogilda in bancarotta che ferma alla zona 8 chi non ha la gilda, e la quest di Juan nel borgo: l'annuncio con la sagoma, l'indizio del capogilda, il passante e la moneta. Aggiunto a `Borgo`, va caricato dopo `borgo.js` |
| `becchino.js` | La quest del becchino: indizi, scavo, la sua ombra e la sua pietra. Aggiunto a `Borgo`, va caricato dopo `borgo.js` |
| `carro.js` | Il carro degli otto assunti: chi scende, chi torna e che cosa dicono. Aggiunto a `Borgo`, va caricato dopo `quest.js` |
| `ingaggi.js` | Il registro delle consegne, le scene d'ingresso, la targa del cottimo e la fine. Aggiunto a `Schermate` e a `Partita` |
| `segui-quest.js` | La quest seguita nel villaggio: il riquadro in alto, il punto esclamativo su dove si va, la freccia sul bordo, l'icona quando non se ne segue nessuna. Aggiunto a `Borgo`, va caricato dopo `becchino.js` |
| `luoghi.js` | I luoghi d'interesse per la mappa: quali ci sono, dove stanno, dove si è, e la camminata fino a quello scelto. Aggiunto a `Borgo`, va caricato dopo `segui-quest.js` |
| `coreografie-gilda.js` | Le ulti e le skill dei sei della gilda, aggiunte a `ULTI` e `MOSSE`. Va caricato dopo `mosse.js` |
| `coreografie-alternative.js` | Le ulti che si aprono dopo, di tutti, aggiunte a `ULTI`, con i loro fondali. Va caricato dopo `coreografie-gilda.js` |
| `coreografie-insieme.js` | Le ulti di due compagni, aggiunte a `ULTI`: la scena riceve tutti e due. Va caricato dopo `coreografie-alternative.js` |
| `coreografie-sole.js` | Le ulti di John o di Jane quando l'altro è stato rapito, aggiunte a `ULTI`, con i loro fondali. `assente` disegna la sagoma vuota di chi manca. C'è anche `MOSSE.prosegue`, le frecce dopo la prima di Una dopo l'altra. Va caricato dopo `coreografie-insieme.js` |
| `coreografie-storia-nuovi.js` | Ulti e skill dei quattro che si comprano per la storia (Gualtiero, Ettore, Ivo e Zaira), con le due ulti in due. I suoi attrezzi, come `tarocco`, `chiave` e `mannaia`, valgono solo lì |
| `coreografie-gilda-nuovi.js` | Le ulti e le skill di Cesira, Linda, Nilo e Zeno, anche in due, aggiunte a `ULTI` e `MOSSE`, con i loro fondali (il forno, il lavatoio, sott'acqua, la festa). Le bolle e l'impasto servono anche a `partita.js`. Va caricato dopo `coreografie-alternative.js` |
| `luci.js` | La mappa delle luci a gradini |
| `stanza.js` | Sfondo, personaggi, animazioni, effetti |
| `mattoni.js` | Scritte, riquadri, icone e barre, usati da pannello e schermate |
| `pannello.js` | Interfaccia dello scontro: le zone che si toccano e l'ordine in cui si disegna |
| `scontro/` | I suoi pezzi, aggiunti a `Pannello`: `posti`, `turni`, `testata`, `etichette`, `squadra`, `comandi`, `insieme` (le targhe delle ulti di due compagni), `intenzioni`, `targhe`; `totale` è il danno in alto a destra |
| `resoconto.js` | Il riepilogo a fine scontro |
| `epilogo.js`, `trionfi.js`, `trionfi-alti.js` | La scena di vittoria di una zona e quella di sconfitta |
| `fine.js` | La fine della run e «Ripeti» |
| `bestiario.js` | Il bestiario |
| `elenco-quest.js` | Quali quest ci sono, a che punto si è, dove si va e quale si segue. Non disegna niente |
| `pagina-quest.js` | La pagina delle quest: elenco, passi e il pulsante per seguirne una. Va caricato dopo `bestiario.js` |
| `pagina-mappa.js` | La pagina della mappa che si apre con M: le aree, i luoghi e il pulsante per andarci |
| `quadro-mappa.js` | Il disegno di un'area dentro a un riquadro: il disegno vero della mappa in piccolo, con i luoghi, chi gioca e la quest. Lo usa la pagina della mappa |
| `mappina.js` | La mappa in piccolo nell'angolo del villaggio. Aggiunto a `Borgo`, va caricato dopo `luoghi.js` |
| `schermate.js` | Pulsanti del titolo, menu, skill tree, tab dei personaggi e le altre pagine |
| `negozio.js` | Il negozio: il gear di ognuno, con il pezzo scelto in un riquadro fermo |
| `bottega.js` | La sala d'armi: le ulti condivise da comprare, il loro skill tree e il gear per le ulti. Va caricato dopo `negozio.js` |
| `scheda.js` | La scheda di un personaggio: statistiche e gear, abilità, ulti |
| `squadra.js` | La squadra: membri, combinazioni e ulti di tutti |
| `salvate.js` | Le squadre salvate |
| `brani.js` | Le note di ogni brano, gli strumenti e dove va ogni brano |
| `effetti.js` | Percussioni ed effetti sonori, e quale suona a ogni evento |
| `sintesi.js` | Dalle note al suono, senza toccare la pagina |
| `musica.js` | Volumi, cambio di brano, effetti |
| `salvataggio.js` | Progressi nel browser e su file |
| `stati.js`, `legenda.js` | Che stati ha addosso ognuno, e la legenda delle loro icone |
| `controller.js` | Giocare con un gamepad: lettura dei tasti, cursore, tasti da cambiare; lo scontro da tastiera |
| `suggerimenti.js` | Il tasto da premere accanto a ogni pulsante |
| `scuola.js`, `testi-scuola.js` | Il tutorial al piano terra della torre, e la Guida: il foglio che spiega durante uno scontro e accende ciò di cui parla |
| `consigli.js`, `testi-consigli.js` | I consigli: la prima volta che una meccanica compare in uno scontro, la Guida la spiega. Uno nuovo è una voce di `VOCI_CONSIGLI` e una nei testi, e la sua situazione in `prove/consigli.js` |
| `prova.js` | `?prova`: entrare subito nel Castello con l'Assassino, senza toccare i salvataggi |
| `drive.js` | Autosave su Google Drive: quando salvare e quale salvataggio tenere |
| `partita.js` | Passa i comandi alle regole e ne mostra gli eventi |
| `index.html` | L'ordine degli script e la barra di caricamento |
| `avvio.js` | Avvia Phaser e adatta il gioco alla finestra |
| `disegni.js` | Apre i disegni e li dà a Phaser; quelli degli scontri li scarica dopo il titolo |
| `viaggio.js` | La squadra che cammina sopra alla barra quando si va da un posto all'altro |
| `generati/` | Copia automatica di regole e immagini: non si modifica a mano. Le regole sono senza commenti, che peserebbero e basta. `impronte.json` serve solo a `genera.js` |

## Dopo una modifica

Una pagina aperta con un doppio clic non può leggere altri file da sola, quindi regole e immagini vanno preparate prima. Serve Node, senza installare altro. Va rifatto quando cambia `prototipo/index.html`, un'immagine o un `foglio` in `aspetto.js`:

```
node grafica/strumenti/genera.js
node grafica/strumenti/genera.js --controlla         # dice solo se manca un aggiornamento
node grafica/strumenti/genera.js --unico gioco.html  # tutto in un file, comodo da mandare al telefono
```

In `generati/immagini.js` e `generati/immagini-torre.js` i PNG non sono quelli di `segnaposto/` e `asset/` così come sono: `genera.js` li riscrive in WebP senza perdite (`strumenti/webp.js`), con gli stessi identici pixel e molto meno peso. I browser lo leggono tutti dal 2020 (Safari 14). I livelli di un pezzo di gear e le tappe di una mappa si somigliano, quindi di molti c'è solo ciò che cambia, da disegnare sopra a un altro: la voce è `[quello sotto, ritocco]` invece di una stringa sola, e `Vestiti.immagini` tiene per ogni pezzo l'elenco di immagini da sovrapporre. Un PNG che non è RGBA a 8 bit, o con più di 256 colori, resta com'è.

Riscriverli tutti prende due o tre minuti, ma `genera.js` rifà solo quelli cambiati: li riconosce da `generati/impronte.json`. Se unendo due rami c'è un conflitto in `generati/`, si tengono i due file di immagini e `impronte.json` dello stesso ramo e si rilancia `genera.js`.

Un compagno nuovo vuole lo sprite in `unita`, il suo gear in `gear`, quello del borgo in `passi`, il posto nel titolo in `eroi` e le sue frasi in `compagni` dentro `testi.js`. Nella stanza non serve un posto: prende quello di chi non è venuto. Al villaggio gli serve un posto in più in `riserve`, dentro `mappe.js`, per quando resta a casa.

Una regione nuova vuole i suoi fogli in `sfondo`, la sua luce in `ambienti` e gli sprite dei nemici in `unita`, tutti in `aspetto.js`. Finché non ha i fogli in `sfondo` qui resta chiusa, anche se nel prototipo si gioca già. Il gioco è cupo ovunque (chiesto da Juan): ogni zona è di notte, con `buio` scuro, la torcia al centro e altre luci fisse in `luci`. `senzaFiamma` nasconde il disegno della torcia dove nessun muro la regge. `giorno` toglierebbe torcia e aloni, ma non lo usa più nessuna zona: `node --test prove/cupo.js` lo controlla.

I colori di sfondi, mappe e titolo si spengono quando si salvano (`strumenti/tinte.js`, chiamato da `salva`): nei file `disegna*.js` si continua a scrivere i colori pieni, e un disegno nuovo il cui nome comincia come quelli prende la stessa tinta. I personaggi restano come sono, così si leggono al buio.

I personaggi e gli sfondi li disegna `node grafica/strumenti/disegna.js`; il borgo e chi ci cammina `node grafica/strumenti/disegna-borgo.js`, da rifare quando cambia `mappe.js`; la schermata del titolo `node grafica/strumenti/disegna-titolo.js`. Per usare altri sprite: [asset/LEGGIMI.md](asset/LEGGIMI.md).

## Per le prove

`index.html?seme=5` ripete sempre la stessa run, `index.html?lingua=it` parte in italiano.

`index.html?prova` entra subito nel Castello di vetro con l'Assassino, la Sacerdotessa e tutto comprato; `?prova=pietra` porta il Guardiano di pietra, e così gli altri. `?prova=becchino` comincia dal villaggio con la sua quest da fare, e `?prova=becchino&ombra` davanti alle due pietre, con gli indizi già trovati. `?prova=ingaggi` comincia dal villaggio con il carro appena arrivato; con `&finale` mancano solo il colloquio e il Caporale, con `&solo` uno dei due è stato rapito. Resta solo in memoria: i salvataggi veri non vengono letti né toccati, e ricaricando si ricomincia.

Le lettere sono già disegnate in `lib/carattere.png`, con quanto avanza ognuna in `lib/carattere.json`: così sono uguali su ogni sistema (disegnate all'avvio, su Windows uscivano più spesse e attaccate). Se cambia il carattere o serve una lettera nuova: `node grafica/strumenti/carattere.js`, poi `genera.js`.
