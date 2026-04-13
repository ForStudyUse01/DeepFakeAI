import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import Hero3D from './components/Hero3D.jsx';
import OverlayUI from './components/OverlayUI.jsx';
import Login from './components/Login.jsx';
import Signup from './components/Signup.jsx';

const LANDING_PATH = '/';
const LOGIN_PATH = '/login';
const SIGNUP_PATH = '/signup';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';
const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL ?? 'http://localhost:5174';

function normalizePath(pathname) {
  if (pathname === LOGIN_PATH) return LOGIN_PATH;
  if (pathname === SIGNUP_PATH) return SIGNUP_PATH;
  return LANDING_PATH;
}

function navigateTo(path, replace = false) {
  const nextPath = normalizePath(path);
  const method = replace ? 'replaceState' : 'pushState';
  window.history[method]({}, '', nextPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function CursorEffects() {
  const glowRef = useRef();
  const spotlightRef = useRef();

  useEffect(() => {
    const target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, scale: 1 };
    const current = { x: target.x, y: target.y, scale: 1 };
    let frameId = 0;

    const render = () => {
      current.x += (target.x - current.x) * 0.14;
      current.y += (target.y - current.y) * 0.14;
      current.scale += (target.scale - current.scale) * 0.12;

      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) scale(${current.scale})`;
      }

      if (spotlightRef.current) {
        spotlightRef.current.style.background = `radial-gradient(circle at ${current.x}px ${current.y}px, rgba(255,255,255,0.06), transparent 40%)`;
      }

      frameId = window.requestAnimationFrame(render);
    };

    const handleMove = (event) => {
      target.x = event.clientX;
      target.y = event.clientY;
    };

    const handleOver = (event) => {
      if (event.target.closest('button, input, .mascot, .glass-card, .card-3d')) {
        target.scale = 1.35;
      }
    };

    const handleOut = () => {
      target.scale = 1;
    };

    frameId = window.requestAnimationFrame(render);
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mouseover', handleOver);
    window.addEventListener('mouseout', handleOut);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseover', handleOver);
      window.removeEventListener('mouseout', handleOut);
    };
  }, []);

  return (
    <>
      <div ref={spotlightRef} className="spotlight-glow" />
      <div ref={glowRef} className="cursor-glow" />
    </>
  );
}

function LandingPage() {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateScrollProgress = () => {
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, window.scrollY / scrollable);
      setScrollProgress(progress);
      document.documentElement.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress);

    return () => {
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, []);

  return (
    <div className="app-shell">
      <div className="bg-gradient" />
      <div className="noise-overlay" />
      <div className="canvas-shell">
        <Canvas
          className="story-canvas"
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          camera={{ position: [0, 0.15, 7.2], fov: 36 }}
        >
          <color attach="background" args={['#050816']} />
          <Suspense fallback={null}>
            <Hero3D scrollProgress={scrollProgress} />
          </Suspense>
        </Canvas>
      </div>
      <OverlayUI
        apiBaseUrl={API_BASE_URL}
        onNavigateLogin={() => navigateTo(LOGIN_PATH)}
        onNavigateSignup={() => navigateTo(SIGNUP_PATH)}
        onLaunchPlatform={() => {
          window.location.href = DASHBOARD_URL;
        }}
      />
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const commonAuthProps = {
    apiBaseUrl: API_BASE_URL,
    dashboardUrl: DASHBOARD_URL,
  };

  const screen = useMemo(() => {
    if (route === LOGIN_PATH) {
      return <Login {...commonAuthProps} onBackHome={() => navigateTo(LANDING_PATH)} onSwitchToSignup={() => navigateTo(SIGNUP_PATH)} />;
    }

    if (route === SIGNUP_PATH) {
      return <Signup {...commonAuthProps} onBackHome={() => navigateTo(LANDING_PATH)} onSwitchToLogin={() => navigateTo(LOGIN_PATH)} />;
    }

    return <LandingPage />;
  }, [route]);

  return (
    <>
      <CursorEffects />
      {screen}
      <Loader
        containerStyles={{ background: 'rgba(5, 8, 22, 0.92)' }}
        innerStyles={{ background: 'rgba(255, 255, 255, 0.08)' }}
        barStyles={{
          background: 'linear-gradient(90deg, rgba(115, 92, 255, 1), rgba(31, 205, 255, 1))',
        }}
        dataStyles={{ color: 'rgba(239, 244, 255, 0.82)', fontFamily: 'Inter, sans-serif' }}
      />
    </>
  );
}
