import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { Box3 } from 'three';
import sharp from 'sharp';
import { buildings, obstacles, fountain, streetFurniture, chairperson, headquartersChristmasTree } from '../src/data/city.ts';
import { roads, roadNodes, streetJunctions, CITY_LIMIT, SPAWN } from '../src/data/roadNetwork.ts';
import { locations } from '../src/data/locations.ts';
import { explorationLocations } from '../src/data/explorationLocations.ts';
import { entrancePortals } from '../src/data/entrancePortals.ts';
import { lohasIslandTrees } from '../src/data/lohasIsland.ts';
import { referenceWorldLayout as layout, secondaryBuildings, parkedProps } from '../src/world/data/referenceWorld.ts';
import { environmentTrees, mountainFootprint, terrainHeight, worldMap } from '../src/world/data/referenceEnvironment.ts';
import { createTainanEnvironment } from '../src/game/geography/terrainModel.ts';
import { disposeModels } from '../src/game/assets/GameAssets.ts';
import { modelFiles } from '../src/game/assets/modelManifest.ts';
import { CAR_RADIUS } from '../src/game/collision/collisionSystem.ts';
import { WHEELCHAIR_RADIUS, BOARDING_RADIUS } from '../src/game/vehicle/wheelchairController.ts';
import { CAREGIVER_OFFSET, CAREGIVER_RADIUS } from '../src/game/vehicle/caregiverPose.ts';

