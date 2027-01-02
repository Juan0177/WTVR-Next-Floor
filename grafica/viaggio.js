/* VIAGGIO: ciò che si vede mentre si va da un posto all'altro: verso la torre, le tombe, la Vena, e al ritorno. La squadra, o le due squadre, camminano
   sopra alla barra e la seguono. La barra è vera: finché i disegni degli scontri non sono arrivati (disegni.js) si ferma, e la squadra con lei. Quando ci sono
   già dura ASPETTO.viaggio.dura, e un tocco o un tasto la fa correre.
   Partita.parti(dopo) mette in scena il viaggio e poi fa ciò che dice "dopo". Colori, tempi e disegni di ogni meta sono in ASPETTO.viaggio. */

// Chi cammina, in fila: il primo è quello che sta davanti
const Fila = {
  CHIAVE: 'wtvr-next-floor-grafica-passi',    // la fila già disegnata, per la barra con cui si apre il sito: lì i disegni non sono ancora arrivati
  // Di una run, o di chi ci andrebbe adesso: prima la squadra in cui sta la guida, poi l'altra
  squadre({ stato, progressi, squadraGilda }) {
    const altra = stato && (stato.schiera || stato.stampede)?.altra, ids = eroi => eroi.map(e => e.id), storia = R.squadra(progressi);
    const due = stato ? [ids(stato.eroi), ids(altra?.eroi || [])] : [storia, R.conSede(progressi) ? squadraGilda.filter(id => !storia.includes(id)) : []];
    const davanti = ids => ids.filter(id => ASPETTO.borgo.passi[id]).sort((a, b) => (b === progressi.guida) - (a === progressi.guida));
    return due.map(davanti).filter(s => s.length).sort((a, b) => b.includes(progressi.guida) - a.includes(progressi.guida));
  },
  // Quanto sta indietro ognuno, in pixel del disegno. Tra una squadra e l'altra c'è più posto
  posti(squadre) {
    const { passo, stacco } = ASPETTO.viaggio, fila = [];
    let x = 0;
    for (const s of squadre) { for (const id of s) { fila.push({ id, x }); x += passo + (ASPETTO.borgo.grandi[ASPETTO.borgo.passi[id]] ? 8 : 0); } x += stacco; }
    return fila;
  },
  // Il fotogramma dei passi di lato: chi è fermo ha i piedi uniti, e in fila non vanno tutti allo stesso passo
  fotogramma: (n, i, ferma) => 6 + (ferma ? 0 : [1, 0, 2, 0][(n + i) % 4]),
  // La disegna su una tela, i suoi quattro momenti uno accanto all'altro, e la lascia nel browser per la prossima volta. Lo fa solo se è cambiata
  segna(partita, textures) {
    const squadre = this.squadre({ ...partita, squadraGilda: partita.squadraGilda, progressi: partita.progressi, stato: null }), fogli = squadre.flat().map(id => ASPETTO.borgo.passi[id]);
    const come = JSON.stringify([squadre, fogli.map(f => Vestiti.addosso.get(f))]);
    if (Prova.attiva || !fogli.length || this.come === come) return;
    this.come = come;
    try { localStorage.setItem(this.CHIAVE, JSON.stringify(this.disegna(squadre, textures))); } catch { /* la barra fa vedere John e Jane */ }
  },
  disegna(squadre, textures) {
    const posti = this.posti(squadre), largo = posti.at(-1).x + 32, alto = 32, t = Object.assign(document.createElement('canvas'), { width: largo * 4, height: alto }), c = t.getContext('2d');
    for (let n = 0; n < 4; n++) posti.forEach(({ id, x }, i) => {
      const f = textures.getFrame(ASPETTO.borgo.passi[id], this.fotogramma(n, i));
      c.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, largo * (n + 1) - 16 - x - f.cutWidth / 2, alto - f.cutHeight, f.cutWidth, f.cutHeight);
    });
    return { largo, alto, dati: t.toDataURL() };
  },
};

class Viaggio extends Phaser.Scene {
  constructor() { super('viaggio'); }

