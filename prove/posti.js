// In quanti si entra. Finché chi è stato rapito non torna: quattro per squadra nel Pozzo, nel Mezzanino e nella Stampede, con una scelta ricordata a parte da quella delle altre zone. Da quando è tornato: cinque nella squadra della storia e quattro nella gilda, ovunque. node --test prove/posti.js
const test = require('node:test'), assert = require('node:assert/strict'), { DATI, TESTI, R, ASPETTO, schermata, dentro } = require('./schermata');
const D = R.dati, ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), STRETTE = ZONE.filter(id => DATI.regioni[id].posti), LARGHE = ZONE.filter(id => !DATI.regioni[id].posti), GILDA = Object.keys(DATI.gilda.personaggi), LINGUE = Object.keys(TESTI), copia = x => JSON.parse(JSON.stringify(x));
const ruolo = id => D.personaggi[id].ruolo, ids = s => s.eroi.map(e => e.id), rilegge = (p, s = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
// Tutto finito prima di "zona", con tutti i compagni e la gilda
function tutto(zona, p = R.nuoviProgressi()) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  if (zona) p.completate[zona] = 0;
  Object.assign(p, { oro: 1e7, quest: 3, ingaggi: [...R.capitoli] }); p.stampede.vinte = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista']) R.scegliRecluta(p, id);
  require('./carica').sede(R, p); for (const id of GILDA) assert.ok(R.arruola(p, id), id);
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
  return p;
}
// Le zone strette che si vedono prima che torni chi era stato rapito. In Casa e in cima si arriva solo dopo
const PRIMA = STRETTE.filter(id => ZONE.indexOf(id) <= ZONE.indexOf(DATI.rapimento.zona)), DOPO = STRETTE.filter(id => !PRIMA.includes(id));
// Com'è la partita da quando è tornato: passa dal salvataggio, come chi aveva finito il Mezzanino quando si andava ancora in sei
const liberata = p => { const q = copia(p); q.liberato = 'lei'; return rilegge(q).progressi; };
const compagniDi = (p, zona) => R.squadra(p, zona).slice(R.protagonistiIn(p, zona).length);

