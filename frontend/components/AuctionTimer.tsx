'use client';

import { useEffect, useState, useRef } from 'react';

interface AuctionTimerProps {
  remaining: number; // ms
  total: number; // ms
  isUrgent?: boolean;
  size?: number;
}

export default function AuctionTimer({ remaining, total, isUrgent = false, size = 140 }: AuctionTimerProps) {
  const circumference = (size / 2 - 8) * 2 * Math.PI;
  const progress = total > 0 ? remaining / total : 0;
  const dashOffset = circumference * (1 - progress);
  const seconds = Math.ceil(remaining / 1000);

  const strokeColor = isUrgent
    ? '#ff6b6b'
    : remaining > total * 0.5
      ? '#00cec9'
      : '#fdcb6e';

  const bgGlow = isUrgent
    ? 'rgba(255, 107, 107, 0.15)'
    : 'rgba(108, 92, 231, 0.08)';

  return (
    <div
      className={isUrgent ? 'timer-urgent' : ''}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '50%',
        background: bgGlow,
      }}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 8}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={4}
        />
        {/* Progress ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 8}
          fill="none"
          stroke={strokeColor}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 0.1s linear, stroke 0.3s ease',
            filter: `drop-shadow(0 0 8px ${strokeColor}60)`,
          }}
        />
      </svg>
      {/* Timer text */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: size * 0.28,
            fontWeight: 700,
            color: strokeColor,
            lineHeight: 1,
          }}
        >
          {seconds}
        </span>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
          {isUrgent ? 'GOING!' : 'SEC'}
        </span>
      </div>
    </div>
  );
}
