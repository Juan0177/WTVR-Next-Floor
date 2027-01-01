// Disegna in grafica/icone/ le icone della web app: la torre di notte, con accesa solo la finestra del prossimo piano. Uso: node grafica/strumenti/disegna-icone.js
// Un disegno solo, 64x64 e senza buchi, ingrandito a numeri interi. Ciò che conta sta entro 25 pixel dal centro: il telefono può ritagliare il resto.
const fs = require('fs'), path = require('path'), Tela = require('./tela.js'), { incupisci } = require('./tinte.js');
const LATO = 64, CARTELLA = path.join(__dirname, '../icone');
const NERO = '#14111c', CIELO = '#15172c', STELLA = '#b0b2d0';   // il primo cielo del titolo, in aspetto.js
const SASSO = '#656a92', FUGA = '#444866', ORLO = '#7b81aa', LUCE = '#a3a9cc', OMBRA = '#3a3e5c', SPENTA = '#262a45';

/* --- Cielo --------------------------------------------------------------- */
const icona = new Tela(LATO, LATO);
icona.rett(0, 0, LATO, LATO, CIELO);
for (const [x, y, l] of [[5, 7, 1], [18, 5, 2], [3, 27, 2], [12, 37, 2], [59, 10, 2], [54, 27, 1], [60, 38, 2], [6, 45, 1]]) icona.rett(x, y, l, l, STELLA);
icona.ellisse(16.5, 21.5, 7.3, 7.3, '#f1ead2');
icona.rett(12, 18, 4, 3, '#dccfab'); icona.rett(13, 17, 2, 5, '#dccfab'); icona.rett(16, 25, 2, 2, '#dccfab');

/* --- Bosco --------------------------------------------------------------- */
const bosco = new Tela(LATO, LATO);
for (const [x, y] of [[3, 49], [12, 45], [21, 50], [54, 50], [62, 46]])
  for (const [su, m] of [[0, 4], [5, 6], [10, 8]]) bosco.poligono([[x, y + su], [x + m, y + su + 9], [x - m, y + su + 9]], '#2a5250');
bosco.rett(0, 58, LATO, 6, '#2a5250');
icona.incolla(incupisci('titolo-bosco', bosco));

/* --- Torre: arriva oltre i bordi, sopra e sotto ---------------------------- */
const torre = new Tela(LATO, LATO), X = 22, L = 24, C = X + L / 2;
torre.pezzo(NERO, q => {
  q.rett(X, 0, L, LATO, SASSO);
  for (const [y, tagli] of [[5, [5, 20]], [11, [12]], [25, []], [31, [20]], [37, [4]], [43, []], [57, [20]], [63, [4]]]) {
    q.rett(X, y, L, 1, FUGA);
    for (const t of tagli) q.rett(X + t, y - 5, 1, 5, FUGA);
  }
  q.rett(X, 0, 3, LATO, OMBRA); q.rett(X + L - 2, 0, 2, LATO, LUCE);
});
for (const y of [13, 47]) torre.pezzo(NERO, q => { q.rett(X - 2, y, L + 4, 5, ORLO); q.rett(X - 2, y, L + 4, 1, LUCE); q.rett(X - 2, y + 4, L + 4, 1, FUGA); });
// Le finestre degli altri piani, spente
for (const y of [-8, 55]) torre.pezzo(NERO, q => q.rett(C - 5, y, 10, 16, SPENTA));
icona.incolla(incupisci('titolo-piano', torre));

/* --- La finestra del prossimo piano: l'unica luce -------------------------- */
icona.pezzo(NERO, q => q.rett(C - 6, 22, 12, 19, '#ffb347'));
icona.rett(C - 6, 22, 12, 5, '#ffe08a');
icona.rett(C - 1, 22, 2, 19, NERO); icona.rett(C - 6, 31, 12, 2, NERO);
icona.rett(C - 8, 42, 16, 2, '#ffb347');

/* --- Salvataggio ----------------------------------------------------------- */
// Un quadrato preso dal centro, con ogni pixel ripetuto un numero intero di volte
function salva(lato, volte) {
  const t = new Tela(lato * volte, lato * volte), da = (LATO - lato) / 2;
  for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) t.rett(x * volte, y * volte, volte, volte, icona.leggi(x + da, y + da));
  fs.writeFileSync(path.join(CARTELLA, `icona-${lato * volte}.png`), t.png());
}
fs.mkdirSync(CARTELLA, { recursive: true });
salva(64, 3); salva(64, 8); salva(60, 3);   // 192 e 512 per il manifest, 180 per iPhone
