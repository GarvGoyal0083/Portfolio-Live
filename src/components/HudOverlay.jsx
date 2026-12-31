/**
 * Screen effects:
 *   - faint horizontal scanlines over the 3D scene (UNDER the page content, so text stays crisp)
 *   - four corner brackets framing the screen (desktop only, ABOVE the content)
 * pointer-events-none means they never block clicks.
 */
export default function HudOverlay() {
  const corner = 'absolute h-5 w-5 border-fg/30';
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[1] opacity-60"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgb(var(--c-bg) / 0.35) 0px, rgb(var(--c-bg) / 0.35) 1px, transparent 1px, transparent 3px)',
        }}
      />
      <div aria-hidden className="pointer-events-none fixed inset-4 z-40 hidden md:block">
        <span className={`${corner} left-0 top-16 border-l-2 border-t-2`} />
        <span className={`${corner} right-0 top-16 border-r-2 border-t-2`} />
        <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2`} />
        <span className={`${corner} bottom-0 right-0 border-b-2 border-r-2`} />
      </div>
    </>
  );
}
