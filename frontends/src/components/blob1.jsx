import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Mic, MicOff } from 'lucide-react';

// --- Fixed configuration (no manual controls — tuned once, baked in) ---
const CONFIG = {
  timeScale: 1.2,
  rotationSpeedX: 0.002,
  rotationSpeedY: 0.005,

  plasmaScale: 0.2,
  plasmaBrightness: 1.31,
  voidThreshold: 0.09,

  colorDeep: 0x001433,
  colorMid: 0x0084ff,
  colorBright: 0x00ffe1,

  shellColor: 0x0066ff,
  shellOpacity: 0.41,

  // voice reactivity tuning
  idleBreathAmplitude: 0.025,
  idleBreathSpeed: 0.6,
  voiceScaleRange: 0.85,   // how much the orb can grow (fraction of radius)
  maxScale: 1.85,
  volumeSmoothing: 0.18,
  brightnessBoost: 0.9,
  lightBoost: 3.0
};

const noiseFunctions = `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    float total = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 3; i++) {
      total += snoise(p * frequency) * amplitude;
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return total;
  }
`;

export default function VoicePlasmaOrb() {
  const mountRef = useRef(null);
  const audioRef = useRef({ ctx: null, analyser: null, data: null, stream: null, source: null });
  const volumeRef = useRef(0);
  const rafRef = useRef(null);

  const [micOn, setMicOn] = useState(false);
  const [error, setError] = useState(null);
  const [requesting, setRequesting] = useState(false);

  const sceneRef = useRef({});

  // ---------------- THREE.JS SETUP (runs once) ----------------
  useEffect(() => {
    const mount = mountRef.current;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 100);
    camera.position.z = 2.4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    mount.appendChild(renderer.domElement);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    const pointLight = new THREE.PointLight(0x0088ff, 2.0, 10);
    mainGroup.add(pointLight);

    // --- Outer shell ---
    const shellGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const shellShader = {
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          float fresnel = pow(1.0 - dot(normalize(vNormal), normalize(vViewPosition)), 2.5);
          gl_FragColor = vec4(uColor, fresnel * uOpacity);
        }
      `
    };

    const shellBackMat = new THREE.ShaderMaterial({
      vertexShader: shellShader.vertexShader,
      fragmentShader: shellShader.fragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(0x000055) },
        uOpacity: { value: 0.3 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false
    });

    const shellFrontMat = new THREE.ShaderMaterial({
      vertexShader: shellShader.vertexShader,
      fragmentShader: shellShader.fragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(CONFIG.shellColor) },
        uOpacity: { value: CONFIG.shellOpacity }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false
    });

    mainGroup.add(new THREE.Mesh(shellGeo, shellBackMat));
    mainGroup.add(new THREE.Mesh(shellGeo, shellFrontMat));

    // --- Plasma ---
    const plasmaGeo = new THREE.SphereGeometry(0.998, 128, 128);
    const plasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: CONFIG.plasmaScale },
        uBrightness: { value: CONFIG.plasmaBrightness },
        uThreshold: { value: CONFIG.voidThreshold },
        uColorDeep: { value: new THREE.Color(CONFIG.colorDeep) },
        uColorMid: { value: new THREE.Color(CONFIG.colorMid) },
        uColorBright: { value: new THREE.Color(CONFIG.colorBright) }
      },
      vertexShader: `
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vPosition = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uScale;
        uniform float uBrightness;
        uniform float uThreshold;
        uniform vec3 uColorDeep;
        uniform vec3 uColorMid;
        uniform vec3 uColorBright;
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        ${noiseFunctions}
        void main() {
          vec3 p = vPosition * uScale;
          vec3 q = vec3(
            fbm(p + vec3(0.0, uTime * 0.05, 0.0)),
            fbm(p + vec3(5.2, 1.3, 2.8) + uTime * 0.05),
            fbm(p + vec3(2.2, 8.4, 0.5) - uTime * 0.02)
          );
          float density = fbm(p + 2.0 * q);
          float t = (density + 0.4) * 0.8;
          float alpha = smoothstep(uThreshold, 0.7, t);

          vec3 cWhite = vec3(1.0, 1.0, 1.0);
          vec3 color = mix(uColorDeep, uColorMid, smoothstep(uThreshold, 0.5, t));
          color = mix(color, uColorBright, smoothstep(0.5, 0.8, t));
          color = mix(color, cWhite, smoothstep(0.8, 1.0, t));

          float facing = dot(normalize(vNormal), normalize(vViewPosition));
          float depthFactor = (facing + 1.0) * 0.5;
          float finalAlpha = alpha * (0.02 + 0.98 * depthFactor);

          gl_FragColor = vec4(color * uBrightness, finalAlpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const plasmaMesh = new THREE.Mesh(plasmaGeo, plasmaMat);
    mainGroup.add(plasmaMesh);

    // --- Particles ---
    const pCount = 600;
    const pPos = new Float32Array(pCount * 3);
    const pSizes = new Float32Array(pCount);
    const sphereRadius = 0.95;

    for (let i = 0; i < pCount; i++) {
      const r = sphereRadius * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPos[i * 3 + 2] = r * Math.cos(phi);
      pSizes[i] = Math.random();
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));

    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffffff) }
      },
      vertexShader: `
        uniform float uTime;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          pos.y += sin(uTime * 0.2 + pos.x) * 0.02;
          pos.x += cos(uTime * 0.15 + pos.z) * 0.02;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float baseSize = 8.0 * aSize + 4.0;
          gl_PointSize = baseSize * (1.0 / -mvPosition.z);
          vAlpha = 0.8 + 0.2 * sin(uTime + aSize * 10.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float dist = length(uv);
          if (dist > 0.5) discard;
          float glow = 1.0 - (dist * 2.0);
          glow = pow(glow, 1.8);
          gl_FragColor = vec4(uColor, glow * vAlpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(pGeo, pMat);
    mainGroup.add(particles);

    const clock = new THREE.Clock();

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // --- read live volume (0..1, smoothed) ---
      const { analyser, data } = audioRef.current;
      let rawVolume = 0;
      if (analyser && data) {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        rawVolume = sum / data.length / 255;
      }
      volumeRef.current += (rawVolume - volumeRef.current) * CONFIG.volumeSmoothing;
      const vol = volumeRef.current;

      // idle breathing + voice-driven scale
      const breathe = Math.sin(t * CONFIG.idleBreathSpeed) * CONFIG.idleBreathAmplitude;
      const voiceScale = vol * CONFIG.voiceScaleRange;
      let scale = 1 + breathe + voiceScale;
      scale = Math.min(scale, CONFIG.maxScale);
      mainGroup.scale.setScalar(scale);

      // glow responds a little too, like a speaking assistant
      plasmaMat.uniforms.uBrightness.value = CONFIG.plasmaBrightness + vol * CONFIG.brightnessBoost;
      pointLight.intensity = 2.0 + vol * CONFIG.lightBoost;

      plasmaMat.uniforms.uTime.value = t * CONFIG.timeScale;
      pMat.uniforms.uTime.value = t;

      plasmaMesh.rotation.y = t * 0.08;
      mainGroup.rotation.x += CONFIG.rotationSpeedX;
      mainGroup.rotation.y += CONFIG.rotationSpeedY;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    sceneRef.current = { renderer, scene, camera, mount };

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      shellGeo.dispose();
      plasmaGeo.dispose();
      pGeo.dispose();
      shellBackMat.dispose();
      shellFrontMat.dispose();
      plasmaMat.dispose();
      pMat.dispose();
      renderer.dispose();

      if (mount && renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // ---------------- MICROPHONE ----------------
  const stopMic = useCallback(() => {
    const a = audioRef.current;
    if (a.stream) a.stream.getTracks().forEach((tr) => tr.stop());
    if (a.source) a.source.disconnect();
    if (a.ctx) a.ctx.close();
    audioRef.current = { ctx: null, analyser: null, data: null, stream: null, source: null };
    volumeRef.current = 0;
    setMicOn(false);
  }, []);

  const startMic = useCallback(async () => {
    setError(null);
    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.6;
      const data = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);

      audioRef.current = { ctx, analyser, data, stream, source };
      setMicOn(true);
    } catch (err) {
      setError('Microphone access was denied or unavailable.');
    } finally {
      setRequesting(false);
    }
  }, []);

  const toggleMic = () => {
    if (micOn) stopMic();
    else startMic();
  };

  // clean up mic on unmount
  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', background: '#000', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />

      <div
        style={{
          position: 'absolute',
          bottom: '36px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px'
        }}
      >
        <button
          onClick={toggleMic}
          disabled={requesting}
          aria-label={micOn ? 'Turn microphone off' : 'Turn microphone on'}
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: micOn ? '1px solid rgba(0,255,225,0.6)' : '1px solid rgba(255,255,255,0.15)',
            background: micOn ? 'rgba(0,132,255,0.18)' : 'rgba(255,255,255,0.04)',
            backdropFilter: 'blur(6px)',
            boxShadow: micOn ? '0 0 22px rgba(0,255,225,0.35)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: requesting ? 'default' : 'pointer',
            transition: 'all 0.25s ease',
            opacity: requesting ? 0.6 : 1
          }}
        >
          {micOn ? (
            <Mic size={22} color="#00ffe1" strokeWidth={1.75} />
          ) : (
            <MicOff size={22} color="rgba(255,255,255,0.6)" strokeWidth={1.75} />
          )}
        </button>

        <span
          style={{
            fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.45)',
            letterSpacing: '0.02em'
          }}
        >
          {requesting ? 'Requesting access…' : micOn ? 'Listening' : 'Tap to listen'}
        </span>

        {error && (
          <span
            style={{
              fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
              fontSize: '12px',
              color: 'rgba(255,120,120,0.85)',
              maxWidth: '260px',
              textAlign: 'center'
            }}
          >
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
