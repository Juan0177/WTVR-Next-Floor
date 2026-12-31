/* PAGINA DELL'EDITOR DEI SALVATAGGI: apre il file, mostra che cosa cambia e lo ridà. Le modifiche le fa sempre logica.js (E), che restituisce ciò che il gioco leggerebbe davvero.
   A ogni modifica si ricostruisce tutta la pagina in memoria e si cambia solo ciò che è diverso (unisci), così restano dove sono lo scorrimento, il campo in uso e il tocco a metà.
   I salvataggi arrivano da fuori: ogni testo entra come testo, mai come HTML. */
const R = creaRegole(DATI), D = R.dati, E = creaEditor({ DATI, R }), Q = creaQuest({ DATI, R, E, Quest, ASPETTO });
// I testi della gilda insieme agli altri, come in grafica/partita.js
for (const t of Object.values(TESTI)) {
  for (const [k, voci] of Object.entries(t.gilda)) if (t[k]) Object.assign(t[k], voci);
  for (const [id, { nome }] of Object.entries(t.gilda.personaggi)) t.rami[id] = nome;
}

const CHIAVE = 'wtvr-next-floor-grafica', COPIA = CHIAVE + '-prima-dell-editor';      // le uniche due che si toccano; la prima è quella di grafica/salvataggio.js
const TANTI = 999999999, TROPPO = 5e6, GRUPPI = ['zone', 'valute', 'personaggi', 'gear', 'altro'], TUTTO = '*';
const S = {
  lingua: /^it/i.test(navigator.language) ? 'it' : 'en', linguaScelta: false,
  stato: null, segno: null, passato: [], salvato: null, nome: '', origine: null,       // segno: per il nome del file. salvato: l'ultimo stato scaricato o rimesso
  letto: null, messo: false, conflitto: false,                                         // letto: che cosa c'è nel browser, per quanto ne sappiamo
  zona: '', massimo: false, rapide: new Map(), fatto: null, aperte: new Set(),
  chi: 'lui', gearDi: 'lui', cerca: '', pezzi: new Set(), quest: new Set(), ramo: 'lui',
};

