import * as THREE from './assets/three.module.min.js';

import { loadGarment } from './garment-mesh.js';

export async function createViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 20);
  camera.position.set(0, .04, 4);
  camera.lookAt(0, 0, 0);
  const shirt = await loadGarment('tee', 'cloth_tshirt_albedo.webp', '#4c7a86');
  shirt.rotation.set(.03, -.3, -.045);
  scene.add(shirt, new THREE.HemisphereLight(0xfffaf0, 0x8b9b99, 2.4));
  const key = new THREE.DirectionalLight(0xfff9ed, 3);
  key.position.set(-2,3,3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4f5ff, 2);
  rim.position.set(2,1,-2);
  scene.add(rim);
  function render() { if (canvas.closest('dialog').open) renderer.render(scene, camera); }
  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(.39, .36 / aspect);
    camera.top = halfHeight; camera.bottom = -halfHeight;
    camera.right = halfHeight * aspect; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, yaw:shirt.rotation.y, pitch:shirt.rotation.x, id:e.pointerId};
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    shirt.rotation.y = drag.yaw + (e.clientX - drag.x) * .014;
    shirt.rotation.x = Math.max(-.65, Math.min(.65, drag.pitch + (e.clientY - drag.y) * .007));
    render();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    shirt.rotation.y += e.key === 'ArrowRight' ? .22 : -.22;
    render();
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {resize, setColour(value) { shirt.material.color.set(value); render(); }};
}
