import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, InstancedMesh, Raycaster, Vector3 } from 'three';
import { createTainanEnvironment } from '../src/game/geography/terrainModel.ts';
import { createReferenceRoadModel } from '../src/game/geography/roadModel.ts';
import { referenceWorldLayout as layout, roads } from '../src/world/data/referenceWorld.ts';
import { insideLand, insideOpenedArea } from '../src/world/systems/worldAccess.ts';
import { disposeModels } from '../src/game/assets/GameAssets.ts';

test('coastal landmarks use approved reference positions outside drivable areas and fit terrain budget',()=>{
  const world=createTainanEnvironment();world.updateMatrixWorld(true);
  try{
    for(const id of ['lighthouse','sailboat']){
      const reference=layout.decorations.find(p=>p.id===id),object=world.getObjectByName(`reference-${id}`);
      assert(object);const v=object.getWorldPosition(new Vector3());assert.deepEqual([v.x,v.z],reference.position);
      const bounds=new Box3().setFromObject(object);
      assert(bounds.max.y>20);
      for(const x of [bounds.min.x,v.x,bounds.max.x])for(const z of [bounds.min.z,v.z,bounds.max.z]){
        assert(!insideOpenedArea(x,z),`${id} overlaps playable surface`);
        assert.equal(insideLand(x,z),id==='lighthouse');
      }
    }
    const [a,b,c,d]=layout.ruralPlots[0].polygon,u=.04;
    const sample=[0,1].map(i=>(a[i]+(b[i]-a[i])*u+d[i]+(c[i]-d[i])*u)/2);
    const ray=new Raycaster(new Vector3(sample[0],20,sample[1]),new Vector3(0,-1,0));
    assert(ray.intersectObject(world.getObjectByName('reference-farm-rows-0')).some(h=>h.point.y>1),'raised crop rows have a real top surface');
    assert(world.userData.triangles<20000,`terrain triangles: ${world.userData.triangles}`);
    for(const id of ['reference-island-top','reference-coastal-shallows','reference-eastern-mountains','reference-farm-rows-0','reference-farm-rows-1'])assert(world.getObjectByName(id));
  } finally{disposeModels([world]);}
});

test('road marking refresh does not change the active road segments',()=>{
  const model=createReferenceRoadModel();
  try{
    const markings=model.getObjectByName('reference-road-markings');assert(markings instanceof InstancedMesh);assert(markings.count>10&&markings.count<1000);
    assert.deepEqual(model.userData.roadSegments,roads.map(({id,from,to,width,sourceEdgeId})=>({id,from,to,width,sourceEdgeId})));
  }finally{model.traverse(n=>{if(n instanceof InstancedMesh)n.dispose();});disposeModels([model]);}
});
