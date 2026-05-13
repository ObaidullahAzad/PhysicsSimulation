import { useEffect, useRef } from 'react';

/**
 * Custom hook to run animations using requestAnimationFrame
 * @param {Function} callback - Function called on every frame with dt (delta time in seconds)
 * @param {boolean} isPlaying - Controls whether the loop is active
 * @param {number} timeScale - Multiplier for slow-motion or speedup simulation (default: 1)
 */
export const useAnimationFrame = (callback, isPlaying, timeScale = 1) => {
  const requestRef = useRef(null);
  const previousTimeRef = useRef(null);
  // Store a mutable reference to callback to avoid re-triggering useEffect on callback change
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!isPlaying) {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      previousTimeRef.current = null;
      return;
    }

    const animate = (time) => {
      if (previousTimeRef.current !== null) {
        // Calculate delta time in seconds, cap at 0.1s to prevent massive jumps when switching tabs
        const dt = Math.min((time - previousTimeRef.current) / 1000, 0.1);
        // Apply slow-motion / speed scaling
        callbackRef.current(dt * timeScale);
      }
      previousTimeRef.current = time;
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, timeScale]);
};
