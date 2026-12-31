// Bilanciamento delle substat del gear e della Vena: node prove/simula-substat.js [tabella] [run per caso] [solo queste righe] [solo queste colonne] [numeri da provare]
// Tabelle: tiri (che cosa danno 6 tiri a testa, e quanti ne servono per un pezzo intero), zone (la prima volta), finite (le zone già battute, che seguono la squadra), cimitero, stampede, vena (vittorie e durata).
// Colonne: senza è il gioco com'era prima delle substat; base sono le cinque righe che ogni pezzo ha da subito; buone è dopo 6 tiri a testa, tre sull'arma e tre sull'armatura; alte ha le cinque righe volute su tutti e due i pezzi, al massimo.
// A una colonna si aggiunge con un più: su (gli upgrade dei livelli 5, 10, 15, 20 e 25), refine (quelli che può permettersi chi ha comprato tutto fin lì), otto (tutti e otto): "base+su+refine".
// Righe: solo quelle il cui nome corrisponde a questa espressione, per esempio "arena|castello.*tutto" o "tribunale.*gilda"; "-" le prende tutte. Nella Vena il nome comincia dall'ultima zona finita, e DOVE=1 dice anche com'è andata in ogni zona. Tra parentesi quadre in ogni riga ci sono gli scontri contati per la prima colonna.
// numeri: JSON da mettere al posto di quelli di DATI, per provare senza toccare il gioco: '{"substat":{"voci":{"attacco":[1,2,3]}},"vena":{"vita":0.8}}'. Con GIOCATORE=attento, per zone e finite, si cambia giocatore; con PROCESSI=2 si usano meno processori.
// Ogni run di una riga ha lo stesso seme in tutte le colonne, e lo stesso a ogni lancio: due lanci con numeri diversi si possono confrontare. Il rumore scritto in fondo a ogni riga è due volte l'errore standard della differenza tra la prima colonna e l'ultima.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

