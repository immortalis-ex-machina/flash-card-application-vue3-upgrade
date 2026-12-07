<template>
  <svg class="app-logo" viewBox="0 0 112 112" role="img" aria-label="Flash Card App">
    <title>Flash Card App</title>
    <circle cx="56" cy="56" r="51" fill="none" stroke="currentColor" stroke-width="2.5" />
    <rect x="34" y="24" width="43" height="40" rx="5" fill="var(--tertiary-color)" stroke="currentColor" stroke-width="2.5" transform="rotate(9 55.5 44)" />
    <rect x="27" y="28" width="43" height="40" rx="5" fill="var(--tertiary-color)" stroke="currentColor" stroke-width="2.5" transform="rotate(-8 48.5 48)" />
    <path d="M48 35 39 50h8l-2 11 12-17h-8l3-9z" fill="currentColor" />
    <text x="56" y="84" text-anchor="middle" fill="currentColor">FLASH CARDS</text>
  </svg>
</template>

<style scoped>
.app-logo {
  display: block;
  width: 96px;
  height: 96px;
  color: var(--primary-color);
}
text {
  font-family: system-ui, sans-serif;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}
</style>
