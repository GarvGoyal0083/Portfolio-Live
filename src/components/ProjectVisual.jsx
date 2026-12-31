import Icon from './Icon.jsx';
import ProjectScene, { hasScene } from './ProjectScene.jsx';

// The picture at the top of a project card / detail view.
//   1. your own image, if `image` is set in data/projects.js
//   2. otherwise the drawn neon scene for that project (ProjectScene.jsx)
//   3. otherwise a glowing icon
// It always sits on a faint HUD grid with scanlines and corner brackets, like a game's preview window.
export default function ProjectVisual({ project, className = '' }) {
  let content;
  if (project.image) {
    content = <img src={project.image} alt={`Screenshot of ${project.title}`} loading="lazy" className="h-full w-full object-cover" />;
  } else if (hasScene(project.id)) {
    content = (
      <div className="h-full w-full p-3 sm:p-4">
        <ProjectScene id={project.id} title={project.title} />
      </div>
    );
  } else {
    content = (
      <div className="grid h-full w-full place-items-center">
        <div className="absolute h-28 w-28 rounded-full bg-accent/25 blur-3xl" />
        <Icon name={project.icon} className="relative h-14 w-14 text-accent drop-shadow-[0_0_12px_rgb(var(--c-glow)/0.9)]" />
      </div>
    );
  }

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-bg ${className}`}
      style={{
        // faint grid drawn with CSS gradients
        backgroundImage:
          'linear-gradient(rgb(var(--c-glow)/0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--c-glow)/0.06) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        backgroundPosition: 'center',
      }}
    >
      {content}

      {/* scanlines */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: 'repeating-linear-gradient(to bottom, rgb(var(--c-bg) / 0.25) 0 1px, transparent 1px 3px)' }}
      />
      {/* corner brackets */}
      <span aria-hidden className="absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-accent/70" />
      <span aria-hidden className="absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-accent/70" />
    </div>
  );
}
