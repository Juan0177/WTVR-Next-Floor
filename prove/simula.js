// Bilanciamento: node prove/simula.js [run per caso, predefinito 2000] [regione, predefinita cripta] [ulti di John e Jane, predefinita Fuoco incrociato] [solo questi giocatori, separati da virgole] [solo questi casi]
// La Cripta si gioca in due, in tre con la Sacerdotessa e in quattro con il Guardiano di pietra; la Fucina in tre e in quattro;
// il Teatro in cinque, dove la barra c'è con tutti (medioFallisce la sbaglia sempre); Arena, Castello e Osservatorio in quattro, con ogni coppia di compagni che si può avere: C Sacerdotessa, R Guardiano di pietra, L Gladiatrice, B Fuochista. Con le squadre di E,
// l'Assassino, che arriva finito l'Osservatorio, le due regioni si rifanno. Ogni percentuale è: scontri vinti / scontri iniziati a quel piano.
// round: durata media degli scontri contro guardiano e boss, durata massima di uno scontro, quanti superano i 20.
// persa: parte della vita del party persa in media in ogni piano normale vinto.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { tappa } = require('./gear-vecchio');
const { DATI, creaRegole } = require('./carica')({ animali: true }), { compraSala } = require('./simula-sala');
const premio = require('./premio');
const r = Math.random, scegli = l => l[Math.floor(r() * l.length)];

