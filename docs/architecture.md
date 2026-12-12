# Simulation architecture

## Implemented boundary

A step consumes a snapshot and returns a new one. The caller decides when to advance.
If a player pauses for a minute, no steps run and no simulated time elapses. Keeping
the old snapshot lets a caller repeat the step without resetting shared state.

The solution has one project reference. The arrow points to the dependency.

```text
MissionControl.Domain.Tests (xUnit) ──▶ MissionControl.Domain (.NET 10)
```

[SimulationState](../src/MissionControl.Domain/SimulationState.cs) is an immutable
value containing elapsed seconds, requests still waiting and completions in the last
second. The library has no package dependencies, wall clock, background loop or
external I/O. Tests exercise it directly.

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
run the same simulation from tests, batch experiments and a future ASP.NET Core host.
A local host adds a process to start and a client contract to maintain. Keep those
costs outside the library. Vue 3 and TypeScript are planned for the controls and
Three.js for the map. Transport, persistence technology and deployment remain open.
