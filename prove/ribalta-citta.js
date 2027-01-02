// Ribalta, la seconda città: le mappe, le parole, il viaggio, la scelta delle aree, le scene e le quest. node --test prove/ribalta-citta.js
// Le ultime vogliono Playwright con Chromium: dove non c'è si saltano
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), http = require('http');
const radice = path.join(__dirname, '..'), { ASPETTO, DATI, TESTI, R, Partita, Quest, schermata } = require('./schermata');
const { MAPPE, mappaDi, caselleChiuse, disegnoDi } = require('../grafica/mappe.js'), leggi = f => fs.readFileSync(path.join(radice, 'grafica', f), 'utf8');
const AREE = Object.keys(R.dati.regioni).filter(R.rovescia), CITTA = Object.keys(MAPPE).filter(n => MAPPE[n].citta), { borgo: B } = ASPETTO;
let playwright = null;
try { playwright = require('playwright'); } catch { /* si saltano */ }

// Una partita arrivata a Ribalta con quante aree finite
function partita(aree = 0, { scene = ['lettera', 'ribalta', 'registroGiu'], qui = true } = {}) {
  const S = schermata('it', 640, 360, () => {}), p = S.partita, q = p.progressi;
  for (const id of Object.keys(R.dati.regioni).slice(0, Object.keys(R.dati.regioni).indexOf(DATI.gilda.arrivo) + 1)) q.completate[id] = 1;
  // Dove i disegni di un'area non ci sono ancora la zona è chiusa: qui conta l'ordine, non i disegni
  AREE.forEach((id, i) => { R.dati.regioni[id].dopo = i ? AREE[i - 1] : DATI.gilda.arrivo; });
  p.scene = [...scene];
  if (scene.includes('ribalta')) R.arrivaARibalta(q);
  for (const id of AREE.slice(0, aree)) { q.completate[id] = 1; R.raggiungono(q); }
  p.villaggio = qui ? 'ribalta' : 'borgo';
  return { S, p, q };
}

test('ogni porta porta da qualche parte, e dove si arriva c\'è posto', () => {
  assert.ok(CITTA.length >= 6);
  for (const nome of CITTA) for (let livello = 1; livello <= 4; livello++) {
    const m = mappaDi(nome, livello), chiuse = caselleChiuse(m);
    for (const { x, y, verso, arrivo } of [...m.porte, ...m.azioni].filter(p => p.verso)) assert.ok(MAPPE[verso]?.arrivi[arrivo], `${nome} ${x},${y}: ${verso} ${arrivo}`);
    for (const [id, [x, y]] of Object.entries(m.arrivi)) { assert.ok(!chiuse.has(x + ',' + y), `${nome}: ${id}`); assert.ok(!m.gente.some(g => g.x === x && g.y === y), `${nome}: qualcuno sta in ${id}`); }
    assert.ok(B.mappe[disegnoDi(nome, m.livello)], disegnoDi(nome, m.livello));
  }
});

test('le scale si chiudono solo dopo le Fondamenta, e allora c\'è il montacarichi', () => {
  const porte = n => mappaDi('ribalta', n).porte.filter(p => p.buco).length, lift = n => mappaDi('ribalta', n).azioni.filter(a => a.buco).length;
  for (const n of [1, 2, 3]) { assert.ok(porte(n)); assert.equal(lift(n), 0); }
  assert.equal(porte(4), 0);
  assert.ok(lift(4));
});

test('ogni disegno ha ribalta nel nome, così si scarica dopo il titolo', () => {
  const fuori = ['segnaposto/passo-capogilda.png'], suoi = [...Object.entries(B.mappe).filter(([n]) => n.startsWith('mappa-ribalta')).flatMap(([, f]) => f), ...B.cose.buco, ...B.cose.montacarichi,
    ...CITTA.flatMap(n => MAPPE[n].gente.map(g => B.passi[g.id])), ...Object.entries(ASPETTO.titolo.fogli).filter(([n]) => n.startsWith('ribalta')).map(([, f]) => f)];
  for (const f of new Set(suoi)) { assert.ok(f.includes('ribalta') || fuori.includes(f), f); assert.ok(fs.existsSync(path.join(radice, 'grafica', f)), f); }
});

