import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dismissDrivingGuide } from './browser-support.mjs';

const base=process.env.TEST_BASE_URL||'http://127.0.0.1:5278/';
const docs='docs/world-layout',folder='.test-artifacts/world-layout';
await mkdir(docs,{recursive:true});await mkdir(folder,{recursive:true});
const snapshot=JSON.parse(await readFile(`${docs}/current-world-layout.json`,'utf8'));
const result={date:new Date().toISOString(),passed:false,errors:[],httpErrors:[],checks:{},screenshots:[],runtime:null,renderer:null,normalGame:null};
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.env.TEST_WEBGL_BACKEND==='software'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
const capture=async(page,name,locator=page)=>{await locator.screenshot({path:`${docs}/${name}.png`});result.screenshots.push(`${name}.png`);};
const watch=page=>{page.on('pageerror',e=>result.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader Error|THREE.WebGLProgram|GL_INVALID/.test(m.text()))result.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()});});};
try{
  const page=await browser.newPage({viewport:{width:1800,height:1200}});watch(page);
  await page.goto(`${base}?scene=world-overview&quality=low`);
  await expect(page.locator('main')).toHaveAttribute('data-loading-state','ready',{timeout:60000});
  await page.waitForFunction(()=>window.__LOHAS_LAYOUT_AUDIT__?.models?.every(m=>m.position&&m.bounds),null,{timeout:60000});
  await page.waitForFunction(()=>window.__LOHAS_WORLD_REVIEW__?.centralCampus?.modelLoaded,null,{timeout:60000});
  await expect(page.locator('canvas')).toHaveCount(1);
  const audit=await page.evaluate(()=>window.__LOHAS_LAYOUT_AUDIT__);
  assert.equal(audit.camera.type,'OrthographicCamera');assert.deepEqual(audit.camera.up,[0,0,-1]);
  assert(audit.worldCorners.every(p=>Math.abs(p[0])<1&&Math.abs(p[1])<1&&Math.abs(p[2])<1),'All four actual world bounds must fit inside the orthographic frustum.');
  for(const model of audit.models){const b=snapshot.buildings.find(b=>b.id===model.id);assert.deepEqual(model.position,b.positionXYZ);assert(Math.abs(model.rotation-b.rotationY)<1e-8);}
  const review=await page.evaluate(()=>window.__LOHAS_WORLD_REVIEW__);
  assert.equal(review.roadSegments.length,snapshot.roadNetwork.segments.length);
  for(const road of review.roadSegments){const definition=snapshot.roadNetwork.segments.find(r=>r.id===road.id);assert.equal(road.width,definition.width);assert.deepEqual(review.nodes[road.from],definition.centerline[0]);assert.deepEqual(review.nodes[road.to],definition.centerline[1]);}
  assert.deepEqual(review.centralCampus.fountain,snapshot.fountain.positionXYZ);
  assert.equal(review.environment.trees,snapshot.vegetation.environment.length);
  // The six labels are emitted by the existing actual-scene overview, not a map reconstruction.
  for(const f of snapshot.facilities)await expect(page.getByText(`${f.missionOrder??'支線'} ${f.name}`,{exact:true})).toBeVisible();
  result.renderer=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
  await capture(page,'current-world-top-down');
  const before=await page.evaluate(async()=>{const{useGame}=await import('/src/stores/game.ts');const s=useGame.getState();return{x:s.x,z:s.z,mission:s.missionIndex};});
  await page.getByLabel('碰撞體',{exact:true}).click();await expect(page.getByLabel('碰撞體',{exact:true})).toBeChecked();
  await page.getByLabel('任務與探索範圍',{exact:true}).click();await expect(page.getByLabel('任務與探索範圍',{exact:true})).toBeChecked();
  await page.waitForFunction(()=>window.__LOHAS_LAYOUT_AUDIT__?.overlay?.collisions&&window.__LOHAS_LAYOUT_AUDIT__?.overlay?.triggers);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await capture(page,'current-world-collisions-triggers');
  const after=await page.evaluate(async()=>{const{useGame}=await import('/src/stores/game.ts');const s=useGame.getState();return{x:s.x,z:s.z,mission:s.missionIndex};});
  assert.deepEqual(after,before,'Changing inspection layers must not move the player or advance missions.');
  await page.getByLabel('碰撞體',{exact:true}).click();await expect(page.getByLabel('碰撞體',{exact:true})).not.toBeChecked();
  await page.getByLabel('任務與探索範圍',{exact:true}).click();await expect(page.getByLabel('任務與探索範圍',{exact:true})).not.toBeChecked();
  await page.getByRole('button',{name:'斜俯視',exact:true}).click();await expect(page.locator('canvas')).toHaveAttribute('data-inspection-mode','oblique');await capture(page,'current-world-oblique');
  result.runtime={audit,review};result.checks={singleCanvas:true,northUpOrthographic:true,allBoundsInFrustum:true,eightNamedModelsMatchSource:true,allRoadSegmentsMatchSource:true,fountainMatchesSource:true,sixLabelsVisible:true,overlaysDoNotMovePlayerOrMission:true};
  console.log('PASS: Actual-scene overview, six labels, 8 model transforms, 329 road records, bounds and inspection toggles.');
  await page.goto(`${base}?quality=low`);await dismissDrivingGuide(page);await page.bringToFront();
  await expect(page.locator('canvas')).toHaveCount(1);await expect(page.locator('[data-world-overview]')).toHaveCount(0);
  await expect(page.locator('.route-map')).toHaveClass(/is-collapsed/);
  await capture(page,'current-game-map-compact');
  await page.getByRole('button',{name:'展開完整 GPS 地圖',exact:true}).click();
  await expect(page.locator('#route-map-content')).toHaveAttribute('viewBox',`${snapshot.mapUI.worldViewport.minX} ${snapshot.mapUI.worldViewport.minZ} ${snapshot.mapUI.worldViewport.size} ${snapshot.mapUI.worldViewport.size}`);
  for(const f of snapshot.facilities.filter(f=>f.missionOrder)){
    const dot=page.locator(`[data-map-center="${f.facilityId}"] .map-center-dot`);assert.equal(Number(await dot.getAttribute('cx')),f.center[0]);assert.equal(Number(await dot.getAttribute('cy')),f.center[1]);
  }
  const islandTransform=await page.locator('[data-map-facility="lohas-island"]').getAttribute('transform');
  const island=snapshot.facilities.find(f=>f.facilityId==='lohas-island');
  assert.equal(islandTransform,`translate(${island.center.join(' ')})`);
  result.normalGame={islandTransform,worldViewBox:await page.locator('#route-map-content').getAttribute('viewBox')};
  await capture(page,'current-map-ui',page.locator('.route-map'));await capture(page,'current-game-map-expanded');
  const markerError=await page.evaluate(()=>{const dot=document.querySelector('.map-current-dot').getBoundingClientRect(),point=new DOMPoint(0,0).matrixTransform(document.querySelector('.map-vehicle').getScreenCTM());return{x:dot.x+dot.width/2-point.x,y:dot.y+dot.height/2-point.y};});
  assert(Math.abs(markerError.x)<1&&Math.abs(markerError.y)<1,'Current position HTML marker and SVG world coordinates must agree.');
  await page.locator('.route-map-scope').click();await capture(page,'current-map-ui-city',page.locator('.route-map'));
  await page.getByRole('button',{name:'縮小 GPS 地圖',exact:true}).click();
  await page.locator('canvas').click({position:{x:900,y:800}});
  const start=await page.evaluate(async()=>{const{useGame}=await import('/src/stores/game.ts');const s=useGame.getState();return{x:s.x,z:s.z};});
  await page.keyboard.down('w');
  await expect.poll(()=>page.evaluate(async start=>{const{useGame}=await import('/src/stores/game.ts');const s=useGame.getState();return Math.hypot(s.x-start.x,s.z-start.z);},start),{timeout:20000}).toBeGreaterThan(5);
  await page.keyboard.up('w');await page.keyboard.down('Space');
  await expect.poll(()=>page.locator('.speed-panel strong').innerText().then(Number),{timeout:20000}).toBe(0);await page.keyboard.up('Space');
  await page.keyboard.press('r');
  await expect.poll(()=>page.evaluate(async()=>{const{useGame}=await import('/src/stores/game.ts');const s=useGame.getState();return[s.x,s.z,s.missionIndex];}),{timeout:10000}).toEqual([snapshot.playerSpawn.x,snapshot.playerSpawn.z,0]);
  result.checks.normalDrivingBrakingReset=true;result.checks.normalMapUnchanged=true;result.checks.currentMarkerProjection=true;result.checks.noOverviewInNormalGame=true;result.checks.sixMapMarkersMatchSource=true;
  console.log('PASS: Normal third-person game, existing MAP UI/projection, W driving, Space braking and R reset.');
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});watch(mobile);
  await mobile.goto(`${base}?quality=low`);await dismissDrivingGuide(mobile);await expect(mobile.locator('canvas')).toHaveCount(1);
  await mobile.getByRole('button',{name:'展開完整 GPS 地圖',exact:true}).click();await capture(mobile,'current-map-ui-mobile');await mobile.close();result.checks.mobileMapLoads=true;
  assert.deepEqual(result.errors,[]);result.passed=true;
  // Public site is read-only and uses a fresh browser context, without saved journeys.
  const deployed={date:new Date().toISOString(),url:'https://wowamin.github.io/lohas-loop/',status:'pendingReview',httpStatus:null,scripts:[],markers:[],errors:[]};
  const live=await browser.newPage({viewport:{width:1800,height:1200},serviceWorkers:'block'});
  live.on('pageerror',e=>deployed.errors.push(e.message));
  try{
    const response=await live.goto(`${deployed.url}?quality=low`,{waitUntil:'domcontentloaded',timeout:45000});deployed.httpStatus=response?.status()??null;
    await dismissDrivingGuide(live);await live.getByRole('button',{name:'展開完整 GPS 地圖',exact:true}).click();
    deployed.scripts=await live.locator('script[src]').evaluateAll(scripts=>scripts.map(s=>s.src));
    deployed.markers=await live.locator('[data-map-center]').evaluateAll(nodes=>nodes.map(n=>({id:n.getAttribute('data-map-center'),x:Number(n.querySelector('.map-center-dot').getAttribute('cx')),z:Number(n.querySelector('.map-center-dot').getAttribute('cy'))})));
    deployed.fountain=await live.locator('[data-map-fountain]').getAttribute('transform');deployed.headquarters=await live.locator('[data-map-headquarters]').getAttribute('transform');
    deployed.island=await live.locator('[data-map-facility="lohas-island"]').getAttribute('transform');
    deployed.mapViewBox=await live.locator('#route-map-content').getAttribute('viewBox');
    await live.screenshot({path:`${docs}/deployed-map-ui.png`});deployed.screenshot='deployed-map-ui.png';deployed.status='read-only-browser-observed';
    deployed.matchesLocalFiveFacilityMarkers=deployed.markers.length===5&&deployed.markers.every(m=>snapshot.facilities.some(f=>f.facilityId===m.id&&f.center[0]===m.x&&f.center[1]===m.z));
    deployed.matchesLocalSixFacilityMarkers=deployed.matchesLocalFiveFacilityMarkers&&deployed.island===`translate(${island.center.join(' ')})`;
    console.log(`Deployment audit: HTTP ${deployed.httpStatus}; five facility markers match local=${deployed.matchesLocalFiveFacilityMarkers}.`);
  }catch(error){deployed.reason=error.message;console.log(`Deployment audit pendingReview: ${error.message}`);}
  finally{await live.close();await writeFile(`${folder}/deployment-audit.json`,JSON.stringify(deployed,null,2)+'\n');}
}catch(error){result.failure=error.message;throw error;}
finally{await browser.close();await writeFile(`${folder}/browser-validation.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:result.passed,checks:result.checks,errors:result.errors,failure:result.failure,screenshots:result.screenshots},null,2));}
