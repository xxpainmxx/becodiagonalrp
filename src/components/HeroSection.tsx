import { useEffect, useState } from 'react';
import { ArrowRight, MessageSquare, Compass } from 'lucide-react';
import type { PortalSettings, ServerStatus } from '../types/portal';
import { EmberCanvas } from './EmberCanvas';

interface HeroSectionProps {
  settings: PortalSettings;
  serverStatus: ServerStatus;
  onEnterUniverse: () => void;
}

export function HeroSection({ settings, serverStatus, onEnterUniverse }: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [scrollOffset, setScrollOffset] = useState(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const handleScroll = () => {
      const y = Math.min(window.scrollY, 600);
      setScrollOffset(y * 0.14);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section
      id="inicio"
      className="relative isolate flex min-h-[88vh] items-center overflow-hidden border-b border-[#C89B3C]/15 bg-[#0B090A]"
    >
      {/* Background visual with discreet parallax and measured scrim */}
      <div
        className="absolute inset-0 -z-20 will-change-transform"
        style={{ transform: `translate3d(0, ${scrollOffset}px, 0) scale(1.06)` }}
      >
        {!imageFailed ? (
          <img
            src="/src/assets/images/hero_beco_diagonal_1796398966620.jpg"
            alt="Rua mágica do Beco Diagonal RP iluminada por lanternas ao entardecer"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center opacity-60"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C0F13] via-[#130D0B] to-[#0B090A]">
            <Compass className="h-16 w-16 text-[#C89B3C]/30" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Measured cinematic scrim for AA contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0B090A] via-[#0B090A]/65 to-[#0B090A]/75"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(200,155,60,0.12)_0%,transparent_68%)]"
      />

      <EmberCanvas />

      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C89B3C] sm:text-sm">
            {settings.server_season || 'Temporada I · Crônicas da Travessa'}
          </p>

          <div className="mt-4 inline-block border-y border-[#C89B3C]/35 px-6 py-2">
            <span className="font-display text-sm font-semibold tracking-[0.28em] text-[#F3E7CE] sm:text-base">
              BECO DIAGONAL RP
            </span>
          </div>

          <h1 className="mt-8 font-display text-[clamp(2.35rem,5vw,4.25rem)] font-bold leading-[1.08] tracking-tight text-[#FAF3E6] text-balance">
            {settings.hero_headline || 'Sua história começa aqui.'}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#D8CCB8] sm:text-lg">
            {settings.hero_subtitle ||
              'Um universo de roleplay sério, economia viva em galeões, comércio autoral e intrigas arcanas nas vielas iluminadas por lanternas do Beco Diagonal RP.'}
          </p>

          {/* Primary + Secondary CTAs */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onEnterUniverse}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-md bg-[#C89B3C] px-7 py-3 text-sm font-semibold tracking-wider text-[#140E0A] transition-colors duration-150 hover:bg-[#DFB252] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>ENTRAR NO UNIVERSO</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <a
              href={settings.discord_invite_url || 'https://discord.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-md border border-[#C89B3C]/45 bg-[#161110]/85 px-7 py-3 text-sm font-semibold tracking-wider text-[#F3E7CE] transition-colors duration-150 hover:border-[#E0B85C] hover:bg-[#231917] whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-4 w-4 text-[#C89B3C]" aria-hidden="true" />
              <span>NOSSO DISCORD</span>
            </a>
          </div>

          {/* Honest Server Integration Readout (no fake numbers) */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#B5A792]">
            {serverStatus.integrated ? (
              <>
                <span className="font-medium text-[#EFE6D5]">
                  {serverStatus.online ? 'Servidor Online' : 'Servidor Offline'}
                </span>
                {serverStatus.playersOnline !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#E0B85C]">
                      {serverStatus.playersOnline}
                      {serverStatus.maxPlayers !== null ? ` / ${serverStatus.maxPlayers}` : ''} jogadores ativos
                    </span>
                  </>
                )}
              </>
            ) : (
              <span>
                Status em tempo real do servidor: aguardando vinculação de endpoint pela administração
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span>Admissão via Whitelist</span>
          </div>
        </div>
      </div>
    </section>
  );
}
