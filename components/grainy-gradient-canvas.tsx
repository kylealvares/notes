'use client';

import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;

  // High-frequency hash for crisp film grain
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Smooth value noise for organic mesh warping
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return v;
  }

  vec3 sampleMesh(vec2 uv, float aspect, float t, vec2 mouse) {
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 m = vec2((mouse.x - 0.5) * aspect, mouse.y - 0.5);

    vec2 toMouse = m - p;
    float mouseDist = length(toMouse);
    vec2 cursorWarp = toMouse * exp(-mouseDist * 2.4) * 0.16;

    vec2 q = vec2(
      fbm(p * 1.35 + vec2(t, -t * 0.65)),
      fbm(p * 1.35 + vec2(-t * 0.55, t * 0.85) + 4.2)
    );
    vec2 warped = p + (q - 0.5) * 0.58 + cursorWarp;

    // Blue palette mirroring the purple reference's depth, highlights, and midtones
    vec3 baseCol   = vec3(0.024, 0.059, 0.184); // #060f2f deep navy base
    vec3 spot1Col  = vec3(0.145, 0.420, 0.945); // #256bf1 rich cobalt/royal blue
    vec3 spot2Col  = vec3(0.490, 0.840, 1.000); // #7dd6ff luminous sky/ice highlight
    vec3 spot3Col  = vec3(0.055, 0.200, 0.580); // #0e3394 deep mid-blue

    vec2 spot1 = vec2(-0.34 * aspect + sin(t * 1.05) * 0.11,  0.20 + cos(t * 0.85) * 0.09);
    vec2 spot2 = vec2( 0.36 * aspect + cos(t * 0.80) * 0.11,  0.14 + sin(t * 1.15) * 0.11);
    vec2 spot3 = vec2( 0.14 * aspect + sin(t * 0.70) * 0.13, -0.32 + cos(t * 0.95) * 0.09);

    float w1 = exp(-dot(warped - spot1, warped - spot1) * 1.85);
    float w2 = exp(-dot(warped - spot2, warped - spot2) * 1.95);
    float w3 = exp(-dot(warped - spot3, warped - spot3) * 1.75);
    float wCursor = exp(-mouseDist * mouseDist * 3.4) * 0.24;

    vec3 col = baseCol;
    col = mix(col, spot3Col, clamp(w3 * 0.85, 0.0, 1.0));
    col = mix(col, spot1Col, clamp(w1 * 0.92, 0.0, 1.0));
    col = mix(col, spot2Col, clamp((w2 * 0.78 + wCursor), 0.0, 1.0));

    return col;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    float t = u_time * 0.18;

    // 16 vertical frosted glass panes (matching panes: 16, glass: 70)
    const float panes = 16.0;
    float paneCoord = uv.x * panes;
    float paneIndex = floor(paneCoord);
    float paneFrac = fract(paneCoord);

    // Subtle refraction offset per pane so the background shifts slightly across vertical strips
    float paneShift = sin(paneIndex * 0.85 + t * 0.6) * 0.008;
    vec2 refractedUv = vec2(clamp(uv.x + paneShift, 0.0, 1.0), uv.y);

    vec3 color = sampleMesh(refractedUv, aspect, t, u_mouse);

    // Pane edge bevel / highlight line + subtle vertical column sheen
    float edgeDist = min(paneFrac, 1.0 - paneFrac);
    float edgeHighlight = 1.0 - smoothstep(0.0, 0.045, edgeDist);
    float paneTint = mix(0.93, 1.04, paneFrac);

    color *= paneTint;
    color = mix(color, vec3(0.82, 0.94, 1.0), edgeHighlight * 0.22);

    // Subtle vignette (vignette: 20)
    vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
    float vig = 1.0 - smoothstep(0.45, 1.35, length(centered));
    color *= mix(0.78, 1.0, vig);

    // Crisp film grain (grain: 8, grainSize: 1.5)
    vec2 grainCoord = floor(gl_FragCoord.xy / 1.5);
    float grain = hash(grainCoord) - 0.5;
    color += grain * 0.085;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export function GrainyGradientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse');

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetMouse.x = (e.clientX - rect.left) / rect.width;
      targetMouse.y = 1.0 - (e.clientY - rect.top) / rect.height;
    };

    const handlePointerLeave = () => {
      targetMouse.x = 0.5;
      targetMouse.y = 0.5;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.floor(canvas.clientWidth * dpr);
      const height = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      resize();
      const elapsed = prefersReducedMotion ? 0 : (now - start) / 1000;

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;

      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(mouseLoc, currentMouse.x, currentMouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full block"
    />
  );
}