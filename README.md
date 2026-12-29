# Lastpick Atlas

**A pre-match Fearless draft planner for League of Legends coaching staff.** Rehearse both sides of a best of five, see which prior draft removed a pick, and compare two choices before committing either.

![Game 3 in the offline draft room](docs/screens/01-draft.png)

## Try it in 60 seconds

Extract the whole source archive and open **index.html** in a recent desktop Chrome or Edge browser with JavaScript enabled. There is no build, account, network request, API key or install step for the board. For local HTTP, run `python -m http.server 8080 --bind 127.0.0.1` in this folder and open [localhost](http://127.0.0.1:8080/).

1. Choose **Open → Game 3** for a clean rehearsal. Northstar is about to pick. Open **20 Fearless locks** and choose Rush to trace its game-one pick. Close the dialog and toggle the locks off.
2. Click **Kestrel**. Compare with **Onyx**. The two choices leave 20 and 8 full role assignments respectively. Pick Kestrel, then click **Undo**. Northstar returns to 36.
3. Choose **Open → Game 5**. Open **Series review** to see the pool shrink from 75 to 35 before the first ban. Return to **Draft room**. Filter **Support**, choose **Nimbus** and set the comparison to **Gossamer**. Try Nimbus. Now let Redwood pick Gossamer. Its two assignments return.
4. Select **Full lineups** to inspect examples. **Export** saves a JSON file. **Open → Import JSON** restores one. Export before switching boards. Only the latest state is cached locally where browser storage works. Clear site data to remove it.
5. **Open → New series** keeps the current roster and clears the log. Choose who drafts first. Play 20 turns, advance and choose the first team again. Undo on an empty game reopens the prior draft. Stop at any time, up to five games.

A blue or orange dot means the corresponding team has practiced that option. Open an available name to edit its comfort flags. Bars count unused options per role, including flex overlaps. Each full lineup must assign five different names, keep all current picks and fill open roles from that team's comfort pool. Role swaps count separately. Future opponent decisions are unknown and the teams are evaluated independently. Zero can mean a practice gap. A new off-pool pick may unlock more choices.

[Method, worked examples and limits](docs/METHOD.md) · [Rehearsal script](docs/DEMO.md) · [JetBrains workflow](AI_SHOWCASE.md) · [Data and directory conventions](docs/PROVENANCE.md)

## CLI and sheet import

Use Node.js 20 or newer. No npm packages are needed. The CLI and the browser share the rules and counting modules.

```sh
node cli.js data/g3.json
node cli.js data/g3.json --play Kestrel --undo --play Onyx
node cli.js data/g5.json --play Nimbus --play Gossamer
node cli.js data/g5.json --play Nimbus --json > trial.json
node cli.js trial.json --undo
node cli.js --help
```

The CLI reads one JSON path or `-` for stdin. Operations run left to right. `--next 0` or `--next 1` starts the next game after turn 20. Use a fresh output path when redirecting. Errors go to stderr with nonzero exit status.

To convert your own sheet, copy [pool.csv](data/pool.csv) and either [scenario](data/g3-plan.json) into a private directory. For a clean start, use the short plan below and supply an accurate source. Replace the two team labels and set the first team to index 0 or 1.

```json
{
  "source": "Private rehearsal sheet, fictional example",
  "teams": ["Northstar", "Redwood"],
  "games": [{"first": 0, "actions": []}]
}
```

Run from the repo root with Python 3.10+ and Node.js on PATH. Use a new destination. Import the result using **Open**.

```sh
python tools/prepare.py data/pool.csv data/g3-plan.json rehearsal.json
node cli.js rehearsal.json
```

## Reproduce the checks

```sh
node --test tests/engine.test.js tests/routes.test.js
python -B tests/prepare_test.py
```

Optional browser checks and capture require Python Playwright. On the tested machine, Playwright 1.64.1 used an existing Chrome executable. Use your own executable path with `--chrome` or set `CHROME_PATH`. Without an override Playwright expects its managed Chromium. The video script also needs FFmpeg with libass and libx264.

```sh
python -m pip install playwright
python -m playwright install chromium
python -B tests/browser_test.py
python -B tools/record_demo.py recording
```

Tested on Windows with Node 24.21.0, Python 3.11.9 and Chrome 159. The mobile screenshots use desktop viewport emulation. No physical mobile or competition infrastructure testing is claimed.

## Scope and license

All 75 aliases, team labels, practice flags and action logs in this build are synthetic. No GRID, Riot client, player history, official art, game footage, external fonts or paid services are required. The app simulates the global shared-lock version of Fearless Draft. Map side, individual proficiency, timers, optional skips, tournament exceptions, match scores and live recommendations are outside its scope.

Original project code, graphics and example data are supplied under the [MIT License](LICENSE). The license does not grant rights to third-party names or user-imported records. This is an independent coaching prototype with no affiliation or endorsement by Riot Games, Cloud9 or JetBrains.
