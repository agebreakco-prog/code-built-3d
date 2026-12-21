// STAR COURIER - a tiny-planet delivery game. Design + direction: Mick Paja. Code written with Claude (AI).
// Created by an AI system (Anthropic Claude, via Claude Code) at the direction of Mick Paja. Hero look-developed in Meshy AI (concept image + 3D sculpt), rebuilt procedurally.
import { THREE, CAPTURE, rng, clamp, smooth, lerp, makeRenderer, glowTexture, skyDome, textCard } from './common.js';

const R = rng(11);
const PR = 16;                       // planet radius
const DAY = 150;                     // seconds until night
const HOMES = 8;
const renderer = makeRenderer(); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 3000);
const sky = skyDome(1500); scene.add(sky); const SU = sky.material.uniforms;
SU.top.value.set('#7fb6e8'); SU.mid.value.set('#bfe3f5'); SU.bot.value.set('#e8d9f0'); SU.stars.value = 0;
const hemi = new THREE.HemisphereLight('#dff1ff', '#6a5a7a', 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); sun.shadow.bias = -0.0008; scene.add(sun); scene.add(sun.target);
const glowT = glowTexture('rgba(255,236,170,1)', 'rgba(255,190,80,0)');

// ---------- planet ----------
function noise3(x, y, z) { return Math.sin(x * 1.7 + y * 0.3) * Math.cos(y * 1.3 - z * 0.8) * 0.5 + Math.sin(z * 2.1 + x * 0.7) * 0.3 + Math.sin((x + y + z) * 3.3) * 0.12; }
const pg = new THREE.IcosahedronGeometry(PR, 24); const pp = pg.attributes.position; const cols = [];
const cGrass = new THREE.Color('#8fd18a'), cGrass2 = new THREE.Color('#b9e39a'), cSand = new THREE.Color('#f2dfae'), cRock = new THREE.Color('#b8a9c9'), cSnow = new THREE.Color('#ffffff');
const v = new THREE.Vector3();
for (let i = 0; i < pp.count; i++) {
  v.fromBufferAttribute(pp, i).normalize(); const n = noise3(v.x * 2.2, v.y * 2.2, v.z * 2.2);
  const h = n < -0.42 ? -0.9 : n * 0.9; v.multiplyScalar(PR + h); pp.setXYZ(i, v.x, v.y, v.z);
  const c = h < -0.5 ? cSand : h > 0.55 ? cRock : cGrass.clone().lerp(cGrass2, clamp(n * 2 + 0.5, 0, 1));
  const polar = Math.abs(v.y) / PR; const cc = polar > 0.9 ? cSnow : c; cols.push(cc.r, cc.g, cc.b);
}
pg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); pg.computeVertexNormals();
const planet = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })); planet.receiveShadow = true; scene.add(planet);
const sea = new THREE.Mesh(new THREE.IcosahedronGeometry(PR - 0.35, 12), new THREE.MeshStandardMaterial({ color: '#5aaee8', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true })); sea.receiveShadow = true; scene.add(sea);
const ray = new THREE.Raycaster();
function groundH(dir) { ray.set(dir.clone().multiplyScalar(PR + 10), dir.clone().negate()); const hit = ray.intersectObject(planet)[0]; return hit ? hit.distance : 10; }
function surfR(dir) { return Math.max(PR + 10 - groundH(dir), PR - 0.35); }
function isWater(dir) { return PR + 10 - groundH(dir) < PR - 0.4; }
function placeOn(obj, dir, lift = 0) { const r = PR + 10 - groundH(dir); obj.position.copy(dir).multiplyScalar(r + lift); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
function randDir() { const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u); return new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)); }
function landDir(minDot = -2, avoid = []) { for (let k = 0; k < 200; k++) { const d = randDir(); if (isWater(d) || Math.abs(d.y) > 0.88) continue; if (avoid.some(a => a.dot(d) > minDot)) continue; return d; } return randDir(); }

