import test from 'node:test';
import assert from 'node:assert/strict';
import { buildings } from '../src/data/city.ts';
import { referenceWorldLayout as layout, roads,roadNodes } from '../src/world/data/referenceWorld.ts';
import { createGreyboxGeometry,renderGreybox,greyboxCamera,project,footprint,getSiteInfo,greyboxBuildings,greyboxSummary } from '../src/world/debug/greyboxModel.ts';
const geo=createGreyboxGeometry();
const near=(a,b)=>Math.abs(a-b)<1e-5;

test('greybox preserves every active building, world position, exact dimension and rotation',()=>{
  assert.equal(greyboxBuildings.length,buildings.length);
  assert.equal(greyboxSummary.width,layout.worldBounds.maxX-layout.worldBounds.minX);
  assert.equal(greyboxSummary.depth,layout.worldBounds.maxZ-layout.worldBounds.minZ);
  for(const b of greyboxBuildings){
    const original=buildings.find(s=>s.id===b.id);
    assert.deepEqual(b.center,[original.x,original.z]);
    assert.deepEqual([b.width,b.depth,b.height,b.rotation],[original.halfX*2,original.halfZ*2,original.height,original.rotation??0]);
    const corners=footprint(b);
    assert(near(Math.hypot(corners[1][0]-corners[0][0],corners[1][2]-corners[0][2]),b.width));
    assert(near(Math.hypot(corners[2][0]-corners[1][0],corners[2][2]-corners[1][2]),b.depth));
  }
  assert.equal(new Set(greyboxBuildings.map(b=>b.id)).size,114);
});
test('all six configured positions and road routes remain shared, including the independent island',()=>{
  assert.equal(greyboxSummary.roads,roads.length);assert.equal(greyboxSummary.nodes,roadNodes.length);
  assert.equal(greyboxSummary.sites,6);
  for(const f of layout.facilityAnchors){
    const info=getSiteInfo(f.buildingId);assert.deepEqual(info.building.center,f.center);
    assert.deepEqual(info.arrival,f.arrival);assert.deepEqual(info.entrance,f.entrance);
    assert.deepEqual(info.route[0],[layout.playerSpawn.x,layout.playerSpawn.z]);
    assert.deepEqual(info.route.at(-1),f.arrival.map(n=>Math.round(n*1e6)/1e6));
    assert(info.distance>0);assert(info.roadWidth>0);
    const actual=footprint(info.building).map(([x,,z])=>[x,z]);
    actual.forEach((p,j)=>{assert(near(p[0],f.collision.polygon[j][0]));assert(near(p[1],f.collision.polygon[j][1]));});
  }
  const h=getSiteInfo('headquarters');assert.deepEqual(h.building.center,layout.centralHeadquarters.center);
});
test('actual road triangles and mountain geometry have finite coordinates and valid heights',()=>{
  assert(geo.asphalt.length>1000);assert(geo.paving.length===geo.asphalt.length);
  assert(geo.mountains.length>100);
  assert(geo.asphalt.flat(2).every(Number.isFinite));assert(geo.mountains.flat(2).every(Number.isFinite));
  assert(geo.mountains.some(p=>p.some(v=>v[1]>150)));
  assert.equal(geo.boxes.length,greyboxBuildings.length*5);
});
test('orthographic plan scale is exact and north-up; 3D view exposes roofs and sides',()=>{
  const f=renderGreybox(geo,'top','xinying');
  assert.equal(f.boxes.length,114);assert.equal(f.markers.length,7);
  assert(near(f.northAngle,0));
  const c=greyboxCamera('top','xinying'),a=project([0,0,0],c),b=project([256,0,0],c),n=project([0,0,-256],c);
  assert(near(b.x-a.x,f.scale));assert(near(a.y-n.y,f.scale));assert.equal(a.y,b.y);
  const oblique=renderGreybox(geo,'oblique','xinying');
  assert(oblique.boxes.length>f.boxes.length);
  assert(oblique.boxes.filter(b=>b.id==='xinying').length>=2);
  const close=renderGreybox(geo,'site','yuguang-community-center',1,30);
  assert(close.scaleValue===25);assert(close.northAngle>15);
  assert(close.markers.some(m=>m.id==='yuguang-community-center'&&m.x>0&&m.x<1200&&m.y>0&&m.y<800));
  assert(close.route.startsWith('M'));assert(![close.land,close.asphalt,close.route].join('').includes('NaN'));
});
