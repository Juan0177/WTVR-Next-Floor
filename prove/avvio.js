// L'avvio: la barra di caricamento, il peso di ciò che si scarica e i disegni riscritti in grafica/generati. node --test prove/avvio.js
// Le prove nella pagina vogliono Playwright con Chromium: dove non c'è si saltano
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process'), { pathToFileURL } = require('url'), { crc } = require('../grafica/strumenti/tela.js');
const leggiWebp = require('./leggi-webp.js');
const radice = path.join(__dirname, '..'), grafica = path.join(radice, 'grafica'), genera = path.join(grafica, 'strumenti/genera.js');
const pagina = fs.readFileSync(path.join(grafica, 'index.html'), 'utf8'), script = [...pagina.matchAll(/<script(?: src="|>Caricamento\.disegni\(')([^"'$]+)["']/g)].map(m => m[1]);
const compresso = f => zlib.gzipSync(fs.readFileSync(path.join(grafica, f))).length / 1024;

test('il peso da scaricare, compresso, resta sotto i 3100 KB', () => {
  const pesi = script.map(f => [f, compresso(f)]), tutto = pesi.reduce((n, [, p]) => n + p, compresso('index.html'));
  assert.ok(tutto < 3100, `${Math.round(tutto)} KB: ${pesi.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, p]) => `${f} ${Math.round(p)}`).join(', ')}`);
});

test('i pesi con cui avanza la barra somigliano a quelli veri', () => {
  const PESI = new Function(`return ${pagina.match(/const PESI = (\{.*?\})/)[1]}`)(), numero = nome => +pagina.match(new RegExp(`\\b${nome} = (\\d+)`))[1];
  const vicini = (scritto, vero, nome) => assert.ok(Math.abs(scritto - vero) < vero * 0.25, `${nome}: scritto ${scritto}, vero ${vero.toFixed(1)}`);
  for (const [f, peso] of Object.entries(PESI)) vicini(peso, compresso(f), f);
  const altri = script.filter(f => !(f in PESI)), tutto = script.reduce((n, f) => n + compresso(f), 0);
  vicini(numero('ALTRO'), altri.reduce((n, f) => n + compresso(f), 0) / altri.length, 'ALTRO');
  vicini(numero('lungo'), fs.statSync(path.join(grafica, 'generati/immagini.js')).size / 1024, 'lungo');
  assert.ok(Math.abs(numero('SCRIPT') - tutto) < tutto * 0.1, `SCRIPT: scritto ${numero('SCRIPT')}, vero ${Math.round(tutto)}`);
});

test('la barra è a tinte piatte, e con i colori del gioco', () => {
  const stile = pagina.match(/<style>([\s\S]*?)<\/style>/)[1], colori = Object.values(require('../grafica/aspetto.js').colori).map(c => '#' + c.toString(16).padStart(6, '0'));
  assert.doesNotMatch(stile, /gradient|shadow|filter|transition|animation|opacity|radius:\s*[1-9]/);
  for (const [riga] of stile.matchAll(/#carica[ .{].*/g)) for (const [c] of riga.matchAll(/#[0-9a-f]{6}\b/g)) assert.ok(c === '#0d0e16' || colori.includes(c), c);   // il primo è lo sfondo della pagina
});

/* I disegni: quelli in generati/, rimessi insieme come fa avvio.js, sono uguali ai file di partenza pixel per pixel, trasparenti compresi */
const IMMAGINI = new Function(fs.readFileSync(path.join(grafica, 'generati/immagini.js'), 'utf8') + '; return IMMAGINI;')();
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
  assert.ok(poi.piena > prima.piena && poi.valore < 80 && !poi.guasto, JSON.stringify(poi));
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

nellaPagina('aperto con un doppio clic, senza server', async ({ p, guai }) => {
  await p.goto(pathToFileURL(path.join(grafica, 'index.html')).href, { waitUntil: 'commit' });
  await intera(p, guai);
});
nellaPagina('tutto in un file solo, barra compresa', async ({ p, guai }) => {
  const dove = fs.mkdtempSync(path.join(os.tmpdir(), 'avvio-')), file = path.join(dove, 'gioco.html');
  try {
    execFileSync('node', [genera, '--unico', file]);
    await p.goto(pathToFileURL(file).href, { waitUntil: 'commit' });
    await intera(p, guai);
  } finally { fs.rmSync(dove, { recursive: true }); }
});
