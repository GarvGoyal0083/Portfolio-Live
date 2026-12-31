// Entry point: puts <App /> into <div id="root"> in index.html.
import React from 'react';
import { createRoot } from 'react-dom/client';
// Mona Sans, bundled with the site. "wdth" is the file that can also change its width.
import '@fontsource-variable/mona-sans/wdth.css';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
