/* PANNELLO: tutto ciò che si legge e si tocca. Si ridisegna per intero a ogni cambio: sono poche decine di pezzi. */
const CORPO = 16;                             // misura nominale del carattere una volta diventato immagine

class Pannello {
  constructor(scena) {
    this.scena = scena;
    this.creaCarattere();
    this.fondo = scena.add.graphics().setScrollFactor(0).setDepth(PIANI.pannello);
    this.pezzi = scena.add.container(0, 0).setScrollFactor(0).setDepth(PIANI.pannello + 1);
    this.targhe = new Map();                  // ciò che sta sopra e sotto ai nemici
    this.pulsa = true;
    scena.time.addEvent({ delay: 380, loop: true, callback: () => { this.pulsa = !this.pulsa; if (this.partita?.stato && this.vivo()) this.disegna(); } });
  }
  vivo() { return this.partita.bersagli().length || this.ultiPronta() || this.partita.mioTurno; }
  ultiPronta() { return this.partita.energia >= D.ulti[ULTI].energia; }

  // --- Carattere: ogni lettera diventa pixel pieni, senza bordi ammorbiditi ---
  creaCarattere() {
    const { corpo } = ASPETTO.carattere, COLONNE = 16, CELLA = 24;
    const lettere = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'àèéìíòóùúÀÈÉÌÒÙ−’·…→×'];
    const tela = this.scena.textures.createCanvas('carattere', COLONNE * CELLA, Math.ceil(lettere.length / COLONNE) * CELLA);
    const c = tela.context;
    c.font = `${corpo}px Pixel`;
    c.fillStyle = '#fff';
    c.textBaseline = 'alphabetic';
    let xml = `<font><info face="Pixel" size="${CORPO}"/><common lineHeight="${ASPETTO.carattere.riga}"/><chars>`;
    lettere.forEach((l, i) => {
      const x = (i % COLONNE) * CELLA, y = Math.floor(i / COLONNE) * CELLA;
      c.fillText(l, x + 2, y + 16);
      xml += `<char id="${l.charCodeAt(0)}" x="${x}" y="${y}" width="${CELLA}" height="${CELLA}" xoffset="-2" yoffset="-5" xadvance="${Math.round(c.measureText(l).width)}"/>`;
    });
    const im = c.getImageData(0, 0, tela.width, tela.height);
    for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
    c.putImageData(im, 0, 0);
    tela.refresh();
    const dati = Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(new DOMParser().parseFromString(xml + '</chars></font>', 'text/xml'), tela.get());
    this.scena.cache.bitmapFont.add('carattere', { data: dati, texture: 'carattere', frame: null });
  }
  scritta(x, y, testo, colore, scala = 1) {
    return this.scena.add.bitmapText(x, y, 'carattere', testo, CORPO * scala).setTint(colore);
  }
  larga(testo) {
    const car = this.scena.cache.bitmapFont.get('carattere').data.chars;
    return [...testo].reduce((t, l) => t + (car[l.charCodeAt(0)]?.xAdvance || 0), 0);
  }
  aCapo(testo, largo) {
    return testo.split('\n').flatMap(riga => {
      const righe = [''];
      for (const p of riga.split(' ')) {
        const prova = righe.at(-1) ? righe.at(-1) + ' ' + p : p;
        if (this.larga(prova) > largo && righe.at(-1)) righe.push(p); else righe[righe.length - 1] = prova;
      }
      return righe;
    });
  }

  // --- Mattoni ---------------------------------------------------------
  testo(x, y, t, colore = ASPETTO.colori.testo, scala = 1) { const o = this.scritta(x, y, t, colore, scala); this.pezzi.add(o); return o; }
  icona(x, y, nome, scala = 1) {
    const o = this.scena.add.image(x, y, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(nome)).setOrigin(0).setScale(scala);
    this.pezzi.add(o);
    return o;
  }
  scheda(x, y, l, a, fondo, bordo, g = this.fondo, spesso = 1) {   // riquadro con gli angoli smussati di un pixel
    g.fillStyle(bordo); g.fillRect(x + 1, y, l - 2, a); g.fillRect(x, y + 1, l, a - 2);
    g.fillStyle(fondo); g.fillRect(x + spesso, y + spesso, l - spesso * 2, a - spesso * 2);
  }
  barra(g, x, y, l, a, parte, colore, vuoto = ASPETTO.colori.vitaVuota) {
    g.fillStyle(0x14111c); g.fillRect(x - 1, y - 1, l + 2, a + 2);
    g.fillStyle(vuoto); g.fillRect(x, y, l, a);
    g.fillStyle(colore); g.fillRect(x, y, parte > 0 ? Math.max(1, Math.round(l * parte)) : 0, a);
  }
  ritratto(x, y, u, lato = 20) {
    const a = aspettoDi(u.tipo), o = this.scena.add.image(x + lato / 2, y + lato / 2, a.foglio, 'testa').setFlipX((a.guarda === 'destra') !== (u.lato === 'eroi'));
    this.pezzi.add(o);
    return o;
  }
  colore(u) { return Phaser.Display.Color.HexStringToColor((DATI.personaggi[u.tipo] || DATI.nemici[u.tipo]).colore).color; }
  zona(x, y, l, a, tocca, sopra) {
    const z = this.scena.add.zone(x, y, l, a).setOrigin(0).setScrollFactor(0).setDepth(PIANI.pannello + 5).setInteractive({ useHandCursor: true });
    z.on('pointerdown', tocca);
    if (sopra) {
      z.on('pointerover', p => { if (!p.wasTouch) sopra(true); });
      z.on('pointerout', p => { if (!p.wasTouch) sopra(false); });
    }
    return z;
  }

  // --- Zone che si toccano: restano ferme, cambia solo il disegno --------
  collega(partita) {
    const p = this.partita = partita;
    this.zoneSkill = [0, 1, 2].map(i => {
      const id = () => this.mosse()[i];
      return this.zona(0, 0, 10, 10, () => id() && p.toccaSkill(id()), dentro => p.mioTurno && p.guardaSkill(dentro ? id() : null));
    });
    this.zonaUlti = this.zona(0, 0, 10, 10, () => p.toccaUlti());
    this.TASTI = [
      { nome: () => TESTI[p.lingua].sigla, tocca: () => p.cambiaLingua() },
      { nome: () => 'x' + D.tempi.moltiplicatoreVeloce, acceso: () => p.veloce, tocca: () => p.cambiaVeloce() },
      { nome: () => p.t('ui.auto'), acceso: () => p.auto, tocca: () => p.cambiaAuto() },
    ];
    if (document.fullscreenEnabled) this.TASTI.push({ icona: 'schermo', tocca: () => {} });
    this.TASTI.forEach(t => {
      const z = t.zona = this.zona(0, 0, 44, 36, () => t.tocca());
      // Il browser concede lo schermo intero solo al rilascio del dito
      if (t.icona) z.on('pointerup', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
    });
    this.disponi();
  }
  // Mette le zone dove le vuole il formato attuale
  disponi() {
    const F = this.scena.formato, { posti, largo, alto } = F.skill, [x, y, l, a] = F.ulti;
    this.zoneSkill.forEach((z, i) => z.setPosition(...posti[i]).setSize(largo, alto));
    this.zonaUlti.setPosition(x, y).setSize(l, a);
    this.TASTI.forEach((t, i) => { t.x = F.largo - (this.TASTI.length - i) * 44; t.zona.setPosition(t.x - 2, F.tasti - 4); });
    if (this.tastoFine) this.tastoFine.setPosition(F.fine[0] + 40, F.fine[1] + 84);
    this.disegna();
  }
  mosse() {
    const { stato } = this.partita;
    return D.personaggi[stato.fase === 'azione' ? stato.attore : this.ultimoEroe || 'lei'].skill;
  }

  // --- Disegno ---------------------------------------------------------
  disegna() {
    const p = this.partita, C = ASPETTO.colori, g = this.fondo, F = this.scena.formato;
    if (!p.stato) return;
    if (p.stato.fase === 'azione') this.ultimoEroe = p.stato.attore;
    document.documentElement.lang = p.lingua;
    g.clear();
    this.pezzi.removeAll(true);
    if (F.cima) { g.fillStyle(C.fondo); g.fillRect(0, 0, F.largo, F.cima); g.fillStyle(C.bordo); g.fillRect(0, F.cima, F.largo, 1); }
    this.disegnaTurni();
    for (const t of this.TASTI) {
      const acceso = t.acceso?.();
      this.scheda(t.x, F.tasti, 40, 28, acceso ? C.oro : C.scheda, acceso ? C.testo : C.bordo);
      if (t.icona) this.icona(t.x + 13, F.tasti + 7, t.icona);
      else this.testo(t.x + 20 - Math.floor(this.larga(t.nome()) / 2), F.tasti + 8, t.nome(), acceso ? 0x14111c : C.testo);
    }

    g.fillStyle(C.fondo); g.fillRect(0, F.scena + 1, F.largo, F.alto - F.scena - 1);
    g.fillStyle(C.bordo); g.fillRect(0, F.scena, F.largo, 1);
    this.disegnaMessaggio();
    p.stato.eroi.forEach((e, i) => this.disegnaEroe(p.vista.get(e.id), ...F.eroi.posti[i], F.eroi.largo));
    this.disegnaPunti();
    this.disegnaSkill();
    this.disegnaUlti();
    this.disegnaNemici();
    if (this.esito) this.disegnaFine();
  }

  disegnaTurni() {
    const p = this.partita, C = ASPETTO.colori, { ordine } = p, F = this.scena.formato, [tx, ty] = F.turni;
    if (!ordine.length) return;
    ordine.forEach((id, i) => {
      const u = p.vista.get(id), x = tx + (i ? 8 + i * 29 : 0), l = i ? 26 : 32;
      this.scheda(x, ty, l, l, this.colore(u), i ? 0x14111c : C.bordoVivo, this.fondo, i ? 1 : 2);
      this.ritratto(x + (l - 20) / 2, ty + (l - 20) / 2, u);
      this.fondo.fillStyle(u.lato === 'eroi' ? C.intesa : C.vitaBassa);
      this.fondo.fillRect(x + 2, ty + l - 3, l - 4, 2);
      if (!i) this.icona(x + l - 2, ty + 10, 'turno');
    });
    const round = p.t('ui.round', { round: p.round }), [x, y] = F.round;
    this.scheda(x, y, this.larga(round) + 12, 20, C.fondo, C.bordo);
    this.testo(x + 6, y + 4, round, C.tenue);
  }

  disegnaMessaggio() {
    const p = this.partita, C = ASPETTO.colori, M = this.scena.formato.messaggio;
    const testo = p.anteprima && p.mioTurno && p.anteprima !== p.scelta ? `${p.nomeMossa(p.anteprima)}\n${p.testoMossa(p.anteprima)}` : p.detto();
    const righe = this.aCapo(testo, M.largo).slice(0, M.righe), y = M.y + Math.floor((M.righe - righe.length) * 6);
    righe.forEach((r, i) => this.testo(M.x, y + i * 14, r, i || !p.mostrata ? C.testo : C.oro));
  }

  disegnaEroe(u, x, y, l) {
    const p = this.partita, C = ASPETTO.colori, attivo = p.diTurno === u.id, parte = u.pv / u.pvMax;
    this.scheda(x, y, l, 36, u.pv > 0 ? C.scheda : C.spento, attivo ? C.bordoVivo : C.bordo);
    this.fondo.fillStyle(this.colore(u)); this.fondo.fillRect(x + 4, y + 4, 28, 28);
    this.ritratto(x + 8, y + 9, u);
    this.testo(x + 38, y + 5, p.nome(u.id), attivo ? C.oro : C.testo);
    const pv = u.pv > 0 ? `${u.pv}/${u.pvMax}` : p.t('stati.aTerra');
    this.testo(x + l - 6 - this.larga(pv), y + 5, pv, parte > 0.3 ? C.testo : C.male);
    this.barra(this.fondo, x + 38, y + 23, l - 60, 7, parte, parte > 0.3 ? C.vita : C.vitaBassa);
    if (u.guardia) this.icona(x + l - 17, y + 20, 'scudo');
    if (u.copertura) this.icona(x + l - 17, y + 20, 'tiro');
  }

  disegnaPunti() {
    const p = this.partita, C = ASPETTO.colori, max = R.puntiMassimi(p.stato), maxIntesa = R.intesaMassima(p.stato);
    const F = this.scena.formato, y = F.punti[1];
    let x = F.punti[0];
    const punti = p.t('ui.punti', { punti: p.punti, massimo: max }), intesa = p.t('ui.intesa', { livello: p.intesa, massimo: maxIntesa });
    this.testo(x, y, punti);
    x += this.larga(punti) + 5;
    for (let i = 0; i < max; i++) this.icona(x + i * 14, y - 2, i < p.punti ? 'punto' : 'puntoVuoto');
    x = F.intesa - maxIntesa * 9;
    for (let i = 0; i < maxIntesa; i++) {
      this.fondo.fillStyle(C.bordo); this.fondo.fillRect(x + i * 9, y - 1, 7, 12);
      this.fondo.fillStyle(i < p.intesa ? C.intesa : C.spento); this.fondo.fillRect(x + i * 9 + 1, y, 5, 10);
    }
    this.testo(x - this.larga(intesa) - 5, y, intesa);
  }

  disegnaSkill() {
    const p = this.partita, C = ASPETTO.colori;
    const { posti, largo, alto } = this.scena.formato.skill;
    this.mosse().slice(0, posti.length).forEach((id, i) => {
      const r = { x: posti[i][0], y: posti[i][1], l: largo, a: alto }, k = D.skill[id], libera = p.mioTurno && !R.blocco(p.stato, id), scelta = p.mioTurno && p.scelta === id;
      this.scheda(r.x, r.y, r.l, r.a, scelta ? 0x5a4020 : libera ? C.scheda : C.spento, scelta ? C.bordoVivo : libera ? 0x8a93bd : C.bordo, this.fondo, scelta ? 2 : 1);
      const tinta = libera ? C.testo : C.tenue;
      this.testo(r.x + 8, r.y + 8, p.nomeMossa(id), scelta ? C.oro : tinta);
      const costo = k.guadagno ? `+${k.guadagno}` : `−${k.costo}`, poco = !k.guadagno && k.costo > p.punti;
      this.testo(r.x + 8, r.y + 35, costo, poco ? C.male : k.guadagno ? C.bene : tinta);
      this.icona(r.x + 9 + this.larga(costo), r.y + 33, poco ? 'puntoVuoto' : 'punto');
      const danno = String(R.valoriSkill(p.stato, i < 3 && D.personaggi.lui.skill.includes(id) ? 'lui' : 'lei', id).danno);
      this.testo(r.x + r.l - 8 - this.larga(danno), r.y + 35, danno, tinta);
      this.icona(r.x + r.l - 24 - this.larga(danno), r.y + 33, D.personaggi.lui.skill.includes(id) ? 'mischia' : 'tiro');
    });
  }

  disegnaUlti() {
    const p = this.partita, C = ASPETTO.colori, serve = D.ulti[ULTI].energia, piena = this.ultiPronta(), pronta = !R.bloccoUlti(p.stato, ULTI);
    const scelta = p.staMirando || p.ultiChiesta, [x, y, l, a] = this.scena.formato.ulti;
    this.scheda(x, y, l, a, C.spento, scelta || (pronta && this.pulsa) ? C.bordoVivo : C.bordo, this.fondo, scelta || pronta ? 2 : 1);
    // Il tasto alto si riempie dal basso, quello largo da sinistra
    const parte = Math.min(1, p.energia / serve), disteso = l > a * 3, alta = Math.round((a - 4) * parte);
    this.fondo.fillStyle(piena ? C.energiaPiena : C.energia);
    if (disteso) this.fondo.fillRect(x + 2, y + 2, Math.round((l - 4) * parte), a - 4);
    else this.fondo.fillRect(x + 2, y + a - 2 - alta, l - 4, alta);
    const danno = String(R.valoriUlti(p.stato, ULTI).danno);
    const nome = p.nomeMossa(ULTI), carica = piena ? p.t('ui.ultiPronta') : `${p.energia}/${serve}`;
    const centro = (t, yy) => this.testo(x + Math.floor((l - this.larga(t)) / 2), yy, t);
    if (disteso) { this.testo(x + 10, y + 15, nome); this.testo(x + l - 10 - this.larga(carica), y + 15, carica); }
    else { centro(nome, y + 9); centro(carica, y + 53); }
    const [mx, my] = disteso ? [x + 10 + this.larga(nome) + 16, y + 13] : [x + 38, y + 29];
    const mira = this.icona(mx, my, 'marchio');
    if (piena) mira.setTint(C.testo).setTintMode(Phaser.TintModes.FILL);
    this.testo(mx + 18, my + 2, danno);
  }

  // --- Nemici: intenzione, vita e stati, attaccati allo sprite ----------
  targa(id) {
    if (this.targhe.has(id)) return this.targhe.get(id);
    const g = this.scena.add.graphics(), pezzi = this.scena.add.container(0, 0);
    const c = this.scena.add.container(0, 0, [g, pezzi]).setDepth(PIANI.scritte);
    const z = this.scena.add.zone(0, 0, 100, 122).setOrigin(0.5, 1).setDepth(PIANI.scritte).setInteractive({ useHandCursor: true });
    z.on('pointerdown', () => this.partita.toccaNemico(id));
    const t = { c, g, pezzi, z };
    this.targhe.set(id, t);
    return t;
  }
  disegnaNemici() {
    const p = this.partita, C = ASPETTO.colori, inGioco = p.stato.fase === 'avanza' || p.stato.fase === 'azione', mirati = p.bersagli();
    const mirando = !!p.mostrata && (p.mioTurno || p.staMirando);
    for (const n of p.stato.nemici) {
      const u = p.vista.get(n.id), { c, g, pezzi, z } = this.targa(n.id);
      const visibile = u.pv > 0 && inGioco;
      c.setVisible(visibile);
      z.setActive(visibile).setVisible(visibile);
      if (z.input) z.input.enabled = visibile;
      g.clear();
      pezzi.removeAll(true);
      if (!visibile) continue;
      const mirato = mirati.includes(n.id), previsto = mirato ? R.dannoPrevisto(p.stato, p.mostrata, n) : 0;
      const su = (x, y, t, colore) => { const o = this.scritta(x, y, t, colore); pezzi.add(o); return o; };
      const centro = (y, t, colore) => su(-Math.floor(this.larga(t) / 2), y, t, colore);

      // Vita, con la parte che si perderebbe
      let y = -62;
      this.barra(g, -36, y, 72, 6, u.pv / u.pvMax, C.vita);
      if (mirato) {
        const dopo = Math.max(0, u.pv - previsto) / u.pvMax, da = Math.round(72 * dopo), a = Math.round(72 * u.pv / u.pvMax);
        g.fillStyle(this.pulsa ? C.testo : C.vitaBassa); g.fillRect(-36 + da, y, a - da, 6);
      }
      const vita = mirato ? p.t('ui.subira', { danno: previsto }) : `${p.nome(n.id)} ${u.pv}`;
      const lv = this.larga(vita) + 8;
      y -= 16;
      g.fillStyle(C.fondo); g.fillRect(-Math.ceil(lv / 2), y, lv, 14);
      centro(y + 2, vita, mirato ? C.oro : C.testo);

      // Intenzione. Lo stato delle regole è già avanti mentre si anima: si mostra solo quando sono allineati
      if (n.pv > 0 && !p.occupato) {
        const i = R.intenzione(p.stato, n), righe = [[p.nomeAzione(i.azione, i.chi, i.tipo === 'cura' && i.bersaglio), C.testo]];
        if (i.tipo === 'colpo') righe.push([`−${i.danno} ${p.t('ui.aChi', { chi: p.nome(i.bersaglio) })}`, C.male]);
        else if (i.tipo === 'carica') righe.push([`${p.t('ui.poi')} −${i.dannoDopo} ${p.t('ui.aChi', { chi: p.nome(i.bersaglio) })}`, C.male]);
        else if (i.tipo === 'cura') righe.push([`+${i.cura}`, C.bene]);
        if (i.alPostoDi) righe.push([p.t('ui.protegge', { chi: p.nome(i.alPostoDi) }), C.tenue]);
        const l = Math.max(...righe.map(r => this.larga(r[0]))) + 30, a = righe.length * 14 + 4;
        y -= a + 3;
        this.scheda(-Math.ceil(l / 2), y, l, a, C.scheda, C.bordo, g);
        const icona = i.tipo === 'colpo' ? aspettoDi(n.tipo).modo : i.tipo === 'carica' ? 'carica' : 'altro';
        pezzi.add(this.scena.add.image(-Math.ceil(l / 2) + 5, y + Math.floor(a / 2) - 6, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0));
        righe.forEach(([t, colore], r) => su(-Math.ceil(l / 2) + 23, y + 3 + r * 14, t, colore));
      }
      if (mirato) {                           // quattro angoli attorno al bersaglio
        const m = this.pulsa ? 24 : 26;
        g.fillStyle(C.bordoVivo);
        for (const sx of [-1, 1]) for (const [yy, d] of [[-50, 1], [4, -1]]) {
          g.fillRect(sx < 0 ? -m : m - 8, yy, 8, 2);
          g.fillRect(sx < 0 ? -m : m - 2, d > 0 ? yy : yy - 6, 2, 8);
        }
      }
      c.setAlpha(mirando && !mirato ? 0.45 : 1);

      // Stati, sotto ai piedi
      const stati = [];
      if (u.marchiato) stati.push([p.t('stati.marchiato'), 0x8e2f2a]);
      if (u.sbilanciato) stati.push([p.t('stati.sbilanciato'), 0x2f5fae]);
      if (u.fuoco) stati.push([p.t('stati.fuoco', { turni: u.fuoco }), 0xb0561c]);
      if (u.inCarica) stati.push([p.t('stati.carico'), 0x7a3f86]);
      let x = -Math.floor(stati.reduce((t, s) => t + this.larga(s[0]) + 10, -2) / 2);
      for (const [t, colore] of stati) {
        const l = this.larga(t) + 8;
        this.scheda(x, 8, l, 15, colore, 0x14111c, g);
        su(x + 4, 11, t, C.testo);
        x += l + 2;
      }
    }
    for (const id of [...this.targhe.keys()]) if (!p.stato.nemici.some(n => n.id === id)) {
      const t = this.targhe.get(id);
      t.c.destroy(); t.z.destroy();
      this.targhe.delete(id);
    }
  }
  segui() {
    for (const [id, t] of this.targhe) {
      const a = this.scena.attori.get(id);
      if (!a) continue;
      t.c.setPosition(Math.round(a.x), Math.round(a.y));
      t.z.setPosition(a.x, a.y + 8);
    }
  }

  // Numeri che saltano fuori a ogni colpo
  numero(a, testo, colore, grande) {
    const scala = grande ? 3 : 2, x = Math.round(a.x), y = Math.round(a.y - a.a.piedi[1] - (a.eroe ? 14 : 48));
    const c = this.scena.add.container(x, y).setDepth(PIANI.scritte + 5);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) c.add(this.scritta(dx * scala, dy * scala, testo, 0x14111c, scala).setOrigin(0.5));
    c.add(this.scritta(0, 0, testo, colore, scala).setOrigin(0.5));
    this.scena.muovi(c, { y: y - 16 }, 260).then(() => this.scena.pausa(300)).then(() => c.destroy());
  }

  // --- Fine dello scontro ----------------------------------------------
  fine(vinto) {
    this.esito = { vinto };
    this.tastoFine = this.zona(0, 0, 180, 40, () => {
      this.tastoFine.destroy();
      this.tastoFine = null;
      this.esito = null;
      this.partita.nuova();
    });
    this.disponi();
  }
  disegnaFine() {
    const p = this.partita, C = ASPETTO.colori, [x, y] = this.scena.formato.fine;
    this.scheda(x, y, 260, 136, C.fondo, C.bordoVivo, this.fondo, 2);
    const centro = (t, yy, c, s = 1) => this.testo(x + 130 - Math.floor(this.larga(t) * s / 2), y + yy, t, c, s);
    centro(p.t(this.esito.vinto ? 'grafica.vinto' : 'grafica.perso'), 16, this.esito.vinto ? C.oro : C.male, 2);
    centro(p.t('grafica.durata', { round: R.roundTotali(p.stato) }), 52, C.tenue);
    this.scheda(x + 40, y + 84, 180, 40, C.scheda, C.bordoVivo);
    centro(p.t('grafica.ancora'), 98, C.testo);
  }
}
