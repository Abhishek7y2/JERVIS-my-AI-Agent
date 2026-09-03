# J.A.R.V.I.S. AI Agent 🤖⚡

An ultra-futuristic, real-time voice-interactive AI assistant featuring a 3D WebGL Plasma Sphere Blob, sub-100ms Groq LLM integration (`llama-3.1-8b-instant`), Multilingual Speech-to-Text (English & Hindi), Ultra-Realistic Neural Voice TTS synthesis, and a dedicated Node.js Express Backend.

---

## 🌟 Key Features

- **🔮 3D WebGL Plasma Sphere Blob**:
  - Interactive Three.js icosahedron geometry deformed with custom GLSL procedural Simplex noise shaders.
  - Dynamic color swatch picker, clamped size slider (`192px` to `990px`), and mouse drag-and-drop position locking.
  - Real-time 0-delay voice reactivity (+28% scale pulsation and brightness flare on microphone speech).

- **⚡ Sub-100ms Groq LLM Integration**:
  - Powered by **Groq Llama-3.1-8b-instant** model for sub-100ms real-time intelligence responses.
  - Groq Whisper API (`whisper-large-v3-turbo`) for hardware-accelerated speech transcription.

- **🌐 Multilingual Speech & Voice Engine**:
  - Full support for **English (`en-US`)**, **Hindi (`hi-IN` Devanagari script e.g. "नमस्ते जारविस")**, and **Auto-Detection**.
  - **Ultra-Realistic Neural Voice TTS**: Vocally speaks AI responses aloud using natural humanoid neural voices in English and Hindi.

- **🚀 Year 20250 Quantum Cyber HUD Interface**:
  - Custom hand-drawn chamfered polygon HUD Navbar with index tags (`[01] HOME`, `[02] DASHBOARD`, `[03] SETTINGS`, `[04] ABOUT`) and holographic light sweep scanlines.
  - Streamlined essential Voice Command Terminal Bar with 1-click language toggles, 8-bar audio spectrum visualizers, and drag-and-drop position placement with `localStorage` memory.
  - Right-side live System Status & Telemetry Panel (System Core, Mic status, Permission tracking, Groq API, Model, Render health).

---

## 🏗️ Project Architecture

```
My Ai/
├── Backend/                # Node.js Express Server
│   ├── server.js           # Groq Whisper STT, Groq LLM & Neural TTS API endpoints
│   ├── package.json        # Express, Cors, Multer, Axios, Google-TTS-API dependencies
│   └── .env.example        # Environment variable template
├── frontends/              # React 18 Application
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx  # Year 20250 Quantum Cyber HUD Navbar
│   │   │   ├── BlobCanvas.jsx # 3D WebGL Plasma Sphere Shader
│   │   │   ├── Terminal.jsx # Voice Command Bar & Real-time AI Stream
│   │   │   └── Status.jsx  # Right-side Live Telemetry Status Panel
│   │   ├── App.js          # App state, shared MediaStream & speech engine
│   │   └── index.css       # Global Cyber design system tokens
│   └── package.json
└── README.md
```

---

## 🛠️ Quick Start Guide

### 1. Backend Setup
```bash
cd Backend
npm install
cp .env.example .env
# Add your GROQ_API_KEY to .env
npm start
```
*Backend runs on `http://localhost:5000`*

### 2. Frontend Setup
```bash
cd frontends
npm install
npm start
```
*Frontend app runs on `http://localhost:3000`*

---

## 🔑 Environment Variables (`Backend/.env`)

```env
PORT=5000
GROQ_API_KEY=your_groq_api_key_here
```

---

## 📜 License

MIT License. Developed for J.A.R.V.I.S. AI Agent.
