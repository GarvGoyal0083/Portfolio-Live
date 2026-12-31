import { useRef, useState } from 'react';
import { projects } from '../data/projects.js';
import SectionHeading from '../components/SectionHeading.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import ProjectModal from '../components/ProjectModal.jsx';
import useReveal from '../hooks/useReveal.js';

/**
 * Projects. The FIRST project in data/projects.js is shown as a wide featured card;
 * the rest go in a grid. Clicking a card opens the detail view (ProjectModal).
 */
export default function Projects({ reducedMotion }) {
  const ref = useRef(null);
  const [selected, setSelected] = useState(null); // the project shown in the detail view
  useReveal(ref, reducedMotion);

  const [featured, ...rest] = projects;

  return (
    <section id="projects" ref={ref} className="relative py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="md:ml-auto md:max-w-xl">
          <SectionHeading
            title="Things I’ve built"
            subtitle="A real client store, an app people use every day, and games. Pick one to see the details."
          />
        </div>

        <div data-reveal className="mt-10">
          <ProjectCard project={featured} onOpen={setSelected} reducedMotion={reducedMotion} featured />
        </div>

        <ul className="mt-6 grid gap-6 sm:grid-cols-2">
          {rest.map((project) => (
            <li key={project.id} data-reveal className="flex">
              <ProjectCard project={project} onOpen={setSelected} reducedMotion={reducedMotion} />
            </li>
          ))}
        </ul>
      </div>

      <ProjectModal project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
