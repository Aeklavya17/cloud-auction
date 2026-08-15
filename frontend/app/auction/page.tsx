'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gavel, Zap, TrendingUp, Clock, Volume2, VolumeX, Crown, AlertTriangle, FileText } from 'lucide-react';
import Navbar from '@/components/Navbar';
import GlassCard from '@/components/GlassCard';
import AuctionTimer from '@/components/AuctionTimer';
import ServiceCard from '@/components/ServiceCard';
import { api } from '@/lib/api';
import { getSocket, initSocket, disconnectSocket, placeBid as emitBid, startAuction as emitStart } from '@/lib/socket';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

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

  // Quick join form
  const [joinSessionCode, setJoinSessionCode] = useState('');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [joinTeamName, setJoinTeamName] = useState('');

  const hasAutoConnected = useRef(false);

  const connectToSession = useCallback((overrideCode?: string | any, overrideTId?: string | any, overrideTName?: string | any) => {
    // React events pass the event object, so ensure we check if it's a string
    const finalCode = typeof overrideCode === 'string' ? overrideCode : joinSessionCode;
    const finalTId = typeof overrideTId === 'string' ? overrideTId : joinTeamId;
    const finalTName = typeof overrideTName === 'string' ? overrideTName : joinTeamName;

    if (!finalCode) return toast.error('Enter session code');

    setSessionCode(finalCode);
    setTeamId(finalTId);
    setTeamName(finalTName);
    setIsTeacher(!finalTId);

    const socket = initSocket(finalCode);

    socket.on('joinedSession', () => {
      setIsConnected(true);
      toast.success('Connected to auction!');
    });

    socket.on('auctionStarted', (data: any) => {
      setActiveItem(data.item);
      setTimerTotal(data.timerDuration);
      setTimerRemaining(data.timerDuration);
      toast('🎯 Auction started!', { icon: '🔔' });
    });

    socket.on('bidPlaced', (data: BidEntry) => {
      setBidFeed(prev => [data, ...prev].slice(0, 20));
      if (data.teamName !== joinTeamName) {
        toast(`${data.teamName} bid ${data.amount} CC`, { icon: '💰' });
      }
    });

    socket.on('auctionItemUpdated', (item: any) => {
      setActiveItem((prev: any) => prev?.id === item.id ? { ...prev, ...item } : prev);
      setAuctionItems(prev => prev.map(i => i.id === item.id ? { ...i, ...item } : i));
    });

    socket.on('timerTick', (data: any) => {
      setTimerRemaining(data.remaining);
      setTimerTotal(data.total);
      setIsUrgent(data.isUrgent);
    });

    socket.on('saleInitiated', (data: any) => {
      setTimerTotal(data.timerDuration);
      setTimerRemaining(data.timerDuration);
      toast('Final call!', { icon: '⏳' });
    });

    socket.on('timerReset', () => {
      // no longer used, but keep for fallback
      setTimerTotal(3000);
    });

    socket.on('itemSold', (data: any) => {
      toast.success(`${data.serviceName} SOLD to ${data.teamName} for ${data.pricePaid} CC! 🎉`);
      setActiveItem(null);
      setTimerRemaining(0);
      setAuctionItems(prev => prev.map(i => i.id === data.auctionItemId ? { ...i, status: 'sold', leadingTeamName: data.teamName, currentPrice: data.pricePaid } : i));
    });

    socket.on('itemUnsold', (data: any) => {
      toast(`${data.serviceName} went unsold`, { icon: '⏭️' });
      setActiveItem(null);
      setTimerRemaining(0);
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

    socket.on('auctionEnded', (data: any) => {
      toast.success('Auction has ended!');
      if (!finalTId) { // isTeacher
        router.push('/leaderboard?session=' + finalCode);
      } else {
        router.push('/results?session=' + finalCode + '&teamId=' + finalTId);
      }
    });

    // Load auction items and case study
    loadItems(finalCode);
  }, [joinSessionCode, joinTeamId, joinTeamName]);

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
        
        // Let react update state, but connect immediately using the params
        connectToSession(sessionParam, teamIdParam, teamNameParam);
      }
    }
  }, [connectToSession]);

  const loadItems = async (code: string) => {
    try {
      const session = await api.getSession(code);
      if (session?.id) {
        const scs = await api.getSessionCaseStudies(session.id);
        if (scs.length > 0) {
          if (scs[0].caseStudy) {
            setCaseStudy(scs[0].caseStudy);
          }
          if (scs[0].auctionItems) {
            setAuctionItems(scs[0].auctionItems);
          }
        }
      }
    } catch (e) {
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
    
    if (amount > currentCC) return toast.error('Insufficient CC');

    emitBid({ sessionCode, auctionItemId: activeItem.id, teamId, teamName, amount });
  };

  const handleStartAuction = (itemId: string) => {
    emitStart(sessionCode, itemId);
  };

  const handleInitiateSale = (itemId: string) => {
    const socket = getSocket();
    if (socket) {
      socket.emit('initiateSale', { sessionCode, auctionItemId: itemId });
    }
  };

  const handleMarkUnsold = (itemId: string) => {
    const socket = getSocket();
    if (socket) {
      socket.emit('markUnsold', { sessionCode, auctionItemId: itemId });
    }
  };

  const handleEndAuction = async () => {
    const session = await api.getSession(sessionCode);
    if (session?.id) {
      const socket = getSocket();
      if (socket) {
        socket.emit('endAuction', { sessionCode, sessionId: session.id });
      }
    }
  };

  useEffect(() => {
    return () => disconnectSocket();
  }, []);

  // Not connected yet — show join form
  if (!isConnected) {
    return (
      <main className="page-container">
        <Navbar />
        <div className="content-wrapper" style={{ paddingTop: 96, paddingBottom: 80 }}>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 480, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
              <div style={{
                width: 64, height: 64, borderRadius: 16, margin: '0 auto 16px',
                background: 'linear-gradient(135deg, #fd79a8, #e84393)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(253, 121, 168, 0.3)',
              }}>
                <Gavel size={32} color="white" />
              </div>
              <h1 style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                <span className="gradient-text">Live Auction</span> Arena
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>Connect to a session to start bidding</p>
            </div>

            <GlassCard>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="input-label">Session Code</label>
                  <input className="input-glass" placeholder="CLOUD2026" value={joinSessionCode} onChange={e => setJoinSessionCode(e.target.value.toUpperCase())} style={{ fontFamily: 'var(--font-mono)', textAlign: 'center', letterSpacing: 3 }} />
                </div>
                <div>
                  <label className="input-label">Team ID (leave empty if teacher)</label>
                  <input className="input-glass" placeholder="Your team ID" value={joinTeamId} onChange={e => setJoinTeamId(e.target.value)} />
                </div>
                <div>
                  <label className="input-label">Team Name</label>
                  <input className="input-glass" placeholder="Your team name" value={joinTeamName} onChange={e => setJoinTeamName(e.target.value)} />
                </div>
                <button onClick={connectToSession} className="btn-primary" style={{ width: '100%', padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Zap size={18} /> Enter Arena
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    );
  }

  // Connected — full auction view
  return (
    <main className="page-container">
      <Navbar />
      <div style={{ paddingTop: 72, minHeight: '100vh' }}>
        {/* Top Bar — Team Info */}
        <div style={{
          background: 'rgba(10, 11, 20, 0.9)', backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '12px 24px',
        }}>
          <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Session</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#e8e8f0' }}>{sessionCode}</div>
              </div>
              {teamName && (
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Team</span>
                  <div style={{ fontWeight: 600, color: '#e8e8f0' }}>{teamName}</div>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              {teamId && (
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Cloud Credits</span>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.3rem', fontWeight: 700, color: '#00cec9' }}>
                    <Zap size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> {currentCC} CC
                  </div>
                </div>
              )}
              <button onClick={() => setSoundEnabled(!soundEnabled)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            </div>
          </div>
        </div>

        {caseStudy && (
          <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 24px 24px' }}>
            <GlassCard hoverable={false} style={{ padding: '16px 24px' }}>
              <div 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                onClick={() => setIsCaseStudyExpanded(!isCaseStudyExpanded)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(253, 121, 168, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={18} color="#fd79a8" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>{caseStudy.title}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click to {isCaseStudyExpanded ? 'collapse' : 'expand'} case study details</div>
                  </div>
                </div>
              </div>
              <AnimatePresence>
                {isCaseStudyExpanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                    <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.05)', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {caseStudy.rawText}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlassCard>
          </div>
        )}

        {/* Main Content */}
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '24px', display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, minHeight: 'calc(100vh - 140px)' }}>
          {/* Left — Active Auction + Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Active Auction */}
            {activeItem && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <GlassCard glowColor="rgba(253, 121, 168, 0.2)" hoverable={false} style={{ padding: 0, overflow: 'hidden' }}>
                  {/* Urgency bar */}
                  {isUrgent && (
                    <div style={{ background: 'rgba(255, 107, 107, 0.15)', padding: '8px 24px', display: 'flex', alignItems: 'center', gap: 8, animation: 'urgentPulse 1s infinite' }}>
                      <AlertTriangle size={16} color="#ff6b6b" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#ff6b6b' }}>GOING, GOING...</span>
                    </div>
                  )}

                  <div style={{ padding: '24px', display: 'flex', gap: 32, alignItems: 'center' }}>
                    {/* Timer */}
                    <div style={{ flexShrink: 0 }}>
                      <AuctionTimer remaining={timerRemaining} total={timerTotal} isUrgent={isUrgent} size={140} />
                    </div>

                    {/* Item Info */}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span className={`provider-${activeItem.serviceProvider?.toLowerCase()}`} style={{ padding: '4px 10px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 600 }}>
                          {activeItem.serviceProvider}
                        </span>
                        <span className="badge-category">{activeItem.serviceCategory}</span>
                        {isTeacher && activeItem.isOptimal !== undefined && (
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: 999,
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: activeItem.isOptimal ? 'rgba(0, 206, 201, 0.15)' : 'rgba(255, 107, 107, 0.15)',
                              color: activeItem.isOptimal ? '#00cec9' : '#ff6b6b',
                              border: `1px solid ${activeItem.isOptimal ? 'rgba(0, 206, 201, 0.3)' : 'rgba(255, 107, 107, 0.3)'}`,
                              fontFamily: 'var(--font-mono)',
                              marginLeft: 'auto'
                            }}
                          >
                            {activeItem.isOptimal ? '★ OPTIMAL' : '⚠️ DISTRACTOR'}
                          </span>
                        )}
                      </div>
                      <h2 style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-heading)', marginBottom: 6 }}>
                        {activeItem.serviceName}
                      </h2>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                        {activeItem.serviceDescription}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Current Bid</span>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 700, color: '#fdcb6e' }}>
                            {activeItem.currentPrice} CC
                          </div>
                        </div>
                        {activeItem.leadingTeamName && (
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Leading</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#00b894', fontWeight: 600 }}>
                              <Crown size={16} /> {activeItem.leadingTeamName}
                            </div>
                          </div>
                        )}
                      </div>
                      {/* Student bid controls */}
                        {teamId && (
                          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {activeItem.leadingTeamId === teamId ? (
                              <button disabled className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px', fontSize: '1.1rem', opacity: 0.7, cursor: 'not-allowed', background: '#2d3436' }}>
                                <Crown size={20} color="#fdcb6e" /> You are the highest bidder
                              </button>
                            ) : (
                              <button onClick={handleBid} className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px', fontSize: '1.1rem' }}>
                                <Gavel size={20} /> Place Next Bid: {getNextBidAmount(activeItem.currentPrice || activeItem.basePrice || 0)} CC
                              </button>
                            )}
                            <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              (Next bid increment is automatically calculated)
                            </div>
                          </div>
                        )}

                        {/* Teacher controls for active item */}
                        {isTeacher && (
                          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
                            <button onClick={() => handleInitiateSale(activeItem.id)} className="btn-primary" style={{ flex: 1, padding: '12px', background: '#e1b12c' }}>
                              Final Call (Sell)
                            </button>
                            <button onClick={() => handleMarkUnsold(activeItem.id)} className="btn-secondary" style={{ flex: 1, padding: '12px', background: 'rgba(255,107,107,0.1)' }}>
                              Skip / Unsold
                            </button>
                          </div>
                        )}
                      </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {/* Item List */}
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 12, fontFamily: 'var(--font-heading)', color: 'var(--text-secondary)' }}>
                Auction Items ({auctionItems.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AnimatePresence>
                  {auctionItems.map((item, i) => (
                    <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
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
                  <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                    <Gavel size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
                    <p>No auction items yet. Teacher needs to upload a case study.</p>
                  </div>
                )}
                {isTeacher && auctionItems.length > 0 && !activeItem && (
                  <button onClick={handleEndAuction} className="btn-primary" style={{ marginTop: 20, padding: 16, background: '#ff6b6b' }}>
                    🛑 End Auction & Evaluate
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right — Bid Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <GlassCard hoverable={false} style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <TrendingUp size={18} color="#a29bfe" />
                <h3 style={{ fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-heading)' }}>Live Bid Feed</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflow: 'auto' }}>
                <AnimatePresence>
                  {bidFeed.map((bid, i) => (
                    <motion.div
                      key={`${bid.timestamp}-${i}`}
                      initial={{ opacity: 0, x: 30, height: 0 }}
                      animate={{ opacity: 1, x: 0, height: 'auto' }}
                      exit={{ opacity: 0 }}
                      className="bid-entry"
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#e8e8f0' }}>{bid.teamName}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#fdcb6e' }}>{bid.amount} CC</span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {bidFeed.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px 0', fontSize: '0.85rem' }}>
                    No bids yet. Waiting for action...
                  </p>
                )}
              </div>
            </GlassCard>

            {/* Connection status */}
            <div style={{
              padding: '12px 16px', borderRadius: 12,
              background: 'rgba(0, 184, 148, 0.08)',
              border: '1px solid rgba(0, 184, 148, 0.2)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00b894', boxShadow: '0 0 8px #00b894' }} />
              <span style={{ fontSize: '0.8rem', color: '#00b894' }}>Connected to {sessionCode}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}