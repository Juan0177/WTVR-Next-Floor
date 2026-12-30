// Una tela in pixel, senza sfumature né bordi ammorbiditi, che si salva in PNG. Nessuna libreria da installare.
const zlib = require('zlib');

class Tela {
  constructor(l, a) { this.l = l; this.a = a; this.px = new Array(l * a).fill(null); }

  punto(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.l && y < this.a) this.px[y * this.l + x] = c;
  }
  leggi(x, y) { return x >= 0 && y >= 0 && x < this.l && y < this.a ? this.px[y * this.l + x] : null; }
  rett(x, y, l, a, c) { for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) this.punto(x + i, y + j, c); }
  ellisse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.punto(x, y, c);
  }
  linea(x0, y0, x1, y1, c, s = 1) {
    const passi = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), m = (s - 1) / 2;
    for (let i = 0; i <= passi; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / passi - m), y = Math.round(y0 + (y1 - y0) * i / passi - m);
      this.rett(x, y, s, s, c);
    }
  }
  poligono(punti, c) {
    const ys = punti.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const tagli = [];
      punti.forEach(([x0, y0], i) => {
        const [x1, y1] = punti[(i + 1) % punti.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) tagli.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
      });
      tagli.sort((a, b) => a - b);
      for (let i = 0; i + 1 < tagli.length; i += 2)
        for (let x = Math.round(tagli[i]); x <= Math.round(tagli[i + 1]); x++) this.punto(x, y, c);
    }
  }
  // Disegno scritto a caratteri: ogni lettera è un colore della tavolozza, il punto è trasparente
  scritta(x, y, righe, tavolozza) {
    righe.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') this.punto(x + i, y + j, tavolozza[ch]); }));
  }
  contorno(c) {
    const prima = this.px.slice(), pieno = (x, y) => x >= 0 && y >= 0 && x < this.l && y < this.a && prima[y * this.l + x];
    for (let y = 0; y < this.a; y++) for (let x = 0; x < this.l; x++)
      if (!pieno(x, y) && (pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1))) this.punto(x, y, c);
  }
  incolla(t, dx = 0, dy = 0) {
    for (let y = 0; y < t.a; y++) for (let x = 0; x < t.l; x++) { const c = t.px[y * t.l + x]; if (c) this.punto(x + dx, y + dy, c); }
  }
  // Un pezzo del corpo con il suo contorno scuro, così si stacca da quello che copre
  pezzo(contorno, disegna) {
    const t = new Tela(this.l, this.a);
    disegna(t);
    if (contorno) t.contorno(contorno);
    this.incolla(t);
  }
  ruotata(gradi, cx, cy, dx = 0, dy = 0) {
    const t = new Tela(this.l, this.a), r = gradi * Math.PI / 180, co = Math.cos(r), se = Math.sin(r);
    for (let y = 0; y < this.a; y++) for (let x = 0; x < this.l; x++) {
      const u = x - cx - dx, v = y - cy - dy;
      const c = this.leggi(Math.round(cx + u * co + v * se), Math.round(cy - u * se + v * co));
      if (c) t.punto(x, y, c);
    }
    return t;
  }

  png() {
    const righe = Buffer.alloc((this.l * 4 + 1) * this.a);
    this.px.forEach((c, i) => {
      if (!c) return;
      const o = Math.floor(i / this.l) * (this.l * 4 + 1) + 1 + (i % this.l) * 4;
      righe.writeUInt32BE(parseInt(c.slice(1), 16) * 256 + 255, o);
    });
    const blocco = (tipo, dati) => {
      const b = Buffer.alloc(dati.length + 12);
      b.writeUInt32BE(dati.length, 0); b.write(tipo, 4, 'latin1'); dati.copy(b, 8);
      b.writeUInt32BE(crc(b.subarray(4, dati.length + 8)), dati.length + 8);
      return b;
    };
    const testa = Buffer.alloc(13);
    testa.writeUInt32BE(this.l, 0); testa.writeUInt32BE(this.a, 4); testa[8] = 8; testa[9] = 6;
    return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), blocco('IHDR', testa), blocco('IDAT', zlib.deflateSync(righe, { level: 9 })), blocco('IEND', Buffer.alloc(0))]);
  }
}

function crc(b) {
  let c = ~0;
  for (const n of b) { c ^= n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; }
  return ~c >>> 0;
}

module.exports = Object.assign(Tela, { crc });
