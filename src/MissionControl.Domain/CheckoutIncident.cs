using System;
using System.Collections.Generic;
using System.Linq;

namespace MissionControl.Domain;

/// <summary>One request uses one application slot and one datastore operation.</summary>
public static class CheckoutIncident
{
    public const int Deadline = 4;
    public const int Handover = IncidentRecord.DecisionTick - 1;

    public static IncidentRecord Create(Tier fault, int seed)
    {
        var inputs = Enumerable.Range(1, Deadline + 1)
            .Select(tick => new TimedInput(tick, TickPhase.Arrival, 0, 100));
        return new IncidentRecord(IncidentRecord.CurrentVersion, seed, fault, inputs);
    }

    public static IReadOnlyList<NetworkFrame> Run(IncidentRecord record, int through)
    {
        if (through < 1 || through > Deadline + 1 || (through > Handover && record.Action is null))
            throw new ArgumentOutOfRangeException(nameof(through));

        var perReplica = record.Fault == Tier.Application ? 30 : 60;
        var storeCapacity = record.Fault == Tier.Datastore ? 60 : 140;
        var replicas = new List<Replica> { new("app-01", perReplica), new("app-02", perReplica) };
        var initial = new NetworkFrame(0, new(CheckoutNetwork.Gateway, 0, 0, 0, 0, false),
            [], new(CheckoutNetwork.Store, 0, 0, 0, 0, false), []);
        return record.Replay(initial, through, (previous, second, events) =>
        {
            var arrivals = 0;
            foreach (var input in events)
            {
                if (input.Phase == TickPhase.Arrival)
                    arrivals = checked(arrivals + input.Value);
                else if ((Intervention)input.Value == Intervention.AddReplica)
                    replicas.Add(new Replica("app-03", 60));
                else
                    storeCapacity = 140;
            }

            return CheckoutNetwork.Advance(second, arrivals, previous.Gateway.Waiting,
                previous.Store.Waiting, storeCapacity, replicas);
        });
    }

    public static Tier Diagnose(NetworkFrame handover)
    {
        if (handover.Gateway.Waiting > 0 && handover.Store.Waiting == 0)
            return Tier.Application;
        if (handover.Store.Waiting > 0 && handover.Gateway.Waiting == 0)
            return Tier.Datastore;
        throw new ArgumentException("Expected one constrained tier at handover.", nameof(handover));
    }
}
