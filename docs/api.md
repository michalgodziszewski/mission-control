# Recovery API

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
