// Il Mezzanino, la zona tra il Pozzo e Casa: finire la mossa aperta, la Guardarobiera, l'Entità e chi ha portato via, i buff di qui e il salvataggio. node --test prove/mezzanino.js
const test = require('node:test'), assert = require('node:assert/strict');
const { DATI, TESTI, traduci, creaRegole } = require('./carica')({ animali: true });
const { diPartenza } = require('./gear-vecchio');
const R = creaRegole(DATI), D = R.dati, ids = Object.keys(DATI.regioni), lingue = Object.keys(TESTI), ZONA = 'mezzanino', Z = DATI.regioni[ZONA], ENTITA = DATI.nemici.entita, GUARDIANA = DATI.nemici.guardarobiera, GUIDE = ['lui', 'lei'], ROUND = DATI.generali.durataRound;
const altra = id => GUIDE.find(x => x !== id), tipoDi = id => (id === 'lui' ? 'corrottoLui' : 'corrottoLei'), capoDi = piano => (piano === 3 ? 'guardarobiera' : 'entita'), copia = x => JSON.parse(JSON.stringify(x));
const vicini = (a, b, quanto = 1, dove = '') => assert.ok(Math.abs(a - b) <= quanto, `${dove} ${a} e ${b}`);

// Si entra in quattro: la guida e tre compagni, perché l'altro è stato portato via. libero: dopo averlo ripreso, e allora vengono tutti e due
function progressi(guida = 'lui', { libero = false, con = ['chierica', 'pietra', 'gladiatrice'] } = {}) {
  const p = R.nuoviProgressi(), prima = ids.slice(0, ids.indexOf(ZONA));
  for (const id of prima) p.completate[id] = 1;
  p.stampede.vinte = 1; p.guida = guida;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo);
  if (libero) p.completate[ZONA] = 1; else assert.equal(R.rapisci(p), altra(guida));
  for (const id of libero ? con.slice(0, 2) : con) assert.ok(R.scegliRecluta(p, id), id);
  for (const id of Object.keys(DATI.personaggi)) { p.livelli[id] = Z.livelloMassimo; for (const k of D.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(p.livelli[id]); }
  // A questo punto del gioco gli slot sono pieni: con le substat basse che ogni pezzo aveva da subito. Senza, contro i corrotti si perde prima di vederne tutte le mosse
  for (const id in DATI.gear) if (D.gear[id].iniziale) { p.gear[id] = R.livelloMassimo(p, id); p.substat[id] = { righe: diPartenza(DATI, id), rune: 0 }; }
  return p;
}
const eroe = (s, id) => s.eroi.find(e => e.id === id), capo = s => s.nemici.find(n => DATI.nemici[n.tipo].regola), corrotto = s => s.nemici.find(n => DATI.nemici[n.tipo].corrotto), sana = s => { for (const e of s.eroi) if (e.pv > 0) e.pv = e.pvMax; };
function passo(s) {
  if (s.fase === 'buff') { assert.ok(R.scegliBuff(s, s.offerta.find(id => DATI.buff[id].regione !== ZONA) || s.offerta[0])); return []; }   // quelli di qui cambiano i conti: si provano a parte
  if (s.fase === 'riposo') { R.riposa(s, 'cura'); return []; }
  if (s.fase === 'parata') return R.risolviParata(s, 'blocco');
  const u = R.ultiAutomatica(s);
  if (u) return R.lanciaUlti(s, u.ulti, u.bersaglio);
  if (s.fase === 'avanza') return R.avanza(s);
  const m = R.sceltaAutomatica(s);
  return R.esegui(s, m.skill, m.bersaglio);
}
// Va al piano voluto con i nemici a un filo di vita, e si ferma appena si è aperta la prima mossa. Quello che cambia dopo lo decide ogni prova
const pronte = {};
function davanti(guida, piano = 5, seme = 1) {
  const k = [guida, piano, seme].join();
  if (!pronte[k]) {
    const s = R.iniziaRun(progressi(guida), seme, false, ZONA);
    for (let i = 0; i < 20000 && !(s.piano === piano && (!capo(s) || s.apertura?.bersaglio)); i++) { sana(s); if (s.piano < piano) for (const n of s.nemici) Object.assign(n, { pv: Math.min(n.pv, 5), scudo: 0 }); passo(s); }
    assert.equal(s.piano, piano);
    s.buff = []; s.punti = 5;
    pronte[k] = s;
  }
  return copia(pronte[k]);
}
// Tocca a lui: gli altri aspettano, e i nemici non agiscono
const ferma = s => { s.tempo = 50; if (s.apertura) s.apertura.fino = ROUND; for (const u of [...s.eroi, ...s.nemici]) u.attesa = ROUND * 0.6; };   // a metà del primo round, e nessuno agisce più prima del prossimo
function tocca(s, id) {
  ferma(s);
  eroe(s, id).attesa = 1;
  const ev = R.avanza(s);
  assert.deepEqual([s.fase, s.attore], ['azione', id]);
  return ev;
}
const usa = (s, skill, n) => { const ev = R.esegui(s, skill, n.id); assert.ok(ev, `${skill} su ${n.tipo}`); if (R.inCorso(s)) s.fase = 'avanza'; return ev; };
const apri = (s, n, come, altro = {}) => Object.assign(s.apertura, { bersaglio: n.id, come, da: (corrotto(s) || n).id, fatta: false, turno: false, altri: false, ...altro });
const mossaDi = { lui: { forte: 'affondo', leggera: 'fendente' }, lei: { forte: 'marchio', leggera: 'freccia' } };
const trovaMossa = (s, id, come) => R.mosseEroe(eroe(s, id)).filter(k => DATI.skill[k].molt && (come === 'leggera' ? DATI.skill[k].guadagno : DATI.skill[k].costo > 0));
// Il round dopo: nessuno agisce più, si chiude quello di adesso e se ne apre un altro
function roundDopo(s) {
  ferma(s);
  s.fase = 'avanza';
  return R.avanza(s);
}
const di = (ev, tipo) => ev.filter(e => e.tipo === tipo);

