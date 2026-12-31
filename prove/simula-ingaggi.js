// Gli ingaggi, capitolo per capitolo: node prove/simula-ingaggi.js [prove per caso, predefinito 200] [capitoli separati da virgole] [tappe] [giocatori] [solo]
// Tappe: metà e tutto sono quelle della Stampede, prima e dopo aver comprato quello che c'è fino al Giardino. Gli ospiti sono sempre in prestito.
// Giocatori: rispetta conosce il cottimo, ignora è lo stesso ma non lo guarda, attento lo conosce e sbaglia una mossa su quattro. I buff li prendono a caso.
// L'ultimo capitolo si prova con tutte le coppie di COPPIE. "solo" in fondo: John da solo, con un compagno o con un ospite in più.
// Per ogni riga: capitoli vinti, piani vinti / iniziati, round dell'ultimo scontro, errori alla fine e quante volte il numero era giusto
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { DATI, creaRegole } = require('./carica')({ animali: true }), { progressi } = require('./simula-stampede');
const r = Math.random, seme = () => Math.floor(r() * 2 ** 31), scegli = l => l[Math.floor(r() * l.length)];
const COPPIE = [['cerusico', 'carceriere'], ['linda', 'cesira'], ['cerusico', 'macellaio'], ['linda', 'nilo'], ['cartomante', 'macellaio'], ['cesira', 'zeno']], TRII = [['cerusico', 'carceriere', 'macellaio'], ['linda', 'cesira', 'nilo'], ['cerusico', 'cartomante', 'zeno'], ['linda', 'carceriere', 'macellaio']];
const come = (s, giocatore) => (giocatore === 'ignora' ? { ...s, cottimo: null } : s);
function gioca(R, p, id, scelti, giocatore, conta) {
  const s = R.iniziaIngaggio(p, seme(), id, scelti), ultimo = DATI.ingaggi.capitoli[id].piani.length;
  let piano = 0, round = 0, errori = 0;
  for (let i = 0; i < 20000; i++) {
    if (s.piano !== piano) { if (piano) conta.piani[piano - 1][0]++; piano = s.piano; conta.piani[piano - 1][1]++; }
    if (s.fase === 'uscita') { conta.piani[piano - 1][0]++; conta.vinti++; }
    if (!R.inCorso(s)) break;
    if (s.piano === ultimo && s.fase !== 'uscita') { round = R.round(s); errori = Math.max(errori, R.regolaCottimo(s)?.errori || 0); }
    if (s.fase === 'buff') { R.scegliBuff(s, scegli(s.offerta)); continue; }
    let ev;
    if (s.fase === 'parata') ev = R.risolviParata(s, R.parataAutomatica(s).esito);
    else {
      const u = R.ultiAutomatica(come(s, giocatore));
      if (u) ev = R.lanciaUlti(s, u.ulti, u.bersaglio);
      if (!ev && s.fase === 'avanza') ev = R.avanza(s);
      if (!ev) {
        let m = R.sceltaAutomatica(come(s, giocatore));
        if (giocatore === 'attento' && r() < 0.25) { const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(k => !R.blocco(s, k))); m = { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; }
        ev = R.esegui(s, m.skill, m.bersaglio);
        if (!ev) throw new Error('mossa rifiutata: ' + m.skill);
      }
    }
    for (const e of ev) if (e.tipo === 'consegnato') conta.giusti++; else if (e.tipo === 'cottimo') conta.round++;
  }
  if (piano === ultimo) { conta.durata += round; conta.errori += errori; conta.arrivati++; }
}
function misura({ id, tappa, scelti, giocatore, solo, n }) {
  const R = creaRegole(DATI), p = progressi(R, tappa === 'tutto' ? 'giardino' : tappa), conta = { vinti: 0, giusti: 0, round: 0, durata: 0, errori: 0, arrivati: 0, piani: DATI.ingaggi.capitoli[id].piani.map(() => [0, 0]) };
  Object.assign(p, { gilda: p.gilda.filter(x => !R.capitoloDi(x)), reclute: p.reclute.filter(x => !R.capitoloDi(x)), ingaggi: R.capitoli.filter(x => R.capitoloDi(DATI.ingaggi.capitoli[x].chi?.[0])), rapito: solo ? 'lei' : null });
  require('./maxati').seServe(R, p);   // SUBSTAT=alte: pg maxati
  for (let i = 0; i < n; i++) gioca(R, p, id, scelti, giocatore, conta);
  return conta;
}
module.exports = { DATI, misura, COPPIE, TRII };
if (!isMainThread && workerData?.ingaggi) parentPort.on('message', l => parentPort.postMessage(misura(l)));
else if (require.main === module) {
  const R = creaRegole(DATI), [n, capitoli, tappe, giocatori] = [Number(process.argv[2]) || 200, ...['', 'metà,tutto', 'rispetta,ignora'].map((d, i) => (process.argv[3 + i] || d).split(',').filter(Boolean))], solo = process.argv.includes('solo');
  const ospiti = id => (DATI.ingaggi.capitoli[id].chi ? [undefined] : solo ? TRII : COPPIE), pc = (a, b) => (b ? Math.round(a / b * 100) + '%' : '-').padStart(5);
  const lavori = (capitoli.length ? capitoli : R.capitoli).flatMap(id => ospiti(id).flatMap(scelti => tappe.flatMap(tappa => giocatori.map(giocatore => ({ id, scelti, tappa, giocatore, solo, n })))));
  let prossimo = 0, finiti = 0;
  for (let i = 0; i < Math.min(Number(process.env.PROCESSI) || require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { ingaggi: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(mio = lavori[prossimo++]) : w.terminate());
    w.on('message', c => {
      mio.esito = `vinti ${pc(c.vinti, n)}  piani ${c.piani.map(x => pc(...x)).join(' ')}  round ${(c.durata / c.arrivati).toFixed(1)}  errori ${(c.errori / c.arrivati).toFixed(1)}  giusti ${pc(c.giusti, c.round)}`;
      if (++finiti === lavori.length) for (const l of lavori) console.log(`${l.id.padEnd(9)} ${(l.scelti || []).join('+').padEnd(solo ? 32 : 22)} ${l.tappa.padEnd(6)} ${l.giocatore.padEnd(9)} ${l.esito}`);
      dai();
    });
    dai();
  }
}
