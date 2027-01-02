/* TARGHE: ciò che sta attaccato a chi è in scena. Sopra ai nemici nome e vita, o che cosa farebbe loro la mossa scelta; sotto ai piedi una striscia sola di stati, che non copre nessuno.
   Gli stati che non ci stanno diventano "+3": l'elenco intero, con che cosa vogliono dire, è nel foglio della legenda quando si passa sul nemico o lo si tocca.
   Uno stato nuovo va in stati.js, non qui. Sopra ai personaggi, i loro. */
const ESITI = { rompe: 'scudoRompe', critico: 'scudoCritico', regge: 'scudoRegge', cade: 'cadeColpo', rinasce: 'siCurera', immune: 'immune' };   // come si dice R.esitoColpo
const BARRA_NEMICO = 13;                      // altezza della barra dei nemici: ci sta dentro il numero
const LARGA_NEMICO = 72, RUOLO = 14;          // quanto è larga, e quanto ne prende a sinistra l'icona del ruolo per chi ne ha uno: così si legge sempre, anche in cinque
const SCUDO = { alta: 5, bordo: 2 };   // la barra dello scudo, attaccata sotto a quella della vita: ha un bordo più spesso, perché si stacchi dallo sfondo
const { striscia: STRISCIA, scritta: SCRITTA } = ASPETTO.sopraEroi;
// In verticale i nemici stanno sopra alla squadra, e tra gli uni e gli altri c'è poco: ogni personaggio ha al massimo queste strisce, e il loro posto resta suo anche quando non ne ha
const STRISCE_IN_PIEDI = 2, STATI_CORTI = 56;   // STATI_CORTI: quanto è larga la striscia di un nemico dove non c'è posto
// Di quanto si sposta ogni nome, { x, y, l } da sinistra a destra, perché non copra quello accanto. Al massimo SCOSTA, e mai fuori dallo schermo
const SCOSTA = 24;
function scostaNomi(nomi, da, fino) {
  const s = nomi.map(() => 0), aSinistra = i => Math.max(0, Math.min(SCOSTA + s[i], nomi[i].x + s[i] - da)), aDestra = i => Math.max(0, Math.min(SCOSTA - s[i], fino - nomi[i].x - nomi[i].l - s[i]));
  for (let giro = 0; giro < 12; giro++) for (let i = 0; i < nomi.length; i++) for (let k = i + 1; k < nomi.length; k++) {
    const a = nomi[i], b = nomi[k], sopra = a.x + s[i] + a.l + 2 - b.x - s[k];
    if (sopra <= 0 || Math.abs(a.y - b.y) >= 15) continue;
    const sx = Math.min(aSinistra(i), Math.max(Math.ceil(sopra / 2), sopra - aDestra(k)));
    s[i] -= sx; s[k] += Math.min(aDestra(k), sopra - sx);
  }
  return s;
}
// Di quanto si alza ogni targa, perché la sua barra non copra il nome di chi le sta davanti. { nome: [x, y, l], barra: [x, y, l, a] } di ognuno. Al massimo ALZA
const ALZA = 26;
function alzaTarghe(targhe) {
  const su = targhe.map(() => 0);
  for (let giro = 0; giro < 3; giro++) targhe.forEach(({ nome: [x, y, l] }, i) => targhe.forEach(({ barra: [bx, by, bl, ba] }, k) => {
    const alto = y - su[i], cima = by - su[k];
    if (i !== k && x < bx + bl && bx < x + l && cima < alto + 14 && alto < cima + ba && cima < alto + 7) su[k] = Math.min(ALZA, su[k] + cima + ba + 1 - alto);
  }));
  return su;
}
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
    const p = this.partita, inGioco = ['avanza', 'azione', 'parata', 'paga'].includes(p.stato.fase), posti = [], presi = [], eroi = [], mirando = !!p.mostrata && (p.mioTurno || p.staMirando), provoca = mirando && p.provocato(p.mostrata);   // provoca: chi costringe la mossa scelta su di sé. Gli altri si spengono
    const registri = [...p.vista.values()].filter(u => u.scritti?.length && u.pv > 0);   // chi tiene un registro, e i nomi che ci sono dentro
    for (const n of [...p.stato.nemici, ...p.stato.eroi]) {
      const u = p.vista.get(n.id), attore = this.scena.attori.get(n.id), t = this.targa(n.id), visibile = !!attore && !attore.svanito && u.pv > 0 && inGioco;
      t.c.setVisible(visibile);
      t.z.setActive(visibile).setVisible(visibile);
      if (t.z.input) t.z.input.enabled = visibile;
      t.g.clear();
      t.pezzi.removeAll(true);
      attore?.proteggi(visibile && !attore.eroe && (u.scudo > 0 || !!u.chi), !!u.dono);
      attore?.spento(visibile && !attore.eroe && !!provoca && n.id !== provoca.id);
      attore?.inPosa(visibile && !attore.eroe && u.posa > 0);
      attore?.tieneSu?.(visibile && !attore.eroe && !!u.regge);   // le braccia in alto (fondamenta.js)
      if (attore?.eroe) attore.scritto(visibile && registri.some(n => n.scritti.includes(u.id)), Math.max(0, ...registri.map(n => n.errori || 0)));
      if (!visibile) continue;
      const su = (x, y, testo, colore) => { const o = this.scritta(x, y, testo, colore); t.pezzi.add(o); return o; };
      const alta = attore.a.alta ?? attore.a.targa ?? attore.a.piedi[1];   // alta: il foglio è vuoto sopra la testa. targa: per chi è così alto che il nome finirebbe sotto ai comandi
      t.z.setSize(attore.a.fianco * 2 + 40, alta + (attore.eroe ? 20 : 54 + BARRA_NEMICO));
      if (attore.eroe) { const strisce = [], scritte = this.targaEroe(u, t, su, alta, attore.casa.x, strisce); eroi.push({ u, t, su, alta, attore, scritta: scritte[0] }); presi.push(...[...(this.scena.formato.cima ? [] : strisce), ...(p.pozzo ? scritte : [])].map(([x, y, l, a]) => [x, attore.casa.y + y, l, a])); }
      else posti.push({ n, u, t, su, attore, alta });
    }
    // Prima vita e stati di tutti, poi le intenzioni: ognuna cerca un posto libero sopra al suo nemico, i boss per primi perché le loro sono le più grandi, cominciando da quello contro il bordo
    const alzi = alzaTarghe(posti.map(q => this.ingombro(q)));
    posti.forEach((q, i) => { q.alzo = alzi[i]; q.t.z.setSize(q.t.z.width, q.t.z.height + q.alzo); });
    for (const q of posti) q.nome = this.targaNemico(q, mirando);
    this.disponiNomi(posti);
    this.disponiStati(posti);
    presi.push(...posti.map(q => q.targa));
    if (!this.scena.formato.cima) this.scostaScritte(eroi, posti.map(q => q.targa));
    this.nomiAdesso = posti.map(q => q.targa);   // li scansa il danno totale
    for (const r of [...(this.scena.formato.cima ? [] : this.inVista().map(e => e.posto)), !this.scena.formato.legenda.inBasso && this.legenda.riquadro, this.guida.riquadro, this.partita.cartellone?.riquadro]) if (r) { const [x, y, l, a] = r, [ix, iy] = this.scena.formato.inquadra, { nemici } = ASPETTO.inquadratura; presi.push([x + ix + nemici, y + iy, l, a]); }
    const lunga = q => p.previsioni[q.n.id]?.perfora && p.previsioni[q.n.id].colpi.length > 3;   // un colpo che ne attraversa tanti è il più largo da scrivere: sceglie per primo
    this.postiIntento.clear();
    if (!p.occupato || this.guida.attende) this.disponiIntenti(posti.sort((a, b) => !!lunga(b) - !!lunga(a) || !!D.nemici[b.u.tipo].capo - !!D.nemici[a.u.tipo].capo || (D.nemici[a.u.tipo].capo ? b.attore.casa.x - a.attore.casa.x : b.attore.casa.y - a.attore.casa.y)).filter(q => q.n.pv > 0), presi);
    for (const [id, t] of this.targhe) if (!R.unita(p.stato, id)) { t.c.setVisible(false); t.z.setActive(false).setVisible(false); if (t.z.input) t.z.input.enabled = false; }   // chi si è seduto a guardare
    for (const id of [...this.targhe.keys()]) if (!p.vista.has(id)) {
      const t = this.targhe.get(id);
      t.c.destroy(); t.z.destroy();
      this.targhe.delete(id);
    }
  },
  // Ciò che sta per succedere a un personaggio si sposta verso sinistra, se no finisce sotto al nome del nemico davanti o sulla scritta di chi ha accanto. Al massimo LATO: più in là non si capisce di chi è
  scostaScritte(eroi, targhe) {
    const LATO = 44, presi = targhe.filter(Boolean).map(r => [...r]);
    for (const { u, t, su, alta, attore: { casa }, scritta } of eroi.filter(q => q.scritta).sort((a, b) => b.attore.casa.x - a.attore.casa.x)) {
      const [X, Y, l, a] = [scritta[0], casa.y + scritta[1], scritta[2], scritta[3]], [da] = this.bordi();
      let x = X;
      for (let giro = 0; giro < 3; giro++) for (const [px, py, pl, pa] of presi) if (x < px + pl && px < x + l && Y < py + pa && py < Y + a) x = px - l - 1;
      if (x !== X && X - x <= LATO && x >= da) {
        t.g.clear(); t.pezzi.removeAll(true);
        this.scosta = x - X;
        try { this.targaEroe(u, t, su, alta, casa.x); } finally { this.scosta = 0; }
      } else x = X;
      presi.push([x, Y, l, a]);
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
  // Gli stati sopra alla testa di un personaggio, in strisce non più larghe dello spazio fino al vicino: [[{ icona, numero, l }]]. Il numero solo se è più di uno.
  // massimo: quante strisce. Quelli che non ci stanno diventano "+3", e si leggono nel foglio di quel personaggio
  strisceEroe(u, senzaColpo = false, massimo = Infinity) {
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
    if (righe.length <= massimo) return righe;
    let altri = righe.splice(massimo).flat().length;
    const ultima = righe.at(-1), conto = () => this.larga('+' + altri) + 5;
    while (ultima.length && ultima.reduce((t, i) => t + i.l, 4) + conto() > ASPETTO.strisciaStati) { ultima.pop(); altri++; }
    ultima.push({ numero: '+' + altri, l: conto(), altri });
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
  targaEroe(u, { g, pezzi }, su, alta, X, posti = []) {   // X: dove sta, perché la targa non esca dallo schermo. posti: ci mette dove finiscono le strisce, perché in orizzontale le intenzioni le lascino libere
    const p = this.partita, C = ASPETTO.colori, aiuto = p.aiuti().get(u.id), mosso = p.spostamenti().get(u.id), [da, fino] = this.bordi();
    if (aiuto?.mirabile || this.puntato === u.id) this.angoli(g, alta, 17, p.indicato?.() === u.id);
    const strisce = this.strisceEroe(u, this.scena.formato.cima && (aiuto || p.inPericolo.has(u.id)), !this.scena.formato.cima ? Infinity : aiuto || mosso ? STRISCE_IN_PIEDI - 1 : STRISCE_IN_PIEDI);   // in verticale lo spazio sopra alla testa è poco: basta sapere che può cadere, o che cosa cambia la mossa scelta
    strisce.forEach((r, k) => {               // la prima in alto, l'ultima attaccata alla testa
      const l = r.reduce((t, i) => t + i.l, 4), y = -alta - 4 - (strisce.length - k) * STRISCIA;
      let x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X;
      posti.push([X + x, y, l, STRISCIA]);
      this.scheda(x, y, l, STRISCIA, C.fondo, C.bordo, g);
      for (const { icona, numero, l: li, altri } of r) if (altri) su(x + 4, y + 4, numero, C.oro); else { pezzi.add(this.scena.add.image(x + 2, y + 2, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(icona)).setOrigin(0)); su(x + 16, y + 4, numero, C.testo); x += li; }
    });
    const cima = -alta - 6 - strisce.length * STRISCIA;   // dove finisce la targa con ciò che sta per succedergli
    const testo = (p.stato.eroi.length > 4 && aiuto?.breve) || aiuto?.testo || (mosso || this.scena.formato.cima ? '' : p.inPericolo.has(u.id) && !p.occupato ? p.t('stati.rischio') : '');   // in verticale qui sopra ci sono gli stati dei nemici: che può cadere lo dice la sua scheda, che lampeggia
    if (!testo && !mosso) return [];
    const lt = testo ? this.larga(testo) : 0, stacco = testo && mosso ? 5 : 0, l = lt + stacco + (mosso ? this.largaFreccia(mosso) : 0) + 10, x = Math.max(da, Math.min(fino - l, X - Math.ceil(l / 2))) - X + (this.scosta || 0), buono = mosso || (aiuto && !aiuto.male);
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
  // Dove cadono nome e barra di un nemico se nessuno li sposta. Conta sempre il nome, anche quando al suo posto c'è il danno: così le targhe non ballano mentre si sceglie
  ingombro({ n, u, attore: { casa: { x, y } }, alta }) {
    const p = this.partita, l = this.larga(p.nome(n.id)) + 8, [da, fino] = this.bordi(), cima = y - alta - 11 - BARRA_NEMICO, { barre } = D.nemici[u.tipo], file = ((!u.scala && barre) || 1) - u.barra > 0 ? 4 : 0;
    return { nome: [Math.max(da, Math.min(fino - l, x - Math.ceil(l / 2))), cima - file - 16, l], barra: [x - 38, cima - file, LARGA_NEMICO + 4, file + BARRA_NEMICO + 1 + (u.scudo ? SCUDO.alta + SCUDO.bordo * 2 : 0)] };
  },
  // Disegna la vita. Restituisce come disegnare il nome, che aspetta di sapere dove sono gli altri: { x, y, l } in punti della stanza e disegna(scarto), che rende il riquadro occupato da nome e vita
  targaNemico({ n, u, t: { c, g, pezzi }, su, attore, alta, alzo = 0 }, mirando) {
    const p = this.partita, C = ASPETTO.colori, mirato = p.bersagli().includes(n.id), esito = mirato && R.esitoColpo(p.stato, p.mostrata, n);
    const previsto = !mirato ? 0 : R[esito ? 'dannoIntero' : 'dannoPrevisto'](p.stato, p.mostrata, n), passa = esito ? R.passaSotto(p.stato, p.mostrata, n) : 0, premi = mirato ? R.premioPrevisto(p.stato, p.mostrata, p.prendeTutti(p.mostrata) || !['nemico', undefined].includes(D.ulti[p.mostrata]?.bersaglio) ? R.vivi(p.stato.nemici) : [n]) : [], premio = premi.find(x => x.id === n.id), perde = (passa || (['regge', 'critico', 'immune'].includes(esito) ? 0 : Math.max(0, previsto - (n.scudo || 0)))) + (!premio?.cura && premio?.danno || 0), detto = premio?.cura ? 'rinasce' : esito;   // premi: rispettare la regola di un boss gli toglie altra vita. contro uno scudo conta tutta la mossa, o quello che ci passa sotto. detto: lo scudo cede, ma se poi si cura conta di più saperlo
    const { barre, rinasce } = D.nemici[u.tipo], stretti = R.vivi(p.stato.nemici).length > 1;   // con altri accanto le scritte sopra alla vita sono più corte
    const { ruolo } = D.nemici[u.tipo], bx = ruolo ? RUOLO - 36 : -36, bl = LARGA_NEMICO - 36 - bx;
    let y = -alta - 11 - BARRA_NEMICO - alzo;
    if (ruolo) {
      g.fillStyle(0x14111c); g.fillRect(-37, y - 1, RUOLO + 1, BARRA_NEMICO + 2);
      pezzi.add(this.scena.add.image(-36, y, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(ASPETTO.stati.nemici['ruolo' + ruolo[0].toUpperCase() + ruolo.slice(1)].icona)).setOrigin(0));
    }
    this.barra(g, bx, y, bl, BARRA_NEMICO, u.pv / u.pvMax, furioso(u) ? C.vitaBassa : C.vita);
    const sotto = u.scudo ? this.barraScudo(g, -36, y + BARRA_NEMICO, 72, u.scudo / Math.max(u.scudo, R.scudoMassimo(p.stato, u))) : 0;
    if (mirato) {                             // la parte di vita che si perderebbe
      const dopo = Math.max(0, u.pv - perde) / u.pvMax, da = Math.round(bl * dopo), a = Math.round(bl * u.pv / u.pvMax);
      g.fillStyle(this.pulsa ? C.vitaVuota : C.vitaBassa); g.fillRect(bx + da, y, a - da, BARRA_NEMICO);
    }
    if (rinasce && R.rinasceAncora(u)) { g.fillStyle(C.oro); g.fillRect(bx + Math.round(bl * R.sogliaRinascita(u)), y - 1, 1, BARRA_NEMICO + 2); }   // sotto a questa tacca si cura
    const dopo = Math.max(0, ((!u.scala && barre) || 1) - u.barra), lungo = Math.floor((72 - 3 * (dopo - 1)) / dopo);   // quante barre ci sono dopo questa: un pezzo per ognuna. Un guardiano richiamato ha solo questa
    if (dopo) y -= 4;
    for (let i = 0; i < dopo; i++) this.barra(g, -36 + i * (lungo + 3), y, i < dopo - 1 ? lungo : 72 - i * (lungo + 3), 2, 1, C.vita);
    this.vitaSuBarra(su, dopo ? y + 4 : y, u.pv, bx, bl, this.affollato(n));
    const breve = !mirato && !p.occupato && p.maledira !== n.id && this.inBreve(n);
    const muore = mirato && (premio?.cade || !esito && perde >= u.pv && !dopo) && !(rinasce && R.rinasceAncora(u));   // questa mossa lo finisce
    const vita = mirato ? this.danno(n, { esito: detto, previsto, passa, breve: stretti, muore }) : p.maledira === n.id ? p.t('ui.saraMaledetto') : breve ? breve.testo : p.nome(n.id);
    const mosso = p.spostamenti().get(n.id), lt = this.larga(vita) + 8 + (premi.length ? 15 : 0), lv = lt + (mosso ? this.largaFreccia(mosso) + 3 : 0), [da, fino] = this.bordi(), scelto = mirato && p.indicato() === n.id;
    const infrange = mirato && p.infrange(p.mostrata, n.id).length > 0;   // colpire proprio lui è vietato
    const xv = Math.max(da, Math.min(fino - lv, attore.casa.x - Math.ceil(lv / 2))) - attore.casa.x;   // il nome non esce mai dallo schermo
    y -= 16;
    if (mirato || this.puntato === n.id) this.angoli(g, alta - (sotto && 5), attore.a.fianco, scelto);   // gli angoli cominciano sotto allo scudo
    c.alfa = mirando && !mirato && p.maledira !== n.id ? 0.45 : 1;   // la dà segui(), a ogni fotogramma

    return { x: attore.casa.x + xv, y: attore.casa.y + y, l: lv, disegna: scarto => {
      const X = xv + scarto, x = Math.min(X, -38);
      if (scelto) { g.fillStyle(C.bordoVivo); g.fillRect(X - 1, y - 1, lv + 2, 16); }
      g.fillStyle(infrange || breve?.cade ? C.pericolo : muore ? C.fatta : C.fondo); g.fillRect(X, y, lv, 14);
      su(X + 4, y + 2, vita, ['regge', 'rinasce', 'immune'].includes(detto) ? C.male : muore ? C.bene : mirato || p.maledira === n.id ? C.oro : breve && !breve.cade ? C.male : C.testo);
      if (premi.length) pezzi.add(this.scena.add.image(X + lt - 17, y, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf('regola')).setOrigin(0));   // la corona: così si prende il premio della regola
      if (mosso) this.freccia(g, su, X + lt, y + 2, mosso);
      return [attore.casa.x + x, attore.casa.y + y, Math.max(X + lv, 38) - x, 18 + BARRA_NEMICO + sotto];
    } };
  },
  // Due nomi lunghi e vicini si scostano, uno per parte: ognuno resta comunque sopra alla sua barra
  disponiNomi(posti) {
    const [da, fino] = this.bordi(), nomi = posti.map(q => q.nome).sort((a, b) => a.x - b.x), scarti = scostaNomi(nomi, da, fino);
    const c = this.partita.cartellone;        // il tabellone della Stazione: chi gli sta a destra non ci scrive sopra
    if (c?.riquadro) { const [x, y] = c.posto, { l, a } = c.misure; nomi.forEach((n, i) => { const X = n.x + scarti[i]; if (n.y < y + a && n.y + 14 > y && X < x + l + 3 && X + n.l / 2 > x + l) scarti[i] += Math.max(0, Math.min(x + l + 3 - X, fino - n.l - X)); }); }
    for (const q of posti) q.targa = q.nome.disegna(scarti[nomi.indexOf(q.nome)]);
  },
  // La vita si legge sulla barra, con un bordo scuro che la stacca da ogni colore. Il bordo riempie i vuoti, quindi attorno al punto delle migliaia c'è un po' di spazio in più: 1.000.000 e 100.000 si distinguono a colpo d'occhio
  vitaSuBarra(su, y, vita, da = -36, l = LARGA_NEMICO, corta = false) {   // corta: in cinque le barre si coprono un po', e una cifra corta si legge lo stesso
    const conta = t => { const pezzi = t.split(/(\D)/); return { pezzi, largo: pezzi.reduce((t, x) => t + this.larga(x), pezzi.length - 1) }; }, intera = conta(this.partita.cifra(vita)), { pezzi, largo } = corta || intera.largo > l ? conta(this.partita.breve(vita)) : intera;   // l: quanto è lunga la barra. Dai cento milioni in su, contro un'ombra affrontata più volte insieme, si scrive corta
    let x = da + Math.floor((l - largo) / 2);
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
    if (this.affollato(u) && !inAlto) return STATI_CORTI;
    if (vivi.length > 3 || (vivi.length > 2 && capi > 1)) return inAlto ? 86 : 74;
    if (vivi.length === 2 && capi === 1 && !inAlto) return 104;   // un boss e chi gli resta accanto: stanno vicini quanto in tre
    return vivi.length > 2 ? (inAlto ? 104 : 100) : inAlto || capi > 1 ? 132 : D.nemici[u.tipo].capo ? 200 : 126;
  },
  // Quali stati si scrivono in quello spazio: prima ciò che è cambiato durante lo scontro, poi com'è fatto lui. { voci, altri: quanti restano fuori }
  scegliStati(u, massimo) {
    const p = this.partita, tutti = Stati.nemico(u, p.vista).filter(([id]) => !Stati.ruolo(id)).map(([id, x]) => { const numero = /^\d{5,}$/.test(x) ? p.breve(+x).replace(/\s/, '') : x.replace('.', TESTI[p.lingua].decimale); return { id, icona: ASPETTO.stati.nemici[id].icona, numero, l: 15 + (numero ? this.larga(numero) + 2 : 0) }; });
    tutti.sort((a, b) => Stati.fisso(a.id) - Stati.fisso(b.id));   // l'ordine di stati.js resta, dentro ai due gruppi
    const conto = n => (n ? this.larga('+' + n) + 4 : 0), tutta = tutti.reduce((t, s) => t + s.l, 4);
    if (tutta <= massimo) return { voci: tutti, altri: 0, l: tutta };
    const voci = [];                          // non ci stanno tutti: si salta chi è troppo largo e si prova con chi viene dopo, lasciando il posto al conto
    let l = 4;
    for (const s of tutti) if (l + s.l + conto(tutti.length - voci.length - 1) <= massimo) { voci.push(s); l += s.l; }
    return { voci, altri: tutti.length - voci.length, l: l + conto(tutti.length - voci.length) };
  },
  // Il posto di ogni personaggio in verticale: il corpo e le sue strisce, in punti della stanza
  postiEroi() {
    return this.partita.stato.eroi.filter(e => this.partita.vista.get(e.id).pv > 0 && this.scena.attori.has(e.id)).map(e => {
      const { casa: { x, y }, a } = this.scena.attori.get(e.id), alto = a.piedi[1] + 4 + STRISCE_IN_PIEDI * STRISCIA, m = Math.max(ASPETTO.strisciaStati / 2, a.fianco), [da, fino] = this.bordi(), sx = Math.max(da, Math.min(fino - m * 2, x - m));
      return [sx, y - alto, m * 2, alto];
    });
  },
  // Dove vanno le strisce dei nemici. In orizzontale sotto ai piedi. In verticale anche, ma senza finire sopra alla squadra: se non c'è posto si avvicinano ai piedi, poi si spostano di lato, poi vanno sopra al nome, e in ultimo si accorciano
  disponiStati(posti) {
    const eroi = this.scena.formato.cima ? this.postiEroi() : null, occupati = [...(eroi || []), ...posti.map(q => q.targa)], libero = r => occupati.every(q => r[0] + r[2] <= q[0] || q[0] + q[2] <= r[0] || r[1] + r[3] <= q[1] || q[1] + q[3] <= r[1]);
    const { inquadra: [, iy], scena } = this.scena.formato, [da, fino] = this.bordi(), lati = [0, 4, 8, 12, 16, 20, 24, 28, 32].flatMap(d => d ? [-d, d] : [0]);
    for (const q of posti) {
      const { u, attore: { casa }, targa: [x, y, largo, alto] } = q, a = (dx, giu, l) => [Math.max(da, Math.min(fino - l, casa.x + dx - Math.floor(l / 2))), casa.y + giu, l, 17], cima = y - 18 - casa.y;
      let scelti = this.scegliStati(u, this.largaStati(u)), r = a(0, Math.min(8, iy + scena - 19 - casa.y), scelti.l);   // non finisce sotto al messaggio, e non esce dallo schermo
      if (!scelti.voci.length && !scelti.altri) continue;
      if (eroi && !libero(r)) {
        const cerca = l => lati.flatMap(dx => [8, 6, 4, 2, 0].map(giu => a(dx, giu, l))).find(libero) || lati.map(dx => a(dx, cima, l)).find(libero);
        r = null;
        for (const massimo of [scelti.l, STATI_CORTI, 24]) if (!r) { scelti = this.scegliStati(u, massimo); r = cerca(scelti.l); }   // l'ultima misura tiene solo il conto, "+7"
        r ||= a(0, cima, scelti.l);
        if (r[1] < y) q.targa = [Math.min(x, r[0]), r[1], Math.max(x + largo, r[0] + r[2]) - Math.min(x, r[0]), y + alto - r[1]];   // sopra al nome: l'intenzione la lascia libera
      }
      occupati.push(r);
      this.postiStati.set(u.id, r);
      this.statiNemico(q, r, scelti);
    }
  },
  statiNemico({ u, t: { g, pezzi }, su, attore: { casa } }, [X, Y, l], { voci, altri }) {
    const C = ASPETTO.colori, giu = Y - casa.y;
    let x = X - casa.x;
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
      t.c.setPosition(Math.round(a.x), Math.round(a.y + a.quota)).setAlpha(this.scena.regia.muto ? 0 : t.c.alfa ?? 1);   // durante la scena di una ulti nomi e barre si tolgono
      t.z.setPosition(a.x, a.y + 8);
    }
  },
});
