/* BESTIARIO: tutti i nemici del gioco, una casella per ognuno, che si riempie giocando. Una tab per ogni zona aperta, e una per gli animali che stanno ovunque.
   Le caselle restano ferme; di chi è scelto si legge nel riquadro, di lato in orizzontale e sotto in verticale, che scorre se c'è tanto da dire.
   Chi non si è mai incontrato è una sagoma grigia. Di chi si è incontrato si sa chi è; il resto si legge dopo averlo battuto una volta.
   Qui non c'è scritto niente a mano di un nemico: i numeri e le mosse vengono da DATI, le parole dagli stessi testi dello scontro (intenzioni, legenda, stati). Misure in ASPETTO.bestiario. */
const OVUNQUE = 'ovunque';                    // la tab degli animali
const NEI_NUMERI = ['difesa', 'barra', 'cupola'], RESISTE = /^(resiste|teme|tenace)/;   // ciò che si legge già tra vita e attacco, e ciò che può cambiare da una fase all'altra

const Bestie = {
  // Un nemico appena entrato in campo, quanto basta a Stati per dire com'è fatto. barra e faseDue: a che punto è
  finto(tipo, { barra = 1, faseDue = false } = {}) {
    const d = D.nemici[tipo], mosse = [d.schema, ...(d.atti || [])].flat();
    return { tipo, lato: 'nemici', pv: 1, pvMax: 1, barra, faseDue, tenacia: 0, lastre: d.lastre || 0, scudo: +!!d.cupola, calore: 'scalda' in d ? 1 : 0, posa: +mosse.some(a => D.azioniNemici[a].tipo === 'posa'), regge: +mosse.some(a => D.azioniNemici[a].tipo === 'regge') };
  },
  // Le sue particolarità, con le icone della legenda: [stato, numero]. gilda: se contano anche gli altri elementi. Chi è protetto dai suoi lo è solo quando ne ha: qui si fa finta che ci siano
  stati(tipo, gilda, momento) {
    const vista = new Map([['suo', { evocato: true, pv: 1 }], ...(gilda ? [['eroe', { tipo: Object.keys(DATI.gilda.personaggi)[0] }]] : [])]);
    const senza = ['legame', 'calore', 'cupola', 'posa'];   // questi contano durante lo scontro: qui il numero non vorrebbe dire niente
    return Stati.nemico({ ...this.finto(tipo, momento), legame: +!!D.nemici[tipo].link }, vista).map(([id, n]) => [id, senza.includes(id) ? '' : n]);
  },
  // Le sue mosse, divise per momento: [{ quando, valori, momento, mosse }]. quando: la chiave di "fasi" nei testi, vuota se fa sempre le stesse
  fasi(tipo) {
    const { schema, atti, lati, fase2, barre = 1 } = D.nemici[tipo], barra = (i, mosse) => ({ quando: 'barra', valori: { numero: i + 1 }, momento: { barra: i + 1 }, mosse });
    if (lati) return (barre > 1 ? lati : [lati]).map((l, i) => ({ ...(barre > 1 ? barra(i) : { quando: '' }), mosse: [...new Set([...(i ? [] : schema), ...l.flat()])] }));
    if (atti) return atti.map((l, i) => barra(i, l));
    if (!fase2) return [{ quando: '', mosse: schema }];
    const meta = Object.values(D.regioni).some(r => r.stagioni && r.capo === tipo);   // chi cambia stagione lo fa da una metà del piano all'altra
    return [{ quando: meta ? 'primaMeta' : fase2.soglia ? 'inizio' : 'barra', valori: { numero: 1 }, mosse: schema },
      { quando: meta ? 'secondaMeta' : fase2.soglia ? 'sotto' : 'barra', valori: { numero: 2, percento: Math.round((fase2.soglia || 0) * 100) }, momento: { faseDue: true, barra: fase2.soglia ? 1 : 2 }, mosse: fase2.schema }];
  },
};

