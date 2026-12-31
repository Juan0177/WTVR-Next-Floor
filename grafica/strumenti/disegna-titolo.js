// Disegna in grafica/segnaposto/ i pezzi della schermata del titolo. Uso: node grafica/strumenti/disegna-titolo.js, poi genera.js
// La torre è fatta di piani uguali messi uno sull'altro: così arriva sempre oltre il bordo dello schermo.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js'), { incupisci } = require('./tinte.js');
const salva = (nome, tela) => fs.writeFileSync(path.join(__dirname, '../segnaposto', `titolo-${nome}.png`), incupisci('titolo-' + nome, tela).png());
const NERO = '#14111c';
let seme = 7;
const caso = n => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return (seme >> 8) % n; };

/* --- Torre ------------------------------------------------------------- */
const SASSI = ['#5b6086', '#545979', '#656a92'], FUGA = '#3a3e5c', ORLO = '#7b81aa', LUCE = '#a3a9cc', OMBRA = '#444866';
function muro(t, x, y, l, a) {
  t.rett(x, y, l, a, FUGA);
  for (let r = 0; r * 8 < a; r++)
    for (let c = -1; c * 15 < l; c++) {
      const da = Math.max(x, x + c * 15 + (r % 2) * 7), fino = Math.min(x + l, x + c * 15 + (r % 2) * 7 + 14), sotto = Math.min(7, a - r * 8);
      if (fino <= da) continue;
      t.rett(da, y + r * 8, fino - da, sotto, SASSI[caso(3)]);
      if (caso(4) === 0) t.rett(da + 1, y + r * 8 + 1, Math.min(5, fino - da), 1, ORLO);
    }
}
function cornicione(t, x, y, l) { t.rett(x, y, l, 9, ORLO); t.rett(x, y, l, 2, LUCE); t.rett(x, y + 7, l, 2, OMBRA); }
function spigoli(t, x, y, l, a) { t.rett(x, y, 7, a, OMBRA); t.rett(x + l - 5, y, 5, a, LUCE); t.rett(x - 1, y, 1, a, NERO); t.rett(x + l, y, 1, a, NERO); }

// Un piano: 112x56, si ripete senza stacchi. Le finestre sono spente; quelle accese sono un'immagine a parte
const piano = new Tela(112, 56);
muro(piano, 6, 0, 100, 56);
spigoli(piano, 6, 0, 100, 56);
piano.pezzo(NERO, q => cornicione(q, 1, 46, 110));
for (const x of [32, 68]) {
  piano.pezzo(NERO, q => q.rett(x, 14, 12, 20, '#262a45'));
  piano.rett(x + 5, 14, 2, 20, NERO); piano.rett(x, 23, 12, 1, NERO);
  piano.rett(x - 2, 36, 16, 2, LUCE);
}
salva('piano', piano);

const finestra = new Tela(12, 20);
finestra.rett(0, 0, 12, 20, '#ffb347'); finestra.rett(0, 0, 12, 4, '#ffe08a');
finestra.rett(5, 0, 2, 20, NERO); finestra.rett(0, 9, 12, 1, NERO);
salva('finestra', finestra);

// Il piano terra, con la porta aperta e la luce che esce
const base = new Tela(140, 84), c = 70;
base.pezzo(NERO, q => { muro(q, 14, 0, 112, 84); q.rett(14, 0, 8, 84, OMBRA); q.rett(121, 0, 5, 84, LUCE); });
base.pezzo(NERO, q => q.rett(6, 74, 128, 10, '#4b4f6f'));
base.rett(7, 74, 126, 2, ORLO);
base.pezzo(NERO, q => { q.ellisse(c - 0.5, 48, 24, 25, ORLO); q.rett(c - 24, 48, 48, 36, ORLO); });
for (const [x, y] of [[-24, 60], [-24, 72], [18, 60], [18, 72]]) base.rett(c + x, y, 6, 1, OMBRA);
base.ellisse(c - 0.5, 49, 17, 18, '#ffb347'); base.rett(c - 17, 49, 34, 35, '#ffb347');
base.ellisse(c - 0.5, 52, 11, 12, '#ffe08a'); base.rett(c - 11, 52, 22, 32, '#ffe08a');
base.rett(c - 17, 78, 34, 2, '#8a5a3a'); base.rett(c - 14, 72, 28, 2, '#a8703f'); base.rett(c - 11, 67, 22, 2, '#c98a4a');   // le scale
base.ellisse(c - 0.5, 25, 5, 5, NERO); base.ellisse(c - 0.5, 25, 4, 4, '#e0482a'); base.ellisse(c - 0.5, 25, 2, 2, '#ffd27a');
salva('base', base);

/* --- Dietro alla torre --------------------------------------------------- */
const luna = new Tela(52, 52);
luna.ellisse(25.5, 25.5, 25, 25, '#f1ead2');
for (const [x, y, r] of [[17, 18, 5], [33, 30, 7], [20, 37, 3], [36, 14, 3]]) luna.ellisse(x, y, r, r, '#dccfab');
salva('luna', luna);

// Le strisce si ripetono in orizzontale: ciò che esce da un lato rientra dall'altro
const MONTI = '#262b52', NEVE = '#343a68';
const monti = new Tela(480, 110);
for (const [x, a, m] of [[40, 62, 70], [130, 92, 96], [235, 70, 80], [330, 104, 110], [430, 78, 84]])
  for (const k of [-480, 0, 480]) {
    monti.poligono([[x + k, 110 - a], [x + k + m, 111], [x + k - m, 111]], MONTI);
    monti.poligono([[x + k, 110 - a], [x + k + 16, 110 - a + 22], [x + k + 6, 110 - a + 17], [x + k - 2, 110 - a + 26], [x + k - 9, 110 - a + 14]], NEVE);
  }
monti.rett(0, 108, 480, 2, MONTI);
salva('monti', monti);

function bosco(nome, alto, passo, colore, chiaro) {
  const t = new Tela(320, alto);
  for (let i = 0; i * passo < 320; i++) {
    const x = i * passo + caso(5), h = Math.round(alto * (0.62 + caso(36) / 100)), m = Math.round(passo * 0.8);
    for (const k of [-320, 0, 320])
      for (const [su, l] of [[0, 0.5], [0.24, 0.75], [0.5, 1]]) {
        const y = alto - h + Math.round(h * su), g = Math.round(m * l);
        t.poligono([[x + k, y], [x + k + g, y + Math.round(h * 0.5)], [x + k - g, y + Math.round(h * 0.5)]], colore);
        t.linea(x + k - 1, y + 3, x + k - Math.round(g * 0.6), y + Math.round(h * 0.36), chiaro);
      }
  }
  t.rett(0, Math.round(alto * 0.6), 320, alto, colore);
  salva(nome, t);
}
bosco('bosco-lontano', 60, 20, '#1f3148', '#28405a');
bosco('bosco-vicino', 46, 27, '#1c3a3f', '#2a5250');

const nube = new Tela(120, 26);
for (const [x, y, rx, ry] of [[24, 18, 23, 7], [50, 13, 26, 12], [82, 16, 28, 9], [100, 19, 19, 6]]) nube.ellisse(x, y, rx, ry, '#3d4373');
for (const [x, y, rx, ry] of [[48, 9, 18, 6], [80, 13, 18, 4]]) nube.ellisse(x, y, rx, ry, '#4b5287');
salva('nube', nube);

/* --- Prato: il bordo in alto è mosso, il resto lo riempie il colore pieno ----- */
const prato = new Tela(320, 60), ERBA = '#2f5650', SCURA = '#274843', CHIARA = '#427063';
for (let x = 0; x < 320; x++) { const s = (x * 7 + (x >> 3) * 5) % 4; prato.rett(x, s, 1, 60 - s, ERBA); prato.punto(x, s, CHIARA); }
for (let i = 0; i < 46; i++) { const x = caso(314), y = 8 + caso(48); prato.punto(x, y, SCURA); prato.punto(x + 1, y + 1, SCURA); prato.punto(x + 2, y, SCURA); }
salva('prato', prato);

