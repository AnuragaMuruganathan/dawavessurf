'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ride } from '@/lib/ride';

/* The shore-break between two sections: the next section's colour washes up the screen behind a lip of foam.
   Works in CSS pixels, y down. Fully gone whenever a section is at rest. */
// only the band the water can reach is drawn
const vert = 'varying vec2 vUv; uniform vec2 uBand; void main(){ vUv = vec2(uv.x, mix(uBand.x, uBand.y, uv.y)); gl_Position = vec4(vUv * 2. - 1., .5, 1.); }';
const frag = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uRes; uniform float uSeam, uP, uT, uDark; uniform vec3 uCol; uniform sampler2D uN;
  // noise is looked up, not computed: the same water, quick to compile and cheap on phones
  vec2 h2(vec2 p){ return textureLod(uN, (p + .5) / 256., 0.).xy; }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return textureLod(uN, (i + f + .5) / 256., 0.).x; }
  float fbm(vec2 p){ return n(p)*.5 + n(p*2.03+7.)*.27 + n(p*4.1+3.)*.23; }
  // thin walls between bubbles: the lace that foam leaves on water
  float lace(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8., b=8.;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+h2(i+g)-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; }
    return sqrt(b)-sqrt(a); }
  void main(){
    vec2 px = vec2(vUv.x, 1.-vUv.y) * uRes;
    float u = px.x / uRes.x, w = px.x / 620.;
    float A = pow(sin(3.14159*uP), .8) * uRes.y;
    // long tongues of water running up at different speeds
    float peak = exp(-pow((u - (-.1+1.2*uP))/.26, 2.));
    float rise = .13 + .055*sin(w*2.6 + uP*5.) + .035*sin(w*5.1 - uP*7.) + .13*peak + (fbm(vec2(w*2.2, uT*.12))-.5)*.10;
    float h = A * rise;
    float rough = (fbm(vec2(px.x*.022, uT*.35)) - .5) * 34. * min(1., h/60.) + (n(vec2(px.x*.12, uT*.8))-.5)*7.;
    float d = px.y - (uSeam - h) + rough;           // depth below the lip
    if (d < -70. || px.y > uSeam + 46.) discard;
    float k = clamp(d / max(h, 1.), 0., 1.);
    // water: thin and glassy at the lip, the section's own colour by the seam
    vec3 glass = mix(uCol, vec3(.62,.87,.92), .42);
    float ripple = fbm(vec2(px.x*.010, px.y*.030 - uT*.25 + uP*3.));
    vec3 col = mix(glass, uCol, smoothstep(0., .75, k));
    col += (ripple-.5) * .16 * (1.-k);
    float alpha = smoothstep(0., 3., d) * mix(.74, 1., smoothstep(.0, .5, k));
    // foam: solid at the lip, torn into lace down the face
    vec2 q = vec2(px.x*.021, (px.y - uSeam*.35)*.027) + vec2(fbm(px*.011+uT*.07), fbm(px*.011+9.))*2.4;
    float wall = 1. - smoothstep(.0, .20, lace(q));
    float fine = 1. - smoothstep(.0, .26, lace(q*2.7+4.));
    float patches = fbm(vec2(px.x*.006, px.y*.013 - uP*2.));
    float body = 1. - smoothstep(0., 26., d - 10. - 34.*fbm(vec2(px.x*.03, uT*.2)));
    float trail = (1. - smoothstep(.05, .95, k)) * smoothstep(.36, .62, patches);
    float foam = clamp(body*(.72+.28*fine) + trail*(wall*.75 + fine*.30), 0., 1.) * step(0., d);
    float shade = .86 + .14*fbm(px*.06);
    vec3 white = mix(vec3(.80,.91,.94), vec3(1.), fine*.6+.4) * shade;
    white = mix(white, white*vec3(.93,.965,.98), uDark);
    col = mix(col, white, foam);
    alpha = max(alpha, foam);
    // shadow the lip throws on what it is about to cover
    if (d < 0.) { col = vec3(.0,.10,.15); alpha = .20 * smoothstep(-30., 0., d) * min(1., h/80.); }
    // mist
    float m = step(.986, h2(floor(px/2.6)+floor(uT*9.)).x) * smoothstep(-66., -2., d) * step(d, 0.) * n(px*.03+uT);
    col = mix(col, vec3(.95), step(.01, m)); alpha = max(alpha, m*.8);
    // hand over to the real section below the seam
    alpha *= 1. - smoothstep(uSeam - 2., uSeam + 44., px.y);
    alpha *= smoothstep(0., .03, uP) * (1. - smoothstep(.97, 1., uP));
    gl_FragColor = vec4(col * alpha, alpha); // premultiplied: this is drawn first, onto an empty canvas
  }`;

const raw = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(v >> 16, (v >> 8) & 255, v & 255).divideScalar(255);
};

const noise = () => {
  const d = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 256;
  const t = new THREE.DataTexture(d, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

export default function Surge({ seams }) {
  const { gl, scene, camera } = useThree();
  const size = useThree((s) => s.size);
  const mesh = useRef();
  const warm = useRef(12);
  const u = useMemo(() => ({ uRes: { value: new THREE.Vector2(1, 1) }, uSeam: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uDark: { value: 0 }, uCol: { value: new THREE.Vector3() }, uBand: { value: new THREE.Vector2(0, 0.001) }, uN: { value: noise() } }), []);
  // built by hand: passed as a prop, number uniforms are copied and would never update
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, transparent: false, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false }), [u]);
  useEffect(() => {
    let live = true;
    gl.compileAsync(mesh.current, camera, scene).then(() => {
      if (live) ride.water = true;
    });
    return () => {
      live = false;
      ride.water = false;
      mat.dispose();
      u.uN.value.dispose();
    };
  }, [mat, u, gl, scene, camera]);
  useFrame((_, dt) => {
    if (!mesh.current || !ride.water) return;
    const s = window.scrollY;
    const list = seams.current || [];
    let hit = null;
    for (const m of list) {
      const p = (size.height - (m.top - s)) / (size.height - m.head);
      if (p > 0.004 && p < 0.996) hit = [m, p];
    }
    // the opening: the sea covering the page drains away under the same shore-break
    const I = ride.intro;
    if (I.on) {
      hit = I.seam > 0 && I.seam < size.height ? [{ top: s + I.seam, color: I.color }, 1 - I.seam / size.height] : null;
      if (I.cover) I.cover.style.transform = `translate3d(0,${I.seam}px,0)`;
    }
    // the first frames draw an invisible strip so the shader is compiled before it is needed
    mesh.current.visible = !!hit || warm.current > 0;
    if (!hit) {
      if (warm.current-- > 0) {
        u.uRes.value.set(size.width, size.height);
        u.uSeam.value = size.height; // uP stays 0, so this strip is fully transparent
        u.uBand.value.set(0, 0.25);
      }
      return;
    }
    const [m, p] = hit;
    u.uRes.value.set(size.width, size.height);
    u.uSeam.value = m.top - s;
    u.uP.value = p;
    const reach = Math.sin(Math.PI * p) ** 0.8 * size.height * 0.44 + 90;
    u.uBand.value.set(Math.max(0, 1 - (m.top - s + 48) / size.height), Math.min(1, 1 - (m.top - s - reach) / size.height));
    u.uT.value += Math.min(dt, 0.05);
    if (m.color !== mesh.current.userData.c) {
      mesh.current.userData.c = m.color;
      u.uCol.value.copy(raw(m.color));
      u.uDark.value = u.uCol.value.x < 0.1 ? 1 : 0;
    }
  });
  return (
    <mesh ref={mesh} material={mat} frustumCulled={false} renderOrder={-10} visible={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
