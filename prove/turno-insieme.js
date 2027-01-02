// Il turno in due: da quando chi era stato rapito è tornato John e Jane agiscono in un turno solo. Le regole sono in REGOLE, "Il turno in due". node --test prove/turno-insieme.js
const test = require('node:test'), assert = require('node:assert/strict');
const carica = require('./carica'), { DATI, creaRegole } = carica({ animali: true });
const R = creaRegole(DATI), D = R.dati, G = DATI.generali, ZONE = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), DUE = ['lui', 'lei'], STORIA = Object.keys(DATI.personaggi), GILDA = Object.keys(DATI.gilda.personaggi), SVELTO = G.turnoUnico.velocita;
const copia = x => JSON.parse(JSON.stringify(x)), altro = id => DUE.find(x => x !== id), circa = (a, b, detto) => assert.ok(Math.abs(a - b) < 1e-6, `${detto || ''}: ${a} contro ${b}`);

// Chi ha finito tutto. libero: chi era stato rapito è già tornato
function partita({ libero = true, guida = 'lui', compagni = ['chierica', 'pietra', 'gladiatrice'], gilda = false } = {}) {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  Object.assign(p, { oro: 1e8, quest: 2, guida, liberato: libero ? altro(guida) : null, reclute: STORIA.filter(id => !DUE.includes(id)) }); p.stampede.vinte = 1;
  for (const id of STORIA) { p.livelli[id] = 35; p.tempra[id] = D.forgia.livelli.length; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(35); }
  for (const id in D.gear) if (D.gear[id].iniziale) p.gear[id] = R.livelloMassimo(p, id);
  p.nodi = Object.keys(D.nodi); p.tratti = Object.keys(D.tratti);
  carica.tutteLeUlti(R, p);
  for (const id of compagni) assert.ok(R.scegliRecluta(p, id), id);
  if (!gilda) return p;
  p.gilda = [...GILDA]; p.quest = 3;
  return carica.gildaCresciuta(R, p);
}
// Le stesse regole, ma gli scheletri fanno solo quelle mosse
const conMosse = mosse => { const dati = copia(DATI); Object.assign(dati.nemici.scheletro, { schema: mosse }); return creaRegole(dati); };
// Uno scontro con dei nemici che reggono tutto e che, se non glielo si chiede, non arrivano mai al loro turno. Niente nodi né tratti: qui si contano i turni
function campo({ regole = R, quanti = 1, ulti = 'fuocoIncrociato', nodi = [], proprie = {}, ...come } = {}) {
  const p = Object.assign(partita(come), { nodi, tratti: [], ulti, proprie }), s = regole.nuovaRun(7, p, false, 'cripta'), modello = s.nemici.find(n => n.tipo === 'scheletro') || Object.assign(s.nemici[0], { tipo: 'scheletro' });
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, pv: 1e8, pvMax: 1e8, scudo: 0, attacco: 100, turni: 0, provoca: 0, mira: 'lui', attesa: 1e6 }));
  for (const e of s.eroi) if (!DUE.includes(e.id)) e.attesa = 1e5;    // in fila restano i due, se non serve qualcun altro
  return { s, p, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const base = id => D.personaggi[id].skill[0], cade = (s, e, regole = R) => { regole.ferisci(s, e, 1e9, []); assert.equal(e.pv, 0); };
// Fino al prossimo turno di qualcuno del party
function alTurno(s, regole = R) { const ev = []; for (let i = 0; i < 50 && s.fase === 'avanza'; i++) ev.push(...regole.avanza(s)); assert.equal(s.fase, 'azione'); return ev; }
const colpisce = (s, id = s.attore, regole = R) => { const ev = regole.esegui(s, base(id), s.nemici.find(n => n.pv > 0).id); assert.ok(ev, id); return ev; };
const giro = e => R.intervallo(e), turniIn = ev => ev.filter(e => e.tipo === 'turno').map(e => e.id);
// Un passo di una run giocata da Auto
function passo(s, { parata = 'blocco' } = {}) {
  switch (s.fase) {
    case 'buff': assert.ok(R.scegliBuff(s, s.offerta[(s.seme >>> 3) % s.offerta.length])); return [];
    case 'percorso': assert.ok(R.scegliStrada(s, 0)); return [];
    case 'riposo': R.riposa(s, 'cura'); return [];
    case 'bivio': R.rilancia(s); return [];
    case 'paga': return R.scegliPaga(s, R.pagaAutomatica(s));
    case 'lato': return R.scegliLato(s, s.seme & 1);
    case 'dimentica': assert.ok(R.dimentica(s, R.daDimenticare(s)[0], s.eroi.at(-1).id)); return [];
    case 'parata': return R.risolviParata(s, parata);
    case 'schieramento': assert.ok(s.stampede ? R.entraOndata(s) : R.entraMeta(s) !== false); return [];
  }
  const u = R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (s.fase === 'avanza') return R.avanza(s);
  if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s));
  const { skill, bersaglio } = R.sceltaAutomatica(s), ev = R.esegui(s, skill, bersaglio);
  assert.ok(ev, `${s.attore} non può usare ${skill}`);
  return ev;
}

