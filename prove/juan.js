// Juan, il centauro capitano della gilda, e la quest che lo fa comparire: node --test prove/juan.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')();
const DATI = JSON.parse(JSON.stringify(VERI)), R = creaRegole(DATI), D = R.dati, G = DATI.gilda, Q = G.quest, TUTTI = Object.keys(G.personaggi), GEN = DATI.generali;
const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) <= 1, `${detto ?? ''} ${a} contro ${b}`), copia = x => JSON.parse(JSON.stringify(x));
const { zoccolata, raduno, sfondamento } = G.skill, { carica } = G.ulti;
function progressi() {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(p.completate)) p.completate[id] = 1;
  for (const id of Object.keys(p.vinti)) p.vinti[id] = 1;
  return p;
}
function scontro(quanti = 3, { nodi = [], tipo = 'scheletro', ids = TUTTI } = {}) {
  const s = R.iniziaGilda({ ...progressi(), nodi }, 7, 'cripta', ids), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo, pv: 1e6, pvMax: 1e6, attacco: 1, mira: ids[0], attesa: 300 }));
  for (const e of s.eroi) Object.assign(e, { critico: -1, eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100 });
  if (s.eroi.some(e => e.id === 'tullio')) s.eroi.find(e => e.id === 'tullio').tuono = 0;
  return { s, n: s.nemici[0], n2: s.nemici[1], n3: s.nemici[2], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 5; };
