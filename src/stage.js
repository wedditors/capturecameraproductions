import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import wave from './waveform.json';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const outCubic = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const CYC = new THREE.Color(0xdfe3e2).convertLinearToSRGB(); // shaders below work in display space
const RED = 0xf80000;
const CLIP_W = 1.6;
const CLIP_H = 0.9;
const FLOOR = -0.95;
const LENGTH = 15; // timeline length in world units
const REEL_ASPECT = 1920 / 806;
const SCREEN_Y = 1.4;

// Scroll chapters, as fractions of the pinned section.
const T = { lift: [0.02, 0.1], build: [0.06, 0.36], play: [0.36, 0.63], gather: [0.63, 0.8], grow: [0.76, 0.93] };

// The opening ribbon: clips bent around a slow spiral, like film coming off a reel.
const WIDE = { radius: 5, scale: 1.55, gap: 0.14, start: 1.62, pitch: 2.1, lift: 0.75, x: 0.1, y: 2.2, z: 0.3, tilt: -0.07 };
const TALL = { radius: 2.7, scale: 0.98, gap: 0.09, start: 0.9, pitch: 1.35, lift: 0, x: 0, y: 2.5, z: 0, tilt: -0.06 };

// The strongest stills, in the order they come off the reel.
const REEL = ['JzofaBXv6Ug', 'FE_sxDPWt1g', 'U1UMn5SKw34', 'B3PVfGK5rmg', 'DK1AD4t8UdE', 'GOAVtxewMLM', 'gek0TH6VbQA', 'Pl7bJyDanjo', 'qjzQjqfGOC8', 'Lc6otfdAFDY', 'jMM987WsTtw', 'opje4LjHc-0', 'fm1kPY5DofI', '39hZOX_gBDY', 'l7MNiGOkHeQ', 'VbnVVyL8d-c', 'WtRl3pUBCJM', 'RS-s2aTiQfI', '-hkyi_c4MpY', 'B5rj7INHi1c', 'b88akCOruZ0', 'ndAJff7S1Bs'];

// Clips on the timeline: [track, start, length].
const TRACKS = [
  [[0, 1.5], [1.54, 1.0], [2.58, 1.6], [4.22, 0.8], [5.06, 1.4], [6.5, 1.6], [8.14, 0.9], [9.08, 1.5], [10.62, 1.1], [11.76, 1.6], [13.4, 1.6]],
  [[0.7, 1.2], [2.9, 1.3], [5.3, 1.6], [7.6, 1.0], [9.6, 1.5], [12.3, 1.4]],
  [[1.6, 1.0], [4.4, 1.2], [6.9, 1.3], [10.4, 1.2], [13.0, 1.2]],
];
const CLIPS = TRACKS.flatMap((t, track) => t.map(([start, len]) => ({ track, len, x: start + len / 2 - LENGTH / 2 })));

// A clip is a thin sheet with rounded corners. It is sized, trimmed and bent here,
// so corners stay round at any length and the ribbon stays smooth.
const clipGLSL = /* glsl */ `
  attribute vec2 aCorner; attribute vec2 aRound; attribute float aDepth;
  uniform vec2 uSize; uniform float uBend; uniform float uShear;
  vec3 clipFlat() { return vec3(aCorner * (uSize * 0.5 - 0.055) + aRound * 0.055, aDepth * 0.022); }
  vec3 clipBend(vec3 p) {
    float y = p.y + p.x * uShear;
    if (uBend < 0.0005) return vec3(p.x, y, p.z);
    float r = 1.0 / uBend, a = p.x * uBend;
    return vec3((r + p.z) * sin(a), y, (r + p.z) * cos(a) - r);
  }`;

