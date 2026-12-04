export type UserRole = 'player' | 'admin';

export type WhitelistStatus = 'pending' | 'approved' | 'rejected';

export interface PortalHouse {
  slug: string;
  name: string;
  motto: string;
  emblem_key: 'scales' | 'raven' | 'serpent_flask' | 'crescent_quill' | string;
  primary_color: string;
  accent_color: string;
  founder_lore: string;
  description: string;
  traits: string[];
  virtues: string[];
  sort_order: number;
}

export interface PortalShop {
  slug: string;
  name: string;
  district: string;
  specialty: string;
  currency_range: string;
  owner_npc: string;
  description: string;
  sort_order: number;
}

export interface PortalRule {
  id: number;
  category: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface PortalAnnouncement {
  id: number;
  title: string;
  category: string;
  content: string;
  author_name: string;
  pinned: number;
  created_at: string;
}

export interface ServerStatus {
  integrated: boolean;
  online: boolean | null;
  playersOnline: number | null;
  maxPlayers: number | null;
  serverName: string | null;
  checkedAt: string;
}

export interface PortalSettings {
  hero_headline: string;
  hero_subtitle: string;
  server_connect_address: string;
  server_season: string;
  discord_invite_url: string;
  discord_support_url: string;
  game_server_status_url?: string;
}

export interface PortalData {
  houses: PortalHouse[];
  shops: PortalShop[];
  rules: PortalRule[];
  announcements: PortalAnnouncement[];
  settings: PortalSettings;
  discord: {
    oauthConfigured: boolean;
    botConfigured: boolean;
    callbackUri: string;
  };
  serverStatus: ServerStatus;
}

export interface UserAccount {
  id: number;
  email: string | null;
  display_name: string;
  role: UserRole;
  discord_id: string | null;
  discord_username: string | null;
  discord_avatar: string | null;
  created_at: string;
}

export interface PlayerCharacter {
  id: number;
  user_id: number;
  character_name: string;
  house_slug: string;
  house_name?: string | null;
  house_color?: string | null;
  galleons: number;
  profession: string;
  wand: string;
  biography: string;
  updated_at: string;
}

export interface WhitelistApplication {
  id: number;
  user_id: number;
  applicant_name: string;
  discord_tag: string;
  discord_id: string | null;
  age: number;
  character_name: string;
  preferred_house: string;
  character_backstory: string;
  rp_experience: string;
  conflict_scenario: string;
  rules_accepted: number;
  status: WhitelistStatus;
  reviewer_notes: string;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  user_email?: string | null;
  linked_discord?: string | null;
}

export interface ActivityLog {
  id: number;
  event_type: string;
  description: string;
  created_at: string;
}

export interface PlayerPortalData {
  user: UserAccount;
  character: PlayerCharacter;
  latestApplication: WhitelistApplication | null;
  applications: WhitelistApplication[];
  activities: ActivityLog[];
  announcements: PortalAnnouncement[];
  serverStatus: ServerStatus;
  serverInfo: {
    connectAddress: string;
    season: string;
    discordInviteUrl: string;
    discordSupportUrl: string;
  };
}

export interface AdminOverviewData {
  applications: WhitelistApplication[];
  players: Array<{
    id: number;
    email: string | null;
    display_name: string;
    role: UserRole;
    discord_id: string | null;
    discord_username: string | null;
    created_at: string;
    character_name: string | null;
    house_slug: string | null;
    galleons: number | null;
    profession: string | null;
    whitelist_status: WhitelistStatus | null;
  }>;
  announcements: PortalAnnouncement[];
  houses: Array<PortalHouse & { traits_json?: string; virtues_json?: string }>;
  shops: PortalShop[];
  rules: PortalRule[];
  settings: PortalSettings;
}
