import * as THREE from 'three';

// Shared geometry + materials keep the voxel scene lightweight on mobile.
const cube = new THREE.BoxGeometry(1, 1, 1);
const makeMat = (color, roughness = 0.9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });

function addInstances(parent, material, items) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(cube, material, items.length);
  mesh.frustumCulled = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  items.forEach((item, i) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.set(item.rx || 0, item.ry || 0, item.rz || 0);
    dummy.scale.set(item.sx || 1, item.sy || 1, item.sz || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (item.color) mesh.setColorAt(i, new THREE.Color(item.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  parent.add(mesh);
  return mesh;
}

export function createWorld(scene) {
  const root = new THREE.Group();
  root.name = 'RiftfallWorld';
  scene.add(root);

  const hemi = new THREE.HemisphereLight(0xdff5ff, 0x425b49, 1.65);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xffedcf, 2.15);
  sun.position.set(-32, 48, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -52;
  sun.shadow.camera.right = 52;
  sun.shadow.camera.top = 52;
  sun.shadow.camera.bottom = -52;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 125;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.035;
  root.add(sun);

  const fill = new THREE.DirectionalLight(0x9bc9d9, 0.55);
  fill.position.set(28, 16, -30);
  root.add(fill);

  const groundMat = makeMat('#526f59');
  const grassMats = [
    makeMat('#648b65'), makeMat('#73976a'), makeMat('#587e5d'),
    makeMat('#819c70'), makeMat('#496e55')
  ];
  const stoneMats = [makeMat('#65767a'), makeMat('#7d8986'), makeMat('#53656b')];
  const woodMat = makeMat('#79553c');
  const barkLight = makeMat('#a0784d');
  const leafMats = [makeMat('#2e6550'), makeMat('#397858'), makeMat('#4d8962')];
  const crystalMats = [
    new THREE.MeshStandardMaterial({ color: '#55c9c8', roughness: 0.22, metalness: 0.35, emissive: '#145b60', emissiveIntensity: 0.55, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#bd77e8', roughness: 0.2, metalness: 0.3, emissive: '#4d1d72', emissiveIntensity: 0.7, flatShading: true })
  ];

  // Island foundation and layered terrain shelves.
  const base = new THREE.Mesh(new THREE.BoxGeometry(104, 3, 104), groundMat);
  base.position.y = -1.65;
  base.receiveShadow = true;
  root.add(base);

  const terrain = grassMats.map(() => []);
  const pathBlocks = [];
  for (let x = -48; x <= 48; x += 4) {
    for (let z = -48; z <= 48; z += 4) {
      const distance = Math.hypot(x, z);
      if (distance > 48) continue;
      const ridge = Math.max(0, Math.sin(x * 0.115) * Math.cos(z * 0.12));
      const height = distance > 17 && ridge > 0.25 ? 0.35 + ridge * 1.25 : 0;
      const item = { x, y: -0.04 + height / 2, z, sx: 4.02, sy: 0.34 + height, sz: 4.02 };
      if (Math.abs(x) < 8 && Math.abs(z) < 8) pathBlocks.push({ ...item, color: '#71867d' });
      else terrain[(Math.abs(x * 7 + z * 3) % terrain.length)].push(item);
    }
  }
  terrain.forEach((items, i) => addInstances(root, grassMats[i], items));
  addInstances(root, stoneMats[0], pathBlocks);

  // Natural stepped cliffs around the island perimeter.
  const cliffItems = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const r = 46 + Math.sin(i * 2.1) * 1.5;
    const h = 3.5 + (i % 5) * 1.15;
    cliffItems.push({ x: Math.cos(a) * r, y: h / 2 - 0.2, z: Math.sin(a) * r, sx: 5.4, sy: h, sz: 5.2, ry: a });
  }
  addInstances(root, stoneMats[2], cliffItems);

  // Winding pale-stone trail from spawn toward the outer resource areas.
  const trailItems = [];
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    trailItems.push({ x: -4 + t * 24, y: 0.18, z: 4 + Math.sin(t * Math.PI * 2) * 5, sx: 2.7, sy: 0.18, sz: 1.65, ry: -0.25 });
  }
  addInstances(root, stoneMats[1], trailItems);

  // Spawn platform with layered trim and corner pylons.
  const platformMat = makeMat('#263e42', 0.62, 0.18);
  const trimMat = makeMat('#8de0bd', 0.38, 0.12);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(13, 0.72, 13), platformMat);
  platform.position.set(0, 0.12, 0);
  platform.castShadow = true; platform.receiveShadow = true; root.add(platform);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 11.6), trimMat);
  trim.position.set(0, 0.54, 0); root.add(trim);
  const spawnTop = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 10.8), makeMat('#506c60'));
  spawnTop.position.set(0, 0.64, 0); root.add(spawnTop);
  const pillarItems = [];
  for (const [x, z] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) {
    pillarItems.push({ x, y: 1.25, z, sx: 0.7, sy: 2.2, sz: 0.7 });
  }
  addInstances(root, stoneMats[1], pillarItems);

  // Tree clusters: varied silhouettes and layered crowns, batched by material.
  const trunks = [], crowns = [[], [], []], branches = [];
  for (let i = 0; i < 48; i++) {
    const angle = i * 2.399;
    const radius = 15 + ((i * 13) % 27);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 10 && Math.abs(z) < 10) continue;
    const height = 2.2 + (i % 4) * 0.35;
    trunks.push({ x, y: height / 2, z, sx: 0.62, sy: height, sz: 0.62 });
    branches.push({ x: x + 0.32, y: height * 0.7, z, sx: 0.9, sy: 0.28, sz: 0.3, rz: 0.35 });
    crowns[i % 3].push({ x, y: height + 0.45, z, sx: 2.55 + (i % 2) * 0.3, sy: 1.55, sz: 2.45 });
    crowns[(i + 1) % 3].push({ x: x + 0.35, y: height + 1.15, z: z - 0.18, sx: 1.7, sy: 1.25, sz: 1.8 });
  }
  addInstances(root, woodMat, trunks);
  addInstances(root, barkLight, branches);
  crowns.forEach((items, i) => addInstances(root, leafMats[i], items));

  // Boulder fields and mineral seams.
  const boulders = [[], [], []];
  const orePositions = [];
  for (let i = 0; i < 30; i++) {
    const angle = i * 2.17;
    const radius = 18 + ((i * 11) % 25);
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    const s = 1.25 + (i % 3) * 0.42;
    boulders[i % 3].push({ x, y: 0.55, z, sx: s * 1.55, sy: s, sz: s * 1.3, ry: i * 0.47, rz: 0.12 * (i % 3) });
    if (i % 4 === 0) orePositions.push({ x: x + 0.25, y: 1.25, z: z - 0.1, sx: 0.35, sy: 1.15, sz: 0.35, rz: 0.16 });
  }
  boulders.forEach((items, i) => addInstances(root, stoneMats[i], items));
  addInstances(root, crystalMats[0], orePositions);

  // Resource landmarks: distinct wood, granite, alloy and aether silhouettes.
  const resourceGroup = new THREE.Group();
  resourceGroup.name = 'ResourceLandmarks';
  root.add(resourceGroup);
  const landmarks = [
    { x: 13, z: -18, color: '#b57a49', type: 'tree' },
    { x: -19, z: -14, color: '#83908b', type: 'stone' },
    { x: 21, z: 15, color: '#58a9d2', type: 'alloy' },
    { x: -22, z: 19, color: '#c17be8', type: 'aether' }
  ];
  const animated = [];
  landmarks.forEach((node, index) => {
    const group = new THREE.Group();
    group.position.set(node.x, 0.25, node.z);
    resourceGroup.add(group);
    const material = index === 3 ? crystalMats[1] : index === 2 ? makeMat(node.color, 0.3, 0.45) : makeMat(node.color);
    const core = new THREE.Mesh(new THREE.BoxGeometry(index === 0 ? 1.4 : 1.1, index === 0 ? 3.2 : 2.3, index === 0 ? 1.4 : 1.1), material);
    core.position.y = index === 0 ? 1.6 : 1.15;
    core.castShadow = true; group.add(core);
    if (index === 0) {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.8), leafMats[1]);
      canopy.position.y = 3.2; canopy.castShadow = true; group.add(canopy);
    } else {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.8, 0.48), material);
      shard.position.set(0.75, 1.4, 0.2); shard.rotation.z = 0.22; shard.rotation.y = 0.45; group.add(shard);
      animated.push({ mesh: group, phase: index * 1.4 });
    }
  });

  // Water is opaque (no transparent sorting trails); animated surface gives life without ghosting.
  const waterMat = new THREE.MeshStandardMaterial({ color: '#3f9ca4', roughness: 0.28, metalness: 0.12 });
  const water = new THREE.Mesh(new THREE.BoxGeometry(16, 0.22, 11), waterMat);
  water.position.set(30, 0.02, -23);
  water.receiveShadow = true;
  root.add(water);

  // Distant layered mesas give the island a clear horizon and sense of scale.
  const mesaItems = [];
  for (let i = 0; i < 24; i++) {
    const x = -58 + i * 5;
    const h = 7 + (i % 5) * 2;
    mesaItems.push({ x, y: h / 2 - 1, z: -60, sx: 5.4, sy: h, sz: 7 });
  }
  addInstances(root, stoneMats[2], mesaItems);

  // Soft, sparse atmospheric motes; Points avoid hundreds of separate draw calls.
  const moteCount = 90;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = ((i * 37) % 86) - 43;
    motePositions[i * 3 + 1] = 1.8 + ((i * 17) % 18);
    motePositions[i * 3 + 2] = ((i * 53) % 86) - 43;
  }
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(moteGeometry, new THREE.PointsMaterial({ color: '#d4f5df', size: 0.11, transparent: true, opacity: 0.38, sizeAttenuation: true, depthWrite: false }));
  root.add(motes);

  return {
    update(dt) {
      const time = performance.now() * 0.001;
      animated.forEach(({ mesh, phase }) => {
        mesh.position.y = 0.25 + Math.sin(time * 1.25 + phase) * 0.16;
        mesh.rotation.y = Math.sin(time * 0.45 + phase) * 0.08;
      });
      water.position.y = 0.02 + Math.sin(time * 0.8) * 0.035;
      motes.rotation.y += dt * 0.012;
    },
    dispose() {
      root.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
          else object.material.dispose();
        }
      });
      scene.remove(root);
    }
  };
}
