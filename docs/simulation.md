# Where the 80 requests go

[Field guide](README.md) · [Play before reading the results](player-handbook.md)

To empty the queue, count the work that must finish by the deadline.
At second two, 80 requests are waiting. Another 200 will arrive over two
seconds. That leaves **280 requests in two seconds**, or **140 req/s**
at a constant capacity. This is the minimum steady rate for this trace.

## Compare the runs

Each block represents 20 requests waiting at the end of a second.

```text
             Match demand          Add capacity
Second       100 req/s             140 req/s
   1         ██     40             ██     40
   2         ████   80             ████   80   ← decision
   3         ████   80             ██     40
   4         ████   80                     0
```

Both runs begin with capacity 60 req/s. The headings above identify the
choice for seconds three and four. Each cell below counts requests during
one second or waiting at its end.

| Second | Arrivals | Match completed | Match waiting | Add completed | Add waiting |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 100 | 60 | 40 | 60 | 40 |
| 2 | 100 | 60 | 80 | 60 | 80 |
| 3 | 100 | 100 | 80 | 140 | 40 |
| 4 | 100 | 100 | 80 | 140 | 0 |

## Audit a second

[AdvanceOneSecond](../src/MissionControl.Domain/SimulationState.cs) takes
nonnegative whole numbers. Each step lasts one simulated second, so a
capacity of 140 req/s gives the service 140 slots for this step.

1. Admit every arrival. Available work equals previous waiting plus arrivals.
2. Complete the smaller of available work and capacity.
3. Carry the remaining requests into a new snapshot and advance the clock by one.

For second three after **Add capacity**, 80 + 100 = 180 available.
The service completes 140 and carries 40 forward. With only 10 available,
the same capacity would complete just 10. Unused slots expire.

Every step must balance. Starting from an empty queue, the same check
works across the whole run.

```text
previous waiting + arrivals = completed + next waiting

Match demand   400 = (60 + 60 + 100 + 100) + 80
Add capacity   400 = (60 + 60 + 140 + 140) +  0
```

## What can this model tell you?

It tracks aggregate work at one-second boundaries. Zero waiting at second
four says nothing about the delay a particular customer experienced earlier.
There are no individual timestamps, dropped requests, abandonment or sales
data. The example assumes capacity changes immediately for the next step.

Check the [domain tests](../tests/MissionControl.Domain.Tests/SimulationStateTests.cs)
for replay, spare capacity and counter limits. The
[host tests](../tests/MissionControl.Host.Tests/RecoveryTests.cs) pin the
same traces to the HTTP response.
