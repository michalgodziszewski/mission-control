using System.Collections.Generic;
using System.Linq;
using System.Threading;
using Microsoft.AspNetCore.Http.HttpResults;
using MissionControl.Domain;

namespace MissionControl.Host;

internal static class IncidentEndpoints
{
    public static void MapIncidentEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/incident", GetIncident);
    }

    private static Results<Ok<IncidentResponse>, ProblemHttpResult> GetIncident(
        HttpRequest request, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (request.QueryString.Value?.Length > 160)
            return Invalid("QUERY_TOO_LONG");

        var query = request.Query;
        if (query.Any(pair => pair.Value.Count != 1 ||
            pair.Key is not ("site" or "version" or "tick" or "prediction" or "action")))
            return Invalid("INVALID_QUERY");

        if (query["version"] is not ["1"])
            return Invalid("UNSUPPORTED_VERSION");

        var site = query["site"].ToString();
        if (site is not ("north" or "south"))
            return Invalid("INVALID_SITE");

        var tick = query["tick"].ToString();
        if (tick is not ("1" or "2" or "3" or "4"))
            return Invalid("INVALID_TICK");

        var through = tick[0] - '0';
        var prediction = query["prediction"].ToString();
        var action = query["action"].ToString();
        if (through <= CheckoutIncident.Handover)
        {
            if (query.ContainsKey("prediction") || query.ContainsKey("action"))
                return Invalid("EARLY_DECISION");
        }
        else if (prediction is not ("application" or "datastore") || action is not ("scale" or "restore"))
            return Invalid("INVALID_DECISION");

        var replay = IncidentReplay.Run(site, through, prediction, action, cancellationToken);
        return TypedResults.Ok(replay);
    }

    private static ProblemHttpResult Invalid(string code) =>
        TypedResults.Problem(statusCode: StatusCodes.Status400BadRequest, title: "Invalid incident replay",
            extensions: new Dictionary<string, object?> { ["code"] = code });
}
