// ------------------------------------------------------------
// Personal info + links.
// ------------------------------------------------------------
export const site = {
  name: 'Garv',
  tagline: 'AI student. I build websites, games and web apps.',
  college: 'Zenith School of AI',
  degree: 'B.Tech in Artificial Intelligence (with a mini MBA)',
  email: 'shadowxdominator@gmail.com',
  // Contact form: create a free form at https://formspree.io, then paste the ID here
  // (the part after /f/ in your form URL, e.g. 'xayzabcd').
  // While it's empty, the form opens the visitor's email app instead.
  formspreeId: '', // TODO
  // Leave a link as '' (empty) to hide it from the Contact section.
  socials: {
    github: 'https://github.com/GarvGoyal0083',
    linkedin: 'https://www.linkedin.com/in/garv-zenith-school-of-ai/',
    instagram: '', // TODO: add your Instagram URL to show it
    youtube: 'https://www.youtube.com/@shadow_gaming08',
  },
};

// The page sections, in order. The navbar AND the 3D camera path both read this list,
// so if you add a section, add it here too (and a camera stop in src/three/CameraRig.jsx).
export const sections = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'services', label: 'Services' },
  { id: 'contact', label: 'Contact' },
];
