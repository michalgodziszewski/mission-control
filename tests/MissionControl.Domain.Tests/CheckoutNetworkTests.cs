using System;
using System.Linq;
using MissionControl.Domain;
using Xunit;

namespace MissionControl.Domain.Tests;

public sealed class CheckoutNetworkTests
{
    [Fact]
    public void Dispatch_BreaksTiesByIdentityAndRedistributesExcess()
    {
        var frame = CheckoutNetwork.Advance(1, 7, 0, 0, 4,
            [new("c", 2, 10), new("b", 6), new("a", 6)]);
        Assert.Equal(new[] { "a", "b", "c" }, frame.Replicas.Select(r => r.Id));
        Assert.Equal(new[] { 3, 2, 2 }, frame.Replicas.Select(r => r.Received));
        Assert.Equal(4, frame.Store.Completed);
        Assert.Equal(3, frame.Waiting);
        Assert.Equal(6, frame.Links.Count);
        var weighted = CheckoutNetwork.Advance(1, 8, 0, 0, 8, [new("a", 8), new("b", 8, 3)]);
        Assert.Equal(new[] { 2, 6 }, weighted.Replicas.Select(r => r.Completed));
    }

    [Fact]
    public void Drain_PreservesInFlightWorkAndHoldsNewArrivals()
    {
        var frame = CheckoutNetwork.Advance(2, 5, 1, 2, 3,
            [new("a", 4, Draining: true, Assigned: 7)]);
        var replica = Assert.Single(frame.Replicas);
        Assert.Equal((0, 4, 3), (replica.Received, replica.Completed, replica.Waiting));
        Assert.Equal(6, frame.Gateway.Waiting);
        Assert.Equal(15, frame.Waiting + frame.Store.Completed);
        Assert.Equal(13, CheckoutNetwork.Advance(1, 10, 3, 0, 0, []).Waiting);
    }

    [Fact]
    public void InvalidTopology_FailsBeforeDispatch()
    {
        static void Send(params Replica[] nodes) => CheckoutNetwork.Advance(1, 1, 0, 0, 1, nodes);
        Assert.Throws<ArgumentException>(() => Send(new Replica("gateway", 1)));
        Assert.Throws<ArgumentException>(() => Send(new Replica("a", 1), new Replica("a", 1)));
        Assert.Throws<ArgumentException>(() => Send(new Replica("a", 1, Target: "unknown")));
        Assert.Throws<ArgumentException>(() => Send(new Replica("a", 1, 0)));
    }
}