/* --- Ciò che cambia con i progressi --------------------------------------- */
// I piani della Fucina: mattoni scuri, fasce di ferro e bocche da cui si vede il fuoco. Stesse misure del piano normale
const fucina = new Tela(112, 56), MATTONI = ['#7a4a4c', '#6d4147', '#865553'];
fucina.rett(6, 0, 100, 56, '#43293a');
for (let r = 0; r < 9; r++) for (let k = -1; k < 11; k++) {
  const da = Math.max(6, 6 + k * 10 + (r % 2) * 5), fino = Math.min(106, 6 + k * 10 + (r % 2) * 5 + 9);
  if (fino > da) fucina.rett(da, r * 6, fino - da, 5, MATTONI[caso(3)]);
}
fucina.rett(6, 0, 7, 56, '#54333f'); fucina.rett(101, 0, 5, 56, '#c08a78'); fucina.rett(5, 0, 1, 56, NERO); fucina.rett(106, 0, 1, 56, NERO);
fucina.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#6a6e89'); q.rett(1, 46, 110, 2, '#9a9fbd'); q.rett(1, 53, 110, 2, '#4a4e68'); });
for (let x = 7; x < 110; x += 12) { fucina.rett(x, 49, 2, 2, '#c0c5db'); }
for (const x of [32, 68]) {
  fucina.pezzo(NERO, q => q.rett(x, 14, 12, 20, '#2f2233'));
  fucina.rett(x + 5, 14, 2, 20, NERO); fucina.rett(x, 23, 12, 1, NERO);
  fucina.rett(x - 2, 36, 16, 2, '#c08a78');
}
for (const x of [16, 88]) { fucina.pezzo(NERO, q => q.rett(x, 38, 9, 5, '#ff8a3c')); fucina.rett(x + 2, 39, 5, 2, '#ffd27a'); }
salva('piano-fucina', fucina);

// Si appende al piano del boss battuto
for (const [nome, stoffa, scura, segno] of [
  ['cripta', '#4f78c0', '#3a5a98', ['h.h.h', 'hhhhh', 'hhhhh', '.....', 'hhhhh']],
  ['fucina', '#c8503a', '#983a30', ['hhhhh', 'hhhhh', '..h..', '..h..', '..h..']],
  ['arena', '#c8862e', '#94601f', ['..h..', '.hhh.', 'hhhhh', '.hhh.', '.h.h.']],
  ['castello', '#4f9ab4', '#38748c', ['..h..', '.h.h.', 'h.h.h', '.h.h.', '..h..']],
  ['osservatorio', '#4a5cb0', '#33407c', ['.hhh.', 'hh...', 'h...h', 'hh...', '.hhh.']],
  ['teatro', '#a8283a', '#741a2c', ['hhhhh', 'h.h.h', 'hhhhh', 'h...h', '.hhh.']],
  ['tribunale', '#4a4460', '#2e2a3a', ['..h..', 'hhhhh', 'h.h.h', '..h..', '.hhh.']],
  ['giardino', '#4f9a4a', '#357038', ['h.h.h', '.hhh.', 'hhhhh', '.hhh.', 'h.h.h']],
  ['pozzo', '#4a7a9a', '#33587a', ['..h..', '.hhh.', 'hhhhh', 'hh.hh', '.hhh.']],
  ['casa', '#8a4a5a', '#5a2a3c', ['..h..', '.hhh.', 'hhhhh', '.h.h.', '.hhh.']],
  ['cima', '#6a3054', '#451e3a', ['h.h.h', 'hhhhh', '.h.h.', '.hhh.', 'hh.hh']],
  ['mezzanino', '#2c2a42', '#1a1828', ['.hhh.', '.h.h.', '.hhh.', '..h..', '..hh.']]]) {
  const s = new Tela(18, 32);
  s.pezzo(NERO, q => { q.poligono([[3, 4], [14, 4], [14, 29], [9, 24], [8, 24], [3, 29]], stoffa); q.rett(3, 4, 2, 23, scura); });
  s.pezzo(NERO, q => q.rett(1, 2, 16, 2, '#d8b484'));
  s.scritta(6, 11, segno, { h: '#ffe08a' });
  salva(`stendardo-${nome}`, s);
}

// Le case del borgo viste da davanti, in due versioni: buie e con la luce accesa. Il tetto ha i colori della mappa
const LARGA = 60, ALTA = 54;
for (const [nome, [tetto, riga, luce]] of Object.entries({ verde: ['#4c7050', '#3a5842', '#64906a'], blu: ['#41589a', '#324578', '#5a74bc'], rosso: ['#9a4440', '#783432', '#c0625a'] }))
  for (const accesa of [false, true]) {
    const t = new Tela(LARGA, ALTA), y = ALTA - 1, vetro = accesa ? '#ffc766' : '#262a45';
    t.pezzo(NERO, q => { q.rett(43, 4, 7, 16, '#6a6e89'); q.rett(43, 4, 7, 2, '#9a9fbd'); });
    t.pezzo(NERO, q => { q.rett(5, y - 22, 50, 22, '#8d8078'); for (const x of [5, 52, 22, 35]) q.rett(x, y - 22, 3, 22, '#5a4440'); q.rett(5, y - 3, 50, 3, '#5d617c'); });
    t.pezzo(NERO, q => {
      q.poligono([[11, y - 42], [48, y - 42], [57, y - 18], [2, y - 18]], tetto);
      for (let k = 5; k < 24; k += 5) { const s = Math.round(9 * k / 24); q.rett(11 - s, y - 42 + k, 38 + s * 2, 1, riga); for (let x = k % 2 ? 4 : 0; x < 38; x += 8) q.rett(11 + x, y - 46 + k, 1, 4, riga); }
      q.rett(11, y - 42, 38, 2, luce);
    });
    t.pezzo(NERO, q => { q.rett(26, y - 15, 8, 15, '#6e4630'); q.rett(26, y - 15, 8, 1, '#93683f'); });
    for (const x of [11, 41]) { t.pezzo(NERO, q => q.rett(x, y - 14, 9, 8, vetro)); if (accesa) t.rett(x, y - 14, 9, 2, '#fff0a8'); t.rett(x + 4, y - 14, 1, 8, NERO); }
    if (nome === 'rosso') t.pezzo(NERO, q => { q.rett(21, y - 32, 18, 10, '#a4774a'); q.rett(21, y - 32, 18, 1, '#cfa06a'); q.ellisse(29.5, y - 27, 3, 3, accesa ? '#ffd27a' : '#7d6a4c'); });
    salva(`casa-${nome}${accesa ? '-accesa' : ''}`, t);
  }

// Il grande albero, spoglio di luci e poi fiorito
for (const fiorito of [false, true]) {
  const t = new Tela(84, 84), m = 41.5, y = 83;
  t.pezzo(NERO, q => { q.poligono([[m - 8, y], [m - 5, y - 24], [m - 18, y - 40], [m - 12, y - 42], [m, y - 30], [m + 12, y - 44], [m + 18, y - 40], [m + 6, y - 22], [m + 9, y]], '#5c4038'); q.linea(m - 3, y - 4, m - 1, y - 26, '#7a5646', 2); });
  t.pezzo(NERO, q => { for (const [dx, dy, r] of [[-22, -46, 15], [22, -48, 16], [0, -60, 21], [-13, -56, 17], [14, -62, 16]]) q.ellisse(m + dx, y + dy, r, r * 0.8, '#2f6258'); });
  for (const [dx, dy, r] of [[-24, -52, 8], [20, -55, 9], [-4, -69, 11]]) t.ellisse(m + dx, y + dy, r, r * 0.5, '#437d6e');
  if (fiorito) for (const [dx, dy] of [[-27, -44], [-17, -58], [-8, -47], [2, -67], [9, -52], [19, -62], [27, -46], [-3, -57]]) { t.ellisse(m + dx, y + dy, 3, 3, '#7a5fe0'); t.ellisse(m + dx, y + dy, 2, 2, '#c4b4ff'); t.punto(m + dx, y + dy - 1, '#ffffff'); }
  salva(fiorito ? 'albero-fiorito' : 'albero', t);
}

const lampione = new Tela(14, 38);
lampione.pezzo(NERO, q => { q.rett(6, 13, 2, 23, '#4a4e68'); q.rett(4, 35, 6, 2, '#4a4e68'); q.rett(3, 4, 8, 9, '#ffd27a'); q.rett(2, 2, 10, 2, '#4a4e68'); });
lampione.rett(5, 6, 4, 5, '#fff6c8');
salva('lampione', lampione);

