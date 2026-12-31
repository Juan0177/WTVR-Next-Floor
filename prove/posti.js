// Dove i posti sono contati: quattro per squadra nel Pozzo, in Casa e nella Stampede, con una scelta ricordata a parte da quella delle altre zone. node --test prove/posti.js
const test = require('node:test'), assert = require('node:assert/strict'), { DATI, TESTI, R, ASPETTO, schermata, dentro } = require('./schermata');
const { primaDeiLivelli } = require('./gear-vecchio');
const D = R.dati, ZONE = Object.keys(DATI.regioni), STRETTE = ZONE.filter(id => DATI.regioni[id].posti), LARGHE = ZONE.filter(id => !DATI.regioni[id].posti), GILDA = Object.keys(DATI.gilda.personaggi), LINGUE = Object.keys(TESTI), copia = x => JSON.parse(JSON.stringify(x));
const ruolo = id => D.personaggi[id].ruolo, ids = s => s.eroi.map(e => e.id), rilegge = (p, s = null) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
// Tutto finito prima di "zona", con tutti i compagni e la gilda
function tutto(zona, p = R.nuoviProgressi()) {
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  if (zona) p.completate[zona] = 0;
  Object.assign(p, { oro: 1e7, quest: 3, ingaggi: [...R.capitoli] }); p.stampede.vinte = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  for (const id of ['chierica', 'pietra', 'gladiatrice', 'fuochista']) R.scegliRecluta(p, id);
  R.costruisciGilda(p); for (const id of GILDA) assert.ok(R.arruola(p, id), id);
  return p;
}
const compagniDi = (p, zona) => R.squadra(p, zona).slice(R.protagonistiIn(p, zona).length);

// --- Quanti posti ---
test('quattro per squadra nel Pozzo, nel Mezzanino, in Casa, in cima e nella Stampede; in tutte le altre zone resta com\'era', () => {
  assert.deepEqual(STRETTE, ['pozzo', 'mezzanino', 'casa', 'cima']); assert.equal(DATI.stampede.quanti, 4);
  const p = tutto();
  for (const zona of STRETTE) { assert.equal(R.partyMassimo(p, zona), 4); assert.equal(R.postiGilda(zona), 4); assert.equal(R.postiCompagni(p, zona), 4 - R.protagonistiIn(p, zona).length); }
  for (const zona of [undefined, ...LARGHE]) { assert.equal(R.partyMassimo(p, zona), 6, zona); assert.deepEqual(R.squadra(p, zona), R.squadra(p)); assert.equal(R.postiGilda(zona), DATI.gilda.massimo); }
  p.completate.tribunale = 0; assert.equal(R.partyMassimo(p), 5); assert.equal(R.partyMassimo(p, 'casa'), 4, 'i posti sono suoi, non dipendono dalle zone finite');
  assert.equal(R.partyMassimo(R.nuoviProgressi()), DATI.generali.partyMassimo);
});
test('i posti valgono salendo la torre: Sotterranei, cimitero e Stampede hanno le loro squadre', () => {
  const p = tutto();
  for (const zona of STRETTE) {
    assert.equal(R.iniziaRun(p, 3, false, zona).eroi.length, 4, zona);
    if (R.regioneOndate(p) !== zona) continue;
    assert.equal(R.iniziaOndate(p, 3, zona).eroi.length, 6);
  }
  assert.equal(R.iniziaOndate(p, 3, 'pozzo').eroi.length, 6); assert.equal(R.iniziaOmbra(p, 3, 'custode').eroi.length, 6);
  assert.equal(R.iniziaRun(p, 3, false, 'giardino').eroi.length, 6); assert.equal(R.iniziaRun(p, 3, false, 'giardino').schiera.altra.eroi.length, 6);
  const s = R.iniziaStampede(p, 3, R.squadreProposte(p)); assert.deepEqual([s.eroi.length, s.stampede.altra.eroi.length], [4, 4]);
});

