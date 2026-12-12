using System;

namespace MissionControl.Domain;

/// <summary>An immutable snapshot at the end of a simulated second.</summary>
public readonly record struct SimulationState
{
    public long ElapsedSeconds { get; }
    public long WaitingRequests { get; }
    public long CompletedThisSecond { get; }

    private SimulationState(long elapsedSeconds, long waitingRequests, long completedThisSecond)
    {
        ElapsedSeconds = elapsedSeconds;
        WaitingRequests = waitingRequests;
        CompletedThisSecond = completedThisSecond;
    }

    /// <summary>Advance with no arrivals and no processing capacity.</summary>
    public SimulationState AdvanceOneSecond() => AdvanceOneSecond(0, 0);

    /// <summary>Admit all arrivals, then process up to this second's capacity.</summary>
    public SimulationState AdvanceOneSecond(long arrivals, long capacity)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(arrivals);
        ArgumentOutOfRangeException.ThrowIfNegative(capacity);

        var available = checked(WaitingRequests + arrivals);
        var completed = Math.Min(available, capacity);

        return new SimulationState(checked(ElapsedSeconds + 1), available - completed, completed);
    }
}
