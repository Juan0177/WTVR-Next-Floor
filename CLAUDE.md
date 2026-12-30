# Regole fisse del progetto

- **Lingua:** il gioco è in inglese e in italiano, con l'inglese all'avvio. Ogni testo nuovo va scritto in entrambe le lingue nell'oggetto `TESTI`, mai nelle regole o nell'interfaccia. I documenti sono in italiano.
- **Regole separate dalla grafica:** le regole di gioco non toccano mai la pagina, i colori o le animazioni. In `prototipo/index.html` lo script `REGOLE` riceve i `DATI`, aggiorna lo stato e restituisce eventi; solo l'`INTERFACCIA` disegna.
- **Numeri nei dati:** personaggi, nemici, skill e buff stanno nell'oggetto `DATI` in cima al file, mai sparsi nel codice.
- **Riferimento:** il documento di design è `Tower roguelite documento di design (1).md`. Va letto prima di aggiungere funzioni e non va modificato senza una richiesta esplicita.
- **Versione finale in Phaser:** `DATI`, `TESTI` e `REGOLE` devono poter essere riusati così come sono. L'interfaccia attuale è provvisoria.
- **Niente gradienti:** solo colori pieni e bordi netti, nei menu e in ogni altra parte. Niente sfumature nemmeno con ombre o bagliori.
- **Boss:** Ogni boss ha una regola. Chi la rispetta viene premiato, chi la ignora paga caro ma può ancora farcela con la forza bruta. La penalità non azzera mai un colpo, si somma fino a un tetto e il primo errore non uccide. La regola si annuncia nella scena d'ingresso e si prova in piccolo contro il guardiano. Ogni boss si batte con almeno 2 o 3 build diverse. La difficoltà viene dalla regola, non da vita e attacco.
