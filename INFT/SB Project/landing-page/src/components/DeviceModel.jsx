import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export default function DeviceModel({ scrollProgress, pointer, motion, colors }) {
  const rigRef = useRef();
  const shellRef = useRef();
  const screenRef = useRef();
  const cameraIslandRef = useRef();
  const scanRef = useRef();
  const detailRefs = useRef([]);

  const detailPositions = useMemo(
    () => [
      [-0.75, 1.95, 0.21],
      [-0.25, 1.95, 0.21],
      [0.25, 1.95, 0.21],
    ],
    [],
  );

  useFrame((state, delta) => {
    if (!rigRef.current || !shellRef.current || !screenRef.current || !scanRef.current || !cameraIslandRef.current) {
      return;
    }

    const motionState = motion.current;
    const time = state.clock.elapsedTime;
    const scrollSpin = scrollProgress * Math.PI * 0.22;
    const floatY = Math.sin(time * 1.2) * 0.09;
    const parallaxX = pointer.y * 0.14;
    const parallaxY = pointer.x * 0.22;
    const pulse = 1 + Math.sin(time * 1.5 + scrollProgress * 6) * 0.012;

    rigRef.current.position.x = THREE.MathUtils.damp(rigRef.current.position.x, motionState.deviceX, 4, delta);
    rigRef.current.position.y = THREE.MathUtils.damp(rigRef.current.position.y, motionState.deviceY + floatY, 4, delta);
    rigRef.current.position.z = THREE.MathUtils.damp(rigRef.current.position.z, motionState.deviceZ, 4, delta);

    rigRef.current.rotation.x = THREE.MathUtils.damp(rigRef.current.rotation.x, motionState.rotateX + parallaxX, 4.5, delta);
    rigRef.current.rotation.y = THREE.MathUtils.damp(rigRef.current.rotation.y, motionState.rotateY + parallaxY + scrollSpin, 4.5, delta);
    rigRef.current.rotation.z = THREE.MathUtils.damp(rigRef.current.rotation.z, motionState.rotateZ + Math.sin(time * 0.7) * 0.025, 4.5, delta);

    const scale = THREE.MathUtils.damp(rigRef.current.scale.x, motionState.scale * pulse, 4.5, delta);
    rigRef.current.scale.setScalar(scale);

    shellRef.current.material.emissive.copy(colors.ambient);
    shellRef.current.material.emissiveIntensity = 0.1;
    screenRef.current.material.color.lerp(colors.key, 0.08);
    screenRef.current.material.emissive.copy(colors.rim);
    screenRef.current.material.emissiveIntensity = 0.8;
    cameraIslandRef.current.material.color.lerp(colors.fill, 0.05);

    scanRef.current.position.y = THREE.MathUtils.lerp(-2.15, 2.15, motionState.scan);
    scanRef.current.material.opacity = THREE.MathUtils.damp(
      scanRef.current.material.opacity,
      scrollProgress > 0.36 && scrollProgress < 0.62 ? 0.38 : 0,
      4,
      delta,
    );
    scanRef.current.material.color.copy(colors.fill);

    detailRefs.current.forEach((detail) => {
      if (!detail) return;
      detail.material.emissive.copy(colors.fill);
      detail.material.color.lerp(colors.rim, 0.06);
    });
  });

  return (
    <Float speed={1.4} rotationIntensity={0.12} floatIntensity={0.2}>
      <group ref={rigRef} position={[0, -0.08, 0]}>
        <RoundedBox ref={shellRef} args={[2.6, 5.2, 0.28]} radius={0.28} smoothness={5}>
          <meshStandardMaterial color="#0a1020" metalness={0.92} roughness={0.18} emissive="#6f57ff" />
        </RoundedBox>

        <RoundedBox args={[2.34, 4.92, 0.08]} position={[0, 0, 0.16]} radius={0.18} smoothness={4}>
          <meshStandardMaterial color="#0f172f" metalness={0.12} roughness={0.22} />
        </RoundedBox>

        <RoundedBox ref={screenRef} args={[2.18, 4.72, 0.04]} position={[0, 0, 0.19]} radius={0.14} smoothness={4}>
          <meshStandardMaterial color="#2844ff" roughness={0.16} metalness={0.1} emissive="#5bc7ff" />
        </RoundedBox>

        <RoundedBox ref={cameraIslandRef} args={[1.1, 1.1, 0.18]} position={[-0.52, 1.88, 0.18]} radius={0.16} smoothness={4}>
          <meshStandardMaterial color="#22304c" metalness={0.6} roughness={0.3} />
        </RoundedBox>

        {detailPositions.map((position, index) => (
          <mesh
            key={position.join('-')}
            ref={(node) => {
              detailRefs.current[index] = node;
            }}
            position={position}
          >
            <cylinderGeometry args={[0.13, 0.13, 0.05, 28]} />
            <meshStandardMaterial color="#1d2944" metalness={0.75} roughness={0.22} emissive="#87f3ff" />
          </mesh>
        ))}

        <mesh position={[0, -2.16, 0.18]}>
          <capsuleGeometry args={[0.09, 0.14, 8, 16]} />
          <meshStandardMaterial color="#dbe5ff" emissive="#ffffff" emissiveIntensity={0.35} />
        </mesh>

        <mesh ref={scanRef} position={[0, 0, 0.22]}>
          <planeGeometry args={[2.12, 0.48]} />
          <meshBasicMaterial color="#8be9ff" transparent opacity={0} blending={THREE.AdditiveBlending} />
        </mesh>

        <mesh position={[0, 0, 0.215]}>
          <planeGeometry args={[2.12, 4.64]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.05} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </Float>
  );
}
