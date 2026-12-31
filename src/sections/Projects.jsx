import { useState } from 'react';
import { projects } from '../data/projects.js';
import Stop from './Stop.jsx';

// One project = one stop. Everything comes from data/projects.js.
function Project({ project }) {
  const [open, setOpen] = useState(false); // are the details visible?
  const detailsId = `${project.id}-details`;
  // A YouTube link leads to a channel, everything else is a website.
  const linkText = project.live?.includes('youtube.com') ? 'Visit channel' : 'Visit site';

  return (
    <Stop id={project.id} title={project.title}>
      <p>{project.description}</p>

      <div className="buttons">
        {/* only projects with a link get this button */}
        {project.live && (
          <a className="button button-main" href={project.live} target="_blank" rel="noopener noreferrer">
            {linkText}
            <span className="for-screen-readers"> of {project.title} (opens in a new tab)</span>
          </a>
        )}
        <button
          className="button"
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide details' : 'Details'}
          <span className="for-screen-readers"> of {project.title}</span>
        </button>
      </div>

      <div id={detailsId} className="details" hidden={!open}>
        <ul className="bullets">
          {project.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
        <p className="tags">Tools and topics: {project.tags.join(', ')}</p>
      </div>
    </Stop>
  );
}

export default function Projects() {
  return projects.map((project) => <Project project={project} key={project.id} />);
}
