// Punteggi e costruzione dei flussi. Nessun accesso alla pagina: si prova da solo.
const PREP = 8, SWITCH = 5; // secondi per mettersi in posizione e per cambiare lato
const DAY = 864e5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const scoreOf = (t, v) => v == null ? null : Math.round(clamp(t.f ? t.f(v) : v, 0, 100));
// test: { at, v: { prova: { sx, dx, dolore } } }
function testScores(test) {
  const r = {};
  for (const t of [...TESTS, ...OLD]) { const v = test?.v?.[t.k]; if (!v) continue; const m = t.insieme && v.sx != null && v.dx != null ? (v.sx + v.dx) / 2 : null, sx = scoreOf(t, m ?? v.sx), dx = scoreOf(t, m ?? v.dx); if (sx != null && dx != null) r[t.k] = { t, sx, dx, avg: (sx + dx) / 2, dolore: !!v.dolore, raw: v }; }
  return r;
}
// Zona con più prove: metà media e metà prova peggiore, così un movimento molto rigido non si nasconde dietro uno buono
function zoneScores(test) {
  const g = {}, r = {}, mix = a => Math.round((a.reduce((x, y) => x + y, 0) / a.length + Math.min(...a)) / 2);
  for (const s of Object.values(testScores(test))) if (s.t.z) (g[s.t.z] ??= []).push(s);
  for (const z in g) { const sx = mix(g[z].map(s => s.sx)), dx = mix(g[z].map(s => s.dx)); r[z] = { sx, dx, avg: (sx + dx) / 2, dolore: g[z].some(s => s.dolore), parts: g[z], insieme: g[z].every(s => s.t.insieme) }; }
  return r;
}
const total = z => { const a = Object.values(z); return a.length ? Math.round(a.reduce((s, x) => s + x.avg, 0) / a.length) : null; };
// Quanto una zona ha bisogno di lavoro: rigidità, più un extra se i due lati sono diversi
const need = s => s ? 1 - s.avg / 100 + .6 * Math.abs(s.sx - s.dx) / 100 : .5;
// Regola sui lati, scelta da chi usa l'app (lato): il lato da curare lavora sempre almeno quanto l'altro e, se è chiaramente più rigido, fa 2 minuti contro 1.
// Con 'pari' il minuto in più va al lato più rigido, qualunque sia.
const extraSide = (s, lato) => { if (!s) return null; const d = s.dx - s.sx, k = d >= 15 ? 'sx' : d <= -15 ? 'dx' : null; return lato == 'pari' || k == lato ? k : null; };
// Consigli scritti per chi cura il sinistro: si girano per il destro, e con 'pari' si tolgono le frasi che parlano di un lato
const guarda = (t, lato) => {
  if (lato == 'dx') return t.replace(/sinistr|destr/gi, w => ({ sinistr: 'destr', destr: 'sinistr', Sinistr: 'Destr', Destr: 'Sinistr' })[w]);
  if (lato == 'pari') return t.split(/(?<=[.!?]) /).filter(f => !/sinistr|destr/i.test(f)).join(' ') || 'Lavora allo stesso modo sui due lati.';
  return t;
};
const favOf = (id, T) => Object.values(T).filter(s => s.t.fav?.includes(id)).sort((a, b) => a.avg - b.avg)[0];
// Blocchi interi: 1 o 2 minuti, oppure 1 o 2 minuti per lato
const workOf = o => o.bi ?? o.sx + o.dx;

