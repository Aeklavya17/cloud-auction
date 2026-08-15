'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';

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
        borderRadius: '8px',
        background: 'linear-gradient(135deg, rgba(108, 92, 231, 0.2), rgba(0, 206, 201, 0.2))',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        color: '#e8e8f0',
        fontSize: '0.8rem',
        fontWeight: 600,
        fontFamily: 'var(--font-heading)',
        cursor: loading ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)')}
      onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)')}
    >
      ⚡ <span className="nav-label">{loading ? 'Setting up...' : 'Quick Test Setup'}</span>
    </button>
  );
}
