/* DINTORNI: ciò che sta attorno al paese sulla schermata del titolo, dove lo schermo è più largo del villaggio: gilda, cimitero, casa della strega, campi e boschi.
   Quali posti ci sono lo dicono i progressi: chi non è ancora arrivato a una cosa non la vede. Dove c'è poco spazio ne restano fuori, dal meno importante.
   Misure, ordine e disegni del cielo sono in ASPETTO.titolo.dintorni; lo spazio libero di ogni formato lo calcola "tratti". */
const Dintorni = {
  // Quali posti si possono mostrare, dal più importante. scene: quelle già viste nel borgo
  noti(progressi, scene) {
    const c = {
      gilda: R.gildaAperta(progressi), cimitero: R.cimiteroAperto(progressi) && scene.includes('cimitero'), strega: R.stregaAperta(progressi) && scene.includes('incontro'),
      mulino: true, pozzo: true, orto: true, rovina: true,
    };
    return Object.keys(ASPETTO.titolo.dintorni.posti).filter(id => c[id]);
  },
  // Lo spazio libero ai lati di torre, villaggio ed eroi: da e a. Dove il menu scende fino alle case, sotto ai pulsanti non ci va niente
  tratti({ largo, titolo: { terra, torre, menu, dintorni: [sinistra, destra] } }) {
    const { bordo, menuAlto } = ASPETTO.titolo.dintorni, fine = torre + sinistra, alto = terra - menu.y - menuAlto, libero = menu.y > terra || alto > 98;
    const lati = libero ? [[bordo, fine]] : [[bordo, Math.min(fine, menu.x - 8)], [Math.max(bordo, menu.x + menu.largo + 8), fine]];
    return [...lati, [torre + destra, largo - bordo]].filter(([da, a]) => a - da > 24);
  },
  // Chi sta dove: ogni posto va nel primo tratto in cui entra, poi lo spazio che resta si divide tra i posti
  posa(tratti, noti) {
    const { posti, stacco } = ASPETTO.titolo.dintorni, dentro = tratti.map(() => []);
    for (const id of noti) {
      const i = tratti.findIndex(([da, a], k) => a - da >= [...dentro[k], id].reduce((s, p) => s + posti[p].largo + stacco, stacco));
      if (i >= 0) dentro[i].push(id);
    }
    const messi = [], vuoti = [];
    tratti.forEach(([da, a], i) => {
      const qui = dentro[i].sort((x, y) => posti[x].ordine - posti[y].ordine), resta = (a - da - qui.reduce((s, p) => s + posti[p].largo, 0)) / (qui.length + 1);
      let x = da;
      for (const id of [...qui, null]) {
        vuoti.push([Math.round(x), Math.round(x + resta)]);
        if (id) messi.push({ id, x: Math.round(x + resta + posti[id].largo / 2) });
        x += resta + (id ? posti[id].largo : 0);
      }
    });
    return { messi, vuoti };
  },
};

/* Il disegno. T è la scena del titolo: "immagine" e "metti" sono i suoi. Ogni posto riceve il suo centro e il livello del prato */
class Attorno {
  constructor(T, noti) {
    this.T = T;
    this.mosse = [];                          // ciò che si muove: funzioni che ricevono il numero dello scatto
    const { terra } = T.formato.titolo, tratti = Dintorni.tratti(T.formato), { messi, vuoti } = Dintorni.posa(tratti, noti);
    for (const { id, x } of messi) this[id](x, terra);
    this.riempi(vuoti, terra, messi);
    // Dove la gilda non ci sta con la sua casa, i suoi stanno attorno al fuoco sul prato
    if (noti.includes('gilda') && !messi.some(m => m.id === 'gilda') && R.conSede(T.progressi)) this.radura();
    this.cielo(terra);
    this.occhi(terra);
  }
  scatto(n) { for (const m of this.mosse) m(n); }
  // Un'immagine con i piedi al centro
  piede(nome, x, y, profondita) { return this.T.immagine(nome, x, y, profondita, 0.5, 1); }
  // Uno degli abitanti del borgo, fermo. riga: 0 guarda qui, 2 di lato
  abitante(id, x, y, riga = 0) { return this.T.metti(this.T.add.image(x, y, ASPETTO.borgo.passi[id], riga * 3).setOrigin(0.5, 1), 10.7); }
  // Più disegni nello stesso punto, uno per volta
  alterna(nomi, x, y, profondita, ogni, sfasa = 0) {
    const tutti = nomi.map(n => this.piede(n, x, y, profondita));
    this.mosse.push(n => tutti.forEach((o, i) => o.setVisible(Math.floor((n + sfasa) / ogni) % nomi.length === i)));
    return tutti;
  }