// ---------- houses ----------
const houses = []; const used = [];
const wallCols = ['#fff3e6', '#ffe1e8', '#e4f1ff', '#fff7c9', '#e9ffe9', '#f3e6ff', '#ffeede', '#e0fbff'];
const roofCols = ['#e57f7f', '#7fa8e5', '#e5b27f', '#9a7fe5', '#6fc4a0', '#e57fbf', '#d9785a', '#5a8fd9'];
for (let i = 0; i < HOMES; i++) {
  const d = landDir(0.93, used); used.push(d);
  const g = new THREE.Group(); placeOn(g, d, -0.05); g.rotateY(R() * Math.PI * 2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.6), new THREE.MeshStandardMaterial({ color: wallCols[i], roughness: 0.8, flatShading: true })); body.position.y = 0.7; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.1, 4), new THREE.MeshStandardMaterial({ color: roofCols[i], roughness: 0.7, flatShading: true })); roof.position.y = 1.95; roof.rotation.y = Math.PI / 4; roof.scale.set(1.05, 1, 0.95); roof.castShadow = true; g.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6, 0.25), new THREE.MeshStandardMaterial({ color: '#9b8a99', flatShading: true })); chim.position.set(0.45, 2.1, 0.2); g.add(chim);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.05), new THREE.MeshStandardMaterial({ color: '#8a6a55' })); door.position.set(0, 0.35, 0.81); g.add(door);
  const winM = new THREE.MeshStandardMaterial({ color: '#4a5a78', emissive: '#ffcf6a', emissiveIntensity: 0 });
  for (const x of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.05), winM); w.position.set(x, 0.85, 0.81); g.add(w); }
  const lamp = new THREE.PointLight('#ffc970', 0, 7, 1.5); lamp.position.set(0, 1.0, 1.4); g.add(lamp);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 0.9, 0.9); glow.scale.setScalar(2.6); g.add(glow);
  scene.add(g); houses.push({ g, dir: d, winM, lamp, glow, lit: false, door: g.localToWorld(new THREE.Vector3(0, 0, 1.4)).normalize() });
}
// beacon over the target house
const beacon = new THREE.Group();
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: '#ffe680', emissive: '#ffb830', emissiveIntensity: 1.4, flatShading: true })); beacon.add(gem);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.5, 6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = -3; beacon.add(beam);
scene.add(beacon);

// ---------- trees, rocks, flowers ----------
const treeLeaf = ['#5fbf7a', '#7fd17f', '#4fae86', '#a6d96a'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
const trunkM = new THREE.MeshStandardMaterial({ color: '#9b6f55', flatShading: true });
for (let i = 0; i < 70; i++) {
  const d = landDir(0.995, used); const t = new THREE.Group(); placeOn(t, d, -0.1);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 6), trunkM); tr.position.y = 0.35; tr.castShadow = true; t.add(tr);
  const round = R() < 0.4; const s = 0.7 + R() * 0.6;
  if (round) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 * s, 0), treeLeaf[(R() * 4) | 0]); b.position.y = 0.7 + 0.5 * s; b.castShadow = true; t.add(b); }
  else for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((0.7 - k * 0.17) * s, 0.8 * s, 7), treeLeaf[(R() * 4) | 0]); c.position.y = 0.6 + k * 0.42 * s; c.castShadow = true; t.add(c); }
  scene.add(t);
}
const rockM = new THREE.MeshStandardMaterial({ color: '#c3b6d6', flatShading: true, roughness: 1 });
for (let i = 0; i < 30; i++) { const d = landDir(); const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + R() * 0.35, 0), rockM); placeOn(r, d, 0); r.rotation.x += R(); r.castShadow = true; scene.add(r); }
const flowerCols = ['#ff9ec7', '#fff38a', '#ffffff', '#c7a6ff', '#ffb38a'];
const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 500); const o3 = new THREE.Object3D(); const fc = new THREE.Color();
for (let i = 0; i < 500; i++) { const d = landDir(); placeOn(o3, d, 0.05); o3.updateMatrix(); fl.setMatrixAt(i, o3.matrix); fl.setColorAt(i, fc.set(flowerCols[(R() * 5) | 0])); }
scene.add(fl);
// clouds orbiting the planet
const clouds = new THREE.Group(); scene.add(clouds); const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
for (let i = 0; i < 14; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + R() * 0.6, 0), cloudM); p.position.set(k * 0.8 - 1.2, R() * 0.3, R() * 0.5); c.add(p); } placeOn(c, randDir(), 0); c.position.setLength(PR + 7 + R() * 2); c.castShadow = true; clouds.add(c); }

