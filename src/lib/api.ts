import type { AdminOverviewData, PlayerPortalData, PortalData, PortalSettings, UserAccount, PlayerCharacter } from '../types/portal';

// Session token lives strictly in JS memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || `Erro na requisição (${response.status})`);
  }
  return payload;
}

export const portalApi = {
  fetchPortalData(): Promise<PortalData> {
    return apiRequest<PortalData>('/api/portal-data');
  },

  fetchAdminBootstrapStatus(): Promise<{
    hasAdmin: boolean;
    hasEnvPasscode: boolean;
    canClaimFirstAdmin: boolean;
  }> {
    return apiRequest('/api/auth/admin-bootstrap-status');
  },

  bootstrapAdmin(body: {
    email: string;
    displayName: string;
    password: string;
    passcode?: string;
  }): Promise<{ token: string; user: UserAccount; character: PlayerCharacter }> {
    return apiRequest('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  register(body: {
    email: string;
    displayName: string;
    characterName: string;
    password: string;
  }): Promise<{ token: string; user: UserAccount; character: PlayerCharacter }> {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  login(body: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserAccount; character: PlayerCharacter }> {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  logout(): Promise<{ ok: boolean }> {
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },

  getDiscordAuthUrl(): Promise<{ configured: boolean; url?: string; callbackUri: string }> {
    return apiRequest('/api/auth/discord/url');
  },

  exchangeDiscordToken(
    exchangeToken: string
  ): Promise<{ token: string; user: UserAccount; character: PlayerCharacter }> {
    return apiRequest('/api/auth/discord/exchange', {
      method: 'POST',
      body: JSON.stringify({ exchangeToken }),
    });
  },

  fetchPlayerPortal(): Promise<PlayerPortalData> {
    return apiRequest('/api/player/me');
  },

  updateCharacter(body: {
    character_name: string;
    profession: string;
    wand: string;
    biography: string;
  }): Promise<{ character: PlayerCharacter }> {
    return apiRequest('/api/player/character', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  submitWhitelist(body: {
    applicant_name: string;
    discord_tag: string;
    age: number;
    character_name: string;
    preferred_house: string;
    character_backstory: string;
    rp_experience: string;
    conflict_scenario: string;
    rules_accepted: boolean;
  }): Promise<{ application: unknown; discordNotified: boolean }> {
    return apiRequest('/api/whitelist', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  fetchAdminOverview(): Promise<AdminOverviewData> {
    return apiRequest('/api/admin/overview');
  },

  reviewWhitelist(
    id: number,
    status: 'approved' | 'rejected',
    reviewer_notes: string
  ): Promise<{ application: unknown }> {
    return apiRequest(`/api/admin/whitelist/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewer_notes }),
    });
  },

  updatePlayerAdmin(
    userId: number,
    body: { galleons?: number; house_slug?: string; profession?: string }
  ): Promise<{ ok: boolean }> {
    return apiRequest(`/api/admin/players/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  createAnnouncement(body: {
    title: string;
    category: string;
    content: string;
    pinned: boolean;
  }): Promise<{ announcement: unknown }> {
    return apiRequest('/api/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  deleteAnnouncement(id: number): Promise<{ ok: boolean }> {
    return apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' });
  },

  updateHouse(
    slug: string,
    body: { name: string; motto: string; description: string; founder_lore: string }
  ): Promise<{ house: unknown }> {
    return apiRequest(`/api/admin/houses/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  createRule(body: { category: string; title: string; description: string }): Promise<{ rule: unknown }> {
    return apiRequest('/api/admin/rules', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  deleteRule(id: number): Promise<{ ok: boolean }> {
    return apiRequest(`/api/admin/rules/${id}`, { method: 'DELETE' });
  },

  updatePortalSettings(body: PortalSettings | Record<string, string>): Promise<{ settings: Record<string, string> }> {
    return apiRequest('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
};
