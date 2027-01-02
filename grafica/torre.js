/* TORRE: il disegno accanto alla scelta della zona. Un piano per ogni zona aperta, dal basso; sopra la torre continua, buia.
   I pezzi sono quelli della schermata del titolo, le misure in ASPETTO.torre. Qui si disegna soltanto: chi sceglie è schermate.js. */
class QuadroTorre extends Mattoni {
  // Dove sta ogni cosa. su: quanto l'inquadratura sale oltre l'origine. I Sotterranei restano sempre in fondo al disegno: se la torre è più alta
  // dello schermo sono i suoi piani a passarci dietro. posti: in cima, altezza e dove sta la targa, i Sotterranei per ultimi
  static misura(alto, piani, sotto, terra) {
    const M = ASPETTO.torre, fondo = alto - (sotto ? M.sotto.alto : 0), base = fondo - M.suolo, primo = base - M.terra, cima = i => primo - (i + 1) * M.piano;
    // Se i piani aperti sono più di quelli che ci stanno, si inquadra quello scelto: così si vedono sempre anche i due accanto
    const scelto = piani.findIndex(p => p.scelto), sfora = Math.min(0, cima(piani.length - 1)), su = Math.max(sfora < -M.margine ? sfora : 0, Math.min(0, cima(scelto) + Math.floor((M.piano - fondo) / 2)));
    const posti = [...piani.map((p, i) => ({ ...p, da: cima(i), a: M.piano, targa: 38 })), ...(terra ? [{ ...terra, da: primo + 1, a: M.terra - 1, targa: M.targaTerra }] : []), ...(sotto ? [{ ...sotto, da: fondo + su, a: M.sotto.alto - 1, targa: M.sotto.targa, cantina: true }] : [])];
    return { fondo, base, primo, cima, su, posti };
  }
  // Dove stanno le frecce, contate dall'angolo del disegno: una sopra all'altra accanto alla torre, o affiancate sopra all'ultimo piano aperto se di lato non c'è posto
  static frecce(largo, { fondo, cima, su }, quanti) {
    const { l, a, stacco } = ASPETTO.torre.frecce, centro = Math.floor(largo / 2), x = centro + 57 + stacco;
    if (x + l <= largo) return [1, -1].map((passo, i) => ({ passo, x, y: Math.floor(fondo / 2) - a - stacco / 2 + i * (a + stacco), l, a }));
    return [1, -1].map((passo, i) => ({ passo, x: centro - l - stacco / 2 + i * (l + stacco), y: Math.max(4, cima(quanti - 1) - su - a - stacco), l, a }));
  }
  // piani: dal basso, { id, nome, foglio, stendardo, scelto, cantiere, chiusa }. cantiere: la zona non c'è ancora, davanti ha un'impalcatura. chiusa: c'è, ma adesso non ci si entra. terra: le lezioni, { id, nome, scelto }, dietro alla porta. sotto: i Sotterranei, allo stesso modo, se sono aperti. gruppo: chi aspetta davanti alla porta.
  // Restituisce i riquadri da toccare, contati dall'angolo del disegno: { id, x, y, l, a }. Per primi quelli delle frecce, che portano al posto sopra o sotto a quello scelto
  mostra(inquadra, largo, alto, piani, sotto, terra, gruppo, livello) {
    this.pulisci();
    const T = ASPETTO.titolo, M = ASPETTO.torre, C = ASPETTO.colori, cielo = T.cieli[Math.min(livello, T.cieli.length) - 1];
    const centro = Math.floor(largo / 2), misure = QuadroTorre.misura(alto, piani, sotto, terra), { fondo, base, primo, cima, su, posti } = misure;
    inquadra.setBackgroundColor(cielo.fondo).setScroll(0, su);

    this.cielo(cielo, largo, alto, su);
    for (const [nome, giu] of [['monti', -18], ['bosco-lontano', -4], ['bosco-vicino', 4]]) this.striscia(nome, largo, base + giu, 1);
    this.striscia('prato', largo, base - 6, 0);
    const suolo = this.tela();
    for (let y = base; y < fondo; y++) { const m = 20 + Math.floor((y - base) / 3) + (y * 7 % 5 >> 1); suolo.fillStyle(T.sentiero).fillRect(centro - m, y, m * 2, 1); }

    for (let i = 0; i === 0 || cima(i - 1) > su; i++) {
      const p = piani[i];
      this.pezzo(p?.foglio || 'piano', centro, cima(i), 0.5);
      if (p?.cantiere) this.impalcatura(centro, cima(i));
      if (p?.stendardo) this.pezzo(p.stendardo, centro, cima(i) + 3, 0.5);
      if (p?.stendardo || p?.scelto) for (const dx of M.finestre) this.pezzo('finestra', centro + dx, cima(i) + 14);
    }
    this.pezzo('base', centro, primo, 0.5);
    gruppo.forEach((id, i) => {
      const x = centro + Math.round((i - (gruppo.length - 1) / 2) * M.fila);
      this.pezzi.add(this.scena.add.image(x, fondo - 3 - i % 2 * 3, ASPETTO.borgo.passi[id], 3).setOrigin(0.5, 1));   // di spalle: guardano la torre
    });

    const l = M.targa;
    posti.forEach(({ nome, scelto, da, a, targa, cantina, cantiere, chiusa }) => {
      if (cantina) this.cantina(centro, da, largo);
      const g = this.tela(), x = centro - Math.floor(l / 2), y = da + targa;
      if (scelto) for (const [bordo, colore] of [[0, 0x14111c], [1, C.bordoVivo]]) {
        const X = centro - 57 + bordo, Y = da - 1 + bordo, L = 114 - bordo * 2, A = a + 1 - bordo * 2, s = bordo ? 2 : 1;
        g.fillStyle(colore).fillRect(X, Y, L, s).fillRect(X, Y + A - s, L, s).fillRect(X, Y, s, A).fillRect(X + L - s, Y, s, A);
      }
      this.scheda(x, y, l, 16, scelto ? C.scelta : C.scheda, scelto ? C.bordoVivo : 0x8a93bd, g);
      this.testo(centro - Math.floor(this.larga(nome) / 2), y + 3, nome, scelto ? C.oro : cantiere || chiusa ? C.tenue : C.testo);
    });
    const scale = [...(sotto ? [sotto] : []), ...(terra ? [terra] : []), ...piani], qui = scale.findIndex(p => p.scelto);   // dal basso, nell'ordine in cui si sale
    const frecce = scale.length < 2 ? [] : QuadroTorre.frecce(largo, misure, piani.length).map(f => ({ ...f, id: scale[qui + f.passo]?.id }));
    for (const f of frecce) this.freccia(f.x, su + f.y, f);
    // Di un piano che finisce dietro ai Sotterranei si tocca solo la parte che si vede
    return [...frecce.filter(f => f.id), ...posti.map(({ id, da, a, cantina }) => ({ id, x: centro - 56, y: da - su, l: 112, a: cantina ? a : Math.min(a, fondo + su - da) })).filter(z => z.a > 0)];
  }
  // Pali, assi e una traversa a gradini davanti a un piano ancora da fare
  impalcatura(centro, y) {
    const { palo, asse } = ASPETTO.torre.cantiere, g = this.tela(), a = ASPETTO.torre.piano;
    g.fillStyle(palo);
    for (const dx of [-46, -2, 42]) g.fillRect(centro + dx, y + 2, 3, a - 2);
    for (let i = 0; i < 20; i++) g.fillRect(centro - 43 + i * 2, y + 33 - i, 3, 2).fillRect(centro + 40 - i * 2, y + 33 - i, 3, 2);
    g.fillStyle(asse).fillRect(centro - 50, y + 10, 100, 4).fillRect(centro - 50, y + 33, 100, 4);
  }
  // Un pulsante con un triangolo a gradini. Spento quando da quella parte non c'è più niente
  freccia(x, y, { passo, l, a, id }) {
    const C = ASPETTO.colori, g = this.tela(), righe = 8, cx = x + Math.floor(l / 2), cy = y + Math.floor((a - righe) / 2);
    this.scheda(x, y, l, a, id ? C.scheda : C.spento, id ? 0x8a93bd : C.bordo, g);
    g.fillStyle(id ? C.testo : C.tenue);
    for (let i = 0; i < righe; i++) g.fillRect(cx - 1 - i, cy + (passo > 0 ? i : righe - 1 - i), 2 + i * 2, 1);
  }
  // Sotto il prato la terra, e scavata nella terra una stanza buia: due torce e gli occhi di chi aspetta
  cantina(centro, y, largo) {
    const { alto, terra, sasso, muro, buio, torcia, fiamma, occhi } = ASPETTO.torre.sotto, g = this.tela(), x = centro - 56;
    g.fillStyle(terra).fillRect(0, y, largo, alto);
    g.fillStyle(sasso);
    for (let i = 1; i < largo / 9; i++) g.fillRect(Math.floor(i * 0.61803 % 1 * largo), y + 4 + Math.floor(i * 0.75488 % 1 * (alto - 8)), 3 + i % 3, 2);
    g.fillStyle(0x14111c).fillRect(x, y, 112, alto);
    g.fillStyle(muro).fillRect(x + 1, y, 110, alto - 1);
    g.fillStyle(buio).fillRect(x + 6, y + 5, 100, alto - 11);
    for (const dx of [-38, 36]) {
      g.fillStyle(torcia).fillRect(centro + dx, y + 15, 2, 7);
      g.fillStyle(fiamma[0]).fillRect(centro + dx - 1, y + 9, 4, 6);
      g.fillStyle(fiamma[1]).fillRect(centro + dx, y + 11, 2, 4);
    }
    g.fillStyle(occhi);
    for (const [dx, dy] of [[-20, 17], [-3, 12], [14, 18]]) g.fillRect(centro + dx, y + dy, 2, 2).fillRect(centro + dx + 5, y + dy, 2, 2);
  }
  tela() { const g = this.scena.add.graphics(); this.pezzi.add(g); return g; }
  pezzo(nome, x, y, ox = 0) { const o = this.scena.add.image(x, y, ASPETTO.titolo.fogli[nome]).setOrigin(ox, 0); this.pezzi.add(o); return o; }
  striscia(nome, largo, y, oy) {              // si ripete da un lato all'altro
    const { width: l, height: a } = this.scena.textures.getFrame(ASPETTO.titolo.fogli[nome]);
    for (let x = -Math.floor(l / 3); x < largo; x += l) this.pezzo(nome, x, y - a * oy);
  }
  cielo({ alone, stella, ogni }, largo, alto, su) {
    const { luna: [x, y], nubi } = ASPETTO.torre, g = this.tela().fillStyle(alone);
    for (let r = -38; r <= 38; r++) { const m = Math.floor(Math.sqrt(38 * 38 - r * r)); g.fillRect(x - m, su + y + r, m * 2, 1); }
    this.pezzo('luna', x - 26, su + y - 26);
    g.fillStyle(stella);
    for (let i = 1; i * ogni < largo * alto; i++) {
      const X = Math.floor(i * 0.61803 % 1 * largo), Y = Math.floor(i * 0.75488 % 1 * alto), lato = i % 7 ? 1 : 2;
      if (Math.hypot(X - x, Y - y) > 40) g.fillRect(X, su + Y, lato, lato);
    }
    for (const [dx, dy] of nubi) this.pezzo('nube', Math.floor(largo * dx), su + Math.floor(alto * dy));
  }
}

