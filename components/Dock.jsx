'use client';
import { ride } from '@/lib/ride';

/* An empty, reserved spot where the travelling board rests. Drag spins it, a click flips it once. */
export const grab = {
  onPointerDown: (e) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(ride, { drag: true, v: 0, px: e.clientX, py: e.clientY, moved: 0 });
  },
  onPointerMove: (e) => {
    if (!ride.drag) return;
    const dx = e.clientX - ride.px;
    const dy = e.clientY - ride.py;
    ride.moved += Math.abs(dx) + Math.abs(dy);
    ride.turn += dx * 0.012;
    ride.v = dx * 0.006;
    ride.tilt = Math.max(-0.5, Math.min(0.5, ride.tilt + dy * 0.005));
    ride.px = e.clientX;
    ride.py = e.clientY;
  },
  onPointerUp: () => {
    if (ride.drag && ride.moved < 6) {
      ride.turn += Math.PI * 2;
      ride.splash += 1;
    }
    Object.assign(ride, { drag: false, tilt: 0 });
  },
  onPointerCancel: () => Object.assign(ride, { drag: false, tilt: 0 }),
};

export default function Dock({ at, className = '', still = false, ...rest }) {
  return <div className={`dock ${className}`} data-dock={at} {...(still ? {} : grab)} {...rest} />;
}
