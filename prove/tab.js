// Le tab dei personaggi: stanno nel loro spazio con il nome intero e, quante che siano, si raggiungono tutte. E sotto, chi viene nella torre: node --test prove/tab.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const ASPETTO = require('../grafica/aspetto.js'), avanza = JSON.parse(leggi('lib/carattere.json'));
new Function('TESTI', leggi('testi.js'))(TESTI);
const Phaser = { Scene: class {}, Display: { Color: { HexStringToColor: () => ({ color: 0 }) } } };
const { Schermate, Foglio, Partita, R } = new Function('ASPETTO', 'DATI', 'TESTI', 'traduci', 'creaRegole', 'Phaser', 'Effetti', 'location', 'aspettoDi',
  ['mattoni.js', 'glossario.js', 'partita.js', 'schermate.js'].map(leggi).join('\n') + '; return { Schermate, Foglio, Partita, R };')(ASPETTO, DATI, TESTI, traduci, creaRegole, Phaser, { tocco: f => f(), fai() {} }, { search: '' }, id => ASPETTO.unita[id]);

// Phaser che non disegna, e un foglio che segna dove finisce ogni pezzo
const finto = type => new Proxy({ type }, { get: (o, k, io) => o[k] ?? (() => io) });
const add = { graphics: () => finto('Graphics'), image: () => finto('Image'), bitmapText: () => finto('BitmapText'), rectangle: () => finto('Rectangle'),
  container: () => ({ lista: [], setDepth() { return this; }, add(o) { this.lista.push(o); }, getAll() { return this.lista; }, removeAll() { this.lista = []; } }) };
const chars = Object.fromEntries(avanza.map(([c, xAdvance]) => [c, { xAdvance }])), cache = { bitmapFont: { has: () => true, get: () => ({ data: { chars } }) } };
class Segnato extends Foglio {
  ripulisci(...dove) { super.ripulisci(...dove); Object.assign(this, { schede: [], scritte: [], pulsanti: [] }); }
  scheda(x, y, l, a, ...altro) { this.schede.push({ x, y, l, a }); super.scheda(x, y, l, a, ...altro); }
  testo(x, y, t, ...altro) { this.scritte.push({ x, y, l: this.larga(t), a: 11, t }); return super.testo(x, y, t, ...altro); }
  bottone(x, y, l, a, t, azione, come = {}) { this.pulsanti.push({ x, y, l, a, t, spento: !!come.spento }); super.bottone(x, y, l, a, t, azione, come); }
}
// disegna(S): che cosa si rifà a ogni tocco. nomi: quelli scelti da chi gioca
function schermata(lingua, largo, alto, disegna, nomi = {}, tocca = true) {
  const p = Object.assign(Object.create(Partita.prototype), { lingua, progressi: R.nuoviProgressi(), salvati: 0, salva() { this.salvati++; }, borgo: { tocca },
    stanza: { formato: ASPETTO.formati[alto > largo ? 'verticale' : 'orizzontale'].disponi(largo, alto) } });
  p.squadra = p.squadraNuova();
  Object.assign(p.squadra.nomi, nomi);
  const S = Object.assign(Object.create(Schermate.prototype), { partita: p, add, cache, luogo: 'torre', scorre: 0, velocita: 0, massimo: 0, spiegazione: { aperta: null }, taglio: Object.assign(finto(), { x: 0, y: 0, width: largo, height: alto }), sopra: finto(), torreVista: finto() });
  S.cornice = new Segnato(S); S.corpo = new Segnato(S);
  S.rifai = () => { S.cornice.ripulisci(0, 0, largo); S.corpo.ripulisci(8, 45, S.corpo.spazio ?? largo - 16); disegna(S); };
  return S;
}
const eroi = Object.keys(DATI.personaggi), tutti = [...eroi, 'coppia'], reclute = eroi.filter(id => DATI.personaggi[id].ruolo !== 'protagonista'), lingue = Object.keys(TESTI);
const larghi = Object.fromEntries(eroi.map((id, i) => [id, '@'.repeat(i) + '%'.repeat(10 - i)]));   // dieci lettere, le più larghe che ci sono sulla tastiera
const dentro = (q, r) => q.x >= r.x && q.x + q.l <= r.x + r.l && q.y >= r.y && q.y + q.a <= r.y + r.a;

