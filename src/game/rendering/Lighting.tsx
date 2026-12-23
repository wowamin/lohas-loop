import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { useVisual } from '../../stores/visual';
import { useGame } from '../../stores/game';
import { buildings } from '../../data/city';
import { QUALITY } from './quality';
import { isWorldOverview } from '../../world/debug/overviewMode';
import { Sky } from './Sky';
import { createCelestialState, currentSkyHour, timeOfDayAt, updateCelestialState } from './celestialCycle';

export type RenderTelemetry = { environment: 'loading' | 'ready' | 'fallback'; fps: number; calls: number; beautyCalls: number; shadowCalls: number; triangles: number; geometries: number; textures: number; quality: string };
declare global { interface Window { __LOHAS_RENDERING__?: RenderTelemetry } }
export function telemetry() {
  return window.__LOHAS_RENDERING__ ??= { environment: 'loading', fps: 0, calls: 0, beautyCalls: 0, shadowCalls: 0, triangles: 0, geometries: 0, textures: 0, quality: 'medium' };
}

export function Lighting() {
  const { gl, scene, camera } = useThree();
  const quality = useVisual(s => s.quality), profile = QUALITY[quality];
  const night = useVisual(s => s.timeOfDay) === 'night' && !isWorldOverview;
  const skyColor = night ? '#203b65' : '#b9e4ff';
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const cycle = useRef(createCelestialState(12));
  const colors = useRef({
    nightSky: new THREE.Color('#8da9df'), daySky: new THREE.Color('#e2efff'),
    nightGround: new THREE.Color('#25374e'), dayGround: new THREE.Color('#857d65'),
    moon: new THREE.Color('#b6ceff'), sunlight: new THREE.Color('#fff2dc'), sunset: new THREE.Color('#ffba7c'),
    nightFog: new THREE.Color('#203b65'), dayFog: new THREE.Color('#b9e4ff'), sunsetFog: new THREE.Color('#f4ac7c'),
    fog: new THREE.Color(),
  });
  useEffect(() => {
    THREE.ColorManagement.enabled = true;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.shadowMap.enabled = profile.shadows; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    // Only the low-poly environment uses this distance. City/vegetation culling
    // and the existing local shadow camera retain their original budgets.
    if(camera instanceof THREE.PerspectiveCamera){camera.far=12000;camera.updateProjectionMatrix();}
    const light=sun.current;
    if(light){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.needsUpdate=true;}
    gl.shadowMap.needsUpdate=true;
    telemetry().quality=quality;
  }, [gl,scene,camera,quality,profile]);
  useEffect(() => {
    let active=true,source:THREE.DataTexture|undefined,filtered:THREE.WebGLRenderTarget|undefined;
    const generator=new THREE.PMREMGenerator(gl);
    telemetry().environment='loading';
    void new RGBELoader().loadAsync(`${import.meta.env.BASE_URL}assets/environments/lohas-afternoon.hdr`).then(hdr=>{
      if(!active){hdr.dispose();return;}
      source=hdr;hdr.mapping=THREE.EquirectangularReflectionMapping;
      filtered=generator.fromEquirectangular(hdr);
      scene.environment=filtered.texture;
      telemetry().environment='ready';generator.dispose();
    }).catch(()=>{if(active)telemetry().environment='fallback';generator.dispose();});
    return ()=>{active=false;if(scene.environment===filtered?.texture)scene.environment=null;source?.dispose();filtered?.dispose();generator.dispose();};
  },[gl,scene]);
  useFrame(()=>{
    const light=sun.current;if(!light)return;
    const visual=useVisual.getState(),game=useGame.getState();
    const sample = updateCelestialState(isWorldOverview ? 12 : currentSkyHour(visual), cycle.current);
    const mode = timeOfDayAt(sample.hour);
    if (!isWorldOverview && visual.timeOfDay !== mode) useVisual.setState({ timeOfDay: mode });
    const daylight = sample.daylight, palette = colors.current;
    gl.toneMappingExposure = THREE.MathUtils.lerp(.8, .94, daylight);
    scene.environmentIntensity = THREE.MathUtils.lerp(.1, quality === 'low' ? .4 : .55, daylight);
    light.intensity = THREE.MathUtils.lerp(.85, 2.8, daylight);
    light.color.copy(palette.moon).lerp(palette.sunlight, daylight).lerp(palette.sunset, sample.twilight * daylight * .6);
    const ambient = hemisphere.current;
    if (ambient) {
      ambient.color.copy(palette.nightSky).lerp(palette.daySky, daylight);
      ambient.groundColor.copy(palette.nightGround).lerp(palette.dayGround, daylight);
      ambient.intensity = THREE.MathUtils.lerp(.6, .65, daylight);
    }
    palette.fog.copy(palette.dayFog).lerp(palette.sunsetFog, sample.twilight).lerp(palette.nightFog, 1 - daylight);
    if (scene.fog) scene.fog.color.copy(palette.fog);
    if (scene.background instanceof THREE.Color) scene.background.copy(palette.fog);
    const target=visual.viewMode==='showcase'?buildings.find(b=>b.id===visual.building):undefined;
    const step=profile.shadowExtent*2/profile.shadowSize;
    const x=Math.round((target?.x??game.x)/step)*step,z=Math.round((target?.z??game.z)/step)*step;
    const direction = sample.sun.y >= 0 ? sample.sun : sample.moon;
    light.position.set(x+direction.x*90,Math.max(12,direction.y*90),z+direction.z*90);
    light.target.position.set(x,0,z);light.target.updateMatrixWorld();
  },-.4);
  return <>
    <color attach="background" args={[skyColor]} />
    {!isWorldOverview&&<><Sky cycle={cycle} /><fog attach="fog" args={[skyColor,profile.fogNear,profile.fogFar]} /></>}
    <hemisphereLight ref={hemisphere} args={[night ? '#8da9df' : '#e2efff', night ? '#25374e' : '#857d65', night ? .6 : .65]} />
    <directionalLight ref={sun} color={night ? '#b6ceff' : '#fff2dc'} intensity={night ? .85 : 2.8} castShadow={profile.shadows}
      shadow-mapSize={[profile.shadowSize,profile.shadowSize]} shadow-camera-left={-profile.shadowExtent}
      shadow-camera-right={profile.shadowExtent} shadow-camera-top={profile.shadowExtent} shadow-camera-bottom={-profile.shadowExtent}
      shadow-camera-near={1} shadow-camera-far={180} shadow-bias={quality==='low'?-.0003:-.00012} shadow-normalBias={quality==='low'?.12:quality==='medium'?.055:.035} />
  </>;
}
