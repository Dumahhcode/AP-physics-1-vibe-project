/**
 * Physics helpers for ideal vs drag pendulum comparison.
 *
 * Ideal pendulum:
 *   alpha = -(g / L) * sin(theta)
 *
 * Drag pendulum:
 *   Fd = (1/2) * rho * Cd * A * v^2,  v = L * omega
 *   drag torque = -sign(omega) * Fd * L
 *   I (point-mass bob) = m * L^2
 *   alpha_drag = torque / I
 *
 * Simplified:
 *   alpha_drag = -sign(omega) * (1/2 * rho * Cd * A * omega^2) / m
 */

export function crossSectionAreaFromRadius(radius_m) {
  return Math.PI * radius_m * radius_m;
}

/** Height above lowest point: h = L(1 - cos(theta)) */
export function heightAboveLowest(L_m, theta_rad) {
  return L_m * (1 - Math.cos(theta_rad));
}

/** Tangential speed: v = L * omega */
export function tangentialSpeed(L_m, omega_rads) {
  return L_m * omega_rads;
}

/** KE = (1/2) m v^2 */
export function kineticEnergy_J(kg, L_m, omega_rads) {
  const v = tangentialSpeed(L_m, omega_rads);
  return 0.5 * kg * v * v;
}

/** PE = m g h */
export function potentialEnergy_J(kg, g_mps2, L_m, theta_rad) {
  return kg * g_mps2 * heightAboveLowest(L_m, theta_rad);
}

/** E = KE + PE */
export function totalMechanicalEnergy_J(kg, g_mps2, L_m, theta_rad, omega_rads) {
  return (
    kineticEnergy_J(kg, L_m, omega_rads) +
    potentialEnergy_J(kg, g_mps2, L_m, theta_rad)
  );
}

/** Ideal pendulum acceleration. */
export function idealAngularAccel(theta, L_m, g_mps2) {
  return -(g_mps2 / L_m) * Math.sin(theta);
}

/** Quadratic drag angular acceleration (opposes angular velocity). */
export function dragAngularAccel(omega_rads, mass_kg, rho_kgpm3, Cd, area_m2) {
  const sign = Math.sign(omega_rads);
  if (sign === 0) return 0;
  const magnitude =
    (0.5 * rho_kgpm3 * Cd * area_m2 * omega_rads * omega_rads) / mass_kg;
  return -sign * magnitude;
}

/**
 * Euler-Cromer integration step for ideal and drag pendulums.
 * Returns updated state for both runs with same dt.
 */
export function stepPendulumsEulerCromer(state, params, dt) {
  const { thetaIdeal, omegaIdeal, thetaDrag, omegaDrag } = state;
  const { L_m, g_mps2, mass_kg, rho_kgpm3, Cd, area_m2 } = params;

  const alphaIdeal = idealAngularAccel(thetaIdeal, L_m, g_mps2);
  const omegaIdealNew = omegaIdeal + alphaIdeal * dt;
  const thetaIdealNew = thetaIdeal + omegaIdealNew * dt;

  const alphaDrag =
    idealAngularAccel(thetaDrag, L_m, g_mps2) +
    dragAngularAccel(omegaDrag, mass_kg, rho_kgpm3, Cd, area_m2);
  const omegaDragNew = omegaDrag + alphaDrag * dt;
  const thetaDragNew = thetaDrag + omegaDragNew * dt;

  return {
    thetaIdeal: thetaIdealNew,
    omegaIdeal: omegaIdealNew,
    thetaDrag: thetaDragNew,
    omegaDrag: omegaDragNew,
  };
}

/** Wrap theta for compact readouts. */
export function wrapAnglePi(theta) {
  const twoPi = 2 * Math.PI;
  let t = theta % twoPi;
  if (t > Math.PI) t -= twoPi;
  if (t <= -Math.PI) t += twoPi;
  return t;
}
