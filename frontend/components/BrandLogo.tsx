'use client';

import Link from 'next/link';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export default function BrandLogo({ size = 'md', showText = true }: BrandLogoProps) {
  const iconSizes = {
    sm: { width: 28, height: 28, scale: 0.8 },
    md: { width: 34, height: 34, scale: 1 },
    lg: { width: 44, height: 44, scale: 1.3 },
  };

  const current = iconSizes[size];

  return (
    <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
      {/* Custom Pixel Mascot Badge */}
      <div
        className="brand-mascot-box"
        style={{
          width: current.width,
          height: current.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--brand-icon-bg, var(--accent-coral))',
          border: 'var(--brand-icon-border, 2px solid var(--border-primary))',
          boxShadow: 'var(--card-shadow)',
          borderRadius: 'var(--card-radius, 4px)',
          flexShrink: 0,
          transition: 'all 0.15s ease',
        }}
      >
        {/* Pixel Mascot SVG */}
        <svg
          width={22 * current.scale}
          height={20 * current.scale}
          viewBox="0 0 11 10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ imageRendering: 'pixelated' }}
        >
          {/* Antenna / Horns */}
          <rect x="1" y="0" width="1" height="2" fill="var(--brand-icon-fg, #191816)" />
          <rect x="9" y="0" width="1" height="2" fill="var(--brand-icon-fg, #191816)" />
          {/* Head & Body */}
          <rect x="2" y="1" width="7" height="6" fill="var(--brand-icon-fg, #191816)" />
          {/* Ears / Side Arms */}
          <rect x="0" y="2" width="2" height="4" fill="var(--brand-icon-fg, #191816)" />
          <rect x="9" y="2" width="2" height="4" fill="var(--brand-icon-fg, #191816)" />
          {/* Belly / Core */}
          <rect x="0" y="5" width="11" height="2" fill="var(--brand-icon-fg, #191816)" />
          {/* Eye Left */}
          <rect x="3" y="3" width="1" height="1" fill="var(--brand-icon-bg, #ea7a76)" />
          {/* Eye Right */}
          <rect x="7" y="3" width="1" height="1" fill="var(--brand-icon-bg, #ea7a76)" />
          {/* Feet */}
          <rect x="2" y="8" width="2" height="2" fill="var(--brand-icon-fg, #191816)" />
          <rect x="7" y="8" width="2" height="2" fill="var(--brand-icon-fg, #191816)" />
        </svg>
      </div>

      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: size === 'sm' ? '0.75rem' : size === 'lg' ? '1.1rem' : '0.9rem',
              fontWeight: 700,
              letterSpacing: 'var(--brand-letter-spacing, 0.5px)',
              color: 'var(--text-primary)',
              lineHeight: 1.1,
            }}
          >
            CloudBid <span style={{ color: 'var(--accent-coral)' }}>Arena</span>
          </span>
        </div>
      )}
    </Link>
  );
}
