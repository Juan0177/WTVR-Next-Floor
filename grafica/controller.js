/* CONTROLLER: giocare con un gamepad. Legge i tasti a ogni fotogramma e li passa a ciò che è aperto: una pagina, il borgo, una scena, lo scontro, la parata.
   Le pagine non devono sapere che esiste: il cursore si sposta tra i riquadri da toccare che ognuna disegna già (tocchi).
   Tasti: quale pulsante fa che cosa, senza toccare la pagina. Controller: che cosa succede. Cursore: ciò che si vede. */
const DURANTE_LA_RUN = ['schieramento', 'buff', 'percorso', 'riposo', 'potenzia', 'bivio', 'camerino', 'buffPresi', 'riepilogo', 'resoconto', 'desiderio', 'lato', 'paga', 'dimentica', 'dimenticaChi', 'riporta', 'finale', 'titoli'];
const LATI = { su: [0, -1], giu: [0, 1], sinistra: [-1, 0], destra: [1, 0] };

const Tasti = {
  CHIAVE: 'wtvr-next-floor-grafica-controller',   // come i volumi: resta in questo browser, fuori dal salvataggio
  HOME: 16,                                   // il tasto della marca se lo tiene il sistema
  AZIONI: Object.keys(ASPETTO.controller.predefiniti),
  MARCHE: ['xbox', ...Object.keys(ASPETTO.controller.marche)],
  marca: 'xbox',                              // di che famiglia è l'ultimo usato: decide i nomi dei tasti
  pulsanti: 17,                               // quanti ne ha
  scelti: {},                                 // marca -> { azione: pulsante }, se il giocatore li ha cambiati

  marcaDi(id) { return Object.entries(ASPETTO.controller.marche).find(([, segno]) => segno.test(id))?.[0] || 'xbox'; },
  predefiniti(marca = this.marca) { return { ...ASPETTO.controller.predefiniti, ...ASPETTO.controller.diversi[marca] }; },
  get cambiati() { return !!this.scelti[this.marca]; },
  // Se la conferma è su un pulsante che questo controller non ha, valgono quelli di partenza: altrimenti non si potrebbe più rimediare
  get tutti() { const t = this.scelti[this.marca]; return t && t.conferma < this.pulsanti ? t : this.predefiniti(); },
  azioneDi(pulsante) { const t = this.tutti; return this.AZIONI.find(a => t[a] === pulsante); },
  // Un tasto fa una cosa sola: se era già di un'altra azione, le due se lo scambiano. Così nessuna resta senza
  assegna(azione, pulsante) {
    const t = { ...this.tutti }, altra = this.azioneDi(pulsante);
    if (altra) t[altra] = t[azione];
    t[azione] = pulsante;
    this.scelti[this.marca] = t;
    this.salva();
  },
  ripristina() { delete this.scelti[this.marca]; this.salva(); },

  // Ciò che si legge può essere rovinato, o venire da una versione con meno azioni: quel che va bene resta, il resto prende il primo pulsante libero
  completa(letti, marca) {
    if (!letti || typeof letti !== 'object') return null;
    const base = this.predefiniti(marca), t = {}, liberi = n => !Object.values(t).includes(n), buono = n => Number.isInteger(n) && n >= 0 && n < 32 && n !== this.HOME;
    for (const a of this.AZIONI) if (buono(letti[a]) && liberi(letti[a])) t[a] = letti[a];
    if (!Object.keys(t).length) return null;
    for (const a of this.AZIONI) if (!(a in t)) t[a] = [base[a], ...Array(16).keys()].find(liberi);
    return t;
  },
  carica() {
    this.scelti = {};
    try {
      const letti = JSON.parse(localStorage.getItem(this.CHIAVE));
      for (const marca of this.MARCHE) { const t = this.completa(letti?.[marca], marca); if (t) this.scelti[marca] = t; }
    } catch { /* restano quelli di partenza */ }
  },
  salva() { try { if (Object.keys(this.scelti).length) localStorage.setItem(this.CHIAVE, JSON.stringify(this.scelti)); else localStorage.removeItem(this.CHIAVE); } catch { /* vale finché la pagina è aperta */ } },

  // Il riquadro più vicino da una parte: prima chi è allineato, poi chi è di sbieco. da e voci hanno x, y, l, a
  vicino(da, voci, verso, soloAllineati = false) {
    const [dx] = LATI[verso], asse = dx ? ['x', 'l', 'y', 'a'] : ['y', 'a', 'x', 'l'], avanti = ['giu', 'destra'].includes(verso), [p, m, q, n] = asse;
    const peso = v => {
      const lontano = avanti ? v[p] - (da[p] + da[m]) : da[p] - (v[p] + v[m]), sbieco = Math.max(0, v[q] - (da[q] + da[n]), da[q] - (v[q] + v[n]));
      const oltre = avanti ? v[p] + v[m] / 2 > da[p] + da[m] / 2 : v[p] + v[m] / 2 < da[p] + da[m] / 2;
      if (!oltre || lontano < -Math.min(v[m], da[m]) / 2 || (soloAllineati && sbieco)) return Infinity;
      return Math.max(0, lontano) + (sbieco ? 1000 + sbieco * 2 : 0) + Math.abs(v[q] + v[n] / 2 - da[q] - da[n] / 2) * 0.3;
    };
    return voci.map(v => [peso(v), v]).filter(([k]) => k < Infinity).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  },
};

