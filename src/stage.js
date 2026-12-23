import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FILMS } from './data.js';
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

// Opening composition: screen x, screen y (-1..1), distance, scale, rotation x/y/z.
const WIDE = [
  [0.16, 0.3, 9.6, 1.85, 0.04, -0.26, 0.04], [-0.66, 0.38, 9.4, 1.5, -0.06, 0.42, -0.06], [0.8, 0.24, 8.8, 1.45, 0.02, -0.55, 0.07],
  [-0.27, 0.5, 12, 1.4, 0.16, 0.3, 0.09], [0.52, 0.6, 12.5, 1.4, 0.16, -0.3, -0.08], [1.05, 0.66, 9.6, 1.3, 0.14, -0.65, 0.1],
  [-1.08, 0.66, 10, 1.3, 0.1, 0.65, -0.1], [-1.06, 0.0, 9, 1.15, 0.02, 0.8, 0.05], [1.08, -0.24, 9, 1.1, -0.1, -0.8, -0.08],
  [-0.24, 0.1, 15, 1.45, 0, 0.35, 0.05], [0.47, 0.0, 15.5, 1.4, 0, -0.35, -0.06], [-0.8, 0.0, 16, 1.4, 0.02, 0.5, 0.05],
  [0.12, 0.68, 19, 1.5, 0.12, 0.1, 0.1], [-0.52, 0.72, 20, 1.5, 0.12, 0.4, -0.1], [0.82, 0.68, 19, 1.5, 0.1, -0.4, 0.12],
  [0.92, 0.0, 19, 1.4, 0, -0.5, 0.04], [0.06, 0.02, 23, 1.5, 0, 0.12, -0.06], [-0.5, 0.1, 24, 1.5, 0, 0.3, 0.08],
  [0.34, 0.62, 25, 1.5, 0.08, -0.2, 0.02], [0.7, 0.04, 25, 1.5, 0, -0.3, -0.04], [-0.84, 0.68, 24, 1.5, 0.12, 0.5, 0.06], [-0.06, 0.56, 26, 1.5, 0.05, 0.2, 0.1],
];
const TALL = [
  [0.12, 0.42, 9.6, 1.5, 0.05, -0.3, 0.03], [-0.62, 0.66, 9.6, 1.25, -0.05, 0.45, -0.06], [0.78, 0.68, 9.4, 1.25, 0.05, -0.5, 0.08],
  [-0.1, 0.9, 10.5, 1.2, 0.3, 0.15, 0.06], [-0.92, 0.36, 9.8, 1.15, 0.02, 0.65, 0.05], [1.0, 0.24, 9.8, 1.1, 0, -0.65, -0.07],
  [-0.3, 0.2, 14, 1.4, 0, 0.3, 0.05], [0.42, 0.17, 15, 1.4, 0, -0.35, -0.05], [0.35, 0.8, 15, 1.4, 0.15, -0.2, 0.1], [-0.6, 0.98, 14, 1.3, 0.2, 0.4, -0.1],
  [0.9, 0.95, 14, 1.3, 0.2, -0.4, 0.05], [0.0, 0.62, 18, 1.6, 0.1, 0.1, -0.05], [-0.7, 0.5, 19, 1.5, 0.05, 0.4, 0.06], [0.66, 0.46, 19, 1.5, 0.05, -0.3, -0.06],
  [-0.95, 0.16, 18, 1.4, 0, 0.5, 0.02], [0.1, 0.24, 22, 1.5, 0, 0, 0.05], [-0.35, 0.78, 23, 1.5, 0.1, 0.2, 0.08], [0.7, 0.32, 23, 1.5, 0, -0.3, 0.06],
  [-0.4, 0.36, 24, 1.5, 0, 0.3, -0.04], [0.3, 0.56, 24, 1.5, 0.05, -0.1, 0.1], [0.95, 0.56, 22, 1.5, 0.1, -0.5, 0.02], [-0.85, 0.84, 23, 1.5, 0.1, 0.5, 0],
];

// Clips on the timeline: [track, start, length].
const TRACKS = [
  [[0, 1.5], [1.54, 1.0], [2.58, 1.6], [4.22, 0.8], [5.06, 1.4], [6.5, 1.6], [8.14, 0.9], [9.08, 1.5], [10.62, 1.1], [11.76, 1.6], [13.4, 1.6]],
  [[0.7, 1.2], [2.9, 1.3], [5.3, 1.6], [7.6, 1.0], [9.6, 1.5], [12.3, 1.4]],
  [[1.6, 1.0], [4.4, 1.2], [6.9, 1.3], [10.4, 1.2], [13.0, 1.2]],
];
const CLIPS = TRACKS.flatMap((t, track) => t.map(([start, len]) => ({ track, len, x: start + len / 2 - LENGTH / 2 })));

const frameVertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

