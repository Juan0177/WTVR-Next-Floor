# WTVR: Next Floor

Tower roguelite a turni, single player, per browser: due amici d'infanzia scalano una torre piano dopo piano, combinando le loro skill e i buff scelti lungo la salita.

Si gioca in pixel art dal sito: https://juan0177.github.io/WTVR-Next-Floor/prototipo/index.html, che porta a `grafica/`. Il prototipo a schermate, da cui arrivano numeri, testi e regole, resta all'indirizzo con `?prototipo` in fondo.

Per ora ci sono un villaggio con negozio, equipaggiamento e skill tree, e sei regioni di 10 piani, con guardiano al 5, riposo al 9 e boss in due fasi al 10. Morendo si torna al villaggio con l'oro e l'essenza raccolti; battuto il guardiano si può ripartire dal piano 6 con i buff di quel momento. Dopo la prima vittoria contro il Re si unisce la Sacerdotessa, il primo compagno, e si apre la seconda regione: la Fucina, dove i nemici si scaldano a ogni turno e colpiscono sempre più forte. Da qui in poi si sale di livello, un personaggio e una skill alla volta: i personaggi sconfiggendo i nemici della torre, fino al livello massimo di ogni regione, o con le medaglie; le skill con le pergamene. La torre dà medaglie e pergamene solo la prima volta che si supera un piano, i Sotterranei sempre. Ogni regione finita porta in negozio armi e armature nuove. Dopo la prima vittoria contro il Colosso si uniscono il Guardiano di pietra, che attira i colpi su di sé e ne restituisce una parte, e il Fuochista, che copre i nemici di braci: fanno danni a ogni turno e chi le ha addosso colpisce più piano. In quattro si affronta la terza regione, l'Arena, dove il pubblico premia le combo e fischia chi ripete sempre la stessa mossa. Finita l'Arena riapre la fucina del paese, che tempra le armi e porta i critici fino al 70%, e si apre la quarta regione: il Castello di vetro, dove i nemici hanno addosso del vetro che solo i critici rompono. Con la prima vittoria contro la Campionessa si unisce anche la Gladiatrice, che colpisce fuori turno chi tocca il Guardiano di pietra. Dopo il Castello si apre la quinta regione, l'Osservatorio: gli scudi di luce dei nemici cedono solo a un'unica mossa enorme, il guardiano si cura se resta vivo con poca vita e il boss ha due barre, con il guardiano che torna in mezzo. Lì tra un piano e l'altro si sceglie la strada: ognuna ha i suoi nemici e il suo premio, un buff di una sola categoria (Forza, Fuoco, Difesa, Energia, Stelle) oppure solo oro. Battuta l'Astronoma si unisce l'Assassino, che prende i colpi al posto di un altro e li para fermando una barra. La squadra è di quattro al massimo, e di cinque da quando si è finito il Castello: John e Jane ci sono sempre, gli altri posti si scelgono prima di ogni run, già dall'Arena, e chi resta fuori aspetta al villaggio. Dall'Osservatorio in poi anche i nemici arrivano in gruppi più grandi, fino a quattro. La sesta regione è il Teatro: il cerone si attacca al party a strati e toglie vita a ogni turno, chi si mette in posa contrattacca la prima mossa che gli fa danno e ci si difende fermando una barra, e molti nemici hanno più barre di vita. Il boss ne ha tre, non si può ritardare e si prende lui i turni che il party fa anticipare. Da qui il fabbro cambia gratis l'effetto dei critici di ognuno, e nel camerino lo si può fare anche a metà run. La visione completa è nel [documento di design](<Tower roguelite documento di design (1).md>).

Battuto il primo guardiano aprono i Sotterranei, sotto la torre: ondate senza buff contro i nemici dell'ultima zona esplorata, a partire da quelli del piano 1. A ogni ondata vinta si sceglie se uscire con il bottino, oro, medaglie e pergamene, o raddoppiarlo con la prossima, sempre più dura; chi cade lo perde tutto. Ogni 5 ondate tra i nemici c'è un miniboss: i guardiani della torre in ordine, dalla Cripta in poi, e finiti quelli si ricomincia. Se il prossimo non è ancora stato battuto nella torre, i Sotterranei finiscono lì e si esce con il bottino. Lì non c'è essenza.

Finita la Fucina apre il cimitero: una tomba per ogni guardiano e boss, chiusa finché non lo si batte nella torre. In una tomba aperta si affronta la sua ombra: stesse mosse, da sola e senza buff, con la forza misurata sulla squadra che la sfida (gear, livelli e skill tree). Dà solo essenza, di più la prima volta; perdere non costa nulla.

