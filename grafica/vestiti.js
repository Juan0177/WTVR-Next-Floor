/* VESTITI: ridisegna i fogli dei personaggi con il gear che hanno addosso. Chi li usa (stanza, borgo, ritratti, titolo) non se ne accorge:
   il foglio tiene il suo nome e cambia solo il contenuto. Quali immagini servono lo dice ASPETTO.gear. */
const Vestiti = {
  immagini: new Map(),                        // i pezzi, già decodificati: nome del file -> immagine
  addosso: new Map(),                         // foglio -> ciò che c'è disegnato adesso
  suoi: new Set(Object.values(ASPETTO.gear).flatMap(g => Object.values(g).flatMap(pezzi => Object.values(pezzi).flat()))),
  fogli: new Set(Object.keys(ASPETTO.gear).flatMap(id => [ASPETTO.unita[id].foglio, ASPETTO.borgo.passi[id]])),

  // Una copia su tela, che si può ridisegnare
  tela(immagine) {
    const t = Object.assign(document.createElement('canvas'), { width: immagine.width, height: immagine.height });
    t.getContext('2d').drawImage(immagine, 0, 0);
    return t;
  },
  // Il disegno di un pezzo al suo livello, o niente se non ce l'ha
  pezzo(pezzi, id, livello) { const fogli = pezzi[id]; return fogli && fogli[Math.min(livello, fogli.length - 1)]; },

  // Dopo ogni cambio di progressi. Ridisegna solo chi è cambiato
  aggiorna(textures, { gear, equip }) {
    for (const [id, pezzi] of Object.entries(ASPETTO.gear)) {
      const di = (quali, slot) => this.pezzo(pezzi[quali], equip[id][slot], gear[equip[id][slot]]);
      const arma = di('arma', 'arma'), armatura = di('armatura', 'armatura'), passi = di('passi', 'armatura');
      if (arma && armatura) this.disegna(textures, ASPETTO.unita[id].foglio, [armatura, arma], 3);
      if (passi) this.disegna(textures, ASPETTO.borgo.passi[id], [passi], 1);
    }
  },
  // Gli strati di ogni immagine stanno uno accanto all'altro e si alternano, dal fondo
  disegna(textures, foglio, nomi, strati) {
    const chiave = nomi.join();
    if (this.addosso.get(foglio) === chiave) return;
    const { source: [sorgente] } = textures.get(foglio), { width: l, height: a } = sorgente.image, c = sorgente.image.getContext('2d');
    c.clearRect(0, 0, l, a);
    for (let i = 0; i < strati; i++) for (const n of nomi) c.drawImage(this.immagini.get(n), i * l, 0, l, a, 0, 0, l, a);
    sorgente.update();
    this.addosso.set(foglio, chiave);
  },
};
