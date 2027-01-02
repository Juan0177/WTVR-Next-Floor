// Il cimitero: node --test prove/cimitero.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, creaRegole } = require('./carica')(), R = creaRegole(DATI), C = DATI.cimitero, regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].rovescio);
const { MAPPE, TOMBE, mappaDi, caselleChiuse } = require('../grafica/mappe.js'), ASPETTO = require('../grafica/aspetto.js');
new Function('TESTI', fs.readFileSync(path.join(__dirname, '../grafica/testi.js'), 'utf8'))(TESTI);
const copia = x => JSON.parse(JSON.stringify(x));

const progressi = (fino = regioni.length, cambia = () => {}) => {
  const p = R.nuoviProgressi();
  regioni.slice(0, fino).forEach(id => { p.completate[id] = 1; });
  for (const id of R.tombe) if (p.completate[R.postoCapo(id).regione]) p.vinti[id] = 1;
  cambia(p);
  return p;
};
function finisci(s, vince) {
  for (const e of s.eroi) if (!vince) { e.pv = 1; e.scudo = 0; }
  for (let i = 0; i < 800 && !['uscita', 'sconfitta'].includes(s.fase); i++) {
    if (vince) { for (const e of s.eroi) e.pv = e.pvMax; for (const n of s.nemici) { n.pv = Math.min(n.pv, 1); n.lastre = n.scudo = 0; } }
    else for (const n of s.nemici) n.pv = n.pvMax = 1e9;
    if (s.fase === 'avanza') R.avanza(s);
    else R.esegui(s, DATI.personaggi[s.attore].skill[0], R.bersagliValidi(s, DATI.personaggi[s.attore].skill[0])[0].id);
  }
  assert.equal(s.fase, vince ? 'uscita' : 'sconfitta');
}

test('c\'è una tomba per ogni guardiano e ogni boss, e nient\'altro', () => {
  assert.deepEqual([...R.tombe, ...C.senza].sort(), Object.keys(DATI.guadagni.essenzaCapi).sort());   // o ha la sua tomba, o sta tra chi non ne ha: mai tutti e due, mai nessuno
  assert.deepEqual([...new Set(C.senza.map(id => R.postoCapo(id).regione))], ['casa', 'mezzanino', 'cima', 'stazione', 'centrale', 'fondamenta']);   // la Casa non lascia ombre, lì non è morto nessuno; il Mezzanino tiene da parte, e la cima e Ribalta nemmeno
  for (const id of C.senza) assert.equal(R.iniziaOmbra(progressi(), 1, id), null, id);
  assert.deepEqual(TOMBE.map(t => t.capo).sort(), [...R.tombe].sort());
  for (const id of R.tombe) assert.ok(R.postoCapo(id), id);
});

test('si apre dopo la Fucina, e le tombe di chi non è stato battuto restano chiuse', () => {
  assert.equal(C.dopo, 'fucina');
  const prima = progressi(1), dopo = progressi(2);
  assert.ok(!R.cimiteroAperto(prima) && !R.tombaAperta(prima, 're') && R.iniziaOmbra(prima, 1, 're') === null);
  assert.deepEqual(R.tombe.filter(id => R.tombaAperta(dopo, id)), ['guardiano', 're', 'capomastro', 'colosso']);
  assert.equal(R.iniziaOmbra(dopo, 1, 'campionessa'), null);
  assert.equal(R.iniziaOmbra(dopo, 1, 'scheletro'), null);
});

