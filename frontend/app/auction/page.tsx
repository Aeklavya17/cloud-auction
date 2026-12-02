'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gavel, Zap, TrendingUp, Volume2, VolumeX, Crown, AlertTriangle, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import AuctionTimer from '@/components/AuctionTimer';
import ServiceCard from '@/components/ServiceCard';
import TeacherAuthModal from '@/components/TeacherAuthModal';
import { api } from '@/lib/api';
import { getSocket, initSocket, disconnectSocket, placeBid as emitBid, startAuction as emitStart, teamCredentialKey } from '@/lib/socket';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

import { sounds } from '@/lib/audio';

interface BidEntry {
  teamName: string;
  amount: number;
  timestamp: string;
  auctionItemId: string;
}

export default function AuctionPage() {
  const router = useRouter();
  const [sessionCode, setSessionCode] = useState('');
  const [teamId, setTeamId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [currentCC, setCurrentCC] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);
  const [isTeamVerified, setIsTeamVerified] = useState(false);
  // Host access is granted by the server, never inferred from the URL. 'denied' means we
  // could not present a valid host token for this session.
  const [hostState, setHostState] = useState<'idle' | 'checking' | 'authorized' | 'denied'>('idle');
  const [showHostLogin, setShowHostLogin] = useState(false);

  const [auctionItems, setAuctionItems] = useState<any[]>([]);
  const [activeItem, setActiveItem] = useState<any>(null);
  const [bidFeed, setBidFeed] = useState<BidEntry[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [caseStudy, setCaseStudy] = useState<any>(null);
  const [isCaseStudyExpanded, setIsCaseStudyExpanded] = useState(false);

  // Timer state
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerTotal, setTimerTotal] = useState(10000);
  const [isUrgent, setIsUrgent] = useState(false);
  const [countdownEnd, setCountdownEnd] = useState(0);
  const hasEnded = useRef(false);

  // Quick join form
  const [joinSessionCode, setJoinSessionCode] = useState('');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [joinTeamName, setJoinTeamName] = useState('');

  const hasAutoConnected = useRef(false);
  const liveHostToken = useRef('');

  // The session's host token authorizes every teacher-only auction control. It is handed
  // out once at session creation; on a reload we re-claim it with the instructor PIN that
  // /teacher stored. Anyone without either gets a student view.
  const resolveHostToken = async (code: string, verifiedPin?: string): Promise<string> => {
    let pin = verifiedPin;
    if (!pin) {
      try {
        const cached = sessionStorage.getItem(`cloudbid_host_${code}`);
        if (cached) return cached;
        pin = sessionStorage.getItem('cloudbid_teacher_pin') || undefined;
      } catch {}
    }
    if (!pin) return '';
    const { hostToken } = await api.claimHostToken(code, pin);
    if (hostToken) {
      try { sessionStorage.setItem(`cloudbid_host_${code}`, hostToken); } catch {}
    }
    return hostToken || '';
  };

  const connectToSession = useCallback(async (overrideCode?: string, overrideTId?: string, overrideTName?: string, verifiedPin?: string) => {
    const finalCode = (overrideCode ?? joinSessionCode).trim();
    const finalTId = typeof overrideTId === 'string' ? overrideTId : joinTeamId;
    const finalTName = typeof overrideTName === 'string' ? overrideTName : joinTeamName;

    if (!finalCode) return toast.error('Enter session code');

    // No team id means this visitor is claiming to be the host. Prove it before showing
    // any controls — the session code alone is known to the whole class.
    const isHostAttempt = !finalTId;
    let hostToken = '';
    if (isHostAttempt) {
      setHostState('checking');
      try {
        hostToken = await resolveHostToken(finalCode, verifiedPin);
      } catch (error) {
        if (verifiedPin) toast.error(error instanceof Error ? error.message : 'Unable to open the auction');
      }
      if (!hostToken) {
        setHostState('denied');
        return;
      }
    }

    setSessionCode(finalCode);
    setTeamId(finalTId);
    setTeamName(finalTName);
    liveHostToken.current = hostToken;

    disconnectSocket();
    setIsConnected(false);
    setIsTeamVerified(false);
    let teamToken: string | undefined;
    if (finalTId) {
      try { teamToken = localStorage.getItem(teamCredentialKey(finalCode, finalTId)) || undefined; } catch {}
    }
    const socket = initSocket(finalCode, isHostAttempt ? { hostToken } : { teamId: finalTId, teamToken });

    socket.on('joinedSession', () => {
      setIsConnected(true);
      toast.success('Connected to auction arena!');
    });

    // Only the server can turn the console on.
    socket.on('hostAuthenticated', () => {
      setIsTeacher(true);
      setHostState('authorized');
    });

    socket.on('teamIdentified', ({ teamName: identifiedName }) => {
      setTeamName(identifiedName);
      setIsTeamVerified(true);
    });

    socket.on('disconnect', () => setIsTeamVerified(false));

    socket.on('authError', (data: any) => {
      toast.error(data?.message || 'Not authorized');
      if (isHostAttempt) {
        setIsTeacher(false);
        setHostState('denied');
        // A stale token from a deleted or recreated session would otherwise fail forever.
        try { sessionStorage.removeItem(`cloudbid_host_${finalCode}`); } catch {}
      } else {
        setIsTeamVerified(false);
      }
    });

    socket.on('auctionStarted', (data: any) => {
      setActiveItem(data.item);
      setTimerTotal(data.timerDuration);
      setTimerRemaining(data.timerDuration);
      setCountdownEnd(Date.now() + data.timerDuration);
      sounds.playBid();
      toast('🎯 Auction started!', { icon: '🔔' });
    });

    socket.on('bidPlaced', (data: BidEntry) => {
      setBidFeed(prev => [data, ...prev].slice(0, 20));
      sounds.playBid();
      if (data.teamName !== finalTName) {
        toast(`${data.teamName} bid ${data.amount} CC`, { icon: '💰' });
      }
    });

    socket.on('auctionItemUpdated', (item: any) => {
      setActiveItem((prev: any) => prev?.id === item.id ? { ...prev, ...item } : prev);
      setAuctionItems(prev => prev.map(i => i.id === item.id ? { ...i, ...item } : i));
    });

    socket.on('timerReset', ({ timerDuration }) => {
      setTimerTotal(timerDuration);
      setCountdownEnd(Date.now() + timerDuration);
    });

    socket.on('saleInitiated', (data: any) => {
      setTimerTotal(data.timerDuration);
      setTimerRemaining(data.timerDuration);
      setCountdownEnd(Date.now() + data.timerDuration);
      sounds.vibrateFinalCall();
      sounds.playTick(true);
      toast('Final call!', { icon: '⏳' });
    });

    socket.on('itemSold', (data: any) => {
      sounds.playVictory();
      toast.success(`${data.serviceName} SOLD to ${data.teamName} for ${data.pricePaid} CC! 🎉`);
      setActiveItem(null);
      setTimerRemaining(0);
      setCountdownEnd(0);
      setAuctionItems(prev => prev.map(i => i.id === data.auctionItemId ? { ...i, status: 'sold', leadingTeamName: data.teamName, currentPrice: data.pricePaid } : i));
    });

    socket.on('itemUnsold', (data: any) => {
      sounds.playBid();
      toast(`${data.serviceName} went unsold`, { icon: '⏭️' });
      setActiveItem(null);
      setTimerRemaining(0);
      setCountdownEnd(0);
      setAuctionItems(prev => prev.map(i => i.id === data.auctionItemId ? { ...i, status: 'unsold' } : i));
    });

    socket.on('teamCCUpdated', (data: any) => {
      if (data.teamId === finalTId) {
        setCurrentCC(data.currentCC);
      }
    });

    socket.on('bidError', (data: any) => {
      toast.error(data.message);
    });

    // Surfaces the one-item-at-a-time rule to the teacher, among other start failures.
    socket.on('auctionError', (data: any) => {
      toast.error(data?.message || 'Auction action failed');
    });

    socket.on('auctionEnded', () => {
      if (hasEnded.current) return;
      hasEnded.current = true;
      sounds.playVictory();
      toast.success('Auction has ended!');
      if (!finalTId) {
        router.push('/leaderboard?session=' + finalCode);
      } else {
        router.push('/results?session=' + finalCode + '&teamId=' + finalTId);
      }
    });

    loadItems(finalCode);
  }, [joinSessionCode, joinTeamId, joinTeamName, router]);

  useEffect(() => {
    if (typeof window !== 'undefined' && !hasAutoConnected.current) {
      const params = new URLSearchParams(window.location.search);
      const sessionParam = params.get('session');
      
      if (sessionParam) {
        hasAutoConnected.current = true;
        const teamIdParam = params.get('teamId') || '';
        const teamNameParam = params.get('teamName') || '';
        const ccParam = params.get('cc');

        setJoinSessionCode(sessionParam);
        setJoinTeamId(teamIdParam);
        setJoinTeamName(teamNameParam);
        if (ccParam) setCurrentCC(Number(ccParam));
        
        connectToSession(sessionParam, teamIdParam, teamNameParam);
      }
    }
  }, [connectToSession]);

  useEffect(() => {
    if (!isConnected || !sessionCode) return;
    const controller = new AbortController();
    let revision = '';
    let retry: ReturnType<typeof setTimeout>;

    async function sync() {
      let delay = 3000;
      try {
        const state = await api.getLiveAuction(sessionCode, teamId, revision, liveHostToken.current, controller.signal);
        if (controller.signal.aborted) return;
        if (state.status === 'completed') {
          if (!hasEnded.current) {
            hasEnded.current = true;
            const query = new URLSearchParams({ session: sessionCode });
            if (teamId) query.set('teamId', teamId);
            router.push(`${teamId ? '/results' : '/leaderboard'}?${query}`);
          }
          return;
        }
        const active = state.items.find((item: { status: string }) => item.status === 'active');
        setAuctionItems(state.items);
        setActiveItem(active || null);
        if (state.currentCC !== null) setCurrentCC(state.currentCC);
        if (state.bids) {
          setBidFeed(state.bids.map((bid: Omit<BidEntry, 'timestamp'> & { createdAt: string }) => ({
            ...bid, timestamp: bid.createdAt,
          })));
        }
        revision = state.revision;
        setTimerTotal(active?.salePending ? 5000 : 30000);
        setCountdownEnd(active?.timerEndsAt ? Date.now() + active.timerEndsAt - state.serverTime : 0);
        delay = active ? 1500 : 3000;
      } catch {
        delay = 5000;
      }
      if (!controller.signal.aborted) retry = setTimeout(sync, delay);
    }

    void sync();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [isConnected, router, sessionCode, teamId]);

  useEffect(() => {
    let lastSecond = -1;
    const tick = () => {
      const remaining = Math.max(0, countdownEnd - Date.now());
      const second = Math.ceil(remaining / 1000);
      setTimerRemaining(remaining);
      setIsUrgent(remaining > 0 && remaining <= 3000);
      if (second > 0 && second <= 3 && second !== lastSecond && soundEnabled) sounds.playTick(true);
      lastSecond = second;
    };
    tick();
    if (!countdownEnd) return;
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [countdownEnd, soundEnabled]);

  const loadItems = async (code: string) => {
    try {
      const session = await api.getSession(code);
      if (session?.id) {
        const scs = await api.getSessionCaseStudies(session.id);
        if (scs.length > 0) {
          if (scs[0].caseStudy) {
            setCaseStudy(scs[0].caseStudy);
          }
        }
      }
    } catch {
      console.log('No items yet');
    }
  };

  const getNextBidAmount = (currentPrice: number) => {
    if (currentPrice < 600) return currentPrice + 50;
    if (currentPrice < 1500) return currentPrice + 100;
    if (currentPrice < 3000) return currentPrice + 250;
    return currentPrice + 500;
  };

  const handleBid = () => {
    if (!activeItem || !teamId) return;
    const currentPrice = activeItem.currentPrice || activeItem.basePrice || 0;
    const amount = getNextBidAmount(currentPrice);
    if (amount > currentCC) return toast.error('Insufficient CC balance');
    emitBid({ sessionCode, auctionItemId: activeItem.id, teamId, teamName, amount });
  };

  const handleStartAuction = (itemId: string) => {
    emitStart(sessionCode, itemId);
  };

  const handleInitiateSale = (itemId: string) => {
    const socket = getSocket();
    if (socket) socket.emit('initiateSale', { sessionCode, auctionItemId: itemId });
  };

  const handleMarkUnsold = (itemId: string) => {
    const socket = getSocket();
    if (socket) socket.emit('markUnsold', { sessionCode, auctionItemId: itemId });
  };

  const handleEndAuction = async () => {
    // sessionId is derived from the authenticated socket server-side, so there is nothing
    // to send but the room code.
    const socket = getSocket();
    if (socket) socket.emit('endAuction', { sessionCode });
  };

  useEffect(() => {
    return () => disconnectSocket();
  }, []);

  // Claimed to be the host but could not present a valid host token. Previously this exact
  // state — a session code with no teamId — rendered the full instructor console.
  if (hostState === 'denied') {
    return (
      <main className="page-container">
        {showHostLogin && <TeacherAuthModal onAuthenticated={pin => {
          setShowHostLogin(false);
          void connectToSession(undefined, '', '', pin);
        }} />}
        <Navbar />
        <div className="content-wrapper" style={{ paddingTop: 100, paddingBottom: 80 }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 460, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{
                width: 56, height: 56, margin: '0 auto 16px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--accent-red)',
                borderRadius: 'var(--card-radius, 4px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: 'var(--card-shadow)',
              }}>
                <AlertTriangle size={28} color="var(--accent-red)" />
              </div>
              <h1 className="section-title">
                Host Access <span style={{ color: 'var(--accent-red)' }}>Required</span>
              </h1>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                Enter the teacher PIN to host this session.
              </p>
            </div>

            <GlassCard>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  If you are a student, join with your team from the student page — you will
                  get the bidding view for your team.
                </p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  If you are the instructor, verify your PIN here to open the host controls.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="btn-primary" onClick={() => router.push('/student')} style={{ flex: 1, minWidth: 140 }}>
                    Join as a Team
                  </button>
                  <button className="btn-secondary" onClick={() => setShowHostLogin(true)} style={{ flex: 1, minWidth: 140 }}>
                    Enter Teacher PIN
                  </button>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    );
  }

  // Not connected yet — show join form
  if (!isConnected) {
    return (
      <main className="page-container">
        <Navbar />
        <div className="content-wrapper" style={{ paddingTop: 100, paddingBottom: 80 }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 460, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{
                width: 56, height: 56, margin: '0 auto 16px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--accent-coral)',
                borderRadius: 'var(--card-radius, 4px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: 'var(--card-shadow)',
              }}>
                <Gavel size={28} color="var(--accent-coral)" />
              </div>
              <h1 className="section-title">
                Live Auction <span style={{ color: 'var(--accent-coral)' }}>Arena</span>
              </h1>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                Enter your session code to connect to the bidding floor.
              </p>
            </div>

            <GlassCard>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="input-label">Session Code</label>
                  <input
                    className="input-glass"
                    placeholder="e.g. CLOUD2026"
                    value={joinSessionCode}
                    onChange={e => setJoinSessionCode(e.target.value.toUpperCase())}
                    style={{ textAlign: 'center', letterSpacing: 2, fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label className="input-label">Team ID</label>
                  <input
                    className="input-glass"
                    placeholder="e.g. TM-101"
                    value={joinTeamId}
                    onChange={e => setJoinTeamId(e.target.value)}
                  />
                </div>
                <div>
                  <label className="input-label">Team Name</label>
                  <input
                    className="input-glass"
                    placeholder="e.g. Cloud Architects"
                    value={joinTeamName}
                    onChange={e => setJoinTeamName(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => connectToSession()}
                  className="btn-primary"
                  style={{ width: '100%', marginTop: 8 }}
                >
                  <Zap size={16} /> Enter Arena
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    );
  }

  // Connected — Full Arena View
  return (
    <main className="page-container">
      <Navbar />
      <div style={{ paddingTop: 60, minHeight: '100vh' }}>
        
        {/* Top Info Bar */}
        <div
          style={{
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-primary)',
            padding: '10px 16px',
            position: 'sticky',
            top: 60,
            zIndex: 30,
          }}
        >
          <div
            style={{
              maxWidth: 1360,
              margin: '0 auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Session</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{sessionCode}</div>
              </div>
              {teamName && (
                <div>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Team</span>
                  <div style={{ fontWeight: 700, color: 'var(--accent-coral)', fontSize: '0.95rem' }}>{teamName}</div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {teamId && (
                <div
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--accent-coral)',
                    borderRadius: 'var(--card-radius, 4px)',
                    padding: '4px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Zap size={15} color="var(--accent-coral)" />
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                    {currentCC} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CC</span>
                  </span>
                </div>
              )}
              
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--card-radius, 4px)',
                  padding: 6,
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                }}
                title={soundEnabled ? 'Mute' : 'Unmute'}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* Case Study Collapsible Card */}
        {caseStudy && (
          <div style={{ maxWidth: 1360, margin: '14px auto 0', padding: '0 16px' }}>
            <div
              className="theme-card"
              style={{
                padding: '12px 18px',
                cursor: 'pointer',
              }}
              onClick={() => setIsCaseStudyExpanded(!isCaseStudyExpanded)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={18} color="var(--accent-coral)" />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                      {caseStudy.title}
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Click to {isCaseStudyExpanded ? 'collapse' : 'view'} case study details
                    </div>
                  </div>
                </div>
                {isCaseStudyExpanded ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
              </div>

              <AnimatePresence>
                {isCaseStudyExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div
                      style={{
                        marginTop: 14,
                        paddingTop: 14,
                        borderTop: '1px solid var(--border-primary)',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.6,
                        fontSize: '0.9rem',
                        whiteSpace: 'pre-wrap',
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      {caseStudy.rawText}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Main Grid: Left Bidding Floor + Right Battle Log */}
        <div
          style={{
            maxWidth: 1360,
            margin: '0 auto',
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 20,
          }}
        >
          {/* Left Column — Active Item & Catalog */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, gridColumn: 'span 2 / span 2' }} className="lg:grid-cols-2">
            
            {/* Active Auction Card */}
            {activeItem && (
              <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                <div
                  className="theme-card"
                  style={{
                    padding: 0,
                    overflow: 'hidden',
                    borderColor: 'var(--accent-coral)',
                    boxShadow: 'var(--card-shadow-lg)',
                  }}
                >
                  {/* Urgency Alert Bar */}
                  {isUrgent && (
                    <div
                      style={{
                        background: 'rgba(229, 115, 115, 0.15)',
                        borderBottom: '1px solid var(--accent-red)',
                        padding: '8px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <AlertTriangle size={16} color="var(--accent-red)" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-red)', fontFamily: 'var(--font-mono)', letterSpacing: 1 }}>
                        GOING, GOING... LAST CALL!
                      </span>
                    </div>
                  )}

                  <div
                    style={{
                      padding: 20,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 24,
                      flexWrap: 'wrap',
                    }}
                  >
                    {/* Timer Ring */}
                    <AuctionTimer remaining={timerRemaining} total={timerTotal} isUrgent={isUrgent} size={110} />

                    {/* Active Item Details */}
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span className={`provider-tag provider-${activeItem.serviceProvider?.toLowerCase()}`}>
                          {activeItem.serviceProvider}
                        </span>
                        <span className="badge-category">
                          {activeItem.serviceCategory}
                        </span>
                        {isTeacher && activeItem.isOptimal !== undefined && (
                          <span
                            style={{
                              padding: '2px 8px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: activeItem.isOptimal ? 'rgba(129, 199, 132, 0.15)' : 'rgba(229, 115, 115, 0.15)',
                              color: activeItem.isOptimal ? 'var(--accent-green)' : 'var(--accent-red)',
                              border: `1px solid ${activeItem.isOptimal ? 'var(--accent-green)' : 'var(--accent-red)'}`,
                              borderRadius: 'var(--card-radius, 4px)',
                              fontFamily: 'var(--font-mono)',
                              marginLeft: 'auto',
                            }}
                          >
                            {activeItem.isOptimal ? '★ OPTIMAL' : '⚠ DISTRACTOR'}
                          </span>
                        )}
                      </div>

                      <h2
                        style={{
                          fontSize: '1.25rem',
                          fontWeight: 800,
                          fontFamily: 'var(--font-heading)',
                          color: 'var(--text-primary)',
                          marginBottom: 4,
                        }}
                      >
                        {activeItem.serviceName}
                      </h2>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.4 }}>
                        {activeItem.serviceDescription}
                      </p>

                      {/* Current Bid & Leading info */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Current Bid</span>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                            {activeItem.currentPrice} <span style={{ fontSize: '0.85rem' }}>CC</span>
                          </div>
                        </div>
                        {activeItem.leadingTeamName && (
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Leading</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-green)', fontWeight: 700, fontSize: '1rem', fontFamily: 'var(--font-mono)' }}>
                              <Crown size={16} /> {activeItem.leadingTeamName}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bid Actions */}
                      {teamId && (
                        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {activeItem.leadingTeamId === teamId ? (
                            <button disabled className="btn-secondary" style={{ width: '100%', opacity: 0.8, cursor: 'not-allowed' }}>
                              <Crown size={16} color="var(--accent-gold)" /> You are the highest bidder
                            </button>
                          ) : (
                            <button onClick={handleBid} disabled={!isTeamVerified} className="btn-primary" style={{ width: '100%' }}>
                              <Gavel size={16} /> Place Next Bid: {getNextBidAmount(activeItem.currentPrice || activeItem.basePrice || 0)} CC
                            </button>
                          )}
                        </div>
                      )}

                      {/* Teacher Actions */}
                      {isTeacher && (
                        <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <button onClick={() => handleInitiateSale(activeItem.id)} className="btn-primary" style={{ flex: 1, minWidth: 120 }}>
                            Final Call (Sell)
                          </button>
                          <button
                            onClick={() => handleMarkUnsold(activeItem.id)}
                            disabled={Boolean(activeItem.leadingTeamId || activeItem.bidCount > 0)}
                            title="Only items without bids can be marked unsold"
                            className="btn-danger"
                            style={{ flex: 1, minWidth: 120 }}
                          >
                            Skip / Unsold
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Catalog Items Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 className="section-title" style={{ fontSize: '1.1rem', marginBottom: 0 }}>
                  Auction Catalog ({auctionItems.length})
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AnimatePresence>
                  {auctionItems.map((item, i) => (
                    <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                      <ServiceCard
                        name={item.serviceName}
                        provider={item.serviceProvider}
                        category={item.serviceCategory}
                        description={item.serviceDescription}
                        currentPrice={item.currentPrice}
                        basePrice={item.basePrice}
                        leadingTeamName={item.leadingTeamName}
                        bidCount={item.bidCount}
                        status={item.status}
                        isActive={activeItem?.id === item.id}
                        isOptimal={item.isOptimal}
                        isTeacher={isTeacher}
                        onBid={isTeacher && item.status === 'pending' ? () => handleStartAuction(item.id) : undefined}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>

                {auctionItems.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', border: '1px dashed var(--border-primary)', borderRadius: 'var(--card-radius)' }}>
                    <Gavel size={36} style={{ opacity: 0.3, marginBottom: 8 }} />
                    <p>No auction items loaded yet. The teacher must upload a case study.</p>
                  </div>
                )}

                {isTeacher && auctionItems.length > 0 && !activeItem && (
                  <button onClick={handleEndAuction} className="btn-danger" style={{ marginTop: 16, width: '100%' }}>
                    ■ End Auction & Compute Results
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column — Battle Log Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="theme-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, borderBottom: '1px solid var(--border-primary)', paddingBottom: 10 }}>
                <TrendingUp size={16} color="var(--accent-coral)" />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                  Live Battle Feed
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 440, overflowY: 'auto' }}>
                <AnimatePresence>
                  {bidFeed.map((bid, i) => (
                    <motion.div
                      key={`${bid.timestamp}-${i}`}
                      initial={{ opacity: 0, x: 15 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bid-entry"
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{bid.teamName}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-gold)' }}>{bid.amount} CC</span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {bidFeed.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px 0', fontSize: '0.85rem' }}>
                    No bids recorded yet. Bids will stream here live.
                  </p>
                )}
              </div>
            </div>

            {/* Arena Status Badge */}
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--card-radius, 4px)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)' }} />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                Arena connected · {sessionCode}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
