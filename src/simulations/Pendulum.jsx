import React, { useState, useEffect, useRef } from 'react';
import { stepPendulum, calculatePendulumPeriod } from '../physics/pendulum';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { SliderControl, SimulationControls } from '../components/Controls';
import { PresetSelector } from '../components/PresetSelector';
import { MetricsDisplay } from '../charts/MetricsDisplay';
import { RealtimeChart } from '../charts/RealtimeChart';
import { playSound } from '../utils/sound';

export const PendulumSimulation = ({ soundEnabled, slowMoEnabled, onUpdateHistory }) => {
  // Configurable state parameters
  const [length, setLength] = useState(2.5); // meters
  const [gravity, setGravity] = useState(9.8); // m/s^2
  const [initialAngle, setInitialAngle] = useState(45); // degrees
  const [damping, setDamping] = useState(0.02); // linear damping factor

  // Simulation execution state
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [history, setHistory] = useState([]);

  // Live instantaneous physical state variables kept in ref to prevent laggy UI state overrides inside dt loop
  const stateRef = useRef({
    theta: (45 * Math.PI) / 180,
    omega: 0,
    ke: 0,
    pe: 0,
  });

  // Re-sync initial angle on manual adjustments when paused
  useEffect(() => {
    if (!isPlaying) {
      const thetaRad = (initialAngle * Math.PI) / 180;
      stateRef.current = {
        theta: thetaRad,
        omega: 0,
        ke: 0,
        pe: 1 * gravity * length * (1 - Math.cos(thetaRad)),
      };
      // Keep state values mapped for charts display
    }
  }, [initialAngle, length, gravity, isPlaying]);

  const canvasRef = useRef(null);
  const trailsRef = useRef([]);

  // Track extreme points to trigger sound synthesis cleanly
  const lastThetaDirectionRef = useRef(1);

  // Period scalar metric
  const period = calculatePendulumPeriod(length, gravity);

  // Quick configurable experimental scenario presets
  const presets = [
    { name: 'Standard Clock', params: { length: 1.0, gravity: 9.8, initialAngle: 30, damping: 0.005 } },
    { name: 'Heavy Damped', params: { length: 2.5, gravity: 9.8, initialAngle: 60, damping: 0.25 } },
    { name: 'Low Gravity', params: { length: 3.0, gravity: 1.62, initialAngle: 80, damping: 0.01 } },
    { name: 'High Frequency', params: { length: 0.5, gravity: 20.0, initialAngle: 45, damping: 0.02 } },
  ];

  const handleSelectPreset = (p) => {
    setLength(p.length);
    setGravity(p.gravity);
    setInitialAngle(p.initialAngle);
    setDamping(p.damping);
    handleReset(p.initialAngle, p.length, p.gravity);
  };

  const handleReset = (overrideAngle = initialAngle, overrideLen = length, overrideG = gravity) => {
    setIsPlaying(false);
    setTime(0);
    setHistory([]);
    trailsRef.current = [];
    const thetaRad = (overrideAngle * Math.PI) / 180;
    stateRef.current = {
      theta: thetaRad,
      omega: 0,
      ke: 0,
      pe: 1 * overrideG * overrideLen * (1 - Math.cos(thetaRad)),
    };
    if (onUpdateHistory) onUpdateHistory([]);
  };

  // Synchronize outputs to upper layout container for CSV exports
  useEffect(() => {
    if (onUpdateHistory) {
      onUpdateHistory(history);
    }
  }, [history, onUpdateHistory]);

  // Main Core frame integration Loop
  useAnimationFrame(
    (dt) => {
      // Sub-stepping for higher precision integration stability
      const subSteps = 10;
      const subDt = dt / subSteps;

      let { theta, omega } = stateRef.current;
      let lastResult = null;

      const prevDirection = Math.sign(omega);

      for (let i = 0; i < subSteps; i++) {
        lastResult = stepPendulum(theta, omega, length, gravity, damping, subDt);
        theta = lastResult.theta;
        omega = lastResult.omega;
      }

      // Check if velocity crossed zero to trigger simple harmonic boing sound
      const currentDirection = Math.sign(omega);
      if (soundEnabled && currentDirection !== prevDirection && Math.abs(theta) > 0.05) {
        playSound('boing', 1.1 - Math.abs(theta) * 0.2);
      }

      stateRef.current = {
        theta,
        omega,
        ke: lastResult ? lastResult.ke : 0,
        pe: lastResult ? lastResult.pe : 0,
      };

      setTime((prev) => prev + dt);
    },
    isPlaying,
    slowMoEnabled ? 0.25 : 1
  );

  // Periodically sample instantaneous dynamic state to drive reactive GUI line charts
  const { theta, omega, ke, pe } = stateRef.current;
  const currentAngleDeg = (theta * 180) / Math.PI;
  const angularVelocity = omega;
  const totalEnergy = ke + pe;

  useEffect(() => {
    if (isPlaying) {
      setHistory((prev) => {
        if (prev.length > 0 && time - prev[prev.length - 1].t < 0.05) return prev;
        return [
          ...prev,
          {
            t: parseFloat(time.toFixed(3)),
            angle: parseFloat(currentAngleDeg.toFixed(2)),
            velocity: parseFloat(angularVelocity.toFixed(2)),
            energy: parseFloat(totalEnergy.toFixed(2)),
            ke: parseFloat(ke.toFixed(2)),
            pe: parseFloat(pe.toFixed(2)),
          },
        ];
      });

      // Derive screen location point for beautiful trailing particle paths
      // Pivot is at center top
      const bobX = Math.sin(theta) * length;
      const bobY = Math.cos(theta) * length;
      trailsRef.current.push({ x: bobX, y: bobY });
      if (trailsRef.current.length > 90) trailsRef.current.shift();
    }
  }, [time, isPlaying, currentAngleDeg, angularVelocity, totalEnergy, ke, pe, theta, length]);

  // Main Canvas drawing logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Center layout mapping
    const pivotX = width / 2;
    const pivotY = 50;
    // Map pendulum strings max range length beautifully
    const maxLenPixels = height - pivotY - 60;
    // Scale factor converting physical meters to canvas pixels
    const scale = maxLenPixels / 4.0; // Assume 4.0 meters fits full canvas height

    // Clear Canvas
    ctx.clearRect(0, 0, width, height);

    // Draw dynamic background circle grid lines centered around pivot
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)'; // slate-700
    ctx.beginPath();
    // Arc indicators for angles
    ctx.arc(pivotX, pivotY, length * scale, 0, Math.PI);
    ctx.stroke();

    // Draw center plumb vertical reference line
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX, height - 30);
    ctx.stroke();
    ctx.setLineDash([]); // Reset line dash

    // Draw fading trail point elements
    trailsRef.current.forEach((pt, idx) => {
      const ratio = idx / trailsRef.current.length;
      ctx.fillStyle = `rgba(56, 189, 248, ${ratio * 0.5})`; // sky-400
      ctx.beginPath();
      ctx.arc(pivotX + pt.x * scale, pivotY + pt.y * scale, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Derive instant pendulum bob positions
    const bobScreenX = pivotX + Math.sin(theta) * length * scale;
    const bobScreenY = pivotY + Math.cos(theta) * length * scale;

    // Draw Pendulum Arm string/rod
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#94a3b8'; // slate-400
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobScreenX, bobScreenY);
    ctx.stroke();

    // Draw Pivot Top Anchor mount piece
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    // Draw Bob aura outer circle
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.arc(bobScreenX, bobScreenY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Draw Core solid Bob Ball
    ctx.fillStyle = '#38bdf8'; // sky-400
    ctx.beginPath();
    ctx.arc(bobScreenX, bobScreenY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Draw instantaneous tangential Speed Velocity Arrow vector
    if (isPlaying || Math.abs(omega) > 0.01) {
      const vScreenMag = omega * length * 15; // scalar vector visuals scaling
      // Tangent vector is perpendicular to string arm angle
      const tangentX = Math.cos(theta) * vScreenMag;
      const tangentY = -Math.sin(theta) * vScreenMag;

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#c084fc'; // purple-400
      ctx.beginPath();
      ctx.moveTo(bobScreenX, bobScreenY);
      ctx.lineTo(bobScreenX + tangentX, bobScreenY + tangentY);
      ctx.stroke();

      // Dot arrow end tip
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(bobScreenX + tangentX, bobScreenY + tangentY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Overlay current instant degree readout directly on canvas workspace
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`θ: ${currentAngleDeg.toFixed(1)}°`, 20, 25);
    ctx.fillText(`ω: ${angularVelocity.toFixed(2)} rad/s`, 20, 45);

  }, [theta, omega, length, isPlaying, currentAngleDeg, angularVelocity]);

  // Presentation metric badges
  const displayMetrics = [
    { label: 'Harmonic Oscillation Period', value: period, unit: 's', color: '#38bdf8' },
    { label: 'Instantaneous Angle', value: currentAngleDeg, unit: '°', color: '#c084fc' },
    { label: 'Angular Velocity', value: angularVelocity, unit: 'rad/s', color: '#34d399' },
    { label: 'Total Mechanical Energy', value: totalEnergy, unit: 'J', color: '#fbbf24' },
  ];

  return (
    <div className="flex flex-col gap-4 w-full h-full animate-fade-in">
      {/* Title Header */}
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Pendulum Simulation</h2>
          <p className="text-xs text-slate-400">Investigate rotational acceleration and potential-kinetic energy transfer.</p>
        </div>
        <div className="text-xs font-mono bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
          Elapsed Time: <span className="text-sky-400 font-bold">{time.toFixed(2)}s</span>
        </div>
      </div>

      {/* Stats row badges */}
      <MetricsDisplay metrics={displayMetrics} />

      {/* Main interactive display platform */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 items-start">
        {/* Left pane Canvas Screen */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center glass-panel rounded-2xl p-2 w-full relative overflow-hidden h-[360px] sm:h-[420px]">
          <canvas
            ref={canvasRef}
            width={800}
            height={450}
            className="w-full h-full object-contain block select-none"
          />
          {isPlaying && (
            <span className="absolute top-3 right-3 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
            </span>
          )}
        </div>

        {/* Right pane control panel setup */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between w-full h-full text-left">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Pendulum Parameters
            </span>

            <SliderControl
              label="String Length (L)"
              value={length}
              onChange={setLength}
              min={0.5}
              max={4.0}
              step={0.1}
              unit="m"
              accentColor="#38bdf8"
            />

            <SliderControl
              label="Initial Release Angle (θ₀)"
              value={initialAngle}
              onChange={setInitialAngle}
              min={-90}
              max={90}
              step={1}
              unit="°"
              accentColor="#c084fc"
            />

            <SliderControl
              label="Gravity Strength (g)"
              value={gravity}
              onChange={setGravity}
              min={1.0}
              max={25.0}
              step={0.1}
              unit="m/s²"
              accentColor="#34d399"
            />

            <SliderControl
              label="Air Drag Damping (b)"
              value={damping}
              onChange={setDamping}
              min={0}
              max={0.5}
              step={0.005}
              unit=""
              accentColor="#fbbf24"
            />

            <PresetSelector presets={presets} onSelectPreset={handleSelectPreset} />
          </div>

          <SimulationControls
            isPlaying={isPlaying}
            onTogglePlay={() => {
              setIsPlaying(!isPlaying);
              if (!isPlaying && soundEnabled) playSound('click', 1);
            }}
            onReset={() => handleReset()}
          />
        </div>
      </div>

      {/* Live graphing viewports below */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
        <RealtimeChart
          data={history}
          dataKey="angle"
          title="Angular Position vs Time"
          color="#38bdf8"
          yLabel="°"
        />

        <RealtimeChart
          data={history}
          dataKey="velocity"
          title="Angular Velocity vs Time"
          color="#c084fc"
          yLabel="rad/s"
        />

        <RealtimeChart
          data={history}
          dataKey="ke"
          secondaryKey="pe"
          title="Energy Partition (KE: Sky, PE: Purple)"
          color="#38bdf8"
          secondaryColor="#c084fc"
          yLabel="J"
        />
      </div>
    </div>
  );
};
