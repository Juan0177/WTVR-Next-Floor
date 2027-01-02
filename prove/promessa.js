// Prove di Promessa da bambini: la guida prende metà delle statistiche dell'altro, le sue mosse e i colpi, e lui per tre turni sta in panchina; dal suo turno dopo è pronta Promessa mantenuta. node --test prove/promessa.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI: VERI, TESTI, creaRegole } = require('./carica')({ difese: false }), diGruppo = require('./simula-stampede');
const DATI = JSON.parse(JSON.stringify(VERI));
DATI.generali.critProbabilita = 0;            // niente critici: i danni sono esatti
const R = creaRegole(DATI), D = R.dati, K = DATI.ulti.promessa, copia = x => JSON.parse(JSON.stringify(x));
require('./carica').comEra(R);   // qui i salvataggi vecchi si leggono com'erano, anche oltre la gilda

function scontro(chi = ['chierica'], { quanti = 2, regole = R } = {}) {
  const p = regole.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: Object.keys(DATI.personaggi).filter(id => R.ultiDi(id)), ultiComprate: ['promessa'], ulti: 'promessa' });
  const s = regole.nuovaRun(7, p, false, 'cripta', 0, null, ['lui', 'lei', ...chi]), modello = copia(s.nemici[0]);
  s.nemici = Array.from({ length: quanti }, (_, i) => ({ ...copia(modello), id: 'p' + i, tipo: 'scheletro', pv: 1e6, pvMax: 1e6, attacco: 1, mira: 'lei', turni: 0, attesa: 3000 }));
  for (const e of s.eroi) Object.assign(e, { eccesso: 0, pv: 1000, pvMax: 1000, attacco: 100, attesa: 200 });
  Object.assign(s, { punti: 5, intesa: 0, energia: K.energia, fase: 'azione', attore: 'lui' });
  return { p, s, n: s.nemici[0], ...Object.fromEntries(s.eroi.map(e => [e.id, e])) };
}
const lancia = (s, chi) => { Object.assign(s, { guida: chi, attore: chi, fase: 'azione' }); const ev = R.lanciaUlti(s, 'promessa', null); assert.ok(ev, R.bloccoUlti(s, 'promessa')); return ev; };
const agisce = (s, u) => { for (const x of [...s.eroi, ...s.nemici]) x.attesa = 5000; u.attesa = 1; s.fase = 'avanza'; s.attore = null; return R.avanza(s); };
const usa = (s, u, skill, b) => { agisce(s, u); s.punti = 5; const ev = R.esegui(s, skill, b?.id ?? null); assert.ok(ev, `${skill}: ${R.blocco(s, skill)}`); return ev; };

// I nemici con una mossa fatta così, e a che punto del loro schema è
const mosseNemiche = come => Object.keys(DATI.nemici).flatMap(tipo => (DATI.nemici[tipo].schema || []).flatMap((id, i) => (come(DATI.azioniNemici[id]) ? [[tipo, i]] : [])));
// In panchina: fuori dal campo, con la vita che aveva da parte
const seduto = (s, e, pv = 1000) => { assert.deepEqual([e.panca, e.pv, e.pvPanca], [1, 0, pv], e.id); assert.ok(!R.barraTurni(s).some(x => x.id === e.id), 'non è nella barra dei turni'); };
const inCampo = (s, e, pv = 1000) => { assert.deepEqual([e.panca, e.pv, e.pvPanca], [0, pv, 0], e.id); if (['avanza', 'azione'].includes(s.fase)) assert.ok(R.barraTurni(s).some(x => x.id === e.id), 'è di nuovo nella barra dei turni'); };

