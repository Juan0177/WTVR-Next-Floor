// Ciò che si legge del Mezzanino: il rapimento, chi resta solo, il ritorno, e la mossa da finire durante lo scontro. node --test prove/mezzanino-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const D = R.dati, ids = Object.keys(DATI.regioni), LINGUE = Object.keys(TESTI), DUE = ['lui', 'lei'], altro = id => (id === 'lui' ? 'lei' : 'lui'), niente = () => {};
const FORMATI = [[640, 360], [1280, 720], [360, 640], [412, 915]], PULITO = /[{}—–]|undefined|null|NaN|grafica\./, M = lingua => TESTI[lingua].grafica;
const avanza = new Map(JSON.parse(leggi('lib/carattere.json'))), larga = testo => [...testo].reduce((t, l) => t + (avanza.get(l.charCodeAt(0)) || 0), 0), formato = (l, a) => ASPETTO.formati[a > l ? 'verticale' : 'orizzontale'].disponi(l, a);
const { Pannello, ETICHETTE, Glossario, Introduzione } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'mossaDi', 'segno', 'Controller', 'document', 'aspettoDi', 'Effetti', 'Phaser', 'Partita', 'Foglio',
  ['mattoni.js', 'stati.js', 'glossario.js', 'legenda.js'].map(leggi).join('\n') + require('./pannello') + leggi('introduzione.js') + leggi('mezzanino.js') + '; return { Pannello, ETICHETTE, Glossario, Introduzione };')(
  ASPETTO, D, D, R, TESTI, id => D.skill[id] || D.ulti[id], n => (n > 0 ? '+' : '') + n, { modo: null }, { fullscreenEnabled: true }, id => ASPETTO.unita[id], { fai: niente, tocco: f => f() }, { TintModes: { FILL: 1 } }, Partita, class {});

// Vinta la prima Stampede, con tutto finito fino al Pozzo. preso: chi manca, se è già successo
function progressi(guida = 'lui', preso = false) {
  const p = R.nuoviProgressi();
  for (const id of ids.slice(0, ids.indexOf(D.rapimento.zona))) p.completate[id] = p.vinti[DATI.regioni[id].capo] = 1;
  p.stampede.vinte = 1;
  R.scegliGuida(p, guida);
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  if (preso) assert.equal(R.rapisci(p), altro(guida));
  for (const id of ['chierica', 'pietra', 'assassino']) R.scegliRecluta(p, id);
  return p;
}
const nomi = p => { p.squadra ??= { nomi: Object.fromEntries(Object.keys(D.personaggi).map(id => [id, ''])) }; const { nomeEroe } = p; p.nomeEroe = id => (DUE.includes(id) ? 'Bartolomeo' : nomeEroe.call(p, id)); return p; };   // il nome più lungo che si può dare

