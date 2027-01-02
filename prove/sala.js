// La sala d'armi: le ulti condivise da comprare, i loro nodi e i salvataggi di prima. node --test prove/sala.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), { tutteLeUlti, gildaCresciuta } = require('./carica');
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, B = D.bottega;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const copia = x => JSON.parse(JSON.stringify(x)), ZONE = Object.keys(DATI.regioni), SEI = Object.keys(DATI.gilda.personaggi), STORIA = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || DATI.personaggi[id].comprabile);
const COPPIA = R.ultiInVendita.filter(id => !D.ulti[id].con), INDUE = R.ultiInDue, NODI = Object.keys(D.nodi).filter(id => D.nodi[id].su), DEI_RAMI = Object.keys(D.nodi).filter(id => B.rami[D.nodi[id].ramo]);
const catena = id => (id ? [...catena(R.nodoPrecedente(id)), id] : []);
// Chi ha finito quelle zone, con tutti i compagni e, se si vuole, la gilda
function progressi(finite = ZONE, { gilda = finite === ZONE, oro = 1e6 } = {}) {
  const p = R.nuoviProgressi();
  for (const id of finite) p.completate[id] = 1;
  if (finite === ZONE) for (const id in p.vinti) p.vinti[id] = 1;
  Object.assign(p, { oro, essenza: 1e6, reclute: [...STORIA] });
  if (gilda) { p.quest = 3; require('./carica').sede(R, p); gildaCresciuta(R, p, SEI); p.oro = oro; }
  return p;
}
const testoDi = (lingua, gruppo, id) => TESTI[lingua][gruppo][id] || TESTI[lingua].gilda[gruppo][id];