// I piani dell'Arena: pietra color sabbia, un arco per finestra e le bandierine
const arena = new Tela(112, 56), CALCE = ['#c9a57c', '#bf9b74', '#d3b088'];
arena.rett(6, 0, 100, 56, '#86654c');
for (let r = 0; r < 7; r++) for (let k = -1; k < 8; k++) {
  const da = Math.max(6, 6 + k * 15 + (r % 2) * 7), fino = Math.min(106, 6 + k * 15 + (r % 2) * 7 + 14);
  if (fino > da) arena.rett(da, r * 8, fino - da, 7, CALCE[caso(3)]);
}
arena.rett(6, 0, 7, 56, '#977455'); arena.rett(101, 0, 5, 56, '#efd6aa'); arena.rett(5, 0, 1, 56, NERO); arena.rett(106, 0, 1, 56, NERO);
arena.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#d8b88c'); q.rett(1, 46, 110, 2, '#f4dfb4'); q.rett(1, 53, 110, 2, '#a07c5a'); });
for (let x = 4, i = 0; x < 106; x += 9, i++) arena.poligono([[x, 48], [x + 7, 48], [x + 3, 52]], i % 2 ? '#b8383c' : '#3f7aa8');
for (const x of [32, 68]) {
  arena.pezzo(NERO, q => { q.ellisse(x + 5.5, 13, 9, 8, '#efd6aa'); q.rett(x - 3, 13, 18, 21, '#efd6aa'); });
  arena.pezzo(NERO, q => q.rett(x, 14, 12, 20, '#4a3440'));
  arena.rett(x + 5, 14, 2, 20, NERO); arena.rett(x, 23, 12, 1, NERO);
}
salva('piano-arena', arena);

/* --- Il paese vivo, dopo due regioni finite ------------------------------ */
// La locanda ha un piano in più delle altre case e sta dietro: spunta sopra ai tetti
{
  const t = new Tela(60, 84), y = 83;
  t.pezzo(NERO, q => { q.rett(43, 4, 7, 16, '#6a6e89'); q.rett(43, 4, 7, 2, '#9a9fbd'); });
  t.pezzo(NERO, q => { q.rett(6, y - 54, 48, 54, '#a08c82'); for (const x of [6, 28, 51]) q.rett(x, y - 54, 3, 54, '#5a4440'); q.rett(6, y - 28, 48, 3, '#5a4440'); });
  t.pezzo(NERO, q => {
    q.poligono([[11, y - 74], [48, y - 74], [57, y - 50], [2, y - 50]], '#77508a');
    for (let k = 5; k < 24; k += 5) { const s = Math.round(9 * k / 24); q.rett(11 - s, y - 74 + k, 38 + s * 2, 1, '#5b3c6c'); for (let x = k % 2 ? 4 : 0; x < 38; x += 8) q.rett(11 + x, y - 78 + k, 1, 4, '#5b3c6c'); }
    q.rett(11, y - 74, 38, 2, '#9a6fae');
  });
  for (const Y of [y - 44, y - 18]) for (const x of [13, 37]) { t.pezzo(NERO, q => q.rett(x, Y, 11, 11, '#ffc766')); t.rett(x, Y, 11, 2, '#fff0a8'); t.rett(x + 5, Y, 1, 11, NERO); t.rett(x, Y + 5, 11, 1, NERO); }
  salva('locanda', t);
}
// I turisti guardano la torre: piccoli, perché stanno più lontano dei protagonisti
for (const [n, [capelli, veste, calzoni, cappello]] of [['#6e4630', '#4f8fa8', '#4a4e68', '#e0c890'], ['#d8a850', '#c8605a', '#5a4440', null], ['#3a2a30', '#8a9a4c', '#4a4058', '#b8553a']].entries()) {
  const t = new Tela(14, 22);
  t.pezzo(NERO, q => { q.rett(4, 17, 2, 4, calzoni); q.rett(8, 17, 2, 4, calzoni); q.rett(3, 10, 8, 7, veste); });
  t.pezzo(NERO, q => { q.rett(3, 3, 8, 7, '#e0a880'); q.rett(3, 3, 8, 2, capelli); q.rett(3, 3, 3, 5, capelli); });
  t.rett(8, 6, 1, 2, NERO);
  if (cappello) t.pezzo(NERO, q => { q.rett(4, 1, 6, 2, cappello); q.rett(2, 3, 10, 1, cappello); });
  if (n === 0) t.pezzo(NERO, q => { q.rett(9, 10, 4, 3, '#4a4e68'); q.punto(12, 11, '#c4e6f4'); });   // la macchina fotografica
  if (n === 1) t.pezzo(NERO, q => q.rett(1, 10, 3, 6, '#9c774f'));                                    // lo zaino
  salva(`turista-${n}`, t);
}

