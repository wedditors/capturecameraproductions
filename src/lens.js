import * as THREE from 'three';

// A cinema lens, modelled here so it is sharp at any size.
// Scrolling opens the iris onto our own footage.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const RED = 0xf80000;

const irisFragment = /* glsl */ `
  uniform sampler2D uMap; uniform float uOpen; uniform float uAspect; uniform vec2 uShift;
  varying vec2 vP;
  const float N = 9.0;
  float edge(float i, float d) { // > 0 where blade i covers this point
    float a = i / N * 6.28318 + (1.0 - uOpen) * 1.15;
    vec2 n = vec2(cos(a), sin(a));
    return length(vP + n * (2.6 - d)) - 2.6;
  }
  void main() {
    float d = mix(0.05, 0.98, uOpen);
    float px = fwidth(vP.x) * 1.2, hole = 1.0;
    vec3 blade = vec3(0.0);
    for (float i = 0.0; i < N; i += 1.0) {
      float here = edge(i, d), next = edge(mod(i + 1.0, N), d);
      hole *= 1.0 - smoothstep(-px, px, here);
      // Blades overlap in a ring: each one lies under the next.
      float top = step(0.0, here) * step(next, 0.0);
      float a = i / N * 6.28318 + (1.0 - uOpen) * 1.15;
      float turn = 0.5 + 0.5 * cos(a * 2.0 - 1.1 + atan(vP.y, vP.x));
      vec3 c = vec3(0.06 + 0.26 * turn * turn * turn);
      c += 0.16 * exp(-max(here, 0.0) * 60.0);               // light catching the thin edge
      c *= 1.0 - 0.75 * exp(min(next, 0.0) * 16.0);          // shadow from the blade above
      blade += c * top;
    }
    float r = length(vP);
    vec2 uv = vP * (0.86 + 0.14 * r * r) + uShift;
    uv = vec2(uv.x / uAspect, uv.y) * 0.5 + 0.5;
    vec3 film = texture2D(uMap, uv).rgb * (1.3 - 0.5 * r * r);
    vec3 c = mix(blade, film, hole);
    c *= 1.0 - smoothstep(0.92, 1.02, r);
    gl_FragColor = vec4(c, 1.0);
  }`;

const glassFragment = /* glsl */ `
  varying vec3 vN; varying vec3 vW;
  float box(vec3 r, vec2 at, vec2 size, float soft) {
    vec2 q = abs(r.xy / max(0.15, r.z + 0.35) - at) - size;
    return 1.0 - smoothstep(-soft, soft, max(q.x, q.y));
  }
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, n);
    float f = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    float w = box(r, vec2(-0.62, 0.72), vec2(0.2, 0.26), 0.02);
    w *= 0.72 + 0.28 * smoothstep(0.0, 0.02, abs(r.x / max(0.15, r.z + 0.35) + 0.62) - 0.006); // window bar
    vec3 c = vec3(0.9, 0.95, 1.0) * w * 0.5;
    c += vec3(1.0, 0.04, 0.02) * box(r, vec2(0.75, -0.62), vec2(0.34, 0.05), 0.05) * 0.55;
    c += vec3(0.35, 0.42, 0.46) * f * 0.55;
    gl_FragColor = vec4(c, max(max(c.r, c.g), c.b));
  }`;

