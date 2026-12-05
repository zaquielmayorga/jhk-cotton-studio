import * as THREE from './assets/three.module.min.js';

export async function loadGarment(meshName, textureName, colour) {
  const meshRequest = fetch(new URL('./assets/' + meshName + '-mesh.json', import.meta.url)).then(response => {
    if (!response.ok) throw new Error('Garment geometry unavailable');
    return response.json();
  });
  const textureRequest = textureName
    ? new THREE.TextureLoader().loadAsync(new URL('./assets/' + textureName, import.meta.url).href)
    : null;
  const [data, texture] = await Promise.all([meshRequest, textureRequest]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  geometry.setIndex(data.index);
  geometry.center();
  if (texture) {
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  const material = new THREE.MeshStandardMaterial({map:texture, color:colour, roughness:.97, side:THREE.DoubleSide});
  return new THREE.Mesh(geometry, material);
}
