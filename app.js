'use strict';
/* Warm-Up Wizard — vanilla JS, no build step, fully offline. */
const $ = s => document.querySelector(s);
const cv = $('#game'), ctx = cv.getContext('2d');
const W = 960, H = 560;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const lin = (v, best, worst) => clamp((worst - v) / (worst - best) * 100);
const rand = (a, b) => a + Math.random() * (b - a);
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const stillMotion = () => motionPreference.matches;
const ALTITUDES = { flick: 'LOW STORM', track: 'SUNRISE CLOUDS', react: 'LIGHTNING LAYER', switch: 'ABOVE THE CLOUDS' };
const SKY_PALETTES = {
  flick: { top: '#101a36', bottom: '#694d70', glow: 'rgba(255,154,139,.45)', stars: 34, clouds: [
    { y: 310, scale: 1, color: '#283550', alpha: .9, speed: 5, seed: 1 },
    { y: 465, scale: .8, color: '#68718a', alpha: .62, speed: 10, seed: 2 }
  ] },
  track: { top: '#243b70', bottom: '#f0a77f', glow: 'rgba(255,215,164,.52)', stars: 8, clouds: [
    { y: 345, scale: .88, color: '#fff0d9', alpha: .78, speed: 7, seed: 3 },
    { y: 485, scale: .72, color: '#c4b8d5', alpha: .76, speed: 13, seed: 4 }
  ] },
  react: { top: '#101a32', bottom: '#334b66', glow: 'rgba(90,139,174,.22)', stars: 0, bolt: true, clouds: [
    { y: 280, scale: 1.05, color: '#17243a', alpha: .96, speed: 4, seed: 5 },
    { y: 440, scale: .9, color: '#53677b', alpha: .78, speed: 8, seed: 6 }
  ] },
  switch: { top: '#42a2cb', bottom: '#c8e9e9', glow: 'rgba(255,245,199,.7)', stars: 0, clouds: [
    { y: 410, scale: .62, color: '#f5ffff', alpha: .88, speed: 4, seed: 7 },
    { y: 510, scale: .48, color: '#e5f7f5', alpha: .78, speed: 8, seed: 8 }
  ] }
};
function bakeSky(theme) {
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const bg = base.getContext('2d'), gradient = bg.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, theme.top); gradient.addColorStop(1, theme.bottom);
  bg.fillStyle = gradient; bg.fillRect(0, 0, W, H);
  const glow = bg.createRadialGradient(W * .52, H * .78, 4, W * .52, H * .78, H * .72);
  glow.addColorStop(0, theme.glow); glow.addColorStop(1, 'rgba(255,255,255,0)');
  bg.fillStyle = glow; bg.fillRect(0, 0, W, H);
  for (let i = 0; i < theme.stars; i++) {
    bg.globalAlpha = .2 + (i % 4) * .08; bg.fillStyle = '#fff4dc';
    bg.fillRect((i * 137.5 + 29) % W, (i * 73.7 + 11) % (H * .72), 1 + i % 2, 1 + i % 2);
  }
  bg.globalAlpha = 1;
  if (theme.bolt) {
    bg.strokeStyle = 'rgba(207,233,255,.22)'; bg.lineWidth = 3;
    bg.beginPath(); bg.moveTo(740, 92); bg.lineTo(710, 162); bg.lineTo(733, 158); bg.lineTo(688, 250); bg.stroke();
  }
  const clouds = theme.clouds.map(layer => {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    g.fillStyle = layer.color; g.globalAlpha = layer.alpha;
    const spacing = 260 * layer.scale;
    for (let i = 0, x = 0; x < W; i++, x += spacing) {
      const wave = Math.sin(i * 12.7 + layer.seed), y = layer.y + wave * 24 * layer.scale;
      const width = 180 * layer.scale * (1 + Math.cos(i * 4.1 + layer.seed) * .16);
      for (const shift of [-W, 0, W]) {
        const cx = x + shift;
        g.beginPath();
        g.ellipse(cx, y + 24 * layer.scale, width * .72, 49 * layer.scale, 0, 0, Math.PI * 2);
        for (let puff = 0; puff < 5; puff++) {
          const px = cx + (puff - 2) * width * .22;
          const py = y + Math.sin(puff * 2.4 + i) * 8 * layer.scale;
          g.ellipse(px, py, width * (.2 + (puff % 2) * .04), (35 + (puff % 3) * 7) * layer.scale, 0, 0, Math.PI * 2);
        }
        g.fill();
      }
    }
    g.globalAlpha = 1;
    return { canvas, speed: layer.speed };
  });
  return { base, clouds };
}
const skyArt = Object.fromEntries(Object.entries(SKY_PALETTES).map(([key, theme]) => [key, bakeSky(theme)]));
function drawSky(key, now) {
  const art = skyArt[key] || skyArt.flick;
  ctx.drawImage(art.base, 0, 0);
  art.clouds.forEach(layer => {
    const offset = stillMotion() ? 0 : (now / 1000 * layer.speed) % W;
    ctx.drawImage(layer.canvas, -offset, 0);
    ctx.drawImage(layer.canvas, W - offset, 0);
  });
}
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('Storage is full or blocked', e); } }
};
let muted = store.get('ww_muted', false) === true;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clock = { now: () => performance.now() };
const GUEST = 'PLAYER';   // shared default name: never treated as one person
const VERSION = 3;        // bump when difficulty or scoring changes, so old runs are not compared
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('ww') : null;