// Il caso è uno solo per tutti, e si può far ripartire: va messo prima di leggere simula.js, che si tiene Math.random
let stato = 1;
Math.random = () => { stato = (stato + 0x6d2b79f5) | 0; let t = Math.imul(stato ^ (stato >>> 15), 1 | stato); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const semina = (...cosa) => { stato = 2166136261; for (const c of cosa.join('|')) stato = Math.imul(stato ^ c.charCodeAt(0), 16777619); for (let i = 0; i < 5; i++) Math.random(); };
const seme = () => Math.floor(Math.random() * 2 ** 31), scegli = l => l[Math.floor(Math.random() * l.length)];

const [tabella = 'tiri', quante, righeSole, colonneSole, numeri] = isMainThread ? process.argv.slice(2) : workerData.argomenti;
const { DATI, SEGUE, creaRegole, gioca, para, conCompagni, CASI, SQUADRE } = require('./simula');
const metti = (dove, cosa) => { for (const [k, v] of Object.entries(cosa)) if (v && typeof v === 'object' && !Array.isArray(v)) metti(dove[k], v); else { if (!(k in dove)) throw new Error('numero che non esiste: ' + k); dove[k] = v; } };
if (numeri) metti(DATI, JSON.parse(numeri));
const R = creaRegole(DATI), D = R.dati, ZONE = Object.keys(DATI.regioni);

// --- Le substat di chi gioca -------------------------------------------
const VOGLIE = { healer: ['ricarica', 'cure', 'vita', 'velocita', 'difesa'], tank: ['vita', 'ricarica', 'velocita', 'difesa', 'cureRicevute'], altri: ['critico', 'critDanno', 'attacco', 'velocita', 'danniSkill'] }, vuole = id => { const { ruolo, scala } = D.personaggi[id]; return ruolo === 'tank' && scala === 'difesa' ? ['difesa', 'vita', 'ricarica', 'velocita', 'cureRicevute'] : VOGLIE[ruolo] || VOGLIE.altri.map(k => (k === 'attacco' && scala) || k); };
// Un tiro sensato: prima toglie le righe che non vuole, poi alza la più bassa. Quello che esce al posto della stat voluta lo tiene solo se serve o se è di grado più alto. Restituisce false se non c'è più niente da fare
function tira(p, pezzo) {
  const righe = R.substatDi(p, pezzo), voglie = vuole(D.gear[pezzo].per), mancano = voglie.filter(k => !righe.some(([x]) => x === k)), alto = D.substat.gradi.length - 1;
  let posto = righe.findIndex(([k]) => !voglie.includes(k)), stat = mancano[0];
  if (posto < 0) { posto = righe.reduce((a, r, i) => (r[1] < righe[a][1] ? i : a), 0); stat = righe[posto][0]; if (righe[posto][1] === alto) return false; }
  const prima = righe[posto][1];
  p.rune = 1;
  const x = R.tiraSubstat(p, pezzo, posto, stat, seme());
  if (!x) throw new Error('tiro rifiutato: ' + R.bloccoTiro(p, pezzo, posto, stat));
  if (p.tiro) R.chiudiTiro(p, voglie.includes(x.stat) || x.grado > prima);
  return true;
}
const pezziDi = (p, id) => ['arma', 'armatura'].map(slot => p.equip[id]?.[slot]).filter(g => p.gear[g] > 0);
// Quanti refine ha chi compra tutto quello che si è aperto: quelli che costano al massimo quanto l'ultima tappa del pezzo
const refineAllaPari = (g, livello) => { const { tappe, livelli } = D.gear[g], t = livelli[livello - 1].tappa, costo = livelli.filter(l => l.tappa === t).reduce((s, l) => s + (l.prezzo || 0), 0); return D.crescitaGear.refine.prezzi.filter(x => x <= costo).length; };
function vesti(p, ids, intera) {
  const [colonna, ...piu] = intera.split('+');
  righe(p, ids, colonna);
  if (!p.substat) return p;
  for (const id of ids) for (const g of pezziDi(p, id)) {
    if (piu.includes('su')) for (let i = 0; i < R.upgradeA(p.gear[g]); i++) R.potenziaSubstat(p, g, seme());
    if (piu.includes('refine')) p.refine[g] = refineAllaPari(g, p.gear[g]);
    if (piu.includes('otto')) p.refine[g] = D.crescitaGear.refine.prezzi.length;
  }
  return p;
}
function righe(p, ids, colonna) {
  p.substat = colonna === 'senza' ? null : {};
  if (colonna === 'senza' || colonna === 'base') return p;
  const prima = p.completate[DATI.bottega.sezioni.substat];
  p.completate[DATI.bottega.sezioni.substat] ||= 1;
  for (const id of ids) for (const g of pezziDi(p, id)) if (colonna === 'alte') p.substat[g] = { righe: vuole(id).map(k => [k, D.substat.gradi.length - 1]), mancati: 0 }; else for (let i = 0; i < 3; i++) tira(p, g);
  p.completate[DATI.bottega.sezioni.substat] = prima;
  return p;
}

// --- Tiri ---------------------------------------------------------------
function tiri({ id, n }) {
  const nuovo = () => { const p = R.nuoviProgressi(); p.completate[DATI.bottega.sezioni.substat] = 1; for (const g of Object.keys(D.gear)) p.gear[g] = 1; if (!p.equip[id]) p.equip[id] = Object.fromEntries(Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].iniziale).map(g => [D.gear[g].slot, g])); p.substat = {}; return p; };
  const volute = [], gradi = [[], [], []], medio = [], alto = [];
  semina('tiri', id);
  for (let i = 0; i < n; i++) {
    const p = vesti(nuovo(), [id], 'buone'), righe = pezziDi(p, id).flatMap(g => R.substatDi(p, g).filter(([k]) => vuole(id).includes(k)));
    volute.push(righe.length); gradi.forEach((l, g) => l.push(righe.filter(r => r[1] >= g).length));
    const q = nuovo(), arma = pezziDi(q, id)[i % 2], fatto = g => { const r = R.substatDi(q, arma); return r.every(([k, x]) => vuole(id).includes(k) && x >= g); };
    let quanti = 0, m = 0;
    while (!fatto(2)) { tira(q, arma); quanti++; if (!m && fatto(1)) m = quanti; }
    medio.push(m || quanti); alto.push(quanti);
  }
  return { volute, gradi, medio, alto };
}

