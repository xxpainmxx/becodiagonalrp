import { useEffect, useState, type FormEvent } from 'react';
import { X, LogOut, Shield, User, Coins, ScrollText, MessageSquare, Save } from 'lucide-react';
import type { PlayerPortalData, PortalHouse } from '../types/portal';
import { portalApi, setAuthToken } from '../lib/api';
import { AdminPanel } from './AdminPanel';
import { HouseCrest } from './HouseCrest';

interface PlayerPortalModalProps {
  open: boolean;
  onClose: () => void;
  houses: PortalHouse[];
  playerData: PlayerPortalData | null;
  discordOAuthConfigured: boolean;
  onAuthSuccess: (token: string) => Promise<void>;
  onConnectDiscord: () => void;
  onPortalRefresh: () => Promise<void>;
  onLoggedOut: () => void;
}

type AuthMode = 'login' | 'register' | 'admin_setup';

export function PlayerPortalModal({
  open,
  onClose,
  houses,
  playerData,
  discordOAuthConfigured,
  onAuthSuccess,
  onConnectDiscord,
  onPortalRefresh,
  onLoggedOut,
}: PlayerPortalModalProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [portalTab, setPortalTab] = useState<'character' | 'admin'>('character');

  // Auth form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [characterName, setCharacterName] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [bootstrapStatus, setBootstrapStatus] = useState<{
    hasAdmin: boolean;
    hasEnvPasscode: boolean;
    canClaimFirstAdmin: boolean;
  } | null>(null);

  // Character editing states
  const [editCharName, setEditCharName] = useState('');
  const [editProfession, setEditProfession] = useState('');
  const [editWand, setEditWand] = useState('');
  const [editBio, setEditBio] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (open && !playerData) {
      portalApi
        .fetchAdminBootstrapStatus()
        .then(setBootstrapStatus)
        .catch(() => setBootstrapStatus(null));
    }
  }, [open, playerData]);

  useEffect(() => {
    if (playerData?.character) {
      setEditCharName(playerData.character.character_name);
      setEditProfession(playerData.character.profession);
      setEditWand(playerData.character.wand);
      setEditBio(playerData.character.biography);
    }
  }, [playerData]);

  if (!open) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      if (authMode === 'login') {
        const res = await portalApi.login({ email, password });
        setAuthToken(res.token);
        await onAuthSuccess(res.token);
      } else if (authMode === 'register') {
        const res = await portalApi.register({
          email,
          displayName,
          characterName: characterName || displayName,
          password,
        });
        setAuthToken(res.token);
        await onAuthSuccess(res.token);
      } else {
        const res = await portalApi.bootstrapAdmin({
          email,
          displayName,
          password,
          passcode: adminPasscode || undefined,
        });
        setAuthToken(res.token);
        await onAuthSuccess(res.token);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCharacter = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      await portalApi.updateCharacter({
        character_name: editCharName,
        profession: editProfession,
        wand: editWand,
        biography: editBio,
      });
      setFeedback('Ficha do personagem atualizada.');
      await onPortalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar ficha.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await portalApi.logout().catch(() => undefined);
    setAuthToken(null);
    onLoggedOut();
  };

  const characterHouse = houses.find((h) => h.slug === playerData?.character?.house_slug);
  const wlStatus = playerData?.latestApplication?.status;
  const wlLabel =
    wlStatus === 'approved'
      ? 'Aprovada'
      : wlStatus === 'rejected'
        ? 'Reprovada'
        : wlStatus === 'pending'
          ? 'Em Análise'
          : 'Não enviada';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Área do Jogador e Administração"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#C89B3C]/30 bg-[#0E0B0B]">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#C89B3C]/18 bg-[#141010] px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#C89B3C]">Portal Individual</p>
            <h2 className="font-display text-lg font-semibold text-[#FAF3E6] sm:text-xl">
              {playerData ? `Área do Jogador · ${playerData.user.display_name}` : 'Acessar Área do Jogador'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {playerData && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#C89B3C]/25 px-3 py-1.5 text-xs text-[#D8CCB8] hover:border-[#E06C75]/60 hover:text-[#F5B7BC] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            )}
            <button
              type="button"
              aria-label="Fechar janela"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#C89B3C]/20 text-[#BFB39F] hover:border-[#C89B3C] hover:text-[#FAF3E6] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-7">
          {!playerData ? (
            <div className="mx-auto max-w-md space-y-6">
              <div className="flex flex-wrap gap-1 rounded-lg border border-[#C89B3C]/18 bg-[#151111] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError(null);
                  }}
                  className={`flex-1 min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    authMode === 'login' ? 'bg-[#C89B3C] text-[#140E0A]' : 'text-[#BFB39F] hover:text-[#FAF3E6]'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError(null);
                  }}
                  className={`flex-1 min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    authMode === 'register' ? 'bg-[#C89B3C] text-[#140E0A]' : 'text-[#BFB39F] hover:text-[#FAF3E6]'
                  }`}
                >
                  Criar Conta
                </button>
                {(bootstrapStatus?.canClaimFirstAdmin || bootstrapStatus?.hasEnvPasscode) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('admin_setup');
                      setError(null);
                    }}
                    className={`flex-1 min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      authMode === 'admin_setup' ? 'bg-[#C89B3C] text-[#140E0A]' : 'text-[#BFB39F] hover:text-[#FAF3E6]'
                    }`}
                  >
                    Administração
                  </button>
                )}
              </div>

              {authMode === 'admin_setup' && (
                <div className="rounded-md border border-[#C89B3C]/25 bg-[#181312] p-4 text-xs leading-relaxed text-[#D8CCB8]">
                  {bootstrapStatus?.canClaimFirstAdmin
                    ? 'Configuração inicial: nenhum administrador foi registrado ainda. Crie a conta administrativa principal para gerenciar whitelists, jogadores e comunicados.'
                    : 'Informe o código administrativo configurado no servidor para vincular ou criar sua conta de administrador.'}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode !== 'login' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-[#D8CCB8]">
                      Nome de Exibição
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ex.: Arthur Pendelton"
                      className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#120E0E] px-3.5 py-2.5 text-sm text-[#FAF3E6]"
                    />
                  </div>
                )}

                {authMode === 'register' && (
                  <div>
                    <label htmlFor="auth-char" className="block text-xs font-medium text-[#D8CCB8]">
                      Nome Inicial do Personagem
                    </label>
                    <input
                      id="auth-char"
                      type="text"
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      placeholder="Opcional (pode editar depois)"
                      className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#120E0E] px-3.5 py-2.5 text-sm text-[#FAF3E6]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-[#D8CCB8]">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#120E0E] px-3.5 py-2.5 text-sm text-[#FAF3E6]"
                  />
                </div>

                <div>
                  <label htmlFor="auth-pass" className="block text-xs font-medium text-[#D8CCB8]">
                    Senha {authMode === 'admin_setup' ? '(mín. 8 caracteres)' : '(mín. 6 caracteres)'}
                  </label>
                  <input
                    id="auth-pass"
                    type="password"
                    required
                    minLength={authMode === 'admin_setup' ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#120E0E] px-3.5 py-2.5 text-sm text-[#FAF3E6]"
                  />
                </div>

                {authMode === 'admin_setup' && bootstrapStatus?.hasEnvPasscode && (
                  <div>
                    <label htmlFor="auth-passcode" className="block text-xs font-medium text-[#D8CCB8]">
                      Código Administrativo (ADMIN_PASSCODE)
                    </label>
                    <input
                      id="auth-passcode"
                      type="password"
                      required
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#120E0E] px-3.5 py-2.5 text-sm text-[#FAF3E6]"
                    />
                  </div>
                )}

                {error && (
                  <p role="alert" className="rounded-md border border-[#E06C75]/40 bg-[#3B1219]/40 px-3.5 py-2 text-xs text-[#F5B7BC]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-md bg-[#C89B3C] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#140E0A] hover:bg-[#DFB252] disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Processando...'
                    : authMode === 'login'
                      ? 'Entrar no Portal'
                      : authMode === 'register'
                        ? 'Criar Conta de Jogador'
                        : 'Confirmar Conta Administrativa'}
                </button>
              </form>

              {discordOAuthConfigured && (
                <div className="border-t border-[#C89B3C]/15 pt-4">
                  <button
                    type="button"
                    onClick={onConnectDiscord}
                    className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#C89B3C]/40 bg-[#181312] px-4 py-2 text-xs font-semibold text-[#FAF3E6] hover:border-[#E0B85C] cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 text-[#C89B3C]" aria-hidden="true" />
                    <span>Continuar com Discord OAuth2</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Role-Aware Switcher */}
              {playerData.user.role === 'admin' && (
                <div className="flex gap-2 border-b border-[#C89B3C]/15 pb-4">
                  <button
                    type="button"
                    onClick={() => setPortalTab('character')}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      portalTab === 'character'
                        ? 'bg-[#C89B3C] text-[#140E0A]'
                        : 'border border-[#C89B3C]/20 text-[#D8CCB8] hover:text-[#FAF3E6]'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Meu Personagem</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab('admin')}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      portalTab === 'admin'
                        ? 'bg-[#C89B3C] text-[#140E0A]'
                        : 'border border-[#C89B3C]/20 text-[#D8CCB8] hover:text-[#FAF3E6]'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Painel Administrativo</span>
                  </button>
                </div>
              )}

              {portalTab === 'admin' && playerData.user.role === 'admin' ? (
                <AdminPanel onDataChanged={onPortalRefresh} />
              ) : (
                <div className="space-y-8">
                  {/* Top KPI Summary Row (Real DB Data) */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-4">
                      <p className="text-xs text-[#9E917E]">Personagem</p>
                      <p className="mt-1 font-display text-lg font-semibold text-[#FAF3E6] truncate">
                        {playerData.character.character_name}
                      </p>
                      <p className="mt-1 text-xs text-[#BFB39F]">{playerData.character.profession}</p>
                    </div>

                    <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-[#9E917E]">Casa Vinculada</p>
                          <p className="mt-1 font-display text-lg font-semibold text-[#FAF3E6]">
                            {characterHouse?.name || 'Sem Casa Definida'}
                          </p>
                        </div>
                        {characterHouse && (
                          <HouseCrest
                            emblemKey={characterHouse.emblem_key}
                            primaryColor={characterHouse.primary_color}
                            accentColor={characterHouse.accent_color}
                            className="h-10 w-9 shrink-0"
                          />
                        )}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-4">
                      <p className="text-xs text-[#9E917E]">Cofre em Galeões</p>
                      <div className="mt-1 flex items-center gap-2">
                        <Coins className="h-5 w-5 text-[#E0B85C]" aria-hidden="true" />
                        <span className="font-mono text-2xl font-semibold tabular-nums text-[#E0B85C]">
                          {playerData.character.galleons}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#9E917E]">Registrado no Banco Central</p>
                    </div>

                    <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-4">
                      <p className="text-xs text-[#9E917E]">Status da Whitelist</p>
                      <div className="mt-1 flex items-center gap-2">
                        <ScrollText className="h-4 w-4 text-[#C89B3C]" aria-hidden="true" />
                        <span className="font-display text-lg font-semibold text-[#FAF3E6]">{wlLabel}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#9E917E]">
                        {playerData.user.discord_username
                          ? `Discord: @${playerData.user.discord_username}`
                          : 'Discord não vinculado'}
                      </p>
                    </div>
                  </div>

                  {/* Character Sheet + Server Info / Activity History */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <form
                      onSubmit={handleSaveCharacter}
                      className="space-y-4 rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-5 lg:col-span-6"
                    >
                      <h3 className="font-display text-base font-semibold text-[#FAF3E6]">
                        Informações do Personagem
                      </h3>
                      <div>
                        <label htmlFor="char-name" className="block text-xs text-[#BFB39F]">
                          Nome do Personagem
                        </label>
                        <input
                          id="char-name"
                          type="text"
                          required
                          minLength={2}
                          value={editCharName}
                          onChange={(e) => setEditCharName(e.target.value)}
                          className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="char-prof" className="block text-xs text-[#BFB39F]">
                            Profissão / Ofício
                          </label>
                          <input
                            id="char-prof"
                            type="text"
                            value={editProfession}
                            onChange={(e) => setEditProfession(e.target.value)}
                            className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                          />
                        </div>
                        <div>
                          <label htmlFor="char-wand" className="block text-xs text-[#BFB39F]">
                            Varinha
                          </label>
                          <input
                            id="char-wand"
                            type="text"
                            value={editWand}
                            onChange={(e) => setEditWand(e.target.value)}
                            className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="char-bio" className="block text-xs text-[#BFB39F]">
                          Notas & Biografia
                        </label>
                        <textarea
                          id="char-bio"
                          rows={3}
                          value={editBio}
                          onChange={(e) => setEditBio(e.target.value)}
                          placeholder="Histórico, alianças e anotações de roleplay..."
                          className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                        />
                      </div>

                      {error && <p className="text-xs text-[#F5B7BC]">{error}</p>}
                      {feedback && <p className="text-xs text-[#A3E4C6]">{feedback}</p>}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#140E0A] hover:bg-[#DFB252] cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salvar Ficha</span>
                        </button>

                        {!playerData.user.discord_id && discordOAuthConfigured && (
                          <button
                            type="button"
                            onClick={onConnectDiscord}
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#C89B3C]/40 px-4 py-2 text-xs font-semibold text-[#F3E7CE] hover:border-[#E0B85C] cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-[#C89B3C]" aria-hidden="true" />
                            <span>Vincular Discord</span>
                          </button>
                        )}
                      </div>
                    </form>

                    {/* Activity Logs + Server Details */}
                    <div className="space-y-6 lg:col-span-6">
                      <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-5 space-y-2 text-xs">
                        <h3 className="font-display text-base font-semibold text-[#FAF3E6]">
                          Informações do Servidor
                        </h3>
                        <p className="text-[#C9BDA8]">
                          <span className="text-[#9E917E]">Temporada:</span> {playerData.serverInfo.season}
                        </p>
                        <p className="text-[#C9BDA8]">
                          <span className="text-[#9E917E]">Conexão:</span>{' '}
                          {wlStatus === 'approved' || playerData.user.role === 'admin'
                            ? playerData.serverInfo.connectAddress
                            : 'Liberado automaticamente após aprovação na Whitelist'}
                        </p>
                        <p className="text-[#C9BDA8]">
                          <span className="text-[#9E917E]">Status em tempo real:</span>{' '}
                          {playerData.serverStatus.integrated
                            ? `${playerData.serverStatus.online ? 'Online' : 'Offline'}${
                                playerData.serverStatus.playersOnline !== null
                                  ? ` · ${playerData.serverStatus.playersOnline} jogadores`
                                  : ''
                              }`
                            : 'Aguardando vinculação de endpoint pela administração'}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#C89B3C]/18 bg-[#141010] p-5">
                        <h3 className="font-display text-base font-semibold text-[#FAF3E6]">
                          Histórico de Atividades
                        </h3>
                        {playerData.activities.length === 0 ? (
                          <p className="mt-3 text-xs text-[#9E917E]">Nenhuma movimentação registrada ainda.</p>
                        ) : (
                          <ul className="mt-3 max-h-48 space-y-2.5 overflow-y-auto pr-1 text-xs">
                            {playerData.activities.map((act) => (
                              <li key={act.id} className="border-b border-[#C89B3C]/10 pb-2 last:border-b-0">
                                <div className="flex items-center justify-between gap-2 text-[#9E917E]">
                                  <span className="font-medium text-[#C89B3C]">{act.event_type}</span>
                                  <span className="font-mono tabular-nums">
                                    {new Date(act.created_at + 'Z').toLocaleString('pt-BR')}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[#D8CCB8]">{act.description}</p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
