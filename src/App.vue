<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import Chargement from './components/Chargement.vue'
import BoutonSon from './components/BoutonSon.vue'
import Thermometre from './components/Thermometre.vue'
import IntroSuisse from './components/IntroSuisse.vue'
import ArriveeAeroport from './components/ArriveeAeroport.vue'
import PorteGrandMere from './components/PorteGrandMere.vue'
import ChezGrandMere from './components/ChezGrandMere.vue'
import Salle1Climat from './components/Salle1Climat.vue'
import Salle2Clim from './components/Salle2Clim.vue'
import Salle3Maisons from './components/Salle3Maisons.vue'
import Salle4Aujourdhui from './components/Salle4Aujourdhui.vue'

const enChargement = ref(true)

let lenis
const raf = (time) => lenis.raf(time * 1000)
const refresh = () => {
  ScrollTrigger.refresh()
  if (enChargement.value) allerEnHaut()
}

// Le récit commence toujours en haut de la page
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

onMounted(() => {
  // Scroll fluide synchronisé avec ScrollTrigger
  lenis = new Lenis()
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  lenis.stop() // bloqué tant que l'écran de chargement est là
  allerEnHaut()

  // Recalcule les positions une fois images et polices chargées
  window.addEventListener('load', refresh)
})

// Remet la page tout en haut (le navigateur garde sinon la position après un rechargement)
function allerEnHaut() {
  ScrollTrigger.clearScrollMemory('manual') // ScrollTrigger garde aussi une position en mémoire
  window.scrollTo(0, 0)
  lenis?.scrollTo(0, { immediate: true, force: true })
}

// Le visiteur a cliqué sur « Entrer » : on retire l'écran et on libère le scroll
function entrer() {
  enChargement.value = false
  allerEnHaut()
  lenis.start()
  ScrollTrigger.refresh()
  allerEnHaut()
  requestAnimationFrame(allerEnHaut)
}

onUnmounted(() => {
  gsap.ticker.remove(raf)
  window.removeEventListener('load', refresh)
  lenis?.destroy()
})
</script>

<template>
  <Chargement v-if="enChargement" @entrer="entrer" />
  <BoutonSon v-show="!enChargement" />
  <!-- Le thermomètre suit Inès sur tout le site (il apparaît à l'aéroport) -->
  <Thermometre />
  <main :class="{ bloque: enChargement }">
    <IntroSuisse />
    <ArriveeAeroport />
    <PorteGrandMere />
    <ChezGrandMere />
    <Salle1Climat />
    <Salle2Clim />
    <Salle3Maisons />
    <Salle4Aujourdhui />
  </main>
</template>

<style>
/* Pas de scroll natif (clavier, barre) pendant le chargement */
html:has(main.bloque) {
  overflow: hidden;
}
</style>
