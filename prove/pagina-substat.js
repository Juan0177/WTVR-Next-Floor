// La pagina delle substat e la Vena nella versione grafica: tutto dentro al suo riquadro, tocco, tastiera, tiro che esce e che non esce, ricarica con un tiro in sospeso: node --test prove/pagina-substat.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ASPETTO, DATI, TESTI, R, schermata, dentro } = require('./schermata'), D = R.dati, TUTTI = Object.keys(D.personaggi), REGIONI = Object.keys(DATI.regioni), SB = D.substat, FORMATI = [[640, 360], [851, 424], [1276, 636], [1440, 760], [360, 640], [412, 747], [412, 915], [541, 981]];
const ULTIMO = SB.gradi.length - 1;
function progressi(quante = REGIONI.length, rune = 9) {
  const p = R.nuoviProgressi();
  p.reclute = TUTTI.filter(id => DATI.personaggi[id] && DATI.personaggi[id].ruolo !== 'protagonista');
  REGIONI.slice(0, quante).forEach(r => { p.completate[r] = 1; });
  if (quante === REGIONI.length) { Object.assign(p, { quest: 3, oro: 1e9, ingaggi: [...R.capitoli] }); R.costruisciGilda(p); for (const id of Object.keys(DATI.gilda.personaggi)) R.arruola(p, id); }
  for (const id of Object.keys(p.gear)) p.gear[id] = 1;
  p.rune = rune;
  return p;
}
function apri(pr, ramo = 'lui', [largo, alto] = [640, 360], lingua = 'it', luogo = 'bottega', nomi) {
  const S = schermata(lingua, largo, alto, S => S[S.luogo](S.corpo, S.partita), nomi);
  Object.assign(S.partita, { progressi: pr, stato: null }); S.partita.squadra.scelta = true;
  S.taglio.setViewport = (x, y, width, height) => Object.assign(S.taglio, { x, y, width, height });
  Object.assign(S, { ramo, luogo, disegnaCursore() {} });
  S.vai(luogo); if (luogo === 'bottega') { S.parte = 'substat'; S.rifai(); }
  return S;
}
const premi = (S, tasto) => S.cornice.tocchi.find(t => t.tasto === tasto), tutto = S => [...S.corpo.scritte, ...S.cornice.scritte].map(t => t.t).join(' ');
const conSeme = (seme, fai) => { const m = Math.random; Math.random = () => seme / 2 ** 31; try { return fai(); } finally { Math.random = m; } };
// Il primo seme con cui il tiro va come si vuole
function seme(pr, { id, posto, stat }, vuole) { for (let k = 0; k < 5000; k++) { const q = structuredClone(pr), x = R.tiraSubstat(q, id, posto, stat, Math.floor(k / 2 ** 31 * 2 ** 31)); if (x && vuole(x)) return k; } throw new Error('nessun seme'); }
const libera = (pr, id, posto) => R.vociSubstat(D.gear[id].per).find(k => !R.substatDi(pr, id).some(([s]) => s === k) && !R.bloccoTiro(pr, id, posto, k));
const tira = (S, vuole) => { const k = seme(S.partita.progressi, S.sub, vuole); S.quietaTiro = 0; conSeme(k, () => premi(S, 'sblocca').azione()); };

