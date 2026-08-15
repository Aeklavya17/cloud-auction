import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { api } from './api';

interface AuthContextType {
  sessionCode: string | null;
  teamId: string | null;
  teamName: string | null;
  currentCC: number;
  members: string[];
  login: (sessionCode: string, teamName: string, members: string[]) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [sessionCode, setSessionCode] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState<string | null>(null);
  const [currentCC, setCurrentCC] = useState<number>(0);
  const [members, setMembers] = useState<string[]>([]);

  const login = async (sessionCode: string, teamName: string, members: string[]) => {
    try {
      // In a real app, this would call the backend to join/create a team
      // For now, we'll simulate it
      setSessionCode(sessionCode);
      setTeamName(teamName);
      setMembers(members);
      setCurrentCC(10000); // Default starting CC

      // Generate a fake team ID for now
      setTeamId(`team_${Date.now()}`);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const logout = () => {
    setSessionCode(null);
    setTeamId(null);
    setTeamName(null);
    setCurrentCC(0);
    setMembers([]);
  };

  return (
    <AuthContext.Provider value={{
      sessionCode,
      teamId,
      teamName,
      currentCC,
      members,
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

interface AuctionContextType {
  auctionItems: any[];
  loading: boolean;
  error: string | null;
  fetchAuctionItems: (sessionCaseStudyId: string) => Promise<void>;
  placeBid: (auctionItemId: string, amount: number) => Promise<void>;
}

export const AuctionContext = createContext<AuctionContextType | undefined>(undefined);

export const useAuction = () => {
  const context = useContext(AuctionContext);
  if (!context) {
    throw new Error('useAuction must be used within an AuctionProvider');
  }
  return context;
};

interface AuctionProviderProps {
  children: ReactNode;
  sessionCaseStudyId: string;
}

export const AuctionProvider = ({ children, sessionCaseStudyId }: AuctionProviderProps) => {
  const [auctionItems, setAuctionItems] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAuctionItems = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getAuctionItems(id);
      setAuctionItems(response);
    } catch (err) {
      setError('Failed to fetch auction items');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const placeBid = async (auctionItemId: string, amount: number) => {
    // In a real app, this would use the socket service
    console.log(`Placing bid of ${amount} on item ${auctionItemId}`);
    // For now, we'll just simulate
  };

  useEffect(() => {
    if (sessionCaseStudyId) {
      fetchAuctionItems(sessionCaseStudyId);
    }
  }, [sessionCaseStudyId]);

  return (
    <AuctionContext.Provider value={{
      auctionItems,
      loading,
      error,
      fetchAuctionItems,
      placeBid,
    }}>
      {children}
    </AuctionContext.Provider>
  );
};

interface LeaderboardContextType {
  leaderboard: any[];
  loading: boolean;
  error: string | null;
  fetchLeaderboard: (sessionCode: string) => Promise<void>;
}

export const LeaderboardContext = createContext<LeaderboardContextType | undefined>(undefined);

export const useLeaderboard = () => {
  const context = useContext(LeaderboardContext);
  if (!context) {
    throw new Error('useLeaderboard must be used within a LeaderboardProvider');
  }
  return context;
};

interface LeaderboardProviderProps {
  children: ReactNode;
  sessionCode: string;
}

export const LeaderboardProvider = ({ children, sessionCode }: LeaderboardProviderProps) => {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getLeaderboard(code);
      setLeaderboard(response);
    } catch (err) {
      setError('Failed to fetch leaderboard');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionCode) {
      fetchLeaderboard(sessionCode);
    }
  }, [sessionCode]);

  return (
    <LeaderboardContext.Provider value={{
      leaderboard,
      loading,
      error,
      fetchLeaderboard,
    }}>
      {children}
    </LeaderboardContext.Provider>
  );
};