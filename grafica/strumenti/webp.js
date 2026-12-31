// Scrive un disegno in WebP senza perdite (VP8L): stessi identici pixel, un quarto in meno di un PNG a tavolozza. Nessuna libreria da installare.
// Il formato è qui: https://developers.google.com/speed/webp/docs/webp_lossless_bitstream_specification
// Se ne usa solo ciò che serve a disegni a tinte piatte: la tavolozza, con più pixel in un byte quando i colori sono pochi, e le ripetizioni. Queste possono venire anche dalle righe sopra
const LETTERE = 256, LUNGHEZZE = 24, DISTANZE = 40, LUNGA = 4096, LONTANO = 2 ** 20 - 120;

// Le 120 distanze che costano meno: [quanto a sinistra, quante righe sopra], nell'ordine del formato
const VICINE = ('0,1 1,0 1,1 -1,1 0,2 2,0 1,2 -1,2 2,1 -2,1 2,2 -2,2 0,3 3,0 1,3 -1,3 3,1 -3,1 2,3 -2,3 3,2 -3,2 0,4 4,0 1,4 -1,4 4,1 -4,1 3,3 -3,3 2,4 -2,4 4,2 -4,2 0,5 3,4 -3,4 4,3 -4,3 5,0 1,5 -1,5 5,1 -5,1 2,5 -2,5 ' +
  '5,2 -5,2 4,4 -4,4 3,5 -3,5 5,3 -5,3 0,6 6,0 1,6 -1,6 6,1 -6,1 2,6 -2,6 6,2 -6,2 4,5 -4,5 5,4 -5,4 3,6 -3,6 6,3 -6,3 0,7 7,0 1,7 -1,7 5,5 -5,5 7,1 -7,1 4,6 -4,6 6,4 -6,4 2,7 -2,7 7,2 -7,2 3,7 -3,7 7,3 -7,3 5,6 -5,6 ' +
  '6,5 -6,5 8,0 4,7 -4,7 7,4 -7,4 8,1 8,2 6,6 -6,6 8,3 5,7 -5,7 7,5 -7,5 8,4 6,7 -6,7 7,6 -7,6 8,5 7,7 -7,7 8,6 8,7').split(' ').map(c => c.split(',').map(Number));

// I bit si mettono in fila dal più basso
class Fila {
  constructor() { this.b = Buffer.alloc(1 << 16); this.n = 0; this.resto = 0; this.quanti = 0; }
  metti(valore, bit) {
    this.resto += valore * 2 ** this.quanti; this.quanti += bit;
    while (this.quanti >= 8) {
      if (this.n === this.b.length) this.b = Buffer.concat([this.b, Buffer.alloc(this.b.length)]);
      this.b[this.n++] = this.resto % 256; this.resto = Math.floor(this.resto / 256); this.quanti -= 8;
    }
  }
  fine() { if (this.quanti) this.metti(0, 8 - this.quanti); return this.b.subarray(0, this.n); }
}

// Lunghezze e distanze: un simbolo che dice la grandezza, e i bit che mancano
const simbolo = v => { if (v <= 4) return v - 1; const d = v - 1, h = 31 - Math.clz32(d); return 2 * h + (d >> (h - 1) & 1); };
const avanzo = s => s < 4 ? 0 : (s >> 1) - 1;
const SIMBOLI = Uint8Array.from({ length: LUNGA + 1 }, (_, v) => v && simbolo(v));
const TAPPE = Array.from({ length: LUNGA }, (_, i) => i + 1).filter(v => v === LUNGA || SIMBOLI[v] !== SIMBOLI[v + 1]);     // la lunghezza più grande che costa così