// --- Parole ------------------------------------------------------------
const T = () => TESTI[S.lingua], nomeEroe = id => String(S.stato?.altro.squadra?.nomi?.[id] ?? '').trim().slice(0, 10) || T().personaggi[id].nome;
const leggi = (chiave, valori) => traduci(S.lingua, chiave, { ...Object.fromEntries(E.eroi.map(id => [id, nomeEroe(id)])), ...valori });
const t = (chiave, valori) => leggi('editor.' + chiave, valori), cifre = n => String(n).replace(/\B(?=(\d{3})+$)/g, T().migliaia);
const nome = (gruppo, id) => (typeof T()[gruppo][id] === 'string' ? leggi(`${gruppo}.${id}`) : leggi(`${gruppo}.${id}.nome`));
const nomeZona = id => nome('regioni', id), livelloGear = n => { const { livello, oltre } = R.livelloGear(n); return livello + (oltre ? ` +${oltre}` : ''); };
const nomeRamo = id => (D.bottega.rami[id] ? t('albero.ulti', { nome: nome('rami', id) }) : nome('rami', id));
const testiQuest = () => ({ t: leggi, nomeEroe, nomeRegione: nomeZona, nomeCapo: id => nome('nemici', id), cifra: n => traduci(S.lingua, 'numero', { n }) });
const semplice = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const perFile = s => semplice(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const zonaPerFile = id => { const { nome: n, breve } = T().regioni[id]; return perFile(breve.endsWith('.') ? n.replace(/^(the|il|lo|la) |^l'/i, '') : breve); };

// --- Pezzi di pagina -----------------------------------------------------
const GESTI = ['onclick', 'onchange', 'oninput'];
function el(tipo, attributi, ...figli) {
  const n = document.createElement(tipo), { value, checked, ...altri } = attributi || {};
  for (const [k, v] of Object.entries(altri)) if (GESTI.includes(k)) n[k] = v; else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  n.append(...figli.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== ''));
  if (value !== undefined) n.value = value;
  if (checked !== undefined) n.checked = checked;
  return n;
}
// Rende vecchio uguale a nuovo tenendo i nodi che ci sono già. Quelli con data-k si riconoscono da lì, gli altri dall'ordine
function unisci(vecchio, nuovo) {
  if (vecchio.nodeType === Node.TEXT_NODE) { if (vecchio.data !== nuovo.data) vecchio.data = nuovo.data; return; }
  for (const { name } of [...vecchio.attributes]) if (!nuovo.hasAttribute(name)) vecchio.removeAttribute(name);
  for (const { name, value } of nuovo.attributes) if (vecchio.getAttribute(name) !== value) vecchio.setAttribute(name, value);
  for (const k of GESTI) vecchio[k] = nuovo[k];
  const chiave = n => n.dataset?.k, prima = [...vecchio.childNodes], conChiave = new Map(prima.filter(chiave).map(n => [chiave(n), n])), resto = prima.filter(n => !chiave(n)), usati = new Set();
  const dopo = [...nuovo.childNodes].map(n => {
    const v = chiave(n) ? conChiave.get(chiave(n)) : resto.shift();
    if (!v || v.nodeName !== n.nodeName) return n;
    usati.add(v);
    unisci(v, n);
    return v;
  });
  for (const n of prima) if (!usati.has(n)) n.remove();
  dopo.forEach((n, i) => { if (vecchio.childNodes[i] !== n) vecchio.insertBefore(n, vecchio.childNodes[i] || null); });
  if (vecchio.type === 'checkbox') vecchio.checked = nuovo.checked;
  else if (['INPUT', 'SELECT'].includes(vecchio.nodeName) && vecchio.value !== nuovo.value) vecchio.value = nuovo.value;
}
const bottone = (testo, onclick, altro) => el('button', { type: 'button', onclick, ...altro }, testo);
const voce = (k, etichetta, dentro) => el('label', { class: 'voce', 'data-k': k }, el('span', null, etichetta), dentro);
// opzioni: [valore, testo], oppure { gruppo, voci }
const opzione = ([value, testo]) => el('option', { value: String(value) }, testo);
const menu = (valore, opzioni, fai, altro) => el('select', { value: String(valore), onchange: e => fai(e.target.value), ...altro }, opzioni.map(o => (Array.isArray(o) ? opzione(o) : el('optgroup', { label: o.gruppo }, o.voci.map(opzione)))));
const scelta = (k, etichetta, valore, opzioni, fai) => voce(k, etichetta, menu(valore, opzioni, fai));
const spunta = (k, testo, checked, fai, { nota, disabled = false } = {}) => el('label', { class: 'spunta', 'data-k': k }, el('input', { type: 'checkbox', checked, disabled, onchange: e => fai(e.target.checked) }), el('span', null, testo, nota && el('small', null, nota)));
function numero(k, etichetta, valore, fai, { da = 0, a = TANTI, max = false } = {}) {
  const campo = el('input', { type: 'number', inputmode: 'numeric', min: da, max: a, step: 1, value: valore, onchange: e => {
    const n = e.target.value.trim() === '' ? NaN : Number(e.target.value);
    if (n === valore) return;
    if (!Number.isInteger(n) || n < da || n > a) { avvisa(t('numero', { da: cifre(da), a: cifre(a) }), true); return disegna(); }
    cambia(p => fai(p, n));
  } });
  if (!max) return voce(k, etichetta, campo);
  return el('div', { class: 'voce', 'data-k': k }, el('span', null, etichetta), el('div', { class: 'con' }, (campo.setAttribute('aria-label', etichetta), campo),
    bottone(t('massimo'), () => cambia(p => fai(p, a)), { disabled: valore === a, 'aria-label': `${t('massimo')}: ${etichetta}` })));
}
const fino = (n, testo = String) => Array.from({ length: n + 1 }, (_, i) => [i, testo(i)]);
const aggiungi = (lista, ...ids) => { for (const id of ids) if (!lista.includes(id)) lista.push(id); };
const senza = (lista, ...ids) => lista.filter(id => !ids.includes(id));

let orologio;
function avvisa(testo, male = false) {
  const a = document.getElementById('avviso');
  clearTimeout(orologio);
  a.className = male ? 'male' : '';
  a.textContent = testo;
  a.onclick = () => { a.textContent = ''; };
  orologio = setTimeout(a.onclick, 8000);
}

// --- Che cosa succede ----------------------------------------------------
const leggiBrowser = k => { try { return localStorage.getItem(k); } catch { return null; } };
const cambiato = () => !!S.stato && S.stato !== S.salvato;
function apri(testo, da) {
  let stato = null;
  try { stato = E.apri(testo); } catch { /* resta null */ }
  if (!stato) { avvisa(t(da.origine === 'browser' ? 'illeggibileBrowser' : 'illeggibile'), true); return; }
  if (cambiato() && !confirm(t('esci'))) return;
  comincia(stato, da);
}
function comincia(stato, { origine, nome: n, letto = null }) {
  if (!stato.altro || typeof stato.altro !== 'object') stato.altro = {};
  Object.assign(S, { stato, salvato: stato, segno: null, passato: [], origine, nome: n, letto, messo: false, conflitto: false, zona: '', massimo: false, rapide: new Map(), fatto: null, chi: 'lui', gearDi: 'lui', ramo: 'lui', cerca: '' });
  S.aperte.clear(); S.pezzi.clear(); S.quest.clear();
  if (!S.linguaScelta && Object.hasOwn(TESTI, stato.altro.lingua)) S.lingua = stato.altro.lingua;
  avvisa('');
  disegna();
  scrollTo(0, 0);
}
async function apriFile(file) {
  if (!file) return;
  const testo = file.size < TROPPO ? await file.text().catch(() => '') : '';
  apri(testo, { origine: 'file', nome: file.name.replace(/\.[^.]*$/, '') || t('barra.nome') });
}
function scegliFile() {
  const campo = document.createElement('input');
  campo.type = 'file';
  campo.addEventListener('change', () => apriFile(campo.files[0]));
  campo.click();
}
const daBrowser = (chiave = CHIAVE) => apri(leggiBrowser(chiave) ?? '', { origine: 'browser', nome: t('barra.nome'), letto: leggiBrowser(CHIAVE) });

function metti(stato, segno) {
  S.passato.push({ stato: S.stato, segno: S.segno });
  Object.assign(S, { stato, segno, fatto: null });
}
// Ogni modifica a mano passa di qui. Restituisce se è andata
function cambia(fai) {
  const r = E.cambia(S.stato, fai), buono = r && E.scrivi(r.stato) !== E.scrivi(S.stato);
  if (buono) metti(r.stato, S.segno || { tipo: 'modificato' });
  const detto = !buono ? t('rifiutato') : [r.runChiusa && t('runChiusa'), r.ripartenzaPersa && t('ripartenzaPersa')].filter(Boolean).join(' ');
  avvisa(detto, !buono);
  disegna();
  return !!buono;
}
function annulla() {
  const prima = S.passato.pop();
  if (!prima) return;
  Object.assign(S, prima, { fatto: null });
  avvisa(t('annullato'));
  disegna();
}
function applica(stato) {
  metti(stato, S.zona === TUTTO ? { tipo: 'tutto' } : { tipo: 'prima', zona: S.zona });
  Object.assign(S, { fatto: S.zona, zona: '', massimo: false, rapide: new Map() });
  avvisa('');
  disegna();
  document.getElementById('riporta').scrollIntoView({ block: 'start' });
}
const nomeFile = () => S.nome + (S.segno ? '-' + (S.segno.tipo === 'prima' ? t('file.prima', { zona: zonaPerFile(S.segno.zona) }) : t('file.' + S.segno.tipo)) : '') + '.txt';
// Come esporta() di grafica/salvataggio.js: sul telefono il menu di condivisione, altrimenti il file
async function scarica() {
  const { stato } = S, file = new File([E.scrivi(stato)], nomeFile(), { type: 'text/plain' });
  const fatto = chiave => { S.salvato = stato; avvisa(t(chiave, { file: file.name })); };
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return fatto('condiviso'); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const link = document.createElement('a'), indirizzo = URL.createObjectURL(file);
  Object.assign(link, { href: indirizzo, download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(indirizzo), 60000);
  fatto('scaricato');
}
function rimetti() {
  const adesso = leggiBrowser(CHIAVE);
  if (adesso !== S.letto && !S.conflitto) { S.conflitto = true; return disegna(); }     // il gioco ha salvato intanto: prima lo si dice
  const testo = E.scrivi(S.stato);
  try {
    if (adesso !== null && !(S.messo && adesso === S.letto)) localStorage.setItem(COPIA, adesso);   // la copia non è mai qualcosa che abbiamo messo noi
    localStorage.setItem(CHIAVE, testo);
  } catch { return avvisa(t('nonScrive'), true); }
  Object.assign(S, { letto: testo, messo: true, conflitto: false, salvato: S.stato });
  avvisa('');
  disegna();
}
// Un'altra scheda ha scritto il salvataggio: è il gioco ancora aperto
addEventListener('storage', e => {
  if (e.key !== CHIAVE && e.key !== null) return;
  if (S.stato && S.origine === 'browser') S.conflitto = leggiBrowser(CHIAVE) !== S.letto;
  disegna();
});
addEventListener('beforeunload', e => { if (cambiato()) e.preventDefault(); });
let sopra = 0;
const conFile = e => [...(e.dataTransfer?.types || [])].includes('Files');
for (const [quando, fai] of Object.entries({ dragenter: () => { sopra++; }, dragleave: () => { sopra--; }, dragover: () => {}, drop: e => { sopra = 0; apriFile(e.dataTransfer.files[0]); } }))
  addEventListener(quando, e => { if (!conFile(e)) return; e.preventDefault(); fai(e); document.body.classList.toggle('sopra', sopra > 0); });

// --- Le parti della pagina -----------------------------------------------
const testata = () => el('header', { 'data-k': 'testata' }, el('h1', null, t('titolo')), el('div', { class: 'lingue', role: 'group', 'aria-label': t('lingua') },
  Object.keys(TESTI).map(l => bottone(l.toUpperCase(), () => { Object.assign(S, { lingua: l, linguaScelta: true }); avvisa(''); disegna(); }, { 'aria-pressed': String(S.lingua === l), lang: l }))));

const inizio = () => el('section', { class: 'riquadro primo', 'data-k': 'inizio' }, el('p', null, t('inizio.cosa')),
  el('div', { class: 'scelte' }, bottone(t('inizio.apri'), scegliFile, { class: 'forte', 'data-k': 'file' }),
    leggiBrowser(CHIAVE) !== null && bottone(t('inizio.browser'), () => daBrowser(), { 'data-k': 'browser' }),
    bottone(t('inizio.nuovo'), () => comincia(E.partenza({ lingua: S.lingua }), { origine: 'nuovo', nome: t('barra.nome') }), { 'data-k': 'nuovo' }),
    leggiBrowser(COPIA) !== null && bottone(t('inizio.copia'), () => daBrowser(COPIA), { 'data-k': 'copia' })),
  leggiBrowser(COPIA) !== null && el('p', { class: 'tenue piccolo', 'data-k': 'copiaCosa' }, t('inizio.copiaCosa')),
  el('div', { class: 'lascia', 'data-k': 'lascia' }, t('inizio.lascia')));

function barra() {
  const punto = E.puntoDi(S.stato), browser = S.origine === 'browser';
  const nota = !browser ? '' : S.conflitto ? t(S.messo ? 'salvatoSopra' : 'salvatoIntanto') : S.messo && S.salvato === S.stato ? t('rimesso') : '';
  return el('section', { class: 'riquadro barra', 'data-k': 'barra' },
    el('div', { class: 'nome' }, S.origine === 'file' ? S.nome : t(browser ? 'daBrowser' : 'nuova')), el('div', { class: 'dove' }, punto ? t('barra.prossima', { zona: nomeZona(punto) }) : t('barra.finito')),
    nota && el('p', { class: S.conflitto ? 'errore' : '', role: 'alert', 'data-k': 'nota' }, nota),
    el('div', { class: 'tasti', 'data-k': 'tasti' }, bottone(t('barra.annulla'), annulla, { disabled: !S.passato.length }), bottone(t('barra.altro'), () => { if (cambiato() && !confirm(t('esci'))) return; S.stato = null; avvisa(''); disegna(); scrollTo(0, 0); }),
      bottone(t('barra.scarica'), scarica, { class: 'forte' }), browser && bottone(t(S.conflitto ? 'barra.rimettiSi' : 'barra.rimetti'), rimetti, { 'data-k': 'rimetti' })));
}

// Il ritorno si calcola una volta sola finché non cambia niente
let calcolato = {};
function ritorno() {
  const { stato, zona, massimo, rapide } = S;
  if (['stato', 'zona', 'massimo', 'rapide'].some(k => calcolato[k] !== S[k])) {
    const base = E.riporta(stato, zona === TUTTO ? null : zona, { massimo }), dopo = base && Q.segnaRapide(base, rapide);
    calcolato = { stato, zona, massimo, rapide, base, dopo, cambi: dopo && E.differenze(stato, dopo) };
  }
  return calcolato;
}
// Le quest già finite a quel punto, da spuntare tutte insieme. S.rapide tiene solo ciò che è diverso da come sarebbe senza toccarle
function questRapide({ base, dopo }) {
  const lista = Q.rapide(dopo, testiQuest()), prima = new Map(Q.rapide(base, testiQuest()).map(q => [q.id, q.fatta]));
  if (!lista.length) return null;
  const segna = (ids, si) => { const m = new Map(S.rapide); for (const id of ids) if (prima.get(id) === si) m.delete(id); else m.set(id, si); Object.assign(S, { rapide: m, fatto: null }); disegna(); }, tutte = lista.map(q => q.id);
  return el('div', { class: 'rapide', 'data-k': 'rapide' }, el('h3', null, t('rapide.titolo')), el('p', { class: 'tenue piccolo' }, t('rapide.cosa')),
    el('div', { class: 'tasti' }, bottone(t('rapide.tutte'), () => segna(tutte, true), { disabled: lista.every(q => q.fatta) }), bottone(t('rapide.nessuna'), () => segna(tutte, false), { disabled: !lista.some(q => q.fatta) })),
    el('div', { class: 'elenco' }, lista.map(q => spunta('r-' + q.id, q.nome, q.fatta, v => segna([q.id], v), { nota: q.porta.length > 0 && t('rapide.porta', { elenco: q.porta.map(nomeEroe).join(', ') }) }))));
}
function riporta() {
  const { zona, massimo } = S, punto = E.puntoDi(S.stato), posto = id => (id === null || id === TUTTO ? E.zone.length : E.zone.indexOf(id));
  const { base, dopo, cambi } = zona ? ritorno() : {}, verso = posto(zona) - posto(punto), ultima = zona && E.zone[posto(zona) - 1], X = id => id && id !== TUTTO && nomeZona(id), soldi = (cambi || []).filter(c => c.gruppo === 'valute');
  const frase = !zona ? '' : t('riporta.' + (!verso ? 'stesso' : verso < 0 ? (punto ? 'indietro' : 'indietroFinito') : zona === TUTTO ? 'avantiFinito' : 'avanti'), { adesso: X(punto), dopo: X(zona) });
  return el('section', { class: 'riquadro primo', id: 'riporta', 'data-k': 'riporta' }, el('h2', null, t('riporta.titolo')), el('p', null, t('riporta.cosa')),
    S.fatto && el('div', { class: 'fatto', 'data-k': 'fatto' }, el('p', null, S.fatto === TUTTO ? t('riporta.fattoTutto') : t('riporta.fatto', { zona: nomeZona(S.fatto) })), el('div', { class: 'tasti' }, bottone(t('barra.scarica'), scarica, { class: 'forte' }))),
    el('div', { class: 'campi', 'data-k': 'campi' }, scelta('zona', t('riporta.zona'), zona, [['', t('riporta.scegli')], ...[...E.zone, null].map((id, i) => { const detta = i ? nomeZona(E.zone[i - 1]) : t('riporta.nessuna'); return [id ?? TUTTO, id === punto ? t('riporta.adesso', { zona: detta }) : detta]; })],
      v => { Object.assign(S, { zona: v, rapide: new Map(), fatto: null }); disegna(); })),
    spunta('massimo', t('riporta.massimo'), massimo, v => { Object.assign(S, { massimo: v, fatto: null }); disegna(); }, { nota: t('riporta.massimoCosa') }),
    zona && !dopo && el('p', { class: 'errore', 'data-k': 'no' }, t('rifiutato')),
    dopo && el('div', { 'data-k': 'dopo' }, el('p', null, frase), el('p', { 'data-k': 'chi' }, t('riporta.personaggi', { elenco: E.eroi.filter(id => R.disponibile(dopo.progressi, id)).map(nomeEroe).join(', ') })), questRapide({ base, dopo }), soldi.length > 0 && el('p', { class: 'tenue' }, ultima ? t(soldi.some(c => c.dopo < c.prima) ? 'riporta.soldi' : 'riporta.soldiMassimo', { zona: nomeZona(ultima) }) : t('riporta.soldiZero')),
      elencoCambi(cambi), bottone(t('riporta.applica'), () => applica(dopo), { class: 'forte applica', disabled: !cambi.length && !S.rapide.size })));
}
// L'elenco di ciò che cambia: prima → dopo
function elencoCambi(cambi) {
  const passa = (a, b, come = cifre) => [come(a), ' → ', el('b', null, come(b))], siNo = n => t('differenze.' + (n ? 'si' : 'no')), P = T().editor.differenze;
  const eroe = ({ prima: a, dopo: b }) => (!b ? el('span', { class: 'via' }, t('differenze.via')) : !a ? el('span', { class: 'arriva' }, t('differenze.arriva', { livello: b.livello }))
    : ['livello', 'skill', 'tempra'].filter(k => a[k] !== b[k]).map(k => el('span', null, t('differenze.' + k), ' ', passa(a[k], b[k]))));
  const gruppi = GRUPPI.map(g => {
    const righe = cambi.filter(c => c.gruppo === g && (g === 'personaggi' || P[g][c.id])).map(c => (g === 'personaggi' ? [nomeEroe(c.id), eroe(c)]
      : [t(`differenze.${g}.${c.id}`), passa(c.prima, c.dopo, ['ripartenza', 'run', 'votiva', 'inRosso'].includes(c.id) ? siNo : g === 'gear' && c.id === 'livello' ? livelloGear : cifre)]));
    return righe.length > 0 && [el('h3', null, t('differenze.gruppi.' + g)), el('dl', null, righe.map(([dt, dd]) => el('div', null, el('dt', null, dt), el('dd', null, dd))))];
  });
  return el('div', { class: 'cambi' }, el('h3', null, t('riporta.cambia')), cambi.length ? gruppi : el('p', null, t('riporta.niente')));
}

// --- Le sezioni da cambiare a mano ----------------------------------------
const apreChiude = (insieme, id) => () => { if (!insieme.delete(id)) insieme.add(id); disegna(); };
const SEZIONI = {
  valute(p) {
    const { lacrime } = p, per = capo => E.eroi.filter(id => !R.dellaGilda(id) && R.trattiDi(id).length && R.fonte(id) === capo).map(nomeEroe).join(', ');
    return [el('div', { class: 'campi' }, ['oro', 'essenza', 'rune'].map(k => numero(k, t('differenze.valute.' + k), p[k], (q, n) => { q[k] = n; })), R.MATERIALI.map(k => numero(k, t('differenze.valute.' + k), p.materiali[k], (q, n) => { q.materiali[k] = n; }))),
      el('h3', null, t('valute.lacrime')), el('div', { class: 'campi' }, Object.keys(lacrime).map(id => numero('l-' + id, t('valute.' + (per(id) ? 'lacrimeDi' : 'lacrimeSole'), { capo: nome('nemici', id), chi: per(id) }), lacrime[id], (q, n) => { q.lacrime[id] = n; })))];
  },

  storia(p) {
    return [el('p', null, t('storia.cosa')), el('p', { class: 'tenue piccolo' }, t('storia.aiuto')), el('div', { class: 'campi' }, E.zone.map(id => numero('z-' + id, nomeZona(id), p.completate[id], (q, n) => E.finisci(q, id, n)))),
      el('h3', null, t('storia.altro')), el('div', { class: 'campi' }, numero('stampede', t('storia.stampede'), p.stampede.vinte, (q, n) => { q.stampede.vinte = n; if (n) Object.assign(q.stampede, { blocca: false, persa: false }); }),
        scelta('prove', t('storia.prove'), p.prove, fino(E.limiti.prove), v => cambia(q => { q.prove = +v; }))),
      el('h3', null, t('storia.tombe')), el('div', { class: 'campi' }, R.tombe.map(id => numero('o-' + id, nome('nemici', id), p.ombre[id], (q, n) => { q.ombre[id] = n; })))];
  },

  // Quali sono, con quali passi e a che punto si è lo dice il gioco; che cosa cambia per ogni passo sta in quest.js
  quest(p, altro) {
    const G = 'grafica.elencoQuest.', tutte = Q.elenco(S.stato, testiQuest()), segue = Q.scelta(altro), attive = tutte.filter(q => q.stato === 'attiva' || q.id === segue);
    const una = q => {
      const aperta = S.quest.has(q.id), fatti = q.passi.filter(x => x.fatto).length, stato = q.stato === 'finita' ? leggi(G + 'completa') : q.stato === 'ferma' ? leggi(G + 'ferma') : t('quest.punto', { fatti, tutti: q.passi.length }), liberi = q.passi.filter(x => x.libero);
      return el('div', { class: 'pezzo', 'data-k': 'q-' + q.id }, bottone([el('span', null, q.nome, el('small', null, [stato, q.segue && leggi(G + 'seguita')].filter(Boolean).join(', ')))], apreChiude(S.quest, q.id), { 'aria-expanded': String(aperta) }),
        aperta && el('div', null, el('p', { class: 'tenue' }, q.testo), q.passi.map(x => spunta('p-' + x.chiave, x.testo + (x.conta ? ` (${x.conta.join('/')})` : ''), x.fatto, v => cambia(Q.fai(q.id, x.chiave, v)), { nota: x.chiuso || (!x.libero && t('quest.daSola')), disabled: !x.libero })),
          el('div', { class: 'tasti' }, bottone(t('quest.finisci'), () => cambia(Q.fai(q.id, null, true)), { disabled: liberi.every(x => x.fatto) }), bottone(t('quest.daCapo'), () => cambia(Q.fai(q.id, null, false)), { disabled: !liberi.some(x => x.fatto || x.conta?.[0]) }))));
    };
    return [el('p', null, t('quest.cosa')), el('p', { class: 'tenue piccolo' }, t('quest.daCapoCosa')),
      el('div', { class: 'campi' }, scelta('segue', t('quest.segue'), segue ?? '', [['', t('quest.automatica')], [false, t('nessuno')], ...attive.map(q => [q.id, q.nome])], v => cambia(Q.segui(v === '' ? null : v === 'false' ? false : v)))),
      ['storia', 'secondarie'].map(g => [el('h3', null, leggi(G + g)), ...tutte.filter(q => q.gruppo === g).map(una)]), el('p', { class: 'tenue piccolo' }, t('quest.altre'))];
  },

  personaggi(p, altro) {
    const { chi } = S, gilda = R.dellaGilda(chi), protagonista = E.protagonisti.includes(chi), rapito = p.rapito === chi, ce = id => E.protagonisti.includes(id) || R.disponibile(p, id), elenco = l => l.map(id => [id, ce(id) ? nomeEroe(id) : t('personaggi.assente', { chi: nomeEroe(id) })]);
    const perche = !gilda || ce(chi) ? '' : !p.gilda ? t('personaggi.primaGilda') : R.nellaGilda(p, chi) ? '' : chi === DATI.gilda.quest.chi ? t('personaggi.primaQuest') : t('personaggi.primaZona', { zona: nomeZona(D.personaggi[chi].dopo) });
    return [spunta('gilda', t('personaggi.gildaC'), !!p.gilda, v => cambia(q => { q.gilda = v ? [] : null; }), { nota: t('personaggi.gildaCosa') }), el('p', { class: 'tenue' }, t('personaggi.squadra', { elenco: R.squadra(p).map(nomeEroe).join(', ') })),
      el('div', { class: 'campi' }, scelta('chi', t('personaggi.chi'), chi, [{ gruppo: t('personaggi.storia'), voci: elenco(E.eroi.filter(id => !R.dellaGilda(id))) }, { gruppo: t('personaggi.gilda'), voci: elenco(E.eroi.filter(id => R.dellaGilda(id))) }], v => { S.chi = v; disegna(); })),
      el('h3', null, nomeEroe(chi)), rapito && el('p', { class: 'tenue' }, t('personaggi.rapito')),
      !protagonista && spunta('unito-' + chi, t('personaggi.unito'), ce(chi), v => cambia(q => { const dove = gilda ? 'gilda' : 'reclute'; if (v) aggiungi(q[dove], chi); else q[dove] = senza(q[dove], chi); }), { nota: perche, disabled: !!perche }),
      ce(chi) ? this.scheda(p, altro, chi, { gilda, protagonista }) : el('p', { class: 'tenue' }, t('personaggi.nonAncora'))];
  },
  scheda(p, altro, id, { gilda, protagonista }) {
    const { skill, ruolo } = D.personaggi[id], L = E.limiti, livello = p.livelli[id], maxSkill = L.skill(livello), tratti = R.trattiDi(id), soglia = D.generali.livelli.soglie[livello - 1], sue = R.ultiAperteDi(p, id), nomi = altro.squadra?.nomi;
    const sale = (q, n) => { q.livelli[id] = n; q.esperienza[id] = n < L.livello ? Math.min(q.esperienza[id], D.generali.livelli.soglie[n - 1] - 1) : 0; };
    const slot = s => [...new Set([p.equip[id][s], ...Object.keys(D.gear).filter(g => D.gear[g].per === id && D.gear[g].slot === s && R.possiede(p, g))])];
    return el('div', { 'data-k': 'scheda-' + id }, !protagonista && !gilda && spunta('squadra', t('personaggi.inSquadra'), p[ruolo] === id, v => {
      if (v && !R.scegliRecluta(structuredClone(p), id)) { avvisa(t('personaggi.pieno'), true); return disegna(); }
      cambia(q => (v ? R.scegliRecluta(q, id) : R.lasciaRecluta(q, id)));
    }, { nota: t('personaggi.inSquadraCosa') }),
    el('div', { class: 'campi' }, voce('nome', t('personaggi.nome'), el('input', { type: 'text', maxlength: 10, autocomplete: 'off', spellcheck: 'false', placeholder: T().personaggi[id].nome, value: String(nomi?.[id] ?? '').slice(0, 10), onchange: e => {
      const scritto = e.target.value.trim().slice(0, 10);
      cambia((q, a) => {
        if (!a.squadra || typeof a.squadra !== 'object') a.squadra = { protagonista: q.guida, scelta: false };
        a.squadra.nomi = { ...a.squadra.nomi, [id]: scritto };
      });
    } })),
    numero('livello', t('personaggi.livello'), livello, sale, { da: 1, a: L.livello, max: true }), livello < L.livello && numero('esperienza', t('personaggi.esperienza'), p.esperienza[id], (q, n) => { q.esperienza[id] = n; }, { a: Math.max(soglia - 1, p.esperienza[id]) }),
    scelta('tempra', t('personaggi.tempra'), p.tempra[id] || 0, fino(L.tempra), v => cambia(q => { q.tempra[id] = +v; }))),
    spunta('sovratempra', t('personaggi.sovratempra'), p.sovratempra.includes(id), v => cambia(q => { if (v) q.sovratempra.push(id); else q.sovratempra = senza(q.sovratempra, id); })),
    R.temprePersonali(id).map(x => spunta(x.id, t('differenze.altro.' + x.id), p[x.id], v => cambia(q => { q[x.id] = v; }))),
    bottone(t('personaggi.massimo', { chi: nomeEroe(id) }), () => cambia(q => {
      sale(q, L.livello);
      for (const k of skill) q.livelliSkill[k] = L.skill(L.livello);
      q.tempra[id] = L.tempra;
      aggiungi(q.sovratempra, id);
      aggiungi(q.tratti, ...tratti);
    }), { 'data-k': 'max' }), el('p', { class: 'tenue piccolo' }, t('personaggi.massimoCosa')),
    el('h3', null, t('personaggi.skill')), el('div', { class: 'campi' }, skill.map(k => numero('s-' + k, nome('skill', k), R.livelloSkill(p, id, k), (q, n) => { q.livelliSkill[k] = n; }, { da: 1, a: maxSkill, max: true }))),
    el('h3', null, t('personaggi.addosso', { chi: nomeEroe(id) })), el('div', { class: 'campi' }, ['arma', 'armatura'].map(s => scelta(s, T().slot[s], p.equip[id][s], slot(s).map(g => [g, nome('gear', g)]), v => cambia(q => { q.equip[id][s] = v; }))),
      sue.length > 1 && scelta('propria', t('personaggi.ulti'), protagonista ? R.solaDi(p, id) : R.propriaDi(p, id), sue.map(u => [u, nome('ulti', u)]), v => cambia(q => R.scegliPropria(q, id, v))),
      R.effettiAperti(p) && scelta('effetto', t('personaggi.effetto'), p.effetti[id] || D.effettiCritici.base, Object.keys(D.effettiCritici.lista).map(e => [e, nome('effettiCritici', e)]), v => cambia(q => { q.effetti[id] = v; }))),
    tratti.length > 0 && el('div', { 'data-k': 'tratti' }, el('h3', null, t('personaggi.tratti')), el('p', { class: 'tenue piccolo' }, t('personaggi.trattiCosa')),
      tratti.map((x, i) => spunta('t-' + x, nome('tratti', x), p.tratti.includes(x), v => cambia(q => { if (v) aggiungi(q.tratti, ...tratti.slice(0, i + 1)); else q.tratti = senza(q.tratti, x); })))));
  },

  gear(p) {
    const cerca = semplice(S.cerca.trim()), tutti = E.eroi.filter(id => Object.keys(p.gear).some(g => D.gear[g].per === id)), di = tutti.includes(S.gearDi) || !S.gearDi ? S.gearDi : 'lui';
    const vista = tutti.flatMap(id => (di && di !== id ? [] : Object.keys(p.gear).filter(g => D.gear[g].per === id))).filter(g => semplice(nome('gear', g)).includes(cerca));
    return [el('div', { class: 'campi' }, scelta('di', t('gear.chi'), di, [['', t('tutti')], ...tutti.map(id => [id, nomeEroe(id)])], v => { S.gearDi = v; disegna(); }), voce('cerca', t('gear.cerca'), el('input', { type: 'search', autocomplete: 'off', value: S.cerca, oninput: e => { S.cerca = e.target.value; disegna(); } }))),
      el('p', { class: 'tenue' }, vista.length ? t('gear.quanti', { numero: vista.length }) : t('gear.nessuno')),
      el('div', { class: 'tasti' }, bottone(t('gear.tuttiMassimo'), () => cambia(q => { for (const g of vista) Pezzo.massimo(q, g); }), { disabled: !vista.length }), bottone(t('gear.tuttiVia'), () => cambia(q => { for (const g of vista) E.pezzo(q, g, 0); }), { disabled: !vista.some(g => p.gear[g]) })),
      el('p', { class: 'tenue piccolo' }, t('gear.massimoCosa')), vista.map(g => Pezzo.riga(p, g, !di))];
  },

  albero(p) {
    const rami = [...new Set(Object.values(D.nodi).map(n => n.ramo))], { ramo } = S, ids = Object.keys(D.nodi).filter(id => D.nodi[id].ramo === ramo), accesi = new Set(p.nodi), gruppi = new Map();
    const gruppo = ({ su, regione }) => (su ? nome('ulti', su) : D.bottega.rami[ramo] ? t('albero.ogniUlti') : regione ? nomeZona(regione) : t('albero.subito'));
    for (const id of ids) { const g = gruppo(D.nodi[id]); gruppi.set(g, [...(gruppi.get(g) || []), id]); }
    return [el('div', { class: 'campi' }, scelta('ramo', t('albero.ramo'), ramo, rami.map(r => [r, nomeRamo(r)]), v => { S.ramo = v; disegna(); })), el('p', null, t('albero.quanti', { presi: ids.filter(id => accesi.has(id)).length, tutti: ids.length })),
      el('div', { class: 'tasti' }, bottone(t('albero.tutti'), () => cambia(q => aggiungi(q.nodi, ...ids.flatMap(E.conAntenati))), { disabled: ids.every(id => accesi.has(id)) }), bottone(t('albero.nessuno'), () => cambia(q => { q.nodi = senza(q.nodi, ...ids); }), { disabled: !ids.some(id => accesi.has(id)) })),
      el('p', { class: 'tenue piccolo' }, t('albero.cosa')),
      [...gruppi].map(([g, suoi]) => el('div', { 'data-k': ramo + g }, el('h3', null, g), el('div', { class: 'elenco' }, suoi.map(id => spunta('n-' + id, nome('nodi', id), accesi.has(id), v => cambia(q => { if (v) aggiungi(q.nodi, ...E.conAntenati(id)); else q.nodi = senza(q.nodi, id); }), { nota: leggi(`nodi.${id}.testo`, R.valoriNodo(id)) })))))];
  },

  ulti(p) {
    const aperte = R.ultiAperte(p), prima = R.ultiAperte({ ...p, ultiComprate: [] })[0], inDue = R.ultiInVendita.filter(id => D.ulti[id].con), voci = l => el('div', { class: 'elenco' }, l);
    const una = (id, nota) => spunta('u-' + id, nome('ulti', id), p.ultiComprate.includes(id), v => cambia(q => { if (v) q.ultiComprate.push(id); else q.ultiComprate = senza(q.ultiComprate, id); }), { nota });
    return [el('div', { class: 'campi' }, scelta('portata', t('ulti.portata'), p.ulti, aperte.map(id => [id, nome('ulti', id)]), v => cambia(q => R.scegliUlti(q, v)))),
      el('h3', null, t('ulti.condivise')), voci([spunta('u-' + prima, nome('ulti', prima), true, () => {}, { nota: t('ulti.sempre'), disabled: true }), ...R.ultiInVendita.filter(id => !inDue.includes(id)).map(id => una(id))]),
      el('h3', null, t('ulti.inDue')), voci(inDue.map(id => una(id, t('ulti.due', { uno: nomeEroe(D.ulti[id].di), due: nomeEroe(D.ulti[id].con) }))))];
  },

  run({ ripartenza: x }) {
    const { run } = S.stato, dove = run && (run.stampede ? T().stampede.nome : run.tomba ? T().cimitero.nome : run.ondata ? T().ondate.nome : run.vena ? T().grafica.vena.nome : t('run.dove', { zona: nomeZona(run.regione), piano: run.piano }));
    const chiudi = () => { const stato = E.chiudiRun(S.stato); if (stato) metti(stato, S.segno || { tipo: 'modificato' }); avvisa(t(stato ? 'run.chiusa' : 'rifiutato'), !stato); disegna(); };
    return [el('p', null, dove || t('run.nessuna')), run && el('div', { 'data-k': 'run' }, bottone(t('run.chiudi'), chiudi), el('p', { class: 'tenue piccolo' }, t('run.chiudiCosa'))),
      el('h3', null, t('run.ripartenza')), el('p', null, x ? t('run.riparte', { zona: nomeZona(x.regione), piano: x.piano }) : t('run.nessunaRipartenza')), x && bottone(t('run.togli'), () => { if (cambia(q => { q.ripartenza = null; }) && !run) avvisa(t('run.tolta')); }, { 'data-k': 'ripartenza' })];
  },
};

// Un pezzo di gear: il livello, i refine e i cinque slot. Ognuno è [stat o null se è vuoto, grado, ...gradi degli upgrade]
const Pezzo = {
  righe: (p, id) => structuredClone(R.substatDi(p, id)), scrivi(q, id, righe) { q.substat[id] = { righe, rune: q.substat[id]?.rune || 0 }; },
  piuCorta: righe => righe.reduce((a, b) => (b.length < a.length ? b : a)),
  massimo(q, id) {
    E.pezzo(q, id, E.limiti.gear(id));
    q.refine[id] = E.limiti.refine;
    const alto = E.limiti.gradi - 1, righe = this.righe(q, id).map(([stat, ...gradi]) => [stat, ...gradi.map(() => alto)]);
    const aperte = righe.filter((_, i) => R.slotAperto(q, id, i)), mancano = R.substatBase[id].map(([k]) => k).filter(k => !righe.some(r => r[0] === k));
    for (const r of aperte) r[0] ??= mancano.shift();
    while (R.upgradePresi(righe) < R.upgradeA(q.gear[id])) this.piuCorta(aperte).push(alto);
    this.scrivi(q, id, righe);
  },
  riga(p, id, conChi) {
    const n = p.gear[id], { iniziale, per, slot } = D.gear[id], aperto = S.pezzi.has(id), refine = R.refineDi(p, id), come = x => (x ? t('gear.livelloN', { livello: livelloGear(x) }) : t(iniziale ? 'gear.base' : 'gear.manca'));
    return el('div', { class: 'pezzo', 'data-k': 'g-' + id }, bottone([el('span', null, nome('gear', id), el('small', null, [conChi && nomeEroe(per), T().slot[slot], come(n), refine > 0 && t('gear.refineN', { refine })].filter(Boolean).join(', ')))], apreChiude(S.pezzi, id), { 'aria-expanded': String(aperto) }),
      aperto && el('div', null, el('div', { class: 'campi' }, scelta('livello', t('gear.livello'), n, fino(E.limiti.gear(id), come), v => cambia(q => E.pezzo(q, id, +v))), n > 0 && scelta('refine', t('gear.refine'), refine, fino(E.limiti.refine), v => cambia(q => { q.refine[id] = +v; }))),
        n > 0 && this.substat(p, id)));
  },
  substat(p, id) {
    const righe = this.righe(p, id), tutti = R.upgradeA(p.gear[id]), presi = R.upgradePresi(righe), nomi = T().grafica.substat, cambiaRighe = fai => cambia(q => { const r = this.righe(q, id); fai(r); this.scrivi(q, id, r); });
    const vale = (stat, g) => !stat ? nomi.gradi[g] : `${nomi.gradi[g]} +${R.valoreSubstat(stat, g)}${R.substatFissa(stat) ? '' : '%'}`, gradi = stat => fino(E.limiti.gradi - 1, g => vale(stat, g));
    return el('div', { 'data-k': 'substat' }, el('h3', null, t('gear.substat')), el('p', { class: 'tenue piccolo' }, t('gear.upgrade', { presi, tutti, ogni: D.crescitaGear.upgrade })), righe.map(([stat, base, ...su], i) => el('div', { class: 'stat' },
      el('div', { class: 'campi' }, scelta('stat', t('gear.stat', { numero: i + 1 }), stat || '', [['', t('gear.vuoto')], ...R.vociSubstat().filter(x => x === stat || !righe.some(r => r[0] === x)).map(x => [x, nomi.voci[x]])], v => cambiaRighe(r => { r[i][0] = v || null; if (!v) r[i][1] = 0; })), stat && scelta('base', t('gear.valore'), base, gradi(stat), v => cambiaRighe(r => { r[i][1] = +v; }))),
      su.length > 0 && el('div', { class: 'campi' }, su.map((g, k) => scelta('salita' + k, t('gear.salita', { numero: k + 1 }), g, [...gradi(stat), ['', t('togli')]], v => cambiaRighe(r => { if (v === '') r[i].splice(k + 2, 1); else r[i][k + 2] = +v; })))),
      presi < tutti && bottone(t('gear.aggiungi'), () => cambiaRighe(r => { r[i].push(0); }), { 'aria-label': `${t('gear.aggiungi')}: ${stat ? nomi.voci[stat] : t('gear.stat', { numero: i + 1 })}` }))));
  },
};

const aMano = () => [el('div', { class: 'riquadro', 'data-k': 'mano' }, el('h2', null, t('mano')), el('p', null, t('manoCosa'))), ...['valute', 'storia', 'quest', 'personaggi', 'gear', 'albero', 'ulti', 'run'].map(id => {
  const aperta = S.aperte.has(id);
  return el('section', { class: 'riquadro sezione', 'data-k': 'sez-' + id }, bottone(el('span', { class: 'titolo' }, t('sezioni.' + id)), apreChiude(S.aperte, id), { 'aria-expanded': String(aperta) }), aperta && el('div', null, SEZIONI[id](S.stato.progressi, S.stato.altro)));
})];

function disegna() {
  document.documentElement.lang = S.lingua;
  document.title = `${t('titolo')} · Next Floor`;
  unisci(document.getElementById('pagina'), el('main', { id: 'pagina' }, testata(), S.stato ? [barra(), riporta(), aMano()] : inizio()));
}
disegna();
