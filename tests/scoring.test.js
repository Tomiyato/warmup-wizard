'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  clamp, lin, avg, computeAxes, rankOf, ghostAt, raceResult, cleanName, escapeHtml
} = require('../scoring.js');

test('clamp, linear scaling, and average keep their boundary behavior', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(101), 100);
  assert.equal(clamp(4, 2, 6), 4);
  assert.equal(lin(400, 400, 1100), 100);
  assert.equal(lin(1100, 400, 1100), 0);
  assert.equal(avg([]), null);
  assert.equal(avg([1, 2, 6]), 3);
});

test('rank thresholds select the established rank', () => {
  assert.equal(rankOf(900), 'Cloud Nine');
  assert.equal(rankOf(899), 'Match Ready');
  assert.equal(rankOf(750), 'Match Ready');
  assert.equal(rankOf(550), 'Warmed Up');
  assert.equal(rankOf(350), 'Getting There');
  assert.equal(rankOf(0), 'Cold Hands');
});

test('a perfect run produces the expected skill profile', () => {
  const res = {
    flick: { hits: Array.from({ length: 10 }, () => ({ rt: .4, err: 0 })), miss: 0 },
    track: { frac: .8 },
    react: { rts: [200, 200, 200, 200, 200] },
    switch: { hits: [
      { t: 1, rt: .45 }, { t: 3, rt: .45 }, { t: 8, rt: .45 },
      { t: 11, rt: .45 }, { t: 14, rt: .45 }, { t: 18, rt: .45 }
    ], miss: 0 }
  };
  const axes = computeAxes(res);
  const expected = { flick: 100, precision: 100, tracking: 100, reaction: 100, switching: 100, stamina: 75 };
  for (const [axis, value] of Object.entries(expected)) assert.ok(Math.abs(axes[axis] - value) < 1e-10, `${axis}: ${axes[axis]}`);
});

test('an idle run currently awards 100 reaction with no samples', () => {
  const axes = computeAxes({
    flick: { hits: [], miss: 0 },
    track: { frac: 0 },
    react: { rts: [] },
    switch: { hits: [], miss: 0 }
  });
  assert.deepEqual(axes, { flick: 0, precision: 0, tracking: 0, reaction: 100, switching: 0, stamina: 0 });
});

test('fewer than six switch hits currently award zero stamina', () => {
  const axes = computeAxes({
    flick: { hits: [], miss: 0 },
    track: { frac: 0 },
    react: { rts: [] },
    switch: { hits: [
      { t: 1, rt: .4 }, { t: 5, rt: .4 }, { t: 8, rt: .4 },
      { t: 11, rt: .8 }, { t: 18, rt: .8 }
    ], miss: 0 }
  });
  assert.equal(axes.stamina, 0);
});

test('premature React clicks are scored as 600 ms and lose against the ghost', () => {
  const earlyClicks = { rts: [600, 600, 600, 600, 600] };
  assert.equal(computeAxes({
    flick: { hits: [], miss: 0 }, track: { frac: 0 }, react: earlyClicks,
    switch: { hits: [], miss: 0 }
  }).reaction, 0);
  assert.equal(raceResult({ react: [310, 310, 310, 310, 310] }, 'react', earlyClicks), -1);
});

test('ghost progress advances over time for event and tracking rounds', () => {
  const ghost = { flick: [.75, 1.5, 2.25], track: [0, .25, .5, .75] };
  assert.equal(ghostAt(ghost, 'flick', 0), 0);
  assert.equal(ghostAt(ghost, 'flick', 1.5), 2);
  assert.equal(ghostAt(ghost, 'flick', 10), 3);
  assert.equal(ghostAt(ghost, 'track', 0), 0);
  assert.equal(ghostAt(ghost, 'track', .5), .5);
  assert.equal(ghostAt(ghost, 'track', 10), .75);
});

test('each round reports wins, losses, and ties consistently', async t => {
  const outcomes = {
    flick: [
      { hits: [{}, {}, {}, {}] }, { hits: [{}, {}] }, { hits: [{}, {}, {}] }
    ],
    track: [{ frac: .3 }, { frac: .1 }, { frac: 2 / 15 }],
    react: [{ rts: [300] }, { rts: [320] }, { rts: [310] }],
    switch: [
      { hits: [{}, {}, {}, {}] }, { hits: [{}, {}] }, { hits: [{}, {}, {}] }
    ]
  };
  const ghosts = {
    flick: { flick: [1, 2, 3] },
    track: { track: [0, 1, 2] },
    react: { react: [310, 310, 310, 310, 310] },
    switch: { switch: [1, 2, 3] }
  };
  for (const key of Object.keys(outcomes)) {
    await t.test(key, () => {
      outcomes[key].forEach((res, index) => assert.equal(raceResult(ghosts[key], key, res), [1, -1, 0][index]));
    });
  }
});

test('player names retain Cyrillic letters and sanitize markup characters', () => {
  assert.equal(cleanName('<b>Иван</b>'), 'BИВАНB');
  assert.equal(cleanName('Женя_Pro-7'), 'ЖЕНЯ_PRO-7');
  assert.equal(cleanName('###'), 'PLAYER');
  assert.equal(cleanName('abcdefghijklmnop'), 'ABCDEFGHIJKL');
});

test('HTML escaping encodes markup and quote characters while preserving Cyrillic', () => {
  assert.equal(escapeHtml('<b>Иван & "Pro"</b>'), '&#60;b&#62;Иван &#38; &#34;Pro&#34;&#60;/b&#62;');
});