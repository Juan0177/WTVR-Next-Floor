/* BORGO: tutto ciò che sta fuori dalla torre, visto dall'alto. Si cammina una casella alla volta, si parla con la gente
   e si entra nelle case. Le mappe sono in mappe.js, le frasi in testi.js; qui c'è solo come ci si muove.
   Negozio, skill tree e le altre pagine restano in schermate.js: il borgo le apre. */
const VERSI = { giu: [0, 1], su: [0, -1], sinistra: [-1, 0], destra: [1, 0] };
const TAPPE = 5;                              // quante ne conta "progresso"
const versoDa = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'sinistra' : 'destra') : dy < 0 ? 'su' : 'giu');

const segnoSala = id => 'sala' + id[0].toUpperCase() + id.slice(1);   // la sezione della sala d'armi già annunciata, tra le scene viste

class Passante {
  constructor(borgo, foglio, x, y, verso = 'giu') {
    Object.assign(this, { x, y, verso, daX: x, daY: y, avanzo: 1, piede: 0 });
    this.sprite = borgo.nelMondo(borgo.add.sprite(0, 0, foglio, 0).setOrigin(0.5, 1));
    this.disegna();
  }
  get fermo() { return this.avanzo >= 1; }
  passo(x, y, resto = 0) {                    // la casella d'arrivo è occupata da subito
    this.daX = this.x; this.daY = this.y;
    if (x !== this.x || y !== this.y) this.verso = versoDa(x - this.x, y - this.y);
    this.x = x; this.y = y;
    this.avanzo = resto;
    this.piede = 1 - this.piede;
    this.disegna();
  }
  avanza(quanto) { this.avanzo = Math.min(1, this.avanzo + quanto); this.disegna(); }
  metti(x, y, verso = this.verso) { Object.assign(this, { x, y, verso, daX: x, daY: y, avanzo: 1 }); this.disegna(); }
  guarda(altro) { this.verso = versoDa(altro.x - this.x, altro.y - this.y); this.disegna(); }
  disegna() {
    const k = this.avanzo, x = this.daX + (this.x - this.daX) * k, y = this.daY + (this.y - this.daY) * k;
    this.px = Math.round(x * CASELLA) + CASELLA / 2;
    this.py = Math.round(y * CASELLA) + CASELLA - 2;
    const riga = { giu: 0, su: 1 }[this.verso] ?? 2;
    this.sprite.setPosition(this.px, this.py).setDepth(this.py).setFlipX(this.verso === 'sinistra').setFrame(riga * 3 + (k < 0.6 ? 1 + this.piede : 0));
  }
}

class Borgo extends Phaser.Scene {
  constructor() { super('borgo'); }

  create() {
    this.partita = this.scene.get('stanza').partita;
    this.formato = this.partita.stanza.formato;
    this.mondo = [];                          // ciò che appartiene alla mappa aperta
    this.cose = new Map();                    // gli oggetti che cambiano durante la partita: tipo o boss sepolto -> disegno
    this.gruppo = [];                         // chi comanda il giocatore, poi chi lo segue
    this.gente = [];
    this.dialogo = null;
    this.bloccato = 0;                        // quante scene in corso tengono fermo il giocatore
    this.dito = matchMedia('(pointer: coarse)');   // il dito è il puntatore principale: telefoni e tablet, non i PC con lo schermo che si tocca
    this.dito.addEventListener('change', () => this.partita?.borgo && this.disponi());
    this.schermo = this.cameras.add(0, 0, 10, 10);     // comandi e testi, senza ingrandimento
    this.comandi = new Foglio(this, 10);
    this.riquadro = new Foglio(this, 20);
    this.nota = new Nota(this, 30);
    this.tenda = this.add.graphics().setDepth(40);
    this.cameras.main.ignore([this.comandi.fondo, this.comandi.pezzi, this.riquadro.fondo, this.riquadro.pezzi, this.nota.fondo, this.nota.pezzi, this.tenda]);
    this.cameras.main.setBackgroundColor(ASPETTO.borgo.vuoto);
    this.creaComandi();
    this.creaSegui();
    this.creaMappina();
    this.scene.setVisible(false);
    this.attivo = this.input.enabled = false;
  }
  nelMondo(o) { this.schermo.ignore(o); this.mondo.push(o); return o; }
  togliDalMondo(o) { this.mondo.splice(this.mondo.indexOf(o), 1); o.destroy(); }
  t(chiave, valori) { return this.partita.t('grafica.' + chiave, this.rapito ? { manca: this.partita.nomeEroe(this.rapito), resta: this.partita.nomeEroe(this.resta), ...valori } : valori); }
  // Dopo la prima Stampede uno dei due manca, finché non lo si va a riprendere. resta: l'altro
  get rapito() { return this.partita.progressi.rapito || null; }
  get resta() { return { lui: 'lei', lei: 'lui' }[this.rapito] || null; }
  // Le parole di quando si è in uno solo (grafica.sole): { chiave, voci }, o null se qui valgono quelle di sempre. Alcune cambiano secondo chi resta
  sole(...dove) {
    if (!this.rapito) return null;
    let voci = dove.reduce((v, k) => v?.[k], TESTI[this.partita.lingua].grafica.sole), chiave = ['sole', ...dove].join('.');
    if (voci && (voci.lui || voci.lei)) { voci = voci[this.resta]; chiave += '.' + this.resta; }
    return voci ? { voci, chiave } : null;
  }
  get progresso() { const { vinti } = this.partita.progressi; return this.livello > 3 ? 4 : this.livello > 1 ? 3 : vinti.re ? 2 : vinti.guardiano ? 1 : 0; }
  // La tappa del borgo, come in mappe.js: il fabbro riapre prima che il villaggio cresca ancora
  get livello() { const { progressi } = this.partita; const v = R.livelloVillaggio(progressi); return v > 2 ? v + 1 : Math.max(v, R.forgiaAperta(progressi) ? 3 : 1); }

  // La gilda: 0 non se ne parla ancora, 1 c'è il cantiere, 2 è costruita
  get sede() { const { progressi } = this.partita; return R.conSede(progressi) ? 2 : R.gildaAperta(progressi) ? 1 : 0; }

  // La sala d'armi: il cortile di Ottavia, da quando si è finita la prima zona che vende qualcosa
  get salaAperta() { return R.bottegaAperta(this.partita.progressi); }

  // Il carro degli otto assunti dalla gilda, da quando dovevano arrivare (carro.js)
  get carroArrivato() { return R.ingaggiAperti(this.partita.progressi); }

  // I boss sono usciti dalle tombe: il becchino non c'è più, e nel cimitero si è aperta una fossa
  get risorti() { return R.stampedeArrivata(this.partita.progressi); }
  // La quest del becchino (becchino.js), che comincia vinta la prima Stampede. fase: 0 non è ancora ora, 1 si cerca, 2 la sua ombra è davanti alle due pietre, 3 riposa. Si fa in due: finché uno è stato rapito resta ferma a 0, e riprende da dov'era. trovati: gli indizi già presi
  get indagine() {
    const { progressi, scene } = this.partita;
    return { fase: !this.risorti || !progressi.stampede.vinte ? 0 : scene.includes('riposo') ? 3 : this.rapito ? 0 : scene.includes('sepolti') ? 2 : 1, trovati: Object.keys(ASPETTO.borgo.indizi).filter(id => scene.includes(id)) };
  }

  // --- Entrare e uscire dalla scena --------------------------------------
  mostra() {
    this.attivo = true;
    this.destinazione = null;                 // il luogo scelto sulla mappa (luoghi.js)
    this.scene.setVisible(true);
    this.scene.get('stanza').scene.setVisible(false);   // coperta del tutto: inutile disegnarla
    this.input.enabled = true;
    if (!this.mappa) this.arriva();
    this.formaGruppo();
    this.disponi();
    if (!this.raccontando) this.scena(() => this.racconta());
  }
  nascondi() {
    this.attivo = this.input.enabled = false;
    this.scene.setVisible(false);
    this.scene.get('stanza').scene.setVisible(true);
    this.croce = this.strada = null;
  }
  // Dove si ricompare: la prima volta in mezzo al borgo, poi alla porta della torre, o a letto se è andata male
  arriva(nome = this.partita.villaggio, dove = 'inizio') {
    if (['inizio', 'torre', 'letto', 'buco', 'strada'].includes(dove)) this.rientrati = true;   // si è appena usciti dalla torre, o si comincia
    this.carica(nome, MAPPE[nome].arrivi[dove]);
  }
  // Una partita nuova: ci si presenta di nuovo e ognuno ricomincia dalla prima frase
  ricomincia() { this.salutato = false; this.dette = {}; this.arriva(); }
  // Una scena tiene fermo il giocatore finché non è finita, anche se nel frattempo qualcosa va storto
  async scena(f) {
    this.bloccato++;
    this.strada = null;
    try { await f(); } finally { this.bloccato--; if (this.attivo) { this.obiettivo = null; this.disegnaComandi(); } }
  }

