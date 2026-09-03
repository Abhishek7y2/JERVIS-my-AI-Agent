import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import backgroundImage from './Images/backgroundimage_clean.png';
import Navbar from './components/Navbar';
import BlobCanvas from './components/BlobCanvas';
import Terminal from './components/Terminal';
import Status from './components/Status';

const BACKEND_URL = 'http://localhost:5000';

function App() {
  // 1. Blob State with LocalStorage Persistence
  const [blobSettings, setBlobSettings] = useState(() => {
    const saved = localStorage.getItem('jarvis_blob_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          color: '#00ffe1',
          size: 1.0,
          sensitivity: 1.0,
          position: { x: 0, y: 0 },
          isDragEnabled: false,
          ...parsed
        };
      } catch (e) {
        console.error('Failed to parse saved blob settings:', e);
      }
    }
    return {
      color: '#00ffe1',
      size: 1.0,
      sensitivity: 1.0,
      position: { x: 0, y: 0 },
      isDragEnabled: false
    };
  });

  // 2. Microphone, Hybrid Real-Time STT & Telemetry States
  const [isListening, setIsListening] = useState(false);
  const [selectedLang, setSelectedLang] = useState('en-US'); // 'en-US' | 'hi-IN' | 'auto'
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micPermission, setMicPermission] = useState('granted');
  const [isApiConnected, setIsApiConnected] = useState(true);

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const selectedLangRef = useRef(selectedLang);
  // eslint-disable-next-line no-unused-vars
  const mediaRecorderRef = useRef(null);
  // eslint-disable-next-line no-unused-vars
  const audioChunksRef = useRef([]);
  const sharedStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const currentAudioObjRef = useRef(null);
  const restartTimeoutRef = useRef(null);

  // Check microphone permissions and Backend health
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' })
        .then((result) => {
          setMicPermission(result.state);
          result.onchange = () => setMicPermission(result.state);
        })
        .catch(() => setMicPermission('granted'));
    }

    fetch(`${BACKEND_URL}/api/health`)
      .then((res) => res.json())
      .then(() => setIsApiConnected(true))
      .catch(() => setIsApiConnected(false));
  }, []);

  // Sync refs
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    selectedLangRef.current = selectedLang;
    if (recognitionRef.current) {
      recognitionRef.current.lang = selectedLang === 'auto' ? 'en-US' : selectedLang;
    }
  }, [selectedLang]);

  // Play Ultra-Realistic Neural Voice Audio
  const playAudioStream = (audioUrl) => {
    if (!audioUrl) return;
    try {
      if (currentAudioObjRef.current) {
        currentAudioObjRef.current.pause();
      }
      const audio = new Audio(audioUrl);
      currentAudioObjRef.current = audio;
      audio.play().catch((e) => console.warn('Audio playback notice:', e));
    } catch (err) {
      console.warn('Audio play error:', err);
    }
  };

  // Browser Humanoid TTS Voice Fallback
  const speakVoiceFallback = (text, targetLang = 'en-US') => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const isHindi = /[\u0900-\u097F]/.test(text) || targetLang === 'hi-IN';

      if (isHindi) {
        utterance.lang = 'hi-IN';
        const hindiVoice = voices.find((v) => v.lang.includes('hi') || v.name.includes('Hindi'));
        if (hindiVoice) utterance.voice = hindiVoice;
      } else {
        utterance.lang = 'en-US';
        const englishVoice = voices.find(
          (v) => v.lang.includes('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('David') || v.name.includes('Aria'))
        );
        if (englishVoice) utterance.voice = englishVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  };

  // Instant Groq LLM Query Handler (< 100ms response time)
  const queryFastGroqLLM = async (userPrompt) => {
    if (!userPrompt || userPrompt.trim().length === 0) return;
    setIsThinking(true);
    setAiResponse('');

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userPrompt,
          lang: selectedLangRef.current
        })
      });

      if (!res.ok) {
        setIsApiConnected(false);
        throw new Error(`HTTP ${res.status}`);
      }

      setIsApiConnected(true);
      const data = await res.json();
      const replyText = data.response || 'J.A.R.V.I.S. online.';

      setAiResponse(replyText);
      setIsThinking(false);

      if (data.audioUrl) {
        playAudioStream(data.audioUrl);
      } else {
        speakVoiceFallback(replyText, selectedLangRef.current);
      }
    } catch (err) {
      console.error('Groq Fast Query failed:', err);
      setIsApiConnected(false);
      setIsThinking(false);
      speakVoiceFallback('Command received. Systems online.', selectedLangRef.current);
    }
  };

  // Hybrid Zero-Latency Real-Time Web Speech Recognition Engine
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const createRecognitionInstance = () => {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = selectedLangRef.current === 'auto' ? 'en-US' : selectedLangRef.current;

      recognition.onstart = () => {
        setIsListening(true);
        setMicPermission('granted');
      };

      recognition.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += text;
          } else {
            interimChunk += text;
          }
        }

        if (finalChunk) {
          const cleanText = finalChunk.trim();
          setTranscript(cleanText);
          setInterimTranscript('');

          // Trigger instant Sub-100ms Groq LLM answer
          queryFastGroqLLM(cleanText);
        } else {
          setInterimTranscript(interimChunk);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setMicPermission('denied');
        }
        if (event.error === 'no-speech' || event.error === 'aborted') {
          return;
        }
      };

      recognition.onend = () => {
        if (isListeningRef.current) {
          clearTimeout(restartTimeoutRef.current);
          restartTimeoutRef.current = setTimeout(() => {
            if (isListeningRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.lang = selectedLangRef.current === 'auto' ? 'en-US' : selectedLangRef.current;
                recognitionRef.current.start();
              } catch (e) {
                try {
                  const fresh = createRecognitionInstance();
                  recognitionRef.current = fresh;
                  fresh.start();
                } catch (err) {}
              }
            }
          }, 120);
        } else {
          setIsListening(false);
        }
      };

      return recognition;
    };

    recognitionRef.current = createRecognitionInstance();

    return () => {
      clearTimeout(restartTimeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Shared Multi-App Non-Blocking Audio Analyser for 3D Blob Reactivity
  const startAudioAnalyzer = async () => {
    try {
      let stream = sharedStreamRef.current;
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          }
        });
        sharedStreamRef.current = stream;
      }
      setMicPermission('granted');

      // Web Audio Analyser for 3D Blob Reactivity
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.3;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i];
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const normalized = Math.min(1.0, rms / 96);
        setAudioLevel(normalized);

        animFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (err) {
      console.warn('Microphone shared audio stream notice:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicPermission('denied');
      }
    }
  };

  const stopAudioAnalyzer = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    if (sharedStreamRef.current) {
      sharedStreamRef.current.getTracks().forEach((track) => track.stop());
      sharedStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  };

  // Toggle Microphone ON/OFF
  const handleToggleMic = () => {
    if (isListening) {
      setIsListening(false);
      isListeningRef.current = false;
      clearTimeout(restartTimeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      stopAudioAnalyzer();
    } else {
      setIsListening(true);
      isListeningRef.current = true;
      setTranscript('');
      setAiResponse('');
      if (recognitionRef.current) {
        try {
          recognitionRef.current.lang = selectedLang === 'auto' ? 'en-US' : selectedLang;
          recognitionRef.current.start();
        } catch (e) {
          try {
            recognitionRef.current.stop();
          } catch (err) {}
          try {
            recognitionRef.current.start();
          } catch (err) {}
        }
      }
      startAudioAnalyzer();
    }
  };

  // Change Language Handler
  const handleChangeLang = (langCode) => {
    setSelectedLang(langCode);
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
  };

  // Handler to update live settings
  const handleUpdateBlobSettings = (newSettings) => {
    setBlobSettings((prev) => ({
      ...prev,
      ...newSettings
    }));
  };

  // Handler for Position Change during Mouse Drag
  const handlePositionChange = (newPos) => {
    setBlobSettings((prev) => ({
      ...prev,
      position: newPos
    }));
  };

  // Save Settings to LocalStorage & lock position
  const handleSaveBlobSettings = () => {
    setBlobSettings((prev) => {
      const updated = {
        ...prev,
        isDragEnabled: false
      };
      localStorage.setItem('jarvis_blob_settings', JSON.stringify(updated));
      return updated;
    });
  };

  // Reset Position to Center
  const handleResetPosition = () => {
    const updated = { ...blobSettings, position: { x: 0, y: 0 } };
    setBlobSettings(updated);
    localStorage.setItem('jarvis_blob_settings', JSON.stringify(updated));
  };

  return (
    <div
      className="App"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        minHeight: '100vh',
        width: '100vw'
      }}
    >
      {/* Floating J.A.R.V.I.S. Navbar with Settings */}
      <Navbar
        blobSettings={blobSettings}
        onUpdateBlobSettings={handleUpdateBlobSettings}
        onSaveBlobSettings={handleSaveBlobSettings}
        onResetPosition={handleResetPosition}
      />

      {/* Right-Side J.A.R.V.I.S. System Telemetry & Status Panel */}
      <Status
        isListening={isListening}
        micPermission={micPermission}
        isApiConnected={isApiConnected}
        modelName="llama-3.1-8b-instant"
        selectedLang={selectedLang}
        isDragEnabled={blobSettings.isDragEnabled}
      />

      {/* Tech HUD Grid Overlay Lines */}
      <div className="hud-grid-overlay">
        <div className="hud-line-v1" />
        <div className="hud-line-v2" />
        <div className="hud-line-h1" />
        <div className="hud-line-h2" />
        <div className="hud-dot-1" />
        <div className="hud-dot-2" />
      </div>

      {/* Hero Section containing 3D Plasma Sphere Blob (Voice Reactive) */}
      <main className="hero-container">
        <BlobCanvas
          color={blobSettings.color}
          size={blobSettings.size}
          sensitivity={blobSettings.sensitivity}
          position={blobSettings.position}
          isDragEnabled={blobSettings.isDragEnabled}
          onPositionChange={handlePositionChange}
          audioLevel={audioLevel}
        />
      </main>

      {/* J.A.R.V.I.S. Voice Command Bar with Sub-100ms Groq LLM & Ultra-Realistic Neural Voice */}
      <Terminal
        isListening={isListening}
        onToggleMic={handleToggleMic}
        transcript={transcript}
        interimTranscript={interimTranscript}
        aiResponse={aiResponse}
        isThinking={isThinking}
        audioLevel={audioLevel}
        selectedLang={selectedLang}
        onChangeLang={handleChangeLang}
      />

      {/* Helper Drag Overlay Badge when Drag Mode is Active */}
      {blobSettings.isDragEnabled && (
        <div className="drag-helper-badge">
          🖐 Drag & Drop Mode Active | Position: X: {Math.round(blobSettings.position.x)}px, Y: {Math.round(blobSettings.position.y)}px
        </div>
      )}
    </div>
  );
}

export default App;
