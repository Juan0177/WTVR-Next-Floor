// Bilanciamento della seconda squadra: node prove/simula-gilda.js [run per caso, predefinito 100] [regioni separate da virgole, predefinite tutte dalla Fucina] [squadra, predefinita tutta la gilda]
// La confronta con la squadra della storia nello stesso momento: livelli e gear di chi ha appena finito quella regione, senza skill tree, tempra e tratti per nessuno.
// "alberi" è la gilda con tutto il suo skill tree, "grandi" con i soli nodi che cambiano le mosse.
// Per ogni riga: guardiano e boss battuti (vinti / iniziati), run finite, round contro il boss, reazioni a scontro e che parte del danno fanno, chi è in piedi alla fine.
const { gildaCresciuta } = require('./carica'), { compraSala } = require('./simula-sala'), { DATI, creaRegole } = require('./carica')({ animali: true });
const R = creaRegole(DATI), [quante = 100, regioni = 'fucina,arena,castello,osservatorio,teatro', squadra] = process.argv.slice(2), idRegioni = Object.keys(DATI.regioni);
const r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

// Chi ha appena finito quella regione: tutto il gear e tutte le ulti condivise che si comprano e i livelli più alti. Nella storia i compagni che ci stanno, nell'ordine in cui si uniscono
function progressi(regione, ids) {
  const p = R.nuoviProgressi(), fatte = idRegioni.slice(0, idRegioni.indexOf(regione) + 1);
  for (const id of fatte) p.completate[id] = 1;
  for (const id of Object.keys(p.gear)) p.gear[id] = DATI.gear[id].iniziale ? DATI.gear[id].livelli.filter(l => !l.dopo || p.completate[l.dopo]).length : 0;
  const livello = Math.max(...fatte.map(id => DATI.regioni[id].livelloMassimo || 1));
  for (const id of Object.keys(p.livelli)) { p.livelli[id] = livello; for (const k of DATI.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(livello); }
  if (!ids.length) {
    p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo && fatte.some(f => DATI.regioni[f].capo === DATI.personaggi[id].arrivo));
    for (const id of p.reclute) R.scegliRecluta(p, id);
  } else { p.gilda = []; gildaCresciuta(R, p, ids); for (const id of ids) p.tempra[id] = 0; }
  return compraSala(R, p);   // i nodi li sceglie chi chiama
}
function mossaACaso(s) {
  const { skill } = DATI.gilda.personaggi[s.attore] || DATI.personaggi[s.attore], id = scegli(skill.filter(k => !R.blocco(s, k)));
  return { skill: id, bersaglio: scegli(R.bersagliValidi(s, id)).id };
}
function gioca(regione, ids, caso, nodi, proprie = {}, pezzi = []) {   // proprie: le ulti scelte. pezzi: il gear da indossare al posto di quello iniziale
  const p = Object.assign(progressi(regione, ids), { nodi, proprie });
  for (const g of pezzi) { p.gear[g] = R.livelloMassimo(Object.assign(p, { gilda: p.gilda || [] }), g); if (!R.equipaggia(p, g)) throw new Error('non si indossa: ' + g); }
  const seme = Math.floor(r() * 1e9), s = ids.length ? R.iniziaGilda(p, seme, regione, ids) : R.iniziaRun(p, seme, false, regione);
  const piani = DATI.regioni[regione].piani, tot = { guardiano: [0, 0], boss: [0, 0], scontri: 0, reazioni: 0, danno: 0, daReazioni: 0, round: 0, inPiedi: 0 }, conta = ev => {
    for (const e of ev || []) {
      if (e.tipo === 'reazione') tot.reazioni++;
      if (e.tipo === 'danno' && !s.eroi.some(x => x.id === e.id)) { tot.danno += e.valore; if (e.reazione) tot.daReazioni += e.valore; }
    }
  };
  let piano = 0, primaDelBoss = 0;
  while (R.inCorso(s)) {
    if (s.piano !== piano && ['avanza', 'azione'].includes(s.fase)) {
      piano = s.piano; tot.scontri++; primaDelBoss = s.roundPrecedenti;
      if (piani[piano - 1].raro) tot.guardiano[1]++;
      if (piano === piani.length) tot.boss[1]++;
    }
    const u = ['avanza', 'azione'].includes(s.fase) && r() >= caso && R.ultiAutomatica(s);
    if (u) conta(R.lanciaUlti(s, u.ulti, u.bersaglio));
    else if (s.fase === 'avanza') conta(R.avanza(s));
    else if (s.fase === 'azione') { const m = r() < caso ? mossaACaso(s) : R.sceltaAutomatica(s); conta(R.esegui(s, m.skill, m.bersaglio)); }
    else if (s.fase === 'parata') conta(R.risolviParata(s, R.parataAutomatica(s).esito));
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else premio(R, s, scegli(s.offerta));
    if (s.fase === 'buff' && piani[s.piano - 1].raro) tot.guardiano[0] = 1;
    if (s.fase === 'vittoria') tot.boss[0] = 1;
  }
  if (tot.boss[0]) tot.round = s.roundPrecedenti - primaDelBoss;
  tot.inPiedi = R.vivi(s.eroi).length / s.eroi.length * tot.boss[0];
  return tot;
}
module.exports = { gioca };
if (require.main !== module) return;
const grandi = Object.keys(DATI.gilda.nodi).filter(id => !DATI.gilda.nodi[id].piccolo), parte = (a, b) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
const ids = squadra ? squadra.split(',') : require('./carica').seiGilda(DATI);
const premio = require('./premio');
for (const regione of regioni.split(',')) for (const [chi, eroi, nodi] of [['storia', [], []], ['gilda', ids, []], ['grandi', ids, grandi], ['alberi', ids, Object.keys(DATI.gilda.nodi)]]) for (const [giocatore, caso] of [['medio', 0.5], ['auto', 0]]) {
  const t = { guardiano: [0, 0], boss: [0, 0], scontri: 0, reazioni: 0, danno: 0, daReazioni: 0, round: 0, inPiedi: 0 };
  for (let i = 0; i < Number(quante); i++) for (const [k, v] of Object.entries(gioca(regione, eroi, caso, nodi))) if (Array.isArray(v)) v.forEach((x, j) => { t[k][j] += x; }); else t[k] += v;
  console.log(`${regione.padEnd(13)}${chi.padEnd(8)}${giocatore.padEnd(7)}guardiano ${parte(...t.guardiano)}  boss ${parte(...t.boss)}  run ${parte(t.boss[0], quante)}  round ${t.boss[0] ? (t.round / t.boss[0]).toFixed(1) : '-'}  in piedi ${parte(t.inPiedi, t.boss[0])}` + (eroi.length ? `  reazioni a scontro ${(t.reazioni / t.scontri).toFixed(1)}  del danno ${parte(t.daReazioni, t.danno)}` : ''));
}
