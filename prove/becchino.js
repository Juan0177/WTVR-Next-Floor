// La quest del becchino vista da chi gioca: gli indizi nel cimitero, lo scavo, la sua ombra, la sua pietra e che cosa cambia dopo. La quest è in grafica/becchino.js: node --test prove/becchino.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, Partita, schermata, dentro } = require('./schermata'), { progressi: pronti } = require('./simula-stampede');
const D = R.dati, LINGUE = Object.keys(TESTI), { lascito } = DATI.cimitero, copia = x => JSON.parse(JSON.stringify(x));
const grafica = path.join(__dirname, '../grafica'), leggi = f => fs.readFileSync(path.join(grafica, f), 'utf8'), fatti = {};
const { indizi: INDIZI, scene: SCENE, cose: COSE } = ASPETTO.borgo, IDS = Object.keys(INDIZI), QUEST = ['pista', 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra'], PARLATE = QUEST.filter(s => s !== 'battuto');

// Un borgo che non si vede ma in cui si cammina davvero, come in stampede-pagine.js
const sprite = foglio => { const o = { foglio, visible: true, active: true, setVisible(v) { o.visible = v; return io; } }, io = new Proxy(o, { get: (q, k) => (k in q ? q[k] : () => io), set: (q, k, v) => { q[k] = v; return true; } }); return io; };
const finto = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : finto), set: () => true, apply: () => finto, construct: () => finto });
const { Borgo, MAPPE, SPORGE, mappaDi, tappeDi, caselleChiuse } = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'Phaser', 'Effetti', 'Controller', 'Luci', 'Vita', ['mappe.js', 'borgo.js', 'quest.js', 'becchino.js', 'carro.js'].map(leggi).join('\n') + '; return { Borgo, MAPPE, SPORGE, mappaDi, tappeDi, caselleChiuse };')(ASPETTO, DATI, D, R, TESTI, { Scene: class {} }, { fai() {}, passo() {} }, { verso: null }, finto, finto);
// Tutto ciò che si è già visto quando si vince la prima Stampede, tranne la quest
const VISTE = [...Object.keys(SCENE), ...ASPETTO.borgo.segnate].filter(s => !QUEST.includes(s) && !IDS.includes(s)), senza = (...via) => VISTE.filter(s => !via.includes(s));
// fase: 0 prima di vincere, 1 si cerca, 2 c'è la sua ombra, 3 riposa. trovati: gli indizi già presi. risponde: quale scelta si tocca. letto: un salvataggio da cui ripartire
function villaggio({ tappa = 'giardino', fase = 1, trovati = fase > 1 ? IDS : [], scene = VISTE, nome = 'cimitero', dove = 'porta', lingua = 'it', risponde = 0, letto, capo = 'lui', cura } = {}) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: copia(fatti[tappa] ??= pronti(R, tappa)), scene: [...scene, ...(fase ? ['pista'] : []), ...trovati, ...(fase > 1 ? ['sepolti', 'ombra'] : []), ...(fase > 2 ? ['battuto', 'riposo', 'pietra'] : [])], scoperte: [], riserve: [], lezioni: [], consigliVisti: [], stato: null, salvataggi: [], vesti() {},
    salva() { this.salvataggi.push(this.testoSalvataggio()); }, fatto: [] });
  p.progressi.stampede.vinte = +(fase > 0);
  if (fase) { p.progressi.completate.mezzanino = 1; p.progressi.liberato = capo === 'lui' ? 'lei' : 'lui'; }   // la quest si fa in due: chi era stato rapito è già tornato
  if (cura) R.scegliRecluta(p.progressi, cura);
  p.squadra = p.squadraNuova(); p.squadra.protagonista = capo;
  if (letto) p.applica(R.leggiSalvataggio(letto));
  p.schermate = { vai(x) { p.fatto.push(x); }, chiudi() {} };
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
const MOMENTI = [{ fase: 0 }, ...Array.from({ length: 16 }, (_, n) => ({ fase: 1, trovati: IDS.filter((_, i) => n >> i & 1) })), { fase: 2 }, { fase: 3 }], detta = ({ fase, trovati = [] }) => `fase ${fase} [${trovati}]`;

