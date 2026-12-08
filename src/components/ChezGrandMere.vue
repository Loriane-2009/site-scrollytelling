<!--
  Story-board, page 6 — La grand-mère.
  Une caméra se promène dans la coupe de la maison au fil du scroll (de côté, de pièce en pièce),
  du matin au soir. La grand-mère change de pièce selon l'heure, la lumière change avec la journée,
  et l'étage rougit de chaleur l'après-midi.
-->
<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGsap } from '../composables/useGsap'

const section = ref(null)
const cadre = ref(null)

// Format de l'image de la coupe
const LARGEUR = 1584
const HAUTEUR = 672

// Où va la caméra : point visé dans l'image (0 → 1) et zoom
const CAMERA = {
  ensemble: { x: 0.5, y: 0.5, zoom: 1 },
  cour: { x: 0.42, y: 0.6, zoom: 2 },
  salon: { x: 0.7, y: 0.66, zoom: 2.1 },
  terrasse: { x: 0.8, y: 0.25, zoom: 2.1 },
}

// Où se tient la grand-mère dans chaque pièce (pieds au sol, en % de l'image)
const GRAND_MERE = {
  cour: { left: '47%', bottom: '16%' },
  salon: { left: '73%', bottom: '15%' },
  terrasse: { left: '86%', bottom: '72.5%' },
}

/**
 * Calcule le déplacement pour que le point (x, y) de l'image arrive au centre de l'écran.
 * Le cadre fait toute la largeur de l'écran et il est centré verticalement.
 */
function viser({ x, y, zoom }) {
  return {
    scale: zoom,
    x: () => window.innerWidth / 2 - x * cadre.value.offsetWidth * zoom,
    y: () => {
      const haut = (window.innerHeight - cadre.value.offsetHeight) / 2 // le cadre est centré verticalement
      return window.innerHeight / 2 - haut - y * cadre.value.offsetHeight * zoom
    },
  }
}

