using System;
using System.Collections.Generic;
using System.Linq;

namespace MissionControl.Domain;

public readonly record struct TimedInput(int Tick, TickPhase Phase, int Sequence, int Value)
{
    public static IReadOnlyList<TimedInput> Order(IEnumerable<TimedInput> inputs)
    {
        var ordered = inputs.OrderBy(i => i.Tick).ThenBy(i => i.Phase).ThenBy(i => i.Sequence).ToArray();
        if (ordered.Any(i => i.Tick < 1 || i.Sequence < 0 || !Enum.IsDefined(i.Phase)))
            throw new ArgumentOutOfRangeException(nameof(inputs));
        if (ordered.DistinctBy(i => (i.Tick, i.Phase, i.Sequence)).Count() != ordered.Length)
            throw new ArgumentException("Duplicate event key.", nameof(inputs));

        return Array.AsReadOnly(ordered);
    }
}
