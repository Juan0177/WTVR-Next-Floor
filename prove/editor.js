// L'editor dei salvataggi: riportare qualcuno a prima di una zona, cambiare a mano, dire che cosa cambia. node --test prove/editor.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, creaRegole } = require('./carica')(), R = creaRegole(DATI), D = R.dati, A = require('../grafica/aspetto.js');
const E = require('../editor/logica.js')({ DATI, R }), ZONE = E.zone, DOVE = [...ZONE, null], VALUTE = ['oro', 'essenza', 'rune', 'materiali', 'lacrime'];
const ALTO = 2, EXTRA = D.substat.gradi.length - 1;   // il valore da cui parte una substat nuova, e il più alto
const copia = x => JSON.parse(JSON.stringify(x)), testo = x => JSON.stringify(x), posto = zona => (zona === null ? ZONE.length : ZONE.indexOf(zona)), SCENE = [...Object.keys(A.borgo.scene), ...Object.keys(A.introduzioni), ...A.borgo.segnate, ...Object.keys(A.ingressi).map(id => 'ingresso:' + id)];
const senza = (p, chiavi) => Object.fromEntries(Object.entries(p).filter(([k]) => !chiavi.includes(k)));
const ricco = p => Object.assign(p, { oro: 1e12, essenza: 1e12, rune: 1e6, materiali: { medaglie: 1e12, pergamene: 1e12 }, lacrime: Object.fromEntries(Object.keys(p.lacrime).map(id => [id, 1e9])) });
const daVendere = (p, id) => [...R.inNegozio(p, id), ...R.inBottega(p, id)];

// Chi ha giocato le prime n zone, comprando a ogni zona con le regole. quanto: che parte prende di quello che potrebbe
let semeSubstat = 0;   // ognuna esce con un valore suo, e ogni volta gli stessi
function gioca(n, { quanto = 1, volte = 1, guida = 'lui' } = {}) {
  const p = Object.assign(R.nuoviProgressi(), { guida }), parte = x => Math.floor(x * quanto), tutto = quanto === 1;
  for (const id of ZONE.slice(0, n)) {
    if (id === D.stampede.chiude) p.stampede.vinte = 1;
    if (id === D.stampede.chiude) p.ingaggi = [...R.capitoli];
    if (id === D.rapimento.zona) assert.ok(R.rapisci(p));
    assert.ok(R.regioneAperta(p, id) && (!tutto || !R.mancaGilda(p, id)), id);
    p.completate[id] = volte;
    p.scalati[id] = R.pianiDi(id).length;
    for (const tipo of Object.keys(p.vinti)) if (R.postoCapo(tipo).regione === id) p.vinti[tipo] = volte;
    for (const tipo of R.nemiciDi(id)) p.bestiario.volte[tipo] = volte;
    for (const tipo of Object.keys(p.ombre)) if (R.tombaAperta(p, tipo)) p.ombre[tipo] = volte;
    for (const g of R.uniciDi(id)) p.gear[g] = 1;
    if (p.rapito) Object.assign(p, { liberato: p.rapito, rapito: null });
    if (D.regioni[id].riportabili) p.tornati = D.regioni[id].riportabili.slice(0, volte);
    if (D.regioni[id].finale) Object.assign(p, { finali: [D.finali[0]], finale: D.finali[0] });
    for (let chi; (chi = R.reclutaInArrivo(p));) R.accogli(p, chi);
    R.arrivaARibalta(p);                      // finito il Tribunale si parte, e dopo ogni area arriva qualcuno
    R.raggiungono(p);
    ricco(p);
    if (R.costruisciGilda(p)) p.quest = 3;
    for (const chi of E.eroi) R.arruola(p, chi);
    for (const chi of E.eroi.filter(x => R.disponibile(p, x))) {
      while (p.livelli[chi] < parte(R.massimoEroi(p, chi)) && R.alzaEroe(p, chi));
      for (const k of D.personaggi[chi].skill) while (R.livelloSkill(p, chi, k) < parte(R.massimoSkill(p.livelli[chi])) && R.alzaSkill(p, chi, k));
      while (p.tempra[chi] < parte(D.forgia.livelli.length) && R.tempra(p, chi));
      for (const g of daVendere(p, chi)) {
        while (p.gear[g] < parte(R.livelloMassimo(p, g)) && R.compra(p, g));
        if (tutto) for (const stat of E.sensate(g)) R.mettiSubstat(p, g, stat, undefined, ++semeSubstat);
        if (tutto) R.equipaggia(p, g);
      }
      if (tutto) R.sovratempra(p, chi);
    }
    if (!tutto) continue;
    R.votiva(p);
    R.inRosso(p);
    while (R.provaAperta(p)) p.prove++;
    for (const u of R.ultiInVendita) R.compraUlti(p, u);
    for (let c = -1; c !== p.nodi.length;) { c = p.nodi.length; for (const x of Object.keys(D.nodi)) R.sblocca(p, x); }
    for (const x of Object.keys(D.tratti)) R.svegliaTratto(p, x);
    for (const chi of E.eroi) if (R.disponibile(p, chi) && R.ultiAperteDi(p, chi).length) R.scegliPropria(p, chi, R.ultiAperteDi(p, chi).at(-1));
    R.scegliUlti(p, R.ultiAperte(p).at(-1));
  }
  if (tutto && R.substatAperte(p)) assert.deepEqual([...new Set(Object.values(p.substat).flat().map(([, grado]) => grado))].sort(), [0, 1, 2, 3]);
  Object.assign(p, { oro: 123456, essenza: 23456, rune: 55, materiali: { medaglie: 7777, pergamene: 8888 }, dono: R.stregaAperta(p) });
  for (const id of Object.keys(p.lacrime)) p.lacrime[id] = 9;
  R.salvaSquadra(p, 'storia');
  if (R.stampedeAperta(p)) R.salvaSquadra(p, R.STAMPEDE);
  return letto(p, { lingua: 'it', scene: n ? SCENE : [], scoperte: ZONE.slice(0, n + 1), lezioni: R.lezioni.filter(id => R.lezioneAperta(p, id)), riserve: p.gilda?.slice(0, 1) || [] });
}
function letto(progressi, altro = {}, run = null) {
  const stato = E.apri(E.scrivi({ progressi, altro, run }));
  assert.ok(stato, 'il gioco non lo legge');
  return stato;
}
const FINITO = gioca(ZONE.length, { volte: 3 }), OTTO = gioca(posto('pozzo')), NOVE = gioca(posto('mezzanino'), { guida: 'lei' });
// Fermo a metà del Teatro: guardiano battuto, run in corso
const META = (() => {
  const { progressi: p, altro } = gioca(5), run = R.iniziaRun(p, 5, false, 'teatro'), guardiano = R.nemiciDi('teatro').find(t => R.rango(t) === 'guardiano');
  for (const x of [p, run]) Object.assign(x, { vinti: { ...x.vinti, [guardiano]: 1 }, scalati: { ...x.scalati, teatro: 5 } });
  p.bestiario.volte[guardiano] = run.bestiario.volte[guardiano] = 1;
  const stato = letto(p, altro, run);
  assert.ok(stato.run);
  return stato;
})();
const STATI = { nuovo: E.partenza(), finito: FINITO, 'a metà del Teatro': META, 'poco gear': gioca(posto('pozzo'), { quanto: 0.5 }), 'prima della gilda': gioca(posto('tribunale'), { quanto: 0.2 }), 'in trasferta': gioca(posto('fondamenta'), { quanto: 0.7 }), rapito: letto({ ...copia(NOVE.progressi), rapito: 'lui' }, NOVE.altro) };
const ogni = fai => { for (const [nome, stato] of Object.entries(STATI)) for (const zona of DOVE) for (const massimo of [false, true]) fai(stato, zona, massimo, `${nome}, ${zona}${massimo ? ', massimo' : ''}`); };
const indietro = (stato, zona) => posto(zona) <= posto(E.puntoDi(stato));

