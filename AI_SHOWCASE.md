# What a spreadsheet missed

A coach can count five Top options and two Supports, then discover one name appears in both lists. The first design question for Lastpick Atlas was how to show that overlap without giving the coach another spreadsheet.

Codex helped implement a draft log shared by the browser and Node, a five-role assignment counter and an independent enumeration test. The G3 rehearsal exposes a useful check. Four Bot choices times ten theoretical Top and Support pairs gives 40. Kestrel cannot occupy two positions at once. Removing that pairing leaves 36. The side-by-side view now shows a concrete assignment under each choice and the numerical difference between them.

## Where PyCharm changed the build

**JetBrains PyCharm Community 2024.3.5** ran in command-line mode. Its [inspection profile](.idea/inspectionProfiles/Atlas.xml) checked the Python sheet converter. The first run flagged an unused import. The import was removed, then PyCharm formatted the converter. A later inspection of the capture script flagged the Playwright import under the automatically selected Python environment. Pointing the isolated IDE project at the Python 3.11 interpreter used for browser testing resolved the reference. A long subtitle style definition was split and its output checked for equality.

The bundled PyCharm unittest runner also executed the conversion and browser suites. These exercised CSV-to-JSON conversion, draft constraints, actual file exports, restoring an exported board and a Windows PowerShell encoding case. Independent Node tests check the draft and assignment algorithms. The [evidence excerpt](docs/PYCHARM.txt) records the scope of each check. The final Python inspection still recognizes some product names and FFmpeg terms as spelling suggestions.

Codex was used separately from PyCharm. There was no Air or Junie session. No production match feed or proprietary scrim data went to a model. This case study makes no time-saving estimate or claim about match results.

## Reproducing the IDE review

Open the project in PyCharm, select the Python environment with Playwright, and use the shared profile to inspect the tools folder. For a command-line check, use the IDE's [inspection launcher](https://www.jetbrains.com/help/pycharm/command-line-code-inspector.html) and [formatter](https://www.jetbrains.com/help/pycharm/command-line-formatter.html). On Windows the equivalent commands are below. Substitute the IDE launcher location and run in a working copy. Formatting modifies the named file.

```powershell
pycharm64.exe inspect "$PWD" "$PWD\.idea\inspectionProfiles\Atlas.xml" "$PWD\..\inspection-results" -v2 -d "$PWD\tools"
pycharm64.exe format -allowDefaults "$PWD\tools\prepare.py"
```

Use the README commands for standalone test reproduction. Local IDE caches, machine-specific interpreter paths and the IDE itself are excluded from the repository.
