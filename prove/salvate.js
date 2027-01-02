// Le squadre salvate, nelle regole e nella quarta parte della pagina della squadra: node --test prove/salvate.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Controller: finto, schermata, dentro } = require('./schermata');
const D = R.dati, { massimo, lettere } = DATI.squadreSalvate, SEI = require('./carica').seiGilda(DATI), ELENCHI = ['storia', 'gilda', R.STAMPEDE], FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 915], [541, 981]];
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const copia = x => JSON.parse(JSON.stringify(x)), ruolo = id => D.personaggi[id].ruolo, motivi = (p, q, i = 0) => R.mancaSalvata(p, q, p.salvate[q][i]).map(m => m.tipo);
function tutto(p = R.nuoviProgressi()) {      // tutte le zone finite, tutti i compagni e la gilda al completo
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  Object.assign(p, { oro: 1e7, quest: 3, nodi: Object.keys(DATI.nodi), ultiComprate: [...R.ultiInVendita] }); p.stampede.vinte = 1;
  for (const r in DATI.regioni) for (const g of R.uniciDi(r)) p.gear[g] = 1;
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  require('./carica').sede(R, p); SEI.forEach(id => R.arruola(p, id));
  return p;
}
const fuoriDi = p => p.reclute.filter(id => !R.squadra(p).includes(id));

