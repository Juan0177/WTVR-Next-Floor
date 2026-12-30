// La quest del becchino vista da chi gioca: gli indizi nel cimitero, lo scavo, la sua pietra e che cosa cambia dopo. Le regole della quest sono in grafica/becchino.js: node --test prove/becchino.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita } = require('./schermata'), { progressi: pronti } = require('./simula-stampede');
const D = R.dati, LINGUE = Object.keys(TESTI), { lascito } = DATI.cimitero, copia = x => JSON.parse(JSON.stringify(x));
const grafica = path.join(__dirname, '../grafica'), leggi = f => fs.readFileSync(path.join(grafica, f), 'utf8'), fatti = {};
const { indizi: INDIZI, scene: SCENE, cose: COSE } = ASPETTO.borgo, IDS = Object.keys(INDIZI), QUEST = ['pista', 'sepolti', 'pietra'];

// Un borgo che non si vede ma in cui si cammina davvero, come in stampede-pagine.js
const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const { Borgo, MAPPE, SPORGE, mappaDi, tappeDi, caselleChiuse } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, SPORGE, mappaDi, tappeDi, caselleChiuse };')(ASPETTO, DATI, D, R, TESTI, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto);
// Tutto ciò che si è già visto quando si vince la prima Stampede, tranne la quest
const VISTE = [...Object.keys(SCENE), ...ASPETTO.borgo.segnate].filter(s => !QUEST.includes(s) && !IDS.includes(s)), senza = (...via) => VISTE.filter(s => !via.includes(s));
// fase: 0 prima di vincere, 1 si cerca, 2 si sa. trovati: gli indizi già presi. risponde: quale scelta si tocca. letto: un salvataggio da cui ripartire
function villaggio({ tappa = 'giardino', fase = 1, trovati = fase > 1 ? IDS : [], scene = VISTE, nome = 'cimitero', dove = 'porta', lingua = 'it', risponde = 0, letto, capo = 'lui', cura } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: copia(fatti[tappa] ??= pronti(R, tappa)), scene: [...scene, ...(fase ? ['pista'] : []), ...trovati, ...(fase > 1 ? ['sepolti', 'pietra'] : [])], scoperte: [], riserve: [], lezioni: [], consigliVisti: [], stato: null, salvataggi: [], vesti() {},
    salva() { this.salvataggi.push(this.testoSalvataggio()); }, fatto: [] });
  p.progressi.stampede.vinte = +(fase > 0);
  if (cura) R.scegliRecluta(p.progressi, cura);
  p.squadra = p.squadraNuova(); p.squadra.protagonista = capo;
  if (letto) p.applica(R.leggiSalvataggio(letto));
  p.schermate = { vai(x) { p.fatto.push(x); } };
  const b = Object.assign(Object.create(Borgo.prototype), { partita: p, detto: [], scelte: [], istanti: [], risponde, mondo: [], gente: [], gruppo: [], tasti: [], cose: new Map(), dette: {}, bloccato: 0, attivo: false, salutato: true, schermo: finto, luci: finto, vita: finto, cameras: finto, time: { now: 0, delayedCall() {} }, scene: finto,
    add: { sprite: (x, y, f) => sprite(f), image: (x, y, f) => sprite(f), rectangle: () => sprite(), graphics: () => sprite() }, inquadra() {}, async pausa() {}, passa: f => f(),
    async dice(chi, testo, scelte) { b.istanti.push(p.testoSalvataggio()); b.detto.push(`${chi.nome()}: ${testo()}`); if (scelte) b.scelte.push(scelte.map(f => f())); return scelte && b.risponde; } });
  b.arriva(nome, dove);
  return b;
}
const quieto = () => new Promise(f => setImmediate(f));
// Si tocca un punto della mappa e si va fin lì, un passo alla volta. Restituisce ciò che si è letto
async function va(b, x, y) {
  b.detto.length = b.scelte.length = 0;
  b.vaiVerso(x, y);
  assert.ok(b.strada, `${b.nome}: a ${x},${y} non si arriva`);
  for (let i = 0; b.strada && i < 300; i++) { b.decidi(1e6, 0, true); for (const g of b.gruppo) g.avanza(1); b.nascondiSovrapposti(); }
  await quieto(); await quieto();
  assert.equal(b.bloccato, 0, 'la scena è finita');
  return [...b.detto];
}
const testi = lingua => TESTI[lingua].grafica, cosa = (id, lingua = 'it') => testi(lingua).cose[id], dove = id => { const { x, y } = MAPPE.cimitero.azioni.find(a => a.indizio === id); return [x, y]; };
const posti = m => m.oggetti.filter(o => !o.aperto).flatMap(o => Array.from({ length: o.l * o.a }, (_, i) => `${o.x + i % o.l},${o.y - Math.floor(i / o.l)}`));
const ordini = l => (l.length < 2 ? [l] : l.flatMap(x => ordini(l.filter(y => y !== x)).map(r => [x, ...r]))), ARRIVI = Object.keys(MAPPE.cimitero.arrivi), FOSSA = [8, 9, 10], ALBERO = [25, 11], FONTANA = [9, 16];
// Le caselle dove si può andare a piedi
function raggiunte(b) {
  const viste = new Set(), coda = [[b.capo.x, b.capo.y]];
  for (const [x, y] of coda) { if (viste.has(x + ',' + y) || !b.libera(x, y)) continue; viste.add(x + ',' + y); if (!b.portaA(x, y)) coda.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return viste;
}
// Ogni momento della quest: prima, con ogni gruppo di indizi già presi, e dopo
const MOMENTI = [{ fase: 0 }, ...Array.from({ length: 16 }, (_, n) => ({ fase: 1, trovati: IDS.filter((_, i) => n >> i & 1) })), { fase: 2 }], detta = ({ fase, trovati = [] }) => `fase ${fase} [${trovati}]`;

// --- Prima ---
test('prima di vincere la Stampede non c\'è niente da cercare e niente cambia, anche con le zone 9 e 10 finite', async () => {
  for (const tappa of ['tribunale', 'giardino', 'pozzo', 'casa']) {
    const b = villaggio({ tappa, fase: 0 }), risorti = tappa !== 'tribunale', { oggetti, azioni, luci } = b.mappa;
    assert.equal(b.partita.progressi.stampede.vinte, 0); assert.equal(b.indagine.fase, 0, tappa); assert.equal(b.risorti, risorti);
    for (const q of [...oggetti, ...azioni, ...luci]) assert.ok(!q.indizio && (!q.fase || q.fase.includes(0)), `${tappa}: ${q.tipo || q.indizio}`);
    for (const x of ['solchi', 'vanga', 'registro', 'freccia', 'impronte', 'tombaBecchino', 'fossePiccole']) assert.ok(!b.cose.has(x), x);
    if (risorti) assert.equal(b.cose.get('fossaComune').foglio, COSE.fossaComune[0], 'la vanga è ancora nella fossa');
    assert.deepEqual(await va(b, 13, 3), [`${cosa('lapidi')}: ${testi('it').cartelli.lapidi}`]); assert.deepEqual(b.scelte, []);
    for (const id of ['lui', 'lei']) assert.ok(!b.suggerisce(id));
    b.arriva('borgo', 'torre');
    assert.equal(b.cose.get('fontana').foglio, COSE.fontana[+risorti]); assert.equal(b.cose.get('alberoSecco').foglio, COSE.alberoSecco[risorti ? 2 : 1]);
    b.detto.length = 0; b.partita.scene.push('risorti'); await b.racconta(); assert.deepEqual(b.detto, [], 'nessuno ne parla'); assert.ok(!b.novita);
  }
});
test('i salvataggi di chi non ha vinto la Stampede restano com\'erano', () => {
  for (const tappa of ['giardino', 'pozzo', 'casa']) {
    const b = villaggio({ tappa, fase: 0 }), c = villaggio({ letto: b.partita.testoSalvataggio() });
    assert.equal(c.indagine.fase, 0, tappa); assert.deepEqual(c.partita.scene.filter(s => IDS.includes(s) || QUEST.includes(s)), []);
  }
});

// --- Gli indizi ---
test('ogni indizio si raggiunge a piedi da ogni arrivo del cimitero, conta una volta sola e si rilegge', async () => {
  for (const da of ARRIVI) for (const id of IDS) {
    const b = villaggio({ dove: da }), p = b.partita, { essenza } = p.progressi, letto = await va(b, ...dove(id));
    assert.ok(letto[0].startsWith(cosa(id) + ': '), `${da} → ${id}: ${letto[0]}`);
    assert.equal(letto.length, INDIZI[id].length + 1); assert.match(letto.at(-1), /: 1 su 4\./); assert.deepEqual(b.indagine, { fase: 1, trovati: [id] }); assert.equal(p.salvataggi.length, 1);
    if (id === 'vanga') continue;                  // quella non c'è più
    b.detto.length = 0; b.premiA(); await quieto();
    assert.deepEqual(b.detto, letto.slice(0, 1), `${da} → ${id}: si rilegge solo che cosa c'è`);
    assert.deepEqual(b.indagine.trovati, [id]); assert.equal(p.salvataggi.length, 1); assert.equal(p.progressi.essenza, essenza);
  }
});
test('gli indizi si prendono in qualsiasi ordine, e solo con l\'ultimo si sa dove andare', async () => {
  for (const [n, ordine] of ordini(IDS).entries()) for (const lingua of LINGUE) {
    const b = villaggio({ dove: ARRIVI[n % ARRIVI.length], lingua }), { tutti } = testi(lingua).becchino;
    for (const [i, id] of ordine.entries()) {
      const letto = await va(b, ...dove(id)), caso = `${ordine} ${lingua}, ${id}`;
      assert.ok(letto[0].startsWith(cosa(id, lingua) + ': '), `${caso}: ${letto[0]}`); assert.equal(b.indagine.trovati.length, i + 1);
      assert.equal(letto.length, INDIZI[id].length + 1 + (i === 3 ? tutti.length : 0), caso); assert.equal(letto.some(t => t.endsWith(tutti[0])), i === 3, caso);
      for (const t of letto) assert.doesNotMatch(t, /undefined|\{|grafica\./, caso);
    }
    assert.equal(b.prossimoIndizio(), 'lapidi');
  }
});
// I solchi sono per terra: ci si cammina sopra, e chi segue ci si può fermare
test('i solchi si leggono da qualunque casella si arrivi, anche standoci sopra', async () => {
  const sbagliate = [];
  for (const q of raggiunte(villaggio())) {
    const b = villaggio(), [x, y] = q.split(',').map(Number);
    if (b.portaA(x, y)) continue;
    b.formaGruppo([x, y, 'giu']);
    if (!(await va(b, ...dove('solchi')))[0]?.startsWith(cosa('solchi') + ': ')) sbagliate.push(q);
  }
  assert.deepEqual(sbagliate, [], 'da qui parla un compagno invece dei solchi');
});
test('la vanga presa sparisce, libera la casella e non torna più', async () => {
  const [x, y] = dove('vanga');
  for (const lingua of LINGUE) {
    const b = villaggio({ lingua }), via = (b, caso) => {
      assert.ok(!b.cose.has('vanga') && !b.mappa.oggetti.some(o => o.tipo === 'vanga') && !b.azioneA(x, y), caso); assert.ok(b.libera(x, y), `${caso}: lì si cammina`);
      assert.ok(b.cose.has('registro') && b.cose.has('freccia') && b.cose.has('impronte'), `${caso}: il resto resta`);
    };
    const disegno = b.cose.get('vanga'); assert.ok(!b.libera(x, y)); assert.ok(b.mondo.includes(disegno));
    await va(b, x, y); via(b, 'subito'); assert.ok(!b.mondo.includes(disegno), 'il disegno è tolto');
    assert.deepEqual(await va(b, x, y), []); assert.deepEqual([b.capo.x, b.capo.y], [x, y]);
    b.arriva('borgo', 'cimitero'); b.arriva('cimitero', 'porta'); via(b, 'tornando');
    via(villaggio({ letto: b.partita.salvataggi.at(-1) }), 'ricaricando');
  }
  assert.ok(MAPPE.cimitero.oggetti.some(o => o.tipo === 'vanga'), 'la mappa di partenza resta com\'era');
});
test('chi segue dice dove cercare solo nel cimitero e solo finché si cerca', async () => {
  const chiede = async (b, id) => { const g = b.gruppo.find(g => g.id === id), { capo } = b; g.metti(capo.x + 1, capo.y); g.sprite.setVisible(true); capo.verso = 'destra'; b.gruppo.filter(q => q !== g && q !== capo).forEach(q => q.metti(capo.x, capo.y)); b.detto.length = 0; b.premiA(); await quieto(); return b.detto[0]; };
  for (const lingua of LINGUE) for (const [capo, altro] of [['lui', 'lei'], ['lei', 'lui']]) {
    const parole = testi(lingua).becchino.dove, consigli = Object.values(parole), mai = async (b, id) => { const t = await chiede(b, id); assert.ok(t && !consigli.some(c => t.endsWith(c)), t); };
    for (const { trovati } of MOMENTI.filter(m => m.fase === 1)) {
      const b = villaggio({ lingua, capo, trovati, dove: 'fossa' }), t = await chiede(b, altro), manca = IDS.find(id => !trovati.includes(id)) || 'lapidi';
      assert.equal(t, `${b.partita.nomeEroe(altro)}: ${parole[manca]}`, `[${trovati}]`);
      const compagno = b.gruppo.find(g => !['lui', 'lei'].includes(g.id)); await mai(b, compagno.id);
    }
    await mai(villaggio({ lingua, capo, nome: 'borgo', dove: 'torre' }), altro);
    for (const fase of [0, 2]) await mai(villaggio({ lingua, capo, fase, dove: 'fossa' }), altro);
  }
});

// --- Lo scavo ---
test('davanti alle due pietre non si scava finché manca un indizio', async () => {
  for (const { trovati } of MOMENTI.filter(m => m.fase === 1 && m.trovati.length < 4)) for (const lingua of LINGUE) {
    const b = villaggio({ trovati, lingua }), prima = b.partita.testoSalvataggio(), t = testi(lingua).becchino, letto = await va(b, ...dove('lapidi'));
    assert.equal(letto.length, 3); assert.ok(letto[0].endsWith(t.impronte) && letto[1].endsWith(t.presto)); assert.ok(letto[2].includes(trovati.length + (lingua === 'it' ? ' su 4' : ' of 4')));
    assert.deepEqual(b.scelte, [], 'nessuna scelta'); assert.equal(b.partita.testoSalvataggio(), prima); assert.equal(b.partita.salvataggi.length, 0);
  }
});
test('"Non ora" non cambia niente, e si può scavare dopo', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio({ trovati: IDS, lingua, risponde: 1 }), prima = b.partita.testoSalvataggio();
    assert.equal((await va(b, ...dove('lapidi'))).length, 1); assert.deepEqual(b.scelte, [[testi(lingua).becchino.scavate, testi(lingua).nonOra]]);
    assert.equal(b.partita.testoSalvataggio(), prima); assert.equal(b.partita.salvataggi.length, 0); assert.equal(b.indagine.fase, 1); assert.ok(b.cose.has('impronte'));
    b.risponde = 0; await va(b, ...dove('lapidi')); assert.equal(b.indagine.fase, 2);
  }
});
test('scavando c\'è la scena, poi si è davanti alla pietra del becchino con l\'essenza in tasca', async () => {
  assert.ok(lascito > 0);
  for (const lingua of LINGUE) for (const da of ARRIVI) {
    const b = villaggio({ trovati: IDS, lingua, dove: da }), p = b.partita, { essenza } = p.progressi, t = testi(lingua), letto = await va(b, ...dove('lapidi'));
    assert.equal(letto.length, 1 + SCENE.sepolti.length + SCENE.pietra.length, da); assert.equal(p.progressi.essenza, essenza + lascito);
    assert.ok(letto.at(-1).includes(lascito)); assert.ok(letto.some(q => q.startsWith(t.becchino.nome + ': ')), 'adesso ha un nome');
    for (const q of letto) assert.doesNotMatch(q, /undefined|\{|grafica\./);
    assert.deepEqual([b.nome, b.capo.x, b.capo.y], ['cimitero', ...MAPPE.cimitero.arrivi.pietra.slice(0, 2)]); assert.equal(b.davanti?.azione?.indizio, 'pietra');
    for (const x of ['tombaBecchino', 'fossePiccole']) assert.equal(b.cose.get(x)?.foglio, COSE[x][0], x);
    for (const x of ['solchi', 'vanga', 'registro', 'freccia', 'impronte']) assert.ok(!b.cose.has(x), `${x} non c'è più`);
    assert.deepEqual(await va(b, 13, 3), [`${t.cose.lapidiVuote}: ${t.cartelli.lapidiVuote}`]);
  }
});
test('con la sua pietra si parla, e le frasi girano', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio({ fase: 2, lingua, dove: 'pietra' }), { sotto, nome } = testi(lingua).becchino, { essenza } = b.partita.progressi, giro = [...sotto, sotto[0]];
    for (const frase of giro) { b.detto.length = 0; b.premiA(); await quieto(); assert.deepEqual(b.detto, [`${nome}: ${frase}`]); }
    assert.equal(new Set(sotto).size, sotto.length); assert.equal(b.partita.progressi.essenza, essenza);
  }
});
test('l\'essenza si prende una volta sola, in qualunque momento si chiuda il gioco', async () => {
  const intera = villaggio({ trovati: IDS }), { essenza } = intera.partita.progressi;
  await va(intera, ...dove('lapidi'));
  const chiusi = [...new Set([...intera.istanti, ...intera.partita.salvataggi])], casi = { 1: 0, 2: 0 };
  for (const letto of chiusi) {
    const b = villaggio({ letto }), p = b.partita, { fase } = b.indagine, aMetà = fase === 2 && !p.scene.includes('pietra'); casi[fase]++;
    assert.equal(p.progressi.essenza, essenza + (fase > 1 ? lascito : 0), `riaprendo in fase ${fase}`);
    const letto2 = await va(b, ...dove(fase > 1 ? 'pietra' : 'lapidi'));
    if (aMetà) assert.equal(letto2.length, SCENE.pietra.length, 'la fine della storia si sente lo stesso');
    assert.equal(p.progressi.essenza, essenza + lascito); assert.ok(QUEST.every(s => p.scene.includes(s)));
    const dopo = villaggio({ letto: p.testoSalvataggio() }); await va(dopo, ...dove('pietra')); await va(dopo, 13, 3);
    assert.equal(dopo.partita.progressi.essenza, essenza + lascito); assert.equal(dopo.detto.length, 1);
  }
  assert.ok(casi[1] && casi[2] > 1, 'si è chiuso prima, tra le due scene e dopo');
});