function controlla(S, caso) {
  const { corpo: f, cornice: c, taglio: t } = S, { largo, alto } = S.partita.stanza.formato, verticale = alto > largo, scritte = `${caso}: ${tutto(S)}`;
  assert.ok(!/undefined|\{|NaN|grafica\.|Infinity/.test(tutto(S)), scritte);
  for (const q of f.scritte) { const sua = f.schede.filter(r => q.x >= r.x && q.x < r.x + r.l && q.y >= r.y && q.y < r.y + r.a); assert.ok(sua.length && sua.every(r => dentro(q, r)), `${caso}: "${q.t}" esce dalla casella`); }
  assert.ok(t.height >= 100, `${caso}: l'elenco è alto solo ${t.height}`);
  // Il riquadro fermo: niente esce, niente si copre
  const r = verticale ? { x: 0, y: t.y + t.height, l: largo, a: alto - t.y - t.height } : { x: t.width, y: t.y, l: largo - t.width, a: alto - t.y }, qui = q => q.x >= r.x && q.y >= r.y, suoi = c.scritte.filter(qui), tasti = c.pulsanti.filter(qui), riquadri = c.schede.filter(qui);
  for (const b of riquadri) {
    assert.ok(dentro(b, r), `${caso}: un riquadro esce, ${JSON.stringify(b)} da ${JSON.stringify(r)}`);
    for (const o of riquadri) if (o !== b && !dentro(o, b) && !dentro(b, o)) assert.ok(!(o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.a && b.y < o.y + o.a), `${caso}: due riquadri si coprono, ${JSON.stringify([b, o])}`);
  }
  for (const q of suoi) {
    assert.ok(dentro(q, r), `${caso}: "${q.t}" esce dal riquadro`);
    for (const b of riquadri) assert.ok(dentro(q, b) || !(b.x < q.x + q.l && q.x < b.x + b.l && b.y < q.y + q.a && q.y < b.y + b.a), `${caso}: "${q.t}" sta a metà di un riquadro`);
    for (const o of suoi) assert.ok(o === q || !(o.x < q.x + q.l && q.x < o.x + o.l && o.y < q.y + q.a && q.y < o.y + o.a), `${caso}: "${q.t}" sopra a "${o.t}"`);
  }
  for (const b of tasti) { assert.ok(b.t.length > 3); assert.ok(Object.values(TESTI[S.partita.lingua].grafica.substat).includes(b.t), `${caso}: il pulsante "${b.t}" è tagliato`); }
}

for (const formato of FORMATI) for (const lingua of Object.keys(TESTI)) test(`${formato.join('x')} ${lingua}: ci sta tutto, in ogni momento del tiro`, () => {
  const larghi = Object.fromEntries(TUTTI.map((id, i) => [id, i % 2 ? '@@@@@@@@@@' : '']));
  for (const ramo of TUTTI) {
    const base = progressi(), S = apri(base, ramo, formato, lingua, undefined, larghi), pr = S.partita.progressi;
    assert.equal(S.corpo.tocchi.length, S.pezziSubstat(ramo).length + 1);
    for (const id of S.pezziSubstat(ramo)) { S.sub = { id, posto: 0, stat: null }; S.rifai(); controlla(S, `${ramo} ${id}`); }
    const [id] = S.pezziSubstat(ramo);
    for (let posto = 0; posto < 3; posto++) for (const stat of R.vociSubstat(ramo)) { S.sub = { id, posto, stat }; if (!['doppia', 'alta'].includes(R.bloccoTiro(pr, id, posto, stat))) { S.rifai(); controlla(S, `${ramo} ${posto} ${stat}`); } }
    // Tutto al massimo, con i nomi più larghi
    const voci = R.vociSubstat(ramo).slice(-3), prima = structuredClone(pr);
    pr.substat[id] = { righe: voci.map(k => [k, ULTIMO]), mancati: SB.garanzia - 1 };
    S.sub = { id, posto: 1, stat: libera(pr, id, 1) }; S.rifai(); controlla(S, `${ramo} al massimo`);
    pr.substat[id].mancati = 0; S.rifai();
    if (SB.garanzia > 1 && SB.probabilita < 1) {
      tira(S, x => !x.voluta); controlla(S, `${ramo} da decidere`);
      S.quietaTiro = 0; premi(S, 'indossa').azione();
    }
    S.sub = { id, posto: 2, stat: libera(pr, id, 2) }; S.rifai();
    tira(S, x => x.voluta); controlla(S, `${ramo} uscita`); assert.ok(tutto(S).includes(S.su('uscita')));
    S.sub.stat = null; pr.rune = 0; S.rifai(); controlla(S, `${ramo} senza rune`);
    Object.assign(pr, prima); for (const g of Object.keys(pr.gear)) if (D.gear[g].per === ramo) pr.gear[g] = 0;
    S.rifai(); controlla(S, `${ramo} senza pezzi`);
    assert.ok(tutto(S).replace(/\s+/g, ' ').includes(S.su('vuoto', { chi: S.partita.nomeEroe(ramo) }).split(' ').slice(-4).join(' ')));
  }
});

test('la probabilità di ogni grado è quella con cui esce davvero', () => {
  const pr = progressi(), S = apri(pr), { id } = S.sub, altra = libera(pr, id, 0), sua = R.substatDi(pr, id)[0][0];
  for (const [stat, mancati] of [[altra, 0], [altra, SB.garanzia - 1], [sua, 0]]) {
    pr.substat[id] = { righe: structuredClone(R.substatDi(pr, id)), mancati };
    const usciti = SB.gradi.map(() => 0), parti = S.gradiTiro(id, 0, stat);
    let quanti = 0;
    for (let k = 0; k < 40000; k++) { const x = R.tiraSubstat(structuredClone(pr), id, 0, stat, k * 7919); if (x.voluta) { usciti[x.grado]++; quanti++; } }
    parti.forEach((n, g) => assert.ok(Math.abs(n - usciti[g] / quanti) < 0.02, `${stat} ${g}: detto ${n}, vero ${usciti[g] / quanti}`));
    assert.ok(Math.abs(parti.reduce((t, n) => t + n, 0) - 1) < 1e-9);
  }
});

test('prima si sceglie riga e stat, poi si tira; toccare non spende niente', () => {
  const pr = progressi(), S = apri(pr), prima = structuredClone(pr);
  assert.ok(premi(S, 'sblocca').ferma, 'senza una stat scelta non si tira');
  premi(S, 'sblocca').azione(); S.prendiSubstat();
  const righe = S.cornice.tocchi.filter(t => t.a === ASPETTO.substat.voce && t.x >= S.taglio.width), voci = () => S.cornice.tocchi.filter(t => t.a === ASPETTO.substat.scelta), M = R.vociSubstat('lui'), stat = libera(pr, S.sub.id, 1);
  assert.equal(righe.length, 3); assert.equal(voci().length, M.length);
  righe[1].azione(); assert.equal(S.sub.posto, 1);
  assert.deepEqual(voci().map(t => t.ferma), M.map(k => R.bloccoTiro(pr, S.sub.id, 1, k) !== null), 'spente quelle che le regole non danno');
  voci()[M.indexOf(stat)].azione(); assert.equal(S.sub.stat, stat);
  assert.deepEqual(pr, prima);
  assert.ok(tutto(S).includes(S.su('possibilita', { percento: Math.round(SB.probabilita * 100), stat: S.nomeStat(stat) })));
  for (const n of SB.voci[stat]) assert.ok(S.cornice.scritte.some(t => t.t === `+${S.partita.cifra(n)}%`), `si vede +${n}%`);
  righe[2].azione(); assert.equal(S.sub.stat, null, 'cambiando riga si sceglie di nuovo');
});

test('esce la stat voluta: è già sul pezzo, si vede, e un doppio tocco non spende un\'altra runa', () => {
  const pr = progressi(), S = apri(pr), stat = S.sub.stat = libera(pr, S.sub.id, 0), { id } = S.sub;
  S.rifai(); tira(S, x => x.voluta);
  assert.deepEqual([R.substatDi(pr, id)[0][0], pr.rune, pr.tiro, S.partita.salvati], [stat, 8, null, 1]);
  assert.ok(tutto(S).includes(S.su('uscita')));
  premi(S, 'sblocca').azione(); S.sub.stat = stat; S.rifai(); premi(S, 'sblocca').azione(); assert.equal(pr.rune, 8);
  assert.ok(!tutto(S).includes(S.su('uscita')), 'scelta un\'altra stat il riquadro torna com\'era');
  // Di nuovo la stessa: sale di sicuro, e lo dice
  assert.ok(tutto(S).includes(S.su('sale', { grado: '' }).split(':')[0]) || R.substatDi(pr, id)[0][1] === ULTIMO);
});

test('ne esce un\'altra: si sceglie se tenerla, anche dopo aver ricaricato il gioco', () => {
  for (const tiene of [true, false]) {
    const pr = progressi(), S = apri(pr, 'vera'), { id } = S.sub;
    S.sub = { id, posto: 1, stat: libera(pr, id, 1) }; S.rifai();
    const prima = structuredClone(R.substatDi(pr, id));
    tira(S, x => !x.voluta);
    assert.ok(pr.tiro && tutto(S).includes(S.su('altra')));
    premi(S, 'sblocca').azione(); S.lasciaSubstat(); assert.ok(pr.tiro, 'un doppio tocco non risponde da solo');
    // Ricaricato: si apre su un altro personaggio, ma la pagina porta a quello che aspetta
    const letto = R.leggiSalvataggio(R.scriviSalvataggio(pr, {}, null)).progressi, T = apri(letto, 'lui');
    assert.deepEqual(letto.tiro, pr.tiro);
    assert.deepEqual([T.ramo, T.sub.id, T.sub.posto], ['vera', id, 1]);
    assert.ok(tutto(T).includes(T.su('altra')) && tutto(T).includes(T.su('decidi').split(' ')[0]));
    // Si può guardare altro: lì il pulsante riporta al tiro che aspetta, e non si tira
    T.cambiaTab(-1); assert.notEqual(T.ramo, 'vera');
    const b = T.cornice.pulsanti.find(q => q.t === T.su('vaiSospeso')); assert.ok(b);
    premi(T, 'sblocca').azione(); assert.equal(T.ramo, 'vera');
    premi(T, tiene ? 'sblocca' : 'indossa').azione();
    const { stat, grado } = pr.tiro, dopo = structuredClone(prima); if (tiene) dopo[1] = [stat, grado];
    assert.deepEqual([R.substatDi(letto, id), letto.tiro], [dopo, null]);
    assert.ok(premi(T, 'sblocca'), 'si può tirare ancora');
  }
});

test('la garanzia si legge prima di tirare, e senza rune il pulsante porta alla Vena', () => {
  const pr = progressi(), S = apri(pr), { id } = S.sub, stat = libera(pr, id, 0);
  pr.substat[id] = { righe: structuredClone(R.substatDi(pr, id)), mancati: SB.garanzia - 1 };
  S.sub.stat = stat; S.rifai();
  assert.ok(R.tiroSicuro(pr, id, 0, stat));
  assert.ok(S.possibilita().length === 1 && S.possibilita()[0][0] === S.su('sicura', { grado: S.su('gradi.' + SB.garantito) }));
  pr.rune = 0; S.rifai(); premi(S, 'sblocca').azione(); assert.equal(S.luogo, 'vena');
});

const vero = S => {
  const sorgente = ['controller.js', 'suggerimenti.js'].map(f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8')).join('\n'), io = new Function('ASPETTO', 'Phaser', 'Effetti', 'Suono', 'TESTI', 'R', 'localStorage', 'addEventListener', 'matchMedia', 'DATI', 'D', sorgente + '; return Controller;')(ASPETTO, { Scene: class {} }, { tocco: f => f(), fai() {} }, { sveglia() {} }, TESTI, R, { getItem: () => null, setItem() {}, removeItem() {} }, () => {}, () => ({ matches: false }), DATI, D);
  Object.assign(S.partita.stanza, { introduzione: {}, parata: {} }); S.partita.schermate = S;
  return Object.assign(io, { partita: S.partita, fuoco: null, attivo: false, quieta: 0 });
};
test('dalla tastiera: su e giù il pezzo, F la riga, A e D la stat, Spazio tira o tiene, R lascia, V la Vena', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), batti = key => { const e = { key, target: {} }; S.tastoSubstat(e); io.daTastiera(e); }, pezzi = S.pezziSubstat('lui');
  S.taglio.height = 200; S.massimo = 1e4;
  batti('ArrowDown'); assert.equal(S.sub.id, pezzi[1]); batti('w'); assert.equal(S.sub.id, pezzi[0]);
  batti('f'); assert.equal(S.sub.posto, 1);
  batti(' '); assert.equal(pr.rune, 9, 'senza una stat Spazio non tira');
  const libere = R.vociSubstat('lui').filter(k => R.bloccoTiro(pr, S.sub.id, 1, k) === null);
  batti('d'); assert.equal(S.sub.stat, libere[0]); batti('d'); assert.equal(S.sub.stat, libere[1]); batti('a'); assert.equal(S.sub.stat, libere[0]);
  S.sub.stat = libera(pr, S.sub.id, 1); S.rifai();
  const prima = structuredClone(R.substatDi(pr, S.sub.id));
  conSeme(seme(pr, S.sub, x => !x.voluta), () => batti(' ')); assert.ok(pr.tiro); assert.equal(pr.rune, 8);
  batti(' '); assert.ok(pr.tiro, 'subito dopo Spazio non sceglie'); S.quietaTiro = 0;
  batti('r'); assert.equal(pr.tiro, null); assert.deepEqual(R.substatDi(pr, S.sub.id), prima);
  batti('v'); assert.equal(S.luogo, 'vena');
});
test('con il controller: si sceglie con il cursore, X lascia com\'era', () => {
  const pr = progressi(), S = apri(pr), io = vero(S), su = t => io.vaiSu(io.voci().find(v => v.t === t));
  io.attivo = true; S.taglio.height = 200; S.massimo = 1e4;
  const stat = libera(pr, S.sub.id, 0), tocco = () => S.cornice.tocchi.filter(t => t.a === ASPETTO.substat.scelta)[R.vociSubstat('lui').indexOf(stat)];
  su(tocco()); io.premi('conferma'); assert.equal(S.sub.stat, stat); assert.equal(pr.rune, 9);
  su(premi(S, 'sblocca')); conSeme(seme(pr, S.sub, x => !x.voluta), () => io.premi('conferma')); assert.ok(pr.tiro);
  io.premi('conferma'); assert.ok(pr.tiro, 'premuto due volte non sceglie da solo'); S.quietaTiro = 0;
  io.premi('ulti'); assert.equal(pr.tiro, null);
});

