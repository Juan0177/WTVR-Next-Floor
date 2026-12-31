/* POSTI: dove stanno le schede dei personaggi, i punti e le mosse. Una funzione sola, senza disegno: riceve lo spazio del formato (F.comandi in ASPETTO) e quanti si è.
   Le schede stanno tutte su una fila. In orizzontale le mosse sono a destra e prendono ciò che resta, in verticale stanno sotto e prendono tutta la larghezza.
   mosse: quante ne ha chi è di turno. Sono tre, o sei con Promessa da bambini: allora stanno su due file, alte la metà.
   coppia: i posti di John e Jane, che hanno una ulti in due: la sua striscia passa sotto a tutte e due le schede. Vuoto se ce n'è uno solo.
   cambio: con il turno in due, accanto alle mosse c'è il pulsante per far agire l'altro. Il posto lo lasciano le mosse, che si stringono. */
const POSTI = { stacco: 3, scheda: 104, mosse: 0.47, mossa: 150, ulti: 22, cambio: 36 };   // scheda e mossa: larghezza massima; mosse: la parte che resta almeno a loro quando si è in tanti; ulti: quanto è alta la striscia in fondo alla scheda; cambio: quanto è largo il pulsante che fa agire l'altro
function postiScontro({ comandi: { x, y, largo, alto, punti, mosse, altoMosse, inFila } }, quanti, coppia = [], quante = 3, cambio = false) {
  const { stacco } = POSTI, tutte = inFila ? Math.min(quanti * (POSTI.scheda + stacco) - stacco, Math.floor(largo * (1 - POSTI.mosse))) : largo;
  const l = Math.floor((tutte - (quanti - 1) * stacco) / quanti), schede = Array.from({ length: quanti }, (_, i) => [x + i * (l + stacco), y, l, alto]);
  const da = inFila ? x + quanti * (l + stacco) + 7 : x, spazio = x + largo - da - (cambio ? POSTI.cambio + 4 : 0), mossa = Math.min(inFila ? POSTI.mossa : 999, Math.floor((spazio - 8) / 3));
  const su = y + alto - POSTI.ulti, vicini = coppia.length > 1 && coppia.every((c, i) => !i || c === coppia[i - 1] + 1), prima = coppia[0];
  const file = Math.ceil(quante / 3), alta = Math.floor((altoMosse - (file - 1) * stacco) / file);
  return {
    schede,
    striscia: i => [schede[i][0], su, l, POSTI.ulti],                                      // la ulti di uno
    insieme: coppia.length ? [schede[prima][0], su, vicini ? coppia.length * (l + stacco) - stacco : l, POSTI.ulti] : null,
    punti: [da + 2, punti], intesa: da + mossa * 3 + 8 - 2 + (cambio ? POSTI.cambio + 4 : 0),                                // intesa: il suo bordo destro
    skill: { posti: Array.from({ length: file * 3 }, (_, i) => [da + i % 3 * (mossa + 4), mosse + Math.floor(i / 3) * (alta + stacco)]), largo: mossa, alto: alta },
    cambio: cambio ? [da + (mossa + 4) * 3, mosse, POSTI.cambio, altoMosse] : null,
  };
}

// La striscia di una ulti è bassa: si tocca anche tre punti sopra e due sotto
const largaPerIlDito = ([x, y, l, a]) => [x, y - 3, l, a + 5];
