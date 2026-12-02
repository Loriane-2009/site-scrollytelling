<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import { useGsap } from '../composables/useGsap'

const section = ref(null)

useGsap(section, () => {
  // TODO : animations de cette partie
  gsap.from('.contenu', {
    opacity: 0,
    y: 60,
    scrollTrigger: { trigger: section.value, start: 'top 70%' },
  })
})
</script>

<template>
  <section ref="section" class="section">
    <div class="contenu">
      <h2>Salle 4 — Ce qui se fait aujourd'hui</h2>
      <p>Des architectes réinventent ces savoir-faire.</p>
    </div>
  </section>
</template>
