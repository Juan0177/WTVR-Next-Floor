// La squadra della gilda nei Sotterranei e nel cimitero, la scelta di chi viene, e la zona in lavorazione. node --test prove/gilda-ovunque.js
const test = require('node:test'), assert = require('node:assert/strict');
const { ASPETTO, DATI, TESTI, R, schermata } = require('./schermata');
const SEI = require('./carica').seiGilda(DATI), REGIONI = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), PROSSIMA = 'prova', dopo = REGIONI.at(-1);
// Adesso non c'è nessuna zona in lavorazione: per provarla se ne aggiunge una finta
DATI.prossime[PROSSIMA] = { dopo };
for (const T of Object.values(TESTI)) T.prossime[PROSSIMA] = { nome: 'Zona di prova', breve: 'Prova' };
function tutto(p, chi = SEI) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  Object.assign(p, { oro: 1e7, quest: 3 });
  assert.ok(require('./carica').sede(R, p));
  for (const id of chi) assert.ok(R.arruola(p, id));
  return p;
}
const salvaELeggi = (p, s) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run;
// Auto fino alla fine. Ogni tanto si salva e si riprende. ondate: a quante ci si ferma
function finisci(p, s, ondate = 3) {
  for (let i = 0; i < 6000 && R.inCorso(s); i++) {
    if (i % 23 === 0) { s = salvaELeggi(p, s); assert.ok(s, 'si riprende'); assert.ok(s.gilda); }
    const u = ['avanza', 'azione'].includes(s.fase) && R.ultiAutomatica(s);
    if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
    if (s.fase === 'bivio') s.ondata >= ondate || R.inFondo(s) ? R.esciOndate(s) : R.rilancia(s);
    else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
    else if (s.fase === 'avanza') R.avanza(s);
    else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));
    else { const m = R.sceltaAutomatica(s); assert.ok(R.esegui(s, m.skill, m.bersaglio), m.skill); }
  }
  return s;
}

