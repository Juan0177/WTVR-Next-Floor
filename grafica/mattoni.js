/* MATTONI: scritte, riquadri, icone e barre con cui si disegnano il pannello dello scontro e le schermate. */
const inScena = u => (u.faseDue && aspettoDi(u.tipo).inverno) || (u.chiusa === false && aspettoDi(u.tipo).aperta) || (u.barra % 2 === 0 && aspettoDi(u.tipo).pietra) || aspettoDi(u.tipo).barre?.[u.barra] || u.chi || u.tipo;    // chi: uno della squadra preso da un boss. chi cambia stagione, o faccia con la barra di vita, o ha perso la valigia, ha un altro sprite
const CORPO = 16;                             // misura nominale del carattere una volta diventato immagine

// Il browser lo concede solo al rilascio del dito. Su iPhone non esiste: lì il tasto non compare
const schermoIntero = () => !Controller.negato() && (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

// L'icona di una skill dice che cosa fa: colpisce come colpisce chi la usa, cura, protegge...
const iconaSkill = (eroe, id) => {
  const k = D.skill[id], a = aspettoDi(eroe);
  return D.personaggi[eroe]?.elemento || D.personaggi[eroe]?.dopo ? ASPETTO.mosse[id].icona : k.benedice ? 'benedizione' : k.molt ? a.icona || a.modo : k.para ? 'granito' : k.apposta ? 'agguato' : k.provoca ? 'provoca' : k.copre ? 'parata' : k.raduna ? ASPETTO.mosse[id].icona : k.braci ? 'braci' : 'cura';
};

class Mattoni {
  constructor(scena, profondita) {
    this.scena = scena;
    this.creaCarattere();
    this.fondo = scena.add.graphics().setDepth(profondita);
    this.pezzi = scena.add.container(0, 0).setDepth(profondita + 1);
  }
  pulisci() { this.fondo.clear(); this.pezzi.removeAll(true); }

  // --- Carattere: le lettere sono già disegnate nel foglio, uguali su ogni sistema ---
  creaCarattere() {
    if (this.scena.cache.bitmapFont.has('carattere')) return;
    const { foglio, riga, colonne, cella } = ASPETTO.carattere;
    const lettere = PASSI.map(([codice, passo], i) =>
      `<char id="${codice}" x="${i % colonne * cella}" y="${Math.floor(i / colonne) * cella}" width="${cella}" height="${cella}" xoffset="-2" yoffset="-5" xadvance="${passo}"/>`);
    const xml = `<font><info face="Pixel" size="${CORPO}"/><common lineHeight="${riga}"/><chars>${lettere.join('')}</chars></font>`;
    const dati = Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(new DOMParser().parseFromString(xml, 'text/xml'), this.scena.textures.getFrame(foglio));
    this.scena.cache.bitmapFont.add('carattere', { data: dati, texture: foglio, frame: null });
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
  // I debiti di una squadra nel Pozzo: una tacca per ognuno che può avere, piene quelle che ha
  tacche(x, y, piene, quante) {
    for (let i = 0; i < quante; i++) {
      this.fondo.fillStyle(ASPETTO.colori.bordo); this.fondo.fillRect(x + i * 6, y, 5, 10);
      this.fondo.fillStyle(i < piene ? ASPETTO.colori.oro : ASPETTO.colori.spento); this.fondo.fillRect(x + i * 6 + 1, y + 1, 3, 8);
    }
  }
  // Il dorso di una carta: tinta piena, un filo d'oro e una maschera
  dorso(x, y, l, a, viva = true, maschera = true) {
    const D = ASPETTO.carte.dorso, g = this.fondo;
    this.scheda(x, y, l, a, viva ? D.fondo : D.spento, viva ? D.bordo : D.bordoSpento, g, 2);
    if (l < 24) return;
    g.fillStyle(viva ? D.filo : D.bordoSpento); g.fillRect(x + 5, y + 5, l - 10, a - 10);
    g.fillStyle(viva ? D.fondo : D.spento); g.fillRect(x + 6, y + 6, l - 12, a - 12);
    if (!maschera) return;
    const o = this.icona(x + Math.floor((l - 13) / 2), y + Math.floor((a - 13) / 2), 'posa');
    if (!viva) o.setAlpha(0.45);
  }
  barra(g, x, y, l, a, parte, colore, vuoto = ASPETTO.colori.vitaVuota) {
    g.fillStyle(0x14111c); g.fillRect(x - 1, y - 1, l + 2, a + 2);
    g.fillStyle(vuoto); g.fillRect(x, y, l, a);
    g.fillStyle(colore); g.fillRect(x, y, parte > 0 ? Math.max(1, Math.round(l * parte)) : 0, a);
  }
  ritratto(x, y, u, lato = 20) {
    const a = aspettoDi(inScena(u)), o = this.scena.add.image(x + lato / 2, y + lato / 2, a.foglio, 'testa').setFlipX((a.guarda === 'destra') !== (u.lato === 'eroi'));
    this.pezzi.add(o);
    return o;
  }
  // sfondo: per chi è scuro quanto il suo colore, e davanti a quello non si vedrebbe
  colore(u) { return ASPETTO.unita[u.tipo]?.sfondo ?? Phaser.Display.Color.HexStringToColor((D.personaggi[u.tipo] || D.nemici[u.tipo]).colore).color; }
}
