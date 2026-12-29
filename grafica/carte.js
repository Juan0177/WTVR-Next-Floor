/* CARTE: le mosse di chi è di turno girate e mescolate, come carte da gioco, da chi in DATI ha "carte". Che carte sono e come si scambiano lo dicono
   le REGOLE (s.carte.mazzo): qui si vedono scoperte, si girano e si scambiano di posto a due a due, così chi le segue con gli occhi sa dove sono finite. */
class Carte extends Mattoni {
  constructor(stanza) {
    super(stanza, PIANI.pannello + 3);
    this.stanza = stanza;
    this.fondo.setScrollFactor(0);
    this.pezzi.setScrollFactor(0);
    this.fine = null;
  }
  // Restituisce quando si sono fermate. veloce: solo se guarda Auto, perché seguirle è compito di chi gioca
  gioca(mazzo, partita) {
    Object.assign(this, { mazzo, partita, tempo: 0, fatti: 0 });
    return new Promise(fine => { this.fine = fine; this.disegna(); });
  }
  scorri(passo) {
    if (!this.fine) return;
    const { mostra, gira, scambio, pausa } = ASPETTO.carte, { auto, veloce } = this.partita;
    this.tempo += Math.min(50, passo) * (auto && veloce ? 2 : 1);
    const quanti = Math.floor((this.tempo - mostra - gira) / (scambio + pausa)) + 1;
    if (quanti > this.fatti && quanti <= this.mazzo.scambi.length) { this.fatti = quanti; Effetti.fai('soffio'); }
    if (this.tempo >= mostra + gira + this.mazzo.scambi.length * (scambio + pausa)) return this.chiudi();
    this.disegna();
  }
  chiudi() {
    const { fine } = this;
    this.fine = null;
    this.pulisci();
    fine?.();
  }

  disegna() {
    this.pulisci();
    if (!this.fine) return;
    const { posti, largo, alto } = this.partita.pannello.comandi().skill, { mostra, gira, scambio, pausa, alza } = ASPETTO.carte, { prima, scambi } = this.mazzo;
    this.fondo.fillStyle(ASPETTO.colori.fondo); this.fondo.fillRect(posti[0][0], posti[0][1], posti[prima.length - 1][0] + largo - posti[0][0], alto);
    // Prima scoperte, poi si girano: si stringono fino al filo e si riaprono dal dorso
    const t = this.tempo - mostra;
    if (t < gira) {
      const giro = Math.max(0, t) / gira, l = Math.max(2, Math.round(largo * Math.abs(1 - giro * 2)));
      return prima.forEach((id, i) => { const x = posti[i][0] + Math.floor((largo - l) / 2); if (giro < 0.5) this.faccia(x, posti[i][1], l, alto, id); else this.dorso(x, posti[i][1], l, alto); });
    }
    const passo = scambio + pausa, k = Math.min(scambi.length - 1, Math.floor((t - gira) / passo)), q = Math.min(1, (t - gira - k * passo) / scambio), liscio = q * q * (3 - 2 * q), [a, b] = scambi[k];
    // Una passa davanti, un po' più in alto; l'altra dietro, un po' più in basso
    const corre = (da, verso, su) => [Math.round(posti[da][0] + (posti[verso][0] - posti[da][0]) * liscio), posti[da][1] - Math.round(Math.sin(Math.PI * q) * su)];
    const pila = [...posti.slice(0, prima.length).filter((_, i) => i !== a && i !== b), corre(b, a, -alza), corre(a, b, alza)];
    // I disegni stanno tutti sopra alle tinte: la maschera di una carta coperta da un'altra non si disegna
    const libera = (x, i) => pila.slice(i + 1).every(([sopra]) => Math.abs(sopra - x) >= (largo + 13) / 2);
    pila.forEach(([x, y], i) => this.dorso(x, y, largo, alto, true, libera(x, i)));
  }
  faccia(x, y, l, a, id) {
    const C = ASPETTO.colori, nome = this.partita.nomeMossa(id);
    this.scheda(x, y, l, a, C.scheda, C.bordoVivo, this.fondo, 2);
    if (l < ASPETTO.carte.scritta) return;
    this.icona(x + Math.floor((l - 13) / 2), y + a - 21, iconaSkill(this.partita.stato.attore, id));
    this.aCapo(nome, l - 6).slice(0, 2).forEach((t, i) => this.testo(x + Math.floor((l - this.larga(t)) / 2), y + 5 + i * 11, t, C.testo));
  }
}