// --- Zone ----------------------------------------------------------------
// La squadra di ogni zona: due diverse, perché una sola non dica tutto
const IN = { cripta: ['due', 'tre'], fucina: ['tre', 'C+R'], arena: ['C+R', 'C+B'], castello: ['C+L', 'R+B'], osservatorio: ['C+R', 'L+B'], teatro: ['C+R+L', 'C+B+E'], tribunale: ['C+R+L', 'C+B+E'] };
const tuttoDi = regione => (['osservatorio', 'teatro'].includes(regione) ? 'tutto + 1 tratto' : 'tutto');
function zona({ regione, caso, squadra, colonna, giocatore, finita, da, n }) {
  const base = conCompagni(CASI(R, regione)[caso === 'tutto' ? tuttoDi(regione) : caso], squadra), ids = ['lui', 'lei', ...SQUADRE[squadra]], esiti = [];
  ZONE.forEach((id, i) => { base.completate[id] = i < ZONE.indexOf(regione) + (finita ? 1 : 0) ? 1 : 0; });
  for (let i = da; i < da + n; i++) {
    semina('zona', regione, caso, squadra, i);
    const p = vesti(JSON.parse(JSON.stringify(base)), ids, colonna), t = { guardiano: [0, 0], boss: [0, 0] };
    const conta = (piano, vinto) => { const q = { 5: t.guardiano, 10: t.boss }[piano]; if (q) q[vinto ? 0 : 1]++; };
    semina('salita', regione, caso, squadra, i);
    const s = R.iniziaRun(p, seme(), false, regione);
    gioca(R, s, giocatore, conta);
    if (s.salvata) {                          // come in simula.js: chi ha battuto il guardiano riprova una volta da lì
      p.ripartenza = s.salvata; for (const [id, x] of Object.entries(s.saputo)) { p.livelli[id] = x.livello; p.esperienza[id] = x.esperienza; }
      semina('ripartenza', regione, caso, squadra, i);
      gioca(R, R.iniziaRun(p, seme(), true), giocatore, conta);
    }
    esiti.push(t);
  }
  return esiti;
}
// Giardino e Pozzo sono a due squadre. simula-giardino.js parte appena lo si legge: se ne prende il testo fino a dove comincia il suo elenco, e gli si danno queste DATI e queste substat
let giardino;
function dueSquadre({ regione, caso, colonna, giocatore, da, n }) {
  const fs = require('node:fs'), sorgente = () => {
    const t = fs.readFileSync(require('node:path').join(__dirname, 'simula-giardino.js'), 'utf8'), [mio] = t.split('\nif (isMainThread) {'), legge = 'conSquadre(progressi(regione, caso), ';
    if (mio === t || !mio.includes(legge)) throw new Error('simula-giardino.js è cambiato: qui non lo si riconosce più');
    return mio.replace(legge, 'conSquadre(cambia(progressi(regione, caso)), ');
  };
  giardino ??= new Function('require', 'cambia', sorgente() + '\nreturn { gioca, nuovo };');
  const esiti = [], G = giardino(x => (x === './carica' ? Object.assign(() => ({ DATI, creaRegole }), require('./carica')) : require(x)), p => vesti(p, [...Object.keys(DATI.personaggi), ...p.gilda], colonna));
  for (let i = da; i < da + n; i++) { const t = G.nuovo(); semina('due', regione, caso, i); G.gioca({ regione, caso, giocatore, scelta: 'giusta' }, t); esiti.push({ guardiano: t.guardiano, boss: t.boss }); }
  return esiti;
}

