using System;

namespace MissionControl.Domain;

/// <summary>Elapsed input is an explicit duration, independent of any frame or system clock.</summary>
public readonly record struct SimulationClock
{
    public long Second { get; }
    public bool Running { get; }
    public bool DoubleSpeed { get; }
    private long Remainder { get; }

    private SimulationClock(long second, long remainder, bool running, bool doubleSpeed)
        => (Second, Remainder, Running, DoubleSpeed) = (second, remainder, running, doubleSpeed);

    public SimulationClock Play(bool doubleSpeed = false) => new(Second, Remainder, true, doubleSpeed);
    public SimulationClock Pause() => new(Second, Remainder, false, DoubleSpeed);
    public SimulationClock Step() => new(checked(Second + 1), 0, false, DoubleSpeed);

    public SimulationClock Elapse(TimeSpan elapsed)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(elapsed.Ticks, nameof(elapsed));
        if (!Running)
            return this;

        var ticks = checked(Remainder + elapsed.Ticks * (DoubleSpeed ? 2 : 1));
        return new(checked(Second + ticks / TimeSpan.TicksPerSecond),
            ticks % TimeSpan.TicksPerSecond, true, DoubleSpeed);
    }
}
