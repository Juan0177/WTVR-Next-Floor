// Prove dei nodi legati alle regioni e di quelli di sole statistiche: node --test prove/nodi.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')({ difese: false });
const { primaDeiLivelli } = require('./gear-vecchio');
DATI.generali.critProbabilita = 0;            // niente critici, se non dai nodi
const R = creaRegole(DATI), N = DATI.nodi;

function progressi(nodi = []) {
  const p = R.nuoviProgressi();
  Object.assign(p, { reclute: ['chierica', 'pietra'], healer: 'chierica', tank: 'pietra', nodi });
  for (const r of Object.keys(p.completate)) p.completate[r] = 1;
  return p;
}
// Scontro in quattro con nemici robusti e fermi
function scontro(nodi = [], quanti = 1) {
  const s = R.nuovaRun(1, progressi(nodi)), [n] = s.nemici;
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...n, id: 'n' + (i + 1), pv: 5000 - i, pvMax: 5000, attesa: 9999 }));
  const [lui, lei, chierica, pietra] = s.eroi;
  return { s, lui, lei, chierica, pietra, n: s.nemici[0] };
}
const fai = (s, chi, skill, bersaglio) => { Object.assign(s, { fase: 'azione', attore: chi, punti: 3 }); const ev = R.esegui(s, skill, bersaglio); assert.ok(ev, skill); return ev; };
const danno = (s, chi, skill, n) => { const { pv } = n; fai(s, chi, skill, n.id); return pv - n.pv; };

test('statistiche: attacco, vita, cure e critico salgono di quanto dicono', () => {
  for (const [id, { ramo, stat }] of Object.entries(N)) if (stat) {
    const [[quale, parte]] = Object.entries(stat), chi = ramo === 'coppia' ? 'lei' : ramo, a = R.statistiche(progressi(), chi), b = R.statistiche(progressi([id]), chi), { scala } = DATI.personaggi[chi];
    for (const k of ['vita', 'difesa', ...(scala ? [] : ['attacco'])]) assert.equal(b[k], Math.round(a[k] * (k === quale ? 1 + parte : 1)), id + ' ' + k);
    // chi scala su vita o difesa non ha nodi d'attacco: i suoi colpi crescono con la sua statistica, e con le altre no
    if (scala) { assert.notEqual(quale, 'attacco', id); assert.equal(b.attacco, Math.round(b[scala] * b.resa), id); assert.equal(b.resa, a.resa, id); if (quale !== scala) assert.equal(b.attacco, a.attacco, id); }
    for (const l of ['en', 'it']) assert.ok(traduci(l, `nodi.${id}.testo`, R.valoriNodo(id)).startsWith(`+${Math.round(parte * 100)}%`), id);
  }
  const { s } = scontro(), { s: t } = scontro(['cureChierica']), cura = x => R.valoriSkill(x, 'chierica', 'cura').cura;
  assert.equal(cura(t), Math.round(cura(s) * 1.1));
});

test('critico: vale solo per chi ha il nodo, e il danno critico si somma', () => {
  N.criticoLui.stat.critico = 1;
  const { s, lui, lei, n } = scontro(['criticoLui']);
  assert.equal(danno(s, 'lui', 'fendente', n), Math.round(lui.attacco * 1.5));
  assert.equal(danno(s, 'lei', 'freccia', n), lei.attacco);
  N.criticoLui.stat.critico = 0.08;
  N.criticoLei.stat.critico = 1;
  const { s: t, lei: jane, n: m } = scontro(['criticoLei', 'dannoCriticoLei']);
  assert.equal(danno(t, 'lei', 'freccia', m), Math.round(jane.attacco * 1.65));
  N.criticoLei.stat.critico = 0.08;
});

