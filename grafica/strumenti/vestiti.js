/* VESTITI: come ogni pezzo di gear cambia chi lo porta. Sono ritocchi agli stili di disegna.js: ciò che non è scritto resta com'è.
   Un elenco ha una voce per livello, da 0 (non ancora rinforzato, uguale a prima); i pezzi unici ne hanno una sola, valida per tutti i livelli.
   Livello 1 e 2 sono di ferro e acciaio, poi ognuno prende il colore della zona che lo porta in negozio: 3 Cripta, 4 Fucina, 5 Castello.
   Un pezzo nuovo vuole una voce qui e una in "gear", dentro aspetto.js.
   Armi: lama, lamaOmbra, guardia, cuore, larga, pomo, disco, denti, legno, punte, punteLunghe, filo, impugnatura, corda, dardo, globo, anello, corna, ferro, nocche, scia
   Armature: spalla [colore, ombra, luce, raggio], petto [colore, ombra, luce], gemma, grata, venature, manto, mantoLungo, bordoManto, orloManto, bavero, balza, stola, grembiule, borchie */
const [FERRO, ACCIAIO, CRIPTA, RAME, ORO] = [['#9aa0b2', '#646a80', '#ccd2e0'], ['#bcc4d6', '#747c94', '#f4f8ff'], ['#7c8ed4', '#485496', '#bccaff'], ['#d47c3e', '#8c4624', '#ffb870'], ['#f2ca5c', '#a87a2c', '#fff4c0']];
const spalla = (m, r) => [...m, r];