// --- Giocatori: mossa e ulti, { ulti, bersaglio } (null = non lanciarne adesso) -------------
const caso = {
  mossa(R, s) {
    const skill = scegli(R.mosseEroe(s.eroi.find(e => e.id === s.attore)).filter(id => !R.blocco(s, id)));   // con Promessa da bambini la guida ha anche le mosse dell'altro
    return { skill, bersaglio: scegli(R.bersagliValidi(s, skill)).id };
  },
  ulti(R, s) {
    const pronte = Object.keys(DATI.ulti).filter(id => !R.bloccoUlti(s, id) && r() < 0.5), ulti = pronte.length && scegli(pronte);
    return ulti ? { ulti, bersaglio: scegli(R.bersagliValidi(s, ulti)).id } : null;
  },
};
const auto = { mossa: (R, s) => R.sceltaAutomatica(s), ulti: (R, s) => R.ultiAutomatica(s) };
// Sacerdotessa solo Luce, John solo Fendente, Jane solo Freccia gelida (Freccia se mancano i punti), sempre sul nemico con meno vita
const gelo = {
  mossa(R, s) {
    const bersaglio = R.vivi(s.nemici).reduce((a, b) => (b.pv < a.pv ? b : a)).id;
    if (DATI.personaggi[s.attore].ruolo !== 'protagonista') return { skill: DATI.personaggi[s.attore].skill[0], bersaglio };
    return { skill: s.attore === 'lui' ? 'fendente' : R.blocco(s, 'frecciaGelida') ? 'freccia' : 'frecciaGelida', bersaglio };
  },
  ulti: () => null,
};
// Via di mezzo: a ogni scelta, metà delle volte gioca a caso e metà come l'auto
const medio = { mossa: (R, s) => (r() < 0.5 ? caso : auto).mossa(R, s), ulti: (R, s) => (r() < 0.5 ? caso : auto).ulti(R, s) };
// Tira in lungo: solo attacchi base e niente ulti, tutti i punti in Cura a chi rischia o è più ferito
const muro = {
  mossa(R, s) {
    if (s.attore === 'chierica' && !R.blocco(s, 'cura')) {
      const rischia = Object.values(R.previsioni(s)).filter(i => i.cade).map(i => i.bersaglio), quota = e => e.pv / e.pvMax - rischia.includes(e.id);
      return { skill: 'cura', bersaglio: R.vivi(s.eroi).sort((a, b) => quota(a) - quota(b))[0].id };
    }
    return { skill: DATI.personaggi[s.attore].skill[0], bersaglio: R.vivi(s.nemici).sort((a, b) => b.pv - a.pv)[0].id };
  },
  ulti: () => null,
};
// Come l'auto, ma chi è escluso resta senza energia e non lancia mai la sua ulti
const ultiSenza = escluso => (R, s) => { for (const e of s.eroi) if (escluso(DATI.personaggi[e.id].ruolo)) e.energia = 0; return R.ultiAutomatica(s); };
// Come auto, ma chi ha quel ruolo usa solo l'attacco base e mai la sua ulti: la distanza da auto dice quanto la regione chiede di saperlo usare
const soloBase = ruolo => ({ ulti: ultiSenza(x => x === ruolo), mossa(R, s) {
  const m = auto.mossa(R, s), base = DATI.personaggi[s.attore].skill[0];
  return DATI.personaggi[s.attore].ruolo !== ruolo || m.skill === base ? m : { skill: base, bersaglio: R.vivi(s.nemici).sort((a, b) => a.pv - b.pv)[0].id };
} });
// Gioca bene tutto il resto ma non guarda il vetro: sceglie come l'auto di un gioco in cui le schegge non tornano indietro e i boss non hanno una regola
let distratto;
const senzaSchegge = () => (distratto ??= creaRegole({ ...DATI, generali: { ...DATI.generali, corazza: { ...DATI.generali.corazza, rimbalzo: 0 } }, nemici: Object.fromEntries(Object.entries(DATI.nemici).map(([id, n]) => [id, { ...n, regola: undefined }])) }));
const cieco = { mossa: (R, s) => senzaSchegge().sceltaAutomatica(s), ulti: (R, s) => senzaSchegge().ultiAutomatica(s) };
// Gioca bene tutto il resto ma non guarda gli scudi né chi rinasce: sceglie come l'auto di un gioco in cui non ci sono
let ingenuo;
const senzaScudi = f => (R, s) => {
  ingenuo ??= creaRegole({ ...DATI, nemici: Object.fromEntries(Object.entries(DATI.nemici).map(([id, n]) => [id, { ...n, rinasce: false }])) });
  return ingenuo[f]({ ...s, nemici: s.nemici.map(n => ({ ...n, scudo: 0 })) });
};
const ignora = { mossa: senzaScudi('sceltaAutomatica'), ulti: senzaScudi('ultiAutomatica') };
// Una persona attenta: sbaglia una mossa su quattro
const attento = { mossa: (R, s) => (r() < 0.25 ? caso : auto).mossa(R, s), ulti: (R, s) => (r() < 0.25 ? caso : auto).ulti(R, s) };
// Ritardi e anticipi. Contro chi non si può ritardare giocano tutti come l'auto.
// utile: se quel ritardo sposta ancora abbastanza il nemico
const utile = (R, s, n) => !R.resisteRitardo || R.resisteRitardo(n) <= 0.5;
const imminente = (R, s) => R.vivi(s.nemici).filter(R.ritardabile).sort((a, b) => a.attesa - b.attesa)[0];
const eroeDi = (s, id) => s.eroi.find(e => e.id === id);
const attaccoBase = (R, s, b = R.vivi(s.nemici).sort((x, y) => x.pv - y.pv)[0]) => ({ skill: DATI.personaggi[s.attore].skill[0], bersaglio: b.id });
const lascia = (R, s, skill, resto) => DATI.skill[skill].guadagno || s.punti - R.costoDi(s, skill) >= resto;   // se dopo la mossa restano abbastanza punti
// Ripete ritardi e anticipi, con testa: quando un nemico agirebbe prima del prossimo turno di Jane lei usa Freccia gelida, e se serve la Sacerdotessa le ridà il turno
// o il Guardiano di pietra dà un Pugno. Il resto va in danno, tenendo un punto per Jane
const ritardiAnticipi = { ...auto, mossa(R, s) {
  const n = imminente(R, s), m = auto.mossa(R, s), lei = eroeDi(s, 'lei');
  if (!n || lei.pv <= 0) return m;
  if (s.attore === 'lei') return n.attesa < 10000 / lei.velocita && !R.blocco(s, 'frecciaGelida') && utile(R, s, n, 'frecciaGelida') ? { skill: 'frecciaGelida', bersaglio: n.id } : m;
  const prima = n.attesa < lei.attesa;
  if (s.attore === 'chierica' && m.skill !== 'cura' && prima && s.nodi.includes('primaTu') && s.punti >= 3 && utile(R, s, n, 'frecciaGelida')) return { skill: 'benedizione', bersaglio: 'lei' };
  if (s.attore === 'pietra' && m.skill !== 'provocazione' && prima && n.attesa + 20 > lei.attesa && utile(R, s, n, 'pugno')) return attaccoBase(R, s, n);
  return m.skill === 'cura' || lascia(R, s, m.skill, 1) ? m : attaccoBase(R, s);
} };
// Lo stesso senza mai anticipare Jane
const soloRitardi = { ...auto, mossa(R, s) { const m = ritardiAnticipi.mossa(R, s); return m.skill === 'benedizione' ? auto.mossa(R, s) : m; } };
// Come l'auto, ma la Sacerdotessa fa agire subito John ogni volta che poi restano punti per il suo Affondo
const soloAnticipi = { ...auto, mossa(R, s) {
  const m = auto.mossa(R, s);
  return s.attore === 'chierica' && m.skill !== 'cura' && eroeDi(s, 'lui').pv > 0 && s.nodi.includes('primaTu') && !R.ladro(s) && s.punti >= 3 ? { skill: 'benedizione', bersaglio: 'lui' } : m;
} };
// Uso normale: come l'auto, ma quando un nemico sta per agire Jane lo ritarda, mai due turni di fila
const ritardoGiusto = { ...auto, mossa(R, s) {
  const n = imminente(R, s);
  return s.attore === 'lei' && n && n.attesa < 35 && eroeDi(s, 'lei').ultima !== 'frecciaGelida' && !R.blocco(s, 'frecciaGelida') ? { skill: 'frecciaGelida', bersaglio: n.id } : auto.mossa(R, s);
} };
const conErrori = (g, quanti) => ({ mossa: (R, s) => (r() < quanti ? caso : g).mossa(R, s), ulti: (R, s) => (r() < quanti ? caso : g).ulti(R, s) });
const medioIgnora = { mossa: (R, s) => (r() < 0.5 ? caso : ignora).mossa(R, s), ulti: (R, s) => (r() < 0.5 ? caso : ignora).ulti(R, s) };
// Dove si sceglie la strada: di solito una a caso tra quelle con dei buff. Questi due vanno sempre dove c'è l'oro, oppure dove ci sono i buff contro gli scudi
const conPremio = (...ordine) => (R, s) => { const p = ordine.find(x => s.strade.some(y => y.premio === x)); return p ? s.strade.findIndex(y => y.premio === p) : aCasoConBuff(R, s); };
const aCasoConBuff = (R, s) => { const buone = s.strade.flatMap((x, i) => (x.premio === 'oro' ? [] : [i])); return buone.length ? scegli(buone) : 0; };
const medioOro = { ...medio, strada: conPremio('oro') }, medioStelle = { ...medio, strada: conPremio('stelle', 'forza') };
// Chi ignora la regola di un boss e nel resto è bravo, anche a parare e a seguire le carte. cieco: il vetro, ignora: gli scudi di luce, ignoraLeggi: le leggi. Gli altri sono qui sotto. Con 10 in fondo la ignora solo al piano 10, e fin lì gioca come bravo
const IGNARI = ['cieco', 'ignora', 'ignoraLeggi', 'dritto', 'ignoraCalore', 'ignoraPubblico', 'ignoraPosa', 'ignoraRegistro'], CHI_IGNORA = IGNARI.flatMap(x => [x, x + '10']);
const finge = cambia => ({ mossa: (R, s) => R.sceltaAutomatica(cambia(s)), ulti: (R, s) => R.ultiAutomatica(cambia(s)) }), neiNemici = f => s => ({ ...s, nemici: s.nemici.map(f) });
// Re: i colpi di John e Jane vanno sempre al capo, chiunque abbia accanto
const soloCapo = s => { const capo = s.nemici.find(n => n.pv > 0 && DATI.nemici[n.tipo].capo && !n.evocato); return capo ? { ...s, nemici: [capo] } : s; };
const dritto = finge(soloCapo); dritto.mossa = (R, s) => R.sceltaAutomatica(['lui', 'lei'].includes(s.attore) ? soloCapo(s) : s);
// Colosso: Jane non guarda il calore, e nessuno lo guarda per le ulti
const freddi = neiNemici(n => ({ ...n, calore: 0 })), ignoraCalore = finge(freddi);
ignoraCalore.mossa = (R, s) => R.sceltaAutomatica(s.attore === 'lei' ? freddi(s) : s);
// Campionessa: ripete le mosse quando conviene, senza badare al pubblico
const ignoraPubblico = { ...auto, mossa: finge(s => ({ ...s, eroi: s.eroi.map(e => ({ ...e, ultima: '' })) })).mossa };
// Impresario: colpisce chi è in posa come se non lo fosse
// ignoraRegistro: gioca come se il becchino non avesse scritto nessun nome
const ignoraRegistro = finge(neiNemici(n => (n.scritti ? { ...n, scritti: [] } : n)));
const ignoraPosa = finge(neiNemici(n => (n.posa ? { ...n, posa: 0 } : n)));
const soloAlBoss = g => ({ mossa: (R, s) => (s.piano === 10 ? g : auto).mossa(R, s), ulti: (R, s) => (s.piano === 10 ? g : auto).ulti(R, s) });
// Parate: con che probabilità ognuno fa una parata perfetta o un blocco. Chi non è qui para come l'Auto
const PARATE = { caso: [0.05, 0.25], medio: [0.1, 0.55], medioLecito: [0.1, 0.55], medioIgnoraLeggi: [0.1, 0.55], medioIgnora: [0.1, 0.55], medioOro: [0.1, 0.55], medioStelle: [0.1, 0.55], ...Object.fromEntries(['attento', 'ritardiAnticipi', 'ritardiAnticipiAttento', 'soloRitardi', 'soloAnticipi', 'ritardoGiusto'].map(x => [x, [0.16, 0.66]])), bravo: [0.28, 0.69], ...Object.fromEntries(CHI_IGNORA.map(x => [x, [0.28, 0.69]])), perfetto: [0.4, 0.59], noParate: [0, 0], medioFallisce: [0, 0] };
// Contrattacchi: di quanti millisecondi sbaglia ognuno mirando al verde. Sono quelli che con la barra dell'Assassino e i nodi che la allargano danno le percentuali di qui sopra
const MIRA = { medio: 196, attento: 125, bravo: 80, ...Object.fromEntries(CHI_IGNORA.map(x => [x, 80])), perfetto: 53 }, miraDi = nome => (nome.startsWith('medio') ? MIRA.medio : PARATE[nome][0] === PARATE.attento[0] ? MIRA.attento : MIRA[nome]);
const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function difendi(R, b, sbaglio) {
  let giusto = 0, vicino = Infinity;
  for (let ms = 0; ms < 5000; ms += 8) {
    const x = R.posizioneParata(b, ms), d = x === null ? Infinity : Math.abs(x - b.mezzo);
    if (x === null || (vicino < 0.02 && d > 0.05)) break;      // il primo passaggio sul verde; prima il segno può allontanarsi
    if (d < vicino) [vicino, giusto] = [d, ms];
  }
  return R.esitoParata(b, Math.max(0, giusto + gauss() * sbaglio));
}
// Carte coperte: quante volte ognuno ritrova quella che voleva. Chi non è qui le segue come l'Auto
const SEGUE = { caso: 1 / 3, medio: 0.6, attento: 0.8, bravo: 0.9, ...Object.fromEntries(CHI_IGNORA.map(x => [x, 0.9])), perfetto: 0.97 };
function para(R, s, nome) {
  if (s.contro && PARATE[nome] && miraDi(nome) && nome !== 'medioFallisce') return difendi(R, s.parata, miraDi(nome));
  if (!PARATE[nome]) return R.parataAutomatica(s).esito;
  const x = r(), [perfetta, blocco] = PARATE[nome];
  return x < perfetta ? 'perfetta' : x < perfetta + blocco ? 'blocco' : 'fallita';
}
// Leggi del Tribunale. ignoraLeggi: come l'auto di un gioco senza leggi. medioLecito: medio che non fa mai apposta una mossa vietata
const senzaLeggi = f => (R, s) => R[f]({ ...s, leggi: null }), ignoraLeggi = { mossa: senzaLeggi('sceltaAutomatica'), ulti: senzaLeggi('ultiAutomatica') };
const lecito = {
  mossa(R, s) {
    const buone = DATI.personaggi[s.attore].skill.filter(id => !R.blocco(s, id)).flatMap(skill => R.bersagliValidi(s, skill).filter(b => !R.infrante(s, skill, b).length).map(b => ({ skill, bersaglio: b.id })));
    return buone.length ? scegli(buone) : caso.mossa(R, s);
  },
  ulti(R, s) { const u = caso.ulti(R, s); return u && R.infrante(s, u.ulti, s.nemici.find(n => n.id === u.bersaglio)).length ? null : u; },
};
const aMetà = (a, b) => ({ mossa: (R, s) => (r() < 0.5 ? a : b).mossa(R, s), ulti: (R, s) => (r() < 0.5 ? a : b).ulti(R, s) });
const medioLecito = aMetà(lecito, auto), medioIgnoraLeggi = aMetà(caso, ignoraLeggi);
const GIOCATORI = { dritto, ignoraCalore, ignoraPubblico, ignoraPosa, ignoraRegistro, ignoraLeggi, medioLecito, medioIgnoraLeggi, ritardiAnticipi, ritardiAnticipiAttento: conErrori(ritardiAnticipi, 0.25), soloRitardi, soloAnticipi, ritardoGiusto, bravo: auto, perfetto: auto, noParate: auto, medioFallisce: medio, noAssassino: soloBase('parata'), caso, auto, gelo, medio, attento, muro, cieco, ignora, medioIgnora, medioOro, medioStelle, noHealer: soloBase('healer'), noTank: soloBase('tank'), noSpalla: soloBase('spalla'), noDot: soloBase('dot'), noUlti: { ...auto, ulti: ultiSenza(() => true) } };   // noUlti: solo Fuoco incrociato
for (const x of IGNARI) GIOCATORI[x + '10'] = soloAlBoss(GIOCATORI[x]);

