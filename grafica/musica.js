/* MUSICA: fa suonare i BRANI e gli effetti. Ogni brano si calcola una volta sola, in un processo a parte, e poi gira in tondo come una
   registrazione: così non pesa sullo scontro e non perde il tempo quando il gioco rallenta. I calcoli sono in sintesi.js.
   Suono tiene i volumi, Musica sceglie e cambia il brano, Effetti suona i RUMORI. */
const Suono = {
  CHIAVE: 'wtvr-next-floor-grafica-audio',    // non è un progresso: resta in questo browser, fuori dal salvataggio
  DI_PARTENZA: 60, PASSO: 5,                  // i volumi vanno da 0 a 100, di 5 in 5
  VECCHI: [0, 30, 60, 100],                   // prima si sceglieva tra quattro livelli, e si salvava quale
  livelli: { musica: 60, effetti: 60 }, muto: false,

  avvia() {
    try {
      const { volumi, muto, ...vecchi } = JSON.parse(localStorage.getItem(this.CHIAVE)) || {};
      for (const chi of Object.keys(this.livelli)) {
        const v = volumi ? volumi[chi] : this.VECCHI[vecchi[chi]];
        if (Number.isFinite(v)) this.livelli[chi] = this.tondo(v);
      }
      this.muto = muto === true;
    } catch { /* restano i volumi di partenza */ }
    // Il browser fa partire il suono solo dopo un tocco o un tasto; dopo una telefonata può volerne un altro
    const sveglia = () => this.sveglia();
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, sveglia, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx?.suspend().catch(() => {}); else this.sveglia(); });
    addEventListener('keydown', e => { if (e.key === '0' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== 'INPUT') { this.commuta(); this.cambiato?.(); } });
  },
  get zitto() { return this.muto || !(this.livelli.musica || this.livelli.effetti); },
  livello(chi) { return this.muto ? 0 : this.livelli[chi]; },
  tondo(v) { return Math.max(0, Math.min(100, Math.round(v / this.PASSO) * this.PASSO)); },
  get pronto() { return this.ctx?.state === 'running'; },
  sveglia() {
    const Contesto = window.AudioContext || window.webkitAudioContext;
    if (!Contesto || this.zitto || document.hidden) return;
    if (!this.ctx) {
      const c = this.ctx = new Contesto();
      const freno = c.createDynamicsCompressor();       // musica, colpi e ulti insieme non devono distorcere
      freno.threshold.value = -8; freno.ratio.value = 12; freno.attack.value = 0.002; freno.release.value = 0.12;
      freno.connect(c.destination);
      this.uscite = Object.fromEntries(Object.keys(this.livelli).map(chi => { const g = c.createGain(); g.gain.value = this.livello(chi) / 100; g.connect(freno); return [chi, g]; }));
    }
    if (!this.pronto) this.ctx.resume().catch(() => {});   // non ancora: ci riprova il prossimo tocco
  },

  volume(chi, livello) {
    if (this.muto) { this.muto = false; this.livelli = { musica: 0, effetti: 0 }; }   // ciò che si vedeva spento resta spento
    this.livelli[chi] = this.tondo(livello);
    this.applica();
  },
  // Tutto acceso o tutto spento
  commuta() {
    if (this.muto) this.muto = false; else if (this.zitto) this.livelli = { musica: this.DI_PARTENZA, effetti: this.DI_PARTENZA }; else this.muto = true;
    this.applica();
  },
  applica() {
    try { localStorage.setItem(this.CHIAVE, JSON.stringify({ volumi: this.livelli, muto: this.muto })); } catch { /* vale finché la pagina è aperta */ }
    this.sveglia();
    if (this.ctx) for (const [chi, g] of Object.entries(this.uscite)) g.gain.setTargetAtTime(this.livello(chi) / 100, this.ctx.currentTime, 0.05);
    if (!this.livello('musica')) Musica.ferma(0.2);
  },
  nastro(canali, f) {
    const b = this.ctx.createBuffer(canali.length, canali[0].length, f);
    canali.forEach((c, i) => b.getChannelData(i).set(c));
    return b;
  },
};

