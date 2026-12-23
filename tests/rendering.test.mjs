import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { SRGBColorSpace, NoColorSpace } from 'three';
import { QUALITY } from '../src/game/rendering/quality.ts';
import { createSurface } from '../src/game/rendering/materials.ts';
import { spatialBatches } from '../src/game/rendering/spatialBatches.ts';
import { createCelestialState, currentSkyHour, formatSkyHour, SKY_DAY_SECONDS } from '../src/game/rendering/celestialCycle.ts';

test('the sun rises in map east and sets in map west, while the moon lights the night', () => {
  const dawn = createCelestialState(6), noon = createCelestialState(12), dusk = createCelestialState(18), midnight = createCelestialState(0);
  assert(dawn.sun.distanceTo({x:1,y:0,z:0}) < 1e-12);
  assert(dusk.sun.distanceTo({x:-1,y:0,z:0}) < 1e-12);
  assert(noon.sun.y > .9 && noon.sun.z > 0);
  assert(midnight.sun.y < -.9 && midnight.moon.y > .9);
  assert(createCelestialState(5.9).sun.y < 0 && createCelestialState(6.1).sun.y > 0);
  assert(createCelestialState(17.9).sun.y > 0 && createCelestialState(18.1).sun.y < 0);
  assert.equal(noon.daylight, 1); assert.equal(midnight.daylight, 0);
});

test('the celestial path stays continuous, normalized and finite for a full day', () => {
  let eastWest = Infinity;
  for (let minute = 0; minute <= 1440; minute++) {
    const sample = createCelestialState(minute/60);
    assert(Math.abs(sample.sun.length()-1) < 1e-12);
    assert(Math.abs(sample.sun.dot(sample.moon)+1) < 1e-12);
    assert(sample.daylight >= 0 && sample.daylight <= 1);
    assert(sample.twilight >= 0 && sample.twilight <= 1);
    if (minute >= 360 && minute <= 1080) {
      assert(sample.sun.x <= eastWest + 1e-12); eastWest = sample.sun.x;
    }
  }
  assert(createCelestialState(23.99999).sun.distanceTo(createCelestialState(0).sun) < .00001);
  assert.deepEqual(createCelestialState(-1).sun.toArray(), createCelestialState(23).sun.toArray());
});

test('the sky clock advances at the game rate, pauses without drift and wraps at midnight', () => {
  const clock = {skyHour:9,skyStartedAt:1000,skyAutomatic:true};
  assert.equal(currentSkyHour(clock,1000+SKY_DAY_SECONDS*500),21);
  assert.equal(currentSkyHour(clock,1000+SKY_DAY_SECONDS*1000),9);
  assert.equal(currentSkyHour({...clock,skyAutomatic:false},1e9),9);
  assert.equal(currentSkyHour(clock,0),9);
  assert.equal(formatSkyHour(6.5),'06:30'); assert.equal(formatSkyHour(17.5),'17:30'); assert.equal(formatSkyHour(24),'00:00');
});

test('static scenery cells retain every instance once across positive and negative boundaries',()=>{
  const items=[[-129,0,-1],[-128,0,0],[-.01,0,127],[0,0,128],[127,0,127],[128,0,-128]].map(position=>({position}));
  const batches=spatialBatches(items);
  const output=[...batches.values()].flat();assert.equal(output.length,items.length);assert.equal(new Set(output).size,items.length);
  assert(batches.get('-2,-1').includes(items[0]));assert(batches.get('1,-1').includes(items[5]));
  assert.deepEqual(items[0].position,[-129,0,-1]);assert.throws(()=>spatialBatches(items,0),/positive/);
});

test('quality budgets increase without architectural geometry or physics settings',()=>{
  for(const key of ['shadowSize','vegetationRange','detailedTrees'])assert(QUALITY.low[key]<QUALITY.medium[key]&&QUALITY.medium[key]<QUALITY.high[key]);
  assert(QUALITY.high.dpr<=1.5);assert(QUALITY.high.shadowSize<=2048);
});
test('actual self-hosted HDR is decodable high dynamic range, not an LDR placeholder',async()=>{
  const bytes=await readFile(new URL('../public/assets/environments/lohas-afternoon.hdr',import.meta.url));
  const result=new RGBELoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  assert.equal(result.width,512);assert.equal(result.height,256);assert(result.data.length===512*256*4);
  // Half-float values above 0x3c00 represent radiance greater than 1.
  assert(result.data.some((value,i)=>i%4!==3&&value>0x3c00));
});
test('PBR factories keep color and numeric maps in their proper color spaces and own resources',()=>{
  const wall=createSurface('plaster'),road=createSurface('asphalt'),tiles=createSurface('tile'),glass=createSurface('glass');
  assert(wall.roughness>=.75&&wall.roughness<=.9);assert.equal(wall.metalness,0);
  for(const material of [wall,road,tiles]){
    assert.equal(material.map.colorSpace,SRGBColorSpace);assert.equal(material.normalMap.colorSpace,NoColorSpace);
    assert.equal(material.roughnessMap.colorSpace,NoColorSpace);
    assert.equal(material.map.image.width,256);
    material.map.dispose();material.normalMap.dispose();material.roughnessMap.dispose();material.dispose();
  }
  assert(glass.isMeshPhysicalMaterial);assert.equal(glass.transmission,0);assert.equal(glass.transparent,false);glass.dispose();
});