for (const tipo of ['guardiano', 're', 'colosso', 'regina', 'astronoma']) test(`${tipo}: si affronta da solo, con la forza presa dalla squadra`, () => {
  const debole = progressi(), forte = progressi(5, p => { for (const id of Object.keys(p.gear)) p.gear[id] = DATI.gear[id].livelli.length; for (const id of Object.keys(p.gear)) R.equipaggia(p, id); });
  const [a, b] = [debole, forte].map(p => R.iniziaOmbra(p, 3, tipo)), posto = R.postoCapo(tipo);
  assert.deepEqual([a.regione, a.piano, a.buff.length, a.tomba], [posto.regione, posto.piano, 0, tipo]);
  assert.ok(a.nemici.some(n => n.tipo === tipo));
  const capo = s => s.nemici.find(n => n.tipo === tipo);
  assert.ok(capo(b).pvMax > capo(a).pvMax * 1.5 && capo(b).attacco > capo(a).attacco * 1.2, 'chi è più forte trova un\'ombra più forte');
});

test('le ombre seguono la squadra fino all\'ultimo nodo e a ogni tratto', () => {
  const misura = (nodi, tratti = []) => R.iniziaOmbra(progressi(regioni.length, p => { p.nodi = nodi; p.tratti = tratti; }), 1, 're').misura;
  const senzaStat = Object.keys(DATI.nodi).filter(id => !DATI.nodi[id].stat), eroi = R.iniziaOmbra(progressi(), 1, 're').eroi.map(e => e.id);
  const suoi = senzaStat.filter(id => ['coppia', ...eroi].includes(DATI.nodi[id].ramo));
  let prima = misura([]);
  suoi.forEach((_, i) => { const m = misura(suoi.slice(0, i + 1)); assert.ok(m.vita > prima.vita && m.danno > prima.danno, suoi[i]); prima = m; });
  const svegli = misura(suoi, eroi.flatMap(id => R.trattiDi(id).slice(0, 1)));
  assert.ok(svegli.vita > prima.vita && svegli.danno > prima.danno);
  const costo = ramo => Object.values(DATI.nodi).filter(n => n.ramo === ramo && !n.piccolo).reduce((t, n) => t + n.costo * (C.pesi[n.regione] ?? 1), 0);
  const compagni = Object.keys(DATI.personaggi).filter(id => !['lui', 'lei'].includes(id)).map(costo).sort((a, b) => b - a).slice(0, 3);
  assert.ok(['coppia', 'lui', 'lei'].map(costo).concat(compagni).reduce((a, b) => a + b) < C.quanta, 'con più nodi va alzata "quanta" e vanno rimisurate le ombre');
});

test('la prova della strega ha numeri suoi: ritoccare un\'ombra non la cambia', () => {
  const D = copia(DATI);
  for (const o of Object.values(D.cimitero.ombre)) { o.vita *= 2; o.danno *= 2; }
  const [a, b] = [DATI, D].map(d => { const Q = creaRegole(d), p = progressi(4); return Q.iniziaOmbra(p, 1, Q.PROVA).misura; });
  assert.deepEqual(a, b);
});

test('vinta: metà dell\'essenza la prima volta, un quinto poi, e niente altro cambia', () => {
  const p = progressi(3, p => { p.ripartenza = null; }), prima = copia(p), capo = DATI.guadagni.essenzaCapi.colosso;
  for (const parte of [C.premio.prima, C.premio.poi, C.premio.poi]) {
    const e = p.essenza, s = R.iniziaOmbra(p, 5, 'colosso'), atteso = Math.round(capo * parte);
    assert.equal(R.premioOmbra(p, 'colosso'), atteso);
    finisci(s, true);
    R.incassa(p, s); R.incassa(p, s);         // si può chiamare più volte
    assert.equal(p.essenza - e, atteso);
  }
  assert.equal(p.ombre.colosso, 3);
  assert.deepEqual({ ...p, essenza: 0, ombre: 0 }, { ...prima, essenza: 0, ombre: 0, bestiario: { volte: { colosso: 3 }, almeno: [] } });
});

const PIENO = progressi();
const dentro = (s, tipo = s.tomba) => s.nemici.find(n => n.tipo === tipo);

