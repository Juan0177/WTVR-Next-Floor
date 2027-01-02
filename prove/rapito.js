// Il rapimento: chi manca, che cosa si chiude, che cosa resta suo, come torna. Le regole sono in REGOLE, "Il rapimento". node --test prove/rapito.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')();
const R = creaRegole(DATI), D = R.dati, ids = Object.keys(DATI.regioni), ZONA = DATI.rapimento.zona, DUE = ['lui', 'lei'], STORIA = Object.keys(DATI.personaggi), RECLUTE = STORIA.filter(id => !DUE.includes(id));
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const copia = x => JSON.parse(JSON.stringify(x)), ruolo = id => D.personaggi[id].ruolo, altro = id => DUE.find(x => x !== id), prima = regione => ids.slice(0, ids.indexOf(regione));

// Una partita arrivata a un certo punto. finite: le regioni superate. vinte: quante Stampede. guida: chi si è scelto di essere
function partita({ finite = prima('pozzo'), vinte = 1, guida = 'lui', forte = true, pieni = true } = {}) {
  const p = R.nuoviProgressi();
  for (const id of finite) p.completate[id] = 1;
  p.stampede.vinte = vinte; p.guida = guida; p.reclute = [...RECLUTE];
  if (forte) {
    for (const id of STORIA) { p.livelli[id] = 35; p.tempra[id] = D.forgia.livelli.length; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(35); }
    for (const id in DATI.gear) if (D.gear[id].iniziale) p.gear[id] = R.livelloMassimo(p, id);
    p.nodi = Object.keys(DATI.nodi); p.tratti = Object.keys(D.tratti);
  }
  if (pieni) riempi(p);
  return p;
}
function riempi(p) { for (const id of p.reclute) R.scegliRecluta(p, id, false); return p; }
function rapita(come = {}) { const p = partita(come); assert.equal(R.rapisci(p), altro(p.guida)); return p; }
const conGilda = p => { p.gilda = null; p.oro = 1e8; p.quest = 3; p.ingaggi = [...R.capitoli]; assert.ok(require('./carica').sede(R, p)); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); return require('./carica').gildaCresciuta(R, p); };
const rilegge = (p, run = null) => { const x = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, run)); assert.ok(x, 'il salvataggio non si legge'); return x; };
const aperte = p => Object.fromEntries(['pozzo', ZONA, 'casa', 'cima'].map(id => [id, R.regioneAperta(p, id)]));
function passo(s) {
  switch (s.fase) {
    case 'buff': return assert.ok(R.scegliBuff(s, s.offerta[0]));
    case 'percorso': return R.scegliStrada(s, 0);
    case 'riposo': return R.riposa(s, 'cura');
    case 'paga': return R.scegliPaga(s, R.pagaAutomatica(s));
    case 'parata': return R.risolviParata(s, 'blocco');
    case 'schieramento': return s.stampede ? R.entraOndata(s) : R.entraMeta(s);
  }
  const u = R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (s.fase === 'avanza') return R.avanza(s);
  if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s));
  const m = R.sceltaAutomatica(s);
  return R.esegui(s, m.skill, m.bersaglio);
}
// Auto fino in fondo. sana: la squadra non cade, per arrivare di sicuro alla fine
function finoInFondo(s, { sana = false, guarda = () => {} } = {}) {
  for (let i = 0; i < 60000 && R.inCorso(s); i++) {
    if (sana) for (const l of [s.eroi, s.schiera?.altra.eroi || []]) for (const e of l) if (e.pv > 0) Object.assign(e, { pv: e.pvMax, scudo: e.pvMax * 9 });   // lo scudo: in pochi anche un colpo solo può bastare
    if (sana) for (const n of s.nemici) if (n.pv > 0) n.pv = Math.min(n.pv, Math.ceil(n.pvMax * 0.1));
    passo(s); guarda(s);
  }
  return s;
}
const finisce = (p, zona) => { const s = R.iniziaRun(p, 5, false, zona); assert.ok(s, `${zona} non si apre`); finoInFondo(s, { sana: true }); assert.equal(s.fase, 'vittoria'); R.incassa(p, s); return s; };

