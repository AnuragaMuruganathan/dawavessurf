'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Guard from './Guard';
import Surge from './Surge';
import Board3D, { StudioLight } from './Board3D';
import { ScrollTrigger } from '@/lib/motion';
import { LESSON_LOOK, POSES, ride } from '@/lib/ride';

const TAU = Math.PI * 2;
const DROPS = 220;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => x * x * x * (x * (6 * x - 15) + 10);
const mix = (a, b, t) => a + (b - a) * t;
const near = (dt, k) => 1 - Math.exp(-dt * k);

/* Where every dock sits on the page. Read from layout, not from transforms, so animated parents do not shake it. */
function survey() {
  const head = document.querySelector('.header').offsetHeight;
  const vh = window.innerHeight;
  return [...document.querySelectorAll('[data-panel]')].map((panel) => {
    const dock = panel.querySelector('[data-dock]');
    const box = panel.querySelector('.learn-view') || panel;
    let x = 0;
    let y = 0;
    for (let n = dock; n && n !== box; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    const top = panel.getBoundingClientRect().top + window.scrollY;
    const w = dock.offsetWidth;
    const h = dock.offsetHeight;
    const wide = w > h;
    dock.dataset.wide = wide ? '1' : '0';
    const sticky = !!panel.dataset.steps;
    return { id: panel.id, dock, x: x + w / 2, y: y + h / 2, wide, len: wide ? Math.min(w * 0.97, h * 4.4) : Math.min(h * 0.97, w * 4.3), top, from: top - head, to: top - head + Math.max(0, panel.offsetHeight - (vh - head)), head, sticky };
  });
}

const seamList = () => {
  const head = document.querySelector('.header').offsetHeight;
  return [...document.querySelectorAll('[data-tide]')].map((e) => ({ top: e.getBoundingClientRect().top + window.scrollY, color: e.dataset.tide, head }));
};

/* The opening, in seconds: the board rises and spins through its shapes, holds on the name, then rides the falling water home. */
const RIDE = 1.75;
const END = 3.05;
const SHOW = [[0, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0]];
function closeIntro() {
  const I = ride.intro;
  I.on = false;
  if (!I.shown) window.dispatchEvent(new Event('dw:reveal'));
  I.shown = true;
  delete document.documentElement.dataset.intro;
  window.dispatchEvent(new Event('dw:open'));
}

/* Screen position of a dock at scroll s. */
const placeY = (d, s) => (d.sticky ? d.head + d.y + Math.max(0, d.from - s) - Math.max(0, s - d.to) : d.top + d.y - s);

function poseOf(d, s) {
  const list = POSES[d.id];
  let p = list[0];
  let size = 1;
  if (list.length > 1) {
    const q = clamp((s - d.from) / Math.max(1, d.to - d.from)) * (list.length - 1);
    const i = Math.min(list.length - 2, Math.floor(q));
    const t = ease(clamp((q - i - 0.1) / 0.8));
    const [a, b] = [list[i], list[i + 1]];
    p = { w: a.w.map((v, k) => mix(v, b.w[k], t)), paint: mix(a.paint, b.paint, t), spin: mix(a.spin, b.spin, t), lean: mix(a.lean, b.lean, t), nose: a.nose };
  } else if (d.id === 'lessons') {
    const l = LESSON_LOOK[ride.lesson];
    p = { ...p, ...l };
    size = l.size;
  }
  return { ...p, z: d.wide ? -p.nose * (Math.PI / 2) + p.lean : p.lean, len: d.len * size };
}

const dropVert = /* glsl */ `attribute float aSize; attribute float aLife; varying float vLife;
void main(){ vLife = aLife; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = aSize * smoothstep(0., .25, aLife); gl_Position = projectionMatrix * p; }`;
const dropFrag = /* glsl */ `varying float vLife;
void main(){ vec2 c = gl_PointCoord - .5; float r = length(c); float a = smoothstep(.5, .3, r);
float lit = smoothstep(.5, .0, length(c + vec2(.1, .12))); vec3 col = mix(vec3(.66,.86,.92), vec3(1.), .4 + lit * .6);
gl_FragColor = vec4(col, a * min(1., vLife * 2.2) * .9); }`;

function Scene({ still, lit, onReady }) {
  const shown = useRef(false);
  const { viewport, size, gl, pointer } = useThree();
  const g = useRef();
  const look = useRef({ w: [1, 0, 0, 0], paint: 0 });
  const docks = useRef(null);
  const seams = useRef(null);
  const st = useRef({ born: false, x: 0, y: 0, len: 0, spin: 0, z: 0, tx: 0, turn: 0, intro: 0, splash: 0, owe: 0, at: -1 });
  const pts = useRef();
  const drops = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(DROPS), 1));
    geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(DROPS), 1));
    return { geo, v: new Float32Array(DROPS * 2), n: 0, any: false };
  }, []);

  useEffect(() => {
    const read = () => {
      docks.current = survey();
      seams.current = seamList();
    };
    read();
    ScrollTrigger.addEventListener('refresh', read);
    const ro = new ResizeObserver(read);
    ro.observe(document.querySelector('main'));
    window.addEventListener('resize', read);
    return () => {
      ScrollTrigger.removeEventListener('refresh', read);
      ro.disconnect();
      window.removeEventListener('resize', read);
      drops.geo.dispose();
    };
  }, [drops]);

  const spray = (n, x, y, vx, vy, spread) => {
    const { geo, v } = drops;
    const [p, s, l] = [geo.attributes.position, geo.attributes.aSize, geo.attributes.aLife];
    for (let k = 0; k < n; k++) {
      const i = drops.n;
      drops.n = (i + 1) % DROPS;
      const a = Math.random() * TAU;
      const f = Math.random();
      p.setXYZ(i, x + Math.cos(a) * 14 * f, y + Math.sin(a) * 14 * f, 0);
      v[i * 2] = vx * (0.3 + f * 0.5) + Math.cos(a) * spread * f;
      v[i * 2 + 1] = vy * (0.3 + f * 0.5) + Math.sin(a) * spread * f + spread * 0.5;
      s.setX(i, (1.4 + Math.pow(Math.random(), 4) * 7) * gl.getPixelRatio());
      l.setX(i, 0.7 + Math.random() * 0.6);
    }
    s.needsUpdate = true;
    drops.any = true;
  };

  useFrame((state, dt) => {
    const D = docks.current;
    if (!D || !g.current) return;
    const d = Math.min(dt, 0.05);
    const c = st.current;
    const s = window.scrollY;
    const unit = viewport.height / size.height; // world units per CSS pixel

    // which two docks are we between, and how far
    let i = 0;
    while (i < D.length - 1 && s >= D[i + 1].from) i++;
    const A = D[i];
    const B = D[Math.min(i + 1, D.length - 1)];
    let t = A === B ? 0 : clamp((s - A.to) / Math.max(1, B.from - A.to));
    if (still) t = Math.round(t);
    const e = ease(t);
    const ride01 = Math.sin(Math.PI * t);
    const a = poseOf(A, s);
    const b = poseOf(B, s);

    // release anything the visitor did once the board moves on
    const now = t > 0.5 ? i + 1 : i;
    const free = POSES[D[now].id][0].free && t < 0.15 || (POSES[D[now].id][0].free && t > 0.85);
    if (now !== c.at) {
      c.at = now;
      ride.at = now;
    }
    if (!ride.drag) {
      if (free) ride.turn += (still ? 0 : d * 0.28) + ride.v;
      else ride.turn = Math.round(ride.turn / TAU) * TAU;
      ride.v *= Math.exp(-d * 3);
    }

    // position rides the swell between the two docks
    const ax = A.x, ay = placeY(A, s), bx = B.x, by = placeY(B, s);
    let x = mix(ax, bx, e) + ride01 * Math.sign(bx - ax || 1) * -size.width * 0.03;
    let y = mix(ay, by, e) - Math.sin(TAU * t) * size.height * 0.05;
    const len = mix(a.len, b.len, e) * (1 + 0.28 * ride01);
    const carve = clamp((bx - ax) / size.width, -1, 1);
    const z = mix(a.z, b.z, e) - carve * ride01 * 1.0;
    const tx = Math.sin(TAU * t) * 0.55 + ride.tilt;
    const spin = mix(a.spin, b.spin, e) + (i + e) * TAU + ride.turn;

    if (!c.born || still) {
      Object.assign(c, { born: true, x, y, len, z, tx, spin: still ? spin : c.spin || spin });
      look.current.w = a.w.map((v, k) => mix(v, b.w[k], e));
      look.current.paint = mix(a.paint, b.paint, e);
    }
    c.x += (x - c.x) * near(d, 15);
    c.y += (y - c.y) * near(d, 18);
    c.len += (len - c.len) * near(d, 9);
    c.z += (z - c.z) * near(d, 8);
    c.tx += (tx - c.tx) * near(d, 7);
    // a full turn is invisible, so drop whole turns when the page jumps far
    if (Math.abs(spin - c.spin) > TAU * 1.15) c.spin += TAU * Math.trunc((spin - c.spin) / TAU);
    c.spin += (spin - c.spin) * near(d, ride.drag ? 16 : 6);
    const k = near(d, 7);
    const L = look.current;
    L.w = L.w.map((v, n) => v + (mix(a.w[n], b.w[n], e) - v) * k);
    L.paint += (mix(a.paint, b.paint, e) - L.paint) * k;

    c.intro += (1 - c.intro) * near(d, 3.2);
    // what is drawn this frame: the resting ride, or the opening on top of it
    let [rx, ry, rl, rz, rt, rs] = [c.x, c.y, c.len, c.z, c.tx, c.spin];
    const I = ride.intro;
    if (I.on) {
      c.intro = 1;
      if (!shown.current) I.t = 0;
      else if (I.warm < 6) {
        I.warm += 1; // let the first frames settle before the clock starts
        if (I.warm === 6 && I.cover) I.cover.dataset.go = '1';
      }
      else I.t += Math.min(dt, 0.07) * (I.fast ? 3 : 1);
      if (!ride.water) I.t = Math.min(I.t, RIDE); // hold on the name until the wave is ready
      const up = 1 - Math.pow(1 - clamp(I.t / 1.05), 4);
      const turn = ease(clamp((I.t - 0.05) / 1.5));
      const home = ease(clamp((I.t - RIDE) / (END - RIDE)));
      const arc = Math.sin(Math.PI * home);
      const big = Math.min(size.height * 0.84, size.width * 2.3);
      rl = mix(big, c.len, home);
      rx = mix(size.width / 2, c.x, home) - arc * size.width * 0.2;
      ry = mix(mix(size.height + big * 0.62, size.height / 2, up), c.y, home) + arc * size.height * 0.14;
      rz = mix(mix(0.75, 0.1, up), c.z, home) + Math.sin(TAU * home) * 0.85;
      rt = c.tx + (1 - up) * 0.7 + arc * 0.5;
      rs = c.spin - TAU * (2 * (1 - turn) + (1 - home));
      const m = clamp((I.t - 0.15) / 1.25) * (SHOW.length - 1);
      const n = Math.min(SHOW.length - 2, Math.floor(m));
      const f = ease(m - n);
      if (home < 0.5) {
        L.w = SHOW[n].map((v, q) => mix(v, SHOW[n + 1][q], f));
        L.paint = 1 - clamp(m - 2);
      }
      I.seam = ease(clamp((I.t - RIDE - 0.05) / 1.2)) * size.height;
      if (!I.shown && I.t > RIDE + 0.45) {
        I.shown = true;
        window.dispatchEvent(new Event('dw:reveal'));
      }
      if (I.t >= END) closeIntro();
    }
    const drop = still ? 0 : -(1 - c.intro) * size.height * 0.75; // slides in from behind the header
    const T = state.clock.elapsedTime;
    const bob = still ? 0 : 1;
    const o = g.current;
    o.position.set((rx - size.width / 2) * unit, (size.height / 2 - ry - drop + bob * Math.sin(T * 0.95) * rl * 0.009) * unit, 0);
    o.rotation.set(rt + bob * Math.sin(T * 0.8) * 0.05, rs + bob * (Math.sin(T * 0.55) * 0.16 + pointer.x * 0.2) + (1 - c.intro) * 3, rz + bob * Math.sin(T * 0.7) * 0.02, 'ZXY');
    o.scale.setScalar((rl * unit) / 2.7);

    const shade = A.dock.dataset.dock === 'rental' ? [A, 1 - t * 4] : B.dock.dataset.dock === 'rental' ? [B, t * 4 - 3] : null;
    if (shade) shade[0].dock.style.setProperty('--here', clamp(shade[1]).toFixed(2));

    if (still) return;
    // spray leaves the tail while the board is moving across the page
    const vx = (rx - (c.rx ?? rx)) / d, vy = (ry - (c.ry ?? ry)) / d;
    c.rx = rx;
    c.ry = ry;
    const speed = Math.hypot(vx, vy);
    const tail = [rx + Math.sin(rz) * rl * 0.42, ry + Math.cos(rz) * rl * 0.42];
    if ((ride01 > 0.15 || I.on) && speed > 160) {
      c.owe += d * Math.min(170, speed * 0.16);
      const n = Math.floor(c.owe);
      c.owe -= n;
      spray(n, tail[0], tail[1], -vx * 0.25, vy * 0.25, 150);
    }
    if (ride.splash !== c.splash) {
      c.splash = ride.splash;
      spray(46, tail[0], tail[1], 0, 130, 260);
    }
    if (drops.any) {
      const { geo, v } = drops;
      const P = geo.attributes.position, F = geo.attributes.aLife;
      drops.any = false;
      for (let n = 0; n < DROPS; n++) {
        const life = F.getX(n);
        if (life <= 0) continue;
        drops.any = true;
        F.setX(n, Math.max(0, life - d));
        v[n * 2 + 1] -= 900 * d;
        P.setXY(n, P.getX(n) + v[n * 2] * d, P.getY(n) - v[n * 2 + 1] * d);
      }
      P.needsUpdate = F.needsUpdate = true;
    }
    // droplets live in CSS pixels, y down
    pts.current.scale.set(unit, -unit, unit);
    pts.current.position.set((-size.width / 2) * unit, (size.height / 2) * unit, 0.6);
  });

  return (
    <>
      {!still && <Surge seams={seams} />}
      <group ref={g}>
        <Board3D look={look} lit={lit} onReady={() => { shown.current = true; onReady(); }} />
      </group>
      <points ref={pts} geometry={drops.geo} frustumCulled={false}>
        <shaderMaterial vertexShader={dropVert} fragmentShader={dropFrag} transparent depthWrite={false} depthTest={false} />
      </points>
    </>
  );
}

