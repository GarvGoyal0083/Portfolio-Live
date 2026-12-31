import { useEffect } from 'react';

/**
 * Scroll reveal: every element with a `data-reveal` attribute inside `ref`
 * fades and slides up when it scrolls into view.
 * Does nothing when the user prefers reduced motion (everything is simply visible).
 *
 * GSAP + ScrollTrigger are imported on demand (not in the first download),
 * which keeps the page's first paint fast.
 */
export default function useReveal(ref, reducedMotion) {
  useEffect(() => {
    if (reducedMotion || !ref.current) return;
    let ctx;
    let cancelled = false;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled || !ref.current) return;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        gsap.utils.toArray('[data-reveal]').forEach((el) => {
          gsap.from(el, {
            y: 32,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%', // when the element's top passes 88% down the screen
              once: true, // only animate the first time
            },
          });
        });
      }, ref);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [ref, reducedMotion]);
}
