<template>
  <svg class="santa-hat" viewBox="0 0 100 85" aria-hidden="true">
    <path
      class="santa-hat__cone"
      d="M16 72Q24 28 55 14Q72 8 80 26Q70 30 68 44Q70 60 84 72Q50 80 16 72Z"
    />
    <ellipse class="santa-hat__fur" cx="50" cy="74" rx="43" ry="9" />
    <circle class="santa-hat__fur" cx="81" cy="22" r="9" />
  </svg>
</template>

<script>
// Only the drawing: the parent decides the size and the place
export default {
  name: "ChristmasHat",
};
</script>

<style scoped lang="scss">
$outline: #fecaca;

.santa-hat {
  display: block;
  height: auto;
  pointer-events: none;

  // Same thin outline on the small and the big hat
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
