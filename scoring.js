(function (root) {
  'use strict';

  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const lin = (v, best, worst) => clamp((worst - v) / (worst - best) * 100);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const RANKS = [[900, 'Cloud Nine'], [750, 'Match Ready'], [550, 'Warmed Up'], [350, 'Getting There'], [0, 'Cold Hands']];
  const rankOf = s => RANKS.find(r => s >= r[0])[1];
  const cleanName = (value, guest = 'PLAYER') => String(value).replace(/[^\p{L}\p{N} _-]/gu, '').trim().toUpperCase().slice(0, 12) || guest;
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  function computeAxes(res) {
    const f = res.flick, s = res.switch;
    const frt = avg(f.hits.map(h => h.rt * 1000)) ?? 1300;
    const att = f.hits.length + f.miss;
    const acc = f.hits.length / Math.max(1, att);
    const err = avg(f.hits.map(h => h.err)) ?? 1;
    const srt = avg(s.hits.map(h => h.rt * 1000)) ?? 1500;
    const half = a => { const x = a.filter(h => h.t < 10).map(h => h.rt), y = a.filter(h => h.t >= 10).map(h => h.rt); return [avg(x), avg(y)]; };
    // Switch only: its difficulty is constant, while Flick speeds up over time
    const [a1, a2] = half(s.hits);
    const ratio = (a1 && a2 && s.hits.length >= 6) ? a1 / a2 : .6;   // too few hits to judge stamina
    return {
      flick: lin(frt, 400, 1100),
      precision: clamp(acc * 100 * (1 - .4 * err)),
      tracking: clamp((res.track.frac - .15) / .65 * 100),
      reaction: lin(avg(res.react.rts) ?? 600, 200, 500),
      switching: clamp(lin(srt, 450, 1200) - s.miss * 3),
      stamina: clamp((ratio - .7) / .4 * 100)   // a steady pace gives 75
    };
  }

  function ghostAt(g, key, t) {
    if (key === 'track') return g.track[Math.min(Math.floor(t / .25), g.track.length - 1)] || 0;
    return g[key].filter(x => x <= t).length;
  }

  /* 1 = you won the round, -1 = ghost won, 0 = tie */
  function raceResult(g, key, res) {
    if (key === 'react') return Math.sign(Math.round(avg(g.react)) - Math.round(avg(res.rts)));
    if (key === 'track') return Math.sign(+(res.frac * 15 - g.track[g.track.length - 1]).toFixed(1));
    return Math.sign(res.hits.length - g[key].length);
  }

  const scoring = { clamp, lin, avg, computeAxes, rankOf, ghostAt, raceResult, cleanName, escapeHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = scoring;
  else root.WarmupScoring = scoring;
})(typeof globalThis === 'undefined' ? this : globalThis);
