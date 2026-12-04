import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { PortalHouse } from '../types/portal';
import { HouseCrest } from './HouseCrest';

interface HousesSectionProps {
  houses: PortalHouse[];
  onSelectHouseForWhitelist: (houseSlug: string) => void;
}

export function HousesSection({ houses, onSelectHouseForWhitelist }: HousesSectionProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(houses[0]?.slug || 'aurelius');
  const activeHouse = houses.find((h) => h.slug === selectedSlug) || houses[0];

  return (
    <section id="casas" className="border-b border-[#C89B3C]/12 bg-[#0B090A] py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">As Quatro Casas</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
              Linhagens históricas que regem a honra e a influência no Beco
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#B5A792]">
            Selecione uma casa para explorar sua seção dedicada, virtudes, brasão oficial e escolher sua filiação na whitelist.
          </p>
        </div>

        {/* 4 Interactive House Cards */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {houses.map((house) => {
            const isSelected = activeHouse?.slug === house.slug;
            return (
              <button
                key={house.slug}
                type="button"
                onClick={() => setSelectedSlug(house.slug)}
                style={{
                  borderColor: isSelected ? house.primary_color : 'rgba(200, 155, 60, 0.16)',
                }}
                className={`group relative flex flex-col items-start rounded-lg border bg-[#130F0F] p-6 text-left transition-transform duration-200 hover:-translate-y-1 cursor-pointer ${
                  isSelected ? 'ring-1 ring-[#C89B3C]/30' : ''
                }`}
              >
                <div className="flex w-full items-center justify-between gap-4">
                  <HouseCrest
                    emblemKey={house.emblem_key}
                    primaryColor={house.primary_color}
                    accentColor={house.accent_color}
                    className="h-16 w-14 shrink-0 transition-transform duration-200 group-hover:scale-105"
                  />
                  <div className="flex items-center gap-2 text-xs text-[#B5A792]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-3 rounded-sm border border-white/20"
                      style={{ backgroundColor: house.primary_color }}
                    />
                    <span>{isSelected ? 'Selecionada' : 'Explorar'}</span>
                  </div>
                </div>

                <h3 className="mt-5 font-display text-xl font-semibold text-[#FAF3E6]">{house.name}</h3>
                <p className="mt-1 text-xs font-medium" style={{ color: house.primary_color }}>
                  {house.motto}
                </p>

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#BFB39F]">{house.description}</p>

                <div className="mt-5 w-full border-t border-[#C89B3C]/12 pt-4 text-xs text-[#9E917E]">
                  {house.traits.slice(0, 2).join(' · ')}
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Individual House Spotlight Section */}
        {activeHouse && (
          <div
            className="mt-10 rounded-lg border bg-[#141010] p-6 sm:p-10"
            style={{ borderColor: `${activeHouse.primary_color}55` }}
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center text-center lg:col-span-4 lg:items-start lg:text-left">
                <HouseCrest
                  emblemKey={activeHouse.emblem_key}
                  primaryColor={activeHouse.primary_color}
                  accentColor={activeHouse.accent_color}
                  className="h-28 w-24"
                />
                <p className="mt-4 text-xs font-medium tracking-[0.16em]" style={{ color: activeHouse.primary_color }}>
                  Seção da Casa
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#FAF3E6] sm:text-3xl">
                  {activeHouse.name}
                </h3>
                <p className="mt-2 text-sm italic text-[#D8CCB8]">“{activeHouse.motto}”</p>
              </div>

              <div className="space-y-6 lg:col-span-8">
                <div>
                  <h4 className="text-xs font-semibold tracking-[0.14em] text-[#BFB39F]">Origem & Propósito</h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#EFE6D5] sm:text-base">
                    {activeHouse.founder_lore} {activeHouse.description}
                  </p>
                </div>

                <div className="grid gap-6 border-t border-[#C89B3C]/15 pt-6 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold tracking-[0.14em] text-[#BFB39F]">Características</h4>
                    <ul className="mt-3 space-y-2 text-sm text-[#D8CCB8]">
                      {activeHouse.traits.map((trait) => (
                        <li key={trait} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0" style={{ color: activeHouse.primary_color }} aria-hidden="true" />
                          <span>{trait}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold tracking-[0.14em] text-[#BFB39F]">Princípios da Casa</h4>
                    <ul className="mt-3 space-y-2 text-sm text-[#D8CCB8]">
                      {activeHouse.virtues.map((virtue) => (
                        <li key={virtue} className="leading-relaxed">
                          — {virtue}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#C89B3C]/15 pt-6">
                  <div className="flex items-center gap-2.5 text-xs text-[#B5A792]">
                    <span>Cor predominante:</span>
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-sm border border-white/25"
                      style={{ backgroundColor: activeHouse.primary_color }}
                    />
                    <span className="font-mono text-[#EFE6D5]">{activeHouse.primary_color}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectHouseForWhitelist(activeHouse.slug)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#C89B3C]/50 bg-[#1D1513] px-5 py-2 text-xs font-semibold tracking-wider text-[#F3E7CE] transition-colors hover:border-[#E0B85C] hover:bg-[#2A1E1A] whitespace-nowrap cursor-pointer"
                  >
                    <span>Solicitar ingresso por {activeHouse.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C89B3C]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