// --- Le parole ---
const forma = v => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])])) : typeof v), frasi = v => (typeof v === 'string' ? [v] : Object.values(v).flatMap(frasi));
test('le stesse voci in inglese e in italiano, senza trattini lunghi', () => {
  for (const quale of ['mezzanino', 'sole', 'introduzioniSole', 'aperture']) {
    assert.deepEqual(forma(M('it')[quale]), forma(M('en')[quale]), quale);
    for (const l of LINGUE) for (const f of frasi(M(l)[quale])) { assert.ok(f.trim(), `${l} ${quale}`); assert.doesNotMatch(f, /[—–]/); }
  }
});
test('ogni battuta ha chi la dice, e succede qualcosa solo dove c\'è una battuta', () => {
  for (const l of LINGUE) {
    for (const id of DUE) {
      const { rapimento, ritorno } = ASPETTO.mezzanino, a = rapimento[id], b = ritorno[id];
      assert.equal(M(l).mezzanino.rapimento[id].length, a.voci.length, `${l} rapimento ${id}`);
      assert.equal(M(l).mezzanino.ritorno[id].length, b.voci.length, `${l} ritorno ${id}`);
      assert.ok(a.esce < a.afferra && a.afferra < a.giu && a.giu < a.chiude && a.chiude < a.voci.length && b.sveglio < b.voci.length);
      assert.equal(a.voci[a.esce], 'entita', 'appena esce, saluta');
      assert.ok(!a.voci.slice(a.giu + 1).includes('preso'), 'da sotto non risponde più nessuno');
      assert.deepEqual([...new Set(a.voci.slice(a.chiude))], ['resta']);
    }
    assert.equal(M(l).introduzioni.mezzanino.length, ASPETTO.introduzioni.mezzanino.voci.length);
    for (const suoi of Object.values(M(l).introduzioniSole)) for (const righe of Object.values(suoi)) assert.equal(righe.length, 7, l);
  }
});
test('chi viene a prenderlo non si spiega: niente monete, desideri, patti, e nessun nome', () => {
  for (const l of LINGUE) for (const id of DUE) {
    const tutto = [M(l).mezzanino.rapimento[id], M(l).mezzanino.ritorno[id]].flat().join(' ');
    assert.doesNotMatch(tutto, l === 'it' ? /monet|desideri|patto|entità|torre|debit/i : /coin|wish|pact|entity|tower|debt/i, `${l} ${id}`);
    assert.ok(tutto.includes(l === 'it' ? (id === 'lui' ? 'Non lo prendo. Lo tengo da parte.' : 'Non la prendo. La tengo da parte.') : `I'm not taking ${id === 'lui' ? 'him' : 'her'}. I'm putting ${id === 'lui' ? 'him' : 'her'} aside.`), `${l} ${id}`);
  }
});
test('ogni battuta sta nel suo riquadro, nei quattro formati e con il nome più lungo', () => {
  for (const l of LINGUE) for (const [w, h] of FORMATI) {
    const F = formato(w, h), righe = F.largo > F.alto ? 3 : 4, S = schermata(l, w, h, niente), p = nomi(S.partita), largo = Math.min(F.largo - 12, 520) - 28;
    const prova = (chiave, volti, valori) => TESTI[l].grafica[chiave.split('.')[0]] && volti.forEach((volto, i) => {
      const detto = p.t(`grafica.${chiave}.${i}`, valori), quante = S.corpo.aCapo(detto, largo - (volto ? 62 : 0)).length;
      assert.doesNotMatch(detto, PULITO, `${l} ${chiave}.${i}`);
      assert.ok(quante <= righe, `${l} ${w}x${h} ${chiave}.${i}: ${quante} righe`);
    });
    for (const id of DUE) {
      for (const scena of ['rapimento', 'ritorno']) prova(`mezzanino.${scena}.${id}`, ASPETTO.mezzanino[scena][id].voci.map(v => v !== 'entita'));
      for (const zona of Object.keys(M(l).introduzioniSole)) if (M(l).introduzioniSole[zona][id]) prova(`introduzioniSole.${zona}.${id}`, ASPETTO.introduzioni[zona].voci.map(v => v !== 'targa'));
    }
    prova('introduzioni.mezzanino', ASPETTO.introduzioni.mezzanino.voci.map(v => v !== 'targa'));
  }
});

