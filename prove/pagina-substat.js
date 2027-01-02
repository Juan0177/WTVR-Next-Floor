// La pagina delle substat e la Vena nella versione grafica: tutto dentro al suo riquadro, aggiungere, ritirare il valore, cambiare, tocco, tastiera e controller: node --test prove/pagina-substat.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { Controller, ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni), SB = D.substat, FORMATI = [[640, 360], [851, 424], [960, 540], [1276, 636], [1440, 760], [360, 640], [400, 860], [412, 747], [412, 915], [541, 981]];
const VOCI = R.vociSubstat(), POSTI = SB.posti, ULTIMO = SB.gradi.length - 1, RUNE = (SB.costo + SB.ritira) * 6;
function progressi(quante = REGIONI.length, rune = RUNE) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id] && DATI.personaggi[id].ruolo !== 'protagonista');
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); require('./carica').sede(R, p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  for (const id of Object.keys(p.gear)) p.gear[id] = D.gear[id].livelli.length;
  p.rune = rune;
  return p;
}
function apri(pr, ramo = 'lui', [largo, alto] = [640, 360], lingua = 'it', luogo = 'nani', nomi) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi);
  Object.assign(S.partita, { progressi: pr, stato: null }); S.partita.squadra.scelta = true;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(S, { ramo, luogo, disegnaCursore() {} });
  S.vai(luogo);
  return S;
}
const premi = (S, tasto) => S.cornice.tocchi.find(t => t.tasto === tasto), tutto = S => [...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t).join(' ');
// Le stat, tutte con lo stesso grado, o già [stat, grado]
const metti = (pr, id, sue, grado = 0) => { pr.substat[id] = sue.map(k => (Array.isArray(k) ? [...k] : [k, grado])); };
const scegli = (S, id, altro = {}) => { S.sub = { id, posto: null, stat: null, cambia: false, uscito: null, ...altro }; S.rifai(); };
const conSeme = (seme, fai) => { const m = Math.random; Math.random = () => seme / 2 ** 31; try { return fai(); } finally { Math.random = m; } };
// Il primo seme con cui esce il grado che si vuole. Lo stesso seme dà lo stesso grado aggiungendo e ritirando
const SEMI = SB.gradi.map((_, g) => { const p = R.nuoviProgressi(); p.completate[SB.dopo] = 1; p.gear.spada = 1; for (let k = 0; ; k++) { p.rune = 99; p.substat = {}; if (R.mettiSubstat(p, 'spada', 'vita', 0, k).grado === g) return k; } });
const tira = (S, grado) => { S.quietaTiro = 0; conSeme(SEMI[grado], () => premi(S, 'sblocca').azione()); };
const vivi = S => S.cornice.tocchi.filter(t => t.bottone && t.vivo), righe = S => S.cornice.tocchi.filter(t => t.riga !== undefined), cambia = S => S.cornice.tocchi.find(t => t.tasto?.[1] === 'C'), voci = S => S.cornice.tocchi.filter(t => t.stat), tocca = (S, stat) => voci(S).find(t => t.stat === stat).azione();
const letto = (S, frase) => tutto(S).replace(/\s+/g, ' ').includes(frase);

