namespace MissionControl.Domain;

/// <summary>A snapshot at the end of a simulated second. The default state starts at zero.</summary>
public readonly record struct SimulationState
{
    public long ElapsedSeconds { get; }

    private SimulationState(long elapsedSeconds) => ElapsedSeconds = elapsedSeconds;

    public SimulationState AdvanceOneSecond() => new(checked(ElapsedSeconds + 1));
}
