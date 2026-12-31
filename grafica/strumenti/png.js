// Legge e riscrive i PNG del gioco nel modo più leggero, senza cambiare neanche un pixel. Nessuna libreria da installare.
// Provati anche i filtri del PNG e altri ordini della tavolozza: sui nostri disegni, a tinte piatte, quasi mai fanno risparmiare qualcosa.
const zlib = require('zlib'), { crc } = require('./tela.js');
const FIRMA = Buffer.from('89504e470d0a1a0a', 'hex');

// { l, a, px }: un numero per pixel, con l'opacità negli otto bit più alti. Niente (null) se il file non è un RGBA semplice, che allora va lasciato com'è
function leggi(b) {
  const l = b.readUInt32BE(16), a = b.readUInt32BE(20), dati = [];
  if (b.toString('hex', 24, 29) !== '0806000000') return null;       // 8 bit, RGBA, non interlacciato
  for (let o = 8; o < b.length; o += 12 + b.readUInt32BE(o)) {
    const tipo = b.toString('latin1', o + 4, o + 8);
    if (tipo === 'IDAT') dati.push(b.subarray(o + 8, o + 8 + b.readUInt32BE(o)));
    else if (['gAMA', 'cHRM', 'iCCP', 'sRGB', 'cICP'].includes(tipo)) return null;   // cambiano i colori che si vedono
  }
  const righe = zlib.inflateSync(Buffer.concat(dati)), passo = l * 4, px = new Uint32Array(l * a), byte = new Uint8Array(px.buffer);
  for (let y = 0; y < a; y++) {
    const da = y * (passo + 1), filtro = righe[da], qui = y * passo;
    byte.set(righe.subarray(da + 1, da + 1 + passo), qui);
    if (filtro) for (let i = 0; i < passo; i++) {
      const s = i < 4 ? 0 : byte[qui + i - 4], u = y ? byte[qui + i - passo] : 0, d = i < 4 || !y ? 0 : byte[qui + i - passo - 4];
      const p = s + u - d, [ds, du, dd] = [s, u, d].map(v => Math.abs(p - v));
      byte[qui + i] += [0, s, u, (s + u) >> 1, ds <= du && ds <= dd ? s : du <= dd ? u : d][filtro];
    }
  }
  return { l, a, px };
}

function blocco(tipo, dati) {
  const b = Buffer.alloc(dati.length + 12);
  b.writeUInt32BE(dati.length, 0); b.write(tipo, 4, 'latin1'); dati.copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, dati.length + 8)), dati.length + 8);
  return b;
}

// Un PNG a tavolozza, con meno bit per pixel che si può. Niente (null) se i colori sono più di 256
function scrivi({ l, a, px }) {
  const posto = new Map(), numeri = new Uint8Array(px.length);
  for (const c of px) if (!posto.has(c)) { if (posto.size === 256) return null; posto.set(c, 0); }
  // I trasparenti in testa: la loro opacità si scrive solo finché serve
  const colori = [...posto.keys()].sort((c, d) => (c >>> 24 === 255) - (d >>> 24 === 255));
  colori.forEach((c, i) => posto.set(c, i));
  for (let i = 0; i < px.length; i++) numeri[i] = i && px[i] === px[i - 1] ? numeri[i - 1] : posto.get(px[i]);
  const minimo = [1, 2, 4, 8].find(n => colori.length <= 2 ** n);
  let dati = null, bit;
  for (const n of new Set([minimo, 8])) {                            // con 8 bit a volte le ripetizioni si vedono meglio
    const passo = Math.ceil(l * n / 8) + 1, righe = Buffer.alloc(passo * a);
    for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) righe[y * passo + 1 + (x * n >> 3)] |= numeri[y * l + x] << (8 - n - (x * n & 7));
    for (const strategy of [zlib.constants.Z_DEFAULT_STRATEGY, zlib.constants.Z_FILTERED]) for (const memLevel of [5, 6, 7, 8, 9]) {   // con meno memoria i blocchi sono più corti, e a volte pesano meno
      const d = zlib.deflateSync(righe, { level: 9, memLevel, strategy });
      if (!dati || d.length < dati.length) { dati = d; bit = n; }
    }
  }
  const testa = Buffer.alloc(13), opachi = colori.findIndex(c => c >>> 24 === 255), velati = opachi < 0 ? colori : colori.slice(0, opachi);
  testa.writeUInt32BE(l, 0); testa.writeUInt32BE(a, 4); testa[8] = bit; testa[9] = 3;
  return Buffer.concat([FIRMA, blocco('IHDR', testa), blocco('PLTE', Buffer.from(colori.flatMap(c => [c & 255, c >> 8 & 255, c >> 16 & 255]))),
    ...velati.length ? [blocco('tRNS', Buffer.from(velati.map(c => c >>> 24)))] : [], blocco('IDAT', dati), blocco('IEND', Buffer.alloc(0))]);
}

// Quanti pixel cambiano da base a nuova, o Infinity se sono più di massimo o se disegnare sopra non basta, perché in un punto c'è da cancellare
function diversi(nuova, base, massimo = Infinity) {
  let quanti = 0;
  for (let i = 0; i < nuova.length; i++) if (nuova[i] !== base[i] && (nuova[i] >>> 24 !== 255 || ++quanti > massimo)) return Infinity;
  return quanti;
}
// Solo ciò che cambia, da disegnare sopra a base
const ritocco = (nuova, base) => ({ ...nuova, px: nuova.px.map((c, i) => c === base.px[i] ? 0 : c) });

module.exports = { leggi, scrivi, diversi, ritocco };
