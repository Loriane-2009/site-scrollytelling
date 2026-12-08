<script setup>
import { onMounted, onUnmounted } from 'vue'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import IntroSuisse from './components/IntroSuisse.vue'
import ArriveeAeroport from './components/ArriveeAeroport.vue'
import Thermometre from './components/Thermometre.vue'
import ChezGrandMere from './components/ChezGrandMere.vue'
import Salle1Climat from './components/Salle1Climat.vue'
import Salle2Clim from './components/Salle2Clim.vue'
import Salle3Maisons from './components/Salle3Maisons.vue'
import Salle4Aujourdhui from './components/Salle4Aujourdhui.vue'

let lenis
const raf = (time) => lenis.raf(time * 1000)
const refresh = () => ScrollTrigger.refresh()

onMounted(() => {
  // Scroll fluide synchronisé avec ScrollTrigger
  lenis = new Lenis()
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  // Recalcule les positions une fois images et polices chargées
  window.addEventListener('load', refresh)
})

onUnmounted(() => {
  gsap.ticker.remove(raf)
  window.removeEventListener('load', refresh)
  lenis?.destroy()
})
</script>

<template>
  <!-- Le thermomètre suit Inès sur tout le site (il apparaît à l'aéroport) -->
  <Thermometre />
  <main>
    <IntroSuisse />
    <ArriveeAeroport />
    <ChezGrandMere />
    <Salle1Climat />
    <Salle2Clim />
    <Salle3Maisons />
    <Salle4Aujourdhui />
  </main>
</template>
