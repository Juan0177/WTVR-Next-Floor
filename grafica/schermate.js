/* SCHERMATE: menu, skill tree e riposo. La scheda dei personaggi è in scheda.js, il negozio in negozio.js, la sala d'armi in bottega.js, la scelta del buff in buff.js, la fine della run in fine.js.
   Una scena sopra alla stanza e al borgo. Ogni schermata descrive il suo contenuto dall'alto in basso; qui si pensa
   a disporlo nei due formati, a farlo scorrere e a capire che cosa si è toccato. */
class Foglio extends Mattoni {
  constructor(scena, profondita) { super(scena, profondita); this.tocchi = []; }
  ripulisci(x, y, largo) { this.pulisci(); this.tocchi = []; this.visti = new Set(); Object.assign(this, { x, y, largo }); }
  // Chi ha un raggio si prende anche toccando lì vicino: vince il più vicino al dito
  tocca(px, py) {
    const lontano = t => Math.hypot(px - t.x - t.l / 2, py - t.y - t.a / 2), vivi = this.tocchi.filter(t => !t.ferma);
    return vivi.find(t => px >= t.x && px < t.x + t.l && py >= t.y && py < t.y + t.a) || vivi.filter(t => lontano(t) < t.raggio).sort((a, b) => lontano(a) - lontano(b))[0];
  }

  centrata(x, y, l, testo, colore, scala = 1) { return this.testo(x + Math.floor((l - this.larga(testo) * scala) / 2), y, testo, colore, scala); }
  // Un cerchio pieno, a righe di pixel interi: r è il raggio, il centro è un pixel
  tondo(x, y, r, colore) {
    this.fondo.fillStyle(colore);
    const largo = d => Math.floor(Math.sqrt(r * r + r * 0.8 - d * d));
    for (let d = -r, da = d; d <= r; d++) if (d === r || largo(d + 1) !== largo(d)) { this.fondo.fillRect(x - largo(d), y + da, largo(d) * 2 + 1, d - da + 1); da = d + 1; }
  }
  // Una linea che passa per i punti, spessa quanto si vuole, senza bordi sfumati
  tratto(punti, colore, spesso = 1) {
    const meta = Math.floor(spesso / 2);
    this.fondo.fillStyle(colore);
    punti.slice(1).forEach((b, i) => {
      const a = punti[i], passi = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1), sta = k => ({ x: Math.round(a.x + (b.x - a.x) * k / passi), y: Math.round(a.y + (b.y - a.y) * k / passi) });
      // I passi sulla stessa riga o sulla stessa colonna sono un rettangolo solo
      for (let k = 0, da = sta(0); k <= passi; k++) {
        const qui = sta(k), poi = k < passi && sta(k + 1);
        if (poi && (poi.x === da.x || poi.y === da.y)) continue;
        this.fondo.fillRect(Math.min(da.x, qui.x) - meta, Math.min(da.y, qui.y) - meta, Math.abs(qui.x - da.x) + spesso, Math.abs(qui.y - da.y) + spesso);
        da = poi;
      }
    });
  }
  titolo(testo, colore = ASPETTO.colori.oro) {
    this.aCapo(testo, this.largo).forEach(r => { this.centrata(this.x, this.y, this.largo, r, colore); this.y += 14; });
    this.y += 6;
  }
  paragrafo(testo, colore = ASPETTO.colori.tenue, centro = false) {
    for (const r of this.aCapo(testo, this.largo)) { centro ? this.centrata(this.x, this.y, this.largo, r, colore) : this.testo(this.x, this.y, r, colore); this.y += 14; }
    this.y += 6;
  }

  // Un riquadro da toccare. righe: testi o { testo, colore }. stato: la riga in fondo, di solito il prezzo
  // mosse: nelle righe si possono toccare anche i nomi delle mosse, per rileggere che cosa fanno
  // teste: i nemici da mostrare in fila sul fondo. squadra: gli eroi, in fila sotto al titolo. conto: ciò che si legge a destra del titolo
  // piede: { testo, costo, azione }, un pulsante suo in fondo alla carta, per esempio per più livelli insieme
  // Una riga può avere anche la sua icona. piana: senza parole da spiegare. quadro: { disegna(x, y), bordo }, a sinistra di tutto un disegno grande come nel negozio
  carta(voce) {
    const { conto = '', teste = [], squadra = [], colore, icona, azione, spenta, fatta, scelta, quadro, piede } = voce, C = ASPETTO.colori, { x, y, largo: l } = this, { partita } = this.scena;
    const { elenco, coda, n, fila, a, rientro, sotto } = this.misura(voce), X = x + 8 + rientro;
    this.scheda(x, y, l, a, scelta ? C.scelta : fatta ? C.fatta : spenta ? C.spento : C.scheda, scelta ? C.bordoVivo : fatta ? C.bene : spenta ? C.bordo : 0x8a93bd, this.fondo, scelta ? 2 : 1);
    if (quadro) { const [vl, va] = ASPETTO.negozio.vetrina; this.scheda(x + 7, y + 7, vl + 2, va + 2, C.fondo, quadro.bordo); quadro.disegna(x + 8, y + 8); }
    if (icona) this.icona(X - 1, y + 6, icona);
    if (conto) this.testo(x + l - 8 - this.larga(conto), y + 8, conto, C.oro);
    if (squadra.length) this.ritratti(X, y + 10 + n * 14, squadra);
    elenco.forEach(([t, c, parole = [], segno, prima], i) => {
      const Y = y + 8 + i * 14 + (i < n ? 0 : fila);
      if (segno && prima) this.icona(X - 1, Y - 2, segno);
      this.testo(X + ((i < n ? icona : segno) ? 18 : 0), Y, t, c);
      this.sottolinea(X, Y, parole, (zona, id) => this.tocchi.push({ ...zona, parola: id, azione: () => this.scena.spiegazione.apri(id, partita) }));
    });
    coda.forEach((t, i) => this.testo(X, y + a - sotto - 6 - (coda.length - i) * 14, t, colore ?? (fatta ? C.bene : spenta ? C.male : C.oro)));
    teste.forEach((tipo, i) => this.ritratto(X + i * 24, y + a - 28, { tipo, lato: 'nemici' }));
    if (azione) this.tocchi.push({ x, y, l, a: a - sotto, azione, ferma: !!(spenta || fatta) });   // ferma: ci passa solo il cursore del controller, per leggerla. Il piede resta fuori: sono due cose diverse da scegliere
    if (piede) this.bottoneLivelli(x + 6, y + a - 6 - ASPETTO.livelli.piede, l - 12, ASPETTO.livelli.piede, piede.testo, piede.costo, piede.azione, { inFila: true });
    this.y += a + 6;
  }
  // Le righe di una carta larga quanto la colonna, e quanto è alta. rientro: lo spazio per il quadro
  misura({ titolo, conto = '', righe = [], teste = [], squadra = [], stato, icona, spenta, quadro, piede, minimo = 0, mosse = false, chi = null }) {   // chi: di chi parla, per spiegare energia e ulti
    const C = ASPETTO.colori, [vl, va] = ASPETTO.negozio.vetrina, rientro = quadro ? vl + 8 : 0, dentro = this.largo - 16 - rientro;
    const elenco = this.aCapo(titolo, dentro - (icona ? 18 : 0) - (conto ? this.larga(conto) + 8 : 0)).map(t => [t, spenta ? C.tenue : C.testo]);
    const n = elenco.length, fila = squadra.length ? 32 : righe[0]?.icona ? 4 : 0;   // lo spazio tra il titolo e il resto
    for (const r of righe) {
      if (r.piana || r.icona) { this.aCapo(r.testo, dentro - (r.icona ? 18 : 0)).forEach((t, i) => elenco.push([t, r.colore ?? C.tenue, [], r.icona, !i])); continue; }
      const { testo, ids } = Glossario.segna(r.testo ?? r, this.scena.partita.lingua, { mosse, tranne: titolo, visti: this.visti, chi });
      for (const t of this.aCapo(testo, dentro)) { const { pulita, parole } = Glossario.leggi(t, ids); elenco.push([pulita, r.colore ?? C.tenue, parole]); }
    }
    const coda = stato ? this.aCapo(stato, dentro) : [], sotto = piede ? ASPETTO.livelli.piede + 8 : 0, a = Math.max(minimo, quadro ? va + 16 : 0, sotto + (elenco.length + coda.length) * 14 + 14 + (coda.length ? 4 : 0) + (teste.length ? 24 : 0) + fila);
    return { elenco, coda, n, fila, a, rientro, sotto };
  }
  // Gli eroi uno accanto all'altro, con un posto vuoto per ognuno che manca
  ritratti(x, y, squadra, posti = squadra.length, ombra = () => false) {   // ombra: di chi si vede solo la sagoma
    const C = ASPETTO.colori;
    for (let i = 0; i < Math.max(squadra.length, posti); i++) {
      const X = x + i * 28, tipo = squadra[i];
      this.scheda(X, y, 26, 26, C.spento, tipo ? C.bene : C.bordo);
      if (!tipo) continue;
      this.fondo.fillStyle(ombra(tipo) ? C.bordo : this.colore({ tipo })); this.fondo.fillRect(X + 2, y + 2, 22, 22);
      const o = this.ritratto(X + 3, y + 3, { tipo, lato: 'eroi' });
      if (ombra(tipo)) o.setTint(ASPETTO.borgo.vetrina.nera).setTintMode(Phaser.TintModes?.FILL);
    }
  }
  bottone(x, y, l, a, testo, azione, { pericolo, vivo, icona, spento, tasto, senzaNumero } = {}) {
    while (testo && this.larga(testo) + (icona ? 18 : 0) > l - 6) testo = testo.slice(0, -1);   // solo con i nomi più larghi
    const C = ASPETTO.colori, w = (testo ? this.larga(testo) : 0) + (icona ? (testo ? 18 : 13) : 0), X = x + Math.floor((l - w) / 2);
    this.scheda(x, y, l, a, pericolo ? C.pericolo : spento ? C.spento : C.scheda, vivo ? C.bordoVivo : pericolo ? C.male : 0x8a93bd, this.fondo, vivo ? 2 : 1);
    if (icona) this.icona(X, y + Math.floor(a / 2) - 6, icona);
    if (testo) this.testo(X + (icona ? 18 : 0), y + Math.floor(a / 2) - 5, testo, spento ? C.tenue : C.testo);
    this.tocchi.push({ x, y, l, a, azione, bottone: true, vivo, tasto, senzaNumero, ferma: !!spento });
  }
  // Un pulsante che alza dei livelli: che cosa fa, e sotto quanto costa con la sua icona. costo: { valuta: numero }. in fila: tutto su una riga, dove il pulsante è largo e basso
  bottoneLivelli(x, y, l, a, testo, costo, azione, come = {}) {
    const C = ASPETTO.colori, [[valuta, numero]] = Object.entries(costo), quanto = this.scena.partita.cifra(numero), { icona, colore } = ASPETTO.valute[valuta], { passo } = ASPETTO.livelli, detto = this.larga(testo), prezzo = passo + this.larga(quanto);
    this.bottone(x, y, l, a, '', azione, come);
    const inFila = come.inFila, X = x + Math.floor((l - (inFila ? detto + 10 + prezzo : detto)) / 2), PX = inFila ? X + detto + 10 : x + Math.floor((l - prezzo) / 2), Y = inFila ? y + Math.floor((a - 11) / 2) : y + a - 29, PY = inFila ? Y : Y + 15;   // in due righe le scritte stanno in basso: sul bordo di sopra c'è il nome del tasto
    this.testo(X, Y, testo, come.spento ? C.tenue : C.testo);
    this.icona(PX, PY - (inFila ? 2 : 1), icona).setAlpha(come.spento ? 0.45 : 1);
    this.testo(PX + passo, PY, quanto, come.spento ? C.tenue : colore);
  }
  // Quanto deve essere largo in due righe, con 8 punti di margine
  largoLivelli(testo, costo) { return Math.max(this.larga(testo), ASPETTO.livelli.passo + this.larga(this.scena.partita.cifra(Object.values(costo)[0]))) + 16; }
  // Pulsanti in fila, a capo quando non ci stanno, centrati
  largoPulsante(v) { return Math.max(76, this.larga(v.testo) + (v.icona ? 18 : 0) + 20); }
  largaFila(r) { return r.reduce((t, v) => t + this.largoPulsante(v) + 6, -6); }
  inFile(voci) {
    const righe = [[]];
    for (const v of voci.filter(Boolean)) { if (righe.at(-1).length && this.largaFila([...righe.at(-1), v]) > this.largo) righe.push([]); righe.at(-1).push(v); }
    return righe;
  }
  fila(voci, a = 34, stacco = 6) {            // stacco: tra una riga e l'altra
    for (const r of this.inFile(voci)) {
      let x = this.x + Math.floor((this.largo - this.largaFila(r)) / 2);
      for (const v of r) { const l = this.largoPulsante(v); this.bottone(x, this.y, l, a, v.testo, v.azione, v); x += l + 6; }
      this.y += a + stacco;
    }
  }
  // Una barra da trascinare, da 0 a 100: sopra che cosa regola e quanto vale. cambia(valore) riceve il valore nuovo, già a passi
  // regola e passo sono per chi la tocca: regola(x) la porta dove sta il dito, passo(verso) la sposta di uno
  regolatore(titolo, scritto, valore, scatto, cambia) {
    const C = ASPETTO.colori, { largo, alto, binario, pomello: [pl, pa] } = ASPETTO.regolatore, l = Math.min(this.largo, largo), x = this.x + Math.floor((this.largo - l) / 2), corsa = l - pl, X = x + Math.round(corsa * valore / 100), y = this.y + 17, m = y + alto / 2;
    const porta = v => { const nuovo = Math.max(0, Math.min(100, Math.round(v / scatto) * scatto)); if (nuovo !== valore) { valore = nuovo; cambia(nuovo); } };
    this.testo(x, this.y, titolo, C.testo);
    this.testo(x + l - this.larga(scritto), this.y, scritto, valore ? C.oro : C.tenue);
    this.scheda(x, m - binario / 2, l, binario, C.spento, 0x8a93bd);
    if (valore) { this.fondo.fillStyle(C.oro); this.fondo.fillRect(x + 2, m - binario / 2 + 2, X - x, binario - 4); }
    this.scheda(X, m - pa / 2, pl, pa, C.scheda, C.bordoVivo, this.fondo, 2);
    this.tocchi.push({ x, y, l, a: alto, azione: () => {}, regola: px => porta((px - x - pl / 2) / corsa * 100), passo: verso => porta(valore + verso * scatto) });
    this.y = y + alto + 2;
  }
  // Quante colonne larghe almeno minimo ci stanno, e quanto è larga ognuna
  inColonne(voci, minimo) { const quante = Math.max(1, Math.min(voci, Math.floor((this.largo + 8) / (minimo + 8)))); return [quante, Math.floor((this.largo - (quante - 1) * 8) / quante)]; }
  // Carte affiancate, alte uguali in ogni riga
  carte(voci, minimo) {
    const [quante, l] = this.inColonne(voci.length, minimo), { largo } = this;
    for (let i = 0; i < voci.length; i += quante) {
      const riga = voci.slice(i, i + quante), visti = new Set(this.visti);
      this.largo = l;
      const alta = Math.max(...riga.map(v => this.misura(v).a));
      Object.assign(this, { largo, visti });   // misurandole si sono già segnate le parole da spiegare
      const { x, y } = this;
      riga.forEach((v, k) => { Object.assign(this, { x: x + k * (l + 8), y, largo: l }); this.carta({ ...v, minimo: alta }); });
      Object.assign(this, { x, largo });
    }
  }
  // Ogni funzione riempie una colonna. Se non ci stanno tutte affiancate vanno a capo
  colonne(funzioni, minimo = 146) {
    const { x, largo } = this, [quante, l] = this.inColonne(funzioni.length, minimo);
    for (let i = 0; i < funzioni.length; i += quante) {
      const y = this.y;
      let fondo = y;
      funzioni.slice(i, i + quante).forEach((f, k) => {
        Object.assign(this, { x: x + k * (l + 8), y, largo: l });
        f();
        fondo = Math.max(fondo, this.y);
      });
      Object.assign(this, { x, y: fondo, largo });
    }
  }
}

// Queste si aprono anche dalla pausa di uno scontro: ci tornano, e intanto resta tutto fermo
const DALLA_PAUSA = ['bestiario', 'elencoQuest'];

class Schermate extends Phaser.Scene {
  constructor() { super('schermate'); }

