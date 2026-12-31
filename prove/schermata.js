// Le schermate della versione grafica senza disegnarle: un Phaser finto e un foglio che segna dove finisce ogni pezzo. Lo usano tab.js e scheda.js
const fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = JSON.parse(leggi('lib/carattere.json'));
for (const f of ['testi.js', 'testi-scuola.js', 'testi-consigli.js']) new Function('TESTI', leggi(f))(TESTI);
const Controller = { fuoco: null };          // finto: chi vuole quello vero ci collega il suo
const Phaser = { Scene: class {}, Display: { Color: { HexStringToColor: () => ({ color: 0 }) } } };
const { Schermate, Foglio, Partita, R, Valute, Quest } = new Function('ASPETTO', 'DATI', 'TESTI', 'traduci', 'creaRegole', 'Phaser', 'Effetti', 'Controller', 'location', 'Vestiti', 'aspettoDi',
  ['mappe.js', 'mattoni.js', 'valute.js', 'stati.js', 'glossario.js', 'elenco-quest.js', 'partita.js', 'schermate.js', 'scuola.js', 'consigli.js', 'scheda.js', 'squadra.js', 'salvate.js', 'resoconto.js', 'fine.js', 'negozio.js', 'bottega.js', 'substat.js', 'pezzo.js', 'bestiario.js', 'pagina-quest.js', 'quadro-mappa.js', 'pagina-mappa.js', 'buff.js', 'gilda.js', 'schieramento.js', 'stampede.js', 'casa.js', 'cima.js', 'finale.js', 'mezzanino.js', 'ingaggi.js'].map(leggi).join('\n') + '; return { Schermate, Foglio, Partita, R, Valute, Quest };')(ASPETTO, DATI, TESTI, traduci, creaRegole, Phaser, { tocco: f => f(), fai() {}, evento() {} }, Controller, { search: '' }, { pezzo: () => null, prova: () => null }, id => ASPETTO.unita[id]);

// Phaser che non disegna, e un foglio che segna dove finisce ogni pezzo
const finto = type => new Proxy({ type }, { get: (o, k, io) => o[k] ?? (() => io) });
const add = { graphics: () => finto('Graphics'), image: () => finto('Image'), bitmapText: () => finto('BitmapText'), rectangle: () => finto('Rectangle'),
  container: () => ({ lista: [], get last() { return this.lista.at(-1); }, setDepth() { return this; }, add(o) { this.lista.push(o); }, getAll() { return this.lista; }, removeAll() { this.lista = []; } }) };
const chars = Object.fromEntries(avanza.map(([c, xAdvance]) => [c, { xAdvance }])), cache = { bitmapFont: { has: () => true, get: () => ({ data: { chars } }) } };
class Segnato extends Foglio {
  ripulisci(...dove) { super.ripulisci(...dove); Object.assign(this, { schede: [], scritte: [], pulsanti: [] }); }
  scheda(x, y, l, a, ...altro) { this.schede.push({ x, y, l, a }); super.scheda(x, y, l, a, ...altro); }
  testo(x, y, t, ...altro) { this.scritte.push({ x, y, l: this.larga(t), a: 11, t }); return super.testo(x, y, t, ...altro); }
  bottone(x, y, l, a, t, azione, come = {}) { this.pulsanti.push({ x, y, l, a, t, spento: !!come.spento }); super.bottone(x, y, l, a, t, azione, come); }
}
// disegna(S): che cosa si rifà a ogni tocco. nomi: quelli scelti da chi gioca
function schermata(lingua, largo, alto, disegna, nomi = {}, tocca = true) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: R.nuoviProgressi(), riserve: [], scene: [], scoperte: [], lezioni: [], consigliVisti: [], quest: Quest.nuovo(), salvati: 0, salva() { this.salvati++; }, borgo: { tocca },
    stanza: { formato: ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto) } });
  p.squadra = p.squadraNuova();
  Object.assign(p.squadra.nomi, nomi);
  const S = Object.assign(Object.create(Schermate.prototype), { partita: p, add, cache, luogo: 'torre', scorre: 0, scorreX: 0, velocita: 0, velocitaX: 0, massimo: 0, massimoX: 0, zoom: 1, spiegazione: { aperta: null }, taglio: Object.assign(finto(), { x: 0, y: 0, width: largo, height: alto }), sopra: finto(), torreVista: finto() });
  S.cornice = new Segnato(S); S.corpo = new Segnato(S);
  Object.assign(S, { parte: null, ultiVista: null, slotAperto: null });   // come appena aperta
  S.rifai = () => { Object.assign(S, { apriParte: null, passaParte: null, elencoUlti: null, prendiUlti: null, prendiMax: null, tastiSalvate: null, elencoPezzi: null, prendiSubstat: null, lasciaSubstat: null, tastiSubstat: null, tastiPezzo: null, indietro: null }); S.cornice.ripulisci(0, 0, largo); S.corpo.ripulisci(8, 45, S.corpo.spazio ?? largo - 16); disegna(S); };
  return S;
}
const dentro = (q, r) => q.x >= r.x && q.x + q.l <= r.x + r.l && q.y >= r.y && q.y + q.a <= r.y + r.a;

module.exports = { Controller, ASPETTO, DATI, TESTI, R, Partita, Valute, Quest, schermata, dentro };
