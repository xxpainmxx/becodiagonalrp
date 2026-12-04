import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, ScrollText, XCircle, LogIn } from 'lucide-react';
import type { PortalHouse, UserAccount, WhitelistApplication } from '../types/portal';
import { portalApi } from '../lib/api';

interface WhitelistSectionProps {
  houses: PortalHouse[];
  selectedHouseSlug: string;
  user: UserAccount | null;
  latestApplication: WhitelistApplication | null;
  onOpenAuth: () => void;
  onConnectDiscord: () => void;
  discordOAuthConfigured: boolean;
  onSubmitted: () => Promise<void>;
}

export function WhitelistSection({
  houses,
  selectedHouseSlug,
  user,
  latestApplication,
  onOpenAuth,
  onConnectDiscord,
  discordOAuthConfigured,
  onSubmitted,
}: WhitelistSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [applicantName, setApplicantName] = useState(user?.display_name || '');
  const [discordTag, setDiscordTag] = useState(user?.discord_username || '');
  const [age, setAge] = useState('18');
  const [characterName, setCharacterName] = useState('');
  const [preferredHouse, setPreferredHouse] = useState(selectedHouseSlug || houses[0]?.slug || 'aurelius');
  const [characterBackstory, setCharacterBackstory] = useState('');
  const [rpExperience, setRpExperience] = useState('');
  const [conflictScenario, setConflictScenario] = useState('');
  const [rulesAccepted, setRulesAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (selectedHouseSlug) {
      setPreferredHouse(selectedHouseSlug);
    }
  }, [selectedHouseSlug]);

  useEffect(() => {
    if (user?.display_name && !applicantName) setApplicantName(user.display_name);
    if (user?.discord_username) setDiscordTag(user.discord_username);
  }, [user, applicantName]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!user) {
      onOpenAuth();
      return;
    }

    setSubmitting(true);
    try {
      const result = await portalApi.submitWhitelist({
        applicant_name: applicantName,
        discord_tag: discordTag,
        age: Number(age),
        character_name: characterName,
        preferred_house: preferredHouse,
        character_backstory: characterBackstory,
        rp_experience: rpExperience,
        conflict_scenario: conflictScenario,
        rules_accepted: rulesAccepted,
      });

      setFeedback(
        result.discordNotified
          ? 'Inscrição enviada com sucesso e notificada no canal oficial do Discord.'
          : 'Inscrição enviada e registrada no banco de dados. Acompanhe o status aqui ou na Área do Jogador.'
      );
      await onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar sua inscrição.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta =
    latestApplication?.status === 'approved'
      ? {
          label: 'Aprovada',
          colorClass: 'text-[#2E9E6B]',
          Icon: CheckCircle2,
          summary: 'Sua entrada no Beco Diagonal RP foi autorizada pela equipe de admissão.',
        }
      : latestApplication?.status === 'rejected'
        ? {
            label: 'Reprovada',
            colorClass: 'text-[#E06C75]',
            Icon: XCircle,
            summary: 'Sua inscrição anterior não foi aprovada. Revise as observações abaixo e envie uma nova candidatura.',
          }
        : latestApplication?.status === 'pending'
          ? {
              label: 'Em Análise',
              colorClass: 'text-[#E0B85C]',
              Icon: Clock,
              summary: 'Sua ficha já está na fila de avaliação da equipe administrativa.',
            }
          : null;

  const showForm = !latestApplication || latestApplication.status === 'rejected';

  return (
    <section id="whitelist" className="border-b border-[#C89B3C]/12 bg-[#110D0D] py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Editorial Context & Parchment Visual */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">Sistema de Admissão</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
                Solicite sua Whitelist oficial
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#BFB39F] sm:text-base">
                Avaliamos cada personagem individualmente para manter a qualidade narrativa do servidor. Todas as
                inscrições ficam vinculadas à sua conta e integradas ao painel da equipe e ao Discord.
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#C89B3C]/20 bg-[#171211]">
              {!imageFailed ? (
                <img
                  src="/src/assets/images/portal_admissao_pergaminho_1796398968588.jpg"
                  alt="Pergaminho oficial de admissão com selo de cera e pena"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center bg-[#181211] text-[#C89B3C]/40">
                  <ScrollText className="h-10 w-10" aria-hidden="true" />
                </div>
              )}
              <div className="space-y-3 p-6 text-sm text-[#C9BDA8]">
                <p className="font-display text-base font-semibold text-[#FAF3E6]">Etapas da Admissão</p>
                <p>01. Crie ou acesse sua conta na Área do Jogador (ou via Discord OAuth2).</p>
                <p>02. Preencha o histórico do personagem, escolha sua casa e responda ao cenário de RP.</p>
                <p>03. Acompanhe aprovação, observações da equipe e acesso ao servidor em tempo real.</p>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Whitelist Form or Live Status */}
          <div className="rounded-lg border border-[#C89B3C]/22 bg-[#141010] p-6 sm:p-8 lg:col-span-7">
            {statusMeta && latestApplication && (
              <div className="mb-8 border-b border-[#C89B3C]/15 pb-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <statusMeta.Icon className={`h-5 w-5 ${statusMeta.colorClass}`} aria-hidden="true" />
                    <span className={`font-display text-lg font-semibold ${statusMeta.colorClass}`}>
                      Situação da Whitelist: {statusMeta.label}
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#9E917E]">
                    Protocolo #{latestApplication.id}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#D8CCB8]">{statusMeta.summary}</p>
                <div className="mt-4 grid gap-3 text-xs text-[#B5A792] sm:grid-cols-3">
                  <div>
                    <span className="block text-[#8C7F6C]">Personagem</span>
                    <span className="mt-0.5 block font-medium text-[#FAF3E6]">{latestApplication.character_name}</span>
                  </div>
                  <div>
                    <span className="block text-[#8C7F6C]">Discord</span>
                    <span className="mt-0.5 block font-medium text-[#FAF3E6]">{latestApplication.discord_tag}</span>
                  </div>
                  <div>
                    <span className="block text-[#8C7F6C]">Casa Pretendida</span>
                    <span className="mt-0.5 block font-medium text-[#FAF3E6]">
                      {houses.find((h) => h.slug === latestApplication.preferred_house)?.name ||
                        latestApplication.preferred_house}
                    </span>
                  </div>
                </div>
                {latestApplication.reviewer_notes && (
                  <div className="mt-4 rounded-md border border-[#C89B3C]/20 bg-[#1B1514] p-4 text-sm text-[#EFE6D5]">
                    <span className="block text-xs font-semibold text-[#C89B3C]">
                      Parecer da Equipe ({latestApplication.reviewed_by || 'Administração'}):
                    </span>
                    <p className="mt-1">{latestApplication.reviewer_notes}</p>
                  </div>
                )}
              </div>
            )}

            {!user ? (
              <div className="space-y-5 py-6 text-center sm:text-left">
                <h3 className="font-display text-xl font-semibold text-[#FAF3E6]">
                  Identificação necessária antes do envio
                </h3>
                <p className="text-sm leading-relaxed text-[#BFB39F]">
                  Para evitar inscrições anônimas perdidas e permitir que você acompanhe a aprovação pela equipe na
                  Área do Jogador, entre ou crie sua conta gratuita no portal.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#C89B3C] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#140E0A] transition-colors hover:bg-[#DFB252] cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Entrar ou Criar Conta</span>
                  </button>
                  {discordOAuthConfigured && (
                    <button
                      type="button"
                      onClick={onConnectDiscord}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C89B3C]/45 bg-[#1B1514] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#F3E7CE] transition-colors hover:border-[#E0B85C] cursor-pointer"
                    >
                      <span>Entrar com Discord</span>
                    </button>
                  )}
                </div>
              </div>
            ) : showForm ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wl-applicant" className="block text-xs font-medium text-[#D8CCB8]">
                      Seu Nome / Apelido
                    </label>
                    <input
                      id="wl-applicant"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="Ex.: Lucas Almeida"
                      className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="wl-discord" className="block text-xs font-medium text-[#D8CCB8]">
                        Usuário do Discord
                      </label>
                      {!user.discord_id && discordOAuthConfigured && (
                        <button
                          type="button"
                          onClick={onConnectDiscord}
                          className="text-xs font-medium text-[#C89B3C] hover:underline cursor-pointer"
                        >
                          Vincular OAuth2
                        </button>
                      )}
                    </div>
                    <input
                      id="wl-discord"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={discordTag}
                      onChange={(e) => setDiscordTag(e.target.value)}
                      placeholder="Ex.: @seunome"
                      className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="wl-age" className="block text-xs font-medium text-[#D8CCB8]">
                      Idade (OOC)
                    </label>
                    <input
                      id="wl-age"
                      type="number"
                      required
                      min={13}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#FAF3E6] focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="wl-char" className="block text-xs font-medium text-[#D8CCB8]">
                      Nome Completo do Personagem (IC)
                    </label>
                    <input
                      id="wl-char"
                      type="text"
                      required
                      minLength={3}
                      maxLength={80}
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      placeholder="Ex.: Nathaniel Hawthorne"
                      className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="wl-house" className="block text-xs font-medium text-[#D8CCB8]">
                    Casa Pretendida
                  </label>
                  <select
                    id="wl-house"
                    value={preferredHouse}
                    onChange={(e) => setPreferredHouse(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] focus:border-[#C89B3C] focus:outline-none"
                  >
                    {houses.map((house) => (
                      <option key={house.slug} value={house.slug}>
                        {house.name} — {house.motto}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="wl-backstory" className="block text-xs font-medium text-[#D8CCB8]">
                    História & Motivações do Personagem (mín. 40 caracteres)
                  </label>
                  <textarea
                    id="wl-backstory"
                    required
                    minLength={40}
                    maxLength={2500}
                    rows={4}
                    value={characterBackstory}
                    onChange={(e) => setCharacterBackstory(e.target.value)}
                    placeholder="Descreva a origem do seu personagem, sua vocação desejada no Beco e objetivos na cidade."
                    className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wl-scenario" className="block text-xs font-medium text-[#D8CCB8]">
                    Questão de Roleplay: Um mercador acusa seu personagem injustamente de vender uma poção adulterada em praça pública. Como você conduz a cena?
                  </label>
                  <textarea
                    id="wl-scenario"
                    required
                    minLength={25}
                    maxLength={1500}
                    rows={3}
                    value={conflictScenario}
                    onChange={(e) => setConflictScenario(e.target.value)}
                    placeholder="Explique sua reação mantendo interpretação contínua, sem metagaming ou powergaming."
                    className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wl-exp" className="block text-xs font-medium text-[#D8CCB8]">
                    Experiência Prévia em Servidores de Roleplay (opcional)
                  </label>
                  <input
                    id="wl-exp"
                    type="text"
                    maxLength={1200}
                    value={rpExperience}
                    onChange={(e) => setRpExperience(e.target.value)}
                    placeholder="Tempo de RP, gêneros jogados ou referências."
                    className="mt-1.5 w-full rounded-md border border-[#C89B3C]/25 bg-[#0D0A0A] px-3.5 py-2.5 text-sm text-[#FAF3E6] placeholder-[#6E6253] focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-3 text-xs leading-relaxed text-[#C9BDA8] cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={rulesAccepted}
                    onChange={(e) => setRulesAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#C89B3C]/40 bg-[#0D0A0A] accent-[#C89B3C]"
                  />
                  <span>
                    Declaro que li e aceito integralmente o Código de Conduta e Regras do Beco Diagonal RP.
                  </span>
                </label>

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

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-md bg-[#C89B3C] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#140E0A] transition-colors hover:bg-[#DFB252] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Enviando inscrição...' : 'Enviar Inscrição para Análise'}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
