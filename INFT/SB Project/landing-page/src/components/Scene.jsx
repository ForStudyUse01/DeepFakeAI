import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { gsap } from 'gsap';
import * as THREE from 'three';
import DeviceModel from './DeviceModel.jsx';
import Particles from './Particles.jsx';

const SECTION_COLORS = [
  { background: '#060816', ambient: '#8a5cff', key: '#c999ff', rim: '#7d5cff', fill: '#7de3ff', particles: '#b284ff', fog: '#0a0f27' },
  { background: '#12060a', ambient: '#80263f', key: '#ff6a6a', rim: '#bc2e3b', fill: '#ff9d7a', particles: '#ff6b7e', fog: '#16090e' },
  { background: '#03101b', ambient: '#1d7cff', key: '#6dc6ff', rim: '#18c3ff', fill: '#98f5ff', particles: '#4dc3ff', fog: '#061b2a' },
  { background: '#070916', ambient: '#ff57d2', key: '#6afff2', rim: '#b26dff', fill: '#ffffff', particles: '#7efcf5', fog: '#0b0e23' },
  { background: '#06130f', ambient: '#1ecf8d', key: '#7fffbd', rim: '#5dff95', fill: '#d9ffe8', particles: '#5dff95', fog: '#081711' },
];

function dampColor(color, target, lambda, delta) {
  color.r = THREE.MathUtils.damp(color.r, target.r, lambda, delta);
  color.g = THREE.MathUtils.damp(color.g, target.g, lambda, delta);
  color.b = THREE.MathUtils.damp(color.b, target.b, lambda, delta);
}