// Footage starts flat, the way a camera records it. Everything left of uPlay has been graded.
const frameFragment = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uCrop; uniform float uPlay; uniform float uGloss; uniform vec3 uBg;
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormalW;
  void main() {
    vec3 c = texture2D(uMap, 0.5 + (vUv - 0.5) * uCrop).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 flatLook = mix(vec3(l), c, 0.62) * 0.74 + vec3(0.15, 0.157, 0.16);
    c = mix(c, flatLook, smoothstep(uPlay - 0.015, uPlay + 0.015, vWorld.x));
    vec3 v = normalize(vWorld - cameraPosition);
    vec3 r = reflect(v, normalize(vNormalW));
    float box = smoothstep(0.18, 0.34, r.y) * smoothstep(0.72, 0.5, r.y) * smoothstep(0.75, 0.45, abs(r.x + 0.12));
    c += box * 0.16 * uGloss;
    c = mix(c, uBg, pow(1.0 - abs(dot(v, normalize(vNormalW))), 4.0) * 0.5 * uGloss);
    c = mix(c, uBg, smoothstep(13.0, 33.0, distance(vWorld, cameraPosition)) * 0.85 * uGloss);
    gl_FragColor = vec4(c, 1.0);
  }`;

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
  const heroCam = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const bg = CYC.clone();
  const bgLinear = new THREE.Color();
  scene.background = bgLinear;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(-4, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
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
  const uGloss = { value: 1 };
  const uBg = { value: bg };

  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const bodyGeo = new THREE.BoxGeometry(CLIP_W, CLIP_H, 0.07);
  const faceGeo = new THREE.PlaneGeometry(CLIP_W, CLIP_H);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b1e20, roughness: 0.35, metalness: 0.1 });

  const clips = CLIPS.map((c, i) => {
    const film = FILMS[i % FILMS.length];
    const tex = loader.load(film.poster, () => { dirty = true; });
    tex.anisotropy = aniso;
    const uCrop = { value: new THREE.Vector2(1, 1) };
    const face = new THREE.Mesh(faceGeo, new THREE.ShaderMaterial({
      vertexShader: frameVertex, fragmentShader: frameFragment, uniforms: { uMap: { value: tex }, uCrop, uPlay, uGloss, uBg },
    }));
    face.position.z = 0.0365;
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    const group = new THREE.Group();
    group.add(body, face);
    scene.add(group);
    return {
      ...c, group, uCrop,
      home: new THREE.Vector3(), homeQ: new THREE.Quaternion(), homeS: 1,
      slot: new THREE.Vector3(c.x, CLIP_H / 2 + 0.12 + c.track * (CLIP_H + 0.07), c.track * -0.16),
      phase: i * 1.7,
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
    vertexShader: frameVertex, fragmentShader: frameFragment,
    uniforms: { uMap: { value: loader.load(video.poster) }, uCrop: uReelCrop, uPlay: { value: 99 }, uGloss: { value: 0 }, uBg },
  }));
  scene.add(screen);
  video.addEventListener('playing', () => { screen.material.uniforms.uMap.value = reelTex; }, { once: true });

  let slow = false, slowFrames = 0;
  let W = 1, H = 1, tall = false, screenAspect = REEL_ASPECT, dirty = true;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), look = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const FRONT = new THREE.Quaternion();

  function heroCamera(cam) {
    cam.position.set(0, 2.4, 13);
    cam.lookAt(0, 1.9, 0);
    cam.updateMatrixWorld();
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    tall = W / H < 0.85;
    renderer.setPixelRatio(Math.min(devicePixelRatio, slow ? 1 : tall ? 2 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = heroCam.aspect = W / H;
    camera.updateProjectionMatrix(); heroCam.updateProjectionMatrix();
    heroCamera(heroCam);
    // Must match .reel-video in the stylesheet.
    screenAspect = tall ? 0.9 : Math.min(REEL_ASPECT, Math.max(REEL_ASPECT, W / H));
    uReelCrop.value.set(Math.min(1, screenAspect / REEL_ASPECT), Math.min(1, REEL_ASPECT / screenAspect));
    const set = tall ? TALL : WIDE;
    clips.forEach((c, i) => {
      const [u, v, d, s, rx, ry, rz] = set[i % set.length];
      v1.set(u, v, 0.5).unproject(heroCam).sub(heroCam.position).normalize();
      c.home.copy(heroCam.position).addScaledVector(v1, d);
      c.homeQ.setFromEuler(e1.set(rx, ry, rz));
      c.homeS = s * (tall ? 0.62 : clamp(W / H / 1.7, 0.7, 1.1));
    });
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
    floor.material.opacity = 0.2 * (1 - dark);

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
    for (const c of clips) {
      const a = easeInOut(span(build, c.buildDelay * 0.45, c.buildDelay * 0.45 + 0.55));
      const g = easeInOut(span(gather, c.gatherDelay * 0.3, c.gatherDelay * 0.3 + 0.7));
      const o = c.group;
      o.position.lerpVectors(c.home, c.slot, a);
      o.position.z += Math.sin(a * Math.PI) * 1.4;
      if (!still) o.position.y += Math.sin(time * 0.6 + c.phase) * 0.07 * (1 - a);
      o.quaternion.slerpQuaternions(c.homeQ, FRONT, a);
      if (!still && a < 1) o.quaternion.multiply(q1.setFromEuler(e1.set(Math.sin(time * 0.4 + c.phase) * 0.03 * (1 - a), Math.cos(time * 0.35 + c.phase) * 0.05 * (1 - a), 0)));
      const trim = c.len / CLIP_W;
      const s = lerp(c.homeS, 1, a);
      const w = lerp(1, trim, a);
      if (g > 0) {
        o.position.lerp(v1.set(0, SCREEN_Y, -0.12 - c.gatherDelay * 0.3), g);
        o.position.z += Math.sin(g * Math.PI) * 1.2;
      }
      const shrink = lerp(1, 0.5, g);
      o.scale.set(s * w * shrink, s * shrink, s);
      c.uCrop.value.set(w, 1);
      o.visible = g < 0.995;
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
