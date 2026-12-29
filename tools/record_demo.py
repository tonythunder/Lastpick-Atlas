"""Capture the working web app and edit still times for a captioned walkthrough.

Run from the repository root with Python 3.10+, Playwright, Chromium and FFmpeg
(with libass & libx264). Pass a fresh output directory and optionally --chrome.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS = 25
ASS = ("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, """
       "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
       """Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Segoe UI,38,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,2,30,30,25,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""")
# The ring follows the Playwright mouse. The content beneath it is the real DOM.
RING = """([x,y,click])=>{
  document.getElementById('mouse-guide')?.remove();
  const ring=document.createElement('div');
  ring.id='mouse-guide';
  const size=click?34:24;
  ring.style.cssText='position:fixed;pointer-events:none;z-index:99999;border-radius:50%;'+
    'width:'+size+'px;height:'+size+'px;left:'+(x-size/2)+'px;top:'+(y-size/2)+'px;'+
    'border:3px solid #4634ed;box-shadow:0 0 0 2px white,0 2px 12px #10265844;'+
    'background:'+(click?'#5a46f340':'#a99cff12');
  (document.querySelector('dialog[open]')||document.body).append(ring)
}"""


def stamp(frames, ass=False):
    value = frames * 1000 // FPS
    mm, ms = divmod(value, 60000)
    ss, ms = divmod(ms, 1000)
    if ass:
        return f"0:{mm:02}:{ss:02}.{ms // 10:02}"
    return f"00:{mm:02}:{ss:02},{ms:03}"


class Capture:
    def __init__(self, page, scratch):
        self.page = page
        self.scratch = scratch
        self.concat = []
        self.lines = []
        self.t = 0
        self.xy = 35, 155

    def hold(self, seconds):
        frames = round(seconds * FPS)
        name = f's{self.t:04}.png'
        self.page.screenshot(path=self.scratch / name)
        self.concat.extend([f"file '{name}'", f'duration {frames / FPS:.4f}'])
        self.t += frames

    def say(self, message):
        print(stamp(self.t), message, flush=True)
        self.lines.append((self.t, message))

    def hover(self, selector, click=False):
        el = self.page.locator(selector).first
        el.scroll_into_view_if_needed()
        box = el.bounding_box()
        a, b = self.xy
        x, y = box['x'] + box['width'] * .7, box['y'] + box['height'] * .58
        for i in range(1, 9):
            k = (i / 8) ** 2 * (3 - 2 * i / 8)
            pos = [a + k * (x - a), b + k * (y - b)]
            self.page.mouse.move(*pos)
            self.page.evaluate(RING, [*pos, False])
            self.hold(.04)
        self.xy = x, y
        if click:
            self.page.evaluate(RING, [x, y, True])
            self.hold(.16)
            self.page.mouse.click(x, y)
            self.page.wait_for_timeout(200)
            self.page.evaluate("document.getElementById('mouse-guide')?.remove()")

    def click(self, selector):
        self.hover(selector, True)

    def render(self, out):
        ass, srt = [ASS], []
        for i, (start, caption) in enumerate(self.lines, 1):
            end = self.lines[i][0] if i < len(self.lines) else self.t
            ass.append(f"Dialogue: 0,{stamp(start, True)},{stamp(end, True)},Caption,,0,0,0,,{caption}\n")
            srt.append(f"{i}\n{stamp(start)} --> {stamp(end)}\n{caption}\n\n")
        self.concat.append(self.concat[-2])
        (self.scratch / 'frames.txt').write_text('\n'.join(self.concat), encoding='ascii')
        (self.scratch / 'text.ass').write_text(''.join(ass), encoding='utf-8-sig')
        (out / 'Lastpick-Atlas.en.srt').write_text(''.join(srt), encoding='utf-8')
        subprocess.run([
            'ffmpeg', '-v', 'warning', '-nostdin', '-n', '-f', 'concat', '-safe', '1', '-i', 'frames.txt',
            '-vf', 'fps=25,pad=1920:1080:0:0:color=0x141f35,ass=text.ass,format=yuv420p',
            '-an', '-c:v', 'libx264', '-threads', '4', '-preset', 'veryfast', '-crf', '16',
            '-frames:v', str(self.t), '-movflags', '+faststart', str(out / 'Lastpick-Atlas.mp4')
        ], cwd=self.scratch, check=True)


