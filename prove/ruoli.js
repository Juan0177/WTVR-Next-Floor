// I ruoli dei nemici: chi provoca, chi cura, chi dà scudi, chi rialza, chi segue i compagni, chi esplode, chi mescola le carte e chi succhia. node --test prove/ruoli.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')(), { tolto } = require('./carica'), VERI = require('./carica')({ animali: true }).DATI;
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, copia = x => structuredClone(x), A = DATI.azioniNemici;
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const COMPAGNI = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista');
const RUOLI = ['tank', 'healer', 'scudi', 'controllo', 'spalla', 'parata', 'dot'];
const NUOVI = ['portabara', 'oliatrice', 'incudine', 'polveriera', 'medica', 'mangiafuoco', 'scudiera', 'coppiera', 'damigella', 'lunaria', 'planetario', 'rammendatrice', 'buttafuori', 'prestigiatore',
  'garante', 'gendarme', 'nutrice', 'zucca', 'civetta', 'sanguisuga', 'lanterna'];

const diRibalta = new Set(Object.keys(DATI.regioni).filter(R.rovescia).flatMap(R.nemiciDi));   // lì sotto le regole sono altre, e le provano le ribalta-*.js
function progressi(nodi = []) {                // tutte le zone finite, tutti i compagni e la gilda al completo
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.quest = 3; p.stampede.vinte = 1; p.oro = 1e7;
  for (const r in DATI.regioni) for (const g of R.uniciDi(r)) p.gear[g] = 1;
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  p.ingaggi = [...R.capitoli]; require('./carica').sede(R, p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id);
  return Object.assign(p, { nodi });
}
// Uno scontro con questi nemici, tutti uguali nei numeri, senza vetro né scudi e all'ultima barra, e il turno di chi serve
function scontro(tipi, { regione = 'cripta', compagni = ['chierica', 'pietra', 'gladiatrice'], nodi = [], buff = [], gilda = false } = {}) {
  const p = progressi(nodi), chi = gilda ? Object.keys(DATI.gilda.personaggi).slice(0, 4) : ['lui', 'lei', ...compagni];
  for (const id of R.squadra(p).slice(2)) R.lasciaRecluta(p, id);
  for (const id of compagni) R.scegliRecluta(p, id);
  const s = gilda ? R.iniziaGilda(p, 1, regione, chi) : R.nuovaRun(1, p, false, regione), base = s.nemici[0];
  assert.deepEqual(new Set(s.eroi.map(e => e.id)), new Set(chi));
  s.nemici = tipi.map((tipo, i) => ({ ...copia(base), id: 'n' + (i + 1), tipo, lettera: null, velocita: DATI.nemici[tipo].velocita, pv: 10000, pvMax: 10000, attacco: 100, lastre: 0, scudo: 0, attesa: 5000, turni: 0, mira: chi[0], barra: DATI.nemici[tipo].barre || 1 }));
  Object.assign(s, { contatore: tipi.length, buff, punti: 5, intesa: 0, adatta: null, energia: 0 });
  for (const e of s.eroi) Object.assign(e, { attacco: 100, attesa: 5000, copertura: 0, guardia: 0, granito: 0, fuoriTurno: 0, pv: 5000, pvMax: 5000 });
  tocca(s, chi[0]);
  return { p, s, ...Object.fromEntries([...s.nemici, ...s.eroi].map(u => [u.id, u])) };
}
const tocca = (s, chi) => { Object.assign(s, { fase: 'azione', attore: chi, punti: 5 }); };
const usa = (s, chi, skill, b) => { tocca(s, chi); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill}: ${R.blocco(s, skill)}`); return ev; };
const ids = l => l.map(x => x.id), danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id), cè = (ev, tipo) => ev.some(e => e.tipo === tipo);
// Un nemico agisce adesso, con quella mossa del suo schema. Quello che era previsto, e gli eventi
function agisce(s, n, azione = null, esito = null) {
  for (const u of [...s.eroi, ...s.nemici]) u.attesa = 5000;
  n.attesa = 1;
  if (azione) n.turni = DATI.nemici[n.tipo].schema.indexOf(azione);
  assert.ok(n.turni >= 0, `${n.tipo} non ha ${azione}`);
  Object.assign(s, { fase: 'avanza', attore: null });
  const prevista = R.previsioni(s)[n.id];
  let ev = R.avanza(s);
  if (s.fase === 'parata') ev = [...ev, ...R.risolviParata(s, esito)];
  return { prevista, ev, mossa: ev.find(e => e.tipo === 'azioneNemico' && e.id === n.id) };
}
// La run salvata adesso si rilegge com'è, e chi doveva agire fa le stesse cose
function siRilegge(p, s, quando) {
  R.incassa(p, s);
  const testo = R.scriviSalvataggio(p, {}, s), { run } = R.leggiSalvataggio(testo);
  assert.ok(run, `${quando}: non si rilegge`);
  assert.deepEqual(run, JSON.parse(testo).run, quando);
  assert.deepEqual(R.previsioni(run), R.previsioni(s), quando);
}

// --- Chi provoca ---
test('chi provoca è l\'unico bersaglio delle mosse singole, di tutti; non delle ulti e non di quelle su tutti', () => {
  let provate = 0;
  for (const gilda of [false, true]) for (const extra of gilda ? [[]] : [['chierica', 'pietra', 'gladiatrice'], ['prefica', 'fuochista', 'assassino']]) {
    const { s, n1, n2 } = scontro(['scheletro', 'portabara', 'arciere'], { compagni: extra, gilda });
    const prima = Object.fromEntries(s.eroi.map(e => [e.id, D.personaggi[e.id].skill.map(id => { tocca(s, e.id); return ids(R.bersagliValidi(s, id)); })]));
    assert.equal(agisce(s, n2, 'provoca').mossa.azione, 'provoca');
    assert.equal(R.chiProvoca(s), n2);
    for (const e of s.eroi) for (const [i, id] of D.personaggi[e.id].skill.entries()) {
      tocca(s, e.id);
      const validi = ids(R.bersagliValidi(s, id));
      if (D.skill[id].bersaglio !== 'nemico') { assert.deepEqual(validi, prima[e.id][i], `${id} non cambia`); continue; }
      assert.deepEqual([validi, prima[e.id][i]], [['n2'], ['n1', 'n2', 'n3']], id);
      assert.equal(R.esegui(copia(s), id, n1.id), null, `${id} su un altro non parte`);
      assert.ok(R.esegui(copia(s), id, n2.id), id);
      provate++;
    }
    for (const n of s.nemici) n.marchiato = 1;
    if (!gilda) for (const id of Object.keys(DATI.ulti)) if (DATI.ulti[id].bersaglio === 'nemico') assert.deepEqual(ids(R.bersagliValidi(s, id)), ['n1', 'n2', 'n3'], id);
  }
  assert.ok(provate >= 12, `${provate}`);
  const { s, n1, n2, n3 } = scontro(['scheletro', 'portabara', 'arciere']);
  n2.provoca = 1; n3.marchiato = 1;
  usa(s, 'gladiatrice', 'doppiaLama', n2);
  Object.assign(s, { ulti: 'fuocoIncrociato', energia: 100, fase: 'azione', attore: 'lui' });
  assert.ok(danni(R.lanciaUlti(s, 'fuocoIncrociato', 'n3'), 'n3').length, 'la ulti passa oltre chi provoca');
  assert.equal(n1.pv, 10000);
  assert.equal(n2.provoca, 1, 'e lui continua');
});
test('smette al suo turno, quando viene sbilanciato e quando cade', () => {
  const nuovo = (nodi = []) => { const x = scontro(['scheletro', 'portabara', 'arciere'], { nodi }); agisce(x.s, x.n2, 'provoca'); tocca(x.s, 'lui'); assert.deepEqual(ids(R.bersagliValidi(x.s, 'fendente')), ['n2']); return x; };
  const libero = ({ s, n2 }, come, evento) => { tocca(s, 'lui'); assert.equal(n2.provoca, 0, come); if (n2.pv > 0) assert.ok(evento.some(e => e.id === 'n2' && e.cambi?.provoca === 0), `${come}: si vede`); assert.deepEqual(ids(R.bersagliValidi(s, 'fendente')), ids(R.vivi(s.nemici)), come); };
  const turno = nuovo(), { ev, mossa } = agisce(turno.s, turno.n2);
  assert.equal(mossa.azione, 'attacco'); libero(turno, 'il suo turno', ev);
  const altrui = nuovo(); agisce(altrui.s, altrui.n1); assert.equal(altrui.n2.provoca, 1, 'il turno di un altro non conta');
  const spazzata = nuovo(); libero(spazzata, 'Spazzata', usa(spazzata.s, 'lui', 'spazzata')); assert.ok(spazzata.n2.sbilanciato);
  const senza = nuovo(); usa(senza.s, 'gladiatrice', 'unoDue', senza.n2); assert.equal(senza.n2.provoca, 1, 'Uno-due da solo non sbilancia');
  const uno = nuovo(['unoDueSbilancia']); libero(uno, 'Uno-due con il nodo', usa(uno.s, 'gladiatrice', 'unoDue', uno.n2));
  const critico = nuovo(['criticoSbilancia']); critico.lui.critico = 1; libero(critico, 'criticoSbilancia', usa(critico.s, 'lui', 'fendente', critico.n2)); assert.ok(critico.n2.sbilanciato);
  const cade = nuovo(); cade.n2.pv = 1; usa(cade.s, 'lui', 'fendente', cade.n2); tocca(cade.s, 'lui');
  assert.equal(R.chiProvoca(cade.s), undefined); assert.deepEqual(ids(R.bersagliValidi(cade.s, 'fendente')), ['n1', 'n3']);
});
test('da solo non provoca, e nemmeno quando lo stanno già facendo tutti gli altri: attacca', () => {
  const tank = NUOVI.concat('mirmillone', 'armatura', 'pupazzo', 'secchio', 'annegato', 'valigia').filter(id => DATI.nemici[id].schema.includes('provoca'));
  assert.equal(tank.length, Object.entries(DATI.nemici).filter(([id, n]) => n.schema?.includes('provoca') && !diRibalta.has(id)).length);
  for (const id of tank) {
    assert.equal(DATI.nemici[id].ruolo, 'tank', id);
    const solo = scontro([id]), x = agisce(solo.s, solo.n1, 'provoca');
    assert.deepEqual([x.mossa.azione, x.prevista.azione, solo.n1.provoca], ['attacco', 'attacco', 0], id);
  }
  const { s, n1, n2 } = scontro(['portabara', 'portabara']);
  assert.equal(agisce(s, n1, 'provoca').mossa.azione, 'provoca');
  assert.equal(agisce(s, n2, 'provoca').mossa.azione, 'attacco');
  n1.pv = 0; assert.equal(agisce(s, n2, 'provoca').mossa.azione, 'attacco', 'rimasto solo');
});
test('la legge della Parità non vale su chi provoca, ma sugli altri sì', () => {
  const { s, n1, n2 } = scontro(['gendarme', 'giurato', 'giurato'], { regione: 'tribunale' });
  Object.assign(s.leggi, { attive: ['parita'], prossime: [], ultimi: ['n1', 'n2'] });
  tocca(s, 'lui');
  assert.deepEqual([R.infrante(s, 'fendente', n1), R.infrante(s, 'fendente', n2)], [['parita'], ['parita']]);
  n1.provoca = 1;
  assert.deepEqual(R.infrante(s, 'fendente', n1), []);
  assert.deepEqual(R.vietata(s, 'fendente'), [], 'l\'unico che si può colpire non è vietato');
  for (const n of [n1, n2]) assert.deepEqual(R.infrante(s, 'spazzata', n), ['parita'], 'una mossa su tutti prende anche l\'altro, chiunque sia il primo della fila');
  assert.deepEqual(R.vietata(s, 'spazzata'), ['parita']);
  s.leggi.ultimi = ['n1']; assert.deepEqual(R.vietata(s, 'spazzata'), [], 'lui non conta nemmeno lì');
  s.ulti = 'fuocoIncrociato'; n1.marchiato = 1; assert.deepEqual(R.infrante(s, 'fuocoIncrociato', n1), ['parita'], 'una ulti può scegliere');
  Object.assign(s.leggi, { attive: ['ozio'] });
  assert.deepEqual(R.infrante(s, 'spazzata', n1), []);
});

// --- Chi cura ---
test('cura: una parte della vita al più ferito, o a tutti i feriti; quella fissa ai capi', () => {
  const [singole, tutti] = [false, true].map(t => NUOVI.flatMap(id => DATI.nemici[id].schema.filter(a => A[a].tipo === 'cura' && !!A[a].tutti === t).map(a => [id, a])));
  assert.ok(singole.length >= 7 && tutti.length >= 2);
  for (const [id, a] of singole) {
    const { s, n1, n2, n3, n4 } = scontro([id, 'scheletro', 'arciere', 'bruto']);
    n2.pv = 5000; Object.assign(n3, { pvMax: 4000, pv: 1000 });   // conta quanto manca in proporzione
    const { prevista, mossa, ev } = agisce(s, n1, a), quanto = Math.round(4000 * A[a].parte);
    assert.deepEqual([mossa.azione, mossa.curato, prevista.bersaglio, prevista.cura, n3.pv, n2.pv, n4.pv], [a, 'n3', 'n3', quanto, 1000 + quanto, 5000, 10000], id);
    assert.equal(ev.filter(e => e.tipo === 'cura').length, 1);
  }
  for (const [id, a] of tutti) {
    const { s, n1, n2, n3, n4 } = scontro([id, 'scheletro', 'arciere', 'bruto']);
    n2.pv = 5000; Object.assign(n3, { pvMax: 4000, pv: 3900 });
    const { prevista, mossa } = agisce(s, n1, a);
    assert.deepEqual([mossa.azione, mossa.curati.sort(), prevista.tutti, n2.pv, n3.pv, n4.pv], [a, ['n2', 'n3'], true, 5000 + 10000 * A[a].parte, 4000, 10000], id);
  }
  // Il Negromante: la parte ai suoi, la cura fissa di sempre a guardiani e boss
  const { s, n1, n2, n3 } = scontro(['negromante', 'scheletro', 'guardiano']);
  n2.pv = 1000; n3.pv = 9000;
  assert.equal(agisce(s, n1, 'cura').prevista.cura, 10000 * A.cura.parte); assert.equal(n2.pv, 1000 + 10000 * A.cura.parte);
  n2.pv = 10000;
  const { prevista } = agisce(s, n1, 'cura');
  assert.deepEqual([prevista.bersaglio, prevista.cura, n3.pv], ['n3', A.cura.cura, 9000 + A.cura.cura]);
});
test('chi cura attacca se nessuno è ferito, e due che curano non sprecano la seconda cura', () => {
  const { s, n1, n2, n3 } = scontro(['oliatrice', 'coppiera', 'scheletro']);
  const a = agisce(s, n1, 'oliata');
  assert.deepEqual([a.mossa.azione, a.prevista.azione], ['attacco', 'attacco']);
  n3.pv = 9900;
  Object.assign(s, { fase: 'avanza', attore: null });
  for (const u of [...s.eroi, n3]) u.attesa = 5000;
  Object.assign(n1, { attesa: 1, turni: 0 }); Object.assign(n2, { attesa: 2, turni: 0 });
  const previste = R.previsioni(s), fatte = [1, 2].map(() => R.avanza(s).find(e => e.tipo === 'azioneNemico').azione);
  assert.deepEqual([previste.n1.azione, previste.n2.azione], ['oliata', 'attacco']);
  assert.deepEqual(fatte, ['oliata', 'attacco']);
});

// --- Chi dà scudi ---
test('lo scudo regalato assorbe e basta: non torna intero, non apre la guardia e non rimanda la luce', () => {
  const { s, n1, n2, n3 } = scontro(['scudiera', 'leonessa', 'guardastelle'], { buff: ['eclissi', 'costellazione', 'stellaCadente'] });
  assert.ok(DATI.nemici.leonessa.riverbero, 'la Leonessa rimanderebbe la luce, se lo scudo fosse suo');
  n3.scudo = 0;
  const { prevista, mossa } = agisce(s, n1, 'copreTutti'), dato = 10000 * A.copreTutti.parte;
  assert.deepEqual([mossa.scudati.sort(), n1.scudo, n2.scudo, n1.dono, n2.dono], [['n1', 'n2'], dato, dato, 1, 1]);
  assert.deepEqual([n3.scudo, n3.dono, prevista.scudo, prevista.tutti], [0, 0, dato, true], 'chi ha già il suo scudo no');
  assert.equal(agisce(s, n1, 'copreTutti').mossa.azione, 'attacco', 'ce l\'hanno già tutti');
  // Non basta a romperlo, con una mossa forte
  tocca(s, 'lui');
  n2.scudo = 2000; for (const e of s.eroi) e.pv = 5000;
  assert.deepEqual([R.esitoColpo(s, 'affondo', n2), R.riverberoPrevisto(s, 'affondo', [n2])], [null, []]);
  const ev = usa(s, 'lui', 'affondo', n2), [colpo] = danni(ev, 'n2');
  assert.ok(colpo.assorbito > 0 && colpo.assorbito < 2000);
  assert.deepEqual([colpo.valore, n2.pv, n2.scudo, n2.esposto], [0, 10000, 2000 - colpo.assorbito, 0], 'quello tolto non torna');
  assert.ok(!cè(ev, 'riverbero') && !cè(ev, 'scudoRegge') && s.eroi.every(e => e.pv === 5000));
  // Si rompe: passa quello che avanza, e non resta niente. Nemmeno i buff di chi rompe gli scudi veri
  n2.scudo = 10; tocca(s, 'lui'); s.punti = 2; const energia = s.energia;
  assert.equal(R.esitoColpo(s, 'fendente', n2), 'rompe');
  const rotto = R.esegui(s, 'fendente', 'n2'), altri = danni(rotto, 'n1').length + danni(rotto, 'n3').length;
  assert.ok(rotto.some(e => e.tipo === 'scudoRotto' && e.dono));
  assert.deepEqual([n2.scudo, n2.dono, n2.esposto, altri, s.punti], [0, 0, 0, 0, 2 + DATI.skill.fendente.guadagno], 'non si apre la guardia, e niente Eclissi o Stella cadente');
  assert.equal(n2.pv, 10000 - danni(rotto, 'n2')[0].valore);
  assert.ok(s.energia - energia < DATI.buff.costellazione.energia + 20);
  // Uno scudo suo invece torna e rimanda la luce
  Object.assign(n3, { scudo: 0 }); n3.scudo = R.scudoMassimo(s, n3); for (const e of s.eroi) e.attacco = 1;
  const luce = usa(s, 'lui', 'affondo', n3);
  assert.ok(cè(luce, 'riverbero') && n3.scudo === R.scudoMassimo(s, n3) && s.eroi[0].pv < 5000);
});

// --- Chi rialza ---
test('rianima una volta sola, con meno vita, senza premi doppi, e mai un capo', () => {
  const { s, p, n1, n2 } = scontro(['garante', 'usciere', 'giurato'], { regione: 'tribunale' });
  assert.notEqual(agisce(s, n1, 'cauzione').mossa.azione, 'cauzione', 'nessuno è caduto');
  n2.pv = 1; usa(s, 'lui', 'fendente', n2);
  const premi = copia(s.guadagni), battuti = copia(s.bestiario.volte);
  assert.ok(premi.oroNemici > 0 && battuti.usciere >= 1);
  const { prevista, mossa, ev } = agisce(s, n1, 'cauzione'), nato = ev.find(e => e.tipo === 'evocato'), nuovo = s.nemici.at(-1);
  assert.deepEqual([mossa.azione, mossa.chi, nato.rialza, nato.id, prevista.tipo, prevista.chi, prevista.bersaglio], ['cauzione', 'usciere', 'n2', nuovo.id, 'rianima', 'usciere', 'n2']);
  const { gruppi, torre } = DATI.regioni.tribunale.piani[0], piena = DATI.nemici.usciere.vita * gruppi[s.gruppo].vita * (torre?.vita ?? 1) * (DATI.regioni.tribunale.forza?.vita ?? 1);
  assert.equal(nuovo.pvMax, Math.round(piena * A.cauzione.vita)); assert.equal(nuovo.pv, nuovo.pvMax);
  assert.ok(nuovo.evocato && n1.rianimato && n2.pv === 0);
  siRilegge(p, s, 'dopo una rianimazione');
  nuovo.pv = 1; for (const e of s.eroi) e.pv = 5000;
  usa(s, 'lui', 'fendente', nuovo);
  assert.equal(nuovo.pv, 0);
  assert.deepEqual([s.guadagni, s.bestiario.volte], [premi, battuti], 'i premi erano già stati presi');
  assert.notEqual(agisce(s, n1, 'cauzione').mossa.azione, 'cauzione', 'una volta sola');
  for (const [chi, perché] of [['avvocato', 'un capo'], ['garante', 'chi sa rialzare']]) {
    const x = scontro(['garante', chi, 'giurato'], { regione: 'tribunale' }); x.n2.pv = 0;
    assert.notEqual(agisce(x.s, x.n1, 'cauzione').mossa.azione, 'cauzione', perché);
  }
});

// --- Chi segue i compagni ---
test('chi segue colpisce la stessa persona subito dopo un compagno, una volta tra un suo turno e l\'altro', () => {
  const { s, p, n1, n2, n3, lei } = scontro(['paggio', 'damigella', 'lanciere'], { regione: 'castello' });
  n1.mira = n2.mira = n3.mira = 'lei';
  const segue = ev => ev.filter(e => e.tipo === 'azioneNemico' && e.segue);
  const a = agisce(s, n1);
  assert.deepEqual(segue(a.ev).map(e => [e.id, e.azione, e.bersagli, e.segue]), [['n2', 'stoccata', ['lei'], 'n1']]);
  assert.equal(a.prevista.segue, 'n2');
  assert.deepEqual([danni(a.ev, 'lei').length, 5000 - lei.pv, a.prevista.danno], [2, 100 + 100 * A.stoccata.molt, 100 + 100 * A.stoccata.molt]);
  siRilegge(p, s, 'dopo aver seguito');
  const b = agisce(s, n3);
  assert.deepEqual([segue(b.ev).length, b.prevista.segue], [0, undefined], 'una volta sola');
  const suo = agisce(s, n2);
  assert.deepEqual([suo.mossa.azione, segue(suo.ev).length], ['attacco', 0], 'non segue sé stessa');
  assert.equal(segue(agisce(s, n3).ev).length, 1, 'dopo il suo turno ricomincia');
  // Chi agisce dopo di lei, nella stessa fila, la trova di nuovo pronta
  n2.seguito = true; Object.assign(s, { fase: 'avanza', attore: null });
  for (const u of [...s.eroi, n1]) u.attesa = 5000;
  n2.attesa = 1; n3.attesa = 2;
  assert.equal(R.previsioni(s).n3.segue, 'n2');
  R.avanza(s); assert.equal(segue(R.avanza(s)).length, 1);
  n2.pv = 0; assert.equal(segue(agisce(s, n1).ev).length, 0, 'se è caduta no');
});
test('chi segue non colpisce dopo una parata riuscita, né dopo un colpo su tutti', () => {
  for (const [esito, quante] of [['perfetta', 0], ['blocco', 0], ['fallita', 1]]) {
    const { s, n1, lei } = scontro(['paggio', 'damigella'], { regione: 'castello', compagni: ['assassino', 'chierica'] });
    n1.mira = 'lei'; lei.protetto = 1;
    const { ev } = agisce(s, n1, 'attacco', esito);
    assert.equal(ev.filter(e => e.segue === 'n1').length, quante, esito);
  }
  const { s, n1 } = scontro(['specchiera', 'damigella'], { regione: 'castello' });
  const { ev, prevista } = agisce(s, n1, 'lancioSchegge');
  assert.deepEqual([ev.filter(e => e.segue).length, prevista.segue], [A.lancioSchegge.tutti ? 0 : 1, A.lancioSchegge.tutti ? undefined : 'n2']);
});

// --- Chi esplode ---
test('la Polveriera che cade prima ferisce i suoi e non la squadra', () => {
  const { s, n1, n2, n3 } = scontro(['polveriera', 'incudine', 'fornace']), parte = DATI.nemici.polveriera.scoppia;
  n1.pv = 1; n2.scudo = 500; n2.dono = 1; n3.pv = 100;
  const ev = usa(s, 'lui', 'fendente', n1);
  assert.ok(cè(ev, 'esplosione'));
  assert.deepEqual([n1.pv, n2.pv, n2.scudo, n3.pv], [0, 10000 - Math.round(10000 * parte), 500, 0], 'danno puro, sotto alle difese e allo scudo');
  assert.ok(s.eroi.every(e => e.pv === 5000));
  const due = scontro(['polveriera', 'polveriera', 'incudine']);
  due.n1.pv = 1; due.n2.pv = 100;
  usa(due.s, 'lui', 'fendente', due.n1);
  assert.deepEqual([due.n2.pv, due.n3.pv], [0, 10000 - 2 * Math.round(10000 * parte)], 'una fa scoppiare l\'altra');
});
test('la Polveriera che esplode ferisce tutta la squadra e cade, senza toccare i suoi; i premi arrivano una volta', () => {
  const { s, n1, n2 } = scontro(['polveriera', 'incudine'], { regione: 'fucina' }), oro = s.guadagni.oroNemici;
  const miccia = agisce(s, n1, 'miccia');
  assert.deepEqual([miccia.mossa.azione, miccia.prevista.tipo, miccia.prevista.dannoDopo > 0, n1.inCarica], ['miccia', 'carica', true, true]);
  const { prevista, mossa, ev } = agisce(s, n1);
  assert.deepEqual([mossa.azione, mossa.bersagli, prevista.scoppia], ['scoppio', ids(s.eroi), true]);
  for (const c of prevista.colpi) { assert.deepEqual([c.danno, c.assorbito], tolto(ev, c.id, prevista)); assert.ok(c.danno > 0); }
  assert.deepEqual([n1.pv, n2.pv, ev.filter(e => e.tipo === 'morte' && e.id === 'n1').length], [0, 10000, 1]);
  assert.equal(s.guadagni.oroNemici - oro, DATI.guadagni.oroNemici.polveriera);
  assert.equal(s.fase, 'avanza');
  const sola = scontro(['polveriera']);
  assert.ok(cè(agisce(sola.s, sola.n1, 'scoppio').ev, 'scontroVinto'), 'se era l\'ultima lo scontro è vinto');
});

// --- Chi mescola le carte ---
test('le carte coperte da un nemico comune durano due turni, e finiscono prima se cade', () => {
  const nuovo = () => { const x = scontro(['prestigiatore', 'comparsa'], { regione: 'teatro' }); return { ...x, ...agisce(x.s, x.n1, 'giocoCarte') }; };
  const { s, p, n1, prevista, mossa } = nuovo(), tocco = (x, id) => { for (const u of [...x.eroi, ...x.nemici]) u.attesa = 5000; x.eroi.find(e => e.id === id).attesa = 1; Object.assign(x, { fase: 'avanza', attore: null }); R.avanza(x); };
  assert.deepEqual([mossa.azione, prevista.tipo, prevista.turni], ['giocoCarte', 'mescola', A.giocoCarte.turni]);
  assert.deepEqual([s.carte.turni, s.carte.scambi, s.carte.nascosti.length, s.carte.di], [A.giocoCarte.turni, A.giocoCarte.scambi, A.giocoCarte.nascosti, 'n1']);
  assert.equal(agisce(s, n1, 'giocoCarte').mossa.azione, 'attacco', 'finché ci sono non le rimescola');
  siRilegge(p, s, 'carte coperte, tra un turno e l\'altro');
  for (let i = 0; i < A.giocoCarte.turni; i++) {
    tocco(s, 'lui');
    assert.ok(R.coperte(s), `turno ${i + 1}`);
    siRilegge(p, s, 'carte coperte, nel turno di John');
    while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));
    const skill = s.carte.mazzo.scelta;
    assert.ok(R.esegui(s, skill, R.bersagliValidi(s, skill)[0].id));
  }
  assert.equal(s.carte, undefined);
  const x = nuovo(); x.n1.pv = 1; tocco(x.s, 'lui');
  while (R.coperte(x.s)) R.giraCarta(x.s, R.cartaAutomatica(x.s));
  Object.assign(x.s.carte.mazzo, { scelta: 'fendente' });
  const ev = R.esegui(x.s, 'fendente', 'n1');
  assert.ok(cè(ev, 'carteFinite')); assert.equal(x.s.carte, undefined);
  tocco(x.s, 'lei'); assert.equal(R.coperte(x.s), false);
  const altro = nuovo(); altro.n2.pv = 1; tocco(altro.s, 'gladiatrice'); delete altro.s.carte.mazzo; altro.s.carte.mazzo = null;
  R.esegui(altro.s, 'doppiaLama', 'n2'); assert.ok(altro.s.carte, 'se cade un altro restano');
});

// --- Chi succhia ---
test('Suzione: se il colpo arriva cura il più ferito dei suoi, se è parato no', () => {
  const nuovo = () => { const x = scontro(['sanguisuga', 'rospo'], { compagni: ['assassino', 'chierica'] }); x.n1.mira = 'lei'; x.n2.pv = 5000; return x; };
  const { s, n1, n2, lei } = nuovo(), { prevista, ev } = agisce(s, n1, 'suzione');
  assert.deepEqual([prevista.succhia, prevista.danno, 5000 - lei.pv, n2.pv], [true, 80, 80, 5000 + 10000 * A.suzione.succhia]);
  assert.ok(ev.some(e => e.tipo === 'succhia' && e.curato === 'n2'));
  for (const [esito, cura] of [['perfetta', false], ['blocco', false], ['fallita', true]]) {
    const x = nuovo(); x.lei.protetto = 1;
    const y = agisce(x.s, x.n1, 'suzione', esito);
    assert.deepEqual([cè(y.ev, 'succhia'), x.n2.pv > 5000], [cura, cura], esito);
  }
  const sani = nuovo(); sani.n2.pv = 10000; assert.ok(!cè(agisce(sani.s, sani.n1, 'suzione').ev, 'succhia'), 'nessuno è ferito');
});

// --- Le intenzioni ---
// Come finisce la fila dei nemici che agiscono adesso, uno dopo l'altro: ogni intenzione mostrata prima deve essere quello che succede
function controlla(s, dove, visti) {
  const previste = R.previsioni(s), fatti = new Set();
  while (s.fase === 'avanza') {
    const ev = R.avanza(s), k = ev.findIndex(e => e.tipo === 'azioneNemico');
    if (k < 0) return;
    const a = ev[k], x = previste[a.id], qui = `${dove}: ${a.azione} di ${s.nemici.find(n => n.id === a.id)?.tipo}`;
    if (!x || fatti.has(a.id)) return;         // è appena arrivato, o ha già fatto il turno che si vedeva
    fatti.add(a.id);
    assert.equal(x.azione, a.azione, qui);
    visti[a.azione] = (visti[a.azione] || 0) + 1;
    const { tipo } = A[a.azione], dopo = ev.slice(k);
    if (tipo === 'cura') assert.equal(x.bersaglio, a.curato, qui);
    if (tipo === 'scuda') assert.deepEqual([x.bersaglio, x.scudo], [a.scudati[0], s.nemici.find(n => n.id === a.scudati[0]).scudo], qui);
    if (tipo === 'rianima') assert.deepEqual([x.chi, x.bersaglio], [a.chi, dopo.find(e => e.tipo === 'evocato').rialza], qui);
    if (tipo === 'mescola') assert.equal(x.turni, dopo.find(e => e.tipo === 'carte').turni, qui);
    if (tipo === 'colpo') {
      assert.equal(!!x.segue, dopo.some(e => e.segue), qui);
      if (x.segue) visti.segue = (visti.segue || 0) + 1;
      if (!x.para) for (const c of x.colpi) assert.deepEqual([c.danno, c.assorbito], tolto(dopo, c.id, x), qui);
      if (x.scoppia && !cè(dopo, 'sconfitta')) assert.ok(dopo.some(e => e.id === a.id && e.tipo === 'morte'), qui);
    }
    if (cè(ev, 'risposta')) return;            // chi risponde può cambiare quello che faranno gli altri
  }
}
// Run intere in automatico. guarda: a ogni passo. lunga: quanti colpi reggono i nemici, tutti insieme. rompe: quanto è forte chi li rompe, contro lo scudo più grosso
function gioca(s, guarda, lunga, rompe, massimo = 4000) {
  let scontro = null, i = 0;
  for (; R.inCorso(s) && i < massimo; i++) {
    const questo = s.nemici.length ? [s.piano, s.eroi[0].id, s.nemici[0].id].join() : scontro;
    if (questo !== scontro) {                 // forti quanto basta per arrivare in fondo e vedere scontri di qualche round
      scontro = questo;
      const vita = s.nemici.reduce((t, n) => t + n.pvMax, 0), scudo = Math.max(...s.nemici.map(n => n.scudo)), forza = Math.max(...s.nemici.map(n => n.attacco));
      for (const e of s.eroi) { Object.assign(e, { attacco: Math.max(vita / lunga, scudo * rompe), pvMax: Math.max(e.pvMax, Math.round(30 * forza)) }); e.pv = e.basi.vita = e.pvMax; }
    }
    for (const e of s.eroi) if (e.pv > 0) e.pv = Math.max(e.pv, Math.round(e.pvMax / 2));
    const u = ['azione', 'avanza'].includes(s.fase) && R.ultiAutomatica(s);
    if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') guarda.nemici(s);
    else if (s.fase === 'azione') { while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); guarda.auto(s, R.sceltaAutomatica(s)); }
    else if (s.fase === 'parata') R.risolviParata(s, R.parataAutomatica(s).esito);
    else if (s.fase === 'paga') R.scegliPaga(s, R.pagaAutomatica(s));
    else if (s.fase === 'schieramento') R.entraMeta(s);
    else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else R.riposa(s, 'cura');
  }
  assert.ok(i < massimo, `${s.regione}, piano ${s.piano}: non finisce`);
}
test('ogni mossa di ogni nemico nuovo fa proprio quello che prometteva, con compagni sani, feriti e caduti', () => {
  const visti = {};
  for (const id of NUOVI) for (const [i, azione] of DATI.nemici[id].schema.entries()) for (const come of ['sani', 'feriti', 'caduti']) for (const accanto of [['usciere', 'giurato'], ['damigella', 'incudine']]) {
    const { s, n1, n2, n3 } = scontro([id, ...accanto], { regione: 'tribunale' });
    s.leggi.attive = [];
    if (come !== 'sani') Object.assign(n3, { pvMax: 7000, pv: 1500 });
    if (come === 'caduti') { n2.pv = 1; usa(s, 'gladiatrice', 'doppiaLama', n2); }
    for (const u of [...s.eroi, ...s.nemici]) u.attesa = 5000;
    Object.assign(n1, { attesa: 1, turni: i }); Object.assign(s, { fase: 'avanza', attore: null });
    const prima = visti[azione] || 0;
    controlla(s, `${id}, ${come}`, visti);
    if (come === 'feriti') assert.ok(visti[azione] > prima || A[azione].tipo === 'rianima', `${id}: ${azione} non si è vista`);
  }
  for (const id of NUOVI) for (const a of DATI.nemici[id].schema) assert.ok(visti[a] > 0, a);
  assert.ok(visti.segue > 5, `${visti.segue}`);
});
test('Auto, della storia e della gilda, colpisce chi provoca o tutti, anche quando vorrebbe un altro', () => {
  for (const gilda of [false, true]) for (const regione of ['cripta', 'arena', 'tribunale']) for (const extra of gilda ? [[]] : [['chierica', 'pietra', 'gladiatrice'], ['prefica', 'fuochista', 'assassino']]) for (const nodi of [[], Object.keys(DATI.nodi)]) for (const punti of [0, 1, 3, 6]) {
    const { s, n2, n3 } = scontro(['scheletro', 'portabara', 'arciere'], { regione, compagni: extra, gilda, nodi });
    if (s.leggi) Object.assign(s.leggi, { attive: ['parita'], ultimi: ['n1', 'n2'] });
    n2.provoca = 1; n3.pv = 1; n3.marchiato = 1;       // il bersaglio più comodo è un altro
    for (const e of s.eroi) {
      tocca(s, e.id); s.punti = punti;
      for (const ripetuta of [null, ...D.personaggi[e.id].skill]) {
        e.ultima = ripetuta; s.noia = 0;    // nell'Arena ripeterla annoia: Auto cambia mossa
        const m = R.sceltaAutomatica(s), dove = `${regione}, ${e.id}, ${punti} punti: ${m.skill} su ${m.bersaglio}`;
        if (D.skill[m.skill]?.bersaglio === 'nemico' && m.bersaglio) assert.equal(m.bersaglio, 'n2', dove);
        assert.ok(R.esegui(copia(s), m.skill, m.bersaglio), dove);
      }
    }
  }
});
test('run intere in ogni zona, anche con la gilda: le intenzioni sono esatte, Auto sceglie sempre un bersaglio valido e ogni stato si rilegge', () => {
  const visti = {}, stati = {}, obbligati = { storia: 0, gilda: 0 }, tutti = Object.keys(DATI.gilda.personaggi), sei = giro => (giro % 2 ? tutti.slice(-DATI.gilda.massimo) : tutti.slice(0, DATI.gilda.massimo));   // in campo ne vanno sei: una volta i primi, una volta gli ultimi
  for (const regione of Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio).filter(id => !R.conBravura(id))) for (let seme = 0; seme < 8; seme++) {
    const p = progressi(seme % 3 === 1 ? Object.keys(DATI.nodi) : []), gilda = seme % 4 === 3 && !R.conMete(regione) && !R.soloStoria(regione);
    if (!gilda) Object.assign(p, { gilda: p.gilda && p.gilda.filter(id => DATI.gilda.personaggi[id].dopo !== regione) }).completate[regione] = 0;   // chi arriva finita questa regione non c'è ancora
    for (const id of R.squadra(p).slice(2)) R.lasciaRecluta(p, id);
    if (R.conAperture(regione)) assert.ok(R.rapisci(p), regione);   // il Mezzanino si apre per chi manca, che adesso è lì
    for (let i = 0; i < 3; i++) R.scegliRecluta(p, COMPAGNI[(seme * 2 + i * (1 + seme % 2)) % COMPAGNI.length]);
    const s = gilda ? R.iniziaGilda(p, seme, regione, sei(seme >> 2)) : R.iniziaRun(p, seme, false, regione);
    assert.ok(s, regione);
    gioca(s, {
      nemici: () => {
        for (const [stato, c] of Object.entries({ provoca: R.chiProvoca(s), dono: s.nemici.some(n => n.pv > 0 && n.dono), seguito: s.nemici.some(n => n.pv > 0 && n.seguito), rianimato: s.nemici.some(n => n.rianimato), carte: s.carte?.di, inCarica: s.nemici.some(n => n.tipo === 'polveriera' && n.inCarica) })) if (c) {
          if ((stati[stato] = (stati[stato] || 0) + 1) % 10 === 1) siRilegge(p, s, `${regione} ${seme}: ${stato}`);
        }
        controlla(s, `${regione} ${seme}, piano ${s.piano}`, visti);
      },
      auto: (_, m) => {
        const validi = R.bersagliValidi(s, m.skill);
        if (m.bersaglio) assert.ok(validi.some(b => b.id === m.bersaglio), `${regione} ${seme}: ${s.attore} usa ${m.skill} su ${m.bersaglio}`);
        if (R.chiProvoca(s) && R.vivi(s.nemici).length > 1) obbligati[s.gilda ? 'gilda' : 'storia']++;
        assert.ok(R.esegui(s, m.skill, m.bersaglio), `${regione} ${seme}: ${m.skill} ${m.bersaglio}`);
      },
    }, s.gilda ? 60 : 20 + seme % 3 * 20, seme % 2 ? 2 : 4);
  }
  for (const tipo of ['provoca', 'cura', 'scuda', 'rianima', 'mescola']) assert.ok(Object.keys(visti).some(a => A[a]?.tipo === tipo), `mai visto: ${tipo}`);
  assert.ok(visti.suzione && visti.scoppio && visti.segue > 10, `${visti.suzione} ${visti.scoppio} ${visti.segue}`);
  for (const k of ['provoca', 'dono', 'seguito', 'rianimato', 'carte', 'inCarica']) assert.ok(stati[k] > 0, `mai visto: ${k}`);
  assert.ok(obbligati.storia > 100 && obbligati.gilda > 10, JSON.stringify(obbligati));
});
test('le intenzioni sanno chi brucia, chi è già guarito e chi provoca prima degli altri', () => {
  const fila = (s, ...chi) => { for (const u of [...s.eroi, ...s.nemici]) u.attesa = 5000; chi.forEach((n, i) => Object.assign(n, { attesa: 1 + i, turni: 0 })); Object.assign(s, { fase: 'avanza', attore: null }); };
  const prova = (nome, tipi, prepara, attese) => {
    const { s, ...altri } = scontro(tipi), chi = s.nemici.slice(0, attese.length);
    fila(s, ...chi); prepara(altri, s);
    const previste = R.previsioni(s), vere = {};
    for (let i = 0; i < chi.length && s.fase === 'avanza'; i++) for (const e of R.avanza(s)) if (e.tipo === 'azioneNemico' && !e.segue) vere[e.id] = e.azione;
    assert.deepEqual([chi.map(n => previste[n.id].azione), chi.map(n => vere[n.id] ?? null)], [attese, attese], nome);
  };
  prova('due tank da soli: il secondo attacca', ['portabara', 'incudine'], () => {}, ['provoca', 'attacco']);
  prova('chi smette al suo turno non conta più', ['portabara', 'incudine'], ({ n1 }) => Object.assign(n1, { provoca: 1, turni: 1 }), ['attacco', 'provoca']);
  prova('una cura su tutti lascia l\'altra senza feriti', ['lunaria', 'oliatrice', 'scheletro'], ({ n3 }) => { n3.pv = 9000; }, ['chiaroDiLuna', 'attacco']);
  prova('la suzione guarisce l\'ultimo ferito', ['sanguisuga', 'oliatrice', 'scheletro'], ({ n3 }) => { n3.pv = 9000; }, ['suzione', 'attacco']);
  prova('chi brucia a inizio turno è ferito', ['oliatrice', 'scheletro'], ({ n1 }) => { n1.fuoco = 1; }, ['oliata', 'attacco']);
  prova('due che danno scudi', ['scudiera', 'scudiera', 'scheletro'], () => {}, ['copreTutti', 'attacco']);
  prova('due che mescolano', ['prestigiatore', 'prestigiatore'], () => {}, ['giocoCarte', 'attacco']);
});

// --- Salvataggi ---
test('ogni stato dei ruoli si salva a metà scontro e si rilegge uguale; una run di prima dei ruoli riprende', () => {
  const casi = { provoca: [['portabara', 'scheletro'], 'provoca'], dono: [['scudiera', 'mirmillone'], 'copreTutti'], miccia: [['polveriera', 'automa'], 'miccia'], scoppio: [['polveriera', 'automa'], 'scoppio'], carte: [['prestigiatore', 'comparsa'], 'giocoCarte'], succhia: [['sanguisuga', 'rospo'], 'suzione'] };
  for (const [nome, [tipi, azione]] of Object.entries(casi)) {
    const { p, s, n1, n2 } = scontro(tipi);
    n2.pv = 4000;
    assert.equal(agisce(s, n1, azione).mossa.azione, azione);
    assert.equal(s.fase, 'avanza');
    siRilegge(p, s, nome);
  }
  const p = progressi(), s = R.nuovaRun(3, p, false, 'cripta'), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  v.versione = 53;
  for (const n of v.run.nemici) { delete n.provoca; delete n.dono; }
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(letto.convertito);
  assert.deepEqual(letto.run, JSON.parse(R.scriviSalvataggio(p, {}, s)).run);
});

test('la Polveriera rimasta sola che si porta via tutta la squadra ha vinto', () => {
  const { s, n1 } = scontro(['polveriera']);
  for (const e of s.eroi) Object.assign(e, { pv: 1, scudo: 0 });
  assert.ok(agisce(s, n1, 'scoppio').prevista.cade);
  assert.deepEqual([s.fase, n1.pv], ['sconfitta', 0]);
});
test('chi segue il Randagio si vede nella sua intenzione, chiunque lui colpisca', () => {
  const { s, n1, n2 } = scontro(['randagio', 'damigella'], { regione: 'castello' });
  assert.ok(R.previsioni(s)[n1.id]);
  const prima = Object.fromEntries(s.eroi.map(e => [e.id, e.pv])), { prevista } = agisce(s, n1, DATI.nemici.randagio.schema[0]);
  assert.equal(prevista.segue, n2.id);
  const preso = s.eroi.find(e => e.pv < prima[e.id]);
  assert.equal(prevista.colpi.find(c => c.id === preso.id).danno, prima[preso.id] - preso.pv);
});
test('chi brucia a inizio turno e cambia barra non chiama più le cure di chi agisce dopo', () => {
  const { s, n1, n2 } = scontro(['maschera', 'rammendatrice'], { regione: 'teatro' });
  Object.assign(n1, { barra: 1, pv: 10, ferita: 5000, attesa: 1 }); Object.assign(n2, { attesa: 2, turni: DATI.nemici.rammendatrice.schema.indexOf('rammendo') });
  for (const e of s.eroi) e.attesa = 100;
  s.attore = null; s.fase = 'avanza';
  const prevista = R.previsioni(s)[n2.id];
  R.avanza(s); assert.equal(n1.barra, 2); assert.equal(n1.pv, n1.pvMax);
  const mossa = R.avanza(s).find(e => e.tipo === 'azioneNemico');
  assert.deepEqual([mossa.id, mossa.azione], [n2.id, prevista.azione]);
});

// --- Dati e testi ---
test('ogni nemico ha nome, nome breve, oro e un ruolo che esiste, e ogni sua mossa un testo, in tutte e due le lingue', () => {
  const daZona = [...new Set(Object.keys(VERI.regioni).flatMap(R.nemiciDi))];
  for (const id of NUOVI) assert.ok(daZona.includes(id), `${id} non si incontra mai`);
  for (const id of daZona) {
    const n = DATI.nemici[id], mosse = new Set([...n.schema, ...(n.segue ? [n.segue] : []), ...(n.atti || []).flat(), ...(n.lati || []).flat(2), ...(n.fase2?.schema || [])]);
    for (const a of mosse) if (A[a].riserva) mosse.add(A[a].riserva);
    assert.ok(n.ruolo === undefined || RUOLI.includes(n.ruolo), `${id}: ${n.ruolo}`);
    assert.ok(DATI.guadagni.oroNemici[id] > 0, `${id}: oro`);
    for (const lingua of ['en', 'it']) {
      const T = TESTI[lingua];
      assert.ok(T.nemici[id]?.nome && T.nemici[id].breve, `${lingua} ${id}`);
      for (const a of mosse) assert.ok(T.azioniNemici[a], `${lingua} ${a}`);
    }
  }
  for (const id of NUOVI) if (id !== 'polveriera') assert.ok(DATI.nemici[id].ruolo, id);
  for (const id of daZona) { const cura = DATI.nemici[id].schema.some(a => ['cura', 'rianima'].includes(A[a].tipo) || A[a].succhia); if (cura && !DATI.nemici[id].capo) assert.equal(DATI.nemici[id].ruolo, 'healer', id); }
});
test('dalla Cripta al Pozzo, dal piano 6 in poi: quasi tutti i gruppi hanno chi cura, ogni piano chi provoca, e dove si entra in cinque i nemici sono 4 o 5', () => {
  const regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio), zone = regioni.slice(0, regioni.indexOf('pozzo') + 1), ha = (g, ruolo) => g.nemici.some(t => DATI.nemici[t].ruolo === ruolo);
  assert.deepEqual(zone, ['cripta', 'fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'giardino', 'pozzo']);
  for (const zona of zone) DATI.regioni[zona].piani.forEach((piano, i) => {
    const gruppi = piano.gruppi || piano.mete?.flat(), dove = `${zona}, piano ${i + 1}`;
    if (!gruppi || gruppi.every(g => g.nemici.some(t => DATI.nemici[t].capo))) return;
    if (['osservatorio', 'teatro', 'tribunale'].includes(zona)) assert.ok(gruppi.every(g => g.nemici.length >= 4 && g.nemici.length <= 5), dove);
    if (i < 5) return;
    assert.ok(gruppi.filter(g => ha(g, 'healer')).length >= gruppi.length * 0.75, `${dove}: chi cura`);
    for (const m of piano.mete || [gruppi]) assert.ok(m.some(g => ha(g, 'tank')), `${dove}: chi provoca`);
  });
});