useGsap(section, (self) => {
  document.fonts.ready.then(() => {
    self.add(() => {
      const phrases = gsap.utils.toArray('.l-maison').map((el) => SplitText.create(el, { type: 'words' }))
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        section.value.classList.add('statique')
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Fondu d'entrée depuis le patio
        gsap.fromTo(
          '.fondu',
          { opacity: 1 },
          {
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: section.value, start: 'top 80%', end: 'top top', scrub: true },
          },
        )

        const net = { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out', duration: 0.8, stagger: 0.05 }
        const sortie = { opacity: 0, y: -20, filter: 'blur(8px)', ease: 'power2.in', duration: 0.5 }
        const voyage = { duration: 2, ease: 'power2.inOut' }

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section.value,
            start: 'top top',
            end: '+=600%',
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true, // recalcule la caméra si la fenêtre change de taille
          },
        })

        gsap.set('.camera', { transformOrigin: '0 0' })

        // 0. Vue d'ensemble de la maison
        tl.set('.camera', viser(CAMERA.ensemble), 0)
          .to(phrases[0].words, net, 0.2)
          .to('.m0', sortie, 1.8)

          // 1. Le matin : la cour, encore fraîche de la nuit
          .to('.camera', { ...viser(CAMERA.cour), ...voyage }, 2)
          .to('.lumiere', { backgroundColor: 'rgba(150, 190, 235, 0.22)', duration: 2 }, 2)
          .to('.moment-matin', { opacity: 1, y: 0, duration: 0.6 }, 3)
          .to('.gm-cour', { opacity: 1, duration: 0.6 }, 3.2)
          .to(phrases[1].words, net, 3.4)
          .to('.m1', sortie, 5.4)
          .to('.moment-matin', { opacity: 0, y: -10, duration: 0.4 }, 5.6)
          .to('.gm-cour', { opacity: 0, x: 30, duration: 0.6 }, 5.6)

          // 2. L'après-midi : à l'abri dans le salon du bas ; l'étage brûle
          .to('.camera', { ...viser(CAMERA.salon), ...voyage }, 5.8)
          .to('.lumiere', { backgroundColor: 'rgba(255, 214, 150, 0.18)', duration: 2 }, 5.8)
          .to('.etage-chaud', { opacity: 1, duration: 1.6 }, 6.4)
          .to('.moment-aprem', { opacity: 1, y: 0, duration: 0.6 }, 7)
          .fromTo('.gm-salon', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.6 }, 7.2)
          .to(phrases[2].words, net, 7.4)
          .to('.m2', sortie, 9.4)
          .to('.moment-aprem', { opacity: 0, y: -10, duration: 0.4 }, 9.6)
          .to('.gm-salon', { opacity: 0, duration: 0.6 }, 9.6)

          // 3. Le soir : sur la terrasse, quand l'air se rafraîchit
          .to('.camera', { ...viser(CAMERA.terrasse), ...voyage }, 9.8)
          .to('.lumiere', { backgroundColor: 'rgba(235, 120, 90, 0.26)', duration: 2 }, 9.8)
          .to('.etage-chaud', { opacity: 0, duration: 1.6 }, 9.8)
          .to('.moment-soir', { opacity: 1, y: 0, duration: 0.6 }, 11)
          .fromTo('.gm-terrasse', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, 11.2)
          .to(phrases[3].words, net, 11.4)
          .to('.m3', sortie, 13.4)
          .to('.moment-soir', { opacity: 0, y: -10, duration: 0.4 }, 13.6)

          // 4. Retour à la vue d'ensemble : la conclusion
          .to('.camera', { ...viser(CAMERA.ensemble), ...voyage }, 13.8)
          .to('.lumiere', { backgroundColor: 'rgba(255, 255, 255, 0)', duration: 2 }, 13.8)
          .to(phrases[4].words, net, 15.2)
          // On laisse le temps de lire avant la suite
          .to({}, { duration: 1.6 }, 16.4)
      })
    })
  })
})
</script>

<template>
  <section ref="section" class="maison">
    <!-- La caméra : tout ce qui est dedans bouge et zoome ensemble -->
    <div ref="cadre" class="cadre" :style="{ aspectRatio: `${LARGEUR} / ${HAUTEUR}` }">
      <div class="camera">
        <img
          class="coupe"
          src="/media/maison/coupe.webp"
          alt="Coupe de la maison de la grand-mère : une pièce basse aux murs épais, la cour avec son oranger et sa fontaine, un salon sous la galerie, l'étage, et la terrasse sur le toit."
        />

        <!-- L'étage qui chauffe l'après-midi -->
        <div class="etage-chaud" aria-hidden="true"></div>


        <!-- La grand-mère, dans chaque pièce -->
        <svg
          v-for="(pos, piece) in GRAND_MERE"
          :key="piece"
          :class="['grand-mere', `gm-${piece}`]"
          :style="pos"
          viewBox="0 0 40 100"
          aria-hidden="true"
        >
          <!-- tête et foulard -->
          <circle cx="20" cy="10" r="6.5" />
          <path d="M12.5 11 Q12 1 20 1.5 Q28 1 27.5 11 Q28 17 24 19.5 L16 19.5 Q12 17 12.5 11 Z" />
          <!-- bras -->
          <path d="M14 22 L9.5 46 L11.5 47 L16 29 Z M26 22 L30.5 46 L28.5 47 L24 29 Z" />
          <!-- longue robe -->
          <path d="M14 20 Q20 17.5 26 20 L28 31 L30 52 L33 95 Q20 99 7 95 L10 52 L12 31 Z" />
        </svg>
      </div>
    </div>

    <!-- La lumière de la journée (matin bleuté, après-midi dur, soir doré), sur tout l'écran -->
    <div class="lumiere" aria-hidden="true"></div>
    <div class="voile" aria-hidden="true"></div>
    <div class="grain" aria-hidden="true"></div>
    <div class="fondu" aria-hidden="true"></div>

    <!-- Le moment de la journée -->
    <div class="moments" aria-hidden="true">
      <p class="moment moment-matin">Le matin</p>
      <p class="moment moment-aprem">L'après-midi</p>
      <p class="moment moment-soir">Le soir</p>
    </div>

    <div class="lignes">
      <p class="ligne l-maison m0">Ma grand-mère rit en voyant ma tête. Ici, m'explique-t-elle, on change de pièce selon l'heure.</p>
      <p class="ligne l-maison m1">Le matin, on vit dans la cour, encore fraîche de la nuit.</p>
      <p class="ligne l-maison m2">L'après-midi, on descend dans les pièces du bas, à l'abri derrière les murs épais.</p>
      <p class="ligne l-maison m3">Le soir, on monte sur la terrasse, quand l'air se rafraîchit enfin.</p>
      <p class="ligne l-maison m4">Ici, on ne lutte pas contre la chaleur. On vit avec elle.</p>
    </div>
  </section>
