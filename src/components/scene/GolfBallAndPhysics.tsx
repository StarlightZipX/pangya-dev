import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import {
  BALL_RADIUS,
  CUP_RADIUS,
  HOLE_POS,
  getSurfaceType,
  getTerrainHeight,
  getTerrainNormal,
} from '../../game/courseMath';
import { sound } from '../../game/sound';
import { CLUBS } from '../../game/types';
import { useGameStore } from '../../store/useGameStore';

export const GolfBallAndPhysics: React.FC = () => {
  const { camera, size } = useThree();
  const ballMeshRef = useRef<THREE.Mesh>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const lookTargetRef = useRef(new THREE.Vector3(HOLE_POS.x, HOLE_POS.y, HOLE_POS.z));
  const projVecRef = useRef(new THREE.Vector3());

  const posRef = useRef(new THREE.Vector3());
  const velRef = useRef(new THREE.Vector3());
  const spinAppliedRef = useRef(false);
  const lastBounceTimeRef = useRef(0);

  const phase = useGameStore((s) => s.phase);
  const ballPos = useGameStore((s) => s.ballPos);
  const aimAngle = useGameStore((s) => s.aimAngle);
  const selectedClub = useGameStore((s) => s.selectedClub);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const wind = useGameStore((s) => s.wind);
  const spin = useGameStore((s) => s.spin);
  const isPaused = useGameStore((s) => s.isPaused);

  const finishBallMove = useGameStore((s) => s.finishBallMove);
  const triggerHoleOut = useGameStore((s) => s.triggerHoleOut);

  React.useEffect(() => {
    const st = useGameStore.getState();
    posRef.current.set(st.ballPos[0], st.ballPos[1], st.ballPos[2]);
    velRef.current.set(st.ballVel[0], st.ballVel[1], st.ballVel[2]);
    if (phase === 'ball_moving') {
      spinAppliedRef.current = false;
    }
  }, [phase, ballPos]);

  const aimPoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    const club = CLUBS[selectedClub];
    const previewDist = selectedClub === 'PT' ? Math.min(8, club.maxDistance * 0.65) : Math.min(18, club.maxDistance * 0.45);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const d = (i / steps) * previewDist;
      const px = ballPos[0] + Math.sin(aimAngle) * d;
      const pz = ballPos[2] + Math.cos(aimAngle) * d;
      const py = getTerrainHeight(px, pz) + 0.025;
      pts.push([px, py, pz]);
    }
    return pts;
  }, [ballPos, aimAngle, selectedClub]);

  useFrame(({ clock }, delta) => {
    if (isPaused) return;
    const dt = Math.min(delta, 0.033);

    if (coneRef.current) {
      coneRef.current.position.y = 0.24 + Math.sin(clock.getElapsedTime() * 4) * 0.03;
    }

    if (phase === 'ball_moving') {
      const pos = posRef.current;
      const vel = velRef.current;
      const subSteps = 4;
      const subDt = dt / subSteps;

      const windX = Math.sin(wind.angle) * wind.speed;
      const windZ = Math.cos(wind.angle) * wind.speed;

      let holed = false;

      for (let step = 0; step < subSteps; step++) {
        const groundY = getTerrainHeight(pos.x, pos.z);
        const onGround = pos.y <= groundY + BALL_RADIUS + 0.008 && vel.y <= 0.15;

        if (!onGround) {
          vel.y -= 9.81 * subDt;
          vel.x *= 1 - 0.14 * subDt;
          vel.z *= 1 - 0.14 * subDt;
          vel.x += windX * 0.35 * subDt;
          vel.z += windZ * 0.35 * subDt;

          const speedXZ = Math.hypot(vel.x, vel.z);
          if (speedXZ > 0.5 && Math.abs(spin.x) > 0.05) {
            const perpX = vel.z / speedXZ;
            const perpZ = -vel.x / speedXZ;
            vel.x += perpX * spin.x * 2.2 * subDt;
            vel.z += perpZ * spin.x * 2.2 * subDt;
          }
        }

        pos.x += vel.x * subDt;
        pos.y += vel.y * subDt;
        pos.z += vel.z * subDt;

        const newGroundY = getTerrainHeight(pos.x, pos.z);
        const surface = getSurfaceType(pos.x, pos.z);

        if (pos.y <= newGroundY + BALL_RADIUS) {
          pos.y = newGroundY + BALL_RADIUS;

          if (vel.y < -0.75) {
            const restitution =
              surface === 'green' ? 0.42 : surface === 'fairway' ? 0.46 : 0.28;
            vel.y = -vel.y * restitution;
            vel.x *= 0.82;
            vel.z *= 0.82;

            if (!spinAppliedRef.current) {
              spinAppliedRef.current = true;
              const hSpeed = Math.hypot(vel.x, vel.z);
              if (hSpeed > 0.1) {
                const factor = 1 + spin.y * 0.25;
                vel.x *= factor;
                vel.z *= factor;
              }
            }

            if (clock.getElapsedTime() - lastBounceTimeRef.current > 0.12) {
              sound.playBounce();
              lastBounceTimeRef.current = clock.getElapsedTime();
            }
          } else {
            vel.y = 0;
            const normal = getTerrainNormal(pos.x, pos.z);
            const slopeAccel = 9.81;
            vel.x += normal.x * slopeAccel * subDt;
            vel.z += normal.z * slopeAccel * subDt;

            const friction =
              surface === 'green'
                ? 1.85
                : surface === 'fairway'
                ? 4.4
                : surface === 'dirt'
                ? 5.2
                : 7.5;

            const hSpeed = Math.hypot(vel.x, vel.z);
            if (hSpeed > 0.001) {
              const decel = Math.min(hSpeed, friction * subDt);
              vel.x -= (vel.x / hSpeed) * decel;
              vel.z -= (vel.z / hSpeed) * decel;
            }
          }
        }

        const distToCup = Math.hypot(pos.x - HOLE_POS.x, pos.z - HOLE_POS.z);
        const hSpeedNow = Math.hypot(vel.x, vel.z);
        if (
          distToCup < CUP_RADIUS &&
          Math.abs(pos.y - (HOLE_POS.y + BALL_RADIUS)) < 0.22 &&
          hSpeedNow < 4.6
        ) {
          holed = true;
          break;
        }

        if (surface === 'ob') {
          pos.x = THREE.MathUtils.clamp(pos.x, -16, 16);
          pos.z = THREE.MathUtils.clamp(pos.z, -11.5, 22);
          pos.y = getTerrainHeight(pos.x, pos.z) + BALL_RADIUS;
          vel.set(0, 0, 0);
        }
      }

      if (ballMeshRef.current) {
        ballMeshRef.current.position.copy(pos);
        ballMeshRef.current.rotation.x += vel.z * dt * 8;
        ballMeshRef.current.rotation.z -= vel.x * dt * 8;
      }

      if (holed) {
        sound.playHoleOut();
        triggerHoleOut();
        return;
      }

      const totalSpeed = vel.length();
      const onGroundNow = pos.y <= getTerrainHeight(pos.x, pos.z) + BALL_RADIUS + 0.015;
      if (onGroundNow && totalSpeed < 0.065) {
        finishBallMove([pos.x, pos.y, pos.z]);
      }
    } else if (ballMeshRef.current) {
      ballMeshRef.current.position.set(ballPos[0], ballPos[1] + BALL_RADIUS, ballPos[2]);
    }

    const targetBall = posRef.current;
    const desiredCamPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (cameraMode === 'aerial') {
      desiredCamPos.set(targetBall.x, targetBall.y + 11.5, targetBall.z + 7.5);
      desiredLook.set(HOLE_POS.x, HOLE_POS.y, HOLE_POS.z);
    } else if (cameraMode === 'follow' && phase === 'ball_moving') {
      const dirX = Math.sin(aimAngle);
      const dirZ = Math.cos(aimAngle);
      desiredCamPos.set(
        targetBall.x - dirX * 3.8,
        targetBall.y + 2.1,
        targetBall.z - dirZ * 3.8
      );
      desiredLook.set(targetBall.x, targetBall.y + 0.25, targetBall.z);
    } else if (phase === 'hole_out') {
      desiredCamPos.set(HOLE_POS.x + 1.8, HOLE_POS.y + 1.5, HOLE_POS.z + 2.6);
      desiredLook.set(HOLE_POS.x, HOLE_POS.y + 0.2, HOLE_POS.z);
    } else {
      const dirX = Math.sin(aimAngle);
      const dirZ = Math.cos(aimAngle);
      desiredCamPos.set(
        targetBall.x - dirX * 3.05,
        targetBall.y + 1.48,
        targetBall.z - dirZ * 3.05
      );
      desiredLook.set(
        targetBall.x + dirX * 3.5,
        targetBall.y + 0.48,
        targetBall.z + dirZ * 3.5
      );
    }

    camera.position.lerp(desiredCamPos, Math.min(1, dt * 5.5));
    lookTargetRef.current.lerp(desiredLook, Math.min(1, dt * 7.0));
    camera.lookAt(lookTargetRef.current);

    const badge = document.getElementById('hole-distance-badge');
    if (badge) {
      projVecRef.current.set(HOLE_POS.x, HOLE_POS.y + 1.85, HOLE_POS.z).project(camera);
      if (projVecRef.current.z < 1) {
        const sx = (projVecRef.current.x * 0.5 + 0.5) * size.width;
        const sy = (-projVecRef.current.y * 0.5 + 0.5) * size.height;
        badge.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
        badge.style.opacity = '1';
      } else {
        badge.style.opacity = '0';
      }
    }
  });

  return (
    <group>
      <mesh ref={ballMeshRef} castShadow position={[ballPos[0], ballPos[1] + BALL_RADIUS, ballPos[2]]}>
        <sphereGeometry args={[BALL_RADIUS, 20, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} />
      </mesh>

      {phase === 'aiming' && (
        <mesh
          ref={coneRef}
          position={[ballPos[0], ballPos[1] + 0.24, ballPos[2]]}
          rotation={[Math.PI, 0, 0]}
        >
          <coneGeometry args={[0.055, 0.22, 12]} />
          <meshBasicMaterial color="#ffe047" transparent opacity={0.9} />
        </mesh>
      )}

      {(phase === 'aiming' || phase === 'swing_power' || phase === 'swing_impact') && (
        <Line
          points={aimPoints}
          color="#ffffff"
          lineWidth={2}
          dashed
          dashSize={0.18}
          gapSize={0.12}
          transparent
          opacity={0.75}
        />
      )}
    </group>
  );
};