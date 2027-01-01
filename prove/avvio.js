// L'avvio: la barra di caricamento, il peso di ciò che si scarica e i disegni riscritti in grafica/generati. node --test prove/avvio.js
// Le prove nella pagina vogliono Playwright con Chromium: dove non c'è si saltano
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process'), { pathToFileURL } = require('url'), { crc } = require('../grafica/strumenti/tela.js');
const leggiWebp = require('./leggi-webp.js');
const radice = path.join(__dirname, '..'), grafica = path.join(radice, 'grafica'), genera = path.join(grafica, 'strumenti/genera.js');
const pagina = fs.readFileSync(path.join(grafica, 'index.html'), 'utf8'), script = [...pagina.matchAll(/<script(?: src="|>Caricamento\.(?:disegni|dopo)\(')([^"'$]+)["']/g)].map(m => m[1]);
const TORRE = 'generati/immagini-torre.js', alTitolo = script.filter(f => f !== TORRE);        // TORRE: ciò che si scarica quando il titolo c'è già
const compresso = f => zlib.gzipSync(fs.readFileSync(path.join(grafica, f))).length / 1024;

test('il peso da scaricare, compresso: prima del titolo sotto i 2200 KB, in tutto sotto i 3300', () => {
  assert.ok(script.includes(TORRE));
  for (const [quali, massimo] of [[alTitolo, 2200], [script, 3300]]) {
    const pesi = quali.map(f => [f, compresso(f)]), tutto = pesi.reduce((n, [, p]) => n + p, compresso('index.html'));
    assert.ok(tutto < massimo, `${Math.round(tutto)} KB: ${pesi.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, p]) => `${f} ${Math.round(p)}`).join(', ')}`);
  }
});

test('i pesi con cui avanza la barra somigliano a quelli veri', () => {
  const PESI = new Function(`const DOPO = '${TORRE}'; return ${pagina.match(/ PESI = (\{.*?\})/)[1]}`)(), numero = (nome, dove = pagina) => +dove.match(new RegExp(`\\b${nome} = (\\d+)`))[1], lungo = f => fs.statSync(path.join(grafica, f)).size / 1024;
  assert.ok(pagina.includes(`DOPO = '${TORRE}'`));
  const vicini = (scritto, vero, nome) => assert.ok(Math.abs(scritto - vero) < vero * 0.25, `${nome}: scritto ${scritto}, vero ${vero.toFixed(1)}`);
  for (const [f, peso] of Object.entries(PESI)) vicini(peso, compresso(f), f);
  const altri = script.filter(f => !(f in PESI)), tutto = alTitolo.reduce((n, f) => n + compresso(f), 0);
  vicini(numero('ALTRO'), altri.reduce((n, f) => n + compresso(f), 0) / altri.length, 'ALTRO');
  vicini(numero('lungo'), lungo('generati/immagini.js'), 'lungo');
  vicini(numero('LUNGO', fs.readFileSync(path.join(grafica, 'disegni.js'), 'utf8')), lungo(TORRE), 'LUNGO');
  assert.ok(Math.abs(numero('SCRIPT') - tutto) < tutto * 0.1, `SCRIPT: scritto ${numero('SCRIPT')}, vero ${Math.round(tutto)}`);
});

