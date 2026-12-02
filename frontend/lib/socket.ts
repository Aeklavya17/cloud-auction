import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

function getSocketUrl(): string {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:5000';
    }
  }
  return 'https://cloud-auction.onrender.com';
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export interface SocketIdentity {
  /** Team this socket bids for. The server attributes bids from this, not the payload. */
  teamId?: string;
  teamToken?: string;
  /** Session host token. Required for start / sell / unsold / end auction. */
  hostToken?: string;
}

export function teamCredentialKey(sessionCode: string, teamId: string) {
  return `cloudbid_team_${JSON.stringify([sessionCode, teamId])}`;
}

// Kept at module scope so the connect and reconnect handlers always re-announce the
// current identity. A reconnect gets a brand new socket on the server with empty
// socket.data, so a teacher who reconnected mid-auction would otherwise silently lose the
// console and a student would stop being able to bid.
let identity: SocketIdentity = {};
let currentSessionCode = '';
let boundSocket: Socket | null = null;

function announce(s: Socket) {
  if (!currentSessionCode) return;
  s.emit('joinSession', currentSessionCode);
  if (identity.hostToken) {
    s.emit('authenticateHost', { sessionCode: currentSessionCode, hostToken: identity.hostToken });
  } else if (identity.teamId) {
    s.emit('identifyTeam', { sessionCode: currentSessionCode, teamId: identity.teamId, teamToken: identity.teamToken });
  }
}

export function initSocket(sessionCode: string, id: SocketIdentity = {}): Socket {
  currentSessionCode = sessionCode;
  identity = { ...identity, ...id };

  const s = getSocket();

  // Bind lifecycle handlers once per socket instance, otherwise every call to initSocket
  // stacks another copy and the session gets re-announced N times per connect.
  if (boundSocket !== s) {
    boundSocket = s;

    s.on('connect', () => {
      console.log('⚡ Connected to CloudBid Arena WebSockets');
      announce(s);
    });

    s.on('disconnect', () => {
      console.log('💤 Disconnected from server');
    });

  }

  // If already connected, join immediately
  if (s.connected) {
    announce(s);
  }

  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  boundSocket = null;
  identity = {};
  currentSessionCode = '';
}

export function placeBid(data: {
  sessionCode: string;
  auctionItemId: string;
  teamId: string;
  teamName: string;
  amount: number;
}) {
  const s = getSocket();
  if (s.connected) {
    s.emit('placeBid', data);
  }
}

export function startAuction(sessionCode: string, auctionItemId: string) {
  const s = getSocket();
  if (s.connected) {
    s.emit('startAuction', { sessionCode, auctionItemId });
  }
}

export default { getSocket, initSocket, disconnectSocket, placeBid, startAuction };
