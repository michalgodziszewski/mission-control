import { z } from "zod";

export type Site = "north" | "south";
export type Tier = "application" | "datastore";
export type Action = "scale" | "restore";
export type Decision = { prediction: Tier; action: Action };
const count = z.int().nonnegative();
const node = z.object({
  id: z.string(),
  received: count,
  capacity: count,
  completed: count,
  waiting: count,
  draining: z.boolean(),
});
const frame = z.object({
  second: count,
  waiting: count,
  gateway: node,
  replicas: z.array(node).min(2).max(3),
  store: node,
  links: z.array(
    z.object({ from: z.string(), to: z.string(), requests: count }),
  ),
});
const replay = z.object({
  version: z.literal(1),
  site: z.enum(["north", "south"]),
  seed: z.int(),
  frames: z.array(frame),
  diagnosis: z.enum(["datastore", "application"]).nullable(),
});
export type Replay = z.infer<typeof replay>;
export type Frame = z.infer<typeof frame>;
export type NodeReading = z.infer<typeof node>;

export async function readIncident(
  site: Site,
  decision: Decision | undefined,
  signal: AbortSignal,
): Promise<Replay | null> {
  const tick = decision ? 4 : 2;
  const query = new URLSearchParams({
    version: "1",
    site,
    tick: String(tick),
    ...decision,
  });
  try {
    const response = await fetch("/api/incident?" + query.toString(), {
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    });
    if (!response.ok) return null;
    const parsed = replay.safeParse(await response.json());
    if (!parsed.success) return null;
    const run = parsed.data;
    if (
      run.site !== site ||
      run.frames.length !== tick ||
      Boolean(run.diagnosis) !== Boolean(decision)
    )
      return null;
    if (
      run.frames.some(
        (f, i) =>
          f.second !== i + 1 ||
          f.gateway.id !== "gateway" ||
          f.store.id !== "store" ||
          f.waiting !==
            f.gateway.waiting +
              f.store.waiting +
              f.replicas.reduce((sum, r) => sum + r.waiting, 0),
      )
    )
      return null;
    return run;
  } catch {
    return null;
  }
}
