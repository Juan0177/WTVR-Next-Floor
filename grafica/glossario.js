/* GLOSSARIO: le parole che hanno bisogno di una spiegazione si vedono sottolineate, e toccandole si legge.
   Parole e spiegazioni sono in TESTI.grafica.glossario; i numeri arrivano da DATI, le mosse si descrivono da sole. */
const SEGNO = '\u0002', FINE_SEGNO = '\u0003', BASE_SEGNO = 0xE000, SPAZIO_FERMO = '\u00A0';

const Glossario = {
  // Le parole di una lingua, dalla più lunga: "Freccia gelida" prima di "Freccia". mosse: anche i nomi delle mosse
  // dialogo: chi parla usa certe parole nel loro senso di tutti i giorni, come la difesa in un processo. Quelle voci hanno nonNeiDialoghi
  voci(lingua, mosse, dialogo = false) {
    const T = TESTI[lingua], voci = Object.entries(T.grafica.glossario).flatMap(([id, v]) => (dialogo && v.nonNeiDialoghi ? [] : v.parole.map(p => [p, id])));
    if (mosse) for (const g of ['skill', 'passive', 'ulti']) for (const id in T[g]) voci.push([T[g][id].nome, `${g}.${id}`]);
    return voci.sort((a, b) => b[0].length - a[0].length);
  },
  // Mette un segno invisibile intorno alla prima volta che ogni parola compare. tranne: il titolo, che si spiega già da solo
  segna(testo, lingua, { mosse = false, dialogo = false, tranne = '', visti = new Set() } = {}) {
    const voci = this.voci(lingua, mosse, dialogo), protetto = p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ids = [];
    for (const [p, id] of voci) if (tranne === p) visti.add(id);
    const cerca = new RegExp(`(?<![\\p{L}])(${voci.map(([p]) => protetto(p)).join('|')})(?![\\p{L}])`, 'gu');
    return { ids, testo: testo.replace(cerca, parola => {
      const [, id] = voci.find(([p]) => p === parola);
      if (visti.has(id)) return parola;
      visti.add(id);
      return SEGNO + String.fromCharCode(BASE_SEGNO + ids.push(id) - 1) + parola.replaceAll(' ', SPAZIO_FERMO) + FINE_SEGNO;
    }) };
  },
  // Toglie i segni da una riga già andata a capo e dice dove stavano: { pulita, parole: [{ id, prima, parola }] }
  leggi(riga, ids) {
    const parole = [];
    let pulita = '';
    for (let i = 0; i < riga.length; i++) {
      if (riga[i] !== SEGNO) { pulita += riga[i]; continue; }
      const fine = riga.indexOf(FINE_SEGNO, i), parola = riga.slice(i + 2, fine);
      parole.push({ id: ids[riga.charCodeAt(i + 1) - BASE_SEGNO], prima: pulita, parola });
      pulita += parola;
      i = fine;
    }
    return { pulita, parole };
  },
  // Quanto vale una brace: nella run in corso se il Fuochista c'è, altrimenti con il gear che ha adesso
  braci(p) {
    const s = R.inCorso(p.stato) && p.stato.eroi.some(e => e.id === 'fuochista') ? p.stato : R.runDiProva(p.progressi, 'fuochista'), { dannoBrace, massimoBraci, percentoTutti } = R.valoriBraci(s);
    return { dannoBrace, massimoBraci, fiaccaTutti: percentoTutti, ...Object.fromEntries(['fiacca', 'fiaccaForti'].map(k => [k, Math.round(D.generali.braci[k] * 100)])) };
  },
  // Come si divide un colpo con una parata, e quanto Filo può avere l'Assassino con i nodi che ha
  parata(p) {
    const { rimanda, blocco, lui, protetto, solo } = R.valoriParata(), { massimo } = R.valoriPassiva(R.runDiProva(p.progressi, 'assassino'), 'assassino', 'sangueFreddo');
    return { percentoRimanda: rimanda, percentoBlocco: blocco, percentoLui: lui, percentoProtetto: protetto, percentoSolo: solo, massimoFilo: massimo };
  },
  // I massimi della squadra che c'è, quante volte risponde la Gladiatrice, Granito e Provocazione, quanto durano le maledizioni della Prefica e quando arriva la Furia
  dellaSquadra(p) {
    const s = R.inCorso(p.stato) ? p.stato : R.nuovaRun(0, p.progressi), { round, crescita, fine } = D.generali.furia, di = chi => R.runDiProva(p.progressi, chi), pietra = di('pietra'), granito = R.valoriSkill(pietra, 'pietra', 'granito');
    return { massimoPunti: R.puntiMassimi(s), intesaMassima: R.intesaMassima(s), volteFuori: R.valoriPassiva(di('gladiatrice'), 'gladiatrice', 'fuoriTurno').colpi, colpiGranito: granito.colpi, percentoGranito: granito.percento, percentoProvoca: R.valoriSkill(pietra, 'pietra', 'provocazione').percentoRiduce,
             turniFossa: R.valoriSkill(di('prefica'), 'prefica', 'fossa').turni, roundFuria: round, moltFuria: 1 + crescita, fineFuria: fine };
  },
  // Le leggi del Tribunale: quanto costa infrangerle e quando si è assolti, con i buff e i nodi che ci sono
  delTribunale(p) {
    const { percento, energia, reati, serie, percentoAssolto } = R.valoriLeggi(R.inCorso(p.stato) ? p.stato : R.nuovaRun(0, p.progressi));
    return { percentoCondanna: percento, energiaCondanna: energia, massimoReati: reati, serieAssolta: serie, percentoAssolto };
  },
  // Il Pozzo: la moneta, i colpi che attraversano, chi rallenta e chi scotta
  delPozzo() {
    const percento = x => Math.round(x * 100), { danno, massimo } = D.regioni.pozzo.moneta, { lento, scotta } = D.generali.debuff;
    return { percentoDebito: percento(danno), massimoDebiti: massimo, percentoLento: percento(lento), percentoScotta: percento(scotta.parte), massimoScotta: percento(scotta.massimo), percentoPerfora: percento(D.azioniNemici.arpione.perfora),
             percentoGuscio: percento(D.generali.guscio.ignora), percentoLink: percento(D.generali.link.attacco), percentoLinkParte: percento(D.generali.link.parte), massimoLink: D.generali.link.massimo, massimoScottaLink: D.generali.link.scottaMassimo, tornaPreso: percento(D.generali.presi.torna) };
  },
  // La Prefica: che cosa le costa rialzare, quanto dura il morale con i suoi non morti, e Blood Curse. percentoBenedetto: quanto vale adesso una benedizione, che dipende da chi c'è in squadra
  dellaPrefica(p) {
    const percento = x => Math.round(x * 100), { cordoglio } = D.passive, { morale, rivali } = D.generali, { parte, dura } = D.ulti.bloodCurse.sangue, luce = percento(D.skill.benedizione.benedice), nero = percento(cordoglio.benedice);
    const ci = R.inCorso(p.stato) ? p.stato.eroi.map(e => e.id) : [];
    return { percentoLuce: luce, percentoNero: nero, percentoBenedetto: ci.includes('prefica') && !ci.includes('chierica') ? nero : luce, percentoTolta: percento(D.ulti.requiem.nonMorto), percentoFiacca: percento(cordoglio.fiacca),
             turniMorale: morale.turni, percentoLungo: percento(morale.nonMorto), strati: rivali.strati, percentoSangue: percento(parte), turniSangue: dura };
  },
  // Tutti i numeri che una spiegazione può nominare
  valori(p) {
    const T = TESTI[p.lingua], G = D.generali, percento = x => Math.round(x * 100), x = R.inCorso(p.stato) ? p.stato : p.progressi, ulti = D.ulti[x.ulti].torna ?? x.ulti;
    return { ...G, fuocoDanno: R.fuocoDanno(R.inCorso(p.stato) ? p.stato : { ...R.nuovaRun(0, p.progressi), adatta: null }), fuoco: T.ulti.fuocoIncrociato.nome, ulti: T.ulti[ulti].nome, costoUlti: D.ulti[ulti].energia, quandoUlti: p.t('grafica.promessa.' + (D.ulti[ulti].suoTurno ? 'quando' : 'sempre'), { chi: p.nomeEroe(x.guida) }), guadagno: D.skill.fendente.guadagno,
        moltMarchiato: D.skill.affondo.moltMarchiato, usiAgguato: D.skill.agguato.apposta, percentoIntesa: percento(G.intesaDanno), percentoUlti: percento(G.intesaUlti), percentoCritico: percento(G.critProbabilita), percentoCalore: percento(G.caloreDanno), raffredda: D.skill.frecciaGelida.raffredda,
        ...this.delTribunale(p), ...this.delPozzo(), ...this.dellaPrefica(p), ...this.dellaSquadra(p),
        percentoTenacia: percento(1 - G.tenacia.resta), percentoMorale: percento(G.morale.danno), massimoCerone: G.cerone.massimo, percentoCerone: percento(G.cerone.parte), curaCerone: G.cerone.cura, percentoContro: percento(G.contrattacco.blocco), ...this.braci(p), ...this.parata(p), massimoFavore: G.favore.massimo, percentoFavore: percento(G.favore.danno), percentoFavoreNemici: percento(G.favore.nemici), puntiOvazione: G.favore.ovazione.punti, energiaOvazione: G.favore.ovazione.energia, turniSfida: D.azioniNemici.sfida.turni, percentoVetro: percento(G.corazza.subiti), percentoSchegge: percento(G.corazza.rimbalzo), moltEsposto: G.corazza.esposto, percentoSotto: percento(G.rinascita.sotto), percentoFino: percento(G.rinascita.a), percentoMaledetto: R.valoriTratto('pattoSangue').difesa, percentoSchiena: percento(1 - D.ulti.schiena.parte), turniMaledetto: D.tratti.pattoSangue.turni };
  },
  minuscola(frase) { return frase[0].toLowerCase() + frase.slice(1).replace(/\.$/, ''); },
  // { nome, testo } di una parola
  spiega(id, p) {
    const [gruppo, mossa] = id.split('.'), T = TESTI[p.lingua];
    if (!mossa) {
      const adesso = id === 'leggi' && p.leggi ? [['leggeAdesso', p.leggi.attive], ['leggeDopo', p.leggi.prossime]].map(([k, l]) => `${p.t('ui.' + k)}: ${l.map(x => `${p.t(`leggi.${x}.nome`)} (${this.minuscola(p.t(`leggi.${x}.testo`))})`).join(', ') || p.t('ui.nessunaLegge')}\n`).join('') : '';   // davanti alla targa, prima quelle in vigore
      return { nome: T.grafica.glossario[id].nome, testo: adesso + ['testo', ...(T.grafica.glossario[id].conPrefica && p.progressi.reclute.includes('prefica') ? ['conPrefica'] : [])].map(k => p.t(`grafica.glossario.${id}.${k}`, this.valori(p))).join(' ') };   // conPrefica: quello che si legge solo da quando lei c'è
    }
    const chi = D.ulti[mossa]?.di ?? Object.keys(D.personaggi).find(e => D.personaggi[e].skill.includes(mossa) || D.personaggi[e].passiva === mossa);
    const nome = T[gruppo][mossa].nome, corrente = R.inCorso(p.stato) ? p.stato : null;
    const con = D.ulti[mossa]?.con, tutti = [chi, con].filter(Boolean);
    const stato = corrente && tutti.every(x => corrente.eroi.some(e => e.id === x)) ? corrente : con ? R.runInDue(p.progressi, mossa) : chi ? R.runDiProva(p.progressi, chi) : R.nuovaRun(0, p.progressi);
    const valori = gruppo === 'skill' ? R.valoriSkill(stato, chi, mossa) : gruppo === 'passive' ? R.valoriPassiva(stato, chi, mossa) : R.valoriUlti(stato, mossa);
    return { nome: chi ? `${nome} (${tutti.map(x => p.nomeEroe(x)).join(' + ')})` : nome, testo: p.descrivi(stato, gruppo, mossa, valori) };
  },
};

