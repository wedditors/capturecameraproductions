// Headlines are cut to length like clips: each line keeps the same size and
// is stretched on the font's width axis until it fills the measure.
const MIN = 50, MAX = 150;

function fitLine(line, width) {
  line.style.letterSpacing = '';
  let lo = MIN, hi = MAX;
  for (let i = 0; i < 9; i++) {
    const mid = (lo + hi) / 2;
    line.style.fontStretch = `${mid}%`;
    if (line.getBoundingClientRect().width > width) hi = mid; else lo = mid;
  }
  line.style.fontStretch = `${lo.toFixed(1)}%`;
  // Short lines that hit the widest setting take up the rest in spacing.
  const rest = width - line.getBoundingClientRect().width;
  if (lo > MAX - 1 && rest > 1) {
    const size = parseFloat(getComputedStyle(line).fontSize);
    line.style.letterSpacing = `${(Math.min(0.06, rest / size / (line.textContent.length - 1)) - 0.025).toFixed(4)}em`;
  }
}

export function fitAll() {
  for (const el of document.querySelectorAll('[data-fit]')) {
    el.classList.add('measuring');
    const width = el.clientWidth;
    el.querySelectorAll('.line').forEach((line) => fitLine(line, width));
    void el.offsetWidth;
    el.classList.remove('measuring');
  }
}
