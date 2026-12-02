<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGsap } from '../composables/useGsap'

const section = ref(null)

useGsap(section, () => {
  const titre = SplitText.create('.titre', { type: 'words' })

  // Respecte les préférences "réduire les animations"
  const mm = gsap.matchMedia()

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap
      .timeline({
        scrollTrigger: {
          trigger: section.value,
          start: 'top top',
          end: '+=200%', // la salle reste fixe pendant 2 hauteurs d'écran
          pin: true,
          scrub: true,
        },
      })
      .from(titre.words, { opacity: 0, y: 40, stagger: 0.1 })
      .from('.courbe', { drawSVG: '0%' })
      .from('.texte', { opacity: 0, y: 20 })
  })
})
</script>

<template>
  <section ref="section" class="section salle1">
    <h2 class="titre">Salle 1 — Ce qui nous attend</h2>
    <svg class="graphique" viewBox="0 0 400 200" aria-hidden="true">
      <path class="courbe" d="M0,180 C150,170 250,80 400,20" />
    </svg>
    <p class="texte">D'ici 2035, les villes d'Afrique du Nord seront plus chaudes et plus peuplées.</p>
  </section>
</template>

<style scoped>
.salle1 {
  display: grid;
  place-content: center;
  gap: var(--space-m);
  text-align: center;
}
.graphique {
  width: min(600px, 80vw);
  margin-inline: auto;
}
.courbe {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 4;
  stroke-linecap: round;
}
</style>
