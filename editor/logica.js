/* LOGICA DELL'EDITOR DEI SALVATAGGI: apre un salvataggio, lo cambia e lo riporta a prima di una zona. Non tocca la pagina e non contiene testi.
   Non ha regole sue: ogni salvataggio che esce di qui è passato da leggiSalvataggio, e per tornare indietro si ricomincia da zero e si ricompra,
   con le REGOLE del gioco, solo ciò che in quel momento si poteva già avere. Così una zona, un personaggio o un pezzo nuovo non chiedono niente a questo file.
   Uno stato è { progressi, altro, run }, come lo restituisce leggiSalvataggio. Le funzioni non cambiano quello che ricevono. */
function creaEditor({ DATI, R }) {
  const D = R.dati, copia = x => (x === undefined ? x : JSON.parse(JSON.stringify(x))), uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const eroi = Object.keys(D.personaggi), reclute = eroi.filter(id => D.personaggi[id].ruolo !== 'protagonista' && !R.dellaGilda(id)), RUOLI = [...new Set(reclute.map(id => D.personaggi[id].ruolo))];
  // Le zone in ordine di storia. Quelle della torre di Ribalta nei dati stanno in fondo, ma si giocano subito dopo la zona che le apre
  const aree = Object.keys(D.regioni).filter(R.rovescia), sotto = id => aree.filter(x => D.regioni[x].dopo === id).flatMap(x => [x, ...sotto(x)]);
  const zone = Object.keys(D.regioni).filter(id => !R.rovescia(id)).flatMap(id => [id, ...sotto(id)]);
  const protagonisti = eroi.filter(id => D.personaggi[id].ruolo === 'protagonista'), TANTO = 1e12;

  const scrivi = ({ progressi, altro, run }) => R.scriviSalvataggio(progressi, altro, run);
  function apri(testo) {
    const letto = R.leggiSalvataggio(testo);
    return letto && { progressi: letto.progressi, altro: letto.altro, run: letto.run };
  }
  const partenza = (altro = {}) => apri(scrivi({ progressi: R.nuoviProgressi(), altro, run: null }));

  // --- La gilda e Ribalta ----------------------------------------------
  // Con p.trasferta la gilda c'è solo a Ribalta; la sede si compra finita l'ultima area. Chi la sede l'aveva già prima che Ribalta esistesse la tiene, e le aree che non ha fatto non gli mancano: la sua storia le salta
  const mete = zone.filter(R.conMete), oltre = zone.slice(zone.indexOf(DATI.gilda.dopo) + 1), sedeDaPrima = p => R.conSede(p) && !R.gildaAperta(p);
  const saltate = p => (!R.gildaAperta(p) && (R.conSede(p) || oltre.some(id => p.completate[id] > 0)) ? aree.filter(id => !p.completate[id]) : []);
  const giaGiu = p => (R.ribaltaAperta(p) ? DATI.gilda.arrivi.filter(x => !x.dopo || p.completate[x.dopo] > 0).flatMap(x => x.chi) : []);   // chi, in trasferta, può già esserci
  // Costruisce la sede, o la toglie. Senza, chi lavora a Ribalta resta là, e gli altri se ne vanno
  function sede(p, si) {
    if (si) p.gilda ??= [];
    p.trasferta = !si && !!p.gilda;
  }

  // --- Cambiare qualcosa a mano ----------------------------------------
  const conAntenati = id => { const prima = R.nodoPrecedente(id); return [...(prima ? conAntenati(prima) : []), id]; };
  // Chi si unisce da solo dopo un boss, e chi si può assumere dopo una zona. fai(p) cambia la storia: chi con quella arriverebbe entra subito, chi non sarebbe più arrivato se ne va
  const arrivati = p => p.reclute.filter(id => (R.comprabile(id) ? p.completate[D.personaggi[id].dopo] > 0 : R.reclutaInArrivo({ ...p, reclute: reclute.filter(x => x !== id) }) === id));
  function conArrivi(p, fai) {
    const prima = arrivati(p);
    fai(p);
    for (let id; (id = R.reclutaInArrivo(p));) if (!R.accogli(p, id)) break;
    const adesso = arrivati(p);
    p.reclute = p.reclute.filter(id => adesso.includes(id) || !prima.includes(id));
  }
  // Quante volte è finita una zona. Una finita ha anche i piani scalati, i suoi capi battuti e almeno un pezzo del boss, senza il quale il gioco non fa arrivare chi si unisce; una mai finita no.
  // Le zone si finiscono in fila: finendone una valgono anche quelle prima, togliendola se ne vanno quelle dopo. Con un buco in mezzo il gioco non disegna lo skill tree.
  // Fanno eccezione le aree di Ribalta per chi aveva la sede da prima: finendo altro restano da fare, e togliendole il resto della storia non si muove
  function finisci(p, id, n) {
    const era = p.completate[id] > 0, prima = sedeDaPrima(p), eraAperta = R.ribaltaAperta(p), salta = R.rovescia(id) ? [] : saltate(p);
    conArrivi(p, () => segnaZona(p, id, n, { salta, prima }));
    if (era === n > 0) return;
    if (n) {
      if (aree.some(x => p.completate[x] > 0)) { R.arrivaARibalta(p); R.raggiungono(p); }   // là sotto si va solo con la gilda
      if (mete.some(x => p.completate[x] > 0)) sede(p, true);                               // e dove servono due squadre, solo con la sede
    } else if (eraAperta && !R.ribaltaAperta(p)) Object.assign(p, { gilda: null, trasferta: false }); else if (!prima && !R.gildaAperta(p)) sede(p, false);
  }
  function segnaZona(p, id, n, come) {
    const era = p.completate[id] > 0, i = zone.indexOf(id), { rapimento: { zona: ritrovo }, stampede: { dopo, chiude } } = D;
    p.completate[id] = n;
    if (era !== n > 0) {
      p.scalati[id] = n ? R.pianiDi(id).length : 0;
      for (const c of Object.keys(p.vinti)) if (R.postoCapo(c).regione === id) { p.vinti[c] = n ? Math.max(1, p.vinti[c]) : 0; if (!n && c in p.ombre) p.ombre[c] = 0; }
      const unici = R.uniciDi(id);
      if (!n) for (const x of unici) pezzo(p, x, 0); else if (unici.length && !unici.some(x => p.gear[x])) pezzo(p, unici[0], 1);
      // La Stampede e il rapimento stanno tra due zone
      if (n && id === chiude) p.stampede.vinte = Math.max(1, p.stampede.vinte);
      if (!n && id === dopo) Object.assign(p, { rapito: null, stampede: { ...p.stampede, vinte: 0, blocca: false, persa: false } });
      if (!n && D.regioni[id].finale) Object.assign(p, { finali: [], finale: null, finaleAperto: false });
      if (id === ritrovo) Object.assign(p, n ? { liberato: p.liberato ?? p.rapito ?? protagonisti.find(x => x !== p.guida), rapito: null } : { rapito: p.liberato, liberato: null });
    }
    const altre = n ? zone.slice(0, i).filter(x => !p.completate[x] && !come.salta.includes(x)) : zone.slice(i + 1).filter(x => p.completate[x] && !(come.prima && R.rovescia(id) && !R.rovescia(x))).reverse();
    for (const x of altre) segnaZona(p, x, n ? 1 : 0, come);
  }
  // Il livello di un pezzo. A 0 non c'è, e le sue substat se ne vanno con lui
  function pezzo(p, id, n) {
    p.gear[id] = n;
    if (!n) delete p.substat[id];
  }
  // Mette una substat in quel posto di un pezzo, al posto di quella che c'è. Senza grado tiene il valore che c'era lì, e una nuova parte da alto. Senza stat la toglie, e quelle dopo scalano
  const ALTO = 2, ULTIMO = D.substat.gradi.length - 1;
  function substat(p, id, posto, stat, grado) {
    const sue = R.substatDi(p, id).map(riga => [...riga]);
    if (stat) sue[Math.min(posto, sue.length)] = [stat, grado ?? sue[posto]?.[1] ?? ALTO]; else sue.splice(posto, 1);
    if (sue.length) p.substat[id] = sue; else delete p.substat[id];
  }
  // Le cinque che servono a chi porta quel pezzo. Chi colpisce in base a vita o difesa prende quella al posto dell'attacco
  const SENSATE = { healer: ['ricarica', 'cure', 'vita', 'velocita', 'difesa'], tank: ['vita', 'ricarica', 'velocita', 'difesa', 'cureRicevute'], altri: ['critico', 'critDanno', 'attacco', 'velocita', 'danniSkill'] };
  const sensate = id => { const { ruolo, scala } = D.personaggi[D.gear[id].per]; return (SENSATE[ruolo] || SENSATE.altri).map(k => (k === 'attacco' && scala) || k); };
  // Quelle che un pezzo ha già, e le sensate che mancano finché c'è posto, tutte al valore più alto
  const piene = (p, id) => [...new Set([...R.substatDi(p, id).map(([stat]) => stat), ...sensate(id), ...R.vociSubstat()])].slice(0, D.substat.posti).map(stat => [stat, ULTIMO]);
  const righe = p => Object.values(p.substat).flatMap(sue => sue);   // le substat di tutti i pezzi, [stat, grado]
  // Un pezzo al massimo: il livello più alto e, se i nani sono aperti, tutti i posti pieni e ogni valore al più alto
  function massimo(p, id) {
    pezzo(p, id, limiti.gear(id));
    if (R.substatAperte(p)) p.substat[id] = piene(p, id);
  }
  // Ciò che dipende da quello che non c'è più se ne va con lui, invece di rendere illeggibile il salvataggio
  function sistema(p) {
    for (let n = -1; n !== p.nodi.length;) { n = p.nodi.length; p.nodi = p.nodi.filter(id => !R.nodoPrecedente(id) || p.nodi.includes(R.nodoPrecedente(id))); }
    p.tratti = p.tratti.filter(id => { const suoi = R.trattiDi(D.tratti[id].per); return suoi.slice(0, suoi.indexOf(id)).every(x => p.tratti.includes(x)); });
    if (p.gilda) p.gilda = p.gilda.filter(id => R.nellaGilda(p, id));
    if (!p.gilda || (p.trasferta && !R.ribaltaAperta(p))) Object.assign(p, { gilda: null, trasferta: false });
    if (p.trasferta) p.gilda = p.gilda.filter(id => giaGiu(p).includes(id));
    if (!R.ingaggiAperti(p)) p.ingaggi = [];
    p.sovratempra = p.sovratempra.filter(id => !R.dellaGilda(id) || p.gilda?.includes(id));
    for (const id of eroi) for (const k of D.personaggi[id].skill || []) if (p.livelliSkill[k]) p.livelliSkill[k] = Math.min(p.livelliSkill[k], R.massimoSkill(p.livelli[id] || 1));
    if (!R.ultiAperte(p).includes(p.ulti)) p.ulti = R.ultiAperte(p)[0];
    for (const ruolo of RUOLI) if (p[ruolo] && !p.reclute.includes(p[ruolo])) p[ruolo] = null;
    for (const ruolo of [...RUOLI].reverse()) if (RUOLI.filter(x => p[x]).length > R.postiCompagni(p)) p[ruolo] = null;
    if (p.rapito && p.completate[D.rapimento.zona] > 0) Object.assign(p, { rapito: null, liberato: p.rapito });
    if (p.finale && !p.finali.includes(p.finale)) p.finale = null;
    p.tornati = p.tornati.slice(0, zone.reduce((t, id) => t + (D.regioni[id].riportabili ? p.completate[id] : 0), 0));
  }
  // Una run in corso si porta dietro queste cose, e finendo le riscriverebbe com'erano: cambiandole la run si chiude
  const DELLA_RUN = ['vinti', 'completate', 'ombre', 'scalati', 'quest', 'prove', 'bestiario', 'ripartenza', 'stampede', 'rapito', 'liberato', 'guida', 'gilda', 'trasferta', 'reclute'];
  // fai(progressi, altro) li cambia. Restituisce { stato, runChiusa, ripartenzaPersa }, o null se il gioco non lo leggerebbe
  function cambia(stato, fai) {
    const { progressi: p, altro, run } = copia(stato);
    if (fai(p, altro) === false) return null;
    try { sistema(p); } catch { return null; }
    if (Array.isArray(altro?.scene)) altro.scene = altro.scene.filter(id => !(id in VISTE || zone.includes(id)) || vista(p, id) || !vista(stato.progressi, id));   // le scene di ciò che non c'è più si rivedono
    const tocca = run && DELLA_RUN.some(k => !uguali(p[k], stato.progressi[k])), prova = (p, run) => apri(scrivi({ progressi: p, altro, run }));
    let nuovo = prova(p, tocca ? null : run);
    const ripartenzaPersa = !nuovo && !!p.ripartenza;
    if (ripartenzaPersa) nuovo = prova({ ...p, ripartenza: null }, null);
    return nuovo && { stato: nuovo, runChiusa: !!run && !nuovo.run, ripartenzaPersa };
  }
  const chiudiRun = stato => apri(scrivi({ ...stato, run: null }));

  // --- A che punto è ---------------------------------------------------
  const finite = p => zone.filter(id => p.completate[id] > 0);
  const puntoDi = ({ progressi: p }) => { const salta = saltate(p); return zone.find(id => !p.completate[id] && !salta.includes(id)) ?? null; };   // la prima zona da finire, o null se lo sono tutte

  // --- Tornare indietro, o andare avanti -------------------------------
  // Quanto lascia in tasca una run della zona appena finita: ciò che si era messo da parte dopo non c'era ancora
  function tasche(p, ultima) {
    if (!ultima) return { oro: 0, essenza: 0, rune: 0, lacrime: 0, medaglie: 0, pergamene: 0 };
    const { oroPiani = [] } = D.regioni[ultima], { oroNemici, essenzaCapi, essenzaBuff } = D.guadagni, piani = R.pianiDi(ultima), materiali = piani.map((_, i) => R.materialiPiano(ultima, i + 1)), somma = l => l.reduce((t, n) => t + n, 0);
    const diNemici = ({ gruppi = [], mete }) => (gruppi.length ? somma(gruppi.map(g => somma(g.nemici.map(n => oroNemici[n] || 0)))) / gruppi.length * (mete ? mete.length : 1) : 0);
    return {
      oro: Math.round(somma(oroPiani) + somma(piani.map(diNemici))),
      essenza: somma(R.nemiciDi(ultima).map(id => essenzaCapi[id] || 0)) + piani.filter(x => x.gruppi).length * essenzaBuff.normale,
      rune: R.substatAperte(p) ? D.vena.rune : 0,
      lacrime: R.stregaAperta(p) ? D.strega.prezzi[Math.max(0, p.prove - 1)] : 0,
      medaglie: somma(materiali.map(m => m.medaglie)), pergamene: somma(materiali.map(m => m.pergamene)),
    };
  }
  // Le scene già viste che restano: a ognuna la zona da aver finito, o una condizione. Chi non è qui si rivede, tornando indietro
  const VISTE = {
    inizio: () => true, strada: () => true, autografo: () => true, ottavia: R.bottegaAperta, cimitero: R.cimiteroAperto, forgia: R.forgiaAperta, strega: R.stregaAperta, incontro: R.stregaAperta, promossi: p => p.prove > 0,
    guardiano: 'cripta', re: 'cripta', colosso: 'fucina', campionessa: 'arena', bimbo: 'arena', regina: 'castello', astronoma: 'osservatorio', impresario: 'teatro', giudice: 'tribunale', giardiniera: 'giardino', custode: 'pozzo', padrona: 'casa', torre: 'cima', pianerottolo: 'cima', portinaio: 'cima',
    cresciuto: p => R.livelloVillaggio(p) > 1, ricco: p => R.livelloVillaggio(p) > 3, squadra: D.generali.squadraGrande.dopo, sesto: D.generali.squadraPiena.dopo,
    ...Object.fromEntries(['lettera', 'letteraGia', 'permesso'].map(id => [id, R.ribaltaAperta])), ...Object.fromEntries(['ribalta', 'ribaltaGia', 'registroGiu'].map(id => [id, p => !!p.gilda && R.ribaltaAperta(p)])),
    ...Object.fromEntries(DATI.gilda.arrivi.filter(x => x.dopo).flatMap(x => x.chi).map(id => ['arriva' + id[0].toUpperCase() + id.slice(1), p => !!p.gilda?.includes(id)])), ...Object.fromEntries(['crollo', 'proposta', 'propostaGia'].map(id => [id, R.gildaAperta])),
    // Guardiani e boss di Ribalta si presentano, una volta sola
    ...Object.fromEntries(Object.keys(R.nuoviProgressi().vinti).map(id => [id, R.postoCapo(id).regione]).filter(([, x]) => aree.includes(x)).flatMap(([id, x]) => [['ingresso' + id[0].toUpperCase() + id.slice(1), x], ['ingresso:' + id, x]])),
    cantiere: p => R.gildaAperta(p) || R.conSede(p), sede: R.conSede, indizio: R.conSede, carro: R.ingaggiAperti, caporale: p => R.capitoloAperto(p, 'caporale'), fineRapporto: p => p.ingaggi.includes('caporale'), passante: p => R.conSede(p) && p.quest >= 2, sfidaVinta: p => p.quest >= 3, moneta: p => p.quest >= 3, arrivi: D.stampede.dopo,
    risorti: R.stampedeArrivata, sangue: R.stampedeArrivata, solo: p => !!p.rapito || !!p.liberato, ritorno: p => !!p.liberato, inDue: p => !!p.liberato,
    ...Object.fromEntries(['pista', 'solchi', 'vanga', 'registro', 'freccia', 'sepolti', 'ombra', 'battuto', 'riposo', 'pietra'].map(id => [id, p => R.sfidabile(p, R.BECCHINO) && !R.daRapire(p)])),
    miniera: R.substatAperte, minatrice: R.substatAperte,
    quiete: p => !!p.rapito || !!p.liberato,
    ...Object.fromEntries(R.capitoli.flatMap(id => ['trovati', 'ingaggio'].map(k => [k + id[0].toUpperCase() + id.slice(1), p => p.ingaggi.includes(id)]))),
    ...Object.fromEntries(Object.keys(D.bottega.sezioni).map(id => ['sala' + id[0].toUpperCase() + id.slice(1), p => R.sezioneAperta(p, id)])),
  };
  const vista = (p, id) => { const serve = VISTE[id] ?? (zone.includes(id) ? id : () => false); return typeof serve === 'string' ? p.completate[serve] > 0 : !!serve(p); };

  // Lo stato di chi sta per entrare per la prima volta in quella zona, o ha finito tutto se zona è null.
  // Resta solo ciò che si aveva, e mai più di quanto il gioco dava fin lì. massimo: invece, tutto quello che si poteva comprare
  function riporta(stato, zona, { massimo = false } = {}) {
    const v = copia(stato.progressi), altro = copia(stato.altro), p = R.nuoviProgressi(), fin = zona === null ? zone.length : zone.indexOf(zona), gia = finite(v);
    const salta = oltre.includes(zona) || zona === null ? saltate(v) : [], fatte = zone.slice(0, fin).filter(id => !salta.includes(id));   // chi aveva la sede da prima non ha fatto le aree, e gli restano da fare
    if (fin < 0) return null;
    const punto = puntoDi(stato), qui = punto === null ? zone.length : zone.indexOf(punto), avanti = fin > qui, indietro = fin < qui || (fin === qui && (v.scalati[zona] > 0 || stato.run?.regione === zona || v.ripartenza?.regione === zona));   // indietro: c'è qualcosa da disfare
    const ricco = () => Object.assign(p, { oro: TANTO, essenza: TANTO, rune: TANTO, materiali: { medaglie: TANTO, pergamene: TANTO }, lacrime: Object.fromEntries(Object.keys(p.lacrime).map(id => [id, TANTO])) });
    const fino = (quanto, adesso, sale) => { while ((massimo || adesso() < quanto) && sale()); };

    // La storia
    p.guida = v.guida;
    for (const id of fatte) { p.completate[id] = Math.max(1, v.completate[id]); p.scalati[id] = R.pianiDi(id).length; }
    for (const id of Object.keys(p.vinti)) if (fatte.includes(R.postoCapo(id).regione)) p.vinti[id] = Math.max(1, v.vinti[id]);
    for (const id of Object.keys(p.ombre)) if (R.tombaAperta(p, id)) p.ombre[id] = v.ombre[id];
    const dopoStampede = fatte.includes(D.stampede.dopo), oltreStampede = fatte.includes(D.stampede.chiude);
    if (dopoStampede) Object.assign(p.stampede, v.stampede, (oltreStampede || massimo || avanti) && { vinte: Math.max(1, v.stampede.vinte) });
    if (p.stampede.vinte) Object.assign(p.stampede, { blocca: false, persa: false });
    p.prove = D.strega.prova.livelli.filter((_, i) => R.provaAperta(p, i) && (massimo || i < v.prove)).length;
    p.dono = R.stregaAperta(p) && v.dono;
    // La gilda: prima di un'area c'è chi è già arrivato a Ribalta. Dopo l'ultima la sede, se c'era o se senza non si sarebbe potuti andare avanti
    if (fatte.includes(DATI.gilda.arrivo)) {
      if (salta.length) p.gilda = []; else { R.arrivaARibalta(p); R.raggiungono(p); }
      if (salta.length || (R.gildaAperta(p) && (massimo || R.conSede(v) || fatte.some(R.conMete)))) sede(p, true);
    }
    p.quest = !p.completate[DATI.gilda.quest.prima] ? 0 : massimo && R.conSede(p) ? 3 : Math.min(v.quest, R.conSede(p) ? 3 : 2);
    p.ingaggi = !R.ingaggiAperti(p) ? [] : massimo ? [...R.capitoli] : v.ingaggi;
    if (fatte.some(id => D.regioni[id].riportabili)) Object.assign(p, { tornati: v.tornati, corredo: v.corredo });
    if (zona === null) Object.assign(p, { finali: v.finali, finale: v.finale, finaleAperto: v.finaleAperto || !v.finali.length });

    // I pezzi dei boss, e chi si unisce. In una zona che non si era ancora finita se ne trova uno, come succede vincendola
    for (const id of fatte) for (const [i, pezzo] of R.uniciDi(id).entries()) if (massimo || v.gear[pezzo] || (!gia.includes(id) && !i)) p.gear[pezzo] = 1;
    ricco();
    for (let id; (id = R.reclutaInArrivo(p));) if (!R.accogli(p, id)) break;
    for (const id of eroi) if (massimo || v.gilda?.includes(id) || v.reclute.includes(id)) R.arruola(p, id);
    // Chi manca si decide dopo aver comprato: chi è rapito non può più niente, ma tiene quello che aveva

    // Nessuna regola dice da quando si può pagare Conto in rosso, solo quanto costa: tornando indietro resta se una run di allora bastava a pagarlo
    const guadagno = indietro ? tasche(p, fatte.at(-1)).oro : Infinity;

    // Tutto ciò che si compra, con i soldi che non finiscono e i limiti di quel momento
    const presenti = eroi.filter(id => R.disponibile(p, id));
    for (const id of presenti) {
      ricco();
      // Chi si unisce adesso arriva al livello più basso di chi c'era già
      const nuovo = reclute.includes(id) && !R.comprabile(id) && !v.reclute.includes(id), pari = nuovo ? protagonisti.map(x => p.livelli[x]) : R.dellaGilda(id) && v.gilda?.length && !v.gilda.includes(id) && giaGiu(p).includes(id) ? v.gilda.map(x => v.livelli[x]) : null;
      fino(pari ? Math.max(v.livelli[id] ?? 1, Math.min(...pari)) : v.livelli[id] ?? 1, () => p.livelli[id], () => R.alzaEroe(p, id));
      p.esperienza[id] = p.livelli[id] === v.livelli[id] && R.versoLivello(p, id) ? v.esperienza[id] ?? 0 : 0;
      for (const k of D.personaggi[id].skill) fino(v.livelliSkill[k] ?? 1, () => R.livelloSkill(p, id, k), () => R.alzaSkill(p, id, k));
      fino(v.tempra[id] ?? 0, () => p.tempra[id], () => R.tempra(p, id));
      if (massimo || v.sovratempra.includes(id)) R.sovratempra(p, id);
      const vende = new Set([...R.inNegozio(p, id), ...R.inBottega(p, id)]);
      for (const pezzo of vende) {
        ricco();
        fino(v.gear[pezzo] ?? 0, () => p.gear[pezzo] || 0, () => R.compra(p, pezzo));
        // Senza i nani o senza il pezzo la regola dice di no. Il valore che le esce a caso lascia il posto a quello che c'era
        for (const [stat, grado] of massimo ? piene(v, pezzo) : R.substatDi(v, pezzo)) if (R.mettiSubstat(p, pezzo, stat)) p.substat[pezzo].at(-1)[1] = grado;
      }
      for (const pezzo of Object.values(v.equip[id] || {})) if (D.gear[pezzo] && R.possiede(p, pezzo)) R.equipaggia(p, pezzo);
    }
    ricco();
    if (massimo || v.votiva) R.votiva(p);
    if (massimo && zona === null || v.inRosso && D.forgia.inRosso.prezzo <= guadagno) R.inRosso(p);
    for (const id of R.ultiInVendita) if (massimo || v.ultiComprate.includes(id)) R.compraUlti(p, id);
    const nodi = massimo ? Object.keys(D.nodi) : v.nodi;
    for (let n = -1; n !== p.nodi.length;) { n = p.nodi.length; ricco(); for (const id of nodi) R.sblocca(p, id); }
    ricco();
    for (const id of massimo ? Object.keys(D.tratti) : v.tratti) R.svegliaTratto(p, id);
    for (const id of v.clausole) R.cambiaClausola(p, id);
    if (R.effettiAperti(p)) p.effetti = v.effetti;

    // Chi va in campo: chi c'era già, e se qualcuno non c'è più un altro al suo posto
    for (const id of p.reclute) R.lasciaRecluta(p, id);
    const erano = RUOLI.map(r => v[r]).filter(Boolean), restano = erano.filter(id => p.reclute.includes(id));
    for (const id of restano) R.scegliRecluta(p, id, false);
    if (!erano.length || restano.length < erano.length) for (const id of p.reclute) R.scegliRecluta(p, id, false);
    p.scelte = v.scelte;
    // Il rapimento: nella zona chiusa dalla Stampede lo si rivede, in quella dopo è già successo
    const salva = fatte.includes(D.rapimento.zona);
    if (salva) p.liberato = v.liberato ?? protagonisti.find(id => id !== p.guida);
    else if (oltreStampede) R.rapisci(p);
    R.scegliUlti(p, v.ulti);
    const ce = id => p.rapito === id || R.disponibile(p, id);
    for (const [id, u] of Object.entries(v.proprie)) if (ce(id)) R.scegliPropria(p, id, u);
    p.salvate = Object.fromEntries(Object.entries(v.salvate).map(([k, l]) => [k, l.filter(s => s.gruppi.flat().every(ce) && (k !== R.STAMPEDE || dopoStampede))]));
    const noti = new Set([...fatte.flatMap(R.nemiciDi), ...D.animali.tipi]), { volte, almeno } = v.bestiario;
    p.bestiario = { volte: Object.fromEntries(Object.entries(volte).filter(([t]) => noti.has(t))), almeno: almeno.filter(t => noti.has(t)) };

    // In tasca
    const cap = tasche(p, fatte.at(-1)), quanto = (n, k) => (indietro ? (massimo ? cap[k] : Math.min(n, cap[k])) : massimo || avanti ? Math.max(n, cap[k]) : n);
    Object.assign(p, { oro: quanto(v.oro, 'oro'), essenza: quanto(v.essenza, 'essenza'), rune: quanto(v.rune, 'rune'), runeUsate: !R.substatAperte(p) ? 0 : massimo ? Math.max(v.runeUsate, righe(p).length * D.substat.costo) : v.runeUsate, rimborso: indietro ? 0 : v.rimborso, ripartenza: null,
                       materiali: Object.fromEntries(R.MATERIALI.map(k => [k, quanto(v.materiali[k], k)])),
                       lacrime: Object.fromEntries(Object.keys(p.lacrime).map(id => [id, R.tombaAperta(p, id) ? quanto(v.lacrime[id], 'lacrime') : 0])) });

    // Ciò che ricorda la pagina del gioco
    const scoperte = [...fatte];
    if (Array.isArray(altro.scene)) altro.scene = altro.scene.filter(id => vista(p, id));
    if (Array.isArray(altro.lezioni)) altro.lezioni = altro.lezioni.filter(id => R.lezioni.includes(id) && R.lezioneAperta(p, id));
    if (Array.isArray(altro.riserve)) altro.riserve = altro.riserve.filter(id => p.gilda?.includes(id));
    if (altro.villaggio && !(R.ribaltaAperta(p) && altro.scene?.includes('ribalta'))) altro.villaggio = 'borgo';
    Object.assign(altro, { scoperte, quest: { segue: null, lette: {} } });
    return apri(scrivi({ progressi: p, altro, run: null }));
  }

  // --- Che cosa cambia tra due stati -----------------------------------
  // [{ gruppo, id, prima, dopo }], solo ciò che cambia. gruppo 'personaggi': prima e dopo sono { livello, skill, tempra }, con skill la più alta, o null se non c'è. Tutto il resto sono numeri
  function differenze(a, b) {
    const uno = ({ progressi: p, run }) => ({
      zone: { finite: finite(p).length, ombre: Object.values(p.ombre).reduce((t, n) => t + n, 0), stampede: p.stampede.vinte, prove: p.prove, ingaggi: p.ingaggi.length, finali: p.finali.length },
      valute: { oro: p.oro, essenza: p.essenza, medaglie: p.materiali.medaglie, pergamene: p.materiali.pergamene, rune: p.rune, lacrime: Object.values(p.lacrime).reduce((t, n) => t + n, 0) },
      personaggi: Object.fromEntries(eroi.map(id => [id, protagonisti.includes(id) || R.disponibile(p, id) ? { livello: p.livelli[id], skill: Math.max(...D.personaggi[id].skill.map(k => R.livelloSkill(p, id, k))), tempra: p.tempra[id] || 0 } : null])),
      gear: { pezzi: Object.values(p.gear).filter(n => n > 0).length, livello: Math.max(0, ...Object.values(p.gear)), substat: righe(p).length, substatMassime: righe(p).filter(([, grado]) => grado === ULTIMO).length },
      altro: { sede: +R.conSede(p), nodi: p.nodi.length, tratti: p.tratti.length, ulti: p.ultiComprate.length, sovratempra: p.sovratempra.length, votiva: +p.votiva, inRosso: +p.inRosso, bestiario: Object.keys(p.bestiario.volte).length, ripartenza: +!!p.ripartenza, run: +!!run },
    });
    const x = uno(a), y = uno(b);
    return Object.keys(x).flatMap(gruppo => Object.keys(x[gruppo]).filter(id => !uguali(x[gruppo][id], y[gruppo][id])).map(id => ({ gruppo, id, prima: x[gruppo][id], dopo: y[gruppo][id] })));
  }

  // Fin dove si può scrivere a mano: quello che il gioco sa leggere, anche se a quel punto non si potrebbe ancora avere
  const limiti = { livello: DATI.generali.livelli.costi.length + 1, skill: R.massimoSkill, tempra: D.forgia.livelli.length, gear: id => D.gear[id].livelli.length, prove: D.strega.prova.livelli.length, substat: D.substat.posti };
  return { zone, saltate, sedeDaPrima, giaGiu, sede, eroi, reclute, protagonisti, ruoli: RUOLI, limiti, apri, scrivi, partenza, cambia, chiudiRun, conAntenati, conArrivi, vista, finisci, pezzo, substat, sensate, massimo, finite, puntoDi, riporta, differenze };
}
if (typeof module !== 'undefined') module.exports = creaEditor;
