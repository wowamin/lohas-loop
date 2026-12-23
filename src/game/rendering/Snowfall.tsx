import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Points, type BufferGeometry, type ShaderMaterial, Vector3 } from 'three';
import { useVisual } from '../../stores/visual';

const FLAKES = { low: 900, medium: 1600, high: 2400 } as const;

const vertexShader = /* glsl */ `
  attribute float fallSpeed;
  attribute float phase;
  attribute float flakeSize;
  uniform float time;
  uniform float pixelScale;
  uniform float pixelRatio;
  uniform vec3 center;
  varying float visibility;

  void main() {
    vec3 world = position;
    world.x += time * 0.45 + sin(time * 0.38 + phase) * 0.9;
    world.z += time * 0.15 + cos(time * 0.29 + phase) * 0.65;
    // Wrap a world-anchored snowfall volume around the camera, including after
    // driving or switching showcase buildings. Flakes keep their world motion.
    world.xz = mod(world.xz - center.xz + 52.0, 104.0) - 52.0 + center.xz;
    float bottom = center.y - 40.0;
    world.y = mod(world.y - time * fallSpeed - bottom, 80.0) + bottom;
    vec4 view = viewMatrix * vec4(world, 1.0);
    float depth = -view.z;
    float distanceToCamera = length(world - center);
    visibility = smoothstep(1.5, 5.0, depth)
      * (1.0 - smoothstep(42.0, 52.0, distanceToCamera))
      * smoothstep(0.2, 1.2, world.y);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(flakeSize * pixelScale / max(depth, 1.0), 1.0, 8.0 * pixelRatio);
  }
`;

const fragmentShader = /* glsl */ `
  varying float visibility;

  void main() {
    float radius = length(gl_PointCoord * 2.0 - 1.0);
    float alpha = (1.0 - smoothstep(0.25, 1.0, radius)) * visibility * 0.85;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(0.92, 0.97, 1.0, alpha);
    #include <colorspace_fragment>
  }
`;

export function Snowfall() {
  const quality = useVisual(s => s.quality);
  const snow = useRef<Points<BufferGeometry, ShaderMaterial>>(null);
  const flakes = useMemo(() => {
    const count = FLAKES.high;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 104;
      positions[i * 3 + 1] = Math.random() * 80;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 104;
      speeds[i] = 0.9 + Math.random() * 1.3;
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 0.075 + Math.random() * 0.125;
    }
    return { positions, speeds, phases, sizes };
  }, []);
  const uniforms = useMemo(() => ({
    time: { value: 0 },
    pixelScale: { value: 1 },
    pixelRatio: { value: 1 },
    center: { value: new Vector3() },
  }), []);

  useEffect(() => {
    snow.current?.geometry.setDrawRange(0, FLAKES[quality]);
  }, [quality]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { if (snow.current) snow.current.visible = !preference.matches; };
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useFrame(({ camera, gl, size }, delta) => {
    if (!snow.current?.visible) return;
    uniforms.time.value += Math.min(delta, 0.1);
    uniforms.center.value.copy(camera.position);
    uniforms.pixelRatio.value = gl.getPixelRatio();
    uniforms.pixelScale.value = size.height * gl.getPixelRatio() * camera.projectionMatrix.elements[5] * 0.5;
  });

  return <points ref={snow} name="weather-snowfall" frustumCulled={false} raycast={() => {}}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[flakes.positions, 3]} />
      <bufferAttribute attach="attributes-fallSpeed" args={[flakes.speeds, 1]} />
      <bufferAttribute attach="attributes-phase" args={[flakes.phases, 1]} />
      <bufferAttribute attach="attributes-flakeSize" args={[flakes.sizes, 1]} />
    </bufferGeometry>
    <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
      transparent depthWrite={false} toneMapped={false} />
  </points>;
}
