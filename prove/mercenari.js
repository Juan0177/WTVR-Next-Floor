// Gualtiero, Ettore, Ivo e Zaira, che si comprano in gilda per la squadra della storia: node --test prove/mercenari.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli } = require('./gear-vecchio');
const R = creaRegole(DATI), G = DATI.generali, D = R.dati, copia = x => JSON.parse(JSON.stringify(x));
const NUOVI = Object.keys(DATI.personaggi).filter(R.comprabile), K = DATI.skill, U = DATI.ulti, P = DATI.passive;
const circa = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} invece di ${b}`);

function progressi({ nodi = [], proprie = {}, livello = 1, squadra = NUOVI } = {}) {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  Object.assign(p, { gilda: [], ultiComprate: [...R.ultiInVendita], nodi, proprie, reclute: Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].ruolo !== 'protagonista') });
  for (const id of Object.keys(p.livelli)) p.livelli[id] = livello;
  for (const id of squadra) p[DATI.personaggi[id].ruolo] = id;
  return p;
}
// Nemici fermi e robusti, nessun critico a caso, tutti con 100 di attacco e 1000 di vita
function scontro({ quanti = 2, squadra = ['lui', 'lei', ...NUOVI], pubblico, ...opzioni } = {}) {
  const s = R.nuovaRun(1, progressi(opzioni), false, 'cripta', 0, null, squadra), modello = copia(s.nemici[0]);
  s.nodi = opzioni.nodi || [];
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'n' + i, tipo: 'gladiatore', pv: 1e6, pvMax: 1e6, attacco: 100, mira: 'lui', attesa: 5000 + i }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, energia: 0, attesa: 900, guardia: 0, copertura: 0, fuoriTurno: 0 });
  return { s, n: s.nemici[0], m: s.nemici[1], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi, punti = 5) => Object.assign(s, { fase: 'azione', attore: chi, punti });
function usa(s, chi, skill, b) { tocca(s, chi); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill} non si può usare: ${R.blocco(s, skill)}`); return ev; }
function lancia(s, id, b) { for (const x of [U[id].di, U[id].con]) if (x) s.eroi.find(e => e.id === x).energia = 999; Object.assign(s, { fase: 'avanza', attore: null }); const ev = R.lanciaUlti(s, id, b?.id ?? null); assert.ok(ev, `${id} non parte: ${R.bloccoUlti(s, id)}`); return ev; }
const conUlti = id => ({ proprie: { [U[id].di]: id } });
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500; u.attesa = 1; Object.assign(s, { fase: 'avanza', attore: null }); return R.avanza(s); };
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id).reduce((t, e) => t + e.valore + (e.assorbito || 0), 0);
const [carceriere, cerusico, macellaio, cartomante] = NUOVI;

test('sono uno per ruolo, senza boss che li porti, senza scena e senza tratti', () => {
  assert.deepEqual(NUOVI, ['carceriere', 'cerusico', 'macellaio', 'cartomante']);
  assert.deepEqual(NUOVI.map(id => DATI.personaggi[id].ruolo), ['tank', 'healer', 'assalto', 'supporto']);
  for (const id of NUOVI) {
    const d = DATI.personaggi[id];
    assert.ok(!d.arrivo && !d.scena && d.dopo === 'giardino');
    assert.deepEqual(R.trattiDi(id), []);
    assert.equal(d.skill.length, 3);
    assert.equal(R.ultiPer(id).length, 3);
    assert.equal(Object.values(DATI.nodi).filter(n => n.ramo === id && n.ritocca).length, 4);
    for (const l of Object.keys(TESTI)) assert.ok(TESTI[l].personaggi[id].nome && TESTI[l].passive[d.passiva].testo && d.skill.every(k => TESTI[l].skill[k].testo));
  }
});

