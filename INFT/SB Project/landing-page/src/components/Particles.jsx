import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 180;

export default function Particles({ scrollProgress, pointer, color }) {
  const pointsRef = useRef();

  const { positions, speeds } = useMemo(() => {
    const positionsArray = new Float32Array(PARTICLE_COUNT * 3);
    const speedsArray = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const stride = i * 3;
      positionsArray[stride] = (Math.random() - 0.5) * 14;
      positionsArray[stride + 1] = (Math.random() - 0.5) * 10;
      positionsArray[stride + 2] = (Math.random() - 0.5) * 12;
      speedsArray[i] = 0.2 + Math.random() * 0.45;
    }

    return { positions: positionsArray, speeds: speedsArray };
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;

    const array = pointsRef.current.geometry.attributes.position.array;

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const stride = i * 3;
      array[stride + 1] += speeds[i] * delta * 0.18;
      array[stride] += Math.sin(state.clock.elapsedTime * 0.18 + i) * delta * 0.025;

      if (array[stride + 1] > 5.8) {
        array[stride + 1] = -5.8;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
    pointsRef.current.position.x = THREE.MathUtils.damp(pointsRef.current.position.x, pointer.x * 0.45, 3, delta);
    pointsRef.current.position.y = THREE.MathUtils.damp(pointsRef.current.position.y, pointer.y * 0.3 - scrollProgress * 0.4, 3, delta);
    pointsRef.current.rotation.y += delta * 0.03;
    pointsRef.current.material.color.copy(color);
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#8b7cff" size={0.07} sizeAttenuation transparent opacity={0.8} depthWrite={false} />
    </points>
  );
}
