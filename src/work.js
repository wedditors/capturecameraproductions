import { FILMS, CATEGORIES } from './data.js';

const TILT = Math.sin((4 * Math.PI) / 180);
const mod = (n, m) => ((n % m) + m) % m;

export function createWork(root, still) {
  const ring = root.querySelector('.drum-ring'), drum = root.querySelector('.drum');
  const tabs = root.querySelector('.tabs'), title = root.querySelector('.now-title strong'), kind = root.querySelector('.now-title span');
  let films = [], cells = [], rot = 0, target = 0, front = -1, step = 0, radius = 0, drag = null, moved = 0;

  const groups = [['All', FILMS], ...CATEGORIES.map((c, i) => [c, FILMS.filter((f) => f.cat === i)])];
  tabs.innerHTML = groups.map(([name, list], i) => `<button type="button" aria-pressed="${!i}" data-i="${i}">${name} <span>${list.length}</span></button>`).join('');
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fill(groups[b.dataset.i][1]);
  });

  function fill(list) {
    // A drum needs enough frames to close the circle, so short categories repeat.
    films = [];
    while (films.length < 9) films.push(...list);
    ring.innerHTML = films.map((f) => `<div class="cell"><img src="${f.poster}" alt="" width="800" height="450" loading="lazy" draggable="false"></div>`).join('');
    cells = [...ring.children];
    front = -1;
    layout();
    rot = still ? 0 : step * -3; target = 0;
    paint();
  }

  function layout() {
    const w = cells[0].offsetWidth;
    step = 360 / films.length;
    radius = (w * 1.07) / 2 / Math.tan(Math.PI / films.length);
    cells.forEach((c, i) => { c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`; });
    paint();
  }

  function paint() {
    ring.style.transform = `translateY(${-radius * TILT}px) translateZ(${-radius}px) rotateX(-4deg) rotateY(${rot}deg)`;
    cells.forEach((c, i) => {
      const a = Math.cos(((i * step + rot) * Math.PI) / 180);
      c.style.opacity = (a > 0 ? 0.34 + 0.66 * a ** 8 : 0.34 + a * 0.1).toFixed(3);
    });
    const f = mod(Math.round(-rot / step), films.length);
    if (f !== front) {
      cells[front]?.classList.remove('front');
      front = f;
      cells[f].classList.add('front');
      title.textContent = films[f].title;
      kind.textContent = CATEGORIES[films[f].cat];
    }
  }

  const go = (n) => { target = Math.round(target / step) * step - n * step; };

  function update() {
    if (Math.abs(target - rot) < 0.01) { if (rot !== target) { rot = target; paint(); } return; }
    rot += (target - rot) * (still ? 1 : drag ? 0.35 : 0.085);
    paint();
  }

  drum.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, start: target, last: e.clientX, v: 0 }; moved = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) drum.classList.add('dragging');
    drag.v = e.clientX - drag.last; drag.last = e.clientX;
    target = drag.start + (dx / cells[0].offsetWidth) * step;
  }, { passive: true });
  const end = () => {
    if (!drag) return;
    target += ((drag.v * 9) / cells[0].offsetWidth) * step;
    target = Math.round(target / step) * step;
    drag = null;
    drum.classList.remove('dragging');
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  drum.addEventListener('click', (e) => {
    if (moved > 6) return;
    // Side frames sit at an angle; use the pointer's side when the hit is not the front frame.
    const i = cells.indexOf(e.target.closest('.cell'));
    if (i === front) return play(films[front]);
    if (i >= 0) { let d = mod(i - front, films.length); if (d > films.length / 2) d -= films.length; go(d); }
  });
  drum.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Enter') play(films[front]); else return;
    e.preventDefault();
  });
  root.querySelectorAll('[data-spin]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.spin))));
  root.querySelector('.now-watch').addEventListener('click', () => play(films[front]));

  fill(FILMS);
  return { update, layout };
}

const player = document.querySelector('.player');
const frame = player.querySelector('.player-frame');

function play(film) {
  const url = `https://www.youtube.com/watch?v=${film.id}`;
  player.querySelector('strong').textContent = film.title;
  player.querySelector('a').href = url;
  frame.style.backgroundImage = `url("${film.poster}")`;
  frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${film.id}?autoplay=1&rel=0&playsinline=1" title="${film.title}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  player.showModal();
  dispatchEvent(new Event('film-open'));
}
// If the host page forbids YouTube frames, leave the poster and the YouTube link.
document.addEventListener('securitypolicyviolation', (e) => { if (/youtube/.test(e.blockedURI)) frame.innerHTML = ''; });
player.querySelector('.player-close').addEventListener('click', () => player.close());
player.addEventListener('click', (e) => { if (e.target === player) player.close(); });
player.addEventListener('close', () => { frame.innerHTML = ''; });
