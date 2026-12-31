import { lazy, Suspense, useCallback, useState } from 'react';
import Header from './sections/Header.jsx';
import Hero from './sections/HomeHero.jsx';
import DriveStops from './sections/DriveStops.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import useDevice from './hooks/useDevice.js';
import { hasWebGL } from './lib/webgl.js';
import { site } from './data/site.js';

// lazy() = the 3D code is a separate download, so the text shows up first.
const CityScene = lazy(() => import('./city/CityScene.jsx'));

export default function App() {
  const device = useDevice();
  const [webgl] = useState(hasWebGL);
  const [cityReady, setCityReady] = useState(false);
  const showCity = useCallback(() => setCityReady(true), []);

  return (
    <>
      <Header />

      {/* The stage: a big red GARV in plain HTML that turns into the 3D city once that is ready.
          If 3D is missing or crashes, the HTML version simply stays. */}
      <div className={`stage ${cityReady ? 'is-ready' : ''}`} aria-hidden="true">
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

      <main>
        <Hero />
        <DriveStops />
      </main>
    </>
  );
}