// --- Chi viene rapito, e quando ---
for (const guida of DUE) test(`con ${guida} come guida viene rapito l'altro, e manca dappertutto`, () => {
  const p = partita({ guida }), via = altro(guida);
  assert.ok(R.daRapire(p));
  assert.equal(R.rapisci(p), via);
  assert.equal(p.rapito, via);
  assert.deepEqual([R.assente(p, via), R.assente(p, guida), R.disponibile(p, via), R.disponibile(p, guida)], [true, false, false, true]);
  assert.ok(!R.squadra(p).includes(via));
  assert.equal(R.squadra(p)[0], guida);
  assert.equal(R.daRapire(p), false, 'una volta sola');
  assert.equal(R.rapisci(p), null);
  const s = R.iniziaRun(p, 1, false, 'pozzo') || R.iniziaRun(p, 1, false, 'cripta');
  assert.ok(!s.eroi.some(e => e.id === via), 'in campo non c\'è proprio');
  assert.equal(s.guida, guida);
});
test('prima di vincere la Stampede non succede niente', () => {
  const p = partita({ vinte: 0 });
  assert.equal(R.daRapire(p), false);
  assert.equal(R.rapisci(p), null);
  assert.equal(p.rapito, null);
});
test('succede solo senza una run in corso, e dopo aver finito il Mezzanino non succede più', () => {
  const p = partita(), s = R.iniziaRun(p, 1, false, 'cripta');
  assert.equal(R.daRapire(p, s), false);
  assert.equal(R.rapisci(p, s), null);
  s.fase = 'sconfitta';
  assert.ok(R.daRapire(p, s));
  p.completate[ZONA] = 1;
  assert.equal(R.daRapire(p), false);
});
test('chi non ha ancora vinto la Stampede la gioca: la prima vittoria basta', () => {
  const p = conGilda(partita({ vinte: 0 }));
  p.stampede.blocca = true;
  const s = R.iniziaStampede(p, 3, R.squadreProposte(p));
  assert.ok(s);
  finoInFondo(s, { sana: true });
  assert.equal(s.fase, 'uscita');
  R.incassa(p, s);
  assert.deepEqual([p.stampede.vinte, R.daRapire(p, s)], [1, true]);
  assert.equal(R.rapisci(p, s), 'lei');
  assert.ok(R.regioneAperta(p, 'pozzo'));
});

// --- Che cosa si apre e che cosa si chiude ---
test('una partita nuova: Pozzo, poi Mezzanino, poi Casa, poi la cima', () => {
  const p = conGilda(rapita());
  assert.deepEqual(aperte(p), { pozzo: true, [ZONA]: false, casa: false, cima: false });
  assert.equal(R.iniziaRun(copia(p), 1, false, ZONA), null);
  p.completate.pozzo = 1;
  assert.deepEqual(aperte(p), { pozzo: true, [ZONA]: true, casa: false, cima: false });
  finisce(p, ZONA);
  assert.deepEqual([p.rapito, aperte(p)], [null, { pozzo: true, [ZONA]: true, casa: true, cima: false }]);
  p.completate.casa = 1;
  assert.ok(R.regioneAperta(p, 'cima'));
  assert.ok(R.iniziaRun(p, 1, false, ZONA), 'il Mezzanino si può rifare');
});
// Chi giocava già: che cosa ha adesso, e che cosa dopo il rapimento
const VETERANI = {
  'Stampede vinta, Pozzo aperto': [{ finite: prima('pozzo') }, { pozzo: true, [ZONA]: false, casa: false, cima: false }, { pozzo: true, [ZONA]: false, casa: false, cima: false }],
  'Pozzo finito': [{ finite: prima(ZONA) }, { pozzo: true, [ZONA]: false, casa: true, cima: false }, { pozzo: true, [ZONA]: true, casa: false, cima: false }],
  'Casa finita': [{ finite: [...prima(ZONA), 'casa'] }, { pozzo: true, [ZONA]: false, casa: true, cima: true }, { pozzo: true, [ZONA]: true, casa: false, cima: false }],
  'cima finita': [{ finite: [...prima(ZONA), 'casa', 'cima'] }, { pozzo: true, [ZONA]: false, casa: true, cima: true }, { pozzo: true, [ZONA]: true, casa: false, cima: false }],
};
for (const [nome, [come, adesso, dopo]] of Object.entries(VETERANI)) test(`chi giocava già, ${nome}: niente si perde prima del rapimento, e dopo si passa di lì`, () => {
  const p = partita(come);
  assert.deepEqual(aperte(p), adesso);
  assert.ok(R.daRapire(p));
  R.rapisci(p);
  assert.deepEqual(aperte(p), dopo);
  assert.deepEqual(rilegge(p).progressi, p);
});
test('Pozzo aperto senza aver mai vinto la Stampede: Casa e la cima restano, finché non la si vince', () => {
  const p = partita({ finite: [...prima(ZONA), 'casa'], vinte: 0 });
  assert.equal(R.daRapire(p), false);
  assert.deepEqual(aperte(p), { pozzo: true, [ZONA]: false, casa: true, cima: true });
  p.stampede.vinte = 1;
  assert.equal(R.rapisci(p), 'lei');
  assert.deepEqual(aperte(p), { pozzo: true, [ZONA]: true, casa: false, cima: false });
});
test('la torre sa quali zone già viste sono chiuse perché manca qualcuno', () => {
  assert.deepEqual(R.chiusePerAssenza(rapita()), [], 'chi non le conosce non ne sente parlare');
  assert.deepEqual(R.chiusePerAssenza(rapita({ finite: [...prima(ZONA), 'casa'] })), ['casa', 'cima']);
  assert.deepEqual(R.chiusePerAssenza(partita({ finite: [...prima(ZONA), 'casa'] })), []);
  const p = rapita({ finite: prima(ZONA) });
  assert.deepEqual([R.chiusePerAssenza(p), R.chiusePerAssenza(p, ['casa'])], [[], ['casa']]);
});
test('una run in Casa o in cima cominciata prima si finisce, e si rilegge', () => {
  for (const zona of DATI.rapimento.chiude) {
    const p = partita({ finite: [...prima(ZONA), 'casa'] }), s = R.iniziaRun(p, 4, false, zona), x = rilegge(p, s);
    assert.ok(x.run, zona);
    assert.equal(x.run.regione, zona);
    assert.equal(R.daRapire(x.progressi, x.run), false);
  }
});

