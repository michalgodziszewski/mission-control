using MissionControl.Domain;

namespace MissionControl.Host;

internal sealed record RecoverySample(
    long Second, int Arrivals, int Capacity, long Completed, long Waiting);

internal static class RecoveryExperiment
{
    public static RecoverySample[] Run(int? recoveryCapacity = null)
    {
        const int arrivals = 100;
        int[] capacities = recoveryCapacity is int chosen ? [60, 60, chosen, chosen] : [60, 60];
        var state = new SimulationState();
        var samples = new RecoverySample[capacities.Length];

        for (var i = 0; i < capacities.Length; i++)
        {
            var capacity = capacities[i];
            state = state.AdvanceOneSecond(arrivals, capacity);
            samples[i] = new RecoverySample(state.ElapsedSeconds, arrivals, capacity,
                state.CompletedThisSecond, state.WaitingRequests);
        }

        return samples;
    }
}
