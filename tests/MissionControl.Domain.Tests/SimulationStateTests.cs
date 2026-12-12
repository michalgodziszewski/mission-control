using Xunit;

namespace MissionControl.Domain.Tests;

public sealed class SimulationStateTests
{
    [Fact]
    public void AdvanceOneSecond_EmptyWorld_AdvancesExactlyOneSecond()
    {
        var initial = new SimulationState();

        var next = initial.AdvanceOneSecond();

        Assert.Equal(0L, initial.ElapsedSeconds);
        Assert.Equal(1L, next.ElapsedSeconds);
    }

    [Fact]
    public void AdvanceOneSecond_ReplayedFromSnapshot_ReproducesTheSameState()
    {
        var snapshot = new SimulationState().AdvanceOneSecond();

        var first = snapshot.AdvanceOneSecond();
        var replay = snapshot.AdvanceOneSecond();

        Assert.Equal(2L, first.ElapsedSeconds);
        Assert.Equal(first, replay);
    }
}
