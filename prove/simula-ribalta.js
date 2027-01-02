// Quanto sono difficili le tre aree di Ribalta: node prove/simula-ribalta.js [run per caso, predefinito 100] [aree separate da virgole] [giocatori separati da virgole]
// Si gioca da soli con la gilda che cresce un'area alla volta, senza sede. "tutto": livelli, gear, nodi e tempra che si aprono in quel momento. "metà": metà livelli e metà nodi, e il gear un livello sotto.
// bravo sbaglia una mossa su dieci, attento una su quattro, medio una su due. "ignora" è attento, ma sceglie senza vedere la regola: il tabellone, il circuito e chi regge il soffitto.
// "regola" è attento sul solo scontro con il boss, a squadra intera, e "nonregola" è lo stesso ignorando la regola: sono i due numeri su cui è tarato il boss.
const gioco = require('./carica')({ animali: true }), premio = require('./premio'), R = gioco.creaRegole(gioco.DATI), DATI = R.dati;
const r = Math.random, scegli = l => l[Math.floor(r() * l.length)], idRegioni = Object.keys(DATI.regioni), AREE = idRegioni.filter(R.rovescia);
const SBAGLI = { perfetto: 0, bravo: 0.1, attento: 0.25, medio: 0.5, ignora: 0.25, regola: 0.25, nonregola: 0.25, perfettaregola: 0, perfettanonregola: 0 };

