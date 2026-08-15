'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Zap, GraduationCap, Users, Gavel, Trophy, Cloud, Shield, Database, Cpu, Globe, ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import BrandLogo from '@/components/BrandLogo';
import DemoAuctionSimulator from '@/components/DemoAuctionSimulator';

const ParticleBackground = dynamic(() => import('@/components/ParticleBackground'), { ssr: false });

const roles = [
  {
    href: '/teacher',
    icon: GraduationCap,
    title: 'Teacher Console',
    description: 'Create sessions, upload case studies, manage live bidding and review AI architectural recommendations.',
    tag: 'Host & Judge',
    color: 'var(--accent-coral)',
  },
  {
    href: '/student',
    icon: Users,
    title: 'Student Team',
    description: 'Join sessions, form your squad, strategize bids and assemble winning cloud solutions.',
    tag: 'Compete & Build',
    color: 'var(--accent-green)',
  },
  {
    href: '/auction',
    icon: Gavel,
    title: 'Live Auction',
    description: 'Real-time competitive bidding with countdown timers, dynamic price jumps, and credit strategy.',
    tag: 'Battle Arena',
    color: 'var(--accent-gold)',
  },
];

const features = [
  { icon: Cloud, title: '60+ Cloud Services', desc: 'AWS, Azure, and GCP catalog across 10 architectural categories' },
  { icon: Cpu, title: 'AI-Powered Analysis', desc: 'Intelligent evaluation of optimal vs distractor services' },
  { icon: Shield, title: 'Real-Time Engine', desc: 'Low-latency live WebSocket bidding with instant timer sync' },
  { icon: Database, title: 'Score Matrix', desc: 'Automated evaluation rewarding efficiency and architectural fit' },
  { icon: Trophy, title: 'Live Leaderboard', desc: 'Podium ranks and performance breakdowns across competing teams' },
  { icon: Globe, title: 'Multi-Theme Modes', desc: 'Claude Terminal, 8-Bit Arcade, Cyber High-Contrast & Warm Sand' },
];