test('il rinforzo di una regione si moltiplica con quello del piano, solo salendo la torre; i Sotterranei restano com\'erano', () => {
  for (const zona of STRETTE.filter(id => !DATI.regioni[id].finale && !DATI.regioni[id].traLeScale)) {   // la cima e il Mezzanino sono nati per quattro, senza rinforzo da correggere
    const { torre, piani } = DATI.regioni[zona], suoi = R.pianiDi(zona);
    assert.ok(torre.vita > 0 && torre.vita < 1 && torre.danno > 0 && torre.danno < 1, zona);
    piani.forEach((x, i) => { if (x.torre) assert.deepEqual(suoi[i].torre, { vita: x.torre.vita * torre.vita, danno: x.torre.danno * torre.danno }, `${zona} ${i + 1}`); else if (!x.riposo) assert.deepEqual(suoi[i].torre, torre); });
  }
  for (const zona of [...LARGHE, 'mezzanino', 'cima']) DATI.regioni[zona].piani.forEach((x, i) => assert.deepEqual(R.pianiDi(zona)[i].torre, x.torre, zona));
  const p = tutto(), prima = R.iniziaOndate(p, 9, 'pozzo').nemici.map(n => [n.tipo, n.pvMax, n.attacco]), { torre } = D.regioni.pozzo, senza = require('./carica')();
  delete senza.DATI.regioni.pozzo.torre; const S = senza.creaRegole(senza.DATI); assert.ok(torre);
  assert.deepEqual(S.iniziaOndate(copia(p), 9, 'pozzo').nemici.map(n => [n.tipo, n.pvMax, n.attacco]), prima);
});