// --- Dopo ---
test('dopo, la fontana ha di nuovo le teste e sull\'albero non c\'è più sangue, anche per chi non l\'aveva letto', async () => {
  for (const lingua of LINGUE) for (const scene of [VISTE, senza('sangue')]) {
    const prima = villaggio({ nome: 'borgo', dove: 'torre', scene }), b = villaggio({ fase: 2, nome: 'borgo', dove: 'torre', scene, lingua }), t = testi(lingua);
    assert.equal(prima.cose.get('fontana').foglio, COSE.fontana[1]); assert.equal(prima.cose.get('alberoSecco').foglio, COSE.alberoSecco[2]);
    assert.equal(b.cose.get('fontana').foglio, COSE.fontana[0]); assert.equal(b.cose.get('alberoSecco').foglio, COSE.alberoSecco[1]);
    assert.deepEqual(await va(b, ...FONTANA), [`${t.cose.fontanaRiparata}: ${b.t('cartelli.fontanaRiparata')}`]);
    assert.deepEqual(await va(b, ...ALBERO), [], 'non si legge più il sangue'); assert.equal(b.nome, 'cimitero', 'l\'albero fa passare');
  }
});
test('dopo, l\'albero è acceso anche per chi non ha mai parlato con il becchino', () => {
  const b = villaggio({ fase: 2, nome: 'borgo', dove: 'torre', scene: senza('cimitero', 'sangue') });
  assert.equal(b.cose.get('alberoSecco').foglio, COSE.alberoSecco[1], 'fa passare, quindi non può sembrare spento');
});
test('Fosca parla del becchino solo quando si sa che fine ha fatto', () => {
  for (const lingua of LINGUE) {
    const { frasi, dopo } = testi(lingua).compagni.prefica, detta = b => b.frase('compagni', 'prefica')();
    for (const m of MOMENTI) {
      const b = villaggio({ ...m, lingua }), lette = Array.from({ length: 3 }, () => detta(b)), attese = m.fase > 1 ? dopo.becchino : frasi.at(-1);
      lette.forEach((t, i) => assert.equal(t, b.partita.t('grafica.compagni.prefica.' + (m.fase > 1 ? 'dopo.becchino.' : `frasi.${frasi.length - 1}.`) + i % attese.length), detta(b)));
    }
  }
});

