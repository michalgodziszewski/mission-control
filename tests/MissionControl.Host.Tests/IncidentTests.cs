using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using MissionControl.Host;
using Xunit;

namespace MissionControl.Host.Tests;

public sealed class IncidentTests : IAsyncLifetime
{
    private readonly WebApplication _app = LocalHost.Build(0);
    private readonly HttpClient _client = new(new HttpClientHandler { UseProxy = false });

    public async Task InitializeAsync()
    {
        await _app.StartAsync();
        _client.BaseAddress = new Uri(Assert.Single(_app.Urls));
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _app.StopAsync();
        await _app.DisposeAsync();
    }

    [Theory]
    [InlineData("version=1&site=north&tick=0", "INVALID_TICK")]
    [InlineData("version=1&site=north&tick=5", "INVALID_TICK")]
    [InlineData("version=1&site=other&tick=1", "INVALID_SITE")]
    [InlineData("version=2&site=north&tick=2", "UNSUPPORTED_VERSION")]
    [InlineData("version=1&site=north&tick=2&action=scale", "EARLY_DECISION")]
    [InlineData("version=1&site=north&tick=4", "INVALID_DECISION")]
    [InlineData("version=1&site=north&tick=4&prediction=application&action=bad", "INVALID_DECISION")]
    [InlineData("version=1&site=north&tick=4&prediction=bad&action=scale", "INVALID_DECISION")]
    [InlineData("version=1&site=north&tick=1&tick=2", "INVALID_QUERY")]
    [InlineData("unknown=1", "INVALID_QUERY")]
    [InlineData("long", "QUERY_TOO_LONG")]
    public async Task InvalidInput_ReturnsStableProblemAsync(string query, string code)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        if (query == "long")
            query = new string('x', 161);
        using var result = await _client.GetAsync("/api/incident?" + query, timeout.Token);
        Assert.Equal(HttpStatusCode.BadRequest, result.StatusCode);
        Assert.Equal("application/problem+json", result.Content.Headers.ContentType?.MediaType);
        var problem = await result.Content.ReadFromJsonAsync<JsonElement>(timeout.Token);
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }

    [Fact]
    public async Task ConcurrentReplays_KeepSitesAndActionsSeparateAsync()
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        async Task<JsonElement> RunAsync(string site, string action) =>
            await _client.GetFromJsonAsync<JsonElement>(
                $"/api/incident?version=1&site={site}&tick=4&prediction=application&action={action}", timeout.Token);

        var results = await Task.WhenAll(RunAsync("north", "restore"), RunAsync("south", "scale"),
            RunAsync("north", "scale"), RunAsync("south", "restore"), RunAsync("north", "restore"));
        Assert.Equal(new[] { 0, 40, 160, 160, 0 },
            results.Select(r => r.GetProperty("frames")[3].GetProperty("waiting").GetInt32()));
        Assert.Equal("datastore", results[0].GetProperty("diagnosis").GetString());
        Assert.Equal("application", results[1].GetProperty("diagnosis").GetString());
        Assert.Equal(results[0].GetRawText(), results[4].GetRawText());
    }

    [Fact]
    public async Task PartialReplay_HidesDiagnosisAndSurvivesCancelledReadAsync()
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        const string url = "/api/incident?version=1&site=south&tick=2";
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => _client.GetAsync(url, new CancellationToken(true)));
        var result = await _client.GetFromJsonAsync<JsonElement>(url, timeout.Token);
        Assert.Equal(JsonValueKind.Null, result.GetProperty("diagnosis").ValueKind);
        var frames = result.GetProperty("frames");
        Assert.Equal(2, frames.GetArrayLength());
        Assert.Equal(80, frames[1].GetProperty("gateway").GetProperty("waiting").GetInt32());
        Assert.Equal(4, frames[1].GetProperty("links").GetArrayLength());
    }
}
