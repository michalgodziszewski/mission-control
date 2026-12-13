using System;
using System.Linq;
using MissionControl.Domain;
using Xunit;

namespace MissionControl.Domain.Tests;

public sealed class IncidentRecordTests
{
    [Fact]
    public void Replay_CapturesInputsAndDecisionsWithoutSharingMutableState()
    {
        TimedInput[] source = [new(3, TickPhase.Arrival, 1, 10), new(1, TickPhase.Arrival, 1, 5)];
        var initial = new IncidentRecord(1, 42, Tier.Application, source);
        source[0] = default;
        var run = initial.Decide(Tier.Datastore, Intervention.AddReplica);
        Assert.Equal(42, run.Seed);
        Assert.Equal(Tier.Datastore, run.Prediction);
        Assert.Null(initial.Action);
        Assert.Equal(TickPhase.Change, run.Inputs[1].Phase);
        Assert.Equal(3, run.Inputs[1].Tick);
        var retry = run.Decide(Tier.Application, Intervention.RestoreStore);
        Assert.Equal(3, retry.Inputs.Count);
        Assert.Equal(Intervention.AddReplica, run.Action);
        var a = run.Replay(0, 3, (total, _, events) => total + events.Sum(e => e.Value));
        Assert.Equal(new[] { 5, 5, 15 }, a);
        Assert.Equal(a, run.Replay(0, 3, (total, _, events) => total + events.Sum(e => e.Value)));
    }

    [Fact]
    public void PresentationDraws_LeaveBothExternalStreamsAlone()
    {
        var demand = IncidentRecord.CreateStream(42, RandomStream.Demand);
        var fault = IncidentRecord.CreateStream(42, RandomStream.Fault);
        var cosmetic = IncidentRecord.CreateStream(42, RandomStream.Presentation);
        var baseline = IncidentRecord.CreateStream(42, RandomStream.Demand);
        var faults = IncidentRecord.CreateStream(42, RandomStream.Fault);
        for (var i = 0; i < 10; i++)
        {
            cosmetic.Next();
            Assert.Equal(baseline.Next(), demand.Next());
            Assert.Equal(faults.Next(), fault.Next());
        }
        Assert.NotEqual(demand.Next(), fault.Next());
    }

    [Fact]
    public void Record_RejectsAmbiguousOrUnsupportedInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new IncidentRecord(2, 1, Tier.Application, []));
        Assert.Throws<ArgumentException>(() => new IncidentRecord(1, 1, Tier.Application, [], Tier.Application));
        Assert.Throws<ArgumentException>(() => new IncidentRecord(1, 1, Tier.Datastore, [new(1, TickPhase.Arrival, 0, -1)]));
    }
}
