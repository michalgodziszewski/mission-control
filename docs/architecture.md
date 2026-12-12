# Simulation architecture

## Implemented boundary

A step consumes a snapshot and returns a new one. The caller decides when to advance.
If a player pauses for a minute, no steps run and no simulated time elapses. Keeping
the old snapshot lets a caller repeat the step without resetting shared state.

Arrows point from each project to its dependency.

```text
MissionControl.Host.Tests ──▶ MissionControl.Host ──▶ MissionControl.Domain
MissionControl.Domain.Tests ───────────────────────▶ MissionControl.Domain
```

[SimulationState](../src/MissionControl.Domain/SimulationState.cs) is an immutable
value containing elapsed seconds, requests still waiting and completions in the last
second. The library has no package dependencies, wall clock, background loop or
external I/O. Tests exercise it directly.

## Local recovery API

From the repository root, run these commands with the .NET 10 SDK.

```sh
dotnet restore MissionControl.slnx --locked-mode
dotnet run --project src/MissionControl.Host --no-restore
```

Open [the initial samples](http://127.0.0.1:5186/api/recovery). The ASP.NET Core
host listens on IPv4 loopback. Stop it with Ctrl+C. Each GET starts from a fresh
snapshot, feeds the scenario inputs to the domain and returns a JSON array in time
order. Requests share no session or mutable state.

| GET path | Seconds returned | Waiting requests at each step |
|---|---|---|
| `/api/recovery` | 1–2 | 40, 80 |
| `/api/recovery?capacity=100` | 1–4 | 40, 80, 80, 80 |
| `/api/recovery?capacity=140` | 1–4 | 40, 80, 40, 0 |

Each sample describes one simulated second. The first sample looks like this.

```json
{"second":1,"arrivals":100,"capacity":60,"completed":60,"waiting":40}
```

The optional capacity applies to seconds 3 and 4. An empty, repeated or unsupported
capacity returns HTTP 400 with a message in `errors.capacity`. The client can retry by
requesting the initial samples again. Run `dotnet test MissionControl.slnx --no-restore`
after restore to exercise both the domain and HTTP contract.

## Why recovery takes time

Each call to `AdvanceOneSecond(arrivals, capacity)` admits new requests before processing
the queue. Capacity is the maximum number of requests that can finish in this second.
Unused capacity expires. The parameterless call supplies zero for both inputs.

| Second | Arrivals | Capacity | Completed | Waiting at end |
|---|---|---|---|---|
| 1 | 100 | 60 | 60 | 40 |
| 2 | 100 | 60 | 60 | 80 |
| 3 | 100 | 140 | 140 | 40 |
| 4 | 100 | 140 | 140 | 0 |

At 140 requests per second, 40 slots per second are available to reduce the backlog.
Restoring capacity to 100 instead would leave 80 waiting at the end of each second.
The [tests](../tests/MissionControl.Domain.Tests/SimulationStateTests.cs) replay the
first sequence and check that every request is accounted for at each step.

This model counts requests in a single queue. It has no timeouts, drops or queue limit.
It does not track individual wait times. Negative inputs are rejected. If the total
before processing exceeds a signed 64-bit counter, the step throws an overflow exception.

## Planned boundaries

Start with a modular monolith so a single process can advance a shift in a defined
order. Keep one owner for each piece of state. These responsibilities describe future
work and do not imply extra projects in the current solution.

| Component | Owns | Interaction |
|---|---|---|
| Infrastructure simulation | Service topology and dependencies | Route arrivals across multiple queues. |
| Finance | Balances and revenue | Count a lost order once even when several requests failed. |
| Staffing | Coverage and assignments | Report who can handle a task on the current shift. |
| Application host | Command order and pacing | Supply step inputs and publish read-only results. |
| Storage adapter | Snapshot encoding and migration | Restore a copy without exposing storage details to the simulation. |
| Client | Controls, charts and visual effects | Send player choices and render snapshots at its own frame rate. |

For example, increasing capacity changes how much work the next step can complete.
The simulation retains waiting work. The map can skip animation frames without dropping
requests or triggering extra steps. A future replay test should compare outcomes with
rendering enabled and disabled using identical inputs.

## Why a local host?

A browser-only engine would simplify launch and static hosting. A C# engine lets us
run the same simulation from tests, batch experiments and the local ASP.NET Core host.
A local host adds a process to start and a client contract to maintain. Keep those
costs outside the library. Vue 3 and TypeScript are planned for the controls and
Three.js for the map. Live updates, persistence technology and deployment remain open.
