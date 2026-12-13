<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Database, Network, Router, Server, ArrowRight } from "@lucide/vue";
import type { Frame, NodeReading } from "@/core/incident";
const { frame } = defineProps<{ frame: Frame }>();
const { t, n } = useI18n();
const selected = ref("gateway");
const nodes = computed(() => [frame.gateway, ...frame.replicas, frame.store]);
const active = computed(
  () => nodes.value.find((node) => node.id === selected.value) ?? frame.gateway,
);
function label(node: NodeReading) {
  if (node.id === "gateway") return t("incident.gateway");
  if (node.id === "store") return t("incident.store");
  return node.id;
}
const positions = computed(() =>
  nodes.value.map((node) => {
    const i = frame.replicas.indexOf(node);
    const x = node === frame.gateway ? 16 : node === frame.store ? 84 : 50;
    const y = i === -1 ? 50 : ((i + 0.5) * 100) / frame.replicas.length;
    return {
      node,
      x,
      y,
      name: label(node),
      icon: x === 16 ? Router : x === 84 ? Database : Server,
    };
  }),
);
const paths = computed(() =>
  frame.links
    .map((link) => {
      const start = positions.value.find((item) => item.node.id === link.from);
      const end = positions.value.find((item) => item.node.id === link.to);
      if (!start || !end) return null;
      const mid = (start.x + end.x) / 2;
      return {
        ...link,
        d: `M${start.x} ${start.y} C${mid} ${start.y} ${mid} ${end.y} ${end.x} ${end.y}`,
      };
    })
    .filter((p) => p !== null),
);
const stats = computed(() => [
  { label: t("incident.received"), value: active.value.received },
  {
    label:
      active.value === frame.gateway
        ? t("incident.dispatch")
        : t("incident.capacity"),
    value: active.value.capacity,
  },
  {
    label:
      active.value === frame.store
        ? t("incident.completed")
        : t("incident.processed"),
    value: active.value.completed,
  },
  { label: t("recovery.pending"), value: active.value.waiting },
]);
</script>
<template>
  <section class="topology" :aria-label="t('incident.map')">
    <div class="row heading">
      <h2><Network :size="18" />{{ t("incident.map") }}</h2>
      <small>{{ t("incident.hint") }}</small>
    </div>
    <div class="field" :class="{ expanded: frame.replicas.length === 3 }">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <g v-for="pipe in paths" :key="pipe.from + pipe.to">
          <path :d="pipe.d" stroke="#396074" />
          <path
            v-if="pipe.requests"
            :d="pipe.d"
            class="signal"
            stroke="currentColor"
            :style="{ animationDuration: 90 / pipe.requests + 's' }"
          />
        </g>
      </svg>
      <button
        v-for="{ node, x, y, name, icon } in positions"
        :key="node.id"
        type="button"
        class="machine"
        :class="{ hot: node.waiting > 0 }"
        :style="{ left: x + '%', top: y + '%' }"
        :aria-label="t('incident.inspect', { name })"
        :aria-pressed="active.id === node.id"
        @click="selected = node.id"
      >
        <component :is="icon" :size="21" />
        <span>{{ name }}</span><small>{{
          t("incident.queue", { count: n(node.waiting, "count") })
        }}</small>
      </button>
    </div>
    <div class="detail" aria-live="polite">
      <div class="row">
        <strong><ArrowRight :size="15" /> {{ label(active) }}</strong>
        <small>{{
          t("incident.time", { value: n(frame.second, "clock") })
        }}</small>
      </div>
      <dl>
        <div v-for="(stat, index) in stats" :key="stat.label">
          <dt>{{ stat.label }}</dt>
          <dd>
            {{ n(stat.value, "count") }}
            <small v-if="index !== 3">{{ t("incident.rate") }}</small>
          </dd>
        </div>
      </dl>
    </div>
    <details>
      <summary>{{ t("incident.flow") }}</summary>
      <ul>
        <li v-for="link in frame.links" :key="link.from + link.to">
          {{
            t("incident.link", {
              from: link.from,
              to: link.to,
              value: n(link.requests, "count"),
            })
          }}
        </li>
      </ul>
    </details>
  </section>
</template>
<style scoped>
.topology {
  overflow: hidden;
}

.heading {
  padding: 16px 14px 0;
}

h2 {
  font-size: 16px;
}

.heading small {
  font-size: 10px;
}

.field {
  position: relative;
  height: 222px;
  isolation: isolate;
  background: radial-gradient(ellipse at center, #15354b77, transparent 70%);
}

.expanded {
  height: 310px;
}

.field::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(#415774 1px, transparent 1px);
  background-size: 16px 16px;
  mask-image: linear-gradient(transparent, #0007 12%, #0007 90%, transparent);
}

.field > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--mint);
}

path {
  fill: none;
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.signal {
  stroke-dasharray: 6 22;
  animation: route 2s linear infinite;
  filter: drop-shadow(0 0 4px var(--mint));
}

@keyframes route {
  to {
    stroke-dashoffset: -56;
  }
}

.machine {
  --node: #74dfd1;

  position: absolute;
  transform: translate(-50%, -50%);
  flex-direction: column;
  gap: 4px;
  width: 28%;
  max-width: 155px;
  height: 80px;
  font: 500 11px var(--mono);
  letter-spacing: -0.3px;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid #3e6475;
  background: linear-gradient(150deg, #1d3748, #10202f);
  box-shadow:
    0 4px #071018,
    0 6px #274252,
    0 11px 20px #0006;
}

.machine.hot {
  --node: var(--amber);

  background: linear-gradient(145deg, #46301e, #241f20);
  border-color: #b37234;
  box-shadow:
    0 4px #20160f,
    0 6px #79552f,
    0 0 32px #ffa03720;
}

.machine svg,
.machine small {
  color: var(--node);
}

.machine[aria-pressed="true"],
.machine:hover {
  outline: 2px solid var(--node);
  outline-offset: 3px;
}

.machine:focus-visible {
  outline: 3px solid white;
  outline-offset: 4px;
}

.detail {
  margin: 0 12px;
  border-top: 1px solid var(--line);
  padding: 12px 0;
}

strong {
  color: var(--mint);
  display: flex;
  align-items: center;
  gap: 6px;
  font: 500 13px var(--mono);
}

dl {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin: 12px 0 0;
  gap: 4px;
}

dt {
  font-size: 11px;
  color: var(--muted);
}

dd {
  margin: 5px 0 0;
  font: 500 16px var(--mono);
}

.detail dd small {
  display: block;
  font-size: 10px;
}

summary {
  cursor: pointer;
  line-height: 44px;
  font-size: 13px;
  color: var(--muted);
}

details {
  margin: 0 12px;
  border-top: 1px solid var(--line);
}

ul {
  padding: 0 0 4px;
  list-style: none;
  font: 12px/1.8 var(--mono);
  margin: 0;
}

@media (width >= 600px) {
  .heading {
    padding: 20px 24px 0;
  }

  h2 {
    font-size: 19px;
  }

  .heading small {
    font-size: 12px;
  }

  .field {
    height: 288px;
  }

  .expanded {
    height: 348px;
  }

  .machine {
    height: 90px;
    font-size: 15px;
    gap: 6px;
  }

  .machine small {
    font-size: 12px;
  }

  .detail,
  details {
    margin: 0 24px;
  }

  dt {
    font-size: 13px;
  }

  dd {
    font-size: 21px;
  }

  .detail dd small {
    display: inline;
  }
}
</style>
