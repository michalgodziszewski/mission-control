namespace MissionControl.Host;

internal sealed record RecoverySample(
    long Second, int Arrivals, int Capacity, long Completed, long Waiting);
