<template>
  <div class="christmas-effects" aria-hidden="true">
    <span
      v-for="flake in snowflakes"
      :key="flake.id"
      class="snowflake"
      :class="{ 'is-reverse': flake.reverse }"
      :style="flakeStyle(flake)"
    >
      ❄
    </span>
  </div>
</template>

<script>
import { createChristmasParticles } from "src/utils/seasonalTheme";

export default {
  name: "ChristmasEffects",
  data() {
    // Created once; fewer snowflakes on phones
    return createChristmasParticles(this.$q.screen.lt.sm);
  },
  methods: {
    flakeStyle(flake) {
      return {
        left: `${flake.left}%`,
        fontSize: `${flake.size}px`,
        animationDuration: `${flake.duration}s`,
        animationDelay: `${flake.delay}s`,
      };
    },
  },
};
</script>

<style scoped lang="scss">
.christmas-effects {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  // Above the header (2000), below dialogs (6000) and notifications (9500)
  z-index: 3000;
  pointer-events: none;
  overflow: hidden;
  user-select: none;
}

.snowflake {
  --sway: 24px;
  position: absolute;
  bottom: 100%;
  line-height: 1;
  color: #fff;
  // Blue halo so the white flakes also show on light pages
  text-shadow: 0 0 3px #1e3a8a, 0 0 1px #1e3a8a;
  opacity: 0;
  animation: snow-fall linear infinite;
  will-change: transform;

  &.is-reverse {
    --sway: -24px;
  }
}

@keyframes snow-fall {
  0% {
    transform: translate(0, 0) rotate(0deg);
    opacity: 0;
  }
  10%,
  85% {
    opacity: 0.8;
  }
  25% {
    transform: translate(var(--sway), 30vh) rotate(90deg);
  }
  50% {
    transform: translate(0, 60vh) rotate(180deg);
  }
  75% {
    transform: translate(calc(var(--sway) * -1), 90vh) rotate(270deg);
  }
  100% {
    transform: translate(0, calc(100vh + 100%)) rotate(360deg);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .snowflake {
    display: none;
  }
}

@media print {
  .christmas-effects {
    display: none;
  }
}
</style>
