// Il gear per le ulti: quattro pezzi a testa, sette per John e Jane, che ne hanno tre per quando sono rimasti senza l'altro. node --test prove/gear-ulti.js
const test = require('node:test'), assert = require('node:assert/strict');
const { TESTI, DATI, R, Partita, schermata } = require('./schermata'), { gildaCresciuta, tutteLeUlti } = require('./carica'), { primaDeiLivelli } = require('./gear-vecchio'), D = R.dati;
const PEZZI = Object.keys(D.gear).filter(id => D.gear[id].come), TUTTI = Object.keys(D.personaggi), SEI = Object.keys(DATI.gilda.personaggi), di = id => PEZZI.filter(g => D.gear[g].per === id), SOLI = PEZZI.filter(g => D.ulti[D.gear[g].ulti]?.sola);
function finita() {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 1;
  p.reclute = TUTTI.filter(id => DATI.personaggi[id]?.arrivo || DATI.personaggi[id]?.comprabile);
  Object.assign(p, { oro: 1e7, quest: 3, ingaggi: [...R.capitoli], nodi: Object.keys(DATI.nodi).filter(id => !DATI.nodi[id].su) });   // senza i nodi che cambiano le ulti: qui contano i pezzi
  for (const id in p.gear) if (D.gear[id].iniziale) p.gear[id] = D.gear[id].livelli.length;
  R.costruisciGilda(p); for (const id of SEI) assert.ok(R.arruola(p, id)); gildaCresciuta(R, p);
  return tutteLeUlti(R, p);
}
const mette = (p, ...pezzi) => { for (const id of pezzi) { while (R.compra(p, id)); assert.ok(R.equipaggia(p, id), id); } return p; };
// Una run con dentro chi serve per quella ulti, e la ulti già scelta. Quelle in solitaria vogliono la prima Stampede vinta, e John o Jane senza l'altro
function pronta(p, ulti) {
  const { di: chi, con, torna, sola } = D.ulti[ulti], gilda = chi && SEI.includes(chi);
  if (sola) p.stampede.vinte = 1;
  if (chi && !con) assert.ok(R.scegliPropria(p, chi, ulti)); else if (!chi) assert.ok(R.scegliUlti(p, torna || ulti));
  for (const id of [chi, con]) if (id && !gilda) p[D.personaggi[id].ruolo] = id;
  const s = sola ? R.nuovaRun(5, p, false, 'cripta', 0, null, [chi, 'chierica']) : gilda ? R.iniziaGilda(p, 5, 'cripta', con ? [chi, con] : [chi]) : R.iniziaRun(p, 5, false, 'cripta');
  if (torna) s.ulti = ulti;
  for (const n of s.nemici) Object.assign(n, { pv: 1e9, pvMax: 1e9, marchiato: 1 });
  for (const e of s.eroi) { e.energia = e.energiaMassima; e.critico = -5; e.pv = Math.round(e.pvMax / 2); }
  Object.assign(s, { fase: 'azione', attore: chi || s.guida, energia: 1000, punti: ulti === 'tuttoONiente' ? 3 : 1 });
  return s;
}
const lancia = (s, ulti) => { const ev = R.lanciaUlti(s, ulti, s.nemici[0].id); assert.ok(ev, `${ulti}: ${R.bloccoUlti(s, ulti)}`); return ev; };

