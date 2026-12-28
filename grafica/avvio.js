/* AVVIO: carica carattere e immagini, crea il gioco e lo adatta alla finestra. */
(async () => {
  const carattere = new FontFace('Pixel', `url(${CARATTERE})`);
  document.fonts.add(await carattere.load());
  const pronte = await Promise.all(Object.entries(IMMAGINI).map(async ([nome, dati]) => {
    const i = new Image();
    i.src = dati;
    await i.decode();
    return [nome, i];
  }));

  const { orizzontale, verticale } = ASPETTO.formati;
  const giusto = () => (innerHeight > innerWidth ? verticale : orizzontale);
  const iniziale = giusto();
  const gioco = new Phaser.Game({
    type: Phaser.AUTO, parent: 'gioco', width: iniziale.largo, height: iniziale.alto, pixelArt: true, roundPixels: true, backgroundColor: '#171926',
    banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE },
    callbacks: {
      preBoot: g => g.textures.once('ready', () => {
        const fogli = {};
        for (const a of Object.values(ASPETTO.unita)) {
          fogli[a.foglio] = a;
          for (const an of Object.values(a.animazioni)) if (an.foglio) fogli[an.foglio] = { largo: a.largo, alto: a.alto };
        }
        for (const e of [...Object.values(ASPETTO.effetti), ASPETTO.icone]) fogli[e.foglio] = e;
        for (const f of Object.values(ASPETTO.borgo.passi)) fogli[f] = { largo: 16, alto: 24 };
        for (const [nome, i] of pronte) {
          const f = fogli[nome];
          if (f) g.textures.addSpriteSheet(nome, i, { frameWidth: f.largo, frameHeight: f.alto });
          else g.textures.addImage(nome, i);
        }
      }),
    },
  });
  gioco.scene.add('stanza', Stanza, true, { formato: iniziale });
  gioco.scene.add('borgo', Borgo, true);
  gioco.scene.add('schermate', Schermate, true);          // sopra a tutto

  // Ingrandimento solo intero, contato in pixel veri dello schermo: un pixel del gioco ne occupa sempre 1, 2, 3...
  function adatta() {
    const formato = giusto(), { largo, alto } = formato, stanza = gioco.scene.getScene('stanza'), schermate = gioco.scene.getScene('schermate');
    if (schermate?.campo) return;             // la tastiera del telefono non deve cambiare formato mentre si scrive
    if (gioco.canvas.width !== largo) gioco.scale.resize(largo, alto);
    if (stanza?.partita) { stanza.cambiaFormato(formato); schermate.rifai(); }
    const punti = devicePixelRatio || 1, l = innerWidth * punti, a = innerHeight * punti;
    const n = Math.max(1, Math.floor(Math.min(l / largo, a / alto) + 0.001));
    const s = gioco.canvas.style;
    s.width = largo * n / punti + 'px';
    s.height = alto * n / punti + 'px';
    s.left = Math.max(0, Math.floor((l - largo * n) / 2)) / punti + 'px';
    s.top = Math.max(0, Math.floor((a - alto * n) / 2)) / punti + 'px';
    gioco.scale.refresh();
  }
  gioco.events.once('ready', () => { adatta(); addEventListener('resize', adatta); });
  addEventListener('campochiuso', adatta);
  window.gioco = gioco;                       // comodo per le prove dalla console
})();
