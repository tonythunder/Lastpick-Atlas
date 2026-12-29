/* Lastpick Atlas • Pure draft rules shared by the browser and Node. */
(function () {
  'use strict';

  const roles = Object.freeze(['Top', 'Jungle', 'Mid', 'Bot', 'Support']);
  // First Stand 2025 rules, Fig. 2. Positions are draft order, independent
  // of map color (First Selection). Each phase is read from left to right.
  const phases = [
    ['ban',  '010101'],
    ['pick', '011001'],
    ['ban',  '1010'],
    ['pick', '1001']
  ];

  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  function schedule(first) {
    check(first === 0 || first === 1, 'First team must be 0 or 1.');
    return phases.flatMap(([kind, order]) =>
      Array.from(order, digit => ({ team: digit === '0' ? first : 1 - first, kind }))
    );
  }

  function fields(obj, names, label) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
      Object.keys(obj).length === names.length && names.every(k => Object.hasOwn(obj, k)),
      label + ' must contain exactly ' + names.join(', ') + '.');
  }

  function list(items, min, max, label) {
    check(Array.isArray(items) && items.length >= min && items.length <= max,
      label + ' must be an array of ' + (min === max ? min : min + '–' + max) + ' entries.');
  }

  function uniqueName(name, seen, label) {
    check(typeof name === 'string' && name.length <= 40 && name === name.trim() &&
      /[\p{L}\p{N}]/u.test(name) && /^[\p{L}\p{M}\p{N} .'’-]+$/u.test(name),
      label + ' needs a short name (1–40 letters, numbers, spaces, dots, hyphens or apostrophes).');
    const key = name.normalize('NFKC').toLowerCase();
    check(!seen.has(key), label + ' duplicates an existing name.');
    seen.add(key);
  }

  function validateRoster(state) {
    fields(state, ['version', 'source', 'teams', 'pool', 'games'], 'Series');
    check(state.version === 1, 'Expected version 1.');
    check(typeof state.source === 'string' && state.source.length <= 500 &&
      state.source.trim() && !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(state.source),
      'Source must be a single line of 1–500 printable characters.');
    list(state.teams, 2, 2, 'Teams');
    const teams = new Set();
    for (const name of state.teams) uniqueName(name, teams, 'Team');

    list(state.pool, 60, 250, 'Pool');
    const names = new Set();
    for (const [i, entry] of state.pool.entries()) {
      const label = 'Pool entry ' + (i + 1);
      fields(entry, ['name', 'roles', 'comfort'], label);
      uniqueName(entry.name, names, label);
      list(entry.roles, 1, roles.length, label + ' roles');
      check(new Set(entry.roles).size === entry.roles.length &&
        Array.from(entry.roles).every(role => roles.includes(role)),
        label + ' needs distinct roles from ' + roles.join(', ') + '.');
      list(entry.comfort, 2, 2, label + ' comfort');
      check(typeof entry.comfort[0] === 'boolean' && typeof entry.comfort[1] === 'boolean',
        label + ' needs a true/false comfort flag for each team.');
    }
  }

  // Derive every lock from the action log so undo and file import use exactly
  // the same rules as a new action. A ban only lives inside its game.
  function status(state) {
    validateRoster(state);
    list(state.games, 1, 5, 'Games');
    const pool = new Set(state.pool.map(entry => entry.name));
    const locks = new Map();
    for (const [index, game] of state.games.entries()) {
      const label = 'Game ' + (index + 1);
      const current = index === state.games.length - 1;
      fields(game, ['first', 'actions'], label);
      const turns = schedule(game.first);
      list(game.actions, current ? 0 : turns.length, turns.length, label + ' actions');
      const picks = [[], []];
      const bans = [[], []];
      const used = new Set();
      for (const [i, name] of game.actions.entries()) {
        const step = label + ', turn ' + (i + 1);
        check(pool.has(name), step + ' requires an exact pool name.');
        check(!used.has(name), step + ' repeats ' + name + ' in this draft.');
        if (locks.has(name)) {
          const lock = locks.get(name);
          throw new Error(step + ' cannot use ' + name + '. ' + state.teams[lock.team] +
            ' picked it in game ' + lock.game + '.');
        }
        used.add(name);
        const { team, kind } = turns[i];
        (kind === 'pick' ? picks : bans)[team].push(name);
        if (!current && kind === 'pick') locks.set(name, { name, game: index + 1, team });
      }
      if (current) {
        return {
          turn: turns[game.actions.length] ?? null,
          locked: [...locks.values()],
          available: [...pool].filter(name => !locks.has(name) && !used.has(name)),
          picks, bans
        };
      }
    }
  }

  function validate(state) {
    status(state);
    return state;
  }

  function replaceLast(state, actions) {
    const last = { ...state.games.at(-1), actions };
    return { ...state, games: [...state.games.slice(0, -1), last] };
  }

  function play(state, name) {
    check(status(state).turn, 'This draft is complete.');
    return validate(replaceLast(state, [...state.games.at(-1).actions, name]));
  }

  function undo(state) {
    validate(state);
    const { actions } = state.games.at(-1);
    if (actions.length) return replaceLast(state, actions.slice(0, -1));
    check(state.games.length > 1, 'Nothing to undo.');
    return { ...state, games: state.games.slice(0, -1) };
  }

  function advance(state, first) {
    check(!status(state).turn, 'Finish the current draft before advancing.');
    check(state.games.length < 5, 'A series has at most five games.');
    schedule(first);
    return { ...state, games: [...state.games, { first, actions: [] }] };
  }

  const api = Object.freeze({ roles, schedule, validate, play, undo, advance, status });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.Draft = api;
})();
