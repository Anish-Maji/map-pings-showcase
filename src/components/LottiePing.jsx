import React, { useEffect, useRef } from 'react';
import lottie from 'lottie-web/build/player/lottie_light';
import pingAnimationData from '../assets/ping-animation.json';

export default function LottiePing({ ping, onRemove, size = 56, mode = 'eye' }) {
  const containerRef = useRef(null);
  const onRemoveRef = useRef(onRemove);
  onRemoveRef.current = onRemove;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const animRef = useRef(null);
  const isPausedRef = useRef(false);
  const hasResumedRef = useRef(false);
  const pauseTimerRef = useRef(null);

  // Resume playback from frame 60 to completion (frame 180)
  const resumeAnimation = () => {
    if (isPausedRef.current && !hasResumedRef.current && animRef.current) {
      hasResumedRef.current = true;
      animRef.current.playSegments([60, 180], true);
    }
  };

  // If user switches to 'ai' while this ping is holding/paused, accelerate its exit
  useEffect(() => {
    if (mode === 'ai' && isPausedRef.current && !hasResumedRef.current) {
      if (pauseTimerRef.current) {
        clearTimeout(pauseTimerRef.current);
      }
      // Re-schedule to resume quickly (1s - 1.5s)
      const aiFastDelay = Math.random() < 0.5 ? 1000 : 1500;
      pauseTimerRef.current = setTimeout(() => {
        resumeAnimation();
      }, aiFastDelay);
    }
  }, [mode]);

  useEffect(() => {
    if (!containerRef.current) return;

    const anim = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData: pingAnimationData,
    });
    animRef.current = anim;

    const handleEnterFrame = (e) => {
      // Pause at 1 second (frame 60)
      if (!isPausedRef.current && e.currentTime >= 60) {
        isPausedRef.current = true;
        anim.pause();
        anim.goToAndStop(60, true);

        // Determine pause duration based on mode:
        // 'ai' mode: 2s or 3s (2000ms, 3000ms)
        // 'eye' mode: 6s, 7s, 8s, 9s, 10s (6000ms - 10000ms)
        const pauseOptions = modeRef.current === 'ai'
          ? [500, 1000]
          : [9000, 10000, 12000, 15000, 17000];

        const randomPauseTime = pauseOptions[Math.floor(Math.random() * pauseOptions.length)];

        // Hold paused, then resume remaining frames (60 to 180)
        pauseTimerRef.current = setTimeout(() => {
          resumeAnimation();
        }, randomPauseTime);
      }
    };

    const handleComplete = () => {
      // Cleanly remove only when the resumed animation naturally finishes to the end
      if (hasResumedRef.current) {
        if (onRemoveRef.current) {
          onRemoveRef.current(ping.id);
        }
      }
    };

    anim.addEventListener('enterFrame', handleEnterFrame);
    anim.addEventListener('complete', handleComplete);

    // Start playing from frame 0
    anim.play();

    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      anim.removeEventListener('enterFrame', handleEnterFrame);
      anim.removeEventListener('complete', handleComplete);
      anim.destroy();
    };
  }, []); // Run ONLY once on mount. Never interrupt or destroy during parent re-renders

  // Width is size px; height preserves original aspect ratio (330 / 215)
  const width = size;
  const height = size * (330 / 215);

  return (
    <div
      className="lottie-ping"
      style={{
        position: 'absolute',
        left: `${ping.x}%`,
        top: `${ping.y}%`,
        width: `${width}px`,
        height: `${height}px`,
        transform: 'translate(-50%, -76.67%)',
        pointerEvents: 'none',
      }}
      ref={containerRef}
    />
  );
}