test('va al protagonista scelto da chi gioca: si prende metà delle statistiche dell\'altro, che va in panchina', () => {
  for (const [chi, l] of [['lui', 'lei'], ['lei', 'lui']]) {
    const c = scontro(), { s } = c, e = c[chi], altro = c[l], prima = copia(e);
    Object.assign(altro, { pv: 600, critico: 0.4, critDanno: 0.6 });
    const com = copia(altro);
    s.nemici[0].mira = l;
    const ev = lancia(s, chi);
    assert.equal(R.suUno(s, 'promessa'), false, 'non chiede un bersaglio');
    assert.deepEqual(R.bersagliValidi(s, 'promessa').map(x => x.id), [chi]);
    assert.deepEqual([e.pvMax, e.pv, e.attacco], [1500, 1300, 150]);
    assert.equal(e.velocita, prima.velocita + Math.round(altro.velocita * K.somma));
    assert.ok(Math.abs(e.critico - prima.critico - 0.2) < 1e-9);
    assert.ok(Math.abs(e.critDanno - prima.critDanno - (0.6 + DATI.generali.critMoltiplicatore - 1) / 2) < 1e-9);
    assert.equal(e.attira, K.attira);
    seduto(s, altro, 600);
    for (const k of ['pvMax', 'attacco', 'velocita', 'critico', 'critDanno', 'energia']) assert.equal(altro[k], com[k], k);
    assert.ok(ev.some(x => x.tipo === 'panchina' && x.id === l && x.resta === chi));
    assert.deepEqual([e.panca, e.pvPanca], [0, 0], 'la guida non ci va mai');
    assert.equal(s.nemici[0].mira, chi, 'chi puntava l\'altro punta lei');
    assert.equal(s.energia, 0);
  }
});
test('chi la riceve ha sei mosse già nel turno del lancio', () => {
  const { s, lei, n } = scontro();
  lancia(s, 'lei');
  assert.equal(s.attore, 'lei', 'il turno resta suo');
  assert.deepEqual(R.mosseEroe(lei), [...D.personaggi.lei.skill, ...D.personaggi.lui.skill]);
  s.punti = 5;
  for (const id of R.mosseEroe(lei)) assert.notEqual(R.blocco(s, id), 'turno', id);
  assert.ok(R.esegui(s, 'spazzata', null));
  assert.ok(s.nemici.every(x => x.sbilanciato), 'Jane usa Spazzata');
  assert.ok(usa(s, lei, 'freccia', n).some(x => x.tipo === 'combo'), 'le combo si fanno da soli');
});
test('John usa le mosse di Jane con i suoi vantaggi: marca, colpisce, e su chi è sbilanciato la freccia fa di più', () => {
  const { s, lui, n } = scontro();
  lancia(s, 'lui');
  usa(s, lui, 'marchio', n);
  assert.ok(n.marchiato);
  assert.ok(usa(s, lui, 'affondo', n).some(x => x.tipo === 'combo'));
  assert.ok(lui.unione, 'due turni: la promessa vale ancora');
  s.attore = 'lui';
  Object.assign(n, { sbilanciato: 0, marchiato: 0 });
  const senza = R.dannoPrevisto(s, 'freccia', n), suo = R.dannoPrevisto(s, 'fendente', n);
  n.sbilanciato = 1;
  assert.ok(Math.abs(R.dannoPrevisto(s, 'freccia', n) - senza * DATI.generali.moltSbilanciato) <= 1);
  assert.equal(R.dannoPrevisto(s, 'fendente', n), suo, 'per le sue mosse non cambia');
});
test('dopo tre dei suoi turni torna tutto com\'era', () => {
  const { s, lui, lei, chierica, n } = scontro(), prima = copia(lui);
  lei.pv = 300;
  lancia(s, 'lui');
  R.esegui(s, 'fendente', n.id);              // il turno in cui la lancia è il primo
  usa(s, chierica, 'luce', n);                // i turni degli altri non contano
  usa(s, chierica, 'luce', n);
  usa(s, lui, 'fendente', n);
  assert.equal(lui.unione.turni, 1);
  seduto(s, lei, 300);
  const ev = usa(s, lui, 'fendente', n);
  assert.ok(ev.some(x => x.tipo === 'divisi' && x.id === 'lui'));
  assert.deepEqual([lui.unione, lui.attira], [null, 0]);
  for (const k of ['pvMax', 'attacco', 'velocita', 'critico', 'critDanno', 'energiaBase', 'colpiForti', 'piuPropri']) assert.equal(lui[k], prima[k], k);
  assert.deepEqual(R.mosseEroe(lui), D.personaggi.lui.skill);
  assert.ok(ev.find(x => x.tipo === 'rientra' && x.id === 'lei').turni.some(x => x.id === 'lei'));
  inCampo(s, lei, 300);
  assert.equal(lei.attesa, R.intervallo(lei), 'aspetta un turno intero');
  assert.ok(usa(s, lei, 'freccia', n), 'e poi gioca come prima');
});
test('finché dura l\'altro non ha turni, nemmeno se era il prossimo', () => {
  const { s, lui, lei } = scontro(['chierica', 'pietra']);
  lei.attesa = 0;
  lancia(s, 'lui');
  let turni = 0;
  for (let i = 0; i < 400 && lui.unione; i++) {
    seduto(s, lei);
    if (s.fase === 'avanza') { R.avanza(s); continue; }
    assert.notEqual(s.attore, 'lei');
    turni += s.attore === 'lui';
    s.punti = 5;
    const id = R.mosseEroe(R.unita(s, s.attore)).find(k => !R.blocco(s, k));
    assert.ok(R.esegui(s, id, R.bersagliValidi(s, id)[0].id));
  }
  assert.equal(turni, K.unisce);
  inCampo(s, lei);
});
test('in panchina non lo prende di mira nessuno, e non lo toccano né i colpi a tutti né le cure', () => {
  const { s, lui, lei, chierica, n } = scontro(['chierica', 'pietra']), giu = copia(s);
  lei.pv = 400;
  lancia(s, 'lui');
  lui.attira = 0;                             // finiti i colpi che attira la guida
  for (const mira of ['lei', 'chierica']) for (let i = 0; i < 12; i++) {
    n.mira = mira;
    Object.assign(s, { fase: 'avanza', attore: null });
    for (const x of [...s.eroi, ...s.nemici]) x.attesa = 5000;
    n.attesa = 1;
    assert.notEqual(R.previsioni(s)[n.id].bersaglio, 'lei');
    const ev = R.avanza(s);
    assert.ok(!ev.find(x => x.tipo === 'azioneNemico').bersagli.includes('lei'));
    assert.notEqual(n.mira, 'lei', 'e non lo sceglie per la prossima');
    for (const x of s.eroi) if (x !== lei) x.pv = x.pvMax;
  }
  let provati = 0;
  for (const [tipo, i] of mosseNemiche(a => a.tutti)) {
    const x = copia(giu), g = x.nemici[0], [uno, due] = x.eroi;
    due.pv = 400;
    lancia(x, 'lui');
    if (!DATI.azioniNemici[DATI.nemici[tipo].schema[i]].muore) x.nemici.length = 1;   // chi esplode cade, e da solo chiuderebbe lo scontro: lì ne resta un altro
    Object.assign(g, { tipo, turni: i });
    uno.pvMax = uno.pv = 1e7;
    const ev = agisce(x, g), a = ev.find(y => y.tipo === 'azioneNemico');
    if (a?.bersagli.length < 3) continue;     // chi vuole la sua zona attorno
    provati++;
    assert.ok(!a.bersagli.includes('lei'), tipo);
    seduto(x, due, 400);
  }
  assert.ok(provati > 5, 'colpi a tutti provati: ' + provati);
  // Le cure: la mossa di Clara non lo sceglie, e nemmeno Alba lo rialza
  agisce(s, chierica);
  assert.ok(!R.bersagliValidi(s, 'cura').some(x => x.id === 'lei'));
  chierica.energia = 300;
  assert.ok(!R.bersagliValidi(s, 'alba').some(x => x.id === 'lei'));
  const ev = R.lanciaUlti(s, 'alba', null);
  assert.ok(ev, R.bloccoUlti(s, 'alba'));
  assert.ok(!ev.some(x => x.id === 'lei' || x.bersagli?.includes('lei')));
  assert.equal(lei.rialzato, 0);
  seduto(s, lei, 400);
});
test('si lancia solo nel turno della guida', () => {
  const { s, lei, lui, chierica } = scontro();
  assert.equal(s.guida, 'lui');
  for (const u of [lei, chierica]) { s.attore = u.id; assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno', u.id); assert.equal(R.lanciaUlti(s, 'promessa', null), null); }
  Object.assign(s, { fase: 'avanza', attore: null });
  assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno', 'nemmeno tra un turno e l\'altro');
  Object.assign(s, { fase: 'azione', attore: 'lui' });
  assert.equal(R.bloccoUlti(s, 'promessa'), null);
  R.scegliGuida(s, 'lei');
  assert.equal(R.bloccoUlti(s, 'promessa'), 'suoTurno');
  s.attore = 'lei';
  assert.equal(R.bloccoUlti(s, 'promessa'), null);
  R.scegliGuida(s, 'chierica');
  assert.equal(s.guida, 'lei', 'solo uno dei due protagonisti');
  lancia(s, 'lei');
  R.scegliGuida(s, 'lui');
  assert.equal(s.guida, 'lei', 'a metà della promessa non cambia');
  s.energia = 0;
  assert.equal(lui.unione, null);
});
test('la nuke arriva al suo posto e si usa dal turno dopo della guida, senza energia: un colpo solo, poi torna Promessa', () => {
  const { s, lui, lei, chierica, n } = scontro(), tutto = n.pv;
  const ev = lancia(s, 'lui');
  assert.ok(ev.some(x => x.tipo === 'cambiaUlti' && x.ulti === 'mantenuta'));
  assert.equal(s.ulti, 'mantenuta');
  assert.deepEqual([R.bloccoUlti(s, 'promessa'), R.bloccoUlti(s, 'mantenuta')], ['adesso', 'prossimo'], 'non nel turno in cui si promette');
  R.esegui(s, 'spazzata', null);
  agisce(s, chierica);
  assert.equal(R.bloccoUlti(s, 'mantenuta'), 'suoTurno', 'non nel turno di un altro');
  s.energia = 0;
  agisce(s, lui);
  assert.equal(R.bloccoUlti(s, 'mantenuta'), null, 'pronta anche con zero energia');
  s.energia = 37;
  n.pv = tutto;
  seduto(s, lei);
  const campo = copia(s);
  Object.assign(campo.eroi[1], { panca: 0, pv: 1000, pvPanca: 0 });
  assert.equal(R.dannoPrevisto(s, 'mantenuta', n), R.dannoPrevisto(campo, 'mantenuta', campo.nemici[0]), 'in panchina o in campo il danno è lo stesso');
  const atteso = R.dannoPrevisto(s, 'mantenuta', n), colpo = R.lanciaUlti(s, 'mantenuta', n.id), danni = colpo.filter(x => x.tipo === 'danno');
  assert.equal(danni.length, 1);
  assert.ok(danni[0].critico, 'con +100% è sempre critico');
  assert.ok(danni[0].valore >= atteso && n.pv === tutto - danni[0].valore);
  assert.deepEqual([s.ulti, s.energia, s.attore], ['promessa', 37, 'lui'], 'l\'energia era già per la prossima, e il turno resta suo');
  s.energia = K.energia;
  assert.equal(R.bloccoUlti(s, 'promessa'), 'attivo', 'finché dura la prima non se ne fa un\'altra');
  assert.equal(R.lanciaUlti(s, 'promessa', null), null);
  seduto(s, lei);                             // la nuke non lo riporta in campo
  assert.equal(lui.unione.turni, 2);
  R.esegui(s, 'spazzata', null);
  seduto(s, lei);
  usa(s, lui, 'spazzata');
  inCampo(s, lei);
  s.energia = K.energia;
  agisce(s, lui);
  assert.equal(R.bloccoUlti(s, 'promessa'), null, 'finita la prima se ne può fare un\'altra');
});
test('con la nuke pronta l\'energia si carica per la prossima Promessa', () => {
  const { s, n } = scontro();
  lancia(s, 'lui');
  R.esegui(s, 'fendente', n.id);
  assert.ok(s.energia > 0);
  Object.assign(s, { energia: K.energia - 1, fase: 'azione', attore: 'lui' });
  R.esegui(s, 'fendente', n.id);
  assert.equal(s.energia, K.energia);
});
test('Promessa mantenuta vale il doppio solo a Intesa piena e su chi è marchiato', () => {
  const { s, n } = scontro(), { pieno, molt } = DATI.ulti.mantenuta, massima = R.intesaMassima(s), quanto = (marchiato, intesa) => { n.marchiato = marchiato; s.intesa = intesa; return R.dannoPrevisto(s, 'mantenuta', n); };
  Object.assign(s, { ulti: 'mantenuta' });
  const base = quanto(0, 0), carica = quanto(0, massima);
  assert.equal(base, 200 * molt);
  assert.equal(quanto(1, 0), base, 'il Marchio da solo non basta');
  assert.ok(Math.abs(quanto(1, massima) - carica * pieno) <= 1);
  s.intesa = 0;
  assert.equal(R.valoriUlti(s, 'mantenuta').pieno, R.valoriUlti(s, 'mantenuta').danno * pieno);
});
test('John e Jane caricano più in fretta quanta più vita manca a loro due, e solo con questa ulti', () => {
  const carica = (ulti, pv, pvAltri = 1000) => { const { s, lui, lei, chierica, n } = scontro(); lui.pv = lei.pv = pv; chierica.pv = pvAltri; Object.assign(s, { ulti, energia: 0 }); assert.ok(R.esegui(s, 'fendente', n.id)); return s.energia; };
  const sani = carica('promessa', 1000), altre = carica('fuocoIncrociato', 1000);
  assert.equal(sani, Math.round(altre * K.carica), 'e si carica più piano delle altre');
  assert.equal(carica('promessa', 500), Math.round(altre * K.carica * 1.5));
  assert.equal(carica('promessa', 1000, 100), sani, 'la vita di Clara non conta');
  assert.equal(carica('fuocoIncrociato', 500), carica('fuocoIncrociato', 1000));
  const { s, lui, lei } = scontro();
  lui.pv = 0; lei.pv = 1000;
  assert.equal(R.ricaricaCoppia(s), 0.5, 'chi è a terra conta per intero');
});
test('solo Promessa si carica più piano, anche mentre aspetta la nuke', () => {
  assert.ok(K.carica < 1 && K.carica >= 0.75, 'leggermente');
  assert.deepEqual(Object.keys(D.ulti).filter(id => D.ulti[id].carica !== undefined), ['promessa']);
  const { s, n } = scontro(), t = copia(s);
  Object.assign(s, { ulti: 'mantenuta', energia: 0 }); Object.assign(t, { ulti: 'fuocoIncrociato', energia: 0 });
  R.esegui(s, 'fendente', n.id); R.esegui(t, 'fendente', n.id);
  assert.equal(s.energia, Math.round(t.energia * K.carica));
});
test('la vita di chi è in panchina conta per caricare: è quella che lo aspetta', () => {
  const { s, lui, lei } = scontro();
  lei.pv = 400;
  lancia(s, 'lui');
  assert.equal(R.ricaricaCoppia(s), 1 - (lui.pv + 400) / (lui.pvMax + 1000));
  lui.pv = lui.pvMax; lei.pvPanca = 1000;
  assert.equal(R.ricaricaCoppia(s), 0, 'sani tutti e due: niente in più');
});
test('Promessa mantenuta resta anche al piano dopo; ripartendo dal guardiano si torna a Promessa', () => {
  const { s, p, n } = scontro([], { quanti: 1 });
  lancia(s, 'lui');
  n.pv = 1;
  R.esegui(s, 'fendente', n.id);
  assert.equal(s.ulti, 'mantenuta');
  assert.ok(!R.ultiAperte(p).includes('mantenuta'), 'non si sceglie prima della run');
  assert.ok(R.ultiAperte(p).includes('promessa'));
  Object.assign(p, { reclute: ['chierica'], healer: 'chierica' });
  const g = R.iniziaRun(p, 7);
  while (g.fase !== 'azione') R.avanza(g);
  g.nemici.length = 1;
  Object.assign(g, { piano: 5, ulti: 'mantenuta', energia: 60, attore: 'lui' });
  g.nemici[0].pv = 1;
  assert.ok(R.esegui(g, 'fendente', g.nemici[0].id));
  assert.equal(g.ripartenza.ulti, 'promessa');
  assert.ok(g.ripartenza.energia >= 60);
});
test('è il colpo più forte del gioco: più di ogni altra ulti nel suo caso migliore, con il gear migliore', () => {
  const vero = creaRegole(VERI), V = vero.dati, p = vero.tuttaLaGilda(vero.nuoviProgressi()), colpi = {};
  for (const id of Object.keys(V.regioni)) p.completate[id] = 1;
  p.stampede.vinte = 1;
  for (const id of Object.keys(V.gear)) p.gear[id] = V.gear[id].livelli.length;
  Object.assign(p, { reclute: Object.keys(V.personaggi).filter(id => vero.ultiDi(id)), nodi: Object.keys(V.nodi), ultiComprate: [...vero.ultiInVendita] });
  for (const id of Object.keys(p.livelli)) { p.livelli[id] = 25; for (const k of V.personaggi[id].skill) p.livelliSkill[k] = vero.massimoSkill(25); }
  for (const id of Object.keys(V.ulti)) {
    const k = V.ulti[id], suoi = [k.di, k.con].filter(Boolean);
    if (!k.molt) continue;
    for (let seme = 1; seme <= 12; seme++) {
      const s = vero.nuovaRun(seme, { ...p, ulti: k.di ? 'fuocoIncrociato' : k.torna || id, proprie: k.di && !k.con ? { [k.di]: id } : {} }, false, 'tribunale', 0, null, k.sola ? [k.di, 'chierica', 'pietra'] : ['lui', 'lei', ...(suoi.length ? suoi : ['chierica'])]), n = s.nemici[0];
      s.nemici = [n];
      const pvMax = 1e12, ferito = k.esegue ? k.esegue.sotto * 0.9 : 1;
      Object.assign(n, { tipo: 'scheletro', pv: pvMax * ferito, pvMax, scudo: 0, lastre: 0, braci: 20, spore: 20, marchiato: 3, sbilanciato: 1 });
      Object.assign(s, { fase: 'azione', attore: k.sola ? k.di : 'lui', punti: Math.max(7, vero.puntiMassimi(s)), intesa: vero.intesaMassima(s) });
      if (!k.di) Object.assign(s, { ulti: id, energia: k.energia, guida: 'lui' });
      for (const e of s.eroi) e.energia = Math.min(300, e.energiaMassima);
      const ev = vero.lanciaUlti(s, id, n.id);
      assert.ok(ev, `${id}: ${vero.bloccoUlti(s, id)}`);
      colpi[id] = Math.max(colpi[id] || 0, ...ev.filter(x => x.tipo === 'danno' && x.id === n.id).map(x => x.valore));
    }
  }
  const { mantenuta, ...altre } = colpi, [seconda, danno] = Object.entries(altre).sort((a, b) => b[1] - a[1])[0];
  assert.ok(Object.keys(altre).length > 25);
  assert.ok(mantenuta > danno * 1.3, `${mantenuta} contro ${danno} di ${seconda}`);
  assert.ok(mantenuta / V.ulti.mantenuta.pieno < danno, 'senza Intesa piena e Marchio non lo è');
});
test('attira cinque colpi a bersaglio singolo, e lo si vede prima', () => {
  const { s, lui, n } = scontro(['chierica', 'pietra']);
  lancia(s, 'lui');
  s.nemici.length = 1;
  for (let i = K.attira; i > 0; i--) {
    n.mira = 'chierica'; Object.assign(s, { fase: 'avanza', attore: null });
    for (const x of s.eroi) x.attesa = 5000;
    n.attesa = 1;
    assert.equal(R.previsioni(s)[n.id].bersaglio, 'lui', 'colpo ' + i);
    assert.equal(R.avanza(s).find(x => x.tipo === 'azioneNemico').bersagli[0], 'lui');
    assert.equal(lui.attira, i - 1);
  }
  n.mira = 'chierica'; s.fase = 'avanza'; s.attore = null; n.attesa = 1;
  assert.equal(R.previsioni(s)[n.id].bersaglio, 'chierica', 'finiti i colpi non attira più');
});
test('se Rocco provoca, i colpi vanno a lui e quelli attirati non si consumano', () => {
  const { s, lui, pietra, n } = scontro(['pietra']);
  lancia(s, 'lui');
  pietra.provoca = 1;
  assert.equal(agisce(s, n).find(x => x.tipo === 'azioneNemico').bersagli[0], 'pietra');
  assert.equal(lui.attira, K.attira);
});
test('se chi l\'ha ricevuta cade perde tutto, e l\'altro torna in campo con la sua vita', () => {
  const { s, lui, lei, n } = scontro([]), { attacco, pvMax } = lui;
  lei.pv = 700;
  lancia(s, 'lui');
  Object.assign(lui, { pv: 1 }); n.attacco = 1e5;
  agisce(s, n);
  assert.deepEqual([lui.pv, lui.attacco, lui.pvMax, lui.unione, lei.pv], [0, attacco, pvMax, null, 700]);
  assert.notEqual(s.fase, 'sconfitta', 'non ha perso: c\'è ancora l\'altro');
  inCampo(s, lei, 700);
  assert.ok(usa(s, lei, 'freccia', n));
  assert.equal(R.bloccoUlti(s, 'mantenuta'), 'aTerra', 'con uno solo dei due niente ulti insieme');
});
test('se la guida viene presa, l\'altro torna in campo e la promessa finisce', () => {
  let prese = 0;
  for (const [tipo, i] of mosseNemiche(a => a.tipo === 'prende')) {
    const c = scontro(['chierica', 'pietra', 'gladiatrice']), { s, lui, lei, n } = c;
    lei.pv = 650; lui.attacco = 1e4;
    lancia(s, 'lui');
    Object.assign(n, { tipo, turni: i, mira: 'lui' });
    agisce(s, n);
    assert.ok(lui.preso, tipo);
    prese++;
    assert.deepEqual([lui.unione, lui.attira, lui.pvMax, lui.pv], [null, 0, 1000, 0]);
    inCampo(s, lei, 650);
    assert.equal(R.bloccoUlti(s, 'mantenuta'), 'preso');
  }
  assert.ok(prese, 'qualcuno la prende');
});
test('vinto lo scontro torna com\'era', () => {
  const { s, lui, lei, n } = scontro([], { quanti: 1 }), prima = lei.pv = 1000 - 1;
  lancia(s, 'lui');
  n.pv = 1;
  const ev = R.esegui(s, 'fendente', n.id);
  assert.ok(ev.some(x => x.tipo === 'divisi'));
  assert.deepEqual([lui.unione, lui.pvMax, lui.attacco], [null, 1000, 100]);
  assert.ok(ev.some(x => x.tipo === 'rientra' && x.cambi.pv === prima));
  assert.deepEqual([lei.panca, lei.pvPanca], [0, 0]);
  assert.ok(lei.pv >= prima, 'dopo riposa come gli altri');
});
test('si salva e si riprende a metà della promessa; una rovinata no', () => {
  const p = R.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  Object.assign(p, { reclute: ['chierica'], essenza: 1e6 });
  R.sbloccaRamo(p, 'coppia');
  p.ultiComprate = ['promessa'];
  assert.ok(R.scegliUlti(p, 'promessa'));
  const s = R.iniziaRun(p, 7);
  for (const n of s.nemici) n.pv = n.pvMax = 1e5;   // la zona è già finita: qui sarebbero deboli quanto la squadra, e la ulti li batterebbe tutti
  while (s.fase !== 'azione') R.avanza(s);
  s.energia = K.energia;
  lancia(s, 'lei');
  const leggi = x => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, x)).run;
  assert.deepEqual(leggi(s), copia(s));
  for (const rovina of [x => { x.eroi[1].unione.con = 'chierica'; }, x => { x.eroi[1].unione.turni = 9; }, x => { delete x.eroi[1].unione.prima.attacco; }, x => { delete x.eroi[1].unione; }, x => { x.ulti = 'alba'; }, x => { x.guida = 'chierica'; }, x => { x.guida = 'lui'; },
    x => { x.eroi[0].panca = 0; }, x => { x.eroi[0].pvPanca = 0; }, x => { x.eroi[0].pv = 10; }, x => { x.eroi[1].panca = 1; }, x => { delete x.eroi[0].panca; }]) {
    const x = copia(s); rovina(x); assert.equal(leggi(x), null);
  }
  R.scegliGuida(p, 'lei');
  assert.equal(R.leggiSalvataggio(R.scriviSalvataggio(p, {}, null)).progressi.guida, 'lei');
  assert.equal(R.iniziaRun(p, 7).guida, 'lei', 'ogni run la prende da lì');
  // Dalle versioni di prima: nella 41 l'altro era in panchina, nella 45 era in campo. Una promessa in corso finisce, e la nuke resta pronta
  const { prima } = s.eroi[1].unione;
  for (const versione of [41, 45]) {
    const testo = JSON.parse(R.scriviSalvataggio(p, {}, s)), [altro, guida] = testo.run.eroi, pv = altro.pvPanca;
    testo.versione = versione;
    delete testo.progressi.ultiComprate; delete testo.run.ultiComprate; testo.progressi.nodi.push('aprePromessa');
    if (versione === 41) {
      delete testo.run.guida; delete testo.progressi.guida;
    } else {
      altro.pv = pv;
      for (const e of testo.run.eroi) { delete e.panca; delete e.pvPanca; }
    }
    const { run, convertito } = R.leggiSalvataggio(JSON.stringify(testo));
    assert.ok(convertito && run, 'versione ' + versione);
    assert.deepEqual([run.guida, run.ulti], ['lei', 'mantenuta']);
    assert.deepEqual([run.eroi[0].pv, run.eroi[0].panca, run.eroi[0].pvPanca], [pv, 0, 0]);
    assert.deepEqual([run.eroi[1].unione, run.eroi[1].attira, run.eroi[1].pvMax, run.eroi[1].attacco], [null, 0, prima.pvMax, prima.attacco]);
    assert.ok(run.eroi[1].pv > 0 && run.eroi[1].pv <= prima.pvMax);
    assert.deepEqual(leggi(run), run, 'e si salva di nuovo');
    for (let i = 0; i < 20 && ['avanza', 'azione'].includes(run.fase); i++) { if (run.fase === 'avanza') R.avanza(run); else { const m = R.sceltaAutomatica(run); assert.ok(R.esegui(run, m.skill, m.bersaglio)); } }
  }
});
// Gioca da solo e a ogni passo controlla la panchina: chi c'è non cambia, non ha turni e nessuno lo punta
function sorveglia(vero, p, s, conto) {
  const salvo = () => assert.deepEqual({ ...copia(vero.leggiSalvataggio(vero.scriviSalvataggio(p, {}, s)).run), ripartenza: null }, { ...copia(s), ripartenza: null }, 'si salva e si riprende: ' + s.regione + ' ' + s.piano);
  const passo = f => {
    const e = s.eroi.find(x => x.panca), prima = e && copia(e), ev = f();
    assert.ok(ev);
    if (!e) return ev;
    const fino = ev.findIndex(x => x.tipo === 'rientra');
    for (const x of fino < 0 ? ev : ev.slice(0, fino)) {
      assert.notEqual(x.id, e.id, `${x.tipo} su chi è in panchina`);
      assert.ok(!x.bersagli?.includes(e.id) || x.tipo === 'ulti', `${x.tipo} punta chi è in panchina`);
    }
    if (fino >= 0) { conto.rientri++; assert.equal(ev[fino].cambi.pv, prima.pvPanca); } else if (s.eroi.includes(e)) assert.deepEqual([e.panca, e.pv, e.pvPanca, e.scudo, e.lento], [1, 0, prima.pvPanca, 0, 0]);
    return ev;
  };
  for (let i = 0; i < 1500 && ['avanza', 'azione', 'parata'].includes(s.fase); i++) {
    const seduti = s.eroi.filter(e => e.panca);
    assert.equal(seduti.length, s.eroi.filter(e => e.unione).length);
    if (seduti.length) {
      const [e] = seduti;
      conto.passi++;
      assert.notEqual(e.id, s.guida); assert.notEqual(s.attore, e.id);
      if (s.fase !== 'parata') { assert.ok(!vero.barraTurni(s).some(x => x.id === e.id)); for (const x of Object.values(vero.previsioni(s))) assert.notEqual(x.bersaglio, e.id); }
      if (i % 12 === 0) salvo();
    }
    if (s.fase === 'parata') { passo(() => vero.risolviParata(s, ['fallita', 'blocco', 'perfetta'][i % 3])); continue; }
    if (s.fase === 'azione' && s.attore === s.guida && !vero.bloccoUlti(s, 'promessa')) { passo(() => vero.lanciaUlti(s, 'promessa', null)); conto.lanci++; continue; }
    const u = vero.ultiAutomatica(s);
    if (u) { conto.nuke += u.ulti === 'mantenuta'; passo(() => vero.lanciaUlti(s, u.ulti, u.bersaglio)); continue; }
    if (s.fase === 'avanza') { passo(() => vero.avanza(s)); continue; }
    if (vero.coperte(s)) { passo(() => vero.giraCarta(s, vero.cartaAutomatica(s))); continue; }
    const m = vero.sceltaAutomatica(s);
    passo(() => vero.esegui(s, m.skill, m.bersaglio));
  }
  assert.ok(!['avanza', 'azione', 'parata'].includes(s.fase), 'lo scontro finisce');
  for (const e of s.eroi) assert.deepEqual([e.panca, e.pvPanca, e.unione], [0, 0, null], 'fuori dallo scontro nessuno è in panchina');
}
const tuttoFatto = vero => {
  const p = vero.nuoviProgressi();
  for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
  return Object.assign(p, { reclute: Object.keys(DATI.personaggi).filter(id => vero.ultiDi(id)), ultiComprate: ['promessa'], ulti: 'promessa' });
};
test('in ogni zona, anche contro chi cerca un colpevole o prende un alleato, la panchina tiene e Auto non si ferma', () => {
  const vero = creaRegole(VERI), conto = { passi: 0, rientri: 0, lanci: 0, nuke: 0 };
  for (const regione of Object.keys(VERI.regioni)) for (let piano = 0; piano < VERI.regioni[regione].piani.length; piano++) for (const guida of ['lui', 'lei']) {
    const p = tuttoFatto(vero), chi = ['lui', 'lei', ...[['chierica', 'pietra', 'gladiatrice'], ['fuochista', 'assassino', 'chierica']][piano % 2]];
    let s;
    try { s = vero.nuovaRun(piano * 7 + 1, p, false, regione, piano, null, chi); } catch { continue; }
    if (!s || !['avanza', 'azione'].includes(s.fase)) continue;
    Object.assign(s, { energia: K.energia, guida });
    for (const e of s.eroi) { e.pvMax *= 6; e.pv = e.pvMax; }
    sorveglia(Object.assign({}, vero, { leggiSalvataggio: () => ({ run: copia(s) }) }), p, s, conto);   // la run è messa insieme a mano: il salvataggio si prova qui sotto
  }
  assert.ok(conto.lanci > 60 && conto.rientri > 40 && conto.nuke > 10 && conto.passi > 500, JSON.stringify(conto));
});
test('nel Tribunale chi è in panchina non è mai il più colpevole', () => {
  const { s, lui, lei, n } = scontro(['chierica']);
  lei.reati = 9;
  const tipo = Object.keys(DATI.nemici).find(id => DATI.nemici[id].mira === 'reo');
  assert.ok(tipo);
  lancia(s, 'lui');
  Object.assign(n, { tipo, turni: 0, mira: 'lei' });
  lui.attira = 0;
  Object.assign(s, { fase: 'avanza', attore: null });
  assert.notEqual(R.previsioni(s)[n.id]?.bersaglio, 'lei');
  const ev = agisce(s, n);
  assert.ok(!ev.some(x => x.bersagli?.includes('lei')));
  assert.equal(lei.pv, 0);
});
test('nelle zone a due squadre e nella Stampede, quando tocca all\'altra squadra l\'altro è già tornato', () => {
  const { DATI: tutti, creaRegole: crea } = require('./carica')({ animali: true }), vero = crea(tutti), conto = { passi: 0, rientri: 0, lanci: 0, nuke: 0 }, cambi = {};
  const forti = s => { s.energia = K.energia; for (const e of [...s.eroi, ...(s.schiera?.altra.eroi || []), ...(s.stampede?.altra.eroi || [])]) if (e.pvMax < 1e7) { e.pvMax *= 20; e.pv = e.pvMax; } };
  const p = require('./carica').tutteLeUlti(vero, diGruppo.progressi(vero, 'casa'));
  p.ulti = 'promessa';
  for (const regione of ['giardino', 'pozzo']) for (const guida of ['lui', 'lei']) {
    vero.scegliGuida(p, guida);
    const s = vero.iniziaRun(p, 3, false, regione);
    for (let i = 0; i < 60 && vero.inCorso(s); i++) {
      if (s.fase === 'schieramento') { const { meta } = s.schiera; assert.ok(vero.entraMeta(s)); s.energia = K.energia; for (const e of s.eroi) e.pv = e.pvMax; sorvegliaAnche(s, () => { if (meta === 0) cambi[regione] = (cambi[regione] || 0) + 1; }); }
      else if (s.fase === 'buff') vero.scegliBuff(s, s.offerta[0]);
      else if (s.fase === 'riposo') vero.riposa(s, 'cura');
      else break;
    }
  }
  const due = [['lui', 'lei', 'chierica', 'vera'], ['pietra', 'fuochista', 'selva', 'juan']];
  for (let seme = 1; seme <= 3; seme++) {
    const s = vero.iniziaStampede(p, seme, due);
    assert.ok(s);
    for (let i = 0; i < 30 && vero.inCorso(s); i++) {
      if (s.fase === 'schieramento') { vero.entraOndata(s); if (s.fase === 'buff') vero.scegliBuff(s, s.offerta[0]); s.energia = K.energia; sorvegliaAnche(s, () => { cambi.stampede = (cambi.stampede || 0) + 1; }); } else if (s.fase === 'buff') vero.scegliBuff(s, s.offerta[0]); else break;
    }
  }
  function sorvegliaAnche(s, fatto) {
    const lanci = conto.lanci;
    sorveglia(vero, p, s, conto);
    for (const e of [...(s.schiera?.altra?.eroi || []), ...(s.stampede?.altra?.eroi || [])]) assert.deepEqual([e.panca, e.unione], [0, null], 'nemmeno nella squadra che aspetta');
    if (conto.lanci > lanci) fatto();
  }
  assert.ok(cambi.giardino && cambi.pozzo && cambi.stampede, JSON.stringify([cambi, conto]));
});
test('Auto la usa e arriva in fondo a uno scontro senza mosse non valide', () => {
  const vero = creaRegole(VERI);
  let lanci = 0, unite = 0, nuke = 0;
  for (let seme = 1; seme <= 30; seme++) {
    const p = vero.nuoviProgressi();
    for (const id of Object.keys(DATI.regioni)) p.completate[id] = 1;
    Object.assign(p, { reclute: ['chierica', 'pietra'], ultiComprate: ['promessa'], ulti: 'promessa' });
    const s = vero.iniziaRun(p, seme);
    Object.assign(s, { energia: K.energia, punti: vero.puntiMassimi(s) });
    for (const n of s.nemici) n.pv = n.pvMax *= 8;
    for (let i = 0; i < 400 && ['avanza', 'azione'].includes(s.fase); i++) {
      const u = vero.ultiAutomatica(s);
      if (u) { assert.ok(vero.lanciaUlti(s, u.ulti, u.bersaglio)); lanci += u.ulti === 'promessa'; nuke += u.ulti === 'mantenuta'; continue; }
      if (s.fase === 'avanza') { assert.ok(vero.avanza(s)); continue; }
      const m = vero.sceltaAutomatica(s), e = vero.unita(s, s.attore);
      if (e.unione && !D.personaggi[e.id].skill.includes(m.skill)) unite++;
      assert.ok(vero.esegui(s, m.skill, m.bersaglio), `${e.id} ${m.skill}: ${vero.blocco(s, m.skill)}`);
    }
  }
  assert.ok(lanci > 10 && unite > 10 && nuke > 1, `${lanci} ${unite} ${nuke}`);
});
test('il testo dice i numeri veri, nelle due lingue', () => {
  const { s } = scontro(), v = R.valoriUlti(s, 'promessa');
  assert.deepEqual(v, { turni: K.unisce, percento: K.somma * 100, colpi: K.attira, compagno: 'lui' });
  for (const T of Object.values(TESTI)) for (const k of Object.keys(v)) assert.ok(T.ulti.promessa.testo.includes(`{${k}}`), k);
});
