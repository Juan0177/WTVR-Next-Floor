// Legge DATI, TESTI e REGOLE da prototipo/index.html, senza la pagina
const fs = require('fs'), path = require('path');
const pagina = fs.readFileSync(path.join(__dirname, '../prototipo/index.html'), 'utf8');
const script = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0, 3).map(m => m[1]).join('\n');
module.exports = () => new Function(script + '\nreturn { DATI, TESTI, traduci, creaRegole };')();
