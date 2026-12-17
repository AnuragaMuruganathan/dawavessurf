'use client';
import { useEffect, useRef } from 'react';
import { reduced } from '@/lib/motion';

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;uniform vec2 r;uniform float t;uniform vec3 c;
void main(){vec2 p=mod(gl_FragCoord.xy/r.y*9.,6.28318)-250.;vec2 i=p;float k=1.;float s=t*.32;
for(int n=0;n<5;n++){float q=s*(1.-3.5/float(n+1));
i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));
k+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}
k=1.17-pow(k/5.,1.4);float a=clamp(pow(abs(k),8.),0.,1.)*.34;gl_FragColor=vec4(c*a,a);}`;

/* Sunlight on a shallow sea bed, drawn at low resolution and only while visible. */
export default function Caustics({ color = [1, 1, 1] }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const pr = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const sh = gl.createShader(ty);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, 'p');
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const [ur, ut, uc] = [U('r'), U('t'), U('c')];
    gl.uniform3fv(uc, color);
    let raf = 0;
    let on = false;
    let last = 0;
    const draw = (ms) => {
      gl.uniform1f(ut, ms / 1000 + 20);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      cv.width = Math.max(2, cv.clientWidth * 0.5);
      cv.height = Math.max(2, cv.clientHeight * 0.5);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(ur, cv.width, cv.height);
      draw(last);
    };
    const loop = (ms) => {
      if (!on) return;
      raf = requestAnimationFrame(loop);
      if (ms - last < 32) return;
      last = ms;
      draw(ms);
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting && !reduced();
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={ref} className="caustics" aria-hidden="true" />;
}
