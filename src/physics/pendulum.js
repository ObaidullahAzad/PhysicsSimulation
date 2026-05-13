/**
 * Pendulum Simulation Physics Equations
 * 
 * Implements Newton's Second Law for rotational motion:
 * Torque = I * alpha
 * - m * g * L * sin(theta) = m * L^2 * alpha
 * 
 * Angular Acceleration (alpha):
 * alpha = -(g / L) * sin(theta) - damping * omega
 * 
 * Semi-implicit Euler Integration per frame dt:
 * omega_new = omega_old + alpha * dt
 * theta_new = theta_old + omega_new * dt
 * 
 * Small-angle approximation Period (T):
 * T = 2 * PI * sqrt(L / g)
 */

export const calculatePendulumPeriod = (length, g) => {
  if (g <= 0 || length <= 0) return 0;
  return 2 * Math.PI * Math.sqrt(length / g);
};

/**
 * Step the pendulum simulation forward by dt seconds
 * @param {number} theta - Current angle in radians
 * @param {number} omega - Current angular velocity in rad/s
 * @param {number} length - Length of the pendulum string in meters
 * @param {number} g - Gravitational acceleration
 * @param {number} damping - Damping coefficient
 * @param {number} dt - Time delta in seconds
 */
export const stepPendulum = (theta, omega, length, g, damping, dt) => {
  if (length <= 0) return { theta, omega, alpha: 0 };

  // Angular acceleration: alpha = -(g/L)*sin(theta) - damping*omega
  const alpha = -(g / length) * Math.sin(theta) - damping * omega;

  // Semi-implicit Euler integration for superior energy conservation properties
  const nextOmega = omega + alpha * dt;
  const nextTheta = theta + nextOmega * dt;

  // Calculate energy metrics (Assuming mass m = 1kg for simplicity)
  // Kinetic Energy: E_k = 0.5 * m * (v)^2 where v = omega * L
  const velocity = nextOmega * length;
  const ke = 0.5 * 1 * Math.pow(velocity, 2);
  
  // Potential Energy: E_p = m * g * h where h = L * (1 - cos(theta))
  const height = length * (1 - Math.cos(nextTheta));
  const pe = 1 * g * height;

  return {
    theta: nextTheta,
    omega: nextOmega,
    alpha,
    ke,
    pe,
    totalEnergy: ke + pe,
  };
};
