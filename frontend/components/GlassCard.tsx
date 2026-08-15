'use client';

import { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hoverable?: boolean;
  glowColor?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export default function GlassCard({ children, className = '', hoverable = true, glowColor, style, onClick }: GlassCardProps) {
  return (
    <div
      className={hoverable ? 'glass-card' : 'glass-card-static'}
      style={{
        padding: '24px',
        ...(glowColor && {
          boxShadow: `0 0 30px ${glowColor}20, 0 8px 32px rgba(0,0,0,0.3)`,
        }),
        ...style,
      }}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