test('si comprano in gilda dopo il Giardino e il loro capitolo, e partono da zero', () => {
  const p = R.nuoviProgressi();
  p.oro = 1e6;
  for (const id of Object.keys(p.completate)) if (id !== 'giardino') p.completate[id] = 1;
  p.livelli.lui = p.livelli.lei = 20;
  assert.deepEqual(R.inVendita(p), [], 'senza la sede non si vende niente');
  assert.ok(R.costruisciGilda(p));
  assert.ok(!R.inVendita(p).some(R.comprabile) && !R.arruola(p, carceriere), 'prima il Giardino');
  assert.ok(R.inVendita(p).some(R.dellaGilda), 'gli altri ci sono già');
  p.completate.giardino = 1;
  assert.ok(!R.inVendita(p).some(R.comprabile) && NUOVI.every(id => !R.arruola(p, id)), 'prima vanno liberati');
  p.ingaggi = ['galera'];
  assert.deepEqual(R.inVendita(p).filter(R.comprabile), [carceriere, cerusico]);
  p.ingaggi.push('banco');
  assert.deepEqual(R.inVendita(p).filter(R.comprabile), NUOVI);
  for (const id of NUOVI) {
    assert.ok(!R.disponibile(p, id) && !R.squadra(p).includes(id) && !R.rami(p).includes(id), `${id} non si vede prima di averlo comprato`);
    assert.equal(R.prezzoGilda(p, id), DATI.gilda.prezzo);
    const prima = p.oro;
    assert.ok(R.arruola(p, id));
    assert.equal(p.oro, prima - DATI.gilda.prezzo);
    assert.ok(!R.arruola(p, id), 'una volta sola');
    assert.ok(R.disponibile(p, id) && R.squadra(p).includes(id) && R.inVendita(p).includes(id));
    assert.equal(R.livelloEroe(p, id), 1);
    assert.ok(DATI.personaggi[id].skill.every(k => R.livelloSkill(p, id, k) === 1));
    assert.equal(p.tempra[id], 0);
    for (const slot of ['arma', 'armatura']) { const g = p.equip[id][slot]; assert.ok(D.gear[g].iniziale && D.gear[g].per === id && !p.gear[g]); }
  }
  p.oro = DATI.gilda.prezzo - 1;
  assert.ok(!R.arruola({ ...p, reclute: [] }, carceriere), 'senza oro no');
  assert.equal(R.reclutaInArrivo(p), null);
});

test('il saggio di prova: uno scontro a livello 1 con John e Jane, che non dà niente', () => {
  const p = progressi();
  p.reclute = [];
  assert.ok(NUOVI.every(id => R.iniziaSaggio(p, 3, id) === null), 'chi non è libero non si prova');
  p.ingaggi = ['galera', 'banco'];
  for (const id of NUOVI) {
    const s = R.iniziaSaggio(p, 3, id);
    assert.deepEqual(s.eroi.map(e => e.id), ['lui', 'lei', id]);
    assert.ok(s.eroi.every(e => e.livello === 1) && s.saggio === id && s.nemici.length);
    for (let i = 0; i < 4000 && R.inCorso(s); i++) passo(s);
    assert.ok(['uscita', 'sconfitta'].includes(s.fase), s.fase);
  }
});

test('Ceppi: una parte di ogni colpo sugli altri passa a Gualtiero, ridotta, anche quando il nemico colpisce tutti', () => {
  const { s, n, carceriere: g } = scontro();
  assert.equal(g.ceppi, DATI.passive.pelleGalera.ceppi, 'comincia ogni scontro con i Ceppi già addosso');
  g.ceppi = 0;
  usa(s, 'carceriere', 'ceppi');
  assert.equal(g.ceppi, 1);
  tocca(s, 'carceriere');
  assert.equal(R.blocco(s, 'ceppi'), 'attivo');
  n.attacco = 200;
  const senza = copia(s); senza.eroi.find(e => e.id === 'carceriere').ceppi = 0;
  const intero = danni(agisce(senza, senza.nemici[0]), 'lui'), previsto = (() => { const x = copia(s); for (const y of [...x.eroi, ...x.nemici]) y.attesa = 500; x.nemici[0].attesa = 1; x.fase = 'avanza'; x.attore = null; return R.previsioni(x).n0; })();
  const ev = agisce(s, n), resta = danni(ev, 'lui'), suo = danni(ev, 'carceriere');
  circa(resta, intero * (1 - K.ceppi.passa));
  circa(suo, intero * K.ceppi.passa * (1 - K.ceppi.sconta));
  assert.deepEqual(ev.find(e => e.tipo === 'ceppi'), { tipo: 'ceppi', id: 'carceriere', da: ['lui'] });
  assert.equal(previsto.colpi.find(c => c.id === 'lui').danno, resta);
  assert.equal(previsto.colpi.find(c => c.id === 'carceriere').danno, suo);
  // un colpo su di lui resta com'è, e al suo turno i Ceppi finiscono
  n.mira = 'carceriere';
  assert.ok(!agisce(s, n).some(e => e.tipo === 'ceppi'));
  agisce(s, g);
  assert.equal(g.ceppi, 0);
  // su tutti
  usa(s, 'carceriere', 'ceppi');
  const [tipo, turni] = Object.entries(D.nemici).map(([id, d]) => [id, (d.schema || []).findIndex(a => D.azioniNemici[a].tipo === 'colpo' && D.azioniNemici[a].tutti)]).find(([, i]) => i >= 0);
  Object.assign(n, { tipo, turni, barra: 1 });
  for (const e of s.eroi) e.pv = e.pvMax = 1e5;
  const tutti = agisce(s, n);
  assert.equal(tutti.find(e => e.tipo === 'ceppi').da.length, s.eroi.length - 1, `${tipo}: prende da tutti gli altri`);
});

