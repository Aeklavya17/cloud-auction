'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Zap, GraduationCap, Users, Gavel, Trophy, ChevronDown, Cloud, Shield, Database, Cpu, Globe, ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';

const ParticleBackground = dynamic(() => import('@/components/ParticleBackground'), { ssr: false });

const fadeInUp = {
  initial: { opacity: 0, y: 40 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.12 } },
};

const roles = [
  {
    href: '/teacher',
    icon: GraduationCap,
    title: 'Teacher',
    description: 'Create sessions, upload case studies, manage auctions and review AI recommendations.',
    gradient: 'linear-gradient(135deg, #6c5ce7, #a29bfe)',
    glow: 'rgba(108, 92, 231, 0.3)',
  },
  {
    href: '/student',
    icon: Users,
    title: 'Student',
    description: 'Join sessions, form teams, bid on cloud services and build winning architectures.',
    gradient: 'linear-gradient(135deg, #00cec9, #55efc4)',
    glow: 'rgba(0, 206, 201, 0.3)',
  },
  {
    href: '/auction',
    icon: Gavel,
    title: 'Live Auction',
    description: 'Real-time competitive bidding with countdown timers and strategic Cloud Credit management.',
    gradient: 'linear-gradient(135deg, #fd79a8, #e84393)',
    glow: 'rgba(253, 121, 168, 0.3)',
  },
];