const Musica = {
  ATTESA: 150, IN_MEMORIA: 4, VOLUME: 0.1,
  chiesto: null, suona: null, registrati: new Map(), punti: new Map(),

  // --- Che cosa suona --------------------------------------------------------
  // Si chiama a ogni fotogramma con { brano, variante, attutita }: cambia solo se la richiesta resta la stessa per un attimo
  segui(voluta, ora) {
    if (!voluta) return;
    const nome = voluta.brano + (BRANI[voluta.brano].varianti?.[voluta.variante] ? '/' + voluta.variante : '');
    if (nome !== this.chiesto?.nome || !!voluta.attutita !== this.chiesto.attutita) this.chiesto = { ...voluta, nome, attutita: !!voluta.attutita, da: ora };
    const { chiesto } = this, { ctx } = Suono;
    if (!Suono.livello('musica') || !Suono.pronto || ora - chiesto.da < this.ATTESA) return;
    if (!this.filtro) {                       // chiuso, lascia passare solo i bassi
      this.filtro = ctx.createBiquadFilter();
      this.filtro.type = 'lowpass';
      this.filtro.connect(Suono.uscite.musica);
    }
    if (this.attutita !== chiesto.attutita) {
      this.attutita = chiesto.attutita;
      this.filtro.frequency.setTargetAtTime(chiesto.attutita ? 600 : 11000, ctx.currentTime, 0.12);
    }
    if (this.suona?.nome !== nome && this.preparo !== nome) this.passaA(chiesto);
  },
  async passaA({ brano, variante, nome }) {
    this.preparo = nome;
    let registrato;
    try { registrato = await this.registra(brano, variante, nome); } catch (e) { console.warn('Musica:', e); this.registrati.delete(nome); return; }   // il gioco va avanti in silenzio
    if (this.preparo !== nome) return;        // nel frattempo si è andati altrove
    this.preparo = null;
    if (this.chiesto.nome !== nome || !Suono.livello('musica')) return;
    this.ferma(0.6);
    const { ctx } = Suono, sorgente = ctx.createBufferSource(), volume = ctx.createGain(), ora = ctx.currentTime + 0.05;
    const punto = BRANI[brano].daCapo ? 0 : (this.punti.get(nome) || 0) % registrato.duration;
    sorgente.buffer = registrato;
    sorgente.loop = true;
    volume.gain.setValueAtTime(0, ora);
    volume.gain.linearRampToValueAtTime(1, ora + (punto ? 0.6 : 0.08));
    sorgente.connect(volume).connect(this.filtro);
    sorgente.start(ora, punto);
    this.suona = { nome, sorgente, volume, inizio: ora - punto };
  },
  ferma(secondi) {
    if (!this.suona) return;
    const { nome, sorgente, volume, inizio } = this.suona, ora = Suono.ctx.currentTime;
    this.punti.set(nome, Math.max(0, ora - inizio));
    volume.gain.cancelScheduledValues(ora);
    volume.gain.setTargetAtTime(0, ora, secondi / 4);
    sorgente.stop(ora + secondi * 1.5);
    this.suona = null;
  },

  // Gli ultimi brani restano in memoria; gli altri si ricalcolano quando servono
  registra(brano, variante, nome) {
    const gia = this.registrati.get(nome);
    this.registrati.delete(nome);
    this.registrati.set(nome, gia || this.calcola(Partitura.leggi(brano, variante)).then(canali => Suono.nastro(canali, Effetti.sintesi.F)));
    while (this.registrati.size > this.IN_MEMORIA) this.registrati.delete(this.registrati.keys().next().value);
    return this.registrati.get(nome);
  },
  calcola(letto) {
    const dati = [letto, SUONI, PERCUSSIONI, this.VOLUME], qui = () => Effetti.sintesi.brano(...dati);
    try {
      this.operaio ??= new Worker(URL.createObjectURL(new Blob([`${creaSintesi}\nconst s = creaSintesi();\nonmessage = ({ data: [n, dati] }) => { const c = s.brano(...dati); postMessage([n, c], c.map(x => x.buffer)); };`], { type: 'text/javascript' })));
    } catch { return Promise.resolve().then(qui); }   // un browser che non lo permette: si calcola qui
    const n = this.ordine = (this.ordine || 0) + 1, { operaio } = this;
    return new Promise((fatto, male) => {
      const senti = ({ data: [quale, canali] }) => { if (quale === n) { smetti(); fatto(canali); } }, guasto = () => { smetti(); try { fatto(qui()); } catch (e) { male(e); } };
      const smetti = () => { operaio.removeEventListener('message', senti); operaio.removeEventListener('error', guasto); };
      operaio.addEventListener('message', senti);
      operaio.addEventListener('error', guasto);
      operaio.postMessage([n, dati]);
    });
  },

  // --- Dove si è adesso ----------------------------------------------------------
  // Il brano giusto per quello che si vede: { brano, variante, attutita }, o null per tenere quello che c'è
  dove(partita) {
    if (partita.inViaggio) return partita.viaggio.torna || !partita.stato ? (partita.borgo.nome ? { brano: SCALETTA.luoghi[partita.borgo.nome] || 'borgo', variante: this.suonano(partita.progressi) } : null) : this.scontro(partita.stato);   // si sente già dove si va
    const { schermate, borgo, stato } = partita, { luogo } = schermate, { pagine, luoghi, zone, attutite, sopra } = SCALETTA;
    if (pagine[luogo] && !(partita.aRibalta && ['torre', 'daUno', 'albero', 'negozio', 'fabbro', 'gilda'].includes(luogo))) return { brano: pagine[luogo] };   // le stesse pagine, aperte a Ribalta, suonano la città
    if (partita.stanza.epilogo?.attivo) return { brano: partita.stanza.epilogo.attivo };
    if (luogo === 'riepilogo' || (luogo === 'resoconto' && ['sconfitta', 'vittoria'].includes(stato.fase))) return { brano: stato.fase === 'sconfitta' ? 'sconfitta' : 'vittoria' };
    if (luogo && !attutite.includes(luogo) && !sopra.includes(luogo) && !schermate.dallaPausa) {   // il borgo, e le pagine che si aprono da lì o dal titolo. Dalla pausa invece si sente ancora lo scontro
      if (luogo !== 'villaggio' && schermate.base === 'titolo') return { brano: 'titolo' };
      return borgo.nome ? { brano: luoghi[borgo.nome] || 'borgo', variante: this.suonano(partita.progressi) } : null;
    }
    if (!luogo && partita.stanza.introduzione?.regione) return { brano: 'introduzione' };
    if (!stato) return null;
    return { ...this.scontro(stato), attutita: !!luogo && !sopra.includes(luogo) };
  },
  // Quanti suonatori restano al borgo: dopo la terza volta non se ne perdono altri. t: con il tamburo riportato a casa
  suonano(progressi) { const n = Math.min(4, R.livelloVillaggio(progressi)); return n > 2 && progressi.tornati.includes('tamburo') ? n + 't' : n; },
  scontro({ regione, piano, ondata, tomba, vena, ingaggio, dimenticati = [] }) {
    if (vena) return { brano: SCALETTA.vena, variante: D.vena.piani.indexOf(piano) + 1 };
    if (SCALETTA.tombe[tomba]) return { brano: SCALETTA.tombe[tomba] };
    if (ondata) return { brano: SCALETTA.ondate, variante: Math.min(ondata, 5) };
    if (ingaggio) { const { ambiente, piani } = D.ingaggi.capitoli[ingaggio], ultimo = piano === piani.length; return ambiente ? { brano: SCALETTA.ingaggi[ultimo ? 'boss' : 'scontro'] } : ultimo ? { brano: 'guardiano', variante: regione } : { brano: SCALETTA.zone[regione].scontro }; }
    const { piani } = D.regioni[regione], suoi = SCALETTA.zone[regione];
    if (piano === piani.length) return { brano: suoi?.boss || 'guardiano' };
    if (!piani[piano - 1]?.raro) return { brano: suoi?.scontro || 'cripta', ...(dimenticati.length && { variante: dimenticati.length }) };
    return { brano: 'guardiano', variante: regione };
  },
};


