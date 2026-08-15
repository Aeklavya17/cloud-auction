'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, CheckCircle, XCircle, ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

export default function ResultsPage() {
  const [sessionCode, setSessionCode] = useState('');
  const [teamId, setTeamId] = useState('');
  const [teamScore, setTeamScore] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Only run on client
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sessionParam = params.get('session');
      const teamIdParam = params.get('teamId');

      if (sessionParam && teamIdParam) {
        setSessionCode(sessionParam);
        setTeamId(teamIdParam);
        loadResults(sessionParam, teamIdParam);
      }
    }
  }, []);

  const loadResults = async (code: string, tId: string) => {
    setIsLoading(true);
    try {
      const data = await api.getTeamScoreBySession(code, tId);
      setTeamScore(data);
    } catch (err: any) {
      toast.error('Failed to load results');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualLoad = () => {
    if (!sessionCode || !teamId) return toast.error('Enter session code and team ID');
    loadResults(sessionCode, teamId);
  };

  return (
    <main className="page-container">
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        
        {!teamScore && !isLoading && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 400, margin: '0 auto', textAlign: 'center' }}>
            <h2>View Results</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
              <input 
                className="input-field" 
                placeholder="Session Code" 
                value={sessionCode} 
                onChange={e => setSessionCode(e.target.value.toUpperCase())}
              />
              <input 
                className="input-field" 
                placeholder="Team ID" 
                value={teamId} 
                onChange={e => setTeamId(e.target.value)}
              />
              <button className="btn-primary" onClick={handleManualLoad}>Load Results</button>
            </div>
          </motion.div>
        )}

        {isLoading && <div style={{ textAlign: 'center' }}>Loading results...</div>}

        {teamScore && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 800, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
              <div style={{
                width: 64, height: 64, borderRadius: 16, margin: '0 auto 16px',
                background: 'linear-gradient(135deg, #0984e3, #74b9ff)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(9, 132, 227, 0.3)',
              }}>
                <Trophy size={32} color="white" />
              </div>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                Auction <span className="gradient-text">Results</span>
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '1.2rem' }}>
                {teamScore.teamName}
              </p>
            </div>

            <GlassCard hoverable={false} style={{ padding: '32px', textAlign: 'center', marginBottom: 32 }}>
              <h2 style={{ color: 'var(--text-secondary)', fontSize: '1rem', textTransform: 'uppercase', letterSpacing: 1 }}>Final Score</h2>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '4rem', fontWeight: 700, color: '#00cec9', margin: '16px 0' }}>
                {teamScore.totalPoints}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                Includes {(teamScore.efficiency || 0)} points from leftover CC efficiency.
              </div>
            </GlassCard>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
              
              {/* Purchased Architecture Column */}
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: 16, fontFamily: 'var(--font-heading)' }}>Purchased Architecture</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {teamScore.details?.length > 0 ? teamScore.details.map((detail: any, i: number) => (
                <GlassCard key={i} hoverable={false} style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: detail.isOptimal ? 'rgba(0,206,201,0.1)' : 'rgba(255,107,107,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {detail.isOptimal ? <CheckCircle color="#00cec9" size={20} /> : <XCircle color="#ff6b6b" size={20} />}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{detail.serviceName}</h4>
                      <div style={{ fontSize: '0.85rem', color: detail.isOptimal ? '#00cec9' : '#ff6b6b', marginTop: 4 }}>
                        {detail.isOptimal ? 'Optimal Choice (+100 pts)' : 'Suboptimal Choice (+0 pts)'}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {detail.points > 0 ? `+${detail.points}` : detail.points}
                  </div>
                </GlassCard>
              )) : (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  You didn't purchase any services during the auction!
                </div>
              )}
                </div>
              </div>

              {/* Expected Architecture Column */}
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: 16, fontFamily: 'var(--font-heading)', color: '#00cec9' }}>Expected Optimal Architecture</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {teamScore.expectedArchitecture?.length > 0 ? teamScore.expectedArchitecture.map((expectedSvc: string, i: number) => {
                    const didPurchase = teamScore.details?.some((d: any) => d.serviceName === expectedSvc && d.isOptimal);
                    return (
                      <GlassCard key={i} hoverable={false} style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: didPurchase ? 1 : 0.6, border: didPurchase ? '1px solid rgba(0,206,201,0.3)' : '1px dashed rgba(255,255,255,0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                          <div style={{ width: 40, height: 40, borderRadius: '50%', background: didPurchase ? 'rgba(0,206,201,0.2)' : 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {didPurchase ? <CheckCircle color="#00cec9" size={20} /> : <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'rgba(255,255,255,0.3)' }} />}
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '1.1rem', color: didPurchase ? '#fff' : 'var(--text-secondary)' }}>{expectedSvc}</h4>
                            <div style={{ fontSize: '0.85rem', color: didPurchase ? '#00cec9' : 'var(--text-muted)', marginTop: 4 }}>
                              {didPurchase ? 'Successfully Procured' : 'Missed this component'}
                            </div>
                          </div>
                        </div>
                      </GlassCard>
                    );
                  }) : (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                      No expected architecture defined.
                    </div>
                  )}
                </div>
              </div>

            </div>

            <div style={{ textAlign: 'center', marginTop: 40 }}>
              <button className="btn-secondary" onClick={() => window.location.href = '/'}>
                Back to Home <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </main>
  );
}
