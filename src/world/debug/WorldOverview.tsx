import { useFrame,useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useLayoutEffect,useRef,useState } from 'react';
import { Box3,OrthographicCamera,Vector3 } from 'three';
import { referenceWorldLayout as layout } from '../data/referenceWorld.ts';
import { campusPoint } from '../systems/campusGeometry.ts';
import { environmentTrees } from '../data/referenceEnvironment.ts';
import { buildings as activeBuildings } from '../../data/city';
import { CurrentWorldLayoutOverlay } from './CurrentWorldLayoutOverlay';

const sceneryViews={
  headquarters:{name:'圓環總部與前庭',position:[130,95,155],target:[38,3,20],halfH:85},
  coast:{name:'西岸海景',position:[-1880,560,960],target:[-1030,0,180],halfH:530},
  mountains:{name:'東側山景',position:[310,640,390],target:[1030,110,-370],halfH:520},
  countryside:{name:'北側田園',position:[-1250,700,-260],target:[-310,0,-590],halfH:540},
};

declare global {interface Window {__LOHAS_WORLD_REVIEW__?:unknown;__LOHAS_LAYOUT_AUDIT__?:unknown}}
export default function WorldOverview(){
  const {camera:original,set,size,gl,scene}=useThree(),camera=useRef(new OrthographicCamera());
  const previousCamera=useRef(original);
  const [mode,setMode]=useState<'top'|'oblique'|'site'|'scenery'>('top'),[selected,setSelected]=useState('daihe'),[scenery,setScenery]=useState<keyof typeof sceneryViews>('coast');
  const [grid,setGrid]=useState(true),[collisions,setCollisions]=useState(false),[triggers,setTriggers]=useState(false);
  useLayoutEffect(()=>{set({camera:camera.current});return()=>set({camera:previousCamera.current});},[set]);
  useLayoutEffect(()=>{
    const c=camera.current,aspect=size.width/size.height;
    const bounds=layout.worldBounds;
    let halfH=Math.max((bounds.maxZ-bounds.minZ)*.58,(bounds.maxX-bounds.minX)*.58/aspect),target=[0,0,0];
    if(mode==='top'){c.position.set(0,3000,0);c.up.set(0,0,-1);}
    else if(mode==='oblique'){halfH=Math.max(970,1640/aspect);c.position.set(0,2350,2000);c.up.set(0,1,0);}
    else if(mode==='scenery'){
      const view=sceneryViews[scenery];c.position.set(view.position[0],view.position[1],view.position[2]);c.up.set(0,1,0);target=view.target;halfH=Math.max(view.halfH,view.halfH*1.2/aspect);
    }else{
      const f=layout.facilityAnchors.find(f=>f.facilityId===selected)!,p=campusPoint(f.site,100,145),t=campusPoint(f.site,0,27);
      c.position.set(p[0],110,p[1]);c.up.set(0,1,0);target=[t[0],0,t[1]];halfH=Math.max(85,105/aspect);
    }
    c.left=-halfH*aspect;c.right=halfH*aspect;c.top=halfH;c.bottom=-halfH;c.near=.1;c.far=18000;
    c.lookAt(target[0],target[1],target[2]);c.updateProjectionMatrix();gl.domElement.dataset.inspectionMode=mode;
  },[mode,selected,scenery,size.width,size.height,gl]);
  const timer=useRef(0);
  useFrame((_,dt)=>{
    timer.current+=dt;if(timer.current<.4)return;timer.current=0;
    const roads=scene.getObjectByName('reference-road-surfaces');
    const buildings=layout.facilityAnchors.map(f=>{
      const name=f.facilityId==='lohas-island'?'lohas-island-building':`${f.facilityId}-center-building`,group=scene.getObjectByName(name),position=group?.getWorldPosition(new Vector3());
      return {facilityId:f.facilityId,buildingId:f.buildingId,position:position?.toArray()??null,rotation:group?.rotation.y??null};
    });
    const terrain=scene.getObjectByName('reference-virtual-geography'),vegetation=scene.getObjectByName('street-vegetation');
    const portals=layout.facilityAnchors.map(f=>({facilityId:f.facilityId,position:scene.getObjectByName(`entrance-portal-${f.facilityId}`)?.getWorldPosition(new Vector3()).toArray()??null}));
    const modelNames=[...layout.facilityAnchors.map(f=>({id:f.buildingId,name:f.facilityId==='lohas-island'?'lohas-island-building':`${f.facilityId}-center-building`})),{id:'headquarters',name:'headquarters-reference-building'},{id:'clinic',name:'clinic-building'}];
    scene.updateMatrixWorld(true);
    window.__LOHAS_LAYOUT_AUDIT__={mode,camera:{type:camera.current.type,position:camera.current.position.toArray(),up:camera.current.up.toArray(),left:camera.current.left,right:camera.current.right,top:camera.current.top,bottom:camera.current.bottom},
      worldCorners:[[layout.worldBounds.minX,layout.worldBounds.minZ],[layout.worldBounds.maxX,layout.worldBounds.minZ],[layout.worldBounds.maxX,layout.worldBounds.maxZ],[layout.worldBounds.minX,layout.worldBounds.maxZ]].map(([x,z])=>new Vector3(x,0,z).project(camera.current).toArray()),
      models:modelNames.map(({id,name})=>{const object=scene.getObjectByName(name),definition=activeBuildings.find(b=>b.id===id);const bounds=object?new Box3().setFromObject(object):null;return{id,name,position:object?.getWorldPosition(new Vector3()).toArray()??null,rotation:object?.rotation.y??null,bounds:bounds&&!bounds.isEmpty()?{min:bounds.min.toArray(),max:bounds.max.toArray()}:null,configuredFootprint:definition?{halfX:definition.halfX,halfZ:definition.halfZ,height:definition.height}:null};}),
      overlay:{grid,collisions,triggers},canvasCount:document.querySelectorAll('canvas').length};
    window.__LOHAS_WORLD_REVIEW__={mode,scenery,buildings,portals,centralCampus:{headquarters:scene.getObjectByName('headquarters-reference-building')?.getWorldPosition(new Vector3()).toArray(),modelLoaded:!!scene.getObjectByName('headquarters-reference'),fountain:scene.getObjectByName('central-reference-fountain')?.getWorldPosition(new Vector3()).toArray()},roadSegments:roads?.userData.roadSegments??[],nodes:roads?.userData.nodes??{},canvasCount:document.querySelectorAll('canvas').length,
      environment:{triangles:terrain?.userData.triangles,meshes:terrain?.children.length,trees:environmentTrees.length,forest:environmentTrees.filter(t=>t.background).length,groundedForest:vegetation?.userData.groundedForest,shoreBreak:!!terrain?.getObjectByName('reference-shore-break'),mountains:!!terrain?.getObjectByName('reference-eastern-mountains'),lighthouse:!!terrain?.getObjectByName('reference-lighthouse'),sailboat:!!terrain?.getObjectByName('reference-sailboat')}};
  });
  return <>
    {mode==='top'&&<CurrentWorldLayoutOverlay grid={grid} collisions={collisions} triggers={triggers}/>}
    {(mode==='top'||mode==='oblique')&&layout.facilityAnchors.map(f=><Html key={f.facilityId} position={[f.center[0],40,f.center[1]]} center zIndexRange={[8,0]} style={{pointerEvents:'none'}}>
      <span style={{display:'block',whiteSpace:'nowrap',background:'#fffbe4ed',border:'1px solid #64875d',borderRadius:18,padding:'5px 11px',fontSize:13,color:'#284e35'}}>{f.missionOrder??'支線'} {f.name}</span>
    </Html>)}
    <Html position={mode==='site'?[layout.facilityAnchors.find(f=>f.facilityId===selected)!.center[0],0,layout.facilityAnchors.find(f=>f.facilityId===selected)!.center[1]]:mode==='scenery'?sceneryViews[scenery].target as [number,number,number]:[0,0,0]} fullscreen calculatePosition={()=>[size.width/2,size.height/2]} zIndexRange={[30,20]} style={{pointerEvents:'none'}}><div data-world-overview style={{position:'absolute',inset:0,pointerEvents:'none'}}>
      <div style={{position:'absolute',top:18,left:18,right:18,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',pointerEvents:'auto'}}>
        <strong style={{background:'#fffbe6ec',borderRadius:15,padding:'10px 16px',fontSize:16}}>STEP 2A・現有 3D 世界盤點</strong>
        <button onClick={()=>setMode('top')}>正上方俯視</button><button onClick={()=>setMode('oblique')}>斜俯視</button>
        <select aria-label="檢查3D據點" value={mode==='site'?selected:''} onChange={e=>{setSelected(e.target.value);setMode('site');}}>
          <option value="" disabled>選擇據點近景</option>{layout.facilityAnchors.map(f=><option key={f.facilityId} value={f.facilityId}>{f.name}</option>)}
        </select><a href="./" style={{background:'#fffbe6ec',padding:'9px 15px',borderRadius:15,color:'#28513e'}}>返回駕駛</a>
        <select aria-label="檢查3D地景" value={mode==='scenery'?scenery:''} onChange={e=>{setScenery(e.target.value as keyof typeof sceneryViews);setMode('scenery');}}>
          <option value="" disabled>選擇山海近景</option>{Object.entries(sceneryViews).map(([id,view])=><option key={id} value={id}>{view.name}</option>)}
        </select>
        <span style={{background:'#fffbe6ec',borderRadius:12,padding:'8px 12px',display:'flex',gap:12,fontSize:13}}>
          <label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/>座標格線</label>
          <label><input type="checkbox" checked={collisions} onChange={e=>setCollisions(e.target.checked)}/>碰撞體</label>
          <label><input type="checkbox" checked={triggers} onChange={e=>setTriggers(e.target.checked)}/>任務與探索範圍</label>
        </span>
      </div>
      <p style={{position:'absolute',bottom:15,left:18,margin:0,padding:'8px 14px',borderRadius:12,background:'#fffbe6eb',fontSize:12,color:'#31553d'}}>↑ 北 −Z・東 +X・格線 256 單位・金色框＝世界邊界・紅＝碰撞體・金＝五站任務・藍＝發現・綠＝互動。僅開發檢視。</p>
    </div></Html>
  </>;
}
