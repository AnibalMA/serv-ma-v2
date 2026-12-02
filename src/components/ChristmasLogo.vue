<template>
  <div v-if="active" class="christmas-logo">
    <slot />

    <!-- The Santa hat sits on the laptop and sticks out above the logo -->
    <ChristmasHat class="logo-hat" />
  </div>
  <slot v-else />
</template>

<script>
import ChristmasHat from "src/components/ChristmasHat.vue";

export default {
  name: "ChristmasLogo",
  components: { ChristmasHat },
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
// Block: the login q-img keeps its full width inside the wrapper
.christmas-logo {
  position: relative;
  display: block;
  vertical-align: middle;
  line-height: 0;
}

// Sized and placed in % of the logo, so it works for the small header logo
// and the big login one. The laptop spans about x 40-61% and y 10-39%.
.logo-hat {
  position: absolute;
  // The fur brim rests on the top edge of the laptop; kept low and small so
  // the tip stays inside the header (the title clips what sticks out)
  bottom: 86%;
  left: 40%;
  width: 16%;
  transform: rotate(-10deg);
  transform-origin: 50% 90%;
}
</style>
