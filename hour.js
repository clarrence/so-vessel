/* hour.js: what hour it is in this song (25 Dec 2026). The colours are Laurie's own sky from gra-phene (Skies.java: CK clear, OK cloud, RK rain):
   four colours, top of the sky, middle, horizon and glow, for each height of the sun in degrees. Copied, not redrawn.
   The album travels from before sunrise to after sunset using the launcher's approximate Bristol solar model.
   One number runs everything: how high the sun stands. Frost, heat and the colour of the lamp all follow from it. */
window.Hour = (() => {
const CK = [[-9, 0x070B24, 0x121A45, 0x2A2552, 0x5A2E5C], [-5, 0x141C52, 0x3E3478, 0xC4607E, 0xFF7A5C], [-1, 0x22328A, 0x7F5FA6, 0xFF9A5E, 0xFFB05A], [2, 0x2A58B2, 0x8FA2D8, 0xFFC48A, 0xFFD48C], [6, 0x3570C6, 0x86B0E2, 0xF8D9A8, 0xFFE2A8], [12, 0x3C7CD6, 0x8CBCEE, 0xF0E4C8, 0xFFEFC4], [22, 0x3A82DC, 0x82BEF0, 0xE6EEF0, 0xFFF4D8]],
 OK = [[-9, 0x0C1022, 0x161B34, 0x2A2840, 0x4A3550], [-5, 0x232A48, 0x4A4466, 0xA8808C, 0xE0907C], [-1, 0x4A5878, 0x8E86A0, 0xE0B8A0, 0xFFC090], [2, 0x6A7E9C, 0xA8B2C4, 0xE8D2BC, 0xFFDCA8], [6, 0x9AA0AE, 0xC2C6CE, 0xD9D6D2, 0xFFE8BE], [12, 0xA4AAB6, 0xCCD0D6, 0xDADAD6, 0xFFF0CC], [22, 0xAEB4BE, 0xD4D8DC, 0xDCDCDA, 0xFFF4DC]],
 RK = [[-9, 0x080C18, 0x10162A, 0x222432, 0x3A3A4C], [-1, 0x2A3448, 0x4A566C, 0x8A8C98, 0xB0A098], [6, 0x48586E, 0x6C7C92, 0xA6AEB8, 0xC8C4BC], [22, 0x566A82, 0x7E92A6, 0xB4BEC8, 0xD8D4CC]];
const soft = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), a = new Float32Array(12), b = new Float32Array(12), c = new Float32Array(12);
function ramp(K, h, out) { const n = K.length, hh = Math.max(K[0][0], Math.min(K[n - 1][0], h)); let i = 0; while (i < n - 2 && K[i + 1][0] <= hh) i++; const u = soft((hh - K[i][0]) / (K[i + 1][0] - K[i][0])); for (let q = 0; q < 4; q++) for (let ch = 0; ch < 3; ch++) { const s = 16 - 8 * ch; out[q * 3 + ch] = ((K[i][q + 1] >> s & 255) * (1 - u) + (K[i + 1][q + 1] >> s & 255) * u) / 255; } }
// each song: the sun's height at its start and end, cloud, rain, heat in the air, frost on the glass, grease on the glass
const DAY = [
  [-6, 5, .15, 0, 0, 1, .5],      // first light. The frost is there before the sun and gone when it is up
  [4, 13, .45, 0, 0, .15, .6],
  [9, 8, 1, .35, 0, .8, .25],     // a white sky, very still
  [17, 22, .1, 0, .35, 0, .5],
  [22, 17, .2, 0, 1, 0, .7],      // noon, and the air moves
  [16, 9, .25, 0, .45, 0, .5],
  [9, 4, .3, 0, .25, 0, .8],
  [4, -2, .35, 0, .12, 0, .7],    // the sun goes down during it
  [-2, -6, .4, .1, 0, .25, .5],
  [-6, -9, .1, 0, 0, .7, .35]];   // stars, and the frost comes back
const SEASON_LIGHT = { winter: [.94, .97, 1], spring: [.97, 1, .96], summer: [1, .98, .94], autumn: [1, .95, .90] };
const RAD = Math.PI / 180, LAT = 51.45 * RAD, LON = -2.59;
let solarKey = NaN, solarCache;
function solarDay(ms) {
  const day = Math.floor(ms / 86400000);
  if (day === solarKey) return solarCache;
  const doy = Math.trunc((day + .5 - 10957) % 365.25);
  const b = 2 * Math.PI * (doy - 81) / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const tilt = -23.44 * RAD * Math.cos(2 * Math.PI * (doy + 10) / 365), noon = 12 - LON / 15 - eq / 60;
  const c = (Math.sin(-.833 * RAD) - Math.sin(LAT) * Math.sin(tilt)) / (Math.cos(LAT) * Math.cos(tilt));
  const half = c >= 1 ? 0 : c <= -1 ? 12 : Math.acos(c) / RAD / 15;
  solarKey = day;
  const month = new Date(day * 86400000).getUTCMonth();
  const season = month < 2 || month === 11 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn';
  return solarCache = { noon, rise: noon - half, set: noon + half, tilt, season };
}
const o = { season: '', h: 0, twilight: 0, top: [0, 0, 0], mid: [0, 0, 0], low: [0, 0, 0], glow: [0, 0, 0], sun: [0, 0], lamp: [1, 1, 1], air: 0, heat: 0, frost: 0, grease: 0, night: 0, solarDay };
o.at = (song, part, now = Date.now(), travel = 0) => { const D = DAY[song], u = soft(part), day = solarDay(now), cycle = ((song + u) / 10 + Math.max(0, travel) * (2 / 2.2)) % 2, progress = cycle <= 1 ? cycle : 2 - cycle, time = day.rise - 2 + progress * (day.set - day.rise + 4), h = Math.asin(Math.sin(LAT) * Math.sin(day.tilt) + Math.cos(LAT) * Math.cos(day.tilt) * Math.cos((time - day.noon) * 15 * RAD)) / RAD, k = soft((D[2] - .35) / .65) * .85; ramp(CK, h, a); ramp(OK, h, b); ramp(RK, h, c); for (let i = 0; i < 12; i++) { const v = (a[i] * (1 - k) + b[i] * k) * (1 - D[3]) + c[i] * D[3]; (i < 3 ? o.top : i < 6 ? o.mid : i < 9 ? o.low : o.glow)[i % 3] = v * SEASON_LIGHT[day.season][i % 3]; }
  o.progress = progress;
  o.season = day.season; o.h = h; o.twilight = Math.exp(-(((h + .833) / 6) ** 2)); o.sun[0] = -.85 + 1.7 * progress; o.sun[1] = Math.max(-.6, -.12 + h / 22 * .85); o.night = soft((-h - 3) / 5);
  // the lamp takes the colour of the glow round the sun, and of the moon when the sun has gone (the moonlight is DayGaze's). Only the colour: its strength stays the song's
  const m = [.34, .47, .82], l = o.glow.map((v, i) => v * v * (1 - o.night) + m[i] * m[i] * o.night), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; for (let i = 0; i < 3; i++) o.lamp[i] = l[i] / Math.max(y, .001);
  o.air = 1 - .45 * o.night; o.heat = D[4]; o.frost = D[5] * (song === 0 ? 1 - soft((h + 3.5) / 6) : song === 9 ? soft((-h - 5.5) / 3) : 1); o.grease = D[6]; return o; };
o.DAY = DAY; return o; })();
