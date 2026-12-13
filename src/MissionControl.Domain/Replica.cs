namespace MissionControl.Domain;

/// <summary>Assigned work stays with its owner while the node drains.</summary>
public sealed record Replica(string Id, int Capacity, int Weight = 1, bool Draining = false,
    int Assigned = 0, string Target = CheckoutNetwork.Store);