test('Cripta: Sfonda la folla, Passaparola, Uno di meno', () => {
  const { s, lui, n } = scontro(['spazzataFolla'], 3), prima = s.nemici.map(x => x.pv);
  fai(s, 'lui', 'spazzata');
  s.nemici.forEach((x, i) => assert.equal(prima[i] - x.pv, Math.round(lui.attacco * DATI.skill.spazzata.molt * (1 + 3 * N.spazzataFolla.ritocca.folla)), 'tre nemici: tre volte il +16%'));
  assert.equal(N.spazzataFolla.ritocca.folla, DATI.skill.spazzata.folla * 2);
  assert.equal(danno(s, 'lui', 'fendente', n), lui.attacco);
  const { s: t, n: m } = scontro(['marchioEredita', 'uccisioneIntesa'], 3);
  Object.assign(m, { pv: 1, marchiato: 1 });
  const { intesa } = t;
  fai(t, 'lui', 'fendente', m.id);
  assert.deepEqual(t.nemici.map(x => x.marchiato), [1, 1, 0], 'passa a chi ha più vita');
  assert.equal(t.intesa, intesa + 1);
});

test('Marchio che uccide: il marchio passa a un altro nemico, anche insieme a Passaparola e Doppio marchio', () => {
  const marchi = (nodi, quanti, prepara = () => {}) => {
    const x = scontro(nodi, quanti);
    x.n.pv = 1;
    prepara(x);
    fai(x.s, 'lei', 'marchio', x.n.id);
    return x.s.nemici.map(y => y.marchiato);
  };
  assert.deepEqual(marchi([], 3), [0, 1, 0], 'a chi ha più vita, anche senza nodi');
  assert.deepEqual(marchi(['marchioDoppio'], 3), [0, 2, 0], 'con tutti i suoi utilizzi');
  assert.deepEqual(marchi([], 3, x => { x.s.nemici[1].marchiato = 1; }), [0, 1, 1], 'prima a chi non è marchiato');
  assert.deepEqual(marchi(['marchioDoppio'], 2, x => { x.s.nemici[1].marchiato = 1; }), [0, 2], 'se lo sono tutti, lo rinnova');
  assert.deepEqual(marchi([], 1), [0], 'senza altri nemici non succede niente');
  assert.deepEqual(marchi(['marchioEredita'], 3, x => { x.n.marchiato = 1; }).slice(1), [1, 1], 'Passaparola passa il vecchio, Marchio il nuovo');
  assert.deepEqual(marchi([], 3, x => { x.s.buff.push('doppioMarchio'); }), [0, 1, 1], 'Doppio marchio: non va sprecato su chi viene colpito subito dopo');
  assert.deepEqual(marchi([], 4, x => { x.s.buff.push('doppioMarchio'); x.s.nemici[1].pv = 1; }), [0, 0, 1, 1], 'se cadono in due, ne passano due');
  const { s, n } = scontro([], 2);
  n.pv = 1;
  fai(s, 'lei', 'freccia', n.id);
  assert.deepEqual(s.nemici.map(x => x.marchiato), [0, 0], 'le altre mosse non marchiano nessuno');
});

test('Fucina: Sangue caldo, Gelo profondo, Ignifughi, Incendio doloso', () => {
  const { s, lui, n } = scontro(['sangueCaldo']);
  for (const [tempo, piu] of [[50, 0], [150, 0.05], [350, 0.15], [900, 0.2]]) { s.tempo = tempo; assert.equal(danno(s, 'lui', 'fendente', n), Math.round(lui.attacco * (1 + piu)), 'al tempo ' + tempo); }
  const { s: t, n: m } = scontro(['geloProfondo']), { attesa } = m;
  m.calore = 5;
  fai(t, 'lei', 'frecciaGelida', m.id);
  assert.deepEqual([m.attesa - attesa, m.calore], [DATI.skill.frecciaGelida.ritardo + N.geloProfondo.ritardo, 5 - DATI.skill.frecciaGelida.raffredda - N.geloProfondo.raffredda]);
  const { s: u, chierica } = scontro(['scudoIniziale']);
  assert.ok(chierica.scudo > 0 && u.eroi.every(e => e.scudo === Math.round(DATI.passive.grazia.massimo * N.scudoIniziale.parte)));
  const { s: v } = scontro(['ultiFuoco'], 3);
  Object.assign(v, { energia: 100, fase: 'avanza' });
  v.nemici[0].marchiato = 1;
  assert.ok(R.lanciaUlti(v, 'fuocoIncrociato', 'n1'));
  assert.ok(v.nemici.every(x => x.fuoco === DATI.generali.fuocoDurata));
});

