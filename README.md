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
from the same starting point. Play both rates to unlock the comparison.
Select an **Incident log** entry to inspect a second, or use **Replay**
to watch a finished run without changing the outcome.

Open **Incident 02** to investigate two sites with the same queue depth.
[Inspect the service map](docs/incident-02.md) and decide where to intervene.
Switching incidents clears the current comparison.

Press Ctrl+C in the terminal running the host to stop it.

## Verify the running game

In a second terminal at the repository root, run the smoke checks while the
host is running. They compare the served page with the local build and check
both recovery rates, reset, invalid input and four site/action combinations.

```sh
npm run smoke
```

## Explore the game

| I want to… | Start here |
| --- | --- |
| Compare decisions without spoilers | [Player handbook](docs/player-handbook.md) |
| Account for every request | [Simulation walkthrough](docs/simulation.md) |
| Follow a click into C# | [Architecture and sequence diagram](docs/architecture.md) |
| Query the local host | [API reference](docs/api.md) |
| Test a change or extend the experiment | [Contributing](CONTRIBUTING.md) |
