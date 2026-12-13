<script setup lang="ts">
const { clear } = defineProps<{ clear: boolean }>();
</script>

<template>
  <svg class="rack" viewBox="0 0 440 174" aria-hidden="true" :class="{ clear }">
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
      <path
        id="wire"
        d="M-20 112 78 63H110L166 91M8 175 91 133H120L165 110M274 89L326 63H362L462 113M269 107L335 140H368L446 179"
        fill="none"
      />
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
    </defs>
    <rect width="440" height="174" fill="url(#halo)" />
    <rect width="440" height="174" fill="url(#grid)" opacity=".7" />
    <use href="#wire" stroke="#65839a" stroke-width="1" />
    <use
      href="#wire"
      stroke="currentColor"
      stroke-width="2"
      stroke-dasharray="10 42"
      class="pulse glow"
    />
    <g v-for="x in [78, 362]" :key="x">
      <circle :cx="x" cy="63" r="5" fill="#13202b" stroke="currentColor" />
      <circle :cx="x" cy="63" r="2" fill="currentColor" class="glow" />
    </g>
    <g transform="translate(220 52)">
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
</style>
