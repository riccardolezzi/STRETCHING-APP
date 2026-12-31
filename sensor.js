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
// Braccio che sale: segue solo l'asse lungo del telefono, quindi girare la mano non cambia i gradi (con la sola inclinazione ne toglieva 10-20).
// Ritorna [gradi saliti nel piano del braccio, gradi di apertura in fuori]
function armBetween(p, q) {
  const P = rotOf(p), Q = rotOf(q), s = P.map(r => r[1]), d = Q.map(r => r[1]), n = Math.hypot(s[0], s[1]) || 1, x = s[0] / n, y = s[1] / n;
  const up = v => Math.atan2(v[2], v[0] * x + v[1] * y) / D2R;
  return [Math.abs(((up(d) - up(s) + 540) % 360) - 180), Math.abs(Math.asin(Math.min(1, Math.max(-1, d[0] * y - d[1] * x))) / D2R)];
}
// Il valore vale solo se il numero mostrato resta lo stesso per HOLD ms: se cambia, il conto riparte.
// Il numero è la media dell'ultimo mezzo secondo e cambia quando la media se ne allontana di più di 1 grado: toglie il tremolio, non i movimenti.
const HOLD = 3000;
// Fasi: attesa (prep secondi per mettersi in posizione), zero (parte subito se nell'ultimo tratto, calm ms, eri fermo; altrimenti aspetta che lo sia), via (movimento), fatto
const WIDE = 35; // oltre, il braccio è troppo in fuori: il valore sembrerebbe migliore
function Meter({ turn = 0, arm = 0, side = 'sx', prep = 5, calm = 1000 }) {
  const dist = turn ? (p, q) => Math.hypot(turnBetween(p, q), tiltBetween(p, q)) : tiltBetween;
  const angle = q => arm ? armBetween(zero, q)[0] : turn ? turnBetween(zero, q) * (side == 'sx' ? 1 : -1) : tiltBetween(zero, q);
  let t0 = null, zero = null, hist = [], phase = 'attesa', value = null, num = null, since = 0;
  const held = tol => { const now = hist[hist.length - 1]; let i = hist.length - 1; while (i > 0 && dist(hist[i - 1].s, now.s) <= tol) i--; return hist.length - i > 5 ? now.t - hist[i].t : 0; }; // da quanto sei fermo
  return (t, s) => {
    t0 ??= t; hist.push({ t, s }); while (hist[hist.length - 1].t - hist[0].t > HOLD + 500) hist.shift();
    let ev = null, h = 0, wide = false;
    if (phase == 'attesa') { if (t - t0 >= prep * 1000) { phase = 'zero'; ev = 'fermo'; } }
    else if (phase == 'zero') { if (held(2) >= calm) { zero = s; phase = 'via'; hist = [{ t, s }]; ev = 'via'; } }
    else if (phase == 'via') {
      const w = hist.filter(x => t - x.t <= 500).map(x => angle(x.s)), a = w.reduce((x, y) => x + y, 0) / w.length;
      if (num == null || Math.abs(a - num) > 1) { num = Math.round(a); since = t; }
      wide = arm && num >= 60 && armBetween(zero, s)[1] > WIDE; if (wide) since = t;
      if (Math.abs(num) >= 8) h = t - since;
      if (h >= HOLD) {
        if (num < 0) { ev = 'verso'; since = t; h = 0; }
        else { value = num; phase = 'fatto'; ev = 'fatto'; }
      }
    }
    return { phase, ev, value, wide, hold: h, left: Math.max(0, Math.ceil(prep - (t - t0) / 1000)), now: phase == 'via' ? Math.max(0, num ?? 0) : value };
  };
}
