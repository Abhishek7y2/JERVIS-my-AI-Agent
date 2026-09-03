import React, { useState } from 'react';
import './Status.css';

const Status = ({
  isListening,
  micPermission = 'granted',
  isApiConnected = true,
  modelName = 'llama-3.1-8b-instant',
  selectedLang = 'en-US',
  isDragEnabled = false
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <div className={`jarvis-status-card ${isMinimized ? 'minimized' : ''}`}>
      {/* Header */}
      <div className="status-header" onClick={() => setIsMinimized(!isMinimized)}>
        <div className="status-title-group">
          <span className="status-pulse-dot" />
          <span className="status-header-title">SYSTEM STATUS</span>
        </div>
        <button
          type="button"
          className="status-minimize-btn"
          onClick={(e) => {
            e.stopPropagation();
            setIsMinimized(!isMinimized);
          }}
        >
          {isMinimized ? '▲' : '▼'}
        </button>
      </div>

      {/* Body Content (Visible when expanded) */}
      {!isMinimized && (
        <div className="status-body">

          {/* 1. SYSTEM CORE */}
          <div className="status-row">
            <span className="status-label">SYSTEM CORE</span>
            <span className="status-value active-green">
              ONLINE <span className="status-indicator-dot green" />
            </span>
          </div>

          {/* 2. MICROPHONE STATUS */}
          <div className="status-row">
            <span className="status-label">MICROPHONE</span>
            <span className={`status-value ${isListening ? 'active-cyan' : 'inactive'}`}>
              {isListening ? 'ACTIVE 🎙' : 'MUTED'}
              <span className={`status-indicator-dot ${isListening ? 'cyan' : 'off'}`} />
            </span>
          </div>

          {/* 3. MIC PERMISSION */}
          <div className="status-row">
            <span className="status-label">MIC PERMISSION</span>
            <span className={`status-value ${micPermission === 'granted' ? 'active-green' : micPermission === 'denied' ? 'active-red' : 'active-yellow'}`}>
              {micPermission.toUpperCase()}
              <span className={`status-indicator-dot ${micPermission === 'granted' ? 'green' : 'red'}`} />
            </span>
          </div>

          {/* 4. GROQ API CONNECTION */}
          <div className="status-row">
            <span className="status-label">GROQ AI API</span>
            <span className={`status-value ${isApiConnected ? 'active-cyan' : 'active-red'}`}>
              {isApiConnected ? 'CONNECTED ⚡' : 'DISCONNECTED'}
              <span className={`status-indicator-dot ${isApiConnected ? 'cyan' : 'red'}`} />
            </span>
          </div>

          {/* 5. AI MODEL */}
          <div className="status-row">
            <span className="status-label">AI MODEL</span>
            <span className="status-value model-tag">{modelName}</span>
          </div>

          {/* 6. SPEECH LANGUAGE */}
          <div className="status-row">
            <span className="status-label">SPEECH LANG</span>
            <span className="status-value lang-tag">
              {selectedLang === 'hi-IN' ? 'HI (हिन्दी)' : selectedLang === 'auto' ? 'AUTO' : 'EN (US)'}
            </span>
          </div>

          {/* 7. 3D BLOB RENDER */}
          <div className="status-row">
            <span className="status-label">3D BLOB RENDER</span>
            <span className="status-value active-green">
              60 FPS <span className="status-indicator-dot green" />
            </span>
          </div>

          {/* 8. DRAG MODE */}
          <div className="status-row">
            <span className="status-label">DRAG MODE</span>
            <span className={`status-value ${isDragEnabled ? 'active-yellow' : 'inactive'}`}>
              {isDragEnabled ? 'ACTIVE 🖐' : 'OFF'}
            </span>
          </div>

        </div>
      )}
    </div>
  );
};

export default Status;
