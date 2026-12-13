import { computed, onScopeDispose, ref } from "vue";
import {
  fetchSamples,
  type Capacity,
  type RecoveryError,
  type Sample,
} from "@/core/recovery";

export function useRecovery() {
  const data = ref<Sample[]>([]);
  const error = ref<RecoveryError | null>(null);
  const isLoading = ref(false);
  const attempts = ref<Partial<Record<Capacity, Sample[]>>>({});
  const alternative = computed(() => {
    const { 100: steady, 140: surge } = attempts.value;
    if (!steady || !surge) return;
    if (data.value === steady) return surge;
    if (data.value === surge) return steady;
    return undefined;
  });
  let lastChoice: Capacity | undefined;
  const lifetime = new AbortController();
  onScopeDispose(() => lifetime.abort());
  async function run(choice?: Capacity) {
    if (isLoading.value || lifetime.signal.aborted) return;
    isLoading.value = true;
    error.value = null;
    lastChoice = choice;
    const result = await fetchSamples(choice, lifetime.signal);
    if (lifetime.signal.aborted) return;
    if (result.data) {
      data.value = result.data;
      if (choice && result.data.length === 4)
        attempts.value[choice] = result.data;
    }
    error.value = result.error;
    isLoading.value = false;
  }
  void run();
  return {
    data,
    alternative,
    error,
    isLoading,
    run,
    reload: () => run(lastChoice),
  };
}