test('la barra è a tinte piatte, e con i colori del gioco', () => {
  const stile = pagina.match(/<style>([\s\S]*?)<\/style>/)[1], colori = Object.values(require('../grafica/aspetto.js').colori).map(c => '#' + c.toString(16).padStart(6, '0'));
  assert.doesNotMatch(stile, /gradient|shadow|filter|transition|animation|opacity|radius:\s*[1-9]/);
  for (const [riga] of stile.matchAll(/#carica[ .{].*/g)) for (const [c] of riga.matchAll(/#[0-9a-f]{6}\b/g)) assert.ok(c === '#0d0e16' || colori.includes(c), c);   // il primo è lo sfondo della pagina
});

/* I disegni: quelli in generati/, rimessi insieme come fa disegni.js, sono uguali ai file di partenza pixel per pixel, trasparenti compresi */
const [PRIMI, DOPO] = [['generati/immagini.js', 'IMMAGINI'], [TORRE, 'IMMAGINI_TORRE']].map(([f, nome]) => new Function(fs.readFileSync(path.join(grafica, f), 'utf8') + `; return ${nome};`)()), IMMAGINI = { ...PRIMI, ...DOPO };
function apri(b) {                            // un PNG qualsiasi tra i nostri: RGBA o a tavolozza, con tutti i filtri. Scritto a parte da strumenti/png.js, che è ciò che si controlla. I WebP in leggi-webp.js
  if (b.toString('latin1', 8, 12) === 'WEBP') return leggiWebp(b);
  const l = b.readUInt32BE(16), a = b.readUInt32BE(20), bit = b[24], tipo = b[25], pezzi = {};
  assert.ok((tipo === 6 && bit === 8) || tipo === 3, `tipo ${tipo}, ${bit} bit`);
  for (let o = 8; o < b.length; o += 12 + b.readUInt32BE(o)) {
    const nome = b.toString('latin1', o + 4, o + 8), dati = b.subarray(o + 8, o + 8 + b.readUInt32BE(o));
    assert.equal(b.readUInt32BE(o + 8 + dati.length), crc(b.subarray(o + 4, o + 8 + dati.length)), `${nome}: somma di controllo`);
    pezzi[nome] = pezzi[nome] ? Buffer.concat([pezzi[nome], dati]) : dati;
  }
  const passo = Math.ceil(l * (tipo === 6 ? 32 : bit) / 8), indietro = tipo === 6 ? 4 : 1, righe = zlib.inflateSync(pezzi.IDAT), px = new Uint32Array(l * a);
  assert.equal(righe.length, (passo + 1) * a);
  const colori = tipo === 3 && Array.from({ length: pezzi.PLTE.length / 3 }, (_, i) => (pezzi.PLTE.readUIntBE(i * 3, 3) * 256 + (pezzi.tRNS?.[i] ?? 255)));
  let sopra = new Uint8Array(passo);
  for (let y = 0; y < a; y++) {
    const filtro = righe[y * (passo + 1)], r = righe.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1));
    if (filtro) for (let i = 0; i < passo; i++) {
      const s = r[i - indietro] ?? 0, u = sopra[i], d = sopra[i - indietro] ?? 0, p = s + u - d, vicino = [s, u, d].reduce((m, v) => (Math.abs(p - v) < Math.abs(p - m) ? v : m));
      r[i] += [0, s, u, (s + u) >> 1, vicino][filtro];
    }
    for (let x = 0; x < l; x++) px[y * l + x] = tipo === 6 ? r.readUInt32BE(x * 4) : colori[r[x * bit >> 3] >> (8 - bit - (x * bit & 7)) & (2 ** bit - 1)];
    sopra = r;
  }
  return { l, a, px };
}
test('i disegni riscritti sono identici a quelli di partenza, pixel per pixel', () => {
  const nomi = new Set(), pronti = new Map(), foto = dati => apri(Buffer.from(dati.replace(/^data:image\/(png|webp);base64,/, ''), 'base64'));
  JSON.stringify(require('../grafica/aspetto.js'), (k, v) => { if (typeof v === 'string' && v.endsWith('.png')) nomi.add(v); return v; });
  assert.deepEqual(Object.keys(IMMAGINI).sort(), [...nomi].sort());
  const rifatto = nome => {
    if (pronti.has(nome)) return pronti.get(nome);
    let fatto;
    if (Array.isArray(IMMAGINI[nome])) {
      const [base, dati] = IMMAGINI[nome], sotto = rifatto(base), sopra = dati && foto(dati);
      if (sopra) assert.deepEqual([sopra.l, sopra.a], [sotto.l, sotto.a], nome);
      fatto = { ...sotto, px: sopra ? sotto.px.map((c, i) => { const s = sopra.px[i]; assert.ok(s === 0 || (s & 255) === 255, `${nome}: un ritocco velato si mescolerebbe`); return s || c; }) : sotto.px };
    } else fatto = foto(IMMAGINI[nome]);
    pronti.set(nome, fatto);
    return fatto;
  };
  for (const nome of nomi) {
    const vero = apri(fs.readFileSync(path.join(grafica, nome))), fatto = rifatto(nome);
    assert.deepEqual([fatto.l, fatto.a], [vero.l, vero.a], nome);
    assert.ok(Buffer.from(fatto.px.buffer).equals(Buffer.from(vero.px.buffer)), nome);
  }
});
test('dopo il titolo arriva solo ciò che si vede negli scontri, e i primi non hanno bisogno di niente che arrivi dopo', () => {
  const ASPETTO = require('../grafica/aspetto.js'), { DATI, creaRegole } = require('./carica')(), { personaggi } = creaRegole(DATI).dati, nomi = v => { const n = new Set(); JSON.stringify(v, (k, x) => { if (typeof x === 'string' && x.endsWith('.png')) n.add(x); return x; }); return n; };
  const { sfondo, finali, unita, ...altro } = ASPETTO, diScontro = id => !(id in personaggi), parte = quali => Object.fromEntries(Object.entries(unita).filter(([id]) => quali(id)));
  // Ribalta si vede solo dopo un viaggio, che aspetta tutti i disegni: i suoi file hanno il suo nome
  const diRibalta = n => n.includes('ribalta'), tutti = nomi([altro, parte(id => !diScontro(id))]), prima = new Set([...tutti].filter(n => !diRibalta(n))), dopo = new Set([...nomi([sfondo, finali, parte(diScontro)]), ...[...tutti].filter(diRibalta)]);
  assert.ok(dopo.size > 150);
  for (const n of Object.keys(PRIMI)) { assert.ok(prima.has(n), `${n} può arrivare dopo`); assert.ok(!(n in DOPO), n); }
  for (const n of Object.keys(DOPO)) assert.ok(dopo.has(n) && !prima.has(n), `${n} serve prima`);
  for (const [n, v] of Object.entries(PRIMI)) if (Array.isArray(v)) assert.ok(v[0] in PRIMI, `${n} sta sopra a ${v[0]}`);
});
test('genera.js: niente è rimasto indietro', () => assert.match(execFileSync('node', [genera, '--controlla']).toString(), /Tutto aggiornato/));
test('webp.js: qualunque disegno torna com\'era, e con troppi colori non si scrive', () => {
  const { scrivi } = require('../grafica/strumenti/webp.js');
  assert.equal(scrivi({ l: 257, a: 1, px: Uint32Array.from({ length: 257 }, (_, i) => 0xff000000 + i) }), null);
  assert.deepEqual([...leggiWebp(scrivi({ l: 3, a: 1, px: Uint32Array.of(0xff0000ff, 0x80102030, 0) })).px], [0xff0000ff, 0x30201080, 0], 'i velati restano velati');
  let seme = 7;
  const caso = n => (seme = seme * 48271 % 2147483647) % n;
  for (const colori of [1, 2, 3, 4, 5, 16, 17, 100, 256]) for (const [l, a] of [[1, 1], [1, 9], [7, 1], [33, 20], [130, 70]]) for (const ripete of [1, 12]) {
    const tinte = Uint32Array.from({ length: colori }, (_, i) => (caso(3) ? 0xff000000 : caso(256) * 2 ** 24) + i * 65793 + caso(9)), px = new Uint32Array(l * a);
    for (let i = 0, c = 0; i < px.length; i++) px[i] = c = i && caso(ripete) ? c : tinte[caso(colori)];
    const letto = leggiWebp(scrivi({ l, a, px }));
    assert.deepEqual([letto.l, letto.a], [l, a]);
    assert.ok(letto.px.every((c, i) => c === Buffer.from(Uint32Array.of(px[i]).buffer).readUInt32BE(0)), `${colori} colori, ${l}x${a}`);
  }
});

