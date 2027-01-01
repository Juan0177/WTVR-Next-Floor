// Il gioco come app da installare: manifest, icone e pulsante "Installa". node --test prove/installa.js
// La prova nella pagina vuole Playwright con Chromium: dove non c'è si salta
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), http = require('http');
const { Controller, TESTI, schermata } = require('./schermata'), { leggi } = require('../grafica/strumenti/png.js');
const grafica = path.join(__dirname, '../grafica'), pagina = fs.readFileSync(path.join(grafica, 'index.html'), 'utf8');
const collegato = rel => pagina.match(new RegExp(`<link rel="${rel}"[^>]* href="([^"]+)"`))?.[1];

// Un browser finto: eventi che si fanno arrivare a mano. standalone: c'è solo in Safari, e dentro all'app è vero; dita: quante ne sente lo schermo, zero su un Mac
function browser(standalone, dita = 5) {
  const ascolta = {};
  global.addEventListener = (tipo, f) => { ascolta[tipo] = f; };
  Object.defineProperty(global, 'navigator', { configurable: true, value: standalone === undefined ? {} : { standalone, maxTouchPoints: dita } });
  const file = require.resolve('../grafica/installa.js');
  delete require.cache[file];
  const { Installa } = require(file);
  Installa.avvia();
  const offerta = (outcome = 'accepted') => { const e = { fermato: 0, chiesto: 0, preventDefault() { this.fermato++; }, prompt() { this.chiesto++; return Promise.resolve({ outcome }); } }; ascolta.beforeinstallprompt(e); return e; };
  return { Installa: global.Installa = Installa, offerta, installata: () => ascolta.appinstalled({}) };
}

