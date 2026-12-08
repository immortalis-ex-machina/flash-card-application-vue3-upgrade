<script setup lang="ts">
import { ref } from 'vue';
defineProps<{ label: string; direction: 'previous' | 'next' }>();
defineEmits<{ click: [] }>();
const dismissed = ref(false);
</script>

<template>
  <button type="button" class="arrowNavigation" :aria-label="label" @click="$emit('click')" @keydown.esc="dismissed = true" @blur="dismissed = false" @mouseleave="dismissed = false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="direction === 'previous' ? 'M14.5 5 7.5 12l7 7' : 'M9.5 5 16.5 12l-7 7'" /></svg>
    <span v-if="!dismissed" class="navigation-tooltip" aria-hidden="true">{{ label }}</span>
  </button>
</template>

<style scoped>
.arrowNavigation { position: relative; }
.arrowNavigation svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.75; stroke-linecap: round; stroke-linejoin: round; }
.navigation-tooltip { display: none; position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); width: max-content; padding: 0.3rem 0.5rem; border-radius: 4px; background: #222; color: #fff; font: 0.8rem/1.3 system-ui, sans-serif; z-index: 2; }
.arrowNavigation:focus-visible .navigation-tooltip { display: block; }
@media (hover: hover) { .arrowNavigation:hover .navigation-tooltip { display: block; } }
</style>