def rehearse(c):
    p = c.page
    p.goto((ROOT / 'index.html').as_uri())
    assert p.locator('.steps .active').inner_text() == 'Game 3'
    c.say('Game 3. Which pick keeps more options open for our last two roles?')
    c.hold(4)
    c.say('Lastpick Atlas rehearses a best of five using fictional teams and a 75-name practice pool.')
    c.hover('.source')
    c.hold(4.4)
    c.say('Both teams lose every previous pick. Check any of the 20 locks to see who picked it.')
    c.click('[data-act="locks"]')
    c.hold(2)
    c.click('#tiles [data-name="Rush"]')
    c.hold(3)
    c.say('Rush was picked in Game 1. An ordinary ban would have expired after that game.')
    c.hold(2.8)
    c.click('.close')
    c.click('[data-act="locks"]')
    p.evaluate("window.scrollTo(0,0)")
    c.hold(1.4)
    c.say('Northstar has five prepared Top options and two Supports. One name appears in both.')
    c.hover('.bar-row[data-role="Support"]')
    c.hold(3.9)
    c.click('#tiles [data-name="Kestrel"]')
    assert p.locator('#other').input_value() == 'Onyx'
    assert '12 more' in p.locator('.difference').inner_text()
    c.say('Kestrel can fill either role. A lineup uses each name once. Swapping roles counts separately.')
    c.hold(5.1)
    c.say('Kestrel leaves 20 complete assignments. Onyx leaves eight. We can test either choice.')
    c.hold(4)
    c.click('[data-act="commit"][data-name="Kestrel"]')
    c.hold(2.1)
    c.say('Undo restores the entire decision, including the original 36 assignments.')
    c.click('[data-act="undo"]')
    c.hold(3.7)
    c.say('Now jump to the fifth game and check what survived the series.')
    c.click('[data-act="load"]')
    c.hold(1.5)
    c.click('[data-act="sample5"]')
    c.hold(1.2)
    c.click('nav [data-act="history"]')
    c.say('Forty locked names leave 35 at the opening ban. Every draft has a turn log.')
    c.hold(5.1)
    c.click('nav [data-act="draft"]')
    c.say('Northstar has run out of practiced Supports. Redwood has just one left.')
    c.click('.roles [data-role="Support"]')
    c.hold(4)
    c.click('#tiles [data-name="Nimbus"]')
    p.locator('#other').select_option('Gossamer')
    p.locator('#other').blur()
    assert '2 fewer' in p.locator('.difference').inner_text()
    c.say('Both open four assignments. Only Nimbus takes away Redwood’s last prepared Support.')
    c.hold(5.5)
    c.click('[data-act="commit"][data-name="Nimbus"]')
    c.hold(1.6)
    c.say('Zero means no prepared finish. Can Redwood answer with a stretch pick of its own?')
    c.hold(2.4)
    c.click('.roles [data-role="Support"]')
    c.click('#tiles [data-name="Gossamer"]')
    c.hold(2.4)
    c.say('Gossamer restores two assignments. That reply belongs on the practice schedule.')
    c.click('[data-act="commit"][data-name="Gossamer"]')
    assert p.locator('.routes span').all_inner_texts() == ['4', '2']
    c.hold(4.4)
    c.say('The counts evaluate each team independently. They measure flexibility, never win probability.')
    c.click('button.routes')
    c.hold(5.2)
    c.click('.close')
    c.say('Export the board, share it with a coach and rehearse the next response offline.')
    with p.expect_download() as pending:
        c.click('[data-act="export"]')
    result = json.loads(pending.value.path().read_text(encoding='utf-8'))
    assert result['games'][-1]['actions'][-2:] == ['Nimbus', 'Gossamer']
    c.hover('[data-act="export"]')
    c.hold(4.3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--chrome', default=os.getenv('CHROME_PATH'))
    opts = parser.parse_args()
    out = opts.output.resolve()
    out.mkdir(parents=True, exist_ok=False)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        for env in ('TMP', 'TEMP', 'TMPDIR'):
            os.environ[env] = tmp
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=opts.chrome, downloads_path=tmp,
                                         args=['--disable-background-networking'])
            page = browser.new_page(viewport={'width': 1536, 'height': 792}, device_scale_factor=1.25,
                                    offline=True, accept_downloads=True)
            page.set_default_timeout(6000)
            capture = Capture(page, Path(tmp))
            rehearse(capture)
            browser.close()
        capture.render(out)


if __name__ == '__main__':
    main()