// --- La squadra ---
test('il suo posto va a chiunque: la squadra resta piena', () => {
  const p = partita(), quanti = R.squadra(p).length, posti = R.postiCompagni(p);
  R.rapisci(p);
  assert.equal(R.postiCompagni(p), posti + 1);
  assert.ok(R.postoLibero(p) || p.reclute.every(id => p[ruolo(id)]));
  riempi(p);
  assert.equal(R.squadra(p).length, Math.min(quanti, 1 + new Set(p.reclute.map(ruolo)).size));
  assert.equal(new Set(R.squadra(p)).size, R.squadra(p).length);
});
test('finché manca la guida non si cambia, e chi manca non si può comandare', () => {
  for (const guida of DUE) {
    const p = rapita({ guida });
    assert.equal(R.scegliGuida(p, altro(guida)), false);
    assert.equal(p.guida, guida);
    assert.ok(R.scegliGuida(p, guida));
    p.rapito = null;
    assert.ok(R.scegliGuida(p, altro(guida)));
  }
});
test('chi arriva mentre uno manca prende il livello di chi c\'è', () => {
  const p = partita({ forte: false, pieni: false });
  p.reclute = p.reclute.filter(id => id !== 'prefica');
  Object.assign(p.livelli, { lui: 20, lei: 12 });
  assert.equal(R.livelloEroe(p, 'prefica'), 12);
  R.rapisci(p);
  assert.deepEqual([R.livelloEroe(p, 'prefica'), R.livelloEroe(p, 'lei')], [20, 12]);
});
test('gear, livelli, nodi e tratti restano suoi, ma finché manca non si compra e non si rende niente', () => {
  const p = partita({ forte: false, finite: prima('pozzo') });
  Object.assign(p, { oro: 1e7, essenza: 1e6, materiali: { medaglie: 1e6, pergamene: 1e6 } });
  for (const id in p.lacrime) p.lacrime[id] = 1e4;
  p.prove = DATI.strega.prova.livelli.length;
  for (const ramo of ['lei', 'coppia', 'lui']) R.sbloccaRamo(p, ramo);
  p.nodi = p.nodi.filter(id => !['lei', 'coppia'].includes(D.nodi[id].ramo) || D.nodi[id].posto[0] < 3);
  R.svegliaTratto(p, R.trattiDi('lei')[0]);
  p.essenza = 1e6;
  R.rapisci(p);
  const com = copia(p), suo = Object.keys(DATI.gear).filter(id => D.gear[id].per === 'lei');
  assert.ok(suo.every(id => !R.compra(p, id)));
  assert.deepEqual([R.alzaEroe(p, 'lei'), R.tempra(p, 'lei'), R.sovratempra(p, 'lei'), R.alzaSkill(p, 'lei', D.personaggi.lei.skill[0]), R.sbloccaRamo(p, 'lei'), R.sbloccaRamo(p, 'coppia')], [false, false, false, false, false, false]);
  assert.ok(R.trattiDi('lei').every(id => !R.svegliaTratto(p, id)));
  assert.deepEqual(p, com);
  assert.deepEqual([R.rami(p).includes('lei'), R.rami(p).includes('coppia')], [false, true], 'il ramo di coppia si vede, spento');
  const suoi = p.nodi.filter(id => ['lei', 'coppia'].includes(D.nodi[id].ramo));
  assert.ok(suoi.length);
  R.rimborsa(p); R.rimborsaTratti(p);
  assert.deepEqual([p.nodi, p.tratti], [suoi, com.tratti.filter(id => D.tratti[id].per === 'lei')]);
  assert.equal(p.essenza, com.essenza + R.costoNodi(com.nodi.filter(id => !suoi.includes(id))), 'torna solo quello degli altri');
});
test('in campo non valgono i suoi nodi, i suoi tratti e quelli di coppia', () => {
  const p = rapita(), s = R.iniziaRun(p, 1, false, 'cripta');
  assert.deepEqual([...new Set(s.nodi.map(id => D.nodi[id].ramo))].filter(x => ['lei', 'coppia'].includes(x)), []);
  assert.ok(s.nodi.some(id => D.nodi[id].ramo === 'lui'));
  assert.ok(!s.tratti.some(id => D.tratti[id].per === 'lei') && s.tratti.some(id => D.tratti[id].per === 'lui'));
});
test('i buff che servono solo a due non escono, e quelli di chi manca nemmeno', () => {
  const p = rapita(), offerti = (p, regione) => { const visti = new Set(); for (let seme = 0; seme < 60; seme++) { const s = R.iniziaRun(copia(p), seme, false, regione); finoInFondo(s, { sana: true, guarda: s => s.fase === 'buff' && s.offerta.forEach(id => visti.add(id)) }); } return visti; };
  const daSolo = { lui: offerti(p, 'cripta'), lei: offerti(rapita({ guida: 'lei' }), 'cripta') }, insieme = offerti(partita(), 'cripta'), solo = Object.keys(DATI.buff).filter(id => DATI.buff[id].inDue);
  for (const id of ['contrattacco', 'baluardo', 'curaCombinata', 'comboCura', 'intesaIniziale', 'intesaAlta', 'frecceFuoco', 'fiducia']) assert.ok(solo.includes(id), id);
  for (const guida of DUE) for (const id of daSolo[guida]) {
    assert.ok(!solo.includes(id), `${id} a ${guida} da solo`);
    assert.ok([undefined, guida].includes(DATI.buff[id].mossaDi), `${id} è una mossa dell'altro`);
  }
  for (const id of ['contrattacco', 'comboCura', 'intesaIniziale']) assert.ok(insieme.has(id), `${id} manca quando ci sono tutti e due`);
  assert.ok(daSolo.lei.has('doppioMarchio') && daSolo.lui.has('spazzataForte') && daSolo.lui.has('ultiEco'));
});
test('i numeri di chi manca si leggono ancora', () => {
  const p = rapita();
  for (const id of STORIA) assert.ok(R.runDiProva(p, id).eroi.some(e => e.id === id), id);
  assert.deepEqual(R.runInsieme(p).eroi.slice(0, 2).map(e => e.id), DUE);
  assert.ok(R.runSola(p, 'lei').eroi.some(e => e.id === 'lei'));
  for (const id of STORIA.filter(id => R.inDuePer(id).length)) for (const u of R.inDuePer(id)) assert.ok(R.runInDue(p, u));
  assert.equal(p.rapito, 'lei');
});

