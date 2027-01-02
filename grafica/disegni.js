/* DISEGNI: apre le immagini scritte in generati/ e le dà a Phaser. Ciò che serve a titolo, borgo e pagine (IMMAGINI) è già arrivato quando comincia il gioco.
   Ciò che si vede solo negli scontri (IMMAGINI_TORRE) dal sito si scarica dopo il titolo, mentre si gioca: chi ne ha bisogno aspetta attesi().
   Quale disegno sta dove lo decide strumenti/genera.js. Finché manca, al suo posto si vede uno spazio vuoto.
     pronti      i secondi sono nelle texture, con le loro animazioni
     quanto      da 0 a 1, quanti ne sono arrivati e aperti: non torna mai indietro
     guasto      non arrivano, o sono fermi da un minuto. Se la rete riparte da sola torna falso
     riprova()   ricomincia dopo un guasto
     attesi()    una Promise, mantenuta quando pronti diventa vero
   Il resto lo usa solo avvio.js. */
const Disegni = (() => {
  const TORRE = 'generati/immagini-torre.js', LUNGO = 2240;       // KB prima di essere compresso: lo controlla prove/avvio.js
  const ATTESA = 60000, SCARICO = 0.85, INSIEME = 8, TEMPO = 4;   // SCARICO: quanto di "quanto" è lo scaricamento, il resto è aprirli. INSIEME: quanti se ne aprono per volta. TEMPO: millisecondi per fotogramma
  let pronti = false, quanto = 0, guasto = false, gioco = null, vuota = null, tentativo = null, orologio, mantieni;
  const promessa = new Promise(ok => { mantieni = ok; }), aperte = new Map();
  const tutte = () => ({ ...IMMAGINI, ...(ciSono() && IMMAGINI_TORRE) }), ciSono = () => typeof IMMAGINI_TORRE !== 'undefined';
  const avanti = q => { quanto = Math.max(quanto, q); };

  // Una voce è un disegno intero, oppure [quello che sta sotto, ciò che cambia]: come nascono è in strumenti/genera.js
  async function apri(voci, nome) {
    if (aperte.has(nome)) return;
    const voce = voci[nome], dati = Array.isArray(voce) ? voce[1] : voce, i = dati ? new Image() : null;     // senza dati: uguale a quello sotto
    if (i) { i.src = dati; await i.decode(); }
    aperte.set(nome, i);
  }
  const strati = (voci, nome) => [...Array.isArray(voci[nome]) ? strati(voci, voci[nome][0]) : [], aperte.get(nome)].filter(Boolean);

  // Quanto è grande un fotogramma di ogni foglio
  const fogli = {};
  for (const a of Object.values(ASPETTO.unita)) {
    fogli[a.foglio] = a;
    for (const an of Object.values(a.animazioni)) if (an.foglio) fogli[an.foglio] = { largo: a.largo, alto: a.alto };
  }
  for (const e of [...Object.values(ASPETTO.effetti), ASPETTO.icone]) fogli[e.foglio] = e;
  for (const f of Object.values(ASPETTO.borgo.passi)) fogli[f] = ASPETTO.borgo.grandi[f] || { largo: 16, alto: 24 };
  function metti(trame, voci, nome) {
    const pezzi = strati(voci, nome), f = fogli[nome], i = pezzi.length > 1 && !Vestiti.suoi.has(nome) ? Vestiti.tela(...pezzi) : pezzi[0];
    if (Vestiti.suoi.has(nome)) Vestiti.immagini.set(nome, pezzi);      // non serve da sola: si sovrappone al foglio di chi la porta
    else if (f) trame.addSpriteSheet(nome, Vestiti.fogli.has(nome) ? Vestiti.tela(i) : i, { frameWidth: f.largo, frameHeight: f.alto });
    else trame.addImage(nome, i);
  }

  // Finché manca qualcosa, chi chiede un disegno non arrivato ne riceve uno trasparente, invece del riquadro verde di Phaser
  function ripara(trame) {
    vuota = trame.createCanvas('vuota', 1, 1);
    vuota.add('testa', 0, 0, 0, 1, 1);
    trame.get = function (nome) { return typeof nome === 'string' && nome.endsWith('.png') && !this.exists(nome) ? vuota : Object.getPrototypeOf(this).get.call(this, nome); };
  }
  // La pagina aperta si ridisegna se ha un posto vuoto. Prima si aspetta che chi gioca finisca di scrivere un nome o di leggere una spiegazione.
  // Una pagina chiusa tiene i suoi pezzi, ma quando si riapre è disegnata da capo
  const bucata = o => o.texture === vuota || !!o.list?.some(bucata);
  function ridisegna() {
    const s = gioco.scene.getScene('schermate');
    if (!s.scene.isVisible() || !s.children.list.some(bucata)) return gioco.events.off('poststep', ridisegna);
    if (!s.campo && !s.spiegazione.aperta) s.rifai();
  }

  const fotogramma = () => new Promise(ok => { gioco.events.once('poststep', ok); });
  async function scarica(questo) {
    let byte = 0;
    const conta = () => { clearTimeout(orologio); guasto = false; orologio = setTimeout(() => { guasto = true; }, ATTESA); };
    conta();
    await Caricamento.scarica(TORRE, n => { if (questo !== tentativo) return; conta(); byte += n; avanti(SCARICO * Math.min(1, byte / 1024 / LUNGO)); }, questo.signal);
    clearTimeout(orologio);
    if (!ciSono()) throw new Error(TORRE);              // è arrivato, ma non è lui
  }
  async function comincia() {
    const questo = tentativo = new AbortController();
    guasto = false;
    try {
      if (!ciSono()) await scarica(questo);
      const voci = tutte(), nomi = Object.keys(IMMAGINI_TORRE), trame = gioco.textures, stanza = gioco.scene.getScene('stanza');
      for (let k = 0; k < nomi.length; k += INSIEME) {
        const gruppo = nomi.slice(k, k + INSIEME);
        await Promise.all(gruppo.map(nome => apri(voci, nome)));
        for (let da = -Infinity; gruppo.length;) {      // pochi per fotogramma: titolo e borgo non devono scattare
          if (performance.now() - da > TEMPO) { await fotogramma(); da = performance.now(); }
          const nome = gruppo.shift();
          if (!trame.exists(nome)) metti(trame, voci, nome);
          avanti(SCARICO + (1 - SCARICO) * (k + INSIEME - gruppo.length) / (nomi.length + INSIEME));
        }
        stanza.creaTrame();
      }
      delete trame.get;
      aperte.clear();
      stanza.arrivati();
      fatto();
      gioco.events.on('poststep', ridisegna);
    } catch (e) {
      if (questo !== tentativo) return;                 // nel frattempo si è riprovato
      clearTimeout(orologio);
      guasto = true;
      console.warn(e);
    }
  }
  const fatto = () => { pronti = true; quanto = 1; mantieni(); };

  return {
    get pronti() { return pronti; },
    get quanto() { return quanto; },
    get guasto() { return guasto; },
    riprova() { if (guasto) { tentativo?.abort(); comincia(); } },
    attesi: () => promessa,

    // Prima del gioco: apre tutto ciò che è già qui. aperto: si chiama a ognuno, con quanti sono
    async apri(aperto) { const voci = tutte(), nomi = Object.keys(voci); await Promise.all(nomi.map(async nome => { await apri(voci, nome); aperto(nomi.length); })); },
    // Quando le texture di Phaser sono pronte, prima delle scene
    metti(trame) {
      const voci = tutte();
      for (const nome of Object.keys(voci)) metti(trame, voci, nome);
      if (!ciSono()) return ripara(trame);
      aperte.clear();
      fatto();
    },
    // Quando il titolo è sullo schermo
    avvia(g) { gioco = g; if (!pronti) comincia(); },
  };
})();
