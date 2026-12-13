using System.Collections.Generic;

namespace MissionControl.Host;

internal sealed record IncidentResponse(int Version, string Site, int Seed,
    IReadOnlyList<IncidentFrame> Frames, string? Diagnosis);
