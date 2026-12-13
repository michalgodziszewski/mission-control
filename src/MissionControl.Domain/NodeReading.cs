namespace MissionControl.Domain;

public sealed record NodeReading(string Id, int Received, int Capacity, int Completed, int Waiting, bool Draining);
