import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { ProjectileMotion } from './simulations/ProjectileMotion';
import { PendulumSimulation } from './simulations/Pendulum';
import { CollisionSimulation } from './simulations/Collision';
import { SpringMassSimulation } from './simulations/SpringMass';
import { exportToCsv } from './utils/exportCsv';

function App() {
  // Global Application State Management
  const [activeTab, setActiveTab] = useState('projectile');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [slowMoEnabled, setSlowMoEnabled] = useState(false);

  // Live output trajectory historical tracking frames array
  const [currentHistory, setCurrentHistory] = useState([]);

  // Trigger historical payload output CSV generation
  const handleExportCsv = () => {
    if (!currentHistory || currentHistory.length === 0) {
      alert('No recorded frame telemetry available to export. Start a simulation first!');
      return;
    }
    const filename = `${activeTab}_simulation_history.csv`;
    exportToCsv(currentHistory, filename);
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      soundEnabled={soundEnabled}
      onToggleSound={() => setSoundEnabled(!soundEnabled)}
      slowMoEnabled={slowMoEnabled}
      onToggleSlowMo={() => setSlowMoEnabled(!slowMoEnabled)}
      onExportCsv={handleExportCsv}
    >
      {activeTab === 'projectile' && (
        <ProjectileMotion
          soundEnabled={soundEnabled}
          slowMoEnabled={slowMoEnabled}
          onUpdateHistory={setCurrentHistory}
        />
      )}

      {activeTab === 'pendulum' && (
        <PendulumSimulation
          soundEnabled={soundEnabled}
          slowMoEnabled={slowMoEnabled}
          onUpdateHistory={setCurrentHistory}
        />
      )}

      {activeTab === 'collision' && (
        <CollisionSimulation
          soundEnabled={soundEnabled}
          slowMoEnabled={slowMoEnabled}
          onUpdateHistory={setCurrentHistory}
        />
      )}

      {activeTab === 'spring' && (
        <SpringMassSimulation
          soundEnabled={soundEnabled}
          slowMoEnabled={slowMoEnabled}
          onUpdateHistory={setCurrentHistory}
        />
      )}
    </Layout>
  );
}

export default App;
