<script setup lang="ts">
import { computed } from "vue";
import type { Sample } from "@/core/recovery";
const { reading } = defineProps<{ reading: Sample }>();
const segments = computed(() =>
  Array.from({ length: 8 }, (_, i) => ({
    x: 212 + i * 13,
    active: reading.waiting > i * 10,
    delay: (reading.waiting > i * 10 ? i : 7 - i) * 35 + "ms",
  })),
);
const pace = computed(() => ({
  animationDuration: 240 / Math.max(1, reading.completed) + "s",
}));
</script>

<template>
  <svg
    class="rack"
    viewBox="0 0 800 174"
    aria-hidden="true"
    :class="{ clear: reading.waiting === 0 }"
  >
    <defs>
      <pattern id="grid" width="48" height="24" patternUnits="userSpaceOnUse">
        <path
          d="M0 0 48 24M48 0 0 24"
          fill="none"
          stroke="#30455b"
          stroke-width=".65"
        />
      </pattern>
      <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#55718b" />
        <stop offset="1" stop-color="#1b2c41" />
      </linearGradient>
      <linearGradient id="front">
        <stop stop-color="#1d3148" />
        <stop offset="1" stop-color="#344b61" />
      </linearGradient>
      <radialGradient id="halo">
        <stop stop-color="#23516b" stop-opacity=".85" />
        <stop offset="1" stop-color="#0e1621" stop-opacity="0" />
      </radialGradient>
      <path id="outbound" d="M400 120 H548 L588 100 H668" fill="none" />
      <path id="wire" d="M132 100 H212 L252 120 H400" fill="none" />
      <g id="unit">
        <path d="M-64 0 0-32 64 0 0 32Z" fill="url(#top)" stroke="#819bb3" />
        <path d="M-64 0 0 32V48L-64 16Z" fill="url(#front)" stroke="#5d778f" />
        <path d="M0 32 64 0V16L0 48Z" fill="#121e2c" stroke="#415976" />
        <path
          d="M-60 17 0 47 60 17"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="glow"
        />
        <g transform="translate(-58 6) skewY(26.56)">
          <rect width="52" height="7" rx="1" fill="#09121d" />
          <rect
            v-for="i in 8"
            :key="i"
            :x="i * 3"
            y="1"
            width="1.5"
            height="5"
            fill="#41556b"
          />
          <rect x="36" y="2" height="3" width="4" fill="#6ef3db" />
          <rect
            x="43"
            y="2"
            height="3"
            width="6"
            fill="currentColor"
            class="glow"
          />
        </g>
        <g transform="translate(6 33) skewY(-26.56)">
          <rect
            v-for="i in 13"
            :key="i"
            :x="i * 3.8"
            width="2"
            height="9"
            fill="#080e18"
          />
          <path
            d="M3 2H51"
            stroke="currentColor"
            stroke-dasharray="2 2"
            opacity=".8"
          />
        </g>
      </g>
      <g id="base">
        <path
          d="M-69 0 0-34 69 0V10L0 44-69 10Z"
          fill="#16293a"
          stroke="#477184"
        />
        <path d="M-69 0 0-34 69 0 0 34Z" fill="#1e3d4c" stroke="#83ccdc" />
        <path
          d="M-61 0 0-30 61 0 0 30Z"
          fill="#102231"
          stroke="currentColor"
          class="glow"
        />
      </g>
      <g id="packet">
        <path
          d="M-42 0 0-21 42 0V6L0 27-42 6Z"
          fill="#155962"
          stroke="#4aa5a9"
        />
        <path d="M-42 0 0-21 42 0 0 21Z" fill="#225664" stroke="#90ffea" />
        <path
          d="M-19 -3 0-12 21-2M-19 3 2-7M-9 7 11-3"
          stroke="#77ffe3"
          stroke-width="2"
          fill="none"
        />
      </g>
    </defs>
    <rect width="800" height="174" fill="url(#halo)" />
    <rect width="800" height="174" fill="url(#grid)" opacity=".55" />
    <g class="ends">
      <use href="#outbound" stroke="#447281" stroke-width="2" />
      <use
        href="#outbound"
        stroke="currentColor"
        stroke-width="3"
        stroke-dasharray="14 38"
        class="pulse glow"
        :style="pace"
      />
      <use href="#wire" stroke="#447281" stroke-width="2" />
      <use
        href="#wire"
        stroke="currentColor"
        stroke-width="3"
        stroke-dasharray="14 38"
        class="pulse glow"
      />
      <g transform="translate(132 100)">
        <use href="#base" />
        <use href="#packet" y="-14" />
        <use href="#packet" y="-30" />
        <use href="#packet" y="-46" />
      </g>
      <g transform="translate(668 100)">
        <use href="#base" />
        <path
          d="M-34 -34 0-54 34-34V5L0 25-34 5Z"
          fill="#183c48"
          stroke="#5bddcb"
          stroke-width="2"
        />
        <path d="M-34 -34 0-54 34-34 0-14Z" fill="#32717a" stroke="#8affda" />
        <path d="M0-14V25" stroke="#61b2b4" />
        <path
          d="M-26-10 -18 3-7-10"
          stroke="currentColor"
          fill="none"
          stroke-width="4"
          class="glow"
        />
      </g>
    </g>
    <g transform="skewX(-11) translate(16 0)">
      <rect
        v-for="segment in segments"
        :key="segment.x"
        :x="segment.x"
        y="71"
        width="9"
        height="22"
        rx="2"
        class="cell"
        :class="{ lit: segment.active }"
        :style="{ transitionDelay: segment.delay }"
      />
    </g>
    <g transform="translate(400 49)">
      <path d="M-85 68 0 25 85 68 0 111Z" fill="#091320" stroke="#49738c" />
      <path
        d="M-77 68 0 30 77 68 0 106Z"
        stroke="currentColor"
        fill="none"
        class="glow"
      />
      <use href="#unit" y="44" />
      <use href="#unit" y="22" />
      <use href="#unit" />
      <path d="M-53 0 0-26 53 0 0 26Z" fill="#23374b" stroke="#688196" />
      <path
        d="M-19 0 0-10 19 0 0 10Z M-10 0 0-5 10 0 0 5Z"
        fill="currentColor"
        fill-rule="evenodd"
        class="glow"
      />
    </g>
  </svg>
</template>

<style scoped>
.rack {
  color: var(--amber);
}

.ends,
.clear {
  color: var(--mint);
}

.glow {
  filter: drop-shadow(0 0 4px currentcolor);
}

.pulse {
  animation: traffic 2.4s linear infinite;
}

@keyframes traffic {
  to {
    stroke-dashoffset: -104;
  }
}

.cell {
  fill: #243749;
  stroke: #426076;
  transition:
    fill 0.18s,
    filter 0.18s;
}

.lit {
  fill: var(--amber);
  stroke: #ffd798;
  filter: drop-shadow(0 0 4px #ffae46aa);
}

.clear .glow {
  animation: restore 0.65s ease-out;
}

.clear .pulse {
  animation-name: traffic;
  animation-iteration-count: infinite;
  animation-timing-function: linear;
}

@keyframes restore {
  from {
    filter: drop-shadow(0 0 14px var(--mint));
  }

  to {
    filter: drop-shadow(0 0 4px var(--mint));
  }
}
</style>
