import { useEffect, useState } from 'react';
import { sections } from '../data/site.js';
import useActiveSection from '../hooks/useActiveSection.js';
import Icon from './Icon.jsx';

// Sun/moon button that switches between dark and light theme.
function ThemeToggle({ theme, onToggle }) {
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="chamfer grid h-10 w-10 place-items-center bg-fg/5 text-fg transition hover:bg-accent/15 hover:text-accent [--cut:8px]"
      style={{ boxShadow: 'inset 0 0 0 1px rgb(var(--c-line))' }}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-[18px] w-[18px]" />
    </button>
  );
}

/**
 * Sticky navbar. On desktop it shows all links; under 768px it becomes a hamburger menu.
 * The link of the section you're looking at is highlighted with a glowing underline.
 */
export default function Navbar({ theme, onToggleTheme }) {
  const [open, setOpen] = useState(false); // is the mobile menu open?
  const [scrolled, setScrolled] = useState(false); // add a background once we scroll
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu with the Escape key.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? 'border-b border-line/60 bg-bg/80 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo: name + blinking block cursor */}
        <a href="#home" className="flex items-center gap-1 font-display text-xl font-bold tracking-wide text-fg" onClick={() => setOpen(false)}>
          GARV
          <span aria-hidden className="blink inline-block h-[1.05em] w-2.5 bg-accent" />
        </a>

        <div className="flex items-center gap-2">
          {/* Desktop links */}
          <ul className="hidden items-center gap-1 md:flex">
            {sections.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={active === id ? 'page' : undefined}
                  className={`relative px-3 py-2 font-display text-sm font-semibold transition-colors hover:text-accent ${
                    active === id ? 'text-accent' : 'text-fg-soft'
                  }`}
                >
                  {label}
                  {/* glowing underline on the active link */}
                  <span
                    aria-hidden
                    className={`absolute inset-x-3 -bottom-0.5 h-0.5 bg-accent shadow-[0_0_8px_rgb(var(--c-glow))] transition-opacity ${
                      active === id ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </a>
              </li>
            ))}
          </ul>

          {/* Dark/light switch (always visible, on phones too) */}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          {/* Hamburger button (mobile only) — three lines that turn into an X */}
          <button
            type="button"
            className="relative h-10 w-10 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {/* All three lines sit in the centre; we move them up/down, or rotate them into an X. */}
            <span
              className="absolute left-2 right-2 top-[19px] h-0.5 bg-fg transition-transform duration-200"
              style={{ transform: open ? 'rotate(45deg)' : 'translateY(-6px)' }}
            />
            <span className={`absolute left-2 right-2 top-[19px] h-0.5 bg-fg transition-opacity ${open ? 'opacity-0' : ''}`} />
            <span
              className="absolute left-2 right-2 top-[19px] h-0.5 bg-fg transition-transform duration-200"
              style={{ transform: open ? 'rotate(-45deg)' : 'translateY(6px)' }}
            />
          </button>
        </div>
      </nav>

      {/* Mobile menu panel */}
      <div id="mobile-menu" className={`md:hidden ${open ? 'block' : 'hidden'}`}>
        <ul className="flex flex-col gap-1 px-4 pb-4">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={() => setOpen(false)}
                className={`chamfer flex items-center gap-3 px-3 py-3 font-display text-base font-semibold [--cut:8px] ${
                  active === id ? 'bg-accent text-on-accent' : 'text-fg-soft'
                }`}
              >
                <span aria-hidden className={active === id ? '' : 'opacity-0'}>
                  ▶
                </span>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
