# Which pick keeps the most roles open?

Use Lastpick Atlas before a series to compare two choices from the same turn. A **route** assigns five distinct names to Top, Jungle, Mid, Bot and Support. Every current pick must fit a listed role. Unfilled slots draw from the team's remaining comfort pool. Swapping two flexible picks between roles counts as a second route.

## Two rehearsals

The [pool](../data/pool.csv), teams, actions, role tags and comfort flags are original simulations. No player records, match telemetry or GRID data enter these counts. Both snapshots stop after ten actions, with Northstar picking next.

| Rehearsal | Northstar routes | Redwood routes |
|---|---:|---:|
| Game 3, 20 prior picks locked | 36 | 91 |
| Northstar picks Kestrel | 20 | 91 |
| Northstar picks Onyx instead | 8 | 91 |
| Game 5, 40 prior picks locked | 0 | 2 |
| Northstar picks Nimbus | 4 | 0 |
| Northstar picks Gossamer instead | 4 | 2 |
| Northstar picks Nimbus, then Redwood answers with Gossamer | 4 | 2 |

**Game 3.** Flux and Opal already cover Jungle and Mid. The open comfort counts show five Top options, two Support and four Bot. Kestrel appears in both Top and Support, so subtract one impossible pairing. That gives (5 × 2 − 1) × 4 = 36. Picking Kestrel leaves four partners at Top or one at Support, each with four Bot choices. Onyx fixes Top and leaves only two Support choices. Kestrel preserves 12 more assignments.

**Game 5.** Northstar has no comfortable Support left. Committing either unfamiliar Support opens four routes through two Top and two Mid choices. Nimbus also removes Redwood's only comfortable Support. Rehearse the reply before relying on that denial. Redwood can commit Gossamer outside its comfort list and restore two routes.

Run each line independently from the repository root.

```sh
node cli.js data/g3.json
node cli.js data/g3.json --play Kestrel
node cli.js data/g3.json --play Onyx
node cli.js data/g5.json
node cli.js data/g5.json --play Nimbus
node cli.js data/g5.json --play Gossamer
node cli.js data/g5.json --play Nimbus --play Gossamer
```

## Rules and calculation

The [engine](../engine.js) replays each game's first team and ordered actions. It follows the [First Stand snake draft, Figure 2](https://cmsassets.rgpub.io/sanity/files/dsfx7636/news/1696c93dc7040eba9f6194668d3402dcb8b74dca.pdf?accountingTag=lol_esports#page=49), with first pick independent of map color under [2026 First Selection](https://lolesports.com/en-US/lolesports/news/season-start-2026-lol-esports). Under [global Fearless rules](https://lolesports.com/en-US/news/lol-esports-in-2025), both teams lose access to every prior pick. Ordinary bans reset each game. The planner rejects duplicate or locked names and omits timers, officiating and series scores.

The [solver](../routes.js) uses a five-bit mask for occupied roles. Start with one empty assignment. Process mandatory picks first, then unused comfort options. Each name fills one eligible free role or, if optional, can be skipped. Visiting masks in descending order prevents double use. The full mask yields the count. For N candidates and R roles, counting takes O(N × R × 2^R) time and O(2^R) counters, just 32 here.

Each team is evaluated independently. Both examples may need the same available pick. Future bans, player proficiency, synergy and opponent responses remain unknown. Treat zero as a reason to check assumptions or rehearse an unfamiliar pick. Route counts measure flexibility and carry no win probability.
