import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CUP_RADIUS,
  HOLE_POS,
  getSurfaceType,
  getTerrainHeight,
  getTerrainNormal,
} from '../../game/courseMath';

function TerrainMesh() {
  const geometry = useMemo(() => {
    const width = 40;
    const depth = 40;
    const segX = 64;
    const segZ = 64;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, 4);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const surface = getSurfaceType(x, z);
      const checker = (Math.floor(x * 1.1) + Math.floor(z * 1.1)) % 2 === 0;
      const stripe = Math.floor(z * 0.6) % 2 === 0;

      if (surface === 'green') {
        color.set(checker ? '#4ad43d' : '#41c735');
      } else if (surface === 'fairway') {
        color.set(stripe ? '#3ab833' : '#33a82c');
      } else if (surface === 'dirt') {
        color.set('#9c7b56');
      } else {
        color.set('#2a8529');
      }

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.88} metalness={0.02} />
    </mesh>
  );
}

function GreenSlopeGrid() {
  const linesGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const minX = -6.5;
    const maxX = 6.5;
    const minZ = -8.5;
    const maxZ = 2.0;
    const step = 0.85;

    for (let x = minX; x <= maxX + 0.01; x += step) {
      for (let z = minZ; z < maxZ; z += 0.65) {
        const z2 = Math.min(maxZ, z + 0.65);
        if (getSurfaceType(x, z) === 'green' || getSurfaceType(x, z2) === 'green') {
          points.push(new THREE.Vector3(x, getTerrainHeight(x, z) + 0.012, z));
          points.push(new THREE.Vector3(x, getTerrainHeight(x, z2) + 0.012, z2));
        }
      }
    }

    for (let z = minZ; z <= maxZ + 0.01; z += step) {
      for (let x = minX; x < maxX; x += 0.65) {
        const x2 = Math.min(maxX, x + 0.65);
        if (getSurfaceType(x, z) === 'green' || getSurfaceType(x2, z) === 'green') {
          points.push(new THREE.Vector3(x, getTerrainHeight(x, z) + 0.012, z));
          points.push(new THREE.Vector3(x2, getTerrainHeight(x2, z) + 0.012, z));
        }
      }
    }

    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  const dotsRef = useRef<THREE.InstancedMesh>(null);
  const dotBases = useMemo(() => {
    const list: { x: number; z: number; nx: number; nz: number }[] = [];
    for (let x = -5.1; x <= 5.1; x += 1.7) {
      for (let z = -7.65; z <= 1.2; z += 1.7) {
        if (getSurfaceType(x, z) === 'green') {
          const n = getTerrainNormal(x, z);
          list.push({ x, z, nx: n.x, nz: n.z });
        }
      }
    }
    return list;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!dotsRef.current) return;
    const t = clock.getElapsedTime();
    dotBases.forEach((d, idx) => {
      const phase = ((t * 0.65 + idx * 0.13) % 1) - 0.5;
      const px = d.x + d.nx * phase * 2.2;
      const pz = d.z + d.nz * phase * 2.2;
      const py = getTerrainHeight(px, pz) + 0.02;
      dummy.position.set(px, py, pz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dotsRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    dotsRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <lineSegments geometry={linesGeometry}>
        <lineBasicMaterial color="#b9ffb0" transparent opacity={0.42} />
      </lineSegments>
      <instancedMesh ref={dotsRef} args={[undefined, undefined, dotBases.length]}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshBasicMaterial color="#eaff6b" transparent opacity={0.85} />
      </instancedMesh>
    </group>
  );
}

function SakuraTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.6, 8]} />
        <meshStandardMaterial color="#5c3d2e" roughness={0.9} />
      </mesh>
      <mesh position={[0.4, 2.2, 0.1]} rotation={[0, 0, -0.5]} castShadow>
        <cylinderGeometry args={[0.08, 0.13, 1.2, 6]} />
        <meshStandardMaterial color="#5c3d2e" roughness={0.9} />
      </mesh>
      <mesh position={[-0.35, 2.1, -0.15]} rotation={[0.2, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 1.1, 6]} />
        <meshStandardMaterial color="#5c3d2e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color="#ffb7d5" roughness={0.75} />
      </mesh>
      <mesh position={[0.95, 2.65, 0.35]} castShadow>
        <icosahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#ff9ec7" roughness={0.75} />
      </mesh>
      <mesh position={[-0.9, 2.6, -0.25]} castShadow>
        <icosahedronGeometry args={[1.0, 1]} />
        <meshStandardMaterial color="#ffcce2" roughness={0.75} />
      </mesh>
      <mesh position={[0.1, 2.8, -0.85]} castShadow>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#ffa6cc" roughness={0.75} />
      </mesh>
    </group>
  );
}

