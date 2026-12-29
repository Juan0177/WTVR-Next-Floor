/* REGIA: i mattoni con cui si montano le scene delle mosse. Tagli, scie, scintille, raggi, crepe e fondali, disegnati a tinte piene un fotogramma alla volta.
   Non sa quali mosse esistono: le scene sono in coreografie.js (le ulti) e mosse.js (tutte le altre). I colori e le durate comuni sono in ASPETTO.regia.
   Un "pezzo" è una funzione che disegna: riceve la penna, a che punto è (da 0 a 1) e i millisecondi passati. Quando finisce sparisce da solo. */
const giro = Math.PI * 2;
const caso = (a, b) => a + Math.random() * (b - a);
const tra = (a, b, k) => a + (b - a) * k;
const frena = k => 1 - (1 - k) ** 3;            // parte di scatto e rallenta
const spinge = k => k * k;                      // parte piano e accelera

// Le forme, a bordi netti. g è una penna di Phaser, i colori vanno dal bordo al centro
const Forme = {
  poli(g, punti, colore) { g.fillStyle(colore); g.fillPoints(punti.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })), true); },
  disco(g, x, y, r, colore, schiaccia = 1) { if (r >= 1) { g.fillStyle(colore); g.fillEllipse(Math.round(x), Math.round(y), Math.round(r) * 2, Math.round(r * schiaccia) * 2, r > 60 ? 64 : 28); } },
  // Un nastro tra due bordi, a spicchi: anelli e archi
  nastro(g, colore, n, fuori, dentro) {
    g.fillStyle(colore);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [fuori(i / n), fuori((i + 1) / n), dentro((i + 1) / n), dentro(i / n)];
      g.fillTriangle(...a, ...b, ...c); g.fillTriangle(...a, ...c, ...d);
    }
  },
  anello(g, x, y, r, spesso, colore, schiaccia = 1) {
    if (r < 1 || spesso < 1) return;
    const p = m => k => [Math.round(x + Math.cos(k * giro) * m), Math.round(y + Math.sin(k * giro) * m * schiaccia)];
    Forme.nastro(g, colore, r > 60 ? 48 : 28, p(r), p(Math.max(0, r - spesso)));
  },
  // Una lama: sottile alle punte e larga in mezzo
  lama(g, x0, y0, x1, y1, largo, colori) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, mx = tra(x0, x1, 0.55), my = tra(y0, y1, 0.55);
    colori.forEach((c, i) => {
      const w = largo * (1 - i / colori.length) / 2;
      if (w >= 0.5) Forme.poli(g, [[x0, y0], [mx + nx * w, my + ny * w], [x1, y1], [mx - nx * w, my - ny * w]], c);
    });
  },
  // Una falce: l'arco di un'arma, da un angolo all'altro, più spesso in mezzo
  falce(g, x, y, rx, ry, da, a, spesso, colori) {
    if (Math.abs(a - da) < 0.05) return;
    colori.forEach((c, i) => {
      const s = spesso * (1 - i / colori.length), p = dentro => k => {
        const t = tra(da, a, k), m = dentro ? s * Math.sin(k * Math.PI) : 0;
        return [Math.round(x + Math.cos(t) * (rx - m)), Math.round(y + Math.sin(t) * (ry - m * Math.max(ry / rx, 0.7)))];
      };
      Forme.nastro(g, c, 18, p(false), p(true));
    });
  },
  raggi(g, x, y, quanti, ruota, r, colore, pieno = 0.5) {
    for (let i = 0; i < quanti; i++) {
      const a = ruota + i * giro / quanti, b = a + giro / quanti * pieno;
      Forme.poli(g, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r]], colore);
    }
  },
  stella(g, x, y, r, colori, ruota = 0, punte = 4) {
    colori.forEach((c, i) => {
      const R = r * (1 - i * 0.36), q = [];
      for (let k = 0; k < punte * 2; k++) { const a = ruota + k * Math.PI / punte, m = k % 2 ? R * 0.22 : R; q.push([x + Math.cos(a) * m, y + Math.sin(a) * m]); }
      for (let k = 0; k < punte; k++) Forme.poli(g, [[x, y], q[(k * 2 + punte * 2 - 1) % (punte * 2)], q[k * 2], q[k * 2 + 1]], c);
    });
  },
  // Una lingua di fuoco: ondeggia con il tempo, "seme" la rende diversa da quella accanto
  fiamma(g, x, base, alta, larga, ms, seme, colori) {
    colori.forEach((c, i) => {
      const h = alta * (1 - i * 0.27), l = larga * (1 - i * 0.3) / 2, s = Math.round(Math.sin(ms / 70 + seme * 2.3) * larga * 0.16);
      if (h < 2 || l < 1) return;
      Forme.poli(g, [[x - l, base], [x - l * 0.95, base - h * 0.35], [x + s, base - h], [x + l * 0.95, base - h * 0.4], [x + l, base]], c);
      if (alta > 20 && !i) Forme.poli(g, [[x + l * 0.2, base - h * 0.3], [x + l * 0.9 - s, base - h * 0.78], [x + l, base - h * 0.2]], c);
    });
  },
};

