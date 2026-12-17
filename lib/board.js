import * as THREE from 'three';

/* The school's own soft-top: amber deck with a blue nose, white slick base with
   "Dawaves SURF" lettering. Modelled from the photos on their site. Units are metres. */
const HALF = 1.35;
const WIDTH = 0.285;
const THICK = 0.047;

const outline = (s) => {
  const e = s > 0 ? 2.5 : 3.3;
  return WIDTH * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(s), e))) * (1 - 0.07 * Math.abs(s));
};
/* The same skin pulled over other boards. tail: width left at the tail, notch: swallow cut. */
const taper = (w, nose, np, tp, tail) => (s) =>
  s > 0 ? w * Math.pow(Math.max(0, 1 - Math.pow(s, nose)), np) : Math.max(w * Math.pow(Math.max(0, 1 - Math.pow(-s, tp)), 0.55), tail * Math.pow(-s, 0.3));
export const SHAPES = [
  { line: outline, len: 1, notch: 0 }, // soft-top
  { line: taper(0.25, 1.9, 0.86, 3.4, 0.085), len: 0.84, notch: 0 }, // shortboard
  { line: taper(0.285, 2.3, 0.7, 4.2, 0.16), len: 0.76, notch: 0.2 }, // fish
  { line: taper(0.225, 1.7, 0.95, 2.1, 0.004), len: 1.06, notch: 0 }, // gun
];
const thick = (s) => THICK * (0.42 + 0.58 * (1 - Math.pow(Math.abs(s), 3))) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 14)), 0.5);
const rocker = (s) => 0.15 * Math.pow(Math.max(0, s), 2.8) + 0.04 * Math.pow(Math.max(0, -s), 3);
const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

function skin({ line, len, notch }, NU, NV) {
  const pos = [];
  const uv = [];
  for (let i = 0; i <= NU; i++) {
    const s = -Math.cos((Math.PI * i) / NU);
    const w = line(s);
    const t = thick(s);
    const r = rocker(s);
    const cut = notch * Math.pow(Math.max(0, (-s - 0.6) / 0.4), 1.6);
    for (let j = 0; j < NV; j++) {
      const a = (2 * Math.PI * j) / NV;
      const x = w * sp(Math.cos(a), 0.78);
      pos.push(x, s * HALF * len + cut * (1 - Math.min(1, Math.abs(x) / (w + 1e-5))), t * sp(Math.sin(a), 0.9) + r);
      uv.push(x / (2 * WIDTH) + 0.5, (s + 1) / 2);
    }
  }
  return [new THREE.Float32BufferAttribute(pos, 3), new THREE.Float32BufferAttribute(uv, 2)];
}

export function boardGeometry(NU = 150, NV = 56) {
  const deck = [];
  const base = [];
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const a = i * NV + j;
      const b = i * NV + ((j + 1) % NV);
      const c = a + NV;
      const d = b + NV;
      (j < NV / 2 ? deck : base).push(a, c, b, b, c, d);
    }
  const built = SHAPES.map((shape) => {
    const g = new THREE.BufferGeometry();
    const [p, uv] = skin(shape, NU, NV);
    g.setAttribute('position', p);
    g.setAttribute('uv', uv);
    g.setIndex([...deck, ...base]);
    g.computeVertexNormals();
    return g;
  });
  const g = built[0];
  g.addGroup(0, deck.length, 0);
  g.addGroup(deck.length, base.length, 1);
  g.morphAttributes.position = built.slice(1).map((x) => x.attributes.position);
  g.morphAttributes.normal = built.slice(1).map((x) => x.attributes.normal);
  return g;
}