function WoodenCart({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, 0.28, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.12, 0.9]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.68, 0.42]} castShadow>
        <boxGeometry args={[1.5, 0.38, 0.08]} />
        <meshStandardMaterial color="#9c6633" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.68, -0.42]} castShadow>
        <boxGeometry args={[1.5, 0.38, 0.08]} />
        <meshStandardMaterial color="#9c6633" roughness={0.85} />
      </mesh>
      <mesh position={[-0.71, 0.68, 0]} castShadow>
        <boxGeometry args={[0.08, 0.38, 0.9]} />
        <meshStandardMaterial color="#7a4d22" roughness={0.85} />
      </mesh>
      <mesh position={[1.05, 0.42, 0.28]} rotation={[0, 0, -0.15]} castShadow>
        <boxGeometry args={[0.7, 0.07, 0.07]} />
        <meshStandardMaterial color="#6e431c" roughness={0.85} />
      </mesh>
      <mesh position={[1.05, 0.42, -0.28]} rotation={[0, 0, -0.15]} castShadow>
        <boxGeometry args={[0.7, 0.07, 0.07]} />
        <meshStandardMaterial color="#6e431c" roughness={0.85} />
      </mesh>
      {[-0.45, 0.45].map((zOff, i) => (
        <mesh key={i} position={[0.1, 0.32, zOff * 1.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.08, 12]} />
          <meshStandardMaterial color="#593518" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function WoodenFenceRow() {
  const posts = useMemo(() => {
    const arr: number[] = [];
    for (let x = -15; x <= 15; x += 2.2) {
      arr.push(x);
    }
    return arr;
  }, []);

  const fenceZ = -12.5;
  return (
    <group>
      {posts.map((x, idx) => {
        const y = getTerrainHeight(x, fenceZ);
        return (
          <mesh key={idx} position={[x, y + 0.45, fenceZ]} castShadow>
            <boxGeometry args={[0.14, 0.95, 0.14]} />
            <meshStandardMaterial color="#7b5333" roughness={0.9} />
          </mesh>
        );
      })}
      {[0.32, 0.68].map((railY, idx) => (
        <mesh key={idx} position={[0, getTerrainHeight(0, fenceZ) + railY, fenceZ]} castShadow>
          <boxGeometry args={[31, 0.09, 0.08]} />
          <meshStandardMaterial color="#8f623e" roughness={0.88} />
        </mesh>
      ))}
    </group>
  );
}

function SakuraPetals() {
  const count = 36;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const petals = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 26,
        y: 1.5 + Math.random() * 7,
        z: -14 + Math.random() * 24,
        speed: 0.35 + Math.random() * 0.45,
        sway: Math.random() * Math.PI * 2,
      })),
    []
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    petals.forEach((p, i) => {
      const y = ((p.y - t * p.speed) % 7 + 7) % 7 + 0.2;
      const x = p.x + Math.sin(t * 1.2 + p.sway) * 0.6;
      const z = p.z + Math.cos(t * 0.9 + p.sway) * 0.4;
      dummy.position.set(x, y, z);
      dummy.rotation.set(t + p.sway, t * 0.7, p.sway);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[0.09, 0.06]} />
      <meshBasicMaterial color="#ffc2dd" side={THREE.DoubleSide} transparent opacity={0.85} />
    </instancedMesh>
  );
}

function HoleAndBeam() {
  return (
    <group position={[HOLE_POS.x, HOLE_POS.y, HOLE_POS.z]}>
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[CUP_RADIUS, 24]} />
        <meshBasicMaterial color="#141a14" />
      </mesh>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[CUP_RADIUS * 0.88, CUP_RADIUS * 1.05, 24]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 5.0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 10, 16, 1, true]} />
        <meshBasicMaterial
          color="#3cff6e"
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 5.0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 10, 12]} />
        <meshBasicMaterial color="#baffcc" transparent opacity={0.85} depthWrite={false} />
      </mesh>
    </group>
  );
}

export const SakuraCourse: React.FC = () => {
  const sakuraPositions: Array<{ pos: [number, number, number]; scale: number }> = useMemo(
    () => [
      { pos: [-11.5, getTerrainHeight(-11.5, -14), -14], scale: 1.25 },
      { pos: [-6.5, getTerrainHeight(-6.5, -14.8), -14.8], scale: 1.4 },
      { pos: [6.8, getTerrainHeight(6.8, -14.5), -14.5], scale: 1.35 },
      { pos: [12.0, getTerrainHeight(12.0, -13.8), -13.8], scale: 1.2 },
      { pos: [-14.2, getTerrainHeight(-14.2, -5.0), -5.0], scale: 1.1 },
      { pos: [14.5, getTerrainHeight(14.5, -4.5), -4.5], scale: 1.15 },
    ],
    []
  );

  return (
    <group>
      <TerrainMesh />
      <GreenSlopeGrid />
      <WoodenFenceRow />
      <WoodenCart position={[1.4, getTerrainHeight(1.4, -11.1), -11.1]} />
      {sakuraPositions.map((t, idx) => (
        <SakuraTree key={idx} position={t.pos} scale={t.scale} />
      ))}
      <SakuraPetals />
      <HoleAndBeam />
    </group>
  );
};