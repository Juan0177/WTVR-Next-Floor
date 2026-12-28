# Tower roguelite: documento di design

28 dic 2026 · @Gianni

RPG a turni single player in pixel art, per browser e PC. Due amici d’infanzia scalano una torre di 8 regioni per il desiderio che esaudisce in cima: gear e skill restano, i buff si ricostruiscono a ogni regione.

## Una regione, dall’inizio alla fine

Ogni regione è una run a sé: si parte senza buff, si supera un guardiano e si chiude con il boss. Il numero di piani è una proposta.

| Piani | Cosa succede | Ricompensa |
| --- | --- | --- |
| 1-4 | Nemici a tema | 1 buff su 3 e drop casuali a ogni piano |
| 5 | Guardiano: insegna la meccanica della regione | Essenza e un buff raro |
| 6-8 | Nemici più duri | 1 buff su 3 e drop casuali a ogni piano |
| 9 | Riposo | Cura, mercante o potenziamento di un buff |
| 10 | Boss: stessa meccanica, in 2 fasi | Drop dalla sua lista, essenza, vendita dei buff |

Dopo il boss si torna al villaggio. Le regioni completate si possono rifare.

### Morte e ripartenza

- **Prima di battere il guardiano:** si rifà la regione dall’inizio, senza buff.
- **Dopo il guardiano:** si riparte dal piano 6, senza limite di tentativi, con i buff che si avevano battendolo. Quelli presi dopo si perdono.
- **Sempre salvi:** gear, skill, oro ed essenza.

## Buff

A ogni piano se ne sceglie 1 su 3, pescando dai circa 30 buff base più quelli della regione attuale.

- **Durata:** valgono solo nella regione in cui si prendono.
- **Vendita:** battuto il boss, si vendono tutti in automatico. Chi muore non incassa.
- **Sinergie:** meglio effetti che si combinano (“i critici incendiano”, “i nemici in fiamme esplodono”) che semplici percentuali.
- **Ruoli:** alcuni sono legati a un ruolo ed escono solo se quel ruolo è nel party.

## Personaggi

Il party ha 4 ruoli: i due protagonisti sono fissi, healer e tank si scelgono tra le reclute.

| Ruolo | Chi | Quando entra |
| --- | --- | --- |
| DPS mischia | Lui | Dall’inizio |
| DPS a distanza | Lei | Dall’inizio |
| Healer/buffer | Recluta | Proposta: dopo la regione 1 |
| Tank | Recluta | Proposta: dopo la regione 2 |

Chi gioca sceglie se essere lui o lei; l’altro è l’amico d’infanzia.

### Skill dei protagonisti

Sono sinergici da subito: lei prepara, lui conclude.

| Skill | Lui | Lei |
| --- | --- | --- |
| Base | Fendente: danno, +1 punto abilità | Freccia: danno, +1 punto abilità |
| 1 | Affondo: danno doppio sui marchiati | Marchio: danno e marchia il bersaglio |
| 2 | Spazzata: colpisce tutti | Freccia gelida: ritarda il turno nemico |
| 3 | Guardia: protegge lei per un turno | Copertura: risponde se lui viene colpito |

### Skill combinate

Si sbloccano con il Legame, che sale battendo guardiani e boss per la prima volta e con le scene al villaggio. Costano 2 punti abilità e il prossimo turno dell’altro.

| Legame | Skill | Effetto |
| --- | --- | --- |
| 2 | Fuoco incrociato | Colpiscono insieme e consumano il marchio |
| 4 | Schiena contro schiena | Per 2 turni dividono i danni e contrattaccano |
| 6 | Promessa d’infanzia | Rialza chi è caduto, una volta per regione |
| 8 | Ultimate doppia | Attacco enorme su tutti i nemici |

### Reclute

Ogni recluta cambia il modo di giocare, non solo i numeri.

| Recluta | Ruolo | Stile |
| --- | --- | --- |
| Chierico/a | Healer | Cure dirette e buff all’attacco |
| Druido/a | Healer | Cure nel tempo e veleno |
| Bardo/a | Healer | Cura poco, genera punti abilità |
| Paladino/a | Tank | Scudi per tutto il party |
| Berserker | Tank | Più perde vita, più fa male |
| Guardiano/a di pietra | Tank | Provoca e riflette i danni |

## Combattimento

A turni, con ordine dato dalla velocità. Il riferimento è Honkai: Star Rail.

- **Barra dei turni:** mostra sempre chi agisce dopo.
- **Punti abilità condivisi:** l’attacco base ne genera uno, le skill li consumano. Massimo 3 in due, 5 con il party completo.
- **Intenzioni visibili:** si vede cosa farà ogni nemico nel prossimo turno.
- **Elementi:** i protagonisti lo cambiano con l’arma, ogni recluta ha il suo.
- **Ritmo:** 3-4 round per gli scontri normali, 6-8 per il guardiano, 10-15 per il boss.
- **Velocità x2 e auto:** solo negli scontri normali.

## Villaggio e valute

Il villaggio cresce ogni 2 regioni completate: la fama dei protagonisti porta turisti e nuovi avventurieri, e il negozio vende gear più potente.

