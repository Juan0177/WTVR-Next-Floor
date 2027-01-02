/* FINE: la pagina di fine run, uguale per la torre, i Sotterranei, la Vena, gli otto della gilda (ingaggi.js) e le ombre del cimitero: com'è andata, il colpo più forte, chi c'era e quanto danno ha fatto, i buff presi, che cosa si porta a casa.
   Il colpo e i danni di tutta la run li tiene R.conta in stato.primato. Saggio, sfida, lezioni e Stampede hanno la loro. Le misure sono in ASPETTO.fine, i testi in grafica.fine.
   I pulsanti stanno fermi in fondo al riquadro: "Ripeti" ricomincia la stessa cosa dalla stessa porta da cui si entra di solito, quello acceso torna al villaggio. */
Object.assign(Schermate.prototype, {
  fine(chiave, valori) { return this.partita.t('grafica.fine.' + chiave, valori); },
  riepilogo(f, p) {
    if (p.stato.scuola) return this.fineLezione(f, p);
    if (p.stato.saggio) return this.fineSaggio(f, p);
    if (p.stato.sfida) return this.fineSfida(f, p);
    if (p.stato.stampede) return this.fineStampede(f, p);
    this.paginaFine(f, p, p.stato.ingaggio ? this.fineIngaggio(p) : p.stato.tomba ? this.fineOmbra(p) : p.stato.vena ? this.fineVena(p) : p.stato.ondata ? this.fineOndate(p) : this.fineTorre(p));
  },

  // --- Che cosa c'è da dire ---
  // titolo, bene: se è andata bene. dove: la riga sotto. righe: [nome, valore] di ciò che si porta a casa. totale: l'ultima riga. note: [testo, colore], in fila sotto. riporta: prima di uscire c'è da scegliere chi torna a casa
  fineTorre(p) {
    const { stato } = p, C = ASPETTO.colori, bene = stato.fase === 'vittoria', g = stato.guadagni, tot = R.totaleGuadagni(stato), prima = bene && stato.completate[stato.regione] === 1;
    // la prima volta che si finisce una regione si apre quella dopo
    const nuova = prima && Object.keys(D.regioni).find(id => D.regioni[id].dopo === stato.regione && (R.regioneAperta(p.progressi, id) || id === D.stampede.chiude)), saliti = stato.primato ? Object.entries(stato.primato.livelli).map(([id, livello]) => ({ id, livello })) : stato.saliti;
    return {
      titolo: bene ? p.t(`regioni.${stato.regione}.vittoria`) : p.t('ui.sconfitta', { piano: stato.piano }), bene,
      dove: this.fine('dove', { regione: p.nomeRegione(), piano: stato.piano, totale: R.pianiDi(stato.regione).length }),
      righe: [...['oroNemici', 'oroPiani', 'oroUnici', 'essenzaCapi', 'essenzaBuff'].map(voce => [this.v(voce), g[voce]]), [this.v('oroClausole'), R.oroClausole(stato)], ...R.MATERIALI.map(k => [p.t('materiali.' + k), g[k]])],
      totale: (tot.oro || tot.essenza) && [this.v('totale'), this.v('valute', tot)],
      note: [
        stato.liberato?.aCasa.length && [p.t('rapimento.aCasa', { chi: p.nomeEroe(stato.liberato.chi), elenco: stato.liberato.aCasa.map(id => p.nomeEroe(id)).join(', ') }), C.oro],
        stato.liberato && [p.t('rapimento.daOra', D.generali.ritrovati), C.oro],
        g.pezzo && [this.v('pezzo', { pezzo: `${p.t('gear.' + g.pezzo)} (${this.effetti(g.pezzo, 1)})` }), C.bene],
        saliti.length && [p.testoSaliti(saliti), C.oro],
        bene && stato.trovati && [p.t('materiali.primaVolta', stato.trovati), C.oro],
        nuova && (nuova === D.stampede.chiude && p.progressi.stampede.blocca ? [this.st('torreTesto', { regione: p.nomeRegione(nuova) }), C.oro] : [this.v('nuovaRegione', { regione: p.nomeRegione(nuova) }) + (R.portaGear(stato.regione) ? ' ' + this.v('gearNuovo') : ''), C.bene]),
        prima && R.siAdatta(stato, stato.regione) && [this.v('adattaPrima'), C.tenue],
        prima && stato.regione === D.clausole.dopo && [this.v('clausoleAperte'), C.bene]],
      salvata: stato.ripartenza, riporta: bene && D.regioni[stato.regione].riportabili && R.daRiportare(p.progressi).length > 0,
    };
  },
  fineOndate(p) {
    const { stato } = p, bene = stato.fase === 'uscita', g = stato.guadagni, perso = R.bottino(stato);
    return { titolo: p.t(bene ? 'ondate.uscita' : 'ondate.sconfitta', stato), bene, dove: this.fine('doveOndata', { nome: p.t('ondate.nome'), ondata: stato.ondata }),
      righe: [[p.t('ondate.oroOndate'), g.oroOndate], ...R.MATERIALI.map(k => [p.t('materiali.' + k), g[k]])], note: [!bene && perso.oro && [p.t('ondate.perso', { bottino: p.testoBottino(perso) }), ASPETTO.colori.male]] };
  },
  fineVena(p) {
    const { stato } = p, bene = stato.fase === 'uscita', C = ASPETTO.colori;
    return { titolo: p.tVena(bene ? 'vinta' : 'persa', stato), bene, dove: p.tVena('dove', stato), righe: [[p.t('grafica.valute.rune', { numero: '' }).trim(), stato.guadagni.rune]],
      note: [bene ? [p.tVena('vintaTesto'), C.testo] : [p.tVena('persaTesto'), C.male]] };
  },
  fineOmbra(p) {
    const { stato } = p, C = ASPETTO.colori, bene = stato.fase === 'uscita', g = stato.guadagni, tt = (k, x) => p.tOmbra(stato.tomba, k, x);
    return { titolo: tt(bene ? 'uscita' : 'sconfitta'), bene, dove: tt('ombra', { capo: p.nomeSfidato(stato) }), righe: [[this.v('essenzaOmbre'), g.essenzaOmbre]], note: [
      !g.essenzaOmbre && [tt(bene ? 'uscitaTesto' : 'sconfittaTesto'), C.testo],                 // persa, o la prova della strega, che non dà essenza
      g.lacrime && [p.t(stato.volte > 1 ? 'grafica.volte.uscita' : 'strega.uscita', { ...g, chi: this.perChi(stato.tomba) }), C.lacrima]] };
  },

  // --- Ricominciare ---
  // Il pulsante per rifare la stessa cosa, con la stessa squadra e dallo stesso punto, o dal guardiano se lo si è superato: rimette le scelte com'erano nelle pagine da cui si parte, e parte da lì.
  // null se non si può più entrare, o se prima c'è da passare al villaggio: qualcuno che arriva, qualcosa che si apre, i tratti da svegliare
  ripeti() {
    const { partita: p } = this, { stato: s, progressi: pr } = p, bene = s.fase !== 'sconfitta', zona = s.tomba || (s.ondata ? 'ondate' : s.vena ? 'vena' : s.regione);
    if (s.saggio || s.scuola || s.sfida || s.stampede || (p.borgo.novita && !s.ingaggio)) return null;
    // Appena si apre la pagina non vale: chi sta premendo in fretta per chiudere quella di prima non deve ripartire
    const voce = (testo, parte) => ({ testo, tasto: 'ripeti', senzaNumero: true, azione: () => { if (!(performance.now() < Controller.quieta)) parte(); } });
    // Vinto si torna a casa con chi si è trovato: la prima volta c'è sempre qualcosa da dire. Persa si riprova con gli stessi
    if (s.ingaggio) return bene ? null : voce(this.fine('ripeti'), () => { const { stato, ospitiQui } = p; p.stato = null; p.ingaggio(stato.ingaggio, ospitiQui); });
    this.conGilda = !!s.gilda && !s.schiera;
    if (this.conGilda !== this.seconda(zona) || (this.conGilda && !p.squadraGilda.length)) return null;
    if (s.tomba) {
      if (([R.PROVA, R.BECCHINO].includes(s.tomba) && bene) || !R.sfidabile(pr, s.tomba) || s.volte > R.volteMassime(s.tomba)) return null;
      Object.assign(this, { tombaScelta: s.tomba, volteScelte: { tomba: s.tomba, volte: s.volte } });
      return voce(this.fine('ripeti'), () => this.sfidaTomba());
    }
    if (s.vena) return voce(this.fine('ripeti'), () => this.entraVena());
    // Superato il guardiano si riparte da lui, anche se si era partiti dal piano 1: da capo si perderebbero i buff salvati
    Object.assign(this, { regioneScelta: zona, dalGuardiano: !!s.daGuardiano || ((!s.gilda || R.rovescia(zona)) && pr.ripartenza?.regione === zona) });
    if (s.ondata) return p.sotterranei ? voce(this.fine('ripeti'), () => this.entraNellaTorre()) : null;
    if ((bene && s.completate[zona] === 1) || !R.regioneAperta(pr, zona) || this.manca()) return null;
    return voce(this.fine('ripetiDa', { piano: this.riparte() ? pr.ripartenza.piano : R.daMiniboss(pr, zona) ? R.pianoMiniboss : 1 }), () => this.entraNellaTorre());
  },

  // --- Come si vede ---
  paginaFine(f, p, x) {
    const F = p.stanza.formato, C = ASPETTO.colori, M = ASPETTO.fine, c = this.cornice, l = Math.min(M.largo, F.largo - 12), X = Math.floor((F.largo - l) / 2), dentro = l - 28;
    Object.assign(f, { x: 12, y: 8, largo: dentro });
    for (const r of f.aCapo(x.titolo, dentro)) { f.centrata(12, f.y, dentro, r, x.bene ? C.oro : C.male); f.y += 14; }
    // Su una riga sola se ci sta, se no una riga per cosa
    const dove = [x.dove + '.', p.t('ui.riepilogo', { round: R.roundTotali(p.stato) })];
    for (const r of f.larga(dove.join(' ')) <= dentro ? [dove.join(' ')] : dove.flatMap(q => f.aCapo(q, dentro))) { f.centrata(12, f.y, dentro, r, C.tenue); f.y += 14; }
    f.y += 5;
    const forte = () => this.colpoForte(f, p), squadra = () => this.danniRun(f, p), buff = () => this.buffRun(f, p), casa = () => this.portatoACasa(f, p, x), y = f.y;
    if (dentro < M.due) for (const parte of [forte, squadra, casa, buff]) parte();
    else {
      const meta = Math.floor((dentro - M.stacco) / 2);
      f.largo = meta;
      for (const parte of [forte, casa]) parte();
      const giu = f.y;
      Object.assign(f, { x: 12 + dentro - meta, y });
      for (const parte of [squadra, buff]) parte();
      Object.assign(f, { x: 12, y: Math.max(f.y, giu), largo: dentro });
    }
    // Sotto, fermi mentre il resto scorre, i pulsanti
    const ancora = !x.riporta && this.ripeti(), torna = { testo: this.tornando(p.stato), vivo: !x.riporta, azione: () => p.esci() }, novita = !x.riporta && p.borgo.novita ? c.aCapo(p.giu() ? p.t('grafica.ribalta.novita') : this.fine('novita'), dentro) : [];
    const voci = [ancora, x.riporta && { testo: this.inCasa('riporta.titolo'), vivo: true, icona: 'casa', azione: () => this.vai('riporta') }, torna].filter(Boolean);
    Object.assign(c, { x: X + 14, largo: dentro });
    const piede = M.sopra + novita.length * 14 + (novita.length && 7) + c.inFile(voci).length * (M.pulsante + 8), a = Math.min(f.y + 4 + piede, F.alto - 8), Y = Math.floor((F.alto - a) / 2);
    c.scheda(X, Y, l, a, C.fondo, C.bordoVivo, c.fondo, 2);
    c.fondo.fillStyle(C.bordo); c.fondo.fillRect(X + 2, Y + a - piede, l - 4, 1);
    c.y = Y + a - piede + M.sopra;
    if (novita.length) { for (const r of novita) { c.centrata(c.x, c.y - 3, dentro, r, C.oro); c.y += 14; } c.y += 7; }
    c.fila(voci, M.pulsante, 8);
    this.taglia(X + 2, Y + 2, l - 4, a - piede - 2, f.y);
  },
  // Il nome di una parte, con una riga sotto
  capitolo(f, testo, conto = '') {
    const C = ASPETTO.colori;
    f.testo(f.x, f.y, testo, C.tenue);
    if (conto) f.testo(f.x + f.largo - f.larga(conto), f.y, conto, C.tenue);
    f.fondo.fillStyle(C.bordo); f.fondo.fillRect(f.x, f.y + 14, f.largo, 1);
    f.y += 19;
  },
  // Il colpo più forte di tutta la run: quanto, con che cosa, di chi, a che piano e su chi
  colpoForte(f, p) {
    const forte = p.stato.primato?.forte, C = ASPETTO.colori, M = ASPETTO.fine;
    if (!forte) return;
    const { x, y, largo: l } = f, { tipo, id, da, dove, su } = forte, { stato } = p, X = x + M.riquadro + 18, spazio = x + l - 10 - X;
    const intero = p.cifra(Math.round(forte.totale)), doppio = [intero, p.breve(Math.round(forte.totale))].find(t => f.larga(t) * 2 <= spazio), chi = !su.length ? '' : su.length > 1 ? this.fine('suTanti', { numero: su.length }) : this.fine('su', { chi: D.personaggi[su[0]] ? p.nomeEroe(su[0]) : p.t(`nemici.${su[0]}.nome`) });
    const luogo = [!stato.tomba && dove && (stato.vena ? p.tVena('scontro', { piano: dove }) : this.fine(stato.ondata ? 'ondata' : 'piano', { dove })), chi].filter(Boolean).join(', ');
    const righe = [...f.aCapo([this.nomeAttacco(forte), da.map(q => p.nomeEroe(q)).join(' + ')].filter(Boolean).join(', '), spazio).map(t => [t, C.testo]), ...(luogo ? f.aCapo(luogo[0].toUpperCase() + luogo.slice(1), spazio) : []).map(t => [t, C.tenue])];
    const a = Math.max(M.riquadro + 16, 48 + righe.length * 14);
    f.scheda(x, y, l, a, C.scheda, C.oro, f.fondo, 2);
    f.scheda(x + 8, y + 8, M.riquadro, M.riquadro, C.fondo, C.oro);
    const m = Math.floor((M.riquadro - 26) / 2);
    f.icona(x + 8 + m, y + 8 + m, tipo !== 'mossa' ? M.icone[tipo] : D.ulti[id] || !da.length ? ASPETTO.mosse[id].icona : iconaSkill(da[0], id), 2);
    f.testo(X, y + 7, p.t('grafica.resoconto.forte'), C.tenue);
    f.testo(X, y + 20, doppio ?? intero, C.oro, doppio ? 2 : 1);
    righe.forEach(([t, colore], i) => f.testo(X, y + 43 + i * 14, t, colore));
    f.y += a + 8;
  },
  // Chi c'era, con quanto danno ha fatto dall'inizio alla fine. Con due squadre sono due file; per ultimo chi è stato dimenticato per strada
  danniRun(f, p) {
    const { stato: s } = p, C = ASPETTO.colori, { cella } = ASPETTO.fine, danni = s.primato?.danni || {}, file = [s.eroi, ...(s.schiera ? [s.schiera.altra.eroi] : [])].map(l => l.map(e => e.id));
    if (s.schiera && s.gilda) file.reverse();
    file[0].push(...Object.keys(danni).filter(id => !file.flat().includes(id)));
    const cima = Math.max(...Object.values(danni).map(Math.round), 1), larga = Math.max(cella[0], ...Object.values(danni).map(n => f.larga(p.breve(Math.round(n))) + 6));   // con numeri enormi se ne mettono meno per fila
    const quante = Math.max(1, Math.min(Math.max(6, ...file.map(q => q.length)), Math.floor(f.largo / larga))), passo = Math.floor(f.largo / quante);
    this.capitolo(f, this.fine('danni'));
    for (const fila of file) for (let i = 0; i < fila.length; i += quante) {
      fila.slice(i, i + quante).forEach((id, k) => {
        const n = Math.round(danni[id] || 0), primo = n === cima, scritto = n ? p.breve(n) : '0', x = f.x + k * passo;
        if (primo) { f.fondo.fillStyle(C.scelta); f.fondo.fillRect(x, f.y, passo - 2, cella[1] - 2); }
        const X = x + Math.floor((passo - 24) / 2);
        f.fondo.fillStyle(f.colore({ tipo: id })); f.fondo.fillRect(X, f.y + 2, 22, 22);
        f.ritratto(X + 1, f.y + 3, { id, tipo: id, lato: 'eroi' });
        f.centrata(x, f.y + 27, passo - 2, scritto, primo ? C.oro : n ? C.testo : C.tenue);
      });
      f.y += cella[1];
    }
    f.y += 6;
  },
  // I buff presi, uno accanto all'altro finché ci stanno; di quello scelto si legge che cosa fa. Il riquadro è alto quanto il più lungo, così la pagina non si muove. Nei Sotterranei, nella Vena e al cimitero non ce ne sono
  buffRun(f, p) {
    const { stato: s } = p, C = ASPETTO.colori, M = ASPETTO.fine;
    if (s.tomba || s.ondata || s.vena) return;
    const squadre = [s, ...(s.schiera ? [{ ...s, ...s.schiera.altra }] : [])];
    if (s.schiera && s.gilda) squadre.reverse();
    const voci = squadre.flatMap(stato => stato.buff.map(id => ({ stato, id })));
    this.capitolo(f, this.fine('buff'), String(voci.length));
    if (!voci.length) return f.paragrafo(p.t('ui.nessunBuff'));
    const letto = Math.min(this.buffLetto ?? voci.length - 1, voci.length - 1), leggi = i => { this.buffLetto = i; this.rifai(); const fondo = this.fineLetto - this.taglio.height; if (fondo > this.scorre) this.vaiA(fondo); }, fine = f.x + f.largo;
    let x = f.x, di = voci[0].stato;
    voci.forEach(({ stato, id }, i) => {
      const nome = p.t(`buff.${id}.nome`) + (stato.potenziati.includes(id) ? ' +' : ''), l = Math.min(f.largo, f.larga(nome) + 30), vivo = i === letto;
      if (x > f.x && (x + l > fine || stato !== di)) { x = f.x; f.y += M.buff + 4; }   // quelli dell'altra squadra cominciano da capo
      di = stato;
      f.scheda(x, f.y, l, M.buff, vivo ? C.scelta : C.scheda, vivo ? C.bordoVivo : 0x8a93bd);
      f.icona(x + 5, f.y + Math.floor((M.buff - 13) / 2), ASPETTO.buff.icone[id]);
      f.testo(x + 22, f.y + Math.floor(M.buff / 2) - 5, nome, vivo ? C.oro : C.testo);
      f.tocchi.push({ x, y: f.y, l, a: M.buff, senzaNumero: true, azione: () => leggi(i), sopra: () => { if (this.buffLetto !== i) leggi(i); } });   // con il controller basta passarci sopra
      x += l + 4;
    });
    f.y += M.buff + 6;
    const visti = new Set(f.visti), minimo = Math.max(...voci.map(({ stato, id }) => f.misura(this.voceBuff(stato, id)).a));
    f.visti = visti;                          // misurandoli si sono già segnate le parole da spiegare
    f.carta({ ...this.voceBuff(voci[letto].stato, voci[letto].id), minimo });
    this.fineLetto = f.y;                     // scelto un altro, il suo testo si deve vedere
    if (voci.length > 1) this.cambiaTab = passo => leggi((letto + passo + voci.length) % voci.length);   // Q ed E, o le frecce di lato
  },
  portatoACasa(f, p, { righe, totale, note, salvata }) {
    const C = ASPETTO.colori, voci = righe.filter(([, n]) => n), riga = (testo, valore, colore, suo = colore) => { f.testo(f.x, f.y, testo, colore); f.testo(f.x + f.largo - f.larga(valore), f.y, valore, suo); f.y += 14; };
    if (voci.length || !note.some(Boolean)) this.capitolo(f, this.v('guadagni'));
    if (!voci.length && !note.some(Boolean)) f.paragrafo(this.v('niente'));
    for (const [testo, n] of voci) riga(testo, '+' + p.cifra(n), C.tenue, C.testo);
    if (totale) { f.fondo.fillStyle(C.bordo); f.fondo.fillRect(f.x, f.y, f.largo, 1); f.y += 4; riga(...totale, C.testo, C.oro); }
    if (voci.length) f.y += 6;
    for (const n of note) if (n) f.paragrafo(...n);
    if (salvata) f.carta({ titolo: p.t('grafica.zona.salvata'), righe: [this.v('salvatiBuff', { piano: salvata.piano })] });   // una carta: nelle carte le parole si spiegano
  },
});