/* Le regole */
test('una squadra della storia torna com\'era, con le ulti di tutti e senza toccare il gear', () => {
  const p = tutto(), prima = R.squadra(p), ulti = p.ulti, equip = copia(p.equip);
  assert.ok(R.salvaSquadra(p, 'storia')); assert.equal(R.salvataInCampo(p, 'storia'), 0);
  for (const id of prima.slice(2)) R.lasciaRecluta(p, id);
  for (const id of p.reclute) R.scegliRecluta(p, id);
  const con = p.reclute.find(id => R.ultiAperteDi(p, id).length > 1 && prima.includes(id)), sua = R.propriaDi(p, con);
  R.scegliPropria(p, con, R.ultiAperteDi(p, con).find(u => u !== sua)); R.scegliUlti(p, R.ultiAperte(p).at(-1));
  assert.notEqual(p.ulti, ulti); assert.equal(R.salvataInCampo(p, 'storia'), -1);
  assert.deepEqual(R.richiamaSquadra(p, 'storia', 0), [prima]);
  assert.deepEqual([R.squadra(p), p.ulti, R.propriaDi(p, con)], [prima, ulti, sua]); assert.deepEqual(p.equip, equip); assert.equal(R.salvataInCampo(p, 'storia'), 0);
});
test('basta una ulti diversa perché non sia più quella in campo', () => {
  const p = tutto(); R.salvaSquadra(p, 'storia');
  const id = R.squadra(p).slice(2).find(x => R.ultiAperteDi(p, x).length > 1);   // un compagno: a John e Jane insieme quelle in solitaria non contano
  R.scegliPropria(p, id, R.ultiAperteDi(p, id).at(-1));
  assert.equal(R.salvataInCampo(p, 'storia'), -1); assert.ok(R.salvaSquadra(p, 'storia')); assert.equal(R.salvataInCampo(p, 'storia'), 1);
});
test('gli elenchi sono separati e hanno un massimo; due uguali non si salvano, e il numero libero si riusa', () => {
  const p = tutto(), tutte = p.reclute.flatMap(a => p.reclute.map(b => [a, b])).filter(([a, b]) => ruolo(a) < ruolo(b));
  const metti = l => { for (const id of R.squadra(p).slice(2)) R.lasciaRecluta(p, id); l.forEach(id => assert.ok(R.scegliRecluta(p, id))); };
  for (let i = 0; i < massimo; i++) { metti(tutte[i]); assert.ok(R.salvaSquadra(p, 'storia')); assert.equal(R.salvaSquadra(p, 'storia'), false, 'già salvata'); }
  metti(tutte[massimo]); assert.equal(R.salvaSquadra(p, 'storia'), false, 'pieno');
  assert.deepEqual([p.salvate.storia.length, p.salvate.gilda.length, p.salvate.stampede.length], [massimo, 0, 0]);
  R.nominaSquadra(p, 'storia', 1, '  Per i boss lunghi '); assert.equal(p.salvate.storia[1].nome, 'Per i boss'); assert.equal(p.salvate.storia[1].nome.length, lettere);
  assert.ok(R.salvaSquadra(p, 'storia', undefined, 1)); assert.equal(p.salvate.storia[1].nome, 'Per i boss', 'sovrascritta tiene il nome'); assert.deepEqual(p.salvate.storia[1].gruppi[0].slice(2).sort(), [...tutte[massimo]].sort());
  assert.equal(R.salvaSquadra(p, 'storia', undefined, 2), false, 'quella in campo è già salvata');
  assert.ok(R.eliminaSquadra(p, 'storia', 3)); metti([]); assert.ok(R.salvaSquadra(p, 'storia')); assert.equal(p.salvate.storia.at(-1).numero, 4);
  for (const f of [() => R.eliminaSquadra(p, 'storia', 9), () => R.nominaSquadra(p, 'storia', 9, 'x'), () => R.richiamaSquadra(p, 'storia', 9), () => R.salvaSquadra(p, 'gilda', SEI, 0)]) assert.ok(!f());
});
test('se non può andare in campo intera si dice perché, e non cambia niente', () => {
  const casi = {
    assenti: p => { p.reclute = p.reclute.filter(id => id !== R.squadra(p)[2]); p[ruolo(p.salvate.storia[0].gruppi[0][2])] = null; },
    posti: p => { p.completate.castello = p.completate.tribunale = 0; for (const id of R.squadra(p).slice(3)) R.lasciaRecluta(p, id); p.salvate.storia[0].gruppi = [R.squadra(tutto())]; },
    ruoli: p => { const [a, b] = D.generali.rivali.tra; p.salvate.storia[0].gruppi = [['lui', 'lei', a, b]]; },
    ulti: p => { R.scegliUlti(p, R.ultiAperte(p).at(-1)); R.salvaSquadra(p, 'storia', undefined, 0); p.ultiComprate = []; p.ulti = R.ultiAperte(p)[0]; },
  };
  for (const [tipo, rovina] of Object.entries(casi)) {
    const p = tutto(); R.salvaSquadra(p, 'storia'); rovina(p);
    const prima = JSON.stringify(p);
    assert.ok(motivi(p, 'storia').includes(tipo), `${tipo}: ${motivi(p, 'storia')}`); assert.equal(R.richiamaSquadra(p, 'storia', 0), null); assert.equal(JSON.stringify(p), prima, tipo);
  }
  // Anche la ulti di un compagno, se la zona che la apre non è finita
  const p = tutto(), id = R.squadra(p).find(x => R.ultiPer(x).some(u => D.ulti[u].dopo)), u = R.ultiPer(id).find(u => D.ulti[u].dopo);
  R.scegliPropria(p, id, u); R.salvaSquadra(p, 'storia'); p.completate[D.ulti[u].dopo] = 0;
  assert.deepEqual(R.mancaSalvata(p, 'storia', p.salvate.storia[0]).filter(m => m.tipo === 'ulti'), [{ tipo: 'ulti', chi: [id], ulti: u }]);
});
test('la gilda: si salva chi viene, e chi manca dalla sede blocca la squadra', () => {
  const p = tutto(), chi = SEI.slice(0, 3); R.salvaSquadra(p, 'gilda', chi);
  assert.deepEqual([p.salvate.gilda[0].gruppi, p.salvate.gilda[0].ulti], [[chi], null]);
  assert.equal(R.salvataInCampo(p, 'gilda', [...chi].reverse()), 0, 'l\'ordine non conta'); assert.equal(R.salvataInCampo(p, 'gilda', SEI), -1);
  assert.deepEqual(R.richiamaSquadra(p, 'gilda', 0), [chi]);
  p.gilda = SEI.slice(1); assert.deepEqual(motivi(p, 'gilda'), ['assenti']);
});
test('la Stampede: due squadre insieme; nessuno può stare in tutte e due', () => {
  const p = tutto(), [a, b] = R.squadreProposte(p); assert.ok(R.salvaSquadra(p, R.STAMPEDE));
  p.stampede.squadre = [[b[0], ...a.slice(1)], [a[0], ...b.slice(1)]]; assert.equal(R.salvataInCampo(p, R.STAMPEDE), -1);
  assert.deepEqual(R.richiamaSquadra(p, R.STAMPEDE, 0), [a, b]); assert.deepEqual(R.squadreProposte(p), [a, b]); assert.ok(R.squadreValide(p, p.stampede.squadre)); assert.equal(R.salvataInCampo(p, R.STAMPEDE), 0);
  const [s] = p.salvate.stampede, prima = JSON.stringify(p.stampede);
  s.gruppi = [a, [a[0], ...b.slice(1)]]; assert.deepEqual(motivi(p, R.STAMPEDE), ['doppi']); assert.equal(R.richiamaSquadra(p, R.STAMPEDE, 0), null);
  s.gruppi = [a, b.slice(1)]; assert.deepEqual(motivi(p, R.STAMPEDE), ['incompleta']); assert.equal(R.richiamaSquadra(p, R.STAMPEDE, 0), null); assert.equal(JSON.stringify(p.stampede), prima);
  // John e Jane divisi: la loro ulti non serve, e richiamandola non cambia
  p.stampede.squadre = [[a[0], ...b.slice(1)], [b[0], ...a.slice(1)]]; s.gruppi = [a, b]; R.salvaSquadra(p, R.STAMPEDE); assert.equal(p.salvate.stampede[1].ulti, null);
});
test('salvataggio: vanno e tornano uguali, con la run in corso; quello di prima ne ha zero', () => {
  const p = tutto(); R.salvaSquadra(p, 'storia'); R.nominaSquadra(p, 'storia', 0, 'Boss'); R.salvaSquadra(p, 'gilda', SEI.slice(2)); R.salvaSquadra(p, R.STAMPEDE);
  const testo = R.scriviSalvataggio(p, {}, R.nuovaRun(1, p)), letto = R.leggiSalvataggio(testo);
  assert.deepEqual(letto.progressi.salvate, p.salvate); assert.ok(letto.run);
  const v = JSON.parse(testo); v.versione = 49; delete v.progressi.salvate;
  const vecchio = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(vecchio.run, 'la run in corso resta'); assert.deepEqual(vecchio.progressi.salvate, { storia: [], gilda: [], stampede: [] });
  assert.deepEqual(R.nuoviProgressi().salvate, { storia: [], gilda: [], stampede: [] });
});
test('una salvata rovinata si butta, senza perdere le altre né il salvataggio', () => {
  const p = tutto(); R.salvaSquadra(p, 'storia'); const buona = p.salvate.storia[0], v = JSON.parse(R.scriviSalvataggio(p)), leggi = s => { v.progressi.salvate = s; const l = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(l, JSON.stringify(s)); return l.progressi.salvate; };
  const rotte = [null, 3, 'x', [], {}, { ...buona, gruppi: null }, { ...buona, gruppi: [] }, { ...buona, gruppi: [null] }, { ...buona, gruppi: [['chierica']] }, { ...buona, gruppi: [['lui', 'lei', 'nessuno']] }, { ...buona, gruppi: [['lui', 'lei', 'lei']] }, { ...buona, gruppi: [['lui', 'lei', SEI[0]]] }, { ...buona, gruppi: [['lui', 'lei', 'constructor']] }, { ...buona, gruppi: [Object.keys(D.personaggi)] }];
  assert.deepEqual(leggi({ storia: [...rotte, buona] }), { storia: [buona], gilda: [], stampede: [] });
  assert.equal(leggi({ storia: [{ ...buona, gruppi: [['lui']] }] }).storia.length, 1, 'uno dei due da solo si può salvare: l\'altro era rapito');
  for (const s of [undefined, null, 4, [], { storia: 'x', gilda: {}, stampede: null }]) assert.deepEqual(leggi(s), { storia: [], gilda: [], stampede: [] });
  assert.equal(leggi({ storia: Array(20).fill(buona) }).storia.length, massimo); assert.deepEqual(leggi({ storia: Array(20).fill(buona) }).storia.map(s => s.numero), Array.from({ length: massimo }, (_, i) => i + 1));
  const [s] = leggi({ storia: [{ ...buona, nome: 'x'.repeat(50), numero: -2, ulti: 'boh', proprie: { chierica: 'boh', altro: 1 } }] }).storia;
  assert.deepEqual([s.nome.length, s.numero, s.ulti], [lettere, 1, R.ultiAperte(R.nuoviProgressi())[0]]); assert.deepEqual(Object.keys(s.proprie), Object.keys(buona.proprie)); for (const id in s.proprie) assert.ok(R.ultiPer(id).includes(s.proprie[id]));
  assert.deepEqual(leggi({ storia: [{ ...buona, nome: { a: 1 }, proprie: null }] }).storia[0].nome, '');
});

