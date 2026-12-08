<script setup lang="ts">
import { ref } from 'vue';
import ActionIcon from './ActionIcon.vue';

defineProps<{ label: string; icon: string }>();
const dismissed = ref(false);
</script>

<template>
  <button type="button" class="iconAction" :aria-label="label" @keydown.esc="dismissed = true" @blur="dismissed = false" @mouseleave="dismissed = false">
    <ActionIcon :name="icon" />
    <span v-if="!dismissed" class="iconActionTooltip" aria-hidden="true">{{ label }}</span>
  </button>
</template>

<style scoped>
.iconAction { position: relative; display: inline-grid; place-items: center; width: 44px; height: 44px; min-width: 44px; min-height: 44px; padding: 0.6rem; }
.iconAction :deep(.action-icon) { width: 1.25rem; height: 1.25rem; margin: 0; }
.iconActionTooltip { display: none; position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); width: max-content; max-width: 12rem; padding: 0.3rem 0.5rem; border-radius: 4px; background: #222; color: #fff; font: 0.8rem/1.3 system-ui, sans-serif; z-index: 3; }
.iconAction:focus-visible .iconActionTooltip { display: block; }
@media (hover: hover) { .iconAction:hover .iconActionTooltip { display: block; } }
</style>
