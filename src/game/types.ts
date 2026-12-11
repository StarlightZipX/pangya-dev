export type ClubId = 'PT' | 'PW' | '7I' | '1W';

export interface ClubSpec {
  id: ClubId;
  name: string;
  maxDistance: number; // meters
  loftDeg: number; // launch angle in degrees (0 for putter)
  pangyaZoneWidth: number; // 0..1 fraction of bar
}

export const CLUBS: Record<ClubId, ClubSpec> = {
  PT: {
    id: 'PT',
    name: 'Putter',
    maxDistance: 15,
    loftDeg: 0,
    pangyaZoneWidth: 0.14,
  },
  PW: {
    id: 'PW',
    name: 'Pitching Wedge',
    maxDistance: 35,
    loftDeg: 38,
    pangyaZoneWidth: 0.11,
  },
  '7I': {
    id: '7I',
    name: '7 Iron',
    maxDistance: 55,
    loftDeg: 26,
    pangyaZoneWidth: 0.09,
  },
  '1W': {
    id: '1W',
    name: 'Driver',
    maxDistance: 85,
    loftDeg: 14,
    pangyaZoneWidth: 0.07,
  },
};

export type GamePhase =
  | 'aiming'
  | 'swing_power'
  | 'swing_impact'
  | 'ball_moving'
  | 'hole_out';

export type CameraMode = 'aim' | 'aerial' | 'follow';

export type StartMode = 'putt' | 'approach';

export type SurfaceType = 'green' | 'fairway' | 'rough' | 'dirt' | 'ob';

export type ShotResult = 'PANGYA!' | 'GOOD' | 'MISS' | null;

export interface WindState {
  speed: number; // m/s
  angle: number; // radians in XZ plane (0 = +Z, PI/2 = +X)
}

export interface SpinOffset {
  x: number; // -1 (left curve) to 1 (right curve)
  y: number; // -1 (backspin) to 1 (topspin)
}