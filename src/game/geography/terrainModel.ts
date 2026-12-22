import * as THREE from 'three';
import { referenceWorldLayout as layout } from '../../world/data/referenceWorld.ts';
import { terrainHeight, mountainFootprint } from '../../world/data/referenceEnvironment.ts';
import { createSurface } from '../rendering/materials.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mountainSurface, offsetShore, shoreRibbon } from './environmentGeometry.ts';
import { createCoastalDetails } from './landscapeDetails.ts';

const shape=(polygon:readonly (readonly number[])[])=>new THREE.Shape(polygon.map(([x,z])=>new THREE.Vector2(x,-z)));
export function createTainanEnvironment(){
  const root=new THREE.Group();root.name='reference-virtual-geography';root.userData.sourceCRS='authored-reference-canvas';root.userData.terrainStatus='stylized-no-DEM';
  const grass=createSurface('grass',{simple:true,color:'#a3c966'}),earth=createSurface('grass',{simple:true,color:'#629c65'});
  for(const material of [grass,earth])material.fog=false;
  // Broad colour patches plus small-scale grain, in world space (no repeat seams).
  grass.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 groundXZ;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ngroundXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 groundXZ;').replace('#include <color_fragment>',`#include <color_fragment>
      float meadow=sin(groundXZ.x*.012+sin(groundXZ.y*.019)*1.7)*cos(groundXZ.y*.014+sin(groundXZ.x*.02));
      float blade=sin(groundXZ.x*.41+groundXZ.y*.23)*cos(groundXZ.y*.36-groundXZ.x*.18);
      diffuseColor.rgb *= 1.0+.13*meadow+.035*blade;
      diffuseColor.rgb += vec3(.023,.016,-.009)*smoothstep(.05,.85,meadow);`);
  };
  grass.customProgramCacheKey=()=> 'reference-meadow-v1';
  const landShape=shape(layout.coastline);
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(landShape,{depth:13,bevelEnabled:false,steps:1}),[grass,earth]);body.rotation.x=-Math.PI/2;body.position.y=-13.15;body.name='reference-island-land';body.receiveShadow=true;root.add(body);
  // Explicit triangulated top also covers installed ExtrudeGeometry variants
  // whose non-bevel path emits side walls without end caps.
  const top=new THREE.Mesh(new THREE.ShapeGeometry(landShape),grass);top.rotation.x=-Math.PI/2;top.position.y=-.14;top.name='reference-island-top';top.receiveShadow=true;root.add(top);
  const beachMaterial=createSurface('tile',{simple:true,color:'#ffffff',vertexColors:true});beachMaterial.side=THREE.DoubleSide;beachMaterial.fog=false;
  const innerBeach=offsetShore(layout.coastline,p=>p[0]<-750?24:11);
  const beach=new THREE.Mesh(shoreRibbon(layout.coastline,innerBeach,-.11,'#f1d99c','#faedbc'),beachMaterial);beach.name='reference-coastal-beach';root.add(beach);
  const water=createSurface('water',{simple:true,color:'#209fbc'});water.fog=false;water.roughness=.44;water.envMapIntensity=.24;
  const waterTime={value:0};root.userData.waterTime=waterTime;
  water.onBeforeCompile=shader=>{shader.uniforms.coastTime=waterTime;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 coastUV;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ncoastUV=(modelMatrix*vec4(transformed,1.)).xz;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 coastUV;uniform float coastTime;').replace('#include <color_fragment>',`#include <color_fragment>
    float swell=sin(coastUV.x*.014+coastUV.y*.023+sin(coastUV.y*.009)*2.+coastTime*.5);
    float ripple=sin(coastUV.x*.027-coastUV.y*.063+sin(coastUV.x*.021)*1.3-coastTime*.8);
    float glint=smoothstep(.81,.98,ripple)*smoothstep(.15,.9,swell);
    diffuseColor.rgb *= .97+.065*swell+.035*ripple;
    diffuseColor.rgb += vec3(.10,.13,.12)*glint;`);};
  water.customProgramCacheKey=()=> 'reference-water-v3';
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(18000,18000),water);sea.rotation.x=-Math.PI/2;sea.position.y=-3.8;sea.name='reference-turquoise-ocean';root.add(sea);
  const near=offsetShore(layout.coastline,-9),middle=offsetShore(layout.coastline,-42),far=offsetShore(layout.coastline,-100);
  const shoalMaterial=water.clone();shoalMaterial.color.set('#ffffff');shoalMaterial.vertexColors=true;shoalMaterial.side=THREE.DoubleSide;
  shoalMaterial.onBeforeCompile=water.onBeforeCompile;shoalMaterial.customProgramCacheKey=()=> 'reference-shallows-v3';
  const shoalRibbons=[shoreRibbon(far,middle,-3.74,'#209fbc','#54c5c3'),shoreRibbon(middle,near,-3.73,'#54c5c3','#99dcc8'),shoreRibbon(near,layout.coastline,-3.72,'#99dcc8','#b8e5cf')];
  const shoalGeometry=mergeGeometries(shoalRibbons);shoalRibbons.forEach(g=>g.dispose());
  const shoals=new THREE.Mesh(shoalGeometry,shoalMaterial);shoals.name='reference-coastal-shallows';root.add(shoals);
  // Two soft crests travel toward shore. One ribbon and one shared clock; no
  // textures, particles, or additional scene/renderer are needed.
  const foamMaterial=new THREE.ShaderMaterial({uniforms:{coastTime:waterTime},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 shoreUV;void main(){shoreUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 shoreUV;uniform float coastTime;void main(){
      float progress=fract(shoreUV.y*2.-coastTime*.065+sin(shoreUV.x*.012)*.06);
      float crest=smoothstep(.76,.90,progress)*(1.-smoothstep(.93,1.,progress));
      float edge=smoothstep(0.,.12,shoreUV.y)*(1.-smoothstep(.84,1.,shoreUV.y));
      gl_FragColor=vec4(.90,1.,.96,crest*edge*(.24+.10*sin(shoreUV.x*.05+coastTime*.2)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const foam=new THREE.Mesh(shoreRibbon(middle,layout.coastline,-3.56,'#ffffff','#ffffff'),foamMaterial);foam.name='reference-shore-break';root.add(foam);
  const hillsGeometry=mountainSurface(mountainFootprint,terrainHeight);
  const hillMaterial=createSurface('grass',{simple:true,vertexColors:true,color:'#ffffff'});hillMaterial.flatShading=true;hillMaterial.fog=false;
  const hillMesh=new THREE.Mesh(hillsGeometry,hillMaterial);hillMesh.name='reference-eastern-mountains';root.add(hillMesh);
  const farmSoil=createSurface('grass',{simple:true,color:'#b5a262'}),pondBank=createSurface('tile',{simple:true,color:'#ded5a2'});
  const pondWater=water.clone();pondWater.color.set('#478d91');pondWater.onBeforeCompile=water.onBeforeCompile;pondWater.customProgramCacheKey=water.customProgramCacheKey;
  const stripeBatches:[THREE.BufferGeometry[],THREE.BufferGeometry[]]=[[],[]];
  for(const plot of layout.ruralPlots){
    const bank=new THREE.Mesh(new THREE.ShapeGeometry(shape(plot.polygon)),plot.kind==='fishpond'?pondBank:farmSoil);bank.rotation.x=-Math.PI/2;bank.position.y=-.04;bank.name=plot.id;root.add(bank);
    if(plot.kind==='fishpond'){
      const cx=plot.polygon.reduce((sum,p)=>sum+p[0]/plot.polygon.length,0),cz=plot.polygon.reduce((sum,p)=>sum+p[1]/plot.polygon.length,0);
      const pond=new THREE.Mesh(new THREE.ShapeGeometry(shape(plot.polygon.map(p=>[cx+(p[0]-cx)*.85,cz+(p[1]-cz)*.85]))),pondWater);pond.rotation.x=-Math.PI/2;pond.position.y=-.02;pond.name=`${plot.id}-water`;root.add(pond);
    }else{
      const [a,b,c,d]=plot.polygon;
      for(let i=0;i<9;i++){
        const u=(i+.15)/9,v=(i+.58)/9,lerp=(p:number[],q:number[],t:number)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
        const rowShape=shape([lerp(a,b,u),lerp(a,b,v),lerp(d,c,v),lerp(d,c,u)]);
        const geometry=new THREE.ExtrudeGeometry(rowShape,{depth:1.05,bevelEnabled:false});geometry.rotateX(-Math.PI/2);geometry.translate(0,-.01,0);stripeBatches[i%2].push(geometry);
        // Some installed ExtrudeGeometry builds emit side walls but no caps.
        // An explicit top keeps the raised crops visible from above.
        const cap=new THREE.ShapeGeometry(rowShape).toNonIndexed();cap.rotateX(-Math.PI/2);cap.translate(0,1.041,0);stripeBatches[i%2].push(cap);
      }
    }
  }
  stripeBatches.forEach((geometries,i)=>{const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geometry,createSurface('grass',{simple:true,color:i?'#6c9e3a':'#98b849'}));mesh.name=`reference-farm-rows-${i}`;root.add(mesh);});
  root.add(createCoastalDetails());
  root.userData.triangles=0;root.traverse(child=>{if(child instanceof THREE.Mesh){child.castShadow=false;root.userData.triangles+=(child.geometry.index?.count??child.geometry.getAttribute('position').count)/3;}});
  return root;
}
