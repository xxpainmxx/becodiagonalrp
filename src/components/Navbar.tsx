import { useState } from 'react';
import { Menu, X, User } from 'lucide-react';
import type { UserAccount } from '../types/portal';

interface NavbarProps {
  activeSection: string;
  user: UserAccount | null;
  onNavigateSection: (sectionId: string) => void;
  onOpenPlayerPortal: () => void;
}

const NAV_ITEMS = [
  { id: 'inicio', label: 'Início' },
  { id: 'universo', label: 'O Universo' },
  { id: 'casas', label: 'Casas' },
  { id: 'lojas', label: 'Lojas' },
  { id: 'regras', label: 'Regras' },
  { id: 'whitelist', label: 'Whitelist' },
  { id: 'discord', label: 'Discord' },
];

export function Navbar({ activeSection, user, onNavigateSection, onOpenPlayerPortal }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#C89B3C]/15 bg-[#0B090A]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('inicio');
          }}
          className="font-display text-base font-semibold tracking-[0.14em] text-[#EFE6D5] transition-colors hover:text-[#E0B85C] whitespace-nowrap shrink-0 sm:text-lg"
        >
          BECO DIAGONAL RP
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Navegação principal" className="hidden xl:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#E0B85C]' : 'text-[#BFB39F] hover:text-[#EFE6D5]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px bg-[#C89B3C] transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenPlayerPortal();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#C89B3C]/50 bg-[#1B1412] px-4 py-2 text-xs font-semibold tracking-wide text-[#F3E7CE] transition-colors duration-150 hover:border-[#E0B85C] hover:bg-[#2A1D18] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="h-3.5 w-3.5 text-[#C89B3C]" aria-hidden="true" />
            <span>{user ? user.display_name : 'Área do Jogador'}</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#C89B3C]/20 text-[#EFE6D5] transition-colors hover:border-[#C89B3C]/50 xl:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#C89B3C]/15 bg-[#0F0C0C] px-4 py-4 xl:hidden">
          <nav aria-label="Navegação móvel" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#D8CCB8] transition-colors hover:bg-[#1A1413] hover:text-[#E0B85C] whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