// --- Il passo ---
for (const guida of DUE) test(`con ${guida} come guida vanno tutti e due al suo passo, più svelto della metà, e tutto il resto non cambia`, () => {
  assert.equal(SVELTO, 1.5);
  const prima = campo({ guida, libero: false }).s, dopo = campo({ guida }).s;
  const passo = Math.round(prima.eroi.find(e => e.id === guida).velocita * 1.5);
  for (const [i, e] of dopo.eroi.entries()) {
    const era = prima.eroi[i];
    assert.equal(e.velocita, DUE.includes(e.id) ? passo : era.velocita, e.id);
    for (const k of ['pvMax', 'attacco', 'critico', 'critDanno', 'energiaMassima', 'ulti']) assert.equal(e[k], era[k], `${e.id} ${k}`);
  }
  assert.equal(prima.turnoUnico, null); assert.deepEqual(R.inUno(prima), []); assert.deepEqual(R.inUno(dopo).map(e => e.id), DUE);
});
test('prima della liberazione restano due turni, e nessuno dei due può agire al posto dell\'altro', () => {
  const { s } = campo({ libero: false }), visti = new Set(R.prossimeAzioni(s, 12));
  for (const id of DUE) { assert.ok(visti.has(id), id); assert.equal(R.inBarra(s, id), id); }
  alTurno(s);
  assert.equal(R.cambioAttore(s), null); assert.equal(R.cambiaAttore(s), null);
  const com = copia(s); assert.equal(R.esegui(s, base(altro(s.attore)), 'p0'), null); assert.deepEqual(copia(s), com);
});
for (const guida of DUE) test(`una voce sola in fila e nella barra, quella di ${guida}: un turno ogni giro, chiunque dei due agisca`, () => {
  const { s, [guida]: g } = campo({ guida }), via = altro(guida), quando = [];
  assert.equal(R.titolare(s).id, guida); assert.deepEqual(DUE.map(id => R.inBarra(s, id)), [guida, guida]);
  for (let i = 0; i < 9; i++) {
    assert.ok(!R.prossimeAzioni(s, 20).includes(via)); assert.ok(!R.barraTurni(s).some(t => t.id === via));
    const ev = alTurno(s); quando.push(s.tempo);
    assert.deepEqual(turniIn(ev), [guida]); assert.equal(s.attore, guida);
    colpisce(s, i % 3 ? via : guida);
    assert.equal(R.barraTurni(s)[0].id, guida); circa(R.barraTurni(s)[0].tra, giro(g), 'la prossima attesa');
    circa(s.eroi[0].attesa, s.eroi[1].attesa, 'aspettano insieme');
  }
  quando.forEach((t, i) => circa(t, giro(g) * (i + 1), `turno ${i + 1}`));
});

// --- Chi dei due ---
test('si cambia avanti e indietro quante volte si vuole, senza spendere niente', () => {
  const { s, lui, lei } = campo(); alTurno(s);
  const com = copia(s);
  assert.equal(R.cambioAttore(s), 'lei');
  assert.deepEqual(R.cambiaAttore(s), [{ tipo: 'cambiaAttore', id: 'lei', da: 'lui' }]);
  assert.deepEqual(copia(s), { ...com, attore: 'lei' }, 'cambia solo chi agisce');
  assert.equal(R.blocco(s, base('lui')), 'turno'); assert.equal(R.blocco(s, base('lei')), null);
  assert.equal(R.barraTurni(s)[0].id, 'lei'); assert.ok(R.barraTurni(s).slice(1).every(t => t.id === 'lui'));
  for (let i = 0; i < 5; i++) assert.ok(R.cambiaAttore(s));
  assert.deepEqual(copia(s), com);
  colpisce(s); assert.equal(s.fase, 'avanza'); assert.equal(R.cambioAttore(s), null); assert.equal(R.cambiaAttore(s), null, 'solo nel loro turno');
  assert.equal(lui.ultima, base('lui')); assert.equal(lei.ultima, '');
});
test('nel turno di un compagno, o se l\'altro è a terra, non si cambia', () => {
  const { s, chierica, lei } = campo(); chierica.attesa = 0;
  alTurno(s); assert.equal(s.attore, 'chierica'); assert.equal(R.cambiaAttore(s), null); colpisce(s, 'chierica');
  cade(s, lei); alTurno(s); assert.equal(s.attore, 'lui'); assert.equal(R.cambioAttore(s), null); assert.equal(R.cambiaAttore(s), null);
  const com = copia(s); assert.equal(R.esegui(s, base('lei'), 'p0'), null); assert.deepEqual(copia(s), com);
});
test('la mossa dell\'altro si usa anche senza cambiare prima, e se non si può resta tutto com\'era', () => {
  const { s, lui, lei } = campo(), costosa = D.personaggi.lei.skill.find(k => D.skill[k].costo > 0); alTurno(s);
  s.punti = 0;
  let com = copia(s);
  assert.equal(R.esegui(s, costosa, 'p0'), null, 'senza punti'); assert.deepEqual(copia(s), com);
  assert.equal(R.esegui(s, base('lei'), 'nessuno'), null, 'un bersaglio che non c\'è'); assert.deepEqual(copia(s), com);
  assert.equal(R.esegui(s, base('chierica'), 'p0'), null, 'non è una mossa loro'); assert.deepEqual(copia(s), com);
  s.punti = D.skill[costosa].costo + 1;
  com = copia(s);
  const ev = R.esegui(s, costosa, 'p0');
  assert.deepEqual(ev[0], { tipo: 'cambiaAttore', id: 'lei', da: 'lui' }); assert.deepEqual([ev[1].tipo, ev[1].id, ev[1].skill], ['azione', 'lei', costosa]);
  assert.equal(s.punti, com.punti - D.skill[costosa].costo); assert.equal(lei.ultima, costosa); assert.equal(lui.ultima, ''); assert.equal(s.fase, 'avanza');
  circa(lui.attesa, giro(lui)); circa(lei.attesa, giro(lui));
});
test('con le carte coperte si cambia solo prima di girarne una, e le carte sono quelle di chi agisce', () => {
  const { s } = campo(); s.carte = { turni: 2, scambi: 3, nascosti: [], mazzo: null };
  alTurno(s);
  const sue = id => [...R.mosseEroe(s.eroi.find(e => e.id === id))].sort();
  assert.deepEqual([...s.carte.mazzo.ordine].sort(), sue('lui'));
  assert.equal(R.esegui(s, base('lei'), 'p0'), null, 'coperte, si passa dalle carte');
  const ev = R.cambiaAttore(s); assert.deepEqual(ev.map(e => [e.tipo, e.id]), [['cambiaAttore', 'lei'], ['mescola', 'lei']]);
  assert.deepEqual([...s.carte.mazzo.ordine].sort(), sue('lei')); assert.equal(s.carte.turni, 2, 'non è passato nessun turno');
  R.cambiaAttore(s); assert.equal(s.attore, 'lui'); R.cambiaAttore(s);
  assert.ok(R.giraCarta(s, s.carte.mazzo.ordine.indexOf(base('lei'))));
  assert.equal(R.cambioAttore(s), null); assert.equal(R.cambiaAttore(s), null);
  const com = copia(s); assert.equal(R.esegui(s, base('lui'), 'p0'), null); assert.deepEqual(copia(s), com);
  colpisce(s); assert.equal(s.carte.turni, 1);
});

