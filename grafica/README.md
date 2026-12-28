# Stanza di prova in Phaser

Uno scontro della Cripta: John e Jane contro scheletro e arciere. Si apre `index.html` con un doppio clic, senza server.

Vita, danni, testi e regole arrivano da `prototipo/index.html`. Lo scontro usa il gruppo scheletro e arciere già presente nei `DATI`, con una sola differenza: si parte con 70 di energia, così Fuoco incrociato si può lanciare entro lo scontro (`ENERGIA_INIZIALE` in `partita.js`).

Funziona in orizzontale (640x360) e in verticale (360x640): il formato si sceglie dalla forma della finestra e cambia girando il telefono, anche a scontro in corso. Le due disposizioni sono in `formati`, dentro `aspetto.js`.

| File | Cosa contiene |
| --- | --- |
| `aspetto.js` | Sprite, posizioni, luci, colori: quasi tutto ciò che si ritocca |
| `testi.js` | I pochi testi nuovi, aggiunti a `TESTI` in inglese e italiano |
| `luci.js` | La mappa delle luci a gradini |
| `stanza.js` | Sfondo, personaggi, animazioni, effetti |
| `pannello.js` | Interfaccia: vita, turni, intenzioni, punti, energia |
| `partita.js` | Passa i comandi alle regole e ne mostra gli eventi |
| `generati/` | Copia automatica di regole e immagini: non si modifica a mano |

## Dopo una modifica

Una pagina aperta con un doppio clic non può leggere altri file da sola, quindi regole e immagini vanno preparate prima. Serve Node, senza installare altro. Va rifatto quando cambia `prototipo/index.html`, un'immagine o un `foglio` in `aspetto.js`:

```
node grafica/strumenti/genera.js
node grafica/strumenti/genera.js --controlla         # dice solo se manca un aggiornamento
node grafica/strumenti/genera.js --unico stanza.html # tutto in un file, comodo da mandare al telefono
```

Per usare sprite veri: [asset/LEGGIMI.md](asset/LEGGIMI.md).

## Per le prove

`index.html?seme=5` ripete sempre la stessa partita, `index.html?lingua=it` parte in italiano.