/* Nella pagina vera */
let playwright = null;
try { playwright = require('playwright'); } catch { /* si saltano */ }
const nellaPagina = (nome, prova, come = {}) => test(nome, { skip: !playwright && 'manca Playwright', timeout: 90000 }, async () => {
  const chiesti = [], tipi = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  const sito = { chiesti, manca: () => false, aspetta: () => null, meta: () => null };          // che cosa succede a un file: manca, arriva tardi, si ferma a metà
  const server = http.createServer(async (domanda, risposta) => {
    const f = decodeURIComponent(domanda.url.split('?')[0]).replace('/grafica/', ''), dove = path.join(grafica, f);
    chiesti.push(f);
    await sito.aspetta(f);
    if (sito.manca(f) || !fs.existsSync(dove)) { risposta.writeHead(404); risposta.end(); return; }
    risposta.writeHead(200, { 'content-type': tipi[path.extname(f)] ?? 'application/octet-stream', 'content-encoding': 'gzip' });
    const dati = zlib.gzipSync(fs.readFileSync(dove), { level: 1 });
    risposta.write(dati.subarray(0, dati.length >> 1));
    await sito.meta(f);
    risposta.end(dati.subarray(dati.length >> 1));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await playwright.chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, ...come }), guai = [];
    p.on('pageerror', e => guai.push(e.message));
    await p.addInitScript(() => {             // segna ogni passo della barra, e se quando sparisce il titolo c'è già
      const io = window.segnato = { passi: [], larghe: [], conTitolo: null };
      const guarda = () => {
        const b = document.getElementById('carica');
        if (b) { const v = +b.getAttribute('aria-valuenow'); if (io.passi.at(-1) !== v) { io.passi.push(v); io.larghe.push(b.querySelector('i').getBoundingClientRect().width); } }
        else if (io.passi.length && io.conTitolo === null) { let c = false; try { c = window.gioco.scene.getScene('titolo').attivo && window.gioco.canvas.clientWidth > 0; } catch { /* no */ } io.conTitolo = c; }
      };
      new MutationObserver(guarda).observe(document, { childList: true, subtree: true, attributes: true });
    });
    await prova({ p, sito, guai, indirizzo: `http://127.0.0.1:${server.address().port}/grafica/index.html` });
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
});
const barra = p => p.evaluate(() => {
  const b = document.getElementById('carica');
  if (!b) return null;
  const q = b.querySelector('div').getBoundingClientRect(), segno = b.querySelector('svg'), s = segno.getBoundingClientRect();
  return { guasto: b.classList.contains('guasto') && getComputedStyle(segno).visibility === 'visible', valore: +b.getAttribute('aria-valuenow'), piena: b.querySelector('i').getBoundingClientRect().width, larga: q.width,
    dentro: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && s.bottom <= innerHeight, sopra: b.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) };
});
const titolo = p => p.waitForFunction(() => window.segnato.conTitolo !== null, null, { timeout: 60000 });
const intera = async (p, guai) => {
  await titolo(p);
  const { passi, larghe, conTitolo } = await p.evaluate(() => window.segnato);
  assert.ok(conTitolo, 'la barra se ne va prima del titolo');
  assert.ok(passi.length >= 10, `troppo pochi passi: ${passi}`);
  assert.equal(passi[0], 0);
  for (const elenco of [passi, larghe]) assert.ok(elenco.every((v, i) => !i || v >= elenco[i - 1]), `torna indietro: ${elenco}`);
  assert.ok(passi.at(-1) >= 95, `finisce a ${passi.at(-1)}`);
  assert.deepEqual(guai, []);
};

