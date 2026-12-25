/* feather.js: colour from nanometres. No colours are chosen in this file.
   A feather is a stack of slices, each part keratin, part melanin, part air. For every wavelength the
   reflection is worked out slice by slice (thin-film recursion, both polarisations), then the spectrum
   is turned into screen colour through the eye's own curves (CIE 1931). Runs in the page and in node. */
(function (root) {
'use strict';
const L0 = 400, DL = 10, NL = 31;                                  // wavelengths, nm: 400 to 700
const LAM = Array.from({ length: NL }, (_, i) => L0 + DL * i);

// ---- what the stuff is made of (sources: specs/structural-colour.md) ----
const keratinN = l => 1.532 + 5890 / (l * l);
const melaninN = l => 1.648 + 23700 / (l * l);
const melaninK = l => 0.56 * Math.exp(-l / 270);

// ---- the eye: Wyman, Sloan and Shirley's fit to the CIE 1931 curves; and daylight ----
const g = (x, m, a, b) => { const t = (x - m) * (x < m ? a : b); return Math.exp(-0.5 * t * t); };
const cieX = l => 0.362 * g(l, 442.0, 0.0624, 0.0374) + 1.056 * g(l, 599.8, 0.0264, 0.0323) - 0.065 * g(l, 501.1, 0.0490, 0.0382);
const cieY = l => 0.821 * g(l, 568.8, 0.0213, 0.0247) + 0.286 * g(l, 530.9, 0.0613, 0.0322);
const cieZ = l => 1.217 * g(l, 437.0, 0.0845, 0.0278) + 0.681 * g(l, 459.0, 0.0385, 0.0725);
const D65 = [82.75, 91.49, 93.43, 86.68, 104.86, 117.01, 117.81, 114.86, 115.92, 108.81, 109.35, 107.80, 104.79, 107.69, 104.41, 104.05, 100.00, 96.33, 95.79, 88.69, 90.01, 89.60, 87.70, 83.29, 83.70, 80.03, 80.21, 82.28, 78.28, 69.72, 71.61];
const W = new Float64Array(NL * 3);                                // wavelength to linear sRGB, daylight already in it
(function () {
  let sx = 0, sy = 0, sz = 0; const X = [], Y = [], Z = [];
  for (let i = 0; i < NL; i++) { X[i] = cieX(LAM[i]) * D65[i]; Y[i] = cieY(LAM[i]) * D65[i]; Z[i] = cieZ(LAM[i]) * D65[i]; sx += X[i]; sy += Y[i]; sz += Z[i]; }
  for (let i = 0; i < NL; i++) {                                   // a perfect mirror comes out exactly white
    const x = X[i] / sx * 0.95047, y = Y[i] / sy, z = Z[i] / sz * 1.08883;
    W[i * 3] = 3.2406 * x - 1.5372 * y - 0.4986 * z; W[i * 3 + 1] = -0.9689 * x + 1.8758 * y + 0.0415 * z; W[i * 3 + 2] = 0.0557 * x - 0.2040 * y + 1.0570 * z;
  }
})();
function toRGB(spec, out, at) { let r = 0, gg = 0, b = 0; for (let i = 0; i < NL; i++) { const s = spec[i]; r += s * W[i * 3]; gg += s * W[i * 3 + 1]; b += s * W[i * 3 + 2]; } out[at] = r; out[at + 1] = gg; out[at + 2] = b; }
/** Colours a screen cannot show are pulled toward grey of the same brightness, never clipped to another hue. */
function toHex(rgb, gain) {
  let c = [rgb[0] * gain, rgb[1] * gain, rgb[2] * gain]; const y = Math.max(0, 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]), lo = Math.min(...c);
  if (lo < 0) { const k = y / (y - lo + 1e-9); c = c.map(v => y + (v - y) * k); }
  const hi = Math.max(...c); if (hi > 1) c = c.map(v => v / hi);
  return '#' + c.map(v => { v = Math.max(0, v); v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return ('0' + Math.round(255 * v).toString(16)).slice(-2); }).join('');
}

// ---- materials looked up, not worked out again, for every wavelength ----
const KN = LAM.map(keratinN), MN = LAM.map(melaninN), MK = LAM.map(melaninK);

/** Reflection of a stack at one wavelength and angle.
 *  thick[] nm; mel[] and air[] are the parts of each slice (the rest is keratin); base is what lies below. */
function reflect(st, li, cos0, scale) {
  const n = st.n, k0 = 2 * Math.PI / LAM[li], sin2 = 1 - cos0 * cos0, kn = KN[li], mn = MN[li], mk = MK[li]; let total = 0;
  for (let pol = 0; pol < 2; pol++) {
    // from the bottom up. e = permittivity (mixed by volume), q = how it runs downward; both complex
    let rr = 0, ri = 0, er2 = 0, ei2 = 0, qr2 = 0, qi2 = 0;
    for (let j = n; j >= -1; j--) {
      let er, ei;
      if (j < 0) { er = 1; ei = 0; } else { const m = st.mel[j], a = st.air[j], k = 1 - m - a; er = k * kn * kn + m * (mn * mn - mk * mk) + a; ei = m * 2 * mn * mk; }
      const a = er - sin2, s = Math.sqrt(a * a + ei * ei), qr = Math.sqrt(Math.max(0, 0.5 * (s + a))), qi = Math.sqrt(Math.max(0, 0.5 * (s - a)));
      if (j < n) {
        let fr, fi;                                                // Fresnel at the join between slice j and the one below it
        if (pol === 0) { const dr = qr + qr2, di = qi + qi2, nr = qr - qr2, ni = qi - qi2, d = dr * dr + di * di; fr = (nr * dr + ni * di) / d; fi = (ni * dr - nr * di) / d; }
        else { const ar = er2 * qr - ei2 * qi, ai = er2 * qi + ei2 * qr, br = er * qr2 - ei * qi2, bi = er * qi2 + ei * qr2, dr = ar + br, di = ai + bi, nr = ar - br, ni = ai - bi, d = dr * dr + di * di; fr = (nr * dr + ni * di) / d; fi = (ni * dr - nr * di) / d; }
        // r = (f + r e) / (1 + f r e), where e is there and back through the slice below (already folded into r)
        const nr = fr + rr, ni = fi + ri, dr = 1 + fr * rr - fi * ri, di = fr * ri + fi * rr, d = dr * dr + di * di; rr = (nr * dr + ni * di) / d; ri = (ni * dr - nr * di) / d;
      }
      if (j >= 0 && j < n) { const p = 2 * k0 * st.thick[j] * scale, m = Math.exp(-p * qi), c = Math.cos(p * qr) * m, si = Math.sin(p * qr) * m, t = rr * c - ri * si; ri = rr * si + ri * c; rr = t; }
      er2 = er; ei2 = ei; qr2 = qr; qi2 = qi;
    }
    total += rr * rr + ri * ri;
  }
  return total / 2;
}
function spectrum(st, cos0, scale, out) { out = out || new Float64Array(NL); for (let i = 0; i < NL; i++) out[i] = reflect(st, i, cos0, scale || 1); return out; }

/** A stack from a list of [nm, melanin part, air part]; the last one is the endless base. */
function stack(rows) { const n = rows.length - 1; return { n, thick: rows.map(r => r[0]), mel: rows.map(r => r[1]), air: rows.map(r => r[2] || 0) }; }

// ---- sponge: no layers at all, only a favourite distance (blue tit, kingfisher) ----
/** Structure factor of points in a box: how strongly the arrangement throws back each wave. Averaged over directions, because a sponge has none. */
function structureFactor(x, y, n, q0, dq, nq, dirs, out) {
  out = out || new Float64Array(nq);
  for (let i = 0; i < nq; i++) { const q = q0 + dq * i; let s = 0; for (let d = 0; d < dirs; d++) { const a = Math.PI * d / dirs, cx = Math.cos(a) * q, cy = Math.sin(a) * q; let re = 0, im = 0; for (let k = 0; k < n; k++) { const p = cx * x[k] + cy * y[k]; re += Math.cos(p); im += Math.sin(p); } s += (re * re + im * im) / n; } out[i] = s / dirs; }
  return out;
}

/** Peaks of a spectrum: the notes in the colour. */
function peaks(spec) {
  const p = []; let hi = 0; for (const s of spec) hi = Math.max(hi, s);
  if (spec[0] >= hi && spec[0] > 1.03 * spec[1]) p.push({ nm: L0, r: spec[0], edge: true });          // still climbing where we stop looking: the true peak is in the ultraviolet
  for (let i = 0; i < NL; i++) { const a = i ? spec[i - 1] : -1, b = spec[i], c = i < NL - 1 ? spec[i + 1] : -1; if (b >= a && b > c && b > 0.35 * hi && i > 0 && i < NL - 1) { const o = 0.5 * (a - c) / (a - 2 * b + c); p.push({ nm: L0 + DL * (i + o), r: b }); } }
  if (!p.length) { let m = 0; for (let i = 1; i < NL; i++) if (spec[i] > spec[m]) m = i; p.push({ nm: LAM[m], r: spec[m] }); }
  return p.sort((a, b) => b.r - a.r).slice(0, 3).filter((q, i, l) => i === 0 || q.r > 0.5 * l[0].r).sort((a, b) => a.nm - b.nm);
}
/** Light's own pitch: its frequency brought down forty octaves. */
const hertz = nm => 299792458 / (nm * 1e-9) / Math.pow(2, 40);

root.Feather = { L0, DL, NL, LAM, W, keratinN, melaninN, melaninK, cieX, cieY, cieZ, reflect, spectrum, stack, toRGB, toHex, structureFactor, peaks, hertz };
if (typeof module !== 'undefined') module.exports = root.Feather;
})(typeof window !== 'undefined' ? window : globalThis);