// Gli effetti dei critici, dove ci sono: Eco e Ferita contro i gruppi, Struccante e Ferita contro il boss che trucca. Si cambiano nel camerino
function truccatore(R, s) {
  if (!s.eroi.every(e => e.effetto)) return;
  const prossimo = s.piano + 1;
  s.eroi.forEach((e, i) => R.cambiaEffetto(s, e.id, i % 2 ? (prossimo === 10 ? 'struccante' : 'eco') : 'ferita'));
}

// Gioca fino a sconfitta o vittoria. Buff a caso per tutti; al riposo ci si cura sotto il 60% di vita
function gioca(R, s, nome, conta = () => {}, durata = () => {}) {
  const g = GIOCATORI[nome];
  let iniziato = 0, inScontro = false, precedenti = 0, vita = 0;
  const parte = (s, pv) => s.eroi.reduce((t, e) => t + Math.max(0, e[pv]) / e.pvMax, 0) / s.eroi.length;
  for (let i = 0; i < 20000; i++) {
    const lotta = ['avanza', 'azione', 'parata'].includes(s.fase);
    if (lotta && !inScontro) { precedenti = s.roundPrecedenti; vita = parte(s, 'pv'); }
    if (!lotta && inScontro) durata(iniziato, s.fase === 'sconfitta' ? R.round(s) : s.roundPrecedenti - precedenti, ['buff', 'percorso'].includes(s.fase) ? vita - parte(s, 'pvPrima') : null);
    if (!lotta && inScontro && s.fase !== 'sconfitta') conta(iniziato, true);
    inScontro = lotta;
    if (s.fase === 'sconfitta') return s;
    if (s.fase === 'vittoria') return s;
    if (s.fase === 'buff' || s.fase === 'riposo') truccatore(R, s);
    if (s.fase === 'buff') {
      premio(R, s, scegli(s.offerta));
      s.salvata = s.ripartenza;               // resta anche dopo il boss, che azzera la ripartenza
      if (s.salvata) s.saputo ??= Object.fromEntries(s.eroi.map(({ id, livello, esperienza }) => [id, { livello, esperienza }]));
    } else if (s.fase === 'percorso') {
      R.scegliStrada(s, (g.strada || (nome === 'caso' ? (_, x) => scegli(x.strade.map((_, i) => i)) : aCasoConBuff))(R, s));
    } else if (s.fase === 'riposo') {
      const vita = s.eroi.reduce((t, e) => t + e.pv / e.pvMax, 0) / s.eroi.length, scelte = R.potenziabili(s);
      const aCaso = nome === 'caso' || (['medio', 'medioOro', 'medioStelle'].includes(nome) && r() < 0.5);
      if (!scelte.length || (aCaso ? r() < 0.5 : vita < 0.6)) R.riposa(s, 'cura');
      else R.riposa(s, 'potenzia', scegli(scelte));
    } else {
      if (iniziato !== s.piano) { iniziato = s.piano; conta(s.piano, false); }
      if (s.fase === 'parata') { R.risolviParata(s, para(R, s, nome)); continue; }
      const u = g.ulti(R, s);
      if (u && R.lanciaUlti(s, u.ulti, u.bersaglio)) continue;
      if (s.fase === 'avanza') { R.avanza(s); continue; }
      if (R.coperte(s)) { R.giraCarta(s, R.cartaAutomatica(s, SEGUE[nome])); continue; }
      const m = g.mossa(R, s);
      if (!R.esegui(s, m.skill, m.bersaglio)) throw new Error('mossa rifiutata: ' + m.skill);
    }
  }
  throw new Error('run infinita');
}