// --- Chi sposta il turno ---
// Il nemico agisce subito, con quella mossa e su quel bersaglio. Restituisce quanto mancava al turno dei due, e quanto manca dopo
function dopoMossa(mossa, mira, prepara = () => {}) {
  const regole = conMosse([mossa]), x = campo({ regole }), { s, n } = x;
  for (const e of s.eroi) Object.assign(e, { pv: 1e6, pvMax: 1e6 });
  prepara(x); Object.assign(n, { attesa: 0, mira });
  const { tra } = regole.barraTurni(s).find(t => t.id === 'lui'), ev = regole.avanza(s);
  assert.equal(s.fase, 'avanza'); n.attesa = 1e6;    // una volta sola
  return { ...x, regole, ev, prima: tra, dopo: regole.barraTurni(s).find(t => t.id === 'lui').tra };
}
test('un ritardo su uno dei due ritarda tutti e due, e uno su tutti e due conta una volta sola', () => {
  const solo = D.azioniNemici.pallaNeve.ritarda, tutti = D.azioniNemici.gelata.ritarda;
  for (const mira of DUE) { const { s, regole, prima, dopo } = dopoMossa('pallaNeve', mira); circa(dopo - prima, solo, mira); regole.avanza(s); circa(s.tempo, dopo, 'arriva davvero allora'); assert.equal(s.attore, 'lui'); }
  const { s, regole, prima, dopo } = dopoMossa('gelata', 'lui'); circa(dopo - prima, tutti); regole.avanza(s); circa(s.tempo, dopo);
});
test('rallentato uno solo o tutti e due, il turno si allunga una volta, per i turni giusti, e la cura di uno li libera tutti e due', () => {
  const lungo = 1 + G.debuff.lento;
  for (const [mossa, mira] of [['stretta', 'lui'], ['stretta', 'lei'], ['gorgo', 'lui']]) {
    const { s, regole, prima, dopo, lui } = dopoMossa(mossa, mira), turni = D.azioniNemici[mossa].lento, passo = prima;
    circa(dopo, prima * lungo, mossa);
    const quando = [];
    for (let i = 0; i < 4; i++) { alTurno(s, regole); quando.push(s.tempo); colpisce(s, i % 2 ? 'lei' : 'lui', regole); }
    quando.reduce((da, t, i) => { circa(t - da, i < turni ? passo * lungo : passo, `${mossa} su ${mira}, turno ${i + 1}`); return t; }, 0);
    assert.equal(lui.lento, 0);
  }
  for (const [preso, curato] of [['lui', 'lui'], ['lui', 'lei'], ['lei', 'lui']]) {
    const { s, regole, prima, chierica, n, ...x } = dopoMossa('stretta', preso);
    n.attesa = 1e6; chierica.attesa = 0; x[curato].pv = 100; s.punti = 5;
    alTurno(s, regole); assert.ok(regole.esegui(s, 'cura', curato)); regole.avanza(s);
    assert.deepEqual([x.lui.lento, x.lei.lento], [0, 0], `${preso} preso, ${curato} curato`); circa(s.tempo, prima);
  }
});
test('un anticipo a uno dei due anticipa tutti e due, una volta sola', () => {
  const nodo = 'primaTu', quanto = D.nodi[nodo].anticipa;
  for (const aiutato of DUE) {
    const { s, lui, lei, chierica } = campo({ nodi: [nodo] }); chierica.attesa = 0; s.punti = 5; alTurno(s);
    const previsto = R.spostamentiPrevisti(s, 'benedizione', s.eroi.find(e => e.id === aiutato)); assert.ok(previsto.some(x => x.id === aiutato));
    const ev = R.esegui(s, 'benedizione', aiutato), ferma = ev.find(e => e.tipo === 'anticipo'); assert.ok(ferma);
    const manca = giro(lui) * (1 - quanto); circa(ferma.turni.find(t => t.id === 'lui').tra, manca, 'quello che si legge'); circa(R.barraTurni(s)[0].tra, manca);
    R.avanza(s); circa(s.tempo, manca); circa(lui.attesa, 0); circa(lei.attesa, 0);
  }
});
test('una ulti che dà un turno subito a tutti e due sono due turni in più, e la barra lo dice', () => {
  for (const nelTurno of [true, false]) {
    const { s, lui, lei, chierica } = campo({ ulti: 'adesso' }); s.energia = 1000;
    if (nelTurno) alTurno(s); else { chierica.attesa = giro(lui) / 2; alTurno(s); colpisce(s, 'chierica'); chierica.attesa = 1e5; }
    const da = s.tempo; assert.ok(R.lanciaUlti(s, 'adesso')); s.energia = 1000; assert.equal(R.bloccoUlti(s, 'adesso'), 'attivo');
    const attesi = [...(nelTurno ? [0] : []), 0, 0, 1, 2].map(k => k * giro(lui)), letti = R.barraTurni(s).map(t => t.tra).slice(0, attesi.length), veri = [];
    for (let i = 0; i < attesi.length; i++) { alTurno(s); veri.push(s.tempo - da); colpisce(s, i % 2 ? 'lui' : 'lei'); }
    attesi.forEach((t, i) => { circa(veri[i], t, `turno ${i}`); circa(letti[i], t, `letto ${i}`); });
    assert.deepEqual([lui.ancora, lei.ancora], [0, 0]);
  }
});