// --- La zona ---
test('cinque piani tra il Pozzo e Casa, che non fanno crescere né il villaggio né lo skill tree', () => {
  assert.deepEqual(ids.slice(ids.indexOf('pozzo')), ['pozzo', ZONA, 'casa', 'cima']);
  assert.deepEqual([Z.dopo, DATI.regioni.casa.dopo, Z.capo, Z.piani.length, Z.livelloMassimo], ['pozzo', ZONA, 'entita', 5, 35]);
  assert.ok(R.conAperture(ZONA) && ids.filter(id => R.conAperture(id)).length === 1);
  assert.ok(Object.values(D.nodi).every(n => n.regione !== ZONA));
  const p = progressi(), prima = R.livelloVillaggio(p);
  p.completate[ZONA] = 1;
  assert.equal(R.livelloVillaggio(p), prima);
  const unici = Object.keys(DATI.gear).filter(id => DATI.gear[id].regione === ZONA);
  assert.deepEqual(unici, []);
});
test('chi manca non è in squadra, e i quattro posti sono pieni; con l\'Entità c\'è lui', () => {
  assert.equal(Z.posti, 4);
  for (const guida of GUIDE) {
    const s = davanti(guida);
    assert.equal(s.eroi.length, Z.posti); assert.ok(eroe(s, guida) && !eroe(s, altra(guida)));
    assert.equal(s.corrotto, altra(guida));
    assert.deepEqual(s.nemici.map(n => n.tipo), ['entita', tipoDi(altra(guida))]);
  }
});
test('dopo averlo ripreso è un ricordo: c\'è comunque chi non è la guida, e la squadra li ha tutti e due', () => {
  for (const guida of GUIDE) {
    const s = R.iniziaRun(progressi(guida, { libero: true }), 1, false, ZONA);
    assert.ok(eroe(s, 'lui') && eroe(s, 'lei'));
    assert.equal(s.corrotto, altra(guida));
  }
});
test('nei primi due piani niente regola, tre nemici o più, e quasi sempre chi cura', () => {
  for (const piano of [1, 2]) { const s = R.iniziaRun(progressi(), piano, false, ZONA); assert.equal(s.apertura, null); assert.equal(R.regolaApertura(s), null); }
  const gruppi = Z.piani.slice(0, 2).flatMap(p => p.gruppi.map(g => g.nemici));
  assert.ok(gruppi.every(g => g.length >= 3 && g.length <= 5));
  assert.ok(gruppi.filter(g => g.includes('spazzola')).length >= gruppi.length - 1);
  assert.ok(gruppi.filter(g => g.length > 3).length >= gruppi.length - 1, 'quasi sempre più di tre');
});
test('i ruoli della squadra ci sono anche tra i nemici, e in un gruppo provoca uno solo', () => {
  const gruppi = Z.piani.flatMap(p => (p.gruppi || []).map(g => g.nemici)), ruolo = id => DATI.nemici[id].ruolo, provoca = id => [DATI.nemici[id].schema, ...(DATI.nemici[id].atti || [])].flat().some(a => DATI.azioniNemici[a].tipo === 'provoca');
  assert.deepEqual(new Set(gruppi.flat().map(ruolo).filter(Boolean)), new Set(['tank', 'healer', 'scudi', 'spalla', 'controllo']));
  for (const g of gruppi) assert.ok(g.filter(provoca).length <= 1, g.join());
  for (const id of new Set(gruppi.flat())) assert.equal(provoca(id), ruolo(id) === 'tank', id);
  assert.equal(DATI.nemici.manichino.barre, 2);
});
// Quel nemico agisce adesso con quella mossa, in uno dei gruppi dove c'è lui e c'è anche l'altro
function agisce(tipo, azione, con = null) {
  const piano = [1, 2].find(x => Z.piani[x - 1].gruppi.some(g => g.nemici.includes(tipo) && (!con || g.nemici.includes(con)))); let s, n;
  for (let seme = 1; seme < 40 && !(n && (!con || s.nemici.some(x => x.tipo === con))); seme++) { s = davanti('lui', piano, seme); n = s.nemici.find(x => x.tipo === tipo); }
  assert.ok(n, `${tipo} con ${con}`);
  sana(s); ferma(s);
  for (const e of s.eroi) Object.assign(e, { scudo: 0, guardia: 0, provoca: 0, protetto: 0, granito: 0 });
  for (const x of s.nemici) Object.assign(x, { pv: x.pvMax, scudo: 0, turni: 0, seguito: false });
  Object.assign(n, { attesa: 1, turni: DATI.nemici[tipo].schema.indexOf(azione) });
  s.fase = 'avanza';
  const prevista = R.previsioni(s)[n.id], ev = R.avanza(s);
  if (s.fase === 'parata') ev.push(...R.risolviParata(s, 'fallita'));
  assert.equal(prevista.azione, azione); assert.equal(ev.find(e => e.tipo === 'azioneNemico' && e.id === n.id).azione, azione);
  return { s, n, ev };
}
test('il lucchetto provoca: le mosse su uno solo vanno a lui finché non torna il suo turno', () => {
  const { s, n } = agisce('lucchetto', 'serratura');
  assert.equal(R.chiProvoca(s)?.id, n.id);
  tocca(s, 'lui');
  assert.deepEqual(R.bersagliValidi(s, 'fendente').map(b => b.id), [n.id]);
  let mirate = 0;
  for (const e of s.eroi) {
    const x = Object.assign(copia(s), { fase: 'avanza', attore: null }); tocca(x, e.id);
    const m = R.sceltaAutomatica(x);
    if (DATI.skill[m.skill].bersaglio === 'nemico' && m.bersaglio) { mirate++; assert.equal(m.bersaglio, n.id, `Auto, ${e.id}: ${m.skill}`); }
    assert.ok(R.esegui(x, m.skill, m.bersaglio), e.id);
  }
  assert.ok(mirate > 0);
  assert.equal(R.esegui(copia(s), 'fendente', s.nemici.find(x => x !== n && x.pv > 0).id), null);
  ferma(s); Object.assign(n, { attesa: 1 }); s.fase = 'avanza';
  R.avanza(s); if (s.fase === 'parata') R.risolviParata(s, 'blocco');
  assert.equal(R.chiProvoca(s) ?? null, null);
});
test('l\'ombrello dà uno scudo a tutti, e la spazzola cura il più ferito', () => {
  const { s, ev } = agisce('ombrello', 'apreOmbrello');
  for (const x of s.nemici) { assert.ok(x.dono, x.tipo); vicini(x.scudo, x.pvMax * DATI.azioniNemici.apreOmbrello.parte, 1, x.tipo); }
  assert.ok(ev.length);
  const { s: q, n } = agisce('spazzola', 'contropelo'), ferito = q.nemici.find(x => x !== n);
  ferito.pv = Math.round(ferito.pvMax * 0.4); ferma(q); Object.assign(n, { attesa: 1, turni: 0 }); q.fase = 'avanza';
  const prima = ferito.pv;
  R.avanza(q);
  vicini(ferito.pv - prima, ferito.pvMax * DATI.azioniNemici.spolvera.parte, 1);
});
test('la chiave smarrita colpisce subito dopo un compagno, la stessa persona, una volta sola tra due suoi turni', () => {
  const { s, n, ev } = agisce('spazzola', 'contropelo', 'chiaveSmarrita'), chiave = s.nemici.find(x => x.tipo === 'chiaveSmarrita');
  const colpi = ev.filter(e => e.tipo === 'azioneNemico');
  assert.deepEqual(colpi.map(e => [e.id, e.azione]), [[n.id, 'contropelo'], [chiave.id, DATI.nemici.chiaveSmarrita.segue]]);
  assert.ok(chiave.seguito);
  ferma(s); Object.assign(n, { attesa: 1, turni: 1 }); sana(s); s.fase = 'avanza';
  const poi = R.avanza(s); if (s.fase === 'parata') poi.push(...R.risolviParata(s, 'fallita'));
  assert.ok(!poi.some(e => e.tipo === 'azioneNemico' && e.id === chiave.id));
});
test('ogni nemico della zona usa tutte le sue mosse, e nessuna si pianta', () => {
  const tutti = [...new Set(Z.piani.flatMap(p => (p.gruppi || []).flatMap(g => g.nemici)))];
  assert.equal(tutti.length, 10);
  for (const tipo of tutti) {
    const guida = tipo === 'corrottoLui' ? 'lei' : 'lui', piano = 1 + Z.piani.findIndex(p => p.gruppi?.some(g => g.nemici.includes(tipo))), n = DATI.nemici[tipo], attese = new Set([n.schema, ...(n.atti || [])].flat()), viste = new Set();
    for (let seme = 1; seme < 9 && viste.size < attese.size; seme++) for (let barra = 1; barra <= (n.barre || 1); barra++) {
      const s = davanti(guida, piano, seme), suo = s.nemici.find(x => x.tipo === tipo);
      if (!suo) continue;
      suo.barra = barra; suo.turni = 0;
      const amico = s.nemici.find(x => x !== suo);
      for (let i = 0; i < 400 && s.piano === piano && R.inCorso(s); i++) {
        sana(s); s.tempo = Math.min(s.tempo, 500); if (s.apertura) s.apertura.fino = Math.max(s.apertura.fino, s.tempo);
        for (const x of s.nemici) if (x.pv > 0) x.pv = Math.round(x.pvMax * 0.7);
        if (amico && !amico.ginocchio && amico.pv > 0) amico.scudo = 0;
        suo.scudo = 0; suo.salta = 0;
        for (const e of passo(s)) if (e.tipo === 'azione' && e.id === suo.id || (e.tipo === 'azioneNemico' && e.id === suo.id)) viste.add(e.azione);
      }
    }
    const mancano = [...attese].filter(a => !viste.has(a));
    assert.deepEqual(mancano, [], `${tipo}: ha fatto ${[...viste]}`);
  }
});

