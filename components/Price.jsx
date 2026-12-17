'use client';
import { useEffect, useRef } from 'react';
import { idr } from '@/lib/data';
import { gsap, reduced } from '@/lib/motion';

/* Counts from the previous price to the new one; screen readers get the final value only. */
export default function Price({ value }) {
  const el = useRef(null);
  const from = useRef(value);
  const initial = useRef(idr(value));
  useEffect(() => {
    const o = { v: from.current };
    from.current = value;
    if (reduced() || o.v === value) {
      el.current.textContent = idr(value);
      return;
    }
    const tw = gsap.to(o, { v: value, duration: 0.7, ease: 'power3.out', onUpdate: () => { if (el.current) el.current.textContent = idr(tw?.progress() === 1 ? value : Math.round(o.v / 1000) * 1000); } });
    return () => tw.kill();
  }, [value]);
  return (
    <span className="price">
      <span className="cur">IDR</span>
      <span aria-hidden="true" ref={el}>{initial.current}</span>
      <span className="sr" aria-live="polite">{idr(value)}</span>
    </span>
  );
}
