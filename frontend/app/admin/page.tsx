'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Database, Brain, Layers, Users, Server, Activity } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import { api } from '@/lib/api';

const fadeInUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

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
    { icon: Layers, label: 'Sessions', value: sessions.length, color: 'var(--accent-coral)' },
    { icon: Database, label: 'Cloud Services', value: services.length, color: 'var(--accent-green)' },
    { icon: Users, label: 'Total Teams', value: sessions.reduce((sum: number, s: any) => sum + (s.teams?.length || 0), 0), color: 'var(--accent-cyan)' },
    { icon: Brain, label: 'AI Provider', value: aiStatus?.provider?.toUpperCase() || '—', color: 'var(--accent-gold)' },
  ];

  const providerBreakdown = ['AWS', 'Azure', 'GCP'].map(p => ({
    provider: p,
    count: services.filter((s: any) => s.provider === p).length,
    color: p === 'AWS' ? 'var(--aws-orange)' : p === 'Azure' ? 'var(--azure-blue)' : 'var(--gcp-blue)',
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
            <h1 className="section-title">
              Admin <span style={{ color: 'var(--accent-cyan)' }}>Diagnostics</span>
            </h1>
            <p className="section-subtitle">
              System health overview, service catalog metrics, and AI configuration status.
            </p>
          </motion.div>

          {/* Stats Grid */}
          <motion.div
            variants={fadeInUp}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 14,
              marginBottom: 28,
            }}
          >
            {statCards.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="theme-card" style={{ padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)', border: `1px solid ${stat.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={18} color={stat.color} />
                    </div>
                    <div>
                      <div className="stat-label" style={{ fontSize: '0.75rem' }}>{stat.label}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                        {stat.value}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
            }}
          >
            {/* Catalog Breakdown */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Server size={16} color="var(--accent-coral)" /> Service Catalog Distribution
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {providerBreakdown.map(p => (
                    <div key={p.provider} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, width: 56, fontSize: '0.85rem', color: p.color }}>{p.provider}</span>
                      <div style={{ flex: 1, height: 8, borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${services.length > 0 ? (p.count / services.length) * 100 : 0}%` }}
                          transition={{ duration: 0.8 }}
                          style={{ height: '100%', background: p.color, borderRadius: 'inherit' }}
                        />
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-muted)', width: 30, textAlign: 'right' }}>{p.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            {/* AI Status */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Brain size={16} color="var(--accent-green)" /> AI Engine Configuration
                </h3>
                {aiStatus ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Active Provider</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-coral)' }}>{aiStatus.provider}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Model Identifier</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-cyan)', fontSize: '0.8rem' }}>{aiStatus.model}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 'var(--card-radius, 4px)', background: 'var(--bg-secondary)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: aiStatus.status === 'configured' ? 'var(--accent-green)' : 'var(--accent-red)' }} />
                        <span style={{ fontSize: '0.85rem', color: aiStatus.status === 'configured' ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{aiStatus.status}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0', fontSize: '0.85rem' }}>Loading AI status...</p>
                )}
              </GlassCard>
            </motion.div>

            {/* Categories Breakdown */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 16, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={16} color="var(--accent-gold)" /> Category Tags
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {categories.map(cat => (
                    <div key={cat.category} className="theme-card" style={{
                      padding: '6px 12px',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{cat.category}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-coral)', fontWeight: 700 }}>{cat.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            {/* Recent Sessions */}
            <motion.div variants={fadeInUp}>
              <GlassCard>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 16, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={16} color="var(--accent-coral)" /> Recent Session Activity
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sessions.length > 0 ? sessions.slice(0, 5).map((session: any) => (
                    <div key={session.id} style={{
                      padding: '10px 14px', borderRadius: 'var(--card-radius, 4px)',
                      background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                      <div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>{session.code}</span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {session.maxTeams} teams · {session.startingCC} CC
                        </div>
                      </div>
                      <span className="badge" style={{
                        background: session.status === 'active' ? 'rgba(129,199,132,0.15)' : 'var(--bg-card)',
                        color: session.status === 'active' ? 'var(--accent-green)' : 'var(--text-muted)',
                        borderColor: session.status === 'active' ? 'var(--accent-green)' : 'var(--border-primary)',
                      }}>
                        {session.status}
                      </span>
                    </div>
                  )) : (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0', fontSize: '0.85rem' }}>No sessions created yet</p>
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