// --- La mossa aperta ---
test('a ogni round se ne apre una, detta con un evento, su un nemico in piedi che si può colpire', () => {
  for (const guida of GUIDE) for (const piano of [3, 5]) {
    const s = davanti(guida, piano);
    for (let i = 0; i < 12; i++) {
      const ev = roundDopo(s), [a] = di(ev, 'apertura'), A = s.apertura;
      assert.deepEqual([a.bersaglio, a.come, a.da, a.round], [A.bersaglio, A.come, A.da, Math.round(A.fino / ROUND)]);
      assert.ok(s.nemici.find(n => n.id === a.bersaglio).pv > 0);
      assert.equal(a.da, (corrotto(s) || capo(s)).id, 'la comincia chi manca, o la Guardarobiera');
      const r = R.regolaApertura(s);
      assert.deepEqual([r.chi, r.bersaglio, r.come, r.fatta], [[guida], a.bersaglio, a.come, false]);
    }
  }
});
test('davanti all\'Entità comincia la mossa che facevate in due, poi si alternano sempre; dalla seconda barra può toccare a chiunque', () => {
  for (const guida of GUIDE) {
    const s = davanti(guida), n = capo(s), visti = new Set(), modi = [s.apertura.come];
    assert.equal(modi[0], guida === 'lui' ? 'forte' : 'leggera', 'Jane marchia per John, John sbilancia per Jane');
    for (let i = 0; i < 5; i++) { roundDopo(s); assert.equal(s.apertura.bersaglio, n.id); modi.push(s.apertura.come); }
    n.barra = 2;
    for (let i = 0; i < 12; i++) { roundDopo(s); visti.add(s.apertura.bersaglio); if (i) modi.push(s.apertura.come); else modi.splice(0, modi.length, s.apertura.come); }
    assert.equal(visti.size, 2);
    for (let i = 1; i < modi.length; i++) assert.notEqual(modi[i], modi[i - 1]);
  }
});
test('una mossa forte ogni due: per John e per Jane la regola costa gli stessi punti', () => {
  for (const guida of GUIDE) { const s = davanti(guida); let forti = s.apertura.come === 'forte' ? 1 : 0; for (let i = 0; i < 9; i++) { roundDopo(s); if (s.apertura.come === 'forte') forti++; } assert.equal(forti, 5, guida); }
});
test('chi è rimasto solo porta una delle sue ulti in solitaria, e nessuna finisce la mossa al posto suo', () => {
  for (const guida of GUIDE) for (const id of R.ultiSole(guida)) {
    const p = progressi(guida);
    assert.ok(R.scegliPropria(p, guida, id), id);
    const s = R.iniziaRun(p, 1, false, ZONA);
    assert.equal(eroe(s, guida).ulti, id);
    const x = davanti(guida);
    eroe(x, guida).ulti = id; apri(x, capo(x), 'forte'); tocca(x, guida); eroe(x, guida).energia = 999; x.fase = 'azione';
    if (R.bloccoUlti(x, id)) continue;
    const ev = R.lanciaUlti(x, id, capo(x).id);
    assert.ok(ev, id); assert.equal(di(ev, 'chiusa').length, 0, id);
  }
});
test('due round finiti di fila tolgono più di uno, ma mai una barra intera da soli; il primo errore e il tetto valgono per tutti e due i capi', () => {
  for (const { regola: k, barre, forze = k.forze } of [GUARDIANA, ENTITA]) {
    assert.ok(k.massimo >= 2 && k.premio.parte * k.massimo < 1 && k.cresce * k.tetto <= 0.6 && k.barre.length === barre && forze.length === barre);
  }
});
test('la finisce la guida, su quel nemico, con la mossa di quel genere: nient\'altro la finisce', () => {
  for (const guida of GUIDE) for (const come of ['forte', 'leggera']) {
    const nuovo = chi => { const s = davanti(guida); apri(s, capo(s), come); tocca(s, chi); return s; }, giusta = trovaMossa(davanti(guida), guida, come), sbagliata = trovaMossa(davanti(guida), guida, come === 'forte' ? 'leggera' : 'forte');
    assert.ok(giusta.length && sbagliata.length, guida);
    for (const k of giusta) {
      const s = nuovo(guida);
      if (R.blocco(s, k)) continue;
      assert.ok(R.finisce(s, k, capo(s)), k);
      const ev = usa(s, k, capo(s)), [c] = di(ev, 'chiusa');
      assert.deepEqual([di(ev, 'chiusa').length, c.id, c.di, c.serie, s.apertura.fatta], [1, capo(s).id, guida, 1, true], k);
    }
    for (const k of sbagliata) { const s = nuovo(guida); if (R.blocco(s, k)) continue; assert.equal(di(usa(s, k, capo(s)), 'chiusa').length, 0, k); assert.ok(!s.apertura.fatta); }
    const s = davanti(guida);                // sull'altro nemico
    apri(s, corrotto(s), come); tocca(s, guida);
    const [k] = giusta.filter(x => !DATI.skill[x].tutti && !R.blocco(s, x));
    if (k) assert.equal(di(usa(s, k, capo(s)), 'chiusa').length, 0);
    const c = nuovo('gladiatrice'), [suo] = trovaMossa(c, 'gladiatrice', come);   // un compagno, con la guida in piedi
    if (suo && !R.blocco(c, suo)) assert.equal(di(usa(c, suo, capo(c)), 'chiusa').length, 0);
  }
});
test('se la guida è a terra la può finire chiunque', () => {
  for (const guida of GUIDE) {
    const s = davanti(guida);
    eroe(s, guida).pv = 0;
    apri(s, capo(s), 'leggera'); tocca(s, 'gladiatrice');
    assert.ok(R.regolaApertura(s).chi.includes('gladiatrice') && !R.regolaApertura(s).chi.includes(guida));
    const [k] = trovaMossa(s, 'gladiatrice', 'leggera');
    assert.equal(di(usa(s, k, capo(s)), 'chiusa')[0].di, 'gladiatrice');
  }
});
test('il colpo che la finisce fa di più, tanto quanto dice la regola', () => {
  for (const [piano, n0] of [[3, GUARDIANA], [5, ENTITA]]) {
    const con = davanti('lui', piano), k = trovaMossa(con, 'lui', 'leggera')[0], senza = copia(con);
    apri(con, capo(con), 'leggera'); apri(senza, capo(senza), 'forte');
    tocca(con, 'lui'); tocca(senza, 'lui');
    const a = R.dannoPrevisto(con, k, capo(con)), b = R.dannoPrevisto(senza, k, capo(senza));
    vicini(a / b, 1 + n0.regola.colpo, 0.01, capoDi(piano));
    assert.equal(R.regolaApertura(con).colpo, Math.round(n0.regola.colpo * 100));
  }
});
test('chi comanda perde una parte di barra che cresce con i round di fila, fino al massimo', () => {
  for (const piano of [3, 5]) {
    const s = davanti('lui', piano), n = capo(s), { premio: { parte }, massimo } = DATI.nemici[n.tipo].regola, tolti = [];
    for (let i = 1; i <= massimo + 2; i++) {
      n.pv = n.pvMax; s.punti = 5;
      apri(s, n, 'leggera'); tocca(s, 'lui');
      const detto = R.regolaApertura(s).premio, ev = usa(s, trovaMossa(s, 'lui', 'leggera')[0], n), colpi = di(ev, 'danno').filter(e => e.id === n.id);
      assert.equal(di(ev, 'chiusa')[0].serie, i);
      tolti.push(Math.max(...colpi.map(e => e.valore)) / n.pvMax);
      vicini(tolti.at(-1), parte * Math.min(i, massimo), 0.001, `${n.tipo} ${i}`);
      assert.equal(detto, Math.round(parte * Math.min(i, massimo) * 100));
      roundDopo(s);
      assert.equal(s.apertura.serie, i, 'di fila');
    }
    assert.ok(tolti[1] > tolti[0]);
  }
});
test('il premio non finisce da solo la barra: a chi comanda resta sempre qualcosa', () => {
  const s = davanti('lui'), n = capo(s);
  const [k] = trovaMossa(s, 'lui', 'leggera');
  n.barra = 3; n.scudo = 0; s.apertura.serie = 5;
  apri(s, n, 'leggera'); tocca(s, 'lui');
  n.pv = R.dannoPrevisto(s, k, n) * 4;      // regge il colpo anche se è critico, ma non il premio intero
  assert.ok(n.pv < n.pvMax * ENTITA.regola.premio.parte * ENTITA.regola.massimo);
  usa(s, k, n);
  assert.equal(n.pv, 1);
});
test('chi manca, dopo una mossa finita, salta la sua, e la riprende da dov\'era', () => {
  for (const guida of GUIDE) {
    const s = davanti(guida), n = capo(s), c = corrotto(s), giro = c.turni;
    apri(s, n, 'leggera'); tocca(s, guida);
    usa(s, trovaMossa(s, guida, 'leggera')[0], n);
    assert.equal(c.salta, 1);
    assert.equal(R.previsioni(s)[c.id].tipo, 'ozia');
    ferma(s);
    c.attesa = 1;
    const vite = s.eroi.map(e => e.pv);
    R.avanza(s);
    assert.deepEqual(s.eroi.map(e => e.pv), vite, 'non fa male a nessuno');
    assert.deepEqual([c.salta, c.turni], [0, giro]);
  }
});

