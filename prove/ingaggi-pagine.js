// Gli otto da riprendere visti da chi gioca: il carro nel borgo, le scene, il registro delle consegne, la targa del cottimo e la fine. Le regole sono in ingaggi.js: node --test prove/ingaggi-pagine.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata'), { seiGilda } = require('./carica');
const { MAPPE, mappaDi, caselleChiuse, CASELLA, TOMBE } = require('../grafica/mappe.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const LINGUE = Object.keys(TESTI), FORMATI = [[640, 360], [851, 424], [1440, 760], [360, 640], [412, 915]], I = DATI.ingaggi, PRIMI = R.capitoli.slice(0, 4), OTTO = PRIMI.flatMap(id => I.capitoli[id].chi), A = ASPETTO.ingaggi;
const Borgo = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'MAPPE', 'mappaDi', 'CASELLA', 'TOMBE', 'Phaser', 'Effetti', leggi('borgo.js') + leggi('quest.js') + leggi('carro.js') + '; return Borgo;')(ASPETTO, DATI, R.dati, R, TESTI, MAPPE, mappaDi, CASELLA, TOMBE, { Scene: class {} }, { fai() {} });
const { Pannello, ETICHETTE } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'segno', 'Phaser', 'Schermate', 'Partita', ['mattoni.js', 'stati.js', 'glossario.js', 'stanza.js'].map(leggi).join('\n') + require('./pannello') + leggi('ingaggi.js') + '; return { Pannello, ETICHETTE };')(ASPETTO, DATI, R.dati, R, TESTI, null, { Scene: class {} }, class {}, class {});
const chiavi = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chiavi(v).map(x => k + '.' + x) : [k])).sort(), NIENTE = /undefined|NaN|\{\w*\}?|\b(grafica|ingaggi|regole|scene|sole)\.\w/;

// Finita la torre fino al Giardino, con i primi sei della gilda. ingaggi: i capitoli finiti
function progressi({ ingaggi = [], rapito = null, comprati = [] } = {}) {
  const p = R.nuoviProgressi(), zone = Object.keys(DATI.regioni);
  for (const id of zone.slice(0, zone.indexOf('giardino') + 1)) p.completate[id] = p.vinti[id] = 1;
  Object.assign(p, { oro: 1e6, quest: 3 });
  assert.ok(require('./carica').sede(R, p));
  for (const id of seiGilda(DATI)) assert.ok(R.arruola(p, id), id);
  Object.assign(p, { ingaggi: [...ingaggi], rapito, oro: 1e6 });
  for (const id of comprati) assert.ok(R.arruola(p, id), id);
  return p;
}
const GIA = Object.keys(ASPETTO.borgo.scene).filter(s => !['carro', 'caporale', 'fineRapporto', ...Object.values(A.trovati)].includes(s));