  create() {
    this.scenario = new Mattoni(this, 0);
    this.sopra = new Mattoni(this, 20);
    this.tenda = this.add.graphics().setDepth(40);
    this.zona = this.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive();   // copre i comandi di ciò che c'è sotto
    this.zona.on('pointerup', () => this.tocca());
    this.input.keyboard?.on('keydown', e => { if (!e.repeat && ['Enter', ' ', 'Escape'].includes(e.key)) this.tocca(); });
    this.fine();
  }
  get attivo() { return ['apre', 'va', 'chiude'].includes(this.fase); }
  // meta: { dove, nome, regione }. torna: si sta tornando indietro. dopo: che cosa succede quando si è arrivati, con lo schermo coperto
  comincia(partita, meta, squadre, dopo, torna) {
    Object.assign(this, { partita, meta, squadre, dopo, torna, fase: 'apre', tempo: 0, parte: 0, corre: false, ferma: false, formato: null, guasto: false });
    this.scene.setVisible(true);
    this.input.enabled = true;
    this.disponi();
  }
  fine() {
    this.fase = null;
    this.tenda.clear();
    this.scenario.pulisci();
    this.sopra.pulisci();
    this.scene.setVisible(false);
    this.input.enabled = false;
  }
  // Fa correre la barra, o ricomincia a scaricare. Lo stesso tasto con cui si è partiti non conta
  tocca() { if (!this.attivo || this.tempo < 150) return; if (this.guasto) return Disegni.riprova(); this.corre = true; }

