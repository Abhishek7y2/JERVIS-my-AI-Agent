# J.A.R.V.I.S. Dependency Graph & Data Flow (`graphify.md`)

> [!NOTE]
> This document visualizes component dependency linkages, prop/event data flows, asset mappings, and state dispatch paths using GFM Mermaid diagrams.

---

## 1. Module & File Dependency Graph

```mermaid
graph LR
    subgraph Public Assets
        HTML["public/index.html"]
        Fonts["Google Fonts (Orbitron, Space Grotesk)"]
        BgImage["src/Images/backgroundimage_clean.png"]
    end

    subgraph React Application Core
        IndexJS["src/index.js"]
        AppJS["src/App.js"]
        AppCSS["src/App.css"]
    end

    subgraph Components & Styles
        NavbarJSX["src/components/Navbar.jsx"]
        NavbarCSS["src/components/Navbar.css"]
        BlobCanvasJSX["src/components/BlobCanvas.jsx"]
    end

    subgraph External Packages
        React["react (v19)"]
        ThreeJS["three (v0.160+)"]
        OrbitControls["three/examples/jsm/controls/OrbitControls"]
    end

    HTML --> Fonts
    IndexJS --> AppJS
    AppJS --> AppCSS
    AppJS --> BgImage
    AppJS --> NavbarJSX
    AppJS --> BlobCanvasJSX

    NavbarJSX --> NavbarCSS
    NavbarJSX --> React

    BlobCanvasJSX --> React
    BlobCanvasJSX --> ThreeJS
    BlobCanvasJSX --> OrbitControls
```

---

## 2. Prop & Event Emission Data Flow

```mermaid
flowchart TD
    subgraph Root State Management (App.js)
        S_Color["blobSettings.color"]
        S_Size["blobSettings.size"]
        S_Sens["blobSettings.sensitivity"]
        S_Pos["blobSettings.position"]
        S_Drag["blobSettings.isDragEnabled"]
    end

    subgraph Navbar Component (Navbar.jsx)
        N_ClickNav["Click SETTINGS Tab"]
        N_OpenDrop["Toggle Settings Dropdown"]
        N_ColorPick["Pick Color Swatch / Custom Picker"]
        N_SizeRange["Drag Size Slider"]
        N_SensRange["Drag Sensitivity Slider"]
        N_MoveToggle["Click MOVE BLOB Button"]
        N_SaveClick["Click SAVE SETTINGS"]
        N_ConfirmSave["Click CONFIRM & SAVE in Popup"]
    end

    subgraph 3D Canvas Rendering (BlobCanvas.jsx)
        B_ShaderCol["Update Uniforms (uColorDeep, uColorMid, uColorBright)"]
        B_SizeCSS["Resize Container Dimensions (550px * size)"]
        B_MotionSpeed["Scale Animation Time (t * 0.85 * sensitivity)"]
        B_DragEvent["On Mouse Down & Drag Handler"]
    end

    subgraph Storage Engine
        LocalStorage[("browser localStorage: 'jarvis_blob_settings'")]
    end

    %% Wiring
    S_Color -->|Prop| B_ShaderCol
    S_Size -->|Prop| B_SizeCSS
    S_Sens -->|Prop| B_MotionSpeed
    S_Pos -->|Prop| B_DragEvent
    S_Drag -->|Prop| B_DragEvent

    N_ColorPick -->|onUpdateBlobSettings| S_Color
    N_SizeRange -->|onUpdateBlobSettings| S_Size
    N_SensRange -->|onUpdateBlobSettings| S_Sens
    N_MoveToggle -->|onUpdateBlobSettings| S_Drag

    B_DragEvent -->|onPositionChange| S_Pos

    N_ConfirmSave -->|onSaveBlobSettings| LocalStorage
```

---

## 3. Data Transformation Map

| Field Name | Type | Input Range | Transformer Function | Output Result |
| :--- | :--- | :--- | :--- | :--- |
| **`color`** | `string` | Hex `#000000`–`#FFFFFF` | `new THREE.Color(hex)` | GPU GLSL Uniform Vectors |
| **`size`** | `number` | `0.02` – `2.5` | `550 * size` | CSS px Container Width & Height |
| **`sensitivity`** | `number` | `0.1` – `2.0` | `t * 0.85 * sensitivity` | Shader Time & Rotation Rate |
| **`position`** | `{x,y}` | Screen Offsets (px) | `translate(calc(-50% + Xpx), calc(-50% + Ypx))` | CSS Absolute Transform |
| **`isDragEnabled`**| `boolean`| `true` / `false` | `cursor: grab`, mouse event listeners | Active Mouse Drag Handler |

---

## 4. Build & Distribution Execution Node Graph

```mermaid
graph TD
    Source["JS/JSX & CSS Source Code"]
    ReactScripts["react-scripts build (Webpack 5 + Babel)"]
    MinifiedJS["dist/static/js/main.js (Bundled React + Three.js)"]
    MinifiedCSS["dist/static/css/main.css (Bundled Glass Styles)"]
    HtmlBundle["dist/index.html"]

    Source --> ReactScripts
    ReactScripts --> MinifiedJS
    ReactScripts --> MinifiedCSS
    ReactScripts --> HtmlBundle
```