module.exports = {
  john: {
    spada: [{}, { lama: '#eef3fb', guardia: ACCIAIO[0] }, { lama: '#f4f8ff', guardia: ORO[0], pomo: '#e0482a' },
      { lama: CRIPTA[2], lamaOmbra: CRIPTA[1], cuore: '#ffffff', guardia: ACCIAIO[0], pomo: CRIPTA[0], scia: '#bccaff' },
      { lama: '#ffc27a', lamaOmbra: '#c2481f', cuore: '#fff0b8', guardia: '#5a4238', pomo: '#ff8a3c', larga: 4, scia: '#ff9a4a' },
      { lama: '#ffffff', lamaOmbra: '#d8b04c', cuore: '#9fe6f6', guardia: ORO[0], pomo: '#9fe6f6', larga: 4, scia: '#fff0b0' }],
    cannone: [{ lama: '#c8f0fa', lamaOmbra: '#e0607c', cuore: '#ff7a94', guardia: '#e0607c', larga: 5, scia: '#ff9ab0' }],
    zannaRe: [{ lama: '#efe6cc', lamaOmbra: '#a08c6c', guardia: '#8c2f4b', pomo: '#f4c64a', denti: '#efe6cc', larga: 4, scia: '#efe6cc' }],
    lamaCampionessa: [{ lama: '#ffe08a', lamaOmbra: '#c0862c', guardia: '#d8463c', pomo: '#d8463c', larga: 4, scia: '#ffd45a' }],
    lamaVetro: [{ lama: '#bfeaf6', lamaOmbra: '#5fa8cc', cuore: '#ffffff', guardia: '#a890d0', pomo: '#e0607c', larga: 4, scia: '#bfeaf6' }],
    lamaMeridiana: [{ lama: '#f0c45a', lamaOmbra: '#3a4690', cuore: '#fff6d0', guardia: '#f0c45a', disco: '#3a4690', pomo: '#3a4690', larga: 4, scia: '#ffe08a' }],
    corazza: [{}, { spalla: spalla(FERRO, 2.5) }, { spalla: spalla(ACCIAIO, 3), petto: ACCIAIO }, { spalla: spalla(CRIPTA, 3), petto: CRIPTA, bracci: CRIPTA[0] },
      { spalla: spalla(RAME, 3.5), petto: RAME, bracci: RAME[0], gemma: '#ffe08a' }, { spalla: spalla(ORO, 3.5), petto: ACCIAIO, bracci: ORO[0], gemma: '#7fd4ee', stivali: '#8a6a3a' }],
    piastra: [{ spalla: ['#7a5a58', '#4a3438', '#d47c3e', 4], petto: ['#7a5a58', '#4a3438', '#d47c3e'], grata: '#ff9a3c', bracci: '#7a5a58', stivali: '#4a3438' }],
  },
  jane: {
    arco: [{}, { punte: FERRO[2] }, { punte: ORO[0], impugnatura: '#e8dcc0' }, { legno: '#5a64a8', punte: CRIPTA[2], impugnatura: ACCIAIO[0], dardo: '#bccaff' },
      { legno: '#7a3a26', punte: RAME[2], filo: '#ff8a3c', impugnatura: RAME[0], dardo: '#ffb35c' }, { legno: '#f0e4c8', punte: ORO[0], punteLunghe: 4, filo: '#ffffff', impugnatura: ORO[0], corda: '#9fe6f6', dardo: '#9fe6f6' }],
    arcoOttone: [{ legno: '#d8a040', punte: '#fff0b0', filo: '#8a5a24', impugnatura: '#5a4238', punteLunghe: 2, dardo: '#ffd27a' }],
    arcoCristallo: [{ legno: '#8fd0e8', punte: '#ffffff', filo: '#e4fbff', impugnatura: '#e0607c', punteLunghe: 4, corda: '#ffffff', dardo: '#bfeaf6' }],
    arcoMeteora: [{ legno: '#3a4690', punte: '#ffe08a', filo: '#ff9a4a', impugnatura: '#f0c45a', punteLunghe: 4, corda: '#fff0b0', dardo: '#ffb35c' }],
    mantello: [{}, { manto: '#7a5a40', mantoOmbra: '#523a2a', bordoManto: '#a8845c', bavero: ['#7a5a40', '#a8845c'], mantoLungo: 0.5 }, { manto: '#6f7f52', mantoOmbra: '#48563a', bordoManto: ACCIAIO[0], bavero: ['#6f7f52', ACCIAIO[0]], mantoLungo: 0.65 },
      { manto: '#54619e', mantoOmbra: '#36406e', bordoManto: CRIPTA[2], bavero: ['#54619e', CRIPTA[2]], orloManto: CRIPTA[2], mantoLungo: 0.75 }, { manto: '#9a4428', mantoOmbra: '#642a1e', bordoManto: RAME[2], bavero: ['#9a4428', RAME[2]], orloManto: RAME[2], mantoLungo: 0.85 },
      { manto: '#e8ecf4', mantoOmbra: '#a4b0cc', bordoManto: ORO[0], bavero: ['#e8ecf4', ORO[0]], orloManto: ORO[0], mantoLungo: 0.92 }],
    veloRe: [{ manto: '#8c2f4b', mantoOmbra: '#571b33', bordoManto: '#f0c454', bavero: ['#8c2f4b', '#f0c454'], orloManto: '#c25670', mantoLungo: 0.85 }],
    mantoApplausi: [{ manto: '#d8463c', mantoOmbra: '#96282c', bordoManto: '#ffe08a', bavero: ['#d8463c', '#ffe08a'], orloManto: '#ffe08a', stelle: '#ffd9a0', mantoLungo: 0.92 }],
  },
  chierica: {
    bastone: [{}, { anello: FERRO[2] }, { anello: ORO[0], corna: 0 }, { legno: '#6a6ea8', anello: ACCIAIO[2], globo: '#bccaff' }, { legno: '#7a3a26', anello: RAME[2], globo: '#ffb35c', globoLuce: '#fff0b8', corna: 2 },
      { legno: '#f0e4c8', anello: ORO[0], globo: '#9fe6f6', corna: 3 }],
    scettroTrionfo: [{ legno: '#e0b04c', anello: '#8fbf5a', globo: '#f0685a', globoLuce: '#ffe0c0', corna: 4 }],
    veste: [{}, { balza: ['#f4ecd2', '#ffffff'] }, { balza: ['#f4ecd2', ORO[0]], stola: ['#f4ecd2', '#ffffff'] }, { balza: [CRIPTA[0], CRIPTA[2]], stola: [CRIPTA[2], '#ffffff'], spalla: spalla(CRIPTA, 2.5) },
      { balza: [RAME[1], RAME[2]], stola: [RAME[2], '#ffe0b0'], spalla: spalla(RAME, 2.5), bracci: '#ffe0b0' }, { balza: ['#ffffff', ORO[0]], stola: ['#ffffff', ORO[0]], spalla: spalla(ORO, 3), cinta: ORO[0] }],
    vesteBrace: [{ veste: '#c4502c', vesteOmbra: '#7e2c20', vesteLuce: '#ff9a4a', balza: ['#ff9a3c', '#ffe08a'], cinta: '#ffe08a', bracci: '#5a3430' }],
    vesteRosone: [{ veste: '#5c86b8', vesteOmbra: '#3a5684', vesteLuce: '#bfeaf6', vetro: ['#e0607c', '#f4d27a', '#6cb88c', '#a890d0'], cinta: '#fbf4e0', spalla: ['#bfeaf6', '#6aa8c8', '#ffffff', 2.5] }],
    mantoStellato: [{ manto: '#33407c', mantoOmbra: '#212a58', bordoManto: '#f0c45a', orloManto: '#f0c45a', stelle: '#fff0b0', mantoLungo: 0.92, balza: ['#33407c', '#f0c45a'] }],
  },
  pietra: {
    pugni: [{}, { nocche: FERRO }, { nocche: [...ACCIAIO, true] }, { nocche: [...CRIPTA, true] }, { nocche: [...RAME, true] }, { nocche: [...ORO, true] }],
    pugniSpecchio: [{ nocche: ['#bfeaf6', '#6aa8c8', '#ffffff', true] }],
    lastra: [{}, { spalla: ['#7e8494', '#565c6e', '#b9beca', 3] }, { spalla: spalla(ACCIAIO, 3.5), petto: ACCIAIO }, { spalla: spalla(CRIPTA, 3.5), petto: CRIPTA, gemma: '#ffffff' },
      { spalla: spalla(RAME, 4), petto: ['#5a4238', '#3a2a28', RAME[2]], venature: '#ff8a3c' }, { spalla: spalla(ORO, 4), petto: ['#e8ecf4', '#a4b0cc', ORO[0]], gemma: '#7fd4ee' }],
    cuoreMarmo: [{ pelle: '#eceaf0', pelleOmbra: '#a8a4b8', veste: '#dcdae4', vesteOmbra: '#9a96ac', vesteLuce: '#ffffff', bracci: '#e4e2ec', venature: '#b4a4c0', petto: ['#eceaf0', '#b4b0c4', '#ffffff'], gemma: '#e0485c' }],
    quadrante: [{ orologio: ['#f0c45a', '#fff6dc', '#4e2a22'], spalla: ['#3a4690', '#262f68', '#f0c45a', 3.5] }],
  },
  gladiatrice: {
    gemelle: [{}, { guardia: ACCIAIO[0], lama: '#ffffff' }, { guardia: ORO[0], pomo: '#d8463c', lama: '#ffffff' }, { lama: CRIPTA[2], lamaOmbra: CRIPTA[1], cuore: '#ffffff', guardia: ACCIAIO[0], scia: '#bccaff' },
      { lama: '#ffc27a', lamaOmbra: '#c2481f', cuore: '#fff0b8', guardia: '#5a4238', pomo: '#ff8a3c', scia: '#ff9a4a' }, { lama: '#ffffff', lamaOmbra: '#d8b04c', cuore: '#9fe6f6', guardia: ORO[0], pomo: '#9fe6f6', scia: '#fff0b0' }],
    gemelleSchegge: [{ lama: '#bfeaf6', lamaOmbra: '#5fa8cc', cuore: '#ffffff', guardia: '#e0607c', pomo: '#a890d0', denti: '#e4fbff', scia: '#bfeaf6' }],
    lancette: [{ lama: '#3a4690', lamaOmbra: '#f0c45a', guardia: '#f0c45a', disco: '#fff6dc', scia: '#ffe08a' }],
    cuoio: [{}, { spalla: ['#8a5a34', '#5a3a24', '#c08a54', 2.5] }, { spalla: ['#8a5a34', '#5a3a24', ORO[0], 3], petto: ['#8a5a34', '#5a3a24', '#c08a54'] }, { spalla: spalla(CRIPTA, 3), petto: CRIPTA, gonna: '#3a3f6e' },
      { spalla: spalla(RAME, 3), petto: RAME, gonna: '#6a2a20', gemma: '#ffe08a' }, { spalla: spalla(ORO, 3.5), petto: ORO, gonna: '#f0e4c8', gemma: '#7fd4ee' }],
  },
  fuochista: {
    pala: [{}, { filo: FERRO[2] }, { filo: '#ffffff', anello: ORO[0] }, { legno: '#5a5a90', ferro: CRIPTA[0], ferroLuce: CRIPTA[2], filo: '#ffffff', anello: ACCIAIO[2], scia: '#bccaff' },
      { ferro: RAME[0], ferroLuce: RAME[2], filo: '#ffe08a', anello: '#ff8a3c', scia: '#ff9a4a' }, { legno: '#f0e4c8', ferro: ORO[0], ferroLuce: ORO[2], filo: '#ffffff', anello: '#7fd4ee', scia: '#fff0b0' }],
    palaCristallo: [{ legno: '#a890d0', ferro: '#8fd0e8', ferroLuce: '#ffffff', filo: '#e4fbff', anello: '#e0607c', scia: '#bfeaf6' }],
    palaCometa: [{ legno: '#c08a34', ferro: '#3a4690', ferroLuce: '#a4b0f4', filo: '#ffe08a', anello: '#ffe08a', scia: '#a4b0f4' }],
    grembiule: [{}, { grembiule: ['#6a4a3a', '#b08a64'] }, { grembiule: ['#6a4a3a', '#b08a64'], borchie: ACCIAIO[2], spalla: spalla(ACCIAIO, 3) }, { grembiule: ['#3f477a', CRIPTA[2]], borchie: '#ffffff', spalla: spalla(CRIPTA, 3) },
      { grembiule: ['#8c3a22', RAME[2]], borchie: '#ffe08a', spalla: spalla(RAME, 3.5) }, { grembiule: ['#e8dcc0', ORO[0]], borchie: ORO[1], spalla: spalla(ORO, 3.5) }],
  },
  assassino: {
    stiletti: [{}, { guardia: ACCIAIO[2] }, { guardia: ORO[0], pomo: '#a83a44' }, { lama: CRIPTA[2], lamaOmbra: CRIPTA[1], guardia: ACCIAIO[0], scia: '#bccaff' }, { lama: '#ffc27a', lamaOmbra: '#c2481f', guardia: '#8c4624', scia: '#ff9a4a' },
      { lama: '#ffffff', lamaOmbra: '#5fc4e0', guardia: ORO[0], pomo: '#9fe6f6', scia: '#d4f6ff' }],
    mezzanotte: [{ lama: '#4a56b0', lamaOmbra: '#f0c45a', cuore: '#dfe6ff', guardia: '#f0c45a', pomo: '#f0c45a', scia: '#a4b0f4' }],
    mantoNotte: [{}, { bordoManto: ACCIAIO[2], orloManto: FERRO[0] }, { bordoManto: ACCIAIO[2], orloManto: ACCIAIO[0], spalla: spalla(ACCIAIO, 2.5) }, { manto: '#3c3a80', mantoOmbra: '#262454', bordoManto: CRIPTA[2], orloManto: CRIPTA[0], spalla: spalla(CRIPTA, 2.5) },
      { manto: '#5c2430', mantoOmbra: '#3a1620', bordoManto: RAME[2], orloManto: RAME[0], spalla: spalla(RAME, 3) }, { manto: '#1c2048', mantoOmbra: '#10122c', bordoManto: ORO[0], orloManto: ORO[0], stelle: '#fff0b0', spalla: spalla(ORO, 3) }],
  },
};