// Almeno n salite dal piano 1 e n ripartenze dal 6 (se il guardiano è quasi imbattibile, si ferma prima)
// La zona è alla prima volta, con i suoi numeri fissi, e sono finite tutte quelle prima. finita: era già stata battuta, segue la squadra, e nella sala d'armi c'è anche quello che vende lei
// La ulti di John e Jane portata in run è comprata comunque, anche dove non è ancora in vendita, per poterla provare ovunque
function misura(R, p, nome, n, regione = 'cripta', finita = false) {
  finitePrima(p, regione, finita);
  if (finita) compraSala(R, p);
  if (R.ultiInVendita.includes(p.ulti) && !p.ultiComprate.includes(p.ulti)) p.ultiComprate.push(p.ulti);
  const piani = DATI.regioni[regione].piani.map(() => ({ iniziati: 0, vinti: 0 })), seme = () => Math.floor(r() * 2 ** 31);
  const conta = (piano, vinto) => piani[piano - 1][vinto ? 'vinti' : 'iniziati']++;
  const round = { massimo: 0, oltre: 0, scontri: 0, persa: [0, 0], guardiano: [0, 0], re: [0, 0] };
  const durata = (piano, quanti, persa) => {
    if (persa !== null && piano !== 5) { round.persa[0] += persa; round.persa[1]++; }
    round.scontri++;
    round.massimo = Math.max(round.massimo, quanti);
    if (quanti > 20) round.oltre++;
    const capo = { 5: round.guardiano, 10: round.re }[piano];
    if (capo) { capo[0] += quanti; capo[1]++; }
  };
  for (let salite = 0, ripartenze = 0; salite < n || (ripartenze < n && salite < n * 30); salite++) {
    const q = JSON.parse(JSON.stringify(p)), s = R.iniziaRun(q, seme(), false, regione);
    gioca(R, s, nome, conta, durata);
    if (s.salvata) { q.ripartenza = s.salvata; for (const [id, x] of Object.entries(s.saputo)) { q.livelli[id] = x.livello; q.esperienza[id] = x.esperienza; } ripartenze++; gioca(R, R.iniziaRun(q, seme(), true), nome, conta, durata); }
  }
  return { piani: piani.map(x => (x.iniziati ? x.vinti / x.iniziati : NaN)), round };
}