Finito il Castello di vetro, nel cimitero si accende la casa della strega. Ogni personaggio ha tre tratti nascosti, da svegliare in ordine: valgono finché lui è in piedi, e il primo di Clara la fa diventare anche una che indebolisce i nemici. Prima bisogna superare la sua prova: Re della Cripta e Colosso insieme, misurati sulla squadra. Ha tre difficoltà, da vincere una volta sola e in ordine, e ognuna permette di svegliare solo i tratti del suo livello: la prima si apre finito il Castello, la seconda finita la regione 7, la terza finita la 9. Finché quelle regioni non ci sono si arriva a un tratto a testa. Si pagano in lacrime, che lascia solo l'ombra del boss che ha portato quel personaggio (per John e Jane la Regina di vetro). Al primo incontro la strega ne regala abbastanza per un tratto di John e uno di Jane; si possono riaddormentare gratis.

John e Jane condividono la ulti: all'inizio è Fuoco incrociato, poi nello skill tree se ne aprono altre tre, una per zona, e prima di ogni run se ne sceglie una sola. Ogni compagno ha invece la sua, che carica con la propria energia: Alba per la Sacerdotessa (rialza anche chi è caduto, una volta sola a testa per scontro), Frana per il Guardiano di pietra, Tocca a me per la Gladiatrice, Divampa per il Fuochista.

## Come avviarlo

Scarica il repo e apri `prototipo/index.html` con un browser. Non serve installare nulla. Si parte dal villaggio. La prima volta che si entra nella torre si sceglie il protagonista, leggendo i kit, e si possono cambiare i nomi (John e Jane se restano vuoti). Il gioco parte in inglese; dal selettore in alto si passa all'italiano, e la scelta resta.

I progressi si salvano da soli nel browser. Anche la run in corso: chiudendo la pagina, la si riprende dal villaggio nel punto in cui era.

Finita la seconda regione il villaggio cresce e il negozio vende il terzo livello di armi e armature. Ogni pezzo si potenzia un livello alla volta, senza saltarne; i livelli superati da quelli della zona nuova costano la metà (`scontoSuperati` in `generali`).

Dal villaggio si possono anche salvare i progressi in un file e ricaricarli, per tenerli su Google Drive o portarli su un altro dispositivo. Il file contiene lo stesso testo salvato dal browser.

## Autosave su Google Drive

Compare solo se in cima a `prototipo/index.html` è compilato `GOOGLE_ID_CLIENT` e se il gioco è aperto da un indirizzo https. Serve un ID client OAuth di tipo "Applicazione web", con l'indirizzo del sito tra le origini JavaScript autorizzate, l'API di Google Drive attiva e l'ambito `drive.appdata`. L'ID client è pubblico; il client secret non serve e non va mai messo nel codice.

Il gioco salva in una cartella di Drive riservata a sé, che non compare tra i file del giocatore. L'accesso di Google dura circa un'ora: poi l'autosave su Drive si mette in pausa finché non si tocca "Ricollega Google Drive". Quello nel browser continua sempre.

## Versione in pixel art

In `grafica/index.html` c'è tutto il gioco in pixel art, fatto con Phaser e con le stesse regole del prototipo. È la versione che si apre dal sito: la prima volta riprende i progressi e il collegamento a Google Drive del prototipo. Dopo una modifica al prototipo va rilanciato `node grafica/strumenti/genera.js`, altrimenti sul sito non arriva. Come funziona e come si cambiano gli sprite: [grafica/README.md](grafica/README.md).

## Dove sono i numeri da ritoccare

Sono tutti nell'oggetto `DATI`, all'inizio di `prototipo/index.html`:

| Cosa | Dove |
| --- | --- |
| Punti abilità, energia, Intesa, critico, recupero tra i piani, Furia, quanti si entra nella torre (`partyMassimo`, e `squadraGrande` per il quinto posto) | `generali` |
| Vita, attacco e velocità di John, Jane, della Sacerdotessa, del Guardiano di pietra, della Gladiatrice, del Fuochista e dell'Assassino | `personaggi` |
| Danni, costi ed effetti delle skill | `skill` e `passive` |
| Danno, effetti e costo in energia delle ulti: Fuoco incrociato, Tempesta d'acciaio, Schiena contro schiena e Ora o mai più di John e Jane, Alba della Sacerdotessa, Frana del Guardiano di pietra, Tocca a me della Gladiatrice, Divampa del Fuochista | `ulti`, e `energiaPropria` in `generali` per quanto si caricano le ultime quattro |
| Il conto, la ulti dell'Assassino: danni per ogni 1% di vita persa dalla squadra, minimo per usarla, tetto | `ilConto` in `ulti`; chi alza il cambio o toglie il tetto è in `nodi` |
| Parata: velocità della barra, larghezza del verde e del giallo, come si divide il colpo, quanto è bravo Auto | `parata` in `generali` |
| Braci del Fuochista: quante ne porta un nemico, quanto bruciano, quanto indeboliscono i colpi normali, contro tutti e forti di chi le ha addosso | `braci` in `generali`; quante ne accende ogni mossa è in `skill`, `passive` e `ulti` |
| Sinergie tra due compagni, che valgono solo se sono in squadra insieme: Pietra rovente (Guardiano di pietra e Fuochista) e Dietro la roccia (Guardiano di pietra e Assassino) | `sinergie` |
| Vita, attacco, velocità, mosse e seconda fase dei nemici | `nemici` e `azioniNemici` |
| Difesa dei nemici: parte di ogni danno che non passa. Sbilanciato non ne ha, maledetto ne ha meno. Resistenze: fuoco (fiamme e braci, sotto zero chi le teme) e ritardi | `difesa` e `resiste` in `nemici`; `tenacia` in `generali` per quanto vale ogni ritardo dopo il primo, `pattoSangue` in `tratti` per la maledizione |
| Gruppi di nemici che possono uscire a ogni piano e loro forza, oro dei piani | `regioni` |
| Quanto sono più forti i piani tra il guardiano e il boss, solo nella torre e non nei Sotterranei | `torre`, accanto ai gruppi di quel piano, in `regioni` |
| Strade a scelta tra un piano e l'altro: quante, quanto oro, che buff ci sono in ogni categoria | `strade`; le regioni che le hanno sono quelle con `strade: true` in `regioni` |
| Calore dei nemici della Fucina | `caloreDanno`, `caloreMassimo` e `incandescente` in `generali`, `scalda` in `nemici` |
| Favore del pubblico nell'Arena: quanto sale e scende, bonus, Ovazione | `favore` in `generali`, `pubblico` in `regioni` e `azioniNemici` |
| Vetro dei nemici del Castello: quanto ferma, quanto subisce chi resta senza, quanto fanno male le schegge che tornano (`rimbalzo`) | `corazza` in `generali`, `lastre` in `nemici`, `salda` e `rotte` in `azioniNemici` |
| Osservatorio: scudi di luce, quanto brucia la luce che torna (`riverbero`), sotto a quanta vita e fino a quanta si cura l'Orologiaio, barre di vita e trono dei boss | `cupola`, `riverbero`, `rinasce`, `barre` e `trono` in `nemici`, `rinascita` in `generali`, `cupola` in `azioniNemici` |
| Teatro: cerone, contrattacco di chi è in posa, chi non si può ritardare e chi ruba gli anticipi di turno | `cerone` e `contrattacco` in `generali`, `trucca`, `perStrato` e il tipo `posa` in `azioniNemici`, `contro`, `saldo` e `rubaTurni` in `nemici` |
| Morale: quanto danno fa in meno chi resta quando un compagno cade, per quanti turni e il massimo | `morale` in `generali` |
| Effetti dei critici: Ferita, Eco e Struccante, e prima di quali piani c'è il camerino | `effettiCritici`; `camerino` in `regioni` |
| Valori dei buff, dei buff rari e dei potenziamenti | `buff` |
| Sotterranei: da quando aprono, di quanto crescono i nemici a ogni ondata, ogni quante c'è un miniboss e quanto è forte rispetto a loro, bottino | `ondate`; l'oro della prima ondata è `oroOndata` in `regioni` |
| Cimitero: da quando apre, quanto dà ogni ombra, quanto è forte rispetto alla squadra | `cimitero` |
| Strega: dopo quale regione apre, prezzi in lacrime, quante ne dà ogni vittoria, quale ombra vale per John e Jane, i due boss della prova e quanto sono forti | `strega` |
| Tratti nascosti: di chi sono e quanto valgono | `tratti` |
| Oro ed essenza guadagnati | `guadagni` |
| Prezzi e statistiche del gear, compresi il cannone di vetro e i pezzi unici dei boss, e dopo quale regione arriva ogni livello | `gear` |
| Livelli dei personaggi: quanto fanno crescere, medaglie per salire, esperienza che danno i nemici della torre e quanta ne serve | `livelli` in `generali`; `livelloMassimo` e `fissi` (quanto valgono in più fuoco e buff) in `regioni` |
| Livelli delle skill: quanto fanno crescere, pergamene per salire, ogni quanti livelli del personaggio | `livelliSkill` in `generali` |
| Medaglie e pergamene: quante ne dà un piano la prima volta e la prima ondata dei Sotterranei, quanto valgono guardiano e boss | `materiali` in `regioni`, `materialiCapi` in `guadagni` |
| Tempra del fabbro: dopo quale regione riapre, prezzi, critico e danno dei critici; Sovratempra: prezzo e quanto danno critico dà ogni 1% di critico oltre il 100% | `forgia` |
| Costi ed effetti dello skill tree | `nodi` |
| Durata delle animazioni | `tempi` |