const features = [
  { icon: Cloud, title: '60+ Cloud Services', desc: 'AWS, Azure, GCP services across 10 categories' },
  { icon: Cpu, title: 'AI-Powered', desc: 'Smart recommendations using Groq & OpenRouter AI' },
  { icon: Shield, title: 'Real-Time Bidding', desc: '10s countdown with 3s bid-reset auction engine' },
  { icon: Database, title: 'Firebase Backend', desc: 'Persistent data with Firestore NoSQL database' },
  { icon: Trophy, title: 'Gamification', desc: 'Scoring, leaderboards, and competitive rankings' },
  { icon: Globe, title: 'Cloud-Native', desc: 'Deploy to Vercel + Render for global availability' },
];

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.95]);
  const [stats, setStats] = useState({ services: 0, providers: 0, categories: 0 });

  // Animated counter
  useEffect(() => {
    const targets = { services: 63, providers: 3, categories: 10 };
    const duration = 2000;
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
    }, 30);

    return () => clearInterval(timer);
  }, []);

  return (
    <main className="page-container" style={{ background: 'var(--bg-primary)' }}>
      <ParticleBackground />
      <Navbar />

      {/* ==================== HERO ==================== */}
      <motion.section
        ref={heroRef}
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="content-wrapper"
      >
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1,
          paddingTop: 64,
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 20px',
                borderRadius: 999,
                background: 'rgba(108, 92, 231, 0.12)',
                border: '1px solid rgba(108, 92, 231, 0.25)',
                marginBottom: 32,
                fontSize: '0.85rem',
                color: '#a29bfe',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <Zap size={14} />
              <span>Gamified Cloud Architecture Platform</span>
            </motion.div>

            {/* Title */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                fontWeight: 700,
                lineHeight: 1.1,
                fontFamily: 'var(--font-heading)',
                marginBottom: 20,
              }}
            >
              <span className="gradient-text">CloudBid</span>{' '}
              <span style={{ color: '#e8e8f0' }}>Arena</span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.7 }}
              style={{
                fontSize: 'clamp(1rem, 2vw, 1.25rem)',
                color: '#8b8ca7',
                maxWidth: 600,
                margin: '0 auto 40px',
                lineHeight: 1.6,
              }}
            >
              Teams compete to architect the best cloud solutions by bidding on
              AWS, Azure & GCP services with limited Cloud Credits.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}
            >
              <Link href="/teacher" style={{ textDecoration: 'none' }}>
                <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', padding: '14px 32px' }}>
                  Start a Session <ArrowRight size={18} />
                </button>
              </Link>
              <Link href="/student" style={{ textDecoration: 'none' }}>
                <button className="btn-secondary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
                  Join as Student
                </button>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              style={{ display: 'flex', gap: 48, justifyContent: 'center', marginTop: 60 }}
            >
              {[
                { value: stats.services, suffix: '+', label: 'Cloud Services' },
                { value: stats.providers, suffix: '', label: 'Providers' },
                { value: stats.categories, suffix: '', label: 'Categories' },
              ].map((s, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 700, color: '#a29bfe' }}>
                    {s.value}{s.suffix}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5a5b7a', marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            style={{ position: 'absolute', bottom: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
          >
            <span style={{ fontSize: '0.75rem', color: '#5a5b7a', letterSpacing: 2, textTransform: 'uppercase' }}>Scroll</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
            >
              <ChevronDown size={20} color="#5a5b7a" />
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* ==================== ROLE CARDS ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 0' }}>
        <div className="content-wrapper">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            style={{ textAlign: 'center', marginBottom: 48 }}
          >
            <motion.h2 variants={fadeInUp} className="section-title gradient-text-primary">
              Choose Your Role
            </motion.h2>
            <motion.p variants={fadeInUp} className="section-subtitle">
              Whether you&apos;re a teacher creating sessions or a student competing — jump right in.
            </motion.p>
          </motion.div>

          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}
          >
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <motion.div key={role.href} variants={fadeInUp}>
                  <Link href={role.href} style={{ textDecoration: 'none' }}>
                    <div
                      className="glass-card"
                      style={{
                        padding: 32,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 20,
                        minHeight: 240,
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 14,
                          background: role.gradient,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: `0 8px 24px ${role.glow}`,
                        }}
                      >
                        <Icon size={26} color="white" />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#e8e8f0', marginBottom: 8, fontFamily: 'var(--font-heading)' }}>
                          {role.title}
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: '#8b8ca7', lineHeight: 1.6 }}>
                          {role.description}
                        </p>
                      </div>
                      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6, color: '#a29bfe', fontSize: '0.85rem', fontWeight: 500 }}>
                        Get Started <ArrowRight size={14} />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ==================== FEATURES ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 0' }}>
        <div className="content-wrapper">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            style={{ textAlign: 'center', marginBottom: 48 }}
          >
            <motion.h2 variants={fadeInUp} className="section-title">
              Built for <span className="gradient-text">Real Learning</span>
            </motion.h2>
            <motion.p variants={fadeInUp} className="section-subtitle">
              Everything you need for an immersive cloud architecture competition.
            </motion.p>
          </motion.div>

          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}
          >
            {features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <motion.div key={i} variants={fadeInUp}>
                  <div className="glass-card" style={{ padding: 24, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(108, 92, 231, 0.12)',
                      border: '1px solid rgba(108, 92, 231, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon size={20} color="#a29bfe" />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#e8e8f0', marginBottom: 4, fontFamily: 'var(--font-heading)' }}>
                        {feat.title}
                      </h3>
                      <p style={{ fontSize: '0.85rem', color: '#8b8ca7', lineHeight: 1.5 }}>
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ==================== HOW IT WORKS ==================== */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 0 120px' }}>
        <div className="content-wrapper">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            style={{ textAlign: 'center', marginBottom: 60 }}
          >
            <motion.h2 variants={fadeInUp} className="section-title">
              How <span className="gradient-text">It Works</span>
            </motion.h2>
          </motion.div>

          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 800, margin: '0 auto' }}
          >
            {[
              { step: '01', title: 'Teacher Creates a Session', desc: 'Set a session code, upload a case study, and let AI suggest the ideal architecture.' },
              { step: '02', title: 'Students Join & Form Teams', desc: 'Enter the session code, create a team, and receive starting Cloud Credits (CC).' },
              { step: '03', title: 'Live Auction Begins', desc: 'Cloud services go up for auction one-by-one. Teams bid with CC using a 10s/3s timer.' },
              { step: '04', title: 'Build Your Architecture', desc: 'Won services are added to your stack. Choose wisely to cover the case study requirements.' },
              { step: '05', title: 'Scores & Leaderboard', desc: 'AI evaluates each team\'s architecture. Coverage, correctness, efficiency — the best team wins!' },
            ].map((item, i) => (
              <motion.div
                key={i}
                variants={fadeInUp}
                className="glass-card"
                style={{ padding: '24px 32px', display: 'flex', gap: 24, alignItems: 'center' }}
              >
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '2rem',
                  fontWeight: 700,
                  color: 'rgba(108, 92, 231, 0.3)',
                  minWidth: 60,
                }}>
                  {item.step}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#e8e8f0', marginBottom: 4, fontFamily: 'var(--font-heading)' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#8b8ca7', lineHeight: 1.5 }}>{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer style={{
        position: 'relative',
        zIndex: 1,
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '24px 0',
        textAlign: 'center',
      }}>
        <p style={{ fontSize: '0.8rem', color: '#5a5b7a' }}>
          © {new Date().getFullYear()} CloudBid Arena · Gamified Cloud Architecture Platform
        </p>
      </footer>
    </main>
  );
}