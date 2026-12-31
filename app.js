'use strict';
{
const $ = s => document.querySelector(s), view = $('#view'), over = $('#over');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mob.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('mob.' + k) : localStorage.setItem('mob.' + k, JSON.stringify(v)); return true; } catch { toast('Questo browser non sta salvando i dati'); return false; } } };
let tests = store.get('tests', []), sessions = store.get('sessions', []);
let cfg = { kind: 'daily', sport: 'calcio', dur: { daily: 15, pre: 7, post: 7 }, eq: ['muro', 'terra', 'rialzo', 'sbarra'], off: [], video: true, voce: true, ...store.get('cfg', {}) };
let swaps = {}, draft = store.get('draft', null)?.ver == 2 ? store.get('draft') : null, zoneF = 'tutte', typeF = 'tutti', find = '';
const saveCfg = () => store.set('cfg', cfg);
navigator.storage?.persist?.().catch(() => {});
// Aperta dall'icona sulla Home oppure in una scheda del browser. In Safari i dati di un sito poco usato si possono cancellare, nell'app sulla Home no
const inHome = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1), isPhone = isIOS || /Android/.test(navigator.userAgent);
const installa = () => {
  const dati = tests.length || sessions.length;
  if (inHome) return dati ? '' : '<div class="note"><b>Usavi già l’app in Safari?</b><p class="mute">Qui parti da zero. In Safari tocca “Salva una copia” in Progressi, poi ripristinala qui.</p><button class="alt" data-act="go" data-v="progressi">Vai a Progressi</button></div>';
  if (!isPhone) return '';
  return `<div class="note"><b>Installa l’app</b><p class="mute">Ora la stai usando nel browser, dove i dati possono andare persi. Mettila sulla schermata Home:</p><ol class="passi">${dati ? '<li>Tocca “Salva una copia” qui sotto: i tuoi dati non passano da soli.</li>' : ''}${isIOS ? '<li>In Safari tocca Condividi, il quadrato con la freccia in su.</li><li>Scegli “Aggiungi alla schermata Home”.</li>' : '<li>In Chrome apri il menu con i tre puntini.</li><li>Scegli “Aggiungi a schermata Home” o “Installa app”.</li>'}<li>Da ora apri l’app solo dalla nuova icona.</li>${dati ? '<li>Lì vai in Progressi e tocca “Ripristina una copia”.</li>' : ''}</ol>${dati ? '<button class="alt" data-act="backup">Salva una copia</button>' : ''}</div>`;
};

