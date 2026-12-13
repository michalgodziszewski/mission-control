import { onScopeDispose, ref } from "vue";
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
    if (result.data) data.value = result.data;
    error.value = result.error;
    isLoading.value = false;
  }
  void run();
  return { data, error, isLoading, run, reload: () => run(lastChoice) };
}
