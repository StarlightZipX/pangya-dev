import { create } from 'zustand';
import * as THREE from 'three';
import {
  APPROACH_START_POS,
  HOLE_POS,
  PUTT_START_POS,
  getSurfaceType,
} from '../game/courseMath';
import {
  CLUBS,
  type CameraMode,
  type ClubId,
  type GamePhase,
  type ShotResult,
  type SpinOffset,
  type StartMode,
  type WindState,
} from '../game/types';

function angleToHole(from: THREE.Vector3): number {
  return Math.atan2(HOLE_POS.x - from.x, HOLE_POS.z - from.z);
}

interface GameState {
  phase: GamePhase;
  startMode: StartMode;
  ballPos: [number, number, number];
  ballVel: [number, number, number];
  aimAngle: number;
  selectedClub: ClubId;
  spin: SpinOffset;
  wind: WindState;
  stroke: number;
  scorePT: number;
  skillGauge: number;
  skillActive: boolean;
  cameraMode: CameraMode;
  swingPower: number;
  swingImpact: number;
  lastShotResult: ShotResult;
  showInfoModal: boolean;
  isPaused: boolean;
  muted: boolean;

  setAimAngle: (angle: number) => void;
  adjustAimAngle: (delta: number) => void;
  setClub: (club: ClubId) => void;
  setSpin: (spin: SpinOffset) => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleSkill: () => void;
  toggleInfoModal: () => void;
  togglePause: () => void;
  toggleMuted: () => void;

  advanceSwing: () => void;
  setSwingPower: (p: number) => void;
  setSwingImpact: (i: number) => void;
  launchBall: (power: number, impact: number) => void;
  updateBallState: (pos: [number, number, number], vel: [number, number, number]) => void;
  finishBallMove: (pos: [number, number, number]) => void;
  triggerHoleOut: () => void;
  resetHole: (mode?: StartMode) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'aiming',
  startMode: 'putt',
  ballPos: [PUTT_START_POS.x, PUTT_START_POS.y, PUTT_START_POS.z],
  ballVel: [0, 0, 0],
  aimAngle: angleToHole(PUTT_START_POS),
  selectedClub: 'PT',
  spin: { x: 0, y: 0 },
  wind: { speed: 2.4, angle: Math.PI * 0.72 },
  stroke: 1,
  scorePT: 1790,
  skillGauge: 85,
  skillActive: false,
  cameraMode: 'aim',
  swingPower: 0,
  swingImpact: 1,
  lastShotResult: null,
  showInfoModal: false,
  isPaused: false,
  muted: false,

  setAimAngle: (aimAngle) => set({ aimAngle }),
  adjustAimAngle: (delta) => set((s) => ({ aimAngle: s.aimAngle + delta })),
  setClub: (selectedClub) => set({ selectedClub }),
  setSpin: (spin) => set({ spin }),
  setCameraMode: (cameraMode) => set({ cameraMode }),

  toggleSkill: () =>
    set((s) => {
      if (s.phase !== 'aiming') return s;
      if (!s.skillActive && s.skillGauge < 50) return s;
      return { skillActive: !s.skillActive };
    }),

