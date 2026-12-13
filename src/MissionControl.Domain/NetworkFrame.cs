using System.Collections.Generic;
using System.Linq;

namespace MissionControl.Domain;

public sealed record NetworkFrame(int Second, NodeReading Gateway, IReadOnlyList<NodeReading> Replicas,
    NodeReading Store, IReadOnlyList<ServiceLink> Links)
{
    public int Waiting => checked(Gateway.Waiting + Replicas.Sum(r => r.Waiting) + Store.Waiting);
}
