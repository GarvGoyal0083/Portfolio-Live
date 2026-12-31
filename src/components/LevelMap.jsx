import { sections } from '../data/site.js';
import useActiveSection from '../hooks/useActiveSection.js';

/**
 * "Level map" on the right edge of large screens.
 * The page is a path the 3D camera travels along; each dot is one stop.
 * The current stop glows; finished stops are filled; you can click any dot to jump there.
 */
export default function LevelMap() {
  const active = useActiveSection();
  const activeIndex = sections.findIndex((s) => s.id === active);

  return (
    <nav aria-label="Page progress" className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 lg:block">
      <ol className="relative flex flex-col gap-7">
        {/* the track line behind the dots */}
        <span aria-hidden className="absolute bottom-1 left-[5px] top-1 w-px bg-line" />
        {/* progress fill */}
        <span
          aria-hidden
          className="absolute left-[5px] top-1 w-px bg-accent shadow-[0_0_6px_rgb(var(--c-glow))] transition-all duration-500"
          style={{ height: `calc(${(activeIndex / (sections.length - 1)) * 100}% - 4px)` }}
        />
        {sections.map(({ id, label }, i) => {
          const isActive = i === activeIndex;
          const isDone = i < activeIndex;
          return (
            <li key={id} className="relative">
              <a href={`#${id}`} className="group flex items-center gap-3" aria-current={isActive ? 'step' : undefined}>
                <span
                  className={`relative block h-[11px] w-[11px] rotate-45 transition ${
                    isActive
                      ? 'bg-accent shadow-[0_0_10px_rgb(var(--c-glow))]'
                      : isDone
                        ? 'bg-accent/70'
                        : 'bg-bg ring-1 ring-line group-hover:ring-accent'
                  }`}
                />
                {/* label: always shown for the current stop, on hover for the others */}
                <span
                  className={`absolute right-6 whitespace-nowrap font-display text-xs font-semibold transition ${
                    isActive ? 'text-accent opacity-100' : 'text-fg-muted opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