for (const [nome, width, height] of [['telefono', 360, 640], ['telefono di lato', 740, 360], ['PC', 1280, 720]]) nellaPagina(`${nome}: la barra c'è prima degli script pesanti, avanza e lascia il posto al titolo`, async ({ p, sito, guai, indirizzo }) => {
  let via, mezzo;
  const fermi = new Promise(ok => { via = ok; }), meta = new Promise(ok => { mezzo = ok; });
  sito.aspetta = f => (/phaser|generati/.test(f) ? fermi : null);
  sito.meta = f => (/immagini/.test(f) ? meta : null);
  await p.goto(indirizzo, { waitUntil: 'commit' });
  await p.waitForSelector('#carica', { timeout: 5000 });
  const prima = await barra(p);
  assert.ok(prima.dentro && prima.sopra && prima.larga > 200 && !prima.guasto, JSON.stringify(prima));
  assert.ok(prima.piena < prima.larga * 0.5, 'gli script pesanti non sono ancora arrivati');
  via();
  await p.waitForFunction(() => +document.getElementById('carica').getAttribute('aria-valuenow') > 30);
  const poi = await barra(p);
  assert.ok(poi.piena > prima.piena && poi.valore < 90 && !poi.guasto, JSON.stringify(poi));
  mezzo();
  await intera(p, guai);
  assert.equal(new Set(sito.chiesti).size, sito.chiesti.length, 'nessun file scaricato due volte');
}, { viewport: { width, height } });

