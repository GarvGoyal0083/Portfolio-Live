import { site } from '../data/site.js';

const LINKS = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

// Top bar: my name on the left, links on the right.
export default function Header() {
  return (
    <header className="header">
      <a className="header-name" href="#home">
        {site.name}
      </a>
      <nav aria-label="Main">
        <ul className="header-links">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
