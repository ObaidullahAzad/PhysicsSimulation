import React, { useState, useEffect, useRef } from 'react';
import { calculateProjectileMetrics, generateTrajectoryPoints } from '../physics/projectile';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { SliderControl, SimulationControls } from '../components/Controls';
import { PresetSelector } from '../components/PresetSelector';
import { MetricsDisplay } from '../charts/MetricsDisplay';
import { RealtimeChart } from '../charts/RealtimeChart';
import { playSound } from '../utils/sound';

export const ProjectileMotion = ({ soundEnabled, slowMoEnabled, onUpdateHistory }) => {
  // Configurable state parameters
  const [velocity, setVelocity] = useState(40); // m/s
  const [angle, setAngle] = useState(45); // degrees
  const [gravity, setGravity] = useState(9.8); // m/s^2

  // Simulation execution state
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [history, setHistory] = useState([]);

  // Trailing particles array for beautiful visual effect
  const trailsRef = useRef([]);
  const canvasRef = useRef(null);

  // Sound triggers state tracking to avoid repeating sound on same frame
  const soundTriggersRef = useRef({ peak: false, land: false });

  // Calculate static target parameters
  const metrics = calculateProjectileMetrics(velocity, angle, gravity);
  const totalTime = metrics.timeOfFlight;

  // Preset configuration scenarios
  const presets = [
    { name: 'Standard Cannon', params: { velocity: 40, angle: 45, gravity: 9.8 } },
    { name: 'Moon Launch', params: { velocity: 30, angle: 60, gravity: 1.62 } },
    { name: 'High Lob', params: { velocity: 50, angle: 75, gravity: 9.8 } },
    { name: 'Fast & Low', params: { velocity: 60, angle: 20, gravity: 9.8 } },
  ];

  const handleSelectPreset = (p) => {
    setVelocity(p.velocity);
    setAngle(p.angle);
    setGravity(p.gravity);
    handleReset();
  };

  const handleReset = () => {
    setIsPlaying(false);
    setTime(0);
    setHistory([]);
    trailsRef.current = [];
    soundTriggersRef.current = { peak: false, land: false };
    if (onUpdateHistory) onUpdateHistory([]);
  };

  // Synchronize history updates for CSV exporter
  useEffect(() => {
    if (onUpdateHistory) {
      onUpdateHistory(history);
    }
  }, [history, onUpdateHistory]);

  // Request Animation frame core integration loop
  useAnimationFrame(
    (dt) => {
      setTime((prevTime) => {
        const nextTime = prevTime + dt;
        
        // Stop simulation when landing on the ground
        if (nextTime >= totalTime) {
          setIsPlaying(false);
          if (soundEnabled && !soundTriggersRef.current.land) {
            playSound('thud', 0.8);
            soundTriggersRef.current.land = true;
          }
          return totalTime;
        }

        // Trigger peak chime sound effect at mid flight
        const midTime = totalTime / 2;
        if (soundEnabled && prevTime < midTime && nextTime >= midTime && !soundTriggersRef.current.peak) {
          playSound('chime', 1.2);
          soundTriggersRef.current.peak = true;
        }

        return nextTime;
      });
    },
    isPlaying,
    slowMoEnabled ? 0.25 : 1
  );

  // Derive instant simulated position
  const thetaRad = (angle * Math.PI) / 180;
  const currentX = velocity * Math.cos(thetaRad) * time;
  const currentY = velocity * Math.sin(thetaRad) * time - 0.5 * gravity * Math.pow(time, 2);

  // Derive instant velocities
  const currentVx = velocity * Math.cos(thetaRad);
  const currentVy = velocity * Math.sin(thetaRad) - gravity * time;
  const instantVel = Math.sqrt(currentVx * currentVx + currentVy * currentVy);

  // Derive instantaneous energy (assuming mass m = 1kg)
  const ke = 0.5 * 1 * Math.pow(instantVel, 2);
  const pe = 1 * gravity * Math.max(0, currentY);

  // Append history tracking points periodically for line graphs
  useEffect(() => {
    if (isPlaying) {
      setHistory((prev) => {
        // Prevent recording duplicates if time has barely progressed
        if (prev.length > 0 && time - prev[prev.length - 1].t < 0.05) return prev;
        return [
          ...prev,
          {
            t: parseFloat(time.toFixed(3)),
            position: parseFloat(currentX.toFixed(2)),
            height: parseFloat(Math.max(0, currentY).toFixed(2)),
            velocity: parseFloat(instantVel.toFixed(2)),
            energy: parseFloat((ke + pe).toFixed(2)),
            ke: parseFloat(ke.toFixed(2)),
            pe: parseFloat(pe.toFixed(2)),
          },
        ];
      });

      // Add trailing graphic particle points
      trailsRef.current.push({ x: currentX, y: Math.max(0, currentY), alpha: 1 });
      // Keep trailing queue trimmed
      if (trailsRef.current.length > 120) trailsRef.current.shift();
    }
  }, [time, isPlaying, currentX, currentY, instantVel, ke, pe]);

  // Main Canvas drawing rendering logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Coordinate space mapping parameters
    // Target display space: X goes 0 to max(Range * 1.2, 50)
    // Y goes 0 to max(MaxHeight * 1.4, 30)
    const maxPreviewRange = Math.max(metrics.range * 1.15, 40);
    const maxPreviewHeight = Math.max(metrics.maxHeight * 1.3, 25);

    // Leave paddings on edges
    const padLeft = 40;
    const padBottom = 40;
    const drawW = width - padLeft - 30;
    const drawH = height - padBottom - 30;

    const scaleX = drawW / maxPreviewRange;
    const scaleY = drawH / maxPreviewHeight;

    const toScreenX = (x) => padLeft + x * scaleX;
    const toScreenY = (y) => height - padBottom - y * scaleY;

    // Clear Canvas
    ctx.clearRect(0, 0, width, height);

    // Draw grid axes
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)'; // slate-700
    ctx.beginPath();
    // Horizontal line grid
    for (let yVal = 0; yVal <= maxPreviewHeight; yVal += 10) {
      const sy = toScreenY(yVal);
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(width - 10, sy);
    }
    // Vertical line grid
    for (let xVal = 0; xVal <= maxPreviewRange; xVal += 20) {
      const sx = toScreenX(xVal);
      ctx.moveTo(sx, height - padBottom);
      ctx.lineTo(sx, 10);
    }
    ctx.stroke();

    // Draw Main base axes lines
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#64748b'; // slate-500
    ctx.beginPath();
    ctx.moveTo(padLeft, 10);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - 10, height - padBottom);
    ctx.stroke();

    // Axis numeric labels
    ctx.fillStyle = '#94a3b8'; // slate-400
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('0m', padLeft - 5, height - padBottom + 4);
    ctx.fillText(`${Math.round(maxPreviewHeight)}m`, padLeft - 5, 20);
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(maxPreviewRange)}m`, width - 30, height - padBottom + 16);
    ctx.fillText('Range (x)', padLeft + drawW / 2, height - padBottom + 28);

    // Draw Theoretical Full Path trajectory preview (dashed line)
    const theoreticalPoints = generateTrajectoryPoints(velocity, angle, gravity, 80);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)'; // faint purple
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    theoreticalPoints.forEach((pt, idx) => {
      const sx = toScreenX(pt.x);
      const sy = toScreenY(pt.y);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.setLineDash([]); // Reset line dash

    // Draw trailing effect points
    trailsRef.current.forEach((tPt, idx) => {
      // Fade out trailing alpha
      const ratio = idx / trailsRef.current.length;
      ctx.fillStyle = `rgba(168, 85, 247, ${ratio * 0.6})`;
      ctx.beginPath();
      ctx.arc(toScreenX(tPt.x), toScreenY(tPt.y), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Target launch platform / Cannon representation
    ctx.fillStyle = '#475569'; // slate-600
    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), 8, Math.PI, 0);
    ctx.fill();

    // Draw active moving Projectile Ball
    const ballX = toScreenX(currentX);
    const ballY = toScreenY(Math.max(0, currentY));

    // Outer glow aura
    ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 14, 0, Math.PI * 2);
    ctx.fill();

    // Core Solid sphere
    ctx.fillStyle = '#c084fc'; // purple-400
    ctx.beginPath();
    ctx.arc(ballX, ballY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Draw instant Velocity Vector Arrow
    if (isPlaying || time > 0) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#38bdf8'; // sky-400
      ctx.beginPath();
      ctx.moveTo(ballX, ballY);
      // Scale velocity vector graphics length nicely
      const arrowLengthX = currentVx * 1.2;
      const arrowLengthY = -currentVy * 1.2; // canvas inverse Y
      ctx.lineTo(ballX + arrowLengthX, ballY + arrowLengthY);
      ctx.stroke();

      // Small pointer dot on vector tip
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ballX + arrowLengthX, ballY + arrowLengthY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

  }, [velocity, angle, gravity, time, currentX, currentY, currentVx, currentVy, metrics, isPlaying]);

  // Display parameter card definitions
  const displayMetrics = [
    { label: 'Max Peak Height', value: metrics.maxHeight, unit: 'm', color: '#c084fc' },
    { label: 'Total Horizontal Range', value: metrics.range, unit: 'm', color: '#38bdf8' },
    { label: 'Time of Flight', value: metrics.timeOfFlight, unit: 's', color: '#34d399' },
    { label: 'Instant Velocity', value: instantVel, unit: 'm/s', color: '#fbbf24' },
  ];

  return (
    <div className="flex flex-col gap-4 w-full h-full animate-fade-in">
      {/* Title block */}
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Projectile Motion Simulation</h2>
          <p className="text-xs text-slate-400">Observe parabolic trajectories under uniform gravity with live vector vectors.</p>
        </div>
        <div className="text-xs font-mono bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
          Time: <span className="text-purple-400 font-bold">{time.toFixed(2)}s</span> / {totalTime.toFixed(2)}s
        </div>
      </div>

      {/* Primary stats counter grid */}
      <MetricsDisplay metrics={displayMetrics} />

      {/* Main visualization canvas workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 items-start">
        {/* Left pane: Canvas Viewport */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center glass-panel rounded-2xl p-2 w-full relative overflow-hidden h-[360px] sm:h-[420px]">
          <canvas
            ref={canvasRef}
            width={800}
            height={450}
            className="w-full h-full object-contain block select-none"
          />
          {isPlaying && (
            <span className="absolute top-3 right-3 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
            </span>
          )}
        </div>

        {/* Right pane: Parameter controls */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between w-full h-full text-left">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Trajectory Parameters
            </span>
            
            <SliderControl
              label="Initial Velocity (v₀)"
              value={velocity}
              onChange={setVelocity}
              min={5}
              max={100}
              step={1}
              unit="m/s"
              accentColor="#c084fc"
            />

            <SliderControl
              label="Launch Angle (θ)"
              value={angle}
              onChange={setAngle}
              min={0}
              max={90}
              step={1}
              unit="°"
              accentColor="#38bdf8"
            />

            <SliderControl
              label="Gravity Acceleration (g)"
              value={gravity}
              onChange={setGravity}
              min={0}
              max={25}
              step={0.1}
              unit="m/s²"
              accentColor="#34d399"
            />

            <PresetSelector presets={presets} onSelectPreset={handleSelectPreset} />
          </div>

          <SimulationControls
            isPlaying={isPlaying}
            onTogglePlay={() => {
              if (time >= totalTime) {
                // If finished, restart automatically
                setTime(0);
                setHistory([]);
                trailsRef.current = [];
                soundTriggersRef.current = { peak: false, land: false };
              }
              setIsPlaying(!isPlaying);
              if (!isPlaying && soundEnabled) playSound('click', 1);
            }}
            onReset={handleReset}
          />
        </div>
      </div>

      {/* Dynamic Graph plotting sections below */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
        <RealtimeChart
          data={history}
          dataKey="height"
          secondaryKey="position"
          title="Position vs Time (Y: Purple, X: Sky)"
          color="#c084fc"
          secondaryColor="#38bdf8"
          yLabel="m"
        />

        <RealtimeChart
          data={history}
          dataKey="velocity"
          title="Instant Velocity vs Time"
          color="#fbbf24"
          yLabel="m/s"
        />

        <RealtimeChart
          data={history}
          dataKey="ke"
          secondaryKey="pe"
          title="Energy vs Time (KE: Amber, PE: Emerald)"
          color="#f59e0b"
          secondaryColor="#10b981"
          yLabel="J"
        />
      </div>
    </div>
  );
};