// I piani del Castello: lastre di vetro in una rete di piombo, e per finestra una vetrata a punta
{
  const t = new Tela(112, 56), LASTRE = ['#7fc0d4', '#92cede', '#a4dae6', '#74b2ca'], PIOMBO = '#3f6a84';
  t.rett(6, 0, 100, 56, PIOMBO);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) {
    const x = 6 + k * 13, l = Math.min(12, 106 - x), y = r * 14;
    if (l > 0) { t.rett(x, y, l, 13, LASTRE[caso(4)]); if (caso(3) === 0) t.linea(x + 2, y + 8, x + 6, y + 3, '#dff6fa'); }
  }
  t.rett(6, 0, 7, 56, '#4f8aa4'); t.rett(101, 0, 5, 56, '#d8f4f8'); t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#a8c4d4'); q.rett(1, 46, 110, 2, '#eafafc'); q.rett(1, 53, 110, 2, '#6a94ac'); });
  for (const x of [32, 68]) {
    t.pezzo(NERO, q => { q.poligono([[x - 3, 12], [x + 5.5, 2], [x + 14, 12], [x + 14, 36], [x - 3, 36]], '#eafafc'); });
    for (const [dx, c] of [[1, '#d86a7c'], [6, '#f0c45a']]) t.poligono([[x + dx, 12], [x + 5.5, 5], [x + dx + 4, 12]], c);
    t.pezzo(NERO, q => q.rett(x, 14, 12, 20, '#2c4a66'));
    t.rett(x + 5, 14, 2, 20, NERO); t.rett(x, 23, 12, 1, NERO);
  }
  salva('piano-castello', t);
}
// I piani dell'Osservatorio: pietra color miele, il fregio blu con le stelle e finestre tonde come lenti
{
  const t = new Tela(112, 56), MIELE = ['#e8c48c', '#dcb47c', '#f2d4a0'];
  t.rett(6, 0, 100, 56, '#a87c5c');
  for (let r = 0; r < 7; r++) for (let k = -1; k < 8; k++) {
    const da = Math.max(6, 6 + k * 15 + (r % 2) * 7), fino = Math.min(106, 6 + k * 15 + (r % 2) * 7 + 14);
    if (fino > da) t.rett(da, r * 8, fino - da, 7, MIELE[caso(3)]);
  }
  t.rett(6, 0, 7, 56, '#b88c64'); t.rett(101, 0, 5, 56, '#fff0c8'); t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#4a5cb0'); q.rett(1, 46, 110, 2, '#f0c45a'); q.rett(1, 53, 110, 2, '#a87430'); });
  for (let x = 8; x < 106; x += 11) { t.punto(x, 50 + x % 3 - 1, '#fff0b0'); t.punto(x + 4, 51 - x % 2, '#8090dc'); }
  for (const x of [32, 68]) {
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 16, 10, 11, '#f0c45a'); q.rett(x - 4, 16, 20, 20, '#f0c45a'); });
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 16, 7, 7, '#33407c'); q.rett(x, 14, 12, 20, '#33407c'); });
    t.rett(x + 5, 10, 2, 24, NERO); t.rett(x, 23, 12, 1, NERO);
  }
  salva('piano-osservatorio', t);
}
// I piani del Teatro: intonaco crema, un sipario per finestra e la fila di lampadine sotto al cornicione
{
  const t = new Tela(112, 56), ROSSO = '#a8283a', SCURO = '#741a2c', ORO = '#f0c45a';
  t.rett(6, 0, 100, 56, '#f0d8b4');
  for (const [x, y] of [[20, 6], [54, 10], [88, 5], [22, 28], [56, 32], [90, 26]]) { t.rett(x, y, 5, 1, '#d8b88c'); t.rett(x + 2, y + 3, 4, 1, '#d8b88c'); }
  t.rett(6, 0, 7, 56, '#c89c74'); t.rett(101, 0, 5, 56, '#fff4dc'); t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, ROSSO); q.rett(1, 46, 110, 2, ORO); q.rett(1, 53, 110, 2, SCURO); });
  for (let x = 6; x < 108; x += 9) { t.rett(x, 50, 2, 2, '#fff6d0'); }
  for (const x of [32, 68]) {
    t.pezzo(NERO, q => { q.rett(x - 5, 6, 22, 31, ORO); q.ellisse(x + 5.5, 7, 8, 4, ORO); });
    t.pezzo(NERO, q => q.rett(x - 2, 10, 16, 25, '#3a2030'));
    t.poligono([[x - 2, 10], [x + 5, 10], [x + 1, 24], [x - 2, 34]], ROSSO); t.poligono([[x + 13, 10], [x + 6, 10], [x + 10, 24], [x + 13, 34]], ROSSO);
    t.linea(x, 11, x - 1, 28, SCURO); t.linea(x + 11, 11, x + 12, 28, SCURO); t.rett(x - 2, 10, 16, 2, SCURO);
  }
  salva('piano-teatro', t);
}
// I piani del Tribunale: pietra fredda, lesene bianche, finestre strette e alte e la trave di legno scuro con i fregi d'ottone
{
  const t = new Tela(112, 56), PIETRA = ['#98a4bc', '#a4b0c6', '#8e9ab2'], OTTONE = '#d8a848';
  t.rett(6, 0, 100, 56, '#6a7694');
  for (let r = 0; r < 7; r++) for (let k = -1; k < 6; k++) {
    const da = Math.max(6, 6 + k * 20 + (r % 2) * 10), fino = Math.min(106, 6 + k * 20 + (r % 2) * 10 + 19);
    if (fino > da) t.rett(da, r * 8, fino - da, 7, PIETRA[(k * 5 + r * 7 + 7) % 3]);
  }
  t.rett(6, 0, 7, 56, '#74809c'); t.rett(101, 0, 5, 56, '#ccd6e6'); t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  for (const x of [18, 51, 86]) { t.pezzo(NERO, q => { q.rett(x, 3, 9, 42, '#dce4f0'); q.rett(x, 3, 2, 42, '#ffffff'); q.rett(x + 6, 3, 3, 42, '#b0bcd0'); q.rett(x - 2, 1, 13, 4, OTTONE); }); t.rett(x - 2, 1, 13, 1, '#ffe8a8'); }
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#6a4236'); q.rett(1, 46, 110, 2, '#a87454'); q.rett(1, 53, 110, 2, '#3c2428'); });
  for (let x = 8; x < 106; x += 12) { t.rett(x, 50, 4, 1, OTTONE); t.rett(x + 1, 49, 2, 3, OTTONE); }
  for (const x of [32, 68]) {
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 9, 8, 7, '#dce4f0'); q.rett(x - 2, 9, 16, 28, '#dce4f0'); });
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 11, 5, 6, '#3a4666'); q.rett(x, 11, 12, 23, '#3a4666'); });
    t.rett(x + 5, 6, 2, 28, NERO); for (const y of [14, 23]) t.rett(x, y, 12, 1, NERO);
    t.rett(x - 3, 36, 18, 2, '#ffffff');
  }
  salva('piano-tribunale', t);
}
// I piani del Giardino d'inverno: una serra di ferro bianco, metà estate e metà gelo, con la crepa nel mezzo
{
  const t = new Tela(112, 56), FERRO = '#f6ecd8', FREDDO = '#e4ecfa';
  t.rett(6, 0, 50, 56, '#f8c878'); t.rett(56, 0, 50, 56, '#9cc4e4');
  for (const [x, c] of [[14, '#fff0c0'], [40, '#fff0c0'], [64, '#d4e8f8'], [88, '#d4e8f8']]) t.poligono([[x + 5, 0], [x + 9, 0], [x + 1, 46], [x - 3, 46]], c);
  for (const [x, r] of [[14, 6], [24, 8], [48, 7]]) { t.ellisse(x, 44, r, r + 2, '#5a8a40'); t.ellisse(x - 1, 41, r - 3, r - 2, '#86b04c'); }
  for (const [x, y, c] of [[12, 40, '#ff8468'], [23, 38, '#ffffff'], [28, 42, '#ffd24a'], [47, 40, '#ff8468']]) t.rett(x, y, 2, 2, c);
  for (const x of [64, 84, 97]) { t.poligono([[x, 22], [x + 7, 44], [x - 7, 44]], '#5c86ae'); t.poligono([[x, 22], [x + 3, 31], [x - 3, 31]], '#ffffff'); }
  t.poligono([[56, 46], [56, 42], [72, 39], [90, 43], [106, 38], [106, 46]], '#ffffff');
  for (const [x, c] of [[6, '#d8c8a8'], [30, FERRO], [80, FREDDO], [101, '#ffffff']]) t.rett(x, 0, 5, 56, c);
  for (const y of [0, 14, 30]) { t.rett(6, y, 50, 2, FERRO); t.rett(56, y, 50, 2, FREDDO); }
  for (const [a, b, c] of [[11, 30, FERRO], [35, 55, FERRO], [57, 80, FREDDO], [85, 101, FREDDO]]) { t.linea(a, 2, b, 13, c); t.linea(b, 2, a, 13, c); }
  t.poligono([[54, 0], [58, 0], [55, 10], [59, 20], [54, 32], [58, 46], [54, 46], [51, 32], [56, 20], [52, 10]], NERO);
  t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#4f8a4a'); q.rett(1, 46, 110, 2, '#8ac46a'); q.rett(1, 53, 110, 2, '#335f38'); });
  t.rett(56, 46, 55, 3, '#ffffff'); for (const x of [60, 71, 79, 92, 103]) t.poligono([[x, 49], [x + 4, 49], [x + 2, 54]], '#d4e8f8');
  for (let x = 8; x < 54; x += 9) { t.rett(x, 50, 2, 2, x % 2 ? '#ffd24a' : '#ff8468'); }
  salva('piano-giardino', t);
}
// I piani del Pozzo: pietra bagnata con il muschio, un secchio tra due nicchie e, sotto, l'acqua con le monete
{
  const t = new Tela(112, 56), PIETRA = [['#7c9294', '#98aca8'], ['#6f8688', '#8aa09e'], ['#869c98', '#a4b8ae']], ACQUA = '#2f6480', ORO = '#ffd45a';
  t.rett(6, 0, 100, 56, '#465e64');
  for (let r = 0; r < 5; r++) for (let k = -1; k < 7; k++) {
    const da = Math.max(6, 6 + k * 18 + (r % 2) * 9), fino = Math.min(106, 6 + k * 18 + (r % 2) * 9 + 17);
    if (fino > da) { const [c, l] = PIETRA[(k * 5 + r * 7 + 7) % 3]; t.rett(da, r * 8, fino - da, 7, c); t.rett(da, r * 8, fino - da, 1, l); }
  }
  t.rett(6, 0, 6, 56, '#587276'); t.rett(102, 0, 4, 56, '#c4d4c4'); t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  for (const x of [32, 68]) {
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 9, 9, 8, '#b4c8bc'); q.rett(x - 3, 9, 18, 26, '#b4c8bc'); });
    t.pezzo(NERO, q => { q.ellisse(x + 5.5, 11, 5, 6, '#1c3440'); q.rett(x, 11, 12, 22, '#1c3440'); });
  }
  t.rett(6, 36, 100, 10, ACQUA); t.rett(6, 36, 100, 1, '#a8dcec');
  for (const [x, y, l] of [[10, 39, 9], [27, 42, 12], [48, 39, 8], [66, 43, 11], [84, 40, 14]]) t.rett(x, y, l, 1, '#5f9cb4');
  for (const [x, y] of [[16, 42], [24, 39], [42, 43], [60, 41], [78, 43], [97, 42]]) { t.rett(x, y, 3, 2, '#c48a2c'); t.rett(x, y, 2, 1, ORO); }
  for (const [x, l, a] of [[12, 9, 4], [24, 4, 7], [84, 14, 5], [90, 5, 9]]) { t.rett(x, 0, l, a, '#5f8c46'); t.rett(x + 1, a, l - 2, 1, '#3c6238'); t.rett(x, 0, l, 1, '#90bc58'); }
  t.rett(55, 0, 2, 17, '#d8bc7c');
  t.linea(56, 16, 51, 22, NERO); t.linea(56, 16, 61, 22, NERO);
  t.pezzo(NERO, q => { q.poligono([[50, 22], [62, 22], [60, 32], [52, 32]], '#8a5e3c'); q.poligono([[50, 22], [53, 22], [54, 32], [52, 32]], '#b48452'); q.rett(51, 24, 11, 1, '#8c98a4'); q.rett(52, 29, 9, 1, '#8c98a4'); });
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#4a7a9a'); q.rett(1, 46, 110, 2, '#8cc0d8'); q.rett(1, 53, 110, 2, '#2c5068'); });
  for (let x = 9; x < 106; x += 13) { t.rett(x, 49, 3, 3, ORO); t.rett(x + 2, 49, 1, 3, '#c48a2c'); }
  salva('piano-pozzo', t);
}
// Il piano di Casa: due facciate del borgo con le finestre accese, il lampione in mezzo e la tavola apparecchiata sotto
{
  const t = new Tela(112, 56), LUCE = '#ffcf5c', CHIARA = '#fff0a8', TRAVE = '#3c2c38';
  t.rett(6, 0, 100, 56, '#232a5c'); for (let y = 3; y < 14; y += 5) for (let x = 10 + y % 2 * 3; x < 106; x += 8) t.rett(x, y, 1, 1, '#c4ccf0');
  for (const [x, muro, scuro, tetto, tegola] of [[8, '#8a7a9c', '#645678', '#8a3c48', '#b05c60'], [62, '#6c84a0', '#4c6080', '#7a5038', '#9c6e50']]) {
    t.pezzo(NERO, q => { q.rett(x, 14, 42, 34, muro); q.rett(x, 14, 4, 34, scuro); q.poligono([[x - 2, 15], [x + 6, 4], [x + 36, 4], [x + 44, 15]], tetto); for (const y of [6, 10]) q.rett(x + 5, y, 32, 1, tegola); q.rett(x, 28, 42, 2, TRAVE); });
    for (const [a, b] of [[7, 17], [27, 17], [7, 32]]) { t.rett(x + a - 1, b - 1, 10, 11, TRAVE); t.rett(x + a, b, 8, 9, LUCE); t.rett(x + a, b, 8, 2, CHIARA); t.rett(x + a + 3, b, 2, 9, TRAVE); t.rett(x + a, b + 4, 8, 1, TRAVE); }
    t.pezzo(NERO, q => { q.rett(x + 26, 32, 10, 16, '#7a5240'); q.rett(x + 33, 40, 2, 2, '#ffd45a'); });
  }
  t.pezzo(NERO, q => { q.rett(55, 18, 2, 30, '#343c5c'); q.poligono([[53, 18], [51, 9], [61, 9], [59, 18]], LUCE); q.rett(55, 11, 2, 5, CHIARA); q.poligono([[50, 9], [56, 4], [62, 9]], '#343c5c'); });
  t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO); t.rett(6, 0, 3, 56, '#645678'); t.rett(103, 0, 3, 56, '#a898b8');
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#d4c8c4'); q.rett(1, 46, 110, 2, '#fbf4e4'); q.rett(1, 53, 110, 2, '#b0a4ac'); q.rett(1, 50, 110, 1, '#d8586c'); });
  for (let x = 9; x < 106; x += 13) { t.rett(x, 45, 6, 1, '#ffffff'); t.rett(x + 8, 42, 1, 4, '#fbf4e4'); t.rett(x + 8, 41, 1, 1, '#ffb347'); }
  salva('piano-casa', t);
}
// L'ultimo piano, quello della Torre: i merli, il mantello ai lati, due finestre accese come occhi e, sotto, un paio di stivali per ogni finestra
{
  const t = new Tela(112, 56), MANTO = '#7a2c4c', MANTOS = '#4e1a34', ORO = '#ffcf5c', PIETRA = [['#646c94', '#848cb4'], ['#5a628a', '#7880a8'], ['#6e769e', '#8e96be']];
  t.rett(6, 0, 100, 56, '#3c4268');
  for (let r = 0; r < 6; r++) for (let k = -1; k < 7; k++) { const da = Math.max(6, 6 + k * 18 + (r % 2) * 9), fino = Math.min(106, 6 + k * 18 + (r % 2) * 9 + 17); if (fino > da) { const [c, l] = PIETRA[(k * 5 + r * 7 + 7) % 3]; t.rett(da, r * 8, fino - da, 7, c); t.rett(da, r * 8, fino - da, 1, l); } }
  for (const [x, v] of [[32, 1], [68, -1]]) {       // gli occhi: finestre accese, con la palpebra di pietra che pende verso il centro
    t.pezzo(NERO, q => { q.rett(x - 3, 10, 18, 25, '#8e96be'); });
    t.rett(x - 1, 13, 14, 22, NERO); t.incolla(finestra, x, 14);       // allo stesso posto delle altre, perché titolo.js ci accende sopra le sue
    t.pezzo(NERO, q => q.poligono(v > 0 ? [[x - 5, 2], [x + 16, 9], [x + 16, 14], [x - 5, 7]] : [[x - 5, 9], [x + 16, 2], [x + 16, 7], [x - 5, 14]], '#5a628a'));
  }
  for (const [a, b, c, d] of [[6, 22, 14, 26], [106, 90, 98, 86]]) { t.pezzo(NERO, q => { q.poligono([[a, 0], [b, 0], [c, 24], [d - (a < 50 ? 6 : -6), 45], [a, 45]], MANTO); q.linea((a + b) / 2, 0, (a + c) / 2 + (a < 50 ? 1 : -1), 44, MANTOS, 3); }); }
  t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO);
  t.pezzo(NERO, q => { q.ellisse(55.5, 40, 5, 5, '#ffb347'); q.ellisse(54.5, 39, 2, 2, '#ffe89a'); });
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, '#787fa8'); q.rett(1, 46, 110, 2, '#a4acd4'); q.rett(1, 53, 110, 2, '#4c5278'); });
  for (let x = 6; x < 106; x += 14) t.rett(x, 50, 7, 2, '#3c4268');
  salva('piano-cima', t);
}
// Il Mezzanino: tra un piano e l'altro, più basso degli altri. Le finestre stanno sotto a una fila di ganci con chiavi e tagliandi, e in mezzo c'è una porticina
{
  const t = new Tela(112, 56), TAPPO = '#54766a', RIGA = '#48665c', LEGNO = '#7a5240', LEGNOL = '#a87a58', LEGNOS = '#4a3230', OTTONE = '#e0b050', CARTA = '#f0e6cc';
  t.rett(6, 0, 100, 56, TAPPO); for (let x = 12; x < 106; x += 12) t.rett(x, 0, 6, 46, RIGA);
  t.pezzo(NERO, q => { q.rett(5, 0, 102, 6, LEGNO); q.rett(5, 0, 102, 1, LEGNOL); q.rett(5, 5, 102, 1, LEGNOS); });
  t.incolla(finestra, 32, 14); t.incolla(finestra, 68, 14);          // allo stesso posto delle altre, perché titolo.js ci accende sopra le sue
  for (const x of [32, 68]) { t.rett(x - 2, 12, 16, 2, LEGNOL); t.rett(x - 2, 34, 16, 2, LEGNOL); t.rett(x - 2, 14, 2, 20, LEGNOS); t.rett(x + 12, 14, 2, 20, LEGNOL); }
  for (const [x, l] of [[12, 0], [19, 1], [26, 0], [50, 1], [56, 0], [62, 1], [86, 0], [93, 1], [100, 0]]) {
    t.rett(x, 6, 1, 4, OTTONE);
    if (l) { t.pezzo(NERO, q => q.rett(x - 2, 10, 5, 7, CARTA)); t.rett(x - 1, 13, 3, 1, '#b03440'); } else { t.pezzo(NERO, q => { q.rett(x - 2, 10, 4, 4, OTTONE); q.rett(x - 1, 14, 2, 7, OTTONE); q.rett(x + 1, 18, 2, 2, OTTONE); }); t.rett(x - 1, 11, 2, 2, NERO); }
  }
  t.pezzo(NERO, q => { q.rett(48, 26, 16, 21, LEGNO); q.rett(48, 26, 2, 21, LEGNOL); q.rett(46, 24, 20, 3, LEGNOL); q.rett(50, 32, 12, 1, LEGNOS); q.rett(50, 40, 12, 1, LEGNOS); }); t.rett(60, 36, 2, 2, OTTONE);
  t.rett(5, 0, 1, 56, NERO); t.rett(106, 0, 1, 56, NERO); t.rett(6, 6, 3, 40, '#3a544c'); t.rett(103, 6, 3, 40, '#7ca090');
  t.pezzo(NERO, q => { q.rett(1, 46, 110, 9, LEGNO); q.rett(1, 46, 110, 2, LEGNOL); q.rett(1, 53, 110, 2, LEGNOS); }); for (let x = 8; x < 106; x += 14) t.rett(x, 49, 6, 3, LEGNOS);
  salva('piano-mezzanino', t);
}
// Dopo il finale "meta" la Torre è spenta: un piano uguale per tutta l'altezza, con le finestre vuote e le crepe, e la porta sbarrata
{
  const t = new Tela(112, 56), BUIO = '#1a1c30';
  t.incolla(piano, 0, 0); for (const x of [32, 68]) { t.rett(x, 14, 12, 20, BUIO); t.rett(x + 5, 14, 2, 9, '#3a3f5e'); t.rett(x, 23, 5, 1, '#3a3f5e'); }
  t.linea(68, 14, 80, 27, '#3a3f5e', 2); t.linea(68, 32, 80, 20, '#3a3f5e', 2);                      // due assi inchiodate
  for (const p of [[[50, 0], [54, 9], [51, 17], [57, 28], [54, 38], [58, 45]], [[14, 20], [20, 27], [18, 36]], [[97, 4], [92, 13], [96, 22]]]) for (let i = 1; i < p.length; i++) t.linea(...p[i - 1], ...p[i], '#2c3050');
  for (const [x, l, a] of [[1, 12, 5], [8, 4, 9], [84, 16, 4], [92, 5, 8]]) { t.rett(x + 1, 46, l, a, '#4a5c50'); t.rett(x + 1, 46, l, 1, '#66806a'); }      // muschio sul cornicione: nessuno lo spazza più
  salva('piano-spenta', t);
  const b = new Tela(140, 84); b.incolla(base, 0, 0);
  b.ellisse(c - 0.5, 49, 17, 18, '#3e3038'); b.rett(c - 17, 49, 34, 35, '#3e3038');
  for (let x = c - 13; x < c + 17; x += 6) b.rett(x, 33 + Math.abs(x - c) / 3, 1, 51 - Math.abs(x - c) / 3, '#281f2a'); for (const y of [48, 70]) b.rett(c - 17, y, 34, 2, '#5a5f7c');
  b.pezzo(NERO, q => { q.poligono([[c - 23, 55], [c + 22, 62], [c + 22, 67], [c - 23, 60]], '#6e5a48'); }); b.linea(c - 21, 56, c + 20, 62, '#8a7258');
  b.ellisse(c - 0.5, 25, 4, 4, '#3a3f5e'); b.rett(c - 1, 22, 1, 7, NERO);                             // l'occhio rosso sopra alla porta è spento
  salva('base-spenta', b);
}