function controlla(S, caso) {
  const { corpo: f, cornice: c, taglio: t } = S, { largo, alto } = S.partita.stanza.formato, verticale = alto > largo, scritte = `${caso}: ${tutto(S)}`;
  assert.ok(!/undefined|\{|NaN|grafica\.|villaggio\.|Infinity|\bnull\b/.test(tutto(S)), scritte);
  const titoli = ['arma', 'armatura'].map(k => S.b(k));   // i due titoli stanno fuori dalle caselle
  for (const q of f.scritte) { if (titoli.includes(q.t)) { assert.ok(q.x >= 0 && q.x + q.l <= t.width); continue; } const sua = f.schede.filter(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); assert.ok(sua.length && sua.every(r => dentro(q, r)), `${caso}: "${q.t}" esce dalla casella`); }
  assert.ok(vivi(S).length <= 1, `${caso}: più di un pulsante vivo`);
  assert.ok(t.height >= 100, `${caso}: l'elenco è alto solo ${t.height}`);
  // Il riquadro fermo: niente esce, niente si copre
  const r = verticale ? { x: 0, y: t.y + t.height, l: largo, a: alto - t.y - t.height } : { x: t.width, y: t.y, l: largo - t.width, a: alto - t.y }, qui = q => q.x >= r.x && q.y >= r.y, suoi = c.scritte.filter(qui), tasti = c.pulsanti.filter(qui), riquadri = c.schede.filter(qui);
  for (const b of riquadri) {
    assert.ok(dentro(b, r), `${caso}: un riquadro esce, ${JSON.stringify(b)} da ${JSON.stringify(r)}`);
    for (const o of riquadri) if (o !== b && !dentro(o, b) && !dentro(b, o)) assert.ok(!(o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.a && b.y < o.y + o.a), `${caso}: due riquadri si coprono, ${JSON.stringify([b, o])}`);
  }
  for (const t of righe(S)) {
    assert.ok(t.a >= 18, `${caso}: riga alta ${t.a}`);
    const [nome, valore, grado] = c.scritte.filter(q => dentro(q, t)); if (grado) assert.ok(valore.x - nome.x - nome.l >= 4 && grado.x - valore.x - valore.l >= 4, `${caso}: "${nome.t}" "${valore.t}" "${grado.t}" sono attaccati`);
  }
  for (const q of suoi) {
    assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal riquadro`);
    for (const b of riquadri) assert.ok(dentro(q, b) || !(b.x < q.x + q.l && q.x < b.x + b.l && b.y < q.y + q.a && q.y < b.y + b.a), `${caso}: "${q.t}" sta a metà di un riquadro`);
    for (const o of suoi) assert.ok(o === q || !(o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${caso}: "${q.t}" sopra a "${o.t}"`);
  }
  for (const b of tasti) {
    assert.ok(['', S.su('negozio'), S.v('annulla')].includes(b.t), `${caso}: il pulsante "${b.t}" non dovrebbe esserci`);
    for (const o of tasti) assert.ok(o === b || !(o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.a && b.y < o.y + o.a), `${caso}: due pulsanti si coprono`);
    if (b.t === '') { const sue = suoi.filter(q => dentro(q, b)).map(q => q.t); assert.ok(sue.length === 2 && [SB.costo, SB.ritira].some(n => sue[1] === S.quanteRune(n)), `${caso}: un pulsante senza prezzo`); }
  }
  assert.ok(tasti.length <= 2, `${caso}: troppi pulsanti`);
  assert.equal(righe(S).filter(t => riquadri.some(b => b.x === t.x && b.y === t.y)).length, righe(S).length);
  // Le rune e la porta della Vena ci sono sempre, fuori dall'elenco e dal riquadro
  const v = c.pulsanti.find(b => b.t === S.su('vena') || b.t === S.partita.tVena('sospesa')); assert.ok(v && !dentro(v, r) && !dentro(v, { x: t.x, y: t.y, l: t.width, a: t.height }), `${caso}: la Vena`);
  assert.ok(c.scritte.some(q => q.t === S.su('rune', { numero: S.partita.breve(S.partita.progressi.rune) })), `${caso}: le rune`);
}
// A chi scala su vita o difesa la frase dice che quella dà anche attacco, e che quelle d'attacco non servono
function fraseAttesa(S, stat) {
  const { scala, ruolo } = D.personaggi[D.gear[S.sub.id].per], sue = scala && TESTI[S.partita.lingua].grafica.substat.frasiScala[scala];
  return ruolo === 'healer' && sue?.[stat + 'Cura'] || sue?.[stat] || S.su('frasi.' + stat);
}
// I quattro valori possibili, con il loro grado e quanto spesso escono
function valoriLetti(S, stat) { SB.gradi.forEach((n, g) => { const ha = t => S.cornice.scritte.some(q => q.t === t); assert.ok(ha(S.su('gradi.' + g)) || ha(S.su('gradiCorti.' + g)), `${stat}: manca il grado ${g}`); for (const t of [S.valoreStat(stat, g), `${S.partita.cifra(Math.round(n * 100))}%`]) assert.ok(ha(t), `${stat}: manca ${t}`); }); }
// Le caselle della scelta si toccano col dito, in ognuna ci sono sigla e valori, e di quella scelta si leggono nome intero, frase e valori
function sceltaLetta(S, stat) {
  const caselle = voci(S), sue = R.substatDi(S.partita.progressi, S.sub.id).map(([k]) => k);
  assert.deepEqual(caselle.map(t => t.stat), VOCI); assert.deepEqual(caselle.filter(t => t.ferma).map(t => t.stat).sort(), [...sue].sort(), 'spente solo quelle già sul pezzo');
  for (const t of caselle) {
    assert.ok(t.a >= 26 && t.l >= 30, `${t.stat}: ${t.l}x${t.a}`);
    const dentroLei = S.cornice.scritte.filter(q => dentro(q, t)); assert.deepEqual(dentroLei.map(q => q.t), [S.su('sigle.' + t.stat), S.intervallo(t.stat)]);
    for (const q of dentroLei) assert.ok(q.x - t.x >= 4 && t.x + t.l - q.x - q.l >= 4, `${t.stat}: "${q.t}" tocca il bordo`);
  }
  for (const detto of [S.senzaSegno(S.nomeStat(stat)), fraseAttesa(S, stat)]) assert.ok(letto(S, detto), `${stat}: manca "${detto}"`);
  valoriLetti(S, stat);
}

