import React, { useState, useEffect, useRef } from 'react';
import { resolveCollision, calculateSystemMetrics } from '../physics/collision';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { SliderControl, SimulationControls } from '../components/Controls';
import { PresetSelector } from '../components/PresetSelector';
import { MetricsDisplay } from '../charts/MetricsDisplay';
import { RealtimeChart } from '../charts/RealtimeChart';
import { playSound } from '../utils/sound';

export const CollisionSimulation = ({ soundEnabled, slowMoEnabled, onUpdateHistory }) => {
  // Configurable Parameters
  const [mass1, setMass1] = useState(2.0); // kg
  const [mass2, setMass2] = useState(1.0); // kg
  const [initialSpeed1, setInitialSpeed1] = useState(30); // m/s (traveling right)
  const [initialSpeed2, setInitialSpeed2] = useState(-20); // m/s (traveling left)
  const [restitution, setRestitution] = useState(1.0); // 1 = fully elastic, 0 = inelastic

  // Simulation run state
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [history, setHistory] = useState([]);

  // Canvas bounds reference definitions
  const bounds = { width: 800, height: 450 };

  // Store ball positional variables in ref to prevent UI component re-mount stutters
  const ballsRef = useRef([
    { x: 200, y: 225, vx: 30, vy: 0, radius: 25, mass: 2.0, color: '#34d399' }, // emerald-400
    { x: 600, y: 225, vx: -20, vy: 0, radius: 20, mass: 1.0, color: '#f43f5e' }, // rose-500
  ]);

  const canvasRef = useRef(null);

  // Sync masses/speeds when simulation resets
  const handleReset = (m1 = mass1, m2 = mass2, sp1 = initialSpeed1, sp2 = initialSpeed2) => {
    setIsPlaying(false);
    setTime(0);
    setHistory([]);
    
    // Scale radii proportionally to cube root of mass for nice visuals
    const r1 = Math.max(15, Math.min(40, 20 * Math.cbrt(m1)));
    const r2 = Math.max(15, Math.min(40, 20 * Math.cbrt(m2)));

    ballsRef.current = [
      { x: 200, y: 225, vx: sp1, vy: 0, radius: r1, mass: m1, color: '#34d399' },
      { x: 600, y: 225, vx: sp2, vy: 0, radius: r2, mass: m2, color: '#f43f5e' },
    ];

    if (onUpdateHistory) onUpdateHistory([]);
  };

  // Re-map when sliders update in pause mode
  useEffect(() => {
    if (!isPlaying) {
      const r1 = Math.max(15, Math.min(40, 20 * Math.cbrt(mass1)));
      const r2 = Math.max(15, Math.min(40, 20 * Math.cbrt(mass2)));
      ballsRef.current[0].mass = mass1;
      ballsRef.current[0].radius = r1;
      ballsRef.current[0].vx = initialSpeed1;
      
      ballsRef.current[1].mass = mass2;
      ballsRef.current[1].radius = r2;
      ballsRef.current[1].vx = initialSpeed2;
    }
  }, [mass1, mass2, initialSpeed1, initialSpeed2, isPlaying]);

  // Synchronize dynamic updates for CSV output files
  useEffect(() => {
    if (onUpdateHistory) {
      onUpdateHistory(history);
    }
  }, [history, onUpdateHistory]);

  // Presets
  const presets = [
    { name: 'Perfectly Elastic', params: { mass1: 2.0, mass2: 2.0, initialSpeed1: 30, initialSpeed2: -30, restitution: 1.0 } },
    { name: 'Heavy Impact', params: { mass1: 5.0, mass2: 0.5, initialSpeed1: 40, initialSpeed2: 0, restitution: 0.9 } },
    { name: 'Perfectly Inelastic', params: { mass1: 2.0, mass2: 2.0, initialSpeed1: 35, initialSpeed2: -20, restitution: 0.0 } },
    { name: 'Chasing Impact', params: { mass1: 3.0, mass2: 1.0, initialSpeed1: 50, initialSpeed2: 15, restitution: 0.8 } },
  ];

  const handleSelectPreset = (p) => {
    setMass1(p.mass1);
    setMass2(p.mass2);
    setInitialSpeed1(p.initialSpeed1);
    setInitialSpeed2(p.initialSpeed2);
    setRestitution(p.restitution);
    handleReset(p.mass1, p.mass2, p.initialSpeed1, p.initialSpeed2);
  };

  // Core Request Animation frame loop logic
  useAnimationFrame(
    (dt) => {
      const b1 = ballsRef.current[0];
      const b2 = ballsRef.current[1];

      // Move balls forward
      b1.x += b1.vx * dt * 8; // multiply dt for satisfying visual pace
      b1.y += b1.vy * dt * 8;
      b2.x += b2.vx * dt * 8;
      b2.y += b2.vy * dt * 8;

      let hitWall = false;

      // Handle Wall boundary bounces elastically
      const handleWalls = (ball) => {
        if (ball.x - ball.radius < 0) {
          ball.x = ball.radius;
          ball.vx = Math.abs(ball.vx);
          hitWall = true;
        } else if (ball.x + ball.radius > bounds.width) {
          ball.x = bounds.width - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          hitWall = true;
        }
        if (ball.y - ball.radius < 0) {
          ball.y = ball.radius;
          ball.vy = Math.abs(ball.vy);
          hitWall = true;
        } else if (ball.y + ball.radius > bounds.height) {
          ball.y = bounds.height - ball.radius;
          ball.vy = -Math.abs(ball.vy);
          hitWall = true;
        }
      };

      handleWalls(b1);
      handleWalls(b2);

      // Resolve Ball to Ball impacts
      const collided = resolveCollision(b1, b2, restitution);

      // Trigger audio feedbacks
      if (soundEnabled) {
        if (collided) {
          // Play thud whose pitch drops when mass is extremely heavy
          playSound('thud', 1.5 - Math.min(b1.mass + b2.mass, 8) * 0.1);
        } else if (hitWall) {
          playSound('click', 0.9);
        }
      }

      setTime((prev) => prev + dt);
    },
    isPlaying,
    slowMoEnabled ? 0.25 : 1
  );

  // Compute live momentum & energy values for presentation
  const b1 = ballsRef.current[0];
  const b2 = ballsRef.current[1];
  const metrics = calculateSystemMetrics(b1, b2);

  const speed1 = Math.sqrt(b1.vx * b1.vx + b1.vy * b1.vy);
  const speed2 = Math.sqrt(b2.vx * b2.vx + b2.vy * b2.vy);

  // Track historical outputs for real-time SVG charts
  useEffect(() => {
    if (isPlaying) {
      setHistory((prev) => {
        if (prev.length > 0 && time - prev[prev.length - 1].t < 0.05) return prev;
        return [
          ...prev,
          {
            t: parseFloat(time.toFixed(3)),
            velocity1: parseFloat(speed1.toFixed(2)),
            velocity2: parseFloat(speed2.toFixed(2)),
            momentum: parseFloat(metrics.totalMomentumMagnitude.toFixed(2)),
            energy: parseFloat(metrics.totalKineticEnergy.toFixed(2)),
            pos1: parseFloat(b1.x.toFixed(1)),
            pos2: parseFloat(b2.x.toFixed(1)),
          },
        ];
      });
    }
  }, [time, isPlaying, speed1, speed2, metrics, b1.x, b2.x]);

  // Main Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, bounds.width, bounds.height);

    // Draw billiard containment arena background
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
    ctx.strokeRect(2, 2, bounds.width - 4, bounds.height - 4);

    // Subtle center marker guide
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
    ctx.beginPath();
    ctx.moveTo(bounds.width / 2, 0);
    ctx.lineTo(bounds.width / 2, bounds.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Balls
    ballsRef.current.forEach((ball, idx) => {
      // Glow aura
      ctx.fillStyle = ball.color === '#34d399' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(244, 63, 94, 0.2)';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      // Core Solid disk
      ctx.fillStyle = ball.color;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();

      // Print ball indices label on core disk
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`m₁`, ball.x, ball.y);
      if (idx === 1) {
        ctx.fillText(`m₂`, ball.x, ball.y);
      }

      // Draw vector Arrow line visualizing velocity direction and magnitude
      const vMag = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (vMag > 0.5) {
        const arrowScale = 1.5;
        const targetX = ball.x + ball.vx * arrowScale;
        const targetY = ball.y + ball.vy * arrowScale;

        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();

        // Tip circle
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(targetX, targetY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Real-time canvas telemetry overlay
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`P_total: ${metrics.totalMomentumMagnitude.toFixed(1)} kg·m/s`, 15, 20);
    ctx.fillText(`E_k: ${metrics.totalKineticEnergy.toFixed(1)} J`, 15, 38);

  }, [time, isPlaying, mass1, mass2, restitution, metrics, bounds.width, bounds.height]);

  // Display parameter cards
  const displayMetrics = [
    { label: 'System Momentum Magnitude', value: metrics.totalMomentumMagnitude, unit: 'kg·m/s', color: '#34d399' },
    { label: 'Total Kinetic Energy', value: metrics.totalKineticEnergy, unit: 'J', color: '#fbbf24' },
    { label: 'Ball 1 Speed (m₁)', value: speed1, unit: 'm/s', color: '#34d399' },
    { label: 'Ball 2 Speed (m₂)', value: speed2, unit: 'm/s', color: '#f43f5e' },
  ];

  return (
    <div className="flex flex-col gap-4 w-full h-full animate-fade-in">
      {/* View Header Info */}
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">2D Collision Engine</h2>
          <p className="text-xs text-slate-400">Simulate linear impulse vectors and verify Conservation of Linear Momentum.</p>
        </div>
        <div className="text-xs font-mono bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
          Time: <span className="text-emerald-400 font-bold">{time.toFixed(2)}s</span>
        </div>
      </div>

      {/* Metrics Counter cards */}
      <MetricsDisplay metrics={displayMetrics} />

      {/* Workspace Display viewports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 items-start">
        {/* Left pane Canvas Screen */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center glass-panel rounded-2xl p-2 w-full relative overflow-hidden h-[360px] sm:h-[420px]">
          <canvas
            ref={canvasRef}
            width={bounds.width}
            height={bounds.height}
            className="w-full h-full object-contain block select-none"
          />
          {isPlaying && (
            <span className="absolute top-3 right-3 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
        </div>

        {/* Right pane control panel setup */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between w-full h-full text-left">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Collision Properties
            </span>

            <SliderControl
              label="Ball 1 Mass (m₁)"
              value={mass1}
              onChange={setMass1}
              min={0.5}
              max={10.0}
              step={0.5}
              unit="kg"
              accentColor="#34d399"
            />

            <SliderControl
              label="Ball 2 Mass (m₂)"
              value={mass2}
              onChange={setMass2}
              min={0.5}
              max={10.0}
              step={0.5}
              unit="kg"
              accentColor="#f43f5e"
            />

            <SliderControl
              label="Initial Velocity 1 (v₁)"
              value={initialSpeed1}
              onChange={setInitialSpeed1}
              min={-60}
              max={60}
              step={1}
              unit="m/s"
              accentColor="#34d399"
            />

            <SliderControl
              label="Initial Velocity 2 (v₂)"
              value={initialSpeed2}
              onChange={setInitialSpeed2}
              min={-60}
              max={60}
              step={1}
              unit="m/s"
              accentColor="#f43f5e"
            />

            <SliderControl
              label="Restitution (e)"
              value={restitution}
              onChange={setRestitution}
              min={0.0}
              max={1.0}
              step={0.05}
              unit=""
              accentColor="#c084fc"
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

      {/* Live tracking graph canvas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
        <RealtimeChart
          data={history}
          dataKey="velocity1"
          secondaryKey="velocity2"
          title="Speed Profiles (v₁: Emerald, v₂: Rose)"
          color="#34d399"
          secondaryColor="#f43f5e"
          yLabel="m/s"
        />

        <RealtimeChart
          data={history}
          dataKey="momentum"
          title="System Momentum vs Time"
          color="#c084fc"
          yLabel="kg·m/s"
        />

        <RealtimeChart
          data={history}
          dataKey="energy"
          title="Total Kinetic Energy vs Time"
          color="#fbbf24"
          yLabel="J"
        />
      </div>
    </div>
  );
};
