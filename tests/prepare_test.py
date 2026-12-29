"""Offline integration checks for the coaching-sheet converter (Python 3.10+, Node 20+)."""
import csv
import itertools
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
PREPARE = ROOT / 'tools' / 'prepare.py'
POOL = ROOT / 'data' / 'pool.csv'
G3 = ROOT / 'data' / 'g3-plan.json'
G5 = ROOT / 'data' / 'g5-plan.json'
ROLES = ('Top', 'Jungle', 'Mid', 'Bot', 'Support')
# Independent zero-based pick indices for the first and second drafting teams.
PICKS = ((6, 9, 10, 17, 18), (7, 8, 11, 16, 19))


def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


class PrepareTest(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory(prefix='prepare-test-', dir=ROOT)
        self.addCleanup(workspace.cleanup)
        self.directory = Path(workspace.name)
        self.output = self.directory / 'board.json'
        self.embed = self.directory / 'example.js'

    def convert(self, plan=G3, pool=POOL, embed=None, *, valid=True):
        command = [sys.executable, '-B', PREPARE, pool, plan, self.output]
        if embed is not None:
            command.extend(['--embed', embed])
        result = subprocess.run(command, cwd=self.directory, capture_output=True,
                                encoding='utf-8', errors='replace', timeout=30)
        self.assertEqual(result.returncode, 0 if valid else 2, result.stderr)
        if not valid:
            self.assertIn('error:', result.stderr)
            self.assertNotIn('Traceback', result.stderr)
        return result.stderr

    def verify_compiled(self, plan, lengths):
        self.convert(plan, embed=self.embed)
        state = load(self.output)
        self.assertEqual([len(g['actions']) for g in state['games']], lengths)
        with POOL.open(encoding='utf-8-sig', newline='') as stream:
            rows = list(csv.reader(stream))[1:]
        expected = [dict(name=name, roles=roles.split('|'), comfort=[bool(int(a)), bool(int(b))])
                    for name, roles, a, b in rows]
        self.assertEqual(state, dict(version=1, pool=expected, **load(plan)))
        # Exercise the generated classic script without network access or a browser.
        result = subprocess.run(
            ['node', '-e', 'require("./example.js");console.log(JSON.stringify(globalThis.Example))'],
            cwd=self.directory, capture_output=True, encoding='utf-8', timeout=10)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), state)
        return state

    def verify_lineups(self, state):
        # A team can deliberately go outside its comfort pool. Check positions
        # only, by trying every permutation instead of using the app's solver.
        tags = {entry['name']: entry['roles'] for entry in state['pool']}
        prior = set()
        for i, game in enumerate(state['games'], 1):
            names = game['actions']
            self.assertEqual(len(set(names)), len(names))
            self.assertTrue(prior.isdisjoint(names), f'Reused a locked pick in G{i}')
            if len(names) != 20:
                self.assertEqual(i, len(state['games']))
                break
            for order, slots in enumerate(PICKS):
                picks = [names[j] for j in slots]
                team = state['teams'][game['first'] ^ order]
                self.assertTrue(any(all(role in tags[name] for name, role in zip(picks, roles))
                                    for roles in itertools.permutations(ROLES)),
                                f'G{i} {team} cannot cover all five positions with {picks}')
                prior.update(picks)
        return len(prior)

    def test_g3_sheet_and_embed(self):
        state = self.verify_compiled(G3, [20, 20, 10])
        self.assertEqual(self.verify_lineups(state), 20)

    def test_g5_sheet_and_embed(self):
        state = self.verify_compiled(G5, [20, 20, 20, 20, 10])
        self.assertEqual(self.verify_lineups(state), 40)
        self.assertEqual(state['games'][:2], load(G3)['games'][:2])
        self.assertEqual(state['games'][2]['actions'][:10], load(G3)['games'][2]['actions'])

    def test_five_complete_games_have_ten_playable_lineups(self):
        # Test-only synthetic ending. Leave the distributed G5 decision point intact.
        plan = load(G5)
        plan['games'][-1]['actions'].extend([
            'Gale', 'Elm', 'Basalt', 'Halo', 'Kite', 'Knoll', 'Slate', 'Mosaic', 'Aura', 'Nimbus'
        ])
        path = self.directory / 'full-plan.json'
        path.write_text(json.dumps(plan), encoding='utf-8')
        self.convert(path)
        self.assertEqual(self.verify_lineups(load(self.output)), 50)

    def test_rejects_bad_csv_before_writing_outputs(self):
        path = self.directory / 'bad.csv'
        original = POOL.read_text(encoding='utf-8-sig')
        for label, data in [
            ('wrong header', original.replace('team_a', 'side', 1)),
            ('missing cell', original + '\nQuiet,Top,1\n'),
            ('extra cell', original + '\nQuiet,Top,1,0,0\n'),
            ('wrong flag', original + '\nQuiet,Top,true,0\n'),
            ('wrong role', original + '\nQuiet,Unknown,1,0\n'),
            ('duplicate', original + '\nKestrel,Mid,0,0\n'),
        ]:
            with self.subTest(case=label):
                path.write_text(data, encoding='utf-8-sig')
                self.convert(pool=path, embed=self.embed, valid=False)
                self.assertFalse(self.output.exists())
                self.assertFalse(self.embed.exists())

    def test_rejects_malformed_plan_and_reused_pick(self):
        path = self.directory / 'bad-plan.json'
        plan = load(G3)
        plan['games'][2]['actions'][0] = plan['games'][0]['actions'][6]
        for label, data in [('syntax', '{'), ('schema', '{}'), ('lock', json.dumps(plan))]:
            with self.subTest(case=label):
                path.write_text(data, encoding='utf-8')
                message = self.convert(path, embed=self.embed, valid=False)
                if label == 'lock':
                    self.assertIn('picked it in game 1', message)
                self.assertFalse(self.output.exists())
                self.assertFalse(self.embed.exists())

    def test_existing_json_is_preserved(self):
        self.output.write_bytes(b'original JSON')
        self.convert(embed=self.embed, valid=False)
        self.assertEqual(self.output.read_bytes(), b'original JSON')
        self.assertFalse(self.embed.exists())

    def test_existing_script_is_preserved(self):
        self.embed.write_bytes(b'original script')
        self.convert(embed=self.embed, valid=False)
        self.assertEqual(self.embed.read_bytes(), b'original script')
        self.assertFalse(self.output.exists())

    def test_rejects_identical_destinations(self):
        self.convert(embed=self.output, valid=False)
        self.assertFalse(self.output.exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
