import * as THREE from './assets/three.module.min.js';
import {loadGarment} from './garment-mesh.js';

const specimens = {
  urban: ['tee', 'cloth_tshirt_albedo.webp', '#899990'],
  sport: ['tee', 'cloth_tshirt_albedo.webp', '#d2bd96'],
  work: ['tee', 'cloth_tshirt_albedo.webp', '#62b6a4'],
  curves: ['polo', 'polo-fabric.webp', '#b62a6e']
};

// A patch follows the surface of the scrub top instead of intersecting the torso.
function makePocket(body) {
  const vertices = [];
  const faces = [];
  const ray = new THREE.Raycaster();
  const columns = 8;
  const rows = 7;
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const u = col / columns;
      const v = row / rows;
      const x = .08 + u * .30;
      const y = .37 - v * (.27 + .06 * (1 - 2 * Math.abs(u - .5)));
      ray.set(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObject(body)[0];
      vertices.push(x, y, (hit?.point.z ?? .22) + .008 + .009 * Math.sin(u*Math.PI));
      if (row && col) {
        const d = row * (columns + 1) + col;
        const a = d - columns - 2;
        faces.push(a, d, a+1, a, d-1, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:'#579f91',roughness:1,side:THREE.DoubleSide}));
}
async function loadSpecimen(key) {
  const body = await loadGarment(...specimens[key]);
  const geometry = body.geometry;
  geometry.computeBoundingBox();
  geometry.scale(...Array(3).fill(2 / (geometry.boundingBox.max.y - geometry.boundingBox.min.y)));
  const positions = geometry.getAttribute('position');
  for (let i=0; i<positions.count; i++) {
    let x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    if (key === 'urban') {
      x *= 1.11 + .12 * Math.exp(-((y + .33) ** 2) / .16);
      y -= .09 * Math.min(1, Math.abs(x) ** 2);
    } else if (key === 'sport') {
      x *= .94 + .07 * Math.tanh(y * 2);
      z *= .96;
    } else if (key === 'work') {
      const neckline = Math.max(0, 1 - Math.abs(x) / .32);
      const upperFront = THREE.MathUtils.smoothstep(y, .38, .82) * THREE.MathUtils.smoothstep(z, -.02, .17);
      y -= .34 * neckline * upperFront;
      x *= 1.04 + .12 * Math.exp(-((y + .38) ** 2) / .24);
    } else {
      x *= 1.06 + .18 * Math.exp(-((y + .34) ** 2) / .32);
      z *= 1.15;
    }
    positions.setXYZ(i, x, y, z);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  const garment = new THREE.Group();
  garment.add(body);
  if (key === 'work') garment.add(makePocket(body));
  return garment;
}

export function createLineViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  const camera = new THREE.OrthographicCamera(-1.3,1.3,1.3,-1.3,.01,20);
  camera.position.set(0,.1,4);
  camera.lookAt(0,0,0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff8e9','#acb4b1',1.8));
  const keyLight = new THREE.DirectionalLight('#fff7e8',2.2);
  keyLight.position.set(-2,3,3);
  const backLight = new THREE.DirectionalLight('#eaf4ff',1.55);
  backLight.position.set(2,2,-2);
  scene.add(keyLight,backLight);
  const cache = new Map();
  let active;
  let requested;
  let yaw = 0;
  let pitch = 0;
  function draw(angle = yaw, elevation = pitch) {
    yaw = angle; pitch = elevation;
    if (!active) return;
    active.rotation.set(.035 + pitch, -.27 + yaw, -.025);
    renderer.render(scene,camera);
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const half = Math.max(1.18,1.17/aspect);
    camera.top = half; camera.bottom = -half;
    camera.right = half * aspect; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    draw();
  }
  async function select(key) {
    requested = key;
    if (!cache.has(key)) cache.set(key,loadSpecimen(key));
    const garment = await cache.get(key);
    if (key !== requested) return;
    if (active) scene.remove(active);
    active = garment;
    scene.add(garment);
    resize();
  }
  return {select,draw,resize};
}
