const one = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const section = one('.film');
const pin = one('.pin');
const portrait = one('.portrait');
const film = one('#model-film');
const ctx = film.getContext('2d');
const track = one('.track i');
const frames = new Map();
let desired = 12;
let painted = -1;
let pending = false;
let pointer = 0;

// The pinned-stage progress calculation follows the Scrolltide scroll-engine pattern.
function requestPaint() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paint);
  }
}
function preload(index) {
  if (frames.has(index)) return;
  const image = new Image();
  frames.set(index, image);
  image.onload = () => { if (index === desired || painted < 0) requestPaint(); };
  image.src = 'assets/turn/' + String(index).padStart(2, '0') + '.webp';
}
function paint() {
  pending = false;
  const rect = section.getBoundingClientRect();
  const header = one('.nav').offsetHeight;
  const progress = Math.max(0, Math.min(1, (header - rect.top) / Math.max(1, rect.height - pin.offsetHeight)));
  desired = reduced.matches ? 12 : Math.round(12 + progress * 46);
  preload(desired);
  const image = frames.get(desired);
  if (ctx && image.complete && image.naturalWidth && painted !== desired) {
    ctx.clearRect(0, 0, film.width, film.height);
    ctx.drawImage(image, 0, 0);
    film.classList.add('ready');
    painted = desired;
  }
  if (!reduced.matches && rect.bottom > header && rect.top < innerHeight) {
    for (let step = 1; step <= 3; step++) {
      if (desired + step <= 58) preload(desired + step);
      if (desired - step >= 12) preload(desired - step);
    }
    portrait.style.transform = 'translateX(calc(-50% + ' + (pointer * 5).toFixed(2) + 'px)) scale(' + (1 + progress * .08).toFixed(4) + ')';
  } else portrait.style.transform = '';
  track.style.transform = 'scaleX(' + (.08 + .92 * progress) + ')';
}
section.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !reduced.matches) {
    pointer = e.clientX / innerWidth * 2 - 1;
    requestPaint();
  }
});
for (const name of ['scroll', 'resize', 'pageshow']) addEventListener(name, requestPaint, { passive:true });
reduced.addEventListener('change', requestPaint);
requestPaint();

const menu = one('.mobile-menu');
const toggle = one('.menu-toggle');
function closeMenu() {
  menu.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open menu');
}
toggle.addEventListener('click', () => {
  if (!menu.hidden) return closeMenu();
  menu.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-label', 'Close menu');
});
menu.addEventListener('click', closeMenu);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) {closeMenu();toggle.focus();} });
matchMedia('(min-width:651px)').addEventListener('change', closeMenu);
const dialog = one('#studio');
const colours = [['Petrol Blue','#4c7a86'],['Burgundy','#843a4d'],['Forest Green','#325345'],['Mustard','#af842e'],['Black','#343639']];
let viewer;
let selected = 0;
let loading;
function select(index) {
  selected = index;
  const [name, value] = colours[index];
  one('#colour-name').textContent = name;
  [...one('.swatches').children].forEach((el, i) => el.setAttribute('aria-pressed', index === i));
  viewer?.setColour(value);
}
colours.forEach(([name, value], i) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label', name);
  button.title = name;
  button.style.setProperty('--swatch', value);
  button.addEventListener('click', () => select(i));
  one('.swatches').append(button);
});
select(0);
async function openStudio() {
  closeMenu();
  dialog.showModal();
  document.documentElement.style.overflowY = 'hidden';
  try {
    loading ??= import('./viewer.js').then(module => module.createViewer(one('#garment')));
    viewer = await loading;
    viewer.setColour(colours[selected][1]);
    viewer.resize();
  } catch {
    one('#garment').hidden = true;
    one('.fallback').hidden = false;
    one('.viewer-hint').textContent = 'ON MODEL';
    one('.details fieldset').hidden = true;
    one('.study-note').textContent = 'The 3D viewer is unavailable in this browser. The official product sheet includes colours and sizes.';
  }
}
document.querySelectorAll('.open-studio').forEach(button => button.addEventListener('click', openStudio));
one('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { document.documentElement.style.overflowY = ''; requestPaint(); });
