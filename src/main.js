import Lenis from 'lenis';
import { fitAll } from './type.js';
import { createLayers } from './layers.js';
import { createGrade } from './grade.js';
import { createWork } from './work.js';
import { createForm } from './form.js';
import { createChat } from './chat.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
root.classList.toggle('still', still);

const stageEl = $('.stage'), hero = $('.hero'), beats = [...document.querySelectorAll('.beat')];
const reel = $('.reel'), video = $('.reel-video'), playBtn = $('.reel-play'), header = $('.bar');
// Phones only fetch the showreel once someone starts scrolling towards it.
const phone = Math.min(innerWidth, innerHeight) < 600;
if (phone) video.preload = 'none';
video.src = phone ? './media/reel-sm.mp4' : './media/reel.mp4';

const lenis = still ? null : new Lenis({ lerp: 0.11, anchors: { offset: 0 } });

const enquiry = createForm();
const goTo = (to, then) => {
  const el = typeof to === 'string' ? $(to) : to;
  const top = el.getBoundingClientRect().top + scrollY - (to === '#work' ? 0 : 90);
  if (lenis) return lenis.scrollTo(top, { duration: 1.6, onComplete: then });
  scrollTo({ top });
  then?.();
};
const chat = createChat({ still, goTo, form: enquiry });
createGrade($('.wipe'), still);
const layersEl = $('.layers'), layers = createLayers(layersEl, still);
const contactEl = $('.contact');
const workEl = $('.work'), work = createWork(workEl, still);

// Everything below the opening arrives with a movement of its own.
if (!still) {
  const parts = '.fit:not(.hero h1), .crafts li, .wipe, .grade-note, .tabs, .drum, .now, .shoot-text p, .shoot-text .btn, .contact-aside li, .contact-note, #enquiry-form, .foot-mail, .social li';
  const enter = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); enter.unobserve(e.target); } }), { rootMargin: '0px 0px -2% 0px' });
  document.querySelectorAll(parts).forEach((el) => {
    el.classList.add('enter');
    if (el.matches('li')) el.style.setProperty('--n', [...el.parentNode.children].indexOf(el));
    enter.observe(el);
  });
}

const shootEl = $('.shoot');
let lens = null;
new IntersectionObserver((es, o) => {
  if (!es[0].isIntersecting) return;
  o.disconnect();
  document.fonts.ready.then(() => import('./lens.js')).then(({ createLens }) => {
    lens = createLens({ canvas: $('.lens-gl'), video });
    shootEl.classList.toggle('lens-on', !!lens);
  }).catch(() => {});
}, { rootMargin: '900px' }).observe(shootEl);

let stage = null;
import('./stage.js').then(({ createStage }) => {
  stage = createStage({ canvas: $('.stage-gl'), video, dot: $('.dot'), dotEnd: $('.dot-end'), button: $('.reel-ball') });
  root.classList.add(stage ? 'gl' : 'no-gl');
  measure();
}).catch(() => root.classList.add('no-gl'));

// How far a tall pinned section has been scrolled, 0..1
const progress = (r) => clamp(-r.top / Math.max(1, r.height - innerHeight));
const band = (p, a, b, f = 0.025) => clamp((p - a) / f) * clamp((b - p) / f);
const BEATS = [[0.1, 0.36], [0.37, 0.61], [0.72, 0.87]];
let wantSound = false;

function setVideo(on) {
  if (on && video.paused) video.play().catch(() => {});
  else if (!on && !video.paused) video.pause();
}

function setSound(on) {
  wantSound = on;
  video.muted = !on;
  if (on) { video.currentTime = 0; video.play().catch(() => {}); }
  playBtn.setAttribute('aria-pressed', String(on));
  $('.reel-label').textContent = on ? 'Mute' : 'Play with sound';
}
playBtn.addEventListener('click', () => setSound(!wantSound));
addEventListener('film-open', () => { if (wantSound) setSound(false); });

const toned = [...document.querySelectorAll('[data-tone]:not(.bar)')];
let last = performance.now(), lastP = -1;

function frame(now) {
  requestAnimationFrame(frame);
  lenis?.raf(now);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const sr = stageEl.getBoundingClientRect();
  const p = still ? 0 : progress(sr);
  if (sr.bottom > 0) {
    if (!still) {
      const out = clamp(p / 0.07);
      hero.style.opacity = 1 - out;
      hero.style.transform = `translateY(${out * -40}px)`;
      hero.style.visibility = out === 1 ? 'hidden' : '';
      beats.forEach((b, i) => { const o = band(p, ...BEATS[i]); b.style.opacity = o; b.style.visibility = o ? '' : 'hidden'; });
      const on = p > 0.94;
      reel.classList.toggle('on', on);
      playBtn.tabIndex = on ? 0 : -1;
      if (p > 0.15 && video.preload !== 'auto') video.preload = 'auto';
      setVideo(p > 0.6);
    } else setVideo(false);
    if (stage && (!still || stage.dirty)) stage.render(p, dt, still);
    lastP = p;
  } else {
    // The showreel also plays inside the lens further down.
    const sh = shootEl.getBoundingClientRect();
    setVideo(!still && !!lens && sh.top < innerHeight && sh.bottom > 0);
    if (wantSound) setSound(false);
  }

  const lr = layersEl.getBoundingClientRect();
  if (lr.top < innerHeight && lr.bottom > 0) layers.update(progress(lr), now / 1000);
  const wr = workEl.getBoundingClientRect();
  if (wr.top < innerHeight && wr.bottom > 0) work.update();

  const hr = shootEl.getBoundingClientRect(), seen = hr.top < innerHeight && hr.bottom > 0;
  if (lens && seen && (!still || lens.dirty)) lens.render(still ? 0.42 : clamp((innerHeight * 0.55 - hr.top) / (hr.height - innerHeight * 0.45)));

  let tone = 'light';
  for (const s of toned) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) tone = s.dataset.tone; }
  if (sr.bottom > 40 && p > (stage ? 0.71 : 0.94)) tone = 'dark';
  if (header.dataset.tone !== tone) header.dataset.tone = tone;
  // What the menu is sitting on decides its backing.
  const formTop = contactEl.getBoundingClientRect().top, onForm = formTop < 40;
  chat.place(scrollY > innerHeight * 0.45 && formTop > innerHeight * 0.5);
  const over = tone === 'dark' && sr.bottom <= 40 && !(onForm && innerWidth > 860) ? 'dark' : onForm ? 'contact' : sr.bottom > 40 ? (p < 0.12 ? 'stage' : 'none') : 'none';
  if (header.dataset.over !== over) header.dataset.over = over;
}

function measure() {
  fitAll();
  stage?.resize();
  lens?.resize();
  work.layout();
}
let w0 = innerWidth, h0 = innerHeight, timer;
addEventListener('resize', () => {
  // Phone toolbars change the height by a little; only react to real changes.
  if (innerWidth === w0 && Math.abs(innerHeight - h0) < 120) return;
  w0 = innerWidth; h0 = innerHeight;
  clearTimeout(timer);
  timer = setTimeout(measure, 120);
});

const lazy = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting && !still) { if (!v.src) v.src = v.dataset.lazy; v.play().catch(() => {}); } else v.pause();
}), { rootMargin: '200px' });
document.querySelectorAll('[data-lazy]').forEach((v) => lazy.observe(v));

if (still) { video.loop = false; reel.classList.add('on'); }
document.fonts.ready.then(() => { measure(); root.classList.add('ready'); });
requestAnimationFrame(frame);
