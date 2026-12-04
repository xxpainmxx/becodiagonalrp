import { useEffect, useState, type FormEvent } from 'react';
import { Check, X, Trash2, Plus, Save } from 'lucide-react';
import type { AdminOverviewData, PortalSettings, WhitelistStatus } from '../types/portal';
import { portalApi } from '../lib/api';

interface AdminPanelProps {
  onDataChanged: () => Promise<void>;
}

type AdminTab = 'whitelist' | 'players' | 'announcements' | 'content';

const EMPTY_SETTINGS: PortalSettings = {
  hero_headline: '',
  hero_subtitle: '',
  server_connect_address: '',
  server_season: '',
  discord_invite_url: '',
  discord_support_url: '',
  game_server_status_url: '',
};

export function AdminPanel({ onDataChanged }: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('whitelist');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [wlFilter, setWlFilter] = useState<'all' | WhitelistStatus>('pending');
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState('Comunicado');
  const [annContent, setAnnContent] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  // Rule form
  const [ruleCategory, setRuleCategory] = useState('Imersão & Roleplay');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleDescription, setRuleDescription] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState<PortalSettings>(EMPTY_SETTINGS);

  // House edit form
  const [editingHouseSlug, setEditingHouseSlug] = useState<string>('aurelius');
  const [houseForm, setHouseForm] = useState({ name: '', motto: '', description: '', founder_lore: '' });

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await portalApi.fetchAdminOverview();
      setData(res);
      setSettingsForm(res.settings);
      const selected = res.houses.find((h) => h.slug === editingHouseSlug) || res.houses[0];
      if (selected) {
        setEditingHouseSlug(selected.slug);
        setHouseForm({
          name: selected.name,
          motto: selected.motto,
          description: selected.description,
          founder_lore: selected.founder_lore,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar painel administrativo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const handleReview = async (id: number, status: 'approved' | 'rejected') => {
    setError(null);
    setFeedback(null);
    try {
      await portalApi.reviewWhitelist(id, status, reviewNotes[id] || '');
      setFeedback(
        status === 'approved'
          ? `Inscrição #${id} aprovada e registrada no banco de dados.`
          : `Inscrição #${id} reprovada com parecer salvo.`
      );
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao revisar inscrição.');
    }
  };

  const handleGalleonsUpdate = async (userId: number, currentGalleons: number) => {
    const nextValue = window.prompt('Novo saldo de Galeões para este jogador:', String(currentGalleons));
    if (nextValue === null) return;
    const parsed = Number(nextValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Valor de galeões inválido.');
      return;
    }
    try {
      await portalApi.updatePlayerAdmin(userId, { galleons: parsed });
      setFeedback('Saldo de Galeões atualizado.');
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar jogador.');
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await portalApi.createAnnouncement({
        title: annTitle,
        category: annCategory,
        content: annContent,
        pinned: annPinned,
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnPinned(false);
      setFeedback('Comunicado publicado no portal.');
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao publicar comunicado.');
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    try {
      await portalApi.deleteAnnouncement(id);
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover comunicado.');
    }
  };

  const handleCreateRule = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await portalApi.createRule({
        category: ruleCategory,
        title: ruleTitle,
        description: ruleDescription,
      });
      setRuleTitle('');
      setRuleDescription('');
      setFeedback('Regra adicionada ao Código de Conduta.');
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar regra.');
    }
  };

  const handleDeleteRule = async (id: number) => {
    try {
      await portalApi.deleteRule(id);
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir regra.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await portalApi.updatePortalSettings(settingsForm);
      setFeedback('Configurações do servidor e conteúdo do portal atualizados.');
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    }
  };

  const handleSaveHouse = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await portalApi.updateHouse(editingHouseSlug, houseForm);
      setFeedback('Conteúdo da Casa atualizado.');
      await loadOverview();
      await onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar Casa.');
    }
  };

  if (loading && !data) {
    return <p className="py-8 text-sm text-[#B5A792]">Carregando console administrativo...</p>;
  }

  if (!data) {
    return (
      <p role="alert" className="py-8 text-sm text-[#F5B7BC]">
        {error || 'Não foi possível carregar os dados administrativos.'}
      </p>
    );
  }

  const filteredApplications = data.applications.filter((app) =>
    wlFilter === 'all' ? true : app.status === wlFilter
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#C89B3C]/20 bg-[#0D0A0A] p-1">
        {[
          { id: 'whitelist' as const, label: `Inscrições (${data.applications.filter((a) => a.status === 'pending').length})` },
          { id: 'players' as const, label: `Jogadores (${data.players.length})` },
          { id: 'announcements' as const, label: 'Comunicados' },
          { id: 'content' as const, label: 'Portal & Servidor' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id ? 'bg-[#C89B3C] text-[#140E0A]' : 'text-[#BFB39F] hover:text-[#FAF3E6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-[#E06C75]/40 bg-[#3B1219]/40 px-4 py-2.5 text-xs text-[#F5B7BC]">
          {error}
        </p>
      )}
      {feedback && (
        <p role="status" className="rounded-md border border-[#2E9E6B]/40 bg-[#0E3323]/50 px-4 py-2.5 text-xs text-[#A3E4C6]">
          {feedback}
        </p>
      )}

      {/* TAB 1: WHITELIST */}
      {tab === 'whitelist' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['pending', 'Pendentes'],
                ['approved', 'Aprovadas'],
                ['rejected', 'Reprovadas'],
                ['all', 'Todas'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setWlFilter(key)}
                className={`min-h-[34px] rounded-md border px-3 py-1 text-xs transition-colors cursor-pointer ${
                  wlFilter === key
                    ? 'border-[#C89B3C] bg-[#1E1715] text-[#E0B85C]'
                    : 'border-[#C89B3C]/15 text-[#9E917E] hover:text-[#FAF3E6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredApplications.length === 0 ? (
            <div className="rounded-lg border border-[#C89B3C]/15 bg-[#0F0C0C] p-6 text-sm text-[#9E917E]">
              Nenhuma inscrição encontrada neste filtro.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApplications.map((app) => (
                <div key={app.id} className="rounded-lg border border-[#C89B3C]/20 bg-[#120E0E] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C89B3C]/12 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E917E]">
                        <span className="font-mono tabular-nums text-[#C89B3C]">#{app.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{app.applicant_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>Discord: {app.discord_tag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{app.age} anos</span>
                      </div>
                      <h4 className="mt-1 font-display text-lg font-semibold text-[#FAF3E6]">
                        {app.character_name}
                      </h4>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        app.status === 'approved'
                          ? 'text-[#2E9E6B]'
                          : app.status === 'rejected'
                            ? 'text-[#E06C75]'
                            : 'text-[#E0B85C]'
                      }`}
                    >
                      {app.status === 'approved'
                        ? 'Aprovada'
                        : app.status === 'rejected'
                          ? 'Reprovada'
                          : 'Pendente'}
                    </span>
                  </div>

                  <div className="grid gap-4 text-xs leading-relaxed text-[#C9BDA8] md:grid-cols-2">
                    <div>
                      <p className="font-semibold text-[#E0B85C]">História do Personagem</p>
                      <p className="mt-1">{app.character_backstory}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#E0B85C]">Cenário de Roleplay</p>
                      <p className="mt-1">{app.conflict_scenario}</p>
                      <p className="mt-2 text-[#9E917E]">Experiência: {app.rp_experience}</p>
                    </div>
                  </div>

                  {app.status === 'pending' && (
                    <div className="flex flex-col gap-3 border-t border-[#C89B3C]/12 pt-4 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        placeholder="Parecer da equipe (opcional ou motivo da decisão)..."
                        value={reviewNotes[app.id] || ''}
                        onChange={(e) => setReviewNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                        className="flex-1 rounded-md border border-[#C89B3C]/20 bg-[#0B090A] px-3 py-2 text-xs text-[#FAF3E6] placeholder-[#6E6253]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleReview(app.id, 'approved')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#1D6F4A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#248A5E] cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Aprovar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(app.id, 'rejected')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#7A1E2B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9E2A3B] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reprovar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PLAYERS */}
      {tab === 'players' && (
        <div className="overflow-x-auto rounded-lg border border-[#C89B3C]/20 bg-[#120E0E]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C89B3C]/15 text-[#9E917E]">
              <tr>
                <th className="px-4 py-3 font-medium">Jogador</th>
                <th className="px-4 py-3 font-medium">Personagem</th>
                <th className="px-4 py-3 font-medium">Casa</th>
                <th className="px-4 py-3 font-medium">Discord</th>
                <th className="px-4 py-3 font-medium">Whitelist</th>
                <th className="px-4 py-3 font-medium text-right">Galeões</th>
                <th className="px-4 py-3 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C89B3C]/10 text-[#D8CCB8]">
              {data.players.map((p) => (
                <tr key={p.id} className="hover:bg-[#191413]">
                  <td className="px-4 py-3">
                    <span className="font-medium text-[#FAF3E6]">{p.display_name}</span>
                    {p.role === 'admin' && <span className="ml-2 text-[#C89B3C]">(Admin)</span>}
                  </td>
                  <td className="px-4 py-3">{p.character_name || '—'}</td>
                  <td className="px-4 py-3">{p.house_slug || 'sem-casa'}</td>
                  <td className="px-4 py-3">{p.discord_username ? `@${p.discord_username}` : 'Não vinculado'}</td>
                  <td className="px-4 py-3">{p.whitelist_status || 'Não enviada'}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#E0B85C]">
                    {p.galleons ?? 0}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleGalleonsUpdate(p.id, p.galleons ?? 0)}
                      className="text-xs font-medium text-[#C89B3C] hover:underline cursor-pointer"
                    >
                      Ajustar Galeões
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateAnnouncement}
            className="space-y-4 rounded-lg border border-[#C89B3C]/20 bg-[#120E0E] p-5 lg:col-span-5"
          >
            <h4 className="font-display text-base font-semibold text-[#FAF3E6]">Publicar Comunicado</h4>
            <div>
              <label htmlFor="ann-title" className="block text-xs text-[#BFB39F]">
                Título
              </label>
              <input
                id="ann-title"
                required
                minLength={3}
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              />
            </div>
            <div>
              <label htmlFor="ann-cat" className="block text-xs text-[#BFB39F]">
                Categoria
              </label>
              <select
                id="ann-cat"
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              >
                <option value="Comunicado">Comunicado</option>
                <option value="Admissão">Admissão</option>
                <option value="Economia">Economia</option>
                <option value="Evento">Evento</option>
              </select>
            </div>
            <div>
              <label htmlFor="ann-content" className="block text-xs text-[#BFB39F]">
                Conteúdo
              </label>
              <textarea
                id="ann-content"
                required
                minLength={10}
                rows={4}
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#D8CCB8] cursor-pointer">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="h-4 w-4 accent-[#C89B3C]"
              />
              <span>Fixar comunicado no topo</span>
            </label>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#140E0A] hover:bg-[#DFB252] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Publicar</span>
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.announcements.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-4 rounded-lg border border-[#C89B3C]/16 bg-[#120E0E] p-4">
                <div>
                  <p className="text-xs text-[#C89B3C]">
                    {a.category} {a.pinned === 1 ? '· Fixado' : ''}
                  </p>
                  <p className="mt-1 font-display text-sm font-semibold text-[#FAF3E6]">{a.title}</p>
                  <p className="mt-1 text-xs text-[#BFB39F]">{a.content}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Excluir comunicado ${a.title}`}
                  onClick={() => handleDeleteAnnouncement(a.id)}
                  className="p-2 text-[#9E917E] hover:text-[#E06C75] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PORTAL CONTENT & SERVER INFO */}
      {tab === 'content' && (
        <div className="space-y-8">
          <form onSubmit={handleSaveSettings} className="space-y-4 rounded-lg border border-[#C89B3C]/20 bg-[#120E0E] p-5">
            <h4 className="font-display text-base font-semibold text-[#FAF3E6]">
              Conteúdo Principal & Integração do Servidor
            </h4>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#BFB39F]">Frase Principal (Hero)</label>
                <input
                  type="text"
                  value={settingsForm.hero_headline || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, hero_headline: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">Temporada / Edição</label>
                <input
                  type="text"
                  value={settingsForm.server_season || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, server_season: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#BFB39F]">Apresentação do Servidor</label>
                <textarea
                  rows={2}
                  value={settingsForm.hero_subtitle || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, hero_subtitle: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">Endereço / Conexão do Servidor</label>
                <input
                  type="text"
                  value={settingsForm.server_connect_address || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, server_connect_address: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">
                  Endpoint HTTPS de Status Real (opcional, ex.: JSON FiveM/API)
                </label>
                <input
                  type="url"
                  placeholder="https://status.seudominio.com/info.json"
                  value={settingsForm.game_server_status_url || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, game_server_status_url: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">Link Convite Discord</label>
                <input
                  type="url"
                  value={settingsForm.discord_invite_url || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, discord_invite_url: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">Link Tickets & Suporte Discord</label>
                <input
                  type="url"
                  value={settingsForm.discord_support_url || ''}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, discord_support_url: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#140E0A] hover:bg-[#DFB252] cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Salvar Alterações do Portal</span>
            </button>
          </form>

          {/* Edit Houses */}
          <form onSubmit={handleSaveHouse} className="space-y-4 rounded-lg border border-[#C89B3C]/20 bg-[#120E0E] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-base font-semibold text-[#FAF3E6]">Editar Conteúdo das Casas</h4>
              <select
                value={editingHouseSlug}
                onChange={(e) => {
                  const slug = e.target.value;
                  setEditingHouseSlug(slug);
                  const found = data.houses.find((h) => h.slug === slug);
                  if (found) {
                    setHouseForm({
                      name: found.name,
                      motto: found.motto,
                      description: found.description,
                      founder_lore: found.founder_lore,
                    });
                  }
                }}
                className="rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-1.5 text-xs text-[#FAF3E6]"
              >
                {data.houses.map((h) => (
                  <option key={h.slug} value={h.slug}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#BFB39F]">Nome da Casa</label>
                <input
                  type="text"
                  required
                  value={houseForm.name}
                  onChange={(e) => setHouseForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#BFB39F]">Lema</label>
                <input
                  type="text"
                  required
                  value={houseForm.motto}
                  onChange={(e) => setHouseForm((f) => ({ ...f, motto: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#BFB39F]">Origem / Lore</label>
                <textarea
                  rows={2}
                  required
                  value={houseForm.founder_lore}
                  onChange={(e) => setHouseForm((f) => ({ ...f, founder_lore: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#BFB39F]">Descrição</label>
                <textarea
                  rows={2}
                  required
                  value={houseForm.description}
                  onChange={(e) => setHouseForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#C89B3C]/45 bg-[#1B1412] px-4 py-2 text-xs font-semibold text-[#F3E7CE] hover:border-[#E0B85C] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-[#C89B3C]" aria-hidden="true" />
              <span>Salvar Casa</span>
            </button>
          </form>

          {/* Manage Rules */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateRule}
              className="space-y-3 rounded-lg border border-[#C89B3C]/20 bg-[#120E0E] p-5 lg:col-span-5"
            >
              <h4 className="font-display text-base font-semibold text-[#FAF3E6]">Adicionar Regra Oficial</h4>
              <input
                type="text"
                required
                placeholder="Categoria (ex.: Economia & Comércio)"
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value)}
                className="w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              />
              <input
                type="text"
                required
                minLength={3}
                placeholder="Título da regra"
                value={ruleTitle}
                onChange={(e) => setRuleTitle(e.target.value)}
                className="w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              />
              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="Descrição detalhada..."
                value={ruleDescription}
                onChange={(e) => setRuleDescription(e.target.value)}
                className="w-full rounded-md border border-[#C89B3C]/25 bg-[#0B090A] px-3 py-2 text-sm text-[#FAF3E6]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#140E0A] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adicionar Regra</span>
              </button>
            </form>

            <div className="space-y-2.5 lg:col-span-7">
              {data.rules.map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#C89B3C]/15 bg-[#120E0E] p-4">
                  <div>
                    <p className="text-xs text-[#C89B3C]">{rule.category}</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#FAF3E6]">{rule.title}</p>
                    <p className="mt-1 text-xs text-[#B5A792]">{rule.description}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remover regra ${rule.title}`}
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-2 text-[#9E917E] hover:text-[#E06C75] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
