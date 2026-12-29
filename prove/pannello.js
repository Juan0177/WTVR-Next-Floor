// Il codice del pannello dello scontro, tutti i suoi file nell'ordine in cui li carica la pagina. Lo usano le prove che lo controllano senza disegnarlo
const fs = require('fs'), path = require('path'), cartella = path.join(__dirname, '../grafica');
const pagina = fs.readFileSync(path.join(cartella, 'index.html'), 'utf8');
const FILE = [...pagina.matchAll(/<script src="((?:scontro\/|pannello)[^"]*)"/g)].map(m => m[1]);
module.exports = FILE.map(f => fs.readFileSync(path.join(cartella, f), 'utf8')).join('\n');