test('Giro di chiave ritarda e indebolisce, Pelle di galera conta la vita che gli manca', () => {
  const { s, n, carceriere: g } = scontro();
  const attesa = n.attesa, prima = danni(agisce(copia(s), copia(s).nemici[0]), 'lui');
  usa(s, 'carceriere', 'giroChiave', n);
  assert.ok(n.attesa > attesa && n.debole === K.giroChiave.turni && n.debolezza > 0);
  assert.ok(prima >= 0);
  const pieno = scontro(), meno = scontro();
  for (const [x, debole] of [[pieno, 0], [meno, 2]]) Object.assign(x.n, { mira: 'carceriere', debole, debolezza: debole ? 0.2 : 0 });
  const uno = danni(agisce(pieno.s, pieno.n), 'carceriere'), due = danni(agisce(meno.s, meno.n), 'carceriere');
  circa(due, uno * 0.8);
  assert.equal(meno.n.debole, 1);
  const ferito = scontro();
  Object.assign(ferito.n, { mira: 'carceriere' }); ferito.carceriere.pv = 500;
  circa(danni(agisce(ferito.s, ferito.n), 'carceriere'), uno * (1 - P.pelleGalera.massimo / 2));
  assert.ok(g.pv === 1000);
});

test('le ulti di Gualtiero: Porta chiusa, Ora d\'aria, Palla al piede', () => {
  let { s, carceriere: g, lui, lei, n } = scontro(conUlti('portaChiusa'));
  lancia(s, 'portaChiusa');
  assert.ok(s.eroi.every(e => e.scudo === 1000 * U.portaChiusa.scudoParte) && g.ceppi === U.portaChiusa.incatena);
  ({ s, carceriere: g, lui, lei } = scontro(conUlti('oraAria')));
  g.pv = 500; lui.pv = 100;
  const previsto = R.previstoAlleati(s, 'oraAria').find(x => x.id === 'lui').cura;
  lancia(s, 'oraAria');
  circa(lui.pv, 100 + 1000 * (U.oraAria.curaParte + U.oraAria.curaMancante / 2));
  assert.equal(lui.pv, 100 + previsto);
  assert.equal(lei.pv, 1000);
  ({ s, n } = scontro(conUlti('pallaPiede')));
  const attesa = n.attesa, dice = R.dannoPrevisto(s, 'pallaPiede', n), ev = lancia(s, 'pallaPiede');
  assert.equal(danni(ev, 'n0'), dice);
  assert.equal(danni(ev, 'n1'), dice);
  assert.ok(n.attesa > attesa);
});

test('Bisturi cura il più ferito, Incisione cura chi colpisce una volta a mossa, Sangue buono dà energia', () => {
  const { s, n, cerusico: e, lui, macellaio: ivo } = scontro();
  lui.pv = 300;
  tocca(s, 'cerusico');
  const [previsto] = R.previstoAlleati(s, 'bisturi');
  usa(s, 'cerusico', 'bisturi', n);
  assert.equal(previsto.id, 'lui');
  assert.equal(lui.pv, 300 + previsto.cura);
  circa(previsto.cura, 1000 * K.bisturi.rammenda);
  const ferma = usa(s, 'cerusico', 'incisione', n);
  assert.ok(!ferma.some(x => x.tipo === 'incisione'), 'il primo taglio non cura');
  assert.equal(n.inciso, K.incisione.incide);
  const prima = lui.pv, ev = usa(s, 'lui', 'fendente', n);
  circa(lui.pv - prima, 1000 * K.incisione.sugge);
  assert.deepEqual(ev.find(x => x.tipo === 'incisione'), { tipo: 'incisione', id: 'cerusico', chi: ['lui'] });
  assert.equal(ev.filter(x => x.tipo === 'incisione').length, 1);
  ivo.energia = 0;
  usa(s, 'macellaio', 'trancio', n);
  assert.equal(ivo.energia, G.energiaPropria.base + Math.min(P.sangueBuono.energia, Math.round(K.incisione.sugge * 100)));
  e.pv = 0; ivo.energia = 0;
  usa(s, 'macellaio', 'trancio', n);
  assert.equal(ivo.energia, G.energiaPropria.base, 'a terra non passa più energia');
  usa(s, 'lui', 'fendente', s.nemici[1]);
  agisce(s, n);
  assert.equal(n.inciso, K.incisione.incide - 1);
  // il conto dello scontro dà la cura a Ettore
  const c = scontro(); c.lui.pv = 300; c.n.inciso = 2; delete c.s.conto;
  R.conta?.(c.s, usa(c.s, 'lui', 'fendente', c.n));
});