// --- Le altre cose del villaggio ---
test('strega, cimitero, Sotterranei, lezioni e passante', () => {
  const p = conGilda(rapita({ finite: prima(ZONA) }));
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  p.prove = 0;
  const prova = R.iniziaOmbra(p, 1, R.PROVA);
  assert.ok(prova && !prova.eroi.some(e => e.id === 'lei'));
  assert.ok(R.inCorso(finoInFondo(prova)) === false);
  for (const tomba of ['re', 'giardiniera']) { const s = R.iniziaOmbra(p, 1, tomba); assert.ok(!s.eroi.some(e => e.id === 'lei'), tomba); assert.ok(rilegge(p, s).run, tomba); }
  const sotto = R.iniziaOndate(p, 1);
  assert.equal(sotto.eroi[0].id, 'lui'); assert.notEqual(sotto.regione, ZONA);
  assert.equal(R.iniziaGilda(p, 1, ZONA, p.gilda), null, 'qui la gilda non viene');
  for (const id of R.lezioni) if (R.lezioneAperta(p, id)) assert.ok(R.iniziaLezione(p, id), id);
  p.quest = 2;
  assert.equal(R.passante(p), false, 'la sua sfida è per tutti e due: aspetta che tornino');
  assert.equal(R.iniziaSfida(p, 1), null);
  p.rapito = null;
  assert.ok(R.passante(p));
});
test('la Stampede si rigioca senza chi manca, e le due squadre di prima non si perdono', () => {
  const p = conGilda(partita({ finite: prima(ZONA) }));
  p.stampede.squadre = R.squadreProposte(p);
  const sue = copia(p.stampede.squadre);
  assert.ok(sue.flat().includes('lei'));
  R.rapisci(p);
  const letto = rilegge(p).progressi;
  assert.deepEqual(letto.stampede.squadre, sue);
  assert.ok(R.stampedeAperta(p));
  const squadre = R.squadreProposte(p);
  assert.ok(R.squadreValide(p, squadre) && !squadre.flat().includes('lei'));
  assert.equal(R.iniziaStampede(p, 1, sue), null);
  const s = R.iniziaStampede(p, 1, squadre);
  assert.ok(rilegge(p, s).run);
});