// --- Cimitero e Stampede ---------------------------------------------------
function ombra({ tipo, tappa, colonna, giocatore, da, n }) {
  const { party, sfida } = require('./simula-cimitero'), base = party(R, tappa, true), esiti = [];
  for (let i = da; i < da + n; i++) { semina('ombra', tipo, tappa, i); const p = vesti(JSON.parse(JSON.stringify(base)), ['lui', 'lei', ...SQUADRE[tappa[2]]], colonna); semina('sfida', tipo, tappa, i); esiti.push({ boss: [+sfida(R, p, tipo, giocatore).vinta, 1] }); }
  return esiti;
}
function stampede({ tappa, colonna, giocatore, da, n }) {
  const S = require('./simula-stampede'), esiti = [];
  for (let i = da; i < da + n; i++) {
    semina('stampede', tappa, i);
    const p = S.progressi(R, tappa), t = { guardiano: [0, 0], boss: [0, 1] };   // guardiano: i singoli scontri. boss: la stampede intera
    vesti(p, [...Object.keys(DATI.personaggi), ...p.gilda], colonna);
    semina('ondate', tappa, i);
    const s = R.iniziaStampede(p, seme(), S.squadre(R, p, 'proposte'));
    while (R.inCorso(s)) { R.entraOndata(s); R.scegliBuff(s, scegli(s.offerta)); const vinta = S.scontro(R, s, giocatore); t.guardiano[1]++; t.guardiano[0] += vinta; if (!vinta) break; }
    if (s.fase === 'uscita') t.boss[0] = 1;
    esiti.push(t);
  }
  return esiti;
}

// --- Vena ------------------------------------------------------------------
/* Quanto dura a schermo, a velocità normale e in millisecondi. Le attese sono quelle di grafica/partita.js: ogni evento aspetta un tanto di DATI.tempi.
   mossa: chi colpisce corre dal bersaglio (180) e il colpo arriva dopo 250; tornare al suo posto ne prende 170. ulti: la presentazione di ASPETTO.regia.presenta (entra 170, nome 90, resta 460, esce 150) e in media 1500 di scena.
   ritardo e anticipo: chi si sposta nella barra dei turni, misurato. Provate nella pagina vera con Auto, il 31 dicembre 2026: le mosse stimate durano circa il 10% più del vero, le ulti il 10-20% in meno.
   parata: 550 di attesa, circa 900 perché il segno arrivi al verde, 420 fermo. inizio: l'entrata in ogni piano e il conto alla fine. pensa: quanto ci mette una persona a scegliere la mossa di un eroe */
const T = DATI.tempi, SCHERMO = { mossa: 600, ulti: 2370, parata: 1870, inizio: 4000, pensa: 4000, ultiInsieme: 0.35 };
const ATTESE = { turno: T.turno, danno: T.danno, immune: T.danno, cura: T.stato, scudo: T.stato * 2, vetroRotto: T.stato, scudoRegge: T.stato * 1.5, scudoRotto: T.azione, scudoRialzato: T.stato, rinasce: T.azione * 2.5, rimbalzo: T.azione, riverbero: T.azione, restituito: T.stato, nonMorto: T.azione * 2, unione: T.azione,
  debuff: T.stato, stato: T.stato, reazione: T.stato, combo: T.azione, esplosione: T.stato, evocato: T.azione * 1.4, morte: T.morte * 1.6, turnoRubato: T.azione, ritardo: 790, anticipo: 790, rabbia: T.azione, favore: T.azione, ovazione: T.azione * 2, legge: T.azione * 1.5, condanna: T.azione * 2, contro: T.stato, esitoContro: T.stato, esitoParata: T.stato, maledetto: T.stato, vetroSaldato: T.stato, infranto: T.azione, perTutti: T.azione, furia: T.azione * 4, crollo: T.azione * 4,
  azione: SCHERMO.mossa, azioneNemico: SCHERMO.mossa, risposta: SCHERMO.mossa, ulti: SCHERMO.ulti, bigBang: SCHERMO.mossa * 2 };
