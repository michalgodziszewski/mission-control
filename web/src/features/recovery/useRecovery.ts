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
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  async function run(choice?: Capacity) {
    if (isLoading.value) return;
    isLoading.value = true;
    error.value = null;
    lastChoice = choice;
    const result = await fetchSamples(choice);
    if (disposed) return;
    if (result.data) data.value = result.data;
    error.value = result.error;
    isLoading.value = false;
  }
  void run();
  return { data, error, isLoading, run, reload: () => run(lastChoice) };
}