// --- Le parole ---
test('i testi ci sono in tutte le lingue, una frase per ogni voce', () => {
  for (const l of LINGUE) {
    const { ingaggi, scene, sole } = TESTI[l].grafica;
    assert.deepEqual(chiavi(ingaggi), chiavi(TESTI.en.grafica.ingaggi), l);
    for (const nome of ['carro', 'caporale', 'fineRapporto', ...Object.values(A.trovati)]) {
      assert.equal(scene[nome].length, ASPETTO.borgo.scene[nome].length, `${l} ${nome}`);
      assert.ok(scene[nome].length <= (nome === 'fineRapporto' ? 12 : 8), `${nome} è lunga`);
    }
    for (const id of R.capitoli) {
      assert.equal(ingaggi.ingressi[id].length, A.ingressi[id].voci.length, `${l} ${id}`);
      assert.ok(ingaggi.capitoli[id].testo && TESTI[l].ingaggi.capitoli[id].nome);
    }
  }
});
test('ogni capitolo ha chi parla, i suoi due, chi comanda e una scena al ritorno', () => {
  for (const id of PRIMI) {
    const { voci, prima } = A.ingressi[id], vengono = ASPETTO.borgo.scene[A.trovati[id]];
    assert.ok(voci.includes('capo') && voci[prima] !== undefined && voci.indexOf('capo') >= prima, 'chi comanda parla quando si vede');
    for (const chi of I.capitoli[id].chi) { assert.ok(voci.includes(chi) || vengono.includes(chi), chi); assert.ok(vengono.includes(chi), chi); assert.ok(ASPETTO.borgo.passi[chi], chi); }
  }
  for (const chi of OTTO) assert.ok(ASPETTO.borgo.scene.fineRapporto.includes(chi), chi);
  assert.ok(ASPETTO.borgo.passi.caporale);
});
test('la scena d\'ingresso annuncia il numero di mosse che si vuole davvero', () => {
  const numero = { en: ['', 'one', 'two', 'three'], it: ['', 'una', 'due', 'tre'] }, [[quante]] = DATI.nemici.caposquadra.regola.quote;
  assert.ok(DATI.nemici.caposquadra.regola.quote.flat().every(q => q === quante));
  for (const l of LINGUE) {
    for (const id of PRIMI) assert.ok(TESTI[l].grafica.ingaggi.ingressi[id].some((t, i) => A.ingressi[id].voci[i] === 'capo' && t.toLowerCase().includes(numero[l][quante])), `${l} ${id}`);
    assert.ok(TESTI[l].grafica.ingaggi.cottimo.includes(String(quante)), l);
  }
});