const Controller = {
  attivo: false,                              // si vede il cursore
  modo: null,                                 // con che cosa si sta giocando: 'pad', 'tasti' (tastiera e mouse) o null (dito). Decide quali tasti si vedono accanto ai pulsanti
  collegato: null,                            // il nome dell'ultimo usato
  verso: null,                                // la direzione tenuta premuta: nel borgo si cammina
  ascolta: null,                              // l'azione che aspetta un pulsante nuovo
  prima: new Map(),                           // per ogni controller: i pulsanti già premuti al fotogramma prima, e le levette che si sono viste ferme almeno una volta
  fuoco: null,                                // nelle pagine { foglio, x, y }, nello scontro { gruppo, i }

  avvia(gioco) {
    this.gioco = gioco;
    Tasti.carica();
    if (!matchMedia('(pointer: coarse)').matches) this.modo = 'tasti';
    const spegni = e => {
      if (e.type === 'pointermove' && !e.movementX && !e.movementY) return;
      this.cambiaModo(e.type === 'keydown' || e.pointerType === 'mouse' ? 'tasti' : null);
      if (e.type !== 'keydown' || this.partita?.schermate && this.dove() !== 'scontro') this.spegni();   // nello scontro il cursore serve anche con le frecce
    };
    for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, spegni, { capture: true, passive: true });
    addEventListener('keydown', e => this.daTastiera(e));
    addEventListener('gamepaddisconnected', () => { if (!this.trovati().length) { this.collegato = null; this.spegni(); this.avvisa('scollegato'); this.rifaiPagina(); } });
    gioco.events.on('prestep', ora => this.passo(ora));
  },
  trovati() { try { return [...(navigator.getGamepads?.() || [])].filter(g => g?.connected); } catch { return []; } },
  nome(azione) { return this.modo === 'tasti' ? this.partita.t('grafica.controller.tastiera.' + azione) : this.nomeTasto(Tasti.tutti[azione]); },
  cambiaModo(modo) {
    if (modo === this.modo) return;
    this.modo = modo;
    if (modo !== 'pad') this.verso = null;
  },
  nomeTasto(n) { const { partita } = this, nomi = TESTI[partita.lingua].grafica.controller.tasti; return nomi[Tasti.marca][n] || nomi.croce[n - 12] || partita.t('grafica.controller.numero', { numero: n + 1 }); },
  avvisa(chiave, valori) { this.avviso = { chiave, valori, finoA: performance.now() + ASPETTO.controller.avviso }; },
  // Schermo intero e scelta di un file: alcuni browser li concedono solo a un tocco, un clic o un tasto vero
  negato() {
    if (!this.agisce || !navigator.userActivation || navigator.userActivation.isActive) return false;
    this.avvisa('serveTocco');
    return true;
  },
  spegni() {
    if (!this.attivo) return;
    this.attivo = false;
    if (this.partita?.stato && this.dove() === 'scontro') this.partita.guardaSkill(null);
  },
  rifaiPagina() { const { schermate } = this.partita || {}; if (schermate?.luogo === 'controlli') schermate.rifai(); },

  // --- Lettura ---------------------------------------------------------------
  passo(ora) {
    this.partita = this.gioco.scene.getScene('stanza')?.partita;
    if (!this.partita?.schermate) return;
    const { levetta, ripete } = ASPETTO.controller, premuti = [], qui = document.hasFocus();
    let verso = null, scorre = null;
    const tutti = this.trovati();
    for (const g of tutti) {
      const giu = new Set(g.buttons.flatMap((b, i) => (b.pressed || b.value > 0.5 ? [i] : []))), { giu: gia, ferme = new Set() } = this.prima.get(g.index) || {};
      this.prima.set(g.index, { giu, ferme });
      if (!qui) continue;                     // si sta usando un'altra finestra
      // Un grilletto o un pedale contati come levetta stanno sempre a fondo corsa: finché un asse non è passato dal centro non vale
      g.axes.forEach((v, i) => { if (Math.abs(v) < 0.3) ferme.add(i); });
      const asse = i => (ferme.has(i) ? g.axes[i] : 0), x = asse(0), y = asse(1), [sx, sy] = g.mapping === 'standard' ? [asse(2), asse(3)] : [0, 0], destra = Math.max(Math.abs(sx), Math.abs(sy)) > levetta, forte = Math.max(Math.abs(x), Math.abs(y)) > levetta;
      const nuovi = gia ? [...giu].filter(i => !gia.has(i) && i !== Tasti.HOME) : [];
      if (nuovi.length || forte || !gia || destra) this.riconosci(g);
      premuti.push(...nuovi);
      verso ??= Object.keys(LATI).find(v => giu.has(Tasti.tutti[v])) || (forte ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 'sinistra' : 'destra') : y < 0 ? 'su' : 'giu') : null);
      if (destra) scorre = [sx, sy].map(v => (Math.abs(v) > levetta ? v : 0));
    }
    for (const i of this.prima.keys()) if (!tutti.some(g => g.index === i)) this.prima.delete(i);
    if (this.ascolta && (this.partita.schermate.luogo !== 'controlli' || ora > this.ascolta.finoA)) { this.ascolta = null; this.rifaiPagina(); }
    if (this.ascolta) {
      if (!premuti.length) return;
      Tasti.assegna(this.ascolta.azione, premuti[0]);
      this.ascolta = null;
      this.aspetta = true;                    // il tasto appena scelto non deve anche muovere il cursore
      Effetti.fai('buff');
      return this.rifaiPagina();
    }

    // Cambiata la schermata, una direzione ancora premuta non vale finché non la si lascia
    const dove = this.dove();
    if (dove !== this.eraDove) {
      const pagina = s => !!s?.startsWith('pagina');
      if (dove !== 'campo' && this.eraDove !== 'campo') this.fuoco = null;   // scritto un nome, si torna dov'era il cursore
      // Chi sta premendo in fretta per finire un dialogo o uno scontro non deve comprare o scegliere la prima cosa che compare
      this.fretta = pagina(dove) && !pagina(this.eraDove);
      this.quieta = pagina(dove) ? ora + ASPETTO.controller.quiete : 0;
      if (pagina(dove) && this.modo !== 'pad') this.attivo = false;   // il cursore delle pagine è solo del controller
      this.eraDove = dove;
      this.aspetta = true;
    }
    if (!verso) this.aspetta = false;
    if (this.aspetta) verso = null;
    this.verso = dove === 'borgo' ? verso : null;
    if (premuti.length) Suono.sveglia();
    for (const n of premuti) {
      const azione = Tasti.azioneDi(n);
      if (azione === 'conferma' && ora < this.quieta) { if (this.fretta) this.quieta = ora + ASPETTO.controller.quiete; continue; }
      if (azione && !LATI[azione]) { this.premi(azione); return this.inVista(); }   // uno per volta: può aver cambiato schermata
    }
    if (verso !== this.tenuto) { this.tenuto = verso; this.ancora = ora + ripete[0]; if (verso) this.premi(verso); }
    else if (verso && ora > this.ancora) { this.ancora = ora + ripete[1]; this.premi(verso); }
    this.inVista();
    if (scorre && dove.startsWith('pagina')) { const s = this.partita.schermate; this.attivo = true; this.cambiaModo('pad'); this.avanzo = scorre.map((v, i) => (this.avanzo?.[i] || 0) + v * ASPETTO.controller.scorre); s.vaiA(s.scorre + Math.trunc(this.avanzo[1]), s.scorreX + Math.trunc(this.avanzo[0])); this.avanzo = this.avanzo.map(v => v % 1); }
  },
  riconosci(g) {
    const marca = Tasti.marcaDi(g.id), cambia = marca !== Tasti.marca || this.collegato !== g.id;
    if (!cambia) return;
    const primo = !this.collegato;
    Tasti.marca = marca;
    Tasti.pulsanti = g.buttons.length;
    this.collegato = g.id;
    if (primo) this.avvisa('collegato', { menu: this.nomeTasto(Tasti.tutti.menu) });
    this.rifaiPagina();
  },
  // Che cosa sta aspettando un comando
  dove() {
    const { schermate: s, borgo: b, stanza, stato } = this.partita;
    if (this.partita.inViaggio) return 'viaggio';
    if (s.campo) return 'campo';
    if (s.luogo === 'villaggio') return b.dialogo ? 'dialogo' : 'borgo';
    if (s.luogo) return 'pagina ' + s.luogo;
    if (stanza.introduzione.regione) return 'introduzione';
    if (stanza.epilogo?.attivo) return 'epilogo';
    if (stanza.pannello?.guida?.attende) return 'guida';
    if (stanza.parata.fine) return 'parata';
    return stato ? 'scontro' : 'niente';
  },
  premi(azione, daTasti = false) {
    this.avviso = null;                       // si è già ricominciato a giocare
    if (!daTasti) this.cambiaModo('pad');
    const prima = this.attivo, { schermate, borgo, stanza } = this.partita, [dove] = this.dove().split(' ');
    this.attivo = this.agisce = true;
    try {
      if (dove === 'viaggio') { if (azione === 'conferma') this.partita.viaggio.tocca(); }
      else if (dove === 'campo') { if (['conferma', 'annulla', 'menu'].includes(azione)) schermate.campo.blur(); }
      else if (dove === 'borgo') this.nelBorgo(azione, borgo);
      else if (dove === 'dialogo') this.nelDialogo(azione, borgo);
      else if (dove === 'introduzione') { if (azione === 'conferma') stanza.introduzione.avanti(); else if (azione === 'menu') stanza.introduzione.salta(); }
      else if (dove === 'epilogo') { if (['conferma', 'annulla', 'menu'].includes(azione)) stanza.epilogo.salta(); }
      else if (dove === 'guida') { const { guida } = stanza.pannello, passo = { sinistra: -1, destra: 1 }[azione]; if (azione === 'annulla' && guida.tasti.length) guida.premi(guida.tasti[0]); else if (['conferma', 'annulla'].includes(azione)) guida.avanti(); else if (passo) guida.passa(passo); else if (azione === 'menu') this.partita.apriPausa(); }
      else if (dove === 'parata') { if (azione === 'conferma') stanza.parata.tocca(); }
      else if (dove === 'pagina' || dove === 'scontro') {
        if (!prima && (LATI[azione] || azione === 'conferma')) return this.mostraCursore(dove);   // il primo comando fa solo vedere dove si è
        this[dove](azione);
      }
    } finally { this.agisce = false; }
  },
  // Lo scontro, e le scelte tra un piano e l'altro. Le altre pagine e il borgo hanno già i loro tasti
  daTastiera(e) {
    const s = this.partita?.schermate;
    if (!s || s.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
    const { partita: p } = this, { mosse, ulti, azioni } = ASPETTO.controller.tastiera, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, [dove] = this.dove().split(' '), m = k ? mosse.indexOf(k) : -1, u = k ? ulti.indexOf(k) : -1;
    if (dove === 'pagina') {
      if ((s.luogo === 'pausa' && azioni[k] === 'menu') || (['desiderio', 'lato', 'paga'].includes(s.luogo) && azioni[k] === 'desiderio')) { s.tasto = e; return s.indietro(); }   // lo stesso tasto apre e chiude
      if (s.spiegazione.aperta || performance.now() < this.quieta) return;
      if (s.nellAlbero() && azioni[k] === 'conferma') { s.tasto = e; return Effetti.tocco(() => s.sbloccaNodo(s.nodo)); }   // Spazio o Invio: il nodo scelto
      if (s.alBanco() && s.pezzo && (azioni[k] === 'conferma' || k === 'r')) { s.tasto = e; return Effetti.tocco(() => (k === 'r' ? s.indossaPezzo(s.pezzo) : s.compraPezzo(s.pezzo))); }   // Spazio o Invio compra il pezzo scelto, R lo indossa
      if (s.prendiSubstat && (azioni[k] === 'conferma' || k === 'r')) { s.tasto = e; return Effetti.tocco(() => (k === 'r' ? s.lasciaSubstat?.() : s.prendiSubstat())); }   // Spazio o Invio: il pulsante principale dei nani o della pagina di un pezzo; R toglie le substat, o rinuncia a cambiarne una
      if (s.prendiMax && k === 'x') { s.tasto = e; return Effetti.tocco(s.prendiMax); }   // tutti i livelli che si possono pagare, del pezzo scelto o del personaggio
      if (s.prendiUlti && azioni[k] === 'conferma') { s.tasto = e; return Effetti.tocco(s.prendiUlti); }   // nella scheda di un personaggio, la ulti che si legge
      if (!DURANTE_LA_RUN.includes(s.luogo)) return;
      if (s.luogo === 'riepilogo' && ['su', 'giu'].includes(azioni[k])) return s.vaiA(s.scorre + (azioni[k] === 'giu' ? 42 : -42));   // qui c'è da leggere più di quanto ci sta
      const v = k === 'Enter' ? this.voci().find(v => v.t.bottone && v.t.vivo) : k === 'r' ? this.daRipetere() : this.numerate()[parseInt(k, 10) - 1];
      if (!v) return;
      s.tasto = e;
      return Effetti.tocco(v.t.azione);
    }
    if (dove !== 'scontro') return;
    s.tasto = e;
    const { pannello: q } = p, prima = this.attivo;
    if ((m >= 0 && m < q.mosse().length) || (u >= 0 && u < q.listaUlti().length)) {
      if (q.nota.aperta) q.chiudiNota();
      if (m >= 0 && !p.mioTurno) return;
      this.comando();
      this.fuoco = m >= 0 ? { gruppo: 'mossa', i: m } : { gruppo: 'ulti', i: u };
      this.attivo = true;
      if (p.scelta === this.comando().id && this.mirabili().length) return p.toccaUnita(this.bersaglio());   // lo stesso tasto due volte: su chi è già indicato
      return this.usa(this.comando());
    }
    if (!azioni[k]) return;
    if (azioni[k] === 'annulla' && !q.nota.aperta && !p.daAnnullare) return p.apriPausa();   // Esc senza niente da annullare
    this.premi(azioni[k], true);
    if (!LATI[azioni[k]] && azioni[k] !== 'conferma') this.attivo = prima;   // il cursore compare solo a chi sceglie con le frecce
  },
  // Tra un piano e l'altro si sceglie anche con i numeri, nell'ordine in cui si legge. Il pulsante acceso ha Invio
  numerate() { return this.voci().filter(v => !v.t.ferma && !v.t.senzaNumero && !(v.t.bottone && v.t.vivo)).slice(0, 9); },
  daRipetere() { return this.voci().find(v => v.t.tasto === 'ripeti'); },   // alla fine della run
  mostraCursore(dove) { if (dove === 'scontro') this.guarda(); },

  // --- Parole sottolineate: una per volta, e dopo l'ultima si chiude -----------
  parole(nota, ids, apri, chiudi) {
    const i = ids.indexOf(nota.aperta), dopo = ids[i + 1];
    if (dopo === undefined) { if (nota.aperta) chiudi(); } else apri(dopo);
  },

  // --- Borgo -------------------------------------------------------------------
  nelBorgo(azione, b) {
    if (azione === 'conferma') { b.strada = b.destinazione = null; b.premiA(); }
    else if (azione === 'annulla') b.strada = b.destinazione = null;
    else if (azione === 'menu' && !b.bloccato) b.partita.schermate.vai('menu');
    else if (azione === 'legenda') b.alleQuest();
    else if (azione === 'spiega') b.allaMappa();
  },
  nelDialogo(azione, b) {
    const d = b.dialogo;
    if (azione === 'spiega') return this.parole(b.nota, b.riquadro.tocchi.filter(t => t.parola).map(t => t.parola), id => b.nota.apri(id, this.partita), () => b.nota.chiudi());
    if (b.nota.aperta) { if (!LATI[azione]) b.nota.chiudi(); return; }
    if (azione === 'conferma') return b.avanti();
    if (azione === 'annulla') return d.scelte && d.finita && d.pagina === d.pagine - 1 ? b.risponde(d.scelte.length - 1) : b.avanti();   // l'ultima risposta è sempre "non ora"
    if (azione === 'su') b.cursore(-1);
    if (azione === 'giu') b.cursore(1);
  },

  // --- Pagine --------------------------------------------------------------------
  // Tutto ciò che si può scegliere, con il posto sullo schermo
  voci(parole = false) {
    const s = this.partita.schermate, { x, y, width, height } = s.taglio;
    return [['cornice', 0, 0], ['corpo', x - s.scorreX, y - s.scorre]].flatMap(([foglio, dx, dy]) => s[foglio].tocchi.filter(t => !!t.parola === parole).map(t => {
      const v = { t, foglio, x: t.x + dx, y: t.y + dy, l: t.l, a: t.a };
      v.visibile = foglio === 'cornice' || (v.y + v.a > y && v.y < y + height && v.x + v.l > x && v.x < x + width);
      v.intera = foglio === 'cornice' || (v.y >= y && v.y + v.a <= y + height);
      return v;
    }));
  },
  // La pagina si ridisegna dopo ogni scelta: il cursore torna su ciò che sta dove era lui
  scelta(voci = this.voci()) {
    if (!voci.length) return null;
    const { fuoco } = this, { zoom } = this.partita.schermate;
    if (!fuoco || !voci.some(v => v.foglio === fuoco.foglio) || (fuoco.foglio === 'corpo' && fuoco.zoom !== zoom)) return this.iniziale(voci);
    const stessi = voci.filter(v => v.foglio === fuoco.foglio), lontano = v => Math.abs(v.t.x - fuoco.x) + Math.abs(v.t.y - fuoco.y);
    return stessi.reduce((m, v) => (lontano(v) < lontano(m) ? v : m));
  },
  iniziale(voci) {
    const corpo = voci.filter(v => v.foglio === 'corpo'), cornice = voci.filter(v => v.foglio === 'cornice'), libere = corpo.filter(v => !v.t.ferma);
    const soloBottoni = corpo.every(v => v.t.bottone || v.t.passo) && corpo.find(v => v.t.vivo);
    return voci.find(v => v.t.primo) || cornice.find(v => v.t.vivo) || soloBottoni || libere.find(v => v.visibile) || corpo.find(v => v.visibile) || libere[0] || corpo[0] || cornice.find(v => v.t.voce !== undefined || v.t.aperta) || cornice[0];
  },
  // Appena si apre una pagina, si cambia tab o si compra qualcosa, ciò che è scelto deve vedersi per intero
  inVista() {
    if (!this.attivo || !this.dove().startsWith('pagina') || this.fuoco) return;
    const v = this.scelta();
    if (v) this.vaiSu(v, true);
  },
  vaiSu(v, soloVista = false) {
    const s = this.partita.schermate, { x, y, width, height } = s.taglio, gioco = 8;
    this.fuoco = { foglio: v.foglio, x: v.t.x, y: v.t.y, zoom: s.zoom };
    if (v.foglio === 'corpo') {
      if (v.x < x + gioco) s.vaiA(s.scorre, v.t.x - gioco);
      else if (v.x + v.l > x + width - gioco) s.vaiA(s.scorre, v.t.x + v.l + gioco - width);
      if (v.y < y + gioco || v.a > height - gioco * 2) s.vaiA(v.t.y - gioco);
      else if (v.y + v.a > y + height - gioco) s.vaiA(v.t.y + v.a + gioco - height);
      s.velocita = 0;
    }
    if (soloVista) return;
    if (v.t.voce !== undefined) s.indica(v.t.voce);
    v.t.sopra?.();
  },
  muovi(verso) {
    const s = this.partita.schermate, voci = this.voci(), ora = this.scelta(voci), { x, y, width, height } = s.taglio, alto = !LATI[verso][0];
    if (!ora) return s.vaiA(s.scorre + LATI[verso][1] * 42);
    if (ora.t.passo && ora.visibile && !alto) { this.fuoco = { foglio: ora.foglio, x: ora.t.x, y: ora.t.y, zoom: s.zoom }; return Effetti.tocco(() => ora.t.passo(LATI[verso][0])); }   // su una barra, di lato si cambia quanto vale
    // Scorsa via con l'altra levetta: si riparte dal bordo di ciò che si vede
    const da = ora.visibile ? ora : { foglio: 'corpo', x: ora.x, l: ora.l, a: 1, y: verso === 'su' ? y + height : y - 1 };
    const stessi = voci.filter(v => v !== ora && v.foglio === da.foglio && (ora.visibile || v.visibile)), altri = voci.filter(v => v.foglio !== da.foglio && v.visibile);
    const nuova = (da.foglio === 'cornice' && Tasti.vicino(da, [...stessi, ...altri], verso, true)) || Tasti.vicino(da, stessi, verso, true) || Tasti.vicino(da, altri, verso, true) || Tasti.vicino(da, stessi, verso) || Tasti.vicino(da, altri, verso);
    // Se in mezzo c'è altro da leggere, prima si scorre fin lì
    const passo = Math.floor(height * 0.6), salto = nuova && (verso === 'giu' ? nuova.y - (y + height) : y - (nuova.y + nuova.a)), resta = verso === 'giu' ? s.massimo - s.scorre : s.scorre;
    if (alto && resta > 0 && (!nuova || (da.foglio === 'corpo' && (nuova.foglio === 'cornice' || salto > passo)))) return s.vaiA(s.scorre + LATI[verso][1] * (nuova?.foglio === 'corpo' ? passo : 42));
    if (nuova) this.vaiSu(nuova);
  },
  pagina(azione) {
    const s = this.partita.schermate, { spiegazione: nota } = s;
    if (azione === 'spiega') {
      const ora = this.scelta(), dentro = v => ora && v.foglio === ora.foglio && v.x >= ora.x && v.x < ora.x + ora.l && v.y >= ora.y && v.y < ora.y + ora.a;
      const parole = this.voci(true).filter(v => v.intera).sort((a, b) => dentro(b) - dentro(a));   // prima quelle del riquadro scelto
      return this.parole(nota, [...new Set(parole.map(v => v.t.parola))], id => nota.apri(id, this.partita), () => nota.chiudi());
    }
    if (nota.aperta) { if (!LATI[azione]) nota.chiudi(); return; }
    if (LATI[azione]) return this.muovi(azione);
    if (azione === 'conferma') {
      const v = this.scelta();
      if (!v) return;
      if (!v.visibile) return this.vaiSu(v);  // non si compra ciò che non si vede
      this.fuoco = { foglio: v.foglio, x: v.t.x, y: v.t.y, zoom: s.zoom };
      if (v.t.ferma) return Effetti.fai('no');
      return Effetti.tocco(v.t.conferma || v.t.azione);
    }
    if (azione === 'menu' && s.luogo === 'titolo') return s.vai('menu');
    if (azione === 'annulla' || (azione === 'menu' && ['menu', 'pausa', 'controlli'].includes(s.luogo)) || (azione === 'buff' && s.luogo === 'buffPresi') || (azione === 'desiderio' && ['desiderio', 'lato', 'paga'].includes(s.luogo))) return s.indietro?.();
    if (azione === 'buff' && s.luogo === 'buff' && this.partita.stato.buff.length) return s.vai('buffPresi');
    const passo = { prima: -1, dopo: 1 }[azione], zona = { veloce: 'ArrowDown', auto: 'ArrowUp' }[azione];
    if (zona && s.luogo === 'albero') { this.fuoco = null; return s.zooma(azione === 'auto' ? ASPETTO.albero.zoom.passo : 1 / ASPETTO.albero.zoom.passo); }
    if (azione === 'legenda' && s.prendiMax) return Effetti.tocco(s.prendiMax);
    if (azione === 'ulti' && this.daRipetere()) return Effetti.tocco(this.daRipetere().t.azione);
    if (azione === 'ulti' && s.lasciaSubstat) return Effetti.tocco(s.lasciaSubstat);
    if (azione === 'ulti' && s.alBanco() && s.pezzo) return Effetti.tocco(() => s.indossaPezzo(s.pezzo));
    if (zona && s.passaParte) { this.fuoco = null; return s.passaParte(azione === 'auto' ? 1 : -1); }
    if (zona && s.luogo === 'tomba') return Effetti.tocco(() => s.cambiaVolte(azione === 'auto' ? 1 : -1));   // quante volte insieme
    if (zona) return s.tastoTorre({ key: zona });   // vale solo davanti alla torre
    if (passo && s.cambiaTab) { this.fuoco = null; s.cambiaTab(passo); }
  },

  // --- Scontro ---------------------------------------------------------------------
  // Mosse, il pulsante che nel turno in due fa agire l'altro e ulti, con il loro riquadro. Fuori dal proprio turno si possono solo prenotare le ulti
  comandi() {
    const { partita: p } = this, { pannello: q } = p, posto = z => ({ x: z.x, y: z.y, l: z.width, a: z.height });
    return [...(p.mioTurno ? q.mosse().map((id, i) => ({ gruppo: 'mossa', i, id, ...posto(q.zoneSkill[i]) })) : []),
      ...(p.mioTurno && R.cambioAttore(p.stato) ? [{ gruppo: 'cambio', i: 0, id: null, ...posto(q.zonaCambio) }] : []),
      ...q.listaUlti().map(({ id, zona }, i) => ({ gruppo: 'ulti', i, id, ...posto(zona) }))];
  },
  mirabili() { return this.partita.mirabili(); },
  bersaglio() { return this.partita.indicato(); },
  comando() {
    const voci = this.comandi(), { mioTurno, stato } = this.partita, turno = mioTurno && stato.attore + ' ' + stato.tempo;
    if (turno !== this.eraTurno) { if (!turno || this.fuoco?.gruppo !== 'ulti' || R.bloccoUlti(stato, voci.find(v => v.gruppo === 'ulti' && v.i === this.fuoco.i)?.id ?? this.partita.ulti)) this.fuoco = null; this.eraTurno = turno; }   // a ogni turno si riparte dall'attacco normale
    if (!this.fuoco && mioTurno) this.fuoco = { gruppo: 'mossa', i: 0 };
    return voci.find(v => v.gruppo === this.fuoco?.gruppo && v.i === this.fuoco.i) || null;
  },
  prossimaUlti(comandi = this.comandi()) {
    const ulti = comandi.filter(v => v.gruppo === 'ulti'), pronte = ulti.filter(v => !R.bloccoUlti(this.partita.stato, v.id)), giro = pronte.length ? pronte : ulti, i = this.fuoco?.gruppo === 'ulti' ? this.fuoco.i : -1;
    return giro.find(v => v.i > i) || giro[0];
  },
  // Come passarci sopra con il mouse: si legge che cosa fa e che cosa succederebbe
  guarda() {
    const { partita: p } = this, c = this.comando();
    if (p.mioTurno && !p.scelta) p.guardaSkill(c?.gruppo === 'mossa' ? c.id : null); else if (p.anteprima) p.guardaSkill(null);
  },
  scontro(azione) {
    const { partita: p } = this, { pannello: q } = p, { nota } = q, mira = this.mirabili();
    if (azione === 'spiega') {
      const ids = [...q.parole.map(w => w.id), ...q.inVista().flatMap(e => e.parole), ...(p.turni.length ? ['turni', 'intenzioni'] : [])];
      return this.parole(nota, [...new Set(ids)], id => q.spiega(id), () => q.chiudiNota());
    }
    if (nota.aperta) { if (!LATI[azione]) q.chiudiNota(); return; }
    if (azione === 'veloce') return Effetti.tocco(() => p.cambiaVeloce());
    if (azione === 'auto') return Effetti.tocco(() => p.cambiaAuto());
    if (azione === 'legenda') return Effetti.tocco(() => q.legenda.avanti());
    if (azione === 'menu') return p.apriPausa();
    if (azione === 'buff') return p.apriBuff();
    if (azione === 'desiderio') return q.inVista().find(e => e.azione === azione)?.tocca(q);
    if (azione === 'annulla') { p.annulla(); return this.guarda(); }
    if (['prima', 'dopo'].includes(azione)) return p.cambia();   // i due tasti delle tab, che qui non servono ad altro
    if (azione === 'ulti') {                  // salta su quella pronta dopo, o su quella dopo se non ce n'è
      if (mira.length) p.annulla();
      this.fuoco = { gruppo: 'ulti', i: this.prossimaUlti().i };
      return this.guarda();
    }
    if (mira.length) {
      const qui = mira.indexOf(this.bersaglio()), passo = { sinistra: -1, su: -1, destra: 1, giu: 1 }[azione], chi = mira[(qui + (passo || 0) + mira.length) % mira.length];
      if (azione === 'conferma') p.toccaUnita(chi); else { p.indica(chi); q.disegna(); }
      return;
    }
    const ora = this.comando();
    if (LATI[azione]) {
      const nuovo = ora && Tasti.vicino(ora, this.comandi().filter(v => v.gruppo !== ora.gruppo || v.i !== ora.i), azione);
      if (nuovo) this.fuoco = { gruppo: nuovo.gruppo, i: nuovo.i };
      return this.guarda();
    }
    if (azione === 'conferma' && ora) this.usa(ora);
  },
  usa(ora) {
    const { partita: p } = this;
    p.guardaSkill(null);
    if (ora.gruppo === 'cambio') return p.cambia();
    if (ora.gruppo === 'mossa') p.toccaPosto(ora.i, ora.id); else p.toccaPropria(ora.id);
  },

  // --- Che cosa si vede ---------------------------------------------------------------
  // Il riquadro da cerchiare, o null
  riquadro() {
    if (!this.attivo || !this.partita?.schermate) return null;
    const [dove] = this.dove().split(' '), { partita: p } = this;
    if (dove === 'pagina') {
      const v = !p.schermate.spiegazione.aperta && this.scelta(), { x, y, width, height } = p.schermate.taglio;
      if (!v || !v.visibile) return null;
      if (v.foglio === 'cornice') return v;
      const su = Math.max(v.y, y), giu = Math.min(v.y + v.a, y + height), da = Math.max(v.x, x), fino = Math.min(v.x + v.l, x + width);
      return { x: da, y: su, l: fino - da, a: giu - su };
    }
    if (dove !== 'scontro' || p.pannello.nota.aperta || !['azione', 'avanza'].includes(p.stato.fase)) return null;
    const mira = this.mirabili();
    if (mira.length) { const c = p.attore(this.bersaglio()), lato = c?.a.fianco + 12, alto = c?.a.piedi[1] + 4, { scrollX, scrollY } = p.stanza.cameras.main; return c ? { x: c.casa.x - lato - scrollX, y: c.casa.y - alto - scrollY, l: lato * 2, a: alto + 6 } : null; }
    return this.comando();
  },
};

