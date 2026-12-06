import React, { useRef, useEffect, useState } from 'react';
import './Terminal.css';

const Terminal = ({
  isListening,
  onToggleMic,
  transcript,
  interimTranscript,
  aiResponse,
  isThinking,
  audioLevel = 0,
  selectedLang = 'en-US',
  onChangeLang,
  onSendText
}) => {
  const textEndRef = useRef(null);
  const [textInput, setTextInput] = useState('');

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim() || !onSendText) return;
    onSendText(textInput.trim());
    setTextInput('');
  };

  // 1. Drag & Drop Position State with LocalStorage Memory
  const [position, setPosition] = useState(() => {
    const saved = localStorage.getItem('jarvis_terminal_pos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return { x: 0, y: 0 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const initialPosRef = useRef({ x: 0, y: 0 });

  // Auto-scroll horizontally as text streams
  useEffect(() => {
    if (textEndRef.current) {
      textEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });
    }
  }, [transcript, interimTranscript, aiResponse, isThinking]);

  // Handle Drag Start
  const handleDragStart = (clientX, clientY) => {
    setIsDragging(true);
    dragStartRef.current = { x: clientX, y: clientY };
    initialPosRef.current = { ...position };
  };

  const onMouseDown = (e) => {
    // Prevent drag if clicking on interactive language buttons or mic pause button
    if (e.target.closest('.mini-lang-pill') || e.target.closest('.mic-pause-pill-btn')) {
      return;
    }
    handleDragStart(e.clientX, e.clientY);
  };

  const onTouchStart = (e) => {
    if (e.target.closest('.mini-lang-pill') || e.target.closest('.mic-pause-pill-btn')) {
      return;
    }
    const touch = e.touches[0];
    handleDragStart(touch.clientX, touch.clientY);
  };

  // Drag Motion & Position Update
  useEffect(() => {
    const handleMove = (clientX, clientY) => {
      if (!isDragging) return;
      const deltaX = clientX - dragStartRef.current.x;
      const deltaY = clientY - dragStartRef.current.y;

      const newPos = {
        x: initialPosRef.current.x + deltaX,
        y: initialPosRef.current.y + deltaY
      };

      setPosition(newPos);
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        localStorage.setItem('jarvis_terminal_pos', JSON.stringify(position));
      }
    };

    const onMouseMove = (e) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e) => handleMove(e.touches[0].clientX, e.touches[0].clientY);

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, position]);

  const langOptions = [
    { code: 'en-US', label: 'EN' },
    { code: 'hi-IN', label: 'HI (हिन्दी)' },
    { code: 'auto', label: 'AUTO' }
  ];

  return (
    <div
      className={`jarvis-terminal-sketch-wrapper ${isDragging ? 'dragging' : ''}`}
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`
      }}
    >
      {/* Streamlined Essential Terminal Polygon Container */}
      <div className={`jarvis-streamlined-terminal-card ${isListening ? 'listening' : ''}`}>
        
        {/* 1. TOP HEADER STRIP (DRAG HANDLE): SYSTEM_LOG // J.A.R.V.I.S. */}
        <div
          className="terminal-header-strip drag-handle"
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          title="Click and hold to drag Terminal anywhere"
        >
          <div className="header-title-group">
            <span className={`header-status-dot ${isListening ? 'active' : ''}`} />
            <span className="header-title-text">SYSTEM_LOG // ZOYA</span>
            <span className="drag-hint-badge">⋮⋮ HOLD TO MOVE</span>
          </div>

          {/* Language Selector Pills */}
          <div className="header-lang-pills">
            {langOptions.map((opt) => (
              <button
                key={opt.code}
                type="button"
                className={`mini-lang-pill ${selectedLang === opt.code ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeLang(opt.code);
                }}
                title={`Set speech language to ${opt.label}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. MAIN ESSENTIAL PROMPT ROW */}
        <div className="terminal-prompt-main-row">
          {/* Red Prompt Symbol */}
          <span className="red-prompt-arrow">&gt;</span>

          {/* Mic Pause / Play Pill Toggle */}
          <button
            type="button"
            className={`mic-pause-pill-btn ${isListening ? 'active-listening' : ''}`}
            onClick={onToggleMic}
            title={isListening ? 'Pause Microphone' : 'Start Microphone'}
          >
            <span className="mic-pill-icon">{isListening ? '⏸' : '🎙'}</span>
          </button>

          {/* Center Live Speech & AI Text Output Stream */}
          <div className="prompt-speech-stream-area" onClick={onToggleMic}>
            {isThinking ? (
              <span className="thinking-stream-text">
                ZOYA THINKING<span className="dots-anim">...</span>
              </span>
            ) : aiResponse ? (
              <span className="speech-text-stream ai-response">
                <span className="ai-tag">AI:</span>
                <span className="ai-body-text">{aiResponse}</span>
              </span>
            ) : transcript || interimTranscript ? (
              <span className="speech-text-stream">
                <span className="user-tag">YOU:</span>
                <span className="final-speech">{transcript} </span>
                <span className="interim-speech">{interimTranscript}</span>
              </span>
            ) : (
              <span className="prompt-placeholder-msg">
                {isListening
                  ? selectedLang === 'hi-IN'
                    ? 'बोलिए... ज़ोया उत्तर देगी'
                    : 'Listening... speak to prompt Zoya'
                  : 'Click mic or bar to start voice recognition'}
              </span>
            )}
            <div ref={textEndRef} />
          </div>

          {/* Right Essential Audio Meter & Blinking Cursor */}
          <div className="prompt-right-essential-group" onClick={onToggleMic}>
            {isListening && (
              <div className="mini-audio-waves" title={`Audio: ${Math.round(audioLevel * 100)}%`}>
                {[0.6, 1.4, 0.9, 1.5, 0.8].map((mult, idx) => (
                  <div
                    key={idx}
                    className="wave-bar"
                    style={{
                      height: `${Math.min(100, Math.max(15, Math.round(audioLevel * 100 * mult)))}%`
                    }}
                  />
                ))}
              </div>
            )}
            <span className={`terminal-blinking-cursor ${isListening ? 'active' : ''}`} />
          </div>
        </div>

        {/* 3. QUICK TEXT PROMPT INPUT (Backup / Instant Voice Test) */}
        <form className="terminal-text-input-row" onSubmit={handleTextSubmit}>
          <input
            type="text"
            className="terminal-text-input"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={selectedLang === 'hi-IN' ? 'या यहाँ लिखकर पूछें...' : 'Or type a question & press Enter...'}
            onMouseDown={(e) => e.stopPropagation()}
          />
          <button type="submit" className="terminal-send-btn" disabled={!textInput.trim() || isThinking}>
            SEND
          </button>
        </form>

      </div>

      {/* Angled Bottom Wing Accent Line */}
      <div className="terminal-bottom-wing">
        <div className="wing-line" />
        <div className="wing-dot" />
      </div>
    </div>
  );
};

export default Terminal;
