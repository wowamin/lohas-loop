import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh } from 'three';
import { useVisual } from '../../stores/visual';

const vertexShader = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform bool night;
  uniform vec3 dayTop;
  uniform vec3 dayHorizon;
  uniform vec3 nightTop;
  uniform vec3 nightHorizon;
  uniform vec3 cloudColor;
  uniform vec3 sunColor;
  uniform vec3 moonColor;
  varying vec3 direction;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0)), f.x), f.y);
  }

  float clouds(vec2 p) {
    float value = noise(p) * 0.55;
    value += noise(p * 2.03 + 8.3) * 0.27;
    value += noise(p * 4.09 + 16.7) * 0.13;
    value += noise(p * 8.13 + 24.1) * 0.05;
    return value;
  }

  void main() {
    vec3 ray = normalize(direction);
    float elevation = smoothstep(0.0, 0.8, max(ray.y, 0.0));
    vec3 color = night ? mix(nightHorizon, nightTop, elevation)
      : mix(dayHorizon, dayTop, elevation);
    vec3 lightDirection = normalize(vec3(0.92, 0.14, -0.36));
    float alignment = max(dot(ray, lightDirection), 0.0);

    if (night) {
      // An angular grid distributes stars across the whole sky. Each cell has
      // its own offset, brightness and size, avoiding a regular dot pattern.
      vec2 skyUv = vec2(atan(ray.z, ray.x) / 6.2831853 + 0.5,
        asin(clamp(ray.y, -1.0, 1.0)) / 3.1415927 + 0.5);
      vec2 grid = skyUv * vec2(240.0, 120.0);
      vec2 cell = floor(grid);
      float seed = hash(cell);
      vec2 offset = vec2(hash(cell + 4.7), hash(cell + 13.2)) * 0.7 + 0.15;
      float star = 1.0 - smoothstep(0.015, mix(0.055, 0.13, seed), length(fract(grid) - offset));
      star *= step(0.93, seed) * smoothstep(-0.01, 0.08, ray.y);
      color += moonColor * star * mix(0.45, 1.0, seed);

      vec3 right = normalize(cross(lightDirection, vec3(0.0, 1.0, 0.0)));
      vec3 up = normalize(cross(right, lightDirection));
      vec2 moonUv = vec2(dot(ray, right), dot(ray, up)) / 0.031;
      float disc = 1.0 - smoothstep(0.94, 1.0, length(moonUv));
      float shadow = smoothstep(0.88, 0.95, length(moonUv - vec2(0.47, 0.15)));
      float moon = disc * shadow * step(0.0, dot(ray, lightDirection));
      color += moonColor * pow(alignment, 420.0) * 0.13;
      color = mix(color, moonColor, moon);
    } else {
      color += sunColor * pow(alignment, 320.0) * 0.32;
      float sun = smoothstep(cos(0.036), cos(0.032), alignment);
      color = mix(color, sunColor, sun);

      vec2 cloudUv = ray.xz / max(ray.y + 0.3, 0.12) * 3.0;
      float density = clouds(cloudUv + vec2(2.4, 7.1));
      float cover = smoothstep(0.52, 0.72, density);
      cover *= smoothstep(-0.02, 0.045, ray.y) * (1.0 - smoothstep(0.75, 1.0, ray.y));
      vec3 white = mix(cloudColor * 0.84, cloudColor, smoothstep(0.53, 0.76, density));
      color = mix(color, white, cover * 0.95);
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function Sky() {
  const timeOfDay = useVisual(s => s.timeOfDay);
  const sky = useRef<Mesh>(null);
  const uniforms = useMemo(() => ({
    night: { value: false },
    dayTop: { value: new Color('#438fe5') },
    dayHorizon: { value: new Color('#b9e4ff') },
    nightTop: { value: new Color('#050e2b') },
    nightHorizon: { value: new Color('#203b65') },
    cloudColor: { value: new Color('#ffffff') },
    sunColor: { value: new Color('#fff1a6') },
    moonColor: { value: new Color('#edf3ff') },
  }), []);

  useLayoutEffect(() => { uniforms.night.value = timeOfDay === 'night'; }, [uniforms, timeOfDay]);

  useFrame(({ camera }) => sky.current?.position.copy(camera.position));

  return <mesh ref={sky} name="day-night-sky" frustumCulled={false} renderOrder={-100} raycast={() => {}}>
    <sphereGeometry args={[6000, 32, 16]} />
    <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
      side={BackSide} depthWrite={false} fog={false} toneMapped={false} />
  </mesh>;
}