for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`${formato.join('x')} ${lingua}: ci sta tutto, con un pezzo vuoto, a metà e pieno, e in ogni momento`, () => {
  const larghi = Object.fromEntries(TUTTI.map((id, i) => [id, i % 2 ? '@@@@@@@@@@' : '']));
  for (const ramo of TUTTI) {
    const S = apri(progressi(), ramo, formato, lingua, undefined, larghi), pr = S.partita.progressi;
    assert.equal(S.corpo.tocchi.length, S.pezziSubstat(ramo).length, 'la Vena non sta tra i pezzi');
    for (const id of S.pezziSubstat(ramo)) { scegli(S, id); controlla(S, `${ramo} ${id}`); assert.ok(letto(S, S.su('quante', { numero: 0, posti: POSTI }))); }
    const [id] = S.pezziSubstat(ramo);
    for (const [i, stat] of VOCI.entries()) {
      const altre = n => Array.from({ length: n }, (_, k) => [VOCI[(i + k + 1) % VOCI.length], (i + k) % SB.gradi.length]);
      metti(pr, id, []); scegli(S, id, { stat }); controlla(S, `${ramo} vuoto ${stat}`); sceltaLetta(S, stat);
      metti(pr, id, altre(2)); scegli(S, id, { stat }); controlla(S, `${ramo} a metà ${stat}`); sceltaLetta(S, stat);
      // Pieno: una qualsiasi al posto di una qualsiasi, e poi ognuna guardata
      metti(pr, id, altre(POSTI)); S.scegliPezzo(id); S.rifai(); controlla(S, `${ramo} pieno ${i}`); assert.ok(S.sub.posto === 0 && letto(S, S.su('quante', { numero: POSTI, posti: POSTI })));
      scegli(S, id, { posto: i % POSTI, cambia: true }); controlla(S, `${ramo} cambia ${i}`);
      scegli(S, id, { posto: i % POSTI, cambia: true, stat }); controlla(S, `${ramo} ${stat} al posto di un'altra`); sceltaLetta(S, stat);
      metti(pr, id, [[stat, i % SB.gradi.length], ...altre(POSTI - 1)]); scegli(S, id, { posto: 0 }); controlla(S, `${ramo} guarda ${stat}`); valoriLetti(S, stat); assert.ok(letto(S, fraseAttesa(S, stat)));
      if (ramo !== 'lui') continue;
      // Che cosa è uscito, per ogni stat e ogni grado
      for (let g = 0; g <= ULTIMO; g++) {
        metti(pr, id, [[stat, g], ...altre(POSTI - 1)]);
        for (const prima of [null, [VOCI[(i + 7) % VOCI.length], ULTIMO]]) { scegli(S, id, { posto: 0, uscito: { stat, uscito: g, grado: g, prima, sale: true, messa: true } }); controlla(S, `messa ${stat} ${g}`); }
        for (let uscito = 0; uscito <= g; uscito++) for (const sale of g ? [false, uscito === g] : [false]) { scegli(S, id, { posto: 0, uscito: { stat, uscito, grado: g, prima: [stat, sale ? g - 1 : g], sale } }); controlla(S, `ritirata ${stat} ${uscito} ${g}`); }
      }
    }
    metti(pr, id, [[VOCI[0], 1]]);
    for (const rune of [0, SB.ritira - 1, SB.ritira, SB.costo - 1]) for (const altro of [{}, { posto: 0 }, { posto: 0, cambia: true, stat: VOCI[1] }]) { pr.rune = rune; scegli(S, id, altro); controlla(S, `${ramo} con ${rune} rune`); }
    for (const g of Object.keys(pr.gear)) if (D.gear[g].per === ramo) pr.gear[g] = 0;
    S.rifai(); controlla(S, `${ramo} senza pezzi`);
    assert.ok(letto(S, S.su('nessuno', { chi: S.partita.nomeEroe(ramo) }).split(' ').slice(-4).join(' ')));
  }
});

test('l\'elenco è diviso in armi e armature: prima ciò che è addosso, poi per livello; ogni casella dice livello e quante substat ha', () => {
  for (const lingua of Object.keys(TESTI)) for (const ramo of TUTTI) {
    const pr = progressi(); let n = 0; for (const id of Object.keys(pr.gear)) if (D.gear[id].per === ramo) pr.gear[id] = 1 + n++ * 3 % D.gear[id].livelli.length;
    const S = apri(pr, ramo, [1276, 636], lingua), pezzi = S.pezziSubstat(ramo), titoli = ['arma', 'armatura'].map(k => S.corpo.scritte.find(q => q.t === S.b(k)));
    assert.deepEqual(pezzi.map(id => D.gear[id].slot), [...pezzi.map(id => D.gear[id].slot)].sort(), 'prima tutte le armi');
    for (const slot of ['arma', 'armatura']) {
      const suoi = S.pezziSubstat(ramo, slot), livelli = suoi.slice(1).map(id => pr.gear[id]);
      assert.equal(suoi[0], pr.equip[ramo][slot]); assert.deepEqual(livelli, [...livelli].sort((a, b) => b - a));
      for (const id of suoi) { const t = S.corpo.tocchi[pezzi.indexOf(id)], titolo = titoli[slot === 'arma' ? 0 : 1]; assert.ok(t.y > titolo.y && (slot === 'armatura' || t.y < titoli[1].y)); assert.ok(S.corpo.scritte.some(q => dentro(q, t) && q.t === (D.gear[id].livelli.length > 1 ? S.maiuscola(S.v('lvBreve', { livello: pr.gear[id] })) : ''))); }
    }
  }
  // I quadretti: pieni quante ne ha, vuoti gli altri
  const pr = progressi(), S = apri(pr), visti = [], C = ASPETTO.colori; metti(pr, 'spada', ['critico', 'vita']);
  S.quadrettiSubstat({ fondo: { fillStyle(c) { this.c = c; }, fillRect() { visti.push(this.c); } } }, 'spada', 200, 20);
  assert.deepEqual(visti, [C.oro, C.oro, ...Array(POSTI - 2).fill([C.tenue, C.fondo]).flat()]);
});

