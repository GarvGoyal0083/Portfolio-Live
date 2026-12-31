import Icon from './Icon.jsx';

// The "Live" and "Code" buttons. If a link is null, the button is shown greyed out
// so every card has the same layout.
export default function ProjectLinks({ project, size = 'sm' }) {
  const base = `chamfer inline-flex items-center gap-1.5 font-display font-semibold transition [--cut:7px] ${
    size === 'sm' ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
  }`;
  const outline = { boxShadow: 'inset 0 0 0 1px rgb(var(--c-line))' };

  const links = [
    { label: 'Live', href: project.live, icon: 'external', primary: true },
    { label: 'Code', href: project.code, icon: 'github', primary: false },
  ];

  return (
    <div className="relative z-10 flex gap-2">
      {links.map(({ label, href, icon, primary }) =>
        href ? (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            style={primary ? undefined : outline}
            className={`${base} ${primary ? 'bg-accent text-on-accent hover:brightness-110' : 'text-fg hover:text-accent'}`}
          >
            <Icon name={icon} className="h-3.5 w-3.5" />
            {label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <span
            key={label}
            aria-disabled="true"
            title={label === 'Code' ? 'Code is private' : 'Not live yet'}
            style={outline}
            className={`${base} cursor-not-allowed text-fg-faint opacity-70`}
          >
            <Icon name={icon} className="h-3.5 w-3.5" />
            {label}
          </span>
        )
      )}
    </div>
  );
}
