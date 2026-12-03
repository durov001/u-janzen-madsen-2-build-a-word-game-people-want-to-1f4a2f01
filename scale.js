// Beam physics: the scale is a spring. The beam is pulled toward the angle the
// weight difference asks for, overshoots a little, and settles — so every placed
// letter makes the scale visibly swing. A level beam (difference zero) flashes.

import { SCALE } from './config.js';

/** The angle the beam wants, in radians: heavier left tips left (negative). */
export function beamTargetAngle(leftWeight, rightWeight) {
  const diff = leftWeight - rightWeight;
  const raw = -diff * SCALE.radiansPerUnit;
  return Math.max(-SCALE.maxRadians, Math.min(SCALE.maxRadians, raw));
}

/**
 * Spring the beam toward its target angle. `sway` is the round-3 wobble (0 in
 * rounds 1–2); `time` is the game's clock, so the sway never jumps between frames.
 */
export function updateBeam(beam, leftWeight, rightWeight, dt, sway, time) {
  const target = beamTargetAngle(leftWeight, rightWeight) + Math.sin(time * 1.7) * sway;
  const stiffness = 42;
  const damping = 7.5;
  const accel = (target - beam.angle) * stiffness - beam.vel * damping;
  beam.vel += accel * dt;
  beam.angle += beam.vel * dt;
}

/** Where a beam end sits on screen, given the beam angle (radians). */
export function beamEnd(pivotX, pivotY, side, angle) {
  const dir = side === 'left' ? -1 : 1;
  const half = SCALE.beamHalf;
  return {
    x: pivotX + dir * Math.cos(angle) * half,
    y: pivotY + dir * Math.sin(angle) * half,
  };
}

/** The beam's current tilt in degrees, for the HUD ("BEAM -12°"). */
export function beamDegrees(beam) {
  return Math.round((beam.angle * 180) / Math.PI);
}
