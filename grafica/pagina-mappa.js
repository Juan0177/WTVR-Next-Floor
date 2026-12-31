/* PAGINA DELLA MAPPA: si apre con M nel villaggio. Un'area per volta, con i luoghi d'interesse evidenziati, dove si è e dove manda la quest seguita. Se ne sceglie uno sulla mappa o nell'elenco, e la squadra ci va a piedi.
   Che cosa c'è e dove sta lo dice luoghi.js, il disegno è di quadro-mappa.js. Dove sotto alla mappa resta posto ci sta il luogo scelto, se no sta sotto all'elenco. Misure in ASPETTO.mappa. */
Object.assign(Schermate.prototype, {
  testoMappa(chiave, valori) { return this.partita.t('grafica.mappa.' + chiave, valori); },
  // Nome e che cosa ci si fa
  paroleLuogo({ id, area, tomba }) {
    const voci = TESTI[this.partita.lingua].grafica.mappa.voci[area];
    if (tomba) return [this.partita.nomeCapo(tomba), voci.tomba];
    return voci[id === 'gilda' && this.partita.borgo.sede < 2 ? 'cantiere' : id];
  },
  mappa(f, p) {
    const F = p.stanza.formato, c = this.cornice, C = ASPETTO.colori, M = ASPETTO.mappa, b = p.borgo, aree = b.areeNote(), { parti: { stacco, alta } } = ASPETTO.scheda, verticale = F.alto > F.largo, mg = M.margine, cima = 37 + mg;
    if (!aree.includes(this.parte)) this.parte = b.doveSiete()?.area || aree[0];
    const area = this.parte, luoghi = b.luoghiDi(area), quest = b.metaQuest(area);
    if (!luoghi.some(l => l.id === this.luogoVisto)) this.luogoVisto = (luoghi.find(l => l.id === quest?.luogo) || luoghi[0]).id;
    const scelto = luoghi.find(l => l.id === this.luogoVisto), conTab = aree.length > 1, tab = conTab ? alta + stacco : 0;

    // Quanto è grande la mappa, e che cosa le sta accanto
    const posto = verticale ? { l: F.largo - mg * 2, a: F.alto - cima - tab - M.riquadro - M.elenco[1] - mg } : { l: F.largo - M.elenco[0] - mg * 3, a: F.alto - cima - mg };
    const scala = QuadroMappa.scala(area, posto.l, posto.a, luoghi), [L, A] = QuadroMappa.misura(area), ml = Math.min(posto.l, Math.floor(L * scala)), ma = Math.min(posto.a, Math.floor(A * scala));
    // Il riquadro è alto quanto serve al luogo con più da dire: così non cambia misura passando da uno all'altro
    const ra = l => Math.max(M.riquadro - mg, ...luoghi.map(v => this.righeLuogo(c, v, { luogo: v.id }, l - 20).length * 14 + M.tasto + (b.tocca ? 30 : 42)));   // il nome del tasto sta a cavallo del pulsante
    const sotto = !verticale && ml >= 200 && posto.a - ma - mg >= ra(ml);   // sotto alla mappa, se ci sta
    const mx = verticale ? Math.floor((F.largo - ml) / 2) : mg, my = cima + (verticale ? tab : sotto ? 0 : Math.floor((posto.a - ma) / 2)), lato = verticale ? { x: mg, l: F.largo - mg * 2 } : { x: mx + ml + mg, l: F.largo - mx - ml - mg * 2 };
    const righe = this.righeLuogo(c, scelto, quest, (sotto ? ml : lato.l) - 20), alto = ra(lato.l);
    const riquadro = sotto ? { x: mx, y: my + ma + mg, l: ml, a: Math.min(F.alto - mg - my - ma - mg, ra(ml) + 60) } : { x: lato.x, y: F.alto - mg - alto, l: lato.l, a: alto };
    const su = verticale ? my + ma + mg : cima + tab, elenco = { x: lato.x - mg, y: su, l: lato.l + mg * 2, a: (sotto ? F.alto : riquadro.y) - su - (sotto ? 0 : mg) };

    this.pagina(this.testoMappa('titolo'), () => {
      if (conTab) this.disegnaParti(aree, { x: lato.x, y: 37 + stacco, l: lato.l, a: alta }, { nome: k => p.t('grafica.luoghi.' + k), icone: M.aree });
      if (conTab) this.cambiaTab = passo => this.apriParte(aree.indexOf(area) + passo);   // Q ed E
      c.scheda(mx - 2, my - 2, ml + 4, ma + 4, C.fondo, C.bordo, c.fondo, 2);
      const q = QuadroMappa.disegna(c, b, area, { x: mx, y: my, l: ml, a: ma, scala }), { posti, siete } = QuadroMappa.segni(c, q, b, { minimi: false, scelto: scelto.id });
      this.nomiSulQuadro(c, q, posti, siete, scelto.id);
      // Dove si tocca: attorno al segno e sul posto
      for (const { id, posto: s } of posti) { const largo = Math.max(24, s.l), alto = Math.max(24, s.a + 6); this.daLeggere(Object.assign(c, { x: s.x - Math.floor((largo - s.l) / 2), y: s.y - Math.floor((alto - s.a) / 2) }), 'luogoVisto', id, largo, alto, () => this.andate(id)); }
      Object.assign(f, { x: mg, y: 2, largo: elenco.l - mg * 2 });
      this.elencoLuoghi(f, luoghi, quest);
      this.riquadroLuogo(c, scelto, righe, riquadro);
    }, 'villaggio', elenco);
  },
  andate(id) { this.partita.borgo.vaiAlLuogo(this.parte, id); },

  // I nomi accanto ai segni, dove c'è posto: prima quello scelto, poi gli altri. Uno che ne coprirebbe un altro non si scrive, si legge nell'elenco
  nomiSulQuadro(c, q, posti, siete, scelto) {
    const C = ASPETTO.colori, { nero } = ASPETTO.mappa, sale = l => ({ x: l.x - 1, y: l.y - 1, l: l.l + 2, a: l.a + 2 }), presi = [...posti.map(l => sale(l.posto)), ...(siete ? [{ x: siete.x - 8, y: siete.y - 22, l: 16, a: 24 }] : [])];
    const scrivi = (nome, s, colore) => {
      const l = c.larga(nome) + 8, a = 15, my = s.y + Math.floor((s.a - a) / 2), mx = s.x + Math.floor((s.l - l) / 2), modi = [[s.x + s.l + 3, my], [s.x - l - 3, my], [mx, s.y - a - 3], [mx, s.y + s.a + 7]];
      const dove = modi.map(([x, y]) => ({ x, y, l, a })).find(r => r.x >= q.x + 2 && r.y >= q.y + 2 && r.x + l <= q.x + q.l - 2 && r.y + a <= q.y + q.a - 2 && !presi.some(o => siToccano(o, r)));
      if (!dove) return;
      presi.push(dove);
      q.g.fillStyle(nero); q.g.fillRect(dove.x, dove.y, l, a);
      c.testo(dove.x + 4, dove.y + 2, nome, colore);
    };
    if (siete) scrivi(this.testoMappa('siete'), { x: siete.x - 8, y: siete.y - 22, l: 16, a: 24 }, C.bene);
    for (const l of [...posti].sort((a, b) => (b.id === scelto) - (a.id === scelto))) if (!l.tomba || l.id === scelto) scrivi(this.paroleLuogo(l)[0], l.posto, l.id === scelto ? C.oro : C.testo);
  },
  // Le righe dell'elenco, su due colonne dove ci stanno. Le tombe aperte hanno la loro sezione
  elencoLuoghi(f, luoghi, quest) {
    const C = ASPETTO.colori, { riga: [alta, tra], colonna, tomba } = ASPETTO.mappa, { x, largo } = f, quante = largo >= colonna * 2 + tra ? 2 : 1, l = Math.floor((largo - (quante - 1) * tra) / quante);
    for (const [titolo, voci] of [[null, luoghi.filter(v => !v.tomba)], [this.testoMappa('tombe'), luoghi.filter(v => v.tomba)]]) {
      if (!voci.length) continue;
      if (titolo) { f.y += 4; Object.assign(f, { x, largo }); this.sezione(f, titolo); }
      const su = f.y;
      voci.forEach((v, i) => {
        const X = x + (i % quante) * (l + tra), Y = su + Math.floor(i / quante) * (alta + tra), vista = v.id === this.luogoVisto, sua = v.id === quest?.luogo;
        Object.assign(f, { x: X, y: Y, largo: l });
        f.scheda(X, Y, l, alta, vista ? C.scelta : C.scheda, vista ? C.bordoVivo : C.bordo, f.fondo, vista ? 2 : 1);
        if (v.tomba) { f.fondo.fillStyle(tomba); f.fondo.fillRect(X + 10, Y + Math.floor(alta / 2) - 3, 7, 7); } else f.icona(X + 7, Y + Math.floor((alta - 13) / 2), v.icona);
        f.testo(X + 26, Y + Math.floor((alta - 11) / 2), this.tronca(f, this.paroleLuogo(v)[0], l - 34 - (sua ? 14 : 0)), vista ? C.oro : C.testo);
        if (sua) this.partita.borgo.esclama(f.fondo, X + l - 12, Y + Math.floor(alta / 2) + 8);
        this.daLeggere(f, 'luogoVisto', v.id, l, alta, () => this.andate(v.id));
      });
      Object.assign(f, { x, largo, y: su + Math.ceil(voci.length / quante) * (alta + tra) });
    }
  },
  // Il luogo scelto: che cosa ci si fa, se è lì che porta la quest, e il pulsante per andarci
  righeLuogo(c, luogo, quest, l) {
    const C = ASPETTO.colori, [, testo] = this.paroleLuogo(luogo);
    return [...c.aCapo(testo, l).map(t => [t, C.testo]), ...(quest?.luogo === luogo.id ? c.aCapo(this.testoMappa('quest'), l).map(t => [t, C.oro]) : [])];
  },
  riquadroLuogo(c, luogo, righe, { x, y, l, a }) {
    const C = ASPETTO.colori, { tasto } = ASPETTO.mappa, [nome] = this.paroleLuogo(luogo);
    c.scheda(x, y, l, a, C.spento, C.bordo);
    c.icona(x + 9, y + 6, luogo.icona); c.testo(x + 28, y + 8, this.tronca(c, nome, l - 38), C.oro);
    righe.forEach(([t, colore], i) => c.testo(x + 10, y + 24 + i * 14, t, colore));
    this.prendiUlti = () => this.andate(luogo.id);   // Spazio o Invio
    c.bottone(x + 6, y + a - tasto - 6, l - 12, tasto, this.testoMappa('vai'), this.prendiUlti, { vivo: true, tasto: 'sblocca' });
  },
  // Lo stesso tasto apre e chiude
  tastoMappa(e) {
    if (this.luogo !== 'mappa' || this.tasto === e || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !['m', 'M'].includes(e.key)) return;
    this.tasto = e;
    this.indietro();
  },
});
