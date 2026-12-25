/* grains.js: the inside of one barbule, cut across, as a few hundred grains pushing each other into place.
   They are not a picture of the colour. measure() counts what lies at each depth and feather.js works the
   colour out from that count, so if the grains are stirred the bird loses its colour until they settle. */
(function (root) {
'use strict';
const F = root.Feather || require('./feather.js');
const M = 52, WIDE = 2600, DEEP = 1750;                                    // the window we look through, nm
function make(s) {                                                 // s: the bird's structure, all in nm
  const n = s.kind === 'film' ? s.grains : s.kind === 'stack' ? s.rows * Math.round(WIDE / s.across) : s.grains;
  const o = { s, n, x: new Float64Array(n), y: new Float64Array(n), vx: new Float64Array(n), vy: new Float64Array(n), r: new Float64Array(n), home: new Float64Array(n), heat: 1, calm: 0, asleep: false, sheet: null, sv: null }; if (s.kind === 'film') { o.sheet = new Float64Array(M).fill(s.cortex); o.sv = new Float64Array(M); }
  let q = 1234567; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; o.rnd = rnd;
  const per = Math.round(WIDE / (s.across || 200));
  for (let i = 0; i < n; i++) {
    o.r[i] = s.radius * (1 + (s.vary || 0.06) * (rnd() - 0.5) * 2);
    if (s.kind === 'stack') { const row = Math.floor(i / per); o.home[i] = s.cortex + s.radius + row * s.period; o.x[i] = ((i % per) + (row % 2) * (s.square ? 0 : 0.5) + 0.25) * WIDE / per; o.y[i] = o.home[i]; }
    else { o.x[i] = rnd() * WIDE; o.y[i] = (s.kind === 'film' ? s.cortex : 0) + rnd() * (DEEP - (s.kind === 'film' ? s.cortex : 0)); }
  }
  return o;
}
/** Shake everything loose. */
function stir(o, hard) { for (let i = 0; i < o.n; i++) { o.vx[i] += (o.rnd() - 0.5) * 900 * hard; o.vy[i] += (o.rnd() - 0.5) * 900 * hard; } if (o.sheet) for (let k = 0; k < M; k++) o.sv[k] += 900 * hard * (Math.sin(k * .9 + 6 * o.rnd()) + (o.rnd() - .5)); o.heat = Math.max(o.heat, hard); o.asleep = false; o.calm = 0; }
/** A finger in it, at x, y (nm), pushing dx, dy. */
function poke(o, x, y, dx, dy) { for (let i = 0; i < o.n; i++) { let ex = o.x[i] - x; ex -= WIDE * Math.round(ex / WIDE); const ey = o.y[i] - y, d2 = ex * ex + ey * ey, w = Math.exp(-d2 / (2 * 260 * 260)); if (w < 0.02) continue; const d = Math.sqrt(d2) + 20; o.vx[i] += w * (dx * 5 + 900 * ex / d); o.vy[i] += w * (dy * 5 + 900 * ey / d); } if (o.sheet) for (let k = 0; k < M; k++) { let ex = (k + .5) * WIDE / M - x; ex -= WIDE * Math.round(ex / WIDE); const ey = o.sheet[k] - y, w = Math.exp(-(ex * ex + ey * ey) / (2 * 420 * 420)); o.sv[k] += w * (dy * 7 + 500 * Math.sign(ey)); } o.heat = Math.max(o.heat, 0.5); o.asleep = false; o.calm = 0; }
/** dt in seconds. Thick liquid: a push dies away in about a sixth of a second. */
function step(o, dt) {
  if (o.asleep) return false;
  const s = o.s, n = o.n, x = o.x, y = o.y, vx = o.vx, vy = o.vy, drag = Math.exp(-6 * dt); o.heat *= Math.exp(-1.1 * dt); let far = 0;
  for (let i = 0; i < n; i++) {
    let fx = 0, fy = 0; const kick = 5200 * o.heat; fx += (o.rnd() - 0.5) * kick; fy += (o.rnd() - 0.5) * kick;
    const loose = Math.max(0, 1 - 1.6 * o.heat);
    if (s.kind === 'film') { const c = x[i] / WIDE * M; for (let d = -2; d <= 2; d++) { const k = ((Math.floor(c) + d) % M + M) % M, ex = d * WIDE / M, lim = o.sheet[k] + Math.sqrt(Math.max(0, o.r[i] * o.r[i] - ex * ex)); if (y[i] < lim) { const f = lim - y[i]; fy += f * 16; o.sv[k] -= f * 55 * dt; } } fy -= 22 * loose; }        // loose grains in air, under a clear springy skin: they knock into it and it gives
    if (s.kind === 'stack') { fy += (o.home[i] - y[i]) * 26 * loose; if (y[i] < o.r[i]) fy += (o.r[i] - y[i]) * 60; }
    if (s.kind === 'sponge') { if (y[i] < o.r[i]) fy += (o.r[i] - y[i]) * 60; }
    if (y[i] > DEEP) fy -= (y[i] - DEEP) * 60;
    vx[i] += fx * dt; vy[i] += fy * dt;
  }
  const keep = s.kind === 'sponge' ? s.apart : 0, stiff = s.kind === 'sponge' ? 70 : 90;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {     // no two grains in the same place
    let dx = x[j] - x[i]; dx -= WIDE * Math.round(dx / WIDE); const dy = y[j] - y[i], m = keep || (o.r[i] + o.r[j]) * 1.02; if (Math.abs(dy) > m || Math.abs(dx) > m) continue; const d2 = dx * dx + dy * dy; if (d2 > m * m || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = (m - d) / d * stiff * dt; vx[i] -= dx * f; vy[i] -= dy * f; vx[j] += dx * f; vy[j] += dy * f;
  }
  for (let i = 0; i < n; i++) { vx[i] *= drag; vy[i] *= drag; const sp = Math.abs(vx[i]) + Math.abs(vy[i]); if (sp > 2600) { vx[i] *= 2600 / sp; vy[i] *= 2600 / sp; } x[i] += vx[i] * dt; y[i] += vy[i] * dt; if (x[i] < 0) x[i] += WIDE; if (x[i] >= WIDE) x[i] -= WIDE; far = Math.max(far, Math.min(sp, 2600)); }
  if (o.sheet) for (let k = 0; k < M; k++) { const h = o.sheet, l = h[(k + M - 1) % M], q = h[(k + 1) % M]; o.sv[k] += ((s.cortex - h[k]) * 34 + (l + q - 2 * h[k]) * 260) * dt; o.sv[k] *= Math.exp(-7 * dt); } if (o.sheet) for (let k = 0; k < M; k++) { o.sheet[k] = Math.max(150, o.sheet[k] + o.sv[k] * dt); far = Math.max(far, Math.abs(o.sv[k])); }
  o.calm = o.heat < 0.02 && far < 14 ? o.calm + 1 : 0; if (o.calm > 20) o.asleep = true; return true;
}
const CUT = 20, NC = Math.ceil(DEEP / CUT);
/** What lies at each depth, counted from the grains themselves; then a stack for feather.js. */
function measure(o) {
  const s = o.s, mel = new Float64Array(NC), air = new Float64Array(NC); if (s.kind === 'sponge') return null;
  const disc = (into, y, a, k0) => { const lo = Math.max(0, Math.floor((y - a) / CUT)), hi = Math.min(NC - 1, Math.floor((y + a) / CUT)), seg = h => { h = Math.max(-a, Math.min(a, h)); return h * Math.sqrt(Math.max(0, a * a - h * h)) + a * a * Math.asin(h / a); }; for (let k = lo; k <= hi; k++) into[k] += k0 * (seg((k + 1) * CUT - y) - seg(k * CUT - y)); };
  const slab = (into, y0, y1, w) => { for (let k = Math.max(0, Math.floor(y0 / CUT)); k < NC && k * CUT < y1; k++) into[k] += w * Math.max(0, Math.min(y1, (k + 1) * CUT) - Math.max(y0, k * CUT)); };
  for (let i = 0; i < o.n; i++) { if (s.plate) { const y = o.y[i], r = o.r[i]; slab(mel, y - r, y - r + s.wall, s.plate); slab(mel, y + r - s.wall, y + r, s.plate); slab(air, y - r + s.wall, y + r - s.wall, s.plate * 0.55); slab(mel, y - r + s.wall, y + r - s.wall, s.plate * 0.40); } else { disc(mel, o.y[i], o.r[i], 1); if (s.hole) disc(air, o.y[i] + s.period / 2, s.hole, 1); } }
  if (s.kind === 'film') { for (let c = 0; c < M; c++) slab(air, o.sheet[c], DEEP, WIDE / M); for (let k = 0; k < NC; k++) air[k] = Math.max(0, air[k] - mel[k]); }      // pigeon: behind the clear skin there is mostly air
  const rows = [], A = CUT * WIDE; let clear = 0;
  for (let k = 0; k < NC; k++) { let m = mel[k] / A, a = air[k] / A; const t = m + a; if (t > 1) { m /= t; a /= t; } if (t < 0.002 && !rows.length) { clear += CUT; continue; } if (!rows.length && clear) rows.push([clear, 0, 0]); rows.push([CUT, m, a]); if (rows.length > (s.kind === 'film' ? 20 : 90)) break; }
  const end = rows[rows.length - 1]; rows.push([0, s.kind === 'film' ? end[1] : 0.4, s.kind === 'film' ? end[2] : 0]); return F.stack(rows);
}
/** How thick the clear skin really is just now. */
function skin(o) { if (o.sheet) { let t = 0; for (const h of o.sheet) t += h; return t / M; }  const y = []; for (let i = 0; i < o.n; i++) y.push(o.y[i] - o.r[i]); y.sort((a, b) => a - b); const k = Math.max(1, Math.round(WIDE / (2.4 * o.s.radius))); let t = 0; for (let i = 0; i < k; i++) t += y[i]; return Math.max(0, t / k); }
root.Grains = { WIDE, DEEP, make, stir, poke, step, measure, skin };
if (typeof module !== 'undefined') module.exports = root.Grains;
})(typeof window !== 'undefined' ? window : globalThis);