export default function Home() {
  const [stats, setStats] = useState({ services: 0, providers: 0, categories: 0 });

  useEffect(() => {
    const targets = { services: 63, providers: 3, categories: 10 };
    const duration = 1200;
    const start = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);

      setStats({
        services: Math.round(targets.services * ease),
        providers: Math.round(targets.providers * ease),
        categories: Math.round(targets.categories * ease),
      });

      if (progress >= 1) clearInterval(timer);
    }, 25);

    return () => clearInterval(timer);
  }, []);

  return (
    <main className="page-container">
      <ParticleBackground />
      <Navbar />

      {/* ==================== HERO SECTION ==================== */}
      <section className="content-wrapper" style={{ position: 'relative', zIndex: 1, paddingTop: 'clamp(76px, 12vw, 100px)', paddingBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            maxWidth: 820,
            margin: '0 auto',
          }}
        >
          {/* Tag Pill Box */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '6px 14px',
              background: 'rgba(234, 122, 118, 0.08)',
              border: '1px solid var(--accent-coral)',
              boxShadow: 'var(--card-shadow-sm)',
              borderRadius: 'var(--card-radius, 6px)',
              marginBottom: 20,
              fontSize: '0.78rem',
              color: 'var(--accent-coral)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              letterSpacing: '0.5px',
              maxWidth: '92vw',
              textAlign: 'center',
            }}
          >
            <Zap size={14} color="var(--accent-coral)" style={{ flexShrink: 0 }} />
            <span>Gamified Cloud Architecture Auction</span>
          </motion.div>

          {/* Hero Mascot + Title */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}
          >
            <BrandLogo size="lg" showText={false} />
            <h1
              style={{
                fontSize: 'clamp(1.85rem, 6vw, 3.5rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                fontFamily: 'var(--font-heading)',
                color: 'var(--text-primary)',
                letterSpacing: 'var(--brand-letter-spacing, 0px)',
              }}
            >
              CloudBid <span style={{ color: 'var(--accent-coral)' }}>Arena</span>
            </h1>
          </motion.div>

          {/* Hero Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            style={{
              fontSize: 'clamp(1rem, 2vw, 1.2rem)',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              maxWidth: 680,
              margin: '0 auto 32px',
              fontFamily: 'var(--font-body)',
            }}
          >
            Teams compete to architect optimal cloud infrastructures by bidding on
            AWS, Azure & GCP services with limited Cloud Credits in real-time.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            style={{
              display: 'flex',
              gap: 14,
              justifyContent: 'center',
              flexWrap: 'wrap',
              width: '100%',
              maxWidth: 440,
            }}
          >
            <Link href="/teacher" style={{ textDecoration: 'none', flex: '1 1 180px' }}>
              <button className="btn-primary" style={{ width: '100%' }}>
                Start Session <ArrowRight size={16} />
              </button>
            </Link>
            <Link href="/student" style={{ textDecoration: 'none', flex: '1 1 180px' }}>
              <button className="btn-secondary" style={{ width: '100%' }}>
                Join as Student
              </button>
            </Link>
          </motion.div>

          {/* Refined Stat Cards */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 14,
              width: '100%',
              maxWidth: 580,
              marginTop: 40,
            }}
          >
            {[
              { value: stats.services, suffix: '+', label: 'Services', color: 'var(--accent-coral)' },
              { value: stats.providers, suffix: '', label: 'Providers', color: 'var(--accent-cyan)' },
              { value: stats.categories, suffix: '', label: 'Categories', color: 'var(--accent-gold)' },
            ].map((s, i) => (
              <div
                key={i}
                style={{
                  padding: '14px 10px',
                  textAlign: 'center',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--card-radius, 6px)',
                  boxShadow: 'var(--card-shadow-sm)',
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'clamp(1.3rem, 3vw, 1.7rem)', fontWeight: 800, color: s.color }}>
                  {s.value}{s.suffix}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                  {s.label}
                </div>
              </div>
            ))}
          </motion.div>

          {/* Interactive Hint */}
          <div style={{ marginTop: 24, fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            ✨ Click anywhere on the background to collect bonus Cloud Credits!
          </div>
        </div>
      </section>

      {/* ==================== INTERACTIVE DEMO SIMULATOR ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '20px 0 50px' }}>
        <div className="content-wrapper" style={{ maxWidth: 860 }}>
          <DemoAuctionSimulator />
        </div>
      </section>

      {/* ==================== ROLE CARDS (CLEAN OUTLINE BOXES) ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '30px 0 60px' }}>
        <div className="content-wrapper">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="section-title">
              Choose Your <span style={{ color: 'var(--accent-coral)' }}>Arena Role</span>
            </h2>
            <p className="section-subtitle">
              Whether you are an instructor creating challenge scenarios or a student team competing.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 20,
            }}
          >
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <Link key={role.href} href={role.href} style={{ textDecoration: 'none' }}>
                  <div
                    className="glass-card"
                    style={{
                      padding: 24,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 16,
                      height: '100%',
                      cursor: 'pointer',
                      borderRadius: 'var(--card-radius, 6px)',
                      border: '1px solid var(--border-primary)',
                      background: 'var(--bg-card)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {/* Outline Icon Box matching reference */}
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 'var(--card-radius, 6px)',
                          background: 'rgba(234, 122, 118, 0.08)',
                          border: `1px solid ${role.color}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={20} color={role.color} />
                      </div>
                      
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--text-muted)',
                          border: '1px solid var(--border-primary)',
                          padding: '3px 8px',
                          borderRadius: 'var(--card-radius, 4px)',
                        }}
                      >
                        {role.tag}
                      </span>
                    </div>

                    <div>
                      <h3
                        style={{
                          fontSize: '1.15rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          fontFamily: 'var(--font-heading)',
                          marginBottom: 8,
                        }}
                      >
                        {role.title}
                      </h3>
                      <p
                        style={{
                          fontSize: '0.9rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.5,
                          fontFamily: 'var(--font-body)',
                        }}
                      >
                        {role.description}
                      </p>
                    </div>

                    <div
                      style={{
                        marginTop: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: 'var(--accent-coral)',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      Enter Portal <ArrowRight size={14} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== FEATURES GRID ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '30px 0 60px' }}>
        <div className="content-wrapper">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="section-title">
              Built for <span style={{ color: 'var(--accent-green)' }}>Architecture Mastery</span>
            </h2>
            <p className="section-subtitle">
              Designed for high-engagement competitive learning and hands-on cloud decision making.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <div key={i} className="theme-card" style={{ padding: 20, display: 'flex', gap: 14, alignItems: 'flex-start', borderRadius: 'var(--card-radius, 6px)' }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 'var(--card-radius, 6px)',
                      background: 'rgba(234, 122, 118, 0.08)',
                      border: '1px solid var(--border-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} color="var(--accent-coral)" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, fontFamily: 'var(--font-heading)' }}>
                      {feat.title}
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4, fontFamily: 'var(--font-body)' }}>
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== HOW IT WORKS ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '30px 0 90px' }}>
        <div className="content-wrapper">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="section-title">
              How the <span style={{ color: 'var(--accent-gold)' }}>Auction Works</span>
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 760, margin: '0 auto' }}>
            {[
              { step: '01', title: 'Teacher Configures Session', desc: 'Create session code, upload case study scenario, and let AI analyze requirement tiers.' },
              { step: '02', title: 'Students Form Teams', desc: 'Enter session code, name your team, and receive starting Cloud Credits budget.' },
              { step: '03', title: 'Live Competitive Bidding', desc: 'Cloud services go to auction one-by-one with dynamic timer and live bid increments.' },
              { step: '04', title: 'Architecture Assembly', desc: 'Won services are assigned to your stack. Steer clear of distractors and traps.' },
              { step: '05', title: 'Score Matrix & Leaderboard', desc: 'AI scores architectural fit, component coverage, and credit efficiency.' },
            ].map((item, i) => (
              <div
                key={i}
                className="theme-card"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  gap: 16,
                  alignItems: 'center',
                  borderRadius: 'var(--card-radius, 6px)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: 'var(--accent-coral)',
                    minWidth: 40,
                    textAlign: 'center',
                  }}
                >
                  {item.step}
                </div>
                <div style={{ borderLeft: '1px solid var(--border-primary)', paddingLeft: 16 }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, fontFamily: 'var(--font-heading)' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4, fontFamily: 'var(--font-body)' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer
        style={{
          borderTop: '1px solid var(--border-primary)',
          padding: '24px 0',
          textAlign: 'center',
          background: 'var(--bg-secondary)',
        }}
      >
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          CloudBid Arena · Built with Next.js, WebSockets & Groq/OpenRouter AI
        </p>
      </footer>
    </main>
  );
}