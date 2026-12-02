// API client for CloudBid Arena

function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:5000/api';
    }
  }
  return 'https://cloud-auction.onrender.com/api';
}

async function fetchJSON(url: string, options?: RequestInit) {
  const headers = new Headers(options?.headers);
  if (options?.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(url, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  return response.json();
}

function teacherHeaders() {
  return { 'X-Teacher-Pin': sessionStorage.getItem('cloudbid_teacher_pin') || '' };
}

export const api = {
  // Auth
  // The teacher PIN is verified server-side; it is never bundled into the client.
  verifyTeacherPin: (pin: string) =>
    fetchJSON(`${getBaseUrl()}/auth/teacher`, { method: 'POST', body: JSON.stringify({ pin }) }),

  // Re-issues the session's host token to a teacher who knows the PIN — needed after a
  // page reload, since the token is only returned at session creation.
  claimHostToken: (sessionCode: string, pin: string) =>
    fetchJSON(`${getBaseUrl()}/sessions/${sessionCode}/host-token`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  // Sessions
  createSession: (data: { code: string; startingCC: number; maxTeams: number }) =>
    fetchJSON(`${getBaseUrl()}/sessions`, { method: 'POST', headers: teacherHeaders(), body: JSON.stringify(data) }),

  getSession: (code: string) =>
    fetchJSON(`${getBaseUrl()}/sessions/${code}`),

  listSessions: () =>
    fetchJSON(`${getBaseUrl()}/sessions`),

  updateSessionStatus: (id: string, status: string) =>
    fetchJSON(`${getBaseUrl()}/sessions/${id}/status`, { method: 'PATCH', headers: teacherHeaders(), body: JSON.stringify({ status }) }),

  // Teams
  joinTeam: (data: { sessionCode: string; teamName: string; members: string[]; teamToken?: string }) =>
    fetchJSON(`${getBaseUrl()}/teams`, { method: 'POST', body: JSON.stringify(data) }),

  getTeam: (sessionCode: string, teamName: string) =>
    fetchJSON(`${getBaseUrl()}/teams/${sessionCode}/${teamName}`),

  getTeamById: (teamId: string) =>
    fetchJSON(`${getBaseUrl()}/teams/id/${teamId}`),

  getTeamsBySession: (sessionCode: string) =>
    fetchJSON(`${getBaseUrl()}/teams/session/${sessionCode}`),

  // Case Studies
  uploadCaseStudy: (formData: FormData) =>
    fetchJSON(`${getBaseUrl()}/case-studies`, { method: 'POST', headers: teacherHeaders(), body: formData }),

  getCaseStudies: () =>
    fetchJSON(`${getBaseUrl()}/case-studies`),

  getCaseStudy: (id: string) =>
    fetchJSON(`${getBaseUrl()}/case-studies/${id}`),

  getSessionCaseStudies: (sessionId: string) =>
    fetchJSON(`${getBaseUrl()}/case-studies/session/${sessionId}`),

  // Auction
  getLiveAuction: (code: string, teamId: string, revision: string, hostToken: string, signal: AbortSignal) =>
    fetchJSON(`${getBaseUrl()}/auction/live/${encodeURIComponent(code)}?${new URLSearchParams({ teamId, revision })}`, {
      signal,
      headers: hostToken ? { 'X-Host-Token': hostToken } : undefined,
    }),

  getAuctionItems: (sessionCaseStudyId: string) =>
    fetchJSON(`${getBaseUrl()}/auction/items/${sessionCaseStudyId}`),

  getAuctionItem: (auctionItemId: string) =>
    fetchJSON(`${getBaseUrl()}/auction/items/item/${auctionItemId}`),

  generateAuctionItems: (sessionCaseStudyId: string, serviceIds: string[]) =>
    fetchJSON(`${getBaseUrl()}/auction/items/generate`, {
      method: 'POST',
      headers: teacherHeaders(),
      body: JSON.stringify({ sessionCaseStudyId, serviceIds }),
    }),

  getServices: (params?: { provider?: string; category?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchJSON(`${getBaseUrl()}/auction/services${query ? `?${query}` : ''}`);
  },

  getTeamPurchases: (teamId: string) =>
    fetchJSON(`${getBaseUrl()}/auction/purchases/${teamId}`),

  // Leaderboard
  getLeaderboard: (sessionCode: string) =>
    fetchJSON(`${getBaseUrl()}/leaderboard/${sessionCode}`),

  getLiveLeaderboard: (sessionCode: string) =>
    fetchJSON(`${getBaseUrl()}/leaderboard/live/${sessionCode}`),

  getScore: (teamId: string, sessionCaseStudyId: string) =>
    fetchJSON(`${getBaseUrl()}/leaderboard/score/${teamId}/${sessionCaseStudyId}`),

  getTeamScoreBySession: (sessionCode: string, teamId: string) =>
    fetchJSON(`${getBaseUrl()}/leaderboard/session/${sessionCode}/team/${teamId}`),

  // Returns the cached AI review, or generates it on demand (may take several seconds).
  getDebrief: (sessionCode: string, teamId: string) =>
    fetchJSON(`${getBaseUrl()}/leaderboard/debrief/${sessionCode}/${teamId}`),

  // AI
  getAIHint: (data: { caseStudyId: string; currentItemName: string; teamId: string }, teamToken: string) =>
    fetchJSON(`${getBaseUrl()}/ai/hint`, { method: 'POST', headers: { 'X-Team-Token': teamToken }, body: JSON.stringify(data) }),

  getAIStatus: () =>
    fetchJSON(`${getBaseUrl()}/ai/status`),
};

export default api;