test('Sutura cura e toglie ogni effetto negativo', () => {
  const { s, lui } = scontro();
  Object.assign(lui, { pv: 200, cerone: 3, lento: 2, scotta: 2, sconforto: 2, reati: 2 });
  tocca(s, 'cerusico');
  const { cura } = R.previstoAlleati(s, 'sutura').find(x => x.id === 'lui');
  usa(s, 'cerusico', 'sutura', lui);
  assert.equal(lui.pv, 200 + cura);
  circa(cura, 1000 * K.sutura.ricuce);
  assert.deepEqual([lui.cerone, lui.lento, lui.scotta, lui.sconforto, lui.reati], [0, 0, 0, 0, 0]);
});

test('le ulti di Ettore: A cuore aperto, Scossa al petto, Trasfusione', () => {
  let { s, n, m, lui, lei } = scontro(conUlti('cuoreAperto'));
  lui.pv = 100;
  const dice = R.dannoPrevisto(s, 'cuoreAperto', n), ev = lancia(s, 'cuoreAperto');
  assert.equal(danni(ev, 'n0'), dice);
  assert.ok(n.inciso === U.cuoreAperto.incide && m.inciso === U.cuoreAperto.incide);
  circa(lui.pv, 100 + 1000 * U.cuoreAperto.risana);
  ({ s, lui, lei } = scontro(conUlti('scossaPetto')));
  lui.pv = 0; lei.pv = 100;
  lancia(s, 'scossaPetto');
  assert.deepEqual([lui.pv, lei.pv], [1000 * U.scossaPetto.rialza, 100 + 1000 * U.scossaPetto.curaParte]);
  lui.pv = 0;
  lancia(s, 'scossaPetto');
  assert.equal(lui.pv, 0, 'una volta a testa');
  ({ s, lui, lei } = scontro({ ...conUlti('trasfusione'), squadra: ['lui', 'lei', 'cerusico'] }));
  lui.pv = 100; lei.pv = 600;
  const cure = Object.fromEntries(R.previstoAlleati(s, 'trasfusione').map(x => [x.id, x.cura])), media = (100 + 600 + 1000) / 3000;
  lancia(s, 'trasfusione');
  circa(lui.pv, 1000 * (media + U.trasfusione.curaParte));
  circa(lei.pv, 1000 * (media + U.trasfusione.curaParte));
  assert.equal(lui.pv, 100 + cure.lui);
  assert.equal(s.eroi[2].pv, 1000, 'non toglie vita a nessuno');
});

test('Taglio scelto cresce con la vita che manca, Affilare vale una mossa sola', () => {
  const { s, n, macellaio: ivo } = scontro();
  tocca(s, 'macellaio');
  const pieno = R.dannoPrevisto(s, 'taglioScelto', n);
  circa(pieno, 100 * K.taglioScelto.molt);
  n.pv = n.pvMax / 2;
  const meta = R.dannoPrevisto(s, 'taglioScelto', n);
  circa(meta, pieno * (1 + K.taglioScelto.mancante / 2));
  assert.equal(danni(usa(s, 'macellaio', 'taglioScelto', n), 'n0'), meta);
  usa(s, 'macellaio', 'affilare', ivo);
  tocca(s, 'macellaio');
  assert.equal(R.blocco(s, 'affilare'), 'attivo');
  n.pv = n.pvMax;
  const ev = usa(s, 'macellaio', 'trancio', n), colpo = ev.find(e => e.tipo === 'danno');
  assert.ok(colpo.critico, 'è un critico');
  circa(colpo.valore, 100 * K.trancio.molt * (1 + K.affilare.arrota) * (G.critMoltiplicatore + ivo.critDanno), 'affilato');
  assert.equal(ivo.affilato, 0);
  assert.ok(!usa(s, 'macellaio', 'trancio', n).find(e => e.tipo === 'danno').critico);
});

