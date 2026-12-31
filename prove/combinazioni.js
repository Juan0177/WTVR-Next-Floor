// Che cosa fanno insieme i personaggi di una squadra, chi manca, e se è vero quello che c'è scritto. node --test prove/combinazioni.js
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')({ difese: false });
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, STORIA = Object.keys(DATI.personaggi), GILDA = Object.keys(DATI.gilda.personaggi), TUTTI = [...STORIA, ...GILDA], MOSSE = Object.keys(DATI.combinazioni), REAZIONI = DATI.elementi.reazioni;
const copia = x => JSON.parse(JSON.stringify(x)), vicino = (a, b, detto = '') => assert.ok(Math.abs(a - b) <= 1, `${detto} ${a} contro ${b}`);

function progressi({ finite = Object.keys(DATI.regioni), nodi = [], comprate = R.ultiInVendita } = {}) {
  const p = R.nuoviProgressi();
  for (const id of finite) p.completate[id] = 1;
  return Object.assign(p, { reclute: STORIA.filter(id => D.personaggi[id].ruolo !== 'protagonista'), gilda: [...GILDA], nodi, ultiComprate: [...comprate] });
}
const di = (squadra, conosciuti = TUTTI, p = progressi()) => R.combinazioni(p, squadra, conosciuti);
const trova = (lista, id) => lista.find(x => x.id === id), attive = lista => lista.filter(x => x.attiva).map(x => x.id);
// Uno scontro con nemici fermi e forti. chi: gli id in squadra, della storia o della gilda
function scontro(chi, quanti = 1) {
  const p = progressi(), s = chi.some(R.dellaGilda) ? R.iniziaGilda(p, 7, 'cripta', chi) : R.nuovaRun(7, p, false, 'cripta', 0, null, chi), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 50, mira: chi[0], turni: 0, attesa: 500 }));
  for (const e of s.eroi) Object.assign(e, { critico: 0, eccesso: 0, critDanno: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 500 });
  const usa = (id, skill, b = s.nemici[0]) => { Object.assign(s, { fase: 'azione', attore: id, punti: 3 }); const ev = R.esegui(s, skill, b.id); assert.ok(ev, `${skill} non si può usare`); return ev; };
  const subisce = mira => { const [n] = s.nemici; for (const x of [...s.eroi, n]) x.attesa = 500; Object.assign(n, { attesa: 1, mira, turni: 0 }); Object.assign(s, { fase: 'avanza', attore: null }); return R.avanza(s); };
  return { s, n: s.nemici[0], usa, subisce, ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id).map(e => e.valore), risposte = ev => ev.filter(e => e.tipo === 'risposta').map(e => `${e.id} ${e.risposta}`);