export default function Scene({ scrollProgress = 0 }) {
  const { viewport, pointer, scene } = useThree();
  const cameraRef = useRef();
  const timelineRef = useRef();
  const ambientRef = useRef();
  const keyRef = useRef();
  const rimRef = useRef();
  const fillRef = useRef();

  const motion = useRef({
    cameraX: 0,
    cameraY: 0.15,
    cameraZ: 7.2,
    lookX: 0,
    lookY: 0,
    lookZ: 0,
    deviceX: 0,
    deviceY: 0,
    deviceZ: 0,
    rotateX: -0.04,
    rotateY: 0.18,
    rotateZ: 0,
    scale: 1,
    scan: 0,
  });

  const currentColors = useMemo(
    () => ({
      ambient: new THREE.Color(SECTION_COLORS[0].ambient),
      key: new THREE.Color(SECTION_COLORS[0].key),
      rim: new THREE.Color(SECTION_COLORS[0].rim),
      fill: new THREE.Color(SECTION_COLORS[0].fill),
      background: new THREE.Color(SECTION_COLORS[0].background),
      fog: new THREE.Color(SECTION_COLORS[0].fog),
      particles: new THREE.Color(SECTION_COLORS[0].particles),
    }),
    [],
  );

  const targetColors = useMemo(
    () => ({
      ambient: new THREE.Color(),
      key: new THREE.Color(),
      rim: new THREE.Color(),
      fill: new THREE.Color(),
      background: new THREE.Color(),
      fog: new THREE.Color(),
      particles: new THREE.Color(),
    }),
    [],
  );
  const fogRef = useRef(new THREE.Fog(SECTION_COLORS[0].fog, 9, 18));

  const isMobile = viewport.width < 6.4;
  const isTablet = viewport.width < 9.5;
  const baseCameraZ = isMobile ? 9.9 : isTablet ? 8.8 : 8.1;
  const baseDeviceX = isMobile ? 0 : 1.15;
  const baseDeviceY = isMobile ? -0.02 : -0.12;
  const baseLookX = isMobile ? 0 : 0.22;
  const orbitX = isMobile ? 0.55 : 1.5;
  const orbitZ = isMobile ? baseCameraZ * 0.95 : baseCameraZ * 0.91;

  useLayoutEffect(() => {
    const target = motion.current;
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' } });

    Object.assign(target, {
      cameraX: 0,
      cameraY: isMobile ? 0.08 : 0.02,
      cameraZ: baseCameraZ,
      lookX: baseLookX,
      lookY: 0,
      lookZ: 0,
      deviceX: baseDeviceX,
      deviceY: baseDeviceY,
      deviceZ: 0,
      rotateX: -0.04,
      rotateY: 0.12,
      rotateZ: 0,
      scale: isMobile ? 0.74 : isTablet ? 0.8 : 0.84,
      scan: 0,
    });

    timeline
      .to(target, { cameraZ: baseCameraZ * 0.9, cameraY: isMobile ? 0.08 : 0.06, lookX: isMobile ? 0 : 0.3, scale: isMobile ? 0.76 : isTablet ? 0.83 : 0.87, rotateY: 0.34, duration: 1 })
      .to(target, { cameraX: isMobile ? -0.15 : -0.6, cameraY: -0.01, cameraZ: baseCameraZ * 0.88, lookX: isMobile ? 0 : 0.08, rotateY: -0.42, rotateX: -0.01, scale: isMobile ? 0.75 : isTablet ? 0.82 : 0.86, duration: 1 }, '>-0.05')
      .to(target, { cameraX: orbitX, cameraY: 0.18, cameraZ: orbitZ, lookX: baseDeviceX * 0.18, rotateY: 0.78, rotateX: -0.12, scale: isMobile ? 0.77 : isTablet ? 0.84 : 0.88, scan: 1, duration: 1 }, '>-0.05')
      .to(target, { cameraX: isMobile ? -0.2 : -0.92, cameraY: 0.82, cameraZ: baseCameraZ * 1.06, lookX: isMobile ? 0 : 0.12, lookY: 0.04, rotateX: -0.22, rotateY: 0.22, rotateZ: 0.06, scale: isMobile ? 0.72 : isTablet ? 0.77 : 0.81, scan: 0.25, duration: 1 }, '>-0.05')
      .to(target, { cameraX: 0, cameraY: isMobile ? 0.07 : 0.02, cameraZ: baseCameraZ * 0.97, lookX: baseLookX, lookY: 0, rotateX: -0.04, rotateY: 0.08, rotateZ: 0, scale: isMobile ? 0.74 : isTablet ? 0.8 : 0.84, scan: 0, duration: 1 }, '>-0.05');

    timelineRef.current = timeline;

    return () => {
      timeline.kill();
    };
  }, [baseCameraZ, baseDeviceX, baseDeviceY, baseLookX, isMobile, isTablet, orbitX, orbitZ]);

  useFrame((state, delta) => {
    if (!cameraRef.current || !timelineRef.current) return;

    const progress = THREE.MathUtils.clamp(scrollProgress, 0, 0.999);
    const sectionIndex = Math.min(SECTION_COLORS.length - 1, Math.floor(progress * SECTION_COLORS.length));
    const section = SECTION_COLORS[sectionIndex];
    const motionState = motion.current;

    timelineRef.current.progress(progress);

    const targetPointerX = pointer.x * 0.35;
    const targetPointerY = pointer.y * 0.22;

    cameraRef.current.position.set(
      motionState.cameraX + targetPointerX * 0.25,
      motionState.cameraY + targetPointerY * 0.15,
      motionState.cameraZ,
    );
    cameraRef.current.lookAt(
      motionState.lookX + targetPointerX * 0.08,
      motionState.lookY + targetPointerY * 0.05,
      motionState.lookZ,
    );

    targetColors.ambient.set(section.ambient);
    targetColors.key.set(section.key);
    targetColors.rim.set(section.rim);
    targetColors.fill.set(section.fill);
    targetColors.background.set(section.background);
    targetColors.fog.set(section.fog);
    targetColors.particles.set(section.particles);

    dampColor(currentColors.ambient, targetColors.ambient, 4, delta);
    dampColor(currentColors.key, targetColors.key, 4, delta);
    dampColor(currentColors.rim, targetColors.rim, 4, delta);
    dampColor(currentColors.fill, targetColors.fill, 4, delta);
    dampColor(currentColors.background, targetColors.background, 2.5, delta);
    dampColor(currentColors.fog, targetColors.fog, 2.5, delta);
    dampColor(currentColors.particles, targetColors.particles, 3, delta);

    if (ambientRef.current) ambientRef.current.color.copy(currentColors.ambient);
    if (keyRef.current) keyRef.current.color.copy(currentColors.key);
    if (rimRef.current) rimRef.current.color.copy(currentColors.rim);
    if (fillRef.current) fillRef.current.color.copy(currentColors.fill);

    scene.background = currentColors.background;
    fogRef.current.color.copy(currentColors.fog);
    scene.fog = fogRef.current;
  });

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 0.15, baseCameraZ]} fov={36} />
      <ambientLight ref={ambientRef} intensity={0.75} />
      <directionalLight ref={keyRef} position={[4, 4, 5]} intensity={2.2} />
      <directionalLight ref={rimRef} position={[-5, 2, -3]} intensity={1.8} />
      <pointLight ref={fillRef} position={[0, -2.5, 3]} intensity={1.8} distance={12} />
      <spotLight position={[0, 7, 2]} intensity={1.15} angle={0.45} penumbra={0.8} color="#ffffff" />
      <Environment preset="night" />
      <ContactShadows
        position={[baseDeviceX, -3.25, 0]}
        opacity={0.42}
        scale={7}
        blur={2.8}
        far={6}
        color="#050816"
      />
      <Particles scrollProgress={scrollProgress} pointer={pointer} color={currentColors.particles} />
      <DeviceModel scrollProgress={scrollProgress} pointer={pointer} motion={motion} colors={currentColors} />
      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={0.45} luminanceSmoothing={0.65} intensity={0.45} mipmapBlur />
        <Vignette eskil={false} offset={0.2} darkness={0.8} />
      </EffectComposer>
    </>
  );
}
