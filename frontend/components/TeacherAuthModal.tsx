'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, KeyRound, ShieldAlert, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface TeacherAuthModalProps {
  onAuthenticated: () => void;
}

const TEACHER_PASSCODES = ['TEACHER2026', 'CLOUDBID', 'ADMIN2026', 'TEACHER'];

export default function TeacherAuthModal({ onAuthenticated }: TeacherAuthModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = passcode.trim().toUpperCase();

    if (TEACHER_PASSCODES.includes(clean)) {
      try {
        sessionStorage.setItem('cloudbid_teacher_auth', 'true');
      } catch {}
      toast.success('Instructor verified!');
      onAuthenticated();
    } else {
      setError(true);
      toast.error('Invalid Teacher Passcode');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(5, 8, 5, 0.85)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--card-radius, 8px)',
          boxShadow: 'var(--card-shadow-lg)',
          padding: 32,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            margin: '0 auto 16px',
            background: 'rgba(234, 122, 118, 0.1)',
            border: '1px solid var(--accent-coral)',
            borderRadius: 'var(--card-radius, 6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Lock size={26} color="var(--accent-coral)" />
        </div>

        <h2
          style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-heading)',
            marginBottom: 6,
          }}
        >
          Instructor <span style={{ color: 'var(--accent-coral)' }}>Access Gate</span>
        </h2>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            marginBottom: 24,
            lineHeight: 1.5,
          }}
        >
          This area is restricted to teachers and session hosts to prevent unauthorized session creation.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ position: 'relative' }}>
            <input
              type="password"
              className="input-glass"
              placeholder="Enter Instructor PIN"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setError(false);
              }}
              autoFocus
              style={{
                textAlign: 'center',
                letterSpacing: 4,
                fontSize: '1.1rem',
                fontWeight: 700,
                borderColor: error ? 'var(--accent-red)' : undefined,
              }}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            Unlock Console <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: 20, fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          🔒 Default Passcode: <strong>TEACHER2026</strong>
        </div>
      </motion.div>
    </div>
  );
}