  create() {
    this.partita = this.scene.get('stanza').partita;
    this.luogo = null;                        // quale schermata è aperta: una chiave di "luoghi", o null
    this.avviso = null;                       // chiave di TESTI, se il salvataggio ha un problema
    this.nota = null;                         // { chiave, valori, male }: esito dell'ultimo file, si vede una volta nel menu
    this.base = 'titolo';                     // da dove si è aperto il menu: 'titolo' o 'villaggio'
    Object.assign(this, { scorre: 0, scorreX: 0, massimo: 0, massimoX: 0, velocita: 0, velocitaX: 0 });   // di lato si scorre solo lo skill tree ingrandito
    this.zoom = 1;                            // quanto è ingrandito lo skill tree: a 1 si vede tutto
    this.cornice = new Foglio(this, 10);
    this.corpo = new Foglio(this, 10);
    this.spiegazione = new Nota(this, 40);
    // Il contenuto che scorre ha un'inquadratura sua: ciò che esce dal riquadro viene tagliato di netto
    this.taglio = this.cameras.add(0, 0, 10, 10);
    this.taglio.ignore([this.spiegazione.fondo, this.spiegazione.pezzi, this.cornice.fondo, this.cornice.pezzi]);
    this.cameras.main.ignore([this.corpo.fondo, this.corpo.pezzi, this.spiegazione.fondo, this.spiegazione.pezzi]);
    // La torre accanto alla scelta della zona: è un disegno più grande del suo posto, quindi ha un'inquadratura anche lei
    this.torreVista = this.cameras.add(0, 0, 10, 10);
    this.quadro = new QuadroTorre(this, 5);
    this.quadroBuco = new QuadroBuco(this, 5);   // a Ribalta la torre va in giù
    this.sopra = this.cameras.add(0, 0, 10, 10);   // la spiegazione copre tutto il resto
    this.sopra.ignore([this.cornice.fondo, this.cornice.pezzi, this.corpo.fondo, this.corpo.pezzi]);
    this.torreVista.ignore([this.cornice.fondo, this.cornice.pezzi, this.corpo.fondo, this.corpo.pezzi, this.spiegazione.fondo, this.spiegazione.pezzi]);
    for (const c of [this.cameras.main, this.taglio, this.sopra]) c.ignore([this.quadro.fondo, this.quadro.pezzi, this.quadroBuco.fondo, this.quadroBuco.pezzi]);
    this.creaTocchi();
    Suono.cambiato = () => { if (['titolo', 'menu', 'pausa'].includes(this.luogo)) this.rifai(); };   // accesa o spenta con il tasto 0
    Installa.cambiata = () => { if (['titolo', 'menu'].includes(this.luogo)) this.daRifare = true; };
    this.partita.avvia(this);
  }

