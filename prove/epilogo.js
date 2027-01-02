// La scena con cui finisce una run, vinta o persa, e i trionfi delle zone: node --test prove/epilogo.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata } = require('./schermata'), D = R.dati, leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const { PERCUSSIONI, RUMORI, EVENTI } = Object.assign(global, require('../grafica/effetti.js')), { SCALETTA, BRANI } = Object.assign(global, require('../grafica/brani.js'));
Object.assign(global, require('../grafica/sintesi.js'));
const { Musica } = require('../grafica/musica.js'), png = require('../grafica/strumenti/png.js');
Object.assign(global, { D, R });
const FORMATI = [[640, 360], [360, 640]], LINGUE = Object.keys(TESTI), SEI = require('./carica').seiGilda(DATI), ZONE = Object.keys(D.regioni), E = ASPETTO.epilogo;
const quali = (l, a, fermi) => `${l}x${a}${fermi ? ', con meno movimento' : ''}`;

/* La stanza vera, con sotto un Phaser finto: il tempo lo fa scorrere la prova, e ogni oggetto controlla quello che riceve.
   Niente trasparenze (0 e 1 sì: è non vederlo affatto), niente sfumature, solo numeri veri. Un metodo che qui non c'è si ferma da solo: se in Phaser esiste, va aggiunto */
const vero = v => (Array.isArray(v) ? v.every(vero) : Number.isFinite(v)), numeri = (...n) => { if (!vero(n)) assert.fail(`coordinate vere: ${n.flat().map(String)}`); };
const colore = c => { if (!(Number.isInteger(c) && c >= 0 && c <= 0xffffff)) assert.fail(`colore pieno: ${c}`); };
const pieno = a => { if (![undefined, 0, 1].includes(a)) assert.fail(`niente trasparenze: ${a}`); };
const suoni = [];
let fermi = false, mondo = null;              // mondo: la stanza che si sta provando, a cui gli oggetti chiedono l'ora
class Cosa {
  constructor(type, x = 0, y = 0, altro = {}) {
    Object.assign(this, { type, x, y, active: true, visible: true, scaleX: 1, scaleY: 1, originX: 0.5, originY: 0.5, displayOriginX: 0, displayOriginY: 0, depth: 0, width: 640, height: 360, flipX: false, angle: 0, rotation: 0, texture: { key: '' }, frame: { name: '' }, sente: [], lista: [], velato: 1,
      anims: { timeScale: 1, setProgress() {}, stop: () => this.stop(), pause() {}, resume() {} } }, altro);
  }
  get scale() { return this.scaleX; }
  set scale(v) { numeri(v); this.scaleX = this.scaleY = v; }
  get alpha() { return this.velato; }
  set alpha(v) { pieno(v); this.velato = v; }
  setAlpha(v = 1) { this.alpha = v; return this; }
  setPosition(x, y = x) { numeri(x, y); return Object.assign(this, { x, y }); }
  setX(x) { return this.setPosition(x, this.y); }
  setY(y) { return this.setPosition(this.x, y); }
  setScale(x, y = x) { numeri(x, y); return Object.assign(this, { scaleX: x, scaleY: y }); }
  setOrigin(x = 0.5, y = x) { numeri(x, y); return Object.assign(this, { originX: x, originY: y }); }
  setSize(l, a) { numeri(l, a); return Object.assign(this, { width: l, height: a }); }
  setTint(c) { colore(c); this.tinta = c; return this; }
  setFillStyle(c, a) { colore(c); pieno(a); return this; }
  setDepth(d) { numeri(d); this.depth = d; return this; }
  setRotation(r) { numeri(r); this.rotation = r; return this; }
  setAngle(r) { numeri(r); this.angle = r; return this; }
  setFlipX(v) { this.flipX = !!v; return this; }
  setFlipY(v) { this.flipY = !!v; return this; }
  setVisible(v) { this.visible = !!v; return this; }
  setScrollFactor(x) { this.scrollFactorX = x; return this; }
  setTexture(key) { this.texture = { key }; return this; }
  setInteractive() { this.input = { enabled: true }; return this; }
  // I gesti
  on(nome, f) { this.sente.push({ nome, f }); return this; }
  once(nome, f) { this.sente.push({ nome, f, una: true }); return this; }
  off(nome) { this.sente = this.sente.filter(s => s.nome !== nome); return this; }
  emit(nome, ...a) { for (const s of [...this.sente]) if (s.nome === nome) { if (s.una) this.sente.splice(this.sente.indexOf(s), 1); s.f(...a); } }
  // Le animazioni: solo quelle che esistono, e finiscono quando devono
  play(chiave) {
    assert.ok(this.active, 'un\'animazione su chi non c\'è più');
    const key = chiave.key || chiave, an = mondo.trame.get(key), mia = this.corre = {};
    assert.ok(an, `animazione: ${key}`);
    this.trama = key;
    if (!an.ripeti) mondo.time.delayedCall(an.ms / this.anims.timeScale, () => { if (this.active && this.corre === mia) this.emit('animationcomplete', { key }); });
    return this;
  }
  playReverse(chiave) { return this.play(chiave); }
  stop() { this.corre = null; return this; }
  // I contenitori
  add(o) { this.lista.push(...[o].flat()); return this; }
  remove(o, via) { this.lista = this.lista.filter(q => q !== o); if (via) o.destroy(); return this; }
  removeAll(via) { if (via) for (const o of this.lista) o.destroy(); this.lista = []; return this; }
  getAll() { return this.lista; }
  get last() { return this.lista.at(-1); }
  destroy() { this.active = false; this.sente = []; for (const o of this.lista) o.destroy(); }
}
for (const k of ['setTintMode', 'clearTint', 'setCrop', 'setFrame', 'setBlendMode', 'setSizeToFrame', 'setName']) Cosa.prototype[k] = function () { return this; };
class Penna extends Cosa {
  constructor() { super('Graphics'); }
  clear() { return this; }
  fillStyle(c, a) { colore(c); if (a !== undefined && a !== 1) assert.fail(`niente trasparenze: ${a}`); return this; }
  lineStyle(l, c, a) { numeri(l); return this.fillStyle(c, a); }
  fillPoints(p) { for (const q of p) numeri(q.x, q.y); return this; }
}
for (const k of ['fillRect', 'fillTriangle', 'fillEllipse', 'fillCircle', 'strokeRect', 'lineBetween']) Penna.prototype[k] = function (...n) { numeri(n); return this; };
const Phaser = { Scene: class {}, TintModes: { FILL: 1, MULTIPLY: 0, SCREEN: 2 }, BlendModes: { MULTIPLY: 2 }, Display: { Color: { HexStringToColor: c => ({ color: parseInt(c.slice(1), 16) }) } },
  Math: { Between: (a, b) => Math.floor(a + Math.random() * (b - a + 1)), FloatBetween: (a, b) => a + Math.random() * (b - a), Clamp: (v, a, b) => Math.max(a, Math.min(b, v)), Wrap: (v, a, b) => a + ((v - a) % (b - a) + (b - a)) % (b - a) } };