test('le substat si leggono anche nella scheda e, dove ci stanno, nel negozio', () => {
  const pr = progressi(), S = schermata('it', 412, 915, S => S.schedaGear(S.corpo, 'lui')); S.partita.progressi = pr; S.rifai();
  const [stat, grado] = R.substatDi(pr, pr.equip.lui.arma)[0], detto = `Substat: ${S.statScritta([stat, grado])}`;
  assert.ok(tutto(S).includes(detto.split(' ').slice(0, 2).join(' ')));
  const N = schermata('it', 1276, 636, S => S.negozio(S.corpo, S.partita)); N.partita.progressi = pr; Object.assign(N, { ramo: 'lui', pezzo: pr.equip.lui.arma }); N.rifai();
  assert.ok(tutto(N).includes('Substat: '));
  pr.gear[pr.equip.lui.arma] = 0; assert.equal(N.rigaSubstat(pr.equip.lui.arma), '');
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
      p.stato = prima; p.esci(); assert.equal(S.luogo, 'bottega');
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
test('chiuse finché non si finisce la zona giusta', () => {
  const pr = progressi(1), S = apri(pr);
  assert.notEqual(S.parte, 'substat'); assert.ok(!S.prendiSubstat); assert.equal(R.iniziaVena(pr, 1), null);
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
