'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Crown, Medal, Star, TrendingUp, Users } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import { getSocket, initSocket, disconnectSocket } from '@/lib/socket';
import toast from 'react-hot-toast';

const fadeInUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6 } };

const podiumColors = [
  { bg: 'linear-gradient(135deg, #fdcb6e, #e17055)', shadow: 'rgba(253, 203, 110, 0.3)', icon: Crown, label: '1st' },
  { bg: 'linear-gradient(135deg, #dfe6e9, #b2bec3)', shadow: 'rgba(223, 230, 233, 0.3)', icon: Medal, label: '2nd' },
  { bg: 'linear-gradient(135deg, #e17055, #d35400)', shadow: 'rgba(225, 112, 85, 0.3)', icon: Star, label: '3rd' },
];

export default function LeaderboardPage() {
  const [sessionCode, setSessionCode] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);
  
  // Ref to track if we've already auto-loaded
  const hasAutoLoaded = useRef(false);

  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !hasAutoLoaded.current) {
      const params = new URLSearchParams(window.location.search);
      const sessionParam = params.get('session');
      if (sessionParam) {
        hasAutoLoaded.current = true;
        setSessionCode(sessionParam);
        // We can't directly use sessionCode here because state updates are async,
        // so we modify loadLeaderboard to accept an override parameter.
        loadLeaderboard(false, sessionParam);
      }
    }
  }, []);

  const loadLeaderboard = async (isBackgroundUpdate = false, overrideSession?: string) => {
    const codeToUse = overrideSession || sessionCode;
    
    if (!codeToUse) {
      if (!isBackgroundUpdate) toast.error('Enter a session code');
      return;
    }
    if (!isBackgroundUpdate) setIsLoading(true);
    
    try {
      // First try to fetch the live leaderboard
      let data = await api.getLiveLeaderboard(codeToUse).catch(() => null);
      if (data && data.length > 0) {
        setLeaderboard(data);
        setIsLive(true);
        if (!isBackgroundUpdate) connectSocket(codeToUse);
      } else {
        // Fallback to historical
        data = await api.getLeaderboard(codeToUse);
        setLeaderboard(data);
        setIsLive(false);
      }
      
      if (data.length === 0 && !isBackgroundUpdate) {
        toast('No scores recorded yet for this session.', { icon: 'ℹ️' });
      }
    } catch (err: any) {
      if (!isBackgroundUpdate) toast.error(err.message || 'Failed to load leaderboard');
    } finally {
      if (!isBackgroundUpdate) setIsLoading(false);
    }
  };

  const connectSocket = (code: string) => {
    initSocket(code);
    const socket = getSocket();
    if (!socket) return;
    
    // We already emitted joinSession in initSocket, but we'll emit it again here with spectator context if needed
    // However, initSocket already joins the room, so it's fine.
    
    socket.on('itemSold', () => {
      loadLeaderboard(true, code);
    });
    
    socket.on('auctionEnded', () => {
      loadLeaderboard(true, code);
    });
  };

  return (
    <main className="page-container">
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.1 } } }}>
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 16, margin: '0 auto 16px',
              background: 'linear-gradient(135deg, #fdcb6e, #e17055)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 32px rgba(253, 203, 110, 0.3)',
            }}>
              <Trophy size={32} color="white" />
            </div>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
              <span className="gradient-text">Leaderboard</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>See which team built the best architecture</p>
          </motion.div>

          {/* Session Code Input */}
          <motion.div variants={fadeInUp} style={{ maxWidth: 400, margin: '0 auto 40px', display: 'flex', gap: 8 }}>
            <input
              className="input-glass"
              placeholder="Enter session code"
              value={sessionCode}
              onChange={e => setSessionCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && loadLeaderboard(false)}
              style={{ fontFamily: 'var(--font-mono)', textAlign: 'center', letterSpacing: 2 }}
            />
            <button onClick={() => loadLeaderboard(false)} className="btn-primary" style={{ whiteSpace: 'nowrap' }}>
              {isLoading ? '...' : 'View'}
            </button>
          </motion.div>

          {/* Top 3 Podium */}
          {leaderboard.length >= 1 && (
            <motion.div variants={fadeInUp} style={{ display: 'flex', justifyContent: 'center', gap: 20, marginBottom: 40, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {leaderboard.slice(0, 3).map((team, i) => {
                const config = podiumColors[i];
                const Icon = config.icon;
                const heights = [200, 170, 150];

                return (
                  <motion.div
                    key={team.teamId}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.2, type: 'spring', stiffness: 200 }}
                  >
                    <GlassCard hoverable={false} style={{ padding: 24, textAlign: 'center', minWidth: 200, minHeight: heights[i] }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: '50%', margin: '0 auto 12px',
                        background: config.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: `0 4px 20px ${config.shadow}`,
                      }}>
                        <Icon size={24} color="white" />
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                        {config.label} Place
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#e8e8f0', fontFamily: 'var(--font-heading)', marginBottom: 8 }}>
                        {team.teamName}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 700, color: '#fdcb6e' }}>
                        {(team.totalPoints * 100).toFixed(0)}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>points</div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Full Rankings */}
          {leaderboard.length > 0 && (
            <motion.div variants={fadeInUp}>
              <GlassCard hoverable={false}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 16, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={18} color="#a29bfe" /> Full Rankings
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {leaderboard.map((team, i) => (
                    <motion.div
                      key={team.teamId}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="leaderboard-row"
                    >
                      <div className={`rank-badge ${i < 3 ? `rank-${i + 1}` : ''}`} style={i >= 3 ? { background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' } : {}}>
                        {team.rank}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#e8e8f0' }}>{team.teamName}</div>
                        {team.members && team.members.length > 0 && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Users size={12} /> {team.members.join(', ')}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: '#a29bfe' }}>
                          {(team.totalPoints * 100).toFixed(0)} pts
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{team.rounds} round{team.rounds !== 1 ? 's' : ''}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
