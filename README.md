# WTVR: Next Floor

Tower roguelite a turni, single player, per browser: due amici d'infanzia scalano una torre piano dopo piano, combinando le loro skill e i buff scelti lungo la salita.

Per ora c'è solo il prototipo del combattimento: una regione di 10 piani, con guardiano al 5, riposo al 9 e boss in due fasi al 10. Dopo il guardiano una sconfitta fa ripartire dal piano 6. Serve a capire se combattere e scegliere i buff è già divertente. La visione completa è nel [documento di design](<Tower roguelite documento di design (1).md>).

## Come avviarlo

Scarica il repo e apri `prototipo/index.html` con un browser. Non serve installare nulla. Prima della partita si sceglie il protagonista, leggendo i kit, e si possono cambiare i nomi (John e Jane se restano vuoti). Il gioco parte in inglese; dal selettore in alto si passa all'italiano.

## Stanza di prova grafica

In `grafica/index.html` c'è uno scontro della Cripta in pixel art, fatto con Phaser e con le stesse regole del prototipo. Come funziona e come si cambiano gli sprite: [grafica/README.md](grafica/README.md).

## Dove sono i numeri da ritoccare

Sono tutti nell'oggetto `DATI`, all'inizio di `prototipo/index.html`:

| Cosa | Dove |
| --- | --- |
| Punti abilità, energia, Intesa, critico, recupero tra i piani | `generali` |
| Vita, attacco e velocità di John e Jane | `personaggi` |
| Danni, costi ed effetti delle skill | `skill` e `passive` |
| Danno e costo in energia di Fuoco incrociato | `ulti` |
| Vita, attacco, velocità, mosse e seconda fase dei nemici | `nemici` e `azioniNemici` |
| Gruppi di nemici che possono uscire a ogni piano e loro forza | `piani` |
| Valori dei buff, dei buff rari e dei potenziamenti | `buff` |
| Durata delle animazioni | `tempi` |

Il danno di un colpo è `attacco x molt`. I nomi e le descrizioni sono nell'oggetto `TESTI`, subito sotto. Salva il file e ricarica la pagina per provare le modifiche.