// --- Le scene ---
// Una partita senza stanza. salta: la scena finisce prima delle azioni, come con Esc; chiusa: si torna al titolo a metà
function partita(pr, { stato = null, scene = [], salta = false, chiusa = false } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua: 'it', progressi: pr, stato, scene, scoperte: [], fatto: [], salvati: 0, giro: 0, salva() { this.salvati++; }, schermate: { vai(x) { p.fatto.push(x); } }, borgo: { arriva(...x) { p.fatto.push(x.join()); } }, stanza: { attori: new Map(DUE.map(id => [id, { volta: niente, rialza: niente }])) } });
  p.scenaIn = async (luogo, piano, scena, chi) => { p.fatto.push({ luogo, chi: chi.map(c => c.id), voci: scena.voci, chiave: scena.chiave }); if (!salta && scena.azioni) for (const f of Object.values(scena.azioni)) if (/ritorno/.test(scena.chiave)) await f({ attesa: async () => {} }); return !chiusa; };
  return p;
}
test('il rapimento porta via chi non è la guida, una volta sola, anche se si salta', async () => {
  for (const guida of DUE) {
    const pr = progressi(guida), p = partita(pr, { salta: true, scene: ['quiete'] });
    await p.rapimento();
    assert.equal(pr.rapito, altro(guida));
    assert.deepEqual(p.fatto[0], { luogo: 'cimitero', chi: DUE, voci: ASPETTO.mezzanino.rapimento[altro(guida)].voci, chiave: 'grafica.mezzanino.rapimento.' + altro(guida) });
    assert.deepEqual(p.fatto.slice(1), ['borgo,torre', 'villaggio']);
    assert.ok(p.salvati && p.scene.includes('risorti'));
    p.fatto.length = 0;
    await p.rapimento();
    assert.deepEqual(p.fatto, ['villaggio'], 'la seconda volta non succede niente');
  }
});
test('chi chiude la pagina a metà la rivede; con una run in corso aspetta; chi ha già finito tutto la vede lo stesso', async () => {
  const pr = progressi(), a = partita(pr, { chiusa: true });
  await a.rapimento();
  assert.ok(!pr.rapito && !a.salvati && R.daRapire(pr));
  const b = partita(pr, { stato: R.iniziaRun(pr, 3, false, 'fucina') });
  await b.rapimento();
  assert.ok(!pr.rapito); assert.deepEqual(b.fatto, ['villaggio']);
  for (const id of ['casa', 'cima']) pr.completate[id] = 2;
  pr.finali = ['tetto'];
  await partita(pr).rapimento();
  assert.equal(pr.rapito, 'lei');
});
test('il ritorno si vede una volta, con chi torna per terra', async () => {
  for (const guida of DUE) {
    const pr = progressi(guida, true), p = partita(pr);
    assert.ok(!p.attendeRitorno(), 'finché manca');
    // Si torna davvero dalla run che lo ha liberato: chi era lo dice lei, anche se intanto si è cambiata la guida
    const s = p.stato = R.iniziaRun(pr, 5, false, 'mezzanino');
    s.piano = 5; s.fase = 'vittoria'; s.completate.mezzanino = 1; R.incassa(pr, s);
    assert.equal(s.liberato.chi, altro(guida)); assert.equal(pr.rapito, null);
    R.scegliGuida(pr, altro(guida));
    assert.ok(p.attendeRitorno());
    await p.ritorno();
    assert.equal(p.fatto[0].luogo, 'mezzanino'); assert.equal(p.fatto[0].chiave, 'grafica.mezzanino.ritorno.' + altro(guida));
    assert.ok(p.scene.includes('ritorno') && !p.attendeRitorno() && p.fatto.at(-1) === 'villaggio');
  }
});
test('l\'introduzione la dice chi è rimasto, con parole sue', () => {
  for (const l of LINGUE) for (const guida of DUE) for (const zona of ['mezzanino', 'pozzo', 'casa']) {
    const p = Object.assign(Object.create(Partita.prototype), { lingua: l, progressi: progressi(guida, true), stato: { eroi: [{ id: guida }] }, squadra: { nomi: Object.fromEntries(Object.keys(D.personaggi).map(id => [id, ''])) } }), scena = Introduzione.prototype.diZona(zona, p);
    assert.equal(scena.resta, guida);
    const io = Object.assign(Object.create(Introduzione.prototype), { partita: p, nomi: {}, resta: scena.resta, regione: zona });
    for (const v of scena.voci) { const { eroe } = io.chiParla(v); assert.ok(!eroe || eroe === guida || !DUE.includes(v), `${zona} ${v}: ${eroe}`); assert.notEqual(eroe, altro(guida)); }
    if (zona !== 'casa') scena.voci.forEach((v, i) => assert.doesNotMatch(p.t(`${scena.chiave || 'grafica.introduzioni.' + zona}.${i}`), PULITO));
  }
});

