'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Upload, Users, FileText, Sparkles, CheckCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import TeacherAuthModal from '@/components/TeacherAuthModal';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const fadeInUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

export default function TeacherDashboard() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionCode, setSessionCode] = useState('');
  const [startingCC, setStartingCC] = useState(10000);
  const [maxTeams, setMaxTeams] = useState(8);
  const [createdSession, setCreatedSession] = useState<any>(null);

  const [csTitle, setCsTitle] = useState('');
  const [csText, setCsText] = useState('');
  const [csFile, setCsFile] = useState<File | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [allServices, setAllServices] = useState<any[]>([]);
  const [selectedExtraServices, setSelectedExtraServices] = useState<string[]>([]);
  const [isAddingExtras, setIsAddingExtras] = useState(false);

  useEffect(() => {
    try {
      const auth = sessionStorage.getItem('cloudbid_teacher_auth');
      if (auth === 'true') {
        setIsAuthenticated(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      api.getServices().then(setAllServices).catch(console.error);
    }
  }, [isAuthenticated]);

  const handleAddExtraServices = async () => {
    if (!aiAnalysis?.sessionCaseStudy?.id || selectedExtraServices.length === 0) return;
    setIsAddingExtras(true);
    try {
      await api.generateAuctionItems(aiAnalysis.sessionCaseStudy.id, selectedExtraServices);
      toast.success('Extra services added to the auction catalog!');
      setSelectedExtraServices([]);
    } catch (err: any) {
      toast.error(err.message || 'Failed to add extra services');
    } finally {
      setIsAddingExtras(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionCode) return toast.error('Enter a session code');
    try {
      const session = await api.createSession({ code: sessionCode, startingCC, maxTeams });
      setCreatedSession(session);

      // The host token authorizes teacher-only socket events and is only returned here.
      // /auction reads it back from sessionStorage; if the tab is closed, the teacher can
      // re-claim it with the PIN.
      if (session?.hostToken) {
        try {
          sessionStorage.setItem(`cloudbid_host_${session.code}`, session.hostToken);
        } catch {}
      }

      toast.success(`Session "${sessionCode}" created successfully!`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create session');
    }
  };

  const handleUploadCaseStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csTitle) return toast.error('Enter a title');
    if (!csText && !csFile) return toast.error('Enter scenario text or upload a file');

    setIsProcessing(true);
    setAiAnalysis(null);

    try {
      const formData = new FormData();
      formData.append('title', csTitle);
      if (csText) formData.append('rawText', csText);
      if (csFile) formData.append('file', csFile);
      if (createdSession) formData.append('sessionId', createdSession.id);

      const result = await api.uploadCaseStudy(formData);
      
      setAiAnalysis({
        ...result.aiAnalysis,
        sessionCaseStudy: result.sessionCaseStudy
      });
      toast.success('Case study analyzed by AI!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="page-container">
      {!isAuthenticated && (
        <TeacherAuthModal onAuthenticated={() => setIsAuthenticated(true)} />
      )}
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.08 } } }}>
          
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ marginBottom: 32 }}>
            <h1 className="section-title">
              Teacher <span style={{ color: 'var(--accent-coral)' }}>Console</span>
            </h1>
            <p className="section-subtitle">
              Create competition sessions, upload architecture scenarios, and manage live bidding.
            </p>
          </motion.div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
            }}
          >
            {/* 1. Create Session Card */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)', border: '1px solid var(--accent-coral)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={18} color="var(--accent-coral)" />
                  </div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>Create Session</h2>
                </div>

                <form onSubmit={handleCreateSession} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label className="input-label">Session Code</label>
                    <input
                      className="input-glass"
                      placeholder="e.g. CLOUD2026"
                      value={sessionCode}
                      onChange={e => setSessionCode(e.target.value.toUpperCase())}
                      style={{ fontWeight: 700, letterSpacing: 1 }}
                    />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="input-label">Starting CC</label>
                      <input className="input-glass" type="number" value={startingCC} onChange={e => setStartingCC(Number(e.target.value))} />
                    </div>
                    <div>
                      <label className="input-label">Max Teams</label>
                      <select className="input-glass" value={maxTeams} onChange={e => setMaxTeams(Number(e.target.value))}>
                        {[4, 6, 8, 10, 12].map(n => <option key={n} value={n}>{n} Teams</option>)}
                      </select>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 4 }}>
                    Create Session
                  </button>
                </form>

                {createdSession && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{
                    marginTop: 16, padding: 14,
                    background: 'var(--bg-secondary)', border: '1px solid var(--accent-green)',
                    borderRadius: 'var(--card-radius, 4px)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-green)' }}>
                      <CheckCircle size={16} />
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>Session Active</span>
                    </div>
                    <div style={{ marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                      Code: <span style={{ color: 'var(--accent-coral)' }}>{createdSession.code}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Share this code with your students.
                    </div>
                    
                    <button
                      className="btn-secondary"
                      onClick={() => router.push(`/auction?session=${createdSession.code}`)}
                      style={{ width: '100%', marginTop: 12, fontSize: '0.85rem' }}
                    >
                      ▶ Open Auction Deck
                    </button>
                  </motion.div>
                )}
              </GlassCard>
            </motion.div>

            {/* 2. Upload Case Study Card */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)', border: '1px solid var(--accent-green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Upload size={18} color="var(--accent-green)" />
                  </div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>Upload Scenario</h2>
                </div>

                <form onSubmit={handleUploadCaseStudy} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label className="input-label">Scenario Title</label>
                    <input className="input-glass" placeholder="e.g. Global E-Commerce Migration" value={csTitle} onChange={e => setCsTitle(e.target.value)} />
                  </div>
                  
                  <div>
                    <label className="input-label">Scenario Requirements</label>
                    <textarea
                      className="input-glass"
                      rows={4}
                      placeholder="Paste the problem statement or cloud requirements..."
                      value={csText}
                      onChange={e => setCsText(e.target.value)}
                      style={{ resize: 'vertical', minHeight: 100 }}
                    />
                  </div>

                  <div>
                    <label className="input-label">Or Upload File (.txt, .pdf)</label>
                    <label
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        padding: '12px',
                        borderRadius: 'var(--card-radius, 4px)',
                        border: '1px dashed var(--border-primary)',
                        background: 'var(--bg-secondary)',
                        cursor: 'pointer',
                        color: 'var(--text-secondary)', fontSize: '0.85rem',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <FileText size={16} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {csFile ? csFile.name : 'Drop file or click to browse'}
                      </span>
                      <input type="file" accept=".txt,.pdf" style={{ display: 'none' }} onChange={e => setCsFile(e.target.files?.[0] || null)} />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%', opacity: !createdSession ? 0.6 : 1 }}
                    disabled={isProcessing || !createdSession}
                  >
                    {isProcessing ? 'AI Analyzing...' : <><Sparkles size={16} /> Upload & Analyze with AI</>}
                  </button>

                  {!createdSession && (
                    <div style={{ textAlign: 'center', color: 'var(--accent-red)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                      ⚠ Please create a session first before uploading.
                    </div>
                  )}
                </form>
              </GlassCard>
            </motion.div>
          </div>

          {/* AI Analysis Results */}
          {aiAnalysis && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 24 }}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, borderBottom: '1px solid var(--border-primary)', paddingBottom: 12 }}>
                  <Sparkles size={18} color="var(--accent-coral)" />
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                    AI Recommendations & Strategy
                  </h2>
                </div>

                {aiAnalysis.architectureSummary && (
                  <div style={{ marginBottom: 18, padding: 14, background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--card-radius, 4px)' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                      {aiAnalysis.architectureSummary}
                    </p>
                  </div>
                )}

                {/* Optimal Components */}
                {aiAnalysis.recommendedServices && (
                  <div>
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-green)', marginBottom: 10, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      ✓ Recommended Optimal Services
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                      {aiAnalysis.recommendedServices.map((svc: any, i: number) => (
                        <div key={i} className="theme-card" style={{ padding: '12px 14px', borderColor: 'var(--accent-green)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{svc.serviceName}</strong>
                            <span className="badge" style={{ background: 'rgba(129, 199, 132, 0.15)', color: 'var(--accent-green)', borderColor: 'var(--accent-green)' }}>
                              {svc.priority}
                            </span>
                          </div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{svc.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Distractor Components */}
                {aiAnalysis.distractorServices && aiAnalysis.distractorServices.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-red)', marginBottom: 10, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      ⚠ Distractor / Trap Services (AI Generated)
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                      {aiAnalysis.distractorServices.map((svc: any, i: number) => (
                        <div key={i} className="theme-card" style={{ padding: '12px 14px', borderColor: 'var(--accent-red)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{svc.serviceName}</strong>
                            <span className="badge" style={{ background: 'rgba(229, 115, 115, 0.15)', color: 'var(--accent-red)', borderColor: 'var(--accent-red)' }}>
                              Trap
                            </span>
                          </div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{svc.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Extra Services Selector */}
                <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border-primary)' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-heading)', marginBottom: 6 }}>
                    Add Extra Custom Services to Auction
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                    Select additional catalog services to challenge competing students:
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <select 
                      multiple
                      className="input-glass" 
                      style={{ minHeight: 140 }}
                      value={selectedExtraServices}
                      onChange={(e) => {
                        const values = Array.from(e.target.selectedOptions, option => option.value);
                        setSelectedExtraServices(values);
                      }}
                    >
                      {allServices.map(svc => (
                        <option key={svc.id} value={svc.id}>
                          {svc.name} ({svc.provider} · {svc.category})
                        </option>
                      ))}
                    </select>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Hold Ctrl / Cmd to select multiple.
                    </div>
                    
                    <button 
                      className="btn-secondary" 
                      onClick={handleAddExtraServices} 
                      disabled={selectedExtraServices.length === 0 || isAddingExtras}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      {isAddingExtras ? 'Adding...' : `Add ${selectedExtraServices.length} Selected Services`}
                    </button>
                  </div>
                </div>

              </GlassCard>
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}