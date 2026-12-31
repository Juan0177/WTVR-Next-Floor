// La squadra che cammina: nei viaggi (viaggio.js) e sulla barra con cui si apre il sito. node --test prove/viaggio.js
// Vuole Playwright con Chromium: dove non c'è si salta
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), http = require('http');
const radice = path.join(__dirname, '..');
let playwright = null;
try { playwright = require('playwright'); } catch { /* si saltano */ }

const nellaPagina = (nome, prova, { fermi = false, cerca = '', storage } = {}) => test(nome, { skip: !playwright && 'manca Playwright', timeout: 90000 }, async () => {
  const sito = { manca: false, ferma: fermi, appese: [], libera() { this.ferma = false; for (const f of this.appese.splice(0)) f(); } };
  const server = http.createServer((domanda, risposta) => {
    const dove = path.join(radice, domanda.url.split('?')[0]), torre = dove.endsWith('immagini-torre.js');
    if ((torre && sito.manca) || !fs.existsSync(dove)) { risposta.writeHead(404); return risposta.end(); }
    risposta.writeHead(200, { 'content-type': dove.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    const manda = () => risposta.end(fs.readFileSync(dove));
    if (torre && sito.ferma) sito.appese.push(manda); else manda();
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await playwright.chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), guai = [];
    p.setDefaultTimeout(30000);
    p.on('pageerror', e => guai.push(e.message));
    if (storage) await p.addInitScript(v => { if (!localStorage.getItem('wtvr-next-floor-grafica-passi')) localStorage.setItem('wtvr-next-floor-grafica-passi', v); }, storage);
    const apri = async (dopo = '') => {
      await p.goto(`http://127.0.0.1:${server.address().port}/grafica/index.html${dopo}`);
      await p.waitForFunction(() => window.gioco && !document.getElementById('carica'));
      await p.evaluate(() => { window.V = gioco.scene.getScene('viaggio'); window.P = gioco.scene.getScene('schermate').partita; });
    };
    await apri(cerca);
    await prova({ p, sito, apri });
    assert.deepEqual(guai, []);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
});
const prepara = (p, gilda = false) => p.evaluate(gilda => {
  P.progressi = Prova.progressi(); P.scene = Prova.scene(); P.squadra.scelta = true;
  if (gilda) P.progressi = R.tuttaLaGilda(P.progressi) || P.progressi;
  P.salva(); P.schermate.vai('villaggio');
}, gilda);
// Fa partire un viaggio e segna, a ogni fotogramma, quanto è piena la barra e dove sta chi è davanti
const segui = (p, parte) => p.evaluate(async parte => {
  const segnati = [], segna = () => { if (V.attivo && V.chi) segnati.push({ parte: V.parte, primo: V.chi[0].o.x - V.barra.x - Math.round(V.barra.l * V.parte), fila: V.chi.map(c => c.o.x), dove: Controller.dove() }); };
  gioco.events.on('poststep', segna);
  const da = performance.now();
  new Function(parte)();
  const partito = { luogo: P.schermate.luogo, borgo: P.borgo.attivo };
  while (V.fase) await new Promise(ok => setTimeout(ok, 20));
  gioco.events.off('poststep', segna);
  return { segnati, partito, ms: performance.now() - da, luogo: P.schermate.luogo, nome: P.borgo.nome, fase: P.stato?.fase, regione: P.stato?.regione };
}, parte);
const cammina = ({ segnati, partito }, quanti) => {
  assert.ok(segnati.length > 5, `${segnati.length} fotogrammi`);
  assert.deepEqual(partito, { luogo: null, borgo: false }, 'ciò che c\'era prima non risponde più');
  segnati.forEach((s, i) => {
    assert.equal(s.primo, 0, 'chi è davanti sta sulla punta della barra');
    assert.equal(s.fila.length, quanti);
    assert.ok(s.fila.every((x, k) => !k || x < s.fila[k - 1]), 'gli altri lo seguono');
    assert.ok(!i || s.parte >= segnati[i - 1].parte, 'la barra non torna indietro');
    assert.equal(s.dove, 'viaggio');
  });
  assert.equal(segnati.at(-1).parte, 1);
};

nellaPagina('si va e si torna camminando: torre, due squadre, cimitero', async ({ p }) => {
  await p.waitForFunction(() => Disegni.pronti);
  await prepara(p, true);
  const chi = await p.evaluate(() => [R.squadra(P.progressi).length, P.squadraGilda.length]);
  const andata = await segui(p, 'P.entra(false, "fucina")');
  cammina(andata, chi[0]);
  assert.deepEqual([andata.luogo, andata.regione], [null, 'fucina']);
  const ritorno = await segui(p, 'P.esci()');
  cammina(ritorno, chi[0]);
  assert.deepEqual([ritorno.luogo, ritorno.nome], ['villaggio', 'borgo']);
  const insieme = await segui(p, 'P.stato = null; P.schermate.regioneScelta = "giardino"; P.schermate.entraNellaTorre()');
  assert.equal(insieme.regione, 'giardino');
  assert.ok(insieme.segnati[0].fila.length > chi[0], 'ci sono tutte e due le squadre');
  cammina(insieme, insieme.segnati[0].fila.length);
  const tomba = await segui(p, 'P.sfida("re")');
  cammina(tomba, chi[0]);
  assert.equal(await p.evaluate(() => V.meta.dove), 'cimitero');
  // Dal carro: chi si va a riprendere cammina già con loro
  const carro = await segui(p, 'Object.assign(P, { stato: null }); P.progressi.completate.giardino = 1; P.scene.push(ASPETTO.ingaggi.ingressi.botti.segna); P.ingaggio("botti")');
  cammina(carro, 4);
  assert.deepEqual(await p.evaluate(() => [V.meta.dove, V.meta.regione, V.meta.nome() === P.schermate.nomeCapitolo('botti'), P.stato.ingaggio]), ['torre', 'giardino', true, 'botti']);
  // Chi cade si risveglia a casa, senza strada da fare
  assert.deepEqual(await p.evaluate(() => { P.stato = R.iniziaRun(P.progressi, 1, false, 'cripta'); P.stato.fase = 'sconfitta'; P.esci(); return [V.attivo, P.borgo.nome]; }), [false, 'casa']);
});
// Le strisce che scorrono e il colore di fondo dicono in che posto si cammina
nellaPagina('per la Vena si cammina sottoterra, e dalla Vena si torna nella miniera', async ({ p }) => {
  await p.waitForFunction(() => Disegni.pronti);
  await prepara(p);
  await p.evaluate(() => {
    window.scenario = null;
    const disponi = V.disponi;
    V.disponi = function () { disponi.call(this); window.scenario = { fogli: [...new Set(this.scenario.pezzi.list.map(o => o.texture?.key))], fondo: this.cameras.main.backgroundColor.color, dove: this.meta.dove }; };
  });
  const quanti = await p.evaluate(() => R.squadra(P.progressi).length), dove = () => p.evaluate(() => {
    const { fogli } = ASPETTO.titolo, V1 = ASPETTO.viaggio, ci = l => l.every(x => scenario.fogli.includes(fogli[x.nome]));
    return { dove: scenario.dove, grotta: ci(V1.mete.vena.strisce), monti: ci(V1.strisce), luna: scenario.fogli.includes(fogli.luna), filone: scenario.fogli.includes(fogli['filone-accesa']), fondo: scenario.fondo === V1.mete.vena.fondo };
  }), sotto = { dove: 'vena', grotta: true, monti: false, luna: false, filone: true, fondo: true };
  cammina(await segui(p, 'P.entraVena()'), quanti);
  assert.deepEqual(await dove(), sotto);
  // Il primo scontro con le lanterne, l'ultimo più in fondo
  assert.deepEqual(await p.evaluate(() => D.vena.piani.map(piano => { P.stato.piano = piano; P.arreda(); return P.stanza.sfondo; })), ['vena', 'venaFondo']);
  cammina(await segui(p, 'P.stato.piano = D.vena.piani[0]; P.esci()'), quanti);
  assert.deepEqual(await dove(), sotto);
  assert.equal(await p.evaluate(() => P.borgo.nome), 'vena');
  // Altrove si torna all'aperto
  await segui(p, 'P.entra(false, "cripta")');
  assert.deepEqual(await dove(), { dove: 'torre', grotta: false, monti: true, luna: true, filone: false, fondo: false });
});
nellaPagina('un tocco fa correre la squadra, ma non quello con cui si parte', async ({ p }) => {
  await p.waitForFunction(() => Disegni.pronti);
  await prepara(p);
  const piano = await segui(p, 'P.entra(false, "cripta"); V.tocca()'), corsa = await segui(p, 'P.esci(); setTimeout(() => V.tocca(), 250)');
  assert.ok(corsa.ms < piano.ms - 500, `${Math.round(corsa.ms)} ms contro ${Math.round(piano.ms)}`);
});
nellaPagina('se i disegni non ci sono la squadra li aspetta, e dopo un guasto si riprova', async ({ p, sito }) => {
  await prepara(p);
  await p.evaluate(() => P.entra(false, 'cripta'));
  await p.waitForFunction(() => V.ferma);
  const fermi = () => p.evaluate(() => ({ parte: V.parte, piedi: V.chi.map(c => c.o.frame.name), attivo: V.attivo }));
  const prima = await fermi();
  assert.ok(prima.attivo && prima.parte < 0.9 && prima.piedi.every(f => f === 6), JSON.stringify(prima));
  sito.manca = true;
  sito.appese.splice(0);
  await p.evaluate(() => { Disegni.riprova(); });        // non è guasto: non succede niente
  assert.equal((await fermi()).parte, prima.parte);
  sito.manca = false; sito.ferma = false;
}, { fermi: true });
nellaPagina('un file che non arriva: lo si legge sotto alla barra, e un tocco riprova', async ({ p, sito, apri }) => {
  sito.manca = true;
  await apri();
  await prepara(p);
  await p.evaluate(() => P.entra(false, 'cripta'));
  await p.waitForFunction(() => V.guasto && V.tempo > 200);
  sito.manca = false;
  await p.mouse.click(320, 180);
  await p.waitForFunction(() => Disegni.pronti && !V.fase);
  assert.equal(await p.evaluate(() => P.stato.nemici.every(n => P.stanza.attori.get(n.id).sprite.texture.key.endsWith('.png'))), true);
});
nellaPagina('?prova entra nel Castello appena ci sono i disegni', async ({ p }) => {
  await p.waitForFunction(() => Disegni.pronti && !V.fase && P.stanza.attori.size > 3);
}, { cerca: '?prova' });

// La barra con cui si apre il sito
const sullaBarra = p => p.evaluate(() => { const b = getComputedStyle(document.querySelector('#carica b')); return { fondo: b.backgroundImage }; });
nellaPagina('la barra del sito: prima John e Jane, poi la squadra dell\'ultima volta con quello che indossa', async ({ p }) => {
  const url = p.url(), vedi = async () => {
    await p.route('**/generati/immagini.js', () => {});   // resta ferma sulla barra
    await p.goto(url, { waitUntil: 'commit' });
    await p.waitForFunction(() => document.querySelector('#carica b')?.style.left);
    const v = await sullaBarra(p);
    await p.unroute('**/generati/immagini.js');
    return v;
  };
  const scritta = fs.readFileSync(path.join(radice, 'grafica/index.html'), 'utf8').match(/const FILA = \{ largo: (\d+), alto: (\d+), dati: '([^']+)'/);
  const nuova = await p.evaluate(() => Fila.disegna([['lui', 'lei']], gioco.textures));
  assert.deepEqual([nuova.largo, nuova.alto], [+scritta[1], +scritta[2]]);
  await prepara(p, true);
  const salvata = await p.evaluate(() => JSON.parse(localStorage.getItem(Fila.CHIAVE)));
  assert.ok(salvata.largo > nuova.largo);
  assert.ok((await vedi()).fondo.includes(salvata.dati), 'la squadra di adesso');
  await p.evaluate(() => localStorage.setItem('wtvr-next-floor-grafica-passi', JSON.stringify({ largo: 45, alto: 32, dati: 'https://altrove.example/x.png' })));
  assert.ok((await vedi()).fondo.includes(scritta[3]), 'un disegno che non è nostro non si usa');
});
