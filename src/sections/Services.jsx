import { useRef } from 'react';
import { services } from '../data/services.js';
import Icon from '../components/Icon.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import useReveal from '../hooks/useReveal.js';

/**
 * Services, styled like a game's "choose your build" screen:
 * three options side by side; pointing at one highlights it like a selected character.
 * Edit the list in data/services.js.
 */
export default function Services({ reducedMotion }) {
  const ref = useRef(null);
  useReveal(ref, reducedMotion);

  return (
    <section id="services" ref={ref} className="relative py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          align="center"
          title="Websites for your business"
          subtitle="Pick what you need. Every build is fast, works on every phone, and is made to bring you customers."
        />

        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {services.map((service) => (
            <li key={service.title} data-reveal className="flex">
              <a
                href="#contact"
                className="hud group flex w-full flex-col p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[inset_0_0_0_1px_rgb(var(--c-accent))] sm:p-7"
              >
                {/* hexagon icon badge */}
                <span
                  className="grid h-14 w-14 place-items-center bg-accent/15 text-accent transition group-hover:bg-accent group-hover:text-on-accent"
                  style={{ clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)' }}
                >
                  <Icon name={service.icon} className="h-6 w-6" />
                </span>

                <h3 className="mt-5 text-2xl font-bold">{service.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{service.text}</p>

                <ul className="mt-5 space-y-2 border-t border-line/60 pt-4">
                  {service.points.map((point) => (
                    <li key={point} className="flex items-center gap-2.5 text-sm text-fg-soft">
                      <span aria-hidden className="h-1.5 w-1.5 rotate-45 bg-accent" />
                      {point}
                    </li>
                  ))}
                </ul>

                {/* "select" prompt: lights up when this option is pointed at */}
                <span className="mt-auto flex items-center gap-2 pt-6 font-display text-sm font-semibold text-fg-muted transition group-hover:text-accent">
                  <span aria-hidden className="opacity-0 transition group-hover:opacity-100">
                    ▶
                  </span>
                  Ask about {service.title.toLowerCase()}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