test('riporta: si rilegge uguale, rifarlo non cambia niente, chi lo chiama ritrova il suo, e si sta per entrare in quella zona', () => {
  ogni((stato, zona, massimo, dove) => {
    const prima = testo(stato), nuovo = E.riporta(stato, zona, { massimo }), p = nuovo.progressi;
    assert.equal(testo(stato), prima, dove);
    assert.equal(testo(E.apri(E.scrivi(nuovo))), testo(nuovo), dove);
    assert.equal(testo(E.riporta(nuovo, zona, { massimo })), testo(nuovo), dove);
    assert.equal(E.puntoDi(nuovo), zona, dove);
    assert.ok(!nuovo.run && !p.ripartenza && !['refine', 'tiro', 'spesa'].some(k => k in p), dove);
    if (zona === null) return;
    assert.ok(R.regioneAperta(p, zona), dove);
    if (massimo || !R.mancaGilda(p, zona)) assert.ok(R.iniziaRun(copia(p), 3, false, zona), dove);
    // Il Giardino si vede già finito il Tribunale, ma senza la sede butta fuori
    for (const dopo of ZONE.slice(posto(zona) + 1)) assert.ok(!(dopo === 'giardino' ? R.conSede(p) && R.regioneAperta(p, dopo) : R.regioneAperta(p, dopo)) && !R.iniziaRun(copia(p), 3, false, dopo) && !p.completate[dopo] && !p.scalati[dopo], `${dove}: ${dopo}`);
  });
  assert.equal(E.riporta(FINITO, 'boh'), null);
});

test('riporta: niente di più di quello che lì si può avere', () => {
  ogni((stato, zona, massimo, dove) => {
    const { progressi: p, altro } = E.riporta(stato, zona, { massimo }), fatta = id => !id || p.completate[id] > 0, sua = id => fatta(R.postoCapo(id).regione), ce = id => R.disponibile(p, id) || p.rapito === id;
    for (const id of E.eroi) {
      assert.ok((p.livelli[id] ?? 1) <= (ce(id) ? R.massimoEroi(p, id) : 1), `${dove}: ${id}`);
      for (const k of D.personaggi[id].skill) assert.ok((p.livelliSkill[k] ?? 1) <= R.massimoSkill(p.livelli[id] ?? 1), `${dove}: ${k}`);
      if (p.tempra[id]) assert.ok(ce(id) && R.forgiaAperta(p) && R.entroGrado(p, id, D.forgia.dopo), `${dove}: tempra di ${id}`);
    }
    for (const g of Object.keys(p.gear).filter(x => p.gear[x])) {
      assert.ok(ce(D.gear[g].per) && p.gear[g] <= R.livelloMassimo({ ...p, gear: { ...p.gear, [g]: 0 } }, g) && fatta(D.gear[g].unico), `${dove}: ${g}`);
    }
    for (const [g, sue] of Object.entries(p.substat)) assert.ok(R.substatAperte(p) && p.gear[g] > 0 && sue.length > 0 && sue.length <= D.substat.posti && new Set(sue.map(([stat]) => stat)).size === sue.length && (!massimo || sue.every(([, grado]) => grado === EXTRA)), `${dove}: substat di ${g}`);
    assert.ok(R.substatAperte(p) || !p.runeUsate && !p.rune, `${dove}: rune`);
    for (const id of p.nodi) assert.ok(R.nodoAperto(p, id) && (!D.nodi[id].su || p.ultiComprate.includes(D.nodi[id].su)), `${dove}: ${id}`);
    for (const id of p.ultiComprate) assert.ok(fatta(D.ulti[id].dopo) && R.sezioneAperta(p, 'ulti'), `${dove}: ${id}`);
    for (const id of p.tratti) assert.ok(R.trattiDi(D.tratti[id].per).indexOf(id) < p.prove, `${dove}: ${id}`);
    for (const id of p.reclute) assert.ok(R.comprabile(id) ? fatta(D.personaggi[id].dopo) && R.conSede(p) : sua(D.personaggi[id].arrivo), `${dove}: ${id}`);
    for (const id of p.gilda || []) assert.ok((R.conSede(p) ? R.gildaAperta(p) : E.giaGiu(p).includes(id)) && R.nellaGilda(p, id), `${dove}: ${id}`);
    for (const id of Object.keys(p.vinti)) if (!sua(id)) assert.ok(!p.vinti[id] && !p.ombre[id] && !(id in p.bestiario.volte), `${dove}: ${id}`);
    assert.ok(!p.prove || R.provaAperta(p, p.prove - 1), dove);
    if (!fatta(D.stampede.dopo)) assert.deepEqual(p.stampede, R.nuoviProgressi().stampede, dove);
    if (!fatta('mezzanino')) assert.equal(p.liberato, null, dove);
    if (zona !== null) assert.ok(!p.finali.length && !p.finale && !p.finaleAperto, dove);
    if (!fatta('casa')) assert.deepEqual([p.tornati, p.corredo], [[], {}], dove);
    if (stato.altro.scoperte) assert.deepEqual(altro.scoperte, ZONE.slice(0, posto(zona)), dove);
  });
});

test('riporta: tornando indietro niente cresce, e le valute sono al massimo quelle di prima', () => {
  ogni((stato, zona, massimo, dove) => {
    if (massimo || !indietro(stato, zona)) return;
    const nuovo = E.riporta(stato, zona), { progressi: v } = stato, { progressi: p } = nuovo;
    for (const { gruppo, id, prima, dopo } of E.differenze(stato, nuovo)) if (gruppo === 'personaggi') assert.ok(prima && (!dopo || Object.keys(dopo).every(k => dopo[k] <= prima[k])), `${dove}: ${id}`); else assert.ok(dopo <= prima, `${dove}: ${id}`);
    for (const k of ['gear', 'livelliSkill', 'lacrime', 'vinti', 'completate', 'ombre']) for (const [id, n] of Object.entries(p[k])) assert.ok(n <= (v[k][id] ?? (k === 'livelliSkill' ? 1 : 0)), `${dove}: ${k} ${id}`);
    for (const [id, sue] of Object.entries(p.substat)) assert.deepEqual(sue, v.substat[id], `${dove}: substat di ${id}`);
    for (const k of ['nodi', 'tratti', 'ultiComprate', 'sovratempra', 'reclute', 'clausole']) assert.ok(p[k].every(id => v[k].includes(id)), `${dove}: ${k}`);
    for (const k of ['scene', 'lezioni', 'riserve']) assert.ok((nuovo.altro[k] || []).every(id => stato.altro[k].includes(id)), `${dove}: ${k}`);
  });
});

