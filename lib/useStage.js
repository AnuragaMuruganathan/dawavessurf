'use client';
import { useEffect, useState } from 'react';

/* mount: the canvas is close enough to build. active: it is on screen and should render. */
export function useStage(ref, margin = '60%') {
  const [s, set] = useState({ mount: false, active: false, still: false });
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // let the page become interactive before the 3D starts
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    const near = new IntersectionObserver(([e]) => e.isIntersecting && idle(() => set((v) => (v.mount ? v : { ...v, mount: true, still })), { timeout: 1500 }), { rootMargin: margin });
    const on = new IntersectionObserver(([e]) => set((v) => ({ ...v, active: e.isIntersecting })));
    near.observe(ref.current);
    on.observe(ref.current);
    return () => {
      near.disconnect();
      on.disconnect();
    };
  }, [ref, margin]);
  return s;
}
