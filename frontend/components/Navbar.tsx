'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, GraduationCap, Users, Gavel, Trophy, Settings, Menu, X, Volume2, VolumeX } from 'lucide-react';
import BrandLogo from './BrandLogo';
import ThemeSwitcher from './ThemeSwitcher';
import TestSetupButton from './TestSetupButton';
import { sounds } from '@/lib/audio';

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    setIsMuted(sounds.getMuted());
  }, []);

  const handleToggleSound = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
    if (!muted) sounds.playCoin();
  };

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-primary)',
        boxShadow: 'var(--card-shadow-sm)',
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }}
    >
      <div
        style={{
          maxWidth: 1360,
          margin: '0 auto',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 60,
        }}
      >
        {/* Brand Logo */}
        <BrandLogo size="md" />

        {/* Desktop Nav Links */}
        <div className="hidden md:flex" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 'var(--card-radius, 6px)',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? 'var(--accent-coral)' : 'var(--text-secondary)',
                  background: isActive ? 'rgba(234, 122, 118, 0.1)' : 'transparent',
                  border: isActive ? '1px solid var(--accent-coral)' : '1px solid transparent',
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Icon size={15} color={isActive ? 'var(--accent-coral)' : 'var(--text-muted)'} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Tools (Theme Switcher, Audio, Quick Setup, Mobile Toggle) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={handleToggleSound}
            style={{
              padding: '6px 10px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--card-radius, 4px)',
              color: isMuted ? 'var(--text-muted)' : 'var(--accent-coral)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 36,
              transition: 'all 0.15s ease',
            }}
            title={isMuted ? 'Unmute arcade sound effects' : 'Mute sound effects'}
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <ThemeSwitcher />
          
          <div className="hidden sm:block">
            <TestSetupButton />
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden"
            style={{
              padding: 8,
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--card-radius, 4px)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 36,
              minHeight: 36,
            }}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            borderTop: '1px solid var(--border-primary)',
            background: 'var(--bg-card)',
            padding: '12px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            boxShadow: 'var(--card-shadow-lg)',
          }}
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 'var(--card-radius, 6px)',
                  fontSize: '0.95rem',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? 'var(--accent-coral)' : 'var(--text-primary)',
                  background: isActive ? 'rgba(234, 122, 118, 0.12)' : 'transparent',
                  border: isActive ? '1px solid var(--accent-coral)' : '1px solid transparent',
                  textDecoration: 'none',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Icon size={18} color={isActive ? 'var(--accent-coral)' : 'var(--text-muted)'} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          
          <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-primary)', marginTop: 4 }}>
            <TestSetupButton />
          </div>
        </div>
      )}
    </nav>
  );
}
