'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Draft = require('../engine.js');
const Routes = require('../routes.js');

// Synthetic pools with a few designated options and blank filler slots.
function fixture(n = 60) {
  const pool = Array.from({ length: n }, (_, i) => ({
    name: 'Unit ' + i, roles: [Draft.roles[i % 5]], comfort: [false, false]
  }));
  return {
    version: 1, source: 'Synthetic test roster', teams: ['Oak', 'Pine'], pool,
    games: [{ first: 0, actions: [] }]
  };
}

function setActions(state, indices) {
  state.games.at(-1).actions = indices.map(i => state.pool[i].name);
}

test('a flex counted in two bars cannot fill both positions at once', () => {
  const s = fixture();
  s.pool[0].roles = ['Top', 'Jungle'];
  for (const i of [0, 2, 3, 4]) s.pool[i].comfort[0] = true;
  assert.deepEqual(Routes.depth(s, 0), { Top: 1, Jungle: 1, Mid: 1, Bot: 1, Support: 1 });
  assert.equal(Routes.count(s, 0), 0);
  assert.equal(Routes.example(s, 0), null);
  s.pool[1].comfort[0] = true;
  assert.equal(Routes.count(s, 0), 1);
  s.pool[1].roles = ['Jungle', 'Top'];
  assert.equal(Routes.count(s, 0), 2);
  assert.equal(Routes.count(s, 1), 0);
});

test('a mandatory off-comfort pick replaces optional units in its slot', () => {
  const s = fixture();
  for (const entry of s.pool.slice(0, 10)) entry.comfort = [true, true];
  setActions(s, [20, 21, 22, 23, 24, 25, 15, 1, 7]);
  assert.equal(Routes.count(s, 0), 4);
  assert.equal(Routes.example(s, 0).Top, 'Unit 15');
  assert.equal(Routes.count(s, 1), 8);
  assert.deepEqual(Routes.depth(s, 0), { Top: 2, Jungle: 1, Mid: 1, Bot: 2, Support: 2 });
  const blocked = Draft.play(s, 'Unit 5'); // A second Top-only pick.
  assert.equal(Routes.count(blocked, 0), 0);
  assert.equal(Routes.example(blocked, 0), null);
});

test('prior picks stay locked for both teams, prior bans return, current bans stay out', () => {
  let s = fixture();
  for (const entry of s.pool) entry.comfort = [true, true];
  setActions(s, Array.from({ length: 20 }, (_, i) => i));
  s = Draft.advance(s, 1);
  setActions(s, [0, 1]);
  // Prior picks are 6..11 and 16..19, so Jungle has lost four units including the new ban.
  for (const team of [0, 1]) {
    assert.deepEqual(Routes.depth(s, team), { Top: 10, Jungle: 8, Mid: 10, Bot: 10, Support: 10 });
    assert.equal(Routes.count(s, team), 80000);
  }
});

test('a finished draft counts only permutations of its own five picks', () => {
  const s = fixture();
  for (const entry of s.pool) entry.roles = [...Draft.roles];
  setActions(s, Array.from({ length: 20 }, (_, i) => i));
  for (const team of [0, 1]) {
    assert.equal(Routes.count(s, team), 120);
    assert.deepEqual(new Set(Object.values(Routes.example(s, team))), new Set(Draft.status(s).picks[team]));
  }
});

test('250 fully flexible entries remain exact above the 32-bit range', () => {
  const s = fixture(250);
  for (const entry of s.pool) {
    entry.roles = [...Draft.roles];
    entry.comfort[1] = true;
  }
  assert.equal(Routes.count(s, 1), 250 * 249 * 248 * 247 * 246);
  assert.equal(new Set(Object.values(Routes.example(s, 1))).size, 5);
  for (const fn of Object.values(Routes)) assert.throws(() => fn(s, 2), /team/i);
});

// Independent exhaustive search by role, rather than by candidate.
function enumerate(s, team) {
  const { available, picks } = Draft.status(s);
  const options = s.pool.filter(e => picks[team].includes(e.name) ||
    (e.comfort[team] && available.includes(e.name)));
  const solutions = new Set();
  const visit = names => {
    if (names.length === Draft.roles.length) {
      if (picks[team].every(name => names.includes(name))) solutions.add(names.join('|'));
      return;
    }
    for (const e of options) {
      if (e.roles.includes(Draft.roles[names.length]) && !names.includes(e.name)) {
        visit([...names, e.name]);
      }
    }
  };
  visit([]);
  return solutions;
}

test('DP counts and witnesses match exhaustive search across every turn and first team', () => {
  const s = fixture();
  for (const [i, entry] of s.pool.entries()) {
    if (i < 10) entry.comfort = [i !== 3, i !== 4];
    if (i % 3) entry.roles.push(Draft.roles[(i + 1) % 5]);
  }
  const line = [20, 21, 22, 23, 0, 24, 10, 5, 1, 11, 7, 2, 25, 26, 27, 28, 13, 18, 4, 19];
  for (const first of [0, 1]) {
    s.games[0].first = first;
    for (let i = 0; i <= line.length; i++) {
      setActions(s, line.slice(0, i));
      const before = structuredClone(s);
      for (const team of [0, 1]) {
        const exact = enumerate(s, team);
        assert.equal(Routes.count(s, team), exact.size);
        const result = Routes.example(s, team);
        if (exact.size) assert.ok(exact.has(Draft.roles.map(role => result[role]).join('|')));
        else assert.equal(result, null);
      }
      assert.deepEqual(s, before);
    }
  }
});