// --- Uno cade ---
for (const guida of DUE) test(`con ${guida} come guida: chi cade fuori dal suo turno lascia l'altro a continuare allo stesso passo, e quando si rialza rientra nello stesso turno`, () => {
  for (const chi of DUE) for (const come of ['azione', 'avanza']) {
    const x = campo({ guida, proprie: { chierica: 'alba' } }), { s, chierica } = x, resta = altro(chi), passo = giro(x.lui);
    alTurno(s); colpisce(s); s.tempo = 0;
    cade(s, x[chi]);
    assert.equal(R.titolare(s).id, resta); assert.equal(R.inBarra(s, resta), resta); assert.equal(R.barraTurni(s)[0].id, resta); circa(R.barraTurni(s)[0].tra, passo);
    for (let i = 1; i <= 2; i++) { const ev = alTurno(s); assert.deepEqual(turniIn(ev), [resta]); circa(s.tempo, passo * i, `da solo, turno ${i}`); assert.equal(R.cambioAttore(s), null); colpisce(s); }
    if (come === 'azione') { chierica.attesa = passo / 2; alTurno(s); assert.equal(s.attore, 'chierica'); } else assert.equal(s.fase, 'avanza');
    chierica.energia = chierica.energiaMassima; assert.ok(R.lanciaUlti(s, 'alba'), R.bloccoUlti(s, 'alba')); assert.ok(x[chi].pv > 0);
    if (come === 'azione') { colpisce(s, 'chierica'); chierica.attesa = 1e5; }
    const ev = alTurno(s); assert.deepEqual(turniIn(ev), [guida]); circa(s.tempo, passo * 3, 'non perdono e non guadagnano tempo');
    assert.equal(R.cambioAttore(s), altro(guida)); colpisce(s, chi); circa(R.barraTurni(s)[0].tra, passo);
  }
});
test('chi cade e si rialza prima che passi un altro turno non sposta l\'altro', () => {
  for (const chi of DUE) {
    const x = campo({ proprie: { chierica: 'alba' } }), { s, chierica } = x; alTurno(s); colpisce(s);
    chierica.attesa = giro(x.lui) / 2; alTurno(s); cade(s, x[chi]); chierica.energia = chierica.energiaMassima; assert.ok(R.lanciaUlti(s, 'alba')); colpisce(s, 'chierica'); chierica.attesa = 1e5;
    const da = s.tempo; alTurno(s); circa(s.tempo - da, giro(x.lui) / 2, chi);
  }
});
test('caduti tutti e due la squadra continua, il salvataggio si legge, e chi si rialza aspetta un turno intero', () => {
  const x = campo({ proprie: { chierica: 'alba' } }), { s, p, chierica } = x; chierica.attesa = giro(chierica);
  for (const id of DUE) cade(s, x[id]);
  assert.equal(R.titolare(s), null);
  for (let i = 0; i < 5; i++) { alTurno(s); assert.equal(s.attore, 'chierica'); assert.ok(!R.barraTurni(s).some(t => DUE.includes(t.id))); colpisce(s, 'chierica'); assert.ok(s.turnoUnico.attesa >= 0); }
  alTurno(s); chierica.energia = chierica.energiaMassima; assert.ok(R.lanciaUlti(s, 'alba')); const da = s.tempo; colpisce(s, 'chierica'); chierica.attesa = 1e5;
  alTurno(s); assert.equal(s.attore, 'lui'); circa(s.tempo - da, giro(x.lui)); assert.equal(R.cambioAttore(s), 'lei');
});
test('se il cerone fa cadere uno dei due all\'inizio del turno, lo gioca l\'altro; se cadono tutti e due il turno è perso', () => {
  for (const chi of DUE) for (const guida of DUE) {
    const x = campo({ guida }), { s } = x, resta = altro(chi); Object.assign(x[chi], { cerone: 5, pv: 1 }); x[resta].cerone = 3; const pieno = x[resta].pv;
    const ev = R.avanza(s); assert.equal(x[chi].pv, 0); assert.deepEqual([s.fase, s.attore], ['azione', resta]);
    assert.deepEqual(turniIn(ev), [guida], 'il turno si annuncia una volta sola'); assert.equal(ev.filter(e => e.tipo === 'cambiaAttore').length, +(chi === guida));
    assert.equal(x[resta].cerone, 2); assert.ok(x[resta].pv < pieno, 'il suo cerone lo paga anche l\'altro');
    colpisce(s); circa(R.barraTurni(s)[0].tra, giro(x[resta])); assert.equal(R.barraTurni(s)[0].id, resta);
  }
  const { s, lui, lei } = campo(); for (const e of [lui, lei]) Object.assign(e, { cerone: 5, pv: 1 });
  R.avanza(s); assert.deepEqual([lui.pv, lei.pv, s.fase, s.attore], [0, 0, 'avanza', null]);
});
test('un contrattacco che fa cadere chi sta agendo dopo una ulti lascia il turno all\'altro', () => {
  for (const chi of DUE) {
    const x = campo(), { s, n } = x; alTurno(s); if (s.attore !== chi) R.cambiaAttore(s);
    s.energia = 1000; Object.assign(n, { posa: 1, marchiato: 1 }); x[chi].pv = 1; x[chi].scudo = 0; assert.ok(R.lanciaUlti(s, 'fuocoIncrociato', n.id)); assert.equal(s.fase, 'parata');
    x.lui.guardia = 0; const ev = R.risolviParata(s, 'fallita'); assert.equal(x[chi].pv, 0);
    assert.deepEqual([s.fase, s.attore], ['azione', altro(chi)]); assert.ok(ev.some(e => e.tipo === 'cambiaAttore' && e.id === altro(chi) && e.da === chi));
    const da = s.tempo; colpisce(s); alTurno(s); assert.equal(s.attore, altro(chi)); circa(s.tempo - da, giro(x[altro(chi)]));
  }
});
test('Seconda chiamata: chi non stava agendo dà ai due un turno in più, come prima della liberazione', () => {
  assert.ok(DATI.buff.chiamata);
  const { s, n, lui } = campo(); s.buff.push('chiamata'); alTurno(s); s.energia = 1000; Object.assign(n, { posa: 1, marchiato: 1 });
  assert.ok(R.lanciaUlti(s, 'fuocoIncrociato', n.id)); R.risolviParata(s, 'perfetta');
  const da = s.tempo, letto = R.barraTurni(s).slice(0, 3).map(t => t.tra); [0, 0, giro(lui)].forEach((t, i) => circa(letto[i], t));
  colpisce(s); alTurno(s); circa(s.tempo, da); colpisce(s, 'lei'); alTurno(s); circa(s.tempo - da, giro(lui));
});

