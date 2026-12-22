import * as THREE from 'three';
import { referenceWorldLayout as layout } from '../../world/data/referenceWorld.ts';
import { createSurface } from '../rendering/materials.ts';

/** Small, original low-poly landmarks at the approved reference coordinates.
 * Decorative only: the existing coastal access boundary remains authoritative. */
export function createCoastalDetails() {
  const group = new THREE.Group();group.name='reference-coastal-details';
  const cream=createSurface('plaster',{simple:true,color:'#fff4d5'}),red=createSurface('plaster',{simple:true,color:'#d76c4a'}),dark=createSurface('metal',{simple:true,color:'#485e59'}),glass=createSurface('glass',{simple:true,color:'#8cd1cb'}),wood=createSurface('tile',{simple:true,color:'#b87945'});
  const lighthouse=layout.decorations.find(p=>p.id==='lighthouse')!;
  const tower=new THREE.Group();tower.name='reference-lighthouse';tower.position.set(lighthouse.position[0],-.1,lighthouse.position[1]);
  const cylinder=(parent:THREE.Group,top:number,bottom:number,h:number,y:number,mat:THREE.Material,segments=12)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,segments),mat);mesh.position.y=y;parent.add(mesh);return mesh;
  };
  cylinder(tower,8,9,2,1,cream);cylinder(tower,5.6,6.9,12,8,cream);cylinder(tower,5.1,5.6,5,16.5,red);cylinder(tower,4.6,5.1,10,24,cream);
  cylinder(tower,7.6,6,2,30,dark);cylinder(tower,4.5,4.5,6,34,glass,8);cylinder(tower,.4,6,5,39.5,red,12);
  const rail=new THREE.Mesh(new THREE.TorusGeometry(6.9,.28,5,24),dark);rail.rotation.x=Math.PI/2;rail.position.y=32.3;tower.add(rail);
  const door=new THREE.Mesh(new THREE.BoxGeometry(2,4,.8),dark);door.position.set(0,3,6.6);tower.add(door);group.add(tower);
  const sailboat=layout.decorations.find(p=>p.id==='sailboat')!;
  const boat=new THREE.Group();boat.name='reference-sailboat';boat.position.set(sailboat.position[0],-3.6,sailboat.position[1]);boat.rotation.y=-.55;
  const deck=new THREE.Mesh(new THREE.SphereGeometry(1,12,6),wood);deck.scale.set(5.4,1.6,14);deck.position.y=.9;boat.add(deck);
  cylinder(boat,.18,.24,25,13.3,dark,6);
  const sailMaterial=cream.clone();sailMaterial.side=THREE.DoubleSide;
  const sail=(vertices:number[])=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();boat.add(new THREE.Mesh(geo,sailMaterial));};
  sail([.4,2,-1,.4,25,0,1.5,3,11]);sail([-.3,3,-1,-.3,20,-1,-1.2,3,-10]);group.add(boat);
  return group;
}