for (const perso of ['lib/phaser.min.js', 'generati/immagini.js', 'avvio.js']) nellaPagina(`se ${perso} non arriva si vede, e un tocco riprova`, async ({ p, sito, indirizzo }) => {
  sito.manca = f => f === perso;
  await p.goto(indirizzo);
  await p.waitForFunction(() => document.getElementById('carica')?.classList.contains('guasto'), null, { timeout: 15000 });
  await p.waitForTimeout(700);
  const b = await barra(p);
  assert.ok(b?.guasto && b.dentro && b.sopra, 'il segno resta');
  sito.manca = () => false;
  await Promise.all([p.waitForEvent('framenavigated'), p.mouse.click(195, 422)]);
  await titolo(p);
  assert.ok(await p.evaluate(() => window.segnato.conTitolo));
});

nellaPagina('se la rete si ferma si può riprovare, e se riparte la barra continua', async ({ p, sito, indirizzo }) => {
  let via;
  const ferma = new Promise(ok => { via = ok; });
  sito.meta = f => (f === 'generati/immagini.js' ? ferma : null);
  await p.clock.install();
  await p.goto(indirizzo, { waitUntil: 'commit' });
  await p.waitForFunction(() => +document.getElementById('carica')?.getAttribute('aria-valuenow') > 50, null, { polling: 100 });
  await p.waitForTimeout(500);
  assert.ok(!(await barra(p)).guasto);
  await p.clock.fastForward(61000);
  assert.ok((await barra(p)).guasto);
  via();
  await p.waitForFunction(() => !document.getElementById('carica')?.classList.contains('guasto'), null, { polling: 100 });
});

/* Ciò che arriva dopo il titolo */
// Quanti disegni non ancora arrivati si stanno mostrando (vuoti), e se c'è il riquadro verde di Phaser
const nelleScene = p => p.evaluate(() => {
  const n = { vuoti: 0, verdi: 0 }, conta = o => { if (o.texture?.key === 'vuota') n.vuoti++; if (o.texture?.key === '__MISSING') n.verdi++; o.list?.forEach(conta); };
  gioco.scene.getScene('schermate').children.list.forEach(conta);
  return n;
});
const stato = p => p.evaluate(() => [Disegni.pronti, Disegni.guasto]), pronti = p => p.waitForFunction(() => Disegni.pronti, null, { timeout: 60000, polling: 50 });
const TUTTO_SUBITO = () => [Disegni.pronti, Disegni.quanto, Disegni.guasto, Object.values(ASPETTO.unita).filter(a => !gioco.textures.exists(a.foglio)).length];
// Tutto finito, tutti nel party: apre ogni pagina
const ALLA_FINE = () => {
  const { partita: p } = gioco.scene.getScene('schermate'), q = R.nuoviProgressi();
  for (const [id, r] of Object.entries(D.regioni)) q.completate[id] = q.vinti[r.capo] = 1;
  for (const id of Object.keys(D.nemici)) q.vinti[id] = 1;
  Object.assign(q, { reclute: Object.keys(D.personaggi).filter(id => D.personaggi[id].arrivo), gilda: Object.keys(D.personaggi).filter(R.dellaGilda) });
  q.stampede.vinte = 1;
  Object.assign(p, { progressi: q, scoperte: Object.keys(D.regioni), scene: [...ASPETTO.borgo.segnate, ...Object.keys(ASPETTO.borgo.scene)] });
  p.squadra.scelta = true;
  p.vesti();
};
const conLaTorreFerma = (nome, prova, come) => nellaPagina(nome, async io => {
  let via;
  const ferma = new Promise(ok => { via = ok; });
  io.sito.aspetta = f => (f === TORRE ? ferma : null);
  await io.p.goto(io.indirizzo);
  await titolo(io.p);
  await prova({ ...io, via });
}, come);

