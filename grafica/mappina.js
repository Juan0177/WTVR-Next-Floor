/* MAPPINA: la mappa in piccolo, a quadretti pieni. Nel villaggio è il riquadro nell'angolo in alto a destra: dove si è, dove porta la quest seguita, e toccandola si apre la mappa grande.
   Legge terreno e oggetti da mappe.js: una casa o una mappa nuova ci entra da sola. Dove si è e dove si va lo dicono luoghi.js e segui-quest.js. Colori e misure sono in ASPETTO.borgo.mappina. La mappa grande è in pagina-mappa.js. Aggiunta a Borgo, va caricata dopo luoghi.js. */
const Mappina = {
  // Quanto è grande una casella: la più grande con cui la mappa ci sta tutta, mai sotto al minimo. Se così non ci sta se ne vede il pezzo attorno a "centro"
  taglio(mappa, l, a, minimo, centro) {
    const L = mappa.terreno[0].length, A = mappa.terreno.length, passo = Math.max(minimo, Math.floor(Math.min(l / L, a / A)));
    const lato = (tutte, spazio, c) => { const quante = Math.min(tutte, Math.floor(spazio / passo)); return [Math.max(0, Math.min(tutte - quante, c - Math.floor(quante / 2))), quante]; };
    const [da, larghe] = lato(L, l, centro.x), [giu, alte] = lato(A, a, centro.y);
    return { passo, da, giu, larghe, alte };
  },
  // Terreno, poi gli oggetti che hanno un colore. x e y sono l'angolo della prima casella che si vede. Le caselle uguali di fila sono un rettangolo solo
  disegna(g, mappa, x, y, { passo, da, giu, larghe, alte }) {
    const { terreno, oggetti } = ASPETTO.borgo.mappina;
    for (let j = 0; j < alte; j++) for (let i = 0, primo = 0; i < larghe; i++) {
      const riga = mappa.terreno[giu + j], colore = terreno[riga[da + i]];
      if (i + 1 < larghe && terreno[riga[da + i + 1]] === colore) continue;
      g.fillStyle(colore).fillRect(x + primo * passo, y + j * passo, (i + 1 - primo) * passo, passo);
      primo = i + 1;
    }
    for (const o of mappa.oggetti) {
      const colore = oggetti[o.tetto] ?? oggetti[o.tipo], X = Math.max(o.x, da), Y = Math.max(o.y - o.a + 1, giu), l = Math.min(o.x + o.l, da + larghe) - X, a = Math.min(o.y + 1, giu + alte) - Y;
      if (colore !== undefined && l > 0 && a > 0) g.fillStyle(colore).fillRect(x + (X - da) * passo, y + (Y - giu) * passo, l * passo, a * passo);
    }
  },
};

Object.assign(Borgo.prototype, {
  creaMappina() {
    this.mappina = this.add.graphics().setDepth(12);
    this.cameras.main.ignore(this.mappina);
  },
  // Il riquadro, nell'angolo
  postoMappina() { const { casella, largo, alto } = ASPETTO.borgo.mappina, passo = casella(this.formato.largo), l = largo * passo + 4; return { x: this.formato.largo - l - 4, y: 4, l, a: alto * passo + 4, passo }; },
  bottoneMappina() {
    const { x, y, l, a } = this.postoMappina(), C = ASPETTO.colori;
    this.comandi.scheda(x, y, l, a, ASPETTO.borgo.vuoto, C.bordo, this.comandi.fondo, 2);
    this.comandi.tocchi.push({ x, y, l, a, azione: () => this.allaMappa(), bottone: true, tasto: 'mappa' });
    this.vistaMappina = null;                 // il posto può essere cambiato
  },
  // A ogni fotogramma, ma si ridisegna solo se si è cambiata casella, mappa o meta. Dentro a una casa si vede fuori, sulla sua porta (doveSiete, in luoghi.js)
  segnaMappina() {
    const { capo, obiettivo } = this, persona = obiettivo?.meta?.persona, chiave = [this.nome, capo.x, capo.y, persona?.x, persona?.y].join();
    if (chiave === this.vistaMappina?.chiave && obiettivo === this.vistaMappina.obiettivo) return;
    this.vistaMappina = { chiave, obiettivo };
    const qui = this.doveSiete(), g = this.mappina.clear();
    if (!qui) return;
    const mappa = this.vistaDi(qui.area), fuori = qui.area === this.nome, centro = fuori ? { x: capo.x, y: capo.y } : { x: Math.floor(qui.x / CASELLA), y: Math.floor(qui.y / CASELLA) };
    const meta = obiettivo?.seguita && this.versoLa(obiettivo.seguita.meta, qui.area), dove = meta && (meta.persona ? [[meta.persona.x, meta.persona.y]] : meta.caselle);
    const { x, y, l, a, passo: minimo } = this.postoMappina(), C = ASPETTO.colori, t = Mappina.taglio(mappa, l - 4, a - 4, minimo, centro), { passo, da, giu, larghe, alte } = t;
    const X = x + Math.floor((l - larghe * passo) / 2), Y = y + Math.floor((a - alte * passo) / 2);
    Mappina.disegna(g, mappa, X, Y, t);
    // Un quadretto con il contorno, sempre tutto dentro. cx e cy: la casella, anche a metà tra due
    const segno = (cx, cy, colore) => {
      const lato = Math.max(4, passo), dentro = (v, da, quante, inizio) => inizio + Math.max(1, Math.min(quante * passo - lato - 1, Math.round((v - da + 0.5) * passo - lato / 2)));
      const px = dentro(cx, da, larghe, X), py = dentro(cy, giu, alte, Y);
      g.fillStyle(ASPETTO.quest.segui.nero).fillRect(px - 1, py - 1, lato + 2, lato + 2);
      g.fillStyle(colore).fillRect(px, py, lato, lato);
    };
    if (dove?.length) segno(dove.reduce((s, [x]) => s + x, 0) / dove.length, dove.reduce((s, [, y]) => s + y, 0) / dove.length, C.oro);
    segno(centro.x, centro.y, C.testo);
  },
});
