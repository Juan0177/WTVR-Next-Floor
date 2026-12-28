// Disegna in grafica/segnaposto/ i pezzi della schermata del titolo. Uso: node grafica/strumenti/disegna-titolo.js, poi genera.js
// La torre è fatta di piani uguali messi uno sull'altro: così arriva sempre oltre il bordo dello schermo.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js');
const salva = (nome, tela) => fs.writeFileSync(path.join(__dirname, '../segnaposto', `titolo-${nome}.png`), tela.png());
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
