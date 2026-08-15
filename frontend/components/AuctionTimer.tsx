'use client';

interface AuctionTimerProps {
  remaining: number; // ms
  total: number; // ms
  isUrgent?: boolean;
  size?: number;
}

export default function AuctionTimer({
  remaining,
  total,
  isUrgent = false,
  size = 130,
}: AuctionTimerProps) {
  const progress = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const seconds = Math.ceil(remaining / 1000);
  const strokeWidth = 8;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - progress * circumference;

  const timerColor = isUrgent
    ? 'var(--accent-red)'
    : remaining > total * 0.5
      ? 'var(--accent-green)'
      : 'var(--accent-gold)';

  return (
    <div
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="var(--border-primary)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress stroke */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={timerColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          style={{
            transition: 'stroke-dashoffset 0.1s linear, stroke 0.2s ease',
          }}
        />
      </svg>

      {/* Center Digital Display */}
      <div
        style={{
          position: 'absolute',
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
            fontWeight: 800,
            color: timerColor,
            lineHeight: 1,
          }}
        >
          {seconds}
        </span>
        <span
          style={{
            fontSize: '0.65rem',
            color: isUrgent ? 'var(--accent-red)' : 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginTop: 4,
          }}
        >
          {isUrgent ? 'GOING!' : 'SECONDS'}
        </span>
      </div>
    </div>
  );
}
