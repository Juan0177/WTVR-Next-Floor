// Bilanciamento di Casa, la zona 10: node prove/simula-casa.js [run per riga, predefinito 400] [giocatori] [casi] [scelte] [squadre]
// Giocatori: medio fa a caso metà delle mosse e dei lati, e sbaglia spesso la barra; bravo sbaglia una mossa su cinque e sceglie il lato che fa meno male adesso; perfetto guarda anche i round dopo e sbaglia poco.
// ignora: come bravo, ma non conosce la regola della Padrona: guarda la mossa scritta su un lato, non quanto è cresciuta né che cosa succede a riprenderlo o a lasciarlo troppo indietro.
// Casi: tutto ha comprato tutto quello che c'è fino al Pozzo, metà è molto più indietro. In Casa devono venire uguali: conta solo come si gioca.
// Scelte, cioè che cosa si dimentica dopo i piani 3, 5 e 8: acaso, oppure tre lettere tra C (un compagno), U (le ulti), B (i buff), R (il riposo).
// Squadre: i compagni che vengono, con un più in mezzo: con tre, clara+bruno+livia, è il gioco di adesso, in cinque con John e Jane in un turno solo; con due in quattro, ognuno con il suo turno, come prima. GUIDA=lei: il protagonista è Jane. Gli altri sono livia, brando, elio e fosca; tutte le prova tutte.
// Per ogni riga: guardiano e boss battuti (vinti / iniziati, dal piano 1), run finite, dove si cade, round contro guardiano e boss, vita persa in media in un piano normale.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true });
const premio = require('./premio');
// Per tarare senza toccare i dati: MOLT='{"padrona":[1.5,1.2]}' moltiplica vita e attacco di quei nemici
for (const [id, [vita, attacco]] of Object.entries(JSON.parse(process.env.MOLT || '{}'))) { DATI.nemici[id].vita *= vita; DATI.nemici[id].attacco *= attacco; }
// TORRE='{"vita":0.6,"danno":0.9}' prova un altro rinforzo per tutta la zona, PIANI='{"5":{"vita":0.6,"danno":0.6}}' quello di un piano solo (si moltiplicano)
if (process.env.TORRE) DATI.regioni.casa.torre = JSON.parse(process.env.TORRE);
for (const [n, torre] of Object.entries(JSON.parse(process.env.PIANI || '{}'))) DATI.regioni.casa.piani[n - 1].torre = torre;
const R = creaRegole(DATI), D = R.dati, r = Math.random, scegli = l => l[Math.floor(r() * l.length)], Z = DATI.regioni.casa, somma = (l, f) => l.reduce((t, x) => t + f(x), 0);
const MIRA = { medio: 196, bravo: 80, ignora: 80, perfetto: 53 }, CHI = { clara: 'chierica', bruno: 'pietra', livia: 'gladiatrice', brando: 'fuochista', elio: 'assassino', fosca: 'prefica', gualtiero: 'carceriere', ettore: 'cerusico', ivo: 'macellaio', zaira: 'cartomante' };
const TUTTE = Object.keys(CHI).flatMap((a, i, l) => l.slice(i + 1).map(b => [a, b])).filter(l => !(l.includes('clara') && l.includes('fosca'))).map(l => l.join('+'));
const CASO = { medio: 0.5, bravo: 0.2, ignora: 0.2, perfetto: 0 };   // quante mosse sono a caso
const COSE = { C: 'compagno', U: 'ulti', B: 'buff', R: 'riposo' };

