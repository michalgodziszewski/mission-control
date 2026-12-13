using System.Net;

namespace MissionControl.Host;

public static class LocalHost
{
    public static WebApplication Build(int port = 5186, string? environmentName = null)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = environmentName,
            WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
        });
        builder.WebHost.PreferHostingUrls(false);
        builder.WebHost.ConfigureKestrel(options =>
        {
            // Do not add listeners from environment-specific Kestrel configuration.
            options.Configure(new ConfigurationBuilder().Build(), reloadOnChange: false);
            options.Listen(IPAddress.Loopback, port);
        });

        builder.Services.AddProblemDetails();

        var app = builder.Build();
        app.UseWhen(context => context.Request.Path.StartsWithSegments("/api"), api =>
        {
            api.UseExceptionHandler();
            api.UseStatusCodePages();
        });
        app.UseDefaultFiles();
        app.UseStaticFiles();
        app.MapRecoveryEndpoints();
        app.MapIncidentEndpoints();
        return app;
    }
}