// --- Lo scontro ---
// Davanti all'Entità, con una mossa aperta. guida a terra: può finirla chiunque
function scontro({ guida = 'lui', lingua = 'it', l = 640, a = 360, come = 'forte', aTerra = false, altroStato = {} } = {}) {
  const pr = progressi(guida, true), stato = R.iniziaRun(pr, 5, false, 'mezzanino');
  stato.piano = 4; stato.fase = 'riposo'; R.riposa(stato, 'cura');
  assert.equal(stato.piano, 5);
  const capo = stato.nemici.find(n => n.tipo === 'entita');
  if (aTerra) stato.eroi.find(e => e.id === guida).pv = 0;
  Object.assign(stato, { fase: 'azione', attore: aTerra ? stato.eroi.find(e => e.id !== guida).id : guida, punti: 3 });
  stato.apertura = { bersaglio: capo.id, come, da: stato.nemici.find(n => n !== capo).id, fatta: false, turno: false, altri: aTerra, fino: 1e6, serie: 0, errori: 0, lasciate: 0, grazia: false, giro: 1, ...altroStato };
  const p = nomi(Object.assign(Object.create(Partita.prototype), { lingua, progressi: pr, stato, occupato: false, auto: false, vista: new Map([...stato.eroi, ...stato.nemici].map(u => [u.id, { ...u, regola: u.lato === 'nemici' ? R.regolaAttiva(stato, u) : null }])), previsioni: {} }));
  p.apertura = p.vistaApertura();
  const F = formato(l, a), scritte = [], schede = [];
  const q = Object.assign(Object.create(Pannello.prototype), { partita: p, scena: { formato: F, add: { image: () => ({ setOrigin: niente }) } }, larga, fondo: {}, pezzi: { add: niente }, icona: niente, scheda: (...x) => schede.push(x), testo: (x, y, t, c) => scritte.push({ x, y, t, c, l: larga(t) }) });
  return { p, q, F, scritte, schede, stato, capo };
}
const voce = ETICHETTE.find(e => e.id === 'apertura');
test('l\'etichetta dice su chi, chi e come, e ci sta in ogni formato', () => {
  for (const lingua of LINGUE) for (const [l, a] of FORMATI) for (const guida of DUE) for (const come of ['forte', 'leggera']) for (const aTerra of [false, true]) {
    const { p, q, F, scritte, schede, capo } = scontro({ guida, lingua, l, a, come, aTerra }), dove = `${lingua} ${l}x${a} ${guida} ${come} ${aTerra}`;
    assert.ok(voce.c(p), dove);
    const [x, y] = F.favore, spazio = F.largo - 4 - x, larghezza = voce.disegna(q, x, y, spazio), [{ t, x: X, l: L }] = scritte;
    assert.ok(larghezza <= spazio && X + L <= x + larghezza - 4, `${dove}: "${t}"`);
    assert.doesNotMatch(t, PULITO, dove);
    assert.ok(t.includes(p.nome(capo.id)), `${dove}: su chi, "${t}"`);
    assert.match(t, come === 'forte' ? /cost/ : lingua === 'it' ? /attacco base/ : /basic attack/, `${dove}: come, "${t}"`);
    if (l >= 640) assert.ok(t.includes(aTerra ? p.tAperta('chiunque') : 'Bartolomeo'), `${dove}: chi, "${t}"`);
    assert.equal(schede[0][4], come === 'forte' ? ASPETTO.colori.oro : ASPETTO.colori.fondo, 'piena o vuota');
  }
});
test('finita, di fila, e quando non ce n\'è: l\'etichetta resta e lo dice', () => {
  for (const lingua of LINGUE) for (const [altroStato, chiave] of [[{ fatta: true, serie: 1 }, 'finita'], [{ fatta: true, serie: 3 }, 'finitaSerie'], [{ bersaglio: null }, 'nessuna']]) {
    const { p, q, F, scritte } = scontro({ lingua, altroStato });
    voce.disegna(q, ...F.favore, 400);
    assert.equal(scritte[0].t, p.tAperta(chiave, p.apertura));
    assert.doesNotMatch(scritte[0].t, PULITO);
  }
});
test('il segno è solo sulle mosse che la finiscono davvero', () => {
  for (const guida of DUE) for (const come of ['forte', 'leggera']) {
    const { p } = scontro({ guida, come }), mosse = D.personaggi[guida].skill;
    assert.ok(mosse.some(id => p.finirebbe(id)), `${guida} ${come}`);
    for (const id of mosse) if (p.finirebbe(id)) assert.equal(D.skill[id].costo > 0, come === 'forte', id);
    p.apertura = { ...p.apertura, fatta: true };
    assert.ok(!mosse.some(id => p.finirebbe(id)));
  }
});
test('la differenza tra le due mosse non sta solo nel colore', () => {
  assert.notEqual(Pannello.prototype.segnoAperta('forte'), Pannello.prototype.segnoAperta('leggera'));
  for (const l of LINGUE) assert.notEqual(M(l).aperture.forte, M(l).aperture.leggera);
});
test('gli eventi della regola dicono qualcosa, senza buchi', async () => {
  for (const lingua of LINGUE) {
    const { p, capo, stato } = scontro({ lingua }), detto = [], suo = stato.nemici.find(n => n !== capo).id;
    Object.assign(p, { attore: () => null, dico: f => detto.push(f()), incassa: x => x, pannello: { disegna: niente, numero: niente }, stanza: { pausa: async () => {}, scossa: niente } });
    for (const ev of [{ tipo: 'apertura', da: suo, bersaglio: capo.id, come: 'leggera' }, { tipo: 'apertura', da: capo.id, bersaglio: suo, come: 'forte' }, { tipo: 'chiusa', id: capo.id, di: 'lui', serie: 1 }, { tipo: 'chiusa', id: capo.id, di: 'lui', serie: 2 }, { tipo: 'lasciata', id: capo.id, errori: 1, percento: 8 },
      { tipo: 'sfuma', id: capo.id }, { tipo: 'inginocchia', id: suo, turni: 2 }, { tipo: 'siRialza', id: suo }, { tipo: 'spezza', id: suo }, { tipo: 'aiuto', da: suo, id: capo.id }]) {
      detto.length = 0;
      await p['ev_' + ev.tipo](ev);
      assert.equal(detto.length, 1, ev.tipo);
      assert.doesNotMatch(detto[0], PULITO, `${lingua} ${ev.tipo}: ${detto[0]}`);
      assert.ok(detto[0].split('\n').every(r => larga(r) < 610), `${lingua} ${ev.tipo}: ${detto[0]}`);
    }
  }
});

