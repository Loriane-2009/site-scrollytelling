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
      <h2>En Suisse, sous les toits</h2>
      <p>L'été, son appartement devient une étuve…</p>
    </div>
  </section>
</template>
