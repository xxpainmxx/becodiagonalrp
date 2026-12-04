import { useCallback, useEffect, useState } from 'react';
import type { PlayerPortalData, PortalData } from './types/portal';
import { getAuthToken, portalApi, setAuthToken } from './lib/api';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { UniverseSection } from './components/UniverseSection';
import { HousesSection } from './components/HousesSection';
import { ShopsAndRulesSection } from './components/ShopsAndRulesSection';
import { WhitelistSection } from './components/WhitelistSection';
import { DiscordSection } from './components/DiscordSection';
import { PlayerPortalModal } from './components/PlayerPortalModal';

export default function App() {
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [playerData, setPlayerData] = useState<PlayerPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<string>('inicio');
  const [selectedHouseSlug, setSelectedHouseSlug] = useState<string>('aurelius');
  const [portalModalOpen, setPortalModalOpen] = useState<boolean>(false);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    try {
      const data = await portalApi.fetchPortalData();
      setPortalData(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erro ao carregar o portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPlayerPortal = useCallback(async () => {
    if (!getAuthToken()) {
      setPlayerData(null);
      return;
    }
    try {
      const data = await portalApi.fetchPlayerPortal();
      setPlayerData(data);
    } catch {
      setAuthToken(null);
      setPlayerData(null);
    }
  }, []);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  // Listen for Discord OAuth2 popup completion via postMessage
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const origin = event.origin;
      if (
        origin !== window.location.origin &&
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost')
      ) {
        return;
      }

      if (event.data?.type === 'DISCORD_OAUTH_SUCCESS' && typeof event.data?.exchangeToken === 'string') {
        try {
          const exchanged = await portalApi.exchangeDiscordToken(event.data.exchangeToken);
          setAuthToken(exchanged.token);
          await loadPlayerPortal();
          setOauthNotice(`Discord @${exchanged.user.discord_username || exchanged.user.display_name} conectado com sucesso.`);
        } catch (err) {
          setOauthNotice(err instanceof Error ? err.message : 'Falha ao finalizar autenticação Discord.');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [loadPlayerPortal]);

  // Track active section cleanly on scroll
  useEffect(() => {
    const sectionIds = ['inicio', 'universo', 'casas', 'lojas', 'regras', 'whitelist', 'discord'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 140;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigateToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectHouseForWhitelist = (houseSlug: string) => {
    setSelectedHouseSlug(houseSlug);
    navigateToSection('whitelist');
  };

  const handleConnectDiscord = async () => {
    setOauthNotice(null);
    try {
      const res = await portalApi.getDiscordAuthUrl();
      if (!res.configured || !res.url) {
        setOauthNotice(
          `Autenticação Discord OAuth2 ainda não configurada no servidor. Callback URI: ${res.callbackUri}`
        );
        return;
      }
      const popup = window.open(res.url, 'discord_oauth_popup', 'width=540,height=720');
      if (!popup) {
        setOauthNotice('Permita pop-ups neste site para concluir a autenticação pelo Discord.');
      }
    } catch (err) {
      setOauthNotice(err instanceof Error ? err.message : 'Erro ao iniciar OAuth2 do Discord.');
    }
  };

  if (loading && !portalData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B090A] px-4">
        <div className="text-center">
          <p className="font-display text-lg tracking-[0.22em] text-[#C89B3C]">BECO DIAGONAL RP</p>
          <p className="mt-2 text-sm text-[#9E917E]">Abrindo os portões do distrito...</p>
        </div>
      </div>
    );
  }

  if (loadError || !portalData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B090A] px-4">
        <div className="max-w-md rounded-lg border border-[#E06C75]/35 bg-[#141010] p-6 text-center">
          <p className="font-display text-lg text-[#FAF3E6]">Não foi possível carregar o portal</p>
          <p className="mt-2 text-sm text-[#BFB39F]">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadPortal();
            }}
            className="mt-4 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#140E0A] cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B090A] text-[#EFE6D5]">
      <Navbar
        activeSection={activeSection}
        user={playerData?.user ?? null}
        onNavigateSection={navigateToSection}
        onOpenPlayerPortal={() => setPortalModalOpen(true)}
      />

      {oauthNotice && (
        <div
          role="status"
          className="border-b border-[#C89B3C]/25 bg-[#191311] px-4 py-2.5 text-center text-xs text-[#E0B85C]"
        >
          <span>{oauthNotice}</span>
          <button
            type="button"
            onClick={() => setOauthNotice(null)}
            className="ml-3 underline hover:text-[#FAF3E6] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      <main>
        <HeroSection
          settings={portalData.settings}
          serverStatus={portalData.serverStatus}
          onEnterUniverse={() => navigateToSection('universo')}
        />

        <UniverseSection />

        <HousesSection
          houses={portalData.houses}
          onSelectHouseForWhitelist={handleSelectHouseForWhitelist}
        />

        <ShopsAndRulesSection shops={portalData.shops} rules={portalData.rules} />

        <WhitelistSection
          houses={portalData.houses}
          selectedHouseSlug={selectedHouseSlug}
          user={playerData?.user ?? null}
          latestApplication={playerData?.latestApplication ?? null}
          onOpenAuth={() => setPortalModalOpen(true)}
          onConnectDiscord={handleConnectDiscord}
          discordOAuthConfigured={portalData.discord.oauthConfigured}
          onSubmitted={async () => {
            await loadPlayerPortal();
          }}
        />

        <DiscordSection
          settings={portalData.settings}
          announcements={portalData.announcements}
          discordStatus={portalData.discord}
          user={playerData?.user ?? null}
          latestApplication={playerData?.latestApplication ?? null}
          onConnectDiscord={handleConnectDiscord}
        />
      </main>

      <footer className="bg-[#080607] py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-semibold tracking-[0.16em] text-[#EFE6D5]">
              BECO DIAGONAL RP
            </p>
            <p className="mt-1 text-xs text-[#8C7F6C]">
              Portal oficial de roleplay · Identidade original · Todos os direitos reservados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#BFB39F]">
            <a href="#universo" className="hover:text-[#E0B85C]">
              O Universo
            </a>
            <a href="#casas" className="hover:text-[#E0B85C]">
              Casas
            </a>
            <a href="#regras" className="hover:text-[#E0B85C]">
              Regras
            </a>
            <a href="#whitelist" className="hover:text-[#E0B85C]">
              Whitelist
            </a>
            <button
              type="button"
              onClick={() => setPortalModalOpen(true)}
              className="text-[#E0B85C] hover:underline cursor-pointer"
            >
              Área do Jogador
            </button>
          </div>
        </div>
      </footer>

      <PlayerPortalModal
        open={portalModalOpen}
        onClose={() => setPortalModalOpen(false)}
        houses={portalData.houses}
        playerData={playerData}
        discordOAuthConfigured={portalData.discord.oauthConfigured}
        onAuthSuccess={async () => {
          await loadPlayerPortal();
        }}
        onConnectDiscord={handleConnectDiscord}
        onPortalRefresh={async () => {
          await Promise.all([loadPortal(), loadPlayerPortal()]);
        }}
        onLoggedOut={() => {
          setPlayerData(null);
        }}
      />
    </div>
  );
}