// Tab e frecce di un foglio, tra "da" e "fino" e mai una sull'altra, con dentro nomi interi. Restituisce le frecce
function controlla(S, c, da, fino, y) {
  const frecce = c.pulsanti.filter(q => q.y === y && q.t.length < 2), tab = c.tocchi.filter(t => t.y === y && !frecce.some(q => q.x === t.x)), tutto = [...frecce, ...tab].sort((a, b) => a.x - b.x);
  let fine = da - 1;
  for (const q of tutto) { assert.ok(q.x > fine, `a ${q.x} due riquadri si toccano, o si esce a sinistra`); fine = q.x + q.l; }
  assert.ok(fine <= fino, `si arriva a ${fine} su ${fino}`);
  const scritte = c.scritte.filter(q => q.y >= y && q.y < y + tutto[0].a), nomi = tutti.map(r => S.partita.t('rami.' + r));
  for (const t of tab) assert.equal(scritte.filter(q => dentro(q, t) && nomi.includes(q.t)).length, 1, `la tab a ${t.x} non ha dentro il suo nome intero`);
  for (const q of scritte) assert.ok(tutto.some(t => dentro(q, t)), `"${q.t}" esce dal suo riquadro`);
  return frecce;
}
// Dalla prima all'ultima e ritorno, guardandole tutte
function percorri(S, rami, guarda) {
  for (const ramo of rami) { assert.equal(S.aperta, ramo); guarda(); S.cambiaTab(1); }
  assert.equal(S.aperta, rami.at(-1));
  for (let i = rami.length; i--;) S.cambiaTab(-1);
  assert.equal(S.aperta, rami[0]);
}

for (const [largo, alto] of [[640, 360], [851, 424], [360, 640], [412, 915]]) for (const lingua of lingue)
  for (const [caso, rami] of [['due', eroi.slice(0, 2)], ['tutti', tutti], ['il doppio', [...eroi.map(r => new String(r)), ...tutti]]]) test(`tab ${largo}x${alto} ${lingua}, ${caso}`, () => {
    const S = schermata(lingua, largo, alto, S => S.disegnaTab(rami, S.altoTab(), { aperta: S.aperta, scegli: r => { S.aperta = r; } }));
    S.aperta = rami[0];
    S.rifai();
    percorri(S, rami, () => { const frecce = controlla(S, S.cornice, 4, largo - 4, 41); if (rami.length > tutti.length) assert.equal(frecce.length, 2, 'mancano le frecce'); });
    S.scorre = 77;
    S.cambiaTab(1);
    assert.equal(S.scorre, 0);
  });

// In mezzo al contenuto: accanto alla torre, davanti a una tomba, nel camerino
for (const [spazio, largo, alto] of [[212, 360, 640], [264, 412, 915], [308, 360, 640], [400, 640, 360], [572, 640, 360]]) for (const lingua of lingue)
  for (const [caso, nomi] of [['nomi di sempre', {}], ['nomi larghi', larghi]]) for (const tocca of [true, false]) test(`tab in ${spazio} px ${lingua}, ${caso}${tocca ? '' : ', con la tastiera'}`, () => {
    for (const rami of [reclute, eroi]) {
      const S = schermata(lingua, largo, alto, S => S.disegnaTab(rami, S.altoTab(), { f: S.corpo, aperta: S.aperta, scegli: r => { S.aperta = r; } }), nomi, tocca), { corpo: f } = S;
      Object.assign(S, { aperta: rami[0], scorre: 77, velocita: 5 });
      f.spazio = spazio;
      S.rifai();
      percorri(S, rami, () => {
        controlla(S, f, 8, 8 + spazio, 45);
        assert.ok(f.scritte.some(q => q.t === S.partita.nomeEroe(S.aperta)), 'non si vede la tab aperta');
        assert.deepEqual([f.x, f.y, f.largo], [8, 45 + S.altoTab() + 6, spazio]);
        assert.equal(S.cornice.tocchi.length, 0);
      });
      f.tocchi.at(-1).azione();
      assert.deepEqual([S.scorre, S.velocita], [77, 0]);
    }
  });

test('camerino: una tab per chi è nella run, dentro alla finestra, e l\'effetto cambia solo a chi è aperto', () => {
  const [regione, { camerino: [piano] }] = Object.entries(DATI.regioni).find(([, r]) => r.camerino);
  for (const [largo, alto] of [[360, 640], [640, 360]]) for (const lingua of lingue) {
    const S = schermata(lingua, largo, alto, S => S.camerino(S.corpo, S.partita), larghi), p = S.partita, effetti = () => p.stato.eroi.map(e => e.effetto);
    Object.assign(p.progressi, { reclute: [...reclute], healer: 'chierica', tank: 'pietra' });
    p.progressi.completate[DATI.effettiCritici.dopo] = 1;
    p.stato = Object.assign(R.nuovaRun(1, p.progressi, false, regione), { fase: 'buff', piano: piano - 1 });
    S.rifai();
    for (const [i, { id }] of p.stato.eroi.entries()) {
      const { tocchi } = S.corpo, prima = effetti(), carte = tocchi.filter(t => t.y > tocchi[0].y + S.altoTab() && t.a > 40);
      assert.equal(S.ramo, id);
      controlla(S, S.corpo, 12, 12 + p.stanza.formato.finestra - 28, tocchi[0].y);
      carte.at(-1).azione();
      assert.deepEqual(effetti().map((e, k) => e !== prima[k]), prima.map((_, k) => k === i));
      S.cambiaTab(1);
    }
  }
});