test('Arena: chi non ripete la mossa ha il suo premio, chi la ripete no', () => {
  const { s, lui, lei, chierica, pietra, n } = scontro(['varietaLui', 'varietaLei', 'varietaChierica', 'varietaPietra']);
  assert.equal(danno(s, 'lui', 'fendente', n), lui.attacco, 'la prima mossa non conta');
  assert.equal(danno(s, 'lui', 'fendente', n), lui.attacco);
  assert.equal(danno(s, 'lui', 'spazzata', n), Math.round(lui.attacco * DATI.skill.spazzata.molt * (1 + DATI.skill.spazzata.folla) * 1.12));
  const energia = skill => { s.energia = 0; n.sbilanciato = 0; fai(s, 'lei', skill, n.id); return s.energia; };
  assert.deepEqual(['freccia', 'freccia', 'marchio', 'marchio'].map(energia), [10, 10, 20, 15]);
  fai(s, 'chierica', 'benedizione', 'lui');
  lei.pv = 10;
  fai(s, 'chierica', 'cura', 'lui');
  assert.ok(lei.pv > 10, 'cambia mossa: cura anche il più ferito');
  assert.equal(pietra.granito, 0);
  fai(s, 'pietra', 'pugno', n.id);
  assert.equal(pietra.granito, 0);
  fai(s, 'pietra', 'provocazione', 'pietra');
  assert.equal(pietra.granito, 1);
  assert.ok(chierica);
});

test('Arena: Bis lascia Intesa dopo la ulti', () => {
  for (const [nodi, resta] of [[[], 0], [['intesaBis'], 2]]) {
    const { s } = scontro(nodi);
    Object.assign(s, { energia: 100, intesa: 5, fase: 'avanza' });
    s.nemici[0].marchiato = 1;
    R.lanciaUlti(s, 'fuocoIncrociato', 'n1');
    assert.equal(s.intesa, resta);
  }
});

test('visibili da quando si entra nella regione, aperti quando si finisce', () => {
  const p = R.nuoviProgressi();
  p.essenza = 1000;
  assert.deepEqual(R.nodiVisibili(p, 'lui').filter(id => N[id].regione && !N[id].piccolo), ['attaccoLui', 'spazzataFolla']);
  assert.ok(R.sblocca(p, 'affondoLetale'));
  assert.equal(R.sblocca(p, 'attaccoLui'), false);
  p.completate.cripta = 1;
  assert.equal(R.sblocca(p, 'attaccoLui'), false, 'manca l\'anello di mezzo');
  assert.ok(R.sblocca(p, R.nodoPrecedente('attaccoLui')));
  assert.ok(R.sblocca(p, 'attaccoLui'));
  assert.ok(R.nodiVisibili(p, 'lui').includes('criticoLui'));
  assert.ok(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)));
  for (const T of Object.values(TESTI)) assert.deepEqual(Object.keys(T.nodi).sort(), Object.keys(N).sort());
});

test('Arena: le cure valgono anche per la ulti di Clara, e Frana parte con ogni nodo', () => {
  const alba = nodi => {
    const { s, lui, chierica } = scontro(nodi);
    lui.pv = 1; chierica.energia = DATI.ulti.alba.energia;
    assert.ok(R.lanciaUlti(s, 'alba'));
    return lui.pv - 1;
  };
  const base = alba([]);
  assert.equal(alba(['cureChierica']), Math.round(base * 1.1));
  const { s, pietra, n } = scontro(Object.keys(N)), prima = n.pv;
  pietra.energia = DATI.ulti.frana.energia;
  assert.ok(R.lanciaUlti(s, 'frana'));
  assert.ok(n.pv < prima);
});