test('prima si sceglie la substat, poi si aggiunge; toccare non spende niente, e un doppio tocco spende una volta sola', () => {
  const pr = progressi(), S = apri(pr); metti(pr, 'spada', ['critico']); scegli(S, 'spada'); const prima = structuredClone(pr);
  assert.ok(premi(S, 'sblocca').ferma && !vivi(S).length, 'senza una stat scelta non si aggiunge'); premi(S, 'sblocca').azione(); S.prendiSubstat();
  tocca(S, 'critico'); assert.equal(S.sub.stat, null, 'c\'è già');
  tocca(S, 'ricarica'); assert.equal(S.sub.stat, 'ricarica'); assert.deepEqual(pr, prima); assert.ok(letto(S, S.su('aggiungi')) && vivi(S)[0] === premi(S, 'sblocca'));
  const qui = premi(S, 'sblocca'); tira(S, 2);
  assert.deepEqual([R.substatDi(pr, 'spada'), pr.rune, pr.runeUsate, S.partita.salvati], [[['critico', 0], ['ricarica', 2]], prima.rune - SB.costo, SB.costo, 1]);
  assert.deepEqual([S.sub.stat, S.sub.posto], [null, 1], 'resta scelta quella nuova');
  assert.ok(letto(S, S.su('uscito', { grado: S.su('gradi.2') })) && letto(S, `Energia ${S.valoreStat('ricarica', 2)}`) && letto(S, S.su('ritira')) && letto(S, S.quanteRune(SB.ritira)), tutto(S));
  // Il secondo tocco, in qualunque pulsante cada, non fa niente
  for (const t of S.cornice.tocchi.filter(t => t.bottone && t.tasto?.[1] !== 'V' && t.y > 60)) t.azione(); qui.azione(); S.prendiSubstat(); assert.equal(pr.rune, prima.rune - SB.costo); assert.ok(!S.sub.cambia && S.sub.uscito);
  // Toccando un posto libero si torna ad aggiungere, da qualunque riga
  assert.equal(righe(S).length, POSTI); for (const i of [2, 4]) { righe(S)[0].azione(); assert.equal(S.sub.posto, 0); righe(S)[i].azione(); assert.ok(S.sub.posto === null && voci(S).length); }
  const pezzi = S.pezziSubstat('lui'); S.corpo.tocchi[1].azione(); assert.deepEqual([S.sub.id, S.sub.posto], [pezzi[1], null]);
});
test('ritirare il valore costa meno di una substat nuova, non scende mai, e si legge se è salito o no', () => {
  const pr = progressi(), S = apri(pr), g = n => S.su('gradi.' + n), sale = quando => letto(S, S.su('sale', { percento: Math.round(SB.gradi.slice(quando + 1).reduce((a, b) => a + b, 0) * 100) }));
  metti(pr, 'spada', [['critico', 1]]); scegli(S, 'spada'); righe(S)[0].azione(); assert.ok(sale(1) && !voci(S).length && letto(S, S.su('frasi.critico')) && letto(S, S.su('cambia')));
  tira(S, 0); assert.deepEqual([R.substatDi(pr, 'spada'), pr.rune, S.partita.salvati], [[['critico', 1]], RUNE - SB.ritira, 1]);
  assert.ok(letto(S, S.su('fermo', { grado: g(0) })) && letto(S, S.su('resta', { grado: g(1), valore: S.valoreStat('critico', 1) })), tutto(S));
  premi(S, 'sblocca').azione(); S.prendiSubstat(); assert.equal(pr.rune, RUNE - SB.ritira, 'subito dopo non vale');
  tira(S, 1); assert.ok(letto(S, S.su('fermo', { grado: g(1) })));
  tira(S, 2); assert.deepEqual([R.substatDi(pr, 'spada'), pr.rune], [[['critico', 2]], RUNE - 3 * SB.ritira]);
  assert.ok(letto(S, S.su('salito', { grado: g(2) })) && letto(S, `${S.valoreStat('critico', 1)} → ${S.valoreStat('critico', 2)}`) && sale(2), tutto(S));
  tira(S, ULTIMO); assert.ok(letto(S, S.su('massimo')) && premi(S, 'sblocca').ferma && !vivi(S).length); const rune = pr.rune;
  tira(S, ULTIMO); S.quietaTiro = 0; S.prendiSubstat(); assert.equal(pr.rune, rune, 'al massimo non si spende più');
});
test('cambiare una substat apre la stessa scelta, costa come aggiungere, si può rinunciare, e il posto resta quello', () => {
  const pr = progressi(), S = apri(pr); metti(pr, 'spada', [['critico', 3], ['vita', 2], ['velocita', 1]]); scegli(S, 'spada', { posto: 1 }); const prima = structuredClone(pr);
  cambia(S).azione(); assert.ok(S.sub.cambia && letto(S, S.su('alPosto', { stat: 'Vita' })) && voci(S).find(t => t.stat === 'vita').ferma && premi(S, 'sblocca').ferma);
  cambia(S).azione(); assert.ok(!S.sub.cambia && !voci(S).length); assert.deepEqual(pr, prima, 'annullato');
  cambia(S).azione(); tocca(S, 'ricarica'); assert.deepEqual(pr, prima); tira(S, 0);
  assert.deepEqual([R.substatDi(pr, 'spada'), pr.rune, S.sub.posto, S.sub.cambia], [[['critico', 3], ['ricarica', 0], ['velocita', 1]], prima.rune - SB.costo, 1, false]);
  const freccia = k => `${k('vita')} ${S.valoreStat('vita', 2)} → ${k('ricarica')} ${S.valoreStat('ricarica', 0)}`; assert.ok(letto(S, freccia(x => S.senzaSegno(S.nomeStat(x)))) || letto(S, freccia(x => S.senzaSegno(S.su('sigle.' + x)))), tutto(S));
});
test('a pezzo pieno non si aggiunge: è già scelta una riga, da ritirare o cambiare', () => {
  const pr = progressi(), S = apri(pr), cinque = VOCI.slice(0, POSTI); metti(pr, 'spada', cinque); S.scegliPezzo('spada'); S.rifai();
  assert.ok(S.sub.posto === 0 && !letto(S, S.su('nuova')) && !voci(S).length);
  righe(S)[4].azione(); cambia(S).azione(); tocca(S, VOCI[POSTI]); tira(S, 1);
  assert.deepEqual([R.substatDi(pr, 'spada').map(([k]) => k), pr.rune], [[...cinque.slice(0, 4), VOCI[POSTI]], RUNE - SB.costo]);
});
test('senza rune si legge quante ne mancano, e si accende la porta della Vena', () => {
  const pr = progressi(REGIONI.length, 0), S = apri(pr), vena = () => S.cornice.tocchi.find(t => t.tasto?.[1] === 'V');
  for (const [rune, sue, altro, detto] of [[SB.costo - 3, [], { stat: 'vita' }, ['mancano', 3]], [SB.costo - 1, [], {}, ['mancaUna', 1]], [SB.ritira - 1, ['critico'], { posto: 0 }, ['mancaUna', 1]], [0, ['critico'], { posto: 0 }, ['mancano', SB.ritira]], [SB.ritira, ['critico'], { posto: 0, cambia: true, stat: 'vita' }, ['mancano', SB.costo - SB.ritira]]]) {
    pr.rune = rune; metti(pr, 'spada', sue); scegli(S, 'spada', altro); const prima = structuredClone(pr);
    assert.ok(letto(S, S.su(detto[0], { numero: detto[1] })), tutto(S)); assert.ok(premi(S, 'sblocca').ferma); assert.deepEqual(vivi(S), [vena()]);
    S.prendiSubstat(); assert.deepEqual(pr, prima);
  }
  pr.rune = SB.ritira; scegli(S, 'spada', { posto: 0 }); assert.ok(!premi(S, 'sblocca').ferma && !vena().vivo, 'per ritirare ne servono meno');
  pr.rune = SB.costo; scegli(S, 'spada'); assert.ok(!vena().vivo); vena().azione(); assert.equal(S.luogo, 'vena');
});
test('il quadretto su una tab: rune che bastano, e un pezzo addosso con del posto', () => {
  const pr = progressi(), S = apri(pr), pieno = VOCI.slice(0, POSTI); assert.ok(S.daRiempire('lui'));
  for (const id of Object.values(pr.equip.lui)) metti(pr, id, pieno); assert.ok(!S.daRiempire('lui') && S.daRiempire('lei'));
  pr.rune = SB.costo - 1; assert.ok(!S.daRiempire('lei'));
});