// --- Salvataggio ---
test('salvare e ricaricare mentre qualcuno manca, anche a metà di una run', () => {
  for (const guida of DUE) {
    const p = conGilda(riempi(rapita({ guida, finite: prima(ZONA) })));
    assert.deepEqual(rilegge(p).progressi, p);
    for (const zona of ['cripta', 'pozzo', ZONA]) {
      const s = R.iniziaRun(p, 8, false, zona);
      for (let i = 0; i < 120 && R.inCorso(s); i++) { if (i % 20 === 0) { const x = rilegge(p, s); assert.ok(x.run, `${zona}, passo ${i}, ${s.fase}`); assert.deepEqual(x.run.eroi.map(e => e.id), s.eroi.map(e => e.id)); } passo(s); }
    }
  }
});
test('una run con tutti e due e uno rapito non esiste: si perde la run, non la partita', () => {
  const p = partita(), s = R.iniziaRun(p, 1, false, 'cripta'), q = copia(p);
  q.rapito = 'lei';
  const x = rilegge(q, s);
  assert.equal(x.run, null);
  assert.equal(x.progressi.rapito, 'lei');
});
test('un rapito che non torna con il resto si dimentica, senza perdere la partita', () => {
  for (const cambia of [q => { q.rapito = 'pietra'; }, q => { q.rapito = q.guida; }, q => { q.rapito = 7; }, q => { q.stampede.vinte = 0; }, q => { q.completate[ZONA] = 1; }, q => { delete q.rapito; }]) {
    const p = rapita({ finite: prima(ZONA) }); cambia(p);
    assert.equal(rilegge(p).progressi.rapito, null);
  }
});
test('dalla versione 57: i salvataggi di prima si leggono, con la run che avevano', () => {
  assert.ok(DATI.versioneSalvataggio >= 58);
  for (const zona of ['cripta', 'casa', 'cima']) {
    const p = partita({ finite: [...prima(ZONA), 'casa'] }), s = R.iniziaRun(p, 4, false, zona), testo = JSON.parse(R.scriviSalvataggio(p, {}, s));
    testo.versione = 57;
    delete testo.progressi.rapito;
    for (const x of [testo.progressi, testo.run]) for (const k of ['completate', 'scalati']) delete x[k][ZONA];
    const x = R.leggiSalvataggio(JSON.stringify(testo));
    assert.ok(x?.convertito, zona);
    assert.deepEqual(x.progressi, { ...p, ingaggi: ['galera', 'banco'] });   // chi li aveva già comprati li ha già liberati
    assert.equal(x.run?.regione, zona, 'nessuna run in corso si perde');
  }
});
test('una ripartenza in Casa o in cima aspetta chi manca', () => {
  const p = partita({ finite: [...prima(ZONA), 'casa'] }), s = R.iniziaRun(p, 6, false, 'cima');
  finoInFondo(s, { sana: true, guarda: s => { if (s.ripartenza && !p.ripartenza) R.incassa(p, s); if (p.ripartenza) s.fase = 'sconfitta'; } });
  assert.equal(p.ripartenza?.regione, 'cima');
  R.rapisci(p);
  const letto = rilegge(p).progressi;
  assert.deepEqual(letto.ripartenza, p.ripartenza);
  assert.equal(R.iniziaRun(p, 1, true), null, 'è chiusa');
  assert.equal(p.ripartenza.regione, 'cima', 'e non si perde provandoci');
  p.rapito = null; p.completate[ZONA] = 1;
  assert.deepEqual(R.iniziaRun(p, 1, true).eroi.slice(0, 2).map(e => e.id), DUE);
});

