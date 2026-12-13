import { z } from "zod";

export type Capacity = 100 | 140;
const count = z.int().nonnegative();
const sample = z.object({
  second: z.int().positive(),
  arrivals: count,
  capacity: count,
  completed: count,
  waiting: count,
});
export type Sample = z.infer<typeof sample>;
const capacityProblem = z.object({ code: z.literal("INVALID_CAPACITY") });
export type RecoveryError =
  "offline" | "server" | "invalid" | "invalidCapacity" | "timeout";
export type Result =
  { data: Sample[]; error: null } | { data: null; error: RecoveryError };

export async function fetchSamples(
  capacity?: Capacity,
  signal?: AbortSignal,
): Promise<Result> {
  const url = "/api/recovery" + (capacity ? "?capacity=" + capacity : "");
  const deadline = AbortSignal.timeout(8000);
  try {
    const response = await fetch(url, {
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      cache: "no-store",
    });
    if (response.status === 400) {
      const problem = await response.json().catch(() => null);
      if (deadline.aborted) return { data: null, error: "timeout" };
      return {
        data: null,
        error: capacityProblem.safeParse(problem).success
          ? "invalidCapacity"
          : "server",
      };
    }
    if (!response.ok) return { data: null, error: "server" };
    const rows = z.array(sample).safeParse(await response.json());
    if (
      !rows.success ||
      (rows.data.length && rows.data.length !== (capacity ? 4 : 2)) ||
      rows.data.some((row, i) => row.second !== i + 1)
    )
      return { data: null, error: "invalid" };
    return { data: rows.data, error: null };
  } catch (error) {
    if (deadline.aborted) return { data: null, error: "timeout" };
    return {
      data: null,
      error: error instanceof SyntaxError ? "invalid" : "offline",
    };
  }
}
