import { Html } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { obstacles } from '../../data/city';
import { explorationLocations } from '../../data/explorationLocations';
import { locations } from '../../data/locations';
import { referenceWorldLayout as layout } from '../data/referenceWorld';

// Only imported by the existing DEV-only WorldOverview. Never changes blockers,
// mission definitions, the active world, or the normal third-person camera.
export const LAYOUT_GRID_SPACING = 256;
export function CurrentWorldLayoutOverlay({ grid, collisions, triggers }: {
  grid: boolean; collisions: boolean; triggers: boolean;
}) {
  const geometry = useMemo(() => {
    const positions: number[] = [], colors: number[] = [];
    const segment = (a: number[], b: number[], color: number[]) => {
      positions.push(a[0], .3, a[1], b[0], .3, b[1]); colors.push(...color, ...color);
    };
    const loop = (points: number[][], color: number[]) => points.forEach((p, i) => segment(p, points[(i + 1) % points.length], color));
    const b = layout.worldBounds;
    loop([[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]], [1,.65,.12]);
    if (grid) {
      for (let x = b.minX; x <= b.maxX; x += LAYOUT_GRID_SPACING) segment([x,b.minZ],[x,b.maxZ],x===0?[.9,.35,.3]:[.32,.48,.48]);
      for (let z = b.minZ; z <= b.maxZ; z += LAYOUT_GRID_SPACING) segment([b.minX,z],[b.maxX,z],z===0?[.3,.55,.95]:[.32,.48,.48]);
    }
    if (collisions) for (const o of obstacles) {
      const hx=o.localHalfX??o.halfX,hz=o.localHalfZ??o.halfZ,c=Math.cos(o.rotation??0),s=Math.sin(o.rotation??0);
      loop([[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([x,z])=>[o.x+x*c+z*s,o.z+z*c-x*s]),[1,.15,.25]);
    }
    if (triggers) {
      const circle = (position: readonly number[], radius: number, color: number[]) => loop(Array.from({length:64},(_,i)=>[position[0]+radius*Math.cos(i*Math.PI/32),position[1]+radius*Math.sin(i*Math.PI/32)]),color);
      for (const l of explorationLocations) { circle(l.position,l.discoveryRadius,[.3,.5,1]); circle(l.position,l.interactionRadius,[.3,1,.65]); }
      for (const l of locations) circle(l.arrival,l.radius,[1,.68,.1]);
    }
    const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(positions,3));result.setAttribute('color',new Float32BufferAttribute(colors,3));return result;
  }, [grid,collisions,triggers]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <group name="current-world-layout-overlays" userData={{grid,collisions,triggers,gridSpacing:LAYOUT_GRID_SPACING,collisionCount:obstacles.length,missionCount:locations.length,explorationCount:explorationLocations.length}}>
    <lineSegments geometry={geometry} renderOrder={10000}><lineBasicMaterial vertexColors transparent opacity={.68} depthTest={false} depthWrite={false} toneMapped={false}/></lineSegments>
    {grid&&<>
      {Array.from({length:13},(_,i)=>layout.worldBounds.minX+i*LAYOUT_GRID_SPACING).map(x=><Html key={`x${x}`} position={[x,1,layout.worldBounds.maxZ]} center style={{pointerEvents:'none'}}><span style={{fontSize:10,color:'#173b42',background:'#ffffffe0',padding:2,whiteSpace:'nowrap'}}>X {x}</span></Html>)}
      {Array.from({length:9},(_,i)=>layout.worldBounds.minZ+i*LAYOUT_GRID_SPACING).map(z=><Html key={`z${z}`} position={[layout.worldBounds.minX,1,z]} center style={{pointerEvents:'none'}}><span style={{fontSize:10,color:'#173b42',background:'#ffffffe0',padding:2,whiteSpace:'nowrap'}}>Z {z}</span></Html>)}
    </>}
  </group>;
}
