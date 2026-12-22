import { OrthographicCamera, Vector3, type BufferGeometry } from 'three';
import { buildings, fountain } from '../../data/city.ts';
import { findRoadRoute } from '../../data/roadNetwork.ts';
import { referenceWorldLayout as layout, roads, roadNodes, secondaryBuildings } from '../data/referenceWorld.ts';
import { mountainFootprint, terrainHeight } from '../data/referenceEnvironment.ts';
import { createReferenceRoadModel } from '../../game/geography/roadModel.ts';
import { mountainSurface } from '../../game/geography/environmentGeometry.ts';

export type XYZ = [number,number,number];
type XZ = readonly number[];
type Face = {points:XYZ[]; fill:string; stroke?:string; id?:string};
export type GreyboxView = 'top'|'oblique'|'site';
export const WIDTH=1200, HEIGHT=800;
const floor = (p:XZ,y=0):XYZ=>[p[0],y,p[1]];
const ring = (points:readonly XZ[],y=0)=>points.map(p=>floor(p,y));
export const greyboxBuildings=buildings.map(b=>({
  id:b.id,name:b.name,center:[b.x,b.z] as [number,number],rotation:b.rotation??0,
  width:b.halfX*2,depth:b.halfZ*2,height:b.height,
  facility:layout.facilityAnchors.find(f=>f.buildingId===b.id),
}));
export const greyboxRoads=roads;
export const greyboxNodes=roadNodes;
const byId=new Map(roadNodes.map(n=>[n.id,n.point]));
export function footprint(b:typeof greyboxBuildings[number],y=0):XYZ[]{
  const c=Math.cos(b.rotation),s=Math.sin(b.rotation);
  return [[-b.width/2,-b.depth/2],[b.width/2,-b.depth/2],[b.width/2,b.depth/2],[-b.width/2,b.depth/2]].map(([x,z])=>[b.center[0]+x*c+z*s,y,b.center[1]+z*c-x*s]);
}
export function boxFaces(b:typeof greyboxBuildings[number]):Face[]{
  const bottom=footprint(b),top=footprint(b,b.height),primary=!!b.facility||b.id==='headquarters';
  const shades=primary?['#a1a9a8','#8e9897','#a9b1ae','#bac0be']:['#aeb4b1','#8f9995','#b3bbb7','#c5cbc7'];
  const faces:Face[]=bottom.map((p,i)=>({points:[top[i],top[(i+1)%4],bottom[(i+1)%4],p],fill:shades[i],stroke:'#65716f',id:b.id}));
  faces.push({points:[...top].reverse(),fill:primary?'#f0f1eb':'#d8ddda',stroke:'#66716f',id:b.id});
  return faces;
}
function triangles(geometry:BufferGeometry):XYZ[][]{
  const pos=geometry.getAttribute('position'),idx=geometry.index,count=idx?.count??pos.count,result:XYZ[][]=[];
  for(let t=0;t<count;t+=3)result.push([0,1,2].map(i=>{
    const k=idx?idx.getX(t+i):t+i;return [pos.getX(k),pos.getY(k),pos.getZ(k)];
  }));
  return result;
}
export function createGreyboxGeometry(){
  // Use the exact road surfaces from the game, including actual junction joins.
  const roadModel=createReferenceRoadModel();
  const paving=triangles((roadModel.getObjectByName('reference-road-paving') as import('three').Mesh).geometry);
  const asphalt=triangles((roadModel.getObjectByName('reference-road-asphalt') as import('three').Mesh).geometry);
  roadModel.traverse(o=>{if('geometry' in o){(o as import('three').Mesh).geometry.dispose();const m=(o as import('three').Mesh).material;for(const material of Array.isArray(m)?m:[m])material.dispose();}});
  const hills=mountainSurface(mountainFootprint,terrainHeight),mountains=triangles(hills);
  hills.dispose();
  return {paving,asphalt,mountains,boxes:greyboxBuildings.flatMap(boxFaces)};
}
export type GreyboxGeometry=ReturnType<typeof createGreyboxGeometry>;
export function getSiteInfo(id:string){
  const building=greyboxBuildings.find(b=>b.id===id)!;
  const secondary=secondaryBuildings.find(b=>b.id===id);
  const node=building.facility?.arrivalNode??secondary?.roadNode;
  const route=node?findRoadRoute(layout.playerSpawn.roadNode,node):[];
  const distance=route.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-route[i][0],p[1]-route[i][1]),0);
  const nearby=building.facility?layout.roadEdges.filter(e=>e.kind!=='access'&&(e.from===building.facility!.roadConnection||e.to===building.facility!.roadConnection)).map(e=>e.width):[];
  return {building,arrival:building.facility?.arrival??secondary?.arrival,entrance:building.facility?.entrance,route,distance,roadWidth:nearby.length?Math.max(...nearby):null};
}
export function greyboxCamera(view:GreyboxView,selected:string,zoom=1,azimuth=0){
  const selectedBuilding=greyboxBuildings.find(b=>b.id===selected)!;
  const target=view==='site'?new Vector3(selectedBuilding.center[0],0,selectedBuilding.center[1]):new Vector3(0,0,0);
  const halfW=(view==='site'?110:1640)/zoom,halfH=halfW*HEIGHT/WIDTH;
  const camera=new OrthographicCamera(-halfW,halfW,halfH,-halfH,.1,15000);
  if(view==='top'){camera.position.copy(target).add(new Vector3(0,4000,0));camera.up.set(0,0,-1);}
  else {const angle=azimuth*Math.PI/180;camera.position.copy(target).add(new Vector3(Math.sin(angle)*2500,2600,Math.cos(angle)*2500));}
  camera.lookAt(target);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  return camera;
}
export type ScreenPoint={x:number;y:number;z:number};
export function project(p:XYZ,camera:OrthographicCamera):ScreenPoint{
  const v=new Vector3(...p).project(camera);return {x:(v.x+1)*WIDTH/2,y:(1-v.y)*HEIGHT/2,z:v.z};
}
const path=(points:XYZ[],camera:OrthographicCamera,close=true)=>points.map((p,i)=>{const v=project(p,camera);return (i?'L':'M')+v.x.toFixed(2)+','+v.y.toFixed(2);}).join('')+(close?'Z':'');
function visibleFace(points:XYZ[],camera:OrthographicCamera){
  const p=points.slice(0,3).map(v=>project(v,camera));
  return (p[1].x-p[0].x)*(p[2].y-p[0].y)-(p[1].y-p[0].y)*(p[2].x-p[0].x);
}
const averageDepth=(points:XYZ[],camera:OrthographicCamera)=>points.reduce((n,p)=>n+project(p,camera).z,0)/points.length;
function mountainColor(points:XYZ[]){
  const [a,b,c]=points.map(p=>new Vector3(...p));const n=b.sub(a).cross(c.sub(a)).normalize();
  const shade=Math.round(142+Math.max(0,n.dot(new Vector3(-.45,.8,.32).normalize()))*69);
  return 'rgb('+shade+','+(shade+4)+','+(shade+1)+')';
}
const ellipse=(center:XZ,rx:number,rz:number,y:number)=>Array.from({length:64},(_,i)=>floor([center[0]+Math.cos(i*Math.PI/32)*rx,center[1]+Math.sin(i*Math.PI/32)*rz],y));
export function renderGreybox(geometry:GreyboxGeometry,view:GreyboxView,selected:string,zoom=1,azimuth=0){
  const camera=greyboxCamera(view,selected,zoom,azimuth);
  const sel=getSiteInfo(selected);
  const faces=geometry.boxes.filter(f=>visibleFace(f.points,camera)<-1e-6).sort((a,b)=>averageDepth(b.points,camera)-averageDepth(a.points,camera));
  // Terrain and buildings occupy different authored regions; draw flat ground, lifted mountain surfaces,
  // and depth-sorted block faces in that order. No terrain elevation or building size is exaggerated.
  const mountains=geometry.mountains.filter(p=>visibleFace(p,camera)<-1e-6).sort((a,b)=>averageDepth(b,camera)-averageDepth(a,camera));
  const b=layout.worldBounds;
  const grid:XYZ[][]=[];
  for(let x=b.minX;x<=b.maxX;x+=256)grid.push([floor([x,b.minZ],.2),floor([x,b.maxZ],.2)]);
  for(let z=b.minZ;z<=b.maxZ;z+=256)grid.push([floor([b.minX,z],.2),floor([b.maxX,z],.2)]);
  const roadPath=(ps:XYZ[][])=>ps.map(p=>path(p,camera)).join('');
  return {
    land:path(ring(layout.coastline,-.14),camera),
    outline:path(ring([[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]],0),camera),
    plots:layout.ruralPlots.map(p=>({id:p.id,kind:p.kind,d:path(ring(p.polygon,.02),camera)})),
    campus:layout.facilityAnchors.map(f=>({id:f.facilityId,d:path(ring(f.campusPolygon,.01),camera)})),
    plaza:path(ellipse(layout.centralHeadquarters.center,layout.centralHeadquarters.plazaRadii[0],layout.centralHeadquarters.plazaRadii[1],.02),camera),
    fountain:path(ellipse([fountain.x,fountain.z],fountain.radius,fountain.halfZ,.15),camera),
    paving:roadPath(geometry.paving),asphalt:roadPath(geometry.asphalt),
    roadLines:roads.map(r=>path([floor(byId.get(r.from)!, .12),floor(byId.get(r.to)!, .12)],camera,false)).join(''),
    mountains:mountains.map(p=>({d:path(p,camera),color:mountainColor(p)})),
    boxes:faces.map(f=>({d:path(f.points,camera),fill:f.fill,stroke:f.stroke,id:f.id})),
    selectedFootprint:path(footprint(sel.building,.18),camera),
    grid:grid.map(p=>path(p,camera,false)).join(''),
    route:sel.route.length?path(ring(sel.route,.2),camera,false):'',
    markers:greyboxBuildings.filter(b=>b.facility||b.id==='headquarters').map(b=>({id:b.id,label:b.facility?b.facility.missionOrder?''+b.facility.missionOrder:'島':'總',name:b.name,...project([b.center[0],b.height,b.center[1]],camera)})),
    arrival:sel.arrival?project(floor(sel.arrival,.2),camera):null,
    entrance:sel.entrance?project(floor(sel.entrance,.2),camera):null,
    spawn:project(floor([layout.playerSpawn.x,layout.playerSpawn.z],.2),camera),
    scale:WIDTH/(camera.right-camera.left)*(view==='site'?25:256),
    scaleValue:view==='site'?25:256,
    northAngle:(()=>{const a=project([0,0,0],camera),b=project([0,0,-100],camera);return Math.atan2(b.x-a.x,a.y-b.y)*180/Math.PI;})(),
  };
}
export type GreyboxFrame=ReturnType<typeof renderGreybox>;
export const greyboxSummary={buildings:greyboxBuildings.length,roads:roads.length,nodes:roadNodes.length,sites:layout.facilityAnchors.length,width:layout.worldBounds.maxX-layout.worldBounds.minX,depth:layout.worldBounds.maxZ-layout.worldBounds.minZ};
