using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace MissionControl.Host.Tests;

public sealed class RecoveryTests : IAsyncLifetime
{
    private readonly WebApplication _app = LocalHost.Build(port: 0, environmentName: Environments.Production);
    private readonly HttpClient _client = new(new HttpClientHandler { UseProxy = false });

    public async Task InitializeAsync()
    {
        _app.MapGet("/api/test-failure", ThrowTestException);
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

    private static string ThrowTestException() => throw new InvalidOperationException("private-test-detail");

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
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(timeout.Token);
        Assert.NotNull(problem);
        Assert.Equal(400, problem.Status);
        Assert.Contains("capacity", problem.Errors.Keys);
        Assert.Equal("INVALID_CAPACITY", problem.Extensions["code"]?.ToString());
    }

    [Theory]
    [InlineData("GET", "/api/missing", HttpStatusCode.NotFound)]
    [InlineData("POST", "/api/recovery", HttpStatusCode.MethodNotAllowed)]
    [InlineData("GET", "/api/test-failure", HttpStatusCode.InternalServerError)]
    public async Task Api_ProductionFailure_ReturnsProblemDetails(string method, string path, HttpStatusCode status)
    {
        Assert.True(_app.Environment.IsProduction());
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        using var response = await _client.SendAsync(request, timeout.Token);

        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        if (status == HttpStatusCode.MethodNotAllowed)
            Assert.Contains("GET", response.Content.Headers.Allow);

        var body = await response.Content.ReadAsStringAsync(timeout.Token);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(timeout.Token);
        Assert.NotNull(problem);
        Assert.Equal((int)status, problem.Status);
        Assert.False(string.IsNullOrWhiteSpace(problem.Title));
        Assert.DoesNotContain("private-test-detail", body);
        Assert.DoesNotContain(nameof(InvalidOperationException), body);
        Assert.DoesNotContain(nameof(ThrowTestException), body);
    }

    private async Task<IReadOnlyList<Sample>> ReadSamplesAsync(string path, CancellationToken cancellationToken)
    {
        var samples = await _client.GetFromJsonAsync<Sample[]>(path, cancellationToken);
        Assert.NotNull(samples);
        return samples;
    }

    private sealed record Sample(long Second, int Arrivals, int Capacity, long Completed, long Waiting);
}