test('quante volte: ogni ombra da una al massimo, la prova della strega una sola', () => {
  for (const id of R.tombe) assert.equal(R.volteMassime(id), C.volte);
  assert.equal(R.volteMassime(R.PROVA), 1);
  for (const volte of [0, -1, 1.5, C.volte + 1, NaN, '2', null]) assert.equal(R.iniziaOmbra(PIENO, 1, 'guardiano', null, volte), null, String(volte));
  if (R.provaAperta(PIENO)) assert.equal(R.iniziaOmbra(PIENO, 1, R.PROVA, null, 2), null);
  assert.deepEqual(R.iniziaOmbra(PIENO, 1, 're', null, 1), R.iniziaOmbra(PIENO, 1, 're'));
});

test('più volte insieme: le barre restano quelle, ognuna con la vita di tutte le volte, e il resto non cambia', () => {
  for (const id of R.tombe) {
    const una = R.iniziaOmbra(PIENO, 3, id), tre = R.iniziaOmbra(PIENO, 3, id, null, 3), [a, b] = [una, tre].map(s => dentro(s));
    assert.deepEqual([b.pv, b.pvMax], [a.pvMax * 3, a.pvMax * 3], id);
    assert.equal(R.barreDi(b), DATI.nemici[id].barre || 1, id);
    const { volte, ...resto } = b;
    assert.deepEqual({ ...resto, pv: 0, pvMax: 0 }, { ...a, pv: 0, pvMax: 0 }, `${id}: attacco, scudo e velocità`);
    assert.equal(R.unaVita(b), a.pvMax);
    assert.deepEqual(tre.misura, una.misura, id);
    assert.equal(tre.nemici.length, una.nemici.length, id);
  }
});

test('più volte insieme: anche la barra dopo ha la vita di tutte, e chi sostituisce l\'Astronoma pure', () => {
  const s = R.iniziaOmbra(PIENO, 3, 'suggeritore', null, 4), n = dentro(s), ev = [];
  R.ferisci(s, n, 1e12, ev);
  if (n.barra === 1) { n.scudo = 0; n.pv = 1; R.ferisci(s, n, 1e12, ev); }
  assert.deepEqual([n.barra, n.pv], [2, n.pvMax]); assert.equal(n.pvMax, dentro(R.iniziaOmbra(PIENO, 3, 'suggeritore')).pvMax * 4);
  const vita = volte => { const x = R.iniziaOmbra(PIENO, 3, 'astronoma', null, volte), a = dentro(x); a.scudo = 0; a.pv = 1; R.ferisci(x, a, 1e12, []); assert.equal(x.trono, a); return dentro(x, 'orologiaio').pvMax; };
  assert.equal(vita(3), vita(1) * 3);
});

test('più volte insieme: chi rinasce chiede lo stesso colpo di sempre, e il limite a colpo e i link pure', () => {
  const o = R.iniziaOmbra(PIENO, 3, 'orologiaio', null, 5), n = dentro(o), una = R.unaVita(n);
  assert.equal(Math.round(R.sogliaRinascita(n) * n.pvMax), Math.round(una * DATI.generali.rinascita.sotto));
  const tolto = volte => { const s = R.iniziaOmbra(PIENO, 3, 'impresario', null, volte), i = dentro(s); i.scudo = 0; const prima = i.pv; R.ferisci(s, i, 1e12, []); return prima - i.pv; };
  assert.equal(tolto(5), tolto(1));
});

test('più volte insieme: la Furia aspetta, come se le altre volte fossero già finite', () => {
  const { round, fine } = DATI.generali.furia, p = progressi(regioni.length, p => { p.reclute = ['chierica']; p.healer = 'chierica'; }), s = R.iniziaOmbra(p, 3, 'guardiano', null, 3), una = R.iniziaOmbra(p, 3, 'guardiano'), a = r => r * DATI.generali.durataRound;
  assert.equal(R.furia(una, a(round - 1)), 1); assert.ok(R.furia(una, a(round)) > 1);
  assert.equal(R.furia(s, a(fine * 2 + round - 1)), 1); assert.equal(R.furia(s, a(fine * 2 + round)), R.furia(una, a(round)));
  s.tempo = a(fine * 3) - 1; for (const n of s.nemici) n.attesa = 1e6; for (const e of s.eroi) e.attesa = 50;
  const ev = R.avanza(s);
  assert.equal(ev.find(e => e.tipo === 'crollo')?.fine, fine * 3); assert.equal(s.fase, 'sconfitta');
});

