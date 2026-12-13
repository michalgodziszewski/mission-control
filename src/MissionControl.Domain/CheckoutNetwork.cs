using System;
using System.Collections.Generic;
using System.Linq;

namespace MissionControl.Domain;

public static class CheckoutNetwork
{
    public const string Gateway = "gateway";
    public const string Store = "store";

    public static NetworkFrame Advance(int second, int arrivals, int gatewayQueue, int storeQueue,
        int storeCapacity, IEnumerable<Replica> replicas)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(second);
        ArgumentOutOfRangeException.ThrowIfNegative(arrivals);
        ArgumentOutOfRangeException.ThrowIfNegative(gatewayQueue);
        ArgumentOutOfRangeException.ThrowIfNegative(storeQueue);
        ArgumentOutOfRangeException.ThrowIfNegative(storeCapacity);
        var nodes = replicas.OrderBy(node => node.Id, StringComparer.Ordinal).ToArray();
        var ids = new HashSet<string>(StringComparer.Ordinal) { Gateway, Store };
        foreach (var node in nodes)
        {
            if (string.IsNullOrWhiteSpace(node.Id) || !ids.Add(node.Id) || node.Target != Store
                || node.Capacity < 0 || node.Assigned < 0 || node.Weight <= 0)
                throw new ArgumentException("Invalid route, replica or weight.", nameof(replicas));
        }

        // Old and new work share a FIFO backlog. Only dispatch into available slots.
        var available = checked(gatewayQueue + arrivals);
        var slots = nodes.Select(node => node.Draining ? 0 : Math.Max(0, node.Capacity - node.Assigned)).ToArray();
        var allocation = Allocate(nodes, slots, available);
        var sent = allocation.Sum();
        var gateway = new NodeReading(Gateway, arrivals, slots.Sum(), sent, available - sent, false);
        var readings = new List<NodeReading>();
        var links = new List<ServiceLink>();
        for (var i = 0; i < nodes.Length; i++)
        {
            var node = nodes[i];
            var pending = checked(node.Assigned + allocation[i]);
            var processed = Math.Min(pending, node.Capacity);
            readings.Add(new(node.Id, allocation[i], node.Capacity, processed, pending - processed, node.Draining));
            links.Add(new(Gateway, node.Id, allocation[i]));
            links.Add(new(node.Id, Store, processed));
        }

        var incoming = readings.Sum(r => r.Completed);
        var work = checked(storeQueue + incoming);
        var finished = Math.Min(storeCapacity, work);
        var store = new NodeReading(Store, incoming, storeCapacity, finished, work - finished, false);
        return new(second, gateway, readings.AsReadOnly(), store, links.AsReadOnly());
    }

    // Largest remainders break ties by stable ID. Recompute shares when a node fills up.
    private static int[] Allocate(Replica[] nodes, int[] slots, int demand)
    {
        var assigned = new int[nodes.Length];
        var remaining = Math.Min(demand, slots.Sum());
        while (remaining > 0)
        {
            var active = Enumerable.Range(0, nodes.Length).Where(i => slots[i] > assigned[i]).ToArray();
            var total = active.Sum(i => (long)nodes[i].Weight);
            var quota = remaining;
            long Share(int i) => (long)quota * nodes[i].Weight;
            foreach (var i in active)
            {
                var count = Math.Min((int)(Share(i) / total), slots[i] - assigned[i]);
                assigned[i] += count;
                remaining -= count;
            }

            if (active.Any(i => assigned[i] == slots[i]))
                continue;

            foreach (var i in active.OrderByDescending(i => Share(i) % total).Take(remaining))
            {
                assigned[i]++;
                remaining--;
            }
        }

        return assigned;
    }
}
