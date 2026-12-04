import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface UniverseHighlight {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  image?: string;
  imageAlt?: string;
}

const FEATURED_PILLARS: UniverseHighlight[] = [
  {
    index: '01',
    title: 'Exploração & Comércio Vivo',
    subtitle: 'Lojas, travessas ocultas e arquitetura interativa',
    description:
      'Percorra galerias de pedra, vielas secundárias e vitrines funcionais administradas por jogadores e mercadores antigos. Cada esquina guarda segredos, contratos e pontos de encontro.',
    image: '/src/assets/images/universo_comercio_lojas_1796398967137.jpg',
    imageAlt: 'Lojas mágicas iluminadas à noite no Beco Diagonal RP',
  },
  {
    index: '02',
    title: 'Poções, Ingredientes & Alquimia',
    subtitle: 'Coleta sazonal, receitas e destilação controlada',
    description:
      'Combine raízes raras, extratos minerais e essências catalogadas em bancadas boticárias. Elixires de cura, antídotos e compostos raros movimentam a cadeia de suprimentos do servidor.',
    image: '/src/assets/images/universo_pocoes_alquimia_1796398967219.jpg',
    imageAlt: 'Bancada de alquimia e frascos de poções esmeralda e âmbar',
  },
  {
    index: '03',
    title: 'Economia Real em Galeões',
    subtitle: 'Cofres, impostos comerciais e letras de crédito',
    description:
      'Todo galeão em circulação tem lastro em trabalho, comércio, profissões ou tesouraria das casas. Gerencie seu saldo diretamente na Área do Jogador e negocie licenças comerciais.',
    image: '/src/assets/images/universo_economia_galeoes_1796398968988.jpg',
    imageAlt: 'Moedas de galeões, balança de latão e livro-razão bancário',
  },
  {
    index: '04',
    title: 'Tavernas, NPCs & Eventos de Roleplay',
    subtitle: 'Histórias emergentes, facções e crônicas semanais',
    description:
      'Interaja com personagens-guia, informantes de taverna e conselhos das casas em eventos narrativos que alteram leis locais, preços de ingredientes e alianças políticas.',
    image: '/src/assets/images/universo_roleplay_taverna_1796398968616.jpg',
    imageAlt: 'Taverna histórica com lareira e jogadores reunidos em cena',
  },
];

const SECONDARY_PILLARS = [
  {
    index: '05',
    title: 'Personagens & Linhagens Profundas',
    description:
      'Construa um histórico coerente desde o formulário de admissão: profissão, varinha, vínculo de casa e reputação pública.',
  },
  {
    index: '06',
    title: 'Atividades & Profissões Autorais',
    description:
      'Atue como boticário, artífice de varinhas, banqueiro, cronista, alfaiate, investigador arcano ou proprietário de banca.',
  },
  {
    index: '07',
    title: 'Interação Entre Jogadores',
    description:
      'Economia e conflitos conduzidos por decisões humanas: acordos comerciais, tribunais do Beco e sociedades discretas.',
  },
  {
    index: '08',
    title: 'Eventos & Crônicas de Temporada',
    description:
      'Leilões de relíquias, inspeções sanitárias de poções, festivais noturnos e disputas diplomáticas entre as quatro casas.',
  },
];

function PillarImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-[#231715] to-[#110D0C] text-[#C89B3C]/40">
        <Sparkles className="h-10 w-10" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
}

export function UniverseSection() {
  return (
    <section id="universo" className="border-b border-[#C89B3C]/12 bg-[#0E0B0B] py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[#C89B3C]">O Universo</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#FAF3E6] sm:text-4xl text-balance">
            Um distrito mágico vivo onde cada moeda e feitiço deixa rastros
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#BFB39F]">
            O Beco Diagonal RP foi concebido para interpretação séria e duradoura. Em vez de cenários estáticos,
            a cidade responde ao comércio entre jogadores, à escassez de ingredientes e à política das casas.
          </p>
        </div>

        {/* Asymmetric Visual Showcase */}
        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          {FEATURED_PILLARS.map((item) => (
            <article
              key={item.index}
              className="group overflow-hidden rounded-lg border border-[#C89B3C]/18 bg-[#141010] transition-colors duration-200 hover:border-[#C89B3C]/45"
            >
              {item.image && (
                <div className="relative overflow-hidden border-b border-[#C89B3C]/12">
                  <PillarImage src={item.image} alt={item.imageAlt || item.title} />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141010]/70 via-transparent to-transparent"
                  />
                </div>
              )}
              <div className="p-6 sm:p-8">
                <div className="flex items-center gap-3 text-xs text-[#C89B3C]">
                  <span className="font-mono tabular-nums font-semibold">{item.index}.</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B5A792]">{item.subtitle}</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold text-[#FAF3E6] sm:text-2xl">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#C9BDA8] sm:text-base">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Editorial 4-Column Continuation for Remaining Pillars */}
        <div className="mt-12 grid gap-6 border-t border-[#C89B3C]/15 pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {SECONDARY_PILLARS.map((pillar) => (
            <div key={pillar.index} className="space-y-2.5">
              <p className="font-mono text-xs font-medium tabular-nums text-[#C89B3C]">{pillar.index}.</p>
              <h3 className="font-display text-lg font-semibold text-[#F3E7CE]">{pillar.title}</h3>
              <p className="text-sm leading-relaxed text-[#B5A792]">{pillar.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