/* La pagina */
const PAGINE = { storia: ['squadraTorre', S => { S.regioneScelta = 'teatro'; }], due: ['squadraTorre', S => { S.regioneScelta = 'giardino'; }], casa: ['squadraTorre', S => { S.regioneScelta = 'casa'; }], gilda: ['squadraGilda'], tomba: ['squadraTomba', S => { S.tombaScelta = R.tombe[0]; }], stampede: ['squadraStampede'] };
const doveDi = quale => ({ due: 'giardino', casa: 'casa' }[quale]);   // dove i posti sono contati la squadra è un'altra
const elencoDi = quale => (ELENCHI.includes(quale) ? quale : 'storia');
function pagina(quale, lingua = 'it', [largo, alto] = [640, 360], { nomi, prepara = () => {} } = {}) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi), p = S.partita, [luogo, prima = () => {}] = PAGINE[quale];
  tutto(p.progressi);
  Object.assign(p, { scoperte: Object.keys(DATI.regioni), schermate: S, borgo: { arriva() {} } });
  Object.assign(S, { luogo, conGilda: false, parte: 'salvate', salvataVista: null, daConfermare: null, seguiScelta() {} }); S.vai = l => { S.luogo = l; };
  prima(S); prepara(S, p, p.progressi); S.rifai();
  return S;
}
const chiaro = t => t.replace(/\s+/g, ' ').trim(), testi = S => chiaro([...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ')), copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
const caselle = S => S.corpo.tocchi.filter(t => t.elenco), casella = (S, id) => caselle(S).find(t => t.elenco[1] === id), tocca = (f, x, y) => f.tocchi.filter(t => !t.ferma).find(t => x >= t.x && x < t.x + t.l && y >= t.y && y < t.y + t.a);
const premi = (S, foglio, t, i = 0) => { const b = S[foglio].pulsanti.filter(b => b.t === t)[i]; assert.ok(b && !b.spento, `manca "${t}"`); tocca(S[foglio], b.x + 2, b.y + 2).azione(); };
function controlla(S, caso, interi) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato;
  for (const q of [...f.scritte, ...f.schede]) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t ?? 'un riquadro'}" esce dall'elenco`);
  for (const q of [...c.scritte, ...c.schede, ...c.pulsanti]) assert.ok(q.x >= 0 && q.x + q.l <= largo && q.y + q.a <= alto, `${caso}: "${q.t ?? 'un riquadro'}" esce dallo schermo`);
  for (const q of [...f.scritte, ...c.scritte]) assert.doesNotMatch(q.t, /undefined|NaN|\{\w*\}?|\b(grafica|squadra|salvate|manca)\.\w/, caso);
  for (const t of caselle(S)) for (const q of f.scritte) if (copre(t, q)) assert.ok(q.x >= t.x + 4 && q.x + q.l <= t.x + t.l - 4 && dentro(q, t), `${caso}: "${q.t}" tocca il bordo della sua casella`);
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { for (const k of l.slice(i + 1)) if (q.t && k.t) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
  for (const foglio of [f, c]) for (const b of foglio.pulsanti) for (const q of foglio.scritte) if (copre(b, q)) assert.ok(!interi || (q.x >= b.x + 8 && q.x + q.l <= b.x + b.l - 8), `${caso}: "${q.t}" è troppo vicina al bordo del pulsante`);
  // Il nome di un tasto sporge di 7 sopra al suo pulsante: lì non ci dev'essere niente
  for (const foglio of [f, c]) for (const b of foglio.pulsanti) { const t = foglio.tocchi.find(t => t.bottone && t.x === b.x && t.y === b.y); if (t.tasto) for (const q of foglio.scritte) assert.ok(!copre({ x: b.x + b.l / 2 - 24, y: b.y - 7, l: 48, a: 6 }, q), `${caso}: "${q.t}" sta sotto al nome del tasto`); }
}
// Tre salvate, più quella di adesso che è diversa
function riempi(S, p, pr) {
  const via = () => { const [id] = fuoriDi(pr), x = R.squadra(pr).slice(2).find(e => e !== id && ruolo(e) !== ruolo(id)) ?? R.squadra(pr)[2]; R.lasciaRecluta(pr, x); R.scegliRecluta(pr, id); };
  const scambia = i => { const [a, b] = R.squadreProposte(pr); pr.stampede.squadre = [a.map((e, k) => (k === i ? b[i] : e)), b.map((e, k) => (k === i ? a[i] : e))]; };
  for (let i = 0; i < 3; i++) { R.salvaSquadra(pr, 'storia'); via(); if (i === 1) R.scegliUlti(pr, R.ultiAperte(pr).at(-1)); p.riserve = pr.gilda.slice(0, i); R.salvaSquadra(pr, 'gilda', p.squadraGilda); R.salvaSquadra(pr, R.STAMPEDE); scambia((i + 2) % DATI.stampede.quanti); }
  p.riserve = pr.gilda.slice(3); for (const id of R.squadra(pr).slice(4)) R.lasciaRecluta(pr, id);
}
for (const lingua of Object.keys(TESTI)) test(`tutto dentro, in ogni formato, qualunque squadra si guardi (${lingua})`, () => {
  for (const formato of FORMATI) for (const quale of Object.keys(PAGINE)) for (const [caso, prepara, nomi] of [['vuoto', () => {}], ['pieno', riempi], ['larghi', (S, p, pr) => { riempi(S, p, pr); for (const q of ELENCHI) for (const s of pr.salvate[q]) s.nome = 'WWWWWWWWWW'; }, Object.fromEntries(Object.keys(D.personaggi).map(id => [id, 'WWWWWWWWWW']))],
    ['rotte', (S, p, pr) => { riempi(S, p, pr); for (const id in D.ulti) if (R.ultiPer(D.ulti[id].di).includes(id)) for (const q of ELENCHI) for (const s of pr.salvate[q]) if (s.proprie[D.ulti[id].di]) s.proprie[D.ulti[id].di] = id; pr.nodi = []; pr.ulti = R.ultiAperte(pr)[0]; pr.reclute = pr.reclute.slice(1); pr.healer = null; pr.stampede.squadre = null; if (quale === 'stampede') return; pr.gilda = pr.gilda.slice(1); for (const id of ['castello', 'tribunale', 'giardino']) pr.completate[id] = 0; for (const id of R.squadra(pr).slice(3)) R.lasciaRecluta(pr, id); p.riserve = []; }]]) {
    if (caso === 'rotte' && ['due', 'casa'].includes(quale)) continue;   // senza zone finite lì non si arriva
    const S = pagina(quale, lingua, formato, { nomi, prepara }), dove = `${formato.join('x')} ${lingua} ${quale} ${caso}`, ids = caselle(S).map(t => t.elenco[1]);
    assert.equal(ids.length, caso === 'vuoto' ? 1 : 4, dove);
    for (const id of ids) for (const premuto of [null, 'x', 'r']) {
      S.salvataVista = id; S.daConfermare = null; S.rifai(); if (premuto) S.tastiSalvate?.[premuto]?.();
      controlla(S, `${dove} ${id} ${premuto}`, caso !== 'larghi');
      const s = id === 'adesso' ? R.squadraAdesso(S.partita.progressi, elencoDi(quale), S.partita.squadraGilda, doveDi(quale)) : S.partita.progressi.salvate[elencoDi(quale)].find(s => s.numero === id);
      if (['vuoto', 'pieno'].includes(caso)) for (const u of [s.ulti, ...Object.values(s.proprie)].filter(Boolean)) assert.ok(chiaro(S.cornice.scritte.map(q => q.t).join(' ')).includes(chiaro(S.partita.nomeMossa(u))), `${dove}: ${u} non si legge intera`);
    }
  }
});
test('ogni ulti dal nome lungo si legge intera, anche con le due squadre della Stampede', () => {
  for (const lingua of Object.keys(TESTI)) for (const formato of FORMATI) for (let giro = 0; giro < 6; giro++) {
    const S = pagina('stampede', lingua, formato, { prepara: (S, p, pr) => { R.scegliUlti(pr, R.ultiAperte(pr)[giro % R.ultiAperte(pr).length]); for (const id of R.perStampede(pr)) { const u = R.ultiAperteDi(pr, id); if (u.length) R.scegliPropria(pr, id, u.map(x => x).sort((a, b) => p.nomeMossa(b).length - p.nomeMossa(a).length)[giro ? giro % u.length : 0]); } R.salvaSquadra(pr, R.STAMPEDE); } });
    controlla(S, `${formato.join('x')} ${lingua} ${giro}`, true);
    const detto = chiaro(S.cornice.scritte.map(q => q.t).join(' ')), [s] = S.partita.progressi.salvate.stampede;
    for (const u of [s.ulti, ...Object.values(s.proprie)]) assert.ok(detto.includes(chiaro(S.partita.nomeMossa(u))) || !u, `${formato.join('x')} ${lingua}: ${u}`);
  }
});
test('un tocco solo salva e un tocco solo richiama; toccare la casella serve a leggere', () => {
  for (const quale of Object.keys(PAGINE)) {
    const S = pagina(quale), p = S.partita, pr = p.progressi, q = elencoDi(quale), adesso = () => JSON.stringify(R.squadraAdesso(pr, q, p.squadraGilda, doveDi(quale))), prima = adesso(), v = k => S.sv(k);
    premi(S, 'corpo', v('salva')); assert.equal(pr.salvate[q].length, 1, quale); assert.equal(p.salvati, 1); assert.ok(testi(S).includes(v('inCampo'))); assert.ok(!casella(S, 'adesso'), 'già salvata');
    assert.equal(S.prendiUlti, null); assert.ok(!S.cornice.pulsanti.some(b => b.t === v('sovrascrivi')));
    if (q === 'storia') R.lasciaRecluta(pr, R.squadra(pr, doveDi(quale))[2], doveDi(quale)); else if (q === 'gilda') p.riserve = pr.gilda.slice(2); else { const [a, b] = R.squadreProposte(pr); pr.stampede.squadre = [[b[0], ...a.slice(1)], [a[0], ...b.slice(1)]]; }
    S.salvataVista = null; S.rifai(); const dopo = adesso(); assert.notEqual(dopo, prima);
    casella(S, 1).azione(); assert.equal(adesso(), dopo, 'leggere non cambia niente'); assert.equal(p.salvati, 1);
    casella(S, 'adesso').azione(); premi(S, 'corpo', v('usa')); assert.equal(adesso(), prima, quale); assert.equal(p.salvati, 2); assert.equal(S.salvataVista, 1);
  }
});
test('sovrascrivere ed eliminare chiedono un secondo tocco, e guardando altro la domanda non vale più', () => {
  const S = pagina('storia', 'it', undefined, { prepara: riempi }), pr = S.partita.progressi, v = k => S.sv(k), prima = JSON.stringify(pr.salvate);
  for (const cosa of ['sovrascrivi', 'elimina']) {
    casella(S, 2).azione(); premi(S, 'cornice', v(cosa)); assert.equal(JSON.stringify(pr.salvate), prima); assert.ok(testi(S).includes(v('conferma')));
    casella(S, 3).azione(); assert.ok(!testi(S).includes(v('conferma'))); casella(S, 2).azione(); assert.ok(!testi(S).includes(v('conferma')));
    premi(S, 'cornice', v(cosa)); S.apriParte(0); S.apriParte(3); assert.ok(!testi(S).includes(v('conferma')), 'nemmeno cambiando parte');
  }
  casella(S, 2).azione(); premi(S, 'cornice', v('sovrascrivi')); premi(S, 'cornice', v('conferma')); assert.equal(R.salvataInCampo(pr, 'storia'), 1); assert.equal(S.salvataVista, 2);
  premi(S, 'cornice', v('elimina')); premi(S, 'cornice', v('conferma')); assert.deepEqual(pr.salvate.storia.map(s => s.numero), [1, 3]);
});
test('elenco pieno: si dice, e si può solo sovrascrivere o eliminare', () => {
  const S = pagina('storia', 'it', undefined, { prepara: (S, p, pr) => { R.salvaSquadra(pr, 'storia'); const [s] = pr.salvate.storia; while (pr.salvate.storia.length < massimo) pr.salvate.storia.push({ ...copia(s), numero: pr.salvate.storia.length + 1 }); R.lasciaRecluta(pr, R.squadra(pr)[2]); } });
  assert.equal(S.salvataVista, 'adesso'); assert.ok(testi(S).includes(S.sv('pieno')) && testi(S).includes(S.sv('pienoTesto', { numero: massimo }))); assert.equal(S.prendiUlti, null); assert.ok(!S.corpo.pulsanti.some(b => b.t === S.sv('salva')));
});
test('una che non può andare in campo non ha il pulsante, e si legge perché', () => {
  const S = pagina('storia', 'it', undefined, { prepara: (S, p, pr) => { R.salvaSquadra(pr, 'storia'); const via = R.squadra(pr)[2]; S.via = via; R.lasciaRecluta(pr, via); pr.reclute = pr.reclute.filter(id => id !== via); } });
  casella(S, 1).azione(); assert.ok(testi(S).includes(S.sv('manca.assenti', { chi: S.partita.nomeEroe(S.via) }))); assert.ok(testi(S).includes(S.sv('nonVa'))); assert.equal(S.prendiUlti, null); assert.ok(!S.corpo.pulsanti.some(b => b.t === S.sv('usa')));
});
test('da tastiera: N, R e X, solo nelle Salvate, e la lettera non finisce nel campo', () => {
  const S = pagina('storia', 'it', undefined, { prepara: riempi }), pr = S.partita.progressi; let campo = null, fermata = 0;
  S.scrivi = (c, valore, predefinito, fatto) => { campo = { c, valore, predefinito }; fatto('Boss'); };
  const e = key => ({ key, preventDefault() { fermata++; } });
  S.tastoSalvate(e('n')); assert.equal(campo, null, 'quella di adesso non ha un nome');
  casella(S, 2).azione(); S.tastoSalvate(e('N')); assert.deepEqual([campo.valore, campo.predefinito, campo.c.fermo, fermata], ['', 'Squadra 2', true, 1]); assert.equal(pr.salvate.storia[1].nome, 'Boss'); assert.ok(testi(S).includes('Boss'));
  S.tastoSalvate(e('x')); S.tastoSalvate(e('x')); assert.equal(pr.salvate.storia.length, 2);
  S.parte = 'membri'; S.rifai(); assert.equal(S.tastiSalvate, null); S.tastoSalvate(e('x')); assert.equal(pr.salvate.storia.length, 2);
});
test('le quattro parti stanno in alto in ogni formato, con almeno 8 punti di margine', () => {
  for (const lingua of Object.keys(TESTI)) for (const formato of FORMATI) {
    const S = pagina('storia', lingua, formato), parti = S.cornice.tocchi.filter(t => 'aperta' in t && t.y > 37); assert.equal(parti.length, 4);
    parti.forEach((t, i) => { const q = S.cornice.scritte.find(q => dentro(q, t)); assert.ok(q.x >= t.x + 8 - 1 && q.x + q.l <= t.x + t.l - 7, `${formato} ${q.t}`); if (i) assert.ok(t.x >= parti[i - 1].x + parti[i - 1].l + 4); assert.ok(t.x + t.l <= formato[0] - 8); });
  }
});
test('con il controller: la conferma sulla casella la mette in campo, e il cursore resta lì', () => {
  const sorgente = fs.readFileSync(path.join(__dirname, '../grafica/controller.js'), 'utf8'), S = pagina('storia', 'it', undefined, { prepara: riempi }), pr = S.partita.progressi;
  const io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {} }, () => {}, () => ({ matches: false, addEventListener() {} }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); Object.assign(S, { disegnaCursore() {}, vaiA() {} }); S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(io, { partita: S.partita, fuoco: null, attivo: false }); Object.defineProperty(finto, 'fuoco', { configurable: true, get: () => io.fuoco, set: v => { io.fuoco = v; } });
  S.rifai(); io.premi('conferma'); assert.equal(io.scelta().t.elenco[1], 'adesso');
  io.vaiSu(io.voci().find(v => v.t.elenco?.[1] === 1)); assert.equal(S.salvataVista, 1); io.premi('conferma');
  assert.equal(R.salvataInCampo(pr, 'storia'), 0); assert.equal(io.scelta().t.elenco[1], 1);
  Object.defineProperty(finto, 'fuoco', { configurable: true, writable: true, value: null });
});
