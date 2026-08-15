'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, GraduationCap, Users, Gavel, Trophy, Settings, Zap } from 'lucide-react';
import TestSetupButton from './TestSetupButton';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/teacher', label: 'Teacher', icon: GraduationCap },
  { href: '/student', label: 'Student', icon: Users },
  { href: '/auction', label: 'Auction', icon: Gavel },
  { href: '/leaderboard', label: 'Ranks', icon: Trophy },
  { href: '/admin', label: 'Admin', icon: Settings },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(10, 11, 20, 0.8)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
      }}
    >
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #6c5ce7, #00cec9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Zap size={20} color="white" />
          </div>
          <span style={{
            fontSize: '1.15rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #6c5ce7 0%, #00cec9 50%, #fd79a8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontFamily: 'var(--font-heading)',
          }}>
            CloudBid Arena
          </span>
        </Link>

        {/* Nav Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 10,
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  color: isActive ? '#a29bfe' : '#8b8ca7',
                  background: isActive ? 'rgba(108, 92, 231, 0.1)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                  fontFamily: 'var(--font-heading)',
                }}
              >
                <Icon size={16} />
                <span className="nav-label">{item.label}</span>
              </Link>
            );
          })}
          <div style={{ width: 1, height: 24, background: 'rgba(255,255,255,0.1)', margin: '0 8px' }} />
          <TestSetupButton />
        </div>
      </div>
    </nav>
  );
}
