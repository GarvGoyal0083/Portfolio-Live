// All the numbers and colours of the 3D city in one place.
// The city is a white architect's model. Red is only used for things that are Garv's.

export const COLORS = {
  background: '#EEF0F2', // also the fog, so the edges of the city disappear into the page
  ground: '#F0F2F4',
  building: '#D9DDE2', // the walls, slightly darker than the floor lines
  slab: '#FBFCFC', // the floor lines and roofs
  tree: '#E9ECEE',
  road: '#A9AFB8',
  kerb: '#FAFBFB',
  lamp: '#8E959F',
  red: '#E1140A',
  window: '#B4BBC5', // windows of the special buildings
  grey: '#8E959F',
  yard: '#626976', // the dark hostel yard, so the torch light stands out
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
  [28, 44],
  [56, 38],
  [78, 20],
  [82, -6],
  [66, -30],
  [36, -42],
  [4, -46],
  [-28, -44],
  [-60, -42],
  [-88, -28],
  [-100, -2],
  [-88, 26],
  [-62, 41],
  [-30, 45],
];
