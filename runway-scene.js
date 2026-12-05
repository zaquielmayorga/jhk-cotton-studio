import * as THREE from './assets/three.module.min.js';
import { loadGarment } from './garment-mesh.js';

const materials = [
  ['tee', 'cloth_tshirt_albedo.webp', '#d08065'],
  ['sweat', 'sweat-fabric.webp', '#9fac89'],
  ['polo', 'polo-fabric.webp', '#e4c990']
];

export async function createRunway(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const garments = await Promise.all(materials.map(([name, texture, colour]) => loadGarment(name, texture, colour)));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 40);
  scene.add(new THREE.HemisphereLight('#fff8e9', '#77968d', 1.8));
  const key = new THREE.DirectionalLight('#fff1db', 2.1);
  key.position.set(-2.2, 4.2, 3.5);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {left:-4, right:4, top:3, bottom:-3});
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = .018;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#d2f2ef', 2.15);
  rim.position.set(2, 2, -2);
  scene.add(rim);

  const plinthGeometry = new THREE.CylinderGeometry(1.32, 1.33, .13, 96);
  const plinthMaterial = new THREE.MeshStandardMaterial({color:'#48615c', roughness:.74});
  const baseGeometry = new THREE.CylinderGeometry(1.26, 1.25, .085, 96);
  const baseMaterial = new THREE.MeshStandardMaterial({color:'#1d3536', roughness:.8});
  const stands = garments.map(shirt => {
    const group = new THREE.Group();
    shirt.geometry.computeBoundingBox();
    const size = shirt.geometry.boundingBox.getSize(new THREE.Vector3());
    shirt.scale.setScalar(Math.min(2.44 / size.y, 2.4 / size.x));
    shirt.position.y = -.96 + size.y * shirt.scale.y / 2;
    shirt.castShadow = true;
    const plinth = new THREE.Mesh(plinthGeometry, plinthMaterial);
    plinth.position.y = -1.23;
    plinth.receiveShadow = true;
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = -1.33;
    group.add(shirt, plinth, base);
    scene.add(group);
    return group;
  });
  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    const distance = Math.max(5.55, 4.85 / camera.aspect);
    camera.position.set(0, .88, distance);
    camera.lookAt(0, .03, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  function draw(position, turns, tilt) {
    stands.forEach((stand, index) => {
      const offset = index - position;
      stand.position.set(offset * 4.9, -.12 * Math.abs(offset), -1.7 * Math.abs(offset));
      stand.visible = Math.abs(offset) < 1.1;
      garments[index].rotation.set(.045 + tilt[index], -.28 + turns[index] + offset * .9, -.028);
    });
    renderer.render(scene, camera);
  }
  return {resize, draw};
}
