/* LUCI a gradini: una mappa grande quanto lo schermo, moltiplicata sulla stanza.
   Ogni luce disegna tre dischi pieni; dove due luci si toccano vince la fascia più chiara, senza sfumare. */
class Luci {
  // ferme: la mappa copre tutto il luogo e resta attaccata al terreno, invece di seguire lo schermo
  constructor(scena, profondita, { nome = 'luci', misure = scena.formato, ferme = false } = {}) {
    const { largo, alto } = misure;
    Object.assign(this, { scena, misure, ferme });
    this.buio = '#ffffff';                    // lo decide il luogo
    this.giorno = false;                      // con il sole le luci dei personaggi non si vedono e i lampi usano altre tinte
    this.accese = new Set();
    this.mappa = scena.textures.createCanvas(nome, largo, alto);
    this.velo = scena.add.image(0, 0, nome).setOrigin(0).setScrollFactor(ferme ? 1 : 0).setDepth(profondita).setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  togli() { this.velo.destroy(); this.mappa.destroy(); }

  misura(misure) {
    const { largo, alto } = this.misure = misure;
    this.mappa.setSize(largo, alto);
    this.velo.setFrame(this.mappa.get()).setSizeToFrame();
  }

  // dove: punto fisso oppure oggetto da seguire (basta che abbia x e y); dy sposta la luce rispetto a chi segue
  accendi(dove, raggi, tinta = 'calda', dy = 0) {
    const luce = { dove, raggi, tinta, dy, forza: 1, giu: 0 };
    this.accese.add(luce);
    return luce;
  }
  spegni(luce) { this.accese.delete(luce); }

  // Un lampo si accende di colpo e si spegne in tre scatti
  lampo(x, y, raggi, tinta, durata) {
    const luce = this.accendi({ x, y }, raggi, tinta);
    [0.75, 0.45].forEach((f, i) => this.scena.time.delayedCall(durata * (i + 1) / 3, () => { luce.forza = f; }));
    this.scena.time.delayedCall(durata, () => this.spegni(luce));
    return luce;
  }

  disegna() {
    const c = this.mappa.context, { largo, alto } = this.misure, scorre = this.ferme ? { scrollX: 0, scrollY: 0 } : this.scena.cameras.main;
    c.fillStyle = this.buio;
    c.fillRect(0, 0, largo, alto);
    const tinte = this.giorno ? ASPETTO.luci.sole : ASPETTO.luci.tinte;
    for (let fascia = 0; fascia < 3; fascia++)
      for (const l of this.accese) {
        if (this.giorno && l.soloAlBuio) continue;
        const r = Math.round(l.raggi[fascia] * l.forza + l.giu);
        if (r <= 0) continue;
        c.fillStyle = tinte[l.tinta][fascia];
        this.disco(c, Math.round(l.dove.x - scorre.scrollX), Math.round(l.dove.y + l.dy - scorre.scrollY), r, alto);
      }
    this.mappa.refresh();
  }

  // Disco fatto di righe intere: con arc() il canvas ammorbidirebbe il bordo
  disco(c, cx, cy, r, alto) {
    for (let y = Math.max(-r, -cy); y <= r && cy + y < alto; y++) {
      const m = Math.floor(Math.sqrt(r * r - y * y));
      c.fillRect(cx - m, cy + y, m * 2 + 1, 1);
    }
  }
}
