/* EPILOGO: la scena con cui finisce una run, prima del riepilogo. Due casi:
   vittoria, quando si finisce una zona: la stanza reagisce a modo suo (trionfi.js), poi la foto di gruppo di chi c'è arrivato, con il nome della vittoria;
   sconfitta, quando cade tutta la squadra, ovunque: le luci si spengono una alla volta, i nemici restano sagome e il buio si chiude attorno all'ultimo caduto.
   Non cambia niente nelle regole: quando comincia, guadagni e premi sono già salvati. Un tocco o un tasto la salta. Misure e tempi sono in ASPETTO.epilogo, i testi in grafica.epilogo. */
class Epilogo extends Foglio {
  constructor(stanza) {
    super(stanza, PIANI.pannello + 27);
    this.stanza = stanza;
    this.attivo = null;                       // 'vittoria' o 'sconfitta' mentre corre
    for (const o of [this.fondo, this.pezzi]) o.setScrollFactor(0);
    // La regia disegna anche qui: davanti a tutto, in punti dello schermo e non della stanza. Le figure della foto stanno sopra a schermo e sotto alle scritte
    stanza.regia.penne.schermo = stanza.add.graphics().setScrollFactor(0).setDepth(PIANI.pannello + 25);
    this.velo = stanza.add.zone(0, 0, 10, 10).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 32).setInteractive();   // copre i comandi dello scontro
    this.velo.on('pointerdown', () => this.salta());
    this.velo.input.enabled = false;
    stanza.input.keyboard?.on('keydown', e => { if (this.attivo && !e.repeat && ['Enter', ' ', 'Escape', 'z', 'Z', 'e', 'E'].includes(e.key) && this.salta()) this.partita.schermate.tasto = e; });
  }

  // Quale scena tocca a questa run, se una c'è. Chi esce con il bottino, o batte un'ombra, non ha finito una zona
  quale({ fase, scuola, eroi }) { return scuola ? null : fase === 'vittoria' ? 'vittoria' : fase === 'sconfitta' && !eroi.some(e => e.pv > 0) ? 'sconfitta' : null; }

  // Torna quando la scena è finita, o quando la si salta
  async racconta(partita) {
    const quale = this.quale(partita.stato), { stanza: S } = this;
    if (!quale) return;
    this.togli();
    Object.assign(this, { partita, attivo: quale, nata: S.time.now });
    const molla = new Promise(r => { this.molla = r; }), mia = this.molla;
    partita.pannello.nascondi(true);
    this.velo.setSize(S.formato.largo, S.formato.alto).input.enabled = true;
    this.pulsante();
    await Promise.race([molla, this[quale](partita)]);
    if (this.molla === mia) this.togli();
  }
  // Appena comincia non vale: chi stava ancora premendo per lo scontro non deve perdersela
  salta() {
    if (!this.attivo || this.stanza.time.now - this.nata < ASPETTO.epilogo.quieta) return false;
    this.molla();
    return true;
  }
  togli() {
    if (!this.attivo) return;
    this.attivo = null;
    this.velo.input.enabled = false;
    this.ripulisci(0, 0, 0);
    this.stanza.regia.togli();
    this.stanza.sguardo = { x: 0, y: 0 };
    if (this.luce) this.stanza.luci.spegni(this.luce);
    this.luce = null;
    this.partita.pannello.nascondi(false);
    this.molla();
  }
  pulsante() {
    const F = this.stanza.formato, testo = this.partita.t('grafica.salta'), l = this.larga(testo) + 28;
    this.ripulisci(0, 0, F.largo);
    this.bottone(F.largo - l - 4, F.alto - 36, l, 32, testo, () => this.salta(), { tasto: 'menu' });
  }

  // --- Mattoni comuni ---
  // Un numero che cambia da solo mentre una penna lo legge
  verso(stato, dove, ms, ease = 'Cubic.easeOut') { if (this.stanza.regia.fermi) { Object.assign(stato, dove); return Promise.resolve(); } return this.stanza.regia.muovi(stato, dove, ms, ease); }
  // Le due bande nere, sopra e sotto: da qui in poi non si gioca, si guarda. I comandi non ci sono più, quindi la stanza scende in mezzo allo schermo
  bande() {
    const { stanza: S } = this, F = S.formato, { banda } = ASPETTO.epilogo, stato = this.banda = { k: 0 }, giu = Math.round((F.alto - F.scena - F.cima) / 2), sotto = Math.max(0, Math.min(banda, F.scena + F.inquadra[1] - Math.max(...[...S.attori.values()].map(a => a.casa.y)) - 4));
    S.regia.aggiungi('schermo', Infinity, g => {
      const h = Math.round(banda * stato.k), y = -Math.round(S.sguardo.y);
      g.fillStyle(ASPETTO.epilogo.nero);
      g.fillRect(0, 0, F.largo, F.cima + y + h);
      const b = Math.round(sotto * stato.k); g.fillRect(0, F.scena + y - b, F.largo, F.alto - F.scena - y + b);
    });
    return Promise.all([this.verso(stato, { k: 1 }, 420), this.verso(S.sguardo, { x: 0, y: -giu }, 420)]);
  }
  // Una scritta a tutto schermo: grande quanto ci sta, su più righe se serve. Arriva e si schiaccia al suo posto. y: il centro. Restituisce quanto è alta
  scolpisci(testo, y, colore, { listello = null, massima = 4 } = {}) {
    const { stanza: S } = this, F = S.formato, spazio = F.largo - 36, scala = [4, 3, 2].find(s => s <= massima && this.larga(testo) * s <= spazio) || 2, righe = this.aCapo(testo, spazio / scala), passo = 13 * scala, alta = righe.length * passo;
    const c = S.add.container(0, 0).setScrollFactor(0).setDepth(PIANI.pannello + 26.5);
    S.regia.copie.add(c);
    if (listello !== null) {
      const g = S.add.graphics(), l = Math.max(...righe.map(r => this.larga(r))) * scala / 2 + 26, su = Math.round(y - alta / 2 - 8), giu = Math.round(y + alta / 2 + 6), x = Math.round(F.largo / 2);
      Forme.poli(g, [[x - l + 8, su], [x + l + 8, su], [x + l - 8, giu], [x - l - 8, giu]], ASPETTO.epilogo.nero);
      for (const [Y, s] of [[su, 8], [giu - 2, -8]]) Forme.poli(g, [[x - l + s, Y], [x + l + s, Y], [x + l + s, Y + 2], [x - l + s, Y + 2]], listello);
      c.add(g);
    }
    righe.forEach((r, i) => {
      const Y = Math.round(y - alta / 2 + passo * (i + 0.5)), X = Math.round(F.largo / 2);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) c.add(this.scritta(X + dx * 2, Y + dy * 2, r, ASPETTO.epilogo.nero, scala).setOrigin(0.5));
      const o = this.scritta(X, Y, r, colore, scala).setOrigin(0.5);
      c.add(o);
      if (!S.regia.fermi) { o.setScale(1.8); S.regia.muovi(o, { scale: 1 }, 130, 'Quad.easeIn'); }
    });
    return alta;
  }
  // La riga piccola sotto al titolo
  sottotitolo(testo, y, colore) { if (testo) this.aCapo(testo, this.stanza.formato.largo - 40).forEach((r, i) => { const l = this.larga(r), x = Math.round((this.stanza.formato.largo - l) / 2); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.testo(x + dx, y + i * 15 + dy, r, ASPETTO.epilogo.nero); this.testo(x, y + i * 15, r, colore); }); }

  // --- Vittoria ---
  async vittoria(p) {
    const { stanza: S } = this, G = S.regia, { regione } = p.stato, { tinte, scena } = TRIONFI[regione] || TRIONFI.comune, { posti } = S.formato;
    const corpo = [...S.attori.values()].find(a => !a.eroe && a.posto.gruppo === 'capo'), [x, y] = posti.capo, capo = { x: corpo?.x ?? x, y: corpo?.y ?? y, petto: corpo?.petto ?? { x, y: y - 40 }, attore: corpo };
    Effetti.fai('sblocca');
    await this.bande();
    // Chi era caduto si rialza: ci si arriva tutti
    const eroi = p.stato.eroi.map(e => S.attori.get(e.id)).filter(a => a && a.sprite.active);
    for (const a of eroi) if (!a.vivo) { a.rialza(); a.sprite.setPosition(a.casa.x, a.casa.y); G.colonna(a.x, a.y + 2, 30, C.oro, { dura: 420 }); }
    await scena({ G, S, eroi, capo, v: G.vista });
    await this.foto(p, tinte);
  }
  // Chi c'era, dall'inizio alla fine: con due squadre ci sono tutte e due
  presenti({ eroi, schiera }) { return [...new Set([...eroi, ...(schiera ? schiera.altra.eroi : [])].map(e => e.id))]; }
  // La foto di gruppo: un colpo di colore entra di traverso, la squadra arriva di corsa e il titolo cade sopra a tutti
  async foto(p, [fondo, raggi, terra, riga]) {
    const { stanza: S } = this, G = S.regia, F = S.formato, E = ASPETTO.epilogo, { largo: L, alto: H } = F, chi = this.presenti(p.stato), stato = { entra: 0, su: 0 };
    // Quante file, e quanto grandi: tutti interi dentro allo schermo. La prima fila è quella davanti
    const file = Math.ceil(chi.length / (L > H ? 6 : 3)), per = Math.ceil(chi.length / file), m = Math.max(2, Math.min(E.scala, Math.floor(L / (per * 32 + 14)), Math.floor(H * 0.5 / (44 + (file - 1) * 26)))), base = Math.round(H * 0.84);
    Effetti.fai('ulti', { storto: 0 });
    G.aggiungi('schermo', Infinity, (g, _, ms) => {
      const x = tra(-140, L + 140, stato.entra), v = [[0, 0], [x + 70, 0], [x - 70, H], [0, H]], pieno = stato.entra >= 1, orizzonte = base - 14 * m;
      if (!pieno) { Forme.poli(g, v.map(([a, b], i) => [i === 1 || i === 2 ? a + 16 : a, b]), riga); return Forme.poli(g, v, fondo); }
      g.fillStyle(fondo); g.fillRect(0, 0, L, H);
      Forme.raggi(g, L / 2, orizzonte, 18, G.fermi ? 0 : ms / 5200, L + H, raggi);
      g.fillStyle(terra); g.fillRect(0, orizzonte, L, H - orizzonte);
      g.fillStyle(riga); g.fillRect(0, orizzonte, L, 2);
    });
    await this.verso(stato, { entra: 1 }, 300, 'Cubic.easeIn');
    const c = S.add.container(0, 0).setScrollFactor(0).setDepth(PIANI.pannello + 26);
    G.copie.add(c);
    const figure = chi.map((id, i) => {
      const fila = Math.floor(i / per), n = Math.min(per, chi.length - fila * per), a = aspettoDi(id), passo = Math.min(Math.floor((L - 60 * m) / Math.max(1, n - 1 + (file > 1 ? 0.25 : 0))), 46 * m), x = Math.round(L / 2 + (i % per - (n - 1) / 2) * passo + (file > 1 ? (fila % 2 ? passo : -passo) / 8 : 0)), y = base - fila * 24 * m, gira = a.guarda === 'destra' ? false : true;
      const o = S.add.sprite(x, y, a.foglio).setFlipX(gira).setOrigin((gira ? a.largo - a.piedi[0] : a.piedi[0]) / a.largo, a.piedi[1] / a.alto).setScale(m).play(chiaveAnim(id, 'fermo')), ombra = S.add.ellipse(x, y, a.fianco * 1.8 * m, a.fianco * 0.4 * m, E.nero);
      return { o, ombra, x, y, fila, id };
    }).sort((a, b) => b.fila - a.fila);
    for (const { o, ombra } of figure) c.add([ombra, o]);
    if (!G.fermi) await Promise.all(figure.map(({ o, ombra, x }, i) => { for (const q of [o, ombra]) q.x = x - L; return Promise.all([o, ombra].map(q => G.pausa(i * 45).then(() => G.muovi(q, { x }, 330, 'Cubic.easeOut')))); }));
    // Il titolo cade, e tutti alzano l'arma
    const titolo = p.t(`regioni.${p.stato.regione}.vittoria`), y = Math.round(H * (L > H ? 0.17 : 0.2)), alta = this.scolpisci(titolo, y, ASPETTO.colori.oro, { listello: riga });
    this.sottotitolo(this.caduto(p), Math.round(y + alta / 2 + 16), ASPETTO.colori.testo);
    Effetti.fai('schianto'); S.scossa(5);
    await G.pausa(150);
    Effetti.fai('livello');
    figure.forEach(({ o, id }) => o.play(chiaveAnim(id, 'attacco')).once('animationcomplete', () => o.active && o.play(chiaveAnim(id, 'fermo'))));
    this.festa(riga);
    await G.pausa(E.resta.vittoria);
    await this.sipario();
  }
  // Coriandoli a tinte piene: due manciate dai lati, poi piovono finché si guarda
  festa(riga) {
    const { stanza: S } = this, G = S.regia, { largo: L, alto: H } = S.formato, colori = [riga, 0xffd45a, 0xffffff, 0xd8432c];
    for (const [x, verso] of [[0, -58], [L, -122]]) for (const dopo of [0, 260]) G.sprizza(x, Math.round(H * 0.72), { quanti: 40, colori, forza: Math.min(620, L), peso: 420, verso, apertura: 44, dura: 1700, misura: 5, dopo, strato: 'schermo' });
    if (G.fermi) return;
    const pioggia = Array.from({ length: Math.round(L / 9) }, (_, i) => ({ x: Math.random() * L, y: caso(-H * 1.3, 0), v: caso(70, 150), f: caso(0, 7), m: 2 + i % 3, c: colori[i % colori.length] }));
    G.aggiungi('schermo', Infinity, (g, _, ms) => { for (const q of pioggia) { const y = q.y + q.v * ms / 1000, piatto = Math.sin(ms / 110 + q.f) > 0; if (y > -8 && y < H * 0.86) { g.fillStyle(q.c); g.fillRect(Math.round(q.x + Math.sin(ms / 420 + q.f) * 9), Math.round(y), piatto ? q.m + 1 : q.m, piatto ? q.m : q.m + 2); } } });
  }
  caduto(p) {
    const suo = 'grafica.epilogo.zone.' + p.stato.regione, { zone } = TESTI[p.lingua].grafica.epilogo;
    return zone[p.stato.regione] ? p.t(suo) : p.t('grafica.epilogo.caduto', { capo: p.t(`regioni.${p.stato.regione}.capo`) });
  }

  // --- Sconfitta ---
  async sconfitta(p) {
    const { stanza: S } = this, G = S.regia, F = S.formato, E = ASPETTO.epilogo, [ix, iy] = F.inquadra;
    const nemici = [...S.attori.values()].filter(a => !a.eroe && a.vivo), ultimo = S.attori.get(p.ultimoCaduto) || [...S.attori.values()].find(a => a.eroe && a.sprite.visible);
    Effetti.fai('affonda');
    await this.bande();
    // Le luci si spengono una alla volta, da quella più lontana da chi è a terra
    const luci = [...(S.fisse || []), S.torcia].filter(l => S.luci.accese.has(l)).sort((a, b) => Math.abs(b.dove.x - (ultimo?.x ?? 0)) - Math.abs(a.dove.x - (ultimo?.x ?? 0))), passi = Math.max(3, Math.min(4, luci.length));
    for (let i = 0; i < passi; i++) {
      luci.forEach((l, k) => { if (Math.floor(k * passi / luci.length) === i) S.luci.spegni(l); });
      if (i === passi - 1) for (const o of [S.fiamma, ...S.braci.map(b => b.o)]) o.setVisible(false);
      S.luci.buio = E.buio[Math.min(E.buio.length - 1, i)];
      Effetti.fai('posa', { alto: 1 - i * 0.12 }); S.scossa(2);
      await G.pausa(E.spegne);
    }
    // Chi ha vinto non si vede più in faccia: una sagoma con una luce rossa alle spalle, che fa un passo avanti
    for (const a of nemici) {
      a.sprite.setTint(E.nero).setTintMode(Phaser.TintModes.FILL);
      a.proteggi(false); a.inPosa(false);
      Object.assign(a.luce, { tinta: 'rossa', raggi: ASPETTO.luci.nemico.map(r => Math.round(r * 1.5 * a.a.fianco / 17)), soloAlBuio: false });
      if (!G.fermi) a.vai(Math.round(a.x - 16), a.y, 700);
    }
    if (nemici.length) Effetti.fai('rabbia');
    await G.pausa(620);
    // Il buio si chiude attorno all'ultimo rimasto
    const petto = ultimo ? ultimo.petto : { x: ix + F.largo / 2, y: iy + F.scena - 60 }, via = Math.hypot(F.largo, F.alto), stato = { r: via };
    const luce = this.luce = S.luci.accendi({ x: petto.x, y: petto.y + 8 }, ASPETTO.luci.colpoForte, 'spettrale');
    const mezzo = Math.min(petto.y + 8, iy + F.scena - E.cerchio);   // il cerchio resta tutto dentro alla stanza
    const lontano = Math.max(0, (ASPETTO.formati.orizzontale.massimo[0] - F.largo) / 2), sposta = petto.x - ix - F.largo / 2;   // la stanza è disegnata fin dove arriva lo schermo più largo: più in là non si guarda
    G.aggiungi('schermo', Infinity, g => {
      const { r } = stato, cx = Math.round(petto.x - ix - S.sguardo.x), cy = Math.round(mezzo - iy - S.sguardo.y);
      if (r >= via) return;
      if (r < 2) { g.fillStyle(E.nero); return g.fillRect(0, 0, F.largo, F.alto); }
      Forme.anello(g, cx, cy, r + via, via + 1, E.nero);
      Forme.anello(g, cx, cy, r + 2, 3, E.orlo);
    });
    Effetti.fai('cade');
    await Promise.all([this.verso(stato, { r: E.cerchio }, 700, 'Cubic.easeOut'), this.verso(this.banda, { k: 0 }, 500), this.verso(S.sguardo, { x: Math.max(-lontano, Math.min(lontano, sposta)) }, 700, 'Cubic.easeInOut')]);
    const cy = mezzo - iy - S.sguardo.y;
    if (ultimo) G.pulviscolo(ultimo.x, ultimo.y, { colori: tinteDi(ultimo, {}), quanti: 18, largo: 26, alto: 70, dura: 2200 });
    // Il titolo sta dove c'è più buio: sopra al cerchio
    const y = Math.max(40, Math.round((cy - E.cerchio) * 0.55)), alta = this.scolpisci(this.titoloSconfitta(p), y, ASPETTO.colori.male);
    this.sottotitolo(this.inPiedi(p), Math.round(y + alta / 2 + 8), ASPETTO.colori.testo);
    Effetti.fai('schianto'); S.scossa(4);
    await G.pausa(E.resta.sconfitta);
    await this.verso(stato, { r: 0 }, 420, 'Cubic.easeIn');
    Effetti.fai('posa');
    S.luci.spegni(luce);
    await G.pausa(260);
  }
  // Lo stesso titolo della pagina che viene dopo
  titoloSconfitta(p) {
    const { stato } = p, { schermate: s } = p;
    return stato.saggio ? s.sede('persa') : stato.sfida ? p.t('grafica.quest.persaTitolo') : stato.stampede ? s.st('sconfitta') : (stato.ingaggio ? s.fineIngaggio(p) : stato.tomba ? s.fineOmbra(p) : stato.vena ? s.fineVena(p) : stato.ondata ? s.fineOndate(p) : s.fineTorre(p)).titolo;
  }
  // Chi resta in piedi: il più grosso di quelli rimasti
  inPiedi(p) {
    const vivi = p.stato.nemici.filter(n => n.pv > 0).sort((a, b) => !!D.nemici[b.tipo]?.capo - !!D.nemici[a.tipo]?.capo || b.pvMax - a.pvMax);
    return vivi[0] && p.vista.has(vivi[0].id) ? p.t('grafica.epilogo.' + (vivi.length > 1 ? 'inPiediTanti' : 'inPiedi'), { chi: p.nome(vivi[0].id), numero: vivi.length }) : '';
  }

  // Due ante nere che si chiudono: dietro si apre la pagina
  async sipario() {
    const { stanza: S } = this, { largo: L, alto: H } = S.formato, stato = { k: 0 };
    const g = S.add.graphics().setScrollFactor(0).setDepth(PIANI.pannello + 29), chiudi = () => { const l = Math.ceil(L / 2 * stato.k); g.clear(); g.fillStyle(ASPETTO.epilogo.nero); g.fillRect(0, 0, l, H); g.fillRect(L - l, 0, l, H); };
    S.regia.copie.add(g);
    Effetti.fai('porta');
    if (!S.regia.fermi) await S.regia.muovi(stato, { k: 1, onUpdate: chiudi }, 300, 'Quad.easeIn');
    stato.k = 1;
    chiudi();
    await S.regia.pausa(60);
  }
}
