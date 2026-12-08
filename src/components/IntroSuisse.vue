<script setup>
import { ref, computed, onUnmounted } from 'vue'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGsap } from '../composables/useGsap'

const section = ref(null)
const video = ref(null)

/* ---------- Le personnage : à changer ici, une seule fois ---------- */
const PRENOM = 'Inès' // provisoire
const VILLE = 'Lausanne'

/* ---------- La question au visiteur (story-board, page 1) ---------- */
const TEMP_MIN = 15
const TEMP_MAX = 40
const tempVisiteur = ref(26)
const aRepondu = ref(false)

// Couleur du curseur : du bleu (frais) au rouge (étouffant)
const couleurCurseur = computed(() => {
  const t = (tempVisiteur.value - TEMP_MIN) / (TEMP_MAX - TEMP_MIN)
  return gsap.utils.interpolate('#7fb3bd', '#ff6a45', t)
})

// Sa réponse selon la température choisie (story-board, page 2) — sans chiffres
const reponse = computed(() => {
  if (tempVisiteur.value < 24) return "T'as de la chance. Chez moi, c'est une autre histoire."
  if (tempVisiteur.value < 30) return 'Tu connais un peu. Chez moi, impossible de dormir.'
  return 'Alors tu vis la même chose que moi.'
})

/* ---------- Le son du ventilo, fabriqué dans le navigateur ---------- */
// Pas de fichier audio : un bruit filtré + un léger "battement" des pales.
const sonActif = ref(false)
let audio = null // { ctx, master }
const volumeScene = { v: 1 } // baisse quand on quitte la chambre