test('i premi si sommano: la prima vittoria vale di più, le altre come sempre, e chi cade non prende niente', () => {
  const p = progressi(3), [prima, poi] = ['prima', 'poi'].map(k => Math.round(DATI.guadagni.essenzaCapi.capomastro * C.premio[k]));
  for (const [volte, atteso, battute] of [[4, prima + 3 * poi, 4], [2, 2 * poi, 6]]) {
    const e = p.essenza, s = R.iniziaOmbra(p, 5, 'capomastro', null, volte);
    assert.equal(R.premioOmbra(p, 'capomastro', undefined, volte), atteso);
    finisci(s, true); R.incassa(p, s); R.incassa(p, s);
    assert.deepEqual([p.essenza - e, p.ombre.capomastro], [atteso, battute]);
  }
  const uguale = copia(p), s = R.iniziaOmbra(p, 5, 'capomastro', null, 5);
  finisci(s, false); R.incassa(p, s);
  assert.deepEqual(p, uguale);
});

test('anche le lacrime dei boss si sommano', () => {
  const p = progressi(), id = Object.keys(p.lacrime).find(x => R.lacrimeOmbra(p, x)), una = R.lacrimeOmbra(p, id), avute = p.lacrime[id], s = R.iniziaOmbra(p, 5, id, null, 3);
  assert.ok(una > 0); assert.equal(R.lacrimeOmbra(p, id, 3), una * 3);
  finisci(s, true); R.incassa(p, s);
  assert.equal(p.lacrime[id] - avute, una * 3);
});

test('più volte insieme: si salva e si riprende a metà, e una run di prima vale una volta', () => {
  const p = progressi(), s = R.iniziaOmbra(p, 5, 'mastro', null, 3);
  for (let i = 0; i < 3 && s.fase === 'avanza'; i++) R.avanza(s);
  const testo = R.scriviSalvataggio(p, {}, s);
  assert.deepEqual(R.leggiSalvataggio(testo).run, copia(s));
  const con = cambia => { const v = JSON.parse(testo); cambia(v.run); return R.leggiSalvataggio(JSON.stringify(v))?.run ?? null; };
  for (const cambia of [r => { r.volte = C.volte + 1; }, r => { r.volte = 2; }, r => { r.volte = 1; }, r => { delete r.nemici.find(n => n.tipo === 'mastro').volte; }]) assert.equal(con(cambia), null);
  const v = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaOmbra(p, 5, 'mastro'))); delete v.run.volte;
  assert.equal(R.leggiSalvataggio(JSON.stringify(v)).run.volte, 1);
  const trono = R.iniziaOmbra(p, 3, 'astronoma', null, 2), a = dentro(trono); a.scudo = 0; a.pv = 1; R.ferisci(trono, a, 1e12, []);
  assert.deepEqual(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, trono)).run?.trono, copia(trono.trono), 'con il boss sul trono');
});

test('persa: non si perde e non si guadagna nulla', () => {
  const p = progressi(3), prima = copia(p), s = R.iniziaOmbra(p, 5, 're');
  finisci(s, false);
  R.incassa(p, s);
  assert.deepEqual(p, { ...prima, bestiario: p.bestiario });   // il bestiario lo controlla bestiario.js
});

test('i buff salvati al guardiano restano dove sono', () => {
  const p = progressi(3), run = R.iniziaRun(p, 1, false, 'cripta');
  p.ripartenza = { regione: 'cripta', piano: 6, buff: ['x'], compagni: [] };
  const s = R.iniziaOmbra(p, 5, 're');
  finisci(s, true);
  R.incassa(p, s);
  assert.deepEqual(p.ripartenza, { regione: 'cripta', piano: 6, buff: ['x'], compagni: [] });
  assert.ok(run);
});