test('tutti hanno qualcosa da dire, in due lingue, e cambia con le aree', () => {
  for (const lingua of ['en', 'it']) {
    const g = TESTI[lingua].grafica;
    for (const nome of CITTA) for (const { id } of MAPPE[nome].gente) { assert.equal(g.gente[id].frasi.length, AREE.length + 1, `${lingua} ${id}`); assert.ok(g.gente[id].frasi.every(f => f.length && f.every(Boolean))); }
    // La balaustra alla fine è sotto le macerie, che hanno il loro testo
    for (const nome of CITTA) for (const { dico } of MAPPE[nome].azioni.filter(a => a.dico)) { assert.ok(g.cartelli[dico], `${lingua} ${dico}`); assert.ok(g.cose[dico], `${lingua} ${dico}`); assert.ok(!Array.isArray(g.cartelli[dico]) || g.cartelli[dico].length === AREE.length + (dico === 'balaustra' ? 0 : 1), dico); }
    for (const id of DATI.gilda.arrivi.flatMap(a => a.chi)) assert.ok(g.compagniRibalta[id], id);
    for (const nome of ['lettera', 'ribalta', 'registroGiu', 'arrivaTullio', 'arrivaNerina', 'crollo', 'proposta', 'cantiere', 'permesso', 'sede']) assert.equal(g.scene[nome].length, B.scene[nome].length, `${lingua} ${nome}`);
  }
});

test('il capitano non lo nomina nessuno, e nessuno spiega il registro', () => {
  for (const lingua of ['en', 'it']) {
    const { scene, cartelli, gente, compagniRibalta } = TESTI[lingua].grafica, prima = [scene.ribalta, scene.registroGiu, scene.proposta, scene.crollo, cartelli.gancio, gente.capoRibalta, compagniRibalta.vera];
    assert.ok(!JSON.stringify(prima).includes('Juan'));
  }
});

test('le tre aree si aprono solo da Ribalta, e lì ci sono solo quelle', () => {
  const { S, p } = partita(1);
  assert.deepEqual(p.zoneQui(), AREE.slice(0, 2));
  assert.deepEqual(S.zoneTorre().map(z => z.id), AREE.slice(0, 2).reverse(), 'dal basso: la più profonda per prima');
  p.villaggio = 'borgo';
  assert.ok(p.zoneQui().length && !p.zoneQui().some(R.rovescia));
  assert.ok(!S.zoneTorre().some(z => R.rovescia(z.id)));
});

test('si scende: la prima area è in alto, e quella scelta si vede sempre', () => {
  const QuadroBuco = new Function('ASPETTO', 'Mattoni', leggi('torre.js') + '; return QuadroBuco;')(ASPETTO, class {}), { piano } = ASPETTO.torre.buco;
  for (const alto of [200, 323, 700]) for (let quante = 1; quante <= 3; quante++) for (let scelta = 0; scelta < quante; scelta++) {
    const { da, su } = QuadroBuco.misura(alto, AREE.slice(0, quante).map((id, i) => ({ id, scelto: i === scelta })));
    assert.ok(su >= 0 && (!scelta || da(scelta) > da(scelta - 1)));
    assert.ok(da(scelta) - su >= 0 && da(scelta) + piano - su <= alto, `${alto}, ${scelta + 1} di ${quante}`);
  }
});

test('giù va la gilda, anche ripartendo dal guardiano', () => {
  const { S, p, q } = partita(), entrate = [];
  p.entra = (...dati) => entrate.push(dati);
  S.vai = luogo => entrate.push(luogo);
  Object.assign(S, { regioneScelta: AREE[0], dalGuardiano: true });
  assert.ok(S.seconda(AREE[0]));
  S.entraNellaTorre();
  q.ripartenza = { regione: AREE[0], piano: 6, buff: [], chiGilda: [...q.gilda] };
  S.entraNellaTorre();
  S.dalGuardiano = false;
  S.entraNellaTorre();
  assert.deepEqual(entrate, [[false, AREE[0], true], [true], 'daUno'], 'da capo la run salvata si perde: prima si chiede');
});

test('una run sotto Ribalta si riconosce, le altre no', () => {
  const { p } = partita(), s = { regione: AREE[0] };
  assert.ok(p.giu(s));
  for (const k of ['saggio', 'tomba', 'ondata', 'vena']) assert.ok(!p.giu({ ...s, [k]: 1 }), k);
  assert.ok(!p.giu({ regione: 'cripta' }));
  assert.ok(!p.giu(null));
});

