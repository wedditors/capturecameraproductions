import { HELLO, ANSWERS, START, LOST, GREETING } from './chat-answers.js';
import { CATEGORIES, FEATURED } from './data.js';
import { EMAIL } from './config.js';

// A question-and-answer bot that runs entirely in the page: no server, no key, nothing sent anywhere.
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

export function createChat({ still, goTo, form }) {
  const root = document.querySelector('.chat'), open = root.querySelector('.chat-open'), panel = root.querySelector('.chat-panel');
  const log = root.querySelector('.chat-log'), picks = root.querySelector('.chat-picks'), write = root.querySelector('.chat-write');
  const asked = new Set();
  let started = false, turn = 0, step = -1, brief = {};

  const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
  const down = () => log.parentNode.scrollTo({ top: log.parentNode.scrollHeight, behavior: still ? 'auto' : 'smooth' });

  function mine(text) { log.append(make('p', 'chat-me', text)); down(); }

  async function say(lines, extra) {
    const now = ++turn;
    picks.replaceChildren();
    for (const line of lines) {
      const dots = make('p', 'chat-dots');
      dots.setAttribute('aria-hidden', 'true');
      dots.append(make('i'), make('i'), make('i'));
      log.append(dots); down();
      await wait(420);
      dots.remove();
      if (now !== turn) return false;
      log.append(make('p', 'chat-bot', line)); down();
    }
    if (extra) log.append(extra);
    return true;
  }

  function offer(list, cls = '') {
    picks.replaceChildren(...list.map(([text, act], i) => {
      const b = make('button', `chat-pick ${cls}`, text);
      b.type = 'button';
      b.style.setProperty('--n', i);
      b.addEventListener('click', () => act(text, b));
      return b;
    }));
    down();
  }

  function menu() {
    step = -1;
    const left = ANSWERS.filter((a) => !asked.has(a)), rest = left.length ? left : ANSWERS;
    offer([...rest.slice(0, 5).map((a) => [a.ask, () => { mine(a.ask); answer(a); }]), [START.ask, () => { mine(START.ask); begin(); }]]);
    picks.lastElementChild.classList.add('chat-go');
  }

  async function answer(a) {
    asked.add(a);
    let mail;
    if (a.email) { mail = make('a', 'chat-mail', EMAIL); mail.href = `mailto:${EMAIL}`; }
    if (!await say(a.say, mail)) return;
    if (!a.work) return menu();
    const see = (n) => (text) => { mine(text); showWork(n); };
    offer([['Our picks', see(0)], ...CATEGORIES.map((c, i) => [c, see(i + 1)])]);
  }

  async function showWork(n) {
    if (!await say([n ? 'Here they are. Scroll or drag to turn them.' : `Here are ${FEATURED.length} we picked. Scroll or drag to turn them.`])) return;
    menu();
    await wait(650);
    const tabs = document.querySelector('.tabs'), tab = tabs.children[n];
    tab.click();
    tabs.scrollLeft = tab.offsetLeft - 20;
    close(false);
    goTo('#work');
  }

  function begin() { step = 0; brief = {}; question(); }

  async function question() {
    const q = START.steps[step];
    if (!await say([q.say])) return;
    if (!q.many) return offer(q.options.map((o) => [o, () => { mine(o); reply(o); }]));
    const chosen = new Set();
    offer(q.options.map((o) => [o, (_, b) => {
      if (chosen.has(o)) chosen.delete(o); else chosen.add(o);
      b.setAttribute('aria-pressed', String(chosen.has(o)));
      next.disabled = !chosen.size;
    }]));
    [...picks.children].forEach((b) => b.setAttribute('aria-pressed', 'false'));
    const next = make('button', 'chat-pick chat-next', 'Next');
    next.type = 'button'; next.disabled = true;
    next.style.setProperty('--n', q.options.length);
    next.addEventListener('click', () => { const list = q.options.filter((o) => chosen.has(o)); mine(list.join(', ')); reply(list); });
    picks.append(next); down();
  }

  async function reply(value) {
    brief[START.steps[step].key] = value;
    if (++step < START.steps.length) return question();
    step = -1;
    const at = form.prefill(brief);
    if (!await say([START.done])) return;
    menu();
    await wait(900);
    close(false);
    goTo(at, () => form.focus());
  }

  // Typed questions: the answer sharing the most words wins.
  function find(text) {
    const words = text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    let best = null, top = 0;
    for (const a of [...ANSWERS, START]) {
      const known = a.words.split(' ');
      // Everyday words such as "do" or "what" count for less than the subject.
      const score = words.reduce((s, w) => s + (known.includes(w) ? (/^(what|do|how|when|new|day|work|kya|video|project|help|show)$/.test(w) ? 0.5 : 1) : 0), 0);
      const weight = score * (a === ANSWERS[0] ? 0.85 : 1); // the general answer gives way to a more exact one
      if (weight > top) { top = weight; best = a; }
    }
    return best;
  }

  write.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = write.elements.question, text = box.value.trim();
    if (!text) return box.focus();
    box.value = '';
    mine(text);
    step = -1;
    if (GREETING.test(text.replace(/[!.,\s]+$/, ''))) { if (await say(['Hello. What would you like to know?'])) menu(); return; }
    const hit = find(text);
    if (hit === START) begin();
    else if (hit) answer(hit);
    else if (await say(LOST)) menu();
  });

  function show() {
    root.classList.add('is-open');
    panel.inert = false;
    open.setAttribute('aria-expanded', 'true');
    // On a phone, focusing the text box would throw the keyboard over the answers.
    panel.focus({ preventScroll: true });
    if (!started) { started = true; say(HELLO).then((ok) => ok && menu()); }
  }
  function close(back = true) {
    root.classList.remove('is-open');
    panel.inert = true;
    open.setAttribute('aria-expanded', 'false');
    if (back) open.focus({ preventScroll: true });
  }
  open.addEventListener('click', show);
  root.querySelector('.chat-close').addEventListener('click', () => close());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-open')) close(); });

  return {
    // Out of the way of the opening buttons and of the form itself.
    place(on) { if (root.classList.contains('is-away') === on) root.classList.toggle('is-away', !on); },
  };
}
