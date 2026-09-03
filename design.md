# J.A.R.V.I.S. Design System & Aesthetics Specifications (`design.md`)

> [!NOTE]
> This document defines the visual design language, color tokens, typography, glassmorphism specs, and interaction guidelines for the J.A.R.V.I.S. 3D React Web Application.

---

## 1. Visual Aesthetics & Design Philosophy

The J.A.R.V.I.S. interface is built on a **Futuristic Liquid Glass & Plasma HUD** theme, combining hyper-modern sci-fi elements with sleek minimalist glassmorphic cards. Key visual principles include:

- **Liquid Glassmorphism**: High-blur backdrops (`backdrop-filter: blur(20px)`), frosted dark glass panels (`rgba(8, 22, 34, 0.4)` to `rgba(14, 22, 34, 0.92)`), specular edge highlights, and cyan/teal aura glows.
- **Dynamic 3D Centerpiece**: A reactive 3D Plasma Sphere Blob built with custom GLSL noise shaders, Fresnel outer glass shell, and glowing star particles.
- **HUD Grid Environment**: Fine technical grid lines and target crosshairs providing tactical depth without clutter.

---

## 2. Color Palette & Design Tokens

| Token Name | Hex / RGBA Code | Purpose & Application |
| :--- | :--- | :--- |
| **Primary Cyan Glow** | `#00FFE1` | Brand logo text, active state highlights, primary glows |
| **Electric Cyan-Blue** | `#0084FF` | Secondary plasma gradient, button gradients, specular edges |
| **Deep Teal Base** | `#002824` | 3D Plasma Blob deep core shader color |
| **Mid Cyan Teal** | `#00B89C` | 3D Plasma Blob mid-layer shader color |
| **Glass Surface Dark** | `rgba(14, 22, 34, 0.92)` | Settings dropdown card background |
| **Glass Navbar Bar** | `rgba(8, 22, 34, 0.40)` | Top floating navbar container background |
| **Glass Specular Border**| `rgba(0, 255, 225, 0.30)`| Neon card borders and highlight rings |
| **Neon Purple Swatch** | `#A855F7` | Preset Blob color swatch |
| **Emerald Green Swatch**| `#10B981` | Preset Blob color swatch |
| **Sunburst Gold Swatch**| `#F59E0B` | Preset Blob color swatch |
| **Plasma Pink Swatch** | `#EC4899` | Preset Blob color swatch |

---

## 3. Typography System

The application incorporates Google Fonts selected specifically for futuristic readability and tech HUD styling:

| Font Family | Weights Used | Primary Usage |
| :--- | :--- | :--- |
| **`Orbitron`** | `700`, `800`, `900` | Brand Logo (`J.A.R.V.I.S.`), Navigation Links, Dropdown Headers, CTA Buttons |
| **`Space Grotesk`** | `400`, `600`, `700` | Real-time coordinates, metric badges, numeric indicators |
| **`Plus Jakarta Sans`**| `400`, `500`, `600` | System descriptions, form labels, body prose |

---

## 4. Component Visual Specifications

### 4.1 Liquid Glass Navbar (`.jarvis-navbar`)
- **Border Radius**: `9999px` (Floating Pill Shape)
- **Padding**: `0.85rem 2.25rem`
- **Backdrop Blur**: `blur(20px) saturate(180%)`
- **Box Shadow**: `0 10px 40px rgba(0, 0, 0, 0.5), 0 0 25px rgba(0, 255, 225, 0.15)`

### 4.2 Compact Floating Settings Dropdown (`.jarvis-settings-dropdown`)
- **Width**: `270px`
- **Border Radius**: `1.25rem` (18px)
- **Positioning**: Anchored right below `SETTINGS` link (`top: calc(100% + 0.85rem)`)
- **Animation**: `dropdownPop 0.3s cubic-bezier(0.16, 1, 0.3, 1)`

### 4.3 Interactive 3D Plasma Blob Container (`.blob-container`)
- **Scale Bounds**: `2%` (`0.02x` / 11px) to `250%` (`2.5x` / 1375px)
- **Interactive Cursor**: `grab` / `grabbing` when Drag & Drop is enabled
- **Filter Glow**: `drop-shadow(0 0 40px ${color}88)`

---

## 5. UI Micro-Animations & States

1. **Hover Scale & Glow**:
   - Navigation links glow on hover with `text-shadow: 0 0 12px rgba(0, 255, 225, 0.9)`.
   - `MOVE BLOB` button expands slightly with cyan lighting aura.
2. **Instant Real-Time Resizing**:
   - `transition: none` on Blob canvas container ensures 0-delay real-time scale update while dragging sliders.
3. **Save Confirmation Popup**:
   - Smooth `scalePop 0.3s` modal entry with summary status box and glowing CTA.