class Regia {
  constructor(stanza) {
    this.stanza = stanza;
    const penna = profondita => stanza.add.graphics().setDepth(profondita);
    // dietro: il fondale, al posto della stanza. terra: sul pavimento, sotto ai piedi. davanti: sopra a tutti e alle luci
    this.penne = { dietro: penna(3.5), terra: penna(PIANI.ombre + 0.5), davanti: penna(PIANI.sopraLuci + 5) };
    this.pezzi = new Set();
    this.copie = new Set();                     // le sagome lasciate da chi scatta
    this.voltati = new Set();
    this.muto = false;                          // nomi, barre e intenzioni spariscono mentre la scena corre
    this.cinema = false;                        // al posto della stanza c'è il fondale di una ulti
    this.fermoPer = 0;
    this.numero = 0;                            // cambia quando si esce: le scene lasciate a metà non vanno avanti
  }
  get fermi() { return this.stanza.fermi.matches; }   // chi ha chiesto meno movimento non vede lampi, scie e fondali che corrono
  // La parte di stanza che si vede, con un margine per quando trema
  get vista() {
    const { inquadra: [x, y], largo, cima, scena } = this.stanza.formato, m = 14;
    return { x: x - m, y: y + cima - m, l: largo + m * 2, a: scena - cima + m * 2, cx: x + largo / 2, cy: y + (cima + scena) / 2, destra: x + largo + m, sotto: y + scena + m };
  }

  // --- Tempo -----------------------------------------------------------
  // Un'attesa che, se nel frattempo lo scontro è finito, non torna più
  vale(attesa) { const { numero } = this; return new Promise(r => { attesa.then(v => { if (numero === this.numero) r(v); }); }); }
  pausa(ms) { return this.vale(this.stanza.pausa(ms)); }
  muovi(...cosa) { return this.vale(this.stanza.muovi(...cosa)); }
  vai(a, x, y, ms) { return this.vale(a.vai(x, y, ms)); }
  attacca(a) { return this.vale(a.attacca()); }

  aggiungi(strato, dura, disegna, dopo = 0) {
    const p = { strato, dura, disegna, passati: -dopo };   // allaFine, se c'è, si chiama nello stesso fotogramma in cui sparisce
    p.finito = new Promise(fine => { p.fine = fine; });
    this.pezzi.add(p);
    return p;
  }
  metti(...cosa) { return this.aggiungi(...cosa).finito; }
  scorri(passo) {
    const ms = Math.min(50, passo) * this.stanza.rapidita;
    if (this.restaPer > 0 && (this.restaPer -= ms) <= 0) this.chiudi();
    if (this.fermoPer > 0 && (this.fermoPer -= ms) <= 0) this.riparti();
    if (!this.pezzi.size && this.pulita) return;
    for (const g of Object.values(this.penne)) g.clear();
    this.pulita = !this.pezzi.size;
    for (const p of [...this.pezzi]) {
      if (!(this.fermoPer > 0)) p.passati += ms;
      if (p.passati < 0) continue;
      if (p.passati >= p.dura) { this.pezzi.delete(p); p.allaFine?.(); p.fine(); continue; }
      p.disegna(this.penne[p.strato], p.passati / p.dura, p.passati);
    }
  }
  // Il colpo si ferma a mezz'aria per un attimo: è quello che gli dà peso
  fermo(ms) {
    if (!(this.fermoPer > 0)) { this.stanza.anims.pauseAll(); this.stanza.tweens.pauseAll(); }
    this.fermoPer = Math.max(this.fermoPer, ms);
    return this.pausa(ms + 16);
  }
  riparti() { this.fermoPer = 0; this.stanza.anims.resumeAll(); this.stanza.tweens.resumeAll(); }
  // Si esce dallo scontro, o ne comincia un altro: non resta niente di quello prima
  togli() {
    this.numero++;
    if (this.fermoPer > 0) this.riparti();
    for (const c of this.copie) c.destroy();
    this.copie.clear();
    this.pezzi.clear();
    this.sfondo = null;
    this.restaPer = 0;
    this.muto = false;
    for (const a of this.voltati) a.volta(false);
    this.voltati.clear();
    this.quinte(false);
  }