test('Prima tu: chi riceve la Benedizione agisce subito dopo Clara, una volta sola', () => {
  const prova = nodi => {
    const { s, lei, pietra } = scontro(nodi);
    Object.assign(s, { fase: 'azione', attore: 'chierica' });
    for (const e of s.eroi) e.attesa = 60;
    const previsto = R.spostamentiPrevisti(s, 'benedizione').find(x => x.id === 'lei'), dove = b => b.slice(1).findIndex(t => t.id === 'lei'), prima = dove(R.barraTurni(s));
    const ev = R.esegui(s, 'benedizione', 'lei');
    assert.equal(ev.some(e => e.tipo === 'anticipo'), nodi.includes('primaTu'));
    const spostato = ev.find(e => e.tipo === 'anticipo');   // la barra che viaggia con l'evento è quella di quel momento
    if (spostato) assert.deepEqual(previsto, { id: 'lei', verso: -1, posti: prima - dove(spostato.turni) }); else assert.equal(previsto, undefined);
    if (spostato) assert.deepEqual(spostato.turni.slice(0, 2).map(({ id, tra }) => ({ id, tra })), [{ id: 'chierica', tra: 0 }, { id: 'lei', tra: 0 }]);
    return { s, lei, pietra };
  };
  assert.equal(prova(['benedizioneDoppia']).lei.attesa, 60);
  const { s, lei, pietra } = prova(['benedizioneDoppia', 'primaTu']);
  assert.deepEqual([lei.attesa, pietra.attesa], [0, 60]);
  R.avanza(s);
  assert.equal(s.attore, 'lei');
  assert.ok(R.esegui(s, 'freccia', 'n1'));
  assert.ok(lei.attesa > 60, 'dopo riparte da un turno intero');
  // Clara non può scegliere sé stessa, ma sì chi è già benedetto: solo con il nodo
  Object.assign(s, { fase: 'azione', attore: 'chierica' });
  lei.benedetto = 2;
  assert.deepEqual(R.bersagliValidi(s, 'benedizione').map(e => e.id), ['lui', 'lei', 'pietra']);
  s.nodi = ['benedizioneDoppia'];
  assert.deepEqual(R.bersagliValidi(s, 'benedizione').map(e => e.id), ['lui', 'pietra']);
});

test('la descrizione segue l\'ultimo nodo della mossa', () => {
  const { s } = scontro([]), testi = [[], ['benedizioneDoppia'], ['benedizioneDoppia', 'primaTu']].map(nodi => { s.nodi = nodi; return R.qualeTesto(s, 'benedizione'); });
  assert.deepEqual(testi, ['testo', 'testoNodo', 'testoAnticipo']);
  for (const l of ['en', 'it']) assert.doesNotMatch(traduci(l, 'skill.benedizione.testoAnticipo', R.valoriSkill(s, 'chierica', 'benedizione')), /[{}]|undefined/);
});

test('la Benedizione costa uguale con e senza i suoi nodi', () => {
  const { costo } = DATI.skill.benedizione;
  for (const nodi of [[], ['benedizioneDoppia'], ['benedizioneDoppia', 'primaTu']]) {
    const { s } = scontro(nodi);
    assert.equal(R.costoDi(s, 'benedizione'), costo);
    Object.assign(s, { fase: 'azione', attore: 'chierica', punti: costo - 1 });
    assert.equal(R.blocco(s, 'benedizione'), 'punti');
    s.punti = 3;
    assert.ok(R.esegui(s, 'benedizione', 'lui'));
    assert.equal(s.punti, 3 - costo);
  }
});