const vero = S => {
  const sorgente = ['controller.js', 'suggerimenti.js'].map(f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8')).join('\n'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S;
  return Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
};
test('dalla tastiera: su e giù il pezzo, F la riga, A e D la stat, Spazio aggiunge o ritira, C cambia o rinuncia, V la Vena', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), batti = (key, grado = 0) => conSeme(SEMI[grado], () => { S.quietaTiro = 0; S.tasto = null; const e = { key, target: {} }; S.tastoSubstat(e); io.daTastiera(e); }), pezzi = S.pezziSubstat('lui'), sue = () => R.substatDi(pr, S.sub.id);
  S.taglio.height = 200; S.massimo = 1e4;
  batti('ArrowDown'); assert.equal(S.sub.id, pezzi[1]); batti('w'); assert.equal(S.sub.id, pezzi[0]);
  batti('f'); batti('c'); assert.ok(S.sub.posto === null && !S.sub.cambia, 'non c\'è niente da cambiare');
  batti(' '); assert.equal(pr.rune, RUNE, 'senza una stat Spazio non mette niente');
  batti('d'); assert.equal(S.sub.stat, VOCI[0]); batti('d'); assert.equal(S.sub.stat, VOCI[1]); batti('a'); assert.equal(S.sub.stat, VOCI[0]);
  batti(' '); assert.deepEqual([sue(), pr.rune, S.sub.posto], [[[VOCI[0], 0]], RUNE - SB.costo, 0]);
  batti('d'); assert.equal(S.sub.stat, null, 'qui non c\'è niente da scegliere');
  batti(' ', 1); assert.deepEqual([sue(), pr.rune], [[[VOCI[0], 1]], RUNE - SB.costo - SB.ritira]);
  batti('c'); assert.ok(S.sub.cambia); batti('d'); assert.equal(S.sub.stat, VOCI[1], 'quella che c\'è si salta'); batti('c'); assert.ok(!S.sub.cambia);
  batti('c'); batti('d'); batti(' '); assert.deepEqual([sue(), pr.rune], [[[VOCI[1], 0]], RUNE - 2 * SB.costo - SB.ritira]);
  batti('f'); assert.equal(S.sub.posto, null, 'il posto libero'); batti('f'); assert.equal(S.sub.posto, 0);
  metti(pr, S.sub.id, VOCI.slice(0, POSTI)); S.scegliPezzo(S.sub.id); S.rifai(); for (const n of [1, 2, 3, 4, 0]) { batti('f'); assert.equal(S.sub.posto, n, 'pieno, una riga è sempre scelta'); }
  batti('v'); assert.equal(S.luogo, 'vena');
});
test('con il controller: si sceglie con il cursore, che dopo aver aggiunto sta già su Ritira', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), su = t => io.vaiSu(io.voci().find(v => v.t === t)), { id } = S.sub, fai = grado => { S.quietaTiro = 0; conSeme(SEMI[grado], () => io.premi('conferma')); };
  io.attivo = true; S.taglio.height = 200; S.massimo = 1e4; Object.defineProperty(Controller, 'fuoco', { get: () => io.fuoco, set() {}, configurable: true });
  su(voci(S).find(t => t.stat === 'critico')); fai(0); assert.equal(S.sub.stat, 'critico'); assert.equal(pr.rune, RUNE);
  su(premi(S, 'sblocca')); fai(0); assert.deepEqual([R.substatDi(pr, id), pr.rune], [[['critico', 0]], RUNE - SB.costo]);
  io.premi('conferma'); assert.equal(pr.rune, RUNE - SB.costo, 'premuto due volte non spende ancora');
  fai(2); assert.deepEqual([R.substatDi(pr, id), pr.rune], [[['critico', 2]], RUNE - SB.costo - SB.ritira]);
  su(cambia(S)); fai(0); assert.ok(S.sub.cambia); su(voci(S).find(t => t.stat === 'vita')); fai(0); su(premi(S, 'sblocca')); fai(1); assert.deepEqual(R.substatDi(pr, id), [['vita', 1]]);
  su(righe(S)[1]); fai(0); assert.equal(S.sub.posto, null);
  Object.defineProperty(Controller, 'fuoco', { value: null, writable: true, configurable: true });
});