const trova = (p, id) => Quest.tutte(p).find(q => q.id === id);
test('le quest seguono la storia: lettera, viaggio, registro, tre aree, proposta, cantiere', () => {
  const passi = [], segna = (p, id) => { const q = trova(p, id); passi.push(q && `${q.stato} ${q.punto}`); return q; };
  const { p } = partita(0, { scene: [], qui: false });
  assert.deepEqual(segna(p, 'corriera').meta, { verso: ['ribalta'], luogo: 'corriera' });
  assert.equal(trova(p, 'zona.' + AREE[0]), undefined, 'delle aree non si parla prima di esserci stati');
  p.scene.push('lettera'); segna(p, 'corriera');
  p.scene.push('ribalta'); R.arrivaARibalta(p.progressi);
  assert.ok(segna(p, 'corriera').meta.buco);
  p.scene.push('registroGiu'); segna(p, 'corriera');
  assert.deepEqual(passi, ['attiva 0', 'attiva 1', 'attiva 2', 'finita 3']);
  assert.ok(trova(p, 'zona.' + AREE[0]).meta.buco);
  assert.equal(trova(p, 'nuovaSede'), undefined);
  const fine = partita(3), nuova = trova(fine.p, 'nuovaSede');
  assert.ok(nuova.meta.buco);
  fine.p.scene.push('proposta');
  assert.equal(trova(fine.p, 'nuovaSede').meta.apri, 'gilda');
  fine.q.oro = DATI.gilda.costo;
  assert.ok(R.costruisciGilda(fine.q));
  assert.equal(trova(fine.p, 'nuovaSede').stato, 'finita');
});
test('nell\'elenco Ribalta sta tra il Tribunale e il Giardino, che intanto manda lì', () => {
  const { p, q } = partita(1), ids = Quest.tutte(p).map(x => x.id), dove = id => ids.indexOf(id);
  assert.ok(dove('zona.tribunale') < dove('corriera') && dove('corriera') < dove('zona.' + AREE[0]) && dove('zona.' + AREE[1]) < dove('zona.giardino'));
  assert.ok(trova(p, 'zona.giardino').meta.buco);
  q.gilda = null; p.scene = [];
  assert.deepEqual(trova(p, 'zona.giardino').meta.verso, ['ribalta']);
});
test('l\'avviso a chi è tornato indietro si legge tutto, e non copre i pulsanti del titolo', t => {
  globalThis.Suono = { zitto: true };
  t.after(() => { delete globalThis.Suono; });
  for (const [l, a] of [[640, 360], [844, 390], [740, 360], [667, 375], [390, 844]]) for (const lingua of ['en', 'it']) {
    const S = schermata(lingua, l, a, () => {}), { cornice: c } = S, schede = [], { scheda } = c;
    Object.defineProperty(S.partita, 'cominciata', { value: true, configurable: true });
    Object.assign(S, { nota: { chiave: 'grafica.tornato' }, avviso: null, voce: 0, tastoInstalla: () => null, taglia() {} });
    c.scheda = function (...q) { schede.push(q); return scheda.apply(this, q); };
    for (const q of [c, S.corpo]) q.ripulisci();
    S.titolo(S.corpo, S.partita);
    const [x, y, largo, alto] = schede.find(q => q[5] === ASPETTO.colori.bene), sopra = schede.filter(q => q[5] !== ASPETTO.colori.bene && q[1] > 40);
    assert.ok(x >= 0 && x + largo <= l && y + alto <= a, `${lingua} ${l}x${a}: ${[x, y, largo, alto]}`);
    assert.ok(sopra.length && sopra.every(q => q[1] + q[3] <= y || y + alto <= q[1]), `${lingua} ${l}x${a}: copre un pulsante`);
  }
});

test('le scene di Ribalta arrivano una dopo l\'altra, secondo le aree finite', () => {
  const Borgo = new Function('ASPETTO', 'DATI', 'D', 'R', 'TESTI', 'MAPPE', 'Phaser', leggi('borgo.js') + '; return Borgo;')(ASPETTO, DATI, R.dati, R, TESTI, MAPPE, { Scene: class {} });
  const borgo = (aree, scene) => Object.assign(Object.create(Borgo.prototype), { partita: partita(aree, { scene }).p });
  assert.deepEqual(borgo(0, []).daDireRibalta(), ['ribalta']);
  assert.deepEqual(borgo(1, ['ribalta']).daDireRibalta(), ['arrivaTullio']);
  assert.deepEqual(borgo(3, ['ribalta']).daDireRibalta(), ['arrivaTullio', 'arrivaNerina', 'crollo', 'proposta']);
});