/* --- Attorno al paese: ciò che riempie i lati della scena (dintorni.js) ----- */
// Bianchi: il colore lo dà il cielo di quel momento, in ASPETTO.titolo.cieli
{
  const t = new Tela(620, 190);
  for (const [x, a, m] of [[60, 118, 96], [190, 176, 130], [300, 104, 90], [410, 150, 118], [545, 188, 140]])
    for (const k of [-620, 0, 620]) t.poligono([[x + k, 190 - a], [x + k + 7, 190 - a + 5], [x + k + m, 191], [x + k - m, 191], [x + k - 9, 190 - a + 8]], '#ffffff');
  t.rett(0, 170, 620, 20, '#ffffff');
  salva('monti-lontani', t);
  const v = new Tela(170, 9);
  for (const [x, y, l] of [[34, 0, 70], [12, 2, 124], [0, 4, 158], [26, 6, 144], [70, 8, 60]]) v.rett(x, y, l, y === 8 ? 1 : 2, '#ffffff');
  salva('velo', v);
}
for (const [n, righe] of [['h.....h', 'hh.h.hh', '.hhhhh.', '...h...'], ['...h...', '.hhhhh.', 'hh.h.hh', 'h.....h']].entries()) { const t = new Tela(7, 4); t.scritta(0, 0, righe, { h: '#ffffff' }); salva('pipistrello-' + n, t); }

