<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import RecoveryScreen from "@/features/recovery/RecoveryScreen.vue";
import IncidentScreen from "@/features/incident/IncidentScreen.vue";

const incident = ref(false);
const { t } = useI18n();
function switchIncident(next: boolean) {
  incident.value = next;
  document.title = next ? t("incident.title") : t("app.title");
}
</script>

<template>
  <IncidentScreen v-if="incident" @back="switchIncident(false)" />
  <RecoveryScreen v-else @next="switchIncident(true)" />
</template>
