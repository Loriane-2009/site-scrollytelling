<!--
  Écran de chargement : fond flou de taches chaudes, compteur, puis deux boutons
  « Entrer avec le son » / « Entrer sans le son ».
  Il précharge les médias lourds pour qu'aucune scène n'arrive vide.
  Le clic sur un bouton sert aussi à autoriser le son (règle des navigateurs).
-->
<script setup>
import { ref, reactive, onMounted } from 'vue'
import gsap from 'gsap'
import { activerSon } from '../composables/useAmbiance'

const emit = defineEmits(['entrer'])

// Tout ce qui doit être prêt avant d'entrer
const NB_IMAGES_AEROPORT = 83
const MEDIAS = [
  '/media/combles-nuit.mp4',
  '/media/combles-nuit.webp',
  '/media/voyage/hublot.webp',
  '/media/voyage/paysage.webp',
  '/media/porte/ruelle.webp',
  '/media/porte/patio.webp',
  '/media/maison/coupe.webp',
  ...Array.from({ length: NB_IMAGES_AEROPORT }, (_, i) => `/media/aeroport/${String(i + 1).padStart(3, '0')}.webp`),
]

const ecran = ref(null)
const affiche = reactive({ pourcent: 0 }) // valeur affichée (adoucie)
const pret = ref(false)
let termines = 0

function charger(url) {
  const fin = () => {
    termines++
    const vrai = Math.round((termines / (MEDIAS.length + 1)) * 100)
    gsap.to(affiche, { pourcent: vrai, duration: 0.6, ease: 'power2.out', overwrite: true })
  }
  // Les images passent par Image(), la vidéo par fetch() (elle sera ensuite lue depuis le cache)
  if (url.endsWith('.mp4')) return fetch(url).then((r) => r.blob()).then(fin, fin)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => {
      fin()
      resolve()
    }
    img.src = url
  })
}

onMounted(() => {
  // Taches floues qui dérivent lentement
  gsap.utils.toArray('.charge-blob').forEach((blob, i) => {
    gsap.to(blob, {
      xPercent: () => gsap.utils.random(-30, 30),
      yPercent: () => gsap.utils.random(-25, 25),
      scale: () => gsap.utils.random(0.85, 1.2),
      duration: gsap.utils.random(6, 9),
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      repeatRefresh: true,
      delay: i * -2,
    })
  })
  gsap.from('.charge-contenu > *', { opacity: 0, y: 20, filter: 'blur(8px)', duration: 1.4, ease: 'expo.out', stagger: 0.12 })

  const tout = Promise.all([...MEDIAS.map(charger), document.fonts.ready.then(() => termines++)])
  // Sécurité : si la connexion est très lente, on laisse entrer après 20 s
  const delaiMax = new Promise((resolve) => setTimeout(resolve, 20000))

  Promise.race([tout, delaiMax]).then(() => {
    gsap.to(affiche, {
      pourcent: 100,
      duration: 0.6,
      ease: 'power2.out',
      overwrite: true,
      onComplete: () => {
        pret.value = true
      },
    })
  })
})

function entrer(avecSon) {
  activerSon(avecSon) // appelé dans le clic : le navigateur autorise le son
  gsap.to(ecran.value, {
    opacity: 0,
    filter: 'blur(24px)',
    scale: 1.06,
    duration: 1.2,
    ease: 'power2.inOut',
    onComplete: () => emit('entrer'),
  })
}
</script>