// --- Quanti posti ---
test('prima che torni chi era stato rapito: quattro per squadra nel Pozzo, nel Mezzanino e nella Stampede, e in tutte le altre zone sei', () => {
  assert.deepEqual(STRETTE, ['pozzo', 'mezzanino', 'casa', 'cima']); assert.equal(DATI.stampede.quanti, 4);
  const p = tutto();
  assert.deepEqual([PRIMA, DOPO], [['pozzo', 'mezzanino'], ['casa', 'cima']]); assert.deepEqual(R.quantiStampede(p), [4, 4]);
  for (const zona of PRIMA) { assert.equal(R.partyMassimo(p, zona), 4); assert.equal(R.postiGilda(p, zona), 4); assert.equal(R.postiContati(p, zona), 4); assert.equal(R.postiCompagni(p, zona), 4 - R.protagonistiIn(p, zona).length); }
  for (const zona of [undefined, ...LARGHE]) { assert.equal(R.partyMassimo(p, zona), 6, zona); assert.deepEqual(R.squadra(p, zona), R.squadra(p)); assert.equal(R.postiGilda(p, zona), 6); assert.equal(R.postiContati(p, zona), undefined); }
  p.completate.tribunale = 0; assert.equal(R.partyMassimo(p), 5); assert.equal(R.partyMassimo(p, 'pozzo'), 4, 'i posti sono suoi, non dipendono dalle zone finite');
  assert.equal(R.partyMassimo(R.nuoviProgressi()), DATI.generali.partyMassimo);
});
test('da quando è tornato: cinque e quattro ovunque, qualunque zona si sia finita, e mai più sei', () => {
  assert.deepEqual(DATI.generali.ritrovati, { storia: 5, gilda: 4 });
  const p = tutto(), q = liberata(p); assert.equal(R.squadra(p).length, 6);
  for (const zona of [undefined, ...ZONE]) { assert.deepEqual([R.partyMassimo(q, zona), R.postiGilda(q, zona), R.postiCompagni(q, zona), R.postiContati(q, zona)], [5, 4, 3, undefined], zona); assert.deepEqual(R.squadra(q, zona), R.squadra(q), 'una squadra sola'); assert.equal(R.squadra(q, zona).length, 5); assert.equal(R.squadraGilda(q, zona).length, 4); }
  assert.deepEqual(R.quantiStampede(q), [5, 4]);
  q.completate.tribunale = q.completate.castello = 0; assert.deepEqual([R.partyMassimo(q), R.postiGilda(q)], [5, 4]);
});
test('da quando è tornato si entra in cinque e in quattro dappertutto: torre, Sotterranei, cimitero e Stampede', () => {
  const p = liberata(tutto()), quattro = R.squadraGilda(p), sei = GILDA.slice(0, 6);
  for (const zona of ZONE) { const s = R.iniziaRun(p, 3, false, zona); assert.equal(s.eroi.length, 5, zona); if (s.schiera) assert.equal(s.schiera.altra.eroi.length, 4, zona); }
  assert.equal(R.iniziaOndate(p, 3, 'pozzo').eroi.length, 5); assert.equal(R.iniziaOmbra(p, 3, 'custode').eroi.length, 5);
  for (const [nome, inizia] of Object.entries({ torre: chi => R.iniziaSeconda(p, 3, 'cripta', chi), Sotterranei: chi => R.iniziaOndate(p, 3, 'pozzo', chi), cimitero: chi => R.iniziaOmbra(p, 3, 'custode', chi) })) { assert.equal(inizia(quattro).eroi.length, 4, nome); assert.equal(inizia(sei), null, `${nome}: in sei non più`); assert.equal(inizia(quattro.slice(1)).eroi.length, 3, nome); }
  assert.equal(R.iniziaSeconda(p, 3, 'cripta').eroi.length, 4, 'e se nessuno sceglie se ne propongono quattro'); assert.equal(R.iniziaSeconda(tutto(), 3, 'cripta', sei).eroi.length, 6, 'prima in sei');
  const s = R.iniziaStampede(p, 3, R.squadreProposte(p)); assert.deepEqual([s.eroi.length, s.stampede.altra.eroi.length], [5, 4]);
});
test('i posti valgono salendo la torre: Sotterranei, cimitero e Stampede hanno le loro squadre', () => {
  const p = tutto();
  for (const zona of PRIMA) {
    assert.equal(R.iniziaRun(p, 3, false, zona).eroi.length, 4, zona);
    if (R.regioneOndate(p) !== zona) continue;
    assert.equal(R.iniziaOndate(p, 3, zona).eroi.length, 6);
  }
  assert.equal(R.iniziaOndate(p, 3, 'pozzo').eroi.length, 6); assert.equal(R.iniziaOmbra(p, 3, 'custode').eroi.length, 6);
  assert.equal(R.iniziaRun(p, 3, false, 'giardino').eroi.length, 6); assert.equal(R.iniziaRun(p, 3, false, 'giardino').schiera.altra.eroi.length, 6);
  const s = R.iniziaStampede(p, 3, R.squadreProposte(p)); assert.deepEqual([s.eroi.length, s.stampede.altra.eroi.length], [4, 4]);
});

test('il rinforzo di una regione si moltiplica con quello del piano, solo salendo la torre; i Sotterranei restano com\'erano', () => {
  for (const zona of STRETTE.filter(id => !DATI.regioni[id].traLeScale)) {   // il Mezzanino è nato per quattro, senza rinforzo da correggere
    const { torre, piani } = DATI.regioni[zona], suoi = R.pianiDi(zona);
    const meno = x => x > 0 && x < 1, piu = x => x > 1 && x < 2, giusto = DATI.regioni[zona].finale ? piu : meno;   // la cima era tarata per quattro, e ci si sale in cinque: lì i nemici salgono
    assert.ok(giusto(torre.vita) && giusto(torre.danno), zona);
    piani.forEach((x, i) => { if (x.torre) assert.deepEqual(suoi[i].torre, { vita: x.torre.vita * torre.vita, danno: x.torre.danno * torre.danno }, `${zona} ${i + 1}`); else if (!x.riposo) assert.deepEqual(suoi[i].torre, torre); });
  }
  for (const zona of [...LARGHE, 'mezzanino']) DATI.regioni[zona].piani.forEach((x, i) => assert.deepEqual(R.pianiDi(zona)[i].torre, x.torre, zona));
  const p = tutto(), prima = R.iniziaOndate(p, 9, 'pozzo').nemici.map(n => [n.tipo, n.pvMax, n.attacco]), { torre } = D.regioni.pozzo, senza = require('./carica')();
  delete senza.DATI.regioni.pozzo.torre; const S = senza.creaRegole(senza.DATI); assert.ok(torre);
  assert.deepEqual(S.iniziaOndate(copia(p), 9, 'pozzo').nemici.map(n => [n.tipo, n.pvMax, n.attacco]), prima);
});