  // --- Il fondale di una ulti ------------------------------------------
  // Via le luci e tutto ciò che sta davanti alla stanza: i colori del fondale si vedono come sono
  quinte(si) {
    const { stanza: s } = this;
    if (this.cinema === si) return;
    this.cinema = si;
    for (const o of [s.vicino, s.altroLato, s.fiamma, ...s.braci.map(b => b.o), ...s.grani.map(g => g.o), s.luci.velo]) o.setAlpha(si ? 0 : 1);
    s.pannello.legenda.disegna();
  }
  apri(disegna) {
    if (this.sfondo) this.pezzi.delete(this.sfondo);
    this.quinte(true);
    this.sfondo = this.aggiungi('dietro', Infinity, (g, _, ms) => disegna(g, this.fermi ? 0 : ms, this.vista));
  }
  // Quanto resta ancora il fondale dopo il colpo: ogni danno che arriva lo tiene su un altro po'
  resta(ms) { if (this.sfondo) this.restaPer = Math.max(this.restaPer || 0, ms); }
  // Il fondale si ritira a strisce e torna la stanza
  chiudi() {
    const p = this.sfondo, dura = ASPETTO.regia.chiude, inizio = p?.passati;
    this.sfondo = null;
    this.restaPer = 0;
    this.quinte(false);
    if (!p) return;
    p.dura = inizio + dura;
    p.disegna = (g, _, ms) => {
      const v = this.vista, k = (ms - inizio) / dura, n = 9, h = Math.ceil(v.a / n);
      g.fillStyle(ASPETTO.regia.sipario);
      for (let i = 0; i < n; i++) {
        const l = Math.round(v.l * Math.max(0, Math.min(1, 1.4 - k * 1.4 - i * 0.045)));
        if (l) g.fillRect(i % 2 ? v.x : v.x + v.l - l, v.y + i * h, l, h);
      }
    };
  }
  // Chi scatta oltre un nemico non deve finire fuori dallo schermo
  dentro(x) { const v = this.vista; return Math.max(v.x + 40, Math.min(v.destra - 40, x)); }
  // Il pavimento del fondale: chi combatte deve poggiare da qualche parte
  get orizzonte() { return Math.min(...[...this.stanza.attori.values()].map(a => a.casa.y)) - 20; }

