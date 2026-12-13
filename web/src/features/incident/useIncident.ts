import type { Action, Tier } from "@/core/incident";
import { computed, ref, onScopeDispose } from "vue";
import {
  readIncident,
  type Replay,
  type Decision,
  type Site,
} from "@/core/incident";

export type Attempt = { action: Action; completed: number; waiting: number };
type SiteRecord = {
  firstPrediction?: Tier;
  attempts: Partial<Record<Action, Attempt>>;
};
export function useIncident() {
  const site = ref<Site>("north");
  const records = ref<Record<Site, SiteRecord>>({
    north: { attempts: {} },
    south: { attempts: {} },
  });
  const record = computed(() => records.value[site.value]);
  const run = ref<Replay>();
  const decision = ref<Decision>();
  const second = ref(2);
  const current = computed(() => run.value?.frames[second.value - 1]);
  const playing = ref(false);
  const fast = ref(false);
  const busy = ref(false);
  const failed = ref(false);
  const lifetime = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  function stop() {
    clearTimeout(timer);
    playing.value = false;
  }
  function show(tick: number) {
    second.value = tick;
    if (tick !== 4 || !decision.value || !run.value || !current.value) return;
    const { action, prediction } = decision.value;
    record.value.firstPrediction ??= prediction;
    record.value.attempts[action] = {
      action,
      waiting: current.value.waiting,
      completed: run.value.frames.reduce(
        (sum, frame) => sum + frame.store.completed,
        0,
      ),
    };
  }
  function inspect(tick: number) {
    stop();
    show(tick);
  }
  function step() {
    const last = run.value?.frames.length ?? 2;
    inspect(second.value === last ? 1 : second.value + 1);
  }
  function play() {
    const last = run.value?.frames.length ?? 2;
    if (second.value === last) second.value = 1;
    playing.value = true;
    timer = setTimeout(
      () => {
        show(second.value + 1);
        if (second.value === last) stop();
        else play();
      },
      fast.value ? 500 : 1000,
    );
  }
  function toggleSpeed() {
    fast.value = !fast.value;
    if (playing.value) {
      stop();
      play();
    }
  }
  async function load(target: Site, choice?: Decision) {
    if (busy.value) return;
    stop();
    busy.value = true;
    failed.value = false;
    site.value = target;
    decision.value = choice;
    run.value = undefined;
    const result = await readIncident(target, choice, lifetime.signal);
    if (lifetime.signal.aborted) return;
    busy.value = false;
    if (!result) {
      failed.value = true;
      return;
    }
    run.value = result;
    second.value = choice ? 3 : 2;
    if (choice) play();
  }
  onScopeDispose(() => {
    stop();
    lifetime.abort();
  });
  void load(site.value);
  return {
    record,
    site,
    run,
    decision,
    second,
    current,
    playing,
    fast,
    busy,
    failed,
    stop,
    inspect,
    step,
    play,
    toggleSpeed,
    load,
  };
}