conLaTorreFerma('il titolo compare senza i disegni degli scontri, che arrivano dopo', async ({ p, sito, guai, via }) => {
  assert.ok(await p.evaluate(() => window.segnato.conTitolo));
  await p.waitForTimeout(300);
  assert.equal(sito.chiesti.at(-1), TORRE, 'è l\'ultimo a essere chiesto');
  assert.deepEqual(await stato(p), [false, false]);
  await p.evaluate(() => {
    const S = gioco.scene.getScene('schermate'), { rifai } = S;
    S.partita.scene.push(...Object.keys(ASPETTO.borgo.scene));
    S.vai('bestiario'); S.vai('villaggio');   // una pagina con dei vuoti, già chiusa
    window.rifatte = 0; S.rifai = function () { window.rifatte++; return rifai.call(this); };
    window.quanti = [Disegni.quanto]; window.attesi = false;
    Disegni.attesi().then(() => { window.attesi = Disegni.pronti && gioco.anims.exists('scheletro-morte') && gioco.textures.exists(ASPETTO.sfondo[0].fogli.cima); });
    gioco.events.on('poststep', () => window.quanti.push(Disegni.quanto));
  });
  via();
  await pronti(p);
  const { quanti, attesi } = await p.evaluate(async () => { await Disegni.attesi(); return { quanti, attesi }; });
  assert.ok(attesi, 'texture e animazioni ci sono già quando pronti diventa vero');
  assert.ok(quanti.every((v, i) => v >= 0 && v <= 1 && (!i || v >= quanti[i - 1])), 'torna indietro');
  assert.ok(new Set(quanti).size > 20, 'si aprono pochi per fotogramma');
  assert.deepEqual(await p.evaluate(TUTTO_SUBITO), [true, 1, false, 0]);
  assert.ok(await p.evaluate(() => ['stanza', 'borgo', 'titolo', 'schermate'].every(s => gioco.scene.getScene(s).children.list.every(o => o.texture?.key !== 'vuota'))), 'la stanza ha i suoi sfondi');
  assert.equal(sito.chiesti.filter(f => f === TORRE).length, 1);
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.rifatte), 0, 'nel borgo non c\'è niente da ridisegnare');
  assert.deepEqual(guai, []);
});

conLaTorreFerma('titolo e borgo non usano mai i disegni degli scontri, a qualunque punto si sia', async ({ p, guai }) => {
  const mancati = await p.evaluate(() => {
    const S = gioco.scene.getScene('schermate'), T = gioco.scene.getScene('titolo'), B = gioco.scene.getScene('borgo'), { partita: q } = S, ids = Object.keys(D.regioni), mancati = new Set(), { get } = gioco.textures;
    let dove;
    gioco.textures.get = function (nome) { const t = get.call(this, nome); if (nome !== 'vuota' && ['vuota', '__MISSING'].includes(t.key)) mancati.add(`${dove}: ${nome}`); return t; };
    for (let k = 0; k <= ids.length; k++) for (const finale of k < ids.length ? [null] : [null, ...DATI.finali]) for (const [guida, gilda, rapito, tutte] of [['lui', false, false, true], ['lei', true, false, false], ['lui', true, true, true]]) {
      const pr = R.nuoviProgressi(), fatte = ids.slice(0, k);
      for (const id of fatte) pr.completate[id] = pr.vinti[D.regioni[id].capo] = 1;
      if (k) for (const id of Object.keys(D.nemici)) if (R.rango(id) === 'guardiano') pr.vinti[id] = 1;
      R.scegliGuida(pr, guida);
      if (k > 1) pr.reclute = Object.keys(D.personaggi).filter(id => D.personaggi[id].arrivo);
      if (gilda) pr.gilda = Object.keys(D.personaggi).filter(R.dellaGilda);
      if (k > ids.length - 3) pr.stampede.vinte = 1;
      if (rapito) R.rapisci(pr);
      if (finale) Object.assign(pr, { finale, finali: [finale] });
      Object.assign(q, { progressi: pr, scoperte: ids.slice(0, k + 1), scene: tutte ? [...ASPETTO.borgo.segnate, ...Object.keys(ASPETTO.borgo.scene)] : [] });
      q.vesti();
      dove = `titolo dopo ${k} zone`;
      S.vai('titolo');
      for (let i = 0; i < 30; i++) T.scatto();
      S.chiudi();
      for (const nome of Object.keys(MAPPE)) if (!MAPPE[nome].citta && (nome !== 'gilda' || gilda)) { dove = `${nome} dopo ${k} zone`; B.carica(nome, Object.values(MAPPE[nome].arrivi || {})[0] || [4, 4, 'giu']); }
    }
    dove = 'bestiario';                       // la prova della prova: qui invece mancano
    S.vai('bestiario');
    return [...mancati];
  });
  assert.ok(mancati.length && mancati.every(m => m.startsWith('bestiario')), mancati.slice(0, 5).join('\n'));
  assert.deepEqual(guai, []);
});