// ---------- falling stars + gloom ----------
const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.48; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); starGeo.center();
const starMat = new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb000', emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.2 });
const stars = [];
function spawnStar(t) { const d = landDir(); const m = new THREE.Mesh(starGeo, starMat); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.2); m.add(glow);
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.22, 4, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(trail);
  scene.add(m); stars.push({ m, trail, dir: d, born: t, land: t + 2.2, r: PR + 10 - groundH(d) + 0.9, side: randDir().cross(d).normalize() }); }
const glooms = [];
const gloomM = new THREE.MeshStandardMaterial({ color: '#3a2f5a', roughness: 0.9, flatShading: true, emissive: '#1a1030' });
for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), gloomM); body.castShadow = true; g.add(body);
  for (const x of [-0.18, 0.18]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#c8b8ff' })); e.position.set(x, 0.12, 0.47); g.add(e); }
  scene.add(g); glooms.push({ g, axis: randDir(), ph: R() * 6, sp: 0.12 + R() * 0.05, dir: new THREE.Vector3() }); }

// ---------- player ----------
const player = new THREE.Group(); scene.add(player);
const body = new THREE.Group(); player.add(body);
// Hero: look-developed in Meshy (AI concept image -> AI 3D sculpt, see process/), rebuilt here as light procedural geometry for the web.
function buildHero() {
  const coat = new THREE.MeshStandardMaterial({ color: '#86d3c4', roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: '#f7d9c4', roughness: 0.7 });
  const cream = new THREE.MeshStandardMaterial({ color: '#f3e6c8', roughness: 0.8 });
  const boot = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2030', roughness: 0.3 });
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; body.add(m); return m; };
  // puffer coat: stacked squashed spheres read as quilted bands
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.36 - i * 0.025, 18, 12), coat, 0, 0.34 + i * 0.15, 0, 1, 0.55, 0.92);
  add(new THREE.SphereGeometry(0.5, 24, 18), coat, 0, 1.12, 0, 1, 0.95, 0.95);           // hood
  add(new THREE.SphereGeometry(0.36, 24, 18), skin, 0, 1.1, 0.16, 1, 0.92, 0.7);          // face
  for (const x of [-0.13, 0.13]) { add(new THREE.SphereGeometry(0.085, 14, 10), dark, x, 1.1, 0.4, 1, 1.15, 0.6); add(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), x + 0.025, 1.14, 0.45); }
  add(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#f0b8a8' }), 0, 1.02, 0.44);
  for (const x of [-0.36, 0.36]) { add(new THREE.CapsuleGeometry(0.11, 0.22, 4, 10), coat, x, 0.62, 0, 1, 1, 1).rotation.z = x > 0 ? 0.35 : -0.35; add(new THREE.SphereGeometry(0.08, 10, 8), skin, x * 1.15, 0.42, 0.02); }
  for (const x of [-0.13, 0.13]) add(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 12), boot, x, 0.1, 0.02);
  add(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), dark, 0, 1.68, 0);
  const st = add(starGeo, new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffc040', emissiveIntensity: 1.2 }), 0, 1.86, 0, 0.42, 0.42, 0.42);
  const bag = add(new THREE.BoxGeometry(0.34, 0.26, 0.14), cream, 0.22, 0.42, 0.3); bag.rotation.z = -0.1;
  add(new THREE.TorusGeometry(0.42, 0.025, 6, 24, Math.PI * 0.9), cream, 0.02, 0.72, 0.18).rotation.set(0.25, 0, 0.9);
  // face is built on +z, which the player matrix aligns with the walking direction
}
setTimeout(() => { buildHero(); ready(); }, 0);
const carried = new THREE.Mesh(starGeo, starMat); carried.scale.setScalar(0.7); carried.position.y = 2.0; carried.visible = false; player.add(carried);
const carryLight = new THREE.PointLight('#ffd27a', 0, 6, 1.4); carryLight.position.y = 2; player.add(carryLight);

