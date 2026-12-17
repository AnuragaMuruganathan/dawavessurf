'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { gsap, useGSAP, reduced, waveClip } from '@/lib/motion';

/* Holds one photo; when it changes, the new one breaks over the old like a wave. */
export default function WavePhoto({ photo }) {
  const root = useRef(null);
  const [pair, setPair] = useState({ cur: photo, prev: null });
  if (pair.cur !== photo) setPair({ cur: photo, prev: pair.cur });

  useGSAP(() => {
    if (!pair.prev || reduced()) return;
    const el = root.current.lastElementChild;
    const o = { p: 0 };
    el.style.clipPath = waveClip(0);
    gsap.to(o, { p: 1, duration: 0.95, ease: 'power2.inOut', onUpdate: () => (el.style.clipPath = waveClip(o.p)) });
  }, { dependencies: [pair], scope: root });

  const img = ([f, alt, w, h], old) => (
    <Image key={f} src={`/img/${f}.webp`} alt={old ? '' : alt} width={w} height={h} loading="lazy" draggable={false} />
  );
  return <span className="wp" ref={root}>{pair.prev && img(pair.prev, true)}{img(pair.cur)}</span>;
}
