import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowRight, Cpu, Leaf, LogIn, Radar, ShieldCheck, Sparkles, Upload, UserPlus, Wrench } from 'lucide-react';
import Features from './Features.jsx';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = [
  {
    id: 'home',
    eyebrow: 'Lifecycle Intelligence',
    title: 'See the full story of a device before you touch the hardware.',
    body:
      'SmartLife AI turns repair, valuation, and sustainability data into a cinematic intelligence layer built for modern device recovery teams.',
    accent: '#af86ff',
  },
  {
    id: 'problem',
    eyebrow: 'Problem',
    title: 'Fragmented diagnostics create waste, delay, and lost resale value.',
    body:
      'Scattered repair notes and static checklists bury the moments that matter. Your team needs a system that surfaces risk before margin disappears.',
    accent: '#ff6f87',
  },
  {
    id: 'diagnostics',
    eyebrow: 'AI Scan',
    title: 'An active scan reveals damage signatures, recovery options, and priority actions.',
    body:
      'As the device is inspected, the platform layers contextual repair pathways, triage confidence, and decision-ready insight in one pass.',
    accent: '#59c5ff',
  },
  {
    id: 'repair',
    eyebrow: 'Feature Stack',
    title: 'Every workflow snaps into one responsive operational surface.',
    body:
      'From physical grading to repair playbooks and resale timing, every module stays synchronized so your team can move with confidence.',
    accent: '#7ef7f0',
  },
  {
    id: 'impact',
    eyebrow: 'Impact',
    title: 'Better repair decisions compound into margin, trust, and measurable eco impact.',
    body:
      'Each recovered device protects recoverable metals, lowers emissions, and gives operators a transparent way to prove the value of extending product life.',
    accent: '#62f0a2',
  },
];

const FEATURE_ITEMS = [
  {
    icon: <ShieldCheck size={28} color="#7da9ff" />,
    title: 'Condition Intelligence',
    desc: 'See probable damage zones, severity signals, and confidence-weighted grading without leaving the story flow.',
  },
  {
    icon: <Wrench size={28} color="#ff8a88" />,
    title: 'Repair Pathways',
    desc: 'Prioritize the next best repair action with guided procedures, parts context, and time-aware recommendations.',
  },
  {
    icon: <Radar size={28} color="#7af9f0" />,
    title: 'Market Timing',
    desc: 'Compare repair cost against recovery value with a sharper view of resale timing and margin protection.',
  },
  {
    icon: <Leaf size={28} color="#78f0a5" />,
    title: 'Impact Ledger',
    desc: 'Quantify emissions avoided and material recovery gains to connect operations directly to sustainability outcomes.',
  },
];

