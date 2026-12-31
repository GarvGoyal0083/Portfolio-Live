// Entry point: mounts the <App /> component into <div id="root"> in index.html.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Fonts are bundled with the site (no Google Fonts request = faster, and more private).
// Only the Latin characters and the weights we actually use are included.
//   Chakra Petch  → headings, menus, buttons, HUD readouts (angular, game-UI feel)
//   IBM Plex Sans → body text (calm and very readable)
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import './index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