// --- Chi viene ---
test('finché non si sceglie si propone chi cura e chi incassa, da chi c\'è già in squadra', () => {
  const p = tutto();
  for (const zona of STRETTE) assert.deepEqual(compagniDi(p, zona).map(ruolo), ['healer', 'tank']);
  R.lasciaRecluta(p, 'chierica'); assert.deepEqual(compagniDi(p, 'casa').map(ruolo), ['tank', 'spalla'], 'chi resta a casa non torna da solo');
  assert.deepEqual(R.squadraGilda(p, 'pozzo').map(ruolo).sort(), [...DATI.generali.primiRuoli].sort()); assert.ok(R.squadraGilda(p, 'pozzo').includes('juan'));
});
test('la scelta vale solo dove i posti sono contati, e si salva; la squadra delle altre zone non si tocca', () => {
  const p = tutto(), grande = R.squadra(p), via = R.squadraGilda(p, 'pozzo')[0], dentro = GILDA.find(id => !R.squadraGilda(p, 'pozzo').includes(id));
  assert.ok(R.lasciaRecluta(p, 'chierica', 'pozzo')); assert.ok(R.postoLibero(p, 'pozzo')); assert.ok(!R.squadraPiena(p, 'pozzo'));
  assert.ok(R.scegliRecluta(p, 'assassino', true, 'pozzo')); assert.ok(R.scambiaGilda(p, via, dentro, 'pozzo'));
  const q = rilegge(p).progressi;
  for (const x of [p, q]) {
    assert.deepEqual(R.squadra(x), grande); for (const zona of LARGHE) assert.deepEqual(R.squadra(x, zona), grande, zona);
    for (const zona of STRETTE) assert.deepEqual(compagniDi(x, zona).sort(), ['assassino', 'pietra'], zona);
    assert.ok(R.squadraGilda(x, 'pozzo').includes(dentro) && !R.squadraGilda(x, 'pozzo').includes(via)); assert.equal(R.squadraGilda(x, 'giardino').length, 6);
    const s = R.iniziaRun(x, 5, false, 'pozzo'); assert.deepEqual([ids(s), ids(s.schiera.altra)], [R.squadra(x, 'pozzo'), R.squadraGilda(x, 'pozzo')]);
  }
  R.scegliRecluta(p, 'prefica'); assert.ok(!R.squadra(p, 'casa').includes('prefica'), 'cambiare quella grande non cambia questa');
});
test('nella storia uno per ruolo e mai più dei posti; nella gilda chi si vuole, sempre al completo', () => {
  const p = tutto();
  assert.ok(!R.scegliRecluta(p, 'fuochista', true, 'casa'), 'è piena');
  assert.ok(R.scegliRecluta(p, 'prefica', true, 'casa')); assert.deepEqual(compagniDi(p, 'casa'), ['prefica', 'pietra'], 'chi cura prende il posto di chi cura');
  assert.ok(!R.scegliRecluta(p, 'vera', true, 'casa'));
  const [a, b] = GILDA.filter(id => !R.squadraGilda(p, 'pozzo').includes(id)), [x, y] = R.squadraGilda(p, 'pozzo');
  assert.ok(!R.scambiaGilda(p, a, b, 'pozzo')); assert.ok(!R.scambiaGilda(p, x, y, 'pozzo')); assert.ok(!R.scambiaGilda(p, x, 'pietra', 'pozzo'));
  assert.ok(R.scambiaGilda(p, x, a, 'pozzo') && R.scambiaGilda(p, y, b, 'pozzo')); assert.equal(R.squadraGilda(p, 'pozzo').length, 4);
  p.gilda = p.gilda.filter(id => id !== a); assert.equal(R.squadraGilda(p, 'pozzo').length, 4, 'se uno non c\'è più il posto lo prende un altro');
});
test('per il Pozzo bastano quattro della gilda, per il Giardino ne servono sei', () => {
  const p = tutto();
  for (const [quanti, pozzo, giardino] of [[6, 0, 0], [5, 0, 1], [4, 0, 2], [3, 1, 3], [0, 4, 6]]) { p.gilda = GILDA.slice(0, quanti); assert.deepEqual([R.mancaGilda(p, 'pozzo'), R.mancaGilda(p, 'giardino'), R.mancaGilda(p, 'casa')], [pozzo, giardino, 0]); assert.equal(!!R.iniziaRun(p, 1, false, 'pozzo'), !pozzo); }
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
  assert.deepEqual(R.compagniRipartenza(p), ['pietra']);
  p.ripartenza.compagni = ['pietra', 'gladiatrice', 'fuochista']; assert.equal(R.compagniRipartenza(p).length, 1, 'erano in sei: il posto di chi manca resta suo'); assert.ok(!R.compagniRipartenza(p).map(ruolo).includes('healer'));
});
test('un salvataggio di prima passa alla versione nuova; chi era già dentro in sei finisce in sei', () => {
  const larga = zona => { const { posti } = D.regioni[zona]; delete D.regioni[zona].posti; try { const p = tutto(zona); return { p, s: R.iniziaRun(p, 6, false, zona) }; } finally { D.regioni[zona].posti = posti; } };
  for (const zona of STRETTE.filter(id => id !== 'mezzanino')) {   // lì non c'è mai entrato nessuno in sei
    const { p, s } = larga(zona), v = JSON.parse(R.scriviSalvataggio(p, {}, s)); delete v.progressi.scelte; primaDeiLivelli(DATI, v).versione = 52;
    const letto = R.leggiSalvataggio(JSON.stringify(v));
    assert.ok(letto.convertito); assert.deepEqual(letto.progressi.scelte, { storia: {}, gilda: {} });
    assert.equal(letto.run?.eroi.length, 6, zona); if (s.schiera) assert.equal(letto.run.schiera.altra.eroi.length, 6);
    assert.equal(rilegge(letto.progressi, letto.run).run.eroi.length, 6, 'e si rilegge ancora'); assert.equal(R.iniziaRun(letto.progressi, 6, false, zona).eroi.length, 4, 'la prossima è da quattro');
  }
  const sei = [['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], p = tutto(), s = R.iniziaStampede(p, 5, sei, 6);
  assert.equal(rilegge(p, s).run.stampede.altra.eroi.length, 6); assert.equal(R.iniziaStampede(p, 5, sei), null);
  assert.deepEqual(R.squadreProposte(p).map(l => l.length), [4, 4], 'le ultime da sei non si ripropongono');
});
test('una scelta rovinata si butta, e si torna alla proposta', () => {
  const p = tutto(), proposta = [R.squadra(p, 'casa'), R.squadraGilda(p, 'pozzo')];
  for (const rotta of [null, 3, { storia: 3, gilda: [] }, { storia: { 4: ['lui', 'pietra'] }, gilda: { 4: ['vera'] } }, { storia: { 4: ['chierica', 'prefica'] }, gilda: { 4: ['vera', 'vera', 'selva', 'juan'] } }, { storia: { 4: ['nessuno'] }, gilda: { 4: ['vera', 'selva', 'juan', 'pietra'] } }]) {
    const v = JSON.parse(R.scriviSalvataggio(p)); v.progressi.scelte = rotta;
    const q = R.leggiSalvataggio(JSON.stringify(v)).progressi; assert.deepEqual([R.squadra(q, 'casa'), R.squadraGilda(q, 'pozzo')], proposta, JSON.stringify(rotta));
  }
});
test('le squadre salvate: dove i posti sono pochi quelle grandi dicono perché non vanno, e quelle da quattro vanno ovunque', () => {
  const p = tutto(); R.salvaSquadra(p, 'storia'); R.salvaSquadra(p, 'storia', undefined, null, 'casa');
  const [grande, piccola] = p.salvate.storia, prima = R.squadra(p);
  assert.deepEqual(R.mancaSalvata(p, 'storia', grande, 'casa'), [{ tipo: 'posti', serve: 4, posti: 2 }]); assert.equal(R.richiamaSquadra(p, 'storia', 0, 'casa'), null);
  assert.deepEqual([grande, piccola].map(s => R.mancaSalvata(p, 'storia', s).length), [0, 0]); assert.equal(R.salvataInCampo(p, 'storia', undefined, 'casa'), 1); assert.equal(R.salvataInCampo(p, 'storia'), 0);
  R.scegliRecluta(p, 'prefica', true, 'casa'); assert.ok(R.richiamaSquadra(p, 'storia', 1, 'casa')); assert.deepEqual(R.squadra(p, 'casa'), piccola.gruppi[0]); assert.deepEqual(R.squadra(p), prima);
  p.salvate[R.STAMPEDE] = [{ numero: 1, nome: '', gruppi: [['lui', 'lei', 'chierica', 'marina', 'tullio', 'vera'], ['pietra', 'fuochista', 'gladiatrice', 'selva', 'nerina', 'juan']], ulti: p.ulti, proprie: {} }];
  const q = rilegge(p).progressi; assert.equal(q.salvate.stampede.length, 1, 'non si perde'); assert.deepEqual(R.mancaSalvata(q, R.STAMPEDE, q.salvate.stampede[0]), [{ tipo: 'postiSquadra', serve: 6, posti: 4 }]); assert.equal(R.richiamaSquadra(q, R.STAMPEDE, 0), null);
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
    for (const zona of STRETTE) for (const luogo of ['squadraTorre', 'torre']) { const S = pagina(luogo, zona, { lingua }), riga = luogo === 'torre' ? S.partita.t('grafica.zona.posti', { posti: 4 }) : S.sq('posti.' + zona, { posti: 4 }); assert.match(riga, /4/); assert.doesNotMatch(riga, /\{|posti\./); assert.ok(testi(S).includes(riga), `${lingua} ${zona} ${luogo}`); }
    const S = pagina('squadraStampede', null, { lingua }); assert.ok(testi(S).includes(S.sq('posti.stampede', { posti: 4 })));
    const G = pagina('squadraTorre', 'giardino', { lingua }); assert.equal(G.formata.posti, ''); assert.deepEqual(G.formata.gruppi.map(g => g.posti), [6, 6]);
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
    const S = pagina(luogo, zona, { lingua, formato, nomi }), dove = `${luogo} ${zona} ${lingua} ${formato.join('x')}`;
    for (const q of S.corpo.scritte) { assert.ok(q.x >= S.corpo.x && q.x + q.l <= S.corpo.x + S.corpo.largo, `${dove}: "${q.t}" esce`); const r = S.corpo.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); if (r) assert.ok(dentro(q, r), `${dove}: "${q.t}" esce dal suo riquadro`); }
    S.corpo.scritte.forEach((q, i) => { for (const k of S.corpo.scritte.slice(i + 1)) assert.ok(!copre(q, k), `${dove}: "${q.t}" e "${k.t}"`); });
    for (const q of [...S.corpo.scritte, ...S.cornice.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}/, dove);
  }
});
