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
  const providerLower = (provider || 'aws').toLowerCase();

  return (
    <div
      className="theme-card"
      style={{
        padding: '16px 18px',
        borderColor: isActive ? 'var(--accent-coral)' : 'var(--border-primary)',
        background: isActive ? 'var(--bg-tertiary)' : 'var(--bg-card)',
        boxShadow: isActive ? 'var(--card-shadow-lg)' : 'var(--card-shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className={`provider-tag provider-${providerLower}`}>
              {provider}
            </span>
            <span className="badge-category">
              {category}
            </span>
            {isTeacher && isOptimal !== undefined && (
              <span
                style={{
                  padding: '2px 8px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  background: isOptimal ? 'rgba(129, 199, 132, 0.15)' : 'rgba(229, 115, 115, 0.15)',
                  color: isOptimal ? 'var(--accent-green)' : 'var(--accent-red)',
                  border: `1px solid ${isOptimal ? 'var(--accent-green)' : 'var(--accent-red)'}`,
                  borderRadius: 'var(--card-radius, 4px)',
                  fontFamily: 'var(--font-mono)',
                  marginLeft: 'auto',
                }}
              >
                {isOptimal ? '★ OPTIMAL' : '⚠ DISTRACTOR'}
              </span>
            )}
          </div>
          
          <h3
            style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-heading)',
              lineHeight: 1.3,
              wordBreak: 'break-word',
            }}
          >
            {name}
          </h3>
          
          <p
            style={{
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
              marginTop: 4,
              lineHeight: 1.4,
              fontFamily: 'var(--font-body)',
            }}
          >
            {description}
          </p>
        </div>

        {/* Price Tag */}
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '1.2rem',
              fontWeight: 700,
              color: currentPrice > basePrice ? 'var(--accent-gold)' : 'var(--accent-coral)',
            }}
          >
            {currentPrice} <span style={{ fontSize: '0.75rem' }}>CC</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {basePrice !== currentPrice ? `base: ${basePrice} CC` : 'base price'}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 10,
          borderTop: '1px solid var(--border-primary)',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-mono)' }}>
          {leadingTeamName ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--accent-green)', fontWeight: 600 }}>
              👑 {leadingTeamName}
            </span>
          ) : (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No bids yet</span>
          )}
          {bidCount > 0 && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              ({bidCount} bid{bidCount !== 1 ? 's' : ''})
            </span>
          )}
        </div>

        <div>
          {status === 'sold' && (
            <span
              style={{
                padding: '4px 10px',
                fontSize: '0.7rem',
                fontWeight: 700,
                background: 'rgba(129, 199, 132, 0.15)',
                color: 'var(--accent-green)',
                border: '1px solid var(--accent-green)',
                borderRadius: 'var(--card-radius, 4px)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              SOLD
            </span>
          )}
          {status === 'active' && onBid && (
            <button onClick={onBid} className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.8rem', minHeight: 34 }}>
              Place Bid
            </button>
          )}
          {status === 'pending' && onBid ? (
            <button onClick={onBid} className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.8rem', minHeight: 34, background: 'var(--azure-blue)', borderColor: 'var(--azure-blue)' }}>
              ▶ Start
            </button>
          ) : status === 'pending' ? (
            <span
              style={{
                padding: '4px 10px',
                fontSize: '0.7rem',
                fontWeight: 600,
                background: 'var(--bg-secondary)',
                color: 'var(--text-muted)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--card-radius, 4px)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              UPCOMING
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
