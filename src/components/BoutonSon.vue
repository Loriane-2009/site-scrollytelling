<!-- Bouton son fixe, visible sur tout le site -->
<script setup>
import { son, activerSon } from '../composables/useAmbiance'
</script>

<template>
  <button class="son" type="button" :aria-pressed="son.actif" @click="activerSon()">
    <span class="son-barres" :class="{ actif: son.actif }" aria-hidden="true"><i></i><i></i><i></i></span>
    {{ son.actif ? 'Son activé' : 'Activer le son' }}
  </button>
</template>

<style scoped>
.son {
  position: fixed;
  top: var(--space-m);
  right: var(--space-l);
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 1rem;
  border: 0;
  border-radius: 99px;
  /* Pastille sombre translucide : lisible sur la nuit comme sur le jour */
  background: rgba(26, 19, 16, 0.55);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #f4efe8;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.2s;
}
.son:hover {
  background: rgba(26, 19, 16, 0.8);
}
.son:focus-visible {
  outline: 3px solid #f4efe8;
  outline-offset: 3px;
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
</style>
