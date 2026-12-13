import { effectScope } from "vue";
import { afterEach, expect, test, vi } from "vitest";
import { useRecovery } from "./useRecovery";

afterEach(() => vi.unstubAllGlobals());

test("a response arriving after disposal cannot replace the last reading", async () => {
  const initial = [1, 2].map((second) => ({
    second,
    arrivals: 100,
    capacity: 60,
    completed: 60,
    waiting: second * 40,
  }));
  let finish: (response: Response) => void = () => {};
  const late = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(initial))
      .mockReturnValueOnce(late),
  );

  const scope = effectScope();
  const recovery = scope.run(useRecovery);
  if (!recovery) throw new Error("Inactive scope");
  await vi.waitFor(() => expect(recovery.data.value).toEqual(initial));
  const pending = recovery.run(140);
  scope.stop();
  finish(Response.json([]));
  await pending;

  expect(recovery.data.value).toEqual(initial);
  expect(recovery.error.value).toBeNull();
});
