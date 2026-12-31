import { useRef } from 'react';
import { site } from '../data/site.js';
import { skills, learning } from '../data/skills.js';
import Icon from '../components/Icon.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import useReveal from '../hooks/useReveal.js';

// The "player card" facts. Edit freely.
const profile = [
  { label: 'Player', value: site.name },
  { label: 'Class', value: site.degree },
  { label: 'Base', value: site.college },
  { label: 'Side quest', value: 'Building websites for local businesses' },
];

/** One skill as a 5-segment stat bar. */
function StatBar({ skill }) {
  return (
    <li className="flex items-center gap-3">
      <Icon name={skill.icon} className="h-5 w-5 shrink-0 text-fg-muted" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-sm font-semibold text-fg">{skill.name}</span>
          {skill.learning && <span className="font-display text-xs font-semibold text-accent">Learning</span>}
        </div>
        {/* role="meter" lets screen readers announce the level */}
        <div className="mt-1.5 flex gap-1" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={skill.level} aria-label={`${skill.name} level`}>
          {Array.from({ length: 5 }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 -skew-x-12 ${i < skill.level ? 'bg-accent shadow-[0_0_6px_rgb(var(--c-glow)/0.7)]' : 'bg-fg/10'}`}
            />
          ))}
        </div>
      </div>
    </li>
  );
}

/**
 * About = a player profile: who I am (a fact table), what I'm learning, and skill stat bars.
 * On desktop it sits on the right, because the 3D camera shows the monitor on the left here.
 */
export default function About({ reducedMotion }) {
  const ref = useRef(null);
  useReveal(ref, reducedMotion);

  return (
    <section id="about" ref={ref} className="relative py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="md:ml-auto md:max-w-xl">
          <SectionHeading title="Player profile" />

          <div data-reveal className="hud mt-8 p-6 sm:p-7">
            <p className="leading-relaxed text-fg-soft">
              I’m a first-year AI student who turns ideas into things people can click, play and use. I’ve built a
              real online store for a local shop, the app my hostel canteen runs on, and games in Godot. Now I’m
              building websites for clients too.
            </p>

            {/* Fact table */}
            <dl className="mt-6 divide-y divide-line/60 border-y border-line/60">
              {profile.map(({ label, value }) => (
                <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-2.5 text-sm">
                  <dt className="font-display font-semibold text-fg-muted">{label}</dt>
                  <dd className="text-fg">{value}</dd>
                </div>
              ))}
            </dl>

            <h3 className="mt-6 font-display text-sm font-semibold text-fg-muted">Currently learning</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {learning.map((item) => (
                <li key={item} className="tag">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Skill stat bars */}
          <div data-reveal className="hud mt-4 p-6 sm:p-7">
            <h3 className="font-display text-lg font-bold">Skills</h3>
            <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {skills.map((skill) => (
                <StatBar key={skill.name} skill={skill} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
