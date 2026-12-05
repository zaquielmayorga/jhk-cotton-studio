const section = document.querySelector('#lines');
const pin = section.querySelector('.lookbook');
const gallery = section.querySelector('.line-gallery');
const cards = [...gallery.querySelectorAll('.line-spread')];
const links = [...section.querySelectorAll('[data-line]')];
const cta = section.querySelector('#line-link');
const staticLayout = matchMedia('(prefers-reduced-motion: reduce), (max-height:590px)');
const turns = cards.map(() => 0);
const pitch = cards.map(() => 0);
const canvas = document.createElement('canvas');
canvas.className = 'sample-live';
canvas.setAttribute('aria-hidden', 'true');
let viewer;
let active = -1;
let loaded = -1;
let position = 0;
let visible = false;
let frame = 0;
let drag;
let manualIndex = 0;

function showPoster(i, angle) {
  const view = (Math.round(angle * 12 / Math.PI) % 24 + 24) % 24;
  const path = 'assets/line-views/' + cards[i].dataset.look + '-' + view + '.webp';
  const img = cards[i].querySelector('.sample-poster');
  if (img.getAttribute('src') !== path) img.src = path;
}
function loseViewer() {
  viewer = null;
  loaded = -1;
  canvas.remove();
  for (const card of cards) card.querySelector('.sample-poster').hidden = false;
  schedule();
}
async function loadActive(i) {
  loaded = -1;
  if (!viewer) return;
  const sample = cards[i].querySelector('.look-sample');
  canvas.hidden = true;
  sample.append(canvas);
  try {
    await viewer.select(cards[i].dataset.look);
    if (i !== active || !viewer) return;
    loaded = i;
    canvas.hidden = false;
    viewer.resize();
    viewer.draw(turns[i],pitch[i]);
    sample.querySelector('.sample-poster').hidden = true;
    schedule();
  } catch { loseViewer(); }
}
function select(i) {
  if (i === active) return;
  active = i;
  cards.forEach((card,j) => {
    card.setAttribute('aria-hidden',String(i !== j));
    const sample = card.querySelector('.look-sample');
    sample.tabIndex = i === j ? 0 : -1;
    sample.setAttribute('role','group');
    sample.setAttribute('aria-label', links[j].textContent + ' 3D sample. Drag or use left and right arrow keys to rotate.');
    card.querySelector('.sample-poster').hidden = false;
    if (j === i) links[j].setAttribute('aria-current','true');
    else links[j].removeAttribute('aria-current');
  });
  cta.href = links[i].href;
  cta.textContent = 'Explore ' + links[i].textContent;
  loadActive(i);
}
function travel() {
  return Math.max(1,section.offsetHeight - pin.offsetHeight);
}
function draw() {
  frame = 0;
  if (!visible) return;
  const top = parseFloat(getComputedStyle(pin).top) || 0;
  const progress = Math.max(0,Math.min(1,(top-section.getBoundingClientRect().top)/travel()));
  const raw = staticLayout.matches ? manualIndex : progress * (cards.length-1);
  // Brief holds keep the catalogue spread readable between turns.
  const blend = Math.max(0,Math.min(1,(raw % 1 - .12)/.76));
  position = Math.floor(raw) + blend*blend*(3-2*blend);
  select(Math.round(position));
  for (const [i,card] of cards.entries()) {
    let offset = i-position;
    if (offset > cards.length/2) offset -= cards.length;
    if (offset < -cards.length/2) offset += cards.length;
    const distance = Math.abs(offset);
    const yaw = -Math.max(-1,Math.min(1,offset))*43;
    card.style.transform = 'translate(-50%,-50%) translateX('+ (offset*91) +'%) translateZ('+ (-distance*180) +'px) rotateY('+yaw+'deg)';
    card.style.zIndex = String(Math.round(100-distance*30));
    card.style.opacity = String(Math.max(0,Math.min(1,1.92-distance)));
    card.style.pointerEvents = distance > 1.5 ? 'none' : '';
  }
  const angle = turns[active] + (raw-active)*.65;
  if (loaded === active && viewer) viewer.draw(angle,pitch[active]);
  else showPoster(active,angle);
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function goTo(i) {
  manualIndex = Math.max(0,Math.min(cards.length-1,i));
  if (!staticLayout.matches) {
    const start = scrollY + section.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top);
    window.scrollTo({top:start + travel()*manualIndex/(cards.length-1),behavior:'instant'});
  }
  schedule();
}
links.forEach((link,i) => link.addEventListener('click',e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  goTo(i);
}));
gallery.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || active < 0) return;
  const card = e.target.closest('.line-spread');
  if (!card) return;
  const i = cards.indexOf(card);
  drag = {id:e.pointerId,x:e.clientX,y:e.clientY,i,start:active,yaw:turns[i],pitch:pitch[i],
          rotate:i===active && !!e.target.closest('.look-sample')};
  gallery.setPointerCapture(e.pointerId);
});
gallery.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId || !drag.rotate || drag.i !== active) return;
  turns[active] = drag.yaw + (e.clientX-drag.x)*.017;
  pitch[active] = Math.max(-.35,Math.min(.35,drag.pitch+(e.clientY-drag.y)*.004));
  schedule();
});
gallery.addEventListener('pointerup', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  if (!drag.rotate && Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)) {
    goTo((drag.start + (dx<0?1:-1) + cards.length) % cards.length);
  } else if (drag.i !== active && Math.hypot(dx,dy)<10) goTo(drag.i);
  drag = null;
});
gallery.addEventListener('lostpointercapture',() => {drag=null;});
gallery.addEventListener('keydown', e => {
  if (!e.target.closest('.look-sample') || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  turns[active] += e.key === 'ArrowRight' ? .26 : -.26;
  schedule();
});
function layout() {
  manualIndex = Math.max(0,active);
  section.toggleAttribute('data-pinned',!staticLayout.matches);
  viewer?.resize();
  schedule();
}
const near = new IntersectionObserver(async entries => {
  if (!entries.some(entry=>entry.isIntersecting)) return;
  near.disconnect();
  try {
    const {createLineViewer} = await import('./line-samples.js');
    viewer = createLineViewer(canvas);
    await loadActive(active);
  } catch { loseViewer(); }
},{rootMargin:'500px 0px'});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(pin);
canvas.addEventListener('webglcontextlost',loseViewer);
addEventListener('scroll',schedule,{passive:true});
staticLayout.addEventListener('change',layout);
new ResizeObserver(layout).observe(gallery);
section.dataset.ready = '';
select(0);
layout();
near.observe(section);
