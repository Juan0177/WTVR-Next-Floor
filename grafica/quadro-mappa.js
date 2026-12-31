/* QUADRO DELLA MAPPA: un'area del villaggio disegnata in piccolo, con i suoi luoghi e chi gioca. Lo usano la pagina che si apre con M (pagina-mappa.js) e chiunque voglia una mappa in un angolo.
   Sono gli stessi disegni su cui si cammina, a una scala che non rovina i pixel: qui non c'è niente da ridisegnare quando il villaggio cambia. Che cosa c'è e dove lo dice luoghi.js. Misure e colori in ASPETTO.mappa.

     const q = QuadroMappa.disegna(f, borgo, 'borgo', { x, y, l, a, scala, centro })
       f        un Foglio (o Mattoni): tutto finisce lì, e se ne va con il suo "ripulisci"
       x y l a  il riquadro sullo schermo. Ciò che non ci sta viene tagliato
       scala    una di SCALE; senza, la più grande con cui l'area si vede tutta
       centro   { x, y } in pixel dell'area: che cosa sta al centro, se non ci sta tutta. Non si guarda mai oltre il bordo
     q.punto(x, y)   dove finisce sullo schermo un punto dell'area; q.dentro(x, y) se si vede; q.g un disegno sopra alla mappa, per i segni; x y l a: la parte coperta davvero
     QuadroMappa.segni(f, q, borgo, { minimi })   i luoghi, dove si è e dove manda la quest. minimi: solo puntini, per una mappa piccola */
