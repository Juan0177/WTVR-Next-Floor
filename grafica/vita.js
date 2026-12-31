/* VITA: ciò che si muove da solo nel borgo. Acqua, luci dell'albero, fumo, lucciole, foglie e polvere sotto ai piedi.
   Tutto è fatto di quadretti pieni che si spostano a scatti: niente trasparenze né sfumature. */
class Vita {
  constructor(borgo, mappa) {
    this.borgo = borgo;
    this.fissi = [];                          // si accendono e si spengono sul posto
    this.lucciole = [];
    this.volanti = [];                        // nascono, si spostano e spariscono
    this.camini = [];
    this.battito = this.prossimo = 0;
    const C = ASPETTO.borgo.vita, prati = [];
    mappa.terreno.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === '~' || c === 'w') for (const k of [4, 11]) this.fissi.push({ o: this.quadretto(x * CASELLA + 2 + (x * 5 + k + y * 3) % 5, y * CASELLA + k, 5, 1, C.acqua, 0), ogni: 4 + (x + k) % 3, fase: x * 3 + y * 5 + k, sposta: true });
      if (c === '.' || c === ',') prati.push([x, y]);
    }));
    for (const o of mappa.oggetti) {
      const X = o.x * CASELLA, Y = (o.y + 1) * CASELLA;
      if (o.tipo === 'grandeAlbero') FRUTTI.forEach(([dx, dy], i) => this.fissi.push({ o: this.quadretto(X + 14 + dx, Y + dy - 1, 3, 3, C.frutto, 6001), ogni: 9, fase: i * 4, breve: true }));
      if (o.tipo === 'filone') [[-22, -14], [23, -18], [-15, -24], [0, -40], [5, -12], [-5, -22], [29, -8]].forEach(([dx, dy], i) => this.fissi.push({ o: this.quadretto(X + o.l * CASELLA / 2 + dx, Y + dy, 2, 2, C.frutto, 1), ogni: 9, fase: i * 5, breve: true }));
      if (o.tipo === 'locanda') this.camini.push([X + o.l * CASELLA - 16, Y - 58]);
      if (o.tipo === 'forgia') this.camini.push([X + 13, Y - 56]);
      if (o.tipo === 'casaStrega') this.camini.push([X + 13, Y - 60]);
      if (o.tipo === 'casa') this.camini.push([X + o.l * CASELLA - 20, Y - o.a * CASELLA - 24]);
    }
    for (let i = 0; i < mappa.lucciole; i++) {
      const [x, y] = prati[Math.floor(Math.random() * prati.length)];
      this.lucciole.push({ o: this.quadretto(x * CASELLA + 8, y * CASELLA + 8, 1, 1, C.lucciola, 6001), casa: [x * CASELLA + 8, y * CASELLA], fase: i * 7 });
    }
  }
  quadretto(x, y, l, a, colore, profondita) { return this.borgo.nelMondo(this.borgo.add.rectangle(x, y, l, a, colore).setOrigin(0).setDepth(profondita)); }
  lancia(x, y, lato, colore, { vx = 0, vy = 0, giu = 0, scatti = 5, profondita = 5002 }) {
    this.volanti.push({ o: this.quadretto(Math.round(x), Math.round(y), lato, lato, colore, profondita), x, y, vx, vy, giu, scatti });
  }
  // Chi passa nell'erba alta la smuove; chi corre sul sentiero alza polvere
  passo(chi, terreno, corre) {
    const C = ASPETTO.borgo.vita, dx = () => (Math.random() - 0.5) * 3;
    if (terreno === ',') for (let i = 0; i < 5; i++) this.lancia(chi.px - 6 + i * 3, chi.py - 3, 2, C.foglie[i % 2], { vx: dx(), vy: -2 - Math.random() * 2, giu: 1, scatti: 5 });
    else if (corre && ':.s'.includes(terreno)) for (const s of [-3, 2]) this.lancia(chi.px + s, chi.py - 2, 2, C.polvere, { vx: dx() / 2, vy: -1, scatti: 3, profondita: chi.py - 1 });
  }
  avanza(ora) {
    if (ora < this.prossimo) return;
    this.prossimo = ora + ASPETTO.borgo.vita.ogni;
    const n = ++this.battito;
    for (const f of this.fissi) {
      const t = Math.floor((n + f.fase) / f.ogni);
      f.o.setVisible(f.breve ? (n + f.fase) % (f.ogni * 4) < 3 : t % 3 !== 0);
      if (f.sposta) { f.x0 ??= f.o.x; f.o.x = f.x0 + (t % 3) * 2; }
    }
    for (const l of this.lucciole) {
      const k = n + l.fase;
      l.o.setPosition(Math.round(l.casa[0] + Math.sin(k / 9) * 14), Math.round(l.casa[1] + Math.sin(k / 6 + l.fase) * 8)).setVisible(k % 22 < 14);
      l.o.setSize(k % 22 > 4 && k % 22 < 10 ? 2 : 1, k % 22 > 4 && k % 22 < 10 ? 2 : 1);
    }
    if (n % 6 === 0) this.camini.forEach(([x, y], i) => this.lancia(x, y, 3 + (n / 6 + i) % 3, ASPETTO.borgo.vita.fumo, { vx: 0.6, vy: -2, scatti: 11, profondita: 5999 }));
    this.volanti = this.volanti.filter(v => {
      v.x += v.vx; v.y += v.vy; v.vy += v.giu;
      v.o.setPosition(Math.round(v.x), Math.round(v.y));
      if (--v.scatti > 0) return true;
      this.borgo.togliDalMondo(v.o);
      return false;
    });
  }
}