// --- Lasciata lì ---
const lascia = (s, guida) => { apri(s, capo(s), 'leggera'); tocca(s, guida); s.apertura.turno = true; s.fase = 'avanza'; return roundDopo(s); };
test('lasciata lì: i nemici fanno più male, si somma fino al tetto, e finirne una azzera', () => {
  for (const [piano, n0] of [[3, GUARDIANA], [5, ENTITA]]) for (const guida of GUIDE) {
    const s = davanti(guida, piano), n = capo(s), { cresce, tetto } = n0.regola;
    s.apertura.serie = 2;
    for (let i = 1; i <= tetto + 2; i++) {
      const [e] = di(lascia(s, guida), 'lasciata'), quanti = Math.min(i, tetto);
      assert.deepEqual([e.errori, e.percento, s.apertura.serie], [quanti, Math.round(cresce * quanti * 100), 0]);
      assert.equal(R.regolaApertura(s).percento, e.percento);
      assert.equal(s.apertura.grazia, i === 1, 'solo la prima');
      s.apertura.grazia = false;
    }
    apri(s, n, 'leggera'); tocca(s, guida);
    usa(s, trovaMossa(s, guida, 'leggera')[0], n);
    assert.deepEqual([s.apertura.errori, s.apertura.serie, R.regolaApertura(s).percento], [0, 1, 0]);
  }
});
test('la penale vale davvero nei colpi, per chi comanda e per chi gli sta intorno, e quello che si legge è quello che arriva', () => {
  for (const guida of GUIDE) {
    const base = davanti(guida), { cresce, tetto } = ENTITA.regola;
    for (const e of base.eroi) Object.assign(e, { scudo: 0, guardia: 0, provoca: 0, protetto: 0, granito: 0, pv: e.pvMax, pvMax: e.pvMax });
    for (const chi of [capo, corrotto]) {
      const danno = errori => { const s = copia(base), n = chi(s); s.apertura.errori = errori; n.turni = 0; n.salta = 0; n.inCarica = false; ferma(s); n.attesa = 1; for (const e of s.eroi) { e.pvMax *= 50; e.pv = e.pvMax; } return R.previsioni(s)[n.id].colpi[0].danno; };
      for (let i = 1; i <= tetto; i++) vicini(danno(i) / danno(0), 1 + cresce * i, 0.01, `${guida} ${chi.name} ${i}`);
    }
  }
});
test('chi la ignora può ancora vincere di forza: nessun colpo viene azzerato', () => {
  for (const guida of GUIDE) {
    const base = davanti(guida), pulita = copia(base), sporca = copia(base);
    for (const s of [pulita, sporca]) apri(s, corrotto(s), 'forte');
    Object.assign(sporca.apertura, { errori: ENTITA.regola.tetto, lasciate: 9 });
    for (const id of base.eroi.map(e => e.id)) for (const s of [pulita, sporca]) {
      const c = copia(s);
      tocca(c, id);
      for (const k of R.mosseEroe(eroe(c, id)).filter(x => DATI.skill[x].molt && !R.blocco(c, x))) for (const n of R.bersagliValidi(c, k).filter(x => x.lato === 'nemici')) assert.ok(R.dannoPrevisto(c, k, n) > 0, `${id} ${k}`);
    }
    tocca(pulita, guida); tocca(sporca, guida);
    const [k] = trovaMossa(pulita, guida, 'leggera');
    assert.equal(R.dannoPrevisto(pulita, k, capo(pulita)), R.dannoPrevisto(sporca, k, capo(sporca)), 'la penale non tocca i colpi della squadra');
  }
});
test('dopo la prima lasciata lì per un round non cade nessuno; dopo la seconda sì', () => {
  for (const guida of GUIDE) for (const piano of [3, 5]) {
    const s = davanti(guida, piano), n = capo(s), colpisce = s => {
      const x = capo(s);
      ferma(s);
      for (const e of s.eroi) Object.assign(e, { pv: 1, scudo: 0, guardia: 0, provoca: 0, protetto: 0, granito: 0 });
      x.turni = DATI.nemici[x.tipo].atti[0].findIndex(a => DATI.azioniNemici[a].tutti); x.barra = 1; x.attesa = 1; x.salta = 0;
      const previste = R.previsioni(s)[x.id].colpi;
      R.avanza(s);
      if (s.fase === 'parata') R.risolviParata(s, 'fallita');
      return previste;
    };
    lascia(s, guida);
    assert.ok(s.apertura.grazia);
    const dopo = copia(s);
    assert.ok(colpisce(s).every(c => !c.cade), 'si legge anche prima');
    assert.ok(s.eroi.every(e => e.pv >= 1));
    lascia(dopo, guida);
    assert.ok(!dopo.apertura.grazia && n);
    assert.ok(colpisce(dopo).some(c => c.cade));
    assert.ok(dopo.eroi.some(e => e.pv <= 0));
  }
});
test('se non la si poteva finire sfuma, e non è un errore', () => {
  for (const guida of GUIDE) {
    // la guida non ha avuto un turno
    let s = davanti(guida); apri(s, capo(s), 'leggera');
    let ev = roundDopo(s);
    assert.deepEqual([di(ev, 'sfuma').length, di(ev, 'lasciata').length, s.apertura.errori, s.apertura.lasciate], [1, 0, 0, 0]);
    // il nemico è caduto prima
    s = davanti(guida); apri(s, corrotto(s), 'leggera'); tocca(s, guida); s.apertura.turno = true; Object.assign(corrotto(s), { pv: 0, ginocchio: 2 });
    ev = roundDopo(s);
    assert.deepEqual([di(ev, 'sfuma').length, s.apertura.errori], [1, 0]);
    // costava punti, e nessuno poteva lasciarne
    s = davanti(guida); apri(s, capo(s), 'forte'); s.punti = 0; tocca(s, guida);
    assert.equal(s.apertura.turno, false);
    s.fase = 'avanza';
    assert.equal(di(roundDopo(s), 'lasciata').length, 0);
    // ma se un compagno ha agito prima, quei punti si potevano tenere
    s = davanti(guida); apri(s, capo(s), 'forte'); s.punti = 0; tocca(s, 'pietra'); s.fase = 'avanza'; tocca(s, guida);
    assert.equal(s.apertura.turno, true);
    s.fase = 'avanza';
    assert.equal(di(roundDopo(s), 'lasciata').length, 1);
  }
});

