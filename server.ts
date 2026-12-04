import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import { db, logPlayerActivity } from './server/db.ts';
import {
  assertSafeStatusUrl,
  cleanText,
  generateSessionToken,
  getBearerToken,
  hashPassword,
  hashToken,
  isValidEmail,
  noStore,
  sanitizeExternalUrl,
  signPayload,
  verifyBotApiKey,
  verifyPassword,
  verifySignedPayload,
} from './server/security.ts';
import {
  buildDiscordAuthorizeUrl,
  exchangeDiscordCode,
  getDiscordRedirectUri,
  isDiscordBotNotificationConfigured,
  isDiscordOAuthConfigured,
  notifyDiscordChannel,
  verifyDiscordState,
} from './server/discord.ts';

dotenv.config();

interface AuthenticatedUser {
  id: number;
  email: string | null;
  display_name: string;
  role: 'player' | 'admin';
  discord_id: string | null;
  discord_username: string | null;
  discord_avatar: string | null;
  created_at: string;
}

interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
}

function createSessionForUser(userId: number): string {
  const { rawToken, tokenHash } = generateSessionToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );
  return rawToken;
}

function getUserFromRequest(req: Request): AuthenticatedUser | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.discord_id, u.discord_username, u.discord_avatar, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (AuthenticatedUser & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    display_name: row.display_name,
    role: row.role === 'admin' ? 'admin' : 'player',
    discord_id: row.discord_id,
    discord_username: row.discord_username,
    discord_avatar: row.discord_avatar,
    created_at: row.created_at,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Autenticação necessária para acessar este recurso.' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Permissão restrita à administração do Beco Diagonal RP.' });
    return;
  }
  req.user = user;
  next();
}

function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM portal_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

function getCharacterByUserId(userId: number) {
  return db
    .prepare(
      `SELECT c.id, c.user_id, c.character_name, c.house_slug, c.galleons, c.profession, c.wand, c.biography, c.updated_at,
              h.name as house_name, h.primary_color as house_color
       FROM characters c
       LEFT JOIN houses h ON h.slug = c.house_slug
       WHERE c.user_id = ?`
    )
    .get(userId);
}

let pushedServerStatus: {
  online: boolean;
  playersOnline: number | null;
  maxPlayers: number | null;
  serverName: string | null;
  updatedAtMs: number;
} | null = null;

function requireBotAuth(req: Request, res: Response, next: NextFunction): void {
  if (!process.env.BOT_API_KEY || process.env.BOT_API_KEY.trim() === '') {
    res.status(503).json({ error: 'BOT_API_KEY não configurada no servidor.' });
    return;
  }
  const headerKey =
    (typeof req.headers['x-bot-api-key'] === 'string' ? req.headers['x-bot-api-key'] : undefined) ||
    (typeof req.headers.authorization === 'string'
      ? req.headers.authorization.replace(/^Bearer\s+/i, '')
      : undefined);

  if (!verifyBotApiKey(headerKey)) {
    res.status(401).json({ error: 'Chave de integração do bot inválida.' });
    return;
  }
  next();
}

