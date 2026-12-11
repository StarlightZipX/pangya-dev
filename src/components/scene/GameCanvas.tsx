import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { SakuraCourse } from './SakuraCourse';
import { GolferAndCaddy } from './GolferAndCaddy';
import { GolfBallAndPhysics } from './GolfBallAndPhysics';

export const GameCanvas: React.FC = () => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 46, near: 0.1, far: 120, position: [0, 1.5, 1.0] }}
      className="w-full h-full block"
    >
      <color attach="background" args={['#9be2ff']} />
      <fog attach="fog" args={['#cceeff', 22, 55]} />

      <Sky sunPosition={[12, 18, 10]} turbidity={2} rayleigh={0.8} />

      <ambientLight intensity={0.75} color="#fff7f0" />
      <hemisphereLight args={['#aee6ff', '#419c38', 0.65]} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.55}
        color="#fff8e7"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0005}
      />

      <SakuraCourse />
      <GolferAndCaddy />
      <GolfBallAndPhysics />
    </Canvas>
  );
};