// --- Chi manca ---
test('a zero vita chi manca va in ginocchio per due round, poi si rialza con metà vita', () => {
  for (const guida of GUIDE) {
    const s = davanti(guida), c = corrotto(s), k = trovaMossa(s, guida, 'leggera')[0];
    apri(s, capo(s), 'forte'); tocca(s, guida); c.pv = 1; c.scudo = 0;
    const ev = usa(s, k, c), [g] = di(ev, 'inginocchia');
    assert.deepEqual([g.id, g.turni, c.pv, c.ginocchio], [c.id, 2, 0, 2]);
    assert.equal(di(ev, 'morte').length, 0); assert.ok(R.inCorso(s) && s.piano === 5);
    tocca(s, guida);
    assert.ok(!R.bersagliValidi(s, k).includes(c), 'in ginocchio non lo si colpisce'); assert.equal(R.previsioni(s)[c.id], undefined);
    s.fase = 'avanza';
    let e = roundDopo(s);
    assert.deepEqual([c.ginocchio, c.pv, di(e, 'siRialza').length], [1, 0, 0]);
    assert.equal(di(e, 'apertura').length, 1, 'chi sta in ginocchio non porta via la mossa');
    assert.notEqual(s.apertura.bersaglio, c.id);
    e = roundDopo(s);
    assert.deepEqual([c.ginocchio, c.pv, di(e, 'siRialza')[0]?.id], [0, Math.round(c.pvMax * DATI.nemici[c.tipo].torna), c.id]);
  }
});
test('all\'ultima barra dell\'Entità spezza la catena, in piedi o in ginocchio, e a ogni round la colpisce', () => {
  for (const guida of GUIDE) for (const giù of [false, true]) {
    const s = davanti(guida), n = capo(s), c = corrotto(s), { parte, piu } = ENTITA.regola.aiuto;
    if (giù) Object.assign(c, { pv: 0, ginocchio: 2 });
    n.barra = 2; n.pv = 1; n.scudo = 0;
    apri(s, c, 'forte'); tocca(s, guida);
    const ev = usa(s, trovaMossa(s, guida, 'leggera')[0], n);
    assert.deepEqual([n.barra, di(ev, 'spezza')[0]?.id, c.libero, c.ginocchio, c.pv], [3, c.id, 1, 0, 0]);
    assert.ok(R.vivi(s.nemici).every(x => x !== c));
    const aiuto = fatta => { n.pv = n.pvMax; Object.assign(s.apertura, { fatta }); return di(roundDopo(s), 'aiuto')[0]; };
    const poco = aiuto(false), tanto = aiuto(true);
    assert.deepEqual([poco.da, poco.id], [c.id, n.id]);
    vicini(poco.valore, n.pvMax * parte, 1); vicini(tanto.valore, n.pvMax * parte * (1 + piu), 1);
    n.pv = 5; const resta = di(roundDopo(s), 'aiuto')[0];
    assert.ok(n.pv >= 1 && (!resta || resta.valore < 5), 'l\'ultimo colpo resta alla squadra');
    n.pv = 1; apri(s, n, 'leggera'); tocca(s, guida);
    usa(s, trovaMossa(s, guida, 'leggera')[0], n);
    assert.equal(s.fase, 'vittoria', 'caduta l\'Entità è finita');
  }
});
test('più avanti va, più l\'Entità colpisce forte', () => {
  const { forze } = ENTITA.regola;
  assert.equal(forze.length, ENTITA.barre); assert.ok(forze.every((x, i) => !i || x > forze[i - 1]));
});
test('la Guardarobiera la fa provare in piccolo: numeri più bassi, e nessuno da liberare', () => {
  const a = GUARDIANA.regola, b = ENTITA.regola;
  for (const k of ['cresce', 'tetto', 'uguali']) assert.ok(a[k] < b[k], k);
  assert.ok(a.premio.parte < b.premio.parte && a.cresce * a.tetto < b.cresce * b.tetto);
  for (const guida of GUIDE) { const s = davanti(guida, 3); assert.equal(corrotto(s), undefined); assert.equal(s.apertura.da, capo(s).id); }
});

