// All the numbers and colours of the 3D city in one place.
// The city is a white architect's model. Red is only used for things that are Garv's.

export const COLORS = {
  background: '#EEF0F2', // also the fog, so the edges of the city disappear into the page
  ground: '#F0F2F4',
  building: '#E3E6EA', // the walls, slightly darker than the floor lines
  slab: '#FBFCFC', // the floor lines and roofs
  tree: '#E9ECEE',
  road: '#A9AFB8',
  kerb: '#FAFBFB',
  lamp: '#8E959F',
  red: '#E1140A',
  glass: '#2A2E36',
  tyre: '#1D2026',
};

export const ROAD_WIDTH = 5;
export const LANE_OFFSET = 1.15; // cars drive on the left, like in India

// The GARV letters
export const LETTER_HEIGHT = 7;
export const LETTER_DEPTH = 2.4;

// The road is a smooth closed loop drawn through these [x, z] points.
// The car drives through them in this order. Home is the long flat side at the front.
export const ROAD_POINTS = [
  [0, 45],
  [26, 43.5],
  [47, 33],
  [56, 10],
  [50, -14],
  [33, -32],
  [10, -40],
  [-14, -39],
  [-37, -33],
  [-54, -17],
  [-57, 7],
  [-47, 31],
  [-26, 43.5],
];
