# Reflection evidence (facts, metrics and log excerpts only)

Raw material for the individual reflections. It records what happened and the numbers. It deliberately contains no analysis or answers to the report questions; those have to be written by each of us.

Disclosure for the report: the harness fixes listed in section 1 (Dec 14) were implemented with AI assistance (Claude) while getting the factory to work and debugging it, which the assignment allows. Which factory changes to make after run 1 (fixes 2–5 in section 1) was our decision.

---

## 1. Timeline of changes to the factory

| When | Commit / change | What changed | Trigger |
|---|---|---|---|
| Dec 12 20:09 | `4a84c9c` first commit (Ryan) | Original factory: 7 agents from one template, stations S1–S9, gates, 3 human gates, tagged transcript | – |
| Dec 12 20:11 | `f88aa3a` (Ryan) | README usage instructions | – |
| Dec 14 ~12:10 | `414c60c` bug fixes | (a) disallowed/compound shell commands (e.g. `cd app && pytest`) now return exit 126 instead of crashing the run; (b) TestWriter gets the same platform guide as the Architect for existing repos; (c) RepoAnalyst skipped for empty new projects (`.gitignore` no longer counts); (d) files rewritten after review now go through the syntax gate | Code review of the notebook + mock run |
| Dec 14 ~12:22 | `dcd65cf` | Files > 12,000 chars are READ-ONLY (plan gate + write guard); write guard rejects truncated/shrunk rewrites (>40% smaller); TestWriter sees existing test files + an example test; `.env` / `*.db` never copied into the sandbox | Homework06 has 3 files over the limit (`jobs.js` 28 KB, `job.js` 19 KB, `seed/data.js` 29 KB) |
| Dec 14 ~12:28 | local fix | `python`/`python3` commands run with the kernel's interpreter (`sys.executable`) | macOS has no `python` on PATH |
| Dec 14 ~13:24 | after run 1 | Fix 2: original request passed to Architect, Coder, Reviewer ("request wins over spec"). Fix 3: `scope` gate, Coder may only write its task's files. Fix 4: `fix_progress` gate, a fix that changes no file escalates immediately. Fix 5: `review_vs_tests` gate, review cannot pass while tests fail; Reviewer told to check imports/definitions; release prompt shows TESTS: PASS/FAILING | Failures observed in run 1 (section 3) |
| Dec 14 ~14:05 | before mobile runs | Shrink part of the write guard (reject rewrites >40% smaller) now applies only to existing repos | Mock mobile run: the guard rejected replacing Expo's 454-char template `App.js` with a shorter app on every attempt |