window.__S = null; const S = { pos: new THREE.Vector3(), fwd: new THREE.Vector3(), h: 0, vh: 0, carrying: false, lit: 0, target: 0, t: 0, msg: '', msgT: -9, over: false, started: CAPTURE, nextStar: 1, stepT: 0 };
window.__dbg = () => ({ t: S.t, pos: S.pos.toArray().map(v => +v.toFixed(3)), fwd: S.fwd.toArray().map(v => +v.toFixed(3)), stars: stars.length, carrying: S.carrying, lit: S.lit, ctl: autopilot() });
function resetGame() {
  S.pos.copy(houses[0].door).normalize(); S.fwd.set(0, 1, 0).projectOnPlane(S.pos).normalize(); if (S.fwd.lengthSq() < 0.1) S.fwd.set(1, 0, 0).projectOnPlane(S.pos).normalize();
  S.h = 0; S.vh = 0; S.carrying = false; S.lit = 0; S.t = 0; S.over = false; S.nextStar = 1;
  houses.forEach(h => { h.lit = false; }); stars.forEach(s => { scene.remove(s.m); scene.remove(s.trail); }); stars.length = 0;
  S.target = 3; for (let i = 0; i < 3; i++) spawnStar(-2 + i * 0.4);
}

// ---------- input ----------
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (!S.started || S.over) { S.started = true; if (S.over) resetGame(); S.over = false; audio(); } });
addEventListener('keyup', e => keys[e.code] = false);
if ('ontouchstart' in window) { document.getElementById('touch').style.display = 'block'; for (const [id, k] of [['tl', 'ArrowLeft'], ['tr', 'ArrowRight'], ['tj', 'Space'], ['tf', 'ArrowUp']]) { const el = document.getElementById(id); el.addEventListener('touchstart', e => { e.preventDefault(); keys[k] = true; if (!S.started || S.over) { S.started = true; if (S.over) resetGame(); S.over = false; audio(); } }); el.addEventListener('touchend', e => { e.preventDefault(); keys[k] = false; }); } }
addEventListener('pointerdown', () => { if (!S.started) { S.started = true; audio(); } });

// ---------- audio (WebAudio synth) ----------
let AC = null, master = null;
function audio() { if (AC || CAPTURE) return; AC = new AudioContext(); master = AC.createGain(); master.gain.value = 0.35; master.connect(AC.destination); music(); }
function tone(f, t0, d, type = 'sine', g = 0.2) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g, t0 + 0.01); a.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(a); a.connect(master); o.start(t0); o.stop(t0 + d + 0.05); }
function sfx(kind) { if (!AC) return; const t = AC.currentTime; if (kind === 'pick') [880, 1320, 1760].forEach((f, i) => tone(f, t + i * 0.06, 0.3, 'triangle', 0.15)); if (kind === 'deliver') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.08, 0.6, 'sine', 0.2)); if (kind === 'jump') tone(440, t, 0.15, 'square', 0.04); if (kind === 'drop') [400, 300, 200].forEach((f, i) => tone(f, t + i * 0.08, 0.25, 'sawtooth', 0.06)); }
function music() { const sc = [0, 2, 4, 7, 9, 12, 14, 16]; let i = 0; const r = rng(5); setInterval(() => { if (!AC) return; const t = AC.currentTime; const n = sc[(r() * sc.length) | 0]; tone(392 * Math.pow(2, n / 12), t, 1.2, 'sine', 0.05); if (i % 4 === 0) tone(98 * Math.pow(2, [0, 5, 7, 3][(i / 4 | 0) % 4] / 12), t, 2.2, 'triangle', 0.06); i++; }, 450); }

