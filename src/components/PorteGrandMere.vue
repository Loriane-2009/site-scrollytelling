<!--
  Story-board, page 5 — La porte.
  La ruelle brûlante de la médina ; au scroll, un cercle de fraîcheur s'ouvre depuis la porte
  et révèle le patio. Les cigales s'éteignent, la fontaine se fait entendre, le thermomètre redescend.
-->
<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGsap } from '../composables/useGsap'
import { thermometre } from '../composables/useThermometre'
import { niveaux, appliquer } from '../composables/useAmbiance'

// Position de la porte dans l'image de la ruelle (le cercle part d'ici)
const PORTE = { x: '50%', y: '55%' }

const section = ref(null)
const turbulence = ref(null)
const displacement = ref(null)

useGsap(section, (self) => {
  document.fonts.ready.then(() => {
    self.add(() => {
      const phrases = gsap.utils.toArray('.l-porte').map((el) => SplitText.create(el, { type: 'words' }))
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        section.value.classList.add('statique')
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // L'air chaud ondule au-dessus de la ruelle
        const bruit = { fx: 0.006, fy: 0.035 }
        gsap.to(bruit, {
          fx: 0.01,
          fy: 0.06,
          duration: 2.5,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          onUpdate: () => turbulence.value.setAttribute('baseFrequency', `${bruit.fx} ${bruit.fy}`),
        })

        // Fondu d'entrée depuis l'aéroport
        gsap.fromTo(
          '.fondu',
          { opacity: 1 },
          {
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: section.value, start: 'top 80%', end: 'top top', scrub: true },
          },
        )

        const net = { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out' }
        const sortie = { opacity: 0, y: -24, filter: 'blur(10px)', ease: 'power2.in' }

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section.value,
            start: 'top top',
            end: '+=320%',
            pin: true,
            scrub: 1,
          },
        })

        // 1. On s'approche de la porte, dans la chaleur
        tl.fromTo('.ruelle', { scale: 1 }, { scale: 1.12, duration: 2.6, ease: 'power1.inOut' }, 0)
          .to(phrases[0].words, { ...net, duration: 0.8, stagger: 0.06 }, 0.3)
          .to('.p1', { ...sortie, duration: 0.6 }, 2.1)

          // 2. Le cercle de fraîcheur s'ouvre depuis la porte et révèle le patio
          .fromTo(
            '.patio',
            { clipPath: `circle(0% at ${PORTE.x} ${PORTE.y})` },
            { clipPath: `circle(120% at ${PORTE.x} ${PORTE.y})`, duration: 2.2, ease: 'power2.inOut' },
            2.4,
          )
          .fromTo('.patio-image', { scale: 1.15 }, { scale: 1, duration: 2.6, ease: 'power2.out' }, 2.4)

          // Le thermomètre redescend, les cigales s'éteignent, la fontaine se fait entendre
          .to(thermometre, { niveau: 0.15, duration: 2.2, ease: 'power2.inOut' }, 2.4)
          .fromTo(
            niveaux,
            { chaleur: 1, hall: 0.3, fontaine: 0 },
            {
              chaleur: 0.1,
              hall: 0,
              fontaine: 1,
              duration: 2.2,
              onUpdate: appliquer,
              immediateRender: false,
            },
            2.4,
          )

          // Le texte passe en clair sur le patio, plus sombre
          .to('.l-porte', { color: '#f4efe8', duration: 0.6 }, 3.2)
          .to('.voile', { opacity: 1, duration: 1 }, 3.2)

          // 3. « … et là, il fait frais. »
          .to(phrases[1].words, { ...net, duration: 0.8, stagger: 0.07 }, 3.8)
          // On laisse le temps de savourer avant la suite
          .to({}, { duration: 1.4 }, 4.8)
      })
    })
  })
})
</script>

<template>
  <section ref="section" class="porte">
    <!-- Filtre SVG : brume de chaleur sur la ruelle -->
    <svg class="filtres" aria-hidden="true">
      <filter id="brume-ruelle" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence ref="turbulence" type="fractalNoise" baseFrequency="0.006 0.035" numOctaves="1" seed="5" result="bruit" />
        <feDisplacementMap ref="displacement" in="SourceGraphic" in2="bruit" scale="9" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>

    <!-- La ruelle brûlante -->
    <div class="calque ruelle">
      <img
        src="/media/porte/ruelle.webp"
        alt="Inès, de dos avec sa valise, devant la porte en bois sculpté de sa grand-mère, dans une ruelle de la médina écrasée de soleil."
      />
    </div>

    <!-- Le patio frais, révélé par le cercle -->
    <div class="calque patio">
      <img
        class="patio-image"
        src="/media/porte/patio.webp"
        alt="Le patio de la maison : une fontaine en zellige, un oranger, des galeries en bois sculpté dans l'ombre fraîche."
      />
    </div>

    <div class="voile" aria-hidden="true"></div>
    <div class="grain" aria-hidden="true"></div>
    <div class="fondu" aria-hidden="true"></div>

    <div class="lignes">
      <p class="ligne l-porte p1">J'arrive devant la porte de ma grand&#8209;mère. J'ouvre…</p>
      <p class="ligne l-porte p2">… et là, il fait frais.</p>
    </div>
  </section>
</template>

<style scoped>
.porte {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: var(--color-bg);
}
.filtres {
  position: absolute;
  width: 0;
  height: 0;
}
.calque {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.calque img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ruelle {
  inset: -3%; /* déborde un peu : la brume ne fait pas onduler les bords */
  transform-origin: 50% 55%; /* on s'approche de la porte */
  filter: url(#brume-ruelle);
}
.patio {
  clip-path: circle(0% at 50% 55%);
}
.patio-image {
  transform-origin: 50% 55%;
}

/* Voile sombre en bas à gauche (sur le patio) pour lire le texte clair */
.voile {
  position: absolute;
  inset: 0;
  opacity: 0;
  background: linear-gradient(20deg, rgba(14, 22, 24, 0.75) 0%, rgba(14, 22, 24, 0.35) 30%, transparent 55%);
}
.grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.12;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.fondu {
  position: absolute;
  inset: 0;
  background: var(--color-bg);
  pointer-events: none;
}

/* Texte en bas à gauche, comme dans les autres scènes */
.lignes {
  position: absolute;
  left: var(--space-l);
  bottom: var(--space-l);
  display: grid;
}
.ligne {
  grid-area: 1 / 1;
  align-self: end;
  max-width: 22ch;
  font-size: clamp(1.4rem, 2.4vw, 2.4rem);
  font-weight: 600;
  font-stretch: 95%;
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--color-text);
  /* lisible sur la ruelle claire */
  text-shadow: 0 0 24px rgba(244, 239, 232, 0.8);
}
.ligne :deep(div) {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(6px);
}

/* ---------- Version sans animation ---------- */
.statique {
  height: auto;
}
.statique .patio {
  position: relative;
  clip-path: none;
  aspect-ratio: 16 / 9;
}
.statique .fondu {
  display: none;
}
.statique .lignes {
  position: relative;
  padding: var(--space-l);
  left: 0;
  bottom: 0;
}
.statique .ligne {
  grid-area: auto;
}
.statique .ligne :deep(div) {
  opacity: 1;
  transform: none;
  filter: none;
}
</style>
