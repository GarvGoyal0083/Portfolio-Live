// Colours used by the 3D scene. Keep ACCENT in sync with --c-accent in src/index.css.
export const ACCENT = '#00E5FF';
export const DESK = '#161C27';
export const METAL = '#0E131C';
export const PLASTIC = '#1F2733';

// Colours that change with the dark / light theme.
export const SCENE_THEMES = {
  dark: {
    background: '#070A12', // sky / empty space (matches --c-bg)
    floor: '#0A0F1A', // hexagon platform under the desk
    gridCell: '#12304A', // small grid squares on the floor
    gridSection: '#00A8C2', // brighter grid lines every few squares
    stars: '#FFFFFF', // most stars
    symbols: ACCENT, // floating </> { } symbols
    symbolBoost: 1.6, // >1 = extra bright so they glow with bloom
    sparkles: ACCENT,
    ambient: 0.35, // general light level
  },
  light: {
    background: '#E3EAF3',
    floor: '#CBD6E3',
    gridCell: '#B4C3D6',
    gridSection: '#0E7490',
    stars: '#94A3B8', // soft grey specks instead of white stars
    symbols: '#0E7490', // deeper cyan, readable on a light background
    symbolBoost: 1,
    sparkles: '#0891B2',
    ambient: 0.9,
  },
};
