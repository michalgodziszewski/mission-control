using System;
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

    [Fact]
    public void AdvanceOneSecond_SpareCapacity_DrainsBacklogReproducibly()
    {
        var first = RunRecovery();
        var replay = RunRecovery();

        Assert.Equal(first, replay);
        Assert.Collection(first,
            step => Assert.Equal((1L, 60L, 40L), Outcome(step)),
            step => Assert.Equal((2L, 60L, 80L), Outcome(step)),
            step => Assert.Equal((3L, 140L, 40L), Outcome(step)),
            step => Assert.Equal((4L, 140L, 0L), Outcome(step)));

        static (long Second, long Completed, long Waiting) Outcome(SimulationState step) =>
            (step.ElapsedSeconds, step.CompletedThisSecond, step.WaitingRequests);
    }

    [Fact]
    public void AdvanceOneSecond_CapacityMatchesDemand_BacklogPersists()
    {
        var peak = new SimulationState().AdvanceOneSecond(100, 60).AdvanceOneSecond(100, 60);

        var third = peak.AdvanceOneSecond(100, 100);
        var fourth = third.AdvanceOneSecond(100, 100);

        Assert.Equal(80L, third.WaitingRequests);
        Assert.Equal(80L, fourth.WaitingRequests);
    }

    [Fact]
    public void AdvanceOneSecond_DifferentDemandFromSameSnapshot_KeepsRunsIndependent()
    {
        var peak = new SimulationState().AdvanceOneSecond(100, 60);
        var original = peak.AdvanceOneSecond(100, 140);

        var surge = peak.AdvanceOneSecond(200, 140);

        Assert.Equal(100L, surge.WaitingRequests);
        Assert.Equal(0L, original.WaitingRequests);
        Assert.Equal(original, peak.AdvanceOneSecond(100, 140));
    }

    [Theory]
    [InlineData(0, 100, 0, 0)]
    [InlineData(30, 100, 30, 0)]
    [InlineData(30, 0, 0, 30)]
    public void AdvanceOneSecond_EmptyQueue_ProcessesOnlyAvailableWork(
        long arrivals, long capacity, long completed, long waiting)
    {
        var next = new SimulationState().AdvanceOneSecond(arrivals, capacity);

        Assert.Equal(completed, next.CompletedThisSecond);
        Assert.Equal(waiting, next.WaitingRequests);
    }

    [Theory]
    [InlineData(-1, 0, "arrivals")]
    [InlineData(0, -1, "capacity")]
    public void AdvanceOneSecond_NegativeInput_RejectsInvalidArgument(
        long arrivals, long capacity, string parameter)
    {
        var state = new SimulationState();

        Assert.Throws<ArgumentOutOfRangeException>(parameter,
            () => state.AdvanceOneSecond(arrivals, capacity));
    }

    [Fact]
    public void AdvanceOneSecond_QueueExceedsCounterRange_ThrowsInsteadOfWrapping()
    {
        var full = new SimulationState().AdvanceOneSecond(long.MaxValue, 0);

        Assert.Throws<OverflowException>(() => full.AdvanceOneSecond(1, 0));
    }

    private static SimulationState[] RunRecovery()
    {
        long[] capacities = [60, 60, 140, 140];
        var history = new SimulationState[capacities.Length];
        var state = new SimulationState();

        for (var i = 0; i < capacities.Length; i++)
        {
            var next = state.AdvanceOneSecond(100, capacities[i]);
            Assert.Equal(state.WaitingRequests + 100, next.CompletedThisSecond + next.WaitingRequests);
            history[i] = next;
            state = next;
        }

        return history;
    }
}