test('chi scende dalla corriera si vede: dietro non ci si sta', () => {
  const m = mappaDi('ribalta', 1), chiuse = caselleChiuse(m), { x, y, l } = m.oggetti.find(o => o.tipo === 'corriera'), [ax, ay] = m.arrivi.corriera;
  for (let i = x; i < x + l; i++) {
    assert.ok(chiuse.has(i + ',' + (y - 1)), `${i}: nascosto dalla corriera`);
    assert.ok(!chiuse.has(i + ',' + (y - 2)) && m.azioni.some(a => a.corriera && a.x === i && a.y === y - 1), `${i}: da qui si sale`);
  }
  assert.ok(ax >= x && ax < x + l && ay < y - 2, 'si arriva davanti, tutti interi');
});

test('nei dialoghi di Ribalta nessuna parola comune spiega una regola del gioco', () => {
  const Glossario = new Function('TESTI', 'ASPETTO', 'DATI', 'R', 'D', 'Mattoni', leggi('glossario.js') + '; return Glossario;')(TESTI, ASPETTO, DATI, R, R.dati, class {});
  const fuori = ['coincidenza', 'leggi', 'favore', 'vetro', 'agganciato', 'marchio', 'carica', 'run', 'fuoco'];
  for (const lingua of ['en', 'it']) {
    const g = TESTI[lingua].grafica, scene = ['lettera', 'ribalta', 'registroGiu', 'arrivaTullio', 'arrivaNerina', 'crollo', 'proposta', 'cantiere', 'permesso'].flatMap(n => g.scene[n]);
    const gente = CITTA.flatMap(n => MAPPE[n].gente).flatMap(({ id }) => g.gente[id].frasi.flat(2)), cartelli = CITTA.flatMap(n => MAPPE[n].azioni).filter(a => a.dico).flatMap(a => [g.cartelli[a.dico]].flat(2));
    for (const frase of [...scene, ...gente, ...cartelli].filter(f => typeof f === 'string')) assert.deepEqual(Glossario.segna(frase, lingua, { dialogo: true }).ids.filter(id => fuori.includes(id)), [], `${lingua}: ${frase}`);
  }
});

test('il crollo si è già visto sotto: in città se ne sente solo il colpo', () => {
  for (const [lingua, adesso] of [['en', /\b(shakes?|trembles?|is falling|collapses)\b/i], ['it', /\b(trema|tremano|crolla|crollano|si chiudono)\b/i]]) for (const riga of TESTI[lingua].grafica.scene.crollo) assert.doesNotMatch(riga, adesso);
});

test('il nome di guardiani e boss non finisce sotto ai comandi, a 640 per 360', () => {
  for (const id of ['bigliettaia', 'capostazione', 'trasformatore', 'dinamo', 'puntellatore', 'cariatide']) { const u = ASPETTO.unita[id]; assert.ok((u.alta ?? u.targa ?? u.piedi[1]) <= 128, id); }
});

test('ciò che sta per succedere a un personaggio non finisce sotto al nome del nemico', () => {
  const P = new Function('Pannello', 'ASPETTO', 'DATI', 'R', 'D', leggi('scontro/targhe.js') + '; return Pannello;')(class {}, ASPETTO, DATI, R, R.dati);
  const prova = (eroi, targhe) => {
    const p = new P(), posti = new Map();
    p.bordi = () => [0, 600];
    p.targaEroe = u => posti.set(u, p.scosta);
    p.scostaScritte(eroi.map(([x, l], i) => ({ u: i, t: { g: { clear() {} }, pezzi: { removeAll() {} } }, su() {}, alta: 40, attore: { casa: { x, y: 200 } }, scritta: [x - l / 2, -60, l, 15] })), targhe);
    assert.ok(!p.scosta);
    return [...posti];
  };
  assert.deepEqual(prova([[300, 60]], [[400, 130, 80, 30]]), [], 'se c\'è posto resta dov\'è');
  const [[, via]] = prova([[300, 60]], [[320, 130, 80, 30]]);
  assert.ok(270 + via + 60 <= 320, 'si scosta');
  assert.equal(prova([[300, 60], [245, 40]], [[320, 130, 80, 30]]).length, 2, 'e chi ha accanto le fa posto');
  assert.deepEqual(prova([[300, 60]], [[240, 130, 80, 30]]), [], 'troppo lontano non si capirebbe di chi è');
});