// --- Sezioni e acquisto ---
test('la sala d\'armi non c\'è finché non si finisce una zona, e ogni sezione si apre con la sua', () => {
  const p = progressi([], { gilda: false });
  assert.ok(!R.bottegaAperta(p));
  assert.deepEqual(R.sezioniBottega(p), Object.entries(B.sezioni).map(([id, dopo]) => ({ id, dopo, aperta: false })));
  assert.deepEqual([R.ramiUlti(p), R.inBottega(p, 'lui')], [[], []]);
  for (const zona of ZONE) {
    p.completate[zona] = 1;
    for (const { id, dopo, aperta } of R.sezioniBottega(p)) { assert.equal(aperta, p.completate[dopo] > 0, `${zona} ${id}`); assert.equal(R.sezioneAperta(p, id), aperta); }
  }
  assert.ok(R.sezioniBottega(p).every(x => x.aperta) && R.bottegaAperta(p));
  for (const sezione of Object.values(B.sezioni)) assert.ok(ZONE.includes(sezione), sezione);
});
test('di base c\'è solo Fuoco incrociato, e si vendono tutte le altre condivise e nessuna di quelle di uno solo', () => {
  const p = R.nuoviProgressi();
  assert.deepEqual([p.ultiComprate, R.ultiAperte(p)], [[], ['fuocoIncrociato']]);
  const condivise = Object.keys(D.ulti).filter(id => (D.ulti[id].con || !D.ulti[id].di) && id !== 'fuocoIncrociato' && !Object.values(D.ulti).some(u => u.poi === id));
  assert.deepEqual([...R.ultiInVendita].sort(), condivise.sort());
  for (const id of R.ultiInVendita) assert.ok(!D.ulti[id].sola, id);
  for (const u of R.ultiInDue) assert.ok(!R.inDueAperta(progressi(), u), u);
});
test('ogni ulti ha il suo prezzo: quello scritto da lei, o quello della sua zona', () => {
  for (const id of R.ultiInVendita) {
    const { prezzo, dopo } = D.ulti[id], atteso = prezzo ?? B.prezzi[dopo ?? 'senza'];
    assert.ok(atteso > 0, `${id} non ha un prezzo`); assert.equal(R.prezzoUlti(id), atteso, id);
  }
  const giuste = COPPIA.filter(id => !D.ulti[id].prezzo).map(R.prezzoUlti);
  assert.deepEqual(giuste, [...giuste].sort((a, b) => a - b), 'più avanti si va, più costano');
});
test('si compra una volta, paga l\'oro giusto e non un altro', () => {
  const p = progressi();
  for (const id of R.ultiInVendita) {
    const prima = p.oro, altre = [...p.ultiComprate];
    assert.equal(R.bloccoAcquisto(p, id), null, id);
    assert.ok(R.compraUlti(p, id), id);
    assert.equal(prima - p.oro, R.prezzoUlti(id)); assert.deepEqual(p.ultiComprate, [...altre, id]);
    assert.equal(R.bloccoAcquisto(p, id), 'presa'); assert.equal(R.compraUlti(p, id), false); assert.equal(prima - p.oro, R.prezzoUlti(id));
  }
  for (const id of COPPIA) assert.ok(R.scegliUlti(p, id), id);
});
test('ogni motivo per cui non si compra', () => {
  const no = (p, id, motivo) => { const prima = copia(p); assert.equal(R.bloccoAcquisto(p, id), motivo, `${id}: ${motivo}`); assert.equal(R.compraUlti(p, id), false); assert.deepEqual(copia(p), prima); };
  for (const id of R.ultiInVendita) {
    no(progressi([]), id, 'chiusa');
    const { dopo, con, di } = D.ulti[id], prezzo = R.prezzoUlti(id);
    if (dopo && dopo !== B.sezioni.ulti) no(Object.assign(progressi(ZONE.filter(z => z !== dopo), { gilda: true })), id, 'zona');
    if (con) for (const x of [di, con]) { const p = progressi(); p.reclute = p.reclute.filter(y => y !== x); p.gilda = p.gilda.filter(y => y !== x); no(p, id, 'persone'); }
    no(progressi(ZONE, { oro: prezzo - 1 }), id, 'oro');
    assert.equal(R.bloccoAcquisto(progressi(ZONE, { oro: prezzo }), id), null, id);
  }
  for (const id of ['fuocoIncrociato', 'mantenuta', ...Object.keys(D.ulti).filter(id => D.ulti[id].di && !D.ulti[id].con)]) no(progressi(), id, 'chiusa');
});
test('il listino dice le stesse cose, e non nomina chi non è ancora arrivato', () => {
  const p = progressi();
  assert.deepEqual(R.listinoUlti(p).map(x => x.id), R.ultiInVendita);
  for (const x of R.listinoUlti(p)) {
    const { di, con, dopo } = D.ulti[x.id];
    assert.deepEqual(x, { id: x.id, gruppo: !con ? 'coppia' : SEI.includes(di) ? 'gilda' : 'storia', tra: con ? [di, con] : ['lui', 'lei'], prezzo: R.prezzoUlti(x.id), dopo: dopo ?? null, blocco: R.bloccoAcquisto(p, x.id) });
  }
  const senza = progressi(); senza.reclute = senza.reclute.filter(id => id !== 'prefica'); senza.gilda = ['vera']; senza.quest = 0;
  assert.ok(R.listinoUlti(senza).every(x => !x.tra.includes('prefica') && !x.tra.includes('juan')));
  assert.ok(R.listinoUlti(senza).some(x => x.gruppo === 'gilda')); senza.gilda = null; assert.ok(R.listinoUlti(senza).every(x => x.gruppo !== 'gilda'));
  const nuovo = progressi([], { gilda: false }); nuovo.completate.cripta = 1; nuovo.reclute = ['chierica'];
  assert.deepEqual(R.listinoUlti(nuovo).map(x => x.id).filter(id => D.ulti[id].dopo !== 'cripta'), COPPIA.filter(id => D.ulti[id].dopo === 'fucina'), 'solo quelle della zona che si può giocare');
});
test('le ulti in due non si lanciano finché non si comprano, e poi sì', () => {
  for (const id of INDUE) {
    const prova = compra => {
      const p = progressi(); if (compra) assert.ok(R.compraUlti(p, id));
      const s = R.runInDue(p, id);
      Object.assign(s, { fase: 'azione', attore: D.ulti[id].di });
      for (const e of s.eroi) e.energia = e.energiaMassima;
      return s;
    };
    const no = prova(false), si = prova(true);
    assert.equal(R.bloccoUlti(no, id), 'adesso', id); assert.equal(R.lanciaUlti(no, id, no.nemici[0].id), null); assert.ok(!R.ultiInsieme(no).includes(id));
    assert.ok(R.ultiInsieme(si).includes(id)); assert.equal(R.bloccoUlti(si, id), null, id); assert.ok(R.lanciaUlti(si, id, si.nemici[0].id));
  }
});
test('la run tiene le ulti che c\'erano alla partenza', () => {
  const p = progressi(), s = R.iniziaRun(p, 1, false, 'cripta');
  R.compraUlti(p, INDUE[0]); assert.deepEqual(s.ultiComprate, []);
});
test('lezioni e saggi non chiedono di comprare niente', () => {
  const p = progressi();
  for (const id of R.lezioni) { const s = R.iniziaLezione(p, id); assert.ok(s, id); const finite = D.scuola.lezioni[id].completate || []; assert.deepEqual(s.ultiComprate, INDUE.filter(u => !D.ulti[u].dopo || finite.includes(D.ulti[u].dopo)), id); }
  p.gilda = p.gilda.slice(0, 1);
  for (const id of SEI.slice(1)) { const s = R.iniziaSaggio(p, id, 1); if (s) assert.deepEqual(s.ultiComprate, INDUE, id); }
  assert.deepEqual(p.ultiComprate, []);
});

