'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SHAPES, boardGeometry, boardTextures, finGeometry } from '@/lib/board';

/* Studio lighting, filtered ahead of time: six cube faces, mips 64 to 8, half floats, gzipped.
   Doing this in the browser cost over a second of shader compiling on a first visit. */
async function studio() {
  const res = await fetch('/img/studio.bin');
  if (!res.ok) throw new Error('studio light missing');
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  let at = 0;
  const faces = Array.from({ length: 6 }, () => ({
    width: 64, height: 64,
    mipmaps: [64, 32, 16, 8].map((n) => {
      const data = new Uint16Array(buf, at, n * n * 4);
      at += n * n * 8;
      return { data, width: n, height: n };
    }),
  }));
  const t = new THREE.CompressedCubeTexture(faces, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.isPMREMTexture = true;
  t.needsUpdate = true;
  return t;
}

export function StudioLight({ intensity = 0.75, onReady }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    let live = true;
    let tex;
    studio()
      .then((t) => {
        if (!live) return t.dispose();
        tex = t;
        scene.environment = t;
        scene.environmentIntensity = intensity;
      })
      .catch(() => {}) // the direct lights still show the board
      .finally(() => live && onReady?.());
    return () => {
      live = false;
      scene.environment = null;
      tex?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, intensity]);
  return null;
}

/* The new paint runs down the board behind a wavy edge, like water over the deck. */
const repaint = (mapB, u) => (sh) => {
  sh.uniforms.uMapB = { value: mapB };
  sh.uniforms.uPaint = u;
  sh.fragmentShader = 'uniform sampler2D uMapB; uniform float uPaint;\n' + sh.fragmentShader.replace(
    '#include <map_fragment>',
    `float edge = vMapUv.y + sin(vMapUv.x * 9. + uPaint * 7.) * .05;
     diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uMapB, vMapUv), smoothstep(-.012, .012, uPaint * 1.2 - 1.1 + edge));`
  );
};

/* look: ref to { w: [soft, short, fish, gun] weights, paint: 0..1 }, read every frame */
export default function Board3D({ look, lit, onReady, ...props }) {
  const { gl, scene, camera } = useThree();
  const all = useRef();
  const [live, setLive] = useState(false);
  const [maps, setMaps] = useState(null);
  const geo = useMemo(() => boardGeometry(), []);
  const fin = useMemo(() => finGeometry(), []);
  const side = useMemo(() => finGeometry(0.1, 0.085), []);
  const body = useRef();
  const fins = useRef();
  const uPaint = useMemo(() => ({ value: 0 }), []);

  useEffect(() => {
    let live = true;
    let t;
    const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
    document.fonts
      .load(`800 100px ${fam}`, 'Dawaves SURF')
      .catch(() => {})
      .then(() => {
        if (!live) return;
        t = boardTextures(fam);
        setMaps(t);
      });
    return () => {
      live = false;
      t && Object.values(t).forEach((x) => x.dispose());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // compile in the background and show the board only when it can be drawn without a stall
  useEffect(() => {
    if (!maps || !lit) return undefined;
    let on = true;
    Object.values(maps).forEach((t) => gl.initTexture(t));
    gl.compileAsync(all.current, camera, scene).then(() => {
      if (!on) return;
      setLive(true);
      onReady?.();
    });
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps, lit]);
  useEffect(() => () => [geo, fin, side].forEach((g) => g.dispose()), [geo, fin, side]);

  useFrame(() => {
    if (!body.current) return;
    if (!body.current.morphTargetInfluences) body.current.updateMorphTargets(); // the mesh exists before its geometry is attached
    const { w, paint } = look.current;
    for (let i = 1; i < 4; i++) body.current.morphTargetInfluences[i - 1] = w[i];
    uPaint.value = paint;
    const len = SHAPES.reduce((a, s, i) => a + s.len * w[i], 0);
    fins.current.position.y = 1.02 * (1 - len);
    fins.current.children[0].scale.setScalar(Math.max(0.001, 1 - w[2])); // a fish rides on two fins
    fins.current.children.forEach((f, i) => i && (f.position.x = (i === 1 ? -1 : 1) * (0.14 - 0.03 * w[1] - 0.06 * w[3])));
  });

  if (!maps || !lit) return null;
  return (
    <group ref={all} visible={live} {...props}>
      {/* deck and base share one shader, so there is only one to compile */}
      <mesh ref={body} geometry={geo} frustumCulled={false}>
        <meshPhysicalMaterial attach="material-0" map={maps.deck} bumpMap={maps.bump} bumpScale={0.6} roughness={0.66} clearcoat={0.001} onBeforeCompile={repaint(maps.deck2, uPaint)} customProgramCacheKey={() => 'board'} />
        <meshPhysicalMaterial attach="material-1" map={maps.base} bumpMap={maps.bump} bumpScale={0} roughness={0.34} clearcoat={0.5} clearcoatRoughness={0.25} onBeforeCompile={repaint(maps.base2, uPaint)} customProgramCacheKey={() => 'board'} />
      </mesh>
      {/* fins: base faces -z, fin height points away from the base, tip sweeps toward the tail */}
      <group ref={fins}>
        <mesh geometry={fin} position={[0, -1.05, -0.034]} rotation={[-Math.PI / 2, 0, Math.PI / 2, 'ZXY']}>
          <meshPhongMaterial color="#14181a" specular="#555f63" shininess={70} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} geometry={side} position={[0.14 * k, -0.88, -0.036]} rotation={[-Math.PI / 2, 0.12 * k, Math.PI / 2, 'ZXY']}>
            <meshPhongMaterial color="#14181a" specular="#555f63" shininess={70} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