// Il mulino: la torretta è una, le pale tre disegni, che bastano per un quarto di giro
{
  const t = new Tela(50, 78), y = 77, c = 24.5;
  t.pezzo(NERO, q => { q.poligono([[c - 14, 20], [c + 14, 20], [c + 21, y], [c - 21, y]], '#8d8078'); q.poligono([[c - 14, 20], [c - 9, 20], [c - 14, y], [c - 21, y]], '#6a5f5c'); });
  for (const [x, Y] of [[20, 34], [28, 42], [14, 58], [32, 62], [24, 70], [31, 28]]) t.rett(x, Y, 6, 1, '#6a5f5c');
  t.pezzo(NERO, q => { q.poligono([[c, 3], [c + 19, 21], [c - 19, 21]], '#77508a'); q.rett(c - 18, 20, 37, 2, '#5b3c6c'); q.linea(c - 1, 5, c - 15, 18, '#9a6fae'); });
  t.pezzo(NERO, q => { q.rett(c - 5, y - 17, 11, 17, '#6e4630'); q.rett(c - 5, y - 17, 11, 1, '#93683f'); });
  t.pezzo(NERO, q => q.rett(c - 4, 36, 9, 9, '#262a45'));
  salva('mulino', t);
  const luce = new Tela(9, 9);
  luce.rett(0, 0, 9, 9, '#ffc766'); luce.rett(0, 0, 9, 2, '#fff0a8'); luce.rett(4, 0, 1, 9, NERO); luce.rett(0, 4, 9, 1, NERO);
  salva('mulino-accesa', luce);
  for (let n = 0; n < 3; n++) {
    const p = new Tela(79, 79), m = 39;
    for (let k = 0; k < 4; k++) {
      const a = (k * 90 + n * 30 + 10) * Math.PI / 180, su = (r, lato) => [m + Math.cos(a) * r - Math.sin(a) * lato, m + Math.sin(a) * r + Math.cos(a) * lato];
      p.pezzo(NERO, q => {
        q.poligono([su(11, 1), su(36, 1), su(k === 2 ? 26 : 36, 10), su(11, 10)], '#c4b49a');      // una pala è strappata
        for (const r of [17, 23, 29]) q.linea(...su(r, 1), ...su(r, k === 2 && r > 25 ? 5 : 9), '#94846a');
        q.linea(m, m, ...su(37, 0), '#7a5638', 2);
      });
    }
    p.pezzo(NERO, q => q.ellisse(m, m, 3, 3, '#a4774a'));
    salva('pale-' + n, p);
  }
}
// Il pozzo del paese, con il secchio appeso
{
  const t = new Tela(40, 46), y = 45;
  t.pezzo(NERO, q => { q.rett(5, 13, 3, 24, '#7a5638'); q.rett(32, 13, 3, 24, '#7a5638'); });
  t.pezzo(NERO, q => { q.poligono([[11, 3], [28, 3], [38, 14], [1, 14]], '#8a5a3a'); q.rett(11, 3, 18, 1, '#b8845a'); q.linea(6, 10, 33, 10, '#6e4630'); });
  t.rett(19, 15, 1, 8, '#d8c4a0'); t.pezzo(NERO, q => { q.rett(16, 22, 8, 7, '#a4774a'); q.rett(16, 24, 8, 1, '#6a6e89'); });
  t.pezzo(NERO, q => { q.rett(3, y - 13, 34, 13, '#7d829e'); q.rett(3, y - 13, 34, 3, '#a9aec6'); for (const [x, Y] of [[8, 35], [19, 35], [30, 35], [13, 39], [25, 39], [7, 43], [20, 43]]) q.rett(x, Y, 6, 1, '#5d617c'); });
  salva('pozzo', t);
}
// L'orto: tre file di cavoli, la staccionata e lo spaventapasseri con un corvo sul braccio
{
  const t = new Tela(112, 56), y = 55;
  for (let r = 0; r < 3; r++) { const Y = y - 14 + r * 6; t.rett(4 + r, Y, 104 - r * 2, 4, '#4a3a34'); for (let x = 10 + r * 4; x < 102; x += 13) t.pezzo(NERO, q => { q.ellisse(x, Y - 1, 4, 3, '#5a8a50'); q.rett(x - 2, Y - 3, 3, 1, '#8ab86a'); }); }
  t.pezzo(NERO, q => { q.rett(56, 18, 2, 30, '#7a5638'); q.rett(42, 24, 30, 2, '#7a5638'); });
  t.pezzo(NERO, q => { q.poligono([[48, 23], [66, 23], [64, 39], [60, 36], [57, 41], [53, 36], [50, 40]], '#7a4a5a'); q.rett(42, 23, 7, 4, '#7a4a5a'); q.rett(65, 23, 7, 4, '#7a4a5a'); });
  t.pezzo(NERO, q => { q.ellisse(56.5, 16, 5, 5, '#d8b884'); q.rett(49, 11, 16, 2, '#5a4636'); q.rett(52, 6, 10, 5, '#5a4636'); });
  t.rett(54, 15, 1, 2, NERO); t.rett(58, 15, 1, 2, NERO); t.rett(54, 19, 5, 1, NERO);
  t.pezzo(null, q => { q.rett(68, 18, 5, 4, NERO); q.rett(72, 16, 3, 3, NERO); q.punto(75, 17, '#d8a848'); q.punto(73, 17, '#ffffff'); q.linea(66, 23, 69, 20, NERO); });
  for (let x = 2; x < 110; x += 15) t.pezzo(NERO, q => { const giu = x === 77 ? 5 : 0; q.rett(x, y - 12 + giu, 3, 12 - giu, '#8a6040'); if (x < 100 && x !== 77) q.rett(x + 3, y - 9, 12, 2, '#a4774a'); });
  salva('orto', t);
}
// Ciò che resta di una casa: un muro alto, uno basso e le travi in aria
{
  const t = new Tela(66, 50), y = 49;
  t.pezzo(NERO, q => { q.poligono([[4, y], [4, 14], [10, 11], [14, 18], [20, 16], [24, 27], [32, 30], [36, 38], [48, 36], [52, 42], [61, 41], [61, y]], '#7a7078'); });
  for (const [x, Y] of [[8, 22], [16, 28], [7, 34], [20, 38], [34, 42], [44, 45], [12, 44], [54, 46]]) t.rett(x, Y, 7, 1, '#544c58');
  t.pezzo(NERO, q => q.rett(9, 25, 8, 10, '#1c1a28'));
  t.pezzo(NERO, q => { q.linea(20, 20, 46, 6, '#5a4038', 3); q.linea(44, 7, 50, 36, '#5a4038', 3); });
  for (const [x, Y, a] of [[24, 28, 8], [26, 30, 5], [40, 38, 6], [5, 15, 7], [58, 42, 5]]) t.rett(x, Y, 2, a, '#4f7a55');
  salva('rovina', t);
}
// Il colle del cimitero, con il cancello. Le lapidi sono a parte, perché cambiano quando cade il boss
{
  const t = new Tela(210, 46), y = 45, alta = x => Math.round(40 * Math.sin(Math.PI * Math.min(1, Math.max(0, x / 209))) ** 0.7);
  for (let x = 0; x < 210; x++) { const h = alta(x) + (x * 7 % 3 === 0 ? 1 : 0); t.rett(x, y - h, 1, h + 1, ERBA); t.punto(x, y - h, CHIARA); }
  for (let i = 0; i < 26; i++) { const x = caso(200) + 4, h = alta(x); if (h > 10) { const Y = y - 3 - caso(h - 8); t.punto(x, Y, SCURA); t.punto(x + 1, Y + 1, SCURA); t.punto(x + 2, Y, SCURA); } }
  salva('colle', t);
  const f = new Tela(210, 28);
  for (let x = 4; x < 206; x += 6) if (x < 84 || x > 118) { f.rett(x, 10, 1, 17, '#3a3e58'); f.rett(x - 1, 11, 3, 1, '#5b6086'); }
  f.rett(4, 14, 80, 1, '#4a4e6c'); f.rett(4, 24, 80, 1, '#4a4e6c'); f.rett(119, 14, 84, 1, '#4a4e6c'); f.rett(119, 24, 84, 1, '#4a4e6c');
  for (const x of [84, 116]) f.pezzo(NERO, q => { q.rett(x, 8, 7, 19, '#6c7089'); q.rett(x - 1, 6, 9, 3, '#8a8fa8'); });
  f.pezzo(NERO, q => { for (const [a, b] of [[91, 5], [97, 2], [103, 1], [109, 2]]) q.rett(a, b, 7, 2, '#4a4e6c'); });
  salva('cancello', f);
}
for (const vinta of [false, true]) {
  const t = new Tela(14, 18), [pietra, ombra, luce] = vinta ? ['#a4b4e4', '#6c7cb4', '#e4ecff'] : ['#6c7089', '#4d516b', '#8a8fa8'];
  t.pezzo(NERO, q => { q.ellisse(6.5, 6, 5, 5, pietra); q.rett(2, 6, 10, 11, pietra); q.rett(2, 6, 1, 11, luce); q.rett(10, 6, 2, 11, ombra); });
  t.rett(5, 6, 4, 1, ombra); t.rett(6, 5, 2, 6, ombra);
  salva(vinta ? 'lapide-vinta' : 'lapide', t);
}
for (const [n, righe] of [['..b..', '.bb..', '.bcb.', 'bcwcb', '.bwb.'], ['..b..', '..bb.', '.bcb.', 'bcwcb', '.bwb.']].entries()) { const t = new Tela(5, 5); t.scritta(0, 0, righe, { b: '#4f7fe0', c: '#86b0ff', w: '#eaf2ff' }); salva('fatuo-accesa-' + n, t); }
// Il fuoco del bivacco, davanti alla gilda
for (let n = 0; n < 2; n++) {
  const t = new Tela(26, 26), y = 25, k = n ? 1 : -1;
  t.pezzo(NERO, q => { q.linea(4, y - 1, 20, y - 6, '#7a5638', 3); q.linea(21, y - 1, 5, y - 6, '#93683f', 3); });
  t.pezzo(NERO, q => { q.poligono([[6, y - 5], [8, y - 13], [11, y - 9], [12.5 + k * 2, y - 22], [16, y - 10], [18, y - 14 - k], [19, y - 5]], '#e0702a'); });
  t.poligono([[9, y - 5], [12 + k, y - 15], [16, y - 5]], '#ffc04a'); t.poligono([[11, y - 5], [12.5, y - 10], [14, y - 5]], '#fff0a8');
  salva('falo-accesa-' + n, t);
}
// Per i vuoti: alberi, un ceppo, una staccionata caduta, e ciò che spunta dal prato
{
  const pino = new Tela(40, 72);
  pino.pezzo(NERO, q => { q.rett(17, 60, 5, 11, '#5a4038'); for (const [Y, m] of [[2, 9], [16, 13], [32, 18]]) q.poligono([[19.5, Y], [19.5 + m, Y + 28], [19.5 - m, Y + 28]], '#2f6258'); });
  for (const [Y, m] of [[4, 7], [18, 10], [34, 14]]) pino.linea(18, Y + 2, 19 - m, Y + 23, '#437d6e');
  salva('pino', pino);
  const secco = new Tela(50, 64), y = 63;
  secco.pezzo(NERO, q => { for (const [a, b, c, d, s] of [[24, y, 24, 30, 5], [24, 40, 10, 22, 3], [24, 32, 36, 14, 3], [12, 25, 4, 22, 2], [13, 25, 12, 10, 2], [34, 18, 44, 14, 2], [33, 20, 32, 5, 2], [24, 32, 21, 14, 2]]) q.linea(a, b, c, d, '#5f5258', s); });
  secco.linea(22, y - 4, 22, 34, '#857880');
  salva('secco', secco);
  const ceppo = new Tela(20, 14);
  ceppo.pezzo(NERO, q => { q.rett(4, 5, 11, 8, '#6a4a3c'); q.ellisse(9.5, 5, 6, 3, '#a4825e'); }); ceppo.ellisse(9.5, 5, 3, 1, '#7a5a44');
  salva('ceppo', ceppo);
  const steccato = new Tela(46, 18);
  steccato.pezzo(NERO, q => { for (const [x, h] of [[3, 13], [17, 15], [31, 10], [41, 14]]) q.rett(x, 17 - h, 3, h, '#8a6040'); q.rett(5, 7, 14, 2, '#a4774a'); q.linea(19, 7, 32, 15, '#a4774a', 2); });
  salva('steccato', steccato);
  for (const [nome, righe, colori] of [['ciuffo', ['.a...a..', '.a.b.a.b', 'ab.b.abb', '.bab.ab.'], { a: '#427063', b: '#38655a' }], ['fiori', ['.w...r..', '.a.w.a.w', '.a.a.a.a', '..a.a.a.'], { a: '#427063', w: '#c8c4dc', r: '#c8707a' }], ['sassi', ['..cc....', '.cddd.c.', 'dddddcdd'], { c: '#8a8fa8', d: '#5d617c' }]]) {
    const t = new Tela(8, righe.length); t.scritta(0, 0, righe, colori); salva(nome, t);
  }
}

