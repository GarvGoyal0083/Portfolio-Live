import { createContext, useContext } from 'react';
import { SCENE_THEMES } from './colors.js';

// Shares settings with every 3D component, so we don't have to pass them down as props
// through every layer:
//   quality       'high' | 'low'
//   reducedMotion true = keep things still
//   theme         'dark' | 'light'
//   palette       the colours for the current theme (see SCENE_THEMES in colors.js)
export const SceneContext = createContext({
  quality: 'high',
  reducedMotion: false,
  theme: 'dark',
  palette: SCENE_THEMES.dark,
});
export const useSceneSettings = () => useContext(SceneContext);