  // --- Chi si muove ----------------------------------------------------
  sagoma(a, colori, dura = 220) {
    if (this.fermi || !a.sprite.active) return;
    const s = a.sprite, o = this.stanza.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setFlipX(s.flipX).setOrigin(s.originX, s.originY).setDepth(s.depth - 0.2).setTint(colori[0]).setTintMode(Phaser.TintModes.FILL);
    this.copie.add(o);
    this.aggiungi('davanti', dura, (_, k) => o.setTint(colori[Math.min(colori.length - 1, Math.floor(k * colori.length))])).allaFine = () => { this.copie.delete(o); o.destroy(); };
  }
  // Uno scatto che si lascia dietro delle sagome
  async corri(a, x, y, ms, colori, ogni = 26) {
    const posa = () => this.sagoma(a, colori);
    posa();
    let ultima = 0;
    this.metti('davanti', ms, (_, k, t) => { if (t - ultima >= ogni) { ultima = t; posa(); } });
    await this.vai(a, x, y, ms);
  }
  // Un salto: l'ombra resta a terra. Con da e fino se ne fa solo un pezzo: 0.5 è il punto più alto
  async salta(a, x, y, alto, ms, da = 0, fino = 1) {
    const x0 = a.x, y0 = a.y + a.quota, salto = k => 4 * alto * k * (1 - k), stato = { k: 0 };
    await this.muovi(stato, { k: 1, onUpdate: () => {
      if (!a.sprite.active) return;
      a.quota = Math.round(salto(tra(da, fino, stato.k)));
      a.sprite.setPosition(tra(x0, x, stato.k), tra(y0, y, stato.k) - a.quota);
    } }, ms, 'Linear');
  }
  volta(a, si) { a.volta(si); this.voltati[si ? 'add' : 'delete'](a); }

