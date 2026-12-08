import { reactive } from 'vue'

/**
 * Ambiance sonore du site, entièrement fabriquée dans le navigateur (Web Audio) :
 * aucun fichier audio, donc aucun droit à gérer.
 *
 * Couches de fond (0 = muette, 1 = pleine) que les scènes animent avec GSAP :
 *   ventilo – la chambre : ventilateur + voitures qui passent au loin dans la rue
 *   cabine  – l'avion : grondement grave des moteurs + sifflement des réacteurs
 *   hall    – l'aéroport : clim + brouhaha des voyageurs
 *   chaleur – dehors : cigales + vent chaud par rafales
 *   fontaine – chez la grand-mère : le filet d'eau de la fontaine du patio
 *
 * Sons ponctuels (un coup) : evenement('avion') le « ding-dong » de la cabine,
 * evenement('aeroport') le jingle d'annonce, evenement('portes') le souffle des portes.
 *
 * Exemple dans une scène :
 *   tl.to(niveaux, { cabine: 1, duration: 2, onUpdate: appliquer }, 15)
 */

export const son = reactive({ actif: false })

// Niveaux voulus par les scènes (même quand le son est coupé)
export const niveaux = { ventilo: 1, cabine: 0, hall: 0, chaleur: 0, fontaine: 0 }

// Volume maximal de chaque couche — à régler ici
const VOLUME = { ventilo: 0.32, cabine: 0.38, hall: 0.22, chaleur: 0.26, fontaine: 0.5 }

let ctx = null
let master = null
const couches = {} // { nom: GainNode }
let minuterieVoitures = null

/* ---------- Petits outils ---------- */

// Bruit "brun" (grave), "rose" (moyen) ou "blanc" (aigu), en boucle
function bruit(type = 'brun', secondes = 4) {
  const n = secondes * ctx.sampleRate
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate)
  const d = buffer.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let dernier = 0
  for (let i = 0; i < n; i++) {
    const blanc = Math.random() * 2 - 1
    if (type === 'blanc') d[i] = blanc * 0.5
    else if (type === 'rose') {
      b0 = 0.997 * b0 + 0.029 * blanc
      b1 = 0.985 * b1 + 0.032 * blanc
      b2 = 0.95 * b2 + 0.048 * blanc
      d[i] = (b0 + b1 + b2 + blanc * 0.05) * 1.6
    } else {
      dernier = (dernier + 0.02 * blanc) / 1.02
      d[i] = dernier * 3.5
    }
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.start()
  return src
}

function filtre(type, frequence, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = frequence
  f.Q.value = q
  return f
}

function gain(valeur) {
  const g = ctx.createGain()
  g.gain.value = valeur
  return g
}

// Fait onduler un paramètre (battement, chant, houle…)
function moduler(param, frequence, profondeur, type = 'sine') {
  const lfo = ctx.createOscillator()
  lfo.type = type
  lfo.frequency.value = frequence
  lfo.connect(gain(profondeur)).connect(param)
  lfo.start()
}

function oscillateur(frequence, volume, sortie, type = 'sine') {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = frequence
  o.connect(gain(volume)).connect(sortie)
  o.start()
  return o
}

/* ---------- Les couches de fond ---------- */

function creerChambre(sortie) {
  // Ventilateur : souffle + battement des pales + moteur qui ronronne (un peu tonal)
  const pales = gain(0.8)
  moduler(pales.gain, 9, 0.2)
  bruit('rose').connect(filtre('lowpass', 1100)).connect(pales).connect(sortie)
  const moteur = gain(1)
  oscillateur(118, 0.035, moteur, 'triangle')
  oscillateur(236, 0.012, moteur, 'sine')
  moteur.connect(sortie)
}

