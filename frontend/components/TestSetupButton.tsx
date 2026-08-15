'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Zap } from 'lucide-react';

export default function TestSetupButton() {
  const [loading, setLoading] = useState(false);

  const handleTestSetup = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/test/setup', {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          `Test Environment Ready!\nSession Code: ${data.session.code}`,
          { duration: 8000 }
        );
        console.log("--- TEST ENVIRONMENT DATA ---", data);
      } else {
        toast.error('Test setup failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to connect to backend for test setup');
    }
    setLoading(false);
  };

  return (
    <button
      onClick={handleTestSetup}
      disabled={loading}
      style={{
        padding: '6px 12px',
        background: 'var(--bg-secondary)',
        border: '1px solid var(--accent-gold, #f4a261)',
        boxShadow: 'var(--card-shadow-sm)',
        borderRadius: 'var(--card-radius, 4px)',
        color: 'var(--accent-gold, #f4a261)',
        fontSize: '0.8rem',
        fontWeight: 600,
        fontFamily: 'var(--font-mono)',
        cursor: loading ? 'not-allowed' : 'pointer',
        transition: 'all 0.15s ease',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        minHeight: 36,
      }}
      title="Create instant test session with loaded case study"
    >
      <Zap size={14} color="var(--accent-gold, #f4a261)" />
      <span>{loading ? 'Setting up...' : 'Quick Test'}</span>
    </button>
  );
}