for (const [nome, width, height] of [['telefono', 360, 640], ['PC', 1280, 720]]) conLaTorreFerma(`${nome}: le pagine con i nemici si aprono lo stesso, con uno spazio vuoto, e si ridisegnano da sole`, async ({ p, guai, via }) => {
  await p.evaluate(ALLA_FINE);
  const pagine = await p.evaluate(() => {
    const S = gioco.scene.getScene('schermate'), capi = Object.values(D.regioni).map(r => r.capo);
    window.pagine = [...['bestiario', 'strega', 'stampede', 'squadraTorre', 'squadraStampede', 'gilda', 'eroi', 'elencoQuest', 'finali', 'menu'].map(l => () => S.vai(l)), ...[...capi, R.PROVA, R.BECCHINO].map(id => () => { S.tombaScelta = id; S.vai('tomba'); }),
      ...[...Object.keys(D.regioni), 'ondate', 'scuola'].map(z => () => { if (S.luogo !== 'torre') S.vai('torre'); S.scegliZona(z); }), ...Object.keys(D.nemici).map(id => () => { if (S.luogo !== 'bestiario') S.vai('bestiario'); S.bestiaVista = id; S.rifai(); })];
    return window.pagine.length;
  });
  let vuoti = 0;
  for (let i = 0; i < pagine; i++) { await p.evaluate(i => window.pagine[i](), i); const n = await nelleScene(p); assert.equal(n.verdi, 0, `pagina ${i}`); vuoti += n.vuoti > 0; }
  assert.ok(vuoti > 100);

  // Una pagina scorsa, con una spiegazione aperta: resta lì finché non la si chiude. Poi compaiono i nemici, e non si torna in cima
  const prima = await p.evaluate(() => {
    const S = gioco.scene.getScene('schermate');
    S.vai('strega');
    S.massimo = Math.max(S.massimo, 40);      // dove c'è spazio per tutto non si scorre: lì si controlla solo che non dia errori
    S.vaiA(40);
    S.spiegazione.apri('prova', S.partita, { nome: 'a', testo: 'b' });
    return S.massimo;
  });
  assert.ok(prima >= 40);
  via();
  await pronti(p);
  await p.waitForTimeout(150);
  assert.ok(await p.evaluate(() => gioco.scene.getScene('schermate').spiegazione.aperta), 'la spiegazione non si chiude da sola');
  assert.ok((await nelleScene(p)).vuoti > 0);
  const scorre = await p.evaluate(() => { const S = gioco.scene.getScene('schermate'); S.spiegazione.chiudi(); return S.scorre; });
  await p.waitForFunction(() => !gioco.scene.getScene('schermate').corpo.pezzi.list.some(o => o.texture?.key === 'vuota'));
  assert.deepEqual(await nelleScene(p), { vuoti: 0, verdi: 0 });
  assert.equal(await p.evaluate(() => { const S = gioco.scene.getScene('schermate'); return Math.min(S.massimo, 40) - S.scorre; }), 0, `da ${scorre}`);
  assert.deepEqual(guai, []);
}, { viewport: { width, height } });