// ---------- autopilot (used to record the gameplay video) ----------
function autopilot() {
  const goal = S.carrying ? houses[S.target].door : (stars.filter(s => S.t > s.land).sort((a, b) => b.dir.dot(S.pos) - a.dir.dot(S.pos))[0] || { dir: houses[S.target].door }).dir;
  const toG = goal.clone().projectOnPlane(S.pos).normalize(); const side = S.fwd.clone().cross(S.pos).normalize();
  const turn = -toG.dot(side); const ahead = toG.dot(S.fwd);
  const nearGloom = glooms.some(g => g.dir.dot(S.pos) > 0.985);
  return { turn: clamp(turn * 3, -1, 1), go: ahead > -0.3 ? 1 : 0.3, jump: nearGloom || (Math.sin(S.t * 0.9) > 0.995) };
}

// ---------- simulation ----------
const UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
function step(dt) {
  if (!S.started || S.over) return;
  S.t += dt;
  const ctl = CAPTURE ? autopilot() : { turn: (keys.ArrowLeft || keys.KeyA ? 1 : 0) - (keys.ArrowRight || keys.KeyD ? 1 : 0), go: (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 0.6 : 0), jump: keys.Space };
  const turn = ctl.turn;
  S.fwd.applyAxisAngle(S.pos, turn * 2.6 * dt).projectOnPlane(S.pos).normalize();
  const speed = 4.2 * ctl.go;
  if (speed) { const np = S.pos.clone().addScaledVector(S.fwd, speed * dt / PR).normalize(); const wade = isWater(np) && S.h < 0.3; if (wade) np.copy(S.pos).addScaledVector(S.fwd, speed * 0.45 * dt / PR).normalize(); { const axis = S.pos.clone().cross(np).normalize(); const ang = S.pos.angleTo(np); if (ang > 0) { S.fwd.applyAxisAngle(axis, ang); } S.pos.copy(np); S.fwd.projectOnPlane(S.pos).normalize(); } }
  if (ctl.jump && S.h <= 0.001) { S.vh = 6.5; sfx('jump'); }
  S.vh -= 18 * dt; S.h = Math.max(0, S.h + S.vh * dt); if (S.h === 0) S.vh = 0;
  // stars
  if (S.t > S.nextStar && stars.length < 4) { spawnStar(S.t); S.nextStar = S.t + 7; }
  for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i]; if (S.t > s.land && !S.carrying && s.dir.dot(S.pos) > 0.9965 - (S.h > 0 ? 0.002 : 0)) { scene.remove(s.m); scene.remove(s.trail); stars.splice(i, 1); S.carrying = true; sfx('pick'); flash('Star caught! Bring it to the glowing house'); } }
  // delivery
  const tgt = houses[S.target];
  if (S.carrying && tgt.door.dot(S.pos) > 0.996) { S.carrying = false; tgt.lit = true; S.lit++; sfx('deliver'); flash(S.lit === HOMES ? 'Every home is glowing!' : `Home ${S.lit} of ${HOMES} lit`);
    const left = houses.map((h, i) => i).filter(i => !houses[i].lit); if (!left.length) { S.over = true; S.win = true; S.winT = S.t; } else S.target = left.sort((a, b) => houses[b].dir.dot(S.pos) - houses[a].dir.dot(S.pos))[Math.min(1, left.length - 1)]; }
  // gloom (positions advanced in sim time)
  glooms.forEach(g => { g.dir.copy(g.axis.clone().cross(new THREE.Vector3(0, 1, 0.3)).normalize().applyAxisAngle(g.axis, S.t * g.sp + g.ph)); });
  glooms.forEach(g => { if (g.dir.dot(S.pos) > 0.9975 && S.h < 0.6 && S.carrying) { S.carrying = false; sfx('drop'); flash('A Gloom snuffed your star!'); spawnStar(S.t); } });
  if (S.t > DAY) { S.over = true; S.win = false; }
}
function flash(m) { S.msg = m; S.msgT = S.t; }