test('ogni voce parla di personaggi che esistono, tutti della stessa squadra', () => {
  assert.ok(MOSSE.length <= 9);
  for (const id of MOSSE) {
    const { tra } = DATI.combinazioni[id];
    assert.ok(tra.length > 1 && new Set(tra).size === tra.length, id);
    assert.ok([STORIA, GILDA].some(l => tra.every(x => l.includes(x))), id);
    assert.ok(!(id in D.sinergie) && !(id in D.ulti) && !(id in REAZIONI), `${id} c'è già`);
  }
});
test('John e Jane da soli: le loro due sono attive, delle altre si dice chi manca', () => {
  const l = di(['lui', 'lei'], STORIA);
  assert.deepEqual(l.map(x => x.id), ['marchioAffondo', 'spallaASpalla', 'soffiareSulFuoco']);
  assert.deepEqual(attive(l), ['marchioAffondo', 'spallaASpalla']);
  assert.deepEqual(trova(l, 'marchioAffondo'), { id: 'marchioAffondo', tipo: 'mosse', tra: ['lui', 'lei'], attiva: true, manca: [], chiusa: null, daComprare: false });
  assert.deepEqual(trova(l, 'soffiareSulFuoco').manca, ['fuochista']);
  assert.deepEqual(di(['lui', 'lei'], ['lui', 'lei', 'chierica']).map(x => x.id), ['marchioAffondo', 'spallaASpalla'], 'di chi non si conosce non si dice niente');
  assert.deepEqual(di([], TUTTI), []);
});
test('con Rocco: mosse, sinergie e ulti in due, in quest\'ordine e con chi è in squadra davanti', () => {
  const l = di(['lui', 'lei', 'pietra'], STORIA), tipi = ['mosse', 'sinergia', 'insieme', 'reazione'];
  assert.deepEqual(l.map(x => tipi.indexOf(x.tipo)), l.map(x => tipi.indexOf(x.tipo)).sort());
  assert.deepEqual(l.filter(x => x.tipo === 'sinergia').map(x => x.id), Object.keys(DATI.sinergie));
  assert.deepEqual(l.filter(x => x.tipo === 'insieme').map(x => x.id), R.inDuePer('pietra'));
  assert.deepEqual([trova(l, 'rocciaLame').tra, trova(l, 'rocciaLame').manca], [['pietra', 'gladiatrice'], ['gladiatrice']]);
  assert.deepEqual(trova(di(['gladiatrice'], STORIA), 'rocciaLame').tra, ['gladiatrice', 'pietra']);
  assert.ok(trova(di(['lui', 'lei', 'pietra', 'fuochista'], STORIA), 'pietraRovente').attiva);
});
test('una ulti in due resta chiusa finché non si finisce la sua regione e non la si compra, anche con tutti e due in squadra', () => {
  const conDopo = R.ultiInDue.filter(id => D.ulti[id].dopo);
  assert.ok(conDopo.some(id => R.dellaGilda(D.ulti[id].di)) && conDopo.some(id => !R.dellaGilda(D.ulti[id].di)));
  for (const id of R.ultiInDue) {
    const k = D.ulti[id], due = [k.di, k.con], stato = come => { const { attiva, chiusa, daComprare, manca } = trova(di(due, TUTTI, progressi(come)), id); return [attiva, chiusa, daComprare, manca]; };
    assert.deepEqual(stato({ finite: [], comprate: [] }), [false, k.dopo ?? null, true, []], id);
    assert.deepEqual(stato({ comprate: R.ultiInVendita.filter(x => x !== id) }), [false, null, true, []], id);
    assert.deepEqual(stato(), [true, null, false, []], id);
    assert.deepEqual(trova(di([k.con]), id).manca, [k.di], id);
  }
});
test('le reazioni: basta uno per elemento, e se ne manca uno si dice chi lo porta', () => {
  const l = di(['vera', 'marina'], GILDA), elemento = x => GILDA.filter(id => D.personaggi[id].elemento === x);
  assert.deepEqual(attive(l.filter(x => x.tipo === 'reazione')), ['vapore']);
  assert.deepEqual(trova(l, 'vapore'), { id: 'vapore', tipo: 'reazione', tra: ['vera', 'marina', ...[...elemento('fuoco'), ...elemento('acqua')].filter(id => !['vera', 'marina'].includes(id))], elementi: ['fuoco', 'acqua'], attiva: true, manca: [], chiusa: null, daComprare: false });
  assert.deepEqual(trova(l, 'rogo').manca, elemento('natura'));
  assert.deepEqual(trova(di(['nerina', 'vera'], GILDA), 'rogo').tra, ['vera', 'nerina', ...[...elemento('fuoco'), ...elemento('natura')].filter(id => !['vera', 'nerina'].includes(id))]);
  assert.ok(!trova(l, 'corrosione'), 'non riguarda nessuno dei due');
  assert.deepEqual(di(['vera'], ['vera', 'marina']).filter(x => x.tipo === 'reazione').map(x => x.id), ['vapore'], 'serve qualcuno che si conosce per ogni elemento');
  assert.equal(attive(di(GILDA, GILDA)).length, di(GILDA, GILDA).length, 'in sei c\'è tutto');
});
test('squadra mista: John e Jane separati non hanno niente di attivo che vuole tutti e due', () => {
  const l = di(['lui', 'pietra', 'fuochista', 'vera', 'tullio', 'selva']);
  for (const x of l) assert.equal(x.attiva, !x.manca.length && !x.chiusa && !x.daComprare, x.id);
  for (const id of MOSSE.filter(x => DATI.combinazioni[x].tra.includes('lei'))) assert.deepEqual([trova(l, id).attiva, trova(l, id).manca], [false, ['lei']], id);
  assert.deepEqual(attive(l), ['micciaTuono', 'pietraRovente', 'detonazione', 'rogo', 'corrosione']);
  assert.deepEqual(trova(l, 'acquaRadici').manca, ['marina']);
  const altra = di(['lei', 'chierica', 'gladiatrice', 'assassino', 'marina', 'nerina']);
  assert.ok(altra.every(x => x.tra.length > 1 && (x.attiva || x.manca.length)));
});
test('non cambia né i progressi né gli elenchi che riceve', () => {
  const p = progressi(), prima = copia(p), chi = Object.freeze(['lei', 'lui', 'vera']), noti = Object.freeze([...TUTTI]), dati = copia(DATI);
  for (const x of R.combinazioni(p, chi, noti)) { x.tra.push('?'); x.manca.push('?'); x.elementi?.push('?'); }
  assert.deepEqual([p, DATI], [prima, dati]);
});

