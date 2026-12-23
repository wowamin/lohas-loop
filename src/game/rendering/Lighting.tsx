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
    gl.toneMappingExposure = night ? .8 : .94;
    scene.environmentIntensity = night ? .1 : quality === 'low' ? .4 : .55;
  }, [gl, scene, quality, night]);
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
    const target=visual.viewMode==='showcase'?buildings.find(b=>b.id===visual.building):undefined;
    const step=profile.shadowExtent*2/profile.shadowSize;
    const x=Math.round((target?.x??game.x)/step)*step,z=Math.round((target?.z??game.z)/step)*step;
    light.position.set(x+60,40,z-24);light.target.position.set(x,0,z);light.target.updateMatrixWorld();
  },-.4);
  return <>
    <color attach="background" args={[skyColor]} />
    {!isWorldOverview&&<><Sky /><fog attach="fog" args={[skyColor,profile.fogNear,profile.fogFar]} /></>}
    <hemisphereLight args={[night ? '#8da9df' : '#e2efff', night ? '#25374e' : '#857d65', night ? .6 : .65]} />
    <directionalLight ref={sun} color={night ? '#b6ceff' : '#fff2dc'} intensity={night ? .85 : 2.8} castShadow={profile.shadows}
      shadow-mapSize={[profile.shadowSize,profile.shadowSize]} shadow-camera-left={-profile.shadowExtent}
      shadow-camera-right={profile.shadowExtent} shadow-camera-top={profile.shadowExtent} shadow-camera-bottom={-profile.shadowExtent}
      shadow-camera-near={1} shadow-camera-far={180} shadow-bias={quality==='low'?-.0003:-.00012} shadow-normalBias={quality==='low'?.12:quality==='medium'?.055:.035} />
  </>;
}
