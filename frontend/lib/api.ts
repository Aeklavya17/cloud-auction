let API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
if (typeof window !== 'undefined') {
  API_BASE_URL = `http://${window.location.hostname}:5000/api`;
}

async function fetchJSON(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  return response.json();
}

export const api = {
  // Sessions
  createSession: (data: { code: string; startingCC: number; maxTeams: number }) =>
    fetchJSON(`${API_BASE_URL}/sessions`, { method: 'POST', body: JSON.stringify(data) }),

  getSession: (code: string) =>
    fetchJSON(`${API_BASE_URL}/sessions/${code}`),

  listSessions: () =>
    fetchJSON(`${API_BASE_URL}/sessions`),

  updateSessionStatus: (id: string, status: string) =>
    fetchJSON(`${API_BASE_URL}/sessions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Teams
  joinTeam: (data: { sessionCode: string; teamName: string; members: string[] }) =>
    fetchJSON(`${API_BASE_URL}/teams`, { method: 'POST', body: JSON.stringify(data) }),

  getTeam: (sessionCode: string, teamName: string) =>
    fetchJSON(`${API_BASE_URL}/teams/${sessionCode}/${teamName}`),

  getTeamById: (teamId: string) =>
    fetchJSON(`${API_BASE_URL}/teams/id/${teamId}`),

  getTeamsBySession: (sessionCode: string) =>
    fetchJSON(`${API_BASE_URL}/teams/session/${sessionCode}`),

  // Case Studies
  uploadCaseStudy: (formData: FormData) =>
    fetch(`${API_BASE_URL}/case-studies`, { method: 'POST', body: formData }).then(r => r.json()),

  getCaseStudies: () =>
    fetchJSON(`${API_BASE_URL}/case-studies`),

  getCaseStudy: (id: string) =>
    fetchJSON(`${API_BASE_URL}/case-studies/${id}`),

  getSessionCaseStudies: (sessionId: string) =>
    fetchJSON(`${API_BASE_URL}/case-studies/session/${sessionId}`),

  // Auction
  getAuctionItems: (sessionCaseStudyId: string) =>
    fetchJSON(`${API_BASE_URL}/auction/items/${sessionCaseStudyId}`),

  getAuctionItem: (auctionItemId: string) =>
    fetchJSON(`${API_BASE_URL}/auction/items/item/${auctionItemId}`),

  generateAuctionItems: (sessionCaseStudyId: string, serviceIds: string[]) =>
    fetchJSON(`${API_BASE_URL}/auction/items/generate`, {
      method: 'POST',
      body: JSON.stringify({ sessionCaseStudyId, serviceIds }),
    }),

  getServices: (params?: { provider?: string; category?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchJSON(`${API_BASE_URL}/auction/services${query ? `?${query}` : ''}`);
  },

  getTeamPurchases: (teamId: string) =>
    fetchJSON(`${API_BASE_URL}/auction/purchases/${teamId}`),

  // Leaderboard
  getLeaderboard: (sessionCode: string) =>
    fetchJSON(`${API_BASE_URL}/leaderboard/${sessionCode}`),

  getLiveLeaderboard: (sessionCode: string) =>
    fetchJSON(`${API_BASE_URL}/leaderboard/live/${sessionCode}`),

  getScore: (teamId: string, sessionCaseStudyId: string) =>
    fetchJSON(`${API_BASE_URL}/leaderboard/score/${teamId}/${sessionCaseStudyId}`),

  getTeamScoreBySession: (sessionCode: string, teamId: string) =>
    fetchJSON(`${API_BASE_URL}/leaderboard/session/${sessionCode}/team/${teamId}`),

  // AI
  getAIHint: (data: { caseStudyId: string; currentItemName: string; teamId: string }) =>
    fetchJSON(`${API_BASE_URL}/ai/hint`, { method: 'POST', body: JSON.stringify(data) }),

  getAIStatus: () =>
    fetchJSON(`${API_BASE_URL}/ai/status`),
};

export default api;