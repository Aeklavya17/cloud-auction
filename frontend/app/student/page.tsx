'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, LogIn, UserPlus, Zap, CheckCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import { teamCredentialKey } from '@/lib/socket';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const fadeInUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

export default function StudentPortal() {
  const router = useRouter();
  const [sessionCode, setSessionCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinedTeam, setJoinedTeam] = useState<any>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionCode || !teamName) return toast.error('Enter session code and team name');

    setIsJoining(true);
    try {
      const memberList = members.split(',').map(m => m.trim()).filter(Boolean);
      const code = sessionCode.trim();
      const name = teamName.trim();
      const registrationKey = `cloudbid_registration_${JSON.stringify([code, name.toLowerCase()])}`;
      const savedTeamId = localStorage.getItem(registrationKey);
      const teamToken = savedTeamId ? localStorage.getItem(teamCredentialKey(code, savedTeamId)) || undefined : undefined;
      const team = await api.joinTeam({ sessionCode: code, teamName: name, members: memberList, teamToken });
      localStorage.setItem(teamCredentialKey(code, team.id), team.teamToken);
      localStorage.setItem(registrationKey, team.id);
      setSessionCode(code);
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
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.08 } } }}>
          
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ marginBottom: 32 }}>
            <h1 className="section-title">
              Student <span style={{ color: 'var(--accent-green)' }}>Portal</span>
            </h1>
            <p className="section-subtitle">
              Join a competition session, form your squad, and get ready for the architecture auction.
            </p>
          </motion.div>

          {!joinedTeam ? (
            <motion.div variants={fadeInUp} style={{ maxWidth: 480, margin: '0 auto' }}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)', border: '1px solid var(--accent-green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <LogIn size={20} color="var(--accent-green)" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>Join a Session</h2>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Enter the code provided by your instructor</p>
                  </div>
                </div>

                <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label className="input-label">Session Code</label>
                    <input
                      className="input-glass"
                      placeholder="e.g. CLOUD2026"
                      value={sessionCode}
                      onChange={e => setSessionCode(e.target.value.toUpperCase())}
                      style={{ textAlign: 'center', letterSpacing: 2, fontWeight: 700, fontSize: '1.1rem' }}
                    />
                  </div>
                  <div>
                    <label className="input-label">Team Name</label>
                    <input className="input-glass" placeholder="e.g. Lambda Legends" value={teamName} onChange={e => setTeamName(e.target.value)} />
                  </div>
                  <div>
                    <label className="input-label">Team Members (comma-separated)</label>
                    <input className="input-glass" placeholder="Alice, Bob, Charlie" value={members} onChange={e => setMembers(e.target.value)} />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={isJoining}
                    style={{ width: '100%', marginTop: 8 }}
                  >
                    {isJoining ? 'Joining...' : <><UserPlus size={16} /> Join Session Floor</>}
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ maxWidth: 540, margin: '0 auto' }}
            >
              <GlassCard>
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: 56, height: 56, margin: '0 auto 16px',
                      background: 'rgba(129, 199, 132, 0.15)',
                      border: '1px solid var(--accent-green)',
                      borderRadius: 'var(--card-radius, 4px)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <CheckCircle size={28} color="var(--accent-green)" />
                  </div>

                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-heading)', marginBottom: 6 }}>
                    Team Registered! 🎉
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: '0.9rem' }}>
                    Connected to session <strong style={{ color: 'var(--accent-coral)', fontFamily: 'var(--font-mono)' }}>{sessionCode}</strong>
                  </p>

                  {/* Team Card Summary */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
                    <div className="stat-card">
                      <div className="stat-label">Team</div>
                      <div className="stat-value" style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{joinedTeam.name}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">Cloud Credits</div>
                      <div className="stat-value" style={{ fontSize: '1.1rem', color: 'var(--accent-green)' }}>
                        <Zap size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {joinedTeam.currentCC} CC
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn-primary"
                    onClick={() => router.push(`/auction?${new URLSearchParams({ session: sessionCode, teamId: joinedTeam.id })}`)}
                    style={{ width: '100%' }}
                  >
                    Enter Live Auction Deck →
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
