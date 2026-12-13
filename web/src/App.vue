<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import RecoveryScreen from "@/features/recovery/RecoveryScreen.vue";
import IncidentScreen from "@/features/incident/IncidentScreen.vue";

const BuildingTour = defineAsyncComponent(
  () => import("@/features/building/BuildingTour.vue"),
);
const tour = ref(false);
const incident = ref(false);
const { t } = useI18n();
function switchIncident(next: boolean) {
  incident.value = next;
  document.title = next ? t("incident.title") : t("app.title");
}
</script>

<template>
  <BuildingTour v-if="tour" @exit="tour = false" />
  <IncidentScreen v-else-if="incident" @back="switchIncident(false)" />
  <RecoveryScreen v-else @tour="tour = true" @next="switchIncident(true)" />
</template>