// --- Presi, promesse ---
test('se uno dei due viene preso l\'altro continua, e liberato rientra nello stesso turno', () => {
  for (const chi of DUE) {
    const regole = conMosse(['prende', 'attacco']), x = campo({ regole }), { s, n } = x, resta = altro(chi), passo = giro(x.lui);
    alTurno(s, regole); colpisce(s, 'lui', regole); s.tempo = 0; Object.assign(n, { attesa: 0, mira: chi }); regole.avanza(s); n.attesa = 1e6;
    assert.equal(x[chi].preso, 1); const u = s.nemici.find(y => y.chi === chi); assert.equal(u.velocita, s.turnoUnico.passo[chi], 'da preso va al passo che ha da solo'); u.attesa = 1e6;
    assert.equal(regole.barraTurni(s)[0].id, resta); alTurno(s, regole); circa(s.tempo, passo); assert.equal(regole.cambioAttore(s), null);
    regole.ferisci(s, u, 1e9, []); assert.equal(x[chi].preso, 0); assert.equal(regole.cambioAttore(s), chi, 'è di nuovo in campo');
    colpisce(s, resta, regole); const ev = alTurno(s, regole); circa(s.tempo, passo * 2); assert.deepEqual(turniIn(ev), ['lui']); assert.equal(regole.cambioAttore(s), 'lei');
  }
});
test('Promessa da bambini: da soli si va avanti con lo stesso turno, e chi torna dalla panchina rientra con la guida', () => {
  for (const guida of DUE) {
    const x = campo({ guida, ulti: 'promessa' }), { s } = x, g = x[guida], via = x[altro(guida)], passo = g.velocita, da = s.turnoUnico.passo[via.id]; alTurno(s); s.energia = 1000;
    assert.ok(R.cambiaAttore(s)); assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno'); R.cambiaAttore(s);
    assert.ok(R.lanciaUlti(s, 'promessa', null)); assert.equal(R.cambioAttore(s), null, 'l\'altro è in panchina');
    assert.equal(g.velocita, passo + Math.round(da * D.ulti.promessa.somma), 'si somma la velocità che l\'altro avrebbe da solo');
    for (let i = 0; i < D.ulti.promessa.unisce; i++) { assert.equal(s.attore, guida); assert.ok(via.panca); colpisce(s); if (i < D.ulti.promessa.unisce - 1) alTurno(s); }
    assert.equal(g.unione, null); assert.equal(via.panca, 0); assert.equal(g.velocita, passo); assert.equal(via.velocita, passo);
    const quando = s.tempo, manca = R.barraTurni(s)[0].tra; assert.ok(!R.prossimeAzioni(s, 10).includes(via.id));
    alTurno(s); circa(s.tempo - quando, manca); assert.equal(R.cambioAttore(s), via.id); colpisce(s, via.id); circa(R.barraTurni(s)[0].tra, giro(g));
  }
});
test('se la guida cade durante la promessa, l\'altro torna dalla panchina e aspetta un turno intero, non due', () => {
  for (const come of ['fuori', 'cerone', 'contro']) {
    const x = campo({ ulti: 'promessa' }), { s, n, lui, lei } = x; alTurno(s); s.energia = 1000; assert.ok(R.lanciaUlti(s, 'promessa', null));
    if (come !== 'contro') colpisce(s);
    if (come === 'fuori') { cade(s, lui); const da = s.tempo; alTurno(s); assert.equal(s.attore, 'lei'); circa(s.tempo - da, giro(lei)); }
    if (come === 'cerone') { Object.assign(lui, { cerone: 5, pv: 1 }); R.avanza(s); }
    if (come === 'contro') { n.posa = 1; lui.pv = 1; lui.guardia = 0; colpisce(s); if (s.fase === 'parata') R.risolviParata(s, 'fallita'); }
    assert.equal(lui.pv, 0); assert.ok(lei.pv > 0 && !lei.panca, come);
    if (s.fase === 'azione') { assert.equal(s.attore, 'lei'); colpisce(s); }
    const da = s.tempo; alTurno(s); assert.equal(s.attore, 'lei'); circa(s.tempo - da, giro(lei), come);
  }
});

// --- Inizio e fine turno, per tutti e due ---
test('all\'inizio e alla fine del turno succede quello che deve a tutti e due, chiunque agisca', () => {
  for (const guida of DUE) for (const agisce of DUE) {
    const { s, lui, lei } = campo({ guida }), pieno = lui.guardia; assert.ok(pieno > 0);
    lui.guardia = 0; for (const e of [lui, lei]) Object.assign(e, { sconforto: 2, ispirato: 2, slancio: 0.2, provoca: 1 });
    alTurno(s); assert.equal(lui.guardia, pieno, 'la Guardia si ricarica anche nel turno di Jane'); assert.deepEqual([lui.provoca, lei.provoca], [0, 0]);
    colpisce(s, agisce); for (const e of [lui, lei]) assert.deepEqual([e.sconforto, e.ispirato], [1, 1], `${e.id}, agisce ${agisce}`);
  }
});
test('un incoraggiamento lanciato nel loro turno dura gli stessi turni per tutti e due: quello in cui si lancia non conta', () => {
  const { s, cartomante, lui, lei } = campo({ compagni: ['chierica', 'pietra', 'cartomante'], proprie: { cartomante: 'arcani' } }); alTurno(s);
  cartomante.energia = cartomante.energiaMassima; assert.ok(R.lanciaUlti(s, 'arcani'), R.bloccoUlti(s, 'arcani')); colpisce(s);
  assert.deepEqual([lui.ispirato, lei.ispirato], [D.ulti.arcani.turni, D.ulti.arcani.turni]);
});

