import { computed, ref, onScopeDispose } from "vue";
import {
  readIncident,
  type Replay,
  type Decision,
  type Site,
} from "@/core/incident";

export function useIncident() {
  const site = ref<Site>("north");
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
  function inspect(tick: number) {
    stop();
    second.value = tick;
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
        second.value++;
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