export default function Traveller() {
  const [on, setOn] = useState(null);
  const [ready, setReady] = useState(false);
  const [lit, setLit] = useState(false);
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () => setOn({ still, dpr: window.innerWidth < 700 ? [1, 1.5] : [1, 1.75] });
    if (document.documentElement.dataset.intro !== 'on') {
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
      idle(start, { timeout: 1500 });
      return undefined;
    }
    const I = ride.intro;
    Object.assign(I, { on: true, t: 0, warm: 0, fast: false, seam: 0, shown: false, color: '#a9d5e0', cover: document.querySelector('.intro') });
    start();
    // any input hurries it along; a slow device is never kept waiting
    const hurry = () => (I.fast = true);
    const scrolled = () => window.scrollY > 20 && hurry();
    const acts = ['pointerdown', 'wheel', 'touchmove', 'keydown'];
    acts.forEach((k) => window.addEventListener(k, hurry, { passive: true }));
    window.addEventListener('scroll', scrolled, { passive: true });
    const late = setTimeout(() => I.on && I.t === 0 && closeIntro(), 5000);
    return () => {
      clearTimeout(late);
      acts.forEach((k) => window.removeEventListener(k, hurry));
      window.removeEventListener('scroll', scrolled);
    };
  }, []);
  return (
    <div className="traveller" data-ready={ready} aria-hidden="true">
      {on && (
        <Guard><Canvas dpr={on.dpr} camera={{ position: [0, 0, 12], fov: 16 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} eventSource={document.documentElement} eventPrefix="client" onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }} style={{ pointerEvents: 'none' }}>
          <StudioLight intensity={0.5} onReady={() => setLit(true)} />
          <directionalLight position={[3, 4, 5]} intensity={1.5} color="#fff4e2" />
          <directionalLight position={[-4, 1, 2]} intensity={0.45} color="#8fd8ef" />
          <Scene still={on.still} lit={lit} onReady={() => setReady(true)} />
        </Canvas></Guard>
      )}
    </div>
  );
}
