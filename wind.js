/* wind.js: how the kaleidoscope is turned, pushed, opened and cracked by the record (25 Dec 2026).
   All of it is worked out from the second in the song: nothing is remembered from one picture to the next, so any second can be opened and is the same as when played to.
   turn   the chamber of glass and feathers turns behind the mirrors. A slow wind, and a small push at each sound which overshoots a little and settles, as loose pieces do
   roll   the whole tube turns in the hand
   kick   which pieces fall over at that sound, and how far. The first goes on the sound, the others just after it
   hinge  the corner between the two mirrors opens or closes on a strong sound: 8, 10, 12 or 16 petals. It always comes to rest at a true angle (180 degrees shared by a whole number)
   crack  now and then an ice, glass or metal sound breaks each mirror into a few flat shards a degree or so out of true. They slide back together, and are left to heal before they may break again; small sounds do not break them. That sound does nothing else
   What the sounds are comes from foley.js (heard in the stems) and the drums from events.js. How strong it all is, per part of a song, is the "feel" in foley.js. */
window.Wind = (function () {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }, rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const HOW = { crack: [1, 1, 1], glass: [.9, .9, 1], metal: [.45, .7, .6], wood: [.35, .8, .8], rattle: [.35, .6, 1], squeak: [.3, .5, .4], water: [.10, .4, .5], wing: [0, .7, .4], breath: [0, .3, .2] };   // how much of a crack, a push, a tumble
const settle = (u, tau, om) => u <= 0 ? 0 : 1 - Math.exp(-u / tau) * (Math.cos(om * u) + Math.sin(om * u) / (om * tau));
const STEP = .25, NB = window.Blades.N, all = [], DEG = Math.PI / 180, PETALS = [45, 36, 30, 22.5];
const seek = (Q, t) => { let a = 0, b = Q.length; while (a < b) { const m = (a + b) >> 1; if (Q[m].t <= t) a = m + 1; else b = m; } return a; };
const lv = (E, t) => E ? +(E.e[clamp(Math.floor(t), 0, E.e.length - 1)] || 0) / 9 : .4;
function feel(i, t) { const F = (window.FOLEY || [])[i], E = (window.EVENTS || [])[i]; if (F && F.feel) for (const [a, b, f] of F.feel) if (t >= a && t < b) return f; const e = (lv(E, t - 1) + lv(E, t) + lv(E, t + 1)) / 3; return { spin: .25 + .5 * e, shift: .3 + .4 * e, crack: .5, bright: e, close: .4, rest: 1 - e }; }
function build(i, d) {
  const E = (window.EVENTS || [])[i], F = (window.FOLEY || [])[i], few = !!(window.SONGS[i] || {}).few, n = Math.ceil(d / STEP) + 8, parts = F && F.feel ? F.feel.map(f => f[0]) : [0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400, 440];
  // the wind: speed second by second, smoothed over about four, turning the other way at each new part
  const raw = new Float32Array(n), way = new Float32Array(n), W = { turn: new Float32Array(n), roll: new Float32Array(n), flow: new Float32Array(n) }; let k = -1; for (let j = 0; j < n; j++) { const t = j * STEP, f = feel(i, t), l = lv(E, t); while (k + 1 < parts.length && parts[k + 1] <= t) k++; raw[j] = clamp(f.spin * (.35 + .9 * l) * (1 - .6 * (f.rest || 0)), 0, 1); way[j] = (k + i) % 2 ? 1 : -1; }
  let v = raw[0], w = way[0], T = 0, R = 0, L = 0; for (let j = 0; j < n; j++) { v += (raw[j] - v) * STEP / 3.5; w += (way[j] - w) * STEP / 2.6; T += w * Math.min(i === 7 ? .075 : .17, .016 + .085 * v) * STEP * (few ? .55 : 1); R -= w * (.015 + .072 * v) * STEP * (few ? .5 : 1); L += (.7 + 1.5 * v) * STEP; W.turn[j] = T; W.roll[j] = R; W.flow[j] = L; }
  // the pushes
  const H = []; if (F) for (const [t, s, kind] of F.hits) { const h = HOW[kind] || [.2, .4, .4], f = feel(i, t), a = s / 9; H.push({ t, s: a, push: h[1] * (.016 + .062 * a) * (.4 + .9 * f.spin), fall: h[2] * (.25 + .75 * a) * (few ? .4 : 1), brk: h[0] * a * (few ? .25 : .35 + .8 * f.crack), n: 3 }); }
  if (E) { let was = -9; for (const [t, s] of E.k) if (s >= 5 && t - was > .85) { was = t; const f = feel(i, t); H.push({ t, s: s / 9, push: (.004 + .012 * s / 9) * (.3 + f.spin), fall: .16 * (few ? .4 : 1), brk: 0, n: 1 }); } was = -9; for (const [t, s] of E.s) if (s >= 6 && t - was > 1.3) { was = t; H.push({ t, s: s / 9, push: 0, fall: .22 * (few ? .4 : 1), brk: 0, n: 1 }); } }
  H.sort((a, b) => a.t - b.t); let sum = 0, seed = 0, broke = -9; const fell = new Float32Array(NB); H.forEach((h, j) => { // one sound, one movement: a sound that breaks a mirror neither pushes the chamber nor tips the pieces much, and what follows is gentle until the break has been seen
    const wait = 4 + 9 * (1 - feel(i, h.t).crack); if (h.brk > .02 && (h.s > .42 && h.t - broke > wait || h.t - broke < .5)) { if (h.t - broke > wait) { seed++; broke = h.t; } h.seed = seed; h.at = broke; } const quiet = h.seed ? .12 : h.t - broke < 1.8 ? .35 : 1; h.push *= quiet; h.fall *= quiet;
    h.dir = (W.turn[Math.min(n - 1, Math.floor(h.t / STEP) + 2)] - W.turn[Math.max(0, Math.floor(h.t / STEP) - 2)] < 0 ? -1 : 1) * (rnd(j, i) < .18 ? -1 : 1); if (few) h.push *= .5; h.push *= h.dir; h.sum = sum; sum += h.push; h.fell = fell.slice(); h.on = []; for (let q = 0; q < h.n; q++) { const b = Math.floor(rnd(j + q * 7.3, i + 3) * NB), a = h.fall * (rnd(j, q + 11) < .5 ? -1 : 1) * (.5 + .6 * rnd(q, j)); h.on.push([b, a, q ? .05 + .09 * q + .06 * rnd(j, q) : 0]); fell[b] += a; } });
  return { d, i, W, H, sum, fell, few, HK: H.filter(h => h.seed) }; }
const get = (i, d) => all[i] && all[i].d === d ? all[i] : (all[i] = build(i, d));
const out = { turn: 0, roll: 0, flow: 0, kick: new Float32Array(NB), crack: 0, seed: 0, run: 1, push: 0, feel: null };
/** everything at one second of one song */
function at(i, d, t) { const S = get(i, d), W = S.W, x = clamp(t / STEP, 0, W.turn.length - 2), j = Math.floor(x), f = x - j, q = A => A[j] + (A[j + 1] - A[j]) * f; out.turn = q(W.turn); out.roll = q(W.roll); out.flow = q(W.flow); out.feel = feel(i, t);
  const H = S.H, b = seek(H, t); let a = b; while (a > 0 && t - H[a - 1].t < 3.2) a--; const base = a < H.length ? H[a] : null; out.turn += base ? base.sum : S.sum; out.kick.set(base ? base.fell : S.fell); out.push = 0;
  for (let c = a; c < b; c++) { const h = H[c], u = t - h.t; out.turn += h.push * settle(u, .30, 4.6); if (h.n > 1) out.turn -= .13 * h.push * Math.exp(-u / .13); for (const [k, z, late] of h.on) out.kick[k] += z * settle(u - late, .34, 5.6); out.push = Math.max(out.push, h.s * Math.exp(-u * 2.4) * (h.n > 1 ? 1 : .3)); }
  // a small sink before it goes, as a hand draws back before it turns: the record is known beforehand, so the move itself still starts on the sound
  for (let c = b; c < H.length && H[c].t - t < .34; c++) if (H[c].n > 1) out.turn -= .13 * H[c].push * ease(1 - (H[c].t - t) / .34);
  const K = S.HK, e = seek(K, t); let c = 0; out.run = 1; out.seed = 0; for (let k = e - 1; k >= 0 && t - K[k].t < 4.2; k--) { const h = K[k], u = t - h.t; if (!out.seed) { out.seed = h.seed; out.run = clamp((t - h.at) / .22, 0, 1); } if (h.seed === out.seed) c += h.brk * ease(u / .07) * Math.exp(-Math.max(0, u - .30) / .95) * (1 - ease((u - 2.6) / 1.6)); } out.crack = 1 - Math.exp(-1.5 * c); return out; }
/** the corner of a flower between a and b: true angles, and the seconds at which a strong sound moves it on. -> [[second, degrees], ...] */
const paths = {}; function path(i, d, a, b, first, id) { const key = i + ':' + a + ':' + b + ':' + d; if (paths[key]) return paths[key]; const S = get(i, d), P = [[a, first]]; let t = a + 7, at_ = PETALS.indexOf(first), up = rnd(id, 5) < .5 ? 1 : -1; if (at_ < 0) return paths[key] = P; if (S.few) return paths[key] = P;
  for (let g = 0; g < 12; g++) { const f = feel(i, t), lo = t + 5 + 9 * (1 - f.shift), hi = lo + 7; if (lo > b - 11) break; let best = lo + 2, bs = -1; for (const h of S.H) if (h.t >= lo && h.t <= Math.min(hi, b - 9) && !S.HK.some(c => Math.abs(c.t - h.t) < 2.5)) { const s = h.s * (h.n > 1 ? 1.5 : 1) + .2 * rnd(h.t, id); if (s > bs) { bs = s; best = h.t; } } if (best > b - 8.5) break; const top = f.bright > .55 ? 3 : 2; if (at_ + up > top || at_ + up < 0) up = -up; at_ += up; if (rnd(id + g, 9) < .35) up = -up; P.push([best, PETALS[at_]]); t = best + 3; }
  return paths[key] = P; }
function hinge(P, t) { let k = P.length - 1; while (k > 0 && P[k][0] > t) k--; if (!k) return P[0][1]; const u = (t - P[k][0]) / .52, w = u > 11 ? 1 : 1 - (1 + u) * Math.exp(-u); return P[k - 1][1] + (P[k][1] - P[k - 1][1]) * w; }
return { at, path, hinge, feel, get, clear() { all.length = 0; for (const k in paths) delete paths[k]; } };
})();
