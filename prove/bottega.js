// La sala d'armi: le sezioni che si aprono man mano, le ulti condivise da comprare, il loro skill tree e il gear per le ulti: node --test prove/bottega.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Valute, schermata, dentro } = require('./schermata'), D = R.dati, LINGUE = Object.keys(TESTI), REGIONI = Object.keys(DATI.regioni), SEI = Object.keys(DATI.gilda.personaggi);
const FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 915], [541, 981]], LARGHI = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'WWWWWWWWWW'])), SEZIONI = Object.keys(DATI.bottega.sezioni);
const chiaro = t => t.replace(/\s+/g, ' ').trim(), scritto = S => chiaro([...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ')), copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
const CIMA = 37 + ASPETTO.sala.stacco + ASPETTO.sala.alta;

// finite: quante zone. Con tutte c'è anche la gilda
function sala(finite = REGIONI.length, { lingua = 'it', formato: [largo, alto] = [640, 360], nomi, parte = null, prepara = () => {} } = {}) {
  const S = schermata(lingua, largo, alto, S => (S.luogo === 'bottega' ? S.bottega(S.corpo, S.partita) : null), nomi), p = S.partita, pr = p.progressi;
  for (const id of REGIONI.slice(0, finite)) { pr.completate[id] = 1; for (const c in pr.vinti) if (R.postoCapo(c)?.regione === id) pr.vinti[c] = 1; for (const g of R.uniciDi(id)) pr.gear[g] = 1; }
  if (finite === REGIONI.length) { Object.assign(pr, { oro: 1e7, quest: 3, ingaggi: [...R.capitoli] }); pr.stampede.vinte = 1; R.costruisciGilda(pr); [...SEI, ...Object.keys(D.personaggi).filter(R.comprabile)].forEach(id => assert.ok(R.arruola(pr, id))); }
  for (let id; (id = R.reclutaInArrivo(pr));) R.accogli(pr, id);
  Object.assign(pr, { oro: 1e6, essenza: 1e6 });
  p.squadra.scelta = true;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  S.spiegazione = { aperta: null, apri(id, _, voce) { this.aperta = id; this.voce = voce; }, chiudi() { this.aperta = null; } };
  Object.assign(S, { luogo: 'bottega', parte });
  prepara(pr, S);
  S.rifai();
  return S;
}
const finite = zona => REGIONI.indexOf(zona) + 1, APRE = finite(DATI.bottega.sezioni.ulti);
const parti = S => S.cornice.tocchi.filter(t => t.y === 37 + ASPETTO.sala.stacco && t.a === ASPETTO.sala.alta), sezioni = S => S.sezioniSala().map(x => x.id);
const pulsante = (S, t) => S.cornice.pulsanti.find(b => b.t === t), premi = (S, t) => { const b = pulsante(S, t); assert.ok(b && !b.spento, `manca "${t}" tra ${S.cornice.pulsanti.map(b => b.t)}`); S.cornice.tocchi.find(q => q.bottone && q.x === b.x && q.y === b.y).azione(); };
// Niente esce e niente si copre, né nella parte che scorre né in ciò che sta fermo
function inOrdine(S, caso) {
  const { corpo: f, cornice: c, taglio } = S, { largo, alto } = S.partita.stanza.formato, testo = scritto(S);
  assert.ok(!/undefined|NaN|\{\w*\}|grafica\.|null/.test(testo), `${caso}: ${testo}`);
  assert.ok(taglio.y >= CIMA && taglio.x + taglio.width <= largo && taglio.y + taglio.height <= alto && taglio.height > 60, `${caso}: lo spazio che scorre ${JSON.stringify([taglio.x, taglio.y, taglio.width, taglio.height])}`);
  for (const q of [...f.scritte, ...f.schede]) assert.ok(q.x >= 0 && q.x + q.l <= taglio.width + S.massimoX && q.y >= 0 && q.y + q.a <= taglio.height + S.massimo, `${caso}: "${q.t ?? 'un riquadro'}" esce dallo spazio che scorre`);
  for (const q of [...c.scritte, ...c.schede, ...c.pulsanti]) assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.l <= largo && q.y + q.a <= alto, `${caso}: "${q.t ?? 'un riquadro'}" esce dallo schermo`);
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => l.slice(i + 1).forEach(k => assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`)));
  for (const b of c.pulsanti) { assert.ok(c.larga(b.t) <= b.l - 6, `${caso}: "${b.t}" non ci sta nel pulsante`); for (const q of c.scritte.filter(q => copre(q, b))) assert.ok(dentro(q, b), `${caso}: "${q.t}" finisce sul pulsante "${b.t}"`); }
  for (const t of parti(S)) for (const q of c.scritte.filter(q => copre(q, t))) assert.ok(dentro(q, { ...t, x: t.x + 2, l: t.l - 4 }), `${caso}: "${q.t}" esce dalla sua sezione`);
  return testo;
}

/* Le sezioni */
test('le sezioni si aprono man mano: quelle chiuse si vedono, dicono quale zona finire e non si aprono', () => {
  for (let n = 0; n <= REGIONI.length; n++) {
    const S = sala(n), { partita: p } = S, pr = p.progressi, tutte = R.sezioniBottega(pr).filter(({ id }) => S[S.constructor.SEZIONI_BOTTEGA?.[id]] || id !== 'substat');
    assert.deepEqual(sezioni(S), tutte.map(x => x.id));
    assert.equal(S.parte, tutte.find(x => x.aperta)?.id ?? null);
    assert.equal(parti(S).length, tutte.length);
    for (const [i, { id, dopo, aperta }] of tutte.entries()) {
      const prima = S.parte;
      parti(S)[i].azione();
      if (aperta) { assert.equal(S.parte, id); assert.equal(S.spiegazione.aperta, null); continue; }
      assert.equal(S.parte, prima, `${id} è chiusa`);
      assert.ok(S.spiegazione.aperta && S.spiegazione.voce.testo.includes(p.nomeRegione(dopo)), id);
      assert.ok(S.cornice.scritte.some(q => q.t.includes(p.t(`regioni.${dopo}.breve`))), 'la zona si legge anche senza toccarla');
      S.spiegazione.chiudi();
    }
  }
});
test('i numeri e i grilletti passano da una sezione all\'altra, saltando quelle chiuse', () => {
  const S = sala(), quali = sezioni(S), tasto = key => { S.tastoParti({ key }); S.tasto = null; };
  quali.forEach((id, i) => { tasto(String(i + 1)); assert.equal(S.parte, id); });
  S.passaParte(1); assert.equal(S.parte, quali.at(-1), 'oltre l\'ultima non si va');
  for (const id of [...quali].reverse().slice(1)) { S.passaParte(-1); assert.equal(S.parte, id); }
  S.passaParte(-1); assert.equal(S.parte, quali[0]);
  const U = sala(APRE);
  U.passaParte(1); assert.equal(U.parte, 'ulti'); U.tastoParti({ key: '2' }); assert.equal(U.parte, 'ulti'); assert.ok(U.spiegazione.aperta);
  // Con una chiusa in mezzo la si salta
  const { sezioniBottega } = R;
  R.sezioniBottega = pr => sezioniBottega(pr).map(x => ({ ...x, aperta: x.id !== 'albero' }));
  try { const V = sala(); V.passaParte(1); assert.equal(V.parte, sezioni(V)[2]); V.passaParte(-1); assert.equal(V.parte, 'ulti'); } finally { R.sezioniBottega = sezioniBottega; }
});
test('la sezione delle substat compare da sola appena c\'è il suo metodo, con le sue tab e le sue valute', () => {
  const prova = Object.getPrototypeOf(sala()), c = Object.hasOwn(prova, 'substat'), vero = prova.substat, valute = Valute.BOTTEGA.substat;
  try {
    delete prova.substat;
    assert.ok(!sezioni(sala()).includes('substat'));
    const visto = [];
    prova.substat = function (f, p, cima) { visto.push(cima); const giu = this.tabBottega(this.presenti(), {}, cima); return { x: 0, y: giu, l: 200, a: 100 }; };
    Valute.BOTTEGA.substat = Valute.solo('medaglie');
    const S = sala(undefined, { parte: 'substat' });
    assert.deepEqual(sezioni(S), SEZIONI);
    assert.equal(S.parte, 'substat'); assert.equal(visto.at(-1), CIMA);
    assert.deepEqual([S.taglio.y, S.taglio.width, S.taglio.height], [CIMA + 8 + S.altoTab(), 200, 100]);
    assert.deepEqual(Object.keys(Valute.pagina(S, S.partita.progressi)), ['medaglie']);
    S.cambiaTab(1); assert.equal(S.ramo, 'lei'); assert.equal(S.parte, 'substat');
    // Le quattro insieme ci stanno, chiuse e aperte
    for (const formato of FORMATI) for (const lingua of LINGUE) for (const n of [APRE, finite(DATI.bottega.sezioni.substat), REGIONI.length]) { const V = sala(n, { formato, lingua, parte: 'ulti' }); assert.equal(parti(V).length, SEZIONI.length); inOrdine(V, `${lingua} ${n} zone`); }
  } finally { if (c) prova.substat = vero; else delete prova.substat; if (valute) Valute.BOTTEGA.substat = valute; else delete Valute.BOTTEGA.substat; }
});
test('ogni sezione mostra solo le valute che servono lì', () => {
  for (const [parte, valuta] of [['ulti', 'oro'], ['albero', 'essenza'], ['gear', 'oro']]) { const S = sala(undefined, { parte }); assert.deepEqual(Object.keys(Valute.pagina(S, S.partita.progressi)), [valuta]); }
});
test('il quadretto dice dove c\'è qualcosa da prendere subito, anche dalla sezione accanto', () => {
  const pronte = S => Object.fromEntries(['Ulti', 'Albero', 'Gear'].map(k => [k, !!S[`sala${k}Pronta`](S.partita.progressi)]));
  assert.deepEqual(pronte(sala()), { Ulti: true, Albero: true, Gear: true });
  assert.deepEqual(pronte(sala(undefined, { prepara: pr => Object.assign(pr, { oro: 0, essenza: 0 }) })), { Ulti: false, Albero: false, Gear: false });
  assert.deepEqual(pronte(sala(undefined, { prepara: pr => { pr.ultiComprate = [...R.ultiInVendita]; for (const r of R.ramiUlti(pr)) R.sbloccaRamo(pr, r); } })), { Ulti: false, Albero: false, Gear: true });
});

/* Tutto ci sta, a ogni punto del gioco */
for (const formato of FORMATI) for (const lingua of LINGUE) test(`${formato.join('x')} ${lingua}: niente esce dal suo riquadro, in ogni sezione e a ogni punto`, () => {
  for (const n of new Set([0, ...SEZIONI.map(id => finite(DATI.bottega.sezioni[id])), REGIONI.length - 2, REGIONI.length])) for (const nomi of [undefined, LARGHI]) for (const [caso, prepara] of [['ricco', () => {}], ['senza niente', pr => Object.assign(pr, { oro: 0, essenza: 0 })], ['tutto preso', pr => { pr.ultiComprate = R.listinoUlti(pr).filter(v => !['zona', 'persone', 'chiusa'].includes(v.blocco)).map(v => v.id); R.ramiUlti(pr).forEach(r => R.sbloccaRamo(pr, r)); }]]) {
    const S = sala(n, { lingua, formato, nomi, prepara }), pr = S.partita.progressi, dove = parte => `${n} zone, ${nomi ? 'nomi larghi' : 'nomi veri'}, ${caso}, ${parte}`;
    inOrdine(S, dove('entrando'));
    for (const { id, aperta } of S.sezioniSala()) {
      if (!aperta) continue;
      Object.assign(S, { parte: id, ramo: undefined }); S.rifai(); assert.equal(S.parte, id);
      if (id === 'ulti') for (const u of [...S.elencoUlti]) {
        S.ultiVista = u; S.rifai();
        inOrdine(S, `${dove(id)} ${u}`);
        const nome = S.partita.nomeMossa(u);
        assert.ok(S.cornice.scritte.some(q => q.t === nome) && [nome, S.nomeUltiCorto(u)].some(t => S.corpo.scritte.some(q => q.t === t)), `${u}: il nome è tagliato`);
      }
      if (id === 'albero') for (const ramo of R.ramiUlti(pr)) for (const nodo of R.nodiVisibili(pr, ramo)) { Object.assign(S, { ramo, nodo }); S.rifai(); assert.equal(S.nodo, nodo); inOrdine(S, `${dove(id)} ${nodo}`); }
      if (id === 'gear') for (const ramo of S.presenti().filter(e => R.inBottega(pr, e).length)) { Object.assign(S, { ramo, pezzo: null }); S.rifai(); assert.equal(S.ramo, ramo); inOrdine(S, `${dove(id)} ${ramo}`); }
    }
  }
});

/* Le ulti */
test('le ulti in vendita sono quelle del listino, raggruppate, con chi le fa, il prezzo o che cosa manca', () => {
  for (let n = APRE; n <= REGIONI.length; n++) for (const lingua of LINGUE) {
    const S = sala(n, { lingua }), { partita: p } = S, pr = p.progressi, listino = R.listinoUlti(pr), ordine = Object.values(DATI.bottega.rami);
    assert.deepEqual(S.elencoUlti, ordine.flatMap(g => listino.filter(v => v.gruppo === g).map(v => v.id)));
    const testo = chiaro(S.corpo.scritte.map(q => q.t).join(' '));
    for (const [ramo, gruppo] of Object.entries(DATI.bottega.rami)) assert.equal(S.corpo.scritte.some(q => q.t === p.t('rami.' + ramo)), listino.some(v => v.gruppo === gruppo), ramo);
    for (const v of listino) {
      if (!['zona', 'persone'].includes(v.blocco)) assert.ok(testo.includes(p.breve(v.prezzo)), v.id);
      S.ultiVista = v.id; S.rifai();
      const letto = chiaro(S.cornice.scritte.map(q => q.t).join(' '));
      if (v.blocco === 'zona') assert.ok(letto.includes(S.sa('finisci', { regione: p.nomeRegione(v.dopo) })) && testo.includes(S.sa('finisciCorto', { regione: p.t(`regioni.${v.dopo}.breve`) })), v.id);
      if (D.ulti[v.id].con) for (const id of v.tra) assert.ok(letto.includes(p.nomeEroe(id)), v.id);
      assert.ok(pulsante(S, S.v('compra', { prezzo: v.prezzo })), 'il prezzo si legge sempre');
      assert.equal(!!pulsante(S, S.v('compra', { prezzo: v.prezzo })).spento, !!v.blocco);
    }
  }
});
test('la descrizione ha i numeri veri di quella scelta, anche prima di averla', () => {
  const S = sala(), { partita: p } = S, pr = p.progressi;
  for (const { id: u, tra } of R.listinoUlti(pr)) {
    S.ultiVista = u; S.rifai();
    const dopo = structuredClone(pr); dopo.ultiComprate.push(u);
    if (!D.ulti[u].con) assert.ok(R.scegliUlti(dopo, u));
    const run = D.ulti[u].con ? R.runInDue(dopo, u) : R.runDiProva(dopo, tra[0]), frase = p.descrivi(run, 'ulti', u, R.valoriUlti(run, u)).replace(/[[\]]/g, '');
    assert.ok(chiaro(S.cornice.scritte.map(q => q.t).join(' ')).includes(chiaro(frase)), `${u}: ${frase}`);
  }
});
test('comprare: toccare una casella la fa solo leggere, il pulsante compra e salva, e quella di John e Jane si può scegliere da lì', () => {
  const S = sala(), { partita: p } = S, pr = p.progressi, prima = JSON.stringify(pr);
  for (const t of S.corpo.tocchi.filter(t => t.sopra)) t.azione();
  assert.equal(JSON.stringify(pr), prima); assert.equal(p.salvati, 0);
  let spesi = 0, salvati = 0;
  for (const { id: u, gruppo, prezzo } of R.listinoUlti(pr)) {
    S.ultiVista = u; S.rifai(); premi(S, S.v('compra', { prezzo })); spesi += prezzo;
    assert.ok(pr.ultiComprate.includes(u)); assert.equal(pr.oro, 1e6 - spesi); assert.equal(p.salvati, ++salvati); assert.equal(S.ultiVista, u, 'si continua a leggere quella');
    assert.ok(!pulsante(S, S.v('compra', { prezzo })));
    if (gruppo !== 'coppia') { assert.equal(S.prendiUlti, null); assert.ok(scritto(S).includes(S.sa('tuaInDue'))); continue; }
    premi(S, S.s('scegliQuesta')); assert.equal(pr.ulti, u); assert.equal(p.salvati, ++salvati); assert.equal(S.prendiUlti, null);
  }
  assert.deepEqual([...pr.ultiComprate].sort(), [...R.ultiInVendita].sort());
});
test('ciò che non si può comprare non si compra, da nessun tasto, e dice perché', () => {
  const casi = [['oro', sala(undefined, { prepara: pr => { pr.oro = 0; } })], ['zona', sala(APRE)]];
  for (const [blocco, S] of casi) {
    const pr = S.partita.progressi, v = R.listinoUlti(pr).find(v => v.blocco === blocco);
    assert.ok(v, blocco);
    S.ultiVista = v.id; S.rifai();
    const prima = JSON.stringify(pr);
    assert.equal(S.prendiUlti, null); assert.ok(S.cornice.pulsanti.at(-1).spento);
    S.corpo.tocchi.find(t => t.primo).conferma(); S.compraUlti(v.id); S.portaUlti(v.id);
    assert.equal(JSON.stringify(pr), prima);
    if (blocco === 'oro') assert.ok(pulsante(S, S.v('manca', { prezzo: v.prezzo, manca: v.prezzo })));
  }
});
test('entrando è scelta la prima che si può comprare, e i tasti scorrono e comprano', () => {
  const S = sala(undefined, { prepara: pr => { pr.ultiComprate = [R.ultiInVendita[0]]; } }), pr = S.partita.progressi, prima = S.elencoUlti.find(u => !pr.ultiComprate.includes(u));
  assert.equal(S.ultiVista, prima);
  S.tastoUlti({ key: 'ArrowDown' }); assert.equal(S.ultiVista, S.elencoUlti[S.elencoUlti.indexOf(prima) + 1]);
  for (let i = 0; i < 40; i++) S.tastoUlti({ key: 'ArrowDown' });
  assert.equal(S.ultiVista, S.elencoUlti.at(-1));
  const t = S.corpo.tocchi.find(t => t.primo); assert.ok(t.y >= S.scorre && t.y + t.a <= S.scorre + S.taglio.height, 'l\'elenco la segue');
  S.prendiUlti(); assert.ok(pr.ultiComprate.includes(S.ultiVista));
});
test('da ogni pagina ci si arriva con la ulti già scelta', () => {
  const S = sala(); S.vai('villaggio');
  for (const u of [R.ultiInVendita[0], R.ultiInVendita.at(-1)]) { S.allaSala(u); assert.deepEqual([S.luogo, S.parte, S.ultiVista], ['bottega', 'ulti', u]); const t = S.corpo.tocchi.find(t => t.primo); assert.ok(t.y >= S.scorre && t.y + t.a <= S.scorre + S.taglio.height); }
});

/* Lo skill tree */
test('gli skill tree delle ulti stanno solo qui, e un nodo dice quale ulti chiede e ci porta', () => {
  for (const lingua of LINGUE) {
    const S = sala(undefined, { lingua, parte: 'albero' }), { partita: p } = S, pr = p.progressi, rami = R.ramiUlti(pr);
    assert.ok(rami.length > 1 && !R.rami(pr).some(r => rami.includes(r)));
    for (const ramo of rami) for (const nodo of R.ramo(ramo)) {
      Object.assign(S, { parte: 'albero', ramo, nodo }); S.rifai();
      const { su } = D.nodi[nodo];
      if (!su) { assert.ok(scritto(S).includes(S.sa('nodoTutte'))); continue; }
      assert.ok(scritto(S).includes(S.sa('nodoDi', { ulti: p.nomeMossa(su) })), nodo);
      assert.ok(!R.sbloccabile(pr, nodo));
      premi(S, S.sa('allaUlti')); assert.deepEqual([S.parte, S.ultiVista], ['ulti', su]);
      assert.ok(!pr.nodi.includes(nodo));
    }
    // Comprata, il nodo si apre lì
    const nodo = rami.flatMap(r => R.ramo(r)).find(id => D.nodi[id].su && !R.nodoPrecedente(id)), { su, ramo, costo } = D.nodi[nodo];
    assert.ok(R.compraUlti(pr, su));
    Object.assign(S, { parte: 'albero', ramo, nodo }); S.rifai();
    premi(S, S.v('sblocca', { costo })); assert.ok(pr.nodi.includes(nodo)); assert.equal(pr.essenza, 1e6 - costo);
  }
});
test('in fondo a ogni colonna c\'è la sua ulti: toccarla la fa leggere, e le due strade tornano sulla stessa', () => {
  const S = sala(undefined, { parte: 'albero' }), pr = S.partita.progressi;
  for (const ramo of R.ramiUlti(pr)) {
    const quali = [...new Set(R.ramo(ramo).map(id => D.nodi[id].su).filter(Boolean))];
    quali.forEach((u, i) => {
      Object.assign(S, { luogo: 'bottega', parte: 'albero', ramo, nodo: null }); S.rifai();
      const piedi = S.corpo.tocchi.filter(t => !t.raggio);
      assert.equal(piedi.length, quali.length); piedi[i].azione();
      assert.equal(S.parte, 'ulti'); assert.ok(quali.includes(S.ultiVista));
    });
  }
});
test('i pulsanti del ramo toccano solo questi alberi: quello grande resta com\'è', () => {
  const S = sala(undefined, { parte: 'albero', prepara: pr => { pr.ultiComprate = [...R.ultiInVendita]; pr.nodi = [...R.ramo('lui')]; } }), pr = S.partita.progressi, rami = R.ramiUlti(pr), suoi = rami.flatMap(r => R.ramo(r));
  for (const r of rami) R.sbloccaRamo(pr, r);
  assert.ok(suoi.every(id => pr.nodi.includes(id)));
  S.rifai();
  const tutti = S.cornice.pulsanti.slice(-1)[0];
  S.cornice.tocchi.find(q => q.bottone && q.x === tutti.x && q.y === tutti.y).azione();
  assert.deepEqual(pr.nodi, [...R.ramo('lui')]);
});
test('zoom: rotella, pizzico e tasti valgono come nel grande albero, e non nelle altre sezioni', () => {
  const S = sala(undefined, { parte: 'albero' });
  assert.ok(S.nellAlbero()); S.tastoZoom({ key: '+' }); assert.ok(S.zoom > 1);
  S.apriParte(0); assert.equal(S.zoom, 1); assert.ok(!S.nellAlbero()); S.tastoZoom({ key: '+' }); assert.equal(S.zoom, 1);
  assert.ok(sala(undefined, { parte: 'gear' }).alBanco());
});
test('le colonne non si toccano nemmeno con molte più ulti di oggi', () => {
  for (const [largo, alto] of [[384, 239], [360, 322], [412, 597], [1000, 600]]) for (let quante = 1; quante <= 24; quante++) for (const nome of [0, 60, 110]) {
    const nodi = Array.from({ length: quante * 2 }, (_, i) => ({ anello: i % 2, casella: i >> 1 })), q = ASPETTO.albero.colonne(largo, alto, nodi, nome), caso = `${largo}x${alto} ${quante} ${nome}`, m = q.lato / 2;
    const cerchi = nodi.map(n => q.punto(n.anello, n.casella)), piedi = Object.values(q.piedi);
    assert.ok(q.alto >= alto);
    cerchi.forEach((p, i) => { assert.ok(p.x - q.grande >= 4 && p.x + q.grande <= largo - 4 && p.y - q.grande >= 4, caso); cerchi.slice(i + 1).forEach(k => assert.ok(Math.hypot(p.x - k.x, p.y - k.y) >= q.grande * 2 + 4, `${caso}: due nodi si toccano`)); });
    piedi.forEach((p, i) => {
      assert.ok(p.x - m >= 0 && p.x + m <= largo && p.y + m + (q.nomi ? ASPETTO.sala.colonne.nome : 0) <= q.alto, `${caso}: la ulti esce`);
      if (q.nomi) assert.ok(p.x - nome / 2 >= 0 && p.x + nome / 2 <= largo, `${caso}: il nome esce`);
      piedi.slice(i + 1).forEach(k => assert.ok(Math.abs(p.x - k.x) >= Math.max(q.lato, q.nomi ? nome : 0) || Math.abs(p.y - k.y) >= q.lato, `${caso}: due ulti si toccano`));
    });
  }
});

/* Il gear per le ulti */
test('ogni pezzo sta in un posto solo: quelli per una ulti qui, gli altri nel negozio', () => {
  const S = sala(undefined, { parte: 'gear' }), pr = S.partita.progressi, negozio = S.presenti().flatMap(e => R.inNegozio(pr, e)), qui = S.presenti().flatMap(e => R.inBottega(pr, e));
  assert.ok(qui.length && qui.every(g => R.effettiUlti(g)) && !qui.some(g => negozio.includes(g)));
  assert.deepEqual([...negozio, ...qui].sort(), Object.keys(D.gear).filter(g => R.livelloMassimo(pr, g) && !D.gear[g].unico || negozio.includes(g)).sort());
});
test('si compra, si indossa e si prendono i refine come nel negozio; con su e giù si passa da un pezzo all\'altro', () => {
  const S = sala(undefined, { parte: 'gear' }), { partita: p } = S, pr = p.progressi, tasto = t => S.cornice.tocchi.find(q => q.tasto === t);
  for (const ramo of S.presenti().filter(e => R.inBottega(pr, e).length)) {
    Object.assign(S, { ramo, pezzo: null }); S.rifai();
    const suoi = R.inBottega(pr, ramo), visti = new Set();
    assert.ok(suoi.includes(S.pezzo));
    for (let i = 0; i < 20; i++) { S.tastoNegozio({ key: 'ArrowUp' }); S.tasto = null; }
    for (let i = 0; i < 20; i++) { visti.add(S.pezzo); S.tastoNegozio({ key: 'ArrowDown' }); S.tasto = null; }
    assert.deepEqual([...visti].sort(), [...suoi].sort());
    const id = suoi[0], { prezzo } = R.prossimoLivello(pr, id), oro = pr.oro;
    S.pezzo = id; S.rifai(); tasto('sblocca').azione(); if (pr.oro === oro) tasto('sblocca').azione();   // se non è un guadagno sicuro lo chiede prima
    assert.deepEqual([pr.gear[id], pr.oro], [1, oro - prezzo], id);
    tasto('sblocca').azione(); assert.equal(R.refineDi(pr, id), 0, 'un doppio tocco non prende il refine'); S.quietaTiro = 0;
    tasto('indossa').azione(); assert.equal(pr.equip[ramo][D.gear[id].slot], id);
    tasto('sblocca').azione(); assert.deepEqual([R.refineDi(pr, id), pr.gear[id]], [1, 1]);
  }
});
test('solo chi ha dei pezzi ha una tab, e tornando dallo skill tree si ritrova lo stesso personaggio', () => {
  const S = sala(undefined, { parte: 'gear', prepara: (_, S) => { S.ramo = 'lei'; } }), quali = sezioni(S);
  assert.equal(S.ramo, 'lei');
  S.apriParte(quali.indexOf('albero')); assert.ok(R.ramiUlti(S.partita.progressi).includes(S.ramo));
  S.apriParte(quali.indexOf('gear')); assert.equal(S.ramo, 'lei');
  const { inBottega } = R;
  R.inBottega = (p, e) => (e === 'pietra' ? inBottega(p, e) : []);
  try { S.rifai(); assert.equal(S.ramo, 'pietra'); assert.equal(S.cornice.scritte.filter(q => S.presenti().some(e => q.t === S.partita.nomeEroe(e))).length, 1); R.inBottega = () => []; S.rifai(); assert.ok(scritto(S).includes(S.sa('gearVuoto'))); S.tastoNegozio({ key: 'ArrowDown' }); } finally { R.inBottega = inBottega; }
});

/* Tastiera e controller */
test('Spazio e il controller fanno la cosa giusta in ogni sezione, e i grilletti cambiano sezione', () => {
  const S = sala(), pr = S.partita.progressi, sorgente = fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return { Controller, DURANTE_LA_RUN };')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  assert.ok(!io.DURANTE_LA_RUN.includes('bottega'), 'non è una pagina della run');
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S; S.disegnaCursore = () => {};
  Object.assign(io.Controller, { partita: S.partita, fuoco: null, attivo: true, quieta: 0 });
  const tasto = key => { S.tasto = null; io.Controller.daTastiera({ key, target: {} }); }, pad = azione => { io.Controller.attivo = true; io.Controller.premi(azione); };
  const u = S.ultiVista; tasto(' '); assert.ok(pr.ultiComprate.includes(u)); tasto('Enter'); assert.equal(pr.ulti, u);
  pad('auto'); assert.equal(S.parte, 'albero'); assert.equal(S.zoom, 1, 'il grilletto non ingrandisce');
  S.nodo = R.ramo(S.ramo).find(id => R.sbloccabile(pr, id)); S.rifai(); const { nodo } = S; tasto('Enter'); assert.ok(pr.nodi.includes(nodo));
  while (S.parte !== 'gear') pad('auto');
  const { pezzo } = S, prima = pr.gear[pezzo]; tasto(' '); if (pr.gear[pezzo] === prima) tasto(' '); assert.equal(pr.gear[pezzo], prima + 1);
  const { per, slot } = D.gear[pezzo]; tasto('r'); assert.equal(pr.equip[per][slot], pezzo);
  while (S.parte !== 'ulti') pad('veloce');
  assert.equal(S.parte, 'ulti');
});
test('quanto si legge in tutte e due le lingue è lo stesso', () => {
  const chiavi = (o, da = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chiavi(v, `${da}${k}.`) : [da + k])).sort();
  assert.deepEqual(chiavi(TESTI.it.grafica.sala), chiavi(TESTI.en.grafica.sala));
  for (const l of LINGUE) for (const id of SEZIONI) assert.ok(TESTI[l].grafica.sala.parti[id], id);
});
