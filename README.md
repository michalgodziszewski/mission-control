# Mission Control

Run a fictional technology company and resolve incidents in a simulation where decisions carry across shifts.

The first building block is a .NET library. You can advance an empty world by one
simulated second and replay a step from a previous snapshot. The game has no UI yet.

## Run the tests

Install the .NET 10 SDK. From the repository root, run

```sh
dotnet test MissionControl.slnx
```

The first run restores the test packages from NuGet. After a successful restore,
use `dotnet test MissionControl.slnx --no-restore` to repeat the suite offline.

## Try a step

```csharp
using MissionControl.Domain;

var start = new SimulationState();
var next = start.AdvanceOneSecond();
// start.ElapsedSeconds == 0
// next.ElapsedSeconds == 1
```

See the [tests](tests/MissionControl.Domain.Tests/SimulationStateTests.cs) for runnable
examples and the [architecture](docs/architecture.md) for the design decisions.
