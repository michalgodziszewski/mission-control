# Incident 02 · Find the bottleneck

[Start the game](../README.md#play-offline) and select **Incident 02**.
Two sites report 80 waiting requests at second two. Your target is zero at
second four. Can you tell whether that deadline is still possible?

## Take the shift

1. Start at **North**. Select the gateway, each application replica and the
   datastore. Compare arrivals, forwarding and completions. Where did the
   last 40 requests accumulate? Expand the routing details to follow the flow.
2. Select an earlier second in the event log. **Step** advances one reading
   and wraps at the end. **Play** and **Pause** control playback. Switch
   between 1× and 2× to change the pace. Return to second two to decide.
3. Pick a diagnosis and an intervention separately. **Run intervention**
   applies the action before the third batch arrives. Watch through second four.
4. Compare the limiting tier with your prediction. **Try again** restores
   the same handover. Run the other action to compare completed and waiting
   requests side by side. Repeating one action fills only one row.
5. Investigate **South**. Before acting, estimate the extra capacity needed
   to work through 80 pending requests in two seconds while 100 more arrive
   each second. What would count as a useful partial recovery?

Each site keeps its first completed prediction and latest completed result
per action while this incident stays open. **Retry request** resends a failed
read. Reloading or leaving the incident clears both histories.

<details>
<summary>Check your reasoning after playing both sites</summary>

## Read the queues

Each request needs one application slot and one datastore operation. A
forwarded request is still in flight. Count it once when the store finishes it.

| Site and action | Waiting at 1 s | 2 s | 3 s | 4 s | Finished over 4 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| North · Add a replica | 40 | 80 | 120 | 160 | 240 |
| North · Restore datastore | 40 | 80 | 40 | 0 | 400 |
| South · Add a replica | 40 | 80 | 60 | 40 | 360 |
| South · Restore datastore | 40 | 80 | 120 | 160 | 240 |

**North.** Two replicas can forward 120 requests per second together.
All 100 arrivals reach the store, which finishes only 60. Restoring it to
140 frees 40 slots each second for older work. At second three the store
has 80 + 100 − 140 = 40 left. At second four it has 40 + 100 − 140 = 0.

**South.** The gateway can dispatch only 30 requests to each replica.
The store already has capacity for 140. Adding a third replica with 60 slots
raises dispatch to 120. That drains 20 per second, so half the backlog
remains at the deadline. At that rate another two seconds would clear it.
Neither available action can hit zero in time.

**Check the result.** At every second, cumulative datastore completions
plus all waiting requests must equal cumulative arrivals. For South after
scaling, 60 + 60 + 120 + 120 finished and 40 waited. All 400 are accounted for.

</details>

## Where the model stops

These cases isolate one constraint at a time. Capacity changes instantly.
The model batches whole requests into one-second intervals and allows them
to cross all tiers in one interval. It omits network latency, startup delays,
timeouts and retries. In a live system, inspect those metrics before assuming
that a growing queue identifies a single cause.

[Replay the readings](api.md#incident-02) · [Explore the implementation](architecture.md#incident-02)