Object.assign(Schermate.prototype, {
  apriBestiario(dallaPausa = false) { this.dallaPausa = dallaPausa; this.vai('bestiario'); },
  be(chiave, valori) { return this.partita.t('grafica.bestiario.' + chiave, valori); },
  bestiario(f, p) {
    const { progressi: pr } = p, C = ASPETTO.colori, F = p.stanza.formato, c = this.cornice, verticale = F.alto > F.largo, alto = this.altoTab(), cima = 41 + alto, M = ASPETTO.bestiario;
    const zone = R.zoneBestiario(pr), chiave = z => z.regione ?? OVUNQUE, sa = t => R.conosciuto(pr, t), tutti = zone.flatMap(z => z.nemici);
    if (!zone.some(z => chiave(z) === this.zonaBestie)) this.zonaBestie = this.zonaDaAprire(zone);
    const qui = zone.find(z => chiave(z) === this.zonaBestie), { nemici } = qui;
    if (!nemici.includes(this.bestiaVista)) this.bestiaVista = nemici.find(sa) || nemici[0];
    const lato = verticale ? F.largo : M.lato(F.largo), largo = verticale ? F.largo : F.largo - lato, conto = `${tutti.filter(sa).length}/${tutti.length}`;
    // Le caselle, prima: in verticale da quanto sono alte dipende dove comincia il riquadro
    // Se sono tanti le caselle si stringono, finché ci stanno tutte senza scorrere
    const griglia = { x: 8, y: cima + 8, l: largo - 16 }, finisce = minima => this.gabbie(c, nemici, { ...griglia, minima }, sa, true), limite = F.alto - (verticale ? M.sotto : 6);
    griglia.minima = M.casella.minima.find(m => finisce(m) <= limite) ?? M.casella.minima.at(-1);
    const fondo = finisce(griglia.minima);
    const area = verticale ? { x: 0, y: fondo + 8, l: F.largo, a: F.alto - fondo - 8 } : { x: largo, y: cima, l: lato, a: F.alto - cima };
    this.pagina(`${this.be('titolo')} ${conto}`, () => {
      this.disegnaTab(zone.map(chiave), alto, { aperta: this.zonaBestie, scegli: z => { this.zonaBestie = z; this.bestiaVista = null; },
        nome: z => (z === OVUNQUE ? this.be('ovunque') : p.t(`regioni.${z}.breve`)), facce: z => { const { nemici: suoi } = zone.find(x => chiave(x) === z); return [suoi.findLast(sa) || suoi.at(-1)]; }, ombra: tipo => !sa(tipo), tinta: ASPETTO.negozio.grigio, lato: 'nemici' });
      c.fondo.fillStyle(C.spento); c.fondo.fillRect(area.x, area.y, area.l, area.a);
      c.fondo.fillStyle(C.bordo); c.fondo.fillRect(area.x, area.y, verticale ? area.l : 1, verticale ? 1 : area.a);
      this.gabbie(c, nemici, griglia, sa);
      Object.assign(f, { x: 10, y: 10, largo: area.l - 20 });
      this.schedaBestia(f, this.bestiaVista, qui.regione, area.a);
    }, this.dallaPausa ? 'pausa' : 'villaggio', area);
  },
  // Dallo scontro si apre sulla zona in cui si è; dal villaggio sull'ultima in cui si è incontrato qualcuno
  zonaDaAprire(zone) {
    const { stato, progressi } = this.partita, sua = this.dallaPausa && zone.find(z => z.regione === stato.regione);
    return (sua || zone.filter(z => z.regione && z.nemici.some(t => R.conosciuto(progressi, t))).at(-1) || zone[0]).regione;
  },

  // --- Le caselle -----------------------------------------------------------
  // Prima i nemici comuni, poi in caselle più grandi guardiani e boss. misura: si vuole solo sapere dove finiscono
  gabbie(c, nemici, { x, y, l, minima: stretta }, sa, misura = false) {
    const M = ASPETTO.bestiario, tra = stretta === M.casella.minima.at(-1) ? 4 : 6;
    for (const [voci, { minima, alta }] of [[nemici.filter(t => !R.rango(t)), { ...M.casella, minima: stretta }], [nemici.filter(t => R.rango(t)), M.capo]]) {
      if (!voci.length) continue;
      const massimo = Math.max(1, Math.floor((l + tra) / (minima + tra))), righe = Math.ceil(voci.length / massimo), quante = Math.ceil(voci.length / righe), largo = Math.floor((l - (quante - 1) * tra) / quante);   // righe piene quanto si può, così non ne resta uno da solo
      if (!misura) voci.forEach((t, i) => this.gabbia(c, t, { x: x + i % quante * (largo + tra), y: y + Math.floor(i / quante) * (alta + tra), l: largo, a: alta }, sa(t)));
      y += righe * (alta + tra);
    }
    return y - tra;
  },
  gabbia(c, tipo, { x, y, l, a }, noto) {
    const p = this.partita, C = ASPETTO.colori, M = ASPETTO.bestiario, scelta = tipo === this.bestiaVista, rango = R.rango(tipo), sua = rango && M.ranghi[rango];
    c.scheda(x, y, l, a, scelta ? C.scelta : noto ? C.scheda : C.spento, scelta ? C.bordoVivo : sua && noto ? sua : C.bordo, c.fondo, scelta ? 2 : 1);
    this.figuraBestia(c, tipo, x + Math.floor(l / 2), y + a - M.sottoFigura, 1, !noto, [l, a - M.sottoFigura - 2]);
    const nome = p.t(`nemici.${tipo}.nome`), breve = p.t(`nemici.${tipo}.breve`), nomi = noto ? [nome, nome.split(/[ ']/).find(w => w.startsWith(breve.replace('.', ''))), breve].filter(Boolean) : ['???'];   // intero, poi la sola parola che conta, poi quello breve
    c.centrata(x, y + a - 15, l, nomi.find(n => c.larga(n) <= l - 8) ?? nomi.at(-1), !noto ? C.tenue : sua || C.testo);
    if (rango) c.icona(x + 5, y + 5, M.icone[rango]).setAlpha(noto ? 1 : 0.45);
    if (noto?.battuto) { const n = this.voltePiu(noto); c.testo(x + l - 6 - c.larga(n), y + 6, n, C.tenue); }
    const apri = () => { if (this.bestiaVista === tipo) return; this.bestiaVista = tipo; this.scorre = this.velocita = 0; this.rifai(); };
    c.tocchi.push({ x, y, l, a, elenco: ['bestiaVista', tipo], azione: apri, primo: scelta, sopra: apri });
  },
  voltePiu: ({ volte, almeno }) => 'x' + volte + (almeno ? '+' : ''),
  // posto: largo e alto quanto. Chi è più alto si vede dalle ginocchia in su, e ciò che sporge di lato si taglia
  figuraBestia(f, tipo, x, y, scala, ignoto, posto) {
    const a = aspettoDi(tipo), giu = posto ? Math.max(0, (ASPETTO.bestiario.alte[tipo] || 0) - posto[1]) : 0, o = this.add.image(x, y + giu, a.foglio, 0).setOrigin(a.piedi[0] / a.largo, a.piedi[1] / a.alto).setScale(scala);
    if (posto) o.setCrop(Math.max(0, a.piedi[0] - Math.floor(posto[0] / 2) + 2), 0, posto[0] - 4, giu ? a.piedi[1] - giu : a.alto);
    f.pezzi.add(ignoto ? o.setTint(ASPETTO.negozio.grigio).setTintMode(Phaser.TintModes?.FILL) : o);
  },

  // --- Chi si è scelto --------------------------------------------------------
  schedaBestia(f, tipo, regione, alto) {
    const p = this.partita, C = ASPETTO.colori, M = ASPETTO.bestiario, noto = R.conosciuto(p.progressi, tipo), { x, y, largo } = f, rango = R.rango(tipo), l = Math.floor(largo * 0.42), { largo: suo, piedi: [, sua] } = aspettoDi(tipo), massimo = Math.max(M.palco[0], Math.min(M.palco[1], Math.floor(alto * 0.36)));
    const scala = Math.max(1, Math.min(3, Math.floor((massimo - M.piedi - 6) / sua), Math.floor(l / (suo * 0.75)))), palco = Math.max(M.palco[0], sua * scala + M.piedi + 6);
    f.scheda(x, y, l, palco, C.scheda, C.bordo);
    f.fondo.fillStyle(C.fondo); f.fondo.fillRect(x + 1, y + palco - M.terra, l - 2, M.terra - 1);
    f.fondo.fillStyle(noto ? f.colore({ tipo }) : C.bordo); f.fondo.fillRect(x + 1, y + palco - M.terra - 2, l - 2, 2);
    this.figuraBestia(f, tipo, x + Math.floor(l / 2), y + palco - M.piedi, scala, !noto);
    // Accanto: chi è, dove sta, quante volte lo si è battuto
    Object.assign(f, { x: x + l + 10, y: y + 2, largo: largo - l - 10 });
    const scrivi = (testo, colore, icona) => { f.aCapo(testo, f.largo - (icona ? 18 : 0)).forEach((r, i) => { if (icona && !i) f.icona(f.x, f.y - 2, icona); f.testo(f.x + (icona ? 18 : 0), f.y, r, colore); f.y += 14; }); f.y += 3; };
    scrivi(noto ? p.t(`nemici.${tipo}.nome`) : '???', C.oro);
    if (rango) scrivi(this.be('ranghi.' + rango), noto ? M.ranghi[rango] : C.tenue);
    if (noto) { const indole = R.indole({ tipo }); scrivi(this.be('indoli.' + indole), C.testo, indole !== 'neutro' && ASPETTO.stati.nemici[indole].icona); }
    scrivi(regione ? p.nomeRegione(regione) : this.be('dappertutto'), C.tenue);
    if (noto) scrivi(!noto.battuto ? this.be('maiBattuto') : this.be(noto.almeno ? 'battutoAlmeno' : 'battuto', { volte: noto.volte }), noto.battuto ? C.bene : C.tenue);
    Object.assign(f, { x, y: Math.max(f.y, y + palco + 10), largo });
    if (!noto) return f.paragrafo(this.be('maiVisto'));
    if (!noto.battuto) return f.paragrafo(this.be('daBattere'));
    this.numeriBestia(f, tipo, regione);
    this.particolariBestia(f, tipo);
    this.mosseBestia(f, tipo);
  },
  // Vita e attacco sono quelli della prima volta, dal piano più facile al più difficile in cui sta
  // Chi colpisce per una parte della vita di chi ha davanti non ha un numero suo: si dice quella parte
  numeriBestia(f, tipo, regione) {
    const percento = quanto => [...new Set(quanto.map(n => Math.round(n * 100)))].join('-');
    const p = this.partita, d = D.nemici[tipo], m = R.misureDi(tipo), tra = ([a, b]) => (a === b ? p.breve(a) : `${p.breve(a)} - ${p.breve(b)}`), s = k => this.s(k), { barre = 1 } = d, l = Math.floor((f.largo - 12) / 2), { x, y } = f;
    this.sezione(f, s('statistiche'));
    const voci = [[barre > 1 ? this.be('vitaBarra') : s('vita'), 'cura', m && tra(m.pv)], [s('attacco'), 'mischia', m && (m.parteVita ? this.be('parteVita', { percento: percento(m.parteVita) }) : tra(m.attacco))], ...(m?.scudo[1] ? [[p.t('grafica.legenda.scena.scudo.0'), 'cupola', tra(m.scudo)]] : []),
      ...(barre > 1 ? [[p.t('grafica.legenda.nemici.barra.0'), ASPETTO.stati.nemici.barra.icona, String(barre)]] : []), [s('velocita'), 'turno', String(d.velocita)], [p.t('grafica.legenda.nemici.difesa.0'), 'corazza', Math.round(R.difesa(Bestie.finto(tipo)) * 100) + '%']].filter(([, , n]) => n);
    const una = voci.some(([nome, , n]) => f.larga(nome) + f.larga(n) + 26 > l), cima = f.y;   // due colonne, se ci stanno tutte
    voci.forEach(([nome, icona, n], i) => {
      const X = x + (una ? 0 : i % 2 * (l + 12)), Y = cima + (una ? i : Math.floor(i / 2)) * 18, L = una ? f.largo : l;
      f.icona(X, Y - 2, icona); f.testo(X + 18, Y, nome, ASPETTO.colori.tenue); f.testo(X + L - f.larga(n), Y, n);
    });
    f.y = cima + (una ? voci.length : Math.ceil(voci.length / 2)) * 18 + 2;
    const varia = m && Object.values(m).some(([a, b]) => a !== b);
    f.paragrafo((varia ? this.be('neiPiani') + ' ' : '') + this.be(!m ? 'comeSostituito' : D.adatta.zone[regione] ? 'primaVolta' : 'sempreUguali'));
  },
  // Le parole della legenda. I suoi numeri si calcolano una volta sola per apertura: sono lenti, e la pagina si rifà a ogni casella
  valoriBestie() { const { lingua } = this.partita; if (this.valoriLegenda?.lingua !== lingua) this.valoriLegenda = { lingua, valori: Glossario.valori(this.partita) }; return this.valoriLegenda.valori; },
  rigaStato(f, [id, numero]) {
    const p = this.partita, C = ASPETTO.colori, { icona, colore } = ASPETTO.stati.nemici[id], dice = k => { const t = TESTI[p.lingua].grafica.legenda.nemici[id][k]; return t.includes('{') ? p.t(`grafica.legenda.nemici.${id}.${k}`, this.valoriBestie()) : t; };
    this.rigaBestia(f, icona, `${dice(0)}${numero ? ' ' + numero.replace(/\d+\.\d+/, n => p.cifra(+n)) : ''}: `, dice(1), C[colore] ?? colore);
  },
  // Icona, nome a colori e spiegazione di seguito, a capo sotto al nome
  rigaBestia(f, icona, nome, testo, colore) {
    const C = ASPETTO.colori, rientro = icona ? 18 : 0, l = f.largo - rientro;
    if (icona) f.icona(f.x, f.y - 2, icona);
    f.aCapo(nome + testo, l).forEach((r, i) => {
      const n = i ? '' : r.startsWith(nome) ? nome : r.startsWith(nome.trimEnd()) ? nome.trimEnd() : '';
      if (n) f.testo(f.x + rientro, f.y, n, colore);
      if (r.length > n.length) f.testo(f.x + rientro + (n ? f.larga(n) : 0), f.y, r.slice(n.length), C.tenue);
      f.y += 14;
    });
    f.y += 3;
  },
  particolariBestia(f, tipo) {
    const d = D.nemici[tipo], p = this.partita, stati = Bestie.stati(tipo, R.conSede(p.progressi) || p.aRibalta).filter(([id]) => !NEI_NUMERI.includes(id) || id === 'cupola'), sue = Object.keys(TESTI[p.lingua].grafica.bestiario.particolari).filter(k => d[k]);
    if (!stati.length && !sue.length) return;
    this.sezione(f, this.be('particolarita'));
    stati.forEach(s => this.rigaStato(f, s));
    for (const k of sue) f.paragrafo(this.be('particolari.' + k, { barra: d[k], ...(d.trono && { chi: p.t(`nemici.${d.trono.chi}.nome`) }) }));
    f.y += 4;
  },
  mosseBestia(f, tipo) {
    const p = this.partita, gilda = R.conSede(p.progressi) || p.aRibalta, fasi = Bestie.fasi(tipo), diverse = m => (m ? [['difesa', Math.round(R.difesa(Bestie.finto(tipo, m)) * 100) + '%'], ...Bestie.stati(tipo, gilda, m).filter(([id]) => RESISTE.test(id))] : []);
    fasi.forEach(({ quando, valori, momento, mosse }, i) => {
      this.sezione(f, quando ? this.be('fasi.' + quando, valori) : this.be('mosse'));
      const prima = i && diverse(fasi[i - 1].momento || {}).join('|');
      if (i && diverse(momento).join('|') !== prima) diverse(momento).forEach(s => this.rigaStato(f, s));   // cambia anche come si difende
      if (D.nemici[tipo].lati && !i) f.paragrafo(this.be('lati'));
      mosse.forEach((a, k) => { if (mosse.indexOf(a) === k) this.rigaMossa(f, tipo, a, mosse[(k + 1) % mosse.length]); });
      f.y += 4;
    });
  },
  rigaMossa(f, tipo, azione, dopo) {
    const p = this.partita, a = D.azioniNemici[azione], icona = this.partita.pannello?.iconaIntento?.(a, Bestie.finto(tipo)), nome = a.chi || !['cura', 'rianima'].includes(a.tipo) ? p.nomeAzione(azione, a.chi) : p.t(`azioniNemici.${azione}`, { chi: this.be('unAltro') });
    let fa = this.cheFa(a, dopo).filter(Boolean).join(', ');
    if (fa === Glossario.minuscola(nome)) fa = '';   // lo dice già il nome
    this.rigaBestia(f, icona, nome + (fa ? ': ' : ''), fa, ASPETTO.colori.testo);
  },
  // Che cosa fa una mossa, con le parole delle intenzioni. Lì si sa già chi colpisce e quanto toglie; qui il danno è una parte del suo attacco
  cheFa(a, dopo) {
    const p = this.partita, t = (k, v) => p.t(k, v), percento = n => Math.round(n * 100);
    const base = { colpo: () => [this.be('colpo', { percento: percento(a.molt || 0) }) + (a.tutti ? ' ' + t('ui.aTutti') : ''), a.perfora && t('grafica.pozzo.segni.perfora')], carica: () => [`${t('ui.poi')} ${p.nomeAzione(dopo)}`], scalda: () => [`${t('ui.calorePiu', { livelli: a.scalda })} ${t('ui.aTutti')}`],
      salda: () => [a.cupola ? t(a.tutti ? 'ui.alzaTutti' : 'ui.alzaSe') : t(a.tutti ? 'ui.saldaTutti' : 'ui.saldaSe', { lastre: a.lastre })], cura: () => [this.be(a.tutti ? 'curaTutti' : 'cura'), a.parte && this.be('curaParte', { percento: percento(a.parte) })], evoca: () => [a.unaVolta ? this.be('unaVolta') : a.massimo > 1 && this.be('finoA', { massimo: a.massimo })],
      ozia: () => [a.regala ? t('ui.punto', { punti: a.regala }) : this.be('curaSe', { percento: percento(a.curaSe) })], acclama: () => [t('ui.favoreMeno', { favore: segno(D.generali.favore.acclama) })], sfida: () => [this.be('sfida', { turni: a.turni })],
      prende: () => [t('grafica.legenda.nemici.preso.1').replace(/\.$/, '')], riscrive: () => [t('ui.riscrive')], posa: () => [t('ui.simettePosa')], regge: () => [t('grafica.fondamenta.intento')],
      provoca: () => [this.be('provoca')], scuda: () => [`${this.be('scuda', { percento: percento(a.parte) })}${a.tutti ? ' ' + this.be('aiSuoi') : ''}`], rianima: () => [this.be('rianima', { percento: percento(a.vita) }), this.be('unaVolta')], mescola: () => [this.be('mescola', { turni: a.turni })] }[a.tipo]();
    return [...base, a.trucca && t('ui.trucca', { strati: a.trucca }), a.perStrato && t('ui.perStrato'), a.accusa && t('ui.accusa', { reati: a.accusa }), a.perReato && t('ui.perReato'), a.rubaPunti && this.be('ruba', { punti: a.rubaPunti }), a.ritarda && t('ui.ritarda'),
      a.pubblico && t('ui.pubblicoDecide'), a.rotte && t('ui.rotteDecidono'), a.scaldaSe && t('ui.calorePiu', { livelli: a.scaldaSe }), a.sfoga && t('ui.sfoga'), a.lento && t('grafica.pozzo.lento', { turni: a.lento }), a.scotta && t('grafica.pozzo.scotta', { turni: a.scotta }), a.mano && t('grafica.casa.mano'), a.succhia && this.be('succhia', { percento: percento(a.succhia) }), a.muore && this.be('muore')];
  },
});