const AX = [['flick', 'Flick speed'], ['precision', 'Precision'], ['tracking', 'Tracking'],
  ['reaction', 'Reaction'], ['switching', 'Target switch'], ['stamina', 'Stamina']];
const TIPS = {
  flick: 'Weakest: flick speed. Do short wrist snaps to far targets, then stop; speed first, accuracy second.',
  precision: 'Weakest: precision. Slow down about 10%: clean hits beat fast misses.',
  tracking: 'Weakest: tracking. Keep the crosshair smooth and use arm, not just wrist, to follow moving targets.',
  reaction: 'Weakest: reaction. Keep your eyes at screen center, relax your grip, and re-test after a short break.',
  switching: 'Weakest: target switching. Pre-aim the next target while you are still clicking the current one.',
  stamina: 'Weakest: stamina. Your speed fell late in the run. Relax your grip and take micro-breaks between rounds.'
};

/* ---------- audio ---------- */
let actx = null;
function beep(f, d = .06) {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; g.gain.value = .05; o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + d);
  } catch (e) { /* audio is optional */ }
}

/* ---------- input ---------- */
const mouse = { x: W / 2, y: H / 2, locked: false, gain: 1 };
cv.addEventListener('mousemove', e => {
  if (mouse.locked) {
    mouse.x = clamp(mouse.x + e.movementX * mouse.gain, 0, W);
    mouse.y = clamp(mouse.y + e.movementY * mouse.gain, 0, H);
  } else {
    const r = cv.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * W / r.width;
    mouse.y = (e.clientY - r.top) * H / r.height;
  }
});
cv.addEventListener('mousedown', e => { if (cur && cur.down && e.button === 0) cur.down(mouse.x, mouse.y); });
document.addEventListener('keydown', e => {
  if (attractActive) { e.preventDefault(); toMenu(); return; }
  menuActivity();
  // e.code: the F key also works with non-Latin keyboard layouts; leave Ctrl+F to the browser
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input, textarea, [contenteditable="true"]')) {
    e.preventDefault(); toggleFullscreen();
  }
  if (e.key === 'Escape') toMenu();
});
document.addEventListener('pointerdown', e => {
  if (attractActive) { e.preventDefault(); e.stopPropagation(); toMenu(); return; }
  menuActivity();
}, true);
document.addEventListener('mousemove', menuActivity);

