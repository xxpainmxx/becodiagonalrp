import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { PortalRule, PortalShop } from '../types/portal';

interface ShopsAndRulesSectionProps {
  shops: PortalShop[];
  rules: PortalRule[];
}

export function ShopsAndRulesSection({ shops, rules }: ShopsAndRulesSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [openRuleId, setOpenRuleId] = useState<number | null>(rules[0]?.id ?? null);

  const ruleCategories = useMemo(() => {
    const unique = Array.from(new Set(rules.map((r) => r.category)));
    return ['Todas', ...unique];
  }, [rules]);

  const filteredRules = useMemo(() => {
    if (selectedCategory === 'Todas') return rules;
    return rules.filter((r) => r.category === selectedCategory);
  }, [rules, selectedCategory]);

  return (
    <>
      {/* LOJAS */}
      <section id="lojas" className="border-b border-[#C89B3C]/12 bg-[#110D0D] py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">Lojas & Estabelecimentos</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
              O circuito comercial que sustenta o Beco Diagonal RP
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#BFB39F]">
              Estabelecimentos icônicos com preços regulados, proprietários em cena e acesso a licenças comerciais para jogadores aprovados.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <article
                key={shop.slug}
                className="flex flex-col justify-between rounded-lg border border-[#C89B3C]/16 bg-[#171211] p-6 transition-colors duration-200 hover:border-[#C89B3C]/45"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#B5A792]">
                    <span className="text-[#C89B3C]">{shop.district}</span>
                    <span aria-hidden="true">·</span>
                    <span>{shop.owner_npc}</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-[#FAF3E6]">{shop.name}</h3>
                  <p className="mt-2 text-xs font-medium text-[#2E9E6B]">{shop.specialty}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#C9BDA8]">{shop.description}</p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#C89B3C]/12 pt-4 text-xs">
                  <span className="text-[#9E917E]">Faixa comercial</span>
                  <span className="font-mono font-medium tabular-nums text-[#E0B85C]">{shop.currency_range}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* REGRAS */}
      <section id="regras" className="border-b border-[#C89B3C]/12 bg-[#0B090A] py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">Código de Conduta & Regras</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
                Diretrizes oficiais para preservar a imersão
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#C89B3C]/16 bg-[#141010] p-1">
              {ruleCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === category
                      ? 'bg-[#C89B3C] text-[#140E0A]'
                      : 'text-[#BFB39F] hover:text-[#FAF3E6]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 divide-y divide-[#C89B3C]/15 rounded-lg border border-[#C89B3C]/18 bg-[#130F0F]">
            {filteredRules.map((rule, index) => {
              const isOpen = openRuleId === rule.id;
              return (
                <div key={rule.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenRuleId(isOpen ? null : rule.id)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#191313] cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-[#C89B3C]">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-display text-base font-semibold text-[#FAF3E6] sm:text-lg">
                        {rule.title}
                      </span>
                      <span className="text-xs text-[#9E917E]">· {rule.category}</span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#C89B3C] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 pt-1 text-sm leading-relaxed text-[#C9BDA8] sm:pl-14 sm:text-base">
                      {rule.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