// --- Il borgo ---
function borgo(pr, { lingua = 'it', scene = GIA, stato = null } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: pr, scene: [...scene], salva() {}, fatto: [], schermate: { vai(x) { p.fatto.push(x); } }, stato, lezioni: [], consigliVisti: [] });
  p.squadra = p.squadraNuova();
  const detto = [], venuti = [], b = Object.assign(Object.create(Borgo.prototype), { partita: p, detto, venuti, gente: [], gruppo: [], dette: {},
    async dice(chi, testo) { detto.push({ chi: chi.volto || '', nome: chi.nome(), testo: testo() }); }, passa: f => f(), arriva(...dove) { p.fatto.push(dove.join()); }, scena: f => f(),
    async davantiAlCarro(scena, chi) { venuti.push([scena, ...chi]); await this.battute(scena, { premio: p.cifra(I.premio) }); } });
  return b;
}
const tutto = b => b.detto.map(d => `${d.nome}: ${d.testo}`).join('\n');
test('il carro c\'è da quando si aspettano gli otto, e resta', () => {
  const ha = b => b.mappaOra('borgo').oggetti.some(o => o.tipo === 'carro'), presto = progressi();
  presto.completate.giardino = 0;
  assert.equal(ha(borgo(presto)), false); assert.ok(!borgo(presto).daDire().includes('carro'));
  for (const ingaggi of [[], PRIMI, R.capitoli]) assert.ok(ha(borgo(progressi({ ingaggi }))));
  // chi aveva già sentito l'annuncio degli arrivi vede lo stesso il carro
  assert.ok(borgo(progressi(), { scene: [...GIA, 'arrivi'] }).daDire().includes('carro'));
});
test('davanti al carro si arriva a piedi, e i posti delle scene sono liberi a ogni livello del villaggio', () => {
  const { di, capogilda, caporale, otto } = MAPPE.borgo.ingaggi, { carro, strada } = MAPPE.borgo.arrivi, posti = [di, capogilda.at(-1), caporale.at(-1), strada, ...otto].map(([x, y]) => x + ',' + y);
  assert.equal(otto.length, OTTO.length); assert.equal(new Set(posti.filter(q => q !== caporale.at(-1).join())).size, posti.filter(q => q !== caporale.at(-1).join()).length, 'due nello stesso posto');
  for (let livello = 1; livello <= 5; livello++) for (const sala of [false, true]) {
    const m = mappaDi('borgo', livello, 2, [], true, undefined, sala, true), chiuse = caselleChiuse(m), visti = new Set([carro.slice(0, 2).join()]), coda = [carro];
    for (const q of [...posti, carro.slice(0, 2).join()]) assert.ok(!chiuse.has(q), `${q} al livello ${livello}`);
    for (const g of m.gente) assert.ok(!posti.includes(g.x + ',' + g.y), `${g.id} è già lì`);
    for (let q; (q = coda.shift());) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = [q[0] + dx, q[1] + dy], k = v.join(); if (v[0] >= 0 && v[1] >= 0 && v[1] < m.terreno.length && v[0] < m.terreno[0].length && !chiuse.has(k) && !visti.has(k)) { visti.add(k); coda.push(v); } }
    for (const nome of ['gilda', 'negozio', 'torre']) { const a = MAPPE.borgo.arrivi[nome]; if (a) assert.ok(visti.has(a.slice(0, 2).join()), `${nome}: di qua non si passa`); }
    assert.ok(m.azioni.some(a => a.apri === 'ingaggi' && Math.abs(a.x - carro[0]) + Math.abs(a.y - carro[1]) === 1), 'da lì si tocca il carro');
  }
});
test('la prima volta il capogilda racconta, poi il carro apre il registro', async () => {
  for (const lingua of LINGUE) for (const rapito of [null, 'lui', 'lei']) {
    const b = borgo(progressi({ rapito }), { lingua });
    await b.alCarro();
    assert.ok(b.detto.some(d => d.chi === 'capogilda')); assert.deepEqual(b.partita.fatto.filter(x => x === 'ingaggi'), ['ingaggi']);
    assert.ok(b.partita.scene.includes('carro')); assert.doesNotMatch(tutto(b), NIENTE);
    if (rapito) assert.ok(b.detto.every(d => d.chi !== rapito), `parla ${rapito}, che non c'è`);
    const quante = b.detto.length;
    await b.alCarro();
    assert.equal(b.detto.length, quante, 'la seconda volta si apre e basta');
  }
});
test('chi torna da un capitolo scende davanti al carro, e parla solo chi c\'è', async () => {
  for (const lingua of LINGUE) for (const rapito of [null, 'lui', 'lei']) for (const [i, id] of R.capitoli.entries()) {
    const prima = R.capitoli.slice(0, i), viste = [...GIA, 'carro', ...prima.map(x => A.trovati[x]), ...(i === 4 ? ['caporale'] : [])], b = borgo(progressi({ ingaggi: R.capitoli.slice(0, i + 1), rapito }), { lingua, scene: viste });
    await b.raccontaIngaggi();
    const attese = id === 'caporale' ? ['fineRapporto'] : id === PRIMI.at(-1) ? [A.trovati[id], 'caporale'] : [A.trovati[id]];
    assert.deepEqual(b.venuti.map(v => v[0]), attese, `${lingua} ${id}`);
    assert.deepEqual(b.venuti[0].slice(1), id === 'caporale' ? OTTO : I.capitoli[id].chi);
    if (attese[1]) assert.deepEqual(b.venuti[1].slice(1), ['caporale']);
    assert.doesNotMatch(tutto(b), NIENTE);
    if (rapito) assert.ok(b.detto.every(d => d.chi !== rapito), `${lingua} ${id}: parla ${rapito}, che non c'è`);
    if (id === 'caporale') assert.ok(tutto(b).includes(b.partita.cifra(I.premio)) || TESTI[lingua].grafica.scene.fineRapporto.every(t => !t.includes('{premio}')));
    assert.deepEqual(b.ingaggiDaDire(), [], 'si dice una volta sola');
  }
});
test('chi aveva già gli otto non deve più riprenderli, ma il Caporale viene lo stesso', () => {
  const p = progressi({ ingaggi: PRIMI, comprati: OTTO }), b = borgo(p, { scene: [...GIA, 'carro'] });
  assert.deepEqual(b.ingaggiDaDire(), ['caporale']);
});