test('le substat si leggono anche nella scheda e, dove ci stanno, nel negozio', () => {
  for (const lingua of Object.keys(TESTI)) {
    const pr = progressi(), S = schermata(lingua, 412, 915, S => S.schedaGear(S.corpo, 'lui')), inizio = S.su('riga', { elenco: '' }).slice(0, -1); S.partita.progressi = pr; S.rifai();
    const arma = pr.equip.lui.arma, N = schermata(lingua, 1276, 636, S => S.negozio(S.corpo, S.partita)); N.partita.progressi = pr; Object.assign(N, { ramo: 'lui', pezzo: arma });
    assert.ok(!tutto(S).includes(inizio), 'senza substat niente riga');
    for (let i = 0; i < VOCI.length; i += POSTI) {
      metti(pr, arma, VOCI.slice(i, i + POSTI).map((k, n) => [k, n % SB.gradi.length])); S.rifai(); N.rifai();
      for (const [dove, X] of [['scheda', S], ['negozio', N]]) { assert.ok(letto(X, inizio.trim()), dove); for (const [k, g] of R.substatDi(pr, arma)) assert.ok(letto(X, `${S.su('sigle.' + k).replace('%', '')} ${S.valoreStat(k, g)}`), `${dove} ${k}: ${tutto(X)}`); }
    }
    pr.gear[arma] = 0; assert.equal(N.rigaSubstat(arma), '');
  }
});
test('ogni substat indossata si legge nelle statistiche della scheda, e nei confronti', () => {
  for (const lingua of Object.keys(TESTI)) for (const stat of VOCI) {
    const pr = progressi(), S = schermata(lingua, 412, 915, S => S.schedaStatistiche(S.corpo, 'lui')), { arma, armatura } = pr.equip.lui, sue = [stat, ...VOCI.filter(k => k !== stat).slice(0, POSTI - 1)];
    S.partita.progressi = pr; metti(pr, arma, sue, ULTIMO); metti(pr, armatura, sue, ULTIMO);
    S.rifai(); assert.ok(!/undefined|NaN/.test(tutto(S)), tutto(S));
    const nome = S.su('voci.' + stat).replace(/ %$/, '').toLowerCase(), numero = `+${S.partita.cifra(SB.voci[stat][ULTIMO] * 2)}${SB.fisse.includes(stat) ? '' : '%'}`;
    if (['difesaFissa', 'difesa', 'danniSkill', 'danniUlti', 'resistenza', 'rottura', 'cureRicevute'].includes(stat)) assert.ok(letto(S, `${numero} ${nome}`) || letto(S, `${numero} ${S.maiuscola(nome)}`), `${numero} ${nome}: ${tutto(S)}`);
    for (const g of S.pezziSubstat('lui').filter(g => !R.effettiUlti(g))) for (const q of S.confrontoGear('lui', g)) assert.ok(!/undefined|NaN/.test(q.testo), q.testo);
  }
});
test('chi scala su vita o difesa: la pagina dice che le substat d\'attacco non gli servono, e in rosso', () => {
  for (const lingua of Object.keys(TESTI)) for (const ramo of TUTTI) {
    const S = apri(progressi(), ramo, [640, 360], lingua), { scala } = D.personaggi[ramo], c = S.cornice, scrive = c.testo; let rosse = '';
    c.testo = (x, y, t, colore, ...altro) => { if (colore === ASPETTO.colori.male) rosse += t + ' '; return scrive.call(c, x, y, t, colore, ...altro); };
    for (const stat of ['attacco', 'attaccoFisso', 'vita', 'difesa']) {
      rosse = ''; scegli(S, S.sub.id, { stat });
      assert.ok(letto(S, fraseAttesa(S, stat)), `${ramo} ${stat}`);
      assert.equal(rosse.includes(S.su(`frasiScala.${scala || 'vita'}.attacco`).split(' ').slice(0, 2).join(' ')), !!scala && stat.startsWith('attacco'), `${ramo} ${stat}: ${rosse}`);
    }
  }
});
test('le stat che sono punti si scrivono senza "%", le altre con; e la pagina dice i valori veri', () => {
  assert.ok(SB.fisse.length); assert.equal(VOCI.length, 16);
  for (const lingua of Object.keys(TESTI)) {
    const S = apri(progressi(), 'lui', [640, 360], lingua);
    for (const [stat, valori] of Object.entries(SB.voci)) { const segno = SB.fisse.includes(stat) ? '' : '%'; valori.forEach((n, g) => assert.equal(S.valoreStat(stat, g), `+${S.partita.cifra(n)}${segno}`)); assert.equal(S.intervallo(stat), `${S.partita.cifra(valori[0])}-${S.partita.cifra(valori[ULTIMO])}${segno}`); }
    // Ogni grado ha una parola e un colore pieno suoi
    const parole = SB.gradi.map((_, g) => S.su('gradi.' + g)), corte = SB.gradi.map((_, g) => S.su('gradiCorti.' + g)), colori = ASPETTO.substat.gradi.map(g => g.fondo);
    for (const x of [parole, corte, colori]) assert.equal(new Set(x).size, SB.gradi.length);
  }
});
test('ogni stat ha nome, sigla, frase e icona, in tutte e due le lingue', () => {
  const voci = R.vociSubstat(), S = apri(progressi()), nomi = ASPETTO.icone.nomi;
  for (const [lingua, T] of Object.entries(TESTI)) {
    const { voci: n, sigle, frasi } = T.grafica.substat;
    for (const gruppo of [n, sigle, frasi]) {
      assert.deepEqual(Object.keys(gruppo), voci, lingua);
      assert.equal(new Set(Object.values(gruppo)).size, voci.length, `${lingua}: due uguali`);
      for (const t of Object.values(gruppo)) assert.ok(t && !/[—–]/.test(t), t);
    }
    // Due righe accanto, a 640x360, e una sola in verticale, a 360x640
    const dentro = ASPETTO.substat.riquadro(640) - 24, largo = dentro - Math.floor(dentro * ASPETTO.substat.sinistra) - 10;
    for (const k of voci) { assert.ok(S.cornice.aCapo(frasi[k], largo).length <= 2, `${lingua} ${k}: più di due righe`); assert.ok(S.cornice.larga(frasi[k]) <= 336, `${lingua} ${k}: più di una riga in verticale`); }
  }
  for (const k of voci) assert.ok(nomi.includes(ASPETTO.substat.icone[k]), k);
});

