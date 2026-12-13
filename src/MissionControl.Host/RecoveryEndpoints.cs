using Microsoft.AspNetCore.Http.HttpResults;

namespace MissionControl.Host;

internal static class RecoveryEndpoints
{
    public static void MapRecoveryEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/recovery", GetRecovery);
    }

    private static Results<Ok<IReadOnlyList<RecoverySample>>, ValidationProblem> GetRecovery(HttpRequest request)
    {
        if (!request.Query.TryGetValue("capacity", out var capacity))
            return TypedResults.Ok(RecoveryExperiment.Run());

        return capacity switch
        {
            ["100"] => TypedResults.Ok(RecoveryExperiment.Run(100)),
            ["140"] => TypedResults.Ok(RecoveryExperiment.Run(140)),
            _ => TypedResults.ValidationProblem(
                new Dictionary<string, string[]>
                {
                    ["capacity"] = ["Choose 100 or 140, or omit capacity for the initial two seconds."]
                },
                extensions: new Dictionary<string, object?> { ["code"] = "INVALID_CAPACITY" })
        };
    }
}