// --- La mappa ---
test('la Stampede si apre dalla fossa in ogni momento della quest', async () => {
  for (const m of MOMENTI) for (const da of ['porta', 'strega', 'pietra', 'giardiniera']) for (const [x, y] of [...FOSSA.map(x => [x, 48]), [9, 47]]) {
    const b = villaggio({ ...m, dove: da });
    assert.equal(b.cose.get('fossaComune').foglio, COSE.fossaComune[+(m.fase > 0)], detta(m));
    assert.deepEqual(await va(b, x, y), []); assert.deepEqual(b.partita.fatto, ['stampede'], `${detta(m)} da ${da}`);
  }
});
test('in ogni momento nessuna casella ha due cose o due azioni, e nessuna strada si chiude', () => {
  for (const nome of ['cimitero', 'borgo']) for (const livello of tappeDi(nome)) for (const risorti of [false, true]) for (const m of risorti ? MOMENTI : [{ fase: 0 }]) {
    const mappa = mappaDi(nome, livello, 2, [], risorti, { fase: m.fase, trovati: m.trovati || [] }), caso = `${nome} ${livello}, ${detta(m)}`, pieni = posti(mappa), azioni = mappa.azioni.map(a => `${a.x},${a.y}`), chiuse = caselleChiuse(mappa);
    assert.equal(new Set(pieni).size, pieni.length, `${caso}: due cose nello stesso posto`); assert.equal(new Set(azioni).size, azioni.length, `${caso}: due azioni nella stessa casella`);
    for (const o of mappa.oggetti.filter(o => !o.aperto && o.fase)) assert.ok(!'#~=bMo '.includes(mappa.terreno[o.y][o.x]), `${caso}: ${o.tipo} è su un muro`);
    for (const p of [...mappa.porte, ...Object.values(mappa.arrivi).map(([x, y]) => ({ x, y }))]) assert.ok(!chiuse.has(`${p.x},${p.y}`), `${caso}: ${p.x},${p.y} è chiusa`);
  }
  const prima = raggiunte(villaggio({ fase: 0 }));
  for (const m of MOMENTI) {
    const b = villaggio(m), adesso = raggiunte(b), nuovi = new Set(posti({ oggetti: b.mappa.oggetti.filter(o => o.fase) }));
    for (const q of prima) assert.ok(adesso.has(q) !== nuovi.has(q), `${detta(m)}: ${q}`);
    for (const [nome, [x, y]] of Object.entries(MAPPE.cimitero.arrivi)) assert.ok(adesso.has(`${x},${y}`), `${detta(m)}: ${nome}`);
    for (const a of [...b.mappa.azioni, ...b.mappa.porte]) assert.ok([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => adesso.has(`${a.x + i},${a.y + j}`)) || a.tomba, `${detta(m)}: ${a.x},${a.y} non si usa`);
  }
});