function creerVentilo() {
  const ctx = new AudioContext()
  // Bruit "brun" (grave et doux), en boucle
  const duree = 2 * ctx.sampleRate
  const buffer = ctx.createBuffer(1, duree, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let dernier = 0
  for (let i = 0; i < duree; i++) {
    const blanc = Math.random() * 2 - 1
    dernier = (dernier + 0.02 * blanc) / 1.02
    data[i] = dernier * 3.5
  }
  const bruit = ctx.createBufferSource()
  bruit.buffer = buffer
  bruit.loop = true

  const filtre = ctx.createBiquadFilter()
  filtre.type = 'lowpass'
  filtre.frequency.value = 900

  // Battement des pales : le volume ondule ~9 fois par seconde
  const pales = ctx.createGain()
  pales.gain.value = 0.85
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 9
  const profondeur = ctx.createGain()
  profondeur.gain.value = 0.15
  lfo.connect(profondeur).connect(pales.gain)

  // Petit ronronnement du moteur
  const moteur = ctx.createOscillator()
  moteur.frequency.value = 100
  const moteurGain = ctx.createGain()
  moteurGain.gain.value = 0.015

  const master = ctx.createGain()
  master.gain.value = 0

  bruit.connect(filtre).connect(pales).connect(master)
  moteur.connect(moteurGain).connect(master)
  master.connect(ctx.destination)
  bruit.start()
  lfo.start()
  moteur.start()
  return { ctx, master }
}

function appliquerVolume() {
  if (!audio) return
  const cible = sonActif.value ? 0.35 * volumeScene.v : 0
  audio.master.gain.setTargetAtTime(cible, audio.ctx.currentTime, 0.3)
}

function basculerSon() {
  if (!audio) audio = creerVentilo() // le navigateur exige un clic avant tout son
  sonActif.value = !sonActif.value
  if (audio.ctx.state === 'suspended') audio.ctx.resume()
  appliquerVolume()
}

onUnmounted(() => audio?.ctx.close())

// Le défilement du paysage dépend de la hauteur de l'image : on recalcule quand elle est chargée
const paysageCharge = () => ScrollTrigger.refresh()

useGsap(section, (self) => {
  // On attend la police pour que SplitText mesure les bons mots
  document.fonts.ready.then(() => {
    self.add(() => {
      const pensees = gsap.utils.toArray('.pensee').map((el) => SplitText.create(el, { type: 'words' }))
      const presentation = SplitText.create('.l-presentation', { type: 'words' })
      const voyage = SplitText.create('.l-voyage', { type: 'words' })
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        section.value.classList.add('statique')
        video.value?.pause() // l'image fixe reste affichée
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Les taches de chaleur (visibles quand le jour se lève) dérivent lentement
        gsap.utils.toArray('.blob').forEach((blob, i) => {
          gsap.to(blob, {
            xPercent: () => gsap.utils.random(-25, 25),
            yPercent: () => gsap.utils.random(-20, 20),
            scale: () => gsap.utils.random(0.9, 1.15),
            duration: gsap.utils.random(8, 12),
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            repeatRefresh: true,
            delay: i * -3,
          })
        })

        // L'avion bouge très légèrement, comme en vol
        gsap.set('.vol-cadre', { xPercent: -50, yPercent: -50 })
        gsap.to('.vol-cadre', {
          y: 6,
          rotation: 0.4,
          duration: 2.6,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        })

        /* ---------- Au chargement ---------- */
        gsap.from('.nuit-video', { opacity: 0, scale: 1.04, duration: 2.4, ease: 'power2.out' })
        gsap.from('.entete > *', { opacity: 0, y: -12, duration: 1.2, delay: 0.6, ease: 'power2.out', stagger: 0.15 })
        gsap.from('.indice', { opacity: 0, duration: 1, delay: 1.6 })

        /* ---------- Au scroll ---------- */
        const net = { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out' }
        const sortie = { opacity: 0, y: -24, filter: 'blur(10px)', ease: 'power2.in' }
        const flouEntree = { opacity: 0, y: 30, filter: 'blur(12px)' }
        const mots = () => ({ ...net, duration: 1, stagger: 0.08 })

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section.value,
            start: 'top top',
            end: '+=1100%',
            pin: true,
            scrub: 1.2,
            refreshPriority: 10, // calculé avant les salles suivantes
            invalidateOnRefresh: true, // recalcule le défilement du paysage si la fenêtre change
          },
        })

        tl.to('.indice', { opacity: 0, duration: 0.6 }, 0)
          // Ses pensées, une à une, comme une nuit sans sommeil
          .set('.pensee', { opacity: 1 }, 0)
          // (chaque pensée disparaît avant que la suivante arrive)
          .to(pensees[0].words, mots(), 0.4)
          .to('.p1', { ...sortie, duration: 0.7 }, 2)
          .to(pensees[1].words, mots(), 2.8)
          .to('.p2', { ...sortie, duration: 0.7 }, 4.6)
          .to(pensees[2].words, mots(), 5.4)
          .to('.p3', { ...sortie, duration: 0.7 }, 7)

          // Elle se présente, puis se tourne vers le visiteur
          .to(presentation.words, mots(), 7.8)
          .fromTo('.question', flouEntree, { ...net, duration: 1.2 }, 8.6)
          .to('.l-presentation', { ...sortie, duration: 1 }, 12.3)
          .to('.question', { ...sortie, duration: 1 }, 12.5)

          // Sa réponse
          .fromTo('.l-reponse', flouEntree, { ...net, duration: 1.2 }, 13)
          .to('.l-reponse', { ...sortie, duration: 1 }, 15.4)

          // Le jour se lève : on quitte la chambre, le son s'éteint doucement
          .to('.nuit', { opacity: 0, duration: 2, ease: 'power1.inOut' }, 15)
          .to('.scene, .entete', { color: '#2b2118', duration: 2 }, 15)
          .to(
            volumeScene,
            { v: 0, duration: 2, onUpdate: appliquerVolume },
            15,
          )

          // Le départ vers le Maroc (story-board, page 3) : dans l'avion, près du hublot
          .fromTo('.vol', { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' }, 15.6)
          .fromTo('.vol-cadre', { scale: 1.15 }, { scale: 1, duration: 2.4, ease: 'power2.out' }, 15.6)
          .fromTo('.trajet-barre', flouEntree, { ...net, duration: 1 }, 16.8)

          // Le paysage défile derrière la vitre : Alpes → Méditerranée → Maroc
          .fromTo(
            '.paysage-img',
            { yPercent: 0 },
            {
              yPercent: (i, el) => -100 * (1 - el.parentElement.clientHeight / el.clientHeight),
              duration: 6,
              ease: 'power1.inOut',
            },
            16.4,
          )
          // …et le petit avion avance sur la ligne Lausanne → Maroc
          .fromTo('.barre-rempli', { scaleX: 0 }, { scaleX: 1, duration: 6, ease: 'power1.inOut' }, 16.4)
          .fromTo('.barre-avion', { left: '0%' }, { left: '100%', duration: 6, ease: 'power1.inOut' }, 16.4)
          .to(voyage.words, mots(), 18.4)

        // Cette scène est créée après les autres (on attend la police) :
        // on recalcule l'ordre et les positions de tous les ScrollTriggers
        ScrollTrigger.sort()
        ScrollTrigger.refresh()
      })
    })
  })
})
</script>