// --- Skill tree ---
test('i rami delle ulti stanno nella sala d\'armi e non nello skill tree di prima', () => {
  const p = tutteLeUlti(R, progressi());
  assert.deepEqual(R.ramiUlti(p), Object.keys(B.rami));
  assert.ok(R.rami(p).every(x => !B.rami[x]));
  for (const id of DEI_RAMI) assert.deepEqual([D.nodi[id].su ?? null], [D.nodi[id].ritocca?.mossa ?? null], id);
  for (const id of NODI) assert.ok(R.ultiInVendita.includes(D.nodi[id].su), `${id}: la ulti è in vendita`);
  const presto = tutteLeUlti(R, progressi(['cripta']));
  assert.deepEqual(R.ramiUlti(presto), []); for (const id of DEI_RAMI) assert.ok(!R.sblocca(presto, id), id);
  assert.deepEqual(R.ramiUlti(progressi(['cripta', 'fucina', 'arena'])), ['ultiCoppia', 'ultiStoria'], 'senza gilda quel ramo non c\'è');
});
test('un nodo di una ulti si sblocca solo dopo averla comprata, in ordine e con l\'essenza', () => {
  for (const id of NODI) {
    const p = progressi(), { su, costo } = D.nodi[id];
    p.nodi = catena(R.nodoPrecedente(id));
    assert.ok(R.nodiVisibili(p, D.nodi[id].ramo).includes(id), 'si vede anche prima');
    assert.ok(!R.sbloccabile(p, id) && !R.sblocca(p, id), id);
    R.compraUlti(p, su);
    const prima = p.essenza; p.essenza = costo - 1; assert.ok(!R.sblocca(p, id)); p.essenza = prima;
    if (R.nodoPrecedente(id)) { const salto = { ...p, nodi: [] }; assert.ok(!R.sblocca(salto, id), `${id} senza il precedente`); }
    assert.ok(R.sblocca(p, id), id); assert.equal(prima - p.essenza, costo);
  }
});
test('sblocca tutto prende solo i nodi delle ulti comprate, e il rimborso li ridà tutti ma non le ulti', () => {
  const p = progressi(), essenza = p.essenza;
  R.compraUlti(p, 'schiena'); R.compraUlti(p, INDUE[0]); const oro = p.oro;
  for (const ramo of R.ramiUlti(p)) R.sbloccaRamo(p, ramo);
  for (const id of DEI_RAMI) assert.equal(p.nodi.includes(id), !D.nodi[id].su || p.ultiComprate.includes(D.nodi[id].su), id);
  assert.equal(essenza - p.essenza, R.valoreNodi(p));
  assert.ok(R.scegliUlti(p, 'schiena'));
  R.rimborsa(p, 'ultiCoppia'); assert.ok(p.nodi.length && p.nodi.every(id => D.nodi[id].ramo !== 'ultiCoppia'));
  R.rimborsa(p);
  assert.deepEqual([p.essenza, p.nodi, p.oro, p.ultiComprate, p.ulti], [essenza, [], oro, ['schiena', INDUE[0]], 'schiena']);
});

