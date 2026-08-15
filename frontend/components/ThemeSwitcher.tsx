'use client';

import { useState, useRef, useEffect } from 'react';
import { useTheme, THEMES, ThemeName } from '@/context/ThemeContext';
import { Palette, Check } from 'lucide-react';

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentTheme = THEMES.find(t => t.id === theme) || THEMES[0];

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-primary)',
          boxShadow: 'var(--card-shadow-sm)',
          borderRadius: 'var(--card-radius, 4px)',
          color: 'var(--text-primary)',
          fontSize: '0.85rem',
          fontFamily: 'var(--font-mono)',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          minHeight: 36,
        }}
        title="Change UI Theme"
      >
        <Palette size={15} color="var(--accent-coral)" />
        <span style={{ fontSize: '0.85rem' }}>{currentTheme.icon}</span>
        <span className="nav-label" style={{ fontWeight: 600 }}>{currentTheme.name}</span>
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 100,
            width: 260,
            maxWidth: '90vw',
            background: 'var(--bg-card)',
            border: '2px solid var(--border-primary)',
            boxShadow: 'var(--card-shadow-lg, 0 12px 32px rgba(0,0,0,0.5))',
            borderRadius: 'var(--card-radius, 6px)',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{
            padding: '6px 8px',
            fontSize: '0.7rem',
            fontFamily: 'var(--font-heading)',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: 1,
            borderBottom: '1px solid var(--border-primary)',
            marginBottom: 2,
          }}>
            Select Theme
          </div>

          {THEMES.map((t) => {
            const isSelected = t.id === theme;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setIsOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  background: isSelected ? 'var(--bg-tertiary)' : 'transparent',
                  border: isSelected ? '1px solid var(--accent-coral)' : '1px solid transparent',
                  borderRadius: 'var(--card-radius, 4px)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.1s ease',
                  width: '100%',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) e.currentTarget.style.background = 'var(--bg-secondary)';
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) e.currentTarget.style.background = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Color Swatch Dots */}
                  <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                    {t.previewColors.map((color, i) => (
                      <span
                        key={i}
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: color,
                          border: '1px solid rgba(0,0,0,0.2)',
                          display: 'inline-block',
                        }}
                      />
                    ))}
                  </div>

                  <div>
                    <div style={{
                      fontFamily: 'var(--font-body)',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      color: 'var(--text-primary)',
                      lineHeight: 1.2,
                    }}>
                      {t.icon} {t.name}
                    </div>
                    <div style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)',
                      marginTop: 2,
                    }}>
                      {t.description}
                    </div>
                  </div>
                </div>

                {isSelected && (
                  <Check size={16} color="var(--accent-coral)" style={{ flexShrink: 0 }} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
