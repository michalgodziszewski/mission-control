# Mission Control field guide

**Incident 01 · Checkout overload**

You take over at second two. Choose how much capacity to assign
for the next two seconds. The clock advances only on a decision.

## Play

1. [Install the game](../README.md#install-once) and [start the local host](../README.md#play-offline).
2. Open **Field guide** in the game to review the objective and units.
3. [Predict both outcomes](player-handbook.md). Pick one action, select **Try again**
   and test your other option. Which choice empties the queue by second four?
4. [Account for every request](simulation.md) after you play.

## Incident 02 · Find the bottleneck

[Investigate North and South](incident-02.md). Both sites report 80 waiting.
Which reading would tell you whether another application replica will help?

## Build

1. [Trace the architecture](architecture.md) from the browser to the C# model.
2. [Read the domain tests](../tests/MissionControl.Domain.Tests/SimulationStateTests.cs)
   to see how the simulation handles a step.
3. [Replay the API examples](api.md) while the host is running.
4. [Run the checks](../CONTRIBUTING.md#run-the-test-suites) with the host stopped.
5. [Design a third choice](../CONTRIBUTING.md#exercise-for-a-third-capacity) as a contributor exercise.
