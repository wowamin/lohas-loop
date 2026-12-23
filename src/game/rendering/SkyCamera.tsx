import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { useGame } from '../../stores/game';
import { useVisual } from '../../stores/visual';
import { createCelestialState, currentSkyHour, timeOfDayAt, updateCelestialState } from './celestialCycle';

export function SkyCamera() {
  const { camera, size } = useThree();
  const mode = useVisual(s => s.viewMode), panelOpen = useVisual(s => s.panelOpen);
  const cycle = useRef(createCelestialState(9));
  const target = useRef(camera.position.clone());
  const horizontalOffset = useRef(0);

  useEffect(() => {
    if (mode !== 'sky') return;
    const saved = { position: camera.position.clone(), quaternion: camera.quaternion.clone(),
      up: camera.up.clone(), fov: camera instanceof PerspectiveCamera ? camera.fov : 58 };
    return () => {
      camera.position.copy(saved.position); camera.quaternion.copy(saved.quaternion); camera.up.copy(saved.up);
      if (camera instanceof PerspectiveCamera) { camera.fov = saved.fov; camera.updateProjectionMatrix(); }
    };
  }, [camera, mode]);

  useEffect(() => {
    horizontalOffset.current = 0;
    if (mode !== 'sky' || !panelOpen || size.width >= 600) return;
    const panel = document.getElementById('graphics-settings')?.getBoundingClientRect();
    if (panel) horizontalOffset.current = panel.left / size.width - 1;
  }, [mode, panelOpen, size.width, size.height]);

  useFrame(() => {
    const visual = useVisual.getState();
    if (visual.viewMode !== 'sky' || !(camera instanceof PerspectiveCamera)) return;
    const game = useGame.getState();
    const sample = updateCelestialState(currentSkyHour(visual), cycle.current);
    const body = timeOfDayAt(sample.hour) === 'day' ? sample.sun : sample.moon;
    // Look over the mountains so low sunrise/sunset previews remain visible.
    camera.position.set(game.x, 600, game.z);
    camera.up.set(0, 1, 0);
    if (camera.fov !== 58) { camera.fov = 58; camera.updateProjectionMatrix(); }
    camera.lookAt(target.current.copy(camera.position).addScaledVector(body, 1000));
    camera.rotateY(Math.atan(horizontalOffset.current * Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
  }, -.6);
  return null;
}
