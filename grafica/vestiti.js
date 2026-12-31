/* VESTITI: ridisegna i fogli dei personaggi con il gear che hanno addosso. Chi li usa (stanza, borgo, ritratti, titolo) non se ne accorge:
   il foglio tiene il suo nome e cambia solo il contenuto. Quali immagini servono lo dice ASPETTO.gear. */
const Vestiti = {
  immagini: new Map(),                        // i pezzi, già decodificati: nome del file -> immagini da disegnare una sull'altra
  addosso: new Map(),                         // foglio -> ciò che c'è disegnato adesso
  suoi: new Set(Object.values(ASPETTO.gear).flatMap(g => Object.values(g).flatMap(pezzi => Object.values(pezzi).flat()))),
  fogli: new Set(Object.keys(ASPETTO.gear).flatMap(id => [ASPETTO.unita[id].foglio, ASPETTO.borgo.passi[id]])),

  // Una copia su tela, che si può ridisegnare
  tela(...immagini) {
    const [{ width, height }] = immagini, t = Object.assign(document.createElement('canvas'), { width, height }), c = t.getContext('2d');
    for (const i of immagini) c.drawImage(i, 0, 0);
    return t;
  },
  // Il disegno di un pezzo al suo livello, o niente se non ce l'ha
  // Un disegno per ogni tappa della sua crescita, che si mette dal primo livello di quella tappa; il primo è di chi non l'ha ancora comprato
  pezzo(pezzi, id, livello) { const fogli = pezzi[id], tappa = livello ? D.gear[id].prime.findIndex(n => n >= livello) + 1 : 0; return fogli && fogli[Math.min(tappa, fogli.length - 1)]; },

  // Dopo ogni cambio di progressi. Ridisegna solo chi è cambiato
  aggiorna(textures, { gear, equip }) {
    for (const [id, pezzi] of Object.entries(ASPETTO.gear)) {
      const di = (quali, slot) => this.pezzo(pezzi[quali], equip[id][slot], gear[equip[id][slot]]);
      const arma = di('arma', 'arma'), armatura = di('armatura', 'armatura'), passi = di('passi', 'armatura');
      if (arma && armatura) this.disegna(textures, ASPETTO.unita[id].foglio, [armatura, arma], 3);
      if (passi) this.disegna(textures, ASPETTO.borgo.passi[id], [passi], 1);
    }
  },
  // Un pezzo da solo, ritagliato in un quadro l x a: un'arma al centro, un'armatura dal collo in giù. Niente se non c'è disegnato nulla. Restituisce il nome dell'immagine
  vetrina(textures, foglio, unita, slot, l, a) {
    const chiave = 'vetrina-' + foglio;
    if (this.vuote.has(chiave)) return null;
    if (textures.exists(chiave)) return chiave;
    const t = Object.assign(document.createElement('canvas'), { width: unita.largo, height: unita.alto }), c = t.getContext('2d', { willReadFrequently: true });
    this.strati(c, [foglio], unita);
    const { data } = c.getImageData(0, 0, t.width, t.height), pieni = [];
    for (let i = 3; i < data.length; i += 4) if (data[i]) pieni.push([(i >> 2) % t.width, Math.floor((i >> 2) / t.width)]);
    if (!pieni.length) { this.vuote.add(chiave); return null; }
    const [xs, ys] = [0, 1].map(k => pieni.map(q => q[k])), centro = v => (Math.min(...v) + Math.max(...v) + 1) / 2;
    const x = Math.round(centro(xs) - l / 2), y = slot === 'arma' ? Math.round(centro(ys) - a / 2) : unita.testa[1] + 15;
    const q = textures.createCanvas(chiave, l, a);
    q.context.drawImage(t, -x, -y);
    q.refresh();
    return chiave;
  },
  vuote: new Set(),
  // Il personaggio fermo con quel gear addosso, senza toccare il suo foglio. Restituisce il nome dell'immagine
  prova(textures, id, equip, gear) {
    const pezzi = ASPETTO.gear[id], u = ASPETTO.unita[id], chiave = 'prova-' + id, [arma, armatura] = ['arma', 'armatura'].map(s => this.pezzo(pezzi[s], equip[s], gear[equip[s]]));
    if (!arma || !armatura) return null;
    const q = textures.exists(chiave) ? textures.get(chiave) : textures.createCanvas(chiave, u.largo, u.alto);
    q.context.clearRect(0, 0, u.largo, u.alto);
    this.strati(q.context, [armatura, arma], u);
    q.refresh();
    return chiave;
  },
  // Il primo fotogramma, uno strato sopra all'altro
  strati(c, nomi, { largo, alto }) {
    for (let i = 0; i < 3; i++) for (const n of nomi) for (const im of this.immagini.get(n)) c.drawImage(im, i * im.width / 3, 0, largo, alto, 0, 0, largo, alto);
  },
  // Gli strati di ogni immagine stanno uno accanto all'altro e si alternano, dal fondo
  disegna(textures, foglio, nomi, strati) {
    const chiave = nomi.join();
    if (this.addosso.get(foglio) === chiave) return;
    const { source: [sorgente] } = textures.get(foglio), { width: l, height: a } = sorgente.image, c = sorgente.image.getContext('2d');
    c.clearRect(0, 0, l, a);
    for (let i = 0; i < strati; i++) for (const n of nomi) for (const im of this.immagini.get(n)) c.drawImage(im, i * l, 0, l, a, 0, 0, l, a);
    sorgente.update();
    this.addosso.set(foglio, chiave);
  },
};