// --- Chi ne parla ---
test('al ritorno John e Jane ne parlano una volta sola, anche con chi aveva già visto "quiete"', async () => {
  for (const lingua of LINGUE) for (const [viste, attese] of [[senza('quiete'), ['quiete', 'pista']], [VISTE, ['pista']], [senza('quiete', 'risorti'), ['quiete', 'pista', 'risorti']]]) {
    const b = villaggio({ scene: viste, nome: 'borgo', dove: 'torre', lingua }), { scene } = b.partita;
    scene.splice(scene.indexOf('pista'), 1);
    assert.ok(b.novita); await b.racconta();
    if (attese.includes('risorti')) { assert.ok(b.novita); await b.racconta(); }
    assert.equal(b.detto.length, attese.reduce((t, s) => t + SCENE[s].length, 0), attese.join()); assert.ok(attese.every(s => scene.includes(s)));
    for (const t of b.detto) assert.doesNotMatch(t, /undefined|\{|grafica\./);
    assert.ok(!b.novita, 'non resta niente da vedere'); b.detto.length = 0;
    for (const x of ['torre', 'inizio']) { b.arriva('borgo', x); await b.racconta(); } assert.deepEqual(b.detto, []);
    const c = villaggio({ letto: b.partita.testoSalvataggio(), nome: 'borgo', dove: 'torre' }); await c.racconta(); assert.deepEqual(c.detto, []); assert.ok(!c.novita, 'nemmeno ricaricando');
  }
});
test('durante e dopo la quest al ritorno non c\'è altro da raccontare', async () => {
  for (const m of MOMENTI.filter(m => m.fase)) { const b = villaggio({ ...m, nome: 'borgo', dove: 'torre' }); assert.ok(!b.novita, detta(m)); await b.racconta(); assert.deepEqual(b.detto, [], detta(m)); }
});

// --- Testi e disegni ---
test('i testi sono uguali nelle due lingue per forma e segnaposto, con una frase per ogni voce', () => {
  const forma = v => (typeof v === 'string' ? (assert.ok(v.trim()), [...new Set(v.match(/\{\w+\}/g) || [])].sort().join()) : Array.isArray(v) ? v.map(forma) : Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])]))), CARTELLI = ['lapidiVuote', 'fontanaRiparata'];
  const presi = lingua => { const { becchino, scene, cose, cartelli, compagni } = testi(lingua); return { becchino, scene: QUEST.map(s => scene[s]), cose: [...IDS, 'lapidi', ...CARTELLI].map(k => cose[k]), cartelli: CARTELLI.map(k => cartelli[k]), fosca: compagni.prefica.dopo }; };
  for (const lingua of LINGUE) {
    assert.deepEqual(forma(presi(lingua)), forma(presi('en')), lingua);
    const { becchino, scene } = testi(lingua);
    assert.deepEqual(Object.keys(becchino.indizi), IDS); assert.deepEqual(Object.keys(becchino.dove), [...IDS, 'lapidi']); assert.equal(becchino.tutti.length, 2);
    for (const id of IDS) assert.equal(becchino.indizi[id].length, INDIZI[id].length, `${lingua} ${id}`);
    for (const s of QUEST) assert.equal(scene[s].length, SCENE[s].length, `${lingua} ${s}`);
  }
});
test('ogni cosa della quest ha il suo disegno, e il file c\'è', () => {
  const cose = [...new Set(MAPPE.cimitero.oggetti.filter(o => o.fase).map(o => o.tipo))], immagini = leggi('generati/immagini.js');
  assert.equal(cose.length, 7);
  for (const id of [...cose, 'fossaComune', 'fontana', 'alberoSecco']) for (const f of COSE[id]) { assert.ok(fs.existsSync(path.join(grafica, f)), f); assert.ok(immagini.includes(f), `${f} non è tra le immagini generate`); }
  for (const id of ['vanga', 'registro', 'freccia', 'tombaBecchino']) assert.ok(SPORGE[id], `${id} si tocca anche in alto`);
  for (const id of IDS) { assert.ok(ASPETTO.borgo.segnate.includes(id), `${id} si perderebbe ricaricando`); assert.ok(MAPPE.cimitero.azioni.some(a => a.indizio === id)); }
});
test('?prova=becchino comincia dalla quest', () => {
  const prova = cerca => new Function('ASPETTO', 'DATI', 'D', 'R', 'location', leggi('prova.js') + '; return Prova;')(ASPETTO, DATI, D, R, { search: cerca }), scene = cerca => prova(cerca).scene();
  assert.deepEqual([...IDS, ...QUEST].filter(s => scene('?prova=becchino').includes(s)), []); assert.ok([...IDS, ...QUEST].every(s => scene('?prova').includes(s))); assert.ok(prova('?prova=becchino').progressi().stampede.vinte > 0);
});