  // Una mappa com'è adesso, con quello che è successo fin qui
  // A Ribalta conta quante aree si sono finite, non il villaggio
  mappaOra(nome) { return mappaDi(nome, MAPPE[nome].citta ? this.partita.areeFatte + 1 : this.livello, this.sede, this.partita.progressi.tornati, this.risorti, this.indagine, this.salaAperta, this.carroArrivato, R.ribaltaAperta(this.partita.progressi)); }
  carica(nome, [x, y, verso]) {
    for (const o of this.mondo) o.destroy();
    this.mondo = []; this.gente = []; this.gruppo = []; this.strada = null;
    const m = this.mappa = this.mappaOra(nome), [sotto, sopra] = ASPETTO.borgo.mappe[disegnoDi(nome, m.livello)];
    this.nome = nome;
    const villaggio = m.citta ? 'ribalta' : 'borgo';
    if (villaggio !== this.partita.villaggio) { this.partita.villaggio = villaggio; this.partita.salva(); }   // chi ricarica la pagina si ritrova da questa parte della corriera
    this.chiuse = caselleChiuse(m);
    this.nelMondo(this.add.image(0, 0, sotto).setOrigin(0).setDepth(-1));
    this.nelMondo(this.add.image(0, 0, sopra).setOrigin(0).setDepth(5000));
    for (const o of m.oggetti) if (o.tipo === 'braciere') this.nelMondo(this.add.sprite(o.x * CASELLA + 8, o.y * CASELLA + 4, ASPETTO.effetti.fiamma.foglio).setOrigin(0.5, 1).setDepth(5001).play('fiamma'));
    const largo = m.terreno[0].length * CASELLA, alto = m.terreno.length * CASELLA;
    this.luci?.togli();
    this.luci = new Luci(this, 6000, { nome: 'luci-borgo', misure: { largo, alto }, ferme: true });
    this.schermo.ignore(this.luci.velo);
    this.luci.buio = m.buio;
    this.formaCose();
    this.tremano = [];
    const fine = nome === 'borgo' ? ASPETTO.finale.borgo[this.partita.progressi.finale] : null;
    this.segniFinale(fine);
    for (const l of m.luci) if (!fine?.spegne || l.x !== fine.spegne[0] || l.y !== fine.spegne[1]) {
      const luce = this.luci.accendi({ x: Math.round(l.x * CASELLA + 8), y: Math.round(l.y * CASELLA + 8) }, l.raggi, l.tinta || 'sera');
      if (l.trema) this.tremano.push(luce);
    }
    this.luci.disegna();
    for (const g of [...m.gente, ...this.gentePassante(nome)]) {
      const p = new Passante(this, ASPETTO.borgo.passi[g.id], g.x, g.y, g.verso);
      if (g.ombra) p.sprite.setTint(ASPETTO.ambienteOmbre.nemici);
      this.gente.push(Object.assign(p, { id: g.id, casa: g, prossimo: 1500 }));
    }
    this.vita = new Vita(this, m);
    this.anta = this.nelMondo(this.add.rectangle(0, 0, 14, 20, ASPETTO.borgo.vuoto).setOrigin(0).setDepth(0).setVisible(false));
    this.segno = this.nelMondo(this.add.graphics().setDepth(6002));
    this.formaGruppo([x, y, verso]);
    if (this.portaA(x, y - 1)?.verso && !this.portaA(x, y - 1).varco) {       // si esce, e la porta si richiude
      const { anta } = this;
      this.apre(x, y - 1);
      this.time.delayedCall(450, () => { if (anta.active) anta.setVisible(false); });
    }
    this.cartello = { finoA: this.time.now + 1800 };
    this.inquadra();
  }
  // Che cosa è cambiato in paese dopo l'ultimo finale scelto
  segniFinale(fine) {
    for (const [dove, profondita] of [['sotto', 0], ['sopra', 5001]]) {
      if (!fine?.[dove]) continue;
      const g = this.nelMondo(this.add.graphics().setDepth(profondita));
      for (const [x, y, l, a, colore] of fine[dove]) g.fillStyle(colore).fillRect(x, y, l, a);
    }
  }
  // Tombe e albero delle ombre: com'erano prima, o come sono adesso
  formaCose() {
    this.cose.clear();
    for (const o of this.mappa.oggetti) if (o.cambia) {
      const id = o.capo || o.tipo, foglio = ASPETTO.borgo.cose[id][+this.cambiata(o)];
      this.cose.set(id, this.nelMondo(this.add.image(o.x * CASELLA + o.l * CASELLA / 2, (o.y + 1) * CASELLA, foglio).setOrigin(0.5, 1).setDepth(o.aperto ? 1 : (o.y + 1 - (o.cortile ? o.a - 1 : 0)) * CASELLA - 1)));   // ciò che è solo per terra sta sotto ai piedi
    }
    if (this.nome === 'cimitero') for (const { capo, x, y, l } of TOMBE) if (R.tombaAperta(this.partita.progressi, capo)) this.luci.accendi({ x: x * CASELLA + l * CASELLA / 2, y: y * CASELLA + 6 }, [l * 14 + 8, l * 10 + 4, 0], 'ombre');
  }
  // Quale dei suoi disegni ha adesso: 0 com'era, 1 com'è diventato, e per l'albero 2 dopo che il becchino è sparito, finché non riposa. Il carro è pieno quando non manca più nessuno. Una cosa della quest ha un disegno solo
  cambiata(o, nome = this.nome) { const { fase } = this.indagine; return o.tipo === 'buco' ? this.partita.areeFatte > 2 : o.fase || ['salaArmi', 'fermata', 'montacarichi'].includes(o.tipo) ? 0 : o.tipo === 'carro' ? !R.inAttesa(this.partita.progressi).length : o.tipo === 'fossaComune' ? fase > 0 : o.tipo === 'fontana' ? this.risorti && fase < 3 : o.tipo === 'alberoSecco' && this.risorti && fase < 3 && nome === 'borgo' ? 2 : o.tipo === 'sedeGilda' ? this.sede > 1 : o.capo ? R.tombaAperta(this.partita.progressi, o.capo) : nome === 'cimitero' || fase > 2 || this.partita.scene.includes('cimitero'); }
  // Davanti il protagonista scelto, dietro gli altri. Chi segue parte dalla stessa casella ed esce al primo passo
  formaGruppo(dove) {
    const { progressi, squadra } = this.partita, capo = squadra.protagonista;
    const ids = [capo, ...R.squadra(progressi).filter(id => id !== capo)];
    this.formaRiserve();
    if (!dove && ids.join() === this.gruppo.map(g => g.id).join()) return;
    const [x, y, verso] = dove || [this.capo.x, this.capo.y, this.capo.verso];
    for (const g of this.gruppo) this.togliDalMondo(g.sprite);
    this.gruppo = ids.map(id => Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, verso), { id }));
    this.nascondiSovrapposti();
  }
  // Chi per questa run resta al villaggio aspetta vicino alla torre, chi è della gilda sta nella sede. A tutti si può parlare
  formaRiserve() {
    const { progressi } = this.partita, { posti } = MAPPE[this.nome], ids = this.nome === 'borgo' ? progressi.reclute.filter(id => !R.squadra(progressi).includes(id)) : posti && progressi.gilda || [], prima = this.gente.filter(g => g.compagno);
    if (ids.join() === prima.map(g => g.id).join()) return;
    for (const g of prima) { this.gente.splice(this.gente.indexOf(g), 1); this.togliDalMondo(g.sprite); }
    const dove = posti || MAPPE.borgo.riserve;
    ids.slice(0, dove.length).forEach((id, i) => {   // chi non ha un posto è da qualche altra parte
      const [x, y, verso] = dove[i];
      this.gente.push(Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, verso), { id, casa: { x, y, verso }, compagno: true }));
    });
  }
  get capo() { return this.gruppo[0]; }
  nascondiSovrapposti() { this.gruppo.forEach((g, i) => g.sprite.setVisible(!i || !g.fermo || !this.gruppo.slice(0, i).some(h => h.x === g.x && h.y === g.y))); }

  // --- Che cosa c'è in una casella ---------------------------------------
  personaA(x, y) { return this.gente.find(g => g.x === x && g.y === y); }
  portaA(x, y) { return this.mappa.porte.find(p => p.x === x && p.y === y); }
  azioneA(x, y) { return this.mappa.azioni.find(a => a.x === x && a.y === y); }
  dentro(x, y) { return y >= 0 && x >= 0 && y < this.mappa.terreno.length && x < this.mappa.terreno[0].length; }
  libera(x, y) { return this.dentro(x, y) && !this.chiuse.has(x + ',' + y) && !this.personaA(x, y); }
  get davanti() {
    const { x, y, verso } = this.capo, X = x + VERSI[verso][0], Y = y + VERSI[verso][1];
    const persona = this.personaA(X, Y), azione = this.azioneA(X, Y), compagno = this.gruppo.slice(1).find(g => g.sprite.visible && g.x === X && g.y === Y);
    return persona || azione || compagno ? { persona, azione, compagno } : null;
  }

  // Solo le porte viste da fuori hanno un'anta
  apre(x, y) { if (['borgo', 'cimitero', 'ribalta'].includes(this.nome)) this.anta.setPosition(x * CASELLA + 1, y * CASELLA - 4).setVisible(true); }
  // Un fumetto sopra a chi può parlare, un triangolo sopra a ciò che si può usare
  segnala(ora) {
    const g = this.segno.clear(), { persona, azione } = (this.capo.fermo && !this.bloccato && this.davanti) || {}, su = Math.floor(ora / 400) % 2;
    this.indicato = null;                     // dove va scritto il tasto da premere
    if (!persona && !azione) return;
    const chi = persona || (azione.parla && this.gente.find(p => p.id === azione.parla)), nero = 0x14111c;
    if (chi) {
      const x = chi.px - 7, y = chi.py - 37 - su;
      this.indicato = { x: chi.px, y: chi.py - 38 };
      g.fillStyle(nero).fillRect(x, y, 14, 11).fillRect(x + 5, y + 11, 4, 2);
      g.fillStyle(ASPETTO.colori.testo).fillRect(x + 1, y + 1, 12, 9).fillRect(x + 6, y + 10, 2, 2);
      g.fillStyle(nero);
      for (const i of [3, 6, 9]) g.fillRect(x + i, y + 5, 2, 2);
      return;
    }
    const x = azione.x * CASELLA + 8, y = azione.y * CASELLA - 12 - su;
    this.indicato = { x, y: azione.y * CASELLA - 13 };
    g.fillStyle(nero);
    for (let i = 0; i < 6; i++) g.fillRect(x - 6 + i, y + i, 12 - i * 2, 2);
    g.fillStyle(ASPETTO.colori.oro);
    for (let i = 0; i < 4; i++) g.fillRect(x - 4 + i, y + 1 + i, 8 - i * 2, 1);
  }

  // --- Movimento -----------------------------------------------------------
  update(ora, dt) {
    if (!this.attivo || !this.mappa) return;
    this.scrivi(dt);
    if (this.cartello && ora > this.cartello.finoA) { this.cartello = null; this.disegnaComandi(); }
    if (this.tremano.length && ora > (this.tremolio || 0)) {
      this.tremolio = ora + ASPETTO.luci.torcia.ogni;
      for (const l of this.tremano) l.giu = Math.floor(Math.random() * 4);
      this.luci.disegna();
    }
    // Dopo qualche passo di fila si comincia a correre
    const { capo } = this, tempo = Math.min(dt, 50), quanto = tempo / ASPETTO.borgo[this.diFila > 3 ? 'corsa' : 'passo'];
    this.vita.avanza(ora);
    this.gente.forEach(g => { if (!g.fermo) g.avanza(tempo / ASPETTO.borgo.passo); else this.vaga(g, dt); });
    const resto = capo.fermo ? 0 : Math.max(0, capo.avanzo + quanto - 1), arrivava = !capo.fermo;
    for (const g of this.gruppo) if (!g.fermo) g.avanza(quanto);
    if (arrivava && capo.fermo) { this.nascondiSovrapposti(); this.arrivato(); }
    if (capo.fermo && !this.bloccato) this.decidi(ora, resto, arrivava);
    if (capo.fermo) this.diFila = 0;
    this.inquadra();
    this.segnala(ora);
    this.segnaMeta(ora);
    this.segnaMappina();
    const vivo = !!(capo.fermo && this.davanti);
    const tomba = (vivo && !this.bloccato && this.davanti.azione?.tomba) || null, letta = tomba && R.tombaAperta(this.partita.progressi, tomba) ? tomba : null;
    if (vivo !== this.vivo || letta !== this.lapide) { Object.assign(this, { vivo, lapide: letta }); this.disegnaComandi(); }
  }
  decidi(ora, resto, camminava) {
    const verso = this.croce?.verso || Controller.verso || this.tasti.find(([, k]) => k.some(t => t.isDown))?.[0];
    if (verso) {
      this.strada = this.destinazione = null;
      if (verso !== this.capo.verso) {        // un tocco breve gira soltanto
        this.capo.verso = verso;
        this.capo.disegna();
        if (!camminava) this.girato = ora;
      }
      if (ora - (this.girato || 0) < ASPETTO.borgo.giro) return;
      return this.tenta(verso, resto);
    }
    if (!this.strada && this.destinazione) this.riprende(ora);
    if (!this.strada) return;
    const { passi, verso: infine, persona } = this.strada;
    const ultima = passi.length < 2 && this.destinazione?.area === this.nome;
    if (passi.length) { if (!this.tenta(passi.shift(), resto)) this.strada = null; else if (ultima) this.destinazione = null; return; }
    if (ultima) this.destinazione = null;
    this.strada = null;
    if (!infine) return;
    if (persona) this.capo.guarda(persona); else { this.capo.verso = infine; this.capo.disegna(); }
    this.premiA();
  }
  tenta(verso, resto) {
    const { capo } = this, x = capo.x + VERSI[verso][0], y = capo.y + VERSI[verso][1];
    if (!this.libera(x, y)) return false;
    this.diFila = (this.diFila || 0) + 1;
    if (this.portaA(x, y)?.verso && !this.portaA(x, y).varco) this.apre(x, y);
    this.vita.passo(capo, this.mappa.terreno[capo.y][capo.x], this.diFila > 3);
    if (!this.portaA(x, y)) Effetti.passo(this.mappa.terreno[y][x], this.diFila > 3);
    let [px, py] = [capo.x, capo.y];
    capo.passo(x, y, resto);
    for (const g of this.gruppo.slice(1)) {
      const [gx, gy] = [g.x, g.y];
      if (gx === px && gy === py) break;      // è ancora sotto a chi lo precede: aspetta il suo turno
      g.passo(px, py, resto);
      g.sprite.setVisible(true);
      [px, py] = [gx, gy];
    }
    return true;
  }
  arrivato() {
    const porta = this.portaA(this.capo.x, this.capo.y);
    if (!porta) return;
    if (porta.torre) return this.scena(() => this.allaTorre());
    if (porta.buco) return this.scena(() => this.alBuco());
    if (porta.corriera) return this.scena(() => this.prendeCorriera());
    if (porta.dico) return this.scena(async () => {
      await this.descrive(porta.dico);
      if (ASPETTO.borgo.scene[porta.dico]) await this.battute(porta.dico);
      this.capo.passo(this.capo.x, this.capo.y - 1);
    });
    Effetti.fai('porta');
    if (['borgo', 'ribalta'].includes(this.nome) && !porta.varco) this.capo.sprite.setVisible(false);   // è già dentro
    this.scena(() => this.passa(() => this.arriva(porta.verso, porta.arrivo)));
  }
  vaga(g, dt) {
    if (!g.casa.vaga || this.bloccato || this.strada?.persona === g || (g.prossimo -= dt) > 0) return;
    g.prossimo = 1200 + Math.random() * 2600;
    const verso = Object.keys(VERSI)[Math.floor(Math.random() * 4)], x = g.x + VERSI[verso][0], y = g.y + VERSI[verso][1];
    const lontano = Math.max(Math.abs(x - g.casa.x), Math.abs(y - g.casa.y)) > g.casa.vaga;
    if (lontano || !this.libera(x, y) || this.portaA(x, y) || this.gruppo.some(c => c.x === x && c.y === y)) { g.verso = verso; return g.disegna(); }
    g.passo(x, y);
  }
  // La strada più breve verso una casella che va bene. Le porte si attraversano solo se sono la meta
  percorso(meta, da = this.capo) {
    const inizio = da.x + ',' + da.y, visti = new Map([[inizio, null]]), coda = [[da.x, da.y]];
    for (const [x, y] of coda) {
      if (meta(x, y)) {
        const passi = [];
        for (let q = x + ',' + y; visti.get(q); q = visti.get(q).da) passi.unshift(visti.get(q).verso);
        return passi;
      }
      if (this.portaA(x, y) && x + ',' + y !== inizio) continue;
      for (const [verso, [dx, dy]] of Object.entries(VERSI)) {
        const X = x + dx, Y = y + dy, q = X + ',' + Y;
        if (visti.has(q) || !this.libera(X, Y) || (this.portaA(X, Y) && !meta(X, Y))) continue;
        visti.set(q, { da: x + ',' + y, verso });
        coda.push([X, Y]);
      }
    }
    return null;
  }
  // Si è toccato un punto della mappa: ci si va, oppure si va davanti a ciò che c'è e lo si usa
  vaiVerso(x, y) {
    const persona = this.personaA(x, y) || this.personaA(x, y + 1);
    let qui = persona || this.azioneA(x, y) || null, porta = !persona && this.portaA(x, y);
    if (!qui && !porta) {                     // tetti e chiome valgono come la loro base, dal più vicino a chi guarda
      const o = this.mappa.oggetti.filter(o => { const [lato, su] = SPORGE[o.tipo] || [0, 0]; return x >= o.x - lato && x < o.x + o.l + lato && y <= o.y && y > o.y - o.a - su; }).sort((a, b) => b.y - a.y)[0];
      const base = o && ((a) => a.x >= o.x && a.x < o.x + o.l && a.y <= o.y && a.y > o.y - o.a);
      if (o) { porta = this.mappa.porte.find(base); if (!porta) qui = this.mappa.azioni.filter(base).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; }
    }
    if (porta) { const passi = this.percorso((X, Y) => X === porta.x && Y === porta.y); if (passi) this.strada = { passi }; return; }
    if (qui) {
      if (persona) qui = this.mappa.azioni.filter(a => a.parla === persona.id).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || qui;   // al mercante si parla dal bancone
      const accanto = (X, Y) => Math.abs(X - qui.x) + Math.abs(Y - qui.y) === 1;
      const passi = this.percorso((X, Y) => accanto(X, Y) && Y >= qui.y) || this.percorso(accanto);   // meglio non finire nascosti dietro alle cose
      if (!passi) return;
      let [X, Y] = [this.capo.x, this.capo.y];
      for (const v of passi) { X += VERSI[v][0]; Y += VERSI[v][1]; }
      this.strada = { passi, persona: qui === persona && persona, verso: versoDa(qui.x - X, qui.y - Y) };
      return;
    }
    // Su un muro o in acqua: il punto raggiungibile più vicino
    let meta = null, meglio = 3;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = Math.abs(i) + Math.abs(j); if (d < meglio && this.libera(x + i, y + j) && !this.portaA(x + i, y + j) && this.percorso((X, Y) => X === x + i && Y === y + j)) { meta = [x + i, y + j]; meglio = d; } }
    if (meta) this.strada = { passi: this.percorso((X, Y) => X === meta[0] && Y === meta[1]) };
  }

  // --- Parlare e usare -------------------------------------------------------
  premiA() {
    if (this.dialogo) return this.avanti();
    if (this.bloccato || !this.capo.fermo) return;
    const { persona, azione, compagno } = this.davanti || {};
    if (persona) return this.scena(() => this.parlaCon(persona));
    if (compagno && !azione?.indizio) return this.scena(async () => { compagno.guarda(this.capo); if (this.suggerisce(compagno.id)) return this.dice(this.eroe(compagno.id), this.dove()); await this.dice(this.eroe(compagno.id), this.frase('compagni', compagno.id)); });
    if (!azione) return;
    if (azione.parla) return this.scena(() => this.parlaCon(this.gente.find(g => g.id === azione.parla)));
    if (azione.tomba) return this.allaTomba(azione.tomba);
    if (azione.indizio) return this.scena(() => this.esamina(azione.indizio));
    if (azione.apri === 'stampede') return this.allaFossa();
    if (azione.buco) return this.scena(() => this.alBuco());
    if (azione.corriera) return this.scena(() => this.prendeCorriera());
    if (azione.apri === 'ingaggi') return this.alCarro();
    if (azione.apri === 'vena') return this.partita.schermate.apriVena();
    if (azione.prima && !this.partita.scene.includes(azione.prima)) return this.scena(async () => { await this.descrive(azione.prima); this.partita.scene.push(azione.prima); this.partita.salva(); });
    if (azione.verso && (!azione.se || this.partita.scene.includes(azione.se))) {
      Effetti.fai('porta');
      return this.scena(() => this.passa(() => this.arriva(azione.verso, azione.arrivo)));
    }
    if (azione.dico) return this.scena(() => this.descrive(azione.dico));
    this.partita.schermate.vai(azione.apri === 'diario' ? 'menu' : azione.apri);
  }
  // Chi parla: { nome, volto }. Quando non parla nessuno c'è il nome della cosa che si guarda
  eroe(id) { return { nome: () => this.partita.nomeEroe(id), volto: id }; }
  cosa(id) { return { nome: () => this.t('cose.' + id) }; }
  persona(id) { const n = this.gruppoDi(TESTI[this.partita.lingua].grafica.gente[id].nome); return { nome: () => this.t(`gente.${id}.nome.${n}`), volto: id }; }
  chiunque(id) { const { liberato } = this.partita.progressi; if (liberato && (id === 'preso' || id === 'resta')) return this.eroe(id === 'preso' ? liberato : Glossario.altro(liberato)); if (this.rapito && (id === 'resta' || id === this.rapito)) return this.eroe(this.resta); const { gente, cose } = TESTI[this.partita.lingua].grafica; return gente[id] ? this.persona(id) : cose[id] ? this.cosa(id) : D.nemici[id] ? { nome: () => this.partita.nomeCapo(id), volto: id } : this.eroe(id); }
  // Chi si incontra solo più avanti ha meno gruppi di frasi: per chi non ne ha di nuove resta l'ultimo. A Ribalta i gruppi vanno con le aree finite
  gruppoDi(voci) { return Math.min(this.mappa?.citta ? this.partita.areeFatte : this.progresso, voci.length - 1); }
  descrive(id) {
    const { finale } = this.partita.progressi, { cartelli, finale: { cartelli: dopo } } = TESTI[this.partita.lingua].grafica, testo = cartelli[id], n = Array.isArray(testo) ? '.' + this.gruppoDi(testo) : '', sole = this.sole('cartelli', id);
    if (sole) return this.dice(this.cosa(id), () => this.t(sole.chiave));
    if (dopo[finale]?.[id]) return this.dice(this.cosa(id), () => this.t(`finale.cartelli.${finale}.${id}`));   // dopo un finale certe cose sono cambiate
    return this.dice(this.cosa(id), () => this.t('cartelli.' + id + n));
  }
  async battute(nome, valori) {
    if (nome === 'sede') return this.annuncioGilda();
    if (nome === 'sala') return this.annuncioSala();
    const sole = this.sole('scene', nome), voci = (sole && ASPETTO.borgo.sole[nome]) || ASPETTO.borgo.scene[nome];   // in uno solo: o una scena tutta sua, o soltanto le frasi che cambiano
    for (let i = 0; i < voci.length; i++) await this.dice(this.chiunque(voci[i]), () => this.t(sole?.voci[i] ? `${sole.chiave}.${i}` : `scene.${nome}.${i}`, { prezzo: this.partita.cifra(DATI.gilda.prezzo), guida: this.partita.nomeEroe(this.partita.progressi.guida), percento: Math.round((D.generali.turnoUnico.velocita - 1) * 100), ...valori }));
  }
  // Ognuno ha frasi diverse prima del guardiano, dopo il guardiano, dopo il Re e quando il villaggio cresce; ogni volta dice la successiva
  frase(gruppo, id) {
    if (gruppo === 'compagni' && this.mappa.citta && TESTI[this.partita.lingua].grafica.compagniRibalta[id]) gruppo = 'compagniRibalta';   // chi è della gilda, nella sua città, parla di quella
    // Finché uno dei due manca si parla di quello
    const sole = this.sole(gruppo, id);
    if (sole) {
      const n = this.dette?.[sole.chiave] || 0;
      (this.dette ??= {})[sole.chiave] = n + 1;
      return () => this.t(`${sole.chiave}.${n % sole.voci.length}`);
    }
    // Dopo un finale qualcuno prima dice quello che è successo, poi una delle sue frasi di sempre, e ricomincia
    const { finale } = this.partita.progressi, nuove = TESTI[this.partita.lingua].grafica.finale.gente[id]?.[finale];
    if (nuove) {
      const chiave = ['finale', id, finale].join('.'), n = (this.dette?.[chiave] || 0) % (nuove.length + 1);
      (this.dette ??= {})[chiave] = n + 1;
      if (n < nuove.length) return () => this.t(`finale.gente.${id}.${finale}.${n}`);
    }
    // Un compagno con meno gruppi di frasi è arrivato più tardi: i suoi valgono per le ultime tappe
    // Chi aspettava qualcuno che è stato riportato a casa parla di quello. Per chi conosceva il becchino vale lo stesso, quando riposa
    const torna = [...(this.indagine.fase > 2 ? ['becchino'] : []), ...this.partita.progressi.tornati].reverse().find(x => TESTI[this.partita.lingua].grafica[gruppo][id].dopo?.[x]);
    if (torna) {
      const chiave = [gruppo, id, torna].join('.'), n = this.dette?.[chiave] || 0;
      (this.dette ??= {})[chiave] = n + 1;
      return () => this.t(`${gruppo}.${id}.dopo.${torna}.${n % TESTI[this.partita.lingua].grafica[gruppo][id].dopo[torna].length}`);
    }
    const { frasi: tutte } = TESTI[this.partita.lingua].grafica[gruppo][id], p = gruppo === 'compagni' ? Math.max(0, this.progresso - TAPPE + tutte.length) : this.gruppoDi(tutte), chiave = [gruppo, id, p].join('.'), n = this.dette?.[chiave] || 0;
    (this.dette ??= {})[chiave] = n + 1;
    return () => { const frasi = TESTI[this.partita.lingua].grafica[gruppo][id].frasi[p]; return this.t(`${gruppo}.${id}.frasi.${p}.${n % frasi.length}`); };
  }
  async parlaCon(g) {
    const prima = g.casa.verso, p = this.partita;
    g.guarda(this.capo);
    if (g.compagno) { await this.dice(this.eroe(g.id), this.frase('compagni', g.id)); g.verso = prima; return g.disegna(); }
    if (g.casa.ombra) return this.davantiAllOmbra();
    if (g.id === 'passante') return this.proponeSfida();
    if (g.id === 'capogilda' && this.daCercare()) { await this.indizio(); g.metti(g.x, g.y, prima); return p.schermate.vai('gilda'); }
    if (g.id === 'mercante') g.metti(g.x, g.y, 'giu');
    if (g.id === 'turista' && !p.scene.includes('autografo')) {      // la prima volta chiede l'autografo
      await this.battute('autografo');
      p.scene.push('autografo');
      p.salva();
    } else if (g.id === 'becchino' && !p.scene.includes('cimitero')) await this.fiorisce();
    else if (['ottavia', 'minatrice'].includes(g.id) && !p.scene.includes(g.id)) { await this.battute(g.id); this.segnaScena(g.id); }
    else if (g.id === 'strega' && !p.scene.includes('incontro')) {   // la prima volta si presenta
      await this.battute('incontro');
      const numero = R.donoStrega(p.progressi);
      p.scene.push('incontro');
      p.salva();
      if (numero) await this.dice(this.chiunque('avviso'), () => p.t('strega.dono', { numero, chi: p.schermate.perChi(D.strega.coppia) }));
    }
    else if (g.id === 'strega' && p.progressi.prove && !p.scene.includes('promossi')) {   // la prova è appena stata superata
      await this.battute('promossi');
      p.scene.push('promossi');
      p.salva();
    }
    else await this.dice(this.persona(g.id), this.frase('gente', g.id));
    if (g.id === 'strega' && !p.progressi.prove) {   // dalla seconda prova in poi si va dalla sua pagina
      g.metti(g.x, g.y, prima);
      if (R.inCorso(p.stato)) return this.sospesa(this.persona('strega'));
      p.schermate.tombaScelta = R.PROVA;
      return p.schermate.vai('tomba');
    }
    if (g.id === 'mercante') return this.partita.schermate.vai('negozio');
    if (ASPETTO.borgo.banchi[g.id]) { g.metti(g.x, g.y, prima); return p.schermate.vai(ASPETTO.borgo.banchi[g.id]); }   // a Ribalta ogni banco apre una pagina che c'è già
    if (['fabbro', 'strega', 'capogilda', 'ottavia', 'minatrice'].includes(g.id)) { g.metti(g.x, g.y, prima); return this.partita.schermate.vai({ capogilda: 'gilda', ottavia: 'bottega', minatrice: 'nani' }[g.id] || g.id); }
    if (!g.casa.vaga) { g.verso = prima; g.disegna(); }
  }
  // La prima volta il becchino racconta del cimitero, e l'albero secco cambia colore davanti a tutti
  async fiorisce() {
    const { partita: p } = this, voci = ASPETTO.borgo.scene.cimitero, albero = this.cose.get('alberoSecco');
    for (let i = 0; i < voci.length; i++) {
      if (i === voci.length - 1) {            // l'ultima battuta arriva quando l'albero è già cambiato
        await this.pausa(300);
        Effetti.fai('sblocca');
        this.luci.lampo(albero.x, albero.y - 44, [80, 56, 32], 'incanto', 700);
        for (const ms of [0, 200, 400]) this.time.delayedCall(ms, () => { if (this.attivo) this.luci.disegna(); });
        this.time.delayedCall(760, () => { if (this.attivo) this.luci.disegna(); });
        albero.setTexture(ASPETTO.borgo.cose.alberoSecco[1]);
        for (let k = 0; k < 26; k++) this.vita.lancia(albero.x - 26 + k * 2, albero.y - 62 + (k * 17) % 40, 2, ASPETTO.borgo.vita.ombra[k % 2], { vx: (k % 5 - 2) / 2, vy: 1, scatti: 10 + k % 8, profondita: 6001 });
        await this.pausa(900);
      }
      await this.dice(this.chiunque(voci[i]), () => this.t(`scene.cimitero.${i}`));
    }
    p.scene.push('cimitero');
    p.salva();
  }
  // Una tomba chiusa non dice di chi è. Con uno scontro in sospeso si sceglie prima che cosa farne
  allaTomba(id) {
    const { partita: p } = this;
    if (!R.tombaAperta(p.progressi, id)) return this.scena(() => this.dice({ nome: () => p.t('cimitero.chiusa') }, () => p.t('cimitero.chiusaTesto')));
    if (R.inCorso(p.stato)) return this.scena(() => this.sospesa({ nome: () => p.t('cimitero.ombra', { capo: p.nomeCapo(id) }) }));
    p.schermate.tombaScelta = id;
    p.schermate.vai('tomba');
  }
  allaFossa() {
    const { partita: p } = this;
    if (R.inCorso(p.stato)) return this.scena(() => this.sospesa({ nome: () => p.t('stampede.nome') }));
    p.schermate.daScambiare = null;
    p.schermate.vai('stampede');
  }
  // C'è una run in corso: si riprende, si abbandona o si lascia lì.
  async sospesa(chi, indietro = () => {}) {
    const { partita: p } = this, v = (k, x) => p.t('villaggio.' + k, x), { piano, buff, tomba, ondata, vena } = p.stato;
    const n = await this.dice(chi, () => (tomba ? p.tOmbra(tomba, 'riprendiTesto', { capo: p.nomeSfidato(p.stato) }) : vena ? p.tVena('riprendiTesto', p.stato) : ondata ? p.t('ondate.riprendiTesto', p.stato) : v('riprendiTesto', { piano, buff: buff.length })), [() => v('riprendi'), () => v('abbandona'), () => this.t('nonOra')]);
    if (!n) return this.passa(() => p.parti());
    indietro();
    if (n === 1) p.schermate.vai('abbandona');
  }
  // Ciò che succede da solo quando si torna al borgo: una cosa per volta, per non far leggere troppo
  async racconta() {
    this.raccontando = true;
    try {
      const { progressi, scene } = this.partita;
      if (this.partita.aRibalta) return await this.raccontaRibalta();
      if (!this.salutato) { this.salutato = true; await this.benvenuto(); }
      if (this.nome === 'cimitero' && scene.includes('battuto') && !scene.includes('riposo') && !this.rapito) return this.riposa();   // si è appena vinto
      if (this.cacciati) { this.cacciati = false; return this.permesso(); }
      if (this.daRapire) {                      // prima si guarda la buca in due, poi si torna là, e si torna in uno
        await this.duetto('quiete');
        return this.passa(() => this.partita.rapimento());
      }
      if (this.rapito && !scene.includes('solo')) await this.duetto('solo');
      if (!this.rapito && R.nellaGilda(progressi, DATI.gilda.quest.chi) && !scene.includes('moneta')) { this.arriva('borgo', 'passante'); this.rientrati = false; return this.moneta(); }
      if (R.reclutaInArrivo(progressi)) {       // dopo la Fucina sono in due, uno dietro l'altro
        while (R.reclutaInArrivo(progressi)) await this.accoglie();
        this.rientrati = false;
        return this.cresciuto();
      }
      if (this.ingaggiDaDire().length) await this.raccontaIngaggi();
      if (progressi.stampede.vinte && !this.rapito && ['quiete', 'pista'].some(x => !scene.includes(x))) { await this.duetto('quiete'); return this.duetto('pista'); }
      if (!this.rientrati) return;
      this.rientrati = false;
      const nuova = this.vinto;
      if (nuova && !scene.includes(nuova)) await this.duetto(nuova);
      await this.cresciuto();
      if (this.risorti) await this.duetto('risorti');
    } finally { this.raccontando = false; }
  }
  // Quella notte non è ancora arrivata. Con una run in sospeso aspetta: prima la si finisce
  get daRapire() { const { progressi, stato } = this.partita; return !!R.daRapire?.(progressi, stato) && !R.inCorso(stato); }
  // Un discorso a due che si può fare anche in uno solo. Gli altri aspettano che siano di nuovo insieme
  siDice(nome) { return !this.rapito || !!this.sole('scene', nome); }
  // L'ultimo boss battuto, di cui John e Jane parlano tornando
  get vinto() {
    const { progressi } = this.partita;
    if (progressi.rapito) return null;        // in due non si può: aspettano che l'altro torni
    return progressi.finale ? 'torre' : progressi.completate.casa > 0 ? 'padrona' : progressi.completate.pozzo > 0 ? 'custode' : progressi.completate.giardino > 0 ? 'giardiniera' : progressi.completate.tribunale > 0 ? 'giudice' : progressi.completate.teatro > 0 ? 'impresario' : progressi.completate.osservatorio > 0 ? 'astronoma' : progressi.completate.castello > 0 ? 'regina' : progressi.completate.arena > 0 ? 'campionessa' : this.livello > 1 ? 'colosso' : progressi.vinti.re ? 're' : progressi.vinti.guardiano ? 'guardiano' : null;
  }
  // C'è qualcosa da vedere o da ascoltare al ritorno: tutto ciò che racconta() farebbe partire, e il passante che non si è ancora incontrato. Finché c'è, alla fine di una run non si può ripeterla: prima si passa di qui
  get novita() {
    const { progressi, scene } = this.partita, manca = nome => !scene.includes(nome) && this.siDice(nome);
    if (this.partita.aRibalta || this.partita.giu()) return this.daDireRibalta().length > 0;
    return this.partita.attendeFinale() || !!this.partita.attendeRitorno?.() || this.daRapire || (!!this.rapito && manca('solo')) || !!R.reclutaInArrivo(progressi) || (R.nellaGilda(progressi, DATI.gilda.quest.chi) && manca('moneta')) || (progressi.stampede.vinte > 0 && !this.rapito && (manca('quiete') || manca('pista'))) || (!!this.vinto && manca(this.vinto)) ||
      this.daDire().length > 0 || this.ingaggiDaDire().length > 0 || (this.risorti && manca('risorti')) || (R.passante(progressi) && manca('passante'));
  }
  // Il villaggio è cresciuto, ha riaperto il fabbro, c'è posto per un compagno in più, John e Jane dividono il turno (e i posti di prima non si annunciano più), c'è la gilda o si è accesa la luce della strega: lo si dice una volta, perché ci sono cose nuove da fare
  daDire() {
    const { partita: p } = this, { liberato } = p.progressi;
    return [['inDue', !!liberato], ['cresciuto', this.livello > 1], ['forgia', R.forgiaAperta(p.progressi)], ['ricco', this.livello > 3], ['squadra', !liberato && p.progressi.completate[D.generali.squadraGrande.dopo] > 0], ['sesto', !liberato && p.progressi.completate[D.generali.squadraPiena.dopo] > 0], ['lettera', this.partita.ciSiVa], ['cantiere', this.sede > 0], ['sede', this.sede > 1], ['carro', this.carroArrivato], ['strega', R.stregaAperta(p.progressi)], ['miniera', R.substatAperte(p.progressi)], ['sala', this.nuoveSezioni().length > 0]].filter(([s, vale]) => vale && !p.scene.includes(s)).map(([s]) => s);
  }
  // Chi la sede nel borgo ce l'aveva già legge un'altra versione della stessa scena, se c'è
  comeGia(nome) { return R.conSede(this.partita.progressi) && ASPETTO.borgo.scene[nome + 'Gia'] ? nome + 'Gia' : nome; }
  // Che cosa c'è da vedere a Ribalta: chi si è unito alla fine di un'area, e la fine di tutto
  daDireRibalta() {
    const { progressi: q, scene } = this.partita, ce = id => !!q.gilda?.includes(id), finito = this.partita.areeFatte > 2;
    return [['ribalta', true], ['arrivaTullio', ce('tullio')], ['arrivaNerina', ce('nerina')], ['crollo', finito], ['proposta', finito]].filter(([s, vale]) => vale && !scene.includes(s)).map(([s]) => s);
  }
  async cresciuto() {
    const { partita: p } = this;
    for (const nuova of this.daDire()) {
      const lette = nuova === 'sala' ? this.nuoveSezioni().map(segnoSala) : [nuova];
      if (nuova === 'inDue') await this.unoDiFronte();
      await (nuova === 'carro' ? this.arrivaCarro() : this.battute(this.comeGia(nuova)));
      p.scene.push(...lette);
      p.salva();
    }
  }
  // Le sezioni della sala d'armi aperte e non ancora annunciate.
  nuoveSezioni() {
    const { partita: p } = this;
    return R.sezioniBottega(p.progressi).filter(({ id, aperta }) => aperta && !p.scene.includes(segnoSala(id))).map(({ id }) => id);
  }
  // Un avviso solo, quante che siano: chi arriva da un salvataggio più avanti le legge tutte insieme
  annuncioSala() {
    const nuove = this.nuoveSezioni(), apre = nuove.includes('ulti');
    return this.dice(this.cosa('avviso'), () => {
      const voci = nuove.map(id => this.t('sala.sezioni.' + id)), ultima = voci.pop();
      return this.t(apre ? 'sala.apre' : 'sala.nuovo', { elenco: voci.length ? `${voci.join(', ')} ${this.t('sala.e')} ${ultima}` : ultima });
    });
  }
  // John e Jane si parlano, uno di fronte all'altra
  async duetto(nome) {
    const { partita: p } = this;
    if (p.scene.includes(nome) || !this.siDice(nome)) return;
    if (this.rapito) await this.siGira(); else await this.unoDiFronte();
    await this.battute(nome);
    p.scene.push(nome);
    const passate = ['guardiano', 're', 'colosso', 'campionessa', 'regina', 'astronoma', 'impresario', 'giudice', 'giardiniera', 'custode', 'padrona', 'torre'];   // chi è già più avanti non torna indietro
    p.scene.push(...passate.slice(0, Math.max(0, passate.indexOf(nome))).filter(s => !p.scene.includes(s)));
    p.salva();
  }
  // Chi resta si gira dove di solito c'è l'altro. Non c'è, e parla lo stesso
  async siGira() {
    const chi = this.gruppo.find(g => g.id === this.resta) || this.capo, prima = chi.verso;
    await this.pausa(400);
    for (const verso of ['sinistra', 'destra', prima]) { chi.verso = verso; chi.disegna(); await this.pausa(380); }
  }
  async unoDiFronte() {
    const [uno, due] = ['lui', 'lei'].map(id => this.gruppo.find(g => g.id === id)), altro = uno === this.capo ? due : uno, { x, y } = this.capo;
    const lato = [1, -1].find(d => this.libera(x + d, y));
    if (lato) altro.metti(x + lato, y);
    uno.guarda(due); due.guarda(uno);
    this.nascondiSovrapposti();
    await this.pausa(400);
  }
  async benvenuto() {
    const { squadra } = this.partita;
    if (!squadra.scelta) await this.duetto('inizio');
    if (!squadra.scelta) await this.dice(this.cosa('aiuto'), () => (Controller.modo === 'pad' ? this.t('aiutoController', { conferma: Controller.nome('conferma'), menu: Controller.nome('menu'), quest: Controller.nome('legenda') }) : this.t(this.tocca ? 'aiutoTocco' : 'aiutoTasti')));
  }
  async allaTorre() {
    const { partita: p } = this, { schermate } = p, indietro = () => this.formaGruppo(this.mappa.arrivi.torre);
    if (R.inCorso(p.stato)) return this.sospesa(this.cosa('porta'), indietro);
    indietro();
    schermate.vai(p.squadra.scelta ? 'torre' : 'eroi');   // anche con una zona sola si sceglie: c'è il piano terra
  }
  // Chi si unisce al gruppo aspetta fuori dalla torre: si avvicina, parla e poi segue gli altri
  async accoglie() {
    const { partita: p } = this, id = R.reclutaInArrivo(p.progressi), voci = D.personaggi[id].scena;
    this.arriva('borgo', 'torre');
    this.gruppo.slice(1).forEach((g, i) => { g.metti(this.capo.x + (i % 2 ? 1 : -1), this.capo.y, 'giu'); g.sprite.setVisible(true); });
    const [x, y] = MAPPE.borgo.recluta, chi = Object.assign(new Passante(this, ASPETTO.borgo.passi[id], x, y, 'su'), { id, casa: { x, y } });
    this.gente.push(chi);
    this.disegnaComandi();
    await this.pausa(500);
    while (chi.y > this.capo.y + 1) { chi.passo(chi.x, chi.y - 1); await this.pausa(ASPETTO.borgo.passo + 20); }
    const sole = this.sole('arrivi', id);
    for (let i = 0; i < voci.length; i++) await this.dice(this.eroe(voci[i] === this.rapito ? this.resta : voci[i]), () => (sole?.voci[i] ? this.t(`${sole.chiave}.${i}`) : p.t(`scene.${id}.${i}`)));
    R.accogli(p.progressi, id);
    p.salva();
    await this.dice(this.cosa('avviso'), () => p.t(`scene.nota.${id}`, { posti: R.postiCompagni(p.progressi) }));
    const viene = R.squadra(p.progressi).includes(id);
    if (!viene) {                             // la squadra è piena: va ad aspettare vicino alla torre
      const [X, Y] = MAPPE.borgo.riserve[p.progressi.reclute.filter(r => !R.squadra(p.progressi).includes(r)).indexOf(id)];
      while (chi.x !== X || chi.y !== Y) { chi.x !== X ? chi.passo(chi.x + Math.sign(X - chi.x), chi.y) : chi.passo(chi.x, chi.y + Math.sign(Y - chi.y)); await this.pausa(ASPETTO.borgo.passo + 20); }
    }
    this.gente.splice(this.gente.indexOf(chi), 1);
    this.formaGruppo();
    if (viene) this.gruppo.find(g => g.id === id).metti(chi.x, chi.y, 'su');
    this.togliDalMondo(chi.sprite);
    this.nascondiSovrapposti();
  }
  pausa(ms) { return new Promise(r => this.time.delayedCall(ms, r)); }

  // --- Riquadro del testo ------------------------------------------------------
  // Restituisce una promessa: finisce quando si è letto tutto, con il numero della risposta se ci sono scelte
  dice(chi, testo, scelte) {
    return new Promise(fine => { this.dialogo = { chi, testo, scelte, fine, pagina: 0, lettere: 0, cursore: 0 }; this.disegnaDialogo(); this.disegnaComandi(); });
  }
  disegnaDialogo() {
    const d = this.dialogo, q = this.riquadro, C = ASPETTO.colori, { x, y, largo, righe } = this.misure.dialogo;
    q.ripulisci(0, 0, largo);
    if (!d) return;
    if (this.vetrina) this.disegnaVetrina();
    const lato = d.chi.volto ? 68 : 0, segnato = Glossario.segna(d.testo(), this.partita.lingua, { dialogo: true });   // a sinistra il volto di chi parla
    const tutte = q.aCapo(segnato.testo, largo - 28 - lato).map(r => Glossario.leggi(r, segnato.ids)), a = righe * 15 + 34;
    d.pagine = Math.ceil(tutte.length / righe);
    d.pagina = Math.min(d.pagina, d.pagine - 1);
    d.righe = tutte.slice(d.pagina * righe, (d.pagina + 1) * righe);
    q.scheda(x, y, largo, a, C.fondo, C.testo, q.fondo, 2);
    if (lato) {
      const foglio = ASPETTO.borgo.passi[d.chi.volto], trama = this.textures.get(foglio), Y = y + Math.floor((a - 56) / 2);
      if (!trama.has('volto')) trama.add('volto', 0, ...(ASPETTO.borgo.volti[d.chi.volto] || [0, 0]), 16, 16);
      q.scheda(x + 10, Y, 56, 56, C.prato, C.oro, q.fondo, 2);
      const volto = this.add.image(x + 14, Y + 4, foglio, 'volto').setOrigin(0).setScale(3);
      if (this.gente.some(g => g.id === d.chi.volto && g.casa.ombra)) volto.setTint(ASPETTO.ambienteOmbre.nemici);   // chi è un'ombra lo è anche di faccia
      q.pezzi.add(volto);
    }
    d.x = x + 14 + lato;
    q.testo(d.x, y + 9, d.chi.nome(), d.chi.volto ? C.oro : C.tenue);
    d.scritte = d.righe.map((r, i) => q.testo(d.x, y + 27 + i * 15, '', C.testo));
    this.mostraLettere();
  }
  mostraLettere() {
    const d = this.dialogo, q = this.riquadro, C = ASPETTO.colori, { x, y, largo, righe } = this.misure.dialogo;
    let n = Math.floor(d.lettere);
    d.righe.forEach(({ pulita }, i) => { d.scritte[i].setText(pulita.slice(0, Math.max(0, n))); n -= pulita.length; });
    d.finita = n >= 0;
    if (!d.finita) return;
    d.righe.forEach(({ parole }, i) => q.sottolinea(d.x, y + 27 + i * 15, parole, (zona, id) => q.tocchi.push({ ...zona, parola: id, azione: () => this.nota.apri(id, this.partita) })));
    if (d.scelte && d.pagina === d.pagine - 1) {
      const voci = d.scelte.map(s => s()), l = Math.max(...voci.map(v => q.larga(v))) + 40, a = voci.length * 28 + 8, X = x + largo - l, Y = y - a - 4;
      q.scheda(X, Y, l, a, C.fondo, C.testo, q.fondo, 2);
      voci.forEach((v, i) => {
        const vivo = i === d.cursore;
        if (vivo) q.scheda(X + 4, Y + 4 + i * 28, l - 8, 28, C.scelta, C.bordoVivo, q.fondo, 1);
        q.testo(X + 18, Y + 13 + i * 28, v, vivo ? C.oro : C.testo);
        q.tocchi.push({ x: X, y: Y + 4 + i * 28, l, a: 28, azione: () => this.risponde(i) });
      });
    } else {                                  // il triangolino: c'è da andare avanti
      const tx = x + largo - 18, ty = y + righe * 15 + 22;
      q.fondo.fillStyle(C.oro);
      for (let i = 0; i < 4; i++) q.fondo.fillRect(tx + i, ty + i, 8 - i * 2, 1);
    }
  }
  scrivi(dt) {
    const d = this.dialogo;
    if (!d || d.finita) return;
    const prima = d.lettere;
    d.lettere += dt / ASPETTO.borgo.lettera;
    if (Math.floor(prima / 3) !== Math.floor(d.lettere / 3)) Effetti.parla(d.chi.volto);   // una lettera su tre
    this.mostraLettere();
  }
  avanti() {
    const d = this.dialogo;
    if (this.nota.aperta) return this.nota.chiudi();
    if (!d.finita) { d.lettere = 1e4; return this.mostraLettere(); }
    if (d.pagina < d.pagine - 1) { d.pagina++; d.lettere = 0; return this.disegnaDialogo(); }
    if (d.scelte) return this.risponde(d.cursore);
    this.risponde();
  }
  risponde(n) {
    if (n !== undefined) Effetti.fai('tocco');
    const { fine } = this.dialogo;
    this.nota.chiudi();
    this.dialogo = null;
    this.disegnaDialogo();
    this.disegnaComandi();
    fine(n);
  }
  cursore(passo) {
    const d = this.dialogo;
    if (!d.scelte || !d.finita || d.pagina < d.pagine - 1) return;
    d.cursore = (d.cursore + passo + d.scelte.length) % d.scelte.length;
    this.disegnaDialogo();
  }

  // Due bande nere si chiudono, si cambia posto, si riaprono
  async passa(cambia) {
    await this.muoviTenda(0, 1);
    cambia();
    if (!this.attivo) return this.tenda.clear();
    this.disegnaComandi();
    await this.muoviTenda(1, 0);
  }
  muoviTenda(da, a) {
    return new Promise(fine => this.tweens.addCounter({ from: da, to: a, duration: 200, onComplete: fine, onUpdate: tw => {
      const [x, y, l, h] = this.misure.vista, m = Math.ceil(h / 2 * tw.getValue());
      this.tenda.clear().fillStyle(ASPETTO.borgo.vuoto).fillRect(x, y, l, m).fillRect(x, y + h - m, l, m);
    } }));
  }

  // --- Comandi ---------------------------------------------------------------------
  creaComandi() {
    this.zona = this.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive();
    this.cameras.main.ignore(this.zona);
    this.input.addPointer(1);                 // un dito cammina, l'altro parla
    const sulla = p => {                      // la parte della croce sotto al dito
      const [cx, cy, b] = this.misure.croce, dx = p.x - cx, dy = p.y - cy;
      return Math.max(Math.abs(dx), Math.abs(dy)) < b * 2 && Math.hypot(dx, dy) > 6 ? versoDa(dx, dy) : null;
    };
    this.input.on('pointerdown', p => {
      this.premuto = { id: p.id, dialogo: this.dialogo, x: p.x, y: p.y };
      if (!this.dialogo) this.destinazione = null;
      if (this.dialogo || this.comandi.tocca(p.x, p.y)) return;
      if (this.croceVisibile && sulla(p)) { this.croce = { id: p.id, verso: sulla(p) }; this.premuto = null; return this.disegnaComandi(); }
      const [ax, ay, r] = this.misure.a;
      if (this.croceVisibile && Math.hypot(p.x - ax, p.y - ay) < r + 8) { this.premuto = null; this.strada = null; this.premiA(); }
    });
    this.input.on('pointermove', p => {
      if (this.croce?.id !== p.id) return;
      const verso = sulla(p);
      if (verso && verso !== this.croce.verso) { this.croce.verso = verso; this.disegnaComandi(); }
    });
    // I pulsanti agiscono al rilascio, come nelle altre schermate
    this.input.on('pointerup', p => {
      if (this.croce?.id === p.id) { this.croce = null; return this.disegnaComandi(); }
      const g = this.premuto;
      if (!g || g.id !== p.id) return;
      this.premuto = null;
      const pulsante = !this.nota.aperta && !this.dialogo && this.comandi.tocca(p.x, p.y);   // durante un dialogo un tocco va avanti, ovunque sia
      if (pulsante) return Effetti.tocco(pulsante.azione);
      if (this.dialogo) { if (g.dialogo !== this.dialogo) return; const s = this.riquadro.tocca(p.x, p.y); if (this.nota.aperta) return this.nota.chiudi(); const { scelte, finita, pagina, pagine } = this.dialogo; return s ? s.azione() : scelte && finita && pagina === pagine - 1 ? undefined : this.avanti(); }
      const [x, y, l, a] = this.misure.vista;
      if (this.bloccato || p.x < x || p.y < y || p.x >= x + l || p.y >= y + a) return;
      const w = this.cameras.main.getWorldPoint(p.x, p.y);
      this.vaiVerso(Math.floor(w.x / CASELLA), Math.floor(w.y / CASELLA));
    });
    const k = this.input.keyboard, K = Phaser.Input.Keyboard.KeyCodes, tasto = n => k.addKey(K[n], false);
    this.tasti = [['su', ['UP', 'W']], ['giu', ['DOWN', 'S']], ['sinistra', ['LEFT', 'A']], ['destra', ['RIGHT', 'D']]].map(([v, n]) => [v, n.map(tasto)]);
    k.on('keydown', e => {
      const { schermate } = this.partita;
      if (!this.attivo || schermate.tasto === e) return;   // lo stesso tasto ha appena chiuso una pagina
      schermate.tasto = e;
      if (e.repeat) return;
      if (['Enter', ' ', 'z', 'Z', 'e', 'E'].includes(e.key)) { if (!this.dialogo) this.strada = this.destinazione = null; return this.premiA(); }
      if (this.dialogo && ['i', 'I'].includes(e.key)) return Controller.nelDialogo('spiega', this);
      if (this.nota.aperta) return this.nota.chiudi();
      if (this.dialogo) { if (['ArrowUp', 'w'].includes(e.key)) this.cursore(-1); if (['ArrowDown', 's'].includes(e.key)) this.cursore(1); return; }
      if (e.key === 'Escape' && !this.bloccato) schermate.vai('menu');
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['q', 'Q'].includes(e.key)) this.alleQuest();
      if (['m', 'M'].includes(e.key)) this.allaMappa();
    });
  }
  get tocca() { return this.dito.matches; }
  get croceVisibile() { return this.tocca; }
  // Da PC non ci sono comandi sullo schermo: in verticale la mappa prende anche il loro posto
  get misure() {
    const { borgo: B, largo, alto } = this.formato;
    return this.tocca || !B.pannello ? B : { ...B, pannello: null, vista: [0, 0, largo, alto], dialogo: { ...B.dialogo, y: B.dialogo.y + B.pannello[3] } };
  }

  // La mappa del borgo deve coprire tutta la vista: su una finestra larga si ingrandisce di più, sempre a numeri interi.
  // Con un'interfaccia più piccola della misura piena, il mondo si ingrandisce per restare grande uguale
  get zoom() {
    const { zoom, riempi } = ASPETTO.borgo, t = MAPPE[riempi].terreno, [, , l, a] = this.misure.vista;
    return Math.max(Math.round(zoom * Scala.piena / Scala.attuale), Math.ceil(l / (t[0].length * CASELLA)), Math.ceil(a / (t.length * CASELLA)));
  }
  disponi() {
    const F = this.formato = this.partita.stanza.formato, [x, y, l, a] = this.misure.vista;
    this.cameras.main.setViewport(x, y, l, a).setZoom(this.zoom);
    this.schermo.setViewport(0, 0, F.largo, F.alto);
    this.zona.setSize(F.largo, F.alto);
    document.documentElement.lang = this.partita.lingua;
    document.title = this.t('titolo');
    this.nota.chiudi();
    this.inquadra();
    this.obiettivo = null;                    // da una pagina può essere cambiata, e così la lingua
    this.disegnaComandi();
    this.disegnaDialogo();
  }
  // Il protagonista sta al centro, ma non si guarda mai oltre il bordo della mappa
  inquadra() {
    const cam = this.cameras.main, m = this.mappa.terreno, lato = (centro, mappa, vista) => {
      const mezza = vista / cam.zoom / 2;
      return Math.round((mappa <= mezza * 2 ? mappa / 2 : Math.max(mezza, Math.min(mappa - mezza, centro))) - vista / 2);
    };
    cam.setScroll(lato(this.capo.px, m[0].length * CASELLA, cam.width), lato(this.capo.py - 8, m.length * CASELLA, cam.height));
  }
  disegnaComandi() {
    const F = this.formato, B = this.misure, c = this.comandi, C = ASPETTO.colori, p = this.partita, S = p.schermate, g = c.fondo;
    c.ripulisci(0, 0, F.largo);
    if (B.pannello) { const [x, y, l, a] = B.pannello; g.fillStyle(C.spento); g.fillRect(x, y, l, a); g.fillStyle(C.bordo); g.fillRect(x, y, l, 2); }
    if (this.obiettivo?.mappa !== this.mappa) this.leggiQuest();
    // Da destra: la mappa in piccolo, nell'angolo, e il menu. Lingua e schermo intero stanno nel menu
    const mappina = this.postoMappina(), tasti = mappina.l + 4 + 36 + 4;
    // Quelle che servono dove si è, su più righe se arriverebbero ai pulsanti. Cartello e lapide vengono sotto
    const valute = c.righeValute(Valute.posto(this.nome, p.progressi), F.largo - tasti - 28), alte = valute.length ? 26 + (valute.length - 1) * PASSO_VALUTE.riga : 0, sotto = Math.max(42, 4 + alte + 6);
    if (alte) c.scheda(4, 4, Math.max(...valute.map(r => r.largo)) + 16, alte, C.fondo, C.bordo);
    c.valute(12, 11, valute);
    this.bottoneMappina();
    c.bottone(F.largo - tasti, 4, 36, 30, '', () => { if (!this.bloccato) S.vai('menu'); }, { icona: 'ingranaggio', tasto: 'menu' });
    const segui = this.disegnaSegui(alte ? 4 + alte + 4 : 4, F.largo - tasti);
    let detto = null;
    if (this.cartello) {
      const nome = this.t('luoghi.' + this.nome), w = c.larga(nome) + 28, [x, y] = this.accantoASegui(w, 26, sotto, segui);
      detto = { x, y, l: w, a: 26 };
      c.scheda(x, y, w, 26, C.scheda, C.bordoVivo, g, 2);
      c.centrata(x, y + 8, w, nome, C.oro);
    } else if (this.lapide && !this.dialogo) {   // davanti a una tomba aperta: di chi è, e a chi servono le sue lacrime
      const righe = [[p.nomeCapo(this.lapide), C.oro], [S.serve(this.lapide), C.lacrima]].filter(([testo]) => testo), w = Math.max(...righe.map(([testo]) => c.larga(testo))) + 28, a = 10 + righe.length * 16, [x, y] = this.accantoASegui(w, a, sotto, segui);
      detto = { x, y, l: w, a };
      c.scheda(x, y, w, a, C.scheda, C.bordo, g, 2);
      righe.forEach(([testo, colore], i) => c.centrata(x, y + 8 + i * 16, w, testo, colore));
    }
    this.occupati(segui, detto, { x: 4, y: 4, l: alte && Math.max(...valute.map(r => r.largo)) + 16, a: alte }, { x: F.largo - tasti, y: 4, l: 36, a: 36 }, mappina);
    if (!this.croceVisibile || (this.dialogo && !B.pannello)) return;
    const [cx, cy, b] = B.croce, m = Math.floor(b / 2), verso = this.croce?.verso;
    c.scheda(cx - m - b, cy - m, b * 2 + m * 2, m * 2, C.scheda, C.testo, g, 2);
    c.scheda(cx - m, cy - m - b, m * 2, b * 2 + m * 2, C.scheda, C.testo, g, 2);
    g.fillStyle(C.scheda); g.fillRect(cx - m - 2, cy - m + 2, m * 2 + 4, m * 2 - 4);
    for (const [v, [dx, dy]] of Object.entries(VERSI)) {   // una freccia per braccio, piena quando si preme
      const x = cx + dx * b, y = cy + dy * b;
      g.fillStyle(v === verso ? C.oro : C.tenue);
      for (let i = 0; i < 8; i++) {
        const s = i - 4;
        if (dx) g.fillRect(x + dx * s - (dx < 0 ? 1 : 0), y - (7 - i), 1, (7 - i) * 2); else g.fillRect(x - (7 - i), y + dy * s - (dy < 0 ? 1 : 0), (7 - i) * 2, 1);
      }
    }
    const [ax, ay, r] = B.a, vivo = this.vivo || !!this.dialogo;
    for (const [raggio, colore] of [[r, vivo ? C.bordoVivo : C.testo], [r - 2, vivo ? C.scelta : C.scheda]]) {
      g.fillStyle(colore);
      for (let y = -raggio; y <= raggio; y++) { const w = Math.floor(Math.sqrt(raggio * raggio - y * y)); g.fillRect(ax - w, ay + y, w * 2 + 1, 1); }
    }
    c.testo(ax - c.larga('A') + 1, ay - 11, 'A', vivo ? C.oro : C.testo, 2);
  }
}