/* La torre rovesciata: in cima Ribalta con la balaustra, e sotto un'area per piano, la prima in alto. Si scende, e più si scende più è buio.
   Le misure e i colori sono in ASPETTO.torre.buco. Le frecce vanno come si legge: su torna verso la città, giù scende. */
class QuadroBuco extends QuadroTorre {
  static misura(alto, aree) {
    const { cima, piano } = ASPETTO.torre.buco, da = i => cima + i * piano, fondo = da(Math.max(1, aree.length)), scelta = Math.max(0, aree.findIndex(a => a.scelto));
    // Se non ci sta tutto si inquadra quella scelta, senza lasciare vuoto in fondo
    return { cima, da, fondo, su: Math.max(0, Math.min(fondo + 24 - alto, da(scelta) + Math.floor((piano - alto) / 2))) };
  }
  // aree: dall'alto, { id, nome, scelto }. chiuse: le scale sono sotto le macerie, e si scende con il montacarichi. sopra: chi resta alla balaustra, gruppo: chi scende.
  // Restituisce i riquadri da toccare, come QuadroTorre
  mostra(inquadra, largo, alto, aree, { chiuse, sopra, gruppo }) {
    this.pulisci();
    const B = ASPETTO.torre.buco, M = ASPETTO.torre, C = ASPETTO.colori, T = ASPETTO.viaggio.mete.citta, { l, a, stacco } = M.frecce, accanto = aree.length > 1 && largo >= (B.pozzo + 2) * 2 + l + 12, centro = Math.floor((largo - (accanto ? l + 4 : 0)) / 2), { cima, da, su } = QuadroBuco.misura(alto, aree), fondo = Math.max(alto + su, da(aree.length + 1));
    inquadra.setBackgroundColor(T.fondo).setScroll(0, su);
    const g = this.tela().fillStyle(T.schegge);
    for (let i = 1; i * 900 < largo * cima; i++) g.fillRect(Math.floor(i * 0.61803 % 1 * largo), Math.floor(i * 0.75488 % 1 * (cima - 30)), 1, 1);
    this.striscia('ribalta-skyline', largo, cima, 1);
    // La terra, tagliata di netto: ogni area ha il suo strato
    const scavo = this.tela(), strato = i => Math.min(i, B.terra.length - 1), p = B.pozzo;   // le frecce stanno di lato, e il pozzo si sposta per far loro posto
    scavo.fillStyle(B.suolo).fillRect(0, cima - 3, largo, 5);
    for (let i = 0; i <= aree.length; i++) {
      const y = i ? da(i) : cima + 2, a = i < aree.length ? da(i + 1) - y : fondo - y;
      scavo.fillStyle(B.terra[strato(i)]).fillRect(0, y, largo, a).fillStyle(B.sasso[strato(i)]);
      for (let n = 1; n < largo / 10; n++) scavo.fillRect(Math.floor(n * 0.61803 % 1 * largo), y + 4 + Math.floor((n * 0.75488 + i * 0.3) % 1 * (a - 8)), 3 + n % 4, 2);
      scavo.fillStyle(0x14111c).fillRect(centro - p - 2, y, p * 2 + 4, a).fillStyle(B.parete).fillRect(centro - p - 1, y, p * 2 + 2, a).fillStyle(B.buio[strato(i)]).fillRect(centro - p + 3, y, p * 2 - 6, a);
    }
    aree.forEach(({ id }, i) => { this.dentro(id, centro, da(i), B, strato(i)); this.scala(centro, da(i), i, B, chiuse); });
    if (chiuse) this.macerie(centro, cima, B); else this.pezzo('ribalta-ingresso', centro, cima - 42, 0.5);
    const scelta = aree.findIndex(a => a.scelto), persona = (id, x, y, verso) => this.pezzi.add(this.scena.add.image(x, y, ASPETTO.borgo.passi[id], verso).setOrigin(0.5, 1));
    sopra.forEach((id, i) => persona(id, Math.max(centro - 48, 24) - i * 15, cima - 1, 0));
    if (chiuse) {                             // il montacarichi sta all'altezza dell'area scelta
      const x = centro + p - 20;
      scavo.fillStyle(B.cavo).fillRect(x - 5, cima, 1, Math.max(0, da(scelta) + B.piano - 52 - cima)).fillRect(x + 5, cima, 1, Math.max(0, da(scelta) + B.piano - 52 - cima));
      if (scelta >= 0) this.pezzo('ribalta-montacarichi', x, da(scelta) + B.piano - 56, 0.5);
    }
    if (scelta >= 0) gruppo.forEach((id, i) => persona(id, centro - p + 16 + i * 15, da(scelta) + B.piano - 4, 0));
    aree.forEach(({ nome, scelto }, i) => {
      const t = this.tela(), y = da(i), l = Math.max(M.targa, this.larga(nome) + 12);
      if (scelto) for (const [bordo, colore] of [[0, 0x14111c], [1, C.bordoVivo]]) {
        const X = centro - p - 4 + bordo, Y = y + bordo, L = p * 2 + 8 - bordo * 2, A = B.piano - bordo * 2, s = bordo ? 2 : 1;
        t.fillStyle(colore).fillRect(X, Y, L, s).fillRect(X, Y + A - s, L, s).fillRect(X, Y, s, A).fillRect(X + L - s, Y, s, A);
      }
      this.scheda(centro - Math.floor(l / 2), y + B.targa, l, 16, scelto ? C.scelta : C.scheda, scelto ? C.bordoVivo : 0x8a93bd, t);
      this.testo(centro - Math.floor(this.larga(nome) / 2), y + B.targa + 3, nome, scelto ? C.oro : C.testo);
    });
    const X = centro + p + Math.floor((largo - centro - p - l) / 2), mezzo = Math.floor(alto / 2), giu = Math.min(alto - a - 4, da(aree.length) + 8 - su);
    const frecce = aree.length < 2 ? [] : [1, -1].map((passo, i) => ({ passo, id: aree[scelta - passo]?.id, l, a, ...(accanto ? { x: X, y: mezzo - a - stacco / 2 + i * (a + stacco) } : { x: centro - l - stacco / 2 + i * (l + stacco), y: giu }) }));
    for (const f of frecce) this.freccia(f.x, su + f.y, f);
    return [...frecce.filter(f => f.id), ...aree.map(({ id }, i) => ({ id, x: centro - p, y: da(i) - su, l: p * 2, a: B.piano }))];
  }
  // Il pavimento di un'area, con il buco della rampa dopo, e due rampe di gradini contro la parete
  scala(centro, y, i, B, chiuse) {
    const g = this.tela(), p = B.pozzo, sotto = y + B.piano - 4, lato = i % 2 ? 1 : -1;
    g.fillStyle(B.parete).fillRect(centro - p + 3, sotto, p * 2 - 6, 4).fillStyle(0x14111c).fillRect(centro - p + 3, sotto + 3, p * 2 - 6, 1);
    if (chiuse) return;
    g.fillStyle(B.gradino);
    for (let n = 0; n < B.scala; n++) { const x = centro + lato * (p - 8 - n * 3); g.fillRect(x - 3, sotto - 3 - n * 4, 6, 2).fillRect(x + (lato > 0 ? 2 : -3), sotto - 3 - n * 4, 1, 5); }
  }
  // Che cosa si vede da fuori di ogni area: sagome, e una cosa sola accesa
  dentro(id, centro, y, B, i) {
    const g = this.tela(), base = y + B.piano - 4, scuro = B.sasso[Math.max(0, i - 1)], { lume, ferro } = B;
    if (id === 'stazione') {                  // un treno fermo, un orologio
      g.fillStyle(scuro).fillRect(centro - 30, base - 26, 78, 22).fillRect(centro - 36, base - 18, 6, 14);
      g.fillStyle(lume).fillRect(centro - 24, base - 21, 9, 7).fillRect(centro - 10, base - 21, 9, 7).fillRect(centro + 18, base - 21, 9, 7);
      g.fillStyle(0x14111c).fillRect(centro + 4, base - 21, 9, 17);
      for (const dx of [-26, -14, 20, 34]) g.fillRect(centro + dx, base - 5, 7, 5);
      g.fillStyle(ferro).fillRect(centro - 1, y + 28, 2, 8).fillRect(centro - 6, y + 34, 12, 12).fillStyle(0x14111c).fillRect(centro - 1, y + 36, 2, 5).fillRect(centro, y + 39, 4, 2);
    } else if (id === 'centrale') {           // una ruota, due tubi, un filo che scende
      g.fillStyle(ferro).fillRect(centro - 50, y + 30, 100, 3).fillRect(centro + 38, y + 30, 3, B.piano - 34).fillRect(centro - 42, y + 30, 3, 20);
      g.fillStyle(scuro);
      for (let r = -20; r <= 20; r++) { const m = Math.floor(Math.sqrt(400 - r * r)); g.fillRect(centro - m, base - 24 + r, m * 2, 1); }
      g.fillStyle(B.buio[i]).fillRect(centro - 12, base - 36, 24, 24).fillStyle(scuro).fillRect(centro - 2, base - 42, 4, 36).fillRect(centro - 18, base - 26, 36, 4);
      g.fillStyle(lume).fillRect(centro - 43, y + 50, 5, 6).fillRect(centro - 2, base - 26, 4, 4);
    } else {                                  // le colonne, e una regge più delle altre
      for (const dx of [-44, -20, 30]) g.fillStyle(scuro).fillRect(centro + dx, y + 28, 12, B.piano - 32).fillRect(centro + dx - 3, y + 28, 18, 5).fillRect(centro + dx - 3, base - 5, 18, 5);
      g.fillStyle(ferro).fillRect(centro + 3, base - 30, 10, 30).fillRect(centro + 4, base - 38, 8, 8).fillRect(centro - 1, base - 46, 4, 18).fillRect(centro + 13, base - 46, 4, 18).fillRect(centro - 8, base - 50, 32, 4);
      g.fillStyle(lume).fillRect(centro + 6, base - 35, 2, 2).fillRect(centro + 9, base - 35, 2, 2);
    }
  }
  // Finite le Fondamenta il buco è pieno di pietre. Sotto, una luce
  macerie(centro, cima, B) {
    const g = this.tela(), p = B.pozzo;
    for (let i = 0; i < 44; i++) {            // un mucchio, più alto in mezzo
      const l = 12 + i * 7 % 13, a = 7 + i * 5 % 7, riga = Math.floor(i / 11), mezza = p - 4 - (3 - riga) * 13, x = centro - mezza + Math.floor(i * 0.61803 % 1 * (mezza * 2 - l)), y = cima - 24 + riga * 8 + i % 3;
      g.fillStyle(0x14111c).fillRect(x, y, l, a).fillStyle(i % 3 ? B.parete : B.gradino).fillRect(x + 1, y + 1, l - 2, a - 2).fillStyle(B.sasso[0]).fillRect(x + 1, y + a - 3, l - 2, 2);
    }
    g.fillStyle(B.lume).fillRect(centro - 6, cima - 5, 8, 4).fillRect(centro - 3, cima - 1, 4, 2);
  }
}
