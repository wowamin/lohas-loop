import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { dismissDrivingGuide } from './browser-support.mjs';

const base=process.env.TEST_BASE_URL||'http://127.0.0.1:5275/?quality=low';
const folder='.test-artifacts/sky-visibility';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.env.TEST_WEBGL_BACKEND==='software'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
const report={passed:false,errors:[],views:[]};
const watch=page=>{
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&/Shader Error|THREE.WebGLProgram|GL_INVALID|Framebuffer/.test(message.text()))report.errors.push(message.text());});
};
// Inspect the live application camera. This test never repositions it, hides
// world objects, or replaces the running frame loop to make a body visible.
const inspect=page=>page.evaluate(async()=>{
  const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');
  const {useVisual}=await import('/src/stores/visual.ts');
  const {useGame}=await import('/src/stores/game.ts');
  const root=_roots.get(document.querySelector('canvas')).store.getState();
  const visual=useVisual.getState(),game=useGame.getState(),sky=root.scene.getObjectByName('day-night-sky');
  const body=sky.material.uniforms[visual.timeOfDay==='day'?'sunDirection':'moonDirection'].value;
  const projected=body.clone().multiplyScalar(6000).add(sky.position).project(root.camera);
  const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2;
  const radius=(visual.timeOfDay==='day'?.049:.045)*innerHeight/(2*Math.tan(root.camera.fov*Math.PI/360));
  return{mode:visual.viewMode,time:visual.timeOfDay,paused:game.controlsPaused,
    x:game.x,z:game.z,mission:game.missionIndex,camera:root.camera.position.toArray(),fov:root.camera.fov,
    body:body.toArray(),screen:{x,y,z:projected.z,radius},
    unobstructed:document.elementFromPoint(x,y)===root.gl.domElement};
});
const visibleBody=async(page,label)=>{
  await expect(page.locator('main')).toHaveAttribute('data-view-mode','sky');
  await expect.poll(async()=>{
    const s=await inspect(page),p=s.screen,v=page.viewportSize();
    return s.paused&&p.z>-1&&p.z<1&&p.x-p.radius>0&&p.x+p.radius<v.width&&p.y-p.radius>0&&p.y+p.radius<v.height&&s.unobstructed;
  },{timeout:15000}).toBe(true);
  const state=await inspect(page),p=state.screen;
  const image=await page.screenshot({path:`${folder}/${label}.png`});
  const area={left:Math.floor(p.x-p.radius),top:Math.floor(p.y-p.radius),width:Math.ceil(p.radius*2),height:Math.ceil(p.radius*2)};
  const {data,info}=await sharp(image).extract(area).removeAlpha().raw().toBuffer({resolveWithObject:true});
  let pixels=0;
  for(let i=0;i<data.length;i+=info.channels){
    const [r,g,b]=data.subarray(i,i+3);
    if(state.time==='day'?(r>210&&g>160&&b<230&&r>b+15):(r>210&&g>210&&b>210))pixels++;
  }
  assert(pixels>Math.max(70,p.radius*p.radius*.25),`${label}: sun/moon must be visible in the actual screenshot`);
  report.views.push({label,...state,bodyPixels:pixels});
  return state;
};

try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});watch(page);
  await page.goto(base);await dismissDrivingGuide(page);
  await page.waitForFunction(()=>window.__LOHAS_RENDERING__?.environment==='ready');
  const original=await inspect(page);
  for(const [name,time]of [['白天','day'],['夜晚','night'],['白天','day']]){
    await page.getByRole('button',{name,exact:true}).click();
    await expect(page.locator('main')).toHaveAttribute('data-time-of-day',time);
    const state=await visibleBody(page,`desktop-${time}`);
    assert.equal(state.x,original.x);assert.equal(state.z,original.z);assert.equal(state.mission,original.mission);
  }
  await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');
  assert.equal((await inspect(page)).x,original.x);
  await page.getByRole('button',{name:'返回駕駛',exact:true}).click();
  await expect(page.locator('main')).toHaveAttribute('data-view-mode','game');
  await expect.poll(async()=>Math.hypot(...(await inspect(page)).camera.map((v,i)=>v-original.camera[i]))).toBeLessThan(.05);
  assert.equal((await inspect(page)).paused,false);
  await page.locator('canvas').click({position:{x:760,y:550}});
  await page.keyboard.down('w');await expect.poll(()=>page.locator('.speed-panel strong').innerText().then(Number)).toBeGreaterThan(5);await page.keyboard.up('w');
  await page.getByRole('button',{name:'夜晚',exact:true}).click();
  await expect(page.locator('main')).toHaveAttribute('data-view-mode','game');
  await page.keyboard.down('Space');await expect.poll(()=>page.locator('.speed-panel strong').innerText().then(Number)).toBe(0);await page.keyboard.up('Space');
  await page.keyboard.press('r');report.returnAndDriving=true;report.movingVehicleKeepsDrivingCamera=true;

  await page.getByRole('button',{name:'建築展示',exact:true}).click();
  await expect(page.locator('main')).toHaveAttribute('data-view-mode','showcase');
  const building=await inspect(page);
  await page.getByRole('button',{name:'夜晚',exact:true}).click();
  await visibleBody(page,'from-building-moon');
  await page.getByRole('button',{name:'返回建築',exact:true}).click();
  await expect(page.locator('main')).toHaveAttribute('data-view-mode','showcase');
  await expect.poll(async()=>Math.hypot(...(await inspect(page)).camera.map((v,i)=>v-building.camera[i]))).toBeLessThan(.05);
  assert.equal((await inspect(page)).fov,building.fov);
  await page.getByRole('button',{name:'返回駕駛',exact:true}).click();report.returnToBuilding=true;
  await page.close();

  for(const [width,height]of [[390,844],[844,390],[320,568]]){
    const mobile=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});watch(mobile);
    await mobile.goto(base);await dismissDrivingGuide(mobile);
    for(const name of ['白天','夜晚']){
      await mobile.getByRole('button',{name,exact:true}).click();
      await visibleBody(mobile,`${width}x${height}-${name==='白天'?'sun':'moon'}`);
    }
    await mobile.getByRole('button',{name:'畫面設定',exact:true}).click();
    await mobile.getByLabel('自動日夜循環',{exact:true}).uncheck();
    for(const name of ['東方日出','西方日落']){
      await mobile.getByRole('button',{name,exact:true}).click();
      await visibleBody(mobile,`${width}x${height}-${name==='東方日出'?'sunrise':'sunset'}`);
    }
    await mobile.getByRole('button',{name:'返回駕駛',exact:true}).click();
    await expect(mobile.locator('main')).toHaveAttribute('data-view-mode','game');
    await mobile.getByRole('button',{name:'畫面設定',exact:true}).click();
    await mobile.getByRole('button',{name:'展開完整 GPS 地圖'}).click();
    await expect(mobile.getByRole('button',{name:'縮小 GPS 地圖'})).toBeVisible();
    await mobile.close();
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
  console.log(JSON.stringify({passed:true,views:report.views.map(v=>({label:v.label,bodyPixels:v.bodyPixels})),errors:report.errors,returnAndDriving:report.returnAndDriving,returnToBuilding:report.returnToBuilding},null,2));
}finally{await writeFile(`${folder}/validation.json`,JSON.stringify(report,null,2));await browser.close();}