// --- I buff di qui ---
test('i buff del Mezzanino escono solo qui, e fanno quello che dicono', () => {
  const suoi = Object.keys(DATI.buff).filter(id => DATI.buff[id].regione === ZONA);
  assert.deepEqual(suoi.sort(), ['aMemoria', 'puntoFermo', 'senzaRicevuta', 'tiReggoIo']);
  const finita = (buff, prepara = () => {}) => { const s = davanti('lui'); s.buff = buff; s.punti = 2; prepara(s); apri(s, capo(s), 'leggera'); tocca(s, 'lui'); const k = trovaMossa(s, 'lui', 'leggera')[0], danno = R.dannoPrevisto(s, k, capo(s)); usa(s, k, capo(s)); return { s, danno }; };
  const senza = finita([]);
  assert.equal(finita(['aMemoria']).s.punti - senza.s.punti, DATI.buff.aMemoria.punti);
  const ferita = s => { for (const e of s.eroi) e.pv = Math.round(e.pvMax * 0.5); }, cura = finita(['tiReggoIo'], ferita).s, no = finita([], ferita).s;
  for (const e of cura.eroi) vicini(e.pv - eroe(no, e.id).pv, e.pvMax * DATI.buff.tiReggoIo.parte * (1 + e.cureRicevute), 2, e.id);
  vicini(finita(['puntoFermo']).danno / senza.danno, (1 + ENTITA.regola.colpo + DATI.buff.puntoFermo.bonus) / (1 + ENTITA.regola.colpo), 0.01);
  const s = davanti('lui'); s.buff = ['senzaRicevuta'];
  assert.equal(di(lascia(s, 'lui'), 'lasciata')[0].percento, Math.round(ENTITA.regola.cresce * DATI.buff.senzaRicevuta.molt * 1000) / 10);
});