  gilda(x, terra) {
    if (!R.conSede(this.T.progressi)) return void this.piede('cantiere', x, terra + 14, 9);
    this.piede('gilda-accesa', x, terra + 14, 9);
    this.bivacco(x, ASPETTO.titolo.dintorni.posti.gilda.largo);
  }
  // Chi è della gilda, attorno al fuoco
  bivacco(x, largo, giu = 0) {
    const terra = this.T.formato.titolo.terra + giu, { fuoco, attorno } = ASPETTO.titolo.dintorni.bivacco, stringi = Math.min(1, largo / 240);
    this.alterna(['falo-accesa-0', 'falo-accesa-1'], x, terra + fuoco, 12 + fuoco / 100, 2);
    for (const id of this.T.progressi.gilda) if (attorno[id]) this.T.eroe(id, x + Math.round(attorno[id][0] * stringi), terra + attorno[id][1], attorno[id][0] < 0);
  }
  radura() {
    const { torre, dintorni: [sinistra] } = this.T.formato.titolo, { bordo, bivacco: { minimo, giu } } = ASPETTO.titolo.dintorni, a = torre + sinistra;
    if (a - bordo >= minimo) this.bivacco(Math.round((bordo + a) / 2), a - bordo, giu);
  }

  cimitero(x, terra) {
    const { lapidi, file } = ASPETTO.titolo.dintorni, p = this.T.progressi, y = terra + 16;
    this.piede('colle', x, y, 8);
    this.T.immagine('ombre', x + 6, y - 34, 8.1, 0.5, 1);
    lapidi.forEach((capo, i) => {             // una per zona, si accende quando cade il suo boss
      const [dx, dy] = file[i], vinta = R.tombaAperta(p, capo);
      this.piede(vinta ? 'lapide-vinta' : 'lapide', x + dx, y - dy, 8.6 - dy / 100);
      if (vinta) this.alterna(['fatuo-accesa-0', 'fatuo-accesa-1'], x + dx, y - dy - 18, 8.7, 3, i * 2);
    });
    this.piede('cancello', x, y + 3, 9);
    if (!R.stampedeArrivata(p)) this.abitante('becchino', x + 58, y + 14);
  }
  strega(x, terra) {
    this.piede('strega-accesa', x, terra + 8, 8.8);
    this.abitante('strega', x + 34, terra + 24);
    this.T.camini.push([x - 24, terra - 56]);
  }
  mulino(x, terra) {
    this.piede('mulino', x, terra + 6, 8.4);
    if (Object.values(this.T.progressi.vinti).some(Boolean)) this.T.immagine('mulino-accesa', x - 4, terra - 35, 8.45);   // finché non cade il primo guardiano è buio
    const pale = [0, 1, 2].map(i => this.T.immagine('pale-' + i, x, terra - 55, 8.5, 0.5, 0.5));
    this.mosse.push(n => pale.forEach((o, i) => o.setVisible(Math.floor(n / 4) % 3 === i)));
  }
  pozzo(x, terra) { this.piede('pozzo', x - 6, terra + 20, 9.6); this.abitante('anziano', x + 22, terra + 26); }
  orto(x, terra) { this.piede('orto', x, terra + 26, 9.6); }
  rovina(x, terra) { this.piede('rovina', x, terra + 10, 9); }

