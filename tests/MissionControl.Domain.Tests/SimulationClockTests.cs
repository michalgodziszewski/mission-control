using System;
using System.Collections.Generic;
using MissionControl.Domain;
using Xunit;

namespace MissionControl.Domain.Tests;

public sealed class SimulationClockTests
{
    [Theory]
    [InlineData(30)]
    [InlineData(60)]
    [InlineData(144)]
    public void FramePacing_ReplaysIdenticalSteps(int fps)
    {
        foreach (var speed in new[] { 1, 2 })
        {
            var clock = new SimulationClock().Play(speed == 2);
            var state = new SimulationState();
            var history = new List<long>();
            for (var frame = 1; frame <= 4 * fps / speed; frame++)
            {
                var now = frame * TimeSpan.TicksPerSecond / fps;
                var previous = (frame - 1) * TimeSpan.TicksPerSecond / fps;
                clock = clock.Elapse(TimeSpan.FromTicks(now - previous));
                while (state.ElapsedSeconds < clock.Second)
                {
                    state = state.AdvanceOneSecond(100, state.ElapsedSeconds < 2 ? 60 : 140);
                    history.Add(state.WaitingRequests);
                }
            }

            Assert.Equal(new long[] { 40, 80, 40, 0 }, history);
        }
    }

    [Fact]
    public void Pause_PreservesFractionAndSingleStepStopsAtBoundary()
    {
        var half = new SimulationClock().Play().Elapse(TimeSpan.FromMilliseconds(500)).Pause();
        Assert.Equal(half, half.Elapse(TimeSpan.FromHours(1)));
        Assert.Equal(1, half.Play(true).Elapse(TimeSpan.FromMilliseconds(250)).Second);
        Assert.Equal(1, half.Step().Elapse(TimeSpan.FromSeconds(7)).Second);
        Assert.Equal(1, half.Step().Play().Elapse(TimeSpan.FromMilliseconds(500)).Second);
        Assert.Throws<ArgumentOutOfRangeException>(() => half.Elapse(TimeSpan.FromTicks(-1)));
    }

    [Fact]
    public void Events_OrderByTickThenPhaseThenSequenceAndRejectTies()
    {
        var change = new TimedInput(1, TickPhase.Change, 9, 60);
        var arrival = new TimedInput(1, TickPhase.Arrival, 1, 100);
        var later = arrival with { Sequence = 2 };
        var next = change with { Tick = 2 };
        Assert.Equal(new[] { change, arrival, later, next }, TimedInput.Order([next, later, arrival, change]));
        Assert.Throws<ArgumentException>(() => TimedInput.Order([arrival, arrival with { Value = 50 }]));
        Assert.Throws<ArgumentOutOfRangeException>(() => TimedInput.Order([arrival with { Tick = 0 }]));
    }
}
