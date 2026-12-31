import { useEffect, useState } from 'react';
import { sections } from '../data/site.js';

/**
 * Returns the id of the section currently in the middle of the screen
 * ('home', 'about', ...). Used by the navbar and the level map.
 */
export default function useActiveSection() {
  const [active, setActive] = useState('home');

  useEffect(() => {
    // IntersectionObserver tells us which section crosses the middle line of the screen.
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-50% 0px -50% 0px' }
    );
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return active;
}
