// Misura degli angoli con i sensori del telefono. Funzioni pure: si provano senza telefono.
// Ogni campione è [alpha, beta, gamma] in gradi, come li dà il browser.
const D2R = Math.PI / 180;
function rotOf([a, b, g]) { // dal telefono al mondo, ordine Z-X'-Y'' dello standard
  const A = a * D2R, B = b * D2R, G = g * D2R, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B), cg = Math.cos(G), sg = Math.sin(G);
  return [[ca * cg - sa * sb * sg, -cb * sa, ca * sg + cg * sa * sb], [cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb], [-cb * sg, sb, cb * cg]];
}
// Quanto è cambiata l'inclinazione rispetto alla verticale: non dipende da come è girato il telefono
function tiltBetween(p, q) { const u = rotOf(p)[2], v = rotOf(q)[2]; return Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) / D2R; }
// Quanto si è girato attorno alla verticale: positivo verso sinistra
function turnBetween(p, q) { const P = rotOf(p), Q = rotOf(q), m = (i, j) => Q[i][0] * P[j][0] + Q[i][1] * P[j][1] + Q[i][2] * P[j][2]; return Math.atan2(m(1, 0) - m(0, 1), m(0, 0) + m(1, 1)) / D2R; }
// Partenza e valore valgono solo dopo HOLD ms fermi nella stessa posizione: se ti muovi, il conto riparte.
const HOLD = 3000;
// Fasi: attesa (il tempo di mettersi in posizione), zero (fermo alla partenza), via (movimento), fatto
function Meter({ turn = 0, side = 'sx', prep = 10 }) {
  const dist = turn ? (p, q) => Math.hypot(turnBetween(p, q), tiltBetween(p, q)) : tiltBetween;
  const angle = q => turn ? turnBetween(zero, q) * (side == 'sx' ? 1 : -1) : tiltBetween(zero, q);
  let t0 = null, zero = null, hist = [], phase = 'attesa', value = null;
  const held = tol => { const now = hist[hist.length - 1]; let i = hist.length - 1; while (i > 0 && dist(hist[i - 1].s, now.s) <= tol) i--; return hist.length - i > 5 ? now.t - hist[i].t : 0; }; // da quanto sei fermo
  return (t, s) => {
    t0 ??= t; hist.push({ t, s }); while (hist[hist.length - 1].t - hist[0].t > HOLD + 500) hist.shift();
    let ev = null, h = 0;
    if (phase == 'attesa') { if (t - t0 >= prep * 1000) { phase = 'zero'; hist = [{ t, s }]; ev = 'fermo'; } }
    else if (phase == 'zero') { h = held(2); if (h >= HOLD) { zero = s; phase = 'via'; hist = [{ t, s }]; h = 0; ev = 'via'; } }
    else if (phase == 'via') {
      const a = angle(s);
      if (Math.abs(a) >= 8) h = held(turn ? 4 : 3);
      if (h >= HOLD) {
        if (a < 0) { ev = 'verso'; hist = [{ t, s }]; h = 0; }
        else { const w = hist.filter(h => t - h.t <= HOLD).map(h => angle(h.s)); value = Math.round(w.reduce((x, y) => x + y, 0) / w.length); phase = 'fatto'; ev = 'fatto'; }
      }
    }
    return { phase, ev, value, hold: h, left: Math.max(0, Math.ceil(prep - (t - t0) / 1000)), now: phase == 'via' ? Math.round(Math.max(0, angle(s))) : value };
  };
}
