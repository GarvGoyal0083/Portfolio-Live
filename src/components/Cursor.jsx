import { useEffect, useRef } from 'react';

/**
 * Custom cursor: a small crosshair (like a game reticle) that trails the mouse
 * and locks on (rotates + grows) over links and buttons.
 * The normal cursor stays visible, so nothing gets harder to use.
 * Only shown on devices with a mouse, and not with reduced motion.
 */
export default function Cursor({ reducedMotion }) {
  const ref = useRef(null);
  const enabled =
    !reducedMotion && typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let locked = false;
    let frame;

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      // Are we over something clickable? Then "lock on".
      locked = !!e.target.closest('a, button, [role="button"], input, textarea, label');
    };
    const onLeave = () => (el.style.opacity = '0');
    const onEnter = () => (el.style.opacity = '1');

    // Each frame, move 25% of the way to the mouse = smooth trailing effect.
    const loop = () => {
      pos.x += (target.x - pos.x) * 0.25;
      pos.y += (target.y - pos.y) * 0.25;
      el.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%) rotate(${locked ? 45 : 0}deg) scale(${locked ? 1.35 : 1})`;
      frame = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] text-accent drop-shadow-[0_0_4px_rgb(var(--c-glow))] transition-[opacity] duration-200"
    >
      {/* crosshair: four ticks with a gap in the middle + a centre dot */}
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M15 2v7M15 21v7M2 15h7M21 15h7" />
        <circle cx="15" cy="15" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}
