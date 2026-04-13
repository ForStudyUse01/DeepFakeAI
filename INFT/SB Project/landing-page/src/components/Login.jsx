import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LockKeyhole, Mail } from 'lucide-react';
import AuthScene from './AuthScene.jsx';

export default function Login({ onBackHome, onSwitchToSignup, apiBaseUrl, dashboardUrl }) {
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
      const response = await fetch(`${apiBaseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Login failed');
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
            <p className="auth-kicker">Welcome back</p>
            <h1 className="auth-title">Log in to continue your Smart Device Lifecycle AI workflow.</h1>
            <p className="auth-body">
              Access diagnostics history, repair recommendations, and lifecycle impact insights from one intelligent workspace.
            </p>
            <AuthScene type="bear" lookAway={passwordFocused} sad={backHovered} typing={isTyping} />
          </div>

          <div
            ref={cardRef}
            className="auth-card glass-panel card-3d auth-card-tilt"
            onMouseMove={handleCardMove}
            onMouseLeave={() => {
              targetTiltRef.current = { x: 0, y: 0 };
            }}
          >
            <p className="eyebrow">Login</p>
            <h2 className="auth-form-title">Continue to your dashboard</h2>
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
                  placeholder="Enter your password"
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
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <button type="button" className="auth-switch" onClick={onSwitchToSignup}>
              Need an account? Create one
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