// --- L'effetto di ogni nodo ---
// Lo stesso scontro senza e con il nodo: nemici fermi e forti, squadra a metà vita e uno a terra
function scena(id, nodi) {
  const { con, di } = D.ulti[id], p = Object.assign(tutteLeUlti(R, progressi()), { nodi });
  if (!con) assert.ok(R.scegliUlti(p, id));
  const s = con ? R.runInDue(p, id) : R.nuovaRun(1, p, false, 'cripta'), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: 3 }, (_, i) => ({ ...copia(modello), id: 'n' + i, tipo: 'scheletro', pv: 1e8, pvMax: 1e8, attacco: 10, mira: s.eroi[0].id, turni: 0, attesa: 300 }));
  for (const e of s.eroi) Object.assign(e, { critico: -5, attacco: 1000, energia: e.energiaMassima, pvMax: 1000, pv: 300, scudo: 0, attesa: 200 });
  Object.assign(s, { fase: 'azione', attore: di || 'lui', energia: 1000, punti: 2, intesa: 0 });
  return s;
}
const somma = (ev, tipo) => ev.filter(e => e.tipo === tipo).reduce((t, e) => t + e.valore, 0), arrotonda = x => Math.round(x * 100) / 100;
// campo: quanto si vede dopo il lancio, in proporzione al valore scritto nel nodo. Un nodo che cambia un campo nuovo va aggiunto qui
const PIENA = 1000, MISURE = {
  molt: { vede: (s, ev) => somma(ev, 'danno'), cresce: true },
  perPunto: { vede: (s, ev) => somma(ev, 'danno'), cresce: true },
  raccoglie: { prepara: s => { for (const n of s.nemici) n.spore = 3; }, vede: (s, ev) => somma(ev, 'danno'), cresce: true },
  mancante: { prepara: s => { for (const n of s.nemici) n.pv = n.pvMax / 2; }, vede: (s, ev) => somma(ev, 'danno'), cresce: true },
  colpi: { vede: (s, ev) => ev.filter(e => e.tipo === 'danno').length },
  marchia: { vede: s => s.nemici.every(n => n.marchiato > 0) },
  punti: { vede: (s, ev, prima) => s.punti - prima.punti },
  scudoParte: { vede: s => arrotonda(s.eroi[0].scudo / PIENA) },
  scuda: { vede: s => s.eroi[0].scudo, cresce: true },
  curaParte: { vede: s => arrotonda((s.eroi[0].pv - 300) / PIENA) },
  risana: { vede: s => arrotonda((s.eroi[0].pv - 300) / PIENA - (s.eroi.some(e => e.id === 'linda') ? D.passive.acquaCorrente.cura : 0)) },   // la passiva di Linda cura per conto suo
  rialza: { prepara: s => { s.eroi[0].pv = 0; }, vede: s => arrotonda(s.eroi[0].pv / PIENA) },
  accende: { vede: s => Math.max(...s.eroi.map(e => e.acceso)) },
  rigenera: { vede: s => Math.max(...s.eroi.map(e => e.germogli)) },
  impeto: { vede: s => Math.max(...s.eroi.map(e => e.impeto)) },
  stordisce: { vede: s => s.nemici[0].attesa - 300, cresce: true },
  attira: { vede: s => s.eroi.find(e => e.unione).attira },
  somma: { vede: s => s.eroi.find(e => e.unione).attacco, cresce: true },
  risposta: { vede: s => { for (const e of s.eroi) Object.assign(e, { attesa: 500, pv: PIENA }); s.nemici.forEach((n, i) => { n.attesa = i ? 400 : 1; }); s.fase = 'avanza'; s.attore = null; return somma(R.avanza(s).filter(e => e.id === 'n0'), 'danno'); }, cresce: true },
};
const sinistro = (id, nodi, m) => { const s = scena(id, nodi); m.prepara?.(s); const prima = { punti: s.punti }, ev = R.lanciaUlti(s, id, id === 'promessa' ? s.guida : s.nemici[0].id); assert.ok(ev, `${id}: ${R.bloccoUlti(s, id)}`); return m.vede(s, ev, prima); };
test('ogni nodo cambia davvero la sua ulti, quanto dice', () => {
  for (const id of NODI) {
    const { ritocca: { mossa, ...campi } } = D.nodi[id], prima = catena(R.nodoPrecedente(id));
    for (const [campo, valore] of Object.entries(campi)) {
      const m = MISURE[campo]; assert.ok(m, `${id}: manca la misura di ${campo}`);
      const [a, b] = [prima, [...prima, id]].map(nodi => sinistro(mossa, nodi, m));
      if (m.cresce) assert.ok(b > a, `${id} ${campo}: ${a} -> ${b}`); else assert.equal(b, valore, `${id} ${campo}: ${a} -> ${b}`);
      assert.notEqual(a, b, id);
    }
  }
});
test('molt e stordisce seguono la proporzione scritta', () => {
  for (const id of NODI) {
    const { ritocca: { mossa, molt, stordisce } } = D.nodi[id], prima = catena(R.nodoPrecedente(id)), campo = molt ? 'molt' : stordisce && 'stordisce';
    if (!campo || D.ulti[mossa].riaccende || D.ulti[mossa].perPunto) continue;   // lì al danno si somma altro
    const [a, b] = [prima, [...prima, id]].map(nodi => sinistro(mossa, nodi, MISURE[campo])), [x, y] = [prima, [...prima, id]].map(nodi => R.comeUlti(scena(mossa, nodi), mossa)[campo]);
    assert.ok(Math.abs(b / a - y / x) < 0.03, `${id}: ${b / a} contro ${y / x}`);
  }
});
test('un nodo non tocca le altre ulti, e nemmeno i dati', () => {
  const dati = JSON.stringify(D.ulti), base = scena('schiena', []);
  for (const id of NODI) { const s = scena('schiena', [id]); for (const u of R.ultiInVendita) if (u !== D.nodi[id].su) assert.deepEqual(R.comeUlti(s, u), R.comeUlti(base, u), `${id} ${u}`); }
  assert.equal(JSON.stringify(D.ulti), dati);
});
test('lo scudo di Schiena e di Ora o mai più: l\'anteprima dice quello vero, con e senza chi cura', () => {
  for (const [id, nodo] of [['schiena', 'spalleSalde'], ['adesso', 'scattoCoperto']]) for (const compagni of [[], ['chierica']]) {
    const p = tutteLeUlti(R, progressi()); p.nodi = catena(nodo); p.reclute = compagni; p.healer = compagni[0] ?? null; R.scegliUlti(p, id);
    const s = R.nuovaRun(1, p, false, 'cripta');
    assert.equal(s.eroi.length, 2 + compagni.length);
    Object.assign(s, { fase: 'azione', attore: 'lui', energia: 1000 }); for (const e of s.eroi) e.scudo = 0;
    const previsto = R.previstoAlleati(s, id), parte = D.nodi[nodo].ritocca.scudoParte;
    assert.ok(R.lanciaUlti(s, id)); assert.ok(previsto.length);
    for (const x of previsto) { const e = R.unita(s, x.id); assert.equal(e.scudo, x.scudo, `${id} ${x.id}`); assert.equal(e.scudo, Math.round(e.pvMax * parte)); }
  }
});
test('Auto lancia ogni ulti in vendita anche con tutti i nodi', () => {
  for (const id of R.ultiInVendita) { const s = scena(id, DEI_RAMI); assert.ok(R.lanciaUlti(s, id, id === 'promessa' ? s.guida : s.nemici[0].id), id); for (let i = 0; i < 30 && R.inCorso(s); i++) { if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const x = R.sceltaAutomatica(s); R.esegui(s, x.skill, x.bersaglio); } else break; } }
});
for (const lingua of Object.keys(TESTI)) test(`ogni nodo delle ulti ha nome e testo, con i numeri veri (${lingua})`, () => {
  for (const id of DEI_RAMI) {
    const T = testoDi(lingua, 'nodi', id); assert.ok(T?.nome && T.testo, id);
    const { ritocca } = D.nodi[id]; if (!ritocca) continue;
    const { mossa, ...campi } = ritocca, [[campo, valore]] = Object.entries(campi), { prima, dopo } = R.valoriNodo(id);
    assert.equal(Object.keys(campi).length, 1, `${id}: il testo parla di un numero solo`);
    if (typeof valore !== 'number') continue;
    assert.ok(T.testo.includes('{dopo}'), `${id}: dice quanto`);
    const intero = Number.isInteger(valore) && Number.isInteger(D.ulti[mossa][campo] ?? 0) && ['colpi', 'attira', 'punti', 'rigenera', 'impeto', 'accende'].includes(campo), scala = x => (intero ? x : Math.round((x ?? 0) * 100));
    assert.equal(dopo, scala(valore), id); if (T.testo.includes('{prima}')) assert.equal(prima, scala(D.ulti[mossa][campo]), id);
    assert.equal(T.testo.includes('{dopo}%'), !intero, `${id}: ${T.testo}`);
  }
  for (const k of ['bottega', 'bottegaTesto', 'ultiInsieme', 'dopoZona', 'ultiPrima']) assert.ok(TESTI[lingua].villaggio[k], k);
  for (const ramo of Object.keys(B.rami)) assert.ok(TESTI[lingua].rami[ramo], ramo);
});

