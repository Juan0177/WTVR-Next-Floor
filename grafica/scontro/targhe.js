/* TARGHE: ciò che sta attaccato a chi è in scena. Sopra ai nemici nome e vita, o che cosa farebbe loro la mossa scelta; sotto ai piedi una striscia sola di stati, che non copre nessuno.
   Gli stati che non ci stanno diventano "+3": l'elenco intero, con che cosa vogliono dire, è nel foglio della legenda quando si passa sul nemico o lo si tocca.
   Uno stato nuovo va in stati.js, non qui. Sopra ai personaggi, i loro. */
const ESITI = { rompe: 'scudoRompe', critico: 'scudoCritico', regge: 'scudoRegge', cade: 'cadeColpo', rinasce: 'siCurera', immune: 'immune' };   // come si dice R.esitoColpo
const BARRA_NEMICO = 13;                      // altezza della barra dei nemici: ci sta dentro il numero
const SCUDO = { alta: 5, bordo: 2 };   // la barra dello scudo, attaccata sotto a quella della vita: ha un bordo più spesso, perché si stacchi dallo sfondo
const { striscia: STRISCIA, scritta: SCRITTA } = ASPETTO.sopraEroi;
Object.assign(Pannello.prototype, {
  // --- Targhe: intenzione, vita e stati, attaccati allo sprite ----------
  targa(id) {
    if (this.targhe.has(id)) return this.targhe.get(id);
    const g = this.scena.add.graphics(), pezzi = this.scena.add.container(0, 0);
    const c = this.scena.add.container(0, 0, [g, pezzi]).setDepth(PIANI.scritte);
    const z = this.scena.add.zone(0, 0, 100, 122).setOrigin(0.5, 1).setDepth(PIANI.scritte).setInteractive({ useHandCursor: true });
    z.on('pointerdown', dito => this.partita.toccaUnita(this.sotto(dito, id)));
    for (const mossa of ['pointerover', 'pointermove']) z.on(mossa, dito => { if (!dito.wasTouch) this.punta(this.sotto(dito, id)); });
    z.on('pointerout', dito => { if (!dito.wasTouch) this.punta(null); });
    const t = { c, g, pezzi, z };
    this.targhe.set(id, t);
    return t;
  },
  // Chi si voleva toccare dove più personaggi si coprono: prima chi può ricevere la mossa scelta, poi il corpo più vicino al dito, poi chi sta davanti. sopra: chi ha preso il tocco
  sotto({ worldX: x, worldY: y }, sopra) {
    const { scelta, stato } = this.partita, validi = new Set(scelta ? R.bersagliValidi(stato, scelta).map(u => u.id) : []);
    const lontano = ({ x: ax, y: ay, a }) => Math.max(0, Math.abs(x - ax) - a.fianco) + Math.max(0, y - ay, ay - a.piedi[1] - y);
    const presi = [...this.targhe].filter(([id, { z }]) => z.input?.enabled && this.scena.attori.has(id) && z.getBounds().contains(x, y)).map(([id]) => ({ id, attore: this.scena.attori.get(id) }));
    presi.sort((p, q) => validi.has(q.id) - validi.has(p.id) || lontano(p.attore) - lontano(q.attore) || q.attore.y - p.attore.y);
    return presi[0]?.id ?? sopra;
  },
  disegnaTarghe() {
    this.postiStati.clear();
    const p = this.partita, inGioco = ['avanza', 'azione', 'parata'].includes(p.stato.fase), posti = [], presi = [], mirando = !!p.mostrata && (p.mioTurno || p.staMirando);
    for (const n of [...p.stato.nemici, ...p.stato.eroi]) {
      const u = p.vista.get(n.id), attore = this.scena.attori.get(n.id), t = this.targa(n.id), visibile = !!attore && u.pv > 0 && inGioco;
      t.c.setVisible(visibile);
      t.z.setActive(visibile).setVisible(visibile);
      if (t.z.input) t.z.input.enabled = visibile;
      t.g.clear();
      t.pezzi.removeAll(true);
      attore?.proteggi(visibile && !attore.eroe && (u.scudo > 0 || !!u.chi));
      attore?.inPosa(visibile && !attore.eroe && u.posa > 0);
      if (!visibile) continue;
      const su = (x, y, testo, colore) => { const o = this.scritta(x, y, testo, colore); t.pezzi.add(o); return o; };
      const alta = attore.a.piedi[1];
      t.z.setSize(attore.a.fianco * 2 + 40, alta + (attore.eroe ? 20 : 54 + BARRA_NEMICO));
      if (attore.eroe) { const scritte = this.targaEroe(u, t, su, alta, attore.casa.x); if (p.pozzo) presi.push(...scritte.map(([x, y, l, a]) => [x, attore.casa.y + y, l, a])); }
      else posti.push({ n, u, t, su, attore, alta });
    }
    // Prima vita e stati di tutti, poi le intenzioni: ognuna cerca un posto libero sopra al suo nemico, i boss per primi perché le loro sono le più grandi, cominciando da quello contro il bordo
    presi.push(...posti.map(q => (q.targa = this.targaNemico(q, mirando))));
    for (const r of [...(this.scena.formato.cima ? [] : this.inVista().map(e => e.posto)), !this.scena.formato.legenda.inBasso && this.legenda.riquadro, this.guida.riquadro]) if (r) { const [x, y, l, a] = r, [ix, iy] = this.scena.formato.inquadra, { nemici } = ASPETTO.inquadratura; presi.push([x + ix + nemici, y + iy, l, a]); }
    const lunga = q => p.previsioni[q.n.id]?.perfora && p.previsioni[q.n.id].colpi.length > 3;   // un colpo che ne attraversa tanti è il più largo da scrivere: sceglie per primo
    this.postiIntento.clear();
    if (!p.occupato || this.guida.attende) for (const q of posti.sort((a, b) => !!lunga(b) - !!lunga(a) || !!D.nemici[b.u.tipo].capo - !!D.nemici[a.u.tipo].capo || (D.nemici[a.u.tipo].capo ? b.attore.casa.x - a.attore.casa.x : b.attore.casa.y - a.attore.casa.y))) if (q.n.pv > 0) this.intento(q, presi);
    for (const [id, t] of this.targhe) if (!R.unita(p.stato, id)) { t.c.setVisible(false); t.z.setActive(false).setVisible(false); if (t.z.input) t.z.input.enabled = false; }   // chi si è seduto a guardare
    for (const id of [...this.targhe.keys()]) if (!p.vista.has(id)) {
      const t = this.targhe.get(id);
      t.c.destroy(); t.z.destroy();
      this.targhe.delete(id);
    }
  },
  // Quattro angoli attorno a chi si può scegliere. scelto: chi è già indicato, che ha anche una freccia sopra ai piedi del nome
  angoli(g, alta, largo, scelto = true) {
    const m = largo + (this.pulsa && scelto ? 7 : 9), s = scelto ? 3 : 1;
    g.fillStyle(scelto ? ASPETTO.colori.bordoVivo : ASPETTO.colori.tenue);
    for (const sx of [-1, 1]) for (const [yy, d] of [[-alta - 5, 1], [4, -1]]) {
      g.fillRect(sx < 0 ? -m : m - 8, d > 0 ? yy : yy + 2 - s, 8, s);
      g.fillRect(sx < 0 ? -m : m - s, d > 0 ? yy : yy - 6, s, 8);
    }
  },
  // Una freccia con il numero di posti: verso destra chi indietreggia sulla barra dei turni, verso sinistra chi avanza
  largaFreccia({ posti }) { return 12 + this.larga(String(posti)); },
  freccia(g, su, x, y, { verso, posti }) {
    const C = ASPETTO.colori, colore = !posti ? C.tenue : verso > 0 ? C.male : C.bene;
    g.fillStyle(colore);
    for (const [dx, dy, l, a] of [[0, 3, 5, 3], [5, 0, 1, 9], [6, 1, 1, 7], [7, 2, 1, 5], [8, 3, 1, 3], [9, 4, 1, 1]]) g.fillRect(verso > 0 ? x + dx : x + 10 - dx - l, y + dy, l, a);
    su(x + 12, y, String(posti), colore);
  },
  // Gli stati sopra alla testa di un personaggio, in strisce non più larghe dello spazio fino al vicino: [[{ icona, numero, l }]]. Il numero solo se è più di uno
  strisceEroe(u, senzaColpo = false) {
    const p = this.partita, righe = [];
    let l = Infinity;
    for (const [id, n] of Stati.eroe(u, this.sfidato(u.id), p.vista, p.spinta)) {
      if (id === 'trafitto' && senzaColpo) continue;
      const { icona, conta } = ASPETTO.stati.eroi[id], i = { icona, numero: n % 1 ? p.cifra(n) : n > 1 || conta ? String(n) : '' };
      i.l = 14 + (i.numero ? this.larga(i.numero) + 1 : 0);
      if (l + i.l > ASPETTO.strisciaStati) { righe.push([]); l = 4; }
      righe.at(-1).push(i);
      l += i.l;
    }
    return righe;
  },
  // Fin dove può scendere il foglio della legenda: dove comincia la scritta più alta sopra a un personaggio, contando il suo posto anche quando non c'è.
  // Così il foglio cambia misura solo quando cambiano gli stati, e non a ogni passaggio del mouse su una mossa
  cimaEroi() {
    const alti = [...this.partita.vista.values()].filter(u => u.lato === 'eroi' && u.pv > 0 && this.scena.attori.has(u.id)).map(u => {
      const { casa, a } = this.scena.attori.get(u.id);
      return casa.y - a.piedi[1] - 6 - this.strisceEroe(u).length * STRISCIA - SCRITTA;
    });
    return Math.min(...alti) - this.scena.formato.inquadra[1];
  },
  targaEroe(u, { g, pezzi }, su, alta, X) {   // X: dove sta, perché la targa non esca dallo schermo
    const p = this.partita, C = ASPETTO.colori, aiuto = p.aiuti().get(u.id), mosso = p.spostamenti().get(u.id), [da, fino] = this.bordi();
    if (aiuto?.mirabile || this.puntato === u.id) this.angoli(g, alta, 17, p.indicato?.() === u.id);
    const strisce = this.strisceEroe(u, this.scena.formato.cima && (aiuto || p.inPericolo.has(u.id)));   // in verticale lo spazio sopra alla testa è poco: basta sapere che può cadere, o che cosa cambia la mossa scelta
    strisce.forEach((r, k) => {               // la prima in alto, l'ultima attaccata alla testa
      const l = r.reduce((t, i) => t + i.l, 4), y = -alta - 4 - (strisce.length - k) * STRISCIA;
      let x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X;
      this.scheda(x, y, l, STRISCIA, C.fondo, C.bordo, g);
      for (const { icona, numero, l: li } of r) { pezzi.add(this.scena.add.image(x + 2, y + 2, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0)); su(x + 16, y + 4, numero, C.testo); x += li; }
    });
    const cima = -alta - 6 - strisce.length * STRISCIA;   // dove finisce la targa con ciò che sta per succedergli
    const testo = (p.stato.eroi.length > 4 && aiuto?.breve) || aiuto?.testo || (mosso || this.scena.formato.cima ? '' : p.inPericolo.has(u.id) && !p.occupato ? p.t('stati.rischio') : '');   // in verticale qui sopra ci sono gli stati dei nemici: che può cadere lo dice la sua scheda, che lampeggia
    if (!testo && !mosso) return [];
    const lt = testo ? this.larga(testo) : 0, stacco = testo && mosso ? 5 : 0, l = lt + stacco + (mosso ? this.largaFreccia(mosso) : 0) + 10, x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X, buono = mosso || (aiuto && !aiuto.male);
    this.scheda(x, cima - SCRITTA, l, SCRITTA, buono ? C.fatta : C.pericolo, buono ? C.bene : C.male, g);
    if (testo) su(x + 5, cima - 13, testo, buono ? C.bene : C.testo);
    if (mosso) this.freccia(g, su, x + 5 + lt + stacco, cima - 13, mosso);
    return [[X + x, cima - SCRITTA, l, SCRITTA]];       // dove sta la scritta, contando dai piedi: nel Pozzo, in verticale, le intenzioni la lasciano libera
  },
  // Attorno a un boss con quattro aiutanti non c'è posto per tutti i riquadri: chi colpisce uno solo lo dice al posto del nome
  inBreve(n) {
    const p = this.partita, i = p.previsioni[n.id];
    return this.affollato(n) && i?.tipo === 'colpo' && !i.tutti && !i.nascosta && !i.perfora ? { testo: `${n.lettera || ''} −${p.cifra(i.danno)} ${p.nome(i.bersaglio)}`.trim(), cade: i.cade && !p.vitaNascosta(i.bersaglio) } : null;
  },
  affollato(n) { return R.vivi(this.partita.stato.nemici).length > 4 && !D.nemici[n.tipo].capo; },
  // Restituisce il riquadro occupato da nome e vita, in punti della stanza
  targaNemico({ n, u, t: { c, g, pezzi }, su, attore, alta }, mirando) {
    const p = this.partita, C = ASPETTO.colori, mirato = p.bersagli().includes(n.id), esito = mirato && R.esitoColpo(p.stato, p.mostrata, n);
    const previsto = !mirato ? 0 : R[esito ? 'dannoIntero' : 'dannoPrevisto'](p.stato, p.mostrata, n), passa = esito ? R.passaSotto(p.stato, p.mostrata, n) : 0, premi = mirato ? R.premioPrevisto(p.stato, p.mostrata, p.prendeTutti(p.mostrata) || !['nemico', undefined].includes(D.ulti[p.mostrata]?.bersaglio) ? R.vivi(p.stato.nemici) : [n]) : [], premio = premi.find(x => x.id === n.id), perde = (passa || (['regge', 'critico', 'immune'].includes(esito) ? 0 : Math.max(0, previsto - (n.scudo || 0)))) + (premio?.danno || 0);   // premi: rispettare la regola di un boss gli toglie altra vita. contro uno scudo conta tutta la mossa, o quello che ci passa sotto
    const { barre, rinasce } = D.nemici[u.tipo], stretti = R.vivi(p.stato.nemici).length > 1;   // con altri accanto le scritte sopra alla vita sono più corte
    let y = -alta - 11 - BARRA_NEMICO;
    this.barra(g, -36, y, 72, BARRA_NEMICO, u.pv / u.pvMax, furioso(u) ? C.vitaBassa : C.vita);
    const sotto = u.scudo ? this.barraScudo(g, -36, y + BARRA_NEMICO, 72, u.scudo / Math.max(u.scudo, R.scudoMassimo(p.stato, u))) : 0;
    if (mirato) {                             // la parte di vita che si perderebbe
      const dopo = Math.max(0, u.pv - perde) / u.pvMax, da = Math.round(72 * dopo), a = Math.round(72 * u.pv / u.pvMax);
      g.fillStyle(this.pulsa ? C.vitaVuota : C.vitaBassa); g.fillRect(-36 + da, y, a - da, BARRA_NEMICO);
    }
    if (rinasce && R.rinasceAncora(u)) { g.fillStyle(C.oro); g.fillRect(-36 + Math.round(72 * R.sogliaRinascita(u)), y - 1, 1, BARRA_NEMICO + 2); }   // sotto a questa tacca si cura
    const dopo = Math.max(0, ((!u.scala && barre) || 1) - u.barra), lungo = Math.floor((72 - 3 * (dopo - 1)) / dopo);   // quante barre ci sono dopo questa: un pezzo per ognuna. Un guardiano richiamato ha solo questa
    if (dopo) y -= 4;
    for (let i = 0; i < dopo; i++) this.barra(g, -36 + i * (lungo + 3), y, i < dopo - 1 ? lungo : 72 - i * (lungo + 3), 2, 1, C.vita);
    this.vitaSuBarra(su, dopo ? y + 4 : y, u.pv);
    const breve = !mirato && !p.occupato && p.maledira !== n.id && this.inBreve(n);
    const muore = mirato && (premio?.cade || !esito && perde >= u.pv && !dopo) && !(rinasce && R.rinasceAncora(u));   // questa mossa lo finisce
    const vita = mirato ? this.danno(n, { esito, previsto, passa, breve: stretti, muore }) : p.maledira === n.id ? p.t('ui.saraMaledetto') : breve ? breve.testo : p.nome(n.id);
    const mosso = p.spostamenti().get(n.id), lt = this.larga(vita) + 8 + (premi.length ? 15 : 0), lv = lt + (mosso ? this.largaFreccia(mosso) + 3 : 0), [da, fino] = this.bordi(), scelto = mirato && p.indicato() === n.id;
    const infrange = mirato && p.infrange(p.mostrata, n.id).length > 0;   // colpire proprio lui è vietato
    const xv = Math.max(da, Math.min(fino - lv, attore.casa.x - Math.ceil(lv / 2))) - attore.casa.x;   // il nome non esce mai dallo schermo
    y -= 16;
    if (scelto) { g.fillStyle(C.bordoVivo); g.fillRect(xv - 1, y - 1, lv + 2, 16); }
    g.fillStyle(infrange || breve?.cade ? C.pericolo : muore ? C.fatta : C.fondo); g.fillRect(xv, y, lv, 14);
    su(xv + 4, y + 2, vita, ['regge', 'rinasce', 'immune'].includes(esito) ? C.male : muore ? C.bene : mirato || p.maledira === n.id ? C.oro : breve && !breve.cade ? C.male : C.testo);
    if (premi.length) pezzi.add(this.scena.add.image(xv + lt - 17, y, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf('regola')).setOrigin(0));   // la corona: così si prende il premio della regola
    if (mosso) this.freccia(g, su, xv + lt, y + 2, mosso);
    if (mirato || this.puntato === n.id) this.angoli(g, alta - (sotto && 5), attore.a.fianco, scelto);   // gli angoli cominciano sotto allo scudo
    c.setAlpha(mirando && !mirato && p.maledira !== n.id ? 0.45 : 1);

    this.statiNemico(u, { g, pezzi }, su, attore, [da, fino]);
    const x = Math.min(xv, -38);
    return [attore.casa.x + x, attore.casa.y + y, Math.max(xv + lv, 38) - x, 18 + BARRA_NEMICO + sotto];
  },
  // La vita si legge sulla barra, con un bordo scuro che la stacca da ogni colore. Il bordo riempie i vuoti, quindi attorno al punto delle migliaia c'è un po' di spazio in più: 1.000.000 e 100.000 si distinguono a colpo d'occhio
  vitaSuBarra(su, y, vita) {
    const conta = t => { const pezzi = t.split(/(\D)/); return { pezzi, largo: pezzi.reduce((t, x) => t + this.larga(x), pezzi.length - 1) }; }, intera = conta(this.partita.cifra(vita)), { pezzi, largo } = intera.largo > 72 ? conta(this.partita.breve(vita)) : intera;   // 72: quanto è lunga la barra. Dai cento milioni in su, contro un'ombra affrontata più volte insieme, si scrive corta
    let x = -Math.floor(largo / 2);
    const messi = pezzi.map(t => { const q = [x, t]; x += this.larga(t) + 1; return q; });
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const [X, t] of messi) su(X + dx, y + 1 + dy, t, 0x14111c);
    for (const [X, t] of messi) su(X, y + 1, t, ASPETTO.colori.testo);
  },
  // La barra dello scudo, di un nemico o di un personaggio. l: quanto è lunga da intera; parte: quanta ne resta. su: dove finisce la barra della vita. lato: il bordo ai lati, più sottile dove la scheda è stretta. Restituisce quanto spazio prende
  barraScudo(g, x, su, l, parte, lato = SCUDO.bordo) {
    const { alta, bordo } = SCUDO, tutta = alta + bordo * 2;
    g.fillStyle(0x14111c); g.fillRect(x - Math.min(lato, bordo), su, l + Math.min(lato, bordo) * 2, tutta);
    g.fillStyle(ASPETTO.colori.spento); g.fillRect(x, su + bordo, l, alta);
    g.fillStyle(ASPETTO.colori.scudo); g.fillRect(x, su + bordo, Math.max(2, Math.round(l * parte)), alta);
    return tutta;
  },
  // Che cosa farebbe la mossa scelta a questo nemico, più corto se ne ha altri accanto
  danno(n, { esito, previsto, passa, breve, muore }) {
    const p = this.partita, mossa = mossaDi(p.mostrata), T = TESTI[p.lingua].ui;
    if (!mossa.molt && !mossa.conto) return p.t('stati.braci', { braci: R.braciDopo(p.stato, p.mostrata, n) });
    if (passa && esito === 'regge') return p.t('ui.scudoPassa', { passa });
    if (esito) return p.t(`ui.${ESITI[esito]}${breve && T[ESITI[esito] + 'Breve'] ? 'Breve' : ''}`, { danno: previsto, scudo: n.scudo });
    return p.t('grafica.scontro.' + (muore ? 'ko' : R.rimbalzo(p.stato, p.mostrata, [n]).length ? 'schegge' : 'danno'), { danno: previsto });
  },
  // Quanto può essere larga la striscia sotto a un nemico: lo spazio fino al vicino. In verticale sono sfalsati, e ce n'è di più
  largaStati(u) {
    const vivi = R.vivi(this.partita.stato.nemici), capi = vivi.filter(x => D.nemici[x.tipo].capo).length, inAlto = this.scena.formato.cima;
    if (this.affollato(u) && !inAlto) return 56;
    if (vivi.length > 3 || (vivi.length > 2 && capi > 1)) return inAlto ? 86 : 74;
    if (vivi.length === 2 && capi === 1 && !inAlto) return 104;   // un boss e chi gli resta accanto: stanno vicini quanto in tre
    return vivi.length > 2 ? (inAlto ? 104 : 100) : inAlto || capi > 1 ? 132 : D.nemici[u.tipo].capo ? 200 : 126;
  },
  // Quali stati si scrivono in quello spazio: prima ciò che è cambiato durante lo scontro, poi com'è fatto lui. { voci, altri: quanti restano fuori }
  scegliStati(u, massimo) {
    const p = this.partita, tutti = Stati.nemico(u, p.vista).map(([id, x]) => { const numero = /^\d{5,}$/.test(x) ? p.breve(+x).replace(/\s/, '') : x.replace('.', TESTI[p.lingua].decimale); return { id, icona: ASPETTO.stati.nemici[id].icona, numero, l: 15 + (numero ? this.larga(numero) + 2 : 0) }; });
    tutti.sort((a, b) => Stati.fisso(a.id) - Stati.fisso(b.id));   // l'ordine di stati.js resta, dentro ai due gruppi
    const conto = n => (n ? this.larga('+' + n) + 4 : 0), tutta = tutti.reduce((t, s) => t + s.l, 4);
    if (tutta <= massimo) return { voci: tutti, altri: 0, l: tutta };
    const voci = [];                          // non ci stanno tutti: si salta chi è troppo largo e si prova con chi viene dopo, lasciando il posto al conto
    let l = 4;
    for (const s of tutti) if (l + s.l + conto(tutti.length - voci.length - 1) <= massimo) { voci.push(s); l += s.l; }
    return { voci, altri: tutti.length - voci.length, l: l + conto(tutti.length - voci.length) };
  },
  statiNemico(u, { g, pezzi }, su, attore, [da, fino]) {
    const C = ASPETTO.colori, { inquadra: [, iy], scena } = this.scena.formato, { voci, altri, l } = this.scegliStati(u, this.largaStati(u));
    if (!voci.length && !altri) return;
    const giu = Math.min(8, iy + scena - 19 - attore.casa.y), X = attore.casa.x;   // non finisce sotto al messaggio
    let x = Math.max(da, Math.min(fino - l, X - Math.floor(l / 2))) - X;         // e non esce dallo schermo
    this.postiStati.set(u.id, [X + x, attore.casa.y + giu, l, 17]);
    this.scheda(x, giu, l, 17, C.fondo, this.puntato === u.id ? C.testo : C.bordo, g);
    x += 2;
    for (const { icona, numero, l: li } of voci) {
      pezzi.add(this.scena.add.image(x, giu + 2, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0));
      if (numero) su(x + 14, giu + 4, numero, C.testo);
      x += li;
    }
    if (altri) su(x + 2, giu + 4, '+' + altri, C.oro);
  },
  // Da dove a dove si può scrivere nella stanza, anche quando l'inquadratura si sposta verso chi agisce
  bordi() {
    const { inquadra: [x], largo } = this.scena.formato, { eroi, nemici } = ASPETTO.inquadratura;
    return [x + nemici + 3, x + largo + eroi - 3];
  },
  segui() {
    for (const [id, t] of this.targhe) {
      const a = this.scena.attori.get(id);
      if (!a) continue;
      t.c.setPosition(Math.round(a.x), Math.round(a.y + a.quota)).setAlpha(this.scena.regia.muto ? 0 : 1);   // durante la scena di una ulti nomi e barre si tolgono
      t.z.setPosition(a.x, a.y + 8);
    }
  },
});