// Chi viene nella torre: con le regole vere, toccando dove si vede il pulsante
for (const [spazio, largo, alto] of [[212, 360, 640], [264, 412, 915], [344, 360, 640], [400, 640, 360], [546, 851, 424]]) for (const lingua of lingue)
  for (const [caso, nomi] of [['nomi di sempre', {}], ['nomi larghi', larghi]]) for (const grande of [0, 1]) test(`compagni in ${spazio} px ${lingua}, ${caso}, squadra ${grande ? 'grande' : 'di quattro'}`, () => {
    const S = schermata(lingua, largo, alto, S => S.scegliCompagni(S.corpo, S.partita), nomi), { corpo: f, partita: p } = S, pr = p.progressi, foto = () => JSON.stringify(pr);
    Object.assign(pr, { reclute: [...reclute] });
    pr.completate[DATI.generali.squadraGrande.dopo] = grande;
    f.spazio = spazio;
    const posti = R.postiCompagni(pr), viene = id => R.squadra(pr).includes(id), dice = (k, id) => p.t('grafica.squadra.' + k, { chi: p.nomeEroe(id) });
    const pulsante = () => f.pulsanti.find(q => ['porta', 'lascia'].some(k => q.t === dice(k, S.ramo))), premi = () => { const { x, y, l, a } = pulsante(); f.tocca(x + l / 2, y + a / 2)?.azione(); }, apri = id => { S.ramo = id; S.rifai(); };
    const guarda = id => {
      const q = pulsante(), riquadro = { x: 8, y: 0, l: spazio, a: 1e4 }, chiuso = !viene(id) && R.squadraPiena(pr), fila = f.schede.filter(r => r.a === 26 && r.l === 26), scritta = f.scritte.find(r => r.t && q.t.startsWith(r.t) && r.y >= q.y && r.y < q.y + q.a);
      assert.equal(q.t, dice(viene(id) ? 'lascia' : 'porta', id));
      assert.equal(q.spento, chiuso);
      assert.equal(f.scritte.map(r => r.t).join(' ').includes(p.t('grafica.squadra.piena')), chiuso);
      assert.equal(fila.length, posti + 2);
      for (const r of [...f.schede, ...f.scritte]) assert.ok(dentro(r, riquadro), `${r.t ?? 'un riquadro'} va da ${r.x} a ${r.x + r.l} su ${8 + spazio}`);
      assert.ok(scritta && dentro(scritta, q), `"${q.t}" esce dal pulsante`);
      if (nomi !== larghi) assert.equal(scritta.t, q.t);   // si accorciano solo i nomi più larghi
      controlla(S, f, 8, 8 + spazio, f.tocchi.find(t => t.a === S.altoTab()).y);
    };
    S.rifai();
    for (const id of reclute.slice(0, posti)) { apri(id); guarda(id); premi(); assert.ok(viene(id), `${id} non viene`); guarda(id); }
    assert.ok(R.squadraPiena(pr) && p.salvati === posti);
    const prima = foto();
    for (const id of reclute) { apri(id); guarda(id); if (!viene(id)) premi(); assert.equal(foto(), prima); }
    assert.equal(p.salvati, posti);
    const [via, entra] = [reclute[0], reclute.at(-1)];
    apri(via); premi();
    assert.ok(!viene(via) && pr[DATI.personaggi[via].ruolo] === null);
    for (const id of reclute) { apri(id); guarda(id); }
    premi();
    assert.ok(viene(entra) && !viene(via) && R.squadraPiena(pr) && p.salvati === posti + 2);
  });

test('tasti: Q, E e le frecce cambiano tab, ma non mentre si scrive un nome o si legge una spiegazione', () => {
  const S = schermata('it', 640, 360, S => S.disegnaTab(eroi, S.altoTab(), { aperta: S.aperta, scegli: r => { S.aperta = r; } })), batti = (key, altro) => S.tastoTab({ key, ...altro });
  S.aperta = eroi[2];
  S.rifai();
  for (const [key, i] of [['e', 3], ['ArrowRight', 4], ['Q', 3], ['ArrowLeft', 2], ['x', 2]]) { batti(key); assert.equal(S.aperta, eroi[i], key); }
  const fermo = perche => { for (const key of ['q', 'Q', 'e', 'E', 'ArrowLeft', 'ArrowRight']) { batti(key); assert.equal(S.aperta, eroi[2], `${perche}: ${key}`); } };
  S.campo = {}; fermo('si scrive'); S.campo = null;
  S.spiegazione.aperta = 'scudo'; fermo('si legge'); S.spiegazione.aperta = null;
  batti('e', { repeat: true }); batti('e', { ctrlKey: true });
  assert.equal(S.aperta, eroi[2]);
  batti('e');
  assert.equal(S.aperta, eroi[3]);
});
