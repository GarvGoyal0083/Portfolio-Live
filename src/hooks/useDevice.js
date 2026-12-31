import { useEffect, useState } from 'react';

// "npm run build" also runs the page once without a browser (see prerender.js).
const inBrowser = typeof window !== 'undefined';

// Listens to a CSS media query and says whether it matches right now.
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => inBrowser && window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/**
 * What kind of device is this?
 *   isPhone       = narrow screen, phone or small tablet (the same limit as in styles.css)
 *   strong        = big screen and a fast computer, so the 3D scene may use extra effects
 *   reducedMotion = the visitor asked their device for less movement
 */
export default function useDevice() {
  const isPhone = useMediaQuery('(max-width: 899px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const enoughCores = inBrowser && (navigator.hardwareConcurrency || 4) > 4;
  const enoughMemory = inBrowser && (navigator.deviceMemory || 8) > 4; // only Chrome tells us this
  return { isPhone, reducedMotion, strong: !isPhone && enoughCores && enoughMemory };
}
