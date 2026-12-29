# Lastpick Atlas · Director's sheet

Record the actual desktop web app in English. Start in a fresh browser context. Keep the entire draft area visible. The included script captures a real local session with a cursor ring, adjusts the holds for readability and renders 84.56 seconds of open-captioned footage. No recorded speech, soundtrack, game clips or third-party branding are needed.

| Time | On screen | Suggested voiceover |
|---|---|---|
| 00–09 | Open the draft room on Game 3 and point to Synthetic data. | Two picks look safe. Which one leaves room for a surprise ban? We're rehearsing with fictional teams and 75 original aliases. |
| 09–20 | Open the lock list and click Rush. Close the dialog, then toggle locks off. | Twenty picks have already disappeared for both teams. Rush was taken in the opener. A regular ban would already have expired. |
| 20–25 | Point at Support and select Kestrel. | Northstar has five Top options and two Supports. One is the same pick. |
| 25–36 | Compare Kestrel with Onyx and commit Kestrel. | Each full lineup needs five distinct names. Kestrel can cover either role and leaves 20 assignments. Onyx leaves eight. That's twelve fewer ways to finish. |
| 36–45 | Undo, open the Game 5 sample and select Series review. | Undo lets us test another response. Now see what made it through four games. |
| 45–55 | Review the pool bars, return to Draft room and filter Support. | Only 35 names remained before the first ban. Northstar has no practiced Supports left. Redwood still has one. |
| 55–63 | Choose Nimbus, compare with Gossamer and commit Nimbus. | Both stretch picks reopen four assignments for us. Only Nimbus takes away their last prepared Support. |
| 63–73 | Choose Support again. Let Redwood answer with Gossamer. | Zero prepared finishes can change fast. Gossamer is outside Redwood's comfort pool, but committing it gives them two assignments again. That's the reply to practice. |
| 73–85 | Open Full lineups. Close, export JSON and finish on the board. | We count each team independently. These are options, with no win prediction. Export this rehearsal for the next coaching session. |

## Capture again

```sh
python -B tools/record_demo.py recording
```

The destination must be new. If needed add `--chrome "PATH_TO_CHROME"`. See [README](../README.md) for optional dependencies. The script checks comparison text, the resulting counts and the actual exported JSON. It writes an H.264 MP4 and the English SRT. The subtitles are already visible in the MP4. The SRT can be used to edit timing. Keep the final public YouTube cut below three minutes. Check legibility at mobile size and verify the public URL from a signed-out browser. No public upload occurs during capture.

![Comparing a first-phase pick](screens/02-compare.png)

![Tracking four games of prior locks](screens/03-review.png)

![Two options for the last prepared Support](screens/04-game5.png)
