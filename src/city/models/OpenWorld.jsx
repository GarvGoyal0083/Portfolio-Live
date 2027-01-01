import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AtStop, Model, useMovement } from '../Model.jsx';
import { CarModel, placeOnRoad } from '../Car.jsx';
import { loadPoliceCars, moveRealCar, useRealCars } from '../realCar.js';
import { keepDrawing } from '../view.js';
import { bar, box, combine, house, person, tube } from '../shapes.js';
import { ROAD_LENGTH } from '../road.js';
import { drive } from '../drive.js';
import { getStop, STOPS } from '../stops.js';

const tower = (x, z, width, floors, topFloors) =>
  combine(
    house({ x, z, width, depth: width * 0.9, floors, columns: Math.round(width / 1.3) }),
    house({ x, z, width: width * 0.66, depth: width * 0.6, floors: topFloors, y: floors * 1.35, columns: 3 }),
    { grey: [tube(0.07, 3, x, (floors + topFloors) * 1.35, z)] } // antenna
  );

// Open-World City Game: a group of tall towers, like the centre of a game map.
const makeTowers = () =>
  combine(
    tower(-12, -15, 7, 9, 4),
    tower(-3, -21, 7.5, 14, 6),
    tower(6.5, -15.5, 6.5, 11, 3),
    tower(15, -22, 7, 13, 5),
    house({ x: 0.2, z: -10, width: 6, depth: 4.5, floors: 2 }), // small shops in front
    house({ x: 13.6, z: -10, width: 7, depth: 4.5, floors: 3 }),
    {
      building: [...person(-4, -5.4), ...person(5.6, -5.4), ...person(9, -5.2)],
      slab: [tube(1.7, 0.25, 0.2, 2.75, -10)], // landing spot for the helicopter
      window: [tube(1.3, 0.3, 0.2, 2.75, -10)],
    }
  );

const makeHelicopter = () => ({
  glass: [
    box(0.7, 0.9, 1.5, 1.1, 0.75, 0), // front window
    tube(0.95, 2.6, 0, 0, 0, 0.95).rotateZ(-Math.PI / 2).scale(1, 1.05, 0.95).translate(-1.3, 1, 0), // cabin
    box(3.4, 0.4, 0.4, -2.8, 1.1, 0), // tail
    box(0.7, 1.3, 0.14, -4.4, 1.1, 0),
  ],
  grey: [
    tube(0.1, 0.6, 0, 1.9, 0),
    bar([-1.2, -0.25, 0.8], [1.3, -0.25, 0.8], 0.12), // landing skids
    bar([-1.2, -0.25, -0.8], [1.3, -0.25, -0.8], 0.12),
    bar([0.6, 0.4, 0.5], [0.6, -0.25, 0.8]),
    bar([-0.6, 0.4, 0.5], [-0.6, -0.25, 0.8]),
    bar([0.6, 0.4, -0.5], [0.6, -0.25, -0.8]),
    bar([-0.6, 0.4, -0.5], [-0.6, -0.25, -0.8]),
  ],
});
const makeBlades = () => ({ grey: [box(7.4, 0.06, 0.3, 0, 0, 0), box(0.3, 0.06, 7.4, 0, 0, 0)] });

function Helicopter() {
  const body = useRef();
  const blades = useRef();
  useMovement('open-world', body, 6, (time, delta) => {
    body.current.position.set(2.4 + Math.sin(time * 0.4) * 1.2, 11.6 + Math.sin(time * 0.9) * 0.35, -6);
    body.current.rotation.z = -0.1 + Math.sin(time * 0.7) * 0.04;
    blades.current.rotation.y += delta * 16;
  });
  return (
    <group ref={body} position={[2.4, 11.6, -6]} rotation={[0, -0.35, -0.1]}>
      <Model make={makeHelicopter} />
      <group ref={blades} position={[0, 2.5, 0]}>
        <Model make={makeBlades} />
      </group>
    </group>
  );
}

const makeLightBar = () => ({
  glass: [box(0.24, 0.16, 1.1, -0.42, 1.5, 0)],
  window: [box(0.26, 0.18, 0.34, -0.42, 1.5, 0)],
  tyre: [box(1.5, 0.3, 1.58, -0.1, 0.5, 0)], // dark stripe on the doors
});

/**
 * A white police car. It waits before the stop, then follows my car, `gap` metres behind it.
 * `realCar` is the detailed model. While it is missing, the simple car drives.
 */
function PoliceCar({ gap, realCar, reducedMotion }) {
  const car = useRef();
  const wheels = useRef();
  const [waitAt, stopAt] = useMemo(() => {
    const here = getStop('open-world').progress;
    const before = STOPS[STOPS.findIndex((s) => s.id === 'open-world') - 1].progress;
    return [before + (here - before) * 0.42 - gap / ROAD_LENGTH, here - gap / ROAD_LENGTH];
  }, [gap]);

  useFrame((_, delta) => {
    const following = drive.progress - gap / ROAD_LENGTH;
    const progress = Math.min(Math.max(following, waitAt), stopAt);
    // while waiting it stands on the other side of the road, so my car can pass
    const waiting = Math.max(0, 1 - (progress - waitAt) * ROAD_LENGTH * 0.12);
    placeOnRoad(car.current, progress, waiting * 2.3);
    if (realCar) {
      if (moveRealCar(realCar, progress * ROAD_LENGTH, delta, reducedMotion)) keepDrawing();
    } else {
      for (const wheel of wheels.current.children) wheel.rotation.z = (-progress * ROAD_LENGTH) / 0.34;
    }
  });

  return (
    <group ref={car}>
      {realCar ? (
        <primitive object={realCar.model} />
      ) : (
        <>
          <CarModel color="#FFFFFF" wheelsRef={wheels} />
          <Model make={makeLightBar} />
        </>
      )}
    </group>
  );
}

export default function OpenWorld({ reducedMotion }) {
  const [first, second] = useRealCars(loadPoliceCars);
  return (
    <>
      <AtStop id="open-world">
        <Model make={makeTowers} withoutShadow="window" />
        <Helicopter />
      </AtStop>
      <PoliceCar gap={5.6} realCar={first} reducedMotion={reducedMotion} />
      <PoliceCar gap={10.4} realCar={second} reducedMotion={reducedMotion} />
    </>
  );
}
