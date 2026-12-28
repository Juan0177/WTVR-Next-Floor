/* MATTONI: scritte, riquadri, icone e barre con cui si disegnano il pannello dello scontro e le schermate. */
const CORPO = 16;                             // misura nominale del carattere una volta diventato immagine

// Il browser lo concede solo al rilascio del dito. Su iPhone non esiste: lì il tasto non compare
const schermoIntero = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

class Mattoni {
  constructor(scena, profondita) {
    this.scena = scena;
    this.creaCarattere();
    this.fondo = scena.add.graphics().setDepth(profondita);
    this.pezzi = scena.add.container(0, 0).setDepth(profondita + 1);
  }
  pulisci() { this.fondo.clear(); this.pezzi.removeAll(true); }

  // --- Carattere: ogni lettera diventa pixel pieni, senza bordi ammorbiditi ---
  creaCarattere() {
    if (this.scena.cache.bitmapFont.has('carattere')) return;
    const { corpo } = ASPETTO.carattere, COLONNE = 16, CELLA = 24;
    const lettere = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...Array.from({ length: 64 }, (_, i) => String.fromCharCode(192 + i)), ...'−’·…→\u00A0'];
    const tela = this.scena.textures.createCanvas('carattere', COLONNE * CELLA, Math.ceil(lettere.length / COLONNE) * CELLA);
    const c = tela.context;
    c.font = `${corpo}px Pixel`;
    c.fillStyle = '#fff';
    c.textBaseline = 'alphabetic';
    let xml = `<font><info face="Pixel" size="${CORPO}"/><common lineHeight="${ASPETTO.carattere.riga}"/><chars>`;
    lettere.forEach((l, i) => {
      const x = (i % COLONNE) * CELLA, y = Math.floor(i / COLONNE) * CELLA;
      c.fillText(l, x + 2, y + 16);
      xml += `<char id="${l.charCodeAt(0)}" x="${x}" y="${y}" width="${CELLA}" height="${CELLA}" xoffset="-2" yoffset="-5" xadvance="${Math.round(c.measureText(l).width)}"/>`;
    });
    const im = c.getImageData(0, 0, tela.width, tela.height);
    for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
    c.putImageData(im, 0, 0);
    tela.refresh();
    const dati = Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(new DOMParser().parseFromString(xml + '</chars></font>', 'text/xml'), tela.get());
    this.scena.cache.bitmapFont.add('carattere', { data: dati, texture: 'carattere', frame: null });
  }
  scritta(x, y, testo, colore, scala = 1) {
    return this.scena.add.bitmapText(x, y, 'carattere', testo, CORPO * scala).setTint(colore);
  }
  larga(testo) {
    const car = this.scena.cache.bitmapFont.get('carattere').data.chars;
    return [...testo].reduce((t, l) => t + (car[l.charCodeAt(0)]?.xAdvance || 0), 0);
  }
  aCapo(testo, largo) {
    return testo.split('\n').flatMap(riga => {
      const righe = [''];
      for (const p of riga.split(' ')) {
        const prova = righe.at(-1) ? righe.at(-1) + ' ' + p : p;
        if (this.larga(prova) > largo && righe.at(-1)) righe.push(p); else righe[righe.length - 1] = prova;
      }
      return righe;
    });
  }

  testo(x, y, t, colore = ASPETTO.colori.testo, scala = 1) { const o = this.scritta(x, y, t, colore, scala); this.pezzi.add(o); return o; }
  // Una riga con le parole da spiegare sottolineate. segna riceve il riquadro da toccare e la parola
  sottolinea(x, y, parole, segna) {
    for (const { id, prima, parola } of parole) {
      const X = x + this.larga(prima), l = this.larga(parola);
      this.fondo.fillStyle(ASPETTO.colori.intesa);
      this.fondo.fillRect(X, y + 11, l - 1, 1);
      segna({ x: X - 4, y: y - 5, l: l + 8, a: 21 }, id);
    }
  }
  icona(x, y, nome, scala = 1) {
    const o = this.scena.add.image(x, y, ASPETTO.icone.foglio, ASPETTO.icone.nomi.indexOf(nome)).setOrigin(0).setScale(scala);
    this.pezzi.add(o);
    return o;
  }
  scheda(x, y, l, a, fondo, bordo, g = this.fondo, spesso = 1) {   // riquadro con gli angoli smussati di un pixel
    g.fillStyle(bordo); g.fillRect(x + 1, y, l - 2, a); g.fillRect(x, y + 1, l, a - 2);
    g.fillStyle(fondo); g.fillRect(x + spesso, y + spesso, l - spesso * 2, a - spesso * 2);
  }
  barra(g, x, y, l, a, parte, colore, vuoto = ASPETTO.colori.vitaVuota) {
    g.fillStyle(0x14111c); g.fillRect(x - 1, y - 1, l + 2, a + 2);
    g.fillStyle(vuoto); g.fillRect(x, y, l, a);
    g.fillStyle(colore); g.fillRect(x, y, parte > 0 ? Math.max(1, Math.round(l * parte)) : 0, a);
  }
  ritratto(x, y, u, lato = 20) {
    const a = aspettoDi(u.tipo), o = this.scena.add.image(x + lato / 2, y + lato / 2, a.foglio, 'testa').setFlipX((a.guarda === 'destra') !== (u.lato === 'eroi'));
    this.pezzi.add(o);
    return o;
  }
  colore(u) { return Phaser.Display.Color.HexStringToColor((DATI.personaggi[u.tipo] || DATI.nemici[u.tipo]).colore).color; }
}
