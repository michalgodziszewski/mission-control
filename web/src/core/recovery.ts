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
export type RecoveryError = "offline" | "server" | "invalid";
export type Result =
  { data: Sample[]; error: null } | { data: null; error: RecoveryError };

export async function fetchSamples(capacity?: Capacity): Promise<Result> {
  const url = "/api/recovery" + (capacity ? "?capacity=" + capacity : "");
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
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
    return {
      data: null,
      error: error instanceof SyntaxError ? "invalid" : "offline",
    };
  }
}
