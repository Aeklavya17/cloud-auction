'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Crown, Medal, Star, TrendingUp, Users, Zap, Sparkles } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import { getSocket, initSocket, disconnectSocket } from '@/lib/socket';
import { sounds } from '@/lib/audio';
import toast from 'react-hot-toast';

const fadeInUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

const podiumColors = [
  { bg: 'var(--accent-gold)', text: '#050805', icon: Crown, label: '1st Place' },
  { bg: '#9aa5c4', text: '#050805', icon: Medal, label: '2nd Place' },
  { bg: 'var(--accent-coral)', text: '#050805', icon: Star, label: '3rd Place' },
];

export default function LeaderboardPage() {
  const [sessionCode, setSessionCode] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentGain, setRecentGain] = useState<{ teamName: string; diff: number } | null>(null);
  const [scorePopups, setScorePopups] = useState<Record<string, number>>({});

  const prevScoresRef = useRef<Record<string, number>>({});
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
      let data = await api.getLiveLeaderboard(codeToUse).catch(() => null);
      if (data && data.length > 0) {
        processNewScores(data);
        setLeaderboard(data);
        if (!isBackgroundUpdate) connectSocket(codeToUse);
      } else {
        data = await api.getLeaderboard(codeToUse);
        processNewScores(data);
        setLeaderboard(data);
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

  const processNewScores = (data: any[]) => {
    const newPopups: Record<string, number> = {};
    let latestGain: { teamName: string; diff: number } | null = null;

    data.forEach((team) => {
      const currentPts = Math.round(team.totalPoints * 100);
      const prevPts = prevScoresRef.current[team.teamId];

      if (prevPts !== undefined && currentPts > prevPts) {
        const diff = currentPts - prevPts;
        newPopups[team.teamId] = diff;
        latestGain = { teamName: team.teamName, diff };
      }

      prevScoresRef.current[team.teamId] = currentPts;
    });

    if (Object.keys(newPopups).length > 0) {
      setScorePopups(newPopups);
      sounds.playScoreGain();
      if (latestGain) setRecentGain(latestGain);

      // Auto-clear popup after 3 seconds
      setTimeout(() => {
        setScorePopups({});
        setRecentGain(null);
      }, 3000);
    }
  };

  const connectSocket = (code: string) => {
    initSocket(code);
    const socket = getSocket();
    if (!socket) return;
    
    socket.on('itemSold', () => {
      loadLeaderboard(true, code);
    });
    
    socket.on('auctionEnded', () => {
      sounds.playVictory();
      loadLeaderboard(true, code);
    });
  };

  return (
    <main className="page-container">
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.1 } } }}>
          
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              width: 56, height: 56, margin: '0 auto 14px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--accent-gold)',
              borderRadius: 'var(--card-radius, 6px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: 'var(--card-shadow)',
            }}>
              <Trophy size={28} color="var(--accent-gold)" />
            </div>
            <h1 className="section-title">
              Arena <span style={{ color: 'var(--accent-gold)' }}>Leaderboard</span>
            </h1>
            <p className="section-subtitle">
              Live standings & architectural efficiency scores across competing teams.
            </p>
          </motion.div>

          {/* Session Code Input */}
          <motion.div variants={fadeInUp} style={{ maxWidth: 440, margin: '0 auto 28px', display: 'flex', gap: 8 }}>
            <input
              className="input-glass"
              placeholder="Enter session code (e.g. CLOUD2026)"
              value={sessionCode}
              onChange={e => setSessionCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && loadLeaderboard(false)}
              style={{ textAlign: 'center', letterSpacing: 2, fontWeight: 700 }}
            />
            <button onClick={() => loadLeaderboard(false)} className="btn-primary" style={{ whiteSpace: 'nowrap' }}>
              {isLoading ? '...' : 'View'}
            </button>
          </motion.div>

          {/* Live Score Gain Chat / Alert Banner */}
          <AnimatePresence>
            {recentGain && (
              <motion.div
                initial={{ opacity: 0, y: -15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -15, scale: 0.95 }}
                style={{
                  maxWidth: 500,
                  margin: '0 auto 24px',
                  padding: '10px 18px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--accent-green)',
                  borderRadius: 'var(--card-radius, 6px)',
                  boxShadow: 'var(--card-shadow-lg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Sparkles size={18} color="var(--accent-green)" />
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  <strong>{recentGain.teamName}</strong> just gained{' '}
                  <span style={{ color: 'var(--accent-green)', fontWeight: 800 }}>+{recentGain.diff} pts</span>!
                </span>
                <Zap size={16} color="var(--accent-gold)" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top 3 Podium */}
          {leaderboard.length >= 1 && (
            <motion.div
              variants={fadeInUp}
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 16,
                marginBottom: 36,
                alignItems: 'flex-end',
                flexWrap: 'wrap',
              }}
            >
              {leaderboard.slice(0, 3).map((team, i) => {
                const config = podiumColors[i];
                const Icon = config.icon;
                const heights = [180, 160, 140];
                const teamDiff = scorePopups[team.teamId];

                return (
                  <motion.div
                    key={team.teamId}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.15 }}
                    style={{ flex: '1 1 200px', maxWidth: 260, position: 'relative' }}
                  >
                    <GlassCard hoverable={false} style={{ padding: 20, textAlign: 'center', minHeight: heights[i], display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', overflow: 'visible' }}>
                      
                      {/* Floating Score Popup for Podium */}
                      <AnimatePresence>
                        {teamDiff && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.6 }}
                            animate={{ opacity: 1, y: -24, scale: 1.15 }}
                            exit={{ opacity: 0, y: -36, scale: 0.8 }}
                            transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                            style={{
                              position: 'absolute',
                              top: 8,
                              right: 12,
                              background: 'var(--accent-green)',
                              color: '#050805',
                              padding: '3px 10px',
                              borderRadius: 'var(--card-radius, 4px)',
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 800,
                              fontSize: '0.85rem',
                              boxShadow: '0 4px 12px rgba(0, 255, 102, 0.4)',
                              zIndex: 10,
                            }}
                          >
                            +{teamDiff} pts
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div
                        style={{
                          width: 40, height: 40, margin: '0 auto 10px',
                          background: config.bg,
                          borderRadius: 'var(--card-radius, 4px)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Icon size={20} color={config.text} />
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', letterSpacing: 1, marginBottom: 4 }}>
                        {config.label}
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', marginBottom: 6 }}>
                        {team.teamName}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-coral)' }}>
                        {(team.totalPoints * 100).toFixed(0)} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>pts</span>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Full Rankings */}
          {leaderboard.length > 0 && (
            <motion.div variants={fadeInUp} style={{ maxWidth: 860, margin: '0 auto' }}>
              <div className="theme-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, borderBottom: '1px solid var(--border-primary)', paddingBottom: 12 }}>
                  <TrendingUp size={18} color="var(--accent-coral)" />
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                    Rankings Table
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {leaderboard.map((team, i) => {
                    const teamDiff = scorePopups[team.teamId];
                    return (
                      <motion.div
                        key={team.teamId}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="leaderboard-row"
                        style={{ position: 'relative' }}
                      >
                        <div className={`rank-badge ${i < 3 ? `rank-${i + 1}` : ''}`}>
                          {team.rank}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{team.teamName}</div>
                          {team.members && team.members.length > 0 && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <Users size={12} /> {team.members.join(', ')}
                            </div>
                          )}
                        </div>

                        {/* Points Display + Animated Pop-up Pill */}
                        <div style={{ textAlign: 'right', flexShrink: 0, position: 'relative' }}>
                          <AnimatePresence>
                            {teamDiff && (
                              <motion.div
                                initial={{ opacity: 0, y: 6, scale: 0.5 }}
                                animate={{ opacity: 1, y: -20, scale: 1.1 }}
                                exit={{ opacity: 0, y: -30, scale: 0.8 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                                style={{
                                  position: 'absolute',
                                  top: -4,
                                  right: 0,
                                  background: 'var(--accent-green)',
                                  color: '#050805',
                                  padding: '2px 8px',
                                  borderRadius: 'var(--card-radius, 4px)',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 800,
                                  fontSize: '0.75rem',
                                  boxShadow: '0 2px 10px rgba(0, 255, 102, 0.4)',
                                  zIndex: 10,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                +{teamDiff} pts
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-coral)' }}>
                            {(team.totalPoints * 100).toFixed(0)} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>pts</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {team.rounds} round{team.rounds !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
