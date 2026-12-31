import { useRef, useState } from 'react';
import { site } from '../data/site.js';
import Icon from '../components/Icon.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import useReveal from '../hooks/useReveal.js';

const socialLinks = [
  { label: 'GitHub', href: site.socials.github, icon: 'github' },
  { label: 'LinkedIn', href: site.socials.linkedin, icon: 'linkedin' },
  { label: 'Instagram', href: site.socials.instagram, icon: 'instagram' },
  { label: 'YouTube', href: site.socials.youtube, icon: 'youtube' },
  { label: 'Email', href: `mailto:${site.email}`, icon: 'mail' },
].filter((link) => link.href); // links left empty in data/site.js are hidden

/**
 * Contact: a form that sends through Formspree, plus social links.
 * Setup: put your Formspree form ID in data/site.js (formspreeId).
 * Until then, submitting opens the visitor's email app with the message filled in.
 */
export default function Contact({ reducedMotion }) {
  const ref = useRef(null);
  useReveal(ref, reducedMotion);

  // 'idle' | 'sending' | 'success' | 'error'
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop the browser from reloading the page
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    // Fallback: no Formspree ID yet → open the email app instead.
    if (!site.formspreeId) {
      const body = `${data.message}\n\n— ${data.name} (${data.email})`;
      window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(
        `Website enquiry from ${data.name}`
      )}&body=${encodeURIComponent(body)}`;
      return;
    }

    setStatus('sending');
    try {
      const res = await fetch(`https://formspree.io/f/${site.formspreeId}`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Request failed');
      setStatus('success');
      form.reset();
    } catch {
      setStatus('error');
    }
  };

  const inputClass =
    'chamfer mt-1.5 w-full bg-bg/70 px-4 py-3 font-sans text-fg placeholder:text-fg-faint transition [--cut:8px] focus:bg-bg focus:outline-none focus:ring-0 focus:[box-shadow:inset_0_0_0_1px_rgb(var(--c-accent))]';
  const inputStyle = { boxShadow: 'inset 0 0 0 1px rgb(var(--c-line))' };
  const labelClass = 'block font-display text-sm font-semibold text-fg-muted';

  return (
    <section id="contact" ref={ref} className="relative py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          title="Let’s build something"
          subtitle="Need a website, store or web app, or just want to say hi? Send a message and I’ll reply by email."
        />

        <div className="mt-10 grid gap-5 md:grid-cols-5">
          {/* Left: the form */}
          <form data-reveal onSubmit={handleSubmit} className="hud space-y-5 p-6 sm:p-8 md:col-span-3">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={labelClass}>
              Name
              <input name="name" type="text" required autoComplete="name" placeholder="Your name" className={inputClass} style={inputStyle} />
            </label>
            <label className={labelClass}>
              Email
              <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputClass} style={inputStyle} />
            </label>
          </div>
          <label className={labelClass}>
            Message
            <textarea
              name="message"
              required
              rows={6}
              placeholder="What do you want to build? A rough idea is fine."
              className={`${inputClass} resize-y`}
              style={inputStyle}
            />
          </label>

          {/* Honeypot: hidden from people, bots fill it in, and Formspree drops those messages */}
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn-primary disabled:opacity-60" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
              <Icon name="send" className="h-4 w-4" />
            </button>

            {/* aria-live makes screen readers announce the result */}
            <p aria-live="polite" className="text-sm">
              {status === 'success' && <span className="text-accent">Thanks! I’ll get back to you soon.</span>}
              {status === 'error' && (
                <span className="text-red-400">
                  Something went wrong. Please email me at{' '}
                  <a href={`mailto:${site.email}`} className="underline">
                    {site.email}
                  </a>
                  .
                </span>
              )}
            </p>
          </div>
          </form>

          {/* Right: other ways to reach me */}
          <div data-reveal className="hud p-6 sm:p-8 md:col-span-2">
            <h3 className="font-display text-lg font-bold">Find me online</h3>
            <ul className="mt-4 divide-y divide-line/60 border-y border-line/60">
              {socialLinks.map(({ label, href, icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target={icon === 'mail' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 py-3 text-fg-soft transition hover:text-accent"
                  >
                    <Icon name={icon} className="h-5 w-5 text-fg-muted transition group-hover:text-accent" />
                    <span className="font-display font-semibold">{label}</span>
                    <span aria-hidden className="ml-auto text-xs opacity-0 transition group-hover:opacity-100">
                      ▶
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-fg-muted">
              Prefer email? Write to{' '}
              <a href={`mailto:${site.email}`} className="text-accent underline-offset-4 hover:underline">
                {site.email}
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
