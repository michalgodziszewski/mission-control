using MissionControl.Host;

await using var app = LocalHost.Build();
await app.RunAsync();
