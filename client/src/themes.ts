import { optionalStorageEnabled } from './optionalStorage';

export const themes = [
  { name: 'Raspberry', button: '#245b50', buttonHover: '#19473e', colors: ['#8C1A62', '#81175a', '#EEE1D6', '#ddd1c7'] },
  { name: 'Blueberry', button: '#743b21', buttonHover: '#592c18', colors: ['#325573', '#2d4c68', '#B6D6F2', '#517EA6'] },
  { name: 'Forest', button: '#78394f', buttonHover: '#5f293d', colors: ['#285b3c', '#204b31', '#e1eddf', '#c4d9c2'] },
  { name: 'Ocean', button: '#783d32', buttonHover: '#5e2d24', colors: ['#135d68', '#104e58', '#ddf1ef', '#bddbd8'] },
  { name: 'Sunflower', button: '#4b487e', buttonHover: '#393662', colors: ['#704b0c', '#5d3e09', '#fff2cf', '#ebd9a9'] },
  { name: 'Peach', button: '#385d68', buttonHover: '#294750', colors: ['#883c2b', '#733122', '#ffebe0', '#efcbb9'] },
  { name: 'Lavender', button: '#386045', buttonHover: '#294a34', colors: ['#5e4384', '#4f3672', '#eee7f8', '#d8c9eb'] },
  { name: 'Cherry', button: '#255b62', buttonHover: '#19464c', colors: ['#8a2736', '#75202e', '#fbe7e7', '#eac4c7'] },
  { name: 'Slate', button: '#734735', buttonHover: '#593326', colors: ['#3c4c5b', '#303f4d', '#e6ebef', '#cbd5dd'] },
  { name: 'Cocoa', button: '#36586c', buttonHover: '#294353', colors: ['#654634', '#533a2a', '#f3e9dd', '#ddcbbc'] },
  // Adapted from the palettes published by Nord, Catppuccin, Solarized, and Gruvbox.
  { name: 'Frost', button: '#3b4252', buttonHover: '#2e3440', colors: ['#2e3440', '#3b4252', '#eceff4', '#d8dee9'] },
  { name: 'Lilac Mist', button: '#8839ef', buttonHover: '#4c4f69', colors: ['#4c4f69', '#5c5f77', '#eff1f5', '#ccd0da'] },
  { name: 'Sea Salt', button: '#073642', buttonHover: '#002b36', colors: ['#073642', '#002b36', '#fdf6e3', '#eee8d5'] },
  { name: 'Parchment', button: '#076678', buttonHover: '#3c3836', colors: ['#3c3836', '#282828', '#fbf1c7', '#ebdbb2'] },
  // Adobe Color community palettes: Sabrina Moreira's color theme_Sabrina_07,
  // Home blue, and color theme_Screenshot 2026-07-09 alle 11.
  { name: 'Terracotta', button: '#8C5C32', buttonHover: '#A60321', colors: ['#A60321', '#8C5C32', '#F2E9D8', '#D9A577'] },
  { name: 'Cornflower', button: '#003E8F', buttonHover: '#14243A', colors: ['#14243A', '#003E8F', '#ADD0FF', '#FFD482'] },
  { name: 'Cinnamon', button: '#733F2D', buttonHover: '#5b3224', colors: ['#733F2D', '#5b3224', '#F2F2F2', '#D99F59'] },
] as const;

let currentTheme: string | null = null;

export function savedTheme(): string {
  if (currentTheme) return currentTheme;
  try {
    if (optionalStorageEnabled()) {
      const saved = localStorage.getItem('colorScheme');
      if (themes.some((theme) => theme.name === saved)) return saved!;
      if (localStorage.getItem('darkModeOn') === 'true') return 'Blueberry';
    }
  } catch { /* Use the default when storage is unavailable. */ }
  return 'Raspberry';
}

export function applyTheme(name: string): void {
  const theme = themes.find((option) => option.name === name) ?? themes[0];
  currentTheme = theme.name;
  ['primary', 'secondary', 'tertiary', 'quaternary'].forEach((key, index) => {
    document.documentElement.style.setProperty(`--${key}-color`, theme.colors[index]);
  });
  document.documentElement.style.setProperty('--button-color', theme.button);
  document.documentElement.style.setProperty('--button-hover-color', theme.buttonHover);
  try { if (optionalStorageEnabled()) localStorage.setItem('colorScheme', theme.name); } catch { /* Keep the theme for this page. */ }
}
