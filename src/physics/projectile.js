/**
 * Projectile Motion Physics Equations
 * 
 * Equations implemented:
 * Initial Velocity components:
 * v_x = v_0 * cos(theta)
 * v_y = v_0 * sin(theta)
 * 
 * Instantaneous position as a function of time (t):
 * x(t) = v_x * t
 * y(t) = v_y * t - 0.5 * g * t^2
 * 
 * Peak Height (H):
 * H = (v_0 * sin(theta))^2 / (2 * g)
 * 
 * Total Horizontal Range (R):
 * R = (v_0^2 * sin(2 * theta)) / g
 * 
 * Total Time of Flight (T):
 * T = (2 * v_0 * sin(theta)) / g
 */

export const calculateProjectileMetrics = (v0, angleDegrees, g) => {
  // Convert angle from degrees to radians
  const theta = (angleDegrees * Math.PI) / 180;
  
  // Prevent division by zero if gravity is set to 0
  const effectiveG = g === 0 ? 0.0001 : g;

  const sinTheta = Math.sin(theta);
  const cosTheta = Math.cos(theta);

  // Initial velocity components
  const vx = v0 * cosTheta;
  const vy = v0 * sinTheta;

  // Maximum Height
  const maxHeight = Math.pow(v0 * sinTheta, 2) / (2 * effectiveG);

  // Time of Flight
  const timeOfFlight = (2 * v0 * sinTheta) / effectiveG;

  // Horizontal Range
  const range = (Math.pow(v0, 2) * Math.sin(2 * theta)) / effectiveG;

  return {
    vx,
    vy,
    maxHeight,
    timeOfFlight,
    range,
  };
};

/**
 * Generate theoretical trajectory points for complete rendering preview
 * @param {number} v0 - Initial velocity
 * @param {number} angleDegrees - Launch angle
 * @param {number} g - Gravity acceleration
 * @param {number} steps - Number of points to sample
 */
export const generateTrajectoryPoints = (v0, angleDegrees, g, steps = 100) => {
  const metrics = calculateProjectileMetrics(v0, angleDegrees, g);
  const points = [];
  const dt = metrics.timeOfFlight / steps;

  const theta = (angleDegrees * Math.PI) / 180;
  const vx = v0 * Math.cos(theta);
  const vy = v0 * Math.sin(theta);

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const x = vx * t;
    // Standard upward-positive physics coordinate system
    const y = vy * t - 0.5 * g * Math.pow(t, 2);
    points.push({ t, x, y: Math.max(0, y) });
  }

  return points;
};
