// Figura animata. Coordinate con y verso l'alto, pavimento a y=0.
// Vista laterale: la figura guarda a destra, quindi il lato vicino è il DESTRO. Specchiata = SINISTRO.
// Posa: h bacino, t angolo busto (0 = in piedi, + = avanti), c curva della schiena, n angolo testa,
// a/b mano vicina/lontana, f/g caviglia vicina/lontana: [x, y, verso piega, angolo piede, x e y del gomito/ginocchio]
const LEN = { torso: 50, arm: 28, fore: 28, thigh: 42, shin: 42 };
const rad = d => d * Math.PI / 180;
function limb(r, t, l1, l2, def) {
  const s = t[2] ?? def;
  let dx = t[0] - r[0], dy = t[1] - r[1], d = Math.hypot(dx, dy) || .01;
  if (t[4] != null) return [r, [t[4], t[5]], [t[0], t[1]], 0];
  const over = d - (l1 + l2), m = Math.min(d, l1 + l2 - .01);
  dx /= d; dy /= d;
  const x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [r, [r[0] + dx * x - dy * h * s, r[1] + dy * x + dx * h * s], [r[0] + dx * m, r[1] + dy * m], over];
}
function joints(p, front) {
  const a = rad(p.t || 0), u = [Math.sin(a), Math.cos(a)], sh = [p.h[0] + u[0] * LEN.torso, p.h[1] + u[1] * LEN.torso];
  const w = front ? (p.w ?? 1) : 0, sw = 15 * w, hw = 8 * (front ? 1 : 0);
  const na = a + rad(p.n || 0), v = [Math.sin(na), Math.cos(na)];
  const side = (o, k, s) => [o[0] + s * k * u[1], o[1] - s * k * u[0]];
  if (p.aa != null) { const k = rad(p.aa); p = { ...p, a: [sh[0] + 55 * Math.cos(k), sh[1] + 55 * Math.sin(k), 1] }; } // braccio teso che ruota attorno alla spalla
  // a pancia in giù: ginocchio piegato di ka gradi, coscia a terra; prende = la mano va alla caviglia
  if (p.ka != null) {
    const k = [p.h[0] - 36, p.h[1] - 2], g = rad(180 - p.ka), f = [k[0] + 42 * Math.cos(g), k[1] + 42 * Math.sin(g)], m = Math.min(1, p.prende || 0);
    p = { ...p, f: [...f, 1, 188 - p.ka, ...k], a: [p.a[0] + (f[0] - p.a[0]) * m, p.a[1] + (f[1] - p.a[1]) * m, 1] };
  }
  const def = front ? 0.01 : 1;
  return { hip: p.h, sh, head: [sh[0] + v[0] * 21, sh[1] + v[1] * 21], neck: sh, u, c: p.c || 0, sw, hw,
    an: limb(side(sh, sw, -1), p.a, LEN.arm, LEN.fore, -def), af: limb(side(sh, sw, 1), p.b || p.a, LEN.arm, LEN.fore, -def),
    ln: limb(side(p.h, hw, -1), p.f, LEN.thigh, LEN.shin, def), lf: limb(side(p.h, hw, 1), p.g || p.f, LEN.thigh, LEN.shin, def),
    fa: p.f[3] ?? (front ? -90 : 0), ga: (p.g || p.f)[3] ?? (front ? -90 : 0) };
}
const q = n => n.toFixed(1), pt = p => q(p[0]) + ' ' + q(-p[1]);
const ln = (a, b, w, c) => `<path d="M${pt(a)}L${pt(b)}" stroke="${c}" stroke-width="${w}"/>`;
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
// Busto visto dall'alto: guarda verso l'alto dello schermo, quindi gira a DESTRA; specchiato = SINISTRA. r = gradi di rotazione.
function drawTop(p) {
  const S = '#f2bd98', W = '#fff4f1', K = '#8c5be8', L = (x1, y1, x2, y2, w, c) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}"/>`;
  let o = '<rect x="-32" y="-66" width="64" height="48" rx="5" fill="#8a4a7e"/>';
  for (const s of [-1, 1]) o += L(s * 15, -92, s * 15, -100, 9, S) + L(s * 11, -42, s * 15, -86, 17, K);
  o += '<rect x="-7.5" y="-92" width="15" height="22" rx="5" fill="#ffd9e3"/><path d="M0 -42V-116" stroke="#fff4f1" stroke-width="1.5" stroke-dasharray="1 5" opacity=".8"/>';
  o += `<g transform="translate(0 -42) rotate(${q(p.r || 0)})"><ellipse rx="29" ry="13" fill="${W}"/><path d="M18 9.5Q27 6 27 -3" stroke="#ff3d1f" stroke-width="5"/>`;
  o += '<rect x="-8" y="-47" width="16" height="33" rx="3" fill="#1c0a19" stroke="#ffd9e3" stroke-width="1.5"/><rect x="-5.5" y="-43.5" width="11" height="25" rx="1.5" fill="#6338b4"/>';
  for (const s of [-1, 1]) o += L(s * 26, -2, s * 24, -17, 11, W) + L(s * 24, -18, s * 10.5, -26, 8, S) + `<circle cx="${s * 9.5}" cy="-27" r="4.5" fill="${S}"/>`;
  return o + `<path d="M0 -12V-14.5" stroke="${S}" stroke-width="5"/><circle r="12" fill="${S}"/><circle cy="1.5" r="11.5" fill="#2a1020"/></g>`;
}
function drawFig(ex, p) {
  if (ex.sopra) return drawTop(p);
  const j = joints(p, ex.front), S = '#f2bd98', Sd = '#c98a68', W = '#fff4f1', Wd = '#d9c3cf', K = '#8c5be8', Kd = '#6338b4', H = '#ff3d1f';
  let o = '';
  for (const e of ex.props || []) {
    if (e[0] == 'wall') o += `<rect x="${e[1] < 0 ? e[1] - 300 : e[1]}" y="-420" width="300" height="420" fill="#5b2453"/>`;
    if (e[0] == 'box') o += `<rect x="${e[1]}" y="${-e[3]}" width="${e[2]}" height="${e[3]}" rx="4" fill="#8a4a7e"/>`;
    if (e[0] == 'bar') o += `<circle cx="${e[1]}" cy="${-e[2]}" r="4.5" fill="#cdb9d8"/><path d="M${e[1]} ${-e[2]}V-420" stroke="#cdb9d8" stroke-width="0"/>`;
  }
  const foot = (l, a, c) => { const k = l[2], b = [k[0] + Math.cos(rad(a)) * (ex.front ? 5 : 15), k[1] - 2.5 + Math.sin(rad(a)) * (ex.front ? 3 : 15)]; return ln([k[0], k[1] - 2], b, 7.5, c); };
  const leg = (l, a, s, k) => ln(l[1], l[2], 10.5, s) + foot(l, a, s) + ln(l[0], l[1], 15, s) + ln(l[0], mix(l[0], l[1], .62), 18, k);
  const arm = (l, s, w) => ln(l[1], l[2], 8, s) + `<circle cx="${q(l[2][0])}" cy="${q(-l[2][1])}" r="5" fill="${s}"/>` + ln(l[0], l[1], 9.5, s) + ln(l[0], mix(l[0], l[1], .45), 11.5, w);
  const m = mix(j.hip, j.sh, .5), cp = [m[0] - j.u[1] * j.c * 2, m[1] + j.u[0] * j.c * 2];
  const torso = () => ex.front
    ? `<path d="M${pt(j.ln[0])}L${pt(j.lf[0])}L${pt(j.af[0])}L${pt(j.an[0])}Z" fill="${W}" stroke="${W}" stroke-width="13"/>` + ln(j.ln[0], j.lf[0], 17, K)
    : `<path d="M${pt(j.hip)}Q${pt(cp)} ${pt(j.sh)}" stroke="${W}" stroke-width="23"/>` + ln(j.hip, mix(j.hip, cp, .12), 21, K);
  const head = ln(j.sh, mix(j.sh, j.head, .6), 9, S) + `<circle cx="${q(j.head[0])}" cy="${q(-j.head[1])}" r="11.5" fill="${S}"/>` + hair();
  function hair() {
    const g = Math.atan2(j.head[0] - j.sh[0], j.head[1] - j.sh[1]) * 180 / Math.PI;
    return `<path transform="translate(${pt(j.head)}) rotate(${q(g)})" d="${ex.front ? 'M-11.5 0A11.5 11.5 0 0 1 11.5 0Q0 -8 -11.5 0Z' : 'M6 -9.8A11.5 11.5 0 1 0 -6 9.8Q-3 -3 6 -9.8Z'}" fill="#2a1020"/>`;
  }
  const seg = { tn: j.ln, sn: j.ln, tf: j.lf, sf: j.lf, an: j.an, af: j.af, fn: j.an, ff: j.af };
  const hi = (ex.hi || []).map(([k, s, f0 = .15, f1 = .85]) => {
    let A, B, off = 5;
    if (k == 'to') { A = j.hip; B = j.sh; off = ex.front ? 15 : 8;
      if (!ex.front) { const dx = B[0] - A[0], dy = B[1] - A[1], n = 50, P = [-dy / n * off * s, dx / n * off * s], sf = z => [z[0] + P[0], z[1] + P[1]];
        return `<path d="M${pt(sf(mix(A, B, f0)))}Q${pt(sf(cp))} ${pt(sf(mix(A, B, f1)))}" stroke="${H}" stroke-width="6.5"/>`; } }
    else { const l = seg[k], i = /^[tа]|^a/.test(k) ? 0 : 1; A = l[i]; B = l[i + 1]; off = k[0] == 't' ? 5.5 : k[0] == 's' ? 3 : 2; }
    const dx = B[0] - A[0], dy = B[1] - A[1], n = Math.hypot(dx, dy) || 1, P = [-dy / n * off * s, dx / n * off * s];
    const sf = z => [z[0] + P[0], z[1] + P[1]];
    return [k, ln(sf(mix(A, B, f0)), sf(mix(A, B, f1)), k[0] == 't' || k == 'to' ? 6.5 : 5, H)];
  });
  const hf = hi.filter(x => Array.isArray(x) && x[0][1] == 'f' && x[0] != 'to').map(x => x[1]).join('');
  const hn = hi.filter(x => !(Array.isArray(x) && x[0][1] == 'f' && x[0] != 'to')).map(x => Array.isArray(x) ? x[1] : x).join('');
  const strap = ex.strap == 'foot' ? ln(j.an[2], j.ln[2], 3, '#ffd9e3') : ex.strap == 'hands' ? ln(j.an[2], j.af[2], 3, '#ffd9e3') : '';
  // Telefono: nel calzino, o in mano
  const cell = (c, g) => `<rect transform="translate(${pt(c)}) rotate(${q(g)})" x="-4.5" y="-8" width="9" height="16" rx="2" fill="#1c0a19" stroke="#ffd9e3" stroke-width="1.5"/>`;
  const dirOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI, far = (a, b, k) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + (b[0] - a[0]) / n * k, b[1] + (b[1] - a[1]) / n * k]; };
  const phone = ex.phone == 'foot' ? cell(mix(j.ln[2], j.ln[1], .22), dirOf(j.ln[2], j.ln[1])) : ex.phone == 'hand' ? cell(far(j.an[1], j.an[2], 7), dirOf(j.an[1], j.an[2])) : '';
  if (ex.front) o += leg(j.lf, j.ga, S, K) + leg(j.ln, j.fa, S, K) + torso() + hf + head + arm(j.af, S, W) + arm(j.an, S, W) + hn + strap + phone;
  else o += arm(j.af, Sd, Wd) + leg(j.lf, j.ga, Sd, Kd) + hf + torso() + head + leg(j.ln, j.fa, S, K) + strap + arm(j.an, S, W) + hn + phone;
  return o;
}
const lerpA = (a, b, k) => { const r = []; for (let i = 0; i < Math.max(a.length, b.length); i++) r[i] = a[i] == null || b[i] == null ? (b[i] ?? a[i]) : a[i] + (b[i] - a[i]) * k; return r; };
function lerpPose(a, b, k) {
  const r = {};
  for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) { const A = a[x] ?? b[x], B = b[x] ?? a[x]; r[x] = Array.isArray(A) ? lerpA(A, B, k) : A + (B - A) * k; }
  return r;
}
const poses = ex => ex.k.map((p, i) => i ? { ...ex.k[0], ...p } : p);
function poseAt(ex, t, still) {
  const P = poses(ex); if (P.length < 2) return P[0];
  const mv = ex.mv || (ex.d ? 1.1 : 2.4), ho = ex.ho ?? (ex.d ? .35 : 2.6), c = mv + ho, n = ex.loop ? P.length : 2 * P.length - 2;
  const at = i => { i %= n; return P[i < P.length ? i : n - i]; };
  const i = Math.floor(t / c), f = t - i * c, k = still ? (f < ho ? 0 : 1) : Math.min(1, Math.max(0, (f - ho) / mv));
  return lerpPose(at(i), at(i + 1), k * k * (3 - 2 * k));
}
function viewBox(ex, mirror) {
  if (ex.vb) return ex.vb;
  let x0 = 1e9, x1 = -1e9, y1 = 0;
  for (const p of poses(ex)) { const j = joints(p, ex.front); for (const v of [j.head, j.hip, j.sh, ...j.an.slice(0, 3), ...j.af.slice(0, 3), ...j.ln.slice(0, 3), ...j.lf.slice(0, 3)]) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); } }
  x0 -= 20; x1 += 20; y1 += 20;
  const w = Math.max(x1 - x0, 130), h = Math.max(y1 + 12, 118), cx = (x0 + x1) / 2 * (mirror ? -1 : 1);
  return `${q(cx - w / 2)} ${q(-(h - 12))} ${q(w)} ${q(h)}`;
}
const floor = '<rect x="-900" y="0" width="1800" height="600" fill="#e8638c"/>';
const figBody = (ex, p, mirror) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${mirror ? ' transform="scale(-1 1)"' : ''}>${ex.top ? floor.replace('y="0"', 'y="-600"').replace('height="600"', 'height="1200"') : floor}${drawFig(ex, p)}</g>`;
const thumb = (ex, mirror) => { const P = poses(ex); return `<svg class="thumb" viewBox="${viewBox(ex, mirror)}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${figBody(ex, P[ex.show ?? P.length - 1], mirror)}</svg>`; };
