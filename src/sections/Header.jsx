import { projects } from '../data/projects.js';
import { site } from '../data/site.js';

// The same order as the drive.
const LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: `#${projects[0].id}` },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

// Top bar: my name on the left, links on the right. It has a solid background,
// so the links stay readable when a tall building passes behind them.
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
