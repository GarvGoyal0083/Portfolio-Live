// Big title + optional intro line at the top of each section.
// The short cyan bar on the left is the same "tick" used on HUD panels.
// Headings sit directly on the 3D scene, so a soft dark halo (text-shadow in the
// background colour) keeps them readable even over the glowing monitor.
const halo = { textShadow: '0 0 18px rgb(var(--c-bg)), 0 0 6px rgb(var(--c-bg)), 0 1px 2px rgb(var(--c-bg))' };

export default function SectionHeading({ title, subtitle, align = 'left' }) {
  const centered = align === 'center';
  return (
    <div className={centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} style={halo}>
      <h2
        data-reveal
        className={`text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl ${
          centered ? '' : 'border-l-4 border-accent pl-4'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p data-reveal className={`mt-4 text-base leading-relaxed text-fg-soft sm:text-lg ${centered ? '' : 'pl-5'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
