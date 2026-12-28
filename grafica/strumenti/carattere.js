// Trasforma il carattere in un'immagine di pixel pieni, una volta per tutte: serve solo se cambia il carattere o l'elenco delle lettere.
//   node grafica/strumenti/carattere.js   (vuole Playwright con Chromium)   poi: node grafica/strumenti/genera.js
// Non si può fare all'avvio del gioco: ogni sistema disegna le lettere a modo suo, e su Windows uscivano più spesse, attaccate tra loro.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), Tela = require('./tela.js');
const { carattere } = require('../aspetto.js'), dove = f => path.join(__dirname, '..', f);
const codici = (da, quanti) => Array.from({ length: quanti }, (_, i) => String.fromCharCode(da + i));
const lettere = [...codici(32, 95), ...codici(192, 64), ...'−’·…→\u00A0'], { colonne, cella } = carattere;

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const righe = Math.ceil(lettere.length / colonne);
  const { accesi, passi } = await p.evaluate(async ({ dati, lettere, corpo, colonne, cella, righe }) => {
    document.fonts.add(await new FontFace('Pixel', `url(data:font/woff2;base64,${dati})`).load());
    const K = 10, c = Object.assign(document.createElement('canvas'), { width: colonne * cella * K, height: righe * cella * K }).getContext('2d');
    c.font = `${corpo * K}px Pixel`;            // dieci volte più grande: di ogni quadretto si guarda il centro, dove non c'è mai dubbio
    const passi = lettere.map((l, i) => {
      c.fillText(l, (i % colonne * cella + 2) * K, (Math.floor(i / colonne) * cella + 16) * K);
      return Math.round(c.measureText(l).width / K);
    });
    const im = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data, accesi = [];
    for (let y = 0; y < righe * cella; y++) for (let x = 0; x < colonne * cella; x++)
      if (im[((y * K + K / 2) * c.canvas.width + x * K + K / 2) * 4 + 3] > 127) accesi.push([x, y]);
    return { accesi, passi };
  }, { dati: fs.readFileSync(dove(carattere.file)).toString('base64'), lettere, corpo: carattere.corpo, colonne, cella, righe });
  await b.close();
  const t = new Tela(colonne * cella, righe * cella);
  for (const [x, y] of accesi) t.punto(x, y, '#ffffff');
  fs.writeFileSync(dove(carattere.foglio), t.png());
  fs.writeFileSync(dove(carattere.passi), JSON.stringify(lettere.map((l, i) => [l.charCodeAt(0), passi[i]])) + '\n');
})();
