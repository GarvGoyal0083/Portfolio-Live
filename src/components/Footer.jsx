import { site } from '../data/site.js';

// Footer. The year updates automatically.
export default function Footer() {
  return (
    <footer className="relative border-t border-line/60 bg-bg/90 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-fg-muted sm:flex-row sm:px-6">
        <p>
          © {new Date().getFullYear()} <span className="font-display font-bold tracking-wide text-fg">{site.name.toUpperCase()}</span>. Built
          with React Three Fiber.
        </p>
        <a href="#home" className="font-display font-semibold transition hover:text-accent">
          Back to start ▲
        </a>
      </div>
    </footer>
  );
}