  // --- Disegno -----------------------------------------------------------
  disponi() {                                 // anche quando cambia il formato, a metà strada
    const F = this.formato = this.partita.stanza.formato, V = ASPETTO.viaggio, T = ASPETTO.titolo, s = this.scenario, { largo, alto } = F, { progressi } = this.partita;
    const sotto = V.mete[this.meta.dove]?.strisce && V.mete[this.meta.dove], cielo = sotto ? { fondo: sotto.fondo, stella: sotto.schegge } : T.cieli[Math.min(R.livelloVillaggio(progressi), T.cieli.length) - 1], terra = this.terra = Math.floor(alto * V.terra), n = V.scala;
    this.zona.setSize(largo, alto);
    this.cameras.main.setBackgroundColor(cielo.fondo);
    s.pulisci();
    s.fondo.fillStyle(cielo.stella);
    for (let i = 1; i * V.stelle < largo * terra; i++) s.fondo.fillRect(Math.floor(i * 0.61803 % 1 * largo), Math.floor(i * 0.75488 % 1 * terra), n, n);
    if (!sotto) this.pezzo('luna', Math.floor(largo * 0.2), 24);
    // Le strisce in fondo scorrono piano, quelle vicine di più
    this.conDisegni = Disegni.pronti;          // quelli di Ribalta arrivano con quelli degli scontri: finché mancano si vede la strada vuota
    this.strisce = (sotto ? sotto.strisce : V.strisce).filter(({ nome }) => this.textures.get(T.fogli[nome]).get().width > 1).map(({ nome, giu, su, corre }) => {
      const { width: l, height: a } = this.textures.getFrame(T.fogli[nome]), quante = Math.ceil(largo / (l * n)) + 2;
      return { corre, giro: l * n, pezzi: Array.from({ length: quante }, () => this.pezzo(nome, 0, su ? 0 : terra - a * n + giu * n)) };
    });
    const suolo = this.add.graphics();
    s.pezzi.add(suolo);
    suolo.fillStyle(sotto ? sotto.suolo : T.prato).fillRect(0, terra, largo, alto - terra);
    this.barra = { x: V.margine, y: terra, l: largo - V.margine * 2 };
    this.arrivo(this.barra.x + this.barra.l, terra);
    this.chi = Fila.posti(this.squadre).map(({ id, x }) => { const o = this.add.sprite(0, terra, ASPETTO.borgo.passi[id], 6).setOrigin(0.5, 1).setScale(n); s.pezzi.add(o); return { o, x: x * n }; });
    this.scritto = null;
    this.muovi();
  }
  pezzo(nome, x, y, ox = 0, oy = 0) { const o = this.add.image(x, y, ASPETTO.titolo.fogli[nome]).setOrigin(ox, oy).setScale(ASPETTO.viaggio.scala); this.scenario.pezzi.add(o); return o; }
  // Dove si va, in fondo alla barra, che finisce sulla porta. La torre ha sopra al piano terra quello della zona, con la luce accesa
  arrivo(x, y) {
    const V = ASPETTO.viaggio, T = ASPETTO.titolo, { dove, regione } = this.meta, n = V.scala, spenta = this.partita.progressi.finale === 'meta';
    if (dove !== 'torre') { const { posto, disegni } = V.mete[dove]; x -= posto * n; this.barra.l -= posto * n; for (const [nome, dx] of disegni) this.pezzo(nome, x + dx * n, y, 0.5, 1); return; }
    const { width, height } = this.textures.getFrame(T.fogli.base), piano = this.textures.getFrame(T.fogli.piano).height;
    x = Math.min(x, this.formato.largo - Math.floor(width * n * V.siVede));
    this.barra.l = x - this.barra.x;
    for (let i = 0, cima = y - height * n; cima > 0; i++, cima -= piano * n) {
      const suo = !i && T.pianiRegione[regione];
      this.pezzo(spenta ? T.spenta.piano : suo || 'piano', x, cima, 0.5, 1);
      if (!i && regione && !spenta) for (const dx of ASPETTO.torre.finestre) this.pezzo('finestra', x + dx * n, cima - (piano - 14) * n);
    }
    this.pezzo(spenta ? T.spenta.base : 'base', x, y, 0.5, 1);
  }
  // Tutto ciò che cambia mentre si va: la barra, chi la segue e le strisce
  muovi() {
    const V = ASPETTO.viaggio, C = ASPETTO.colori, { x, y, l } = this.barra, { largo } = this.formato, piena = Math.round(l * this.parte), fermi = this.partita.stanza.fermi.matches, passo = Math.floor(this.tempo / V.ogni);
    for (const { corre, giro, pezzi } of this.strisce) pezzi.forEach((o, i) => { o.x = (i - 1) * giro - (fermi ? 0 : Math.floor(piena * corre)) % giro; });
    this.chi.forEach(({ o, x: dietro }, i) => o.setX(x + piena - dietro).setFrame(Fila.fotogramma(passo, i, this.ferma || fermi)));
    const chiave = [piena, this.guasto].join();
    if (chiave === this.scritto) return;
    this.scritto = chiave;
    const m = this.sopra, p = this.partita, nome = this.meta.nome(), n = m.larga(nome) * 2 > largo - 24 ? 1 : 2;
    m.pulisci();
    m.scheda(x - 2, y, l + 4, V.alta, C.fondo, C.bordo, m.fondo, 2);
    m.fondo.fillStyle(this.guasto ? C.male : C.bordoVivo).fillRect(x, y + 2, piena, V.alta - 4);
    m.testo(Math.floor((largo - m.larga(nome) * n) / 2), y + V.alta + 18, nome, C.oro, n);
    if (this.guasto) m.aCapo(p.t('grafica.viaggio.guasto'), largo - 32).forEach((r, i) => m.testo(Math.floor((largo - m.larga(r)) / 2), y + V.alta + 48 + i * 14, r, C.male));
  }
  // Due bande nere, come nel borgo. k: quanto sono chiuse
  copri(k) {
    const { largo, alto } = this.formato, m = Math.ceil(alto / 2 * k);
    this.tenda.clear().fillStyle(ASPETTO.borgo.vuoto).fillRect(0, 0, largo, m).fillRect(0, alto - m, largo, m);
  }

  update(ora, passato) {
    if (!this.fase) return;
    const V = ASPETTO.viaggio, dt = Math.min(50, passato);
    if (this.fase !== 'scopre' && (this.formato !== this.partita.stanza.formato || this.conDisegni !== Disegni.pronti)) this.disponi();
    if (this.fase === 'scopre') {
      this.formato = this.partita.stanza.formato;
      this.chiusa -= dt / V.tenda;
      return this.chiusa > 0 ? this.copri(this.chiusa) : this.fine();
    }
    this.tempo += dt * (this.corre ? 2 : 1);
    this.guasto = !Disegni.pronti && Disegni.guasto;
    // La barra non passa davanti a ciò che è arrivato davvero
    const fin = Disegni.pronti ? 1 : Math.min(0.97, Disegni.quanto), nuova = Math.min(Math.max(fin, this.parte), this.parte + dt / V.dura * (this.corre ? V.corre : 1));
    this.ferma = nuova === this.parte;
    this.parte = nuova;
    if (this.fase === 'apre') { this.chiusa = Math.max(0, 1 - this.tempo / V.tenda); this.copri(this.chiusa); if (!this.chiusa) this.fase = 'va'; }
    else if (this.fase === 'va' && this.parte >= 1) { this.fase = 'chiude'; this.chiusa = 0; }
    else if (this.fase === 'chiude') {
      this.chiusa = Math.min(1, this.chiusa + dt / V.tenda);
      this.copri(this.chiusa);
      if (this.chiusa === 1) return this.arriva();
    }
    this.muovi();
  }
  // Dietro alla tenda si cambia posto; poi si riapre su quello nuovo
  arriva() {
    this.fase = 'scopre';
    this.scenario.pulisci();
    this.sopra.pulisci();
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.input.enabled = false;
    this.dopo();
  }
}