// --- Quello che si legge è quello che succede ---
const tolto = (ev, s) => ev.reduce((t, e) => (e.tipo === 'danno' && s.eroi.some(x => x.id === e.id) ? { ...t, [e.id]: (t[e.id] || 0) + e.valore + (e.assorbito || 0) } : t), {});
test('le previsioni contano il turno in due: Guardia, ritardi e turno dopo sono quelli veri', () => {
  // Due nemici: il primo sposta uno dei due, il secondo colpisce quando il loro turno non è ancora arrivato, o è già arrivato
  for (const [mossa, mira] of [['pallaNeve', 'lui'], ['pallaNeve', 'lei'], ['stretta', 'lei'], ['attacco', 'lei']]) for (const guida of DUE) for (const quando of [-10, 10]) {
    const regole = conMosse([mossa, 'attacco']), { s, lui, lei } = campo({ regole, guida, quanti: 2 }), [a, b] = s.nemici; b.turni = 1;
    alTurno(s, regole); colpisce(s, guida, regole);
    for (const e of s.eroi) Object.assign(e, { pv: 1e6, pvMax: 1e6 });
    lui.guardia = 0; Object.assign(a, { mira, attesa: 1 }); Object.assign(b, { mira: 'lei', attesa: lui.attesa + quando });
    const prev = regole.previsioni(s), veri = {};
    for (let i = 0; i < 9 && !veri[b.id]; i++) { const fa = s.fase === 'avanza' ? regole.avanza(s) : colpisce(s, guida, regole), [chi] = turniIn(fa); if (prev[chi]) veri[chi] = tolto(fa, s); }
    for (const n of [a, b]) for (const c of prev[n.id].colpi) assert.ok(Math.abs(c.danno + c.assorbito - (veri[n.id][c.id] || 0)) <= 1, `${mossa} su ${mira}, guida ${guida}, ${quando}, ${n.id}: previsto ${c.id} ${c.danno + c.assorbito}, vero ${JSON.stringify(veri[n.id])}`);
  }
});
test('in molte partite chi agisce dopo, quando e quanto fa male è quello che si leggeva, e i salvataggi si riprendono', () => {
  let turni = 0, colpi = 0, letti = 0;
  for (const [i, zona] of ZONE.entries()) for (const seme of [31 + i]) {
    const p = partita({ guida: DUE[seme % 2], gilda: true }), s = R.iniziaRun(p, seme, false, zona); assert.ok(s, zona);
    for (let k = 0; k < 6000 && R.inCorso(s); k++) {
      const legge = s.fase === 'avanza' && !R.ultiAutomatica(s);
      if (k % 80 === 7) { letti++; R.incassa(p, s); const testo = R.scriviSalvataggio(p, {}, s), { run } = R.leggiSalvataggio(testo); assert.ok(run, `${zona} ${seme}: non si riprende al piano ${s.piano}, ${s.fase}, ${JSON.stringify(s.turnoUnico)}`); assert.deepEqual(copia(run), copia(s)); }
      if (!legge) { passo(s); continue; }
      const { tempo, piano } = s, [primo] = R.barraTurni(s), previste = s.nemici.some(n => n.id === primo.id) ? R.previsioni(s) : {}, ev = R.avanza(s), [chi] = turniIn(ev), n = previste[chi];
      if (!chi) continue;
      turni++; assert.equal(chi, primo.id, `${zona} ${seme}`);
      if (['azione', 'parata'].includes(s.fase)) circa(s.tempo - tempo, primo.tra, `${zona} ${seme} ${chi}`);
      if (n?.tipo !== 'colpo' || n.nascosta || n.radici || n.interessi) continue;   // radici e interessi si leggono a parte
      if (s.fase === 'parata') ev.push(...R.risolviParata(s, 'fallita'));
      if (!ev.some(e => e.tipo === 'azioneNemico')) continue;   // è caduto prima, per il fuoco o per altro
      const veri = tolto(ev, s);
      for (const c of n.colpi) { colpi++; assert.ok(Math.abs(c.danno + c.assorbito - (veri[c.id] || 0)) <= 2, `${zona} ${seme}, piano ${piano}: ${n.azione} su ${c.id}, previsto ${c.danno}+${c.assorbito}, vero ${veri[c.id]}`); }
    }
    assert.ok(!R.inCorso(s), `${zona} ${seme} non finisce`);
  }
  assert.ok(turni > 1500 && colpi > 300 && letti > 30, `${turni} ${colpi} ${letti}`);
});

