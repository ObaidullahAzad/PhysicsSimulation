/**
 * 2D Collision Simulation Physics Equations
 * 
 * Implements Conservation of Linear Momentum:
 * m1 * v1_initial + m2 * v2_initial = m1 * v1_final + m2 * v2_final
 * 
 * Relative Velocity along normal vector (n):
 * v_rel = (v1 - v2) . n
 * 
 * Impulse Scalar (j) with Coefficient of Restitution (e):
 * j = -(1 + e) * v_rel / (1/m1 + 1/m2)
 * 
 * Final Velocities:
 * v1_final = v1_initial + (j / m1) * n
 * v2_final = v2_initial - (j / m2) * n
 */

/**
 * Resolves collision between two circles and updates their velocity vectors
 * @param {Object} ball1 - { x, y, vx, vy, radius, mass }
 * @param {Object} ball2 - { x, y, vx, vy, radius, mass }
 * @param {number} restitution - Coefficient of restitution (1 = perfectly elastic, 0 = perfectly inelastic)
 * @returns {boolean} True if a collision occurred and velocities were updated
 */
export const resolveCollision = (ball1, ball2, restitution = 1) => {
  // Vector between centers
  const dx = ball2.x - ball1.x;
  const dy = ball2.y - ball1.y;
  const distSq = dx * dx + dy * dy;
  const minDist = ball1.radius + ball2.radius;

  if (distSq >= minDist * minDist || distSq === 0) {
    return false; // No collision
  }

  const dist = Math.sqrt(distSq);

  // Normal vectors
  const nx = dx / dist;
  const ny = dy / dist;

  // Separate overlapping circles to prevent sticking/sinking
  const overlap = minDist - dist;
  // Weight separation proportionally by mass inverse
  const totalInvMass = (1 / ball1.mass) + (1 / ball2.mass);
  const sep1 = (1 / ball1.mass) / totalInvMass * overlap;
  const sep2 = (1 / ball2.mass) / totalInvMass * overlap;

  ball1.x -= nx * sep1;
  ball1.y -= ny * sep1;
  ball2.x += nx * sep2;
  ball2.y += ny * sep2;

  // Relative velocity
  const rvx = ball1.vx - ball2.vx;
  const rvy = ball1.vy - ball2.vy;

  // Velocity along normal
  const velAlongNormal = rvx * nx + rvy * ny;

  // Do not resolve if velocities are separating
  if (velAlongNormal < 0) {
    // Calculate impulse scalar
    const j = -(1 + restitution) * velAlongNormal / totalInvMass;

    // Apply impulse vectors
    const impulseX = j * nx;
    const impulseY = j * ny;

    ball1.vx += impulseX / ball1.mass;
    ball1.vy += impulseY / ball1.mass;
    ball2.vx -= impulseX / ball2.mass;
    ball2.vy -= impulseY / ball2.mass;

    return true; // Collision fully resolved
  }

  return false;
};

/**
 * Calculate total system momentum and kinetic energy vectors
 */
export const calculateSystemMetrics = (ball1, ball2) => {
  // Momentum vectors: p = m * v
  const p1x = ball1.mass * ball1.vx;
  const p1y = ball1.mass * ball1.vy;
  const p2x = ball2.mass * ball2.vx;
  const p2y = ball2.mass * ball2.vy;

  const totalMomentumX = p1x + p2x;
  const totalMomentumY = p1y + p2y;
  const totalMomentumMagnitude = Math.sqrt(totalMomentumX * totalMomentumX + totalMomentumY * totalMomentumY);

  // Kinetic energy: E_k = 0.5 * m * v^2
  const v1Sq = ball1.vx * ball1.vx + ball1.vy * ball1.vy;
  const v2Sq = ball2.vx * ball2.vx + ball2.vy * ball2.vy;
  const totalKineticEnergy = 0.5 * ball1.mass * v1Sq + 0.5 * ball2.mass * v2Sq;

  return {
    totalMomentumX,
    totalMomentumY,
    totalMomentumMagnitude,
    totalKineticEnergy,
  };
};
