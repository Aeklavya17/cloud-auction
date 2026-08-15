'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Upload, Play, Users, FileText, Sparkles, CheckCircle, AlertCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

import { useRouter } from 'next/navigation';

const fadeInUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6 } };

export default function TeacherDashboard() {
  const router = useRouter();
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
    api.getServices().then(setAllServices).catch(console.error);
  }, []);

  const handleAddExtraServices = async () => {
    if (!aiAnalysis?.sessionCaseStudy?.id || selectedExtraServices.length === 0) return;
    setIsAddingExtras(true);
    try {
      await api.generateAuctionItems(aiAnalysis.sessionCaseStudy.id, selectedExtraServices);
      toast.success('Extra services added to the auction successfully!');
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
      toast.success(`Session "${sessionCode}" created!`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create session');
    }
  };

  const handleUploadCaseStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csTitle) return toast.error('Enter a title');
    if (!csText && !csFile) return toast.error('Enter text or upload a file');

    setIsProcessing(true);
    setAiAnalysis(null);

    try {
      const formData = new FormData();
      formData.append('title', csTitle);
      if (csText) formData.append('rawText', csText);
      if (csFile) formData.append('file', csFile);
      if (createdSession) formData.append('sessionId', createdSession.id);

      const result = await api.uploadCaseStudy(formData);
      
      // We need to store sessionCaseStudy to add extra items to it
      setAiAnalysis({
        ...result.aiAnalysis,
        sessionCaseStudy: result.sessionCaseStudy
      });
      toast.success('Case study uploaded & AI analysis complete!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload');
    } finally {
      setIsProcessing(false);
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
              <span className="gradient-text-primary">Teacher</span> Dashboard
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>Create sessions, upload case studies, and manage auctions.</p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 24 }}>
            {/* Create Session */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={20} color="white" />
                  </div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 600, fontFamily: 'var(--font-heading)' }}>Create Session</h2>
                </div>

                <form onSubmit={handleCreateSession} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label className="input-label">Session Code</label>
                    <input className="input-glass" placeholder="e.g. CLOUD2026" value={sessionCode} onChange={e => setSessionCode(e.target.value.toUpperCase())} />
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
                  <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 8 }}>
                    Create Session
                  </button>
                </form>

                {createdSession && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{
                    marginTop: 16, padding: 16, borderRadius: 12,
                    background: 'rgba(0, 184, 148, 0.08)', border: '1px solid rgba(0, 184, 148, 0.2)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#00b894' }}>
                      <CheckCircle size={16} />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Session Created!</span>
                    </div>
                    <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: '1.2rem', color: '#e8e8f0' }}>
                      Code: <strong>{createdSession.code}</strong>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Share this code with students to join.
                    </div>
                    
                    <button
                      className="btn-primary"
                      onClick={() => router.push(`/auction?session=${createdSession.code}`)}
                      style={{ width: '100%', marginTop: 16, padding: '12px', fontSize: '0.95rem', background: '#0984e3' }}
                    >
                      ▶ Open Live Auction Console
                    </button>
                  </motion.div>
                )}
              </GlassCard>
            </motion.div>

            {/* Upload Case Study */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, #00cec9, #55efc4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Upload size={20} color="white" />
                  </div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 600, fontFamily: 'var(--font-heading)' }}>Upload Case Study</h2>
                </div>

                <form onSubmit={handleUploadCaseStudy} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label className="input-label">Title</label>
                    <input className="input-glass" placeholder="e.g. E-Commerce Platform Migration" value={csTitle} onChange={e => setCsTitle(e.target.value)} />
                  </div>
                  <div>
                    <label className="input-label">Case Study Content</label>
                    <textarea
                      className="input-glass"
                      rows={5}
                      placeholder="Paste the case study text here..."
                      value={csText}
                      onChange={e => setCsText(e.target.value)}
                      style={{ resize: 'vertical', minHeight: 120 }}
                    />
                  </div>
                  <div>
                    <label className="input-label">Or Upload File</label>
                    <label
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        padding: '16px', borderRadius: 12,
                        border: '2px dashed rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.02)',
                        cursor: 'pointer', transition: 'all 0.3s ease',
                        color: 'var(--text-secondary)', fontSize: '0.85rem',
                      }}
                    >
                      <FileText size={18} />
                      {csFile ? csFile.name : 'Drop file or click to browse (.txt, .pdf)'}
                      <input type="file" accept=".txt,.pdf" style={{ display: 'none' }} onChange={e => setCsFile(e.target.files?.[0] || null)} />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: !createdSession ? 0.5 : 1 }}
                    disabled={isProcessing || !createdSession}
                  >
                    {isProcessing ? (
                      <>
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                          <Sparkles size={18} />
                        </motion.div>
                        AI Processing...
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} /> Upload & Analyze with AI
                      </>
                    )}
                  </button>
                  {!createdSession && (
                    <div style={{ textAlign: 'center', color: '#ff6b6b', fontSize: '0.85rem', marginTop: 4 }}>
                      ⚠️ Please create a session first before uploading a case study.
                    </div>
                  )}
                </form>
              </GlassCard>
            </motion.div>
          </div>

          {/* AI Analysis Results */}
          {aiAnalysis && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 32 }}>
              <GlassCard glowColor="rgba(108, 92, 231, 0.3)">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <Sparkles size={22} color="#a29bfe" />
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 600, fontFamily: 'var(--font-heading)' }}>
                    AI Recommendations
                  </h2>
                </div>

                {aiAnalysis.architectureSummary && (
                  <div style={{ marginBottom: 20, padding: 16, borderRadius: 12, background: 'rgba(108, 92, 231, 0.06)', border: '1px solid rgba(108, 92, 231, 0.15)' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{aiAnalysis.architectureSummary}</p>
                  </div>
                )}

                {aiAnalysis.recommendedServices && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                    {aiAnalysis.recommendedServices.map((svc: any, i: number) => (
                      <div key={i} style={{
                        padding: '14px 18px', borderRadius: 12,
                        background: 'rgba(255,255,255,0.03)',
                        border: `1px solid ${svc.priority === 'essential' ? 'rgba(0,184,148,0.3)' : 'rgba(255,255,255,0.06)'}`,
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <strong style={{ fontSize: '0.9rem', color: '#e8e8f0' }}>{svc.serviceName}</strong>
                          <span style={{
                            padding: '2px 8px', borderRadius: 999, fontSize: '0.65rem', fontWeight: 600, textTransform: 'uppercase',
                            background: svc.priority === 'essential' ? 'rgba(0,184,148,0.15)' : svc.priority === 'recommended' ? 'rgba(253,203,110,0.15)' : 'rgba(255,255,255,0.05)',
                            color: svc.priority === 'essential' ? '#00b894' : svc.priority === 'recommended' ? '#fdcb6e' : '#8b8ca7',
                          }}>
                            {svc.priority}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{svc.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
                
                {aiAnalysis.distractorServices && aiAnalysis.distractorServices.length > 0 && (
                  <div style={{ marginTop: 24 }}>
                    <h3 style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: 12 }}>Distractor Services (AI Generated)</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                      {aiAnalysis.distractorServices.map((svc: any, i: number) => (
                        <div key={i} style={{
                          padding: '14px 18px', borderRadius: 12,
                          background: 'rgba(255,107,107,0.03)',
                          border: '1px solid rgba(255,107,107,0.2)',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <strong style={{ fontSize: '0.9rem', color: '#e8e8f0' }}>{svc.serviceName}</strong>
                            <span style={{
                              padding: '2px 8px', borderRadius: 999, fontSize: '0.65rem', fontWeight: 600, textTransform: 'uppercase',
                              background: 'rgba(255,107,107,0.15)',
                              color: '#ff6b6b',
                            }}>
                              Distractor
                            </span>
                          </div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{svc.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual extra services addition */}
                <div style={{ marginTop: 32, paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, fontFamily: 'var(--font-heading)', marginBottom: 16 }}>
                    Manually Add Extra Services
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Select additional distractor or optional services to include in the auction to make it more challenging for students.
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <select 
                      multiple
                      className="input-glass" 
                      style={{ minHeight: 150 }}
                      value={selectedExtraServices}
                      onChange={(e) => {
                        const values = Array.from(e.target.selectedOptions, option => option.value);
                        setSelectedExtraServices(values);
                      }}
                    >
                      {allServices.map(svc => (
                        <option key={svc.id} value={svc.id}>
                          {svc.name} ({svc.provider})
                        </option>
                      ))}
                    </select>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hold Ctrl/Cmd to select multiple.</div>
                    
                    <button 
                      className="btn-secondary" 
                      onClick={handleAddExtraServices} 
                      disabled={selectedExtraServices.length === 0 || isAddingExtras}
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