function durataEventi(eventi) {
  let ms = 0, insieme = 0;                    // insieme: i danni di una ulti contro tutti arrivano quasi nello stesso momento
  for (const e of eventi || []) {
    ms += (ATTESE[e.tipo] || 0) * (insieme > 0 && ['danno', 'immune', 'stato', 'vetroRotto', 'reazione'].includes(e.tipo) ? SCHERMO.ultiInsieme : 1);
    if (e.tipo === 'sconforto' && e.ultimo) ms += T.azione * 2;   // la perdita di morale arriva per tutti insieme, e si aspetta una volta sola
    if (e.tipo === 'ulti') insieme = e.bersagli?.length || 0; else if (e.tipo === 'danno' && insieme) insieme--;
  }
  return ms;
}
const ERRORI = { auto: 0, attento: 0.25, medio: 0.5 };
function unaVena(p, ids, nome) {
  const s = R.iniziaVena(p, seme(), ids), sbaglia = ERRORI[nome];
  if (!s) throw new Error('la Vena non parte');
  const t = { regione: s.regione, scontri: 0, eroi: 0, nemici: 0, ulti: 0, parate: 0, schermo: 0 };
  const visto = ev => { t.schermo += durataEventi(ev); for (const e of ev || []) if (e.tipo === 'turno' && !s.eroi.some(x => x.id === e.id)) t.nemici++; };
  let piano = 0;
  for (let i = 0; i < 5000 && R.inCorso(s) && R.roundTotali(s) <= 80; i++) {   // oltre gli 80 round conta come persa
    if (s.piano !== piano) { piano = s.piano; t.scontri++; t.schermo += SCHERMO.inizio; }
    if (s.fase === 'parata') { t.parate++; t.schermo += SCHERMO.parata; visto(R.risolviParata(s, para(R, s, nome))); continue; }
    if (!['avanza', 'azione'].includes(s.fase)) throw new Error('fase inattesa nella Vena: ' + s.fase);
    const aCaso = Math.random() < sbaglia, pronte = aCaso ? Object.keys(D.ulti).filter(id => !R.bloccoUlti(s, id) && Math.random() < 0.5) : [], u = !aCaso ? R.ultiAutomatica(s) : pronte.length ? (id => ({ ulti: id, bersaglio: scegli(R.bersagliValidi(s, id)).id }))(scegli(pronte)) : null, ev = u && R.lanciaUlti(s, u.ulti, u.bersaglio);
    if (ev) { t.ulti++; visto(ev); continue; }
    if (s.fase === 'avanza') { visto(R.avanza(s)); continue; }
    if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
    let m = R.sceltaAutomatica(s);
    if (Math.random() < sbaglia) { const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(id => !R.blocco(s, id))); m = { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id }; }
    const fatto = R.esegui(s, m.skill, m.bersaglio);
    if (!fatto) throw new Error('mossa rifiutata: ' + m.skill);
    t.eroi++; visto(fatto);
  }
  return { ...t, vinta: s.fase === 'uscita', round: R.roundTotali(s), minuti: (t.schermo + t.eroi * SCHERMO.pensa) / 60000 };
}
// Chi ha appena finito quella zona, con progressi a caso come in simula-adatta.js: tutto ha comprato quello che c'è, metà circa metà, nuova è la gilda appena assunta
function vena({ momento, chi, cura, colonna, giocatore, da, n }) {
  const { progressi } = require('./simula-adatta'), esiti = [];
  for (let i = da; i < da + n; i++) {
    semina('vena', momento, chi, cura, i);
    const p = progressi(ZONE.indexOf(momento), cura === 'metà' ? 0.5 : 1, chi, cura === 'nuova' ? 0 : 1), ids = chi === 'gilda' ? [...p.gilda].map(id => [Math.random(), id]).sort((a, b) => a[0] - b[0]).slice(0, DATI.gilda.massimo).map(x => x[1]) : null;   // ne vanno in campo sei, ogni volta altri
    vesti(p, ids || ['lui', 'lei', ...p.reclute], colonna);
    semina('scontri', momento, chi, cura, i);
    esiti.push(unaVena(p, ids, giocatore));
  }
  return esiti;
}
module.exports = { ATTESE, durataEventi, SCHERMO, tira, vesti, dueSquadre };