  toggleInfoModal: () => set((s) => ({ showInfoModal: !s.showInfoModal })),
  togglePause: () => set((s) => ({ isPaused: !s.isPaused })),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),

  setSwingPower: (swingPower) => set({ swingPower }),
  setSwingImpact: (swingImpact) => set({ swingImpact }),

  advanceSwing: () => {
    const s = get();
    if (s.isPaused || s.showInfoModal) return;

    if (s.phase === 'aiming') {
      set({
        phase: 'swing_power',
        swingPower: 0,
        swingImpact: 1,
        lastShotResult: null,
      });
    } else if (s.phase === 'swing_power') {
      set({
        phase: 'swing_impact',
        swingImpact: s.swingPower,
      });
    } else if (s.phase === 'swing_impact') {
      s.launchBall(s.swingPower, s.swingImpact);
    }
  },

  launchBall: (power, impact) => {
    const s = get();
    const club = CLUBS[s.selectedClub];
    const effectivePower = Math.max(0.05, power);

    const absImpact = Math.abs(impact);
    const halfZone = club.pangyaZoneWidth / 2;
    const isPangya = absImpact <= halfZone;
    const isGood = !isPangya && absImpact <= halfZone * 2.4;

    const shotResult: ShotResult = isPangya ? 'PANGYA!' : isGood ? 'GOOD' : 'MISS';

    const missError = isPangya ? 0 : impact * 0.24;
    const powerPenalty = isPangya ? (s.skillActive ? 1.15 : 1.0) : isGood ? 0.96 : 0.85;

    const launchAngle = s.aimAngle + missError;
    const dirX = Math.sin(launchAngle);
    const dirZ = Math.cos(launchAngle);

    let speed: number;
    let vy = 0;

    if (club.id === 'PT') {
      const targetDist = club.maxDistance * effectivePower * powerPenalty;
      speed = Math.sqrt(2 * 1.85 * targetDist);
    } else {
      const targetDist = club.maxDistance * effectivePower * powerPenalty;
      const loftRad = THREE.MathUtils.degToRad(club.loftDeg);
      const g = 9.81;
      const totalV = Math.sqrt((targetDist * g) / Math.max(0.25, Math.sin(2 * loftRad)));
      speed = totalV * Math.cos(loftRad);
      vy = totalV * Math.sin(loftRad);
    }

    const vx = dirX * speed;
    const vz = dirZ * speed;

    const bonusPT = isPangya ? 120 : isGood ? 50 : 10;
    const nextGauge = s.skillActive
      ? Math.max(0, s.skillGauge - 50)
      : Math.min(100, s.skillGauge + (isPangya ? 25 : 10));

    set({
      phase: 'ball_moving',
      cameraMode: 'follow',
      ballVel: [vx, vy, vz],
      lastShotResult: shotResult,
      scorePT: Math.min(8000, s.scorePT + bonusPT),
      skillGauge: nextGauge,
      skillActive: false,
    });
  },

  updateBallState: (ballPos, ballVel) => set({ ballPos, ballVel }),

  finishBallMove: (finalPos) => {
    const s = get();
    const posVec = new THREE.Vector3(finalPos[0], finalPos[1], finalPos[2]);
    const surface = getSurfaceType(posVec.x, posVec.z);

    const nextClub: ClubId =
      surface === 'green' ? 'PT' : s.selectedClub === 'PT' ? 'PW' : s.selectedClub;

    set({
      phase: 'aiming',
      cameraMode: 'aim',
      ballPos: finalPos,
      ballVel: [0, 0, 0],
      aimAngle: angleToHole(posVec),
      selectedClub: nextClub,
      stroke: s.stroke + 1,
    });
  },

  triggerHoleOut: () =>
    set((s) => ({
      phase: 'hole_out',
      ballVel: [0, 0, 0],
      ballPos: [HOLE_POS.x, HOLE_POS.y - 0.05, HOLE_POS.z],
      scorePT: Math.min(8000, s.scorePT + 350),
    })),

  resetHole: (mode) => {
    const startMode = mode ?? get().startMode;
    const startPos = startMode === 'putt' ? PUTT_START_POS : APPROACH_START_POS;
    const windSpeed = Number((1.2 + Math.random() * 3.8).toFixed(1));
    const windAngle = Math.random() * Math.PI * 2;

    set({
      phase: 'aiming',
      startMode,
      ballPos: [startPos.x, startPos.y, startPos.z],
      ballVel: [0, 0, 0],
      aimAngle: angleToHole(startPos),
      selectedClub: startMode === 'putt' ? 'PT' : 'PW',
      spin: { x: 0, y: 0 },
      wind: { speed: windSpeed, angle: windAngle },
      stroke: 1,
      cameraMode: 'aim',
      swingPower: 0,
      swingImpact: 1,
      lastShotResult: null,
      skillActive: false,
    });
  },
}));