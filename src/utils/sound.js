// Web Audio API Synthesizer for Physics Simulation Engine

let audioCtx = null;

export const initAudio = () => {
  if (!audioCtx) {
    // Initialize audio context on first user interaction
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      audioCtx = new AudioContext();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

/**
 * Play a synthesized sound effect
 * @param {string} type - 'click' | 'thud' | 'chime' | 'boing'
 * @param {number} pitchMod - multiplier for base frequency
 */
export const playSound = (type = 'click', pitchMod = 1) => {
  try {
    initAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    switch (type) {
      case 'click':
        // Crisp click for UI buttons or small ball bounces
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600 * pitchMod, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;

      case 'thud':
        // Heavy collision or floor impact
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150 * pitchMod, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;

      case 'chime':
        // Max height reached or special checkpoint
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880 * pitchMod, now);
        osc.frequency.setValueAtTime(1320 * pitchMod, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;

      case 'boing':
        // Spring bounce or harmonic resonance
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300 * pitchMod, now);
        osc.frequency.linearRampToValueAtTime(450 * pitchMod, now + 0.05);
        osc.frequency.linearRampToValueAtTime(200 * pitchMod, now + 0.15);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;

      default:
        break;
    }
  } catch (e) {
    // Silently handle audio output limits/permissions
  }
};