const FA = { tiri: l => [tiri(l)], zone: zona, finite: zona, due: dueSquadre, cimitero: ombra, stampede, vena };
if (!isMainThread && workerData.argomenti) parentPort.on('message', l => parentPort.postMessage(FA[l.fa || tabella](l)));
else if (require.main === module) {
  if (!FA[tabella]) throw new Error('tabella che non esiste: ' + tabella);
  const n = Number(quante) || { tiri: 20000, zone: 300, finite: 200, cimitero: 300, stampede: 80, vena: 300 }[tabella], giocatore = process.env.GIOCATORE || (['zone', 'vena'].includes(tabella) ? 'medio' : 'attento');
  const colonne = colonneSole && colonneSole !== '-' ? colonneSole.split(',') : { zone: ['senza', 'base', 'buone', 'alte'], vena: ['buone'] }[tabella] || ['senza', 'buone'], righe = [];
  const solo = nome => !righeSole || righeSole === '-' || new RegExp(righeSole).test(nome), riga = (nome, dati, quali = colonne, passo = 25) => solo(nome) && righe.push({ nome, celle: quali.map(colonna => ({ ...dati, colonna, passo })) });
  if (tabella === 'tiri') for (const id of ['lui', 'chierica', 'pietra', 'fuochista', 'vera']) riga(id, { id }, [''], n);
  if (tabella === 'zone') {
    for (const regione of Object.keys(IN)) for (const caso of ['metà', 'tutto']) for (const squadra of IN[regione]) riga(`${regione.padEnd(13)}${caso.padEnd(6)}${squadra}`, { regione, caso, squadra, giocatore }, colonne.filter(c => !['cripta', 'fucina'].includes(regione) || ['senza', 'base'].includes(c)));
    for (const regione of ['giardino', 'pozzo']) for (const caso of ['metà', 'tutto']) riga(`${regione.padEnd(13)}${caso.padEnd(6)}due squadre`, { fa: 'due', regione, caso, giocatore });
  }
  if (tabella === 'finite') for (const regione of Object.keys(IN)) for (const squadra of IN[regione]) riga(`${regione.padEnd(13)}tutto ${squadra}`, { regione, caso: 'tutto', squadra, giocatore, finita: true });
  if (tabella === 'cimitero') for (const [tipo, ...tappa] of [['campionessa', 'osservatorio', 'tutto', 'C+R'], ['regina', 'teatro', 'tutto', 'C+L+B'], ['giudice', 'giardino', 'tutto', 'C+R+L+B']]) riga(`${tipo.padEnd(13)}${tappa.join(' ')}`, { tipo, tappa, giocatore });
  if (tabella === 'stampede') for (const tappa of ['giardino', 'pozzo']) riga(tappa, { tappa, giocatore }, colonne, 5);
  if (tabella === 'vena') for (const momento of ['fucina', 'arena', 'castello', 'osservatorio', 'teatro', 'tribunale', 'pozzo']) for (const [chi, cura] of [['storia', 'tutto'], ['storia', 'metà'], ...(ZONE.indexOf(momento) >= ZONE.indexOf(DATI.gilda.dopo) ? [['gilda', 'tutto'], ['gilda', 'nuova']] : [])]) for (const g of process.env.GIOCATORE ? [giocatore] : ['medio', 'attento']) riga(`${momento.padEnd(13)}${chi.padEnd(7)}${cura.padEnd(6)}${g}`, { momento, chi, cura, giocatore: g });

  const lavori = righe.flatMap((r, i) => r.celle.flatMap(({ passo, ...c }, j) => Array.from({ length: Math.ceil(n / passo) }, (_, k) => ({ i, j, k, l: { ...c, da: k * passo, n: Math.min(passo, n - k * passo) } })))), esiti = righe.map(r => r.celle.map(() => []));
  const pc = (x, l = 4) => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '-').padStart(l), media = l => l.reduce((a, b) => a + b, 0) / l.length, p = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
  const parte = (l, k) => { const q = l.reduce((t, e) => [t[0] + e[k][0], t[1] + e[k][1]], [0, 0]); return q[1] ? q[0] / q[1] : NaN; };
  // L'errore della differenza tra due colonne, run per run: con gli stessi semi una parte del caso se ne va
  const rumore = (a, b, k) => { const pa = parte(a, k), pb = parte(b, k), na = a.reduce((t, e) => t + e[k][1], 0) / a.length, nb = b.reduce((t, e) => t + e[k][1], 0) / b.length; return 2 * Math.sqrt(media(a.map((e, i) => ((e[k][0] - pa * e[k][1]) / na - (b[i][k][0] - pb * b[i][k][1]) / nb) ** 2)) / a.length); };
  const uguali = (l, f) => { const t = {}; for (const x of l) t[f(x)] = (t[f(x)] || 0) + 1; return Object.entries(t).map(([k, v]) => `${k}: ${pc(v / l.length).trim()}`).join('  '); };
  const testo = {
    tiri: ([[e]]) => `volute su 6: ${media(e.volute).toFixed(1)} (p5 ${p(e.volute, 0.05)})  almeno medie ${media(e.gradi[1]).toFixed(1)} (p5 ${p(e.gradi[1], 0.05)})  alte ${media(e.gradi[2]).toFixed(1)}   un pezzo tutto medio: ${media(e.medio).toFixed(1)} tiri (p95 ${p(e.medio, 0.95)})  tutto alto: ${media(e.alto).toFixed(1)} (p95 ${p(e.alto, 0.95)})   quante volute  ${uguali(e.volute, x => x)}`,
    vena: celle => celle.map(l => `vinte ${pc(media(l.map(e => +e.vinta)))}  round ${media(l.map(e => e.round)).toFixed(1).padStart(4)}/${String(p(l.map(e => e.round), 0.95)).padEnd(3)} turni eroi ${media(l.map(e => e.eroi)).toFixed(0).padStart(3)}/${String(p(l.map(e => e.eroi), 0.95)).padEnd(3)} nemici ${media(l.map(e => e.nemici)).toFixed(0).padStart(3)}/${String(p(l.map(e => e.nemici), 0.95)).padEnd(3)} minuti ${media(l.map(e => e.minuti)).toFixed(1)}/${p(l.map(e => e.minuti), 0.95).toFixed(1)} (oltre 5: ${pc(media(l.map(e => +(e.minuti > 5)))).trim()})  ${process.env.DOVE ? [...new Set(l.map(e => e.regione))].map(z => { const q = l.filter(e => e.regione === z); return `${z} ${pc(media(q.map(e => +e.vinta))).trim()} ${media(q.map(e => e.minuti)).toFixed(1)}`; }).join(', ') : ''}`).join('   | '),
  };
  const comune = celle => celle.map(l => (l[0].guardiano ? pc(parte(l, 'guardiano')) + ' /' : '') + pc(parte(l, 'boss'))).map(x => x.padEnd(14)).join('') + `  rumore ±${['guardiano', 'boss'].filter(k => celle[0][0][k]).map(k => (rumore(celle[0], celle.at(-1), k) * 100).toFixed(1)).join(' / ±')}  [${celle[0].reduce((t, e) => t + e.boss[1], 0)}]`;
  const largo = Math.max(...righe.map(r => r.nome.length)) + 3;
  console.log({ tiri: `${n} prove`, vena: `media/p95, ${n} per riga, substat: ${colonne.join(' | ')}` }[tabella] || ''.padEnd(largo) + colonne.map(x => x.padEnd(14)).join('') + `(${tabella === 'stampede' ? 'scontri / stampede vinti' : 'guardiano / boss battuti'}, ${giocatore}, ${n} run)`);
  let prossimo = 0, stampate = 0;
  for (let i = 0; i < Math.min(Number(process.env.PROCESSI) || 3, lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { argomenti: [tabella, quante, righeSole, colonneSole, numeri] } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage((mio = lavori[prossimo++]).l) : w.terminate());
    w.on('error', e => { throw e; });
    w.on('message', x => {
      esiti[mio.i][mio.j][mio.k] = x; mio.fatto = true;
      while (stampate < righe.length && lavori.every(l => l.i !== stampate || l.fatto)) { console.log(righe[stampate].nome.padEnd(largo) + (testo[tabella] || comune)(esiti[stampate].map(c => c.flat()))); stampate++; }
      dai();
    });
    dai();
  }
}
