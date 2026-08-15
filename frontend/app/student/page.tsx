'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, LogIn, UserPlus, Zap, CheckCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const fadeInUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6 } };

export default function StudentPortal() {
  const router = useRouter();
  const [sessionCode, setSessionCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinedTeam, setJoinedTeam] = useState<any>(null);
  const [sessionInfo, setSessionInfo] = useState<any>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionCode || !teamName) return toast.error('Enter session code and team name');

    setIsJoining(true);
    try {
      // Verify session exists
      const session = await api.getSession(sessionCode);
      setSessionInfo(session);

      // Join/create team
      const memberList = members.split(',').map(m => m.trim()).filter(Boolean);
      const team = await api.joinTeam({ sessionCode, teamName, members: memberList });
      setJoinedTeam(team);
      toast.success(`Welcome, Team ${teamName}! 🎉`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to join session');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <main className="page-container">
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.1 } } }}>
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ marginBottom: 40 }}>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
              <span className="gradient-text">Student</span> Portal
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>Join a session, form your team, and compete in cloud auctions.</p>
          </motion.div>

          {!joinedTeam ? (
            <motion.div variants={fadeInUp} style={{ maxWidth: 520, margin: '0 auto' }}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #00cec9, #55efc4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <LogIn size={22} color="white" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 600, fontFamily: 'var(--font-heading)' }}>Join a Session</h2>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Enter the code from your teacher</p>
                  </div>
                </div>

                <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div>
                    <label className="input-label">Session Code</label>
                    <input
                      className="input-glass"
                      placeholder="e.g. CLOUD2026"
                      value={sessionCode}
                      onChange={e => setSessionCode(e.target.value.toUpperCase())}
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', textAlign: 'center', letterSpacing: 4, padding: '16px' }}
                    />
                  </div>
                  <div>
                    <label className="input-label">Team Name</label>
                    <input className="input-glass" placeholder="e.g. Cloud Champions" value={teamName} onChange={e => setTeamName(e.target.value)} />
                  </div>
                  <div>
                    <label className="input-label">Team Members (comma-separated)</label>
                    <input className="input-glass" placeholder="Alice, Bob, Charlie" value={members} onChange={e => setMembers(e.target.value)} />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={isJoining}
                    style={{ width: '100%', marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    {isJoining ? 'Joining...' : <><UserPlus size={18} /> Join Session</>}
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ maxWidth: 600, margin: '0 auto' }}
            >
              <GlassCard glowColor="rgba(0, 206, 201, 0.2)">
                <div style={{ textAlign: 'center' }}>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, delay: 0.2 }}
                    style={{
                      width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
                      background: 'linear-gradient(135deg, #00cec9, #55efc4)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: '0 8px 32px rgba(0, 206, 201, 0.3)',
                    }}
                  >
                    <CheckCircle size={40} color="white" />
                  </motion.div>

                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-heading)', marginBottom: 8 }}>
                    You&apos;re In! 🎉
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                    Welcome to session <strong style={{ color: '#e8e8f0', fontFamily: 'var(--font-mono)' }}>{sessionCode}</strong>
                  </p>

                  {/* Team Info */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
                    <div className="stat-card">
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Team</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#e8e8f0', marginTop: 4 }}>{joinedTeam.name}</div>
                    </div>
                    <div className="stat-card">
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Cloud Credits</div>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#00cec9', fontFamily: 'var(--font-mono)', marginTop: 4 }}>
                        <Zap size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> {joinedTeam.currentCC} CC
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn-primary"
                    onClick={() => router.push(`/auction?session=${sessionCode}&teamId=${joinedTeam.id}&teamName=${encodeURIComponent(joinedTeam.name)}&cc=${joinedTeam.currentCC}`)}
                    style={{ width: '100%', padding: '14px 28px', fontSize: '1rem' }}
                  >
                    Enter Auction Arena →
                  </button>
                </div>
              </GlassCard>
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}