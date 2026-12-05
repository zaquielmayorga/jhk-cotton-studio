const runway = document.querySelector('.runway');
const pin = runway.querySelector('.runway-pin');
const canvas = runway.querySelector('canvas');
const poster = runway.querySelector('.form-poster');
const hint = runway.querySelector('.exhibit-hint');
const browse = runway.querySelector('.form-link');
const links = [...runway.querySelectorAll('[data-form]')];
const staticLayout = matchMedia('(prefers-reduced-motion: reduce), (max-height: 590px)');
const turns = [0, 0, 0];
const tilt = [0, 0, 0];
const last = links.length - 1;
let selected = -1;
let scene;
let visible = false;
let position = 0;
let scrub = 0;
let posterPath = '';
function showView() {
  const name = links[selected].dataset.form;
  const yaw = turns[selected] + Math.max(-1, Math.min(1, scrub - selected)) * .7;
  const frame = (Math.round(yaw * 12 / Math.PI) % 24 + 24) % 24;
  const path = 'assets/turntable/' + name + '-' + frame + '.webp';
  if (posterPath !== path) {
    poster.src = path;
    posterPath = path;
  }
}
function useTurntable() {
  scene = null;
  canvas.hidden = false;
  canvas.classList.add('turntable-input');
  poster.hidden = false;
  hint.hidden = false;
  showView();
}

let ticket = 0;

function select(index) {
  if (selected === index) return;
  selected = index;
  const link = links[index];
  links.forEach((item, i) => {
    if (i === index) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  });
  browse.href = link.href;
  browse.textContent = 'Browse ' + link.textContent;
  poster.alt = link.textContent + ' on the turntable';
}
function schedule() {
  if (!ticket) ticket = requestAnimationFrame(paint);
}
function paint() {
  ticket = 0;
  if (!visible) return;
  if (!staticLayout.matches) {
    const bounds = runway.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    const progress = (top - bounds.top) / Math.max(1, bounds.height - pin.offsetHeight);
    const step = Math.max(0, Math.min(last, progress * last));
    scrub = step;
    select(Math.round(step));
    // Give each silhouette a hold, then move the plinths through the depth of the stage.
    const fraction = Math.max(0, Math.min(1, (step % 1 - .20) / .60));
    position = Math.floor(step) + fraction * fraction * (3 - 2 * fraction);
  }
  if (scene) {
    const angles = turns.map((angle, i) => angle + Math.max(-1, Math.min(1, scrub - i)) * .7);
    scene.draw(position, angles, tilt);
  } else showView();
}
function layout() {
  runway.toggleAttribute('data-pinned', !staticLayout.matches);
  if (staticLayout.matches) scrub = position = Math.max(0, selected);
  scene?.resize();
  schedule();
}
links.forEach((link, index) => link.addEventListener('click', event => {
  if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  if (staticLayout.matches) {
    scrub = position = index;
    select(index);
  } else {
    const top = scrollY + runway.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top);
    const travel = runway.offsetHeight - pin.offsetHeight;
    window.scrollTo({top:top + travel * index / last, behavior:'instant'});
  }
  schedule();
}));

let drag;
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || selected < 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {index:selected, id:e.pointerId, x:e.clientX, y:e.clientY, yaw:turns[selected], pitch:tilt[selected]};
});
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId || drag.index !== selected) return;
  turns[selected] = drag.yaw + (e.clientX - drag.x) * .014;
  tilt[selected] = Math.max(-.35, Math.min(.35, drag.pitch + (e.clientY - drag.y) * .003));
  schedule();
});
canvas.addEventListener('lostpointercapture', () => {drag = null;});
canvas.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  turns[selected] += e.key === 'ArrowRight' ? .24 : -.24;
  schedule();
});

const near = new IntersectionObserver(async entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  near.disconnect();
  try {
    const {createRunway} = await import('./runway-scene.js');
    scene = await createRunway(canvas);
    canvas.hidden = false;
    poster.hidden = true;
    hint.hidden = false;
    scene.resize();
    schedule();
  } catch {
    useTurntable();
  }
}, {rootMargin:'650px 0px'});
new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; schedule();}).observe(pin);
new ResizeObserver(layout).observe(runway.querySelector('.exhibit-scene'));
addEventListener('scroll', schedule, {passive:true});
staticLayout.addEventListener('change', layout);
canvas.addEventListener('webglcontextlost', useTurntable);
select(0);
layout();
near.observe(runway);
