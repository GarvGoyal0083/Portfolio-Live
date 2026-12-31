import { site } from '../data/site.js';
import { learning, skills } from '../data/skills.js';
import Stop from './Stop.jsx';

// Skills marked with `learning: true` in data/skills.js are listed under "I’m learning".
const known = skills.filter((skill) => !skill.learning).map((skill) => skill.name);

export default function About() {
  return (
    <Stop id="about" title="About me">
      <p>
        {site.degree} at {site.college}.
      </p>
      <dl className="facts">
        <dt>I work with</dt>
        <dd>{known.join(', ')}</dd>
        <dt>I’m learning</dt>
        <dd>{learning.join(', ')}</dd>
      </dl>
    </Stop>
  );
}
