/* SALVATAGGIO: conserva i progressi nel browser e su file, con lo stesso testo del prototipo.
   Usa una chiave sua: i progressi del prototipo li legge la prima volta, ne fa una copia e non li tocca mai. */
const Salvataggio = {
  CHIAVE: 'wtvr-next-floor-grafica',
  DEL_PROTOTIPO: 'wtvr-next-floor',

  // Restituisce { letto, avviso, nota }: letto è null se si parte da zero, avviso e nota sono chiavi di TESTI
  carica() {
    if (Prova.attiva) return { letto: null };
    if (this.sincronizzato()) this.segnaSincronizzato();   // prima che il collegamento si possa perdere
    try {
      const mio = localStorage.getItem(this.CHIAVE), testo = mio ?? localStorage.getItem(this.DEL_PROTOTIPO);
      if (testo === null) return { letto: null };
      const letto = R.leggiSalvataggio(testo);
      if (letto) {
        if (mio !== null) this.conserva(mio, letto);
        if (mio === null) {                   // con i progressi arriva anche il collegamento a Drive: il file là è lo stesso
          const drive = localStorage.getItem(this.DEL_PROTOTIPO + '-drive');
          if (drive) localStorage.setItem(this.CHIAVE + '-drive', drive);
        }
        return { letto, nota: letto.tornato ? 'grafica.tornato' : mio === null ? 'grafica.copiati' : null };
      }
      if (mio === null) return { letto: null };           // quello del prototipo resta dov'è
      localStorage.setItem(this.CHIAVE + '-illeggibile', mio);
      localStorage.removeItem(this.CHIAVE + '-drive');    // si riparte da zero: non deve coprire quello di Drive
      return { letto: null, avviso: 'villaggio.illeggibile' };
    } catch { return { letto: null, avviso: 'villaggio.nonSalva' }; }
  },
  // Un salvataggio convertito non si butta: com'era resta qui accanto. Quello di chi è tornato a prima della gilda ha un posto suo, che le versioni dopo non coprono
  conserva(testo, { convertito, tornato }) {
    try {
      if (convertito) localStorage.setItem(this.CHIAVE + '-precedente', testo);
      if (tornato) localStorage.setItem(this.CHIAVE + '-prima-di-ribalta', testo);
    } catch { /* senza spazio si gioca lo stesso */ }
  },
  salva(testo) {
    if (Prova.attiva) return true;           // una prova non si conserva
    try { localStorage.setItem(this.CHIAVE, testo); return true; } catch { return false; }
  },

  leggiDrive() { try { return JSON.parse(localStorage.getItem(this.CHIAVE + '-drive')); } catch { return null; } },
  segnaDrive(x) { try { localStorage.setItem(this.CHIAVE + '-drive', JSON.stringify(x)); } catch { /* si confronterà di nuovo */ } },

  // Se si è mai sincronizzato con Drive. Resta vero anche scollegandosi o con una partita nuova; chi l'ha fatto prima che si segnasse, o dal prototipo, si riconosce dal collegamento
  sincronizzato() {
    if (Prova.attiva) return false;
    try { return !!localStorage.getItem(this.CHIAVE + '-sincronizzato') || [this.CHIAVE, this.DEL_PROTOTIPO].some(k => !!JSON.parse(localStorage.getItem(k + '-drive'))); } catch { return false; }
  },
  segnaSincronizzato() { try { localStorage.setItem(this.CHIAVE + '-sincronizzato', '1'); } catch { /* vale finché il gioco è aperto */ } },

  // .txt e non .json, perché i browser non permettono di condividere i .json con altre app
  nomeFile() {
    const d = new Date(), due = n => String(n).padStart(2, '0');
    return `next-floor-${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}-${due(d.getHours())}${due(d.getMinutes())}.txt`;
  },
  // Sul telefono apre il menu di condivisione, se il browser lo permette; altrimenti scarica il file.
  // Restituisce la chiave dell'esito, o null se si è chiuso il menu senza scegliere
  async esporta(testo) {
    const file = new File([testo], this.nomeFile(), { type: 'text/plain' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return { chiave: 'villaggio.fileCondiviso', file: file.name };
      } catch (e) { if (e.name === 'AbortError') return null; }
    }
    const link = document.createElement('a'), indirizzo = URL.createObjectURL(file);
    Object.assign(link, { href: indirizzo, download: file.name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(indirizzo), 60000);
    return { chiave: 'villaggio.fileCreato', file: file.name };
  },
  // Va chiamata subito dopo il tocco. Restituisce il salvataggio letto, o null se il file non va bene
  importa() {
    const scelta = document.createElement('input');
    scelta.type = 'file';
    return new Promise(ok => {
      scelta.addEventListener('change', async () => {
        const file = scelta.files[0], testo = file && file.size < 1e6 ? await file.text().catch(() => '') : '';
        ok(R.leggiSalvataggio(testo));
      });
      scelta.click();
    });
  },
};
