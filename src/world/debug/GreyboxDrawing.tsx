import type { MouseEvent } from 'react';
import { WIDTH,HEIGHT, type GreyboxFrame } from './greyboxModel';

export type GreyboxLayers={grid:boolean;centers:boolean;campuses:boolean;route:boolean;markers:boolean;footprint:boolean};
export const initialLayers:GreyboxLayers={grid:false,centers:false,campuses:true,route:true,markers:true,footprint:true};

const shortName=(name:string)=>name.replace('日照中心','').replace('日間作業設施','').replace('樂活七股','七股').replace('永春','');
const inView=(x:number,y:number)=>x>10&&y>20&&x<WIDTH-10&&y<HEIGHT-10;
export default function GreyboxDrawing({frame,selected,layers,onSelect}:{
  frame:GreyboxFrame;selected:string;layers:GreyboxLayers;onSelect?:(id:string)=>void;
}){
  const select=(e:MouseEvent<SVGSVGElement>)=>{const id=(e.target as Element).closest('[data-greybox-building]')?.getAttribute('data-greybox-building');if(id)onSelect?.(id);};
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="以世界座標投影的三維灰模" data-greybox-drawing onClick={select} fontFamily="system-ui, 'Noto Sans TC', sans-serif">
    <rect width={WIDTH} height={HEIGHT} fill="#dce8ea"/>
    <path d={frame.outline} fill="none" stroke="#87999a" strokeDasharray="6 5" strokeWidth="1.3"/>
    <path d={frame.land} fill="#e7e9e2" stroke="#8e9a94" strokeWidth="1.6"/>
    {layers.grid&&<path d={frame.grid} fill="none" stroke="#a8b2af" strokeWidth=".7" opacity=".68"/>}
    {frame.plots.map(p=><path key={p.id} d={p.d} fill={p.kind==='fishpond'?'#a5bdc0':'#c6cdb7'} stroke="#87928c" strokeWidth=".75"/>)}
    {layers.campuses&&frame.campus.map(p=><path key={p.id} d={p.d} fill="#d7dfd5" stroke="#afbbb0" strokeWidth=".9" strokeDasharray="3 2"/>)}
    <path d={frame.plaza} fill="#cbd1c9" stroke="#9caaa1" strokeWidth=".9"/>
    <path d={frame.paving} fill="#f5f5ee"/>
    <path d={frame.asphalt} fill="#8b9696" fillRule="nonzero"/>
    {layers.centers&&<path d={frame.roadLines} fill="none" stroke="#f5f4db" strokeWidth="1.1" strokeDasharray="4 3"/>}
    {frame.mountains.map((m,i)=><path key={i} d={m.d} fill={m.color} stroke={m.color} strokeWidth=".5"/>)}
    <path d={frame.fountain} fill="#9db6ba" stroke="#748e90" strokeWidth=".8"/>
    {layers.route&&<path d={frame.route} stroke="#d18531" strokeWidth="2.8" opacity=".94" strokeLinejoin="round" strokeLinecap="round" fill="none" data-greybox-route/>}
    {layers.footprint&&<path d={frame.selectedFootprint} stroke="#b36f24" fill="none" strokeWidth="1.6" strokeDasharray="3 2"/>}
    {frame.boxes.map((f,i)=><path key={i} data-greybox-building={f.id} d={f.d} fill={f.id===selected?(f.fill==='#f0f1eb'||f.fill==='#d8ddda'?'#f4ddab':f.fill==='#8e9897'||f.fill==='#8f9995'?'#c7a36b':'#ddc18b'):f.fill} stroke={f.id===selected?'#97733e':f.stroke} strokeWidth=".65" style={{cursor:onSelect?'pointer':undefined}}/>)}
    {layers.markers&&frame.markers.filter(m=>inView(m.x,m.y)).map(m=><g key={m.id} data-greybox-building={m.id} style={{cursor:onSelect?'pointer':undefined}} transform={`translate(${m.x},${m.y})`}>
      <title>{m.name}</title><path d="M0 0L0 -16" stroke="#5b6c68" strokeWidth="1.2"/>
      <circle cy="-21" r="11" fill={m.id===selected?'#9d672d':'#344e49'} stroke="#f8f9f5" strokeWidth="1.5"/>
      <text y="-17.2" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">{m.label}</text>
      <text x="15" y="-17" fill="#283e39" stroke="#f2f4ec" strokeWidth="3" paintOrder="stroke" fontWeight="650" fontSize="13">{shortName(m.name)}</text>
    </g>)}
    {layers.route&&inView(frame.spawn.x,frame.spawn.y)&&<g transform={`translate(${frame.spawn.x},${frame.spawn.y})`}><circle r="4.5" fill="#377bb1" stroke="white" strokeWidth="1.4"/><title>出生點</title></g>}
    {frame.arrival&&inView(frame.arrival.x,frame.arrival.y)&&<g transform={`translate(${frame.arrival.x},${frame.arrival.y})`}><circle r="4.2" fill="#e6a751" stroke="#fff" strokeWidth="1.4"/><title>選定據點抵達點</title></g>}
    {frame.entrance&&inView(frame.entrance.x,frame.entrance.y)&&<g transform={`translate(${frame.entrance.x},${frame.entrance.y})`}><rect x="-3" y="-3" width="6" height="6" fill="#3c7660" stroke="#fff" strokeWidth="1"/><title>選定據點入口</title></g>}
    <g transform="translate(34 36)" fill="#304a47" stroke="#304a47"><g transform={`rotate(${frame.northAngle})`}><path d="M0 -17 L7 6 L0 2 L-7 6Z"/><text x="0" y="-23" stroke="none" textAnchor="middle" fontSize="12" fontWeight="700">N</text></g></g>
    <g transform={`translate(30 ${HEIGHT-38})`} stroke="#314b46" fill="#314b46"><path d={`M0 -5 V5 M0 0 H${frame.scale} M${frame.scale} -5 V5`} fill="none" strokeWidth="2"/><text x={frame.scale/2} y="-9" textAnchor="middle" stroke="none" fontSize="12">{frame.scaleValue} m</text></g>
  </svg>;
}
