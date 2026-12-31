// Legge i PNG del gioco e dice in che cosa due disegni sono diversi. A riscriverli leggeri ci pensa webp.js. Nessuna libreria da installare.
const zlib = require('zlib');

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

// Quanti pixel cambiano da base a nuova, o Infinity se sono più di massimo o se disegnare sopra non basta, perché in un punto c'è da cancellare
function diversi(nuova, base, massimo = Infinity) {
  let quanti = 0;
  for (let i = 0; i < nuova.length; i++) if (nuova[i] !== base[i] && (nuova[i] >>> 24 !== 255 || ++quanti > massimo)) return Infinity;
  return quanti;
}
// Solo ciò che cambia, da disegnare sopra a base
const ritocco = (nuova, base) => ({ ...nuova, px: nuova.px.map((c, i) => c === base.px[i] ? 0 : c) });

module.exports = { leggi, diversi, ritocco };
