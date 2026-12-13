using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace MissionControl.Host.Tests;

public sealed class RecoveryTests : IAsyncLifetime
{
    private readonly WebApplication _app = LocalHost.Build(port: 0);
    private readonly HttpClient _client = new(new HttpClientHandler { UseProxy = false });

    public async Task InitializeAsync()
    {
        await _app.StartAsync();
        _client.BaseAddress = new Uri(Assert.Single(_app.Urls));
        Assert.True(_client.BaseAddress.IsLoopback);
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _app.StopAsync();
        await _app.DisposeAsync();
    }

    [Fact]
    public async Task GetRecovery_AlternatingChoices_ReplaysFromTheSameOverload()
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        Sample[] initial = [new(1, 100, 60, 60, 40), new(2, 100, 60, 60, 80)];
        Sample[] steady = [.. initial, new(3, 100, 100, 100, 80), new(4, 100, 100, 100, 80)];
        Sample[] cleared = [.. initial, new(3, 100, 140, 140, 40), new(4, 100, 140, 140, 0)];

        Assert.Equal(initial, await ReadSamplesAsync("/api/recovery", timeout.Token));
        Assert.Equal(steady, await ReadSamplesAsync("/api/recovery?capacity=100", timeout.Token));
        Assert.Equal(cleared, await ReadSamplesAsync("/api/recovery?capacity=140", timeout.Token));
        Assert.Equal(steady, await ReadSamplesAsync("/api/recovery?capacity=100", timeout.Token));
        Assert.Equal(initial, await ReadSamplesAsync("/api/recovery", timeout.Token));
    }

    [Theory]
    [InlineData("120")]
    [InlineData("-1")]
    [InlineData("abc")]
    [InlineData("")]
    [InlineData("100&capacity=140")]
    public async Task GetRecovery_InvalidCapacity_ReturnsValidationError(string value)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        using var response = await _client.GetAsync("/api/recovery?capacity=" + value, timeout.Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(timeout.Token);
        Assert.NotNull(problem);
        Assert.Contains("capacity", problem.Errors.Keys);
    }

    private async Task<IReadOnlyList<Sample>> ReadSamplesAsync(string path, CancellationToken cancellationToken)
    {
        var samples = await _client.GetFromJsonAsync<Sample[]>(path, cancellationToken);
        Assert.NotNull(samples);
        return samples;
    }

    private sealed record Sample(long Second, int Arrivals, int Capacity, long Completed, long Waiting);
}
