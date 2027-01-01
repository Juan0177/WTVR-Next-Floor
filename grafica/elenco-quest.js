/* ELENCO DELLE QUEST: che cosa c'è da fare, a che punto si è e dove si va. Qui non si disegna niente: la pagina è in pagina-quest.js, l'obiettivo e il segno nel villaggio in segui-quest.js.
   Nessuna quest ha un suo stato salvato: ogni volta si ricava dai progressi e dalle scene già viste, quindi vale anche per i salvataggi di prima. Si salvano solo quale si segue e quali si sono già lette (partita.quest).

   Una quest nuova è una voce in VOCI, una icona in ASPETTO.quest.icone e le sue parole in grafica.elencoQuest.voci di testi.js, EN e IT:
     c(p)        se c'è già. Finché non c'è non se ne parla: niente anticipazioni
     passi(p)    in ordine. Ognuno { id, fatto, ... }: il testo è passi.<id>, e con "conta: [quanti, su quanti]" si vede anche il conto (fatto si ricava da lì)
                 valori: per il testo. chiuso: la zona da finire prima, o true se basta aspettare. nascosto: finché non tocca a lui non si vede. meta: dove si va, se non è quella della quest
     meta(p)     dove si va: { torre }, { chi } per una persona, { apri } per una cosa da usare, { tomba }, { indizio }. luogo: la voce di "dove" nei testi
     attesa(p)   perché adesso è ferma, una voce di "attese" nei testi
     premio(p)   valori per il testo del premio. Senza, il premio non c'è */
