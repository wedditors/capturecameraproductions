import wave from './waveform.json';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export function createLayers(root, still) {
  const stack = root.querySelector('.stack');
  const panes = [...root.querySelectorAll('.pane')];
  const items = [...root.querySelectorAll('.crafts li')];
  let active = -1;

  drawWave(root.querySelector('.pane-sound canvas'));
  const bean = createBean(root.querySelector('.pane-3d canvas'));

  function show(i) {
    if (i === active) return;
    active = i;
    items.forEach((li, n) => { li.classList.toggle('on', n === i); li.querySelector('button').setAttribute('aria-current', String(n === i)); });
    panes.forEach((p, n) => p.classList.toggle('on', n === i));
  }

  items.forEach((li, i) => li.querySelector('button').addEventListener('click', () => {
    if (still) { show(i); return; }
    const top = root.getBoundingClientRect().top + scrollY;
    const range = root.offsetHeight - innerHeight;
    scrollTo({ top: top + range * (0.14 + (i + 0.5) * 0.156), behavior: 'smooth' });
  }));

  function update(q, time) {
    const open = still ? 1 : ease(clamp(q / 0.14)) * (1 - ease(clamp((q - 0.93) / 0.07)));
    if (!still) show(clamp(Math.floor((q - 0.14) / 0.156), 0, 4));
    else if (active < 0) show(0);
    const gap = stack.clientWidth * 0.2;
    stack.style.transform = `translateX(${open * (innerWidth < 861 ? 1 : 7)}%) scale(${1 - open * (innerWidth < 861 ? (innerHeight < 620 ? 0.4 : 0.2) : 0.27)}) rotateX(${open * 10}deg) rotateY(${open * -42}deg) rotateZ(${open * 2}deg)`;
    panes.forEach((p, i) => { p.style.transform = `translateZ(${((i - 2) * open * gap).toFixed(1)}px)`; });
    root.style.setProperty('--open', open.toFixed(3));
    bean(still ? 0.6 : time);
  }

  return { update };
}

function drawWave(c) {
  const w = (c.width = 960), h = (c.height = 540), g = c.getContext('2d');
  g.fillStyle = '#fff';
  const bars = 96;
  for (let i = 0; i < bars; i++) {
    const v = 0.05 + wave[Math.floor((i / bars) * wave.length)] * 0.62;
    g.fillRect(48 + (i / bars) * (w - 96), h / 2 - (v * h) / 2, 4, v * h);
  }
}

// A wireframe coffee bean, turning.
function createBean(c) {
  const w = (c.width = 960), h = (c.height = 540), g = c.getContext('2d');
  const N = 26, M = 40, pts = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) {
    const a = (i / N) * Math.PI, b = (j / M) * Math.PI * 2;
    const x = Math.cos(a) * 1.5, r = Math.sin(a);
    const y = Math.sin(b) * r;
    let z = Math.cos(b) * r * 0.78;
    if (z > 0) z -= 0.62 * r * Math.exp(-((y + Math.sin(x * 2) * 0.08) ** 2) / 0.018); // the crease
    pts.push([x, y, z]);
  }
  return (t) => {
    const ay = t * 0.5, ax = 0.5 + Math.sin(t * 0.3) * 0.25;
    const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    const P = pts.map(([x, y, z]) => {
      const X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cx - Z * sx, D = y * sx + Z * cx;
      const k = 640 / (4.2 - D);
      return [w / 2 + X * k * 0.92, h / 2 + Y * k * 0.92, D];
    });
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.6;
    for (const near of [false, true]) {
      g.strokeStyle = near ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.22)';
      g.beginPath();
      for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) {
        const a = P[i * M + j], b = P[i * M + ((j + 1) % M)], d = i < N ? P[(i + 1) * M + j] : null;
        if ((a[2] > -0.05) !== near) continue;
        g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]);
        if (d) g.lineTo(d[0], d[1]);
      }
      g.stroke();
    }
  };
}