class Vuoto { constructor() { this.legenda = { disegna() {} }; this.regione = null; } disegna() {} disponi() {} segui() {} scorri() {} nascondi(si) { this.nascosto = si; } }

const pagina = lingua => schermata(lingua, 640, 360, () => {}), Foglio = Object.getPrototypeOf(pagina('it').corpo.constructor);
// Tutto nello stesso ordine della pagina: se due file danno lo stesso nome a due cose, si ferma qui
const FILE = ['luci', 'regia', 'coreografie', 'mosse', 'coreografie-gilda', 'coreografie-alternative', 'coreografie-insieme', 'coreografie-sole', 'coreografie-storia-nuovi', 'coreografie-gilda-nuovi', 'stanza', 'trionfi', 'trionfi-alti', 'epilogo'], riga = (f, inizio) => leggi(f).split('\n').find(r => r.startsWith(inizio));
const { Stanza, Epilogo, TRIONFI } = new Function('ASPETTO', 'DATI', 'TESTI', 'D', 'R', 'Phaser', 'Effetti', 'Foglio', 'Partita', 'Pannello', 'Introduzione', 'Parata', 'Carte', 'Qte', 'matchMedia', 'document',
  [riga('mattoni.js', 'const inScena'), riga('stati.js', 'const furioso'), ...FILE.map(f => leggi(f + '.js'))].join('\n') + '; return { Stanza, Epilogo, TRIONFI };')(
  ASPETTO, DATI, TESTI, D, R, Phaser, { fai: s => suoni.push(s), tocco: f => f(), evento() {} }, Foglio, class { constructor() { return mondo.partita; } }, Vuoto, Vuoto, Vuoto, Vuoto, Vuoto, () => ({ matches: fermi }), {});