/* ---------- runner ---------- */
let cur = null, last = 0;
function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000); last = ts;
  if (attractActive) drawAttract(ts);
  else {
    drawSky(cur && cur.key || 'flick', ts);
    if (cur) { cur.update && cur.update(dt); cur && cur.draw && cur.draw(); drawFx(dt); hud(); drawRace(); drawStreak(); cursorDraw(); }
    else if (!$('#menu').classList.contains('hidden') && ts - menuInputAt >= 30000) {
      attractActive = true; attractStartedAt = ts;
      attractScores = store.get('ww_board', []).slice(0, 3);
      $('#menu').classList.add('hidden');
      drawAttract(ts);
    }
  }
  requestAnimationFrame(loop);
}
let attractActive = false, menuInputAt = performance.now(), attractStartedAt = 0, attractScores = [];
function demoCursor(x, y) {
  ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 20, y);
  ctx.moveTo(x, y - 20); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 20); ctx.stroke();
}
const DEMO_FLICK = [[250, 220], [700, 260], [420, 400], [820, 380], [180, 340], [560, 210]];
const DEMO_SWITCH = [[250, 330], [480, 220], [740, 350], [800, 220], [520, 400], [200, 230]];
/* Coach Bot's cursor: glide to target i, hit it, move on. Returns the index of the current target. */
function demoChase(points, t, step) {
  const i = Math.min(Math.floor(t / step), points.length - 1), into = t - i * step;
  const [x0, y0] = points[i - 1] || [W / 2, H / 2], [x1, y1] = points[i];
  const p = clamp(into / (step * .8), 0, 1), k = p * p * (3 - 2 * p);
  const age = into / .35;
  if (i && age < 1) {
    ctx.globalAlpha = 1 - age; ctx.strokeStyle = '#3ddc97'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x0, y0, 20 + age * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }
  return { i, cursor: () => demoCursor(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k) };
}
function drawAttract(now) {
  const keys = ['flick', 'track', 'react', 'switch'], names = ['FLICK', 'TRACK', 'REACT', 'SWITCH'];
  const elapsed = Math.max(0, now - attractStartedAt), section = Math.floor(elapsed / 6000) % keys.length;
  const t = stillMotion() ? 2.9 : (elapsed % 6000) / 1000, key = keys[section];
  drawSky(key, now);
  if (key === 'flick') {
    const c = demoChase(DEMO_FLICK, t, 1), [x, y] = DEMO_FLICK[c.i];
    drawTarget({ x, y, r: 28 }); c.cursor();
  } else if (key === 'track') {
    const at = u => [W / 2 + Math.sin(u * Math.PI / 3) * 280, 300 + Math.cos(u * Math.PI / 1.5) * 90];
    const [x, y] = at(t), [cx, cy] = at(t - .06);
    drawTarget({ x, y, r: 36 }); demoCursor(cx, cy);
  } else if (key === 'react') {
    const go = 2.6, done = go + .31;
    ctx.fillStyle = t < go ? 'rgba(117,28,48,.88)' : t < done ? 'rgba(17,132,72,.88)' : 'rgba(8,18,34,.68)'; ctx.fillRect(0, 0, W, H);
    if (t < go) center('WAIT...', null, '#fff0f2'); else if (t < done) center('CLICK!', null, '#e3ffec'); else center('310 ms', null, '#3ddc97');
  } else {
    const c = demoChase(DEMO_SWITCH, t, 1), from = c.i < 3 ? 0 : 3;
    DEMO_SWITCH.slice(from, from + 3).forEach(([x, y], n) => drawTarget({ x, y, r: 26 }, String(n + 1), n < c.i - from)); c.cursor();
  }
  plate(18, 18, 230, 82, 12);
  ctx.fillStyle = '#ffd08a'; ctx.font = '800 15px Segoe UI'; ctx.textAlign = 'left';
  ctx.fillText('COACH BOT DEMO', 38, 46);
  ctx.fillStyle = '#f4f4ed'; ctx.font = '800 28px Segoe UI'; ctx.fillText(names[section], 38, 82);
  plate(W - 235, 18, 217, 132, 12);
  ctx.fillStyle = '#ffd08a'; ctx.font = '800 14px Segoe UI'; ctx.fillText('TOP SCORES', W - 215, 44);
  ctx.fillStyle = '#f4f4ed'; ctx.font = '600 14px Segoe UI';
  for (let i = 0; i < 3; i++) {
    const entry = attractScores[i];
    ctx.fillText(entry ? `${i + 1}. ${entry.name}` : `${i + 1}. -`, W - 215, 72 + i * 22, 135);
    if (entry) { ctx.textAlign = 'right'; ctx.fillText(entry.score, W - 36, 72 + i * 22); ctx.textAlign = 'left'; }
  }
  plate(W / 2 - 170, H - 82, 340, 54, 14);
  ctx.fillStyle = '#fff0d2'; ctx.font = '800 24px Segoe UI'; ctx.textAlign = 'center';
  ctx.fillText('CLICK TO PLAY', W / 2, H - 47); ctx.textAlign = 'left';
}
/* hit feedback: expanding ring (hit) or red cross (miss) */
const fx = [];
function pop(x, y, ok) { fx.push({ x, y, t: 0, ok }); if (fx.length > 40) fx.shift(); }
function drawFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt;
    if (f.t > .35) { fx.splice(i, 1); continue; }
    const k = f.t / .35; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3;
    if (f.ok) {
      ctx.beginPath(); ctx.arc(f.x, f.y, 18 + k * 34, 0, 7);
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(7,17,34,.45)'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#3ddc97'; ctx.stroke();
    }
    else { ctx.strokeStyle = '#ff5d73'; ctx.beginPath(); ctx.moveTo(f.x - 9, f.y - 9); ctx.lineTo(f.x + 9, f.y + 9); ctx.moveTo(f.x + 9, f.y - 9); ctx.lineTo(f.x - 9, f.y + 9); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
const RANKS = [[900, 'Cloud Nine'], [750, 'Match Ready'], [550, 'Warmed Up'], [350, 'Getting There'], [0, 'Cold Hands']];
const rankOf = s => RANKS.find(r => s >= r[0])[1];

/* streak: feedback only, it does not change the score */
const streak = { n: 0, best: 0 };
function hit(x, y) { streak.n++; streak.best = Math.max(streak.best, streak.n); beep(520 + Math.min(streak.n, 14) * 40); pop(x, y, true); }
function whiff(x, y) { streak.n = 0; beep(180); if (x != null) pop(x, y, false); }
function drawStreak() {
  if (!cur || !cur.streaky || streak.n < 3) return;
  ctx.textAlign = 'center'; ctx.fillStyle = streak.n >= 10 ? '#ffb020' : '#3ddc97';
  ctx.font = `800 ${Math.min(34, 18 + streak.n)}px Segoe UI`;
  ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(7,17,34,.8)';
  ctx.strokeText(`${streak.n} STREAK`, W / 2, H - 20); ctx.fillText(`${streak.n} STREAK`, W / 2, H - 20); ctx.textAlign = 'left';
}

/* ---------- ghost race ---------- */
const every = (step, dur) => Array.from({ length: Math.floor(dur / step) }, (_, i) => +((i + 1) * step).toFixed(2));
const COACH = { label: 'COACH BOT', flick: every(.75, 20), track: Array.from({ length: 61 }, (_, i) => +(i * .25 * .55).toFixed(2)), react: [310, 310, 310, 310, 310], switch: every(.8, 20) };
/* Opponents: 'me' = your best run, 'top' = best run on this machine, 'bot' = fixed pace.
   lastRun lets guests, who have no saved identity, replay against themselves. */
let foe = null, lastRun = null;
const cleanName = () => $('#name').value.replace(/[^\p{L}\p{N} _-]/gu, '').trim().toUpperCase().slice(0, 12) || GUEST;
function foes(name) {
  const runs = store.get('ww_sessions', []).filter(s => s.v === VERSION && s.ghost);
  const best = a => a.reduce((m, s) => !m || s.score > m.score ? s : m, null);
  const me = name === GUEST ? lastRun : best(runs.filter(s => s.name === name)), top = best(runs);
  return {
    me: me && { label: 'YOUR BEST', score: me.score, ...me.ghost },
    top: top && { label: top.name === name && name !== GUEST ? 'YOUR BEST' : `TOP: ${top.name}`, score: top.score, ...top.ghost },
    bot: COACH
  };
}
/* the chosen opponent if there is one, otherwise the most personal available */
function pickGhost(name, want) { const f = foes(name); return f[want] || f.me || f.top || f.bot; }
function renderFoes() {
  const f = foes(cleanName()), on = f[foe] ? foe : f.me ? 'me' : f.top ? 'top' : 'bot';
  document.querySelectorAll('#foes button').forEach(b => {
    const k = b.dataset.foe, g = f[k];
    b.disabled = !g; b.setAttribute('aria-pressed', k === on);
    b.querySelector('small').textContent = !g ? 'no run yet' : k === 'bot' ? 'steady pace' : k === 'top' ? `${g.label.replace('TOP: ', '')} · ${g.score}` : `score ${g.score}`;
  });
}
function toGhost(res) {
  const t = a => a.map(h => +h.t.toFixed(2));
  return { flick: t(res.flick.hits), track: res.track.log, react: res.react.rts.map(Math.round), switch: t(res.switch.hits) };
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
function drawRace() {
  if (!cur || !cur.you || !session) return;
  const g = session.ghost, you = cur.you(), them = ghostAt(g, cur.key, cur.t);
  const full = Math.max(ghostAt(g, cur.key, cur.dur) * 1.15, you, 1), x = 440, w = 260;
  const fmt = v => cur.key === 'track' ? v.toFixed(1) + 's' : String(v);
  const row = (y, label, v, color) => {
    ctx.fillStyle = 'rgba(138,160,196,.15)'; ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.min(1, v / full), 12);
    ctx.font = '600 13px Segoe UI'; ctx.textAlign = 'right'; ctx.fillText(label, x - 10, y + 11);
    ctx.textAlign = 'left'; ctx.fillText(fmt(v), x + w + 10, y + 11);
  };
  row(14, 'YOU', you, '#2fb8ff'); row(32, g.label, them, '#ffb020');
}
function hud() {
  if (!cur || !cur.title) return;
  if (cur.key !== 'react') plate(0, 0, W, 52);
  ctx.font = '600 16px Segoe UI'; ctx.textAlign = 'left';
  ctx.fillStyle = '#f4f4ed'; ctx.fillText(`${cur.title}  /  ${ALTITUDES[cur.key] || 'CONTROL CALIBRATION'}`, 20, 30);
  ctx.textAlign = 'right';
  if (cur.dur) ctx.fillText(Math.max(0, cur.dur - cur.t).toFixed(1) + 's', W - 20, 30);
  else if (cur.progress) ctx.fillText(cur.progress(), W - 20, 30);
  ctx.textAlign = 'left';
}
function cursorDraw() {
  if (!mouse.locked) return;
  ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mouse.x - 10, mouse.y); ctx.lineTo(mouse.x + 10, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 10); ctx.lineTo(mouse.x, mouse.y + 10); ctx.stroke();
}
function plate(x, y, w, h, r = 0) {
  ctx.fillStyle = 'rgba(7,17,34,.74)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function drawTarget(t, label, dim) {
  ctx.globalAlpha = dim ? .25 : 1;
  ctx.fillStyle = 'rgba(7,19,37,.9)'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff0d2'; ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#62d8ef'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * .72, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffc66d'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * .35, 0, 7); ctx.fill();
  if (label) { ctx.fillStyle = '#08182c'; ctx.font = '700 16px Segoe UI'; ctx.textAlign = 'center'; ctx.fillText(label, t.x, t.y + 6); ctx.textAlign = 'left'; }
  ctx.globalAlpha = 1;
}
function center(text, sub, color) {
  ctx.textAlign = 'center'; ctx.fillStyle = color || '#e8f1ff'; ctx.font = '800 56px Segoe UI';
  ctx.fillText(text, W / 2, H / 2);
  if (sub) { ctx.fillStyle = '#8aa0c4'; ctx.font = '20px Segoe UI'; ctx.fillText(sub, W / 2, H / 2 + 40); }
  ctx.textAlign = 'left';
}
function drawRise(t) {
  if (stillMotion()) return;
  const p = clamp(t / .72, 0, 1), y = H + 110 - p * (H + 250);
  const band = ctx.createLinearGradient(0, y - 100, 0, y + 100);
  band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, `rgba(218,245,255,${.35 * (1 - p)})`); band.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = band; ctx.fillRect(0, y - 100, W, 200);
  ctx.strokeStyle = `rgba(225,248,255,${.3 * (1 - p)})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * .24, y - 45, W * .38, y + 30, W * .58, y - 12); ctx.bezierCurveTo(W * .76, y - 50, W * .84, y + 24, W, y - 8); ctx.stroke();
}
function intro(title, hint, ms, cb, note, key) {
  const o = { t: 0, key: key || 'flick', draw() {
    if (note) drawRise(o.t);
    plate(W / 2 - 250, H / 2 - 145, 500, 215, 18);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe3a9'; ctx.font = '700 15px Segoe UI';
    ctx.fillText(ALTITUDES[o.key] || 'SENSITIVITY LAB', W / 2, H / 2 - 112);
    ctx.textAlign = 'left';
    center(title, hint);
    if (note) { ctx.textAlign = 'center'; ctx.fillStyle = note.color; ctx.font = '700 22px Segoe UI'; ctx.fillText(note.text, W / 2, H / 2 - 90); ctx.textAlign = 'left'; }
  }, update(dt) { o.t += dt; if (o.t * 1000 >= ms) cb(); } };
  cur = o;
}

/* ---------- rounds ---------- */
function mkFlick() {
  const r = { key: 'flick', title: 'FLICK', hint: 'Click each target fast', dur: 20, t: 0, hits: [], miss: 0, tg: null, streaky: true };
  const life = () => 1.4 - .5 * r.t / r.dur;   // tempo rises: 1.4 s down to 0.9 s
  const spawn = () => { r.tg = { x: rand(70, W - 70), y: rand(90, H - 70), r: 28, born: r.t }; };
  spawn();
  r.update = dt => { r.t += dt; if (r.t - r.tg.born > life()) { r.miss++; whiff(r.tg.x, r.tg.y); spawn(); } if (r.t >= r.dur) r.end(); };
  r.down = (x, y) => {
    const d = Math.hypot(x - r.tg.x, y - r.tg.y);
    if (d <= r.tg.r) { r.hits.push({ t: r.t, rt: r.t - r.tg.born, err: d / r.tg.r }); hit(x, y); spawn(); }
    else { r.miss++; whiff(x, y); }
  };
  r.draw = () => {
    drawTarget(r.tg);
    const left = clamp(1 - (r.t - r.tg.born) / life(), 0, 1);
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.arc(r.tg.x, r.tg.y, r.tg.r + 7, -Math.PI / 2, -Math.PI / 2 + left * 2 * Math.PI); ctx.stroke();
  };
  r.you = () => r.hits.length;
  r.result = () => ({ hits: r.hits, miss: r.miss });
  return r;
}
function mkTrack() {
  const r = { key: 'track', title: 'TRACK', hint: 'Keep your cursor on the moving target', dur: 15, t: 0, on: 0, turn: 0,
    tg: { x: W / 2, y: H / 2, r: 36, vx: 200, vy: 120 }, onNow: false, log: [] };
  r.update = dt => {
    r.t += dt; r.turn -= dt; const g = r.tg;
    if (r.turn <= 0) { const a = rand(0, 6.28), s = rand(170, 270) * (1 + .4 * r.t / r.dur); g.vx = Math.cos(a) * s; g.vy = Math.sin(a) * s; r.turn = rand(.7, 1.4); }
    g.x += g.vx * dt; g.y += g.vy * dt;
    if (g.x < 60 || g.x > W - 60) { g.vx *= -1; g.x = clamp(g.x, 60, W - 60); }
    if (g.y < 80 || g.y > H - 60) { g.vy *= -1; g.y = clamp(g.y, 80, H - 60); }
    r.onNow = Math.hypot(mouse.x - g.x, mouse.y - g.y) <= g.r;
    if (r.onNow) r.on += dt;
    while (r.log.length * .25 <= r.t) r.log.push(+r.on.toFixed(2));
    if (r.t >= r.dur) r.end();
  };
  r.draw = () => {
    drawTarget(r.tg);
    if (r.onNow) { ctx.strokeStyle = '#3ddc97'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.tg.x, r.tg.y, r.tg.r + 6, 0, 7); ctx.stroke(); }
  };
  r.you = () => r.on;
  r.result = () => ({ frac: r.on / r.dur, log: r.log });
  return r;
}
function mkReact() {
  const N = 5;
  const r = { key: 'react', title: 'REACT', hint: 'Click the moment the screen turns green', t: 0, rts: [], state: 'wait', wait: rand(.8, 2.5), go: 0, show: 0, msg: '' };
  r.progress = () => `${r.rts.length}/${N}`;
  r.update = dt => {
    if (r.state === 'wait') { r.wait -= dt; if (r.wait <= 0) { r.state = 'go'; r.go = clock.now(); } }
    else if (r.state === 'go') { if (clock.now() - r.go > 2000) { r.rts.push(600); r.msg = 'Too slow!'; r.state = 'show'; r.show = .8; whiff(); } }
    else { r.show -= dt; if (r.show <= 0) { if (r.rts.length >= N) r.end(); else { r.state = 'wait'; r.wait = rand(.8, 2.5); } } }
  };
  r.down = () => {
    if (r.state === 'wait') { r.rts.push(600); r.msg = 'Too early!'; r.state = 'show'; r.show = .8; whiff(); }
    else if (r.state === 'go') { const ms = clock.now() - r.go; r.rts.push(ms); r.msg = Math.round(ms) + ' ms'; r.state = 'show'; r.show = .7; beep(880); }
  };
  r.draw = () => {
    ctx.fillStyle = r.state === 'go' ? 'rgba(17,132,72,.88)' : r.state === 'wait' ? 'rgba(117,28,48,.88)' : 'rgba(8,18,34,.68)';
    ctx.fillRect(0, 0, W, H);
    if (r.state === 'wait') center('WAIT...', null, '#fff0f2');
    else if (r.state === 'go') center('CLICK!', null, '#e3ffec');
    else {
      const g = session && session.ghost, i = r.rts.length - 1;
      center(r.msg, g && g.react[i] != null ? `${g.label}: ${g.react[i]} ms` : null, r.msg.startsWith('Too') ? '#ff5d73' : '#3ddc97');
    }
  };
  r.result = () => ({ rts: r.rts });
  return r;
}
function mkSwitch() {
  const r = { key: 'switch', title: 'SWITCH', hint: 'Click 1 → 2 → 3 in order', dur: 20, t: 0, hits: [], miss: 0, pts: [], next: 0, mark: 0, streaky: true };
  const newSet = () => {
    r.pts = [];
    while (r.pts.length < 3) {
      const p = { x: rand(70, W - 70), y: rand(90, H - 70), r: 26 };
      if (r.pts.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 170)) r.pts.push(p);
    }
    r.next = 0; r.mark = r.t;
  };
  newSet();
  r.update = dt => { r.t += dt; if (r.t >= r.dur) r.end(); };
  r.down = (x, y) => {
    const p = r.pts[r.next];
    if (Math.hypot(x - p.x, y - p.y) <= p.r) {
      r.hits.push({ t: r.t, rt: r.t - r.mark }); r.mark = r.t; r.next++; hit(x, y);
      if (r.next >= 3) newSet();
    } else { r.miss++; whiff(x, y); }
  };
  r.you = () => r.hits.length;
  r.draw = () => r.pts.forEach((p, i) => drawTarget(p, String(i + 1), i < r.next));
  r.result = () => ({ hits: r.hits, miss: r.miss });
  return r;
}

/* ---------- session ---------- */
let session = null;
function startSession(name = cleanName(), want = foe) {
  clearTimeout(idle); idle = null;   // a replay must not be cut off by the results-screen timer
  session = { name, res: {}, date: new Date().toISOString(), ghost: pickGhost(name, want), race: [] };
  streak.n = streak.best = 0; fx.length = 0;
  hideAll();
  const seq = [mkFlick, mkTrack, mkReact, mkSwitch];
  let i = 0, note = null;
  const next = () => {
    if (i >= seq.length) return finishSession();
    const r = seq[i++]();
    intro(r.title, r.hint, 1500, () => {
      let done = false;
      r.end = () => { if (done) return; done = true; session.res[r.key] = r.result(); cur = null;
        const w = raceResult(session.ghost, r.key, session.res[r.key]); session.race.push(w);
        note = w > 0 ? { text: `${r.title}: you beat ${session.ghost.label}!`, color: '#3ddc97' } : w < 0 ? { text: `${r.title}: ${session.ghost.label} wins`, color: '#ffb020' } : { text: `${r.title}: tie`, color: '#8aa0c4' };
        next();
      };
      streak.n = 0; cur = r;
    }, note, r.key);
  };
  let c = 3;
  const cd = { key: 'flick', t: 0, draw() { plate(W / 2 - 250, H / 2 - 70, 500, 140, 18); center(String(c), `${name} vs ${session.ghost.label}`); }, update(dt) { cd.t += dt; if (cd.t >= 1) { cd.t = 0; if (--c === 0) next(); } } };
  cur = cd;
}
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
    reaction: lin(avg(res.react.rts), 200, 500),
    switching: clamp(lin(srt, 450, 1200) - s.miss * 3),
    stamina: clamp((ratio - .7) / .4 * 100)   // a steady pace gives 75
  };
}
function finishSession() {
  cur = null;
  session.axes = computeAxes(session.res);
  const vals = Object.values(session.axes);
  session.score = Math.round(avg(vals) * 10);
  const all = store.get('ww_sessions', []);
  const mine = session.name === GUEST ? [] : all.filter(x => x.v === VERSION && x.name === session.name).slice(-5);
  session.twin = mine.length ? Object.fromEntries(AX.map(([k]) => [k, avg(mine.map(m => m.axes[k]))])) : null;
  session.twinScore = mine.length ? Math.round(avg(mine.map(m => m.score))) : null;
  // every finished run is stored; the button only publishes it to the leaderboard
  all.push({ v: VERSION, name: session.name, date: session.date, score: session.score, axes: session.axes, res: summarize(session.res), ghost: toGhost(session.res) });
  store.set('ww_sessions', all.slice(-500));
  if (!lastRun || lastRun.name !== session.name || session.score > lastRun.score) lastRun = { name: session.name, score: session.score, ghost: toGhost(session.res) };
  showResults();
  armIdle();
}
function showResults() {
  hideAll(); $('#results').classList.remove('hidden');
  $('#score').textContent = session.score;
  const n = $('#formNote'), rk = rankOf(session.score);
  if (session.twinScore == null) { n.textContent = `${rk} · ` + (session.name === GUEST ? 'enter a name next time to build your digital twin.' : 'first run: your digital twin is calibrating.'); n.className = 'note'; }
  else {
    const d = session.score - session.twinScore;
    n.textContent = `${rk} · ` + (d >= 0 ? `above your usual form (+${d})` : `below your usual form (${d}). Warm up more.`);
    n.className = 'note ' + (d >= 0 ? 'up' : 'down');
  }
  const won = session.race.filter(w => w > 0).length, lost = session.race.filter(w => w < 0).length;
  $('#raceNote').textContent = `Ghost race: you ${won} : ${lost} ${session.ghost.label} · best streak ${streak.best}`;
  const ul = $('#axes'); ul.innerHTML = '';
  AX.forEach(([k, label]) => {
    const v = Math.round(session.axes[k]);
    let delta = '';
    if (session.twin) { const d = Math.round(v - session.twin[k]); delta = `<span class="d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + d : '= 0'} vs twin</span>`; }
    ul.insertAdjacentHTML('beforeend', `<li><span>${label}</span><span><b>${v}</b>${delta}</span></li>`);
  });
  const worst = Object.entries(session.axes).sort((a, b) => a[1] - b[1])[0][0];
  $('#advice').textContent = TIPS[worst];
  drawRadar();
  $('#btnSave').disabled = false;
}
function drawRadar() {
  const c = $('#radar'), g = c.getContext('2d'), cx = 170, cy = 150, R = 105, n = AX.length;
  g.clearRect(0, 0, c.width, c.height);
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
  g.strokeStyle = '#1f3358'; g.lineWidth = 1;
  [25, 50, 75, 100].forEach(l => { g.beginPath(); AX.forEach((_, i) => { const [x, y] = pt(i, l); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); });
  g.fillStyle = '#8aa0c4'; g.font = '12px Segoe UI'; g.textAlign = 'center';
  AX.forEach(([, label], i) => { const [x, y] = pt(i, 122); g.fillText(label, x, y + 4); });
  const poly = (vals, fill, stroke, dash) => {
    g.beginPath(); AX.forEach(([k], i) => { const [x, y] = pt(i, vals[k]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); } g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
  };
  if (session.twin) poly(session.twin, null, '#ffb020', [5, 4]);
  poly(session.axes, 'rgba(47,184,255,.25)', '#2fb8ff');
}

/* ---------- leaderboard ---------- */
let boardRange = 'today';
function localDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function renderBoard(el, limit = 10) {
  const today = localDateKey(new Date());
  const b = store.get('ww_board', []).filter(e => boardRange !== 'today' || localDateKey(e.date) === today).slice(0, limit);
  el.innerHTML = b.length ? b.map(e => `<li><span>${esc(e.name)}</span><b>${e.score}</b></li>`).join('') : '<li><span>No scores yet</span><b>-</b></li>';
  document.querySelectorAll('.board-filter button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.range === boardRange)));
}
function saveScore() {
  const board = store.get('ww_board', []); board.push({ name: session.name, score: session.score, date: session.date });
  board.sort((a, b) => b.score - a.score); store.set('ww_board', board.slice(0, 500));
  bc && bc.postMessage('update');
  renderBoard($('#board')); $('#btnSave').disabled = true;
}
const summarize = r => ({ flickHits: r.flick.hits.length, flickMiss: r.flick.miss, trackFrac: +r.track.frac.toFixed(3), reactMs: Math.round(avg(r.react.rts)), switchHits: r.switch.hits.length, switchMiss: r.switch.miss });
function exportCsv() {
  const rows = [['name', 'date', 'score', ...AX.map(a => a[0]), 'flickHits', 'flickMiss', 'trackFrac', 'reactMs', 'switchHits', 'switchMiss']];
  store.get('ww_sessions', []).forEach(s => rows.push([s.name, s.date, s.score, ...AX.map(a => Math.round(s.axes[a[0]])), s.res.flickHits, s.res.flickMiss, s.res.trackFrac, s.res.reactMs, s.res.switchHits, s.res.switchMiss]));
  const url = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
  const a = document.createElement('a'); a.href = url; a.download = 'warmup-sessions.csv'; a.click(); URL.revokeObjectURL(url);
}

/* ---------- Sens Finder ---------- */
const GAINS = [.5, .75, 1, 1.5, 2];
let sensPending = false, sensRun = null;
function startSens() {
  if (!cv.requestPointerLock) { alert('Pointer lock is not supported in this browser.'); return; }
  sensPending = true; cv.requestPointerLock();
}
document.addEventListener('pointerlockchange', () => {
  mouse.locked = document.pointerLockElement === cv;
  if (mouse.locked && sensPending) { sensPending = false; runSens(); }
  else if (!mouse.locked && sensRun && !sensRun.finished) toMenu();
});
function runSens() {
  hideAll();
  const pts = [];
  while (pts.length < 8) {
    const p = { x: rand(90, W - 90), y: rand(100, H - 80), r: 26 };
    const prev = pts[pts.length - 1] || { x: W / 2, y: H / 2 };
    if (Math.hypot(p.x - prev.x, p.y - prev.y) > 220) pts.push(p);
  }
  const order = GAINS.map(g => [Math.random(), g]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const seq = [...order, ...order.slice().reverse()];
  const costs = Object.fromEntries(GAINS.map(g => [g, []]));
  sensRun = { finished: false };
  let i = 0;
  const next = () => {
    if (i >= seq.length) { sensRun.finished = true; document.exitPointerLock(); return showSens(costs); }
    const g = seq[i++]; mouse.gain = g; mouse.x = W / 2; mouse.y = H / 2;
    intro('Sensitivity x' + g, `Run ${i}/${seq.length}: hit 8 targets fast`, 1500, () => {
      mouse.x = W / 2; mouse.y = H / 2;
      const r = { title: 'SENS x' + g, t: 0, k: 0, miss: 0, total: 0 };
      r.progress = () => `${r.k}/8`;
      r.update = dt => { r.t += dt; if (r.t > 30) toMenu(); };   // player walked away
      r.down = (x, y) => {
        const p = pts[r.k];
        if (Math.hypot(x - p.x, y - p.y) <= p.r) {
          r.k++; beep(660);
          if (r.k >= 8) { costs[g].push((r.t + .5 * r.miss) / 8); cur = null; next(); }
        } else { r.miss++; beep(180); }
      };
      r.draw = () => drawTarget(pts[r.k]);
      cur = r;
    });
  };
  next();
}
function showSens(costs) {
  cur = null; mouse.gain = 1; mouse.locked = false;
  const mean = GAINS.map(g => [g, avg(costs[g])]);
  const best = mean.reduce((a, b) => b[1] < a[1] ? b : a);
  const max = Math.max(...mean.map(m => m[1]));
  $('#sensbars').innerHTML = mean.map(([g, c]) =>
    `<div class="bar ${g === best[0] ? 'best' : ''}"><span>x${g}</span><i style="width:${Math.round(c / max * 70)}%"></i><em>${c.toFixed(2)} s/target${g === best[0] ? ' ★ best' : ''}</em></div>`).join('');
  const pct = Math.round((best[0] - 1) * 100);
  $('#sensadvice').textContent = pct === 0
    ? 'Your current sensitivity was the fastest. Keep it.'
    : `Fastest at x${best[0]}: try ${pct > 0 ? 'raising' : 'lowering'} your sensitivity by about ${Math.abs(pct)}% and re-test. Lower multipliers usually favour precision, higher ones favour speed.`;
  hideAll(); $('#sensres').classList.remove('hidden'); armIdle();
}

/* ---------- screens ---------- */
function hideAll() { ['menu', 'results', 'sensres'].forEach(id => $('#' + id).classList.add('hidden')); }
let idle = null;
function armIdle() { clearTimeout(idle); idle = setTimeout(toMenu, 45000); }
function menuActivity(e) {
  if (e && e.type === 'mousemove' && !e.movementX && !e.movementY) return;   // layout changes can fire a move without real motion
  if (attractActive) { toMenu(); return; }
  if (!$('#menu').classList.contains('hidden')) menuInputAt = performance.now();
  if (idle) armIdle();
}
function toMenu() {
  clearTimeout(idle); idle = null;
  if (document.pointerLockElement) document.exitPointerLock();
  sensRun = null; sensPending = false; cur = null; mouse.gain = 1; mouse.locked = false; session = null;
  attractActive = false; menuInputAt = performance.now();
  $('#name').value = ''; foe = lastRun = null;
  hideAll(); $('#menu').classList.remove('hidden'); renderBoard($('#board')); renderFoes();
}

function updateMuteButton() {
  const button = $('#btnMute');
  button.textContent = muted ? 'Sound: Off' : 'Sound: On';
  button.setAttribute('aria-pressed', String(muted));
}
function updateFullscreenButton() {
  const button = $('#btnFullscreen');
  const active = document.fullscreenElement === $('#stage');
  button.textContent = active ? 'Exit full screen (F)' : 'Full screen (F)';
  button.setAttribute('aria-pressed', String(active));
}
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('#stage').requestFullscreen();
  } catch (e) { /* Fullscreen is optional. */ }
}

$('#btnStart').onclick = () => startSession();
$('#btnRetry').onclick = () => startSession(session.name, 'me');
$('#btnRetryBot').onclick = () => startSession(session.name, 'bot');
document.querySelectorAll('#foes button').forEach(b => { b.onclick = () => { foe = b.dataset.foe; renderFoes(); }; });
$('#name').addEventListener('input', renderFoes);
$('#btnSens').onclick = startSens;
$('#btnSave').onclick = saveScore;
$('#btnAgain').onclick = toMenu;
$('#btnSensBack').onclick = toMenu;
$('#btnCsv').onclick = exportCsv;
$('#btnClear').onclick = () => { if (confirm('Clear the leaderboard? Session history is kept.')) { store.set('ww_board', []); bc && bc.postMessage('update'); renderBoard($('#board')); } };
$('#name').addEventListener('keydown', e => { if (e.key === 'Enter') startSession(); });
$('#btnMute').onclick = () => { muted = !muted; store.set('ww_muted', muted); updateMuteButton(); };
$('#btnFullscreen').onclick = toggleFullscreen;
document.addEventListener('fullscreenchange', updateFullscreenButton);
document.querySelectorAll('.board-filter button').forEach(button => {
  button.onclick = () => { boardRange = button.dataset.range; renderBoard($('#board')); };
});
window.addEventListener('storage', () => renderBoard($('#board')));
renderBoard($('#board')); renderFoes(); updateMuteButton(); updateFullscreenButton();
requestAnimationFrame(loop);