// ---------- visuals per frame ----------
const tmpv = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0);
const cN = new THREE.Color();
function visuals(time, dt) {
  const tday = S.t / DAY; const night = smooth(0.55, 1.0, tday);
  // player transform
  const r = surfR(S.pos) + S.h; player.position.copy(S.pos).multiplyScalar(r);
  m4.lookAt(new THREE.Vector3(), S.fwd.clone().negate(), S.pos); player.quaternion.setFromRotationMatrix(m4);
  body.position.y = Math.abs(Math.sin(S.t * 9)) * 0.06 * (S.h === 0 ? 1 : 0); body.rotation.z = Math.sin(S.t * 9) * 0.05;
  carried.visible = S.carrying; carried.rotation.y += dt * 3; carryLight.intensity = S.carrying ? 2.5 + night * 6 : 0;
  // camera
  const back = S.fwd.clone().multiplyScalar(-6.2).addScaledVector(S.pos, 3.9); camPos.lerp(player.position.clone().add(back), 1 - Math.exp(-dt * 4));
  camera.position.copy(camPos); camUp.lerp(S.pos, 1 - Math.exp(-dt * 5)).normalize(); camera.up.copy(camUp); camLook.copy(player.position).addScaledVector(S.fwd, 2.5).addScaledVector(S.pos, 0.8); camera.lookAt(camLook);
  // sun + sky: sun stays roughly behind camera early, slides toward the horizon as night falls
  const sunDir = S.pos.clone().multiplyScalar(lerp(1.0, -0.2, tday)).addScaledVector(S.fwd, -0.6).add(new THREE.Vector3(0.3, 0.2, 0.1)).normalize();
  sun.position.copy(sunDir).multiplyScalar(60); sun.target.position.set(0, 0, 0); sun.intensity = lerp(2.4, 0.15, night);
  SU.top.value.set('#7fb6e8').lerp(cN.set('#0b1238'), night); SU.mid.value.set('#bfe3f5').lerp(cN.set('#5a3d78'), night); SU.bot.value.set('#e8d9f0').lerp(cN.set('#e08a8a'), night); SU.stars.value = night;
  SU.sunDir.value.copy(sunDir); SU.sunAmt.value = 0.4 + night * 0.8; hemi.intensity = lerp(1.0, 0.25, night);
  // houses
  houses.forEach((h, i) => { const on = h.lit ? 1 : 0; h.winM.emissiveIntensity = on * (1.2 + night * 1.5); h.lamp.intensity = on * (1 + night * 5); h.glow.material.opacity = on * (0.3 + night * 0.6); });
  const th = houses[S.target]; beacon.visible = !S.over; beacon.position.copy(th.dir).multiplyScalar(surfR(th.dir) + 3.4 + Math.sin(time * 2) * 0.2); beacon.quaternion.setFromUnitVectors(UP, th.dir); gem.rotation.y = time * 1.5; beam.material.opacity = S.carrying ? 0.45 : 0.18;
  // stars
  stars.forEach(s => { const k = clamp((S.t - s.born) / (s.land - s.born), 0, 1); const p = s.dir.clone().multiplyScalar(s.r + (1 - k) * 30).addScaledVector(s.side, (1 - k) * 18); s.m.position.copy(p); s.m.rotation.y = time * 2; s.m.quaternion.setFromUnitVectors(UP, s.dir).multiply(q.setFromAxisAngle(UP, time * 2));
    s.m.position.addScaledVector(s.dir, Math.sin(time * 3) * 0.1 * k); s.trail.visible = k < 1; if (k < 1) { const dirv = s.dir.clone().multiplyScalar(30).addScaledVector(s.side, 18).normalize(); s.trail.position.copy(p).addScaledVector(dirv, 2); s.trail.quaternion.setFromUnitVectors(UP, dirv); } });
  // glooms wander on great circles
  glooms.forEach((g, i) => { const a = S.t * g.sp + g.ph; const base = new THREE.Vector3(1, 0, 0).applyAxisAngle(g.axis, 0); g.dir.copy(g.axis.clone().cross(new THREE.Vector3(0, 1, 0.3)).normalize().applyAxisAngle(g.axis, a)); g.g.position.copy(g.dir).multiplyScalar(surfR(g.dir) + 0.55 + Math.abs(Math.sin(time * 4 + i)) * 0.3); g.g.quaternion.setFromUnitVectors(UP, g.dir); g.g.rotateY(-a * 3); });
  clouds.rotation.y = time * 0.02; clouds.rotation.x = time * 0.007;
}

