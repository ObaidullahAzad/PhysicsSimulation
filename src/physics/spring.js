/**
 * Spring-Mass System Physics Equations
 * 
 * Implements Hooke's Law with velocity-dependent linear damping:
 * F_spring = -k * x
 * F_damping = -b * v
 * 
 * Total Restoring Force (F):
 * F = -k * x - b * v + m * g (if oriented vertically with gravity)
 * 
 * Acceleration (a):
 * a = F / m
 * 
 * Semi-implicit Euler Integration per frame dt:
 * v_new = v_old + a * dt
 * x_new = x_old + v_new * dt
 * 
 * Energies:
 * Kinetic Energy: E_k = 0.5 * m * v^2
 * Potential Energy: E_p = 0.5 * k * x^2
 */

/**
 * Step the Spring-Mass simulation forward by dt seconds
 * @param {number} position - Displacement from unstretched equilibrium length (x)
 * @param {number} velocity - Current velocity (v)
 * @param {number} mass - Mass of the block (m)
 * @param {number} springK - Spring constant (k)
 * @param {number} damping - Damping coefficient (b)
 * @param {number} gravity - Optional external gravity scalar
 * @param {number} dt - Time delta in seconds
 */
export const stepSpringMass = (position, velocity, mass, springK, damping, gravity = 0, dt) => {
  const m = mass <= 0 ? 0.001 : mass;

  // Total forces acting on mass
  // Restoring force + Damping drag + gravity pulling down
  const force = -springK * position - damping * velocity + m * gravity;

  const acceleration = force / m;

  // Semi-implicit Euler integration
  const nextVelocity = velocity + acceleration * dt;
  const nextPosition = position + nextVelocity * dt;

  // Calculate kinetic and potential energies
  const ke = 0.5 * m * Math.pow(nextVelocity, 2);
  const pe = 0.5 * springK * Math.pow(nextPosition, 2);

  return {
    position: nextPosition,
    velocity: nextVelocity,
    acceleration,
    ke,
    pe,
    totalEnergy: ke + pe,
  };
};