/* Sta sopra a tutto: gli angoli attorno a ciò che è scelto, i tasti accanto ai pulsanti, un avviso quando serve */
class Cursore extends Phaser.Scene {
  constructor() { super('cursore'); }
  create() {
    this.input.enabled = false;
    this.mattoni = new Mattoni(this, 10);
    this.segno = this.add.graphics().setDepth(20);
    this.tasti = new Mattoni(this, 5);
  }
  update(ora) {
    const { partita } = Controller, r = Controller.riquadro(), largo = Math.floor(ora / 380) % 2;
    if (Controller.eraTurno !== this.turno) { this.turno = Controller.eraTurno; if (this.turno && r) Controller.guarda(); }   // comincia un turno: si legge subito la mossa scelta
    const chiave = r ? [r.x, r.y, r.l, r.a, largo].join() : '';
    if (chiave !== this.chiave) { this.chiave = chiave; this.segno.clear(); if (r) this.angoli(r, largo); }
    this.scritte(partita);
    this.suggerisce();
  }
  angoli({ x, y, l, a }, largo) {
    const { width: L, height: A } = this.scale, C = ASPETTO.colori, g = this.segno, fuori = 2 + largo, lungo = Math.min(12, Math.floor(Math.min(l, a) / 2));
    const x0 = Math.max(1, Math.round(x) - fuori), y0 = Math.max(1, Math.round(y) - fuori), x1 = Math.min(L - 1, Math.round(x + l) + fuori), y1 = Math.min(A - 1, Math.round(y + a) + fuori);
    for (const [m, colore] of [[1, 0x14111c], [0, C.testo]]) {
      g.fillStyle(colore);
      for (const X of [x0, x1 - lungo]) for (const Y of [y0, y1 - 3]) g.fillRect(X - m, Y - m, lungo + m * 2, 3 + m * 2);
      for (const X of [x0, x1 - 3]) for (const Y of [y0, y1 - lungo]) g.fillRect(X - m, Y - m, 3 + m * 2, lungo + m * 2);
    }
  }
  scritte(p) {
    const a = Controller.avviso;
    if (a && performance.now() > a.finoA) Controller.avviso = null;
    const testo = Controller.avviso && p ? p.t('grafica.controller.' + a.chiave, a.valori) : '';
    const F = p?.stanza.formato, C = ASPETTO.colori, m = this.mattoni, chiave = testo && [testo, F.largo, F.alto, Controller.dove()].join();
    if (chiave === this.scritto) return;
    this.scritto = chiave;
    m.pulisci();
    if (!testo) return;
    const righe = m.aCapo(testo, Math.min(F.largo - 40, 420)), l = Math.max(...righe.map(r => m.larga(r))) + 24, alto = righe.length * 14 + 14, x = Math.floor((F.largo - l) / 2), y = Controller.dove().startsWith('pagina') ? F.alto - alto - 8 : F.turni[1] + ALTO_TURNO + 8;   // fuori dalle pagine sotto ci sono mosse e dialoghi
    m.scheda(x, y, l, alto, C.scheda, C.bordoVivo, m.fondo, 2);
    righe.forEach((r, i) => m.testo(x + 12, y + 8 + i * 14, r));
  }
  suggerisce() {
    const { partita: p } = Controller, voci = p?.schermate ? Suggerimenti.elenco(this.tasti) : [], chiave = JSON.stringify(voci), C = ASPETTO.colori;
    if (chiave === this.suggeriti) return;
    this.suggeriti = chiave;
    this.tasti.pulisci();
    const g = this.tasti.fondo;
    for (const { x, y, l, segno, nome, detto } of voci) {
      if (detto) { const largo = this.tasti.larga(detto) + 10; this.tasti.scheda(x - 4, y - 3, l + largo + 4, ALTO_TASTO + 6, C.fondo, C.bordo); this.tasti.testo(x + l + 5, y + 2, detto, C.testo); }
      g.fillStyle(0x14111c); g.fillRect(x - 1, y, l + 2, ALTO_TASTO); g.fillRect(x, y - 1, l, ALTO_TASTO + 2);
      g.fillStyle(C.tenue); g.fillRect(x, y, l, ALTO_TASTO);
      g.fillStyle(C.testo); g.fillRect(x, y, l, ALTO_TASTO - 2);
      if (!segno) { this.tasti.testo(x + Math.floor((l - this.tasti.larga(nome)) / 2) + 1, y + 1, nome, 0x14111c); continue; }
      g.fillStyle(0x14111c);
      segno.forEach((riga, i) => [...riga].forEach((c, k) => { if (c === '#') g.fillRect(x + 2 + k, y + 1 + i, 1, 1); }));
    }
  }
}
