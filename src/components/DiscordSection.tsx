import { ExternalLink, LifeBuoy, MessageSquare, ShieldCheck, Bell } from 'lucide-react';
import type { PortalAnnouncement, PortalSettings, UserAccount, WhitelistApplication } from '../types/portal';

interface DiscordSectionProps {
  settings: PortalSettings;
  announcements: PortalAnnouncement[];
  discordStatus: {
    oauthConfigured: boolean;
    botConfigured: boolean;
    callbackUri: string;
  };
  user: UserAccount | null;
  latestApplication: WhitelistApplication | null;
  onConnectDiscord: () => void;
}

export function DiscordSection({
  settings,
  announcements,
  discordStatus,
  user,
  latestApplication,
  onConnectDiscord,
}: DiscordSectionProps) {
  const whitelistLabel =
    latestApplication?.status === 'approved'
      ? 'Aprovada'
      : latestApplication?.status === 'rejected'
        ? 'Reprovada'
        : latestApplication?.status === 'pending'
          ? 'Em Análise'
          : 'Não enviada';

  return (
    <section id="discord" className="border-b border-[#C89B3C]/12 bg-[#0B090A] py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Discord OAuth2, Identity, Support & Bot Status */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">Discord Oficial</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
                Integração direta com nossa comunidade e bot oficial
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#BFB39F] sm:text-base">
                Vincule sua conta via Discord OAuth2 para autenticar sua identidade no portal, sincronizar sua situação
                de whitelist, abrir tickets de suporte e acompanhar comunicados da administração.
              </p>
            </div>

            <div className="rounded-lg border border-[#C89B3C]/20 bg-[#141010] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C89B3C]/12 pb-4">
                <div>
                  <p className="text-xs text-[#9E917E]">Identificação Discord</p>
                  {user?.discord_id ? (
                    <div className="mt-1 flex items-center gap-3">
                      {user.discord_avatar && (
                        <img
                          src={user.discord_avatar}
                          alt={`Avatar de ${user.discord_username}`}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded-full border border-[#C89B3C]/40 object-cover"
                        />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-[#FAF3E6]">@{user.discord_username}</p>
                        <p className="font-mono text-xs text-[#9E917E]">ID: {user.discord_id}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-[#D8CCB8]">Nenhuma conta Discord vinculada nesta sessão</p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs text-[#9E917E]">Situação da Whitelist</p>
                  <p className="mt-1 text-sm font-semibold text-[#E0B85C]">{whitelistLabel}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#B5A792]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#C89B3C]" aria-hidden="true" />
                  <span>
                    OAuth2 Discord:{' '}
                    {discordStatus.oauthConfigured
                      ? 'Ativo e configurado no servidor'
                      : 'Aguardando configuração de DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#C89B3C]" aria-hidden="true" />
                  <span>
                    Notificações de Bot/Webhook:{' '}
                    {discordStatus.botConfigured
                      ? 'Envio automático ativo para eventos de whitelist e comunicados'
                      : 'Aguardando DISCORD_WEBHOOK_URL ou DISCORD_BOT_TOKEN'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {discordStatus.oauthConfigured ? (
                  <button
                    type="button"
                    onClick={onConnectDiscord}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold tracking-wider text-[#140E0A] transition-colors hover:bg-[#DFB252] cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>{user?.discord_id ? 'Atualizar Vínculo Discord' : 'Autenticar com Discord'}</span>
                  </button>
                ) : (
                  <div className="w-full rounded-md border border-[#C89B3C]/18 bg-[#1A1413] p-3 text-xs text-[#B5A792]">
                    Callback URI para configurar no Discord Developer Portal:{' '}
                    <code className="font-mono text-[#E0B85C] break-all">{discordStatus.callbackUri}</code>
                  </div>
                )}

                <a
                  href={settings.discord_invite_url || 'https://discord.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#C89B3C]/40 bg-[#191413] px-4 py-2 text-xs font-semibold text-[#F3E7CE] transition-colors hover:border-[#E0B85C]"
                >
                  <span>Entrar no Servidor Discord</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#C89B3C]" aria-hidden="true" />
                </a>

                <a
                  href={settings.discord_support_url || 'https://discord.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#C89B3C]/25 bg-transparent px-4 py-2 text-xs font-semibold text-[#D8CCB8] transition-colors hover:border-[#C89B3C]/50 hover:text-[#FAF3E6]"
                >
                  <LifeBuoy className="h-3.5 w-3.5 text-[#2E9E6B]" aria-hidden="true" />
                  <span>Tickets & Suporte</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right: Official Announcements */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#FAF3E6]">Comunicados da Administração</h3>
              <span className="font-mono text-xs tabular-nums text-[#9E917E]">
                {announcements.length} registros
              </span>
            </div>

            {announcements.length === 0 ? (
              <div className="rounded-lg border border-[#C89B3C]/16 bg-[#141010] p-6 text-sm text-[#9E917E]">
                Nenhum comunicado publicado pela administração até o momento.
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.slice(0, 4).map((item) => (
                  <article
                    key={item.id}
                    className="rounded-lg border border-[#C89B3C]/16 bg-[#141010] p-5 transition-colors hover:border-[#C89B3C]/35"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E917E]">
                      <span className="font-medium text-[#C89B3C]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.author_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(item.created_at + 'Z').toLocaleDateString('pt-BR')}
                      </span>
                      {item.pinned === 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2E9E6B]">Fixado</span>
                        </>
                      )}
                    </div>
                    <h4 className="mt-2 font-display text-lg font-semibold text-[#FAF3E6]">{item.title}</h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#C9BDA8]">{item.content}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