<template>
  <div ref="ecran" class="chargement" role="dialog" aria-modal="true" aria-labelledby="charge-titre">
    <div class="charge-blobs" aria-hidden="true">
      <span class="charge-blob b1"></span>
      <span class="charge-blob b2"></span>
      <span class="charge-blob b3"></span>
      <span class="charge-blob b4"></span>
    </div>
    <div class="charge-grain" aria-hidden="true"></div>

    <div class="charge-contenu">
      <p class="charge-label">Un récit à faire défiler · Afrique du Nord · 2035</p>
      <h1 id="charge-titre" class="charge-titre">Maisons d'hier,<br />villes de demain</h1>

      <div class="charge-bas">
        <Transition name="fondu" mode="out-in">
          <div v-if="!pret" key="compteur" class="compteur" role="status" aria-live="polite">
            <span class="compteur-valeur">{{ Math.round(affiche.pourcent) }}</span>
            <span class="compteur-unite">%</span>
            <span class="visually-hidden">chargé</span>
          </div>

          <div v-else key="boutons" class="boutons">
            <button class="bouton bouton-principal" type="button" @click="entrer(true)">Entrer avec le son</button>
            <button class="bouton" type="button" @click="entrer(false)">Entrer sans le son</button>
          </div>
        </Transition>
        <p class="charge-conseil">Pensé pour ordinateur, avec le son.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chargement {
  /* Couleurs de la chambre de nuit : bleus profonds + lumière orangée (guirlande, lampadaire) */
  --nuit-fond: #0f1424;
  --nuit-bleu: #1e3a74;
  --nuit-indigo: #2b2d63;
  --nuit-orange: #e8893a;
  --nuit-ambre: #f2be62;
  --clair: #f4efe8;
  position: fixed;
  inset: 0;
  z-index: 100;
  overflow: hidden;
  background: var(--nuit-fond);
  color: var(--clair);
}

/* ---------- Taches floues (façon Ampully, en chaud) ---------- */
.charge-blobs {
  position: absolute;
  inset: -20%;
}
.charge-blob {
  position: absolute;
  border-radius: 50%;
  will-change: transform;
}
.b1 {
  width: 70vw;
  height: 70vw;
  left: -5%;
  top: -10%;
  background: radial-gradient(circle, var(--nuit-bleu) 0%, transparent 66%);
  opacity: 0.95;
}
.b2 {
  width: 60vw;
  height: 60vw;
  right: -5%;
  top: 20%;
  background: radial-gradient(circle, var(--nuit-indigo) 0%, transparent 66%);
  opacity: 0.9;
}
.b3 {
  width: 55vw;
  height: 55vw;
  left: 30%;
  bottom: -10%;
  background: radial-gradient(circle, var(--nuit-orange) 0%, transparent 66%);
  opacity: 0.55;
}
.b4 {
  width: 45vw;
  height: 45vw;
  left: 40%;
  top: 10%;
  background: radial-gradient(circle, var(--nuit-ambre) 0%, transparent 62%);
  opacity: 0.3;
}
.charge-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.12;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

/* ---------- Contenu ---------- */
.charge-contenu {
  position: relative;
  height: 100%;
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: var(--space-l);
}
.charge-label {
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}
.charge-titre {
  align-self: center;
  font-family: var(--font-title);
  font-size: clamp(3rem, 8vw, 8rem);
  font-weight: 800;
  font-stretch: 112%;
  line-height: 0.92;
  letter-spacing: -0.035em;
  text-transform: uppercase;
}
.charge-bas {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-m);
  min-height: 5rem;
}
.charge-conseil {
  font-size: 0.8rem;
  font-weight: 600;
  opacity: 0.7;
  text-align: right;
}

/* Compteur */
.compteur {
  display: flex;
  align-items: baseline;
  line-height: 0.85;
}
.compteur-valeur {
  font-size: clamp(4rem, 9vw, 8rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
}
.compteur-unite {
  font-size: clamp(1.5rem, 3vw, 2.5rem);
  font-weight: 800;
  margin-left: 0.3rem;
}

/* Boutons */
.boutons {
  display: flex;
  gap: var(--space-s);
  flex-wrap: wrap;
}
.bouton {
  padding: 1rem 1.6rem;
  border: 2px solid var(--clair);
  border-radius: 99px;
  background: transparent;
  color: var(--clair);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, transform 0.2s;
}
.bouton:hover {
  transform: translateY(-2px);
}
.bouton-principal {
  background: var(--clair);
  color: var(--nuit-fond);
}
.bouton:focus-visible {
  outline: 3px solid var(--clair);
  outline-offset: 4px;
}

.fondu-enter-active,
.fondu-leave-active {
  transition: opacity 0.5s, filter 0.5s;
}
.fondu-enter-from,
.fondu-leave-to {
  opacity: 0;
  filter: blur(8px);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