test('Castello: solo il primo critico di John sbilancia e solo il primo di Jane marchia, su ogni nemico', () => {
  DATI.generali.critProbabilita = 1;
  try {
    for (const con of [false, true]) {
      const { s, n } = scontro(con ? ['criticoSbilancia', 'criticoMarchia'] : [], 2), altro = s.nemici[1];
      fai(s, 'lui', 'fendente', n.id);
      fai(s, 'lei', 'freccia', altro.id);
      assert.deepEqual([n.sbilanciato, altro.marchiato], con ? [1, 1] : [0, 0]);
      n.sbilanciato = altro.marchiato = 0;
      fai(s, 'lui', 'fendente', n.id);
      fai(s, 'lei', 'freccia', altro.id);
      assert.deepEqual([n.sbilanciato, altro.marchiato], [0, 0], 'la seconda volta no');
      altro.sbilanciato = 0;
      fai(s, 'lui', 'fendente', altro.id);
      assert.equal(altro.sbilanciato, con ? 1 : 0, 'ma su un altro nemico sì');
      const letto = R.leggiSalvataggio(R.scriviSalvataggio(progressi(), {}, Object.assign(s, { fase: 'azione', attore: 'lui' })));
      assert.deepEqual(letto.run.nemici.map(x => x.aperto), s.nemici.map(x => x.aperto), 'resta nel salvataggio');
    }
  } finally { DATI.generali.critProbabilita = 0; }
});

test('Castello: chi è benedetto fa più critici, di quanto dice il nodo', () => {
  const { benedettoCritico: b } = N, prima = b.probabilita;
  b.probabilita = 1;
  try {
    for (const con of [false, true]) {
      const { s, lui, n } = scontro(con ? ['benedettoCritico'] : []);
      assert.equal(fai(s, 'lui', 'fendente', n.id).some(e => e.critico), false);
      lui.benedetto = 1;
      assert.equal(fai(s, 'lui', 'fendente', n.id).some(e => e.critico), con);
    }
  } finally { b.probabilita = prima; }
});

const lancia = (s, id, n) => { Object.assign(s, { energia: DATI.ulti[id].energia, fase: 'avanza', attore: null, ulti: id }); n.marchiato = 1; return R.lanciaUlti(s, id, n.id); };
test('Punto di rottura: la ulti di John e Jane fa sempre critico, rompe il vetro e lascia esposto chi non ne ha', () => {
  for (const con of [false, true]) {
    const { s, n } = scontro(con ? ['ultiCritica'] : []);
    assert.equal(fai(s, 'lui', 'fendente', n.id).some(e => e.critico), false, 'vale solo per la ulti');
    n.lastre = 2;
    assert.equal(lancia(s, 'fuocoIncrociato', n).some(e => e.critico), con);
    assert.deepEqual([n.lastre, n.esposto], [con ? 1 : 2, 0], 'con del vetro addosso non è esposto');
    n.lastre = 0;
    assert.equal(lancia(s, 'fuocoIncrociato', n).some(e => e.tipo === 'infranto'), con);
    assert.equal(n.esposto, con ? 1 : 0);
  }
});

test('Punto di rottura: dopo Ora o mai più vale per il prossimo attacco di ognuno, una volta', () => {
  const { s, lui, n } = scontro(['ultiCritica']);
  lancia(s, 'adesso', n);
  assert.deepEqual(['lui', 'lei', 'pietra'].map(id => R.unita(s, id)?.certo ?? 0), [1, 1, 0]);
  assert.ok(fai(s, 'lui', 'fendente', n.id).some(e => e.critico));
  assert.deepEqual([lui.certo, n.esposto], [0, 1]);
  assert.equal(fai(s, 'lui', 'fendente', n.id).some(e => e.critico), false);
});

test('Big Bang: qualunque ulti di John e Jane finisce con un colpo su tutti i nemici', () => {
  for (const id of ['fuocoIncrociato', 'tempesta', 'schiena', 'adesso']) for (const con of [false, true]) {
    const { s, n } = scontro(con ? ['ultiForte'] : []), ev = lancia(s, id, n), k = ev.findIndex(e => e.tipo === 'bigBang');
    assert.equal(k >= 0, con, id);
    if (con) assert.deepEqual(ev.slice(k + 1).filter(e => e.tipo === 'danno').slice(0, ev[k].bersagli.length).map(e => e.id), ev[k].bersagli, id);
  }
});