// --- Potenziamenti ------------------------------------------------------
const NORMALE = Object.keys(DATI.gear).filter(id => DATI.gear[id].iniziale);
// I nodi aperti prima di finire la regione: quelli di sempre e quelli delle regioni già finite, senza quelli della sala d'armi, che mette compraSala. metàNodi: di quelli delle regioni, solo le statistiche, e metà dei nodi piccoli
const TUTTI = Object.keys(DATI.nodi).filter(id => !(DATI.nodi[id].ramo in DATI.bottega.rami)), REGIONI = Object.keys(DATI.regioni);
const finitePrima = (p, regione, anche = false) => REGIONI.forEach((id, i) => { p.completate[id] = i < REGIONI.indexOf(regione) + anche ? 1 : 0; });
const aperti = regione => TUTTI.filter(id => REGIONI.indexOf(DATI.nodi[id].regione) < REGIONI.indexOf(regione));
const metàNodi = (regione, ...altri) => [...META, ...altri, ...aperti(regione).filter(id => DATI.nodi[id].regione && DATI.nodi[id].stat && diMetà(id))];
const diMetà = id => !DATI.nodi[id].piccolo || !(DATI.nodi[id].posto[1] % 2);   // dei nodi piccoli, quelli sui raggi
const META = [...Object.keys(DATI.nodi).filter(id => DATI.nodi[id].piccolo && !DATI.nodi[id].regione && diMetà(id)), 'affondoLetale', 'guardiaDoppia', 'marchioDoppio', 'intesaEnergia', 'curaPunto', 'pugnoPesante', 'unoDueSbilancia', 'palataMarchio', 'manoFerma'];
function progressi(R, livello, nodi, altro = () => {}) {
  const p = R.nuoviProgressi();
  for (const id of NORMALE) p.gear[id] = tappa(DATI, id, livello);
  p.nodi = [...nodi];
  altro(p);
  return p;
}
// I compagni di ogni squadra, con il gear e i nodi del caso (senza di loro restano senza effetto)
const SQUADRE = { due: [], tre: ['chierica'], 'C+R': ['chierica', 'pietra'], 'C+L': ['chierica', 'gladiatrice'], 'R+L': ['pietra', 'gladiatrice'],
                  'C+B': ['chierica', 'fuochista'], 'R+B': ['pietra', 'fuochista'], 'L+B': ['gladiatrice', 'fuochista'],
                  'C+E': ['chierica', 'assassino'], 'R+E': ['pietra', 'assassino'], 'L+E': ['gladiatrice', 'assassino'], 'B+E': ['fuochista', 'assassino'],
                  'C+R+L': ['chierica', 'pietra', 'gladiatrice'], 'C+R+B': ['chierica', 'pietra', 'fuochista'], 'C+L+B': ['chierica', 'gladiatrice', 'fuochista'], 'R+L+B': ['pietra', 'gladiatrice', 'fuochista'],
                  'C+R+E': ['chierica', 'pietra', 'assassino'], 'C+L+E': ['chierica', 'gladiatrice', 'assassino'], 'C+B+E': ['chierica', 'fuochista', 'assassino'],
                  'R+L+E': ['pietra', 'gladiatrice', 'assassino'], 'R+B+E': ['pietra', 'fuochista', 'assassino'], 'L+B+E': ['gladiatrice', 'fuochista', 'assassino'],
                  'C+R+L+B': ['chierica', 'pietra', 'gladiatrice', 'fuochista'], 'C+R+L+E': ['chierica', 'pietra', 'gladiatrice', 'assassino'], 'C+R+B+E': ['chierica', 'pietra', 'fuochista', 'assassino'],
                  'C+L+B+E': ['chierica', 'gladiatrice', 'fuochista', 'assassino'], 'R+L+B+E': ['pietra', 'gladiatrice', 'fuochista', 'assassino'] };