  // --- Effetti pronti ---------------------------------------------------
  // Un attimo in due colori: fondo pieno e tutti in controluce
  negativo(fondo, figure, ms = ASPETTO.regia.negativo) {
    if (this.fermi) return;
    const chi = [...this.stanza.attori.values()].filter(a => a.sprite.active);
    for (const a of chi) a.sprite.setTint(figure).setTintMode(Phaser.TintModes.FILL);
    this.aggiungi('dietro', ms, g => { const v = this.vista; g.fillStyle(fondo); g.fillRect(v.x, v.y, v.l, v.a); }).allaFine = () => { for (const a of chi) if (a.sprite.active) a.tingi(); };
  }
  taglio(x0, y0, x1, y1, largo, colori, { dura = 240, dopo = 0, strato = 'davanti' } = {}) {
    return this.metti(strato, dura, (g, k) => {
      // Corre da una punta all'altra, poi si assottiglia
      const a = frena(Math.min(1, k / 0.3)), w = largo * (k < 0.3 ? 0.6 + k : 1 - (k - 0.3) / 0.7), da = k < 0.55 ? 0 : (k - 0.55) / 0.45 * 0.6;
      Forme.lama(g, tra(x0, x1, da), tra(y0, y1, da), tra(x0, x1, a), tra(y0, y1, a), w, colori);
    }, dopo);
  }
  // Un taglio che passa per un punto, con quell'inclinazione
  sfregio(x, y, gradi, lungo, largo, colori, altro) {
    const a = gradi * Math.PI / 180, dx = Math.cos(a) * lungo / 2, dy = Math.sin(a) * lungo / 2;
    return this.taglio(x - dx, y - dy, x + dx, y + dy, largo, colori, altro);
  }
  falce(x, y, rx, ry, da, a, spesso, colori, { dura = 210, dopo = 0, strato = 'davanti' } = {}) {
    return this.metti(strato, dura, (g, k) => {
      const testa = tra(da, a, frena(Math.min(1, k / 0.45))), coda = tra(da, a, k < 0.35 ? 0 : (k - 0.35) / 0.65);
      Forme.falce(g, x, y, rx, ry, coda, testa, spesso * (k < 0.5 ? 1 : 1.5 - k), colori);
    }, dopo);
  }
  onda(x, y, r, colori, { dura = 360, spesso = 7, schiaccia = 0.34, strato = 'davanti', dopo = 0 } = {}) {
    return this.metti(strato, dura, (g, k) => colori.forEach((c, i) => Forme.anello(g, x, y, r * frena(Math.max(0, k - i * 0.1)), spesso * (1 - k) + 1, c, schiaccia)), dopo);
  }
  bagliore(x, y, r, colori, { dura = 200, punte = 4, dopo = 0 } = {}) {
    return this.metti('davanti', dura, (g, k) => Forme.stella(g, x, y, r * (k < 0.35 ? frena(k / 0.35) : 1 - (k - 0.35) / 0.65), colori, k * 0.5, punte), dopo);
  }
  // Una moneta che gira su sé stessa mentre cade, tutta a tinte piene. Vista di taglio è una striscia
  moneta(x, su, giu, { dura = 620, giri = 3 } = {}) {
    const { nero, bordo, oro } = ASPETTO.borgo.moneta.colori, r = 9;
    return this.metti('davanti', dura, (g, k) => {
      const y = Math.round(tra(su, giu, k * k)), m = Math.max(2, Math.round(r * Math.abs(Math.cos(k * giri * Math.PI)))), disco = (l, a, c) => { g.fillStyle(c); g.fillRect(x - l, y - a + 2, l * 2, a * 2 - 4); if (l > 3) g.fillRect(x - l + 2, y - a, l * 2 - 4, a * 2); };
      disco(m + 1, r + 1, nero);
      disco(m, r, bordo);
      if (m > 3) { disco(m - 2, r - 2, oro); g.fillStyle(bordo); g.fillRect(x - 1, y - 4, 2, 8); }
    });
  }
  // Quadretti che volano via. verso e apertura in gradi: 0 è a destra, -90 in su
  sprizza(x, y, { quanti = 14, colori, forza = 130, peso = 260, verso = -90, apertura = 360, dura = 520, misura = 3, suolo = Infinity, sparsi = 0, dopo = 0, strato = 'davanti' }) {
    if (this.fermi) quanti = Math.ceil(quanti / 3);
    const grani = Array.from({ length: quanti }, (_, i) => {
      const a = (verso + caso(-0.5, 0.5) * apertura) * Math.PI / 180, f = forza * caso(0.35, 1);
      return { x: x + caso(-sparsi, sparsi), y: y + caso(-sparsi, sparsi) * 0.4, vx: Math.cos(a) * f, vy: Math.sin(a) * f, m: Math.max(1, Math.round(misura * caso(0.5, 1.3))), c: colori[i % colori.length], vive: caso(0.55, 1) };
    });
    return this.metti(strato, dura, (g, k, ms) => {
      const t = ms / 1000;
      for (const p of grani) {
        if (k > p.vive) continue;
        const m = Math.max(1, k > p.vive * 0.7 ? p.m - 1 : p.m);
        g.fillStyle(p.c); g.fillRect(Math.round(p.x + p.vx * t), Math.round(Math.min(suolo, p.y + p.vy * t + peso * t * t / 2)), m, m);
      }
    }, dopo);
  }
  // Una colonna di luce che scende e si stringe
  colonna(x, base, largo, colori, { dura = 480, dopo = 0, strato = 'terra' } = {}) {
    const cima = this.vista.y;
    return this.metti(strato, dura, (g, k) => {
      const l = largo * (k < 0.2 ? k / 0.2 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4), giu = tra(cima, base, Math.min(1, k / 0.18));
      colori.forEach((c, i) => { const m = Math.round(l * (1 - i * 0.32) / 2); if (m > 0) { g.fillStyle(c); g.fillRect(Math.round(x) - m, cima, m * 2, Math.round(giu - cima)); if (k > 0.18) Forme.disco(g, x, base, m, c, 0.34); } });
    }, dopo);
  }
  // Un mirino che si stringe sul bersaglio
  mirino(b, colori, { dura = 380, da = 70, a = 20 } = {}) {
    return this.metti('davanti', dura, (g, k) => {
      const { x, y } = b.petto, chiuso = k > 0.6, r = Math.round(tra(da, a, frena(Math.min(1, k / 0.6)))), c = chiuso && Math.floor(k * 20) % 2 ? colori[1] : colori[0];
      Forme.anello(g, x, y, r, 3, c);
      g.fillStyle(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(Math.round(x + dx * r - (dx ? 5 : 1)), Math.round(y + dy * r - (dy ? 5 : 1)), dx ? 10 : 3, dy ? 10 : 3);
    });
  }
  // Il terreno si spacca: linee spezzate che corrono da un punto
  crepe(x, y, r, { quante = 7, dura = 1100, colori }) {
    const rami = Array.from({ length: quante }, (_, i) => {
      const a = (i + caso(0.2, 0.8)) * giro / quante, punti = [[x, y]], l = r * caso(0.7, 1);
      for (let k = 1; k <= 5; k++) punti.push([x + Math.cos(a) * l * k / 5 + caso(-9, 9), y + Math.sin(a) * l * k / 5 * 0.3 + caso(-3, 3)]);
      return punti;
    });
    return this.metti('terra', dura, (g, k) => {
      const arriva = Math.min(1, k / 0.12) * 5, s = k > 0.8 ? 1 : 2;
      for (const p of rami) for (let i = 0; i < Math.floor(arriva); i++) {
        const w = Math.max(1, (5 - i) * s / 2), [a, b] = [p[i], p[i + 1]];
        Forme.poli(g, [[a[0], a[1] - w], [b[0], b[1] - w * 0.6], [b[0], b[1] + w * 0.6], [a[0], a[1] + w]], colori[0]);
        Forme.poli(g, [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + w * 0.6], [a[0], a[1] + w]], colori[1]);
      }
    });
  }
  // Punte che escono da terra: roccia o ghiaccio, secondo i colori
  punte(x, y, { quante = 5, largo = 44, alte = 46, dura = 620, colori, dopo = 0 }) {
    const p = Array.from({ length: quante }, (_, i) => { const u = quante > 1 ? i / (quante - 1) * 2 - 1 : 0; return { x: x + u * largo / 2, y: y + 3 - Math.abs(u) * 3, h: alte * (1 - Math.abs(u) * 0.55) * caso(0.8, 1.1), l: 13 * caso(0.8, 1.2), s: u * 10, dopo: Math.abs(u) * 0.08 }; });
    return this.metti('davanti', dura, (g, k) => {
      for (const { x: px, y: py, h, l, s, dopo: d } of p) {
        const su = k < 0.8 ? frena(Math.max(0, Math.min(1, (k - d) / 0.14))) : 1 - (k - 0.8) / 0.2, H = h * su;
        if (H < 2) continue;
        Forme.poli(g, [[px - l / 2, py], [px + s * su, py - H], [px + l / 2, py]], colori[0]);
        Forme.poli(g, [[px - l / 2, py], [px + s * su, py - H], [px + l * 0.05, py]], colori[1]);
        Forme.poli(g, [[px - l / 2, py], [px + s * su, py - H], [px - l * 0.25, py]], colori[2]);
      }
    }, dopo);
  }
  polvere(x, y, largo, colori, { dura = 520, quanti = 9, misura = 1 } = {}) {
    const n = Array.from({ length: quanti }, (_, i) => ({ u: (i / (quanti - 1) * 2 - 1), r: caso(5, 11) * misura, su: caso(4, 18) }));
    return this.metti('davanti', dura, (g, k) => {
      for (const c of [0, 1]) for (const p of n) Forme.disco(g, x + p.u * largo * (0.35 + 0.65 * frena(k)), y - p.su * k - c * 2, (p.r - c * 3 * misura) * (k < 0.3 ? 0.6 + k * 1.4 : 1 - (k - 0.3) / 0.7), colori[c], 0.8);
    });
  }
  // Scaglie che salgono o scendono piano attorno a qualcuno: cure, benedizioni, braci
  pulviscolo(x, y, { quanti = 10, largo = 22, alto = 46, colori, dura = 700, segno = 'punto', giu = false }) {
    const n = Array.from({ length: quanti }, (_, i) => ({ x: x + caso(-largo, largo), da: caso(0, 0.45), f: caso(0, 7), c: colori[i % colori.length], m: 1 + i % 3 }));
    return this.metti('davanti', dura, (g, k, ms) => {
      for (const p of n) {
        const q = (k - p.da) / 0.55;
        if (q <= 0 || q >= 1) continue;
        const px = Math.round(p.x + Math.sin(ms / 130 + p.f) * 3), py = Math.round(giu ? y - alto * (1 - q) : y - alto * q), m = q > 0.8 ? 1 : p.m;
        g.fillStyle(p.c);
        if (segno === 'croce') { g.fillRect(px - m, py - m * 2 - (m > 1), m * 2, m * 4 + 2); g.fillRect(px - m * 2 - (m > 1), py - m, m * 4 + 2, m * 2); } else g.fillRect(px, py, m + 1, m + 1);
      }
    });
  }

