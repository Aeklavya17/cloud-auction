'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, KeyRound, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';

interface TeacherAuthModalProps {
  onAuthenticated: (pin: string) => void;
}

export default function TeacherAuthModal({ onAuthenticated }: TeacherAuthModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  // Verified by the server, not against a list in this bundle. The PIN is also kept for
  // the duration of the tab so /auction can claim the session's host token with it.
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = passcode.trim();
    if (!clean || checking) return;

    setChecking(true);
    try {
      await api.verifyTeacherPin(clean);
      try {
        sessionStorage.setItem('cloudbid_teacher_auth', 'true');
        sessionStorage.setItem('cloudbid_teacher_pin', clean);
      } catch {}
      toast.success('Instructor verified!');
      onAuthenticated(clean);
    } catch (err: any) {
      setError(true);
      toast.error(err?.message || 'Invalid Teacher PIN');
    } finally {
      setChecking(false);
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
              disabled={checking}
              style={{
                textAlign: 'center',
                letterSpacing: 4,
                fontSize: '1.1rem',
                fontWeight: 700,
                borderColor: error ? 'var(--accent-red)' : undefined,
              }}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={checking}>
            {checking ? (
              <>
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  style={{ display: 'flex' }}
                >
                  <Loader2 size={16} />
                </motion.span>
                Verifying…
              </>
            ) : (
              <>
                Unlock Console <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