/* --- Sottoterra: la strada per la Vena (viaggio.js) --------------------------- */
// Le strisce si ripetono come i monti e il bosco. dado: un numero fisso da 0 a 99, così non cambia ciò che è disegnato qui sopra
{
  const dado = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 100; };
  const denti = (t, passo, alto, colore, luce, seme, su) => {    // punte di roccia, dal basso o (su) dall'alto
    for (let i = 0; i * passo < t.l; i++) for (const k of [-t.l, 0, t.l]) {
      const x = i * passo + dado(i, seme) % 9 + k, h = Math.round(alto * (0.45 + dado(i, seme + 1) / 180)), m = Math.round(passo * (0.6 + dado(i, seme + 2) / 250)), Y = y => (su ? y : t.a - 1 - y);
      t.poligono([[x - m, Y(-1)], [x - m * 0.4, Y(h * 0.55)], [x - 2, Y(h)], [x + 2, Y(h)], [x + m * 0.5, Y(h * 0.45)], [x + m, Y(-1)]], colore); t.linea(x - m * 0.4 + 1, Y(h * 0.55), x - 1, Y(h - 2), luce);
    }
  };
  const lontana = new Tela(320, 78);
  denti(lontana, 32, 78, '#2c293c', '#3c384e', 3); lontana.rett(0, 66, 320, 12, '#2c293c');
  for (const [x, y] of [[40, 60], [150, 52], [236, 62]]) { lontana.linea(x, y + 14, x + 6, y + 6, '#36548a', 2); lontana.linea(x + 6, y + 6, x + 14, y + 9, '#36548a', 2); }
  salva('grotta-lontana', lontana);
  const volta = new Tela(320, 62);
  volta.rett(0, 0, 320, 12, '#3a3548'); denti(volta, 27, 56, '#3a3548', '#4e485e', 7, true);
  salva('grotta-volta', volta);
  const LEGNI = ['#6e5040', '#8c684e', '#48342c'], puntelli = new Tela(320, 74);
  for (const x of [34, 194]) puntelli.pezzo(NERO, q => {
    for (const d of [0, 70]) { q.rett(x + d, 12, 8, 62, LEGNI[0]); q.rett(x + d, 12, 2, 62, LEGNI[1]); q.rett(x + d + 6, 12, 2, 62, LEGNI[2]); }
    q.linea(x + 8, 32, x + 22, 14, LEGNI[2], 4); q.linea(x + 69, 32, x + 55, 14, LEGNI[2], 4); q.rett(x - 6, 5, 90, 9, LEGNI[0]); q.rett(x - 6, 5, 90, 2, LEGNI[1]); q.rett(x - 6, 12, 90, 2, LEGNI[2]);
  });
  for (const x of [73, 233]) { puntelli.rett(x, 14, 1, 7, NERO); puntelli.pezzo(NERO, q => { q.rett(x - 3, 21, 7, 2, LEGNI[2]); q.rett(x - 2, 23, 5, 7, '#ffb040'); q.rett(x - 3, 30, 7, 2, LEGNI[2]); }); }
  for (const [x, m] of [[12, 7], [140, 9], [156, 5], [296, 8]]) puntelli.pezzo(NERO, q => q.poligono([[x - m, 74], [x - m + 3, 74 - m], [x + 2, 72 - m], [x + m, 70], [x + m, 74]], '#565068'));
  salva('grotta-puntelli', puntelli);
  // In fondo alla barra: la parete con il filone acceso
  const RUNE = ['#3a78c8', '#8fc8ff', '#eaf6ff'], fil = new Tela(92, 124), parete = [[4, 124], [0, 104], [7, 84], [3, 62], [14, 44], [18, 22], [32, 12], [46, 0], [66, 5], [92, 0], [92, 124]];
  fil.pezzo(NERO, q => q.poligono(parete, '#4a445a')); fil.poligono([[16, 124], [22, 96], [14, 70], [26, 48], [30, 26], [48, 12], [92, 14], [92, 124]], '#3c374a');
  for (const [a, b] of [[[4, 62], [14, 45]], [[18, 23], [32, 13]], [[1, 103], [7, 85]]]) fil.linea(...a, ...b, '#6c6680', 2);
  const corso = [[91, 24], [70, 34], [60, 26], [44, 46], [50, 62], [32, 76], [40, 94], [26, 112], [30, 123]], ramo = [[44, 46], [30, 44], [22, 56]], basso = [[50, 62], [68, 72], [74, 90], [91, 98]];
  const vene = [[corso, 5], [ramo, 3], [basso, 4]], largo = (i, m) => m + dado(i, m) % 4;
  // Il filone si allarga e si stringe: prima tutti i bordi, poi tutto il colore, così i rami si uniscono
  for (const [c, piu] of [[NERO, 5], [RUNE[0], 3], [RUNE[1], 0]]) for (const [v, m] of vene) v.forEach(([x, y], i) => { const r = largo(i, m) + piu; fil.ellisse(x, y, r / 2 + 1, r / 2 + 1, c); if (i) fil.linea(...v[i - 1], x, y, c, r - (i % 2)); });
  for (const [x, y] of [[82, 26], [66, 31], [52, 34], [45, 48], [48, 58], [38, 70], [35, 82], [38, 96], [29, 108], [60, 68], [72, 82], [82, 94]]) fil.linea(x, y, x + 3, y - 2 + dado(x, y) % 4, RUNE[2], 2);
  for (const [x, y, r] of [[56, 100, 'w.w.w/w.w.w/.www./..w../..w../..w../..w..'], [70, 48, '..w../.www./w.w.w/..w../..w../..w../..w..'], [14, 84, 'w..../ww.../w.w../w..w./w.w../ww.../w....']]) r.split('/').forEach((q, j) => [...q].forEach((k, i) => { if (k === 'w') fil.rett(x + i * 2, y + j * 2, 2, 2, RUNE[1]); }));
  for (const [x, h] of [[8, 14], [15, 20], [22, 12]]) fil.pezzo(NERO, q => { q.poligono([[x - 4, 124], [x - 4, 124 - h + 5], [x, 124 - h], [x + 4, 124 - h + 6], [x + 4, 124]], RUNE[1]); q.rett(x + 1, 124 - h + 5, 3, h - 5, RUNE[0]); });
  salva('filone-accesa', fil);
}