// --- Le squadre salvate ---
test('le squadre salvate restano tutte: quelle con chi manca dicono perché non vanno', () => {
  const p = conGilda(partita({ finite: prima(ZONA) }));
  assert.ok(R.salvaSquadra(p, 'storia')); assert.ok(R.salvaSquadra(p, R.STAMPEDE)); assert.ok(R.salvaSquadra(p, 'gilda'));
  R.rapisci(p); riempi(p);
  const motivi = (quale, i) => R.mancaSalvata(p, quale, p.salvate[quale][i]);
  for (const quale of ['storia', R.STAMPEDE]) assert.deepEqual(motivi(quale, 0).filter(m => m.tipo === 'assenti'), [{ tipo: 'assenti', chi: ['lei'] }]);
  assert.deepEqual(motivi('gilda', 0), []);
  assert.equal(R.richiamaSquadra(p, 'storia', 0), null);
  // Quella di adesso, senza chi manca, si salva e si richiama
  assert.ok(R.salvaSquadra(p, 'storia'));
  const senza = copia(p.salvate.storia[1]);
  assert.deepEqual([senza.gruppi[0].includes('lei'), senza.ulti, !!senza.proprie.lui], [false, null, true]);
  assert.deepEqual(motivi('storia', 1), []);
  R.lasciaRecluta(p, 'pietra');
  assert.ok(R.richiamaSquadra(p, 'storia', 1)); assert.equal(R.salvataInCampo(p, 'storia'), 1);
  const letto = rilegge(p).progressi;
  assert.deepEqual(letto.salvate, p.salvate, 'ricaricando non se ne perde nessuna');
  // Quando torna si riusano quelle di prima, e quella da soli dice chi le manca
  finisce(letto, ZONA);
  assert.deepEqual(letto.salvate, p.salvate);
  assert.deepEqual(R.mancaSalvata(letto, 'storia', letto.salvate.storia[0]), [{ tipo: 'posti', serve: 4, posti: 3 }], 'era da sei, e da adesso si va in cinque');
  R.lasciaRecluta(letto, R.squadra(letto).at(-1)); assert.ok(R.salvaSquadra(letto, 'storia')); assert.deepEqual(R.mancaSalvata(letto, 'storia', letto.salvate.storia.pop()), []);
  assert.deepEqual(R.mancaSalvata(letto, 'storia', senza)[0], { tipo: 'sempre', chi: ['lei'] });
  assert.equal(R.richiamaSquadra(letto, 'storia', 1), null);
  assert.deepEqual(rilegge(letto).progressi.salvate, p.salvate);
});

