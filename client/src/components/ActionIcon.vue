<script setup lang="ts">
defineProps<{ name: string }>();
</script>

<template>
  <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'edit'"><path d="m4 20 4-.8L19 8.2 15.8 5 4.8 16zM14.5 6.3l3.2 3.2" /></template>
    <template v-else-if="name === 'delete'"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" /></template>
    <template v-else-if="name === 'add'"><path d="M12 4v16M4 12h16" /></template>
    <template v-else-if="name === 'search'"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5" /></template>
    <template v-else-if="name === 'language'"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9S14.5 18.5 12 21c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3" /></template>
    <template v-else-if="name === 'hint'"><path d="M9 18h6m-5 3h4M8.5 14.5a6 6 0 1 1 7 0c-.8.6-1.2 1.1-1.3 2.5h-4.4c-.1-1.4-.5-1.9-1.3-2.5Z" /></template>
    <template v-else-if="name === 'shuffle'"><path d="M4 7h3c5 0 5 10 10 10h3m-3-3 3 3-3 3M4 17h3c2 0 3-2 4-4m2-2c1-2 2-4 4-4h3m-3-3 3 3-3 3" /></template>
    <template v-else-if="name === 'review'"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M8 13l3 3 5-6" /></template>
    <template v-else-if="name === 'sound'"><path d="M4 10v4h4l5 4V6L8 10zm12-1a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" /></template>
    <template v-else-if="name === 'computer-voice'"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M8 10h2l3-2v5l-3-2H8zm7-1a3 3 0 0 1 0 3" /></template>
    <template v-else-if="name === 'unshuffle'"><path d="M5 5h14M5 10h14M5 15h14M5 20h14" /></template>
    <template v-else-if="name === 'speak'"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6" /></template>
    <template v-else-if="name === 'flip'"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2m0 4v-4h4" /></template>
    <template v-else-if="name === 'move'"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4M4 10v4m16-4v4" /></template>
    <template v-else-if="name === 'logout'"><path d="M10 4H5v16h5M13 8l4 4-4 4m4-4H8" /></template>
    <template v-else-if="name === 'decks'"><rect x="5" y="6" width="14" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11M9 11h6m-6 4h6" /></template>
    <template v-else-if="name === 'backs' || name === 'fronts'"><rect x="4" y="4" width="16" height="16" rx="2"/><text x="12" y="16" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="11" fill="currentColor" stroke="none">{{ name === 'backs' ? 'B' : 'F' }}</text></template>
  </svg>
</template>

<style>
.action-icon { width: 1.15em; height: 1.15em; flex: none; vertical-align: -0.2em; margin-right: 0.35em; }
</style>