  // --- La presentazione: chi lancia la ulti, in grande, e come si chiama -----------------
  /* In due la schermata si spacca di traverso, metà per uno; da solo è tutta sua. Mentre copre la stanza dietro si prepara il fondale:
     quando si apre si è già da un'altra parte. */
  async presenta(nome, chi, fondale) {
    const { stanza: s } = this, { formato: F, pannello } = s, A = ASPETTO.regia.presenta, fermi = this.fermi;
    const y0 = F.cima, H = F.scena - F.cima, L = F.largo, inPiedi = L < H * 1.35, due = chi.length > 1;
    Effetti.fai('ulti', { storto: 0 });
    const c = s.add.container(0, 0).setScrollFactor(0).setDepth(PIANI.scritte + 20);
    this.copie.add(c);
    const bande = s.add.graphics(), testi = s.add.container(0, 0);
    c.add(bande);
    const tinte = chi.map(id => A.tinte[id] || [Phaser.Display.Color.HexStringToColor(D.personaggi[id].colore).color, 0x14111c, 0xffffff]);
    // Il taglio in mezzo: da un punto in cima a uno in fondo, o da un lato all'altro sul telefono in piedi
    const obliquo = inPiedi ? 34 : 62;
    const meta = (i, fuori) => {
      const d = Math.round(fuori * (inPiedi ? L : L * 0.75)) * (i ? 1 : -1), M = inPiedi ? y0 + H / 2 : L / 2;
      if (!due) return [[d, y0], [L + d, y0], [L + d, y0 + H], [d, y0 + H]];
      if (inPiedi) return i ? [[d, M + obliquo], [L + d, M - obliquo], [L + d, y0 + H], [d, y0 + H]] : [[d, y0], [L + d, y0], [L + d, M - obliquo], [d, M + obliquo]];
      return i ? [[M + obliquo + d, y0], [L + d + 90, y0], [L + d + 90, y0 + H], [M - obliquo + d, y0 + H]] : [[d - 90, y0], [M + obliquo + d, y0], [M - obliquo + d, y0 + H], [d - 90, y0 + H]];
    };
    const righe = chi.map(() => Array.from({ length: A.righe }, () => ({ u: Math.random(), v: Math.random(), l: caso(0.15, 0.5), s: caso(0.7, 1.8), h: caso(2, 7) })));
    // Le figure, disegnate in grande a passo intero
    const posti = chi.map((_, i) => due ? (inPiedi ? [L * (i ? 0.72 : 0.28), y0 + H * (i ? 1 : 0.5) + (i ? 6 : 14)] : [L * (i ? 0.8 : 0.2), y0 + H + 14]) : [L * (inPiedi ? 0.5 : 0.24), y0 + H + 14]);
    const figure = chi.map((id, i) => {
      const a = ASPETTO.unita[id], m = Math.max(3, Math.min(A.scala, Math.floor(H * (due && inPiedi ? 0.5 : 1) / 46), Math.floor(L * (due || !inPiedi ? 0.5 : 1) / 48))), an = a.animazioni.attacco;
      const o = s.add.sprite(0, 0, a.foglio, an.da + an.colpo - 1).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto).setScale(due && i ? -m : m, m), sagoma = s.add.sprite(0, 0, a.foglio, an.da + an.colpo - 1).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto).setScale(due && i ? -m : m, m).setTint(tinte[i][1]).setTintMode(Phaser.TintModes.FILL);
      c.add([sagoma, o]);
      return { o, sagoma, m };
    });
    c.add(testi);
    let fuori = 1, chiusura = 0;
    const disegna = (_, __, ms) => {
      const t = fermi ? 0 : ms / 1000, d = fermi ? (chiusura > 0.5 ? 1 : 0) : fuori || chiusura;
      bande.clear();
      chi.forEach((id, i) => {
        const [base, scura, chiara] = tinte[i], q = meta(i, d), xs = q.map(p => p[0]), ys = q.map(p => p[1]), sx = Math.min(...xs), dx = Math.max(...xs), su = Math.min(...ys), giu = Math.max(...ys);
        Forme.poli(bande, q, base);
        // Le righe di velocità, tagliate sul bordo di chi le contiene
        const bordo = (y, lato) => { let r = null; q.forEach(([ax, ay], k) => { const [bx, by] = q[(k + 1) % 4]; if ((ay <= y && by > y) || (by <= y && ay > y)) { const x = ax + (y - ay) / (by - ay) * (bx - ax); r = r === null ? x : lato ? Math.max(r, x) : Math.min(r, x); } }); return r ?? (lato ? dx : sx); };
        righe[i].forEach((r, n) => {
          const y = Math.round(su + r.v * (giu - su)), l = r.l * L * 0.7, x = ((r.u + t * r.s * (i ? -1 : 1)) % 1 + 1) % 1 * (dx - sx + l) + sx - l, a = Math.max(x, bordo(y, 0), bordo(y + r.h, 0)), b = Math.min(x + l, bordo(y, 1), bordo(y + r.h, 1));
          if (b > a) { bande.fillStyle(n % 3 ? scura : chiara); bande.fillRect(Math.round(a), y, Math.round(b - a), Math.round(n % 3 ? r.h : r.h / 2) || 1); }
        });
        const piano = fermi ? 0 : Math.round(ms / 70), [px, py] = posti[i], X = Math.round(px + d * L * (i ? 1 : -1) + (i ? -piano : piano) - (i ? -6 : 6)), { o, sagoma, m } = figure[i];
        o.setPosition(X, py); sagoma.setPosition(X + (i ? m : -m) * 2, py + m);
      });
      if (due && !chiusura) {                 // la riga bianca che divide i due
        const l = 5, m = d * L * 0.75, M = L / 2, V = y0 + H / 2;
        if (d < 0.05) Forme.poli(bande, inPiedi ? [[0, V + obliquo - l], [L, V - obliquo - l], [L, V - obliquo + l], [0, V + obliquo + l]] : [[M + obliquo - l, y0], [M + obliquo + l, y0], [M - obliquo + l, y0 + H], [M - obliquo - l, y0 + H]], 0xffffff);
      }
    };
    disegna(null, 0, 0);
    const pezzo = this.aggiungi('davanti', Infinity, disegna), stato = { k: 1 };
    await this.muovi(stato, { k: 0, onUpdate: () => { fuori = stato.k; } }, A.entra, 'Cubic.easeOut');
    fuori = 0;
    this.apri(fondale());
    // Il nome arriva grande e si schiaccia al suo posto
    s.scossa(4);
    const scala = F.fascia.scala + (L > 1000 ? 1 : 0), larga = pannello.larga(nome) * scala, tx = due || inPiedi ? L / 2 : Math.min(L * 0.62, L - larga / 2 - 16), ty = Math.round(due && inPiedi ? y0 + H / 2 : y0 + H - 12 * scala - 2), lista = s.add.graphics();
    lista.fillStyle(0x14111c); lista.fillPoints([[-larga / 2 - 22, -12 * scala + 6], [larga / 2 + 30, -12 * scala + 6], [larga / 2 + 22, 12 * scala - 8], [-larga / 2 - 30, 12 * scala - 8]].map(([x, y]) => ({ x: Math.round(tx + x), y: Math.round(ty + y) })), true);
    lista.fillStyle(due ? 0xffffff : tinte[0][2]); lista.fillRect(Math.round(tx - larga / 2 - 24), ty - 12 * scala + 6, Math.round(larga + 54), 2); lista.fillRect(Math.round(tx - larga / 2 - 29), ty + 12 * scala - 10, Math.round(larga + 51), 2);
    const scritta = pannello.scritta(tx, ty - 2, nome, 0xffffff, scala).setOrigin(0.5);
    testi.add([lista, scritta]);
    if (!fermi) { scritta.setScale(1.7); await this.muovi(scritta, { scale: 1 }, 90, 'Quad.easeIn'); s.scossa(3); }
    await this.pausa(A.resta);
    testi.destroy();
    const via = { k: 0 };
    await this.muovi(via, { k: 1, onUpdate: () => { chiusura = Math.max(0.001, via.k); } }, A.esce, 'Cubic.easeIn');
    this.pezzi.delete(pezzo);
    this.copie.delete(c);
    c.destroy();
  }
}