// --- Auto ---
test('Auto finisce la mossa quando può, con John e con Jane, e tiene un punto quando serve', () => {
  for (const guida of GUIDE) for (const piano of [3, 5]) {
    let finite = 0, contano = 0;
    for (let seme = 1; seme <= 3; seme++) {
      const s = davanti(guida, piano, seme);
      for (let i = 0; i < 600 && R.inCorso(s) && s.piano === piano && s.tempo < 1200; i++) { sana(s); for (const e of passo(s)) { if (e.tipo === 'chiusa') { finite++; contano++; } if (e.tipo === 'lasciata') contano++; } }
    }
    assert.ok(contano >= 10 && finite / contano > 0.8, `${guida} ${piano}: ${finite} su ${contano}`);
  }
  for (const guida of GUIDE) for (const come of ['forte', 'leggera']) { const s = davanti(guida); apri(s, capo(s), come); tocca(s, guida); const m = R.sceltaAutomatica(s); assert.ok(R.finisce(s, m.skill, s.nemici.find(n => n.id === m.bersaglio)), `${guida} ${come}`); }
});

// --- Fine e salvataggio ---
test('battuta l\'Entità chi mancava torna, e Casa si apre', () => {
  for (const guida of GUIDE) {
    const p = progressi(guida), s = R.iniziaRun(p, 4, false, ZONA);
    assert.ok(!R.regioneAperta(p, 'casa'));
    for (let i = 0; i < 20000 && R.inCorso(s); i++) { sana(s); for (const n of s.nemici) Object.assign(n, { pv: Math.min(n.pv, 5), scudo: 0 }); passo(s); }
    assert.equal(s.fase, 'vittoria');
    assert.deepEqual([s.vinti.guardarobiera, s.vinti.entita].map(Boolean), [true, true]);
    R.incassa(p, s);
    assert.deepEqual([p.rapito, p.completate[ZONA] > 0, R.regioneAperta(p, 'casa')], [null, true, true]);
  }
});
const salvaELeggi = (p, s) => R.leggiSalvataggio(R.scriviSalvataggio(p, {}, s));
test('a metà scontro si salva e si riprende uguale, con John e con Jane, e da lì va avanti allo stesso modo', () => {
  for (const guida of GUIDE) for (const piano of [1, 3, 5]) for (const come of ['aperta', 'finita', 'lasciata', ...(piano === 5 ? ['ginocchio', 'libero'] : [])]) {
    if (piano === 1 && come !== 'aperta') continue;
    const p = progressi(guida), s = davanti(guida, piano), dove = `${guida} ${piano} ${come}`;
    s.prove = p.prove;
    if (come === 'finita') { apri(s, capo(s), 'leggera'); tocca(s, guida); usa(s, trovaMossa(s, guida, 'leggera')[0], capo(s)); }
    if (come === 'lasciata') lascia(s, guida);
    if (come === 'ginocchio') { tocca(s, guida); corrotto(s).pv = 1; corrotto(s).scudo = 0; apri(s, capo(s), 'forte'); usa(s, trovaMossa(s, guida, 'leggera')[0], corrotto(s)); assert.equal(corrotto(s).ginocchio, 2); }
    if (come === 'libero') { capo(s).barra = 2; capo(s).pv = 1; tocca(s, guida); usa(s, trovaMossa(s, guida, 'leggera')[0], capo(s)); assert.equal(corrotto(s).libero, 1); }
    s.fase = 'avanza';
    const letto = salvaELeggi(p, s);
    assert.ok(letto?.run, dove);
    assert.equal(letto.progressi.rapito, altra(guida));
    assert.deepEqual([letto.run.apertura, letto.run.corrotto, letto.run.nemici], [s.apertura, s.corrotto, copia(s.nemici)], dove);
    const [a, b] = [s, letto.run].map(x => { const ev = []; for (let i = 0; i < 25 && R.inCorso(x); i++) ev.push(...(passo(x) || [])); return copia(ev); });
    assert.deepEqual(b, a, dove);
  }
});
test('una mossa aperta truccata non si riprende, ma i progressi restano', () => {
  const guasti = { senza: s => { s.apertura = null; }, bersaglio: s => { s.apertura.bersaglio = 'nessuno'; }, come: s => { s.apertura.come = 'a caso'; }, troppiErrori: s => { s.apertura.errori = ENTITA.regola.tetto + 1; s.apertura.lasciate = 9; }, erroriInventati: s => { s.apertura.errori = 1; s.apertura.lasciate = 0; }, serie: s => { s.apertura.serie = -1; }, fino: s => { s.apertura.fino = 'mai'; },
    altroCorrotto: s => { s.corrotto = 'lui'; }, nessunCorrotto: s => { s.corrotto = null; }, ginocchio: s => { corrotto(s).ginocchio = 9; corrotto(s).pv = 0; }, inPiediInGinocchio: s => { corrotto(s).ginocchio = 1; } };
  for (const [nome, guasta] of Object.entries(guasti)) {
    const p = progressi('lui'), s = davanti('lui');
    s.prove = p.prove; guasta(s);
    const letto = salvaELeggi(p, s);
    assert.ok(letto, nome); assert.equal(letto.run, null, nome); assert.equal(letto.progressi.rapito, 'lei');
  }
});