test('Big Bang: lo scudo di chi non era il bersaglio torna intero senza bruciare la squadra', () => {
  const p = progressi();
  p.completate.osservatorio = 0;            // con i numeri della zona
  const s = R.nuovaRun(1, { ...p, nodi: ['ultiForte'] }, false, 'osservatorio'), [n, altro] = s.nemici;
  assert.ok(altro.scudo > 0);
  for (const x of s.nemici) { x.pv = x.pvMax = 1e6; }
  n.scudo = 0;
  const pieno = altro.scudo, ev = lancia(s, 'fuocoIncrociato', n);
  assert.ok(ev.some(e => e.tipo === 'scudoRegge' && e.id === altro.id && !e.forte));
  assert.equal(altro.scudo, pieno);
  assert.equal(ev.some(e => e.tipo === 'riverbero'), false);
});

test('Castello: i colpi rimandati con Granito fanno più danni e rompono un vetro, come dice la previsione', () => {
  const colpo = nodi => {
    const { s, pietra, n } = scontro(nodi);
    s.nemici = [n];
    Object.assign(s, { fase: 'avanza', attore: null });
    Object.assign(pietra, { granito: 1, provoca: 1, pv: 5000, pvMax: 5000 });
    for (const e of s.eroi) e.attesa = 900;
    Object.assign(n, { attesa: 1, lastre: 1, attacco: 1000 });
    while (R.previsioni(s)[n.id].tipo === 'carica') R.avanza(s);
    const previsto = R.previsioni(s)[n.id].riflesso, prima = n.pv;
    R.avanza(s);
    assert.equal(prima - n.pv, previsto);
    return { danno: previsto, lastre: n.lastre };
  };
  const senza = colpo([]), con = colpo(['granitoRompe']);
  assert.ok(Math.abs(con.danno / senza.danno - 1 - N.granitoRompe.danno) < 0.01);
  assert.deepEqual([senza.lastre, con.lastre], [1, 0]);
});

test('albero: ogni nodo ha un posto suo, sale di un anello alla volta e gli anelli sono in ordine di zona', () => {
  const regioni = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].traLeScale);   // il Mezzanino non ha un anello suo
  for (const ramo of Object.keys(DATI.albero.rami)) {
    const ids = Object.keys(N).filter(id => N[id].ramo === ramo);
    assert.equal(new Set(ids.map(id => N[id].posto.join())).size, ids.length, ramo);
    for (const id of ids) {
      const { posto: [a, c], dopo, regione } = N[id];
      assert.equal(regioni.indexOf(regione) + 2, regione ? a : 1);
      if (!dopo) { assert.deepEqual([a, c], [0, 0]); continue; }
      const [b, d] = N[dopo].posto;
      assert.ok(N[dopo].ramo === ramo && (b === a - 1 && c === d || b === a), id);
    }
  }
});

test('nodi piccoli: danno solo una statistica, e quelli di coppia valgono per John e Jane e per nessun altro', () => {
  const piccoli = Object.keys(N).filter(id => N[id].piccolo);
  assert.ok(piccoli.length > 200);
  for (const id of piccoli) assert.equal(Object.keys(N[id].stat).length, 1, id);
  const coppia = piccoli.filter(id => N[id].ramo === 'coppia');
  for (const e of ['lui', 'lei', 'chierica']) assert.equal(R.statistiche(progressi(coppia), e).vita > R.statistiche(progressi(), e).vita, e !== 'chierica', e);
});

test('salvataggio della versione 23: lo skill tree riparte da zero e l\'essenza spesa torna tutta', () => {
  const p = progressi(['affondoLetale', 'guardiaDoppia', 'intesaEnergia', 'uccisioneIntesa']), apriva = 24;   // quanto costava il nodo della Tempesta d'acciaio, che adesso non c'è più
  Object.assign(p, { essenza: 7, ulti: 'tempesta' });
  const o = JSON.parse(R.scriviSalvataggio(p, {}, null)), spesa = p.nodi.reduce((t, id) => t + N[id].costo, 0) + apriva;
  o.progressi.nodi.push('apreTempesta'); delete o.progressi.ultiComprate;
  primaDeiLivelli(DATI, o).versione = 23; delete o.progressi.rimborso;
  const { progressi: q } = R.leggiSalvataggio(JSON.stringify(o));
  assert.deepEqual([q.nodi, q.essenza, q.rimborso, q.ulti, R.ultiAperte(q)], [[], 7 + spesa, spesa, 'fuocoIncrociato', ['fuocoIncrociato']]);
  assert.ok(R.sblocca(q, 'affondoLetale'));
  assert.equal(q.rimborso, 0, 'si dice una volta');
});