let tT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 3200); }
const day = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
const TYPE = { attivo: { name: 'Attivo', many: 'Attivi', cue: 'muoviti', what: 'Sono i tuoi muscoli a creare il movimento.' }, passivo: { name: 'Passivo', many: 'Passivi', cue: 'tieni e respira', what: 'Resta fermo e rilassati: ti allungano il peso del corpo o un appoggio.' }, massaggio: { name: 'Massaggio', many: 'Massaggi', cue: 'premi piano', what: 'Premi sul muscolo con il rullo o la palla, senza forzare.' } };
const tag = e => `<span class="tag ${typeOf(e)}">${TYPE[typeOf(e)].name}</span> `;
const SENTI = { T: ['Deve tirare', 'tirare'], L: ['Deve lavorare e bruciare un po’', 'lavorare'], TL: ['Deve tirare e lavorare', 'tirare e lavorare'], P: ['Deve premere', 'premere'], M: ['Movimento leggero, senza tiro forte', 'muoversi'] };
const senti = e => `${SENTI[e.senti.tipo][0]}: ${e.senti.dove}.`;
const sentiBox = e => `<div class="senti"><b>Dove lo senti</b><p>${senti(e)}</p>${e.senti.non ? `<p class="mute">Se senti fastidio ${e.senti.non}, riduci e controlla la posizione.</p>` : ''}</div>`;
const trucchi = e => `<ul class="evita">${e.trucchi.map(t => `<li>${t}</li>`).join('')}</ul>`;
const plural = (n, a, b) => n + ' ' + (n == 1 ? a : b);
const last = () => tests[tests.length - 1];
const dueIn = () => { const l = last(); if (!l) return null; const a = new Date(l.at), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return 30 - Math.round((b - a) / DAY); };
const flow = () => buildFlow({ kind: cfg.kind, sport: cfg.sport, min: cfg.dur[cfg.kind], test: last(), sessions, eq: cfg.eq, off: cfg.off, swaps });
const DUR = { daily: [8, 15, 22], pre: [3, 7, 15], post: [3, 7, 15] };
const seg = (act, cur, list) => `<div class="seg">${list.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v == cur}">${t}</button>`).join('')}</div>`;
const secs = i => i.bi != null ? i.bi / 60 + ' min' : i.sx == i.dx ? i.sx / 60 + ' min per lato' : `${i.sx / 60} min a sinistra, ${i.dx / 60} a destra`;

// Esercizi senza disegno: si usa l'immagine del loro video
const pic = e => `https://i.ytimg.com/vi/${VIDEOS[e.id][0].id}/mqdefault.jpg`;
const icon = e => e.k ? thumb(e) : `<img class="thumb" src="${pic(e)}" alt="" loading="lazy" onerror="this.removeAttribute('src')">`;
// Animazioni: un solo ciclo per la figura visibile
let anim = null;
function animate(svg, ex, mirror) {
  const t0 = performance.now(), me = anim = {};
  if (!ex.k) { svg.setAttribute('viewBox', '0 0 320 180'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.innerHTML = `<image href="${pic(ex)}" width="320" height="180"/>`; return; }
  svg.setAttribute('viewBox', viewBox(ex, mirror)); svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  let lastF = 0;
  const f = now => { if (anim != me || !svg.isConnected) return; if (now - lastF > 30) { svg.innerHTML = figBody(ex, poseAt(ex, Math.max(0, now - t0) / 1000, calm.matches), mirror); lastF = now; } requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

const V = {
  oggi() {
    const f = flow(), d = dueIn(), Z = zoneScores(last());
    const zs = [...new Set(f.items.map(i => exById[i.id].z))].sort((a, b) => need(Z[b]) - need(Z[a])).slice(0, 3).map(z => ZONES[z].toLowerCase());
    const title = { daily: 'Stretch di oggi', pre: 'Pre ' + cfg.sport, post: 'Post ' + cfg.sport }[cfg.kind];
    view.innerHTML = `<div class="stage"><h1>${title}</h1>${seg('kind', cfg.kind, [['daily', 'Ogni giorno'], ['pre', 'Pre'], ['post', 'Post']])}</div><div class="in">${installa()}
      ${cfg.kind != 'daily' ? seg('sport', cfg.sport, Object.entries(SPORT).map(([k, s]) => [k, s.name])) : ''}
      ${seg('dur', cfg.dur[cfg.kind], DUR[cfg.kind].map(m => [m, m + ' min']))}
      <h2 class="sub">Cosa hai a disposizione</h2><div class="chips">${[['terra', 'Posso stare a terra'], ['muro', 'Muro o palo'], ['rialzo', 'Panca o divano'], ['sbarra', 'Sbarra per trazioni'], ['elastico', 'Elastico'], ['rullo', 'Rullo di gomma'], ['palla', 'Palla dura'], ['bastone', 'Bastone o scopa']].map(([k, t]) => `<button data-act="eq" data-v="${k}" aria-pressed="${cfg.eq.includes(k)}">${t}</button>`).join('')}</div>
      ${f.items.length ? `<button class="go" data-act="start">Inizia</button><p class="mute" style="margin:10px 0 0;text-align:center">${plural(f.secs / 60, 'minuto', 'minuti')} di esercizi, circa ${Math.round(f.all / 60)} con i cambi${f.secs < cfg.dur[cfg.kind] * 60 ? '. Con questi filtri non ce ne sono di più' : ''}.</p>` : '<div class="note">Con questi filtri non resta nessun esercizio. Aggiungi qualcosa a “Cosa hai a disposizione”.</div>'}
      ${!last() ? `<div class="note"><b>Fai il primo test</b><p class="mute">Servono circa 25 minuti e un metro. Finché non lo fai, il flusso è uguale per tutte le zone.</p><button class="alt" data-act="go" data-v="test">Vai al test</button></div>`
        : d <= 0 ? `<div class="note"><b>È ora di rifare il test</b><p class="mute">Sono passati ${30 - d} giorni dall’ultimo.</p><button class="alt" data-act="go" data-v="test">Vai al test</button></div>`
        : `<p class="mute" style="margin-top:14px">Dà più spazio a: ${zs.join(', ')}. Prossimo test tra ${plural(d, 'giorno', 'giorni')}.</p>`}
      ${cfg.kind == 'pre' ? '<p class="mute" style="margin-top:14px">Solo movimenti: le posizioni tenute oltre 60 secondi per muscolo subito prima di allenarsi tolgono un po’ di forza.</p>' : ''}
      ${cfg.kind == 'post' ? '<p class="mute" style="margin-top:14px">Posizioni tenute, respiro lento. Fermati a un tiro medio, mai al dolore.</p>' : ''}
      <ul>${f.items.map((i, n) => { const e = exById[i.id]; return `<li class="ex"><button class="open" data-act="info" data-v="${e.id}">${icon(e)}<span><b>${e.name}</b><span class="mute">${ZONES[e.z]}<br>${tag(e)}${secs(i)}</span></span></button>${i.alts ? `<button class="swap" data-act="swap" data-v="${i.from}" aria-label="Cambia ${e.name}">Cambia</button>` : ''}</li>`; }).join('')}</ul></div>`;
  },
  test() {
    if (draft) return testStep();
    const l = last(), d = dueIn();
    view.innerHTML = `<div class="stage"><h1>Test di mobilità</h1><svg id="hero" aria-hidden="true"></svg></div><div class="in">
      <p style="margin-top:18px">${TESTS.length} prove, sinistra e destra separate. Circa 25 minuti. Ti servono un metro, una sedia alta o un tavolo, un letto e calzini lunghi. In ${TESTS.filter(t => t.deg).length} prove l’angolo lo misura il telefono: tre volte per lato, poi fa la media.</p>
      <p class="mute">Fallo sempre nelle stesse condizioni: scalzo, stessa ora, dopo 3 minuti di movimento leggero, non subito dopo un allenamento. Prova ogni movimento una volta, poi misura. Fermati se senti dolore.</p>
      ${l ? `<p>Ultimo test: ${day(l.at)}. ${d > 0 ? `Il prossimo è tra ${plural(d, 'giorno', 'giorni')}.` : '<span class="hot">È ora di rifarlo.</span>'}</p>` : ''}
      <button class="go" data-act="teststart">${l ? 'Rifai il test' : 'Inizia il test'}</button>
      ${l ? '<p style="margin-top:12px"><button class="alt" data-act="ics">Metti il prossimo in calendario</button></p>' : ''}
      <details style="margin-top:18px"><summary>Come si calcola il punteggio</summary><p class="mute">Va da 0 a 100. Dove esiste uno studio adatto, 60 è la media di persone sane e 20 punti in più o in meno sono uno scarto normale tra una persona e l’altra.</p><p class="mute">Se una zona ha più prove, conta metà la media e metà la prova peggiore.</p><p class="mute">Prove con valori presi da studi: ${TESTS.filter(t => t.src).map(t => `<a href="${t.src}" target="_blank" rel="noopener">${t.name.toLowerCase()}</a>`).join(', ')}.</p><p class="mute">Prove con una scala stimata per questa app: ${TESTS.filter(t => !t.src).map(t => t.name.toLowerCase()).join(', ')}. Lo squat non entra nel totale.</p><p class="mute">Gli studi non misurano tutti come noi, quindi il confronto con la media è indicativo. Il confronto con i tuoi test precedenti è più affidabile.</p><p class="mute">I sensori restano sul telefono: nessun dato viene inviato.</p></details>
      <p class="mute">Serve a seguire i tuoi progressi, non è una valutazione medica.</p></div>`;
    animate($('#hero'), TESTS[0].ex, true);
  },
  esercizi() {
    view.innerHTML = `<div class="in"><h1 style="padding-top:calc(22px + env(safe-area-inset-top));margin-bottom:14px">Esercizi</h1><div class="chips">${[['tutte', 'Tutte'], ...Object.entries(ZONES)].map(([k, t]) => `<button data-act="zone" data-v="${k}" aria-pressed="${k == zoneF}">${t}</button>`).join('')}</div>
      ${seg('type', typeF, [['tutti', 'Tutti'], ...Object.entries(TYPE).map(([k, t]) => [k, t.many])])}<input type="search" id="find" placeholder="Cerca un esercizio" aria-label="Cerca un esercizio" value="${esc(find)}"><p class="mute" id="found" style="margin:8px 0 0"></p><ul id="exlist"></ul></div>`;
    const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const draw = () => { const w = plain(find).split(/\s+/).filter(Boolean), L = EX.filter(e => (zoneF == 'tutte' || e.z == zoneF) && (typeF == 'tutti' || typeOf(e) == typeF) && w.every(x => plain(e.name + ' ' + ZONES[e.z] + ' ' + (e.eq || []).join(' ')).includes(x)));
      $('#found').textContent = L.length ? plural(L.length, 'esercizio', 'esercizi') : 'Nessun esercizio trovato. Prova con un’altra parola o un’altra zona.';
      $('#exlist').innerHTML = L.map(e => `<li class="ex"><button class="open" data-act="info" data-v="${e.id}">${icon(e)}<span><b>${e.name}</b><span class="mute">${ZONES[e.z]}<br>${tag(e)}${e.s ? 'un lato alla volta' : ''}${cfg.off.includes(e.id) ? '<br><span class="hot">Escluso dai flussi</span>' : ''}</span></span></button></li>`).join(''); };
    $('#find').oninput = e => { find = e.target.value; draw(); }; draw();
  },
  progressi() {
    const l = last(), p = tests[tests.length - 2], Z = zoneScores(l), P = zoneScores(p), T = total(Z), TP = total(P);
    const M = minuti(), oggi = [['Questa settimana', M.settimane[chiavi(Date.now())[0]]], ['Questo mese', M.mesi[chiavi(Date.now())[1]]], ['Quest’anno', M.anni[chiavi(Date.now())[2]]]];
    const tempo = `<h2>Tempo di stretching</h2><dl class="tempo">${oggi.map(([t, x]) => `<div><dt>${t}</dt><dd>${ore(x?.minuti || 0)}</dd><dd class="mute">${plural(x?.sessioni || 0, 'sessione', 'sessioni')}</dd></div>`).join('')}</dl>`;
    view.innerHTML = `<div class="in"><h1 style="padding-top:calc(22px + env(safe-area-inset-top));margin-bottom:14px">Progressi</h1>
      ${l ? `<p><span class="big">${T}</span> su 100${p ? `, ${T - TP >= 0 ? '+' : ''}${T - TP} rispetto a prima` : ''}</p>${tests.length > 1 ? '<svg class="chart" id="chart" role="img" aria-label="Punteggio totale nel tempo"></svg>' : '<p class="mute">Dal secondo test vedrai qui l’andamento.</p>'}
      ${tempo}<h2>Zone, dalla più rigida</h2>${Object.keys(Z).sort((a, b) => Z[a].avg - Z[b].avg).map(z => { const s = Z[z], df = s.dx - s.sx, dp = P[z] ? Math.round(s.avg - P[z].avg) : null;
        return `<div class="zone"><h3><span>${ZONES[z]}</span><span class="mute">${dp == null ? '' : (dp > 0 ? '+' : '') + dp}</span></h3>${s.insieme ? bar('Insieme', s.sx, '#3f87c9') : bar('Sinistra', s.sx, '#3f87c9') + bar('Destra', s.dx, 'var(--mat)')}${s.parts.length > 1 || s.parts[0].t.deg || s.parts[0].t.cm ? `<ul class="parts">${s.parts.map(partLine).join('')}</ul>` : ''}${s.dolore ? '<p class="hot">Dolore segnalato: zona esclusa dai flussi. Se non passa, falla vedere a un fisioterapista.</p>' : Math.abs(df) >= 15 ? `<p class="mute" style="margin:6px 0 0">${df > 0 ? 'Sinistra più rigida: riceve più tempo.' : 'Destra più rigida: riceve più tempo.'}</p>` : ''}</div>`; }).join('')}${testScores(l).squat ? `<div class="zone"><h3><span>Squat a braccia alte</span></h3>${bar('Insieme', testScores(l).squat.sx, 'var(--mat)')}<p class="mute" style="margin:6px 0 0">${rawOf(TESTS.find(t => t.k == 'squat'), l.v.squat.sx)} dal muro. Mette insieme caviglie, anche, busto e spalle. Non entra nel totale.</p></div>` : ''}` : '<div class="note"><b>Qui vedrai le tue zone</b><p class="mute">Fai il primo test per avere punteggi e differenza tra sinistra e destra.</p><button class="alt" data-act="go" data-v="test">Vai al test</button></div>' + tempo}
      ${sessions.length ? '<h2>Ultime sessioni</h2>' : ''}<ul>${sessions.slice(-8).reverse().map(s => `<li class="ex"><span style="flex:1"><b>${label(s)}</b><span class="mute">${day(s.at)}, ${Math.max(1, Math.round(s.secs / 60))} min</span></span>${del('session', s.at)}</li>`).join('')}</ul>
      ${tests.length ? `<h2>Test fatti</h2><ul>${tests.slice().reverse().map(t => `<li class="ex"><span style="flex:1"><b>${total(zoneScores(t))} su 100</b><span class="mute">${day(t.at)}</span></span>${del('test', t.at)}</li>`).join('')}</ul>` : ''}
      <h2>I tuoi dati</h2><p class="mute">Si salvano da soli dopo ogni sessione e ogni test, solo su questo telefono. <span id="prot"></span></p><p class="mute">Salva una copia prima di togliere l’icona o cambiare telefono.</p><div class="row"><button class="alt" data-act="backup">Salva una copia</button><button class="alt" data-act="restore">Ripristina una copia</button></div><div class="ricky"><span class="tag attivo">Solo per Ricky</span><label class="ck"><input type="checkbox" id="diario"${cfg.diario ? ' checked' : ''}>Diario personale: manda lì le sessioni di stretching</label>${cfg.diario ? `${cfg.dlink ? `<a class="go" id="dmanda" target="_blank" rel="noopener" href="${esc(diarioUrl())}">Manda al diario</a>` : ''}<label class="dlab" for="dlink">Indirizzo del diario<input id="dlink" type="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://claude.ai/artifact/…" value="${esc(cfg.dlink || '')}"></label><p class="mute">Incollalo una volta sola. Resta su questo telefono.</p><button class="alt" data-act="diario">Copia per il diario</button>` : ''}</div><input type="file" id="file" accept=".json,application/json" hidden></div>`;
    if ($('#chart')) { drawChart(); }
    $('#file').onchange = restore;
    $('#diario').onchange = e => { cfg.diario = e.target.checked; saveCfg(); route(1); };
    if ($('#dlink')) $('#dlink').onchange = e => {
      const u = e.target.value.trim().replace(/[?#].*$/, '');
      if (u && !/^https:\/\/claude\.ai\/artifact\/[\w\/-]+$/.test(u)) { toast('Deve iniziare con https://claude.ai/artifact/'); e.target.value = cfg.dlink || ''; return; }
      cfg.dlink = u || null; saveCfg(); route(1); if (u) toast('Indirizzo salvato');
    };
    if ($('#dmanda')) $('#dmanda').onclick = e => { if (!sessions.length) { e.preventDefault(); return toast('Non ci sono ancora sessioni'); } e.currentTarget.href = diarioUrl(); };
    navigator.storage?.persisted?.().then(ok => { if (ok && $('#prot')) $('#prot').textContent = 'Il telefono conferma che non li cancellerà per fare spazio.'; }).catch(() => {});
  } };
const rawOf = (t, v) => t.cm ? String(v).replace('.', ',') + ' cm' : t.deg ? v + '°' : '';
const partLine = s => `<li><span>${s.t.name || 'Prova della prima versione'}</span><span>${s.sx == s.dx ? s.sx : s.sx + ' e ' + s.dx}${s.t.cm || s.t.deg ? ` <small>(${rawOf(s.t, s.raw.sx)}, ${rawOf(s.t, s.raw.dx)})</small>` : ''}</span></li>`;
// Ultime 30 sessioni nell'indirizzo, dopo il #: per ognuna inizio, secondi, tipo e numero di esercizi, in base 36
const diarioUrl = () => cfg.dlink + '#sess-' + sessions.slice(-30).map(s => [Math.round(s.at).toString(36), Math.round(s.secs).toString(36), s.kind == 'daily' ? 'd' : (s.kind == 'pre' ? 'p' : 'o') + ({ corsa: 'r', calcio: 'c', calisthenics: 'k' }[s.sport] || ''), (s.ex || []).length.toString(36)].join('-')).join('-');
const label = s => s.kind == 'daily' ? 'Ogni giorno' : `${s.kind == 'pre' ? 'Pre' : 'Post'} ${esc(s.sport || '')}`;
const bar = (t, v, c) => `<div class="bar"><span>${t}</span><i style="--w:${v}%;--c:${c}"></i><b>${v}</b></div>`;
const del = (k, at) => `<button class="swap" data-act="del" data-k="${k}" data-v="${Number(at)}">Elimina</button>`;
function drawChart() {
  const s = $('#chart'), w = s.clientWidth, h = 150, a = tests.slice(-12).map(t => [t.at, total(zoneScores(t))]), x0 = a[0][0], x1 = a[a.length - 1][0];
  const X = t => 22 + (w - 44) * (x1 > x0 ? (t - x0) / (x1 - x0) : .5), Y = v => 118 - v * .9;
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = `<path d="M0 118H${w}" stroke="var(--line)"/><path d="M${a.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}" fill="none" stroke="var(--mat)" stroke-width="3"/>` + a.map((p, i) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="var(--mat)"/>` + (i == 0 || i == a.length - 1 ? `<text x="${X(p[0])}" y="${Y(p[1]) - 11}" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${p[1]}</text><text x="${i ? w : 0}" y="140" text-anchor="${i ? 'end' : 'start'}" font-size="13" fill="var(--mute)">${day(p[0])}</text>` : '')).join('');
}

// Test guidato
const show = (t, v) => v == null ? '–' : rawOf(t, v), rng = t => t.cm || t.deg, stepBy = t => t.cm ? .5 : 1;
let tMedia = null, tDraw = false; // nel test: video o disegno
function testStep() {
  const i = draft.i, t = TESTS[i], v = draft.v[t.k] ??= {}, ready = v.sx != null && v.dx != null;
  const opts = (k, l) => `<div class="opts">${l.map(([txt, s]) => `<button data-act="opt" data-k="${k}" data-v="${s}" aria-pressed="${v[k] == s}">${txt}</button>`).join('')}</div>`;
  const num = (k, n) => `<div class="cm"><button data-act="step" data-k="${k}" data-v="-${stepBy(t)}" aria-label="Meno">−</button><output id="o-${k}">${show(t, v[k])}</output><button data-act="step" data-k="${k}" data-v="${stepBy(t)}" aria-label="Più">+</button></div>${t.cm ? `<input type="range" id="r-${k}" data-k="${k}" min="${t.cm[0]}" max="${t.cm[1]}" step="0.5" value="${v[k] ?? t.cm[1] / 2}" aria-label="${t.unit}, ${n}">` : ''}`;
  const one = (k, n) => `<div class="side"><h3>${n}</h3>${t.deg ? `<button class="${v[k] == null ? 'go' : 'alt'} meas" data-act="measure" data-v="${k}">${v[k] == null ? 'Misura col telefono' : 'Misura di nuovo'}</button>${num(k, n)}<p class="mute tre" id="t-${k}">${tre(v, k)}</p><details class="eye"><summary>Senza sensori: rispondi a occhio</summary>${opts(k, t.opt)}</details>` : t.cm ? num(k, n) : opts(k, t.opt)}</div>`;
  view.innerHTML = `<div class="stage"><div class="row" style="justify-content:space-between"><span>Prova ${i + 1} di ${TESTS.length}</span><button data-act="testquit" style="min-height:44px">Esci</button></div><h1 style="padding-bottom:14px">${t.name}</h1></div><div class="media" id="tmedia"></div><div class="in"><div class="row" style="justify-content:space-between;margin-top:12px"><span class="mute" style="flex:1">${t.z ? ZONES[t.z] : 'Prova d’insieme'}</span><button class="alt" data-act="tdraw">${tDraw ? 'Vedi il video' : 'Vedi il disegno'}</button></div><p style="margin-top:12px">${t.how}</p>${!tDraw && VNOTE[t.k] ? `<p class="mute">${VNOTE[t.k]}</p>` : ''}${t.cm ? `<p class="mute">${t.unit}. Usa il cursore o i tasti.</p>` : t.deg ? '<p class="mute">Alza il volume: la voce ti guida. Tre misure di fila per lato, poi la media. Ognuna è confermata solo se il numero resta uguale per 3 secondi.</p>' : ''}<div class="note"><b>Trucchi da evitare</b><ul class="evita">${t.evita.map(x => `<li>${x}</li>`).join('')}</ul>${t.deg ? '' : `<button class="alt" data-act="guida">${guida ? 'Ferma la voce' : 'Ripetili a voce'}</button>`}</div>
    ${t.one ? one('sx', 'Misura') : one('sx', 'Sinistra') + one('dx', 'Destra')}<label class="ck"><input type="checkbox" id="pain"${v.dolore ? ' checked' : ''}>Ho sentito dolore, non solo tiro</label>
    <div class="row" style="flex-wrap:nowrap;margin-top:8px">${i ? '<button class="alt" data-act="testback">Indietro</button>' : ''}<button class="go" id="next" data-act="testnext"${ready ? '' : ' disabled'}>${i == TESTS.length - 1 ? 'Vedi il risultato' : 'Avanti'}</button></div></div>`;
  tMedia?.end(); tMedia = Media($('#tmedia'), null, () => !tDraw); tMedia.set(t.ex, true);
  $('#pain').onchange = e => { v.dolore = e.target.checked; store.set('draft', draft); };
  for (const r of view.querySelectorAll('input[type=range]')) r.oninput = () => setVal(r.dataset.k, +r.value);
}
// Le tre misure del telefono, sotto la media
const tre = (v, k) => { const a = v.m?.[k]; if (!a) return ''; const d = Math.max(...a) - Math.min(...a); return (a.length > 1 ? 'Media di ' : 'Una sola misura: ') + a.map(x => x + '°').join(', ') + (d > 10 ? '. <span class="hot">Molto diverse tra loro: meglio rifarle.</span>' : ''); };
let guida = null; // voce che ripete i trucchi nelle prove senza sensori
function fermaGuida() { if (!guida) return; clearInterval(guida); guida = null; try { speechSynthesis.cancel(); } catch {} }
// Ripete gli avvisi uno dopo l'altro, con una pausa, senza coprire altre frasi
function avvisi(t) { let i = 0, zitto = 0; return () => { const s = window.speechSynthesis; if (!s || !cfg.voce) return; if (s.speaking || s.pending) { zitto = 0; return; } if (++zitto < 4) return; zitto = 0; say(t.evita[i++ % t.evita.length]); }; }
function setVal(k, n, mis) {
  const t = TESTS[draft.i], v = draft.v[t.k], r = $('#r-' + k); v[k] = rng(t) ? clamp(n, ...rng(t)) : n; if (t.one) v.dx = v.sx; if (mis) (v.m ??= {})[k] = mis; else if (v.m) delete v.m[k]; store.set('draft', draft); if ($('#t-' + k)) $('#t-' + k).innerHTML = tre(v, k); const mb = view.querySelector(`.meas[data-v=${k}]`); if (mb) { mb.textContent = 'Misura di nuovo'; mb.classList.replace('go', 'alt'); }
  if (r) r.value = v[k]; if (rng(t)) $('#o-' + k).textContent = show(t, v[k]);
  for (const b of view.querySelectorAll(`.opts [data-k=${k}]`)) b.setAttribute('aria-pressed', +b.dataset.v == v[k]);
  $('#next').disabled = v.sx == null || v.dx == null;
}

const VOLTE = 3; // misure per lato, poi si fa la media
// Misura con i sensori: attesa, zero alla partenza, movimento, valore quando resti fermo per 3 secondi
let met = null;
async function measure(k) {
  const t = TESTS[draft.i], O = window.DeviceOrientationEvent;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
  if (!O) return toast('Questo dispositivo non ha i sensori: rispondi a occhio');
  if (O.requestPermission) { let ok; try { ok = await O.requestPermission(); } catch { ok = 'denied'; } if (ok != 'granted') return toast('Sensori non permessi. Chiudi e riapri l’app per riprovare, o rispondi a occhio'); }
  if (met || !draft || TESTS[draft.i] != t) return;
  const lato = k == 'sx' ? 'Sinistra' : 'Destra', mis = []; let feed, seen = 0, last, sec, wide;
  const nuova = () => { feed = Meter({ turn: t.turn, arm: t.arm, side: k, calm: t.ex.phone == 'foot' ? 1500 : 1000 }); last = null; sec = 0; wide = false; if (met) { clearTimeout(met.end); met.end = setTimeout(scade, 9e4); } };
  const chiudi = () => { const m = Math.round(mis.reduce((a, b) => a + b, 0) / mis.length), x = Math.max(...mis) - Math.min(...mis); stopM(); beep(990, .4); say(`Fatto. ${mis.length > 1 ? 'Media' : 'Misura'} ${m} gradi.${x > 10 ? ' Le misure sono molto diverse: meglio rifarle.' : ''}`); setVal(k, m, mis); toast(`${lato}: ${m} gradi`); };
  const scade = () => { if (mis.length) return chiudi(); stopM(); say('Tempo scaduto.'); toast('Tempo scaduto: riprova'); };
  const conta = () => { $('#mn').textContent = `Misura ${mis.length + 1} di ${VOLTE}`; $('#md').textContent = mis.map(x => x + '°').join('  '); };
  fermaGuida(); tMedia?.end(); tMedia = null; wake(); nuova();
  over.className = 'play'; over.hidden = false;
  over.innerHTML = `<div class="top"><button data-act="mstop">Annulla</button><span id="mn"></span></div><div class="media anim"><svg aria-hidden="true"></svg></div><div class="pbody"><h1>${t.name}</h1><span class="lato">${lato}</span><div class="phase" id="mph">Mettiti in posizione</div><div class="time" id="mt" role="timer">5</div><div class="phase" id="md"></div><p id="mh">${t.start}</p></div>`;
  animate(over.querySelector('svg'), t.ex, k == 'sx'); conta();
  say(`${lato}. ${t.start}`); const parla = avvisi(t);
  const on = e => {
    if (e.beta == null || e.gamma == null) return; seen = 1; if (!met) return;
    const m = feed(performance.now(), [e.alpha || 0, e.beta, e.gamma]);
    met.via = m.phase == 'via';
    if (m.phase == 'attesa') { if (m.left != last && m.left <= 3 && m.left > 0) beep(520); last = m.left; $('#mt').textContent = m.left; return; }
    if (m.ev == 'fermo') { $('#mph').textContent = 'Resta fermo'; $('#mt').textContent = '…'; }
    if (m.ev == 'via') { beep(880, .3); say(t.go); $('#mph').textContent = 'Vai'; $('#mh').textContent = t.go + ' Poi resta fermo 3 secondi nel punto massimo: se il numero cambia il conto riparte.'; sec = 0; }
    if (m.ev == 'verso') { say('Dall’altra parte.'); $('#mph').textContent = 'Dall’altra parte'; sec = 0; }
    if (m.phase == 'via') {
      $('#mt').textContent = m.now + '°';
      if (m.wide != wide) { wide = m.wide; if (wide) say(t.wide[1]); $('#mph').textContent = wide ? t.wide[0] : 'Vai'; sec = 0; }
      const n = m.hold > 500 ? Math.ceil((HOLD - m.hold) / 1000) : 0; // conto alla rovescia mentre resti fermo
      if (n != sec) { if (n) { $('#mph').textContent = `Resta fermo: ${n}`; beep(620, .08); } else if (m.ev != 'verso') $('#mph').textContent = sec ? 'Numero cambiato: riparto' : 'Vai'; sec = n; }
    }
    if (m.ev == 'fatto') {
      mis.push(clamp(m.value, ...t.deg)); met.via = false; if (mis.length >= VOLTE) return chiudi();
      beep(990, .25); say(`${mis[mis.length - 1]} gradi. Torna alla partenza e resta fermo.`); conta(); nuova();
      $('#mph').textContent = 'Torna alla partenza'; $('#mh').textContent = t.start;
    }
  };
  addEventListener('deviceorientation', on);
  met = { on, via: false, voce: setInterval(() => { if (met?.via) parla(); }, 300), tm: setTimeout(() => { if (!seen) { stopM(); toast('Il telefono non manda i dati dei sensori: rispondi a occhio'); } }, 3000), end: setTimeout(scade, 9e4) };
}
function stopM() { if (!met) return; removeEventListener('deviceorientation', met.on); clearTimeout(met.tm); clearTimeout(met.end); clearInterval(met.voce); met = null; lock?.release?.().catch(() => {}); lock = null; closeOver(); }

// Tratti da mostrare: quelli in videos.js, oppure quello scelto a mano nella scheda dell'esercizio
let cuts = store.get('cuts', {});
const clipsOf = id => (VIDEOS[id] || []).map(c => cuts[c.id] ? { ...c, ...cuts[c.id] } : c);
// Video YouTube, con ripiego automatico sull'animazione
let ytReady; const loadYT = () => ytReady ??= new Promise((ok, no) => {
  if (!navigator.onLine) { ytReady = null; return no(); }
  const t = setTimeout(() => { ytReady = null; no(); }, 8000);
  window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(window.YT); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(t); ytReady = null; no(); }; document.head.append(s); });
function Media(box, onState, want = () => cfg.video) {
  let yt = null, live = false, ex = null, mirror = false, n = 0, dead = false, tok = 0, paused = false;
  box.innerHTML = '<svg aria-hidden="true"></svg><div class="hide" id="ytwrap"><div id="yt"></div></div>';
  const svg = box.querySelector('svg'), wrap = box.querySelector('#ytwrap');
  const showVideo = on => { wrap.classList.toggle('hide', !on); svg.style.display = on ? 'none' : ''; box.classList.toggle('anim', !on); if (on) anim = null; else animate(svg, ex, mirror); onState?.(on); };
  const list = () => clipsOf(ex.id); let clip = null, loopT = setInterval(() => { try { if (live && clip && !paused && !box.classList.contains('anim') && yt.getCurrentTime() >= clip.b - .15) yt.seekTo(clip.a, true); } catch {} }, 150);
  const load = i => { clip = list()[i]; yt.loadVideoById({ videoId: clip.id, startSeconds: clip.a }); };
  const fail = () => { n++; if (n < list().length) load(n); else { try { yt.stopVideo(); } catch {} showVideo(false); } };
  function play() {
    const my = ++tok; n = 0;
    if (!want() || !list().length) { try { yt?.pauseVideo(); } catch {} return showVideo(false); }
    if (live) { showVideo(true); load(0); return; }
    showVideo(false);
    if (yt) return;
    loadYT().then(YT => { if (dead || yt) return; if (my != tok && !want()) return;
      yt = new YT.Player('yt', { videoId: list()[0].id, playerVars: { start: Math.floor(list()[0].a), controls: 0, disablekb: 1, iv_load_policy: 3, autoplay: 1, mute: 1, playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0 },
        events: { onReady: () => { if (dead) return; live = true; yt.mute(); if (!want()) return; n = 0; load(0); showVideo(true); if (paused) setTimeout(() => paused && yt.pauseVideo(), 400); },
          onError: fail, onStateChange: e => { if (e.data == 0) { yt.seekTo(clip?.a || 0, true); yt.playVideo(); } } } });
    }).catch(() => { if (!dead) { showVideo(false); toast('Video non raggiungibile: uso l’animazione'); } });
  }
  return { set(e, m) { const same = ex == e; ex = e; mirror = m; if (!same) play(); else if (box.classList.contains('anim')) animate(svg, ex, mirror); }, refresh: play,
    pause(p) { paused = p; if (live && want() && !box.classList.contains('anim')) try { p ? yt.pauseVideo() : yt.playVideo(); } catch {} },
    time: () => { try { return live && want() && !box.classList.contains('anim') ? { t: yt.getCurrentTime(), d: yt.getDuration(), clip } : null; } catch { return null; } },
    scrub(v) { paused = v != null; try { if (v != null) { yt.pauseVideo(); yt.seekTo(v, true); } else yt.playVideo(); } catch {} },
    recut() { clip = list().find(c => c.id == clip.id); paused = false; try { yt.seekTo(clip.a, true); yt.playVideo(); } catch {} },
    end() { dead = true; clearInterval(loopT); tok++; try { yt?.destroy(); } catch {} anim = null; } };
}
const EQ = { muro: 'muro o palo', rialzo: 'panca o divano', sbarra: 'sbarra o punto alto', elastico: 'elastico', rullo: 'rullo di gomma', palla: 'palla dura', bastone: 'bastone o scopa' };
const vidBtn = () => cfg.video ? 'Ferma video' : 'Usa video';

// Scheda esercizio
let sheet = null;
function info(id) {
  const e = exById[id], off = cfg.off.includes(id);
  over.className = ''; over.hidden = false; over.scrollTop = 0;
  over.innerHTML = `<div class="top"><button data-act="close">Chiudi</button><button data-act="vid">${vidBtn()}</button></div><div class="media"></div><div class="in"><h1 style="margin:18px 0 6px">${e.name}</h1><p class="mute">${ZONES[e.z]}${e.s ? ', un lato alla volta' : ''}</p><p>${tag(e)}${TYPE[typeOf(e)].what}</p>${e.eq?.length ? `<p class="mute">Serve: ${e.eq.map(q => EQ[q]).join(', ')}.</p>` : ''}<h2>Come si fa</h2><p>${e.how}</p><p><b>Attenzione:</b> ${e.watch}</p>${sentiBox(e)}<h2>Fatto bene si vede così</h2><p>${e.giusto}</p><h2>Trucchi da evitare</h2><p class="mute">Vengono spontanei e rendono l’esercizio inutile.</p>${trucchi(e)}<p class="mute"><a href="https://www.youtube.com/watch?v=${VIDEOS[id][0].id}" target="_blank" rel="noopener">Apri il video intero su YouTube</a></p><details><summary>Correggi il tratto del video</summary><p class="mute">Scorri il video, poi scegli dove deve iniziare e finire. Vale solo su questo telefono.</p><input type="range" id="scrub" min="0" max="1" step="0.1" value="0" aria-label="Punto del video"><p id="cutinfo" class="mute"></p><div class="row" style="margin-bottom:16px"><button class="alt" data-act="cuta">Inizia qui</button><button class="alt" data-act="cutb">Finisci qui</button><button class="alt" data-act="cut0">Ripristina</button></div></details><button class="alt" data-act="off" data-v="${id}">${off ? 'Rimetti nei flussi' : 'Non propormelo più'}</button></div>`;
  sheet = Media(over.querySelector('.media')); sheet.set(e, e.s);
  const d = over.querySelector('details'), sc = $('#scrub'); d.ontoggle = () => { const x = sheet?.time(); if (!d.open) { sheet?.scrub(null); return; } if (!x) { $('#cutinfo').textContent = 'Il video non è attivo.'; return; } sc.max = x.d; sc.value = x.clip.a; cutInfo(x.clip); };
  sc.oninput = () => sheet?.scrub(+sc.value);
}
const cutInfo = c => $('#cutinfo').textContent = `Ora: da ${c.a.toFixed(1).replace('.', ',')} a ${c.b.toFixed(1).replace('.', ',')} secondi.`;
function cut(k) {
  const x = sheet?.time(); if (!x) return toast('Il video non è attivo');
  const v = +$('#scrub').value, c = { a: x.clip.a, b: x.clip.b }; if (k == '0') delete cuts[x.clip.id];
  else { c[k] = v; if (c.b - c.a < 1.5) return toast('La fine deve stare almeno 2 secondi dopo l’inizio'); cuts[x.clip.id] = c; }
  store.set('cuts', cuts); sheet.recut(); cutInfo(sheet.time().clip); toast(k == '0' ? 'Tratto originale' : 'Salvato');
}
function closeOver() { sheet?.end(); sheet = null; over.hidden = true; over.className = ''; over.innerHTML = ''; route(); }

// Allenamento guidato
let run = null, ac = null, lock = null;
const beep = (f, d = .12) => { if (!ac) return; try { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch {} };
const say = t => { if (!cfg.voce || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; speechSynthesis.speak(u); } catch {} };
async function wake() { try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } }
function stepsOf(items) {
  return items.flatMap((it, n) => it.bi != null ? [{ n, t: PREP, prep: 1 }, { n, t: it.bi }] : [{ n, t: PREP, prep: 1, side: 'sx' }, { n, t: it.sx, side: 'sx' }, { n, t: SWITCH, prep: 1, side: 'dx', sw: 1 }, { n, t: it.dx, side: 'dx' }]);
}
function start() {
  const f = flow(); if (!f.items.length) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
  wake();
  run = { items: f.items, steps: stepsOf(f.items), i: 0, left: 0, end: 0, paused: false, done: 0, seen: new Set(), kind: cfg.kind, sport: cfg.sport, at: Date.now() };
  run.total = run.steps.reduce((s, x) => s + x.t, 0);
  over.className = 'play'; over.hidden = false;
  over.innerHTML = `<div class="top"><button data-act="quit">Esci</button><span id="pn"></span><span><button data-act="voce">${cfg.voce ? 'Voce sì' : 'Voce no'}</button><button data-act="vid">${vidBtn()}</button></span></div><div class="prog"><i></i></div><div class="media"></div><div class="pbody"><h1 id="pname"></h1><span class="lato" id="plato"></span><div class="phase" id="pph"></div><div class="time" id="pt" role="timer"></div><div id="phow"></div></div><div class="ctl"><button data-act="prev">Indietro</button><button class="main" data-act="pause">Pausa</button><button data-act="skip">Avanti</button></div>`;
  run.m = Media(over.querySelector('.media')); enter(0); clearInterval(run.tm); run.tm = setInterval(tick, 200);
}
const minus = t => t[0].toLowerCase() + t.slice(1);
// Cosa dice la voce durante l'esercizio: prima dove si deve sentire, poi un trucco alla volta; nel secondo minuto li ripete più di rado
const frasi = (e, t) => { const r = [[1.5, senti(e)]]; e.trucchi.forEach((x, i) => { r.push([15 + i * 12, 'Evita di ' + minus(x) + '.']); r.push([72 + i * 14, 'Evita di ' + minus(x) + '.']); }); return r.filter(x => x[0] <= t - 7).sort((a, b) => a[0] - b[0]); };
function enter(i, keep) {
  const s = run.steps[run.i = i], it = run.items[s.n], e = exById[it.id];
  run.end = Date.now() + s.t * 1000; run.left = s.t * 1000; run.beeped = null;
  run.m.set(e, s.side == 'sx');
  $('#pname').textContent = e.name; $('#plato').textContent = s.side ? (s.side == 'sx' ? 'Sinistra' : 'Destra') : '';
  $('#pph').textContent = s.sw ? 'Cambia lato' : s.prep ? 'Mettiti in posizione' : TYPE[typeOf(e)].name + ': ' + (typeOf(e) == 'attivo' && !e.d ? 'tieni e spingi' : TYPE[typeOf(e)].cue);
  $('#phow').innerHTML = s.prep ? `<p>${e.how}</p><p class="psenti">${senti(e)}</p>` : `<p class="psenti">${senti(e)}</p><b>Evita di</b><ul>${e.trucchi.map(t => `<li>${minus(t)}</li>`).join('')}</ul><b>Fatto bene</b><p>${e.giusto}</p>`; $('.pbody').scrollTop = 0; run.frasi = s.prep ? [] : frasi(e, s.t); $('#pn').textContent = `${s.n + 1} di ${run.items.length}`;
  if (s.sw) say('Cambia lato. Destra.'); else if (s.prep) say(e.name + (s.side ? '. Lato sinistro.' : '.')); else beep(880, .3);
  tick(true);
}
function tick(force) {
  if (!run || (run.paused && force !== true)) return;
  const s = run.steps[run.i], ms = run.paused ? run.left : run.end - Date.now(), n = Math.max(0, Math.ceil(ms / 1000));
  $('#pt').textContent = n > 59 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n;
  const before = run.steps.slice(0, run.i).reduce((a, x) => a + x.t, 0);
  over.querySelector('.prog i').style.width = (before + s.t - Math.max(0, ms) / 1000) / run.total * 100 + '%';
  if (!run.paused && run.frasi?.length && s.t - ms / 1000 >= run.frasi[0][0]) say(run.frasi.shift()[1]);
  if (n <= 3 && n > 0 && run.beeped != n && !run.paused) { run.beeped = n; beep(520); }
  if (ms <= 0 && !run.paused) { run.done += s.t; if (!s.prep) run.seen.add(run.items[s.n].id); next(); }
}
const next = () => run.i + 1 < run.steps.length ? enter(run.i + 1) : finish(true);
function pause(p) {
  if (!run || run.paused == p) return;
  if (p) { run.left = Math.max(0, run.end - Date.now()); try { speechSynthesis.pause?.(); speechSynthesis.cancel(); } catch {} } else { run.end = Date.now() + run.left; ac?.resume?.(); wake(); }
  run.paused = p; run.m.pause(p); over.querySelector('[data-act=pause]').textContent = p ? 'Riprendi' : 'Pausa';
}
function skip(d) {
  const s = run.steps[run.i]; run.done += Math.round(s.t - (run.paused ? run.left : run.end - Date.now()) / 1000);
  const wasP = run.paused; let j;
  if (d > 0) { j = run.i + 1; if (s.prep) j++; } else { j = run.i; while (j > 0 && run.steps[j - 1].n == s.n) j--; if (j == run.i && j > 0) { j--; while (j > 0 && run.steps[j - 1].n == run.steps[j].n) j--; } }
  if (j >= run.steps.length) return finish(true);
  if (wasP) pause(false); enter(j);
}
function finish(full) {
  clearInterval(run.tm); const r = run; run = null; r.m.end(); lock?.release?.().catch(() => {}); lock = null;
  if (r.seen.size && r.done >= 45) { sessions.push({ at: r.at, kind: r.kind, sport: r.kind == 'daily' ? null : r.sport, secs: r.done, ex: [...r.seen] }); store.set('sessions', sessions); swaps = {}; toast('Sessione salvata'); }
  if (!full) return closeOver();
  beep(660, .2); setTimeout(() => beep(990, .4), 220); say('Finito. Bel lavoro.');
  over.className = ''; over.innerHTML = `<div class="stage" style="padding-top:calc(48px + env(safe-area-inset-top))"><h1>Finito</h1><svg id="hero" aria-hidden="true"></svg></div><div class="in"><p style="margin:20px 0">${plural(Math.max(1, Math.round(r.done / 60)), 'minuto', 'minuti')}, ${plural(r.seen.size, 'esercizio', 'esercizi')}.</p><button class="go" data-act="close">Chiudi</button></div>`;
  animate($('#over #hero'), exById['tor-bambino'], false);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); stopM(); } });

// Dati
// Tempo di esercizio per settimana (dal lunedì), mese e anno, ricavato dalle sessioni salvate
const chiavi = at => { const d = new Date(at), l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return [ymd(l, '-'), ymd(d, '-').slice(0, 7), String(d.getFullYear())]; };
function minuti() {
  const r = { settimane: {}, mesi: {}, anni: {} };
  for (const s of sessions) chiavi(s.at).forEach((k, i) => { const x = Object.values(r)[i][k] ??= { minuti: 0, sessioni: 0 }; x.minuti += s.secs / 60; x.sessioni++; });
  for (const g of Object.values(r)) for (const x of Object.values(g)) x.minuti = Math.round(x.minuti);
  return r;
}
const ore = m => m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
function summary() {
  const l = last(), Z = zoneScores(l), M = minuti(), K = chiavi(Date.now()), riga = (t, x) => `\n- ${t}: ${ore(x?.minuti || 0)}, ${plural(x?.sessioni || 0, 'sessione', 'sessioni')}`;
  return (l ? `Test di mobilità del ${day(l.at)}: ${total(Z)}/100\n` + Object.entries(Z).map(([z, s]) => `- ${ZONES[z]}: ${s.insieme ? s.sx : `sinistra ${s.sx}, destra ${s.dx}`}${s.dolore ? ' (dolore)' : ''}`).join('\n') + '\nProve:\n' + Object.values(testScores(l)).map(s => `- ${s.t.name || ZONES[s.t.z]}: ${s.t.one || s.t.insieme ? s.sx : `sinistra ${s.sx}, destra ${s.dx}`}${rng(s.t) ? ` (${s.t.one ? rawOf(s.t, s.raw.sx) : rawOf(s.t, s.raw.sx) + ', ' + rawOf(s.t, s.raw.dx)})` : ''}`).join('\n') : 'Nessun test ancora.') + '\nTempo di stretching:' + riga('Questa settimana', M.settimane[K[0]]) + riga('Questo mese', M.mesi[K[1]]) + riga('Quest’anno', M.anni[K[2]]);
}
function saveFile(name, type, text) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
const pad = n => String(n).padStart(2, '0'), ymd = (d, s = '') => d.getFullYear() + s + pad(d.getMonth() + 1) + s + pad(d.getDate());
async function restore(ev) {
  const f = ev.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (d.app != 'mobilita' || !Array.isArray(d.tests) || !Array.isArray(d.sessions)) throw 0;
    const num = x => typeof x == 'number' && isFinite(x), merge = (a, b) => [...new Map([...a, ...b].map(x => [x.at, x])).values()].sort((x, y) => x.at - y.at);
    const ts = d.tests.filter(t => num(t?.at) && t.v).map(t => ({ at: t.at, v: Object.fromEntries([...TESTS, ...OLD].filter(q => num(t.v[q.k]?.sx) && num(t.v[q.k]?.dx)).map(q => [q.k, { sx: t.v[q.k].sx, dx: t.v[q.k].dx, dolore: !!t.v[q.k].dolore, ...(['sx', 'dx'].some(k => Array.isArray(t.v[q.k].m?.[k])) ? { m: Object.fromEntries(['sx', 'dx'].filter(k => Array.isArray(t.v[q.k].m[k])).map(k => [k, t.v[q.k].m[k].filter(num)])) } : {}) }])) })).filter(t => Object.keys(t.v).length);
    const ss = d.sessions.filter(s => num(s?.at) && num(s.secs)).map(s => ({ at: s.at, secs: s.secs, kind: ['pre', 'post'].includes(s.kind) ? s.kind : 'daily', sport: SPORT[s.sport] ? s.sport : null, ex: (s.ex || []).filter(x => exById[x]) }));
    tests = merge(tests, ts); sessions = merge(sessions, ss); store.set('tests', tests); store.set('sessions', sessions); route(); toast('Copia ripristinata');
  } catch { toast('Questo file non è una copia valida'); }
}

const A = {
  go: v => location.hash = v, kind(v) { cfg.kind = v; swaps = {}; saveCfg(); route(1); }, sport(v) { cfg.sport = v; swaps = {}; saveCfg(); route(1); }, dur(v) { cfg.dur[cfg.kind] = +v; swaps = {}; saveCfg(); route(1); },
  eq(v) { cfg.eq = cfg.eq.includes(v) ? cfg.eq.filter(x => x != v) : [...cfg.eq, v]; swaps = {}; saveCfg(); route(1); },
  swap(v) { swaps[v] = (swaps[v] || 0) + 1; route(1); }, zone(v) { zoneF = v; route(1); }, type(v) { typeF = v; route(1); }, info, start, close: closeOver,
  off(v) { cfg.off = cfg.off.includes(v) ? cfg.off.filter(x => x != v) : [...cfg.off, v]; saveCfg(); toast(cfg.off.includes(v) ? 'Escluso dai flussi' : 'Rimesso nei flussi'); closeOver(); },
  vid(v, b) { cfg.video = !cfg.video; saveCfg(); b.textContent = vidBtn(); (run?.m || sheet)?.refresh(); }, voce(v, b) { cfg.voce = !cfg.voce; saveCfg(); b.textContent = cfg.voce ? 'Voce sì' : 'Voce no'; if (!cfg.voce) try { speechSynthesis.cancel(); } catch {} },
  cuta: () => cut('a'), cutb: () => cut('b'), cut0: () => cut('0'),
  pause: () => pause(!run.paused), skip: () => skip(1), prev: () => skip(-1),
  quit(v, b) { if (!b.dataset.sure) { pause(true); b.dataset.sure = 1; b.textContent = 'Esci davvero?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Esci'; } }, 4000); return; } finish(false); },
  measure, mstop(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Annullo?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Annulla'; } }, 3000); return; } try { speechSynthesis.cancel(); } catch {} stopM(); },
  teststart() { draft = { ver: 2, i: 0, v: {} }; store.set('draft', draft); route(); }, testquit() { location.hash = 'oggi'; }, testback() { draft.i--; store.set('draft', draft); route(); },
  testnext() { if (draft.i < TESTS.length - 1) { draft.i++; store.set('draft', draft); return route(); } tests.push({ at: Date.now(), v: draft.v }); store.set('tests', tests); draft = null; store.set('draft', null); swaps = {}; location.hash = 'progressi'; toast('Test salvato'); },
  guida(v, b) { if (guida) { fermaGuida(); b.textContent = 'Ripetili a voce'; return; } cfg.voce = true; saveCfg(); const t = TESTS[draft.i], p = avvisi(t); say(t.evita[0]); guida = setInterval(p, 500); b.textContent = 'Ferma la voce'; },
  tdraw() { tDraw = !tDraw; route(1); },
  opt: (v, b) => setVal(b.dataset.k, +v),
  step(v, b) { const t = TESTS[draft.i], k = b.dataset.k; setVal(k, (draft.v[t.k][k] ?? Math.round(rng(t)[1] / 2)) + +v); },
  del(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sicuro?'; b.classList.add('hot'); return; } if (b.dataset.k == 'test') { tests = tests.filter(t => t.at != v); store.set('tests', tests); } else { sessions = sessions.filter(t => t.at != v); store.set('sessions', sessions); } route(1); },
  // Il diario personale legge at, kind, sport, secs, ex e usa at per non duplicare: non cambiare questi campi
  diario() { if (!sessions.length) return toast('Non ci sono ancora sessioni'); const t = JSON.stringify({ app: 'mobilita', sessions }), no = () => toast('Copia non riuscita'); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast('Copiato: ora incollalo nel diario'), no) : no(); },
  backup() { saveFile(`mobilita-${ymd(new Date(), '-')}.json`, 'application/json', JSON.stringify({ app: 'mobilita', riassunto: summary().split('\n'), tempo: minuti(), tests, sessions }, null, 1)); }, restore() { $('#file').click(); },
  ics() { const d = new Date(last().at); d.setDate(d.getDate() + 30); const e = new Date(d); e.setDate(e.getDate() + 1); saveFile('prossimo-test.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mobilita//IT', 'BEGIN:VEVENT', `UID:test-${last().at}@mobilita`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(e)}`, 'SUMMARY:Test di mobilità', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Test di mobilità', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act](b.dataset.v, b); });
function route(keep) {
  if (!keep) fermaGuida();
  const h = location.hash.slice(1), k = Object.hasOwn(V, h) ? h : 'oggi', y = view.scrollTop;
  for (const a of $('#tabs').children) a.toggleAttribute('aria-current', a.hash == '#' + k);
  tMedia?.end(); tMedia = null; V[k](); view.scrollTop = keep === 1 ? y : 0;
}
addEventListener('hashchange', () => route()); route();
if ('serviceWorker' in navigator && /^https:|localhost/.test(location.origin)) {
  // Versione nuova: la pagina si ricarica da sola, mai durante una misura o una sessione
  const sw = navigator.serviceWorker, had = !!sw.controller; let nuova = false;
  const cambia = () => { if (nuova && !met && !run && over.hidden) { nuova = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (had) { nuova = true; cambia(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  setInterval(cambia, 3000);
}
}
