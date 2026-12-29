import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = data;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = `data:${blob.type};base64,${Buffer.from(data).toString('base64')}`;
      this.onloadend?.();
    });
  }
};
const root = new URL('../public/model/', import.meta.url);
const manifest = JSON.parse(await fs.readFile(new URL('provenance.json', root), 'utf8'));
async function input(record) {
  const file = new URL(record.file, root);
  let bytes;
  try {
    bytes = await fs.readFile(file);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    const source = new URL(record.source);
    if (
      source.origin !== 'https://raw.githubusercontent.com' ||
      !source.pathname.startsWith(
        '/unitreerobotics/unitree_mujoco/' + manifest.revision + '/unitree_robots/go2/',
      )
    )
      throw Error('Unexpected mesh source');
    const response = await fetch(source);
    if (!response.ok) throw Error('Download failed: ' + record.file);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(bytes).digest('hex') !== record.sha256)
    throw Error('Unexpected file contents: ' + record.file);
  await fs.writeFile(file, bytes);
}
for (const record of [manifest.xml, ...manifest.assets]) await input(record);
const xml = await fs.readFile(new URL('go2.xml', root), 'utf8');
const attr = (s) => Object.fromEntries([...s.matchAll(/([\w]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const values = (s) => (s || '0 0 0').split(/\s+/).map(Number);
const palette = { metal: 0xc0c4c3, black: 0x202729, white: 0xe1e4df, gray: 0x9ca7a8 };
const materials = Object.fromEntries(
  Object.entries(palette).map(([name, color]) => [
    name,
    new THREE.MeshStandardMaterial({
      name,
      color,
      roughness: name === 'metal' ? 0.38 : 0.65,
      metalness: name === 'metal' ? 0.5 : 0.14,
    }),
  ]),
);
const loader = new OBJLoader();
const meshMap = new Map();
for (const file of [...xml.matchAll(/<mesh file="([^"]+)"/g)].map((m) => m[1])) {
  const group = loader.parse(await fs.readFile(new URL(file, root), 'utf8'));
  group.traverse((m) => {
    if (m.isMesh) m.geometry = mergeVertices(m.geometry);
  });
  meshMap.set(file.replace('.obj', ''), group);
}
const scene = new THREE.Group();
scene.name = 'Go2';
const section = xml.split('<worldbody>')[1].split('</worldbody>')[0];
const stack = [scene];
for (const tag of section.match(/<[^>]+>/g)) {
  const a = attr(tag);
  if (tag.startsWith('</body')) {
    stack.pop();
    continue;
  }
  if (tag.startsWith('<body ')) {
    const g = new THREE.Group();
    g.name = a.name;
    g.position.fromArray(values(a.pos));
    if (a.name === 'base_link') g.position.z = 0.32;
    g.userData.part = a.name.endsWith('_foot') ? 'feet' : a.name === 'base_link' ? 'chassis' : 'motors';
    stack.at(-1).add(g);
    if (!tag.endsWith('/>')) stack.push(g);
  } else if (tag.startsWith('<geom ') && a.class === 'visual' && a.mesh) {
    const g = meshMap.get(a.mesh).clone();
    g.name = a.mesh;
    g.position.fromArray(values(a.pos));
    if (a.quat) {
      const [w, x, y, z] = values(a.quat);
      g.quaternion.set(x, y, z, w).normalize();
    }
    g.userData.part = a.mesh === 'foot' ? 'feet' : a.mesh.startsWith('base') ? 'chassis' : 'motors';
    g.traverse((m) => {
      if (m.isMesh) {
        m.material = materials[a.material] || materials.gray;
        m.userData.part = g.userData.part;
      }
    });
    stack.at(-1).add(g);
  }
}
for (const id of ['FL', 'FR', 'RL', 'RR']) {
  scene.getObjectByName(`${id}_thigh`).rotation.y = 0.8;
  scene.getObjectByName(`${id}_calf`).rotation.y = -1.6;
}
scene.rotation.x = -Math.PI / 2;
const result = await new GLTFExporter().parseAsync(scene, { binary: true });
if (createHash('sha256').update(Buffer.from(result)).digest('hex') !== manifest.generated.sha256)
  throw Error('Model differs from the reviewed output');
await fs.writeFile(new URL('go2.glb', root), Buffer.from(result));
console.log(`Official Go2 model prepared: ${(result.byteLength / 1e6).toFixed(2)} MB`);