test('Un tanto al chilo: nemici caduti e barre finite, fino al massimo', () => {
  const { s, n, macellaio: ivo } = scontro({ quanti: 8 });
  tocca(s, 'macellaio');
  const base = R.dannoPrevisto(s, 'trancio', n);
  for (let i = 7; i > 0; i--) { s.nemici.find(x => x.id === 'n' + i).pv = 1; usa(s, 'lui', 'fendente', { id: 'n' + i }); }
  assert.equal(ivo.tagli, P.alChilo.massimo);
  tocca(s, 'macellaio');
  circa(R.dannoPrevisto(s, 'trancio', n), base * (1 + P.alChilo.danno * P.alChilo.massimo));
  assert.equal(danni(usa(s, 'macellaio', 'trancio', n), 'n0'), R.dannoPrevisto({ ...s, fase: 'azione', attore: 'macellaio' }, 'trancio', n));
});

test('le ulti di Ivo: Mattanza, Quarti di bue, Frollatura', () => {
  let { s, n, m, macellaio: ivo } = scontro(conUlti('mattanza'));
  n.pv = n.pvMax / 4;
  let dice = R.dannoPrevisto(s, 'mattanza', n);
  circa(dice, 100 * U.mattanza.molt * 1.75);
  assert.equal(danni(lancia(s, 'mattanza', n), 'n0'), dice);
  ({ s, n, m, macellaio: ivo } = scontro(conUlti('quartiBue')));
  n.pv = 10; m.pv = m.pvMax / 2;
  dice = R.dannoPrevisto(s, 'quartiBue', m);
  const ev = lancia(s, 'quartiBue');
  assert.equal(danni(ev, 'n1'), dice, 'chi cade durante la ulti conta dalla mossa dopo');
  assert.equal(ivo.tagli, 1);
  ({ s, n } = scontro(conUlti('frollatura')));
  lancia(s, 'frollatura', n);
  const { frolla } = n, valori = R.valoriUlti(s, 'frollatura');
  assert.equal(frolla, valori.ferita);
  assert.equal(n.frollaTurni, U.frollatura.turni);
  for (let i = U.frollatura.turni; i > 0; i--) { const prima = n.pv; agisce(s, n); assert.equal(prima - n.pv, frolla); }
  assert.deepEqual([n.frolla, n.frollaTurni], [0, 0]);
});

test('Buona sorte va su un altro e vale una mossa, anche per la ulti di John e Jane; Malaugurio vale per tutti', () => {
  const { s, n, cartomante: z, lui, lei } = scontro();
  tocca(s, 'cartomante');
  assert.ok(!R.bersagliValidi(s, 'buonaSorte').includes(z));
  usa(s, 'cartomante', 'buonaSorte', lui);
  const colpo = usa(s, 'lui', 'fendente', n).find(e => e.tipo === 'danno');
  assert.ok(colpo.critico && !lui.fortuna);
  const base = (tocca(s, 'lui'), R.dannoPrevisto(s, 'fendente', n));
  circa(colpo.valore, base * (1 + K.buonaSorte.fortuna) * (G.critMoltiplicatore + lui.critDanno));
  usa(s, 'cartomante', 'malaugurio', n);
  assert.equal(n.iella, K.malaugurio.iella);
  tocca(s, 'lui');
  circa(R.dannoPrevisto(s, 'fendente', n), base * (1 + K.malaugurio.piuSubiti));
  lui.fortuna = n.marchiato = 1; s.energia = 999; Object.assign(s, { fase: 'avanza', attore: null });
  const ev = R.lanciaUlti(s, s.ulti, n.id);
  assert.ok(ev.find(e => e.tipo === 'danno').critico && !lui.fortuna && !lei.fortuna);
  agisce(s, n); agisce(s, n);
  assert.equal(n.iella, 0);
});

test('Il banco vince: energia a chi fa critico, tre volte a round a testa, mai a Zaira', () => {
  const { s, n, macellaio: ivo, cartomante: z } = scontro();
  for (const e of s.eroi) e.critico = 5;
  for (let i = 0; i < 5; i++) { ivo.energia = 0; usa(s, 'macellaio', 'trancio', n); assert.equal(ivo.energia, G.energiaPropria.base + (i < P.bancoVince.volte ? P.bancoVince.energia : 0)); }
  z.energia = 0;
  usa(s, 'cartomante', 'cartaTagliente', n);
  assert.equal(z.energia, G.energiaPropria.base);
  s.tempo += G.durataRound * 1.5;
  ivo.energia = 0;
  usa(s, 'macellaio', 'trancio', n);
  assert.equal(ivo.energia, G.energiaPropria.base + P.bancoVince.energia, 'a un nuovo round si ricomincia');
});

