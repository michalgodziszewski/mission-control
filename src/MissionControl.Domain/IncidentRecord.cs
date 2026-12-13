using System;
using System.Collections.Generic;
using System.Linq;

namespace MissionControl.Domain;

/// <summary>Replay consumes recorded inputs. The seed belongs to scenario generation only.</summary>
public sealed record IncidentRecord
{
    public const int CurrentVersion = 1;
    public const int DecisionTick = 3;

    public int Version { get; }
    public int Seed { get; }
    public Tier Fault { get; }
    public Tier? Prediction { get; }
    public Intervention? Action { get; }
    public IReadOnlyList<TimedInput> Inputs { get; }

    public IncidentRecord(int version, int seed, Tier fault, IEnumerable<TimedInput> inputs,
        Tier? prediction = null, Intervention? action = null)
    {
        if (version != CurrentVersion)
            throw new ArgumentOutOfRangeException(nameof(version));
        if (!Enum.IsDefined(fault) || (prediction.HasValue && !Enum.IsDefined(prediction.Value)))
            throw new ArgumentException("Unknown tier.");
        if (action.HasValue != prediction.HasValue || (action.HasValue && !Enum.IsDefined(action.Value)))
            throw new ArgumentException("A decision requires a prediction and a supported intervention.");

        var arrivals = inputs.ToArray();
        if (arrivals.Any(i => i.Phase != TickPhase.Arrival || i.Value < 0))
            throw new ArgumentException("Supply nonnegative external arrivals only.", nameof(inputs));

        Version = version;
        Seed = seed;
        Fault = fault;
        Prediction = prediction;
        Action = action;
        Inputs = TimedInput.Order(action is { } choice
            ? arrivals.Append(new TimedInput(DecisionTick, TickPhase.Change, 0, (int)choice))
            : arrivals);
    }

    public static Random CreateStream(int seed, RandomStream stream)
        => new(unchecked(seed * 397 + (int)stream));

    public IncidentRecord Decide(Tier prediction, Intervention action)
        => new(Version, Seed, Fault, Inputs.Where(i => i.Phase == TickPhase.Arrival), prediction, action);

    public IReadOnlyList<T> Replay<T>(T initial, int seconds, Func<T, int, IReadOnlyList<TimedInput>, T> advance)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(seconds);
        var timeline = Inputs.ToLookup(input => input.Tick);
        var clock = new SimulationClock();
        var history = new T[seconds];
        var state = initial;
        for (var index = 0; index < seconds; index++)
        {
            clock = clock.Step();
            var tick = checked((int)clock.Second);
            state = advance(state, tick, timeline[tick].ToArray());
            history[index] = state;
        }

        return Array.AsReadOnly(history);
    }
}
