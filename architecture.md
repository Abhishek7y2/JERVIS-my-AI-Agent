# J.A.R.V.I.S. Technical Architecture Specification (`architecture.md`)

> [!NOTE]
> This document outlines the high-level software architecture, component separation, 3D WebGL rendering pipeline, GLSL shader mechanics, and performance optimizations.

---

## 1. System Technology Stack

- **Framework**: React 19 (Hooks, Ref Architecture)
- **3D Graphics Engine**: Three.js (v0.160+) via WebGL 2.0 Renderer
- **Shaders**: GLSL (OpenGL Shading Language) 3D Noise & Fractal Brownian Motion (FBM)
- **Camera Controls**: OrbitControls with Damping Inertia (`dampingFactor: 0.045`)
- **Styling**: Vanilla Modular CSS + Glassmorphism (`backdrop-filter`)
- **Fonts**: Google Fonts (`Orbitron`, `Space Grotesk`, `Plus Jakarta Sans`)

---

## 2. Architectural Component Hierarchy

```mermaid
graph TD
    App["App.js (Root Container)"]
    Navbar["Navbar.jsx (Floating Header)"]
    BlobCanvas["BlobCanvas.jsx (3D WebGL Canvas)"]
    
    Dropdown["Settings Dropdown Panel"]
    ConfirmPopup["Save Confirmation Popup"]
    
    WebGLScene["Three.js Scene"]
    MainGroup["THREE.Group"]
    PlasmaMesh["Plasma Sphere Mesh (GLSL FBM Shader)"]
    ShellBack["Back Glass Shell (Fresnel Shader)"]
    ShellFront["Front Glass Shell (Fresnel Shader)"]
    PointLight["THREE.PointLight"]
    Particles["Star Particles Points"]

    App --> Navbar
    App --> BlobCanvas
    Navbar --> Dropdown
    Navbar --> ConfirmPopup
    
    BlobCanvas --> WebGLScene
    WebGLScene --> MainGroup
    MainGroup --> PlasmaMesh
    MainGroup --> ShellBack
    MainGroup --> ShellFront
    MainGroup --> PointLight
    MainGroup --> Particles
```

---

## 3. 3D WebGL Shader Pipeline Architecture

The 3D Blob consists of three distinct layer meshes rendered inside `THREE.Group`:

### 3.1 Inner Gas Plasma Mesh (`plasmaMesh`)
- **Geometry**: `THREE.SphereGeometry(0.998, 128, 128)`
- **Vertex Shader**: Computes normal matrix transformations and view position vector for depth fading.
- **Fragment Shader**:
  - Uses 3D Simplex Noise (`snoise`) and Fractal Brownian Motion (`fbm`) to calculate dynamic density turbulence `q = vec3(fbm(p + t), fbm(p + 5.2 + t), ...)`.
  - Performs multi-tier color mixing between `uColorDeep`, `uColorMid`, `uColorBright`, and specular white highlights.
  - Applies facing depth factor `finalAlpha = alpha * (0.02 + 0.98 * depthFactor)` for volumetric gas transparency.

### 3.2 Outer Glass Shell (`shellFrontMat` & `shellBackMat`)
- **Geometry**: `THREE.SphereGeometry(1.0, 64, 64)`
- **Shader**: Fresnel rim lighting shader `pow(1.0 - dot(vNormal, vViewPosition), 2.5)`.
- **Blending**: `THREE.AdditiveBlending` with dual-pass rendering (BackSide + FrontSide) to simulate thick refractor glass.

### 3.3 Star Particles (`particles`)
- **Geometry**: `THREE.BufferGeometry` with 600 random sphere-bound coordinate points (`Float32Array`).
- **Shader**: Custom point size scaling `baseSize * (1.0 / -mvPosition.z)` and harmonic pulsing alpha `sin(uTime + aSize * 10.0)`.

---

## 4. Performance & Resource Cleanup Guidelines

To prevent memory leaks and maintain smooth 60 FPS performance:

1. **Animation Frame Cancellation**:
   - `cancelAnimationFrame(animId)` is called in the `useEffect` cleanup return.
2. **GPU Memory Disposal**:
   - `renderer.dispose()` and `controls.dispose()` execute on unmount.
   - Canvas element is safely detached from DOM container.
3. **Ref-Based Uniform Updates**:
   - Color and sensitivity changes update existing material uniforms via `materialsRef.current` without re-instantiating WebGL objects.