test('le ulti di Zaira: Gli Arcani, La Torre, L\'Appeso. Nessuna dà punti', () => {
  let { s, n, m, lui, cartomante: z } = scontro(conUlti('arcani'));
  s.punti = 2;
  const prima = (tocca(s, 'lui', 2), R.dannoPrevisto(s, 'fendente', n));
  lancia(s, 'arcani');
  assert.ok(s.eroi.every(e => e.fortuna === 1 && e.ispirato === U.arcani.turni && e.slancio === U.arcani.ispira));
  assert.equal(s.punti, 2);
  tocca(s, 'lui');
  circa(R.dannoPrevisto(s, 'fendente', n), prima * (1 + K.buonaSorte.fortuna) * (1 + U.arcani.ispira));
  usa(s, 'lui', 'fendente', n);
  assert.equal(lui.ispirato, U.arcani.turni - 1);
  usa(s, 'lui', 'fendente', n);
  tocca(s, 'lui');
  assert.equal(R.dannoPrevisto(s, 'fendente', n), prima);
  ({ s, n, m } = scontro(conUlti('laTorre')));
  const dice = R.dannoPrevisto(s, 'laTorre', n);
  assert.equal(danni(lancia(s, 'laTorre'), 'n0'), dice);
  assert.ok(n.iella === U.laTorre.iella && m.iella === U.laTorre.iella);
  ({ s, n, m, cartomante: z } = scontro(conUlti('appeso')));
  lancia(s, 'appeso');
  assert.ok([n, m].every(x => x.debole === U.appeso.turni && x.debolezza === U.appeso.sfianca && x.pv === x.pvMax));
  assert.ok(R.ultiPer('cartomante').every(id => !U[id].punti) && z);
});

test('le ulti in due: Infermeria e Carta da macello', () => {
  let { s, n, m, lui, carceriere: g } = scontro();
  lui.pv = 100;
  const atteso = R.previstoAlleati(s, 'infermeria').find(x => x.id === 'lui');
  assert.ok(R.ultiInsieme(s).includes('infermeria') && R.ultiInsieme(s).includes('cartaMacello'));
  lancia(s, 'infermeria');
  assert.deepEqual([lui.pv, lui.scudo], [100 + atteso.cura, atteso.scudo]);
  circa(atteso.cura, 1000 * U.infermeria.curaParte);
  circa(atteso.scudo, 1000 * U.infermeria.scudoParte);
  assert.equal(g.ceppi, U.infermeria.incatena);
  n.pv = n.pvMax / 2;
  const dice = R.dannoPrevisto(s, 'cartaMacello', n), ev = lancia(s, 'cartaMacello');
  assert.equal(danni(ev, 'n0'), dice);
  assert.ok(n.iella === U.cartaMacello.iella && m.iella === U.cartaMacello.iella);
  const x = scontro({ squadra: ['lui', 'lei', 'macellaio', 'cartomante'] }).s;
  assert.ok(!R.ultiInsieme(x).includes('infermeria'));
});

test('ogni nodo grande cambia il numero che dice, e le descrizioni lo mostrano', () => {
  for (const [id, { ramo, ritocca }] of Object.entries(DATI.nodi)) {
    if (!NUOVI.includes(ramo) || !ritocca) continue;
    const { mossa, ...nuovi } = ritocca, [[campo, valore]] = Object.entries(nuovi), prima = (K[mossa] || U[mossa] || P[mossa])[campo], quella = U[mossa] ? conUlti(mossa) : {};
    const con = scontro({ nodi: [id], ...quella }).s, senza = scontro(quella).s;
    assert.equal(R.comeUlti(con, mossa)[campo], valore);
    assert.equal(R.comeUlti(senza, mossa)[campo], prima);
    const legge = s => JSON.stringify(U[mossa] ? R.valoriUlti(s, mossa) : K[mossa] ? R.valoriSkill(s, ramo, mossa) : R.valoriPassiva(s, ramo, mossa));
    assert.notEqual(legge(con), legge(senza), `${id}: la descrizione non cambia`);
    const v = R.valoriNodo(id), nelTesto = x => (Math.abs(x) < 10 && !Number.isInteger(x) || ['passa', 'massimo', 'mancante', 'molt'].includes(campo) && mossa !== 'alChilo' ? Math.round(x * 100) : x);
    assert.deepEqual([v.prima, v.dopo], [nelTesto(prima), nelTesto(valore)], id);
  }
});