// --- Testi ---
test('nomi, mosse, buff e regola in tutte e due le lingue, senza segnaposti e senza dire troppo', () => {
  const forma = v => (v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, forma(v[k])])) : typeof v), nemici = [...new Set(Z.piani.flatMap(p => (p.gruppi || []).flatMap(g => g.nemici)))], mosse = [...new Set(nemici.flatMap(id => [DATI.nemici[id].schema, ...(DATI.nemici[id].atti || [])].flat()))].filter(a => a !== 'carica');
  assert.deepEqual(forma(TESTI.en.aperture), forma(TESTI.it.aperture));
  for (const lingua of lingue) {
    const T = TESTI[lingua], tutti = [...nemici.map(id => T.nemici[id].nome), ...mosse.map(a => T.azioniNemici[a]), ...Object.values(T.aperture), T.regioni[ZONA].nome, T.regioni[ZONA].testo].concat(['aMemoria', 'tiReggoIo', 'puntoFermo', 'senzaRicevuta'].flatMap(id => [T.buff[id].nome, T.buff[id].testo]));
    for (const x of tutti) { assert.equal(typeof x, 'string'); assert.ok(x.length); assert.doesNotMatch(x, /undefined|NaN|\bmonet|\bcoin|\bdesider|\bwish|\bpatto\b|\bpact\b|[—–]/i, x); }
    const s = davanti('lui'), r = R.regolaApertura(s), detto = traduci(lingua, 'aperture.testo', { ...r, chi: 'John', capo: 'X' });
    assert.doesNotMatch(detto, /[{}]|undefined/);
    for (const n of [r.colpo, r.premio, r.massimo, r.costa, r.tetto]) assert.ok(detto.includes(String(n)), `${lingua}: ${detto}`);
  }
});