| Valuta | Serve per | Arriva da |
| --- | --- | --- |
| Oro | Comprare gear | Nemici, drop dei piani, doppioni |
| Essenza | Sbloccare e potenziare skill | Vendita dei buff, guardiani, boss |

### Drop dei boss

Ogni boss ha una lista fissa, separata dai drop dei piani.

- **Reclute:** si sbloccano alla prima vittoria.
- **Gear unico permanente:** esce con una probabilità, con un pezzo garantito dopo un certo numero di vittorie.

## Storia e tono

La torre esaudisce un desiderio in cima, ma lo sta già facendo: fama e fortuna del villaggio vengono da lei, e in cambio si prende le persone.

I due protagonisti sono vivaci anche nei momenti cupi e si nascondono a vicenda il vero desiderio. Proposta: ognuno vuole salvare l’altro da qualcosa che l’altro non sa.

| Regioni | Tono | Villaggio |
| --- | --- | --- |
| 1-2 | Leggermente cupo, ma i due scherzano | Borgo povero |
| 3-4 | Si apre | Paese vivo, arrivano i turisti |
| 5-6 | Quasi festoso, troppo | Città ricca, nessuno si lamenta più |
| 7 | Qualcosa si rompe | Mancano persone che nessuno ricorda |
| 8 | Cupo | Vuoto, o fin troppo perfetto |

### Indizi

- Un personaggio del villaggio cambia nome e nessuno lo nota.
- La musica del villaggio perde uno strumento ogni 2 regioni.
- I testi dei buff passano da “La torre ti sorride” a “La torre ti conosce”.

## Grafica e tecnica

Pixel art 2D con luci dinamiche curate, realizzata in Phaser. Il riferimento è Sea of Stars.

- **Luce ambientale:** un colore generale per ogni regione.
- **Luci puntiformi:** torce, magie e colpi critici illuminano chi sta vicino.
- **Normal map:** solo per protagonisti, guardiani e boss, perché aumentano il lavoro su ogni sprite.
- **Sfondi:** 3-4 strati, con particelle come polvere, braci o neve.
- **Misure proposte:** sprite 48x48, boss da 96x96 in su, risoluzione interna 640x360 (x3 in Full HD, x4 in 1440p).
- **Versione PC:** lo stesso gioco web impacchettato con Electron o Tauri.

### Luce lungo la torre

Proposta: la luce segue il tono della storia e nasconde un indizio nelle regioni 5-6.

| Regioni | Luce |
| --- | --- |
| 1-2 | Fredda e scarsa, calda solo intorno ai protagonisti |
| 3-4 | Più calda, ombre più corte |
| 5-6 | Dorata, quasi senza ombre |
| 7 | Le ombre tornano, nella direzione sbagliata |
| 8 | Buio, resta solo la luce dei due |

### Primo test grafico

Dopo il prototipo con i rettangoli: una stanza della Cripta con i due protagonisti, uno scheletro e una torcia.

## Database

| Tabella | Campi |
| --- | --- |
| giocatore | id, oro, essenza, legame, livello\_villaggio, regione\_max |
| run | giocatore\_id, regione\_id, piano, guardiano\_battuto, buff\_attuali, buff\_al\_guardiano |
| regioni | id, nome, tema, ordine |
| buff | id, nome, regione\_id (vuoto = base), ruolo (vuoto = tutti), rarità, peso, tag, effetto, valore, max\_livello, valore\_vendita |
| personaggi | id, nome, ruolo, elemento, is\_fisso, condizione\_sblocco |
| skill | id, personaggio\_id, nome, costo, effetto, max\_livello |
| skill\_combo | id, nome, legame\_min, costo, effetto |
| gear | id, nome, slot, elemento, statistiche, prezzo, livello\_villaggio\_min |
| nemici | id, nome, regione\_id, tipo (normale, guardiano, boss), elemento, statistiche |
| drop\_piano | regione\_id, gear\_id, probabilità |
| drop\_boss | boss\_id, gear\_id o personaggio\_id, probabilità |

I progressi del giocatore su gear, skill e reclute vanno in tabelle di collegamento separate.

## Da confermare

- [ ] 10 piani per regione, guardiano al 5 e riposo al 9
- [ ] Buff conservati quando si riparte dal guardiano
- [ ] Peso doppio ai buff di regione, così escono più spesso
- [ ] Buff già presi potenziabili, e reroll della terna a pagamento
- [ ] Vendita dei buff in essenza e non in oro
- [ ] Kit dei protagonisti e skill combinate
- [ ] Le 6 reclute e quando entrano
- [ ] Il vero desiderio di ciascun protagonista
- [ ] Temi delle 8 regioni
- [ ] Nomi di gioco, protagonisti e villaggio

## Primo prototipo

Serve a capire se combattere e scegliere i buff è già divertente, prima di costruire il resto.

- **Dentro:** i due protagonisti, 3 nemici, 1 guardiano, 10 buff, barra dei turni, punti abilità, intenzioni, Fuoco incrociato.
- **Fuori:** villaggio, reclute, storia, pixel art definitiva.
