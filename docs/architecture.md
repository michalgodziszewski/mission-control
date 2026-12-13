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

## Follow one click

[Run the game](../README.md#play-offline) and choose **Add capacity**.
The host serves the compiled Vue app and the API on the same loopback
origin. The build copies `web/dist` into the host output under `wwwroot`.

```mermaid
sequenceDiagram
    actor P as Player
    participant V as Vue
    participant H as Local host
    participant D as Domain
    P->>V: Add capacity
    V->>H: GET /api/recovery?capacity=140
    H->>D: Start from an empty queue
    loop Each capacity in 60, 60, 140, 140
        H->>D: AdvanceOneSecond(100, capacity)
        D-->>H: New snapshot
    end
    H-->>V: Four JSON samples
    V-->>P: Chart and history (40, 80, 40, 0)
    P->>V: Try again
    V->>H: GET /api/recovery
    H->>D: Replay two steps from empty
    D-->>H: Snapshots after each step
    H-->>V: Two JSON samples
    V-->>P: Chart and history (40, 80)
```

### Trace the same sequence in source

1. [RecoveryControls](../web/src/features/recovery/RecoveryControls.vue)
   emits the chosen rate. [RecoveryScreen](../web/src/features/recovery/RecoveryScreen.vue)
   passes 140 to [useRecovery](../web/src/features/recovery/useRecovery.ts).
   It remembers the choice and prevents overlapping reads.
2. [fetchSamples](../web/src/core/recovery.ts) requests
   `GET /api/recovery?capacity=140`. [RecoveryEndpoints](../src/MissionControl.Host/RecoveryEndpoints.cs)
   maps a valid choice to [RecoveryExperiment.Run](../src/MissionControl.Host/RecoveryExperiment.cs).
3. The host creates an empty snapshot and calls the domain four times with
   100 arrivals and capacities 60, 60, 140 and 140. Each new snapshot
   becomes the next input. The host returns a read-only series as JSON.
4. The client checks the response with Zod. Vue updates
   [QueueChart](../web/src/features/recovery/QueueChart.vue) and its accessible
   history from the same samples. Waiting counts are 40, 80, 40 and 0.
5. **Try again** emits reset. The screen calls `choose()` without a rate.
   The host receives `GET /api/recovery` and computes only the two opening
   steps from empty. Both views return to 40 and 80.

### What changes on a retry?

A failed read preserves the previous samples. **Retry request** calls
`reload()` with the last choice. A rejected capacity offers **Try again**
instead. The client sets an eight-second request deadline and aborts
pending work when the component scope ends. Neither operation advances
the simulation.

## Inspect a run in the dashboard

[IncidentLog](../web/src/features/recovery/IncidentLog.vue) emits the selected
sample. The flow diagram and chart cursor read that sample, while the incident
clock and outcome refer to the end of the run. Playback moves this selection
once per second and stops on manual inspection, a new request or unmount.
The CSS traffic animation has no effect on the selection or the simulation.

The recovery composable keeps the last successful four-sample response per
choice in page memory. Once both exist, the chart overlays the alternate
trace and compares total completions. A reset fetches the two initial samples,
hides the comparison and keeps both records. Reloading discards them.

## Replay without a browser

The host owns the input sequence. The domain owns the [queue arithmetic](simulation.md).
A caller can keep the snapshot at second two and try different inputs
without mutating it. Rendering speed never enters the calculation.

The parameterless step supplies zero arrivals and zero capacity.
Negative inputs are rejected. Checked arithmetic throws on overflow of
the signed 64-bit counters. See the [replay and boundary tests](../tests/MissionControl.Domain.Tests/SimulationStateTests.cs).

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
| Client | Interactive service map | Render topology and traffic from snapshots. |

For example, increasing capacity changes how much work the next step can complete.
The simulation retains waiting work. The map can skip animation frames without dropping
requests or triggering extra steps. A future replay test should compare outcomes with
rendering enabled and disabled using identical inputs.

## Why a local host?

A browser-only engine would simplify launch and static hosting. A C# engine lets us
run the same simulation from tests, batch experiments and the local ASP.NET Core host.
A local host adds a process to start and a client contract to maintain. Keep those
costs outside the library. Vue 3 and TypeScript power the controls.
Three.js remains a candidate for the future map. Live updates, persistence technology and deployment remain open.

## Incident 02

[IncidentReplay](../src/MissionControl.Host/IncidentReplay.cs) translates
the [bounded request](api.md#incident-02) into an
[incident record](../src/MissionControl.Domain/IncidentRecord.cs).
The record identifies the model version, fixture, seed and ordered inputs.
Version 1 uses constant traffic. The seed does not vary these arrivals.

1. [CheckoutIncident](../src/MissionControl.Domain/CheckoutIncident.cs)
   rebuilds the network for each replay. The simulation clock advances in
   whole seconds. Inputs sort by tick, phase and sequence. A decision changes
   capacity before arrivals at second three.
2. [CheckoutNetwork](../src/MissionControl.Domain/CheckoutNetwork.cs) counts
   spare slots on accepting replicas. It divides dispatch by weight, caps
   allocations at available slots and breaks equal remainders by ordinal
   replica ID. Draining replicas finish assigned work and take no new work.
   Excess waits at the gateway.
3. Replicas forward to one shared datastore in the same step. Only store
   completions leave the system. The API returns snapshots through the
   requested tick. At tick four it derives the limiting tier from the
   handover queues, even if the intervention has since emptied them.
4. [useIncident](../web/src/features/incident/useIncident.ts) selects a
   snapshot for the map, log and result. Browser timers only advance the
   selection. Playback never sends simulation ticks. The comparison records
   the result when the player reaches the final frame.

For a worked trace, see the [site comparison](incident-02.md).