const folder='docs/world-layout', artifacts='.test-artifacts/world-layout';
await mkdir(folder,{recursive:true});await mkdir(artifacts,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const optional=async file=>{try{return JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));}catch{return null;}};
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const sourceTexts=new Map();
function source(file,symbol){
  if(!sourceTexts.has(file))sourceTexts.set(file,readFileSync(file,'utf8'));
  const lines=sourceTexts.get(file).split(/\r?\n/),pattern=new RegExp(`\\b${symbol}\\b`);
  const declaration=lines.findIndex(l=>l.includes('export ')&&pattern.test(l));
  const line=declaration>=0?declaration:lines.findIndex(l=>pattern.test(l));
  return {path:file,symbol,line:line>=0?line+1:null};
}
const sources=(...pairs)=>pairs.map(([file,symbol])=>source(file,symbol));
const citySource=()=>sources(['src/data/city.ts','buildings'],['src/world/data/referenceWorld.ts','secondaryBuildings']);
const layoutSource=symbol=>source('src/world/data/referenceWorldLayout.ts',symbol);
const nodeMap=new Map(roadNodes.map(n=>[n.id,n.point]));
const bounds=layout.worldBounds;
const modelSources={
  daihe:'src/game/DaiheCenterBuilding.tsx',annan:'src/game/AnnanCenterBuilding.tsx',xinying:'src/game/XinyingCenterBuilding.tsx',
  longshan:'src/game/QiguCenterBuilding.tsx',yihe:'src/game/QiguCenterBuilding.tsx','yuguang-community-center':'src/game/LohasIslandBuilding.tsx',
  headquarters:'src/game/HeadquartersBuilding.tsx',clinic:'src/game/ClinicBuilding.tsx',
};
const currentTriggers=[
  ...locations.map((l,index)=>({id:`mission-${l.id}`,kind:'mission-arrival',facilityId:l.id,missionOrder:index+1,position:l.arrival,radius:l.radius,conditions:'Only the current mission advances; Euclidean distance <= radius. No speed condition in hasArrived.',sources:sources(['src/data/locations.ts','locations'],['src/game/missions/missionSystem.ts','hasArrived'])})),
  ...explorationLocations.flatMap(l=>[
    {id:`discover-${l.id}`,kind:'discovery',facilityId:l.facilityId??l.id,position:l.position,radius:l.discoveryRadius,conditions:'Observe player presence within radius; independent of mainline.',sources:sources(['src/data/explorationLocations.ts','explorationLocations'],['src/stores/exploration.ts','createExplorationStore'])},
    {id:`interact-${l.id}`,kind:'interaction',facilityId:l.facilityId??l.id,position:l.position,radius:l.interactionRadius,conditions:'Previously discovered, available player, stopped (abs(speed) <= 0.0001), explicit interaction.',sources:sources(['src/data/explorationLocations.ts','explorationLocations'],['src/stores/exploration.ts','createExplorationStore'])},
  ]),
];
const terrain=createTainanEnvironment();terrain.updateMatrixWorld(true);
const renderedTerrain=terrain.children.filter(x=>x.isMesh).map(mesh=>{
  const box=new Box3().setFromObject(mesh);
  return {name:mesh.name||'unnamed',position:mesh.getWorldPosition(mesh.position.clone()).toArray(),bounds:{min:box.min.toArray(),max:box.max.toArray()},triangles:(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3,sources:sources(['src/game/geography/terrainModel.ts','createTainanEnvironment'])};
});
const terrainTriangles=terrain.userData.triangles;disposeModels([terrain]);
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(`${dir}/${e.name}`):`${dir}/${e.name}`))).flat();}
const allAssets=[...(await walk('public')),...(await walk('art')),'world.glb'].filter(p=>/\.(glb|gltf|png|webp|jpg|jpeg|hdr|blend|svg)$/i.test(p)).sort();
const assetInventory=[];
for(const file of allAssets){
  const bytes=await readFile(file),ext=path.extname(file).toLowerCase();
  const record={path:file,type:ext.slice(1),bytes:bytes.length,sha256:hash(bytes),status:file.startsWith('art/')?'authoring-or-reference-not-loaded-by-active-scene':'available-review-consumer',sources:[{path:file}]};
  if(ext==='.glb'){
    try{const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));record.glb={version:bytes.readUInt32LE(4),meshes:doc.meshes?.length??0,nodes:doc.nodes?.length??0,animations:doc.animations?.length??0,extensionsRequired:doc.extensionsRequired??[]};}catch{record.status='pendingReview-invalid-or-unsupported-glb';}
  }
  if(['.png','.webp','.jpg','.jpeg'].includes(ext)){try{const m=await sharp(bytes).metadata();record.image={width:m.width,height:m.height};}catch{record.image={status:'unknown'};}}
  if(file==='public/assets/optimized/lohas_building_reference.glb')record.status='active-headquarters-loader';
  if(file==='public/assets/optimized/lohas_service_van.glb')record.status='active-service-van-loader';
  if(file.startsWith('public/assets/branding/'))record.status='active-clinic-signage';
  if(file.endsWith('.hdr'))record.status='active-lighting-environment';
  if(file.startsWith('public/assets/textures/'))record.status='active-browser-WebP-when-non-simple-material; Node-tools-use-procedural-DataTexture';
  if(file==='world.glb'||file==='public/grandpa_wheelchair.glb'||file==='public/grandma_wheelchair.glb')record.status='available-not-imported-by-current-main-scene';
  assetInventory.push(record);
}
const missingOptionalModels=Object.entries(modelFiles).filter(([,file])=>!existsSync(`public/assets/models/${file}`)).map(([key,file])=>({key,path:`public/assets/models/${file}`,status:'missing-uses-existing-procedural-fallback',sources:sources(['src/game/assets/modelManifest.ts','modelFiles'],['src/game/assets/GameAssets.ts','GameAssets'])}));
const browser=await optional(`${artifacts}/browser-validation.json`),deployment=await optional(`${artifacts}/deployment-audit.json`);
const observedReferenceHash=hash(await readFile(layout.referenceSource.path));
const snapshot={
  schemaVersion:1,stage:'STEP 2A',generatedAt:new Date().toISOString(),
  provenance:{project:'lohas-loop',repositoryRoot:git('rev-parse','--show-toplevel'),head:git('rev-parse','HEAD'),branch:git('branch','--show-current'),worktreeStatus:git('status','--short'),basis:'Active normal-game imports in this local worktree, including pre-existing uncommitted Christmas tree changes. Runtime measured data is separate; local data is not asserted identical to the deployed site.',entrySources:sources(['src/App.tsx','App'],['src/game/City.tsx','City']),deploymentAudit:deployment??{status:'pendingReview'},sourceHashes:[]},
  referenceImage:{...layout.referenceSource,observedSha256:observedReferenceHash,matchesDeclaredSha256:observedReferenceHash===layout.referenceSource.sha256,sources:[layoutSource('referenceSource')]},
  coordinateSystem:{axes:{east:'+X',north:'-Z',up:'+Y'},positionArrays:'[X,Z] unless explicitly positionXYZ; Three.js positionXYZ=[X,Y,Z]',yaw:'radians; local +Z front => world [sin(yaw),cos(yaw)]',units:'game units, used as metres by game HUD; not surveyed real-world metres',referenceScale:{xUnitsPerPixel:(bounds.maxX-bounds.minX)/layout.referenceSource.width,zUnitsPerPixel:(bounds.maxZ-bounds.minZ)/layout.referenceSource.height,referenceKilometreScale:'pendingReview; illustrated 0–10 km scale is not the game physics scale'},sources:sources(['src/world/geo/referenceMapProjection.ts','worldToMap'],['src/world/systems/campusGeometry.ts','campusPoint'])},
  world:{bounds:{...bounds,width:bounds.maxX-bounds.minX,depth:bounds.maxZ-bounds.minZ,sources:[layoutSource('worldBounds')]},legacyCityLimit:{value:CITY_LIMIT,note:'Compatibility scalar; not the active rectangular depth or full navigation mask.',sources:sources(['src/data/roadNetwork.ts','CITY_LIMIT'])},renderedOcean:{size:[18000,18000],y:-3.8,note:'Backdrop extends beyond authored/playable bounds.',sources:sources(['src/game/geography/terrainModel.ts','createTainanEnvironment'])},access:{status:'known-function-defined',rules:'insideLand rectangular bounds + coastline; reject mountainFootprint and fishponds; allow road corridor (width/2+3.5), central plaza, six campus courts and secondary-building forecourts. Collision blockers further restrict access.',sources:sources(['src/world/systems/worldAccess.ts','insideLand'],['src/world/systems/worldAccess.ts','insideOpenedArea'])}},
  terrain:{kind:'procedural-stylized-no-DEM',dem:{status:'unknown',reason:'No DEM or surveyed heightmap is consumed by the active scene.'},flatLandY:-.14,coastline:{polygon:layout.coastline,sources:[layoutSource('coastline')]},regions:layout.terrainRegions.map(r=>({...r,sources:[layoutSource('terrainRegions')]})),mountains:{renderedFootprint:mountainFootprint,peaks:layout.mountainPeaks.map(p=>({...p,heightFunctionAtAnchor:terrainHeight(...p.position),sources:[layoutSource('mountainPeaks'),source('src/world/data/referenceEnvironment.ts','terrainHeight')]})),sources:sources(['src/world/data/referenceEnvironment.ts','mountainFootprint'],['src/game/geography/environmentGeometry.ts','mountainSurface'])},ruralPlots:layout.ruralPlots.map(p=>({...p,sources:[layoutSource('ruralPlots')]})),renderedMeshes:renderedTerrain,triangles:terrainTriangles,sources:sources(['src/game/geography/terrainModel.ts','createTainanEnvironment'])},
  roadNetwork:{note:'Only active derived graph; old polar/grid helpers and geographic previews excluded. Junction kinds classify shared graph nodes, not a complete geometric crossing survey.',nodes:roadNodes.map(n=>({...n,sources:sources(['src/world/data/referenceWorld.ts','roadNodes'])})),segments:roads.map(r=>{const from=nodeMap.get(r.from),to=nodeMap.get(r.to);return{...r,centerline:[from,to],length:Math.hypot(to[0]-from[0],to[1]-from[1]),asphaltWidth:r.width,pavedWidth:r.width+7,sources:sources(['src/world/data/referenceWorld.ts','roads'],['src/game/geography/roadModel.ts','createReferenceRoadModel'])};}),junctions:streetJunctions.map(j=>({...j,degree:roads.filter(r=>r.from===j.id||r.to===j.id).length,connectedRoadIds:roads.filter(r=>r.from===j.id||r.to===j.id).map(r=>r.id),sources:sources(['src/data/roadNetwork.ts','streetJunctions'])})),authoredEdges:layout.roadEdges.map(e=>({...e,operationalStatus:'consumed-by-active-road-model; original proposal/status notes may be historical',sources:[layoutSource('referenceWorldLayout')]})),roundabouts:layout.roundabouts.map(r=>({...r,sources:[layoutSource('roundabouts')]})),surfaceY:{asphalt:.09,paving:.025,markings:.105,sources:sources(['src/game/geography/roadModel.ts','createReferenceRoadModel'])}},
  buildings:buildings.map(b=>({id:b.id,name:b.name,positionXYZ:[b.x,b.location?.position[1]??0,b.z],rotationY:b.rotation??0,configuredFootprint:{halfX:b.halfX,halfZ:b.halfZ,height:b.height,basis:'configured-game-footprint; actual mesh bounds may differ'},category:b.location?'mainline-facility':b.shop?'shop':b.residential?'residential':b.id==='headquarters'?'headquarters':'service',arrival:b.location?.arrival??b.service?.arrival??secondaryBuildings.find(s=>s.id===b.id)?.arrival??null,model:{source:modelSources[b.id]??'src/game/StaticScenery.tsx',kind:b.id==='headquarters'?'optimized-GLB-with-existing-fallback':'existing-procedural-model',streaming:b.shop?'optional-shophouse-GLB-near-player; static geometry retained otherwise':'resident'},sources:citySource()})),
  facilities:layout.facilityAnchors.map(f=>({...f,sources:[layoutSource('referenceWorldLayout'),source('src/world/data/referenceModelBasis.json','facilityId')]})),
  centralPlaza:{...layout.centralHeadquarters,sources:[layoutSource('centralHeadquarters')]},
  fountain:{...fountain,positionXYZ:[fountain.x,0,fountain.z],heightScale:layout.centralHeadquarters.fountain.heightScale,shape:'elliptical-model; box collision halfX=15 halfZ=10',sources:sources(['src/data/city.ts','fountain'],['src/game/geography/referenceFountainModel.ts','createReferenceFountain'])},
  vegetation:{environment:environmentTrees.map((t,i)=>({...t,id:`environment-tree-${i}`,sources:sources(['src/world/data/referenceEnvironment.ts','environmentTrees'])})),island:lohasIslandTrees.map((t,i)=>({...t,id:`island-tree-${i}`,sources:sources(['src/data/lohasIsland.ts','lohasIslandTrees'])})),street:streetFurniture.filter(t=>t.kind==='tree').map((t,i)=>({...t,id:`street-tree-${i}`,sources:sources(['src/data/city.ts','streetFurniture'])})),renderer:{source:'src/game/rendering/Vegetation.tsx',note:'Six existing InstancedMesh batches. Background forest heights are raycast against rendered mountain triangles; source height is the analytical seed, not that raycast result.'}},
  environmentObjects:{streetFurniture:streetFurniture.map((t,i)=>({...t,id:`street-fixture-${i}`,sources:sources(['src/data/city.ts','streetFurniture'],['src/data/streetFurniture.ts','createStreetFurniture'])})),parkedProps:parkedProps.map(p=>({...p,sources:sources(['src/world/data/referenceWorld.ts','parkedProps'])})),chairperson:{...chairperson,sources:sources(['src/data/city.ts','chairperson'])},christmasTree:{...headquartersChristmasTree,status:'existing-uncommitted-local-change',sources:sources(['src/data/city.ts','headquartersChristmasTree'],['src/game/HeadquartersChristmasTree.ts','createHeadquartersChristmasTree'])},decorations:layout.decorations.map(p=>({...p,runtimePlacement:p.kind==='lighthouse'||p.kind==='sailboat'?'rendered-procedural-landmark':'pendingReview-declared-reference-house-not-an-active-placement',sources:[layoutSource('decorations')]}))},
  playerSpawn:{...SPAWN,sources:sources(['src/data/roadNetwork.ts','SPAWN'],['src/world/data/referenceWorldLayout.ts','playerSpawn'])},
  collisions:{carRadius:CAR_RADIUS,model:'conservative vehicle circle vs oriented boxes plus insideOpenedArea mask',blockers:obstacles.map((o,i)=>({...o,id:`obstacle-${i}`,...(o.kind==='building'?{buildingId:buildings.find(b=>b.x===o.x&&b.z===o.z)?.id??'unknown'}:{}),sources:sources(['src/data/city.ts','obstacles'])})),sources:sources(['src/game/collision/collisionSystem.ts','collides'],['src/world/systems/worldGeometry.ts','circleIntersectsBox']),wheelchair:{radius:WHEELCHAIR_RADIUS,boardingRadius:BOARDING_RADIUS,caregiverOffset:CAREGIVER_OFFSET,caregiverRadius:CAREGIVER_RADIUS,rule:'Same oriented boxes and opened-area mask, plus parked bus and driver. A second circle behind the wheelchair covers the caregiver.',sources:sources(['src/game/vehicle/wheelchairController.ts','wheelchairCollides'],['src/game/vehicle/caregiverPose.ts','CAREGIVER_RADIUS'])}},
  triggers:currentTriggers,entrancePortals:entrancePortals.map(p=>({...p,activationRule:p.kind==='interior'?'Exterior link shown when distance to building center <=60; explicit action, not automatic mission trigger.':'Existing journal interaction.',sources:sources(['src/data/entrancePortals.ts','entrancePortals'],['src/game/CenterInteriorEntrances.tsx','Entrance'])})),
  mapUI:{renderer:'existing SVG RouteMap; no geographic CRS transform in this active branch',worldViewport:{...worldMap,width:worldMap.size,height:worldMap.size},worldToSVG:'svgX = worldX; svgY = worldZ; north is up',worldToPercent:{left:'(x - minX) / size * 100',top:'(z - minZ) / size * 100'},referencePixelTransform:{x:'(pixelX / 1536) * 3072 - 1536',z:'(pixelY / 1024) * 2048 - 1024'},localView:{radius:(CITY_LIMIT+2)/5,viewBox:'[player.x-radius, player.z-radius, 2*radius, 2*radius]',label:'UI describes approximately 1 km; actual radius is 307.6 game units. pendingReview scale wording.'},cssFit:'SVG square viewBox; preserveAspectRatio default xMidYMid meet. HTML current-position marker uses the same viewport percent mapping.',globalContentDifference:'Global map includes coast, mountains, roads and sites; detailed local building/tree icons are selected only in city scope. Farms and all environment trees are not represented one-for-one.',sources:sources(['src/game/RouteMap.tsx','RouteMap'],['src/world/data/referenceEnvironment.ts','worldMap'],['src/world/data/referenceEnvironment.ts','mapPercent'])},
  reusableAssets:{files:assetInventory,missingOptionalModels,components:Object.entries(modelSources).map(([id,file])=>({id,path:file,status:'reuse-existing',sources:[{path:file}]})).concat([
    {id:'roads',path:'src/game/geography/roadModel.ts',status:'reuse-existing',sources:[{path:'src/game/geography/roadModel.ts'}]},
    {id:'terrain-and-coast',path:'src/game/geography/terrainModel.ts',status:'reuse-existing',sources:[{path:'src/game/geography/terrainModel.ts'}]},
    {id:'surface-materials',path:'src/game/rendering/materials.ts',status:'reuse-existing',sources:[{path:'src/game/rendering/materials.ts'}]},
    {id:'vegetation',path:'src/game/rendering/Vegetation.tsx',status:'reuse-existing',sources:[{path:'src/game/rendering/Vegetation.tsx'}]},
    {id:'campus',path:'src/game/buildings/campusModel.ts',status:'reuse-existing',sources:[{path:'src/game/buildings/campusModel.ts'}]},
  ])},
  runtimeVerification:browser??{status:'pendingReview-not-yet-measured'},
  pendingReview:['Reference buildings are exaggerated illustration symbols, not surveyed model footprints.','Illustrated kilometre bar and current MAP kilometre wording have no verified common physical scale.','A perspective illustration cannot uniquely determine a true orthographic or geographic footprint.','Decorative house identity and per-tree correspondence to the illustration are unconfirmed.','Full driveable polygon is function-defined, not a single rectangular collider.'],
};
snapshot.provenance.sourceHashes=Array.from(sourceTexts.keys()).map(file=>({path:file,sha256:hash(readFileSync(file))}));
await writeFile(`${folder}/current-world-layout.json`,JSON.stringify(snapshot,null,2)+'\n');
const rows=assetInventory.map(a=>`| ${a.path} | ${a.type} | ${a.bytes.toLocaleString('en-US')} | ${a.status}${a.glb?`; ${a.glb.meshes} meshes`:''} |`).join('\n');
await writeFile(`${folder}/REUSABLE_ASSETS.md`,`# 現有可重用素材\n\n由 tools/current-world-layout.mjs 唯讀掃描 public、art 與根目錄 world.glb；未產生或覆寫任何素材。逐檔 SHA-256、圖片尺寸及 GLB 節點／mesh／動畫數見 current-world-layout.json 的 reusableAssets。檔案存在不代表正式場景已載入，參考照片也不代表可當作遊戲貼圖。授權沿用各既有 README；未另行驗證第三方授權。\n\n## 可沿用程式元件\n\n${snapshot.reusableAssets.components.map(c=>`- ${c.id}：${c.path}`).join('\n')}\n\n道路沿用既有路面／標線／圓角交會幾何；地形沿用海岸、沙灘、淺灘、水波、山坡、農田／魚塭；植栽沿用六個 InstancedMesh 批次。材質 createSurface 提供 plaster／concrete／asphalt／tile／grass／metal／glass／water／marking；瀏覽器在非 simple 材質中載入15張既有 WebP；低畫質／simple 材質可略過貼圖。Node工具及瀏覽器貼圖失敗備援才使用程序 DataTexture。\n\n## 現有檔案\n\n| 路徑 | 類型 | bytes | 狀態 |\n| --- | --- | ---: | --- |\n${rows}\n\n## 缺檔與待確認\n\n${missingOptionalModels.map(a=>`- ${a.path}：檔案不存在；目前使用 src/game/assets/fallbackModels.ts 的既有程序模型。`).join('\n')}\n- 燈塔與帆船：配置僅有 missing-asset 宣告，尚無正式模型，不在本階段生成。\n- 已搜尋 src：root world.glb、art 建築精修 LOD 與 grandpa／grandma GLB 未被現行主場景載入。PWA另明確排除兩個輪椅GLB原檔；後續接入與尺寸仍須審核。\n`);
const baseline=await optional(`${artifacts}/baseline.json`);
if(baseline){
  const changed=[];for(const entry of baseline){const actual=existsSync(entry.path)?hash(await readFile(entry.path)):null;if(actual!==entry.sha256)changed.push(entry.path);}
  const allowed=['src/world/debug/WorldOverview.tsx','DEVELOPMENT_LOG.md'];
  const safety={checkedAt:new Date().toISOString(),baselineFiles:baseline.length,changed,unexpectedChanges:changed.filter(p=>!allowed.includes(p)),assetChanges:changed.filter(p=>p.startsWith('public/')||p.startsWith('art/')),referenceImageUnchanged:!changed.includes(layout.referenceSource.path)};
  await writeFile(`${artifacts}/safety-validation.json`,JSON.stringify(safety,null,2)+'\n');
  if(safety.unexpectedChanges.length)throw Error(`Unexpected source/asset changes: ${safety.unexpectedChanges.join(', ')}`);
}
console.log(JSON.stringify({snapshot:`${folder}/current-world-layout.json`,bounds:snapshot.world.bounds,buildings:buildings.length,roadNodes:roadNodes.length,roads:roads.length,junctions:streetJunctions.filter(j=>['cross','tee'].includes(j.kind)).length,blockers:obstacles.length,triggers:currentTriggers.length,environmentTrees:environmentTrees.length,assetFiles:assetInventory.length,missingOptionalModels:missingOptionalModels.length,runtimeVerified:browser?.passed??false},null,2));
