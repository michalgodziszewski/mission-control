# Checkout APIs

[Field guide](README.md) · [Request flow](architecture.md) · [Queue arithmetic](simulation.md)

[Start the host](../README.md#play-offline), then use a second terminal.
Each **GET /api/recovery** computes a fresh run. The server stores no
player session. Repeating an identical choice returns the same samples.

## Read the history

```sh
api=http://127.0.0.1:5186/api
curl -i "$api/recovery"
curl -i "$api/recovery?capacity=100"
curl -i "$api/recovery?capacity=140"
```

All three return **200** with `application/json`. The body is a JSON array
in time order. The optional query parameter takes one literal value,
`100` or `140`, for both recovery steps.

| Query | In the game | Waiting at the end of each second |
| --- | --- | --- |
| Omitted | Start or Try again | 40, 80 |
| `?capacity=100` | Match demand | 40, 80, 80, 80 |
| `?capacity=140` | Add capacity | 40, 80, 40, 0 |

The complete response with the parameter omitted is shared by the first
two steps of every run.

```json
[
  {"second":1,"arrivals":100,"capacity":60,"completed":60,"waiting":40},
  {"second":2,"arrivals":100,"capacity":60,"completed":60,"waiting":80}
]
```

| Integer field | Meaning | Unit |
| --- | --- | --- |
| `second` | End of the step, starting at 1 | simulated seconds |
| `arrivals` | Work admitted during the step | requests in one second |
| `capacity` | Maximum processing rate | requests per second |
| `completed` | Work actually finished, including queued work | requests in one second |
| `waiting` | Work left at the end of the step | requests |

## Inspect failures

Use the quoted URLs so the shell passes both query values to the host.

```sh
api=http://127.0.0.1:5186/api
curl -i "$api/recovery?capacity="
curl -i "$api/recovery?capacity=120"
curl -i "$api/recovery?capacity=100&capacity=140"
curl -i "$api/missing"
curl -i -X POST "$api/recovery"
```

With the default curl headers these responses use `application/problem+json`.
Read the numeric `status` and a human-readable `title`. Diagnostic fields
such as `traceId` can change between requests.

| Input | Status | What to check |
| --- | ---: | --- |
| Empty, unsupported or repeated capacity | 400 | `code` is `INVALID_CAPACITY`. The `errors.capacity` array contains a message. |
| Missing API path | 404 | Check the path. |
| POST to the recovery endpoint | 405 | The `Allow` header includes `GET`. |

A missing parameter starts the experiment. An empty value sends an invalid
choice. On `INVALID_CAPACITY`, offer a reset before asking the player to choose
again. Branch on the code so changes to the message do not break recovery.

The [HTTP tests](../tests/MissionControl.Host.Tests/RecoveryTests.cs) also
exercise a 500 response using a test-only exception. The production error
handler keeps exception details out of the problem body. No public failure
route is required.

## Incident 02

Each **GET /api/incident** replays one site from the start through the requested
second. Use each parameter once. Names and values below use lowercase.

```sh
api=http://127.0.0.1:5186/api
curl -i "$api/incident?version=1&site=north&tick=2"
curl -i "$api/incident?version=1&site=north&tick=4&prediction=application&action=restore"
curl -i "$api/incident?version=1&site=south&tick=4&prediction=application&action=scale"
curl -i "$api/incident?version=1&site=south&tick=3"
```

- Send version `1`, site `north` or `south` and tick `1` through `4`.
- At ticks 1 and 2 omit both decision fields. At ticks 3 and 4 include
  `prediction=application` or `prediction=datastore` and `action=scale`
  or `action=restore`. Only the action changes capacity.
- A 200 response contains `version`, `site`, `seed` (71), `frames` and
  `diagnosis`. Frames are ordered by `second`. Each includes total `waiting`,
  node readings under `gateway`, `replicas` and `store`, plus directed
  `links` with `from`, `to` and `requests`. Counts describe one interval.
  Waiting is the backlog at the end of that interval.

| Example | Status | Expected result |
| --- | ---: | --- |
| North handover | 200 | `frames[1].store.waiting` is 80. Diagnosis stays null through tick 3. |
| North restore | 200 | Waiting falls to 0. Diagnosis is `datastore` despite the prediction. |
| South scale | 200 | Waiting falls to 40. Diagnosis is `application`. |
| South without a decision | 400 | `code` is `INVALID_DECISION`. |

A 400 response uses `application/problem+json`. Read the top-level `code`.
Queries longer than 160 characters including the leading question mark yield
`QUERY_TOO_LONG`. Unknown or repeated keys yield `INVALID_QUERY`. Check the
required fields for `UNSUPPORTED_VERSION`, `INVALID_SITE` or `INVALID_TICK`.
Decision fields sent before tick 3 yield `EARLY_DECISION`. Missing or
unsupported decision values after handover yield `INVALID_DECISION`.