const clipVertex = /* glsl */ `
  ${clipGLSL}
  attribute vec3 aNormal;
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW; varying float vEdge;
  void main() {
    vec3 p = clipFlat();
    vUv = p.xy / uSize + 0.5;
    vEdge = 1.0 - abs(aNormal.z);
    float a = p.x * uBend;
    vec3 n = vec3(aNormal.x * cos(a) + aNormal.z * sin(a), aNormal.y, aNormal.z * cos(a) - aNormal.x * sin(a));
    vec4 w = modelMatrix * vec4(clipBend(p), 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

// On the timeline footage first goes flat, the way a camera records it.
// Everything left of uPlay has been graded.
const clipFragment = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uCrop; uniform float uPlay; uniform float uFlat; uniform float uSoft; uniform vec3 uBg;
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW; varying float vEdge;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(vWorld - cameraPosition);
    float far = smoothstep(9.0, 21.0, distance(vWorld, cameraPosition));
    vec2 uv = vUv;
    if (!gl_FrontFacing) { uv.x = 1.0 - uv.x; }
    vec3 c = texture2D(uMap, 0.5 + (uv - 0.5) * uCrop, far * 3.2 * uSoft).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 flatLook = mix(vec3(l), c, 0.62) * 0.74 + vec3(0.15, 0.157, 0.16);
    c = mix(c, flatLook, uFlat * smoothstep(uPlay - 0.015, uPlay + 0.015, vWorld.x));
    // One soft studio light overhead, rolling across the curve
    vec3 r = reflect(v, n);
    float light = smoothstep(0.1, 0.55, r.y) * smoothstep(0.95, 0.55, r.y) * smoothstep(0.9, 0.1, abs(r.x + 0.25));
    float rim = pow(1.0 - abs(dot(v, n)), 3.0);
    c += light * 0.13;
    c = mix(c, vec3(1.0), rim * 0.28);
    c = mix(c, vec3(0.62, 0.65, 0.65) + 0.36 * max(0.0, n.y), smoothstep(0.4, 0.6, vEdge));
    c = mix(c, uBg, far * mix(0.22, 0.62, uSoft));
    gl_FragColor = vec4(c, 1.0);
  }`;

const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const screenFragment = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uCrop; varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(uMap, 0.5 + (vUv - 0.5) * uCrop).rgb, 1.0); }`;

// The studio cove: brighter where the light lands, falling away to the corners.
const coveVertex = /* glsl */ `varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const coveFragment = /* glsl */ `
  uniform vec3 uBg; varying vec2 vP;
  void main() {
    float d = length((vP - vec2(0.15, 0.35)) * vec2(0.75, 0.9));
    gl_FragColor = vec4(uBg * mix(1.09, 0.93, smoothstep(0.0, 1.5, d)), 1.0);
  }`;

