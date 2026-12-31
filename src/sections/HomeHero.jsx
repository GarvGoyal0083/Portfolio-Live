import { site } from '../data/site.js';

// First screen: who I am and what I do. The 3D city is behind it (see App.jsx).
export default function HomeHero() {
  return (
    <section id="home" className="hero" data-stop="home">
      <div className="hero-text">
        <h1>I build websites, games and web apps.</h1>
        <p>
          I’m {site.name}. I’m studying for a {site.degree} at {site.college}.
        </p>
        <div className="buttons">
          <a className="button button-main" href="#work">
            See my work
          </a>
          <a className="button" href="#contact">
            Contact me
          </a>
        </div>
        <p className="scroll-hint">Scroll to drive</p>
      </div>
    </section>
  );
}