// --- Nel browser ----------------------------------------------------------------
// Dove i disegni di un'area non ci sono ancora se ne prestano altri: qui si prova la strada, non gli scontri
const PRESTATI = `
for (const x of ASPETTO.sfondo) for (const id of ${JSON.stringify(AREE)}) x.fogli[id] ??= x.fogli.tribunale;
for (const x of Object.values(ASPETTO)) if (x && typeof x === 'object' && x.tribunale) for (const id of ${JSON.stringify(AREE)}) x[id] ??= x.tribunale;
if (typeof DATI !== 'undefined') for (const id of Object.keys(DATI.nemici)) ASPETTO.unita[id] ??= ASPETTO.unita.re;`;
const nelGioco = (nome, prova) => test(nome, { skip: !playwright && 'manca Playwright', timeout: 120000 }, async () => {
  const sito = { ferma: false, appese: [], libera() { this.ferma = false; for (const f of this.appese.splice(0)) f(); } };
  const server = http.createServer((domanda, risposta) => {
    const dove = path.join(radice, domanda.url.split('?')[0]);
    if (!fs.existsSync(dove)) { risposta.writeHead(404); return risposta.end(); }
    risposta.writeHead(200, { 'content-type': dove.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    const manda = () => risposta.end(dove.endsWith(path.sep + 'aspetto.js') ? fs.readFileSync(dove, 'utf8') + PRESTATI : fs.readFileSync(dove));
    if (dove.endsWith('immagini-torre.js') && sito.ferma) sito.appese.push(manda); else manda();
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await playwright.chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), guai = [];
    p.setDefaultTimeout(40000);
    p.on('pageerror', e => guai.push(e.message));
    const apri = async () => {
      await p.goto(`http://127.0.0.1:${server.address().port}/grafica/index.html`);
      await p.waitForFunction(() => window.gioco && !document.getElementById('carica'));
      await p.evaluate(() => { window.S = gioco.scene.getScene('schermate'); window.P = S.partita; window.B = P.borgo; window.V = gioco.scene.getScene('viaggio'); });
    };
    await apri();
    await p.waitForFunction(() => Disegni.pronti);
    // Appena finito il Tribunale, senza altre scene in attesa nel borgo
    const comincia = aree => p.evaluate(({ aree, AREE }) => {
      const q = P.progressi = Prova.progressi(), dopo = Object.keys(D.regioni).slice(Object.keys(D.regioni).indexOf(DATI.gilda.arrivo) + 1);
      for (const id of dopo) delete q.completate[id];
      Object.assign(q, { gilda: null, rapito: null, liberato: null, finale: null }); delete q.trasferta; q.stampede.vinte = 0; q.stampede.persa = false;
      P.scene = Prova.scene().filter(s => !['lettera', 'ribalta', 'registroGiu', 'arrivaTullio', 'arrivaNerina', 'crollo', 'proposta', 'quiete', 'pista', 'solo'].includes(s));
      P.squadra.scelta = true; B.salutato = true; P.stato = null;
      if (aree !== undefined) { P.scene.push('lettera', 'ribalta', 'registroGiu'); R.arrivaARibalta(q); AREE.slice(0, aree).forEach(id => { q.completate[id] = 1; R.raggiungono(q); }); }
      B.arriva(aree === undefined ? 'borgo' : 'ribalta', aree === undefined ? 'strada' : 'buco');
      S.vai('villaggio');
    }, { aree, AREE });
    // Legge tutto, con la prima risposta a ogni domanda. Restituisce chi ha parlato
    const ascolta = async () => {
      const voci = [];
      for (let fermi = 0; fermi < 8;) {
        const chi = await p.evaluate(() => { const d = B.dialogo; if (!d) return B.bloccato || V.fase ? 'aspetta' : null; B.dialogo = null; B.disegnaDialogo(); d.fine(0); return d.chi.nome(); });
        if (chi && chi !== 'aspetta') { voci.push(chi); fermi = 0; } else { if (!chi) fermi++; await p.waitForTimeout(60); }
      }
      return voci;
    };
    const arrivati = () => p.waitForFunction(() => V.fase === null);
    await prova({ p, sito, apri, comincia, ascolta, arrivati });
    assert.deepEqual(guai, []);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
});
const qui = p => p.evaluate(() => [B.nome, P.villaggio, S.luogo]);

nelGioco('dalla lettera al registro: la corriera, la gilda che si unisce, e il ritorno', async ({ p, comincia, ascolta, arrivati }) => {
  await comincia();
  assert.ok((await ascolta()).length, 'la lettera si legge');
  assert.ok(await p.evaluate(() => P.scene.includes('lettera')));
  const chi = await p.evaluate(() => { B.scena(() => B.prendeCorriera()); return R.squadra(P.progressi); });
  await p.waitForFunction(() => B.dialogo);
  const voci = await ascolta();
  assert.ok(voci.includes('Guild master'), voci.join());
  assert.deepEqual(await qui(p), ['ribalta', 'ribalta', 'villaggio']);
  assert.deepEqual(await p.evaluate(() => P.progressi.gilda), DATI.gilda.arrivi[0].chi);
  assert.ok(await p.evaluate(() => JSON.parse(P.testoSalvataggio()).altro?.villaggio === 'ribalta' || P.testoSalvataggio().includes('"villaggio":"ribalta"')), 'si salva');
  await p.evaluate(() => { B.scena(() => B.alBuco()); });
  assert.ok((await ascolta()).includes('Registrar'));
  assert.deepEqual(await p.evaluate(() => [S.luogo, S.regioneScelta]), ['torre', AREE[0]], 'poi si sceglie fin dove');
  await p.evaluate(() => { S.vai('villaggio'); B.scena(() => B.prendeCorriera()); });
  await p.waitForFunction(() => B.dialogo);
  await ascolta(); await arrivati();
  assert.equal((await qui(p))[1], 'borgo');
  assert.ok(chi.length);
});

nelGioco('si scende con la gilda e si torna a Ribalta, vinti o caduti', async ({ p, comincia, ascolta, arrivati }) => {
  await comincia(0);
  await ascolta();
  const scesi = await p.evaluate(area => { S.regioneScelta = null; S.vai('torre'); S.scegliZona(area); S.entraNellaTorre(); return { dove: V.meta.dove, fila: V.squadre.flat() }; }, AREE[0]);
  assert.equal(scesi.dove, 'buco');
  assert.ok(scesi.fila.length && !scesi.fila.some(id => ['lui', 'lei'].includes(id)), 'John e Jane restano sopra');
  await arrivati();
  assert.ok(await p.evaluate(() => P.giu() && P.stato.gilda));
  await p.evaluate(() => { P.ferma(); P.stato.fase = 'sconfitta'; S.vai('riepilogo'); });
  assert.equal(await p.evaluate(() => !!S.ripeti()), true);
  await p.evaluate(() => P.esci());
  assert.deepEqual(await qui(p), ['ribaltaSede', 'ribalta', 'villaggio']);
  await p.evaluate(area => { P.stato = R.iniziaSeconda(P.progressi, 1, area, P.squadraGilda); P.stato.fase = 'vittoria'; P.esci(); }, AREE[0]);
  assert.equal(await p.evaluate(() => V.meta.dove), 'citta');
  await arrivati();
  assert.deepEqual(await qui(p), ['ribalta', 'ribalta', 'villaggio']);
  await ascolta();
  await p.evaluate(() => { S.vai('palestra'); P.saggia('vera'); });
  await arrivati();
  await p.evaluate(() => P.esci());
  await arrivati();
  assert.deepEqual(await qui(p), ['ribaltaPalestra', 'ribalta', 'palestra']);
});

nelGioco('finite le tre aree: il crollo, la proposta, e il cantiere nel borgo', async ({ p, comincia, ascolta }) => {
  await comincia(3);
  const voci = await ascolta();
  for (const chi of ['Tullio', 'Nerina', 'Vera', 'Guild master']) assert.ok(voci.includes(chi), chi);
  assert.ok(await p.evaluate(() => ['arrivaTullio', 'arrivaNerina', 'crollo', 'proposta'].every(s => P.scene.includes(s)) && !B.novita));
  assert.equal(await p.evaluate(() => { B.scena(() => B.alBuco()); return new Promise(ok => setTimeout(() => ok(S.zoneTorre().length), 400)); }), 3, 'con il montacarichi si torna in tutte');
  await p.evaluate(() => { P.scene = P.scene.filter(s => s !== 'cantiere'); B.arriva('borgo', 'strada'); S.vai('villaggio'); });
  assert.ok((await ascolta()).length);
  assert.ok(await p.evaluate(() => P.scene.includes('cantiere') && B.sede === 1));
});

nelGioco('chi riapre il gioco a Ribalta aspetta i disegni in viaggio', async ({ p, sito, apri, comincia, ascolta, arrivati }) => {
  await comincia(0);
  await ascolta();
  await p.evaluate(() => P.salva());
  sito.ferma = true;
  await apri();
  assert.deepEqual(await p.evaluate(() => { S.vai('villaggio'); return [P.villaggio, V.attivo, B.attivo]; }), ['ribalta', true, false]);
  sito.libera();
  await arrivati();
  assert.deepEqual(await qui(p), ['ribalta', 'ribalta', 'villaggio']);
});

nelGioco('chi continua una run sotto Ribalta prima dei disegni li aspetta in viaggio, e poi ritrova la run', async ({ p, sito, apri, arrivati }) => {
  const { p: P, q } = partita(0), { gilda } = q;
  P.stato = R.iniziaSeconda(q, 1, AREE[0], gilda);
  const testo = P.testoSalvataggio();
  assert.equal(R.leggiSalvataggio(testo).run?.regione, AREE[0]);
  await p.evaluate(testo => { window.P.salva = () => {}; localStorage.clear(); Salvataggio.salva(testo); }, testo);
  sito.ferma = true;
  await apri();
  assert.deepEqual(await p.evaluate(() => { window.P.continua(); return [V.attivo, V.meta.dove]; }), [true, 'buco']);
  await p.waitForTimeout(300);
  sito.libera();
  await arrivati();
  assert.ok(await p.evaluate(area => window.P.giu() && window.P.stato.regione === area && window.P.stato.piano === 1, AREE[0]));
});

nelGioco('chi aveva già la gilda torna a prima: glielo si dice una volta, riceve la lettera e parte', async ({ p, apri, ascolta, arrivati }) => {
  const { salvataggi: [{ salvataggio }] } = JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname, 'salvataggi-vecchi.json.gz')))), vecchio = JSON.stringify(salvataggio);
  assert.ok(salvataggio.progressi.gilda.length);
  await p.evaluate(testo => { P.salva = () => {}; localStorage.clear(); localStorage.setItem('wtvr-next-floor-grafica', testo); }, vecchio);
  await apri();
  assert.deepEqual(await p.evaluate(() => [S.luogo, S.nota?.chiave, P.progressi.gilda, B.sede, localStorage.getItem('wtvr-next-floor-grafica-prima-di-ribalta')]), ['titolo', 'grafica.tornato', null, 0, vecchio]);
  await apri();
  assert.deepEqual(await p.evaluate(() => [S.nota ?? null, P.progressi.gilda, localStorage.getItem('wtvr-next-floor-grafica-prima-di-ribalta').length]), [null, null, vecchio.length], 'una volta sola');
  await p.waitForFunction(() => Disegni.pronti);
  await p.evaluate(() => P.continua());
  await ascolta();
  assert.ok(await p.evaluate(() => P.scene.includes('lettera') && !P.scene.includes('ribalta')));
  await p.evaluate(() => { B.scena(() => B.prendeCorriera()); });
  await p.waitForFunction(() => B.dialogo);
  await ascolta(); await arrivati();
  assert.deepEqual(await qui(p), ['ribalta', 'ribalta', 'villaggio']);
  assert.deepEqual(await p.evaluate(() => P.progressi.gilda), DATI.gilda.arrivi[0].chi);
});

nelGioco('un salvataggio di prima, che di Ribalta non sa niente, riparte dal borgo', async ({ p, apri, comincia, ascolta }) => {
  await comincia();
  await ascolta();
  await p.evaluate(() => { const k = Object.keys(localStorage).find(k => localStorage[k].includes('"villaggio"')), s = localStorage[k].replace(/,?"villaggio":"\w+"/, ''); P.salva = () => {}; localStorage[k] = s; });
  await apri();
  assert.deepEqual(await p.evaluate(() => { S.vai('villaggio'); return [P.villaggio, B.nome]; }), ['borgo', 'borgo']);
});
