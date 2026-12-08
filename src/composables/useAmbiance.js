import { reactive } from 'vue'

/**
 * Ambiance sonore du site, entièrement fabriquée dans le navigateur (Web Audio) :
 * aucun fichier audio, donc aucun droit à gérer.
 *
 * Couches (0 = muette, 1 = pleine) que les scènes animent avec GSAP :
 *   ventilo   – la chambre sous les toits
 *   cabine    – le ronronnement de l'avion
 *   hall      – la clim du hall de l'aéroport
 *   chaleur   – dehors : cigales + rumeur lointaine
 * + souffle() : le "whoosh" des portes qui s'ouvrent.
 *
 * Exemple dans une scène :
 *   tl.to(niveaux, { cabine: 1, duration: 2, onUpdate: appliquer }, 15)
 */

export const son = reactive({ actif: false })

// Niveaux voulus par les scènes (même quand le son est coupé)
export const niveaux = { ventilo: 1, cabine: 0, hall: 0, chaleur: 0 }

// Volume maximal de chaque couche
const VOLUME = { ventilo: 0.35, cabine: 0.3, hall: 0.12, chaleur: 0.22 }

let ctx = null
let master = null
const couches = {} // { nom: GainNode }

/* ---------- Petits outils ---------- */

// Bruit "brun" (grave et doux) ou "blanc" (aigu), en boucle
function bruit(type = 'brun', secondes = 3) {
  const n = secondes * ctx.sampleRate
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate)
  const d = buffer.getChannelData(0)
  let dernier = 0
  for (let i = 0; i < n; i++) {
    const blanc = Math.random() * 2 - 1
    if (type === 'blanc') d[i] = blanc * 0.5
    else {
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

// Fait onduler un gain (ex. battement des pales, chant des cigales)
function moduler(param, frequence, profondeur, type = 'sine') {
  const lfo = ctx.createOscillator()
  lfo.type = type
  lfo.frequency.value = frequence
  const p = gain(profondeur)
  lfo.connect(p).connect(param)
  lfo.start()
  return lfo
}

function ronron(frequence, volume, sortie) {
  const o = ctx.createOscillator()
  o.frequency.value = frequence
  o.connect(gain(volume)).connect(sortie)
  o.start()
}

/* ---------- Les couches ---------- */

function creerVentilo(sortie) {
  // Souffle grave + battement des pales (~9 fois par seconde) + petit moteur
  const pales = gain(0.85)
  moduler(pales.gain, 9, 0.15)
  bruit('brun').connect(filtre('lowpass', 900)).connect(pales).connect(sortie)
  ronron(100, 0.015, sortie)
}

function creerCabine(sortie) {
  // Ronronnement sourd de l'avion, avec une très lente ondulation
  const corps = gain(1)
  moduler(corps.gain, 0.15, 0.12)
  bruit('brun').connect(filtre('lowpass', 260)).connect(corps).connect(sortie)
  bruit('brun').connect(filtre('bandpass', 520, 1.2)).connect(gain(0.25)).connect(sortie)
  ronron(88, 0.02, sortie)
}

function creerHall(sortie) {
  // Clim du hall : souffle doux, un peu plus aigu
  bruit('blanc').connect(filtre('lowpass', 1400)).connect(filtre('highpass', 200)).connect(gain(0.6)).connect(sortie)
  ronron(60, 0.01, sortie)
}

function creerChaleur(sortie) {
  // Rumeur lointaine (route, vent chaud)
  bruit('brun').connect(filtre('lowpass', 380)).connect(gain(0.7)).connect(sortie)

  // Cigales : bruit aigu filtré, haché très vite, qui gonfle et retombe
  const cigale = (freq, hachage, houle) => {
    const g = gain(0.5)
    moduler(g.gain, hachage, 0.5, 'square') // le "crépitement"
    const vague = gain(0.6)
    moduler(vague.gain, houle, 0.4) // les cigales montent et descendent
    bruit('blanc').connect(filtre('bandpass', freq, 9)).connect(g).connect(vague).connect(sortie)
  }
  cigale(4600, 24, 0.23)
  cigale(5300, 29, 0.17)
}

/* ---------- API ---------- */

function demarrer() {
  if (ctx) return
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = gain(1)
  master.connect(ctx.destination)
  const fabriques = { ventilo: creerVentilo, cabine: creerCabine, hall: creerHall, chaleur: creerChaleur }
  for (const [nom, fabrique] of Object.entries(fabriques)) {
    couches[nom] = gain(0)
    couches[nom].connect(master)
    fabrique(couches[nom])
  }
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
  if (ctx?.state === 'suspended') ctx.resume()
  appliquer()
}

/** Le souffle des portes qui s'ouvrent (un coup). */
export function souffle() {
  if (!ctx || !son.actif) return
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
}
