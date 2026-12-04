import type { Request } from 'express';
import { signPayload, verifySignedPayload } from './security.ts';

export interface DiscordUserProfile {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
  email?: string | null;
}

export function isDiscordOAuthConfigured(): boolean {
  return Boolean(
    process.env.DISCORD_CLIENT_ID &&
      process.env.DISCORD_CLIENT_ID.trim() !== '' &&
      process.env.DISCORD_CLIENT_SECRET &&
      process.env.DISCORD_CLIENT_SECRET.trim() !== ''
  );
}

export function isDiscordBotNotificationConfigured(): boolean {
  const hasWebhook = Boolean(process.env.DISCORD_WEBHOOK_URL && process.env.DISCORD_WEBHOOK_URL.trim() !== '');
  const hasBot = Boolean(
    process.env.DISCORD_BOT_TOKEN &&
      process.env.DISCORD_BOT_TOKEN.trim() !== '' &&
      process.env.DISCORD_CHANNEL_ID &&
      process.env.DISCORD_CHANNEL_ID.trim() !== ''
  );
  return hasWebhook || hasBot;
}

export function resolveAppBaseUrl(req?: Request): string {
  const envUrl = process.env.APP_URL;
  if (envUrl && envUrl.trim() !== '' && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  if (req) {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
    return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`;
  }
  return 'http://localhost:3000';
}

export function getDiscordRedirectUri(req?: Request): string {
  return `${resolveAppBaseUrl(req)}/auth/discord/callback`;
}

export function buildDiscordAuthorizeUrl(req: Request, linkUserId?: number): string {
  const clientId = process.env.DISCORD_CLIENT_ID!.trim();
  const redirectUri = getDiscordRedirectUri(req);
  const state = signPayload(
    {
      nonce: Date.now(),
      linkUserId: linkUserId ?? null,
    },
    300
  );

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'identify email',
    state,
    prompt: 'consent',
  });

  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export function verifyDiscordState(state: string): { linkUserId: number | null } | null {
  const verified = verifySignedPayload<{ linkUserId?: number | null }>(state);
  if (!verified) return null;
  return {
    linkUserId: typeof verified.linkUserId === 'number' ? verified.linkUserId : null,
  };
}

export async function exchangeDiscordCode(
  code: string,
  redirectUri: string
): Promise<DiscordUserProfile | null> {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    return null;
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) return null;

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) return null;
  return (await userRes.json()) as DiscordUserProfile;
}

export async function notifyDiscordChannel(params: {
  title: string;
  description: string;
  color: number;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
}): Promise<boolean> {
  const payload = {
    embeds: [
      {
        title: params.title,
        description: params.description,
        color: params.color,
        fields: params.fields ?? [],
        footer: { text: 'Beco Diagonal RP · Sistema Oficial' },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    if (webhookUrl) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    }

    const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
    const channelId = process.env.DISCORD_CHANNEL_ID?.trim();
    if (botToken && channelId) {
      const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bot ${botToken}`,
        },
        body: JSON.stringify(payload),
      });
      return res.ok;
    }
  } catch {
    return false;
  }
  return false;
}