// --- La pagina di zona ---
test('la pagina del Mezzanino sta nei riquadri nei quattro formati, con chi manca e con le regole aperte', () => {
  for (const l of LINGUE) for (const [w, h] of FORMATI) for (const guida of DUE) for (const aperte of [false, true]) {
    const S = schermata(l, w, h, S => S[S.luogo](S.corpo, S.partita)), p = nomi(S.partita), dove = `${l} ${w}x${h} ${guida}`;
    Object.assign(p.progressi, progressi(guida, true)); p.scoperte = ids;
    Object.assign(S, { torreVista: { setViewport() {}, setVisible() {}, ignore() {} }, quadro: { mostra: () => [] } });
    S.rifai();
    S.scegliZona('mezzanino');
    S.regoleAperte = aperte; S.rifai();
    const f = S.corpo, tutto = f.scritte.map(q => q.t).join(' ');
    assert.equal(S.regioneScelta, 'mezzanino', dove);
    assert.doesNotMatch(tutto, PULITO, dove);
    if (!aperte) assert.ok(tutto.includes(M(l).zona.regole.mezzanino.split(' ').slice(0, 3).join(' ')), `${dove}: ${tutto}`);
    for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${dove}: esce "${q.t ?? 'un riquadro'}"`);
    for (const q of f.scritte) assert.ok(f.schede.every(r => !dentro({ ...q, l: 1 }, r) || dentro(q, r)), `${dove}: "${q.t}" esce dal riquadro`);
  }
});

// --- In campo ---
test('ogni gruppo di nemici, in ogni zona, ha un posto per ciascuno e nessuno sopra a un altro', () => {
  for (const [l, a] of FORMATI) for (const zona of ids) for (const [i, piano] of R.pianiDi(zona).entries()) for (const { nemici } of [...(piano.gruppi || []), ...(piano.mete || []).flat()]) {
    if (nemici.some(t => D.nemici[t].capo)) continue;
    const posti = formato(l, a).posti.nemici[nemici.length - 1], dove = `${zona} ${i + 1}: ${nemici}`;
    assert.ok(posti, dove);
    assert.equal(posti.length, nemici.length, dove);
    assert.equal(new Set(posti.map(String)).size, nemici.length, dove);
  }
});