// --- Prima ---
test('finché uno dei due è stato rapito la quest è ferma, e poi riprende da dov\'era; se era finita resta finita', async () => {
  for (const [momento, dopo] of [[{ fase: 1, trovati: IDS.slice(0, 2) }, 0], [{ fase: 2 }, 0], [{ fase: 3 }, 3]]) for (const capo of ['lui', 'lei']) {
    const b = villaggio({ ...momento, capo }), pr = b.partita.progressi, senza = capo === 'lui' ? 'lei' : 'lui';
    Object.assign(pr, { rapito: senza, liberato: null }); pr.completate.mezzanino = 0;
    assert.equal(b.indagine.fase, dopo); b.arriva('cimitero', 'porta');
    assert.ok(!b.gente.some(g => g.id === 'becchino')); for (const id of ['solchi', 'vanga', 'registro', 'freccia']) assert.ok(!dopo || !b.cose.has(id));
    assert.ok(!b.suggerisce(capo)); assert.ok(!R.sfidabile(pr, R.BECCHINO)); assert.equal(R.iniziaOmbra(pr, R.BECCHINO, 1), null);
    Object.assign(pr, { rapito: null, liberato: senza }); pr.completate.mezzanino = 1;
    assert.equal(b.indagine.fase, momento.fase); assert.ok(R.sfidabile(pr, R.BECCHINO));
  }
});
test('prima di vincere la Stampede non c\'è niente da cercare e niente cambia, anche con le zone 9 e 10 finite', async () => {
  for (const tappa of ['tribunale', 'giardino', 'pozzo', 'casa']) {
    const b = villaggio({ tappa, fase: 0 }), risorti = tappa !== 'tribunale', { oggetti, azioni, luci } = b.mappa;
    assert.equal(b.partita.progressi.stampede.vinte, 0); assert.equal(b.indagine.fase, 0, tappa); assert.equal(b.risorti, risorti);
    for (const q of [...oggetti, ...azioni, ...luci]) assert.ok(!q.indizio && (!q.fase || q.fase.includes(0)), `${tappa}: ${q.tipo || q.indizio}`);
    for (const x of ['solchi', 'vanga', 'registro', 'freccia', 'impronte', 'tombaBecchino', 'fossePiccole']) assert.ok(!b.cose.has(x), x);
    assert.ok(!b.gente.length, 'nessuno fa la guardia');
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
    for (const fase of [0, 3]) await mai(villaggio({ lingua, capo, fase, dove: 'fossa' }), altro);
    assert.equal(await chiede(villaggio({ lingua, capo, fase: 2, dove: 'fossa' }), altro), `${villaggio({ lingua }).partita.nomeEroe(altro)}: ${parole.becchino}`);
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
test('scavando esce la sua ombra, parla, e si apre la pagina da cui la si sfida', async () => {
  for (const lingua of LINGUE) for (const da of ARRIVI.filter(a => a !== 'becchino')) {
    const b = villaggio({ trovati: IDS, lingua, dove: da }), p = b.partita, { essenza } = p.progressi, letto = await va(b, ...dove('lapidi'));
    assert.equal(letto.length, 1 + SCENE.sepolti.length + SCENE.ombra.length, da); assert.equal(p.progressi.essenza, essenza, 'il premio è per chi vince');
    for (const q of letto) assert.doesNotMatch(q, /undefined|\{|grafica\.|Egidio/, 'il nome lo dice solo alla fine');
    assert.deepEqual([b.nome, b.capo.x, b.capo.y], ['cimitero', ...MAPPE.cimitero.arrivi.becchino.slice(0, 2)]); assert.equal(b.davanti?.persona?.id, 'becchino');
    assert.deepEqual(p.fatto, ['tomba']); assert.equal(p.schermate.tombaScelta, R.BECCHINO); assert.equal(b.indagine.fase, 2);
    assert.ok(b.cose.has('fossePiccole') && !b.cose.has('tombaBecchino')); for (const x of ['solchi', 'vanga', 'registro', 'freccia', 'impronte']) assert.ok(!b.cose.has(x), `${x} non c'è più`);
  }
});
test('chi torna senza averla battuta la ritrova lì, che dice una cosa sola', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio({ fase: 2, lingua, dove: 'becchino' }), t = testi(lingua), { ancora } = t.becchino;
    for (const frase of [...ancora, ancora[0]]) { b.detto.length = 0; b.partita.fatto.length = 0; b.premiA(); await quieto(); assert.deepEqual(b.detto, [`${t.gente.becchino.nome[0]}: ${frase}`]); assert.deepEqual(b.partita.fatto, ['tomba']); }
    b.detto.length = 0; await b.racconta(); assert.deepEqual(b.detto, [], 'tornando da una sconfitta non riparte niente');
    assert.deepEqual(await va(b, 13, 3), [`${t.cose.lapidiVuote}: ${t.cartelli.lapidiVuote}`], 'le pietre si leggono lo stesso');
  }
});
test('con una run in sospeso, prima si sceglie che cosa farne', async () => {
  const b = villaggio({ fase: 2, dove: 'becchino', risponde: 2 }), p = b.partita;
  p.stato = R.iniziaRun(copia(p.progressi), 1, false, 'cripta'); b.premiA(); await quieto();
  assert.equal(b.detto.length, 2); assert.equal(b.scelte.length, 1); assert.deepEqual(p.fatto, []);
});
test('sulla sua pietra c\'è il nome, e a turno John e Jane dicono qualcosa', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio({ fase: 3, lingua, dove: 'pietra' }), t = testi(lingua), { davanti } = t.becchino, { essenza } = b.partita.progressi;
    for (const [i, frase] of [...davanti, davanti[0]].entries()) { b.detto.length = 0; b.premiA(); await quieto(); assert.deepEqual(b.detto, [`${t.cose.tombaBecchino}: ${t.cartelli.tombaBecchino}`, `${b.partita.nomeEroe(i % 2 ? 'lui' : 'lei')}: ${frase}`]); }
    assert.equal(davanti.length % 2, 0, 'ognuno dice sempre le sue'); assert.equal(b.partita.progressi.essenza, essenza); assert.ok(!b.gente.length, 'non torna');
  }
});
// Finisce lo scontro come farebbe la partita: vinto o perso, incassa e salva, poi si esce
function combatte(b, vinta) {
  const p = b.partita, s = p.stato = R.iniziaOmbra(p.progressi, 5, R.BECCHINO); assert.ok(s); p.borgo = b;
  if (!vinta) s.fase = 'sconfitta';
  else for (let i = 0; s.fase !== 'uscita' && i < 5000; i++) {
    for (const n of s.nemici) n.pv = Math.min(n.pv, 1);
    for (const e of s.eroi) e.pv = e.pvMax;
    if (s.fase === 'parata') R.risolviParata(s, 'blocco'); else if (s.fase === 'avanza') R.avanza(s); else if (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s)); else { const m = R.sceltaAutomatica(s); R.esegui(s, m.skill, m.bersaglio); }
  }
  assert.equal(s.fase, vinta ? 'uscita' : 'sconfitta');
  p.incassa([]); p.incassa([]);
}
test('persa non cambia niente, vinta c\'è la fine della storia e poi la sua pietra', async () => {
  for (const lingua of LINGUE) {
    const b = villaggio({ fase: 2, lingua, dove: 'becchino' }), p = b.partita, { essenza } = p.progressi, t = testi(lingua);
    p.ferma = () => {};
    combatte(b, false); p.esci(); await b.racconta();
    assert.deepEqual([b.nome, b.davanti?.persona?.id, b.indagine.fase], ['cimitero', 'becchino', 2]); assert.deepEqual(b.detto, []); assert.equal(p.progressi.essenza, essenza);
    combatte(b, true); assert.ok(p.scene.includes('battuto')); assert.equal(p.progressi.essenza, essenza + lascito, 'una volta sola anche se si incassa due volte');
    p.stato.fase = 'uscita'; p.esci(); p.stato = null; await b.racconta();
    assert.equal(b.detto.length, SCENE.riposo.length + SCENE.pietra.length); for (const q of b.detto) assert.doesNotMatch(q, /undefined|\{|grafica\./);
    assert.ok(b.detto.some(q => q.includes('Egidio'))); assert.equal(b.indagine.fase, 3); assert.equal(b.davanti?.azione?.indizio, 'pietra');
    for (const x of ['tombaBecchino', 'fossePiccole']) assert.equal(b.cose.get(x)?.foglio, COSE[x][0], x);
    assert.ok(!b.gente.length); b.detto.length = 0; await b.racconta(); assert.deepEqual(b.detto, []);
    assert.deepEqual(await va(b, 13, 3), [`${t.cose.lapidiVuote}: ${t.cartelli.lapidiVuote}`]);
  }
});
test('l\'essenza si prende una volta sola, in qualunque momento si chiuda il gioco', async () => {
  const intera = villaggio({ trovati: IDS }), p = intera.partita, { essenza } = p.progressi;
  await va(intera, ...dove('lapidi')); const prima = [...intera.istanti, ...p.salvataggi]; intera.istanti.length = p.salvataggi.length = 0;
  combatte(intera, true); p.stato = null; p.esci = Partita.prototype.esci; p.ferma = () => {}; intera.arriva('cimitero', 'becchino'); await intera.racconta();
  const casi = {};
  for (const [letto, vinta] of [...prima.map(x => [x, false]), ...intera.istanti.map(x => [x, true]), ...p.salvataggi.map(x => [x, true])]) {
    const b = villaggio({ letto }), q = b.partita, { fase } = b.indagine; (casi[fase] ??= []).push(vinta);
    assert.equal(q.scene.includes('battuto'), vinta, 'la vittoria e il premio stanno nello stesso salvataggio'); assert.equal(q.progressi.essenza, essenza + (vinta ? lascito : 0), `riaprendo in fase ${fase}`);
    if (!vinta) { const scritte = await va(b, 13, fase > 1 ? 5 : 3); assert.ok(scritte.length); assert.deepEqual(q.fatto, ['tomba']); assert.equal(q.progressi.essenza, essenza); continue; }
    if (fase < 3) { const scritte = await va(b, 13, 5); assert.equal(scritte.length, SCENE.riposo.length + SCENE.pietra.length, 'la fine della storia si sente lo stesso'); assert.deepEqual(q.fatto, [], 'non la si affronta di nuovo'); }
    else await va(b, ...dove('pietra'));
    assert.equal(q.progressi.essenza, essenza + lascito); assert.ok(QUEST.every(s => q.scene.includes(s)));
  }
  assert.ok(casi[1] && casi[2].includes(true) && casi[2].includes(false) && casi[3], 'si è chiuso in ogni punto');
});

// --- Dopo ---
test('dopo, la fontana ha di nuovo le teste e sull\'albero non c\'è più sangue, anche per chi non l\'aveva letto', async () => {
  for (const lingua of LINGUE) for (const scene of [VISTE, senza('sangue')]) {
    const prima = villaggio({ nome: 'borgo', dove: 'torre', scene }), b = villaggio({ fase: 3, nome: 'borgo', dove: 'torre', scene, lingua }), t = testi(lingua);
    const ombra = villaggio({ fase: 2, nome: 'borgo', dove: 'torre', scene }); assert.equal(ombra.cose.get('fontana').foglio, COSE.fontana[1], 'finché non riposa resta tutto com\'è'); assert.equal(ombra.cose.get('alberoSecco').foglio, COSE.alberoSecco[2]);
    assert.equal(prima.cose.get('fontana').foglio, COSE.fontana[1]); assert.equal(prima.cose.get('alberoSecco').foglio, COSE.alberoSecco[2]);
    assert.equal(b.cose.get('fontana').foglio, COSE.fontana[0]); assert.equal(b.cose.get('alberoSecco').foglio, COSE.alberoSecco[1]);
    assert.deepEqual(await va(b, ...FONTANA), [`${t.cose.fontanaRiparata}: ${b.t('cartelli.fontanaRiparata')}`]);
    assert.deepEqual(await va(b, ...ALBERO), [], 'non si legge più il sangue'); assert.equal(b.nome, 'cimitero', 'l\'albero fa passare');
  }
});
test('dopo, l\'albero è acceso anche per chi non ha mai parlato con il becchino', () => {
  const b = villaggio({ fase: 3, nome: 'borgo', dove: 'torre', scene: senza('cimitero', 'sangue') });
  assert.equal(b.cose.get('alberoSecco').foglio, COSE.alberoSecco[1], 'fa passare, quindi non può sembrare spento');
});
test('Fosca parla del becchino solo quando riposa', () => {
  for (const lingua of LINGUE) {
    const { frasi, dopo } = testi(lingua).compagni.prefica, detta = b => b.frase('compagni', 'prefica')();
    for (const m of MOMENTI) {
      const b = villaggio({ ...m, lingua }), lette = Array.from({ length: 3 }, () => detta(b)), attese = m.fase > 2 ? dopo.becchino : frasi.at(-1);
      lette.forEach((t, i) => assert.equal(t, b.partita.t('grafica.compagni.prefica.' + (m.fase > 2 ? 'dopo.becchino.' : `frasi.${frasi.length - 1}.`) + i % attese.length), detta(b)));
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
    const b = villaggio(m), adesso = raggiunte(b), nuovi = new Set([...posti({ oggetti: b.mappa.oggetti.filter(o => o.fase) }), ...b.gente.map(g => `${g.x},${g.y}`)]);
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
  const forma = v => (typeof v === 'string' ? (assert.ok(v.trim()), [...new Set(v.match(/\{\w+\}/g) || [])].sort().join()) : Array.isArray(v) ? v.map(forma) : Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])]))), CARTELLI = ['lapidiVuote', 'fontanaRiparata', 'tombaBecchino'];
  const presi = lingua => { const { becchino, scene, cose, cartelli, compagni } = testi(lingua); return { becchino, scene: PARLATE.map(s => scene[s]), cose: [...IDS, 'lapidi', ...CARTELLI].map(k => cose[k]), cartelli: CARTELLI.map(k => cartelli[k]), fosca: compagni.prefica.dopo }; };
  for (const lingua of LINGUE) {
    assert.deepEqual(forma(presi(lingua)), forma(presi('en')), lingua);
    const { becchino, scene } = testi(lingua);
    assert.deepEqual(Object.keys(becchino.indizi), IDS); assert.deepEqual(Object.keys(becchino.dove), [...IDS, 'lapidi', 'becchino']); assert.equal(becchino.tutti.length, 2);
    for (const id of IDS) assert.equal(becchino.indizi[id].length, INDIZI[id].length, `${lingua} ${id}`);
    for (const s of PARLATE) assert.equal(scene[s].length, SCENE[s].length, `${lingua} ${s}`);
  }
});
test('ogni cosa della quest ha il suo disegno, e il file c\'è', () => {
  const cose = [...new Set(MAPPE.cimitero.oggetti.filter(o => o.fase).map(o => o.tipo))], immagini = leggi('generati/immagini.js');
  assert.equal(cose.length, 7);
  for (const id of [...cose, 'fossaComune', 'fontana', 'alberoSecco']) for (const f of COSE[id]) { assert.ok(fs.existsSync(path.join(grafica, f)), f); assert.ok(immagini.includes(f), `${f} non è tra le immagini generate`); }
  for (const id of ['vanga', 'registro', 'freccia', 'tombaBecchino']) assert.ok(SPORGE[id], `${id} si tocca anche in alto`);
  for (const id of IDS) { assert.ok(ASPETTO.borgo.segnate.includes(id), `${id} si perderebbe ricaricando`); assert.ok(MAPPE.cimitero.azioni.some(a => a.indizio === id)); }
});
// La pagina da cui la si sfida, con la gilda al completo
function pagina(lingua, l, a) {
  const S = schermata(lingua, l, a, S => S.tomba(S.corpo, S.partita)), pr = S.partita.progressi;
  for (const m of [pr.completate, pr.vinti]) for (const id in m) m[id] = 1;
  pr.stampede.vinte = 1; pr.quest = 3; pr.ingaggi = [...R.capitoli]; require('./carica').sede(R, pr); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(pr, id);
  Object.assign(S, { tombaScelta: R.BECCHINO, luogo: 'tomba', conGilda: true });
  S.partita.borgo = { arriva() {}, tocca: true };
  S.rifai();
  return S;
}
for (const [l, a] of [[640, 360], [1440, 760], [360, 640], [412, 915]]) for (const lingua of LINGUE) test(`la pagina da cui la si sfida, ${l}x${a} ${lingua}: la regola, il premio, una volta sola e con la squadra della storia`, () => {
  const S = pagina(lingua, l, a), scritte = [...S.corpo.scritte, ...S.cornice.scritte].map(q => q.t).join(' ').replace(/\s+/g, ' '), t = testi(lingua).becchino.tomba;
  for (const x of [t.chiede, t.sfida, t.comeFare.split(' ').slice(0, 3).join(' '), String(lascito)]) assert.ok(scritte.includes(x), x);
  assert.doesNotMatch(scritte, /undefined|NaN|\{|grafica\.|cimitero\./); assert.ok(!S.puoSeconda(R.BECCHINO)); assert.equal(R.volteMassime(R.BECCHINO), 1); assert.equal(R.premioOmbra(S.partita.progressi, R.BECCHINO), lascito, 'è scritto in alto durante lo scontro');
  assert.ok(!S.cornice.tocchi.some(q => ['meno', 'piu'].includes(q.tasto)), 'non si sceglie quante volte');
  let fatto; S.partita.sfida = (...x) => { fatto = x; }; S.sfidaTomba(); assert.deepEqual(fatto, [R.BECCHINO, false, 1]);
});
test('?prova=becchino comincia dalla quest', () => {
  const prova = cerca => new Function('ASPETTO', 'DATI', 'D', 'R', 'location', leggi('prova.js') + '; return Prova;')(ASPETTO, DATI, D, R, { search: cerca }), scene = cerca => prova(cerca).scene();
  assert.deepEqual([...IDS, ...QUEST].filter(s => scene('?prova=becchino').includes(s)), []); assert.ok([...IDS, ...QUEST].every(s => scene('?prova').includes(s))); assert.ok(prova('?prova=becchino').progressi().stampede.vinte > 0);
  assert.deepEqual([...IDS, ...QUEST].filter(s => scene('?prova=becchino&ombra').includes(s)), [...IDS, 'pista'], 'con &ombra manca solo di scavare');
  assert.ok(prova('?prova=becchino&ombra').ombra && !prova('?prova=becchino').ombra);
});
