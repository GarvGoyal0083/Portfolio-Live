import { useEffect, useRef, useState } from 'react';
import { drive, onDrive } from '../city/drive.js';
import { getStopFrame, makePlace, roadCurve } from '../city/road.js';
import { STOPS } from '../city/stops.js';
import { projects } from '../data/projects.js';

// The names shown next to the dots
const NAMES = { home: 'Home', about: 'About me', contact: 'Contact me' };
const nameOf = (id) => NAMES[id] ?? projects.find((project) => project.id === id)?.title;

// The part of the city that the map shows, in metres (same numbers as ROAD_POINTS in settings.js)
const VIEW = { left: -112, top: -60, width: 208, height: 128 };
const WIDTH = 172; // of the map on the page, in pixels (the same as in styles.css)
const SCALE = WIDTH / VIEW.width;
const place = ({ x, z }) => ({
  transform: `translate(${(x - VIEW.left) * SCALE}px, ${(z - VIEW.top) * SCALE}px)`,
});

const ROAD = roadCurve.getPoints(90).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ');

// Home and Contact are at the same place on the road, so Contact moves outside the loop
// and Home inside. All other stops sit on the road.
const DOTS = STOPS.map(({ id, progress }) => {
  const { position, outside } = getStopFrame(progress);
  return { id, spot: position.addScaledVector(outside, id === 'contact' ? 15 : id === 'home' ? -16 : 0) };
});

const carPlace = makePlace(); // used again for every step of the car

/** The stop that is closest to the car. */
const getNearest = () =>
  STOPS.reduce((best, stop) =>
    Math.abs(stop.progress - drive.progress) < Math.abs(best.progress - drive.progress) ? stop : best
  ).id;

/**
 * Desktop only: a small map of the road with my car as a moving red dot and the name of the
 * current stop. Pointing at another stop shows its name, a click goes there.
 */
export default function MiniMap() {
  const car = useRef();
  const [current, setCurrent] = useState(getNearest);
  const [pointedAt, setPointedAt] = useState(null); // the stop under the mouse or with the keyboard focus

  useEffect(() => {
    const move = () => {
      const { position } = getStopFrame(drive.progress, carPlace);
      Object.assign(car.current.style, place(position));
      setCurrent(getNearest()); // React only updates the page when the name really changes
    };
    move();
    return onDrive(move); // and again whenever the car has moved
  }, []);

  return (
    <nav className="map" aria-label="Map of the drive">
      <div className="map-road">
        <svg viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
          <polyline points={ROAD} />
        </svg>
        {DOTS.map(({ id, spot }) => (
          <a
            className="map-stop"
            href={`#${id}`}
            style={place(spot)}
            aria-current={id === current ? 'location' : undefined}
            aria-label={nameOf(id)}
            onMouseEnter={() => setPointedAt(id)}
            onMouseLeave={() => setPointedAt(null)}
            onFocus={() => setPointedAt(id)}
            onBlur={() => setPointedAt(null)}
            key={id}
          />
        ))}
        <span className="map-car" ref={car} />
      </div>
      <p className="map-label" aria-hidden="true">
        {nameOf(pointedAt ?? current)}
      </p>
    </nav>
  );
}