function clipGeometry() {
  // Columns from left to right: a rounded corner, the straight run, a rounded corner.
  const cols = [];
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; cols.push([-1, -Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i < 18; i++) cols.push([-1 + (i / 18) * 2, 0, 1]);
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; cols.push([1, Math.sin(a), Math.cos(a)]); }
  const corner = [], round = [], depth = [], normal = [], index = [];
  const vert = (c, s, z, n) => { corner.push(c[0], s); round.push(c[1], s * c[2]); depth.push(z); normal.push(...n); return depth.length - 1; };
  const quad = (a, b, c, d) => index.push(a, b, c, c, b, d);
  for (const z of [1, -1]) for (let i = 0; i < cols.length - 1; i++) {
    const n = [0, 0, z], [l, r] = z > 0 ? [cols[i], cols[i + 1]] : [cols[i + 1], cols[i]];
    quad(vert(l, -1, z, n), vert(r, -1, z, n), vert(l, 1, z, n), vert(r, 1, z, n));
  }
  for (const s of [1, -1]) for (let i = 0; i < cols.length - 1; i++) {
    const [l, r] = s > 0 ? [cols[i], cols[i + 1]] : [cols[i + 1], cols[i]];
    const nl = [l[1], s * l[2], 0], nr = [r[1], s * r[2], 0];
    quad(vert(l, s, 1, nl), vert(r, s, 1, nr), vert(l, s, -1, nl), vert(r, s, -1, nr));
  }
  for (const e of [cols[0], cols[cols.length - 1]]) {
    const s = e[0], n = [s, 0, 0];
    quad(vert(e, -s, 1, n), vert(e, s, 1, n), vert(e, -s, -1, n), vert(e, s, -1, n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
  g.setAttribute('aRound', new THREE.Float32BufferAttribute(round, 2));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  g.setAttribute('aNormal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('position', new THREE.Float32BufferAttribute(depth.flatMap((z, i) => [corner[i * 2] * CLIP_W / 2, corner[i * 2 + 1] * CLIP_H / 2, z * 0.02]), 3));
  g.setIndex(index);
  return g;
}

const barVertex = /* glsl */ `
  uniform float uRise; varying float vX;
  void main() {
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vX = w.x;
    float local = clamp(uRise * 1.6 - (w.x + 7.5) / 15.0 * 0.6, 0.0, 1.0);
    w.y = mix(-0.5, w.y, local * local * (3.0 - 2.0 * local));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const barFragment = /* glsl */ `
  uniform float uPlay; uniform vec3 uBg; uniform float uRise; varying float vX;
  void main() {
    vec3 c = mix(uBg * 0.66, vec3(0.05), step(vX, uPlay));
    gl_FragColor = vec4(c, clamp(uRise * 6.0, 0.0, 1.0));
  }`;

export function createStage({ canvas, video, dot, dotEnd, button }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const bg = CYC.clone();
  const bgLinear = new THREE.Color();
  scene.background = bgLinear;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(-4, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -14, near: 1, far: 40 });
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);

  // Shared uniforms
  const uPlay = { value: -99 };
  const uFlat = { value: 0 };
  const uSoft = { value: 1 }; // distance blur, only while the ribbon is up
  const uBg = { value: bg };

  const cove = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: coveVertex, fragmentShader: coveFragment, uniforms: { uBg }, depthWrite: false, depthTest: false }));
  cove.frustumCulled = false;
  cove.renderOrder = -10;
  scene.add(cove);

  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const geometry = clipGeometry();

  const clips = CLIPS.map((c, i) => {
    const tex = loader.load(`./media/poster/${REEL[i % REEL.length]}.webp`, () => { dirty = true; });
    tex.anisotropy = aniso;
    const uCrop = { value: new THREE.Vector2(1, 1) }, uSize = { value: new THREE.Vector2(CLIP_W, CLIP_H) }, uBend = { value: 0 }, uShear = { value: 0 };
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: clipVertex, fragmentShader: clipFragment, side: THREE.DoubleSide,
      uniforms: { uMap: { value: tex }, uCrop, uSize, uBend, uShear, uPlay, uFlat, uSoft, uBg },
    }));
    // Shadows need the same bend as the picture.
    const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    depth.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uSize, uBend, uShear });
      shader.vertexShader = shader.vertexShader.replace('void main() {', `${clipGLSL}\nvoid main() {`).replace('#include <begin_vertex>', 'vec3 transformed = clipBend(clipFlat());');
    };
    mesh.customDepthMaterial = depth;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return {
      ...c, mesh, uCrop, uSize, uBend, uShear, i,
      slot: new THREE.Vector3(c.x, CLIP_H / 2 + 0.12 + c.track * (CLIP_H + 0.07), c.track * -0.16),
      buildDelay: ((i * 7) % CLIPS.length) / CLIPS.length,
      gatherDelay: Math.abs(c.x) / (LENGTH / 2),
    };
  });

  // The soundtrack under the picture is the real level of the showreel.
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({
    vertexShader: barVertex, fragmentShader: barFragment, transparent: true, uniforms: { uPlay, uBg, uRise: { value: 0 } },
  }), wave.length);
  const m4 = new THREE.Matrix4();
  wave.forEach((v, i) => {
    const h = 0.03 + v * 0.8;
    m4.makeScale(0.034, h, 0.034).setPosition(((i + 0.5) / wave.length - 0.5) * LENGTH, -0.5, 0);
    bars.setMatrixAt(i, m4);
  });
  bars.frustumCulled = false;
  scene.add(bars);

  const redMat = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: RED, emissiveIntensity: 0.28 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), redMat);
  ball.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.045), new THREE.MeshBasicMaterial({ color: RED }));
  scene.add(ball, head);

  const reelTex = new THREE.VideoTexture(video);
  const uReelCrop = { value: new THREE.Vector2(1, 1) };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: screenFragment,
    uniforms: { uMap: { value: loader.load(video.poster) }, uCrop: uReelCrop },
  }));
  scene.add(screen);
  video.addEventListener('playing', () => { screen.material.uniforms.uMap.value = reelTex; }, { once: true });

  const headline = canvas.parentElement.querySelector('h1');
  let slow = false, slowFrames = 0;
  let rise = 0, W = 1, H = 1, tall = false, screenAspect = REEL_ASPECT, dirty = true;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), look = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const FRONT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), home = new THREE.Vector3(), homeQ = new THREE.Quaternion(), spin = new THREE.Quaternion();

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    tall = W / H < 0.85;
    // On phones the ribbon always clears the headline, however tall the copy is.
    rise = tall ? Math.max(0, 0.57 - (headline.getBoundingClientRect().top - r.top) / H) * 5.9 : H < 500 ? 0.45 : 0;
    renderer.setPixelRatio(Math.min(devicePixelRatio, slow ? 1 : tall ? 2 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    // Must match .reel-video in the stylesheet.
    screenAspect = tall ? 0.9 : Math.min(REEL_ASPECT, Math.max(REEL_ASPECT, W / H));
    uReelCrop.value.set(Math.min(1, screenAspect / REEL_ASPECT), Math.min(1, REEL_ASPECT / screenAspect));
    dirty = true;
  }

  // World position and radius that put a ball exactly over a DOM element.
  function pin(el, cam, out, distance) {
    const s = canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
    out.set(((r.left + r.width / 2 - s.left) / W) * 2 - 1, 1 - ((r.top + r.height / 2 - s.top) / H) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
    const forward = cam.getWorldDirection(v2).dot(out);
    const perUnit = (r.width / 2 / (H / 2)) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * forward; // radius per unit of distance
    let d = distance;
    if (!d) {
      // Rest it on the studio floor when the line of sight reaches the floor.
      d = out.y < -0.02 ? (FLOOR - cam.position.y) / (out.y - perUnit) : 11;
      d = clamp(d, 4, 17);
    }
    out.multiplyScalar(d).add(cam.position);
    return perUnit * d;
  }

  const pA = new THREE.Vector3(), pEnd = new THREE.Vector3(), pB = new THREE.Vector3(), pHead = new THREE.Vector3();
  let time = 0;

  function render(p, dt, still) {
    if (!still) time += dt;
    // On weaker graphics chips, trade sharpness for a steady scroll.
    if (!slow && dt > 0.028) { if (++slowFrames > 45) { slow = true; resize(); } } else slowFrames = Math.max(0, slowFrames - 1);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;

    const build = span(p, ...T.build), play = span(p, ...T.play), gather = span(p, ...T.gather), grow = easeInOut(span(p, ...T.grow));
    const playX = lerp(-LENGTH / 2 - 0.25, LENGTH / 2 + 0.3, play);
    uPlay.value = build < 0.5 ? -99 : gather > 0 ? 99 : playX;

    // House lights go down as the film comes together.
    const dark = ease(span(p, 0.65, 0.75));
    bg.setRGB(CYC.r * (1 - dark), CYC.g * (1 - dark), CYC.b * (1 - dark));
    bgLinear.copy(bg).convertSRGBToLinear();
    floor.material.opacity = 0.16 * (1 - dark);

    // Camera: straight on, then low along the timeline, then front row centre.
    const kz = tall ? 1.35 : 1;
    const toLine = easeInOut(span(p, 0.06, 0.34));
    const toFront = easeInOut(span(p, 0.6, 0.74));
    const followX = lerp(-6.2, 5.2, play);
    v1.set(0, 2.4, 13);
    v2.set(followX - 4.2, 3.2, 9.6 * kz);
    camera.position.lerpVectors(v1, v2, toLine);
    look.set(0, 1.9, 0).lerp(v2.set(followX + (tall ? 0 : 0.9), tall ? 0.4 : 0.68, 0), toLine);
    camera.position.lerp(v2.set(0, SCREEN_Y, 11), toFront);
    look.lerp(v2.set(0, SCREEN_Y, 0), toFront);
    const sway = (1 - toLine) * (still ? 0 : 1);
    camera.position.x += mouse.x * 0.55 * sway;
    camera.position.y -= mouse.y * 0.3 * sway;
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // Clips
    uFlat.value = ease(span(build, 0.35, 0.95));
    uSoft.value = 1 - ease(span(build, 0, 0.6));
    const spiral = tall ? TALL : WIDE;
    const fit = tall ? 1 : clamp(W / H / 1.78, 0.74, 1.12);
    const R = spiral.radius * fit, step = (CLIP_W * spiral.scale * fit + spiral.gap) / R;
    const N = clips.length;
    const drift = still ? 0 : time * 0.09;
    spin.setFromEuler(e1.set(0.03 + mouse.y * 0.02, mouse.x * 0.05, spiral.tilt));
    for (const c of clips) {
      const a = easeInOut(span(build, c.buildDelay * 0.45, c.buildDelay * 0.45 + 0.55));
      const g = easeInOut(span(gather, c.gatherDelay * 0.3, c.gatherDelay * 0.3 + 0.7));
      const o = c.mesh;
      // Place on the spiral. Clips feed in at one end and leave at the other.
      const u = (c.i + drift) % N, angle = spiral.start - u * step, turns = (spiral.start - angle) / (2 * Math.PI);
      home.set(Math.sin(angle) * R, spiral.pitch * (turns + spiral.lift * turns * turns), // climbs faster as it goes, clear of the menu
        Math.cos(angle) * R).applyQuaternion(spin);
      home.x += spiral.x; home.y += spiral.y + rise; home.z += spiral.z;
      homeQ.setFromAxisAngle(UP, angle).premultiply(spin);
      const ends = ease(clamp(u / 0.9)) * ease(clamp((N - u) / 0.9));
      o.position.lerpVectors(home, c.slot, a);
      o.position.z += Math.sin(a * Math.PI) * 1.4;
      o.quaternion.slerpQuaternions(homeQ, FRONT, a);
      if (g > 0) {
        o.position.lerp(v1.set(0, SCREEN_Y, -0.12 - c.gatherDelay * 0.3), g);
        o.position.z += Math.sin(g * Math.PI) * 1.2;
      }
      const s = lerp(spiral.scale * fit * lerp(0.001, 1, ends), 1, a) * lerp(1, 0.5, g);
      o.scale.setScalar(s);
      const w = lerp(CLIP_W, c.len, a);
      c.uSize.value.set(w, CLIP_H);
      c.uCrop.value.set(w / CLIP_W, 1);
      c.uBend.value = ((spiral.scale * fit) / R) * (1 - a);
      c.uShear.value = (-spiral.pitch * (1 + 2 * spiral.lift * turns) / (2 * Math.PI * R)) * (1 - a);
      o.visible = g < 0.995 && (a > 0 || ends > 0.03);
    }

    bars.material.uniforms.uRise.value = ease(span(build, 0.45, 1)) * (1 - ease(span(gather, 0, 0.5)));
    bars.visible = bars.material.uniforms.uRise.value > 0.04;

    // Playhead
    const headOn = ease(span(build, 0.85, 1)) * (1 - ease(span(gather, 0, 0.25)));
    const top = 3.25, bottom = FLOOR + 0.02;
    head.visible = headOn > 0.001;
    head.scale.y = Math.max(0.001, (top - bottom) * headOn);
    head.position.set(playX, top - head.scale.y / 2, 0.12);

    // The full stop from the headline: rolls off, becomes the playhead,
    // closes the last line, and ends as the play button.
    const rA = pin(dot, camera, pA, 0);
    const rEnd = pin(dotEnd, camera, pEnd, 7);
    const rB = pin(button, camera, pB, 6);
    pHead.set(playX, top, 0.12);
    const toHead = easeInOut(span(p, 0.05, 0.32));
    const toEnd = easeInOut(span(p, 0.63, 0.75));
    const toBtn = easeInOut(span(p, 0.86, 0.935));
    ball.position.lerpVectors(pA, pHead, toHead);
    ball.position.y += Math.sin(toHead * Math.PI) * 0.9;
    ball.position.z += Math.sin(toHead * Math.PI) * 2.2;
    ball.position.lerp(pEnd, toEnd).lerp(pB, toBtn);
    ball.scale.setScalar(lerp(lerp(lerp(rA, 0.15, toHead), rEnd, toEnd), rB, toBtn));
    ball.visible = p < 0.945;

    // Finished film
    const appear = outCubic(span(gather, 0.35, 1));
    const fullW = 2 * 11 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const w = lerp(lerp(0.05, Math.min(3.4, fullW * 0.6), appear), fullW, grow);
    screen.visible = appear > 0.001;
    screen.scale.set(w, w / screenAspect, 1);
    screen.position.set(0, SCREEN_Y, 0);

    renderer.render(scene, camera);
    dirty = false;
  }

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    mouse.tx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  resize();
  return { render, resize, get dirty() { return dirty; } };
}
