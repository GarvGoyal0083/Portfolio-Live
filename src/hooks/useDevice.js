import { useEffect, useState } from 'react';

// Listens to a CSS media query and says whether it matches right now.
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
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
  const enoughCores = (navigator.hardwareConcurrency || 4) > 4;
  const enoughMemory = (navigator.deviceMemory || 8) > 4; // only Chrome tells us this
  return { isPhone, reducedMotion, strong: !isPhone && enoughCores && enoughMemory };
}
