# Mission Control

A fictional checkout service receives 100 requests per second and can handle only
60. Two seconds in, 80 requests are waiting. Can you clear the queue by second four?

**Start here** · [Player path](docs/README.md#play) · [Contributor path](docs/README.md#build)

## Install once

Install the .NET 10 SDK and Node.js 24.12 or later in the 24.x line with npm.
From the repository root, while online, install the locked dependencies.

```sh
dotnet restore MissionControl.slnx --locked-mode
npm ci --prefix web
```

Repeat these steps after dependency changes. Keep the installed packages and SDK
on this machine. The root npm scripts have no dependencies of their own.

## Play offline

```sh
npm start
```

Wait for the host to start, then open [Mission Control](http://127.0.0.1:5186/).
The command checks TypeScript, builds the Vue client and starts the .NET host
without restoring packages. The screen, fonts and API share one loopback address.
If the port is occupied, stop the previous instance before starting another.

Look for **Checkout overload** and a queue depth of **80** at the end of
second two. Before choosing **Match demand** or **Add capacity**, predict
the queue depth two seconds later. Use **Try again** to compare both decisions
from the same starting point.

Press Ctrl+C in the terminal running the host to stop it.

## Verify the running game

In a second terminal at the repository root, run the smoke checks while the
host is running. They compare the served page with the local build and check
both choices, reset and invalid input.

```sh
npm run smoke
```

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

The same three scenarios run at 1440 × 900 and on two emulated touch screens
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