  // --- Tocco e scorrimento ---------------------------------------------
  creaTocchi() {
    this.zona = this.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive();
    let giu = null, pizzico = null;
    // Due dita sullo skill tree: il punto dell'albero che sta in mezzo a loro resta lì in mezzo
    const sotto = p => { const { x, y, width, height } = this.taglio; return this.cornice.tocca(p.x, p.y) || (p.x >= x && p.x < x + width && p.y >= y && p.y < y + height && this.corpo.tocca(p.x - x + this.scorreX, p.y - y + this.scorre)); };
    const regola = p => giu.barra.regola(p.x - this.taglio.x + this.scorreX);   // la barra presa resta la stessa anche se intanto la pagina si ridisegna
    const dita = () => [this.input.pointer1, this.input.pointer2].filter(p => p?.isDown), tra = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, lontane: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) });
    const altrui = p => giu?.barra && giu.dito !== p && giu.dito.isDown;   // finché un dito tiene la barra, gli altri non contano
    this.zona.on('pointerdown', p => {
      if (altrui(p)) return;
      if (this.campo) { if (p.event.target === this.campo) return; this.campo.blur(); }   // un tocco fuori dal campo del nome lo chiude; quelli dentro sono suoi
      giu = { x: p.x, y: p.y, ultimo: { x: p.x, y: p.y }, tempo: p.time, mosso: false, dito: p };
      this.velocita = this.velocitaX = 0;
      const t = !this.spiegazione.aperta && dita().length < 2 && sotto(p);
      if (t?.regola) { giu.barra = t; if (!p.wasTouch) { giu.presa = true; regola(p); } }   // con il dito si aspetta di sapere se vuole la barra o scorrere la pagina
      pizzico = this.nellAlbero() && dita().length === 2 ? { ...tra(dita()), zoom: this.zoom, punto: this.puntoAlbero(tra(dita())) } : null;
    });
    this.zona.on('pointermove', p => {
      if (!giu || !p.isDown) { if (this.luogo === 'titolo') this.indica(this.cornice.tocca(p.x, p.y)?.voce); return; }
      if (pizzico && dita().length === 2) { const ora = tra(dita()); return this.zoomaA(pizzico.zoom * ora.lontane / pizzico.lontane, ora, pizzico.punto); }
      if (altrui(p)) return;
      if (giu.barra && !giu.presa) {
        const dx = Math.abs(p.x - giu.x), dy = Math.abs(p.y - giu.y);
        if (Math.max(dx, dy) > 5) { if (dx >= dy) giu.presa = true; else giu.barra = null; }
      }
      if (giu.presa) return regola(p);
      if (Math.abs(p.y - giu.y) > 5 || (this.massimoX && Math.abs(p.x - giu.x) > 5)) giu.mosso = true;
      if (!giu.mosso) return;
      const passo = Math.max(8, p.time - giu.tempo) / 1000, dx = giu.ultimo.x - p.x, dy = giu.ultimo.y - p.y;
      this.velocita = dy / passo; this.velocitaX = dx / passo;
      this.vaiA(this.scorre + dy, this.scorreX + dx);
      giu.ultimo = { x: p.x, y: p.y }; giu.tempo = p.time;
    });
    // Si agisce al rilascio, e nello stesso istante: solo così il browser apre file, condivisione e schermo intero
    this.zona.on('pointerup', p => {
      if (pizzico) {                          // il dito che resta continua a spostare l'albero, ma non tocca niente
        const [resta] = dita();
        pizzico = null;
        giu = resta ? { x: resta.x, y: resta.y, ultimo: { x: resta.x, y: resta.y }, tempo: p.time, mosso: true } : null;
        return;
      }
      if (altrui(p)) return;
      if (giu?.barra) { regola(p); giu = null; return Effetti.fai('tocco', { storto: 0 }); }   // così si sente subito quanto sono forti gli effetti
      const g = giu;
      giu = null;
      if (!g || g.mosso) { if (g && p.time - g.tempo > 80) this.velocita = this.velocitaX = 0; return; }
      if (this.spiegazione.aperta) return this.spiegazione.chiudi();
      const t = sotto(p);
      if (t) Effetti.tocco(t.azione);
    });
    this.input.on('wheel', (p, sopra, dx, dy) => {
      if (!this.luogo || this.campo) return;
      if (!this.nellAlbero()) return this.vaiA(this.scorre + Math.sign(dy) * 42);
      // Con ctrlKey arrivano due dita su un touchpad, a passi piccoli; Firefox conta a righe
      const quanto = dy * (p.event?.deltaMode === 1 ? 33 : p.event?.ctrlKey ? 6 : 1);
      this.zooma(Math.exp(-Math.max(-150, Math.min(150, quanto)) * 0.0015), p);
    });
    this.input.keyboard?.on('keydown-ESC', e => { if (!this.indietro && !this.spiegazione.aperta || this.tasto === e) return; this.tasto = e; this.spiegazione.aperta ? this.spiegazione.chiudi() : this.indietro(); });
    this.input.keyboard?.on('keydown', e => { this.tastoTitolo(e); this.tastoTorre(e); this.tastoTomba(e); this.tastoTab(e); this.tastoZoom(e); this.tastoNegozio(e); this.tastoSubstat(e); this.tastoParti(e); this.tastoUlti(e); this.tastoElenco(e); this.tastoSalvate(e); this.tastoIngaggi(e); this.tastoMappa(e); });
  }
  // Lo skill tree e il negozio hanno ognuno una pagina loro, e una sezione nella sala d'armi (bottega.js): i tasti valgono in tutte e due
  nellAlbero() { return this.luogo === 'albero' || (this.luogo === 'bottega' && this.parte === 'albero'); }
  alBanco() { return this.luogo === 'negozio' || (this.luogo === 'bottega' && this.parte === 'gear'); }
  // Sul titolo si sceglie anche con le frecce e Invio
  indica(i) { if (i !== undefined && i !== this.voce) { this.voce = i; this.rifai(); } }
  tastoTitolo(e) {
    if (this.luogo !== 'titolo' || this.tasto === e || e.repeat) return;
    const quante = this.voci.length, passo = { ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1 }[e.key];
    if (passo) return this.indica((this.voce + passo + quante) % quante);
    if (!['Enter', ' '].includes(e.key)) return;
    this.tasto = e;                           // il borgo non deve leggere lo stesso tasto
    Effetti.tocco(this.voci[this.voce].azione);
  }
  // I piani della torre dal basso: le zone aperte, quelle che si sono chiuse perché uno dei due è stato rapito e, in cima, quelle in lavorazione
  zoneTorre() {
    const { progressi, scoperte } = this.partita, aperte = this.partita.zoneQui(), senza = R.chiusePerAssenza(progressi, scoperte);
    if (this.partita.aRibalta) return aperte.map(id => ({ id })).reverse();   // la più profonda è la più bassa: su e giù vanno come nel disegno
    return [...Object.keys(D.regioni).filter(id => aperte.includes(id) || senza.includes(id)).map(id => ({ id, senza: !aperte.includes(id) })), ...R.regioniProssime(progressi).map(id => ({ id, prossima: true }))];
  }
  // Davanti alla torre le frecce salgono e scendono di un piano, Invio entra
  tastoTorre(e) {
    if (this.luogo !== 'torre' || this.spiegazione.aperta || this.tasto === e || e.repeat) return;
    const aperte = [...(this.partita.aRibalta ? [] : [...(this.partita.sotterranei ? ['ondate'] : []), 'scuola']), ...this.zoneTorre().map(z => z.id)], passo = { ArrowUp: 1, w: 1, W: 1, ArrowDown: -1, s: -1, S: -1 }[e.key], id = aperte[aperte.indexOf(this.regioneScelta) + passo];
    if (id) return this.scegliZona(id);
    if (e.key !== 'Enter') return;
    this.tasto = e;                           // chi si apre dopo non deve leggere lo stesso tasto
    this.entraNellaTorre();
  }
  // Davanti a una tomba le frecce di lato, più e meno cambiano quante volte la si affronta; Invio comincia, anche alla Stampede e nella Vena
  tastoTomba(e) {
    if (!['tomba', 'stampede', 'vena'].includes(this.luogo) || this.spiegazione.aperta || this.tasto === e || e.ctrlKey || e.metaKey || e.altKey) return;
    const passo = { ArrowRight: 1, '+': 1, '=': 1, ArrowLeft: -1, '-': -1 }[e.key];
    if (passo && this.luogo === 'tomba') return this.cambiaVolte(passo);
    if (e.repeat || e.key !== 'Enter') return;
    this.tasto = e;
    if (this.luogo === 'stampede') this.partita.scendeNellaFossa(); else if (this.luogo === 'vena') this.entraVena(); else this.sfidaTomba();
  }
  // Dove ci sono le tab, Q ed E o le frecce di lato aprono quella prima e quella dopo
  tastoTab(e) {
    if (!this.luogo || !this.cambiaTab || this.campo || this.spiegazione.aperta || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const passo = { q: -1, Q: -1, ArrowLeft: -1, e: 1, E: 1, ArrowRight: 1 }[e.key];
    if (!passo || (this.luogo === 'bestiario' && e.key.startsWith('Arrow'))) return;   // lì le frecce passano da una casella all'altra
    this.tasto = e;
    this.cambiaTab(passo);
  }
  tastoZoom(e) {
    const { passo } = ASPETTO.albero.zoom, quanto = { '+': passo, '=': passo, '-': 1 / passo }[e.key];
    if (quanto && this.nellAlbero() && !this.spiegazione.aperta && !e.ctrlKey && !e.metaKey) this.zooma(quanto);
  }
  // Lo skill tree ingrandito o rimpicciolito. verso: il punto dello schermo che resta fermo; senza, il nodo scelto se si vede, oppure il centro
  zooma(quanto, verso) {
    const { x, y, width, height } = this.taglio, dentro = p => p.x >= x && p.x < x + width && p.y >= y && p.y < y + height, nodo = this.corpo.tocchi.find(t => t.primo);
    const suo = nodo && { x: x + nodo.x + nodo.l / 2 - this.scorreX, y: y + nodo.y + nodo.a / 2 - this.scorre }, qui = [verso, suo].find(p => p && dentro(p)) || { x: x + width / 2, y: y + height / 2 };
    this.zoomaA(this.zoom * quanto, qui, this.puntoAlbero(qui));
  }
  // Quale punto dell'albero, misurato senza zoom, sta in quel punto dello schermo
  puntoAlbero(p) { return { x: (p.x - this.taglio.x + this.scorreX) / this.zoom, y: (p.y - this.taglio.y + this.scorre) / this.zoom }; }
  // Arriva a quello zoom con il punto dell'albero sotto a quello dello schermo. Si ridisegna una volta sola, al fotogramma dopo
  zoomaA(zoom, qui, punto) {
    this.zoom = Math.max(1, Math.min(ASPETTO.albero.zoom.massimo, zoom));
    this.scorreX = punto.x * this.zoom - qui.x + this.taglio.x;
    this.scorre = punto.y * this.zoom - qui.y + this.taglio.y;
    this.velocita = this.velocitaX = 0;
    this.daRifare = true;
  }
  vaiA(y, x = this.scorreX) {
    this.scorre = Math.max(0, Math.min(this.massimo, Math.round(y)));
    this.scorreX = Math.max(0, Math.min(this.massimoX, Math.round(x)));
    this.taglio.setScroll(this.scorreX, this.scorre);
    this.disegnaCursore();
  }
  disegnaCursore() {                          // la tacca a destra dice che c'è altro da leggere
    this.cursore?.destroy();
    this.cursore = null;
    if (!this.massimo) return;
    const { x, y, width, height } = this.taglio, l = Math.max(20, Math.round(height * height / (height + this.massimo)));
    this.cursore = this.add.rectangle(x + width - 3, y + Math.round((height - l) * this.scorre / this.massimo), 3, l, ASPETTO.colori.bordoVivo).setOrigin(0).setDepth(30);
    this.taglio.ignore(this.cursore);
    this.sopra.ignore(this.cursore);
    this.torreVista.ignore(this.cursore);
  }
  update(tempo, passo) {
    if (this.daRifare) return this.rifai();
    if (Math.hypot(this.velocita, this.velocitaX) < 20 || this.input.activePointer.isDown) return;
    this.vaiA(this.scorre + this.velocita * passo / 1000, this.scorreX + this.velocitaX * passo / 1000);
    this.velocita *= 0.92; this.velocitaX *= 0.92;
  }

  // --- Apertura --------------------------------------------------------
  vai(luogo, nota = null) {
    if (this.partita.daRaccontare?.(luogo)) return;   // l'ultimo pianerottolo e l'offerta della torre vengono prima
    this.nota = nota;
    this.voce = 0;
    this.luogo = luogo;
    this.velocita = this.velocitaX = this.scorreX = 0;
    this.zoom = 1;
    this.vista = null;
    this.slotAperto = null;                   // nella scheda di un personaggio: di quale pezzo si vede cos'altro può mettersi
    this.pezzo = this.daConfermare = null;    // nel negozio: quale pezzo si legge, e quale aspetta il secondo tocco per essere comprato
    if (luogo !== 'abbandona') this.dopoAbbandono = null;   // dove si torna, se non al villaggio
    this.buffLetto = null;                    // alla fine della run: di quale buff si legge che cosa fa
    this.parte = this.ultiVista = null;       // sempre lì: quale parte è aperta, e di quale ulti si legge
    if (!DALLA_PAUSA.includes(luogo)) this.dallaPausa = false;
    this.luogoVisto = null;                   // sulla mappa: di quale luogo si legge
    if (luogo !== 'elencoQuest') this.questVista = this.questNuove = null;   // nell'elenco delle quest: quale si legge, e quali erano nuove quando lo si è aperto
    this.bestiaVista = this.zonaBestie = this.valoriLegenda = null;   // nel bestiario: chi si legge, e in quale zona
    this.chiVisto = this.comboVista = this.salvataVista = this.daScambiare = null;   // nella pagina della squadra: di chi, di quale combinazione e di quale salvata si legge, e chi sta per prendere il posto di un altro
    this.scorre = 0;
    this.regoleAperte = false;                // davanti alla torre: se si legge tutto quello che c'è da sapere della zona
    this.rifai();
    this.partita.consigliaPagina?.(luogo, this.spiegazione);
  }
  chiudi() { this.luogo = null; this.dallaPausa = false; this.rifai(); }
  // Ridisegna la schermata aperta senza perdere la posizione: dopo un acquisto, un cambio di lingua o di formato
  rifai() {
    const nelBorgo = this.luogo === 'villaggio', aperta = !!this.luogo && !nelBorgo, F = this.partita.stanza.formato;   // al villaggio si cammina: ci pensa la scena del borgo
    this.indietro = this.cambiaTab = this.apriParte = this.passaParte = this.elencoUlti = this.prendiUlti = this.prendiMax = this.tastiSalvate = this.elencoPezzi = this.prendiSubstat = this.tastiSubstat = null;
    this.daRifare = false;
    this.spiegazione.chiudi();
    if (nelBorgo) { this.base = 'villaggio'; this.regioneScelta = null; }   // davanti alla torre si riparte dalla zona più utile
    this.scene[this.luogo === 'pausa' || this.dallaPausa ? 'pause' : 'resume']('stanza');   // anche con Auto, o a metà di un colpo
    this.torreVista.setVisible(this.luogo === 'torre');
    this.scene.get('titolo')[this.luogo === 'titolo' ? 'mostra' : 'nascondi'](F);
    this.partita.borgo[nelBorgo ? 'mostra' : 'nascondi']();
    this.scene.setVisible(aperta);
    this.input.enabled = aperta;
    if (!aperta) return;
    this.zona.setSize(F.largo, F.alto);
    this.cornice.ripulisci(0, 0, F.largo);
    this.corpo.ripulisci(8, 8, F.largo - 16);
    document.documentElement.lang = this.partita.lingua;
    document.title = this.partita.t('grafica.titolo');
    this[this.luogo](this.corpo, this.partita);
  }
  // titolo: uno, o dal più lungo al più corto: si usa il primo che ci sta accanto alle valute
  // Schermata intera: titolo e valute che lì servono (valute.js) restano in cima, il resto scorre. area: dove scorre, se non è tutto lo spazio sotto al titolo; tutto: quanto è largo il contenuto, se di più
  pagina(titolo, riempi, indietro = 'villaggio', area = null) {
    const F = this.partita.stanza.formato, c = this.cornice, C = ASPETTO.colori, { progressi } = this.partita;
    c.fondo.fillStyle(C.fondo); c.fondo.fillRect(0, 0, F.largo, F.alto);
    if (indietro) {
      this.indietro = () => this.vai(indietro);
      c.bottone(4, 4, 40, 28, '', () => this.indietro(), { icona: 'turno', tasto: 'annulla' });
      c.pezzi.last.setFlipX(true);
    }
    const valute = c.righeValute(Valute.pagina(this, progressi)), a = this.dopoTitolo = F.largo - (valute.length ? valute[0].largo + 12 : 0), l = a - (indietro ? 54 : 10) - 8;   // dopoTitolo: dove comincia ciò che sta a destra del titolo
    const nomi = [titolo].flat(), nome = [...nomi, c.aCapo(nomi.at(-1), l)[0]].find(t => c.larga(t) <= l);   // se non ci sta nemmeno il più corto restano le valute
    if (nome) c.testo(indietro ? 54 : 10, 13, nome, C.oro);
    c.valute(a, 11, valute);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, 36, F.largo, 1);
    riempi();
    const q = area || { x: 0, y: 37, l: F.largo, a: F.alto - 37 };
    this.taglia(q.x, q.y, q.l, q.a, this.corpo.y + 4, q.tutto);
  }
  // Riquadro al centro dello schermo: dietro si continua a vedere la stanza. L'altezza segue il contenuto
  finestra(riempi) {
    const F = this.partita.stanza.formato, C = ASPETTO.colori, l = F.finestra;
    Object.assign(this.corpo, { x: 12, y: 14, largo: l - 28 });
    riempi();
    const serve = this.corpo.y + 8, a = Math.min(serve, F.alto - 16), x = Math.floor((F.largo - l) / 2), y = Math.floor((F.alto - a) / 2);
    this.cornice.scheda(x, y, l, a, C.fondo, C.bordoVivo, this.cornice.fondo, 2);
    this.taglia(x + 2, y + 2, l - 4, a - 4, serve - 4);
  }
  taglia(x, y, l, a, contenuto, tutto = l) {
    this.taglio.setViewport(x, y, l, a);
    const F = this.partita.stanza.formato;
    this.sopra.setViewport(0, 0, F.largo, F.alto);
    this.massimo = Math.max(0, contenuto - a);
    this.massimoX = Math.max(0, tutto - l);
    this.vaiA(this.scorre);
  }

  // --- Titolo -----------------------------------------------------------
  // Il disegno dietro è in titolo.js: qui ci sono solo i pulsanti
  titolo(f, p) {
    const c = this.cornice, C = ASPETTO.colori, F = p.stanza.formato, { x, y, largo } = F.titolo.menu, t = (k, v) => p.t('grafica.iniziale.' + k, v);
    this.base = 'titolo';
    this.voci = [
      p.cominciata && { testo: t('continua'), sotto: R.inCorso(p.stato) ? p.stato.tomba || p.stato.ondata || p.stato.vena ? this.testoRun(p.stato) : t('alPiano', { regione: p.nomeRegione(), piano: p.stato.piano }) : t('alVillaggio'), azione: () => p.continua() },
      { testo: t('nuova'), azione: () => (p.cominciata ? this.vai('nuova') : p.nuova()) },
      { testo: t('impostazioni'), azione: () => this.vai('menu') },
    ].filter(Boolean);
    let Y = y;
    this.voci.forEach((v, i) => {
      const a = v.sotto ? 46 : 34, vivo = i === this.voce;
      c.scheda(x, Y, largo, a, vivo ? C.scelta : C.scheda, vivo ? C.bordoVivo : C.bordo, c.fondo, 2);
      c.centrata(x, Y + (v.sotto ? 10 : 12), largo, v.testo, vivo ? C.oro : C.testo);
      if (v.sotto) c.centrata(x, Y + 26, largo, v.sotto, C.tenue);
      c.tocchi.push({ x, y: Y, l: largo, a, azione: v.azione, voce: i });
      Y += a + 6;
    });
    const detto = this.avviso ? { chiave: this.avviso, male: true } : this.nota;
    if (detto) {
      const fatto = l => { const righe = c.aCapo(p.t(detto.chiave, detto.valori), l - 16); return { righe, l, a: righe.length * 14 + 12 }; };
      const stretto = fatto(largo), { righe, l, a } = Y + stretto.a <= F.alto - 4 ? stretto : fatto(F.largo - 16), X = l === largo ? x : 8, su = Y + a <= F.alto - 4 ? Y : y - a - 12;   // se sotto ai pulsanti non ci sta prende tutta la riga, e in verticale sta sopra
      c.scheda(X, su, l, a, C.fondo, detto.male ? C.male : C.bene);
      righe.forEach((r, i) => c.centrata(X, su + 7 + i * 14, l, r, detto.male ? C.male : C.bene));
    }
    c.bottone(F.largo - 40, 4, 36, 30, '', () => this.commutaSuono(), { icona: Suono.zitto ? 'muto' : 'musica' });
    const app = this.tastoInstalla(p);
    if (app) { const l = c.larga(app.testo) + 20; c.bottone(F.largo - 46 - l, 4, l, 30, app.testo, app.azione); }
    this.taglia(0, 0, 1, 1, 0);
  }
  nuova(f, p) {
    const C = ASPETTO.colori, t = k => p.t('grafica.iniziale.' + k);
    this.pagina(t('nuovaTitolo'), () => {
      if (this.nota) f.paragrafo(p.t(this.nota.chiave, this.nota.valori), C.bene, true);
      f.paragrafo(t('nuovaTesto'), C.testo);
      if (p.autosave.drive && p.autosave.stato !== 'spento') f.paragrafo(t('nuovaDrive'), C.testo);
      f.carta(this.contenuto('adesso', p.progressi, p.stato));
      f.fila([{ testo: this.v('annulla'), azione: () => this.vai('titolo') }, { testo: this.v('esporta'), azione: () => this.esporta() }, { testo: t('nuovaSi'), pericolo: true, azione: () => p.nuova() }], 40);
    }, 'titolo');
  }

  commutaSuono() { Suono.commuta(); this.rifai(); }

  // --- Menu -------------------------------------------------------------
  v(chiave, valori) { return this.partita.t('villaggio.' + chiave, valori); }
  // Aperto dal titolo fa da impostazioni. Dal villaggio ci sono anche i personaggi e ciò che riguarda la partita
  // Nel menu: personaggi, salvataggi su file e tutto ciò che non sta in un luogo del borgo
  menu(f, p) {
    const C = ASPETTO.colori, inCorso = R.inCorso(p.stato), dalTitolo = this.base === 'titolo';
    this.pagina(p.t(dalTitolo ? 'grafica.iniziale.impostazioni' : 'grafica.menu'), () => {
      if (this.avviso) f.paragrafo(p.t(this.avviso), C.male, true);
      if (this.nota) f.paragrafo(p.t(this.nota.chiave, this.nota.valori), this.nota.male ? C.male : C.bene, true);
      if (!dalTitolo) f.colonne([
        () => f.carta({ titolo: this.v('personaggi'), righe: [p.t('grafica.personaggiTesto')], minimo: 58, azione: () => this.vai('eroi') }),
        () => f.carta({ titolo: p.t('grafica.elencoQuest.titolo'), righe: [p.t('grafica.elencoQuest.testo')], minimo: 58, azione: () => this.apriQuest() }),
        () => f.carta({ titolo: p.t('grafica.bestiario.titolo'), righe: [p.t('grafica.bestiario.testo')], minimo: 58, azione: () => this.apriBestiario() }),
        ...(p.progressi.finali?.length ? [() => f.carta({ titolo: p.t('grafica.finale.voce'), righe: [p.t('grafica.finale.testo')], minimo: 58, azione: () => this.vai('finali') })] : []),
        ...(inCorso ? [() => f.carta({ titolo: this.v('abbandona'), righe: [this.testoRun(p.stato)], minimo: 58, azione: () => this.vai('abbandona') })] : [])], 200);
      f.y += 4;
      f.paragrafo(p.t('grafica.schermoLingua'), undefined, true);   // le prime: fuori da qui non ci sono
      f.fila([...Object.keys(TESTI).map(id => ({ testo: TESTI[id].grafica.nomeLingua, vivo: id === p.lingua, azione: () => { if (id !== p.lingua) p.cambiaLingua(id); } })),
        document.fullscreenEnabled && { testo: p.t('grafica.schermoIntero'), icona: 'schermo', azione: schermoIntero }, this.tastoInstalla(p)]);
      f.y += 4;
      this.volumi(f, p);
      f.y += 4;
      f.paragrafo(p.t('grafica.scala.titolo'), undefined, true);
      const { possibili, scelta, attuale } = Scala, varie = possibili.length > 1, qui = f.tocchi.length;
      if (varie) f.fila([0, ...possibili].map(n => ({ testo: n ? n + 'x' : p.t('grafica.scala.auto'), vivo: n === (scelta && attuale), azione: () => this.scegliScala(n) })));
      this.tastiScala = f.tocchi.slice(qui);
      f.paragrafo(p.t(varie ? 'grafica.scala.testo' : 'grafica.scala.unica'), undefined, true);
      f.y += 4;
      f.paragrafo(this.v('fileTesto'), undefined, true);
      f.fila([{ testo: this.v('esporta'), azione: () => this.esporta() }, { testo: this.v('importa'), azione: async () => {
        if (Controller.negato()) return;
        this.daCaricare = await Salvataggio.importa();
        if (this.luogo !== 'menu') return;
        if (this.daCaricare) this.vai('sostituisci'); else this.esito('villaggio.fileSbagliato', {}, true);
      } }, !dalTitolo && { testo: this.v('azzera'), azione: () => this.vai('azzera') }]);
      this.rigaDrive(f, p);
      f.fila([this.tastoConsigli(p),
        !!navigator.getGamepads && { testo: p.t('grafica.controller.titolo'), azione: () => this.vai('controlli') },
        !dalTitolo && { testo: p.t('grafica.iniziale.torna'), azione: () => this.vai('titolo') }]);
    }, this.base);
  }
  // Null dove non si può, o se è già installata. Su iPhone si spiega nel menu, accanto al file di salvataggio che serve per portarsi dietro la partita
  tastoInstalla(p) {
    const come = Installa.come();
    return come && { testo: p.t('grafica.installa.voce'), azione: () => { if (come === 'mano') this.vai('menu', { chiave: 'grafica.installa.iphone' }); else if (!Controller.negato()) Installa.chiedi(); } };
  }
  tastoConsigli(p) { return { testo: p.t('grafica.consigli.' + (Consigli.accesi ? 'si' : 'no')), azione: () => p.cambiaConsigli() }; }
  volumi(f, p) {
    for (const chi of ['musica', 'effetti']) { const v = Suono.livello(chi); f.regolatore(p.t('grafica.suono.' + chi), p.t('grafica.suono.quanto', { valore: v }), v, Suono.PASSO, n => { Suono.volume(chi, n); this.daRifare = true; }); }
    if (!p.borgo.tocca) f.paragrafo(p.t('grafica.suono.tasto'), undefined, true);
  }
  // Il menu dello scontro, che intanto resta fermo. Buff e bottino hanno il loro riquadro: buffPresi
  pausa(f, p) {
    this.finestra(() => {
      f.titolo(p.t('grafica.pausa'));
      f.fila([{ testo: p.t('grafica.continua'), vivo: true, tasto: 'annulla', azione: () => this.chiudi() }], 40);
      f.y += 4;
      this.volumi(f, p);
      f.y += 4;
      f.fila([{ testo: TESTI[p.lingua].sigla, azione: () => p.cambiaLingua() },
        document.fullscreenEnabled && { testo: p.t('grafica.schermoIntero'), icona: 'schermo', azione: schermoIntero }, this.tastoConsigli(p),
        { testo: p.t('grafica.elencoQuest.titolo'), azione: () => this.apriQuest(true) },
        { testo: p.t('grafica.bestiario.titolo'), azione: () => this.apriBestiario(true) },
        { testo: this.tornando(p.stato), azione: () => p.esci() }]);
      f.paragrafo(p.stato.scuola ? this.scuola('pausa') : p.stato.sfida ? p.t('grafica.quest.testo') : p.stato.ingaggio ? this.ing('pausa') : p.stato.saggio ? this.testoSaggio(p.stato.saggio) : p.t('grafica.pausaSalvata'), undefined, true);
    });
    this.indietro = () => this.chiudi();
  }
  // La pagina cambia misura sotto al dito: si resta davanti al tasto appena scelto
  scegliScala(n) {
    Scala.scegli(n);
    this.rifai();
    const t = this.tastiScala.find(t => t.vivo);
    if (!t) return;
    this.vaiA(t.y - Math.floor((this.taglio.height - t.a) / 2));
    if (Controller.fuoco) Controller.vaiSu(Controller.voci().find(v => v.t === t));
  }
  // Che cosa fa ogni tasto del controller. Si sceglie un'azione e si preme il tasto nuovo
  controlli(f, p) {
    const t = (k, x) => p.t('grafica.controller.' + k, x), attesa = Controller.ascolta?.azione;
    this.pagina(t('titolo'), () => {
      f.paragrafo(t(Controller.collegato ? 'pronto' : 'nessuno'), Controller.collegato ? ASPETTO.colori.bene : ASPETTO.colori.oro);
      f.paragrafo(t('testo'));
      f.colonne(Tasti.AZIONI.map(azione => () => f.carta({ titolo: t('azioni.' + azione), scelta: azione === attesa, stato: azione === attesa ? t('premi') : Controller.nomeTasto(Tasti.tutti[azione]),   // non Controller.nome: con mouse e tastiera cercherebbe i tasti della tastiera, e qui si legge del controller
        azione: () => { Controller.ascolta = azione === attesa ? null : { azione, finoA: performance.now() + ASPETTO.controller.attesa }; this.rifai(); } })), 190);
      f.fila([{ testo: t('ripristina'), spento: !Tasti.cambiati, azione: () => { Tasti.ripristina(); this.rifai(); } }]);
    }, 'menu');
  }
  rigaDrive(f, { autosave: a, lingua }) {
    if (!a.drive) return;
    const C = ASPETTO.colori, s = a.stato, chiave = 'drive' + s[0].toUpperCase() + s.slice(1);
    const colore = s === 'attivo' ? C.bene : ['errore', 'bloccato', 'ignoto', 'scegli'].includes(s) ? C.male : undefined;
    f.y += 4;
    if (s !== 'collego') f.paragrafo(this.v(chiave, { ora: a.quando?.toLocaleTimeString(lingua, { hour: '2-digit', minute: '2-digit' }) }), colore, true);
    if (s !== 'attivo') f.fila([{ testo: this.v(s === 'collego' ? 'driveCollego' : s === 'spento' ? 'drive' : 'driveAncora'), spento: s === 'collego', vivo: s !== 'collego', azione: () => a.collega() }]);
  }
  async esporta() {
    const { luogo } = this, e = await Salvataggio.esporta(this.partita.testoSalvataggio());
    if (e) this.esito(e.chiave, { file: e.file }, false, luogo);
  }
  esito(chiave, valori, male = false, luogo = 'menu') {
    if (this.luogo !== luogo) return;        // nel frattempo si è andati altrove
    this.nota = { chiave, valori, male };
    this.rifai();
  }

  // Chi ha una tab: chi c'è dove si è. Finché la gilda è in trasferta sta solo a Ribalta, e là ci si occupa solo di lei
  presenti() { return Object.keys(D.personaggi).filter(id => R.disponibile(this.partita.progressi, id) && this.partita.quiCe(id)); }
  // Un effetto del gear in parole. I testi cominciano con un più: sotto lo zero diventa un meno
  effettoGear(k, valore) { return this.partita.t(`effettiGear.${k}`, { valore: k.startsWith('resa') ? this.tondaResa(valore) : valore }).replace('+-', '−'); }
  // Il gear per le ulti: che cosa fa alla sua, in parole. Vuoto per gli altri pezzi, e per chi ha il suo effetto già tra quelli normali. perso: detto di ciò che ci si toglie. corto: con il nome breve della ulti, se ce l'ha
  effettoUlti(id, { perso = false, corto = false } = {}) {
    const x = R.effettiUlti(id), t = (k, v) => this.partita.t('gearUlti.' + k, v);
    if (x?.inDue) return t(perso ? 'persoInDue' : 'inDue', { valore: x.inDue });
    return x?.voci.length ? t(perso ? 'perso' : 'con', { ulti: corto ? this.nomeUltiCorto(x.ulti) : this.partita.nomeMossa(x.ulti), effetti: x.voci.map(([voce, valore, dentro]) => t(dentro ? `${voce}.${dentro}` : voce, { valore })).join(', ') }) : '';
  }
  nomeUltiCorto(u) { return TESTI[this.partita.lingua].ulti[u].breve || this.partita.nomeMossa(u); }
  // Perché adesso quel pezzo alla ulti non fa niente: chi lo porta ne ha scelta un'altra, o è una di quelle che valgono solo senza l'altro. Vuoto se serve
  ultiNonPortata(id) {
    const { partita: p } = this, pr = p.progressi, { per, ulti } = D.gear[id];
    if (R.serveAdesso(pr, id)) return '';
    if (D.ulti[ulti].sola) { const sua = R.solaDi(pr, per); return p.t('grafica.scheda.' + (sua === ulti ? 'gearSola' : 'gearAltraSola'), { chi: p.nomeEroe(per), altro: p.nomeEroe(Glossario.altro(per)), ulti: p.nomeMossa(sua) }); }
    return R.ultiDi(per) ? p.t('gearUlti.nonPortata', { chi: p.nomeEroe(per), ulti: p.nomeMossa(R.propriaDi(pr, per)) }) : p.t('gearUlti.nonPortataInsieme', { ulti: p.nomeMossa(pr.ulti) });
  }
  // Tutto ciò che fa un pezzo, su una riga. salta: che cosa si legge già altrove
  vociGear(id, livello, salta = []) { return Object.entries(R.effettiGear(id, livello)).filter(([k]) => !salta.includes(k)).map(([k, valore]) => this.effettoGear(k, valore)); }
  effetti(id, livello) { return [...this.vociGear(id, livello), this.effettoUlti(id)].filter(Boolean).join(', ') || this.partita.t('effettiGear.nessuno'); }
  // Tutto intero, con il gear addosso. x: il centro; y: dove poggia i piedi
  intero(f, id, x, y, scala = 1, ombra = false) {
    const a = aspettoDi(id), o = this.add.image(x, y, a.foglio, 0).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto).setScale(scala);
    f.pezzi.add(ombra ? o.setTint(ASPETTO.borgo.vetrina.nera).setTintMode(Phaser.TintModes?.FILL) : o);
  }

  // Ogni menù con i personaggi è fatto così: una tab per ognuno, ferme in cima, e sotto scorre ciò che riguarda quello aperto.
  // Resta aperto lo stesso da un menù all'altro. area: dove scorre, se non è tutto lo spazio sotto alle tab
  // tab.eroi: chi ce l'ha, se non sono tutti quelli che si hanno
  paginaTab(titolo, tab, riempi, area) {
    const F = this.partita.stanza.formato, eroi = tab.eroi || this.presenti(), alto = this.altoTab();
    if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
    this.pagina(titolo, () => {
      this.disegnaTab(eroi, alto, { aperta: this.ramo, scegli: eroe => { this.ramo = eroe; }, ...tab });
      riempi(this.ramo);
    }, 'villaggio', area || { x: 0, y: 41 + alto, l: F.largo, a: F.alto - 41 - alto });
  }
  altoTab() { const F = this.partita.stanza.formato, { tab } = ASPETTO.albero; return F.alto > F.largo ? tab.verticale : tab.orizzontale; }

  fabbro(f, p) {
    const pr = p.progressi, C = ASPETTO.colori, massimo = D.forgia.livelli.length;
    this.paginaTab(this.v('fabbro'), { segno: C.oro, pronta: eroe => R.prossimaTempra(pr, eroe)?.prezzo <= pr.oro || !R.bloccoSovratempra(pr, eroe) || R.temprePersonali(eroe).some(x => !x.blocco(pr)) }, eroe => {
      const livello = pr.tempra[eroe], prossima = R.prossimaTempra(pr, eroe), area = R.areaPer(pr, eroe, D.forgia.dopo), manca = prossima ? prossima.prezzo - pr.oro : 0;
      const dice = l => this.v('critico', R.criticoDi(pr, eroe, l));
      f.carta({ titolo: this.v('tempra'), righe: [this.v('livello', { livello, massimo }), this.v('ora', { effetti: dice(livello) }), ...(prossima ? [this.v('prossimo', { effetti: dice(livello + 1) })] : [])],
        spenta: manca > 0 || !!area, fatta: !prossima && !area, stato: area ? this.v('richiedeRegione', { regione: p.nomeRegione(area) }) : !prossima ? this.v('preso') : manca > 0 ? this.v('manca', { prezzo: prossima.prezzo, manca }) : this.v('compra', prossima),
        azione: () => { if (R.tempra(pr, eroe)) { Effetti.fai('compra'); p.salva(); this.rifai(); } } });
      const blocco = R.bloccoSovratempra(pr, eroe), sovra = R.valoriSovratempra();
      f.carta({ titolo: this.v('sovratempra'), righe: [this.v('sovratempraTesto', sovra)], spenta: !!blocco && blocco !== 'presa', fatta: blocco === 'presa',
        stato: blocco === 'presa' ? this.v('preso') : blocco === 'tempra' ? this.v('sovratempraPrima') : blocco === 'oro' ? this.v('manca', { prezzo: sovra.prezzo, manca: sovra.prezzo - pr.oro }) : this.v('compra', sovra),
        azione: () => { if (R.sovratempra(pr, eroe)) { Effetti.fai('compra'); p.salva(); this.rifai(); } } });
      for (const { id, blocco, compra, valori } of R.temprePersonali(eroe)) {
        const no = blocco(pr), suoi = valori();
        f.carta({ titolo: this.v(id), righe: [this.v(id + 'Testo', suoi)], spenta: !!no && no !== 'presa', fatta: no === 'presa',
          stato: no === 'presa' ? this.v('preso') : no === 'oro' ? this.v('manca', { prezzo: suoi.prezzo, manca: suoi.prezzo - pr.oro }) : this.v('compra', suoi),
          azione: () => { if (compra(pr)) { Effetti.fai('compra'); p.salva(); this.rifai(); } } });
      }
      f.paragrafo(this.v('fabbroNota'));
      if (!R.effettiAperti(pr)) return;
      f.titolo(p.t('ui.effettiTitolo'));
      f.paragrafo(p.t('ui.effettiTesto'));
      this.scegliEffetti(f, R.effettoDi(pr, eroe), id => R.scegliEffetto(pr, eroe, id) && (p.salva(), true));
    });
  }
  // Che cosa fa un critico. adesso: quello in uso; scegli(id): dice se è cambiato
  scegliEffetti(f, adesso, scegli) {
    const { partita: p } = this;
    f.colonne(Object.keys(D.effettiCritici.lista).map(id => () => {
      const usa = adesso === id;
      f.carta({ titolo: p.t(`effettiCritici.${id}.nome`), icona: id, righe: [p.t(`effettiCritici.${id}.testo`, R.valoriEffetto(id))], scelta: usa, stato: usa ? p.t('ui.effettoAdesso') : '',
        azione: () => { if (!usa && scegli(id)) { Effetti.fai('buff'); this.rifai(); } } });
    }), 170);
  }
  // Prima di certi piani c'è il camerino: da qui si torna alla schermata da cui si è entrati
  portaCamerino(f, p, da) {
    if (R.camerinoAperto(p.stato)) f.fila([{ testo: p.t('ui.camerino'), icona: 'cerone', azione: () => { this.daCamerino = da; this.vai('camerino'); } }]);
  }
  camerino(f, p) {
    const { stato } = p, indietro = () => this.vai(this.daCamerino);
    this.finestra(() => {
      f.titolo(p.t('ui.camerino'));
      f.paragrafo(p.t('grafica.camerinoPorte'), undefined, true);
      f.paragrafo(p.t('ui.camerinoTesto'), ASPETTO.colori.testo, true);
      const eroi = stato.eroi.map(e => e.id);
      if (!eroi.includes(this.ramo)) this.ramo = eroi[0];
      this.disegnaTab(eroi, this.altoTab(), { f, aperta: this.ramo, scegli: eroe => { this.ramo = eroe; } });
      this.scegliEffetti(f, stato.eroi.find(e => e.id === this.ramo).effetto, id => R.cambiaEffetto(stato, this.ramo, id) && (p.salva(), true));
      f.fila([{ testo: p.t('ui.indietro'), vivo: true, azione: indietro }]);
    });
    this.indietro = indietro;
  }
  // Di chi sveglia i tratti le lacrime di quell'ombra
  perChi(ombra) { return R.lacrimePer(this.partita.progressi, ombra).map(id => this.partita.nomeEroe(id)).join(this.partita.t('strega.e')); }
  // A chi serve un'ombra, in una riga; niente finché la strega non ha aperto
  serve(ombra) { const { t, progressi } = this.partita, chi = this.perChi(ombra); return !R.stregaAperta(progressi) ? '' : t.call(this.partita, chi ? 'strega.per' : 'strega.nessuna', { chi }); }
  // Tutte le lacrime, una casella per ombra: chi le lascia, quante ce ne sono, per chi. Accesa quella del personaggio aperto; toccandone una si passa al suo
  lacrime(f, p, eroe) {
    const C = ASPETTO.colori, pr = p.progressi, ombre = R.tombe.filter(id => R.lacrimePer(pr, id).length), largo = l => l - 36;
    const minimo = 118, quante = Math.min(ombre.length, Math.floor((f.largo + 8) / (minimo + 8))), l = Math.floor((f.largo - (quante - 1) * 8) / quante);
    const righe = Object.fromEntries(ombre.map(id => [id, [...f.aCapo(p.nomeCapo(id), largo(l)).map(r => [r, C.testo]), ...f.aCapo(this.perChi(id), largo(l)).map(r => [r, C.tenue])]]));
    const a = Math.max(52, Math.max(...ombre.map(id => righe[id].length)) * 14 + 12);
    f.colonne(ombre.map(id => () => {
      const { x, y, largo: l } = f, u = { tipo: id, lato: 'nemici' }, scelta = id === R.fonte(eroe), n = p.breve(pr.lacrime[id]);
      f.scheda(x, y, l, a, scelta ? C.scelta : C.scheda, scelta ? C.bordoVivo : 0x8a93bd, f.fondo, scelta ? 2 : 1);
      f.fondo.fillStyle(f.colore(u)); f.fondo.fillRect(x + 5, y + 7, 22, 22);
      f.ritratto(x + 6, y + 8, u).setTint(ASPETTO.ambienteOmbre.nemici);
      const stretto = pr.lacrime[id] > 99;   // tre cifre ci stanno solo senza la goccia
      if (!stretto) f.icona(x + 3, y + 33, 'lacrima');
      f.testo(x + (stretto ? 5 : 16), y + 35, n, C.lacrima);
      righe[id].forEach(([testo, colore], i) => f.testo(x + 31, y + 8 + i * 14, testo, colore));
      f.tocchi.push({ x, y, l, a, azione: () => { this.ramo = R.lacrimePer(pr, id)[0]; this.rifai(); } });
      f.y += a + 6;
    }), minimo);
  }
  // I tratti di un personaggio, uno accanto all'altro: quelli svegli, il prossimo, e gli altri ancora nascosti
  strega(f, p) {
    const pr = p.progressi, C = ASPETTO.colori, F = p.stanza.formato, t = (k, x) => p.t('strega.' + k, x);
    this.paginaTab(t('nome'), { eroi: this.presenti().filter(id => R.trattiDi(id).length), segno: C.lacrima, pronta: eroe => R.trattiDi(eroe).some(id => !pr.tratti.includes(id) && !R.bloccoTratto(pr, id)) }, eroe => {
      const ombra = R.fonte(eroe), numero = pr.lacrime[ombra];
      f.paragrafo(t('testo', { numero: D.strega.prezzi.length }));
      f.y -= 4;
      f.paragrafo(t('riepilogo'), C.lacrima);
      this.lacrime(f, p, eroe);
      const prossimo = R.prossimoTratto(pr, eroe), minimo = F.alto > F.largo ? 64 : 118;   // affiancate, tutte alte uguali
      f.colonne(R.trattiDi(eroe).map(id => () => {
        const fatta = pr.tratti.includes(id), costo = R.prezzoTratto(id), blocco = R.bloccoTratto(pr, id);
        if (!fatta && id !== prossimo) return f.carta({ titolo: t('nascosto'), righe: [t('nascostoTesto')], spenta: true, minimo });
        f.carta({ titolo: p.t(`tratti.${id}.nome`), icona: 'stella', mosse: true, minimo, fatta, spenta: !fatta && !!blocco, righe: [{ testo: p.t(`tratti.${id}.testo`, R.valoriTratto(id)), colore: C.testo }],
          stato: fatta ? t('sveglio') : ['prova', 'zona'].includes(blocco) ? p.tProva(blocco === 'zona' ? 'zona' : 'prima', {}, R.trattiDi(eroe).indexOf(id) + 1) : blocco === 'nodo' ? t('nodo', { nodo: p.t(`nodi.${D.tratti[id].nodo}.nome`) }) : blocco ? t('manca', { costo, numero }) : t('sveglia', { costo }),
          azione: () => { if (R.svegliaTratto(pr, id)) { Effetti.fai('sblocca'); p.salva(); this.rifai(); } } });
      }), 180);
      f.y += 4;
      f.paragrafo(t('rimborsaTesto'), undefined, true);
      if (R.provaAperta(pr) || pr.tratti.length) f.fila([R.provaAperta(pr) && !R.inCorso(p.stato) && { testo: p.tProva('prossima', {}, pr.prove + 1), icona: 'stella', vivo: true, azione: () => { this.tombaScelta = R.PROVA; this.vai('tomba'); } }, pr.tratti.length && { testo: t('rimborsa', { lacrime: R.valoreTratti(pr) }), azione: () => { R.rimborsaTratti(pr); p.salva(); this.rifai(); } }]);
    });
  }
  // Una tab per personaggio più quella delle skill combinate. Le tab, la spiegazione del nodo scelto e il rimborso restano fermi; l'albero scorre solo dove non ci sta.
  // In verticale la spiegazione sta sotto all'albero, in orizzontale a destra
  albero(f, p) {
    const pr = p.progressi, F = p.stanza.formato, c = this.cornice, rami = R.rami(pr).filter(ramo => p.quiCe(ramo)), tab = 41 + this.altoTab(), largo = this.postoAlbero(0).l;
    this.sceltoAlbero(rami);
    const spento = !R.ramoAcceso(pr, this.ramo), avviso = spento ? c.aCapo(p.t('rapimento.coppia', { chi: p.rapito }), largo - 16) : pr.rimborso > 0 ? c.aCapo(this.v('rimborsato', { essenza: pr.rimborso }), largo - 16) : [], area = this.postoAlbero(tab + (avviso.length ? avviso.length * 14 + 8 : 0));
    this.pagina(this.v('albero'), () => {
      this.disegnaTab(rami, tab - 41, this.tabAlbero());
      avviso.forEach((r, i) => c.centrata(0, tab + 6 + i * 14, largo, r, spento ? ASPETTO.colori.tenue : ASPETTO.colori.essenza));
      this.quadroAlbero(f, rami, area, tab + 8);
    }, 'villaggio', area);
  }
  // I pezzi di una pagina con uno skill tree, da mettere insieme in quest'ordine: il ramo e il nodo scelti, le sue tab, dove sta, e tutto il resto.
  // rami: quelli della pagina. da: in orizzontale, da quale altezza comincia la spiegazione
  sceltoAlbero(rami) {
    const pr = this.partita.progressi;
    if (!rami.includes(this.ramo)) this.ramo = rami[0];
    const nodi = R.nodiVisibili(pr, this.ramo);
    if (!nodi.includes(this.nodo)) this.nodo = nodi.find(id => R.sbloccabile(pr, id)) || nodi.find(id => !pr.nodi.includes(id)) || nodi.at(-1);
  }
  tabAlbero() {
    const pr = this.partita.progressi;
    return { aperta: this.ramo, segno: ASPETTO.colori.essenza, pronta: ramo => R.ramo(ramo).some(id => R.sbloccabile(pr, id)), scegli: ramo => { this.ramo = ramo; this.nodo = null; } };
  }
  postoAlbero(cima) {
    const F = this.partita.stanza.formato, verticale = F.alto > F.largo, { sotto, lato, riga } = ASPETTO.albero;
    return { x: 0, y: cima, l: verticale ? F.largo : F.largo - lato, a: F.alto - cima - (verticale ? sotto + riga : 0) };
  }
  quadroAlbero(f, rami, area, da) {
    const { partita: p, cornice: c } = this, F = p.stanza.formato, verticale = F.alto > F.largo, { sotto, lato, riga } = ASPETTO.albero;
    this.disegnaAlbero(f, R.nodiVisibili(p.progressi, this.ramo), area);
    this.pulsantiZoom(c, this.dopoTitolo - 72);
    Object.assign(c, verticale ? { x: 8, y: F.alto - sotto + 6, largo: F.largo - 16 } : { x: F.largo - lato + 4, y: da, largo: lato - 12 });
    const { x, largo: l } = c, y = verticale ? F.alto - sotto - riga + 4 : F.alto - riga - 6;
    this.spiegaNodo(c, this.nodo);
    this.pulsantiRamo(c, verticale ? [[x, y, 114], [x + 118, y, 118], [x + 240, y, l - 240]] : [[x, y - riga - 4, l], [x, y, 138], [x + 140, y, l - 140]], rami);
  }
  // Prende tutto ciò che si può nel ramo aperto, o rimborsa solo quello, o tutti quelli della pagina. posti: [x, y, largo] dei tre pulsanti
  pulsantiRamo(c, posti, rami) {
    const { partita: p, ramo } = this, pr = p.progressi, { riga } = ASPETTO.albero, chi = p.t('rami.' + ramo), costo = R.costoNodi(R.sbloccabili(pr, ramo)), tutto = rami.reduce((t, r) => t + R.valoreNodi(pr, r), 0), fai = f => () => { f(); p.salva(); this.rifai(); };
    const pulsante = ([x, y, l], testo, essenza, azione, come) => {   // il testo più lungo che ci sta; senza essenza da spostare è spento
      const prove = (essenza ? ['', 'Medio', 'Corto'] : ['Corto']).map(quale => this.v(testo + quale, { chi, essenza })).concat(testo === 'rimborsa' ? [] : this.v(testo + 'Solo'));
      c.bottone(x, y, l, riga, prove.find(t => c.larga(t) <= l - 6) || prove.at(-1), azione, { ...come, spento: !essenza });
    };
    pulsante(posti[0], 'maxa', costo, fai(() => { if (R.sbloccaRamo(pr, ramo)) Effetti.fai('sblocca'); }), { vivo: costo > 0 });
    if (tutto) {
      pulsante(posti[1], 'rimborsaRamo', R.valoreNodi(pr, ramo), fai(() => R.rimborsa(pr, ramo)));
      return pulsante(posti[2], 'rimborsa', tutto, fai(() => rami.forEach(r => R.rimborsa(pr, r))));
    }
    const [x, y] = posti[1], l = posti[2][0] + posti[2][2] - x;
    c.aCapo(this.v('rimborsaTesto'), l).forEach((r, i) => c.centrata(x, y + 6 + i * 14, l, r, ASPETTO.colori.tenue));
  }
  // Le tab dei personaggi, una per ramo. aperta: quale si vede. pronta(ramo): mette il quadretto, del colore di segno. viene(ramo): è in squadra, e si vede verde. scegli(ramo): al tocco.
  // Stanno in cima allo schermo, o all'altezza y e larghe "largo"; se c'è f vanno invece in mezzo al contenuto di quel foglio, e aprirne una non fa tornare in cima.
  // Quando non ci stanno tutte se ne vedono alcune, con quella aperta al centro, e due frecce ai lati passano a quella prima e a quella dopo, come Q ed E
  // nome, facce, ombra e lato: per le tab che non sono di un personaggio, che cosa c'è scritto, chi si vede, chi è solo una sagoma e di che colore, e da che parte guarda
  disegnaTab(rami, alto, { aperta: scelta, segno, pronta = () => false, viene = () => false, segreto = () => false, scegli, f, y: alta = 41, largo: spazio = this.partita.stanza.formato.largo - 8, nome: nomeDi = ramo => (segreto(ramo) ? '???' : this.partita.t('rami.' + ramo)), facce, ombra = segreto, lato = 'eroi', tinta = ASPETTO.borgo.vetrina.nera }) {   // segreto: chi non si conosce ancora è una sagoma
    const { partita: p } = this, c = f || this.cornice, C = ASPETTO.colori, { x: bordo, y, largo } = f || { x: 4, y: alta, largo: spazio };
    const { minima, freccia } = ASPETTO.albero.tab, impilata = alto > 36, tra = impilata ? 2 : 4, qui = rami.indexOf(scelta);
    const voltiDi = ramo => (facce ? facce(ramo) : D.personaggi[ramo] ? [ramo] : Object.keys(D.personaggi).filter(id => D.personaggi[id].ruolo === 'protagonista'));
    const apri = ramo => { scegli(ramo); this.velocita = 0; if (!f) this.scorre = 0; this.rifai(); };
    this.cambiaTab = passo => rami[qui + passo] && Effetti.tocco(() => apri(rami[qui + passo]));
    const quadretto = (x, l) => { c.fondo.fillStyle(segno); c.fondo.fillRect(x + l - 9, y + 4, 5, 5); };   // c'è qualcosa da sbloccare o da comprare
    // Ognuna è larga quanto serve al suo nome, che in verticale sta sotto il ritratto e in orizzontale accanto
    const giuste = rami.map(ramo => { const visi = voltiDi(ramo).length * 22 - 2, nome = c.larga(nomeDi(ramo)); return impilata ? Math.max(visi, nome, minima) + 4 : visi + 14 + nome; });
    const serve = (da, fino) => giuste.slice(da, fino).reduce((t, l) => t + l + tra, -tra);
    let da = 0, fino = rami.length, sinistra = bordo, posto = largo;
    if (serve(da, fino) > posto) {
      posto -= (freccia + tra) * 2;
      [da, fino] = [qui, qui + 1];
      for (let cresce = true; cresce;) {      // una a destra e una a sinistra, finché ci stanno
        cresce = false;
        if (fino < rami.length && serve(da, fino + 1) <= posto) { fino++; cresce = true; }
        if (da > 0 && serve(da - 1, fino) <= posto) { da--; cresce = true; }
      }
      for (const [x, passo, tasto, nascoste] of [[bordo, -1, 'prima', rami.slice(0, da)], [bordo + largo - freccia, 1, 'dopo', rami.slice(fino)]]) {
        const spento = !rami[qui + passo];
        c.bottone(x, y, freccia, alto, '', () => apri(rami[qui + passo]), { icona: 'turno', spento, tasto });
        const icona = c.pezzi.getAll().findLast(o => o.type === 'Image');
        icona.setFlipX(passo < 0).setAlpha(spento ? 0.45 : 1);
        if (nascoste.some(pronta)) quadretto(x, freccia);
      }
      sinistra += freccia + tra;
    }
    const visibili = rami.slice(da, fino), avanza = posto - serve(da, fino);
    visibili.forEach((ramo, i) => {
      const x = sinistra, l = giuste[da + i] + Math.floor(avanza * (i + 1) / visibili.length) - Math.floor(avanza * i / visibili.length), aperta = ramo === scelta, chi = voltiDi(ramo);
      sinistra += l + tra;
      const visi = chi.length * 22 - 2, nome = nomeDi(ramo), X = x + Math.floor((l - (impilata ? visi : visi + 6 + c.larga(nome))) / 2);
      c.scheda(x, y, l, alto, viene(ramo) ? C.fatta : aperta ? C.scelta : C.spento, aperta ? C.bordoVivo : viene(ramo) ? C.bene : C.bordo, c.fondo, aperta ? 2 : 1);
      chi.forEach((id, k) => {
        c.fondo.fillStyle(ombra(id) ? C.bordo : c.colore({ tipo: id })); c.fondo.fillRect(X + k * 22, y + 6, 20, 20);
        const o = c.ritratto(X + k * 22, y + 6, { tipo: id, lato });
        if (ombra(id)) o.setTint(tinta).setTintMode(Phaser.TintModes?.FILL);
      });
      if (impilata) c.centrata(x, y + 31, l, nome, aperta ? C.oro : C.tenue); else c.testo(X + visi + 6, y + 11, nome, aperta ? C.oro : C.tenue);
      if (pronta(ramo)) quadretto(x, l);
      const tasto = visibili.length < rami.length ? undefined : i === qui - 1 ? 'prima' : i === qui + 1 ? 'dopo' : undefined;   // quelle che si aprono da qui
      c.tocchi.push({ x, y, l, a: alto, tasto, azione: () => apri(ramo) });
    });
    if (f) f.y += alto + 6;
  }
  // Più e meno accanto alle valute: ci arrivano anche il dito e il controller
  pulsantiZoom(c, x) {
    const { passo, massimo } = ASPETTO.albero.zoom;
    [[1 / passo, this.zoom <= 1], [passo, this.zoom >= massimo]].forEach(([quanto, spento], i) => {
      const X = x + i * 32, meno = quanto < 1;
      this.piuMeno(c, X, 4, 30, 28, meno, spento, () => this.zooma(quanto), !this.passaParte);   // dove ci sono le parti, i grilletti passano da una all'altra
    });
  }
  // Un pulsante con il segno disegnato in mezzo
  piuMeno(c, x, y, l, a, meno, spento, azione, conTasto = true) {
    const C = ASPETTO.colori, X = x + l / 2, Y = y + a / 2 - 1;
    c.bottone(x, y, l, a, '', azione, { spento, tasto: conTasto ? (meno ? 'meno' : 'piu') : undefined });
    c.fondo.fillStyle(spento ? C.tenue : C.testo); c.fondo.fillRect(X - 5, Y, 10, 2);
    if (!meno) c.fondo.fillRect(X - 1, Y - 4, 2, 10);
  }
  // Un ventaglio di archi, uno per anello, con tre raggi: ogni nodo è unito a quello che richiede, lungo l'arco se sta sullo stesso anello.
  // I nodi piccoli sono quelli di sole statistiche. Dove sta ognuno lo decide ASPETTO.albero.ventaglio; con lo zoom crescono distanze, cerchi e icone, sempre a pixel interi
  disegnaAlbero(f, nodi, area) {
    const { partita: p } = this, pr = p.progressi, C = ASPETTO.colori, { tocco, linea } = ASPETTO.albero, { zoom } = this, anello = id => D.nodi[id].posto[0];
    const delleUlti = !!D.bottega.rami[this.ramo], mancaUlti = id => this.ultiDaComprare(id) !== null;   // gli alberi delle ulti condivise non sono un ventaglio: una colonna per ulti
    const forma = ASPETTO.albero[delleUlti ? 'colonne' : 'ventaglio'](area.l, area.a, nodi.map(id => ({ anello: anello(id), casella: D.nodi[id].posto[1], piccolo: !!D.nodi[id].piccolo })), delleUlti ? this.nomeColonne(f, nodi) : undefined);
    const dove = Object.fromEntries(nodi.map(id => [id, { ...forma.punto(...D.nodi[id].posto, zoom), r: Math.round((D.nodi[id].piccolo ? forma.piccolo : forma.grande) * zoom) }]));
    if (delleUlti) this.piediColonne(f, nodi, forma);
    const arco = (n, da, a) => Array.from({ length: 25 }, (_, i) => forma.punto(n, da + (a - da) * i / 24, zoom)), alto = Math.round(forma.alto * zoom), cima = Math.max(...nodi.map(anello));
    const chiuso = id => !R.nodoAperto(pr, id) || mancaUlti(id) || !!R.nodoPrecedente(id) && !pr.nodi.includes(R.nodoPrecedente(id));
    // Gli anelli, appena accennati: anche quello che deve ancora arrivare
    if (!delleUlti) for (let n = 0; n <= Math.min(cima + 1, Object.keys(D.regioni).length + 1); n++) f.tratto(n ? arco(n, -3, 3) : arco(n, -2, 2), linea, 1);
    const legami = [], accese = id => pr.nodi.includes(id) ? 2 : chiuso(id) ? 0 : 1;
    for (const id of nodi.filter(id => R.nodoPrecedente(id)).sort((a, b) => accese(a) - accese(b))) {   // quelle accese per ultime, così restano sopra
      const prima = R.nodoPrecedente(id), da = dove[prima], a = dove[id], colore = [C.bordo, C.oro, C.bene][accese(id)];
      const strada = anello(prima) === anello(id) ? arco(anello(id), D.nodi[prima].posto[1], D.nodi[id].posto[1]) : [da, a];
      f.tratto(strada, colore, 1 + 2 * Math.round(zoom));
      for (let i = 1; i < strada.length; i++) for (let k = 0; k <= 8; k++) legami.push({ x: strada[i - 1].x + (strada[i].x - strada[i - 1].x) * k / 8, y: strada[i - 1].y + (strada[i].y - strada[i - 1].y) * k / 8 });
      // Lo snodo sta a metà di ciò che si vede tra i due cerchi
      const lungo = Math.hypot(a.x - da.x, a.y - da.y), libero = lungo - a.r - da.r;
      if (libero < 14) continue;
      const q = (da.r + libero / 2) / lungo, m = strada.length > 2 ? strada[Math.round(q * (strada.length - 1))] : { x: Math.round(da.x + (a.x - da.x) * q), y: Math.round(da.y + (a.y - da.y) * q) };
      const s = Math.round(4 * zoom);
      for (let d = -s; d <= s; d++) f.fondo.fillRect(m.x - s + Math.abs(d), m.y + d, (s - Math.abs(d)) * 2 + 1, 1);
    }
    if (!delleUlti) this.nomiAnelli(f, nodi, forma, { l: Math.round(area.l * zoom), a: alto }, Object.values(dove), legami);
    for (const id of nodi) {
      const { x, y, r } = dove[id], { piccolo } = D.nodi[id], fatta = pr.nodi.includes(id), spento = !fatta && chiuso(id), pronto = R.sbloccabile(pr, id);
      f.tondo(x, y, r + 1, C.fondo);          // le linee si fermano un attimo prima del cerchio
      if (id === this.nodo) { f.tondo(x, y, r + 4, C.bordoVivo); f.tondo(x, y, r + 2, C.fondo); }
      f.tondo(x, y, r, fatta ? C.bene : spento ? C.bordo : pronto ? C.oro : 0x8a93bd);
      f.tondo(x, y, r - (piccolo ? 1 : 2), fatta ? C.fatta : spento ? C.spento : C.scheda);
      const scala = Math.max(1, Math.floor(r * 1.45 / 13)), m = Math.floor(13 * scala / 2);
      f.icona(x - m, y - m, this.iconaNodo(id), scala).setAlpha(spento ? 0.45 : 1);
      const apri = () => { this.nodo = id; this.rifai(); };
      f.tocchi.push({ x: x - r, y: y - r, l: r * 2, a: r * 2, raggio: Math.max(tocco, r), azione: apri, primo: id === this.nodo, sopra: apri, conferma: (pronto || mancaUlti(id)) && (() => this.sbloccaNodo(id)) });   // con il controller basta passarci sopra per leggerlo
    }
    f.y = alto - 4;
    area.tutto = Math.round(area.l * zoom);
    // Appena si apre si parte dal basso, o da dove si vede il nodo scelto
    const vista = [this.ramo, area.l, area.a].join();
    if (this.vista !== vista) {
      const { x, y } = dove[this.nodo];
      Object.assign(this, { vista, scorre: zoom === 1 && anello(this.nodo) < 2 && !delleUlti ? alto : y - Math.floor(area.a / 2), scorreX: x - Math.floor(area.l / 2) });
    }
  }
  // Il nome della zona sul suo arco, dove non copre né nodi né linee. Se non c'è posto lo dice solo la spiegazione del nodo
  nomiAnelli(f, nodi, forma, tutto, cerchi, legami) {
    const { partita: p, zoom } = this, C = ASPETTO.colori, occupati = [], scala = zoom >= 2 ? 2 : 1;
    for (const regione of new Set(nodi.map(id => D.nodi[id].regione).filter(Boolean))) {
      const uno = nodi.find(id => D.nodi[id].regione === regione), n = D.nodi[uno].posto[0];
      const libero = ({ x, y, l, a }) => x >= 4 && x + l <= tutto.l - 4 && y >= 2 && y + a <= tutto.a - 2 && !legami.some(q => q.x > x - 3 && q.x < x + l + 3 && q.y > y - 3 && q.y < y + a + 3)
        && !occupati.some(q => q.x < x + l + 4 && x < q.x + q.l + 4 && q.y < y + a + 2 && y < q.y + q.a + 2)
        && !cerchi.some(q => Math.hypot(q.x - Math.max(x, Math.min(x + l, q.x)), q.y - Math.max(y, Math.min(y + a, q.y))) < q.r + 4);
      const prove = [p.nomeRegione(regione), p.t(`regioni.${regione}.breve`)].flatMap(nome => [1, -1, 0.8, -0.8, 1.2, -1.2, 2.5, -2.5, 3.4, -3.4].map(casella => {
        const { x, y } = forma.punto(n, casella, zoom), l = (f.larga(nome) + 6) * scala;
        return { nome, x: x - Math.floor(l / 2), y: y - 6 * scala, l, a: 12 * scala };
      }));
      const posto = prove.find(libero);
      if (!posto) continue;
      occupati.push(posto);
      f.fondo.fillStyle(C.fondo); f.fondo.fillRect(posto.x, posto.y, posto.l, posto.a);
      f.testo(posto.x + 3 * scala, posto.y, posto.nome, R.nodoAperto(p.progressi, uno) ? C.oro : C.tenue, scala);
    }
  }
  iconaNodo(id) { const { stat, ritocca } = D.nodi[id], { statistiche, icone } = ASPETTO.albero; return icone[id] || ASPETTO.mosse[ritocca?.mossa]?.icona || statistiche[Object.keys(stat || {})[0]] || 'altro'; }
  // Un nodo che cambia una ulti condivisa la chiede comprata: quale manca, o null
  ultiDaComprare(id) { const { su } = D.nodi[id]; return su && !this.partita.progressi.ultiComprate.includes(su) ? su : null; }
  spiegaNodo(f, id) {
    const { partita: p } = this, pr = p.progressi, { costo, regione, ramo, su } = D.nodi[id], prima = R.nodoPrecedente(id), fatta = pr.nodi.includes(id), chiuso = prima && !pr.nodi.includes(prima), manca = costo - pr.essenza, pronto = R.sbloccabile(pr, id), serve = this.ultiDaComprare(id);
    const dove = D.bottega.rami[ramo] ? (su ? this.sa('nodoDi', { ulti: p.nomeMossa(su) }) : this.sa('nodoTutte')) : regione ? this.v('nodoZona', { regione: p.nomeRegione(regione) }) : this.v('nodoSempre');
    f.carta({ titolo: p.t(`nodi.${id}.nome`), mosse: true, chi: su || ramo, righe: [dove, { testo: p.t(`nodi.${id}.testo`, R.valoriNodo(id)), colore: ASPETTO.colori.testo }], icona: this.iconaNodo(id), fatta, spenta: !fatta && !pronto,
      stato: fatta ? this.v('sbloccato') : serve ? '' : !R.nodoAperto(pr, id) ? this.v('richiedeRegione', { regione: p.nomeRegione(R.areaPer(pr, ramo, regione) || regione) }) : chiuso ? this.v('richiede', { nodo: p.t(`nodi.${prima}.nome`) }) : manca > 0 ? this.v('mancaEssenza', { costo, manca }) : '' });
    if (pronto) f.bottone(f.x, f.y, f.largo, 36, this.v('sblocca', { costo }), () => this.sbloccaNodo(id), { vivo: true, icona: 'essenza', tasto: 'sblocca' });
    else if (serve && !fatta) f.bottone(f.x, f.y, f.largo, 36, this.sa('allaUlti'), () => this.sbloccaNodo(id), { vivo: true, icona: 'oro', tasto: 'sblocca' });
  }
  // Se gli manca la ulti porta dove la si compra
  sbloccaNodo(id) {
    const { progressi: pr } = this.partita, serve = this.ultiDaComprare(id);
    if (serve && !pr.nodi.includes(id)) return this.allaSala(serve);
    if (!R.sblocca(pr, id)) return Effetti.fai('no');
    Effetti.fai('sblocca'); this.partita.salva(); this.rifai();
  }

  // Un campo vero del browser, messo sopra al disegno: così sul telefono si apre la tastiera. fermo: sta nella parte che non scorre
  scrivi({ x, y, l, a, fermo }, valore, predefinito, fatto) {
    const r = this.game.canvas.getBoundingClientRect(), k = r.width / this.partita.stanza.formato.largo;
    const c = this.campo = document.createElement('input');
    Object.assign(c, { id: 'campo', value: valore, placeholder: predefinito, maxLength: 10, autocomplete: 'off', spellcheck: false });
    if (!fermo && y < this.scorre + 4) this.vaiA(y - 4);   // tutto sotto alle tab, che non lo coprirebbero
    this.velocita = 0;
    const [X, Y] = fermo ? [x, y] : [this.taglio.x + x, this.taglio.y + y - this.scorre];
    c.setAttribute('aria-label', this.partita.t('grafica.cambiaNome'));
    Object.assign(c.style, { left: r.x + X * k + 'px', top: r.y + Y * k + 'px', width: l * k + 'px', height: a * k + 'px', fontSize: Math.max(16, ASPETTO.carattere.corpo * k) + 'px' });
    const chiudi = () => {
      if (this.campo !== c) return;
      this.campo = null;
      c.remove();
      const lettere = this.cache.bitmapFont.get('carattere').data.chars;
      fatto([...c.value].filter(q => lettere[q.charCodeAt(0)]).join('').slice(0, 10));
      dispatchEvent(new Event('campochiuso'));
    };
    c.addEventListener('blur', chiudi);
    c.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') c.blur(); });
    document.body.append(c);
    c.focus();
  }

  // --- Da dove si parte, e conferme ------------------------------------
  elencoBuff(lista) { return lista.map(id => this.partita.t(`buff.${id}.nome`)).join(', ') || this.v('nessuno'); }
  // A sinistra la torre, un piano per zona: se ne tocca uno e a destra si legge che cosa c'è. Si entra con il pulsante in basso.
  // A destra solo ciò che serve per scegliere: le regole della zona si aprono toccandole, squadra e ulti hanno una pagina loro
  torre(f, p) {
    const { progressi } = p, { ripartenza: da } = progressi, zone = this.zoneTorre(), F = p.stanza.formato, M = ASPETTO.torre, C = ASPETTO.colori, c = this.cornice;
    const giu = p.aRibalta, sotto = !giu && p.sotterranei;   // giu: si sceglie fin dove scendere, e va solo la gilda
    if (!zone.some(z => z.id === this.regioneScelta) && !(sotto && this.regioneScelta === 'ondate') && (giu || this.regioneScelta !== 'scuola')) { if (!giu && this.maiSalito()) this.regioneScelta = 'scuola'; else { const aperte = p.zoneQui(); this.dalGuardiano = aperte.includes(da?.regione); this.regioneScelta = this.dalGuardiano ? da.regione : aperte.at(-1); } }
    const zona = this.regioneScelta, riparte = this.riparte(), qui = zone.find(z => z.id === zona), { senza, prossima } = qui || {}, chiusa = senza || prossima;
    const largo = F.alto > F.largo ? M.largo.verticale : Math.max(M.largo.minimo, Math.min(M.largo.massimo, Math.floor(F.largo * M.largo.orizzontale))), alto = F.alto - 37, lato = F.largo - largo;
    const primo = R.daMiniboss(progressi, zona) ? R.pianoMiniboss : 1;   // persa la Stampede, il Giardino riparte dai guardiani
    this.pagina(giu ? [p.t('grafica.ribalta.titolo'), p.t('grafica.luoghi.ribalta')] : [this.v('daDove'), p.t('grafica.zona.torre')], () => {
      f.largo = lato - 16;
      if (giu && !zona) return f.paragrafo(p.t('grafica.ribalta.buio'));
      if (giu && p.areeFatte > 2) f.paragrafo(p.t('grafica.ribalta.chiuse'));
      const t = (k, v) => p.t('grafica.zona.' + k, v), sotterranei = zona === 'ondate';
      if (zona === 'scuola') return this.pianoTerra(f, p);
      if (senza) return f.carta({ titolo: p.nomeRegione(zona), righe: [{ testo: p.t('rapimento.chiusa', { chi: p.rapito }), colore: C.testo }], spenta: true });
      if (prossima) return f.carta({ titolo: p.t(`prossime.${zona}.nome`), righe: [{ testo: p.t('prossime.testo'), colore: C.testo }], stato: p.t('prossime.stato'), colore: C.oro });
      if (D.regioni[zona]?.riportabili && R.daRiportare(progressi).length) f.carta({ titolo: this.inCasa('riporta.pronto'), icona: 'casa', scelta: true, righe: [{ testo: this.inCasa('riporta.prontoTesto'), piana: true, colore: C.testo }], azione: () => this.vai('riporta') });
      if (zona === D.stampede.dopo) this.avvisoStampede(f, p);
      this.regoleZona(f, p, zona);
      this.scegliTeam(f, p, zona);
      if (da?.regione === zona && (giu || !this.seconda(zona)) && da.piano > primo) f.colonne([true, false].map(capo => () => f.carta({ titolo: t('piano', { piano: capo ? da.piano : primo }), righe: [{ testo: capo ? t('buff', { numero: this.buffSalvati().length }) : primo > 1 ? t('buff', { numero: R.buffMiniboss(progressi) }) : t('senzaBuff'), piana: true }],
        scelta: riparte === capo, azione: () => { this.dalGuardiano = capo; this.rifai(); } })), 90);
      const premi = giu ? (progressi.completate[zona] > 0 ? [] : [() => this.premioArea(f, p, zona)]) : [() => (sotterranei ? this.bottinoZona(f, p, sotto) : this.dropZona(f, p, zona))];   // giù non ci sono pezzi unici
      f.colonne([...premi, ...(this.manca() && !this.cacciati() ? [() => f.carta({ titolo: this.meta('mancaTitolo'), righe: [{ testo: this.meta('manca', { numero: this.manca() }), colore: C.testo }] })] : giu && riparte ? [() => this.squadraSalvata(f, p)] : this.seconda(zona) ? [() => this.squadraSeconda(f, p)] : this.squadraDaVedere() ? [() => this.squadraZona(f, p)] : [])], 180);
    }, 'villaggio', { x: largo, y: 37, l: lato, a: alto - M.piede });

    this.torreVista.setViewport(0, 37, largo, alto);
    const { titolo: T } = ASPETTO, capo = id => T.torreCapi.find(t => t.regione === id && t.stendardo && progressi.vinti[t.capo] > 0);
    (giu ? this.quadro : this.quadroBuco)?.pulisci();
    const tocchi = giu ? this.quadroBuco.mostra(this.torreVista, largo, alto, zone.map(({ id }) => ({ id, nome: p.t(`regioni.${id}.breve`), scelto: id === zona })).reverse(), { chiuse: p.areeFatte > 2, sopra: p.squadra.protagonista === 'lei' ? ['lei', 'lui'] : ['lui', 'lei'], gruppo: riparte ? R.gildaRipartenza(progressi) : p.squadraGilda }) : this.quadro.mostra(this.torreVista, largo, alto, zone.map(({ id, senza, prossima }) => (prossima ? { id, nome: p.t(`prossime.${id}.breve`), cantiere: true, scelto: id === zona } : { id, nome: p.t(`regioni.${id}.breve`), foglio: p.scoperte.includes(id) && T.pianiRegione[id], stendardo: capo(id)?.stendardo, chiusa: senza, scelto: id === zona })),
      sotto && { id: 'ondate', nome: p.t('ondate.breve'), scelto: zona === 'ondate' }, { id: 'scuola', nome: this.scuola('breve'), scelto: zona === 'scuola' },
      this.seconda(zona) ? p.squadraGilda : this.squadraDiZona(true), R.livelloVillaggio(progressi));
    for (const { id, x, y, l, a, passo } of tocchi) c.tocchi.push({ x, y: y + 37, l, a, tasto: passo && (passo < 0 ? 'sotto' : 'sopra'), azione: () => this.scegliZona(id) });
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(largo, 37, 1, alto); c.fondo.fillRect(largo, F.alto - M.piede, lato, 1);
    // Accanto al pulsante per entrare, le clausole: se è stretto resta l'icona, con quanto oro danno
    const l = Math.min(360, lato - 16), x = largo + Math.floor((lato - l) / 2), conClausole = D.regioni[zona] && !R.conBravura(zona) && !this.seconda(zona) && R.clausoleAperte(progressi) && progressi.completate[zona] > 0, oro = progressi.clausole.reduce((t, id) => t + R.valoriClausola(id).oro, 0);
    const patto = !conClausole ? '' : lato > 300 ? this.v('clausoleTitolo') + (oro ? ` +${oro}%` : '') : oro ? `+${oro}%` : '', via = conClausole ? c.larga(patto) + (patto ? 18 : 13) + 14 : 0, stacco = via ? 6 : 0;
    if (via) c.bottone(x, F.alto - M.piede + 6, via, M.piede - 12, patto, () => this.vai('clausole'), { icona: 'clausola', vivo: oro > 0 });
    const ferma = (giu && !zona) || (this.manca() > 0 && !this.cacciati());
    c.bottone(x + via + stacco, F.alto - M.piede + 6, l - via - stacco, M.piede - 12, senza ? p.t('rapimento.chiusaStato') : prossima ? p.t('prossime.stato') : zona === 'ondate' ? p.t('ondate.entra') : zona === 'scuola' ? this.scuola('comincia', { nome: this.scuola(`lezioni.${this.lezione()}.nome`) }) : giu && !zona ? p.t('grafica.ribalta.buio') : p.t(giu ? 'grafica.ribalta.scendi' : 'grafica.entraTorre', { piano: riparte ? da.piano : primo }), () => this.entraNellaTorre(), { vivo: !chiusa && !ferma, spento: chiusa || ferma, tasto: 'entra' });
  }
  // Una riga su che cosa rende diversa la zona; toccandola, tutto il resto. Dove c'è una run salvata lo spazio è poco: che i nemici si adattano si legge solo lì
  regoleZona(f, p, zona) {
    const t = k => p.t('grafica.zona.' + k), { regole } = TESTI[p.lingua].grafica.zona, sotterranei = zona === 'ondate', C = ASPETTO.colori;
    const breve = regole[zona] ? t('regole.' + zona) : p.testoRegione(zona), aperte = regole[zona] && this.regoleAperte;
    const tutte = () => (sotterranei ? [p.t('ondate.testo'), { testo: p.t(p.progressi.completate[p.sotterranei] ? 'ondate.da' : 'ondate.daPrima', { regione: p.nomeRegione(p.sotterranei) }), colore: C.testo }, p.t('ondate.regola', D.ondate.rilancio), p.t('ondate.minibossRegola', D.ondate.miniboss), p.t('ondate.senzaEssenza'), { testo: p.t('ondate.premi') + ':', colore: C.testo, piana: true },
      ...[1, 2, 3, 4, 5].map(ondata => ({ testo: `${ondata}: ${p.testoBottino(R.bottino({ regione: p.sotterranei, completate: p.progressi.completate }, ondata))}`, colore: C.oro, piana: true }))] : [p.testoRegione(zona), ...(D.regioni[zona].livelloMassimo ? [{ testo: p.t('materiali.capZona', { livello: D.regioni[zona].livelloMassimo }), colore: C.oro, piana: true }] : [])]);
    const titolo = sotterranei ? p.t('ondate.nome') : p.nomeRegione(zona), tasto = regole[zona] ? t(aperte ? 'chiudi' : 'regoleTitolo') : '', accanto = f.larga(titolo + tasto) + 40 <= f.largo;   // se non ci sta accanto al titolo va in fondo
    f.carta({ titolo, conto: accanto ? tasto : '', stato: accanto ? '' : tasto, mosse: !sotterranei, righe: [...(aperte ? tutte() : [{ testo: breve, piana: true }]), ...(!sotterranei && R.siAdatta(p.progressi, zona) && (aperte || !regole[zona] || p.progressi.ripartenza?.regione !== zona) ? [{ testo: this.v(aperte ? 'adatta' : 'adattaBreve'), colore: C.oro, piana: true }] : [])],
      azione: regole[zona] && (() => { this.regoleAperte = !aperte; this.rifai(); }) });
  }
  // I pezzi unici che il boss ha già lasciato. Di quelli che mancano si dice solo quanti sono: possono essere di chi non si è ancora unito
  dropZona(f, p, zona) {
    if (D.regioni[zona].riportabili) return this.tornatiZona(f, p);   // lì non ci sono pezzi unici: ci sono persone
    const C = ASPETTO.colori, t = (k, v) => p.t('grafica.zona.' + k, v), suoi = R.uniciDi(zona), presi = suoi.filter(id => R.uniciPresi(p.progressi).includes(id)), mancano = suoi.length - presi.length;
    if (!suoi.length) return;                // in cima non si trovano pezzi: si trova una scelta
    const icona = id => { const { slot, per } = D.gear[id], a = aspettoDi(per); return slot === 'arma' ? a.icona || a.modo : 'scudo'; };
    f.carta({ titolo: t('drop'), conto: `${presi.length}/${suoi.length}`, righe: [...presi.map(id => ({ testo: p.t('gear.' + id), icona: icona(id), colore: C.bene })),
      { testo: !mancano ? t('dropTutti', { oro: D.guadagni.oroSenzaUnici }) : presi.length ? t(mancano > 1 ? 'dropMancano' : 'dropManca', { numero: mancano }) : t('dropNessuno'), piana: true }] });
  }
  // Nei Sotterranei non ci sono drop: conta quanto rende la prima ondata. Le altre si leggono con le regole
  bottinoZona(f, p, regione) {
    f.carta({ titolo: p.t('grafica.zona.primaOndata'), righe: [{ testo: p.testoBottino(R.bottino({ regione, completate: p.progressi.completate }, 1)), colore: ASPETTO.colori.oro, piana: true }, { testo: p.t('grafica.zona.rilancia', D.ondate.rilancio), piana: true }] });
  }
  // Le clausole: ognuna si accetta o si toglie toccandola
  clausole(f, p) {
    const { progressi } = p, C = ASPETTO.colori;
    this.pagina(this.v('clausoleTitolo'), () => {
      f.paragrafo(this.v('clausoleTesto') + (R.regioneAperta(progressi, 'casa') ? ' ' + this.v('clausoleCasa') : ''));
      f.colonne(Object.keys(D.clausole.lista).map(id => () => {
        const scelta = progressi.clausole.includes(id), valori = R.valoriClausola(id);
        f.carta({ titolo: p.t(`clausole.${id}.nome`), icona: 'clausola', righe: [p.t(`clausole.${id}.testo`, valori), { testo: this.v('clausoleOro', valori), colore: C.oro, piana: true }], scelta,
          stato: this.v(scelta ? 'clausolaTogli' : 'clausolaAccetta'), azione: () => { R.cambiaClausola(progressi, id); p.salva(); this.rifai(); } });
      }), 180);
    }, 'torre');
  }
  // La squadra si vede da quando c'è un compagno o una ulti da scegliere, o quando è quella di una run salvata
  squadraDaVedere() { const { progressi } = this.partita; return this.riparte() || progressi.reclute.length > 0 || R.ultiAperte(progressi).length > 1; }
  // presenti: di John e Jane solo chi si è già visto
  squadraDiZona(presenti = false) {
    const { progressi } = this.partita, zona = this.regioneScelta, chi = this.riparte() ? [...R.protagonistiIn(progressi, zona), ...R.compagniRipartenza(progressi)] : R.squadra(progressi, D.regioni[zona] && zona);
    return presenti ? chi.filter(id => D.personaggi[id].ruolo !== 'protagonista' || this.presenti().includes(id)) : chi;
  }
  // La ulti con cui si parte: quella in due o, mentre uno dei due è rapito, quella di chi è rimasto
  ultiInCampo() {
    const { progressi: pr } = this.partita, { guida } = pr, salvata = this.riparte() ? pr.ripartenza : null, sua = salvata?.proprie?.[guida];
    return pr.rapito ? (D.ulti[sua]?.sola ? sua : R.portataDi(pr, guida, R.squadra(pr))) || pr.ulti : (salvata || pr).ulti;
  }
  squadraZona(f, p) {
    const { progressi } = p, C = ASPETTO.colori, riparte = this.riparte(), zona = this.regioneScelta, posti = R.postiContati(progressi, zona), libero = !riparte && progressi.reclute.length > R.postiCompagni(progressi, zona) && R.postoLibero(progressi, zona), gilda = (posti || progressi.liberato) && R.conMete(zona) && R.conSede(progressi) && progressi.gilda.length ? (riparte ? R.gildaRipartenza(progressi) : R.squadraGilda(progressi, zona)) : [];   // dove i posti sono contati si vede anche chi si è scelto della gilda
    f.carta({ titolo: p.t('grafica.zona.squadra'), conto: posti ? p.t('grafica.zona.posti', { posti }) : '', squadra: this.squadraDiZona(), righe: [...(gilda.length ? [{ testo: `${this.sede('squadra')}: ${gilda.map(id => p.nomeEroe(id)).join(', ')}.`, piana: true }] : []), { testo: p.t('grafica.zona.ulti', { ulti: p.nomeMossa(this.ultiInCampo()) }), piana: true }, ...(libero ? [{ testo: this.v('postoLibero'), colore: C.oro, piana: true }] : [])],
      stato: p.t('grafica.zona.' + (riparte ? 'vedi' : 'cambia')), azione: () => this.vai('squadraTorre') });
  }
  // La pagina che si apre da lì: la squadra e la ulti da scegliere o, ripartendo dal guardiano, ciò che c'è nella run salvata
  // Quale squadra va nella zona scelta. In Casa, sotto ai membri, c'è anche il pulsante per le armi
  formazioneTorre(f, p) {
    const zona = this.regioneScelta, torre = zona !== 'ondate' && D.regioni[zona];
    if (this.seconda(zona)) return this.diGilda();
    return { ...this.diStoria(torre ? zona : undefined), ...(torre && R.conBravura(zona) && { pr: R.allaPari(p.progressi, zona) }), sotto: torre && R.conBravura(zona) && (() => f.carta({ titolo: this.inCasa('corredo.apri'), icona: 'mischia', righe: [{ testo: this.inCasa('corredo.riga'), piana: true }], azione: () => this.vai('corredo') })) };
  }
  squadraTorre(f, p) {
    const { progressi } = p, { ripartenza: da } = progressi, C = ASPETTO.colori, riparte = this.riparte();
    if (!riparte) return this.paginaSquadra(this.formazioneTorre(f, p), 'torre');
    this.pagina(p.t('grafica.zona.salvata'), () => {
      const giu = R.rovescia(da.regione), prova = giu ? R.iniziaRun(structuredClone(progressi), 1, true) : R.nuovaRun(1, progressi, true, da.regione), ulti = giu ? null : this.ultiInCampo();   // giù va la gilda, e ognuno ha la sua
      f.ritratti(f.x, f.y, giu ? R.gildaRipartenza(progressi) : this.squadraDiZona());
      f.y += 32;
      if (ulti) f.carta({ titolo: p.nomeMossa(ulti), icona: ASPETTO.mosse[ulti]?.icona, righe: [p.descrivi(prova, 'ulti', ulti, R.valoriUlti(prova, ulti))] });
      const portate = Object.entries(da.proprie || {}).filter(([id, u]) => u !== ulti && !['lui', 'lei'].includes(id));
      if (portate.length) f.paragrafo(portate.map(([id, ulti]) => `${p.nomeEroe(id)}: ${p.nomeMossa(ulti)}`).join(', ') + '.');
      if (da.offerta) f.paragrafo(this.v('daGuardianoOfferta'), C.oro);
      f.colonne(da.buff.map(id => () => this.cartaBuff(f, prova, id)), 180);
      if (!da.buffGilda?.length) return;
      f.paragrafo(this.nomeSquadra('gilda'), C.testo);
      f.colonne(da.buffGilda.map(id => () => this.cartaBuff(f, prova, id)), 180);
    }, 'torre');
  }
  // Quante volte insieme si affronta l'ombra scelta. Resta finché la pagina del gioco è aperta: tornando alla stessa tomba si ritrova, su un'altra si riparte da una
  volteTomba(id = this.tombaScelta) {
    if (this.volteScelte?.tomba !== id) this.volteScelte = { tomba: id, volte: 1 };
    return this.volteScelte.volte;
  }
  cambiaVolte(passo) {
    const volte = this.volteTomba(), nuove = Math.max(1, Math.min(R.volteMassime(this.tombaScelta), volte + passo));
    if (nuove === volte) return;
    this.volteScelte.volte = nuove;
    this.rifai();
  }
  sfidaTomba() { this.partita.sfida(this.tombaScelta, this.seconda(this.tombaScelta), this.volteTomba()); }
  // Che cosa si vince contro un'ombra, in tutto se la si affronta più volte insieme
  cartaPremio(f, p, id, insieme) {
    const C = ASPETTO.colori, { progressi } = p, volte = progressi.ombre[id], essenza = R.premioOmbra(progressi, id, volte, insieme), lacrime = R.lacrimeOmbra(progressi, id, insieme), chi = this.perChi(id), t = (k, v) => p.t('grafica.volte.' + k, v);
    const righe = insieme > 1 ? [t(volte ? 'essenza' : 'essenzaPrima', { essenza }), t('lacrime', { lacrime, chi })] : [volte ? p.t('cimitero.premio', { essenza }) : p.t('cimitero.premioPrima', { essenza, poi: R.premioOmbra(progressi, id, 1) }), p.t('strega.ombra', { ...D.strega, chi })];
    f.carta({ titolo: p.t('villaggio.essenzaOmbre'), icona: 'essenza', conto: p.perVolte(insieme).trim(), righe: [{ testo: righe[0], colore: C.essenza }, ...(lacrime ? [{ testo: righe[1], colore: C.lacrima }] : []), ...(volte ? [p.t('cimitero.vinte', { volte })] : []), ...(insieme > 1 ? [] : [p.t('cimitero.senzaBuff')])] });   // più volte insieme lo dice già l'avviso in basso
  }
  // Davanti a una tomba aperta: chi c'è dentro, che cosa dà e con chi lo si affronta. In basso, come alla torre, restano il pulsante e quante volte affrontarla
  tomba(f, p) {
    const id = this.tombaScelta, { progressi } = p, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, prova = id === R.PROVA, suo = id === R.BECCHINO, massime = R.volteMassime(id), volte = this.volteTomba(), tt = (k, x) => (prova ? p.tProva(k, x, progressi.prove + 1) : p.tOmbra(id, k, x));
    const avviso = volte > 1 ? c.aCapo(p.t('grafica.volte.avviso', { volte }), F.largo - 24) : [], piede = ASPETTO.torre.piede + (avviso.length && avviso.length * 14 + 8);   // 8: sopra ai pulsanti sporge il tasto da premere
    this.pagina(tt('nome'), () => {
      const { regione } = R.postoCapo(id), capi = prova ? D.strega.prova.capi : [id], { x, y } = f, X = x + capi.length * 56 + 6;
      capi.forEach((tipo, i) => {
        const u = { tipo, lato: 'nemici' }, da = x + i * 56;
        f.scheda(da, y, 52, 52, C.scheda, C.bordo);
        f.fondo.fillStyle(f.colore(u)); f.fondo.fillRect(da + 2, y + 2, 48, 48);
        f.ritratto(da + 4, y + 4, u).setScale(2).setPosition(da + 26, y + 26).setTint(ASPETTO.ambienteOmbre.nemici);
      });
      if (prova) [...capi.map(tipo => [p.nomeCapo(tipo), C.oro]), [tt('livello'), C.lacrima]].forEach(([testo, colore], i) => f.testo(X, y + 3 + i * 17, testo, colore));
      else [[tt('ombra', { capo: p.nomeCapo(id) }), C.oro], suo ? [tt('sfida'), C.tenue] : [p.nomeRegione(regione), C.tenue], [!suo && this.serve(id), C.lacrima]].filter(([testo]) => testo).forEach(([testo, colore], i, { length }) => f.testo(X, y + (length > 2 ? 3 : 12) + i * 17, testo, colore));
      f.y += 60;
      f.colonne([
        () => prova ? f.carta({ titolo: tt('inPalio'), icona: 'stella', righe: [{ testo: tt('testo'), colore: C.lacrima }, tt('senzaBuff')] }) : suo ? f.carta({ titolo: p.t('villaggio.essenzaOmbre'), icona: 'essenza', righe: [{ testo: tt('premio', { essenza: D.cimitero.lascito }), colore: C.essenza }, tt('senzaBuff')] }) : this.cartaPremio(f, p, id, volte),
        () => f.carta({ titolo: suo ? tt('chiede') : p.t('cimitero.forza'), icona: 'mischia', righe: suo ? [tt('comeFare'), tt('regola')] : [tt('regola')] })], 240);
      f.y += 4;
      if (this.puoSeconda(id)) this.scegliTeam(f, p, id, 'squadraTomba'); else this.cartaSquadra(f, p, R.squadra(progressi), 'squadraTomba');
    }, 'villaggio', { x: 0, y: 37, l: F.largo, a: F.alto - 37 - piede });
    const l = Math.min(360, F.largo - 16);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(0, F.alto - piede, F.largo, 1);
    avviso.forEach((r, i) => c.centrata(0, F.alto - piede + 7 + i * 14, F.largo, r, C.male));
    const a = ASPETTO.torre.piede - 12, x = Math.floor((F.largo - l) / 2), y = F.alto - a - 6, preso = massime > 1 ? this.contaVolte(c, x, y, a, volte, massime) + 10 : 0;
    c.bottone(x + preso, y, l - preso, a, tt('sfida'), () => this.sfidaTomba(), { vivo: true, tasto: 'entra' });
  }
  // Meno, quante volte, più. Il posto del numero è quello del più largo, così i pulsanti stanno fermi sotto al dito. Restituisce quanto è largo
  contaVolte(c, x, y, a, volte, massime) {
    const C = ASPETTO.colori, l = 38, scritto = n => this.partita.t('grafica.volte.' + (n > 1 ? 'tante' : 'una'), { volte: n }), largo = Math.max(...Array.from({ length: massime }, (_, i) => c.larga(scritto(i + 1)))) + 16;
    this.piuMeno(c, x, y, l, a, true, volte <= 1, () => this.cambiaVolte(-1));
    c.centrata(x + l, y + Math.floor(a / 2) - 5, largo, scritto(volte), volte > 1 ? C.oro : C.testo);
    this.piuMeno(c, x + l + largo, y, l, a, false, volte >= massime, () => this.cambiaVolte(1));
    return l * 2 + largo;
  }
  // Con una partenza sola non c'è da scegliere: persa la Stampede, il Giardino ricomincia comunque da lì
  riparte() { const { progressi: q } = this.partita; return (this.dalGuardiano || (R.daMiniboss(q, this.regioneScelta) && q.ripartenza?.piano === R.pianoMiniboss)) && (!this.seconda(this.regioneScelta) || R.rovescia(this.regioneScelta)) && this.partita.progressi.ripartenza?.regione === this.regioneScelta; }
  scegliZona(id) { if (id === this.regioneScelta) return; this.regioneScelta = id; this.dalGuardiano = true; this.regoleAperte = false; this.scorre = 0; this.rifai(); }
  // Senza gilda la porta sembra aperta come le altre, ma poi butta fuori: lo racconta il borgo
  cacciati() { return !R.conSede(this.partita.progressi) && this.manca() > 0; }
  // Quanti della gilda mancano, dove servono due squadre
  manca() { return this.regioneScelta === 'ondate' || !D.regioni[this.regioneScelta] ? 0 : R.mancaGilda(this.partita.progressi, this.regioneScelta); }
  // Chi non è mai entrato nella torre trova scelto il piano terra, finché non ha finito una lezione o non è salito
  maiSalito() { const { partita: p } = this; return !p.scoperte.length && !p.lezioni.length; }
  entraNellaTorre() {
    const { partita: p } = this;
    if (this.regioneScelta === 'ondate') return p.scendi(this.seconda('ondate'));
    if (this.regioneScelta === 'scuola') return p.addestra(this.lezione());
    if (this.cacciati()) return p.borgo.caccia();
    if (this.manca() || !D.regioni[this.regioneScelta] || !R.regioneAperta(p.progressi, this.regioneScelta)) return;   // manca qualcuno, o la zona è in lavorazione o chiusa finché l'altro non torna
    const giu = R.rovescia(this.regioneScelta);   // lì la gilda può ripartire dal guardiano, e cominciando da capo la run salvata si perde
    if (!giu && this.seconda(this.regioneScelta)) return p.entra(false, this.regioneScelta, true);
    if (this.riparte()) p.entra(true); else p.progressi.ripartenza ? this.vai('daUno') : p.entra(false, this.regioneScelta, giu);
  }
  conferma(f, chiave, valori, ritorno, azione, riempi = () => {}) {
    this.pagina(this.v(chiave === 'azzera' || chiave === 'abbandona' ? chiave + 'Titolo' : chiave, valori), () => {
      f.paragrafo(chiave === 'abbandona' && valori.tomba ? this.partita.tOmbra(valori.tomba, 'abbandonaTesto', { capo: this.partita.nomeSfidato(valori) }) : chiave === 'abbandona' && valori.vena ? this.partita.tVena('abbandonaTesto', valori) : chiave === 'abbandona' && valori.ondata ? this.partita.t('ondate.abbandonaTesto', valori) : this.v(chiave + 'Testo', valori), ASPETTO.colori.testo);
      riempi();
      f.fila([{ testo: this.v('annulla'), azione: () => this.vai(ritorno) }, { testo: this.v(chiave + 'Si', valori), pericolo: true, azione }], 40);
    }, ritorno);
  }
  // I buff che aspettano al guardiano: con due squadre, quelli di tutte e due
  buffSalvati() { const { buff, buffGilda = [] } = this.partita.progressi.ripartenza; return [...buff, ...buffGilda]; }
  daUno(f, p) { this.conferma(f, 'perdiBuff', { elenco: this.elencoBuff(this.buffSalvati()), piano: R.daMiniboss(p.progressi, this.regioneScelta) ? R.pianoMiniboss : 1 }, 'torre', () => p.entra(false, this.regioneScelta, R.rovescia(this.regioneScelta))); }
  abbandona(f, p) { const torna = this.dopoAbbandono || 'villaggio'; this.conferma(f, 'abbandona', p.stato, torna, () => { if (p.stato.stampede) R.lasciaStampede(p.progressi); p.stato = null; p.salva(); this.vai(torna); }); }
  azzera(f, p) {
    this.conferma(f, 'azzera', {}, 'menu', () => {
      p.progressi = R.nuoviProgressi();
      p.stato = null;
      p.scene = [];
      p.scoperte = [];
      p.consigliVisti = [];
      p.villaggio = 'borgo';
      this.avviso = null;
      p.salva();
      p.borgo.arriva();
      this.vai('villaggio');
    }, () => { if (p.autosave.stato === 'attivo') f.paragrafo(this.v('azzeraDrive'), ASPETTO.colori.testo); });
  }
  sostituisci(f, p) {
    this.conferma(f, 'sostituisci', {}, 'menu', () => this.sostituisciCon(this.daCaricare, 'villaggio.fileCaricato'), () => this.confronto(f, 'nelFile', this.daCaricare));
  }
  // Su Drive c'è un salvataggio diverso: si sceglie quale tenere
  scegliDrive(f, p) {
    const { autosave } = p;
    this.pagina(this.v('driveQuale'), () => {
      f.paragrafo(this.v('driveQualeTesto'), ASPETTO.colori.testo);
      this.confronto(f, 'suDrive', autosave.trovato.letto);
      f.fila([{ testo: this.v('annulla'), azione: () => this.vai('menu') }, { testo: this.v('tieniDrive'), azione: () => autosave.tieniDrive() }, { testo: this.v('tieniQui'), azione: () => autosave.tieniQui() }], 40);
    }, 'menu');
  }
  sostituisciCon(letto, chiave) {
    const { partita: p } = this;
    p.applica(letto);
    this.avviso = null;
    p.salva();
    p.borgo.arriva();
    this.vai('menu');
    this.esito(letto.tornato ? 'grafica.tornato' : chiave);
  }
  confronto(f, nome, letto) {
    const p = this.partita;
    f.colonne([[nome, letto.progressi, letto.run], ['adesso', p.progressi, p.stato]].map(voce => () => f.carta(this.contenuto(...voce))), 240);
  }
  testoRun(run) { return run.tomba ? this.partita.tOmbra(run.tomba, 'inCorso', { capo: this.partita.nomeSfidato(run) }) : run.vena ? this.partita.tVena('inCorso', run) : run.ondata ? this.partita.t('ondate.inCorso', run) : this.v('contenutoRun', { piano: run.piano }); }
  contenuto(chi, q, run) {
    return { titolo: this.v(chi), righe: [
      this.v('contenuto', { valute: this.partita.elencoValute(Valute.tutte(q), 'valute').join(', '), nodi: q.nodi.length, nodiTotali: Object.values(D.nodi).filter(n => R.rami(q).includes(n.ramo)).length, unici: R.uniciPresi(q).length, uniciTotali: R.unici.length, buff: this.elencoBuff(q.ripartenza?.buff || []) }),
      ...(R.inCorso(run) ? [this.testoRun(run)] : [])] };
  }

  // --- Durante la run --------------------------------------------------
  // Da che parte si va al prossimo piano. Quando la strada è una sola si dice soltanto quanto oro si è trovato
  percorso(f, p) {
    const { stato } = p, C = ASPETTO.colori, strade = R.stradeAperte(stato), piano = stato.piano + 1, oro = R.oroTrovato(stato), alto = p.stanza.formato.largo > 400;
    const vai = i => { if (R.scegliStrada(stato, i)) { Effetti.fai('porta'); p.incassa([]); p.piano(); } }, facce = nemici => nemici.flatMap(n => Array(n.quanti).fill(n.tipo));
    if (strade.length > 1 && strade[0].buff) return this.porte(f, p, strade, vai);
    this.finestra(() => {
      f.titolo(p.t(strade.length > 1 ? 'ui.percorso' : 'ui.percorsoUnico', { piano }));
      if (oro) {
        f.paragrafo(p.t('ui.percorsoOro', { oro }), C.oro, true);
        if (stato.trovati) f.paragrafo(p.t('materiali.primaVolta', stato.trovati), C.oro, true);
        if (stato.saliti.length) f.paragrafo(p.testoSaliti(stato.saliti), C.oro, true);
      }
      if (strade.length > 1) {
        f.paragrafo(p.t('ui.percorsoTesto'), undefined, true);
        f.colonne(strade.map(({ premio, oro: quanto, nemici }, i) => () => f.carta({ titolo: p.t(`strade.${premio}.nome`), icona: ASPETTO.strade[premio], minimo: alto ? 160 : 132, teste: facce(nemici), azione: () => vai(i),
          righe: [{ testo: p.t(`strade.${premio}.testo`, { oro: quanto }), colore: premio === 'oro' ? C.oro : C.testo }, nemici.map(n => p.nomeCapo(n.tipo) + (n.quanti > 1 ? ` x${n.quanti}` : '')).join(', ')] })), 130);
      } else {
        const [{ nemici }] = strade;
        f.paragrafo(nemici.length ? p.t('ui.percorsoCapo', { capo: p.nomeCapo(nemici[0].tipo) }) : p.t('ui.percorsoRiposo'), C.testo, true);
        f.fila([{ testo: p.t('ui.percorsoVai'), vivo: true, azione: () => vai(0) }], 40);
      }
      if (oro) this.vitaDopo(f, p);
      f.paragrafo(p.finora(), undefined, true);
    });
  }
  // La vita di ognuno dopo uno scontro, a parole. Quando si rialza chi è rimasto a terra lo dice anche la pagina del buff
  aTerra(stato) { return stato.eroi.some(e => e.pv <= 0); }
  vitaDopo(f, p) {
    f.paragrafo(p.t('ui.recupero', { elenco: p.stato.eroi.map(e => (e.pv > 0 ? `${p.nomeEroe(e.id)} ${p.cifra(e.pvPrima)} → ${p.cifra(e.pv)}` : p.t('ui.giu', { chi: p.nomeEroe(e.id) }))).join(', ') }), undefined, true);
    this.restaGiu(f, p);
  }
  restaGiu(f, p) { if (this.aTerra(p.stato)) f.paragrafo(p.t(p.stato.ondata ? 'ondate.aTerra' : p.stato.ingaggio ? 'ingaggi.aTerra' : 'ui.restaGiu'), ASPETTO.colori.male, true); }
  riposo(f, p) {
    const { stato } = p, scelte = R.potenziabili(stato), percento = Math.round(D.generali.curaRiposo * 100), giu = this.aTerra(stato);
    const fatto = (...scelta) => { if (R.riposa(stato, ...scelta)) { Effetti.fai('cura'); this.riposato(p); } };
    this.finestra(() => {
      f.titolo(p.t('ui.riposo', { piano: stato.piano }));
      this.chiSceglie(f, p, 'riposo');
      f.paragrafo(p.t('ui.riposoTesto', { elenco: stato.eroi.map(e => (e.pv > 0 ? `${p.nomeEroe(e.id)} ${p.cifra(e.pv)}/${p.cifra(e.pvMax)}` : p.t('ui.giu', { chi: p.nomeEroe(e.id) }))).join(', ') }), undefined, true);
      f.colonne([
        () => f.carta({ titolo: p.t('ui.cura'), icona: 'cura', righe: [p.t('ui.curaTesto', { percento }), ...(giu ? [p.t('ui.curaRialza')] : [])], minimo: 62, azione: () => fatto('cura') }),
        () => f.carta({ titolo: p.t('ui.potenzia'), icona: 'buff', righe: [p.t(scelte.length ? 'ui.potenziaTesto' : 'ui.potenziaNo'), ...(giu && scelte.length ? [p.t('ui.potenziaRialza', { percento: Math.round(R.ritornoIn(stato) * 100) })] : [])], minimo: 62, spenta: !scelte.length, azione: () => this.vai('potenzia') })]);
      this.portaCamerino(f, p, 'riposo');
    });
  }
  // La stessa pagina per l'altra squadra: anche il pannello deve far vedere la sua
  poi(p) { if (p.stato.schiera) p.allinea(); this.vai(p.stato.fase); }
  riposato(p) { p.incassa([]); p.stato.fase === 'riposo' ? this.poi(p) : p.piano(); }   // con due squadre si riposa una alla volta
  potenzia(f, p) {
    const { stato } = p;
    this.finestra(() => {
      f.titolo(p.t('ui.potenziaTitolo'));
      f.colonne(R.potenziabili(stato).map(id => () => f.carta({ mosse: true, chi: Glossario.delBuff(id, p.lingua), titolo: p.t(`buff.${id}.nome`), icona: ASPETTO.buff.icone[id],
        righe: [false, true].map(dopo => ({ testo: p.t(dopo ? 'ui.dopo' : 'ui.prima', { testo: p.t(`buff.${id}.testo`, R.valoriBuff(stato, id, dopo)) }), colore: dopo ? ASPETTO.colori.bene : ASPETTO.colori.tenue })),
        azione: () => { if (R.riposa(stato, 'potenzia', id)) { Effetti.fai('buff'); this.riposato(p); } } })), 180);
      f.fila([{ testo: p.t('ui.indietro'), azione: () => this.vai('riposo') }]);
    });
    this.indietro = () => this.vai('riposo');
  }
  cartaBuff(f, stato, id) { f.carta(this.voceBuff(stato, id)); }
  voceBuff(stato, id) {
    const { partita: p } = this;
    return { mosse: true, chi: Glossario.delBuff(id, p.lingua), titolo: p.t(`buff.${id}.nome`) + (stato.potenziati.includes(id) ? ' +' : ''), icona: ASPETTO.buff.icone[id], righe: [p.t(`buff.${id}.testo`, R.valoriBuff(stato, id))] };
  }
  buffPresi(f, p) {
    const { stato } = p, scegliendo = stato.fase === 'buff', torna = () => (scegliendo ? this.vai('buff') : this.chiudi());   // si apre anche dalla scelta del buff
    this.finestra(() => {
      f.titolo(stato.stampede ? this.st('inUso') : stato.tomba ? p.tOmbra(stato.tomba, 'ombra', { capo: p.nomeSfidato(stato) }) : stato.vena ? p.tVena('nome') : p.t(stato.ondata ? 'ondate.bottino' : 'grafica.buffPresi'));
      if (stato.stampede) f.paragrafo(this.st('perScontro', { squadra: this.nomeSquadraStampede(p) }), ASPETTO.colori.testo, true);
      else if (stato.tomba) f.paragrafo(p.tOmbra(stato.tomba, 'senzaBuff'), ASPETTO.colori.testo, true);
      else if (stato.vena) f.paragrafo(p.tVena('inPalio', stato), ASPETTO.colori.testo, true);
      else if (stato.ondata) f.paragrafo(R.bottino(stato).oro ? p.t('ondate.inPalio', { bottino: p.testoBottino() }) + ' ' + p.t('ondate.rischio') : p.t('ondate.nienteInPalio'), ASPETTO.colori.testo, true);
      else if (!stato.buff.length) f.paragrafo(p.t('ui.nessunBuff'), undefined, true);
      f.colonne(stato.buff.map(id => () => this.cartaBuff(f, stato, id)), 180);
      f.fila([{ testo: p.t(scegliendo ? 'grafica.buff.scegli' : 'grafica.continua'), vivo: true, azione: torna }]);
    });
    this.indietro = torna;
  }
  // Nei Sotterranei, vinta un'ondata: uscire con il bottino o rischiarlo
  bivio(f, p) {
    const { stato } = p, C = ASPETTO.colori, { ondata } = stato, prossima = ondata + 1, bottino = p.testoBottino(), capo = R.minibossOndata(prossima), inFondo = R.inFondo(stato), rilancio = p.t(`ondate.rilancia${R.rilancioOndata(prossima)}`);
    this.finestra(() => {
      f.titolo(p.t(inFondo ? 'ondate.finita' : 'ondate.superata', { ondata, rilancio }));
      if (inFondo) f.paragrafo(p.t('ondate.fine'), undefined, true);
      f.paragrafo(p.t('ondate.adesso', { bottino }), C.testo, true);
      f.colonne([
        () => f.carta({ titolo: p.t('ondate.esci'), icona: 'oro', righe: [{ testo: p.t('ondate.esciTesto', { bottino }), colore: C.testo }], minimo: inFondo ? 58 : 118,
          azione: () => { if (p.incassa(R.esciOndate(stato))) { Effetti.fai('compra'); this.vai('riepilogo'); } } }),
        ...(inFondo ? [] : [() => f.carta({ titolo: rilancio, icona: 'altro', righe: [{ testo: p.t('ondate.rilanciaTesto', { ondata: prossima, bottino: p.testoBottino(R.bottino(stato, prossima)) }), colore: C.testo },
          p.t('ondate.piuForti', R.aumentoOndata()), ...(capo ? [{ testo: p.t('ondate.miniboss', { capo: p.nomeCapo(capo) }), colore: C.oro }] : []), { testo: p.t('ondate.rischio'), colore: C.male }], minimo: 118,
          azione: () => { if (R.rilancia(stato)) { Effetti.fai('carica'); p.incassa([]); p.piano(); } } })])]);
      this.vitaDopo(f, p);
    });
  }
  tornando(stato) { return stato.scuola ? this.scuola('torna') : stato.sfida ? this.partita.t('grafica.quest.torna') : stato.ingaggio ? this.ing('torna') : stato.saggio ? this.partita.t('sede.torna') : stato.tomba ? this.partita.tOmbra(stato.tomba, 'ritorna') : stato.vena ? this.partita.tVena(this.venaDa === 'nani' ? 'torna' : 'tornaMiniera') : this.partita.giu(stato) ? this.partita.t('grafica.ribalta.torna') : this.v('indietro'); }
}
