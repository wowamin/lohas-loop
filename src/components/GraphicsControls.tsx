import { useEffect, useState } from 'react';
import { useVisual } from '../stores/visual';
import { useGame } from '../stores/game';
import { isQuality } from '../game/rendering/quality';
import type { RenderTelemetry } from '../game/rendering/Lighting';
import { usePwa } from '../pwa/register';
import { currentSkyHour, formatSkyHour } from '../game/rendering/celestialCycle';

export function GraphicsControls({ onOffline }: { onOffline: () => void }) {
  const visual=useVisual(),moving=useGame(s=>s.speed!==0||s.transferPhase!=='stowed');
  const online=usePwa(s=>s.online),saveNotice=useGame(s=>s.saveNotice);
  const [stats,setStats]=useState<RenderTelemetry>();
  useEffect(()=>{if(!visual.panelOpen)return;const timer=setInterval(()=>setStats(window.__LOHAS_RENDERING__?{...window.__LOHAS_RENDERING__}:undefined),750);return()=>clearInterval(timer);},[visual.panelOpen]);
  const showcase=visual.viewMode==='showcase';
  const skyViewing=visual.viewMode==='sky';
  const skyReturnLabel=visual.skyReturnMode==='showcase'?'返回建築':'返回駕駛';
  const skyHour=currentSkyHour(visual);
  const lookAtSky=()=>{if(!moving||skyViewing)visual.openSkyView();};
  const changeTime=(hour:number)=>{visual.setSkyHour(hour);lookAtSky();};
  const changeDayNight=(time:'day'|'night')=>{visual.setTimeOfDay(time);lookAtSky();};
  return <section className={`graphics-controls${visual.panelOpen?' is-open':''}`} aria-label="畫面設定">
    <div className="graphics-toolbar">
      <button type="button" onClick={onOffline}>{online?'安裝／離線':'離線中'}</button>
      <button type="button" aria-expanded={visual.panelOpen} aria-controls="graphics-settings" onClick={visual.togglePanel}>畫面設定</button>
      <button type="button" className="showcase-toggle" disabled={!showcase&&!skyViewing&&moving} title={!showcase&&!skyViewing&&moving?'請先停車並完成接送流程':undefined} onClick={()=>skyViewing?visual.closeSkyView():visual.setViewMode(showcase?'game':'showcase')}>{skyViewing?skyReturnLabel:showcase?'返回駕駛':'建築展示'}</button>
    </div>
    <div className="sky-controls" role="group" aria-label="天空時段">
      <button type="button" aria-pressed={visual.timeOfDay==='day'} onClick={()=>changeDayNight('day')} title={moving&&!skyViewing?'行駛中切換光線；停車後切換可觀看太陽':'切換白天並觀看太陽'}><span aria-hidden="true">☀</span>白天</button>
      <button type="button" aria-pressed={visual.timeOfDay==='night'} onClick={()=>changeDayNight('night')} title={moving&&!skyViewing?'行駛中切換光線；停車後切換可觀看月亮':'切換夜晚並觀看月亮'}><span aria-hidden="true">☾</span>夜晚</button>
    </div>
    {skyViewing&&<p className="sky-view-hint" role="status">{visual.timeOfDay==='day'?'正在觀看太陽':'正在觀看月亮'} · 點「{skyReturnLabel}」繼續</p>}
    {saveNotice&&<p className="save-notice" role="status">{saveNotice}</p>}
    {visual.panelOpen&&<div id="graphics-settings">
      <div className="sky-time-setting">
        <label htmlFor="sky-hour">天空時間<output htmlFor="sky-hour">{formatSkyHour(skyHour)}</output></label>
        <input id="sky-hour" aria-label="天空時間" type="range" min="0" max="24" step="0.1" value={Math.round(skyHour*10)/10} onChange={event=>changeTime(Number(event.target.value))} />
        <div className="sky-time-presets" role="group" aria-label="日出日落預覽">
          <button type="button" onClick={()=>changeTime(6.5)}>東方日出</button>
          <button type="button" onClick={()=>changeTime(17.5)}>西方日落</button>
        </div>
        <p>清晨從東方升起，傍晚向西方落下。</p>
        <label className="graphics-check"><input type="checkbox" checked={visual.skyAutomatic} onChange={event=>visual.setSkyAutomatic(event.target.checked)} />自動日夜循環</label>
        <small className="sky-cycle-note">每 12 分鐘一個日夜</small>
      </div>
      <label>畫質<select aria-label="畫質" value={visual.qualityMode==='auto'?'auto':visual.quality} onChange={e=>{if(e.target.value==='auto')visual.setAutomaticQuality();else if(isQuality(e.target.value))visual.setQuality(e.target.value);}}><option value="auto">自動 · 依裝置調整</option><option value="low">低 Low · 輕量</option><option value="medium">中 Medium · 平衡</option><option value="high">高 High · 精緻</option></select></label>
      <p className="quality-explanation" role="status">{visual.qualityMode==='auto'?`目前自動採用${visual.quality==='low'?'低':visual.quality==='medium'?'中':'高'}畫質。${visual.qualityReason}`:'已使用手動畫質，不會隨幀率自動切換。'}</p>
      <label className="graphics-check"><input type="checkbox" checked={visual.bloom} disabled={visual.quality!=='high'} onChange={e=>visual.setBloom(e.target.checked)} />柔和高光 Bloom</label>
      <p className="graphics-stats" aria-live="off">{stats?`${Math.round(stats.fps)} FPS · ${stats.calls} draw calls · ${stats.geometries} 幾何 · ${stats.textures} 貼圖`:'正在取樣畫面…'}</p>
      {stats?.environment==='fallback'&&<p>環境反射載入失敗，已保留天空與基本照明。</p>}
    </div>}
    {showcase&&<div className="showcase-settings">
      <label>展示建築<select aria-label="展示建築" value={visual.building} onChange={e=>visual.setBuilding(e.target.value)}><option value="headquarters">樂活總部</option><option value="clinic">樂活全齡綜合診所</option><option value="yuguang-community-center">樂活島日間作業設施</option><option value="daihe">大和日照中心</option><option value="annan">安南日照中心</option><option value="longshan">七股龍山日照中心</option><option value="yihe">七股義合日照中心</option><option value="xinying">新營日照中心</option></select></label>
      <p>拖曳環繞 · 右鍵平移 · 滾輪縮放<br/>展示期間暫停駕駛與接送</p>
      <button type="button" onClick={visual.requestCapture}>擷取 PNG 畫面</button><span role="status">{visual.captureStatus}</span>
    </div>}
  </section>;
}
