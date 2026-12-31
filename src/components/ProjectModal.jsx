import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import ProjectVisual from './ProjectVisual.jsx';
import ProjectLinks from './ProjectLinks.jsx';

/**
 * Detail view for one project. Uses the browser's built-in <dialog> element,
 * which gives us for free: Escape to close, focus kept inside, and a backdrop.
 */
export default function ProjectModal({ project, onClose }) {
  const dialogRef = useRef(null);

  // Open the dialog whenever a project is selected.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (project && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden'; // stop the page scrolling behind it
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [project]);

  const close = () => {
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose} // fires for Escape key and our close button
      onClick={(e) => e.target === dialogRef.current && close()} // click on the dark backdrop
      className="project-dialog hud !fixed inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-2xl overflow-hidden !bg-surface p-0 text-fg-soft [--cut:20px]"
      aria-labelledby="project-dialog-title"
    >
      {project && (
        <div className="scene-play max-h-[85vh] overflow-y-auto">
          <div className="relative aspect-[16/8]">
            <ProjectVisual project={project} />
            <button
              type="button"
              onClick={close}
              aria-label="Close details"
              className="chamfer absolute right-6 top-4 grid h-9 w-9 place-items-center bg-bg/80 text-fg transition hover:text-accent [--cut:7px]"
            >
              <Icon name="close" className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 sm:p-8">
            <p className="tag inline-block">{project.status}</p>
            <h3 id="project-dialog-title" className="mt-3 text-3xl font-bold text-fg sm:text-4xl">
              {project.title}
            </h3>
            <p className="mt-3 text-fg-soft">{project.description}</p>

            <ul className="mt-5 space-y-2">
              {project.details.map((point) => (
                <li key={point} className="flex gap-3 text-sm text-fg-soft">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {point}
                </li>
              ))}
            </ul>

            <ul className="mt-6 flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <li key={tag} className="tag">
                  {tag}
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <ProjectLinks project={project} size="md" />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
