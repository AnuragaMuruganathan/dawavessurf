'use client';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vert = /* glsl */ `
  varying vec2 vUv; varying float vBend;
  uniform float uTime; uniform vec2 uSize; uniform float uCurl;
  void main(){
    vUv = uv; vec3 p = position;
    float x = p.x / uSize.x;             // -0.5 .. 0.5
    float e = max(0., x + .12);
    p.z += uCurl * e * e * 2.6;          // right side curls toward you, like the barrel
    p.z += sin(uv.x*5. - uTime*.9)*.018 + sin(uv.y*4. + uTime*.7)*.014;
    vBend = e;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }`;

const frag = /* glsl */ `
  varying vec2 vUv; varying float vBend;
  uniform sampler2D uMap; uniform float uTime; uniform vec2 uSize; uniform vec2 uPtr; uniform float uPulse; uniform vec3 uSplash; uniform vec2 uCrop; uniform float uLeave;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv = vec2(mix(uCrop.x, uCrop.y, vUv.x), vUv.y); float yT = 1. - uv.y;
    // where the photo is water: the wave wall on the right and the sea at the bottom
    float wall = smoothstep(0., .16, uv.x - (.76 - .55*yT));
    float sea  = smoothstep(.70, .80, yT);
    float m = max(wall, sea);
    vec2 q = (uv - vec2(.555,.35)) / vec2(.12,.17);   // keep the surfer crisp
    m *= smoothstep(.8, 1.5, length(q));
    // water climbs the face and throws over; the flat sea slides toward it
    vec2 dir = mix(vec2(.030,.004), vec2(-.016,.036), wall);
    dir += (vec2(n(uv*7.+uTime*.10), n(uv*7.+9.-uTime*.08)) - .5) * .024;
    float p1 = fract(uTime*.17), p2 = fract(uTime*.17 + .5);
    vec3 a = texture2D(uMap, uv - dir*(p1-.5)*m).rgb;
    vec3 b = texture2D(uMap, uv - dir*(p2-.5)*m).rgb;
    vec3 c = mix(a, b, abs(p1*2.-1.));
    // pointer ripple
    vec2 d = (uv - uPtr) * vec2(1.503, 1.); float r = length(d);
    float rp = sin(r*62. - uTime*7.) * exp(-r*9.) * uPulse;
    c += (texture2D(uMap, uv + normalize(d+1e-4)*rp*.008).rgb - texture2D(uMap, uv).rgb);
    c += rp * .05;
    // click: one ring runs out from the cursor
    vec2 sd2 = (uv - uSplash.xy) * vec2(1.503, 1.); float sr = length(sd2) - uSplash.z*.75;
    float ring = sin(sr*55.) * exp(-sr*sr*70.) * exp(-uSplash.z*1.7);
    c += (texture2D(uMap, uv + normalize(sd2+1e-4)*ring*.03).rgb - texture2D(uMap, uv).rgb) + ring*.10;
    // travelling glints on the water
    c += m * pow(n(uv*vec2(60.,90.) + vec2(uTime*.8,-uTime*1.4)), 9.) * .28;
    // rounded frame
    // the frame itself melts into a board outline as the section leaves
    vec2 hs = uSize*.5*mix(vec2(1.), vec2(.34,1.), uLeave);
    float rad = mix(.09, hs.x*.999, uLeave);
    vec2 px = abs(vUv-.5)*uSize*vec2(1., mix(1., 1.-.12*abs(vUv.y-.5), uLeave)) - (hs - rad);
    float sd = length(max(px,0.)) - rad; float aa = max(fwidth(sd), 1e-4); // never 0: smoothstep(0,0,x) is undefined on some GPUs
    gl_FragColor = vec4(c, 1.-smoothstep(-aa, aa, sd));
    #include <colorspace_fragment>
  }`;

function Scene({ ctl, onReady, still }) {
  const map = useLoader(THREE.TextureLoader, '/img/wave.webp');
  const { viewport, pointer } = useThree();
  const wall = useRef();
  const rig = useRef();
  const vw = viewport.width;
  const vh = viewport.height;
  const lane = vh * 0.2726; // the travelling board keeps its own lane beside the photo
  // taller crop of the photo on narrow screens; keep in step with --asp in globals.css
  const asp = window.innerWidth < 700 ? 0.95 : window.innerWidth < 1024 ? 1.25 : 1.503;
  const w = Math.min((vw - lane) * 0.91, vh * 0.86 * asp);
  const h = w / asp;
  const c0 = (1 - asp / 1.503) * 0.65;
  const c1 = c0 + asp / 1.503;

  const u = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { uMap: { value: map }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uPtr: { value: new THREE.Vector2(0.7, 0.4) }, uPulse: { value: 0 }, uSplash: { value: new THREE.Vector3(0.5, 0.5, 9) }, uCurl: { value: 0.5 }, uCrop: { value: new THREE.Vector2(0, 1) }, uLeave: { value: 0 } };
  }, [map]);

  // built by hand: passed as a prop, number uniforms are copied and would never update
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, transparent: true, toneMapped: false }), [u]);
  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((s, dt) => {
    const d = Math.min(dt, 0.05);
    if (!still) u.uTime.value += d;
    const t = u.uTime.value;
    u.uSize.value.set(w, h);
    u.uCrop.value.set(c0, c1);
    const c = ctl.current;
    const out = still ? 0 : Math.max(0, Math.min(1, window.scrollY / (window.innerHeight * 0.8)));
    u.uLeave.value = out * out * (3 - 2 * out);
    u.uCurl.value = 0.5 + out * 1.6;
    u.uSplash.value.z += d;
    if (still) return;
    const ux = c0 + (c1 - c0) * ((pointer.x * vw * 0.5 - wall.current.position.x) / w + 0.5);
    const uy = (pointer.y * vh * 0.5) / h + 0.5;
    if (c.splash) {
      u.uSplash.value.set(ux, uy, 0);
      c.splash = null;
    }
    const moved = Math.hypot(ux - u.uPtr.value.x, uy - u.uPtr.value.y);
    u.uPtr.value.x += (ux - u.uPtr.value.x) * d * 6;
    u.uPtr.value.y += (uy - u.uPtr.value.y) * d * 6;
    u.uPulse.value += (Math.min(1, moved * 7) - u.uPulse.value) * d * 3;
    rig.current.rotation.y += (pointer.x * 0.07 - rig.current.rotation.y) * d * 3;
    rig.current.rotation.x += (-pointer.y * 0.04 - rig.current.rotation.x) * d * 3;
  });

  useEffect(() => {
    onReady();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group ref={rig}>
      <mesh ref={wall} material={mat} position={[(vw - w) * 0.5 - vw * 0.05, 0, 0]}>
        <planeGeometry args={[w, h, 64, 32]} />
      </mesh>
    </group>
  );
}

export default function HeroScene({ ctl, active, still, onReady }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 7], fov: 28 }} frameloop={still ? 'demand' : active ? 'always' : 'never'} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} aria-hidden="true">
      <Suspense fallback={null}>
        <Scene ctl={ctl} onReady={onReady} still={still} />
      </Suspense>
    </Canvas>
  );
}