// --- Chi viene ---
test('finché non si sceglie si propone chi cura e chi incassa, da chi c\'è già in squadra', () => {
  const p = tutto();
  for (const zona of PRIMA) assert.deepEqual(compagniDi(p, zona).map(ruolo), ['healer', 'tank']);
  R.lasciaRecluta(p, 'chierica'); assert.deepEqual(compagniDi(p, 'mezzanino').map(ruolo), ['tank', 'spalla'], 'chi resta a casa non torna da solo');
  assert.deepEqual(R.squadraGilda(p, 'pozzo').map(ruolo).sort(), [...DATI.generali.primiRuoli].sort()); assert.ok(R.squadraGilda(p, 'pozzo').includes('juan'));
});
test('la scelta vale solo dove i posti sono contati, e si salva; la squadra delle altre zone non si tocca', () => {
  const p = tutto(), grande = R.squadra(p), via = R.squadraGilda(p, 'pozzo')[0], dentro = GILDA.find(id => !R.squadraGilda(p, 'pozzo').includes(id));
  assert.ok(R.lasciaRecluta(p, 'chierica', 'pozzo')); assert.ok(R.postoLibero(p, 'pozzo')); assert.ok(!R.squadraPiena(p, 'pozzo'));
  assert.ok(R.scegliRecluta(p, 'assassino', true, 'pozzo')); assert.ok(R.scambiaGilda(p, via, dentro, 'pozzo'));
  const q = rilegge(p).progressi;
  for (const x of [p, q]) {
    assert.deepEqual(R.squadra(x), grande); for (const zona of LARGHE) assert.deepEqual(R.squadra(x, zona), grande, zona);
    for (const zona of PRIMA) assert.deepEqual(compagniDi(x, zona).sort(), ['assassino', 'pietra'], zona);
    assert.ok(R.squadraGilda(x, 'pozzo').includes(dentro) && !R.squadraGilda(x, 'pozzo').includes(via)); assert.equal(R.squadraGilda(x, 'giardino').length, 6);
    const s = R.iniziaRun(x, 5, false, 'pozzo'); assert.deepEqual([ids(s), ids(s.schiera.altra)], [R.squadra(x, 'pozzo'), R.squadraGilda(x, 'pozzo')]);
  }
  R.scegliRecluta(p, 'prefica'); assert.ok(!R.squadra(p, 'mezzanino').includes('prefica'), 'cambiare quella grande non cambia questa');
  // Tornato chi mancava la squadra è una sola: prima quelli scelti per le zone strette, poi gli altri finché c'è posto. Cambiarla in una zona la cambia ovunque
  const dopo = liberata(p); assert.deepEqual(compagniDi(dopo).length, 3); for (const id of ['assassino', 'pietra']) assert.ok(R.squadra(dopo).includes(id), id);
  assert.ok(R.lasciaRecluta(dopo, 'pietra', 'pozzo')); for (const zona of [undefined, ...ZONE]) assert.ok(!R.squadra(dopo, zona).includes('pietra'), zona);
  const [w] = R.squadraGilda(dopo, 'pozzo'), z = GILDA.find(id => !R.squadraGilda(dopo, 'pozzo').includes(id)); assert.ok(R.scambiaGilda(dopo, w, z, 'pozzo')); for (const zona of [undefined, 'giardino', 'pozzo']) assert.ok(R.squadraGilda(dopo, zona).includes(z) && !R.squadraGilda(dopo, zona).includes(w), zona);
});
test('nella storia uno per ruolo e mai più dei posti; nella gilda chi si vuole, sempre al completo', () => {
  const p = tutto();
  assert.ok(!R.scegliRecluta(p, 'fuochista', true, 'mezzanino'), 'è piena');
  assert.ok(R.scegliRecluta(p, 'prefica', true, 'mezzanino')); assert.deepEqual(compagniDi(p, 'mezzanino'), ['prefica', 'pietra'], 'chi cura prende il posto di chi cura');
  assert.ok(!R.scegliRecluta(p, 'vera', true, 'mezzanino'));
  const [a, b] = GILDA.filter(id => !R.squadraGilda(p, 'pozzo').includes(id)), [x, y] = R.squadraGilda(p, 'pozzo');
  assert.ok(!R.scambiaGilda(p, a, b, 'pozzo')); assert.ok(!R.scambiaGilda(p, x, y, 'pozzo')); assert.ok(!R.scambiaGilda(p, x, 'pietra', 'pozzo'));
  assert.ok(R.scambiaGilda(p, x, a, 'pozzo') && R.scambiaGilda(p, y, b, 'pozzo')); assert.equal(R.squadraGilda(p, 'pozzo').length, 4);
  p.gilda = p.gilda.filter(id => id !== a); assert.equal(R.squadraGilda(p, 'pozzo').length, 4, 'se uno non c\'è più il posto lo prende un altro');
});
test('per il Pozzo bastano quattro della gilda, per il Giardino ne servono sei finché non torna chi è stato rapito', () => {
  const p = tutto();
  for (const [quanti, pozzo, giardino] of [[6, 0, 0], [5, 0, 1], [4, 0, 2], [3, 1, 3], [0, 4, 6]]) { p.gilda = GILDA.slice(0, quanti); assert.deepEqual([R.mancaGilda(p, 'pozzo'), R.mancaGilda(p, 'giardino'), R.mancaGilda(p, 'casa')], [pozzo, giardino, 0]); assert.equal(!!R.iniziaRun(p, 1, false, 'pozzo'), !pozzo); }
  p.liberato = 'lei'; R.lasciaRecluta(p, 'fuochista');
  for (const [quanti, mancano] of [[6, 0], [4, 0], [3, 1], [0, 4]]) { p.gilda = GILDA.slice(0, quanti); for (const zona of ['pozzo', 'giardino']) { assert.equal(R.mancaGilda(p, zona), mancano, zona); assert.equal(!!R.iniziaRun(p, 1, false, zona), !mancano, zona); } }
});
test('una gilda più numerosa dei posti del Giardino ne sceglie sei lì e quattro nel Pozzo', () => {
  const p = tutto(), nuovi = ['uno', 'due', 'tre', 'quattro'];
  for (const id of nuovi) D.personaggi[id] = D.personaggi.vera;
  try {
    p.gilda = [...GILDA, ...nuovi];
    assert.deepEqual([R.squadraGilda(p, 'giardino').length, R.squadraGilda(p, 'pozzo').length], [6, 4]);
    assert.ok(R.scambiaGilda(p, GILDA[0], 'tre', 'giardino')); assert.ok(R.squadraGilda(p, 'giardino').includes('tre')); assert.ok(!R.squadraGilda(p, 'pozzo').includes('tre')); assert.equal(R.squadraGilda(p, 'giardino').length, 6);
  } finally { for (const id of nuovi) delete D.personaggi[id]; }
});