const Quest = {
  // --- Ciò che serve a più di una -------------------------------------------
  finita: (p, regione) => p.progressi.completate[regione] > 0,
  capiDi: regione => [...new Set(R.pianiDi(regione).flatMap(x => x.gruppi || []).flatMap(g => g.nemici))].filter(id => R.rango(id)),
  // La prima zona non ancora finita tra quelle che portano qualcosa
  prossima: (p, regioni) => Object.keys(D.regioni).find(id => regioni.has(id) && !Quest.finita(p, id)),
  eroi: p => Object.keys(D.personaggi).filter(id => !R.dellaGilda(id) && R.disponibile(p.progressi, id)),
  // Chi si assume alla sede: quelli della gilda e, più avanti, chi viene con i due della storia, dopo averli trovati. attesi: ce ne sono ancora da trovare. Il capitano no, ha una quest sua
  daAssumere: p => (R.conSede(p.progressi) ? R.inVendita(p.progressi) : R.primiGilda).filter(id => id !== DATI.gilda.quest.chi),
  attesi: p => R.inAttesa(p.progressi).length > 0,
  assunto: ({ progressi: q }, id) => !!(R.comprabile(id) ? q.reclute : q.gilda)?.includes(id),
  // Ha già usato delle rune dai nani
  haUsatoRune: q => q.runeUsate > 0,
  buco: { buco: true, luogo: 'buco' },         // le scale al centro di Ribalta
  gilda: p => (R.conSede(p.progressi) ? { chi: 'capogilda', luogo: 'gilda' } : { apri: 'gilda', luogo: 'cantiere' }),

  // Ogni zona della torre è una quest della storia
  zona(id) {
    const { stagioni } = D.regioni[id], giu = R.rovescia(id), testi = giu ? 'zonaGiu' : 'zona';   // giu: le aree sotto Ribalta, dove va la gilda
    return {
      gruppo: 'storia', testi, icona: testi, valori: p => ({ zona: p.nomeRegione(id) }), meta: () => (giu ? Quest.buco : { torre: true, luogo: 'torre' }),
      c: p => Quest.finita(p, id) || (R.regioneAperta(p.progressi, id) && (!giu || p.scene.includes('ribalta'))),
      attesa: p => giu && p.progressi.rapito && 'insieme',
      passi(p) {
        const { progressi: q } = p, fine = Quest.finita(p, id), chi = R.conSede(q) ? q.gilda.length : 0, posti = R.postiGilda(q, id);
        const capi = Quest.capiDi(id), ultimo = D.regioni[id].capo, nomi = lista => lista.map(x => p.t(`nemici.${x}.nome`)).join(p.t('grafica.elencoQuest.e')), noto = lista => lista.every(x => R.conosciuto(q, x));
        const capo = (passo, lista) => { const piano = R.pianiDi(id).findIndex(x => x.gruppi?.some(g => g.nemici.some(n => lista.includes(n)))) + 1; return { id: passo + (noto(lista) ? 'Noto' : ''), fatto: fine || lista.every(x => q.vinti[x] > 0), valori: { piano, chi: nomi(lista) } }; };
        return [
          // Finché la gilda lavora a Ribalta una seconda squadra non c'è: prima si finisce là sotto
          ...(stagioni && !fine ? [...(R.conSede(q) || R.gildaAperta(q) ? [] : [{ id: 'ribalta', fatto: false, meta: p.scene.includes('ribalta') ? Quest.buco : { verso: ['ribalta'], luogo: 'corriera' } }]), { id: 'sede', fatto: R.conSede(q), valori: { costo: DATI.gilda.costo }, meta: Quest.gilda(p), nascosto: !R.gildaAperta(q) }, { id: 'persone', conta: [Math.min(chi, posti), posti], meta: Quest.gilda(p), nascosto: !R.gildaAperta(q) && !R.conSede(q) }] : []),
          capo('guardiano', capi.filter(x => x !== ultimo)), { ...capo('boss', [ultimo]), fatto: fine },
        ];
      },
      premio: p => (giu ? !R.conSede(p.progressi) : R.uniciDi(id).length > 0) && {},
    };
  },

  // Le quest che non sono una zona. Nell'elenco stanno in quest'ordine
  VOCI: {
    // Ribalta: la lettera e la prima corriera. Chi ha già finito le Fondamenta ci è stato per forza
    corriera: {
      gruppo: 'storia', c: p => R.ribaltaAperta(p.progressi), meta: () => ({ verso: ['ribalta'], luogo: 'corriera' }),
      passi(p) {
        const { scene } = p, stato = scene.includes('ribalta'), firmato = scene.includes('registroGiu');
        return [{ id: 'lettera', fatto: stato || scene.includes('lettera') }, { id: 'viaggio', fatto: stato || firmato }, { id: 'registro', fatto: firmato, meta: Quest.buco }];
      },
      attesa: p => p.progressi.rapito && 'insieme',
    },
    // Finite le tre aree: la proposta di John e Jane, e un tetto nel borgo. Chi il tetto ce l'aveva ha solo da parlare
    nuovaSede: {
      gruppo: 'storia', c: p => R.gildaAperta(p.progressi) && p.scene.includes('ribalta'), meta: p => Quest.gilda(p), valori: () => ({ costo: DATI.gilda.costo }),
      passi: p => [{ id: 'proposta', fatto: p.scene.includes('proposta'), meta: Quest.buco }, { id: 'cantiere', fatto: R.conSede(p.progressi) }],
      attesa: p => p.progressi.rapito && 'insieme',
    },
    stampede: {
      gruppo: 'storia', c: p => R.stampedeArrivata(p.progressi), meta: () => ({ apri: 'stampede', luogo: 'fossa' }),
      passi(p) {
        const { stampede: s } = p.progressi, vinta = s.vinte > 0;
        return [...(s.persa && !vinta ? [{ id: 'giardino', fatto: false, meta: { torre: true, luogo: 'torre' } }] : []), { id: 'vinci', fatto: vinta, valori: { ondate: R.ondateStampede?.length || 4 } }];
      },
      premio: () => ({ essenza: R.premioStampede(R.nuoviProgressi()) }),
    },
    rapito: {
      gruppo: 'storia', c: p => !!p.progressi.rapito || !!p.progressi.liberato, meta: () => ({ torre: true, luogo: 'torre' }),
      valori: p => ({ manca: p.nomeEroe(p.progressi.rapito || p.progressi.liberato) }),
      passi(p) {
        const { vinti, liberato } = p.progressi, { zona } = D.rapimento, [guardiana] = Quest.capiDi(zona), libero = !!liberato;
        return [{ id: 'pozzo', fatto: libero || Quest.finita(p, D.regioni[zona].dopo) }, { id: 'guardiana', fatto: libero || vinti[guardiana] > 0, nascosto: true }, { id: 'entita', fatto: libero, nascosto: true }];
      },
    },

    // I posti del villaggio, ognuno con ciò che vi si migliora
    lezioni: {
      gruppo: 'secondarie', c: () => true, meta: () => ({ torre: true, luogo: 'torre' }),
      passi(p) {
        const aperte = R.lezioni.filter(id => R.lezioneAperta(p.progressi, id)), fatte = aperte.filter(id => p.lezioni.includes(id));
        return [{ id: 'fai', conta: [fatte.length, aperte.length] }, ...(aperte.length < R.lezioni.length ? [{ id: 'altre', fatto: false, chiuso: true }] : [])];
      },
    },
    albero: {
      gruppo: 'secondarie', c: p => p.progressi.essenza > 0 || p.progressi.nodi.length > 0, meta: () => ({ apri: 'albero', luogo: 'albero' }),
      passi(p) {
        const { progressi: q } = p, tutti = R.rami(q).filter(ramo => R.conSede(q) || !R.dellaGilda(ramo)).flatMap(R.ramo), aperti = tutti.filter(id => R.nodoAperto(q, id)), presi = aperti.filter(id => q.nodi.includes(id));
        const manca = Quest.prossima(p, new Set(tutti.map(id => D.nodi[id].regione).filter(Boolean)));
        return [{ id: 'primo', fatto: presi.length > 0 }, { id: 'tutti', conta: [presi.length, aperti.length] }, ...(manca ? [{ id: 'altri', fatto: false, chiuso: manca }] : [])];
      },
    },
    negozio: {
      gruppo: 'secondarie', c: () => true, meta: () => ({ chi: 'mercante', luogo: 'negozio' }),
      passi(p) {
        const { progressi: q } = p, eroi = Quest.eroi(p), pezzi = eroi.flatMap(id => Object.values(q.equip[id])).filter(id => R.livelloMassimo(q, id) > 0);
        const zone = new Set(eroi.flatMap(id => Object.values(q.equip[id])).flatMap(id => D.gear[id].livelli).map(l => l.dopo).filter(Boolean)), manca = Quest.prossima(p, zone);
        return [{ id: 'primo', fatto: Object.keys(q.gear).some(id => q.gear[id] > 0 && !D.gear[id].unico && !R.dellaGilda(D.gear[id].per)) },
          { id: 'massimo', conta: [pezzi.filter(id => q.gear[id] >= R.livelloMassimo(q, id)).length, pezzi.length] },
          { id: 'emporio', fatto: R.livelloVillaggio(q) > 1, chiuso: 'fucina' }, ...(manca ? [{ id: 'altri', fatto: false, chiuso: manca }] : [])];
      },
    },
    sala: {
      gruppo: 'secondarie', c: p => R.bottegaAperta(p.progressi), meta: () => ({ chi: 'ottavia', luogo: 'sala' }),
      passi(p) {
        const { progressi: q } = p, eroi = Quest.eroi(p), chiuso = id => { const s = R.sezioniBottega(q).find(x => x.id === id); return !s || s.aperta ? undefined : s.dopo; };
        const vendute = R.listinoUlti(q).filter(u => !['zona', 'chiusa', 'persone'].includes(u.blocco)), gear = eroi.flatMap(id => R.inBottega(q, id));
        const passo = (id, sezione, x) => (sezione in D.bottega.sezioni ? [{ id, chiuso: chiuso(sezione), ...x }] : []);
        return [{ id: 'conosci', fatto: p.scene.includes('ottavia') }, ...passo('prima', 'ulti', { fatto: q.ultiComprate.length > 0 }),
          ...passo('ulti', 'ulti', { conta: [vendute.filter(u => u.blocco === 'presa').length, vendute.length] }),
          ...passo('nodo', 'albero', { fatto: Object.keys(D.bottega.rami).some(ramo => R.ramo(ramo).some(id => q.nodi.includes(id))) }),
          ...passo('gear', 'gear', { fatto: gear.some(id => q.gear[id] > 0) })];
      },
    },
    // Dove si vincono le rune. Una discesa vinta non si segna da nessuna parte: lo dicono le rune, avute o già usate
    vena: {
      gruppo: 'secondarie', c: p => R.substatAperte(p.progressi), meta: () => ({ apri: 'vena', luogo: 'vena' }),
      passi(p) {
        const { progressi: q } = p, usate = Quest.haUsatoRune(q);
        return [{ id: 'conosci', fatto: p.scene.includes('minatrice'), meta: { chi: 'minatrice', luogo: 'minatrice' } }, { id: 'vinci', fatto: usate || q.rune > 0, valori: { scontri: D.vena.piani.length } },
          { id: 'usa', fatto: usate, meta: { chi: 'minatrice', luogo: 'minatrice' } }];
      },
      premio: () => ({ rune: D.vena.rune }),
    },
    fabbro: {
      gruppo: 'secondarie', c: p => R.forgiaAperta(p.progressi), meta: () => ({ chi: 'fabbro', luogo: 'fabbro' }),
      passi(p) {
        const { progressi: q } = p, eroi = Quest.eroi(p), { livelli } = D.forgia, tempre = eroi.reduce((t, id) => t + (q.tempra[id] || 0), 0);
        return [{ id: 'prima', fatto: tempre > 0 }, { id: 'tutti', conta: [tempre, eroi.length * livelli.length] }, { id: 'sovratempra', conta: [eroi.filter(id => q.sovratempra.includes(id)).length, eroi.length] },
          ...eroi.flatMap(chi => R.temprePersonali(chi).map(({ id }) => ({ id, fatto: !!q[id], valori: { chi: p.nomeEroe(chi) } })))];
      },
    },
    gilda: {
      gruppo: 'secondarie', c: p => R.gildaAperta(p.progressi) || R.conSede(p.progressi), meta: p => Quest.gilda(p),
      passi(p) {
        const chi = Quest.daAssumere(p), tutti = Object.keys(D.personaggi).filter(id => R.comprabile(id) || R.dellaGilda(id)), manca = Quest.prossima(p, new Set(tutti.map(id => D.personaggi[id].dopo).filter(Boolean)));
        return [{ id: 'sede', fatto: R.conSede(p.progressi), valori: { costo: DATI.gilda.costo } }, { id: 'assumi', conta: [chi.filter(id => Quest.assunto(p, id)).length, chi.length] }, ...(Quest.attesi(p) ? [{ id: 'attesi', fatto: false, chiuso: true }] : []), ...(manca ? [{ id: 'altri', fatto: false, chiuso: manca }] : [])];
      },
      attesa: p => R.conSede(p.progressi) && Quest.attesi(p) && Quest.daAssumere(p).every(id => Quest.assunto(p, id)) && 'carro',
    },
    // Gli otto che non sono mai arrivati (carro.js, ingaggi.js): un passo per capitolo. L'ultimo si vede quando il Caporale è venuto a riscuotere
    ingaggi: {
      gruppo: 'secondarie', c: p => R.ingaggiAperti(p.progressi), meta: () => ({ apri: 'ingaggi', luogo: 'carro' }),
      passi: p => R.capitoli.map(id => ({ id, fatto: p.progressi.ingaggi.includes(id), nascosto: !DATI.ingaggi.capitoli[id].chi && !p.scene.includes('caporale') })),
      premio: p => ({ premio: p.cifra(DATI.ingaggi.premio) }),
    },
    // Il sesto della gilda. Come si trova si legge solo dopo che il capogilda l'ha detto, e il suo nome solo dopo che l'ha detto lui
    mancante: {
      gruppo: 'secondarie', c: p => R.conSede(p.progressi), meta: p => Quest.gilda(p),
      valori: p => ({ nome: p.scene.includes('moneta') ? p.nomeEroe(DATI.gilda.quest.chi) : p.t('grafica.elencoQuest.voci.mancante.ignoto') }),
      passi(p) {
        const { progressi: q } = p, { quest } = q, { chi, prima, poi } = DATI.gilda.quest, primi = R.primiGilda, preso = !!q.gilda?.includes(chi), saputo = preso || p.scene.includes('indizio') || p.scene.includes('passante') || quest > 2;
        const torre = { torre: true, luogo: 'torre' }, capo = regione => ({ chi: p.t(`nemici.${D.regioni[regione].capo}.nome`) });
        return [{ id: 'altri', fatto: saputo || primi.every(id => q.gilda?.includes(id)), conta: [primi.filter(id => q.gilda?.includes(id)).length, primi.length], valori: { quanti: primi.length } }, { id: 'chiedi', fatto: saputo, nascosto: true },
          { id: 'prima', fatto: saputo && (preso || quest > 0), valori: capo(prima), meta: torre, nascosto: !saputo }, { id: 'poi', fatto: saputo && (preso || quest > 1), valori: capo(poi), meta: torre, nascosto: !saputo },
          { id: 'sfida', fatto: preso || quest > 2, meta: { chi: 'passante', luogo: 'passante' }, nascosto: true }, { id: 'assumi', fatto: preso, valori: { prezzo: R.prezzoGilda(q, chi) }, nascosto: true }];
      },
      attesa: p => p.progressi.quest === 2 && p.progressi.rapito && 'insieme',
    },
    cimitero: {
      gruppo: 'secondarie', c: p => R.cimiteroAperto(p.progressi), meta: () => ({ chi: 'becchino', luogo: 'becchino' }),
      passi(p) {
        const { progressi: q } = p, aperte = R.tombe.filter(id => R.tombaAperta(q, id)), prossima = aperte.find(id => !q.ombre[id]), chiuse = R.tombe.length - aperte.length;
        return [{ id: 'parla', fatto: p.scene.includes('cimitero') || R.stampedeArrivata(q) }, { id: 'ombre', conta: [aperte.filter(id => q.ombre[id] > 0).length, aperte.length], meta: prossima ? { tomba: prossima, luogo: 'tomba', valori: { capo: p.nomeCapo(prossima) } } : { luogo: 'cimitero' } },
          ...(chiuse ? [{ id: 'altre', fatto: false, chiuso: true }] : [])];
      },
      premio: () => ({}),
    },
    strega: {
      gruppo: 'secondarie', c: p => R.stregaAperta(p.progressi), meta: () => ({ chi: 'strega', luogo: 'strega' }),
      passi(p) {
        const { progressi: q } = p, eroi = Quest.eroi(p), { livelli } = D.strega.prova, zone = Object.keys(D.regioni), svegli = n => eroi.filter(id => q.tratti.includes(R.trattiDi(id)[n])).length, quanti = n => eroi.filter(id => R.trattiDi(id)[n]).length;
        return [{ id: 'conosci', fatto: p.scene.includes('incontro') || q.prove > 0 },
          ...livelli.flatMap(({ regione }, i) => { const zona = zone[regione - 1], chiuso = Quest.finita(p, zona) ? undefined : zona; return [{ id: 'prova', fatto: q.prove > i, chiuso, valori: { numero: i + 1 } }, { id: 'tratti', conta: [svegli(i), quanti(i)], chiuso, valori: { numero: i + 1 }, nascosto: q.prove <= i }]; })];
      },
    },
    becchino: {
      gruppo: 'secondarie', c: p => p.scene.includes('pista') || p.scene.includes('riposo'), meta: () => ({ indizio: 'lapidi', luogo: 'pietre' }),
      passi(p) {
        const { scene } = p, riposa = scene.includes('riposo'), indizi = Object.keys(ASPETTO.borgo.indizi), trovati = indizi.filter(id => riposa || scene.includes(id)), manca = indizi.find(id => !trovati.includes(id));
        return [{ id: 'indizi', conta: [trovati.length, indizi.length], meta: manca && { indizio: manca, luogo: 'cimitero' } }, { id: 'scava', fatto: riposa || scene.includes('sepolti'), nascosto: true },
          { id: 'ombra', fatto: riposa || scene.includes('battuto'), nascosto: true, meta: { chi: 'becchino', luogo: 'pietre' } }, { id: 'riposo', fatto: riposa, nascosto: true, meta: { chi: 'becchino', luogo: 'pietre' } }];
      },
      attesa: p => p.progressi.rapito && 'insieme',
      premio: () => ({ essenza: D.cimitero.lascito }),
    },
    ritorni: {
      gruppo: 'secondarie', c: p => R.riportabili.length > 0 && Quest.finita(p, 'casa'), meta: () => ({ torre: true, luogo: 'torre' }),
      passi: p => [{ id: 'riporta', conta: [p.progressi.tornati.length, R.riportabili.length] }],
      attesa: p => p.progressi.rapito && 'insieme',
    },
    finali: {
      gruppo: 'secondarie', c: p => p.progressi.finali.length > 0, meta: () => ({ torre: true, luogo: 'torre' }),
      passi: p => [{ id: 'vedi', conta: [p.progressi.finali.length, D.finali.length] }],
    },
  },

  // Tutte quelle che già ci sono, pronte da leggere, nella lingua di chi gioca:
  // { id, gruppo, icona, stato, nome, testo, premio, passi: [{ testo, fatto, conta, chiuso }], adesso, altri, attesa, meta, dove }
  //   stato: 'attiva', 'ferma' (per ora non c'è niente da fare) o 'finita'. adesso: quale passo tocca, -1 se nessuno. altri: ce ne sono ancora che non si dicono
  tutte(p) {
    const zone = Object.keys(D.regioni).filter(id => id !== D.rapimento.zona && !R.rovescia(id)).map(id => ['zona.' + id, id]), storia = [], giu = Object.keys(D.regioni).filter(R.rovescia);
    for (const [id, zona] of zone) {          // Stampede e rapimento stanno dove succedono
      storia.push([id, this.zona(zona)]);
      // Ribalta si apre finito il Tribunale, e serve prima del Giardino
      if (zona === DATI.gilda.arrivo) storia.push(['corriera', this.VOCI.corriera], ...giu.map(x => ['zona.' + x, this.zona(x)]), ['nuovaSede', this.VOCI.nuovaSede]);
      if (zona === D.stampede.dopo) storia.push(...['stampede', 'rapito'].map(x => [x, this.VOCI[x]]));
    }
    return [...storia, ...Object.entries(this.VOCI).filter(([, v]) => v.gruppo !== 'storia')].filter(([, v]) => v.c(p)).map(([id, v]) => this.leggi(p, id, v));
  },
  leggi(p, id, v) {
    const T = 'grafica.elencoQuest.', V = `${T}voci.${v.testi || id}.`, valori = v.valori?.(p) || {};
    const passi = v.passi(p).map(x => ({ ...x, fatto: x.fatto ?? x.conta[0] >= x.conta[1] })), adesso = passi.findIndex(x => !x.fatto && !x.chiuso), attesa = passi.every(x => x.fatto) ? '' : v.attesa?.(p) || '';
    const stato = passi.every(x => x.fatto) ? 'finita' : adesso < 0 || attesa ? 'ferma' : 'attiva', visti = passi.filter((x, i) => x.fatto || i === adesso || !x.nascosto);
    const premio = v.premio?.(p), meta = (passi[adesso]?.meta || v.meta(p));
    const chiuso = ({ chiuso: z }) => (z === true || !z ? '' : R.regioneAperta(p.progressi, z) ? p.t(T + 'finisci', { zona: p.nomeRegione(z) }) : p.t(T + 'avanti'));
    return { id, gruppo: v.gruppo, icona: v.icona || id, stato, nome: p.t(V + 'nome', valori), testo: p.t(V + 'testo', valori), premio: premio ? p.t(V + 'premio', { ...valori, ...premio }) : '',
             passi: visti.map(x => ({ testo: p.t(`${V}passi.${x.id}`, { ...valori, ...x.valori }), fatto: x.fatto, conta: x.conta || null, chiuso: x.fatto ? '' : chiuso(x) })),
             adesso: stato === 'attiva' ? visti.indexOf(passi[adesso]) : -1, punto: passi.filter(x => x.fatto).length, altri: visti.length < passi.length, attesa: stato !== 'ferma' ? '' : p.t(T + 'attese.' + (attesa || 'dopo')),
             meta: stato === 'attiva' ? meta : null, dove: p.t(T + 'dove.' + meta.luogo, meta.valori) };
  },

  // --- Quale si segue, e quali sono nuove -----------------------------------
  // partita.quest: { segue, lette }. segue: un id, null finché non si sceglie (vale la prima della storia), false se non se ne vuole nessuna. lette: id -> a che punto era quando la si è letta
  nuovo: () => ({ segue: null, lette: {} }),
  // Dal salvataggio: ciò che non torna si lascia perdere
  letto(q) {
    const lette = q?.lette && typeof q.lette === 'object' ? Object.entries(q.lette).filter(([, n]) => Number.isInteger(n) && n >= 0) : [];
    return { segue: q?.segue === false || typeof q?.segue === 'string' ? q.segue : null, lette: Object.fromEntries(lette) };
  },
  // Quella scelta; finita o ferma, la prossima cosa da fare della storia, e se la storia aspetta la prima secondaria
  seguita(p, tutte = this.tutte(p)) {
    if (p.quest.segue === false) return null;
    const attive = tutte.filter(q => q.stato === 'attiva');
    return attive.find(q => q.id === p.quest.segue) || attive.find(q => q.gruppo === 'storia') || attive[0] || null;
  },
  segui(p, id) { p.quest.segue = id; p.salva(); },
  // Quelle attive che da quando si è aperto l'elenco sono arrivate o andate avanti
  nuove(p, tutte = this.tutte(p)) { return tutte.filter(q => q.stato === 'attiva' && p.quest.lette[q.id] !== q.punto).map(q => q.id); },
  leggiTutte(p, tutte = this.tutte(p)) {
    if (!this.nuove(p, tutte).length) return;
    p.quest.lette = Object.fromEntries(tutte.map(q => [q.id, q.punto]));
    p.salva();
  },
};