// Une voiture passe au loin dans la rue, de gauche à droite (ou l'inverse)
function voiturePasse() {
  if (!ctx || !son.actif || document.hidden || niveaux.ventilo < 0.3) return
  const t = ctx.currentTime
  const duree = 4 + Math.random() * 2
  const src = bruit('brun', 7)
  const f = filtre('lowpass', 250)
  f.frequency.setValueAtTime(250, t)
  f.frequency.linearRampToValueAtTime(900, t + duree / 2)
  f.frequency.linearRampToValueAtTime(250, t + duree)
  const g = gain(0)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.5, t + duree / 2)
  g.gain.linearRampToValueAtTime(0, t + duree)
  const p = ctx.createStereoPanner()
  const sens = Math.random() < 0.5 ? 1 : -1
  p.pan.setValueAtTime(-0.9 * sens, t)
  p.pan.linearRampToValueAtTime(0.9 * sens, t + duree)
  // Passe par la couche "ventilo" : suit donc son volume et le bouton son
  src.connect(f).connect(g).connect(p).connect(couches.ventilo)
  src.stop(t + duree + 0.1)
}

function creerCabine(sortie) {
  // Grondement grave des moteurs, qui ondule très lentement
  const corps = gain(1)
  moduler(corps.gain, 0.12, 0.15)
  bruit('brun').connect(filtre('lowpass', 180)).connect(gain(1.4)).connect(corps).connect(sortie)
  // Sifflement aigu et lointain des réacteurs
  bruit('blanc').connect(filtre('bandpass', 2600, 6)).connect(gain(0.08)).connect(sortie)
  oscillateur(62, 0.05, sortie) // vibration sourde de la carlingue
}

function creerHall(sortie) {
  // Clim du hall
  bruit('rose').connect(filtre('highpass', 300)).connect(filtre('lowpass', 2000)).connect(gain(0.25)).connect(sortie)
  // Brouhaha des voyageurs : plusieurs bandes de "voix" qui montent et descendent au hasard
  const voix = [
    [420, 1.3],
    [760, 2.1],
    [1150, 3.4],
    [1700, 2.7],
  ]
  voix.forEach(([freq, vitesse]) => {
    const v = gain(0.35)
    moduler(v.gain, vitesse, 0.3)
    moduler(v.gain, vitesse * 0.37, 0.2)
    bruit('rose').connect(filtre('bandpass', freq, 4)).connect(v).connect(sortie)
  })
}

function creerChaleur(sortie) {
  // Vent chaud par rafales
  const vent = gain(0.5)
  moduler(vent.gain, 0.09, 0.45)
  bruit('rose').connect(filtre('bandpass', 500, 0.8)).connect(vent).connect(sortie)

  // Cigales : bruit aigu filtré, haché très vite, qui gonfle et retombe
  const cigale = (freq, hachage, houle, pan) => {
    const g = gain(0.5)
    moduler(g.gain, hachage, 0.5, 'square') // le crépitement
    const vague = gain(0.7)
    moduler(vague.gain, houle, 0.5) // les cigales montent et retombent
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    bruit('blanc').connect(filtre('bandpass', freq, 10)).connect(g).connect(vague).connect(p).connect(sortie)
  }
  cigale(4600, 24, 0.23, -0.6)
  cigale(5300, 29, 0.17, 0.5)
  cigale(6100, 33, 0.31, 0)
}

function creerFontaine(sortie) {
  // Fond très doux : l'eau qui coule dans le bassin (pas d'ondulation régulière,
  // sinon on croirait entendre un ventilateur)
  bruit('rose').connect(filtre('highpass', 900)).connect(filtre('lowpass', 5000)).connect(gain(0.12)).connect(sortie)
}

// Le filet d'eau : une pluie de petites bulles (une note qui monte très vite, très courte),
// jouées au hasard plusieurs dizaines de fois par seconde
let minuterieBulles = null
function bulle() {
  if (!ctx || !son.actif || document.hidden || niveaux.fontaine < 0.05) return
  const t = ctx.currentTime
  const depart = 450 + Math.random() * 1100
  const duree = 0.03 + Math.random() * 0.05
  const o = ctx.createOscillator()
  o.frequency.setValueAtTime(depart, t)
  o.frequency.exponentialRampToValueAtTime(depart * (1.6 + Math.random()), t + duree)
  const g = gain(0)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.04 + Math.random() * 0.1, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0005, t + duree)
  const p = ctx.createStereoPanner()
  p.pan.value = Math.random() * 0.6 - 0.3
  o.connect(g).connect(p).connect(couches.fontaine)
  o.start(t)
  o.stop(t + duree + 0.02)
}

