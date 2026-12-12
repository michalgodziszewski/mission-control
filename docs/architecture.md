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
value. Its only field of interest today is elapsed whole seconds. A checked increment
prevents wraparound. The library has no package dependencies, wall clock, background
loop or external I/O. Tests exercise it directly.

## Planned boundaries

Start with a modular monolith so a single process can advance a shift in a defined
order. Keep one owner for each piece of state. These responsibilities describe future
work and do not imply extra projects in the current solution.

| Component | Owns | Interaction |
|---|---|---|
| Infrastructure simulation | Capacity, waiting work and completions | Accept demand for an interval and report outcomes. |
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
