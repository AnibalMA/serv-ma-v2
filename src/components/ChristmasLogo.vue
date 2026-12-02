<template>
  <div v-if="active" class="christmas-logo">
    <slot />

    <!-- The Santa hat sits on the laptop and sticks out above the logo -->
    <svg class="santa-hat" viewBox="0 0 100 85" aria-hidden="true">
      <path
        class="santa-hat__cone"
        d="M16 72Q24 28 55 14Q72 8 80 26Q70 30 68 44Q70 60 84 72Q50 80 16 72Z"
      />
      <ellipse class="santa-hat__fur" cx="50" cy="74" rx="43" ry="9" />
      <circle class="santa-hat__fur" cx="81" cy="22" r="9" />
    </svg>
  </div>
  <slot v-else />
</template>

<script>
export default {
  name: "ChristmasLogo",
  props: {
    // Off: shows the logo exactly as it is, without the wrapper
    active: {
      type: Boolean,
      default: false,
    },
  },
};
</script>

<style scoped lang="scss">
$outline: #fecaca;

// Block: the login q-img keeps its full width inside the wrapper
.christmas-logo {
  position: relative;
  display: block;
  vertical-align: middle;
  line-height: 0;
}

// Sized and placed in % of the logo, so it works for the small header logo
// and the big login one. The laptop spans about x 40-61% and y 10-39%.
.santa-hat {
  position: absolute;
  // The fur brim rests on the top edge of the laptop; kept low and small so
  // the tip stays inside the header (the title clips what sticks out)
  bottom: 86%;
  left: 40%;
  width: 16%;
  height: auto;
  pointer-events: none;
  transform: rotate(-10deg);
  transform-origin: 50% 90%;

  // Same thin outline on the small and the big logo
  &__cone,
  &__fur {
    stroke: $outline;
    stroke-width: 1.25px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  &__cone {
    fill: #dc2626;
  }

  &__fur {
    fill: #fff;
  }
}
</style>