// --- La ripartenza dal guardiano ---
test('la ripartenza di prima del rapimento si gioca senza chi manca, con un compagno in più se c\'è posto', () => {
  for (const guida of DUE) {
    const p = partita({ guida }), s = R.iniziaRun(p, 6, false, 'tribunale');
    finoInFondo(s, { sana: true, guarda: s => { if (s.ripartenza) { R.incassa(p, s); s.fase = 'sconfitta'; } } });
    const { compagni } = p.ripartenza;
    R.rapisci(p); riempi(p);
    const r = R.iniziaRun(rilegge(p).progressi, 2, true);
    assert.equal(r.eroi[0].id, guida);
    assert.ok(!r.eroi.some(e => e.id === altro(guida)));
    assert.ok(compagni.every(id => r.eroi.some(e => e.id === id)));
    assert.equal(r.eroi.length, R.squadra(p).length);
    assert.ok(r.eroi[0].ulti, 'da solo ha la sua ulti');
    assert.ok(r.fase === 'buff' && r.offerta.length === 3 && !r.offerta.some(id => DATI.buff[id].inDue || id === 'ultiTotale'), `offre ${r.offerta}`);
    passo(r); passo(r);
    assert.ok(rilegge(p, r).run);
  }
});
test('la ripartenza salvata mentre manca porta di nuovo lui, senza chi manca', () => {
  const p = riempi(rapita({ finite: prima(ZONA) })), s = R.iniziaRun(p, 6, false, ZONA);
  finoInFondo(s, { sana: true, guarda: s => { if (s.ripartenza && s.fase !== 'buff') { R.incassa(p, s); s.fase = 'sconfitta'; } } });
  assert.equal(p.ripartenza.regione, ZONA);
  assert.deepEqual(rilegge(p).progressi, p);
  const r = finoInFondo(R.iniziaRun(p, 3, true), { sana: true });
  assert.equal(r.fase, 'vittoria');
  R.incassa(p, r);
  assert.equal(p.rapito, null);
});

// --- Il ritorno ---
test('finito il Mezzanino torna, e da allora la squadra è una sola, da cinque: chi era lì con la guida, e a casa chi andava solo nelle altre zone', () => {
  for (const guida of DUE) {
    const p = riempi(rapita({ guida, finite: prima(ZONA) })), prima_ = R.squadra(p).slice(1), lì = R.squadra(p, ZONA).slice(1), equip = copia(p.equip), nodi = [...p.nodi];
    assert.equal(prima_.length, R.postiCompagni(p));
    const s = finisce(p, ZONA), via = altro(guida);
    assert.deepEqual([p.rapito, p.guida], [null, guida]);
    const { chi, aCasa } = s.liberato;
    assert.equal(chi, via); assert.equal(p.liberato, via); assert.deepEqual([prima_.length, lì.length], [5, 3], 'da soli si andava in sei, e lì in quattro');
    for (const zona of [undefined, ...ids]) assert.deepEqual(R.squadra(p, zona), [...DUE, ...lì], `${zona}: chi era lì resta, e in tutto sono cinque`);
    assert.deepEqual(aCasa, prima_.filter(id => !lì.includes(id))); assert.equal(aCasa.length, 2);
    assert.deepEqual([p.equip, p.nodi], [equip, nodi], 'le sue cose sono dov\'erano');
    assert.deepEqual(rilegge(p).progressi, p);
    assert.equal(R.daRapire(p), false);
  }
});
test('se i posti bastano non resta a casa nessuno, e anche la ripartenza si accorcia', () => {
  const p = rapita({ finite: prima(ZONA), pieni: false });
  R.scegliRecluta(p, p.reclute[0]);
  assert.deepEqual(finisce(p, ZONA).liberato, { chi: 'lei', aCasa: [] });
  const q = riempi(rapita({ finite: prima(ZONA) })), s = R.iniziaRun(q, 5, false, ZONA), tutti = R.squadra(q).slice(1);
  finoInFondo(s, { sana: true });
  s.ripartenza = { regione: 'pozzo', piano: 6, ulti: q.ulti, compagni: [...tutti], buff: [], buffGilda: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  R.incassa(q, s);
  assert.deepEqual(q.ripartenza.compagni, tutti.slice(0, R.postiCompagni(q, 'pozzo')));
});
test('perso il Mezzanino non torna nessuno', () => {
  const p = rapita({ finite: prima(ZONA) }), s = R.iniziaRun(p, 5, false, ZONA);
  s.fase = 'sconfitta';
  R.incassa(p, s);
  assert.equal(p.rapito, 'lei');
  assert.ok(!s.liberato);
});
test('un rapimento che non vale più lascia un compagno di troppo: si legge lo stesso, e i primi restano', () => {
  const p = rapita({ finite: prima(ZONA) }), tutti = p.reclute.filter((id, i, l) => l.findIndex(x => ruolo(x) === ruolo(id)) === i);
  for (const id of tutti) p[ruolo(id)] = id;
  p.completate[ZONA] = 1;                   // il Mezzanino risulta finito, quindi non manca più nessuno
  p.ripartenza = { regione: 'tribunale', piano: 6, ulti: p.ulti, compagni: [...p.reclute], buff: [], energia: 0, energie: {}, proprie: {}, roundPrecedenti: 0 };
  const { progressi } = rilegge(p);
  assert.equal(progressi.rapito, null); assert.ok(tutti.length > R.postiCompagni(progressi));
  assert.deepEqual(R.squadra(progressi).slice(2).length, R.postiCompagni(progressi));
  assert.equal(progressi.ripartenza.compagni.length, R.postiCompagni(progressi));
  assert.equal(new Set(progressi.ripartenza.compagni.map(ruolo)).size, progressi.ripartenza.compagni.length);
  p.rapito = null;
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)), null, 'senza un rapimento è solo rovinato');
});