</template>

<style scoped>
.maison {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: #f3f0e8; /* même fond clair que l'image de la coupe */
}

/* Le cadre fait toute la largeur de l'écran, centré verticalement */
.cadre {
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  translate: 0 -50%;
}
.camera {
  position: relative;
  width: 100%;
  height: 100%;
  will-change: transform;
}
.coupe {
  display: block;
  width: 100%;
  height: 100%;
}

/* L'étage (pièces grises à droite) qui rougit l'après-midi */
.etage-chaud {
  position: absolute;
  left: 61.5%;
  top: 30%;
  width: 32%;
  height: 24%;
  background: radial-gradient(ellipse at center, rgba(217, 72, 43, 0.55), rgba(238, 166, 60, 0.25) 70%);
  mix-blend-mode: multiply;
  opacity: 0;
}

.lumiere {
  position: absolute;
  inset: 0;
  background-color: rgba(255, 255, 255, 0);
  mix-blend-mode: multiply;
  pointer-events: none;
}

/* La grand-mère : silhouette sombre, posée sur le sol (le bas du dessin = ses pieds) */
.grand-mere {
  position: absolute;
  width: 2.4%;
  margin-left: -1.2%; /* centrée sur sa position ; "bottom" = ses pieds */
  fill: #4a3426;
  opacity: 0;
}

/* Voile clair en bas à gauche pour lire le texte */
.voile {
  position: absolute;
  inset: 0;
  background: linear-gradient(20deg, rgba(243, 240, 232, 0.92) 0%, rgba(243, 240, 232, 0.5) 28%, transparent 50%);
  pointer-events: none;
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

/* Le moment de la journée, en haut à gauche */
.moments {
  position: absolute;
  top: var(--space-l);
  left: var(--space-l);
  display: grid;
}
.moment {
  grid-area: 1 / 1;
  font-family: var(--font-title);
  font-size: clamp(1.8rem, 3.4vw, 3.4rem);
  font-weight: 800;
  font-stretch: 110%;
  letter-spacing: -0.03em;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0;
  transform: translateY(10px);
}

/* Texte en bas à gauche */
.lignes {
  position: absolute;
  left: var(--space-l);
  bottom: var(--space-l);
  display: grid;
}
.ligne {
  grid-area: 1 / 1;
  align-self: end;
  max-width: 26ch;
  font-size: clamp(1.3rem, 2.2vw, 2.2rem);
  font-weight: 600;
  font-stretch: 95%;
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--color-text);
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
.statique .cadre {
  position: relative;
  top: 0;
  translate: none;
}
.statique .fondu {
  display: none;
}
.statique .grand-mere {
  opacity: 1;
}
.statique .lignes {
  position: relative;
  left: 0;
  bottom: 0;
  padding: var(--space-l);
  gap: var(--space-m);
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
