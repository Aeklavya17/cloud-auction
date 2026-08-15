'use client';

interface ServiceCardProps {
  name: string;
  provider: string;
  category: string;
  description: string;
  currentPrice: number;
  basePrice: number;
  leadingTeamName?: string | null;
  bidCount?: number;
  status?: string;
  isActive?: boolean;
  isOptimal?: boolean;
  isTeacher?: boolean;
  onBid?: () => void;
}

export default function ServiceCard({
  name,
  provider,
  category,
  description,
  currentPrice,
  basePrice,
  leadingTeamName,
  bidCount = 0,
  status = 'pending',
  isActive = false,
  isOptimal,
  isTeacher = false,
  onBid,
}: ServiceCardProps) {
  const providerColors: Record<string, { bg: string; text: string; border: string }> = {
    AWS: { bg: 'rgba(255,153,0,0.12)', text: '#ff9900', border: 'rgba(255,153,0,0.3)' },
    Azure: { bg: 'rgba(0,120,212,0.12)', text: '#0078d4', border: 'rgba(0,120,212,0.3)' },
    GCP: { bg: 'rgba(66,133,244,0.12)', text: '#4285f4', border: 'rgba(66,133,244,0.3)' },
  };

  const prov = providerColors[provider] || providerColors.AWS;

  return (
    <div
      style={{
        background: isActive ? 'rgba(108, 92, 231, 0.08)' : 'rgba(26, 27, 46, 0.5)',
        backdropFilter: 'blur(20px)',
        border: `1px solid ${isActive ? 'rgba(108, 92, 231, 0.3)' : 'rgba(255,255,255,0.06)'}`,
        borderRadius: 16,
        padding: '20px 24px',
        transition: 'all 0.3s ease',
        ...(isActive && {
          boxShadow: '0 0 30px rgba(108, 92, 231, 0.15)',
          animation: 'borderGlow 2s ease-in-out infinite',
        }),
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: '0.7rem',
                fontWeight: 600,
                background: prov.bg,
                color: prov.text,
                border: `1px solid ${prov.border}`,
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {provider}
            </span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: '0.7rem',
                fontWeight: 500,
                background: 'rgba(108, 92, 231, 0.1)',
                color: '#a29bfe',
                border: '1px solid rgba(108, 92, 231, 0.2)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {category}
            </span>
            {isTeacher && isOptimal !== undefined && (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: isOptimal ? 'rgba(0, 206, 201, 0.15)' : 'rgba(255, 107, 107, 0.15)',
                  color: isOptimal ? '#00cec9' : '#ff6b6b',
                  border: `1px solid ${isOptimal ? 'rgba(0, 206, 201, 0.3)' : 'rgba(255, 107, 107, 0.3)'}`,
                  fontFamily: 'var(--font-mono)',
                  marginLeft: 'auto'
                }}
              >
                {isOptimal ? '★ OPTIMAL' : '⚠️ DISTRACTOR'}
              </span>
            )}
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#e8e8f0', fontFamily: 'var(--font-heading)' }}>
            {name}
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#8b8ca7', marginTop: 4, lineHeight: 1.5 }}>
            {description}
          </p>
        </div>

        {/* Price */}
        <div style={{ textAlign: 'right', minWidth: 100 }}>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '1.5rem',
            fontWeight: 700,
            color: currentPrice > basePrice ? '#fdcb6e' : '#00cec9',
          }}>
            {currentPrice}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#5a5b7a', fontFamily: 'var(--font-mono)' }}>
            CC {basePrice !== currentPrice && `(base: ${basePrice})`}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {leadingTeamName ? (
            <span style={{ fontSize: '0.8rem', color: '#00b894' }}>
              👑 {leadingTeamName}
            </span>
          ) : (
            <span style={{ fontSize: '0.8rem', color: '#5a5b7a' }}>No bids yet</span>
          )}
          {bidCount > 0 && (
            <span style={{ fontSize: '0.75rem', color: '#8b8ca7', fontFamily: 'var(--font-mono)' }}>
              {bidCount} bid{bidCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {status === 'sold' && (
          <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600, background: 'rgba(0,184,148,0.15)', color: '#00b894', border: '1px solid rgba(0,184,148,0.3)' }}>
            SOLD
          </span>
        )}
        {status === 'active' && onBid && (
          <button onClick={onBid} className="btn-primary" style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
            Place Bid
          </button>
        )}
        {status === 'pending' && onBid ? (
          <button onClick={onBid} className="btn-primary" style={{ padding: '8px 20px', fontSize: '0.85rem', background: '#0984e3' }}>
            ▶ Start Auction
          </button>
        ) : status === 'pending' ? (
          <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 500, background: 'rgba(255,255,255,0.05)', color: '#8b8ca7' }}>
            UPCOMING
          </span>
        ) : null}
      </div>
    </div>
  );
}
