import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh, Vector3 } from 'three';
import type { CelestialState } from './celestialCycle';

const vertexShader = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float daylight;
  uniform float twilight;
  uniform vec3 sunDirection;
  uniform vec3 moonDirection;
  uniform vec3 dayTop;
  uniform vec3 dayHorizon;
  uniform vec3 nightTop;
  uniform vec3 nightHorizon;
  uniform vec3 sunsetHorizon;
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
    vec3 horizon = mix(dayHorizon, sunsetHorizon, twilight);
    vec3 color = mix(mix(nightHorizon, nightTop, elevation),
      mix(horizon, dayTop, elevation), daylight);

    if (daylight < 1.0) {
      // Project onto cube faces so stars also stay round near the zenith.
      vec3 axis = abs(ray);
      vec2 starUv;
      float face;
      if (axis.y >= axis.x && axis.y >= axis.z) {
        starUv = ray.xz / axis.y;
        face = ray.y > 0.0 ? 0.0 : 1.0;
      } else if (axis.x >= axis.z) {
        starUv = ray.zy / axis.x;
        face = ray.x > 0.0 ? 2.0 : 3.0;
      } else {
        starUv = ray.xy / axis.z;
        face = ray.z > 0.0 ? 4.0 : 5.0;
      }
      vec2 grid = starUv * 40.0;
      vec2 cell = floor(grid) + face * vec2(37.0, 71.0);
      float seed = hash(cell);
      vec2 offset = vec2(hash(cell + 4.7), hash(cell + 13.2)) * 0.7 + 0.15;
      float star = 1.0 - smoothstep(0.015, mix(0.055, 0.13, seed), length(fract(grid) - offset));
      star *= step(0.93, seed) * smoothstep(-0.01, 0.08, ray.y);
      color += moonColor * star * mix(0.45, 1.0, seed) * (1.0 - daylight);

      vec3 right = normalize(cross(moonDirection, vec3(0.0, 1.0, 0.0)));
      vec3 up = normalize(cross(right, moonDirection));
      vec2 moonUv = vec2(dot(ray, right), dot(ray, up)) / 0.045;
      float disc = 1.0 - smoothstep(0.94, 1.0, length(moonUv));
      float shadow = smoothstep(0.88, 0.95, length(moonUv - vec2(0.47, 0.15)));
      float moon = disc * shadow * step(0.0, dot(ray, moonDirection));
      float moonVisibility = (1.0 - daylight) * smoothstep(-0.06, 0.02, moonDirection.y);
      color += moonColor * pow(max(dot(ray, moonDirection), 0.0), 420.0) * 0.13 * moonVisibility;
      color = mix(color, moonColor, moon * moonVisibility);
    }
    if (daylight > 0.0) {
      float alignment = max(dot(ray, sunDirection), 0.0);
      float sunVisibility = smoothstep(-0.08, 0.03, sunDirection.y);
      vec3 warmSun = mix(sunColor, sunsetHorizon, twilight * 0.6);
      color += warmSun * pow(alignment, 320.0) * 0.32 * sunVisibility;
      float sun = smoothstep(cos(0.049), cos(0.044), alignment) * sunVisibility;
      color = mix(color, warmSun, sun);

      vec2 cloudUv = ray.xz / max(ray.y + 0.3, 0.12) * 3.0;
      float density = clouds(cloudUv + vec2(2.4, 7.1));
      float cover = smoothstep(0.52, 0.72, density);
      cover *= smoothstep(-0.02, 0.045, ray.y) * (1.0 - smoothstep(0.75, 1.0, ray.y));
      vec3 white = mix(cloudColor * 0.84, cloudColor, smoothstep(0.53, 0.76, density));
      color = mix(color, white, cover * 0.95 * daylight * (1.0 - sun * 0.8));
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function Sky({ cycle }: { cycle: MutableRefObject<CelestialState> }) {
  const sky = useRef<Mesh>(null);
  const uniforms = useMemo(() => ({
    daylight: { value: 1 },
    twilight: { value: 0 },
    sunDirection: { value: new Vector3() },
    moonDirection: { value: new Vector3() },
    dayTop: { value: new Color('#438fe5') },
    dayHorizon: { value: new Color('#b9e4ff') },
    nightTop: { value: new Color('#050e2b') },
    nightHorizon: { value: new Color('#203b65') },
    sunsetHorizon: { value: new Color('#f4ac7c') },
    cloudColor: { value: new Color('#ffffff') },
    sunColor: { value: new Color('#fff1a6') },
    moonColor: { value: new Color('#edf3ff') },
  }), []);

  useFrame(({ camera }) => {
    sky.current?.position.copy(camera.position);
    uniforms.daylight.value = cycle.current.daylight;
    uniforms.twilight.value = cycle.current.twilight;
    uniforms.sunDirection.value.copy(cycle.current.sun);
    uniforms.moonDirection.value.copy(cycle.current.moon);
  }, -.3);

  return <mesh ref={sky} name="day-night-sky" frustumCulled={false} renderOrder={-100} raycast={() => {}}>
    <sphereGeometry args={[6000, 32, 16]} />
    <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
      side={BackSide} depthWrite={false} fog={false} toneMapped={false} />
  </mesh>;
}