test('il manifest ha tutto ciò che serve per installare, con i colori della pagina', () => {
  const m = JSON.parse(fs.readFileSync(path.join(grafica, collegato('manifest')), 'utf8')), fondo = pagina.match(/html, body \{[^}]*background: (#[0-9a-f]{6})/)[1];
  assert.equal(m.name, TESTI.en.grafica.titolo);
  assert.ok(m.short_name.length <= 12);
  assert.ok(fs.existsSync(path.join(grafica, m.start_url)) && m.scope === './');
  assert.ok(!('id' in m), 'conterebbe dall\'inizio del dominio, in comune con gli altri siti di Juan');
  assert.equal(m.display, 'fullscreen');
  assert.deepEqual([m.background_color, m.theme_color, pagina.match(/<meta name="theme-color" content="([^"]+)"/)[1]], [fondo, fondo, fondo]);
  for (const lato of ['192x192', '512x512']) assert.ok(m.icons.some(i => i.sizes === lato && i.purpose === 'any'), lato);
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
});
test('le icone esistono, sono grandi quanto dicono e non hanno buchi', () => {
  const m = JSON.parse(fs.readFileSync(path.join(grafica, collegato('manifest')), 'utf8')), iphone = collegato('apple-touch-icon');
  for (const [src, lato] of [...m.icons.map(i => [i.src, parseInt(i.sizes)]), [iphone, 180], [collegato('icon'), 192]]) {
    const { l, a, px } = leggi(fs.readFileSync(path.join(grafica, src)));
    assert.deepEqual([l, a], [lato, lato], src);
    assert.ok(px.every(c => c >>> 24 === 255), src);
  }
});

test('Installa: si può solo quando lo offre il browser, una volta per offerta, e non più da installata', async () => {
  const { Installa, offerta, installata } = browser();
  let volte = 0;
  Installa.cambiata = () => volte++;
  assert.equal(Installa.come(), null);
  const e = offerta('dismissed');
  assert.equal(e.fermato, 1);
  assert.deepEqual([Installa.come(), volte], ['browser', 1]);
  await Installa.chiedi();
  assert.equal(e.chiesto, 1);
  assert.deepEqual([Installa.come(), volte], [null, 2], 'la stessa offerta non si usa due volte');
  await Installa.chiedi();
  assert.equal(e.chiesto, 1);
  offerta();
  assert.equal(Installa.come(), 'browser', 'il browser lo può offrire ancora');
  installata();
  assert.equal(Installa.come(), null);
});
test('Installa: su iPhone si fa a mano, e dentro all\'app non si propone', () => {
  assert.equal(browser(false).Installa.come(), 'mano');
  assert.equal(browser(true).Installa.come(), null);
  assert.equal(browser(false, 0).Installa.come(), null, 'Safari su Mac non ha la schermata Home');
});

global.Suono = { zitto: false };
Controller.negato = () => false;
const schermi = [[640, 360], [1265, 627], [360, 640], [412, 915]];
function titolo(lingua, [l, a]) {
  const S = schermata(lingua, l, a, s => s.titolo(s.corpo, s.partita));
  Object.assign(S, { taglia() {}, voce: 0, vai(luogo, nota) { this.andato = [luogo, nota]; } });
  Object.defineProperty(S.partita, 'cominciata', { value: true });
  S.partita.stato = null;
  S.rifai();
  return S;
}
const bottone = (S, lingua) => S.cornice.pulsanti.find(q => q.t === TESTI[lingua].grafica.installa.voce);

test('titolo: il pulsante c\'è solo quando si può, intero, e non copre logo, menu e musica', () => {
  for (const lingua of Object.keys(TESTI)) for (const misure of schermi) {
    const finto = browser();
    assert.equal(bottone(titolo(lingua, misure), lingua), undefined);
    finto.offerta();
    const S = titolo(lingua, misure), q = bottone(S, lingua), F = S.partita.stanza.formato, { menu, logo } = F.titolo, caso = `${lingua} ${misure}`;
    assert.ok(q, caso);
    const musica = S.cornice.pulsanti.find(b => b !== q);
    assert.ok(q.x >= 0 && q.x + q.l <= musica.x && q.y >= 0, caso);
    assert.ok(q.y + q.a <= menu.y && (q.y + q.a <= logo[1] || q.x > logo[0] + 110), caso);
  }
});
test('titolo: un tocco apre la richiesta del browser; su iPhone porta alle istruzioni', () => {
  const finto = browser(), e = finto.offerta(), premi = S => S.cornice.tocchi.find(t => t.bottone && t.x === bottone(S, 'it').x).azione();
  premi(titolo('it', [640, 360]));
  assert.equal(e.chiesto, 1);
  browser(false);
  const S = titolo('it', [360, 640]);
  premi(S);
  assert.equal(S.andato[0], 'menu');
  assert.equal(S.andato[1].chiave, 'grafica.installa.iphone');
  for (const lingua of Object.keys(TESTI)) assert.ok(TESTI[lingua].grafica.installa.iphone.includes(TESTI[lingua].villaggio.esporta), 'dice come portarsi dietro il salvataggio');
});

/* Nella pagina vera */
let playwright = null;
try { playwright = require('playwright'); } catch { /* si salta */ }
test('nella pagina: Chromium legge il manifest senza errori, e il pulsante arriva da solo in titolo e impostazioni', { skip: !playwright && 'manca Playwright', timeout: 90000 }, async () => {
  const tipi = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const server = http.createServer((domanda, risposta) => {
    const f = path.join(grafica, decodeURIComponent(domanda.url.split('?')[0]).replace('/grafica/', ''));
    if (!fs.existsSync(f)) { risposta.writeHead(404); return risposta.end(); }
    risposta.writeHead(200, { 'content-type': tipi[path.extname(f)] ?? 'application/octet-stream' });
    risposta.end(fs.readFileSync(f));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const b = await playwright.chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), guai = [];
    p.on('pageerror', e => guai.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/grafica/index.html`);
    await p.waitForFunction(() => !document.getElementById('carica') && window.gioco, null, { timeout: 60000 });
    const cdp = await p.context().newCDPSession(p), letto = await cdp.send('Page.getAppManifest');
    assert.ok(letto.data, 'il manifest arriva');
    assert.deepEqual(letto.errors, []);
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(e => e.errorId !== 'in-incognito'), []);
    const pulsanti = () => p.evaluate(() => { const S = gioco.scene.getScene('schermate'), t = TESTI[S.partita.lingua].grafica.installa.voce; return [...S.cornice.pezzi.list, ...S.corpo.pezzi.list].filter(o => o.text === t).length; });
    const aspetta = () => p.waitForTimeout(150);
    assert.equal(await pulsanti(), 0);
    await p.evaluate(() => { window.chiesto = 0; dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { window.chiesto++; return { outcome: 'accepted' }; } })); });
    await aspetta();
    assert.equal(await pulsanti(), 1, 'titolo');
    await p.evaluate(() => gioco.scene.getScene('schermate').vai('menu'));
    await aspetta();
    assert.equal(await pulsanti(), 1, 'impostazioni');
    await p.evaluate(() => gioco.scene.getScene('schermate').vai('titolo'));
    const [x, y] = await p.evaluate(() => { const S = gioco.scene.getScene('schermate'), t = S.cornice.tocchi.filter(t => t.bottone).at(-1), r = gioco.canvas.getBoundingClientRect(), k = r.width / gioco.canvas.width; return [r.left + (t.x + t.l / 2) * k, r.top + (t.y + t.a / 2) * k]; });
    await p.mouse.click(x, y);
    await aspetta();
    assert.equal(await p.evaluate(() => window.chiesto), 1);
    assert.equal(await pulsanti(), 0, 'usata l\'offerta, se ne va');
    assert.deepEqual(guai, []);
  } finally { await b.close(); server.closeAllConnections(); server.close(); }
});
