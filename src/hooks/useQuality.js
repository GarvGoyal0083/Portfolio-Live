import { useState } from 'react';

// Guesses how powerful the device is, so phones get a lighter 3D scene.
//   'high' → more stars, bloom glow, antialiasing
//   'low'  → fewer particles, no post-processing, lower resolution
// The scene can also drop to 'low' later if the frame rate turns out to be bad.
function guessQuality() {
  const smallScreen = window.innerWidth < 768;
  const fewCores = (navigator.hardwareConcurrency || 4) <= 4;
  const lowMemory = (navigator.deviceMemory || 8) <= 4; // only Chrome reports this
  return smallScreen || fewCores || lowMemory ? 'low' : 'high';
}

export default function useQuality() {
  const [quality, setQuality] = useState(guessQuality);
  return [quality, setQuality];
}