<template>
  <section ref="section" class="intro">
    <!-- Fond de jour : taches de chaleur (apparaît quand la nuit s'efface) -->
    <div class="blobs" aria-hidden="true">
      <span class="blob blob-ambre"></span>
      <span class="blob blob-peche"></span>
      <span class="blob blob-jaune"></span>
      <span class="blob blob-chaud"></span>
    </div>

    <!-- Le vol : par le hublot, le paysage défile (apparaît quand la nuit s'efface) -->
    <div class="vol" role="img" aria-label="Par le hublot de l'avion, on survole les Alpes, la Méditerranée, puis le Maroc.">
      <div class="vol-cadre">
        <div class="vol-paysage vol-paysage-principal">
          <img class="paysage-img" src="/media/voyage/paysage.webp" alt="" @load="paysageCharge" />
        </div>
        <div class="vol-paysage vol-paysage-gauche">
          <img class="paysage-img" src="/media/voyage/paysage.webp" alt="" />
        </div>
        <img class="vol-hublot" src="/media/voyage/hublot.webp" alt="" />
      </div>
    </div>

    <!-- La nuit : la chambre sous les toits, le ventilo tourne -->
    <div class="nuit" aria-hidden="true">
      <video
        ref="video"
        class="nuit-video"
        src="/media/combles-nuit.mp4"
        poster="/media/combles-nuit.webp"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
      ></video>
      <div class="nuit-voile"></div>
    </div>

    <div class="grain" aria-hidden="true"></div>

    <!-- En-tête discret : le contexte du projet + le son -->
    <header class="entete">
      <p class="entete-titre">
        Maisons d'hier, villes de demain
        <span class="entete-sous-titre">Un récit à faire défiler · Afrique du Nord · 2035</span>
      </p>
      <button class="son" type="button" :aria-pressed="sonActif" @click="basculerSon">
        <span class="son-barres" :class="{ actif: sonActif }" aria-hidden="true">
          <i></i><i></i><i></i>
        </span>
        {{ sonActif ? 'Son activé' : 'Activer le son' }}
      </button>
    </header>

    <div class="scene">
      <div class="plateau">
        <!-- Ses pensées -->
        <p class="pensee p1">{{ VILLE }}, 3 h 12. Toujours pas dormi.</p>
        <p class="pensee p2">Le ventilo tourne depuis des heures. Il ne brasse que de l'air chaud.</p>
        <p class="pensee p3">Sous le toit, la chaleur de la journée ne repart jamais.</p>

        <!-- Sa question au visiteur -->
        <div class="question">
          <label class="question-texte" for="temp-visiteur">Et toi, il fait combien chez toi en plein été&nbsp;?</label>
          <p class="question-valeur" :style="{ color: couleurCurseur }" aria-hidden="true">
            {{ tempVisiteur }}°C
          </p>
          <input
            id="temp-visiteur"
            v-model.number="tempVisiteur"
            class="curseur"
            type="range"
            :min="TEMP_MIN"
            :max="TEMP_MAX"
            step="1"
            :style="{ '--couleur': couleurCurseur }"
            @input="aRepondu = true"
          />
          <p class="question-aide">
            {{ aRepondu ? 'Merci ! Continue à défiler ↓' : 'Glisse le curseur, puis continue à défiler' }}
          </p>
        </div>

      </div>

      <div class="lignes">
        <p class="ligne l-presentation">Moi, c'est {{ PRENOM }}. J'habite sous les toits, dans un vieux bâtiment.</p>
        <p class="ligne l-reponse" aria-live="polite">{{ reponse }}</p>
        <p class="ligne l-voyage">
          C'est les vacances d'été. Je pars au Maroc chez ma grand&#8209;mère. Franchement, j'ai pas envie&nbsp;:
          je vais mourir de chaud.
        </p>
      </div>
    </div>

    <!-- Le trajet, en petit : Lausanne → Maroc -->
    <div class="trajet-barre" aria-hidden="true">
      <span>{{ VILLE }}</span>
      <div class="barre">
        <div class="barre-rempli"></div>
        <svg class="barre-avion" viewBox="-16 -16 32 32">
          <path d="M0 -12 L3 -3 L14 2 L14 5 L3 2 L2 9 L6 12 L6 14 L0 12 L-6 14 L-6 12 L-2 9 L-3 2 L-14 5 L-14 2 L-3 -3 Z" transform="rotate(90)" />
        </svg>
      </div>
      <span>Maroc</span>
    </div>

    <p class="indice" aria-hidden="true">Défiler ↓</p>
  </section>
</template>

<style scoped>
.intro {
  --clair: #f4efe8;
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: var(--color-bg);
  color: var(--clair);
}

/* ---------- Fond de jour ---------- */
.blobs {
  position: absolute;
  inset: -25%;
}
.blob {
  position: absolute;
  border-radius: 50%;
  will-change: transform;
}
.blob-ambre {
  width: 75vw;
  height: 75vw;
  left: 0;
  top: 0;
  background: radial-gradient(circle, var(--heat-amber) 0%, transparent 68%);
  opacity: 0.85;
}
.blob-peche {
  width: 65vw;
  height: 65vw;
  right: 0;
  top: 25%;
  background: radial-gradient(circle, var(--heat-peach) 0%, transparent 68%);
  opacity: 0.75;
}
.blob-jaune {
  width: 60vw;
  height: 60vw;
  left: 30%;
  bottom: 0;
  background: radial-gradient(circle, var(--heat-yellow) 0%, transparent 68%);
  opacity: 0.85;
}
.blob-chaud {
  width: 70vw;
  height: 70vw;
  left: 25%;
  top: 15%;
  background: radial-gradient(circle, var(--heat-red) 0%, transparent 65%);
  opacity: 0.35;
}

/* ---------- Le vol ---------- */
.vol {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
/* Cadre au format de l'image du hublot, qui couvre tout l'écran (comme object-fit: cover) */
.vol-cadre {
  position: absolute;
  left: 64%; /* hublot décalé à droite : le texte garde sa place à gauche */
  top: 50%; /* centré par GSAP (xPercent/yPercent : -50) */
  width: max(135vw, calc(100vh * 1376 / 768 * 1.15));
  aspect-ratio: 1376 / 768;
}
.vol-hublot {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* Le paysage, derrière les vitres découpées */
.vol-paysage {
  position: absolute;
  top: 11%;
  height: 76%;
  overflow: hidden;
  background: #9cc3d8;
}
.vol-paysage-principal {
  left: 33%;
  width: 34%;
}
.vol-paysage-gauche {
  left: -2%;
  width: 8%;
}
.paysage-img {
  display: block;
  width: 100%;
  will-change: transform;
}
.vol-paysage-gauche .paysage-img {
  width: 425%; /* même échelle que la vitre principale */
  margin-left: -150%;
}

/* La ligne du trajet */
.trajet-barre {
  position: absolute;
  z-index: 3;
  right: var(--space-l);
  bottom: var(--space-l);
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0;
}
.barre {
  position: relative;
  width: min(280px, 30vw);
  height: 2px;
  background: rgba(43, 33, 24, 0.2);
}
.barre-rempli {
  position: absolute;
  inset: 0;
  background: var(--color-text);
  transform-origin: left center;
  transform: scaleX(0);
}
.barre-avion {
  position: absolute;
  top: 50%;
  left: 0;
  width: 18px;
  height: 18px;
  translate: -50% -50%;
  fill: var(--color-text);
}

/* ---------- La nuit ---------- */
.nuit {
  position: absolute;
  inset: 0;
  background: #120d0a;
}
.nuit-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* Voile sombre pour que le texte reste lisible sur l'image */
.nuit-voile {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(14, 10, 8, 0.78) 0%, rgba(14, 10, 8, 0.35) 55%, rgba(14, 10, 8, 0.1) 100%),
    linear-gradient(0deg, rgba(14, 10, 8, 0.6) 0%, transparent 40%);
}

/* ---------- Grain ---------- */
.grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.14;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

/* ---------- En-tête ---------- */
.entete {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 3;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: var(--space-m) var(--space-l);
  color: var(--clair);
}
.entete-titre {
  display: grid;
  gap: 0.2rem;
  font-weight: 800;
  font-size: 0.95rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
.entete-sous-titre {
  font-weight: 500;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  opacity: 0.7;
}
.son {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 1rem;
  border: 1.5px solid currentColor;
  border-radius: 99px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}
.son:hover {
  background: var(--clair);
  color: #1a1310;
}
.son:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 4px;
}
.son-barres {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}
.son-barres i {
  width: 2px;
  height: 4px;
  background: currentColor;
  transition: height 0.2s;
}
.son-barres.actif i {
  animation: barre 0.9s ease-in-out infinite alternate;
}
.son-barres.actif i:nth-child(2) {
  animation-delay: -0.3s;
}
.son-barres.actif i:nth-child(3) {
  animation-delay: -0.6s;
}
@keyframes barre {
  from {
    height: 3px;
  }
  to {
    height: 12px;
  }
}

/* ---------- Scène ---------- */
.scene {
  position: relative;
  height: 100%;
  display: grid;
  grid-template-rows: 1fr auto;
  padding: calc(var(--space-l) * 1.6) var(--space-l) var(--space-l);
}

/* Tous les "plans" se superposent */
.plateau {
  grid-row: 1;
  display: grid;
  align-items: center;
  min-height: 0;
}
.plateau > * {
  grid-area: 1 / 1;
  pointer-events: none; /* les plans superposés ne bloquent pas le curseur */
}
.plateau > .question {
  z-index: 1;
  pointer-events: auto;
}

/* Ses pensées : grandes, à gauche, sur la partie sombre de l'image */
.pensee {
  justify-self: start;
  max-width: 16ch;
  font-family: var(--font-title);
  font-size: clamp(2.2rem, 4.6vw, 4.6rem);
  font-weight: 800;
  font-stretch: 105%;
  line-height: 1.02;
  letter-spacing: -0.03em;
  opacity: 0;
}

/* ---------- La question ---------- */
.question {
  justify-self: center;
  display: grid;
  justify-items: center;
  gap: var(--space-s);
  text-align: center;
  opacity: 0;
}
.question-texte {
  font-family: var(--font-title);
  font-size: clamp(2rem, 4.4vw, 4.4rem);
  font-weight: 800;
  font-stretch: 105%;
  line-height: 1;
  letter-spacing: -0.03em;
  max-width: 16ch;
}
.question-valeur {
  font-size: clamp(3rem, 7vw, 6rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  transition: color 0.2s;
}
.question-aide {
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.7;
}

/* Curseur façon thermomètre */
.curseur {
  --couleur: #7fb3bd;
  appearance: none;
  width: min(520px, 70vw);
  height: 6px;
  border-radius: 99px;
  background: linear-gradient(90deg, #7fb3bd, #eea63c, #ff6a45);
  cursor: pointer;
  margin-block: var(--space-m);
}
.curseur::-webkit-slider-thumb {
  appearance: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--clair);
  border: 4px solid var(--couleur);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  transition: transform 0.15s;
}
.curseur::-moz-range-thumb {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--clair);
  border: 4px solid var(--couleur);
}
.curseur:active::-webkit-slider-thumb {
  transform: scale(1.2);
}
.curseur:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 8px;
}

/* ---------- Textes du récit : en bas à gauche ---------- */
.lignes {
  grid-row: 2;
  display: grid;
}
.ligne {
  grid-area: 1 / 1;
  align-self: end;
  max-width: 26ch;
  font-size: clamp(1.4rem, 2.4vw, 2.4rem);
  font-weight: 600;
  font-stretch: 95%;
  line-height: 1.15;
  letter-spacing: -0.015em;
  opacity: 0;
}
/* Ces textes se révèlent mot par mot */
.l-presentation,
.l-voyage {
  opacity: 1;
}
.l-voyage {
  max-width: 20ch; /* reste à gauche du hublot */
}
.pensee :deep(div),
.l-presentation :deep(div),
.l-voyage :deep(div) {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(6px);
}

.indice {
  position: absolute;
  right: var(--space-l);
  bottom: var(--space-l);
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  opacity: 0.7;
}

/* ---------- Version sans animation ---------- */
.statique {
  height: auto;
  min-height: 100vh;
}
.statique .nuit {
  position: fixed;
  z-index: 0;
}
.statique .vol {
  display: none;
}
.statique .plateau > *,
.statique .ligne {
  grid-area: auto;
  opacity: 1;
  margin-block: var(--space-m);
}
.statique .pensee :deep(div),
.statique .l-presentation :deep(div),
.statique .l-voyage :deep(div) {
  opacity: 1;
  transform: none;
  filter: none;
}
</style>