test('forza di una zona: moltiplica vita e danni di ogni nemico della torre, e la Cripta resta com\'era', () => {
  assert.equal(DATI.regioni.cripta.forza, undefined);
  const piana = structuredClone(DATI); delete piana.regioni.arena.forza;
  const forte = structuredClone(DATI); forte.regioni.arena.forza = { vita: 2, danno: 3 };
  const p = q => ({ ...progressi(), completate: { ...q.completate, cripta: 1, fucina: 1 } });
  const [a, b] = [piana, forte].map(D => creaRegole(D)).map(Q => Q.nuovaRun(5, p(Q.nuoviProgressi()), false, 'arena').nemici);
  a.forEach((n, i) => { assert.ok(Math.abs(b[i].pvMax - 2 * n.pvMax) <= 1); assert.ok(Math.abs(b[i].attacco - 3 * n.attacco) < 1e-6); });
});

test('maxare un ramo: solo quel ramo, mai più essenza di quella che c\'è, solo le zone finite', () => {
  const costo = ids => ids.reduce((t, id) => t + N[id].costo, 0), rami = R.rami(progressi());
  for (const ramo of rami) for (const essenza of [0, 1, 40, 300, 9999]) for (const finite of [0, 2, 99]) {
    const p = Object.assign(progressi(), { essenza });
    Object.keys(p.completate).forEach((r, i) => { p.completate[r] = i < finite ? 1 : 0; });
    const previsti = R.sbloccabili(p, ramo);
    assert.deepEqual([p.nodi, p.essenza], [[], essenza], 'guardare non compra');
    assert.equal(R.sbloccaRamo(p, ramo), previsti.length > 0);
    assert.deepEqual(p.nodi, previsti);
    assert.equal(new Set(p.nodi).size, p.nodi.length);
    assert.equal(p.essenza, essenza - costo(p.nodi));
    assert.ok(p.essenza >= 0 && p.nodi.every((id, i) => N[id].ramo === ramo && R.nodoAperto(p, id) && (!N[id].dopo || p.nodi.indexOf(N[id].dopo) < i && p.nodi.includes(N[id].dopo))));
    assert.ok(!R.ramo(ramo).some(id => R.sbloccabile(p, id)), 'non resta niente da prendere');
    if (essenza === 9999) assert.deepEqual([...p.nodi].sort(), R.ramo(ramo).filter(id => R.nodoAperto(p, id)).sort());
  }
});
test('rimborsare un ramo: tornano solo i suoi nodi, e le ulti comprate restano, con quella scelta', () => {
  const p = Object.assign(require('./carica').tutteLeUlti(R, progressi()), { essenza: 99999 });
  for (const ramo of [...R.rami(p), ...R.ramiUlti(p)]) R.sbloccaRamo(p, ramo);
  const ulti = R.ultiAperte(p).at(-1), tutti = p.nodi.length, avanza = p.essenza, suoi = R.valoreNodi(p, 'lei');
  assert.ok(R.scegliUlti(p, ulti) && ulti !== 'fuocoIncrociato');
  R.rimborsa(p, 'lei');
  assert.deepEqual([p.nodi.length, p.essenza, p.ulti], [tutti - R.ramo('lei').length, avanza + suoi, ulti]);
  assert.ok(!p.nodi.some(id => N[id].ramo === 'lei'));
  for (const ramo of ['coppia', 'ultiCoppia']) {
    const prima = p.essenza, torna = R.valoreNodi(p, ramo);
    R.rimborsa(p, ramo);
    assert.ok(torna > 0 && p.essenza === prima + torna && !p.nodi.some(id => N[id].ramo === ramo), ramo);
  }
  R.rimborsa(p);
  assert.deepEqual([p.nodi, p.essenza, p.ulti, p.ultiComprate], [[], 99999, ulti, R.ultiInVendita]);
});
