import countries from './countries.json';
import { ENQUIRY_ENDPOINT, EMAIL } from './config.js';

const LABELS = {
  services: 'Needs', type: 'Video type', platform: 'Software', format: 'Shown on', footage: 'Footage ready', edits: 'Number of videos', deadline: 'Needed by',
  company: 'Company', website: 'Website', reference: 'Reference', instagram: 'Instagram', city: 'City', country: 'Country',
  name: 'Name', email: 'Email', phone: 'WhatsApp', discovery: 'Heard about us', message: 'Notes',
};
const DRAFT = 'capture-camera-brief';

export function createForm() {
  const form = document.querySelector('#enquiry-form'), done = document.querySelector('.handoff');
  const steps = [...form.querySelectorAll('[data-step]')], bar = form.querySelector('.progress'), status = form.querySelector('.form-status');
  const submit = form.querySelector('[data-submit]'), copy = done.querySelector('[data-copy]');
  let current = 0, busy = false;

  for (const [code, name, calling] of countries) {
    form.querySelector('[data-countries]').add(new Option(name, name));
    form.querySelector('[data-calling]').add(new Option(`${name} ${calling}`, `${code} ${calling}`));
  }
  submit.textContent = ENQUIRY_ENDPOINT ? 'Send enquiry' : 'Finish brief';

  function show(i, focus = true) {
    current = i;
    steps.forEach((s, n) => { s.hidden = n !== i; s.disabled = n !== i; });
    bar.setAttribute('aria-valuenow', String(i + 1));
    bar.firstElementChild.style.transform = `scaleX(${(i + 1) / steps.length})`;
    status.textContent = '';
    if (!focus) return;
    steps[i].querySelector('.step-title').focus({ preventScroll: true });
    if (form.getBoundingClientRect().top < 80) form.scrollIntoView({ block: 'start' });
  }

  function check(step) {
    status.textContent = '';
    for (const group of step.querySelectorAll('[data-choice]')) {
      const need = group.hasAttribute('data-choose-any') || group.querySelector('[required]');
      const bad = need && !group.querySelector(':checked');
      group.classList.toggle('bad', Boolean(bad));
      if (bad) {
        status.textContent = `Choose an answer for “${group.querySelector('legend').firstChild.textContent.trim()}”`;
        group.querySelector('input').focus();
        return false;
      }
    }
    return step.closest('form').reportValidity();
  }

  function collect() {
    // Disabled steps are left out of FormData, so read them all at once.
    steps.forEach((s) => { s.disabled = false; });
    const f = new FormData(form), one = (k) => String(f.get(k) ?? '').trim();
    steps.forEach((s, n) => { s.disabled = n !== current; });
    const data = {};
    for (const k of Object.keys(LABELS)) data[k] = one(k);
    data.services = f.getAll('services').join(', ');
    data.platform = f.getAll('platform').join(', ');
    data.name = `${one('firstName')} ${one('lastName')}`.trim();
    data.phone = `${one('callingCode').split(' ')[1] ?? ''} ${one('phone')}`.trim();
    return data;
  }

  function handOff(data) {
    const text = Object.entries(LABELS).filter(([k]) => data[k]).map(([k, l]) => `${l}: ${data[k]}`).join('\n');
    done.querySelector('h3').textContent = 'Your brief is ready';
    done.querySelector('p').textContent = `Your answers are already in the email. If it doesn’t open, copy them and write to ${EMAIL}.`;
    done.querySelector('[data-send]').href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Project enquiry from ${data.company || data.name}`)}&body=${encodeURIComponent(text)}`;
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy blocked by browser'; }
      setTimeout(() => { copy.textContent = 'Copy my answers'; }, 2200);
    };
    finish(true);
  }

  function finish(needsSending) {
    form.hidden = true;
    done.hidden = false;
    done.querySelector('.row').hidden = done.querySelector('[data-edit]').hidden = !needsSending;
    done.querySelector('h3').focus({ preventScroll: true });
    if (done.getBoundingClientRect().top < 80) done.scrollIntoView({ block: 'center' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !check(steps[current])) return;
    if (current < steps.length - 1) return show(current + 1);
    if (form.companyFax.value) return;
    const data = collect();
    if (!ENQUIRY_ENDPOINT) return handOff(data);
    busy = true; submit.disabled = true; submit.textContent = 'Sending…';
    try {
      const r = await fetch(ENQUIRY_ENDPOINT, { method: 'POST', body: JSON.stringify(data), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(String(r.status));
      done.querySelector('h3').textContent = 'Enquiry sent';
      done.querySelector('p').textContent = 'We have your brief and will reply by email.';
      form.reset();
      try { sessionStorage.removeItem(DRAFT); } catch { /* storage is optional */ }
      finish(false);
    } catch {
      status.textContent = `The enquiry didn’t go through. Try again, or email ${EMAIL}.`;
    } finally {
      busy = false; submit.disabled = false; submit.textContent = 'Send enquiry';
    }
  });

  form.addEventListener('change', (e) => {
    const g = e.target.closest('.bad');
    if (g) { g.classList.remove('bad'); status.textContent = ''; }
    // The calling code usually matches the country.
    if (e.target.name === 'country') {
      const c = countries.find((x) => x[1] === e.target.value);
      if (c && !form.callingCode.value) form.callingCode.value = `${c[0]} ${c[2]}`;
    }
  });
  form.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => show(current - 1)));
  done.querySelector('[data-edit]').addEventListener('click', () => { done.hidden = true; form.hidden = false; show(0); });

  // Keep a draft for this tab so a refresh doesn't lose the answers.
  const fields = () => [...form.elements].filter((el) => el.name && el.name !== 'companyFax');
  form.addEventListener('input', () => {
    try { sessionStorage.setItem(DRAFT, JSON.stringify(fields().map((el) => (/checkbox|radio/.test(el.type) ? el.checked : el.value)))); } catch { /* storage is optional */ }
  });
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null');
    if (saved) fields().forEach((el, i) => { if (/checkbox|radio/.test(el.type)) el.checked = saved[i] === true; else if (typeof saved[i] === 'string') el.value = saved[i]; });
  } catch { /* storage is optional */ }

  document.querySelectorAll('[data-need]').forEach((a) => a.addEventListener('click', () => {
    const box = [...form.querySelectorAll('[name=services]')].find((el) => el.value === a.dataset.need);
    if (box) { box.checked = true; if (!form.hidden) show(0, false); }
  }));
  show(0, false);

  return {
    // The chatbot hands over what it already asked. Returns the element to scroll to.
    prefill({ services, type, footage }) {
      if (form.hidden) { done.hidden = true; form.hidden = false; }
      form.querySelectorAll('[name=services]').forEach((el) => { el.checked = services.includes(el.value); });
      for (const [name, value] of [['type', type], ['footage', footage]]) form.querySelectorAll(`[name=${name}]`).forEach((el) => { el.checked = el.value === value; });
      form.querySelectorAll('.bad').forEach((el) => el.classList.remove('bad'));
      form.dispatchEvent(new Event('input'));
      show(1, false);
      return form;
    },
    focus() { steps[current].querySelector('.step-title').focus({ preventScroll: true }); },
  };
}
