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
    } catch {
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
        
        {/* Manual Search Form if not connected via URL */}
        {!teamScore && !isLoading && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 440, margin: '0 auto', textAlign: 'center' }}>
            <div style={{
              width: 56, height: 56, margin: '0 auto 16px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--accent-coral)',
              borderRadius: 'var(--card-radius, 4px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: 'var(--card-shadow)',
            }}>
              <Trophy size={28} color="var(--accent-coral)" />
            </div>
            <h2 className="section-title">
              View Results
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 20 }}>
              Enter your session and team details to view score breakdown.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input 
                className="input-glass" 
                placeholder="Session Code (e.g. CLOUD2026)" 
                value={sessionCode} 
                onChange={e => setSessionCode(e.target.value.toUpperCase())}
                style={{ textAlign: 'center', letterSpacing: 2, fontWeight: 700 }}
              />
              <input 
                className="input-glass" 
                placeholder="Team ID" 
                value={teamId} 
                onChange={e => setTeamId(e.target.value)}
                style={{ textAlign: 'center' }}
              />
              <button className="btn-primary" onClick={handleManualLoad} style={{ width: '100%' }}>
                Load Score Card
              </button>
            </div>
          </motion.div>
        )}

        {isLoading && (
          <div style={{ textAlign: 'center', padding: '60px 0', fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--text-muted)' }}>
            Evaluating Architecture & Scoring...
          </div>
        )}

        {/* Results Showcase */}
        {teamScore && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 900, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{
                width: 60, height: 60, margin: '0 auto 14px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--accent-coral)',
                borderRadius: 'var(--card-radius, 4px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: 'var(--card-shadow)',
              }}>
                <Trophy size={30} color="var(--accent-coral)" />
              </div>
              <h1 className="section-title" style={{ fontSize: '1.8rem', marginBottom: 4 }}>
                Auction <span style={{ color: 'var(--accent-coral)' }}>Results</span>
              </h1>
              <p style={{ color: 'var(--accent-green)', fontSize: '1.2rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                ♛ {teamScore.teamName}
              </p>
            </div>

            {/* Score Card */}
            <GlassCard hoverable={false} style={{ padding: '24px', textAlign: 'center', marginBottom: 28 }}>
              <h2 style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'var(--font-mono)' }}>
                Final Total Score
              </h2>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(2.5rem, 6vw, 3.8rem)',
                fontWeight: 800,
                color: teamScore.totalPoints >= 0 ? 'var(--accent-green)' : 'var(--accent-red)',
                margin: '12px 0',
              }}>
                {teamScore.totalPoints}
              </div>
              <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)', fontSize: '0.9rem' }}>
                Includes <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{teamScore.efficiency || 0}</span> points from leftover Cloud Credit efficiency.
              </div>
            </GlassCard>

            {/* Architecture Columns */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 20,
              }}
            >
              {/* Purchased Architecture Column */}
              <div>
                <h3 className="section-title" style={{ fontSize: '1rem', marginBottom: 12 }}>
                  Purchased Architecture
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {teamScore.details?.length > 0 ? teamScore.details.map((detail: any, i: number) => (
                    <div
                      key={i}
                      className="theme-card"
                      style={{
                        padding: '14px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        borderColor: detail.isOptimal ? 'var(--accent-green)' : 'var(--accent-red)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 32, height: 32,
                          background: detail.isOptimal ? 'rgba(129, 199, 132, 0.15)' : 'rgba(229, 115, 115, 0.15)',
                          borderRadius: 'var(--card-radius, 4px)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {detail.isOptimal ? <CheckCircle color="var(--accent-green)" size={18} /> : <XCircle color="var(--accent-red)" size={18} />}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                            {detail.serviceName}
                          </h4>
                          <div style={{ fontSize: '0.8rem', color: detail.isOptimal ? 'var(--accent-green)' : 'var(--accent-red)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                            {detail.isOptimal ? 'Optimal Component (+100 pts)' : 'Suboptimal / Distractor (+0 pts)'}
                          </div>
                        </div>
                      </div>
                      <div style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.95rem',
                        fontWeight: 700,
                        color: detail.points > 0 ? 'var(--accent-green)' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}>
                        {detail.points > 0 ? `+${detail.points}` : detail.points}
                      </div>
                    </div>
                  )) : (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', border: '1px dashed var(--border-primary)', borderRadius: 'var(--card-radius)' }}>
                      No services were purchased during the auction.
                    </div>
                  )}
                </div>
              </div>

              {/* Expected Architecture Column */}
              <div>
                <h3 className="section-title" style={{ fontSize: '1rem', marginBottom: 12, color: 'var(--accent-green)' }}>
                  Expected Architecture
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {teamScore.expectedArchitecture?.length > 0 ? teamScore.expectedArchitecture.map((expectedSvc: string, i: number) => {
                    const didPurchase = teamScore.details?.some((d: any) => d.serviceName === expectedSvc && d.isOptimal);
                    return (
                      <div
                        key={i}
                        className="theme-card"
                        style={{
                          padding: '14px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          opacity: didPurchase ? 1 : 0.65,
                          borderColor: didPurchase ? 'var(--accent-green)' : 'var(--border-primary)',
                          borderStyle: didPurchase ? 'solid' : 'dashed',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 32, height: 32,
                            background: didPurchase ? 'rgba(129, 199, 132, 0.15)' : 'var(--bg-secondary)',
                            borderRadius: 'var(--card-radius, 4px)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                          }}>
                            {didPurchase ? (
                              <CheckCircle color="var(--accent-green)" size={18} />
                            ) : (
                              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--text-muted)' }} />
                            )}
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: didPurchase ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                              {expectedSvc}
                            </h4>
                            <div style={{ fontSize: '0.8rem', color: didPurchase ? 'var(--accent-green)' : 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                              {didPurchase ? 'Successfully Procured' : 'Missed Component'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }) : (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', border: '1px dashed var(--border-primary)', borderRadius: 'var(--card-radius)' }}>
                      No expected architecture defined.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: 36 }}>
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
