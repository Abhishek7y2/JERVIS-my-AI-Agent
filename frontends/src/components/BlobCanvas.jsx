import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const BlobCanvas = ({
  color = '#00ffe1',
  size = 1.0,
  position = { x: 0, y: 0 },
  sensitivity = 1.0,
  isDragEnabled = false,
  audioLevel = 0,
  onPositionChange
}) => {
  const containerRef = useRef(null);
  const materialsRef = useRef({});
  const controlsRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const sensitivityRef = useRef(sensitivity);
  const audioLevelRef = useRef(audioLevel);
  const mainGroupRef = useRef(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const posStartRef = useRef({ x: 0, y: 0 });

  // Safe clamped scale multiplier (min 0.35 = 192px, max 1.8 = 990px)
  const safeSize = Math.max(0.35, Math.min(1.8, size));
  const baseSize = Math.round(550 * safeSize);

  // Keep sensitivity & audio level refs updated live
  useEffect(() => {
    sensitivityRef.current = sensitivity;
    if (controlsRef.current) {
      controlsRef.current.rotateSpeed = 0.75 * sensitivity;
    }
  }, [sensitivity]);

  useEffect(() => {
    audioLevelRef.current = audioLevel;
  }, [audioLevel]);

  // 1. Scene Initialization
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const baseCol = new THREE.Color(color);
    const colorBright = baseCol.getHex();
    const colorMid = baseCol.clone().multiplyScalar(0.7).getHex();
    const colorDeep = baseCol.clone().multiplyScalar(0.25).getHex();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    camera.position.z = 2.4;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(baseSize, baseSize);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    // SILKY SMOOTH ORBIT CONTROLS
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.045;
    controls.rotateSpeed = 0.75 * sensitivityRef.current;
    controls.enablePan = false;
    controls.enableZoom = false; // Prevents mouse wheel scrolling from distorting sphere geometry
    controlsRef.current = controls;

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);
    mainGroupRef.current = mainGroup;

    // GLSL NOISE FUNCTIONS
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

    const pointLight = new THREE.PointLight(colorBright, 2.8, 10);
    mainGroup.add(pointLight);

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
        uColor: { value: new THREE.Color(colorDeep) },
        uOpacity: { value: 0.35 }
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
        uColor: { value: new THREE.Color(colorBright) },
        uOpacity: { value: 0.48 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false
    });

    mainGroup.add(new THREE.Mesh(shellGeo, shellBackMat));
    mainGroup.add(new THREE.Mesh(shellGeo, shellFrontMat));

    const plasmaGeo = new THREE.SphereGeometry(0.998, 128, 128);
    const plasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 0.2 },
        uBrightness: { value: 1.4 },
        uThreshold: { value: 0.09 },
        uColorDeep: { value: new THREE.Color(colorDeep) },
        uColorMid: { value: new THREE.Color(colorMid) },
        uColorBright: { value: new THREE.Color(colorBright) }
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
                fbm(p + vec3(0.0, uTime * 0.04, 0.0)),
                fbm(p + vec3(5.2, 1.3, 2.8) + uTime * 0.04),
                fbm(p + vec3(2.2, 8.4, 0.5) - uTime * 0.015)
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

    const pCount = 600;
    const pPos = new Float32Array(pCount * 3);
    const pSizes = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      const r = 0.95 * Math.cbrt(Math.random());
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
        uColor: { value: new THREE.Color(colorBright) }
      },
      vertexShader: `
        uniform float uTime;
        attribute float aSize;
        varying float vAlpha;
        void main() {
            vec3 pos = position;
            pos.y += sin(uTime * 0.15 + pos.x) * 0.015;
            pos.x += cos(uTime * 0.12 + pos.z) * 0.015;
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

    mainGroup.add(new THREE.Points(pGeo, pMat));

    materialsRef.current = {
      pointLight,
      shellFrontMat,
      shellBackMat,
      plasmaMat,
      pMat
    };

    const clock = new THREE.Clock();
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const currentSens = sensitivityRef.current;
      const currentAudio = audioLevelRef.current || 0;

      // Dynamic Voice Reactivity Modulation
      const dynamicSpeed = 0.85 * currentSens + currentAudio * 2.2;
      plasmaMat.uniforms.uTime.value = t * dynamicSpeed;
      plasmaMat.uniforms.uBrightness.value = 1.4 + currentAudio * 1.8;
      pMat.uniforms.uTime.value = t * dynamicSpeed;

      // Pulsating scale expansion when user speaks into microphone
      const pulseScale = 1.0 + currentAudio * 0.28;
      mainGroup.scale.set(pulseScale, pulseScale, pulseScale);

      plasmaMesh.rotation.y = t * (0.05 * currentSens);
      mainGroup.rotation.x += (0.0012 + currentAudio * 0.005) * currentSens;
      mainGroup.rotation.y += (0.003 + currentAudio * 0.008) * currentSens;

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      controls.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Real-Time WebGL Renderer Resizing on Size Prop Change
  useEffect(() => {
    if (rendererRef.current && cameraRef.current) {
      rendererRef.current.setSize(baseSize, baseSize);
      cameraRef.current.aspect = 1;
      cameraRef.current.updateProjectionMatrix();
    }
  }, [baseSize]);

  // Live Color Updates
  useEffect(() => {
    const { pointLight, shellFrontMat, shellBackMat, plasmaMat, pMat } = materialsRef.current;
    if (!plasmaMat) return;

    const baseCol = new THREE.Color(color);
    const colorBright = baseCol.getHex();
    const colorMid = baseCol.clone().multiplyScalar(0.7).getHex();
    const colorDeep = baseCol.clone().multiplyScalar(0.25).getHex();

    if (pointLight) pointLight.color.setHex(colorBright);
    if (shellFrontMat) shellFrontMat.uniforms.uColor.value.setHex(colorBright);
    if (shellBackMat) shellBackMat.uniforms.uColor.value.setHex(colorDeep);
    if (plasmaMat) {
      plasmaMat.uniforms.uColorDeep.value.setHex(colorDeep);
      plasmaMat.uniforms.uColorMid.value.setHex(colorMid);
      plasmaMat.uniforms.uColorBright.value.setHex(colorBright);
    }
    if (pMat) pMat.uniforms.uColor.value.setHex(colorBright);
  }, [color]);

  // Mouse Drag Handlers
  const handleMouseDown = (e) => {
    if (!isDragEnabled) return;
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    posStartRef.current = { x: position.x, y: position.y };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const newX = posStartRef.current.x + dx;
    const newY = posStartRef.current.y + dy;
    if (onPositionChange) {
      onPositionChange({ x: newX, y: newY });
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      className={`blob-container ${isDragEnabled ? 'draggable' : ''}`}
      style={{
        width: `${baseSize}px`,
        height: `${baseSize}px`,
        aspectRatio: '1/1',
        borderRadius: '50%',
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))`,
        filter: `drop-shadow(0 0 ${Math.max(12, 35 * safeSize)}px ${color}88)`,
        cursor: isDragEnabled ? 'grab' : 'default',
        zIndex: 2,
        transition: 'none'
      }}
    />
  );
};

export default BlobCanvas;