test('è vero: Marchio e Affondo, Spazzata e il colpo di Jane', () => {
  const { moltMarchiato, moltSbilanciato } = R.valoriCombinazione(progressi(), 'marchioAffondo');
  const colpo = (chi, skill, prima) => { const x = scontro(['lui', 'lei']); if (prima) x.usa(...prima); x.s.intesa = 0; return danni(x.usa(chi, skill), 'p0')[0]; };
  vicino(colpo('lui', 'affondo', ['lei', 'marchio']), colpo('lui', 'affondo') * moltMarchiato);
  vicino(colpo('lei', 'freccia', ['lui', 'spazzata']), colpo('lei', 'freccia') * moltSbilanciato);
});
test('è vero: John prende il colpo per Jane e lei risponde, una volta per turno', () => {
  const x = scontro(['lui', 'lei']);
  Object.assign(x.lui, { guardia: 1 }); Object.assign(x.lei, { copertura: 1 });
  const ev = x.subisce('lei');
  assert.ok(danni(ev, 'lui').length && !danni(ev, 'lei').length);
  assert.deepEqual(risposte(ev), ['lei copertura']);
  assert.deepEqual([x.lui.guardia, x.lei.copertura], [0, 0]);
});
test('è vero: Livia risponde a chi colpisce Rocco, Uno-due fa colpire lui e Agguato toglie danno', () => {
  const { colpi, percento } = R.valoriCombinazione(progressi(), 'rocciaLame'), colpito = agguato => { const x = scontro(['lui', 'lei', 'pietra', 'gladiatrice']); Object.assign(x.gladiatrice, { fuoriTurno: colpi, agguato }); return { x, ev: x.subisce('pietra') }; };
  const { x, ev } = colpito(0);
  assert.deepEqual([risposte(ev), x.gladiatrice.fuoriTurno], [['gladiatrice fuoriTurno'], colpi - 1]);
  vicino(danni(colpito(1).ev, 'pietra')[0], danni(ev, 'pietra')[0] * (1 - percento / 100));
  assert.deepEqual(risposte(x.usa('gladiatrice', 'unoDue')), ['pietra insieme']);
});
test('è vero: ogni combo accende le braci di Brando', () => {
  const { braci } = R.valoriCombinazione(progressi(), 'soffiareSulFuoco'), x = scontro(['lui', 'lei', 'fuochista']);
  x.usa('lei', 'marchio');
  assert.equal(x.n.braci, 0);
  x.usa('lui', 'affondo');
  assert.equal(x.n.braci, braci);
});
test('è vero: dopo ogni reazione di Vera colpisce Tullio, e le reazioni di lei fanno di più', () => {
  const { percento, colpi } = R.valoriCombinazione(progressi(), 'micciaTuono'), x = scontro(['vera', 'tullio']);
  x.tullio.tuono = colpi; x.n.traccia = 'fulmine';
  for (let i = 1; i <= colpi + 1; i++) {      // il Tuono lascia una traccia nuova, e il colpo dopo di Vera reagisce ancora
    x.s.risonanza = 0;
    const ev = x.usa('vera', 'dardo'), reazione = ev.find(e => e.tipo === 'danno' && e.reazione === 'detonazione');
    assert.deepEqual(risposte(ev), i <= colpi ? ['tullio tuono'] : [], `colpo ${i}`);
    vicino(reazione.valore, 100 * REAZIONI.detonazione.molt * (1 + percento / 100));
  }
});
test('è vero: con Selva in piedi la Fioritura cura di più', () => {
  const { percento, percentoPrima } = R.valoriCombinazione(progressi(), 'acquaRadici');
  for (const [pv, quanto] of [[1000, percento], [0, percentoPrima]]) {
    const x = scontro(['marina', 'selva']);
    x.n.traccia = 'natura'; x.marina.pv = 100; x.selva.pv = pv;
    x.usa('marina', 'onda');
    vicino(x.marina.pv, 100 + quanto * 10);
  }
});

test('i numeri seguono i nodi che si hanno', () => {
  const senza = progressi(), con = progressi({ nodi: ['guardiaDoppia', 'coperturaDoppia', 'terzaRisposta', 'spallaDura', 'micciaRapida', 'quartoTuono', 'radiciLarghe'] });
  for (const id of ['spallaASpalla', 'rocciaLame', 'micciaTuono', 'acquaRadici']) {
    const [a, b] = [senza, con].map(p => R.valoriCombinazione(p, id));
    for (const k of Object.keys(a)) if (k !== 'percentoPrima') assert.ok(b[k] > a[k], `${id}: ${k}`);
  }
});
test('i testi ci sono in tutte e due le lingue, corti e senza segnaposto rimasti', () => {
  const nodi = Object.keys(D.nodi);
  for (const l of Object.keys(TESTI)) {
    assert.deepEqual(Object.keys(TESTI[l].grafica.combinazioni), MOSSE, l);
    for (const id of MOSSE) for (const p of [progressi(), progressi({ nodi })]) {
      const { nome } = TESTI[l].grafica.combinazioni[id], testo = traduci(l, `grafica.combinazioni.${id}.testo`, R.valoriCombinazione(p, id));
      assert.ok(nome.length <= 18, nome);
      assert.ok(testo.length <= 130, `${testo.length}: ${testo}`);
      assert.doesNotMatch(nome + testo, /undefined|NaN|[{}–—]/);
      assert.match(testo, /\d/, 'dice almeno un numero, preso dalle regole');
      assert.doesNotMatch(TESTI[l].grafica.combinazioni[id].testo.replace(/\{\w+\}/g, ''), /\d/, 'nessun numero scritto a mano');
      const altro = traduci(l, `grafica.combinazioni.${id}.testo`, { ...R.valoriCombinazione(p, id), ...Object.fromEntries(DATI.combinazioni[id].tra.map(x => [x, `<${x}>`])) });
      for (const x of DATI.combinazioni[id].tra) assert.ok(altro.includes(`<${x}>`), `${id}: non nomina ${x}`);
    }
  }
});