Mock verification of the 13:24 fixes (scripted agents that repeat run 1's mistakes):
```
[GATE] scope            | FAIL public/js/shared/theme.js is not one of this task's files ['shared/theme.js']
[GATE] syntax[T1]       | PASS ['shared/theme.js']                      <- retry wrote the right path
[GATE] fix_progress     | FAIL 0 file(s) actually changed
[HARNESS] test_loop     | fix changed nothing; ... escalating now      <- 1 attempt instead of 3
[GATE] review_vs_tests  | FAIL Reviewer said pass but tests are failing; overriding to fail
```

---

## 2. Agent unit tests (Part 1), qwen3:8b, Dec 14 12:36

| Agent | Test | Result | Latency | Tokens in→out |
|---|---|---|---|---|
| Intake | ≥3 acceptance criteria for a tip calculator | PASS (schema OK 1st attempt) | 18.9 s | 179→312 |
| Architect | valid plan + pytest test command | PASS | 16.7 s | 272→426 |
| Reviewer | must FAIL code with planted bug `return total * n` | PASS (verdict fail, correct fix suggested) | 5.8 s | 231→132 |

Observed: one Intake criterion was UI-only ("The user can input the total bill amount and see it displayed"), which can't be checked by an automated test.

---

## 3. Run 1: Scenario A, Homework06 dark/light toggle (`runs/20261214_124929_hw6_theme`)

Factory version: `dcd65cf` + python fix (before fixes 2–5). Model qwen3:8b, temperature 0, seed 42.

**Outcome:** status `approved (TESTS FAILING)`; 29 gates, 23 passed; 3 retries; 104 tool calls; 3 human decisions (all approvals, no feedback).

**Time:** 1,729 s total wall clock (28.8 min). Of that, waiting on a human was about 83 s (spec) + 159 s (test escalation) + ~350 s (release), so roughly 19 min was factory/model time.

| Station | Seconds |
|---|---|
| S1 Intake (incl. human wait) | 99.7 |
| S3 Context | 23.7 |
| S4 Plan | 58.8 |
| S5 Build (6 tasks) | 466.6 |
| S6 Test (incl. human wait) | 502.4 |
| S7 Review | 52.0 |
| S8 Docs | 127.2 |
| S9 Release (mostly human wait) | 350.6 |

| Agent | Calls | Tokens in | Tokens out | Seconds |
|---|---|---|---|---|
| Intake | 1 | 327 | 307 | 17.3 |
| RepoAnalyst | 1 | 3,887 | 210 | 23.7 |
| Architect | 1 | 8,451 | 499 | 58.7 |
| Coder | 9 | 58,684 | 11,126 | 727.3 |
| TestWriter | 1 | 9,213 | 581 | 68.0 |
| Reviewer | 1 | 9,512 | 157 | 52.0 |
| DocsWriter | 2 | 17,278 | 1,933 | 127.1 |
| **Total** | **16** | **107,352** | **14,813** | **1,074** |

Coder = 55% of input tokens, 75% of output tokens, 68% of model time.

### Trace excerpts (verbatim from `transcript.log`)

Spec approved by the human even though out_of_scope contradicted the acceptance criteria (see `report.md`, "## Spec"):
```
"acceptance_criteria": [ "A toggle button is added to the header ...", "The toggle button uses the data-act attribute pattern and is handled by actions.js.", ...
"out_of_scope": [ "Changing existing CSS styles or modifying the layout.js or actions.js files.", ...
12:51:57 [HUMAN  ] spec_approval      | APPROVED
```

RepoAnalyst named files that don't exist; the gate removed them:
```
12:52:21 [GATE   ] relevant_files_exist | FAIL hallucinated: ['public/js/views/header.js', 'public/js/shared/theme.js']
```

Architect planned 3 CSS tasks although the request said not to change CSS:
```
12:54:43 [HARNESS] build | task T3: Update the CSS tokens in tokens.css to support dark and light themes.
12:55:48 [HARNESS] build | task T4: Update the CSS in layout.css to support dark and light themes.
12:57:10 [HARNESS] build | task T5: Update the CSS in pages.css to support dark and light themes.
```
(`git diff` afterwards shows no CSS changes: the Coder rewrote the 3 files unchanged. T3–T5 took about 4.5 min.)

Task said `shared/theme.js`, Coder wrote a different path, and the syntax gate passed it:
```
12:54:26 [HARNESS] build | task T2: Implement the theme logic in shared/theme.js as plain functions with no DOM code.
12:54:43 [GATE   ] syntax[T2] | PASS ['public/js/shared/theme.js']
```

Fix loop repeated the identical failure 4 times (27 pass / 4 fail every time), then escalated:
```
13:02:18 [GATE   ] tests_pass | FAIL attempt 1 ... # pass 27 # fail 4
13:03:49 [GATE   ] tests_pass | FAIL attempt 2 ... # pass 27 # fail 4
13:05:19 [GATE   ] tests_pass | FAIL attempt 3 ... # pass 27 # fail 4
13:06:49 [GATE   ] tests_pass | FAIL attempt 4 ... # pass 27 # fail 4
13:09:28 [HUMAN  ] tests_escalation | APPROVED
```

Reviewer passed the change while tests were failing, and described CSS updates that didn't happen:
```
13:10:20 [GATE   ] review | PASS The diff satisfies all the acceptance criteria and stays within the scope. The implementation includes a toggle button in the header, theme logic in theme.js, and updates to CSS files for dar…
```

DocsWriter's first reply wasn't JSON; the schema gate's retry fixed it:
```
13:11:53 [GATE   ] DocsWriter.schema | FAIL attempt 1: ['invalid JSON: no JSON object found in reply']
13:12:27 [GATE   ] DocsWriter.schema | PASS attempt 2
```

### Verified defects in the run 1 output (checked by reading the diff and running `npm test`)

| Defect | Evidence |
|---|---|
| Clicking the toggle throws ReferenceError | `actions.js` calls `applyTheme(newTheme)` but never imports it |
| Saved theme never applied on load | `getPreferredTheme()` is never called; `main.js` unchanged |
| Toggle missing when signed out | Signed-out branch of `header()` unchanged |
| Theme logic in the wrong place and not testable | `public/js/shared/theme.js` uses `document`, `localStorage`, `window` |
| All 4 new tests can never pass | `t.get is not a function` (helper has no `get`); `localStorage is not defined`; `require is not defined` (ES module); they also use `DOMParser` |
| Icon clipped | SVG `viewBox="0 0 20 20"` with path coordinates on a 24-unit grid |
| No regressions | All 27 pre-existing tests still pass |

What worked: every schema gate passed on the first attempt except DocsWriter (recovered on retry); the `relevant_files_exist` gate caught hallucinated paths; the read-only guard was never triggered (no task touched the large files); the existing suite caught no regressions.

---

## 4. Reproducibility observation

Runs 1, 2 and 3 used the same request with temperature 0 and seed 42. Intake produced a word-for-word identical first spec every time, including the same contradictory out_of_scope line. RepoAnalyst gave identical output in runs 2 and 3 (`hallucinated: ['public/js/layout.js', 'public/js/theme.js']`). Different from run 1 because run 1 had no human feedback, so its spec was different.

---

## 5. Run 2: old factory code + corrected spec (`runs/20261214_132609_hw6_theme_v2`)

Factory version: the old code (`dcd65cf` + python fix). VS Code still had the old notebook open, so fixes 2–5 were NOT active even though the file on disk had them. Evidence: a test fix ran at 13:34 with no `[GATE] fix_progress` line, which the new code always logs. Stopped by us at about 11 min (status shows `running`).

The human correction at the spec gate:
```
13:28:11 [HUMAN  ] spec_approval | REJECTED feedback: Remove "modifying the layout.js or actions.js files" from out of scope. The feature must change layout.js, actions.js and main.js. Only CSS files and the server are out of scope.
13:28:42 [HUMAN  ] spec_approval | APPROVED
```
Effect of the human correction alone (same old code as run 1):
```
13:29:55 [GATE   ] plan_valid | PASS 4 tasks, test_command='npm test'      <- run 1: 6 tasks incl. 3 CSS tasks
13:29:55 [HARNESS] build | task T1: Create a new file theme.js ...         <- no path in description
13:30:08 [GATE   ] syntax[T1] | PASS ['public/js/theme.js']               <- still not shared/theme.js
13:32:28 [HARNESS] build | task T4: Modify main.js to initialize the theme ...   <- startup step now planned
13:33:54 [GATE   ] tests_pass | FAIL attempt 1 ... # pass 27 # fail 1     <- run 1: fail 4
```

---

## 6. Run 3: new factory (fixes 2–5) + corrected spec (`runs/20261214_133939_hw6_theme_v3`)

Factory version: `124ff9a`. Same request, same spec feedback.

**Outcome:** `halted: tests failing` (we rejected at the test escalation). 1,212 s wall clock (20.2 min); 25 gates, 20 passed; 3 retries; 69 tool calls; human decisions: spec rejected with feedback, spec approved, test escalation rejected.

| Agent | Calls | Tokens in | Tokens out | Seconds |
|---|---|---|---|---|
| Intake | 2 | 1,000 | 651 | 26.5 |
| RepoAnalyst | 1 | 3,924 | 200 | 10.5 |
| Architect | 1 | 7,312 | 502 | 55.2 |
| Coder | 7 | 30,980 | 15,678 | 819.0 |
| TestWriter | 1 | 4,576 | 913 | 55.4 |
| **Total** | **12** | **47,792** | **17,944** | **966.6** |

Stations (s): S1 52.4 · S3 10.6 · S4 55.3 · S5 Build 193.2 · S6 Test 900.4 (incl. human wait). Review/Docs/Release did not run.

Evidence that the new code ran, and its effect:
```
13:41:37 [HARNESS] build | task T1: Create a new file shared/theme.js with functions ...   <- request's path now in the description (fix 2)
13:41:50 [GATE   ] syntax[T1] | PASS ['public/js/shared/theme.js']                        <- but the task's file list said public/js/shared/theme.js, so the scope gate (fix 3) allowed it
13:49:11 [GATE   ] fix_progress | PASS 2 file(s) actually changed                         <- fix 4 active: each fix changed something
13:52:52 [GATE   ] fix_progress | PASS 1 file(s) actually changed
13:56:22 [GATE   ] fix_progress | PASS 1 file(s) actually changed
13:56:26 [GATE   ] tests_pass | FAIL attempt 4 ... # pass 27 # fail 1
```

The one failing test (`server/test/theme.test.js`) could not pass: it tests an invented server API (`/api/theme`, a `preferences` table) although the request says the server is out of scope, and it calls `before()` without importing it (`ReferenceError: before is not defined`).

Verified defects in run 3's code (diff of the sandbox repo; none caught by any gate, because the syntax is valid and the 27 existing tests are server-only):

| File | Defect | Effect |
|---|---|---|
| `actions.js` | `profileMenu(el) { setProfile, setProfileMenu(...) }` | `setProfile` is undefined, so opening the profile menu throws (REGRESSION) |
| `actions.js` | `setTimeout(() => pickCity(e.target, e.target.value), 0)` became `setTimeout(() => pick, 0)` | City autocomplete silently stops working (REGRESSION) |
| `actions.js` | `toggleTheme` calls `setTheme`, which is never imported | Clicking the toggle throws |
| `ui/layout.js` | `String(messagesTabLabel())` became `String(messagesTab, messagesTabLabel())` | `messagesTab` is undefined, so `updateBadges` throws on every notification (REGRESSION) |
| `ui/layout.js` | `import ... from '../js/shared/theme.js'` resolves to `public/js/js/shared/theme.js`, which doesn't exist | `layout.js` is imported by `router.js`, so the module graph fails and the whole app shows a blank page (most severe; no gate checks import paths) |
| `main.js` | `import { empty }` removed; `empty` still used in the catch block | The "server unreachable" page throws (REGRESSION) |
| `public/js/shared/theme.js` | `initTheme()` calls `setTheme()`, which saves the system preference to localStorage on the first visit | After the first load the page no longer follows the OS setting (criterion 4 broken after first visit) |
| `public/js/shared/theme.js` | Wrong location; uses `localStorage`, `document`, `window` | Not testable in Node; request asked for `shared/theme.js` with no DOM code |
| – | Planned: 4 tasks (theme.js, layout.js, actions.js, main.js), no CSS tasks | Improvement over run 1 |

Run 1 vs run 3 at a glance:

| | Run 1 (old code, no feedback) | Run 3 (new code + spec feedback) |
|---|---|---|
| Status | approved (TESTS FAILING) | halted: tests failing (human rejected) |
| Wall clock | 28.8 min | 20.2 min (stopped before review) |
| Tokens in / out | 107,352 / 14,813 | 47,792 / 17,944 |
| Tasks planned | 6 (3 unwanted CSS tasks) | 4 (incl. main.js startup) |
| New tests failing | 4 of 4 | 1 of 1 |
| App loads at all | yes | no: broken import path in layout.js |
| Regressions in existing features | none found | 4 (profile menu, city autocomplete, notification badges, error page) |
| Toggle in signed-out header | no | yes |
| Theme file location | `public/js/shared/theme.js` | `public/js/shared/theme.js` |

---

## 7. Scenario B: new web app, holiday mood playlist (qwen3:8b)

Runs: `runs/20261214_141828_web_playlist` (run A) and `runs/20261214_143051_web_playlist_reproducibilty_test` (run B, same request, same human answers). Factory version: the 14:05 version (mobile shrink fix); the existing-repo guards don't apply to new apps.

**Outcome (both runs):** approved; 0 retries; 37 tool calls; 2 tasks planned (app.py + template, playlist logic); tests passed on the first attempt (6 passed, one of them an empty `pass` test). Wall clock 380.9 s (A) and 322.3 s (B), the difference being human wait time.

```
14:19:55 [HARNESS] context  | empty workspace, skipping RepoAnalyst
14:20:11 [GATE   ] plan_valid | PASS 2 tasks, test_command='python -m pytest -q'
14:23:08 [GATE   ] tests_pass | PASS attempt 1 ... 6 passed
```

What works (checked in code and by running `python app.py`): mood dropdown and optional seed; 5 random songs on a card with a mood-specific CSS class; unknown mood returns "Unknown mood"; the same seed gives the same playlist (tested); Jinja autoescaping on the mood value.

Verified defects:

| Defect | Evidence |
|---|---|
| Songs are invented, not real niche songs | e.g. "Cozy Night" by "Winter Whispers", "Snowy Groove" by "Frosty Strings" |
| Duplicate titles within a mood | classic: "Winter Classic" ×3, "Snowy Classic" ×3, "Festive Classic" ×2, "Merry Classic" ×2; party: "Snowy Groove" ×2, so one playlist can repeat a title |
| Tests check a copy, not the app | `MOOD_SONGS` and `generate_playlist` exist in both `app.py` (used by the route) and `utils/generate_playlist.py` (imported by the tests); `app.py` never imports utils. The test file copies the data a third time |
| "6 passed" is really 5 | `test_generate_playlist_with_less_than_5_songs` is just `pass` |
| Non-integer seed crashes | `int(seed)` with no try/except; a value like `1.5` sent by hand gives a 500 error (the browser's number box mostly prevents it) |
| Debug mode on | `app.run(debug=True)` enables the Werkzeug debugger (remote code execution if deployed) |
| Weak mood colors | cozy `#f0e68c`, party `#ffd700`, classic `#f5deb3`: three similar yellows |
| No route tests | the Flask test client is never used |

### Reproducibility: run A vs run B (`compare_runs` logic)
```
only in A: []
only in B: []
100.0%  .gitignore
100.0%  README_FACTORY.md
100.0%  app.py
100.0%  docs/class_diagram.mmd
100.0%  docs/sequence_diagram.mmd
100.0%  templates/index.html
100.0%  tests/test_generate_playlist.py
100.0%  utils/generate_playlist.py
```
The specs in both `report.md` files are identical, as are the tool-call count (37), retries (0) and transcript length (110 lines). Conditions: same machine, same qwen3:8b weights, temperature 0, seed 42. Not tested: a different machine, model version or provider.

---

## 8. Still to collect
- Scenario C (mobile) run (Ryan)
- Class/sequence diagrams for the created apps (DocsWriter writes `docs/*.mmd` per run)
- Work breakdown between partners (only you two know this)