// Il riquadro della spiegazione: sta sopra a tutto e si chiude con un tocco qualsiasi
class Nota extends Mattoni {
  apri(id, partita) {
    this.chiudi();
    this.aperta = id;
    const F = partita.stanza.formato, C = ASPETTO.colori, { nome, testo } = Glossario.spiega(id, partita), l = Math.min(F.largo - 32, testo.length > 420 && F.largo > F.alto ? 430 : 330);   // le più lunghe si allargano: in orizzontale lo spazio in altezza è poco
    const righe = this.aCapo(testo, l - 28), a = righe.length * 15 + 56, x = Math.floor((F.largo - l) / 2), y = Math.floor((F.scena - a) / 2);
    this.scheda(x, y, l, a, C.scheda, C.intesa, this.fondo, 2);
    this.testo(x + 14, y + 11, nome, C.intesa);
    righe.forEach((r, i) => this.testo(x + 14, y + 29 + i * 15, r, C.testo));
    const chiudi = Controller.modo ? partita.t('grafica.controller.chiudi', { tasto: Controller.nome('annulla') }) : partita.t('grafica.toccaPerChiudere');
    this.testo(x + l - 14 - this.larga(chiudi), y + a - 19, chiudi, C.tenue);
  }
  chiudi() { this.aperta = null; this.pulisci(); }
}
