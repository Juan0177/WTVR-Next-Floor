/* VALUTE: quali si vedono, e dove. In ogni pagina e in ogni posto del borgo solo quelle che lì servono, prese dai progressi; all'aperto tutte.
   Una pagina nuova è una voce in PAGINE, un posto nuovo una in LUOGHI: chi manca le mostra tutte, così non resta mai fuori quella giusta.
   Una valuta nuova è una voce in TUTTE, una in ASPETTO.valute (icona e colore) e una in "valute" di testi.js. */
const Valute = {
  // Solo quelle che esistono già per chi gioca: niente zeri di cose mai viste
  tutte: p => ({
    oro: p.oro, essenza: p.essenza, ...(R.massimoEroi(p) > 1 && p.materiali),
    ...(R.stregaAperta(p) && { lacrime: Object.values(p.lacrime).reduce((t, n) => t + n, 0) }),
    ...(R.substatAperte(p) && { rune: p.rune }),
  }),
  solo: (...nomi) => p => Object.fromEntries(Object.entries(Valute.tutte(p)).filter(([nome]) => nomi.includes(nome))),
  // Che cosa si può ancora portare via da una zona: medaglie e pergamene la torre le dà una volta sola per piano, i Sotterranei sempre
  zona(p, zona) {
    if (zona === 'ondate') return Valute.solo('oro', ...R.MATERIALI)(p);
    if (!D.regioni[zona]) return {};
    const restano = R.pianiDi(zona).some((_, i) => i >= p.scalati[zona] && R.MATERIALI.some(k => R.materialiPiano(zona, i + 1)[k] > 0));
    return Valute.solo('oro', 'essenza', ...(restano ? R.MATERIALI : []))(p);
  },
  // Le lacrime di un'ombra sola: quelle di un'altra lì non servono
  diUna: (p, ombra) => (R.stregaAperta(p) && ombra in p.lacrime ? { lacrime: p.lacrime[ombra] } : {}),
  // Nella sala d'armi dipende dalla sezione: una nuova è una voce qui, { sezione: (progressi, S) => valute }
  BOTTEGA: {},
  pagina: (S, p) => (Valute.PAGINE[S.luogo] || Valute.tutte)(p, S),
  posto: (nome, p) => (Valute.LUOGHI[nome] || Valute.tutte)(p),
};
const NESSUNA = () => ({});
Object.assign(Valute.BOTTEGA, { ulti: Valute.solo('oro'), albero: Valute.solo('essenza'), gear: Valute.solo('oro') });
Valute.PAGINE = {
  negozio: Valute.solo('oro'), fabbro: Valute.solo('oro'), gilda: Valute.solo('oro'), assumi: Valute.solo('oro'), albero: Valute.solo('essenza'), eroi: Valute.solo('medaglie', 'pergamene'),
  strega: (p, S) => Valute.diUna(p, R.fonte(S.ramo)),
  torre: (p, S) => Valute.zona(p, S.regioneScelta),
  tomba: (p, S) => (S.tombaScelta === R.PROVA ? {} : { essenza: p.essenza, ...(R.lacrimePer(p, S.tombaScelta).length && Valute.diUna(p, S.tombaScelta)) }),
  palestra: NESSUNA,
  stampede: Valute.solo('essenza'), vena: Valute.solo('rune'), nani: Valute.solo('rune'), ingaggi: Valute.solo('oro'),
  bottega: (p, S) => (Valute.BOTTEGA[S.parte] || Valute.tutte)(p, S),
  // Qui non si spende e non si guadagna niente
  ...Object.fromEntries(['nuova', 'menu', 'bestiario', 'elencoQuest', 'mappa', 'controlli', 'clausole', 'squadraTorre', 'squadraGilda', 'squadraTomba', 'squadraStampede', 'squadraVena', 'corredo', 'finali', 'daUno', 'abbandona', 'azzera', 'sostituisci', 'scegliDrive'].map(luogo => [luogo, NESSUNA])),
};
Valute.LUOGHI = {
  negozio: Valute.solo('oro'), emporio: Valute.solo('oro'), gilda: Valute.solo('oro'), casa: Valute.solo('medaglie', 'pergamene'), casetta: NESSUNA,
  ribalta: Valute.tutte, ribaltaMagazzini: Valute.solo('oro'), ribaltaOfficina: Valute.solo('oro'), ribaltaAccademia: Valute.solo('essenza'), ribaltaSede: Valute.solo('medaglie', 'pergamene'), ribaltaPalestra: NESSUNA,
  cimitero: Valute.solo('essenza', 'lacrime'), casaStrega: Valute.solo('lacrime'), miniera: Valute.solo('rune'), vena: Valute.solo('rune'),
};

// Icona e numero, una valuta dopo l'altra. In "largo" ci stanno quelle che ci stanno, le altre vanno a capo
const PASSO_VALUTE = { icona: 16, tra: 10, riga: 17 };
Object.assign(Mattoni.prototype, {
  righeValute(quante, largo = Infinity) {
    const { icona, tra } = PASSO_VALUTE, righe = [];
    for (const [nome, n] of Object.entries(quante)) {
      const testo = this.scena.partita.breve(n), l = icona + this.larga(testo) - 1, riga = righe.at(-1);   // -1: il vuoto dopo l'ultima cifra
      if (riga && riga.largo + tra + l <= largo) { riga.voci.push({ nome, testo, x: riga.largo + tra }); riga.largo += tra + l; }
      else righe.push({ voci: [{ nome, testo, x: 0 }], largo: l });
    }
    return righe;
  },
  valute(x, y, righe) {
    righe.forEach(({ voci }, i) => voci.forEach(v => {
      const { icona, colore } = ASPETTO.valute[v.nome], Y = y + i * PASSO_VALUTE.riga;
      this.icona(x + v.x, Y, icona); this.testo(x + v.x + PASSO_VALUTE.icona, Y + 2, v.testo, colore);
    }));
  },
});