// Codici di Huffman: quanti bit per ogni simbolo, al massimo tanti così. Chi compare meno si conta un po' di più finché ci si sta
function lunghezze(conti, massimo) {
  const usati = [...conti.keys()].filter(s => conti[s]), bit = new Uint8Array(conti.length);
  if (usati.length === 1) { bit[usati[0]] = 1; return bit; }
  for (let minimo = 1; usati.length; minimo *= 2) {
    const foglie = usati.map(s => ({ s, n: Math.max(conti[s], minimo) })).sort((a, b) => a.n - b.n || a.s - b.s), nodi = [];
    let f = 0, d = 0;
    const primo = () => d >= nodi.length || (f < foglie.length && foglie[f].n <= nodi[d].n) ? foglie[f++] : nodi[d++];
    while (foglie.length - f + nodi.length - d > 1) { const a = primo(), b = primo(); nodi.push({ n: a.n + b.n, a, b }); }
    let alto = 0;
    const scendi = (nodo, p) => { if (nodo.a) { scendi(nodo.a, p + 1); scendi(nodo.b, p + 1); } else { bit[nodo.s] = p; alto = Math.max(alto, p); } };
    scendi(nodi.at(-1), 0);
    if (alto <= massimo) break;
  }
  return bit;
}
// Dalle lunghezze ai codici, già girati perché la fila parte dal bit più basso
function codici(bit) {
  const v = new Uint16Array(bit.length);
  let c = 0;
  for (let n = 1; n < 16; n++, c *= 2) for (let s = 0; s < bit.length; s++) if (bit[s] === n) { let g = 0; for (let i = 0; i < n; i++) g |= (c >> i & 1) << (n - 1 - i); v[s] = g; c++; }
  return v;
}
const ORDINE = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
// Scrive un codice e restituisce come si scrive un suo simbolo
function scriviCodice(fila, conti) {
  const usati = [...conti.keys()].filter(s => conti[s]);
  if (usati.length <= 2 && usati.every(s => s < 256)) {                          // uno o due simboli: si dicono e basta
    const [a = 0, b] = usati;
    fila.metti(1, 1); fila.metti(b === undefined ? 0 : 1, 1); fila.metti(a > 1 ? 1 : 0, 1); fila.metti(a, a > 1 ? 8 : 1);
    if (b !== undefined) fila.metti(b, 8);
    return b === undefined ? () => {} : s => fila.metti(s === b ? 1 : 0, 1);
  }
  const bit = lunghezze(conti, 15), passi = [];
  let ultimo = 8, fine = bit.length;
  while (!bit[fine - 1]) fine--;
  for (let i = 0, n; i < fine; i += n) {      // le lunghezze ripetute si accorciano: 16 ripete l'ultima, 17 e 18 sono zeri
    for (n = 1; i + n < fine && bit[i + n] === bit[i];) n++;
    if (!bit[i]) { if (n >= 11) { n = Math.min(n, 138); passi.push([18, n - 11, 7]); } else if (n >= 3) passi.push([17, n - 3, 3]); else { n = 1; passi.push([0]); } }
    else if (bit[i] === ultimo && n >= 3) { n = Math.min(n, 6); passi.push([16, n - 3, 2]); }
    else { n = 1; passi.push([ultimo = bit[i]]); }
  }
  const quanti = new Uint32Array(19);
  for (const [s] of passi) quanti[s]++;
  const corti = lunghezze(quanti, 7), loro = codici(corti), soli = [...quanti].filter(Boolean).length === 1;
  let n = 19;
  while (n > 4 && !corti[ORDINE[n - 1]]) n--;
  fila.metti(0, 1); fila.metti(n - 4, 4);
  for (let i = 0; i < n; i++) fila.metti(corti[ORDINE[i]], 3);
  if (fine < bit.length) { const v = passi.length - 2, l = Math.max(1, Math.ceil((32 - Math.clz32(v)) / 2)); fila.metti(1, 1); fila.metti(l - 1, 3); fila.metti(v, l * 2); }
  else fila.metti(0, 1);
  for (const [s, v, b] of passi) { if (!soli) fila.metti(loro[s], corti[s]); if (b) fila.metti(v, b); }
  const v = codici(bit), solo = usati.length === 1;
  return s => { if (!solo) fila.metti(v[s], bit[s]); };
}

