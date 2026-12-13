using System.Collections.Generic;

namespace MissionControl.Host;

internal sealed record IncidentFrame(int Second, int Waiting, NodeSample Gateway,
    IReadOnlyList<NodeSample> Replicas, NodeSample Store, IReadOnlyList<LinkSample> Links);
