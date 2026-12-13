using MissionControl.Domain;

namespace MissionControl.Host;

internal sealed record NodeSample(string Id, int Received, int Capacity, int Completed, int Waiting, bool Draining)
{
    public static NodeSample From(NodeReading node) =>
        new(node.Id, node.Received, node.Capacity, node.Completed, node.Waiting, node.Draining);
}