function conCompagni(p, squadra) {
  const q = JSON.parse(JSON.stringify(p));
  q.reclute = [...SQUADRE[squadra]];
  for (const id of q.reclute) q[DATI.personaggi[id].ruolo] = id;
  return q;
}
// Qui i livelli del gear sono le righe delle sue tabelle in DATI, cioè le tappe: 1, 2, 3... e ogni pezzo sta alla fine della sua
const indossa = (R, id, livello = 1) => p => { p.gear[id] = tappa(DATI, id, livello); R.equipaggia(p, id); };
const tutti = (...cambi) => p => { for (const f of cambi) f(p); };
// Le due armi, il livello di tutti i personaggi e quello di tutte le skill
const conArmi = (arma, livello = 1, skill = 1) => p => {
  p.gear.spada = p.gear.arco = tappa(DATI, 'spada', arma);
  for (const e of Object.keys(p.livelli)) p.livelli[e] = livello;
  for (const id of Object.keys(DATI.skill)) p.livelliSkill[id] = skill;
};
const temprati = livello => p => { for (const e of Object.keys(p.tempra)) p.tempra[e] = livello; };
const sovra = p => { p.sovratempra = Object.keys(DATI.personaggi); };   // la Sovratempra a tutti
const voto = p => { p.votiva = true; };   // la Tempra votiva alla Sacerdotessa
const rosso = p => { p.inRosso = true; };   // Conto in rosso all'Assassino
const conTratti = (R, quanti) => p => { p.tratti = Object.keys(DATI.personaggi).flatMap(id => R.trattiDi(id).slice(0, quanti)); };
// I casi della regione: con che gear, nodi e livello del party ci si arriva. Nella sala d'armi chi ha tutto ha preso tutto quello che c'è, gli altri solo le ulti delle zone prima dell'ultima finita
const haTutto = caso => /^(tutto|senza Sotterranei)/.test(caso);
const CASI = (R, regione = 'cripta') => {
  const casi = casiDi(R, regione);
  for (const [caso, p] of Object.entries(casi)) { finitePrima(p, regione); compraSala(R, p, haTutto(caso) ? 'tutto' : 'metà'); }
  return casi;
};
const casiDi = (R, regione) => ({
  cripta: () => ({
    'niente': progressi(R, 0, []),
    'metà': progressi(R, 1, META),
    'tutto': progressi(R, 2, aperti('cripta')),
    'tutto + unici': progressi(R, 2, aperti('cripta'), tutti(indossa(R, 'zannaRe'), indossa(R, 'veloRe'))),
    'metà + unici': progressi(R, 1, META, tutti(indossa(R, 'zannaRe'), indossa(R, 'veloRe'))),
    'solo cannone': progressi(R, 0, [], indossa(R, 'cannone')),
    'metà + cannone': progressi(R, 1, META, indossa(R, 'cannone')),
  }),
  // tutto ("tutto + 1 tratto" dall'Osservatorio in poi): chi ha comprato tutto quello che si è aperto e nei Sotterranei ha portato ognuno al livello che la regione permette.
  // senza Sotterranei: lo stesso, ma ai livelli della regione prima, come chi sale solo con quello che dà la torre.
  // I livelli dei Sotterranei sono un vantaggio che si paga giocando: i capi della torre non si alzano per compensarli (deciso da Juan)
  // arrivo: chi ha appena battuto il Re. metà: metà nodi, le statistiche delle regioni finite e le due armi nuove, al livello 4 e con le skill ancora al primo. tutto: tutto quello che c'è
  fucina: () => ({
    'arrivo': progressi(R, 1, META, tutti(indossa(R, 'zannaRe'), indossa(R, 'veloRe'))),
    'metà': progressi(R, 1, metàNodi('fucina'), conArmi(3, 4)),
    'metà + cannone': progressi(R, 1, metàNodi('fucina'), tutti(conArmi(3, 4), indossa(R, 'cannone', 2))),
    'senza Sotterranei': progressi(R, 3, aperti('fucina'), tutti(conArmi(3), indossa(R, 'zannaRe', 2), indossa(R, 'veloRe', 2))),
    'tutto': progressi(R, 3, aperti('fucina'), tutti(conArmi(3, 5, 2), indossa(R, 'zannaRe', 2), indossa(R, 'veloRe', 2))),
  }),
  // arrivo: chi ha appena battuto il Colosso, con il gear della Fucina e i pezzi unici trovati. metà: anche le due armi nuove, al livello 8
  // e con le skill al 3. tutto: tutto il gear nuovo, tutti i nodi aperti e il livello 10. forgia: chi rifà l'Arena con tutti i nodi e il party temprato
  arena: () => {
    const unici = piu => [indossa(R, 'veloRe', 2 + piu), indossa(R, 'vesteBrace', 1 + piu)], nodi = metàNodi('arena', 'granitoTriplo');
    return {
      'arrivo': progressi(R, 3, nodi, tutti(conArmi(3, 5, 2), indossa(R, 'piastra'), ...unici(0))),
      'metà': progressi(R, 3, nodi, tutti(conArmi(4, 8, 3), indossa(R, 'piastra'), ...unici(0))),
      'senza Sotterranei': progressi(R, 4, aperti('arena'), tutti(conArmi(4, 5, 2), indossa(R, 'piastra', 2), ...unici(1))),
      'tutto': progressi(R, 4, aperti('arena'), tutti(conArmi(4, 10, 5), indossa(R, 'piastra', 2), ...unici(1))),
      'tutto + 1 tempra': progressi(R, 4, TUTTI, tutti(conArmi(4, 10, 5), indossa(R, 'piastra', 2), ...unici(1), temprati(1))),
      'tutto + forgia': progressi(R, 4, TUTTI, tutti(conArmi(4, 10, 5), indossa(R, 'piastra', 2), ...unici(1), temprati(3))),
    };
  },
  // Al livello 10, con tutto il gear comprato durante l'Arena: qui di nuovo c'è solo la forgia. arrivo: chi ha appena battuto la Campionessa. metà: John e Jane temprati
  // fino in fondo, gli altri una volta. tutto: tutti i nodi aperti e la tempra intera; senza forgia, lo stesso ma mai temprato
  castello: () => {
    const gear = [conArmi(4, 10, 5), indossa(R, 'piastra', 2), indossa(R, 'veloRe', 3), indossa(R, 'vesteBrace', 2)], nodi = metàNodi('castello', 'granitoTriplo');
    const coppia = p => { p.tempra = { lui: 3, lei: 3, chierica: 1, pietra: 1, gladiatrice: 1, fuochista: 1, assassino: 1 }; };
    return {
      'arrivo': progressi(R, 4, nodi, tutti(...gear)),
      'metà': progressi(R, 4, nodi, tutti(...gear, coppia)),
      'tutto senza forgia': progressi(R, 4, aperti('castello'), tutti(...gear)),
      'tutto': progressi(R, 4, aperti('castello'), tutti(...gear, temprati(3))),
      'tutto + sovratempra': progressi(R, 4, aperti('castello'), tutti(...gear, temprati(3), sovra)),
      'tutto + votiva': progressi(R, 4, aperti('castello'), tutti(...gear, temprati(3), voto)),
    };
  },
  // arrivo: chi ha appena battuto la Regina, con il gear di prima. metà: tutte le armi nuove, metà nodi e il livello 14. tutto: tutto il gear nuovo, i nodi aperti e il livello 15
  osservatorio: () => {
    const vecchio = [indossa(R, 'piastra', 2), indossa(R, 'veloRe', 3), indossa(R, 'vesteBrace', 2), temprati(3)], nodi = metàNodi('osservatorio', 'granitoTriplo');
    const armi = p => { for (const id of NORMALE) if (DATI.gear[id].slot === 'arma') p.gear[id] = tappa(DATI, id, 5); };
    return {
      'arrivo': progressi(R, 4, nodi, tutti(conArmi(4, 10, 5), ...vecchio)),
      'senza Sotterranei': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 10, 5), temprati(3), conTratti(R, 1))),
      'metà': progressi(R, 4, nodi, tutti(conArmi(5, 13, 6), armi, ...vecchio)),
      'tutto': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 15, 7), temprati(3))),
      // i tratti nascosti della strega: il primo di ognuno, oppure tutti e tre
      'metà + 1 tratto': progressi(R, 4, nodi, tutti(conArmi(5, 13, 6), armi, ...vecchio, conTratti(R, 1))),
      'tutto + 1 tratto': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 15, 7), temprati(3), conTratti(R, 1))),
      'tutto + sovratempra': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 15, 7), temprati(3), conTratti(R, 1), sovra)),
      'tutto + votiva': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 15, 7), temprati(3), conTratti(R, 1), voto)),
      'tutto + tratti': progressi(R, 5, aperti('osservatorio'), tutti(conArmi(5, 15, 7), temprati(3), conTratti(R, 3))),
    };
  },
  // In cinque. arrivo: chi ha appena battuto l'Astronoma, con tutto il gear di prima. metà: tutte le armi nuove, metà nodi e il livello 19. tutto: tutto il gear nuovo, i nodi aperti e il livello 20
  teatro: () => {
    const nodi = metàNodi('teatro', 'granitoTriplo'), armi = p => { for (const id of NORMALE) if (DATI.gear[id].slot === 'arma') p.gear[id] = tappa(DATI, id, 6); };
    return {
      'arrivo': progressi(R, 5, nodi, tutti(conArmi(5, 15, 7), temprati(3))),
      'senza Sotterranei': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 15, 7), temprati(3), conTratti(R, 1))),
      'metà': progressi(R, 5, nodi, tutti(conArmi(6, 18, 8), armi, temprati(3))),
      'tutto': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 20, 10), temprati(3))),
      'metà + 1 tratto': progressi(R, 5, nodi, tutti(conArmi(6, 18, 8), armi, temprati(3), conTratti(R, 1))),
      'tutto + 1 tratto': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 20, 10), temprati(3), conTratti(R, 1))),
      'tutto + sovratempra': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 20, 10), temprati(3), conTratti(R, 1), sovra)),
      'tutto + votiva': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 20, 10), temprati(3), conTratti(R, 1), voto)),
      'tutto + tratti': progressi(R, 6, aperti('teatro'), tutti(conArmi(6, 20, 10), temprati(3), conTratti(R, 3))),
    };
  },
  // In cinque, con un tratto a testa. arrivo: chi ha appena battuto l'Impresario, con tutto il gear di prima. metà: le armi nuove, metà nodi e il livello 23.
  // senza Sotterranei: tutto quello che c'è da comprare, al livello con cui si esce dal Teatro. tutto: anche il livello 25. È il giocatore di riferimento, come nel Teatro: guardiano 80%, boss 60%
  tribunale: () => {
    const nodi = metàNodi('tribunale', 'granitoTriplo'), armi = p => { for (const id of NORMALE) if (DATI.gear[id].slot === 'arma') p.gear[id] = tappa(DATI, id, 7); }, comuni = [temprati(3), sovra, conTratti(R, 1)];
    return {
      'arrivo': progressi(R, 6, nodi, tutti(conArmi(6, 20, 10), temprati(3), conTratti(R, 1))),
      'metà': progressi(R, 6, nodi, tutti(conArmi(7, 23, 11), armi, temprati(3), conTratti(R, 1))),
      'senza Sotterranei': progressi(R, 7, aperti('tribunale'), tutti(conArmi(7, 20, 10), ...comuni)),
      'tutto': progressi(R, 7, aperti('tribunale'), tutti(conArmi(7, 25, 12), ...comuni)),
      'tutto + votiva': progressi(R, 7, aperti('tribunale'), tutti(conArmi(7, 25, 12), ...comuni, voto)),
      'tutto + conto in rosso': progressi(R, 7, aperti('tribunale'), tutti(conArmi(7, 25, 12), ...comuni, rosso)),
      'tutto + tratti': progressi(R, 7, aperti('tribunale'), tutti(conArmi(7, 25, 12), temprati(3), sovra, conTratti(R, 3))),
    };
  },
  // Nel cimitero, dopo il Giardino d'inverno. La torre di quella regione vuole due squadre: vedi simula-giardino.js
  giardino: () => {
    const nodi = metàNodi('giardino', 'granitoTriplo'), armi = p => { for (const id of NORMALE) if (DATI.gear[id].slot === 'arma') p.gear[id] = tappa(DATI, id, 8); }, skill = livello => R.massimoSkill(livello);
    return {
      'metà': progressi(R, 7, nodi, tutti(conArmi(8, 28, skill(28)), armi, temprati(3), conTratti(R, 1))),
      'tutto': progressi(R, 8, aperti('giardino'), tutti(conArmi(8, 30, skill(30)), temprati(3), sovra, conTratti(R, 1))),
      'tutto + 2 tratti': progressi(R, 8, aperti('giardino'), tutti(conArmi(8, 30, skill(30)), temprati(3), sovra, conTratti(R, 2))),
      'tutto + tratti': progressi(R, 8, aperti('giardino'), tutti(conArmi(8, 30, skill(30)), temprati(3), sovra, conTratti(R, 3))),
    };
  },
  // Lo stesso, dopo il Pozzo
  pozzo: () => {
    const nodi = metàNodi('pozzo', 'granitoTriplo'), armi = p => { for (const id of NORMALE) if (DATI.gear[id].slot === 'arma') p.gear[id] = tappa(DATI, id, 9); }, skill = livello => R.massimoSkill(livello);
    return {
      'metà': progressi(R, 8, nodi, tutti(conArmi(9, 33, skill(33)), armi, temprati(3), conTratti(R, 1))),
      'tutto': progressi(R, 9, aperti('pozzo'), tutti(conArmi(9, 35, skill(35)), temprati(3), sovra, conTratti(R, 1))),
      'tutto + 2 tratti': progressi(R, 9, aperti('pozzo'), tutti(conArmi(9, 35, skill(35)), temprati(3), sovra, conTratti(R, 2))),
      'tutto + tratti': progressi(R, 9, aperti('pozzo'), tutti(conArmi(9, 35, skill(35)), temprati(3), sovra, conTratti(R, 3))),
    };
  },
})[regione]();

