# Sources and repository hygiene

## Data ledger

| Files | Origin and use |
|---|---|
| [pool.csv](../data/pool.csv) | 75 invented aliases written for this demo. Each of the five primary roles has 15 entries. Some entries have a second role. Both comfort flags are hand-set scenario assumptions. |
| [g3-plan.json](../data/g3-plan.json), [g5-plan.json](../data/g5-plan.json) | Fictional Northstar and Redwood scenarios. Both contain an ordered log through turn 10 of the target game. No statistics, player identifiers or match observations were collected. |
| g3.json, g5.json | The practice sheet combined with each plan using [prepare.py](../tools/prepare.py) and validated by the Node CLI. |
| sample.js, late.js | Classic script copies of the compiled G3 board and the G5 plan. G5 uses the same pool. Both can load directly from disk. Browser tests compare the exports with the JSON fixtures. |
| tests/ | Synthetic names, rosters and drafted sequences built in test code, including an additional hypothetical G5 ending. |
| [art.js](../art.js), [mark.svg](../mark.svg), style.css | Original SVG symbols, name-derived geometric masks, team marks, product mark and CSS charts. Text uses installed system fonts. Screenshots show the actual board. |
| Open → Import JSON | User-supplied data stays in the browser. The source field is a label, not an independently verified license. Exported actions and comfort edits belong to that local rehearsal. |

No real roster, official asset, match data, third-party logo or third-party music is included. Rule references are [global lockouts](https://lolesports.com/en-US/news/lol-esports-in-2025), [draft order](https://cmsassets.rgpub.io/sanity/files/dsfx7636/news/1696c93dc7040eba9f6194668d3402dcb8b74dca.pdf?accountingTag=lol_esports#page=49) and [First Selection](https://lolesports.com/en-US/lolesports/news/season-start-2026-lol-esports). See the [category requirements](https://cloud9.devpost.com/details/submission-specifics) and [official rules](https://cloud9.devpost.com/rules).

Before public distribution, check the [Riot general policies](https://developer.riotgames.com/policies/general) and [League registration policy](https://developer.riotgames.com/docs/lol#registration), including product registration, review of changes and the visible notice. The UI includes the requested notice. No registration, approval or exemption is represented. Use only data you have permission to process and release.

## File contract

- UTF-8 CSV header `name,roles,team_a,team_b`. One row per name, 60–250 rows. Separate multiple roles with a vertical bar. Use Top, Jungle, Mid, Bot or Support. Use 1 for prepared, 0 otherwise. Avoid empty cells and repeated roles.
- The JSON plan contains exactly `source`, `teams` and `games`. Use a printable source line of 1–500 characters, two distinct team names, and one through five games. Names are 1–40 characters with letters or numbers. Spaces, combining marks, periods, apostrophes and hyphens are allowed. Case and NFKC equivalents collide. Actions must use exact spelling.
- A game contains `first` (0 or 1) and `actions` (ordered names). All games before the last must have 20 actions. The engine infers pick or ban and team from turn order. A board adds `version` equal to 1 and `pool` containing objects with `name`, `roles` and a pair of booleans in `comfort`.
- Web imports accept UTF-8 JSON or UTF-16LE with a BOM, up to 1 MiB. File imports are validated before replacement. Keep sensitive practice sheets off public hosts.
- For a local build, `python tools/prepare.py data/pool.csv data/g3-plan.json fresh.json --embed fresh.js` writes two new files. The two writes are separate. A disk error on the second can leave the first in place. Import boards as JSON. Only ship reviewed first-party scripts.

## JetBrains project files

The event encourages project evidence. It does not require all three directories. The root [ignore list](../.gitignore) uses a narrow allowlist.

| Directory | This build | Before sharing a future change |
|---|---|---|
| `.idea/` | Tracks the actual [Atlas inspection profile](../.idea/inspectionProfiles/Atlas.xml). The per-machine SDK, module, workspace and caches stay local. | Review the diff for absolute paths, run arguments, data sources, personal settings and secrets. Open the project with your own Python interpreter. |
| `.junie/` | Not used, ignored and absent. | Only add genuinely used, reviewed project guidance if Junie joins the workflow. Exclude chats, credentials and state. |
| `.air/` | Not used, ignored and absent. | Only allowlist reviewed, portable project settings if Air is used. Do not publish account state, prompts, local worktrees or session logs. |

A public mirror should start at this folder with the plain-text MIT LICENSE at its root. Check the host's license detection and anonymous access. Keep the private delivery checklist, machine logs, third-party tools and any future real coaching data outside the repository.