Il danno di un colpo è `attacco x molt`. I nomi e le descrizioni sono nell'oggetto `TESTI`, subito sotto. Salva il file e ricarica la pagina per provare le modifiche.

Se cambia la forma dei progressi salvati, va alzato `versioneSalvataggio` e aggiunto il passaggio in `conversioni` (e in `conversioniRun` per la run in corso), nelle `REGOLE`: così i salvataggi vecchi si convertono da soli. Quelli che non si riescono a leggere non si perdono: ne resta una copia nel browser.

## Prove e bilanciamento

Servono solo a chi modifica il gioco e richiedono Node.js:

- `node --test prove/regole.js prove/chierica.js prove/fucina.js prove/pietra.js prove/arena.js prove/livelli.js prove/ulti.js prove/condivise.js prove/forgia.js prove/castello.js prove/osservatorio.js prove/teatro.js prove/strade.js prove/gladiatrice.js prove/fuochista.js prove/assassino.js prove/nodi.js prove/carica.js prove/introduzioni.js prove/musica.js prove/torre.js prove/zona.js prove/tab.js prove/glossario.js prove/ondate.js prove/numeri.js prove/cimitero.js prove/riquadri.js prove/cinque.js prove/strega.js prove/tocco.js prove/legenda.js prove/morale.js prove/difese.js prove/pausa.js prove/elementi.js prove/gilda.js prove/nodi-gilda.js prove/coreografie.js` controlla mosse, ulti, nodi, gear, livelli, tempra del fabbro, buff, calore, favore del pubblico, vetro e scudi dei nemici, cerone, contrattacchi, effetti dei critici, barre di vita e trono dei boss, braci, negozio, scelta della squadra, ciclo delle run, intenzioni, salvataggio e scene d'ingresso nelle zone, torre con cui si sceglie la zona e pagina accanto con drop, regole e squadra, spiegazioni delle parole sottolineate, ondate dei Sotterranei, numeri grandi accorciati, musica ed effetti sonori, scritte dentro le schede dei personaggi, tratti nascosti della strega e la sua casa nel cimitero, nemico scelto dal tocco quando due si coprono, difesa e resistenze dei nemici, menu di pausa dello scontro, squadra della gilda con elementi, tracce, reazioni e Risonanza, scene delle ulti e delle mosse.
- `node prove/simula.js` gioca migliaia di run e stampa, in due, in tre e in quattro, le percentuali di vittoria piano per piano, la durata degli scontri e in quante run si compra tutto. `node prove/simula.js 2000 fucina` fa lo stesso per la Fucina, in tre e in quattro, `node prove/simula.js 2000 arena` per l'Arena e `node prove/simula.js 2000 castello` per il Castello di vetro e `node prove/simula.js 2000 osservatorio` per l'Osservatorio e `node prove/simula.js 2000 teatro` per il Teatro, con tutte le squadre possibili. Il caso `tutto` (`tutto + 1 tratto` dall'Osservatorio in poi) è chi ha tutto quello che si può avere in quella regione, livelli compresi; `senza Sotterranei` è lo stesso giocatore, ma ai livelli della regione prima. I boss non si alzano per compensare i livelli dei Sotterranei. Le squadre si leggono dalle iniziali: C la Sacerdotessa, R il Guardiano di pietra, L la Gladiatrice, B il Fuochista, E l'Assassino. Dove si sceglie la strada, i giocatori ne prendono una a caso tra quelle con dei buff; `medioOro` va sempre verso l'oro, `medioStelle` verso i buff contro gli scudi. Le parate riescono con le probabilità di `PARATE`, diverse per ogni tipo di giocatore.
- `node prove/simula-ondate.js` fa lo stesso per i Sotterranei: quanti vincono ogni ondata, a quale conviene fermarsi e quanto rende rispetto a una run nella torre. `node prove/simula-ondate.js 1000 fucina` solo per una zona.
- `node prove/simula-gilda.js` confronta la squadra della gilda (`DATI.gilda`, che nel gioco non si vede ancora) con quella della storia nello stesso momento, zona per zona: vittorie, round contro il boss, reazioni a scontro e che parte del danno fanno. "grandi" è la gilda con i soli nodi che cambiano le mosse, "alberi" con tutto il suo skill tree. `node prove/simula-gilda.js 150 castello vera,marina,selva` prova solo quella squadra.
- `node prove/simula-cimitero.js` prova ogni ombra del cimitero con squadre e potenziamenti diversi: le percentuali di una riga devono restare vicine, circa 97 su 100 per i guardiani, da battere in circa 5 round, e 60 per i boss con il giocatore `attento`. `node prove/simula-cimitero.js 300 re,colosso` solo per qualcuna; `strega` è la sua prova, che il giocatore medio deve vincere circa 6 volte su 10.
