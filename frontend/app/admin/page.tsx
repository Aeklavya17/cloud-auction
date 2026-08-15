'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Database, Brain, Layers, Users, FileText, Activity, Server, Wifi } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

const fadeInUp = { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6 } };

export default function AdminPanel() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [sessionsData, servicesData, aiData] = await Promise.allSettled([
        api.listSessions(),
        api.getServices(),
        api.getAIStatus(),
      ]);

      if (sessionsData.status === 'fulfilled') setSessions(sessionsData.value);
      if (servicesData.status === 'fulfilled') setServices(servicesData.value);
      if (aiData.status === 'fulfilled') setAiStatus(aiData.value);
    } catch (err) {
      console.error('Load data error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    { icon: Layers, label: 'Sessions', value: sessions.length, color: '#6c5ce7', bg: 'rgba(108, 92, 231, 0.12)' },
    { icon: Database, label: 'Cloud Services', value: services.length, color: '#00cec9', bg: 'rgba(0, 206, 201, 0.12)' },
    { icon: Users, label: 'Active Teams', value: sessions.reduce((sum: number, s: any) => sum + (s.teams?.length || 0), 0), color: '#fd79a8', bg: 'rgba(253, 121, 168, 0.12)' },
    { icon: Brain, label: 'AI Provider', value: aiStatus?.provider?.toUpperCase() || '—', color: '#fdcb6e', bg: 'rgba(253, 203, 110, 0.12)' },
  ];

  const providerBreakdown = ['AWS', 'Azure', 'GCP'].map(p => ({
    provider: p,
    count: services.filter((s: any) => s.provider === p).length,
    color: p === 'AWS' ? '#ff9900' : p === 'Azure' ? '#0078d4' : '#4285f4',
  }));

  const categories = [...new Set(services.map((s: any) => s.category))].map(cat => ({
    category: cat,
    count: services.filter((s: any) => s.category === cat).length,
  }));

  return (
    <main className="page-container">
      <Navbar />
      <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
        <motion.div initial="initial" animate="animate" variants={{ animate: { transition: { staggerChildren: 0.08 } } }}>
          {/* Header */}
          <motion.div variants={fadeInUp} style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
              <span className="gradient-text-primary">Admin</span> Panel
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>System overview, service catalog, and AI configuration.</p>
          </motion.div>

          {/* Stats Grid */}
          <motion.div variants={fadeInUp} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
            {statCards.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <motion.div key={i} variants={fadeInUp}>
                  <GlassCard style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={20} color={stat.color} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{stat.label}</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 700, color: '#e8e8f0' }}>
                          {stat.value}
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
            {/* Provider Breakdown */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Server size={18} color="#a29bfe" /> Service Catalog by Provider
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {providerBreakdown.map(p => (
                    <div key={p.provider} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, width: 60, color: p.color }}>{p.provider}</span>
                      <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${services.length > 0 ? (p.count / services.length) * 100 : 0}%` }}
                          transition={{ duration: 1, delay: 0.3 }}
                          style={{ height: '100%', borderRadius: 4, background: p.color }}
                        />
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-secondary)', width: 30, textAlign: 'right' }}>{p.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            {/* AI Status */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Brain size={18} color="#a29bfe" /> AI Configuration
                </h3>
                {aiStatus ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.03)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Provider</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#e8e8f0' }}>{aiStatus.provider}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.03)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Model</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#00cec9', fontSize: '0.8rem' }}>{aiStatus.model}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.03)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: aiStatus.status === 'configured' ? '#00b894' : '#ff6b6b', boxShadow: `0 0 8px ${aiStatus.status === 'configured' ? '#00b894' : '#ff6b6b'}` }} />
                        <span style={{ fontSize: '0.85rem', color: aiStatus.status === 'configured' ? '#00b894' : '#ff6b6b', fontWeight: 500 }}>{aiStatus.status}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>Loading AI status...</p>
                )}
              </GlassCard>
            </motion.div>

            {/* Categories Breakdown */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={18} color="#a29bfe" /> Service Categories
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {categories.map(cat => (
                    <div key={cat.category} style={{
                      padding: '8px 16px', borderRadius: 10,
                      background: 'rgba(108, 92, 231, 0.08)',
                      border: '1px solid rgba(108, 92, 231, 0.15)',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      <span style={{ fontSize: '0.85rem', color: '#e8e8f0' }}>{cat.category}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#a29bfe', fontWeight: 600 }}>{cat.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            {/* Recent Sessions */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 20, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={18} color="#a29bfe" /> Recent Sessions
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sessions.length > 0 ? sessions.slice(0, 5).map((session: any) => (
                    <div key={session.id} style={{
                      padding: '12px 16px', borderRadius: 10,
                      background: 'rgba(255,255,255,0.03)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                      <div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#e8e8f0' }}>{session.code}</span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {session.maxTeams} teams · {session.startingCC} CC
                        </div>
                      </div>
                      <span style={{
                        padding: '4px 10px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 600,
                        background: session.status === 'active' ? 'rgba(0,184,148,0.15)' : 'rgba(255,255,255,0.05)',
                        color: session.status === 'active' ? '#00b894' : 'var(--text-muted)',
                      }}>
                        {session.status}
                      </span>
                    </div>
                  )) : (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0', fontSize: '0.85rem' }}>No sessions yet</p>
                  )}
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}