nellaPagina('un nome che si sta scrivendo non si interrompe quando arrivano i disegni', async ({ p, sito, guai, indirizzo }) => {
  let via;
  const ferma = new Promise(ok => { via = ok; });
  sito.aspetta = f => (f === TORRE ? ferma : null);
  await p.goto(indirizzo);
  await titolo(p);
  await p.evaluate(ALLA_FINE);
  await p.evaluate(() => { const S = gioco.scene.getScene('schermate'); S.vai('strega'); S.campo = document.body.appendChild(document.createElement('input')); S.campo.focus(); });
  via();
  await pronti(p);
  await p.waitForTimeout(150);
  assert.ok((await nelleScene(p)).vuoti > 0, 'si aspetta');
  await p.evaluate(() => { const S = gioco.scene.getScene('schermate'); S.campo.remove(); S.campo = null; });
  await p.waitForTimeout(150);
  assert.deepEqual(await nelleScene(p), { vuoti: 0, verdi: 0 });
  assert.deepEqual(guai, []);
});

nellaPagina('se i disegni degli scontri non arrivano si gioca lo stesso, e si può riprovare', async ({ p, sito, guai, indirizzo }) => {
  sito.manca = f => f === TORRE;
  await p.goto(indirizzo);
  await titolo(p);
  await p.waitForFunction(() => Disegni.guasto);
  assert.equal(await barra(p), null, 'la barra non torna');
  assert.deepEqual(await p.evaluate(() => { window.attesi = 0; Disegni.attesi().then(() => window.attesi++); Disegni.riprova(); return [Disegni.pronti, Disegni.guasto]; }), [false, false], 'ha ricominciato');
  await p.waitForFunction(() => Disegni.guasto);          // manca ancora
  sito.manca = () => false;
  await p.evaluate(() => { Disegni.riprova(); Disegni.riprova(); });
  await pronti(p);
  assert.deepEqual(await stato(p), [true, false]);
  assert.equal(await p.evaluate(() => window.attesi), 1);
  assert.equal(sito.chiesti.filter(f => f === TORRE).length, 3);
  assert.deepEqual(guai, []);
});

nellaPagina('i disegni degli scontri fermi da un minuto sono un guasto: se ripartono continuano, altrimenti si riprova', async ({ p, sito, indirizzo }) => {
  const via = [];
  sito.meta = f => (f === TORRE ? new Promise(ok => { via.push(ok); }) : null);
  await p.clock.install();
  await p.goto(indirizzo);
  await titolo(p);
  await p.waitForFunction(() => Disegni.quanto > 0.2, null, { polling: 100 });
  const quanto = await p.evaluate(() => Disegni.quanto);
  await p.clock.fastForward(61000);
  assert.deepEqual(await stato(p), [false, true]);
  await p.evaluate(() => Disegni.riprova());
  assert.deepEqual(await stato(p), [false, false]);
  assert.ok(await p.evaluate(() => Disegni.quanto) >= quanto, 'non torna indietro');
  await p.waitForTimeout(500);
  await p.clock.fastForward(61000);
  assert.deepEqual(await stato(p), [false, true]);
  via.at(-1)();                               // questa volta riparte da sola
  await pronti(p);
  assert.deepEqual(await stato(p), [true, false]);
});

nellaPagina('aperto con un doppio clic, senza server', async ({ p, guai }) => {
  await p.goto(pathToFileURL(path.join(grafica, 'index.html')).href, { waitUntil: 'commit' });
  await intera(p, guai);
  assert.deepEqual(await p.evaluate(TUTTO_SUBITO), [true, 1, false, 0]);
});
nellaPagina('tutto in un file solo, barra compresa', async ({ p, guai }) => {
  const dove = fs.mkdtempSync(path.join(os.tmpdir(), 'avvio-')), file = path.join(dove, 'gioco.html');
  try {
    execFileSync('node', [genera, '--unico', file]);
    await p.goto(pathToFileURL(file).href, { waitUntil: 'commit' });
    await intera(p, guai);
    assert.deepEqual(await p.evaluate(TUTTO_SUBITO), [true, 1, false, 0]);
  } finally { fs.rmSync(dove, { recursive: true }); }
});