// --- Quello che aggiungono gli altri ---
test('una ulti in due senza nodi e senza prezzo si compra e si usa lo stesso, una "sola" non si vende', () => {
  const dati = copia(DATI);
  dati.ulti.nuovaInDue = { di: 'gladiatrice', con: 'chierica', bersaglio: 'tutti', molt: 2 };
  dati.ulti.nuovaZona = { di: 'pietra', con: 'assassino', dopo: 'pozzo', bersaglio: 'tutti', molt: 2 }; delete dati.bottega.prezzi.pozzo;
  dati.ulti.soloLui = { di: 'lui', sola: true, energia: 90, bersaglio: 'nemico', molt: 3 };
  delete dati.bottega.prezzi.senza;
  const N = creaRegole(dati), p = tutteLeUlti(R, progressi()); p.ultiComprate = [];
  for (const id of ['nuovaInDue', 'nuovaZona']) {
    assert.ok(N.ultiInVendita.includes(id)); assert.ok(N.prezzoUlti(id) > 0, id);
    assert.ok(N.compraUlti(p, id)); assert.ok(N.listinoUlti(p).some(x => x.id === id));
    const s = N.runInDue(p, id); Object.assign(s, { fase: 'azione', attore: dati.ulti[id].di }); for (const e of s.eroi) e.energia = e.energiaMassima;
    assert.ok(N.lanciaUlti(s, id, s.nemici[0].id));
    assert.deepEqual(N.leggiSalvataggio(N.scriviSalvataggio(p, {}, null)).progressi.ultiComprate, p.ultiComprate);
  }
  assert.ok(!N.ultiInVendita.includes('soloLui')); assert.equal(N.bloccoAcquisto(p, 'soloLui'), 'chiusa'); assert.ok(!N.listinoUlti(p).some(x => x.id === 'soloLui')); assert.ok(!N.ultiAperte(p).includes('soloLui'));
});