function engraving() {
  const S = 1536, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = S;
  g.translate(S / 2, S / 2);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const word = (text, at, size, color) => {
    g.font = `600 ${size}px "Instrument Sans", sans-serif`; g.fillStyle = color;
    const gap = size * 0.16, R = S * 0.456, widths = [...text].map((ch) => g.measureText(ch).width + gap);
    let a = at - widths.reduce((x, y) => x + y, 0) / R / 2;
    [...text].forEach((ch, i) => { a += widths[i] / R / 2; g.save(); g.rotate(a); g.fillText(ch, 0, -R); g.restore(); a += widths[i] / R / 2; });
  };
  word('CAPTURE CAMERA', 0, 50, '#f2f4f3');
  word('PRODUCTIONS', Math.PI * 0.68, 50, '#f2f4f3');
  word('EDIT  COLOUR  SOUND', -Math.PI * 0.68, 50, '#f2f4f3');
  g.fillStyle = '#f80000';
  for (const a of [0.34, -0.34, 1]) { g.save(); g.rotate(a * Math.PI); g.beginPath(); g.arc(0, -S * 0.456, 15, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function studio(renderer) {
  // A black room with strip lights, so the metal shows clean edges.
  const room = new THREE.Scene();
  const strip = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  strip(0xffffff, 9, 7, 2.2, -1, 6, 2.5);
  strip(0xdfeaf0, 7, 1.1, 7, -6, 0.5, 3);
  strip(0xffffff, 3, 6, 3, 2, 3.5, 7);
  strip(0xbfcac8, 1.5, 9, 9, -3, 0, 9);
  strip(RED, 9, 1.2, 6, 6, -2, 0.5);
  strip(RED, 4, 6, 1, 1, -6, 1);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return env;
}

export function createLens({ canvas, video }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40), lens = new THREE.Group();
  camera.position.z = 8;
  scene.environment = studio(renderer);
  scene.add(lens);

  const black = new THREE.MeshPhysicalMaterial({ color: 0x1c1f1f, metalness: 0.8, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const satin = new THREE.MeshStandardMaterial({ color: 0x262a2a, metalness: 0.9, roughness: 0.3 });
  const matte = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.2, roughness: 0.62, side: THREE.DoubleSide });
  const turned = (pts, mat) => { // a profile of [radius, depth] turned on a lathe
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 160), mat);
    m.rotation.x = Math.PI / 2; m.scale.z = 1;
    lens.add(m);
    return m;
  };
  turned([[1.7, -3.4], [1.7, -2.5], [1.86, -2.4], [1.86, -1.78], [1.8, -1.74], [1.8, -1.7]], black);
  turned([[1.86, -0.62], [1.93, -0.58], [1.93, -0.5]], black);
  turned([[1.93, -0.38], [1.96, -0.36], [1.96, 0.06], [1.93, 0.11], [1.87, 0.13]], black);
  turned([[1.87, 0.13], [1.52, 0.1], [1.49, 0.07]], satin);
  const ridges = [[1.49, 0.07]];
  for (let i = 0; i < 9; i++) { const r = 1.47 - i * 0.042, z = 0.03 - i * 0.065; ridges.push([r, z], [r - 0.034, z - 0.012]); }
  ridges.push([1.08, -0.58]);
  turned(ridges, matte);
  turned([[1.945, -0.5], [1.955, -0.49], [1.955, -0.39], [1.945, -0.38]], new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.55, roughness: 0.3 }));

  // Focus ring: a geared band that turns with the scroll
  const focus = new THREE.Group();
  const teeth = 110, tooth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.062, 0.07, 1.0), black, teeth), dummy = new THREE.Object3D();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.94, Math.sin(a) * 1.94, -1.16); dummy.rotation.z = a - Math.PI / 2; dummy.updateMatrix();
    tooth.setMatrixAt(i, dummy.matrix);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.08, 128, 1, true), satin);
  core.rotation.x = Math.PI / 2; core.position.z = -1.16;
  focus.add(tooth, core);
  lens.add(focus);

  const type = new THREE.Mesh(new THREE.PlaneGeometry(3.74, 3.74), new THREE.MeshBasicMaterial({ map: engraving(), transparent: true, toneMapped: false }));
  type.position.z = 0.142;
  lens.add(type);

  const still = new THREE.TextureLoader().load('./media/reel.webp', () => { api.dirty = true; });
  const live = new THREE.VideoTexture(video);
  const uniforms = { uMap: { value: still }, uOpen: { value: 0 }, uAspect: { value: 16 / 9 }, uShift: { value: new THREE.Vector2() } };
  const iris = new THREE.Mesh(new THREE.CircleGeometry(1.1, 96), new THREE.ShaderMaterial({
    uniforms, fragmentShader: irisFragment,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy / 1.1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  }));
  iris.position.z = -0.56;
  lens.add(iris);
  const useLive = () => { uniforms.uMap.value = live; uniforms.uAspect.value = video.videoWidth / video.videoHeight; };
  if (video.readyState > 1 && video.videoWidth) useLive(); else video.addEventListener('playing', useLive, { once: true });
  still.onUpdate = () => { if (still.image && uniforms.uMap.value === still) uniforms.uAspect.value = still.image.width / still.image.height; };

  // Front element: part of a large sphere, so highlights bend across it
  const R = 4.2, cap = Math.asin(1.49 / R);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 32, 0, Math.PI * 2, 0, cap), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: glassFragment,
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  }));
  glass.rotation.x = Math.PI / 2;
  glass.position.z = 0.06 - R * Math.cos(cap);
  lens.add(glass);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; } }, { passive: true });

  let tall = false;
  const api = {
    dirty: true,
    resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const a = r.width / r.height;
      tall = a < 0.85;
      renderer.setPixelRatio(Math.min(devicePixelRatio, tall ? 2 : 1.75));
      renderer.setSize(r.width, r.height, false);
      camera.aspect = a; camera.updateProjectionMatrix();
      const half = Math.tan((15 * Math.PI) / 180) * 8 * a; // half the visible width
      if (tall) { lens.scale.setScalar(Math.min(half * 0.8, 1.06) / 1.96); lens.position.set(half * 0.1, 0.92, 0); }
      else { const s = Math.min(0.98, (half * 0.5) / 1.96); lens.scale.setScalar(s); lens.position.set(half - s * 1.9, 0, 0); }
      api.dirty = true;
    },
    render(p) {
      mouse.x = lerp(mouse.x, mouse.tx, 0.06); mouse.y = lerp(mouse.y, mouse.ty, 0.06);
      const open = ease(clamp((p - 0.12) / 0.6));
      uniforms.uOpen.value = open;
      lens.rotation.set(lerp(0.2, 0.02, p) + mouse.y * 0.22, lerp(-0.95, -0.34, ease(clamp(p / 0.8))) + mouse.x * 0.3, 0);
      focus.rotation.z = p * 2.4;
      uniforms.uShift.value.set(-lens.rotation.y * 0.22, lens.rotation.x * 0.2);
      renderer.render(scene, camera);
      api.dirty = false;
    },
  };
  api.resize();
  return api;
}
