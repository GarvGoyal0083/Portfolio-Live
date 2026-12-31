import { useEffect, useRef } from 'react';
import { site } from '../data/site.js';

// The two hero actions, shown like a game's title-screen menu.
const MENU = [
  { label: 'View my work', href: '#projects' },
  { label: 'Contact me', href: '#contact' },
];

/**
 * Hero = the game's title screen.
 *   - a huge glitching GARV wordmark (see .glitch in index.css)
 *   - the tagline
 *   - a menu: the highlighted bar + ▶ marks the selected option. Hovering or
 *     tabbing to the other option moves the selection, just like in a game.
 * `ready` becomes true when the loading screen finishes, which starts the intro animation.
 */
export default function Hero({ ready, reducedMotion }) {
  const root = useRef(null);

  // Intro: elements marked data-reveal slide up one after another while the loader fades.
  // GSAP is imported on demand, and we only move (not fade) the text so it counts as
  // visible straight away, which keeps the Lighthouse score high.
  useEffect(() => {
    if (!ready || reducedMotion) return;
    let ctx;
    let cancelled = false;
    import('gsap').then(({ gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.from('[data-reveal]', { y: 40, duration: 1, ease: 'power3.out', stagger: 0.08 });
      }, root);
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [ready, reducedMotion]);

  return (
    <section id="home" ref={root} className="relative flex min-h-[100svh] items-start pt-24 md:items-center md:pt-10">
      {/* Shade behind the text so it stays readable over the 3D scene */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg via-bg/50 to-transparent md:bg-gradient-to-r md:from-bg/95 md:via-bg/40"
      />

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* Availability status: a live indicator, not decoration */}
        <p data-reveal className="flex items-center gap-2 font-display text-sm font-semibold text-accent">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          Open for client websites
        </p>

        {/* The wordmark. data-text feeds the glitch copies. */}
        <h1
          data-reveal
          data-text={site.name.toUpperCase()}
          className="glitch mt-3 select-none font-display text-[clamp(5.5rem,22vw,15rem)] font-bold leading-[0.82] tracking-[-0.02em] text-fg"
        >
          {site.name.toUpperCase()}
        </h1>

        <p data-reveal className="mt-5 max-w-md text-lg leading-relaxed text-fg-soft sm:text-xl">
          {site.tagline}
        </p>

        {/* Title-screen menu */}
        <nav data-reveal aria-label="Get started" className="hero-menu mt-8 flex max-w-xs flex-col gap-1.5">
          {MENU.map((item) => (
            <a key={item.href} href={item.href} className="hero-menu-item group">
              <span aria-hidden className="hero-caret">
                ▶
              </span>
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Scroll hint */}
      <a
        href="#about"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-display text-xs font-semibold text-fg-muted transition hover:text-accent md:flex"
      >
        Scroll to explore
        <span className="h-8 w-px bg-gradient-to-b from-accent to-transparent" />
      </a>
    </section>
  );
}
