import React, { useEffect, useMemo, useRef } from 'react';

const MASCOT_MAP = {
  bear: { body: '\u{1F43B}', eyes: 'o o', sadEyes: '; ;', mouth: 'u', sadMouth: '~' },
  cat: { body: '\u{1F431}', eyes: 'o o', sadEyes: '; ;', mouth: 'u', sadMouth: '~' },
};

export default function AuthScene({
  type = 'bear',
  lookAway = false,
  sad = false,
  typing = false,
}) {
  const shellRef = useRef();
  const frameRef = useRef(0);
  const bounceTimerRef = useRef(0);
  const targetTiltRef = useRef({ x: 0, y: 0 });
  const currentTiltRef = useRef({ x: 0, y: 0 });
  const mascot = useMemo(() => MASCOT_MAP[type], [type]);

  useEffect(() => {
    const animate = () => {
      currentTiltRef.current.x += (targetTiltRef.current.x - currentTiltRef.current.x) * 0.14;
      currentTiltRef.current.y += (targetTiltRef.current.y - currentTiltRef.current.y) * 0.14;

      if (shellRef.current) {
        shellRef.current.style.setProperty('--mascot-rotate-x', `${currentTiltRef.current.x.toFixed(2)}deg`);
        shellRef.current.style.setProperty('--mascot-rotate-y', `${currentTiltRef.current.y.toFixed(2)}deg`);
      }

      frameRef.current = window.requestAnimationFrame(animate);
    };

    frameRef.current = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameRef.current);
      window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const handleMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
    targetTiltRef.current = {
      x: offsetY * -10,
      y: offsetX * 12,
    };
  };

  const handleBounce = () => {
    if (!shellRef.current) return;
    shellRef.current.classList.remove('is-bouncing');
    void shellRef.current.offsetWidth;
    shellRef.current.classList.add('is-bouncing');
    window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => {
      shellRef.current?.classList.remove('is-bouncing');
    }, 420);
  };

  const className = [
    'mascot-shell',
    lookAway ? 'is-looking-away' : '',
    sad ? 'is-sad' : '',
    typing ? 'is-typing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={shellRef}
      className={className}
      onMouseMove={handleMove}
      onMouseLeave={() => {
        targetTiltRef.current = { x: 0, y: 0 };
      }}
      onClick={handleBounce}
    >
      <div className="mascot glass-panel" aria-hidden="true">
        <span className="mascot-body">{mascot.body}</span>
        <div className="mascot-face">
          <span className="mascot-eyes">{sad ? mascot.sadEyes : mascot.eyes}</span>
          <span className="mascot-mouth">{sad ? mascot.sadMouth : mascot.mouth}</span>
        </div>
        <div className="mascot-shadow" />
      </div>
    </div>
  );
}
