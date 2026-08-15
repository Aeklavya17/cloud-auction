'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gavel, Sparkles, Trophy, Crown, RefreshCw, Zap, CheckCircle2 } from 'lucide-react';
import { sounds } from '@/lib/audio';

const DEMO_ITEMS = [
  {
    name: 'AWS Lambda',
    provider: 'AWS',
    category: 'Compute',
    description: 'Serverless event-driven compute to handle high-traffic spikes effortlessly.',
    basePrice: 500,
    optimal: true,
  },
  {
    name: 'Amazon Aurora Multi-Region',
    provider: 'AWS',
    category: 'Database',
    description: 'Fully-managed high availability relational database with multi-region read replicas.',
    basePrice: 1200,
    optimal: true,
  },
  {
    name: 'Amazon ElastiCache Redis',
    provider: 'AWS',
    category: 'Caching',
    description: 'Sub-millisecond latency in-memory cache to absorb product catalog query loads.',
    basePrice: 700,
    optimal: true,
  },
];

export default function DemoAuctionSimulator() {
  const [itemIndex, setItemIndex] = useState(0);
  const currentItem = DEMO_ITEMS[itemIndex];

  const [currentPrice, setCurrentPrice] = useState(currentItem.basePrice);
  const [leadingTeam, setLeadingTeam] = useState<string | null>(null);
  const [timer, setTimer] = useState(6);
  const [isRunning, setIsRunning] = useState(false);
  const [isSold, setIsSold] = useState(false);
  const [userWon, setUserWon] = useState(false);
  const [userBidsPlaced, setUserBidsPlaced] = useState(0);
  const [botCountered, setBotCountered] = useState(false);
  const [feed, setFeed] = useState<{ team: string; amount: number; time: string }[]>([]);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reset simulator
  const startDemo = () => {
    setIsRunning(true);
    setIsSold(false);
    setUserWon(false);
    setUserBidsPlaced(0);
    setBotCountered(false);
    setCurrentPrice(currentItem.basePrice);
    setLeadingTeam(null);
    setTimer(6);
    setFeed([]);
    sounds.playBid();
  };

  // Switch item
  const nextItem = () => {
    const nextIdx = (itemIndex + 1) % DEMO_ITEMS.length;
    setItemIndex(nextIdx);
    setIsRunning(false);
    setIsSold(false);
    setUserWon(false);
    setUserBidsPlaced(0);
    setBotCountered(false);
    setTimer(6);
    setCurrentPrice(DEMO_ITEMS[nextIdx].basePrice);
    setLeadingTeam(null);
    setFeed([]);
  };

  // Timer countdown and Bot Bidding logic
  useEffect(() => {
    if (!isRunning || isSold) return;

    intervalRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          setIsRunning(false);
          setIsSold(true);
          if (leadingTeam === 'You (Team Alpha)') {
            setUserWon(true);
            sounds.playVictory();
          } else {
            sounds.playBid();
          }
          return 0;
        }

        // Play tick sound
        sounds.playTick(prev <= 3);

        // Scenario 1: Initial Bot opening bid if user hasn't bid yet
        if (prev === 5 && !leadingTeam) {
          const botBid = currentPrice + 50;
          setCurrentPrice(botBid);
          setLeadingTeam('ServerlessCrew');
          setFeed((f) => [{ team: 'ServerlessCrew', amount: botBid, time: '5s' }, ...f]);
          sounds.playBid();
        }

        // Scenario 2: Bot counter-bids ONLY ONCE if user bid early, allowing user to counter-bid and WIN
        if (prev === 4 && leadingTeam === 'You (Team Alpha)' && userBidsPlaced === 1 && !botCountered) {
          const botBid = currentPrice + 100;
          setCurrentPrice(botBid);
          setLeadingTeam('CloudNinjas');
          setBotCountered(true);
          setFeed((f) => [{ team: 'CloudNinjas', amount: botBid, time: '4s' }, ...f]);
          sounds.playBid();
        }

        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isSold, leadingTeam, currentPrice, userBidsPlaced, botCountered]);

  const handleUserBid = (increment = 100) => {
    if (!isRunning) setIsRunning(true);
    const nextAmount = currentPrice + increment;
    setCurrentPrice(nextAmount);
    setLeadingTeam('You (Team Alpha)');
    setUserBidsPlaced((c) => c + 1);
    setTimer(5); // Reset 5s countdown timer on each bid
    setFeed((f) => [{ team: 'You (Team Alpha)', amount: nextAmount, time: `${timer}s` }, ...f]);
    sounds.playBid();
  };

  return (
    <div
      className="glass-card"
      style={{
        padding: '20px',
        border: '1px solid var(--accent-coral)',
        borderRadius: 'var(--card-radius, 8px)',
        boxShadow: 'var(--card-shadow-lg)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="var(--accent-coral)" />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-coral)', textTransform: 'uppercase' }}>
            Interactive Demo Bidding Floor
          </span>
        </div>
        <button
          onClick={nextItem}
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--card-radius, 4px)',
            color: 'var(--text-secondary)',
            padding: '4px 10px',
            fontSize: '0.75rem',
            fontFamily: 'var(--font-mono)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <RefreshCw size={12} /> Next Item
        </button>
      </div>

      {/* Main Responsive Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
          alignItems: 'center',
        }}
      >
        {/* Left Item Details */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className={`provider-tag provider-${currentItem.provider.toLowerCase()}`}>
              {currentItem.provider}
            </span>
            <span className="badge-category">{currentItem.category}</span>
          </div>

          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
            {currentItem.name}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
            {currentItem.description}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
            <div>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Live Bid</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                {currentPrice} <span style={{ fontSize: '0.8rem' }}>CC</span>
              </div>
            </div>
            {leadingTeam && (
              <div>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Leading</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: leadingTeam.includes('You') ? 'var(--accent-green)' : 'var(--accent-coral)', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>
                  <Crown size={14} /> {leadingTeam}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Auction Controls & Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', width: '100%' }}>
          {/* Circular Countdown Mini */}
          <div
            style={{
              width: 76,
              height: 76,
              borderRadius: '50%',
              border: `3px solid ${timer <= 2 ? 'var(--accent-red)' : 'var(--accent-coral)'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-secondary)',
              boxShadow: timer <= 2 ? '0 0 16px rgba(229, 115, 115, 0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 800, color: timer <= 2 ? 'var(--accent-red)' : 'var(--text-primary)', lineHeight: 1 }}>
              {timer}s
            </span>
            <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {isSold ? 'SOLD' : isRunning ? 'CLOSING' : 'READY'}
            </span>
          </div>

          {/* Quick Bid Action Buttons */}
          {!isSold ? (
            <div style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 300, flexWrap: 'wrap' }}>
              <button
                onClick={() => handleUserBid(100)}
                className="btn-primary"
                style={{ flex: '1 1 130px', minHeight: 42, fontSize: '0.8rem', padding: '8px 12px' }}
              >
                <Gavel size={14} /> BID +100 CC
              </button>
              <button
                onClick={() => handleUserBid(250)}
                className="btn-secondary"
                style={{ flex: '1 1 130px', minHeight: 42, fontSize: '0.8rem', padding: '8px 12px', borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              >
                <Zap size={14} /> POWER +250 CC
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', width: '100%' }}>
              {userWon ? (
                <div style={{ padding: '10px 14px', background: 'rgba(129, 199, 132, 0.15)', border: '1px solid var(--accent-green)', borderRadius: 'var(--card-radius, 6px)', color: 'var(--accent-green)', fontWeight: 800, fontSize: '0.9rem', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} /> YOU WON! (+100 PTS)
                </div>
              ) : (
                <div style={{ padding: '8px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--card-radius, 4px)', color: 'var(--text-muted)', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>
                  Sold to {leadingTeam}
                </div>
              )}
              <button
                onClick={startDemo}
                className="btn-secondary"
                style={{ marginTop: 8, width: '100%', maxWidth: 220, fontSize: '0.75rem', padding: '6px 12px', minHeight: 34 }}
              >
                Replay Demo
              </button>
            </div>
          )}

          {/* Mini Live Feed Log */}
          {feed.length > 0 && (
            <div style={{ width: '100%', maxWidth: 300, maxHeight: 75, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {feed.slice(0, 3).map((f, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    fontFamily: 'var(--font-mono)',
                    padding: '3px 8px',
                    borderRadius: 'var(--card-radius, 3px)',
                    background: f.team.includes('You') ? 'rgba(129, 199, 132, 0.1)' : 'var(--bg-secondary)',
                    color: f.team.includes('You') ? 'var(--accent-green)' : 'var(--text-secondary)',
                  }}
                >
                  <span>{f.team}</span>
                  <span style={{ fontWeight: 700 }}>{f.amount} CC</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