test('quattro a testa, due armi e due armature, e sette per John e Jane: uno per ogni ulti', () => {
  for (const id of TUTTI) assert.deepEqual(di(id).map(g => D.gear[g].slot).sort(), ['lui', 'lei'].includes(id) ? [...Array(4).fill('arma'), ...Array(3).fill('armatura')] : ['arma', 'arma', 'armatura', 'armatura'], id);
  for (const id of ['lui', 'lei']) assert.deepEqual(SOLI.filter(g => D.gear[g].per === id).map(g => D.gear[g].slot).sort(), ['arma', 'arma', 'armatura'], `${id}, in solitaria`);
  const serviti = PEZZI.map(g => D.gear[g].ulti).filter(Boolean).sort(), sole = Object.keys(D.ulti).filter(id => !D.ulti[id].con).sort();
  assert.deepEqual([...new Set(serviti)], sole);
  assert.deepEqual(serviti.filter((id, i) => serviti.indexOf(id) !== i), ['bloodCurse'], 'solo la Prefica ne ha due per la stessa: di ulti sue ne ha due e non tre');
  const inDue = PEZZI.filter(g => D.gear[g].inDue).map(g => D.gear[g].per).sort();
  assert.deepEqual(inDue, TUTTI.filter(id => !['lui', 'lei'].includes(id)).sort());
  for (const g of PEZZI) { const { ulti, per } = D.gear[g]; if (ulti && D.ulti[ulti].di) assert.equal(D.ulti[ulti].di, per, g); }
});
test('attacco, vita e prezzo sono quelli del pezzo di partenza, livello per livello: di suo hanno la zona in cui arrivano e quanto costa comprarli', () => {
  for (const g of PEZZI) {
    const { come, da, livelli, prime, effetti = {} } = D.gear[g], suo = D.gear[come], prima = suo.tappe.find(x => x.dopo === da).fino;
    assert.equal(livelli.length, suo.livelli.length, g);
    assert.deepEqual(prime, suo.prime.filter(n => n >= prima), g);
    const acquisto = Math.round(suo.livelli.filter(l => l.dopo === da).reduce((t, l) => t + l.prezzo, 0) * DATI.crescitaGear.acquisto);
    // prima della loro zona crescono come il pezzo di partenza solo le voci che salgono a ogni livello: critico, riflesso e il resto sono da subito quelli con cui arrivano
    const fissi = Object.fromEntries(Object.entries(suo.livelli[prima - 1]).filter(([k]) => !['attacco', 'resaVita', 'resaDifesa', 'vita', 'difesa', 'curaLuce', 'curaPiu', 'scudoMassimo', 'prezzo', 'dopo', 'tappa', 'ascesa'].includes(k)));
    livelli.forEach((l, i) => assert.deepEqual(l, { ...suo.livelli[i], ...(i < prima && fissi), ...effetti, dopo: i < prima ? da : suo.livelli[i].dopo, prezzo: i ? suo.livelli[i].prezzo : acquisto }, `${g}, livello ${i + 1}`));
  }
});
test('arrivano finendo la loro zona, e mai prima della ulti a cui servono', () => {
  const p = R.nuoviProgressi(), ordine = Object.keys(D.regioni);
  const negozi = () => TUTTI.flatMap(id => R.inNegozio(p, id));
  assert.ok(!PEZZI.some(g => R.inBottega(p, D.gear[g].per).includes(g)));
  for (const g of PEZZI) {
    const { ulti, da } = D.gear[g], apre = ulti && D.ulti[D.ulti[ulti].torna || ulti].dopo;
    if (apre) assert.ok(ordine.indexOf(da) >= ordine.indexOf(apre), `${g}: ${da} prima di ${apre}`);
  }
  p.completate.cripta = p.completate.fucina = p.completate.arena = 1;
  assert.ok(!R.inBottega(p, 'lui').includes('lamaCrocevia'));
  p.completate.castello = 1;
  assert.ok(R.inBottega(p, 'lui').includes('lamaCrocevia') && !R.inBottega(p, 'lui').includes('lamaAzzardo'));
  // Quelli per le ulti in solitaria: con tutte le zone finite mancano ancora, finché non si apre la ulti
  const inVendita = () => SOLI.filter(g => R.inBottega(p, D.gear[g].per).includes(g));
  p.gilda = [...SEI];
  for (const id of ordine) p.completate[id] = 1;
  assert.equal(R.soleAperte(p), false);
  assert.equal(SOLI.length, 6);
  assert.deepEqual(inVendita(), []);
  p.stampede.vinte = 1;
  assert.ok(R.soleAperte(p));
  assert.deepEqual(inVendita(), SOLI);
  assert.deepEqual(TUTTI.flatMap(id => R.inBottega(p, id)).sort(), [...PEZZI].sort(), 'sono tutti nella sala d\'armi');
  assert.ok(!PEZZI.some(g => negozi().includes(g)), 'e nel negozio non ce n\'è nessuno');
  for (const id of ordine.slice(ordine.indexOf('giardino'))) p.completate[id] = 0;
  assert.deepEqual(inVendita(), [], 'la ulti è aperta, ma la loro zona no');
});
test('ogni pezzo cambia la sua ulti, e nessun\'altra', () => {
  for (const g of PEZZI) {
    const { ulti, piu, per } = D.gear[g];
    if (!piu) continue;
    const s = pronta(mette(finita(), g), ulti), base = pronta(finita(), ulti);
    for (const [v, n] of Object.entries(piu)) {
      const [a, b] = [base, s].map(x => R.comeUlti(x, ulti)[v]);
      if (typeof n === 'number') assert.ok(Math.abs(b - (a || 0) - n) < 1e-6, `${g} ${v}: ${a} -> ${b}`); else for (const d in n) assert.ok(Math.abs(b[d] - a[d] - n[d]) < 1e-6, `${g} ${v}.${d}`);
    }
    for (const altra of Object.keys(D.ulti)) if (altra !== ulti && D.personaggi[D.ulti[altra].di || 'lui'] && (SEI.includes(per) === SEI.includes(D.ulti[altra].di))) assert.deepEqual(R.comeUlti(s, altra), R.comeUlti(base, altra), `${g} cambia ${altra}`);
  }
});
test('i dati non cambiano: chi non lo indossa ha la ulti di sempre', () => {
  const prima = JSON.stringify(D.ulti);
  for (const g of PEZZI) if (D.gear[g].ulti) lancia(pronta(mette(finita(), g), D.gear[g].ulti), D.gear[g].ulti);
  assert.equal(JSON.stringify(D.ulti), prima);
});
test('le ulti che colpiscono fanno più danni di quanto dice il pezzo, a parità di attacco', () => {
  const danni = (p, ulti) => lancia(pronta(p, ulti), ulti).filter(e => e.tipo === 'danno' && !e.esplosione).reduce((t, e) => t + e.valore, 0);
  for (const g of PEZZI) if (D.gear[g].piu?.molt || D.gear[g].piu?.colpi || D.gear[g].piu?.perPunto) {
    const { ulti } = D.gear[g], [a, b] = [finita(), mette(finita(), g)].map(p => danni(p, ulti));
    assert.ok(b > a * 1.1, `${g}: ${a} -> ${b}`);
  }
});
test('gli effetti che non sono danni arrivano davvero', () => {
  const dopo = (g, f) => [finita(), mette(finita(), g)].map(p => { const s = pronta(p, D.gear[g].ulti), prima = { punti: s.punti }; lancia(s, D.gear[g].ulti); return f(s, prima); });
  const chi = (s, id) => R.unita(s, id);
  assert.deepEqual(dopo('corazzaSpalle', s => chi(s, 'lui').schiena), [3, 4]);
  assert.deepEqual(dopo('mantelloScatto', s => chi(s, 'lei').scudo > 0 && chi(s, 'lui').scudo > 0), [false, true]);
  assert.deepEqual(dopo('corazzaSuperstite', s => chi(s, 'lui').attira), [3, 4]);
  const scudi = dopo('corazzaSuperstite', s => s.eroi.map(e => e.scudo / e.pvMax)); for (const i of [0, 1]) assert.ok(scudi[1][i] > scudi[0][i], `corazzaSuperstite: ${scudi}`);
  const parte = D.gear.mantelloApnea.piu.scudoParte; assert.deepEqual(dopo('mantelloApnea', s => chi(s, 'lei').scudo >= Math.floor(chi(s, 'lei').pvMax * parte)), [false, true]);
  assert.deepEqual(dopo('bastoneLitania', (s, p) => s.punti - p.punti), [2, 3]);
  assert.deepEqual(dopo('stilettiLesti', (s, p) => s.punti - p.punti), [0, 1]);
  assert.deepEqual(dopo('lastraViva', s => chi(s, 'lui').granito), [1, 2]);
  assert.deepEqual(dopo('gemelleIncalzanti', s => chi(s, 'gladiatrice').raffica), [4, 5]);
  assert.deepEqual(dopo('cuoioSentinella', s => chi(s, 'gladiatrice').vigila), [3, 4]);
  assert.deepEqual(dopo('grembiuleCenere', s => chi(s, 'fuochista').cova), [2, 3]);
  for (const g of ['bastoneAurora', 'vesteVespri', 'maglioFrangenti', 'usbergoMarea', 'falcettoGemme', 'cortecciaMuschio']) { const [a, b] = dopo(g, s => s.eroi.reduce((t, e) => t + (e.pv + e.scudo) / e.pvMax, 0)); assert.ok(b > a, `${g}: ${a} -> ${b}`); }
  const [a, b] = dopo('corazzaGiuramento', s => chi(s, s.guida).attacco); assert.ok(b > a);
});
test('Manto dello strozzino: il conto vale di più', () => {
  const [a, b] = [finita(), mette(finita(), 'mantoStrozzino')].map(p => R.valoriUlti(pronta(p, 'ilConto'), 'ilConto').tetto);
  assert.ok(Math.abs(b / a - 1.25) < 0.01, `${a} -> ${b}`);
});
test('ulti in due: chi ha l\'armatura si tiene una parte dell\'energia, l\'altro no', () => {
  for (const ulti of Object.keys(D.ulti).filter(id => D.ulti[id].con)) {
    const { di: uno, con } = D.ulti[ulti], suo = di(uno).find(g => D.gear[g].inDue), quota = D.ulti[ulti].quota ?? 1;
    const resta = p => { const s = pronta(p, ulti); lancia(s, ulti); return [uno, con].map(id => R.unita(s, id).energia / R.costoPropria(s, R.unita(s, id))); };
    const [a, b] = [finita(), mette(finita(), suo)].map(resta);
    assert.ok(Math.abs(b[0] - a[0] - D.gear[suo].inDue * quota) < 0.05, `${ulti}: ${a} -> ${b}`);   // di quello che paga: con la quota è di meno
    assert.ok(b[1] < a[1] + 0.05, `${ulti}: ${a} -> ${b}`);
  }
});
test('serveAdesso dice se la ulti di quel pezzo è quella che si porta', () => {
  const p = finita();
  assert.ok(R.serveAdesso(p, 'lamaCrocevia') && !R.serveAdesso(p, 'lamaAzzardo') && R.serveAdesso(p, 'spada') && R.serveAdesso(p, 'mantoComunione'));
  R.scegliUlti(p, 'promessa');
  assert.ok(R.serveAdesso(p, 'corazzaGiuramento') && R.serveAdesso(p, 'mantelloParola') && !R.serveAdesso(p, 'lamaCrocevia'));
  assert.ok(R.serveAdesso(p, 'pugniValanga')); R.scegliPropria(p, 'pietra', 'scossa'); assert.ok(!R.serveAdesso(p, 'pugniValanga'));
});
test('i salvataggi di prima si aprono, anche con una run in corso, e quella nuova si riprende uguale', () => {
  const p = finita(), testo = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 3, false, 'tribunale')));
  primaDeiLivelli(DATI, testo).versione = 43;
  for (const g of PEZZI) delete testo.progressi.gear[g];
  for (const e of testo.run.eroi) delete e.perUlti;
  const letto = R.leggiSalvataggio(JSON.stringify(testo));
  assert.ok(letto.run, 'la run si riprende');
  assert.deepEqual(letto.run.eroi.map(e => e.perUlti), letto.run.eroi.map(() => []));
  const con = mette(finita(), 'lamaCrocevia', 'corazzaSpalle', 'maglioBonaccia', 'usbergoOrmeggio'), s = R.iniziaRun(con, 4, false, 'giardino'), dopo = R.leggiSalvataggio(R.scriviSalvataggio(con, {}, s));
  assert.deepEqual(dopo.run, JSON.parse(JSON.stringify(s)));
  con.quest = 3;
  const m = R.iniziaStampede(con, 5, R.squadreProposte(con)), via = JSON.parse(R.scriviSalvataggio(con, {}, m));
  assert.ok(R.leggiSalvataggio(JSON.stringify(via)).run, 'anche dalla Stampede');
  primaDeiLivelli(DATI, via).versione = 43;
  for (const e of [...via.run.eroi, ...via.run.stampede.altra.eroi]) delete e.perUlti;
  assert.deepEqual(R.leggiSalvataggio(JSON.stringify(via)).run.stampede.altra.eroi.map(e => e.perUlti), m.stampede.altra.eroi.map(() => []));
  s.eroi[0].perUlti = ['spada'];
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(con, {}, s)).run, null);
});
for (const lingua of Object.keys(TESTI)) test(`ogni pezzo ha un nome e ogni effetto una frase (${lingua})`, () => {
  const T = TESTI[lingua], nomi = Object.keys(D.gear).map(id => T.gear[id] || T.gilda?.gear?.[id]);
  for (const g of PEZZI) {
    assert.ok(T.gear[g] || T.gilda.gear[g], g);
    for (const [v, valore, dentro] of R.effettiUlti(g).voci || []) { assert.ok(dentro ? T.gearUlti[v][dentro] : T.gearUlti[v], `${g} ${v}`); assert.ok(valore > 0, `${g} ${v}: ${valore}`); }
  }
  assert.equal(new Set(nomi).size, nomi.length, 'nomi doppi');
});
// La partita con quello stato, senza niente da disegnare. numeri: ciò che si legge sopra alle teste
function inScena(s) {
  const numeri = [];
  return Object.assign(Object.create(Partita.prototype), { stato: s, lingua: 'it', numeri, squadra: { nomi: Object.fromEntries(TUTTI.map(id => [id, ''])) }, attore: id => ({ id }), dico() {}, stanza: { qte: { lancia() {} }, promessa() {}, pausa() {}, ulti() {} }, pannello: { numero: (a, t) => numeri.push(t), disegna() {} } });
}
test('in scena contano i numeri veri: quanti colpi aspettare, e quanto dà Promessa', () => {
  for (const [g, ulti] of [['arcoRipetizione', 'bottaERisposta'], ['diapasonSereno', 'cieloSereno']]) for (const con of [false, true]) {
    const s = pronta(con ? mette(finita(), g) : finita(), ulti), p = inScena(s);
    const ev = lancia(s, ulti), lancio = ev.find(e => e.tipo === 'ulti'), colpi = ev.filter(e => e.tipo === 'danno' && !e.riflesso && !e.eco && !e.esplosione).length;
    p.ev_ulti(lancio);
    assert.equal(p.mancano, D.ulti[ulti].colpi + (con ? D.gear[g].piu.colpi : 0), g);
    assert.ok(colpi >= p.mancano, `${g}: ${colpi} colpi, ne aspetta ${p.mancano}`);
  }
  for (const con of [false, true]) {
    const s = pronta(con ? mette(finita(), 'corazzaGiuramento') : finita(), 'promessa'), p = inScena(s);
    p.ev_unione(lancia(s, 'promessa').find(e => e.tipo === 'unione'));
    assert.deepEqual(p.numeri, [con ? '+70%' : '+50%']);
  }
});
