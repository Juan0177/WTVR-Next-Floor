// Prepara i file che la pagina non può leggere da sola quando si apre con un doppio clic.
//   node grafica/strumenti/genera.js              aggiorna grafica/generati/
//   node grafica/strumenti/genera.js --controlla  dice se grafica/generati/ è rimasto indietro (esce con 1)
//   node grafica/strumenti/genera.js --unico F    scrive anche tutto il gioco in un solo file HTML
const fs = require('fs'), path = require('path');
const grafica = path.join(__dirname, '..'), leggi = f => fs.readFileSync(path.join(grafica, f));
const AVVISO = da => `// File generato da ${da}: non modificarlo a mano. Si rifà con: node grafica/strumenti/genera.js\n`;

// DATI, TESTI, REGOLE e l'accesso a Google Drive così come sono nel prototipo: si prendono gli script interi, riconosciuti da ciò che dichiarano
function regole() {
  const pagina = leggi('../prototipo/index.html').toString();
  const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  return AVVISO('prototipo/index.html') + [/^const DATI\b/m, /^const TESTI\b/m, /^function creaRegole\b/m, /^function creaDrive\b/m].map(segno => {
    const trovati = script.filter(s => segno.test(s));
    if (trovati.length !== 1) throw new Error(`In prototipo/index.html mi aspetto un solo script con ${segno}, ne trovo ${trovati.length}`);
    return trovati[0].trim() + '\n';
  }).join('\n');
}

// Immagini e carattere scritti dentro a uno script: aperti da file, WebGL non li accetterebbe
function immagini() {
  const ASPETTO = require('../aspetto.js'), nomi = new Set();
  JSON.stringify(ASPETTO, (k, v) => { if (typeof v === 'string' && v.endsWith('.png')) nomi.add(v); return v; });
  const voci = [...nomi].sort().map(n => `  '${n}': 'data:image/png;base64,${leggi(n).toString('base64')}',\n`).join('');
  return AVVISO('grafica/aspetto.js') + `const IMMAGINI = {\n${voci}};\n` +
    `const CARATTERE = 'data:font/woff2;base64,${leggi(ASPETTO.carattere.file).toString('base64')}';\n` +
    `const PASSI = ${leggi(ASPETTO.carattere.passi).toString().trim()};\n`;
}

const FILE = { 'generati/regole.js': regole(), 'generati/immagini.js': immagini() };
const indietro = Object.keys(FILE).filter(f => !fs.existsSync(path.join(grafica, f)) || leggi(f).toString() !== FILE[f]);

if (process.argv.includes('--controlla')) {
  console.log(indietro.length ? 'Da rigenerare: ' + indietro.join(', ') : 'Tutto aggiornato');
  process.exit(indietro.length ? 1 : 0);
}
for (const f of indietro) fs.writeFileSync(path.join(grafica, f), FILE[f]);
console.log(indietro.length ? 'Aggiornati: ' + indietro.join(', ') : 'Era già tutto aggiornato');

const unico = process.argv.indexOf('--unico');
if (unico > 0) {
  const pagina = leggi('index.html').toString().replace(/<script src="([^"]+)"><\/script>/g,
    (_, f) => `<script>\n${leggi(f).toString().replace(/<\/script/g, '<\\/script')}\n</script>`);
  fs.writeFileSync(process.argv[unico + 1], pagina);
  console.log('Scritto ' + process.argv[unico + 1]);
}
