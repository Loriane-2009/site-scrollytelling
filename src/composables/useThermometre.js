import { reactive } from 'vue'

/**
 * État partagé du thermomètre qui suit Inès sur tout le site.
 * - visible : 0 (caché) → 1 (affiché)
 * - niveau  : 0 (frais, bleu) → 1 (brûlant, rouge)
 * Les scènes l'animent avec GSAP, ex. gsap.to(thermometre, { niveau: 0.9 }).
 * Pas de chiffres : seule la couleur et la hauteur racontent la chaleur.
 */
export const thermometre = reactive({
  visible: 0,
  niveau: 0.35,
})
