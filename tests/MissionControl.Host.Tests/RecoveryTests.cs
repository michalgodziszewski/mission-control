using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace MissionControl.Host.Tests;

public sealed class RecoveryTests : IAsyncLifetime
{
    private readonly WebApplication app = LocalHost.Build(port: 0);
    private readonly HttpClient client = new(new HttpClientHandler { UseProxy = false });

    public async Task InitializeAsync()
    {
        await app.StartAsync();
        client.BaseAddress = new Uri(Assert.Single(app.Urls));
        Assert.True(client.BaseAddress.IsLoopback);
    }

    public async Task DisposeAsync()
    {
        client.Dispose();
        await app.StopAsync();
        await app.DisposeAsync();
    }

    [Fact]
    public async Task GetRecovery_AlternatingChoices_ReplaysFromTheSameOverload()
    {
        Sample[] initial = [new(1, 100, 60, 60, 40), new(2, 100, 60, 60, 80)];
        Sample[] steady = [.. initial, new(3, 100, 100, 100, 80), new(4, 100, 100, 100, 80)];
        Sample[] cleared = [.. initial, new(3, 100, 140, 140, 40), new(4, 100, 140, 140, 0)];

        Assert.Equal(initial, await ReadSamples("/api/recovery"));
        Assert.Equal(steady, await ReadSamples("/api/recovery?capacity=100"));
        Assert.Equal(cleared, await ReadSamples("/api/recovery?capacity=140"));
        Assert.Equal(steady, await ReadSamples("/api/recovery?capacity=100"));
        Assert.Equal(initial, await ReadSamples("/api/recovery"));
    }

    [Theory]
    [InlineData("120")]
    [InlineData("-1")]
    [InlineData("abc")]
    [InlineData("")]
    [InlineData("100&capacity=140")]
    public async Task GetRecovery_InvalidCapacity_ReturnsValidationError(string value)
    {
        using var response = await client.GetAsync("/api/recovery?capacity=" + value);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.NotNull(problem);
        Assert.Contains("capacity", problem.Errors.Keys);
    }

    private async Task<Sample[]> ReadSamples(string path)
    {
        var samples = await client.GetFromJsonAsync<Sample[]>(path);
        Assert.NotNull(samples);
        return samples;
    }

    private sealed record Sample(long Second, int Arrivals, int Capacity, long Completed, long Waiting);
}
