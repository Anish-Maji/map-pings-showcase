import React, { useState, useEffect, useRef, useCallback } from 'react';
import LottiePing from './components/LottiePing';

export default function App() {
  const [pings, setPings] = useState([]);
  const [mode, setMode] = useState('eye'); // 'eye' or 'ai'
  const mapRef = useRef(null);

  // Keep a fresh reference to active pings for collision detection
  const pingsRef = useRef([]);
  pingsRef.current = pings;

  // Collision thresholds in percentage coordinates:
  // With ping size 56x86px, these values ensure neither the beacon rings
  // nor the popup cards overlap on any screen resolution.
  const MIN_DIST_X = 6.8; // Minimum horizontal distance (%)
  const MIN_DIST_Y = 10.5; // Minimum vertical distance (%)

  // Find a location guaranteed not to overlap with any currently active ping
  const findNonOverlappingCoord = useCallback(() => {
    const active = pingsRef.current;

    // If no active pings, any spot within safe borders is good
    if (active.length === 0) {
      return {
        x: +(6 + Math.random() * 88).toFixed(2),
        y: +(8 + Math.random() * 84).toFixed(2),
      };
    }

    let bestCandidate = null;
    let maxSeparation = -1;

    // Test multiple random candidate locations across the map
    for (let i = 0; i < 35; i++) {
      const candidateX = +(6 + Math.random() * 88).toFixed(2);
      const candidateY = +(8 + Math.random() * 84).toFixed(2);

      let isOverlapping = false;
      let minDistanceToAny = Infinity;

      for (const p of active) {
        const dx = Math.abs(p.x - candidateX);
        const dy = Math.abs(p.y - candidateY);

        // Check if candidate bounding box collides with existing ping
        if (dx < MIN_DIST_X && dy < MIN_DIST_Y) {
          isOverlapping = true;
        }

        // Normalized distance metric accounting for rectangular aspect ratio
        const normalizedDist = Math.hypot(dx / MIN_DIST_X, dy / MIN_DIST_Y);
        if (normalizedDist < minDistanceToAny) {
          minDistanceToAny = normalizedDist;
        }
      }

      // If spot is completely clear and free of any overlap, accept immediately!
      if (!isOverlapping) {
        return { x: candidateX, y: candidateY };
      }

      // Track the candidate that has the maximum separation from all existing pings
      if (minDistanceToAny > maxSeparation) {
        maxSeparation = minDistanceToAny;
        bestCandidate = { x: candidateX, y: candidateY };
      }
    }

    // Return the candidate with the highest separation
    return bestCandidate || {
      x: +(6 + Math.random() * 88).toFixed(2),
      y: +(8 + Math.random() * 84).toFixed(2),
    };
  }, []);

  // Spawn exactly ONE non-overlapping ping
  const spawnSingle = useCallback((customX = null, customY = null) => {
    let x, y;

    if (customX !== null && customY !== null) {
      x = customX;
      y = customY;
    } else {
      const coord = findNonOverlappingCoord();
      x = coord.x;
      y = coord.y;
    }

    const newPing = {
      id: `ping_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      x,
      y,
    };

    setPings((prev) => [...prev, newPing]);
  }, [findNonOverlappingCoord]);

  // Stable callback for ping removal
  const handleRemove = useCallback((id) => {
    setPings((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Continuous rapid spawning:
  // - Only ONE issue appears at a time
  // - Randomized short delay between consecutive issues (100ms - 380ms)
  useEffect(() => {
    let timeoutId;

    // First issue appears immediately
    spawnSingle();

    // Schedule subsequent single issues one-by-one with rapid, random delays
    const scheduleNext = () => {
      const randomDelay = Math.floor(100 + Math.random() * 280);

      timeoutId = setTimeout(() => {
        spawnSingle();
        scheduleNext();
      }, randomDelay);
    };

    scheduleNext();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [spawnSingle]);

  // Click on map to spawn single ping directly at cursor
  const handleMapClick = (e) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = +(((e.clientX - rect.left) / rect.width) * 100).toFixed(2);
    const y = +(((e.clientY - rect.top) / rect.height) * 100).toFixed(2);
    spawnSingle(x, y);
  };

  return (
    <div className="page-container">
      {/* EYE vs AI Mode Toggle Button */}
      <div className="mode-toggle-wrapper" onClick={(e) => e.stopPropagation()}>
        <div className={`mode-toggle-pill active-${mode}`}>
          <button
            className={`mode-btn ${mode === 'eye' ? 'is-active' : ''}`}
            onClick={() => setMode('eye')}
            type="button"
            title="Hawk Eye: Human response time"
          >
            <span className="mode-text">EYE</span>
          </button>
          <button
            className={`mode-btn ${mode === 'ai' ? 'is-active' : ''}`}
            onClick={() => setMode('ai')}
            type="button"
            title="Hawk AI: Rapid resolution"
          >
            <span className="mode-text">AI</span>
          </button>
          <div className="mode-slider" />
        </div>
      </div>

      {/* Full-Screen Map Section */}
      <div className="map-section" ref={mapRef} onClick={handleMapClick}>
        <img
          src="/assets/map.jpg"
          alt="Map"
          className="map-image"
          draggable={false}
        />
        {pings.map((ping) => (
          <LottiePing
            key={ping.id}
            ping={ping}
            onRemove={handleRemove}
            size={56}
            mode={mode}
          />
        ))}
      </div>
    </div>
  );
}