async function fetchRealServerStatus(): Promise<{
  integrated: boolean;
  online: boolean | null;
  playersOnline: number | null;
  maxPlayers: number | null;
  serverName: string | null;
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();

  // Prefer fresh real-time status pushed by the Discord bot / game server script (within 5 min)
  if (pushedServerStatus && Date.now() - pushedServerStatus.updatedAtMs < 5 * 60 * 1000) {
    return {
      integrated: true,
      online: pushedServerStatus.online,
      playersOnline: pushedServerStatus.playersOnline,
      maxPlayers: pushedServerStatus.maxPlayers,
      serverName: pushedServerStatus.serverName,
      checkedAt: new Date(pushedServerStatus.updatedAtMs).toISOString(),
    };
  }

  const settings = getSettingsMap();
  const rawUrl = process.env.GAME_SERVER_STATUS_URL?.trim() || settings.game_server_status_url?.trim() || '';
  if (!rawUrl) {
    return {
      integrated: false,
      online: null,
      playersOnline: null,
      maxPlayers: null,
      serverName: null,
      checkedAt,
    };
  }

  const safeUrl = assertSafeStatusUrl(rawUrl);
  if (!safeUrl) {
    return {
      integrated: false,
      online: null,
      playersOnline: null,
      maxPlayers: null,
      serverName: null,
      checkedAt,
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(safeUrl.toString(), { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      return {
        integrated: true,
        online: false,
        playersOnline: 0,
        maxPlayers: null,
        serverName: null,
        checkedAt,
      };
    }

    const data = (await response.json()) as Record<string, unknown>;
    let playersOnline: number | null = null;
    let maxPlayers: number | null = null;
    let serverName: string | null = null;

    if (typeof data.playersOnline === 'number') {
      playersOnline = data.playersOnline;
    } else if (Array.isArray(data.players)) {
      playersOnline = data.players.length;
    } else if (typeof data.clients === 'number') {
      playersOnline = data.clients;
    }

    if (typeof data.maxPlayers === 'number') {
      maxPlayers = data.maxPlayers;
    } else if (typeof data.sv_maxclients === 'number') {
      maxPlayers = data.sv_maxclients;
    } else if (typeof data.vars === 'object' && data.vars !== null) {
      const vars = data.vars as Record<string, unknown>;
      if (typeof vars.sv_maxClients === 'string' || typeof vars.sv_maxClients === 'number') {
        const parsed = Number(vars.sv_maxClients);
        if (!Number.isNaN(parsed)) maxPlayers = parsed;
      }
    }

    if (typeof data.serverName === 'string') {
      serverName = data.serverName;
    } else if (typeof data.hostname === 'string') {
      serverName = data.hostname;
    }

    return {
      integrated: true,
      online: data.online === false ? false : true,
      playersOnline,
      maxPlayers,
      serverName,
      checkedAt,
    };
  } catch {
    return {
      integrated: true,
      online: false,
      playersOnline: null,
      maxPlayers: null,
      serverName: null,
      checkedAt,
    };
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', noStore);

  // Public portal catalog & settings
  app.get('/api/portal-data', async (req: Request, res: Response) => {
    const houses = db
      .prepare('SELECT * FROM houses ORDER BY sort_order ASC')
      .all()
      .map((h: Record<string, unknown>) => ({
        ...h,
        traits: JSON.parse(String(h.traits_json || '[]')),
        virtues: JSON.parse(String(h.virtues_json || '[]')),
      }));

    const shops = db.prepare('SELECT * FROM shops ORDER BY sort_order ASC').all();
    const rules = db.prepare('SELECT * FROM rules ORDER BY sort_order ASC, id ASC').all();
    const announcements = db
      .prepare('SELECT id, title, category, content, author_name, pinned, created_at FROM announcements ORDER BY pinned DESC, id DESC LIMIT 12')
      .all();
    const settings = getSettingsMap();
    const serverStatus = await fetchRealServerStatus();

    res.json({
      houses,
      shops,
      rules,
      announcements,
      settings: {
        hero_headline: settings.hero_headline || 'Sua história começa aqui.',
        hero_subtitle: settings.hero_subtitle || '',
        server_connect_address: settings.server_connect_address || '',
        server_season: settings.server_season || '',
        discord_invite_url: settings.discord_invite_url || 'https://discord.com',
        discord_support_url: settings.discord_support_url || 'https://discord.com',
      },
      discord: {
        oauthConfigured: isDiscordOAuthConfigured(),
        botConfigured: isDiscordBotNotificationConfigured(),
        callbackUri: getDiscordRedirectUri(req),
      },
      serverStatus,
    });
  });

  app.get('/api/server-status', async (_req: Request, res: Response) => {
    const status = await fetchRealServerStatus();
    res.json(status);
  });

  // Admin bootstrap status (only active if no admin exists yet or ADMIN_PASSCODE is configured)
  app.get('/api/auth/admin-bootstrap-status', (_req: Request, res: Response) => {
    const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number };
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      hasAdmin: adminCount.c > 0,
      hasEnvPasscode,
      canClaimFirstAdmin: adminCount.c === 0 && !hasEnvPasscode,
    });
  });

  app.post('/api/auth/bootstrap-admin', (req: Request, res: Response) => {
    const email = cleanText(req.body?.email, 160).toLowerCase();
    const displayName = cleanText(req.body?.displayName, 80);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';

    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number };

    if (envPasscode) {
      if (passcode !== envPasscode) {
        res.status(403).json({ error: 'Código de acesso administrativo inválido.' });
        return;
      }
    } else if (adminCount.c > 0) {
      res.status(403).json({ error: 'O painel administrativo já foi reivindicado por um administrador.' });
      return;
    }

    if (!isValidEmail(email) || displayName.length < 2 || password.length < 8) {
      res.status(400).json({ error: 'Informe e-mail válido, nome (mín. 2 caracteres) e senha (mín. 8 caracteres).' });
      return;
    }

    const existingUser = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email) as
      | { id: number; role: string }
      | undefined;

    let userId: number;
    const passwordHash = hashPassword(password);

    if (existingUser) {
      db.prepare("UPDATE users SET role = 'admin', password_hash = ?, display_name = ? WHERE id = ?").run(
        passwordHash,
        displayName,
        existingUser.id
      );
      userId = existingUser.id;
    } else {
      const insert = db
        .prepare("INSERT INTO users (email, display_name, password_hash, role) VALUES (?, ?, ?, 'admin')")
        .run(email, displayName, passwordHash);
      userId = Number(insert.lastInsertRowid);
      db.prepare('INSERT INTO characters (user_id, character_name, house_slug, galleons) VALUES (?, ?, ?, ?)').run(
        userId,
        displayName,
        'aurelius',
        500
      );
    }

    logPlayerActivity(userId, 'ADMIN_BOOTSTRAP', 'Conta administrativa configurada no portal.');
    const token = createSessionForUser(userId);
    const user = db
      .prepare('SELECT id, email, display_name, role, discord_id, discord_username, discord_avatar, created_at FROM users WHERE id = ?')
      .get(userId);

    res.json({ token, user, character: getCharacterByUserId(userId) });
  });

  // Standard player registration & login
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const email = cleanText(req.body?.email, 160).toLowerCase();
    const displayName = cleanText(req.body?.displayName, 80);
    const characterName = cleanText(req.body?.characterName, 80) || displayName;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
      return;
    }
    if (displayName.length < 2) {
      res.status(400).json({ error: 'O nome de usuário deve ter pelo menos 2 caracteres.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'A senha deve ter entre 6 e 128 caracteres.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'Este e-mail já está registrado no portal.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare("INSERT INTO users (email, display_name, password_hash, role) VALUES (?, ?, ?, 'player')")
      .run(email, displayName, passwordHash);

    const userId = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO characters (user_id, character_name, house_slug, galleons) VALUES (?, ?, ?, ?)').run(
      userId,
      characterName,
      'sem-casa',
      150
    );
    logPlayerActivity(userId, 'CONTA_CRIADA', 'Registro realizado na Área do Jogador.');

    const token = createSessionForUser(userId);
    const user = db
      .prepare('SELECT id, email, display_name, role, discord_id, discord_username, discord_avatar, created_at FROM users WHERE id = ?')
      .get(userId);

    res.status(201).json({ token, user, character: getCharacterByUserId(userId) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = cleanText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Informe e-mail e senha para entrar.' });
      return;
    }

    const row = db
      .prepare(
        'SELECT id, email, display_name, password_hash, role, discord_id, discord_username, discord_avatar, created_at FROM users WHERE email = ?'
      )
      .get(email) as (AuthenticatedUser & { password_hash: string | null }) | undefined;

    if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    const token = createSessionForUser(row.id);
    const { password_hash: _ignored, ...safeUser } = row;
    res.json({ token, user: safeUser, character: getCharacterByUserId(row.id) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = getBearerToken(req);
    if (token) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    }
    res.json({ ok: true });
  });

  // Discord OAuth2 flow (popup opens Discord directly)
  app.get('/api/auth/discord/url', (req: Request, res: Response) => {
    const currentUser = getUserFromRequest(req);
    if (!isDiscordOAuthConfigured()) {
      res.json({
        configured: false,
        callbackUri: getDiscordRedirectUri(req),
      });
      return;
    }
    const url = buildDiscordAuthorizeUrl(req, currentUser?.id);
    res.json({
      configured: true,
      url,
      callbackUri: getDiscordRedirectUri(req),
    });
  });

  const handleDiscordCallback = async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    if (!code || !state || !isDiscordOAuthConfigured()) {
      res.status(400).send('<html><body><p>Autenticação Discord cancelada ou não configurada.</p></body></html>');
      return;
    }

    const verifiedState = verifyDiscordState(state);
    if (!verifiedState) {
      res.status(400).send('<html><body><p>Estado OAuth inválido ou expirado. Tente novamente.</p></body></html>');
      return;
    }

    const redirectUri = getDiscordRedirectUri(req);
    const discordProfile = await exchangeDiscordCode(code, redirectUri);
    if (!discordProfile) {
      res.status(502).send('<html><body><p>Não foi possível validar sua conta com o Discord.</p></body></html>');
      return;
    }

    const displayName = cleanText(discordProfile.global_name || discordProfile.username, 80) || 'Viajante';
    const discordTag = cleanText(discordProfile.username, 80);
    const avatarUrl = discordProfile.avatar
      ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(discordProfile.id)}/${encodeURIComponent(discordProfile.avatar)}.png`
      : null;

    let userId: number;

    if (verifiedState.linkUserId) {
      // Check if this discord_id is already linked elsewhere
      const conflict = db
        .prepare('SELECT id FROM users WHERE discord_id = ? AND id != ?')
        .get(discordProfile.id, verifiedState.linkUserId) as { id: number } | undefined;

      if (conflict) {
        userId = conflict.id;
      } else {
        db.prepare('UPDATE users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?').run(
          discordProfile.id,
          discordTag,
          avatarUrl,
          verifiedState.linkUserId
        );
        userId = verifiedState.linkUserId;
        logPlayerActivity(userId, 'DISCORD_VINCULADO', `Conta Discord @${discordTag} vinculada via OAuth2.`);
      }
    } else {
      const existingByDiscord = db
        .prepare('SELECT id FROM users WHERE discord_id = ?')
        .get(discordProfile.id) as { id: number } | undefined;

      if (existingByDiscord) {
        db.prepare('UPDATE users SET discord_username = ?, discord_avatar = ? WHERE id = ?').run(
          discordTag,
          avatarUrl,
          existingByDiscord.id
        );
        userId = existingByDiscord.id;
      } else {
        const cleanEmail =
          discordProfile.email && isValidEmail(discordProfile.email) ? discordProfile.email.toLowerCase() : null;
        const existingByEmail = cleanEmail
          ? (db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as { id: number } | undefined)
          : undefined;

        if (existingByEmail) {
          db.prepare('UPDATE users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?').run(
            discordProfile.id,
            discordTag,
            avatarUrl,
            existingByEmail.id
          );
          userId = existingByEmail.id;
        } else {
          const insert = db
            .prepare(
              "INSERT INTO users (email, display_name, role, discord_id, discord_username, discord_avatar) VALUES (?, ?, 'player', ?, ?, ?)"
            )
            .run(cleanEmail, displayName, discordProfile.id, discordTag, avatarUrl);
          userId = Number(insert.lastInsertRowid);
          db.prepare('INSERT INTO characters (user_id, character_name, house_slug, galleons) VALUES (?, ?, ?, ?)').run(
            userId,
            displayName,
            'sem-casa',
            150
          );
          logPlayerActivity(userId, 'CONTA_DISCORD', `Ingresso inicial via Discord OAuth2 (@${discordTag}).`);
        }
      }
    }

    const exchangeToken = signPayload({ userId }, 90);
    const safeExchangeJson = JSON.stringify(exchangeToken);

    res.send(`<!doctype html>
<html lang="pt-BR">
  <head><meta charset="utf-8" /><title>Discord Conectado · Beco Diagonal RP</title></head>
  <body style="background:#0B090A;color:#F3E9D2;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
    <div style="text-align:center;padding:24px;">
      <p style="font-size:16px;">Discord autenticado com sucesso. Retornando ao portal...</p>
    </div>
    <script>
      if (window.opener) {
        window.opener.postMessage({ type: 'DISCORD_OAUTH_SUCCESS', exchangeToken: ${safeExchangeJson} }, '*');
        window.close();
      } else {
        window.location.href = '/';
      }
    </script>
  </body>
</html>`);
  };

  app.get(['/auth/discord/callback', '/auth/discord/callback/'], handleDiscordCallback);

  app.post('/api/auth/discord/exchange', (req: Request, res: Response) => {
    const exchangeToken = typeof req.body?.exchangeToken === 'string' ? req.body.exchangeToken : '';
    const verified = verifySignedPayload<{ userId?: number }>(exchangeToken);
    if (!verified || typeof verified.userId !== 'number') {
      res.status(401).json({ error: 'Token de troca Discord inválido ou expirado.' });
      return;
    }

    const user = db
      .prepare('SELECT id, email, display_name, role, discord_id, discord_username, discord_avatar, created_at FROM users WHERE id = ?')
      .get(verified.userId) as AuthenticatedUser | undefined;

    if (!user) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const token = createSessionForUser(user.id);
    res.json({ token, user, character: getCharacterByUserId(user.id) });
  });

  // Player Portal (Authenticated)
  app.get('/api/player/me', requireAuth, async (req: AuthedRequest, res: Response) => {
    const userId = req.user!.id;
    const character = getCharacterByUserId(userId);
    const applications = db
      .prepare('SELECT * FROM whitelist_applications WHERE user_id = ? ORDER BY id DESC')
      .all(userId);
    const activities = db
      .prepare('SELECT id, event_type, description, created_at FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 20')
      .all(userId);
    const announcements = db
      .prepare('SELECT id, title, category, content, author_name, pinned, created_at FROM announcements ORDER BY pinned DESC, id DESC LIMIT 10')
      .all();
    const serverStatus = await fetchRealServerStatus();
    const settings = getSettingsMap();

    res.json({
      user: req.user,
      character,
      latestApplication: applications[0] ?? null,
      applications,
      activities,
      announcements,
      serverStatus,
      serverInfo: {
        connectAddress: settings.server_connect_address || '',
        season: settings.server_season || '',
        discordInviteUrl: settings.discord_invite_url || 'https://discord.com',
        discordSupportUrl: settings.discord_support_url || 'https://discord.com',
      },
    });
  });

  app.put('/api/player/character', requireAuth, (req: AuthedRequest, res: Response) => {
    const userId = req.user!.id;
    const characterName = cleanText(req.body?.character_name, 80);
    const profession = cleanText(req.body?.profession, 80);
    const wand = cleanText(req.body?.wand, 120);
    const biography = cleanText(req.body?.biography, 1000);

    if (characterName.length < 2) {
      res.status(400).json({ error: 'O nome do personagem precisa ter ao menos 2 caracteres.' });
      return;
    }

    db.prepare(
      `UPDATE characters
       SET character_name = ?, profession = ?, wand = ?, biography = ?, updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(characterName, profession || 'Aprendiz do Beco', wand || 'A definir', biography, userId);

    logPlayerActivity(userId, 'PERSONAGEM_ATUALIZADO', `Ficha de "${characterName}" atualizada na Área do Jogador.`);
    res.json({ character: getCharacterByUserId(userId) });
  });

  // Whitelist Admission System
  app.get('/api/whitelist/mine', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM whitelist_applications WHERE user_id = ? ORDER BY id DESC')
      .all(req.user!.id);
    res.json({ applications: rows });
  });

  app.post('/api/whitelist', requireAuth, async (req: AuthedRequest, res: Response) => {
    const userId = req.user!.id;
    const existingPending = db
      .prepare("SELECT id FROM whitelist_applications WHERE user_id = ? AND status = 'pending'")
      .get(userId);

    if (existingPending) {
      res.status(409).json({ error: 'Você já possui uma inscrição de whitelist em análise pela equipe.' });
      return;
    }

    const applicantName = cleanText(req.body?.applicant_name, 80);
    const discordTag = cleanText(req.body?.discord_tag, 80) || req.user!.discord_username || '';
    const age = Number(req.body?.age);
    const characterName = cleanText(req.body?.character_name, 80);
    const preferredHouse = cleanText(req.body?.preferred_house, 40);
    const characterBackstory = cleanText(req.body?.character_backstory, 2500);
    const rpExperience = cleanText(req.body?.rp_experience, 1200);
    const conflictScenario = cleanText(req.body?.conflict_scenario, 1500);
    const rulesAccepted = Boolean(req.body?.rules_accepted);

    if (!applicantName || applicantName.length < 2) {
      res.status(400).json({ error: 'Informe seu nome ou apelido de identificação.' });
      return;
    }
    if (!discordTag || discordTag.length < 2) {
      res.status(400).json({ error: 'Informe seu usuário do Discord para contato da equipe.' });
      return;
    }
    if (!Number.isInteger(age) || age < 13 || age > 99) {
      res.status(400).json({ error: 'Informe uma idade válida (mínimo 13 anos).' });
      return;
    }
    if (!characterName || characterName.length < 3) {
      res.status(400).json({ error: 'Informe o nome completo do personagem.' });
      return;
    }
    if (characterBackstory.length < 40) {
      res.status(400).json({ error: 'A história do personagem precisa ter pelo menos 40 caracteres.' });
      return;
    }
    if (conflictScenario.length < 25) {
      res.status(400).json({ error: 'Descreva sua resposta ao cenário de roleplay com pelo menos 25 caracteres.' });
      return;
    }
    if (!rulesAccepted) {
      res.status(400).json({ error: 'É necessário concordar com as regras oficiais do servidor.' });
      return;
    }

    const validHouse = db.prepare('SELECT slug, name FROM houses WHERE slug = ?').get(preferredHouse) as
      | { slug: string; name: string }
      | undefined;

    const houseSlug = validHouse ? validHouse.slug : 'aurelius';

    const insert = db
      .prepare(
        `INSERT INTO whitelist_applications
         (user_id, applicant_name, discord_tag, discord_id, age, character_name, preferred_house, character_backstory, rp_experience, conflict_scenario, rules_accepted, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending')`
      )
      .run(
        userId,
        applicantName,
        discordTag,
        req.user!.discord_id,
        age,
        characterName,
        houseSlug,
        characterBackstory,
        rpExperience || 'Sem observações adicionais.',
        conflictScenario
      );

    db.prepare("UPDATE characters SET character_name = ?, updated_at = datetime('now') WHERE user_id = ?").run(
      characterName,
      userId
    );

    logPlayerActivity(
      userId,
      'WHITELIST_ENVIADA',
      `Inscrição #${insert.lastInsertRowid} enviada para o personagem "${characterName}".`
    );

    const notified = await notifyDiscordChannel({
      title: 'Nova Inscrição de Whitelist · Beco Diagonal RP',
      description: `Candidatura recebida para análise da equipe de admissão.`,
      color: 0xc89b3c,
      fields: [
        { name: 'Personagem', value: characterName, inline: true },
        { name: 'Discord', value: discordTag, inline: true },
        { name: 'Casa Pretendida', value: validHouse?.name || houseSlug, inline: true },
      ],
    });

    const created = db
      .prepare('SELECT * FROM whitelist_applications WHERE id = ?')
      .get(Number(insert.lastInsertRowid));

    res.status(201).json({ application: created, discordNotified: notified });
  });

  // Admin Panel APIs
  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const applications = db
      .prepare(
        `SELECT w.*, u.email as user_email, u.discord_username as linked_discord
         FROM whitelist_applications w
         JOIN users u ON u.id = w.user_id
         ORDER BY CASE WHEN w.status = 'pending' THEN 0 ELSE 1 END, w.id DESC`
      )
      .all();

    const players = db
      .prepare(
        `SELECT u.id, u.email, u.display_name, u.role, u.discord_id, u.discord_username, u.created_at,
                c.character_name, c.house_slug, c.galleons, c.profession,
                (SELECT status FROM whitelist_applications w WHERE w.user_id = u.id ORDER BY w.id DESC LIMIT 1) as whitelist_status
         FROM users u
         LEFT JOIN characters c ON c.user_id = u.id
         ORDER BY u.id DESC`
      )
      .all();

    const announcements = db.prepare('SELECT * FROM announcements ORDER BY pinned DESC, id DESC').all();
    const houses = db.prepare('SELECT * FROM houses ORDER BY sort_order ASC').all();
    const shops = db.prepare('SELECT * FROM shops ORDER BY sort_order ASC').all();
    const rules = db.prepare('SELECT * FROM rules ORDER BY sort_order ASC, id ASC').all();
    const settings = getSettingsMap();

    res.json({
      applications,
      players,
      announcements,
      houses,
      shops,
      rules,
      settings,
    });
  });

  app.patch('/api/admin/whitelist/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const appId = Number(req.params.id);
    const status = req.body?.status;
    const reviewerNotes = cleanText(req.body?.reviewer_notes, 600);

    if (!Number.isInteger(appId) || (status !== 'approved' && status !== 'rejected')) {
      res.status(400).json({ error: 'Status inválido para revisão da whitelist.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM whitelist_applications WHERE id = ?').get(appId) as
      | { id: number; user_id: number; character_name: string; preferred_house: string; discord_tag: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Inscrição não encontrada.' });
      return;
    }

    db.prepare(
      `UPDATE whitelist_applications
       SET status = ?, reviewer_notes = ?, reviewed_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(status, reviewerNotes, req.user!.display_name, appId);

    if (status === 'approved') {
      db.prepare(
        `UPDATE characters
         SET house_slug = ?, character_name = ?, updated_at = datetime('now')
         WHERE user_id = ?`
      ).run(existing.preferred_house, existing.character_name, existing.user_id);
    }

    logPlayerActivity(
      existing.user_id,
      status === 'approved' ? 'WHITELIST_APROVADA' : 'WHITELIST_REPROVADA',
      status === 'approved'
        ? `Sua whitelist para "${existing.character_name}" foi aprovada por ${req.user!.display_name}.`
        : `Sua whitelist para "${existing.character_name}" foi reprovada. Motivo: ${reviewerNotes || 'Verifique as diretrizes do servidor.'}`
    );

    await notifyDiscordChannel({
      title:
        status === 'approved'
          ? 'Whitelist Aprovada · Beco Diagonal RP'
          : 'Whitelist Revisada · Beco Diagonal RP',
      description:
        status === 'approved'
          ? `O personagem **${existing.character_name}** teve sua entrada autorizada no Beco.`
          : `A candidatura de **${existing.character_name}** não foi aprovada nesta revisão.`,
      color: status === 'approved' ? 0x248a5e : 0x9e2a3b,
      fields: [
        { name: 'Candidato (Discord)', value: existing.discord_tag, inline: true },
        { name: 'Avaliador', value: req.user!.display_name, inline: true },
      ],
    });

    const updated = db.prepare('SELECT * FROM whitelist_applications WHERE id = ?').get(appId);
    res.json({ application: updated });
  });

  app.patch('/api/admin/players/:userId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const targetUserId = Number(req.params.userId);
    if (!Number.isInteger(targetUserId)) {
      res.status(400).json({ error: 'ID de jogador inválido.' });
      return;
    }

    const galleons = req.body?.galleons;
    const houseSlug = cleanText(req.body?.house_slug, 40);
    const profession = cleanText(req.body?.profession, 80);

    if (typeof galleons === 'number' && Number.isFinite(galleons) && galleons >= 0 && galleons <= 10000000) {
      db.prepare("UPDATE characters SET galleons = ?, updated_at = datetime('now') WHERE user_id = ?").run(
        Math.floor(galleons),
        targetUserId
      );
      logPlayerActivity(targetUserId, 'TESOURARIA', `Saldo ajustado pela administração para ${Math.floor(galleons)} Galeões.`);
    }

    if (houseSlug) {
      db.prepare("UPDATE characters SET house_slug = ?, updated_at = datetime('now') WHERE user_id = ?").run(
        houseSlug,
        targetUserId
      );
    }

    if (profession) {
      db.prepare("UPDATE characters SET profession = ?, updated_at = datetime('now') WHERE user_id = ?").run(
        profession,
        targetUserId
      );
    }

    res.json({ ok: true, character: getCharacterByUserId(targetUserId) });
  });

  app.post('/api/admin/announcements', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const title = cleanText(req.body?.title, 120);
    const category = cleanText(req.body?.category, 40) || 'Comunicado';
    const content = cleanText(req.body?.content, 1500);
    const pinned = req.body?.pinned ? 1 : 0;

    if (title.length < 3 || content.length < 10) {
      res.status(400).json({ error: 'Título e conteúdo do comunicado são obrigatórios.' });
      return;
    }

    const insert = db
      .prepare('INSERT INTO announcements (title, category, content, author_name, pinned) VALUES (?, ?, ?, ?, ?)')
      .run(title, category, content, req.user!.display_name, pinned);

    await notifyDiscordChannel({
      title: `Comunicado Oficial: ${title}`,
      description: content.slice(0, 400),
      color: 0xc89b3c,
      fields: [{ name: 'Categoria', value: category, inline: true }],
    });

    const created = db.prepare('SELECT * FROM announcements WHERE id = ?').get(Number(insert.lastInsertRowid));
    res.status(201).json({ announcement: created });
  });

  app.delete('/api/admin/announcements/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.put('/api/admin/houses/:slug', requireAdmin, (req: AuthedRequest, res: Response) => {
    const slug = cleanText(req.params.slug, 40);
    const name = cleanText(req.body?.name, 80);
    const motto = cleanText(req.body?.motto, 120);
    const description = cleanText(req.body?.description, 800);
    const founderLore = cleanText(req.body?.founder_lore, 500);

    if (!name || !motto || !description) {
      res.status(400).json({ error: 'Nome, lema e descrição da casa são obrigatórios.' });
      return;
    }

    db.prepare(
      'UPDATE houses SET name = ?, motto = ?, description = ?, founder_lore = ? WHERE slug = ?'
    ).run(name, motto, description, founderLore, slug);

    const updated = db.prepare('SELECT * FROM houses WHERE slug = ?').get(slug);
    res.json({ house: updated });
  });

  app.post('/api/admin/rules', requireAdmin, (req: AuthedRequest, res: Response) => {
    const category = cleanText(req.body?.category, 60) || 'Geral';
    const title = cleanText(req.body?.title, 120);
    const description = cleanText(req.body?.description, 800);
    if (title.length < 3 || description.length < 10) {
      res.status(400).json({ error: 'Título e descrição da regra são obrigatórios.' });
      return;
    }
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM rules').get() as { m: number };
    const insert = db
      .prepare('INSERT INTO rules (category, title, description, sort_order) VALUES (?, ?, ?, ?)')
      .run(category, title, description, maxOrder.m + 1);
    const created = db.prepare('SELECT * FROM rules WHERE id = ?').get(Number(insert.lastInsertRowid));
    res.status(201).json({ rule: created });
  });

  app.delete('/api/admin/rules/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    db.prepare('DELETE FROM rules WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
    const allowedKeys = [
      'hero_headline',
      'hero_subtitle',
      'server_connect_address',
      'server_season',
      'discord_invite_url',
      'discord_support_url',
      'game_server_status_url',
    ];

    const upsert = db.prepare(
      `INSERT INTO portal_settings (key, value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    );

    for (const key of allowedKeys) {
      if (typeof req.body?.[key] === 'string') {
        let value = cleanText(req.body[key], 500);
        if (key === 'discord_invite_url' || key === 'discord_support_url') {
          value = sanitizeExternalUrl(value) || 'https://discord.com';
        }
        if (key === 'game_server_status_url' && value !== '') {
          const safe = assertSafeStatusUrl(value);
          if (!safe) {
            res.status(400).json({
              error: 'A URL de status do servidor deve usar HTTPS público válido (sem IPs internos ou localhost).',
            });
            return;
          }
          value = safe.toString();
        }
        upsert.run(key, value);
      }
    }

    res.json({ settings: getSettingsMap() });
  });

  // Bot Bridge API (authenticated via BOT_API_KEY for VPS Discord bots)
  app.get('/api/bot/whitelist/:discordId', requireBotAuth, (req: Request, res: Response) => {
    const discordId = cleanText(req.params.discordId, 64);
    if (!discordId) {
      res.status(400).json({ error: 'Discord ID inválido.' });
      return;
    }

    const user = db
      .prepare('SELECT id, display_name, discord_id, discord_username, role FROM users WHERE discord_id = ?')
      .get(discordId) as
      | { id: number; display_name: string; discord_id: string; discord_username: string | null; role: string }
      | undefined;

    if (!user) {
      res.status(404).json({ error: 'Nenhum usuário vinculado a este Discord ID no portal.' });
      return;
    }

    const character = getCharacterByUserId(user.id);
    const latestApplication = db
      .prepare('SELECT * FROM whitelist_applications WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(user.id);

    res.json({ user, character, latestApplication: latestApplication ?? null });
  });

  app.get('/api/bot/whitelist-pending', requireBotAuth, (_req: Request, res: Response) => {
    const pending = db
      .prepare("SELECT id, applicant_name, discord_tag, discord_id, character_name, preferred_house, created_at FROM whitelist_applications WHERE status = 'pending' ORDER BY id ASC LIMIT 25")
      .all();
    res.json({ pending });
  });

  app.post('/api/bot/whitelist/:id/review', requireBotAuth, (req: Request, res: Response) => {
    const appId = Number(req.params.id);
    const status = req.body?.status;
    const reviewerNotes = cleanText(req.body?.reviewer_notes, 600);
    const reviewerName = cleanText(req.body?.reviewer_name, 80) || 'Bot Discord';

    if (!Number.isInteger(appId) || (status !== 'approved' && status !== 'rejected')) {
      res.status(400).json({ error: 'Informe um ID válido e status approved ou rejected.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM whitelist_applications WHERE id = ?').get(appId) as
      | { id: number; user_id: number; character_name: string; preferred_house: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Inscrição não encontrada.' });
      return;
    }

    db.prepare(
      `UPDATE whitelist_applications
       SET status = ?, reviewer_notes = ?, reviewed_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(status, reviewerNotes, reviewerName, appId);

    if (status === 'approved') {
      db.prepare(
        `UPDATE characters SET house_slug = ?, character_name = ?, updated_at = datetime('now') WHERE user_id = ?`
      ).run(existing.preferred_house, existing.character_name, existing.user_id);
    }

    logPlayerActivity(
      existing.user_id,
      status === 'approved' ? 'WHITELIST_APROVADA' : 'WHITELIST_REPROVADA',
      `Decisão via bot Discord (${reviewerName}): ${status === 'approved' ? 'aprovada' : 'reprovada'}.`
    );

    res.json({ ok: true, id: appId, status });
  });

  app.post('/api/bot/server-status', requireBotAuth, (req: Request, res: Response) => {
    const online = Boolean(req.body?.online);
    const playersOnline =
      typeof req.body?.playersOnline === 'number' && Number.isFinite(req.body.playersOnline)
        ? Math.max(0, Math.floor(req.body.playersOnline))
        : null;
    const maxPlayers =
      typeof req.body?.maxPlayers === 'number' && Number.isFinite(req.body.maxPlayers)
        ? Math.max(1, Math.floor(req.body.maxPlayers))
        : null;
    const serverName = cleanText(req.body?.serverName, 80) || null;

    pushedServerStatus = {
      online,
      playersOnline,
      maxPlayers,
      serverName,
      updatedAtMs: Date.now(),
    };

    res.json({ ok: true, status: pushedServerStatus });
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Beco Diagonal RP Portal running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Beco Diagonal RP server:', err);
  process.exit(1);
});