function usa(s, chi, skill, b) { tocca(s, chi); const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill} non si può usare`); return ev; }
const danni = (ev, id) => ev.filter(e => e.tipo === 'danno' && e.id === id && !e.reazione).reduce((t, e) => t + e.valore, 0);
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 500; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const lancia = (s, b, energia = carica.energia) => { s.eroi.find(e => e.id === 'juan').energia = energia; tocca(s, 'vera'); return R.lanciaUlti(s, 'carica', b?.id ?? null); };

test('ha poca vita, costa il doppio e riceve meno cure', () => {
  const k = G.personaggi.juan;
  assert.ok(TUTTI.every(id => id === 'juan' || G.personaggi[id].vita > k.vita));
  assert.equal(k.prezzo, 20000);
  assert.equal(k.cure, 0.85);
  const { s, juan, vera } = scontro(1);
  juan.pv = vera.pv = 100;
  tocca(s, 'selva'); R.esegui(s, 'linfaViva', 'juan');
  usa(s, 'selva', 'linfaViva', vera);
  vicino(juan.pv - 100, (vera.pv - 100) * 0.85);
});
test('ha meno vita di Vera a ogni livello del gear, ma non meno di quattro quinti', () => {
  const armatura = { juan: 'bardatura', vera: 'pastrano' }, p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  G.gear.bardatura.livelli.forEach((_, i, l) => { for (const nodi of i === l.length - 1 ? [[], Object.keys(G.nodi)] : [[]]) {   // lo skill tree intero solo con il gear al massimo
    for (const id of Object.values(armatura)) p.gear[id] = i + 1;
    const s = R.iniziaGilda({ ...p, nodi }, 7, 'cripta', ['vera', 'juan']), [vera, juan] = ['vera', 'juan'].map(id => s.eroi.find(e => e.id === id).pvMax);
    assert.ok(juan < vera && juan >= vera * 0.8, `gear ${i + 1}, ${nodi.length} nodi: ${juan} contro ${vera}`);
  } });
});
test('le cure previste sono quelle che riceve davvero', () => {
  const { s, juan } = scontro(1);
  juan.pv = 100; tocca(s, 'selva');
  const prevista = R.previstoAlleati(s, 'linfaViva').find(x => x.id === 'juan').cura;
  R.esegui(s, 'linfaViva', 'juan');
  vicino(juan.pv - 100, prevista);
});

test('il suo gear aumenta il critico a ogni livello', () => {
  const pezzi = Object.values(G.gear).filter(g => g.per === 'juan' && g.iniziale);
  assert.equal(pezzi.length, 2);
  for (const g of pezzi) g.livelli.forEach((l, i) => assert.ok(l.critico > (g.livelli[i - 1]?.critico ?? 0)));
});
test('passiva: ogni punto di critico sopra il 100% diventa 2 di danno critico', () => {
  const { s, n, juan, vera } = scontro(1), colpo = (e, critico) => { Object.assign(e, { critico: critico - GEN.critProbabilita, critDanno: 0 }); n.traccia = ''; return danni(usa(s, e.id, D.personaggi[e.id].skill[0], n), 'p0'); };
  juan.eccesso = R.nuovaRun(0, progressi(), false, 'cripta', 0, null, ['juan']).eroi[0].eccesso;
  assert.equal(juan.eccesso, 2);
  const cento = colpo(juan, 1), centotrenta = colpo(juan, 1.3);
  vicino(centotrenta / cento * 100, (GEN.critMoltiplicatore + 0.6) / GEN.critMoltiplicatore * 100);
  assert.equal(colpo(vera, 1), colpo(vera, 1.3), 'solo lui');
});

test('Raduno: costa 2, e finché dura gli attacchi su un nemico solo colpiscono tutti', () => {
  assert.equal(raduno.costo, 2);
  const { s, juan } = scontro(3);
  usa(s, 'juan', 'raduno');
  const ev = usa(s, 'vera', 'dardo', s.nemici[1]), presi = s.nemici.map(n => danni(ev, n.id));
  assert.ok(presi.every(d => d > 0) && new Set(presi).size === 1, String(presi));
  agisce(s, juan);
  assert.ok(R.esegui(s, 'zoccolata', 'p0'));
  tocca(s, 'vera');
  const dopo = R.esegui(s, 'dardo', 'p1');
  assert.deepEqual(s.nemici.map(n => danni(dopo, n.id) > 0), [false, true, false], 'al suo turno finisce');
});
test('Raduno: la Catena fa danno pieno su tutti', () => {
  const { s } = scontro(3);
  usa(s, 'juan', 'raduno');
  const ev = usa(s, 'tullio', 'catena', s.nemici[2]);
  assert.equal(new Set(s.nemici.map(n => danni(ev, n.id))).size, 1);
});
test('Raduno: non due azioni di fila', () => {
  const { s, n, juan } = scontro(2);
  usa(s, 'juan', 'raduno');
  tocca(s, 'juan');
  assert.equal(R.blocco(s, 'raduno'), 'riposo');
  assert.equal(R.esegui(s, 'raduno', null), null);
  usa(s, 'juan', 'zoccolata', n);
  tocca(s, 'juan');
  assert.equal(R.blocco(s, 'raduno'), null);
  assert.ok(juan);
});
test('senza Raduno un attacco su uno colpisce solo lui', () => {
  const { s, n } = scontro(3), ev = usa(s, 'vera', 'dardo', n);
  assert.deepEqual(s.nemici.map(x => danni(ev, x.id) > 0), [true, false, false]);
});

const duro = Object.keys(DATI.nemici).find(id => DATI.nemici[id].difesa >= 0.2 && !DATI.nemici[id].cupola && !DATI.nemici[id].barre && !DATI.nemici[id].lastre);
test('Sfondamento: toglie tutta la difesa, che dalla seconda azione torna un po\' alla volta', () => {
  assert.equal(sfondamento.costo, 2);
  assert.equal(sfondamento.spacca, 7);
  const { s, n, vera } = scontro(1, { tipo: duro }), piena = R.difesa(n);
  assert.ok(piena > 0);
  usa(s, 'juan', 'sfondamento', n);
  const viste = [R.difesa(n)];
  for (let i = 0; i < 7; i++) { n.traccia = ''; usa(s, 'vera', 'dardo', n); viste.push(R.difesa(n)); }
  assert.deepEqual(viste.slice(0, 2), [0, 0]);
  for (let i = 2; i < viste.length; i++) assert.ok(viste[i] > viste[i - 1], String(viste));
  vicino(viste[7] * 1000, piena * 1000);
  assert.ok(vera);
});
test('Sfondamento: il suo colpo passa già senza difese, e l\'anteprima lo sa', () => {
  const { s, n } = scontro(1, { tipo: duro });
  tocca(s, 'juan');
  const previsto = R.dannoPrevisto(s, 'sfondamento', n);
  vicino(danni(R.esegui(s, 'sfondamento', 'p0'), 'p0'), previsto);
  vicino(previsto, 100 * sfondamento.molt);
});
test('Sfondamento: porta via scudi e vetro', () => {
  const { s, n } = scontro(1);
  Object.assign(n, { scudo: 5000, lastre: 3 });
  usa(s, 'juan', 'sfondamento', n);
  assert.deepEqual([n.scudo, n.lastre], [0, 0]);
  assert.ok(n.pv < n.pvMax);
});
test('Sfondamento: stordisce, cioè fa perdere un turno a chi non resiste ai ritardi', () => {
  const { s, n, n2 } = scontro(2);
  n.attesa = n2.attesa = 30;
  usa(s, 'juan', 'sfondamento', n);
  vicino(n.attesa - n2.attesa, R.intervallo(n));
});
test('se Juan cade, le difese tornano subito e i nemici si separano', () => {
  const { s, n, juan } = scontro(2, { tipo: duro }), piena = R.difesa(n);
  usa(s, 'juan', 'sfondamento', n);
  usa(s, 'vera', 'dardo', n);
  juan.ultima = ''; usa(s, 'juan', 'raduno');
  juan.pv = 1; juan.scudo = 0;
  Object.assign(n, { attacco: 1e5, mira: 'juan' });
  for (let i = 0; i < 20 && juan.pv > 0; i++) { n.mira = 'juan'; agisce(s, n); }
  assert.equal(juan.pv, 0);
  assert.equal(R.difesa(n), piena);
  assert.ok(s.nemici.every(x => !x.radunato));
});

test('la ulti si carica quando qualcuno prende di mira i nemici: 5 a mossa, 10 in più con le sue skill', () => {
  const { s, n, juan } = scontro(3);
  usa(s, 'vera', 'dardo', n); assert.equal(juan.energia, 5);
  usa(s, 'vera', 'vampata'); assert.equal(juan.energia, 10, 'una mossa su tutti conta una volta');
  usa(s, 'nerina', 'nube'); assert.equal(juan.energia, 15, 'anche se non fa danno');
  usa(s, 'marina', 'marea'); assert.equal(juan.energia, 15, 'gli aiuti ai compagni no');
  usa(s, 'juan', 'zoccolata', n); assert.equal(juan.energia, 20);
  usa(s, 'juan', 'raduno'); assert.equal(juan.energia, 35);
  usa(s, 'juan', 'sfondamento', n); assert.equal(juan.energia, 50);
  s.eroi.find(e => e.id === 'vera').energia = DATI.gilda.ulti.mezzogiorno.energia; tocca(s, 'vera'); R.lanciaUlti(s, 'mezzogiorno'); assert.equal(juan.energia, 55, 'anche con una ulti');
  for (let i = 0; i < 4; i++) usa(s, 'vera', 'dardo', n);
  assert.equal(juan.energia, 60, 'il massimo');
});
test('i colpi subiti non la caricano', () => {
  const { s, n, juan } = scontro(1);
  n.mira = 'juan'; agisce(s, n);
  assert.equal(juan.energia, 0);
});
test('la ulti si lancia da 40, consuma tutto e a 60 fa più danni', () => {
  assert.deepEqual([carica.energia, carica.massimo], [40, 60]);
  const { s, juan, n } = scontro(2);
  juan.energia = 39; tocca(s, 'vera');
  assert.equal(R.bloccoUlti(s, 'carica'), 'energia');
  assert.equal(R.lanciaUlti(s, 'carica', 'p0'), null);
  const quaranta = danni(lancia(s, n), 'p0');
  assert.equal(juan.energia, 0);
  vicino(quaranta, 100 * carica.molt);
  n.traccia = '';
  juan.impeto = 0;
  vicino(danni(lancia(s, n, 60), 'p0'), 100 * carica.molt * 1.5);
});
test('la ulti colpisce un nemico solo, o tutti con Raduno; senza bersaglio non parte', () => {
  const { s, n2 } = scontro(3);
  assert.equal(lancia(s, null), null);
  let ev = lancia(s, n2);
  assert.deepEqual(s.nemici.map(x => danni(ev, x.id) > 0), [false, true, false]);
  usa(s, 'juan', 'raduno');
  ev = lancia(s, n2);
  assert.ok(s.nemici.every(x => danni(ev, x.id) > 0));
});
test('la sua prima ulti è il colpo singolo più forte della gilda', () => {
  for (const [id, k] of Object.entries(G.ulti)) if (id !== 'carica') assert.ok(carica.molt >= (k.molt || 0) * (k.di === 'juan' ? 1.7 : 1.6), id);
});
test('dopo la ulti gli altri fanno il 30% in più, e ogni azione ne toglie il 5%', () => {
  const { s, n, n2, vera, juan } = scontro(2), colpo = () => { n2.traccia = ''; vera.energia = 0; return danni(usa(s, 'vera', 'dardo', n2), 'p1'); };
  const base = colpo();
  lancia(s, n);
  assert.equal(juan.impeto, 0, 'lui no');
  const visti = Array.from({ length: 8 }, colpo);
  [1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1, 1].forEach((m, i) => vicino(visti[i], base * m, i));
});
test('anche le azioni dei nemici consumano la spinta', () => {
  const { s, n, vera } = scontro(1);
  lancia(s, n);
  const prima = vera.impeto;
  agisce(s, n);
  assert.equal(vera.impeto, prima - 1);
});
test('l\'automatico usa le sue mosse e la ulti con un bersaglio', () => {
  const { s, juan } = scontro(3);
  tocca(s, 'juan');
  assert.equal(R.sceltaAutomatica(s).skill, 'raduno');
  juan.energia = 60;
  const u = R.ultiAutomatica(s);
  assert.equal(u.ulti, 'carica');
  assert.ok(R.lanciaUlti(s, u.ulti, u.bersaglio));
});
test('i quattro nodi', () => {
  const con = nodo => scontro(2, { nodi: [nodo] }), nodi = Object.keys(G.nodi).filter(id => G.nodi[id].ramo === 'juan' && !G.nodi[id].piccolo), ritocchi = Object.fromEntries(nodi.map(id => [G.nodi[id].ritocca.mossa, id]));
  assert.deepEqual(Object.keys(ritocchi).sort(), ['carica', 'raduno', 'sfondamento', 'supercritico']);
  { const { s, n } = con(ritocchi.raduno); n.attesa = 30; usa(s, 'juan', 'raduno'); assert.ok(n.attesa > 30, 'ritarda chi raduna'); }
  { const { s, n } = con(ritocchi.sfondamento); usa(s, 'juan', 'sfondamento', n); assert.ok(n.spaccato > sfondamento.spacca); }
  { const p = { ...progressi(), nodi: [ritocchi.supercritico] }; assert.ok(R.nuovaRun(0, p, false, 'cripta', 0, null, ['juan']).eroi[0].eccesso > 2); }
  { const { s, n, vera } = con(ritocchi.carica); lancia(s, n); assert.ok(vera.impeto > carica.impeto); }
});

// --- La quest ---
const pronti = () => { const p = progressi(); p.oro = 1e6; R.costruisciGilda(p); return p; };
// Finisce quella regione con quella squadra
function batti(p, regione, { healer = null } = {}) {
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  Object.assign(p, { healer, tank: 'pietra', spalla: null, dot: null, parata: null });
  const s = R.iniziaRun(p, 3, false, regione);
  finisci(s, DATI.regioni[regione].piani.length);
  assert.equal(s.fase, 'vittoria');
  R.incassa(p, s);
}
function finisci(s, piani) {
  for (let i = 0; i < 3000 && R.inCorso(s); i++) {
    for (const e of s.eroi) e.pv = Math.max(e.pv, e.pvMax);
    if (['avanza', 'azione'].includes(s.fase)) { for (const n of s.nemici) Object.assign(n, { pv: Math.min(n.pv, 1), scudo: 0, lastre: 0 }); }
    if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'azione') { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'parata') R.risolviParata(s, 'perfetta');
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else if (s.fase === 'buff') R.scegliBuff(s, s.offerta[0]);
  }
  assert.equal(s.piano, piani);
}
test('nella gilda si vede solo la sua sagoma, e non si può comprare né provare', () => {
  const p = pronti();
  assert.ok(!R.nellaGilda(p, 'juan') && R.nellaGilda(p, 'vera'));
  assert.equal(R.arruola(p, 'juan'), false);
  assert.equal(R.iniziaSaggio(p, 1, 'juan'), null);
});
test('il passante arriva solo dopo la Campionessa e poi il Colosso, senza healer', () => {
  assert.deepEqual([Q.prima, Q.poi], ['arena', 'fucina']);
  const p = pronti();
  batti(p, Q.poi); assert.equal(p.quest, 0, 'nell\'ordine sbagliato non conta');
  batti(p, Q.prima, { healer: 'chierica' }); assert.equal(p.quest, 0, 'con un healer non conta');
  batti(p, Q.prima); assert.equal(p.quest, 1);
  batti(p, Q.poi, { healer: 'chierica' }); assert.equal(p.quest, 1);
  assert.ok(!R.passante(p));
  batti(p, Q.poi); assert.equal(p.quest, 2);
  assert.ok(R.passante(p));
  batti(p, Q.prima); assert.equal(p.quest, 2, 'non torna indietro');
});
test('senza la sede il passante non si fa vedere', () => {
  const p = pronti(); Object.assign(p, { quest: 2, gilda: null });
  assert.ok(!R.passante(p));
  assert.equal(R.iniziaSfida(p, 1), null);
});
test('la sfida: tre piani, solo John e Jane, e non dà altro', () => {
  const p = pronti();
  assert.equal(R.iniziaSfida(p, 1), null, 'prima del passante no');
  p.quest = 2; p.reclute = ['chierica', 'pietra']; p.healer = 'chierica'; p.tank = 'pietra';
  p.ripartenza = null;
  const prima = copia(p), s = R.iniziaSfida(p, 4);
  assert.deepEqual(s.eroi.map(e => e.id), ['lui', 'lei']);
  finisci(s, Q.piani.length);
  assert.equal(Q.piani.length, 3);
  assert.equal(s.fase, 'uscita');
  R.incassa(p, s);
  assert.deepEqual(p, { ...prima, quest: 3 });
});
test('i nemici della sfida si adeguano a John e Jane: gear più forte, nemici più forti in proporzione', () => {
  const prova = livello => {
    const p = pronti(); p.quest = 2;
    for (const id of ['spada', 'arco', 'corazza', 'mantello']) p.gear[id] = livello;
    const s = R.iniziaSfida(p, 4), attacco = s.eroi.reduce((t, e) => t + e.attacco, 0), vita = s.eroi.reduce((t, e) => t + e.pvMax, 0);
    for (const n of s.nemici) assert.equal(n.pvMax, Math.round(D.nemici[n.tipo].vita * s.misura[n.tipo].vita), 'in campo valgono quei numeri');
    return Object.entries(s.misura).map(([tipo, m]) => ({ tipo, ...m, suAttacco: m.vita / attacco, suVita: m.danno / vita }));
  };
  const prima = prova(6), dopo = prova(8), quasi = (a, b) => assert.ok(Math.abs(a / b - 1) < 0.02, `${a} ${b}`);
  assert.deepEqual(prima.map(x => x.tipo), Q.piani.flatMap(x => x.gruppi[0].nemici));
  dopo.forEach((x, i) => {
    assert.ok(x.vita > prima[i].vita * 2 && x.danno > prima[i].danno, 'più forti');
    quasi(x.suAttacco, prima[i].suAttacco); quasi(x.suVita, prima[i].suVita);
  });
});
test('persa la sfida il passante resta, e non si è perso niente', () => {
  const p = pronti(); p.quest = 2;
  const prima = copia(p), s = R.iniziaSfida(p, 4);
  for (const e of s.eroi) e.pv = 1;
  for (const n of s.nemici) n.attacco = 1e6;
  for (let i = 0; i < 500 && R.inCorso(s); i++) if (s.fase === 'avanza') R.avanza(s); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); for (const n of s.nemici) n.pv = n.pvMax; }
  assert.equal(s.fase, 'sconfitta');
  R.incassa(p, s);
  assert.deepEqual(p, prima);
});
test('vinta la sfida e la moneta Juan costa 12.690', () => {
  const p = pronti(); p.quest = 3; p.oro = Q.prezzo;
  assert.equal(Q.prezzo, 12690);
  assert.ok(R.nellaGilda(p, 'juan'));
  assert.equal(R.prezzoGilda(p, 'juan'), 12690);
  assert.equal(R.prezzoGilda(p, 'vera'), G.prezzo);
  assert.ok(R.arruola(p, 'juan'));
  assert.equal(p.oro, 0);
});
test('la quest si salva, e i salvataggi di prima cominciano da capo', () => {
  const p = pronti(); p.quest = 2;
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {})).progressi.quest, 2);
  const vecchio = JSON.parse(R.scriviSalvataggio(p, {})); vecchio.versione = 30; delete vecchio.progressi.quest; delete vecchio.progressi.gilda;
  assert.equal(R.leggiSalvataggio(JSON.stringify(vecchio)).progressi.quest, 0);
  p.quest = 9;
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {})), null);
  p.quest = 3; assert.ok(R.nellaGilda(p, 'juan') && R.arruola(p, 'juan'));
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {})));
  p.quest = 1; assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {})), null, 'non si può averlo senza quest');
});
test('una sfida lasciata a metà non si riprende', () => {
  const p = pronti(); p.quest = 2;
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, R.iniziaSfida(p, 1))).run, null);
});
test('testi di Juan in inglese e in italiano', () => {
  for (const l of ['en', 'it']) {
    const T = TESTI[l].gilda;
    assert.ok(T.personaggi.juan.nome === 'Juan' && T.passive.supercritico.testo && T.ulti.carica.testo);
    for (const id of G.personaggi.juan.skill) assert.ok(T.skill[id].testo);
  }
});
