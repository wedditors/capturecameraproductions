// The clip already contains our own before/after wipe. Each frame's wipe position was
// measured, so the drag line can sit exactly on the real edge between raw and graded.
const EDGE = [0, .012, .042, .071, .102, .133, .167, .198, .231, .265, .298, .329, .362, .394, .427, .458, .49, .519, .55, .579, .608, .638, .667, .694, .719, .746, .771, .794, .819, .84, .862, .881, .9, .919, .935, .95, .962, .975, .983, .992, .996, 1];

export function createGrade(root, still) {
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), range = root.querySelector('input');
  const W = canvas.width, H = canvas.height;
  const frames = [];
  let x = 0.5, touched = false, loaded = false;

  function draw() {
    let k = 0;
    while (k < EDGE.length - 2 && EDGE[k + 1] < x) k++;
    const raw = frames[k], graded = frames[k + 1];
    root.style.setProperty('--x', `${x * 100}%`);
    if (!raw?.naturalWidth || !graded?.naturalWidth) return;
    const cut = Math.round(x * W);
    g.drawImage(raw, 0, 0, W, H);
    if (cut > 0) g.drawImage(graded, 0, 0, (cut / W) * graded.naturalWidth, graded.naturalHeight, 0, 0, cut, H);
  }

  function load() {
    if (loaded) return;
    loaded = true;
    EDGE.forEach((_, i) => {
      const im = new Image();
      im.onload = draw;
      im.src = `./media/wipe/${String(i + 1).padStart(2, '0')}.webp`;
      frames[i] = im;
    });
  }

  range.addEventListener('input', () => { touched = true; x = range.value / 100; draw(); });

  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '1200px' }).observe(root);
  // One pass across the shot when it first comes into view, to show it moves.
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    if (still) return;
    const t0 = performance.now();
    (function step(now) {
      if (touched) return;
      const t = Math.min(1, (now - t0) / 2200);
      x = 0.06 + 0.5 * (1 - (1 - t) ** 3);
      range.value = x * 100;
      draw();
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }, { threshold: 0.55 }).observe(root);
  draw();
}