const Effetti = {
  VOCI: 14, VOLUME: 0.7,
  pronti: {}, ultimi: {}, vive: 0, fatti: 0,
  get sintesi() { return this._sintesi ??= creaSintesi(); },

  // alto: quanto più acuto (1 è normale). storto: quanto può cambiare da una volta all'altra, perché cento colpi non suonino identici
  fai(nome, { alto = 1, storto = 0.05, volume = 1 } = {}) {
    this.fatti++;
    if (!Suono.livello('effetti') || !Suono.pronto) return;
    const { ctx } = Suono, ora = ctx.currentTime;
    if (ora - (this.ultimi[nome] ?? -1) < 0.03 || this.vive >= this.VOCI) return;   // lo stesso su tre nemici insieme si sente una volta
    this.ultimi[nome] = ora;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = this.pronti[nome] ??= Suono.nastro([this.sintesi.strati(RUMORI[nome])], this.sintesi.F);
    s.playbackRate.value = alto * (1 + (Math.random() - 0.5) * 2 * storto);
    g.gain.value = volume * this.VOLUME;
    this.vive++;
    s.onended = () => { this.vive--; g.disconnect(); };
    s.connect(g).connect(Suono.uscite.effetti);
    s.start();
  },
  // Un pulsante: si sente il tocco, a meno che ciò che fa non abbia già un suono suo
  tocco(azione) { const prima = this.fatti; azione(); if (this.fatti === prima) this.fai('tocco', { storto: 0 }); },
  // Chi parla ha la sua voce: sempre la stessa, ricavata dal nome
  parla(chi = '') { this.fai('lettera', { alto: 0.7 + [...chi].reduce((t, l) => (t * 7 + l.charCodeAt(0)) % 23, 0) / 23, storto: 0.06 }); },
  passo(terreno, corre) { this.fai(':siv'.includes(terreno) ? 'pietra' : '_T'.includes(terreno) ? 'legno' : 'erba', { storto: 0.15, volume: corre ? 0.8 : 1 }); },
  // Ciò che succede nello scontro
  evento(ev, { colpo = {}, lato } = {}) {
    if (ev.tipo === 'danno') return this.fai(ev.assorbito && !ev.valore ? 'parato' : ev.fuoco ? 'brucia' : ev.scotta ? 'scotta' : ev.cerone ? 'soffio' : ev.critico ? 'critico' : colpo.forte ? 'colpoForte' : 'colpo');
    if (ev.tipo === 'morte') return this.fai(lato === 'eroi' ? 'cade' : 'muore');
    if (ev.tipo === 'esitoParata' || ev.tipo === 'esitoMano') return this.fai(ev.esito, { storto: 0 });
    if (ev.tipo === 'favore') return this.fai(ev.su ? 'folla' : 'fischi', { volume: 0.7 });
    if (ev.tipo === 'esitoContro') return this.fai(ev.esito, { storto: 0 });
    if (ev.tipo === 'debuff') return this.fai(ev.via ? 'scioglie' : ev.lento ? 'lento' : 'scotta', { volume: ev.scotta && !ev.lento ? 0.7 : 1 });   // appena preso si sente meno di quando brucia davvero
    if (EVENTI[ev.tipo]) this.fai(EVENTI[ev.tipo]);
  },
};

if (typeof module !== 'undefined') module.exports = { Suono, Musica, Effetti };