function buildFlow({ kind, sport, min, test, sessions = [], eq = [], off = [], swaps = {}, lato = 'sx', now = Date.now() }) {
  const Z = zoneScores(test), T = testScores(test), pre = kind == 'pre', daily = kind == 'daily';
  const lastZ = {}, lastE = {};
  for (const s of sessions) for (const id of s.ex || []) { const e = exById[id]; if (!e) continue; lastE[id] = Math.max(lastE[id] || 0, s.at); if (s.kind == 'daily') lastZ[e.z] = Math.max(lastZ[e.z] || 0, s.at); }
  const ok = e => !Z[e.z]?.dolore && !off.includes(e.id) && (e.eq || []).every(q => eq.includes(q)) && (e.pos < 1 || eq.includes('terra')) && (pre ? e.d : daily || !e.d);
  let pool = EX.filter(ok);
  const W = daily ? Object.fromEntries(Object.keys(ZONES).map(z => [z, 1])) : SPORT[sport].w;
  pool = pool.filter(e => W[e.z]);
  const pr = {};
  for (const z in W) { const h = (now - (lastZ[z] || 0)) / 36e5; pr[z] = W[z] * (daily ? .15 + need(Z[z]) ** 1.3 : .35 + need(Z[z])) * (daily && lastZ[z] ? (h < 20 ? .55 : h < 44 ? .85 : 1) : 1); }
  // min = minuti di esercizio, senza contare i cambi. Quanti blocchi lunghi: nessuno nelle sessioni corte e prima dello sport
  const longs = pre ? 0 : { 3: 0, 7: 1, 8: 1, 15: 2, 22: 3 }[min] ?? 0;
  // A parità di zona: prima gli esercizi non visti da più tempo, poi un ordine che cambia ogni giorno
  const today = Math.floor(now / DAY), mix = id => { let h = today; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; };
  const seen = id => lastE[id] ? Math.max(0, 1 - (now - lastE[id]) / DAY / 30) : 0;
  // Se in una zona c'è una prova andata peggio, passano avanti gli esercizi fatti per quella prova
  const fit = {}; for (const e of pool) { const s = favOf(e.id, T); fit[e.id] = s && Z[e.z] ? clamp((60 - s.avg) / 100, 0, .1) * .35 : 0; }
  // Per i lati conta la prova legata all'esercizio, se c'è, altrimenti la zona
  const sides = e => favOf(e.id, T) || Z[e.z];
  const more = o => extraSide(sides(exById[o.id]), lato);
  const cnt = {}, items = [], maxDyn = daily ? Math.max(1, Math.round(min / 8)) : 99;
  let left = min;
  const nDyn = () => items.filter(e => e.d).length;
  while (left > 0) {
    let best = null, bz = -1;
    for (const e of pool) {
      if (items.includes(e) || (e.s ? 2 : 1) > left || (e.d && nDyn() >= maxDyn) || (cnt[e.z] || 0) >= 3) continue;
      const p = pr[e.z] / (1 + 1.1 * (cnt[e.z] || 0)) - (seen(e.id) * .04 - mix(e.id) * .01 - fit[e.id]) * pr[e.z] + (daily && e.d ? (nDyn() ? -.02 : .01) : 0);
      if (p > bz) { bz = p; best = e; }
    }
    if (!best) break;
    items.push(best); cnt[best.z] = (cnt[best.z] || 0) + 1; left -= best.s ? 2 : 1;
  }
  // Scambi chiesti a mano: stessa zona, stesso tipo se possibile
  const list = items.map(e => { let x = e, n = swaps[e.id] || 0; const alt = [e, ...EX.filter(a => ok(a) && a.z == e.z && a != e && !items.includes(a)).sort((a, b) => (!!b.d == !!e.d) - (!!a.d == !!e.d) || (!!b.s == !!e.s) - (!!a.s == !!e.s))]; if (n) x = alt[n % alt.length]; return { e: x, from: e.id, alts: alt.length - 1 }; });
  list.sort((a, b) => pre ? b.e.pos - a.e.pos : (b.e.d || 0) - (a.e.d || 0) || a.e.pos - b.e.pos);
  if (!list.length) return { items: [], secs: 0, all: 0, Z };
  const out = list.map(({ e, from, alts }) => e.s ? { id: e.id, from, alts, sx: 1, dx: 1 } : { id: e.id, from, alts, bi: 1 });
  let used = out.reduce((s, o) => s + workOf(o), 0), long = 0;
  const E = o => exById[o.id], byNeed = out.slice().sort((a, b) => need(Z[E(b).z]) - need(Z[E(a).z]));
  // Allunga di un minuto: prima il lato da curare dove è più rigido, poi le posizioni tenute a due lati
  const grow = o => { const e = E(o); if (e.d || e.cap) return false; if (e.s) { const k = more(o); if (!k || o[k] > 1) return false; o[k] = 2; } else { if (o.bi > 1) return false; o.bi = 2; } used++; long++; return true; };
  // Fa posto a un blocco lungo togliendo un minuto dove la zona resta comunque coperta
  const drop = (keep, force) => { const i = out.findLastIndex(o => o != keep && o.bi == 1 && (force ? byNeed.indexOf(o) >= byNeed.length / 2 : out.some(x => x != o && E(x).z == E(o).z))); if (i < 0) return false; byNeed.splice(byNeed.indexOf(out[i]), 1); out.splice(i, 1); used--; return true; };
  // Se un cambio a mano ha allungato il flusso, si torna alla durata scelta
  while (used > min && out.length > 1) { const o = byNeed.pop(); out.splice(out.indexOf(o), 1); used -= workOf(o); }
  for (const o of byNeed.slice()) { if (used >= min) break; grow(o); }
  for (const o of byNeed.slice()) { if (long >= longs) break; if (!out.includes(o) || E(o).d || E(o).cap || (E(o).s ? !more(o) || o[more(o)] > 1 : o.bi > 1)) continue; if (used >= min && !drop(o, E(o).s && !long)) continue; grow(o); }
  // Più raro: 2 minuti per lato, solo nel flusso lungo e solo per una zona molto rigida
  if (daily && min == 22) { const o = byNeed.find(o => E(o).s && !E(o).d && !E(o).cap && workOf(o) < 4 && need(Z[E(o).z]) >= .6 && Z[E(o).z]); if (o) { const add = 4 - workOf(o); let ok = true; while (used + add > min && (ok = drop(o))); if (ok) { used += add; o.sx = o.dx = 2; } } }
  for (const o of byNeed) { if (used >= min) break; grow(o); }
  // Se con i filtri attivi restano minuti, si allungano anche gli altri blocchi fino a 2 minuti
  for (const o of byNeed) { if (used >= min || E(o).cap) continue; if (o.bi == 1) { o.bi = 2; used++; } else if (o.sx == 1 && o.dx == 1) { if (lato == 'pari' && !more(o) && used + 2 <= min) { o.sx = o.dx = 2; used += 2; } else { o[more(o) || (lato == 'dx' ? 'dx' : 'sx')] = 2; used++; } } }
  for (const o of out) for (const k of ['bi', 'sx', 'dx']) if (o[k] != null) o[k] *= 60;
  return { items: out, secs: used * 60, all: out.reduce((s, o) => s + workOf(o) + PREP + (o.bi ? 0 : SWITCH), 0), Z };
}