test('lo scontro si salva e si riprende; una tomba chiusa o una misura rovinata no', () => {
  const p = progressi(4), s = R.iniziaOmbra(p, 5, 'mastro');
  for (let i = 0; i < 3 && s.fase === 'avanza'; i++) R.avanza(s);
  const testo = R.scriviSalvataggio(p, {}, s), letto = R.leggiSalvataggio(testo);
  assert.deepEqual(letto.run, copia(s));
  const rovina = cambia => { const v = JSON.parse(testo), run = v.run; cambia(run); return R.leggiSalvataggio(JSON.stringify(v)); };
  assert.equal(JSON.parse(testo).run.tomba, 'mastro');
  for (const cambia of [r => { r.tomba = 'orologiaio'; }, r => { r.misura = null; }, r => { r.misura.vita = -1; }, r => { r.tomba = null; }, r => { r.piano = 1; }]) assert.equal(rovina(cambia)?.run ?? null, null);
});

test('un salvataggio della versione 15 si legge ancora, run compresa', () => {
  const p = progressi(3), v = JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaRun(p, 4, false, 'cripta')));
  const chiave = Object.keys(v).find(k => v[k] === DATI.versioneSalvataggio);
  v[chiave] = 15;
  for (const dove of Object.values(v)) if (dove && typeof dove === 'object') delete dove.ombre;
  delete v.ombre; delete v.run.tomba; delete v.run.misura; delete v.run.guadagni.essenzaOmbre;
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(letto?.run && letto.run.tomba === null);
  assert.deepEqual(letto.progressi.ombre, R.nuoviProgressi().ombre);
});

test('sulla mappa si arriva davanti a ogni tomba, e si torna al villaggio', () => {
  for (const [nome, livello, da, mete] of [['cimitero', 1, 'porta', [...TOMBE.map(t => MAPPE.cimitero.arrivi[t.capo]), [13, 4], [13, 40]]], ...[1, 2, 3, 4].map(l => ['borgo', l, 'inizio', [MAPPE.borgo.arrivi.cimitero, [26, 12]]])]) {
    const m = mappaDi(nome, livello), chiuse = caselleChiuse(m), visti = new Set(), coda = [m.arrivi[da]];
    for (const g of m.gente) chiuse.add(g.x + ',' + g.y);
    for (const [x, y] of coda) for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const k = X + ',' + Y;
      if (visti.has(k) || chiuse.has(k) || !m.terreno[Y]?.[X]) continue;
      visti.add(k); coda.push([X, Y]);
    }
    for (const [x, y] of mete) assert.ok(visti.has(x + ',' + y), `${nome} ${livello}: ${x},${y}`);
  }
  const albero = MAPPE.borgo.azioni.find(a => a.verso === 'cimitero');
  assert.ok(MAPPE.cimitero.arrivi[albero.arrivo] && ASPETTO.borgo.scene[albero.se]);
});

test('ogni tomba ha il suo disegno, e chi parla ha le sue frasi nelle due lingue', () => {
  for (const id of [...R.tombe, 'alberoSecco']) for (const f of ASPETTO.borgo.cose[id]) assert.ok(fs.existsSync(path.join(__dirname, '../grafica', f)), f);
  for (const [lingua, { grafica, cimitero }] of Object.entries(TESTI)) {
    assert.equal(grafica.scene.cimitero.length, ASPETTO.borgo.scene.cimitero.length, lingua);
    assert.ok(grafica.gente.becchino && grafica.luoghi.cimitero && ['alberoSecco', 'cimitero', 'lapidi'].every(k => grafica.cose[k] && grafica.cartelli[k]));
    assert.deepEqual(Object.keys(cimitero), Object.keys(TESTI.en.cimitero));
  }
});