test('Sotterranei: ci va la gilda, in ogni zona, e porta a casa il bottino', () => {
  for (const regione of REGIONI.filter(id => !R.soloStoria(id))) {
    const p = tutto(R.nuoviProgressi()), oro = p.oro;
    p.ripartenza = { regione: 'cripta', piano: 6, ulti: 'fuocoIncrociato', compagni: [], buff: ['tempra'], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
    const prima = JSON.stringify(p.ripartenza);
    let s = R.iniziaOndate(p, 11, regione, SEI);
    assert.deepEqual([s.eroi.map(e => e.id), s.gilda, s.ondata, s.schiera], [SEI, true, 1, null]);
    s = finisci(p, s);
    R.incassa(p, s);
    if (s.fase === 'uscita') assert.ok(p.oro > oro, regione);
    assert.equal(JSON.stringify(p.ripartenza), prima, 'la run salvata al guardiano resta');
  }
});
test('cimitero: ogni ombra si affronta con la gilda, da soli o in sei, e si misura su di lei', () => {
  for (const tipo of R.tombe) for (const ids of [SEI, ['vera'], ['selva', 'marina', 'tullio']]) {
    const p = tutto(R.nuoviProgressi()), s = R.iniziaOmbra(p, 5, tipo, ids);
    assert.deepEqual(s.eroi.map(e => e.id), ids);
    for (const k of ['vita', 'danno']) assert.ok(Number.isFinite(s.misura[k]) && s.misura[k] > 0, `${tipo} ${k}`);
    if (ids === SEI) { const f = finisci(p, s); if (f.fase === 'uscita') { const prima = p.essenza; R.incassa(p, f); assert.ok(p.essenza > prima, tipo); } }
  }
});
test('cimitero: meno si è, più l\'ombra cala, e i numeri della squadra della storia non cambiano', () => {
  const p = tutto(R.nuoviProgressi()), cinque = SEI.filter(id => id !== DATI.gilda.quest.chi);
  for (const tipo of R.tombe) {
    const [a, b] = [cinque, cinque.slice(0, 2)].map(ids => R.iniziaOmbra(p, 5, tipo, ids).misura);
    assert.ok(b.vita < a.vita, tipo);
  }
  const senza = JSON.parse(JSON.stringify(DATI)); for (const o of Object.values(senza.cimitero.ombre)) delete o.gilda;
  const R2 = require('./carica')().creaRegole(senza);
  for (const tipo of R.tombe) assert.deepEqual(R2.iniziaOmbra(p, 5, tipo).misura, R.iniziaOmbra(p, 5, tipo).misura);
});
test('non si parte con chi non è stato assunto, con doppioni, con nessuno, né alla prova della strega', () => {
  const p = tutto(R.nuoviProgressi(), ['vera', 'marina']);
  for (const ids of [[], ['tullio'], ['vera', 'vera'], ['lui'], ['vera', 'lei']]) {
    assert.equal(R.iniziaOndate(p, 1, 'cripta', ids), null); assert.equal(R.iniziaOmbra(p, 1, 're', ids), null); assert.equal(R.iniziaSeconda(p, 1, 'cripta', ids), null);
  }
  assert.ok(R.provaAperta(p) && R.iniziaOmbra(p, 1, R.PROVA));
  assert.equal(R.iniziaOmbra(p, 1, R.PROVA, ['vera']), null);
  assert.deepEqual(R.iniziaSeconda(p, 1, 'cripta', ['marina']).eroi.map(e => e.id), ['marina']);
});

// --- Le pagine ---
const FORMATI = [[640, 360], [851, 424], [1280, 720], [360, 640], [412, 915]], LINGUE = Object.keys(TESTI);
function pagine(lingua, largo, alto, luogo, prepara = () => {}) {
  const S = schermata(lingua, largo, alto, s => s[s.luogo]?.(s.corpo, s.partita)), p = S.partita;
  tutto(p.progressi);
  Object.assign(p, { scoperte: REGIONI, scene: Object.keys(ASPETTO.borgo.scene).concat(Object.keys(ASPETTO.introduzioni)), piano() {}, introduce() {}, borgo: { rientrati: false, arriva(...dove) { this.dove = dove; this.rientrati = true; } } });
  Object.assign(S, { luogo, torreVista: { setViewport() {}, setVisible() {}, ignore() {} }, quadro: { mostra: (...a) => { S.mostrati = a; return []; } }, conGilda: true, regioneScelta: 'ondate' });
  S.vai = l => { S.luogo = l; S.rifai(); };
  prepara(S);
  S.rifai();
  return S;
}
const scritte = S => [...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ');
const premi = (S, t) => { const f = [S.corpo, S.cornice].find(f => f.pulsanti.some(b => b.t === t)); assert.ok(f, `manca "${t}"`); const b = f.pulsanti.find(b => b.t === t); f.tocca(b.x + 2, b.y + 2).azione(); };
function controlla(S, caso) {
  const { corpo: f } = S;
  for (const q of [...f.schede, ...f.scritte]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" esce`);
  for (const [i, q] of f.scritte.entries()) for (const k of f.scritte.slice(i + 1)) if (Math.abs(k.y - q.y) < 11) assert.ok(k.x + k.l <= q.x + 1 || q.x + q.l <= k.x + 1, `${caso}: "${q.t}" e "${k.t}" si toccano`);
  assert.ok(!/undefined|NaN|\{\w+\}|sede\.|prossime\.|grafica\./.test(scritte(S)), scritte(S));
}
for (const lingua of LINGUE) for (const [largo, alto] of FORMATI) test(`pagine della squadra dentro lo schermo, ${largo}x${alto} ${lingua}`, () => {
  for (const [luogo, prepara] of [['squadraGilda'], ['squadraTorre'], ['gilda', S => { S.ramo = 'vera'; }], ['torre'], ['torre', S => { S.regioneScelta = 'arena'; }], ['torre', S => { S.regioneScelta = PROSSIMA; }], ['tomba', S => { S.tombaScelta = 're'; }], ['squadraGilda', S => { S.partita.riserve = SEI.slice(1); }]])
    controlla(pagine(lingua, largo, alto, luogo, prepara), luogo);
});
test('chi si lascia nella sede non viene, uno resta sempre, e la scelta si ritrova', () => {
  const S = pagine('it', 640, 360, 'squadraGilda'), p = S.partita, t = (k, id) => p.t('grafica.squadra.' + k, { chi: p.nomeEroe(id) }), guarda = id => S.corpo.tocchi.find(t => t.elenco?.[1] === id).azione();
  S.chiVisto = 'vera'; S.rifai();
  premi(S, t('lasciaSede', 'vera'));
  assert.deepEqual(p.squadraGilda, SEI.slice(1));
  premi(S, t('porta', 'vera'));
  assert.deepEqual(p.squadraGilda, SEI);
  for (const id of SEI.slice(0, -1)) { if (S.chiVisto !== id) guarda(id); premi(S, t('lasciaSede', id)); }
  guarda(SEI.at(-1));
  assert.ok(!S.cornice.pulsanti.some(b => b.t === t('lasciaSede', SEI.at(-1)))); assert.ok(scritte(S).includes(TESTI.it.sede.almenoUno.split(' ')[0]));
  assert.deepEqual(p.squadraGilda, SEI.slice(-1), 'l\'ultimo resta');
  const letto = R.leggiSalvataggio(p.testoSalvataggio()), altra = pagine('it', 640, 360, 'squadraGilda').partita;
  altra.vesti = () => {};
  altra.applica(letto);
  assert.deepEqual(altra.squadraGilda, SEI.slice(-1));
  letto.altro.riserve = SEI; altra.applica(letto);
  assert.deepEqual(altra.squadraGilda, SEI, 'mai vuota');
});
test('dalla sede si va alla torre o al cimitero con la gilda già scelta', () => {
  const S = pagine('it', 640, 360, 'squadraGilda', S => { S.conGilda = false; }), { borgo } = S.partita;
  premi(S, TESTI.it.sede.allaTorre);
  assert.deepEqual([S.luogo, S.conGilda, borgo.dove, borgo.rientrati], ['torre', true, ['borgo', 'torre'], false]);
  assert.ok(S.seconda(S.regioneScelta), 'si apre su una zona dove la gilda può andare');
  S.vai('squadraGilda'); premi(S, TESTI.it.sede.alCimitero);
  assert.deepEqual(borgo.dove, ['cimitero', 'porta']);
});
test('i pulsanti fanno partire la squadra scelta, in ogni modalità', () => {
  const chi = SEI.slice(0, 4), fuori = S => { S.partita.riserve = SEI.slice(4); };
  let S = pagine('it', 640, 360, 'torre', fuori);
  S.entraNellaTorre();
  assert.deepEqual([S.partita.stato.ondata, S.partita.stato.eroi.map(e => e.id)], [1, chi]);
  S = pagine('it', 640, 360, 'torre', S => { fuori(S); S.regioneScelta = 'arena'; }); S.entraNellaTorre();
  assert.deepEqual([S.partita.stato.ondata, S.partita.stato.regione, S.partita.stato.eroi.map(e => e.id)], [0, 'arena', chi]);
  S = pagine('it', 640, 360, 'tomba', S => { fuori(S); S.tombaScelta = 're'; }); S.cornice.pulsanti.length && premi(S, S.partita.tOmbra('re', 'sfida'));
  assert.deepEqual([S.partita.stato.tomba, S.partita.stato.eroi.map(e => e.id)], ['re', chi]);
  S = pagine('it', 640, 360, 'tomba', S => { fuori(S); S.tombaScelta = R.PROVA; }); S.partita.sfida(R.PROVA, S.seconda(R.PROVA));
  assert.ok(!S.partita.stato.gilda, 'alla prova della strega va la squadra della storia');
  S = pagine('it', 640, 360, 'torre', S => { S.conGilda = false; }); S.entraNellaTorre();
  assert.ok(!S.partita.stato.gilda);
});

// --- La zona in lavorazione ---
test('la zona in lavorazione si vede da quando è aperta quella prima, e lì non si entra', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual(R.regioniProssime(p), []);
  tutto(p); p.completate[dopo] = 0;
  assert.deepEqual(R.regioniProssime(p), [PROSSIMA]);
  assert.equal(R.regioniAperte(p).includes(PROSSIMA), false);
  const S = pagine('it', 640, 360, 'torre', S => { S.regioneScelta = PROSSIMA; });
  assert.ok(S.mostrati[3].at(-1).cantiere && S.mostrati[3].at(-1).id === PROSSIMA);
  assert.ok(scritte(S).includes(TESTI.it.prossime.stato));
  assert.ok(S.cornice.pulsanti.at(-1).spento);
  S.entraNellaTorre();
  assert.equal(S.partita.stato, undefined);
  S.regioneScelta = REGIONI.at(-1);
  S.tastoTorre({ key: 'ArrowUp' });
  assert.equal(S.regioneScelta, PROSSIMA, 'ci si arriva anche con le frecce');
});
test('quando la zona c\'è, la scritta sparisce da sola', () => {
  const dati = { ...DATI, prossime: { [REGIONI.at(-1)]: { dopo: REGIONI.at(-2) } } }, R2 = require('./carica')().creaRegole(dati);
  assert.deepEqual(R2.regioniProssime(tutto(R2.nuoviProgressi())), []);
});
test('testi della zona in lavorazione in tutte le lingue', () => {
  for (const l of LINGUE) for (const id of Object.keys(DATI.prossime)) for (const x of [TESTI[l].prossime.stato, TESTI[l].prossime.testo, TESTI[l].prossime[id].nome, TESTI[l].prossime[id].breve]) assert.ok(x);
});