export function finGeometry(h = 0.15, w = 0.12) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.02 * 1, h * 0.5, -w * 0.5, h * 0.95, -w * 1.05, h);
  s.bezierCurveTo(-w * 1.0, h * 0.6, -w * 0.85, h * 0.25, -w * 0.95, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 18 });
  g.translate(w / 2, 0, -0.0015);
  return g;
}

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// trace the outline a given inset from the rail, in canvas space
const trace = (x, W, H, inset) => {
  x.beginPath();
  for (const side of [1, -1])
    for (let i = 0; i <= 90; i++) {
      const k = side > 0 ? i : 90 - i;
      const s = -Math.cos((Math.PI * k) / 90);
      const px = W / 2 + side * Math.max(0, (outline(s) / (2 * WIDTH)) * W - inset);
      const py = (1 - (s * (1 - inset / H / 1) + 1) / 2) * H;
      i === 0 && side > 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
  x.closePath();
};

export function boardTextures(font) {
  const W = 512;
  const H = 2048;

  const [dc, d] = canvas(W, H);
  const g = d.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e8901d');
  g.addColorStop(0.45, '#f0b04e');
  g.addColorStop(0.75, '#e99a2c');
  g.addColorStop(1, '#d67c10');
  d.fillStyle = g;
  d.fillRect(0, 0, W, H);
  d.fillStyle = '#5aa6dc';
  d.fillRect(0, 0, W, 430);
  d.fillStyle = '#16191b';
  d.fillRect(0, 430, W, 26);
  // rubber bumper around the nose
  d.save();
  d.beginPath();
  d.rect(0, 0, W, 250);
  d.clip();
  d.strokeStyle = '#16191b';
  d.lineWidth = 84;
  trace(d, W, H, 0);
  d.stroke();
  d.restore();
  // leash plug
  d.fillStyle = '#16191b';
  d.beginPath();
  d.arc(W / 2, H - 130, 15, 0, 7);
  d.fill();

  const [bc, b] = canvas(W, H);
  b.fillStyle = '#eda33a';
  b.fillRect(0, 0, W, H);
  trace(b, W, H, 30);
  b.fillStyle = '#f3f5f3';
  b.fill();
  b.save();
  b.translate(W, 0);
  b.scale(-1, 1);
  b.fillStyle = '#15181a';
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.font = `800 190px ${font}`;
  [...'Dawaves'].forEach((ch, i) => b.fillText(ch, W / 2, 330 + i * 168));
  b.font = `800 108px ${font}`;
  b.fillText('SURF', W / 2, 1530);
  b.restore();

  // second paint job: white deck with a navy nose, navy base with white lettering
  const [d2, e] = canvas(W, H);
  e.fillStyle = '#f2f6f5';
  e.fillRect(0, 0, W, H);
  const band = (c, y, h, k) => {
    e.fillStyle = c;
    e.beginPath();
    e.moveTo(0, y);
    e.quadraticCurveTo(W / 2, y + k, W, y);
    e.lineTo(W, y + h);
    e.quadraticCurveTo(W / 2, y + h + k, 0, y + h);
    e.fill();
  };
  band('#02202f', -200, 700, 150);
  band('#21bdf3', 530, 46, 150);
  band('#ff7f2a', 606, 46, 150);
  band('#02202f', 1660, 600, -120);
  e.fillStyle = '#c9d3d2';
  e.fillRect(W / 2 - 3, 0, 6, H);
  const [b2, f] = canvas(W, H);
  f.fillStyle = '#eef4f4';
  f.fillRect(0, 0, W, H);
  trace(f, W, H, 26);
  f.fillStyle = '#063247';
  f.fill();
  f.save();
  f.translate(W, 0);
  f.scale(-1, 1);
  f.fillStyle = '#f6fafa';
  f.textAlign = 'center';
  f.textBaseline = 'middle';
  f.font = `800 190px ${font}`;
  [...'Dawaves'].forEach((ch, i) => f.fillText(ch, W / 2, 360 + i * 164));
  f.font = `800 100px ${font}`;
  f.fillText('SURF', W / 2, 1520);
  f.restore();

  // fine closed-cell foam grain
  const [nc, n] = canvas(256, 256);
  const im = n.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 118 + Math.random() * 60;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 255;
  }
  n.putImageData(im, 0, 0);
  const bump = new THREE.CanvasTexture(nc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 18);
  return { deck: tex(dc), base: tex(bc), deck2: tex(d2), base2: tex(b2), bump };
}