// Una partita finita, nella sua stanza. prepara(p): che cosa cambia prima che chi c'è entri in scena
function stanza({ stato, lingua = 'it', formato: [largo, alto] = FORMATI[0], ferma = false, nemici = [], capo = null, prepara = () => {} }) {
  fermi = ferma;
  const pag = pagina(lingua), p = pag.partita, attese = new Set(), mosse = new Set(), S = Object.create(Stanza.prototype);
  mondo = S;
  Object.assign(p, { stato, vista: new Map(), schermate: pag, progressi: progressi(), ultimoCaduto: null, giro: 0, stanza: S });
  const nuova = o => { S.tutte.push(o); return o; };
  Object.assign(S, { partita: p, trame: new Map(), tutte: [], cache: pag.cache, ferme: false, tasti: [] });
  Object.assign(S, {
    add: { graphics: () => nuova(new Penna()), image: (x, y, key) => nuova(new Cosa('Image', x, y, { texture: { key } })), sprite: (x, y, key) => nuova(new Cosa('Sprite', x, y, { texture: { key } })), container: (x, y) => nuova(new Cosa('Container', x, y)), zone: (x, y) => nuova(new Cosa('Zone', x, y)),
      ellipse: (x, y, l, a, c, o) => { numeri(x, y, l, a); colore(c); pieno(o); return nuova(new Cosa('Ellipse', x, y, { width: l, height: a })); }, rectangle: (x, y, l, a, c, o) => { numeri(x, y, l, a); if (c !== undefined) colore(c); pieno(o); return nuova(new Cosa('Rectangle', x, y, { width: l, height: a })); },
      bitmapText: (x, y, _, testo, corpo) => { numeri(x, y, corpo); return nuova(new Cosa('BitmapText', x, y, { testo, scala: corpo / 16, originX: 0, originY: 0 })); } },
    time: { now: 0, delayedCall(ms, f) { numeri(ms); const a = { ms, f, remove: () => attese.delete(a) }; attese.add(a); return a; } },
    tweens: { add({ targets, duration, ease, onUpdate, onComplete, ...verso }) { numeri(duration); for (const v of Object.values(verso)) numeri(v); mosse.add({ chi: [targets].flat(), duration, onUpdate, onComplete, verso, t: 0 }); }, killTweensOf(o) { for (const m of [...mosse]) if (m.chi.includes(o)) mosse.delete(m); }, pauseAll() { S.ferme = true; }, resumeAll() { S.ferme = false; } },
    anims: { exists: key => S.trame.has(key), create: ({ key, frameRate, repeat, frames }) => S.trame.set(key, { ms: frames / frameRate * 1000, ripeti: repeat === -1 }), generateFrameNumbers: (_, q) => q ? q.end - q.start + 1 : 6, pauseAll() {}, resumeAll() {} },
    textures: { exists: () => true, get: () => ({ has: () => true, add() {} }), createCanvas: () => ({ context: { fillRect() {} }, refresh() {}, setSize() {}, get: () => null }), getFrame: () => null },
    input: { keyboard: { on: (_, f) => S.tasti.push(f) } }, cameras: { main: { scrollX: 0, scrollY: 0, setScroll(x, y) { numeri(x, y); Object.assign(this, { scrollX: x, scrollY: y }); } } },
  });
  S.init({ formato: ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto) });
  S.create();
  p.pannello = S.pannello;
  // La mappa delle luci non si disegna: si guarda solo che i colori e i raggi siano veri
  S.luci.disegna = function () { assert.match(this.buio, /^#[0-9a-f]{6}$/); for (const l of this.accese) { assert.ok(ASPETTO.luci.tinte[l.tinta], `luce: ${l.tinta}`); assert.equal(l.raggi.length, 3); numeri(l.raggi, l.forza, l.giu, l.dove.x, l.dove.y, l.dy); } };
  prepara(p);
  p.arreda();
  const primi = [...nemici];
  stato.nemici = [...nemici, ...(capo ? [capo] : [])];
  for (const u of [...stato.eroi, ...stato.nemici]) p.vista.set(u.id, { ...u });
  for (const u of stato.eroi) S.entra(u, 'eroi');
  for (const n of primi) S.entra(n, primi.length);
  if (capo) S.entra(capo, 'capo');
  const passo = async (ms = 16) => {
    S.time.now += ms;
    for (const a of [...attese]) if ((a.ms -= ms) <= 0) { attese.delete(a); a.f(); }
    if (!S.ferme) for (const m of [...mosse]) {
      m.da ??= m.chi.map(o => Object.fromEntries(Object.keys(m.verso).map(k => [k, o[k]])));
      const k = Math.min(1, (m.t += ms) / Math.max(1, m.duration));
      m.chi.forEach((o, i) => { for (const [q, v] of Object.entries(m.verso)) { numeri(m.da[i][q]); o[q] = m.da[i][q] + (v - m.da[i][q]) * k; } });
      m.onUpdate?.();
      if (k === 1) { mosse.delete(m); m.onComplete?.(); }
    }
    S.update(S.time.now, ms);
    await new Promise(setImmediate);          // chi aspettava va avanti
  };
  // Fa scorrere il tempo finché la promessa si risolve, e dice quanto ci ha messo. guarda: a ogni fotogramma
  const gioca = async (promessa, massimo = 12000, guarda = () => {}) => {
    let finita = false, errore = null, t = 0;
    promessa.then(() => { finita = true; }, e => { errore = e; });
    await new Promise(setImmediate);
    for (; !finita && !errore && t < massimo; t += 16) { await passo(); if (!finita) guarda(t); }
    if (errore) throw errore;
    assert.ok(finita, `finisce entro ${massimo} ms`);
    return t;
  };
  const passano = async ms => { for (let t = 0; t < ms; t += 16) await passo(); };
  return { S, p, pag, E: S.epilogo, G: S.regia, gioca, passano, passo };
}

// --- Le partite ---
function progressi() {
  const p = R.nuoviProgressi();
  for (const m of [p.completate, p.vinti]) for (const id in m) m[id] = 3;
  Object.assign(p, { oro: 1e7, quest: 3, prove: 1 });
  p.stampede.vinte = 1;
  for (const id of R.unici) p.gear[id] = 1;
  require('./carica').sede(R, p); for (const id of SEI) R.arruola(p, id);
  for (let id; (id = R.reclutaInArrivo(p));) R.accogli(p, id);
  for (const id of p.reclute) R.lasciaRecluta(p, id);
  for (const id of ['chierica', 'pietra', 'fuochista', 'assassino']) R.scegliRecluta(p, id);
  return p;
}
const GIARDINO = 'giardino';                  // dove si va in due squadre
// quanti: chi è rimasto della prima squadra. persa: sono tutti a terra
function run(regione, { quanti = 4, persa = false } = {}) {
  const s = R.iniziaRun(progressi(), 7, false, regione);
  assert.ok(s, regione);
  if (quanti > s.eroi.length) s.eroi = [...s.eroi, ...R.iniziaRun(progressi(), 7, false, 'cripta').eroi.filter(e => !s.eroi.some(q => q.id === e.id))];
  s.eroi = s.eroi.slice(0, quanti);
  assert.equal(s.eroi.length, quanti);
  s.piano = R.pianiDi(regione).length;
  return finisce(s, persa);
}
function finisce(s, persa) {
  s.fase = persa ? 'sconfitta' : 'vittoria';
  if (persa) for (const e of s.eroi) e.pv = 0;
  return s;
}
const caduto = regione => ({ id: 'capo', tipo: D.regioni[regione].capo, lato: 'nemici', pv: 0, pvMax: 100, scudo: 0 });
const vivo = (tipo, i = 0, altro = {}) => ({ id: 'n' + i, tipo, lato: 'nemici', pv: 50, pvMax: 100, scudo: 0, ...altro });
const vinta = (regione, come = {}) => stanza({ stato: run(regione, come), capo: caduto(regione), ...come });
const persa = (come = {}) => stanza({ stato: run('cripta', { ...come, persa: true }), nemici: [vivo('scheletro', 0), vivo('scheletro', 1)], ...come });

const accese = S => [...S.luci.accese].filter(l => l !== S.torcia && !S.fisse.includes(l) && ![...S.attori.values()].some(a => a.luce === l));
// Che cosa resta quando la scena è finita, o interrotta: niente
const resti = ({ E, G, S, p }) => Object.entries({ attivo: E.attivo, 'pannello nascosto': p.pannello.nascosto, 'velo acceso': E.velo.input.enabled, 'sguardo x': Math.round(S.sguardo.x), 'sguardo y': Math.round(S.sguardo.y), pezzi: G.pezzi.size, copie: G.copie.size, fondale: G.cinema, scritte: E.pezzi.lista.length, pulsanti: E.tocchi.length })
  .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
const pulita = (q, dove) => assert.deepEqual(resti(q), [], dove);
const suonano = dove => { for (const s of suoni) assert.ok(RUMORI[s], `${dove}: ${s}`); suoni.length = 0; };

// --- 1. Quando tocca a lei ---
test('la vittoria è di chi finisce una zona, la sconfitta di chi non ha più nessuno in piedi', () => {
  const quale = (fase, pv, altro) => Epilogo.prototype.quale({ fase, eroi: pv.map(n => ({ pv: n })), ...altro });
  assert.equal(quale('vittoria', [3, 0]), 'vittoria');
  assert.equal(quale('sconfitta', [0, 0]), 'sconfitta');
  assert.equal(quale('sconfitta', [0, -4]), 'sconfitta');
  assert.equal(quale('sconfitta', [0, 1]), null);
  for (const fase of ['uscita', 'azione', 'avanza', 'buff', 'percorso', 'riposo', 'bivio', 'lato', 'parata']) assert.equal(quale(fase, [3, 0]), null, fase);
  for (const fase of ['vittoria', 'sconfitta']) assert.equal(quale(fase, [0], { scuola: 'prima' }), null, `a scuola: ${fase}`);
});
test('dove non tocca a lei non succede niente', async () => {
  for (const cambia of [s => { s.fase = 'uscita'; }, s => { s.scuola = 'prima'; }, s => { s.fase = 'sconfitta'; }]) {
    const q = vinta('cripta');
    cambia(q.p.stato);
    const durata = await q.gioca(q.E.racconta(q.p), 100);
    assert.ok(durata <= 16 && q.E.attivo === null && !q.p.pannello.nascosto);
  }
});

// --- 2. I trionfi ---
test('ogni zona ha il suo trionfo, con quattro tinte piene, e nessuno è di una zona che non c\'è', () => {
  assert.deepEqual(ZONE.filter(id => !TRIONFI[id]), [], 'zone senza trionfo');
  assert.deepEqual(Object.keys(TRIONFI).filter(id => id !== 'comune' && !D.regioni[id]), [], 'trionfi senza zona');
  assert.ok(TRIONFI.comune);
  for (const [id, { tinte, scena }] of Object.entries(TRIONFI)) {
    assert.equal(tinte.length, 4, id);
    tinte.forEach(colore);
    assert.equal(typeof scena, 'function', id);
    if (id !== 'comune') assert.notEqual(scena, TRIONFI.comune.scena, id);
  }
});

// --- 3. La scena di ogni trionfo ---
// Chi è sullo schermo ci resta: la figura intera di lato, i piedi in alto e in basso
function dentroSchermo({ S }, dove) {
  const { scrollX, scrollY } = S.cameras.main, { largo, alto } = S.formato;
  for (const a of S.attori.values()) if (a.eroe) {
    const x = a.x - scrollX, y = a.y - scrollY;
    assert.ok(a.vivo && a.sprite.visible, `${dove}: ${a.tipo} si vede`);
    assert.ok(x >= a.a.fianco / 2 && x <= largo - a.a.fianco / 2 && y > 0 && y <= alto, `${dove}: ${a.tipo} esce dallo schermo, ${Math.round(x)},${Math.round(y)}`);
  }
}
for (const id of [...ZONE, 'comune']) test(`trionfo: ${id}`, async () => {
  assert.ok(TRIONFI[id], 'non è ancora scritto');
  const regione = id === 'comune' ? 'cripta' : id;
  for (const formato of FORMATI) for (const ferma of [false, true]) for (const conCapo of [true, false]) {
    const q = vinta(regione, { formato, ferma, quanti: 5 }), { S, G } = q, eroi = [...S.attori.values()].filter(a => a.eroe), corpo = conCapo ? S.attori.get('capo') : undefined, [x, y] = S.formato.posti.capo, dove = quali(...formato, ferma) + (conCapo ? '' : ', senza il corpo del boss');
    S.epilogo.partita = q.p;
    await q.gioca(S.epilogo.bande());
    suoni.length = 0;
    const durata = await q.gioca(TRIONFI[id].scena({ G, S, eroi, capo: { x: corpo?.x ?? x, y: corpo?.y ?? y, petto: corpo?.petto ?? { x, y: y - 40 }, attore: corpo }, v: G.vista }), 6000, () => dentroSchermo(q, dove));
    assert.ok(durata <= 2600, `${dove}: dura ${durata} ms`);
    dentroSchermo(q, dove);
    suonano(dove);
  }
});

// --- 4. Le scene intere ---
const intera = async (q, massimo, dove) => {
  suoni.length = 0;
  const durata = await q.gioca(q.E.racconta(q.p));
  assert.ok(durata < massimo, `${dove}: dura ${durata} ms`);
  assert.ok(suoni.length, dove);
  suonano(dove);
  pulita(q, dove);
  await q.passano(1500);
  pulita(q, dove + ', dopo');
  assert.equal(accese(q.S).length, 0, `${dove}: una luce rimasta accesa`);
};
for (const regione of ZONE) test(`la vittoria finisce: ${regione}`, async () => {
  for (const formato of FORMATI) for (const ferma of [false, true]) await intera(vinta(regione, { formato, ferma }), 8000, quali(...formato, ferma));
});
test('la vittoria finisce con una, quattro o cinque persone, con qualcuno a terra e con due squadre', async () => {
  for (const formato of FORMATI) for (const ferma of [false, true]) {
    const dove = quali(...formato, ferma);
    for (const quanti of [1, 4, 5, 6]) await intera(vinta('cripta', { formato, ferma, quanti }), 8000, `${dove}, ${quanti} eroi`);
    const terra = vinta('cripta', { formato, ferma, prepara: p => { for (const e of p.stato.eroi.slice(1)) e.pv = 0; } });
    await intera(terra, 8000, `${dove}, tre a terra`);
    assert.ok([...terra.S.attori.values()].filter(a => a.eroe).every(a => a.vivo), 'si rialzano tutti');
    const due = vinta(GIARDINO, { formato, ferma }), { stato } = due.p;
    assert.ok(stato.schiera.altra.eroi.length > 1);
    assert.equal(due.E.presenti(stato).length, stato.eroi.length + stato.schiera.altra.eroi.length, 'nella foto ci sono tutte e due le squadre');
    await intera(due, 8000, `${dove}, due squadre`);
  }
});
test('la sconfitta finisce, con chiunque resti in piedi', async () => {
  for (const formato of FORMATI) for (const ferma of [false, true]) {
    const dove = quali(...formato, ferma), ultimo = p => { p.ultimoCaduto = p.stato.eroi.at(-1).id; };
    for (const quanti of [1, 4, 5, 6]) await intera(persa({ formato, ferma, quanti, prepara: ultimo }), 7000, `${dove}, ${quanti} eroi`);
    await intera(persa({ formato, ferma }), 7000, `${dove}, senza ultimo caduto`);
    await intera(persa({ formato, ferma, prepara: p => { p.ultimoCaduto = 'nessuno'; } }), 7000, `${dove}, un ultimo caduto che non è in scena`);
    await intera(persa({ formato, ferma, nemici: [], prepara: ultimo }), 7000, `${dove}, nessun nemico`);
    await intera(stanza({ formato, ferma, stato: run(GIARDINO, { persa: true }), nemici: [vivo('scheletro')] }), 7000, `${dove}, due squadre`);
    await intera(stanza({ formato, ferma, stato: run('cripta', { persa: true }), capo: { ...caduto('cripta'), pv: 40 } }), 7000, `${dove}, un boss`);
  }
});
test('ogni zona si perde: anche dove è giorno, o senza torcia', async () => {
  for (const regione of ZONE) for (const formato of FORMATI) await intera(stanza({ formato, stato: run(regione, { persa: true }), capo: { ...caduto(regione), pv: 40 } }), 7000, `${regione} ${quali(...formato)}`);
});
test('le bande nere non tagliano i piedi a nessuno', async () => {
  const tagliati = [];
  for (const [largo, alto] of FORMATI) for (const quanti of [4, 5]) {
    const q = vinta('cripta', { formato: [largo, alto], quanti });
    let rette = [];
    Object.assign(q.G.penne.schermo, { clear() { rette = []; }, fillRect(x, y, l, a) { rette.push([y, a]); } });
    q.E.partita = q.p;
    await q.gioca(q.E.bande());
    await q.passo();
    assert.deepEqual(rette.map(([y, a]) => [y <= 0, y + a >= alto]), [[true, false], [false, true]], 'una banda in cima e una in fondo');
    for (const a of q.S.attori.values()) { const sotto = Math.round(a.y - q.S.cameras.main.scrollY - rette[1][0]); if (a.eroe && sotto > 2) tagliati.push(`${largo}x${alto}, in ${quanti}: ${a.tipo} di ${sotto}`); }
  }
  assert.deepEqual(tagliati, []);
});

// --- 5. Saltarla ---
const CASI = { vittoria: come => vinta('cripta', come), sconfitta: come => persa(come) };
for (const [nome, nuova] of Object.entries(CASI)) {
  test(`${nome}: appena comincia non si salta, poi sì in ogni momento e non resta niente`, async () => {
    const guai = [];
    for (const ferma of [false, true]) for (const dopo of [E.quieta + 16, 900, 1300, 1700, 2100, 2500, 3100, 3700, 4500]) {
      const q = nuova({ ferma }), dove = `${nome}${ferma ? ' ferma' : ''}, dopo ${dopo} ms`;
      let finita = false;
      q.E.racconta(q.p).then(() => { finita = true; });
      assert.equal(q.E.attivo, nome);
      assert.ok(q.p.pannello.nascosto && q.E.velo.input.enabled);
      await q.passano(E.quieta - 40);
      assert.equal(q.E.salta(), false);
      await q.passo();
      assert.ok(q.E.attivo === nome && !finita, `${dove}: troppo presto`);
      await q.passano(dopo - q.S.time.now);
      if (finita) continue;                   // con meno movimento può essere più corta
      assert.equal(q.E.salta(), true);
      await new Promise(setImmediate);
      assert.ok(finita, `${dove}: si va avanti subito`);
      const { buio } = q.S.luci, nota = (quando, ...l) => { for (const g of l.flat()) guai.push(`${dove}${quando}: ${g}`); };
      nota('', resti(q));
      suoni.length = 0;
      await q.passano(5000);
      nota(', e poi', resti(q), accese(q.S).map(() => 'una luce rimasta accesa'), suoni.map(s => `suona ancora ${s}`), q.S.luci.buio === buio ? [] : 'la stanza cambia luce');
    }
    assert.deepEqual(guai, []);
  });
  test(`${nome}: si salta con un tocco, con il pulsante e con i tasti di sempre, non tenendoli premuti`, async () => {
    const tasto = (S, key, repeat = false) => { const e = { key, repeat }; for (const f of S.tasti) f(e); return e; };
    for (const [come, premi, vale] of [['tocco', q => q.E.velo.emit('pointerdown'), true], ['pulsante', q => q.E.tocchi[0].azione(), true], ['tasto tenuto', q => { tasto(q.S, 'Enter', true); }, false], ['tasto qualsiasi', q => { tasto(q.S, 'x'); }, false],
      ...['Enter', ' ', 'Escape', 'e'].map(k => [k, q => { const e = tasto(q.S, k); assert.equal(q.pag.tasto, e, 'la pagina che si apre non lo riprende'); }, true])]) {
      const q = nuova();
      let finita = false;
      q.E.racconta(q.p).then(() => { finita = true; });
      await q.passano(E.quieta + 100);
      premi(q);
      await new Promise(setImmediate);
      assert.equal(finita, vale, come);
    }
  });
  test(`${nome}: chi esce a metà, o gira lo schermo, non la lascia appesa`, async () => {
    const guai = [];
    for (const dopo of [0, 100, 300, 460, 900, 1900, 2300, 2900, 3600]) for (const [come, esci] of [['togli', q => { q.E.togli(); q.G.togli(); }], ['schermo girato', q => q.S.cambiaFormato(ASPETTO.formati.verticale.disponi(360, 640))]]) {
      const q = nuova(), dove = `${nome}, ${come} dopo ${dopo} ms`;
      let finita = false;
      q.E.racconta(q.p).then(() => { finita = true; });
      await q.passano(dopo);
      esci(q);
      await new Promise(setImmediate);
      assert.ok(finita, dove);
      for (const g of resti(q)) guai.push(`${dove}: ${g}`);
      await q.passano(5000);
      for (const g of [...resti(q), ...accese(q.S).map(() => 'una luce rimasta accesa')]) guai.push(`${dove}, e poi: ${g}`);
    }
    assert.deepEqual(guai, []);
  });
  test(`${nome}: chiamarla due volte non rompe niente`, async () => {
    const q = nuova(), finite = [];
    const una = q.E.racconta(q.p).then(() => finite.push(1));
    await q.passano(300);
    const altra = q.E.racconta(q.p).then(() => finite.push(2));
    await q.passo();
    assert.deepEqual([finite, q.E.attivo], [[1], nome], 'la prima finisce, la seconda va avanti');
    await q.gioca(Promise.all([una, altra]));
    pulita(q, nome);
    await q.gioca(q.E.racconta(q.p));           // e da capo, quando la prima è finita
    pulita(q, nome);
    q.E.togli(); q.E.togli();
    assert.equal(q.E.salta(), false);
    pulita(q, nome);
  });
}
test('saltato a metà, un trionfo non va avanti da solo dietro alla pagina', async () => {
  const guai = [];
  for (const regione of ZONE) for (const dopo of [600, 1200, 2000]) {
    const q = vinta(regione), fine = q.E.racconta(q.p), dove = `${regione}, dopo ${dopo} ms`;
    await q.passano(dopo);
    q.E.salta();
    await fine;
    suoni.length = 0;
    const { buio } = q.S.luci;
    await q.passano(4000);
    for (const g of [...resti(q), ...accese(q.S).map(() => 'una luce rimasta accesa'), ...suoni.map(s => `suona ancora ${s}`), ...(q.S.luci.buio === buio ? [] : ['la stanza cambia luce'])]) guai.push(`${dove}: ${g}`);
  }
  assert.deepEqual(guai, []);
});

// --- 6. I testi ---
const siCoprono = (q, r) => q.x < r.x + r.l && r.x < q.x + q.l && q.y < r.y + r.a && r.y < q.y + q.a;
// I fogli del gioco, letti pixel per pixel: qui conta dove c'è davvero del colore
const fogli = new Map(), foglio = nome => { if (!fogli.has(nome)) fogli.set(nome, png.leggi(fs.readFileSync(path.join(__dirname, '../grafica', nome)))); return fogli.get(nome); };
const LETTERE = JSON.parse(leggi('lib/carattere.json')), lettere = new Map();
// Dove una lettera comincia e finisce davvero, dall'alto della riga: gli accenti e le code sporgono
function lettera(c) {
  if (!lettere.has(c)) {
    const { colonne, cella } = ASPETTO.carattere, { l, px } = foglio(ASPETTO.carattere.foglio), i = LETTERE.findIndex(([codice]) => codice === c.charCodeAt(0)), r = { su: 99, giu: -99 };
    assert.ok(i >= 0, `lettera che non c'è: ${c}`);
    for (let y = 0; y < cella; y++) for (let x = 0; x < cella; x++) if (px[(Math.floor(i / colonne) * cella + y) * l + i % colonne * cella + x] >>> 24) { r.su = Math.min(r.su, y - 5); r.giu = Math.max(r.giu, y - 4); }
    lettere.set(c, { ...r, l: LETTERE[i][1] });
  }
  return lettere.get(c);
}
// Una scritta: il riquadro di tutta e quello di ogni lettera. Phaser centra quelle grandi sulla loro riga, alta 14
function riquadro(o) {
  const m = o.scala * o.scaleX, sue = [...o.testo].map(lettera), l = sue.reduce((t, c) => t + c.l, 0) * m, y = o.y - ASPETTO.carattere.riga * m * o.originY, su = Math.min(...sue.map(c => c.su)) * m;
  let x = o.x - l * o.originX;
  const r = { x, y: y + su, l, a: Math.max(...sue.map(c => c.giu)) * m - su, t: o.testo, sue: [] };
  for (const c of sue) { if (c.giu > c.su) r.sue.push({ x, y: y + c.su * m, l: c.l * m, a: (c.giu - c.su) * m }); x += c.l * m; }
  return r;
}
// Dove c'è del colore in chi sta fermo, in uno qualsiasi dei suoi fotogrammi
const sagome = new Map();
function sagoma(tipo) {
  if (!sagome.has(tipo)) {
    const a = ASPETTO.unita[tipo], an = a.animazioni.fermo, { l, px } = foglio(an.foglio || a.foglio), colonne = l / a.largo, punti = [];
    for (let y = 0; y < a.alto; y++) for (let x = 0; x < a.largo; x++) for (let n = an.da; n < an.da + an.quanti; n++) if (px[(Math.floor(n / colonne) * a.alto + y) * l + n % colonne * a.largo + x] >>> 24) { punti.push([x, y]); break; }
    const xs = punti.map(p => p[0]), ys = punti.map(p => p[1]);
    sagome.set(tipo, { punti, sx: Math.min(...xs), dx: Math.max(...xs) + 1, su: Math.min(...ys), giu: Math.max(...ys) + 1 });
  }
  return sagome.get(tipo);
}
// Una figura della foto di gruppo: il suo riquadro, e se qualcosa le sta davanti
function figura(o) {
  const [tipo] = o.trama.split('-'), a = ASPETTO.unita[tipo], { punti, sx, dx, su, giu } = sagoma(tipo), m = o.scaleX, X = o.x - o.originX * a.largo * m, Y = o.y - o.originY * a.alto * m;
  const r = { x: X + (o.flipX ? a.largo - dx : sx) * m, y: Y + su * m, l: (dx - sx) * m, a: (giu - su) * m, t: tipo };
  return { ...r, coperta: q => siCoprono(q, r) && punti.some(([x, y]) => siCoprono(q, { x: X + (o.flipX ? a.largo - 1 - x : x) * m, y: Y + y * m, l: m, a: m })) };
}
// Il momento in cui il titolo è al suo posto: che cosa c'è scritto, e dove
async function fotografia(q) {
  let visti = null;
  const scritte = c => c.lista.filter(o => o.type === 'BitmapText'), copia = l => l.map(o => ({ ...o, scala: o.scala, trama: o.trama }));
  await q.gioca(q.E.racconta(q.p), 12000, () => {
    const contenitori = [...q.G.copie].filter(c => c.type === 'Container'), grandi = contenitori.flatMap(scritte);
    if (!visti && grandi.length && grandi.every(o => o.scaleX === 1)) visti = [copia(grandi), copia(scritte(q.E.pezzi)), copia(contenitori.flatMap(c => c.lista.filter(o => o.type === 'Sprite'))), { ...q.E.tocchi[0] }];
    if (visti) q.E.togli();                   // il resto lo guardano le altre prove
  });
  assert.ok(visti, 'il titolo si vede');
  const [grandi, [nome, ...piccole], figure, salta] = visti, detto = l => l.filter(o => o.tinta !== E.nero).map(o => o.testo).join(' ');   // quelle nere sono solo l'orlo
  return { titolo: grandi.map(riquadro), sotto: piccole.map(riquadro), figure: figure.map(figura), salta, nome: nome.testo, testo: detto(grandi), sottotitolo: detto(piccole) };
}
function alLoroPosto(foto, [largo, alto], dove) {
  const { titolo, sotto, salta, figure } = foto, schermo = { x: 0, y: 0, l: largo, a: alto };
  for (const t of [...titolo, ...sotto]) {
    assert.ok(t.t && !/undefined|NaN|[{}]|grafica\.|regioni\.|ui\./.test(t.t), `${dove}: "${t.t}"`);
    assert.ok(t.x >= 0 && t.x + t.l <= schermo.l && t.y >= 0 && t.y + t.a <= schermo.a, `${dove}: "${t.t}" esce dallo schermo (${[t.x, t.y, t.l, t.a].map(Math.round)})`);
    assert.ok(!siCoprono(t, salta), `${dove}: "${t.t}" sotto a Salta`);
    for (const f of figure) assert.ok(!t.sue.some(r => f.coperta(r)), `${dove}: "${t.t}" (giù fino a ${Math.round(t.y + t.a)}) sopra a ${f.t} (da ${Math.round(f.y)})`);
  }
  for (const s of sotto) for (const t of titolo) assert.ok(!siCoprono(s, t), `${dove}: "${s.t}" si copre con "${t.t}"`);
  assert.ok(salta.x >= 0 && salta.x + salta.l <= largo && salta.y + salta.a <= alto && foto.nome, `${dove}: Salta`);
}
for (const regione of ZONE) test(`i testi della vittoria ci stanno: ${regione}`, async () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) {
    const q = vinta(regione, { lingua, formato, quanti: 5 }), foto = await fotografia(q), dove = `${regione} ${lingua} ${quali(...formato)}`;
    alLoroPosto(foto, formato, dove);
    assert.equal(foto.testo, TESTI[lingua].regioni[regione].vittoria, dove);
    assert.ok(foto.sottotitolo.length > 5 && foto.nome === q.p.t('grafica.salta'), dove);
  }
});
test('nella foto di gruppo ci sono tutti, interi, e nessuno sta sotto al titolo', async () => {
  const tagliati = [];
  for (const formato of [...FORMATI, [844, 390], [390, 844], [768, 1024], [1280, 720]]) for (const [regione, quanti] of [['cripta', 1], ['cripta', 2], ['cripta', 4], ['cripta', 5], ['cripta', 6], ['pozzo', 4], [GIARDINO, 4], [GIARDINO, 6]]) {
    const q = vinta(regione, { formato, quanti }), chi = q.E.presenti(q.p.stato), foto = await fotografia(q), dove = `${regione} ${quali(...formato)}, in ${chi.length}`;
    assert.deepEqual(foto.figure.map(f => f.t).sort(), [...chi].sort(), dove);
    for (const f of foto.figure) { const fuori = Math.round(Math.max(-f.x, f.x + f.l - formato[0], -f.y, f.y + f.a - formato[1])); if (fuori > 0) tagliati.push(`${dove}: ${f.t} di ${fuori}`); }
    try { alLoroPosto(foto, formato, dove); } catch (e) { tagliati.push(e.message); }
  }
  assert.deepEqual(tagliati, []);
});
// Ogni modo di perdere, con il titolo che si legge sulla pagina vera che si apre dopo
const PERSE = {
  torre: p => R.iniziaRun(p, 7, false, 'castello'), Sotterranei: p => R.iniziaOndate(p, 5), Vena: p => R.iniziaVena(p, 5), ombra: p => R.iniziaOmbra(p, 5, 're'), 'prova della strega': p => R.iniziaOmbra(Object.assign(p, { prove: 0 }), 5, R.PROVA), becchino: p => R.iniziaOmbra(p, 5, R.BECCHINO),
  Stampede: p => R.iniziaStampede(p, 5, R.squadreProposte(p)), saggio: p => R.iniziaSaggio(Object.assign(p, { gilda: p.gilda.slice(1) }), 5, SEI[0]), sfida: p => R.iniziaSfida(Object.assign(p, { quest: 2 }), 5),
};
const NECESSARI = ['torre', 'Sotterranei', 'Vena', 'ombra', 'Stampede', 'saggio', 'sfida'];
for (const [modo, inizia] of Object.entries(PERSE)) test(`il titolo della sconfitta è quello della pagina dopo, e ci sta: ${modo}`, async t => {
  const s = inizia(progressi());
  if (!s && !NECESSARI.includes(modo)) return t.skip('con questi progressi non si apre');
  assert.ok(s, 'la partita comincia');
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const nemici of [[], [vivo('scheletro')], [vivo('scheletro', 0), vivo('scheletro', 1), vivo(D.regioni.casa.capo, 2)]]) {
    const q = stanza({ stato: finisce(JSON.parse(JSON.stringify(s)), true), lingua, formato, nemici }), dove = `${modo} ${lingua} ${quali(...formato)}, ${nemici.length} nemici`, foto = await fotografia(q);
    alLoroPosto(foto, formato, dove);
    assert.equal(foto.testo, q.E.titoloSconfitta(q.p), dove);
    // La pagina vera
    const pag = schermata(lingua, ...formato, S => S.riepilogo(S.corpo, S.partita)), letti = [];
    Object.assign(pag.partita, { progressi: q.p.progressi, stato: q.p.stato, vista: q.p.vista });
    Object.assign(pag, { luogo: 'riepilogo', vai() {}, ripeti: () => null });
    pag.rifai();
    letti.push(...pag.corpo.scritte, ...pag.cornice.scritte);
    assert.ok(letti.map(r => r.t).join(' ').startsWith(foto.testo), `${dove}: "${foto.testo}", ma la pagina comincia con "${letti.slice(0, 2).map(r => r.t).join(' ')}"`);
    if (!nemici.length) assert.equal(foto.sottotitolo, '', dove);
    else assert.ok(foto.sottotitolo.includes(q.p.t(`nemici.${nemici.at(-1).tipo}.nome`)), `${dove}: si legge chi è rimasto, il più grosso: ${foto.sottotitolo}`);
  }
});
test('ogni zona persa ha un titolo e un nome che ci stanno', async () => {
  for (const lingua of LINGUE) for (const formato of FORMATI) for (const regione of ZONE) alLoroPosto(await fotografia(stanza({ stato: run(regione, { persa: true }), lingua, formato, capo: { ...caduto(regione), pv: 40 }, nemici: [vivo('scheletro')] })), formato, `${regione} ${lingua} ${quali(...formato)}`);
});
test('i testi della scena ci sono in tutte e due le lingue, con gli stessi segnaposti', () => {
  const [una, ...altre] = LINGUE.map(l => TESTI[l].grafica.epilogo), segni = t => (t.match(/\{\w+\}/g) || []).sort();
  for (const altra of altre) {
    assert.deepEqual(Object.keys(altra), Object.keys(una));
    assert.deepEqual(Object.keys(altra.zone), Object.keys(una.zone));
    for (const k of ['caduto', 'inPiedi', 'inPiediTanti']) assert.deepEqual(segni(altra[k]), segni(una[k]), k);
  }
  for (const id of Object.keys(una.zone)) assert.ok(D.regioni[id], id);
});

// --- 7. La musica ---
test('la musica della fine comincia con la scena e resta fino alla pagina', async () => {
  for (const [nome, nuova] of Object.entries(CASI)) {
    const q = nuova(), { p } = q, dove = luogo => { p.schermate.luogo = luogo; return Musica.dove(p); };
    Object.assign(p, { borgo: { nome: undefined } });
    p.stato.piano = 3;
    p.schermate.base = null;
    p.stato.fase = 'azione';
    assert.notEqual(dove(null).brano, nome);
    p.stato.fase = nome;
    const fine = q.E.racconta(p);
    assert.deepEqual(dove(null), { brano: nome }, 'durante la scena');
    await q.gioca(fine);
    for (const luogo of ['resoconto', 'riepilogo']) assert.deepEqual(dove(luogo), { brano: nome }, luogo);
    assert.ok(BRANI[nome]);
    p.stato.fase = 'buff';                      // il conto di uno scontro qualsiasi, a run in corso
    assert.notEqual(dove('resoconto')?.brano, nome);
  }
});