// Una carriera intera: compra appena può la cosa meno cara, tra gear e ulti condivise, e riparte sempre dal 6 quando si può
function carriera(R, nome) {
  const p = R.nuoviProgressi(), tappe = {};
  for (let run = 1; run <= 80; run++) {
    const s = gioca(R, R.iniziaRun(p, Math.floor(r() * 2 ** 31), !!p.ripartenza), nome);
    R.incassa(p, s);
    if (R.reclutaInArrivo(p)) R.accogli(p, R.reclutaInArrivo(p));
    if (s.fase === 'vittoria') tappe.re ??= run;
    if (p.vinti.guardiano) tappe.guardiano ??= run;
    for (let comprato = true; comprato;) {
      comprato = [...NORMALE.filter(id => R.prossimoLivello(p, id)).map(id => [R.prossimoLivello(p, id).prezzo, () => R.compra(p, id)]), ...R.ultiInVendita.map(id => [R.prezzoUlti(id), () => R.compraUlti(p, id)])].sort((a, b) => a[0] - b[0]).some(([, prendi]) => prendi()) ||
        Object.keys(DATI.nodi).some(id => R.sblocca(p, id));
      if (comprato) tappe.primo ??= run;
    }
    if (NORMALE.every(id => !R.prossimoLivello(p, id))) tappe.gear ??= run;
    if (aperti('fucina').every(id => p.nodi.includes(id))) tappe.nodi ??= run;
    if (tappe.gear && tappe.nodi) { tappe.tutto = run; break; }
  }
  return tappe;
}

