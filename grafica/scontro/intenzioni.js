/* INTENZIONI: che cosa farà ogni nemico al suo turno, sopra alla sua testa. In breve: il danno e il volto di chi lo prende; il nome della mossa solo se dice qualcosa in più di "attacco".
   Con tutte le parole si legge nel foglio della legenda (legenda.js), passando sul nemico o toccandolo: lo scrive righeIntento.
   Un nemico può averne più di una: partita.intenti(id) restituisce un elenco di { i: la previsione, spento, coperta, segno }. spento: quella che non farà; coperta: si vede solo "?"; segno: un'icona in più. */
const COMUNI = ['attacco', 'tiro'];          // le mosse che non fanno altro che danno
// Gli ordini in cui far scegliere il posto alle intenzioni: quello dato, poi, se sono poche, tutti gli altri
function* ordini(lista) {
  yield lista;
  if (lista.length > 4) { yield [...lista].sort((a, b) => b.l - a.l); yield [...lista].reverse(); return; }
  const giri = l => l.length < 2 ? [l] : l.flatMap((x, i) => giri(l.filter((_, k) => k !== i)).map(r => [x, ...r]));
  yield* giri(lista).slice(1);
}
Object.assign(Pannello.prototype, {
  // Un colpo che attraversa si legge uno per uno, da chi lo prende per primo a chi sta in fondo. Dove c'è poco posto, o in tanti, due per riga
  righeColpi({ colpi }, stretti) {
    const { partita: p } = this, fila = R.fila(p.stato).map(e => e.id), per = stretti || colpi.length > 3 ? 2 : 1, voci = [...colpi].sort((a, b) => fila.indexOf(a.id) - fila.indexOf(b.id)).map(c => `−${p.cifra(c.danno)} ${p.nome(c.id)}`);
    return Array.from({ length: Math.ceil(voci.length / per) }, (_, r) => voci.slice(r * per, r * per + per).join(', ') + (r * per + per < voci.length ? ' >' : ''));
  },
  // Le righe di un'intenzione: [testo, colore, spostamento sulla barra dei turni, volti, icona che la sostituisce quando i nemici sono tanti]
  righeIntento(i, n, stretti) {
    const p = this.partita, C = ASPETTO.colori;
    const danni = (i.colpi || []).map(c => c.danno), minimo = Math.min(...danni), massimo = Math.max(...danni);
    const a = chi => p.t('ui.aChi', { chi: p.nome(chi) }), righe = [[p.nomeAzione(i.azione, i.chi, i.tipo === 'cura' && i.bersaglio) + (i.perfora && i.colpi.length > 1 ? ', ' + p.t('grafica.pozzo.attraversa') : ''), C.testo]];
    const immuni = !!i.colpi?.length && i.colpi.every(c => c.intoccabile && !c.danno);   // chi si è appena rialzato prima del guardiano
    if (immuni && ['colpo', 'carica'].includes(i.tipo) && !i.perfora) righe.push([`${p.t('ui.immune')} ${i.tutti ? p.t('ui.aTutti') : i.nascosta ? p.t('ui.aChissa') : a(i.bersaglio)}`, C.scudo]);
    else if (i.perfora) righe.push(...this.righeColpi(i, stretti).map(t => [t, C.male]));
    else if (i.tipo === 'colpo') righe.push([i.nascosta ? `−${p.cifra(massimo)} ${p.t('ui.aChissa')}` : i.tutti ? `−${minimo === massimo ? p.cifra(massimo) : `${p.cifra(minimo)}/${p.cifra(massimo)}`} ${p.t('ui.aTutti')}`   // dal colpo più leggero al più forte
      : `−${p.cifra(i.danno)} ${a(i.bersaglio)}${i.assorbito && !stretti ? ' ' + p.t('ui.scudo', { assorbito: i.assorbito }) : ''}`, C.male]);
    else if (i.tipo === 'carica') righe.push([`${p.t('ui.poi')} −${p.cifra(i.dannoDopo)} ${i.tutti ? p.t('ui.aTutti') : a(i.bersaglio)}`, C.male]);
    else if (i.tipo === 'scalda') righe.push([p.t('ui.calorePiu', { livelli: i.scalda }), C.calore]);
    else if (i.tipo === 'salda') righe.push(i.cupola ? [p.t(i.tutti ? 'ui.alzaTutti' : 'ui.alzaSe'), C.oro] : [p.t(i.tutti ? 'ui.saldaTutti' : 'ui.saldaSe', { lastre: i.lastre }), C.scudo]);
    else if (i.tipo === 'cura') righe.push([`+${p.cifra(i.cura)}${i.tutti ? ' ' + p.t('ui.aTutti') : ''}`, C.bene]);
    else if (i.tipo === 'scuda') righe.push([p.t('grafica.scontro.intenti.scudo', { scudo: p.cifra(i.scudo) }) + ' ' + (i.tutti ? p.t('ui.aTutti') : a(i.bersaglio)), C.scudo]);
    else if (i.tipo === 'provoca' && !stretti) righe.push([p.t('grafica.scontro.intenti.provoca'), C.oro]);
    else if (i.tipo === 'mescola' && !stretti) righe.push([p.t('grafica.scontro.intenti.mescola', { turni: i.turni }), C.male]);
    else if (i.tipo === 'ozia') righe.push(i.regala ? [p.t('ui.punto', { punti: i.regala }), C.bene] : [i.cura ? '+' + p.cifra(i.cura) : p.t('ui.innocuo'), C.bene]);
    else if (i.tipo === 'acclama') righe.push([p.t('ui.favoreMeno', { favore: segno(i.favore) }), C.calore]);
    else if (i.tipo === 'sfida') righe.push([a(i.bersaglio), C.male]);
    else if (i.tipo === 'prende') righe.push([p.t('grafica.presi.chi', { chi: i.presi.map(id => p.nome(id)).join(', ') }), C.male]);
    else if (i.tipo === 'riscrive' && !stretti) righe.push([p.t('ui.riscrive'), C.oro]);
    else if (i.tipo === 'scrive' && !stretti) righe.push([p.t('grafica.registro.mossa', { quanti: D.azioniNemici[i.azione].quanti || 1 }), C.male]);
    else if (i.tipo === 'posa' && !stretti) righe.push([p.t(R.regolaAttiva(p.stato, n)?.id === 'posa' ? 'grafica.regole.posa.dura' : 'ui.simettePosa'), C.oro]);
    else if (i.tipo === 'regge' && !stretti) righe.push([p.t('grafica.fondamenta.intento'), C.oro]);
    if (i.trucca && !stretti) righe.push([p.t('ui.trucca', { strati: i.trucca }), C.trucco]);
    // Che cosa succede oltre al colpo: le radici di chi è preso, il conto dei debiti, la posa finita senza che nessuno l'abbia colpito forte
    for (const [che, icona] of [['radici', 'radici'], ['interessi', 'moneta']]) if (i[che]) righe.push([p.t('grafica.regole.' + che, { danno: Math.max(...i[che].colpi.map(c => c.danno + c.assorbito)) }), C.male, null, null, icona]);
    if (i.premio) righe.push([p.t(`grafica.regole.${n.regge ? 'regge' : 'posa'}.finisce`, { parte: R.regolaAttiva(p.stato, n)?.premio.parte }), C.bene, null, null, 'regola']);
    if (i.perStrato) righe.push([p.t('ui.perStrato'), C.trucco]);
    if (i.accusa) righe.push([p.t('ui.accusa', { reati: i.accusa }), C.male]);
    if (i.perReato && !stretti) righe.push([p.t('ui.perReato'), C.male]);
    if (i.ritarda) {                          // con più bersagli, il più spostato
      const posti = (i.colpi || []).map(c => c.posti).filter(x => x !== undefined);
      righe.push([p.t('ui.ritarda'), C.scudo, posti.length && { verso: 1, posti: Math.max(...posti) }]);
    }
    if (i.pubblico) righe.push([p.t('ui.pubblicoDecide'), C.calore]);
    if (i.rotte) righe.push([p.t('ui.rotteDecidono'), C.scudo]);
    if (i.scaldaSe) righe.push([p.t('ui.calorePiu', { livelli: i.scaldaSe }), C.calore]);
    if (i.sfoga) righe.push([p.t('ui.sfoga'), C.calore]);
    if (i.riflesso && !stretti) righe.push([p.t('grafica.riflette', { danno: i.riflesso }), C.scudo, null, null, 'rimanda']);
    if (i.lento) righe.push([p.t('grafica.pozzo.lento', { turni: i.lento }), C.scudo, null, null, 'lento']);
    if (i.scotta) righe.push([p.t('grafica.pozzo.scotta', { turni: i.scotta }), C.marchio, null, null, 'scotta']);
    // Chi colpisce subito dopo è già contato nel danno: qui si dice chi è
    if (i.segue) righe.push([p.t('grafica.scontro.intenti.segue', { chi: p.nome(i.segue) }), C.male, null, null, 'ruoloSpalla']);
    if (i.succhia) righe.push([p.t('grafica.scontro.intenti.succhia'), C.bene, null, null, 'cura']);
    if (i.scoppia) righe.push([p.t('grafica.scontro.intenti.scoppia'), C.calore, null, null, 'scoppia']);
    if (i.para) righe.push([p.t('ui.para', { chi: p.nome(R.parante(p.stato).id) }) + (i.perfora ? ', ' + p.t('grafica.pozzo.salva', { numero: p.salverebbe(i.para) }) : ''), C.intesa]);
    if (i.alPostoDi && !stretti && !(i.perfora && i.colpi.length > 3)) righe.push([p.t('ui.protegge', { chi: p.nome(i.alPostoDi) }), C.tenue]);
    return righe;
  },
  iconaIntento(i, n) {
    const dei = { provoca: 'provocaNemico', scuda: 'dono', rianima: 'rialzato', mescola: 'carteCoperte' }[i.tipo];   // chi ha un ruolo tra i nemici
    if (dei || i.scoppia) return dei || 'scoppia';
    return i.tipo === 'prende' ? 'preso' : i.perfora ? 'perfora' : i.tipo === 'scalda' || i.sfoga ? 'calore' : i.tipo === 'colpo' ? aspettoDi(inScena(n)).icona || aspettoDi(inScena(n)).modo : i.tipo === 'cura' ? 'cura' : i.tipo === 'carica' ? 'carica' : i.tipo === 'acclama' ? 'pubblico' : i.tipo === 'sfida' ? 'sfida' : i.tipo === 'posa' ? 'posa' : i.tipo === 'regge' ? 'regge' : i.tipo === 'riscrive' ? 'legge' : i.tipo === 'scrive' ? 'fossa' : i.tipo === 'ozia' ? (i.regala ? 'punto' : 'cura') : i.tipo === 'salda' ? (i.cupola ? 'cupola' : 'vetro') : 'altro';
  },
  // Le stesse righe in breve: al posto di "a John" c'è il suo volto (la quarta voce, un elenco), e il nome della mossa si salta se è un attacco e basta
  righeBrevi(i, n, stretti) {
    const righe = this.righeCorte(i, n, stretti).filter(r => r[4] !== 'rimanda'), colpo = righe.find(r => r[1] === ASPETTO.colori.male), tanti = R.vivi(this.partita.stato.nemici).length > 2;
    if (!tanti || !colpo) return righe;       // in tre o più gli effetti diventano icone accanto al danno, o i riquadri si coprirebbero
    const effetti = righe.filter(r => r[4] && r !== colpo && r[4] !== this.iconaIntento(i, n));   // l'icona grande lo dice già
    colpo[5] = effetti.map(r => r[4]);
    return righe.filter(r => r === colpo || !r[4]);
  },
  righeCorte(i, n, stretti) {
    const p = this.partita, [nome, ...altre] = this.righeIntento({ ...i, alPostoDi: null }, n, stretti), uno = i.bersaglio && !i.tutti && !i.nascosta && !i.perfora;
    if (uno && i.colpi?.every(c => c.intoccabile && !c.danno) && ['colpo', 'carica'].includes(i.tipo)) altre[0] = [p.t('ui.immune'), altre[0][1], null, [i.bersaglio]];
    else if (uno && i.tipo === 'colpo') altre[0] = ['−' + p.cifra(i.danno), altre[0][1], null, [i.bersaglio]];
    else if (uno && i.tipo === 'carica') altre[0] = [`${p.t('ui.poi')} −${p.cifra(i.dannoDopo)}`, altre[0][1], null, [i.bersaglio]];
    else if (i.tipo === 'sfida') altre[0] = ['', altre[0][1], null, [i.bersaglio]];
    // Un colpo che attraversa: dal primo che lo prende all'ultimo, con tutti i volti in fila. Quanto fa a ognuno si legge sulle schede e nel foglio
    if (i.perfora && i.colpi.length) {
      const fila = R.fila(p.stato).map(e => e.id), colpi = [...i.colpi].sort((a, b) => fila.indexOf(a.id) - fila.indexOf(b.id)), [primo, ultimo] = [colpi[0], colpi.at(-1)].map(c => c.danno);
      const dopo = altre.slice(this.righeColpi(i, stretti).length);
      return [[p.nomeAzione(i.azione, i.chi), nome[1]], [`−${p.cifra(primo)}${ultimo === primo ? '' : '/' + p.cifra(ultimo)}`, ASPETTO.colori.male, null, colpi.map(c => c.id)], ...dopo];
    }
    if (['posa', 'riscrive', 'scrive'].includes(i.tipo)) return [nome];   // lo dice già il nome
    return COMUNI.includes(i.azione) && altre.length ? altre : [nome, ...altre];
  },
  // Un riquadro per ogni cosa che può fare: { righe, icona, segno, spento, cade, l, h }
  riquadriIntento(n, stretti, corte) {
    const p = this.partita;
    return p.intenti(n.id).map(({ i, spento, coperta, segno }) => {
      const tutte = coperta ? [['?', ASPETTO.colori.testo]] : this.righeBrevi(i, n, stretti), senza = corte && tutte.length > 1 && !tutte[0][3] ? tutte.slice(1) : tutte, righe = corte === 2 ? this.righeStrette(senza) : senza;
      const larga = r => this.larga(r[0]) + (r[2] ? this.largaFreccia(r[2]) + 5 : 0) + (r[3] ? 3 + r[3].length * 21 : 0) + (r[5]?.length || 0) * 17;
      return { righe, spento, segno, icona: coperta ? 'altro' : this.iconaIntento(i, n), cade: !coperta && i.cade && (i.tutti ? !p.nascosti?.length : !p.vitaNascosta(i.bersaglio)),
               l: Math.max(...righe.map(larga)) + 26 + (segno ? 16 : 0), h: righe.reduce((t, r) => t + this.altaRiga(r), 5) };
    });
  },
  // Il più basso possibile: i nomi al posto dei volti, e di un turno ritardato resta la freccia
  righeStrette(righe) {
    const prima = righe.find(r => r[3]), mosso = righe.find(r => r[2]);
    if (!prima || (mosso && mosso !== prima && prima[3].length > 1)) return righe;
    return righe.filter(r => r === prima || r !== mosso).map(r => (r === prima ? [`${r[0]} ${r[3].map(id => this.partita.nome(id)).join(', ')}`.trim(), r[1], mosso?.[2], null, r[4], r[5]] : r));
  },
  altaRiga(r) { return r[3] ? 21 : 13; },
  // Che cosa faranno al loro turno. Lo stato delle regole è già avanti mentre si anima: si mostra solo quando sono allineati.
  // Ognuna cerca posto dopo le altre: se in quest'ordine una ne copre un'altra, si prova a cominciare da un'altra
  // Se si coprono comunque: tutte in fila, poi le stesse prove senza i nomi delle mosse, che stanno anche nel foglio, e in ultimo su una riga sola
  disponiIntenti(posti, presi) {
    const quali = posti.filter(({ n }) => this.partita.intenti(n.id).length && !this.inBreve(n));
    let migliore = null;
    for (const corte of [0, 1, 2]) {
      const nuovi = quali.map(q => ({ ...q, ...this.misureIntento(q.n, corte) })), prova = this.provaOrdini(nuovi, presi), fila = prova?.coperti && this.inFila(nuovi, presi);
      if (fila) prova.messi = fila, prova.coperti = 0;
      if (!migliore || prova.coperti < migliore.coperti) migliore = prova;
      if (!migliore?.coperti) break;
    }
    const messi = migliore?.messi || [];
    for (const { q, posto } of messi) { presi.push(posto); this.postiIntento.set(q.n.id, posto); }
    for (const { q, posto } of messi) this.intento(q, posto);
  },
  provaOrdini(nuovi, presi) {
    let migliore = null;
    for (const ordine of ordini(nuovi)) {
      const occupati = [...presi], messi = ordine.map(q => { const r = this.postoIntento(q, occupati); occupati.push(r.posto); return { q, ...r }; }), coperti = messi.filter(m => m.copre).length;
      if (!migliore || coperti < migliore.coperti) migliore = { messi, coperti };
      if (!coperti) break;
    }
    return migliore;
  },
  // Quando una coprirebbe comunque un'altra: quelle alte una accanto all'altra in una riga sola, spinte da destra verso la squadra, e le basse dove trovano posto. null se neanche così ci stanno
  inFila(nuovi, presi) {
    const F = this.scena.formato, [sinistra, destra] = this.bordi(), cima = F.inquadra[1] + F.cima + (F.cima ? 4 + this.inVista().length * 26 : 38), massima = Math.max(...nuovi.map(q => q.h));
    for (const stacco of [2, 0]) for (const alte of [nuovi, nuovi.filter(q => q.h === massima)]) {
      const fila = [...alte].sort((a, b) => b.attore.casa.x - a.attore.casa.x), altre = nuovi.filter(q => !alte.includes(q));
      for (let y = Math.min(...fila.map(q => q.targa[1] - q.h - 3)); y >= cima; y -= 2) {
        let fine = destra;
        const messi = fila.map(q => { const x = Math.min(Math.round(q.attore.casa.x - q.l / 2), fine - q.l); fine = x - stacco; return { q, posto: [x, y, q.l, q.h], copre: false }; });
        if (fine + stacco < sinistra || messi.some(({ posto: [x, , l, h] }) => presi.some(p => x < p[0] + p[2] && p[0] < x + l && y < p[1] + p[3] && p[1] < y + h))) continue;
        const occupati = [...presi, ...messi.map(m => m.posto)];
        for (const q of altre) { const m = this.postoIntento(q, occupati); occupati.push(m.posto); messi.push({ q, ...m }); }
        if (!messi.some(m => m.copre)) return messi;
      }
    }
    return null;
  },
  misureIntento(n, corte) {
    const p = this.partita, F = this.scena.formato;
    const vivi = R.vivi(p.stato.nemici), stretti = vivi.length > 3 || (vivi.length > 2 && F.largo < 380) || vivi.filter(x => D.nemici[x.tipo].capo).length > 1 || (vivi.length > 2 && vivi.some(x => p.previsioni[x.id]?.perfora && p.previsioni[x.id].colpi.length > 3));   // con quattro nemici, tre su uno schermo stretto o insieme a un colpo che ne attraversa tanti, o due boss, solo l'essenziale: altrimenti un'intenzione copre l'altra
    const riquadri = this.riquadriIntento(n, stretti, corte);
    return { riquadri, l: Math.max(...riquadri.map(q => q.l)), h: riquadri.reduce((t, q) => t + q.h + 2, -2) };
  },
  // { posto, copre }: dove va un'intenzione, e se lì copre qualcosa perché di libero non c'era niente
  postoIntento({ attore, targa, l, h }, presi) {
    const F = this.scena.formato;
    const [sinistra, destra] = this.bordi(), { x: cx, y: cy } = attore.casa, cima = F.inquadra[1] + F.cima + (F.cima ? 4 + this.inVista().length * 26 : 38);
    const libero = (r, m) => presi.every(q => r[0] + r[2] + m <= q[0] || q[0] + q[2] + m <= r[0] || r[1] + r[3] + m <= q[1] || q[1] + q[3] + m <= r[1]);
    const base = targa[1] - h - 3;
    let posto = null;
    const vicino = [0, -14, 14, -28, 28, -42, 42, -60, 60, -80, 80], lontano = [100, 125, 150, 175, 200, 225, 250].flatMap(d => [-d, d]);
    // Più lontano solo se accanto non c'è proprio posto, e attaccati agli altri solo se non ce n'è nemmeno lì
    for (const [scarti, passo, margine] of [[vicino, 4, 2], [lontano, 4, 2], [[...vicino, ...lontano], 1, 0]]) for (let su2 = 0; !posto && (!su2 || base - su2 >= cima); su2 += passo)
      for (const dx of scarti) {
        const r = [Math.max(sinistra, Math.min(destra - l, Math.round(cx - l / 2 + dx))), Math.max(cima, base - su2), l, h];   // se sopra non ci sta, si mette di fianco
        if (libero(r, margine)) { posto = r; break; }
      }
    // Un capo altissimo, con il nome già in cima: si mette al suo fianco, tra lui e la squadra, dove non copre nessuno
    const { fianco } = attore.a;
    for (let y = Math.max(cima, base); !posto && y + h < cy - 20; y += 4) for (const x of [cx - fianco - l - 4, cx + fianco + 4, cx - fianco - l - 24, cx + fianco + 24, cx - fianco - l - 44]) {
      const r = [Math.round(x), y, l, h];
      if (x >= sinistra && x + l <= destra && libero(r, 1)) { posto = r; break; }
    }
    if (!posto && base < cima) {                // e se nemmeno lì c'è posto, addosso a lui: sotto alla sua vita, che così si legge
      const r = [Math.max(sinistra, Math.min(destra - l, Math.round(cx - l / 2))), targa[1] + targa[3] + 2, l, h];
      if (r[1] + h < cy - 20 && libero(r, 1)) posto = r;
    }
    return posto ? { posto, copre: false } : { posto: [Math.max(sinistra, Math.min(destra - l, Math.round(cx - l / 2))), Math.max(cima, base), l, h], copre: true };
  },
  intento({ t: { g, pezzi }, su, attore, targa, riquadri, l, h }, posto) {
    const p = this.partita, C = ASPETTO.colori, { x: cx, y: cy } = attore.casa;
    const x = posto[0] - cx, y = posto[1] - cy, sotto = targa[1] - cy;
    if (sotto - (y + h) > 4) {                // il filo che lo lega al nemico. Se sotto ce n'è un'altra le passa di fianco, quando può
      const altre = [...this.postiIntento.values()].filter(r => r !== posto && r[1] < cy + sotto && posto[1] + h < r[1] + r[3]), libero = X => altre.every(([a, , la]) => cx + X + 2 <= a || a + la <= cx + X), da = x + 4, fino = x + l - 6, dritto = Math.max(da, Math.min(fino, 0));
      const X = Array.from({ length: Math.max(1, fino - da + 1) }, (_, k) => da + k).sort((a, b) => Math.abs(a - dritto) - Math.abs(b - dritto)).find(libero) ?? dritto;
      g.fillStyle(C.bordo); g.fillRect(X, y + h, 2, sotto - y - h);
    }
    let su2 = y;
    for (const q of riquadri) {
      this.scheda(x, su2, l, q.h, C.scheda, q.cade && !q.spento ? C.male : C.bordo, g, q.cade && !q.spento ? 2 : 1);
      const disegna = (nome, X) => { const o = this.scena.add.image(X, su2 + Math.floor(q.h / 2) - 6, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(nome)).setOrigin(0); pezzi.add(o); if (q.spento) o.setAlpha(0.4); };
      disegna(q.icona, x + 5);
      if (q.segno) disegna(q.segno, x + l - 18);
      let yy = su2 + 3;
      for (const r of q.righe) {
        const [testo, colore, mosso, volti, , effetti] = r, tinta = q.spento ? C.tenue : colore, X = x + 21;
        su(X, yy + (volti ? 5 : 1), testo, tinta);
        if (mosso) this.freccia(g, su, X + 5 + this.larga(testo), yy + 1, mosso);
        (volti || []).forEach((id, k) => {
          const vx = X + this.larga(testo) + (testo ? 4 : 0) + k * 21, u = p.vista.get(id);
          g.fillStyle(this.colore(u)); g.fillRect(vx, yy, 20, 20);
          const o = this.ritratto(vx, yy, u);
          this.pezzi.remove(o); pezzi.add(o);
          if (q.spento) o.setAlpha(0.4);
        });
        (effetti || []).forEach((nome, k) => {
          const o = this.scena.add.image(X + this.larga(testo) + 4 + (volti ? volti.length * 21 + (testo ? 3 : 0) : 0) + k * 17, yy + (volti ? 4 : 0), ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(nome)).setOrigin(0);
          pezzi.add(o);
          if (q.spento) o.setAlpha(0.4);
        });
        yy += this.altaRiga(r);
      }
      su2 += q.h + 2;
    }
  },
});
