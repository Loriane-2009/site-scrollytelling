<!--
  Story-board, page 4 — L'arrivée.
  Les portes de l'aéroport s'ouvrent au scroll (suite d'images dessinée sur un canvas),
  la chaleur entre : brume qui ondule + thermomètre qui monte dans le rouge.
-->
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGsap } from '../composables/useGsap'
import { thermometre } from '../composables/useThermometre'
import { niveaux, appliquer, evenement } from '../composables/useAmbiance'

const NB_IMAGES = 83 // public/media/aeroport/001.webp → 083.webp
const chemin = (i) => `/media/aeroport/${String(i + 1).padStart(3, '0')}.webp`

const section = ref(null)
const canvas = ref(null)
const turbulence = ref(null)
const displacement = ref(null)

const images = []
const etat = { image: 0 } // image affichée (animée par le scroll)
let ctx2d = null

// Dessine l'image demandée, ou la plus proche déjà chargée
function dessiner() {
  if (!ctx2d) return
  const voulue = Math.round(etat.image)
  let img = null
  for (let d = 0; d < NB_IMAGES && !img; d++) {
    const avant = images[voulue - d]
    const apres = images[voulue + d]
    if (avant?.complete && avant.naturalWidth) img = avant
    else if (apres?.complete && apres.naturalWidth) img = apres
  }
  if (!img) return
  const { width: cw, height: ch } = canvas.value
  // Comme object-fit: cover
  const echelle = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
  const w = img.naturalWidth * echelle
  const h = img.naturalHeight * echelle
  ctx2d.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h)
}

function redimensionner() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.value.width = canvas.value.clientWidth * dpr
  canvas.value.height = canvas.value.clientHeight * dpr
  dessiner()
}

onMounted(() => {
  ctx2d = canvas.value.getContext('2d')
  for (let i = 0; i < NB_IMAGES; i++) {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (Math.abs(i - etat.image) < 2 || i === 0) dessiner()
    }
    img.src = chemin(i)
    images.push(img)
  }
  redimensionner()
  window.addEventListener('resize', redimensionner)
})

onUnmounted(() => window.removeEventListener('resize', redimensionner))

useGsap(section, (self) => {
  document.fonts.ready.then(() => {
    self.add(() => {
      const phrase = SplitText.create('.l-aeroport', { type: 'words' })
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        section.value.classList.add('statique')
        etat.image = NB_IMAGES - 1
        dessiner()
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // La brume "respire" en continu (sa force dépend du scroll)
        const bruit = { fx: 0.006, fy: 0.035 }
        gsap.to(bruit, {
          fx: 0.01,
          fy: 0.06,
          duration: 2.5,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          onUpdate: () =>
            turbulence.value.setAttribute('baseFrequency', `${bruit.fx} ${bruit.fy}`),
        })

        // Fondu : l'aéroport apparaît pendant qu'on arrive sur la scène
        gsap.fromTo(
          '.fondu',
          { opacity: 1 },
          {
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: section.value, start: 'top 80%', end: 'top top', scrub: true },
          },
        )

        const brume = { force: 0 }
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

        // Les portes s'ouvrent : on fait défiler les images de la vidéo
        tl.to(etat, { image: NB_IMAGES - 1, duration: 6, onUpdate: dessiner }, 0)

          // Le thermomètre apparaît, puis monte dans le rouge quand la chaleur entre
          .to(thermometre, { visible: 1, duration: 0.6 }, 0.3)
          .fromTo(thermometre, { niveau: 0.35 }, { niveau: 0.95, duration: 4, ease: 'power1.in' }, 1.8)

          // La brume de chaleur arrive par la porte
          .to(
            brume,
            {
              force: 12,
              duration: 3,
              onUpdate: () => displacement.value.setAttribute('scale', brume.force.toFixed(1)),
            },
            2.8,
          )

          // Le son : le jingle d'annonce de l'aéroport à l'arrivée dans le hall…
          .call(() => tl.scrollTrigger?.direction === 1 && evenement('aeroport'), null, 0.2)
          // …la cabine s'éteint, on entend la clim et le brouhaha du hall…
          .fromTo(niveaux, { cabine: 1, hall: 0 }, { cabine: 0, hall: 1, duration: 1, onUpdate: appliquer, immediateRender: false }, 0)
          // …puis les portes soufflent en s'ouvrant, et la chaleur du dehors entre (cigales, rumeur)
          .call(() => tl.scrollTrigger?.direction === 1 && evenement('portes'), null, 1.9)
          .fromTo(niveaux, { hall: 1, chaleur: 0 }, { hall: 0.3, chaleur: 1, duration: 2.5, onUpdate: appliquer, immediateRender: false }, 2)

          // Sa phrase, mot par mot
          .to(
            phrase.words,
            { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, stagger: 0.08, ease: 'power2.out' },
            3.6,
          )
          // On laisse le temps de lire avant de passer à la suite
          .to({}, { duration: 1.5 })
      })
    })
  })
})
</script>

<template>
  <section ref="section" class="aeroport">
    <!-- Filtre SVG : brume de chaleur -->
    <svg class="filtres" aria-hidden="true">
      <filter id="brume-aeroport" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          ref="turbulence"
          type="fractalNoise"
          baseFrequency="0.006 0.035"
          numOctaves="1"
          seed="3"
          result="bruit"
        />
        <feDisplacementMap
          ref="displacement"
          in="SourceGraphic"
          in2="bruit"
          scale="0"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>

    <div class="image">
      <canvas
        ref="canvas"
        role="img"
        aria-label="Inès, de dos avec sa valise, devant les portes vitrées de l'aéroport qui s'ouvrent sur un parking écrasé de soleil."
      ></canvas>
    </div>
    <div class="voile" aria-hidden="true"></div>
    <div class="grain" aria-hidden="true"></div>
    <!-- Fondu d'entrée depuis la scène précédente -->
    <div class="fondu" aria-hidden="true"></div>

    <p class="ligne l-aeroport">À la sortie de l'aéroport, c'est encore pire que ce que j'imaginais.</p>
  </section>
</template>

<style scoped>
.aeroport {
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
.image {
  position: absolute;
  inset: -3%; /* déborde un peu : la brume ne fait pas onduler les bords de l'écran */
  filter: url(#brume-aeroport);
}
canvas {
  width: 100%;
  height: 100%;
  display: block;
}
/* Voile clair en bas à gauche pour que le texte reste lisible */
.voile {
  position: absolute;
  inset: 0;
  background: linear-gradient(20deg, rgba(244, 239, 232, 0.92) 0%, rgba(244, 239, 232, 0.55) 30%, transparent 55%);
}
.grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.14;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.fondu {
  position: absolute;
  inset: 0;
  background: var(--color-bg);
  pointer-events: none;
}

.ligne {
  position: absolute;
  left: var(--space-l);
  bottom: var(--space-l);
  max-width: 24ch;
  font-size: clamp(1.4rem, 2.4vw, 2.4rem);
  font-weight: 600;
  font-stretch: 95%;
  line-height: 1.15;
  letter-spacing: -0.015em;
}
.ligne :deep(div) {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(6px);
}

/* ---------- Version sans animation ---------- */
.statique .fondu {
  display: none;
}
.statique .ligne :deep(div) {
  opacity: 1;
  transform: none;
  filter: none;
}
</style>
