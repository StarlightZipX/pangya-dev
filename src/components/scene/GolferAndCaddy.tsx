import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../../store/useGameStore';
import { getTerrainHeight } from '../../game/courseMath';

export const GolferAndCaddy: React.FC = () => {
  const ballPos = useGameStore((s) => s.ballPos);
  const aimAngle = useGameStore((s) => s.aimAngle);
  const phase = useGameStore((s) => s.phase);
  const selectedClub = useGameStore((s) => s.selectedClub);

  const golferRef = useRef<THREE.Group>(null);
  const clubArmRef = useRef<THREE.Group>(null);
  const caddyRef = useRef<THREE.Group>(null);
  const swingAnimRef = useRef(0);

  const golferOffset = useMemo(() => {
    const sideDist = 0.42;
    const lx = Math.cos(aimAngle) * sideDist;
    const lz = -Math.sin(aimAngle) * sideDist;
    return [ballPos[0] + lx, ballPos[1], ballPos[2] + lz] as [number, number, number];
  }, [ballPos, aimAngle]);

  const caddyPos = useMemo(() => {
    const cx = ballPos[0] + 1.55;
    const cz = ballPos[2] - 1.15;
    const cy = getTerrainHeight(cx, cz);
    return [cx, cy, cz] as [number, number, number];
  }, [ballPos]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    if (caddyRef.current) {
      caddyRef.current.position.y = 0.72 + Math.sin(t * 2.6) * 0.08;
      caddyRef.current.rotation.z = Math.sin(t * 1.8) * 0.06;
    }

    if (clubArmRef.current && golferRef.current) {
      if (phase === 'swing_power') {
        swingAnimRef.current = THREE.MathUtils.lerp(swingAnimRef.current, -0.85, delta * 8);
      } else if (phase === 'swing_impact') {
        swingAnimRef.current = THREE.MathUtils.lerp(swingAnimRef.current, -1.05, delta * 10);
      } else if (phase === 'ball_moving') {
        swingAnimRef.current = THREE.MathUtils.lerp(swingAnimRef.current, 1.15, delta * 14);
      } else {
        swingAnimRef.current = THREE.MathUtils.lerp(swingAnimRef.current, Math.sin(t * 2) * 0.03, delta * 6);
      }

      clubArmRef.current.rotation.x = swingAnimRef.current;
      golferRef.current.position.y = Math.sin(t * 2.2) * 0.008;
    }
  });

  const showGolfer = phase !== 'hole_out';

  return (
    <group>
      {showGolfer && (
        <group position={golferOffset} rotation={[0, aimAngle - Math.PI / 2, 0]}>
          <group ref={golferRef}>
            {[-0.085, 0.085].map((zOff, i) => (
              <group key={i} position={[0, 0, zOff]}>
                <mesh position={[0.03, 0.04, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.08, 0.09]} />
                  <meshStandardMaterial color="#4e9af1" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.12, 0]} castShadow>
                  <cylinderGeometry args={[0.042, 0.04, 0.1, 8]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 0.34, 0]} castShadow>
                  <cylinderGeometry args={[0.048, 0.038, 0.36, 8]} />
                  <meshStandardMaterial color="#ffe0c8" />
                </mesh>
              </group>
            ))}

            <mesh position={[0, 0.56, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.145, 0.18, 10]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.7} />
            </mesh>

            <mesh position={[0.04, 0.80, 0]} rotation={[0, 0, -0.22]} castShadow>
              <cylinderGeometry args={[0.11, 0.13, 0.36, 10]} />
              <meshStandardMaterial color="#2aa9c8" roughness={0.6} />
            </mesh>

            <group position={[0.13, 1.07, 0]} rotation={[0, 0, -0.2]}>
              <mesh castShadow>
                <sphereGeometry args={[0.125, 16, 16]} />
                <meshStandardMaterial color="#ffe0c8" roughness={0.65} />
              </mesh>
              <mesh position={[-0.01, 0.03, 0]} castShadow>
                <sphereGeometry args={[0.132, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
                <meshStandardMaterial color="#1d5bd6" roughness={0.45} />
              </mesh>
              <mesh position={[-0.12, -0.08, 0]} rotation={[0, 0, 0.45]} castShadow>
                <coneGeometry args={[0.11, 0.38, 10]} />
                <meshStandardMaterial color="#194ec2" roughness={0.45} />
              </mesh>
            </group>

            <group ref={clubArmRef} position={[0.08, 0.88, 0]}>
              <mesh position={[0.12, -0.18, 0.06]} rotation={[0.18, 0, 0.45]} castShadow>
                <cylinderGeometry args={[0.032, 0.028, 0.36, 8]} />
                <meshStandardMaterial color="#ffe0c8" />
              </mesh>
              <mesh position={[0.12, -0.18, -0.06]} rotation={[-0.18, 0, 0.45]} castShadow>
                <cylinderGeometry args={[0.032, 0.028, 0.36, 8]} />
                <meshStandardMaterial color="#ffe0c8" />
              </mesh>
              <mesh position={[0.26, -0.52, 0]} rotation={[0, 0, 0.25]} castShadow>
                <cylinderGeometry args={[0.012, 0.01, 0.78, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
              </mesh>
              <mesh position={[0.36, -0.87, 0]} castShadow>
                <boxGeometry
                  args={
                    selectedClub === '1W'
                      ? [0.1, 0.07, 0.12]
                      : selectedClub === 'PT'
                      ? [0.05, 0.04, 0.14]
                      : [0.06, 0.05, 0.1]
                  }
                />
                <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
              </mesh>
            </group>
          </group>
        </group>
      )}

      <group position={caddyPos}>
        <group ref={caddyRef} position={[0, 0.72, 0]} rotation={[0.15, -0.35, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.5, 0.26]} />
            <meshStandardMaterial color="#ffd1dc" roughness={0.65} />
          </mesh>
          <mesh position={[-0.08, 0.12, 0.135]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial color="#3b2d2d" />
          </mesh>
          <mesh position={[0.08, 0.12, 0.135]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial color="#3b2d2d" />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.14, 0.08, 0.1]} />
            <meshStandardMaterial color="#593528" />
          </mesh>
        </group>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.24, 16]} />
          <meshBasicMaterial color="#163b14" transparent opacity={0.35} />
        </mesh>
      </group>
    </group>
  );
};