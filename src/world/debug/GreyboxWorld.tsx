import { useMemo,useRef,useState } from 'react';
import referenceUrl from '../../../docs/references/world-map-reference.png?url';
import { createGreyboxGeometry, renderGreybox, getSiteInfo, greyboxBuildings, greyboxSummary, type GreyboxView } from './greyboxModel';
import GreyboxDrawing,{initialLayers,type GreyboxLayers} from './GreyboxDrawing';
import './greybox-world.css';

const layerLabels:Record<keyof GreyboxLayers,string>={grid:'256 m 格線',centers:'道路中心線',campuses:'基地範圍',route:'出生點至據點路徑',markers:'據點標籤',footprint:'選定建築占地'};
const main=greyboxBuildings.filter(b=>b.facility||b.id==='headquarters');
const other=greyboxBuildings.filter(b=>!b.facility&&b.id!=='headquarters');
const fmt=(n:number)=>Number(n.toFixed(2)).toLocaleString('zh-TW');
const coord=(a:readonly number[]|undefined)=>a?a.map(n=>n.toFixed(1)).join(' / '):'—';
export default function GreyboxWorld({standalone=false}:{standalone?:boolean}){
  const geometry=useMemo(createGreyboxGeometry,[]);
  const [view,setView]=useState<GreyboxView>('oblique'),[selected,setSelected]=useState('xinying'),[zoom,setZoom]=useState(1),[heading,setHeading]=useState(0);
  const [layers,setLayers]=useState(initialLayers),[reference,setReference]=useState(false);
  const drawing=useRef<HTMLDivElement>(null);
  const frame=useMemo(()=>renderGreybox(geometry,view,selected,zoom,view==='top'?0:heading),[geometry,view,selected,zoom,heading]);
  const info=useMemo(()=>getSiteInfo(selected),[selected]);
  const b=info.building;
  const changeView=(next:GreyboxView)=>{setView(next);setZoom(1);setHeading(0);};
  const download=()=>{
    const svg=drawing.current?.querySelector('svg');if(!svg)return;
    const data=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(data);
    const a=document.createElement('a');a.href=url;a.download=`lohas-greybox-${view}-${selected}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <main className="gb-page" data-greybox-world data-view={view} data-selected-id={selected}>
    <header className="gb-header"><div><h1>樂活狂飆・世界灰模</h1><p>以正式世界配置檢查 3D 量體、海岸、道路和入口；所有尺寸均為遊戲單位，未按插畫放大。</p></div>{!standalone&&<nav><a href="?scene=reference-world">參考藍圖</a><a href="./">返回遊戲</a></nav>}</header>
    <section className="gb-summary" aria-label="世界規格"><div><strong>{greyboxSummary.width.toLocaleString()} × {greyboxSummary.depth.toLocaleString()}</strong><span>世界範圍（m）</span></div><div><strong>{greyboxSummary.roads}</strong><span>道路段</span></div><div><strong>{greyboxSummary.buildings}</strong><span>建築量體</span></div><div><strong>{greyboxSummary.sites}</strong><span>服務據點</span></div></section>
    <div className="gb-workspace">
      <section className="gb-viewer">
        <div className="gb-toolbar">
          <div role="group" aria-label="視角選擇">{([['oblique','3D 斜俯視'],['top','正上方'],['site','據點近景']] as const).map(([v,label])=><button key={v} aria-pressed={view===v} onClick={()=>changeView(v)}>{label}</button>)}</div>
          <div role="group" aria-label="縮放"><button aria-label="縮小" disabled={zoom<=.7} onClick={()=>setZoom(z=>Math.max(.7,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button aria-label="放大" disabled={zoom>=3} onClick={()=>setZoom(z=>Math.min(3,z+.25))}>＋</button><button onClick={()=>{setZoom(1);setHeading(0);}}>重置</button></div>
          <label className="gb-angle">旋轉 <input aria-label="旋轉視角" type="range" min="-45" max="45" step="5" disabled={view==='top'} value={heading} onChange={e=>setHeading(+e.target.value)}/></label>
        </div>
        <div className="gb-drawing" ref={drawing}><GreyboxDrawing frame={frame} selected={selected} layers={layers} onSelect={setSelected}/></div>
        <div className="gb-legend"><span><i style={{background:'#8b9696'}}/>道路</span><span><i style={{background:'#dce8ea'}}/>海洋</span><span><i style={{background:'#a5bdc0'}}/>魚塭</span><span><i style={{background:'#c6cdb7'}}/>農田</span><span><i style={{background:'#f4ddab'}}/>選定建築</span><span><i className="gb-dot" style={{background:'#377bb1'}}/>出生點</span><span><i className="gb-dot" style={{background:'#e6a751'}}/>抵達</span><span><i className="gb-dot" style={{background:'#3c7660'}}/>入口</span></div>
        <div className="gb-actions"><button onClick={()=>setReference(r=>!r)} aria-expanded={reference}>{reference?'隱藏':'比對'}正式參考圖</button><button onClick={download}>匯出目前灰模 SVG</button></div>
        {reference&&<figure className="gb-reference"><img src={referenceUrl} alt="正式虛擬世界設計參考圖"/><figcaption>原始參考圖只供比對；插畫屋頂和標籤不等於實際建物占地。</figcaption></figure>}
      </section>
      <aside className="gb-inspector">
        <h2>據點與比例檢查</h2>
        <label htmlFor="gb-building">選擇建築</label><select id="gb-building" value={selected} onChange={e=>setSelected(e.target.value)}>
          <optgroup label="主要據點／總部">{main.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
          <optgroup label="其他既有建築">{other.map(b=><option key={b.id} value={b.id}>{b.name}（{b.id}）</option>)}</optgroup>
        </select>
        <button className="gb-primary" onClick={()=>changeView('site')}>放大此建築與道路</button>
        <h3>{b.name}</h3>
        <dl><dt>中心 X / Z</dt><dd>{coord(b.center)}</dd><dt>寬 × 深 × 高（m）</dt><dd>{fmt(b.width)} × {fmt(b.depth)} × {fmt(b.height)}</dd><dt>地面占地</dt><dd>{fmt(b.width*b.depth)} m²</dd><dt>入口 X / Z</dt><dd>{coord(info.entrance)}</dd><dt>抵達 X / Z</dt><dd>{coord(info.arrival)}</dd><dt>路網距離</dt><dd>{info.route.length?`${fmt(Math.round(info.distance))} m`:'未連通'}</dd><dt>接駁主道路寬</dt><dd>{info.roadWidth?`${info.roadWidth} m`:'—'}</dd></dl>
        {info.roadWidth&&<div className="gb-ratio"><strong>比例對照</strong><div><span>主道路寬</span><i style={{width:'100%'}}/><b>{info.roadWidth} m</b></div><div><span>建築正面寬</span><i style={{width:`${Math.min(100,b.width/info.roadWidth*100)}%`}}/><b>{fmt(b.width)} m</b></div><p>建築寬是主路寬的 {Math.round(b.width/info.roadWidth*100)}%。此比例尚待美術驗收。</p></div>}
        <fieldset><legend>檢查圖層</legend>{(Object.keys(layerLabels) as (keyof GreyboxLayers)[]).map(key=><label key={key}><input type="checkbox" checked={layers[key]} onChange={e=>setLayers(l=>({...l,[key]:e.target.checked}))}/>{layerLabels[key]}</label>)}</fieldset>
        <p className="gb-note">灰模使用原路面幾何與山體高度，建築為設定尺寸的旋轉方盒，而非完整 GLB 網格。路線代表圖論連通，不代表完成實車驗收。</p>
      </aside>
    </div>
    <footer>獨立審閱模式・不載入駕駛或任務存檔；不修改正式 MAP UI。</footer>
  </main>;
}