function hud(g, W, H) {
  const s = Math.min(W / 1280, H / 720) * 1.0; g.save();
  if (!S.started) {
    g.fillStyle = 'rgba(10,14,40,0.45)'; g.fillRect(0, 0, W, H);
    textCard(g, 'STAR COURIER', W / 2, H * 0.36, 72 * s, 1, { weight: 800, font: 'system-ui, Segoe UI, Arial', spacing: 6 });
    textCard(g, 'Catch falling stars. Light every home on the tiny planet before night.', W / 2, H * 0.36 + 70 * s, 22 * s, 1, { font: 'system-ui, Arial' });
    textCard(g, 'Arrows / WASD to walk  -  Space to jump over the Glooms  -  press any key', W / 2, H * 0.36 + 110 * s, 18 * s, 0.85, { font: 'system-ui, Arial' });
    g.restore(); return;
  }
  // panel
  g.fillStyle = 'rgba(20,24,60,0.45)'; g.beginPath(); g.roundRect(18 * s, 18 * s, 300 * s, 86 * s, 14 * s); g.fill();
  textCard(g, `Homes lit  ${S.lit} / ${HOMES}`, 36 * s, 44 * s, 24 * s, 1, { align: 'left', weight: 700, font: 'system-ui, Arial' });
  const left = Math.max(0, DAY - S.t); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(36 * s, 72 * s, 260 * s, 12 * s); g.fillStyle = left < 30 ? '#ff9a8a' : '#ffe27a'; g.fillRect(36 * s, 72 * s, 260 * s * left / DAY, 12 * s);
  textCard(g, S.carrying ? 'Carrying a star' : 'Find a fallen star', W - 30 * s, 44 * s, 20 * s, 0.95, { align: 'right', font: 'system-ui, Arial' });
  // pointer to the current goal (star or glowing house)
  const goal = S.carrying ? houses[S.target].dir : (stars.filter(st => S.t > st.land).sort((a, b) => b.dir.dot(S.pos) - a.dir.dot(S.pos))[0] || {}).dir;
  if (goal && !S.over) { const wp = goal.clone().multiplyScalar(surfR(goal) + 1).project(camera); let x = (wp.x * 0.5 + 0.5) * W, y = (-wp.y * 0.5 + 0.5) * H; const behind = wp.z > 1;
    const on = !behind && x > 40 && x < W - 40 && y > 40 && y < H - 40;
    if (!on) { let dx = x - W / 2, dy = y - H / 2; if (behind) { dx = -dx; dy = -dy; } const k = Math.min((W / 2 - 50) / Math.abs(dx || 1), (H / 2 - 50) / Math.abs(dy || 1)); x = W / 2 + dx * k; y = H / 2 + dy * k; }
    g.save(); g.translate(x, on ? y - 34 * s : y); g.rotate(on ? Math.PI / 2 : Math.atan2(y - H / 2, x - W / 2)); g.fillStyle = S.carrying ? '#ffd56a' : '#fff6c8'; g.globalAlpha = 0.85 + 0.15 * Math.sin(S.t * 6);
    g.beginPath(); g.moveTo(16 * s, 0); g.lineTo(-10 * s, -11 * s); g.lineTo(-10 * s, 11 * s); g.closePath(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.fill(); g.restore(); }
  const ma = 1 - smooth(2, 3, S.t - S.msgT); if (S.msg) textCard(g, S.msg, W / 2, H * 0.2, 30 * s, ma, { weight: 700, font: 'system-ui, Arial' });
  if (S.over) { g.fillStyle = 'rgba(10,14,40,0.4)'; g.fillRect(0, 0, W, H); textCard(g, S.win ? 'The planet is glowing!' : `Night fell - ${S.lit} of ${HOMES} homes lit`, W / 2, H * 0.42, 52 * s, 1, { weight: 800, font: 'system-ui, Arial' }); textCard(g, 'press any key to play again', W / 2, H * 0.42 + 54 * s, 20 * s, 0.9, { font: 'system-ui, Arial' }); }
  g.restore();
}

// title + end cards for the recorded trailer (capture mode only)
let winAt = -1;
function capCards(g, vt, W, H) {
  const s = H / 720; const a = 1 - smooth(3, 4.2, vt);
  if (a > 0) { g.fillStyle = `rgba(12,16,44,${0.55 * a})`; g.fillRect(0, 0, W, H); textCard(g, 'STAR COURIER', W / 2, H * 0.4, 76 * s, a, { weight: 800, font: 'system-ui, Arial', spacing: 6 }); textCard(g, 'a tiny-planet delivery game  -  gameplay at 1.6x speed', W / 2, H * 0.4 + 66 * s, 22 * s, a, { font: 'system-ui, Arial' }); textCard(g, 'by Mick Paja', W / 2, H * 0.4 + 100 * s, 18 * s, a * 0.85, { font: 'system-ui, Arial' }); }
  if (S.over && winAt < 0) winAt = S.win ? 3.5 + S.winT / 1.6 : vt;
  if (winAt > 0) { const b = smooth(winAt + 3, winAt + 4, vt); if (b > 0) { g.fillStyle = `rgba(12,16,44,${0.97 * b})`; g.fillRect(0, 0, W, H); textCard(g, 'STAR COURIER', W / 2, H * 0.38, 64 * s, b, { weight: 800, font: 'system-ui, Arial', spacing: 6 }); textCard(g, 'Play it free in your browser (keyboard or touch)', W / 2, H * 0.38 + 60 * s, 22 * s, b, { font: 'system-ui, Arial' }); textCard(g, 'Created by AI (Anthropic Claude) in code  -  hero designed with Meshy AI', W / 2, H * 0.38 + 96 * s, 18 * s, b * 0.85, { font: 'system-ui, Arial' }); } }
}

// ---------- loops ----------
let readyCount = 0; function ready() { if (++readyCount < 1) return; resetGame(); visuals(0, 0.016); camPos.copy(player.position).addScaledVector(S.pos, 5).addScaledVector(S.fwd, -7.5); start(); }
function start() {
  const ov = document.createElement('canvas'); const og = ov.getContext('2d');
  if (CAPTURE) {
    let simT = 0, lastV = 0; const out = document.createElement('canvas'); const g = out.getContext('2d');
    window.__renderAt = (vt) => { const t = Math.max(0, vt - 3.5) * 1.6; while (simT < t) { step(1 / 60); simT += 1 / 60; } visuals(t, Math.max(1 / 60, t - lastV)); lastV = t; renderer.render(scene, camera); out.width = renderer.domElement.width; out.height = renderer.domElement.height; g.drawImage(renderer.domElement, 0, 0); hud(g, out.width, out.height); capCards(g, vt, out.width, out.height); return out.toDataURL('image/jpeg', 0.92); };
    window.__ready = true; return;
  }
  ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; document.body.appendChild(ov);
  let last = performance.now(), acc = 0;
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; while (acc > 1 / 60) { step(1 / 60); acc -= 1 / 60; } visuals(now / 1000, dt); renderer.render(scene, camera); ov.width = innerWidth; ov.height = innerHeight; hud(og, ov.width, ov.height); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
}
