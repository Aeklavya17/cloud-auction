'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Trophy, CheckCircle, XCircle, ArrowRight, Sparkles, AlertTriangle, Target, Wallet, Lightbulb, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

const GRADE_COLORS: Record<string, string> = {
  A: 'var(--accent-green)',
  B: 'var(--accent-gold)',
  C: 'var(--accent-coral)',
  D: 'var(--accent-red)',
};

// Older sessions stored expectedArchitecture as bare service-name strings.
const normalizeExpected = (entry: any) =>
  typeof entry === 'string' ? { serviceName: entry, aiRationale: '' } : entry || {};

export default function ResultsPage() {
  const [sessionCode, setSessionCode] = useState('');
  const [teamId, setTeamId] = useState('');
  const [teamScore, setTeamScore] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [debrief, setDebrief] = useState<any>(null);
  const [debriefState, setDebriefState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');

  // The review is generated in the background when the auction ends, so it is usually
  // cached by the time a team lands here. If it isn't, this request generates it.
  const loadDebrief = useCallback(async (code: string, tId: string) => {
    setDebriefState('loading');
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const data = await api.getDebrief(code, tId);
        if (data?.debrief) {
          setDebrief(data.debrief);
          setDebriefState('ready');
          return;
        }
      } catch {
        // Generation can be slow on a cold server; give it one more chance.
        await new Promise(r => setTimeout(r, 2500));
      }
    }
    setDebriefState('failed');
  }, []);

  const loadResults = useCallback(async (code: string, tId: string) => {
    setIsLoading(true);
    try {
      const data = await api.getTeamScoreBySession(code, tId);
      setTeamScore(data);

      if (data?.debriefStatus === 'ready' && data.debrief) {
        setDebrief(data.debrief);
        setDebriefState('ready');
      } else {
        loadDebrief(code, tId);
      }
    } catch {
      toast.error('Failed to load results');
    } finally {
      setIsLoading(false);
    }
  }, [loadDebrief]);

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
  }, [loadResults]);

  const handleManualLoad = () => {
    if (!sessionCode || !teamId) return toast.error('Enter session code and team ID');
    loadResults(sessionCode, teamId);
  };

  const expected = (teamScore?.expectedArchitecture || []).map(normalizeExpected);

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

            {/* ==================== AI ARCHITECTURE REVIEW ==================== */}
            <GlassCard hoverable={false} style={{ padding: '24px', marginBottom: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
                <Sparkles size={18} color="var(--accent-coral)" />
                <h2 style={{
                  margin: 0,
                  fontSize: '0.8rem',
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  flex: 1,
                }}>
                  AI Architecture Review
                </h2>
                {debriefState === 'ready' && debrief?.grade && (
                  <div style={{
                    minWidth: 40,
                    padding: '4px 12px',
                    background: 'var(--bg-secondary)',
                    border: `1px solid ${GRADE_COLORS[debrief.grade] || 'var(--border-primary)'}`,
                    borderRadius: 'var(--card-radius, 4px)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: GRADE_COLORS[debrief.grade] || 'var(--text-primary)',
                    textAlign: 'center',
                  }}>
                    {debrief.grade}
                  </div>
                )}
              </div>

              {debriefState === 'loading' && (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  padding: '28px 0', color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.9rem',
                }}>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    style={{ display: 'flex' }}
                  >
                    <Loader2 size={16} />
                  </motion.span>
                  Generating your architecture review…
                </div>
              )}

              {debriefState === 'failed' && (
                <div style={{
                  padding: '20px', textAlign: 'center', color: 'var(--text-muted)',
                  border: '1px dashed var(--border-primary)', borderRadius: 'var(--card-radius)',
                  fontSize: '0.9rem',
                }}>
                  The written review is unavailable right now — your score and the architecture
                  breakdown below are final and unaffected.
                </div>
              )}

              {debriefState === 'ready' && debrief && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <p style={{
                    margin: 0,
                    fontSize: '1.05rem',
                    lineHeight: 1.5,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 600,
                  }}>
                    {debrief.verdict}
                  </p>

                  <ReviewSection
                    icon={<CheckCircle size={15} color="var(--accent-green)" />}
                    title="What You Got Right"
                    color="var(--accent-green)"
                    entries={debrief.strengths}
                    lines={[{ key: 'why' }]}
                  />

                  <ReviewSection
                    icon={<AlertTriangle size={15} color="var(--accent-red)" />}
                    title="Traps You Fell For"
                    color="var(--accent-red)"
                    entries={debrief.mistakes}
                    lines={[{ key: 'why' }, { key: 'consequence', label: 'In production' }]}
                  />

                  <ReviewSection
                    icon={<Target size={15} color="var(--accent-gold)" />}
                    title="Components You Missed"
                    color="var(--accent-gold)"
                    entries={debrief.missed}
                    lines={[{ key: 'why' }, { key: 'impact', label: 'Impact' }]}
                  />

                  {debrief.budgetNote && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <Wallet size={15} color="var(--accent-cyan)" style={{ marginTop: 3, flexShrink: 0 }} />
                      <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                        {debrief.budgetNote}
                      </p>
                    </div>
                  )}

                  {debrief.nextTime && (
                    <div style={{
                      display: 'flex', gap: 10, alignItems: 'flex-start',
                      padding: '14px 16px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--accent-coral)',
                      borderRadius: 'var(--card-radius, 4px)',
                    }}>
                      <Lightbulb size={15} color="var(--accent-coral)" style={{ marginTop: 3, flexShrink: 0 }} />
                      <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5, color: 'var(--text-primary)', fontWeight: 600 }}>
                        {debrief.nextTime}
                      </p>
                    </div>
                  )}

                  {debrief.source === 'fallback' && (
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Offline review — generated from the case study answer key without AI narration.
                    </p>
                  )}
                </div>
              )}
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
                        borderColor: detail.isOptimal ? 'var(--accent-green)' : 'var(--accent-red)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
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
                              {detail.pricePaid ? ` · ${detail.pricePaid} CC` : ''}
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
                      {detail.aiRationale && (
                        <p style={{
                          margin: '10px 0 0',
                          paddingLeft: 44,
                          fontSize: '0.82rem',
                          lineHeight: 1.5,
                          color: 'var(--text-secondary)',
                        }}>
                          {detail.aiRationale}
                        </p>
                      )}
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
                  {expected.length > 0 ? expected.map((expectedSvc: any, i: number) => {
                    const didPurchase = teamScore.details?.some((d: any) => d.serviceName === expectedSvc.serviceName && d.isOptimal);
                    return (
                      <div
                        key={i}
                        className="theme-card"
                        style={{
                          padding: '14px 16px',
                          opacity: didPurchase ? 1 : 0.75,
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
                              {expectedSvc.serviceName}
                            </h4>
                            <div style={{ fontSize: '0.8rem', color: didPurchase ? 'var(--accent-green)' : 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                              {didPurchase
                                ? 'Successfully Procured'
                                : expectedSvc.soldTo
                                  ? `Missed — won by ${expectedSvc.soldTo}`
                                  : 'Missed Component'}
                            </div>
                          </div>
                        </div>
                        {expectedSvc.aiRationale && (
                          <p style={{
                            margin: '10px 0 0',
                            paddingLeft: 44,
                            fontSize: '0.82rem',
                            lineHeight: 1.5,
                            color: 'var(--text-secondary)',
                          }}>
                            {expectedSvc.aiRationale}
                          </p>
                        )}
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

/** One labelled group of review entries. Renders nothing when the group is empty. */
function ReviewSection({
  icon,
  title,
  color,
  entries,
  lines,
}: {
  icon: React.ReactNode;
  title: string;
  color: string;
  entries?: any[];
  lines: { key: string; label?: string }[];
}) {
  if (!entries?.length) return null;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        {icon}
        <h3 style={{
          margin: 0,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: 1,
          fontFamily: 'var(--font-mono)',
          color,
        }}>
          {title}
        </h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {entries.map((entry, i) => (
          <div
            key={i}
            style={{
              paddingLeft: 14,
              borderLeft: `2px solid ${color}`,
            }}
          >
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
              {entry.service}
            </h4>
            {lines.map(({ key, label }) => entry[key] ? (
              <p key={key} style={{ margin: '4px 0 0', fontSize: '0.85rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                {label && (
                  <span style={{ color, fontFamily: 'var(--font-mono)', fontSize: '0.75rem', textTransform: 'uppercase', marginRight: 6 }}>
                    {label}:
                  </span>
                )}
                {entry[key]}
              </p>
            ) : null)}
          </div>
        ))}
      </div>
    </div>
  );
}