// --- Le run, la ripartenza e i salvataggi ---
test('si riparte dal guardiano con chi c\'era; se erano in sei, con i quattro scelti per lì', () => {
  const p = tutto('pozzo'), s = R.iniziaRun(p, 4, false, 'pozzo'); s.piano = 5; s.ripartenza = null;
  const q = copia(p); q.ripartenza = { regione: 'pozzo', piano: 6, ulti: q.ulti, compagni: ['chierica', 'pietra', 'gladiatrice', 'fuochista'], buff: [], buffGilda: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  R.lasciaRecluta(q, 'chierica', 'pozzo'); R.scegliRecluta(q, 'fuochista', true, 'pozzo');
  const r = R.iniziaRun(rilegge(q).progressi, 4, true, 'pozzo');
  assert.deepEqual(ids(r).sort(), ['fuochista', 'lei', 'lui', 'pietra']); assert.deepEqual(ids(r.schiera.altra), R.squadraGilda(q, 'pozzo')); assert.equal(r.piano, 6);
  q.ripartenza.compagni = ['chierica', 'pietra']; q.ripartenza.chiGilda = ['selva', 'tullio', 'nerina', 'juan'];
  const t = R.iniziaRun(rilegge(q).progressi, 4, true, 'pozzo'); assert.deepEqual(ids(t).sort(), ['chierica', 'lei', 'lui', 'pietra'], 'non chi si è scelto dopo'); assert.deepEqual(ids(t.schiera.altra).sort(), ['juan', 'nerina', 'selva', 'tullio']);
  q.ripartenza.compagni = ['pietra']; assert.equal(R.compagniRipartenza(q).length, 2, 'un posto che si è liberato si riempie');
});
test('chi in Casa si è dimenticato un compagno riparte senza, e nessuno ne prende il posto', () => {
  const p = tutto('casa'); p.ripartenza = { regione: 'casa', piano: 6, ulti: p.ulti, compagni: ['pietra'], dimenticati: [{ cosa: 'compagno', chi: 'chierica' }], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  p.liberato = 'lei'; R.lasciaRecluta(p, 'fuochista'); p.ripartenza.compagni = ['pietra', 'gladiatrice'];
  assert.deepEqual(R.compagniRipartenza(p), ['pietra', 'gladiatrice']); assert.equal(R.iniziaRun(p, 4, true, 'casa').eroi.length, 4, 'cinque meno chi manca');
  p.ripartenza.compagni = ['pietra', 'gladiatrice', 'fuochista']; assert.equal(R.compagniRipartenza(p).length, 2, 'erano in sei: il posto di chi manca resta suo'); assert.ok(!R.compagniRipartenza(p).map(ruolo).includes('healer'));
  p.ripartenza.compagni = ['pietra']; assert.deepEqual(R.compagniRipartenza(p), ['pietra', 'gladiatrice'], 'erano in quattro: il posto nuovo lo prende chi è in squadra, quello di chi manca no');
  R.lasciaRecluta(p, 'gladiatrice'); assert.deepEqual(R.compagniRipartenza(p), ['pietra']);
});
test('un salvataggio di prima passa alla versione nuova; chi era già dentro in sei finisce in sei', () => {
  const larga = zona => { const { posti } = D.regioni[zona]; delete D.regioni[zona].posti; try { const p = tutto(zona); return { p, s: R.iniziaRun(p, 6, false, zona) }; } finally { D.regioni[zona].posti = posti; } };
  for (const zona of STRETTE.filter(id => id !== 'mezzanino')) {   // lì non c'è mai entrato nessuno in sei
    const { p, s } = larga(zona), v = JSON.parse(R.scriviSalvataggio(p, {}, s)); delete v.progressi.scelte; v.versione = 52;
    const letto = R.leggiSalvataggio(JSON.stringify(v));
    assert.ok(letto.convertito); assert.deepEqual(letto.progressi.scelte, { storia: {}, gilda: {} });
    assert.equal(letto.run?.eroi.length, 6, zona); if (s.schiera) assert.equal(letto.run.schiera.altra.eroi.length, 6);
    assert.equal(rilegge(letto.progressi, letto.run).run.eroi.length, 6, 'e si rilegge ancora'); assert.equal(R.iniziaRun(letto.progressi, 6, false, zona).eroi.length, PRIMA.includes(zona) ? 4 : 5, 'la prossima è da quanti sono i posti');
  }
  const sei = [['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], p = tutto(), s = R.iniziaStampede(p, 5, sei, [6, 6]);
  assert.equal(rilegge(p, s).run.stampede.altra.eroi.length, 6); assert.equal(R.iniziaStampede(p, 5, sei), null);
  assert.deepEqual(R.squadreProposte(p).map(l => l.length), [4, 4], 'le ultime da sei non si ripropongono');
  const dopo = copia(p); dopo.liberato = 'lei'; assert.equal(rilegge(dopo, s).run.stampede.altra.eroi.length, 6, 'nemmeno il ritorno la interrompe'); assert.deepEqual(R.squadreProposte(liberata(p)).map(l => l.length), [5, 4]);
});
test('chi era già in Casa o in cima in quattro, o nel Giardino in sei, finisce così; la prossima è da cinque', () => {
  for (const [zona, quanti, altri] of [['casa', 4], ['cima', 4], ['giardino', 6, 6], ['pozzo', 4, 4]]) {
    const { posti } = D.regioni[zona], p = tutto(posti && zona); if (posti) D.regioni[zona].posti = 4;
    const s = R.iniziaRun(p, 6, false, zona); if (posti) D.regioni[zona].posti = posti;
    const v = JSON.parse(R.scriviSalvataggio(p, {}, s)); delete v.run.turnoUnico; v.progressi.liberato = 'lei';
    const { run, progressi } = R.leggiSalvataggio(JSON.stringify(v)); assert.deepEqual([run?.eroi.length, run?.schiera?.altra.eroi.length], [quanti, altri], zona); assert.equal(run.turnoUnico, null);
    const nuova = R.iniziaRun(progressi, 6, false, zona); assert.deepEqual([nuova.eroi.length, nuova.schiera?.altra.eroi.length], [5, altri && 4], zona);
  }
});
test('una scelta rovinata si butta, e si torna alla proposta', () => {
  const p = tutto(), proposta = [R.squadra(p, 'casa'), R.squadraGilda(p, 'pozzo')];
  for (const rotta of [null, 3, { storia: 3, gilda: [] }, { storia: { 4: ['lui', 'pietra'] }, gilda: { 4: ['vera'] } }, { storia: { 4: ['chierica', 'prefica'] }, gilda: { 4: ['vera', 'vera', 'selva', 'juan'] } }, { storia: { 4: ['nessuno'] }, gilda: { 4: ['vera', 'selva', 'juan', 'pietra'] } }]) {
    const v = JSON.parse(R.scriviSalvataggio(p)); v.progressi.scelte = rotta;
    const q = R.leggiSalvataggio(JSON.stringify(v)).progressi; assert.deepEqual([R.squadra(q, 'casa'), R.squadraGilda(q, 'pozzo')], proposta, JSON.stringify(rotta));
  }
});
test('le squadre salvate: dove i posti sono pochi quelle grandi dicono perché non vanno, e quelle da quattro vanno ovunque', () => {
  const p = tutto(); R.salvaSquadra(p, 'storia'); R.salvaSquadra(p, 'storia', undefined, null, 'mezzanino');
  const [grande, piccola] = p.salvate.storia, prima = R.squadra(p);
  assert.deepEqual(R.mancaSalvata(p, 'storia', grande, 'mezzanino'), [{ tipo: 'posti', serve: 4, posti: 2 }]); assert.equal(R.richiamaSquadra(p, 'storia', 0, 'mezzanino'), null);
  assert.deepEqual([grande, piccola].map(s => R.mancaSalvata(p, 'storia', s).length), [0, 0]); assert.equal(R.salvataInCampo(p, 'storia', undefined, 'mezzanino'), 1); assert.equal(R.salvataInCampo(p, 'storia'), 0);
  R.scegliRecluta(p, 'prefica', true, 'mezzanino'); assert.ok(R.richiamaSquadra(p, 'storia', 1, 'mezzanino')); assert.deepEqual(R.squadra(p, 'mezzanino'), piccola.gruppi[0]); assert.deepEqual(R.squadra(p), prima);
  p.salvate[R.STAMPEDE] = [{ numero: 1, nome: '', gruppi: [['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], ulti: p.ulti, proprie: {} }];
  const q = rilegge(p).progressi; assert.equal(q.salvate.stampede.length, 1, 'non si perde'); assert.deepEqual(R.mancaSalvata(q, R.STAMPEDE, q.salvate.stampede[0]), [{ tipo: 'postiSquadra', serve: 6, posti: 4 }]); assert.equal(R.richiamaSquadra(q, R.STAMPEDE, 0), null);
});
test('le squadre salvate da quando è tornato: quelle da sei restano ma dicono perché non vanno, quelle che ci stanno si richiamano', () => {
  const p = tutto(), sei = GILDA.slice(0, 6), sal = gruppi => ({ numero: 1, nome: '', gruppi, ulti: null, proprie: {} }); R.salvaSquadra(p, 'storia'); R.salvaSquadra(p, 'storia', undefined, null, 'mezzanino');
  p.salvate.gilda = [sal([sei]), { ...sal([sei.slice(0, 4)]), numero: 2 }];
  p.salvate[R.STAMPEDE] = [[['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], [['lui', 'chierica', 'pietra', 'vera'], ['lei', 'fuochista', 'selva', 'juan']]].map((g, i) => ({ ...sal(g), numero: i + 1, ulti: p.ulti }));
  assert.deepEqual(R.mancaSalvata(p, 'gilda', p.salvate.gilda[0]), [], 'prima in sei si può');
  const q = liberata(p); for (const quale of ['storia', 'gilda', R.STAMPEDE]) assert.equal(q.salvate[quale].length, 2, `${quale}: non si perde niente`);
  const motivi = (quale, i) => R.mancaSalvata(q, quale, q.salvate[quale][i]);
  for (const zona of [undefined, 'pozzo', 'casa']) { assert.deepEqual(R.mancaSalvata(q, 'storia', q.salvate.storia[0], zona), [{ tipo: 'posti', serve: 4, posti: 3 }], zona); assert.deepEqual(R.mancaSalvata(q, 'storia', q.salvate.storia[1], zona), [], zona); }
  assert.equal(R.richiamaSquadra(q, 'storia', 0), null); assert.ok(R.richiamaSquadra(q, 'storia', 1)); assert.deepEqual(R.squadra(q), q.salvate.storia[1].gruppi[0]);
  assert.deepEqual(motivi('gilda', 0), [{ tipo: 'postiSede', serve: 6, posti: 4 }]); assert.deepEqual(motivi('gilda', 1), []);
  assert.deepEqual(motivi(R.STAMPEDE, 0), [{ tipo: 'postiSquadra', serve: 6, posti: 5 }]); assert.equal(R.richiamaSquadra(q, R.STAMPEDE, 0), null);
  assert.deepEqual(motivi(R.STAMPEDE, 1), []); assert.ok(R.richiamaSquadra(q, R.STAMPEDE, 1)); const [a, b] = R.squadreProposte(q); assert.deepEqual([a.length, b.length], [5, 4]); for (const id of ['lui', 'lei', 'chierica', 'pietra', 'vera']) assert.ok(a.includes(id), id); for (const id of ['fuochista', 'selva', 'juan']) assert.ok(b.includes(id), id);
  for (const g of [[['lui', 'lei', 'chierica', 'pietra'], ['vera', 'fuochista', 'selva', 'juan', 'nerina']], [['lui', 'lei', 'chierica', 'pietra', 'vera', 'marina'], ['fuochista', 'selva', 'juan']]]) assert.equal(R.mancaSalvata(q, R.STAMPEDE, { ...sal(g), ulti: p.ulti })[0].tipo, 'postiSquadra');
});

// --- Le pagine ---
const chiaro = t => t.replace(/\s+/g, ' ').trim(), testi = S => chiaro([...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ')), casella = (S, id) => S.corpo.tocchi.find(t => t.elenco?.[1] === id), LUNGHI = Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'WWWWWWWWWW']));
function pagina(luogo, zona, { lingua = 'it', formato = [640, 360], nomi, parte = 'membri', prepara = () => {} } = {}) {
  const S = schermata(lingua, ...formato, S => S[S.luogo](S.corpo, S.partita), nomi), p = S.partita;
  tutto(undefined, p.progressi);
  Object.assign(p, { scoperte: ZONE, scene: [], lezioni: [], schermate: S, borgo: { arriva() {} } });
  Object.assign(S, { luogo, regioneScelta: zona, conGilda: false, parte, quadro: { mostra: () => [] } }); S.vai = l => { S.luogo = l; S.rifai(); };
  prepara(p.progressi, S); S.rifai();
  return S;
}
const premi = (S, t) => { const b = S.cornice.pulsanti.find(b => b.t === t); assert.ok(b && !b.spento, `manca "${t}": ${testi(S)}`); S.cornice.tocchi.find(q => q.bottone && q.x === b.x && q.y === b.y).azione(); };
test('ogni zona con i posti contati dice in quanti si va, davanti alla torre e nella pagina della squadra, dove c\'è anche perché; le altre no', () => {
  for (const lingua of LINGUE) {
    for (const zona of PRIMA) for (const luogo of ['squadraTorre', 'torre']) { const S = pagina(luogo, zona, { lingua }), riga = luogo === 'torre' ? S.partita.t('grafica.zona.posti', { posti: 4 }) : S.sq('posti.' + zona, { posti: 4 }); assert.match(riga, /4/); assert.doesNotMatch(riga, /\{|posti\./); assert.ok(testi(S).includes(riga), `${lingua} ${zona} ${luogo}`); }
    const S = pagina('squadraStampede', null, { lingua }); assert.ok(testi(S).includes(S.sq('posti.stampede', { posti: 4 })));
    const G = pagina('squadraTorre', 'giardino', { lingua }); assert.equal(G.formata.posti, ''); assert.deepEqual(G.formata.gruppi.map(g => g.posti), [6, 6]);
  }
});
test('da quando è tornato chi era stato rapito nessuna zona ha più posti suoi: cinque e quattro ovunque, e la Stampede dice quanti in ognuna', () => {
  const prepara = pr => Object.assign(pr, liberata(pr));
  for (const lingua of LINGUE) {
    for (const zona of ZONE.filter(id => !R.rovescia(id))) { const S = pagina('squadraTorre', zona, { lingua, prepara }); assert.equal(S.formata.posti, '', zona); assert.deepEqual(S.formata.gruppi.map(g => [g.ids.length, g.posti]), R.conMete(zona) ? [[5, 5], [4, 4]] : [[5, 5]], zona); }
    const S = pagina('squadraStampede', null, { lingua, prepara }), riga = S.sq('posti.stampedeDue', { prima: 5, seconda: 4 }); assert.match(riga, /5.*4/); assert.doesNotMatch(riga, /\{|posti\./); assert.ok(testi(S).includes(riga)); assert.deepEqual(S.formata.gruppi.map(g => g.ids.length), [5, 4]);
  }
});
test('nel Pozzo si scambia chi viene in tutte e due le squadre, ognuna con chi è rimasto della sua', () => {
  const S = pagina('squadraTorre', 'pozzo'), pr = S.partita.progressi, prima = R.squadra(pr), [via] = R.squadraGilda(pr, 'pozzo'), sede = GILDA.find(id => !R.squadraGilda(pr, 'pozzo').includes(id));
  assert.deepEqual(S.formata.gruppi.map(g => [g.ids.length, g.posti]), [[4, 4], [4, 4]]);
  casella(S, sede).azione(); premi(S, S.sq('scambia')); assert.ok(casella(S, via)); assert.ok(!casella(S, 'pietra')?.azione || S.formata.conChi(sede).every(id => GILDA.includes(id)));
  casella(S, via).azione(); assert.ok(R.squadraGilda(pr, 'pozzo').includes(sede) && !R.squadraGilda(pr, 'pozzo').includes(via));
  casella(S, 'gladiatrice').azione(); premi(S, S.sq('porta', { chi: S.partita.nomeEroe('gladiatrice') })); casella(S, 'chierica').azione();
  assert.deepEqual(R.squadra(pr, 'pozzo').slice(2).sort(), ['gladiatrice', 'pietra']); assert.deepEqual(R.squadra(pr), prima); assert.equal(R.squadraGilda(pr, 'giardino').length, 6);
});
test('una squadra della Stampede salvata da sei si vede, con il perché non va', () => {
  for (const lingua of LINGUE) {
    const S = pagina('squadraStampede', null, { lingua, parte: 'salvate', prepara: (pr, S) => { pr.salvate[R.STAMPEDE] = [{ numero: 1, nome: '', gruppi: [['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], ulti: pr.ulti, proprie: {} }]; S.salvataVista = 1; } });
    assert.ok(testi(S).includes(S.sv('manca.postiSquadra', { serve: 6, posti: 4 }))); assert.ok(testi(S).includes(S.sv('nonVa')));
  }
});
test('niente esce e niente si copre, con i nomi normali e con i più larghi', () => {
  const copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
  for (const lingua of LINGUE) for (const formato of [[640, 360], [360, 640], [1280, 720]]) for (const nomi of [undefined, LUNGHI]) for (const [luogo, zona] of [...STRETTE.flatMap(z => [['squadraTorre', z], ['torre', z]]), ['squadraStampede', null], ['stampede', null]]) {
    for (const prepara of [undefined, pr => Object.assign(pr, liberata(pr))]) {
    const S = pagina(luogo, zona, { lingua, formato, nomi, prepara }), dove = `${luogo} ${zona} ${lingua} ${formato.join('x')}${prepara ? ' dopo' : ''}`;
    for (const q of S.corpo.scritte) { assert.ok(q.x >= S.corpo.x && q.x + q.l <= S.corpo.x + S.corpo.largo, `${dove}: "${q.t}" esce`); const r = S.corpo.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); if (r) assert.ok(dentro(q, r), `${dove}: "${q.t}" esce dal suo riquadro`); }
    S.corpo.scritte.forEach((q, i) => { for (const k of S.corpo.scritte.slice(i + 1)) assert.ok(!copre(q, k), `${dove}: "${q.t}" e "${k.t}"`); });
    for (const q of [...S.corpo.scritte, ...S.cornice.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}/, dove);
  } }
});
