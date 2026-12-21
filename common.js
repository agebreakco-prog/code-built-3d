// Shared helpers for the Z-Axis entries (Mick Paja, 2026-12). Written with Claude (AI) assistance.
import * as THREE from './three.module.js';
export { THREE };
export const CAPTURE = new URLSearchParams(location.search).has('capture');

export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function makeRenderer(opts = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: CAPTURE, ...opts });
  r.setPixelRatio(CAPTURE ? 1 : Math.min(devicePixelRatio, 2));
  r.setSize(innerWidth, innerHeight);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  document.body.appendChild(r.domElement);
  return r;
}

// Soft round glow texture for sprites
export function glowTexture(inner = 'rgba(255,220,150,1)', outer = 'rgba(255,140,40,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)')); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Gradient sky dome driven by uniforms
export function skyDome(radius = 800) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#050a1e') }, mid: { value: new THREE.Color('#13204a') }, bot: { value: new THREE.Color('#2a2b55') },
      sunDir: { value: new THREE.Vector3(0, -0.2, -1).normalize() }, sunCol: { value: new THREE.Color('#ffb070') }, sunAmt: { value: 0 }, stars: { value: 1 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top,mid,bot,sunCol,sunDir; uniform float sunAmt,stars; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y=vP.y; vec3 c = y>0.0 ? mix(mid,top,smoothstep(0.0,0.6,y)) : mix(mid,bot,smoothstep(0.0,-0.3,y));
        float d = max(dot(vP,sunDir),0.0); c += sunCol*(pow(d,8.0)*0.6+pow(d,200.0)*2.0)*sunAmt;
        vec3 q = floor(vP*300.0); float s = step(0.997,h(q))*smoothstep(0.05,0.4,y)*stars; c += vec3(s)*0.9;
        gl_FragColor = vec4(c,1.0); }` });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
}

// Capture hook: page defines update(t) and draw(); harness calls __renderAt(t)
export function setupLoop({ renderer, scene, camera, update, overlay, duration = 60 }) {
  const out = document.createElement('canvas'); const og = out.getContext('2d');
  window.__renderAt = (t) => {
    update(t); renderer.render(scene, camera);
    const src = renderer.domElement; out.width = src.width; out.height = src.height;
    og.drawImage(src, 0, 0); if (overlay) overlay(og, t, out.width, out.height);
    return out.toDataURL('image/jpeg', 0.92);
  };
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  if (!CAPTURE) {
    const t0 = performance.now();
    const ov = document.createElement('canvas'); ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; document.body.appendChild(ov); const g = ov.getContext('2d');
    const loop = () => { const t = ((performance.now() - t0) / 1000) % duration; update(t); renderer.render(scene, camera);
      if (overlay) { ov.width = innerWidth; ov.height = innerHeight; overlay(g, t, ov.width, ov.height); } requestAnimationFrame(loop); };
    loop();
  }
  window.__ready = true;
}

export function textCard(g, text, x, y, size, alpha, opts = {}) {
  if (alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.fillStyle = opts.color || '#fff4e0';
  g.font = `${opts.weight || 300} ${size}px ${opts.font || 'Georgia, "Times New Roman", serif'}`; g.textAlign = opts.align || 'center'; g.textBaseline = 'middle';
  if (opts.spacing) g.letterSpacing = opts.spacing + 'px';
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = size * 0.4; g.fillText(text, x, y); g.restore();
}
