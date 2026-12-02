import { onMounted, onUnmounted } from 'vue'
import gsap from 'gsap'

/**
 * Crée les animations GSAP d'un composant et les nettoie quand il disparaît.
 * Les sélecteurs ('.titre', etc.) sont limités à l'élément `scope`.
 *
 * @param {import('vue').Ref<HTMLElement>} scope  ref de l'élément racine du composant
 * @param {(self: gsap.Context) => void} setup    fonction qui crée les animations
 */
export function useGsap(scope, setup) {
  let ctx
  onMounted(() => {
    ctx = gsap.context(setup, scope.value)
  })
  onUnmounted(() => ctx?.revert())
}
