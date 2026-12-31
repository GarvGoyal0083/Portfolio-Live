import { useRef } from 'react';
import ProjectVisual from './ProjectVisual.jsx';
import ProjectLinks from './ProjectLinks.jsx';

// Only tilt on devices with a real mouse (not phones).
const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * A project card in a HUD frame that tilts in 3D towards the mouse.
 * `featured` = the wide version (picture on the left, text on the right) used for the top project.
 * Clicking anywhere on the card opens the detail view via `onOpen`.
 */
export default function ProjectCard({ project, onOpen, reducedMotion, featured = false }) {
  const ref = useRef(null);
  const tilt = canHover && !reducedMotion;

  // Work out where the mouse is on the card (-0.5 … 0.5) and rotate towards it.
  const handleMove = (e) => {
    if (!tilt) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const strength = featured ? 5 : 10; // big cards tilt less
    ref.current.style.transform = `perspective(1000px) rotateX(${-y * strength}deg) rotateY(${x * strength}deg)`;
  };
  const handleLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };

  return (
    // The tilt goes on this wrapper; the HUD frame (with clip-path) lives inside it.
    <div ref={ref} onPointerMove={handleMove} onPointerLeave={handleLeave} className="group w-full transition-transform duration-300 ease-out">
      <article
        className={`hud flex h-full flex-col overflow-hidden transition-shadow duration-300 group-hover:shadow-[inset_0_0_0_1px_rgb(var(--c-accent))] ${
          featured ? 'md:flex-row' : ''
        }`}
      >
        <div className={`relative shrink-0 ${featured ? 'aspect-[16/9] md:aspect-auto md:w-1/2' : 'aspect-[16/9]'}`}>
          <ProjectVisual project={project} />
          <span className="tag absolute bottom-3 left-3 bg-bg/80 backdrop-blur">{project.status}</span>
        </div>

        <div className={`flex flex-1 flex-col ${featured ? 'p-6 md:p-8' : 'p-5'}`}>
          <h3 className={`font-bold ${featured ? 'text-3xl md:text-4xl' : 'text-xl'}`}>
            {/* "Stretched link": this button's ::after covers the whole card, so the card is clickable */}
            <button
              type="button"
              onClick={() => onOpen(project)}
              className="text-left transition-colors after:absolute after:inset-0 after:z-0 after:content-[''] group-hover:text-accent focus-visible:outline-none"
            >
              {project.title}
            </button>
          </h3>
          <p className={`mt-2 text-sm leading-relaxed text-fg-muted ${featured ? 'md:text-base' : 'line-clamp-2'}`}>
            {project.description}
          </p>

          <ul className="mt-4 flex flex-wrap gap-1.5">
            {project.tags.map((tag) => (
              <li key={tag} className="tag">
                {tag}
              </li>
            ))}
          </ul>

          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <ProjectLinks project={project} size={featured ? 'md' : 'sm'} />
            <span className="font-display text-xs font-semibold text-fg-muted transition group-hover:text-accent">Details ▸</span>
          </div>
        </div>
      </article>
    </div>
  );
}
