'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gavel, Sparkles, Trophy, Crown, RefreshCw, Zap } from 'lucide-react';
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
  const [timer, setTimer] = useState(8);
  const [isRunning, setIsRunning] = useState(false);
  const [isSold, setIsSold] = useState(false);
  const [userWon, setUserWon] = useState(false);
  const [feed, setFeed] = useState<{ team: string; amount: number; time: string }[]>([]);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reset simulator
  const startDemo = () => {
    setIsRunning(true);
    setIsSold(false);
    setUserWon(false);
    setCurrentPrice(currentItem.basePrice);
    setLeadingTeam(null);
    setTimer(8);
    setFeed([]);
    sounds.playBid();
  };

  // Switch item
  const nextItem = () => {
    setItemIndex((prev) => (prev + 1) % DEMO_ITEMS.length);
    setIsRunning(false);
    setIsSold(false);
    setUserWon(false);
    setTimer(8);
    setCurrentPrice(DEMO_ITEMS[(itemIndex + 1) % DEMO_ITEMS.length].basePrice);
    setLeadingTeam(null);
    setFeed([]);
  };

  // Timer countdown and Bot Bidding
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

        // Simulated competing bot bids at specific seconds
        if (prev === 6 && leadingTeam !== 'ServerlessCrew') {
          const botBid = currentPrice + 100;
          setCurrentPrice(botBid);
          setLeadingTeam('ServerlessCrew');
          setFeed((f) => [{ team: 'ServerlessCrew', amount: botBid, time: '6s' }, ...f]);
          sounds.playBid();
        }

        if (prev === 4 && leadingTeam === 'You (Team Alpha)') {
          const botBid = currentPrice + 150;
          setCurrentPrice(botBid);
          setLeadingTeam('CloudNinjas');
          setFeed((f) => [{ team: 'CloudNinjas', amount: botBid, time: '4s' }, ...f]);
          sounds.playBid();
        }

        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isSold, leadingTeam, currentPrice]);

  const handleUserBid = () => {
    if (!isRunning) startDemo();
    const nextAmount = currentPrice + 100;
    setCurrentPrice(nextAmount);
    setLeadingTeam('You (Team Alpha)');
    setTimer((t) => Math.max(t, 4)); // Bid reset rule (minimum 4s)
    setFeed((f) => [{ team: 'You (Team Alpha)', amount: nextAmount, time: `${timer}s` }, ...f]);
    sounds.playBid();
  };

  return (
    <div
      className="glass-card"
      style={{
        padding: '24px',
        border: '1px solid var(--accent-coral)',
        borderRadius: 'var(--card-radius, 8px)',
        boxShadow: 'var(--card-shadow-lg)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={18} color="var(--accent-coral)" />
          <span style={{ fontSize: '0.85rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-coral)', textTransform: 'uppercase' }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, alignItems: 'center' }}>
        {/* Left Item Details */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <span className={`provider-tag provider-${currentItem.provider.toLowerCase()}`}>
              {currentItem.provider}
            </span>
            <span className="badge-category">{currentItem.category}</span>
          </div>

          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
            {currentItem.name}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
            {currentItem.description}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 14 }}>
            <div>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Live Bid</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                {currentPrice} <span style={{ fontSize: '0.8rem' }}>CC</span>
              </div>
            </div>
            {leadingTeam && (
              <div>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Leading</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: leadingTeam.includes('You') ? 'var(--accent-green)' : 'var(--accent-coral)', fontWeight: 700, fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>
                  <Crown size={14} /> {leadingTeam}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Auction Controls & Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          {/* Circular Countdown Mini */}
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              border: `3px solid ${timer <= 3 ? 'var(--accent-red)' : 'var(--accent-coral)'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-secondary)',
              boxShadow: timer <= 3 ? '0 0 16px rgba(229, 115, 115, 0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 800, color: timer <= 3 ? 'var(--accent-red)' : 'var(--text-primary)', lineHeight: 1 }}>
              {timer}s
            </span>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {isSold ? 'SOLD' : isRunning ? 'TIMER' : 'READY'}
            </span>
          </div>

          {/* Bid Button */}
          {!isSold ? (
            <button
              onClick={handleUserBid}
              className="btn-primary"
              style={{ width: '100%', maxWidth: 240, minHeight: 44, fontSize: '0.85rem' }}
            >
              <Gavel size={16} /> {isRunning ? `BID ${currentPrice + 100} CC` : 'START & BID'}
            </button>
          ) : (
            <div style={{ textAlign: 'center' }}>
              {userWon ? (
                <div style={{ padding: '8px 14px', background: 'rgba(129, 199, 132, 0.15)', border: '1px solid var(--accent-green)', borderRadius: 'var(--card-radius, 4px)', color: 'var(--accent-green)', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>
                  🎉 YOU WON THIS ITEM! (+100 PTS)
                </div>
              ) : (
                <div style={{ padding: '8px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--card-radius, 4px)', color: 'var(--text-muted)', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>
                  Sold to {leadingTeam}
                </div>
              )}
              <button
                onClick={startDemo}
                className="btn-secondary"
                style={{ marginTop: 8, width: '100%', maxWidth: 240, fontSize: '0.75rem', padding: '6px 12px', minHeight: 34 }}
              >
                Replay Demo Auction
              </button>
            </div>
          )}

          {/* Mini Live Feed Log */}
          {feed.length > 0 && (
            <div style={{ width: '100%', maxHeight: 90, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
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