test('le descrizioni hanno tutti i loro numeri, in tutte e due le lingue', () => {
  const riempi = (testo, v) => testo.replace(/\{(\w+)\}/g, (_, k) => (TESTI.it.personaggi[k] ? k : v[k] ?? `MANCA:${k}`));
  const { s } = scontro();
  for (const l of Object.keys(TESTI)) for (const id of NUOVI) {
    const d = DATI.personaggi[id], prova = (nome, testo, v) => { const x = riempi(testo, v); assert.ok(!/MANCA|NaN|undefined/.test(x), `${l} ${nome}: ${x}`); };
    for (const k of d.skill) prova(k, TESTI[l].skill[k].testo, R.valoriSkill(s, id, k));
    prova(d.passiva, TESTI[l].passive[d.passiva].testo, R.valoriPassiva(s, id, d.passiva));
    for (const u of [...R.ultiPer(id), ...R.inDuePer(id)]) prova(u, TESTI[l].ulti[u].testo, R.valoriUlti(s, u));
  }
});

test('i pezzi per le ulti cambiano la loro ulti, le armi alternative si comprano', () => {
  for (const [id, g] of Object.entries(DATI.gear)) {
    if (!NUOVI.includes(g.per) || !g.ulti) continue;
    const { s } = scontro(conUlti(g.ulti)), eroe = s.eroi.find(e => e.id === g.per);
    const prima = JSON.stringify(R.comeUlti(s, g.ulti));
    eroe.perUlti = [id];
    assert.notEqual(JSON.stringify(R.comeUlti(s, g.ulti)), prima, id);
    for (const l of Object.keys(TESTI)) for (const [voce] of R.effettiUlti(id).voci) assert.ok(TESTI[l].gearUlti[voce], `${l} ${voce}`);
  }
});

test('salvataggio: di prima, di adesso, e una run a metà', () => {
  const p = progressi();
  p.livelli.macellaio = 4; p.nodi = ['filoLama'];
  const letto = R.leggiSalvataggio(R.scriviSalvataggio(p));
  assert.deepEqual(letto.progressi, p);
  const vecchio = JSON.parse(R.scriviSalvataggio(R.nuoviProgressi()));
  primaDeiLivelli(DATI, vecchio).versione = 58;
  for (const k of ['assalto', 'supporto']) delete vecchio.progressi[k];
  for (const id of NUOVI) for (const k of ['equip', 'livelli', 'esperienza', 'tempra']) delete vecchio.progressi[k][id];
  for (const g of Object.keys(DATI.gear)) if (NUOVI.includes(DATI.gear[g].per)) delete vecchio.progressi.gear[g];
  assert.deepEqual(R.leggiSalvataggio(JSON.stringify(vecchio)).progressi, R.nuoviProgressi());
  // una run di prima, senza le loro skill
  const q = R.nuoviProgressi(), run = R.iniziaRun(q, 5), testo = JSON.parse(R.scriviSalvataggio(q, {}, run));
  primaDeiLivelli(DATI, testo).versione = 58;
  for (const id of NUOVI) { delete testo.progressi.equip[id]; for (const k of DATI.personaggi[id].skill) delete testo.run.livelliSkill[k]; }
  delete testo.progressi.assalto; delete testo.progressi.supporto;
  assert.deepEqual(R.leggiSalvataggio(JSON.stringify(testo)).run, JSON.parse(JSON.stringify(run)));
  // la forma delle run senza di loro non cambia
  assert.ok(!('ceppi' in run.eroi[0]) && !('inciso' in run.nemici[0]) && !('mercenari' in run));
  // con loro, a metà di uno scontro
  const s = R.iniziaRun(p, 9);
  for (let i = 0; i < 60 && R.inCorso(s); i++) { passo(s); if (!R.inCorso(s)) break; const x = JSON.parse(JSON.stringify(s)), y = R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s)).run; assert.ok(y, `al passo ${i}, fase ${s.fase}, la run non si legge`); assert.equal(y.fase, x.fase); }
});

