import React, { useState, useEffect, useRef } from 'react';
import { stepSpringMass } from '../physics/spring';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { SliderControl, SimulationControls } from '../components/Controls';
import { PresetSelector } from '../components/PresetSelector';
import { MetricsDisplay } from '../charts/MetricsDisplay';
import { RealtimeChart } from '../charts/RealtimeChart';
import { playSound } from '../utils/sound';

export const SpringMassSimulation = ({ soundEnabled, slowMoEnabled, onUpdateHistory }) => {
  // Configurable Hooke's law parameters
  const [springK, setSpringK] = useState(25); // N/m
  const [mass, setMass] = useState(1.5); // kg
  const [damping, setDamping] = useState(0.2); // linear drag factor
  const [initialDisplacement, setInitialDisplacement] = useState(2.0); // meters from unstretched equilibrium

  // Execution state
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [history, setHistory] = useState([]);

  // Use ref for live high-frequency iteration state variables
  const stateRef = useRef({
    position: 2.0, // x displacement
    velocity: 0,
    ke: 0,
    pe: 0.5 * 25 * Math.pow(2.0, 2),
  });

  const canvasRef = useRef(null);
  const prevSignRef = useRef(1);

  // Sync state when sliders change in paused configuration mode
  useEffect(() => {
    if (!isPlaying) {
      stateRef.current = {
        position: initialDisplacement,
        velocity: 0,
        ke: 0,
        pe: 0.5 * springK * Math.pow(initialDisplacement, 2),
      };
    }
  }, [initialDisplacement, springK, isPlaying]);

  const handleReset = (overrideX = initialDisplacement, overrideK = springK, overrideM = mass) => {
    setIsPlaying(false);
    setTime(0);
    setHistory([]);
    stateRef.current = {
      position: overrideX,
      velocity: 0,
      ke: 0,
      pe: 0.5 * overrideK * Math.pow(overrideX, 2),
    };
    if (onUpdateHistory) onUpdateHistory([]);
  };

  // Synchronize history stream to parent view controller for CSV data exports
  useEffect(() => {
    if (onUpdateHistory) {
      onUpdateHistory(history);
    }
  }, [history, onUpdateHistory]);

  // Presets
  const presets = [
    { name: 'Standard Spring', params: { springK: 25, mass: 1.5, damping: 0.2, initialDisplacement: 2.0 } },
    { name: 'Stiff & Heavy', params: { springK: 80, mass: 5.0, damping: 0.5, initialDisplacement: 3.0 } },
    { name: 'Undamped Resonance', params: { springK: 40, mass: 1.0, damping: 0.0, initialDisplacement: 2.5 } },
    { name: 'Overdamped Sloth', params: { springK: 15, mass: 0.5, damping: 3.0, initialDisplacement: 3.5 } },
  ];

  const handleSelectPreset = (p) => {
    setSpringK(p.springK);
    setMass(p.mass);
    setDamping(p.damping);
    setInitialDisplacement(p.initialDisplacement);
    handleReset(p.initialDisplacement, p.springK, p.mass);
  };

  // Main high-precision math simulation frame loop
  useAnimationFrame(
    (dt) => {
      // Sub-step loop integration for numerical reliability
      const subSteps = 10;
      const subDt = dt / subSteps;

      let { position, velocity } = stateRef.current;
      let lastResult = null;

      const oldDirection = Math.sign(velocity);

      for (let i = 0; i < subSteps; i++) {
        lastResult = stepSpringMass(position, velocity, mass, springK, damping, 0, subDt);
        position = lastResult.position;
        velocity = lastResult.velocity;
      }

      // Check if spring reversed direction to trigger resonant sound effects
      const newDirection = Math.sign(velocity);
      if (soundEnabled && newDirection !== oldDirection && Math.abs(position) > 0.05) {
        playSound('boing', 1.2 - Math.abs(position) * 0.1);
      }

      stateRef.current = {
        position,
        velocity,
        ke: lastResult ? lastResult.ke : 0,
        pe: lastResult ? lastResult.pe : 0,
      };

      setTime((prev) => prev + dt);
    },
    isPlaying,
    slowMoEnabled ? 0.25 : 1
  );

  // Extract live variables for components consumption
  const position = isPlaying ? stateRef.current.position : initialDisplacement;
  const velocity = isPlaying ? stateRef.current.velocity : 0;
  const pe = isPlaying ? stateRef.current.pe : 0.5 * springK * Math.pow(initialDisplacement, 2);
  const ke = isPlaying ? stateRef.current.ke : 0;
  const totalEnergy = ke + pe;

  // Append values to timeline chart arrays
  useEffect(() => {
    if (isPlaying) {
      setHistory((prev) => {
        if (prev.length > 0 && time - prev[prev.length - 1].t < 0.05) return prev;
        return [
          ...prev,
          {
            t: parseFloat(time.toFixed(3)),
            displacement: parseFloat(position.toFixed(2)),
            velocity: parseFloat(velocity.toFixed(2)),
            energy: parseFloat(totalEnergy.toFixed(2)),
            ke: parseFloat(ke.toFixed(2)),
            pe: parseFloat(pe.toFixed(2)),
          },
        ];
      });
    }
  }, [time, isPlaying, position, velocity, totalEnergy, ke, pe]);

  // Main Canvas visualization drawing logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Canvas layout coordinate system:
    // Oriented horizontally. Wall mount is at X = 80.
    // Equilibrium position is at X = width / 2.
    // 1 meter of displacement equals ~50 pixels.
    const wallX = 80;
    const equilibriumX = width / 2;
    const scale = 55; // pixels per meter

    const blockX = equilibriumX + position * scale;
    const blockY = height / 2;
    const blockSize = 50;

    // Draw floor track reference line
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#334155'; // slate-700
    ctx.beginPath();
    ctx.moveTo(wallX, blockY + blockSize / 2 + 2);
    ctx.lineTo(width - 40, blockY + blockSize / 2 + 2);
    ctx.stroke();

    // Draw equilibrium marker reference guide
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#64748b'; // slate-500
    ctx.beginPath();
    ctx.moveTo(equilibriumX, blockY - 60);
    ctx.lineTo(equilibriumX, blockY + 60);
    ctx.stroke();
    ctx.setLineDash([]); // Reset line dash

    // Draw Solid anchor mounting Wall
    ctx.fillStyle = '#475569'; // slate-600
    ctx.fillRect(wallX - 20, blockY - 70, 20, 140);
    // Wall shadow border
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(wallX - 20, blockY - 70, 20, 140);

    // Draw highly realistic dense 3D spiral spring coils
    const numCoils = 28;
    const springStartX = wallX;
    const springEndX = blockX - blockSize / 2;
    const coilAreaStartX = springStartX + 15;
    const coilAreaEndX = springEndX - 15;
    const coilRadiusY = 18; // outer loop vertical radius
    const coilRadiusX = 7;  // loop horizontal overlapping depth

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw short straight connection rod from wall anchor
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(springStartX, blockY);
    ctx.lineTo(coilAreaStartX + coilRadiusX, blockY);
    ctx.stroke();

    // Draw main chrome metallic spiral coils
    // Outer shadow glow layer for deep visual volume
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    const steps = numCoils * 35;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * numCoils * Math.PI * 2;
      const baseCx = coilAreaStartX + (i / steps) * (coilAreaEndX - coilAreaStartX);
      const cx = baseCx + Math.cos(t) * coilRadiusX;
      const cy = blockY + Math.sin(t) * coilRadiusY;
      if (i === 0) ctx.moveTo(cx, cy + 2);
      else ctx.lineTo(cx, cy + 2);
    }
    ctx.stroke();

    // Primary reflective silver wire stroke
    ctx.strokeStyle = '#e2e8f0'; 
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * numCoils * Math.PI * 2;
      const baseCx = coilAreaStartX + (i / steps) * (coilAreaEndX - coilAreaStartX);
      const cx = baseCx + Math.cos(t) * coilRadiusX;
      const cy = blockY + Math.sin(t) * coilRadiusY;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Inner bright specular highlight core along top edges of coils
    ctx.strokeStyle = '#ffffff'; 
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * numCoils * Math.PI * 2;
      // Only highlight top ridge of the wire coil where sin(t) is negative
      const baseCx = coilAreaStartX + (i / steps) * (coilAreaEndX - coilAreaStartX);
      const cx = baseCx + Math.cos(t) * coilRadiusX;
      const cy = blockY + Math.sin(t) * coilRadiusY;
      if (i === 0) ctx.moveTo(cx, cy - 0.5);
      else ctx.lineTo(cx, cy - 0.5);
    }
    ctx.stroke();

    // Draw short straight connection rod attaching to block mass
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const endT = numCoils * Math.PI * 2;
    const finalCx = coilAreaEndX + Math.cos(endT) * coilRadiusX;
    ctx.moveTo(finalCx, blockY);
    ctx.lineTo(springEndX, blockY);
    ctx.stroke();

    // Draw block Outer Glow Aura
    ctx.fillStyle = 'rgba(245, 158, 11, 0.15)'; // amber-500
    ctx.fillRect(
      blockX - blockSize / 2 - 8,
      blockY - blockSize / 2 - 8,
      blockSize + 16,
      blockSize + 16
    );

    // Draw Core solid Block Mass piece
    ctx.fillStyle = '#f59e0b'; // amber-500
    ctx.fillRect(blockX - blockSize / 2, blockY - blockSize / 2, blockSize, blockSize);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(blockX - blockSize / 2, blockY - blockSize / 2, blockSize, blockSize);

    // Mass indicator print on block
    ctx.fillStyle = '#0f172a'; // slate-900
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${mass}kg`, blockX, blockY);

    // Draw Velocity Vector line overlay showing movement trend
    if (Math.abs(velocity) > 0.05) {
      const vArrowMag = velocity * 12;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#38bdf8'; // sky-400
      ctx.beginPath();
      ctx.moveTo(blockX, blockY - blockSize / 2 - 10);
      ctx.lineTo(blockX + vArrowMag, blockY - blockSize / 2 - 10);
      ctx.stroke();

      // Tip circle
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(blockX + vArrowMag, blockY - blockSize / 2 - 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Telemetry text overlay
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`x(t): ${position.toFixed(2)}m`, equilibriumX - 30, blockY + 75);

  }, [position, velocity, mass]);

  // Derived display parameters cards
  const displayMetrics = [
    { label: 'Instantaneous Displacement x(t)', value: position, unit: 'm', color: '#f59e0b' },
    { label: 'Block Speed v(t)', value: velocity, unit: 'm/s', color: '#38bdf8' },
    { label: 'Spring Potential Energy (PE)', value: pe, unit: 'J', color: '#c084fc' },
    { label: 'Total Mechanical Energy', value: totalEnergy, unit: 'J', color: '#34d399' },
  ];

  return (
    <div className="flex flex-col gap-4 w-full h-full animate-fade-in">
      {/* Title Header */}
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Spring-Mass System</h2>
          <p className="text-xs text-slate-400">Visualize Hooke's Law restoring force equations and linear harmonic damping.</p>
        </div>
        <div className="text-xs font-mono bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
          Elapsed Time: <span className="text-amber-400 font-bold">{time.toFixed(2)}s</span>
        </div>
      </div>

      {/* Metrics parameter cards */}
      <MetricsDisplay metrics={displayMetrics} />

      {/* Main visualization grid container */}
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
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
          )}
        </div>

        {/* Right pane control panel setup */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between w-full h-full text-left">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Spring Parameters
            </span>

            <SliderControl
              label="Spring Constant (k)"
              value={springK}
              onChange={setSpringK}
              min={5}
              max={100}
              step={1}
              unit="N/m"
              accentColor="#f59e0b"
            />

            <SliderControl
              label="Block Mass (m)"
              value={mass}
              onChange={setMass}
              min={0.1}
              max={10.0}
              step={0.1}
              unit="kg"
              accentColor="#38bdf8"
            />

            <SliderControl
              label="Initial Extension (x₀)"
              value={initialDisplacement}
              onChange={setInitialDisplacement}
              min={-4.0}
              max={4.0}
              step={0.1}
              unit="m"
              accentColor="#c084fc"
            />

            <SliderControl
              label="Damping Drag (b)"
              value={damping}
              onChange={setDamping}
              min={0.0}
              max={5.0}
              step={0.05}
              unit=""
              accentColor="#34d399"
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

      {/* Real-time timeline charts grid view below */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
        <RealtimeChart
          data={history}
          dataKey="displacement"
          title="Displacement vs Time"
          color="#f59e0b"
          yLabel="m"
        />

        <RealtimeChart
          data={history}
          dataKey="velocity"
          title="Velocity vs Time"
          color="#38bdf8"
          yLabel="m/s"
        />

        <RealtimeChart
          data={history}
          dataKey="ke"
          secondaryKey="pe"
          title="Energy Profiles (KE: Sky, PE: Purple)"
          color="#38bdf8"
          secondaryColor="#c084fc"
          yLabel="J"
        />
      </div>
    </div>
  );
};
