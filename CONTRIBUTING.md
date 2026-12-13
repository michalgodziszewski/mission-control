# Contributing to Mission Control

[Install the locked dependencies](README.md#install-once) from the repository root.
Start with a [playthrough](docs/player-handbook.md) and follow a decision in
the [sequence diagram](docs/architecture.md). Work on a branch and open a
pull request targeting `trunk`.

## Run the test suites

Stop the host first so the build can replace its files. After installation
these commands work offline.

```sh
npm test --prefix web
npm run format:check --prefix web
npm run build --prefix web
dotnet test MissionControl.slnx --no-restore
```

The [simulation tests](tests/MissionControl.Domain.Tests/SimulationStateTests.cs)
show how to replay a step from a snapshot. See the [architecture](docs/architecture.md)
for the boundary between simulation, host and screen.

## Web quality checks

Run `npm test --prefix web` for typed ESLint checks (including accessibility and
translation keys), Stylelint and the Vitest coverage gate. Warnings fail lint.
Use `npm run test:unit --prefix web` for the interactive test runner.

V8 measures all production TypeScript and Vue files under `web/src`, including
files that no test imports. The initial baseline was 96.53% statements, 96.94%
branches, 96.15% functions and 98.63% lines. Each metric must stay at or above 95%.

For contributors, run `npm run hooks:install --prefix web` once per clone. This
sets the local Git hooks directory to `.husky`. If you already manage Git hooks,
call `.husky/pre-commit` from your existing hook instead. A web change runs
Prettier, both linters and TypeScript against the staged snapshot of the web app.
Unstaged edits remain untouched. Fix issues and stage the changes again.

## Play through recovery in Chromium

After restoring dependencies, install Chromium once while online. Stop any
running game first. Playwright starts and stops its own host on port 5186.
Run the browser suite separately from other builds. Both Vite and the host
use shared output directories, so overlapping builds can leave the host
without an index page.

```sh
cd web
npx playwright install chromium
npm run test:e2e
```

The same dashboard scenarios run at 1440 × 900 and on two emulated touch screens
(390 × 844 and 360 × 800). The browser rejects external HTTP requests.

| Player action | What to look for |
| --- | --- |
| Match demand, reset, then add capacity | At 100 req/s the queue stays at 80. Reset restores two samples. At 140 req/s the next readings are 40 and 0. |
| Use the keyboard | The skip link focuses the simulation. Escape returns focus from the guide. After a decision, focus moves to Try again. |
| Lose a request | The last valid reading stays visible. Retry sends the same decision to the local host and clears the queue. |

Run `npm run test:e2e -- --project=small-phone` from `web` to isolate the
narrowest screen. A failure triggers one retry with tracing. A flaky pass
still fails the suite. Open the reported archive with
`npx playwright show-trace <path-to-trace.zip>`.

## Exercise for a third capacity

**Design exercise only.** The current host rejects 120 req/s. Use that
rejection as the starting point for a proposed middle option. The service
would gain 20 spare slots per second. It would take four recovery seconds
to empty the queue, while the game gives you only two.

| Second | Incoming | Capacity | Completed | Waiting |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 100 | 60 | 60 | 40 |
| 2 | 100 | 60 | 60 | 80 |
| 3 | 100 | 120 | 120 | 60 |
| 4 | 100 | 120 | 120 | 40 |

### Trace the change

1. **Prove the arithmetic.** Start a [domain test](tests/MissionControl.Domain.Tests/SimulationStateTests.cs)
   from the second-two snapshot. Call `AdvanceOneSecond(100, 120)` twice
   and check both new snapshots and the unchanged original. The domain
   already accepts this input.
2. **Change the contract deliberately.** In the [host tests](tests/MissionControl.Host.Tests/RecoveryTests.cs)
   and [smoke suite](tests/smoke/recovery.test.mjs), move 120 from invalid
   to valid cases. Use 110 for unsupported input. Keep empty and repeated
   query tests. Confirm the new success case fails before updating the
   [endpoint](src/MissionControl.Host/RecoveryEndpoints.cs) and its validation
   message. [RecoveryExperiment](src/MissionControl.Host/RecoveryExperiment.cs)
   already repeats a supplied rate for two seconds.
3. **Carry the choice through Vue.** Extend the `Capacity` union in the
   [client](web/src/core/recovery.ts). Check the new URL and four samples in
   [client tests](web/src/core/recovery.spec.ts). Keep the reset request
   free of query parameters.
4. **Explain the partial recovery.** Add a translated action and explanation
   to [English messages](web/src/locales/en.json) and wire them into
   [RecoveryControls](web/src/features/recovery/RecoveryControls.vue).
   Today every uncleared result uses the 100 req/s explanation. Pass the
   observed rate from [RecoveryScreen](web/src/features/recovery/RecoveryScreen.vue)
   and select the explanation by rate. A player should see why the queue
   shrank even though the deadline was missed.
5. **Play the change.** Extend [component tests](web/src/App.spec.ts) and
   [browser tests](web/tests/e2e/recovery.spec.ts). Check the new label,
   the 60 and 40 readings, the explanation, retry and reset. Confirm all
   three actions fit on a narrow phone and work by keyboard.
6. **Revisit comparisons.** The current overlay pairs exactly two rates.
   Define which pair to compare when three have been played. Update the
   debrief, legend and replay tests to describe that choice.

## Pull request checklist

- [ ] Describe the player-visible effect and the test that catches the old behavior.
- [ ] Run the suites above, then [start the game](README.md#play-offline)
      and [run smoke checks](README.md#verify-the-running-game). Stop the host afterwards.
- [ ] Compare labels, focus and outcomes with the [handbook](docs/player-handbook.md).
- [ ] Recompute the [queue traces](docs/simulation.md) if inputs or timing change.
- [ ] Replay the [API examples](docs/api.md), including rejected input.
      Update the diagram if request flow changes.
- [ ] Check the [index](docs/README.md), relative links and setup commands.
      Update or retire this exercise if its proposed behavior ships.
- [ ] Review the public diff for credentials, private paths and unrelated files.
      Include the checks run and any remaining gaps in the pull request.

## Extend Incident 02

Start with a trace like the [two site examples](docs/incident-02.md).
Write down the opening evidence, the decision tick and each expected queue.
Add the trace to [scenario tests](tests/MissionControl.Domain.Tests/CheckoutIncidentTests.cs)
and check conservation after every step. Keep stable node IDs across frames.
Exercise allocation changes in the [routing tests](tests/MissionControl.Domain.Tests/CheckoutNetworkTests.cs).

Assign a new version to changes that alter an existing replay. Keep the old examples
reproducible. If several queues can grow together, define how to diagnose
that case before adding the site. The current rule expects exactly one
constrained tier at handover. Update the [API examples](docs/api.md#incident-02),
client validation, translated labels and [browser tests](web/tests/e2e/incident.spec.ts)
together. Verify the second site can be solved from its readings without
relying on a site name or color.
