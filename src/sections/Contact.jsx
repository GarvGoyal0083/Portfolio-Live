import { useState } from 'react';
import { site } from '../data/site.js';
import Stop from './Stop.jsx';

const links = [
  { label: 'GitHub', href: site.socials.github },
  { label: 'LinkedIn', href: site.socials.linkedin },
  { label: 'Instagram', href: site.socials.instagram },
  { label: 'YouTube', href: site.socials.youtube },
].filter((link) => link.href); // links left empty in data/site.js are hidden

/**
 * Contact: a form that sends through Formspree, plus my links.
 * Setup: put your Formspree form ID in data/site.js (formspreeId).
 * Until then, submitting opens the visitor's email app with the message filled in.
 */
export default function Contact() {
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

  return (
    <Stop id="contact" title="Contact me">
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Name
          <input name="name" type="text" required autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label className="form-wide">
          Message
          <textarea name="message" required rows={4} />
        </label>

        {/* Trap for spam bots: people never see this field, bots fill it in, Formspree drops those messages */}
        <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />

        <div className="form-wide">
          <button className="button button-main" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Send message'}
          </button>
          {!site.formspreeId && <p className="form-note">This opens your email app with the message filled in.</p>}
          {/* aria-live makes screen readers announce the result */}
          <p className="form-note" aria-live="polite">
            {status === 'success' && 'Message sent. I’ll get back to you soon.'}
            {status === 'error' && 'The message was not sent. Please email me instead, the address is below.'}
          </p>
        </div>
      </form>

      <ul className="links">
        <li>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </li>
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
              <span className="for-screen-readers"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </Stop>
  );
}
