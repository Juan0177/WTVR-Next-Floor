// Prepara i file che la pagina non può leggere da sola quando si apre con un doppio clic.
//   node grafica/strumenti/genera.js              aggiorna grafica/generati/
//   node grafica/strumenti/genera.js --controlla  dice se grafica/generati/ è rimasto indietro (esce con 1)
//   node grafica/strumenti/genera.js --unico F    scrive anche tutto il gioco in un solo file HTML
const fs = require('fs'), path = require('path'), crypto = require('crypto'), png = require('./png.js'), webp = require('./webp.js');
const grafica = path.join(__dirname, '..'), leggi = f => fs.readFileSync(path.join(grafica, f));
const AVVISO = da => `// File generato da ${da}: non modificarlo a mano. Si rifà con: node grafica/strumenti/genera.js\n`;

// DATI, TESTI, REGOLE e l'accesso a Google Drive così come sono nel prototipo: si prendono gli script interi, riconosciuti da ciò che dichiarano
// Il gioco non legge i commenti, e pesano un quinto di ciò che si scarica: chi li vuole leggere li trova nel prototipo. Vanno via le righe che sono solo un commento e quelli in fondo alla riga, staccati di almeno due spazi
const senzaCommenti = testo => testo.split('\n').filter(r => r.trim() && !/^\s*\/\//.test(r)).map(r => r.replace(/(\S)\s{2,}\/\/ .*$/, '$1')).join('\n');
function regole() {
  const pagina = leggi('../prototipo/index.html').toString();
  const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  return AVVISO('prototipo/index.html') + [/^const DATI\b/m, /^const TESTI\b/m, /^function creaRegole\b/m, /^function creaDrive\b/m].map(segno => {
    const trovati = script.filter(s => segno.test(s));
    if (trovati.length !== 1) throw new Error(`In prototipo/index.html mi aspetto un solo script con ${segno}, ne trovo ${trovati.length}`);
    return senzaCommenti(trovati[0].trim()) + '\n';
  }).join('\n');
}

// Immagini e carattere scritti dentro a uno script: aperti da file, WebGL non li accetterebbe. Le immagini si riscrivono in WebP senza perdite (webp.js), con gli stessi
// identici pixel; i livelli di un pezzo di gear, le tappe di una mappa, le due stanze della Vena e le barre della Torre si somigliano, quindi di quasi tutti basta il ritocco da disegnare sopra a un altro.
// Una voce è l'immagine intera, oppure [nome di quella sotto, ritocco] (il ritocco manca se sono uguali): le rimette insieme disegni.js.
// Vanno in due file. TORRE ha ciò che si vede solo nella stanza degli scontri, e tutta Ribalta (i file con "ribalta" nel nome, tranne quelli del titolo): si scarica quando il titolo c'è già. Tutto il resto sta in PRIMI.
const A_STRATI = /\/(gear\/|mappa-|finale-pagoIo|sfondo-medio-vena|torre(?=[-.]))/, PRIMI = 'generati/immagini.js', TORRE = 'generati/immagini-torre.js', IMPRONTE = 'generati/impronte.json';
const impronta = (...cose) => { const h = crypto.createHash('sha256'); for (const c of cose.map(c => Buffer.from(c))) h.update(c.length + ' ').update(c); return h.digest('hex').slice(0, 16); };
const testo = f => leggi(f).toString().replace(/\r\n/g, '\n');          // su Windows git può cambiare gli a capo
const ASPETTO = require('../aspetto.js');

// Solo negli scontri: gli sfondi, i quadri dei finali (dietro hanno la stanza della cima) e i fogli di chi non si gioca. dove: le chiavi che portano lì dentro ad ASPETTO
const soloScontri = ([cosa, chi], giocabili) => ['sfondo', 'finali'].includes(cosa) || (cosa === 'unita' && !(chi in giocabili));

function immagini(regole) {
  const nomi = new Set(), primi = new Set(), giocabili = new Function(regole + '\nreturn creaRegole(DATI).dati.personaggi;')();
  // Un disegno nominato anche altrove (borgo, titolo, icone...) sta con i primi
  (function cerca(v, dove) {
    if (v && typeof v === 'object') for (const k of Object.keys(v)) cerca(v[k], [...dove, k]);
    else if (typeof v === 'string' && v.endsWith('.png')) { nomi.add(v); if (!soloScontri(dove, giocabili) && !/(?<!titolo-.*)ribalta/.test(v)) primi.add(v); }
  })(ASPETTO, []);
  const file = Object.fromEntries([...nomi].map(n => [n, leggi(n)])), modo = impronta(testo('strumenti/png.js'), testo('strumenti/webp.js'));
  // Riscriverle tutte prende due o tre minuti: si riusa ciò che c'è già, se è rimasto com'era. impronte.json dice da quali disegni è nato, e il gioco non lo carica
  const scritti = [PRIMI, TORRE].filter(f => fs.existsSync(path.join(grafica, f)));
  let prima = { voci: {} }, pronte = {};
  try {
    const segno = JSON.parse(leggi(IMPRONTE));
    if (segno.file === impronta(...scritti.map(testo))) prima = segno;
  } catch { /* manca, o ha i segni di un conflitto: si rifà tutto */ }
  const tutto = impronta(modo, testo('strumenti/genera.js'), ...[...nomi].flatMap(n => [n, file[n], primi.has(n) ? '1' : '2']), leggi(ASPETTO.carattere.file), leggi(ASPETTO.carattere.passi));
  if (prima.tutto === tutto) return Object.fromEntries([PRIMI, TORRE, IMPRONTE].map(f => [f, testo(f)]));
  if (prima.tutto) for (const f of scritti) for (const [, n, voce] of testo(f).matchAll(/^  '(.+?)': (.+),$/gm)) pronte[n] = voce;

  const viste = {}, voci = {}, chiavi = {}, dati = (b, tipo = 'webp') => `'data:image/${tipo};base64,${b.toString('base64')}'`;
  for (const n of nomi) {                     // nell'ordine di aspetto.js, dove i livelli sono in fila
    let sotto = null, meno = Infinity;
    const disegno = A_STRATI.test(n) ? png.leggi(file[n]) : null;
    if (disegno) {
      const simili = viste[[disegno.l, disegno.a, n.match(A_STRATI)[0]]] ??= [];
      const ammessi = simili.filter(s => primi.has(s.n) || !primi.has(n));       // un ritocco dei primi non sta mai sopra a ciò che arriva dopo
      for (const s of ammessi.reverse()) { const d = png.diversi(disegno.px, s.disegno.px, meno); if (d < meno) { sotto = s; meno = d; } }
      simili.push({ n, disegno });
    }
    chiavi[n] = impronta(modo, file[n], sotto ? sotto.n : '', sotto ? file[sotto.n] : '');
    if (prima.voci[n] === chiavi[n] && pronte[n]) { voci[n] = pronte[n]; continue; }
    const letto = disegno || png.leggi(file[n]), intera = letto && webp.scrivi(letto);         // con troppi colori, o se è un PNG diverso dai nostri, resta com'è
    const sopra = sotto && meno ? webp.scrivi(png.ritocco(disegno, sotto.disegno)) : null;
    voci[n] = sotto && !meno ? `['${sotto.n}']` : sopra && sopra.length < (intera || file[n]).length ? `['${sotto.n}', ${dati(sopra)}]` : intera ? dati(intera) : dati(file[n], 'png');
  }

  const elenco = quali => `{\n${[...nomi].sort().filter(quali).map(n => `  '${n}': ${voci[n]},\n`).join('')}};\n`;
  const scritto = AVVISO('grafica/aspetto.js') + `const IMMAGINI = ${elenco(n => primi.has(n))}` +
    `const CARATTERE = 'data:font/woff2;base64,${leggi(ASPETTO.carattere.file).toString('base64')}';\n` +
    `const PASSI = ${leggi(ASPETTO.carattere.passi).toString().trim()};\n`;
  const torre = AVVISO('grafica/aspetto.js') + `const IMMAGINI_TORRE = ${elenco(n => !primi.has(n))}`;
  const segno = { tutto, file: impronta(scritto, torre), voci: Object.fromEntries([...nomi].sort().map(n => [n, chiavi[n]])) };
  return { [PRIMI]: scritto, [TORRE]: torre, [IMPRONTE]: JSON.stringify(segno, null, 1) + '\n' };
}

const REGOLE = regole(), FILE = { 'generati/regole.js': REGOLE, ...immagini(REGOLE) };
const indietro = Object.keys(FILE).filter(f => !fs.existsSync(path.join(grafica, f)) || leggi(f).toString() !== FILE[f]);

if (process.argv.includes('--controlla')) {
  console.log(indietro.length ? 'Da rigenerare: ' + indietro.join(', ') : 'Tutto aggiornato');
  process.exit(indietro.length ? 1 : 0);
}
for (const f of indietro) fs.writeFileSync(path.join(grafica, f), FILE[f]);
console.log(indietro.length ? 'Aggiornati: ' + indietro.join(', ') : 'Era già tutto aggiornato');

const unico = process.argv.indexOf('--unico');
if (unico > 0) {
  const pagina = leggi('index.html').toString().replace(/<script(?: src="|>Caricamento\.(?:disegni|dopo)\(')([^"']+)(?:">|'\))<\/script>/g,
    (_, f) => `<script data-file="${f}">\n${leggi(f).toString().replace(/<\/script/g, '<\\/script')}\n</script>`);
  fs.writeFileSync(process.argv[unico + 1], pagina);
  console.log('Scritto ' + process.argv[unico + 1]);
}
