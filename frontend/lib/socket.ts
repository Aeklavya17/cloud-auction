import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

let SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
if (typeof window !== 'undefined') {
  SOCKET_URL = `http://${window.location.hostname}:5000`;
}

export function getSocket(): Socket {
  if (!socket || !socket.connected) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function initSocket(sessionCode: string): Socket {
  const s = getSocket();

  s.on('connect', () => {
    console.log('⚡ Connected to CloudBid Arena');
    s.emit('joinSession', sessionCode);
  });

  s.on('disconnect', () => {
    console.log('💤 Disconnected from server');
  });

  s.on('reconnect', () => {
    console.log('🔄 Reconnected, rejoining session...');
    s.emit('joinSession', sessionCode);
  });

  // If already connected, join immediately
  if (s.connected) {
    s.emit('joinSession', sessionCode);
  }

  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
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