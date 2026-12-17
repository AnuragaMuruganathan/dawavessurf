/* Shared state for the travelling board. Sections write to it, Traveller reads it every frame. */
export const ride = { turn: 0, tilt: 0, v: 0, drag: false, splash: 0, lesson: 0, at: 0, water: false, intro: { on: false, t: 0, warm: 0, fast: false, seam: 0, shown: false } };

const SOFT = [1, 0, 0, 0];
const SHORT = [0, 1, 0, 0];
const FISH = [0, 0, 1, 0];
const GUN = [0, 0, 0, 1];
const PI = Math.PI;

/* spin: turn about the long axis (0 deck, PI base). lean: tilt in the plane of the screen.
   nose: which way the nose points when the dock is wider than tall. paint: 0 soft-top amber, 1 navy and white. */
export const POSES = {
  home: [{ w: SOFT, paint: 0, spin: PI - 0.3, lean: 0.13, nose: -1 }],
  about: [{ w: SOFT, paint: 0, spin: -0.55, lean: 0.07, nose: -1 }],
  learn: [
    { w: SOFT, paint: 0, spin: 0.4, lean: -0.08, nose: 1 },
    { w: FISH, paint: 1, spin: 0.35 + PI * 2, lean: 0.1, nose: 1 },
    { w: SHORT, paint: 1, spin: PI * 3 - 0.35, lean: -0.1, nose: 1 },
  ],
  lessons: [{ w: SOFT, paint: 0, spin: 0.35, lean: 0.06, nose: 1 }],
  rental: [{ w: SOFT, paint: 0, spin: -0.45, lean: 0.06, nose: -1, free: true }],
  gallery: [{ w: SHORT, paint: 1, spin: 0.5, lean: -0.05, nose: 1 }],
  contact: [{ w: FISH, paint: 1, spin: PI - 0.3, lean: 0.1, nose: 1 }],
};

/* each lesson gets the kind of board it suits */
export const LESSON_LOOK = [
  { w: SOFT, paint: 0, spin: 0.35, size: 1 },
  { w: SOFT, paint: 0, spin: PI - 0.35, size: 1 },
  { w: [0.5, 0, 0.5, 0], paint: 0, spin: 0.35, size: 1 },
  { w: FISH, paint: 1, spin: PI - 0.35, size: 1.1 },
  { w: SHORT, paint: 1, spin: PI - 0.35, size: 1.08 },
  { w: SOFT, paint: 0, spin: 0.35, size: 0.72 },
  { w: GUN, paint: 1, spin: PI - 0.35, size: 0.94 },
];
