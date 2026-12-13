using System;
using System.Linq;
using MissionControl.Domain;
using Xunit;

namespace MissionControl.Domain.Tests;

public sealed class CheckoutIncidentTests
{
    [Theory]
    [InlineData(Tier.Datastore, Intervention.AddReplica, 120, 160, 60)]
    [InlineData(Tier.Datastore, Intervention.RestoreStore, 40, 0, 140)]
    [InlineData(Tier.Application, Intervention.AddReplica, 60, 40, 120)]
    [InlineData(Tier.Application, Intervention.RestoreStore, 120, 160, 60)]
    public void Intervention_ChangesOnlyLaterFramesAndConservesWork(Tier tier,
        Intervention action, int third, int fourth, int completions)
    {
        var baseline = CheckoutIncident.Create(tier, 71);
        var handover = CheckoutIncident.Run(baseline, 2);
        var record = baseline.Decide(Tier.Application, action);
        var frames = CheckoutIncident.Run(record, 4);
        var replay = CheckoutIncident.Run(record, 4);

        Assert.Equal(tier, CheckoutIncident.Diagnose(handover[1]));
        Assert.Equal(new[] { 40, 80, third, fourth }, frames.Select(f => f.Waiting));
        Assert.Equal(new[] { 60, 60, completions, completions }, frames.Select(f => f.Store.Completed));
        var finished = 0;
        foreach (var frame in frames)
        {
            var expected = frame.Second <= 2 ? handover[frame.Second - 1] : replay[frame.Second - 1];
            Assert.Equal(expected.Gateway, frame.Gateway);
            Assert.Equal(expected.Store, frame.Store);
            Assert.Equal(expected.Replicas, frame.Replicas);
            Assert.Equal(expected.Links, frame.Links);
            finished += frame.Store.Completed;
            Assert.Equal(frame.Second * 100, finished + frame.Waiting);
            Assert.Equal(frame.Store.Received, frame.Replicas.Sum(r => r.Completed));
            Assert.Equal(0, tier == Tier.Datastore ? frame.Gateway.Waiting : frame.Store.Waiting);
        }
        Assert.Equal(action == Intervention.AddReplica ? 3 : 2, frames[2].Replicas.Count);
    }

    [Fact]
    public void RestoredStore_UsesOnlyAvailableWorkAfterRecovery()
    {
        var start = CheckoutIncident.Create(Tier.Datastore, 1);
        Assert.Throws<ArgumentOutOfRangeException>(() => CheckoutIncident.Run(start, 3));
        var run = start.Decide(Tier.Datastore, Intervention.RestoreStore);
        var fifth = CheckoutIncident.Run(run, 5)[4];
        Assert.Equal((0, 100), (fifth.Waiting, fifth.Store.Completed));
        Assert.Throws<ArgumentException>(() => CheckoutIncident.Diagnose(fifth));
        Assert.Throws<ArgumentOutOfRangeException>(() => CheckoutIncident.Run(run, 6));
    }
}
