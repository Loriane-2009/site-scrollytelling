<!--
  Thermomètre fixe sur le côté de l'écran (story-board, pages 4 et 5).
  Il ne montre pas de chiffres : la couleur et la hauteur suffisent.
-->
<script setup>
import { computed } from 'vue'
import gsap from 'gsap'
import { thermometre } from '../composables/useThermometre'

const FRAIS = '#5f9aa6'
const TIEDE = '#eea63c'
const BRULANT = '#d9482b'

const couleur = computed(() => {
  const n = thermometre.niveau
  return n < 0.5
    ? gsap.utils.interpolate(FRAIS, TIEDE, n / 0.5)
    : gsap.utils.interpolate(TIEDE, BRULANT, (n - 0.5) / 0.5)
})

const description = computed(() => {
  const n = thermometre.niveau
  if (n < 0.35) return 'frais'
  if (n < 0.7) return 'chaud'
  return 'brûlant'
})
</script>

<template>
  <div
    class="thermometre"
    :style="{ opacity: thermometre.visible, '--niveau': thermometre.niveau, '--couleur': couleur }"
    role="img"
    :aria-label="`Température ressentie : ${description}`"
    :aria-hidden="thermometre.visible < 0.5"
  >
    <div class="tube"><div class="mercure"></div></div>
    <div class="bulbe"></div>
  </div>
</template>

<style scoped>
.thermometre {
  position: fixed;
  right: var(--space-l);
  top: 50%;
  z-index: 50;
  transform: translateY(-50%);
  display: grid;
  justify-items: center;
  pointer-events: none;
}
.tube {
  position: relative;
  width: 14px;
  height: 34vh;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid var(--color-text);
  overflow: hidden;
}
.mercure {
  position: absolute;
  inset: auto 0 0 0;
  height: calc(var(--niveau) * 100%);
  background: var(--couleur);
}
.bulbe {
  width: 30px;
  height: 30px;
  margin-top: -6px;
  border-radius: 50%;
  background: var(--couleur);
  border: 2px solid var(--color-text);
  box-shadow: 0 0 24px var(--couleur);
}
</style>
