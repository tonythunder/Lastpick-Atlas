"""Optional offline UI checks. Run python -B tests/browser_test.py [--chrome PATH].

Requires Python Playwright and an existing Chromium browser. CHROME_PATH is also
accepted. Without either override Playwright uses its installed Chromium build.
"""
import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
INDEX = (ROOT / 'index.html').as_uri()


def sample(number):
    return json.loads((ROOT / 'data' / f'g{number}.json').read_text(encoding='utf-8'))


class BrowserTest(unittest.TestCase):
    chrome = os.environ.get('CHROME_PATH')

    @classmethod
    def setUpClass(cls):
        stack = ExitStack()
        cls.addClassCleanup(stack.close)
        cls.temp = Path(stack.enter_context(tempfile.TemporaryDirectory(prefix='ui-test-', dir=ROOT)))
        stack.enter_context(patch.dict(os.environ, {
            key: str(cls.temp) for key in ('TEMP', 'TMP', 'TMPDIR')
        }))
        driver = stack.enter_context(sync_playwright())
        cls.browser = driver.chromium.launch(
            executable_path=cls.chrome or None, headless=True, downloads_path=cls.temp,
            args=['--disable-background-networking', '--disable-component-update', '--disable-sync'])
        stack.callback(cls.browser.close)

    def setUp(self):
        context = self.browser.new_context(viewport={'width': 1440, 'height': 960},
                                           accept_downloads=True, offline=True, service_workers='block')
        self.addCleanup(context.close)
        self.errors = []

        def block_network(route):
            self.errors.append('Unexpected network request ' + route.request.url)
            route.abort()

        context.route('http://**/*', block_network)
        context.route('https://**/*', block_network)
        self.page = context.new_page()
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(8000)
        self.find = self.page.locator
        self.page.goto(INDEX)
        expect(self.find('.steps .active')).to_have_text('Game 3')

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def click(self, action, scope=''):
        self.find(f'{scope} [data-act="{action}"]'.strip()).click()

    def open_menu(self, action):
        self.click('load', 'header')
        self.click(action, '#dialog')

    def preview(self, name):
        self.find(f'#tiles [data-name="{name}"]').click()
        expect(self.find('#dialog')).to_be_visible()

    def commit(self, name):
        self.find(f'#dialog [data-act="commit"][data-name="{name}"]').click()
        expect(self.find('#dialog')).not_to_be_visible()

    def counts(self, a, b):
        expect(self.find('.routes > span')).to_have_text([str(a), str(b)])

    def compare(self, first, second, before, after_first, after_second):
        self.preview(first)
        self.find('#other').select_option(value=second)
        expect(self.find('.trialname h3')).to_have_text([first, second])
        expect(self.find('.trial .score s')).to_have_text([str(n) for n in before * 2])
        expect(self.find('.trial .score strong')).to_have_text(
            [str(n) for n in after_first + after_second])
        self.counts(*before)

    def export(self):
        with self.page.expect_download() as pending:
            self.click('export', 'header')
        download = pending.value
        path = self.temp / 'saved.json'
        download.save_as(path)
        board = json.loads(path.read_text(encoding='utf-8'))
        games = board['games']
        steps = len(games[-1]['actions'])
        self.assertEqual(download.suggested_filename, f'lastpick-g{len(games)}-turn{steps}.json')
        return board

    def upload(self, data):
        with self.page.expect_file_chooser() as pending:
            self.open_menu('import')
        pending.value.set_files({'name': 'board.json', 'mimeType': 'application/json', 'buffer': data})

    def test_game_three_compare_commit_undo_and_reload(self):
        self.assertEqual(self.export(), sample(3))
        self.counts(36, 91)
        expect(self.find('.small-count')).to_have_text('45 of 75 available')
        self.compare('Kestrel', 'Onyx', (36, 91), (20, 91), (8, 91))
        self.commit('Kestrel')
        self.counts(20, 91)
        expect(self.find('.turn')).to_have_text('Redwood to pick')
        self.click('undo')
        self.assertEqual(self.export(), sample(3))
        self.preview('Kestrel')
        self.find('#other').select_option(value='Onyx')
        self.commit('Onyx')
        expected = sample(3)
        expected['games'][-1]['actions'].append('Onyx')
        self.page.reload()
        self.counts(8, 91)
        self.assertEqual(self.export(), expected)

    def test_game_five_support_denial_and_response(self):
        self.open_menu('sample5')
        self.assertEqual(self.export(), sample(5))
        expect(self.find('[data-act="locks"]')).to_contain_text('40 Fearless locks')
        self.find('.roles [data-role="Support"]').click()
        expect(self.find('#tiles [data-name="Gale"]')).to_have_count(0)
        self.compare('Nimbus', 'Gossamer', (0, 2), (4, 0), (4, 2))
        self.commit('Nimbus')
        self.counts(4, 0)
        self.click('routes', '.metric-head')
        expect(self.find('#dialog .detail.t1')).to_contain_text('No full assignment')
        self.click('close', '#dialog')
        self.preview('Gossamer')
        expect(self.find('.trial').first.locator('.label')).to_have_text('Outside comfort')
        self.commit('Gossamer')
        self.counts(4, 2)
        expect(self.find('.turn')).to_have_text('Redwood to ban')
        expected = sample(5)
        expected['games'][-1]['actions'].extend(['Nimbus', 'Gossamer'])
        self.assertEqual(self.export(), expected)

    def test_lock_explanation_and_read_only_history(self):
        self.click('locks')
        expect(self.find('#tiles .tile')).to_have_count(20)
        self.find('#query').fill('rush')
        expect(self.find('#tiles .tile')).to_have_count(1)
        self.preview('Rush')
        expect(self.find('#dialog')).to_contain_text('Northstar picked Rush in game 1')
        expect(self.find('#dialog [data-act="commit"]')).to_have_count(0)
        self.click('history', '#dialog')
        expect(self.find('.log > div > strong')).to_have_text(sample(3)['games'][0]['actions'])
        self.find('.history-row [data-game="1"]').click()
        expect(self.find('.historylocks h2')).to_contain_text('10 prior picks')
        expect(self.find('.log > div > strong')).to_have_text(sample(3)['games'][1]['actions'])
        self.click('draft', 'nav')
        expect(self.find('.steps .active')).to_have_text('Game 3')
        self.assertEqual(self.export(), sample(3))

    def test_blank_series_first_team_six_bans_and_undo(self):
        self.open_menu('blank')
        self.find('[data-act="reset"][data-team="1"]').click()
        expect(self.find('.turn')).to_have_text('Redwood to ban')
        expect(self.find('[data-act="undo"]')).to_be_disabled()
        names = ['Tundra', 'Wire', 'Slate', 'Mist', 'Halo', 'Marsh']
        for index, name in enumerate(names):
            self.preview(name)
            expect(self.find('#dialog-title')).to_have_text('Compare bans')
            self.commit(name)
            expect(self.find('.bans .blocked')).to_have_count(index + 1)
        expect(self.find('.turn')).to_have_text('Redwood to pick')
        self.find('#set').select_option(value='current')
        self.preview('Wire')
        expect(self.find('#dialog')).to_contain_text('Northstar banned Wire in game 1')
        self.click('close', '#dialog')
        self.click('undo')
        expect(self.find('.turn')).to_have_text('Northstar to ban')
        expect(self.find('#tiles [data-name="Marsh"]')).to_be_visible()
        self.assertEqual(self.export()['games'], [{'first': 1, 'actions': names[:-1]}])

    def test_export_import_and_bad_file_preserve_edited_board(self):
        self.preview('Kestrel')
        self.click('edit', '#dialog')
        self.find('#flag1').check()
        self.click('flags', '#dialog')
        board = self.export()
        kestrel = next(x for x in board['pool'] if x['name'] == 'Kestrel')
        self.assertEqual(kestrel['comfort'], [True, True])
        saved = (self.temp / 'saved.json').read_bytes()
        self.open_menu('sample5')
        self.upload(saved)
        expect(self.find('.source')).to_contain_text('Imported series')
        self.assertEqual(self.export(), board)
        bad = sample(3)
        bad['games'][-1]['actions'][0] = 'Rush'
        for payload in [b'{', json.dumps(bad).encode(), b' ' * (1024 * 1024 + 1)]:
            with self.subTest(size=len(payload)):
                self.upload(payload)
                expect(self.find('#dialog-title')).to_have_text('Import rejected')
                expect(self.find('#dialog')).to_contain_text('existing board is unchanged')
                self.click('close', '#dialog')
                self.assertEqual(self.export(), board)
        self.page.reload()
        expect(self.find('.source')).to_contain_text('Imported series')
        self.assertEqual(self.export(), board)

    def test_advance_resets_bans_and_locks_picks_for_both_teams(self):
        state = sample(3)
        state['games'] = state['games'][:1]
        last = state['games'][0]['actions'].pop()
        self.upload(json.dumps(state).encode())
        expect(self.find('.source')).to_contain_text('Imported series')
        self.preview(last)
        self.commit(last)
        self.click('next')
        self.find('[data-act="advance"][data-team="1"]').click()
        expect(self.find('.steps .active')).to_have_text('Game 2')
        expect(self.find('.turn')).to_have_text('Redwood to ban')
        expect(self.find('.bans .blocked')).to_have_count(0)
        expect(self.find('#tiles [data-name="Tundra"]')).to_be_visible()
        expect(self.find('#tiles [data-name="Rush"]')).to_have_count(0)
        self.click('locks')
        expect(self.find('#tiles .tile')).to_have_count(10)
        self.click('undo')
        expect(self.find('.steps .active')).to_have_text('Game 1')
        self.click('undo')
        self.assertEqual(self.export(), state)

    def test_windows_cli_board_and_empty_slot_filter_reset(self):
        self.upload(json.dumps(sample(5)).encode('utf-16'))
        expect(self.find('.steps .active')).to_have_text('Game 5')
        self.click('locks')
        self.find('#query').fill('rush')
        self.click('focus', '.match')
        expect(self.find('#query')).to_have_value('')
        expect(self.find('#set')).to_have_value('available')
        expect(self.find('#tiles .tile')).to_have_count(25)
        self.assertEqual(self.export(), sample(5))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', default=BrowserTest.chrome, help='Path to Chrome or Chromium')
    options, remaining = parser.parse_known_args()
    BrowserTest.chrome = options.chrome
    unittest.main(argv=[__file__, *remaining], verbosity=2)