const QuadroMappa = {
  SCALE: [2, 1, 1 / 2, 1 / 3, 1 / 4, 1 / 6, 1 / 8],
  misura(area) { const { terreno } = MAPPE[area]; return [terreno[0].length * CASELLA, terreno.length * CASELLA]; },
  // Dal bordo si può perdere qualcosa: tutto intorno c'è solo bosco
  // luoghi: quelli che non devono finire tagliati, come un passaggio proprio sul bordo
  scala(area, l, a, luoghi = []) {
    const [L, A] = this.misura(area), { bordo } = ASPETTO.mappa, ciSta = (v, tutto, spazio, s) => Math.abs(v - tutto / 2) + 4 <= Math.min(tutto, spazio / s) / 2;
    return this.SCALE.find(s => (L - bordo) * s <= l && (A - bordo) * s <= a && luoghi.every(({ x, y }) => ciSta(x, L, l, s) && ciSta(y, A, a, s))) || this.SCALE.at(-1);
  },
  disegna(f, borgo, area, { x, y, l, a, scala = this.scala(area, l, a), centro }) {
    const [L, A] = this.misura(area), scena = f.scena, mappa = borgo.vistaDi(area), vl = Math.min(L, Math.floor(l / scala)), va = Math.min(A, Math.floor(a / scala)), c = centro || { x: L / 2, y: A / 2 };
    // Il primo pixel che si vede sta su un multiplo della scala, così ogni punto resta intero
    const passo = Math.max(1, Math.round(1 / scala)), primo = (qui, vista, tutto) => Math.floor(Math.max(0, Math.min(tutto - vista, qui - vista / 2)) / passo) * passo;
    const sx = primo(c.x, vl, L), sy = primo(c.y, va, A), X = x + Math.floor((l - vl * scala) / 2), Y = y + Math.floor((a - va * scala) / 2), qui = (px, py) => [X + (px - sx) * scala, Y + (py - sy) * scala];
    const metti = (foglio, px, py, w, h) => {  // px, py: l'angolo in alto a sinistra nell'area
      const da = Math.max(0, sx - px), su = Math.max(0, sy - py), dl = Math.min(w, sx + vl - px) - da, da2 = Math.min(h, sy + va - py) - su;
      if (dl <= 0 || da2 <= 0) return;
      f.pezzi.add(scena.add.image(...qui(px, py), foglio).setOrigin(0).setScale(scala).setCrop(da, su, dl, da2).setTint(ASPETTO.mappa.tinta));
    };
    const [sotto, sopra] = ASPETTO.borgo.mappe[disegnoDi(area, mappa.livello)];
    metti(sotto, 0, 0, L, A);
    for (const o of mappa.oggetti.filter(o => o.cambia).sort((p, q) => p.y - q.y)) {
      const foglio = ASPETTO.borgo.cose[o.capo || o.tipo][+borgo.cambiata(o, area)], { width: w, height: h } = scena.textures.getFrame(foglio);
      metti(foglio, Math.round(o.x * CASELLA + (o.l * CASELLA - w) / 2), (o.y + 1) * CASELLA - h, w, h);
    }
    metti(sopra, 0, 0, L, A);
    const g = scena.add.graphics();
    f.pezzi.add(g);
    const parte = { x: X, y: Y, l: Math.floor(vl * scala), a: Math.floor(va * scala) }, punto = (px, py) => { const [u, v] = qui(px, py); return { x: Math.round(u), y: Math.round(v) }; };
    return { area, scala, g, punto, ...parte, dentro: (px, py) => { const p = punto(px, py); return p.x >= X && p.x < X + parte.l && p.y >= Y && p.y < Y + parte.a; } };
  },

  // --- I segni -----------------------------------------------------------------
  // Un quadretto con il contorno scuro, centrato
  puntino(g, { x, y }, colore, r = 2) { g.fillStyle(ASPETTO.mappa.nero); g.fillRect(x - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3); g.fillStyle(colore); g.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1); },
  // Il segnaposto di un luogo: l'icona in un riquadro, con la punta sul posto. Restituisce quanto occupa
  segnaposto(f, { x, y }, icona, vivo) {
    const C = ASPETTO.colori, { nero, lato } = ASPETTO.mappa, g = f.scena.add.graphics(), s = vivo ? lato + 4 : lato, X = x - Math.floor(s / 2), Y = y - s - 4, bordo = vivo ? C.bordoVivo : C.testo;
    f.pezzi.add(g);                           // uno suo: dove due si toccano, chi viene dopo copre anche l'icona dell'altro
    g.fillStyle(nero); g.fillRect(X - 1, Y - 1, s + 2, s + 2); g.fillRect(x - 4, Y + s, 9, 3); g.fillRect(x - 2, Y + s + 3, 5, 2);
    f.scheda(X, Y, s, s, vivo ? C.scelta : C.scheda, bordo, g, vivo ? 2 : 1);
    g.fillStyle(bordo); g.fillRect(x - 3, Y + s, 7, 1); g.fillRect(x - 2, Y + s + 1, 5, 1); g.fillRect(x - 1, Y + s + 2, 3, 1); g.fillRect(x, Y + s + 3, 1, 1);
    f.icona(X + Math.floor((s - 13) / 2), Y + Math.floor((s - 13) / 2), icona);
    return { x: X, y: Y, l: s, a: s };
  },
  // Tutto quello che c'è da sapere in una mappa piccola. In quella grande la pagina mette i segnaposto da sé
  segni(f, q, borgo, { minimi = true, scelto = null } = {}) {
    const C = ASPETTO.colori, { tomba } = ASPETTO.mappa, qui = borgo.doveSiete(), quest = borgo.metaQuest(q.area), posti = [];
    for (const l of borgo.luoghiDi(q.area).sort((p, q) => !!q.tomba - !!p.tomba)) {   // i puntini delle tombe sotto a tutto
      if (!q.dentro(l.x, l.y)) continue;
      const p = q.punto(l.x, l.y), vivo = l.id === scelto;
      if (minimi || (l.tomba && !vivo)) { const r = minimi ? 1 : 3; this.puntino(q.g, p, l.tomba ? tomba : C.oro, r); posti.push({ ...l, posto: { x: p.x - r - 1, y: p.y - r - 1, l: r * 2 + 3, a: r * 2 + 3 } }); }
      else posti.push({ ...l, posto: vivo ? null : this.segnaposto(f, p, l.icona, false), p });
    }
    const vivo = posti.find(l => !l.posto);    // quello scelto sta sopra agli altri
    if (vivo) vivo.posto = this.segnaposto(f, vivo.p, vivo.icona, true);
    const siete = qui?.area === q.area && q.dentro(qui.x, qui.y) ? q.punto(qui.x, qui.y) : null;
    if (siete && minimi) this.puntino(q.g, siete, C.bene, 2);
    if (siete && !minimi) f.pezzi.add(f.scena.add.image(siete.x, siete.y + 2, ASPETTO.borgo.passi[borgo.capo.id], 0).setOrigin(0.5, 1));
    if (quest && q.dentro(quest.x, quest.y)) {
      const suo = posti.find(l => l.id === quest.luogo)?.posto, p = q.punto(quest.x, quest.y), sopra = f.scena.add.graphics();
      f.pezzi.add(sopra);
      if (minimi || !suo) borgo.esclama(sopra, p.x, p.y - 2); else borgo.esclama(sopra, suo.x + suo.l, suo.y + 7);
    }
    return { posti, siete, quest };
  },
};
