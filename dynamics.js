/* Candidate moments from the existing per-second mix levels and drum-band onsets. */
window.Dynamics = (() => {
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const tracks = (window.EVENTS || []).map(E => {
    const n = E.e.length, density = Array(n).fill(0);
    for (const band of ['k', 's', 'h']) for (const [t, strength] of E[band]) {
      if (t >= 0 && t < n) density[Math.floor(t)] += strength / 9;
    }
    const scale = [...density].sort((a, b) => a - b)[Math.floor(n * .95)] || 1;
    const level = Array.from(E.e, c => Number(c) / 9), busy = density.map(x => clamp(x / scale));
    const prefix = values => values.reduce((a, x) => (a.push(a[a.length - 1] + x), a), [0]);
    const l = prefix(level), d = prefix(busy);
    const mean = (a, start, end) => (a[end] - a[start]) / (end - start);
    const ranked = [];
    for (let t = 15; t + 16 < n; t++) {
      const loud = mean(l, t, t + 8), drums = mean(d, t, t + 8);
      const rise = clamp((loud - mean(l, t - 10, t)) * 2);
      const drumRise = clamp((drums - mean(d, t - 10, t)) * 2);
      ranked.push({ at: t + 4, loud, drums, score: .5 * loud + .2 * drums + .2 * rise + .1 * drumRise });
    }
    ranked.sort((a, b) => b.score - a.score || a.at - b.at);
    const candidates = [];
    for (const item of ranked) {
      if (candidates.every(other => Math.abs(item.at - other.at) >= 20)) candidates.push(item);
      if (candidates.length === 3) break;
    }
    return { candidates, kicks: E.k };
  });
  function level(song, t, calm) {
    const track = tracks[song], c = track && track.candidates[0];
    if (calm || !c) return 0;
    const envelope = smooth((t - c.at + 4) / 3) * (1 - smooth((t - c.at - 6) / 4));
    if (!envelope) return 0;
    const kicks = track.kicks;
    let lo = 0, hi = kicks.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (kicks[mid][0] <= t) lo = mid + 1; else hi = mid; }
    const last = kicks[lo - 1], age = last ? t - last[0] : 1;
    const kick = age < .5 ? last[1] / 9 * Math.exp(-age * 8) : 0;
    const breath = .5 + .5 * Math.sin((t - c.at) * Math.PI / 2);
    return envelope * (.35 + .65 * (.65 * c.loud + .35 * c.drums)) * (.68 + .22 * breath + .1 * kick);
  }
  return { candidates: tracks.map(x => x.candidates), level };
})();