module.exports = { PARATE, MIRA, SEGUE, DATI, creaRegole, gioca, para, truccatore, misura, progressi, conCompagni, SQUADRE, carriera, CASI, haTutto, GIOCATORI, NORMALE, META };

const pc = x => (Number.isNaN(x) ? '-' : Math.round(x * 100) + '%').padStart(5);
function riga({ caso, squadra, nome, n, regione, ulti }) {
  const R = creaRegole(DATI), p = Object.assign(CASI(R, regione)[caso], { ulti }), { piani, round } = misura(R, conCompagni(p, squadra), nome, n, regione);
  const media = ([somma, quanti]) => (quanti ? (somma / quanti).toFixed(1) : '-').padStart(6);
  return caso.padEnd(19) + squadra.padEnd(6) + nome.padEnd(10) + piani.map(pc).join('') +
    media(round.guardiano) + media(round.re) + String(round.massimo).padStart(5) + String(round.oltre).padStart(6) + pc(round.persa[0] / round.persa[1]).padStart(7);
}
function righeCarriera({ nome }) {
  const R = creaRegole(DATI), c = Array.from({ length: 500 }, () => carriera(R, nome));
  const q = (k, f) => c.map(t => t[k] ?? 99).sort((a, b) => a - b)[Math.floor(c.length * f)];
  return `\n${nome}: run per arrivarci (un quarto entro, metà entro, tre quarti entro)\n` +
    ['primo', 'guardiano', 're', 'gear', 'nodi', 'tutto'].map(k => [k.padEnd(12), q(k, .25), q(k, .5), q(k, .75)].join(' ')).join('\n');
}

if (!isMainThread && workerData?.simula) {
  parentPort.on('message', l => parentPort.postMessage(l.caso ? riga(l) : righeCarriera(l)));
} else if (require.main === module) {
  const n = Number(process.argv[2]) || 2000, regione = process.argv[3] || 'cripta', ulti = process.argv[4] || 'fuocoIncrociato', cripta = regione === 'cripta', lavori = [];
  const terzetti = Object.keys(SQUADRE).filter(q => SQUADRE[q].length === 3);
  const squadre = ['teatro', 'tribunale'].includes(regione) ? terzetti : cripta ? ['due', 'tre', 'C+R'] : ['castello', 'osservatorio'].includes(regione) ? ['C+R', 'C+L', 'R+L', 'C+B', 'R+B', 'L+B', 'C+E', 'R+E', 'L+E', 'B+E'] : regione === 'arena' ? ['tre', 'C+R', 'C+B', 'R+B'] : ['tre', 'C+R', 'C+B'];
  const serve = { noHealer: 'chierica', noTank: 'pietra', noSpalla: 'gladiatrice', noDot: 'fuochista', ...(!['teatro', 'tribunale'].includes(regione) && { bravo: 'assassino', noParate: 'assassino' }), noAssassino: 'assassino' };   // chi deve esserci perché quel giocatore dica qualcosa
  for (const caso of process.argv[6]?.split(',') || Object.keys(CASI(creaRegole(DATI), regione))) for (const nome of process.argv[5]?.split(',') || Object.keys(GIOCATORI)) for (const squadra of squadre)
    if ((!serve[nome] || SQUADRE[squadra].includes(serve[nome])) && (nome !== 'noUlti' || SQUADRE[squadra].length)) lavori.push({ caso, nome, squadra, n, regione, ulti });
  if (cripta) for (const nome of ['medio', 'auto']) lavori.push({ nome });
  console.log('caso'.padEnd(19) + 'in    ' + 'giocatore ' + DATI.regioni[regione].piani.map((_, i) => String(i + 1).padStart(5)).join('') + ' guard. boss  max   >20  persa');
  // Un lavoro alla volta per processore; le righe escono comunque in ordine
  const esiti = [];
  let prossimo = 0, stampate = 0;
  for (let i = 0; i < Math.min(require('node:os').availableParallelism(), lavori.length); i++) {
    const w = new Worker(__filename, { workerData: { simula: true } });
    let mio;
    const dai = () => (prossimo < lavori.length ? w.postMessage(lavori[mio = prossimo++]) : w.terminate());
    w.on('message', testo => {
      esiti[mio] = testo;
      while (esiti[stampate] !== undefined) console.log(esiti[stampate++]);
      dai();
    });
    dai();
  }
}