/* ---------- Sons ponctuels ---------- */

// Une note de carillon (attaque nette, longue résonance)
function note(freq, debut, volume = 0.18, duree = 1.6) {
  const t = ctx.currentTime + debut
  const g = gain(0)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0008, t + duree)
  g.connect(master)
  const fondamentale = ctx.createOscillator()
  fondamentale.frequency.value = freq
  fondamentale.connect(g)
  const harmonique = ctx.createOscillator()
  harmonique.frequency.value = freq * 2.01
  harmonique.connect(gain(0.25)).connect(g)
  for (const o of [fondamentale, harmonique]) {
    o.start(t)
    o.stop(t + duree + 0.1)
  }
}

const EVENEMENTS = {
  // « Ding-dong » de la cabine (consigne lumineuse)
  avion: () => {
    note(1318.5, 0)
    note(1046.5, 0.55)
  },
  // Jingle d'annonce dans l'aéroport (trois notes montantes)
  aeroport: () => {
    note(523.3, 0, 0.14, 1.2)
    note(659.3, 0.32, 0.14, 1.2)
    note(784, 0.64, 0.14, 1.8)
  },
  // Souffle des portes qui s'ouvrent
  portes: () => {
    const t = ctx.currentTime
    const src = bruit('blanc', 2)
    const f = filtre('bandpass', 300, 1.5)
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(2400, t + 0.6)
    f.frequency.exponentialRampToValueAtTime(700, t + 1.8)
    const g = gain(0)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.35, t + 0.4)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.9)
    src.connect(f).connect(g).connect(master)
    src.stop(t + 2)
  },
}

/* ---------- API ---------- */

function demarrer() {
  if (ctx) return
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = gain(1)
  master.connect(ctx.destination)
  const fabriques = {
    ventilo: creerChambre,
    cabine: creerCabine,
    hall: creerHall,
    chaleur: creerChaleur,
    fontaine: creerFontaine,
  }
  for (const [nom, fabrique] of Object.entries(fabriques)) {
    couches[nom] = gain(0)
    couches[nom].connect(master)
    fabrique(couches[nom])
  }

  // Une voiture passe dans la rue toutes les 9 à 16 secondes
  const prochaine = () => {
    minuterieVoitures = setTimeout(() => {
      voiturePasse()
      prochaine()
    }, 9000 + Math.random() * 7000)
  }
  prochaine()

  // Les bulles de la fontaine, toutes les 20 à 90 millisecondes
  const bulleSuivante = () => {
    minuterieBulles = setTimeout(() => {
      bulle()
      bulleSuivante()
    }, 20 + Math.random() * 70)
  }
  bulleSuivante()

  // Le son s'arrête quand on quitte la page (autre onglet, fenêtre réduite…)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.suspend()
    else if (son.actif) ctx.resume()
  })
  window.addEventListener('pagehide', () => ctx.suspend())
}

/** Met les volumes à jour (à appeler après avoir changé `niveaux`). */
export function appliquer() {
  if (!ctx) return
  for (const nom of Object.keys(couches)) {
    const cible = son.actif ? VOLUME[nom] * niveaux[nom] : 0
    couches[nom].gain.setTargetAtTime(cible, ctx.currentTime, 0.25)
  }
}

/** Active / coupe le son. Doit être appelé depuis un clic (règle des navigateurs). */
export function activerSon(actif = !son.actif) {
  if (actif) demarrer()
  son.actif = actif
  if (!ctx) return
  if (actif) ctx.resume()
  appliquer()
}

/** Joue un son ponctuel : 'avion', 'aeroport' ou 'portes'. */
export function evenement(nom) {
  if (!ctx || !son.actif || document.hidden) return
  EVENEMENTS[nom]?.()
}