test('riporta: passare da una zona in mezzo è come andarci subito', () => {
  const uguale = ({ progressi, altro }) => ({ ...senza(progressi, E.ruoli), altro });   // chi resta fuori quando i posti calano lo si può scegliere in più modi
  for (const [stato, zona, via] of [[FINITO, 'osservatorio', 'tribunale'], [FINITO, 'teatro', 'giardino'], [FINITO, 'fucina', 'cima'], [OTTO, 'arena', 'teatro'], [META, 'cripta', 'castello']])
    assert.deepEqual(uguale(E.riporta(E.riporta(stato, via), zona)), uguale(E.riporta(stato, zona)), `${zona} passando da ${via}`);
});

test('riporta: dove si è già, se la zona non è cominciata resta tutto, anche i soldi', () => {
  for (const [nome, stato] of Object.entries({ finito: FINITO, teatro: gioca(5), stazione: gioca(posto('stazione')), fondamenta: gioca(posto('fondamenta')), giardino: gioca(posto('giardino')), casa: gioca(posto('casa')) })) {
    const ordina = x => (Array.isArray(x) ? [...x].sort() : x), solo = p => Object.fromEntries(Object.entries(senza(p, ['ripartenza', 'lacrime'])).map(([k, x]) => [k, ordina(x)])), { progressi: p } = E.riporta(stato, E.puntoDi(stato));
    assert.deepEqual(solo(p), solo(stato.progressi), nome);
  }
  assert.deepEqual(E.riporta(FINITO, null).altro.scene, SCENE, 'ogni scena ha il suo momento');
});

test('riporta: chi è a metà del Teatro torna a prima di entrarci', () => {
  const { progressi: p, run, altro } = E.riporta(META, 'teatro');
  assert.equal(run, null);
  assert.equal(p.scalati.teatro, 0);
  for (const tipo of R.nemiciDi('teatro')) assert.ok(!p.vinti[tipo] && !(tipo in p.bestiario.volte), tipo);
  assert.ok(!altro.scene.includes('teatro') && !altro.scene.includes('impresario') && altro.scene.includes('astronoma'));
  assert.deepEqual(p.gear, META.progressi.gear);
  assert.equal(p.livelli.lui, META.progressi.livelli.lui);
});

test('riporta: le substat restano dove i nani sono aperti, sui pezzi che si hanno ancora; prima se ne vanno, con le rune usate', () => {
  const { progressi: v, altro } = copia(FINITO), sue = [['cure', 0], ['rottura', EXTRA], ['vita', 1]]; v.substat.spada = sue; v.runeUsate = 100;
  const stato = letto(v, altro);
  for (const zona of DOVE) {
    const p = E.riporta(stato, zona).progressi, aperti = posto(zona) > ZONE.indexOf(D.substat.dopo), dove = String(zona);
    assert.equal(R.substatAperte(p), aperti, dove); assert.equal(p.runeUsate, aperti ? 100 : 0, dove);
    if (aperti) assert.deepEqual(p.substat.spada, sue, dove);
    assert.deepEqual(Object.keys(p.substat).sort(), aperti ? Object.keys(v.substat).filter(g => p.gear[g] > 0).sort() : [], dove);
  }
  const { progressi: p } = E.riporta(E.cambia(stato, q => { q.gear.spada = 1; }).stato, 'teatro'); assert.deepEqual([p.gear.spada, p.substat.spada], [1, sue], 'un pezzo basso le tiene');
});

test('riporta: il gear scende al livello più alto che il gioco permette in quel momento', () => {
  for (const zona of DOVE) { const { progressi: p } = E.riporta(FINITO, zona); for (const g of ['spada', 'corazza', 'arco', 'bastone']) if (p.gear[g]) assert.equal(p.gear[g], R.livelloMassimo({ ...p, gear: { ...p.gear, [g]: 1 } }, g), `${zona} ${g}`); }
  assert.equal(E.riporta(FINITO, null).progressi.gear.spada, D.gear.spada.livelli.length); assert.equal(E.riporta(FINITO, ZONE[0]).progressi.gear.spada, 2, 'prima della Cripta');
});

test('riporta: al livello massimo non resta esperienza', () => {
  const { progressi: p, altro } = copia(OTTO);
  for (const id of Object.keys(p.livelli)) Object.assign(p, { livelli: { ...p.livelli, [id]: 30 }, esperienza: { ...p.esperienza, [id]: 50 } });
  p.livelliSkill = {};
  const { progressi: q } = E.riporta(letto(p, altro), 'giardino');
  assert.equal(R.versoLivello(q, 'lui'), null);
  assert.deepEqual([q.livelli.lui, q.esperienza.lui], [30, 0]);
});

test('riporta: chi sta per unirsi arriva al livello che gli darebbe il gioco', () => {
  const { progressi: p, altro } = copia(gioca(4)), chi = 'assassino', capo = D.personaggi[chi].arrivo, { regione } = R.postoCapo(capo);
  Object.assign(p.completate, { [regione]: 1 });
  p.vinti[capo] = p.scalati[regione] = 1;
  p.gear[R.uniciDi(regione)[0]] = 1;          // il boss è battuto, al villaggio non si è ancora tornati
  const stato = letto(p, altro), dopo = E.puntoDi(stato);
  assert.equal(R.reclutaInArrivo(stato.progressi), chi);
  const gioco = copia(stato.progressi);
  R.accogli(gioco, chi);
  assert.equal(E.riporta(stato, dopo).progressi.livelli[chi], gioco.livelli[chi]);
});

test('riporta: chi è rapito tiene la sua ulti, e le squadre salvate con lui restano', () => {
  const { progressi: v } = STATI.rapito, { progressi: p } = E.riporta(STATI.rapito, 'mezzanino');
  assert.equal(p.rapito, 'lui');
  assert.ok(v.salvate.storia.length && v.proprie.lui);
  assert.equal(p.proprie.lui, v.proprie.lui);
  assert.deepEqual(p.salvate, v.salvate);
});

