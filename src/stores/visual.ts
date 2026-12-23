import { create } from 'zustand';
import { isQuality, QUALITY, readDeviceCapabilities, selectDeviceQuality, type Quality } from '../game/rendering/quality.ts';
import { currentSkyHour, skyNow, timeOfDayAt, wrapSkyHour } from '../game/rendering/celestialCycle.ts';

const storageKey = 'lohas-rush-graphics-v1';
const modeKey = 'lohas-rush-graphics-mode-v1';
const timeKey = 'lohas-loop-time-of-day-v1';
const skyKey = 'lohas-loop-sky-clock-v1';
export type TimeOfDay = 'day' | 'night';
function initialSkyClock() {
  let hour = 9, automatic = true;
  try {
    hour = localStorage.getItem(timeKey) === 'night' ? 21 : 9;
    const stored = JSON.parse(localStorage.getItem(skyKey) ?? 'null');
    if (stored && Number.isFinite(stored.hour) && stored.hour >= 0 && stored.hour < 24) hour = stored.hour;
    if (stored && typeof stored.automatic === 'boolean') automatic = stored.automatic;
  } catch { /* Sky controls work without storage. */ }
  return { skyHour: hour, skyStartedAt: skyNow(), skyAutomatic: automatic, timeOfDay: timeOfDayAt(hour) };
}
function saveSkyClock(hour: number, automatic: boolean) {
  try {
    localStorage.setItem(timeKey, timeOfDayAt(hour));
    localStorage.setItem(skyKey, JSON.stringify({ hour, automatic }));
  } catch { /* Optional preference. */ }
}
const device = selectDeviceQuality(readDeviceCapabilities());
function initialQuality(): { quality: Quality; mode: 'auto' | 'manual' } {
  if(typeof location!=='undefined'){const requested=new URLSearchParams(location.search).get('quality');if(isQuality(requested))return {quality:requested,mode:'manual'};}
  try { const stored = localStorage.getItem(storageKey), mode = localStorage.getItem(modeKey);
    if (mode !== 'auto' && isQuality(stored)) return {quality:stored,mode:'manual'};
  } catch { /* Playable without storage. */ }
  return {quality:device.initial,mode:'auto'};
}
const initial = initialQuality();
type VisualState = {
  timeOfDay: TimeOfDay; setTimeOfDay: (value: TimeOfDay) => void;
  skyHour: number; skyStartedAt: number; skyAutomatic: boolean;
  setSkyHour: (hour: number) => void; setSkyAutomatic: (value: boolean) => void;
  quality: Quality; bloom: boolean; viewMode: 'game' | 'showcase' | 'sky'; building: string;
  skyReturnMode: 'game' | 'showcase'; openSkyView: () => void; closeSkyView: () => void;
  qualityMode: 'auto' | 'manual'; qualityReason: string; autoCeiling: Quality;
  captureRequest: number; captureStatus: string; panelOpen: boolean;
  setQuality: (quality: Quality) => void; setBloom: (value: boolean) => void;
  setAutomaticQuality: () => void; adaptQuality: (quality: Quality, fps: number) => void;
  setViewMode: (mode: 'game' | 'showcase') => void; setBuilding: (id: string) => void;
  requestCapture: () => void; setCaptureStatus: (value: string) => void; togglePanel: () => void;
};
export const useVisual = create<VisualState>((set, get) => ({
  ...initialSkyClock(),
  setTimeOfDay: timeOfDay => {
    if (timeOfDay !== 'day' && timeOfDay !== 'night') return;
    get().setSkyHour(timeOfDay === 'day' ? 9 : 21);
  },
  setSkyHour: hour => {
    if (!Number.isFinite(hour)) return;
    const skyHour = wrapSkyHour(hour);
    saveSkyClock(skyHour, get().skyAutomatic);
    set({ skyHour, skyStartedAt: skyNow(), timeOfDay: timeOfDayAt(skyHour) });
  },
  setSkyAutomatic: skyAutomatic => {
    const skyHour = currentSkyHour(get());
    saveSkyClock(skyHour, skyAutomatic);
    set({ skyHour, skyAutomatic, skyStartedAt: skyNow(), timeOfDay: timeOfDayAt(skyHour) });
  },
  quality: initial.quality, qualityMode:initial.mode, qualityReason:device.reason, autoCeiling:device.ceiling,
  bloom: false, viewMode: 'game', building: 'headquarters',
  skyReturnMode: 'game',
  openSkyView: () => set(state => ({ viewMode: 'sky', skyReturnMode: state.viewMode === 'sky' ? state.skyReturnMode : state.viewMode })),
  closeSkyView: () => set(state => ({ viewMode: state.skyReturnMode })),
  captureRequest: 0, captureStatus: '', panelOpen: false,
  setQuality: quality => { if (!isQuality(quality)) return; try { localStorage.setItem(storageKey, quality); localStorage.setItem(modeKey,'manual'); } catch { /* Optional preference. */ } set({ quality, qualityMode:'manual', bloom: false }); },
  setAutomaticQuality: () => { const next=selectDeviceQuality(readDeviceCapabilities()); try{localStorage.setItem(modeKey,'auto');}catch{/* Optional preference. */} set({qualityMode:'auto',quality:next.initial,autoCeiling:next.ceiling,qualityReason:next.reason,bloom:false}); },
  adaptQuality: (quality,fps) => set(s => s.qualityMode==='manual' ? s : {quality,bloom:false,qualityReason:`依實測約 ${Math.round(fps)} FPS，自動調整為${QUALITY[quality].label}畫質。`}),
  setBloom: bloom => set(state => ({ bloom: state.quality === 'high' && bloom })),
  setViewMode: viewMode => set({ viewMode, captureStatus: '' }), setBuilding: building => set({ building }),
  requestCapture: () => set(state => ({ captureRequest: state.captureRequest + 1, captureStatus: '正在擷取…' })),
  setCaptureStatus: captureStatus => set({ captureStatus }), togglePanel: () => set(state => ({ panelOpen: !state.panelOpen })),
}));
