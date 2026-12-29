#!/usr/bin/env node
'use strict';

const { readFileSync } = require('node:fs');
const Draft = require('./engine.js');
const Routes = require('./routes.js');

const help = `Lastpick Atlas · Fearless series rehearsal

Usage: node cli.js FILE [--play NAME | --next 0|1 | --undo]... [--json]
  FILE         Read a series JSON file, or - for standard input.
  --play NAME  Fill the next scheduled slot using an exact pool name.
  --next 0|1   Start another game with the specified team drafting first.
  --undo       Reverse one action or leave an empty game.
  --json       Write the resulting series as JSON instead of a brief.

Operations run left to right. No file is modified. Redirect --json output
to a new filename if you want to save the result.`;

function brief(state) {
  const { teams, games, pool } = state;
  const current = games.at(-1);
  const { turn, locked, picks, bans, available } = Draft.status(state);
  const lines = [
    'Lastpick Atlas  |  Fearless rehearsal  |  Game ' + games.length + ' of up to 5',
    'Source: ' + state.source,
    'First pick: ' + teams[current.first] + '  |  Actions: ' + current.actions.length + '/20',
    turn ? 'Next: ' + teams[turn.team] + ' to ' + turn.kind : 'Draft complete.',
    'Series locks: ' + locked.length + '  |  Available: ' + available.length + '/' + pool.length
  ];
  for (const [team, name] of teams.entries()) {
    const depth = Routes.depth(state, team);
    const counts = Draft.roles.map(role => role + ' ' + depth[role]);
    const example = Routes.example(state, team);
    lines.push('', '[' + team + '] ' + name,
      'Picks: ' + (picks[team].join(', ') || '—'),
      'Bans:  ' + (bans[team].join(', ') || '—'),
      'Open comfort options: ' + counts.join(' | '),
      'Complete role assignments: ' + Routes.count(state, team));
    if (example) lines.push('One route: ' + Draft.roles.map(role => role + ' ' + example[role]).join(' | '));
  }
  lines.push('', 'Position counts may overlap. Each complete assignment uses five distinct names.',
    'Teams are evaluated separately, keeping existing picks and filling gaps from comfort options.');
  for (let game = 1; game < games.length; game++) {
    lines.push('G' + game + ' locked: ' +
      locked.filter(lock => lock.game === game).map(lock => lock.name).join(', '));
  }
  return lines.join('\n');
}

function readSeries(file) {
  const bytes = readFileSync(file === '-' ? 0 : file);
  // Windows PowerShell may write redirected output as UTF-16LE with a BOM.
  const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf16le' : 'utf8';
  let parsed;
  try {
    parsed = JSON.parse(bytes.toString(encoding).replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Invalid JSON. Supply a series file or use - for standard input.');
  }
  return Draft.validate(parsed);
}

function run([file, ...args]) {
  if (file === '--help' || file === '-h') return help;
  if (!file || file.startsWith('--')) throw new Error('Supply a file first. See --help.');
  let state = readSeries(file);
  let asJSON = false;
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--play':
        if (!args[i + 1]) throw new Error('--play requires a pool name.');
        state = Draft.play(state, args[++i]);
        break;
      case '--undo':
        state = Draft.undo(state);
        break;
      case '--next':
        if (!['0', '1'].includes(args[i + 1])) throw new Error('--next requires 0 or 1.');
        state = Draft.advance(state, Number(args[++i]));
        break;
      case '--json':
        asJSON = true;
        break;
      default:
        throw new Error('Unrecognized argument. See --help.');
    }
  }
  return asJSON ? JSON.stringify(state, null, 2) : brief(state);
}

try {
  console.log(run(process.argv.slice(2)));
} catch (error) {
  console.error('Lastpick Atlas: ' + error.message);
  process.exitCode = 1;
}