// --- Salvataggi, cambi di guida ---
const rilegge = (p, s, cambia = () => {}) => { const v = JSON.parse(R.scriviSalvataggio(p, {}, s)); cambia(v); const x = R.leggiSalvataggio(JSON.stringify(v)); assert.ok(x, 'il salvataggio non si legge'); return x; };
const piena = ['chierica', 'pietra', 'gladiatrice', 'fuochista'];
function finoInFondo(s, { guarda = () => {}, sana = false, tetto = 9000 } = {}) {
  for (let i = 0; R.inCorso(s); i++) {
    assert.ok(i < tetto, `non finisce: piano ${s.piano}, ${s.fase}`);
    if (sana) { for (const e of s.eroi) if (e.pv > 0) Object.assign(e, { pv: e.pvMax, scudo: e.pvMax * 9 }); for (const n of s.nemici) n.pv = Math.min(n.pv, Math.ceil(n.pvMax * 0.1)); }
    if (guarda(passo(s) || [], s) === false) return s;
  }
  return s;
}
test('una run cominciata prima della liberazione si finisce com\'era: in sei, con un turno a testa', () => {
  const p = partita({ libero: false, compagni: piena }), s = R.iniziaRun(p, 5, false, 'teatro'); assert.equal(s.eroi.length, 6);
  for (let i = 0; i < 25; i++) passo(s);
  const { progressi, run } = rilegge(p, s, v => { delete v.run.turnoUnico; v.progressi.liberato = 'lei'; });
  assert.ok(run); assert.equal(run.turnoUnico, null); assert.equal(run.eroi.length, 6); assert.equal(R.squadra(progressi).length, 5, 'la prossima è da cinque');
  const visti = new Set(); finoInFondo(run, { guarda: ev => { for (const id of turniIn(ev)) visti.add(id); assert.ok(!ev.some(e => e.tipo === 'cambiaAttore')); } });
  for (const id of DUE) assert.ok(visti.has(id), id);
  assert.ok(R.iniziaRun(progressi, 5, false, 'teatro').turnoUnico);
});
test('un turno in due rovinato fa buttare la run, non i progressi', () => {
  const p = partita(), s = R.iniziaRun(p, 5, false, 'cripta'); for (let i = 0; i < 12; i++) passo(s);
  assert.deepEqual(copia(rilegge(p, s).run), copia(s));
  while (s.attore !== 'lui' || s.fase !== 'azione') passo(s);
  R.cambiaAttore(s); const { run } = rilegge(p, s); assert.deepEqual(copia(run), copia(s), 'anche a metà del turno, con l\'altro pronto ad agire'); assert.equal(R.cambioAttore(run), 'lui'); colpisce(run); assert.equal(run.fase, 'avanza');
  const T = copia(s.turnoUnico), rotti = [5, 'x', {}, [], { ...T, attesa: null }, { ...T, attesa: -5 }, { ...T, lento: -1 }, { ...T, lento: 'x' }, { ...T, chi: 'lui' }, { ...T, chi: ['chierica'] }, { ...T, passo: null }, { ...T, passo: { lui: 90 } }, { ...T, passo: { lui: 0, lei: 90 } }];
  for (const turnoUnico of rotti) { const x = rilegge(p, s, v => { v.run.turnoUnico = turnoUnico; }); assert.equal(x.run, null, JSON.stringify(turnoUnico)); assert.equal(x.progressi.liberato, 'lei'); }
});
test('cambiando guida a metà run cambiano il passo e chi sta nella barra, non quanto manca', () => {
  const { s, lui, lei } = campo(), { passo } = s.turnoUnico; Object.assign(passo, { lui: 100, lei: 80 }); assert.ok(R.scegliGuida(s, 'lui')); assert.deepEqual([lui.velocita, lei.velocita], [150, 150]);
  alTurno(s); colpisce(s); const manca = R.barraTurni(s)[0].tra;
  assert.ok(R.scegliGuida(s, 'lei')); assert.deepEqual([lui.velocita, lei.velocita], [120, 120]); assert.deepEqual([R.barraTurni(s)[0].id, R.titolare(s).id], ['lei', 'lei']); circa(R.barraTurni(s)[0].tra, manca);
  alTurno(s); assert.equal(s.attore, 'lei'); assert.equal(R.cambioAttore(s), 'lui');
  assert.ok(R.scegliGuida(s, 'lui')); assert.equal(s.attore, 'lei', 'chi sta agendo finisce'); colpisce(s); circa(R.barraTurni(s)[0].tra, G.durataRound * 100 / 150); assert.equal(R.barraTurni(s)[0].id, 'lui');
});
test('una guida cambiata mentre gioca la gilda vale appena tornano loro', () => {
  const p = partita({ gilda: true }), s = R.iniziaRun(p, 5, false, 'giardino'); assert.ok(R.scambiaMete(s)); assert.ok(R.entraMeta(s)); assert.equal(R.tocca(s), 'gilda'); assert.deepEqual(R.inUno(s), []);
  Object.assign(s.turnoUnico.passo, { lui: 100, lei: 80 }); assert.ok(R.scegliGuida(s, 'lei'));
  finoInFondo(s, { sana: true, guarda: () => s.fase !== 'schieramento' }); assert.ok(R.entraMeta(s)); assert.equal(R.tocca(s), 'storia');
  assert.deepEqual(R.inUno(s).map(e => e.velocita), [120, 120]); circa(s.eroi[0].attesa, G.durataRound * 100 / 120); assert.ok(R.prossimeAzioni(s).includes('lei')); assert.ok(!R.prossimeAzioni(s).includes('lui'));
});

// --- Stampede ---
const conSquadre = squadre => { const p = partita({ gilda: true }); p.stampede.squadre = squadre; return p; };
test('nella Stampede si scende in cinque e in quattro, con John e Jane insieme nella prima, anche partendo da squadre vecchie', () => {
  const [a, b] = [['chierica', 'pietra', 'vera'], ['fuochista', 'selva', 'juan']];
  for (const vecchie of [[['lui', ...a], ['lei', ...b]], [['lei', ...a], ['lui', ...b]], [['lui', 'lei', ...a.slice(0, 2)], ['vera', ...b]], [['vera', ...b], ['lui', 'lei', ...a.slice(0, 2)]], null]) {
    const p = conSquadre(vecchie), x = rilegge(p, null).progressi; assert.deepEqual(x.stampede.squadre, vecchie, 'quelle vecchie non si perdono');
    const [prima, seconda] = R.squadreProposte(x); assert.deepEqual([prima.length, seconda.length], [5, 4]); assert.ok(R.squadreValide(x, [prima, seconda]));
    for (const id of DUE) assert.ok(prima.includes(id)); assert.equal(new Set([...prima, ...seconda]).size, 9);
    const s = R.iniziaStampede(x, 3, [prima, seconda]); assert.deepEqual([s.eroi.length, s.stampede.altra.eroi.length], [5, 4]); assert.ok(s.turnoUnico); assert.deepEqual(R.inUno(s).map(e => e.id), DUE);
    if (vecchie?.[0].includes('lui') !== vecchie?.[0].includes('lei')) { assert.equal(R.squadreValide(x, vecchie), false); assert.equal(R.iniziaStampede(x, 3, vecchie), null); for (const id of a) assert.ok(prima.includes(id), id); for (const id of b) assert.ok(seconda.includes(id), id); }
  }
});
test('una Stampede cominciata divisi si finisce così', () => {
  const p = partita({ libero: false, gilda: true }), s = R.iniziaStampede(p, 4, [['lui', 'chierica', 'pietra', 'vera'], ['lei', 'fuochista', 'selva', 'juan']]); assert.ok(s);
  for (let i = 0; i < 20; i++) passo(s);
  const { run } = rilegge(p, s, v => { delete v.run.turnoUnico; v.progressi.liberato = 'lei'; }); assert.ok(run); assert.deepEqual(R.tutti(run).map(e => e.id).sort(), R.tutti(s).map(e => e.id).sort());
  finoInFondo(run, { guarda: ev => assert.ok(!ev.some(e => e.tipo === 'cambiaAttore')) });
});