// Le ripetizioni possibili da ogni punto: per ognuna quanto è lunga e quanto è lontana. Poche, ma dalla più comoda alla più lunga
const SCELTE = 8, TENTATIVI = 64, BASTA = 128, segno = (v, i) => (v[i] * 40503 ^ v[i + 1] * 271 ^ v[i + 2] * 9973) & 0xffff;
function ripetizioni(v, corte) {
  const n = v.length, lunghe = new Uint16Array(n * SCELTE), lontane = new Uint32Array(n * SCELTE), testa = new Int32Array(1 << 16).fill(-1), prima = new Int32Array(n);
  const uguali = (i, d, tetto) => { let k = 0; while (k < tetto && v[i + k] === v[i + k - d]) k++; return k; };
  for (let i = 0; i < n; i++) {
    const tetto = Math.min(LUNGA, n - i), qui = i * SCELTE;
    let quante = 0, meglio = 0;
    const prova = d => {
      if (meglio && (meglio >= tetto || v[i + meglio] !== v[i + meglio - d])) return;
      const k = uguali(i, d, tetto);
      if (k <= meglio) return;
      if (quante === SCELTE) quante--;        // l'ultima è sempre la più lunga
      lunghe[qui + quante] = meglio = k; lontane[qui + quante++] = d;
    };
    let j = -1;
    if (i) while (j + 1 < SCELTE && lunghe[qui - SCELTE + j + 1]) j++;
    if (j >= 0 && lunghe[qui - SCELTE + j] > BASTA) for (let k = 0; k <= j; k++) {      // dentro a una ripetizione lunga: sono le stesse, più corte di uno
      if (lunghe[qui - SCELTE + k] > 1) { lunghe[qui + quante] = lunghe[qui - SCELTE + k] - 1; lontane[qui + quante++] = lontane[qui - SCELTE + k]; }
    }
    else if (i) {
      for (const d of corte) if (d <= i) prova(d);
      if (i + 2 < n) for (let p = testa[segno(v, i)], volte = TENTATIVI; p >= 0 && volte-- && i - p <= LONTANO && meglio < tetto && meglio <= BASTA; p = prima[p]) prova(i - p);
    }
    if (i + 2 < n) { const h = segno(v, i); prima[i] = testa[h]; testa[h] = i; }
  }
  return { lunghe, lontane };
}

