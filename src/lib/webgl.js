// Checks whether the browser can draw WebGL (3D). Very old devices can't,
// and then we show a simple gradient background instead of crashing.
export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