// --- La Vena -------------------------------------------------------------------------
for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`la Vena ${formato.join('x')} ${lingua}: pagina, run in corso, vinta e persa`, () => {
  for (const pr of [progressi(3), progressi()]) {
    const S = apri(pr, 'lui', formato, lingua, 'vena'), p = S.partita, ok = caso => { assert.ok(!/undefined|\{|NaN|grafica\./.test(tutto(S)), `${caso}: ${tutto(S)}`); for (const f of [S.corpo, S.cornice]) for (const q of f.scritte) assert.ok(q.x >= 0 && q.x + q.l <= formato[0], `${caso}: "${q.t}" esce`); };
    p.borgo = { novita: false, arriva(...x) { this.dove = x; } }; p.schermate = S; p.piano = () => {}; p.ferma = () => {};
    ok('pagina'); assert.ok(!premi(S, 'entra').ferma);
    premi(S, 'entra').azione();
    assert.ok(p.stato.vena && R.inCorso(p.stato)); assert.deepEqual(p.numeroVena(), { scontro: 1, scontri: D.vena.piani.length });
    S.vai('vena'); ok('in corso'); assert.ok(premi(S, 'entra').ferma); assert.ok(tutto(S).includes(p.tVena('inCorso', p.stato)));
    const suo = p.stato; premi(S, 'entra').azione(); assert.equal(p.stato, suo, 'non si perde la run in corso');
    S.corpo.tocchi.find((t, i) => S.corpo.pulsanti[i]?.t === S.v('abbandona') || (t.bottone && !t.vivo)).azione();
    assert.equal(S.luogo, 'abbandona'); ok('abbandona'); assert.ok(S.corpo.scritte.map(q => q.t).join(' ').includes(p.tVena('abbandonaTesto', suo)));
    S.corpo.tocchi.at(-1).azione(); assert.deepEqual([p.stato, S.luogo], [null, 'vena'], 'abbandonata, si torna qui');
    for (const fase of ['uscita', 'sconfitta']) {
      p.entraVena(); Object.assign(p.stato, { fase, piano: D.vena.piani.at(-1) }); if (fase === 'uscita') p.stato.guadagni.rune = D.vena.rune;
      S.vai('riepilogo'); ok(fase);
      assert.ok(tutto(S).includes(p.tVena(fase === 'uscita' ? 'vinta' : 'persa')));
      assert.equal(tutto(S).includes(`+${D.vena.rune}`), fase === 'uscita');
      const ripeti = S.cornice.tocchi.find(t => t.tasto === 'ripeti'), prima = p.stato; assert.ok(ripeti); ripeti.azione(); assert.ok(p.stato !== prima && p.stato.vena, 'si ripete');
      p.stato = prima; S.venaDa = 'nani'; p.esci(); assert.equal(S.luogo, 'nani');
    }
  }
});
test('nella Vena va anche la squadra della gilda, e si ripete con la stessa', () => {
  const S = apri(progressi(), 'lui', undefined, undefined, 'vena'), p = S.partita;
  p.borgo = { novita: false, arriva() {} }; p.schermate = S; p.piano = () => {};
  assert.ok(S.puoSeconda('vena')); S.conGilda = true; S.rifai(); premi(S, 'entra').azione();
  assert.ok(p.stato.gilda && p.stato.vena && p.stato.eroi.every(e => R.dellaGilda(e.id)));
  p.stato.fase = 'sconfitta'; S.conGilda = false; S.vai('riepilogo');
  S.cornice.tocchi.find(t => t.tasto === 'ripeti').azione(); assert.ok(p.stato.gilda);
});
test('dalla Vena si torna da dove si era venuti: dai nani, o nella miniera se ci si era arrivati dal filone', () => {
  for (const lingua of Object.keys(TESTI)) {
    const S = apri(progressi(undefined, 0), 'lui', undefined, lingua), p = S.partita, t = TESTI[lingua].grafica, fine = () => { p.stato = { ...R.iniziaVena(p.progressi, 1), fase: 'sconfitta' }; const nome = S.tornando(p.stato); p.stato = null; return nome; };
    assert.ok(tutto(S).includes(t.substat.titolo));
    for (const apre of [() => { S.tasto = null; S.tastoSubstat({ key: 'v' }); }, () => S.cornice.tocchi.find(t => t.tasto?.[1] === 'V').azione()]) {
      S.apriSubstat(); apre(); assert.deepEqual([S.luogo, S.venaDa, fine()], ['vena', 'nani', t.vena.torna]);
      S.indietro(); assert.equal(S.luogo, 'nani');
    }
    S.apriVena(); assert.deepEqual([S.luogo, S.venaDa, fine()], ['vena', null, t.vena.tornaMiniera]);
    S.villaggio = () => null; S.vai('squadraVena'); S.vai('vena'); S.indietro(); assert.equal(S.luogo, 'villaggio', 'cambiare squadra non cambia da dove si viene');
  }
});
test('chiuse finché non si finisce la zona giusta', () => {
  const pr = progressi(REGIONI.indexOf(SB.dopo)), S = apri(pr); S.sub.stat = 'critico';
  const prima = JSON.stringify(pr); S.mettiStat(); S.sub.posto = 0; S.ritiraStat();
  assert.ok(!R.substatAperte(pr)); assert.equal(JSON.stringify(pr), prima); assert.equal(R.iniziaVena(pr, 1), null);
});
test('se l\'ultimo nemico cade nel suo turno, la stanza del secondo scontro si rifà lo stesso', async () => {
  const p = progressi(3); let prima = null;
  const passo = s => { if (s.fase === 'avanza') return R.avanza(s); if (s.fase === 'parata') return R.risolviParata(s, 'perfetta'); if (R.coperte(s)) return R.giraCarta(s, R.cartaAutomatica(s)); const u = R.ultiAutomatica(s); if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio); const m = R.sceltaAutomatica(s); return R.esegui(s, m.skill, m.bersaglio); };
  for (let k = 0; k < 600 && !prima; k++) for (const s = R.iniziaVena(p, k * 7919 + 3), piano = s.piano; R.inCorso(s) && s.piano === piano;) { const era = structuredClone(s); passo(s); if (era.fase === 'avanza' && s.piano !== piano && R.inCorso(s)) { prima = era; break; } }
  assert.ok(prima, 'capita');
  const P = schermata('it', 640, 360, () => {}).partita; let rifatta = 0;
  Object.assign(P, { progressi: p, stato: prima, giro: 0, occupato: false, auto: false, inScena: prima.piano, incassa: e => e, mostra: async () => false, dico() {}, invita: () => assert.fail('la mano passa al giocatore senza la stanza nuova'),
    allinea() { assert.equal(this.stato.piano, this.inScena, 'non si disegna chi non è ancora in scena'); }, piano() { rifatta++; }, stanza: { pausa: async () => {} }, schermate: { dopoScontro: (conto, poi) => poi(), chiudi() {}, vai() {} } });
  await P.ciclo(); assert.equal(rifatta, 1);
});