// I valori di un'immagine, uno per pixel: lettere e ripetizioni che insieme costano meno. A ogni giro i costi sono quelli veri del giro prima
function scegli(v, largo) {
  const n = v.length, codice = new Map(), corte = [];
  VICINE.forEach(([x, y], i) => { const d = Math.max(1, x + y * largo); if (!codice.has(d)) { codice.set(d, i + 1); corte.push(d); } });
  const dista = d => codice.get(d) ?? d + 120, { lunghe, lontane } = ripetizioni(v, corte.slice(0, 24));
  const simboli = new Uint8Array(lontane.length);
  for (let i = 0; i < lontane.length; i++) if (lunghe[i]) simboli[i] = simbolo(dista(lontane[i]));
  let passi = null, cv = new Float64Array(LETTERE + LUNGHEZZE).fill(6), cd = new Float64Array(DISTANZE).fill(5);
  for (let giro = 0; giro < 4; giro++) {
    const costo = new Float64Array(n + 1).fill(Infinity), da = new Int32Array(n + 1), quale = new Uint8Array(n + 1);
    const perLunga = Float64Array.from({ length: LUNGA + 1 }, (_, k) => k && cv[LETTERE + SIMBOLI[k]] + avanzo(SIMBOLI[k]));
    costo[0] = 0;
    for (let i = 0; i < n; i++) {
      const c = costo[i], una = c + cv[v[i]];
      if (una < costo[i + 1]) { costo[i + 1] = una; da[i + 1] = i; quale[i + 1] = 0; }
      for (let j = 0; j < SCELTE; j++) {
        const q = i * SCELTE + j, lunga = lunghe[q];
        if (!lunga) break;
        const base = c + cd[simboli[q]] + avanzo(simboli[q]), arriva = k => { const t = base + perLunga[k]; if (t < costo[i + k]) { costo[i + k] = t; da[i + k] = i; quale[i + k] = j + 1; } };
        for (let t = 0; TAPPE[t] < lunga; t++) arriva(TAPPE[t]);
        arriva(lunga);
      }
    }
    passi = [];
    for (let i = n; i > 0; i = da[i]) passi.push(quale[i] ? [da[i], i - da[i], dista(lontane[da[i] * SCELTE + quale[i] - 1])] : [da[i], 0, 0]);
    passi.reverse();
    const [a, b] = conta(v, passi), costi = conti => { const tutti = conti.reduce((x, y) => x + y, 0) || 1; return Float64Array.from(conti, x => Math.min(16, Math.log2(tutti / (x || 0.3)))); };
    cv = costi(a); cd = costi(b);
  }
  return passi;
}
function conta(v, passi) {
  const a = new Uint32Array(LETTERE + LUNGHEZZE), b = new Uint32Array(DISTANZE);
  for (const [i, lunga, dista] of passi) if (lunga) { a[LETTERE + SIMBOLI[lunga]]++; b[simbolo(dista)]++; } else a[v[i]]++;
  return [a, b];
}
// verde: un valore per pixel. altri: rosso, blu e opacità, se non sono sempre uguali
function immagine(fila, verde, largo, altri, principale) {
  fila.metti(0, 1);                           // niente memoria dei colori: c'è la tavolozza
  if (principale) fila.metti(0, 1);           // un codice solo per tutta l'immagine
  const passi = altri ? [...verde.keys()].map(i => [i, 0, 0]) : scegli(verde, largo), [a, b] = conta(verde, passi);
  const lettera = scriviCodice(fila, a);
  const resto = [0, 1, 2].map(k => { const c = new Uint32Array(256); if (altri) for (const x of altri[k]) c[x]++; else c[k === 2 ? 255 : 0] = 1; return scriviCodice(fila, c); });
  const distanza = scriviCodice(fila, b), extra = v => { const s = simbolo(v), n = avanzo(s); if (n) fila.metti((v - 1) & (1 << n) - 1, n); };
  for (const [i, lunga, dista] of passi) {
    if (!lunga) { lettera(verde[i]); if (altri) resto.forEach((r, k) => r(altri[k][i])); continue; }
    lettera(LETTERE + SIMBOLI[lunga]); extra(lunga); distanza(simbolo(dista)); extra(dista);
  }
}

// { l, a, px } come in png.js. Niente (null) se i colori sono più di 256
function scrivi({ l, a, px }) {
  const posto = new Map();
  for (const c of px) if (!posto.has(c)) { if (posto.size === 256) return null; posto.set(c, 0); }
  const colori = [...posto.keys()].sort((c, d) => c - d);
  colori.forEach((c, i) => posto.set(c, i));
  const fila = new Fila(), dentro = colori.length <= 2 ? 3 : colori.length <= 4 ? 2 : colori.length <= 16 ? 1 : 0, largo = Math.ceil(l / 2 ** dentro), bit = 8 >> dentro, v = new Uint8Array(largo * a);
  for (let y = 0, i = 0; y < a; y++) for (let x = 0; x < l; x++, i++) v[y * largo + (x >> dentro)] |= posto.get(px[i]) << (x & (1 << dentro) - 1) * bit;
  fila.metti(0x2f, 8); fila.metti(l - 1, 14); fila.metti(a - 1, 14); fila.metti(colori.some(c => c >>> 24 !== 255) ? 1 : 0, 1); fila.metti(0, 3);
  fila.metti(1, 1); fila.metti(3, 2); fila.metti(colori.length - 1, 8);           // la tavolozza: ogni colore è la differenza da quello prima
  const parte = spazio => Uint8Array.from(colori, (c, i) => (c >>> spazio) - (i ? colori[i - 1] >>> spazio : 0));
  immagine(fila, parte(8), colori.length, [parte(0), parte(16), parte(24)]);
  fila.metti(0, 1);
  immagine(fila, v, largo, null, true);
  const dati = fila.fine(), pari = dati.length + (dati.length & 1), b = Buffer.alloc(20 + pari);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(12 + pari, 4); b.write('WEBPVP8L', 8, 'latin1'); b.writeUInt32LE(dati.length, 16); dati.copy(b, 20);
  return b;
}

module.exports = { scrivi };
