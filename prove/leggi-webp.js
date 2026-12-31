// Legge i WebP che scrive grafica/strumenti/webp.js, per controllarli senza un browser. È scritto a parte apposta, seguendo il formato, e si ferma davanti a ciò che non si usa.
// { l, a, px }: come apri() in avvio.js, un numero per pixel nell'ordine rosso, verde, blu, opacità
const assert = require('node:assert/strict');
// Le 120 distanze brevi, un byte l'una: quante righe sopra nei quattro bit alti, 8 meno le colonne in quelli bassi
const PIANO = [0x18, 0x07, 0x17, 0x19, 0x28, 0x06, 0x27, 0x29, 0x16, 0x1a, 0x26, 0x2a, 0x38, 0x05, 0x37, 0x39, 0x15, 0x1b, 0x36, 0x3a, 0x25, 0x2b, 0x48, 0x04, 0x47, 0x49, 0x14, 0x1c, 0x35, 0x3b, 0x46, 0x4a, 0x24, 0x2c, 0x58, 0x45, 0x4b, 0x34, 0x3c, 0x03,
  0x57, 0x59, 0x13, 0x1d, 0x56, 0x5a, 0x23, 0x2d, 0x44, 0x4c, 0x55, 0x5b, 0x33, 0x3d, 0x68, 0x02, 0x67, 0x69, 0x12, 0x1e, 0x66, 0x6a, 0x22, 0x2e, 0x54, 0x5c, 0x43, 0x4d, 0x65, 0x6b, 0x32, 0x3e, 0x78, 0x01, 0x77, 0x79, 0x53, 0x5d, 0x11, 0x1f,
  0x64, 0x6c, 0x42, 0x4e, 0x76, 0x7a, 0x21, 0x2f, 0x75, 0x7b, 0x31, 0x3f, 0x63, 0x6d, 0x52, 0x5e, 0x00, 0x74, 0x7c, 0x41, 0x4f, 0x10, 0x20, 0x62, 0x6e, 0x30, 0x73, 0x7d, 0x51, 0x5f, 0x40, 0x72, 0x7e, 0x61, 0x6f, 0x50, 0x71, 0x7f, 0x60, 0x70];

module.exports = function leggi(b) {
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), 'RIFFWEBPVP8L');
  assert.equal(b.readUInt32LE(4), b.length - 8);
  const dati = b.subarray(20, 20 + b.readUInt32LE(16));
  let o = 0;
  const bit = n => { let v = 0; for (let i = 0; i < n; i++, o++) v |= (dati[o >> 3] >> (o & 7) & 1) << i; return v; };
  assert.equal(bit(8), 0x2f);
  const l = bit(14) + 1, a = bit(14) + 1;
  bit(1); assert.equal(bit(3), 0);

  function albero(lunghe) {                   // da quanti bit ha ogni simbolo a come si legge il prossimo
    const usati = lunghe.map((n, s) => [n, s]).filter(([n]) => n).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    if (usati.length === 1) return () => usati[0][1];
    const primo = [], simboli = usati.map(([, s]) => s);
    let codice = 0, fatti = 0;
    for (let n = 1; n < 16; n++) { const quanti = usati.filter(u => u[0] === n).length; primo[n] = [codice, quanti, fatti]; codice = codice + quanti << 1; fatti += quanti; }
    assert.equal(codice, 2 ** 16, 'un codice completo');
    return () => { for (let n = 1, c = 0; n < 16; n++) { c = c << 1 | dati[o >> 3] >> (o & 7) & 1; o++; const [da, quanti, posto] = primo[n]; if (c - da < quanti) return simboli[posto + c - da]; } assert.fail('codice sconosciuto'); };
  }
  function codice(quanti) {
    if (bit(1)) { const due = bit(1), s = [bit(bit(1) ? 8 : 1)]; if (due) s.push(bit(8)); return albero(Array.from({ length: quanti }, (_, i) => +s.includes(i))); }
    const corte = Array(19).fill(0), n = 4 + bit(4);
    for (const s of [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].slice(0, n)) corte[s] = bit(3);
    let restano = bit(1) ? 2 + bit(2 + 2 * bit(3)) : quanti, prima = 8;
    const prossima = albero(corte), lunghe = [];
    while (lunghe.length < quanti && restano--) {
      const s = prossima();
      if (s < 16) { lunghe.push(s); if (s) prima = s; } else for (let k = s === 16 ? 3 + bit(2) : s === 17 ? 3 + bit(3) : 11 + bit(7); k--;) lunghe.push(s === 16 ? prima : 0);
    }
    assert.ok(lunghe.length <= quanti);
    return albero([...lunghe, ...Array(quanti - lunghe.length).fill(0)]);
  }
  const valore = s => { if (s < 4) return s + 1; const n = s - 2 >> 1; return (2 + (s & 1)) * 2 ** n + bit(n) + 1; };
  function immagine(largo, alto, principale) {                                  // [verde, rosso, blu, opacità]
    assert.equal(bit(1), 0, 'senza memoria dei colori');
    if (principale) assert.equal(bit(1), 0, 'un codice solo');
    const [verde, ...altri] = [280, 256, 256, 256].map(codice), dista = codice(40), n = largo * alto, v = [0, 1, 2, 3].map(() => new Uint8Array(n));
    for (let i = 0; i < n;) {
      const s = verde();
      if (s < 256) { v[0][i] = s; altri.forEach((f, k) => { v[k + 1][i] = f(); }); i++; continue; }
      const lunga = valore(s - 256), d = valore(dista()), p = PIANO[d - 1], da = d > 120 ? d - 120 : Math.max(1, (p >> 4) * largo + 8 - (p & 15));
      assert.ok(da <= i && i + lunga <= n);
      for (let k = 0; k < lunga; k++, i++) for (const c of v) c[i] = c[i - da];
    }
    return v;
  }
  assert.deepEqual([bit(1), bit(2)], [1, 3], 'a tavolozza');
  const quanti = bit(8) + 1, [verde, rosso, blu, opaco] = immagine(quanti, 1), colori = [];
  for (let i = 0; i < quanti; i++) { if (i) for (const c of [verde, rosso, blu, opaco]) c[i] += c[i - 1]; colori.push((rosso[i] << 24 | verde[i] << 16 | blu[i] << 8 | opaco[i]) >>> 0); }
  assert.equal(bit(1), 0);
  const insieme = quanti <= 2 ? 3 : quanti <= 4 ? 2 : quanti <= 16 ? 1 : 0, largo = Math.ceil(l / 2 ** insieme), n = 8 >> insieme, [v] = immagine(largo, a, true), px = new Uint32Array(l * a);
  for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { const c = colori[v[y * largo + (x >> insieme)] >> (x & (1 << insieme) - 1) * n & (1 << n) - 1]; assert.notEqual(c, undefined); px[y * l + x] = c; }
  assert.ok(o <= dati.length * 8);
  return { l, a, px };
};
