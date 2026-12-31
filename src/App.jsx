import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header from './sections/Header.jsx';
import Home from './sections/Home.jsx';
import About from './sections/About.jsx';
import Projects from './sections/Projects.jsx';
import Services from './sections/Services.jsx';
import Contact from './sections/Contact.jsx';
import useDevice from './hooks/useDevice.js';
import { hasWebGL } from './lib/webgl.js';
import { site } from './data/site.js';

// lazy() = the 3D code is a separate download, so the text shows up first.
const CityScene = lazy(() => import('./city/CityScene.jsx'));
const MiniMap = lazy(() => import('./components/MiniMap.jsx'));

export default function App() {
  const device = useDevice();
  const [webgl, setWebgl] = useState(null); // null = not checked yet, then true or false
  const [cityReady, setCityReady] = useState(false);
  const showCity = useCallback(() => setCityReady(true), []);

  // Only look at 3D after the text is on the screen.
  useEffect(() => {
    const timer = setTimeout(() => setWebgl(hasWebGL()), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Header />

      {/* The stage: a big red GARV in plain HTML that turns into the 3D city once that is ready.
          If 3D is missing or crashes, the HTML version simply stays. */}
      <div className={`stage ${cityReady ? 'is-ready' : ''} ${webgl === false ? 'without-3d' : ''}`} aria-hidden="true">
        <p className="stage-name">{site.name.toUpperCase()}</p>
        {webgl && (
          <ErrorBoundary onError={() => setCityReady(false)}>
            <Suspense fallback={null}>
              <div className="stage-city">
                <CityScene {...device} onReady={showCity} />
              </div>
            </Suspense>
          </ErrorBoundary>
        )}
      </div>

      {/* The order of the drive */}
      <main>
        <Home />
        <About />
        <Projects />
        <Services />
        <Contact />
      </main>

      {cityReady && !device.isPhone && (
        <Suspense fallback={null}>
          <MiniMap />
        </Suspense>
      )}
    </>
  );
}