  // Alberi e resti nei vuoti tra un posto e l'altro, poi erba, fiori e sassi sul prato
  riempi(vuoti, terra) {
    const { riempitivi, passo, prato } = ASPETTO.titolo.dintorni, { largo, alto, titolo: { torre } } = this.T.formato;
    let k = 0;
    for (const [da, a] of vuoti) {
      const quanti = Math.floor((a - da) / passo);
      for (let i = 0; i < quanti; i++, k++) this.piede(riempitivi[k % riempitivi.length], Math.round(da + (a - da) * (i + 0.5) / quanti), terra + 2 + k * 5 % 12, 8.3 + k % 3 / 100);
    }
    for (let i = 0; i < largo * (alto - terra) / prato.ogni; i++) {
      const x = Math.floor((i + 1) * 0.61803 % 1 * largo), y = terra + 16 + Math.floor((i + 1) * 0.75488 % 1 * (alto - terra - 16));
      if (Math.abs(x - torre) > 34 + (y - terra) / 3) this.T.immagine(prato.cose[i % prato.cose.length], x, y, 6.2, 0.5, 1);
    }
  }
  // Ogni tanto qualcuno guarda dal bosco
  occhi(terra) {
    const { occhi } = ASPETTO.titolo.dintorni, { largo } = this.T.formato;
    for (let i = 0; i < largo / occhi.ogni; i++) {
      const x = Math.floor((i * 0.61803 + 0.07) % 1 * largo), y = terra - 10 - i * 7 % 13, due = [0, 5].map(dx => this.T.metti(this.T.add.rectangle(x + dx, y, 2, 2, occhi.colore).setOrigin(0), 5.5));
      this.mosse.push(n => { const k = (n + i * 41) % 170; for (const o of due) o.setVisible(k < 44 && k !== 20 && k !== 21); });
    }
  }
  // Nuvole basse e sottili, i pipistrelli davanti alla luna, una stella che cade e la clessidra di stelle dopo l'Osservatorio
  cielo(terra) {
    const { T } = this, { largo, titolo: { luna: [lx, ly], clessidra } } = T.formato, { veli, stormo, cadente, stelle } = ASPETTO.titolo.dintorni;
    for (const [x, y, scatti] of veli) {
      const o = T.immagine('velo', Math.floor(largo * x), Math.floor(terra * y), 2.5).setTint(T.cielo.velo);
      this.mosse.push(n => { if (n % scatti === 0) o.x = o.x > largo ? -o.width : o.x + 1; });
    }
    const ali = stormo.posti.map(([dx, dy], i) => ({ dx, dy, i, o: [0, 1].map(k => T.immagine('pipistrello-' + k, 0, 0, 2.7).setTint(stormo.colore)) }));
    this.mosse.push(n => {
      const k = (n + stormo.anticipo) % stormo.ogni, x = lx - 200 + k * 3;
      for (const { dx, dy, i, o } of ali) o.forEach((b, j) => b.setPosition(x + dx, ly + dy + Math.round(Math.sin((k + i * 5) / 6) * 4)).setVisible(k < 150 && ((n + i) >> 1) % 2 === j));
    });
    const scia = Array.from({ length: cadente.lunga }, (_, i) => T.metti(T.add.rectangle(0, 0, i ? 1 : 2, i ? 1 : 2, i > cadente.lunga / 2 ? T.cielo.spenta : T.cielo.stella).setOrigin(0), 1.5));
    this.mosse.push(n => {
      const k = n % cadente.ogni - cadente.ogni + 12, giro = Math.floor(n / cadente.ogni), x = Math.floor((giro * 0.61803 + 0.42) % 1 * largo) + k * 9, y = Math.floor(terra * (0.08 + giro * 0.37 % 0.3)) + k * 4;
      scia.forEach((s, i) => s.setPosition(x - i * 2, y - Math.round(i * 0.9)).setVisible(k >= 0));
    });
    if (!clessidra || !T.progressi.completate.osservatorio) return;
    const g = T.metti(T.add.graphics(), 1.2), punti = stelle.punti.map(([x, y]) => [clessidra[0] + x, clessidra[1] + y]);
    for (const [a, b] of stelle.linee) {
      const [x0, y0] = punti[a], [x1, y1] = punti[b], quanti = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 5);
      for (let i = 1; i < quanti; i++) g.fillStyle(T.cielo.spenta).fillRect(Math.round(x0 + (x1 - x0) * i / quanti), Math.round(y0 + (y1 - y0) * i / quanti), 1, 1);
    }
    for (const [x, y] of punti) g.fillStyle(T.cielo.stella).fillRect(x - 1, y - 1, 3, 3).fillRect(x - 3, y, 7, 1).fillRect(x, y - 3, 1, 7);
  }
}
if (typeof module !== 'undefined') module.exports = Dintorni;
