import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import Loader from './components/Loader.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Cursor from './components/Cursor.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import LevelMap from './components/LevelMap.jsx';
import Hero from './sections/Hero.jsx';
import About from './sections/About.jsx';
import Projects from './sections/Projects.jsx';
import Services from './sections/Services.jsx';
import Contact from './sections/Contact.jsx';
import useQuality from './hooks/useQuality.js';
import useTheme from './hooks/useTheme.js';
import usePrefersReducedMotion from './hooks/usePrefersReducedMotion.js';
import { hasWebGL } from './lib/webgl.js';
import { setLoadProgress } from './lib/loadingStore.js';

// lazy() = the 3D code (three.js, ~250 KB gzipped) downloads in a separate file,
// so the text of the page shows up first and the site feels fast.
const Scene = lazy(() => import('./three/Scene.jsx'));

// Simple glowing background used when 3D isn't available (no WebGL, or the scene crashed).
const fallbackBackground = (
  <div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_40%,rgb(var(--c-glow)/0.18),transparent_60%)]" />
);

export default function App() {
  const [quality, setQuality] = useQuality();
  const [theme, toggleTheme] = useTheme(); // 'dark' or 'light'
  const reducedMotion = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [ready, setReady] = useState(false); // true once the loading screen is gone

  const [startScene, setStartScene] = useState(false);

  useEffect(() => {
    setLoadProgress(10);
    if (!webgl) setLoadProgress(100); // no 3D support → skip straight past the loader
  }, [webgl]);

  // Start downloading the 3D scene only after the page has painted its text.
  // three.js takes a while to start up on phones, and we don't want it to delay the first paint.
  useEffect(() => {
    if (!webgl) return;
    const start = () => setStartScene(true);
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(start, { timeout: 800 });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(start, 200);
    return () => clearTimeout(timer);
  }, [webgl]);

  const handleLoaded = useCallback(() => setReady(true), []);
  const dropQuality = useCallback(() => setQuality('low'), [setQuality]);

  return (
    <>
      <Loader onFinish={handleLoaded} />

      {/* The 3D scene is fixed behind the page; the camera moves as you scroll. */}
      <div className="fixed inset-0 z-0" aria-hidden>
        {webgl ? (
          startScene && (
            // If the 3D scene crashes, show the plain glow background and hide the loader,
            // so the visitor still sees all the content.
            <ErrorBoundary fallback={fallbackBackground} onError={() => setLoadProgress(100)}>
              <Suspense fallback={null}>
                <Scene quality={quality} theme={theme} reducedMotion={reducedMotion} onDecline={dropQuality} />
              </Suspense>
            </ErrorBoundary>
          )
        ) : (
          fallbackBackground
        )}
      </div>

      {/* Scanlines + corner brackets over the 3D scene (under the content) */}
      <HudOverlay />

      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <LevelMap />

      <main className="relative z-10">
        <Hero ready={ready} reducedMotion={reducedMotion} />
        <About reducedMotion={reducedMotion} />
        <Projects reducedMotion={reducedMotion} />
        <Services reducedMotion={reducedMotion} />
        <Contact reducedMotion={reducedMotion} />
      </main>

      <Cursor reducedMotion={reducedMotion} />

      <div className="relative z-10">
        <Footer />
      </div>
    </>
  );
}