// --- Le zone, da soli ---
for (const guida of DUE) for (const zona of ['pozzo', ZONA]) test(`${zona}: Auto la gioca fino in fondo con ${guida} e senza l'altro`, () => {
  const p = conGilda(riempi(rapita({ guida, finite: zona === 'pozzo' ? prima('pozzo') : prima(ZONA) }))), s = R.iniziaRun(p, 12, false, zona);
  let mai = true;
  finoInFondo(s, { sana: true, guarda: s => { mai &&= !s.eroi.some(e => e.id === altro(guida)) && !(s.schiera?.altra.eroi || []).some(e => e.id === altro(guida)) && s.nemici.every(n => n.mira !== altro(guida)); } });
  assert.equal(s.fase, 'vittoria');
  assert.ok(mai);
  R.incassa(p, s);
  assert.equal(p.completate[zona], 1);
  const libera = finoInFondo(R.iniziaRun(p, 13, false, zona));   // e senza aiuti, comunque vada, finisce
  assert.ok(['vittoria', 'sconfitta'].includes(libera.fase));
});

// --- Ciò che conta le zone ---
test('il Mezzanino non sposta ciò che dipende da quante zone ci sono', () => {
  const senza = partita({ finite: [...prima(ZONA), 'casa'] }), con = partita({ finite: prima('casa') }), prima_ = partita({ finite: prima(ZONA) });
  assert.equal(R.livelloVillaggio(con), R.livelloVillaggio(prima_), 'il villaggio cresce con Casa');
  assert.equal(D.nodi.lui_11_3.regione, 'casa', 'i nodi già comprati restano gli stessi');
  assert.ok(R.soloStoria(ZONA) && !Object.values(DATI.nodi).some(n => n.regione === ZONA) && !R.uniciDi(ZONA).length);
  assert.ok(ids.indexOf(ZONA) === ids.indexOf('pozzo') + 1 && ids.indexOf('casa') === ids.indexOf(ZONA) + 1);
  const pozzo = R.allaPari(senza, 'casa');
  assert.equal(pozzo.livelli.lui, DATI.regioni.pozzo.livelloMassimo, 'in Casa la forza è quella di prima');
});
test('i testi ci sono nelle due lingue', () => {
  for (const T of Object.values(TESTI)) { for (const k of ['nome', 'breve', 'capo', 'vittoria', 'testo']) assert.ok(T.regioni[ZONA][k], k); assert.match(T.rapimento.chiusa, /\{chi\}/); assert.match(T.rapimento.coppia, /\{chi\}/); }
});
test('nella Vena chi è stato rapito non c\'è, e il Mezzanino non le dà nemici', () => {
  const p = rapita({ finite: prima(ZONA) }), s = R.iniziaVena(p, 7);
  assert.ok(s, 'la Vena si apre lo stesso'); assert.ok(!s.eroi.some(e => e.id === p.rapito)); assert.ok(s.eroi.some(e => e.id === p.guida));
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s))?.run?.vena, 'e si rilegge');
  assert.ok(!R.zoneVena(partita({ finite: [...prima(ZONA), ZONA, 'casa', 'cima'] })).some(id => DATI.regioni[id].traLeScale));
});
