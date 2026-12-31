// Le lezioni del piano terra: si giocano tutte dall'inizio alla fine seguendo i loro passi, e i testi ci sono e ci stanno
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { DATI, TESTI, creaRegole, traduci } = require('./carica')(), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
for (const f of ['testi.js', 'testi-scuola.js']) new Function('TESTI', leggi(f))(TESTI);
const R = creaRegole(DATI), D = R.dati, { lezioni } = DATI.scuola;
const larghe = Object.fromEntries(JSON.parse(leggi('lib/carattere.json'))), larga = t => [...t].reduce((n, l) => n + (larghe[l.charCodeAt(0)] ?? larghe[l] ?? 0), 0);
const tutto = () => { const p = R.nuoviProgressi(); for (const id in p.completate) p.completate[id] = 1; p.reclute = Object.keys(D.personaggi).filter(id => D.personaggi[id].arrivo); return p; };   // chi ha finito ogni zona e ha tutti i compagni: tutte le lezioni sono aperte
// Una mossa a caso ma sensata, tra quelle permesse
const daFare = s => {
  const { fai } = R.passoLezione(s) || {}, chiesta = fai?.find(id => (D.ulti[id] ? R.bloccoUlti(s, id) : R.blocco(s, id)) === null), auto = R.sceltaAutomatica(s);
  const id = chiesta || auto.skill, validi = R.bersagliValidi(s, id);
  return { id, chiesta: !!chiesta, su: (validi.find(u => u.id === auto.bersaglio) || validi[0])?.id };
};
// Gioca una lezione. Restituisce quanti passi si sono visti e, dei passi "fai", quanti turni si è dovuto aspettare
function gioca(id, seme) {
  const s = R.iniziaLezione(tutto(), id, seme), attese = {}, segui = ev => { assert.ok(ev, `${id}, passo ${s.scuola.passo}: la mossa non è permessa`); R.seguiLezione(s, ev); };
  assert.ok(s, id + ' non comincia');
  for (let giri = 0; s.fase !== 'uscita'; giri++) {
    assert.ok(giri < 400, `${id} non va oltre il passo ${s.scuola.passo}`);
    assert.ok(s.eroi.every(e => e.pv > 0 || e.panca), `${id}: qualcuno è caduto`);
    const passo = R.passoLezione(s);
    if (passo?.leggi && ['avanza', 'azione'].includes(s.fase)) { R.avantiLezione(s); continue; }
    if (s.fase === 'parata') { segui(R.risolviParata(s, 'perfetta')); continue; }
    const ulti = passo?.fai?.find(x => D.ulti[x] && !R.bloccoUlti(s, x));
    if (ulti) { segui(R.lanciaUlti(s, ulti, R.bersagliValidi(s, ulti)[0]?.id)); continue; }
    if (s.fase === 'avanza') { segui(R.avanza(s)); continue; }
    assert.equal(s.fase, 'azione', id);
    const { id: mossa, chiesta, su } = daFare(s);
    if (passo?.fai && !chiesta) assert.ok(!passo.fai.some(x => D.skill[x] && R.blocco(s, x) === 'punti'), `${id}, passo ${s.scuola.passo}: ${s.attore} non ha i punti per ${passo.fai}`);
    if (passo?.fai && !chiesta) attese[s.scuola.passo] = (attese[s.scuola.passo] || 0) + 1;
    segui(D.ulti[mossa] ? R.lanciaUlti(s, mossa, su) : R.esegui(s, mossa, su));
  }
  return { s, attese };
}
for (const [id, l] of Object.entries(lezioni)) {
  test(`lezione ${id}: si arriva in fondo`, () => {
    const { s, attese } = gioca(id);
    assert.ok(s.scuola.passo >= l.passi.length - 1, 'finita prima di aver visto tutto: ' + s.scuola.passo);
    for (const [i, n] of Object.entries(attese)) assert.ok(n <= 3, `passo ${i}: si aspettano ${n} turni prima di poterlo fare`);
  });
  test(`lezione ${id}: i dati`, () => {
    assert.ok(DATI.regioni[l.regione] && (!l.dopo || DATI.regioni[l.dopo]) && l.nemici.every(t => D.nemici[t]) && l.squadra.every(e => D.personaggi[e]));
    for (const p of l.passi) {
      assert.equal(['leggi', 'fai', 'finche', 'libero'].filter(k => p[k]).length, 1, JSON.stringify(p));
      for (const x of [...(p.fai || []), ...(p.solo || [])]) assert.ok(D.skill[x] || D.ulti[x], x);
      for (const m of [p.mostra || []].flat()) assert.match(m, /^(punti|intesa|turni|messaggio|mosse|favore|leggi|menu|(mossa|ulti|scheda|eroe|nemico|intenzione|stati):\w+)$/);
    }
  });
  for (const lingua of ['en', 'it']) test(`lezione ${id}: i testi, ${lingua}`, () => {
    const T = TESTI[lingua].grafica.scuola.lezioni[id];
    assert.ok(T?.nome && T.cosa);
    assert.equal(T.passi.length, l.passi.length, 'un testo per passo');
    const nomi = Object.fromEntries(Object.keys(D.personaggi).map(e => [e, (TESTI[lingua].personaggi[e] || TESTI[lingua].gilda.personaggi[e]).nome]));
    T.passi.forEach((t, i) => {
      const testo = t.replace(/\{(\w+)\}/g, (_, k) => nomi[k] ?? '100'), righe = ['']; 
      for (const p of testo.split(' ')) { const prova = righe.at(-1) ? righe.at(-1) + ' ' + p : p; if (larga(prova) > 288 && righe.at(-1)) righe.push(p); else righe[righe.length - 1] = prova; }
      assert.ok(righe.length <= 4, `passo ${i}: ${righe.length} righe`);
      assert.doesNotMatch(t, /[—→]|\btocca (il|la|lo|i|un)\b|\bTap\b/i);
    });
  });
}
test('quello che non è una lezione non cambia', () => {
  const s = R.nuovaRun(3);
  assert.equal(R.passoLezione(s), null);
  assert.equal(R.seguiLezione(s, [{ tipo: 'azione' }]), false);
  assert.equal(R.iniziaLezione(R.nuoviProgressi(), 'nessuna'), null);
});
test('una lezione non si salva e non dà niente', () => {
  const p = tutto(), prima = JSON.stringify(p), { s } = gioca('basi');
  R.incassa(p, s);
  assert.equal(JSON.stringify(p), prima);
  assert.equal(JSON.parse(R.scriviSalvataggio(p, {}, R.iniziaLezione(p, 'basi'))).run, null);
});
