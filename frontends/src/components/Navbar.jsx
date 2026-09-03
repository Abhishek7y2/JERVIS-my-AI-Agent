import React, { useState } from 'react';
import './Navbar.css';

const Navbar = ({
  blobSettings,
  onUpdateBlobSettings,
  onSaveBlobSettings,
  onResetPosition
}) => {
  const [activeTab, setActiveTab] = useState('HOME');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSettingsDropdownOpen, setIsSettingsDropdownOpen] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  const navItems = [
    { id: 'HOME', index: '01', label: 'HOME' },
    { id: 'DASHBOARD', index: '02', label: 'DASHBOARD' },
    { id: 'SETTINGS', index: '03', label: 'SETTINGS' },
    { id: 'ABOUT', index: '04', label: 'ABOUT' }
  ];

  const colorPresets = ['#00ffe1', '#0084ff', '#a855f7', '#10b981', '#f59e0b', '#ec4899'];

  const handleNavClick = (itemId) => {
    setActiveTab(itemId);
    setIsMobileOpen(false);
    if (itemId === 'SETTINGS') {
      setIsSettingsDropdownOpen(!isSettingsDropdownOpen);
    } else {
      setIsSettingsDropdownOpen(false);
    }
  };

  const handleSaveClick = () => {
    onSaveBlobSettings();
    setIsSettingsDropdownOpen(false);
    setSaveSuccessMsg('Blob settings & position saved!');
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const safeSize = Math.max(0.35, Math.min(1.8, blobSettings.size || 1.0));
  const currentSizePx = Math.round(550 * safeSize);
  const currentSensX = (blobSettings.sensitivity || 1.0).toFixed(1);

  return (
    <>
      <header className="jarvis-navbar-wrapper">
        {/* Angular Polygon Chamfered Outer HUD Container */}
        <div className="jarvis-navbar-polygon-container">
          <nav className="jarvis-navbar">
            {/* Cyber Corner Bracket Accents */}
            <span className="cyber-bracket left-bracket">&lt;</span>

            {/* J.A.R.V.I.S. Quantum Brand Logo & Version Tag */}
            <a href="#home" className="jarvis-brand">
              <span className="brand-glow-text">J.A.R.V.I.S.</span>
              <div className="quantum-core-badge" title="Quantum Core System v20.25 Active">
                <span className="core-dot-pulse" />
                <span className="core-ver-text">V20.25</span>
              </div>
            </a>

            {/* Sci-Fi Navigation Menu Links */}
            <ul className={`jarvis-nav-menu ${isMobileOpen ? 'open' : ''}`}>
              {navItems.map((item) => {
                const isActive = activeTab === item.id || (item.id === 'SETTINGS' && isSettingsDropdownOpen);
                return (
                  <li key={item.id} className="jarvis-nav-item">
                    <button
                      type="button"
                      className={`jarvis-nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => handleNavClick(item.id)}
                    >
                      <span className="nav-index-tag">[{item.index}]</span>
                      <span className="nav-label-text">{item.label}</span>
                      {isActive && <span className="laser-underline-beam" />}
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Quantum Telemetry Badge (Right Side) */}
            <div className="navbar-telemetry-badge">
              <span className="telemetry-dot" />
              <span className="telemetry-label">SYS 100% ONLINE</span>
            </div>

            <span className="cyber-bracket right-bracket">&gt;</span>

            {/* Mobile Toggle Button */}
            <button
              className="jarvis-mobile-toggle"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              aria-label="Toggle Navigation"
            >
              {isMobileOpen ? '✕' : '☰'}
            </button>
          </nav>
        </div>

        {/* Angled Bottom HUD Wing Accent Line (Matches User Hand-Drawn Sketch) */}
        <div className="navbar-bottom-wing-accent">
          <div className="wing-line-left" />
          <div className="wing-node-dot" />
        </div>

        {/* FLOATING COMPACT SETTINGS DROPDOWN */}
        {isSettingsDropdownOpen && (
          <div className="jarvis-settings-dropdown">
            
            {/* 1. COLOR SECTION */}
            <div className="dropdown-field-group">
              <label className="dropdown-header-label">COLOR</label>
              <div className="dropdown-color-preview-bar" style={{ backgroundColor: blobSettings.color }}>
                <input
                  type="color"
                  value={blobSettings.color}
                  onChange={(e) => onUpdateBlobSettings({ color: e.target.value })}
                  className="dropdown-color-picker-input"
                  title="Click to pick custom color"
                />
              </div>
              <div className="mini-swatches-grid">
                {colorPresets.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch-circle ${blobSettings.color.toLowerCase() === hex.toLowerCase() ? 'active' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => onUpdateBlobSettings({ color: hex })}
                  />
                ))}
              </div>
            </div>

            {/* 2. SIZE SECTION */}
            <div className="dropdown-field-group">
              <div className="dropdown-header-row">
                <label className="dropdown-header-label">
                  SIZE: {currentSizePx}PX
                </label>
                <button
                  type="button"
                  className="mini-reset-btn"
                  onClick={() => onUpdateBlobSettings({ size: 1.0 })}
                  title="Reset to default 550px"
                >
                  RESET
                </button>
              </div>
              <input
                type="range"
                min="0.35"
                max="1.8"
                step="0.02"
                value={safeSize}
                onChange={(e) => onUpdateBlobSettings({ size: parseFloat(e.target.value) })}
                className="dropdown-range-slider"
              />
            </div>

            {/* 3. SENSITIVITY SECTION */}
            <div className="dropdown-field-group">
              <label className="dropdown-header-label">
                SENSITIVITY: {currentSensX}X
              </label>
              <input
                type="range"
                min="0.1"
                max="2.0"
                step="0.1"
                value={blobSettings.sensitivity || 1.0}
                onChange={(e) => onUpdateBlobSettings({ sensitivity: parseFloat(e.target.value) })}
                className="dropdown-range-slider"
              />
            </div>

            {/* 4. MOVE / SAVE POSITION & SAVE ALL CTA BUTTONS */}
            <div className="dropdown-actions-group">
              <button
                type="button"
                className={`move-blob-btn ${blobSettings.isDragEnabled ? 'active' : ''}`}
                onClick={() => {
                  if (blobSettings.isDragEnabled) {
                    onSaveBlobSettings();
                    setSaveSuccessMsg('Position Saved Successfully!');
                    setTimeout(() => setSaveSuccessMsg(''), 3000);
                  } else {
                    onUpdateBlobSettings({ isDragEnabled: true });
                  }
                }}
              >
                {blobSettings.isDragEnabled ? 'SAVE POSITION' : 'MOVE BLOB'}
              </button>

              <button
                type="button"
                className="dropdown-save-btn"
                onClick={handleSaveClick}
              >
                SAVE
              </button>
            </div>

          </div>
        )}
      </header>

      {/* SUCCESS TOAST NOTIFICATION */}
      {saveSuccessMsg && (
        <div className="global-save-toast">
          <span className="toast-icon">✓</span>
          <span>{saveSuccessMsg}</span>
        </div>
      )}
    </>
  );
};

export default Navbar;
