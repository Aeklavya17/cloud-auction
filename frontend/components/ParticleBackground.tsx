'use client';

import { useRef, useEffect, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { sounds } from '@/lib/audio';
import { Sparkles, Coins } from 'lucide-react';

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  opacity: number;
  vy: number;
}

export default function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const [harvestedCC, setHarvestedCC] = useState(0);
  const [showHUD, setShowHUD] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    let mouse = { x: -1000, y: -1000 };
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    const themeConfigs: Record<string, {
      nodes: string[];
      lines: string;
      accent: string;
      bgAlpha: number;
    }> = {
      claude: {
        nodes: ['#ea7a76', '#f4a261', '#81c784', '#d97768', '#4dd0e1'],
        lines: 'rgba(234, 122, 118, 0.12)',
        accent: '#ea7a76',
        bgAlpha: 0.3,
      },
      gemini: {
        nodes: ['#7cacf8', '#c58af9', '#f28b82', '#81c995', '#78d9ec'],
        lines: 'rgba(124, 172, 248, 0.15)',
        accent: '#7cacf8',
        bgAlpha: 0.4,
      },
      cyber: {
        nodes: ['#00f2fe', '#ff007f', '#00ff88', '#ffe600'],
        lines: 'rgba(0, 242, 254, 0.22)',
        accent: '#00f2fe',
        bgAlpha: 0.45,
      },
      arcade: {
        nodes: ['#f4b41b', '#ef7d57', '#38b764', '#5fcde4', '#b13e53'],
        lines: 'rgba(244, 180, 27, 0.15)',
        accent: '#f4b41b',
        bgAlpha: 0.35,
      },
    };

    const config = themeConfigs[theme] || themeConfigs.claude;

    interface Node {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      pulse: number;
      rot: number;
      rotSpeed: number;
    }

    const nodes: Node[] = [];
    const nodeCount = Math.min(42, Math.floor(window.innerWidth / 30));

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: 2 + Math.random() * 3.5,
        color: config.nodes[Math.floor(Math.random() * config.nodes.length)],
        pulse: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
      });
    }

    // Helper: Draw 4-point Gemini Sparkle Star
    const drawGeminiStar = (cx: number, cy: number, size: number, color: string, rotation: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;

      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
        const aMid = a + Math.PI / 4;
        ctx.lineTo(Math.cos(aMid) * (size * 0.28), Math.sin(aMid) * (size * 0.28));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Floating text particle bursts
    const floatingTexts: FloatingText[] = [];
    const rewards = ['+50 CC', '+100 CC', '+250 CC', '★ Lambda', '★ Aurora', '★ S3', '★ Redis', '⚡ +500 CC'];

    const handleCanvasClick = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const rewardText = rewards[Math.floor(Math.random() * rewards.length)];
      const rewardColor = config.nodes[Math.floor(Math.random() * config.nodes.length)];

      floatingTexts.push({
        x,
        y,
        text: rewardText,
        color: rewardColor,
        opacity: 1,
        vy: -1.8 - Math.random() * 1.2,
      });

      // Spawn burst nodes
      for (let i = 0; i < 6; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 3;
        nodes.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.5,
          color: rewardColor,
          pulse: 0,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.05,
        });
      }

      if (nodes.length > 70) nodes.splice(0, nodes.length - 70);

      sounds.playCoin();
      const points = parseInt(rewardText.replace(/[^0-9]/g, '')) || 50;
      setHarvestedCC(prev => prev + points);
      setShowHUD(true);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    window.addEventListener('click', handleCanvasClick);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const draw = () => {
      time += 0.015;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Ambient Background Aura
      if (theme === 'gemini') {
        // Soft Gemini fluid ambient glow at top and mouse
        const grad = ctx.createRadialGradient(
          canvas.width * 0.5 + Math.sin(time * 0.5) * 150,
          canvas.height * 0.2 + Math.cos(time * 0.5) * 80,
          10,
          canvas.width * 0.5,
          canvas.height * 0.2,
          400
        );
        grad.addColorStop(0, 'rgba(197, 138, 249, 0.08)');
        grad.addColorStop(0.5, 'rgba(124, 172, 248, 0.04)');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (theme === 'cyber') {
        // Neon Cyber scanline sweep
        const cyberGrad = ctx.createLinearGradient(0, (time * 60) % canvas.height, 0, ((time * 60) % canvas.height) + 120);
        cyberGrad.addColorStop(0, 'transparent');
        cyberGrad.addColorStop(0.5, 'rgba(0, 242, 254, 0.03)');
        cyberGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = cyberGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 2. Background Grid
      ctx.fillStyle = config.lines;
      const step = 48;
      for (let x = 0; x < canvas.width; x += step) {
        for (let y = 0; y < canvas.height; y += step) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }

      // 3. Connect nodes & mouse
      for (let i = 0; i < nodes.length; i++) {
        const n1 = nodes[i];

        for (let j = i + 1; j < nodes.length; j++) {
          const n2 = nodes[j];
          const dx = n1.x - n2.x;
          const dy = n1.y - n2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 110) {
            ctx.strokeStyle = config.lines;
            ctx.globalAlpha = (1 - dist / 110) * 0.4;
            ctx.lineWidth = theme === 'cyber' ? 1.5 : 1;
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y);
            ctx.lineTo(n2.x, n2.y);
            ctx.stroke();
          }
        }

        const mdx = n1.x - mouse.x;
        const mdy = n1.y - mouse.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 140) {
          ctx.strokeStyle = config.accent;
          ctx.globalAlpha = (1 - mdist / 140) * 0.65;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(n1.x, n1.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();

          n1.vx -= (mdx / mdist) * 0.02;
          n1.vy -= (mdy / mdist) * 0.02;
        }

        n1.x += n1.vx;
        n1.y += n1.vy;
        n1.pulse += 0.03;
        n1.rot += n1.rotSpeed;

        if (n1.x < 0 || n1.x > canvas.width) n1.vx *= -1;
        if (n1.y < 0 || n1.y > canvas.height) n1.vy *= -1;

        // Draw node
        ctx.globalAlpha = config.bgAlpha + Math.sin(n1.pulse) * 0.2;
        ctx.fillStyle = n1.color;

        if (theme === 'gemini') {
          // 4-point Gemini sparkle star
          drawGeminiStar(n1.x, n1.y, Math.max(3, n1.radius * 2), n1.color, n1.rot);
        } else if (theme === 'cyber') {
          // Glowing electric diamond
          ctx.save();
          ctx.translate(n1.x, n1.y);
          ctx.rotate(n1.rot);
          ctx.shadowColor = n1.color;
          ctx.shadowBlur = 8;
          ctx.fillRect(-n1.radius, -n1.radius, n1.radius * 2, n1.radius * 2);
          ctx.restore();
        } else if (theme === 'arcade') {
          const s = Math.max(3, n1.radius * 1.5);
          ctx.fillRect(Math.floor(n1.x - s / 2), Math.floor(n1.y - s / 2), s, s);
        } else {
          ctx.beginPath();
          ctx.arc(n1.x, n1.y, n1.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Floating text bursts
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy;
        ft.opacity -= 0.015;

        if (ft.opacity <= 0) {
          floatingTexts.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = ft.opacity;
        ctx.fillStyle = ft.color;
        ctx.font = theme === 'arcade' ? '12px "Press Start 2P", cursive' : 'bold 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      }

      ctx.globalAlpha = 1;
      animFrame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('click', handleCanvasClick);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animFrame);
    };
  }, [theme]);

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {showHUD && (
        <div
          style={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 40,
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-coral)',
            borderRadius: 'var(--card-radius, 6px)',
            boxShadow: 'var(--card-shadow-lg)',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div style={{
            width: 24, height: 24,
            background: 'rgba(124, 172, 248, 0.15)',
            borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Sparkles size={14} color="var(--accent-coral)" />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Bonus CC Harvested
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent-coral)' }}>
              +{harvestedCC} CC
            </div>
          </div>
          <button
            onClick={() => setShowHUD(false)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: '0.8rem',
              padding: '2px 6px',
            }}
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
