import { createElement, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { headquartersChristmasTree } from '../data/city.ts';
import { disposeModels } from './assets/GameAssets.ts';

export function createHeadquartersChristmasTree() {
  const root = new THREE.Group();
  root.name = 'headquarters-christmas-tree-model';
  root.userData.height = headquartersChristmasTree.height;

  const foliageGeometry = new THREE.ConeGeometry(1, 1, 16);
  const foliageMaterial = new THREE.MeshStandardMaterial({ color: '#15553b', roughness: 0.9 });
  const foliage = new THREE.InstancedMesh(foliageGeometry, foliageMaterial, 6);
  foliage.name = 'christmas-tree-foliage';
  const tiers = [
    { y: 3.1, radius: 5.8, height: 5.2 },
    { y: 5.4, radius: 5.1, height: 5.1 },
    { y: 7.7, radius: 4.35, height: 5 },
    { y: 10, radius: 3.55, height: 4.8 },
    { y: 12.2, radius: 2.75, height: 4.5 },
    { y: 14.3, radius: 1.9, height: 4.2 },
  ];
  const foliageTransform = new THREE.Object3D();
  tiers.forEach((tier, index) => {
    foliageTransform.position.set(0, tier.y, 0);
    foliageTransform.scale.set(tier.radius, tier.height, tier.radius);
    foliageTransform.updateMatrix();
    foliage.setMatrixAt(index, foliageTransform.matrix);
    foliage.setColorAt(index, new THREE.Color(index % 2 ? '#1b6645' : '#104b35'));
  });
  foliage.instanceMatrix.needsUpdate = true;
  if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;
  foliage.castShadow = true;
  foliage.receiveShadow = true;
  root.add(foliage);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.55, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: '#62432c', roughness: 1 }),
  );
  trunk.name = 'christmas-tree-trunk';
  trunk.position.y = 1.3;
  trunk.castShadow = true;
  root.add(trunk);

  const ornamentCount = 54;
  const ornament = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.29, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.58, roughness: 0.24 }),
    ornamentCount,
  );
  ornament.name = 'christmas-tree-ornaments';
  const ornamentColors = ['#b52f35', '#d2a84f', '#f0d79a', '#8e242b'];
  const ornamentTransform = new THREE.Object3D();
  for (let i = 0; i < ornamentCount; i++) {
    const row = Math.floor(i / 6), angle = i * 2.399963;
    const y = 2.8 + row * 1.43;
    const radius = Math.max(0.35, 5.2 * (1 - y / 18));
    ornamentTransform.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const size = 0.78 + (i % 4) * 0.09;
    ornamentTransform.scale.setScalar(size);
    ornamentTransform.updateMatrix();
    ornament.setMatrixAt(i, ornamentTransform.matrix);
    ornament.setColorAt(i, new THREE.Color(ornamentColors[i % ornamentColors.length]));
  }
  ornament.instanceMatrix.needsUpdate = true;
  if (ornament.instanceColor) ornament.instanceColor.needsUpdate = true;
  root.add(ornament);

  const lightCount = 144;
  const lights = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.095, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#fff2ca', emissive: '#ffb646', emissiveIntensity: 1.25, roughness: 0.3 }),
    lightCount,
  );
  lights.name = 'christmas-tree-warm-lights';
  const lightTransform = new THREE.Object3D();
  for (let i = 0; i < lightCount; i++) {
    const y = 1.8 + i * 0.099;
    const angle = i * 0.38;
    const radius = Math.max(0.25, 5.5 * (1 - y / 18));
    lightTransform.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    lightTransform.updateMatrix();
    lights.setMatrixAt(i, lightTransform.matrix);
  }
  lights.instanceMatrix.needsUpdate = true;
  root.add(lights);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? 0.48 : 1.1;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.18, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.06, bevelThickness: 0.06 }),
    new THREE.MeshStandardMaterial({ color: '#d9ad54', metalness: 0.8, roughness: 0.28, emissive: '#6e4b16', emissiveIntensity: 0.12 }),
  );
  star.name = 'christmas-tree-gold-star';
  star.position.set(0, 17.45, 0);
  star.rotation.y = Math.PI / 8;
  star.castShadow = true;
  root.add(star);

  const gifts = [
    { x: -4.8, z: 1.3, sx: 1.45, sy: 0.95, sz: 1.15 },
    { x: -3.4, z: 4.1, sx: 1.2, sy: 0.8, sz: 1.1 },
    { x: -1.5, z: 5.1, sx: 1.35, sy: 1.05, sz: 1.1 },
    { x: 1.5, z: 5.1, sx: 1.1, sy: 0.85, sz: 1.35 },
    { x: 3.8, z: 3.7, sx: 1.45, sy: 1.25, sz: 1.25 },
    { x: 4.9, z: 0.6, sx: 1.25, sy: 0.95, sz: 1.1 },
    { x: 3.2, z: -3.8, sx: 1.25, sy: 0.85, sz: 1.25 },
    { x: -3.6, z: -3.7, sx: 1.3, sy: 0.95, sz: 1.15 },
  ];
  const giftColors = ['#9b3038', '#d7c6a0', '#6f2830', '#b48b45'];
  const giftBox = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }),
    gifts.length,
  );
  giftBox.name = 'christmas-tree-gifts';
  const giftRibbon = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#d9bd77', metalness: 0.35, roughness: 0.42 }),
    gifts.length * 2,
  );
  giftRibbon.name = 'christmas-tree-gift-ribbons';
  const giftTransform = new THREE.Object3D();
  gifts.forEach((gift, index) => {
    giftTransform.position.set(gift.x, gift.sy / 2, gift.z);
    giftTransform.scale.set(gift.sx, gift.sy, gift.sz);
    giftTransform.rotation.y = index * 0.31;
    giftTransform.updateMatrix();
    giftBox.setMatrixAt(index, giftTransform.matrix);
    giftBox.setColorAt(index, new THREE.Color(giftColors[index % giftColors.length]));

    giftTransform.position.y = gift.sy + 0.018;
    giftTransform.scale.set(gift.sx * 0.12, 0.035, gift.sz);
    giftTransform.updateMatrix();
    giftRibbon.setMatrixAt(index * 2, giftTransform.matrix);
    giftTransform.scale.set(gift.sx, 0.035, gift.sz * 0.12);
    giftTransform.updateMatrix();
    giftRibbon.setMatrixAt(index * 2 + 1, giftTransform.matrix);
  });
  giftBox.instanceMatrix.needsUpdate = true;
  if (giftBox.instanceColor) giftBox.instanceColor.needsUpdate = true;
  giftRibbon.instanceMatrix.needsUpdate = true;
  giftBox.castShadow = true;
  giftRibbon.castShadow = true;
  root.add(giftBox, giftRibbon);

  return root;
}

export function HeadquartersChristmasTree() {
  const host = useRef<THREE.Group>(null);
  useEffect(() => {
    const tree = createHeadquartersChristmasTree();
    host.current?.add(tree);
    return () => {
      host.current?.remove(tree);
      tree.traverse(node => {
        if (node instanceof THREE.InstancedMesh) node.dispose();
      });
      disposeModels([tree]);
    };
  }, []);
  return createElement('group', {
    ref: host,
    name: 'headquarters-christmas-tree',
    position: [headquartersChristmasTree.x, 0, headquartersChristmasTree.z],
    rotation: [0, headquartersChristmasTree.rotation, 0],
    userData: { collision: true, decoration: 'christmas-tree' },
  });
}
