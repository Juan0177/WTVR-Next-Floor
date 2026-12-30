/* AVVIO: carica carattere e immagini, crea il gioco e lo adatta alla finestra. */
(async () => {
  await Caricamento.arrivati();
  const carattere = new FontFace('Pixel', `url(${CARATTERE})`);
  document.fonts.add(await carattere.load());
  // Una voce di IMMAGINI è un disegno intero, oppure [quello che sta sotto, ciò che cambia]: come nascono è in strumenti/genera.js
  const nomi = Object.keys(IMMAGINI), aperte = new Map(await Promise.all(nomi.map(async nome => {
    const voce = IMMAGINI[nome], dati = Array.isArray(voce) ? voce[1] : voce;
    if (!dati) return [nome, null];           // uguale a quello sotto
    const i = new Image();
    i.src = dati;
    await i.decode();
    Caricamento.aperto(nomi.length);
    return [nome, i];
  })));
  const strati = nome => [...Array.isArray(IMMAGINI[nome]) ? strati(IMMAGINI[nome][0]) : [], aperte.get(nome)].filter(Boolean);
  const pronte = nomi.map(nome => [nome, strati(nome)]);

  /* Lo spazio si conta in pixel veri dello schermo. Moltiplicare innerWidth per devicePixelRatio non basta: sui telefoni con
     rapporto 2,625 dà 1079 invece di 1080, e per un pixel il gioco restava a 2x. Dove si può, la misura la dà il browser. */
  const posto = document.getElementById('gioco');
  let veri = null;
  const spazio = () => {
    const conto = [posto.clientWidth, posto.clientHeight].map(v => Math.round(v * (devicePixelRatio || 1)));
    return veri?.every((v, i) => Math.abs(v - conto[i]) <= 3) ? veri : conto;   // se è lontana dal conto è vecchia o sbagliata
  };
  // Ingrandimento solo intero: il più grande con cui ci sta tutto, o quello scelto nelle impostazioni. Lo spazio che avanza lo prende la schermata, che si allarga
  Scala.avvia();
  let formato = null, n = 1;
  function scegli() {
    const [l, a] = spazio(), forma = ASPETTO.formati[a > l ? 'verticale' : 'orizzontale'], { minimo, massimo, disponi } = forma;
    n = Scala.misura(l, a, forma);
    const [largo, alto] = [l, a].map((v, i) => Math.max(minimo[i], Math.min(massimo[i], Math.ceil(v / n))));
    if (formato?.largo !== largo || formato.alto !== alto) formato = disponi(largo, alto);
    return formato;
  }
  const iniziale = scegli();
  const gioco = new Phaser.Game({
    type: Phaser.AUTO, parent: 'gioco', width: iniziale.largo, height: iniziale.alto, pixelArt: true, roundPixels: true, backgroundColor: '#171926',
    banner: false, audio: { noAudio: true } /* la musica la suona musica.js */, scale: { mode: Phaser.Scale.NONE },
    callbacks: {
      preBoot: g => g.textures.once('ready', () => {
        const fogli = {};
        for (const a of Object.values(ASPETTO.unita)) {
          fogli[a.foglio] = a;
          for (const an of Object.values(a.animazioni)) if (an.foglio) fogli[an.foglio] = { largo: a.largo, alto: a.alto };
        }
        for (const e of [...Object.values(ASPETTO.effetti), ASPETTO.icone]) fogli[e.foglio] = e;
        for (const f of Object.values(ASPETTO.borgo.passi)) fogli[f] = ASPETTO.borgo.grandi[f] || { largo: 16, alto: 24 };
        for (const [nome, pezzi] of pronte) {
          const f = fogli[nome], i = pezzi.length > 1 && !Vestiti.suoi.has(nome) ? Vestiti.tela(...pezzi) : pezzi[0];
          if (Vestiti.suoi.has(nome)) Vestiti.immagini.set(nome, pezzi);      // non serve da sola: si sovrappone al foglio di chi la porta
          else if (f) g.textures.addSpriteSheet(nome, Vestiti.fogli.has(nome) ? Vestiti.tela(i) : i, { frameWidth: f.largo, frameHeight: f.alto });
          else g.textures.addImage(nome, i);
        }
      }),
    },
  });
  gioco.scene.add('stanza', Stanza, true, { formato: iniziale });
  gioco.scene.add('borgo', Borgo, true);
  gioco.scene.add('titolo', Titolo, true);
  gioco.scene.add('schermate', Schermate, true);          // sopra a tutto
  gioco.scene.add('cursore', Cursore, true);              // tranne il cursore del controller
  // Il primo quadro disegnato con il gioco pronto: sotto alla barra c'è il titolo
  const visto = () => { if (!gioco.scene.getScene('schermate').partita) return; gioco.events.off('postrender', visto); Caricamento.fine(); };
  gioco.events.on('postrender', visto);
  Controller.avvia(gioco);
  // La musica segue ciò che si vede: nessuna schermata deve ricordarsi di cambiarla
  Suono.avvia();
  gioco.events.on('poststep', ora => { const { partita } = gioco.scene.getScene('schermate'); if (partita) Musica.segui(Musica.dove(partita), ora); });

  function adatta() {
    const stanza = gioco.scene.getScene('stanza'), schermate = gioco.scene.getScene('schermate');
    if (schermate?.campo) return;             // la tastiera del telefono non deve cambiare formato mentre si scrive
    const { largo, alto } = scegli(), [l, a] = spazio(), punti = devicePixelRatio || 1, s = gioco.canvas.style;
    if (gioco.canvas.width !== largo || gioco.canvas.height !== alto) gioco.scale.resize(largo, alto);
    if (stanza?.partita && stanza.formato !== formato) { stanza.cambiaFormato(formato); schermate.rifai(); }
    s.width = largo * n / punti + 'px';
    s.height = alto * n / punti + 'px';
    s.left = Math.max(0, Math.floor((l - largo * n) / 2)) / punti + 'px';
    s.top = Math.max(0, Math.floor((a - alto * n) / 2)) / punti + 'px';
    gioco.scale.refresh();
  }
  const misura = new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize?.[0];
    veri = d ? [d.inlineSize, d.blockSize] : null;
    if (gioco.isBooted) adatta();
  });
  try { misura.observe(posto, { box: 'device-pixel-content-box' }); } catch { misura.observe(posto); }   // Safari non conosce la prima
  gioco.events.once('ready', () => { adatta(); addEventListener('resize', adatta); });
  addEventListener('campochiuso', adatta);
  Scala.cambiata = adatta;
  window.gioco = gioco;                       // comodo per le prove dalla console
})().catch(e => { Caricamento.guasto(); throw e; });
