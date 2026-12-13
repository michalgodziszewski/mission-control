using System.Net;

namespace MissionControl.Host;

public static class LocalHost
{
    public static WebApplication Build(int port = 5186)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
        });
        builder.WebHost.PreferHostingUrls(false);
        builder.WebHost.ConfigureKestrel(options =>
        {
            // Do not add listeners from environment-specific Kestrel configuration.
            options.Configure(new ConfigurationBuilder().Build(), reloadOnChange: false);
            options.Listen(IPAddress.Loopback, port);
        });

        var app = builder.Build();
        app.UseDefaultFiles();
        app.UseStaticFiles();
        app.MapGet("/api/recovery", GetRecovery);
        return app;
    }

    private static IResult GetRecovery(HttpRequest request)
    {
        if (!request.Query.TryGetValue("capacity", out var capacity))
            return Results.Ok(RecoveryExperiment.Run());

        return capacity.ToString() switch
        {
            "100" => Results.Ok(RecoveryExperiment.Run(100)),
            "140" => Results.Ok(RecoveryExperiment.Run(140)),
            _ => Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["capacity"] = ["Choose 100 or 140, or omit capacity for the initial two seconds."]
            })
        };
    }
}
