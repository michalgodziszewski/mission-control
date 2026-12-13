using System;
using System.Linq;
using System.Threading;
using MissionControl.Domain;

namespace MissionControl.Host;

internal static class IncidentReplay
{
    public static IncidentResponse Run(string site, int through, string prediction, string action,
        CancellationToken cancellationToken)
    {
        var record = CheckoutIncident.Create(site == "north" ? Tier.Datastore : Tier.Application, 71);
        if (through > CheckoutIncident.Handover)
            record = record.Decide(prediction == "application" ? Tier.Application : Tier.Datastore,
                action == "scale" ? Intervention.AddReplica : Intervention.RestoreStore);

        cancellationToken.ThrowIfCancellationRequested();
        var frames = CheckoutIncident.Run(record, through);
        var readings = frames.Select(frame =>
        {
            cancellationToken.ThrowIfCancellationRequested();
            return new IncidentFrame(frame.Second, frame.Waiting, NodeSample.From(frame.Gateway),
                Array.AsReadOnly(frame.Replicas.Select(NodeSample.From).ToArray()), NodeSample.From(frame.Store),
                Array.AsReadOnly(frame.Links.Select(l => new LinkSample(l.From, l.To, l.Requests)).ToArray()));
        }).ToArray();
        string? diagnosis = null;
        if (through == CheckoutIncident.Deadline)
            diagnosis = CheckoutIncident.Diagnose(frames[CheckoutIncident.Handover - 1]) == Tier.Application
                ? "application" : "datastore";
        return new(record.Version, site, record.Seed, Array.AsReadOnly(readings), diagnosis);
    }
}
