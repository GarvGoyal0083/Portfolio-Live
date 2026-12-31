import { useCallback, useState } from 'react';

// Browser-bar colour for each theme (the strip at the top of mobile browsers).
const BAR_COLOR = { dark: '#05070A', light: '#F1F5F9' };

/**
 * Dark / light theme.
 * - The current theme is stored as data-theme="dark|light" on <html>; index.css
 *   swaps all colours based on that.
 * - A tiny script in index.html sets it BEFORE the page draws, so there's no flash.
 * - The visitor's choice is remembered in localStorage.
 * Returns [theme, toggleTheme].
 */
export default function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  );

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[next]);
      try {
        localStorage.setItem('theme', next);
      } catch {
        // private browsing can block storage; the toggle still works for this visit
      }
      return next;
    });
  }, []);

  return [theme, toggleTheme];
}
