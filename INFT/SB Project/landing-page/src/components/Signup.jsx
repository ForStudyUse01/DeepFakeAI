import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LockKeyhole, Mail } from 'lucide-react';
import AuthScene from './AuthScene.jsx';

export default function Signup({ onBackHome, onSwitchToLogin, apiBaseUrl, dashboardUrl }) {
  const cardRef = useRef();
  const tiltFrameRef = useRef(0);
  const targetTiltRef = useRef({ x: 0, y: 0 });
  const currentTiltRef = useRef({ x: 0, y: 0 });
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [backHovered, setBackHovered] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const animateTilt = () => {
      currentTiltRef.current.x += (targetTiltRef.current.x - currentTiltRef.current.x) * 0.12;
      currentTiltRef.current.y += (targetTiltRef.current.y - currentTiltRef.current.y) * 0.12;

      if (cardRef.current) {
        cardRef.current.style.setProperty('--card-rotate-x', `${currentTiltRef.current.x.toFixed(2)}deg`);
        cardRef.current.style.setProperty('--card-rotate-y', `${currentTiltRef.current.y.toFixed(2)}deg`);
      }

      tiltFrameRef.current = window.requestAnimationFrame(animateTilt);
    };

    tiltFrameRef.current = window.requestAnimationFrame(animateTilt);

    return () => {
      window.cancelAnimationFrame(tiltFrameRef.current);
    };
  }, []);

  const handleChange = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setIsTyping(value.length > 0);
    setError('');
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${apiBaseUrl}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Signup failed');
      }

      localStorage.setItem('smartlife_auth', JSON.stringify(data));
      window.location.href = dashboardUrl;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setIsTyping(false);
    }
  };

  const handleCardMove = (event) => {
    if (!cardRef.current) return;
    const bounds = cardRef.current.getBoundingClientRect();
    const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
    targetTiltRef.current = {
      x: offsetY * -8,
      y: offsetX * 10,
    };
  };

  return (
    <div className="auth-page">
      <div className="bg-gradient" />
      <div className="noise-overlay" />
      <div className="auth-container">
        <div className="auth-layout">
          <div className="auth-copy">
            <button
              type="button"
              className="back-link"
              onClick={onBackHome}
              onMouseEnter={() => setBackHovered(true)}
              onMouseLeave={() => setBackHovered(false)}
            >
              <ArrowLeft size={16} />
              Back to Home
            </button>
            <p className="auth-kicker">Start here</p>
            <h1 className="auth-title">Create your Smart Device Lifecycle AI account.</h1>
            <p className="auth-body">
              Set up your team workspace and start turning diagnostics, repair planning, and impact reporting into one continuous system.
            </p>
            <AuthScene type="cat" lookAway={passwordFocused} sad={backHovered} typing={isTyping} />
          </div>

          <div
            ref={cardRef}
            className="auth-card glass-panel card-3d auth-card-tilt"
            onMouseMove={handleCardMove}
            onMouseLeave={() => {
              targetTiltRef.current = { x: 0, y: 0 };
            }}
          >
            <p className="eyebrow">Signup</p>
            <h2 className="auth-form-title">Create a new workspace</h2>
            <label className="auth-field">
              <span>Email</span>
              <div className="auth-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(event) => handleChange('email', event.target.value)}
                  onBlur={() => setIsTyping(false)}
                />
              </div>
            </label>
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <LockKeyhole size={16} />
                <input
                  type="password"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={(event) => handleChange('password', event.target.value)}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => {
                    setPasswordFocused(false);
                    setIsTyping(false);
                  }}
                />
              </div>
            </label>
            {error ? <p className="auth-error">{error}</p> : null}
            <button type="button" className="auth-submit" disabled={loading} onClick={handleSubmit}>
              {loading ? 'Signing up...' : 'Sign up'}
            </button>
            <button type="button" className="auth-switch" onClick={onSwitchToLogin}>
              Already have an account? Log in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