// --- Tutto il resto del gioco ---
test('mosse, cambi e ulti a caso: l\'ordine resta quello che si legge, e una mossa che non si può non lascia tracce', () => {
  let x = 9, turni = 0, cambi = 0, no = 0; const caso = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, scegli = l => l[Math.floor(caso() * l.length)];
  for (const zona of ZONE) for (const ulti of ['promessa', 'adesso']) {
    const p = Object.assign(partita({ guida: scegli(DUE), gilda: true }), { ulti }), s = R.iniziaRun(p, 11, false, zona);
    for (let i = 0; i < 260 && R.inCorso(s); i++) {
      if (caso() < 0.2) s.energia = R.energiaMassima(s);
      if (caso() < 0.05) for (const e of s.eroi) e.pv = Math.min(e.pv, 1);
      const pronte = ['avanza', 'azione'].includes(s.fase) ? [s.ulti, ...s.eroi.map(e => e.ulti)].filter(u => u && !R.bloccoUlti(s, u)) : [];
      if (pronte.length && caso() < 0.5) { const u = scegli(pronte); assert.ok(R.lanciaUlti(s, u, R.bersagliValidi(s, u)[0]?.id), u); continue; }
      if (s.fase === 'avanza') { const [primo] = R.barraTurni(s), da = s.tempo, [chi] = turniIn(R.avanza(s)); if (chi) { turni++; assert.equal(chi, primo.id, `${zona} ${ulti}`); if (['azione', 'parata'].includes(s.fase)) circa(s.tempo - da, primo.tra, zona); } continue; }
      if (s.fase !== 'azione' || R.coperte(s)) { passo(s, { parata: scegli(['perfetta', 'blocco', 'fallita']) }); continue; }
      if (caso() < 0.3 && R.cambiaAttore(s)) { cambi++; continue; }
      const chi = scegli([s.attore, R.cambioAttore(s)].filter(Boolean)), skill = scegli(R.mosseEroe(R.unita(s, chi))), com = copia(s), su = scegli(R.bersagliValidi({ ...s, attore: chi }, skill))?.id;
      if (!R.esegui(s, skill, su)) { no++; assert.deepEqual(copia(s), com, skill); }
    }
  }
  assert.ok(turni > 1000 && cambi > 50 && no > 20, `${turni} ${cambi} ${no}`);
});
const PROVE = { ...Object.fromEntries(ZONE.map(z => [z, (p, seme) => R.iniziaRun(p, seme, false, z)])), Sotterranei: (p, seme) => R.iniziaOndate(p, seme), Vena: (p, seme) => R.iniziaVena(p, seme), Stampede: (p, seme) => R.iniziaStampede(p, seme, R.squadreProposte(p)),
  sfida: (p, seme) => { p.quest = 2; return R.iniziaSfida(p, seme); }, strega: (p, seme) => R.iniziaOmbra(p, seme, R.PROVA), becchino: (p, seme) => R.iniziaOmbra(p, seme, R.BECCHINO), ...Object.fromEntries(['re', 'custode', 'giudice'].map(id => [id, (p, seme) => R.iniziaOmbra(p, seme, id)])) };
test('Auto gioca partite intere dappertutto, con un turno solo per i due, e li usa tutti e due', () => {
  const mosse = { lui: 0, lei: 0 };
  for (const [i, [dove, comincia]] of Object.entries(PROVE).entries()) {
    const guida = DUE[i % 2], s = comincia(partita({ guida, gilda: true }), 90 + i); assert.ok(s?.turnoUnico, dove);
    let turni = 0;
    finoInFondo(s, { guarda: ev => {
      for (const e of ev) {
        if (e.tipo === 'azione' && DUE.includes(e.id)) mosse[e.id]++;
        if (e.tipo === 'turno' && e.id === altro(guida)) assert.ok(s.eroi.find(x => x.id === guida).pv <= 0 || ev.some(x => x.id === guida && x.cambi?.pv > 0), `${dove}: un turno a parte per ${e.id}`);
        turni += e.tipo === 'turno';
      }
      for (const e of s.eroi) assert.ok(e.pv >= 0 && !(e.attesa < -1e-6) && !Number.isNaN(e.attesa), `${dove}, ${e.id}: ${e.pv} ${e.attesa}`);
      const due = R.inUno(s).filter(e => e.pv > 0); if (due.length === 2 && s.fase === 'avanza') assert.equal(DUE.filter(id => R.prossimeAzioni(s, 12).includes(id)).length <= 1, true, dove);
      return s.fase !== 'bivio' || s.ondata < 5;
    } });
    assert.ok(turni > 3, `${dove}: ${turni} turni`);
  }
  for (const id of DUE) assert.ok(mosse[id] > (mosse.lui + mosse.lei) * 0.2, JSON.stringify(mosse));
});

test('chi dei due viene rialzato prima del guardiano rientra nello stesso turno, immune alla prima mossa', () => {
  for (const guida of DUE) for (const giu of DUE) {
    const p = partita({ guida }), s = R.nuovaRun(3, p, false, 'cripta'), chi = id => s.eroi.find(e => e.id === id);
    Object.assign(s, { piano: 4, fase: 'buff', restano: 1 }); if (!s.offerta?.length) s.offerta = [Object.keys(D.buff)[0]];
    chi(giu).pv = 0;
    assert.ok(R.puoRialzare(s) && R.rialzaCaduti(s)); assert.equal(s.piano, 5);
    assert.ok(chi(giu).pv > 0); assert.equal(chi(giu).intoccabile, G.rialzo.colpi);
    assert.equal(R.inUno(s).length, 2, `${guida}, ${giu}`);
    const fila = R.prossimeAzioni(s, 12); assert.ok(fila.includes(guida)); assert.ok(!fila.includes(altro(guida)), fila.join());
    const { run } = rilegge(p, s); assert.deepEqual(run, copia(s));
    alTurno(s); while (!DUE.includes(s.attore)) { R.esegui(s, base(s.attore), s.nemici.find(n => n.pv > 0).id); while (s.fase !== 'azione') s.fase === 'parata' ? R.risolviParata(s, 'perfetta') : R.avanza(s); }
    const prima = s.attore; assert.ok(R.cambiaAttore(s)); assert.equal(s.attore, altro(prima));
  }
});