// --- Salvataggi ---
const scrive = (p, run = null) => JSON.parse(R.scriviSalvataggio(p, {}, run)), legge = v => { const x = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(x, 'il salvataggio si legge'); return x; };
const PRIMA = { tempesta: 'apreTempesta', schiena: 'apreSchiena', adesso: 'apreAdesso', bottaERisposta: 'apreBotta', tuttoONiente: 'apreTutto', promessa: 'aprePromessa' };
// Com'era prima della sala d'armi: niente ultiComprate, e i nodi di allora
function vecchio(p, run, nodi, versione = 52, inRun = nodi) {
  const v = scrive(p, run), altre = v.run ? [v.run, v.run.schiera?.altra, v.run.stampede?.altra].filter(Boolean) : [];
  v.versione = versione; delete v.progressi.ultiComprate; v.progressi.nodi = [...nodi];
  for (const s of altre) { delete s.ultiComprate; s.nodi = [...inRun]; }
  return v;
}
// I quattro nodi spostati, e quello piccolo che adesso è al loro posto. allora: la strada fino a uno dei quattro com'era nell'albero di prima
const AL_POSTO = { ultiIntesa: 'coppia_0_1', ultiFuoco: 'coppia_3_1', ultiCritica: 'coppia_5_3', ultiForte: 'coppia_6_1' };
const allora = id => catena(AL_POSTO[id]).map(x => Object.keys(AL_POSTO).find(y => AL_POSTO[y] === x) ?? x);
test('versione nuova: le ulti comprate e i nodi restano uguali, anche nella run', () => {
  const p = tutteLeUlti(R, progressi()); for (const ramo of R.ramiUlti(p)) R.sbloccaRamo(p, ramo); R.scegliUlti(p, 'promessa');
  const s = R.iniziaRun(p, 3, false, 'cripta'), x = legge(scrive(p, s));
  for (const k of ['ultiComprate', 'nodi', 'ulti', 'essenza', 'oro']) assert.deepEqual(x.progressi[k], p[k], k);
  assert.deepEqual(x.run, copia(s));
  for (const guasta of [v => v.progressi.ultiComprate.push('alba'), v => v.progressi.ultiComprate.push('tempesta'), v => v.progressi.ultiComprate.push('nonEsiste'), v => { v.progressi.ultiComprate = 3; }]) { const v = scrive(p); guasta(v); assert.equal(R.leggiSalvataggio(JSON.stringify(v)), null); }
});
test('dalla 52: chi aveva sbloccato una ulti la tiene, e quelle in due delle zone finite pure', () => {
  const p = progressi(['cripta', 'fucina', 'arena', 'castello'], { gilda: false }), nodi = ['intesaEnergia', ...['tempesta', 'schiena', 'adesso'].map(id => PRIMA[id])];
  p.ulti = 'schiena';
  const { progressi: q, convertito } = legge(vecchio(p, null, nodi));
  assert.ok(convertito);
  assert.deepEqual(R.ultiAperte(q), ['fuocoIncrociato', 'tempesta', 'schiena', 'adesso']); assert.equal(q.ulti, 'schiena');
  assert.deepEqual(q.nodi, ['intesaEnergia']); assert.equal(q.oro, p.oro);
  for (const id of INDUE) assert.equal(R.inDueAperta(q, id), p.completate[D.ulti[id].dopo] > 0, id);
  const g = legge(vecchio(progressi(), null, [])).progressi; assert.deepEqual([...g.ultiComprate].sort(), INDUE.filter(id => !D.personaggi[D.ulti[id].di].dopo).sort(), 'con la gilda anche le sue, e non quelle di chi allora non si poteva comprare');
});
test('dalla 52: i quattro nodi passati nella sala d\'armi restano, con quello piccolo che ne ha preso il posto e quelli che ora vengono prima', () => {
  for (const [id, piccolo] of Object.entries(AL_POSTO)) {
    assert.ok(D.nodi[piccolo].piccolo && D.nodi[piccolo].ramo === 'coppia', piccolo);
    const prima = allora(id).slice(0, -1), dopo = Object.keys(D.nodi).filter(x => R.nodoPrecedente(x) === piccolo);
    const p = progressi(), { progressi: q } = legge(vecchio(p, null, [...prima, id, ...dopo]));
    for (const x of [...prima, id, piccolo, ...dopo, ...catena(id)]) assert.ok(q.nodi.includes(x), `${id}: manca ${x}`);
    assert.equal(new Set(q.nodi).size, q.nodi.length);
    for (const x of q.nodi) assert.ok(!R.nodoPrecedente(x) || q.nodi.includes(R.nodoPrecedente(x)), x);
    legge(scrive(q));
    const essenza = q.essenza, resa = R.valoreNodi(q); R.rimborsa(q); assert.equal(q.essenza, essenza + resa);
  }
});
test('dalla 52: le run in corso continuano, di ogni tipo, con gli stessi nodi e le stesse ulti', () => {
  const nodi = [...Object.values(PRIMA), ...allora('ultiCritica')], p = progressi(); p.ulti = 'promessa'; p.stampede.vinte = 1;
  const base = tutteLeUlti(R, progressi()); base.ulti = 'promessa'; base.stampede.vinte = 1;
  const run = { torre: R.iniziaRun(base, 3, false, 'cripta'), giardino: R.iniziaRun(base, 3, false, 'giardino'), pozzo: R.iniziaRun(base, 3, false, 'pozzo'), gilda: R.iniziaSeconda(base, 3, 'cripta'), ondate: R.iniziaOndate(base, 3), ombra: R.iniziaOmbra(base, 3, 're'), stampede: R.iniziaStampede(base, 3, R.squadreProposte(base)) };
  for (const [nome, s] of Object.entries(run)) {
    assert.ok(s, nome);
    const x = legge(vecchio(p, s, nodi, 52, nome === 'gilda' ? [] : nodi)); assert.ok(x.run, `${nome}: la run si riprende`);
    for (const parte of [x.run, x.run.schiera?.altra, x.run.stampede?.altra].filter(Boolean)) {
      assert.ok(parte.nodi.every(id => D.nodi[id]), nome);
      if (nome !== 'gilda') for (const id of [...catena('ultiCritica'), 'coppia_5_3']) assert.ok(parte.nodi.includes(id), `${nome}: ${id}`);
    }
    assert.deepEqual([...x.run.ultiComprate].sort(), [...x.progressi.ultiComprate].sort(), nome);
    assert.deepEqual(legge(scrive(x.progressi, x.run)).run, copia(x.run), `${nome}: e si salva di nuovo`);
  }
});
test('dalla 52: ripartenza e squadre salvate tengono la loro ulti', () => {
  const p = tutteLeUlti(R, progressi()); R.scegliUlti(p, 'schiena'); assert.ok(R.salvaSquadra(p, 'storia'));
  const s = R.iniziaRun(p, 3, false, 'cripta'); for (let i = 0; i < 400 && !p.ripartenza && R.inCorso(s); i++) {
    for (const n of s.nemici) n.pv = Math.min(n.pv, 1); for (const e of s.eroi) e.pv = e.pvMax;
    if (s.fase === 'avanza') R.avanza(s); else if (s.fase === 'azione') { const x = R.sceltaAutomatica(s); R.esegui(s, x.skill, x.bersaglio); } else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s)); else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]); else break;
    if (s.ripartenza) R.incassa(p, s);
  }
  assert.ok(p.ripartenza, 'si è arrivati oltre il guardiano');
  const v = vecchio(p, null, [PRIMA.schiena]), x = legge(v).progressi;
  assert.deepEqual(x.salvate, copia(p.salvate)); assert.deepEqual(x.ripartenza, copia(p.ripartenza));
});
test('da versioni molto più vecchie: dalla 23 lo skill tree si rimborsa, e una ulti da comprare torna in vendita', () => {
  const p = progressi(['cripta', 'fucina'], { gilda: false }), nodi = ['intesaEnergia', 'apreTempesta', 'ultiIntesa']; p.essenza = 5; p.ulti = 'tempesta'; p.reclute = ['chierica', 'pietra'];
  const v = vecchio(p, null, nodi, 23); delete v.progressi.rimborso;
  const { progressi: q } = legge(v), spesa = D.nodi.intesaEnergia.costo + D.nodi.ultiIntesa.costo + 24;
  assert.deepEqual([q.nodi, q.rimborso, q.essenza, q.ulti, q.ultiComprate.filter(id => COPPIA.includes(id))], [[], spesa, 5 + spesa, 'fuocoIncrociato', []]);
  assert.equal(R.bloccoAcquisto(q, 'tempesta'), null);
});
test('dalla 40, dalla 43 e dalla 48: anche una run con i nodi di allora si riprende', () => {
  const nodi = [...Object.values(PRIMA), ...allora('ultiForte')];
  for (const versione of [40, 43, 48]) {
    const p = Object.assign(progressi(ZONE, { gilda: versione === 48 }), { assassino: 'assassino', parata: 'assassino' }), s = R.iniziaRun(p, 3, false, versione === 48 ? 'giardino' : 'tribunale');
    const v = vecchio(p, s, nodi, versione); if (versione === 40) v.run.energia = 40;
    const x = legge(v); assert.ok(x.run, `dalla ${versione} la run si riprende`);
    assert.ok(x.run.nodi.includes('ultiForte') && x.run.nodi.every(id => D.nodi[id])); assert.deepEqual(COPPIA.filter(id => !x.progressi.ultiComprate.includes(id)), []);
  }
});