// --- Il registro ---
function pagina(luogo, lingua = 'it', [largo, alto] = FORMATI[0], pr = progressi(), prepara = () => {}) {
  const S = schermata(lingua, largo, alto, s => { if (s.luogo && s[s.luogo]) s[s.luogo](s.corpo, s.partita); }), p = S.partita, { ripulisci } = S.corpo;
  Object.assign(S, { luogo, vai(l) { this.luogo = l; p.fatto.push(l); } });
  Object.assign(p, { schermate: S, progressi: pr, stato: null, scene: [...GIA], fatto: [], ferma() {}, piano() { p.fatto.push('piano'); }, entraIngaggio(id) { p.fatto.push('entra ' + id); }, borgo: { arriva(...dove) { p.fatto.push(dove.join()); } } });
  prepara(S, p);
  S.rifai();
  return S;
}
const letto = S => [...S.cornice.scritte, ...S.corpo.scritte].map(q => q.t).join(' ').replace(/\s+/g, ' ');
const bottone = (S, t) => [S.cornice, S.corpo].flatMap(f => f.pulsanti.filter(b => b.t === t).map(b => f.tocchi.find(x => x.x === b.x && x.y === b.y && x.bottone)))[0];
function ordinata(S, caso) {
  const { corpo: f, cornice: c } = S, { largo, alto } = S.partita.stanza.formato, copre = (q, k) => q.x < k.x + k.l && k.x < q.x + q.l && q.y < k.y + k.a && k.y < q.y + q.a;
  for (const q of f.scritte) assert.ok(q.x >= f.x && q.x + q.l <= f.x + f.largo, `${caso}: "${q.t}" esce dalla pagina`);
  for (const q of [...c.scritte, ...c.pulsanti]) assert.ok(q.x >= 0 && q.x + q.l <= largo && q.y >= 0 && q.y + q.a <= alto, `${caso}: "${q.t}" esce dallo schermo`);
  for (const q of f.scritte) { const r = f.schede.find(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); if (r) assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal suo riquadro`); }
  for (const l of [f.scritte, c.scritte]) l.forEach((q, i) => { for (const k of l.slice(i + 1)) assert.ok(!copre(q, k), `${caso}: "${q.t}" e "${k.t}" si coprono`); });
  assert.doesNotMatch(letto(S), NIENTE, caso);
}
for (const formato of FORMATI) for (const lingua of LINGUE) test(`il registro ${formato.join('x')} ${lingua}: chi, dove, la regola e che cosa si può fare, senza coprirsi`, () => {
  for (const ingaggi of [[], ['galera'], PRIMI, R.capitoli]) for (const rapito of [null, 'lei']) for (const id of R.capitoli) {
    const S = pagina('ingaggi', lingua, formato, progressi({ ingaggi, rapito }), S => { S.ingaggioVisto = id; }), caso = `${id} dopo ${ingaggi.length}${rapito ? ' in uno' : ''}`, { chi } = I.capitoli[id], stato = S.statoCapitolo(id), t = letto(S);
    ordinata(S, caso);
    assert.equal(stato, ingaggi.includes(id) ? 'fatto' : chi || PRIMI.every(x => ingaggi.includes(x)) ? 'aperto' : 'chiuso', caso);
    for (const x of R.capitoli) assert.ok(t.includes(S.nomeCapitolo(x)) || t.includes(S.nomeCapitolo(x).slice(0, 8)), `${caso}: manca ${x}`);
    if (stato === 'chiuso') { assert.ok(!S.parteCapitolo(id)); assert.ok(bottone(S, S.ing('prima')).ferma ?? true); continue; }
    assert.ok(t.includes(S.luogoCapitolo(id)), caso); assert.ok(t.includes(S.partita.t('grafica.regole.cottimo.nome')), caso);
    const vai = bottone(S, S.ing(stato === 'fatto' ? 'rifai' : chi ? 'vai' : 'vaiCaporale'));
    assert.ok(vai, caso); vai.azione();
    assert.equal(S.partita.stato?.ingaggio, id, caso); assert.ok(S.partita.fatto.includes('entra ' + id), 'la prima volta c\'è la scena');
    assert.deepEqual(S.partita.stato.eroi.map(e => e.id).sort(), R.squadraIngaggio(progressi({ ingaggi, rapito }), id, S.ospitiIngaggio()).sort(), caso);
  }
});
test('chi non si è ancora trovato è una sagoma, e di chi è già a casa si vede il nome', () => {
  const S = pagina('ingaggi', 'it', FORMATI[0], progressi({ ingaggi: ['galera'] })), nomi = letto(S);
  assert.ok(I.capitoli.galera.chi.every(id => nomi.includes(S.partita.nomeEroe(id))));
  assert.ok(I.capitoli.banco.chi.every(id => S.cercato(id) && !S.corpo.scritte.some(q => q.t.includes(S.partita.nomeEroe(id)))));
});
for (const formato of FORMATI) for (const lingua of LINGUE) test(`nella sede ${formato.join('x')} ${lingua}: chi non è mai arrivato si trova dal carro, dopo si assume come gli altri`, () => {
  const S = pagina('gilda', lingua, formato, progressi({ ingaggi: ['galera'] })), p = S.partita, manca = OTTO.slice(2), scritto = letto(S);
  assert.deepEqual(OTTO.filter(id => S.cercato(id)), manca);
  assert.deepEqual(manca.filter(id => R.inVendita(p.progressi).includes(id)), []);
  assert.ok(scritto.includes(S.ing('dalCarro').split(' ')[0])); assert.doesNotMatch(scritto, NIENTE);
  for (const id of manca) assert.ok(!S.corpo.scritte.some(q => q.t === p.nomeEroe(id)), id);
  for (const id of I.capitoli.galera.chi) assert.ok(S.corpo.scritte.some(q => q.t.startsWith(p.nomeEroe(id).slice(0, 5))), id);
  Object.assign(S, { porta(...dove) { p.fatto.push(dove.join()); } });
  const posti = S.corpo.tocchi.filter(t => t.a === ASPETTO.scheda.bacheca.alto), prima = p.scene.length;
  p.scene.push('carro'); let aperto = 0;
  for (const t of posti) { S.luogo = 'gilda'; S.ingaggioVisto = null; t.azione(); if (S.luogo === 'ingaggi') { aperto++; assert.ok(S.ingaggioVisto && S.ingaggioVisto !== 'galera'); } }
  assert.equal(aperto, manca.length); assert.equal(p.scene.length, prima + 1);
});
test('dal Caporale si sceglie chi viene, con il tocco o con i numeri: due degli otto, tre se si è rimasti in uno', () => {
  for (const rapito of [null, 'lui']) {
    const S = pagina('ingaggi', 'it', FORMATI[0], progressi({ ingaggi: PRIMI, rapito })), quanti = rapito ? 3 : 2;
    assert.equal(S.ingaggioVisto, 'caporale'); assert.equal(S.ospitiIngaggio().length, quanti);
    const fuori = OTTO.filter(id => !S.ospitiIngaggio().includes(id)), [a, b] = fuori;
    S.scegliOspite(a); assert.ok(S.ospitiIngaggio().includes(a)); assert.equal(S.ospitiIngaggio().length, quanti);
    S.tastoIngaggi({ key: String(OTTO.indexOf(b) + 1) });
    assert.deepEqual(S.ospitiIngaggio().slice(-2), [a, b]);
    const vengono = S.ospitiIngaggio();
    bottone(S, S.ing('vaiCaporale')).azione();
    assert.deepEqual(S.partita.stato.eroi.map(e => e.id).filter(id => OTTO.includes(id)).sort(), [...vengono].sort());
    assert.equal(S.partita.stato.eroi.length, 4);
  }
});
test('con uno scontro in sospeso non se ne comincia un altro', () => {
  const S = pagina('ingaggi', 'it', FORMATI[0], progressi(), (S, p) => { p.stato = R.iniziaIngaggio(p.progressi, 7, 'galera'); });
  assert.ok(R.inCorso(S.partita.stato)); assert.equal(S.parteCapitolo('banco'), null); assert.ok(bottone(S, S.ing('inCorso')));
});
test('la scena d\'ingresso si vede una volta sola', () => {
  const S = pagina('ingaggi', 'it', FORMATI[0], progressi(), (S, p) => { p.scene.push(A.ingressi.galera.segna); });
  S.partita.ingaggio('galera');
  assert.ok(S.partita.fatto.includes('piano') && !S.partita.fatto.some(x => x.startsWith('entra')));
});

// --- Lo scontro ---
// Davanti a chi vuole il cottimo, senza disegnare: segna ciò che si dice e i numeri
function scontro(id = 'caporale', { lingua = 'it', formato = FORMATI[0], barra = 1 } = {}) {
  const S = pagina(null, lingua, formato, progressi({ ingaggi: PRIMI })), p = S.partita, s = R.iniziaIngaggio(p.progressi, 7, id, R.ospitiScelti(p.progressi)), detto = [], niente = () => {};
  Object.assign(s, { piano: I.capitoli[id].piani.length - 1, fase: 'riposo', strade: [], buff: [] });
  R.riposa(s, 'cura');
  const n = s.nemici.find(x => DATI.nemici[x.tipo].regola?.id === 'cottimo');
  n.barra = barra;
  Object.assign(p, { stato: s, detto, vista: new Map([...s.eroi, ...s.nemici].map(u => [u.id, { ...u }])), dico(f) { detto.push(f()); }, attore: () => ({ x: 0, y: 0, petto: { y: 0 } }),
    pannello: { numero(b, t) { detto.push(t); }, disegna: niente }, stanza: { ...p.stanza, luci: { lampo: niente }, regia: { onda: niente, bagliore: niente }, scossa: niente, async pausa() {} } });
  p.cottimo = p.vistaCottimo();
  return { S, p, s, n };
}
test('gli eventi tengono la targa al passo: numero nuovo, conto esatto, una di troppo', async () => {
  for (const lingua of LINGUE) {
    const { p, n } = scontro('caporale', { lingua });
    assert.equal(p.cottimo.capo, n.id);
    await p.ev_cottimo({ id: n.id, quota: 2 }); assert.deepEqual([p.cottimo.quota, p.cottimo.fatti, p.cottimo.errori], [2, 0, 0]);
    assert.ok(p.detto.at(-1) === '2' && p.detto.at(-2).includes('2'));
    await p.ev_consegnato({ id: n.id }); assert.equal(p.cottimo.fatti, p.cottimo.quota);
    await p.ev_cottimoSbagliato({ id: n.id, troppi: true }); assert.deepEqual([p.cottimo.fatti > p.cottimo.quota, p.cottimo.errori], [true, 1]);
    await p.ev_cottimo({ id: n.id, quota: 1 }); assert.deepEqual([p.cottimo.quota, p.cottimo.fatti, p.cottimo.errori], [1, 0, 1], 'gli errori restano');
    await p.ev_cottimoSbagliato({ id: n.id, troppi: false }); assert.deepEqual([p.cottimo.fatti, p.cottimo.errori], [0, 2]);
    assert.doesNotMatch(p.detto.join(' '), NIENTE);
    const { nome, testo } = p.spiegaCottimo();
    assert.ok(nome); assert.doesNotMatch(testo, NIENTE);
  }
});
test('ogni evento della regola ha la sua scena, e ogni mossa nuova come si muove', () => {
  for (const tipo of ['cottimo', 'consegnato', 'cottimoSbagliato']) assert.equal(typeof Partita.prototype['ev_' + tipo], 'function', tipo);
  for (const id of ['caporale', 'caposquadra', 'avventizio']) for (const m of [DATI.nemici[id].schema, ...(DATI.nemici[id].atti || [])].flat()) assert.ok(ASPETTO.mosse[m], m);
});
const targa = ETICHETTE.find(e => e.id === 'cottimo');
for (const formato of FORMATI) for (const lingua of LINGUE) test(`la targa ${formato.join('x')} ${lingua}: quante ne vuole, quante ne ha avute, il numero dopo e gli errori`, () => {
  for (const [fatti, quota, prossima, errori] of [[0, 2, null, 0], [2, 2, 3, 1], [3, 2, 1, 3], [1, 3, 2, 2]]) for (const spazio of [formato[0] - 40, 200, 120]) {
    const { S, p } = scontro('caporale', { lingua, formato, barra: prossima ? 2 : 1 }), pezzi = [], schede = [], rett = [], larga = t => S.corpo.larga(t);
    Object.assign(p, { cottimo: { ...p.cottimo, fatti, quota, prossima, errori } });
    const P = Object.assign(Object.create(Pannello.prototype), { partita: p, larga, scheda: (x, y, l, a) => schede.push({ x, y, l, a }), testo(x, y, t) { if (t) pezzi.push({ x, y, l: larga(t), a: 11, t }); }, icona(x, y, t) { pezzi.push({ x, y, l: 13, a: 13, t }); }, fondo: { fillStyle(c) { this.c = c; }, fillRect(x, y, l, a) { rett.push({ x, y, l, a, c: this.c }); } } });
    assert.ok(targa.c(p));
    const l = targa.disegna(P, 10, 10, spazio), t = pezzi.map(q => q.t).join(' ');
    assert.ok(l <= spazio, `${l} in ${spazio}`); assert.ok(t.includes(`${fatti}/${quota}`), t); assert.doesNotMatch(t, NIENTE);
    if (prossima && spazio >= 200) assert.ok(t.includes(p.tCottimo('targa.prossima', { prossima })), t);
    assert.equal(rett.filter(q => q.c === ASPETTO.colori.male).length, errori, 'una tacca rossa per errore');
    for (const q of [...pezzi, ...rett]) assert.ok(dentro(q, schede[0]), `"${q.t || 'tacca'}" esce`);
    pezzi.forEach((q, i) => { for (const k of pezzi.slice(i + 1)) assert.ok(q.x + q.l <= k.x || k.x + k.l <= q.x, `"${q.t}" e "${k.t}"`); });
  }
});
test('dove nessuno lo pretende la targa non c\'è', () => {
  const S = pagina(null), p = S.partita;
  p.stato = R.iniziaIngaggio(p.progressi, 7, 'galera'); p.cottimo = p.vistaCottimo();
  assert.equal(p.cottimo, null); assert.ok(!targa.c(p));
});

// --- La fine ---
for (const formato of FORMATI) for (const lingua of LINGUE) test(`la fine ${formato.join('x')} ${lingua}: persa si può ripetere con gli stessi, vinta si torna al carro`, () => {
  for (const id of ['botti', 'caporale']) for (const bene of [false, true]) {
    const scelti = id === 'caporale' ? ['nilo', 'cesira'] : [], S = pagina('riepilogo', lingua, formato, progressi({ ingaggi: PRIMI.filter(x => x !== id) }), (S, p) => {
      p.stato = R.iniziaIngaggio(p.progressi, 7, id, scelti);
      Object.assign(p.stato, { fase: bene ? 'uscita' : 'sconfitta', piano: 2 }); Object.assign(p, { ospitiQui: scelti });
      R.incassa(p.progressi, p.stato);
    }), p = S.partita, caso = `${id} ${bene ? 'vinta' : 'persa'}`;
    ordinata(S, caso);
    const altra = S.ripeti();
    assert.equal(!!altra, !bene, caso);
    if (bene) { assert.ok(p.progressi.ingaggi.includes(id)); if (id !== 'caporale') for (const chi of I.capitoli[id].chi) assert.ok(letto(S).includes(p.nomeEroe(chi)), chi); continue; }
    const c = p.stato.eroi.map(e => e.id);
    altra.azione();
    assert.deepEqual([p.stato.ingaggio, p.stato.piano, ...p.stato.eroi.map(e => e.id)], [id, 1, ...c], caso);
  }
});
test('uscendo si torna al carro: vinto nel villaggio, altrimenti con il registro aperto', () => {
  for (const fase of ['uscita', 'sconfitta', 'azione']) {
    const S = pagina(null), p = S.partita;
    p.stato = Object.assign(R.iniziaIngaggio(p.progressi, 7, 'galera'), { fase });
    p.esciIngaggio();
    assert.deepEqual(p.fatto, ['borgo,carro', fase === 'uscita' ? 'villaggio' : 'ingaggi']); assert.equal(p.stato, null);
    if (fase !== 'uscita') assert.equal(S.ingaggioVisto, 'galera');
  }
});