test('riporta: la storia del becchino comincia quando si torna in due', () => {
  const SUE = ['pista', ...Object.keys(A.borgo.indizi), 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra'];
  for (const zona of DOVE) {
    const { progressi: p, altro } = E.riporta(FINITO, zona), possibile = R.sfidabile(p, R.BECCHINO) && !R.daRapire(p);
    assert.deepEqual(SUE.filter(id => altro.scene.includes(id)), possibile ? SUE : [], `${zona}`);
  }
});

test('massimo: non resta niente da comprare, e non si ha mai meno che senza', () => {
  for (const [nome, stato] of Object.entries({ nuovo: STATI.nuovo, 'poco gear': STATI['poco gear'] })) for (const zona of ['fucina', 'teatro', 'pozzo', null]) {
    const { progressi } = E.riporta(stato, zona, { massimo: true }), dove = `${nome}, ${zona}`, no = (cosa, fai) => assert.ok(!fai(ricco(copia(progressi))), `${dove}: ${cosa}`);
    for (const id of E.eroi.filter(x => R.disponibile(progressi, x))) {
      no(id, p => R.alzaEroe(p, id) || D.personaggi[id].skill.some(k => R.alzaSkill(p, id, k)) || R.tempra(p, id) || R.sovratempra(p, id));
      for (const g of daVendere(progressi, id)) no(g, p => R.compra(p, g) || R.vociSubstat().some(stat => R.mettiSubstat(p, g, stat)) || R.substatDi(p, g).some((_, i) => R.ritiraSubstat(p, g, i)));
    }
    no('nodi', p => Object.keys(D.nodi).some(id => R.sblocca(p, id)));
    no('tratti', p => Object.keys(D.tratti).some(id => R.svegliaTratto(p, id)));
    no('ulti', p => R.ultiInVendita.some(id => R.compraUlti(p, id)));
    no('persone', p => R.reclutaInArrivo(p) || R.costruisciGilda(p) || E.eroi.some(id => R.arruola(p, id)));
  }
  for (const zona of ['teatro', null]) for (const { gruppo, id, prima, dopo } of E.differenze(E.riporta(FINITO, zona), E.riporta(FINITO, zona, { massimo: true })))
    assert.ok(typeof prima !== 'number' || dopo >= prima, `${zona}: ${gruppo} ${id} da ${prima} a ${dopo}`);
});

test('cambia: ciò che il gioco non leggerebbe è null, e chi lo chiama ritrova il suo', () => {
  const prima = testo(FINITO);
  for (const fai of [() => false, p => { p.oro = -1; }, p => { p.oro = 1.5; }, p => { p.essenza = NaN; }, p => { p.livelli.lui = 99; }, p => { p.gear.spada = 99; }, p => { p.nodi.push('boh'); }, p => { p.reclute.push('boh'); }, p => { p.guida = 'boh'; }]) assert.equal(E.cambia(FINITO, fai), null, String(fai));
  assert.equal(testo(FINITO), prima);
  const { stato, runChiusa, ripartenzaPersa } = E.cambia(FINITO, (p, altro) => { p.oro = 7; altro.lingua = 'en'; });
  assert.deepEqual([stato.progressi.oro, stato.altro.lingua, runChiusa, ripartenzaPersa], [7, 'en', false, false]);
  assert.equal(testo(FINITO), prima);
});

test('cambia: ciò che dipende da quello che non c\'è più se ne va', () => {
  const dopo = fai => { const x = E.cambia(FINITO, fai); assert.ok(x, 'rifiutato'); return x.stato.progressi; };
  const nodo = FINITO.progressi.nodi.find(id => FINITO.progressi.nodi.some(x => R.nodoPrecedente(x) === id)), { nodi } = dopo(p => { p.nodi = p.nodi.filter(id => id !== nodo); });
  assert.ok(nodi.length < FINITO.progressi.nodi.length - 1 && nodi.every(id => !R.nodoPrecedente(id) || nodi.includes(R.nodoPrecedente(id))));
  const [primo, ...altri] = R.trattiDi('lui');
  assert.ok(altri.every(id => !dopo(p => { p.tratti = p.tratti.filter(x => x !== primo); }).tratti.includes(id)));
  assert.equal(dopo(p => { p.livelli.lui = 1; }).livelliSkill.affondo, 1);
  assert.equal(dopo(p => { p.reclute = p.reclute.filter(id => id !== FINITO.progressi.healer); }).healer, null);
  assert.equal(dopo(p => { p.ultiComprate = []; }).ulti, R.ultiAperte(R.nuoviProgressi())[0]);
  assert.equal(dopo(p => { p.finali = []; }).finale, null);
  assert.deepEqual(dopo(p => { p.completate.casa = 1; }).tornati.length, 1);
});

test('cambia: si toglie qualcuno dalla gilda anche se ha la Sovratempra', () => {
  assert.ok(FINITO.progressi.sovratempra.includes('vera'));
  for (const fai of [p => { p.gilda = p.gilda.filter(id => id !== 'vera'); }, p => { p.gilda = null; }, p => { p.completate.giardino = 0; }]) assert.ok(E.cambia(FINITO, fai), String(fai));
});

test('cambia: il livello di un pezzo non tocca le sue substat, ma a 0 se ne vanno', () => {
  const sue = FINITO.progressi.substat.spada, dopo = n => E.cambia(FINITO, p => E.pezzo(p, 'spada', n)).stato.progressi;
  assert.equal(sue.length, 5); assert.equal(E.limiti.gear('spada'), D.gear.spada.livelli.length);
  for (let n = 1; n <= E.limiti.gear('spada'); n++) assert.deepEqual([dopo(n).gear.spada, dopo(n).substat.spada], [n, sue]);
  assert.deepEqual([dopo(0).gear.spada, 'spada' in dopo(0).substat], [0, false]); assert.deepEqual(dopo(0).substat.arco, FINITO.progressi.substat.arco);
  assert.equal(E.cambia(FINITO, p => E.pezzo(p, 'spada', E.limiti.gear('spada') + 1)), null);
});
test('cambia: le substat si mettono, si cambiano e si tolgono, e non sono mai doppie', () => {
  let stato = E.cambia(E.partenza(), p => E.pezzo(p, 'spada', 1)).stato; const nudo = stato.progressi, fai = (i, stat, grado) => { stato = E.cambia(stato, p => E.substat(p, 'spada', i, stat, grado)).stato; return stato.progressi.substat.spada; };
  assert.deepEqual(fai(0, 'vita'), [['vita', ALTO]], 'una nuova parte da alto'); assert.deepEqual(fai(4, 'critico', 0), [['vita', ALTO], ['critico', 0]], 'si aggiunge in fondo, senza buchi'); assert.deepEqual(fai(2, 'cure'), [['vita', ALTO], ['critico', 0], ['cure', ALTO]]);
  assert.deepEqual(fai(1, 'difesa'), [['vita', ALTO], ['difesa', 0], ['cure', ALTO]], 'cambiando la stat il valore di quel posto resta'); assert.deepEqual(fai(0, null), [['difesa', 0], ['cure', ALTO]]); assert.deepEqual(fai(1, null), [['difesa', 0]]); assert.equal(fai(0, null), undefined); assert.equal(fai(0, null), undefined);
  for (const grado of [0, 1, 2, EXTRA]) assert.deepEqual(fai(0, 'vita', grado), [['vita', grado]]); for (const grado of [-1, EXTRA + 1, 0.5]) { const q = E.cambia(stato, p => E.substat(p, 'spada', 0, 'vita', grado)).stato; assert.deepEqual(q.progressi.substat, {}, 'un valore che non esiste il gioco non lo legge'); }
  for (const [i, stat] of ['vita', 'critico', 'cure', 'difesa', 'velocita'].entries()) fai(i, stat);
  assert.equal(stato.progressi.substat.spada.length, E.limiti.substat); assert.equal(R.statistiche(stato.progressi, 'lui').vita > R.statistiche(nudo, 'lui').vita, true);
  const prima = testo(FINITO); E.cambia(FINITO, p => E.substat(p, 'spada', 0, 'cure', 0)); assert.equal(testo(FINITO), prima, 'chi lo chiama ritrova il suo');
});
test('massimo: un pezzo va al livello più alto e, se i nani sono aperti, ha cinque substat che servono a chi lo porta, tutte al valore più alto', () => {
  for (const g of Object.keys(D.gear)) {
    const { scala } = D.personaggi[D.gear[g].per], sue = E.sensate(g);
    assert.ok(sue.length === D.substat.posti && new Set(sue).size === sue.length && sue.every(x => R.vociSubstat().includes(x)), g); if (scala) assert.ok(sue.includes(scala) && !sue.includes('attacco'), g);
  }
  const { stato: { progressi: p } } = E.cambia(FINITO, q => { for (const g of Object.keys(q.gear)) { delete q.substat[g]; E.massimo(q, g); } });
  for (const g of Object.keys(p.gear)) assert.deepEqual([p.gear[g], p.substat[g]], [D.gear[g].livelli.length, E.sensate(g).map(stat => [stat, EXTRA])], g);
  const tiene = E.cambia(FINITO, q => { q.substat.spada = [['cure', 0], ['critico', EXTRA]]; E.massimo(q, 'spada'); }).stato.progressi.substat.spada; assert.deepEqual(tiene, ['cure', 'critico', 'critDanno', 'attacco', 'velocita'].map(stat => [stat, EXTRA]), 'quelle che ha restano, e salgono');
  const chiusi = E.cambia(E.partenza(), q => E.massimo(q, 'spada')).stato.progressi; assert.deepEqual([chiusi.gear.spada, chiusi.substat], [D.gear.spada.livelli.length, {}]);
});

test('cambia: la run resta se non la riguarda, altrimenti si chiude; una ripartenza che non vale più si perde', () => {
  const run = fai => { const x = E.cambia(META, fai); return [!!x.stato.run, x.runChiusa, x.ripartenzaPersa]; };
  for (const fai of [() => {}, p => { p.oro += 5; }, p => { p.livelli.lui = 10; }, p => { p.nodi = []; }]) assert.deepEqual(run(fai), [true, false, false], String(fai));
  for (const fai of [p => { p.vinti.re = 9; }, p => { p.completate.cripta = 4; }, p => { p.prove = 0; }, p => { p.reclute = p.reclute.filter(id => id !== 'pietra'); }, p => { p.guida = 'lei'; }]) assert.deepEqual(run(fai), [false, true, false], String(fai));
  assert.equal(E.chiudiRun(META).run, null);
  assert.deepEqual(E.chiudiRun(META).progressi, META.progressi);
  const p = copia(META.progressi), piano = R.pianiDi('teatro').findIndex(x => x.raro) + 2;
  p.ripartenza = { regione: 'teatro', piano, ulti: p.ulti, compagni: ['chierica'], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  const fermo = letto(p);
  assert.ok(fermo.progressi.ripartenza);
  assert.equal(E.cambia(fermo, q => { q.oro = 1; }).ripartenzaPersa, false);
  const perso = E.cambia(fermo, q => { q.completate.osservatorio = 0; });
  assert.deepEqual([perso.ripartenzaPersa, perso.stato.progressi.ripartenza], [true, null]);
});

test('differenze: solo ciò che cambia, nei due versi', () => {
  assert.deepEqual(E.differenze(FINITO, copia(FINITO)), []);
  const teatro = E.riporta(FINITO, 'teatro'), lista = E.differenze(FINITO, teatro), voce = (gruppo, id) => lista.find(x => x.gruppo === gruppo && x.id === id);
  assert.deepEqual(voce('zone', 'finite'), { gruppo: 'zone', id: 'finite', prima: ZONE.length, dopo: 5 });
  assert.equal(voce('personaggi', 'vera').dopo, null);
  assert.deepEqual(voce('personaggi', 'lui').dopo, { livello: D.regioni.teatro.livelloMassimo, skill: R.massimoSkill(D.regioni.teatro.livelloMassimo), tempra: 3 });
  const conta = substat => Object.fromEntries(E.differenze(E.cambia(FINITO, p => { p.substat = {}; }).stato, E.cambia(FINITO, p => { p.substat = substat; }).stato).map(x => [x.id, x.dopo])); assert.deepEqual(conta({ spada: [['vita', 0], ['cure', EXTRA]], arco: [['critico', EXTRA]] }), { substat: 3, substatMassime: 2 }); assert.deepEqual(conta({ spada: [['vita', 1]] }), { substat: 1 });
  assert.deepEqual(E.differenze(teatro, FINITO), lista.map(x => ({ ...x, prima: x.dopo, dopo: x.prima })));
});

test('partenza: una partita nuova, che tiene ciò che ricorda la pagina', () => {
  assert.deepEqual(E.partenza().progressi, R.nuoviProgressi());
  assert.deepEqual([E.partenza({ lingua: 'it' }).altro, E.partenza().run, E.puntoDi(E.partenza()), E.finite(E.partenza().progressi)], [{ lingua: 'it' }, null, ZONE[0], []]);
  for (const rovinato of ['', 'boh', '{}', 'null', '{"versione":9999}']) assert.equal(E.apri(rovinato), null, rovinato);
});

test('riporta: tornando indietro Conto in rosso resta solo se allora si poteva pagare', () => {
  const pieno = E.cambia(FINITO, p => { p.inRosso = true; p.oro = 1e9; }).stato; let via = 0;
  for (const zona of ZONE) { const { progressi: p } = E.riporta(pieno, zona); assert.equal(p.inRosso, D.forgia.inRosso.prezzo <= p.oro && R.forgiaAperta(p) && R.disponibile(p, D.forgia.inRosso.per), zona); via += !p.inRosso; }
  assert.ok(via); assert.equal(E.riporta(pieno, 'teatro').progressi.inRosso, false); assert.equal(E.riporta(pieno, null).progressi.inRosso, true);
});
test('riporta: gli otto degli ingaggi e i loro capitoli vanno via prima del Giardino', () => {
  const { progressi: p } = E.riporta(FINITO, null, { massimo: true });
  assert.deepEqual(p.ingaggi, R.capitoli);
  const prima = E.riporta(E.riporta(FINITO, null, { massimo: true }), 'giardino').progressi;
  assert.deepEqual(prima.ingaggi, []);
  for (const id of R.capitoli.flatMap(c => DATI.ingaggi.capitoli[c].chi || [])) assert.ok(!R.disponibile(prima, id), id);
});

// --- Ribalta ----------------------------------------------------------------
const AREE = ['stazione', 'centrale', 'fondamenta'], GIU = { stazione: ['marina', 'selva', 'vera'], centrale: ['marina', 'selva', 'tullio', 'vera'], fondamenta: ['marina', 'nerina', 'selva', 'tullio', 'vera'] };
// Un salvataggio della versione prima di Ribalta: la sede c'è già, e delle aree non c'è niente
function daPrima(stato) {
  const v = JSON.parse(E.scrivi(stato)), { progressi: p } = v, capi = AREE.flatMap(R.nemiciDi);
  for (const o of [p.completate, p.scalati]) for (const id of AREE) delete o[id];
  for (const id of capi) { delete p.vinti[id]; delete p.bestiario.volte[id]; }
  delete p.trasferta;
  v.scene = v.scene.filter(id => !['lettera', 'letteraGia', 'ribalta', 'registroGiu', 'arrivaTullio', 'arrivaNerina', 'crollo', 'proposta', 'propostaGia', ...AREE].includes(id) && !/^ingresso(:|[TDPC])/.test(id));
  const letto = E.apri(JSON.stringify({ ...v, versione: 67 }));
  assert.ok(letto && R.conSede(letto.progressi) && !letto.progressi.trasferta);
  return letto;
}
const VECCHI = { finito: daPrima(FINITO), giardino: daPrima(gioca(posto('giardino'))), pozzo: daPrima(OTTO), mezzanino: daPrima(STATI.rapito) };
const senzaAree = p => assert.deepEqual(AREE.map(id => [p.completate[id], p.scalati[id]]), AREE.map(() => [0, 0]));

test('Ribalta: le tre aree stanno tra il Tribunale e il Giardino', () => {
  assert.deepEqual(ZONE.slice(posto('tribunale'), posto('giardino') + 1), ['tribunale', ...AREE, 'giardino']);
  assert.deepEqual([...ZONE].sort(), Object.keys(D.regioni).sort());
  assert.deepEqual(ZONE.filter(id => !R.rovescia(id)), Object.keys(D.regioni).filter(id => !R.rovescia(id)));
});
test('Ribalta: prima di un\'area la gilda è in trasferta, con chi è già arrivato e ciò che il suo grado permette', () => {
  const casi = { finito: FINITO, nuovo: E.partenza(), 'prima della gilda': STATI['prima della gilda'], ...VECCHI };
  for (const [nome, stato] of Object.entries(casi)) for (const massimo of [false, true]) for (const [i, area] of AREE.entries()) {
    const { progressi: p } = E.riporta(stato, area, { massimo }), dove = `${nome}, ${area}${massimo ? ', massimo' : ''}`, grado = R.gradoGilda(p);
    assert.ok(p.trasferta && !R.conSede(p), dove);
    assert.deepEqual([...p.gilda].sort(), GIU[area], dove);
    assert.equal(grado, DATI.gilda.gradi[i], dove);
    assert.ok(p.quest < 3 && !p.ingaggi.length, dove);
    for (const id of p.gilda) {
      assert.ok(p.livelli[id] <= grado.livello && (!massimo || p.livelli[id] === grado.livello), `${dove}: ${id}`);
      for (const g of Object.keys(D.gear).filter(x => D.gear[x].per === id && p.gear[x])) for (const { dopo } of D.gear[g].livelli.slice(0, p.gear[g])) assert.ok(!dopo || R.entroGrado(p, id, dopo), `${dove}: ${g}`);
    }
    for (const id of p.nodi) assert.ok(!D.nodi[id].regione || R.entroGrado(p, D.nodi[id].ramo, D.nodi[id].regione), `${dove}: ${id}`);
    // Si scende, e finendola si arriva allo stesso posto in cui porta l'editor
    assert.ok(R.iniziaSeconda(copia(p), 3, area), dove);
    const finita = E.cambia({ progressi: p, altro: {}, run: null }, q => E.finisci(q, area, 1)).stato.progressi, prossima = ZONE[posto(area) + 1];
    assert.equal(E.puntoDi({ progressi: finita }), prossima, dove);
    assert.deepEqual([...finita.gilda].sort(), GIU[prossima] || GIU.fondamenta, dove);
    assert.ok(finita.trasferta, dove + ': la sede si compra');
  }
  const { progressi: pieno } = E.riporta(FINITO, 'centrale');
  assert.equal(pieno.livelli.vera, 18, 'chi era al massimo scende al livello del suo grado');
  assert.ok(pieno.livelli.lui > 18, 'John e Jane no');
});
test('Ribalta: finito il Tribunale a mano non si è ancora partiti, e toglierlo porta via la gilda', () => {
  const { progressi: p } = E.cambia(E.partenza(), q => E.finisci(q, 'tribunale', 1)).stato;
  assert.deepEqual([p.gilda, p.trasferta, E.puntoDi({ progressi: p })], [null, false, 'stazione']);
  const { progressi: q } = E.cambia(E.riporta(FINITO, 'fondamenta'), x => E.finisci(x, 'tribunale', 0)).stato;
  assert.deepEqual([q.gilda, q.trasferta, E.puntoDi({ progressi: q })], [null, false, 'tribunale']);
});
test('Ribalta: chi si unisce arriva al livello che gli darebbe il gioco', () => {
  const { progressi: p, altro } = copia(E.riporta(FINITO, 'stazione'));
  Object.assign(p.livelli, { vera: 9, marina: 7, selva: 8 });
  p.livelliSkill = {};
  const gioco = copia(p);
  gioco.completate.stazione = 1;
  assert.deepEqual(R.raggiungono(gioco), ['tullio']);
  assert.equal(gioco.livelli.tullio, 7);
  assert.equal(E.riporta(letto(p, altro), 'centrale').progressi.livelli.tullio, 7);
});
test('Ribalta: prima del Giardino la partita va avanti, con la sede o con il cantiere', () => {
  for (const massimo of [false, true]) {
    const { progressi: p } = E.riporta(FINITO, 'giardino', { massimo });
    assert.ok(R.conSede(p) && p.gilda.length === 6 && p.quest === 3);
    assert.ok(R.iniziaRun(copia(p), 3, false, 'giardino'));
  }
  for (const stato of [E.partenza(), E.riporta(FINITO, 'fondamenta')]) {           // la sede non l'ha mai avuta: la compra
    const { progressi: p } = E.riporta(stato, 'giardino');
    assert.ok(p.trasferta && R.gildaAperta(p));
    assert.deepEqual([...p.gilda].sort(), GIU.fondamenta);
    assert.ok(R.costruisciGilda(ricco(p)) && R.conSede(p) && p.gilda.length === 5);
  }
  for (const zona of [...ZONE.slice(posto('pozzo')), null]) assert.ok(R.conSede(E.riporta(E.partenza(), zona).progressi), `${zona}: senza sede il Giardino non si finisce`);
});
test('Ribalta: chi aveva la sede da prima la tiene, e le aree gli restano da fare', () => {
  for (const [nome, stato] of Object.entries(VECCHI)) {
    assert.equal(E.puntoDi(stato), nome === 'finito' ? null : nome, nome);
    const qui = E.riporta(stato, E.puntoDi(stato)), via = ['bestiario', 'ripartenza', 'lacrime'], ordina = x => (Array.isArray(x) ? [...x].sort() : x), solo = p => Object.fromEntries(Object.entries(senza(p, via)).map(([k, x]) => [k, ordina(x)]));
    assert.deepEqual(solo(qui.progressi), solo(stato.progressi), nome + ': dove è già non cambia');
    for (const zona of DOVE) for (const massimo of [false, true]) {
      const dove = `${nome}, ${zona}${massimo ? ', massimo' : ''}`, nuovo = E.riporta(stato, zona, { massimo }), { progressi: p } = nuovo;
      assert.equal(testo(E.riporta(nuovo, zona, { massimo })), testo(nuovo), dove);
      assert.equal(testo(E.apri(E.scrivi(nuovo))), testo(nuovo), dove);
      assert.equal(E.puntoDi(nuovo), zona, dove);
      if (zona !== null && !AREE.includes(zona)) assert.ok(R.regioneAperta(p, zona) && (R.mancaGilda(p, zona) || R.iniziaRun(copia(p), 3, false, zona)), dove);
      if (zona !== null && posto(zona) < posto('giardino')) continue;
      senzaAree(p);
      assert.ok(R.conSede(p), dove);
      assert.ok(R.iniziaSeconda(copia(p), 3, 'stazione'), dove + ': la Stazione si può fare');
      if (!massimo && indietro(stato, zona)) for (const k of ['oro', 'essenza', 'rune']) assert.ok(p[k] <= stato.progressi[k], `${dove}: ${k}`);
    }
  }
});
test('Ribalta: a chi aveva la sede da prima le aree si segnano e si tolgono senza muovere il resto', () => {
  const { finito: stato, giardino } = VECCHI, altre = ZONE.filter(id => !AREE.includes(id));
  senzaAree(E.cambia(stato, p => E.finisci(p, 'pozzo', 5)).stato.progressi);
  const avanti = E.cambia(giardino, p => E.finisci(p, 'pozzo', 1)).stato;
  senzaAree(avanti.progressi);
  assert.equal(E.puntoDi(avanti), 'mezzanino');
  const su = E.cambia(stato, p => E.finisci(p, 'centrale', 1)).stato;
  assert.deepEqual(AREE.map(id => su.progressi.completate[id]), [1, 1, 0]);
  assert.equal(E.puntoDi(su), null);
  const giu = E.cambia(su, p => E.finisci(p, 'stazione', 0)).stato;
  senzaAree(giu.progressi);
  assert.ok(R.conSede(giu.progressi));
  assert.deepEqual(altre.map(id => giu.progressi.completate[id]), altre.map(id => stato.progressi.completate[id]));
  const { progressi: p } = E.cambia(FINITO, q => E.finisci(q, 'fondamenta', 0)).stato;        // chi invece la sede l'ha comprata dopo la perde
  assert.ok(p.trasferta && !p.completate.giardino && !p.gilda.includes('juan'));
});
test('Ribalta: togliere la sede lascia la gilda in trasferta, e i nodi e le persone di dopo se ne vanno', () => {
  const r = E.cambia(FINITO, p => E.sede(p, false)).stato, { progressi: p } = r;
  assert.ok(p.trasferta && !p.ingaggi.length);
  assert.deepEqual([...p.gilda].sort(), GIU.fondamenta);
  assert.equal(E.puntoDi(r), null);
  assert.deepEqual(E.differenze(FINITO, r).find(x => x.id === 'sede'), { gruppo: 'altro', id: 'sede', prima: 1, dopo: 0 });
  const { progressi: q } = E.cambia(r, x => E.sede(x, true)).stato;
  assert.ok(R.conSede(q) && testo(q.gilda) === testo(p.gilda));
  const presto = E.cambia(E.riporta(FINITO, 'stazione'), x => { x.gilda.push('tullio', 'nerina'); }).stato.progressi;
  assert.deepEqual([...presto.gilda].sort(), GIU.stazione, 'chi non è ancora arrivato non si aggiunge');
});
test('Ribalta: le scene si rivedono da dove si torna, e non si resta in una città che non si è ancora vista', () => {
  const a = zona => { const { scene } = E.riporta(FINITO, zona).altro; return ['lettera', 'ribalta', 'registroGiu', 'stazione', 'ingresso:bigliettaia', 'ingresso:capostazione', 'arrivaTullio', 'centrale', 'ingressoTrasformatore', 'ingressoDinamo', 'arrivaNerina', 'fondamenta', 'ingressoPuntellatore', 'ingressoCariatide', 'crollo', 'proposta', 'cantiere', 'sede'].filter(id => scene.includes(id)).length; };
  assert.deepEqual(['tribunale', ...AREE, 'giardino'].map(a), [0, 3, 7, 11, 18]);
  const inCitta = { ...copia(FINITO), altro: { ...copia(FINITO.altro), villaggio: 'ribalta' } };
  assert.equal(E.riporta(inCitta, 'centrale').altro.villaggio, 'ribalta');
  assert.equal(E.riporta(inCitta, 'teatro').altro.villaggio, 'borgo');
});

// --- Le quest --------------------------------------------------------------
const { Quest } = require('./schermata'), Q = require('../editor/quest.js')({ DATI, R, E, Quest, ASPETTO: A });
const passo = (stato, id, chiave) => Q.passi(stato, id)?.find(x => x.chiave === chiave);
// Salvataggi a ogni punto della storia, e quelli in cui una quest è a metà o non si può fare
const QUEST = [...DOVE.map(zona => ['prima di ' + zona, E.riporta(FINITO, zona, { massimo: true })]), ['finito', FINITO], ['nuovo', E.partenza()],
  ['Stampede persa', E.cambia(E.riporta(FINITO, D.stampede.chiude, { massimo: true }), p => { Object.assign(p.stampede, { vinte: 0, persa: true }); p.rapito = null; }).stato],
  ['ingaggi da fare', E.cambia(FINITO, Q.fai('ingaggi', null, false)).stato],
  ['cimitero', E.cambia(FINITO, (p, altro) => { altro.scene = ['quiete', 'pista']; }).stato], ['senza scene', E.cambia(FINITO, (p, altro) => { altro.scene = ['pista']; altro.lezioni = []; }).stato],
  ...Object.entries(VECCHI).map(([nome, stato]) => ['con la sede da prima, ' + nome, stato]), ['arrivo a Ribalta', E.cambia(E.riporta(FINITO, 'stazione'), Q.fai('corriera', null, false)).stato], ['cantiere', E.cambia(E.riporta(FINITO, 'giardino'), Q.fai('nuovaSede', null, false)).stato]];

test('quest: ogni passo si può segnare e togliere, e il gioco lo vede', () => {
  const viste = new Set();
  for (const [nome, stato] of QUEST) for (const { id, passi } of Q.elenco(stato)) for (const { chiave, libero, fatto } of passi) {
    if (!libero) continue;
    const chi = `${nome}: ${id} ${chiave}`, prova = (da, si) => { const r = E.cambia(da, Q.fai(id, chiave, si)); assert.ok(r, chi + ' non si legge'); return r.stato; };
    viste.add(id.split('.')[0] + ' ' + chiave.replace(/\d/, ''));
    const dopo = prova(stato, !fatto), adesso = passo(dopo, id, chiave);
    if (adesso) assert.equal(adesso.fatto, !fatto, chi); else assert.ok(!Q.passi(dopo, id) || ['giardino', 'ribalta'].includes(chiave), chi + ' sparito');
    if (adesso?.libero) assert.equal(passo(prova(dopo, fatto), id, chiave)?.fatto, fatto, chi + ' e ritorno');
  }
  const attese = Object.entries(Q.MOSSE).flatMap(([id, m]) => Object.keys(m).map(k => id + ' ' + k));
  assert.deepEqual(attese.filter(x => !viste.has(x)), [], 'mosse mai provate');
});
test('quest: tutta finita o tutta da capo', () => {
  for (const [nome, stato] of QUEST) for (const { id, passi } of Q.elenco(stato)) for (const si of [true, false]) {
    const r = E.cambia(stato, Q.fai(id, null, si));
    assert.ok(r, `${nome}: ${id}`);
    for (const x of Q.passi(r.stato, id) || []) if (x.libero && passi.some(y => y.chiave === x.chiave && y.libero)) assert.equal(x.fatto, si, `${nome}: ${id} ${x.chiave}`);
  }
});
test('quest: segnare un passo non tocca quelli delle altre zone, né livelli e soldi', () => {
  const prima = E.riporta(FINITO, 'teatro'), dopo = E.cambia(prima, Q.fai('zona.teatro', 'guardiano', true)).stato;
  assert.deepEqual(Object.keys(dopo.progressi).filter(k => testo(dopo.progressi[k]) !== testo(prima.progressi[k])), ['vinti', 'scalati']);
  assert.equal(E.puntoDi(dopo), 'teatro');
  assert.equal(passo(dopo, 'zona.teatro', 'boss').fatto, false);
});
test('quest: ogni quest del gioco ha le sue mosse, e i passi senza mossa sono solo quelli che seguono le zone', () => {
  assert.deepEqual(Object.keys(Q.MOSSE).sort(), ['zona', ...Object.keys(Quest.VOCI)].sort());
  const soli = new Set(QUEST.flatMap(([, stato]) => Q.elenco(stato).flatMap(q => q.passi.filter(x => !Q.MOSSE[q.id.split('.')[0]][x.chiave.replace(/\d/, '')]).map(x => q.id + ' ' + x.chiave))));
  assert.deepEqual([...soli].sort(), ['albero altri', 'cimitero altre', 'gilda altri', 'gilda attesi', 'lezioni altre', 'negozio altri', 'negozio emporio']);
});
test('quest: la runa segue quelle usate, e togliendo il passo se ne vanno tutte le substat', () => {
  const via = E.cambia(FINITO, Q.fai('vena', 'usa', false)).stato, rifatto = E.cambia(via, Q.fai('vena', 'usa', true)).stato;
  assert.ok(FINITO.progressi.runeUsate > 0 && passo(FINITO, 'vena', 'usa').fatto);
  assert.deepEqual([via.progressi.runeUsate, via.progressi.substat, passo(via, 'vena', 'usa').fatto], [0, {}, false]); assert.deepEqual([via.progressi.gear, via.progressi.rune], [FINITO.progressi.gear, FINITO.progressi.rune]);
  assert.deepEqual([rifatto.progressi.runeUsate, passo(rifatto, 'vena', 'usa').fatto], [D.substat.costo, true]);
});
test('quest: quella seguita si sceglie, si spegne o si lascia al gioco', () => {
  for (const id of ['negozio', false, null]) assert.equal(Q.scelta(E.cambia(FINITO, Q.segui(id)).stato.altro), id);
});
test('quest e zone: le zone si finiscono in fila, e con loro Stampede e rapimento', () => {
  for (const stato of [FINITO, E.partenza()]) for (const [i, id] of ZONE.entries()) for (const n of [0, 2]) {
    const { progressi: p } = E.cambia(stato, q => E.finisci(q, id, n)).stato, quante = E.finite(p).length;
    assert.deepEqual(E.finite(p), ZONE.slice(0, quante), id);
    assert.equal(quante, n ? Math.max(i + 1, E.finite(stato.progressi).length) : Math.min(i, E.finite(stato.progressi).length), `${id} ${n}`);
    assert.equal(!!p.liberato, p.completate[D.rapimento.zona] > 0, id);
    if (E.puntoDi({ progressi: p })) assert.deepEqual([p.finali, p.finale], [[], null], id);
    assert.equal(p.stampede.vinte > 0, p.completate[D.stampede.dopo] > 0 && (p.completate[D.stampede.chiude] > 0 || stato.progressi.stampede.vinte > 0), id);
    // Un nodo che si vede ha sempre davanti quelli prima: altrimenti la pagina dello skill tree si rompe
    for (const ramo of R.rami(p)) { const visti = R.nodiVisibili(p, ramo); for (const x of visti) assert.ok(!R.nodoPrecedente(x) || visti.includes(R.nodoPrecedente(x)), `${id} ${n}: ${x}`); }
  }
});
test('quest: rifacendo la gilda o gli ingaggi se ne vanno le persone, e le scene si rivedono', () => {
  const pieno = E.riporta(FINITO, null, { massimo: true }), capitoli = R.capitoli.filter(c => DATI.ingaggi.capitoli[c].chi);
  pieno.altro.scene = SCENE;
  for (const id of ['gilda', 'ingaggi']) {
    const { progressi: p, altro } = E.cambia(pieno, Q.fai(id, null, false)).stato;
    assert.deepEqual(p.ingaggi, [], id);
    for (const c of capitoli) for (const chi of DATI.ingaggi.capitoli[c].chi) assert.ok(!p.reclute.includes(chi) && !p.gilda?.includes(chi), `${id} ${chi}`);
    for (const c of capitoli) assert.ok(!altro.scene.includes('trovati' + c[0].toUpperCase() + c.slice(1)), `${id} ${c}`);
    assert.ok(!altro.scene.includes('fineRapporto') && altro.scene.includes('inizio'), id);
  }
});

// --- La lista rapida, e chi arriva da solo -----------------------------------
test('zone: segnandone una come finita chi si unisce entra subito, togliendola se ne va', () => {
  const chi = p => p.reclute.filter(id => !R.comprabile(id));
  for (const [i, id] of ZONE.entries()) {
    const { progressi: su } = E.cambia(E.partenza(), q => E.finisci(q, id, 1)).stato, atteso = E.riporta(E.partenza(), ZONE[i + 1] ?? null).progressi;
    assert.equal(R.reclutaInArrivo(su), null, id);
    assert.deepEqual([...su.reclute].sort(), atteso.reclute.filter(x => su.stampede.vinte || !D.personaggi[x].dopoStampede).sort(), id);
    const { progressi: giu } = E.cambia(FINITO, q => E.finisci(q, id, 0)).stato, prima = E.riporta(FINITO, id).progressi;
    assert.deepEqual(chi(giu).sort(), chi(prima).sort(), 'senza ' + id);
    for (const x of R.uniciDi(id)) assert.ok(!giu.gear[x], x);
  }
});
test('lista rapida: ogni quest possibile si può dare per finita o no, con chi porta, a ogni punto', () => {
  const viste = new Set();
  for (const [come, da] of [['nuovo', E.partenza()], ['finito', FINITO], ['con la sede da prima', VECCHI.finito]]) for (const zona of DOVE) {
    const base = E.riporta(da, zona), lista = Q.rapide(base), dove = `${come}, ${zona}`, fatte = s => Q.rapide(s).filter(q => q.fatta).map(q => q.id);
    assert.ok(!lista.some(q => q.id === 'rapito' || q.id.startsWith('zona.')), dove);
    const tutte = Q.segnaRapide(base, new Map(lista.map(q => [q.id, true]))), nessuna = Q.segnaRapide(base, new Map(lista.map(q => [q.id, false])));
    assert.deepEqual(fatte(tutte), lista.map(q => q.id), dove + ': tutte');
    assert.deepEqual(fatte(nessuna), [], dove + ': nessuna');
    assert.equal(E.puntoDi(tutte), zona, dove);
    for (const { id, porta, fatta } of lista) {
      viste.add(id);
      const s = Q.segnaRapide(base, new Map([[id, !fatta]]));
      assert.equal(Q.rapide(s).find(q => q.id === id)?.fatta, !fatta, `${dove}: ${id}`);
      for (const x of porta) assert.equal(R.disponibile(s.progressi, x), !fatta, `${dove}: ${id} ${x}`);
      if (!fatta) for (const x of porta) assert.ok(s.progressi.livelli[x] >= Math.min(...E.protagonisti.map(y => s.progressi.livelli[y])), `${dove}: livello di ${x}`);
    }
  }
  assert.deepEqual([...viste].sort(), Object.keys(Quest.VOCI).filter(id => id !== 'rapito').sort());
});
