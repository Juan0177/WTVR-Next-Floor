// Difesa e resistenze dei nemici: node --test prove/difese.js
const test = require('node:test'), assert = require('node:assert/strict');
const carica = require('./carica'), { DATI, TESTI, creaRegole } = carica(), G = DATI.generali;
const calmo = { ...DATI, generali: { ...G, critProbabilita: 0 } }, R = creaRegole(calmo);   // niente critici: i danni sono esatti
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda
const tipi = Object.keys(DATI.nemici), regioni = Object.keys(DATI.regioni).filter(id => !R.conMete(id));

// Un nemico solo, di quel tipo, e tocca a "chi"
function scontro(tipo, chi = 'lui', compagni = [], nodi = []) {
  const p = R.nuoviProgressi();
  p.reclute = [...compagni]; p.nodi = nodi;
  for (const id of compagni) p[DATI.personaggi[id].ruolo] = id;
  const s = R.nuovaRun(1, p), n = s.nemici[0];
  s.nemici.length = 1;
  Object.assign(n, { tipo, pv: 5000, pvMax: 5000, lastre: 0, scudo: 0 });
  tocca(s, chi);
  return { s, n, ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const tocca = (s, chi) => { s.fase = 'azione'; s.attore = chi; s.punti = 3; };
const turnoDi = (s, n) => { s.fase = 'avanza'; s.attore = null; n.attesa = 0; for (const e of s.eroi) { e.attesa = 50; e.pv = e.pvMax = 9999; } return R.avanza(s); };

// Quanto passa dei colpi per la regola di un boss, qui che il Colosso non è incrinato e il pubblico non è di nessuno
const passa = tipo => { const { scorza = 1, passa: p } = DATI.nemici[tipo].regola || {}; return scorza * (p ? p[G.favore.massimo] : 1); };

test('i numeri hanno senso: difesa tra 0 e 70%, resistenze che si leggono', () => {
  for (const [id, { difesa = 0, resiste = {} }] of Object.entries(DATI.nemici)) {
    assert.ok(difesa >= 0 && difesa <= 0.7, id);
    for (const [k, x] of Object.entries(resiste)) { assert.ok(['fuoco', 'acqua', 'fulmine', 'natura', 'ritardo'].includes(k), k); assert.ok(x >= -0.5 && x <= 1 && x !== 0, id); }
  }
  for (const id of tipi.filter(t => DATI.nemici[t].capo)) assert.ok(DATI.nemici[id].difesa > 0, `${id}: guardiani e boss hanno tutti una difesa`);
});

test('la difesa ferma la sua parte, e il danno mostrato è quello vero', () => {
  for (const tipo of tipi) {
    const { s, n, lui } = scontro(tipo), previsto = R.dannoPrevisto(s, 'fendente', n);
    assert.equal(previsto, Math.round(lui.attacco * (1 - (DATI.nemici[tipo].difesa || 0)) * passa(tipo)), tipo);
    R.esegui(s, 'fendente', n.id);
    assert.equal(5000 - n.pv, previsto, tipo);
  }
});

test('chi è sbilanciato non ha difesa, fino al colpo di Jane', () => {
  const { s, n, lui, lei } = scontro('mirmillone');
  R.esegui(s, 'spazzata', n.id);
  assert.equal(R.difesa(n), 0);
  tocca(s, 'lui');
  assert.equal(R.dannoPrevisto(s, 'fendente', n), lui.attacco);
  R.esegui(s, 'fendente', n.id);
  assert.equal(R.difesa(n), 0);
  tocca(s, 'lei');
  assert.equal(R.dannoPrevisto(s, 'freccia', n), Math.round(lei.attacco * G.moltSbilanciato * (1 + s.intesa * G.intesaDanno)));
  R.esegui(s, 'freccia', n.id);
  assert.equal(R.difesa(n), DATI.nemici.mirmillone.difesa);
});

test('la maledizione toglie difesa, anche sotto zero', () => {
  const meno = DATI.tratti.pattoSangue.difesa;
  for (const tipo of ['scheletro', 'guardiano', 'colosso', 'mirmillone']) {
    const { s, n, lui } = scontro(tipo);
    n.maledetto = 1;
    assert.ok(Math.abs(R.difesa(n) - ((DATI.nemici[tipo].difesa || 0) - meno)) < 1e-9, tipo);
    assert.equal(R.dannoPrevisto(s, 'fendente', n), Math.round(lui.attacco * (1 - R.difesa(n)) * passa(tipo)));
  }
});

test('fuoco: fiamme, braci e Fiammata contano la resistenza', () => {
  const brucia = tipo => { const { s, n } = scontro(tipo, 'lui', ['fuochista']); n.braci = 4; n.fuoco = 1; return { s, n, danno: R.dannoBruciando(s, n) }; };
  const { danno: pieno } = brucia('scheletro');
  for (const tipo of ['scintilla', 'automa', 'leonessa', 'comparsa']) assert.ok(Math.abs(brucia(tipo).danno - pieno * (1 - DATI.nemici[tipo].resiste.fuoco)) < 1e-6, tipo);
  const { s, n, danno } = brucia('automa'), ev = turnoDi(s, n);
  assert.equal(ev.find(e => e.tipo === 'danno' && e.fuoco).valore, Math.round(danno * (1 - DATI.nemici.automa.difesa)));
  const fiammata = tipo => { const x = scontro(tipo, 'fuochista', ['fuochista']); x.n.braci = 4; const previsto = R.dannoPrevisto(x.s, 'fiammata', x.n); R.esegui(x.s, 'fiammata', x.n.id); assert.equal(5000 - x.n.pv, previsto); return previsto; };
  assert.ok(fiammata('leonessa') > fiammata('scheletro') && fiammata('scheletro') > fiammata('scintilla'));
});

test('i ritardi di fila valgono sempre meno, e ogni turno del nemico ne cancella uno', () => {
  const { s, n } = scontro('guardiano', 'lei'), pieno = DATI.skill.frecciaGelida.ritardo, { resta, massimo } = G.tenacia;
  const ritarda = () => { tocca(s, 'lei'); const prima = n.attesa; R.esegui(s, 'frecciaGelida', n.id); return Math.round((n.attesa - prima) * 100) / 100; };
  for (let i = 0; i < massimo + 2; i++) assert.equal(ritarda(), Math.round(pieno * resta ** Math.min(i, massimo) * 100) / 100);
  for (let i = massimo - 1; i >= 0; i--) { turnoDi(s, n); assert.equal(n.tenacia, i); }
  turnoDi(s, n);
  assert.equal(n.tenacia, 0);
  assert.equal(ritarda(), pieno);
});

test('la freccia dei posti conta la tenacia, e chi resiste del tutto non si sposta', () => {
  const { s, n } = scontro('guardiano', 'lei');
  const posti = () => { tocca(s, 'lei'); n.attesa = 30; s.eroi[0].attesa = 50; return R.spostamentiPrevisti(s, 'frecciaGelida')[0].posti; };
  const prima = posti();
  n.tenacia = G.tenacia.massimo;
  assert.ok(posti() < prima);
  const x = scontro('impresario', 'lei'), attesa = x.n.attesa;
  assert.deepEqual(R.spostamentiPrevisti(x.s, 'frecciaGelida'), []);
  R.esegui(x.s, 'frecciaGelida', x.n.id);
  assert.deepEqual([x.n.attesa, x.n.tenacia, R.ritardabile(x.n)], [attesa, 0, false]);
});

test('run intere in ogni regione: ogni colpo e ogni ritardo vanno come mostrato', () => {
  let colpi = 0, ritardi = 0;
  for (const regione of regioni) for (let seme = 0; seme < 16; seme++) {
    const p = R.nuoviProgressi();
    p.reclute = ['chierica', 'pietra', 'fuochista']; Object.assign(p, seme % 2 ? { healer: 'chierica', tank: 'pietra' } : { healer: 'chierica', dot: 'fuochista' });
    if (seme % 4 > 1) p.nodi = Object.keys(DATI.nodi);
    const s = R.nuovaRun(seme, p, false, regione);
    for (let i = 0; i < 1500 && !['sconfitta', 'vittoria'].includes(s.fase); i++) {
      if (s.fase === 'buff') { R.scegliBuff(s, s.offerta[0]); for (const e of s.eroi) e.pv = e.pvMax; continue; }
      if (s.fase === 'percorso') { R.scegliStrada(s, 0); continue; }
      if (s.fase === 'riposo') { R.riposa(s, 'cura'); continue; }
      if (s.fase === 'parata') { R.risolviParata(s, 'blocco'); continue; }
      if (s.fase === 'lato') { R.scegliLato(s, i % 2); continue; }
      if (s.fase === 'paga') { R.scegliPaga(s, R.pagaAutomatica(s)); continue; }
      if (s.fase === 'dimentica') { R.dimentica(s, R.daDimenticare(s).at(-1), s.eroi.at(-1).id); continue; }
      const u = R.ultiAutomatica(s);
      if (u) { R.lanciaUlti(s, u.ulti, u.bersaglio); continue; }
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      while (R.coperte(s)) R.giraCarta(s, R.cartaAutomatica(s));   // con le carte del Prestigiatore prima se ne gira una
      const m = s.attore === 'lei' && !R.blocco(s, 'frecciaGelida') && i % 2 ? { skill: 'frecciaGelida', bersaglio: R.vivi(s.nemici)[0].id } : R.sceltaAutomatica(s);
      const n = R.unita(s, m.bersaglio), attacco = n?.lato === 'nemici' && DATI.skill[m.skill].molt, previsto = attacco && R.dannoPrevisto(s, m.skill, n), freccia = attacco && R.spostamentiPrevisti(s, m.skill).some(x => x.id === n.id), sicuro = s.eroi.find(e => e.id === s.attore).certo;
      const ev = R.esegui(s, m.skill, m.bersaglio);
      if (!attacco || ev[0].bersagli.length > 1) continue;   // colpendo più nemici, la combo sul primo rafforza i colpi dopo
      const primo = ev.find(e => e.tipo === 'danno' && e.id === n.id);
      if (!primo.critico && !sicuro) { assert.equal(primo.valore + (primo.assorbito || 0), Math.max(1, previsto), `${regione} ${m.skill} ${n.tipo}`); colpi++; }
      if (freccia && n.pv > 0 && ev.some(e => e.tipo === 'ritardo' && e.id === n.id)) ritardi++;
    }
  }
  assert.ok(colpi > 500 && ritardi > 50, `${colpi} ${ritardi}`);
});

test('le ombre e i miniboss contano la difesa, meno la parte dei colpi che la trova aperta', () => {
  const senza = creaRegole(carica({ difese: false }).DATI), vere = creaRegole(DATI), dura = r => { const p = r.nuoviProgressi(); for (const id of regioni) p.completate[id] = 1; for (const id of tipi) if (id in p.vinti) p.vinti[id] = 1; return p; };
  for (const tipo of R.tombe) {
    const [a, b] = [vere, senza].map(r => r.iniziaOmbra(dura(r), 5, tipo).nemici[0]);
    assert.ok(Math.abs(a.pvMax - b.pvMax * (1 - DATI.nemici[tipo].difesa * (1 - G.difesaAperta))) <= 1, tipo);
  }
});

test('una run salvata prima della 28 riprende, con la stessa parte di vita', () => {
  const p = R.nuoviProgressi();
  for (const id of regioni) p.completate[id] = 1;
  const s = R.iniziaRun(p, 3, false, 'fucina'), v = JSON.parse(R.scriviSalvataggio(p, {}, s));
  s.nemici[0].pv = v.run.nemici[0].pv = 20;
  v.versione = 27;
  carica.primaDelleDifese(v.run, DATI);
  const letto = R.leggiSalvataggio(JSON.stringify(v));
  assert.ok(letto.convertito);
  assert.deepEqual(letto.run, { ...s, bestiario: letto.run.bestiario, ultiComprate: carica.ultiDiPrima(R, p) });   // il bestiario lo controlla bestiario.js
});

test('le parole ci sono in tutte e due le lingue', () => {
  for (const T of Object.values(TESTI)) for (const k of ['difesa', 'resisteFuoco', 'temeFuoco', 'tenace']) assert.match(T.stati[k], /\{percento\}/);
});
