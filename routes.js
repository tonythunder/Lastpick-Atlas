/* Lastpick Atlas • Single-team role assignments from the current draft. */
(function () {
  'use strict';

  const Draft = typeof module !== 'undefined' && module.exports
    ? require('./engine.js') : globalThis.Draft;
  const roles = Draft.roles;
  const full = (1 << roles.length) - 1;
  const bits = new Map(roles.map((role, i) => [role, 1 << i]));

  function candidates(state, team) {
    if (team !== 0 && team !== 1) throw new Error('Team must be 0 or 1.');
    const { available, picks } = Draft.status(state);
    const roster = new Map(state.pool.map(entry => [entry.name, entry]));
    const required = picks[team].map(name => roster.get(name));
    const options = available.map(name => roster.get(name)).filter(entry => entry.comfort[team]);
    return { required, options };
  }

  // A flex option contributes to several raw depth bars. A completed lineup
  // below can use that option only once, even if two roles depend on it.
  function depth(state, team) {
    const { options } = candidates(state, team);
    const counts = Object.fromEntries(roles.map(role => [role, 0]));
    for (const entry of options) {
      for (const role of entry.roles) counts[role]++;
    }
    return counts;
  }

  function solve(state, team, trace) {
    const { required, options } = candidates(state, team);
    // ways[mask] counts distinct assignments to the roles in mask. At most
    // 250 * 249 * 248 * 247 * 246 for a full lineup, exact in a JS Number.
    const ways = new Float64Array(full + 1);
    ways[0] = 1;
    const witness = trace ? [{}] : null;

    function add(entry, mandatory) {
      // Descending iteration prevents using an entry twice. Only optional
      // entries can carry forward the previous assignments unchanged.
      for (let mask = full; mask >= 0; mask--) {
        if (!ways[mask]) continue;
        for (const role of entry.roles) {
          const bit = bits.get(role);
          if (mask & bit) continue;
          const next = mask | bit;
          if (trace && !ways[next]) {
            witness[next] = { ...witness[mask], [role]: entry.name };
          }
          ways[next] += ways[mask];
        }
        if (mandatory) ways[mask] = 0;
      }
    }
    for (const pick of required) add(pick, true);
    for (const option of options) add(option, false);
    if (!trace) return ways[full];
    return ways[full] ? witness[full] : null;
  }

  const api = Object.freeze({
    count: (state, team) => solve(state, team, false),
    example: (state, team) => solve(state, team, true),
    depth
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.Routes = api;
})();
