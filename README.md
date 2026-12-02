# Site scrollytelling — Digital Storytelling (HEIG-VD)

Récit interactif sur les maisons traditionnelles d'Afrique du Nord et la chaleur urbaine d'ici 2035.

## Stack
- Vue 3 + Vite
- GSAP (ScrollTrigger, SplitText, DrawSVG)
- Lenis (scroll fluide)

## Lancer le projet
```bash
npm install
npm run dev
```

## Structure
- `src/components/` — une partie du récit par composant (intro, grand-mère, salles 1 à 4)
- `src/composables/useGsap.js` — crée et nettoie les animations GSAP d'un composant
- `src/styles/` — variables (couleurs, typo, espacements) et styles de base
