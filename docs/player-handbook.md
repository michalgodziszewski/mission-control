# Incident 01 · Checkout overload

[Field guide](README.md) · [Launch instructions](../README.md#play-offline)

You have two simulated seconds to empty the queue. Take as long as you like
to decide. Reading the chart or opening **Field guide** costs no game time.

## Read the handover

| End of second | Incoming | Capacity | Completed | Waiting |
| --- | ---: | ---: | ---: | ---: |
| 1 | 100 | 60 | 60 | 40 |
| 2 | 100 | 60 | 60 | 80 |

Incoming, capacity and completed describe one second of traffic in req/s.
**Queue depth** counts the requests still waiting at the end of that second.
A screen reader can read the same values in **Queue history**, one row per second.

Select a row in **Incident log** to inspect that second. The chart marker,
rates and queue update together. Each amber segment on the incoming link
represents ten waiting requests in this incident. The other moving lights
show direction. Use the numbers below the map for exact rates. The clock
beside the incident title stays at the latest simulated second.

## Make your call

Traffic stays at 100 req/s. Predict the number waiting at seconds three and
four for **both** actions before you open either result.

1. Choose **Match demand** (100 req/s) or **Add capacity** (140 req/s).
2. Compare the last two points on the chart with your prediction.
3. Select **Try again**. Check that the history ends at second two with 80
   waiting. Choose the other action.

After a decision, **Replay** steps through the recorded seconds. **Stop**
holds the current reading. Selecting a log entry stops playback too.
No extra requests reach the host during review.

Finish both rates in the same page to reveal the comparison. The solid
line shows the current attempt. The dashed line shows the other attempt
from the decision point onward. **Try again** keeps both results in memory.
Reloading clears them. A failed request never counts as a completed run.

Before reading the debrief, explain why the same number of arrivals can
produce different final queues. Use the completed counts to check your answer.
A constant queue depth tells you how many requests are waiting. It cannot
tell you whether the same people are still waiting.

<details>
<summary>Debrief · Match demand</summary>

**Backlog remains.** At second three, the service has 80 waiting plus 100
new requests. It completes 100, leaving 80. The same thing happens at second
four. Matching the arrival rate stops the queue from growing.

</details>

<details>
<summary>Debrief · Add capacity</summary>

**Queue cleared.** The service completes 140 of the 180 available requests
at second three. At second four, the remaining 40 and the next 100 exactly
fill the available slots. The queue reaches zero.

</details>

## Play by keyboard

- Press **Tab** to reveal **Skip to simulation** and **Enter** to move to the
  main area. Use **Tab** and **Shift+Tab** to move between controls.
- Activate a button with **Enter** or **Space**. **Escape** closes the guide
  and returns focus to **Field guide**.
- After a keyboard decision, focus moves to **Try again**. The status
  announces the second, queue depth and outcome.

## Recover a lost connection

If the page cannot open, [start the host](../README.md#play-offline) and
reload the page. If **Request failed** appears during play, keep the tab open.
The chart can still show your last successful reading.

| Action | When to use it |
| --- | --- |
| **Retry request** | Once the host is available, repeat the interrupted read or decision. |
| **Try again** | Start over after an outcome or a rejected capacity. Pick a fresh decision. |
