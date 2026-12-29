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
  ['casa', '#8a4a5a', '#5a2a3c', ['..h..', '.hhh.', 'hhhhh', '.h.h.', '.hhh.']]]) {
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
