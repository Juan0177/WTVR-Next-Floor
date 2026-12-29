// Auto nella torre: finché una zona non è stata finita una volta c'è solo per chi ha sincronizzato con Google Drive. node --test prove/primo-giro.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { DATI, TESTI, R, Partita } = require('./schermata'), leggi = f => fs.readFileSync(path.join(__dirname, '../grafica', f), 'utf8');
const zone = Object.keys(DATI.regioni).filter(id => !DATI.regioni[id].bravura), niente = () => {};

// La memoria del browser, Salvataggio e Autosave veri; di finto c'è solo il server di Google
function browser(dentro = {}, { file = null, drive = true } = {}) {
  const memoria = new Map(Object.entries(dentro)), localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, String(v)), removeItem: k => memoria.delete(k) };
  const google = { file, prepara: async () => {}, accedi: async () => {}, attivo: () => true, leggi: async () => google.file, impronta: async () => google.file?.md5 ?? null,
    scrivi: async testo => { if (google.rotto) throw Object.assign(new Error(), { tipo: 'errore' }); google.file = { md5: 'm' + testo.length, testo }; return google.file.md5; } };
  const apri = () => {
    const { Salvataggio, Autosave } = new Function('localStorage', 'R', 'Prova', 'GOOGLE_ID_CLIENT', 'creaDrive', 'location', 'document', 'setTimeout', leggi('salvataggio.js') + leggi('drive.js') + '; return { Salvataggio, Autosave };')(
      localStorage, R, { attiva: false }, drive ? 'id' : '', () => google, { protocol: 'https:' }, { addEventListener: niente }, () => 0);
    const p = Object.assign(Object.create(Partita.prototype), { lingua: 'it', progressi: R.nuoviProgressi(), stato: null, scene: [], scoperte: [], riserve: [], schermate: { luogo: 'menu', rifai: niente, vai: niente, sostituisciCon: niente },
      auto: false, occupato: true, monetaChiesta: false, pannello: { disegna: niente }, detto: () => '' });
    p.squadra = p.squadraNuova();
    const { letto } = Salvataggio.carica();
    if (letto) p.progressi = letto.progressi;
    p.autosave = new Autosave(p);
    return p;
  };
  return { apri, memoria, google };
}
const testo = () => R.scriviSalvataggio(R.nuoviProgressi());
const conFinite = (...finite) => { const p = R.nuoviProgressi(); for (const id of finite) p.completate[id] = 1; p.gilda = Object.keys(DATI.gilda.personaggi); return p; };   // le zone in due metà vogliono la gilda
const torre = (p, zona = 'cripta') => Object.assign(p, { stato: R.nuovaRun(7, p.progressi, false, zona) });

