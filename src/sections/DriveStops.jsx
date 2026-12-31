import { projects } from '../data/projects.js';
import { site } from '../data/site.js';

// The text next to each stop of the drive. Stage 2 only has titles and descriptions;
// the buttons, details, services and contact form come in Stage 3.
export default function DriveStops() {
  return (
    <>
      <section className="stop" id="about" data-stop="about">
        <div className="stop-text">
          <h2>About me</h2>
          <p>
            {site.degree} at {site.college}.
          </p>
        </div>
      </section>

      {projects.map((project, i) => (
        <section className="stop" id={i === 0 ? 'work' : project.id} data-stop={project.id} key={project.id}>
          <div className="stop-text">
            <h2>{project.title}</h2>
            <p>{project.description}</p>
          </div>
        </section>
      ))}

      <section className="stop stop-last" id="contact" data-stop="contact">
        <div className="stop-text">
          <h2>Contact me</h2>
          <p>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
      </section>
    </>
  );
}
