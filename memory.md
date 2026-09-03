# J.A.R.V.I.S. State Memory & Persistence Architecture (`memory.md`)

> [!IMPORTANT]
> This document specifies the persistent memory layout, browser `localStorage` schema, state initialization flow, and configuration recovery mechanisms for the application.

---

## 1. Storage Key & Data Schema

All persistent application configurations are serialized to JSON and stored under the browser `localStorage` key **`jarvis_blob_settings`**.

### JSON Memory Schema Definition

```typescript
interface JarvisBlobSettings {
  /** Hex color code for 3D Plasma Blob (e.g., "#00FFE1", "#0084FF") */
  color: string;

  /** Scale multiplier factor (0.02 = 2% micro, 1.0 = 100% normal, 2.5 = 250% huge) */
  size: number;

  /** Motion fluidity and speed multiplier (0.1x to 2.0x) */
  sensitivity: number;

  /** Absolute drag-and-drop X/Y offsets from screen center in pixels */
  position: {
    x: number;
    y: number;
  };

  /** Toggle state for click & drag positioning mode */
  isDragEnabled: boolean;
}
```

### Example Serialized Payload

```json
{
  "color": "#00FFE1",
  "size": 1.0,
  "sensitivity": 1.2,
  "position": {
    "x": 0,
    "y": 0
  },
  "isDragEnabled": false
}
```

---

## 2. Memory Lifecycle & Initialization Sequence

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Browser Storage
    participant App as App.jsx (React Root)
    participant State as React State (blobSettings)
    participant UI as Navbar & BlobCanvas Components

    App->>Browser: localStorage.getItem('jarvis_blob_settings')
    alt Data Exists in LocalStorage
        Browser-->>App: Return JSON String
        App->>State: Parse JSON & Apply Initial State
    else Key Not Found / Corrupted
        Browser-->>App: null / Error
        App->>State: Fallback to Default Config (#00FFE1, 1.0, 1.0, {0,0})
    end

    State->>UI: Render live BlobCanvas & Settings Dropdown

    opt User Adjusts Controls (Color / Size / Sensitivity / Drag)
        UI->>State: Call handleUpdateBlobSettings(partial)
        State-->>UI: Real-Time UI Re-render
    end

    opt User Clicks "CONFIRM & SAVE" in Save Popup
        UI->>App: Trigger handleSaveBlobSettings()
        App->>Browser: localStorage.setItem('jarvis_blob_settings', JSON)
        App-->>UI: Show Success Toast Notification
    end
```

---

## 3. Fallback Configuration Constants

If local storage is cleared or corrupted, the system gracefully recovers using the following default values:

```javascript
const DEFAULT_BLOB_MEMORY = {
  color: '#00ffe1',
  size: 1.0,
  sensitivity: 1.0,
  position: { x: 0, y: 0 },
  isDragEnabled: false
};
```

---

## 4. Real-Time vs. Persisted State Handlers

1. **Ephemeral Real-Time Updates**:
   - As sliders are moved or color swatches clicked, React state `blobSettings` updates immediately.
   - `BlobCanvas` reacts in **0ms delay** through Three.js uniform ref updates.
2. **Persistent Storage Commit**:
   - LocalStorage write only occurs when the user confirms save in the **Save Confirmation Popup** (`handleConfirmSave`), preventing unnecessary IO overhead during slider drags.
3. **Position Reset**:
   - `handleResetPosition()` instantly zeroes `{ x: 0, y: 0 }` and saves to storage.
