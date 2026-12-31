import { useEffect, useRef, useState } from 'react';
import { useLoadProgress } from '../lib/loadingStore.js';

const SEGMENTS = 20; // the bar is made of 20 blocks, like a game loading bar

/**
 * Full-screen loading screen with a segmented progress bar.
 * The real progress comes from the 3D scene (see lib/loadingStore.js); the bar
 * glides smoothly towards it. When it reaches 100% the screen fades away.
 */
export default function Loader({ onFinish }) {
  const target = useLoadProgress();
  const [shown, setShown] = useState(0); // the number the bar actually displays
  const [fading, setFading] = useState(false);
  const [gone, setGone] = useState(false);
  const shownRef = useRef(0);

  // Animate the displayed number towards the real progress.
  useEffect(() => {
    let frame;
    const tick = () => {
      // Creep forward a little even while waiting, so it never looks frozen (but stop at 95%).
      const goal = target >= 100 ? 100 : Math.min(95, Math.max(target, shownRef.current + 0.15));
      shownRef.current += (goal - shownRef.current) * 0.08;
      if (goal === 100 && shownRef.current > 99.5) shownRef.current = 100;
      setShown(shownRef.current);
      if (shownRef.current < 100) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // When we hit 100%, fade out, then remove the loader from the page.
  useEffect(() => {
    if (shown < 100 || fading) return;
    setFading(true);
    onFinish?.();
    const timer = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(timer);
  }, [shown, fading, onFinish]);

  // Safety net: never trap the visitor behind the loader for more than 12 seconds.
  useEffect(() => {
    const timer = setTimeout(() => {
      shownRef.current = 100;
      setShown(100);
    }, 12000);
    return () => clearTimeout(timer);
  }, []);

  if (gone) return null;

  const filled = Math.round((shown / 100) * SEGMENTS);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg transition-opacity duration-700 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="progressbar"
      aria-label="Loading 3D scene"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(shown)}
    >
      <p data-text="GARV" className="glitch font-display text-6xl font-bold tracking-wide text-fg">
        GARV
      </p>
      <div className="mt-7 flex gap-0.5" aria-hidden>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-2.5 transition-colors ${i < filled ? 'bg-accent shadow-[0_0_6px_rgb(var(--c-glow))]' : 'bg-fg/10'}`}
          />
        ))}
      </div>
      <p className="mt-3 font-display text-sm font-semibold text-fg-muted">
        Loading level {Math.round(shown)}%
      </p>
    </div>
  );
}