// Un passo di una run giocata da Auto
function passo(s) {
  if (s.fase === 'buff') return R.scegliBuff(s, s.offerta[0]);
  if (s.fase === 'riposo') return R.riposa(s, 'cura');
  if (s.fase === 'percorso') return R.scegliStrada(s, 0);
  if (s.fase === 'parata') return R.risolviParata(s, R.parataAutomatica(s).esito);
  const u = ['avanza', 'azione'].includes(s.fase) && R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (s.fase === 'avanza') return R.avanza(s);
  if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s));
  const m = R.sceltaAutomatica(s), ev = R.esegui(s, m.skill, m.bersaglio);
  assert.ok(ev, `Auto ha scelto ${m.skill} su ${m.bersaglio}: ${R.blocco(s, m.skill)}`);
  return ev;
}
test('Auto gioca una run intera, e le anteprime dicono il vero', () => {
  const usate = new Set(), contate = { previsti: 0, giusti: 0 };
  for (const [i, regione] of ['cripta', 'fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'cripta', 'arena', 'teatro', 'tribunale', 'castello'].entries()) {
    const proprie = Object.fromEntries(NUOVI.map(id => [id, R.ultiPer(id)[i % 3]])), p = progressi({ proprie, livello: 1 + 2 * i });
    p[DATI.personaggi.assassino.ruolo] = null;
    if (i % 6 === 1) p.assalto = null;
    if (i % 6 === 4) p.supporto = null;   // con Zaira accanto l'energia di Ivo va quasi tutta nella ulti in due
    const s = R.iniziaRun(p, 100 + i, false, regione);
    for (let n = 0; n < 6000 && R.inCorso(s); n++) {
      const eroe = s.fase === 'azione' && s.eroi.find(e => e.id === s.attore);
      if (s.fase === 'avanza' && !R.ultiAutomatica(s)) {   // il prossimo a muoversi: se è un nemico che colpisce, i danni sono quelli annunciati
        const tutti = [...s.eroi, ...s.nemici].filter(u => u.pv > 0), primo = tutti.reduce((a, b) => (b.attesa < a.attesa - 1e-6 ? b : a));
        const dice = primo.lato === 'nemici' && R.previsioni(s)[primo.id];
        const ev = R.avanza(s);
        if (dice?.tipo === 'colpo' && !dice.nascosta && ev.some(e => e.tipo === 'azioneNemico') && !s.leggi) {
          const suo = Object.fromEntries(dice.colpi.map(c => [c.id, c.danno])), vero = id => ev.filter(e => e.tipo === 'danno' && e.id === id && !e.schegge).reduce((t, e) => t + e.valore, 0);
          contate.previsti++;
          if (Object.keys(suo).every(id => vero(id) === suo[id])) contate.giusti++;
        }
        continue;
      }
      const prima = eroe && s.punti, ev = passo(s);
      if (eroe && ev?.[0]?.skill) usate.add(ev[0].skill);
      if (ev?.[0]?.ulti) usate.add(ev[0].ulti);
      assert.ok([...s.eroi, ...s.nemici].every(u => Number.isFinite(u.pv) && Number.isFinite(u.attesa)), `numeri rotti in ${regione} dopo ${ev?.[0]?.skill || ev?.[0]?.ulti} (${prima})`);
    }
    assert.ok(!R.inCorso(s), `${regione} non finisce: ${s.fase}`);
  }
  assert.ok(contate.previsti > 150 && contate.giusti === contate.previsti, `anteprime giuste ${contate.giusti} su ${contate.previsti}`);
  const mai = [...NUOVI.flatMap(id => [...DATI.personaggi[id].skill, ...R.ultiPer(id)]), 'infermeria', 'cartaMacello'].filter(id => !usate.has(id));
  assert.deepEqual(mai, [], 'mosse che Auto non usa mai');
});
test('con un protagonista solo e tre di loro ogni mossa e ogni ulti trova un bersaglio, e la run finisce', () => {
  for (const solo of ['lui', 'lei']) for (const [i, trio] of [['carceriere', 'cerusico', 'macellaio'], ['cerusico', 'macellaio', 'cartomante'], ['carceriere', 'macellaio', 'cartomante']].entries()) for (const regione of ['arena', 'tribunale']) {
    const s = R.nuovaRun(50 + i, progressi({ livello: 20, proprie: Object.fromEntries(trio.map(id => [id, R.ultiPer(id)[i]])) }), false, regione, 0, null, [solo, ...trio]);
    for (let n = 0; n < 6000 && R.inCorso(s); n++) passo(s);
    assert.ok(!R.inCorso(s), `${solo} ${trio} ${regione}: ${s.fase}`);
    assert.ok(s.eroi.every(e => Number.isFinite(e.pv) && Number.isFinite(e.energia)));
  }
});