export default function OverlayUI({
  apiBaseUrl,
  onNavigateLogin,
  onNavigateSignup,
  onLaunchPlatform,
}) {
  const debugMarkers = import.meta.env.DEV;
  const sectionRefs = useRef([]);
  const featureRefs = useRef([]);
  const activeRef = useRef('home');
  const [activeId, setActiveId] = useState('home');
  const [scanFile, setScanFile] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');

  const navItems = useMemo(
    () => [
      { label: 'Home', id: 'home' },
      { label: 'Diagnostics', id: 'diagnostics' },
      { label: 'Repair', id: 'repair' },
      { label: 'Impact', id: 'impact' },
    ],
    [],
  );

  useEffect(() => {
    const triggers = [];

    sectionRefs.current.forEach((section, index) => {
      if (!section) return;

      const revealTargets = section.querySelectorAll('.eyebrow-wrap, .headline, .section-body, .hero-actions, .feature-stack, .impact-panel, .scan-demo-card');

      gsap.set(revealTargets, {
        opacity: 0,
        y: 50,
        rotateY: -8,
        z: -80,
        scale: 0.96,
        transformOrigin: 'center center',
      });

      triggers.push(
        gsap.to(revealTargets, {
          opacity: 1,
          y: 0,
          rotateY: 0,
          z: 0,
          scale: 1,
          ease: 'power2.out',
          duration: 0.9,
          stagger: 0.08,
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            end: 'bottom 20%',
            scrub: true,
            markers: debugMarkers,
          },
        }).scrollTrigger,
      );

      triggers.push(
        ScrollTrigger.create({
          trigger: section,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => {
            if (self.isActive && activeRef.current !== SECTIONS[index].id) {
              activeRef.current = SECTIONS[index].id;
              setActiveId(SECTIONS[index].id);
            }
          },
        }),
      );
    });

    featureRefs.current.forEach((card) => {
      if (!card) return;

      gsap.set(card, { opacity: 0, y: 50, rotateY: -10, z: -60, scale: 0.94, transformOrigin: 'center center' });
      triggers.push(
        gsap.to(card, {
          opacity: 1,
          y: 0,
          rotateY: 0,
          z: 0,
          scale: 1,
          ease: 'power2.out',
          duration: 0.85,
          scrollTrigger: {
            trigger: card,
            start: 'top 80%',
            end: 'bottom 20%',
            scrub: true,
            markers: debugMarkers,
          },
        }).scrollTrigger,
      );
    });

    ScrollTrigger.refresh();

    return () => {
      triggers.forEach((trigger) => trigger?.kill());
    };
  }, [debugMarkers]);

  const scrollToSection = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleScan = async () => {
    if (!scanFile) {
      setScanError('Choose an image to run the AI scan demo.');
      return;
    }

    setScanLoading(true);
    setScanError('');

    try {
      const formData = new FormData();
      formData.append('file', scanFile);

      const response = await fetch(`${apiBaseUrl}/scan`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Scan failed');
      }

      setScanResult(data);
    } catch (error) {
      setScanError(error.message);
    } finally {
      setScanLoading(false);
    }
  };

  return (
    <div className="overlay-shell">
      <div className="hero-particles" />

      <header className="top-nav glass-panel nav-shell">
        <button type="button" className="nav-brand nav-brand-button" onClick={() => scrollToSection('home')}>
          <Sparkles size={18} />
          SmartLife AI
        </button>

        <div className="nav-links">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === activeId ? 'nav-link is-active' : 'nav-link'}
              onClick={() => scrollToSection(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button type="button" className="nav-link nav-link--cta" onClick={onNavigateLogin}>
            <LogIn size={14} />
            Login
          </button>
          <button type="button" className="nav-link nav-link--cta" onClick={onNavigateSignup}>
            <UserPlus size={14} />
            Signup
          </button>
        </div>
      </header>

      {SECTIONS.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          ref={(node) => {
            sectionRefs.current[index] = node;
          }}
          className={index === 0 ? 'story-section story-section--hero' : 'story-section'}
          style={{ '--section-accent': section.accent }}
        >
          <div className={index === 0 ? 'section-copy section-copy--hero glass-panel' : 'section-copy glass-panel'}>
            <div className="eyebrow-wrap">
              <span className="eyebrow-dot" />
              <p className="eyebrow">{section.eyebrow}</p>
            </div>
            <h1 className={index === 0 ? 'headline hero-headline' : 'headline'}>{section.title}</h1>
            <p className="section-body">{section.body}</p>

            {index === 0 ? (
              <>
                <div className="hero-floating-cards">
                  <div className="float-card">AI Diagnostics</div>
                  <div className="float-card">Repair Intelligence</div>
                  <div className="float-card">Impact Ledger</div>
                </div>
                <div className="hero-actions">
                  <motion.button whileHover={{ y: -2 }} className="cta-primary" onClick={onLaunchPlatform}>
                    Launch Platform <ArrowRight size={18} />
                  </motion.button>
                  <motion.button whileHover={{ y: -2 }} className="cta-secondary" onClick={() => scrollToSection('diagnostics')}>
                    <Cpu size={18} />
                    Explore Workflow
                  </motion.button>
                </div>
              </>
            ) : null}

            {index === 2 ? (
              <div className="scan-demo-card glass-panel">
                <div className="scan-demo-header">
                  <Upload size={18} />
                  <span>AI Scan Demo</span>
                </div>
                <input
                  className="scan-file-input"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    setScanFile(event.target.files?.[0] ?? null);
                    setScanError('');
                  }}
                />
                <button type="button" className="cta-secondary scan-button" disabled={scanLoading} onClick={handleScan}>
                  {scanLoading ? 'Scanning...' : 'Scan Device'}
                </button>
                {scanError ? <p className="auth-error">{scanError}</p> : null}
                {scanResult ? (
                  <div className="scan-result">
                    <div><strong>Component:</strong> {scanResult.component}</div>
                    <div><strong>Gold:</strong> {scanResult.gold}</div>
                    <div><strong>Value:</strong> Rs {scanResult.value}</div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {index === 3 ? (
              <div className="feature-stack inline-feature-stack">
                <div className="feature-grid">
                  {FEATURE_ITEMS.map((item, itemIndex) => (
                    <div
                      key={item.title}
                      ref={(node) => {
                        featureRefs.current[itemIndex] = node;
                      }}
                    >
                      <Features {...item} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {index === 4 ? (
              <div className="impact-panel inline-impact-panel glass-panel">
                <div className="impact-metrics">
                  <div className="metric-card">
                    <strong>32%</strong>
                    <span>faster triage decisions</span>
                  </div>
                  <div className="metric-card">
                    <strong>18%</strong>
                    <span>higher value recovery</span>
                  </div>
                  <div className="metric-card">
                    <strong>42 kg</strong>
                    <span>CO2e avoided per device batch</span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  );
}