// TARA="stazione=vita,danno,vita guardiano,danno guardiano,vita boss,danno boss": prova altri moltiplicatori prima di scriverli nei DATI
for (const x of (process.env.TARA || '').split(' ').filter(Boolean)) {
  const [id, k] = x.split('='), [v, d, gv, gd, bv, bd] = k.split(',').map(Number), { piani } = DATI.regioni[id];
  piani.forEach((p, i) => { if (p.torre) { const [a, b] = i === piani.length - 1 ? [bv, bd] : p.raro ? [gv, gd] : [v, d]; p.torre.vita *= a; p.torre.danno *= b; } });
}
// SEDE=ora: chi aveva già la gilda nel borgo e arriva a Ribalta dopo, con tutto quello che c'è finito il Tribunale. SEDE=fine: lo stesso finito il Pozzo, in quattro. SEDE=dopo: chi rigioca l'area appena finita. Qui i nemici seguono la squadra
function conSede(area) {
  const p = R.nuoviProgressi(), { SEDE } = process.env, fatte = idRegioni.filter(id => !R.rovescia(id) && idRegioni.indexOf(id) <= idRegioni.indexOf(SEDE === 'fine' ? 'pozzo' : 'tribunale'));
  for (const id of fatte) p.completate[id] = 1;
  for (const id of AREE.slice(0, AREE.indexOf(area))) p.completate[id] = 1;
  require('./carica').gildaCresciuta(R, Object.assign(p, { livelli: Object.fromEntries(Object.keys(p.livelli).map(id => [id, R.massimoEroi(p)])) }), require('./carica').seiGilda(gioco.DATI).slice(0, SEDE === 'fine' ? 4 : 6));
  p.nodi.push(...Object.keys(DATI.nodi).filter(n => p.gilda.includes(DATI.nodi[n].ramo) && R.nodoAperto(p, n)));
  return p;
}
function progressi(area, parte) {
  if (['ora', 'fine'].includes(process.env.SEDE)) return conSede(area);
  const p = R.nuoviProgressi();
  for (const id of idRegioni.slice(0, idRegioni.indexOf(DATI.gilda.arrivo) + 1)) p.completate[id] = 1;
  R.arrivaARibalta(p);
  for (const id of AREE.slice(0, AREE.indexOf(area))) { p.completate[id] = 1; R.raggiungono(p); }
  for (const id of p.gilda) {
    p.livelli[id] = Math.max(1, Math.round(R.massimoEroi(p, id) * parte)); p.esperienza[id] = 0;
    for (const k of DATI.personaggi[id].skill) p.livelliSkill[k] = R.massimoSkill(p.livelli[id]);
    for (const g of Object.keys(DATI.gear).filter(g => DATI.gear[g].per === id && DATI.gear[g].iniziale)) { p.gear[g] = Math.max(1, R.livelloMassimo(p, g) - (parte < 1)); p.equip[id] = { ...p.equip[id], [DATI.gear[g].slot]: g }; }
    const nodi = Object.keys(DATI.nodi).filter(n => DATI.nodi[n].ramo === id && R.nodoAperto(p, n)).sort((a, b) => DATI.nodi[a].costo - DATI.nodi[b].costo);
    p.nodi.push(...nodi.slice(0, Math.round(nodi.length * parte)));
    if (p.completate[DATI.forgia.dopo] > 0 && R.entroGrado(p, id, DATI.forgia.dopo)) p.tempra[id] = Math.round(DATI.forgia.livelli.length * parte);
  }
  if (process.env.SEDE === 'dopo') p.completate[area] = 1;
  return p;
}
function mossaACaso(s) {
  const { skill } = DATI.personaggi[s.attore], id = scegli(skill.filter(k => !R.blocco(s, k)));
  return { skill: id, bersaglio: scegli(R.bersagliValidi(s, id)).id };
}
// Lo stesso scontro visto da chi non guarda la regola
const cieco = s => ({ ...s, tabellone: null, nemici: s.nemici.map(n => { const x = { ...n }; delete x.regge; delete x.serie; return x; }) });
function gioca(area, chi, parte) {
  const p = progressi(area, parte), soloBoss = chi.endsWith('regola'), s = R.iniziaGilda(p, Math.floor(r() * 1e9), area, p.gilda), piani = DATI.regioni[area].piani, caso = SBAGLI[chi];
  const vede = (chi === 'ignora' || chi.endsWith('nonregola')) ? cieco : s => s, arrivati = new Set(), tot = { guardiano: null, boss: null, prove: 0, premi: 0, round: 0 };
  let giri = 0;
  while (R.inCorso(s) && ++giri < 20000) {
    arrivati.add(s.piano);
    if (soloBoss && s.piano < piani.length) for (const n of s.nemici) if (n.pv > 1) { n.pv = 1; n.barra = DATI.nemici[n.tipo].barre || 1; }   // gli altri piani danno solo i buff
    if (soloBoss && s.piano < piani.length) for (const e of s.eroi) e.pv = e.pvMax;
    let ev = [];
    const u = ['avanza', 'azione'].includes(s.fase) && r() >= caso && R.ultiAutomatica(vede(s));
    if (u) ev = R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'avanza') ev = R.avanza(s);
    else if (s.fase === 'azione') { const m = r() < caso ? mossaACaso(s) : R.sceltaAutomatica(vede(s)); ev = R.esegui(s, m.skill, m.bersaglio); }
    else if (s.fase === 'parata') ev = R.risolviParata(s, R.parataAutomatica(s).esito);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    else if (s.fase === 'percorso') R.scegliStrada(s, 0);
    else premio(R, s, scegli(s.offerta));
    for (const e of ev || []) if (piani[s.piano - 1].gruppi?.[0].nemici.some(n => n === DATI.regioni[area].capo)) { if (['treno', 'sassi'].includes(e.tipo) || (e.tipo === 'corrente' && e.uguale)) tot.prove++; if (e.tipo === 'premioRegola') tot.premi++; }
  }
  return { ...tot, piano: s.fase === 'vittoria' ? piani.length + 1 : Math.max(...arrivati) };
}
module.exports = { gioca, progressi, R, DATI, cieco };
if (require.main !== module) return;
const [quante = 100, aree = AREE.join(), giocatori = 'attento,ignora,bravo,medio'] = process.argv.slice(2), G = 5, per = (a, b) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
for (const area of aree.split(',')) for (const chi of giocatori.split(',')) for (const [nome, parte] of [['metà', 0.5], ['tutto', 1]]) {
  const fine = Array.from({ length: Number(quante) }, () => gioca(area, chi, parte)), a = n => fine.filter(x => x.piano >= n).length, fin = DATI.regioni[area].piani.length, m = k => (fine.filter(x => x.piano >= fin).reduce((t, x) => t + x[k], 0) / (a(fin) || 1)).toFixed(1);
  console.log(`${area.padEnd(11)}${chi.padEnd(9)}${nome.padEnd(6)} fino al guardiano ${per(a(G), fine.length)}  guardiano ${per(a(G + 1), a(G))}  6-8 ${per(a(9), a(G + 1))}  boss ${per(a(fin + 1), a(fin))}  run ${per(a(fin + 1), fine.length)}   errori ${m('prove')}  premi ${m('premi')}`);
}