{
  const { esci, vesti } = Partita.prototype;
  Object.assign(Partita.prototype, {
    // Dove porta la run, o dove si torna quando si esce
    meta(torna) {
      const { stato } = this, luogo = id => () => this.t('grafica.luoghi.' + id);
      if (!stato) return this.aRibalta ? { dove: 'citta', nome: luogo('ribalta') } : { dove: 'borgo', nome: luogo('borgo') };
      if (stato.saggio && this.aRibalta) return { dove: 'citta', nome: luogo('ribaltaPalestra') };
      if (stato.saggio) return { dove: 'gilda', nome: luogo('gilda') };
      if (stato.tomba === R.PROVA) return { dove: 'strega', nome: luogo('casaStrega') };
      if (stato.tomba) return { dove: 'cimitero', nome: luogo('cimitero') };
      if (stato.vena) return { dove: 'vena', nome: torna ? luogo('vena') : () => this.tVena('nome') };
      if (this.giu(stato)) return torna ? { dove: 'citta', nome: luogo('ribalta') } : { dove: 'buco', nome: () => this.nomeRegione(stato.regione) };
      if (torna) return { dove: 'borgo', nome: luogo('borgo') };
      const nome = stato.scuola ? () => this.t('grafica.scuola.nome') : stato.sfida ? () => this.t('grafica.quest.titolo') : stato.ingaggio ? () => this.schermate.nomeCapitolo(stato.ingaggio) : stato.ondata ? () => this.t('ondate.nome') : () => this.nomeRegione(stato.regione);
      return { dove: 'torre', nome, regione: !stato.scuola && !stato.sfida && !DATI.ingaggi.capitoli[stato.ingaggio]?.ambiente && !stato.ondata && stato.regione };
    },
    // Si parte: niente di ciò che c'era prima risponde più, e "dopo" succede all'arrivo. meta e squadre: dove si va e chi cammina, se non lo dice la run
    parti(dopo = () => this.piano(), torna = false, meta = this.meta(torna), squadre = Fila.squadre(this)) {
      const viaggio = this.schermate.scene.get('viaggio');
      if (viaggio.attivo) return;
      this.ferma();
      this.occupato = true;
      this.schermate.chiudi();
      this.viaggio = viaggio;
      viaggio.comincia(this, meta, squadre, () => { this.occupato = false; dopo(); }, torna);
    },
    // Chi cade si risveglia dov'è, e se c'è una scena da vedere lassù viene prima quella: non si torna camminando
    esci() { if (!this.stato || this.stato.fase === 'sconfitta' || this.attendeFinale() || this.attendeRitorno()) return esci.call(this); this.parti(() => esci.call(this), true); },
    vesti() { vesti.call(this); Fila.segna(this, this.stanza.textures); },
  });
  Object.defineProperty(Partita.prototype, 'inViaggio', { get() { return !!this.viaggio?.attivo; } });
  // Questi hanno bisogno dei disegni degli scontri. Chi ci arriva senza passare da un viaggio, e prima di loro, ne fa uno
  for (const nome of ['piano', 'introduce', 'rapimento', 'ritorno', 'offerta', 'raccontaFinale']) {
    const vero = Partita.prototype[nome];
    Partita.prototype[nome] = function (...dati) { return Disegni.pronti ? vero.apply(this, dati) : this.parti(() => vero.apply(this, dati)); };
  }
}
