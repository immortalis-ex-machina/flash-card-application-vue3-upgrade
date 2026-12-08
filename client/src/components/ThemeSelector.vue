<template>
  <div class="theme-selector">
    <label for="color-scheme">Color scheme</label>
    <select id="color-scheme" :value="modelValue" @change="selectTheme">
      <option v-for="theme in themes" :key="theme.name" :value="theme.name">{{ theme.name }}</option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { applyTheme, themes } from '../themes';
defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [name: string] }>();
function selectTheme(event: Event) {
  const name = (event.target as HTMLSelectElement).value;
  applyTheme(name);
  emit('update:modelValue', name);
}
</script>

<style scoped>
.theme-selector { display: flex; flex-direction: column; gap: 0.35rem; padding: 0.35rem 0; }
label { font-size: 0.85rem; font-weight: 700; }
select {
  box-sizing: border-box;
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--primary-color);
  border-radius: 8px;
  background-color: var(--tertiary-color);
  color: var(--primary-color);
  font: inherit;
  cursor: pointer;
}
</style>
