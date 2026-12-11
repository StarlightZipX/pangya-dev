import * as THREE from 'three';
import type { SurfaceType } from './types';

export const HOLE_POS = new THREE.Vector3(0, 0, -6.04);
export const PUTT_START_POS = new THREE.Vector3(0, 0, -2.0);
export const APPROACH_START_POS = new THREE.Vector3(1.8, 0, 12.5);

export const BALL_RADIUS = 0.045;
export const CUP_RADIUS = 0.24;

export function getTerrainHeight(x: number, z: number): number {
  const slopeToHole = (z + 6.04) * 0.0173;
  const greenBreak =
    0.045 * Math.sin(x * 0.42 + 0.3) * Math.cos(z * 0.28) +
    0.025 * Math.sin(x * 0.2 - z * 0.3);
  const distFromCenter = Math.max(0, Math.hypot(x * 0.75, z - 2) - 10);
  const outerHill = distFromCenter * distFromCenter * 0.008;
  const fairwayMound =
    z > 3 ? 0.28 * Math.sin((z - 3) * 0.22) * Math.exp(-x * x * 0.02) : 0;
  return slopeToHole + greenBreak + outerHill + fairwayMound;
}

HOLE_POS.y = getTerrainHeight(HOLE_POS.x, HOLE_POS.z);
PUTT_START_POS.y = getTerrainHeight(PUTT_START_POS.x, PUTT_START_POS.z);
APPROACH_START_POS.y = getTerrainHeight(APPROACH_START_POS.x, APPROACH_START_POS.z);

export function getTerrainNormal(x: number, z: number): THREE.Vector3 {
  const eps = 0.08;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  if (z <= -9.5 && z >= -12.6 && Math.abs(x) <= 18) return 'dirt';
  if (z < -12.6 || Math.abs(x) > 18 || z > 24) return 'ob';
  const gx = x / 7.8;
  const gz = (z + 3.2) / 6.2;
  if (gx * gx + gz * gz <= 1.0) return 'green';
  if (z >= 1.5 && z <= 19.5 && Math.abs(x) <= 5.8) return 'fairway';
  return 'rough';
}

export function getDistanceToHole(pos: THREE.Vector3): number {
  return Math.hypot(pos.x - HOLE_POS.x, pos.z - HOLE_POS.z);
}

export function getElevationDiff(pos: THREE.Vector3): number {
  return HOLE_POS.y - pos.y;
}