function progressi(caso, squadra) {
  const p = R.nuoviProgressi(), idRegioni = Object.keys(DATI.regioni);
  for (const id of idRegioni.slice(0, idRegioni.indexOf('casa'))) p.completate[id] = 1;
  p.reclute = Object.keys(DATI.personaggi).filter(id => DATI.personaggi[id].arrivo || R.comprabile(id));
  const chi = squadra.split('+').map(x => CHI[x]);
  if (chi.length > 2) p.liberato = 'lei';     // tornato chi mancava si è in cinque, con John e Jane in un turno solo
  p.guida = process.env.GUIDA || p.guida;
  for (const id of chi) if (!R.scegliRecluta(p, id)) throw new Error('non entra ' + id);
  if (caso === 'metà') return p;
  const q = R.allaPari(p, 'casa');
  return Object.assign(q, { gilda: null, completate: p.completate });
}
const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function difendi(b, sbaglio) {
  let giusto = 0, vicino = Infinity;
  for (let ms = 0; ms < 5000; ms += 8) {
    const x = R.posizioneParata(b, ms), d = x === null ? Infinity : Math.abs(x - b.mezzo);
    if (x === null || (vicino < 0.02 && d > 0.05)) break;
    if (d < vicino) [vicino, giusto] = [d, ms];
  }
  return R.esitoParata(b, Math.max(0, giusto + gauss() * sbaglio));
}
const passa = { medio: 0.65, bravo: 0.3, ignora: 0.3, perfetto: 0.15 };   // quanto di un colpo da fermare a mano arriva in media
// Quanto pesa una mossa con quella crescita, in parti della vita media di uno della squadra
function peso(s, n, id, cresciuto, chi) {
  const a = D.azioniNemici[id], eroi = R.vivi(s.eroi), vita = somma(eroi, e => e.pvMax) / eroi.length, piu = R.piuLato(s, cresciuto);
  if (a.tipo === 'cura' || a.tipo === 'ozia') return (a.parte || a.curaSe) * piu * 1.2;
  const colpiti = a.tutti ? eroi.length : a.perfora ? 1.8 : 1;
  return n.attacco * a.molt * piu * colpiti / vita * (a.mano ? passa[chi] : 1) + (a.rubaPunti || 0) * 0.2 + (a.lento || 0) * 0.15 + (a.scotta || 0) * 0.1 + (a.ritarda || 0) / 150;
}
function adesso(s, lato, chi) {
  return somma(Object.entries(R.previsioniLato(s, lato)), ([id, i]) => {
    const quanto = i.mano ? passa[chi] : 1;
    const danno = somma(i.colpi || [], c => (c.danno / s.eroi.find(e => e.id === c.id).pvMax + (c.cade ? (i.mano ? 1.5 * passa[chi] : 1.5) : 0)) * quanto);
    const a = D.azioniNemici[i.azione] || {};
    return danno + (a.rubaPunti || 0) * 0.2 + (a.lento || 0) * 0.15 + (a.scotta || 0) * 0.1 + (a.ritarda || 0) / 150 + (['cura', 'ozia'].includes(i.tipo) ? (a.parte || a.curaSe || 0) * 1.2 : 0);
  });
}
// Il costo di quel lato e dei round che seguono, scegliendo ogni volta il migliore
function avanti(s, pesi, giri, chi, quanti) {
  if (!quanti) return 0;
  return Math.min(...[0, 1].map(lato => {
    let costo = 0;
    for (const n of R.vivi(s.nemici)) if (n.lati) costo += peso(s, n, R.mosseDi(s, n, n.giro + giri).lati[lato], pesi[lato], chi);
    return costo + 0.8 * avanti(s, lato ? [Math.min(4, pesi[0] + 1), 0] : [0, Math.min(4, pesi[1] + 1)], giri + 1, chi, quanti - 1);
  }));
}
const REGOLA = { riprende: 2, lascia: 1 };   // quanto preferisce il lato appena lasciato indietro, e quanto evita di lasciarne uno fino a farlo pretendere
function lato(s, chi) {
  if (r() < CASO[chi]) return scegli([0, 1]);
  if (chi === 'ignora') s = { ...s, bivio: { ...s.bivio, peso: [0, 0] } };
  const costi = [0, 1].map(l => {
    let costo = adesso(s, l, chi);
    const capo = chi !== 'ignora' && R.vivi(s.nemici).find(n => D.nemici[n.tipo].regola?.id === 'lati');
    if (capo) {
      if (s.bivio.peso[l]) costo -= REGOLA.riprende;
      if (s.bivio.peso[1 - l] + 1 >= D.nemici[capo.tipo].regola.pretende) costo += REGOLA.lascia;
    }
    if (chi === 'perfetto') {
      const [a, b] = s.bivio.peso;
      costo += 0.8 * avanti(s, l ? [Math.min(4, a + 1), 0] : [0, Math.min(4, b + 1)], 1, chi, 3);
      for (const n of R.vivi(s.nemici)) if (D.nemici[n.tipo].comanda && n.barra === 1) costo += 0.6 * peso(s, n, n.lati[1 - l], 0, chi);   // lo scartato torna nell'ultima barra
    }
    return costo;
  });
  return costi[0] <= costi[1] ? 0 : 1;
}
function mossaACaso(s) {
  const skill = scegli(D.personaggi[s.attore].skill.filter(k => !R.blocco(s, k)));
  return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
}
function lascia(s, scelta, chi) {
  const cose = R.daDimenticare(s), vuole = scelta === 'acaso' ? null : COSE[scelta[s.dimenticati.length]], cosa = cose.includes(vuole) ? vuole : scegli(cose), via = R.vivi(s.eroi).concat(s.eroi.filter(e => e.pv <= 0)).filter(e => D.personaggi[e.id].ruolo !== 'protagonista').map(e => e.id);
  const utili = ['fuochista', 'assassino', 'macellaio', 'cartomante', 'gladiatrice', 'chierica', 'cerusico', 'pietra', 'carceriere'].filter(id => via.includes(id));
  if (!R.dimentica(s, cosa, chi === 'medio' ? scegli(via) : process.env.VIA || utili[0])) throw new Error('non si dimentica ' + cosa);
}
function gioca({ giocatore: chi, caso, scelta, squadra }, t, s = null) {   // s: una partita già cominciata, da cui riprendere
  s ??= R.iniziaRun(progressi(caso, squadra), Math.floor(r() * 1e9), false, 'casa');
  const caso2 = CASO[chi], vita = () => somma(s.eroi, e => Math.max(0, e.pv) / e.pvMax) / s.eroi.length;
  let piano = 0, prima = 0, round = 0;
  for (let i = 0; R.inCorso(s); i++) {
    if (i > 20000) throw new Error('run infinita');
    const lotta = ['avanza', 'azione', 'parata', 'lato'].includes(s.fase);
    if (lotta && piano !== s.piano) { piano = s.piano; prima = vita(); round = s.roundPrecedenti; t.piani[piano] ??= [0, 0]; t.piani[piano][1]++; }
    const u = ['avanza', 'azione'].includes(s.fase) && r() >= caso2 && R.ultiAutomatica(s);
    if (u) R.lanciaUlti(s, u.ulti, u.bersaglio);
    else if (s.fase === 'lato') R.scegliLato(s, lato(s, chi));
    else if (s.fase === 'avanza') R.avanza(s);
    else if (s.fase === 'azione') { const m = r() < caso2 ? mossaACaso(s) : R.sceltaAutomatica(s); if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata ' + m.skill); }
    else if (s.fase === 'parata') { const e = difendi(s.parata, MIRA[chi]); t.barra[e] = (t.barra[e] || 0) + 1; R.risolviParata(s, e); }
    else if (s.fase === 'percorso') R.scegliStrada(s, scegli([0, 1]));
    else if (s.fase === 'buff') premio(R, s, s.offerta.includes('secondaVita') && chi !== 'medio' ? 'secondaVita' : scegli(s.offerta));
    else if (s.fase === 'dimentica') lascia(s, scelta, chi);
    else if (s.fase === 'riposo') R.riposa(s, 'cura');
    if (lotta && !['avanza', 'azione', 'parata', 'lato', 'sconfitta'].includes(s.fase)) {
      t.piani[piano][0]++;
      (t.round[piano] ??= [0, 0])[0] += s.roundPrecedenti - round; t.round[piano][1]++;
      if (![5, 10].includes(piano)) { t.persa[0] += prima - somma(s.eroi, e => Math.max(0, e.pvPrima ?? e.pv) / e.pvMax) / s.eroi.length; t.persa[1]++; }
    } else if (s.fase === 'sconfitta') { const b = s.nemici.find(n => D.nemici[n.tipo].capo), k = b ? `${piano}/${b.barra}` : piano; t.cade[k] = (t.cade[k] || 0) + 1; }
  }
  t.run++;
}
const nuovo = () => ({ run: 0, piani: {}, round: {}, persa: [0, 0], cade: {}, barra: {} });
function unisci(a, b) { for (const k in b) if (typeof b[k] === 'object') a[k] = unisci(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]); else a[k] = (a[k] || 0) + b[k]; return a; }
if (!isMainThread) parentPort.postMessage(workerData.righe.map(x => { const t = nuovo(); for (let i = 0; i < workerData.quante; i++) gioca(x, t); return t; }));
else if (require.main === module) {
  const [quante = 400, giocatori = 'medio,bravo,perfetto', casi = 'tutto', scelte = 'acaso', squadre = 'clara+bruno'] = process.argv.slice(2), righe = [];
  for (const giocatore of giocatori.split(',')) for (const caso of casi.split(',')) for (const scelta of scelte.split(',')) for (const squadra of squadre === 'tutte' ? TUTTE : squadre.split(',')) righe.push({ giocatore, caso, scelta, squadra });
  const quanti = require('node:os').cpus().length, pc = ([a, b] = [0, 0]) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(4);
  Promise.all(Array.from({ length: quanti }, () => new Promise((ok, no) => new Worker(__filename, { workerData: { righe, quante: Math.ceil(quante / quanti) } }).on('message', ok).on('error', no)))).then(tutti => righe.forEach((x, i) => {
    const t = tutti.reduce((a, b) => unisci(a, b[i]), nuovo()), tocchi = somma(Object.values(t.barra), n => n) || 1;
    console.log(`${x.giocatore.padEnd(9)}${x.caso.padEnd(6)}${x.scelta.padEnd(6)}${x.squadra.padEnd(15)} guardiano ${pc(t.piani[5])}  boss ${pc(t.piani[10])}  run ${pc([t.piani[10]?.[0] || 0, t.run])}  piani ${[1, 2, 3, 4, 6, 7, 8].map(k => pc(t.piani[k]).trim()).join(' ')}  persa ${pc(t.persa)}`);
    console.log(`    round ${Object.entries(t.round).map(([k, [a, b]]) => `${k}:${(a / b).toFixed(1)}`).join(' ')}; cade ${Object.entries(t.cade).map(([k, n]) => `${k}:${n}`).join(' ')}; barra ${Object.entries(t.barra).map(([k, n]) => `${k} ${Math.round(n / tocchi * 100)}%`).join(' ')}`);
  }));
}
module.exports = { R, progressi, gioca, lato, difendi, nuovo };