test('primoGiro: solo nella torre, e solo dove il boss non è mai caduto', () => {
  for (const [i, id] of zone.entries()) {
    assert.equal(R.primoGiro(R.nuovaRun(7, conFinite(...zone.slice(0, i)), false, id)), true, id);
    assert.equal(R.primoGiro(R.nuovaRun(7, conFinite(...zone.slice(0, i + 1)), false, id)), false, id);
  }
  const p = conFinite();
  assert.equal(R.primoGiro(R.nuovaRun(7, p, false, 'cripta', 1)), false, 'Sotterranei');
  assert.equal(R.primoGiro(R.nuovaRun(7, p, false, 'cripta', 0, 're')), false, 'cimitero');
  for (const k of ['sfida', 'saggio']) assert.equal(R.primoGiro({ ...R.nuovaRun(7, p), [k]: true }), false, k);
});
test('senza sincronizzazione Auto non si accende, con nessun comando, e dice perché', () => {
  for (const lingua of Object.keys(TESTI)) for (const drive of [true, false]) {
    const p = torre(browser({}, { drive }).apri());
    p.lingua = lingua; p.cambiaAuto();
    assert.equal(p.auto, false); assert.equal(p.senzaAuto, true);
    assert.equal(p.detto(), p.t(drive ? 'grafica.primoGiro.conDrive' : 'grafica.primoGiro.senzaDrive'));
    assert.doesNotMatch(p.detto(), /undefined|grafica\./);
    assert.equal(/Drive/.test(p.detto()), drive, 'Drive si nomina solo dove c\'è');
  }
});
test('nella Casa resta la sua frase, anche dopo una sincronizzazione', () => {
  const p = browser({ 'wtvr-next-floor-grafica-drive': '{"md5":"a","testo":"b"}' }).apri();
  p.stato = { ...R.nuovaRun(7, p.progressi), conti: {} };
  p.cambiaAuto();
  assert.equal(p.auto, false); assert.equal(p.detto(), p.t('grafica.casa.senzaAuto'));
});
test('in una zona già finita Auto c\'è', () => {
  const p = browser().apri();
  p.progressi = conFinite('cripta'); torre(p).cambiaAuto();
  assert.equal(p.auto, true);
});
test('il primo collegamento riuscito dà Auto, e resta dopo aver chiuso il gioco', async () => {
  const b = browser(), p = torre(b.apri());
  assert.equal(p.senzaAuto, true);
  await p.autosave.collega();
  await new Promise(setImmediate);
  assert.ok(b.google.file); assert.equal(p.senzaAuto, false);
  assert.equal(torre(b.apri()).senzaAuto, false);
});
test('un collegamento che non arriva a salvare non basta', async () => {
  const b = browser(), p = torre(b.apri());
  b.google.rotto = true;
  await p.autosave.collega();
  await new Promise(setImmediate);
  assert.equal(p.senzaAuto, true); assert.equal(torre(b.apri()).senzaAuto, true);
});
test('chi ha sincronizzato prima di questa regola è riconosciuto, anche dal prototipo o con un salvataggio illeggibile', () => {
  const vecchio = JSON.stringify({ md5: 'a', testo: 'b' });
  for (const [come, dentro] of Object.entries({
    grafica: { 'wtvr-next-floor-grafica': testo(), 'wtvr-next-floor-grafica-drive': vecchio },
    prototipo: { 'wtvr-next-floor': testo(), 'wtvr-next-floor-drive': vecchio },
    'prototipo, poi Nuova partita qui': { 'wtvr-next-floor-grafica': testo(), 'wtvr-next-floor-grafica-drive': 'null', 'wtvr-next-floor-drive': vecchio },
    illeggibile: { 'wtvr-next-floor-grafica': '{rotto', 'wtvr-next-floor-grafica-drive': vecchio },
  })) {
    const b = browser(dentro);
    assert.equal(torre(b.apri()).senzaAuto, false, come);
    assert.equal(torre(b.apri()).senzaAuto, false, `${come}, riaprendo`);
  }
  assert.equal(torre(browser({ 'wtvr-next-floor-grafica': testo(), 'wtvr-next-floor-grafica-drive': 'null' }).apri()).senzaAuto, true, 'null vuol dire scollegato, non sincronizzato');
});
test('Nuova partita scollega Drive ma non fa dimenticare la sincronizzazione', () => {
  const b = browser({ 'wtvr-next-floor-grafica': testo(), 'wtvr-next-floor-grafica-drive': '{"md5":"a","testo":"b"}' });
  b.apri().autosave.scollega();
  assert.equal(b.memoria.get('wtvr-next-floor-grafica-drive'), 'null');
  assert.equal(torre(b.apri()).senzaAuto, false);
});
test('chi arriva con Auto già acceso, per esempio dal cimitero, lo trova spento', () => {
  const p = torre(browser().apri()), finta = new Proxy({}, { get: () => () => finta });
  Object.assign(p, { auto: true, vista: new Map(), stanza: { ...Object.fromEntries(['svuota', 'entra', 'ambiente', 'siedi'].map(k => [k, niente])), parata: finta, carte: finta, qte: finta, regia: finta },
    pannello: { disegna: niente, disponi: niente, interrompiTurni: niente }, schermate: { chiudi: niente }, allinea: niente, ciclo: niente });
  p.piano();
  assert.equal(p.auto, false);
});
