// Punteggi e costruzione dei flussi. Nessun accesso alla pagina: si prova da solo.
const PREP = 8, SWITCH = 5; // secondi per mettersi in posizione e per cambiare lato
const DAY = 864e5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const scoreOf = (t, v) => v == null ? null : Math.round(clamp(t.cm ? t.f(v) : v, 0, 100));
// test: { at, v: { zona: { sx, dx, dolore } } }
function zoneScores(test) {
  const r = {};
  for (const t of TESTS) { const v = test?.v?.[t.z]; if (!v) continue; const sx = scoreOf(t, v.sx), dx = scoreOf(t, v.dx); if (sx == null || dx == null) continue; r[t.z] = { sx, dx, avg: (sx + dx) / 2, dolore: !!v.dolore }; }
  return r;
}
const total = z => { const a = Object.values(z); return a.length ? Math.round(a.reduce((s, x) => s + x.avg, 0) / a.length) : null; };
// Quanto una zona ha bisogno di lavoro: rigidità, più un extra se i due lati sono diversi
const need = s => s ? 1 - s.avg / 100 + .6 * Math.abs(s.sx - s.dx) / 100 : .5;
// Regola sui lati: il sinistro lavora sempre almeno quanto il destro. Se è il più rigido riceve fino al 40% in più.
const leftBonus = s => s && s.dx > s.sx ? 1 + clamp((s.dx - s.sx) / 50, .15, .4) : 1;

function buildFlow({ kind, sport, min, test, sessions = [], eq = [], off = [], swaps = {}, now = Date.now() }) {
  const Z = zoneScores(test), pre = kind == 'pre', daily = kind == 'daily';
  const lastZ = {}, lastE = {};
  for (const s of sessions) for (const id of s.ex || []) { const e = exById[id]; if (!e) continue; lastE[id] = Math.max(lastE[id] || 0, s.at); if (s.kind == 'daily') lastZ[e.z] = Math.max(lastZ[e.z] || 0, s.at); }
  const ok = e => !Z[e.z]?.dolore && !off.includes(e.id) && (e.eq || []).every(q => eq.includes(q)) && (e.pos < 1 || eq.includes('terra')) && (pre ? e.d : daily || !e.d);
  let pool = EX.filter(ok);
  const W = daily ? Object.fromEntries(Object.keys(ZONES).map(z => [z, 1])) : SPORT[sport].w;
  pool = pool.filter(e => W[e.z]);
  const pr = {};
  for (const z in W) { const h = (now - (lastZ[z] || 0)) / 36e5; pr[z] = W[z] * (daily ? .15 + need(Z[z]) ** 1.3 : .35 + need(Z[z])) * (daily && lastZ[z] ? (h < 20 ? .55 : h < 44 ? .85 : 1) : 1); }
  const T = min * 60, want = { daily: { 8: 5, 15: 8, 22: 11 }, pre: { 3: 4, 7: 7, 15: 12 }, post: { 3: 2, 7: 4, 15: 8 } }[kind][min] + (kind == "post" && min == 7 && sport == "calisthenics" ? 1 : 0);
  const cnt = {}, items = [];
  const nDyn = () => items.filter(e => e.d).length, maxDyn = daily ? Math.max(1, Math.round(want / 4)) : 99;
  while (items.length < want) {
    let best = null, bz = -1;
    for (const e of pool) {
      if (items.includes(e) || (e.d && nDyn() >= maxDyn) || (cnt[e.z] || 0) >= 3) continue;
      const p = pr[e.z] / (1 + 1.1 * (cnt[e.z] || 0)) - (lastE[e.id] ? (lastE[e.id] / now) * .004 * pr[e.z] : 0) + (daily && e.d ? (nDyn() ? -.02 : .01) : 0);
      if (p > bz) { bz = p; best = e; }
    }
    if (!best) break;
    items.push(best); cnt[best.z] = (cnt[best.z] || 0) + 1;
  }
  // Scambi chiesti a mano: stessa zona, stesso tipo se possibile
  const list = items.map(e => { let x = e, n = swaps[e.id] || 0; const alt = [e, ...EX.filter(a => ok(a) && a.z == e.z && a != e && !items.includes(a))]; if (n) x = alt[n % alt.length]; return { e: x, from: e.id, alts: alt.length - 1 }; });
  list.sort((a, b) => pre ? b.e.pos - a.e.pos : (b.e.d || 0) - (a.e.d || 0) || a.e.pos - b.e.pos);
  if (!list.length) return { items: [], secs: 0, Z };
  // Tempi: si riempie esattamente la durata scelta, dentro limiti sensati per lato
  const U = list.map(({ e }) => ({ L: e.s ? (pre ? Math.min(1.25, leftBonus(Z[e.z])) : leftBonus(Z[e.z])) : 0, w: (e.s ? 1 : 1.35) * (e.d ? .8 : 1) * (.8 + .5 * need(Z[e.z])), cap: e.cap, hi: e.cap || (pre ? 45 : e.d ? 60 : 90) }));
  const avail = T - list.reduce((s, { e }) => s + PREP + (e.s ? SWITCH : 0), 0), mult = U.map(u => u.L ? 1 + u.L : 1);
  let per = U.map(() => 0), lo = 0, hi = 4000;
  const fill = k => U.map((u, i) => clamp(u.w * k, pre ? 13 : 20, u.hi * (u.L || u.cap ? 1 : 1.35) / (u.L || 1)));
  for (let i = 0; i < 50; i++) { const k = (lo + hi) / 2; per = fill(k); per.reduce((s, p, i) => s + p * mult[i], 0) > avail ? hi = k : lo = k; }
  const out = list.map((x, i) => { const u = U[i]; const o = { id: x.e.id, from: x.from, alts: x.alts }; if (x.e.s) { o.dx = Math.floor(per[i]); o.sx = Math.max(o.dx, Math.floor(per[i] * u.L)); } else o.bi = Math.floor(per[i]); return o; });
  const sum = () => out.reduce((s, o) => s + PREP + (o.bi ?? o.sx + SWITCH + o.dx), 0);
  // I secondi rimasti vanno al sinistro o agli esercizi a due lati, mai solo al destro
  for (let i = 0, g = T - sum(); g > 0; i++, g--) { const o = out[i % out.length]; o.bi != null ? o.bi++ : o.sx++; }
  return { items: out, secs: sum(), Z };
}
